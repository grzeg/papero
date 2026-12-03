# Stack: Papero

Źródło: [prd.md](prd.md)
Data: 2026-12-03
Status: przyjęte

## Decyzja

- **Silnik sklepu:** Vendure (TypeScript, Node.js), na własnym serwerze.
- **CMS:** Payload, na treść i strony.
- **Frontend sklepu:** Next.js (App Router), z oficjalnym starterem Vendure. Payload działa w tej samej aplikacji.
- **Operator płatności:** Stripe, z wtyczką `@vendure-community/stripe-plugin`. Metody: BLIK i Przelewy24.
- **Hosting:** jeden VPS w UE, wszystko w Dockerze: Vendure (serwer i worker), Next.js z Payload, Postgres.
- **Utrzymanie:** autor projektu.

## Dlaczego

Porównane: Vendure, Medusa i Payload jako silnik. Sprawdzone w aktualnej dokumentacji, 2026-12-03.

| Reguła z PRD | Vendure | Medusa | Payload (plugin sklepu) |
|---|---|---|---|
| Zamówienie "nowe" przed wpłatą, anulowanie po 48 godzinach (W12, W13) | Stan zamówienia przed płatnością | Zamówienie powstaje przy płatności | Zamówienie powstaje dopiero po wpłacie |
| Zajęcie sztuki od złożenia zamówienia (W4) | Własna reguła, kiedy zająć sztukę (`StockAllocationStrategy`) | Rezerwacja przy złożeniu zamówienia | Nie sprawdzono |
| Stan "gotowe do odbioru" (W13) | Własne stany i przejścia (`OrderProcess`) | Stały status, trzeba trzymać własny obok | Stała lista: processing, completed, cancelled, refunded |
| Dostawa za najdroższą klasę (W7) | Własny kalkulator (`ShippingCalculator`) | Własny dostawca z ceną | Brak dostawy w pluginie |

- **Vendure:** reguły z PRD robi się konfiguracją, bez obchodzenia silnika.
- **Medusa:** mocna, ale nasze stany trzeba by trzymać obok jej statusów.
- **Payload:** dokumentacja mówi, że plugin sklepu nie obsługuje dostawy ani podatków. Dobry jako CMS.

## Operator płatności

Porównane 2026-12-03: Stripe, Mollie oraz PayU, Tpay i Przelewy24 bezpośrednio.

| | Stripe | Mollie | PayU, Tpay, Przelewy24 |
|---|---|---|---|
| BLIK i Przelewy24 w PLN | tak | tak | tak |
| Wtyczka do Vendure | v2.0.0, zmiany 2026-11-09 | v1.0.3, zmiany 2026-11-11 | brak, trzeba napisać własną |
| Podwójne potwierdzenie wpłaty (W12) | README opisuje ochronę | nie opisuje | własny kod |
| Opóźnione powiadomienia | nie zgłasza | README ostrzega, jest ręczne sprawdzenie | własny kod |
| Formularz płatności | na stronie sklepu (Stripe Elements) | strona Mollie | zależy |

- **Czemu Stripe:** W12 to najbardziej ryzykowna część PRD, a wtyczka Stripe najlepiej opisuje ponowne i podwójne powiadomienia. Wiadomo to z README, kodu nie testowano.
- **Wyścig o ostatnią sztukę:** README wtyczki ostrzega przed nim przy pobraniu pieniędzy od razu. U nas sztuka jest zajęta od złożenia zamówienia (W4), więc go nie ma.
- **Pobranie pieniędzy:** od razu (`captureMethod: 'automatic'`). Tryb ręczny nie obsługuje m.in. płatności bankowych, a BLIK jest płatnością bankową.

## Frontend sklepu

Porównane 2026-12-03: Next.js i TanStack Start. Oba mają oficjalny starter Vendure z tym samym wyglądem.

| | Next.js | TanStack Start |
|---|---|---|
| Starter Vendure | jest (App Router, next-intl, Tailwind) | jest |
| Payload w tej samej aplikacji | podstawowa droga w dokumentacji | możliwe, osobny pakiet `@payloadcms/tanstack-start` |
| SEO (W20) | strony renderowane na serwerze | też, mniej sprawdzonych przykładów |
| Stripe Elements (W12) | komponenty React | komponenty React |

- **Czemu Next.js:** sklep i panel treści w jednej aplikacji to jeden proces mniej, a dla Payload to podstawowa droga.

## Hosting

Wybrane: jeden VPS, bo jest najtańszy, a skala to ok. 10 zamówień w miesiącu. Odrzucone: PaaS (ok. 80–200 zł/mies.) i Vercel z VPS (darmowy plan Vercel jest tylko do użytku niekomercyjnego).

Ceny z 2026-12-03, ze stron porównawczych, bez VAT. Źródła się różnią, a ceny w 2026 rosły. Sprawdzić u dostawcy przed zakupem.

| Dostawca | Plan, 8 GB RAM | Cena / mies. | Uwagi |
|---|---|---|---|
| Hetzner | CX33, 4 vCPU, 80 GB | ok. 8,99 € z IPv4 | Bywa niedostępny. Magazyn plików w tej samej sieci |
| netcup | VPS Lite 2 G12.5s, 4 vCPU, 160 GB | ok. 7,98 € | Umowa na 3 miesiące |
| netcup | VPS 1000 G12.5, 4 vCPU, 128 GB | ok. 10,35–14,01 € | Zależy od długości umowy |
| OVHcloud | VPS-1 lub VPS-2 | ok. 6,49–9,99 € | Źródła podają różne parametry planów |

- **Rekomendacja:** Hetzner CX33. 8 GB daje zapas na Vendure z workerem, Next.js z Payload i Postgres na jednym serwerze.
- **Budowanie:** obrazy budowane w CI, nie na serwerze. Budowa Next.js na małym serwerze może zabraknąć pamięci.
- **Kopie bazy:** codziennie, poza serwerem. Hetzner Object Storage kosztuje ok. 6,49 €/mies. za 1 TB. Tańsza opcja jest do sprawdzenia.
- **Zdjęcia produktów:** na dysku serwera, objęte kopiami.

### Maile (W15)

Ceny darmowych planów z 2026-12-03, ze stron porównawczych.

| Dostawca | Darmowy plan |
|---|---|
| Resend | 3000 maili/mies., do 100 dziennie |
| Brevo | 300 maili dziennie, ze stopką Brevo |
| Postmark | 100 maili/mies. |

- **Rekomendacja:** Resend. Przy kilkudziesięciu zamówieniach w miesiącu darmowy plan wystarcza, bez obcej stopki w mailach.
- **RODO:** dostawca maili przetwarza dane klientów. Trzeba sprawdzić, gdzie trzyma dane, i zawrzeć umowę powierzenia.

### Koszt

| Pozycja | Netto / mies. |
|---|---|
| Serwer Hetzner CX33 | ok. 9 € |
| Kopie w Hetzner Object Storage | ok. 6,49 € |
| Maile Resend | 0 € |
| Razem | ok. 15,5 €, czyli ok. 65–70 zł |

Do tego domena .pl, ok. 50–100 zł rocznie (z pamięci, niesprawdzone).

## Sprawdzone po decyzji

- **Licencja:** Vendure jest na GPLv3, z wyjątkiem dla wtyczek. Jest też płatna wersja (Vendure Platform), której nie potrzebujemy.
- **Panel po polsku:** nowy panel Vendure (Dashboard) ma polskie tłumaczenie (`pl.po`).
- **Wersja:** najnowsze wydanie to v3.8.2 z 2026-11-12.
- **Płatności:** wtyczki Stripe, Braintree i Mollie są wtyczkami społeczności, nie częścią rdzenia. Obie sprawdzone wymagają `@vendure/core` ^3.6.

## Ryzyka

1. **Dwa panele:** właściciel ma osobny panel sklepu (Vendure) i panel treści (Payload).
2. **GPLv3:** przy sklepie na własnym serwerze zwykle to nie problem. Gdyby kod sklepu miał być rozdawany lub sprzedawany innym, trzeba to sprawdzić.
3. **Płatności:** wtyczki utrzymuje społeczność. Mogą nie nadążać za wersjami Vendure.
4. **Formularz płatności:** Stripe Elements trzeba zbudować we froncie sklepu, w tym link do zapłaty po zamknięciu okna (W12).
5. **Prowizje:** niesprawdzone. Polscy operatorzy mogą być tańsi, ale nie mają wtyczki.
6. **Przelewy24:** wpłata może przyjść później niż przy BLIK. Wtedy działa zwrot całości (W12, P15 z PRD).
7. **Starter ma za dużo:** zawiera konta klientów, a te są poza MVP. Trzeba je usunąć.
8. **Złożoność Next.js:** cache i renderowanie na serwerze łatwo źle ustawić.
9. **Jedna aplikacja:** sklep i panel treści padają razem.
10. **Jeden serwer:** gdy padnie, nie działa ani sklep, ani panel. Kopie muszą dać się przywrócić w godzinę.
11. **Ceny hostingu:** w 2026 rosły kilka razy. Szacunek może się zdezaktualizować.
12. **Utrzymanie:** łatki, kopie i awarie serwera są po stronie autora, także po starcie.

## Otwarte

- **Prowizje Stripe:** właściciel porównuje cennik na swoich kwotach, przed startem.
- **Starter a płatność:** nie sprawdzono, jak starter obsługuje płatność i czy pasuje do wtyczki Stripe.
- **Aktualne ceny:** sprawdzić u dostawcy serwera i magazynu przed zakupem.
- **Tańsze kopie:** czy jest tańszy magazyn niż Hetzner Object Storage przy małej bazie.
- **Maile a RODO:** gdzie Resend trzyma dane i czy ma umowę powierzenia.
- **Jakość polskiego tłumaczenia panelu:** plik jest, kompletności nie sprawdzono.
