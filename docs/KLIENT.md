# Klient: umowa między modułami

Najpierw przeczytaj [PROJEKT.md](PROJEKT.md). Tu jest to, czego trzymają się wszystkie części klienta, żeby dało się je pisać osobno.

## Układ

| Plik | Co robi |
|---|---|
| `net.ts` | Socket.IO, wpisuje wiadomości do `world` i `ui` |
| `world.ts` | stan okolicy: kawałki, tory, stacje, pociągi, ludzie; zdarzenia `world.on(...)` |
| `state.ts` | stan interfejsu `ui` i funkcje `act`, `openPanel`, `useTool`, `actions.*` |
| `profile.ts` | imię, wygląd, głośność, jakość; zapis w przeglądarce |
| `render/` | obraz 3D (Three.js), nie zna Vue |
| `ui/` | panele Vue, nie znają Three.js |
| `input/` | klawiatura, mysz, dotyk, pad |
| `audio/` | dźwięk |

Panele czytają `world.towns`, `world.stations`, `world.trains`, `world.crossings` (reaktywne mapy) i `ui`. Zmieniają świat tylko przez `act({t: ...})`, które samo pokazuje powód odmowy. Lista czynności jest w `shared/protocol.ts`.

## Układ współrzędnych 3D

- Pole (x, y) to kwadrat od (x, y) do (x+1, y+1). W Three.js: X = x, Z = y, Y w górę. Środek pola to (x+0.5, y+0.5).
- 1 pole = 1 jednostka. Ludek ma 0.9 wysokości, wagon 0.5 szerokości i 0.62 wysokości, dom 0.8–1.3, blok 2.5, drzewo 0.7–1.5.
- Kierunki 0–7 co 45°: 0 = północ = -Z, 2 = wschód = +X.

## Bryły

Wszystko powstaje z `Shape` w `render/kit.ts`: płaskie trójkąty z kolorem w wierzchołkach i jeden wspólny materiał `WORLD`. **Bez tekstur, bez własnych materiałów i świateł**, chyba że umowa modułu mówi inaczej. `glow: 1` to okno albo lampa świecąca nocą.

Funkcja budująca model zwraca `Shape` i jest czysta: te same argumenty dają ten sam kształt. Wynik trzymaj w pamięci podręcznej po stronie modułu.

Budżet: drzewo do 60 trójkątów, dom do 160, duży budynek do 500, człon pojazdu do 700.

## Wygląd świata

**Makieta z malowanego drewna i kartonu w pełnym słońcu.** Bryły proste, sylwetka czytelna z góry pod kątem 50°, jeden żart na obiekt. Kolory nasycone, ale ciepłe; cienie robi światło, więc nie maluj ich na bryłach.

| Rzecz | Kolory |
|---|---|
| trawa, łąka | `#8fbf4d` `#7fb045` |
| rzepak, zboże | `#f2cf2e` `#e0b04a` |
| las | `#3f7d3a` `#5a9a45`, brzoza `#a9c94f`, świerk `#2f6248` |
| ziemia, nasyp | `#a98a5c` `#8a7a68` |
| skała, śnieg | `#8d8690` `#f4f5fa` |
| woda | `#3f9fc7`, głęboka `#1f6a9c` |
| tynki | `#f3e6c8` `#e9b872` `#e08a6a` `#9cc5b0` `#b9c7e0` `#f0a9a0` |
| dachy | `#b8452f` `#7a3b35` `#4d5566` |
| granat | `#14284b` |
| żółty | `#f6c915` |
| czerwień | `#d8322a` |
| zieleń | `#1f8f5f` |
| biel | `#f7f5ee` |

## Interfejs

**Polskie kolejowe druki i tablice z tego samego pudełka co makieta.** Granatowa emaliowana tablica stacyjna z białą ramką w środku, żółty plakat „Odjazdy”, tekturowy bilet, pieczątka z datą. Narożniki są ścięte jak bryły w świecie, a przyciski mają grubość i wciskają się. Nie kopiujemy prawdziwych logo.

- Fonty: `Sofia Sans Extra Condensed` (nazwy, liczby, przyciski; grubość 700–800) i `Sofia Sans` (reszta, 400–600). Oba zmienne, z `@fontsource-variable`.
- Tekst najmniej 15 px, cele dotyku najmniej 44 px, kontrast 4.5:1. Panel na komputerze z prawej strony, na telefonie arkusz od dołu, najwyżej 60% wysokości. Środek ekranu zostaje pusty, bo tam jest gra.
- Krótko. Najwyżej jedno zdanie opisu na raz, żadnych tabel z liczbami. Różnicę pokazuj paskiem albo strzałką, a nie kolumną.
- Zawsze widać bieżący cel z postępem (`GOALS[ui.me.goal]`, licznik w `ui.me.stats`).
- Po polsku, bez form zdradzających płeć gracza („Kupione”, nie „Kupiłeś”). Bez emoji.
- Każdy przycisk działa myszą, dotykiem, klawiaturą i padem (nawigacja po DOM jest w `input/menu.ts`: atrybuty `data-nawigacja`, `data-start`, `data-zakladki`).

### Materiały (`style.css`)

| Klasa | Do czego |
|---|---|
| `szklo` | wszystko, co leży wprost na świecie: przepuszcza obraz, tekst biały |
| `tablica`, `plakat`, `niebo` | nagłówek panelu, ważna wiadomość, tło pod makietkę |
| `sciete` | sam ścięty narożnik; wielkość ustawia `--faza`, która się nie dziedziczy |
| `guzik` (`pelny`, `grozny`) | przycisk; barwy z `--lico` i `--bok` |
| `zakladki`, `wybor` | karty panelu (`aria-selected`) i wybór jednej z kilku opcji (`aria-pressed`) |

Żółty przycisk na ekranie jest jeden: najbliższa czynność. Ruch ma sprężynkę `--sprezyna`, a przy `prefers-reduced-motion` znika.

### Obrazki

Ikony i ilustracje to zdjęcia modeli z gry, a nie rysunki.

- `<Bryla znak="tory" :wys="46" />`: figurka z `bryly.ts`. Nową dopisuje się tam jako funkcję zwracającą `Shape`. Płaska `Ikona` zostaje dla małych znaków na przyciskach.
- `<Obraz>` i `<Scena>`: dowolny `Shape` jako obrazek albo nagłówek panelu na tle nieba. `klucz` musi opisywać wszystko, od czego kształt zależy. `ksztalt` dostaje proporcje kadru, a gotowe makietki są w `sceny.ts`.
- `sypnijZ(element)` z `konfetti.ts`: trójkąty na nagrodę. Awans pokazuje `Nagrody.vue`, zaliczony cel `Cel.vue`.

### Układ ekranu

- Lewa góra: konto i cel. Prawa góra: mapka, zegar świata i skróty. Dół: podpowiedź i półka z narzędziami, a w jeździe pulpit.
- Przycisk nowego panelu to jeden wiersz w `skroty.ts`. Na telefonie sam trafia do menu.
- `uklad.ts` decyduje, czy ekran jest ciasny. `Interfejs.vue` nadaje klasy `ciasno`, `lezy`, `panel`, `mapa`, `jazda`, `oczy`, `wybiera` i tylko tam elementy się przesuwają.
- W widoku ze świata (`ui.eyes`) zostaje konto, zegar, celownik i jedna podpowiedź. W kabinie zegary są w modelu, więc z pulpitu zostaje trasa, a na telefonie także manetki.
- W stylach `scoped` pisz `.oczy .blat`, a nie `:global(.oczy) .blat`: Vue gubi wtedy resztę selektora i styl trafia w cały interfejs.

## Kod

TypeScript, bez średników, pojedyncze apostrofy, wcięcie 2 spacje, bez spacji w nawiasach klamrowych, do 140 znaków. Komentarze po polsku i tylko o tym, dlaczego. Tylko składnia, którą Node umie wymazać (bez `enum` i właściwości w konstruktorze), importy z końcówką `.ts`.

Sprawdzanie: `npm run ts`, `npm test`, `npm run lint`. Zdjęcie strony: `node scripts/foto.mjs <adres> <plik.png>` (opcje w pliku). Zdjęcia zapisuj w `.podglad/` i **zawsze je obejrzyj**.
