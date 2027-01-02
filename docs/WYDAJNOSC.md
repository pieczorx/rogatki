# Wydajność serwera

Serwer liczy świat 10 razy na sekundę, więc na jeden takt ma 100 ms. Cel przy 1000 graczy: średnio do 25 ms, 99% taktów do 60 ms i żaden powyżej 250 ms.

## Ile uniesie nasz serwer

Produkcja ma 2 rdzenie i 900 MB na grę. Pomiar: prawdziwe połączenia, serwer przypięty do 2 rdzeni Core Ultra 7 265K i z pamięcią z `deploy/Dockerfile`. Gracze chodzą po 21 miejscowościach i co sekundę o coś pytają. Procesor na produkcji jest pewnie wolniejszy, więc tam wyjdzie mniej.

| Gracze | Pociągi | Takt, średnio | 99% taktów | Wątek sieci zajęty | Odpowiedź na kliknięcie, zwykle | 95% odpowiedzi | Pamięć, szczyt |
|---|---|---|---|---|---|---|---|
| 1000 | 1000 | **14 ms** | **30 ms** | 33% | 9 ms | 41 ms | 296 MB |
| 1500 | 1000 | 17 ms | 41 ms | 54% | 34 ms | 59 ms | 311 MB |
| 2000 | 1000 | 21 ms | 72 ms | 60% | 13 ms | 107 ms | 356 MB |
| 3000 | 1000 | 32 ms | 88 ms | 93% | 134 ms | 436 ms | 460 MB |
| 5000 | 1000 | 65 ms | 180 ms | 100% | 1,6 s | 3 s | 583 MB |
| 1000 | 3000 | 29 ms | 63 ms | 34% | 19 ms | 57 ms | 385 MB |
| 300 | 5000 | 43 ms | 89 ms | 11% | 5 ms | 61 ms | 443 MB |

- **Do 2000 osób naraz gra się płynnie.** Przy 3000 kliknięcia czekają już ułamek sekundy.
- **Przy 5000 jest wolno, ale nic nie pada.** Weszli wszyscy i nikogo nie rozłączyło, tylko odpowiedzi idą po 2–3 sekundy. Część połączeń udaje się dopiero za kolejną próbą, którą gra robi sama.
- Pierwszy kończy się wątek sieci. Ponad jedną trzecią jego pracy zajmuje samo oddawanie paczek systemowi, a reszta jest rozdrobniona. Dalej pomogłoby dopiero więcej rdzeni i drugi taki wątek.
- Te liczby skaczą. Gdy na komputerze działało coś jeszcze, ten sam pomiar wychodził nawet dwa razy gorzej.

### Pamięć

W kontenerze z limitem 900 MB Node sam daje grze tylko 498 MB sterty. `deploy/Dockerfile` ustawia `--max-old-space-size=520` i `--max-semi-space-size=16`, razem 568 MB. Reszta zostaje na bufory, wątek sieci i sam program.

Najcięższa próba to pięć minut wielkiego świata z tabeli niżej, z 1000 prawdziwych graczy na 2 rdzeniach. Cały proces miał 787 MB po minucie, 803 po pięciu, a w szczycie **812 MB z 900**. Pomiar jest z Windowsa, w kontenerze pamięć liczy się trochę inaczej.

Od tamtej pory doszły statystyki (`docs/ANALITYKA.md`): 20–35 MB na stałe i drugie tyle, gdy ktoś ogląda panel. Takiego świata z nimi nie mierzono, więc przy tym szczycie panel lepiej zostawić zamknięty.

Bez graczy z sieci sterta tego świata urosła w pierwszych trzech minutach do 430 MB i przez następne siedem doszła do 450 MB. Dawniej po dwóch minutach miała 1183 MB.

Gdy po porządkach zajęte jest nadal ponad 80% sterty, serwer pisze w logu `[pamięć]`, ile jeszcze zostało. `/api/stan` pokazuje to samo w `heap` i `heapLimit`.

## Wielki świat

Tabele w tej części są z całego procesora, nie z 2 rdzeni. Trzy miasta po kilkanaście tysięcy domów, 2000 pociągów, 400 autobusów i trolejbusów, 48 tramwajów, 300 promów z autami, 12 740 semaforów i 1000 graczy, którzy chodzą, budują i klikają.

| | Przed | Po |
|---|---|---|
| Zwykła gra, średnio | 179–198 ms | 80 ms |
| Zwykła gra, 99% taktów | 762 ms | 118 ms |
| Zacięcia, gdy po restarcie wraca naraz 500 osób, 99% z nich poniżej | 1848 ms | 131 ms |
| To samo przy 1000 osób | nie mierzone | 167–230 ms |

**Celu 25 i 60 ms taki świat nie osiąga.** Z 1000 prawdziwych graczy na 2 rdzeniach takt trwa średnio 109 ms, a 99% taktów mieści się w 244 ms. To trochę ponad 100 ms, więc na naszym serwerze taki świat by zwalniał. Zacięcia po restarcie mają tam do 190–310 ms. Najwięcej, prawie połowę, zajmuje jazda pociągów i autobusów.

Czynności gracza w tym samym świecie, sama praca serwera:

| Czynność | Średnio | Najdłużej |
|---|---|---|
| Burzenie 50 pól głównej linii | 6 ms | 8 ms |
| Burzenie albo odbudowa ulicy w mieście | 4–5 ms | 8 ms |
| Nowy przystanek autobusu | 7–9 ms | 12 ms |
| Nowa stacja przy głównej linii | 4 ms | 5 ms |
| Wielki węzeł drogowy | 7–8 ms | 15 ms |
| Automat układa kurs, jedno pytanie | 3–7 ms | 8 ms |
| Dokąd dojedzie autobus, jedno pytanie | 10 ms | 12 ms |
| Kto dojedzie na przystanek po torach, jedna rata | 4–5 ms | 10 ms |
| Kto dojedzie na przystanek ulicami, jedna rata | 5 ms | 10 ms |
| Tablica wyników | 0,3 ms | 2 ms |
| Wejście do gry w środku miasta | 5 ms | 7 ms |

Lista „Mogą dojechać” liczy się na raty i dopiero po kliknięciu. Przy 1232 pojazdach i 2108 przystankach to razem 40–55 ms po torach i 60–190 ms ulicami, a potem wynik przez osiem sekund służy wszystkim.

Skok w miejsce, którego nikt jeszcze nie widział, trwa 74–85 ms, najdłużej 152. W zwykłej grze nikt tak nie skacze, a idący dostaje nowy teren po kawałku.

## Zwykły świat: przed 0.4, 0.4 i teraz

1000 graczy i 2000 pociągów, sam serwer bez sieci, mediana z trzech do sześciu przebiegów na przemian.

| | Przed 0.4 | 0.4 | 0.4.1 |
|---|---|---|---|
| Zwykła gra, średnio | 31 ms | 37 ms | 37 ms |
| Zwykła gra, 99% taktów | 68 ms | 75 ms | 61 ms |
| Wszystkie pociągi ruszają naraz, najdłuższy takt | 246 ms | 263 ms | 142 ms |

Średnia przed 0.4 była niższa, bo świat miał mniej do liczenia: nie było w nim autobusów, promów ani wiaduktów. Wersja 0.4.1 skraca tu najdłuższe takty, a nie średnią.

## Jak zmierzyć

| Polecenie | Co mierzy |
|---|---|
| `npm run takt` | sam serwer bez sieci: 1000 graczy i 1000 pociągów, około 40 sekund, z podziałem na kroki |
| `npm run takt -- 1000 2000` | to samo przy dwóch pociągach na gracza |
| `npm run takt -- 1000 --pamiec` | pamięć przez 10 minut gry w przyspieszeniu |
| `npm run takt -- 1000 2000 --wielki` | wielki świat z tabeli wyżej; można dodać `--pamiec` albo `--czynnosci` |
| `npm run takt -- 1000 1000 --statystyki` | to samo co pierwsze, ale z zapisem zdarzeń do osobnej bazy |
| `npm run obciazenie -- 1000 1000 20` | prawdziwe połączenia |
| `npm run obciazenie -- 1000 1000 20 --produkcja` | to samo z pamięcią z `deploy/Dockerfile` |

W pomiarze większość ludzi chodzi, co ósmy jedzie pociągiem, a co dwunasty prowadzi auto. Co czwarty stoi w mieście z 20 alejami, tramwajami, światłami i rondami. Każdy przebieg jest taki sam, więc dwie wersje kodu porównuje się wprost. Skrypt podnosi sobie priorytet, bo bez tego Windows odsyła go na wolniejsze rdzenie i wynik skacze o połowę.

## Pierwsze przyspieszenie, sprzed 0.4

Core Ultra 7 265K, Node 24, mediana z trzech przebiegów na przemian, komputer zajęty też czym innym. Czasy w ms. Przed: `f395e99`.

| | 1000 pociągów, przed | po | 2000 pociągów, przed | po |
|---|---|---|---|---|
| Zwykła gra, średnio | 48,4 | **21,6** | 87,1 | 28,9 |
| Zwykła gra, 99% taktów | 106,7 | **49,0** | 177,6 | 65,5 |
| Zwykła gra, najdłuższy takt | 111,6 | 53,2 | 245,5 | 74,1 |
| Wszystkie pociągi ruszają naraz, najdłuższy | 503,7 | 132,7 | 941,0 | 229,3 |
| 500 graczy wraca w 4 s po restarcie, najdłuższy | 284,6 | 61,8 | 297,1 | 68,1 |
| 200 nowych w minutę, najdłuższy | 124,6 | 47,0 | 187,2 | 66,9 |
| Zapis do bazy | 62 w jednym takcie | 41, po 4 na takt | 80 w jednym takcie | 48, po 4 na takt |
| Start serwera, zanim wpuści graczy | 307 | 951 | 416 | 1136 |
| Wysyłka na gracza | 57,4 KB/s | 58,3 KB/s | 62,8 KB/s | 64,7 KB/s |

Przy 1000 pociągów cel jest osiągnięty, przy 2000 jeszcze nie. W jednym z późniejszych przebiegów trafił się pojedynczy takt 107 ms, razem z zapisem do bazy.

Najdroższe kroki przy 1000 pociągów, ms na takt:

| Krok | Przed | Po |
|---|---|---|
| `#flush`: opisy okolicy i paczki | 14,7 | 1,4 |
| `stepTrain` | 10,6 | 4,9 |
| `stepAccidents` | 7,2 | 1,2 |
| zapis | 4,1 | 2,3 |
| pakowanie wysyłki | 4,0 | 2,3 |

## Co przyspieszyło

- Pola mają znaki (`znaki.ts`): przejazd, most, pociąg, semafor. Pociąg patrzy raz przed siebie i pyta o semafor, poprzednika albo most dopiero, gdy taki znak tam jest.
- Pociągi, gracze, mosty, węzły i przystanki właściciela mają spisy, więc żaden z tych kroków nie przegląda całego świata.
- Opis kawałka mapy pakuje się raz, a dostają go wszyscy, którzy patrzą.
- Zapis idzie po kawałku, najwyżej 4 ms na takt, nadal jedną transakcją. Po awarii (nie po zwykłym restarcie) położenie ludzi i pojazdów może się cofnąć o około 10 sekund. Pieniądze i budowle o najwyżej 4 sekundy, dawniej o 2.
- Serwer przed otwarciem drzwi wczytuje okolice graczy z ostatniej doby.

Zasady gry są te same: 12 losowych światów po 6000 taktów dało w starym i nowym kodzie ten sam stan świata, te same wiadomości i ten sam ruch.

W 0.4.1 doszło:

- **Osobny wątek sieci** (`polaczenia.ts`). Gra oddaje mu raz na takt jedną paczkę, a on rozsyła ją graczom. Gdy nie nadąża, ruch leci rzadziej, nawet co czwarty takt, i wraca do zwykłego tempa, gdy zrobi się luźniej. Porządki w bazie też mają swój wątek (`porzadki.ts`).
- **Wejście do gry czeka w kolejce.** Na wpuszczanie idzie 25 ms z taktu, a grupka ośmiu osób dostaje jeden wspólny opis okolicy.
- **Długie szukanie idzie na raty**: trasy pociągów, dojazdy między przystankami, nowy teren, pasażerowie, misje, zakleszczenia i nawigacja graczy.
- **Pamięć tras ma limit** w polach, a mapa głębokości dla promów mieści się w bajcie na pole.
- **Tablica wyników** liczy się raz na 5 sekund dla wszystkich.

W 0.4.1 zasady też zostały te same: 12 losowych światów po 6000 taktów, w połowie z przebudową torów i ulic, dało ten sam stan, te same wiadomości i ten sam ruch. Do porównania cofnięto to, co zmieniło się celowo:

- robota rozłożona na takty dzieje się chwilę później,
- burzenie toru zatrzymuje tylko pociągi, które miały tędy jechać,
- prom z nowym kapitanem najpierw opuszcza rampę.

# Wydajność przeglądarki

Cel: 60 klatek na sekundę i żadnej klatki dłuższej niż około 32 ms, gdy okolica jest już wczytana.

## Jak zmierzyć

| Polecenie | Co robi |
|---|---|
| `node scripts/wielkie-miasto.ts miasto.db` | baza z wielkim miastem: aleje, tramwaje, ronda, łącznica, port i 340 osób |
| `npx vite build --outDir gra-nowa` | wersja do pomiaru; starą buduje się tak samo z jej kodu |
| `node scripts/plynnosc.mjs miasto.db gra-nowa` | sceny: centrum, otwarta mapa, lot nad miastem, jazda autem, kabina pociągu, port, rejs |
| `… --czekaj 25` | mierzy dopiero, gdy tłum się zejdzie i ubierze |
| `… --sceny panele,pora` | najdłuższa klatka po otwarciu panelu albo zmianie pogody |
| `… --profil`, `--profil-wejscia` | które funkcje zajmują klatkę i co było w najdłuższych |
| `… --sceny jazda --pamiec 20` | 20 minut jazdy w kółko i co zostaje w pamięci po każdym kursie |
| `… --cpu 4`, `--niska`, `--telefon` | wolniejszy procesor, niska jakość, ekran telefonu |

Na zajętym komputerze ta sama wersja potrafi wyjść o połowę gorzej. Dlatego stara i nowa chodzą na przemian, a w tabelach jest mediana.

## Otwarta mapa (0.14)

Mapa zasłania świat, a ten rysował się pod nią dalej w pełnym tempie, więc przesuwanie mapy szło tak samo ciężko jak lot nad miastem. Teraz pod otwartą mapą świat rysuje się rzadko (`POD_MAPA` w `game.ts`): co najmniej 250 ms od ostatniej klatki, a na słabym komputerze jeszcze rzadziej, bo przerwa rośnie razem z tym, ile taka klatka kosztuje. Kto prowadzi pojazd, temu świat rysuje się częściej. Stroiciel jakości w tym czasie nie działa, bo widziałby same wolne klatki.

Scena `mapa` w `plynnosc.mjs` zbliża i oddala otwartą mapę. Wielkie miasto, 120 osób, 1920×1080, procesor zwolniony cztery razy (`--cpu 4`), jeden przebieg na zajętym komputerze:

| | Przed | Po |
|---|---|---|
| Klatki na sekundę | 4,1 | **18,6** |
| Średnia klatka | 244 ms | 54 ms |
| 95% klatek poniżej | 287 ms | 92 ms |
| Centrum bez mapy, dla porównania | 4,3 kl./s | 4,6 kl./s |

## Wielkie miasto: 0.4 i 0.4.1

Miasto z `wielkie-miasto.ts`, 340 osób, 1920×1080, wysoka jakość, RTX 5080, Core Ultra 7 265K zajęty w 90% czymś innym. Mediana z trzech przebiegów na przemian, po 8 sekund, 10 sekund po wczytaniu okolicy.

| | Klatki na sekundę | 99% klatek poniżej | Najdłuższa klatka | Praca procesora na klatkę | Rysowania na klatkę |
|---|---|---|---|---|---|
| Centrum | 37 → **48** | 42 → 29 ms | 79 → 54 ms | 24 → 18 ms | 1478 → 1106 |
| Lot nad miastem | 30 → **42** | 50 → 38 ms | 62 → 54 ms | 31 → 21 ms | 3127 → 1492 |
| Jazda autem | 17 → **32** | 179 → 75 ms | 292 → 88 ms | 53 → 29 ms | 3070 → 1369 |
| Kabina pociągu | 28 → **42** | 100 → 62 ms | 254 → 75 ms | 33 → 22 ms | 3426 → 1423 |

| Wejście do gry w centrum | 0.4 | 0.4.1 |
|---|---|---|
| Świat widać po | 2,6 s | 1,6 s |
| Cała okolica stoi po | 16,1 s | 11,2 s |
| Najdłuższe zacięcie | 1749 ms | 575 ms |
| Dane świata w pamięci | 906 MB | 283 MB |

**Celu 60 klatek takie miasto na zajętym komputerze nie osiąga.** Gdy był mniej zajęty, wersja sprzed ostatnich poprawek miała 48 klatek w jeździe i 59 w centrum.

Najdłuższa klatka po otwarciu panelu albo zmianie pogody, gorszy z dwóch przebiegów:

| | 0.4 | 0.4.1 |
|---|---|---|
| Mapa świata | 167 ms | 100 ms |
| Sklep | 96 ms | 83 ms |
| Przystanki | 79 ms | 62 ms |
| Budynki | 92 ms | 58 ms |
| Pociągi | 67 ms | 46 ms |
| Nowości | 83 ms | 75 ms |
| Noc | 104 ms | 67 ms |
| Zima | 100 ms | 75 ms |
| Deszcz | 63 ms | 83 ms |

Zmierzch, dzień, burza, śnieg i mgła też wyszły lepiej. Deszcz wyszedł gorzej, choć praca procesora w tej klatce spadła z 55 do 33 ms. Z dwóch przebiegów nie widać, czy to przypadek.

### Słabszy sprzęt

Procesor zwolniony sztucznie, karta ta sama, więc prawdziwy telefon wyjdzie gorzej. Jeden przebieg na wersję.

| | Klatki w centrum | Klatki w jeździe | Okolica w centrum stoi po |
|---|---|---|---|
| Niska jakość, zwykły procesor | 37 → 57 | 25 → 36 | 14 → 11 s |
| Ekran telefonu, niska jakość, procesor 4 razy wolniejszy | 3 → 7 | 3 → 5 | 97 → 65 s |
| Wysoka jakość, procesor 4 razy wolniejszy | nie porównano | nie porównano | 95–105 → 77 s |
| Niska jakość, procesor 6 razy wolniejszy | nie porównano, teraz 3 | nie mierzono | nie porównano, teraz 195 s |

**W tak wielkim tłumie słaby komputer nadal nie daje grać**: to dalej kilka klatek na sekundę. Przy procesorze 6 razy wolniejszym obie wersje przekroczyły dwie minuty czekania, a z dłuższym limitem mierzona była tylko nowa.

Czas na budowanie okolicy rośnie z długością klatki. Ze stałą liczbą milisekund wolny komputer nie kończył budowania wcale.

### Pamięć

Auto jeździło w kółko przez miasto 16,5 minuty, 26 kursów, a po drodze otwierały się panele i zmieniała pogoda. Po pierwszym kursie gra trzymała 307 MB, po ostatnim 312 MB. Bufory, tekstury i elementy strony skakały w obie strony, bez wzrostu.

## Co przyspieszyło

- **Pamięć.** Kawałek mapy oddaje kopię danych, gdy karta już je ma.
- **Miasto na raty.** Warstwa kawałka (`streets`, `town`, `terrain`…) to generator: po każdym `yield` budowę można przerwać i dokończyć w następnej klatce. Na scenę trafia dopiero skończona.
- **Postacie w osobnym wątku.** Wygląd postaci lepi `lepiarz.ts`. Gracze i tłum mają osobne kolejki, więc pełny plac nie wstrzymuje pasażerów na peronie.
- **Shadery w tle.** `Stage.gotowy()` zamawia je wszystkie naraz, a pierwsza klatka czeka, aż karta skończy. Do tej chwili zostaje ekran startowy.
- **Rzeczy poza kadrem.** Domy i ulice leżą w grupach (`Plat`), które odpadają w całości, razem z cieniami, które i tak nie wpadłyby w kadr.
- **Trawa** sadzi się po trochu i tylko na polach, na których coś się zmieniło.
- **Mapa świata**: tory, granice, szczyty i linie autobusów dochodzą po kawałku. Do tego czasu widać poprzednie.
- **Trasa drogi na skos** pamięta cenę każdego kroku. Na 480 losowych trasach wyszła co do pola taka sama jak dawniej.

## O czym pamiętać

- Generator warstwy nie może nic zmieniać na scenie ani w świecie przed ostatnim `yield`. Budowa bywa porzucona w połowie.
- Własny materiał, który pojawia się dopiero w trakcie gry, trzeba zgłosić przez `zapowiedz()` ze `shadery.ts`, a gdy ma własny cień, to razem z nim. Inaczej jego shader zatrzyma klatkę. `plynnosc.mjs` wypisuje takie jako „shader skompilowany w trakcie”.
- To, co leży w `Plat`, nie może się ruszać. Koła i skrzydła obracają się w shaderze (`ruchome.ts`).
- Postać wchodzi na scenę dopiero, gdy `gotowa(look, 'gracz' | 'tlum')` odda `true`.

## Obraz

31 widoków z 0.4 i 0.4.1 zrobiono w tej samej chwili gry i odjęto od siebie: miasto i dom o różnej porze, z daleka, z oczu, dworzec, przystań, góry, tunel i 12 ujęć dookoła bez ludzi, żeby sprawdzić brzegi kadru. Domy i ulice są takie same. Różnią się trzy rzeczy:

- ludzie i zwierzęta stoją w trochę innej pozie, do 1,2% pikseli,
- **w największym mieście świeci więcej latarń**, do 2,6% pikseli. Dawniej część z nich nie mieściła się w limicie i zostawiała ciemne ulice,
- na krawędziach kilku cieni zostaje ziarno, do 0,3% pikseli, na oko niewidoczne.

## Czego tu nie ma

- Promów w ruchu i obrazu podczas obracania kamery nie porównano ze starą wersją.
- Nie było testu na prawdziwym telefonie ani dłuższego niż 17 minut.
- Napisy stacji rysują się także poza kadrem.
- Pierwszy dom nowego rodzaju potrafi zająć do 29 ms, a dymiące kominy dużego miasta 84 ms.
- Portrety, dźwięk i trzy osobne obrazy 3D na starcie nadal zatrzymują pierwsze klatki, razem na kilkaset milisekund.
- Program do pobrania nie schudł. Doszło 152 kB na wątek, który lepi postacie.
