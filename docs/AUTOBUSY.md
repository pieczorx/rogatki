# Autobusy, trolejbusy, druty i zajezdnie

Autobus to `Train` z `layer: 'bus'`. Zapis, właściciel, skład, kurs, kierowca, pasażerowie, bilety, panel, lista, zamówienia i laweta są te same co dla pociągu, a własny ma tylko ruch. Umowy wspólne dla wszystkich linii są w [LINIE.md](LINIE.md), a pasy ruchu w [DROGI.md](DROGI.md).

## Ruch

- `motion.szlak` to łańcuch kawałków drogi (`shared/szlak.ts`): odcinki z `shared/pasy.ts` i ręcznie dosztukowane zjazdy do zatoki, omijania i nawroty. Klient liczy położenie tym samym `advance` co serwer, więc w sieć idą tylko zmiany: nowy odcinek, prędkość i postój.
- Drogi szuka `Nawigacja` (`shared/nawigacja.ts`): najszybsza po pasach, w których wolno jechać. Skręt w lewo, nawrót i każde skrzyżowanie kosztują dodatkowo, a buspas jest tańszy od zwykłego pasa. Szuka się po rozwidleniach, a nie po polach. Wynik do tego samego przystanku jest pamiętany, a na jeden takt przypada stały budżet szukania, więc wielkie miasto rozkłada pracę na kilka taktów.
- Zasięg kursu liczy się po tych samych pasach (`Dojazdy` w `sim/dojazdy.ts`), a nie po polach: do przystanku za ulicą jednokierunkową nie da się dojechać pod prąd.
- `sim/autobusy.ts` pilnuje reszty: światła, pierwszeństwo, przejazdy z rogatkami, tramwaj na jezdni, odstęp, omijanie stojących i ludzie na jezdni. Zawraca się na rondzie albo dookoła kwartału, a w miejscu tylko na ślepym końcu.
- Nic nie stoi wiecznie. Zaparkowane auto po chwili przestawiają pasażerowie: `naUboczu` z `sim/ubocze.ts` szuka miejsca poza jezdnią, torem i przystankiem, żeby nie zawadzało też następnym, a szyny w jezdni zwalnia ten sam kod. Dwa autobusy, które czekają na siebie, w końcu się przeciskają. Pilnują tego losowe miasta w `tests/autobusy.test.ts`: rondo, skosy, widełki, jednokierunkowe i trzydzieści autobusów przez dziesięć minut.
- Ulicę wolno przebudować także pod autobusem, byle nie zburzyć. Gdy pas pod kołami znika, stojący autobus sam przesiada się na najbliższy w tę samą stronę (`naNowyPas`), a z placu zajezdni dostaje nowy wyjazd. Działa to też bez kierowcy, bo bez pasa pod kołami nie da się nawet ułożyć kursu.
- Rogatka na wiadukcie nie obchodzi nikogo, kto jedzie górą: `zaRogatka` pyta o poziom, na którym jest autobus. Przed mostem zwodzonym autobus hamuje z dzwonkiem, a gdy utknie na przęśle, po 7 s mostowy go przestawia ([PROMY.md](PROMY.md#mosty-a-statki)).
- Gracz prowadzi sam: gaz i hamulec, a kierunek na skrzyżowaniu wybiera skrętem. Do zatoki sam nie zjeżdża, staje przy niej na pasie.

## Przystanek

- Miejsca postoju daje `miejscaPrzystanku` z `shared/nawigacja.ts`: osobno dla każdej strony ulicy. `axis` to kierunek jazdy przy tym krawężniku, a `side` zawsze `turn(axis, 2)`.
- Zatoka (`StopType.zatoka`) odsuwa autobus o `W_ZATOCE`. Kto z niej wyjeżdża, ma pierwszeństwo: autobusy ustępują w `wraca`, a auta z tła widzą przeszkodę kawałek przed nim.
- Na żądanie (`omija`) kierowca przejeżdża, gdy nikt nie wsiada ani nie wysiada.

## Trolejbus i druty

- Sieć to bit 4 warstwy `wire` (`DRUT_ULICY`), a bity 1 i 2 należą do kolei. Pisze się tylko przez `world.setDrut(x, y, bit, on)`: `setTile('wire', …)` skasowałby cudzy drut na tym samym polu.
- Właściciela drutu trzyma osobna tablica kawałka, zapisywana pod bitem 7 flag. Zapis bez niej znaczy, że drutów nie ma.
- `planujSiec` i `planujZdjecie` z `shared/siec.ts` liczą to samo na serwerze i w podglądzie. Wiesza się całe płyty, więc skrzyżowanie i aleja dostają druty nad każdym pasem naraz.
- Ulice są wspólne, więc wieszać wolno nad każdą, a zdjąć tylko swoje albo znad własnej drogi. Z drutów korzysta każdy.
- Drut wisi na wysokości `SIEC`, pod wiaduktem i w tunelu też się mieści. Słupy, wysięgniki i odciągi między kamienicami rysuje `render/siec.ts`, serwer o nich nie wie.
- `Vehicle.bateria` to liczba pól bez drutu. Kurs sprawdza dziury w sieci przed zatrudnieniem kierowcy, a postój bez prądu ma `rada: 'siec'` i miejsce, w którym drutów brakuje.

## Zajezdnie i ceny

- `shared/zajezdnie.ts` mówi, co się w której kupuje, ile ma stanowisk i ile kosztuje dowóz na zwykły przystanek (`dowoz`). Cenę dla gracza liczy zawsze `cenaPojazdu`, także na stronie.
- Czynność `kup-pociag` ma `station` albo `depot`. Z placu wyjeżdża się na ulicę przed bramą, więc zajezdnia staje placem do jezdni, a zburzyć da się dopiero pusty plac.
- Cena autobusu wychodzi z tego, co umie (`cena` w `catalog/autobusy.ts`). `tests/ceny.test.ts` pilnuje, żeby tramwaj nie był droższy od podobnego pociągu, a autobus nie zarabiał szybciej od kolei.
- Dodatki (`cechy`) są w `shared/cechy.ts`. Liczby i zdania stoją obok siebie, więc sklep mówi dokładnie to, co liczy serwer.

## Rysunek

- Modele są w `render/vehicles/autobusy.ts`, po jednej funkcji na rodzaj nadwozia. Światła, pałąki i drzwi porusza shader z jednego opisu na człon, więc sto autobusów to tyle rysowania co sto wagonów.
- `Traffic` dostaje autobusy jako `zawady` i ich najbliższe odcinki (`drogiAutobusow`). Autobus nie czeka na auta z tła, to one zwalniają, ustępują albo znikają, zanim się otrą.
- Dekoracyjnego autobusu nie ma tam, gdzie widać prawdziwy.
- Mapa rysuje własne linie ulicami, każdą innym kolorem (`ui/linieAutobusow.ts`). To skrót z zapamiętanych ulic, a nie trasa z serwera.

## Nowy autobus

1. Wpis w `catalog/autobusy.ts`, a polski z konkretnego miasta albo PKS-u w `catalog/autobusy-miast.ts`: nazwa z żartem, prawdziwy typ w `model`, kraj w `country`, dodatki w `cechy`. Miasto poznaje się po barwach, więc zwykle wystarczy `look` na gotowej bryle.
2. Angielskie teksty w `i18n/en/autobusy.ts` albo w pliku swojej wersji.
3. `node scripts/obrazki-bazy.mjs autobusy` albo `trolejbusy` przy działającej grze.

Resztę (sklep, bazę na stronie, budżet trójkątów) biorą i sprawdzają testy.
