import type {Metadata} from 'next';
import {notFound} from 'next/navigation';
import {RichText} from '@payloadcms/richtext-lexical/react';
import {SITE_NAME, buildCanonicalUrl} from '@/config/metadata';
import {routing} from '@/platform/i18n/routing';
import {getRouteLocale} from '@/platform/i18n/server';
import {PAGE_SLUGS, type PageSlug} from '@/platform/payload/pages';
import {getPage} from '../data';

function isPageSlug(slug: string): slug is PageSlug {
    return (PAGE_SLUGS as readonly string[]).includes(slug);
}

export async function generateMetadata({params}: PageProps<'/[locale]/info/[slug]'>): Promise<Metadata> {
    const {slug} = await params;
    if (!isPageSlug(slug)) return {};
    const locale = await getRouteLocale();
    const page = await getPage(slug, locale);
    if (!page) return {};
    const path = `/info/${slug}`;
    return {
        title: page.title,
        description: page.metaDescription || undefined,
        alternates: {
            canonical: buildCanonicalUrl(`/${locale}${path}`),
            languages: Object.fromEntries(routing.locales.map(l => [l, buildCanonicalUrl(`/${l}${path}`)])),
        },
        openGraph: {title: `${page.title} | ${SITE_NAME}`, siteName: SITE_NAME},
    };
}

export default async function InfoPage({params}: PageProps<'/[locale]/info/[slug]'>) {
    const {slug} = await params;
    if (!isPageSlug(slug)) notFound();
    const page = await getPage(slug, await getRouteLocale());
    if (!page) notFound();

    return (
        <div className="container mx-auto px-4 py-8 mt-16 max-w-3xl">
            <h1 className="text-3xl font-bold mb-6">{page.title}</h1>
            <RichText data={page.content} className="space-y-4 leading-relaxed" />
        </div>
    );
}
