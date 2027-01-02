---
adres: ferries
tytul: Ferries in Wykolejka: piers, captains and cars on deck
nazwa: Ferries
opis: How to start a ferry line, drive your car on board and hire a captain. Which ferry fits which river, what to do on the crossing and why one sometimes waits.
grupa: auta
kolejnosc: 22
obrazek: /obrazy/wiki/promy.webp
zmiana: 2027-01-02
---

A ferry is a bridge that could not decide which bank to stay on. It is cheaper than a bridge, and it pays its own way, because cars queue up for it.

## How to start a ferry line

1. Take the ferry tool from the toolbar. It arrives after the bridge goal, or at level {na-pasku:prom} at the latest.
2. Point at a shore near houses. The cheapest jetty costs {przystanek-cena:woda-pomost}.
3. Build another pier on the same water. It can stand right opposite, as long as {prom-od} tiles of water stay between the jetties. The further apart they are, the more people pay.
4. Walk up to the pier and buy a ship. The cheapest, [{nazwa:statki/przeprawa}](@baza/statki/przeprawa), costs {cena:statki/przeprawa}, plus {prom-dowoz:przeprawa} for delivery. A shipyard does not charge for delivery.
5. Open the ship's panel, go to Route and hire a [captain](@wiki/maszynisci) for {maszynista-cena}.

You never draw the route. The captain keeps off the shallows, checks the bridges and waits for a drawbridge to lift. Two ferries pass each other on the right, and where it is too tight, one moves aside.

## Which river can my ferry sail?

The wider the river, the deeper it is: every tile of width gives {rzeka-pole} m of water, up to {rzeka-najglebsza} m. Lakes are deeper, and the sea takes everything. The [{nazwa:statki/prom}](@baza/statki/prom) needs a river {rzeka-od:prom} tiles wide.

The ship's panel shows what it needs. Before you pay for a pier, the preview tells you how deep the water is and names the biggest ship that will reach it. On the route map, shallow water has red stripes, and bridges that are too low have a no-entry sign.

## How to take your car on a ferry

You need three things: a ferry that carries cars, a pier with a ramp, and a road that runs right up to the ramp.

1. Stop at the barrier and wait for the ferry to lower its ramp.
2. Drive on deck and stop. The ferry leaves once nobody is blocking the ramp.
3. Stretch your legs. You may get out during the crossing and walk around the deck.
4. On the other side, get back in and drive off.

A crossing on somebody else's ferry costs {prom-moje-auto} per kilometre, which is 100 tiles. Your own takes you for free. If you lose your connection halfway, the car still arrives with the ferry.

> A ferry leaves cars without a driver ashore. The deck is not a car park, though many have tried.

## What is there to do on the crossing?

The captain steers, so passengers have their hands free. The prompts appear once you leave the shore:

- **Gulls.** Throw bread when a gull is right by the rail. Each one you feed in a row makes the next one fussier. Once everyone on board has fed {mew-eskorta} between them, you earn an escort.
- **Fishing.** It works just as it does [from the bank](@wiki/wedkowanie).
- **The bar.** Tea for {herbata-cena} puts a spring in your step, and after a waffle for {gofr-cena} the fish bite faster. You can also buy a round for everyone on deck.

When the ferry comes alongside, everything packs itself away.

## Who pays the most?

Local cars. Each one leaves {prom-auto} per kilometre, and the driver does not even get out. The more people live around the pier, the longer the queue. People on foot buy ordinary tickets, the same as for a [train](@wiki/turysci-i-bilety).

So a car ferry does better between two towns, and a water tram along a promenade.

## Which ferry should I buy?

There are {promow-ile} ships for sale at every pier:

| Where it sails             | Take                                                   | People                   | Cars                   | River from           |
| -------------------------- | ------------------------------------------------------ | ------------------------ | ---------------------- | -------------------- |
| on a narrow river          | [{nazwa:statki/pychowka}](@baza/statki/pychowka)       | {prom-ludzi:pychowka}    | none                   | {rzeka-od:pychowka}  |
| across a river             | [{nazwa:statki/korbowy}](@baza/statki/korbowy)         | {prom-ludzi:korbowy}     | {prom-aut:korbowy}     | {rzeka-od:korbowy}   |
| along a town               | [{nazwa:statki/vaporetto}](@baza/statki/vaporetto)     | {prom-ludzi:vaporetto}   | none                   | {rzeka-od:vaporetto} |
| over a lake                | [{nazwa:statki/prom}](@baza/statki/prom)               | {prom-ludzi:prom}        | {prom-aut:prom}        | {rzeka-od:prom}      |
| through a fjord            | [{nazwa:statki/fiord}](@baza/statki/fiord)             | {prom-ludzi:fiord}       | {prom-aut:fiord}       | {rzeka-od:fiord}     |
| wherever it's crowded      | [{nazwa:statki/staten}](@baza/statki/staten)           | {prom-ludzi:staten}      | none                   | {rzeka-od:staten}    |
| to the far side of the sea | [{nazwa:statki/prom-morski}](@baza/statki/prom-morski) | {prom-ludzi:prom-morski} | {prom-aut:prom-morski} | sea only             |

The rest are in the [list of ships](@baza/statki). A captain will also run cargo ships. [Porters or a conveyor](@wiki/transport) take [goods](@wiki/surowce) to the pier and away from it.

## Which pier should I build?

There are {przystanek-rodzajow:woda} kinds. The jetty comes with a [building at sea](@wiki/morze), and the rest can be rebuilt later. The cheapest one with a car ramp is [{nazwa:przystanki/woda-rampa}](@baza/przystanki/woda-rampa) at {przystanek-cena:woda-rampa}. [{nazwa:przystanki/woda-molo}](@baza/przystanki/woda-molo) makes money on waffles, and [{nazwa:przystanki/woda-latarnia}](@baza/przystanki/woda-latarnia) brings in tourists. They are all in the [database](@baza/przystanki).

A long ferry needs room in front of the jetty. If it will not fit, the panel says so.

## Why is my ferry not moving?

The ship's panel says why. It is usually one of these:

- **The jetty is taken.** One ship at a time, and the next one waits off to the side.
- **Somebody coming the other way.** The ferry lets the other one through and tells you which.
- **A car on the ramp.** Somebody drove halfway on and started thinking.
- **A drawbridge.** The ferry is waiting for it to lift.
- **Blocked water.** A bridge is too low or the river too shallow for this ship. The captain shows you where on the map.

## Ferry, bridge or tunnel?

A [bridge](@wiki/mosty) costs money once and always works. A ferry costs less, but it makes people wait.
