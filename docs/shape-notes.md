# Shape notes: Papero

Source: README.md
Date: 2026-12-02, uzupełnione 2026-12-03

## Summary

Papero jest dla przedsiębiorcy, który chce sprzedawać meble warsztatowe w sieci, i dla jego klientów: głównie hobbystów, a w drugiej kolejności małych firm. Przedsiębiorca nie ma dziś miejsca w sieci, gdzie sam pokaże markę, poprowadzi ofertę i przyjmie zamówienie (hipoteza). Papero łączy sklep (katalog, koszyk, zamówienia) z wizytówką firmy, a właściciel sam zmienia treść i ofertę w panelu.

## User

- Główny użytkownik: hobbysta, który urządza garaż lub warsztat w domu.
- Drugi użytkownik: mała firma, np. mechanik lub stolarz. Kupuje tą samą drogą co hobbysta.
- Gdy potrzeby się kłócą, wygrywa hobbysta.
- Właściciel sklepu prowadzi ofertę i obsługuje zamówienia. Ma zarejestrowaną działalność.
- Dziś właściciel ma nieregularne zamówienia z powiatu, od hobbystów i firm.
- Cel właściciela: dotrzeć do większej grupy klientów. Miara: 10 opłaconych zamówień w miesiącu spoza powiatu, w 6 miesięcy od startu (liczby do potwierdzenia z właścicielem).
- Chwila, w której hobbysta sięga po Papero: nieustalona, patrz Open questions.

## Problem

Całość to hipoteza. Można ją sprawdzić z obecnymi klientami właściciela.

- Dziś hobbysta szuka w marketach i na Allegro albo robi meble sam.
- Kupuje rzadko, raz na kilka lat.
- Nie wie, czy mebel wytrzyma i czy się zmieści.

## Main flow

1. Hobbysta wchodzi z Google lub reklamy na kategorię albo produkt.
2. Sprawdza wymiar, nośność, zdjęcia, cenę, koszt i czas dostawy.
3. Dodaje produkt do koszyka.
4. Podaje dane i wybiera dostawę albo odbiór osobisty, bez zakładania konta.
5. Płaci online i dostaje mail z potwierdzeniem.
6. Właściciel widzi zamówienie i wysyła mebel albo wydaje go przy odbiorze.

## MVP scope

- Katalog produktów i kategorie. Na start 5 do 10 modeli.
- Karta produktu: wymiar, nośność, zdjęcia, cena, koszt i czas dostawy, oznaczenie "od ręki" lub "na zamówienie", informacja, czy mebel trzeba złożyć.
- Koszyk i zamówienie bez konta, z polem "chcę fakturę" (NIP i nazwa firmy).
- Płatność online, dostawa i odbiór osobisty.
- Mail z potwierdzeniem zamówienia oraz maile "wysłane" (z linkiem do śledzenia), "gotowe do odbioru" i o spóźnionej wpłacie.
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
- Integracja z kurierem. Pierwszy kandydat po MVP.
- Śledzące cookies, formularz reklamacji i zwrot pieniędzy z panelu Papero.
- Integracje z Allegro, magazynem i księgowością. Liczbę sztuk "od ręki" sklep prowadzi sam.
- Usługa montażu u klienta.
- Instrukcja składania na stronie (PDF). Drukowana jest w paczce.
- Zaliczki.
- Płatność przy odbiorze.
- Wystawianie faktur w Papero.

## Business rules

Kwoty w przykładach są zmyślone.

### Produkty i stan

- Właściciel składa meble, częściowo z gotowych elementów.
- Każdy produkt jest "od ręki" (z liczbą sztuk) albo "na zamówienie" (z czasem wykonania).
- Sztuka "od ręki" jest zajęta od złożenia zamówienia. Anulowanie po 48 godzinach ją zwalnia.
- Przykład: została 1 szafka od ręki. Anna zamawia ją ze stołem na zamówienie (14 dni). Szafka znika z oferty, a całość jedzie po 14 dniach. Brak wpłaty w 48 godzin: szafka wraca.

### Dostawa

- Każdy produkt ma klasę dostawy: paczka lub paleta.
- Odbiór osobisty kosztuje 0 zł i też jest płatny online z góry.
- Mieszany koszyk: jedna wysyłka, gdy gotowe jest wszystko.
- Meble jadą w częściach, gdzie się da, z drukowaną instrukcją w paczce.
- Zamówienie płaci za dostawę raz, według najdroższej klasy w koszyku.
- Koszt dostawy widać już na karcie produktu.
- Są dwa limity sztuk: niższy dla dostawy i wyższy dla całego zamówienia. Powyżej niższego klient pisze do sklepu albo wybiera odbiór osobisty.
- Przy odbiorze osobistym sklep nie pyta o adres.
- Przykład: szafka 400 zł (dostawa 30 zł) + stół 1500 zł (dostawa 200 zł) = 1900 + 200 = 2100 zł. Przy odbiorze osobistym: 1900 zł.

### Zamówienie i płatność

- Stany przy dostawie: nowe → opłacone → wysłane → zakończone.
- Stany przy odbiorze osobistym: nowe → opłacone → gotowe do odbioru → zakończone.
- Z boku w obu: anulowane i zwrócone.
- Przy "gotowe do odbioru" klient dostaje mail. Po odbiorze właściciel klika "zakończone".
- Klient płaci całość z góry.
- Wysyłka rusza dopiero po potwierdzeniu wpłaty przez operatora płatności. Powrót klienta na stronę niczego nie dowodzi.
- Klient zamyka okno płatności: zamówienie zostaje nowe, klient dostaje link do zapłaty.
- Brak wpłaty przez 48 godzin: zamówienie anulowane.
- Spóźniona wpłata wraca w całości, zamówienie zostaje anulowane.
- Opłacone zamówienie anuluje właściciel, tylko przed wysyłką lub wydaniem.
- Pieniądze właściciel zwraca w panelu operatora płatności. Lista pokazuje "zwrot do wykonania", aż to oznaczy.
- Numer przesyłki i link wpisuje właściciel. "Zakończone" klika po doręczeniu, z datą, albo przy wydaniu.
- Operator potwierdza tę samą wpłatę dwa razy: nadal jedno opłacone zamówienie.
- Właściciel zmienia cenę po zakupie: zamówienie trzyma starą cenę.

### Zwroty

Do sprawdzenia przez prawnika.

- Konsument ma 14 dni od odbioru na odstąpienie, bez podania powodu.
- Sklep oddaje cenę i koszt najtańszej zwykłej dostawy z oferty.
- Klient płaci za odesłanie, o ile sklep go o tym uprzedził.
- Sklep może wstrzymać zwrot pieniędzy, aż dostanie mebel lub dowód nadania.
- Przykład dla zamówienia 2100 zł: zwrot całości = 2100 zł, zwrot samej szafki = 400 zł, zwrot samego stołu = 1500 zł plus część dostawy do ustalenia.

- "Zwrócone" jest tylko przy pełnym zwrocie. Część jest zapisana przy pozycji.
- Zwrócona sztuka wraca do oferty ręcznie.
- Reklamacje idą mailem. Właściciel dodaje notatkę z datą i wynikiem przy zamówieniu.

### Reklamy i cel

- Pole "Skąd o nas wiesz?" przy zamówieniu jest nieobowiązkowe.
- Do celu liczy się tylko dostawa poza powiat, bez anulowanych i w pełni zwróconych.

### Faktury

- Właściciel wystawia dokument w swoim programie księgowym, poza Papero.
- Klient widzi cenę brutto, z VAT.
- Sklep sprawdza format i cyfrę kontrolną NIP. Błędny NIP zatrzymuje zamówienie do poprawy.
- Przykład przy VAT 23%: 1500 zł brutto = 1219,51 zł netto + 280,49 zł VAT.

### Dostęp i dane

- Klient (bez konta) może kupić i dostać mail o swoim zamówieniu.
- Właściciel zmienia ofertę i treść, widzi i obsługuje zamówienia.
- Nie może być błędne: cena, koszt dostawy, kwota wpłaty, nośność, wymiar.
- Nośność podaje właściciel z danych producenta lub testu. Nośność samych komponentów to nie nośność całego mebla.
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

1. Najważniejsze: problem hobbysty to nadal hipoteza, a o dostawie, czasie wykonania i danych produktów właściciela wiemy mało. Odpowiedzi mogą zmienić resztę.
2. Może nie być zdjęć, wymiarów ani nośności, a bez wymiaru i nośności produkt nie wchodzi do sprzedaży.
3. Bez Allegro sklep żyje z Google i płatnych reklam. Google trwa, a reklamy kosztują. Hobbysta kupuje rzadko, więc trzeba wciąż łapać nowych ludzi.
4. Zła stawka dostawy lub uszkodzona paleta zjada zysk.
5. Zwroty, RODO, regulamin, bezpieczeństwo produktu (GPSR) i VAT wymagają prawnika i księgowego.
6. Sklep stoi, gdy stoi operator płatności. Kurier może nie brać dużych mebli.
7. Portfolio kusi, by dodać efektowne rzeczy, których właściciel nie potrzebuje.
8. Ręczna faktura przy każdym zamówieniu to praca i ryzyko pomyłki.
9. Kto składa mebel i sprzedaje go pod swoją marką, może być w świetle prawa producentem i odpowiadać za nośność i dokumenty (GPSR).
10. Źle złożony mebel może nie utrzymać podanej nośności. Błąd w instrukcji może obciążyć sprzedawcę.
11. Klient może oddać mebel zrobiony na zamówienie. Stały model z katalogu raczej nie jest wyjątkiem od prawa do zwrotu.
12. Pełna wpłata z góry przy długim czekaniu może odstraszać.

## Open questions

Blokują PRD: None

Nie blokują PRD:

- Czy właściciel ma zdjęcia, wymiary i nośność każdego produktu? Bez wymiaru i nośności produkt nie wchodzi do sprzedaży. Nie blokuje PRD, ale blokuje start sklepu.
- Jakie są wagi i wymiary paczek, stawki i oba limity sztuk, i czy kurier bierze te meble? Reguła dostawy jest ustalona, brakuje liczb. Nie blokuje PRD, ale blokuje start sklepu.
- Ile dni mija od zamówienia do wysyłki? Karta produktu musi to podać. Nie blokuje PRD, ale blokuje start sklepu.
- Gdzie i kiedy klient odbiera mebel osobiście? Klient musi to wiedzieć przed zakupem. Nie blokuje PRD, ale blokuje start sklepu.
- Czy właściciel jest producentem w świetle GPSR i co musi mieć: testy, dokumenty, treść instrukcji? Pytanie do prawnika. Nie blokuje PRD, ale blokuje start sklepu.
- Czy właściciel potwierdza cel 10 zamówień w miesiącu, w 6 miesięcy od startu, i czy da radę tyle zrobić? Liczby są nasze. Nie blokuje.
- W jakiej chwili hobbysta szuka mebli? Pomaga dobrać treść i SEO. Nie blokuje.
- Kto prowadzi płatne reklamy, gdzie i za jaki budżet? Od tego zależy ruch na starcie. Nie blokuje.
- Czy prawnik potwierdza zasady zwrotu, w tym częściowy zwrot dostawy, meble na zamówienie, jednoosobowe firmy, potrącenie za zużycie, odstąpienie przed wysyłką, reklamacje i informację o cookies? Ma wpływ na regulamin. Nie blokuje PRD, ale blokuje start sklepu.
- Jak Polska wdrożyła funkcję odstąpienia od umowy (dyrektywa 2023/2673, stosowana od 19 czerwca 2026)? Decyduje o kształcie formularza. Niesprawdzone. Nie blokuje PRD, ale blokuje start sklepu.
- Czy właściciel jest płatnikiem VAT i co go dotyczy: KSeF, kasa fiskalna? Ma wpływ na ceny i dokumenty. Pytanie do księgowego. Nie blokuje PRD, ale blokuje start sklepu.
- Ile zamówień miesięcznie jest dziś? Wiemy tylko, że nieregularnie. Pokaże, czy ręczne faktury wystarczą. Nie blokuje.
- Czy 48 godzin na wpłatę pasuje właścicielowi? To strzał. Nie blokuje.
- Czy ktoś poza właścicielem, np. pracownik, potrzebuje dostępu? Na razie zakładamy, że nie. Nie blokuje.
- Wybór CMS, silnika sprzedażowego, frontendu i hostingu (z README)? Decyzja techniczna, poza tymi notatkami. Nie blokuje.
