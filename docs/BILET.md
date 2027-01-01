# Bilet miesięczny: co jest płatne i dlaczego

Wykolejka jest darmowa i tak ją reklamujemy. Bilet miesięczny jest dla osób, które grają długo i chcą jeszcze więcej. Kto nigdy nie zapłaci, ma dostać całą, dobrą grę, a nie wersję próbną.

Lista rzeczy, próg i cena stoją w jednym pliku: `src/shared/bilet.ts`.

## Co daje bilet

- Największe okazy od poziomu 20: część cudów świata, wieżowców, aut, statków, pociągów, wagonów i tramwajów. To kilka procent katalogu. Gdy na jakiejś półce nic nie sięga poziomu 20, dokłada się nowe rzeczy, a nie zamyka tanie: tak w 0.11 powstał `shared/catalog/ekspresy.ts`, razem z wagonami dla wszystkich.
- Grę bez reklam, dopóki bilet jest ważny.
- Znaczek biletu przy imieniu.
- Więcej miejsca na drobiazgi.

## Zasady, których nie łamiemy

1. **Do poziomu 19 wszystko jest za darmo.** Nowa osoba długo nie powinna nawet wiedzieć, że jest coś płatnego.
2. **Każdy poziom od 20 w górę daje też coś bez biletu.** Nikt nie może utknąć.
3. **Co już masz, zostaje twoje.** Bilet sprawdza się tylko przy kupowaniu. Po jego końcu budynki stoją, pociągi jeżdżą i zarabiają, a wszystko da się przestawić i naprawić.
4. **Na bilet nie trafia nic, bez czego gra się psuje:** tory, drogi, mosty, wiadukty, semafory, przystanki, przejazdy, zajezdnie, magazyny, czat, znajomi, konto i bezpieczeństwo.
5. **Żaden cel ani misja nie może wymagać biletu.**
6. **Cena i zasady są widoczne przed kliknięciem „kup”.** Przy rzeczy na bilet widać znaczek, zanim ktoś na nią uzbiera. Zrezygnować da się w grze, jednym przyciskiem.
7. **Nie zabieramy.** Rzecz, która była darmowa, nie przechodzi na bilet w następnej wersji. Jedynym wyjątkiem jest lista startowa z wersji 0.11, gdy bilet powstał. Od tej pory trafiają na niego tylko rzeczy, których wcześniej nie było.
8. Bilet działa tylko wtedy, gdy serwer ma kasę i logowanie. Bez nich wszystko jest otwarte, bo nie byłoby jak go kupić.

## Gdzie o tym mówimy

Strona `/bilet-miesieczny` ([LANDING.md](LANDING.md#strona-o-bilecie-skład-z-okazami)) liczy wszystko z list w `src/shared/bilet.ts`, więc zmiana listy nie wymaga zmiany tekstów. W bazie rzeczy na bilet mają bilecik, a zasady opisuje też poradnik `poziomy-i-cele`. Cena jest na obrazku do udostępniania: po zmianie `node scripts/og.ts og/bilet`.

## Przy każdej nowej funkcji

Zanim nowość trafi do wersji, odpowiedz na te pytania po kolei. Pierwsze „tak” kończy sprawę.

1. Czy bez tego gra jest gorsza dla kogoś, kto gra pierwszy tydzień? **Dla wszystkich.**
2. Czy to poprawka, wygoda, sterowanie, dostępność albo coś, co chroni gracza? **Dla wszystkich.**
3. Czy potrzebują tego inni, żeby grać razem (wspólne tory, drogi, handel)? **Dla wszystkich.**
4. Czy ktoś bez biletu przegra przez to z kimś, kto go ma? **Dla wszystkich** albo zmień pomysł.
5. Czy to wielki okaz, ozdoba albo zabawa dla kogoś, kto ma już prawie wszystko? **Może być na bilet.**

Wątpliwości rozstrzyga się na korzyść wersji darmowej. Decyzję zapisuje się w dwóch miejscach, a `tests/bilet.test.ts` nie przepuści wersji bez niej:

- rzecz z katalogu od poziomu 20 trafia na listę `Z_BILETEM` albo `DLA_WSZYSTKICH` w `src/shared/bilet.ts`,
- wpis `nowe` w `src/shared/nowosci/` dostaje pole `bilet: 'wolne'` albo `bilet: 'na-bilet'`.
