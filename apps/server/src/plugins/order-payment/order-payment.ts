// Payment rules from the PRD (W12, W23). Kept free of Vendure imports so they
// can be tested alone. Messages are shown to the owner.

/**
 * W23: the order counts as paid only when the confirmed payments add up to its
 * total exactly. More money than the total is as wrong as less.
 */
export function paymentAmountProblem(orderTotal: number, paymentAmounts: number[]): string | undefined {
    const paid = paymentAmounts.reduce((sum, amount) => sum + amount, 0);
    if (paid === orderTotal) return;
    return `Kwota wpłaty (${paid}) różni się od kwoty zamówienia (${orderTotal}).`;
}

export interface ConfirmedPayment {
    /** Is the confirmed payment saved as a payment of the order. */
    recordedOnOrder: boolean;
    orderState: string;
}

/**
 * W12: the operator confirmed money, but the order did not become paid by it.
 * That is a late payment after cancellation, or a payment of a wrong amount.
 * The owner then sees "refund due" until they mark the refund as done.
 * A paid order cancelled by the owner is not flagged here: that is W13a.
 */
export function refundIsDue({ recordedOnOrder, orderState }: ConfirmedPayment): boolean {
    return !recordedOnOrder || orderState === 'ArrangingPayment';
}

/** Intents of an order that can still take money. Cancelling them kills the payment link. */
export const CANCELLABLE_INTENT_STATUSES = [
    'requires_payment_method',
    'requires_confirmation',
    'requires_action',
] as const;
