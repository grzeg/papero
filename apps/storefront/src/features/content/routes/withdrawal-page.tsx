import type {Metadata} from 'next';
import {getTranslations} from 'next-intl/server';
import {buildCanonicalUrl} from '@/config/metadata';
import {routing} from '@/platform/i18n/routing';
import {getRouteLocale} from '@/platform/i18n/server';
import {WithdrawalForm} from './withdrawal-form';

export async function generateMetadata(): Promise<Metadata> {
    const locale = await getRouteLocale();
    const t = await getTranslations({locale, namespace: 'Withdrawal'});
    return {
        title: t('title'),
        description: t('intro'),
        alternates: {
            canonical: buildCanonicalUrl(`/${locale}/withdrawal`),
            languages: Object.fromEntries(routing.locales.map(l => [l, buildCanonicalUrl(`/${l}/withdrawal`)])),
        },
    };
}

export default async function WithdrawalPage() {
    const t = await getTranslations({locale: await getRouteLocale(), namespace: 'Withdrawal'});
    return (
        <div className="container mx-auto px-4 py-8 mt-16 max-w-xl">
            <h1 className="text-3xl font-bold mb-2">{t('title')}</h1>
            <p className="text-muted-foreground mb-6">{t('intro')}</p>
            <WithdrawalForm />
        </div>
    );
}
