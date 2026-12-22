# Work plan: Papero, MVP

Sources: [prd.md](prd.md), [stack.md](stack.md)
Date: 2026-12-03
Status: draft for review

Each stage ends with something that works and can be checked. W numbers are PRD requirements; their conditions are there. Stages go in order, because each builds on the previous one.

## What we know about the Next.js starter

Checked 2026-12-03 in the `vendurehq/nextjs-starter-vendure` repository (MIT licence, last change 2026-08-19).

- **Payment:** the starter uses the test method `standard-payment` through `addPaymentToOrder`. It has no Stripe. The Stripe Elements form, `createStripePaymentIntent` and the return from payment have to be written.
- **Languages:** texts exist only in German and English. Polish has to be added.
- **Customer accounts:** the starter has accounts, addresses and order history. The MVP has none, so they have to be removed.
- **Checkout:** contact, address, delivery, payment, summary steps. A good base for W6, W8 and W11.

## Stage 0. Foundation

Goal: everything works locally and builds in CI.

- Project from `@vendure/create`, with the Next.js starter, in one repository.
- Postgres in Docker.
- Payload added to the Next.js app, with a separate route group for its panel.
- Polish texts in the starter, customer accounts removed.
- CI: lint, types, tests, Docker image build.

Done when: the shop, the Vendure panel and the Payload panel work locally, and CI passes cleanly.

## Stage 1. Stripe spike

Goal: remove the biggest risk early. Payment is the most sensitive part of the PRD (W12).

- The `@vendure-community/stripe-plugin` plugin in test mode.
- The simplest Stripe Elements form with BLIK and Przelewy24.
- A local webhook through the Stripe CLI.

Done when: a BLIK and a Przelewy24 test payment change the order to paid only after the webhook, and a repeated webhook does not create a second payment.

If the plugin does not work with the current Vendure, we go back to the provider decision before the rest is built.

## Stage 2. Catalogue and product card

Requirements: W1, W2, W3, W5, W17 (product part), W23 (load capacity and dimensions).

- Product custom fields: dimensions, load capacity, "in stock" or "made to order", lead time, "needs assembly", delivery class.
- Sale blocked for a product without dimensions or load capacity.
- Product card with this data and the gross price.

Done when: the W1, W2, W3 and W5 conditions are met on test data.

## Stage 3. Cart and delivery

Requirements: W6, W7, W8, W9, W10, W11, W20a.

- Buying without an account.
- Delivery calculator: the most expensive class in the cart, personal pickup for 0 PLN.
- Two unit limits.
- The order's time equals the longest time in the cart.
- "I want an invoice" field with NIP check.
- "How did you hear about us?" field.

Done when: the W7, W8, W9 and W10 examples give the same amounts and results in tests as in the PRD.

Depends on: rates and limits from the owner (P3). Until then we use test values that the owner changes in the panel.

## Stage 4. Order states and unit reservation

Requirements: W4, W13, W14.

- Unit reserved from the moment of ordering, i.e. before payment.
- States for delivery and pickup, including "ready for pickup".
- Cancellation after 48 hours without payment, releasing the unit.
- Fixed price of a placed order.

Done when: two people cannot buy the last unit, and an unpaid order becomes "cancelled" after 48 hours.

## Stage 5. Full payment

Requirements: W12, W23 (payment amount).

- Payment in checkout, based on stage 1.
- A payment link after closing the window, which expires on cancellation.
- Late payment: the order stays cancelled, the owner sees "refund due".
- A payment of a different amount does not give the "paid" state.

Done when: all W12 conditions pass in Stripe test mode.

## Stage 6. Mails

Requirements: W15.

- Sending through Resend.
- Confirmation, "shipped" with a tracking link, "ready for pickup", late payment.
- A hard to guess order link.

Done when: each mail arrives at the right event, in a test inbox.

## Stage 7. Owner panel

Requirements: W13a, W13b, W16a, W16b, W18, W17 (rates and limits).

- Cancelling a paid order before shipping.
- "Refund due" and "refund done" marks.
- Partial return on a line and manual return of a unit to the offer.
- Order notes, shipment number, tracking link, delivery date.

Done when: the owner does these actions in the panel without the developer's help.

## Stage 8. Content, pages and SEO

Requirements: W16, W19, W20, W17 (content).

- Pages in Payload: contact, terms, privacy, "Returns and complaints", "About us".
- Withdrawal form, without an account.
- Own address, title and description for every category and product.

Done when: the W16, W19 and W20 conditions are met.

Depends on: a lawyer (P6, P7). Without them the form and the legal text are not ready for launch.

## Stage 9. Deployment

Requirements: W21, W22, shop launch.

- VPS, Docker, deployments from CI.
- Daily copies of the database and images off the server. **A restore rehearsal.**
- HTTPS and a domain.
- Stripe and Resend in production mode.
- Access review: panel only for the owner, other people's orders unreachable, no card numbers in the data.

Done when: a backup restores within an hour, and a full test order goes through on production.

## Before the shop launches

Outside the code, but blocking the launch (PRD, section 9):

- **Owner:** product data (P2), parcels, rates and limits (P3), lead time (P4), pickup place (P5).
- **Lawyer:** returns and complaints (P6), withdrawal form (P7), GPSR (P8).
- **Accountant:** VAT, KSeF, cash register (P9).
- **Agreements:** data processing with the owner and with the mail provider.
- **Stripe fees:** the owner compares the price list.

## Plan risks

1. **Stage 1 may fail.** Then the provider changes, and maybe part of the plan.
2. **The starter is from August 2026.** It may not match the newest Vendure and will need upgrading.
3. **Vendure panel:** stage 7 features need panel extensions. Their cost is not known yet.
4. **Cancellation after 48 hours:** needs a background job. How Vendure schedules it has not been checked.
