---
adres: paliwo-i-rafineria
tytul: Paliwo w Wykolejce: ropa, rafineria i własna stacja
nazwa: Paliwo i rafineria
opis: Skąd wziąć paliwo na własną stację, ile mieści zbiornik, kto na niej tankuje i ile zapłaci. Od pola ropy na morzu aż po pełny bak.
grupa: handel
kolejnosc: 10
obrazek: /obrazy/wiki/paliwo.webp
zmiana: 2027-01-02
---

Stacja paliw to dziura w ziemi, zegar i kolejka. Dziurę ktoś musi napełnić, bo paliwo nie rośnie pod dystrybutorem. Robi je rafineria z ropy, a ropa leży pod dnem morza i czeka, aż ktoś po nią przypłynie.

## Skąd się bierze paliwo?

1. Znajdź pole ropy. Leży na otwartym morzu, a poznasz je po ciemnej plamie i boi.
2. Postaw na nim [platformę „Kołysanka”](@baza/sklepy/platforma). Kosztuje {cena:sklepy/platforma} i materiały, a daje {robi:platforma} sztuk ropy na minutę. Ma od razu własny pirs, o którym opowiada [budowanie na morzu](@wiki/morze).
3. Na lądzie postaw [rafinerię „Wróblen”](@baza/sklepy/rafineria) za {cena:sklepy/rafineria} i materiały. Z jednej sztuki [ropy](@baza/towary/ropa) robi jedną sztukę [paliwa](@baza/towary/paliwo), do {robi:rafineria} na minutę. Jedna platforma wystarcza więc akurat na jedną rafinerię.
4. Obok rafinerii postaw przystań i puść między nią a platformą statek towarowy z [kapitanem](@wiki/promy).
5. Zatrudnij [tragarzy albo połóż taśmę](@wiki/transport) z przystani do rafinerii. Reszta toczy się sama, w beczkach.

Cały ten łańcuch stoi razem w Budynkach, w zakładce „Morze”. Rafineria potrzebuje ludzi do pracy, więc trzymaj ją blisko miasteczka. Ropy nie kupi od ciebie nikt inny, za to nadwyżkę paliwa weźmie każda miejscowość.

## Jak dowieźć paliwo na stację?

Tak samo jak węgiel do huty. Pociąg, ciężarówka albo statek wiozą je na najbliższą rampę, a stamtąd noszą je tragarze albo wozi taśma. Gdy rafineria stoi tuż obok, tragarze zaniosą paliwo prosto do dystrybutora. Zamówić się go nie da: [hurtownia](@wiki/surowce) nie wozi ropy ani paliwa, a z twojego magazynu zabiorą je tylko twoje pojazdy, tragarze i taśmy.

Stacje mają pierwszeństwo przed miejscowościami. A gdy rafineria robi więcej, niż schodzi, odkładaj zapas do [Zbiorników Bez Dna](@baza/sklepy/zbiorniki-paliw). Mieści się w nich {magazyn-miesci:zbiorniki-paliw} sztuk paliwa i drugie tyle ropy.

## Ile mieści zbiornik?

| Stanowisko                                                       | Cena                           | Poziom                           | Zbiornik                     |
| ---------------------------------------------------------------- | ------------------------------ | -------------------------------- | ---------------------------- |
| [{nazwa:sklepy/dystrybutor-prl}](@baza/sklepy/dystrybutor-prl)   | {cena:sklepy/dystrybutor-prl}  | {poziom:sklepy/dystrybutor-prl}  | {zbiornik:dystrybutor-prl}   |
| [{nazwa:sklepy/stacjapaliw}](@baza/sklepy/stacjapaliw)           | {cena:sklepy/stacjapaliw}      | {poziom:sklepy/stacjapaliw}      | {zbiornik:stacjapaliw}       |
| [{nazwa:sklepy/dystrybutor}](@baza/sklepy/dystrybutor)           | {cena:sklepy/dystrybutor}      | {poziom:sklepy/dystrybutor}      | {zbiornik:dystrybutor}       |
| [{nazwa:sklepy/szybki-slupek}](@baza/sklepy/szybki-slupek)       | {cena:sklepy/szybki-slupek}    | {poziom:sklepy/szybki-slupek}    | {zbiornik:szybki-slupek}     |
| [{nazwa:sklepy/stacja-plywajaca}](@baza/sklepy/stacja-plywajaca) | {cena:sklepy/stacja-plywajaca} | {poziom:sklepy/stacja-plywajaca} | {zbiornik:stacja-plywajaca}  |

Nowa stacja ma na otwarcie tylko {zbiornik-start} sztuk. Maluch bierze do pełna {sztuk-w-baku:maluch}, a tir {sztuk-w-baku:tirowicz}, więc drugi tir zastanie już tylko wiadro do mycia szyb.

Twoje stanowiska, które stoją najwyżej {zbiornik-razem} pól od siebie, mają wspólny zbiornik. Wozisz do jednego, a leje się z każdego. Pięć dystrybutorów w rzędzie to jedna wielka stacja.

## Kto tankuje i ile płaci?

- **Mieszkańcy.** Przyjeżdżają sami, biorą od {klient-od} do {klient-do} sztuk i płacą tobie całą cenę. Sztuka kosztuje {paliwo-sztuka} bez prowizji.
- **Inni gracze.** Na twojej stacji też płacą tobie wszystko, razem z prowizją.
- **Ty.** U siebie tankujesz za darmo, bo za to paliwo już raz zapłacono.

W wiosce na sto osób przez dziesięć minut zatankuje około {tankujacych:100} aut, a w mieście na tysiąc około {tankujacych:1000}. Wszystkie stacje w jednej miejscowości dzielą się tymi samymi kierowcami. W szczerym polu zatrzyma się tylko ten, kto akurat tamtędy jechał.

Gdy nie ma cię w grze, mieszkańcy dalej tankują, tylko rzadziej. Ostatnie {zbiornik-rezerwa} sztuk zawsze zostawiają graczom.

> Nie przesadzaj z prowizją. Przy {prowizja-najwiecej}% mniej więcej co drugi kierowca uzna, że dojedzie na oparach do konkurencji.

## Zbiornik jest pusty. Co teraz?

Poznasz to po tabliczce „Brak paliwa” nad stacją. Na stacji gracza nie naleje się nic, dopóki ktoś nie przywiezie paliwa. Gminny dystrybutor jest łaskawszy: nawet na sucho doleje do {gmina-doleje}% baku, żeby dało się dojechać do następnego. Resztę sposobów na suchy bak zna poradnik o [tankowaniu](@wiki/tankowanie).

Ładowarek i wodoru to nie dotyczy, im niczego wozić nie trzeba. Pociągi, autobusy i statki przy nabrzeżu też jeżdżą i pływają tak jak dotąd.

> Masz stację od dawna? Każde stanowisko, które stało przed zmianą, dostało pełny zbiornik. Zdążysz postawić rafinerię, o ile nie będziesz jej stawiać do świąt.
