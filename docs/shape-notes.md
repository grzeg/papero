# Shape notes: Papero

Source: README.md
Date: 2026-12-02

## Summary

Papero jest dla przedsiębiorcy, który chce sprzedawać meble warsztatowe w sieci, i dla jego klientów: głównie hobbystów, a w drugiej kolejności małych firm. Przedsiębiorca nie ma dziś miejsca w sieci, gdzie sam pokaże markę, poprowadzi ofertę i przyjmie zamówienie (hipoteza). Papero łączy sklep (katalog, koszyk, zamówienia) z wizytówką firmy, a właściciel sam zmienia treść i ofertę w panelu.

## User

- Główny użytkownik: hobbysta, który urządza garaż lub warsztat w domu.
- Drugi użytkownik: mała firma, np. mechanik lub stolarz. Kupuje tą samą drogą co hobbysta.
- Gdy potrzeby się kłócą, wygrywa hobbysta.
- Właściciel sklepu prowadzi ofertę i obsługuje zamówienia.
- Chwila, w której hobbysta sięga po Papero: nieustalona, patrz Open questions.

## Problem

Całość to hipoteza do sprawdzenia z właścicielem.

- Dziś hobbysta szuka w marketach i na Allegro albo robi meble sam.
- Kupuje rzadko, raz na kilka lat.
- Nie wie, czy mebel wytrzyma i czy się zmieści.

## Main flow

1. Hobbysta wchodzi z Google lub reklamy na kategorię albo produkt.
2. Sprawdza wymiar, nośność, zdjęcia, cenę, koszt i czas dostawy.
3. Dodaje produkt do koszyka.
4. Podaje adres i wybiera dostawę, bez zakładania konta.
5. Płaci online i dostaje mail z potwierdzeniem.
6. Właściciel widzi zamówienie i wysyła mebel.

## MVP scope

- Katalog produktów i kategorie.
- Karta produktu: wymiar, nośność, zdjęcia, cena, koszt i czas dostawy.
- Koszyk i zamówienie bez konta, z polem "chcę fakturę" (NIP i nazwa firmy).
- Płatność online i dostawa.
- Mail z potwierdzeniem zamówienia.
- Panel właściciela: oferta, treść, lista i obsługa zamówień.
- Podstawy SEO.
- Strony: kontakt, regulamin, prywatność, zwroty.

Świadome wyjątki od testu "czy droga działa bez tego":

- Strona "O firmie": buduje zaufanie do nieznanej marki.
- Formularz odstąpienia od umowy bez konta: ze względu na prawo, do potwierdzenia z prawnikiem.

## Non-goals

- Kampanie w Papero, blog i kody rabatowe. Płatne reklamy ruszają razem z MVP, ale prowadzi się je poza Papero.
- Konto klienta, historia zamówień w koncie i opinie.
- Wyceny i ceny hurtowe dla firm.
- Konfigurator: meble na wymiar i planer 3D.
- Sprzedaż za granicę. Tylko Polska, po polsku, w złotówkach.
- Integracje z Allegro, magazynem i księgowością.
- Usługa montażu u klienta.
- Płatność przy odbiorze.
- Wystawianie faktur w Papero.

## Business rules

Kwoty w przykładach są zmyślone.

### Dostawa

- Każdy produkt ma klasę dostawy.
- Zamówienie płaci za dostawę raz, według najdroższej klasy w koszyku.
- Koszt dostawy widać już na karcie produktu.
- Zamówienie ma limit sztuk. Powyżej limitu klient pisze do sklepu.
- Przykład: szafka 400 zł (dostawa 30 zł) + stół 1500 zł (dostawa 200 zł) = 1900 + 200 = 2100 zł.

### Zamówienie i płatność

- Stany: nowe → opłacone → wysłane → zakończone. Z boku: anulowane i zwrócone.
- Wysyłka rusza dopiero po potwierdzeniu wpłaty przez operatora płatności. Powrót klienta na stronę niczego nie dowodzi.
- Klient zamyka okno płatności: zamówienie zostaje nowe, klient dostaje link do zapłaty.
- Brak wpłaty przez 48 godzin: zamówienie anulowane.
- Operator potwierdza tę samą wpłatę dwa razy: nadal jedno opłacone zamówienie.
- Właściciel zmienia cenę po zakupie: zamówienie trzyma starą cenę.

### Zwroty

Do sprawdzenia przez prawnika.

- Konsument ma 14 dni od odbioru na odstąpienie, bez podania powodu.
- Sklep oddaje cenę i koszt najtańszej zwykłej dostawy z oferty.
- Klient płaci za odesłanie, o ile sklep go o tym uprzedził.
- Sklep może wstrzymać zwrot pieniędzy, aż dostanie mebel lub dowód nadania.
- Przykład dla zamówienia 2100 zł: zwrot całości = 2100 zł, zwrot samej szafki = 400 zł, zwrot samego stołu = 1500 zł plus część dostawy do ustalenia.

### Faktury

- Właściciel wystawia dokument w swoim programie księgowym, poza Papero.
- Klient widzi cenę brutto, z VAT.
- Sklep sprawdza format i cyfrę kontrolną NIP. Błędny NIP zatrzymuje zamówienie do poprawy.
- Przykład przy VAT 23%: 1500 zł brutto = 1219,51 zł netto + 280,49 zł VAT.

### Dostęp i dane

- Klient (bez konta) może kupić i dostać mail o swoim zamówieniu.
- Właściciel zmienia ofertę i treść, widzi i obsługuje zamówienia.
- Nie może być błędne: cena, koszt dostawy, kwota wpłaty, nośność, wymiar.
- Nośność podaje właściciel z danych producenta lub testu.
- Bez nośności i wymiaru produkt nie wchodzi do sprzedaży.
- Nie może wyciec: imię, adres, telefon, mail, historia zamówień.
- Danych karty sklep nie trzyma, robi to operator płatności.
- Link do zamówienia z maila musi być trudny do zgadnięcia.
- Dostęp twórcy do danych klientów trzeba ustalić z właścicielem na piśmie (umowa powierzenia danych).
- Prawdziwych zamówień nie pokazujemy w portfolio.

## Constraints

- Headless CMS (z README). Wybór CMS i silnika sprzedażowego jest otwarty.
- Projekt dla realnego klienta, a zarazem portfolio autora (z README).

## Risks

1. Najważniejsze: według naszego założenia nie było jeszcze rozmowy z właścicielem. Problem, dostawa i sposób sprzedaży to hipotezy, a rozmowa może obalić resztę.
2. Może nie być zdjęć, wymiarów ani nośności, a bez wymiaru i nośności produkt nie wchodzi do sprzedaży.
3. Bez Allegro sklep żyje z Google i płatnych reklam. Google trwa, a reklamy kosztują. Hobbysta kupuje rzadko, więc trzeba wciąż łapać nowych ludzi.
4. Zła stawka dostawy lub uszkodzona paleta zjada zysk.
5. Zwroty, RODO, regulamin, bezpieczeństwo produktu (GPSR) i VAT wymagają prawnika i księgowego.
6. Sklep stoi, gdy stoi operator płatności. Kurier może nie brać dużych mebli.
7. Portfolio kusi, by dodać efektowne rzeczy, których właściciel nie potrzebuje.
8. Ręczna faktura przy każdym zamówieniu to praca i ryzyko pomyłki.

## Open questions

Blokują PRD:

- Czego chce właściciel i jak sprzedaje dziś? Od tego zależy problem, zakres i główny użytkownik. Blokuje PRD.
- Meble są z magazynu czy robione na zamówienie? Zmienia czas dostawy, zaliczkę, zwroty i moment zejścia sztuki ze stanu. Blokuje PRD.
- Jakie są klasy dostawy, stawki i limit sztuk, i czy kurier bierze te meble? Bez tego nie policzymy zamówienia. Blokuje PRD.
- Czy właściciel ma zdjęcia, wymiary i nośność każdego produktu? Bez wymiaru i nośności produkt nie wchodzi do sprzedaży. Blokuje PRD.

Nie blokują PRD:

- W jakiej chwili hobbysta szuka mebli? Pomaga dobrać treść i SEO. Nie blokuje.
- Kto prowadzi płatne reklamy, gdzie i za jaki budżet? Od tego zależy ruch na starcie. Nie blokuje.
- Czy prawnik potwierdza zasady zwrotu, w tym częściowy zwrot dostawy, meble na zamówienie i jednoosobowe firmy? Ma wpływ na regulamin. Nie blokuje PRD, ale blokuje start sklepu.
- Jak Polska wdrożyła funkcję odstąpienia od umowy (dyrektywa 2023/2673, stosowana od 19 czerwca 2026)? Decyduje o kształcie formularza. Niesprawdzone. Nie blokuje PRD, ale blokuje start sklepu.
- Czy właściciel jest płatnikiem VAT i co go dotyczy: KSeF, kasa fiskalna? Ma wpływ na ceny i dokumenty. Pytanie do księgowego. Nie blokuje PRD, ale blokuje start sklepu.
- Ile zamówień miesięcznie? Pokaże, czy ręczne faktury wystarczą. Nie blokuje.
- Czy 48 godzin na wpłatę pasuje właścicielowi? To strzał. Nie blokuje.
- Czy ktoś poza właścicielem, np. pracownik, potrzebuje dostępu? Na razie zakładamy, że nie. Nie blokuje.
- Wybór CMS, silnika sprzedażowego, frontendu i hostingu (z README)? Decyzja techniczna, poza tymi notatkami. Nie blokuje.
