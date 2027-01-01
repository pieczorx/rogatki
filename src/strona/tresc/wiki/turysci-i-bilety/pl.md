---
adres: turysci-i-bilety
tytul: Ceny biletów w Wykolejce: kto ile płaci i co z turystami
nazwa: Turyści i bilety
opis: Dokładny wzór na cenę biletu, czemu wygrywają długie trasy, kto bierze działkę i jak wozić turystów, którzy płacą o {turysta-placi}% więcej.
grupa: kolej
kolejnosc: 12
obrazek: /obrazy/wiki/turysci-i-bilety.webp
zmiana: 2026-12-29
---

W Wykolejce nikt nie jeździ na gapę. Każdy płaci przy wysiadaniu, kwota wyskakuje nad peronem i zostaje tylko pytanie, czemu taka mała. Już tłumaczymy.

## Ile kosztuje bilet?

**({bilet-start} + {bilet-pole} za każde pole) × wygoda pociągu**

Odległość mierzy się w linii prostej między przystankami. Łuki, objazdy i malownicze pomyłki idą na twój koszt.

| Odległość | [Drezyna](@baza/pociagi/drezyna) | Zwykły pociąg  | [Pędolino](@baza/pociagi/ed250) |
| --------- | -------------------------------- | -------------- | ------------------------------- |
| 15 pól    | {bilet-za:15/drezyna}            | {bilet-za:15}  | {bilet-za:15/ed250}             |
| 40 pól    | {bilet-za:40/drezyna}            | {bilet-za:40}  | {bilet-za:40/ed250}             |
| 100 pól   | {bilet-za:100/drezyna}           | {bilet-za:100} | {bilet-za:100/ed250}            |
| 200 pól   | {bilet-za:200/drezyna}           | {bilet-za:200} | {bilet-za:200/ed250}            |
| 500 pól   | {bilet-za:500/drezyna}           | {bilet-za:500} | {bilet-za:500/ed250}            |

Wnioski są dwa. Po pierwsze, poniżej {pelny-bilet} pól bilet tanieje aż do groszy, a na pociąg, który jedzie bliżej niż {najkrotszy-kurs} pól, nikt nie czeka, bo szybciej dojdzie. Do [tramwaju](@wiki/tramwaje) ludzie wsiadają od {tramwaj-od} pól. Po drugie, wygoda mnoży wszystko, więc [fotele i klimatyzacja](@wiki/pociagi-i-wagony) najszybciej zwracają się na długich trasach.

## Kto bierze swoją część?

- **Maszynista** zostawia sobie {maszynista-bierze}%. Gdy prowadzisz osobiście, zostają u ciebie, razem z nudą.
- **Właściciel przystanku** dostaje {cudzy-pociag}%, jeśli to nie ty.
- **Właściciel toru** dostaje {cudzy-tor} za pole, razy długość twojego pociągu. Po swoim jeździsz za darmo.
- **Twoja nieobecność.** Gdy nie ma cię w grze, wpada na początku {bez-ciebie}% pieniędzy, a z każdą godziną mniej.

## Skąd się biorą turyści?

Turysta płaci o **{turysta-placi}%** więcej niż zwykły pasażer. Pojawia się na przystanku, który stoi najdalej 14 pól od czegoś wartego zdjęcia: gejzeru, wodospadu, innego [cudu natury](@wiki/krainy) albo [cudu świata](@wiki/cuda-swiata), który ktoś zbudował. Dopłaca w obie strony: gdy tam jedzie i gdy wraca.

Cud natury sam z siebie ściąga około 18 turystów na minutę, nawet gdy w okolicy nie ma żywej duszy. Tyle daje wieś z ponad sześćdziesięcioma mieszkańcami, a tu nikomu nie trzeba stawiać domu.

## Jak zbudować linię dla turystów

1. Znajdź cud. Pomoże mapa (klawisz **M**), zwiedzanie albo pytanie na czacie.
2. Postaw przystanek najdalej 14 pól od niego.
3. Połącz go z przystankiem w mieście, i to dalekim. Turyści lubią odległość: daleki przystanek przyciąga ich kilka razy lepiej niż bliski.
4. Wyślij wygodny pociąg z [maszynistą](@wiki/maszynisci).

Przy 200 polach jeden turysta płaci w [Elfie](@baza/pociagi/en96) {turysta-za:200/en96}. Drezyna w tym samym czasie zarobi na kanapkę.

> Zaglądaj do kalendarza (klawisz **K**). W czasie festynu bilety do tego miasta są dwa razy droższe. W dzień zlotu podwójnie zarabiają parowozy, a w Dzień Bez Opóźnień każdy dostaje 1,5 raza więcej, o ile nie ma kraksy.

## Pory roku

Najchętniej jeździ się wiosną (o {chec:wiosna}% częściej niż zwykle), latem trochę częściej, jesienią normalnie, a najrzadziej zimą. Cena biletu się nie zmienia, zmienia się tylko tłum. Zima to więc dobra pora na remonty, nowe [przystanki](@wiki/stacje) i pług śnieżny.

## Czy można jechać za darmo?

Stań na peronie, a gdy pojazd podjedzie, wsiądziesz bez naciskania czegokolwiek. Chwilę wcześniej ekran odlicza, więc wystarczy krok w bok, żeby zostać. W środku wybierasz przystanek, na którym chcesz wysiąść.

Za darmo jedziesz swoim pociągiem. W cudzym płacisz właścicielowi {cudzym-20} za każde 20 pól, a gdy kieszeń jest pusta, jedziesz za nic. Wykolejka widziała gorsze rzeczy niż pasażer bez biletu.
