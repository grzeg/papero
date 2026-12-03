# PRD: Papero, MVP

Źródło: [shape-notes.md](shape-notes.md)
Data: 2026-12-03
Status: szkic do przeglądu

Dokument opisuje, co ma robić produkt. Wybór CMS, silnika sprzedażowego, frontendu i hostingu jest poza nim. Kwoty i liczby w przykładach są zmyślone, o ile nie napisano inaczej.

## 1. Cel

Papero to sklep z meblami warsztatowymi i wizytówka firmy. Właściciel sam zmienia treść i ofertę w panelu.

- Cel właściciela: dotrzeć do większej grupy klientów niż dziś. Obecne zamówienia są nieregularne i pochodzą z powiatu.
- Miara sukcesu: 10 opłaconych zamówień w miesiącu spoza powiatu, w 6 miesięcy od startu. Liczby czekają na potwierdzenie właściciela (P1).
- Do celu liczą się tylko zamówienia z dostawą na adres spoza powiatu. Nie liczą się odbiory osobiste, zamówienia anulowane i w pełni zwrócone. Częściowo zwrócone liczą się normalnie. Właściciel liczy ręcznie, raportu w panelu nie ma.
- Przykład: 14 opłaconych, z tego 8 z dostawą poza powiat, 3 w powiecie, 3 z odbiorem. Do celu liczy się 8.

## 2. Użytkownicy

| Kto | Czego potrzebuje |
|---|---|
| Hobbysta (główny) | Wiedzieć przed zakupem, czy mebel wytrzyma i się zmieści, i kupić bez konta |
| Mała firma (druga) | Kupić tą samą drogą i podać dane do faktury |
| Właściciel | Samodzielnie prowadzić ofertę, treść i zamówienia |

Gdy potrzeby hobbysty i firmy się kłócą, wygrywa hobbysta.

Problem hobbysty to hipoteza: szuka w marketach i na Allegro albo robi meble sam, kupuje raz na kilka lat, nie wie, czy mebel wytrzyma i się zmieści. Można ją sprawdzić z obecnymi klientami właściciela.

## 3. Główna droga

1. Hobbysta wchodzi z Google lub reklamy na kategorię albo produkt.
2. Sprawdza wymiar, nośność, zdjęcia, cenę, koszt i czas dostawy.
3. Dodaje produkt do koszyka.
4. Podaje dane i wybiera dostawę albo odbiór osobisty, bez zakładania konta.
5. Płaci online i dostaje mail z potwierdzeniem.
6. Właściciel widzi zamówienie i wysyła mebel albo wydaje go przy odbiorze.

## 4. Wymagania

Każde wymaganie ma warunek, czyli to, po czym widać, że działa. Słowo "odbiór" znaczy tu zawsze odbiór mebla.

### Katalog i produkt

**W1. Katalog i kategorie.** Klient przegląda produkty według kategorii. Na start 5 do 10 modeli.
- Warunek: produkt dodany w panelu i dopuszczony do sprzedaży widać w jego kategorii.

**W2. Karta produktu.** Pokazuje wymiar, nośność, zdjęcia, cenę brutto, koszt i czas dostawy, oznaczenie "od ręki" lub "na zamówienie" oraz informację, czy mebel trzeba złożyć.
- Warunek: wszystkie te dane widać przed dodaniem do koszyka.

**W3. Blokada niepełnego produktu.** Produkt bez wymiaru lub nośności nie wchodzi do sprzedaży.
- Warunek: takiego produktu nie da się wystawić ani kupić.

**W4. Stan produktów "od ręki".** Sklep sam prowadzi liczbę sztuk. Sztuka jest zajęta od złożenia zamówienia.
- Warunek: gdy dwie osoby zamawiają ostatnią sztukę, udaje się to tylko jednej.
- Warunek: anulowanie zamówienia, po 48 godzinach bez wpłaty albo przez właściciela, zwalnia sztukę.
- Warunek: zwrócona sztuka nie wraca do oferty sama. Dodaje ją właściciel, gdy mebel jest jak nowy.

**W5. Produkty "na zamówienie".** Nie mają liczby sztuk. Mają czas wykonania.
- Warunek: karta pokazuje czas wykonania podany w panelu.

### Koszyk i zamówienie

**W6. Zakup bez konta.**
- Warunek: klient przechodzi całą drogę od karty produktu do opłacenia bez rejestracji.

**W7. Koszt dostawy.** Każdy produkt ma klasę: paczka lub paleta. Zamówienie płaci raz, za najdroższą klasę w koszyku.
- Warunek: szafka 400 zł (paczka 30 zł) + stół 1500 zł (paleta 200 zł) = 2100 zł.

**W8. Odbiór osobisty.** Kosztuje 0 zł i jest płatny online z góry.
- Warunek: ten sam koszyk przy odbiorze kosztuje 1900 zł.
- Warunek: sklep nie pyta wtedy o adres. Wystarczą imię, mail i telefon, a do faktury dane z W11.

**W9. Dwa limity sztuk.** Niższy dotyczy dostawy. Wyższy dotyczy całego zamówienia, bez względu na sposób dostawy. Liczby poda właściciel (P3).
- Warunek: przy limicie dostawy 3 koszyk z 5 stołami nie przechodzi do płatności z dostawą. Klient widzi "napisz do nas albo wybierz odbiór osobisty".
- Warunek: ten sam koszyk z odbiorem osobistym przechodzi, 5 × 1500 = 7500 zł, o ile mieści się w wyższym limicie i w stanie "od ręki".
- Warunek: koszyk powyżej wyższego limitu nie przechodzi do płatności w żadnym sposobie.

**W10. Mieszany koszyk.** Jedna wysyłka, gdy gotowe jest wszystko.
- Warunek: szafka "od ręki" i stół z czasem 14 dni pokazują czas 14 dni dla całości.

**W11. Dane do faktury.** Klient może zaznaczyć "chcę fakturę" i podać NIP oraz nazwę firmy. Dokument wystawia właściciel poza Papero.
- Warunek: NIP ze złym formatem lub złą cyfrą kontrolną zatrzymuje zamówienie do poprawy.
- Warunek: właściciel widzi NIP i nazwę firmy przy zamówieniu.

### Płatność i stany

**W12. Płatność online.** Klient płaci całość z góry. Zamówienie jest opłacone dopiero po potwierdzeniu przez operatora płatności.
- Warunek: sam powrót klienta na stronę nie zmienia stanu na "opłacone".
- Warunek: podwójne potwierdzenie tej samej wpłaty daje jedno opłacone zamówienie.
- Warunek: po zamknięciu okna płatności zamówienie zostaje "nowe", a klient dostaje link do zapłaty.
- Warunek: link do zapłaty przestaje działać, gdy zamówienie jest anulowane.
- Warunek: wpłata, która dojdzie po anulowaniu, nie przywraca zamówienia, nawet gdy sztuka jest wolna. Klient dostaje mail i całość z powrotem, a właściciel widzi "zwrot do wykonania".

**W13. Stany zamówienia.**

| Sposób | Stany |
|---|---|
| Dostawa | nowe → opłacone → wysłane → zakończone |
| Odbiór osobisty | nowe → opłacone → gotowe do odbioru → zakończone |
| W obu | z boku: anulowane i zwrócone |

- Warunek: zamówienia bez potwierdzonej wpłaty nie da się oznaczyć jako "wysłane" ani "gotowe do odbioru".
- Warunek: zamówienie bez wpłaty przez 48 godzin przechodzi na "anulowane".
- Warunek: "zakończone" klika właściciel: przy dostawie po doręczeniu, z datą doręczenia, przy odbiorze w chwili wydania.
- "Zakończone" nie zamyka praw klienta do zwrotu i reklamacji.

**W13a. Anulowanie opłaconego zamówienia.** Robi to właściciel w panelu, tylko przed wysyłką lub wydaniem. Klient prosi mailem, telefonem albo formularzem z W16. Potem działa zwrot.
- Warunek: zamówienia "wysłane" nie da się anulować.

**W13b. Zwrot pieniędzy.** Właściciel zwraca pieniądze w panelu operatora płatności, a w Papero oznacza "zwrot wykonany".
- Warunek: lista zamówień pokazuje "zwrot do wykonania", aż właściciel go oznaczy.

**W14. Stała cena zamówienia.**
- Warunek: zmiana ceny produktu po zakupie nie zmienia złożonego zamówienia.

**W15. Maile.** Klient dostaje potwierdzenie zamówienia, a potem mail "wysłane" z linkiem do śledzenia albo mail "gotowe do odbioru". Dostaje też mail o spóźnionej wpłacie (W12).
- Warunek: każdy mail dochodzi przy właściwym zdarzeniu. Link do zamówienia jest trudny do zgadnięcia.

### Zwroty

**W16. Formularz odstąpienia od umowy.** Działa bez konta.
- Warunek: klient składa odstąpienie na stronie sklepu, a właściciel je widzi.
- Warunek: formularz działa w każdym stanie opłaconego zamówienia, także przed wysyłką. Czy termin minął, ocenia właściciel.
- Kształt formularza czeka na prawnika (P7).

Zasady zwrotu, do sprawdzenia przez prawnika (P6):

- Konsument ma 14 dni od odbioru, bez podania powodu.
- Sklep oddaje cenę i koszt najtańszej zwykłej dostawy z oferty.
- Klient płaci za odesłanie, o ile sklep go o tym uprzedził.
- Sklep może wstrzymać zwrot pieniędzy, aż dostanie mebel lub dowód nadania.
- Przykład dla zamówienia 2100 zł: całość = 2100 zł, sama szafka = 400 zł, sam stół = 1500 zł plus część dostawy do ustalenia.

**W16a. Częściowy zwrot.** Stan "zwrócone" jest tylko wtedy, gdy wróciło wszystko. Przy części zamówienie zostaje w swoim stanie, a zwrot jest zapisany przy pozycji: co, ile sztuk i jaka kwota.
- Warunek: po zwrocie szafki z zamówienia za 2100 zł zamówienie zostaje "zakończone", a przy szafce jest "zwrócona, 400 zł".

**W16b. Reklamacje.** Klient pisze mailem na adres ze strony "Zwroty i reklamacje". Podaje numer zamówienia, opis i zdjęcia. Formularza nie ma.
- Warunek: właściciel zapisuje przy zamówieniu notatkę z datą wpływu i wynikiem. Stan się nie zmienia.
- Termin odpowiedzi i zakres odpowiedzialności czekają na prawnika (P6).

### Panel właściciela

**W17. Oferta i treść.** Właściciel sam zmienia produkty, ceny, stany, klasy i stawki dostawy, oba limity sztuk oraz treść stron.
- Warunek: każdą z tych zmian robi bez pomocy twórcy i widać ją w sklepie.

**W18. Zamówienia.** Właściciel widzi listę zamówień, zmienia ich stan, wpisuje numer przesyłki i link do śledzenia i dodaje notatki.
- Warunek: opłacone zamówienie jest na liście z danymi klienta, produktami, kwotą i sposobem dostawy.

### Strony i SEO

**W19. Strony.** Kontakt, regulamin, prywatność, "Zwroty i reklamacje" i "O firmie".
- Warunek: do każdej prowadzi link z każdej strony sklepu. Treść prawną sprawdził prawnik.

**W20. Podstawy SEO.**
- Warunek: wyszukiwarka może zaindeksować kategorie i produkty, a każda taka strona ma własny adres, tytuł i opis.

**W20a. Skąd przyszedł klient.** Przy zamówieniu jest nieobowiązkowe pole "Skąd o nas wiesz?": Google, reklama, polecenie, inne. Sklep nie używa śledzących cookies.
- Warunek: zamówienie przechodzi bez odpowiedzi, a podana odpowiedź jest widoczna przy zamówieniu.

## 5. Dostęp i dane

**W21. Dwie role.** Klient bez konta kupuje i widzi tylko swoje zamówienie. Właściciel prowadzi ofertę, treść i zamówienia.
- Warunek: bez dostępu właściciela nie da się otworzyć panelu ani cudzego zamówienia.

**W22. Ochrona danych.** Imię, adres, telefon, mail i historia zamówień nie mogą wyciec. Danych karty sklep nie trzyma, robi to operator płatności.
- Warunek: w danych sklepu nie ma numerów kart.

**W23. Poprawne dane.** Cena, koszt dostawy, kwota wpłaty, nośność i wymiar nie mogą być błędne.
- Warunek: kwota wpłaty równa się kwocie zamówienia. Inna kwota nie daje stanu "opłacone".
- Nośność podaje właściciel z danych producenta lub testu. Nośność komponentów to nie nośność całego mebla.

Poza produktem: umowa powierzenia danych między właścicielem a twórcą. Prawdziwych zamówień nie pokazujemy w portfolio.

## 6. Poza zakresem MVP

- Kampanie w Papero, blog i kody rabatowe. Płatne reklamy ruszają razem z MVP, ale poza Papero.
- Konto klienta, historia zamówień w koncie i opinie.
- Wyceny i ceny hurtowe dla firm.
- Konfigurator: meble na wymiar i planer 3D.
- Sprzedaż za granicę. Tylko Polska, po polsku, w złotówkach.
- Integracje z Allegro, magazynem i księgowością.
- Integracja z kurierem. Pierwszy kandydat po MVP, gdy znamy kuriera i stawki, a ręczne nadawanie męczy.
- Zwrot pieniędzy z panelu Papero, formularz reklamacji, raport celu i śledzące cookies.
- Montaż u klienta.
- Instrukcja składania na stronie (PDF). Drukowana jest w paczce.
- Zaliczki i płatność przy odbiorze.
- Wystawianie faktur w Papero.

## 7. Ograniczenia

- Headless CMS (z README).
- Projekt dla realnego klienta, a zarazem portfolio autora.

## 8. Ryzyka

1. Problem hobbysty to hipoteza, a o dostawie, czasie wykonania i danych produktów wiemy mało.
2. Może brakować zdjęć, wymiarów i nośności, a bez nich katalog będzie pusty.
3. Ruch zależy od Google i płatnych reklam. Hobbysta kupuje rzadko, więc trzeba wciąż łapać nowych ludzi.
4. Zła stawka dostawy lub uszkodzona paleta zjada zysk.
5. Właściciel może być w świetle prawa producentem i odpowiadać za nośność, instrukcję i dokumenty (GPSR).
6. Źle złożony mebel może nie utrzymać podanej nośności.
7. Klient może oddać mebel zrobiony na zamówienie.
8. Pełna wpłata z góry przy długim czekaniu może odstraszać.
9. Sklep zależy od operatora płatności i kuriera. Kurier może nie brać dużych mebli.
10. Ręczne faktury to praca i ryzyko pomyłki.
11. Portfolio kusi, by dodać rzeczy, których właściciel nie potrzebuje.
12. Właściciel może przeoczyć zwrot pieniędzy, reklamację w skrzynce albo status paczki, bo robi to ręcznie.
13. Bez pomiaru zakupów reklamy są oceniane tylko z grubsza.
14. Zwroty, RODO, regulamin i VAT wymagają prawnika i księgowego.

## 9. Otwarte pytania

### Z notatek, blokują start sklepu

- **P2.** Czy są zdjęcia, wymiary i nośność każdego produktu? (właściciel)
- **P3.** Jakie są wagi i wymiary paczek, stawki i oba limity sztuk, i czy kurier bierze te meble? (właściciel)
- **P4.** Ile dni mija od zamówienia do wysyłki? (właściciel)
- **P5.** Gdzie i kiedy klient odbiera mebel? (właściciel)
- **P6.** Czy zasady zwrotu są poprawne, w tym częściowy zwrot dostawy, meble na zamówienie, jednoosobowe firmy, potrącenie za zużycie i odstąpienie przed wysyłką? Jakie są terminy i zasady reklamacji? Czy potrzebna jest informacja o cookies, np. od operatora płatności? (prawnik)
- **P7.** Jak Polska wdrożyła funkcję odstąpienia (dyrektywa 2023/2673)? Niesprawdzone. (prawnik)
- **P8.** Czy właściciel jest producentem w świetle GPSR i co musi mieć? (prawnik)
- **P9.** Czy właściciel jest płatnikiem VAT i co go dotyczy: KSeF, kasa fiskalna? (księgowy)

### Z notatek, niczego nie blokują

- **P1.** Czy właściciel potwierdza cel 10 zamówień w miesiącu i czy da radę tyle zrobić?
- **P10.** W jakiej chwili hobbysta szuka mebli?
- **P11.** Kto prowadzi płatne reklamy, gdzie i za jaki budżet?
- **P12.** Ile zamówień miesięcznie jest dziś?
- **P13.** Czy 48 godzin na wpłatę pasuje właścicielowi?
- **P14.** Czy ktoś poza właścicielem potrzebuje dostępu?
