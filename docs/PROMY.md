# Promy: przystanie, rejsy, kapitanowie i auta na pokładzie

Prom to zwykły `Statek` z kursem. Umowy wspólne dla wszystkich linii są w [LINIE.md](LINIE.md), a pływanie pod ręką gracza w [ZYCIE.md](ZYCIE.md#woda-i-statki).

## Co jest czym

- Linia promu to `Train` z `layer: 'woda'`, trzymany w `Statek.kurs`, a **nie** w `world.trains`. Dzięki temu pasażerowie, bilety, kurs, lista i powody postoju są te same co dla pociągu, a tory, semafory i laweta nic o nim nie wiedzą.
- `world.promy` to statki, które mają kurs. `world.pojazd(id)` i `world.pojazdy()` obejmują pociągi i promy, więc wspólny kod pyta tam.
- `vehicle('statek:prom')` oddaje opis statku jako pojazdu (`jakoPojazd`). Kapitan prowadzi tylko te, dla których `liniowy(typ)` jest prawdą: pasażerskie, promy i towarowe z ładownią od 40 sztuk.
- Na zdjęciu świata w kliencie kurs jest w `StatekInfo.kurs`. W `world.trains` go nie ma.

## Przystań

- To `Station` z warstwą `woda`. `x, y` jest polem wody pod pomostem, `side` patrzy na ląd, a `ustaw` samo dosuwa ją do brzegu, gdy ktoś wskaże pole obok.
- `StopType.auta` to liczba miejsc w kolejce do rampy. Bez tego pola auta tam nie wjadą. `dojazdDo(s)` mówi, na którym polu ma się kończyć droga.
- Dwie przystanie naprzeciw siebie, po dwóch stronach wody, mogą stać bliżej niż zwykłe `STATION_SPACING` (`PRZEPRAWA` w `shared/przystanki.ts`). Na rzece przed pomostem wystarczy też o pole mniej wody niż na jeziorze.
- `shared/postoj.ts` mówi, gdzie statek stanie przy przystani i czemu nie stanie. Z tego samego podgląd budowy podaje największy statek, który tu podpłynie.
- `woda-pirs` (`morski: true`) to przystań bez brzegu: stoi na pełnym morzu i przystaje do budynku na palach. Przychodzi i znika razem z nim (`needPirs` w `do/przystanki.ts`). Poza tym jest zwykłą przystanią: kurs, kapitan, rampa i limit działają jak wszędzie. Zasady są w [PALIWO.md](PALIWO.md#pirs).
- Pośrodku nabrzeża jest pas dla aut (`przejscie`). Ludzie czekają po bokach (`wolne` w `render/torowisko.ts`).

## Trasa i ruch

- Trasę liczy `sim/torwodny.ts`: szukanie po polach, na których statek się mieści, potem prostowanie, łuki i odsunięcie na prawą stronę. Praca idzie na raty z budżetem na takt, a wynik jest pamiętany dla rodzaju statku i pary przystani.
- Każda budowla na wodzie zgłasza się sama w `world.zmianyWody`. Liczą się od nowa tylko trasy przez te pola i te, których wcześniej nie było.
- `Rejs` z `shared/rejs.ts` to trasa i chwila startu. Miejsce statku wynika z zegara, tak samo na serwerze i w przeglądarce, więc w sieć idzie wiadomość tylko o ruszeniu i postoju.
- Statek zajmuje wodę przed sobą aż do miejsca, w którym może stanąć i nikomu nie zagrodzi drogi (`sim/ruchwodny.ts`). Dlatego nie ma zakleszczeń. Gdyby jednak ktoś stał na środku, po chwili zabiera go holownik.
- Statki mijają się prawą burtą. Kto czeka na miejsce przy pomoście albo na kogoś z naprzeciwka, schodzi z toru na bok, w miejsce, przez które nie idzie żadna trasa, i mówi w panelu, na kogo czeka (`Kurs.czekaNa`). `tests/promy-mijanie.test.ts` puszcza na jedną linię dwa, trzy i pięć promów.
- Między przystaniami naprzeciw siebie prom dwustronny płynie prosto, a reszta zatacza łuk litery U. Gdy kratka jest na to za gruba, `wPoprzek` wytycza go od razu.
- Burtą do pomostu stoi się tak, że można odbić w dwie strony. Kapitan woli tę od strony celu, a gdy jest tam ślepy kąt (brzeg albo niski most), sprawdza pozostałe (`pozostale`). To samo dotyczy strony, z której dobija.
- Trasa nie patrzy na lód: prom z kapitanem pływa cały rok, a statek pod ręką gracza zamarza jak dotąd.
- Gdy trasy nie ma, wynik mówi dlaczego i w którym miejscu: za niski most, za wąskie przejście, za płytko albo brak drogi. Przy moście podaje jego nazwę i obie liczby (`shared/przejscie.ts`).
- „Odpływaj!” (`odplywaj`, `sim/odplyw.ts`) skraca jeden postój: kapitan nie czeka na resztę kolejki, ale rampa zdąży opaść, a drogę i wolną wodę sprawdza jak zawsze. Poprosić może armator i każdy, kto jest na pokładzie, a obcy najwyżej raz na 75 s na statek. Niczego nie da się tym zatrzymać.

## Mosty a statki

- `shared/przejscie.ts` mówi, ile wysokości i szerokości zostawia most i co się pod nim zmieści. Z tego samego liczą powód braku trasy, karta statku i karta mostu, więc nigdy sobie nie przeczą.
- Karta statku (`PodMostami.vue`) pyta serwer o mosty gracza z całego świata (`moje-mosty`) i mówi, pod iloma się zmieści. Karta mostu (`PrzeswitMostu.vue`) mówi, które z jego statków nie przepłyną.
- Zwodzony (`sim/zwodzone.ts`) nie czeka na nikogo bez końca. Po dzwonku jadący ma jeszcze 2,5 s, autobus 7 s, a potem mostowy odstawia pojazd na brzeg. Gdy na brzegu nie ma miejsca, auto i autobus lądują w garażu, za darmo.
- Kto zostanie na przęśle pieszo, ten łapie się krawędzi i wisi, dopóki most nie opadnie (`sim/zwisanie.ts`, `Player.wisi`). Dla serwera stoi cały czas na pomoście, więc nie ma jak spaść. Komu zabraknie krawędzi, ten trafia na brzeg. Obraz robią `render/chars/wisi.ts` i `cechy/klapa.ts`.

## Głębokość

- `shared/glebokosc.ts` liczy głębokość z samych rodzajów pól, więc teren się nie zmienia, a serwer i przeglądarka mają te same liczby. Rzeka ma 0,5 m na każde pole szerokości, najwyżej 6 m. Jezioro zaczyna się od 4 m, morze od 10 m.
- Szerokość to najszersze miejsce w okolicy dwóch pól. Bez tego jeden głaz robiłby próg w środku nurtu.
- `StatekType.zanurzenie` (w metrach) decyduje, dokąd statek wpłynie: `nieSzoruje` dla pola, `rzekaDla` dla najwęższej rzeki, `gdziePlywa` dla zdania w panelu. Pyta o to `reefAt`, więc trasy, ster i laweta mają jedną zasadę.
- `rzekaDla` patrzy też na szerokość: kadłub potrzebuje półtora swojej, bo brzegi są zaokrąglone, a rzeka się wije. Tak wyszło z pomiaru na prawdziwych rzekach.
- Statek, który stał na za płytkiej wodzie jeszcze przed tą zasadą, może z niej wypłynąć. Nie może tylko wjechać głębiej na mieliznę.
- `client/ui/plycizny.ts` rysuje na mapie wodę za płytką dla statku i mosty, pod którymi się nie zmieści. Mapa kursu pokazuje je zawsze, a duża mapa i mapka tylko za sterem.

## Poduszkowiec

- `StatekType.poduszka` pozwala sternikowi wyjechać na lód i na goły, płaski brzeg, najdalej `PLAZA` = 3 pola od wody. Las, skała, droga, tor i budynek zatrzymują go jak każdy statek. Na plaży jedzie mniej niż połową prędkości.
- Kapitan z kursem, cumowanie i trasy trzymają się wody: pytają `reefAt` bez czasu, a na brzeg wpuszcza tylko pytanie z czasem, czyli ruch pod ręką gracza.
- Poduszkowiec zostawiony na plaży nikomu nie zajmuje ziemi. Gdy ktoś coś tam zbuduje, po kilku sekundach `naWode` spycha go na najbliższą wodę.
- Nie ma jeszcze jazdy w głąb lądu ani zderzeń z pieszymi: kto stoi na plaży, przez tego poduszkowiec przejeżdża.

## Pasażerowie na obrazie

- Najpierw zajęte są `statekSeats` z modelu, potem wolny pokład. `render/statki/tlum.ts` sam znajduje go w bryle statku: płaska podłoga na wysokości, na której model już kogoś stawia, z miejscem nad głową i poza pasem dla aut.
- Widać do 60 osób na statku, proporcjonalnie do zapełnienia, a razem najwyżej 300 (na słabym sprzęcie 30 i 90). Od 12 pól jest ich coraz mniej, od 40 nie ma nikogo. To kopie ośmiu figurek, więc cały tłum to osiem rysowań.
- Podgląd: `/studio/statki.html?id=prom,fiord&tlum=60&ludzie=1`.

## Zajęcia w rejsie

- `shared/zajecia.ts` ma reguły, `server/do/zajecia.ts` czynności `nakarm-mewe` i `bar`, a `client/cechy/zajecia.ts` podpowiedzi, mewy i okruchy. `wRejsie(g, p)` mówi, czy pasażer ma teraz wolne ręce, a `dobity(g, s)`, czy rejs się skończył.
- Mewa nurkuje według zegara serwera i numeru statku, więc wszyscy widzą to samo, a rzut to jedna liczba: chwila naciśnięcia. Okno zwęża się z serią, a stado i eskorta liczą się dla całej załogi.
- Wędka z burty to ta sama czynność `zarzuc`. `Cast.statek` mówi, że `x, y` to miejsce na pokładzie, a spławik (`zaBurta`) płynie ze statkiem.
- Po dobiciu serwer sam zwija wędki, a przeglądarka zamyka karmienie i bar. Żadne zajęcie nie trzyma na pokładzie.

## Auta i ludzie na pokładzie

- Dopóki rampa leży, pokład jest kawałkiem lądu (`Rampy` w `shared/poklady.ts`): auto wjeżdża na niego zwykłym prowadzeniem. Gdy prom odbija, auto dostaje `Auto.prom` (`statek, u, v, a`), a człowiek `na` (`u, v`), czyli miejsce liczone od środka statku. Dlatego nic nie drga i nikt nie wypada.
- Zapis i restart trzymają te same pola. Prom sprzedany, zatopiony albo zabrany lawetą oddaje auta na brzeg (`oddajAuta`).
- Prom nie ruszy, gdy ktoś stoi na rampie. Auto bez kierowcy zostaje na brzegu. Autobus jeździ tylko po ulicach, a pomost nią nie jest, więc na prom nie wjedzie.
- Kto płynie w aucie, widzi prom z góry, a zamiast pedałów ma na pulpicie cel rejsu i 
- Auta mieszkańców to same liczby: `Station.wozy` w kolejce i `Train.wozy` na pokładzie. Karoserie dorysowuje przeglądarka. Jedno miejsce na pokładzie jest zawsze wolne dla gracza.
- Ceny: `cenaWozu` za auto mieszkańca, a za auto gracza `RIDE_FEE × AUTO_ZA` za pole, przy dobiciu. Właściciel promu na swoim nie płaci.

## Towar

Fabryka wystawia towar tam, skąd ktoś go zabierze: na przystań, gdy statek z kursem ma komu go zawieźć ([SUROWCE.md](SUROWCE.md)). Na przystań trzeba go zanieść: robią to tragarze albo taśma ([TRANSPORT.md](TRANSPORT.md)). Nowy pomost niczego więc nie zabiera pociągom, dopóki ktoś nie poprowadzi do niego trasy.

## Zakup

`kup-statek` ma `shop` albo `station`. Stocznia sprzedaje wszystko, co buduje, a przystań tylko `NA_PRZYSTANI`, z dopłatą za dowóz z `cenaPojazdu`.

## Nowy prom

1. Wpis w `catalog/statki.ts`: `ludzi`, a przy autach też `auta` i `poklad`. `dwustronny` ma dziób z obu końców, a `rufa` cofa się do pomostu. Wysokość nad wodą idzie do `AIR` w `shared/zegluga.ts`.
2. Model w `render/statki/`, z rampami jako osobnymi częściami i wersją z daleka.
3. Angielskie teksty w `i18n/en/promy.ts` i `node scripts/obrazki-bazy.mjs statki` przy działającej grze.

`tests/promy-zarobek.test.ts` pilnuje, żeby prom nie zwracał się szybciej niż najlepszy pociąg w podobnej cenie, a `tests/ruch-wodny.test.ts`, żeby na losowych jeziorach i rzekach nikt nie wpadł na brzeg ani na sąsiada.
