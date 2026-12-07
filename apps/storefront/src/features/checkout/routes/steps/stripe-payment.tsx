'use client';

import {FormEvent, useEffect, useState} from 'react';
import {Elements, PaymentElement, useElements, useStripe} from '@stripe/react-stripe-js';
import {loadStripe, type Stripe, type StripeElementLocale} from '@stripe/stripe-js';
import {Loader2} from 'lucide-react';
import {useLocale, useTranslations} from 'next-intl';
import {Button} from '@/components/ui/button';
import {getPathname} from '@/platform/i18n/navigation';
import {useCheckout} from '../checkout-provider';
import {createStripePaymentIntent, lockOrderForStripePayment} from '../actions';

let stripePromise: Promise<Stripe | null> | undefined;

export default function StripePayment({publishableKey}: {publishableKey: string}) {
    const t = useTranslations('Checkout');
    const locale = useLocale();
    const {order} = useCheckout();
    const amount = order.totalWithTax;
    const [intent, setIntent] = useState<{amount: number; clientSecret: string | null}>();
    stripePromise ??= loadStripe(publishableKey);

    useEffect(() => {
        let active = true;
        createStripePaymentIntent()
            .catch((cause) => {
                console.error('Error creating Stripe PaymentIntent:', cause);
                return null;
            })
            .then((clientSecret) => {
                if (active) setIntent({amount, clientSecret});
            });
        return () => {
            active = false;
        };
    }, [amount]);

    if (intent?.amount !== amount) {
        return <Loader2 className="mx-auto h-6 w-6 animate-spin" aria-label={t('paymentLoading')}/>;
    }

    if (!intent.clientSecret) {
        return <p role="alert" className="text-sm text-destructive">{t('paymentUnavailable')}</p>;
    }

    return (
        <Elements
            key={intent.clientSecret}
            stripe={stripePromise}
            options={{clientSecret: intent.clientSecret, locale: locale as StripeElementLocale}}
        >
            <StripeForm clientSecret={intent.clientSecret}/>
        </Elements>
    );
}

function StripeForm({clientSecret}: {clientSecret: string}) {
    const t = useTranslations('Checkout');
    const locale = useLocale();
    const stripe = useStripe();
    const elements = useElements();
    const {order} = useCheckout();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleSubmit = async (event: FormEvent) => {
        event.preventDefault();
        if (!stripe || !elements) return;

        setLoading(true);
        setError(null);
        try {
            const submitted = await elements.submit();
            if (submitted.error) {
                setError(submitted.error.message ?? t('paymentFailed'));
                return;
            }

            const lock = await lockOrderForStripePayment(clientSecret);
            if (!lock.ok) {
                setError(lock.reason === 'refused' ? lock.message : t('paymentAmountChanged'));
                return;
            }
            const returnPath = getPathname({href: `/order-confirmation/${order.code}`, locale});
            // Przy powodzeniu przeglądarka przechodzi na return_url.
            const result = await stripe.confirmPayment({
                elements,
                confirmParams: {return_url: new URL(returnPath, window.location.origin).href},
            });
            setError(result.error.message ?? t('paymentFailed'));
        } catch (cause) {
            console.error('Error paying with Stripe:', cause);
            setError(t('paymentFailed'));
        } finally {
            setLoading(false);
        }
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            <PaymentElement
                options={{
                    defaultValues: {
                        billingDetails: {
                            email: order.customer?.emailAddress,
                            name: order.customer ? `${order.customer.firstName} ${order.customer.lastName}` : undefined,
                        },
                    },
                }}
                onLoadError={() => setError(t('paymentUnavailable'))}
            />
            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
            <Button type="submit" disabled={!stripe || loading} size="lg" className="w-full">
                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin"/>}
                {t('placeOrder')}
            </Button>
        </form>
    );
}
