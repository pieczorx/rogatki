---
adres: surowce-i-magazyny
tytul: Surowce w Rogatkach: od kopalni do gotowego domu
nazwa: Surowce i magazyny
opis: Jak dowieźć węgiel do cegielni, a cegły na budowę. Kopalnie, magazyny, pociągi towarowe i ciężarówki na jednym przykładzie, krok po kroku.
grupa: handel
kolejnosc: 9
obrazek: /obrazy/wiki/surowce.webp
zmiana: 2026-12-31
---

Węgiel nie bierze się z powietrza, chociaż w powietrzu bywa. Ktoś go kopie, ktoś wozi, a ktoś trzeci robi z niego cegły i dziwi się, że zabrakło. Całą resztę tłumaczy jedno zdanie: **co stoi do {wezel} pól od przystanku, samo wymienia się z nim towarem.**

## Od kopalni do domu krok po kroku

Budujesz [blok](@baza/domy/blok), a on chce {potrzeba:blok/cegly} cegieł. Buduje się tylko ze swojego i nikt ci ich nie sprzeda, więc zróbmy własne:

1. Postaw kopalnię węgla na [złożu](@wiki/budowanie). Kosztuje {cena:sklepy/kopalnia} i od razu sypie węgiel na swój plac.
2. Postaw obok przystanek kolejowy, najdalej {wezel} pól od niej. Węgiel sam przejdzie na rampę.
3. Drugi przystanek postaw przy [cegielni](@baza/sklepy/cegielnia) i połącz oba torem.
4. Kup lokomotywę, doczep wagon na towar i zatrudnij [maszynistę](@wiki/maszynisci). Pociąg sam wie, że węgiel ma zostawić przy cegielni.
5. Przy cegielni postaw magazyn, na przykład [{nazwa:sklepy/plac-skladowy}](@baza/sklepy/plac-skladowy) za {cena:sklepy/plac-skladowy}. Cegły odłożą się w nim same.
6. Kliknij blok w katalogu. Cegły przyjadą z twojego magazynu, a zapłacisz tylko za ciężarówkę: ze stu pól {dowoz-towaru:45/100}.

To wszystko. Za dowieziony węgiel cegielnia i tak ci płaci, więc cegły wychodzą lepiej niż za darmo.

## Skąd pociąg wie, co zabrać?

Patrzy, kto czeka na trasie, i bierze to, co jest komuś potrzebne. Najpierw dostają zakłady, którym brakuje surowca, potem magazyny, w których zapas jest za mały, dalej miejscowości, które towar kupią, a na końcu magazyny, w których jest jeszcze miejsce.

Może się też przesiadać. Pociąg zostawi rudę na nabrzeżu, barka przewiezie ją przez zatokę, a drugi pociąg dowiezie do huty. Nic się nie ustawia, wystarczy, że nabrzeże stoi przy torach. Zapłata za całą drogę wpada na końcu.

Kto lubi mieć własne zdanie, ten ustawi w kursie każdy przystanek osobno: co wolno ładować, gdzie niczego nie zostawiać i gdzie czekać na pełne wagony, najwyżej {pelny-sklad} minuty.

## A gdy czegoś tu nie chcę?

Kliknij swój przystanek z rampą i znajdź „Przyjmowane towary”. Co odklikniesz, tego nikt tu nie zostawi: ani pociąg, ani ciężarówka, ani kopalnia zza płotu. Pojazd powiezie to dalej, a przesiadki same ominą ten przystanek. Magazyn za rampą też tego tędy nie dostanie.

Co już leży, normalnie odjedzie. A gdy przez to coś stanie, gra napisze, który przystanek kręci nosem.

## Który magazyn wybrać?

Miejsce liczy się osobno dla każdego towaru:

| Magazyn                                                    | Cena                        | Sztuk każdego towaru           | Na co                  |
| ---------------------------------------------------------- | --------------------------- | ------------------------------ | ---------------------- |
| [{nazwa:sklepy/plac-skladowy}](@baza/sklepy/plac-skladowy) | {cena:sklepy/plac-skladowy} | {magazyn-miesci:plac-skladowy} | drewno, deski, cegły   |
| [{nazwa:sklepy/halda}](@baza/sklepy/halda)                 | {cena:sklepy/halda}         | {magazyn-miesci:halda}         | węgiel, ruda, sól      |
| [{nazwa:sklepy/silos}](@baza/sklepy/silos)                 | {cena:sklepy/silos}         | {magazyn-miesci:silos}         | zboże i inne sypkie    |
| [{nazwa:sklepy/hala-magazyn}](@baza/sklepy/hala-magazyn)   | {cena:sklepy/hala-magazyn}  | {magazyn-miesci:hala-magazyn}  | wszystko               |
| [{nazwa:sklepy/centrum-log}](@baza/sklepy/centrum-log)     | {cena:sklepy/centrum-log}   | {magazyn-miesci:centrum-log}   | wszystko, tylko więcej |

W panelu Surowce ustawisz, ile czego przyjmować i ile zostawić na budowy. Bez magazynu masz pod ręką po {sklad} sztuk każdego towaru.

## Po co jest hurtownia?

Dla zakładów, które jeszcze nie mają swojej kopalni. Postaw magazyn tuż obok cegielni albo huty, a w panelu Surowce zamówisz do niego węgiel czy rudę. Hurtownia liczy sobie ponad dwa razy tyle, co towar jest wart, i jedzie z daleka.

Z takiego węgla nic nie zbudujesz i nikt go nie kupi, zakład może go tylko przerobić. Cegły, które z niego wyjdą, są już w pełni twoje.

## Pociąg, ciężarówka czy statek?

- **Pociąg** zarabia najwięcej i nie płaci za paliwo. Jeden wagon, na przykład [{nazwa:pociagi/towarowy-eaos}](@baza/pociagi/towarowy-eaos), bierze {wozi-towaru:towarowy-eaos} sztuk, a można ich mieć kilka.
- **[Ciężarówka](@baza/ciezarowki)** jedzie każdą ulicą, więc nie potrzebuje toru, tylko dwóch ramp po {przystanek-cena:bus-rampa}. Wozi mało i pali za każde pole. Dobra na początek i na ostatni kawałek drogi.
- **[Statek](@wiki/porty)** bierze najwięcej naraz i nigdzie się nie spieszy.

## Czemu moja huta stoi?

Kliknij ją, a powie sama. Brakuje rudy, nikt tu nie pracuje, plac jest pełny albo w okolicy nie ma przystanku. Poda też, kto ma to najbliżej i ile to pól.

Na placu mieści się {plac} sztuk każdego towaru. Pełny plac zatrzymuje pracę, i słusznie, bo gdzie to sypać.

> Pierwszy ładunek zawieź sam. Podejdź do kopalni, weź węgiel do plecaka albo do bagażnika i wyładuj w magazynie przy cegielni. Będzie wolno, ale po drodze zrozumiesz, po co ludzie wymyślili kolej.
