import type {MessageLoaders} from '@/platform/i18n/messages';

export const navigationMessageLoaders: MessageLoaders = {
    pl: () => import('./messages/pl.json'),
    en: () => import('./messages/en.json'),
    de: () => import('./messages/de.json'),
};
