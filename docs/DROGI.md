# Drogi: pasy, przekroje, skrzyżowania, ronda i węzły

Wszystko, co wie o pasach ruchu, siedzi w `shared/pasy.ts`. Rysunek, ruch w tle, światła, tramwaje w jezdni i serwer pytają o to samo miejsce, więc auto nigdy nie jedzie obok namalowanej linii.

## Zapis

- `road` to jak dotąd maska połączeń, `surface` numer nawierzchni, a nowa warstwa `pasy` (16 bitów na pole) mówi, czym pole jest w szerszej drodze. **Zero to zwykła droga 1+1**, której kształt wynika z maski, więc stare światy wczytują się bez zmian.
- `czytaj(kod)` i `zapisz(opis)` tłumaczą warstwę na `Zapis`: `prosta` (plaster drogi: przekrój, kierunek, które to pole od lewej), `luk` (kwadrat pól skrętu), `skos` (szeroka droga na skos: przekrój, kierunek 1 albo 3, który to rząd od lewej), `zalom` (prostokąt pól, na których szeroka droga przechodzi z prostej w skos), `skrzyzowanie` (blok pól, na których przecięły się drogi) i `wezel` (rondo albo węzeł, resztę mówi obiekt `Wezel`).
- `road` jest niezerowe na **każdym** polu szerokiej drogi, także na torowisku pośrodku. Po masce plastra widać tylko kierunek drogi, bez połączeń w poprzek.
- `PRZEKROJE` to lista przekrojów. Numer jest w zapisie świata: nie zmieniaj kolejności, nowe dopisuj na końcu (najwyżej 31).

## Na skos

Zwykła droga 1+1, każdy przekrój na jedno pole, chodnik i ścieżka rowerowa łączą się w ośmiu kierunkach, tak jak tor. Maska `road` miała na to miejsce od początku, więc zapis się nie zmienił. Drogi szersze niż jedno pole chodzą na skos według [osobnych zasad](#szeroka-droga-na-skos), a ronda i węzły mają nadal cztery strony.

- Droga jest szersza niż róg, przez który przechodzi, więc **ścina po trójkącie z dwóch pól obok** (`obokSkosu`). Oba muszą być wolne: bez drogi, budynku, skały, wody poza mostem, cudzej działki i toru w poprzek. W samej skale skosów nie ma, bo tunel drogowy idzie prosto. Pilnuje tego `bladSkosu` w `shared/skosy.ts`, a z drugiej strony każdy, kto coś stawia: `scina(świat, x, y)` mówi, czy pole ma ścięty róg. Przystanek autobusowy staje na skosie tylko wtedy, gdy mieści się na samym chodniku (`deep: 0`).
- Wynika z tego, że ramiona schodzą się najwyżej pod kątem prostym. Są trzy skrzyżowania ze skosem: T, krzyż skosów i widełki (90°, 135°, 135°), na których przelot ma ta para, która skręca najmniej (`widelki` w `pasy.ts`).
- **Punkt nie zawsze należy do pola, w którym leży.** `drogaPod(świat, px, py)` oddaje pole drogi pod kołami albo butami, razem ze ściętymi rogami, a `poleDrogi` to samo z zapasowym polem spod punktu. Pytaj o nie zamiast o `road(floor(x), floor(y))`. Dla pasów to samo robi `mapa.podKolami(px, py)`. `doSkosu(świat, px, py)` mówi, jak daleko i w którą stronę jest z pola obok do jezdni, która ścina mu róg: tak auto oparte zderzakiem o las wraca na skos. Kto sprawdza ścianę całego pola, a nie punktu, zatrzyma auto na środku drogi, bo las obok skosu wolno mieć.
- Krok na skos ma długość 1,41, a szerokość jezdni się nie zmienia, więc do przesuwania w bok są wektory `UX` i `UY` z `geo.ts`. Za bramę odcinka przechodzi `zaBrama(x, y, kierunek)`, bo na skos wypada ona w samym rogu.
- `trasaNaSkos` szuka najkrótszej trasy z jak najmniejszą liczbą załamań. Do drogi, która już leży, dochodzi pod kątem prostym. Planista (`client/plany/drogi.ts`) bierze ją sam, gdy skos jest wyraźny i nie dłuższy, a gracz wymusza go albo wyłącza klawiszem R (`kladzenie.skos`).
- Kształt skosu liczy `render/models/ukos.ts`: `brzeg(klin, odległość od osi)` daje krawędź jezdni, krawężnika i chodnika, a `glebokosc` mówi, jak daleko od krawędzi leży punkt. Pole bez skosów idzie starą drogą (`mask & SKOSY`), więc nic nie kosztuje.

## Budynki frontem do skosu

Budynek na jedno pole ma osiem ustawień: 0–3 jak dotąd, a 4–7 (`SKOSNE` w `shared/naSkosie.ts`) patrzą frontem na drogę na skos. Stare zapisy się nie zmieniają, bo takich numerów w nich nie ma.

- Stoi na polu **za** ściętym rogiem i jest dosunięty do drogi (`srodekNaSkosie`), więc front ma od jezdni tyle samo co przy zwykłej ulicy. Przodem wchodzi przez to na dwa ścięte pola obok (`przodyNa`), a dwa domy z jednej ulicy dzielą taki klin na pół.
- Te pola zostają wolne dla pieszych, ale nic tam już nie stanie. Pilnuje tego `przodDomu(x, y)`, o które pyta każdy, kto coś stawia: droga, tor, taśma, przystanek i drugi dom.
- Czy w danym **punkcie** jest ściana, mówi `world.przody.sciana(px, py)`. Korzystają z tego chodzenie, jazda i trawa.
- Większe budynki na skos nie stają, bo wystawałyby na cudze pola. W podglądzie widać wtedy na pomarańczowo ścięte rogi, które im przeszkadzają (`Draft.rogi`).

## Szeroka droga na skos

Cała geometria siedzi w `shared/ukos.ts`, a zapis, pasy, układanie, burzenie i rysunek tylko z niej korzystają.

```
oś drogi idzie przez środki i rogi pól, a pola leżą rzędami co 0,71:

  . . 2 1        0  rząd osi, `kol === rzedy(wide)`
  . 2 1 0        1  rzędy nieparzyste leżą po połowie w dwóch plastrach
  2 1 0 1        2  skrajny rząd; dalej jest już tylko ścięty róg
  1 0 1 2
```

- Szerokość w polach mówi, ile jest rzędów po każdej stronie osi (`rzedy`), i tyle ich zostaje na całym skosie. Plaster ma długość `PLASTER` (1,41), a chodnik sięga do `skrajSkosu`, czyli nie głębiej w róg sąsiada niż przy wąskiej drodze.
- Załamanie o 45 stopni to `Ksztalt`: prostokąt najwyżej 6 na 6 pól z punktem na każdą odległość od osi (`punktZalomu`). Obraca się i odbija, więc jest policzone raz. Ze skosu w skos się nie skręca, między nimi musi być kawałek prostej.
- Ile miejsca zostawić przed zakrętem i za nim, mówi `odstepy(przekrój)`. Z tej samej liczby korzysta odmowa, która podaje ją graczowi, i `trasaSzeroka` z `shared/ukos-trasa.ts`, która szuka drogi między dwoma końcami.
- Do skosu i do załamania **nic nie dochodzi z boku**, a szerokość zmienia się na całym skosie naraz. Przez cudzą drogę szeroka przechodzi na wprost, więc planista prostuje ją przed skrzyżowaniem.
- Tor przetnie skos tylko wtedy, gdy sam biegnie prosto. Tramwaj w alei jedzie po skosie rzędami 0 albo ±1 (`osieTorow(przekrój, true)`).
- Numer pasa i toru liczy się od lewej, patrząc w kierunku zapisu, a skos ma zawsze kierunek 1 albo 3. Kto porównuje sąsiednie pola, pyta o `torOdLewej(świat, x, y, kierunek jazdy)`.
- Pas ścina po drodze rogi pól, więc kto szuka kogoś na jezdni po numerach pól, ten po skosie bierze szerszą listę (`przy` w `sim/autobusy.ts`). Trasa auta bez kierowcy idzie w załamaniu także przez pola z samym chodnikiem, a na pas sprowadzają ją `kursTrasy` i `pasTrasy` z `sim/auta.ts`.
- Burzy się plastrami. Pola, które zostają po zburzonym załamaniu, stają się początkiem skosu, więc zawsze da się je domknąć tą samą drogą.

## Styki

Wszędzie, gdzie coś się łączy, jest przejście. `render/styki.ts` mówi, co leży za krawędzią pola i kto się do kogo dopasowuje (`sztywny`: prosta do skrzyżowania, wszystko do mostu), a `render/models/styk.ts` rysuje swoją połowę: krawędź schodzi krzywą, nawierzchnie wchodzą jedna w drugą, a chodnik obniża się do jezdni. Oba pola liczą to osobno z tych samych danych, więc zawsze spotykają się w tym samym miejscu. Szerokie drogi robią to samo w `render/jezdnie.ts` (`zlaczPlaster`), razem z wysepką i pasami, które zanikają.

Tablicę wszystkich par układa `node scripts/styki.ts`: drogi, odnogi, chodniki, przejścia, przekroje, wloty, skosy, ukosy, aleje, przejazdy i mosty, każda we wsi i w mieście. Zmieniasz styk, obejrzyj ją przed i po.

## Koniec autostrady i bariery

- Na tylu polach szeroka droga dopasowuje się do węższej, ile mówi `zwezenieNa(przekrój)`: trzy, a przy barierze pośrodku sześć. Rysunek i pasy biorą tę samą liczbę.
- Dokąd prowadzi autostrada albo ekspresówka, mówi `koniecSzybkiej` z `shared/bariery.ts`. Z tego wynikają tablice początku i końca, odcień asfaltu i poduszka na czole betonowej bariery.
- Przy jezdni stoją bariery z blachy, a pośrodku betonowa. Blaszana ma przerwę przy przystanku, dojściu, wjeździe i froncie budynku: mówi o tym `przerwaWBarierze`. Kto zatrzymuje na niej auta, niech pyta o to samo, bo inaczej auto stanie na czymś, czego nie widać.

## Port i koniec drogi

`jestDokad(świat, pola, kierunek)` z `shared/konce.ts` mówi, czy za końcem drogi jest coś, do czego się jedzie: budynek, przystanek, plac albo port. Jeśli nie, na szerokiej drodze i nad wodą staje zapora „KONIEC”, a podgląd mówi o niej z wyprzedzeniem (`client/plany/konce.ts`). Do nabrzeża asfalt wchodzi krzywą tak jak w inną drogę (`naPlac`, `naNabrzeze`), a na prom wjeżdża się tylko środkiem przystani z rampą (`nabrzezeZa`).

## Przez wodę i przez górę

- **Woda, zwykła droga**: `planujZMostami` z `shared/przeprawa.ts` układa drogę razem z mostami, których jej brakuje. Klient wysyła mosty i drogę jako kolejne czynności, więc serwer sprawdza je tak samo jak zawsze. Most gracz zmienia obok ceny.
- **Woda, szeroka droga**: `estakadaNaTrasie` dzieli trasę na drogę, estakadę i drogę. Po trzy pola na każdym brzegu (`LAD`) muszą być proste.
- **Góra**: w skale szeroka droga biegnie tylko prosto. `szerokaRura(świat, x, y)` z `shared/tunele.ts` mówi, czy pole leży w szerokim tunelu. Pod dachem jest **cały plaster**, gdy choć jedno jego pole leży w skale, i do tego szczelina na jedno albo dwa pola między skałami. Część tych pól to łąka, więc kto pyta tylko o `isRock`, pomyli się przy wylocie.
- Wnętrze, portal i galerię tam, gdzie góra jest niska, rysuje `render/tunelSzeroki.ts`. Zwykła rura na jeden tor albo jedną jezdnię została w `render/tunnel.ts`.

## Przejazdy przez szeroką drogę

Tor przecina szeroką drogę na kilku polach naraz, ale dla gracza to jeden przejazd (`shared/przejazdy.ts`, `polaPrzejazdu`): jedna kategoria, jedna przebudowa i jedne rogatki przy krawędziach jezdni. Kategorii W na niej nie ma, bo drogę przenosi nad torem osobny wiadukt albo estakada. Skrzyżowanie i zakręt szerokiej drogi toru nie wpuszczą.

Kolej ma przejazd od razu, a tramwaj dopiero wtedy, gdy ktoś postawi mu rogatki (`ulepsz-przejazd` na polu, na którym `coPrzecina` mówi `tram`). Tory tramwaju idące obok siebie to jeden przejazd, więc szlabany stoją tylko z zewnątrz. Kto jest już między torami, ten zjeżdża, a nie staje (`zaPierwszymTorem`). Przed tramwajem nikt nie utyka, za to im wyższa kategoria, tym szybciej tramwaj przejeżdża (`TEMPO_ROGATEK`).

## Szeroka droga na wzgórzu

Grunt pod drogą (`poziom` w `render/jezdnie.ts`) załamuje się na środkach pól. Wszystko, co leży płasko na jezdni, idzie przez `poloz`: na równym to jedna płyta, a na zboczu kratka co ćwierć pola. Jedna deska od krawędzi do krawędzi wisiałaby nad farbą i chowała pasy.

## Pobocze w lesie

`przyJezdni(świat, x, y)` z `shared/drogi.ts` mówi, że pole leży tuż przy jezdni. W lesie nie ma na nim drzew, więc auto zjedzie tam, stanie i wróci. Dalej w las wjeżdża tylko gracz: zatrzymuje go pień (`shared/pnie.ts`), a nie całe pole. Pnie zapisuje do `world.lasy` ten, kto je rysuje (`render/nature.ts`), i liczy je klient, który prowadzi. Serwer pni nie zna: wie tylko, że gracz może jechać lasem (`las` w `footing` i `clearWay`), a dla radiowozów i parkowania las dalej jest zamknięty. Kto dokłada przy drodze coś twardego, niech zapyta o to samo.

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

- Przekroje `2+tt+2` i `4+tt+4` mają `srodek: 'torowisko'` i dwa środkowe pola całe dla tramwaju, po jednym torze w każdą stronę. Oś toru to środek pola, tak jak wszędzie (`osieTorow`). Tor kładzie się tam wzdłuż drogi zwykłą czynnością `tor` z warstwą `tram`. Węższe `2+t+2` i `4+t+4` mają jeden tor na środkowym polu i działają tak jak przedtem, także w starych zapisach.
- Na zwykłej ulicy tor leży na osi jezdni, a oba pasy mają wtedy `szyny: true`.
- Tramwaj przecinający szeroką drogę na wprost przecina każdy jej plaster osobno.
- Aleja z torowiskiem może mieć łuk. Tor idzie środkiem zieleńca, a planista (`shared/rail.ts`, `bezToru`) wpuszcza go tylko tam, gdzie `odOsi < 0.5`, czyli z dala od pasów.
- Przed skrzyżowaniem i rondem torowisko kończy się wcześniej (`otwarty` w `render/jezdnie.ts`), żeby auta miały gdzie skręcić.
- Zebrę do wysepki przystankowej maluje jezdnia (`przystanekPrzy`), bo tylko ona wie, ile jest pasów. Model przystanku jej nie ma.

## Układanie

`shared/ukladanie.ts` liczy plan tak samo u klienta (podgląd) i na serwerze (budowa). Plan mówi, co się zmieni, ile kosztuje, co zniknie i na których polach się wykłada (`zle`).

- `planujDroge(świat, ścieżka, nawierzchnia, przekrój, gracz)`: droga dowolnej szerokości, także poszerzanie w miejscu. Ścieżka biegnie kolumną `kolumna(przekrój)`.
- `planujWezel` i `przymierzWezel` (dosuwa do najbliższej drogi): rondo, estakada albo węzeł, razem z dojazdami, które podpinają się same.
- `zerwijDroge` i `zerwijWezel` zabierają zawsze cały plaster, łuk, załamanie albo węzeł, nigdy jego część.
- Szeroka droga nie wchodzi na mosty z katalogu: mieszczą się tam tylko przekroje, które przepuszcza `naMostach`. Resztę opisuje [Przez wodę i przez górę](#przez-wodę-i-przez-górę).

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
- Bramki na autostradzie to też węzeł, `myto`. Stawia się je osobną czynnością, bo same znajdują środek drogi; układa je `shared/ukladanieMyta.ts`, a zasady opłat są w [OPLATY.md](OPLATY.md).
- Nowy węzeł: dopisz go do `WEZLY`. `tests/wezly.test.ts` sam sprawdzi, że z każdego wjazdu da się dojechać do każdego wyjazdu.

## Krawędź jezdni i wspomaganie skręcania

Oba mieszkają w `shared/prowadzenie.ts`, liczą się w `roll` z `jazda.ts` i pytają wyłącznie o pasy z `mapa`, więc nowy rodzaj drogi dostaje je sam.

- `krawedz(świat, px, py, z, kąt)` mówi, o ile auto wystaje za jezdnię i w którą stronę jest pobocze. Jezdnia to suma korytarzy wokół pasów: z prawej do krawężnika, z lewej przez drugi pas aż do krawężnika po drugiej stronie. Granica między dwoma pasami krawędzią nie jest, a pas zieleni i bariera są. Środek dużego skrzyżowania i ronda na dwa pasy jest wolny, a na końcu drogi pilnuje się tylko boków.
- Jak mocno krawędź trzyma, mówi `ogranicznik(nawierzchnia, przekrój)`. **Poniżej progu nie robi nic**, więc zjeżdża się na chodnik, pole, parking, do stacji i na prom jak zawsze. Zwykła ulica łapie od 40 km/h i na dobre trzyma od 47, czyli od prędkości, przy której potrąca się ludzi. Rondo łapie od 32, a autostrada, ekspresówka i każda droga z barierą od 30 i dwa razy mocniej.
- Krawędź nie jest ścianą: nie puszcza w bok, obraca maskę wzdłuż drogi i hamuje tym mocniej, im bardziej ktoś się na nią pcha, ale nigdy poniżej progu. Kto uparcie skręca, ten po chwili zwalnia i zjeżdża, więc nikt nie jest uwięziony. Siła rośnie od zera na odcinku `zapas`, dlatego auto przy krawędzi nie drży.
- Wspomaganie (`wspomagaj`, przełącznik w Ustawieniach, `profile.prowadzi`) celuje w punkt na pasie przed maską. Bez rąk na kierownicy bierze najwyżej połowę skrętu. Gdy gracz skręca tam, gdzie łuk, auto skręca ciaśniej i samo przyhamowuje, jeśli jedzie za szybko. Gdy skręca gdzie indziej, po ułamku sekundy słucha tylko jego (`r.wola`).
- Widok bez `mapa` (część testów) nie ma ani krawędzi, ani wspomagania. Radiowozy mają krawędź, a wspomagania nie.
- `node scripts/jazda.ts` przejeżdża sześć tras i liczy, ile razy auto wypadło z drogi; `--surowo` to sama fizyka, `--pad` gałka zamiast strzałek. Zmieniasz cokolwiek w jeździe, puść to przed i po.

## Pod prąd

`podPrad(mapa, x, y, z, kąt)` z `pasy.ts` mówi, czy auto jedzie pod prąd. Liczy się tylko droga, na której przeciwne pasy są osobno: jednokierunkowa, aleja, rondo i łącznica. Na zwykłej ulicy wolno wyprzedzać. Po kilku sekundach takiej jazdy policja uznaje to za wykroczenie `podprad`.

## Prędkość i ruch z tła

- Ile wolno, mówi `ograniczenie(świat, x, y, nawierzchnia)` z `jazda.ts`. W granicach miejscowości jest to 50 km/h (`W_MIEJSCOWOSCI`) na każdej drodze, także na ekspresowej i na autostradzie. Na węźle jest to 110 na jezdni głównej i estakadzie (`NA_WEZLE`) oraz 60 na łącznicy (`NA_LACZNICY`), o ile sama nawierzchnia nie każe wolniej; które z nich, mówi `spis.lacznica`. Z tej liczby korzystają znak na pulpicie, policja, kurierzy i auta z tła.
- Na liczniku 7 pól na sekundę to 110 km/h. Auta z tła na drodze z przekrojem jadą blisko ograniczenia, ale najwyżej 5 pól na sekundę (`NAJSZYBCIEJ`, 79 km/h), a na zwykłej ulicy wolniej. Im szybciej auto jedzie, tym dalej patrzy (`widzi`).
- Auto gracza stojące na jezdni jest przeszkodą (`#przeszkoda` w `render/traffic.ts`). Omija się je w swoim pasie albo sąsiednim, gdy jest pusty, a gdy nie jest, czeka się za nim. Na skrzyżowaniu, zakręcie i torach nikt nie omija.
- Mniej więcej co trzynaste auto w mieście i co piętnaste na wsi jest na prąd i ma zielone tablice (`EV` w `render/traffic.ts`). Te same modele podjeżdżają pod gminne ładowarki, o czym jest w [ZYCIE.md](ZYCIE.md).
- Na wjeździe do miejscowości stoi jedna tablica (`tablice` w `render/signs.ts`): zielona przy drodze, z tyłu przekreślona, a z klombem tylko tam, gdzie granicę przecina tor albo ścieżka z dala od drogi.
- Pasy, które się schodzą albo rozchodzą pod ostrym kątem, długo leżą tuż obok siebie. `razem(a, b)` mówi, jak długo auta na nich by się otarły.
