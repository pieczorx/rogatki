---
adres: stacje
tytul: Przystanki w Rogatkach: gdzie stawiać i kiedy rozbudować
nazwa: Przystanki
opis: Gdzie postawić przystanek, ile osób mieści na każdym poziomie, czemu peron świeci pustkami i kiedy robi się z niego dworzec.
grupa: kolej
kolejnosc: 2
obrazek: /obrazy/wiki/stacje.webp
zmiana: 2026-12-28
---

Przystanek to miejsce, w którym ludzie czekają na twój pociąg i wyrabiają sobie o nim zdanie. Postaw go z głową, a będzie więcej ludzi i mniej zdań.

## Gdzie można postawić przystanek?

Przy prostym torze, z jednym wolnym polem obok na peron. Nie na łuku, nie na przejeździe i nie bliżej niż {przystanki-odstep} pola od następnego. W szczerym polu też można: trzy pola toru są wtedy w zestawie.

Przystanek wozi ludzi ze swojej okolicy, a nie z całego miasta. Przy stawianiu widać na ziemi koło, a każdy dom, który z niego skorzysta, ma zieloną obwódkę. Jedno zdanie mówi, ilu ludzi wsiądzie, dokąd pojadą i ile zapłacą. Gdy koło jest czerwone, nikt nie przyjdzie.

## Od przystanku do dworca

| Poziom     | Cena                | Mieści osób           | Ludzie przyjdą z           | Pociąg staje do          |
| ---------- | ------------------- | --------------------- | -------------------------- | ------------------------ |
| 1          | {przystanek-cena:1} | {przystanek-miejsc:1} | {przystanek-okolica:1} pól | {przystanek-staje:1} pól |
| 2          | {przystanek-cena:2} | {przystanek-miejsc:2} | {przystanek-okolica:2} pól | {przystanek-staje:2} pól |
| 3          | {przystanek-cena:3} | {przystanek-miejsc:3} | {przystanek-okolica:3} pól | {przystanek-staje:3} pól |
| 4          | {przystanek-cena:4} | {przystanek-miejsc:4} | {przystanek-okolica:4} pól | {przystanek-staje:4} pól |
| 5, dworzec | {przystanek-cena:5} | {przystanek-miejsc:5} | {przystanek-okolica:5} pól | {przystanek-staje:5} pól |

Kto się nie mieści na peronie, ten wraca do domu, więc pełny peron to uciekające pieniądze. Jeśli za każdym razem czeka komplet, rozbuduj go. Jeśli czeka garstka, kup im lepszy pociąg.

Ostatnia kolumna mówi o celności. Na małym przystanku trzeba stanąć tuż przy peronie. Na dworcu można hamować z wdziękiem zrzuconej szafy i też się liczy.

## Czemu peron jest pusty?

- **Nie ma dokąd jechać.** Ludzie przychodzą tylko wtedy, gdy tor prowadzi do innego przystanku, przy którym też coś jest.
- **Drugi przystanek jest za blisko.** Kilkanaście pól każdy przejdzie pieszo, a za kurs na sąsiednią ulicę płaci się grosze. Pełny bilet zaczyna się od {pelny-bilet} pól. Po samym mieście ludzi wozi [tramwaj](@wiki/tramwaje).
- **Nikt tu nie mieszka.** Liczą się domy i miejsca pracy w kole, a nie nazwa na tablicy.
- **Wieś jest mała.** Czterdziestu mieszkańców to w porywach kilkunastu podróżnych na minutę. Więcej mieszkań, więcej pasażerów.
- **Obok stoi drugi przystanek.** Każdy idzie na bliższy, więc dwa obok siebie dzielą się tymi samymi ludźmi.
- **Jest zima.** Najchętniej jeździ się wiosną, najmniej chętnie w mróz. Trudno mieć pretensje.

Pomaga dobry cel podróży. Kurort, targ albo pomnik na końcu linii potrafi wyciągnąć z domów nawet trzy razy więcej osób.

## Co jeszcze robi przystanek

- Do {kasa-pol} pól od niego kupisz pociągi i wagony, zajrzysz do warsztatu i weźmiesz [zlecenie](@wiki/jak-zarobic) z tablicy.
- Domy w promieniu {okolica-pol} pól płacą o {okolica-przystanek}% wyższy czynsz, bo każdy lubi mieszkać przy kolei i narzekać na hałas.
- Kopalnie i fabryki stojące kilka pól dalej ładują tu towar. Drewno, węgiel i zboże kupi każda sąsiednia wieś, dopóki nie ma dość. Fabryka przy tej samej linii ma pierwszeństwo i dość nie ma prawie nigdy.
- Gdy na twoim przystanku staje cudzy pociąg, dostajesz {cudzy-pociag}% jego biletów.
- Na peronie nikogo nie da się przejechać. To jedyne miejsce na świecie z taką gwarancją.

> Nadaj mu nazwę zaraz po postawieniu, bo wtedy pierwsza własna jest za darmo. Kliknij przystanek, a potem ołówek. Później zmiana kosztuje od {nazwa-przystanku:1}, a na dworcu od {nazwa-przystanku:5}, i tym więcej, im więcej ludzi zdążyło się do starej przyzwyczaić.

Jedna osoba może mieć 80 przystanków. Po zburzeniu wraca {odkup}% pieniędzy, razem z tym, co poszło na rozbudowę. Gdy stoją już dwa, pora na [maszynistę](@wiki/maszynisci) albo dłuższy [pociąg](@wiki/pociagi-i-wagony).
