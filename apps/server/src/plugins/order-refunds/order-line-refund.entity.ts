import { DeepPartial, EntityId, ID, Money, Order, OrderLine, VendureEntity } from '@vendure/core';
import { Column, Entity, Index, ManyToOne } from 'typeorm';

/** W16a: what came back from one order line, and how much money went back for it. Written after the owner refunded in the payment operator's panel. */
@Entity()
export class OrderLineRefund extends VendureEntity {
    constructor(input?: DeepPartial<OrderLineRefund>) {
        super(input);
    }

    @Index()
    @ManyToOne(() => OrderLine, { onDelete: 'CASCADE' })
    orderLine: OrderLine;

    @EntityId()
    orderLineId: ID;

    @Index()
    @ManyToOne(() => Order, { onDelete: 'CASCADE' })
    order: Order;

    @EntityId()
    orderId: ID;

    @Column()
    quantity: number;

    /** Gross, in the smallest currency unit. */
    @Money()
    amount: number;

    /** Did the units go back to the offer. */
    @Column()
    restocked: boolean;
}
