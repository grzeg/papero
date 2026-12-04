'use client';

import {useEffect} from 'react';
import {Loader2} from 'lucide-react';
import {useTranslations} from 'next-intl';
import {Button} from '@/components/ui/button';
import {Link} from '@/platform/i18n/navigation';
import {refreshPayment} from './refresh-payment';

const REFRESH_MS = 3000;

/** Powrót z płatności przed webhookiem. Sam powrót niczego nie opłaca (W12). */
export function PaymentPending({code}: {code: string}) {
    const t = useTranslations('OrderConfirmation');

    useEffect(() => {
        const timer = setInterval(() => void refreshPayment(), REFRESH_MS);
        return () => clearInterval(timer);
    }, []);

    return (
        <div className="container mx-auto px-4 py-16 max-w-3xl text-center space-y-6">
            <Loader2 className="mx-auto h-10 w-10 animate-spin text-muted-foreground" aria-hidden="true"/>
            <div role="status" className="space-y-2">
                <h1 className="text-3xl font-bold">{t('paymentPendingTitle')}</h1>
                <p className="text-muted-foreground">{t('paymentPendingText', {code})}</p>
            </div>
            <Button variant="outline" nativeButton={false} render={<Link href="/checkout"/>}>
                {t('backToCheckout')}
            </Button>
        </div>
    );
}
