# Nawigacja do pineski i „ile tego mam”

Gracz wskazuje miejsce na mapie i klika „Nawiguj”, a gra prowadzi go tam krok po kroku: pieszo, pociągami, tramwajami, autobusami i promami, z przesiadkami. Drogę liczy serwer, bo tylko on zna wszystkie kursy. Przeglądarka pilnuje, który krok trwa.

`shared/nawigacja.ts` to co innego: pasy ruchu autobusów. Wszystko, co opisuje ta strona, nazywa się w kodzie `podroz`.

## Co gdzie jest

| Plik | Co robi |
|---|---|
| `shared/podroz.ts` | `Podroz`, `Dojscie`, `Przejazd`: kroki, które serwer wysyła przeglądarce |
| `server/sim/rozklad.ts` | rozkład wszystkich kursów z czasami, których gra nauczyła się z odjazdów i przyjazdów |
| `server/sim/pieszo.ts` | zgrubna droga pieszo: zalew po kratkach 4 i 32 pól, z wodą, skałą i mostami |
| `server/sim/podroz.ts` | `zaplanuj`: szukanie w turach, każda tura to jeden przejazd więcej |
| `server/do/podroz.ts` | czynność `podroz` i kolejka z budżetem na takt |
| `server/do/mam.ts` | czynność `ile-mam`: liczniki i lista miejsc |
| `client/podroz.ts` | stan nawigacji, bieżący krok, strzałka, kiedy pytać od nowa, koniec |
| `client/ui/Podroz.vue` | zielony pasek pod kartą celu, a po dojściu żółty „Jesteś na miejscu” |
| `client/ui/trasaNaMapie.ts` | droga na mapie i mapce: pieszo kropki, pojazd ciągła kreska |
| `client/ui/Mam.vue`, `ileMam.ts`, `panele/GdzieMam.vue` | tabliczka „masz 3” na kafelku i lista „Gdzie to mam” |
| `server/sim/drogami.ts` | droga ulicami: dla kierowcy i dla taksówki |
| `client/ui/szukaj.ts`, `Szukaj.vue`, `server/do/mapa.ts` | wyszukiwarka na mapie i w taksówce |
| `client/ui/prowadzi.ts`, `Prowadzi.vue` | pasek „dokąd prowadzi strzałka” po „Prowadź” |
| `shared/taksowka.ts`, `server/do/taksowka.ts`, `server/sim/taksowka.ts` | taksówka: ceny i żarty, czynności, jazda |
| `client/taxi.ts`, `cechy/taxi.ts`, `panele/Taxi.vue`, `KursTaxi.vue` | taksówka: zamawianie i żółta kartka w trakcie kursu |
| `shared/utkniecie.ts`, `server/do/utkniecie.ts`, `cechy/utkniecie.ts` | „Nie mogę się ruszyć” |

## Zasady trasy

- Liczy się czas od teraz: dojście, czekanie na ten jeden kurs, jazda i postoje po drodze. Kolejność przystanków, pętlę i wahadło zna `shared/kursy.ts`.
- Jeżdżą tylko pojazdy z maszynistą, z miejscami dla ludzi i na chodzie, których właściciel nie zasnął (`zabiera`). Pojazd, który stoi dużo dłużej niż zwykle, wypada z rozkładu.
- Każda jazda dostaje 6 sekund kary. Dla paru sekund zysku nikt nie chce się przesiadać.
- Na peronie trzeba być 3 sekundy przed odjazdem i jeszcze o 10% czasu dojścia wcześniej, bo spóźnienie to cały obieg czekania. Pojazd z poprzedniego planu (`czym`) ma 10 sekund fory, żeby plan nie zmieniał zdania w kółko.
- „Unikaj opłat” zostawia tylko pojazdy gracza. Gdy z biletem byłoby szybciej, odpowiedź ma `platna`: ile by to trwało i kosztowało.
- `kroki: []` bez `autem` znaczy, że nie ma żadnej drogi, a `null`, że gracz sam prowadzi statek albo pociąg. Wtedy zostaje strzałka prosto do celu, a po wyjściu droga liczy się od nowa.
- Kto siedzi za kierownicą, dostaje `autem`: łamaną po ulicach (`sim/drogami.ts`), jej długość i to, ile zostanie od końca ulicy do celu. Pasek mówi „W lewo za 120 m” albo „Zawróć”, a zjazd w inną ulicę od razu pyta o nową drogę. Gdy ulice kończą się daleko od celu, zostaje strzałka na wprost.
- Droga autem ma w `autem.myta` wszystkie bramki, za które ten kierowca zapłaci, a pasek nawigacji pokazuje ich sumę. Z „Unikaj opłat” prowadzi objazdem, o ile nie jest dłuższy o 300 pól (`server/sim/mytoNaDrodze.ts`).
- **Nic nieodkrytego nie wychodzi z serwera.** Wsiąść można na przystanku, który gracz widział albo ma. Nieznany teren liczy się jak trochę gorszy ląd, więc droga nie zdradza, gdzie jest woda, a kreska cudzej linii przez nieodkryte jest prosta.

## Skąd rozkład

Nikt go nie pisze. `przyjechal` i `odjechal` z `sim/passengers.ts` mierzą każdy odcinek i postój, a nowy pomiar waży 40%, żeby korek zniknął po kilku kursach. Odcinek, którym nikt jeszcze nie jechał, liczy się z odległości i prędkości pojazdu. Po restarcie serwera nauka zaczyna się od nowa i trwa jeden obieg.

## Ile to kosztuje serwer

- Rozkład całego świata jest wspólny i służy wszystkim przez 4 sekundy.
- Wszystko jest generatorem: `stepPodroze` daje mu 3 ms na takt, a przy tłoku pytających 5 ms. Przeglądarka dostaje `pending` i pyta znowu po ćwierć sekundy.
- Jedna droga przy tysiącu pociągów i dwóch tysiącach przystanków to 20–120 ms pracy, rozłożone na takty.
- Zalew nie wczytuje kawałków mapy, których nie ma w pamięci. O taki teren pyta generator wprost i z grubsza.
- Przeglądarka pyta co 20 sekund, gdy ktoś idzie albo jedzie, co 9 na peronie i od razu, gdy coś poszło inaczej, ale nie częściej niż co 3 sekundy.

## Prowadzenie

- Nawigacja nie ma własnego celu. To tryb znacznika z `client/trop.ts` (`trop.nawigacja`), więc na mapie jest zawsze jedna pineska, a zdjęcie jej albo „Prowadź” gdzie indziej kończy nawigację.
- Strzałka patrzy 12 pól do przodu po drodze z serwera, a wokół domów i wiaty po dokładnej drodze z `findPath`, na ile sięga wczytana mapa.
- Samo wsiadanie (`cechy/peron.ts`) działa w trakcie nawigacji z dalszej odległości, ale tylko do pojazdu z trasy. Inny, który tu stanął, przechodzi pytaniem do serwera: może też tam jedzie.
- Po wejściu do środka klient od razu prosi o postój (`wysiade`), a po wyłączeniu nawigacji odwołuje tę prośbę, o ile gracz nie wybrał w tym czasie innego przystanku.
- `profile.bezOplat` pamięta przełącznik, a `trop` pamięta trwającą nawigację, więc odświeżenie strony jej nie przerywa.
- **Do znajomego** prowadzi `nawigujDo(id)`: pineska chodzi za osobą. Miejsce przychodzi tą samą odpowiedzią telefonu, co kropka na mapie, więc działa tylko to, na co ta osoba się zgadza. Takiej pineski nie widzi nikt inny. Gdy osoba wyjdzie z gry albo wejdzie do krainy, której gracz nie zna, nawigacja kończy się i mówi dlaczego.
- Zielony pasek to nawigacja krok po kroku, a pasek „dokąd prowadzi strzałka” to zwykłe „Prowadź” ze sklepów i kompasu. Ten drugi mówi też, kiedy strzałki nie ma: w pociągu, na promie i w trakcie wyścigu.

## Szukanie na mapie

Miejscowości, przystanki i znajomych zna przeglądarka. Budynki zna tylko w okolicy, więc wysyła serwerowi rodzaje pasujące do wpisanej nazwy (`szukaj`), a on oddaje najbliższe do 1500 pól. Obie strony pokazują wyłącznie to, co leży na odkrytych kawałkach mapy: gra nie prowadzi do krain, których gracz jeszcze nie widział. Polskie znaki i wielkość liter nie mają znaczenia, a słowa można wpisać w dowolnej kolejności i tylko do połowy.

## Taksówka

Ma ratować w potrzebie, a nie zastąpić własne auto i kolej.

- Cena to `25 + 0,9 · pola + 0,0006 · pola²`: 60 pól kosztuje 81 zł, 300 pól 349 zł, a 1000 pól 1525 zł. Liczy się długość drogi, a nie odległość w linii prostej. Kursów krótszych niż 15 i dłuższych niż 2500 pól nie ma.
- Jedzie do 15 pól na sekundę, a po dziurach najwyżej 8,5. Najszybsze auto ze sklepu ma 13, więc szybszy jest tylko pociąg.
- Najpierw jest wycena (`taxi`), a `taxi-zamow` wysyła cenę, którą gracz widział. Inna niż w ostatniej wycenie, starsza niż 2 minuty albo z miejsca dalej niż 14 pól znaczy odmowę, a nie dopłatę.
- Pieniądze schodzą, gdy taksówka rusza. Kto wysiądzie wcześniej, dostaje z powrotem różnicę między ceną całości a ceną tego, co przejechał. Odwołać czekającą taksówkę można za darmo.
- Znajomi z tego samego miejsca wsiadają po tym, kto płaci, i jadą za darmo. Taksówka czeka na nich z ruszeniem do 12 sekund, a na gracza, który zamówił, 90.
- Nie wozi towaru z plecaka i nie wozi ściganych: gra sprawdza to przy zamówieniu, przy wsiadaniu i tuż przed ruszeniem.
- Nie jedzie przez nieodkryte. Podjeżdża najwyżej 60 pól od gracza, zawsze na drogę, i przed zamówieniem mówi, ile trzeba dojść na początku i na końcu.
- Jazda to gotowa linia z prędkością w każdym punkcie, policzona raz, przy zamówieniu, więc takt kosztuje tyle, co przesunięcie jednego auta. Taksówka czeka przed zamkniętym przejazdem i podniesionym mostem, zwalnia przy ludziach i nikogo nie potrąca. Naraz jeździ ich najwyżej 40.

## Nie mogę się ruszyć

Kto przez 2,5 sekundy idzie i stoi w miejscu, dostaje przycisk. Jest też stale w menu. Po 5 sekundach bez ruchu serwer stawia postać w najbliższym miejscu, z którego da się dokądś pójść, nie dalej niż 14 pól, a następny raz jest za 5 minut. Nie działa w pojeździe, w trakcie pościgu ani na krawędzi podniesionego mostu: wszystkie takie powody są w `trzymaCos`.

## „Ile tego mam”

Przeglądarka zna tylko najbliższą okolicę, więc liczy serwer. Bez `type` odpowiada samymi liczbami `[stoi, w budowie]`, a z `type` dokłada listę do 600 najbliższych sztuk. Nowy sklep dostaje licznik dwiema linijkami: `liczMoje(co)` w skrypcie i `<Mam :co :type>` obok kafelka.

Pociągi, auta i statki mają już własne listy z miejscem („Pojazdy”, „Moje auta”, „Moje statki”), więc w salonach licznika nie ma.