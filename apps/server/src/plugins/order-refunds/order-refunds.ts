/** W13a, W16a: pure rules for cancelling paid orders and recording returns. No Vendure imports, so they run in plain tests. */

/** W13a: the owner may cancel a paid order only before it is sent or handed over. */
const SENT_STATES = ['Shipped', 'PartiallyShipped', 'PartiallyDelivered', 'Delivered', 'Refunded'];

/** States in which money has been paid and the order was not sent yet. Cancelling from them leaves a refund to do. */
const PAID_UNSENT_STATES = ['PaymentSettled', 'ReadyForPickup'];

/** W16a: a return is recorded only for goods that have left the shop. */
export const RETURNABLE_STATES = ['ReadyForPickup', 'Shipped', 'PartiallyShipped', 'PartiallyDelivered', 'Delivered'];

/** W13a: message when the order may not be cancelled any more. */
export function cancelProblem(fromState: string): string | undefined {
    if (!SENT_STATES.includes(fromState)) return;
    return 'Zamówienia wysłanego albo wydanego nie można anulować. Zapisz zwrot przy pozycji.';
}

/** W13a, W13b: cancelling a paid, unsent order leaves money to give back. */
export function cancelLeavesRefund(fromState: string): boolean {
    return PAID_UNSENT_STATES.includes(fromState);
}

export interface LineRefundCheck {
    orderState: string;
    lineQuantity: number;
    /** Gross price of the whole line after discounts, in the smallest currency unit. */
    lineTotal: number;
    refundedQuantity: number;
    refundedAmount: number;
    quantity: number;
    amount: number;
}

/** W16a: what was returned and how much money went back must fit in the line. */
export function lineRefundProblem(check: LineRefundCheck): string | undefined {
    if (!RETURNABLE_STATES.includes(check.orderState)) {
        return 'Zwrot zapisujesz dopiero po wysłaniu albo wydaniu zamówienia. Wcześniej anuluj zamówienie.';
    }
    if (!Number.isInteger(check.quantity) || check.quantity < 1) return 'Podaj liczbę sztuk, co najmniej 1.';
    if (!Number.isInteger(check.amount) || check.amount < 1) return 'Podaj kwotę zwrotu większą od zera.';
    const quantityLeft = check.lineQuantity - check.refundedQuantity;
    if (check.quantity > quantityLeft) return `Do zwrotu zostało ${quantityLeft} szt. tej pozycji.`;
    const amountLeft = check.lineTotal - check.refundedAmount;
    if (check.amount > amountLeft) return 'Kwota zwrotu jest większa niż wartość pozycji.';
}

export interface LineReturn {
    quantity: number;
    refundedQuantity: number;
}

/**
 * W16a: "refunded" only when everything came back. A part leaves the order in its state.
 * At least one unit must have come back: lines emptied by a cancellation (quantity 0)
 * must not make an order with no returns look fully returned.
 */
export function isFullyReturned(lines: LineReturn[]): boolean {
    return lines.some(line => line.refundedQuantity > 0) && lines.every(line => line.refundedQuantity >= line.quantity);
}
