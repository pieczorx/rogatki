# Drogi: pasy, przekroje, skrzyżowania, ronda i węzły

Wszystko, co wie o pasach ruchu, siedzi w `shared/pasy.ts`. Rysunek, ruch w tle, światła, tramwaje w jezdni i serwer pytają o to samo miejsce, więc auto nigdy nie jedzie obok namalowanej linii.

## Zapis

- `road` to jak dotąd maska połączeń, `surface` numer nawierzchni, a nowa warstwa `pasy` (16 bitów na pole) mówi, czym pole jest w szerszej drodze. **Zero to zwykła droga 1+1**, której kształt wynika z maski, więc stare światy wczytują się bez zmian.
- `czytaj(kod)` i `zapisz(opis)` tłumaczą warstwę na `Zapis`: `prosta` (plaster drogi: przekrój, kierunek, które to pole od lewej), `luk` (kwadrat pól skrętu), `skrzyzowanie` (blok pól, na których przecięły się drogi) i `wezel` (rondo albo węzeł, resztę mówi obiekt `Wezel`).
- `road` jest niezerowe na **każdym** polu szerokiej drogi, także na torowisku pośrodku. Po masce plastra widać tylko kierunek drogi, bez połączeń w poprzek.
- `PRZEKROJE` to lista przekrojów. Numer jest w zapisie świata: nie zmieniaj kolejności, nowe dopisuj na końcu (najwyżej 31).

## Na skos

Zwykła droga 1+1, chodnik i ścieżka rowerowa łączą się w ośmiu kierunkach, tak jak tor. Maska `road` miała na to miejsce od początku, więc zapis się nie zmienił. Drogi z `pasy` (szerokie i jednokierunkowe), ronda i węzły mają nadal cztery strony.

- Droga jest szersza niż róg, przez który przechodzi, więc **ścina po trójkącie z dwóch pól obok** (`obokSkosu`). Oba muszą być wolne: bez drogi, budynku, skały, wody poza mostem, cudzej działki i toru w poprzek. W samej skale skosów nie ma, bo tunel drogowy idzie prosto. Pilnuje tego `bladSkosu` w `shared/skosy.ts`, a z drugiej strony każdy, kto coś stawia: `scina(świat, x, y)` mówi, czy pole ma ścięty róg. Przystanek autobusowy staje na skosie tylko wtedy, gdy mieści się na samym chodniku (`deep: 0`).
- Wynika z tego, że ramiona schodzą się najwyżej pod kątem prostym. Są trzy skrzyżowania ze skosem: T, krzyż skosów i widełki (90°, 135°, 135°), na których przelot ma ta para, która skręca najmniej (`widelki` w `pasy.ts`).
- **Punkt nie zawsze należy do pola, w którym leży.** `drogaPod(świat, px, py)` oddaje pole drogi pod kołami albo butami, razem ze ściętymi rogami, a `poleDrogi` to samo z zapasowym polem spod punktu. Pytaj o nie zamiast o `road(floor(x), floor(y))`. Dla pasów to samo robi `mapa.podKolami(px, py)`. `doSkosu(świat, px, py)` mówi, jak daleko i w którą stronę jest z pola obok do jezdni, która ścina mu róg: tak auto oparte zderzakiem o las wraca na skos. Kto sprawdza ścianę całego pola, a nie punktu, zatrzyma auto na środku drogi, bo las obok skosu wolno mieć.
- Krok na skos ma długość 1,41, a szerokość jezdni się nie zmienia, więc do przesuwania w bok są wektory `UX` i `UY` z `geo.ts`. Za bramę odcinka przechodzi `zaBrama(x, y, kierunek)`, bo na skos wypada ona w samym rogu.
- `trasaNaSkos` szuka najkrótszej trasy z jak najmniejszą liczbą załamań. Do drogi, która już leży, dochodzi pod kątem prostym. Planista (`client/plany/drogi.ts`) bierze ją sam, gdy skos jest wyraźny i nie dłuższy, a gracz wymusza go albo wyłącza klawiszem R (`kladzenie.skos`).
- Kształt skosu liczy `render/models/ukos.ts`: `brzeg(klin, odległość od osi)` daje krawędź jezdni, krawężnika i chodnika, a `glebokosc` mówi, jak daleko od krawędzi leży punkt. Pole bez skosów idzie starą drogą (`mask & SKOSY`), więc nic nie kosztuje.

## Pasy

`world.mapa` (`MapaPasow`, jest na serwerze i u klienta) oddaje gotowe pasy i sama pamięta policzone:

| Pytanie               | Odpowiedź                                                                                          |
| --------------------- | -------------------------------------------------------------------------------------------------- |
| `mapa.ziemia(x, y)`   | `Plyta`, do której należy pole: pole, plaster, łuk albo skrzyżowanie                               |
| `mapa.na(x, y)`       | to samo razem z estakadami nad polem, od dołu                                                      |
| `mapa.dalej(odcinek)` | dokąd wolno z końca odcinka                                                                        |
| `mapa.przed(odcinek)` | płyta, na którą się wjeżdża; skrzyżowanie ma `ramiona` ze znakiem `swiatla`, `glowna` albo `ustap` |
| `mapa.pod(px, py, z)` | pas pod kołami: odcinek, miejsce na nim i odległość w bok                                          |

`Odcinek` to kawałek pasa w kierunku jazdy: `linia` (`naLinii(linia, s, out)` oddaje punkt i kąt), `rodzaj` (`auto`, `bus`, `tramwaj`), `wjazd`, `wyjazd`, `skret` i `stop`, czyli miejsce, w którym staje przód auta. `szyny: true` znaczy, że wzdłuż pasa biegnie tor tramwajowy i auto jedzie po nim razem z tramwajem.

Odcinki łączą się stykami: `do` jednego równa się `od` następnego. Kto dokłada własne pasy, używa `styk(x, y, kierunek, wysokość)`.

Światła liczy `swiatloDla(x, y, kierunek, czas)`, gdzie `x, y` to róg skrzyżowania (`plyta.x, plyta.y`).

## Tramwaj

- Przekroje `2+t+2` i `4+t+4` mają `srodek: 'torowisko'`: środkowe pole jest całe dla tramwaju, a jego oś to środek pola, tak jak każdego toru. Tor kładzie się tam wzdłuż drogi zwykłą czynnością `tor` z warstwą `tram`.
- Na zwykłej ulicy tor leży na osi jezdni, a oba pasy mają wtedy `szyny: true`.
- Tramwaj przecinający szeroką drogę na wprost przecina każdy jej plaster osobno.
- Aleja z torowiskiem może mieć łuk. Tor idzie środkiem zieleńca, a planista (`shared/rail.ts`, `bezToru`) wpuszcza go tylko tam, gdzie `odOsi < 0.5`, czyli z dala od pasów.
- Przed skrzyżowaniem i rondem torowisko kończy się wcześniej (`otwarty` w `render/jezdnie.ts`), żeby auta miały gdzie skręcić.
- Zebrę do wysepki przystankowej maluje jezdnia (`przystanekPrzy`), bo tylko ona wie, ile jest pasów. Model przystanku jej nie ma.

## Układanie

`shared/ukladanie.ts` liczy plan tak samo u klienta (podgląd) i na serwerze (budowa). Plan mówi, co się zmieni, ile kosztuje, co zniknie i na których polach się wykłada (`zle`).

- `planujDroge(świat, ścieżka, nawierzchnia, przekrój, gracz)`: droga dowolnej szerokości, także poszerzanie w miejscu. Ścieżka biegnie kolumną `kolumna(przekrój)`.
- `planujWezel` i `przymierzWezel` (dosuwa do najbliższej drogi): rondo, estakada albo węzeł, razem z dojazdami, które podpinają się same.
- `zerwijDroge` i `zerwijWezel` zabierają zawsze cały plaster, łuk albo węzeł, nigdy jego część.
- Szeroka droga nie wchodzi na mosty z katalogu: mieszczą się tam tylko przekroje, które przepuszcza `naMostach`. Aleja przechodzi nad wodą estakadą.

## Ronda i węzły

Węzeł to obiekt `Wezel` (typ, róg, obrót, długość, przekrój, nawierzchnia, właściciel), a jego kształt liczy `szkicNaMapie(w)` z listy `WEZLY` w `shared/wezly.ts`. Pasy węzła to te same `Odcinek`, tylko z wysokością w `linia`.

`world.spis` (`SpisWezlow`, serwer i klient) odpowiada na pytania o pole:

| Pytanie                              | Odpowiedź                                                                 |
| ------------------------------------ | ------------------------------------------------------------------------- |
| `spis.ziemia(x, y)`                  | węzeł, który zajmuje to pole na ziemi                                     |
| `spis.nad(x, y)`                     | ile jest miejsca do spodu najniższej jezdni; `Infinity`, gdy nic nie wisi |
| `spis.wyspa(x, y)`                   | czy to wyspa ronda, na której można coś postawić                          |
| `spis.krok(...)`, `spis.poziom(...)` | na jakiej wysokości stoi gracz albo auto po tym kroku                     |

- Kto stoi na estakadzie, ma `z` (gracz i auto). Brak `z` znaczy ziemię, więc stare zapisy działają bez zmian.
- Kto stawia coś wysokiego, pyta o `spis.nad`. Pociąg pod drutem potrzebuje `NAD_TOREM`, auto `PRZESWIT`, a statek mierzy maszt w `clearance` (`shared/zegluga.ts`).
- Most i estakada nie stają jedno nad drugim.
- Droga albo chodnik na wiadukcie z menu mostów to też węzeł, `wiadukt-<rodzaj>`. Nie ma go na liście `WEZLY`, bo nie kupuje się go osobno: kształt bierze z wiaduktu pod spodem (`pokladWiaduktu`), a powstaje, gdy ktoś poprowadzi po nim zwykłą drogę 1+1 od końca do końca (`podzielTrase`).
- Barierkę widać na łącznicy i zatrzymuje ona auto gracza: `spis.barierka(...)` mówi `roll` z `jazda.ts`, gdzie auto się o nią opiera i pod jakim kątem ona biegnie. Barierek nie ma na rondach, na skrzyżowaniach pasów (`krzyz`) ani na ziemi przy zwykłej ulicy w mieście, i tak samo rysuje je `render/wezly.ts`. Zmieniasz jedno, zmień drugie.
- Nowy węzeł: dopisz go do `WEZLY`. `tests/wezly.test.ts` sam sprawdzi, że z każdego wjazdu da się dojechać do każdego wyjazdu.

## Pod prąd

`podPrad(mapa, x, y, z, kąt)` z `pasy.ts` mówi, czy auto jedzie pod prąd. Liczy się tylko droga, na której przeciwne pasy są osobno: jednokierunkowa, aleja, rondo i łącznica. Na zwykłej ulicy wolno wyprzedzać. Po kilku sekundach takiej jazdy policja uznaje to za wykroczenie `podprad`.

## Prędkość i ruch z tła

- Ile wolno, mówi `ograniczenie(świat, x, y, nawierzchnia)` z `jazda.ts`. W granicach miejscowości jest to 50 km/h (`W_MIEJSCOWOSCI`) na każdej drodze, także na ekspresowej i na autostradzie. Na węźle jest to 110 na jezdni głównej i estakadzie (`NA_WEZLE`) oraz 60 na łącznicy (`NA_LACZNICY`), o ile sama nawierzchnia nie każe wolniej; które z nich, mówi `spis.lacznica`. Z tej liczby korzystają znak na pulpicie, policja, kurierzy i auta z tła.
- Na liczniku 7 pól na sekundę to 110 km/h. Auta z tła na drodze z przekrojem jadą blisko ograniczenia, ale najwyżej 5 pól na sekundę (`NAJSZYBCIEJ`, 79 km/h), a na zwykłej ulicy wolniej. Im szybciej auto jedzie, tym dalej patrzy (`widzi`).
- Auto gracza stojące na jezdni jest przeszkodą (`#przeszkoda` w `render/traffic.ts`). Omija się je w swoim pasie albo sąsiednim, gdy jest pusty, a gdy nie jest, czeka się za nim. Na skrzyżowaniu, zakręcie i torach nikt nie omija.
- Na wjeździe do miejscowości stoi jedna tablica (`tablice` w `render/signs.ts`): zielona przy drodze, z tyłu przekreślona, a z klombem tylko tam, gdzie granicę przecina tor albo ścieżka z dala od drogi.
- Pasy, które się schodzą albo rozchodzą pod ostrym kątem, długo leżą tuż obok siebie. `razem(a, b)` mówi, jak długo auta na nich by się otarły.
