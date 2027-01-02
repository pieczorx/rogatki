# Styl i zasady obrazu

Czytaj razem z [PROJEKT.md](PROJEKT.md) (zasady gry) i [KLIENT.md](KLIENT.md) (układ kodu i interfejs). Tu jest wszystko o wyglądzie świata.

## Kierunek

**Kanciasta makieta low poly oświetlona jak film.** Płaskie ścianki, wyraźne krawędzie, proste i zabawne bryły, a do tego miękkie cienie, zacienione zakamarki, poświata i głębia ostrości. Z daleka ma wyglądać jak miasto z porządnej gry w budowanie miast, z bliska jak zabawka, którą chce się wziąć do ręki. Żadnych tekstur, żadnych zdjęć, żadnych czarnych obrysów.

Co odróżnia dobrą bryłę od nudnego pudełka:

- **Sylwetka czytelna z 25 pól.** Najpierw kształt, potem detal. Każda rzecz ma jeden znak rozpoznawczy (burger na dachu, przekrzywiona antena, za duży komin).
- **Trzy wielkości**: duża bryła, średnie dodatki (daszek, balkon, wykusz), drobiazg (klamka, doniczka, kratka wentylacyjna). Bez drobiazgu wygląda jak prototyp.
- **Fazy i odsadzki** zamiast gołych prostopadłościanów: `bevel`, cokół, gzyms, okap wystający poza ścianę. To na nich łapie się światło i cień.
- **Kolor**: 2–3 zgaszone odcienie i jeden mocny akcent. Neonowe kolory całych ścian są brzydkie. Jasność ścianek różnicuj o kilka procent (lista kolorów w `ico`, `shade`).
- **Różnorodność**: funkcja modelu dostaje ziarno i zwraca kilka wyraźnie różnych odmian (proporcje, dach, dodatki, kolor), nie tylko inny kolor.
- Jeden żart na obiekt. Napisy po polsku i krótkie, bez prawdziwych marek.

## Skala

1 pole = 1 jednostka. X = wschód, Z = południe, Y = góra. Płaski ląd ma Y = 0, tafla wody -0.22, torowisko w skale 0.7.

| Rzecz | Rozmiar |
|---|---|
| Postać | 0.56 z uszami, bez czapki; oczy na 0.4; duża głowa |
| Drzwi | 0.46 × 0.24 |
| Piętro | 0.5; parter ze sklepem 0.58 |
| Dom | 0.75–0.85 pola, 1–1.4 wysokości; kamienica 1.9–2.6; blok 3–4; wieżowiec 6–11 |
| Pojazd szynowy | 0.5 szeroki, 0.62 wysoki nad główką szyny |
| Auto | zwykłe 0.6 × 0.26 × 0.23, maluch 0.43, terenówka 0.32 wysokości; autobus 1.17 × 0.39 × 0.48, tir 1.51 |
| Jezdnia | 0.58 na dwa pasy, chodnik po 0.19 z każdej strony |
| Latarnia | 0.95 |
| Drzewo | 0.8–2.2, krzak 0.25–0.45 |
| Góry | do około 11 |

Jest **tryb pierwszoosobowy**: kamera stoi na 0.4 nad ziemią, 0.3 od ściany. Rzeczy przy ulicy i torze muszą wyglądać dobrze także stamtąd: boki i spody okapów mają istnieć, nic nie może wisieć w powietrzu.

## Bryły: `render/kit.ts`

`Shape` to trójkąty z kolorem. Podstawowe klocki: `box`, `bevel` (ścięte krawędzie), `gable`, `cylinder`, `barrel`, `lathe`, `ico` (kanciasta kula), `prism` (dowolny plan w górę, także wklęsły), `tube` (rura przez punkty), `quad`, `tri`. Składanie: `add` (obrót w pionie), `place` (dowolna macierz). Dodatkowe klocki są w `models/tools.ts` i `models/bits.ts`.

Cechy powierzchni ustawia `look({...})` (odtąd) albo `as({...}, s => ...)` (tylko w środku):

| Cecha | Co robi |
|---|---|
| `glow: 1` albo parametr `glow` | okno: ciepłe światło po zmroku, część gaśnie nad ranem |
| `neon: 0-1` | świeci własnym kolorem w dzień i w nocy: szyldy, sygnalizatory, klosze latarń |
| `gloss: 0-1` | połysk: lakier 0.6, szkło 0.9, mokry metal 0.8 |
| `sway: 0-1` | ugina się na wietrze. Wygodniej: `shape.bend(siła, wysokość)` na końcu |
| `season` | jak reaguje na porę roku, patrz niżej |

`season`: `zwykly` (zimą śnieg na wszystkim, co patrzy w górę), `lisc`, `trawa`, `igly`, `zboze`, `kwiat` (drzewo owocowe, wiosną w kwiatach), `czysty` (nigdy śniegu: wnętrza, ludzie, pojazdy), `odsniezany` (ulice, chodniki, perony, tory: tylko trochę śniegu). Kolor w modelu to zawsze **środek lata**; resztę robi shader. Zimą `lisc` i `kwiat` chudną o 0,07 z każdej strony, więc bryła cieńsza niż 0,14 wywraca się na lewą stronę: strzyżony żywopłot i dach z gałęzi to `igly`.

Budynek rysuje się z trawnikiem łąk, a `naPodlozu` z `render/podloza.ts` przemalowuje go na ziemię krainy, w której stoi: piasek, śnieg, popiół. Zielone zostają te, które z zieleni żyją (`ZIELONE`), i murawa boisk (`MURAWA`). Podłoga pod dachem namiotu albo altany to `czysty`, inaczej zimą napada do środka.

Funkcja modelu jest czysta (te same argumenty, ten sam kształt) i trzyma wynik w pamięci podręcznej.

**Jeden materiał `WORLD`** na wszystko. Własny materiał tylko tam, gdzie się bez niego nie da (woda, trawa w tysiącach kopii). Własny shader czyta wspólne zmienne z `render/env.ts` i musi obsłużyć mgłę. Świateł Three.js nie dodajemy: światło na ziemi robi `render/lamps.ts` (`lamps` w wyniku warstwy albo `lamps.flash` co klatkę).

Budżet trójkątów (jakość wysoka): drzewo 60–160, krzak 40, dom i kamienica do 1800, budynek 2×2 do 4700, człon pojazdu 900–2500, auto na ulicy 600–1650, auto gracza z bliska 850–2100, każde auto z daleka do 220, postać w ubraniu do 3600. Budynków pilnuje `tests/modele-swiata.test.ts`. Drobnica znika z daleka (`render/batch.ts`), więc gęste miasto to 4–5 mln trójkątów i około 700 rysowań. Na `stage.high === false` (telefon) wychodzi średnio 1,6–1,8 mln, bo cienie liczą się co drugą klatkę.

## Wagony na towar

Wagon pod jeden towar ma własny model w `render/vehicles/towar/<towar>.ts`, a w nim `Projekt`: `model` (pusty wagon), `loze` (gdzie leży towar) i w razie potrzeby `towar` (własny sposób pokazania ładunku). Klocki wspólne dla kilku wagonów są w `towar/czesci.ts`.

- Z boku i z góry od razu widać, co wozi, zanim jeszcze coś w nim leży: wiadro na węgiel, garnek na pierogi, kołyska na zwoje. Nazwa i żart z katalogu mówią, co ma być w modelu.
- Towar leży w tym, co go trzyma, i widać go z kamery nad pociągiem. Pusty wagon jest pusty, pełny wygląda na pełny.
- Dwa wagony na ten sam towar różnią się sylwetką, a nie tylko kolorem.
- Szkło nie jest przezroczyste. Ze szklanego naczynia rysuje się tylko dalszą ściankę, widzianą od środka, a z przodu same krawędzie i błyski, więc widać towar (`sloik`, `konfitura`). Gdy naczynie stoi pionowo, słup towaru daje `szklo: true` w łożu.
- Wagon mieszany ma przegródki. W każdej widać inny towar, więc `vehicleLoad` rysuje jedną przegrodę, a nie cały wagon.

Miary pojedynczego wagonu: 1200–3900 trójkątów, z daleka do 2300, szerokość do 0.29 w każdą stronę, wysokość poniżej 0.97, ładunek do 1200 trójkątów. Pilnuje ich `tests/modele-pojazdow.test.ts`.

## Podział plików i podpięcie

`render/diorama.ts` tworzy wszystkie części świata i co klatkę woła ich `update`. Warstwy kawałka 32×32 buduje `render/ground.ts`: funkcja `xxxLayer(chunk)` zwraca `{geometry, lamps?, extra?}`. **Nie zmieniaj `ground.ts`, `diorama.ts`, `kit.ts`, `env.ts`, `stage.ts`, `post.ts`, `lamps.ts`, `game.ts`** bez zgody prowadzącego; są wspólne. Brakuje Ci czegoś w `kit.ts`? Zrób to u siebie i napisz w raporcie.

## Podgląd

Serwer strony i przeglądarka już działają. **Nie uruchamiaj własnych** (RAM!).

```powershell
node scripts/zdjecie.mjs "miejsce=ulica&godzina=21" .podglad/moje/ulica.png
```

Parametry makiety (`studio/makieta.html`): `miejsce` = miasto, ulica, dworzec, przejazd, rzeka, most, tunel, gory, jezioro, las, pole, ludzie, przedmiescie, skos, wiadukt, przystan, pociag; `x`, `y`, `odleglosc`, `obrot` (stopnie), `nachylenie`; `oczy=x,y,wysokość,obrót,pochylenie` (widok z oczu; obrót 0 patrzy na północ); `pociag=0..9` (kamera jedzie za pociągiem; 7–8 to autobusy, 9 trolejbus); `godzina=0-24`; `pora` = wiosna, lato, jesien, zima albo liczba 0–4; `pogoda` = slonce, chmury, deszcz, burza, mgla, snieg, zamiec; `jakosc=niska`; `napisy=0`; `rozmycie=0`; `klapa=N&otwarty=0..1` (most zwodzony i N osób na krawędzi; `most=190|191`, `typ=taler`); `dane=plik` (inny świat z `.podglad/plik.json`, zapisany tak jak `makieta.json`); `narzedzie=` (narzędzie z `BuildTool` jako JSON) razem z `od=x,y` i `do=x,y` rysuje podgląd budowy, a `karta=1` dokłada do niego kartę z ceną. Opcje zdjęcia: `--rozmiar 1280x800`, `--telefon`, `--js "..."`, `--poczekaj ms`.

Arkusze modeli: `/studio/swiat.html?grupa=domy` (grupy w `studio/swiat.ts`, a przystanki mają `stacje`, `tramwaje` i `autobusy` z `&obrys=1`) i `/studio/pojazdy.html`. Auta: `/studio/auta.html` (parametry w nagłówku `studio/auta.ts`), a `?scena=skala`, `benzyna`, `prad`, `wodor` i `kawalki` pokazują wielkości i stacje złożone z kawałków. Dane makiety buduje `node scripts/makieta.ts`. Budynki w innych krainach: `/studio/krainy.html?kraina=pustynia&domy=namiot,dom,blok&odleglosc=12&nachylenie=42&kawalki=1`.

**Każde zdjęcie obejrzyj** i porównaj z kierunkiem u góry. Sprawdź dzień, noc, zimę i widok z oczu. Jeśli coś wygląda jak pudełko, jeszcze nie jest skończone.

## Praca równoległa

Kilka osób zmienia ten sam folder naraz. Każdy rusza tylko swoje pliki, nikt nie commituje, nie przełącza gałęzi i nie instaluje paczek. Typy: `node node_modules/vue-tsc/bin/vue-tsc.js --noEmit` (4 s; błędy w cudzych plikach pomiń). Testy: `node node_modules/vitest/vitest.mjs run tests/<plik>`.

**Używaj PowerShella, nie Basha.** W Git Bashu na tym komputerze każde `cd` wpada w pętlę tworzącą tysiące procesów.
