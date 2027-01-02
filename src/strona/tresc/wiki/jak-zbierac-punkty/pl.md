---
adres: jak-zbierac-punkty
tytul: Jak szybko zbierać doświadczenie w Wykolejce
nazwa: Jak zbierać punkty
opis: Wszystkie źródła doświadczenia w jednej tabeli, co je mnoży, ile trwa każdy awans i co robić na początku, a co na trzydziestym poziomie.
grupa: start
kolejnosc: 4
obrazek: /obrazy/wiki/jak-zbierac-punkty.webp
zmiana: 2027-01-02
---

Najkrócej: na początku trzymaj się celów, potem niech pracują pojazdy z maszynistą i domy, a na końcu pilnuj mnożników. Ile brakuje i co daje najwięcej właśnie tobie, pokazuje ekran poziomu. Otwiera go kliknięcie w liczbę w lewym górnym rogu.

## Co ile daje

| Za co                                         | Punkty                                                        |
| --------------------------------------------- | ------------------------------------------------------------- |
| Pasażer dowieziony na miejsce                 | 1                                                             |
| [Czynsz](@wiki/czynsz)                        | 1 za każde 25 zł                                              |
| Sztuka [towaru](@wiki/surowce) u odbiorcy     | 1                                                             |
| Gotowy budynek                                | 10 i jeszcze 1 za każde 150 zł jego ceny                      |
| Działka                                       | 5 i jeszcze 1 za każde 150 zł                                 |
| Cel z głównej listy                           | {cel-punktow} razy jego numer na liście                       |
| [Cel po głównej liście](@wiki/cele-bez-konca) | {cel-zwykly} drogi do następnego poziomu, a wielki {cel-duzy} |
| Zlecenie                                      | 12 i jeszcze 1 za każde 60 zł nagrody                         |
| [Misja](@wiki/misje)                          | od kilkunastu, im dalej i trudniej, tym więcej                |
| Nowy pojazd                                   | od 10                                                         |
| Auto albo statek                              | 10 i jeszcze pierwiastek z ceny                               |
| Pole toru                                     | 0,3                                                           |
| Przystanek                                    | 5, a rozbudowa od 20                                          |
| Most albo wiadukt                             | 5 i jeszcze 2 za każde pole                                   |
| Zdobyty [szczyt](@wiki/gory)                  | od 8 w górę, im wyżej, tym więcej                             |
| Ucieczka [policji](@wiki/policja)             | 60                                                            |
| Odkryty sekret                                | {sekret-punktow}                                              |
| Pełna strona [albumu](@wiki/album)            | 40                                                            |
| Ryba                                          | od 4 do kilkunastu                                            |
| Nowy kawałek mapy                             | 1                                                             |
| Rzecz znaleziona w trawie                     | 2                                                             |
| Kierowca uratowany z przejazdu                | 6 i ciepło na sercu                                           |

Pasażer za jeden punkt wygląda skromnie, ale to on i czynsz robią prawie cały wynik. Przygód nikt ci nie zabrania, tylko na trzydziestym poziomie ryby niczego już nie przyspieszą.

## Co mnoży punkty

Mnożniki działają razem, więc dobry obiad przy dyplomie na ścianie daje więcej niż każde z osobna.

**Książki działają zawsze**, także gdy śpisz. Liczy się tylko najlepsza z nich.

| Rzecz                                                            | Ile więcej           | Cena                           | Od poziomu              |
| ---------------------------------------------------------------- | -------------------- | ------------------------------ | ----------------------- |
| [{nazwa:przedmioty/notes}](@baza/przedmioty/notes)               | {daje:notes}%        | {cena:przedmioty/notes}        | {rzecz-od:notes}        |
| [{nazwa:przedmioty/encyklopedia}](@baza/przedmioty/encyklopedia) | {daje:encyklopedia}% | {cena:przedmioty/encyklopedia} | {rzecz-od:encyklopedia} |
| [{nazwa:przedmioty/dyplom}](@baza/przedmioty/dyplom)             | {daje:dyplom}%       | {cena:przedmioty/dyplom}       | {rzecz-od:dyplom}       |

**Jedzenie działa chwilę, ale mocno.** [{nazwa:przedmioty/sernik}](@baza/przedmioty/sernik) to {daje:sernik}% więcej przez {dziala-minut:sernik} min, [{nazwa:przedmioty/trufle}](@baza/przedmioty/trufle) {daje:trufle}% przez {dziala-minut:trufle} min, a [{nazwa:przedmioty/zloty-burger}](@baza/przedmioty/zloty-burger) aż {daje:zloty-burger}% przez {dziala-minut:zloty-burger} min, tylko że smażą go w kasynie.

**Szkoły działają na czynsz.** Własna szkoła podnosi punkty z twoich domów w zasięgu: [{nazwa:sklepy/szkolka}](@baza/sklepy/szkolka) o {moc:szkolka}% do {siega:szkolka} pól, a [{nazwa:sklepy/politechnika}](@baza/sklepy/politechnika) od {budynek-od:politechnika} poziomu o {moc:politechnika}% do {siega:politechnika} pól. Działa najmocniejsza, więc jedna w środku dzielnicy jest lepsza od trzech obok siebie. Reszta jest w poradniku o [usługach](@wiki/uslugi).

**Kometa podwaja wszystko.** Kiedy leci, mówi [kalendarz](@wiki/pory-roku-i-wydarzenia).

> Punkty za budynek wpadają dopiero wtedy, gdy znikają rusztowania. Zjedz coś dobrego tuż przed końcem dużej budowy, a cała wpadnie z mnożnikiem.

## Ile trwa awans

Każdy poziom kosztuje o {awans-drozej} punktów więcej niż poprzedni i nigdy się to nie kończy. W ostatnich kolumnach jest czas gry przy dwóch tempach: spokojnym i takim, jakie ma ktoś z pełnym taborem i całą dzielnicą domów.

| Poziom | Razem do niego     | Do następnego | 10 000 na godzinę     | 80 000 na godzinę     |
| ------ | ------------------ | ------------- | --------------------- | --------------------- |
| 2      | {doswiadczenie:2}  | {awans:2}     | {awans-trwa:2/10000}  | {awans-trwa:2/80000}  |
| 5      | {doswiadczenie:5}  | {awans:5}     | {awans-trwa:5/10000}  | {awans-trwa:5/80000}  |
| 10     | {doswiadczenie:10} | {awans:10}    | {awans-trwa:10/10000} | {awans-trwa:10/80000} |
| 20     | {doswiadczenie:20} | {awans:20}    | {awans-trwa:20/10000} | {awans-trwa:20/80000} |
| 30     | {doswiadczenie:30} | {awans:30}    | {awans-trwa:30/10000} | {awans-trwa:30/80000} |
| 50     | {doswiadczenie:50} | {awans:50}    | {awans-trwa:50/10000} | {awans-trwa:50/80000} |

Co który poziom odblokowuje, jest w poradniku o [poziomach i celach](@wiki/poziomy-i-cele).

## Co robić na którym etapie

**Początek.** Cele, jeden po drugim. Przy okazji powstaje pierwsza linia, a od {narzedzie:maszynista} poziomu prowadzi ją [maszynista](@wiki/maszynisci) i punkty wpadają same. Notes kosztuje tyle co obiad, więc kup go od razu.

**Środek gry.** Zapełnij limit pojazdów, bo każdy z nich codziennie coś dowozi. Zarobione pieniądze wkładaj w domy: raz dostajesz punkty za budowę, a potem już zawsze za czynsz. Gdy domów jest kilka, postaw między nimi szkołę. Od {rzecz-od:dyplom} poziomu odłóż na dyplom: podnosi wszystko naraz i nigdy się nie kończy.

**Wysokie poziomy.** Tu pracuje liczba, nie spryt. Sprawdzaj, czy żaden pojazd nie stoi w garażu albo bez pasażerów, nie trzymaj milionów w kieszeni i jedz przed każdą dużą budową. Skąd brać pieniądze, opowiada [jak zarobić](@wiki/jak-zarobic).

## Punkty, gdy cię nie ma

Pojazdy z maszynistą jeżdżą jeszcze {bez-ciebie-godzin} godzin po twoim wyjściu i za każdego pasażera oraz sztukę towaru dalej dostajesz pełny punkt. Książki też wtedy działają, jedzenie nie. Czynsz za ten czas daje pieniądze, ale punkty tylko dzięki szkołom: lekcje odbywają się i bez ciebie.
