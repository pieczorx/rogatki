---
adres: handel-miedzy-krainami
tytul: Handel w Rogatkach: po co wozić towar tak daleko
nazwa: Handel między krainami
opis: Miód kosztuje u siebie {sprzedaz:miod/110}, a na drugim końcu świata nawet {sprzedaz:miod/1870}. Jak cena rośnie z odległością i ile towaru da się zabrać naraz.
grupa: handel
kolejnosc: 12
obrazek: /obrazy/wiki/handel-miedzy-krainami.webp
zmiana: 2026-12-30
---

Każda z {krainy} [krain](@baza/krainy) ma jedną rzecz, z której słynie i na którą nie może już patrzeć. Na Łąkach to miód, na Sawannie kawa, na Solnisku sól. U siebie nikt tego nie chce. Trzy krainy dalej ustawi się po to kolejka.

## Ile warta jest odległość?

Cena zależy od tego, jak daleko jest od kupującego do najbliższego kawałka krainy, z której pochodzi towar. Blisko nie zarabia się nic. Potem rośnie równo:

| Odległość                 | Ile razy drożej niż w domu |
| ------------------------- | -------------------------- |
| 110 pól                   | {drozej:110}, czyli wcale  |
| 330 pól                   | {drozej:330}               |
| 500 pól                   | {drozej:500}               |
| 1000 pól                  | {drozej:1000}              |
| {cena-do-pol} pól i dalej | {drozej:1870}              |

[Miód](@baza/towary/miod) kupiony za {sprzedaz:miod/110} sprzedaje się po {sprzedaz:miod/500} na 500 polach, a na końcu świata po {sprzedaz:miod/1870}. [Obsydian](@baza/towary/obsydian) z wulkanicznych pól zaczyna od {sprzedaz:obsydian/110} i dochodzi do {sprzedaz:obsydian/1870}. W sąsiedniej wsi zapłacą grosze i na tym polega cała nauka: jedź daleko.

## Pierwszy handel krok po kroku

1. Znajdź kram z desek albo targ krainy. Blisko startu stoją gminne.
2. Kup tutejszy towar. Kram trzyma {lada-miesci:kram} sztuk i co minutę dostaje {lada-dowoz:kram} nowych, targ {lada-miesci:targ-krainy} i {lada-dowoz:targ-krainy}.
3. Zawieź go na kram albo targ w innej krainie. Lada sama podpowiada, gdzie w okolicy zapłacą najwięcej.
4. Sprzedaj. Za pierwszych {cel-ile:handel} sztuk cel dorzuca {nagroda:handel}.

Kram nie musi być twój, a jego właściciel bierze prowizję tylko od tego, co kupujesz, nie od tego, co sprzedajesz.

## Jak zabrać więcej?

Do plecaka wchodzi {plecak} sztuk. Plecak ze stelażem za {cena:przedmioty/stelaz} dodaje {daje:stelaz}, wózek babci za {cena:przedmioty/wozek} dodaje {daje:wozek}, ale liczy się tylko lepszy z nich. Prawdziwy skok daje auto zaparkowane najwyżej {bagaznik-pol} pól od ciebie: [Żuk z giełdy](@baza/auta/zuk) dokłada {bagaznik:auta/zuk}, a [Tir z pierogami](@baza/auta/tirowicz) {bagaznik:auta/tirowicz}. Kto ma [statek](@wiki/porty), może wozić towar między portami.

Na poważnie robi się to pociągiem. [Targ krainy](@baza/sklepy/targ-krainy) nie dalej niż 7 pól od przystanku wystawia nadwyżkę prosto na peron, zabierają ją wagony towarowe, a pociąg sprzedaje wszystko w dalekim mieście, gdy ty łowisz ryby.

## Czemu cena spada w trakcie sprzedaży?

Bo mają już dość. Za każdą kolejną sztukę płacą trochę mniej, aż do {apetyt-dno}% ceny. Najmniejsza wieś ma dość po {apetyt} sztukach, a każdy mieszkaniec dokłada do tego {apetyt-osoba}. W mieście na sto osób 30 sztuk idzie średnio za {srednio:30/100}% pełnej ceny, a 270 sztuk już tylko za {srednio:270/100}%.

Połowa apetytu wraca po {apetyt-minut} minutach. Lepiej więc nie rozładowywać tira w jednej wsi. Trochę tu, trochę w następnej i wszyscy zadowoleni.

## Materiały na budowę

Nie wszystko trzeba sprzedać. [Cuda świata](@wiki/cuda-swiata) i wyższe [domy](@wiki/budowanie) chcą marmuru, szkła czy bambusa. Hurtownia ma to wszystko, ale liczy sobie ponad dwa razy tyle, więc lepiej budować ze swojego. Podejdź do dowolnego swojego budynku i wyładuj plecak do podręcznego składu. Mieści się tam {sklad} sztuk każdego towaru, a na więcej potrzebny jest [magazyn](@wiki/surowce).

> Z pełnym plecakiem nie chodź po torach. Po [potrąceniu](@wiki/potracenia) cały niesiony towar przepada. Pociąg za to dojedzie punktualnie.
