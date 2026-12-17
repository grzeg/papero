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
    hooks: {
        afterChange: [
            async ({doc, operation, req}) => {
                const to = process.env.OWNER_EMAIL;
                if (operation !== 'create' || !to) return;
                // A failed mail must not fail the customer's statement. The record is already saved.
                try {
                    await req.payload.sendEmail({
                        to,
                        replyTo: doc.email,
                        subject: `Odstąpienie od umowy: zamówienie ${doc.orderCode}`,
                        text: [
                            `Zamówienie: ${doc.orderCode}`,
                            `Klient: ${doc.fullName} <${doc.email}>`,
                            `Uwagi: ${doc.note || '-'}`,
                            '',
                            'Sprawdź termin i zdecyduj w panelu /admin, w kolekcji Odstąpienia od umowy.',
                        ].join('\n'),
                    });
                } catch (error) {
                    req.payload.logger.error({err: error}, 'Sending the withdrawal mail to the owner failed');
                }
            },
        ],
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
