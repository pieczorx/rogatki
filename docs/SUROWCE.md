# Surowce: magazyny, pociągi towarowe, ciężarówki i budowy

Od wersji 0.5 towar jest w konkretnym miejscu. Kopalnia sypie go na plac, pojazdy wożą go do hut i magazynów, a na budowę przyjeżdża ciężarówką, tym drożej, im dalej. Wspólne typy i wzory są w `shared/surowce.ts`.

Gracz ma zrozumieć jedno zdanie: **co stoi do 7 pól od przystanku, samo się z nim wymienia.** Resztę gra robi za niego, a każdy przestój ma powód napisany po ludzku.

## Droga towaru

1. **Kopalnia i fabryka** mają plac na `PLAC` sztuk każdego towaru. Pełny plac zatrzymuje pracę. Towar da się wziąć z placu ręką: do plecaka, wózka i bagażnika auta (czynność `wez-towar`), a odłożyć w magazynie (`do-skladu`).
2. **Węzeł** to przystanek z rampą i wszystko do `ZASIEG_WEZLA` pól od niego: zakłady, magazyny i przystanki innych linii. W węźle towar przechodzi sam, w skończonym tempie, w tej kolejności: zakład, który go potrzebuje, potem magazyn właściciela, na końcu rampa. Huta obok kopalni nie potrzebuje więc pociągu, a tor przy nabrzeżu sam przeładowuje na statek.
3. **Pojazd** (pociąg towarowy, ciężarówka, statek z ładownią) wozi między węzłami. Sam wie, co zabrać i gdzie zostawić.
4. **Magazyn** zbiera zapas. Z magazynów wyjeżdżają dostawy na budowy.

## Skąd pojazd wie, co wieźć

Dla każdego towaru liczy się, ile przejazdów dzieli węzeł od najbliższego odbiorcy, po kursach pojazdów tego właściciela. Pojazd ładuje towar tylko wtedy, gdy któryś następny przystanek kursu jest **bliżej odbiorcy**, i wyładowuje na najlepszym z nich. Dzięki temu łańcuch kopalnia, pociąg, nabrzeże, statek, nabrzeże, pociąg, huta działa bez żadnych ustawień.

Odbiorcy od najważniejszego:

1. zakład, któremu brakuje surowca,
2. magazyn, w którym jest miejsce do limitu; między dwoma magazynami towar płynie tam, gdzie jest go procentowo mniej, i staje przy różnicy poniżej 10 punktów,
3. miejscowość, która to kupi (jak dotąd: wyroby, opał, towary krain). Na sprzedaż idzie tylko to, co jest ponad zapas magazynu.

Surowiec, na który czeka zakład na tej samej trasie, nigdy nie trafia do magazynu ani na sprzedaż przed nim. Mieszany skład wozi w różnych wagonach różne towary, a przy wyborze pierwszeństwo ma to, czego odbiorcy brakuje najbardziej, a nie to, czego leży najwięcej.

Gracz może to zmienić na każdym przystanku kursu (`Postoj`): wybrać towary, zabronić wyładunku albo kazać czekać na pełny skład.

## Pieniądze

- Dowóz surowca do zakładu i sprzedaż miejscowości płacą tak jak przed 0.5. Przewóz do własnego magazynu nic nie płaci: zysk jest potem, na budowie albo ze sprzedaży.
- Pociąg wozi najtaniej. Ciężarówka bierze mniej i płaci za paliwo od każdego pola, więc opłaca się tam, gdzie nie warto kłaść toru. Statek wozi najwięcej i najwolniej.
- Dostawa na budowę kosztuje `kosztDostawy` i trwa `czasDostawy`, liczone od magazynu. Materiały zamawiają się same przy zakupie, najpierw ze składu podręcznego, potem z najbliższych magazynów, a czego brakuje, to z drogiej hurtowni. Wszystko widać na wycenie przed kliknięciem, a serwer nie weźmie więcej, niż było na ekranie.

## Budowy

- Każdy budynek ma czas budowy: `czasRoboty` albo dłużej, gdy materiały jadą z daleka. Do tego czasu stoi rusztowanie, nikt tu nie mieszka i nic nie zarabia. Budowa rośnie na oczach: fundament, mury, dach.
- Przebudowa (`Budowa.z`) nikogo nie wyprowadza: stary budynek działa, dopóki nowy nie jest gotowy.
- Budynki od poziomu 4 potrzebują desek, cegieł albo stali. O wartość tych materiałów spadła ich cena.
- Zburzenie budowy oddaje pieniądze, a materiały, które już dojechały albo jadą, wracają do składu podręcznego albo magazynu.

## Stare światy

- `Player.depot` to skład podręczny. Zostaje w nim wszystko, co było. Kto ma Meblościan albo postawi pierwszy magazyn, temu nadwyżka ponad `PODRECZNY` przenosi się tam sama.
- Dawny przełącznik „Zwożą do składu” (`hoard`) znika. Kto go miał, a nie ma magazynu, temu towar trafia do składu podręcznego do `PODRECZNY` sztuk.
- Stacje kolejowe i przystanie przyjmują towar jak dotąd, bez przebudowy (`rampaOf`). Budynki bez `budowa` są gotowe.

## Towar, który widać

- `render/models/sklady.ts` mówi, gdzie na którym budynku i rampie leżą sterty, hałdy i słupki, które bramy się zapalają i jakie stoją maszyny. Nowy magazyn dostaje tam wpis, a w `zapas.ts` (`NA_ZDJECIU`) towary na obrazek. Pilnuje tego `tests/sklady.test.ts`.
- `render/zapasy.ts` rysuje to w grze z `BuildingInfo.stock` i `StationInfo.cargo`. Zmiana zapasu nie przebudowuje kawałka świata, a po zmianie na rampie maszyny pracują jeszcze kilka sekund.
- Wygląd każdego towaru na wagonie, ciężarówce i na placu jest w `render/vehicles/ladunki.ts`, a w ładowniach statków w `render/statki/ladownie.ts`. Nowy towar potrzebuje koloru i sztuki w `ladunki.ts`.
- Podgląd: `/studio/swiat.html?grupa=magazyny&zapas=0.7`, `/studio/pojazdy.html?klasa=ciezarowka&ladunek=1&stany=0.2,0.6,1&towar=deski` i makieta z `towary=0.7&ruch=1&przy=192,398`.

## Nowe rzeczy

| Rodzaj | Numery |
|---|---|
| Towary | `deski`, `cegly`, `maszyny` |
| Zakłady | `traczka` (drewno na deski), `cegielnia` (węgiel na cegły), `maszynownia` (stal i deski na maszyny) |
| Magazyny | `plac-skladowy`, `halda`, `silos`, `chlodnia`, `sejf`, `hala-magazyn`, `magazyn` (Meblościan), `magazyn-port`, `centrum-log` |
| Przystanki kolejowe | `rail-rampa` (jest od 0.4), `rail-ladownia`, `rail-terminal` |
| Przystanki uliczne | `bus-rampa`, `bus-baza` |
| Nabrzeża | `woda-nabrzeze`, `woda-kontenery` |
| Ciężarówki | klasa `ciezarowka` w `catalog/ciezarowki.ts`, warstwa `bus` |
| Wagony | klasa `towarowy` w `catalog/vehicles.ts` |
