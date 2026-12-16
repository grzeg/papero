import { Args, Mutation, Query, Resolver } from '@nestjs/graphql';
import {
    Allow,
    Ctx,
    EntityNotFoundError,
    ID,
    Injector,
    isGraphQlErrorResult,
    Order,
    OrderLine,
    OrderProcess,
    OrderService,
    Permission,
    PluginCommonModule,
    RequestContext,
    StockMovementService,
    Transaction,
    TransactionalConnection,
    UserInputError,
    VendurePlugin,
} from '@vendure/core';
import { gql } from 'graphql-tag';
import { OrderLineRefund } from './order-line-refund.entity';
import {
    cancelLeavesRefund,
    cancelProblem,
    isFullyReturned,
    lineRefundProblem,
    RETURNABLE_STATES,
} from './order-refunds';

declare module '@vendure/core' {
    interface CustomOrderStates {
        Refunded: never;
    }
}

let connection: TransactionalConnection;

async function refundsOf(ctx: RequestContext, orderId: ID) {
    return connection.getRepository(ctx, OrderLineRefund).find({ where: { orderId } });
}

function returnedUnits(lines: OrderLine[], refunds: OrderLineRefund[]) {
    return lines.map(line => ({
        quantity: line.quantity,
        refundedQuantity: refunds
            .filter(refund => String(refund.orderLineId) === String(line.id))
            .reduce((sum, refund) => sum + refund.quantity, 0),
    }));
}

/** W13a, W13b, W16a: cancelling a paid order, the "refunded" state and what leaves a refund to do. */
export const orderRefundsProcess: OrderProcess<'Refunded'> = {
    transitions: {
        ...Object.fromEntries(
            RETURNABLE_STATES.map(state => [state, { to: ['Refunded'], mergeStrategy: 'merge' as const }]),
        ),
        Refunded: { to: [] },
    },
    init(injector: Injector) {
        connection = injector.get(TransactionalConnection);
    },
    async onTransitionStart(fromState, toState, { ctx, order }) {
        // Vendure's cancelOrder mutation does its work before it asks for this transition, so it is
        // also checked in OrderRefundsResolver.cancelOrder. This stops every other way to cancel.
        if (toState === 'Cancelled') return cancelProblem(fromState);
        if (toState !== 'Refunded') return;
        // "Refunded" is set by the return record that completes the order, never by hand.
        const lines = await connection.getRepository(ctx, OrderLine).find({ where: { order: { id: order.id } } });
        if (!isFullyReturned(returnedUnits(lines, await refundsOf(ctx, order.id)))) {
            return 'Stan "zwrócone" jest tylko wtedy, gdy wróciły wszystkie pozycje. Zapisz zwroty przy pozycjach.';
        }
    },
    async onTransitionEnd(fromState, toState, { order }) {
        if (toState === 'Cancelled' && cancelLeavesRefund(fromState)) {
            order.customFields.refundDue = true;
        }
    },
};

@Resolver()
export class OrderRefundsResolver {
    constructor(
        private connection: TransactionalConnection,
        private orderService: OrderService,
        private stockMovements: StockMovementService,
    ) {}

    @Query()
    @Allow(Permission.ReadOrder)
    orderLineRefunds(@Ctx() ctx: RequestContext, @Args() args: { orderId: ID }) {
        return refundsOf(ctx, args.orderId);
    }

    /** W16a: the owner already refunded in the operator's panel. This saves what and how much. */
    @Transaction()
    @Mutation()
    @Allow(Permission.UpdateOrder)
    async recordLineRefund(
        @Ctx() ctx: RequestContext,
        @Args() args: { input: { orderLineId: ID; quantity: number; amount: number; restock: boolean } },
    ) {
        const { orderLineId, quantity, amount, restock } = args.input;
        const lines = this.connection.getRepository(ctx, OrderLine);
        const line = await lines.findOne({ where: { id: orderLineId }, relations: { order: true } });
        if (!line) throw new EntityNotFoundError('OrderLine', orderLineId);
        // One return at a time per order, so two clicks cannot return the same unit twice.
        const order = await this.connection
            .getRepository(ctx, Order)
            .findOne({ where: { id: line.order.id }, lock: { mode: 'pessimistic_write' } });
        if (!order) throw new EntityNotFoundError('Order', line.order.id);

        const before = (await refundsOf(ctx, order.id)).filter(refund => String(refund.orderLineId) === String(line.id));
        const problem = lineRefundProblem({
            orderState: order.state,
            lineQuantity: line.quantity,
            lineTotal: line.proratedLinePriceWithTax,
            refundedQuantity: before.reduce((sum, refund) => sum + refund.quantity, 0),
            refundedAmount: before.reduce((sum, refund) => sum + refund.amount, 0),
            quantity,
            amount,
        });
        if (problem) throw new UserInputError(problem);

        const saved = await this.connection
            .getRepository(ctx, OrderLineRefund)
            .save(new OrderLineRefund({ orderLineId: line.id, orderId: order.id, quantity, amount, restocked: restock }));
        if (restock) {
            await this.stockMovements.createCancellationsForOrderLines(ctx, [{ orderLineId: line.id, quantity }]);
        }

        const allLines = await lines.find({ where: { order: { id: order.id } } });
        if (isFullyReturned(returnedUnits(allLines, await refundsOf(ctx, order.id)))) {
            const result = await this.orderService.transitionToState(ctx, order.id, 'Refunded');
            if (isGraphQlErrorResult(result)) throw new UserInputError(result.message);
        }
        return saved;
    }

    /**
     * Replaces the core mutation. Vendure's own version zeroes the lines and puts the stock
     * back first, and only then finds out that a sent order may not be cancelled (W13a).
     * The failed transition does not undo that, so the state is checked before anything is touched.
     */
    @Transaction()
    @Mutation()
    @Allow(Permission.UpdateOrder)
    async cancelOrder(@Ctx() ctx: RequestContext, @Args() args: { input: Parameters<OrderService['cancelOrder']>[1] }) {
        const order = await this.connection.getRepository(ctx, Order).findOne({ where: { id: args.input.orderId } });
        if (!order) throw new EntityNotFoundError('Order', args.input.orderId);
        const problem = cancelProblem(order.state);
        if (problem) throw new UserInputError(problem);
        return this.orderService.cancelOrder(ctx, args.input);
    }

    /** W13b: the owner returned the money of a cancelled or wrongly paid order. */
    @Transaction()
    @Mutation()
    @Allow(Permission.UpdateOrder)
    async markRefundDone(@Ctx() ctx: RequestContext, @Args() args: { orderId: ID }) {
        const orders = this.connection.getRepository(ctx, Order);
        const order = await orders.findOne({ where: { id: args.orderId } });
        if (!order) throw new EntityNotFoundError('Order', args.orderId);
        if (!order.customFields.refundDue) throw new UserInputError('To zamówienie nie ma zwrotu do wykonania.');
        await orders.update(order.id, { customFields: { refundDue: false } });
        return true;
    }

    /**
     * Vendure's own cancel refuses an order that is still a cart, so the owner could not
     * close an order waiting for payment. This moves it to cancelled like the 48 hour task does.
     */
    @Transaction()
    @Mutation()
    @Allow(Permission.UpdateOrder)
    async cancelUnpaidOrder(@Ctx() ctx: RequestContext, @Args() args: { orderId: ID }) {
        const order = await this.connection.getRepository(ctx, Order).findOne({ where: { id: args.orderId } });
        if (!order) throw new EntityNotFoundError('Order', args.orderId);
        if (order.state !== 'ArrangingPayment') {
            throw new UserInputError('Tylko zamówienie czekające na wpłatę można anulować w ten sposób.');
        }
        const result = await this.orderService.transitionToState(ctx, order.id, 'Cancelled');
        if (isGraphQlErrorResult(result)) throw new UserInputError(result.message);
        return true;
    }
}

@VendurePlugin({
    imports: [PluginCommonModule],
    entities: [OrderLineRefund],
    adminApiExtensions: {
        schema: gql`
            type OrderLineRefund {
                id: ID!
                createdAt: DateTime!
                orderLineId: ID!
                quantity: Int!
                amount: Money!
                restocked: Boolean!
            }

            input RecordLineRefundInput {
                orderLineId: ID!
                quantity: Int!
                amount: Money!
                restock: Boolean!
            }

            extend type Query {
                orderLineRefunds(orderId: ID!): [OrderLineRefund!]!
            }

            extend type Mutation {
                recordLineRefund(input: RecordLineRefundInput!): OrderLineRefund!
                markRefundDone(orderId: ID!): Boolean!
                cancelUnpaidOrder(orderId: ID!): Boolean!
            }
        `,
        resolvers: [OrderRefundsResolver],
    },
    configuration: config => {
        config.orderOptions.process.push(orderRefundsProcess);
        return config;
    },
    dashboard: './dashboard/index.tsx',
    compatibility: '^3.0.0',
})
export class OrderRefundsPlugin {}
