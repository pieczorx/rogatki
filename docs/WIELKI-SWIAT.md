# Wielki świat: zasady i umowy między częściami

Druga duża wersja gry. Ten plik mówi, **co ma być prawdą po scaleniu** i **kto za co odpowiada**, żeby części pisane równolegle do siebie pasowały. Wygląd opisuje [STYL.md](STYL.md), klienta [KLIENT.md](KLIENT.md), dźwięk [DZWIEKI.md](DZWIEKI.md).

## Po co się gra

Zaczynasz w biednej wsi z chatami krytymi papą, kocimi łbami i drezyną. Zbierasz, co leży, i po paru minutach kładziesz pierwszy tor. Potem linia do sąsiadów, pierwsza działka i pierwsza chata. Każda następna rzecz jest widoczna na mapie i ma podpisanego właściciela.

**Powód, żeby budować kolej daleko:**

1. Każda z 20 krain ma jeden towar, którego nie ma nigdzie indziej (`shared/handel.ts`). Im dalej go zawieziesz, tym więcej płacą, do 9× ceny.
2. Wielkie budynki i cuda wymagają towarów z dalekich krain. Wieżowca nie postawisz bez szkła z pustyni i marmuru z kanionów.
3. Cuda świata i cuda natury ściągają turystów: to pasażerowie, którzy jadą daleko i płacą dużo.
4. Inni jeżdżą twoimi torami, mostami, tankują u ciebie i kupują w twoich sklepach, a ty dostajesz procent.
5. Pociąg jest najszybszy i najtańszy. Auto jest wygodne, ale pali. Pieszo jest wolno.

## Skala i prędkości

Pole to około 8 m. Liczby są w `shared/skala.ts`: dorosły 0.34 pola, zwykłe auto 0.56, kondygnacja 0.42, nic nie jest wyższe niż 24. Postacie są mniejsze niż w pierwszej wersji, a domy wyraźnie większe od ludzi: drzwi mają około 0.42 wysokości.

Prędkości w polach na sekundę: chód 2.2, bieg 3.6, pływanie 1.3, auta 4–12 zależnie od nawierzchni i modelu, zwykłe pociągi 7–14, szybkie do 22.

## Ziemia

- Działka to kwadrat 4×4 pola (`PLOT`), klucz `plotAt(x, y)`. Wszystko o cenach jest w `shared/ziemia.ts`.
- Działka bez wpisu w `world.parcels` należy do gminy i **zawsze** jest na sprzedaż. Cena gołej ziemi wynika z ziarna świata i położenia, a budynek podnosi ją o swoją wartość.
- Akt własności jest ważny 30 dni. Potem działka sama trafia na sprzedaż po uczciwej cenie, a właściciel ma ją dalej, dopóki ktoś jej nie kupi albo on nie zapłaci za przedłużenie.
- Generator stawia w każdej wsi gminny sklep (`WorldGen.shops`): kram, szopę z hulajnogami i ciucholand w pierwszej, a komis z dystrybutorem i elektronikę w sąsiednich. Bez nich nikt nie kupiłby pierwszego auta ani telefonu. Wsiom, które powstały wcześniej, serwer dostawia brakujące przy starcie, każdy rodzaj raz (`World.#addShops`). Gminny sklep nie zabiera klientów sklepom graczy, a kupić go można jak każdą działkę z budynkiem.
- Właściciel może wystawić działkę za własną cenę. Kto przyjdzie, może ją kupić od ręki.
- Budować można na swojej ziemi. **Tor, droga i stacja na cudzej lub gminnej działce doliczają jej cenę** (`needLand` + `takeLand` w `server/do/ziemia.ts`). Kiedy właściciel nie sprzedaje, budowa się nie uda i widać, kto blokuje.
- Pola z drogą, wodą i skałą są niczyje (`needsDeed`).
- Na każdej działce widać, do kogo należy i czy jest na sprzedaż.

## Budynki i miasta

- Nic nie buduje się samo. Budynki stawiają, burzą i przebudowują gracze. Generator stawia tylko chaty z `VILLAGE_HOMES` we wsiach.
- `BuildingType`: `size` to bok kwadratu, `plan` to rzędy znaków: `#` ściana, `.` da się przejść i przejechać pod spodem (tor, droga, przystanek), spacja poza budynkiem. Obrót `turn` 0–3 liczy `cellsOf` z `shared/obrys.ts`.
- `into` to lista budynków, na które można przebudować ten. `materials` to towary ze składu gracza (`Me.depot`), które znikają przy budowie. `real` to prawdziwa nazwa budowli, na którą mruga śmieszna.
- W domach mieszkają ludzie i płacą czynsz. Ludność rośnie tylko do liczby miejsc i tylko wtedy, gdy ktoś przyjeżdża.
- Burmistrzem miejscowości jest ten, kto ma w niej najwięcej ziemi.
- Generator stawia chaty dopiero wtedy, gdy zna drogi, więc żadna nie stoi na jezdni. W światach, które zapisano wcześniej, `leaveRoads` (`server/migracja.ts`) raz przenosi chaty gminy na wolne pole tej samej wsi, razem z mieszkańcami. Domów kupionych przez graczy nie rusza: drogę prowadzi wtedy obok, a gdy się nie da, zostawia. Złoże pod drogą albo torem znika z mapy, chyba że stoi przy nim kopalnia (`ChunkInfo.buried`).

## Drogi i mosty

- Nawierzchnia pola to numer z `shared/drogi.ts`, w warstwie `surface`. `limit` to ograniczenie prędkości, `grip` to jaką część swojej prędkości auto tam osiągnie. Poza drogą obowiązuje `OFF_ROAD`.
- **Most jest osobnym obiektem** (`world.bridges`), stawianym osobno i za pieniądze, prosto od brzegu do brzegu. `world.bridge(x, y)` mówi, co stoi nad polem wody, a `bridgeTakes(view, x, y, d, who)` z `shared/rail.ts`, czy pieszy, auto albo pociąg przejedzie nim w tym kierunku.
- Rodzaj mostu ma najmniejszą i największą długość oraz listę tego, co utrzyma. Rzeki mają różną szerokość, więc nie każdy most sięga.
- Długie mosty przechodzą przez jeziora i zatoki, dziś do `WIDEST` pól. Wysoki (`rise` ponad 1) wznosi się od brzegów i wygina u góry łagodnie. `blocks` mówi, gdzie most stoi w wodzie: podpory co ileś pól albo, z `open`, cała grobla z przepustami. Z tych samych liczb rysuje go model (`Span.stands`) i omijają statki (`isSolid` w `clearance`), więc wieża na ekranie i wieża w regułach to jedno miejsce.
- Cały most rysuje pierwszy wczytany kawałek, który ma jego pole. Gdy ten kawałek odchodzi, rysuje go następny (`chunk-gone` w `render/ground.ts`).

## Góry

- Na każdym polu skały da się stanąć na wierzchu, a tam, gdzie biegnie tunel, także pod spodem. Rozstrzyga `z` gracza: 0 albo brak to tunel, więcej to zbocze. Liczy to `shared/gory.ts` (`krokPieszo`, `osiadzPieszo`), tak samo u klienta, na serwerze i dla tych, którzy patrzą. Wysokość zbocza wynika z ziarna, więc nikt jej nie przysyła, a do tunelu wchodzi się tylko wylotem.
- Szczyty daje `szczytyIn(gen, …)` z `shared/szczyty.ts`: nazwa, wysokość, krzyż albo schronisko. Szlak (`wytyczSzlak`) liczy klient, w kawałkach, bo to kilka milisekund. Serwer go nie zna i nie potrzebuje: sprawdza krok i to, czy ktoś stoi na szczycie (`onSlope`).
- Nagroda jest raz za szczyt (`Player.szczyty`), pieczątki przybija się przy każdym wejściu, a widok odkrywa okolicę po kawałku, w tej samej kolejce co zwykłe odkrywanie.
- Droga przez skałę to tunel, jak tor: `ROAD_TUNNEL` za pole, pod szczytem dwa razy tyle. Tunel należy do tego, na czyją ziemię wychodzi (`wlasciciel` w `shared/drogi.ts`), a gdy wychodzi na dwie różne, jest gminny. Tor i droga nie krzyżują się pod ziemią, a szeroka droga nie wchodzi w skałę wcale.

## Pociągi

- **Dwa pociągi na jednym torze się zderzają.** Czołówka albo wjechanie w tył: oba się wykolejają (`wykolejony`), leży złom, przyjeżdża dźwig, a płaci ten, kto zawinił.
- Semafory dzielą tor na odcinki. Pociąg nie wjeżdża na zajęty odcinek za semaforem, tylko czeka (`czerwone`). Jeden tor wystarczy dla wielu pociągów, jeśli są mijanki i semafory.
- Zatrudniony maszynista patrzy przed siebie na skończoną odległość, więc bez semaforów czasem nie zdąży.

## Wypadki

`runOver(g, p, angle, v)` w `server/sim/wypadki.ts` woła każdy, kto kogoś rozjechał: pociąg albo auto. Leci krew i kawałki, gracz traci część gotówki i budzi się przy swoim budynku. Jazda i kraksy nie zabierają nic, co kupiono na stałe.

## Auta

- `Auto` w `server/types.ts` to prawdziwy przedmiot na mapie z właścicielem, tablicą i paliwem. Ruch uliczny z `render/traffic.ts` jest tylko tłem, a nocą jest go o dwie trzecie mniej (`ileAut`).
- Prędkość auta pokazuje wszędzie ten sam licznik, `shared/licznik.ts`: 7 pól na sekundę to 110 km/h. Nie przeliczaj jej na własną rękę. Pociągi i statki mają osobną skalę (`naKmh`).
- Prowadzi klient, a serwer sprawdza prędkość, teren i mosty (`kieruj` → `steerAuto`). Reszta dostaje ruch w tej samej paczce co pieszych (`WireWriter.auto`).
- Zasięg spada około 10× szybciej niż naprawdę. Pusty bak = auto stoi. Kanister kupuje się na stacji i przynosi na piechotę.
- Stanowiska (`fuel` w `BuildingType`) stawia się po jednym, więc stację projektuje gracz. Benzyna, prąd i wodór wyglądają zupełnie inaczej. Benzyna ma zbiornik i trzeba ją dowozić ([PALIWO.md](PALIWO.md)).
- Policja goni za prędkość, kradzież i potrącenie (`sim/policja.ts`). Ucieczka zależy od jazdy: trzeba zniknąć radiowozom z oczu (`sees`: domy, skały, las, tunel, mgła) na `hideFor` sekund, a kto dalej pędzi, na tego ktoś donosi. Złapie tylko ten, kto stoi na tej samej wysokości co ścigany, a ile brakuje do złapania, mówi `lapie` w `Wanted`. Trudność ustawiają stałe na górze pliku, a `tests/policja.test.ts` pilnuje, że na prostej ani stojąc nikt nie ucieka.
- Radiowozem kieruje `sim/radiowozy.ts`, tą samą fizyką co graczem (`roll`). Każdy ma rolę: ogon, wsparcie albo zajazd. Zderzenia liczy `shared/zderzenie.ts`, wspólne dla serwera i ekranu kierowcy.
- Szambiarka (`shared/szambo.ts`, `sim/szambo.ts`, `cechy/szambo.ts`): kałuża należy do budynku, żyje w pamięci serwera i jest jedna, choćby wylano dziesięć beczek.

## Sklepy, telefon, kurier

- Do sklepu trzeba podejść. Właściciel ustawia prowizję (0–50%) i ją dostaje. Kto kupuje u siebie, płaci bez prowizji.
- `ITEMS` i `SHELVES` w `shared/catalog/rzeczy.ts` mówią, co leży na półkach którego budynku.
- Telefon kupuje się w sklepie. Znajomych dodaje się po spotkaniu na żywo. Można pisać i zamawiać z odwiedzonych sklepów pod własny budynek: płaci się za dostawę i czeka na kuriera, który naprawdę przyjeżdża.

## Biomy

`world.biome(x, y)` i `gen.biome(x, y)` dają `BiomeId`. Kraina zmienia kolor ziemi, roślinność, zwierzęta, kamienie i pogodę, ale nie dodaje rodzajów pól (`Terrain` zostaje, jaki był). Start gry leży zawsze na łąkach.

- `gen.blend(x, y)` mówi, jak bardzo pole należy do sąsiedniej krainy (`t` od 0 do 0,5). Kolory i rośliny mieszają się na granicy według tej liczby.
- Rok i pogoda są miejscowe: `yearIn(kraina, yearAt(t))` i `weatherIn(kraina, weatherNow(t))`. Lód pyta `frozenIn`, śnieg `snowyIn`. Kto patrzy na sam kalendarz, ten posypie pustynię śniegiem. Interfejs ma krainę gracza w `ui.land`.
- Rzeka ma od 1 do około 9 pól, a przy samym starcie wystarcza most na 2–5 pól.
- Cuda natury: `gen.sightsIn(x0, y0, x1, y1)` daje `Sight {id, kind, name, x, y, size}`. `x, y` to środkowe pole, a `size` to nieparzysty bok zajętego kwadratu. Pas dookoła kwadratu jest wolny pod tor i stację. `gen.sightAt(x, y)` mówi, że pole jest zajęte, a `sightWall`, że nie da się na nie wejść.
- Zwierzęta mają listę krain w `SPECIES` (`render/wildlife.ts`), znaleziska w `LOCAL` i `EXTRA` (`shared/finds.ts`), a rośliny w `render/flora.ts`.
- Podgląd bez serwera: `/studio/krainy.html?kraina=sawanna` albo `?cud=gejzer`, arkusze modeli: `/studio/modele-krain.html?grupa=zwierzeta`.

## Kto rozstrzyga i co wolno zmieniać

- Serwer rozstrzyga wszystko, co kosztuje albo daje pieniądze. Klient liczy ten sam kod z `src/shared`, żeby pokazać cenę przed kliknięciem.
- Czynności dopisuje się w `server/do/<moduł>.ts` (typ `Doer`), a nie w `actions.ts`.
- Rzeczy dziejące się same: `server/sim/<moduł>.ts`, wołane już z `Game.step`.
- W kliencie nowa część gry to `client/cechy/<moduł>.ts` (typ `Cecha`), podgląd narzędzia to `client/plany/` (typ `Planner`), a panel to plik wpisany w `ui/panele/nowe.ts`.
- Stałe liczbowe swojej części trzyma się w jej własnym pliku w `src/shared`, a nie w `balance.ts`.
- `protocol.ts`, `state.ts`, `types.ts` i oba `game.ts` należą do wszystkich: tylko małe dopiski, bez przestawiania i bez zmiany znaczenia tego, co już jest.
- Modele: jeden budynek to jedna funkcja `(seed) => Shape`, wpisana w `render/models/budynki/<plik>.ts`. Front patrzy w +Z, środek kwadratu leży w (0, 0), a pola z planu trzeba naprawdę zostawić puste do wysokości co najmniej 0.75.
- Model auta: `autoModel(id, color)` z `render/auta/index.ts`. Przód patrzy w +X, koła stoją na y = 0. Z daleka `autoModelFar`, zaparkowane i zgaszone `autoOff(shape)`. Do kręcenia kołami: `autoModel(id, color, false)`, a na każdym `wheelSpots(id)` jedno `wheelModel(id)`; po lewej stronie (`z < 0`) obrócone o 180°.
- Stacja paliw składa się z kawałków 1×1 z polem `fuel`. Płyta i dach sięgają krawędzi pola, więc daszki tego samego rodzaju obok siebie wyglądają jak jeden. Słupy stoją tylko w rogach pól.

## Nazwy

Śmieszne, ale do rozpoznania w sekundę: „Wieża Ajfla”, „Burdż Halina”, „Porszak 9-jedenaście”. Po polsku, bez emoji, bez zdradzania płci gracza i bez wyzwisk. Żart mieści się w jednym krótkim zdaniu. Nie używamy prawdziwych znaków firmowych ani logotypów.
