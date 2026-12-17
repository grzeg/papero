import type {CollectionConfig} from 'payload';
import {revalidateTag} from 'next/cache';

// The five shop pages (W19). The owner edits their text in /admin (W17).
export const PAGE_SLUGS = ['contact', 'terms', 'privacy', 'returns', 'about'] as const;
export type PageSlug = (typeof PAGE_SLUGS)[number];

const PAGE_LABELS: Record<PageSlug, string> = {
    contact: 'Kontakt',
    terms: 'Regulamin',
    privacy: 'Polityka prywatności',
    returns: 'Zwroty i reklamacje',
    about: 'O firmie',
};

export const Pages: CollectionConfig = {
    slug: 'pages',
    labels: {singular: 'Strona', plural: 'Strony'},
    admin: {useAsTitle: 'title', defaultColumns: ['title', 'slug', 'updatedAt']},
    access: {
        // Page text is public. Writing needs a logged-in owner (the default for the other operations).
        read: () => true,
    },
    hooks: {
        afterChange: [
            ({doc}) => {
                revalidateTag(`page-${doc.slug}`, {expire: 0});
            },
        ],
    },
    fields: [
        {
            name: 'slug',
            label: 'Strona',
            type: 'select',
            required: true,
            unique: true,
            index: true,
            options: PAGE_SLUGS.map(slug => ({value: slug, label: PAGE_LABELS[slug]})),
        },
        {name: 'title', label: 'Tytuł', type: 'text', required: true, localized: true},
        {
            name: 'metaDescription',
            label: 'Opis dla wyszukiwarki',
            type: 'textarea',
            localized: true,
            maxLength: 200,
        },
        {name: 'content', label: 'Treść', type: 'richText', required: true, localized: true},
    ],
};
