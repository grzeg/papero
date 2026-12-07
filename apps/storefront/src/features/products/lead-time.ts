export interface LeadTimeData {
    availability?: string | null;
    leadTimeDays?: number | null;
}

/**
 * W10: the order ships once, when everything is ready, so the whole order takes
 * as long as its slowest product. In-stock products add no wait.
 */
export function orderLeadTimeDays(products: Array<LeadTimeData | null | undefined>): number {
    return products.reduce<number>(
        (max, p) => (p?.availability === 'made-to-order' ? Math.max(max, p.leadTimeDays ?? 0) : max),
        0,
    );
}
