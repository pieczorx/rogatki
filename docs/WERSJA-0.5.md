# Wersja 0.5: kto co robi

Wersję robi kilka osób naraz, każda na swojej gałęzi `w05/<część>` odchodzącej od `wersja-0.5`. Zasady gry po zmianie są w [SUROWCE.md](SUROWCE.md), a dawne umowy zostają w mocy: [LINIE.md](LINIE.md), [DROGI.md](DROGI.md), [PROMY.md](PROMY.md), [AUTOBUSY.md](AUTOBUSY.md), [KLIENT.md](KLIENT.md), [STYL.md](STYL.md), [JEZYKI.md](JEZYKI.md), [NOWOSCI.md](NOWOSCI.md).

Świat na serwerze żyje. **Każdy zapis sprzed tej wersji musi się wczytać**, a to, co ktoś zbudował, stoi i działa jak przedtem. Nowe pole w zapisie jest nieobowiązkowe i ma sens, gdy go brak.

| Część | Zakres | Główne pliki |
|---|---|---|
| `ruch` | pętle bez zawracania, znaki kierunku, wybór peronu, mijanki, stacje końcowe, kurs po zmianie torów | `sim/trains.ts`, `sim/kurs.ts`, `sim/zasieg.ts`, `sim/semafory.ts`, `sim/rozjazdy.ts`, `sim/tramwaje.ts`, `shared/kursy.ts` |
| `ukladanie` | wiadukt jako osobna budowla, tory obok siebie, dworce pod kątem, drugi tor przy peronie | `shared/rail.ts`, `shared/pary.ts`, `shared/wiadukty.ts`, `shared/przystanki.ts`, `plany/tory.ts`, `plany/kolej.ts`, `render/models/wiadukty.ts` |
| `drogi` | skosy wszystkich dróg, przejazd na skos, przejścia między nawierzchniami, pobocze w lesie, aleja z dwoma torami | `shared/drogi.ts`, `shared/pasy.ts`, `shared/ukladanie.ts`, `render/jezdnie.ts`, `render/pobocze.ts`, `render/models/chodniki.ts` |
| `auta` | autobus i zaparkowane auto, laweta z wody, policja, szambiarka | `sim/auta.ts`, `sim/autobusy.ts`, `sim/policja.ts`, `cechy/auta.ts`, `cechy/ludzie.ts` |
| `woda` | głębokość rzek, promy i statki na rzekach, mijanie się promów, zajęcia na rejs | `sim/promy.ts`, `sim/torwodny.ts`, `sim/ruchwodny.ts`, `shared/zegluga.ts`, `shared/worldgen.ts` |
| `surowce` | magazyny, węzły, rozwożenie towaru, ciężarówki w ruchu, migracja składu | `sim/industry.ts`, `sim/rynek.ts`, `sim/magazyny.ts`, `do/surowce.ts` (nowy), `shared/surowce.ts` |
| `budowa` | czas budowy, wycena i dostawy materiałów, wygląd budowy | `do/budynki.ts`, `sim/budowy.ts` (nowy), `render/budowy.ts` (nowy), `plany/budynki.ts` |
| `flota` | modele magazynów, zakładów, ramp, ciężarówek i wagonów, widoczny ładunek | `catalog/ciezarowki.ts` (nowy), `render/models/budynki/magazyny.ts` (nowy), `render/vehicles/freight.ts`, `render/vehicles/ciezarowki.ts` (nowy), `render/models/stations-*.ts` |
| `finanse` | panel surowców, kasa z towarami pod spodem, statystyki, towar w panelu pociągu i stacji | `panele/Surowce.vue`, `panele/Finanse.vue` (nowe), `ui/Interfejs.vue`, `panele/Budynki.vue`, `sim/ksiega.ts` (nowy) |
| `poczatek` | pierwsze kroki, miejsca startu, misje, dźwięk przed wejściem | `shared/goals.ts`, `do/pierwsza.ts`, `misje/`, `ui/Start.vue`, `ui/Cel.vue`, `ui/Zadania.vue` |
| `pasazerowie` | kolejki na miarę miejscowości, wchodzenie na peron i wsiadanie, kamera, prezenty dla znajomych | `sim/passengers.ts`, `sim/okolica.ts`, `client/eyes.ts`, `do/telefon.ts`, `panele/Telefon.vue` |
| `tabor` | garaż pociągów, wyświetlacze, czyj to pociąg, prędkości, polskie autobusy | `do/rail.ts`, `sim/kraksy.ts`, `panele/Pociagi.vue`, `render/labels.ts`, `catalog/autobusy.ts`, `render/vehicles/autobusy.ts` |

Każda część ma swój plik w `src/shared/nowosci/0.5/` i w `src/shared/i18n/en/0.5/`. Nowe angielskie teksty idą tylko tam. Cudzy plik wolno ruszyć małą zmianą, gdy bez niej się nie da: bez przestawiania i bez zmiany znaczenia tego, co już jest.