# Transport z bliska: tragarze i taśmy

Od wersji 0.11.9 towar nigdy nie przechodzi sam. Z kopalni na rampę i z rampy do huty ktoś go niesie albo coś go wiezie, i to widać na mapie. Daleko wożą pojazdy, a skąd wiedzą, co zabrać, mówi [SUROWCE.md](SUROWCE.md).

Trzy zasady, których pilnuje cały kod:

1. **Bez ustawiania działa rozsądnie.** Trasa bez wybranych towarów sama wie, co nosić. Filtr i „ile ma zostać” są dla tych, którzy chcą inaczej.
2. **Każda sztuka jest w jednym miejscu:** na placu, w magazynie, na rampie, w wagonie albo w drodze. Nic nie ginie i nic się nie mnoży, także po zwykłym wyłączeniu serwera.
3. **Każdy przestój ma powód** napisany po ludzku i widoczny przy trasie.

## Co jest czym

Końcem połączenia jest budynek z towarem (`maTransport`: kopalnia, fabryka, magazyn, targ, dystrybutor na benzynę, smażalnia) albo przystanek z rampą (`maRampe`). Mają wspólną numerację, więc `z` i `do` to po prostu numery.

**Tragarze** to `Tragarze` w `world.tragarze`: skąd, dokąd, ilu, towary i `zostaw`. Trasa jest jednokierunkowa, więc ruch w obie strony to dwie trasy.

- Chodzą najdalej `PROMIEN_TRAGARZA` pól, licząc od ściany do ściany (`odstep`). Po wodzie nie chodzą: z budynku na morzu sięgają tylko na jego pirs (`zasiegTragarzy`). Na trasie pracuje najwyżej `MAX_TRAGARZY`.
- Jeden bierze `UDZWIG` sztuk. Gdy towaru jest mniej, czeka chwilę na pełny wózek, a potem idzie z tym, co jest.
- Płaci się za przeniesione sztuki: `cenaNoszenia(pol, n)`, gdzie `pol` to odległość od ściany do ściany, a nie długość drogi. Objazd nic nie dopłaca, tylko trwa dłużej. Rachunek przychodzi co kilka sekund w kategorii `tragarze`.
- Przy budynku na morzu zatrudniają się sami, gdy tylko stanie jego pirs (`obsluzPirs`, [PALIWO.md](PALIWO.md#pirs)). Dystrybutory stojące razem mają wspólny zbiornik, więc wystarczy trasa do jednego z nich.
- Stają, gdy brakuje pieniędzy, i idą do domu, gdy właściciela nie ma dłużej niż 8 godzin (`g.isActive`), tak jak maszyniści. Pod jego nieobecność biorą mniej o tyle samo, o ile mniej zarabia reszta (`nadzor`).

**Taśma** to pola `Tasma` w `world.tasmy`. Każde ma maskę połączeń `m`, zawsze w cztery strony, i listę bramek.

- Ma dwa pasy, więc wozi w obie strony. Od bramki do bramki najwyżej `MAX_TASMY` pól.
- **Bramka** siedzi w ścianie: `dir` mówi, po której stronie pola stoi budynek. `wy` zabiera z budynku, a `we` do niego wkłada, i jedna bramka może mieć oba. Filtr jest na obu końcach, `zostaw` tylko na wyjściu.
- Na rozgałęzionej taśmie każde wyjście łączy się z każdym wejściem, do którego da się dojechać. Towar wybiera odbiorcę tak samo, jak przy tragarzach.
- Podłoże (`podlozeTasmy`) wynika z tego, co leży na wierzchu: `ziemia`, `krata` w chodniku albo `przepust` pod jezdnią i torem. Nie zapisuje się, więc zmienia się samo, gdy ktoś położy nad taśmą drogę. Przepust biegnie prosto i ma najwyżej `MAX_PRZEPUST` pól z rzędu.
- Nad prostą taśmą wolno położyć tor albo jezdnię, a nad zakrętem i rozjazdem nie. Domu ani peronu nie postawi się nad żadną (`tasmaZawadza`). Nowa budowla, która zajmuje pola, musi o to zapytać.
- Jedna taśma ze wszystkimi odnogami ma najwyżej `MAX_BRAMEK` bramek, bo każde wyjście łączy się z każdym wejściem.
- Płaci się raz: `CENA_TASMY`, `CENA_PRZEPUSTU` i `CENA_BRAMKI`. Zdjęcie oddaje `REFUND` ceny (`zwrotTasmy`), a przepust tyle, co zwykłe pole. Podłoże zmienia się samo, więc droga położona na taniej taśmie podnosiłaby jej zwrot i dałoby się na tym zarabiać.

## Kto komu może nosić

`wolnoNosic(g, kto, zrodlo, cel)` w `sim/wezel.ts` to jedyne miejsce, które o tym mówi:

- zabierać wolno ze swojego, ze znajomego za zgodą (`moze`) i z budynku gminy,
- zanosić wolno na każdą rampę i do każdego zakładu, tak samo jak pociągiem, a do magazynu tylko do swojego i za zgodą,
- z cudzej rampy wolno nosić tylko do zakładu, bo po to towar tam leży.

Kto kupi ziemię z budynkiem albo przystankiem, przejmuje jego tragarzy (`giveTragarzy`), o ile wolno mu chodzić na drugi koniec. Inaczej zostają przy poprzednim szefie. Kto nie ma już wstępu, bo właściciel cofnął zgodę, tego ludzie odchodzą (`posprzataj`), a właściciel niczego za nich nie płaci. Dlatego każda zmiana zgód podbija `wezlyVersion`.

## Jak zapada decyzja

Raz na sekundę `stepTransport` w `sim/transport.ts`:

1. Oddaje towar, który właśnie doszedł. Gdy na miejscu nie ma już gdzie go położyć, wraca on tam, skąd wyszedł, a w ostateczności do właściciela (`odloz`).
2. Gdy zmieniła się zabudowa (`World.wezlyVersion`), sprząta: zwalnia tragarzy bez drugiego końca i chowa trasy, których już nie ma.
3. Dla każdego miejsca pyta jego połączenia, czego chce drugi koniec (`chce`), i układa odpowiedzi od najpilniejszej, a przy równych od bliższej.
4. Wysyła tyle, na ile starcza towaru (`doZabrania`), ludzi albo miejsca na taśmie i przepustowości bramy magazynu. Towar, po który ktoś pilniejszy zaraz wróci, jest dla mniej pilnych nietykalny.

Kolejność jest ta sama co u pojazdów, czyli `Klasa` z `sim/odbiorcy.ts`. Zakład bez surowca jest zawsze pierwszy. Na rampę idzie to, na co jakiś pojazd ma plan (`wywoz`), a z rampy do magazynu to, czego żaden pojazd nie weźmie. Kopalnia, której wyrobu nikt nie chce, i tak wynosi go na rampę, żeby praca nie stanęła. Magazyn niczego bez potrzeby nie wystawia.

Towar wskazany w filtrze (`wskazany`) pomija to rozumowanie: idzie, dopóki na drugim końcu jest miejsce. Wyjątkiem są połączenia w przeciwne strony, bo ten sam węgiel krążyłby wtedy w kółko: drugiej takiej trasy tragarzy serwer nie przyjmie, a na taśmach wraca zwykłe rozumowanie.

Wszystko, co ktoś już niesie, liczy się tak, jakby tam leżało (`idzieDo`). Bez tego dziesięciu tragarzy szłoby z tym samym na ostatnie wolne miejsce.

## Mapa połączeń

`okolicaOf(g)` w `sim/wezel.ts` zamienia tragarzy i taśmy na listę `Polaczenie`: skąd, dokąd, filtry i długość. Liczy się raz na każdą zmianę `wezlyVersion`, więc kto zmienia coś, od czego zależą połączenia, ten musi ją podbić. Robią to już `addTragarze`, `removeTragarze`, `putTasma`, `removeTasma`, `giveBuilding` i wszystko, co stawia, przebudowuje albo burzy przystanek, zakład i magazyn.

**Węzeł** to przystanek z rampą i wszystko, z czym jest połączony. `dlaTowaru(w, goods)` mówi, kto przy nim bierze i daje ten jeden towar, już po filtrach. Od tego zależą plany pojazdów, więc trasa z rampy do huty sprawia, że pociąg zacznie wozić tam rudę i dostanie za nią zapłatę.

## Towar w drodze

Serwer nie przesuwa tragarzy co takt. Zna chwilę wyjścia i chwilę dojścia (`Ladunek` w `sim/przewozy.ts`), a resztę liczy przeglądarka tymi samymi wzorami z `shared/transport.ts` (`czasDrogi`, `naDrodze`).

| Wiadomość | Kiedy | Co niesie |
|---|---|---|
| `przewoz` | pierwszy ładunek na trasie i każda zmiana drogi | numer, rodzaj, droga pole po polu |
| `ruszyly` | raz na sekundę, jedna na kawałek mapy | trasa, towar, sztuki, chwila wyjścia |
| `bez-przewozu` | trasa zniknęła | numer |
| `tasmy`, `bez-tasm` | taśma się zmieniła | pola |

- Tragarze mają numer swojej trasy, a każda para bramek liczbę ujemną, która nie zmienia się aż do wyłączenia serwera.
- Pierwsze i ostatnie pole drogi leży w ścianie, więc towar wychodzi i znika w drzwiach.
- Droga zmieniona w trakcie ma ten sam numer, a klient zaczyna ją od nowa. Gdy tragarze obchodzą nową przeszkodę, to, co już nieśli, dochodzi o swojej porze. Gdy gracz zmienia końce trasy albo przebudowuje taśmę, towar z drogi wraca tam, skąd wyszedł.
- Na taśmie pojemniki nie wjeżdżają w siebie: `wjazd` zajmuje im z góry szczelinę na każdym polu i pasie, a rozjazd w całości.
- Nic z tego nie trafia do bazy. Przed wyłączeniem serwera `dowiezWszystko` oddaje cały towar na miejsce. Gdy serwer padnie nagle, przepada tylko to, co akurat było w drodze.

## Którędy chodzą

`znajdzDroge` w `sim/sciezki.ts` szuka po pojedynczych polach, najchętniej chodnikiem, potem po trawie i jezdni, a najmniej chętnie przez tory. Przez wodę nie przejdzie, chyba że mostem z drogą, a z wózkiem nie przeciśnie się na skos przy rogu. Przez budynki i perony też nie, ale gdy innej drogi nie ma, szuka drugi raz i wtedy przechodzi przez te, które należą do szefa albo kogoś, kto go wpuszcza (`przezSwoje`). Dawny zasięg przenikał ściany, więc gracze pobudowali zakłady bez jednego wolnego pola dookoła, a po aktualizacji nie mogły stanąć. Obchodzi przeszkody do `OBEJSCIE` pól w bok, a droga ma najwyżej `NAJDALEJ` pól. Gdy dwa budynki stoją ściana w ścianę i nie ma między nimi innej drogi, towar przechodzi przez wspólne drzwi.

Gotowa droga zapisuje się przy trasie (`Tragarze.droga`). Co kilka sekund serwer sprawdza, czy nikt niczego na niej nie postawił, a szukanie nowych ma wspólny budżet w milisekundach na sekundę, więc wielka przebudowa nie zatrzyma taktu. Właściciele dostają ten czas na zmianę (`szukajDrog`), więc setki zagrodzonych tras jednej osoby nie wstrzymają cudzych.

## Czynności

| Czynność | Co robi |
|---|---|
| `transport` | oddaje `StanTransportu` jednego miejsca: trasy, bramki, sąsiadów i rady |
| `tragarze` | zatrudnia, a z `id` zmienia istniejącą trasę; `towary: null` znaczy, że gra sama wie |
| `zwolnij-tragarzy` | zwalnia całą trasę |
| `zwolnij-wszystkich` | zwalnia własnych tragarzy ze wszystkich tras przy tym miejscu, a z `trasy` tylko z tych; `cofam: true` to „Cofnij” po „Podłącz, co trzeba” |
| `podlacz` | zakłada wszystkie trasy z `rady`, czyli to, co robi przycisk „Podłącz, co trzeba”, i oddaje ich numery; `zwolnieni: true` przywraca te, z których gracz sam zwolnił ludzi |
| `tasma`, `zburz-tasme` | kładzie taśmę po podanych polach i ją zdejmuje |
| `bramka` | ustawia bramkę, dostawia nową albo zdejmuje (`null`) |

Kogo gracz sam zwolnił, tego `sim/odprawieni.ts` pamięta przy postaci (`Player.odprawieni`, pary miejsc), więc „Podłącz, co trzeba” nie zatrudnia go od nowa. Zapomina, gdy gracz zatrudni go znowu albo gdy zniknie któryś koniec trasy. „Cofnij” niczego nie zapamiętuje, bo to była pomyłka.

Taśmę układa przeglądarka (`ulozTasme`), a serwer sprawdza gotową ścieżkę tą samą funkcją, z której korzysta podgląd (`planujTasme`). Dlatego cena i powód odmowy są zawsze takie same.

Tras i bramek wolno mieć tyle, ile mówi `transportLimit`, a pól taśm `beltLimit`, oba w `shared/limity.ts` i oba rosną z poziomem. Jedna osoba robi najwyżej kilka takich zmian na sekundę, bo każda unieważnia całą mapę połączeń.

## Stare światy

Do wersji 0.11 towar sam przechodził między tym, co stało do 7 pól od siebie. `przeniesZasieg` w `sim/trasy.ts` zamienia każde używane połączenie na trasę tragarzy, raz w życiu świata (znak `tragarze-za-zasieg`), a właściciel dostaje o tym wiadomość. Rampy, na których nic nie staje, liczą się tylko wtedy, gdy nie ma żadnej innej. Dawne odległości zostały w `shared/wezel.ts` i służą już tylko do tego.

## Gdzie co jest

| Plik | Co robi |
|---|---|
| `shared/transport.ts` | liczby i wzory tragarzy i taśm, typy wspólne dla serwera, sieci i paneli |
| `shared/tasmy.ts` | gdzie wolno położyć taśmę, ile kosztuje, układanie trasy dla narzędzia |
| `shared/poleTasmy.ts` | jedno pole taśmy i to, czy zawadza torom, drogom i domom; osobno, żeby reguły torów nie wczytywały całej taśmy |
| `sim/transport.ts` | kto czego chce i kto rusza, zapłata, liczniki z ostatniej minuty |
| `sim/trasy.ts` | co da się nosić między dwoma miejscami, rady dla „Podłącz, co trzeba”, tragarze dla starych światów |
| `sim/transport-panel.ts` | lista „Transport” w panelu i powody przestoju (`czemuStoi`) |
| `sim/przewozy.ts` | towar w drodze i wiadomości o nim |
| `sim/sciezki.ts` | drogi tragarzy |
| `sim/wezel.ts` | mapa połączeń, węzły, `wolnoNosic` |
| `do/transport.ts` | czynności gracza: zatrudnianie, taśmy, bramki |
| `client/transport.ts` | co klient wie bez pytania: kto jest w zasięgu i co jest połączone |
| `client/plany/tasma.ts` | podgląd taśmy pod kursorem |
| `client/ui/transport/` | sekcja „Transport” w panelu budynku i przystanku |
| `client/render/` | tragarze, pojemniki i taśmy na mapie |

## Nowa rzecz, która ma towar

- Budynek z `makes`, `needs` albo `magazyn` i przystanek z `rampa` mają transport od razu, bez żadnego wpisu.
- Nowy sposób, w jaki towar znika z miejsca albo się w nim pojawia, musi brać pod uwagę `idzieDo`, inaczej zabraknie miejsca dla tego, co już idzie.
- Nowa droga, którą idzie towar, musi przekazać dalej jego znaki, także `zaplacone` i `zaliczone`. Dlaczego, mówi [SUROWCE.md](SUROWCE.md).
- Nowy powód przestoju to zdanie w `czemuStoi`, a nie ikonka. Ma mówić, co zrobić.
