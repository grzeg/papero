# Stack: Papero

Source: [prd.md](prd.md)
Date: 2026-12-03
Status: accepted

## Decision

- **Commerce engine:** Vendure (TypeScript, Node.js), self-hosted.
- **CMS:** Payload, for content and pages.
- **Shop frontend:** Next.js (App Router), with the official Vendure starter. Payload runs in the same app.
- **Payment provider:** Stripe, with the `@vendure-community/stripe-plugin` plugin. Methods: BLIK and Przelewy24.
- **Hosting:** one VPS in the EU, everything in Docker: Vendure (server and worker), Next.js with Payload, Postgres.
- **Maintenance:** the project author.

## Why

Compared: Vendure, Medusa and Payload as the engine. Checked in current documentation, 2026-12-03.

| PRD rule | Vendure | Medusa | Payload (ecommerce plugin) |
|---|---|---|---|
| "New" order before payment, cancellation after 48 hours (W12, W13) | Order state before payment | Order is created at payment | Order is created only after payment |
| Unit reserved from ordering (W4) | Own rule for when to allocate (`StockAllocationStrategy`) | Reservation when the order is placed | Not checked |
| "Ready for pickup" state (W13) | Own states and transitions (`OrderProcess`) | Fixed status, an own one must be kept alongside | Fixed list: processing, completed, cancelled, refunded |
| Delivery by the most expensive class (W7) | Own calculator (`ShippingCalculator`) | Own provider with a price | No delivery in the plugin |

- **Vendure:** the PRD rules are configuration, without working around the engine.
- **Medusa:** strong, but our states would have to be kept next to its statuses.
- **Payload:** the documentation says the ecommerce plugin handles neither delivery nor taxes. Good as a CMS.

## Payment provider

Compared 2026-12-03: Stripe, Mollie, and PayU, Tpay and Przelewy24 directly.

| | Stripe | Mollie | PayU, Tpay, Przelewy24 |
|---|---|---|---|
| BLIK and Przelewy24 in PLN | yes | yes | yes |
| Vendure plugin | v2.0.0, changes 2026-11-09 | v1.0.3, changes 2026-11-11 | none, would have to be written |
| Double payment confirmation (W12) | README describes protection | not described | own code |
| Delayed notifications | none reported | README warns, there is a manual check | own code |
| Payment form | on the shop site (Stripe Elements) | Mollie page | depends |

- **Why Stripe:** W12 is the riskiest part of the PRD, and the Stripe plugin describes repeated and double notifications best. This is from the README; the code was not tested.
- **Race for the last unit:** the plugin README warns about it when money is captured immediately. Here the unit is reserved from ordering (W4), so it does not exist.
- **Capture:** immediate (`captureMethod: 'automatic'`). Manual mode does not support bank payments among others, and BLIK is a bank payment.

## Shop frontend

Compared 2026-12-03: Next.js and TanStack Start. Both have an official Vendure starter with the same look.

| | Next.js | TanStack Start |
|---|---|---|
| Vendure starter | yes (App Router, next-intl, Tailwind) | yes |
| Payload in the same app | the primary way in the documentation | possible, separate `@payloadcms/tanstack-start` package |
| SEO (W20) | server-rendered pages | also, fewer proven examples |
| Stripe Elements (W12) | React components | React components |

- **Why Next.js:** shop and content panel in one app is one process fewer, and it is the primary way for Payload.

## Hosting

Chosen: one VPS, because it is cheapest and the scale is about 10 orders a month. Rejected: PaaS (about 80–200 PLN/month) and Vercel with a VPS (Vercel's free plan is for non-commercial use only).

Prices from 2026-12-03, from comparison sites, without VAT. Sources differ and prices rose in 2026. Check with the provider before buying.

| Provider | Plan, 8 GB RAM | Price / month | Notes |
|---|---|---|---|
| Hetzner | CX33, 4 vCPU, 80 GB | about €8.99 with IPv4 | Sometimes unavailable. File storage in the same network |
| netcup | VPS Lite 2 G12.5s, 4 vCPU, 160 GB | about €7.98 | 3 month contract |
| netcup | VPS 1000 G12.5, 4 vCPU, 128 GB | about €10.35–14.01 | Depends on contract length |
| OVHcloud | VPS-1 or VPS-2 | about €6.49–9.99 | Sources give different plan specs |

- **Recommendation:** Hetzner CX33. 8 GB leaves headroom for Vendure with the worker, Next.js with Payload and Postgres on one server.
- **Builds:** images are built in CI, not on the server. A Next.js build on a small server may run out of memory.
- **Database backups:** daily, off the server. Hetzner Object Storage costs about €6.49/month per 1 TB. A cheaper option is to be checked.
- **Product images:** on the server disk, included in backups.

### Mails (W15)

Free plan prices from 2026-12-03, from comparison sites.

| Provider | Free plan |
|---|---|
| Resend | 3000 mails/month, up to 100 a day |
| Brevo | 300 mails a day, with a Brevo footer |
| Postmark | 100 mails/month |

- **Recommendation:** Resend. With a few dozen orders a month the free plan is enough, without a foreign footer in mails.
- **GDPR:** the mail provider processes customer data. Check where it stores data and sign a processing agreement.

### Cost

| Item | Net / month |
|---|---|
| Hetzner CX33 server | about €9 |
| Backups in Hetzner Object Storage | about €6.49 |
| Resend mails | €0 |
| Total | about €15.5, i.e. about 65–70 PLN |

Plus a .pl domain, about 50–100 PLN a year (from memory, unverified).

## Checked after the decision

- **Licence:** Vendure is GPLv3 with an exception for plugins. There is also a paid version (Vendure Platform), which we do not need.
- **Panel in Polish:** the new Vendure panel (Dashboard) has a Polish translation (`pl.po`).
- **Version:** the latest release is v3.8.2 from 2026-11-12.
- **Payments:** the Stripe, Braintree and Mollie plugins are community plugins, not part of the core. Both checked ones require `@vendure/core` ^3.6.

## Risks

1. **Two panels:** the owner has a separate shop panel (Vendure) and content panel (Payload).
2. **GPLv3:** for a self-hosted shop this is usually not a problem. If the shop code were to be given or sold to others, it has to be checked.
3. **Payments:** the plugins are community maintained. They may lag behind Vendure versions.
4. **Payment form:** Stripe Elements has to be built in the shop frontend, including the payment link after closing the window (W12).
5. **Fees:** unverified. Polish providers may be cheaper, but have no plugin.
6. **Przelewy24:** a payment may arrive later than with BLIK. Then the full refund applies (W12, P15 in the PRD).
7. **The starter has too much:** it includes customer accounts, which are outside the MVP. They have to be removed.
8. **Next.js complexity:** caching and server rendering are easy to configure wrongly.
9. **One app:** shop and content panel go down together.
10. **One server:** when it goes down, neither shop nor panel works. Backups must restore within an hour.
11. **Hosting prices:** they rose several times in 2026. The estimate may go out of date.
12. **Maintenance:** patches, backups and server failures are on the author, also after launch.

## Open

- **Stripe fees:** the owner compares the price list on their own amounts, before launch.
- **Starter and payment:** not checked how the starter handles payment and whether it fits the Stripe plugin.
- **Current prices:** check with the server and storage provider before buying.
- **Cheaper backups:** is there cheaper storage than Hetzner Object Storage for a small database.
- **Mails and GDPR:** where Resend stores data and whether it has a processing agreement.
- **Quality of the Polish panel translation:** the file exists, completeness not checked.
