import type {CollectionConfig} from 'payload';

// Withdrawal statements from customers without an account (W16). The form action creates them
// through the local API. Nobody can create one through the public Payload API.
export const Withdrawals: CollectionConfig = {
    slug: 'withdrawals',
    labels: {singular: 'Odstąpienie od umowy', plural: 'Odstąpienia od umowy'},
    admin: {
        useAsTitle: 'orderCode',
        defaultColumns: ['orderCode', 'fullName', 'email', 'status', 'createdAt'],
    },
    access: {
        create: () => false,
        read: ({req}) => Boolean(req.user),
        update: ({req}) => Boolean(req.user),
        delete: () => false,
    },
    fields: [
        {name: 'orderCode', label: 'Numer zamówienia', type: 'text', required: true, index: true},
        {name: 'fullName', label: 'Imię i nazwisko', type: 'text', required: true},
        {name: 'email', label: 'E-mail', type: 'email', required: true},
        {name: 'note', label: 'Uwagi klienta', type: 'textarea'},
        {
            name: 'status',
            label: 'Stan',
            type: 'select',
            required: true,
            defaultValue: 'new',
            options: [
                {value: 'new', label: 'Nowe'},
                {value: 'handled', label: 'Załatwione'},
            ],
        },
        {name: 'ownerNote', label: 'Notatka właściciela', type: 'textarea'},
    ],
};
