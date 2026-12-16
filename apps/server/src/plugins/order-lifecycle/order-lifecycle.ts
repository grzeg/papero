/** W4, W13: pure rules for stock holds and order states. No Vendure imports, so they run in plain tests. */

export const HOLD_HOURS = 48;

const HOUR_MS = 60 * 60 * 1000;

/** W4, W13: an order that reached payment and has no payment for 48 hours is cancelled. */
export function isHoldExpired(heldAt: Date | null | undefined, now: Date): boolean {
    if (!heldAt) return false;
    return now.getTime() - heldAt.getTime() >= HOLD_HOURS * HOUR_MS;
}

export interface FulfilmentContext {
    isPickup: boolean;
    fromState: string;
    /** When the goods reached the customer. Delivery needs it before the order is closed. */
    deliveredAt?: Date | null;
}

/**
 * W13: delivery goes paid → shipped → done, pickup goes paid → ready for pickup → done.
 * The state map already allows both only after payment; this keeps each order on its own path.
 * Returns a message when the move is not allowed.
 */
export function fulfilmentProblem(toState: string, { isPickup, fromState, deliveredAt }: FulfilmentContext): string | undefined {
    if (toState === 'ReadyForPickup' && !isPickup) {
        return 'Tylko zamówienie z odbiorem osobistym może być gotowe do odbioru.';
    }
    if ((toState === 'Shipped' || toState === 'PartiallyShipped') && isPickup) {
        return 'Zamówienie z odbiorem osobistym nie jest wysyłane.';
    }
    if (toState === 'Delivered' && fromState !== 'Shipped' && fromState !== 'ReadyForPickup') {
        return 'Zamówienie kończy się po wysłaniu albo po wydaniu z odbioru.';
    }
    if (toState === 'Delivered' && !isPickup && !deliveredAt) {
        return 'Wpisz datę doręczenia, zanim zakończysz zamówienie.';
    }
    return undefined;
}
