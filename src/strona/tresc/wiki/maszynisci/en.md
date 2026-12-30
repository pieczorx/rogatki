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

Such a route looks after itself. Build another stop on the line and the driver adds it. Demolish one and the train runs between the rest, and you are told which route lost it.

## How to plan it your way

- Tap a stop on the map or on the list to add it, and again to take it off. A route holds from {kurs-od} to {kurs-do} of them.
- Drag stops on the list to change the order.
- **There and back**: at the end of the line the train turns round, or goes round the [loop](@wiki/mijanki), and calls at every stop again. Add each only once.
- **Round and round**: it goes straight from the last stop to the first.

More trains on the same line? At the bottom of the tab, copy a route from another one or hand yours out to all of them at once.

If a stop cannot be reached, the track is broken somewhere or the wire is missing. The game says what is missing and shows you the place.

You can change the route at any time for free. If you dismiss a driver, the {maszynista-cena} does not come back. There are no unions, but there is a principle.

## What does a driver cost?

{maszynista-bierze}% of every fare and every load, and nothing else. No fares, no cost. A railbus that earns 100 zł per run leaves you {maszynista-zostawia}, while you are in the forest picking mushrooms. Near a [depot](@baza/sklepy/zajezdnia) they take less, because the tea there is free.

When you leave the game, drivers keep working for up to {bez-ciebie-godzin} hours, at first for {bez-ciebie}% of the pay and then for less and less, because nobody checks the tickets. After that they put the train in a siding and wait for you.

## What a driver does without being asked

- Finds the shortest way and keeps going forward. Changes ends only at a dead end, or when going round would be absurdly long.
- Keeps to the track others use in the same direction and obeys [one-way signs](@wiki/semafory).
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
| Track is missing      | Somebody took it up and the detour is too long        | Lay the tile the game shows                                          |
| Loop too short        | The longest train on the line does not fit            | Make it longer, the game says by how much                            |
| No wire               | An electric train has reached a gap                   | Hang the [missing wire](@wiki/tunele-i-trakcja)                      |
| In the siding         | You were away for more than {bez-ciebie-godzin} hours | Nothing, it is already leaving                                       |
| In the garage         | There was no free track for it                        | Choose “Bring it to a station…”                                      |
| Waiting for the crane | It crashed                                            | Wait up to {dzwig-do} seconds and read about [crashes](@wiki/kraksy) |

> One train on one track needs nothing. Two trains on one track need a [passing loop](@wiki/mijanki). [Signals](@wiki/semafory) only matter in a crowd, or when players drive there too.

## When to hire the second one

When the first train leaves people behind on the platform. Another train of the same kind on the same line roughly doubles the income, until the platforms run dry. After that a better return comes from a longer line: tickets are paid by distance, so read [fares and tourists](@wiki/turysci-i-bilety).

## Somebody else’s train on your track

You can see whose it is: the name of the owner is under the name of the train and on the big map, and a click opens its panel. Walk up to it and choose “Send away”. A tow truck takes it to a free stop of its owner, or to the garage if there is none, and the owner hears about it. Whoever stands on someone else’s track for {porzucony} minutes gets towed without anybody asking. It is free of charge and slightly embarrassing.

## My train is in the garage. What now?

Nothing bad has happened to it. It has left the map, but it is still on your list with its route, driver, carriages and orders. Open its panel, choose “Bring it to a station…” and pick a stop. The tow truck needs a minute at most, and then the train goes straight back to work.

- Delivery is free when the game or the owner of the track sent it there.
- You can also put away a train that is in the way: “Put it in the garage”. Bringing it back then costs about a hundredth of its price.
- Passengers go back to the stop where they got on. Goods stay in the wagons and do not complain.

## Where does the line number come from?

It comes with the route. Trains on the same route share a number, and the display shows it next to the destination, which changes at the end of the line. Type your own, up to four characters, on the Route tab. Trams, buses and ferries do the same.
