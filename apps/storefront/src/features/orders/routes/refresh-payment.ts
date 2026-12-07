'use server';

import {updateTag} from 'next/cache';

/** Pobiera stan zamówienia na nowo, razem z koszykiem w nagłówku. */
export async function refreshPayment() {
    updateTag('cart');
    updateTag('active-order');
}
