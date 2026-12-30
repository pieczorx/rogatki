---
adres: stacje
tytul: Przystanki w Rogatkach: jaki wybrać i gdzie postawić
nazwa: Przystanki
opis: Jaki przystanek wybrać dla pociągu, tramwaju i autobusu, gdzie go postawić, na co przebudować i czemu peron świeci pustkami.
grupa: kolej
kolejnosc: 2
obrazek: /obrazy/wiki/stacje.webp
zmiana: 2026-12-30
---

Przystanek to miejsce, w którym ludzie czekają na twój pociąg i wyrabiają sobie o nim zdanie. Postaw go z głową, a będzie więcej ludzi i mniej zdań.

## Gdzie można postawić przystanek?

- **Kolejowy** przy prostym torze, z wolnym miejscem obok na peron. W szczerym polu też można, bo trzy pola toru są w zestawie.
- **Tramwajowy** przy torze w ulicy albo na własnym torowisku. Te najmniejsze stoją na samym chodniku i nikomu nie trzeba burzyć kamienicy.
- **Autobusowy** przy każdej zwykłej ulicy, po obu jej stronach naraz. [Trolejbus](@wiki/autobusy) używa tych samych.

Nie na łuku, nie na skrzyżowaniu, nie na przejeździe i nie bliżej niż {przystanki-odstep} pola od następnego. Większy przystanek zajmuje więcej pól i na ziemi od razu widać które. Gdy coś przeszkadza, gra pokazuje palcem co.

Tor biegnący na skos to żaden kłopot: każdy dworzec kolejowy i tramwajowy stanie przy nim tak samo jak przy prostym. Klawisz **R** obraca przystanek w polu co ósmą część obrotu, a przy leżącym torze przerzuca peron na drugą stronę.

Przystanek wozi ludzi ze swojej okolicy, a nie z całego miasta. Przy stawianiu widać na ziemi koło, a każdy dom, który z niego skorzysta, ma zieloną obwódkę. Jedno zdanie mówi, ilu ludzi wsiądzie, dokąd pojadą i ile zapłacą. Gdy koło jest czerwone, nikt nie przyjdzie.

## Który przystanek wybrać?

Rodzajów jest {przystanek-rodzajow:rail} kolejowych, {przystanek-rodzajow:tram} tramwajowych i {przystanek-rodzajow:bus} autobusowych. Nie idą od najgorszego do najlepszego, tylko każdy umie co innego:

| Chcesz                         | Weź                                                                           | Cena                              |
| ------------------------------ | ----------------------------------------------------------------------------- | --------------------------------- |
| zacząć jak najtaniej           | zwykły przystanek                                                             | {przystanek-cena:rail-1}          |
| dachu na zimę i deszcz         | [{nazwa:przystanki/rail-wiata}](@baza/przystanki/rail-wiata)                  | {cena:przystanki/rail-wiata}      |
| zmieścić pięć wagonów          | [{nazwa:przystanki/rail-dlugi}](@baza/przystanki/rail-dlugi)                  | {cena:przystanki/rail-dlugi}      |
| tańszego maszynisty            | [{nazwa:przystanki/rail-stacyjka}](@baza/przystanki/rail-stacyjka)            | {cena:przystanki/rail-stacyjka}   |
| dwóch torów przy jednym peronie | [{nazwa:przystanki/rail-wyspa}](@baza/przystanki/rail-wyspa)                 | {cena:przystanki/rail-wyspa}      |
| szybkiego wsiadania na ulicy   | [{nazwa:przystanki/tram-wieden}](@baza/przystanki/tram-wieden)                | {cena:przystanki/tram-wieden}     |
| przesiadek                     | [{nazwa:przystanki/tram-wezel}](@baza/przystanki/tram-wezel)                  | {cena:przystanki/tram-wezel}      |
| ulicy bez korka za autobusem   | [{nazwa:przystanki/bus-zatoka}](@baza/przystanki/bus-zatoka)                  | {cena:przystanki/bus-zatoka}      |
| turystów i truskawek           | [{nazwa:przystanki/bus-truskawka}](@baza/przystanki/bus-truskawka)            | {cena:przystanki/bus-truskawka}   |

Cały katalog jest w [bazie przystanków](@baza/przystanki), a w grze pod przyciskiem „Inny rodzaj”.

Trzy liczby ma każdy. **Miejsca** to osoby, które się zmieszczą, po tyle samo z każdej strony torów. Kto się nie mieści, wraca do domu, więc pełny peron to uciekające pieniądze. **Zasięg** mówi, z ilu pól przyjdą ludzie. **Peron** mówi, jak długi skład stanie przy nim cały, a im więcej drzwi przy peronie, tym krótszy postój.

## Przebudowa

W panelu przystanku jest lista tego, na co da się go zamienić, z ceną i z tym, co się zyska i straci. Płaci się różnicę, ale najmniej ćwierć ceny nowego. Ludzie, kursy i nazwa zostają. Jeśli nowy się nie mieści, gra napisze, co stoi na drodze, a przycisk „Pokaż, co przeszkadza” przesunie tam kamerę.

## Peron z dwoma torami

[{nazwa:przystanki/rail-wyspa}](@baza/przystanki/rail-wyspa) leży między torami, a [{nazwa:przystanki/rail-kladka}](@baza/przystanki/rail-kladka) nad nimi. Drugiego toru nie trzeba mieć: położy się razem z przystankiem i za peronem wróci do linii, z rozjazdem na każdym końcu. Jest w cenie, którą widać przed kliknięciem, a na zelektryfikowanej linii od razu dostaje drut. Tak samo działa to przy przebudowie.

Linia za peronem potrzebuje jeszcze trzech albo czterech pól toru, bo drugi musi mieć w co się wpiąć. Na końcówce, gdzie tor się urywa, wystarczy rozjazd z jednej strony. A gdy na trasie stoi komuś stodoła, gra pokaże którą.

## Dwie strony, dwie kolejki

Przy dwóch torach i na zwykłej ulicy ludzie stoją po tej stronie, z której odjedzie ich pojazd. Kto jedzie na zachód, nie czeka na peronie na wschód. Panel pokazuje obie kolejki osobno, a w świecie wiszą nad nimi dwa liczniki. Gdy zapełnia się tylko jedna strona, brakuje kursu w tamtym kierunku.

## Czemu peron jest pusty?

- **Nie ma dokąd jechać.** Ludzie przychodzą tylko wtedy, gdy tor prowadzi do innego przystanku, przy którym też coś jest.
- **Drugi przystanek jest za blisko.** Kilkanaście pól każdy przejdzie pieszo, a za kurs na sąsiednią ulicę płaci się grosze. Pełny bilet zaczyna się od {pelny-bilet} pól. Po samym mieście ludzi wozi [tramwaj](@wiki/tramwaje).
- **Nikt tu nie mieszka.** Liczą się domy i miejsca pracy w kole, a nie nazwa na tablicy.
- **Wieś jest mała.** Czterdziestu mieszkańców to w porywach kilkunastu podróżnych na minutę. Więcej mieszkań, więcej pasażerów.
- **Obok stoi drugi przystanek.** Każdy idzie na bliższy, więc dwa obok siebie dzielą się tymi samymi ludźmi.
- **Jest zima.** Najchętniej jeździ się wiosną, najmniej chętnie w mróz. Trudno mieć pretensje.

Pomaga dobry cel podróży. Kurort, targ albo pomnik na końcu linii potrafi wyciągnąć z domów nawet trzy razy więcej osób.

## Co jeszcze robi przystanek

- Do {kasa-pol} pól od niego kupisz pociągi i wagony, zajrzysz do warsztatu i weźmiesz [zlecenie](@wiki/jak-zarobic) z tablicy.
- Domy w promieniu {okolica-pol} pól płacą o {okolica-przystanek}% wyższy czynsz, bo każdy lubi mieszkać przy kolei i narzekać na hałas.
- Kopalnie i fabryki stojące kilka pól dalej ładują tu towar. Drewno, węgiel i zboże kupi każda sąsiednia wieś, dopóki nie ma dość. Fabryka przy tej samej linii ma pierwszeństwo i dość nie ma prawie nigdy.
- Gdy na twoim przystanku staje cudzy pociąg, dostajesz {cudzy-pociag}% jego biletów.
- Na peronie nikogo nie da się przejechać. To jedyne miejsce na świecie z taką gwarancją.

> Nadaj mu nazwę zaraz po postawieniu, bo wtedy pierwsza własna jest za darmo. Kliknij przystanek, a potem ołówek. Później zmiana kosztuje od {nazwa-przystanku:1}, a na największym dworcu od {nazwa-przystanku:5}, i tym więcej, im więcej ludzi zdążyło się do starej przyzwyczaić.

Jedna osoba może mieć 80 przystanków. Po zburzeniu wraca {odkup}% pieniędzy, razem z tym, co poszło na przebudowę. Gdy stoją już dwa, pora na [maszynistę](@wiki/maszynisci) albo dłuższy [pociąg](@wiki/pociagi-i-wagony).
