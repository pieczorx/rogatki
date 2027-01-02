---
adres: statki
tytul: Statki w Wykolejce: jak kupić, mosty, lód i żagle
nazwa: Statki
opis: Gdzie kupić pierwszy statek, pod którym mostem przejdzie, co robić, gdy zamarznie, i jak przewieźć go lądem. Ceny od tratwy po Titanika.
grupa: auta
kolejnosc: 20
obrazek: /obrazy/wiki/statki.webp
zmiana: 2027-01-02
---

Statek kupuje się w stoczni: podejdź, naciśnij **E**, wybierz model, kolor i imię na burtę. Najtaniej wypływa [{nazwa:statki/tratwa}](@baza/statki/tratwa) za {cena:statki/tratwa}. Żadna wieś nie ma stoczni w prezencie, więc jeśli nikt przed tobą jej nie postawił, zaczynasz od szopy.

## Która stocznia co buduje

| Stocznia                                                   | Cena                        | Poziom                        | Co stamtąd wypływa                                      |
| ---------------------------------------------------------- | --------------------------- | ----------------------------- | ------------------------------------------------------- |
| [{nazwa:sklepy/stocznia-mala}](@baza/sklepy/stocznia-mala) | {cena:sklepy/stocznia-mala} | {poziom:sklepy/stocznia-mala} | {statki-szopa} małych, do {do:sklepy/stocznia-mala}     |
| [{nazwa:sklepy/stocznia}](@baza/sklepy/stocznia)           | {cena:sklepy/stocznia}      | {poziom:sklepy/stocznia}      | {statki-stocznia} średnich, do {do:sklepy/stocznia}     |
| [{nazwa:sklepy/stocznia-duza}](@baza/sklepy/stocznia-duza) | {cena:sklepy/stocznia-duza} | {poziom:sklepy/stocznia-duza} | {statki-suwnica} wielkich, do {do:sklepy/stocznia-duza} |

Stocznia musi stać nad wodą, a statek potrzebuje takiej, w której się zmieści. Im szersza rzeka, tym głębsza: każde pole szerokości to {rzeka-pole} m. Tratwa pływa wszędzie, [{nazwa:statki/barka}](@baza/statki/barka) chce rzeki na {rzeka-od:barka} pola, a kolosy wyłącznie morza, i szopa nad strumykiem powie to przy kasie, a nie po fakcie. Za sterem mapa kreskuje na czerwono wodę, która jest dla ciebie za płytka. Do dużych jednostek trzeba też mieć towary w składzie. Wszystkie statki z cenami są w [bazie](@baza/statki).

Na początek możesz mieć {ile-wolno:statki/1} statków, na trzydziestym poziomie {ile-wolno:statki/30} i tak dalej w górę. Stocznia odkupi każdy za {odkup}% ceny.

## Jak się tym pływa

Podejdź do burty, wejdź klawiszem **E** i steruj jak autem. **X** wysadza na brzeg, spacja trąbi. Na pokład wejdą znajomi, obcy nie. Zostawiony statek sam rzuca kotwicę.

- **Wiosła.** Puszczaj i pociągaj w rytm: łódka płynie wtedy nawet {rytm-wiosel}% szybciej. Kto trzyma klawisz bez przerwy, ten wiosłuje jak na zakładowym spływie.
- **Silnik.** Tankuje się przy każdej stoczni i każdym nabrzeżu, a z kanistra gdziekolwiek. Pusty bak nikogo nie zatopi, tylko każe wyjąć pagaj i pomyśleć nad sobą.
- **Żagle.** Prosto pod wiatr się nie da, najszybciej idzie się bokiem do niego. Załoga ustawia płótno sama. Klawisze **1–5** ustawiają je po twojemu, **0** oddaje je załodze. W wichurze pełny żagiel kładzie łódkę i zwalnia, więc mniej znaczy szybciej.

Mała łódka na morzu w sztorm prawie stoi. Wielki statek tylko wzdycha. Obok [latarni na morzu](@wiki/morze) płyną tak, jakby w ogóle nie wiało.

## Pod którym mostem przejdę?

Kajak, łódka i mała motorówka przejdą pod każdym, tylko [groblę](@baza/mosty/grobla) trzeba minąć przepustem. Większe mają maszty i kominy, a zwykły płaski [most](@wiki/mosty) wisi nisko nad wodą. Wyższy statek potrzebuje jednego z tych:

- [{nazwa:mosty/zwodzony}](@baza/mosty/zwodzony) albo [{nazwa:mosty/taler}](@baza/mosty/taler), bo podnoszą się każdemu, kto zmieści się między filarami,
- wysokiego wiaduktu, na przykład [{nazwa:mosty/golden}](@baza/mosty/golden), i tylko środkiem,
- długiego mostu przez jezioro. Pod [{nazwa:mosty/czanakkale}](@baza/mosty/czanakkale) przejdzie prom morski, byle między wieżami, bo w wieży nie ma dziury.

Gdy ktoś zbuduje most nad stojącym statkiem, statek wypłynie, ale już nie wpłynie z powrotem.

> Zanim kupisz coś z masztem, obejrzyj rzekę do końca. Szkuner za {cena:statki/szkuner} na stawie między dwiema kładkami to bardzo droga altanka.

## Statek zamarzł. Co teraz?

W zimnych krainach zimą rzeki i jeziora ścina lód, a statek stoi w nim do wiosny. Stocznia uprzedzi o tym, zanim zapłacisz. Morze nie zamarza nigdy. Przez lód przejdzie tylko [{nazwa:statki/lodolamacz}](@baza/statki/lodolamacz) za {cena:statki/lodolamacz}. Reszcie zostaje herbata albo laweta.

## Laweta: statek jedzie lądem

W panelu statku jest „Przewóz lądem”. Laweta wozi do stoczni, które już znasz, i do własnych pomostów. Kajak przewieziony o cztery kilometry kosztuje {laweta-kajak}, Titanik {laweta-titanik}. Jazda trwa najwyżej {laweta-najdluzej} minut.

Własną koleją płacisz {tor-cena}% tej kwoty i czekasz {tor-czas}% tego czasu: kajak jedzie za {laweta-kajak-tor}. Wystarczą dwa twoje [przystanki](@wiki/stacje), po jednym najdalej {laweta-stacja} pól od każdego z portów, i tor między nimi. Goście muszą wysiąść, bo na lawecie nie ma barierek.

## Czy statek może zatonąć?

Zwykły nie: o skałę się obije, wytraci prędkość i tyle. Jest jeden wyjątek i wszyscy wiemy który. [{nazwa:statki/titanik}](@baza/statki/titanik) po spotkaniu z górą lodową idzie na dno przy orkiestrze. Nikomu nic się nie staje, a stocznia go wyławia i łata za {naprawa-titanika}.

Statek nie musi tylko ładnie wyglądać. Jak na nim zarobić, mówi poradnik o [portach, turystach i ładunkach](@wiki/porty).
