---
adres: ferries
tytul: Ferries in Rogatki: piers, captains and cars on deck
nazwa: Ferries
opis: How to start a ferry line, drive your car on board and hire a captain. Which ferry fits which river, what to do on the crossing and why one sometimes waits.
grupa: auta
kolejnosc: 22
obrazek: /obrazy/wiki/promy.webp
zmiana: 2026-12-30
---

A ferry is a bridge that could not decide which bank to stay on. It is a lot cheaper than a real bridge, and it pays its own way, because cars queue up for it.

## How to start a ferry line

1. Take the ferry tool from the toolbar. It arrives there after the bridge goal, or at level {na-pasku:prom} at the latest.
2. Point at a shore near houses. The jetty finds the water by itself, and {przystanek-cena:woda-pomost} buys you planks, a sign and a bench.
3. Build another pier on the same water. It can stand right opposite, even on a narrow river, as long as {prom-od} tiles of water stay between the jetties. The further apart they are, the more people come and the more they pay.
4. Walk up to the pier and buy a ship. The cheapest, [{nazwa:statki/przeprawa}](@baza/statki/przeprawa), costs {cena:statki/przeprawa}, plus {prom-dowoz:przeprawa} for delivery. A shipyard does not charge for delivery.
5. Open the ship's panel, go to Route and hire a [captain](@wiki/maszynisci) for {maszynista-cena}.

You never draw the route. The captain finds water the ship fits in, keeps off the shallows, checks the bridges and waits for a drawbridge to lift. Two ferries pass each other on the right, and where it is too tight, one moves aside and lets the other through.

## Which river can my ferry sail?

The wider the river, the deeper it is: every tile of width gives {rzeka-pole} m of water, up to {rzeka-najglebsza} m. Lakes are deeper, and the sea takes everything. The [{nazwa:statki/prom}](@baza/statki/prom) therefore needs a river {rzeka-od:prom} tiles wide, while the hand-cranked ferry goes anywhere.

The draught is shown in the shipyard and in the ship's panel. Before you pay for a pier, the preview tells you how deep the water is there and names the biggest ship that will reach it. On the route map, water too shallow for your ship has red stripes, and bridges that are too low have a no-entry sign.

## How to take your car on a ferry

You need three things: a ferry that carries cars, a pier with a ramp, and a road that runs right up to the ramp.

1. Stop at the barrier and wait for the ferry to lower its ramp.
2. Drive on deck and stop. The ferry leaves once nobody is blocking the ramp.
3. Stretch your legs. You may get out during the crossing and walk around the deck.
4. On the other side, get back in and drive off.

A crossing on somebody else's ferry costs {prom-moje-auto} per kilometre, which is 100 tiles. Your own takes you for free. If you lose your connection halfway across a lake, the car arrives with the ferry and not with the fish.

> A ferry leaves cars without a driver ashore. The deck is not a car park, though many have tried.

## What is there to do on the crossing?

The ferry sails itself, so your hands are free. The prompts appear once it leaves the shore:

- **Gulls.** They follow every ferry. Throw bread when a gull is right by the rail. Each one you feed in a row makes the next one fussier. Get {mew-eskorta} pieces caught between everyone on board and you earn an escort.
- **Fishing.** Fishing over the side works just as it does [from the bank](@wiki/wedkowanie), and in the middle of a lake you catch lake fish.
- **The bar.** Tea with syrup for {herbata-cena} puts a spring in your step, and after a waffle for {gofr-cena} the fish bite faster, because the crumbs go overboard. You can also buy a round for everyone on deck.

When the ferry comes alongside, everything packs itself away and you can walk ashore. Whoever steers has no free hands, so these are for passengers.

## Who pays the most?

Local cars. Each one leaves {prom-auto} per kilometre, and the driver does not even get out. The more people live around the pier, the longer the queue. People on foot buy ordinary tickets, the same as for a [train](@wiki/turysci-i-bilety).

So a car ferry does better between two towns, and a water tram does better along a promenade.

## Which ferry should I buy?

There are {promow-ile} ships for sale at every pier. They differ in how much they carry, how fast they go and what water they can enter:

| Where it sails             | Take                                                   | People                   | Cars                   | River from           |
| -------------------------- | ------------------------------------------------------ | ------------------------ | ---------------------- | -------------------- |
| on a narrow river          | [{nazwa:statki/pychowka}](@baza/statki/pychowka)       | {prom-ludzi:pychowka}    | none                   | {rzeka-od:pychowka}  |
| across a river             | [{nazwa:statki/korbowy}](@baza/statki/korbowy)         | {prom-ludzi:korbowy}     | {prom-aut:korbowy}     | {rzeka-od:korbowy}   |
| along a town               | [{nazwa:statki/vaporetto}](@baza/statki/vaporetto)     | {prom-ludzi:vaporetto}   | none                   | {rzeka-od:vaporetto} |
| over a lake                | [{nazwa:statki/prom}](@baza/statki/prom)               | {prom-ludzi:prom}        | {prom-aut:prom}        | {rzeka-od:prom}      |
| through a fjord            | [{nazwa:statki/fiord}](@baza/statki/fiord)             | {prom-ludzi:fiord}       | {prom-aut:fiord}       | {rzeka-od:fiord}     |
| wherever it's crowded      | [{nazwa:statki/staten}](@baza/statki/staten)           | {prom-ludzi:staten}      | none                   | {rzeka-od:staten}    |
| to the far side of the sea | [{nazwa:statki/prom-morski}](@baza/statki/prom-morski) | {prom-ludzi:prom-morski} | {prom-aut:prom-morski} | sea only             |

The rest are in the [list of ships](@baza/statki). A captain will also run cargo ships. A factory puts its goods on the pier only when there is no train station nearby.

## Which pier should I build?

There are {przystanek-rodzajow:woda} kinds, and each can be rebuilt later. The cheapest one with a car ramp is [{nazwa:przystanki/woda-rampa}](@baza/przystanki/woda-rampa) at {przystanek-cena:woda-rampa}. [{nazwa:przystanki/woda-molo}](@baza/przystanki/woda-molo) makes money on waffles, and [{nazwa:przystanki/woda-latarnia}](@baza/przystanki/woda-latarnia) brings in tourists. They are all in the [database](@baza/przystanki).

A long ferry needs room in front of the jetty. If it will not fit, the panel says so right away and not halfway across the lake.

## Why is my ferry not moving?

The ship's panel says so in one sentence. It is usually one of these:

- **The jetty is taken.** One ship at a time. The next one waits off to the side, out of everybody's way.
- **Somebody coming the other way.** A narrow spot fits one ship, so the ferry lets the other through and tells you which one.
- **A car on the ramp.** Somebody drove halfway on and started thinking.
- **A drawbridge.** The ferry is waiting for it to lift.
- **Blocked water.** A bridge is too low or the river too shallow for this ship. The captain shows you where on the map.

## Ferry, bridge or tunnel?

A [bridge](@wiki/mosty) costs money once and always works. A ferry costs less, but it makes people wait. Then again, nobody ever paid you for the view from a bridge.
