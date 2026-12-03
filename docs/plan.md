# Plan prac: Papero, MVP

Źródła: [prd.md](prd.md), [stack.md](stack.md)
Data: 2026-12-03
Status: szkic do przeglądu

Każdy etap kończy się czymś, co działa i co da się sprawdzić. Numery W to wymagania z PRD, a ich warunki są tam. Etapy idą po kolei, bo każdy korzysta z poprzedniego.

## Co wiemy o starterze Next.js

Sprawdzone 2026-12-03 w repozytorium `vendurehq/nextjs-starter-vendure` (licencja MIT, ostatnia zmiana 2026-08-19).

- **Płatność:** starter używa testowej metody `standard-payment` przez `addPaymentToOrder`. Stripe w nim nie ma. Formularz Stripe Elements, `createStripePaymentIntent` i powrót z płatności trzeba dopisać.
- **Języki:** teksty są tylko po niemiecku i angielsku. Polskie trzeba dodać.
- **Konta klientów:** starter ma konto, adresy i historię zamówień. W MVP ich nie ma, więc trzeba je usunąć.
- **Checkout:** kroki kontakt, adres, dostawa, płatność, podsumowanie. To dobra baza pod W6, W8 i W11.

## Etap 0. Fundament

Cel: wszystko działa lokalnie i buduje się w CI.

- Projekt z `@vendure/create`, ze starterem Next.js, w jednym repozytorium.
- Postgres w Dockerze.
- Payload dodany do aplikacji Next.js, z osobną grupą tras na panel.
- Polskie teksty w starterze, usunięte konta klientów.
- CI: lint, typy, testy, budowa obrazów Dockera.

Gotowe, gdy: sklep, panel Vendure i panel Payload działają lokalnie, a CI przechodzi na czysto.

## Etap 1. Próba Stripe

Cel: zdjąć największe ryzyko wcześnie. Płatność to najbardziej wrażliwa część PRD (W12).

- Wtyczka `@vendure-community/stripe-plugin` w trybie testowym.
- Najprostszy formularz Stripe Elements z BLIK i Przelewy24.
- Webhook lokalnie przez Stripe CLI.

Gotowe, gdy: testowa wpłata BLIK i Przelewy24 zmienia zamówienie na opłacone tylko po webhooku, a ponowny webhook nie tworzy drugiej wpłaty.

Jeśli wtyczka nie działa z aktualnym Vendure, wracamy do decyzji o operatorze, zanim powstanie reszta.

## Etap 2. Katalog i karta produktu

Wymagania: W1, W2, W3, W5, W17 (część produktowa), W23 (nośność i wymiar).

- Własne pola produktu: wymiar, nośność, "od ręki" lub "na zamówienie", czas wykonania, "do złożenia", klasa dostawy.
- Blokada sprzedaży produktu bez wymiaru lub nośności.
- Karta produktu z tymi danymi i ceną brutto.

Gotowe, gdy: warunki W1, W2, W3 i W5 są spełnione na danych testowych.

## Etap 3. Koszyk i dostawa

Wymagania: W6, W7, W8, W9, W10, W11, W20a.

- Zakup bez konta.
- Kalkulator dostawy: najdroższa klasa w koszyku, odbiór osobisty za 0 zł.
- Dwa limity sztuk.
- Czas całości równy najdłuższemu czasowi w koszyku.
- Pole "chcę fakturę" z kontrolą NIP.
- Pole "Skąd o nas wiesz?".

Gotowe, gdy: przykłady z W7, W8, W9 i W10 dają w testach te same kwoty i wyniki co w PRD.

Zależy od: stawek i limitów od właściciela (P3). Do tego czasu używamy wartości testowych, które właściciel zmieni w panelu.

## Etap 4. Stany zamówienia i zajęcie sztuki

Wymagania: W4, W13, W14.

- Zajęcie sztuki od złożenia zamówienia, czyli przed płatnością.
- Stany dla dostawy i odbioru, w tym "gotowe do odbioru".
- Anulowanie po 48 godzinach bez wpłaty, ze zwolnieniem sztuki.
- Stała cena złożonego zamówienia.

Gotowe, gdy: dwie osoby nie kupią ostatniej sztuki, a zamówienie bez wpłaty przechodzi na "anulowane" po 48 godzinach.

## Etap 5. Pełna płatność

Wymagania: W12, W23 (kwota wpłaty).

- Płatność w checkoutcie, na bazie etapu 1.
- Link do zapłaty po zamknięciu okna, który gaśnie przy anulowaniu.
- Spóźniona wpłata: zamówienie zostaje anulowane, właściciel widzi "zwrot do wykonania".
- Wpłata o innej kwocie nie daje stanu "opłacone".

Gotowe, gdy: wszystkie warunki W12 przechodzą w trybie testowym Stripe.

## Etap 6. Maile

Wymagania: W15.

- Wysyłka przez Resend.
- Potwierdzenie, "wysłane" z linkiem do śledzenia, "gotowe do odbioru", spóźniona wpłata.
- Link do zamówienia trudny do zgadnięcia.

Gotowe, gdy: każdy mail dochodzi przy właściwym zdarzeniu, na testowej skrzynce.

## Etap 7. Panel właściciela

Wymagania: W13a, W13b, W16a, W16b, W18, W17 (stawki i limity).

- Anulowanie opłaconego zamówienia przed wysyłką.
- Znak "zwrot do wykonania" i "zwrot wykonany".
- Częściowy zwrot przy pozycji i ręczny powrót sztuki do oferty.
- Notatki przy zamówieniu, numer przesyłki, link do śledzenia, data doręczenia.

Gotowe, gdy: właściciel przechodzi te czynności w panelu bez pomocy twórcy.

## Etap 8. Treści, strony i SEO

Wymagania: W16, W19, W20, W17 (treść).

- Strony w Payload: kontakt, regulamin, prywatność, "Zwroty i reklamacje", "O firmie".
- Formularz odstąpienia od umowy, bez konta.
- Własny adres, tytuł i opis każdej kategorii i produktu.

Gotowe, gdy: warunki W16, W19 i W20 są spełnione.

Zależy od: prawnika (P6, P7). Bez niego formularz i treść prawna nie są gotowe do startu.

## Etap 9. Wdrożenie

Wymagania: W21, W22, start sklepu.

- VPS, Docker, wdrożenia z CI.
- Codzienne kopie bazy i zdjęć poza serwerem. **Próba przywrócenia kopii.**
- HTTPS i domena.
- Stripe i Resend w trybie produkcyjnym.
- Przegląd dostępu: panel tylko dla właściciela, cudze zamówienie niedostępne, brak numerów kart w danych.

Gotowe, gdy: kopia przywraca się w godzinę, a pełne zamówienie testowe przechodzi na produkcji.

## Przed startem sklepu

Poza kodem, a blokuje start (PRD, sekcja 9):

- **Właściciel:** dane produktów (P2), paczki, stawki i limity (P3), czas wykonania (P4), miejsce odbioru (P5).
- **Prawnik:** zwroty i reklamacje (P6), formularz odstąpienia (P7), GPSR (P8).
- **Księgowy:** VAT, KSeF, kasa fiskalna (P9).
- **Umowy:** powierzenie danych z właścicielem i z dostawcą maili.
- **Prowizje Stripe:** porównanie cennika przez właściciela.

## Ryzyka planu

1. **Etap 1 może się nie udać.** Wtedy zmienia się operator, a może i część planu.
2. **Starter jest z sierpnia 2026.** Może nie pasować do najnowszego Vendure i trzeba go będzie podnieść.
3. **Panel Vendure:** funkcje z etapu 7 wymagają rozszerzeń panelu. Ich koszt jest jeszcze nieznany.
4. **Anulowanie po 48 godzinach:** wymaga zadania w tle. Nie sprawdzono jeszcze, jak Vendure je planuje.
