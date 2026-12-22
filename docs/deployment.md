# Deployment (stage 9)

One VPS, everything in Docker: Postgres, Vendure (server and worker), the shop with Payload, and Caddy, which provides HTTPS. The files are in `deploy/`. One domain serves everything:

| Path | Goes to |
|---|---|
| `/shop-api`, `/admin-api`, `/dashboard`, `/assets`, `/payments` | Vendure |
| everything else, including `/admin` and `/api` (Payload) | the shop |

## What the project owner does (outside the code)

1. **VPS** (Hetzner CX33 per `stack.md`) with Ubuntu and Docker. Ports 22, 80 and 443 open, the rest closed.
2. **Domain**: an A (and AAAA) record pointing to the VPS. Caddy gets the certificate by itself once DNS points to the server.
3. **Resend**: verify the sender domain and take an API key.
4. **Stripe production mode**: `sk_live_` and `pk_live_` keys. A webhook at `https://<domain>/payments/stripe` with the events `payment_intent.succeeded`, `payment_intent.payment_failed`, `payment_intent.canceled`. Save the `whsec_`. BLIK and Przelewy24 must be enabled on the account.
5. **Backup storage**: a bucket in Hetzner Object Storage and S3 keys.
6. **GitHub**: add the repository variables `DEPLOY_HOST`, `DEPLOY_USER`, `SITE_URL` and the secret `DEPLOY_SSH_KEY` (a deploy-only key without a passphrase). Without `DEPLOY_HOST` the workflow only builds images.

## First start

```bash
# on the server
sudo mkdir -p /opt/papero && sudo chown $USER /opt/papero
git clone https://github.com/<owner>/papero.git /opt/papero
cd /opt/papero/deploy
cp .env.example .env && chmod 600 .env && $EDITOR .env      # all fields; secrets: openssl rand -hex 24
echo <PAT with read:packages> | docker login ghcr.io -u <login> --password-stdin
docker compose --env-file .env up -d
docker compose --env-file .env exec server npm run shop:setup       # Poland, tax zone, VAT 23%, PLN, gross prices
docker compose --env-file .env exec server npm run stripe:setup     # payment method, PLN channel
docker compose --env-file .env exec server npm run shipping:setup   # courier and pickup, test rates
```

Then, in the Dashboard (`https://<domain>/dashboard`), the owner enters their delivery rates, products and sale data, and at `https://<domain>/admin` creates the Payload account and page content. The first Payload account is created on the `/admin` page, so do it right after the start.

From then on every green `main` goes to the server by itself (Deploy workflow). By hand: `./deploy.sh [sha]` on the server, without an argument the latest `main`. The script switches `/opt/papero` to the same commit as the images (do not edit repository files there) and writes `TAG` to `.env`. `SITE_URL` must be set before the images are built, because the shop only allows images from that domain.

## Backups

`deploy/backup.sh` dumps both databases (`pg_dump`) and the product images, sends them to the bucket and deletes copies older than `BACKUP_KEEP_DAYS`. An empty file aborts the script. Cron on the server:

```
15 3 * * * /opt/papero/deploy/backup.sh >> /opt/papero/deploy/backup.log 2>&1
```

**Restore rehearsal (required before launch):**

```bash
./backup.sh
./restore.sh test      # loads the backup into scratch databases, counts orders, drops them
```

Full restore on a clean server: the "First start" steps without the setup scripts, then `./restore.sh live`. The script first loads the backup next to the live data and only then swaps it in. The previous databases stay as `*_old_<date>`; drop them after checking the shop. Target: within an hour. Measure the time on the first attempt and write it here.

## Access review

`deploy/smoke.sh https://<domain>` checks without logging in: the Payload user and withdrawal lists are closed, a withdrawal cannot be created over the API, the Admin API refuses the order list, an unknown order code returns nothing, GraphiQL and the playground are off, HTTP redirects to HTTPS. Run it after every deployment.

Also, in the code on the production server:
- no `dummy` payment handler (payment without money) and no GraphiQL,
- `sk_live_` required by `stripe:setup`, only `sk_test_` locally,
- the shop stores no card numbers. Stripe holds card and BLIK data; the database has only the payment id.

## Production test

A full test order (a small BLIK amount, then a manual refund in Stripe) before announcing the shop. Check: the confirmation mail, the mail to the owner after a withdrawal, the backup from that day.

## Known limitations

- The shop image is built against the public Vendure demo, because there is no live server at build time. `deploy.sh` refreshes cached pages (categories, footer) after a deployment.
- One server: when it goes down, nothing works. Hence the backups and the restore rehearsal.
