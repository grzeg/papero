import type {CollectionConfig} from 'payload';

// Accounts for the content admin (/admin). These are not shop customer accounts.
export const Users: CollectionConfig = {
    slug: 'users',
    admin: {
        useAsTitle: 'email',
    },
    auth: true,
    fields: [],
};
