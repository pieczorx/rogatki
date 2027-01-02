---
adres: fuel-and-charging
tytul: Fuel and charging in Wykolejka: petrol, power and hydrogen
nazwa: Fuel and charging
opis: What a full tank costs, how long an electric car takes to charge, what the charger bills you for and how to build your own filling station.
grupa: auta
kolejnosc: 12
obrazek: /obrazy/wiki/tankowanie.webp
zmiana: 2027-01-02
---

Every car in Wykolejka runs on one of three things: petrol, electricity or hydrogen. All three run out in the same place, which is exactly halfway between two villages.

## What does a full tank cost?

| Fuel        | Per 100 tiles     | Full tank takes                         | Example                                                                  |
| ----------- | ----------------- | --------------------------------------- | ------------------------------------------------------------------------ |
| Petrol      | {sto-pol:benzyna} | {do-pelna:benzyna} s                    | [{nazwa:auta/maluch}](@baza/auta/maluch): {pelny-bak:maluch}             |
| Electricity | {sto-pol:prad}    | {laduje:megapasek} to {laduje:gniazdko} | [{nazwa:auta/teslunia-3}](@baza/auta/teslunia-3): {pelny-bak:teslunia-3} |
| Hydrogen    | {sto-pol:wodor}   | {do-pelna:wodor} s                      | [{nazwa:auta/neksio}](@baza/auta/neksio): {pelny-bak:neksio}             |

Electricity is the cheapest and the slowest, hydrogen the other way round. Petrol sits in the middle and smells of holidays. A player who owns the pump adds a commission, {prowizja-zwykla}% if they never touched the setting and at most {prowizja-najwiecej}%. At a council pump, or your own, there's none, and petrol from your own tank is free altogether.

Your right foot matters too. Flat out a car burns {noga-pali} times as much as at a crawl, and driving across a field adds another {pole-pali}%. In a hard frost electric cars lose range fastest, as the [weather](@wiki/pogoda) will remind you.

## How to fill up

1. Stop within about a tile of a pump or a charger that has your kind of fuel.
2. Press the button that appears. For electric cars it says plug in.
3. With petrol and hydrogen, wait a moment. With electricity, get out and do something else. You pay only for what went in.

A council pump with a clock face stands by the used car lots next to the start, so the first car can be filled where it was bought.

A petrol pump can run dry. A council one still tops you up to {gmina-doleje}% then, while a player's one has to wait for a delivery.

## How long does an electric car take to charge?

As long as a real one, on a real clock. So plug in, get out, even leave the game: the power keeps flowing, and My vehicles on your phone shows how much is in and how long is left.

| Charger                                            | 10 to 80%                     | Empty to full           | Then free for                  | After that, per minute         | At most                       |
| -------------------------------------------------- | ----------------------------- | ----------------------- | ------------------------------ | ------------------------------ | ----------------------------- |
| [Garage socket](@baza/sklepy/gniazdko)             | {laduje-do-80:gniazdko}       | {laduje:gniazdko}       | {postoj-gratis:gniazdko}       | {postoj-stawka:gniazdko}       | {postoj-limit:gniazdko}       |
| [Street charger](@baza/sklepy/slupek-miejski)      | {laduje-do-80:slupek-miejski} | {laduje:slupek-miejski} | {postoj-gratis:slupek-miejski} | {postoj-stawka:slupek-miejski} | {postoj-limit:slupek-miejski} |
| [Super-duper charger](@baza/sklepy/superladowajka) | {laduje-do-80:superladowajka} | {laduje:superladowajka} | {postoj-gratis:superladowajka} | {postoj-stawka:superladowajka} | {postoj-limit:superladowajka} |
| [Megacharger strip](@baza/sklepy/megapasek)        | {laduje-do-80:megapasek}      | {laduje:megapasek}      | {postoj-gratis:megapasek}      | {postoj-stawka:megapasek}      | {postoj-limit:megapasek}      |

Fast chargers drip-feed the last 20%, so on a long trip you leave at 80.

## What does the charger bill you for?

Power first, then the space you take up. Once the battery is full, the free time from the table begins. You get a warning before it ends, and after that the meter ticks every minute. The fee has a limit, never puts you in debt and goes to whoever owns the charger. At the limit a tow truck moves the car to a parking spot. On your own charger you can stay for free, until spring if you like.

## Is the charger taken?

Council chargers stand in many towns, and sometimes a stranger is already using one. They leave after a few minutes, and the card by your car says when. Park nearby and choose Join the queue. When your turn comes you have three minutes to drive up, and nobody will cut in. Strangers never touch chargers built by players.

Electric and hydrogen cars have green number plates.

## The car has stopped. Now what?

**A can.** A petrol can costs {cena:przedmioty/kanister}, a car power bank {cena:przedmioty/powerbank} and a hydrogen bottle {cena:przedmioty/butla}. Filling stations and kiosks sell them. Each adds {kanister-daje}% of a tank. Keep one in your rucksack and you'll never need it; leave it at home and you'll need it by Tuesday.

**A tow truck.** It costs {laweta:maluch} for the little 126, more for dearer cars, but never above {laweta-najwiecej}. If the tank is nearly empty it takes you to the nearest suitable pump that isn't dry and leaves at least a splash in the tank. If there's still fuel, it takes the car home. The tow truck won't come during a chase, and won't touch a car that isn't yours. It has principles.

## How to build your own filling station

One stand is enough to open: a [clock-face pump](@baza/sklepy/dystrybutor-prl) for {cena:sklepy/dystrybutor-prl} (level {poziom:sklepy/dystrybutor-prl}), or a [garage socket](@baza/sklepy/gniazdko) for electric cars at {cena:sklepy/gniazdko} (level {poziom:sklepy/gniazdko}). Hydrogen starts at {cena:sklepy/wodor-slupek} and level {poziom:sklepy/wodor-slupek}.

Dearer stands are faster: the rapid pump is {leje-szybciej:szybki-slupek} times as quick, and the megacharger strip takes a battery from 10 to 80% in {laduje-do-80:megapasek}, before your hot dog goes cold. Add a roof from {cena:sklepy/wiata-1}, and let cars drive under it. Then put up the [hot dog kiosk](@baza/sklepy/kiosk-stacja) for {cena:sklepy/kiosk-stacja}. It pays [rent](@wiki/czynsz), up to {czynsz:sklepy/kiosk-stacja}, and it sells coffee, cans and regret in a bun.

> Build it on the way to somewhere, not at the end of a cul-de-sac. Then open the building and set your commission. Pumps start at {prowizja-zwykla}%, and half the town will know if you go for {prowizja-najwiecej}.

Petrol has to be delivered. The tank opens with {zbiornik-start} units, and after that the fuel comes from a [refinery](@wiki/paliwo). In return the locals fill up at your place and pay you the full price.

Good [roads](@wiki/drogi) bring customers. So does being the only pump for 500 tiles.
