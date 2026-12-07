// Cart and delivery rules from the PRD (W7, W8, W9, W11). Kept free of Vendure
// imports so they can be tested alone. Messages are shown to the customer.

export const PICKUP_METHOD_CODE = 'pickup';
export const COURIER_METHOD_CODE = 'courier';

export interface ShippingRates {
    parcel: number;
    pallet: number;
}

/**
 * W7: the order pays once, for the most expensive shipping class in the cart.
 * A line without a known class is charged the most expensive rate, so a data
 * error never makes delivery cheaper than it should be.
 */
export function shippingRate(classes: Array<string | null | undefined>, rates: ShippingRates): number {
    if (!classes.length) return 0;
    const highest = Math.max(rates.parcel, rates.pallet);
    return Math.max(
        ...classes.map(c => (c === 'parcel' || c === 'pallet' ? rates[c] : highest)),
    );
}

export function normalizeNip(value: string): string {
    return value.replace(/^\s*PL/i, '').replace(/[\s-]/g, '');
}

/** W11: ten digits with a valid check digit. */
export function isValidNip(value: string): boolean {
    const nip = normalizeNip(value);
    if (!/^\d{10}$/.test(nip)) return false;
    const weights = [6, 5, 7, 2, 3, 4, 5, 6, 7];
    const sum = weights.reduce((acc, w, i) => acc + w * Number(nip[i]), 0);
    const check = sum % 11;
    return check !== 10 && check === Number(nip[9]);
}

export function orderLimitMessage(limit: number): string {
    return `Zamówienie może mieć najwyżej ${limit} szt. Przy większym zamówieniu napisz do nas.`;
}

export function deliveryLimitMessage(limit: number): string {
    return `Z dostawą wysyłamy najwyżej ${limit} szt. Napisz do nas albo wybierz odbiór osobisty.`;
}

/** W9: the higher limit applies to every order, whatever the delivery method. */
export function quantityProblem(quantity: number, orderLimit: number): string | undefined {
    if (quantity > orderLimit) return orderLimitMessage(orderLimit);
}

export interface CheckoutState {
    quantity: number;
    orderLimit: number;
    deliveryLimit: number;
    isPickup: boolean;
    hasAddress: boolean;
    hasPhone: boolean;
    wantsInvoice: boolean;
    invoiceNip?: string | null;
    invoiceCompanyName?: string | null;
}

/** Why the order cannot go to payment yet, or undefined when it can. */
export function checkoutProblem(s: CheckoutState): string | undefined {
    const tooMany = quantityProblem(s.quantity, s.orderLimit);
    if (tooMany) return tooMany;
    if (!s.isPickup && s.quantity > s.deliveryLimit) return deliveryLimitMessage(s.deliveryLimit);
    if (!s.hasPhone) return 'Podaj numer telefonu.';
    // W8: pickup needs no address.
    if (!s.isPickup && !s.hasAddress) return 'Podaj adres dostawy.';
    if (s.wantsInvoice) {
        if (!s.invoiceNip || !isValidNip(s.invoiceNip)) return 'Popraw NIP do faktury.';
        if (!s.invoiceCompanyName?.trim()) return 'Podaj nazwę firmy do faktury.';
    }
}
