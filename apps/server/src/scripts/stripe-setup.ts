import {
    bootstrapWorker,
    ChannelService,
    CurrencyCode,
    GlobalSettingsService,
    LanguageCode,
    PaymentMethodService,
    RequestContextService,
} from '@vendure/core';

import { config } from '../vendure-config';

/**
 * Tworzy albo aktualizuje metodę płatności "stripe" na kanale domyślnym,
 * z kluczami z .env. Ustawia też kanał domyślny na PLN i polski, bo BLIK i
 * Przelewy24 działają tylko w PLN. Można uruchamiać wielokrotnie.
 */
async function setupStripe() {
    const apiKey = process.env.STRIPE_SECRET_KEY;
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
    if (!apiKey?.startsWith('sk_test_') || !webhookSecret?.startsWith('whsec_')) {
        throw new Error('Ustaw w apps/server/.env testowy STRIPE_SECRET_KEY (sk_test_...) i STRIPE_WEBHOOK_SECRET (whsec_...)');
    }

    const { app } = await bootstrapWorker(config);
    try {
        const ctx = await app.get(RequestContextService).create({ apiType: 'admin' });
        const languages = [LanguageCode.pl, LanguageCode.en];
        const settings = await app.get(GlobalSettingsService).updateSettings(ctx, { availableLanguages: languages });
        if ('errorCode' in settings) throw new Error(String(settings.errorCode));
        const channel = await app.get(ChannelService).getDefaultChannel(ctx);
        const updated = await app.get(ChannelService).update(ctx, {
            id: channel.id,
            defaultCurrencyCode: CurrencyCode.PLN,
            availableCurrencyCodes: [CurrencyCode.PLN],
            defaultLanguageCode: LanguageCode.pl,
            availableLanguageCodes: languages,
        });
        if ('errorCode' in updated) throw new Error(`${updated.errorCode}: ${updated.message}`);
        const paymentMethods = app.get(PaymentMethodService);
        const input = {
            code: 'stripe',
            enabled: true,
            handler: {
                code: 'stripe', // kod handlera z wtyczki Stripe
                arguments: [
                    { name: 'apiKey', value: apiKey },
                    { name: 'webhookSecret', value: webhookSecret },
                ],
            },
            translations: [LanguageCode.pl, LanguageCode.en].map(languageCode => ({
                languageCode,
                name: 'BLIK / Przelewy24',
                description: '',
            })),
        };
        const { items } = await paymentMethods.findAll(ctx, { filter: { code: { eq: input.code } } });
        if (items.length) {
            await paymentMethods.update(ctx, { id: items[0].id, ...input });
        } else {
            await paymentMethods.create(ctx, input);
        }
        console.log('Metoda płatności "stripe" zapisana.');
    } finally {
        await app.close();
    }
}

setupStripe().then(
    () => process.exit(0),
    error => {
        console.error(error);
        process.exit(1);
    },
);
