---
adres: hire-drivers
tytul: How to hire a train driver in Rogatki
nazwa: Drivers
opis: Hire a driver for {maszynista-cena}, let the route plan itself and earn while you build. What they cost, and why they sometimes just stand there.
grupa: kolej
kolejnosc: 4
obrazek: /obrazy/wiki/maszynisci.webp
zmiana: 2026-12-30
---

Driving a train is lovely for the first twenty minutes. After that you notice you have become a bus driver in your own game. From level {narzedzie:maszynista} somebody else can do it.

## How to hire a driver

1. Get off the train. A driver will not sit on your lap.
2. Click the train and open the Route tab.
3. The route is already planned and waiting on the map. One sentence under it says where it goes.
4. Pay {maszynista-cena} with “Hire and go”. The driver gets a proper name, puts on a cap and sets off.

You do not have to stand next to the train. The same works from the train list, even if the train is at the far end of the map.

## How a route plans itself

“Plan it for me” looks at your tracks and picks the line that will earn the most. One long track becomes a run from end to end, a loop becomes a run round and round, and where the track branches it takes the best branch. The second train gets the one nobody serves yet.

Such a route looks after itself. Build another stop on the line and the driver adds it. Demolish one and the train keeps running between the rest, and a message tells you which route lost it.

## How to plan it your way

- Tap a stop on the map or on the list to add it, and again to take it off. A route holds from {kurs-od} to {kurs-do} of them.
- Drag stops on the list to change the order.
- **There and back**: the train turns round at the end of the line, or goes round the [loop](@wiki/mijanki) if there is one, and calls at every stop again. You add each of them only once.
- **Round and round**: it goes straight from the last stop to the first.

More trains on the same line? At the bottom of the tab, copy a route from another one or hand yours out to all of them at once.

If a stop cannot be reached, the track is broken somewhere or the wire is missing. The game says what is missing and shows you the place.

You can change the route at any time for free. If you dismiss a driver the {maszynista-cena} does not come back, and the next one costs the same again. There are no unions, but there is a principle.

## What does a driver cost?

{maszynista-bierze}% of every fare and every load, and nothing else. No fares, no cost. A railbus that earns 100 zł per run leaves you {maszynista-zostawia}, while you are in the forest picking mushrooms. Near a [depot](@baza/sklepy/zajezdnia) they take less, because the tea there is free.

When you leave the game, drivers keep working for up to {bez-ciebie-godzin} hours, at first for {bez-ciebie}% of the pay and then for less and less, because nobody checks the tickets. After that they put the train in a siding and wait for you.

## What a driver does without being asked

- Finds the shortest way and keeps going forward as long as it can. Changes ends only at a dead end, or when going round would be absurdly long.
- Keeps to the track others use in the same direction, and follows the arrow on a [one-way sign](@wiki/semafory).
- Waits until everybody who wants to get on is on. Does not wait for the train to fill up, though.
- Takes only passengers and goods that somebody on the route actually wants.
- Honks at people on the track and at cars stuck on a [level crossing](@wiki/przejazdy).
- Stops at red and lets others through at a [passing loop](@wiki/mijanki).

## Why is my train standing still?

It will tell you. The reason is in a bubble above the train, on the list and in its panel, and “Show me where” takes you straight to the trouble.

| What it says          | What it means                                         | What to do                                                           |
| --------------------- | ----------------------------------------------------- | -------------------------------------------------------------------- |
| Waiting for green     | The section ahead is taken                            | Usually nothing, it is Tuesday                                       |
| Nowhere to go         | The track is cut or a stop has gone                   | Mend the track, check the route                                      |
| Track is missing      | Somebody took it up and the detour is too long        | Lay the tile the game shows, or plan the route again                 |
| Loop too short        | The longest train on the line does not fit            | Make it longer: the game says how many tiles it needs                |
| No wire               | An electric train has reached a gap                   | Hang the [missing wire](@wiki/tunele-i-trakcja)                      |
| In the siding         | You were away for more than {bez-ciebie-godzin} hours | Nothing, it is already leaving                                       |
| Waiting for the crane | It crashed                                            | Wait up to {dzwig-do} seconds and read about [crashes](@wiki/kraksy) |

> One train on one track needs nothing. Two trains on one track need a [passing loop](@wiki/mijanki). [Signals](@wiki/semafory) only start to matter when it gets crowded, or when players drive on the same track.

## When to hire the second one

When the first train leaves people behind on the platform. Another train of the same kind on the same line roughly doubles the income, until the platforms run dry. After that a better return comes from a longer line: tickets are paid by distance, so read [fares and tourists](@wiki/turysci-i-bilety).

## Somebody else’s train on your track

Walk up to it and choose “Send away”. A tow truck takes it to a stop of its owner, who hears about it. Whoever stands on someone else’s track for {porzucony} minutes gets towed without anybody asking. It is free of charge and slightly embarrassing.
