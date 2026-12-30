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
- Pośrodku nabrzeża jest pas dla aut (`przejscie`). Ludzie czekają po bokach (`wolne` w `render/torowisko.ts`).

## Trasa i ruch

- Trasę liczy `sim/torwodny.ts`: szukanie po polach, na których statek się mieści, potem prostowanie, łuki i odsunięcie na prawą stronę. Praca idzie na raty z budżetem na takt, a wynik jest pamiętany dla rodzaju statku i pary przystani.
- Każda budowla na wodzie zgłasza się sama w `world.zmianyWody`. Liczą się od nowa tylko trasy przez te pola i te, których wcześniej nie było.
- `Rejs` z `shared/rejs.ts` to trasa i chwila startu. Miejsce statku wynika z zegara, tak samo na serwerze i w przeglądarce, więc w sieć idzie wiadomość tylko o ruszeniu i postoju.
- Statek zajmuje wodę przed sobą aż do miejsca, w którym może stanąć i nikomu nie zagrodzi drogi (`sim/ruchwodny.ts`). Dlatego nie ma zakleszczeń. Gdyby jednak ktoś stał na środku, po chwili zabiera go holownik.
- Trasa nie patrzy na lód: prom z kapitanem pływa cały rok, a statek pod ręką gracza zamarza jak dotąd.
- Gdy trasy nie ma, wynik mówi dlaczego i w którym miejscu: za niski most, za płytko, za wąsko albo brak przejścia.

## Auta i ludzie na pokładzie

- Dopóki rampa leży, pokład jest kawałkiem lądu (`Rampy` w `shared/poklady.ts`): auto wjeżdża na niego zwykłym prowadzeniem. Gdy prom odbija, auto dostaje `Auto.prom` (`statek, u, v, a`), a człowiek `na` (`u, v`), czyli miejsce liczone od środka statku. Dlatego nic nie drga i nikt nie wypada.
- Zapis i restart trzymają te same pola. Prom sprzedany, zatopiony albo zabrany lawetą oddaje auta na brzeg (`oddajAuta`).
- Prom nie ruszy, gdy ktoś stoi na rampie. Auto bez kierowcy zostaje na brzegu. Autobus jeździ tylko po ulicach, a pomost nią nie jest, więc na prom nie wjedzie.
- Kto płynie w aucie, widzi prom z góry, a zamiast pedałów ma na pulpicie cel rejsu i 
- Auta mieszkańców to same liczby: `Station.wozy` w kolejce i `Train.wozy` na pokładzie. Karoserie dorysowuje przeglądarka. Jedno miejsce na pokładzie jest zawsze wolne dla gracza.
- Ceny: `cenaWozu` za auto mieszkańca, a za auto gracza `RIDE_FEE × AUTO_ZA` za pole, przy dobiciu. Właściciel promu na swoim nie płaci.

## Towar

Fabryka wystawia towar tam, skąd ktoś go zabierze: na przystań, gdy statek z kursem ma komu go zawieźć ([SUROWCE.md](SUROWCE.md)). Dopóki nikt niczego nie wozi, towar leży na najbliższej stacji kolejowej, a na przystani dopiero wtedy, gdy stacji w zasięgu nie ma (`nearestStation` w `sim/industry.ts`). Nowy pomost nie zabiera więc towaru pociągom.

## Zakup

`kup-statek` ma `shop` albo `station`. Stocznia sprzedaje wszystko, co buduje, a przystań tylko `NA_PRZYSTANI`, z dopłatą za dowóz z `cenaPojazdu`.

## Nowy prom

1. Wpis w `catalog/statki.ts`: `ludzi`, a przy autach też `auta` i `poklad`. `dwustronny` ma dziób z obu końców, a `rufa` cofa się do pomostu.
2. Model w `render/statki/`, z rampami jako osobnymi częściami i wersją z daleka.
3. Angielskie teksty w `i18n/en/promy.ts` i `node scripts/obrazki-bazy.mjs statki` przy działającej grze.

`tests/promy-zarobek.test.ts` pilnuje, żeby prom nie zwracał się szybciej niż najlepszy pociąg w podobnej cenie, a `tests/ruch-wodny.test.ts`, żeby na losowych jeziorach i rzekach nikt nie wpadł na brzeg ani na sąsiada.
