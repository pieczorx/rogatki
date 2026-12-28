---
adres: fuel-and-charging
tytul: Fuel and charging in Rogatki: petrol, power and hydrogen
nazwa: Fuel and charging
opis: What a full tank costs, how long charging takes, what to do when the car dies in a field and how to build a filling station of your own.
grupa: auta
kolejnosc: 12
obrazek: /obrazy/wiki/tankowanie.webp
zmiana: 2026-12-28
---

Every car in Rogatki runs on one of three things: petrol, electricity or hydrogen. All three run out in the same place, which is exactly halfway between two villages.

## What does a full tank cost?

| Fuel        | Per 100 tiles     | Full tank takes      | Example                                                                  |
| ----------- | ----------------- | -------------------- | ------------------------------------------------------------------------ |
| Petrol      | {sto-pol:benzyna} | {do-pelna:benzyna} s | [{nazwa:auta/maluch}](@baza/auta/maluch): {pelny-bak:maluch}             |
| Electricity | {sto-pol:prad}    | {do-pelna:prad} s    | [{nazwa:auta/teslunia-3}](@baza/auta/teslunia-3): {pelny-bak:teslunia-3} |
| Hydrogen    | {sto-pol:wodor}   | {do-pelna:wodor} s   | [{nazwa:auta/neksio}](@baza/auta/neksio): {pelny-bak:neksio}             |

Electricity is the cheapest and the slowest, hydrogen the other way round. Petrol sits in the middle and smells of holidays. A player who owns the pump adds a commission, {prowizja-zwykla}% if they never touched the setting and at most {prowizja-najwiecej}%. At a council pump, or your own, there's none.

Your right foot matters too. Flat out a car burns {noga-pali} times as much as at a crawl, and driving across a field adds another {pole-pali}%. In a hard frost electric cars lose range fastest, as the [weather](@wiki/pogoda) will remind you.

## How to fill up

1. Stop within about a tile of a pump or a charger that has your kind of fuel.
2. Press the button that appears. For electric cars it says plug in.
3. Wait, or drive off earlier. You pay only for what went in.

A council pump with a clock face stands by the used car lots next to the start, so the first car can be filled where it was bought.

## The car has stopped. Now what?

There are two ways out.

**A can.** A petrol can costs {cena:przedmioty/kanister}, a car power bank {cena:przedmioty/powerbank} and a hydrogen bottle {cena:przedmioty/butla}. You'll find them at filling stations and roadside kiosks. Each adds {kanister-daje}% of a tank. Keep one in your rucksack and you'll never need it; leave it at home and you'll need it by Tuesday.

**A tow truck.** It costs {laweta:maluch} for the little 126, more for dearer cars, but never above {laweta-najwiecej}. If the tank is nearly empty it takes you to the nearest suitable pump and leaves at least a splash in the tank. If there's still fuel, it takes the car home. The tow truck won't come during a chase, and won't touch a car that isn't yours. It has principles.

## How to build your own filling station

One stand is enough to open: a [clock-face pump](@baza/sklepy/dystrybutor-prl) for {cena:sklepy/dystrybutor-prl} (level {poziom:sklepy/dystrybutor-prl}), or a [garage socket](@baza/sklepy/gniazdko) for electric cars at {cena:sklepy/gniazdko} (level {poziom:sklepy/gniazdko}). Hydrogen starts at {cena:sklepy/wodor-slupek} and level {poziom:sklepy/wodor-slupek}.

Dearer stands fill up faster: the rapid pump {leje-szybciej:szybki-slupek} times, the super-duper charger {leje-szybciej:superladowajka}, and the megacharger strip {leje-szybciej:megapasek}, which fills a battery before you've found your gloves. A busy road will thank you. Add a roof from {cena:sklepy/wiata-1}, and let cars drive under it. Then put up the [hot dog kiosk](@baza/sklepy/kiosk-stacja) for {cena:sklepy/kiosk-stacja}. It pays [rent](@wiki/czynsz), up to {czynsz:sklepy/kiosk-stacja}, and it sells coffee, cans and regret in a bun.

> Build it on the way to somewhere, not at the end of a cul-de-sac. Then open the building and set your commission. Pumps start at {prowizja-zwykla}%, and half the town will know if you go for {prowizja-najwiecej}.

Good [roads](@wiki/drogi) bring customers. So does being the only pump for 500 tiles.
