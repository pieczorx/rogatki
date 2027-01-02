# Linie: przystanki, kursy, autobusy, trolejbusy i promy

Czwarta duża wersja gry (0.4). Tu jest napisane, **co ma być prawdą po scaleniu** i **kto za co odpowiada**. Poprzednie umowy zostają w mocy: [PROJEKT.md](PROJEKT.md), [WIELKI-SWIAT.md](WIELKI-SWIAT.md), [ZYCIE.md](ZYCIE.md), [DROGI.md](DROGI.md), [KLIENT.md](KLIENT.md), [STYL.md](STYL.md), [JEZYKI.md](JEZYKI.md), [NOWOSCI.md](NOWOSCI.md).

Świat na serwerze żyje. **Każdy zapis sprzed tej wersji musi się wczytać**, a przystanek, pociąg, kurs i dom gracza po aktualizacji stoi i działa jak przedtem. Nowe pole w zapisie jest nieobowiązkowe i ma sens, gdy go brak.

## Jedna sieć, trzy drogi

`Layer` to `rail`, `tram`, `bus` albo `woda`. Autobus i trolejbus jeżdżą zwykłymi drogami, więc `bus` nie ma własnych szyn: `world.mask('bus', x, y)` to `carMask`. Szyny kładzie się tylko w warstwach `Szyny`. Jak jeździ autobus, skąd trolejbus ma prąd i co robi zajezdnia, opisuje [AUTOBUSY.md](AUTOBUSY.md).

Linia to zawsze to samo: **przystanki (`Station`), pojazd (`Train`), kurs (`stops`, `next`) i maszynista.** Pasażerowie, bilety, panel pojazdu, lista pojazdów, zlecenia i laweta działają więc dla autobusu bez osobnego systemu. Prom ma własny ruch po wodzie, a jego kurs leży przy statku, nie w `world.trains`: opisuje to [PROMY.md](PROMY.md). Kto liczy coś dla wszystkich linii naraz, pyta `world.pojazdy()`.

## Przystanki

- Rodzaj przystanku to `StopType` z `shared/catalog/przystanki.ts`. O wszystko (miejsca, zasięg, długość peronu, tempo wsiadania, dodatki) pyta się przez `stopTypeOf(s)`, a nie przez `s.level`.
- Rodzaje różnią się charakterem, a nie tylko wielkością: jeden jest krótki i wciska się na chodnik, inny długi i mieści pięć wagonów, jeszcze inny zarabia na kawie. Przebudowa działa jak w domach: `into` to lista możliwości, a nie drabinka.
- Obrys (`long`, `deep`) jest prawdziwy: przed budową i przebudową sprawdza się każde pole, a model nie wychodzi poza swoje pola.
- Dawne przystanki (`DAWNE`, poziomy 1–5) mają te same liczby co przedtem i obrys jednego pola.
- Gdzie przystanek stanie i co mu przeszkadza, liczy `ustaw` z `shared/przystanki.ts`, ta sama funkcja na serwerze i w podglądzie. Kłopot ma zdanie dla gracza i pole, na które panel prowadzi kamerę.
- Przystanek przy szynach stoi w ośmiu kierunkach, a jego model po prostu się obraca. Na skos pole toru jest dłuższe, a peron leży w poprzek siatki, więc pól przy torze nikt nie liczy z `long >> 1`: podają je `polaToru`, `polaDrugiego` i `polaPeronu`, a zajęte `obrys`. Małe przystanki z jednym polem zajmują na skos to samo co w dawnych zapisach.
- Peron dwustronny (`uklad`) przynosi drugi tor sam. `ustaw` oddaje go w `drugi`, razem ze sprawdzeniem, drutem i ceną, a serwer kładzie dokładnie to. Drugi tor wraca do linii po obu stronach peronu. Gdzie linia się urywa, tam kończy się i on.
- Tor przy peronie biegnie prosto. Na skrajnym polu peronu od trzech pól wzwyż wolno mu się rozwidlić, byle nie w stronę ludzi. Pilnuje tego `psujePeron`, na podglądzie i na serwerze, i wskazuje pole.
- `postoje` mówi, gdzie staje pojazd i w którą stronę stamtąd odjeżdża. Strony są najwyżej dwie: drugi tor, bliźniaczy tor tramwaju albo drugi krawężnik ulicy.
- **Który tor** wybiera `server/sim/torStacji.ts`. Tam, gdzie pociąg zawraca, oba tory są tak samo dobre, więc zajęty kosztuje 300 pól drogi, a kto w drodze zastał swój zajęty, zmienia go na wolny (`zmienTor`, tylko za drogą hamowania i przed polami, które już dostał). Przelotem i przy stacji z pętlą dalej wygrywa tor po prawej. Gracz może w kursie wybrać jeden tor na stałe (`Train.perony`, czynność `ustaw-peron`, `WyborToru.vue`); gdy zniknie do niego rozjazd, pociąg staje na drugim. Dwa razy po dwa tory na końcach dwutorowej linii to przy czterech pociągach o połowę więcej kursów niż dawniej.
- Każda strona ma własną kolejkę i własne miejsca. `waiting` ma wszystkich, tak jak w dawnych zapisach, a `naprzeciw` wymienia cele, do których czeka się po drugiej stronie. Decyduje o tym `server/sim/perony.ts`: uczy się stron z kursów, a dopóki nic nie przyjechało, patrzy, gdzie leży cel. Do maszynisty wsiada najpierw jego strona, a potem także druga, jeśli jedzie on prosto tam, dokąd ona (`przedNim`): pociąg na wyspie podjeżdża raz jednym, raz drugim torem.
- Przebudowa to ten sam przystanek: numer, nazwa, kolejka i miejsce w kursach zostają, choćby peron zmienił długość. Zburzony wypada z kursów od razu i mówi, z których (`sim/zburzone.ts`). Kto w pięć minut postawi nowy tej samej warstwy do 12 pól dalej, ten go przestawił: nowy przejmuje nazwę, kolejkę i miejsce w kursach, których nikt przez ten czas nie ułożył inaczej.
- Autobus staje przy prawym krawężniku, a `axis` jest kierunkiem jazdy przy tym krawężniku. Dróg pod przystankiem pilnuje `pilnujPrzystankow`: zostają proste, a chodnik nie znika.
- Cechy słowami (plakietki, zdania, porównanie dwóch rodzajów) są w `shared/cechy-przystanku.ts`. Biorą je panel, katalog i baza na stronie, więc nowy dodatek opisuje się raz.
- Nowy rodzaj to wpis w katalogu, model w `render/models/stations-*.ts` i angielski tekst. `tests/modele-przystankow.test.ts` pilnuje, żeby model nie wyszedł poza obrys i zostawił miejsce podróżnym. Obrazek do bazy robi `node scripts/obrazki-bazy.mjs przystanki`.

- Przystań promowa to też `StopType`, z `layers: ['woda']`. `ustaw` samo dosuwa ją do brzegu, a `auta` mówi, ile aut mieści kolejka do rampy.
- Panel przystanku ma dwie zakładki z pojazdami: te, które stoją, i te, które mogą dojechać. O drugą klient pyta (`dojada`) dopiero po kliknięciu. Liczy ją `sim/dojada.ts`, raz od przystanku, a nie osobno dla każdego pojazdu, i tymi samymi regułami co szukanie trasy: tor albo pas, drut, znaki, zgody i zajezdnie. Praca idzie na raty, jest wspólna dla wszystkich pytających i starzeje się po ośmiu sekundach. Cudze pojazdy widać tylko z odkrytych okolic.

## Kursy

- Kurs jest **wahadłem** albo **pętlą**. Na wahadle każdy przystanek wpisuje się raz, a pojazd staje przy nim w obie strony.
- Kurs potrafi ułożyć się sam z kształtu sieci, a gotowy da się skopiować do innego pojazdu.
- Pojazd, który stoi, zawsze mówi po ludzku, na co czeka.

Wspólne umowy, w `shared/kursy.ts`:

- `Kurs` to `stops`, `next` i nieobowiązkowe `tryb` i `wstecz`, a pojazd ma jeszcze `auto`. Brak `tryb` to pętla, więc stare zapisy jeżdżą po staremu. Przystanków jest od `MIN_STOPS` do `MAX_STOPS`, a w wahadle każdy jest na liście raz.
- Następny przystanek wybiera zawsze `dalej`, a zmianę listy w trakcie jazdy robi `zmienKurs`, które pilnuje, żeby pojazd nie zapomniał, dokąd jedzie.
- `linie` układa kurs z samych odległości między przystankami, więc nadaje się dla torów, ulic i wody. Kolej podaje mu odległości z `sim/kurs.ts`: praca idzie na raty, a wynik jest pamiętany do zmiany sieci.
- Kurs z `auto` serwer sam poprawia po zmianie torów i przystanków (`dopilnuj`). Ręczna zmiana listy zdejmuje `auto`.
- **Układanie ma trzy kolejki** (`stepKursy`): kto stoi bez kursu, kto jedzie i kto liczy się długo. Po `DLUGO_MS` liczenia pojazd schodzi do trzeciej i liczy się na zmianę z innymi, więc jeden wielki kurs nikogo nie zatrzymuje. Na takt idzie `NA_TAKT`, a gdy ktoś stoi i takt ma luz, `NA_PILNE`.
- **Najpierw swoje przystanki.** Kurs układany przez grę bierze cudze dopiero wtedy, gdy ze swoich nic nie wychodzi albo nie ma na nich czego wozić. Cudzy, na którym `auto` już staje, zostaje. Gospodarza wymienia opis kursu i dymek, a na liście stoi pod nazwą przystanku.
- **Zepsuty przystanek nie kasuje listy.** `zasieg` oddaje kurs razem z powodem: `Reach.kurs` to cała lista, a `Reach.zle` przystanki, do których pojazd nie dojedzie, każdy ze swoim powodem. Panel zaznacza go na liście i na mapie. Zatwierdzić się tego nie da, ale wyrzucić albo naprawić tak.
- Towar na przystanku ustawia `Postoj`: `laduj` to „tylko te”, `oprocz` to „wszystko oprócz tych”, a brak obu to „sam wie”. Kto pyta, czy pojazd coś stąd zabierze, pyta `zabierze` z `shared/surowce.ts`, a nie samych pól.
- `kierunek` mówi, co ma być na wyświetlaczu: koniec linii w tę stronę, a w kółku następny przystanek.

W przeglądarce kurs dowolnego pojazdu układa `edytorKursu(zrodlo)` z `ui/kurs.ts`. Źródło mówi, skąd wziąć zasięg i jak wysłać zmianę, a `panele/Kurs.vue` i `panele/MapaKursu.vue` o pojeździe nic nie wiedzą.

## Linie na mapie

Kreska kursu biegnie tam, gdzie pojedzie pojazd. `server/sim/szkic.ts` pyta te same reguły co maszynista i autobus, a wynik upraszcza i pamięta do zmiany sieci. Oddaje go w odpowiedzi na `zasieg` (układany kurs) i na `trasy` (mapa świata: najwyżej jeden pojazd z każdej linii, `ui/trasyLinii.ts`). Gdy drogi nie ma, odcinek ma `brak` i rysuje się prosto, kreską przerywaną.

Rysuje tylko `ui/linieNaMapie.ts`, tak samo na mapie świata i na mapie kursu: kolor z numeru linii, równoległe linie obok siebie, strzałki w stronę jazdy i numer na tabliczce.

## Odstępy na linii

Kto dogonił poprzednika, czeka na przystanku (`sim/odstepy.ts`). Przystanek pamięta ostatnie odjazdy każdej linii w każdą stronę, więc z nich wychodzi czas okrążenia i liczba pojazdów, a nikt niczego nie liczy co takt.

- Wystarcza trzy czwarte równego odstępu. Żądanie całego wydłużałoby okrążenia bez końca.
- Na jednym przystanku czeka się najwyżej `NAJDLUZEJ_MS`, raz na postój. Pełny nie czeka, towarowy i prom też nie.
- Kto komukolwiek zawadza, jedzie od razu: gdy ktoś stoi za nim na torze albo na ulicy, gdy ktoś dojeżdża do peronu i gdy pod wagonami jest przejazd albo skrzyżowanie. Autobus, który stanął za drugim, zgłasza to przez `utknalZa`.
- `tests/odstepy.test.ts` porównuje ten sam świat z odstępami i bez nich: pojazdy mają się rozjechać, a zarobek linii nie może spaść.

## Którędy jedzie maszynista

- **Do przodu, dopóki się da.** `sim/naprzod.ts` porównuje drogę przodem i tyłem, licząc od razu kilkanaście postojów naprzód. Zmiana kabiny kosztuje tyle co długi objazd, więc pociąg objeżdża pętlę, a zawraca na ślepym końcu albo gdy objazd byłby absurdalny. Kto utknął nos w nos, temu zawracać wolno.
- **Każdy kierunek ma swój tor.** Pociągi zostawiają na torach ślad kierunku (`Occupancy.przejechal`), a dopłata `podPradem` zniechęca do toru, którym inni jadą naprzeciw. Prawa strona jest tylko pierwszym wyborem, nie zasadą.
- **Jeden tor bez semaforów** obsługuje `sim/mijanie.ts`. Każdy maszynista mówi, którędy pojedzie (`zamierza`), więc wiadomo, gdzie ktoś zechce jechać naprzeciw. Na taki kawałek wjeżdża ten, kto ma go całego aż do miejsca, w którym zmieści się cały skład; reszta czeka na mijance albo na stacji. Semafor pilnuje tego samego, także gdy sam dostałby zielone. Po dwóch minutach czekania jedzie się na wzrok.
- **Ostrzeżenie przed kursem** liczy `sim/ostrzezenia.ts`, gdy panel pyta o zasięg (`Reach.ostrzezenie`). Porównuje drogę nowego kursu z drogami tych, którzy już tu jeżdżą: gdy jadą naprzeciw jednym torem, a żaden z dwóch składów nie zmieści się na mijance, bocznicy ani na własnym kawałku trasy, panel podaje miejsce i długość mijanki. Zatrudnić wolno mimo to. Te same tory decydują potem w `mijanie.ts`, a test sprawdza w symulacji, że ostrzeżenie się sprawdza.
- **Mijanka** ma tyle pól, ile potrzebuje najdłuższy skład linii: `ileNaMijanke` i `trzebaTu` liczą to dla powodu postoju i dla podglądu budowy.
- **Znak kierunku** to `Signal` ze `strzalka`. Obowiązuje na całym odcinku od zwrotnicy do zwrotnicy (`odcinekZnaku` z `shared/strzalki.ts`). Kto szuka drogi albo zasięgu, pyta `world.zakaz` i `world.podZnak`, a mapę odcinków odświeża `sim/strzalki.ts`. Nie jest semaforem, więc w odcinkach blokady go nie ma. Gracza ostrzega, nie zatrzymuje.
- **Rozebrany tor.** Maszynista pamięta, ile zwykle jedzie między przystankami (`sim/wyrwa.ts`). Gdy droga zniknie, a objazd jest ponad dwa razy dłuższy, staje i pokazuje brakujące pole. Ułożenie kursu od nowa kasuje tę pamięć.

## Postój, zamówienia i laweta

- Powód postoju (`Powod`: zdanie, miejsce, a czasem `rada` z narzędziem i `zawadza` z numerem pojazdu do odesłania) wymyśla tylko `sim/postoj.ts`. Odmowa ułożenia kursu ma ten sam kształt, więc zawsze da się pokazać miejsce.
- Wagon i ulepszenie kupione w trasie to `zamowienia` pojazdu: zapłacone od razu, montowane na najbliższym przystanku, na którym skład się zmieści, a do tego czasu do odwołania za pełną cenę.
- Laweta stawia pojazd tylko tam, gdzie właściciel toru na to pozwala. Gospodarz toru odsyła cudzy pojazd, który stoi, a jeśli ma on maszynistę, dopiero po 30 sekundach. Po 10 minutach na cudzym torze laweta przyjeżdża sama.
- Najpierw szuka wolnego toru przy własnym przystanku właściciela (`uSiebie`), a gdy go nie ma, odstawia pojazd do garażu. Na torze kogoś, kto się na to nie zgodził, nie staje nigdy.

## Garaż

- Pojazd w garażu leży w `world.garaz`, a nie w `world.trains`, więc nic, co zakłada szyny, o nim nie wie: ruch, rezerwacje, mapa i sieć. Ma kurs, maszynistę, wagony, malowanie i zamówienia, i jest na liście właściciela.
- Kto liczy cały tabor gracza (limit pojazdów, ranking, łączenie postaci, lista), pyta `world.taborOf(owner)`. Pętla po `world.trains` pomija garaż.
- Dowóz prowadzi `sim/garaz.ts`: 10 do 60 sekund, a przy zajętym torze laweta czeka. Jest za darmo, gdy odstawiła go gra albo gospodarz toru, a po schowaniu przez właściciela kosztuje `cenaLawety`.
- Pasażerowie wracają na przystanek, na którym wsiedli, a towar zostaje w wagonach.

## Zakup

Kilka sztuk naraz (`do/kupno.ts`, najwyżej `NAJWIECEJ_NARAZ`) to jeden zakup: limit, pieniądze i droga na całej linii są sprawdzone przed zapłatą, więc gracz dostaje wszystkie albo żadnego. Pytanie `kupno` mówi sklepowi to samo zawczasu. Z linią pierwszy rusza od razu, a reszta czeka w garażu (`garaz.nowy`) i wyjeżdża co `odstepLinii` z przystanku albo z placu zajezdni (`garaz.brama`), gdy jest miejsce. Bez linii reszta czeka w garażu na darmowy dowóz, żeby nie zastawić toru pojazdami bez maszynisty.

`sim/zakup.ts` stawia pojazd z wystawy na niby i pyta te same reguły, którymi jeździ prawdziwy: czy jest miejsce, czy tor nie jest za krótki i czy bez drutu gdzieś dojedzie. Sklep tylko ostrzega i radzi, kupić wolno zawsze.

## Numer linii i wyświetlacz

- `Train.linia` nadaje `sim/linie.ts` przy każdej zmianie kursu. Ten sam zbiór przystanków u jednego właściciela to ten sam numer. `wlasna` znaczy, że numer wpisał gracz, i wtedy gra go nie rusza.
- Kurs skopiowany z innego pojazdu i zakup na linię biorą też jej numer, także wpisany ręcznie (`numerJak`). Gracz może to odznaczyć, a wtedy pojazd zostaje przy swoim (`numerOsobny`).
- Co ma stać na tablicy, mówi w przeglądarce `naTablice` z `render/tablica.ts`: numer i cel z `kierunek`. Bez kursu zostaje napis fabryczny.
- Miejsce na napis to `Tabliczka` z `render/vehicles/napis.ts`. Każdy model, który wozi ludzi albo ciągnie skład, musi mieć chociaż jedną. Pilnuje tego `tests/napis.test.ts`.

## Czyje to

Nick właściciela stoi pod nazwą cudzego pojazdu w świecie, na dużej mapie i pod wskaźnikiem. Gdy ktoś zagradza drogę, `Powod.drugi` niesie numer tego pojazdu i jego właściciela, a panel robi z tego przycisk.

## Zgoda na cudze

`wolno(g, p, owner)` z `server/zgody.ts` odpowiada, czy gracz może ruszać rzeczy tej osoby. Czynności na torach, przystankach, drogach i ziemi pytają tam, zamiast porównywać numery. Sprzedaż, zmiana nazwy i pieniądze zostają tylko dla właściciela.

Za jazdę po cudzych torach płaci się właścicielowi jego stawkę. Kto i kiedy o niej wie, opisuje [OPLATY.md](OPLATY.md).

## Drogi pionowe

Tor nad torem, droga nad torem i tor nad drogą to jedno skrzyżowanie w dwóch poziomach: na tym polu górna droga biegnie prosto, dolna nie ma rozjazdu, a pojazdy z różnych poziomów się nie widzą.

- Wiadukt to `Wiadukt` z `shared/wiadukty.ts`: pierwsze pole rampy, kierunek i długość razem z rampami. Rodzaje są w `catalog/wiadukty.ts`. Kupuje się go osobno, tak jak most: stoi pusty (`layer: null`), dopóki ktoś nie poprowadzi po nim toru, tramwaju, drogi albo chodnika (`rail`, `tram`, `droga`). Jeden wiadukt niesie jedną z tych rzeczy, od końca do końca.
- Czy stanie i dlaczego nie, mówi `planujWiadukt` z `shared/naWiadukcie.ts`, tak samo na podglądzie i na serwerze: zwraca zdanie i pola, które przeszkadzają. Na łagodnym stoku wiadukt ma w `z` wysokość gruntu na obu końcach. Brak `z` znaczy płaski teren, więc stare zapisy działają.
- Droga na wiadukcie to węzeł `wiadukt-<rodzaj>` w `world.spis`, więc auta, piesi i autobusy znają go bez osobnych zasad. Patrz [DROGI.md](DROGI.md).
- **Kto zna kierunek jazdy, ten zna poziom.** Na polu wiaduktu kierunki wzdłuż jego osi należą do górnego toru, a reszta maski do ziemi. Pyta się przez `world.mask(warstwa, x, y, kierunek)` albo `world.naZiemi(…)`, a nie przez samą maskę.
- Zajętość pól liczy się kluczem z `world.klucz(…)`: górny tor ma dodane `PIETRO_TORU`, więc rezerwacje, semafory, zderzenia i laweta same nie widzą pociągu z innego poziomu.
- Drut ma na polu trzy bity: 1 na ziemi, 2 na wiadukcie i 4 nad ulicą, dla trolejbusów. Pisze się je tylko przez `world.setDrut`.
- Na wiadukcie ani pod nim nie staje przystanek, semafor ani mijanka, a pod spodem wszystko biegnie w poprzek: tor prosto, na skos albo zwykłym łukiem (`podPrzeslem`), byle bez rozjazdu. Kolejność budowania nie ma znaczenia.
- Przy układaniu toru wiadukt nie powstaje sam. Trasa, która trafi na przeszkodę, zostawia ją w `ui.plan.nad`, a karta otwiera menu wiaduktów dla tego miejsca. Przycisk bierze miejsce z `przejscie` (`client/przejscie.ts`), które trzyma je jeszcze przez sześć sekund, więc nie ucieka spod wskaźnika; ma też klawisz G. Przy szerokiej drodze (`nad.szeroka`) jest na żółto. Parę torów planuje `planujPare` z `shared/pary.ts`, wspólnie dla kolei i tramwaju, a drut i semafory idą na serwer w tej samej czynności `tor`. Nowy tor łączy się ze starym tylko w miejscach, które wskazał gracz: planuje go `planOsobno` z `shared/rail.ts`, a `polaczenia` mówi podglądowi, co się z czym zrośnie. Klawisz N (`tory.laczy`) wyłącza łączenie. Tory pary leżą pole przy polu, więc stanie przy nich kładka, a peron wyspowy drugi tor omija z drugiej strony (`wyspa` w zasadach). Za przejazdem na ślepym końcu mieści się najdłuższy peron. Przejazdy są tam dwa, po jednym w każdą stronę (`krzyz` w `ROZJAZD_KOLEI`), więc peron może stać przy dowolnym z torów.
- Nowa para kolejowa dostaje od razu po znaku kierunku na tor (`znakiPary`, przełącznik „Ruch prawostronny” w `TorOpcje.vue`), a podgląd rysuje strzałki. Stary tor, do którego ktoś dorabia drugi, zostaje dwukierunkowy. Taki znak ma w zapisie `sama` i ustępuje peronowi, który stanie tylko przy jednym torze (`ustapPeronowi` w `do/semafory.ts`), bo pociąg zawracający tam w środku linii nie miałby jak wjechać. Znaku postawionego ręcznie gra nie zdejmuje.

Gdy toru i drogi nie da się skrzyżować w poziomie, odmowa mówi, co przeszkadza: łuk, rozjazd albo koniec toru (`czemuNiePrzetnie` z `shared/naTorach.ts`), zakręt drogi (`zakret-drogi`) albo tor urwany na jezdni. Jeśli wiadukt się tam mieści, kliknięcie otwiera jego menu.

## Nazwy przystanków

Dwa przystanki w promieniu 120 pól nie nazywają się tak samo. Nowy dostaje pierwszą wolną nazwę (`zNumerem` z `shared/nazwy.ts`), a przy zmianie serwer odmawia i podaje podobną wolną, którą okno pokazuje jako przycisk. Wyjątkiem są własne przystanki różnych warstw: tramwaj przed dworcem może się nazywać jak dworzec. Stare nazwy zostają.

## Kto ma które pliki

| Część        | Pliki                                                                                                                                                                                                                                                     |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `przystanki` | `catalog/przystanki.ts`, `server/do/przystanki.ts` (przeniesione z `do/build.ts`), `sim/passengers.ts`, `sim/okolica.ts`, `render/models/stations*.ts`, `render/models/przystanki-tram.ts`, `render/signs.ts`, `plany/przystanek.ts`, `panele/Stacja.vue`, `panele/PojazdyStacji.vue`, `ui/pojazdy/WierszKrotki.vue`, `ui/dojada.ts`, `sim/dojada.ts` |
| `kursy`      | `server/do/rail.ts`, `sim/trains.ts`, `sim/semafory.ts`, `sim/zasieg.ts`, `sim/kurs.ts` (nowy), `shared/kursy.ts` (nowy), `panele/Pociag.vue`, `panele/Pociagi.vue`, `panele/MapaKursu.vue`                                                               |
| `autobusy`   | `sim/autobusy.ts`, `catalog/autobusy.ts`, `render/vehicles/autobusy*.ts`, `render/autobusy.ts`, druty nad jezdnią, zajezdnie, `panele/Sklep.vue`, `panele/Okaz.vue`                                                                                       |
| `tory`       | `shared/rail.ts`, tory w `server/do/build.ts`, `plany/kolej.ts`, `render/tracks.ts`, `ui/TorOpcje.vue` (nowy)                                                                                                                                             |
| `teren`      | `shared/worldgen.ts`, `server/migracja.ts`, góry, `catalog/mosty.ts`                                                                                                                                                                                      |
| `skosy`      | `shared/drogi.ts`, `shared/pasy.ts`, `shared/ukladanie.ts`, `render/jezdnie.ts`, `render/pobocze.ts`, `plany/drogi.ts`                                                                                                                                    |
| `znajomi`    | `server/zgody.ts`, `do/telefon.ts`, `render/labels.ts`, `render/people.ts`, `ui/znacznik.ts`, `sim/nawrot.ts`, drobne poprawki obrazu i zarobków                                                                                                          |
| `wersje`     | `shared/nowosci/`, `ui/nowosci.ts`, `ui/Arkusz.vue`, `panele/Nowosci.vue` (nowy), objaśnienia, `shared/goals.ts`, strona `/nowosci`                                                                                                                       |
| `promy`      | `shared/rejs.ts`, `shared/poklady.ts`, `sim/promy.ts`, `sim/torwodny.ts`, `sim/ruchwodny.ts`, `sim/poklad.ts`, `sim/wozy.ts` (nowe), `do/statki.ts`, `sim/statki.ts`, `catalog/statki.ts`, `render/statki/`                                               |

Każda część ma też swój plik w `src/shared/i18n/en/` i w `src/shared/nowosci/0.4/`. Cudzy plik wolno ruszyć małą zmianą, gdy bez niej się nie da: bez przestawiania i bez zmiany znaczenia tego, co już jest.
