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

## Zasady trasy

- Liczy się czas od teraz: dojście, czekanie na ten jeden kurs, jazda i postoje po drodze. Kolejność przystanków, pętlę i wahadło zna `shared/kursy.ts`.
- Jeżdżą tylko pojazdy z maszynistą, z miejscami dla ludzi i na chodzie, których właściciel nie zasnął (`zabiera`). Pojazd, który stoi dużo dłużej niż zwykle, wypada z rozkładu.
- Każda jazda dostaje 6 sekund kary. Dla paru sekund zysku nikt nie chce się przesiadać.
- Na peronie trzeba być 3 sekundy przed odjazdem i jeszcze o 10% czasu dojścia wcześniej, bo spóźnienie to cały obieg czekania. Pojazd z poprzedniego planu (`czym`) ma 10 sekund fory, żeby plan nie zmieniał zdania w kółko.
- „Unikaj opłat” zostawia tylko pojazdy gracza. Gdy z biletem byłoby szybciej, odpowiedź ma `platna`: ile by to trwało i kosztowało.
- Droga autem ma w `autem.myta` wszystkie bramki, za które ten kierowca zapłaci, a pasek nawigacji pokazuje ich sumę. Z „Unikaj opłat” prowadzi objazdem, o ile nie jest dłuższy o 300 pól (`server/sim/mytoNaDrodze.ts`).
- `kroki: []` znaczy, że nie ma żadnej drogi, a `null`, że gracz sam prowadzi: auto, statek albo pociąg. Wtedy zostaje strzałka prosto do celu, a po wyjściu droga liczy się od nowa.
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

## „Ile tego mam”

Przeglądarka zna tylko najbliższą okolicę, więc liczy serwer. Bez `type` odpowiada samymi liczbami `[stoi, w budowie]`, a z `type` dokłada listę do 600 najbliższych sztuk. Nowy sklep dostaje licznik dwiema linijkami: `liczMoje(co)` w skrypcie i `<Mam :co :type>` obok kafelka.

Pociągi, auta i statki mają już własne listy z miejscem („Pojazdy”, „Moje auta”, „Moje statki”), więc w salonach licznika nie ma.