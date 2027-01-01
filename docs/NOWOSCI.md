# Nowości: każda wersja przedstawia się sama

Każda zmiana, którą gracz może zauważyć, ma wpis w `src/shared/nowosci/`. Z tego jednego miejsca bierze je gra i strona:

- **Tam, gdzie zmiana jest**: zielona tabliczka „Nowe” świeci na przycisku (tylko dla `wielka: true`, bo gdy świeci cała półka, nikt nie wie, od czego zacząć), potem na zakładce i na kafelku, aż gracz dojdzie na miejsce. Tam na górze panelu czeka kartka z obrazkiem i zdaniem. Obejrzana znika na zawsze.
- **W świecie**: nowy budynek albo przystanek przedstawia się obok karty celu, gdy ktoś pierwszy raz do niego podejdzie.
- **Plansza z aktualizacją**: kto gra podczas wdrożenia, widzi przy przycisku odświeżenia numer i najwyżej trzy tytuły, najpierw te z `wielka: true`. Opisu tam nie ma, więc tytuł musi bronić się sam.
- **Kartka po aktualizacji**: raz na wersję, tylko dla kogoś, kto grał wcześniej, i dopiero gdy ma wolne ręce. Podsumowanie nieobecności (`ui.powrot`) czeka, aż ta kartka zniknie.
- **Panel „Co nowego”** w grze: wszystkie wersje, od największych rzeczy, z przyciskiem „Pokaż”. Wejście jest w Ustawieniach i w menu przy mapce.
- **Strona `/nowosci`** i `/en/whats-new` z kanałem RSS (`/rss/pl.xml`, `/rss/en.xml`).

Nowa osoba nie widzi żadnych tabliczek, bo dla niej nic się nie zmieniło.

## Jak dopisać

1. Folder wersji to `src/shared/nowosci/<numer>/`, na przykład `0.4`. W środku każda część ma swój plik, żeby kilka osób nie wchodziło sobie w drogę, a `index.ts` je składa.
2. Wpis to `Nowosc` z `typy.ts`: `id` na zawsze, `rodzaj` (`nowe`, `lepsze`, `naprawione`), `tytul`, `opis`, `gdzie` i `obraz`. Od wersji 0.11 każde `nowe` ma też `bilet`: `'wolne'` albo `'na-bilet'`. Jak zdecydować, mówi [BILET.md](BILET.md). Wpis o samym bilecie dostaje jeszcze `oBilecie: true`: w grze nie zobaczy go nikt na serwerze bez kasy ani przed poziomem 15. Takiego wpisu nie oznaczaj jako `wielka`, bo biletu nie reklamuje się tabliczką na pasku.
3. `gdzie` mówi, gdzie wpis ma się pokazać. Zmiana w trzech panelach to trzy miejsca w jednym wpisie, a nie trzy wpisy.
4. Angielski tekst trafia do słownika swojej części w `src/shared/i18n/en/`.
5. Obrazek na stronę dorabia `node scripts/obrazki-bazy.mjs nowosci`, gdy działa gra i `scripts/foto-serwer.mjs`.
6. Podgląd: `/studio/interfejs.html?nowosci=0.3` pokazuje kartkę po aktualizacji, a `?nowosci=0.3&widzi=wersja:0.4&panel=stacja` nowości w panelu.

### Co wpisać w `gdzie`

| Zapis | Gdzie się pokaże |
|---|---|
| `{panel: 'stacja'}` | na górze panelu, a tabliczka świeci na przycisku, który go otwiera |
| `{panel: 'budynki', karta: 'cud'}` | w tej zakładce; tabliczka świeci na zakładce |
| `{przycisk: 'most'}` | na półce narzędzi, także w szufladzie, albo w menu przy mapce, a kartka nad narzędziem |
| `{rzecz: 'budynek:zajezdnia'}` | na kafelku w sklepie, na górze jego panelu i przy samej budowli w świecie |

Rzecz, która leży w głębi panelu, dostaje dwa wpisy, zakładkę i siebie, i wtedy tabliczki prowadzą krok po kroku.

Panel `powrot` otwiera się tylko z danymi od serwera, więc w `gdzie` go nie ma.

Zakładka musi powiedzieć, kim jest: `data-karta="cud"` obok `role="tab"`. Kafelek z `Model.vue` mówi to sam, a inny potrzebuje `data-rzecz="przystanek:wiata"`.

## Jak pisać

- Tytuł mówi, co gracz teraz ma: „Kurs układa się sam”, a nie „Poprawki w kursach”.
- Opis mówi, co zrobić i gdzie, w jednym albo dwóch krótkich zdaniach. Bez „teraz możesz” i bez opowiadania, jak to działa w środku.
- Naprawiony błąd opisuje się tym, co gracz widział: „Domy nie stoją już na środku drogi”.
- Zmian, których nie widać, nie wpisujemy, chyba że gra wyraźnie przyspieszyła.

## Nowa wersja

1. Nowy folder `src/shared/nowosci/0.5/` z plikiem na każdą część i `index.ts`, który je składa. Najłatwiej skopiować `0.4`.
2. Wpis na górze listy `WERSJE` w `src/shared/nowosci/index.ts` i ten sam numer w `package.json`. Zero na końcu się pomija: `0.5.0` to wersja `0.5`.
3. Poprawka po wydaniu, na przykład `0.5.1`, to osobna wersja, może być jednym plikiem. Nie dopisuj jej do `0.5`: kto obejrzał całe `0.5`, nic by nie zauważył.
4. `SPRZED` w `index.ts` zostaje. Mówi tylko, od czego zaczynają postacie z czasów, gdy gra niczego nie pamiętała.

Bez wpisów wersja nie wychodzi. `tests/nowosci.test.ts` sprawdza, czy każde miejsce istnieje, obrazek da się narysować, tekst jest po angielsku i mieści się na kartce.

## Co już widziano

Zapisuje się przy postaci na serwerze (`Player.nowosci`), więc drugi komputer nie zaczyna od nowa: `od` to ostatnia wersja znana w całości, a `ids` to pojedyncze nowości z późniejszych. Zasady są w `src/shared/nowosci/index.ts`, a w grze wszystko idzie przez `src/client/ui/nowosci.ts`.
