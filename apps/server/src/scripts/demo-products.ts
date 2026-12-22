import { GlobalFlag } from '@vendure/common/lib/generated-types';
import {
    bootstrapWorker,
    CollectionService,
    ID,
    LanguageCode,
    ProductService,
    ProductVariantService,
    RequestContextService,
} from '@vendure/core';

import { config } from '../vendure-config';
import { ensureShopBase, VAT } from './shop-base';

interface DemoProduct {
    slug: string;
    pl: string;
    en: string;
    /** Gross price in grosze. */
    price: number;
    widthCm: number;
    depthCm: number;
    heightCm: number;
    loadCapacityKg: number;
    shippingClass: 'parcel' | 'pallet';
    requiresAssembly: boolean;
    /** Units on hand. Without it the product is made to order. */
    stock?: number;
    leadTimeDays?: number;
}

// Made-up data for trying the shop out. Never real offer data.
const CATEGORIES: Array<{ slug: string; pl: string; en: string; products: DemoProduct[] }> = [
    {
        slug: 'stoly-warsztatowe',
        pl: 'Stoły warsztatowe',
        en: 'Workbenches',
        products: [
            {
                slug: 'demo-stol-150', pl: 'Stół warsztatowy 150 (demo)', en: 'Workbench 150 (demo)', price: 150000,
                widthCm: 150, depthCm: 70, heightCm: 85, loadCapacityKg: 500,
                shippingClass: 'pallet', requiresAssembly: true, leadTimeDays: 14,
            },
            {
                slug: 'demo-stol-120', pl: 'Stół warsztatowy 120 (demo)', en: 'Workbench 120 (demo)', price: 110000,
                widthCm: 120, depthCm: 60, heightCm: 85, loadCapacityKg: 350,
                shippingClass: 'pallet', requiresAssembly: true, stock: 3,
            },
        ],
    },
    {
        slug: 'szafki-narzedziowe',
        pl: 'Szafki narzędziowe',
        en: 'Tool cabinets',
        products: [
            {
                slug: 'demo-szafka-wiszaca', pl: 'Szafka wisząca (demo)', en: 'Wall cabinet (demo)', price: 40000,
                widthCm: 80, depthCm: 30, heightCm: 60, loadCapacityKg: 40,
                shippingClass: 'parcel', requiresAssembly: false, stock: 1,
            },
            {
                slug: 'demo-szafka-jezdna', pl: 'Szafka na kółkach (demo)', en: 'Rolling cabinet (demo)', price: 75000,
                widthCm: 70, depthCm: 45, heightCm: 90, loadCapacityKg: 120,
                shippingClass: 'pallet', requiresAssembly: false, stock: 5,
            },
        ],
    },
    {
        slug: 'regaly',
        pl: 'Regały',
        en: 'Shelving',
        products: [
            {
                slug: 'demo-regal-90', pl: 'Regał warsztatowy 90 (demo)', en: 'Shelving unit 90 (demo)', price: 35000,
                widthCm: 90, depthCm: 40, heightCm: 180, loadCapacityKg: 250,
                shippingClass: 'parcel', requiresAssembly: true, stock: 10,
            },
        ],
    },
];

const LANGUAGES = [LanguageCode.pl, LanguageCode.en];

/**
 * Adds demo categories and products for local work, after the same base settings
 * as shop:setup. Existing records are left alone,
 * so it is safe to rerun. The worker must run afterwards (npm run dev) to fill
 * the categories and the search index.
 */
async function addDemoProducts() {
    if (process.env.APP_ENV !== 'dev') {
        throw new Error('Demo data is for local development only (APP_ENV=dev).');
    }
    const { app } = await bootstrapWorker(config);
    try {
        const { taxCategory, channel } = await ensureShopBase(app);
        // Created after the setup, so that it carries the channel as it is now.
        const ctx = await app.get(RequestContextService).create({ apiType: 'admin' });
        const products = app.get(ProductService);

        const variants = app.get(ProductVariantService);
        const collections = app.get(CollectionService);
        for (const category of CATEGORIES) {
            const productIds: ID[] = [];
            for (const demo of category.products) {
                const existing = await products.findOneBySlug(ctx, demo.slug);
                if (existing) {
                    productIds.push(existing.id);
                    console.log(`Product "${demo.slug}" exists. No change.`);
                    continue;
                }
                const madeToOrder = demo.stock === undefined;
                const product = await products.create(ctx, {
                    translations: LANGUAGES.map(languageCode => ({
                        languageCode,
                        name: languageCode === LanguageCode.pl ? demo.pl : demo.en,
                        slug: demo.slug,
                        description:
                            languageCode === LanguageCode.pl
                                ? 'Przykładowy produkt ze zmyślonymi danymi.'
                                : 'Sample product with made-up data.',
                    })),
                    customFields: {
                        widthCm: demo.widthCm,
                        depthCm: demo.depthCm,
                        heightCm: demo.heightCm,
                        loadCapacityKg: demo.loadCapacityKg,
                        availability: madeToOrder ? 'made-to-order' : 'in-stock',
                        leadTimeDays: demo.leadTimeDays ?? null,
                        requiresAssembly: demo.requiresAssembly,
                        shippingClass: demo.shippingClass,
                    },
                });
                await variants.create(ctx, [
                    {
                        productId: product.id,
                        sku: demo.slug.toUpperCase(),
                        price: channel.pricesIncludeTax
                            ? demo.price
                            : Math.round((demo.price * 100) / (100 + VAT)),
                        taxCategoryId: taxCategory.id,
                        trackInventory: madeToOrder ? GlobalFlag.FALSE : GlobalFlag.TRUE,
                        stockOnHand: demo.stock ?? 0,
                        translations: LANGUAGES.map(languageCode => ({
                            languageCode,
                            name: languageCode === LanguageCode.pl ? demo.pl : demo.en,
                        })),
                    },
                ]);
                productIds.push(product.id);
                console.log(`Product "${demo.slug}" added.`);
            }
            if (await collections.findOneBySlug(ctx, category.slug)) {
                console.log(`Category "${category.slug}" exists. No change.`);
                continue;
            }
            await collections.create(ctx, {
                translations: LANGUAGES.map(languageCode => ({
                    languageCode,
                    name: languageCode === LanguageCode.pl ? category.pl : category.en,
                    slug: category.slug,
                    description: '',
                })),
                filters: [
                    {
                        code: 'product-id-filter',
                        arguments: [
                            { name: 'productIds', value: JSON.stringify(productIds) },
                            { name: 'combineWithAnd', value: 'true' },
                        ],
                    },
                ],
            });
            console.log(`Category "${category.slug}" added.`);
        }
        // Search and category jobs are queued from events. Let them reach the database.
        await new Promise(resolve => setTimeout(resolve, 3000));
    } finally {
        await app.close();
    }
}

addDemoProducts().then(
    () => process.exit(0),
    error => {
        console.error(error);
        process.exit(1);
    },
);
