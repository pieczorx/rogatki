# Klient: umowa między modułami

Najpierw przeczytaj [PROJEKT.md](PROJEKT.md). Tu jest to, czego trzymają się wszystkie części klienta, żeby dało się je pisać osobno.

## Układ

| Plik         | Co robi                                                                         |
| ------------ | ------------------------------------------------------------------------------- |
| `net.ts`     | Socket.IO, wpisuje wiadomości do `world` i `ui`                                 |
| `world.ts`   | stan okolicy: kawałki, tory, stacje, pociągi, ludzie; zdarzenia `world.on(...)` |
| `state.ts`   | stan interfejsu `ui` i funkcje `act`, `openPanel`, `useTool`, `actions.*`       |
| `profile.ts` | imię, wygląd, głośność, jakość; zapis w przeglądarce                            |
| `render/`    | obraz 3D (Three.js), nie zna Vue                                                |
| `ui/`        | panele Vue, nie znają Three.js                                                  |
| `input/`     | klawiatura, mysz, dotyk, pad                                                    |
| `wiki/`      | wiki otwarta w grze: ramka ze stroną serwisu, jej historia i klawisz U          |
| `audio/`     | dźwięk                                                                          |

Panele czytają `world.towns`, `world.stations`, `world.trains`, `world.crossings` (reaktywne mapy) i `ui`. Zmieniają świat tylko przez `act({t: ...})`, które samo pokazuje powód odmowy. Lista czynności jest w `shared/protocol.ts`.

## Układ współrzędnych 3D

- Pole (x, y) to kwadrat od (x, y) do (x+1, y+1). W Three.js: X = x, Z = y, Y w górę. Środek pola to (x+0.5, y+0.5).
- Kierunki 0–7 co 45°: 0 = północ = -Z, 2 = wschód = +X.
- Skala, bryły, materiały i budżety: [STYL.md](STYL.md).

## Jedna klatka

`game.ts` składa wejście, sieć i obraz. `Diorama` trzyma wszystkie części świata i woła ich `update(f: Frame)`. Błąd jednej części trafia raz do konsoli i gasi tylko ją.

- Mapa rysuje się kawałkami 32×32 (`ground.ts`), każda warstwa osobno: `tracks`, `streets`, `nature`, `town`, `border`. Zmiana jednego pola przelicza tylko dotknięte warstwy.
- `batch.ts` układa trójkąty od największych. Dzięki temu z daleka i w cieniu jednym zakresem pomija się drobiazgi mniejsze niż piksel.
- Pora dnia, roku i pogoda wynikają z zegara serwera (`shared/climate.ts`), więc nic nie trzeba przesyłać. Shadery czytają je z `render/env.ts`.
- Widok z oczu i zza pleców liczy `eyes.ts`, a zabawy poza koleją `fun.ts` i `party.ts`. Kamera pyta o narysowaną ziemię (`world.relief`), a nie o tę, po której się chodzi, bo przy brzegu to dwie różne wysokości. Liście tuż przed oczami przygasza `render/liscie.ts`.
- Po peronach chodzi się tak, jak są narysowane: podłogę i ściany przystanku `render/podlogi.ts` odczytuje z modelu, więc nowy rodzaj przystanku nie potrzebuje osobnego opisu.
- Kto stoi na pasie dla czekających, tego pojazd zabiera sam. Zasady odliczania są w `wsiadanie.ts`, a `cechy/peron.ts` podaje im tylko świat.

## Interfejs

**Polskie kolejowe druki i tablice z tego samego pudełka co makieta.** Granatowa emaliowana tablica stacyjna z białą ramką w środku, żółty plakat „Odjazdy”, tekturowy bilet, pieczątka z datą. Narożniki są ścięte jak bryły w świecie, a przyciski mają grubość i wciskają się. Nie kopiujemy prawdziwych logo.

- Fonty: `Sofia Sans Extra Condensed` (nazwy, liczby, przyciski; grubość 700–800) i `Sofia Sans` (reszta, 400–600). Oba zmienne, z `@fontsource-variable`.
- Tekst najmniej 15 px, cele dotyku najmniej 44 px, kontrast 4.5:1. Panel na komputerze z prawej strony, na telefonie arkusz od dołu, najwyżej 60% wysokości. Środek ekranu zostaje pusty, bo tam jest gra.
- Krótko. Najwyżej jedno zdanie opisu na raz, żadnych tabel z liczbami. Różnicę pokazuj paskiem albo strzałką, a nie kolumną.
- Zawsze widać bieżący cel z postępem (`GOALS[ui.me.goal]`, licznik w `ui.me.stats`). Po głównej liście są to trzy cele naraz (`ui/cele/KartaDalej.vue`, opisy z `ui/cele/dalej.ts`). Cel jest „główny”, a misje, zlecenia i wydarzenia są „poboczne” i tak są podpisane.
- Przycisk, który samouczek ma pokazać palcem, dostaje atrybut `data-krok`. Szuka go `ui/Wskaznik.vue`, więc zmiana nazwy atrybutu gasi ramkę.
- Po polsku, bez form zdradzających płeć gracza („Kupione”, nie „Kupiłeś”). Bez emoji.
- Każdy przycisk działa myszą, dotykiem, klawiaturą i padem (nawigacja po DOM jest w `input/menu.ts`: atrybuty `data-nawigacja`, `data-start`, `data-zakladki`).

### Materiały (`style.css`)

| Klasa                        | Do czego                                                                     |
| ---------------------------- | ---------------------------------------------------------------------------- |
| `szklo`                      | wszystko, co leży wprost na świecie: przepuszcza obraz, tekst biały          |
| `tablica`, `plakat`, `niebo` | nagłówek panelu, ważna wiadomość, tło pod makietkę                           |
| `sciete`                     | sam ścięty narożnik; wielkość ustawia `--faza`, która się nie dziedziczy     |
| `guzik` (`pelny`, `grozny`)  | przycisk; barwy z `--lico` i `--bok`                                         |
| `zakladki`, `wybor`          | karty panelu (`aria-selected`) i wybór jednej z kilku opcji (`aria-pressed`) |

Żółty przycisk na ekranie jest jeden: najbliższa czynność. Ruch ma sprężynkę `--sprezyna`, a przy `prefers-reduced-motion` znika.

### Obrazki

Ikony i ilustracje to zdjęcia modeli z gry, a nie rysunki.

- `<Bryla znak="tory" :wys="46" />`: figurka z `bryly.ts`. Nową dopisuje się tam jako funkcję zwracającą `Shape`. Płaska `Ikona` zostaje dla małych znaków na przyciskach.
- `<Obraz>` i `<Scena>`: dowolny `Shape` jako obrazek albo nagłówek panelu na tle nieba. `klucz` musi opisywać wszystko, od czego kształt zależy. `ksztalt` dostaje proporcje kadru, a gotowe makietki są w `sceny.ts`.
- `sypnijZ(element)` z `konfetti.ts`: trójkąty na nagrodę. Awans pokazuje `Nagrody.vue`, zaliczony cel `Cel.vue`.

### Jak to działa?

Rzecz, której nikt nie zgadnie bez pytania, ma znak zapytania na karcie narzędzia albo na tablicy panelu. Pod nim jest jedna ruchoma makietka, najwyżej dwa zdania i link do poradnika.

- Najpierw popraw napis na przycisku albo podpowiedź przy odmowie. Karta jest dopiero wtedy, gdy zdanie nie wystarcza.
- Nowe objaśnienie to wpis w `objasnienia.ts`, scena w `makietki.ts` i angielski tekst. Reszta dzieje się sama. Nowa strona poradnika potrzebuje jeszcze adresu w `i18n/adresy.ts`.
- `gdzie` mówi, przy czym stoi znak: `narzedzie:mijanka`, `panel:przejazd`, `blad:brak-tuneli`. Pierwsze pasujące miejsce wygrywa.
- `samo` otwiera kartę przy pierwszym spotkaniu, raz w życiu. Dawaj je tylko tam, gdzie bez wyjaśnienia nic nie wyjdzie. Kartka z nowością ma pierwszeństwo.
- Makietka to funkcja chwili od 0 do 1. Ziemia i wysokość (`rama`) muszą być w każdej klatce te same, bo kadr liczy się z obrysu. Pilnuje tego `tests/objasnienia.test.ts`.
- Wszystkie karty naraz: `/studio/interfejs.html?objasnienia=1`.

### Układ ekranu

- Lewa góra: konto i cel. Prawa góra: mapka, zegar świata i skróty. Dół: podpowiedź i półka z narzędziami, a w jeździe pulpit.
- Przycisk nowego panelu to jeden wiersz w `skroty.ts`: sam trafia do menu, do działu z pola `dzial` (bez niego do „Gra”). Na wierzchu obok menu są trzy miejsca (`wierzch`) i więcej się nie zmieści.
- Narzędzie to jeden wiersz w `narzedzia.ts`. Do dziewięciu stoją na półce luzem, więc cała nauka pokazuje palcem samo narzędzie. Od dziesiątego leżą w szufladach (`grupa`), a na wierzchu zostają te bez grupy. Szuflada wysuwa się w miejscu, jedna naraz, i otwiera się sama, gdy narzędzie przyszło z klawisza.
- Tabliczka „Nowe” jest jedna, `.znaczek`, i świeci z dwóch powodów: gracz do czegoś dorósł albo rzecz przyszła z nową wersją. Oba zna `nowosci.ts`, a zasady są w [NOWOSCI.md](NOWOSCI.md).
- Sklepy na mapie i w panelu „Sklepy w okolicy” mają rodzaje z `shared/sklepy-obok.ts`, a znak i kolor z `sklepyObok.ts`. Adres sklepu, którego gracz nie widział, nie wychodzi z serwera: przeglądarka dostaje tylko stronę świata.
- „Prowadź” to jedno `prowadz(cel)` z `drogowskaz.ts`, dla budynku i dla miejsca bez budynku (`nazwa`).
- „Nawiguj” to jedno `nawiguj(x, y, nazwa, rozmiar)` z `client/podroz.ts`. Pasek trwającej nawigacji stoi pod kartą celu i jest jedynym elementem, który dokłada się tam na czas drogi. Zasady są w [NAWIGACJA.md](NAWIGACJA.md).
- Lista „Moje pojazdy” ma zasady w `pojazdy/lista.ts`: kolejność układa tylko gracz, odświeżenie jej nie rusza, a znak przy pojeździe zależy od tego, jak długo stoi (`TrainSummary.stoi`). Rysują się tylko widoczne wiersze, więc każdy ma tę samą wysokość. Lista pokazuje wszystko, co się ma: statki bez kursu, czyli takie, które nigdy nie miały kapitana, i samochody serwer dokłada tylko jej (`{t: 'pociagi', wszystkie: true}`), bo mapa, sklep i finanse pytają o to, co jeździ. Rowery i hulajnogi nosi się ze sobą, więc mają osobny panel `garaz`. Kilkadziesiąt pojazdów z kłopotami: `/studio/interfejs.html?panel=pociagi&flota=60`.
- `uklad.ts` decyduje, czy ekran jest ciasny. `Interfejs.vue` nadaje klasy `ciasno`, `lezy`, `panel`, `mapa`, `jazda`, `oczy`, `wybiera`, `czyta` i tylko tam elementy się przesuwają.
- W widoku ze świata (`ui.eyes`) zostaje konto, zegar, celownik i jedna podpowiedź, a podczas nauki także karta z celem. W kabinie zegary są w modelu, więc z pulpitu zostaje trasa, a na telefonie także manetki.
- W stylach `scoped` pisz `.oczy .blat`, a nie `:global(.oczy) .blat`: Vue gubi wtedy resztę selektora i styl trafia w cały interfejs.

### Mysz

Gra ma własną mysz, bo biała strzałka z Windowsa ginęła na śniegu. Obrazki i zmienne są w `client/mysz/`, a podpina je `style.css`, także w oknie wiki (`strona/style/wgrze.css`).

- W stylach pisz `cursor: var(--mysz-dlon)`, a nie `cursor: pointer`. Są `--mysz`, `--mysz-dlon`, `--mysz-chwyt`, `--mysz-trzyma`, `--mysz-zakaz` i `--mysz-pisanie`. Przycisk, link i pole mają swoją mysz same z siebie.
- Nowy obrazek to SVG do 32 px, z granatowym brzegiem i kremowym paskiem wokół niego: pierwszy widać na śniegu, drugi w nocy. Większy Chrome przy brzegu strony podmienia na systemową strzałkę.
- W widoku z oczu myszy nie ma, więc jej miejsce zajmuje `Celownik.vue` w tych samych kolorach.
- Pilnuje tego `tests/kursor.test.ts`. Na zdjęciu ze strony myszy nie widać, bo rysuje ją system.

- Lewy przycisk z narzędziem w ręku tylko stawia i ciągnie. Widok obraca prawy albo środkowy, a stuknięcie prawym odkłada narzędzie. O rolach przycisków decyduje `input/krawedz.ts`.
- Z narzędziem w ręku wskaźnik przy brzegu ekranu przesuwa widok (`profile.brzeg`, 0 = wcale). Nie działa nad panelem, półką i poza oknem, ani dla palca i pada.

### Wiki w grze

`ui.wiki` otwiera i zamyka okno, a `otworzWiki(adres?)` z `wiki/okno.ts` dba o resztę. W środku stoi w ramce zwykła strona serwisu, więc poradnik pisze się raz, a wyszukiwarka i filtry bazy działają bez drugiej wersji.

- Ramka powstaje przy pierwszym otwarciu i nie znika. Zamknięte okno ma `visibility: hidden` i `inert`, bo po `display: none` strona zgubiłaby przewinięcie. Po odświeżeniu gry zostaje sam adres (`wykolejka-wiki`).
- Strony zmieniają się przez `location.replace`, a „wstecz” i „dalej” ma `Trasa` z `wiki/trasa.ts`. Zwykła nawigacja w ramce dopisywałaby się do historii przeglądarki, więc systemowe „wstecz” chodziłoby po poradnikach, a potem wyszło z gry. Teraz zamyka tylko okno.
- Strona rozpoznaje ramkę (`src/strona/klient/podstawa.ts`), zdejmuje nagłówek, stopkę, reklamy i wszystko z `data-graj`, a grze wysyła wieści `Wiesc` z `shared/wiki.ts`. Tam jest też `dokad()`: wiki i baza zostają w oknie, reszta idzie do nowej karty.
- Otwarta wiki to dla gry to samo co panel, więc pytaj o `wOknie()`, a nie o `ui.panel`. Panel pod spodem czeka, a nowy panel albo narzędzie ją zamyka.
- Klawisze łapie `pilnujWiki()` przed całą grą. Gdy klawiatura jest w ramce, gra nie dostaje żadnych, także puszczenia: trzymane klawisze zapomina już przy otwarciu.

### Nowa wersja w trakcie gry

Kto gra podczas wdrożenia, widzi planszę `Aktualizacja.vue`, a nie „Utracono połączenie”. Etapy karty to `ui.phase`, a przejścia między nimi zna tylko `fazaPo()` z `client/wersja.ts`.

| Etap | Skąd | Co widać |
|---|---|---|
| `aktualizacja` | serwer wysłał `aktualizacja`, zanim się wyłączył | „Gra się aktualizuje”, szlaban zamknięty, gra łączy się sama |
| `nowa-wersja` | serwer po powrocie wysłał `nowa-wersja` | „Nowa aktualizacja” i jeden przycisk; gra nie łączy się już w tle |
| `rozlaczono` | połączenie zerwało się bez zapowiedzi | „Utracono połączenie”, tak jak zawsze |

- Serwer wrócił w tej samej wersji: plansza znika i gra się dalej. W innej: dalej tylko przez przycisk. Gra nigdy nie odświeża się sama.
- Plansza to `<dialog>` z `showModal()`, więc reszta gry nie reaguje na mysz, palec ani Tab, a klawisze łapie przed całą grą. Pytaj o `aktualizuje()` ze `state.ts`, gdy coś ma na ten czas ucichnąć albo stanąć.
- `odswiez()` najpierw sprawdza, czy serwer stoi, bo inaczej zamiast gry byłby błąd przeglądarki. Gdy po odświeżeniu wraca ta sama stara gra, plansza mówi, że nowa jest jeszcze w drodze, i czeka na następne naciśnięcie.
- Numer i tytuły przychodzą z serwera, bo stara karta nie zna nowości, których jeszcze nie ma. Poprawka bez nowego numeru pokazuje samo „Nowa aktualizacja”.
- Podgląd: `/studio/interfejs.html?faza=aktualizacja` i `?faza=nowa-wersja&nowa=0.11`, a z `&wdrodze=1` po odświeżeniu, które nic nie dało. Zdjęcia: `docs/zrzuty/aktualizacja/`.

## Kod

TypeScript, bez średników, pojedyncze apostrofy, wcięcie 2 spacje, bez spacji w nawiasach klamrowych, do 140 znaków. Komentarze po polsku i tylko o tym, dlaczego. Tylko składnia, którą Node umie wymazać (bez `enum` i właściwości w konstruktorze), importy z końcówką `.ts`.

Sprawdzanie: `npm run ts`, `npm test`, `npm run lint`. Zdjęcie strony: `node scripts/foto.mjs <adres> <plik.png>` (opcje w pliku). Zdjęcia zapisuj w `.podglad/` i **zawsze je obejrzyj**.
