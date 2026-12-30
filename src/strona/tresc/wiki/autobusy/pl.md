---
adres: autobusy-i-trolejbusy
tytul: Autobusy i trolejbusy w Rogatkach: linia bez torów
nazwa: Autobusy i trolejbusy
opis: Jak uruchomić linię autobusową bez kładzenia torów, który autobus na co jest dobry, jak powiesić druty dla trolejbusu i po co jest zajezdnia.
grupa: kolej
kolejnosc: 10
obrazek: /obrazy/wiki/autobusy.webp
zmiana: 2026-12-30
---

Autobus to jedyny pojazd w tej grze, dla którego wszystko jest już gotowe. Ulice stoją, ludzie stoją, korek też stoi. Brakuje dwóch przystanków i ciebie.

## Jak uruchomić linię autobusową

1. Weź Autobus (klawisz **7**). Wchodzi na pasek zaraz po pierwszych przygodach z pociągiem, a najpóźniej na {na-pasku:autobus} poziomie.
2. Postaw przystanek przy ulicy, blisko domów. Kosztuje {przystanek-cena:bus-1} i obsługuje od razu obie strony jezdni.
3. Postaw drugi w miejscu, do którego dojedzie się ulicami. Poniżej {autobus-od} pól ludzie wolą iść pieszo.
4. Podejdź do przystanku i kup autobus. Najtańszy to [{nazwa:autobusy/autosan-h9}](@baza/autobusy/autosan-h9) za {cena:autobusy/autosan-h9}, a z dowozem o {dowoz:autosan-h9} więcej.
5. Prowadź albo zatrudnij [kierowcę](@wiki/maszynisci) za {maszynista-cena}.

Trasy nie rysuje się wcale. Autobus sam znajdzie najkrótszą drogę po pasach, w których wolno mu jechać. Gdy musi zawrócić, zrobi to na rondzie albo dookoła kwartału, a na ślepym końcu ulicy w miejscu. Najbardziej lubi [ronda](@wiki/wezly), bo wtedy nikt na niego nie trąbi.

## Czemu mój autobus stoi?

Panel autobusu mówi to jednym zdaniem. Zwykle chodzi o jedną z tych rzeczy:

- **Rogatki.** Autobus czeka przed [przejazdem](@wiki/przejazdy) jak wszyscy, także na twój własny pociąg.
- **Światła i tramwaj.** Ma czerwone albo przepuszcza tramwaj.
- **Zaparkowane auto.** Omija je, gdy ma miejsce. Gdy nie ma, po chwili pasażerowie wysiadają i przestawiają je na chodnik.
- **Dwa autobusy na jednym przystanku.** Pomaga [{nazwa:przystanki/bus-zatoka}](@baza/przystanki/bus-zatoka): po stronie wiaty autobus zjeżdża z jezdni i nie zatrzymuje reszty miasta.

Na alei z buspasem autobus ma swój pas i korek ogląda przez okno.

## Który autobus wybrać?

W sklepie jest {autobusow-ile} autobusów i {trolejbusow-ile} trolejbusów. Nie idą od najgorszego do najlepszego, tylko każdy zarabia gdzie indziej:

| Gdzie jeździ                  | Weź                                                        | Co umie                                    |
| ----------------------------- | ---------------------------------------------------------- | ------------------------------------------ |
| po wsi i kocich łbach         | [{nazwa:autobusy/pesero}](@baza/autobusy/pesero)           | na złej drodze jest szybszy od innych      |
| pod szkołę                    | [{nazwa:autobusy/gimbus}](@baza/autobusy/gimbus)           | najwięcej zarabia rano                     |
| po zmroku                     | [{nazwa:autobusy/nocny-marek}](@baza/autobusy/nocny-marek) | w nocy bilety są droższe                   |
| koło cudów świata             | [{nazwa:autobusy/routemaster}](@baza/autobusy/routemaster) | turyści dopłacają za piętro                |
| w zatłoczonym centrum         | [{nazwa:autobusy/ikarus-280}](@baza/autobusy/ikarus-280)   | drzwi jest więcej, więc postój trwa krócej |
| obok stacji, która nie działa | [{nazwa:autobusy/za-pociag}](@baza/autobusy/za-pociag)     | zabiera ludzi z odwołanych pociągów        |
| nad wszystkimi                | [{nazwa:autobusy/szczudlarz}](@baza/autobusy/szczudlarz)   | auta przejeżdżają pod spodem               |

Są też autobusy, które ktoś zna sprzed własnego bloku: z Łodzi, na przykład [{nazwa:autobusy/ikarus-lodz}](@baza/autobusy/ikarus-lodz), z Warszawy, Krakowa, Śląska, Gdańska i z dworca PKS. Resztę zobaczysz na [liście autobusów](@baza/autobusy). Co dokładnie robi każdy dodatek, mówi karta w sklepie.

## Trolejbus, czyli autobus na smyczy

Trolejbus jest tańszy od podobnego autobusu, za to jedzie tylko tam, gdzie nad ulicą wiszą dwa druty. Wieszać je wolno od {narzedzie:trolejbus} poziomu:

1. Weź Autobus i przełącz na **Druty**.
2. Wskaż początek i prowadź ulicą aż za ostatni przystanek. Pole kosztuje {siec-pole}, a przy zdejmowaniu wraca {odkup}% ceny.
3. Na skrzyżowaniach druty łączą się same. Pamiętaj też o miejscu, w którym trolejbus zawraca.

Słupy, wysięgniki i odciągi między kamienicami gra stawia sama. Pod [wiaduktem](@wiki/wiadukty) i w tunelu druty też się mieszczą.

Niektóre modele mają baterię. [{nazwa:trolejbusy/trollino-12}](@baza/trolejbusy/trollino-12) przejedzie bez drutów {bateria:trollino-12} pól, a potem musi się podładować. Reszta staje na końcu sieci i patrzy w górę z wyrzutem.

> Zanim kupisz, spójrz na [listę trolejbusów](@baza/trolejbusy). Bateria kosztuje mniej niż druty nad całym rondem.

## Po co mi zajezdnia?

Pojazd kupiony na przystanku trzeba przywieźć, a to kosztuje. We własnej zajezdni dopłaty nie ma, a autobus od razu stoi na placu.

| Zajezdnia                                                                   | Poziom                                 | Cena                                 |
| --------------------------------------------------------------------------- | -------------------------------------- | ------------------------------------ |
| [Autobusowa](@baza/sklepy/zajezdnia-autobusowa)                             | {poziom:sklepy/zajezdnia-autobusowa}   | {cena:sklepy/zajezdnia-autobusowa}   |
| [Trolejbusowa](@baza/sklepy/zajezdnia-trolejbusowa), autobusy też sprzedaje | {poziom:sklepy/zajezdnia-trolejbusowa} | {cena:sklepy/zajezdnia-trolejbusowa} |

Przy jednym autobusie to fanaberia. Przy dziesięciu to oszczędność i miejsce, w którym można dumnie stać z kubkiem herbaty.

## Autobus, tramwaj czy pociąg?

- **Autobus**, gdy chcesz zacząć tanio i dziś. Wozi mniej ludzi i stoi w korku, ale nie prosi o ani jedno pole toru.
- **[Tramwaj](@wiki/tramwaje)**, gdy autobusy na jednej ulicy zaczynają jeździć stadem.
- **Pociąg**, gdy jest daleko. Autobus do sąsiedniego miasta dojedzie, tylko wszyscy zdążą się w nim zaprzyjaźnić.
