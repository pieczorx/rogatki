# Życie: ludzie, statki, światła, misje i konta

Trzecia duża wersja gry. Tu jest napisane, **co ma być prawdą po scaleniu** i **kto za co odpowiada**. Zasady świata opisuje [WIELKI-SWIAT.md](WIELKI-SWIAT.md), wygląd [STYL.md](STYL.md), klienta [KLIENT.md](KLIENT.md), języki [JEZYKI.md](JEZYKI.md), stronę [STRONA.md](STRONA.md).

Świat na serwerze już żyje. **Generator nie może zmienić ani jednego pola istniejącego terenu**, a zapisany gracz, budynek i auto muszą się wczytać. Nowe pole w zapisie dostaje wartość domyślną przy wczytaniu.

## Człowiek i zwierzęta

- Graczem jest **człowiek** (`HumanLook` w `shared/ludzie.ts`). Zwierzęta zostają mieszkańcami, maszynistami, policją i zleceniodawcami, i wyglądają tak jak dotąd.
- `Look` to `AnimalLook | HumanLook`, a rozróżnia je `isHuman(look)`. Rysuje je ta sama `figureOf(look)`, na tych samych kościach.
- Nowa osoba wygląda jak **jaskiniowiec**: skóra mamuta (`CAVE_WEAR`), bose stopy, 0 zł. Na ekranie startowym jest konfigurator **ciała**: gotowe postacie do wyboru, sylwetka, karnacja, twarz, włosy, kolor włosów, zarost. Ubrań tam nie ma, bo wszystko inne kupuje się w grze.
- Kto miał zwierzę, przy wejściu wybiera człowieka, a kupione czapki, okulary i stroje dalej ma w szafie (krój `dawne`).
- Ubranie to `Garment` z `shared/catalog/ubrania.ts`: **krój** (`CutId`, bryła z `render/chars/ubrania.ts`), kolory, nadruk (`render/chars/nadruki.ts`), marka, cena. Setki ubrań powstają z kilkudziesięciu krojów. `calosc` zdejmuje `tors` i `nogi` i odwrotnie.
- Id ubrania ma przedrostek `u:` i jest zarazem id towaru w sklepie i wpisem w `Player.wardrobe`.
- Każde ubranie ma kartę w bazie na stronie (dział `stroje`), a obrazek robi mu `node scripts/obrazki-bazy.mjs stroje`; bez niego nie przejdzie `baza.test.ts`.
- W pociągu każdy ma swój właz (`render/chars/seating.ts`): z dala od pantografu i od sąsiada. Wioseł, dachów i siedzeń pilnuje `miejsca.test.ts`.
- Marki to żarty słowne, które da się rozpoznać („Abibas”, „Majki”, „Luj Witą”). Znaki rysujemy własne: nigdy nie kopiujemy prawdziwego logo ani wzoru.

## Drobiazgi (ozdoby)

`Ozdoba` to mała rzecz w dowolnym miejscu pola: latarnia, świeca, lampka w zmiennym kolorze, ławka, tabliczka, baner. Katalog: `shared/catalog/ozdoby.ts`, model: `render/models/ozdoby/`, czynności: `server/do/ozdoby.ts`, obraz: `client/cechy/ozdoby.ts`, półka: panel `ozdoby`, edycja: panel `ozdoba`.

- Stawia się na własnej działce albo na drodze przy własnej działce. Zabiera ją tylko właściciel i dostaje połowę ceny.
- Światło idzie przez `lamps.put(klucz, …)` z `render/lamps.ts`. Kolor (`color`) właściciel zmienia za darmo.
- `text` ma rodzaj z polem `text`, `image` rodzaj z polem `image`. Napis i grafikę widać z daleka i na telefonie.

### Płoty na całą długość

Rodzaj z `ciag: true` prowadzi się od początku do końca, przeciągając albo klikając dwa razy. Układa go `ulozCiag` z `shared/ciagi.ts`, ta sama funkcja w podglądzie (`client/plany/ciag.ts`) i na serwerze (`postaw-ciag`), więc czynność niesie tylko dwa końce, kształt i cenę z ekranu. Serwer nie weźmie więcej, niż było na ekranie.

- Kształt `wzdluz` trzyma się brzegu toru albo wąskiej drogi, także na łukach. Gra wybiera go sama, gdy oba końce leżą przy tej samej trasie. Reszta to róg, róg odwrócony, skos i prostokąt dookoła; zmienia je R albo przyciski na karcie.
- Gdzie przecina go tor, staje `brama-torowa`, na wąskiej ulicy `brama`, na chodniku `furtka`. To rodzaje z `nad`: stoją na torze albo jezdni, ale tylko w poprzek i na środku (`krzywaBrama`). Na skosie, rozjeździe i szerokiej drodze zostaje sama przerwa.
- Prostokąt dookoła zawsze ma furtkę, od strony najbliższej drogi. Przez każdy inny płot da się przeleźć, gdy się na niego chwilę napiera (`client/przeszkody.ts`), więc nikogo nie da się zamknąć.
- Miejsca, na których stać nie wolno, płot omija, a karta mówi, ile pól i dlaczego. Kto pociągnie drugi raz, dostawi tylko to, czego brakuje.
- Burzenie przeciągnięte od kawałka do kawałka zdejmuje cały odcinek (`zabierz-ciag`).

## Co budynek daje

`shared/co-daje.ts` mówi o każdym budynku, kto za niego płaci, co daje i w jakim promieniu (`coDaje`). Czytają to katalog, karta narzędzia, panel budynku i plakietka „zarabia” albo „nie zarabia”, a liczby pochodzą z tych samych stałych co na serwerze. Nowy skutek dopisuje się tam, a nie w panelu. Koło zasięgu i domy w środku rysuje `client/plany/zasieg.ts`, a „ile pól się odsunąć”, żeby budynek należał do innej miejscowości albo założył własną, liczy `gdzieIndziej` z `shared/miasta.ts`.

## Miejscowości i przystanki

- Miejscowość ma środek i granicę, którą widać na mapie i w terenie. Kto stawia dom przy wsi, ten ją powiększa, a na pustkowiu zakłada własną.
- Przystanek obsługuje ludzi z najbliższej okolicy, a nie całe miasto. Zanim się go postawi, widać, kogo obsłuży i skąd weźmie pasażerów.
- Dwie miejscowości, które się zetkną, zostają dwiema: dzieli je tablica. Połączyć je w jedno miasto może tylko burmistrz obu.
- Cel „dwa przystanki” pokazuje dwa konkretne miejsca i drogę między nimi.

Zasada jednym zdaniem: **dom należy do miejscowości, przy której stoi, a przystanek wozi ludzi ze swojej okolicy do okolic innych przystanków: im dalej, tym drożej.**

- Czyj jest dom, mówi `townBy` w `shared/miasta.ts`, a czyj pasażer: `serves` w tym samym pliku. Klient rysuje, a serwer liczy tą samą funkcją.
- Osady nie zakłada się osobnym narzędziem: robi to `budynek` z polem `name`, gdy stoi z dala od innych. Zajęta nazwa dostaje numer, jak wsie z generatora.
- Cel pasażera (`waiting`, `groups`, `passengers`) to **numer przystanku**, przy minusie przystanku koło cudu. Dawne zapisy i zlecenia mogą mieć numer miejscowości, więc szuka się najpierw stacji, a potem miejscowości.
- Połączenie dwóch miejscowości ogłasza `bez-miasta (która, w której)`. Kto trzyma u siebie numer miejscowości, ma go wtedy podmienić. Cena stoi w `mergeCost`, a nowa nazwa jest w niej.

### Miejsce startu

- Każda nowa osoba dostaje własną parę sąsiednich wsi z ułożonym torem (`Player.start`, wybiera `do/start.ts`, a wolne pary trzyma `do/okolice.ts`). Miejsce należy do niej od wejścia, więc dwie osoby wchodzące razem nie wylądują w tej samej wsi, choć żadna nic jeszcze nie zbudowała.
- Linie różnych osób leżą co najmniej ponad 30 pól od siebie, a sąsiad zwykle do 230 pól. Kto przez dobę nic nie postawi, oddaje miejsce następnym.
- Link z ustawień (`?od=<numer gracza>`, `client/zaproszenie.ts`) stawia nową osobę blisko zapraszającej, ale na osobnej parze wsi.
- Zapisane postacie bez pola `start` grają tam, gdzie grały.

### Pierwszy kwadrans od 0 zł

Cele z `goals.ts` prowadzą strzałką (`cechy/cel.ts`) i każdy płaci na następny krok. To, co jest po nich, opisuje [PROJEKT.md](PROJEKT.md#cele-bez-końca). Miejsce celu to pole `spot`, a znajduje je `client/doCelu.ts`. Strzałkę bierze ostatni, gdy nikt inny jej nie potrzebuje (kolejność w rozdziale Misje). Gdy dwoje drzwi jest w zasięgu, pod E wchodzi się do tych, do których prowadzi cel, a ciucholand przy celu z gaciami otwiera się od razu na najtańszych.

Kartka z celem (`ui/Cel.vue`) zamiast opisu pokazuje **krok**: jedno zdanie o tym, co kliknąć teraz, i żółtą ramkę wokół tego przycisku. Zdanie układa `client/samouczek.ts` z tego, co jest na ekranie, więc działa też wtedy, gdy ktoś robi coś innego. Przycisk do wskazania ma atrybut `data-krok`, a ramkę rysuje `ui/Wskaznik.vue`. Nowy cel z `spot` dopisuje swój krok w `krokTeraz`. Gdy brakuje pieniędzy na krok (`doCelu.brak`), strzałka prowadzi po nie do kramu albo do trawy.

Dopóki nie jeździ pierwsza linia (`naStarcie`), sprawy poboczne schodzą na bok: czeka jedna propozycja misji zamiast trzech, a strzałka sama do nich nie odchodzi. W `ui/Zadania.vue` stoją pod nagłówkiem „Poboczne”, który je zwija.

| Cel                           | Nagroda      | Od gminy (`grant`)                           | Po co te pieniądze                                 |
| ----------------------------- | ------------ | -------------------------------------------- | -------------------------------------------------- |
| trzy znaleziska z trawy       | 20 zł        | cała cena pierwszych szyn z ziemią (`szyny`) | gra jest o kolei, więc szyny leżą po paru minutach |
| pierwsze 10 pól toru          | 20 zł        | cała cena przystanku (`przystanek`)          | nikt nie zbiera grzybów między szynami a peronem   |
| przystanek przy wsi           | 60 zł        |                                              |                                                    |
| sprzedaż w kramie             | 70 zł        |                                              | zebranie samo nic nie płaci, płaci dopiero kram    |
| gacie z ciucholandu           | 80 zł        |                                              | kosztują 3 zł, reszta idzie na drugi przystanek    |
| drugi przystanek u sąsiadów   | 60 zł        | 75% ceny toru, najwyżej 1500 zł (`linia`)    | resztę dokłada trawa                               |
| 25 pól toru, potem cała linia | 200 i 150 zł |                                              | drezyna przyjeżdża z ostatnią szyną                |
| ośmiu pasażerów               | 300 zł       |                                              | starczy na najtańszą działkę i dach                |
| pierwszy dach, potem czynsz   | 50 i 40 zł   |                                              |                                                    |

Kwotę od gminy liczy `grantOf` w `server/do/pierwsza.ts` z planu linii, więc zgadza się co do złotówki. Plan powstaje już przy zbieraniu trawy. Gdy go jeszcze nie ma, gmina daje `USUAL_GRANT`. Pierwsze szyny są początkiem tego planu, dlatego plan nie zmienia się po postawieniu przystanku we wskazanym miejscu, tylko tanieje o to, co już leży.

Pilnują tego dwa testy. `czlowiek.test.ts`: w każdej porze roku trzy rzeczy leżą o kilkanaście kroków, a nagroda za pasażerów starcza na działkę i dach. `poczatek.test.ts`: pierwsze szyny przeciętnie po minucie, pierwsi pasażerowie przed dziesiątą, a na sprawdzanych ziarnach mniej niż sześć minut bez nowego celu. Symulowana osoba nie czyta, nie błądzi i nie ogląda widoków, więc człowiekowi zajmuje to około dwóch razy więcej. Kto zmienia `START_MONEY`, znaleziska, ceny działek, toru albo najtańszych domów, uruchamia oba.

Kto w wersji 0.3 stał na kramie, gaciach, dachu albo czynszu, wraca do pierwszego niezrobionego celu przed nimi (`findGoal` w `migracja.ts`), bo inaczej ominąłby całą linię. Cele zrobione wcześniej zaliczają się same.

## Woda i statki

- Na wodę patrzy `kind(x, y)`: rzeka, jezioro, morze i ocean są już w terenie. `StatekType.water` mówi, na czym statek pływa.
- Po każdym **pomoście** się chodzi. Pytanie „czy da się stanąć na tym polu wody” ma jedno miejsce: `standable` w `shared/seasons.ts` z tym, co podają `world.walkable` i `Game.canStand`. Pomosty z krajobrazu liczy `shared/pomosty.ts` (`pierAt(gen, x, y)`), a budowane przez graczy dokładają się tam samo: pola `.` budynku z `deck` to deski, gdy leżą nad wodą. O wszystkie deski naraz pyta się `planksAt(world, x, y)`, a ich poziom to `PLANKS`.
- Statek kupuje się w **stoczni** (budynek z półki `port`, przy wodzie) i wodowany jest przy niej. Prowadzi go klient, a serwer sprawdza prędkość i wodę, tak jak przy autach (`kieruj` → `steerStatek`, ruch w `WireWriter.statek`).
- `windAt(czas)` z `shared/wiatr.ts` to jeden wiatr dla całego świata: `angle` mówi, dokąd wieje, a `force` jak mocno.
- Statkiem może też pływać **kapitan**, między przystaniami i po rozkładzie. Trasa, ruch, auta na pokładzie i zarobek są w [PROMY.md](PROMY.md). Statku z kapitanem nie da się prowadzić, sprzedać ani przewieźć, dopóki kapitan nie zejdzie.
- **Przewóz**: statek na lawecie (`hauled`) nie pływa, a po czasie zależnym od drogi stoi pod wybranym pomostem albo stocznią. Płaci się za pole.
- Titanic i spółka są w skali gry: długość najwyżej 14 pól.

## Pojazdy

Auta, hulajnogi, rowery, sanki i traktorki kupuje się w **salonach** (półka `motoryzacja`), a nie na stacji. Na stacji zostają pociągi i wagony. Każda wieś startowa ma w zasięgu spaceru skromny sklep z jednośladami i komis. Gminne sklepy dokłada `gen.shops`, a wsiom, które już stoją, brakujące dostawia serwer przy starcie.

## Ładowanie elektryków

![Zajęta ładowarka, kolejka, cena przed podłączeniem i lista aut](zrzuty/ladowanie.jpg)

Ładuje się tyle co w prawdziwym świecie, prawdziwym zegarem. Czasy, opłaty i częstość kolejek to dwie tabele na górze `shared/ladowanie.ts`: `LADOWARKI` i `GOSCIE`. Wszystko inne się z nich liczy, także wiki i teksty w grze.

- Auto na kablu ma `Auto.lad`: którą ładowarkę zajmuje i ile było w baterii w chwili `at`. Serwer nie dolewa co tyknięcie. Stan w dowolnej chwili liczy `stanLadowania`, ta sama funkcja u klienta (`wBaku`) i na serwerze, więc po restarcie wystarczy przeczytać zegar.
- `sim/ladowanie.ts` trzyma tylko zajęte ładowarki i kolejki. Nie przegląda budynków ani aut, więc koszt zależy od liczby kabli, a nie od wielkości świata.
- Każdy, kto rusza auto (kradzież, laweta, sprzedaż, wypadek) albo ładowarkę (rozbiórka, przebudowa, zmiana właściciela), woła `odlacz`, `odlaczZWiescia` albo `zwolnij`. Tam jest rozliczenie prądu i postoju. Długu z tego nie ma nigdy.
- Obcy przy ładowarkach nie są autami na serwerze. Kto i kiedy przyjedzie, wynika z zegara i numeru ładowarki (`goscie`), więc serwer i każda przeglądarka widzą to samo. Wizyty, które zajął gracz, unieważniają `przerwy`. Zajeżdżają tylko na gminne (`owner === null`).
- Rysuje ich `render/ladowarki.ts` tym samym kodem, co ruch z tła. Zielone tablice daje `zielona(fuel)` z katalogu aut.
- Reklama nie wie o ładowaniu i ma tak zostać: `wheel.pump` jest tylko dla benzyny i wodoru.

## Pogoda

Skutki pogody liczy `shared/skutki.ts`, jedno miejsce dla serwera i klienta: przyczepność i widoczność aut, prędkość pieszych i jednośladów, czynsz i goście kurortów, popyt w sklepach (lody w upał, parasole w deszczu), zużycie paliwa, fale i wiatr na wodzie. Każdy skutek widać i da się go przeczytać w kalendarzu jednym zdaniem.

- `skutek(dziedzina, kraina, czas)` daje mnożnik (1 = zwykły dzień). Nowe zjawisko to jeden wiersz w `ZJAWISKA`, a nowy budynek trafia do właściwej dziedziny sam, po grupie, albo przez wpis w `WPROST`.
- Statki biorą `skutek('statek', …)` i `waves(kraina, czas)` (0 = lustro, 1 = sztorm, pod lodem zawsze 0).
- Ubranie może mieć `warm` i `wet` od 0 do 1. Bez nich decyduje krój. Komu zimno, ten idzie najwyżej o jedną piątą wolniej, a przed poziomem `HART` prawie wcale.
- Prędkość zależna od pogody musi być liczona tą samą funkcją u klienta i na serwerze: `krok` dla nóg i pojazdów osobistych, `jazdaPo` dla aut. `krok` dostaje prędkość pojazdu na tym polu (`gearPace`) i zabiera część przewagi nad pieszym, nigdy całą. Testy prędkości dzielą przez `krokOf`.
- Sklep żyje z półki: rzecz, na którą popyt robi pogoda (`popytOf`: krój ubrania, lody, kawa, id od `parasol`), zmienia cenę i ruch w każdym sklepie, który ją ma. Nic nie trzeba dopisywać.
- Zdanie dla gracza bierze się z `opisOf(zjawisko, kraina, czas)`, a nie wprost z `ZJAWISKA`: mówi tylko o tym, co w tej krainie i porze naprawdę działa. Znalezisko po burzy wybiera `fromSea(kraina)`.
- Bez prądu (`env.brak`) gaśnie wszystko, co jest rysowane materiałem `SIEC`, i każda lampa bez `own: true`. Ogień w modelu to `ogien()`, a ozdoba z efektem `swieca` świeci sama.
- Kulig: `sim/kulig.ts` liczy trasę i zapłatę, `render/sanki.ts` ciągnie sanki za każdym autem, które ma `AutoInfo.kulig`.

### Groźna pogoda

Raz na 12–20 prawdziwych godzin jedno z siedmiu zjawisk coś psuje. Zasady wspólne dla serwera, ekranu i poradnika ma `shared/zywioly.ts`: kiedy które pasuje (`pasuje`), co przed czym chroni i z jak daleka (`OCHRONA`), ceny napraw i czasy. Losuje, ostrzega i uderza `sim/zywioly.ts`, naprawia `do/zywioly.ts`, a rysuje `cechy/zywioly.ts` z `render/zywioly/`.

| Żywioł   | Trafia w                             | Chroni                                                    |
| -------- | ------------------------------------ | --------------------------------------------------------- |
| pożar    | dom, wieżowiec, fabryka              | hydrant, remiza, straż pożarna                            |
| tornado  | domy, auta, puste stojące składy     | wielki wentylator (lej naprawdę go omija: `gdzieTornado`) |
| pioruny  | wieżowce, sieć, semafory             | piorunochron                                              |
| grad     | auta, domy, sklepy                   | armatka, parking piętrowy                                 |
| powódź   | tory i domy przy wodzie              | wał z worków                                              |
| lawina   | tory pod skałą zimą                  | płotki                                                    |
| meteoryt | jeden dach, potem krater z kamieniem | obserwatorium                                             |

- **Bez złości.** Szkoda to pole `szkoda` budynku albo auta i bit `USZKODZONE` w znakach toru. Nic nie znika: dom nie zarabia, auto kuleje, a pociąg po uszkodzonym torze jedzie wolno, ale jedzie. Naprawa to najwyżej 20% ceny i jeden przycisk, a po `SAMO_MS` rzecz naprawia się sama.
- **Kogo omija:** poziom poniżej `OD_POZIOMU`, każdego, kogo nie ma w grze, i okolice startu nowych osób. Jedno zjawisko psuje jednej osobie najwyżej `NAJWYZEJ_RZECZY` rzeczy i za najwyżej `najwyzejZl(poziom)`.
- **Ochrona działa zawsze**, a sprawdza się ją w chwili uderzenia, więc można ją postawić po ostrzeżeniu. Nowa to jeden wiersz w `OCHRONA`: zasięg przed kupnem, zdanie na półce i radę w panelu dostaje sama.
- Stan jest w notatce świata `zywioly` i przeżywa restart. Do wszystkich idzie jako `zywiol`, a własne szkody jako `Me.szkody`.
- **Wywołać zjawiska nie może żaden gracz:** protokół nie ma takiej czynności. W testach robi to `wywolaj` z `sim/zywioly.ts`, a obraz pokazuje `/studio/zywioly.html?zywiol=tornado&zx=208&zy=368&sekunda=40`.
- **Płonąca Teslunia** (`sim/plonace.ts`): auto na prąd trafione przez pociąg staje obok toru i pali się 10 minut, z jedną przerwą na oddech. Straż, hydrant albo wóz strażacki skracają to do niecałych trzech. Potem laweta odwozi auto gracza pod dom, okopcone, a `teslunia` to sekret dla tego, kto stał blisko.

### Easter eggi świata

Sekrety z `shared/sekrety/swiat.ts` to zachowania świata, a nie misje: nikt o nich nie mówi, a w dzienniku jest tylko trop. Nic nie dają poza wpisem (wyjątek: złota rybka daje jedną złotówkę) i nic nie blokują: pociąg z uśmiechem jedzie tym samym rozkładem, a maszynista przed kimś w czapce z semaforem tylko przyhamuje.

**Kto co liczy.** Serwer sprawdza warunek w `sim/sekrety-swiat.ts` i zapisuje odkrycie (`sekret` jednej osobie, `sekretObok` wszystkim w pobliżu). Gdy jest na co patrzeć, wysyła efekt `dziw`, więc wszyscy obok widzą to samo. Przeglądarka rysuje w `client/cechy/sekrety/`, jeden plik na dział. Samo zgłasza się tylko to, czego serwer nie widzi (`ekran: true`): kod z konsol, obroty kamery, firanka, księżyc, auto kręcące się po rondzie, auta omijające pachołek i zwierzęta gadające w Wigilię (tu serwer pilnuje przynajmniej daty).

- **Nowy easter egg** to wpis w `swiat.ts`, warunek w `sim/sekrety-swiat.ts`, wygląd w pliku działu (`pokazy` dla efektu `dziw`, `update` dla rzeczy, które trwają) i scena w `studio/sekrety-sceny.ts`. Wpis bez zachowania jest gorszy niż brak wpisu, bo nikt go nie odkryje.
- **Zjawy** (szkielet, potwór, lodówka, UFO, złoty pociąg, pociąg z 2077, sanie) jadą po drodze wyliczonej raz w `sim/sekrety-zjawy.ts`. Przeglądarka dostaje trasę i godzinę startu i liczy miejsce sama (`shared/sekrety/zjawa.ts`). Nie zajmują torów ani ulicy: niczego nie zatrzymują i o nic się nie obijają.
- **Auta z żartem** (zjeżdżające przed strażą, kółka na rondzie, kolumna za meleksem) prowadzi `render/traffic.ts`. Każde takie zachowanie ma koniec, a test `sekrety-ulica` pilnuje, że ulica potem rusza.
- **Nazwy** poznaje `shared/sekrety/nazwy.ts`, bez względu na wielkość liter i polskie znaki, po polsku i po angielsku („Ciuchcia” i „Choo-choo”). Liczy się nazwa, a nie język gracza.
- **Daty** liczy `shared/sekrety/daty.ts` z prawdziwego kalendarza w Warszawie i z zegara serwera, więc przestawienie zegara w telefonie nic nie daje. Tłusty czwartek i lany poniedziałek wynikają z Wielkanocy. Urodziny gry to dzień pierwszej wersji z `shared/nowosci/0.1.ts` (27 grudnia), a dzień punktualny to Dzień Kolejarza (25 listopada).
- **Bardzo rzadkie** mają okna: UFO co 3 dni na 2 godziny, pociąg z 2077 co 14 dni na godzinę, złoty pociąg co 30 dni na godzinę. Dzień i godzinę losuje numer okna, zawsze między 14:00 a 20:00 czasu UTC. W czasie okna każdy, kto gra, zobaczy to raz.
- **Święta nie zasłaniają gry.** 1 kwietnia różowieją słupy i obudowy semaforów, a światła i ramiona zostają takie same.

**Oglądanie.** `node studio/sekrety-serwer.ts` stawia pusty świat, w którym każdą datę, pogodę i każdy easter egg da się wywołać od ręki: `/kiedy`, `/chwila`, `/scena?co=wieza`, `/wymus?co=ufo` na porcie sterowania. Opis jest na górze pliku. Na prawdziwym serwerze nie ma do tego żadnej drogi.

## Misje

`Misja` z `shared/misje.ts` wisi w `Me.misje`. Serwer sam proponuje je z okolicy gracza (koło o promieniu zależnym od poziomu), tylko takie, które da się tu zrobić. Krok ma miejsce na mapie i strzałkę. Zlecenia ze stacji (`orders.ts`) zostają, jak były.

**Strzałka przy nogach jest jedna.** Prowadzi kolejno do: mety trwającego wyścigu, własnego znacznika (także krok po kroku, [NAWIGACJA.md](NAWIGACJA.md)), tego, przy czym gracz ostatnio kliknął „Prowadź” (sprawa, zlecenie albo sklep), najbliższej trwającej sprawy, a na końcu do celu gry. Dopóki nie jeździ pierwsza linia, cel gry idzie przed sprawami, których nikt nie wybrał, a kliknięta kartka z celem zabiera strzałkę każdej z nich (`GLOWNY`). Ustala to `ustalCel` w `client/prowadzenie.ts`. Kto dokłada nową strzałkę, dopisuje się do tej kolejności, a nie rysuje drugiej. Sklep ma klucz `DROGOWSKAZ`: późniejszy wybór sprawy zabiera mu strzałkę, ale znak nad sklepem zostaje, a gdy sprawa się skończy, strzałka do niego wraca.

## Sekrety

Easter egg to zachowanie świata, a nie misja: nikt o nim nie uprzedza, nic od niego nie zależy. Kto go zobaczy, ma wpis w dzienniku (`Player.sekrety`, panel `Sekrety`). Spis jest w `shared/sekrety/`: `ruch.ts` ma pociągi, ludzi, zwierzęta i pogodę, `swiat.ts` resztę. Numer wpisu zostaje na zawsze, bo stoi w zapisie gracza.

- **Przyznaje serwer**: `sekret(g, gracz, id)` jednej osobie, `sekretObok(g, id, x, y)` każdemu w pobliżu. `ekran: true` jest tylko dla rzeczy, których serwer nie widzi.
- **Scenka** (`shared/sekrety/scenki.ts`) to easter egg, który trwa. Serwer mówi, co, gdzie i od kiedy do kiedy, a każdy ekran liczy z zegara tę samą chwilę, więc wszyscy obok widzą to samo, także ten, kto przyszedł w połowie. Wystawia ją `wystaw(g, {co, x, y, do, widac})`, a zmienia `zmien(g, s, {etap})`. `widac: {po, zasieg}` mówi, po jakim czasie i z jakiej odległości się liczy. Scenek nie ma w bazie: po restarcie serwera zaczynają się od nowa.
- **Reżyser** (`sim/sekrety/rezyser.ts`) mniej więcej co dwadzieścia pięć minut wybiera komuś, kto się rusza, scenkę, której jeszcze nie ma i na którą jest właśnie miejsce i pora. Dzięki temu rzadkie zostaje rzadkie, a tydzień zwykłej gry pokazuje większość.
- **Nic nie przeszkadza w grze.** Przejście przez ulicę zamyka jedno pole na `PRZEZ_ULICE_MS`, żubr puszcza pociąg najpóźniej po kilkunastu sekundach, kurs zostaje i nikt nie płaci. Auta z niespodzianką na przejazdach mają numery od `SPECJALNE`, a zderzenie z nimi liczy się tak jak każde inne.
- **Obraz** jest w `render/sekrety/`. Jedna funkcja na scenkę dostaje `Kadr`: sekundy od początku (`t`), od zmiany (`e`) i do końca (`k`), a do tego `put` (rekwizyt), `osoba`, `mow`, `graj` i `raz`. Nie zapamiętuje klatek, bo ma wyglądać tak samo u kogoś, kto dopiero podszedł. Co scenka zmienia w ruchu, flocie i semaforach, przechodzi przez `podpowiedzi.ts`. Scenka, która się wyłoży, gaśnie sama i nie zabiera reszty obrazu.
- **Dziennik** (`panele/Sekrety.vue`, `ui/sekrety/`) sam bierze wpisy i działy ze spisu. Obrazek sekretu to wpis w `obrazki.ts`; bez niego jest pieczątka ze znakiem działu. Chwilę odkrycia pokazuje `Odkrycie.vue`, więc serwer nie wysyła dymka.
- Podgląd bez serwera: `/studio/sekrety.html?scenka=kaczki-gesiego&chwila=4`, a dziennik `/studio/interfejs.html?panel=sekrety&dane=duzo`.

Nowy sekret: wpis w spisie (nazwa i opis widać po odkryciu, trop naprowadza, ale nie zdradza), warunek na serwerze z testem, obraz i angielski tekst. Nikomu nie dzieje się krzywda, nikt z nikogo się nie śmieje, a gracz nie traci ani złotówki.
## Konta

- Grać można bez konta. Gracza zna się po kluczu z przeglądarki (`secretKey()`), a w bazie leży jego skrót.
- Ten klucz gra pokazuje jako „kod postaci”. Wkleja się go na ekranie startowym („Mam już postać”) albo w Ustawieniach, a `POST /api/konto/postac` mówi najpierw, czyj jest. `profile.czyj` pamięta, do którego klucza należą imię i wygląd w przeglądarce, więc zmiany zrobione przy innym nie przebierają znalezionej postaci.
- **Zalogować się = dopisać klucz tego urządzenia do konta.** `playersByKey` prowadzi wtedy wiele kluczy do jednej postaci, a reszta gry nic o kontach nie wie. Sposoby: e-mail z hasłem, kod wysłany mailem, Google albo Facebook.
- **Hasło** należy do konta, a nie do sposobu (`Account.haslo`), i działa z każdym jego adresem. W bazie leży tylko skrót scrypt razem ze swoim kosztem (`server/hasla.ts`). Zakładanie konta i „nie pamiętam hasła” to ta sama czynność: kod z listu, a razem z nim nowe hasło. Serwer nie mówi więc, czy konto już jest. Zmiana hasła wylogowuje inne urządzenia, a pierwsze ustawienie nie.
- Pomyłki przy haśle każą czekać coraz dłużej (`Zwloka`), ale nigdy na stałe, a kod z listu działa zawsze.
- Kto ma postęp na dwóch postaciach, wybiera: połączyć albo wziąć jedną. Łączenie opisuje `server/laczenie.ts`, a kasowanie wszystkich danych `server/usuwanie.ts`.
- **Nowe pole w `Player` albo nowy rodzaj zapisu w bazie trzeba dopisać do `RULES` i `MOVES` w `server/laczenie.ts`** (pilnują typy). Numer gracza schowany w środku innej rzeczy, na przykład `Baner.player`, trafia do spisu w `tests/konta.test.ts`: test mówi, czego brakuje.
- Klucze do Google, Facebooka i Resend: `docs/klucze-logowanie.md`. Bez kluczy: `node scripts/atrapy.ts`.
- Adres e-mail zna tylko serwer. Nie trafia do innych graczy, do dziennika ani do adresu strony.
- Listy wysyła jedna funkcja: `sendLetter(to, {subject, html, text}, key)` z `server/poczta.ts`. Liczy też, ile ich dziś wyszło.

## Pieniądze prawdziwe

- Kasa to **Stripe Checkout** (`server/api/kasa.ts`): przekierowanie na stronę Stripe i webhook z podpisem. Kart nie dotykamy. Zakup zapisujemy jako `zakup`, a potem `deliver` woła tego, kto zgłosił się przez `onPaid`.
- Produkty: `baner` (pierwszy miesiąc), `baner-dalej` (każdy następny), `bez-reklam`, `bilet` (abonament) i `bilet-raz` (jeden miesiąc). Ceny stoją w jednym miejscu, `shared/ceny.ts`. Przycisk kupna woła `kup(produkt, ref?)` z `client/kasa.ts`, a kasa sama pokazuje cenę, zgodę i podziękowanie.
- Na serwerze (`zakupy.ts`): `onPaid` daje, `onBack` zabiera po zwrocie albo sporze, a po wygranym sporze `onPaid` woła się drugi raz. `owns(g, gracz, produkt)` mówi, czy rzecz jest opłacona. Kto oddaje z `onPaid` napis, ten mówi, że nie ma już czego dać, i pieniądze wracają same. Kto łączy dwie postacie, przepisuje `player` w `world.zakupy` i w `world.banery` oraz numer w notatce `banery-blokady`. Kto kasuje postać, woła `forgetBanery(g, gracz, skrót miejsca)`: oddaje za niewykorzystane dni i pilnuje, żeby usunięcie konta nie zerowało limitów. Zwrot to stan zakupu `do-zwrotu` w bazie, więc nic nie czeka na Stripe, a nieudany ponawia się co 5 minut, także po restarcie.
- Baner (`server/banery.ts`) powstaje jako szkic, potem jest kupiony, a na końcu zatwierdzony w `/admin`. Ma własny numer i sam pamięta, na której ozdobie wisi. `image` ozdoby ustawia tylko serwer i tylko na zatwierdzoną grafikę.
- Baner kupuje się na miesiąc, jednorazowo. Czas (`server/banery-czas.ts`) rusza, gdy baner jest i zatwierdzony, i postawiony, i liczy się od zapisanej chwili: `zaMiesiecy(start, liczba wpłat)` z `shared/terminy.ts`, do końca polskiego dnia. Po końcu `tick` zdejmuje baner ze świata, a grafika i miejsce czekają 60 dni na przedłużenie.
- Kupno banera nie stawia go w świecie, a plansze przy drogach (`render/billboardy.ts`) to tylko dekoracja. Dopóki zapłacony baner nigdzie nie stoi, przypomina o nim kartka `ui/BanerCzeka.vue`. Nie znika sama: gracz go stawia albo klika „Nie teraz” i dowiaduje się, że baner czeka w menu, pod „Moje banery”. Odłożenie działa do następnego wejścia do gry i nigdzie się nie zapisuje. Po każdej zmianie banera serwer wysyła właścicielowi `banery`, a klient pyta wtedy o `/api/banery/moje`.
- Zwrot zawsze kosztuje opłatę Stripe, więc sprzedaż banerów ma limity. Wszystkie liczby stoją w `server/limity-banerow.ts`.
- Listy do właściciela wysyła `server/banery-listy.ts`, przez `sendLetter` z `server/poczta.ts`.
- Nośniki z `catalog/tablice.ts` (każdy typ z `image`) nie kosztują złotówek z gry. Półka otwiera dla nich `openPanel({kind: 'baner', id: 0, type})`, a `postaw` wymaga pola `baner`. Kto stawia ozdoby w inny sposób, musi je pominąć.
- Bez kluczy (`server/klucze.ts`) przyciski się nie pokazują. Nic nie udaje, że działa.
- Baner i gra bez reklam nie dają w grze niczego więcej. Bilet miesięczny daje więcej do zbudowania, ale nie przewagę nad innymi: zasady i pytania do każdej nowości są w [BILET.md](BILET.md).

### Bilet miesięczny

- Lista rzeczy i cena: `shared/bilet.ts`. **Kto dopisuje kupowanie, budowanie albo przebudowę, woła `needBilet(g, p, polka, {id, name})` z `server/do/wejscie.ts` obok `needLevel`.** Nie przy przestawianiu, naprawie, sprzedaży ani prezentach.
- W grze o to, czy coś jest na bilet, pyta tylko `client/bilet.ts` (`zBiletem`, `bezBiletu`, `zamiastCeny`). Bez kasy albo logowania na serwerze wszystkie trzy mówią „nie” i nic nie jest zamknięte. Znaczek na kafelku to `ZnakBiletu.vue`, a pasek zamiast ceny `ZBiletem.vue`.
- Czas biletu to lista kawałków (`server/bilet-czas.ts`): miesiące abonamentu mają daty od Stripe, a kupione i podarowane ustawiają się za nimi i nic z nich nie ginie. `maBilet` i `mojBilet` są w `bilet-stan.ts`, zmiany w `bilet.ts`, a umowy ze Stripe w `abonament.ts`.
- Zdarzenia Stripe przychodzą dwa razy i nie po kolei, więc `bilet-zdarzenia.ts` po każdym pyta Stripe o stan umowy, zamiast wierzyć kolejności. Nieudana opłata daje 7 dni zwłoki, a potem serwer sam kończy umowę.
- Kody robi się w `/admin/bilety` (`server/kody.ts`). Zostają po starcie nowego świata, tak samo jak konta, zakupy i banery.
- Cały obieg bez konta Stripe: `node scripts/atrapy.ts`, panel pod `/stripe`.

## Reklamy

- Reklama nigdy nie przerywa tego, co gracz robi. `przerwa('szlaban')` i inne chwile z `client/reklamy.ts` zgłasza ten, kto wie, że gracz i tak czeka: zamknięty szlaban, jazda pasażera, tankowanie, postój na stacji, wypadek, laweta. O częstości i o tym, kiedy nie wolno, decyduje moduł reklam, a wszystkie liczby stoją w `shared/reklamy.ts`. Kto pisze zajęcie, którego nie wolno przerwać, dopisuje je do `zajecie()`.
- Skrypty Google ładują się dopiero po zgodzie, a kto wyłączył reklamy, nie ładuje ich wcale. Pilnuje tego serwer: bez cookie `reklamy=tak` strona dostaje CSP, które nie wpuszcza nic cudzego.
- Pasek reklam obok świata zwęża płótno i interfejs. Szerokość ekranu gry to `100vw - var(--reklama, 0px)`, a nie `100vw`.
- `Player.bezReklam` ustawia zakup. Przy łączeniu dwóch postaci wystarczy, że miała je jedna.
- Billboardy przy drogach (`render/billboardy.ts`) to żarty rysowane w kodzie. Serwer o nich nie wie, a schodzą z drogi każdemu, kto coś buduje.

## Kto ma które pliki

| Część       | Pliki                                                                                                                                                                                                                               |
| ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ruch`      | znikająca postać, `shared/pomosty.ts`, `client/walk.ts`, `world.walkable`, `sim/plywanie.ts`                                                                                                                                        |
| `drobne`    | współrzędne, nazwy wsi i stacji, `do/kompas.ts`, `cechy/kompas.ts`                                                                                                                                                                  |
| `ludzie`    | `shared/ludzie.ts`, `render/chars/czlowiek*.ts`, `render/chars/ubrania.ts`, `ui/Start.vue`, `panele/Wyglad.vue`                                                                                                                     |
| `ubrania`   | `catalog/ubrania.ts`, `catalog/marki.ts`, `budynki/moda.ts`, `render/chars/nadruki.ts`, `panele/Butik.vue`                                                                                                                          |
| `statki`    | `do/statki.ts`, `sim/statki.ts`, `cechy/statki.ts`, `render/statki.ts`, panele `Stocznia`, `Statek`, `Statki`                                                                                                                       |
| `flota`     | `catalog/statki.ts`, `render/statki/`, `budynki/porty.ts`                                                                                                                                                                           |
| `salony`    | `budynki/salony.ts`, `VILLAGE_SHOPS`, `panele/Salon.vue`, `panele/Garaz.vue`                                                                                                                                                        |
| `swiatla`   | ozdoby: katalog, modele, `do/ozdoby.ts`, `cechy/ozdoby.ts`, `plany/ozdoby.ts`, panele `Ozdoby`, `Ozdoba`, chodniki                                                                                                                  |
| `publiczne` | `budynki/publiczne.ts` i modele                                                                                                                                                                                                     |
| `uslugi`    | `budynki/uslugi.ts`, `budynki/nowe-domy.ts` i modele, nowe rzeczy w `catalog/rzeczy.ts`                                                                                                                                             |
| `misje`     | `shared/misje.ts`, `do/misje.ts`, `sim/misje.ts`, `cechy/misje.ts`, `panele/Misje.vue`                                                                                                                                              |
| `miasta`    | granice, łączenie miejscowości, zasięg przystanków, `goals.ts`, `ui/Cel.vue`, `sim/towns.ts`, `sim/passengers.ts`, `do/town.ts`                                                                                                     |
| `pogoda`    | `shared/skutki.ts`, `sim/pogoda.ts`, `sim/kulig.ts`, `cechy/pogoda.ts`, `render/slady.ts`, `render/sanki.ts`, `shared/wiatr.ts`, `panele/Kalendarz.vue`, `ui/Zegar.vue`                                                             |
| `kasa`      | `api/kasa.ts`, `api/banery.ts`, `banery*.ts`, `zakupy.ts`, `client/grafika.ts`, `shared/ceny.ts`, `catalog/tablice.ts`, `panele/Baner.vue`, strona `/admin`                                                                         |
| `konta`     | `api/konta.ts`, `konta.ts`, `panele/Konto.vue`, zachęta do konta                                                                                                                                                                    |
| `ladowanie` | `shared/ladowanie.ts`, `sim/ladowanie.ts`, `client/ladowanie.ts`, `render/ladowarki.ts`, `ui/Ladowanie.vue`                                                                                                                         |
| `reklamy`   | `shared/reklamy.ts`, `client/reklamy.ts`, `cechy/reklamy.ts`, `do/reklamy.ts`, `strona/reklamy.ts`, `strona/klient/google.ts`, `render/billboardy.ts`, `panele/Reklamy.vue`, `ui/PasekReklam.vue`, zgoda na reklamy, CSP w `www.ts` |

Angielskie napisy każda część dopisuje do swojego pliku w `shared/i18n/en/`.
