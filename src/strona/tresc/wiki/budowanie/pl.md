---
adres: budowanie-domow
tytul: Budowanie domów w Rogatkach: od papówki do wieżowca
nazwa: Budowanie domów
opis: Jaki dom postawić najpierw, gdzie wolno budować, jak przerobić chatę na coś porządnego i kiedy potrzeba stali i szkła ze składu.
grupa: ziemia
kolejnosc: 11
obrazek: /obrazy/wiki/budowanie.webp
zmiana: 2026-12-29
---

Na początek szałas za {cena:domy/szalas}, żeby zaliczyć cel, a zaraz potem [chata z papy](@baza/domy/papowka) za {cena:domy/papowka}. Mieści {lokatorzy:domy/papowka} osób, wygląda, jakby stawiano ją w trakcie kłótni, i zwraca się w {zwrot:domy/papowka}. Tego nie obieca żaden deweloper.

## Co postawić najpierw?

Cel za pierwszy dach daje {nagroda:szalas}, więc szałas wychodzi z zyskiem, a przy trzecim budynku wpada kolejne {nagroda:trzy}. Potem warto patrzeć, ile dom przynosi, kiedy jest pełny:

| Dom                                     | Cena                  | Poziom                  | Ludzie                     | Czynsz                  | Zwraca się w           |
| --------------------------------------- | --------------------- | ----------------------- | -------------------------- | ----------------------- | ---------------------- |
| [Chata z papy](@baza/domy/papowka)      | {cena:domy/papowka}   | {poziom:domy/papowka}   | {lokatorzy:domy/papowka}   | {czynsz:domy/papowka}   | {zwrot:domy/papowka}   |
| [Drewniana chałupa](@baza/domy/chalupa) | {cena:domy/chalupa}   | {poziom:domy/chalupa}   | {lokatorzy:domy/chalupa}   | {czynsz:domy/chalupa}   | {zwrot:domy/chalupa}   |
| [Zwykły dom](@baza/domy/dom)            | {cena:domy/dom}       | {poziom:domy/dom}       | {lokatorzy:domy/dom}       | {czynsz:domy/dom}       | {zwrot:domy/dom}       |
| [Kamienica](@baza/domy/kamienica)       | {cena:domy/kamienica} | {poziom:domy/kamienica} | {lokatorzy:domy/kamienica} | {czynsz:domy/kamienica} | {zwrot:domy/kamienica} |
| [Blok](@baza/domy/blok)                 | {cena:domy/blok}      | {poziom:domy/blok}      | {lokatorzy:domy/blok}      | {czynsz:domy/blok}      | {zwrot:domy/blok}      |

Tanie zwracają się szybciej, drogie trochę dłużej. Duży dom ma jednak inną zaletę: z tego samego kawałka ziemi wyciska więcej, a [działek](@wiki/dzialki) nie można mieć bez końca.

## Jak postawić budynek krok po kroku

1. Otwórz Budynki (klawisz 3) i wybierz coś na swoją kieszeń.
2. Wskaż miejsce nie dalej niż {budowa-pol} pól od siebie. Klawisz R obraca.
3. Zerknij na cenę. Jeśli ziemia nie jest jeszcze twoja, jest już doliczona.
4. Kliknij. To całe pozwolenie na budowę i jest legalne.

## Gdzie wolno budować

Prawie wszędzie. Dom postawiony najdalej {osada-dzialek} działki od miejscowości staje się jej częścią, a dalej zakłada [własną osadę](@wiki/miasta-i-burmistrz) z tobą na czele. Fabryka tak samo. Sklepy i usługi też mogą stanąć w szczerym polu, tylko że zarabiają tam zaledwie 30%, bo żyją z tych, którzy zabłądzili.

Nie da się budować na torze, drodze, wodzie, skale ani na złożu. Kilka cudów ma łuk i pod nim tor albo droga się zmieści. [Kajaki, sauny i hotele](@baza/sklepy) potrzebują jeziora albo morza pod nosem, a [stocznie](@wiki/statki) brzegu, z którego jest dokąd wypłynąć.

Kopalnia, tartak i gospodarstwo stają odwrotnie, tylko na złożu swojego towaru, który leży na ziemi w kupce. Katalog mówi pod kopalnią, jak daleko jest najbliższe znane złoże, a „Prowadź” włącza do niego strzałkę. Potem brakuje już tylko toru i [przystanku](@wiki/stacje) obok.

## Przebudowa: płacisz tylko różnicę

Wiele domów da się zamienić w lepszy bez burzenia. Papówka robi się na przykład drewnianą chałupą. Płacisz różnicę w cenie, miejsca zajmuje tyle samo, a lokatorzy zostają w środku i pewnie stoją bardzo spokojnie, gdy wokół zmieniają się ściany.

Za burzenie wraca {odkup}% ceny. To najdroższy sposób na zmianę zdania, więc najpierw lepiej sprawdzić przebudowę.

## Stal, szkło i inne zadania domowe

Dziwniejsze domy wołają o materiały już od 3 poziomu, a później robi to większość tego, co poważne. [Domek góralski](@baza/domy/goralski) za {cena:domy/goralski} chce {potrzeba:goralski/drewno} drewna, [blok z wielkiej płyty](@baza/domy/plytak) za {cena:domy/plytak} {potrzeba:plytak/stal} stali, a [punktowiec](@baza/domy/punktowiec) za {cena:domy/punktowiec} {potrzeba:punktowiec/stal} stali i {potrzeba:punktowiec/szklo} szkła. Biorą się z twojego składu, a nie z powietrza, więc ktoś musi je tam przywieźć: pociągiem albo w plecaku. Skąd co jest, tłumaczy [handel między krainami](@wiki/handel-miedzy-krainami).

O dziwo zwykły [wieżowiec](@baza/domy/wiezowiec) nie potrzebuje niczego poza pieniędzmi: {cena:domy/wiezowiec}, poziom {poziom:domy/wiezowiec}, miejsce dla {lokatorzy:domy/wiezowiec} osób. Cel za pierwszy daje {nagroda:wiezowiec}.

> Domy zapełniają się same, ale tylko tak szybko, jak przyjeżdżają ludzie. Dziesięć pustych bloków zarabia dokładnie tyle, co zero bloków. Postaw, poczekaj, postaw następny.

Rodzajów domów jest w katalogu {budynkow:dom}, wysokich {budynkow:wiezowiec}, a cudów świata {budynkow:cud}. Gdy kilka twoich już stoi, zobacz, co podnosi [czynsz](@wiki/czynsz): mały skwer potrafi dać więcej niż kolejna chata. A na wieczór przydadzą się [latarnie i lampki](@wiki/swiatlo), bo po ciemku każda kamienica wygląda jak wyburzenie.
