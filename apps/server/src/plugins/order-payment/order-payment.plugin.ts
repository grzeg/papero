import { Injectable, OnApplicationBootstrap } from '@nestjs/common';
import { Args, Mutation, Resolver } from '@nestjs/graphql';
import { StripePlugin } from '@vendure-community/stripe-plugin';
import { StripeService } from '@vendure-community/stripe-plugin/lib/stripe.service';
import {
    Allow,
    Ctx,
    EventBus,
    Injector,
    LanguageCode,
    Logger,
    Order,
    OrderByCodeAccessStrategy,
    OrderProcess,
    OrderService,
    OrderStateTransitionEvent,
    Payment,
    Permission,
    PluginCommonModule,
    RequestContext,
    RequestContextService,
    TransactionalConnection,
    UserInputError,
    VendurePlugin,
} from '@vendure/core';
import { gql } from 'graphql-tag';
import { In } from 'typeorm';
import { LatePaymentEvent } from './late-payment.event';
import { CANCELLABLE_INTENT_STATUSES, paymentAmountProblem, refundIsDue } from './order-payment';

declare module '@vendure/core/dist/entity/custom-entity-fields' {
    interface CustomOrderFields {
        refundDue: boolean;
    }
}

const LOG_CONTEXT = 'OrderPayment';
const pl = (value: string) => [{ languageCode: LanguageCode.pl, value }];

/** Codes are random and hard to guess (W15). Carts are not shown, only orders sent to payment or placed. */
export class PaymentLinkAccessStrategy implements OrderByCodeAccessStrategy {
    canAccessOrder(_ctx: RequestContext, order: Order) {
        return !order.active || order.state === 'ArrangingPayment';
    }
}

let connection: TransactionalConnection;

/** W23: the order becomes paid only by a payment of exactly its total. */
export const exactAmountProcess: OrderProcess<never> = {
    init(injector: Injector) {
        connection = injector.get(TransactionalConnection);
    },
    async onTransitionStart(fromState, toState, { ctx, order }) {
        if (fromState !== 'ArrangingPayment') return;
        if (toState !== 'PaymentSettled' && toState !== 'PaymentAuthorized') return;
        const payments = await connection.getRepository(ctx, Payment).find({
            where: { order: { id: order.id }, state: In(['Authorized', 'Settled']) },
        });
        return paymentAmountProblem(order.totalWithTax, payments.map(payment => payment.amount));
    },
};

/** W12: the payment link for an order that waits for payment. */
@Resolver()
export class PaymentLinkResolver {
    constructor(
        private orderService: OrderService,
        private stripeService: StripeService,
    ) {}

    @Mutation()
    @Allow(Permission.Public)
    async createStripePaymentIntentForOrder(@Ctx() ctx: RequestContext, @Args() args: { orderCode: string }) {
        const order = await this.orderService.findOneByCode(ctx, args.orderCode);
        // A cancelled or paid order has no link that works.
        if (!order || order.state !== 'ArrangingPayment') {
            throw new UserInputError('Zamówienie nie czeka na wpłatę.');
        }
        return this.stripeService.createPaymentIntent(ctx, order);
    }
}

/**
 * Watches Stripe webhooks that the Stripe plugin answered with 200 and does what
 * the plugin does not do: flags a refund due (W12, W23) and, when an order is
 * cancelled, cancels its PaymentIntent so the payment link stops working (W12).
 */
@Injectable()
export class PaymentWatcher implements OnApplicationBootstrap {
    constructor(
        private connection: TransactionalConnection,
        private stripeService: StripeService,
        private requestContextService: RequestContextService,
        private orderService: OrderService,
        private eventBus: EventBus,
    ) {}

    onApplicationBootstrap() {
        watcher = this;
        this.eventBus.ofType(OrderStateTransitionEvent).subscribe(event => {
            if (event.toState === 'Cancelled') {
                void this.cancelIntents(event.ctx, event.order.code).catch(error =>
                    Logger.error(`Intents of ${event.order.code} not cancelled: ${error.message}`, LOG_CONTEXT),
                );
            }
        });
    }

    /** Runs after the Stripe plugin has answered. Never throws: a failure here must not touch the webhook. */
    async afterWebhook(rawBody: Buffer, signature: string, channelToken: string) {
        const ctx = await this.requestContextService.create({ apiType: 'admin', channelOrToken: channelToken });
        // The signature is checked again: the metadata above came from an unverified body.
        const event = await this.stripeService.constructEventForChannel(ctx, rawBody, signature);
        if (event.type !== 'payment_intent.succeeded') return;
        const intent = event.data.object as { id: string; metadata: { orderCode?: string } };
        const orderCode = intent.metadata.orderCode;
        if (!orderCode) return;
        // Loaded with its lines: the email event serialises the whole order.
        const order = await this.orderService.findOneByCode(ctx, orderCode);
        if (!order) return;
        const payment = await this.connection
            .getRepository(ctx, Payment)
            .findOne({ where: { transactionId: intent.id, order: { id: order.id } } });
        if (refundIsDue({ recordedOnOrder: Boolean(payment), orderState: order.state })) {
            await this.connection.getRepository(ctx, Order).update(order.id, { customFields: { refundDue: true } });
            await this.eventBus.publish(new LatePaymentEvent(ctx, order));
            Logger.warn(`Order ${orderCode}: money received (${intent.id}) but the order is '${order.state}'. Refund due.`, LOG_CONTEXT);
        }
    }

    private async cancelIntents(ctx: RequestContext, orderCode: string) {
        if (!/^[A-Za-z0-9]+$/.test(orderCode)) return;
        const stripe = await this.stripeService.getStripeClientForChannel(ctx);
        const found = await stripe.paymentIntents.search({ query: `metadata['orderCode']:'${orderCode}'` });
        for (const intent of found.data) {
            if (!(CANCELLABLE_INTENT_STATUSES as readonly string[]).includes(intent.status)) continue;
            try {
                await stripe.paymentIntents.cancel(intent.id);
            } catch (error) {
                // For example a bank transfer that is already processing. If it succeeds, the webhook flags the refund.
                Logger.warn(`Intent ${intent.id} not cancelled: ${(error as Error).message}`, LOG_CONTEXT);
            }
        }
    }
}

let watcher: PaymentWatcher;

function webhookWatcher(
    req: { rawBody?: Buffer; headers: Record<string, unknown>; body?: unknown },
    res: { statusCode: number; once(event: 'finish', listener: () => void): unknown },
    next: () => void,
) {
    res.once('finish', () => {
        const signature = req.headers['stripe-signature'];
        if (res.statusCode !== 200 || !req.rawBody || typeof signature !== 'string') return;
        try {
            const channelToken = JSON.parse(req.rawBody.toString()).data?.object?.metadata?.channelToken;
            if (typeof channelToken !== 'string') return;
            watcher.afterWebhook(req.rawBody, signature, channelToken).catch(error =>
                Logger.error(`Webhook not checked: ${error.message}`, LOG_CONTEXT),
            );
        } catch (error) {
            Logger.error(`Webhook not checked: ${(error as Error).message}`, LOG_CONTEXT);
        }
    });
    next();
}

@VendurePlugin({
    imports: [PluginCommonModule, StripePlugin],
    providers: [PaymentWatcher],
    shopApiExtensions: {
        schema: gql`
            extend type Mutation {
                createStripePaymentIntentForOrder(orderCode: String!): String!
            }
        `,
        resolvers: [PaymentLinkResolver],
    },
    configuration: config => {
        config.customFields.Order.push({
            name: 'refundDue',
            type: 'boolean',
            defaultValue: false,
            nullable: false,
            public: false,
            label: pl('Zwrot do wykonania'),
            description: pl('Pieniądze klienta wpłynęły, a zamówienie nie jest opłacone. Zwróć je w panelu operatora płatności i odznacz to pole.'),
        });
        config.orderOptions.orderByCodeAccessStrategy = new PaymentLinkAccessStrategy();
        config.orderOptions.process.push(exactAmountProcess);
        // After the Stripe plugin, so the raw body is already there.
        config.apiOptions.middleware.push({ route: '/payments/stripe', handler: webhookWatcher, beforeListen: true });
        return config;
    },
    compatibility: '^3.0.0',
})
export class OrderPaymentPlugin {}
