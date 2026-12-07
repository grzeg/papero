# Papero

[English](#english) | [Polski](#polski)

---

## English

> Status: idea sketch (work in progress). This document will be revisited and expanded.

### What is Papero

An online store and, at the same time, a business showcase for an entrepreneur who wants to sell workshop furniture. It is a full e-commerce platform built on a headless CMS, with both a sales and a promotion layer.

The project is also a portfolio piece: it shows my approach to building e-commerce solutions end to end.

### Goals

- An online store for workshop furniture (catalog, cart, orders).
- A headless CMS that lets the owner manage content and the offer independently.
- A promotion layer (brand showcase, content, campaigns).
- A real project for a real client, and at the same time a demonstration of my e-commerce skills.

### Scope (to be refined)

- [ ] Product catalog and categories
- [ ] Cart and checkout
- [ ] Payments and delivery
- [ ] Content management panel (headless CMS)
- [ ] Promotional pages / company showcase
- [ ] SEO and performance

### To be decided

- Choice of headless CMS and commerce engine
- Frontend stack
- Hosting and deployments
- Client requirements and expectations (conversation with the owner)

### Local development

Requirements: Node.js 24, npm 11, Docker. Details in the Polish section below.

```bash
cp apps/server/.env.example apps/server/.env
cp apps/storefront/.env.example apps/storefront/.env.local
npm ci
npm run db:up
npm run dev
```

### Author

Grzegorz Martowski, [GitHub](https://github.com/grzeg)

---

## Polski

> Status: szkic pomysłu (work in progress). Do tego dokumentu wrócimy i go rozwiniemy.

### Czym jest Papero

Projekt sklepu internetowego i jednocześnie wizytówki przedsiębiorcy, który chce sprzedawać meble warsztatowe. To pełna platforma e-commerce oparta o headless CMS, z częścią sprzedażową i promocyjną.

Projekt pełni też rolę portfolio: pokazuje moje podejście do budowania rozwiązań e-commerce od początku do końca.

### Cele

- Sklep internetowy z meblami warsztatowymi (katalog, koszyk, zamówienia).
- Headless CMS, dzięki któremu właściciel samodzielnie zarządza treścią i ofertą.
- Warstwa promocyjna (wizytówka marki, treści, kampanie).
- Realny projekt dla realnego klienta, a zarazem prezentacja moich umiejętności w obszarze e-commerce.

### Zakres (do doprecyzowania)

- [ ] Katalog produktów i kategorie
- [ ] Koszyk i proces zamówienia
- [ ] Płatności i dostawa
- [ ] Panel zarządzania treścią (headless CMS)
- [ ] Strony promocyjne / wizytówka firmy
- [ ] SEO i wydajność

### Do ustalenia

- Wybór headless CMS i silnika sprzedażowego
- Stack frontendowy
- Hosting i wdrożenia
- Wymagania i oczekiwania klienta (rozmowa z właścicielem)

### Uruchomienie lokalne

Wymagania: Node.js 24, npm 11, Docker.

1. Skopiuj pliki z ustawieniami i wpisz własne hasła i sekrety:

   ```bash
   cp apps/server/.env.example apps/server/.env
   cp apps/storefront/.env.example apps/storefront/.env.local
   ```

   Hasło w `PAYLOAD_DATABASE_URL` jest takie samo jak `DB_PASSWORD`.

2. Zainstaluj zależności i uruchom Postgres w Dockerze:

   ```bash
   npm ci
   npm run db:up
   ```

3. Przy pierwszym uruchomieniu przygotuj bazę Payload:

   ```bash
   npm run payload -w storefront -- migrate
   ```

4. Uruchom serwer Vendure i sklep:

   ```bash
   npm run dev
   ```

Adresy:

| Co | Adres |
|---|---|
| Sklep | http://localhost:3001 |
| Panel treści (Payload) | http://localhost:3001/admin |
| Panel sklepu (Vendure) | http://localhost:3000/dashboard |
| Shop API | http://localhost:3000/shop-api |

Pusta baza Vendure nie ma produktów. Dane przykładowe dodaje `npx @vendure/create` przy tworzeniu projektu, a własne dane wprowadzimy w etapie 2.

#### Dostawa i limity sztuk

Załóż dwa sposoby dostawy, „Dostawa” i „Odbiór osobisty”:

```bash
npm run shipping:setup -w server
```

Skrypt nie zmienia sposobu, który już istnieje, więc nie nadpisze stawek ustawionych w panelu. Stawki za paczkę (30 zł) i paletę (200 zł) są testowe. Właściciel zmienia je w panelu sklepu, w ustawieniach sposobu „Dostawa”. Oba limity sztuk (testowo 3 z dostawą i 10 w zamówieniu) zmienia w ustawieniach kanału.

#### Płatność Stripe (tryb testowy)

Potrzebne: konto Stripe z włączonymi BLIK i Przelewy24, [Stripe CLI](https://docs.stripe.com/stripe-cli), kanał Vendure z walutą PLN, produkt i sposób dostawy.

1. Zaloguj Stripe CLI (`stripe login`) i odczytaj sekret webhooka:

   ```bash
   stripe listen --print-secret
   ```

2. Wpisz `STRIPE_SECRET_KEY` i `STRIPE_WEBHOOK_SECRET` w `apps/server/.env`, a `STRIPE_PUBLISHABLE_KEY` w `apps/storefront/.env.local`. Tylko klucze testowe.

3. Zapisz metodę płatności w bazie (powtórz po każdej zmianie kluczy):

   ```bash
   npm run stripe:setup -w server
   ```

4. Uruchom `npm run dev`, a w drugim oknie przekazywanie webhooków:

   ```bash
   stripe listen --events payment_intent.succeeded,payment_intent.payment_failed --forward-to localhost:3000/payments/stripe
   ```

Zamówienie staje się opłacone tylko po webhooku. Ponowne wysłanie zdarzenia (`stripe events resend <id>`) nie dodaje drugiej wpłaty.

Sprawdzenia, takie same jak w CI:

```bash
npm run lint
npm run check-types
npm test
```

### Układ repozytorium

- `apps/server`: Vendure, czyli API sklepu, worker i panel sklepu.
- `apps/storefront`: Next.js ze sklepem (`src/app/(shop)`) i panelem Payload (`src/app/(payload)`, konfiguracja w `src/payload.config.ts`).
- `docker-compose.yml`: Postgres do pracy lokalnej, z bazami `vendure` i `payload`.
- `docs`: wymagania, wybór technologii i plan prac.

### Autor

Grzegorz Martowski, [GitHub](https://github.com/grzeg)
