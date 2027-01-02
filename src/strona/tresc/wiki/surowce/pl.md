---
adres: surowce-i-magazyny
tytul: Surowce w Wykolejce: od kopalni do gotowego domu
nazwa: Surowce i magazyny
opis: Jak dowieźć węgiel do cegielni, a cegły na budowę. Kopalnie, magazyny, pociągi towarowe i ciężarówki na jednym przykładzie, krok po kroku.
grupa: handel
kolejnosc: 9
obrazek: /obrazy/wiki/surowce.webp
zmiana: 2027-01-02
---

Węgiel nie bierze się z powietrza, chociaż w powietrzu bywa. Ktoś go kopie, ktoś wozi, a ktoś trzeci robi z niego cegły i dziwi się, że zabrakło. Całą resztę tłumaczy jedno zdanie: **daleko wozi pociąg, a blisko noszą [tragarze albo wozi taśma](@wiki/transport).**

## Od kopalni do domu krok po kroku

Budujesz [blok](@baza/domy/blok), a on chce {potrzeba:blok/cegly} cegieł. Buduje się tylko ze swojego i nikt ci ich nie sprzeda, więc zróbmy własne:

1. Postaw kopalnię węgla na [złożu](@wiki/budowanie). Kosztuje {cena:sklepy/kopalnia} i od razu sypie węgiel na swój plac.
2. Postaw niedaleko przystanek kolejowy. W panelu kopalni zatrudnij tragarzy, którzy poniosą węgiel na rampę. Chodzą najdalej {tragarz-pol} pól.
3. Drugi przystanek postaw przy [cegielni](@baza/sklepy/cegielnia) i połącz oba torem. Tu też zatrudnij tragarzy: z rampy do cegielni.
4. Kup lokomotywę, doczep wagon na towar i zatrudnij [maszynistę](@wiki/maszynisci). Pociąg sam wie, że węgiel ma zostawić przy cegielni.
5. Przy cegielni postaw magazyn, na przykład [{nazwa:sklepy/plac-skladowy}](@baza/sklepy/plac-skladowy) za {cena:sklepy/plac-skladowy}, i poślij do niego tragarzy z cegłami.
6. Kliknij blok w katalogu. Cegły przyjadą z twojego magazynu, a zapłacisz tylko za ciężarówkę: ze stu pól {dowoz-towaru:45/100}.

To wszystko. Trasy nie trzeba nawet ustawiać samemu, bo „Podłącz, co trzeba” w panelu zatrudni tragarzy za ciebie. A za dowieziony węgiel dostajesz zapłatę, byle z rampy ktoś nosił go do cegielni.

## Skąd pociąg wie, co zabrać?

Patrzy, kto czeka na trasie, i bierze to, co jest komuś potrzebne. Najpierw dostają zakłady, którym brakuje surowca, potem magazyny, w których zapas jest za mały, dalej miejscowości, które towar kupią, a na końcu magazyny, w których jest jeszcze miejsce.

Może się też przesiadać. Pociąg zostawi rudę na nabrzeżu, barka przewiezie ją przez zatokę, a drugi pociąg dowiezie do huty. Wystarczy, że między nabrzeżem a torami ktoś towar przeniesie: tragarze albo taśma. Zapłata za całą drogę wpada na końcu.

Kto lubi mieć własne zdanie, ten ustawi w kursie każdy przystanek osobno: co wolno ładować, gdzie niczego nie zostawiać i gdzie czekać na pełne wagony, najwyżej {pelny-sklad} minuty.

## Wagon mieszany czy na jeden towar?

**Mieszany** ma przegrody, a w każdej jedzie jeden towar. [{nazwa:pociagi/towarowy-res}](@baza/pociagi/towarowy-res) ma ich {przegrody:towarowy-res}, więc po drodze przez trzy kopalnie weźmie z każdej po trochu. Dobry na początek i na trasę, na której jest wszystko.

**Na jeden towar** jest zrobiony po swojemu: pierogi jadą w garnku, a ruda w paszczy koparki. Niczego innego nie weźmie, za to ładuje się {szybciej} razy szybciej i mieści więcej. [{nazwa:pociagi/towarowy-halda}](@baza/pociagi/towarowy-halda) bierze {wozi-towaru:towarowy-halda} sztuk węgla, a największy mieszany {wozi-towaru:towarowy-pietrowy} sztuk wszystkiego. Kto stale wozi jedno, niech bierze takie.

W jednym składzie mogą jechać oba. Najpierw pełne robią się wagony na swój towar, a reszta idzie do mieszanych.

## A gdy czegoś tu nie chcę?

Kliknij swój przystanek z rampą i znajdź „Co może tu przyjechać”. Co odklikniesz, tego żaden pojazd tu nie zostawi, tylko powiezie dalej. Zakład i magazyn przy tej rampie też tego pojazdem nie dostaną.

Dotyczy to samego przyjazdu. Kopalnia przy rampie dalej na nią sypie, a pociągi dalej to zabierają, więc przystanek, który ma tylko dawać, ustawisz jednym kliknięciem. A gdy czegoś nie chcesz stąd wysyłać, po prostu nie noś tego na rampę: każda trasa tragarzy i każda taśma ma swoją listę towarów.

A gdy przez to coś stanie, gra napisze, który przystanek kręci nosem.

## Który magazyn wybrać?

Miejsce liczy się osobno dla każdego towaru:

| Magazyn                                                    | Cena                        | Sztuk każdego towaru           | Na co                  |
| ---------------------------------------------------------- | --------------------------- | ------------------------------ | ---------------------- |
| [{nazwa:sklepy/plac-skladowy}](@baza/sklepy/plac-skladowy) | {cena:sklepy/plac-skladowy} | {magazyn-miesci:plac-skladowy} | drewno, deski, cegły   |
| [{nazwa:sklepy/halda}](@baza/sklepy/halda)                 | {cena:sklepy/halda}         | {magazyn-miesci:halda}         | węgiel, ruda, sól      |
| [{nazwa:sklepy/silos}](@baza/sklepy/silos)                 | {cena:sklepy/silos}         | {magazyn-miesci:silos}         | zboże i inne sypkie    |
| [{nazwa:sklepy/zbiorniki-paliw}](@baza/sklepy/zbiorniki-paliw) | {cena:sklepy/zbiorniki-paliw} | {magazyn-miesci:zbiorniki-paliw} | ropa i paliwo |
| [{nazwa:sklepy/hala-magazyn}](@baza/sklepy/hala-magazyn)   | {cena:sklepy/hala-magazyn}  | {magazyn-miesci:hala-magazyn}  | wszystko               |
| [{nazwa:sklepy/centrum-log}](@baza/sklepy/centrum-log)     | {cena:sklepy/centrum-log}   | {magazyn-miesci:centrum-log}   | wszystko, tylko więcej |

W panelu Surowce ustawisz, ile czego przyjmować i ile zostawić na budowy. Bez magazynu masz pod ręką po {sklad} sztuk każdego towaru.

## Po co jest hurtownia?

Dla zakładów, które jeszcze nie mają swojej kopalni. Postaw magazyn przy cegielni albo hucie i poprowadź stamtąd tragarzy lub taśmę, a w panelu Surowce zamówisz do niego węgiel czy rudę. Hurtownia liczy sobie ponad dwa razy tyle, co towar jest wart, i jedzie z daleka. Nie wozi tylko ropy i paliwa, po nie trzeba [wypłynąć w morze](@wiki/paliwo).

Z takiego węgla nic nie zbudujesz i nikt go nie kupi, zakład może go tylko przerobić. Cegły, które z niego wyjdą, są już w pełni twoje.

## Pociąg, ciężarówka czy statek?

- **Pociąg** zarabia najwięcej i nie płaci za paliwo. Jeden wagon, na przykład [{nazwa:pociagi/towarowy-eaos}](@baza/pociagi/towarowy-eaos), bierze {wozi-towaru:towarowy-eaos} sztuk, a można ich mieć kilka.
- **[Ciężarówka](@baza/ciezarowki)** jedzie każdą ulicą, więc nie potrzebuje toru, tylko dwóch ramp po {przystanek-cena:bus-rampa}. Wozi mało i pali za każde pole. Dobra na początek i na ostatni kawałek drogi.
- **[Statek](@wiki/porty)** bierze najwięcej naraz i nigdzie się nie spieszy.

## Czemu moja huta stoi?

Kliknij ją, a powie sama. Brakuje rudy, nikt tu nie pracuje, plac jest pełny albo nikt niczego stąd nie nosi. Poda też, kto ma to najbliżej i ile to pól.

Na placu mieści się {plac} sztuk każdego towaru. Pełny plac zatrzymuje pracę, i słusznie, bo gdzie to sypać.

> Pierwszy ładunek zawieź sam. Podejdź do kopalni, weź węgiel do plecaka albo do bagażnika i wyładuj w magazynie przy cegielni. Będzie wolno, ale po drodze zrozumiesz, po co ludzie wymyślili kolej.
