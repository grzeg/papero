'use client';

import {FormEvent, useEffect, useState} from 'react';
import {Elements, PaymentElement, useElements, useStripe} from '@stripe/react-stripe-js';
import {loadStripe, type Stripe, type StripeElementLocale} from '@stripe/stripe-js';
import {Loader2} from 'lucide-react';
import {useLocale, useTranslations} from 'next-intl';
import {Button} from '@/components/ui/button';
import {getPathname} from '@/platform/i18n/navigation';
import {createStripePaymentIntentForOrder} from './pay-order-actions';

let stripePromise: Promise<Stripe | null> | undefined;

/** Płatność zamówienia, które czeka na wpłatę, po zamknięciu okna albo z linku w mailu (W12). */
export function PayOrder({code, publishableKey}: {code: string; publishableKey: string}) {
    const t = useTranslations('OrderConfirmation');
    const locale = useLocale() as StripeElementLocale;
    const [clientSecret, setClientSecret] = useState<string | null | undefined>();
    stripePromise ??= loadStripe(publishableKey);

    useEffect(() => {
        let active = true;
        createStripePaymentIntentForOrder(code)
            .catch((cause) => {
                console.error('Error creating Stripe PaymentIntent:', cause);
                return null;
            })
            .then((secret) => {
                if (active) setClientSecret(secret);
            });
        return () => {
            active = false;
        };
    }, [code]);

    if (clientSecret === undefined) {
        return <Loader2 className="mx-auto h-6 w-6 animate-spin" aria-label={t('payLoading')}/>;
    }
    if (!clientSecret) {
        return <p role="alert" className="text-sm text-destructive">{t('payUnavailable')}</p>;
    }
    return (
        <Elements key={clientSecret} stripe={stripePromise} options={{clientSecret, locale}}>
            <PayForm code={code}/>
        </Elements>
    );
}

function PayForm({code}: {code: string}) {
    const t = useTranslations('OrderConfirmation');
    const locale = useLocale();
    const stripe = useStripe();
    const elements = useElements();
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
                setError(submitted.error.message ?? t('payFailed'));
                return;
            }
            const returnPath = getPathname({href: `/order-confirmation/${code}`, locale});
            // Przy powodzeniu przeglądarka przechodzi na return_url.
            const result = await stripe.confirmPayment({
                elements,
                confirmParams: {return_url: new URL(returnPath, window.location.origin).href},
            });
            setError(result.error.message ?? t('payFailed'));
        } catch (cause) {
            console.error('Error paying with Stripe:', cause);
            setError(t('payFailed'));
        } finally {
            setLoading(false);
        }
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            <PaymentElement onLoadError={() => setError(t('payUnavailable'))}/>
            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
            <Button type="submit" disabled={!stripe || loading} size="lg" className="w-full">
                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin"/>}
                {t('payButton')}
            </Button>
        </form>
    );
}
