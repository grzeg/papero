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
 * Creates or updates the "stripe" payment method on the default channel,
 * with the keys from .env. Also sets the default channel to PLN and Polish,
 * because BLIK and Przelewy24 work only in PLN. Safe to rerun.
 */
async function setupStripe() {
    const apiKey = process.env.STRIPE_SECRET_KEY;
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
    // Locally only test keys, so a live key never ends up in a dev database. On the server only live keys.
    const isDev = process.env.APP_ENV === 'dev';
    const keyPrefix = isDev ? 'sk_test_' : 'sk_live_';
    if (!apiKey?.startsWith(keyPrefix) || !webhookSecret?.startsWith('whsec_')) {
        throw new Error(`Set STRIPE_SECRET_KEY (${keyPrefix}...) and STRIPE_WEBHOOK_SECRET (whsec_...) in the environment`);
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
                code: 'stripe', // handler code from the Stripe plugin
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
        console.log('Payment method "stripe" saved.');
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
