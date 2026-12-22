# Wdrożenie (etap 9)

Jeden VPS, wszystko w Dockerze: Postgres, Vendure (serwer i worker), sklep z Payload i Caddy, który daje HTTPS. Pliki są w `deploy/`. Jedna domena obsługuje całość:

| Ścieżka | Trafia do |
|---|---|
| `/shop-api`, `/admin-api`, `/dashboard`, `/assets`, `/payments` | Vendure |
| wszystko inne, także `/admin` i `/api` (Payload) | sklep |

## Co robi właściciel projektu (poza kodem)

1. **VPS** (Hetzner CX33 wg `stack.md`) z Ubuntu i Dockerem. Port 22, 80 i 443 otwarte, reszta zamknięta.
2. **Domena**: rekord A (i AAAA) na adres VPS. Caddy sam pobierze certyfikat, gdy DNS już wskazuje na serwer.
3. **Resend**: zweryfikuj domenę nadawcy i weź klucz API.
4. **Stripe tryb produkcyjny**: klucze `sk_live_` i `pk_live_`. Webhook na `https://<domena>/payments/stripe` z zdarzeniami `payment_intent.succeeded`, `payment_intent.payment_failed`, `payment_intent.canceled`. Zapisz `whsec_`. BLIK i Przelewy24 trzeba włączyć na koncie.
5. **Magazyn kopii**: bucket w Hetzner Object Storage i klucze S3.
6. **GitHub**: w repozytorium dodaj zmienne `DEPLOY_HOST`, `DEPLOY_USER`, `SITE_URL` i sekret `DEPLOY_SSH_KEY` (klucz tylko do wdrożeń, bez hasła). Bez `DEPLOY_HOST` workflow tylko buduje obrazy.

## Pierwsze uruchomienie

```bash
# na serwerze
sudo mkdir -p /opt/papero && sudo chown $USER /opt/papero
git clone https://github.com/<owner>/papero.git /opt/papero
cd /opt/papero/deploy
cp .env.example .env && chmod 600 .env && $EDITOR .env      # wszystkie pola; sekrety: openssl rand -hex 24
echo <PAT z read:packages> | docker login ghcr.io -u <login> --password-stdin
docker compose --env-file .env up -d
docker compose --env-file .env exec server npm run stripe:setup     # metoda płatności, kanał PLN
docker compose --env-file .env exec server npm run shipping:setup   # kurier i odbiór, stawki testowe
```

Potem w Dashboardzie (`https://<domena>/dashboard`) właściciel wpisuje swoje stawki dostawy, produkty i dane sprzedażowe, a w `https://<domena>/admin` tworzy konto Payload i treść stron. Pierwsze konto Payload zakłada się na stronie `/admin`, więc zrób to od razu po starcie.

Od tej chwili każdy zielony `main` sam trafia na serwer (workflow Deploy). Ręcznie: `./deploy.sh [sha]` na serwerze, bez argumentu najnowszy `main`. Skrypt przełącza `/opt/papero` na ten sam commit co obrazy (nie edytuj tam plików z repo) i zapisuje `TAG` w `.env`. `SITE_URL` musi być ustawione przed zbudowaniem obrazów, bo sklep dopuszcza zdjęcia tylko z tej domeny.

## Kopie zapasowe

`deploy/backup.sh` zapisuje obie bazy (`pg_dump`) i zdjęcia produktów, wysyła je do bucketu i kasuje kopie starsze niż `BACKUP_KEEP_DAYS`. Pusty plik przerywa skrypt. Cron na serwerze:

```
15 3 * * * /opt/papero/deploy/backup.sh >> /opt/papero/deploy/backup.log 2>&1
```

**Próba przywrócenia (wymagana przed startem):**

```bash
./backup.sh
./restore.sh test      # ładuje kopię do tymczasowych baz, liczy zamówienia, kasuje bazy
```

Pełne przywrócenie na czysty serwer: kroki z "Pierwsze uruchomienie" bez `stripe:setup`, potem `./restore.sh live`. Skrypt najpierw ładuje kopię obok żywych danych i dopiero potem je podmienia. Poprzednie bazy zostają pod nazwami `*_old_<data>`, usuń je po sprawdzeniu sklepu. Cel: do godziny. Zmierz czas przy pierwszej próbie i wpisz go tutaj.

## Przegląd dostępu

`deploy/smoke.sh https://<domena>` sprawdza bez logowania: lista użytkowników i odstąpień w Payload jest zamknięta, nie da się utworzyć odstąpienia przez API, Admin API odmawia listy zamówień, nieznany kod zamówienia nic nie zwraca, GraphiQL i playground są wyłączone, HTTP przekierowuje na HTTPS. Uruchom po każdym wdrożeniu.

Dodatkowo w kodzie na serwerze produkcyjnym:
- brak handlera płatności `dummy` (płatność bez pieniędzy) i brak GraphiQL,
- `sk_live_` wymagane przez `stripe:setup`, lokalnie tylko `sk_test_`,
- sklep nie zapisuje numerów kart. Dane karty i BLIK-a trzyma Stripe, w bazie jest tylko id płatności.

## Test na produkcji

Pełne zamówienie testowe (BLIK małej kwoty, potem zwrot ręczny w Stripe) przed ogłoszeniem sklepu. Sprawdź: mail potwierdzenia, mail do właściciela po odstąpieniu, kopię z tego dnia.

## Znane ograniczenia

- Obraz sklepu buduje się na publicznym demo Vendure, bo przy budowie nie ma jeszcze żywego serwera. `deploy.sh` po wdrożeniu odświeża zbuforowane strony (kategorie, stopka).
- Jeden serwer: gdy padnie, nie działa nic. Dlatego kopie i próba przywrócenia.
