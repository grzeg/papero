import {defineRouting} from 'next-intl/routing';

export const routing = defineRouting({
    locales: ['pl', 'en', 'de'],
    defaultLocale: 'pl',
});

export type Locale = (typeof routing.locales)[number];

export const localeNames: Record<Locale, string> = {
    pl: 'Polski',
    en: 'English',
    de: 'Deutsch',
};
