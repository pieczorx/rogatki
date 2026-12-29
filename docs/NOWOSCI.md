# Nowości: każda wersja przedstawia się sama

Każda zmiana, którą gracz może zauważyć, ma wpis w `src/shared/nowosci/`. Z tego jednego miejsca bierze je gra i strona:

- **Tam, gdzie zmiana jest**: panel, zakładka, przycisk albo rzecz w sklepie pokazuje, co się w nich zmieniło, i to dopiero wtedy, gdy gracz tam trafi.
- **Panel „Co nowego”** w grze: cała wersja, od największych rzeczy, z przyciskiem „Pokaż”.
- **Strona z historią zmian**, po polsku i angielsku.

## Jak dopisać

1. Folder wersji to `src/shared/nowosci/<numer>/`, na przykład `0.4`. W środku każda część ma swój plik, żeby kilka osób nie wchodziło sobie w drogę, a `index.ts` je składa.
2. Wpis to `Nowosc` z `typy.ts`: `id` na zawsze, `rodzaj` (`nowe`, `lepsze`, `naprawione`), `tytul`, `opis`, `gdzie` i `obraz`.
3. `gdzie` mówi, gdzie wpis ma się pokazać. Zmiana w trzech panelach to trzy miejsca w jednym wpisie, a nie trzy wpisy.
4. Angielski tekst trafia do słownika swojej części w `src/shared/i18n/en/`.

## Jak pisać

- Tytuł mówi, co gracz teraz ma: „Kurs układa się sam”, a nie „Poprawki w kursach”.
- Opis mówi, co zrobić i gdzie, w jednym albo dwóch krótkich zdaniach. Bez „teraz możesz” i bez opowiadania, jak to działa w środku.
- Naprawiony błąd opisuje się tym, co gracz widział: „Domy nie stoją już na środku drogi”.
- Zmian, których nie widać, nie wpisujemy, chyba że gra wyraźnie przyspieszyła.

## Nowa wersja

Nowy folder, wpis na górze listy `WERSJE` w `src/shared/nowosci/index.ts` i ten sam numer w `package.json`. Bez wpisów wersja nie wychodzi: pilnuje tego `tests/nowosci.test.ts`.
