---
adres: ferries
tytul: Ferries in Rogatki: piers, captains and cars on deck
nazwa: Ferries
opis: How to start a ferry line, drive your car on board and hire a captain. Which pier takes cars, which ferry suits which water and why one sometimes waits.
grupa: auta
kolejnosc: 22
obrazek: /obrazy/wiki/promy.webp
zmiana: 2026-12-29
---

A ferry is a bridge that could not decide which bank to stay on. It is a lot cheaper than a real bridge, and it pays its own way, because cars queue up for it.

## How to start a ferry line

1. Take the ferry tool from the toolbar. It arrives there after the bridge goal, or at level {na-pasku:prom} at the latest.
2. Point at a shore near houses. The jetty finds the water by itself, and {przystanek-cena:woda-pomost} buys you planks, a sign and a bench.
3. Build another pier on the same water, at least {prom-od} tiles away. Any closer and nobody will board, because they can see that walking is faster.
4. Walk up to the pier and buy a ship. The cheapest, [{nazwa:statki/przeprawa}](@baza/statki/przeprawa), costs {cena:statki/przeprawa}, plus {prom-dowoz:przeprawa} for delivery. A shipyard does not charge for delivery.
5. Open the ship's panel, go to Route and hire a [captain](@wiki/maszynisci) for {maszynista-cena}.

You never draw the route. The captain finds water the ship fits in, keeps off the shallows, checks the bridges and waits for a drawbridge to lift.

## How to take your car on a ferry

You need three things: a ferry that carries cars, a pier with a ramp, and a road that runs right up to the ramp.

1. Stop at the barrier and wait for the ferry to lower its ramp.
2. Drive on deck and stop. The ferry leaves once nobody is blocking the ramp.
3. Stretch your legs. You may get out during the crossing and walk around the deck.
4. On the other side, get back in and drive off.

A crossing on somebody else's ferry costs {prom-moje-auto} per kilometre, which is 100 tiles. Your own takes you for free. If you lose your connection halfway across a lake, the car arrives with the ferry and not with the fish.

> A ferry leaves cars without a driver ashore. The deck is not a car park, though many have tried.

## Who pays the most?

Local cars. Each one leaves {prom-auto} per kilometre, and the driver does not even get out. The more people live around the pier, the longer the queue. People on foot buy ordinary tickets, the same as for a [train](@wiki/turysci-i-bilety).

So a car ferry does better between two towns, and a water tram does better along a promenade.

## Which ferry should I buy?

There are {promow-ile} ships for sale at every pier. They differ in how much they carry, how fast they go and what water they can enter:

| Where it sails             | Take                                                   | People                   | Cars                   |
| -------------------------- | ------------------------------------------------------ | ------------------------ | ---------------------- |
| across a river             | [{nazwa:statki/przeprawa}](@baza/statki/przeprawa)     | {prom-ludzi:przeprawa}   | {prom-aut:przeprawa}   |
| along a town               | [{nazwa:statki/vaporetto}](@baza/statki/vaporetto)     | {prom-ludzi:vaporetto}   | none                   |
| over a lake                | [{nazwa:statki/prom}](@baza/statki/prom)               | {prom-ludzi:prom}        | {prom-aut:prom}        |
| through a fjord            | [{nazwa:statki/fiord}](@baza/statki/fiord)             | {prom-ludzi:fiord}       | {prom-aut:fiord}       |
| wherever it's crowded      | [{nazwa:statki/staten}](@baza/statki/staten)           | {prom-ludzi:staten}      | none                   |
| to the far side of the sea | [{nazwa:statki/prom-morski}](@baza/statki/prom-morski) | {prom-ludzi:prom-morski} | {prom-aut:prom-morski} |

The rest are in the [list of ships](@baza/statki). A captain will also run cargo ships. A factory puts its goods on the pier only when there is no train station nearby.

## Which pier should I build?

There are {przystanek-rodzajow:woda} kinds, and each can be rebuilt later. The cheapest one with a car ramp is [{nazwa:przystanki/woda-rampa}](@baza/przystanki/woda-rampa) at {przystanek-cena:woda-rampa}. [{nazwa:przystanki/woda-molo}](@baza/przystanki/woda-molo) makes money on waffles, and [{nazwa:przystanki/woda-latarnia}](@baza/przystanki/woda-latarnia) brings in tourists. They are all in the [database](@baza/przystanki).

A long ferry needs room in front of the jetty. If it will not fit, the panel says so right away and not halfway across the lake.

## Why is my ferry not moving?

The ship's panel says so in one sentence. It is usually one of these:

- **The jetty is taken.** One ship at a time. The next one waits offshore.
- **A car on the ramp.** Somebody drove halfway on and started thinking.
- **A drawbridge.** The ferry is waiting for it to lift.
- **Blocked water.** Somebody built a bridge too low for this ship. The captain shows you where on the map.

## Ferry, bridge or tunnel?

A [bridge](@wiki/mosty) costs money once and always works. A ferry costs less, but it makes people wait. Then again, nobody ever paid you for the view from a bridge.
