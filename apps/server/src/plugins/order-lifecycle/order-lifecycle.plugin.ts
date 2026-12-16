import {
    Injector,
    LanguageCode,
    Order,
    OrderProcess,
    OrderService,
    OrderState,
    PluginCommonModule,
    RequestContextService,
    ScheduledTask,
    ShippingMethod,
    StockAllocationStrategy,
    StockMovementService,
    TransactionalConnection,
    VendurePlugin,
    isGraphQlErrorResult,
    Logger,
} from '@vendure/core';
import { LessThanOrEqual } from 'typeorm';
import { PICKUP_METHOD_CODE } from '../order-rules/order-rules';
import { fulfilmentProblem, HOLD_HOURS } from './order-lifecycle';

declare module '@vendure/core' {
    interface CustomOrderStates {
        ReadyForPickup: never;
    }
}

declare module '@vendure/core/dist/entity/custom-entity-fields' {
    interface CustomOrderFields {
        /** When the stock of this order was taken. Empty when no stock is held. */
        stockHeldAt: Date | null;
        /** W13: the day the customer got the goods (delivery) or took them (pickup). */
        deliveredAt: Date | null;
    }
}

const pl = (value: string) => [{ languageCode: LanguageCode.pl, value }];
const loggerCtx = 'OrderLifecyclePlugin';

let connection: TransactionalConnection;
let stockMovements: StockMovementService;

/**
 * W4: stock is taken when the customer goes to payment, not when the payment arrives.
 * Vendure locks the stock rows and checks the stock in the same transaction, so of two
 * customers after the last piece only one passes.
 */
export class HoldStockAtPaymentStrategy implements StockAllocationStrategy {
    shouldAllocateStock(_ctx: unknown, fromState: OrderState, toState: OrderState) {
        return fromState === 'AddingItems' && toState === 'ArrangingPayment';
    }
}

async function isPickupOrder(order: Order, ctx: Parameters<typeof connection.getRepository>[0]) {
    const methodId = order.shippingLines?.[0]?.shippingMethodId;
    if (!methodId) return false;
    const method = await connection.getRepository(ctx, ShippingMethod).findOne({ where: { id: methodId } });
    return method?.code === PICKUP_METHOD_CODE;
}

/** W4, W13: hold the stock on the way to payment, give it back when the order leaves payment unpaid. */
export const orderLifecycleProcess: OrderProcess<'ReadyForPickup'> = {
    transitions: {
        PaymentSettled: { to: ['ReadyForPickup'], mergeStrategy: 'merge' },
        ReadyForPickup: { to: ['Delivered', 'Cancelled'] },
    },
    init(injector: Injector) {
        connection = injector.get(TransactionalConnection);
        stockMovements = injector.get(StockMovementService);
    },
    async onTransitionStart(fromState, toState, { ctx, order }) {
        if (!['ReadyForPickup', 'Shipped', 'PartiallyShipped', 'Delivered'].includes(toState)) return;
        return fulfilmentProblem(toState, {
            fromState,
            isPickup: await isPickupOrder(order, ctx),
            deliveredAt: order.customFields.deliveredAt,
        });
    },
    async onTransitionEnd(fromState, toState, { ctx, order }) {
        if (toState === 'ArrangingPayment' && fromState === 'AddingItems') {
            order.customFields.stockHeldAt = new Date();
        }
        // Pickup is closed at the handover, so that moment is the date.
        if (toState === 'Delivered' && !order.customFields.deliveredAt) {
            order.customFields.deliveredAt = new Date();
        }
        if (fromState === 'ArrangingPayment' && (toState === 'AddingItems' || toState === 'Cancelled')) {
            await stockMovements.createReleasesForOrderLines(
                ctx,
                order.lines.map(line => ({ orderLineId: line.id, quantity: line.quantity })),
            );
            order.customFields.stockHeldAt = null;
        }
    },
};

/** W4, W13: an order that reached payment and got no payment in 48 hours is cancelled and its stock freed. */
export const cancelUnpaidOrdersTask = new ScheduledTask({
    id: 'cancel-unpaid-orders',
    description: `Cancels unpaid orders after ${HOLD_HOURS} hours and releases the stock`,
    schedule: cron => cron.every(10).minutes(),
    async execute({ injector }) {
        const ctx = await injector.get(RequestContextService).create({ apiType: 'admin' });
        const db = injector.get(TransactionalConnection);
        const orders = injector.get(OrderService);
        const cutoff = new Date(Date.now() - HOLD_HOURS * 60 * 60 * 1000);
        const expired = await db.getRepository(ctx, Order).find({
            where: { state: 'ArrangingPayment', customFields: { stockHeldAt: LessThanOrEqual(cutoff) } },
            select: { id: true, code: true },
        });
        let cancelled = 0;
        for (const { id, code } of expired) {
            // One transaction per order, so a failure leaves the others untouched.
            const result = await db.withTransaction(ctx, txCtx => orders.transitionToState(txCtx, id, 'Cancelled'));
            if (isGraphQlErrorResult(result)) {
                Logger.error(`Order ${code} was not cancelled: ${result.message}`, loggerCtx);
            } else {
                cancelled++;
            }
        }
        return { cancelled };
    },
});

@VendurePlugin({
    imports: [PluginCommonModule],
    configuration: config => {
        config.customFields.Order.push({
            name: 'stockHeldAt',
            type: 'datetime',
            nullable: true,
            readonly: true,
            label: pl('Sztuki zajęte od'),
            description: pl('Od tej chwili liczy się 48 godzin na wpłatę.'),
        });
        config.customFields.Order.push({
            name: 'deliveredAt',
            type: 'datetime',
            nullable: true,
            label: pl('Data doręczenia'),
            description: pl('Przy dostawie wpisz datę przed zakończeniem zamówienia. Przy odbiorze uzupełni się sama.'),
        });
        config.orderOptions.stockAllocationStrategy = new HoldStockAtPaymentStrategy();
        config.orderOptions.process.push(orderLifecycleProcess);
        config.schedulerOptions.tasks.push(cancelUnpaidOrdersTask);
        return config;
    },
    compatibility: '^3.0.0',
})
export class OrderLifecyclePlugin {}
