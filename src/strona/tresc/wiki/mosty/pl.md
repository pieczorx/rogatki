---
adres: mosty
tytul: Mosty w Rogatkach: który zbudować i co utrzyma
nazwa: Mosty
opis: Od patyków za {cena:mosty/patyki} po kolosa dla pociągów. Który most utrzyma ludzi, auta albo skład, jak długi może być i czemu na nim zwalniasz.
grupa: kolej
kolejnosc: 10
obrazek: /obrazy/wiki/mosty.webp
zmiana: 2026-12-29
---

Każda rzeka w Rogatkach płynie dokładnie między tobą a czymś fajniejszym. Są trzy wyjścia: przepłynąć wpław z prędkością {plywanie} pola na sekundę, obejść albo zbudować most i poczuć się ważnie.

## Jak zbudować most

1. Weź narzędzie Most (klawisz **5**) i wybierz, jaki ma być. Na pasek wchodzi z celem „Postaw most”, a najpóźniej na {na-pasku:most} poziomie.
2. Obróć go klawiszem **R**, żeby stał od brzegu do brzegu. Tylko na wprost, bez zakrętów.
3. Gra pokaże cenę i powie, czy most sięgnie. Kliknij.
4. Poprowadź po nim tor albo drogę. Szyny kosztują jak zwykle {tor-pole} za pole.

Kolejność jest ważna: najpierw most, potem tor. Głęboki ocean odpada, a na jeziorze i w zatoce most musi widzieć drugi brzeg. A jeśli po rzece pływają [statki](@wiki/statki), sprawdź, czy zmieszczą się pod spodem: niski most zatrzyma każdy większy maszt.

## Co utrzyma który most?

To jedyna rzecz, której nie wolno pomylić. Kładka nie utrzyma auta, a most drogowy nie utrzyma pociągu.

| Most                                 | Dla kogo         | Poziom                    | Najwyżej pól wody          | Najtaniej               | Każde następne pole          |
| ------------------------------------ | ---------------- | ------------------------- | -------------------------- | ----------------------- | ---------------------------- |
| [Z patyków](@baza/mosty/patyki)      | Dla nikogo, pęka | {poziom:mosty/patyki}     | {przeslo:mosty/patyki}     | {cena:mosty/patyki}     | {cena-pola:mosty/patyki}     |
| [Kładka](@baza/mosty/kladka)         | Dla pieszych     | {poziom:mosty/kladka}     | {przeslo:mosty/kladka}     | {cena:mosty/kladka}     | {cena-pola:mosty/kladka}     |
| [Drewniany](@baza/mosty/drewniany)   | Dla aut          | {poziom:mosty/drewniany}  | {przeslo:mosty/drewniany}  | {cena:mosty/drewniany}  | {cena-pola:mosty/drewniany}  |
| [Kozłowy](@baza/mosty/kozlowy)       | Dla pociągów     | {poziom:mosty/kozlowy}    | {przeslo:mosty/kozlowy}    | {cena:mosty/kozlowy}    | {cena-pola:mosty/kozlowy}    |
| [Kamienny łuk](@baza/mosty/kamienny) | Dla wszystkich   | {poziom:mosty/kamienny}   | {przeslo:mosty/kamienny}   | {cena:mosty/kamienny}   | {cena-pola:mosty/kamienny}   |
| [Kratownica](@baza/mosty/kratownica) | Dla pociągów     | {poziom:mosty/kratownica} | {przeslo:mosty/kratownica} | {cena:mosty/kratownica} | {cena-pola:mosty/kratownica} |
| [Żelbet](@baza/mosty/zelbet)         | Dla wszystkich   | {poziom:mosty/zelbet}     | {przeslo:mosty/zelbet}     | {cena:mosty/zelbet}     | {cena-pola:mosty/zelbet}     |

Wyżej zaczynają się mosty znane z pocztówek: od {poziom:mosty/glenfajnal} poziomu {nazwa:mosty/glenfajnal}, po którym pociąg jedzie pełną prędkością, od {poziom:mosty/golden} {nazwa:mosty/golden}, od {poziom:mosty/akaszi} {nazwa:mosty/akaszi}. Wszystkie są na [liście mostów](@baza/mosty).

## Jak przejechać przez jezioro?

Długim mostem, bo rzeczne kończą się na dziewięciu polach. Długie sięgają nawet na {przeslo:mosty/grobla} i każdy ma inny charakter:

| Most                                 | Dla kogo       | Poziom                    | Najwyżej pól wody          | Każde następne pole          | Statki pod spodem    |
| ------------------------------------ | -------------- | ------------------------- | -------------------------- | ---------------------------- | -------------------- |
| [Tekowy U Bejn](@baza/mosty/ubein)   | Dla pieszych   | {poziom:mosty/ubein}      | {przeslo:mosty/ubein}      | {cena-pola:mosty/ubein}      | Tylko łódki          |
| [Pontonowy](@baza/mosty/pontony)     | Dla aut        | {poziom:mosty/pontony}    | {przeslo:mosty/pontony}    | {cena-pola:mosty/pontony}    | Tylko łódki          |
| [Grobla](@baza/mosty/grobla)         | Dla wszystkich | {poziom:mosty/grobla}     | {przeslo:mosty/grobla}     | {cena-pola:mosty/grobla}     | Łódki, przepustem    |
| [Fordoński](@baza/mosty/fordon)      | Dla wszystkich | {poziom:mosty/fordon}     | {przeslo:mosty/fordon}     | {cena-pola:mosty/fordon}     | Małe jachty          |
| [Siedem Mil](@baza/mosty/siedem)     | Dla aut        | {poziom:mosty/siedem}     | {przeslo:mosty/siedem}     | {cena-pola:mosty/siedem}     | Promy, środkiem      |
| [Rion Antirion](@baza/mosty/rion)    | Dla aut        | {poziom:mosty/rion}       | {przeslo:mosty/rion}       | {cena-pola:mosty/rion}       | Duże, między wieżami |
| [Czanakkale](@baza/mosty/czanakkale) | Dla wszystkich | {poziom:mosty/czanakkale} | {przeslo:mosty/czanakkale} | {cena-pola:mosty/czanakkale} | Prawie wszystkie     |

Wysoki most potrzebuje rozbiegu, więc im dłuższy, tym wyżej ma środek. Na krótkiej przeprawie nawet Czanakkale jest niskie.

## Czemu pociąg zwalnia?

Bo tani most trzeszczy. Na drewnianym kozłowym skład jedzie z {most-tempo:kozlowy}% prędkości, na kratownicy z {most-tempo:kratownica}%, a na wielkich wiaduktach z całą. Ograniczenie działa, dopóki nie zjedzie ostatni wagon, więc długi pociąg na wolnym moście ma czas na podziwianie widoków.

Szynobusowi na krótkiej linii to nie przeszkadza. Ekspresowi droższemu niż cała reszta twojej kolei już tak: {most-tempo:kozlowy}% z {predkosc:pociagi/ed250} to bardzo drogi sposób na oglądanie rzeki.

> Most czy objazd? Tor wzdłuż brzegu to {tor-pole} za pole i ziemia. Kozłowy nad czterema polami wody to {most:kozlowy/4}. Jeśli objazd ma więcej niż jakieś piętnaście pól, stawiaj most.

## Cel: {nagroda:most} za dowolny most

Jeden z celów każe postawić most i nie pyta jaki. Patyki nad strumykiem kosztują {cena:mosty/patyki} i się liczą. Nikogo nie utrzymają, ale w papierach jest porządek. Za to porządny most daje więcej doświadczenia: 5 punktów i po 2 za każde pole.

## Gdy zmienisz zdanie

Wraca {odkup}% pieniędzy. Najpierw zdejmij tor albo drogę, bo mostu nie da się wyciągnąć spod pociągu. A jeśli na drodze nie stoi rzeka, tylko góra, potrzebne są [tunele](@wiki/tunele-i-trakcja). O reszcie jezdni jest poradnik [drogi](@wiki/drogi).
