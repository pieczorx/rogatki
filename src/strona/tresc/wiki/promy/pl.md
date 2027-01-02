---
adres: promy
tytul: Promy w Wykolejce: przystań, kapitan i auto na pokładzie
nazwa: Promy
opis: Jak uruchomić linię promową, wjechać autem na pokład i zatrudnić kapitana. Który prom wejdzie na którą rzekę, co robić w rejsie i czemu prom czasem stoi.
grupa: auta
kolejnosc: 22
obrazek: /obrazy/wiki/promy.webp
zmiana: 2027-01-02
---

Prom to most, który nie mógł się zdecydować, na którym brzegu zostać. Jest za to dużo tańszy od mostu i sam zarabia na siebie, bo auta stoją do niego w kolejce.

## Jak uruchomić linię promową

1. Weź Prom z paska. Wchodzi tam po celu z mostem, a najpóźniej na {na-pasku:prom} poziomie.
2. Wskaż brzeg blisko domów. Pomost wejdzie w wodę sam, a za {przystanek-cena:woda-pomost} dostajesz deski, tabliczkę i ławkę.
3. Postaw drugą przystań nad tą samą wodą. Może stać dokładnie naprzeciwko, nawet na wąskiej rzece, byle między pomostami zostały {prom-od} pola wody. Im dalej, tym więcej chętnych i droższy bilet.
4. Podejdź do przystani i kup statek. Najtańszy, [{nazwa:statki/przeprawa}](@baza/statki/przeprawa), kosztuje {cena:statki/przeprawa}, a z dowozem o {prom-dowoz:przeprawa} więcej. W stoczni dopłaty nie ma.
5. Otwórz panel statku, wejdź w zakładkę Kurs i zatrudnij [kapitana](@wiki/maszynisci) za {maszynista-cena}.

Trasy się nie rysuje. Kapitan sam znajdzie drogę po wodzie, na której statek się zmieści: ominie płycizny, zmieści się pod mostem i poczeka, aż zwodzony się podniesie. Dwa promy mijają się prawą burtą, a gdy jest za ciasno, jeden schodzi na bok i przepuszcza drugi.

## Na jaką rzekę wejdzie mój prom?

Im szersza rzeka, tym głębsza: każde pole szerokości to {rzeka-pole} m wody, aż do {rzeka-najglebsza} m. Jeziora są głębsze, a morze pomieści wszystko. [{nazwa:statki/prom}](@baza/statki/prom) potrzebuje więc rzeki na {rzeka-od:prom} pól, a promowi na korbę wystarczą {rzeka-od:korbowy}.

Zanurzenie widać w stoczni i w panelu statku. Zanim zapłacisz za przystań, podgląd powie, ile woda ma w tym miejscu i jaki największy statek tu podpłynie. Na mapie kursu woda za płytka dla twojego statku jest zakreślona na czerwono, a za niskie mosty mają znak zakazu.

## Jak wjechać autem na prom

Potrzebne są trzy rzeczy: prom, który bierze auta, przystań z rampą i droga doprowadzona pod samą rampę.

1. Ustaw się przed szlabanem i poczekaj, aż prom opuści rampę.
2. Wjedź na pokład i stań. Prom ruszy, gdy nikt już nie blokuje rampy.
3. Rozprostuj nogi. W czasie rejsu wolno wysiąść i pochodzić po pokładzie.
4. Na drugim brzegu wsiądź i zjedź.

Przejazd cudzym promem kosztuje {prom-moje-auto} za kilometr, czyli 100 pól. Na swoim płyniesz za darmo. Gdy stracisz połączenie w połowie jeziora, auto dopłynie z promem, a nie z rybami.

> Auto bez kierowcy prom zostawia na brzegu. Pokład to nie parking, choć wielu próbowało.

## Co robić w czasie rejsu?

Prom płynie sam, więc masz wolne ręce. Podpowiedzi pojawią się, gdy odbije od brzegu:

- **Mewy.** Lecą za każdym promem. Rzuć bułkę wtedy, gdy mewa jest tuż przy relingu. Każda złapana z rzędu robi następną wybredniejszą. Za {mew-eskorta} kawałków, licząc całą załogę, dostajecie eskortę.
- **Wędka.** Z burty łowi się tak samo jak [z brzegu](@wiki/wedkowanie), a na środku jeziora biorą ryby z jeziora.
- **Bar.** Herbata z sokiem za {herbata-cena} dodaje nogom prędkości, a po gofrze za {gofr-cena} ryby biorą szybciej, bo okruchy lecą za burtę. Możesz postawić kolejkę wszystkim na pokładzie.

Gdy prom dobija, wszystko zwija się samo i można schodzić na brzeg. Za sterem rąk wolnych nie ma, więc to rozrywki dla pasażerów.

## Kto płaci najwięcej?

Auta mieszkańców. Za kilometr przeprawy jedno zostawia {prom-auto}, a jego kierowca nawet nie wysiada. Im więcej ludzi mieszka w okolicy przystani, tym dłuższa kolejka. Piesi kupują zwykłe bilety, takie jak na [pociąg](@wiki/turysci-i-bilety).

Dlatego na linii między miastami lepiej sprawdza się prom samochodowy, a przy deptaku tramwaj wodny.

## Który prom wybrać?

Na przystani czeka {promow-ile} statków. Różnią się tym, ile zabiorą, jak szybko płyną i na jaką wodę wejdą:

| Gdzie pływa           | Weź                                                    | Ludzie                   | Auta                   | Rzeka od               |
| --------------------- | ------------------------------------------------------ | ------------------------ | ---------------------- | ---------------------- |
| po wąskiej rzece      | [{nazwa:statki/pychowka}](@baza/statki/pychowka)       | {prom-ludzi:pychowka}    | brak                   | {rzeka-od:pychowka}    |
| w poprzek rzeki       | [{nazwa:statki/korbowy}](@baza/statki/korbowy)         | {prom-ludzi:korbowy}     | {prom-aut:korbowy}     | {rzeka-od:korbowy}     |
| wzdłuż miasta         | [{nazwa:statki/vaporetto}](@baza/statki/vaporetto)     | {prom-ludzi:vaporetto}   | brak                   | {rzeka-od:vaporetto}   |
| przez jezioro         | [{nazwa:statki/prom}](@baza/statki/prom)               | {prom-ludzi:prom}        | {prom-aut:prom}        | {rzeka-od:prom}        |
| przez fiord           | [{nazwa:statki/fiord}](@baza/statki/fiord)             | {prom-ludzi:fiord}       | {prom-aut:fiord}       | {rzeka-od:fiord}       |
| tam, gdzie są tłumy   | [{nazwa:statki/staten}](@baza/statki/staten)           | {prom-ludzi:staten}      | brak                   | {rzeka-od:staten}      |
| na drugi koniec morza | [{nazwa:statki/prom-morski}](@baza/statki/prom-morski) | {prom-ludzi:prom-morski} | {prom-aut:prom-morski} | tylko morze            |

Resztę zobaczysz na [liście statków](@baza/statki). Kapitan poprowadzi też statki towarowe. [Towar](@wiki/surowce) z przystani i na przystań noszą [tragarze albo wozi taśma](@wiki/transport).

## Która przystań wybrać?

Rodzajów jest {przystanek-rodzajow:woda}. Te przy brzegu da się potem przebudować, a pirs przychodzi sam, razem z [budynkiem na otwartym morzu](@wiki/morze). Najtańsza z rampą dla aut to [{nazwa:przystanki/woda-rampa}](@baza/przystanki/woda-rampa) za {przystanek-cena:woda-rampa}. Na [{nazwa:przystanki/woda-molo}](@baza/przystanki/woda-molo) zarabiają gofry, a [{nazwa:przystanki/woda-latarnia}](@baza/przystanki/woda-latarnia) ściąga turystów. Wszystkie są w [bazie](@baza/przystanki).

Długi prom potrzebuje miejsca przed pomostem. Jeśli się nie zmieści, panel powie to od razu, a nie w połowie jeziora.

## Czemu mój prom stoi?

Panel statku mówi to jednym zdaniem. Zwykle chodzi o jedną z tych rzeczy:

- **Zajęty pomost.** Przy przystani staje jeden statek naraz, a następny czeka z boku, żeby nie zagradzać drogi.
- **Ktoś z naprzeciwka.** W wąskim miejscu mieści się jeden, więc prom przepuszcza drugi i mówi który.
- **Auto na rampie.** Ktoś wjechał do połowy i się zamyślił.
- **Most zwodzony.** Prom czeka, aż się podniesie.
- **Zablokowana woda.** Most jest za niski albo rzeka za płytka dla tego statku. Kapitan pokaże to miejsce na mapie.

## Prom, most czy tunel?

[Most](@wiki/mosty) kosztuje raz i działa zawsze. Prom kosztuje mniej, ale każe czekać. Za to na moście nikt ci nie zapłaci za widok.
