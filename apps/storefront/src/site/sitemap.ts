import type {MetadataRoute} from 'next';
import {buildCanonicalUrl} from '@/config/metadata';
import {getTopCollections} from '@/features/collections/data';
import {ProductCardFragment} from '@/features/products/graphql';
import {SearchProductsQuery} from '@/features/search/graphql';
import {routing} from '@/platform/i18n/routing';
import {PAGE_SLUGS} from '@/platform/payload/pages';
import {query} from '@/platform/vendure/api';
import {readFragment} from '@/platform/vendure/graphql';

const PAGE_SIZE = 100;

async function getProductSlugs(locale: string): Promise<string[]> {
    const slugs: string[] = [];
    for (let skip = 0; ; skip += PAGE_SIZE) {
        const result = await query(
            SearchProductsQuery,
            {input: {groupByProduct: true, take: PAGE_SIZE, skip}},
            {languageCode: locale},
        );
        const {items, totalItems} = result.data.search;
        slugs.push(...items.map(item => readFragment(ProductCardFragment, item).slug));
        if (skip + PAGE_SIZE >= totalItems) return slugs;
    }
}

// Lists the pages a search engine may index: categories, products and the content pages (W20).
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    const entries: MetadataRoute.Sitemap = [];
    for (const locale of routing.locales) {
        const [collections, productSlugs] = await Promise.all([
            getTopCollections(locale),
            getProductSlugs(locale),
        ]);
        const paths = [
            '',
            ...collections.map(collection => `/collection/${collection.slug}`),
            ...productSlugs.map(slug => `/product/${slug}`),
            ...PAGE_SLUGS.map(slug => `/info/${slug}`),
            '/withdrawal',
        ];
        for (const path of paths) {
            entries.push({url: buildCanonicalUrl(`/${locale}${path}`)});
        }
    }
    return entries;
}
