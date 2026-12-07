'use server';

import {updateTag} from 'next/cache';

/** Refetches the order state, including the cart in the header. */
export async function refreshPayment() {
    updateTag('cart');
    updateTag('active-order');
}
