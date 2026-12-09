import { EntityHydrator, LanguageCode, OrderService, OrderStateTransitionEvent, PluginCommonModule, VendurePlugin } from '@vendure/core';
import { EmailEventListener, shippingLinesWithMethod, transformOrderLineAssetUrls } from '@vendure/email-plugin';
import { LatePaymentEvent } from '../order-payment/late-payment.event';
import { isWebLink } from './order-emails';

declare module '@vendure/core/dist/entity/custom-entity-fields' {
    interface CustomOrderFields {
        trackingUrl: string | null;
    }
}

const hasCustomer = (event: { order: { customer?: unknown } }) => Boolean(event.order.customer);

/** W15: confirmation, sent when the payment is confirmed. */
export const orderConfirmationEmail = new EmailEventListener('order-confirmation')
    .on(OrderStateTransitionEvent)
    .filter(event => event.toState === 'PaymentSettled' && event.fromState !== 'Modifying' && hasCustomer(event))
    .loadData(async ({ event, injector }) => {
        await injector.get(EntityHydrator).hydrate(event.ctx, event.order, {
            relations: ['lines.featuredAsset', 'shippingLines.shippingMethod'],
        });
        transformOrderLineAssetUrls(event.ctx, event.order, injector);
        return { shippingLines: shippingLinesWithMethod(event.order) };
    })
    .setRecipient(event => event.order.customer!.emailAddress)
    .setFrom('{{ fromAddress }}')
    .setSubject('Potwierdzenie zamówienia {{ order.code }}')
    .setTemplateVars(event => ({
        order: event.order,
        shippingLines: event.data.shippingLines,
    }));

export const orderShippedEmail = new EmailEventListener('order-shipped')
    .on(OrderStateTransitionEvent)
    .filter(event => event.toState === 'Shipped' && hasCustomer(event))
    .loadData(async ({ event, injector }) => {
        const fulfillments = await injector.get(OrderService).getOrderFulfillments(event.ctx, event.order);
        const active = fulfillments.filter(f => f.state !== 'Cancelled');
        return { trackingCode: active.map(f => f.trackingCode).filter(Boolean).pop() ?? null };
    })
    .setRecipient(event => event.order.customer!.emailAddress)
    .setFrom('{{ fromAddress }}')
    .setSubject('Zamówienie {{ order.code }} zostało wysłane')
    .setTemplateVars(event => {
        const link = event.order.customFields.trackingUrl;
        return {
            order: event.order,
            trackingCode: event.data.trackingCode,
            trackingUrl: link && isWebLink(link) ? link : null,
        };
    });

export const orderReadyForPickupEmail = new EmailEventListener('order-ready-for-pickup')
    .on(OrderStateTransitionEvent)
    .filter(event => event.toState === 'ReadyForPickup' && hasCustomer(event))
    .setRecipient(event => event.order.customer!.emailAddress)
    .setFrom('{{ fromAddress }}')
    .setSubject('Zamówienie {{ order.code }} czeka na odbiór')
    .setTemplateVars(event => ({ order: event.order }));

/** W12: money came after cancellation, so it goes back in full. */
export const latePaymentEmail = new EmailEventListener('late-payment')
    .on(LatePaymentEvent)
    .filter(event => hasCustomer(event))
    .setRecipient(event => event.order.customer!.emailAddress)
    .setFrom('{{ fromAddress }}')
    .setSubject('Wpłata do zamówienia {{ order.code }}: zwrot pieniędzy')
    .setTemplateVars(event => ({ order: event.order }));

export const orderEmailHandlers = [orderConfirmationEmail, orderShippedEmail, orderReadyForPickupEmail, latePaymentEmail];

@VendurePlugin({
    imports: [PluginCommonModule],
    configuration: config => {
        config.customFields.Order.push({
            name: 'trackingUrl',
            type: 'string',
            nullable: true,
            public: false,
            label: [{ languageCode: LanguageCode.pl, value: 'Link do śledzenia przesyłki' }],
            description: [{ languageCode: LanguageCode.pl, value: 'Wpisz przed oznaczeniem zamówienia jako wysłane. Trafia do maila "wysłane".' }],
            validate: (value: string | null) => {
                if (value && !isWebLink(value)) return 'Link musi zaczynać się od https://';
            },
        });
        return config;
    },
    compatibility: '^3.0.0',
})
export class OrderEmailsPlugin {}
