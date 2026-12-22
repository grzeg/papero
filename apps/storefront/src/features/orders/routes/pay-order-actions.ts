'use server';

import {mutate} from '@/platform/vendure/api';
import {graphql} from '@/platform/vendure/graphql';

const CreateStripePaymentIntentForOrderMutation = graphql(`
    mutation CreateStripePaymentIntentForOrder($orderCode: String!) {
        createStripePaymentIntentForOrder(orderCode: $orderCode)
    }
`);

/** Payment link (W12): PaymentIntent for an order that waits for payment. */
export async function createStripePaymentIntentForOrder(orderCode: string) {
    const result = await mutate(CreateStripePaymentIntentForOrderMutation, {orderCode}, {useAuthToken: true});
    return result.data.createStripePaymentIntentForOrder;
}
