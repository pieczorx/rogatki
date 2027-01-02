# Paliwo, ropa i otwarte morze

Od wersji 0.13 dystrybutor na benzynę nie leje bez końca. Ma zbiornik, a paliwo trzeba do niego dowieźć. Robi je rafineria z ropy, ropa leży pod morzem, więc ta sama wersja uczy stawiać budynki na otwartej wodzie.

Cztery zasady, których pilnuje kod:

1. **Nikt nie zostaje na drodze przez zmianę zasad.** Gmina dolewa zawsze choć trochę, a stacje sprzed 0.13 dostały pełne zbiorniki.
2. **Stacja zarabia sama**, jeśli ktoś ją zaopatruje. Mieszkańcy tankują także wtedy, gdy nikt nie patrzy.
3. **Paliwa nie da się zamówić.** Nie wozi go hurtownia ani dostawa z własnego magazynu, bo wtedy rafineria i kursy nie byłyby nikomu potrzebne.
4. **Paliwo to zwykły towar.** Wożą je te same pociągi, statki, tragarze i taśmy co węgiel ([SUROWCE.md](SUROWCE.md), [TRANSPORT.md](TRANSPORT.md)). Nie ma ani jednej osobnej drogi. Ropa, paliwo, ryby i paprykarz mają też po dwa własne wagony (grupa `Z_MORZA` w `catalog/wagony-na-towar.ts`).

Zmiana dotyczy tylko aut na benzynę. Prąd, wodór, pociągi, autobusy i statki tankujące przy nabrzeżu i w stoczni (`isPort`) działają jak dawniej.

## Zbiorniki

Stanowisko ma zbiornik, gdy w katalogu ma `zbiornik` i `needs: ['paliwo']` (`maZbiornik` w `shared/paliwo.ts`). `zbiornik` zastępuje mu plac: pyta się o to `placOf`, nigdy samo `PLAC`.

| Stanowisko | Zbiornik | Ile razy szybciej leje |
|---|---|---|
| `dystrybutor-prl` | 60 | 1 |
| `dystrybutor` | 120 | 2 |
| `stacjapaliw` | 120 | 1 |
| `szybki-slupek` | 200 | 4 |
| `stacja-plywajaca` | 300 | 2 |

`stacjapaliw` ma od 0.13 `fuel: 'benzyna'`. Wcześniej nazywała się stacją, a zatankować się na niej nie dało. Ze `stacja-plywajaca` tankują statki na benzynę, na tych samych zasadach co auta: z jej zbiornika, a nie bez limitu jak przy nabrzeżu.

**Wspólny zbiornik.** Stanowiska jednego właściciela, między których ścianami jest najwyżej `WSPOLNY_ZBIORNIK` (6) pól, to jedna stacja (`StacjaPaliw` w `sim/paliwo.ts`). Liczy się sąsiad sąsiada, więc długi rząd to dalej jedna stacja. Bez tego gracz z pięcioma dystrybutorami musiałby prowadzić pięć tras. Towar dalej leży w `Building.stock` każdego stanowiska, a `wyrownaj` raz na sekundę rozlewa go po równo według pojemności. Spis stacji jest pamiętany, dopóki nie zmieni się `World.wezlyVersion`.

**Ile na początek.**

| Kto | Ile | Dlaczego |
|---|---|---|
| nowa stacja gracza | `NA_START` (10 sztuk) | dwa pełne Maluchy: widać, że działa, i widać, że trzeba wozić |
| gminny dystrybutor w nowej wsi | pełny (`pelnyZbiornik`) | nikt tam jeszcze nie ma czym dowieźć |
| wszystko, co stało przed 0.13 | pełny (`zalejStacje`) | raz w życiu świata, pilnuje tego notatka `paliwo-w-zbiornikach`; właściciele dostają wiadomość |

## Tankowanie

Nalewa `nalej` z `sim/paliwo.ts`, wspólne dla aut i statków. Sztuka paliwa kosztuje `GOODS.paliwo.price`, czyli 26 zł, a ceny litrów w autach się nie zmieniły: `sztukZa(zl)` zamienia je na sztuki. Pusty Maluch bierze 5 sztuk, a tir 10.

| Gdzie | Ile płaci kierowca | Kto to dostaje |
|---|---|---|
| własna stacja | nic, bo to paliwo jest już opłacone | nikt |
| stacja innego gracza | cena z prowizją | właściciel, całość |
| gminna | cena bez prowizji | nikt |
| prąd i wodór | jak dawniej | właściciel samą prowizję |

- Gdy zbiornik się skończy, nalewanie staje w połowie i mówi dlaczego (`SUCHO`). Zanim ktoś podłączy wąż, odpowiada `czemuSucho`.
- Gmina na sucho dolewa do `Z_GMINY` (ćwiartki) baku. Kto utknął przy gminnym dystrybutorze, ma dojechać do następnego.
- Laweta omija suche dystrybutory, żeby nie zostawić auta przy pustym.

## Mieszkańcy

Raz na sekundę `mieszkancy` losuje, czy ktoś zajechał. Płaci od razu, w kategorii `sklepy`, a ekran pokazuje auto tylko temu, kto jest w pobliżu (efekt `tankuje`).

- Na całą miejscowość przypada `klientow(mieszkańcy) = 0,3 + mieszkańcy / 400` aut na minutę. Wieś na sto osób to niecałe 0,6, miasto na tysiąc 2,8. Stacje dzielą się nimi według przepustowości i prowizji, więc dziesiąty dystrybutor w małej wsi nic nie daje.
- Jedno stanowisko obsłuży najwyżej `NA_STANOWISKO` (1) auto na minutę razy `fast`. Tu przydaje się droższy słupek.
- Auto bierze od 2 do 4 sztuk (`BIERZE`).
- Poza miastem staje `PRZEJEZDNYCH` (0,3) na minutę, a na morzu `NA_MORZU` (0,6), bo stacja na wodzie nie ma miasta ani konkurencji.
- `chec(prowizja)`: przy zwykłych 15% przyjeżdżają wszyscy, a przy 50% mniej więcej co drugi. Bez prowizji stacja zabiera więcej klientów sąsiadom, a poza miastem staje na niej o 22% więcej przejezdnych. Nigdy mniej niż 0,3.
- Gdy właściciela nie ma, mnoży się to przez `nadzor`, jak każdy zarobek bez gracza.
- Ostatnie `DLA_GRACZY` (10) sztuk mieszkańcy zostawiają. Inaczej gracz, który dojechał na oparach, zastałby suchy zbiornik.
- Gminnych stacji mieszkańcy nie opróżniają, bo nie ma tam komu zapłacić ani kto dowieźć.

## Ropa i rafineria

Łańcuch: pole ropy → `platforma` → statek → `rafineria` → dowolny transport → stacja.

- **Pole ropy** wynika z ziarna (`WorldGen.ropaIn`). Ma własną, rzadszą siatkę `ROPA_CELL` (72 pola) i osobną sól, więc złoża na lądzie nie drgnęły ani o pole. Leży co najmniej `ROPA_OD_BRZEGU` (10) pól od lądu: platforma ma 4 pola, potem pirs i miejsce dla statku.
- Pole ropy nie zajmuje wody. Statki pływają nad nim, a `site` ma ujemny numer, żeby nie pomylić go ze złożem z lądu. Dlatego `depositsIn` go nie zwraca: kto pyta o konkretny towar, pyta `zlozaIn`. Pola pod spodem trzyma osobna mapa `world.ropa`.
- Platforma jest większa od złoża i obejmuje je ze wszystkich stron (`przedZlozem`).
- Platforma i rafineria robią po 12 sztuk na minutę, jedna do jednej. Jedna platforma na jedną rafinerię to najprostsza rzecz do zapamiętania. Sztuka ropy jest warta 14 zł, a paliwa 26 zł.
- Ropy nie kupi żadna miejscowość. Paliwo, ryby i paprykarz kupi każda (`WYROBY` w `sim/odbiorcy.ts`), ale zakłady i stacje są przed nią.
- `NIE_Z_HURTOWNI` (`ropa`, `paliwo`) wyklucza też zamówienia między własnymi magazynami. Dojeżdżają tylko kursami, tragarzami i taśmą.
- `zbiorniki-paliw` mieszczą po 1500 sztuk ropy i paliwa. Biorą je też hala i port, bo biorą wszystko.

## Budynki na otwartym morzu

`naMorzu: true` w katalogu (`catalog/budynki/morze.ts`). Reguła stawiania to `morzeTrouble` w `shared/brzeg.ts`, wspólna dla serwera i podglądu:

- wszystkie pola na morzu albo oceanie (`isMorze`), jeziora i rzeki się nie liczą,
- dookoła co najmniej `OD_BRZEGU` (3) pola słonej wody, żeby dało się budynek opłynąć,
- nie na polu ropy (poza platformą), nie na rafie i nie na statku, który tam stoi.

Gdzie pytanie brzmi „czy to stoi w wodzie”, używaj `naWodzie`, a nie samego `onWater`.

Buduje się ze statku. Za sterem półkę z narzędziami zastępuje pulpit, dlatego na morzu ma on przycisk „Buduj na morzu” (`PulpitStatku.vue`), a z budynkiem w ręku ustępuje miejsca paskowi z ceną (`Interfejs.vue`).

**Komu to podlega** (`shared/miasta.ts`). Hotel, akwarium i księstwo mają gości albo lokatorów, więc z dala od innych zakładają miejscowość (`zakladaOsade`). Reszta pracuje sama i nie należy do żadnej (`pozaMiastem`), tak jak kopalnia.

### Pirs

Budynek z `pirs: true` dostaje od frontu przystań `woda-pirs`. Bez niej nikt by tam nie dopłynął, a gracz szukałby w katalogu przystani, która stanie na środku morza.

- To zwykły przystanek: ma kursy, rampę, kolejkę ludzi i miejsce w limicie przystanków. Kosztuje 900 zł i płaci się za niego razem z budynkiem (`needPirs`, `postawPirs` w `do/przystanki.ts`), więc cena na kaflu i w bazie na stronie już go zawiera (`cenaBudynku` w `client/ui/budynki.ts`).
- Gdzie stanie, liczy `pirsPrzy`: od środka frontu. Gdy się nie mieści albo limit jest pełny, budynku nie da się postawić i powód to mówi.
- Po budowie `obsluzPirs` (`sim/pirsy.ts`) sam zatrudnia tragarzy między budynkiem a pirsem. Na pełnym morzu gracz musiałby po to specjalnie przypłynąć. Kto ma komplet tras, zatrudni ich później sam.
- Tragarze nie chodzą po wodzie: między budynkiem na palach a światem noszą najdalej 2 pola, czyli na jego pirs (`zasiegTragarzy` w `shared/transport.ts`). Inaczej platforma 11 pól od brzegu obyłaby się bez statku. Taśma i tak nie pływa.
- Burzy się go razem z budynkiem. Kto kupi działkę na morzu z budynkiem, dostaje też pirs i jego tragarzy.
- `morski: true` na przystanku mówi, że przystawia się go do budynku na palach, a nie do brzegu. `into` ma pusty, więc nie da się go na nic przebudować.
- Latarnia i wiatraki pirsu nie mają, bo nic tam nie dopływa.

### Ryby

`hodowla-ryb` daje 10 sztuk na minutę. `paprykarnia` robi z nich i ze zboża 9 sztuk paprykarzu.

Smażalnia, wędzarnia, tawerna i hala rybna mają `premia: 0.5`: dopóki leży u nich choć jedna sztuka z każdego `needs`, zarabiają o połowę więcej (`zDowozu` w `sim/ziemia.ts`). Bez ryb działają jak dotąd. To nie jest brak, więc na liście kłopotów pokazują się dopiero wtedy, gdy ktoś już im ryby wozi.

### Latarnia i wiatraki

- `swiatlo: 90` przy `latarnia-skala`: w tym promieniu pogoda nie spowalnia statków (`wSwietle`, `seaAt` w `shared/zegluga.ts`). Lód dalej trzyma, bo latarnia to nie lodołamacz. Efekt `mapa` odkrywa teren w promieniu 180 pól.
- `wiatr: true` przy `farma-wiatrowa`: czynsz mnoży `zWiatru(siła) = 0,3 + siła × 1,78`. Średnio wychodzi jeden, więc w katalogu stoi prawdziwa kwota. Do tego dochodzi zwykły wpływ pogody na wiatraki, więc w wichurę jest nawet trzy razy tyle, a w ciszę jedna piąta. Farma ma handel `wiatr`, czyli nie pyta o mieszkańców.

## Gdzie co jest

| Plik | Co robi |
|---|---|
| `shared/paliwo.ts` | liczby: zbiorniki, zapasy, mieszkańcy, przeliczanie złotówek na sztuki |
| `server/sim/paliwo.ts` | stacje ze wspólnym zbiornikiem, `nalej`, `czemuSucho`, mieszkańcy, zalanie starych światów |
| `server/sim/auta.ts`, `server/sim/statki.ts` | krok tankowania, oba przez `nalej` |
| `shared/catalog/budynki/paliwa.ts` | dystrybutory |
| `shared/catalog/budynki/morze.ts` | wszystko, co stoi na morzu, oraz rafineria, zbiorniki i fabryka paprykarzu |
| `shared/brzeg.ts` | gdzie wolno stawiać na morzu i gdzie stanie pirs |
| `server/sim/pirsy.ts` | pirsy przy budynkach i tragarze na otwarcie |
| `shared/worldgen.ts` | `ropaIn`, `zlozaIn` |
| `shared/wiatr.ts` | wiatr i zarobek z wiatru |
| `client/tankowanie.ts` | ten sam wspólny zbiornik policzony na ekranie i ile z niego poleci do baku |
| `client/cechy/tankowanie.ts` | podpowiedź przy dystrybutorze: kwota, ze swojego albo brak paliwa |
| `client/render/dystrybutory.ts` | tabliczka „Brak paliwa” nad suchą stacją |
| `client/render/ladowarki.ts` | auto mieszkańca, które podjeżdża i odjeżdża |
| `client/ui/surowce/Zbiornik.vue` | zbiornik w panelu stacji |
| `client/ui/panele/Budynki.vue` | zakładka „Morze” z całym łańcuchem |

Zmiany w sieci: `zbiornik` (numer, sztuki) idzie tylko wtedy, gdy zapas przeskoczy o jedną dziesiątą zbiornika, a efekt `tankuje` pokazuje auto mieszkańca. `StanZakladu` ma dla stacji `zbiornik` i `stanowisk`, a jego `stan` liczy całą stację.

## Nowe stanowisko albo budynek na morzu

1. Stanowisko na benzynę: `fuel: 'benzyna'`, `needs: ['paliwo']` i `zbiornik`. Bez dwóch ostatnich leje za darmo i bez końca.
2. Budynek na morzu: `naMorzu: true`, a gdy ktoś albo coś ma tam dopływać, także `pirs: true`. Front musi zostać wolny.
3. Model, obrazek i angielskie teksty jak przy każdym innym budynku.
4. Liczby w poradnikach `paliwo` i `morze` biorą się same z kodu (`strona/wiki/stale.ts`).

Pilnują tego `tests/paliwo.test.ts` i `tests/morze.test.ts`. Wszystko z tej wersji jest bez biletu miesięcznego ([BILET.md](BILET.md)).
