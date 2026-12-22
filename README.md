# Papero

> Status: idea sketch (work in progress). This document will be revisited and expanded.

## What is Papero

An online store and, at the same time, a business showcase for an entrepreneur who wants to sell workshop furniture. It is a full e-commerce platform built on a headless CMS, with both a sales and a promotion layer.

The project is also a portfolio piece: it shows my approach to building e-commerce solutions end to end.

## Goals

- An online store for workshop furniture (catalog, cart, orders).
- A headless CMS that lets the owner manage content and the offer independently.
- A promotion layer (brand showcase, content, campaigns).
- A real project for a real client, and at the same time a demonstration of my e-commerce skills.

## Scope (to be refined)

- [ ] Product catalog and categories
- [ ] Cart and checkout
- [ ] Payments and delivery
- [ ] Content management panel (headless CMS)
- [ ] Promotional pages / company showcase
- [ ] SEO and performance

## To be decided

- Choice of headless CMS and commerce engine
- Frontend stack
- Hosting and deployments
- Client requirements and expectations (conversation with the owner)

## Local development

Requirements: Node.js 24, npm 11, Docker.

1. Copy the settings files and fill in your own passwords and secrets:

   ```bash
   cp apps/server/.env.example apps/server/.env
   cp apps/storefront/.env.example apps/storefront/.env.local
   ```

   The password in `PAYLOAD_DATABASE_URL` is the same as `DB_PASSWORD`.

2. Install dependencies and start Postgres in Docker:

   ```bash
   npm ci
   npm run db:up
   ```

3. On the first run, prepare the Payload database:

   ```bash
   npm run payload -w storefront -- migrate
   ```

4. Start the Vendure server and the storefront:

   ```bash
   npm run dev
   ```

Addresses:

| What | Address |
|---|---|
| Storefront | http://localhost:3001 |
| Content panel (Payload) | http://localhost:3001/admin |
| Shop panel (Vendure) | http://localhost:3000/dashboard |
| Shop API | http://localhost:3000/shop-api |

An empty Vendure database has no products. `npx @vendure/create` adds sample data when the project is created, and our own data will be entered in stage 2.

### Delivery and quantity limits

Create two shipping methods, "Dostawa" (delivery) and "Odbiór osobisty" (personal pickup):

```bash
npm run shipping:setup -w server
```

The script does not change a method that already exists, so it does not overwrite rates set in the panel. The parcel rate (30 PLN) and pallet rate (200 PLN) are test values. The owner changes them in the shop panel, in the settings of the "Dostawa" method. Both quantity limits (for testing: 3 with delivery and 10 per order) are changed in the channel settings.

### Base settings (once per new database)

```bash
npm run shop:setup -w server
```

Creates Poland, its tax zone and a 23% VAT rate, and sets the default channel to PLN with gross prices. Without them nothing can be added to the cart.

### Demo products (local only)

```bash
npm run demo:products -w server
npm run dev   # the worker fills the categories and the search index
```

Adds three categories and five made-up products without images, after the same base settings as `shop:setup`. It needs `APP_ENV=dev` and leaves existing records alone.

### Stripe payments (test mode)

You need: a Stripe account with BLIK and Przelewy24 enabled, [Stripe CLI](https://docs.stripe.com/stripe-cli), a Vendure channel with the PLN currency, a product and a shipping method.

1. Log in to Stripe CLI (`stripe login`) and read the webhook secret:

   ```bash
   stripe listen --print-secret
   ```

2. Put `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET` in `apps/server/.env`, and `STRIPE_PUBLISHABLE_KEY` in `apps/storefront/.env.local`. Test keys only.

3. Save the payment method in the database (repeat after every key change):

   ```bash
   npm run stripe:setup -w server
   ```

4. Run `npm run dev`, and in a second terminal forward the webhooks:

   ```bash
   stripe listen --events payment_intent.succeeded,payment_intent.payment_failed --forward-to localhost:3000/payments/stripe
   ```

An order becomes paid only after the webhook. Resending the event (`stripe events resend <id>`) does not add a second payment.

Checks, the same as in CI:

```bash
npm run lint
npm run check-types
npm test
```

## Repository layout

- `apps/server`: Vendure, that is the shop API, the worker and the shop panel.
- `apps/storefront`: Next.js with the storefront (`src/app/(shop)`) and the Payload panel (`src/app/(payload)`, configuration in `src/payload.config.ts`).
- `docker-compose.yml`: Postgres for local work, with the `vendure` and `payload` databases.
- `docs`: requirements, technology choice, work plan and deployment guide.

## Author

Grzegorz Martowski, [GitHub](https://github.com/grzeg)
