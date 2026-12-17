import {postgresAdapter} from '@payloadcms/db-postgres';
import {resendAdapter} from '@payloadcms/email-resend';
import {lexicalEditor} from '@payloadcms/richtext-lexical';
import {pl} from '@payloadcms/translations/languages/pl';
import path from 'path';
import {buildConfig} from 'payload';
import {fileURLToPath} from 'url';

import {Pages} from './platform/payload/pages';
import {Users} from './platform/payload/users';
import {Withdrawals} from './platform/payload/withdrawals';
import {migrations} from './migrations';

const filename = fileURLToPath(import.meta.url);
const dirname = path.dirname(filename);

export default buildConfig({
    admin: {
        user: Users.slug,
        importMap: {
            baseDir: path.resolve(dirname),
        },
    },
    collections: [Users, Pages, Withdrawals],
    localization: {
        locales: ['pl', 'en', 'de'],
        defaultLocale: 'pl',
        fallback: true,
    },
    editor: lexicalEditor(),
    // Without RESEND_API_KEY Payload only logs mail to the console, as Vendure writes it to files.
    ...(process.env.RESEND_API_KEY && {
        email: resendAdapter({
            apiKey: process.env.RESEND_API_KEY,
            defaultFromAddress: process.env.MAIL_FROM_ADDRESS || 'noreply@example.com',
            defaultFromName: 'Papero',
        }),
    }),
    i18n: {
        supportedLanguages: {pl},
        fallbackLanguage: 'pl',
    },
    secret: process.env.PAYLOAD_SECRET || '',
    typescript: {
        outputFile: path.resolve(dirname, 'payload-types.ts'),
    },
    db: postgresAdapter({
        pool: {
            connectionString: process.env.PAYLOAD_DATABASE_URL || '',
        },
        migrationDir: path.resolve(dirname, 'migrations'),
        // Locally Payload syncs the database schema itself. On a server it runs migrations at startup.
        prodMigrations: migrations,
    }),
});
