import {
    bootstrapWorker,
    LanguageCode,
    RequestContextService,
    ShippingMethodService,
} from '@vendure/core';

import { COURIER_METHOD_CODE, PICKUP_METHOD_CODE } from '../plugins/order-rules/order-rules';
import { config } from '../vendure-config';

const translations = (name: string, description = '') =>
    [LanguageCode.pl, LanguageCode.en].map(languageCode => ({ languageCode, name, description }));

/**
 * Creates the two shipping methods on the default channel: courier (W7, W9) and
 * pickup (W8). An existing method is left alone, so rerunning never overwrites
 * the rates the owner set in the Dashboard. The courier rates are test values
 * (P3): the owner replaces them in the Dashboard.
 */
async function setupShipping() {
    const { app } = await bootstrapWorker(config);
    try {
        const ctx = await app.get(RequestContextService).create({ apiType: 'admin' });
        const shippingMethods = app.get(ShippingMethodService);
        const methods = [
            {
                code: COURIER_METHOD_CODE,
                fulfillmentHandler: 'manual-fulfillment',
                checker: { code: 'delivery-quantity-limit', arguments: [] },
                calculator: {
                    code: 'shipping-class-calculator',
                    arguments: [
                        { name: 'parcelRate', value: '3000' },
                        { name: 'palletRate', value: '20000' },
                        { name: 'taxRate', value: '23' },
                    ],
                },
                translations: translations('Dostawa', 'Jedna wysyłka, gdy gotowe jest całe zamówienie.'),
            },
            {
                code: PICKUP_METHOD_CODE,
                fulfillmentHandler: 'manual-fulfillment',
                checker: {
                    code: 'default-shipping-eligibility-checker',
                    arguments: [{ name: 'orderMinimum', value: '0' }],
                },
                calculator: {
                    code: 'default-shipping-calculator',
                    arguments: [
                        { name: 'rate', value: '0' },
                        { name: 'includesTax', value: 'include' },
                        { name: 'taxRate', value: '0' },
                    ],
                },
                translations: translations('Odbiór osobisty'),
            },
        ];
        for (const input of methods) {
            const { items } = await shippingMethods.findAll(ctx, { filter: { code: { eq: input.code } } });
            if (items.length) {
                console.log(`Metoda dostawy "${input.code}" już jest. Bez zmian.`);
            } else {
                await shippingMethods.create(ctx, input);
                console.log(`Metoda dostawy "${input.code}" dodana.`);
            }
        }
    } finally {
        await app.close();
    }
}

setupShipping().then(
    () => process.exit(0),
    error => {
        console.error(error);
        process.exit(1);
    },
);
