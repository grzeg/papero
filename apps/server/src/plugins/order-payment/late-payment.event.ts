import { Order, RequestContext, VendureEvent } from '@vendure/core';

/** W12: money arrived for an order that is cancelled or was paid a wrong amount. The customer gets a mail. */
export class LatePaymentEvent extends VendureEvent {
    constructor(
        public ctx: RequestContext,
        public order: Order,
    ) {
        super();
    }
}
