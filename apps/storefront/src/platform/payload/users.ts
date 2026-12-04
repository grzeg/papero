import type {CollectionConfig} from 'payload';

// Konta do panelu treści (/admin). To nie są konta klientów sklepu.
export const Users: CollectionConfig = {
    slug: 'users',
    admin: {
        useAsTitle: 'email',
    },
    auth: true,
    fields: [],
};
