---
adres: tankowanie-i-ladowanie
tytul: Tankowanie w Wykolejce: benzyna, prąd, wodór i laweta
nazwa: Tankowanie i ładowanie
opis: Ile kosztuje pełny bak, ile trwa ładowanie elektryka, za co płaci się przy ładowarce i jak zbudować własną stację paliw.
grupa: auta
kolejnosc: 12
obrazek: /obrazy/wiki/tankowanie.webp
zmiana: 2027-01-02
---

Auta w Wykolejce jeżdżą na jedno z trojga: benzynę, prąd albo wodór. Wszystko kończy się w tym samym miejscu, czyli dokładnie w połowie drogi między dwiema wsiami.

## Ile kosztuje pełny bak?

| Paliwo  | Za 100 pól        | Do pełna                                | Przykład                                                                 |
| ------- | ----------------- | --------------------------------------- | ------------------------------------------------------------------------ |
| Benzyna | {sto-pol:benzyna} | {do-pelna:benzyna} s                    | [{nazwa:auta/maluch}](@baza/auta/maluch): {pelny-bak:maluch}             |
| Prąd    | {sto-pol:prad}    | {laduje:megapasek} do {laduje:gniazdko} | [{nazwa:auta/teslunia-3}](@baza/auta/teslunia-3): {pelny-bak:teslunia-3} |
| Wodór   | {sto-pol:wodor}   | {do-pelna:wodor} s                      | [{nazwa:auta/neksio}](@baza/auta/neksio): {pelny-bak:neksio}             |

Prąd jest najtańszy i najwolniejszy, wodór odwrotnie, a benzyna stoi pośrodku i pachnie wakacjami. Gdy dystrybutor ma właściciela, dochodzi prowizja: {prowizja-zwykla}%, jeśli nikt jej nie ruszał, a najwyżej {prowizja-najwiecej}%. Na gminnym i na własnym nie ma jej wcale, a benzyna z własnego zbiornika jest w ogóle za darmo.

Dużo zależy od nogi. Z gazem w podłodze auto pali {noga-pali} raza tyle co powolutku, a jazda przez pole dokłada jeszcze {pole-pali}%. W mróz elektryki tracą zasięg najszybciej, o czym przypomina [pogoda](@wiki/pogoda).

## Jak zatankować

1. Stań najdalej jakieś jedno pole od dystrybutora albo ładowarki z twoim paliwem.
2. Wciśnij przycisk, który się pokaże: Zatankuj albo Podłącz.
3. Przy benzynie i wodorze poczekaj chwilę, a przy prądzie wysiądź i zajmij się czymś innym. Płaci się tylko za to, co wpłynęło.

Gminny dystrybutor z zegarem stoi przy komisach obok startu, więc pierwsze auto da się zatankować tam, gdzie się je kupiło.

Dystrybutor na benzynę ma zbiornik, a ten czasem jest pusty. Gminny doleje wtedy i tak, ale tylko do {gmina-doleje}% baku. Na stacji gracza trzeba poczekać na dostawę.

## Ile trwa ładowanie elektryka?

Tyle co naprawdę, prawdziwym zegarem. Dlatego nikt tu nie czeka przy słupku: podłącz auto, wysiądź, a nawet wyjdź z gry. Prąd płynie dalej, a na telefonie w „Moje pojazdy” widać, ile już jest i ile zostało.

| Ładowarka                                     | Od 10 do 80%                  | Od zera do pełna        | Potem za darmo                 | Dalej za minutę                | Najwyżej                      |
| --------------------------------------------- | ----------------------------- | ----------------------- | ------------------------------ | ------------------------------ | ----------------------------- |
| [Gniazdko z garażu](@baza/sklepy/gniazdko)    | {laduje-do-80:gniazdko}       | {laduje:gniazdko}       | {postoj-gratis:gniazdko}       | {postoj-stawka:gniazdko}       | {postoj-limit:gniazdko}       |
| [Słupek miejski](@baza/sklepy/slupek-miejski) | {laduje-do-80:slupek-miejski} | {laduje:slupek-miejski} | {postoj-gratis:slupek-miejski} | {postoj-stawka:slupek-miejski} | {postoj-limit:slupek-miejski} |
| [Superładowajka](@baza/sklepy/superladowajka) | {laduje-do-80:superladowajka} | {laduje:superladowajka} | {postoj-gratis:superladowajka} | {postoj-stawka:superladowajka} | {postoj-limit:superladowajka} |
| [Pasek megaładowarek](@baza/sklepy/megapasek) | {laduje-do-80:megapasek}      | {laduje:megapasek}      | {postoj-gratis:megapasek}      | {postoj-stawka:megapasek}      | {postoj-limit:megapasek}      |

Szybkie ładowarki ostatnie 20% sączą powoli, więc w trasie odjeżdża się przy 80.

## Za co płaci się przy ładowarce?

Za prąd, a potem za zajmowanie miejsca. Gdy bateria jest pełna, zaczyna się darmowy czas z tabeli. Przed jego końcem przyjdzie ostrzeżenie, a później licznik bije co minutę. Opłata ma granicę, nigdy nie robi długu i trafia do właściciela ładowarki. Po dojściu do granicy laweta odstawia auto na najbliższy parking. Na własnej ładowarce stoi się za darmo, choćby do wiosny.

## Ładowarka zajęta?

Gminne ładowarki stoją w wielu miejscowościach i czasem ładuje się na nich ktoś obcy. Po kilku minutach odjeżdża, a kartka przy aucie mówi, kiedy. Stań niedaleko i wybierz „Stań w kolejce”. Gdy przyjdzie twoja kolej, masz trzy minuty na podjazd i nikt się nie wepchnie. Ładowarek postawionych przez graczy obcy nie ruszają.

Po zielonych tablicach poznasz, kto jeszcze szuka gniazdka: mają je wszystkie auta na prąd i na wodór.

## Auto stanęło w polu. Co teraz?

Są dwa wyjścia.

**Kanister.** Kosztuje {cena:przedmioty/kanister}, powerbank do auta {cena:przedmioty/powerbank}, a butla wodoru {cena:przedmioty/butla}. Leżą w kiosku i na stacjach paliw. Każde dolewa {kanister-daje}% baku. Kto wozi kanister w plecaku, temu nigdy się nie przyda. Kto go zostawi w domu, będzie go potrzebował do wtorku.

**Laweta.** Za Malucha bierze {laweta:maluch}, za droższe auta więcej, ale nigdy ponad {laweta-najwiecej}. Gdy w baku jest prawie sucho, wiezie auto do najbliższego dystrybutora, w którym coś jest, i zostawia przynajmniej chlupnięcie paliwa. Gdy paliwo jeszcze jest, odstawia je pod dom. Nie przyjedzie w trakcie pościgu i nie ruszy cudzego auta. Laweciarz ma zasady.

## Jak zbudować własną stację

Na otwarcie wystarczy jedno stanowisko: [dystrybutor z zegarem](@baza/sklepy/dystrybutor-prl) za {cena:sklepy/dystrybutor-prl} ({poziom:sklepy/dystrybutor-prl} poziom) albo [gniazdko z garażu](@baza/sklepy/gniazdko) za {cena:sklepy/gniazdko} ({poziom:sklepy/gniazdko} poziom). Wodór zaczyna się od {cena:sklepy/wodor-slupek} i {poziom:sklepy/wodor-slupek} poziomu.

Droższe stanowiska są szybsze: szybki słupek leje {leje-szybciej:szybki-slupek} razy szybciej, a pasek megaładowarek napełnia baterię od 10 do 80% w {laduje-do-80:megapasek}, czyli zanim ostygnie hot dog. Ruchliwa trasa to doceni. Dołóż wiatę od {cena:sklepy/wiata-1}, pod którą wjadą auta. Na koniec postaw [kiosk z hot dogami](@baza/sklepy/kiosk-stacja) za {cena:sklepy/kiosk-stacja}. Płaci [czynsz](@wiki/czynsz), i to do {czynsz:sklepy/kiosk-stacja}, a poza tym sprzedaje kawę, kanistry i wyrzuty sumienia w bułce.

> Stawiaj przy trasie, a nie na końcu ślepej uliczki. Potem otwórz budynek i ustaw prowizję. Dystrybutory startują od {prowizja-zwykla}%, a jeśli dasz {prowizja-najwiecej}, będzie o tym mówić pół miasta.

Ładowarki i wodór działają same, a benzynę trzeba dowozić. Na otwarcie w zbiorniku jest {zbiornik-start} sztuk, a potem paliwo robi rafineria. Za to mieszkańcy tankują u ciebie sami i płacą tobie całą cenę. Wszystko po kolei opisuje [paliwo i rafineria](@wiki/paliwo).

Klientów ściągają dobre [drogi](@wiki/drogi). I to, że przez następne 500 pól nie ma żadnej innej stacji.
