# Surowce: magazyny, pociągi towarowe, ciężarówki i budowy

Od wersji 0.5 towar jest w konkretnym miejscu. Kopalnia sypie go na plac, pojazdy wożą go do hut i magazynów, a na budowę przyjeżdża ciężarówką, tym drożej, im dalej. Wspólne typy i wzory są w `shared/surowce.ts`. Od wersji 0.11.9 nic nie przechodzi samo: z bliska noszą tragarze albo wozi taśma, a cała reszta tego pliku zakłada, że ktoś to robi. Ich zasady są w [TRANSPORT.md](TRANSPORT.md).

Gracz ma zrozumieć jedno zdanie: **daleko wozi pojazd, a z bliska nosi tragarz albo wozi taśma.** Resztę gra robi za niego, a każdy przestój ma powód napisany po ludzku.

## Droga towaru

1. **Kopalnia i fabryka** mają plac na `PLAC` sztuk każdego towaru. Pełny plac zatrzymuje pracę. Towar da się wziąć z placu ręką: do plecaka, wózka i bagażnika auta (czynność `wez-towar`), a odłożyć w magazynie (`do-skladu`). Swoje i towar kogoś, kto dał zgodę (`zgody.ts`), bierze się za darmo, a cudzego nie bierze się wcale. Z daleka nie da się nic.
2. **Tragarze i taśmy** ([TRANSPORT.md](TRANSPORT.md)) łączą dwa miejsca: zakład, magazyn, targ albo przystanek z rampą. Najpierw dostaje zakład, który towaru potrzebuje, potem magazyn, na końcu rampa. Huta połączona z kopalnią nie potrzebuje więc pociągu, a z toru na nabrzeże towar przenosi się tak samo.
3. **Węzeł** to przystanek z rampą i wszystko, z czym łączą go tragarze i taśmy. Odległość nic nie znaczy: huta tuż przy rampie, do której nikt nie nosi, do węzła nie należy.
4. **Pojazd** (pociąg towarowy, ciężarówka, statek z ładownią) wozi między węzłami. Sam wie, co zabrać i gdzie zostawić.
5. **Magazyn** zbiera zapas. Z magazynów wyjeżdżają dostawy na budowy.

Stacja paliw i smażalnia to też zakłady: dystrybutor zużywa paliwo, a smażalnia ryby, więc towar trafia do nich tymi samymi drogami. Zamiast placu dystrybutor ma zbiornik (`placOf`). Ropa, paliwo, ryby i paprykarz są opisane w [PALIWO.md](PALIWO.md).

## Skąd pojazd wie, co wieźć

Dla każdego towaru liczy się, ile przejazdów dzieli węzeł od najbliższego odbiorcy, po kursach pojazdów tego właściciela. Przesiadka z rampy na rampę, czyli trasa tragarzy albo taśma, jest dużo tańsza niż przejazd, więc towar woli ją od kolejnego pociągu. Filtr na takiej trasie obowiązuje także tutaj. Pojazd ładuje towar tylko wtedy, gdy któryś następny przystanek kursu jest **bliżej odbiorcy**, i wyładowuje na najlepszym z nich. Dzięki temu łańcuch kopalnia, pociąg, nabrzeże, statek, nabrzeże, pociąg, huta działa bez żadnych ustawień w kursach, byle na nabrzeżach ktoś przenosił towar z rampy na rampę.

Odbiorcy od najważniejszego (`Klasa` w `sim/odbiorcy.ts`):

1. `zaklad`: zakład, któremu brakuje surowca,
2. `zapas`: magazyn, w którym jest mniej, niż właściciel chce zostawić na budowy (`zapasOf`),
3. `sprzedaz`: miejscowość, która to kupi (jak dotąd: wyroby, opał, towary krain). Opału nie kupi, gdy na trasie właściciela jest zakład, który tego surowca używa. Na sprzedaż idzie tylko to, co jest ponad zapas magazynu,
4. `magazyn`: magazyn, w którym jest miejsce do limitu. Między dwoma magazynami towar płynie tam, gdzie jest go procentowo mniej, i staje przy różnicy poniżej 10 punktów,
5. `podreczny`: skład podręczny do `PODRECZNY` sztuk, ale tylko u kogoś, kto nie ma jeszcze żadnego magazynu, i tylko na przystanku w miejscowości, w której ma jakiś budynek.

Magazyn stoi po sprzedaży, żeby nie zjadał zarobku: bez tego każda stal jechałaby najpierw do pełna magazynu. Zapas domyślny (100 sztuk budulca i towarów krain) broni tylko przed sprzedażą. Zapas, który gracz wpisał sam, broni też przed zakładami i wyrównywaniem magazynów.

Surowiec, na który czeka zakład na tej samej trasie, nigdy nie trafia do magazynu ani na sprzedaż przed nim. Mieszany skład wozi w różnych wagonach różne towary, a przy wyborze pierwszeństwo ma to, czego odbiorcy brakuje najbardziej, a nie to, czego leży najwięcej. Towar, który już jedzie do odbiorcy, liczy się tak, jakby tam leżał, więc dwa pociągi nie wiozą tego samego.

Wagon wozi jeden towar, więc garść nie może zająć całego składu. Mała sterta trafia do jednego wagonu, a nie po trochu do każdego. Gdy nie wypełni nawet połowy wagonu (`GARSC` w `sim/ladunki.ts`), a przed jej odbiorcą leży coś ważniejszego, na co starczy tylko pustych wagonów, zostaje na rampie do następnego razu.

Pojazd kogoś innego zabiera z rampy tylko to, czego nie wożą stamtąd pojazdy jej właściciela.

Gracz może to zmienić na każdym przystanku kursu (`Postoj`): wybrać towary, zabronić wyładunku albo kazać czekać na pełny skład. Czekanie kończy się po `CZEKA_NA_PELNY_MS` albo wcześniej, gdy za pojazdem stanie ktoś, kto nie ma jak go minąć.

Ustawienie kursu mówi, co ma robić pojazd. Osobno każdy przystanek mówi, czego sam nie chce (niżej), i to on ma ostatnie słowo.

Towar bez odbiorcy zostaje w wagonie, a pojazd mówi dlaczego i gdzie jest najbliższy odbiorca (`TrainInfo.zastoj`, `StanSurowcow.zastoje`). Czynność `wyladuj` każe mu zostawić to na najbliższej rampie.

Gdy pojazd staje po towar, ale wszystkie wagony ma zajęte czym innym, rampa pamięta to przez 10 minut (`zajeteWagony`), a panel Surowce i zakład z pełnym placem mówią, który to pojazd i co wiezie.

Do zakładu i do magazynu nic nie wpada prosto z wagonu: towar zostaje na rampie, a do środka ktoś go zanosi. Dlatego pojazd z maszynistą chwilę poczeka, aż przyniosą mu resztę ładunku (`DOSYPIE_MS`) albo zrobią miejsce na pełnej rampie (`WYNOSZA_MS`), o ile nie blokuje nikogo na szlaku.

Maszynista bywa zatrzymany przy przystanku, którego nie ma w kursie, na przykład na czerwonym. Nic tam nie ładuje ani nie wyładowuje.

## Co przystanek przyjmuje

Właściciel przystanku z rampą odklikuje w jego panelu towary, których tam nie chce (czynność `przyjmuj-towar`, a `przyjmuj-wszystko` czyści listę). Zapisuje się lista odmów, `Station.nieBierze`, więc brak pola znaczy „przyjmuje wszystko” i stare światy niczego nie wymagają. Ustawienie zostaje po przebudowie na inny rodzaj i przechodzi na przystanek postawiony obok w ciągu pięciu minut po zburzeniu, tak jak nazwa i kursy.

Pyta się o to jedna funkcja, `bierzeTowar` z `shared/surowce.ts`. Odkliknięty towar:

- **nie trafia na rampę żadną drogą**: z pojazdu swojego ani cudzego, z kopalni i zakładu, z magazynu, z sąsiedniej rampy ani od gracza, obojętnie, czy niosą go tragarze, czy wiezie taśma (`wolneNaRampie`, `przyjmie`),
- **nie przechodzi przez przystanek dalej**: nie sprzeda się miejscowości i nie wejdzie do zakładu ani magazynu za rampą, a magazyn go tędy nie wyda (`mozliwi`, `willBuy`). Do zakładu, który ma własną trasę prosto z kopalni albo drugi przystanek, idzie jak dotąd,
- **nie ma tu przesiadki**: liczenie odległości w `sim/wezel.ts` omija taki przystanek, więc kopalnia i pociąg szukają innej drogi, zamiast wieźć towar w ślepą uliczkę.

To, co już leży na rampie, zostaje: odjeżdża, noszą to do magazynu i nic nie ginie. Pojazd z odklikniętym towarem wiezie go do następnego przystanku, który go weźmie.

Gdy przez ustawienie coś stoi, powód to mówi i podaje przystanek (`sim/odmowy.ts`): wagon, kopalnia z pełnym placem, zakład bez surowca, magazyn i opis kursu, który układa się sam. Właściciel dostaje przycisk „Otwórz przystanek” (`KlopotZakladu.stacja`), a przy cudzym przystanku pisze, kto może to zmienić.

Każda zmiana podbija `World.odmowyVersion`. Od tego numeru zależą pamiętane odległości, wywóz z kopalni, zastoje i kursy towarowe, które układają się same. Nowe miejsce, w którym towar ląduje na rampie albo przez nią przechodzi, musi zapytać `bierzeTowar`, a pilnuje tego `tests/przyjmowanie.test.ts`.

## Pieniądze

- Dowóz surowca do zakładu i sprzedaż miejscowości płacą tak jak przed 0.5. Pociąg zostawia towar na rampie, więc za dowóz do zakładu dostaje zapłatę wtedy, gdy z tej rampy ktoś nosi do zakładu, który go potrzebuje. Przewóz do własnego magazynu nic nie płaci: zysk jest potem, na budowie albo ze sprzedaży. Przesiadka też nic nie płaci, ale towar pamięta przejechaną drogę (`Car.droga`, `Station.droga`), więc ostatni pojazd dostaje zapłatę za całą trasę. Towar odwieziony tam, skąd wyjechał, nic nie daje.
- Pociąg wozi najtaniej. Ciężarówka bierze mniej i płaci za paliwo od każdego pola (`paliwoNaPole`), więc opłaca się tam, gdzie nie warto kłaść toru. Porównanie na 60, 200 i 600 polach jest w `tests/zysk-towaru.test.ts`. Statek wozi najwięcej i najwolniej.
- Dostawa na budowę kosztuje `kosztDostawy` i trwa `czasDostawy`, liczone od magazynu. Materiały zamawiają się same przy zakupie, najpierw ze składu podręcznego, potem z najbliższych magazynów. Wszystko widać na wycenie przed kliknięciem, a serwer nie weźmie więcej, niż było na ekranie.
- Tragarze biorą za każdą przeniesioną sztukę (`cenaNoszenia`), a w Zarobkach mają własną kategorię `tragarze`. Taśma kosztuje raz, przy budowie.
- Zamówienie do magazynu wyceniają `zMagazynu` i `zHurtowni` z `shared/zamawianie.ts`, ten sam wzór na ekranie i na serwerze.
- Każde `g.earn` i `g.charge` podaje `Kategoria`, inaczej kwota wpada w panelu Zarobki do drobiazgów. `sim/ksiega.ts` trzyma trzy godziny gry minuta po minucie i sumy od początku. Minuty zapisują się tylko, gdy gracz jest w grze, a zarobek pod jego nieobecność trafia do samych sum.

## Tylko ze swojego

Domy, przebudowy, cuda i statki kosztują pieniądze **i** materiały, a materiały muszą być gracza: ze składu podręcznego albo z jego magazynów. Hurtownia niczego na budowę nie dowozi, bo wtedy kopalnie i fabryki nie byłyby do niczego potrzebne.

- Gdy czegoś brakuje, serwer odmawia (`brakTowarow` w `sim/budowy.ts`), a `WycenaBudowy.brak` mówi czego, ile trzeba i ile jest. Ekran liczy to samo z `Me.depot` i `Me.zapasy` (`client/wyceny.ts`), a `ui/Braki.vue` dopowiada, który zakład albo targ to daje i jaki magazyn to przechowa. Budynek z brakami zostaje w katalogu.
- Hurtownia wozi tylko surowce i tylko do magazynu, z którego tragarze albo taśma noszą je prosto do zakładu (`hurtDla` w `sim/transporty.ts`). Przez rampę nie wolno, bo z rampy może zabrać towar każdy pociąg. Ropy i paliwa (`NIE_Z_HURTOWNI`) nie da się zamówić wcale, nawet z własnego magazynu: wożą je tylko kursy, tragarze i taśmy.
- Każda sztuka z hurtowni ma znak `naZaklady` (`Building.naZaklady`, `Dostawa.naZaklady`). Znak idzie z nią do magazynu, na plac zakładu, do innego magazynu i z rozbiórki, a znika dopiero wtedy, gdy zakład ją przerobi. Takich sztuk nie weźmie budowa, stocznia, pojazd ani plecak, a gdy nie mają dokąd wrócić, kupuje je skup, nigdy skład podręczny. Wyrób z nich jest już zwykły.
- Za każdą sztukę zakład płaci raz, a punkty za dowóz do własnego magazynu też są raz. Pilnują tego znaki `zaplacone` i `zaliczone` (`Przewiezione`), które idą za towarem przez rampę, wagon, wózek, taśmę i magazyn. Niczego nie zabraniają, tylko druga dostawa tej samej sztuki jest za darmo. Bez nich wystarczyłaby taśma z powrotem na poprzedni przystanek, żeby jedna sterta zarabiała w kółko. Kto pisze nowy sposób przenoszenia towaru, musi je przekazać dalej.
- Drugi znak, `naBudowe`, mają nadwyżki ze starego składu i to, co hurtownia przywiozła przed wersją 0.7. Wolno z nich budować i karmić nimi zakłady, ale nie jadą na sprzedaż: miejscowość płaci tym więcej, im dalej towar jechał, więc inaczej opłacałoby się kupować stal i wozić ją pociągiem, zamiast ją wytapiać.
- Budowy i dostawy zaczęte przed zmianą kończą się po staremu, dlatego `Zrodlo` dalej zna hurtownię.
- **Nic nie może czekać na samo siebie.** Każdy towar z przepisu musi być do zdobycia najpóźniej na poziomie, na którym budynek się otwiera, i to bez hurtowni. Dlatego przed hutą (`STAL_OD` w `budynki/materialy.ts`) reguła zamienia stal na cegły tej samej wartości: kopalnia rudy ze stalą w przepisie zamykała koło. Pilnuje tego `tests/wlasne-materialy.test.ts`, także dla statków i ręcznych przepisów.

## Budowy

- Każdy budynek ma czas budowy: `czasRoboty` albo dłużej, gdy materiały jadą z daleka. Do tego czasu stoi rusztowanie, nikt tu nie mieszka i nic nie zarabia. Budowa rośnie na oczach: fundament, mury, dach.
- Przebudowa (`Budowa.z`) nikogo nie wyprowadza: stary budynek działa, dopóki nowy nie jest gotowy.
- Budynki od poziomu 4 potrzebują desek, cegieł albo stali. O wartość tych materiałów spadła ich cena, więc „cena plus materiały” to tyle, ile budynek jest wart.
- Zburzenie budowy oddaje pieniądze, a materiały, które już dojechały albo jadą, wracają do składu podręcznego albo magazynu.

## Stare światy

- `Player.depot` to skład podręczny. Zostaje w nim wszystko, co było. Kto ma Meblościan albo postawi pierwszy magazyn, temu nadwyżka ponad `PODRECZNY` przenosi się tam sama.
- Dawny przełącznik „Zwożą do składu” (`hoard`) znika. Kto go miał, a nie ma magazynu, temu towar trafia do składu podręcznego do `PODRECZNY` sztuk. Przełącznik zabierał też rudę, na którą czekała huta: teraz zakład jest zawsze pierwszy.
- Towar, który stracił miejsce (zburzony magazyn, sprzedany wagon, dostawa do pełnego magazynu), trafia do najbliższego magazynu, potem do składu podręcznego, a reszta do skupu za pół ceny. Towar z hurtowni omija skład podręczny. Gracz zawsze dostaje o tym wiadomość.
- Kto przed 0.12 korzystał z samoczynnego przechodzenia, ma na tych samych połączeniach tragarzy. Jak powstają, mówi [TRANSPORT.md](TRANSPORT.md#stare-światy).
- Stacje kolejowe i przystanie przyjmują towar jak dotąd, bez przebudowy (`rampaOf`). Budynki bez `budowa` są gotowe.

## Gdzie co jest

| Plik | Co robi |
|---|---|
| `sim/wezel.ts` | co jest z czym połączone i dokąd wożą kursy właściciela; pamiętane, dopóki nie zmieni się budynek, przystanek, trasa tragarzy, taśma albo kurs |
| `sim/odbiorcy.ts` | kolejność odbiorców, plan załadunku i wyładunku |
| `sim/industry.ts` | praca zakładów, raz na sekundę |
| `sim/transport.ts` | tragarze i taśmy, raz na sekundę; reszta ich plików jest w [TRANSPORT.md](TRANSPORT.md#gdzie-co-jest) |
| `sim/ladunki.ts` | załadunek i wyładunek pojazdu, czekanie, paliwo |
| `sim/magazyny.ts` | wkładanie i wyjmowanie z magazynów, znaki `naBudowe` i `naZaklady`, rozbiórka |
| `sim/budowy.ts` | wycena materiałów, czego brakuje, ciężarówki na budowę |
| `sim/transporty.ts` | zamówione dostawy, co wolno zamówić w hurtowni, i nadwyżki ze starych składów |
| `sim/odmowy.ts` | który przystanek nie przyjmuje towaru i przez to coś stoi |
| `sim/klopoty.ts` | powody przestojów i panel surowców |
| `do/surowce.ts` | czynności gracza |

## Towar, który widać

- `render/models/sklady.ts` mówi, gdzie na którym budynku i rampie leżą sterty, hałdy i słupki, które bramy się zapalają i jakie stoją maszyny. Nowy magazyn dostaje tam wpis, a w `zapas.ts` (`NA_ZDJECIU`) towary na obrazek. Pilnuje tego `tests/sklady.test.ts`.
- `render/zapasy.ts` rysuje to w grze z `BuildingInfo.stock` i `StationInfo.cargo`. Zmiana zapasu nie przebudowuje kawałka świata, a po zmianie na rampie maszyny pracują jeszcze kilka sekund.
- Wygląd każdego towaru na wagonie, ciężarówce i na placu jest w `render/vehicles/ladunki.ts`, a w ładowniach statków w `render/statki/ladownie.ts`. Nowy towar potrzebuje koloru i sztuki w `ladunki.ts`.
- Podgląd: `/studio/swiat.html?grupa=magazyny&zapas=0.7`, `/studio/pojazdy.html?klasa=ciezarowka&ladunek=1&stany=0.2,0.6,1&towar=deski` i makieta z `towary=0.7&ruch=1&przy=192,398`.

## Nowe rzeczy

| Rodzaj | Numery |
|---|---|
| Towary | `deski`, `cegly`, `maszyny`, od 0.13 `ropa`, `paliwo`, `ryby`, `paprykarz` ([PALIWO.md](PALIWO.md)) |
| Zakłady | `traczka` (drewno na deski), `cegielnia` (węgiel na cegły), `maszynownia` (stal i deski na maszyny), `platforma` (ropa, na morzu), `rafineria` (ropa na paliwo), `hodowla-ryb` (ryby, na morzu), `paprykarnia` (ryby i zboże na paprykarz) |
| Magazyny | `plac-skladowy`, `halda`, `silos`, `chlodnia`, `sejf`, `hala-magazyn`, `magazyn` (Meblościan), `magazyn-port`, `centrum-log`, `zbiorniki-paliw` (tylko ropa i paliwo) |
| Przystanki kolejowe | `rail-rampa` (jest od 0.4), `rail-ladownia`, `rail-terminal` |
| Przystanki uliczne | `bus-rampa`, `bus-baza` |
| Nabrzeża | `woda-nabrzeze`, `woda-kontenery`, `woda-pirs` (przy budynku na morzu) |
| Ciężarówki | klasa `ciezarowka` w `catalog/ciezarowki.ts`, warstwa `bus` |
| Wagony | klasa `towarowy` w `catalog/vehicles.ts` |
