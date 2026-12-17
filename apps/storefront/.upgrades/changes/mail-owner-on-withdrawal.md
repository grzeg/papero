---
type: patch
areas:
  - content
---

## Intent

Send the shop owner a mail when a customer files a withdrawal statement.

## Invariants

- Saving the withdrawal never fails because of the mail. A failed send is only logged.
- Without `OWNER_EMAIL` no mail is sent. Without `RESEND_API_KEY` Payload only logs the mail.

## Integration guidance

Set `OWNER_EMAIL`, `RESEND_API_KEY` and `MAIL_FROM_ADDRESS` in the storefront environment. The sender must come from a domain verified in Resend.

## Verification

- File the withdrawal form and confirm the owner receives the mail with a reply-to of the customer.
