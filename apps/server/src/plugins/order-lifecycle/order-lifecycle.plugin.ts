import {
    CustomOrderStates,
    ID,
    Injector,
    LanguageCode,
    Logger,
    Order,
    OrderProcess,
    OrderService,
    Payment,
    PluginCommonModule,
    ProductVariant,
    ProductVariantService,
    RequestContext,
    ScheduledTask,
    ShippingMethod,
    StockAllocationStrategy,
    StockLevelService,
    TransactionalConnection,
    VendurePlugin,
    OrderState,
} from '@vendure/core';
import { In, LessThanOrEqual } from 'typeorm';
import { PICKUP_METHOD_CODE } from '../order-rules/order-rules';
import { fulfilmentProblem, StockDemand, stockProblem, UNPAID_ORDER_HOURS } from './order-lifecycle';

declare module '@vendure/core' {
    interface CustomOrderStates {
        ReadyForPickup: never;
    }
}

declare module '@vendure/core/dist/entity/custom-entity-fields' {
    interface CustomOrderFields {
        awaitingPaymentSince: Date | null;
    }
}

const LOG_CONTEXT = 'OrderLifecycle';

let connection: TransactionalConnection;
let stockLevelService: StockLevelService;
let productVariantService: ProductVariantService;
let orderService: OrderService;

/**
 * W4: the unit is taken when the customer sends the order to payment, not
 * when the money arrives. The later payment step must not take it again.
 */
export class AllocateOnPaymentStartStrategy implements StockAllocationStrategy {
    shouldAllocateStock(_ctx: RequestContext, fromState: OrderState, toState: OrderState) {
        return fromState === 'AddingItems' && toState === 'ArrangingPayment';
    }
}

/**
 * Gives back the units of an order that waited too long for payment.
 * Vendure refuses to cancel an order it still counts as a cart, so the order
 * is closed first. A payment that arrives later is handled in stage 5.
 */
async function cancelUnpaidOrder(ctx: RequestContext, orderId: ID): Promise<boolean> {
    return connection.withTransaction(ctx, async txCtx => {
        const orders = connection.getRepository(txCtx, Order);
        const order = await orders.findOne({ where: { id: orderId }, lock: { mode: 'pessimistic_write' } });
        // Paid or cancelled while we waited for the lock.
        if (!order || order.state !== 'ArrangingPayment') return false;
        await orders.update(order.id, { active: false });
        const result = await orderService.cancelOrder(txCtx, {
            orderId: order.id,
            reason: `Brak wpłaty przez ${UNPAID_ORDER_HOURS} godziny`,
        });
        if ('errorCode' in result) throw new Error(`${result.errorCode}: ${result.message}`);
        return true;
    });
}

/** W4, W13: orders left unpaid for 48 hours become "cancelled" and free their units. */
export const cancelUnpaidOrdersTask = new ScheduledTask({
    id: 'cancel-unpaid-orders',
    description: `Anuluje zamówienia bez wpłaty po ${UNPAID_ORDER_HOURS} godzinach`,
    schedule: cron => cron.every(10).minutes(),
    preventOverlap: true,
    async execute({ scheduledContext: ctx }) {
        const limit = new Date(Date.now() - UNPAID_ORDER_HOURS * 60 * 60 * 1000);
        const expired = await connection.getRepository(ctx, Order).find({
            select: { id: true },
            where: { state: 'ArrangingPayment', customFields: { awaitingPaymentSince: LessThanOrEqual(limit) } },
        });
        let cancelled = 0;
        for (const { id } of expired) {
            try {
                if (await cancelUnpaidOrder(ctx, id)) cancelled++;
            } catch (error) {
                // One bad order must not stop the others. It is tried again on the next run.
                Logger.error(`Order ${id} not cancelled: ${(error as Error).message}`, LOG_CONTEXT);
            }
        }
        return { cancelled };
    },
});

async function stockDemandOf(ctx: RequestContext, order: Order): Promise<StockDemand[]> {
    const variantIds = order.lines.map(line => line.productVariantId);
    if (!variantIds.length) return [];
    // Lock first, so two orders for the last unit are checked one after the other.
    await stockLevelService.lockStockLevelsForVariants(ctx, variantIds);
    const variants = await connection.getRepository(ctx, ProductVariant).find({ where: { id: In(variantIds) } });
    const byId = new Map(variants.map(variant => [String(variant.id), variant]));
    const demand: StockDemand[] = [];
    for (const line of order.lines) {
        const variant = byId.get(String(line.productVariantId));
        if (!variant) continue;
        demand.push({
            variantId: String(variant.id),
            name: variant.name,
            quantity: line.quantity,
            saleable: await productVariantService.getSaleableStockLevel(ctx, variant),
        });
    }
    return demand;
}

/** W4, W13, W14: states around payment, the unit and fulfilment. */
export const orderLifecycleProcess: OrderProcess<keyof CustomOrderStates> = {
    transitions: {
        // W14: after the order goes to payment its lines and prices stay as they are.
        ArrangingPayment: { to: ['PaymentAuthorized', 'PaymentSettled', 'Cancelled'], mergeStrategy: 'replace' },
        PaymentSettled: { to: ['ReadyForPickup'] },
        ReadyForPickup: { to: ['Delivered', 'Cancelled'] },
    },
    init(injector: Injector) {
        connection = injector.get(TransactionalConnection);
        stockLevelService = injector.get(StockLevelService);
        productVariantService = injector.get(ProductVariantService);
        orderService = injector.get(OrderService);
    },
    async onTransitionStart(fromState, toState, { ctx, order }) {
        if (fromState === 'AddingItems' && toState === 'ArrangingPayment') {
            return stockProblem(await stockDemandOf(ctx, order));
        }
        if (toState !== 'Shipped' && toState !== 'PartiallyShipped' && toState !== 'ReadyForPickup') return;
        const methodId = order.shippingLines?.[0]?.shippingMethodId;
        const method = methodId
            ? await connection.getRepository(ctx, ShippingMethod).findOne({ where: { id: methodId } })
            : null;
        const settled = await connection
            .getRepository(ctx, Payment)
            .count({ where: { order: { id: order.id }, state: 'Settled' } });
        return fulfilmentProblem({ toState, isPickup: method?.code === PICKUP_METHOD_CODE, isPaid: settled > 0 });
    },
    onTransitionEnd(fromState, toState, { order }) {
        // Saved by Vendure together with the new state.
        if (fromState === 'AddingItems' && toState === 'ArrangingPayment') {
            order.customFields.awaitingPaymentSince = new Date();
        }
    },
};

const pl = (value: string) => [{ languageCode: LanguageCode.pl, value }];

@VendurePlugin({
    imports: [PluginCommonModule],
    configuration: config => {
        config.customFields.Order.push({
            name: 'awaitingPaymentSince',
            type: 'datetime',
            nullable: true,
            public: false,
            readonly: true,
            label: pl('Czeka na wpłatę od'),
        });
        config.orderOptions.stockAllocationStrategy = new AllocateOnPaymentStartStrategy();
        config.orderOptions.process.push(orderLifecycleProcess);
        config.schedulerOptions.tasks.push(cancelUnpaidOrdersTask);
        return config;
    },
    compatibility: '^3.0.0',
})
export class OrderLifecyclePlugin {}
