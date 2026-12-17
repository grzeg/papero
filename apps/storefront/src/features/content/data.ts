import config from '@payload-config';
import {cacheLife, cacheTag} from 'next/cache';
import {getPayload} from 'payload';
import type {PageSlug} from '@/platform/payload/pages';

export async function getPage(slug: PageSlug, locale: string) {
    'use cache';
    cacheLife('days');
    cacheTag(`page-${slug}`);

    const payload = await getPayload({config});
    const result = await payload.find({
        collection: 'pages',
        where: {slug: {equals: slug}},
        locale: locale as 'pl' | 'en' | 'de',
        limit: 1,
        depth: 0,
    });
    return result.docs[0] ?? null;
}
