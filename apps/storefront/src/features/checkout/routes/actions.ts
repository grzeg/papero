'use server';

import {mutate} from '@/platform/vendure/api';
import {SetOrderShippingAddressMutation, SetOrderBillingAddressMutation, SetOrderShippingMethodMutation, AddPaymentToOrderMutation, TransitionOrderToStateMutation, SetCustomerForOrderMutation, CreateStripePaymentIntentMutation, SetOrderCustomFieldsMutation} from '@/features/checkout/graphql';
import {revalidatePath, updateTag} from 'next/cache';
import {redirect} from '@/platform/i18n/navigation';
import {getLocale} from 'next-intl/server';

interface AddressInput {
    fullName: string;
    streetLine1: string;
    streetLine2?: string;
    city: string;
    province: string;
    postalCode: string;
    countryCode: string;
    phoneNumber: string;
    company?: string;
}

export async function setShippingAddress(
    shippingAddress: AddressInput,
    useSameForBilling: boolean
) {
    const shippingResult = await mutate(
        SetOrderShippingAddressMutation,
        {input: shippingAddress},
        {useAuthToken: true}
    );

    if (shippingResult.data.setOrderShippingAddress.__typename !== 'Order') {
        throw new Error('Failed to set shipping address');
    }

    if (useSameForBilling) {
        await mutate(
            SetOrderBillingAddressMutation,
            {input: shippingAddress},
            {useAuthToken: true}
        );
    }

    const locale = await getLocale();
    revalidatePath(`/${locale}/checkout`);
}

export async function setShippingMethod(shippingMethodId: string) {
    const result = await mutate(
        SetOrderShippingMethodMutation,
        {shippingMethodId: [shippingMethodId]},
        {useAuthToken: true}
    );

    if (result.data.setOrderShippingMethod.__typename !== 'Order') {
        throw new Error('Failed to set shipping method');
    }

    const locale = await getLocale();
    revalidatePath(`/${locale}/checkout`);
}

/**
 * Moves the order to payment. Returns why the server refused (W8, W9, W11),
 * or null when the order is waiting for payment.
 */
export async function transitionToArrangingPayment(): Promise<string | null> {
    const result = await mutate(
        TransitionOrderToStateMutation,
        {state: 'ArrangingPayment'},
        {useAuthToken: true}
    );

    const transition = result.data.transitionOrderToState;
    // A payment retry: the order is already waiting for payment.
    if (transition?.__typename === 'OrderStateTransitionError' && transition.fromState !== 'ArrangingPayment') {
        return transition.transitionError || transition.message;
    }

    const locale = await getLocale();
    revalidatePath(`/${locale}/checkout`);
    return null;
}

/**
 * Creates a PaymentIntent for the active order, or returns the existing one for
 * the same amount. The form needs it up front, because BLIK does not work in the
 * Payment Element without one. Does not lock the order yet.
 */
export async function createStripePaymentIntent() {
    const result = await mutate(CreateStripePaymentIntentMutation, {}, {useAuthToken: true});

    return result.data.createStripePaymentIntent;
}

/**
 * Locks the order before payment. Returns false if the amount changed since the
 * form was shown. Does not add the payment: only the Stripe webhook does that.
 */
export async function lockOrderForStripePayment(
    clientSecret: string,
): Promise<{ok: true} | {ok: false; reason: 'amountChanged'} | {ok: false; reason: 'refused'; message: string}> {
    const refused = await transitionToArrangingPayment();
    if (refused) return {ok: false, reason: 'refused', message: refused};

    return await createStripePaymentIntent() === clientSecret
        ? {ok: true}
        : {ok: false, reason: 'amountChanged'};
}

export async function placeOrder(paymentMethodCode: string) {
    // First, transition the order to ArrangingPayment state
    const refused = await transitionToArrangingPayment();
    if (refused) throw new Error(refused);

    // Prepare metadata based on payment method
    const metadata: Record<string, unknown> = {};

    // For standard payment, include the required fields
    if (paymentMethodCode === 'standard-payment') {
        metadata.shouldDecline = false;
        metadata.shouldError = false;
        metadata.shouldErrorOnSettle = false;
    }

    // Add payment to the order
    const result = await mutate(
        AddPaymentToOrderMutation,
        {
            input: {
                method: paymentMethodCode,
                metadata,
            },
        },
        {useAuthToken: true}
    );

    if (result.data.addPaymentToOrder.__typename !== 'Order') {
        const errorResult = result.data.addPaymentToOrder;
        throw new Error(
            `Failed to place order: ${errorResult.errorCode} - ${errorResult.message}`
        );
    }

    const orderCode = result.data.addPaymentToOrder.code;

    // Update the cart tag to immediately invalidate cached cart data
    updateTag('cart');
    updateTag('active-order');

    const locale = await getLocale();
    redirect({href: `/order-confirmation/${orderCode}`, locale});
}

interface GuestCustomerInput {
    emailAddress: string;
    firstName: string;
    lastName: string;
    phoneNumber: string;
}

export type SetCustomerForOrderResult =
    | { success: true }
    | { success: false; errorCode: 'EMAIL_CONFLICT'; message: string }
    | { success: false; errorCode: 'GUEST_CHECKOUT_DISABLED'; message: string }
    | { success: false; errorCode: 'NO_ACTIVE_ORDER'; message: string }
    | { success: false; errorCode: 'UNKNOWN'; message: string };

export async function setCustomerForOrder(
    input: GuestCustomerInput
): Promise<SetCustomerForOrderResult> {
    const result = await mutate(
        SetCustomerForOrderMutation,
        { input },
        { useAuthToken: true }
    );

    const response = result.data.setCustomerForOrder;

    switch (response.__typename) {
        case 'Order': {
            const locale = await getLocale();
            revalidatePath(`/${locale}/checkout`);
            return { success: true };
        }
        case 'AlreadyLoggedInError':
            return { success: true };
        case 'EmailAddressConflictError':
            return { success: false, errorCode: 'EMAIL_CONFLICT', message: response.message };
        case 'GuestCheckoutError':
            return { success: false, errorCode: 'GUEST_CHECKOUT_DISABLED', message: response.message };
        case 'NoActiveOrderError':
            return { success: false, errorCode: 'NO_ACTIVE_ORDER', message: response.message };
        default:
            return { success: false, errorCode: 'UNKNOWN', message: 'Unknown error' };
    }
}

export interface OrderDetailsInput {
    wantsInvoice: boolean;
    invoiceNip: string;
    invoiceCompanyName: string;
    referralSource: string;
}

/**
 * W11 and W20a: invoice data and "how did you hear about us?". The server checks the NIP;
 * an error is returned for the form to show.
 */
export async function setOrderDetails(input: OrderDetailsInput): Promise<{success: true} | {success: false; message: string}> {
    const customFields = {
        wantsInvoice: input.wantsInvoice,
        invoiceNip: input.wantsInvoice ? input.invoiceNip.replace(/^\s*PL/i, '').replace(/[\s-]/g, '') : null,
        invoiceCompanyName: input.wantsInvoice ? input.invoiceCompanyName.trim() : null,
        referralSource: input.referralSource || null,
    };
    try {
        const result = await mutate(SetOrderCustomFieldsMutation, {input: {customFields}}, {useAuthToken: true});
        const order = result.data.setOrderCustomFields;
        if (order.__typename !== 'Order') return {success: false, message: order.message};
    } catch (cause) {
        return {success: false, message: cause instanceof Error ? cause.message : String(cause)};
    }
    const locale = await getLocale();
    revalidatePath(`/${locale}/checkout`);
    return {success: true};
}
