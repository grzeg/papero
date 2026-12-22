import {
    configureDefaultOrderProcess,
    dummyPaymentHandler,
    DefaultJobQueuePlugin,
    DefaultSchedulerPlugin,
    DefaultSearchPlugin,
    VendureConfig,
} from '@vendure/core';
import { adminPasswordResetHandler, EmailPlugin, FileBasedTemplateLoader } from '@vendure/email-plugin';
import { StripePlugin } from '@vendure-community/stripe-plugin';
import { AssetServerPlugin } from '@vendure/asset-server-plugin';
import { DashboardPlugin } from '@vendure/dashboard/plugin';
import { GraphiqlPlugin } from '@vendure/graphiql-plugin';
import { CatalogPlugin } from './plugins/catalog/catalog.plugin';
import { OrderEmailsPlugin, orderEmailHandlers } from './plugins/order-emails/order-emails.plugin';
import { OrderLifecyclePlugin } from './plugins/order-lifecycle/order-lifecycle.plugin';
import { OrderPaymentPlugin } from './plugins/order-payment/order-payment.plugin';
import { OrderRefundsPlugin } from './plugins/order-refunds/order-refunds.plugin';
import { OrderRulesPlugin } from './plugins/order-rules/order-rules.plugin';
import 'dotenv/config';
import path from 'path';

const IS_DEV = process.env.APP_ENV === 'dev';
// PORT wins because hosting platforms inject it into the environment at runtime, and that
// must take precedence over any value baked into the .env file at scaffold time.
const serverPort = +process.env.PORT || +process.env.VENDURE_SERVER_PORT || 3000;

export const config: VendureConfig = {
    apiOptions: {
        port: serverPort,
        adminApiPath: 'admin-api',
        shopApiPath: 'shop-api',
        trustProxy: IS_DEV ? false : 1,
        // Which browser origins may make credentialed requests to the Shop and Admin APIs.
        // In dev any origin is reflected, so a storefront on any port works. In production set
        // CORS_ORIGINS to a comma-separated list of the origins you serve, for example
        // "https://example.com,https://admin.example.com". An unset value blocks all
        // cross-origin browser requests, which is the safe default.
        cors: {
            origin: IS_DEV ? true : (process.env.CORS_ORIGINS?.split(',').map(o => o.trim()).filter(Boolean) ?? []),
            credentials: true,
        },
    },
    authOptions: {
        tokenMethod: ['bearer', 'cookie'],
        superadminCredentials: {
            identifier: process.env.SUPERADMIN_USERNAME,
            password: process.env.SUPERADMIN_PASSWORD,
        },
        cookieOptions: {
          secret: process.env.COOKIE_SECRET,
        },
    },
    dbConnectionOptions: {
        type: 'postgres',
        // See the README.md "Migrations" section for an explanation of
        // the `synchronize` and `migrations` options.
        synchronize: false,
        migrations: [path.join(__dirname, './migrations/*.+(js|ts)')],
        logging: false,
        database: process.env.DB_NAME,
        schema: process.env.DB_SCHEMA,
        host: process.env.DB_HOST,
        port: +process.env.DB_PORT,
        username: process.env.DB_USERNAME,
        password: process.env.DB_PASSWORD,
    },
    orderOptions: {
        // W13: owner closes the order by hand. Pickup has no shipment to check.
        process: [configureDefaultOrderProcess({ checkFulfillmentStates: false })],
    },
    paymentOptions: {
        // The dummy handler marks a payment as paid with no money. Never on a live server.
        paymentMethodHandlers: IS_DEV ? [dummyPaymentHandler] : [],
    },
    // When adding or altering custom field definitions, the database will
    // need to be updated. See the "Migrations" section in README.md.
    customFields: {},
    plugins: [
        ...(IS_DEV ? [GraphiqlPlugin.init()] : []),
        CatalogPlugin,
        OrderRulesPlugin,
        OrderLifecyclePlugin,
        AssetServerPlugin.init({
            route: 'assets',
            assetUploadDir: path.join(__dirname, '../static/assets'),
            // For local dev, the correct value for assetUrlPrefix should
            // be guessed correctly, but for production it will usually need
            // to be set manually to match your production url.
            assetUrlPrefix: IS_DEV ? undefined : `${process.env.PUBLIC_URL}/assets/`,
        }),
        // The plugin keeps the API key and webhook secret on the payment method in the database.
        // Copy them there from .env: npm run stripe:setup -w server
        StripePlugin.init({
            // BLIK and Przelewy24 only (W12). Stripe rejects this list together with
            // automatic_payment_methods, which the plugin sets by default.
            paymentIntentCreateParams: () => ({
                automatic_payment_methods: undefined,
                allowed_payment_method_types: ['blik', 'p24'],
            }),
        }),
        OrderPaymentPlugin,
        OrderRefundsPlugin,
        OrderEmailsPlugin,
        DefaultSchedulerPlugin.init(),
        DefaultJobQueuePlugin.init({ useDatabaseForBuffer: true }),
        DefaultSearchPlugin.init({ bufferUpdates: false, indexStockStatus: true }),
        EmailPlugin.init({
            // In dev mode, emails are written to disk instead of being sent, and the dev mailbox
            // at /mailbox lists and serves all of them without authentication.
            ...(IS_DEV ? {
                devMode: true,
                outputPath: path.join(__dirname, '../static/email/test-emails'),
                route: 'mailbox',
            } : {
                // W15: mail goes out through Resend over SMTP. Without a key it is only
                // written to this directory, as in dev. Nothing serves the directory.
                transport: process.env.RESEND_API_KEY
                    ? {
                        type: 'smtp',
                        host: 'smtp.resend.com',
                        port: 465,
                        secure: true,
                        auth: { user: 'resend', pass: process.env.RESEND_API_KEY },
                    }
                    : {
                        type: 'file',
                        outputPath: path.join(__dirname, '../static/email/test-emails'),
                    },
            }),
            // No customer accounts: only the admin reset handler is kept from the defaults.
            handlers: [adminPasswordResetHandler, ...orderEmailHandlers],
            templateLoader: new FileBasedTemplateLoader(path.join(__dirname, '../static/email/templates')),
            globalTemplateVars: {
                fromAddress: process.env.MAIL_FROM ?? '"Papero" <noreply@example.com>',
                // Base of the links in mails. Locally the storefront runs on port 3001.
                storefrontUrl: process.env.STOREFRONT_URL ?? 'http://localhost:3001',
                // The URL of the password reset page of the Vendure Dashboard.
                adminPasswordResetUrl: IS_DEV
                    ? `http://localhost:${serverPort}/dashboard/reset-password`
                    : `${process.env.PUBLIC_URL}/dashboard/reset-password`
            },
        }),
        DashboardPlugin.init({
            route: 'dashboard',
            appDir: IS_DEV
                ? path.join(__dirname, '../dist/dashboard')
                : path.join(__dirname, 'dashboard'),
        }),
    ],
};
