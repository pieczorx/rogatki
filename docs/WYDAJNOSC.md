# Wydajność serwera

Serwer liczy świat 10 razy na sekundę, więc na jeden takt ma 100 ms. Cel przy 1000 graczy: średnio do 25 ms, 99% taktów do 60 ms i żaden powyżej 250 ms.

## Jak zmierzyć

| Polecenie | Co mierzy |
|---|---|
| `npm run takt` | sam serwer bez sieci: 1000 graczy i 1000 pociągów, około 40 sekund, z podziałem na kroki |
| `npm run takt -- 1000 2000` | to samo przy dwóch pociągach na gracza |
| `npm run takt -- 1000 --pamiec` | pamięć przez 10 minut gry w przyspieszeniu |
| `npm run obciazenie -- 1000 1000 20` | prawdziwe połączenia |

W pomiarze większość ludzi chodzi, co ósmy jedzie pociągiem, a co dwunasty prowadzi auto. Co czwarty stoi w mieście z 20 alejami, tramwajami, światłami i rondami. Każdy przebieg jest taki sam, więc dwie wersje kodu porównuje się wprost. Skrypt podnosi sobie priorytet, bo bez tego Windows odsyła go na wolniejsze rdzenie i wynik skacze o połowę.

## Przed i po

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

### Prawdziwe połączenia

1000 graczy w jednej wsi, 1000 pociągów, zwykły priorytet: średnio 32 ms, 99% taktów poniżej 64–70 ms, najgorszy 90 ms, 134 KB/s na gracza. **Tu cel nie jest osiągnięty.** W profilu gra zajmuje 13 ms, a 22 ms wysyłka, z czego 17 ms to samo oddawanie paczek systemowi: tysiąc zapisów do gniazd w każdym takcie. Następny krok to przeniesienie gniazd do osobnego procesu albo wątku. Pomiar jest z Windowsa, na Linuksie tego nie sprawdzano.

### Pamięć

Sterta po 10 minutach gry 1000 osób: 58 → 65 MB. Przez 40 minut gry 300 osób przybyło 8 MB, a w starym kodzie 7 MB. Rosną odkryte działki, miasta i domy, czyli sam świat.

## Co przyspieszyło

- Pola mają znaki (`znaki.ts`): przejazd, most, pociąg, semafor. Pociąg patrzy raz przed siebie i pyta o semafor, poprzednika albo most dopiero, gdy taki znak tam jest.
- Pociągi, gracze, mosty, węzły i przystanki właściciela mają spisy, więc żaden z tych kroków nie przegląda całego świata.
- Opis kawałka mapy pakuje się raz, a dostają go wszyscy, którzy patrzą.
- Zapis idzie po kawałku, najwyżej 4 ms na takt, nadal jedną transakcją. Po awarii (nie po zwykłym restarcie) położenie ludzi i pojazdów może się cofnąć o około 10 sekund. Pieniądze i budowle o najwyżej 4 sekundy, dawniej o 2.
- Serwer przed otwarciem drzwi wczytuje okolice graczy z ostatniej doby.

Zasady gry są te same: 12 losowych światów po 6000 taktów dało w starym i nowym kodzie ten sam stan świata, te same wiadomości i ten sam ruch.