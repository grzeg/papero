'use server';

import {mutate} from '@/platform/vendure/api';
import {graphql} from '@/platform/vendure/graphql';

const CreateStripePaymentIntentForOrderMutation = graphql(`
    mutation CreateStripePaymentIntentForOrder($orderCode: String!) {
        createStripePaymentIntentForOrder(orderCode: $orderCode)
    }
`);

/** Link do zapłaty (W12): PaymentIntent dla zamówienia, które czeka na wpłatę. */
export async function createStripePaymentIntentForOrder(orderCode: string) {
    const result = await mutate(CreateStripePaymentIntentForOrderMutation, {orderCode}, {useAuthToken: true});
    return result.data.createStripePaymentIntentForOrder;
}
