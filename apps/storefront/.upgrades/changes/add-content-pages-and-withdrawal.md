---
type: minor
areas:
  - content
  - site
---

## Intent

Add shop content pages edited in Payload, a withdrawal form without an account, footer links to them, a sitemap and robots rules.

## Invariants

- The five pages (contact, terms, privacy, returns, about) live at `/info/[slug]` and their text comes from the Payload `pages` collection.
- The withdrawal form creates a `withdrawals` record through the local API only. The public Payload API cannot create one.
- Every shop page links to the content pages and the withdrawal form through the footer.
- `/sitemap.xml` lists the home page, top categories, products, content pages and the withdrawal form for every locale.

## Integration guidance

Keep the `Footer` message keys `about`, `contact`, `terms`, `privacy`, `returns` and `withdrawal` when replacing the footer. Run the `stage8_pages` Payload migration before starting the storefront on an existing database.

## Verification

- Run the storefront checks and production build.
- Open each `/info/[slug]` page and send the withdrawal form, then find the record in the Payload admin.
