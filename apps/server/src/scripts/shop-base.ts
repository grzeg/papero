import { INestApplicationContext } from '@nestjs/common';
import {
    ChannelService,
    CountryService,
    CurrencyCode,
    GlobalSettingsService,
    LanguageCode,
    ProductService,
    RequestContextService,
    TaxCategoryService,
    TaxRateService,
    ZoneService,
} from '@vendure/core';

/** Standard Polish rate. The owner changes it in the Dashboard if needed (P9). */
export const VAT = 23;

const only = <T>(result: { items: T[] }): T | undefined => result.items[0];

/**
 * Settings an empty database lacks and without which nothing can be bought:
 * Poland with its zone and VAT rate, and a PLN, Polish-first default channel.
 * Existing records and default zones are left alone, so it is safe to rerun.
 */
export async function ensureShopBase(app: INestApplicationContext) {
    const ctx = await app.get(RequestContextService).create({ apiType: 'admin' });
    const languages = [LanguageCode.pl, LanguageCode.en];

    const countries = app.get(CountryService);
    const country =
        only(await countries.findAll(ctx, { filter: { code: { eq: 'PL' } } })) ??
        (await countries.create(ctx, {
            code: 'PL',
            enabled: true,
            translations: [
                { languageCode: LanguageCode.pl, name: 'Polska' },
                { languageCode: LanguageCode.en, name: 'Poland' },
            ],
        }));
    const zones = app.get(ZoneService);
    const zone =
        (await zones.getAllWithMembers(ctx)).find(z => z.members.some(m => m.code === 'PL')) ??
        (await zones.create(ctx, { name: 'Poland', memberIds: [country.id] }));

    const taxCategories = app.get(TaxCategoryService);
    const taxCategory =
        only(await taxCategories.findAll(ctx, { filter: { name: { eq: `VAT ${VAT}%` } } })) ??
        (await taxCategories.create(ctx, { name: `VAT ${VAT}%`, isDefault: true }));
    const taxRates = app.get(TaxRateService);
    if (!only(await taxRates.findAll(ctx, { filter: { name: { eq: `VAT ${VAT}% PL` } } }))) {
        await taxRates.create(ctx, {
            name: `VAT ${VAT}% PL`,
            enabled: true,
            value: VAT,
            categoryId: taxCategory.id,
            zoneId: zone.id,
        });
    }

    const settings = await app.get(GlobalSettingsService).updateSettings(ctx, { availableLanguages: languages });
    if ('errorCode' in settings) throw new Error(String(settings.errorCode));
    const emptyCatalogue = (await app.get(ProductService).findAll(ctx, { take: 1 })).totalItems === 0;
    const channels = app.get(ChannelService);
    const channel = await channels.getDefaultChannel(ctx);
    const updated = await channels.update(ctx, {
        id: channel.id,
        defaultCurrencyCode: CurrencyCode.PLN,
        availableCurrencyCodes: [CurrencyCode.PLN],
        defaultLanguageCode: LanguageCode.pl,
        availableLanguageCodes: languages,
        defaultTaxZoneId: channel.defaultTaxZone?.id ?? zone.id,
        defaultShippingZoneId: channel.defaultShippingZone?.id ?? zone.id,
        // Prices are entered gross. Switching this later would reprice existing products.
        ...(emptyCatalogue ? { pricesIncludeTax: true } : {}),
    });
    if ('errorCode' in updated) throw new Error(`${updated.errorCode}: ${updated.message}`);
    return { taxCategory, channel: updated };
}
