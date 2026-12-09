// Order state rules from the PRD (W4, W13). Kept free of Vendure imports so
// they can be tested alone. Messages are shown to the owner or the customer.

/** W12, W13: an order without payment is cancelled after this many hours. */
export const UNPAID_ORDER_HOURS = 48;

const HOUR_MS = 60 * 60 * 1000;

/** W13: has the order waited for payment longer than the limit. */
export function isUnpaidTooLong(since: Date | null | undefined, now: Date): boolean {
    if (!since) return false;
    return now.getTime() - since.getTime() >= UNPAID_ORDER_HOURS * HOUR_MS;
}

export interface StockDemand {
    variantId: string;
    name: string;
    quantity: number;
    /** Units still free to sell. Untracked variants never run out. */
    saleable: number;
}

/**
 * W4: only the order that finds enough free units takes them. Several lines of
 * one variant count together, so the check matches what will be allocated.
 */
export function stockProblem(lines: StockDemand[]): string | undefined {
    const wanted = new Map<string, StockDemand & { total: number }>();
    for (const line of lines) {
        const entry = wanted.get(line.variantId);
        if (entry) entry.total += line.quantity;
        else wanted.set(line.variantId, { ...line, total: line.quantity });
    }
    const short = [...wanted.values()].filter(entry => entry.total > entry.saleable);
    if (!short.length) return;
    const names = short.map(entry => entry.name).join(', ');
    return `Ktoś właśnie zamówił ostatnie sztuki: ${names}. Zmień koszyk.`;
}

export interface FulfilmentCheck {
    toState: string;
    isPickup: boolean;
    isPaid: boolean;
}

/**
 * W13: nothing is sent or made ready for pickup before a confirmed payment.
 * Delivery goes to "shipped", pickup to "ready for pickup".
 */
export function fulfilmentProblem({ toState, isPickup, isPaid }: FulfilmentCheck): string | undefined {
    const isShipping = toState === 'Shipped' || toState === 'PartiallyShipped';
    if (!isShipping && toState !== 'ReadyForPickup') return;
    if (!isPaid) return 'Zamówienie nie ma potwierdzonej wpłaty.';
    if (isShipping && isPickup) return 'Zamówienie z odbiorem osobistym nie jest wysyłane.';
    if (toState === 'ReadyForPickup' && !isPickup) return 'Tylko zamówienie z odbiorem osobistym może być gotowe do odbioru.';
}
