// Product data that the product card must show (W2) and without which a product
// may not be on sale (W3). Kept free of Vendure imports so it can be tested alone.

export const AVAILABILITY = ['in-stock', 'made-to-order'] as const;
export const SHIPPING_CLASSES = ['parcel', 'pallet'] as const;

export type Availability = (typeof AVAILABILITY)[number];
export type ShippingClass = (typeof SHIPPING_CLASSES)[number];

export interface ProductSaleData {
    widthCm?: number | null;
    depthCm?: number | null;
    heightCm?: number | null;
    loadCapacityKg?: number | null;
    availability?: string | null;
    leadTimeDays?: number | null;
    shippingClass?: string | null;
}

// Owner-facing names of the fields, shown in the error that blocks the sale.
const FIELD_LABELS: Record<keyof ProductSaleData, string> = {
    widthCm: 'szerokość',
    depthCm: 'głębokość',
    heightCm: 'wysokość',
    loadCapacityKg: 'nośność',
    availability: 'dostępność',
    leadTimeDays: 'czas wykonania',
    shippingClass: 'klasa dostawy',
};

function isPositive(value: number | null | undefined): boolean {
    return typeof value === 'number' && Number.isFinite(value) && value > 0;
}

/** Fields that stop the product from being sold. Empty when the product is complete. */
export function missingSaleFields(data: ProductSaleData | null | undefined): Array<keyof ProductSaleData> {
    const d = data ?? {};
    const missing: Array<keyof ProductSaleData> = [];
    for (const field of ['widthCm', 'depthCm', 'heightCm', 'loadCapacityKg'] as const) {
        if (!isPositive(d[field])) missing.push(field);
    }
    if (!AVAILABILITY.includes(d.availability as Availability)) missing.push('availability');
    if (d.availability === 'made-to-order' && !isPositive(d.leadTimeDays)) missing.push('leadTimeDays');
    if (!SHIPPING_CLASSES.includes(d.shippingClass as ShippingClass)) missing.push('shippingClass');
    return missing;
}

export function incompleteProductMessage(missing: Array<keyof ProductSaleData>): string {
    return `Produkt nie może być w sprzedaży bez tych danych: ${missing.map(f => FIELD_LABELS[f]).join(', ')}.`;
}
