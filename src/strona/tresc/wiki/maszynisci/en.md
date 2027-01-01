---
adres: hire-drivers
tytul: How to hire a train driver in Wykolejka
nazwa: Drivers
opis: Hire a driver for {maszynista-cena}, let the route plan itself and earn while you build. What they cost, and why they sometimes just stand there.
grupa: kolej
kolejnosc: 4
obrazek: /obrazy/wiki/maszynisci.webp
zmiana: 2026-12-31
---

Driving a train is lovely for the first twenty minutes. After that you notice you have become a bus driver in your own game. From level {narzedzie:maszynista} somebody else can do it.

## How to hire a driver

1. Get off the train. A driver will not sit on your lap.
2. Click the train and open the Route tab.
3. The route is already planned and waiting on the map.
4. Pay {maszynista-cena} with “Hire and go”. The driver gets a proper name, puts on a cap and sets off.

The same works from the train list.

## How a route plans itself

“Plan it for me” looks at your tracks and picks the line that will earn the most. One long track becomes a run from end to end, a loop becomes a run round and round, and where the track branches it takes the best branch. The second train gets the one nobody serves yet.

Such a route looks after itself: new stops are added, demolished ones dropped.

## How to plan it your way

- Tap a stop on the map or on the list to add it, and again to take it off. A route holds from {kurs-od} to {kurs-do} of them.
- Drag stops on the list to change the order.
- **There and back**: at the end of the line the train turns round, or goes round the [loop](@wiki/mijanki), and calls at every stop again. Add each only once.
- **Round and round**: it goes straight from the last stop to the first.

At the bottom of the tab you can copy a route from another train or hand yours out to all on the line.

If a stop cannot be reached, the game says what is missing and shows you the place.

Changing the route is free. If you dismiss a driver, the {maszynista-cena} does not come back.

## What does a driver cost?

{maszynista-bierze}% of every fare and every load, and nothing else. A railbus that earns 100 zł per run leaves you {maszynista-zostawia}, while you are in the forest picking mushrooms. Near a [depot](@baza/sklepy/zajezdnia) they take less, because the tea there is free.

When you leave the game, drivers work on for up to {bez-ciebie-godzin} hours, at first for {bez-ciebie}% of the pay and then for less and less. After that they wait for you in a siding.

## What a driver does without being asked

- Takes the shortest way and keeps going forward, unless it is a dead end or going round would be absurdly long.
- Keeps to the track others use in the same direction and obeys [one-way signs](@wiki/semafory).
- Waits until everybody is on, but not until the train is full.
- Takes only passengers and goods somebody on the route wants.
- Honks at people on the track and at cars stuck on a [level crossing](@wiki/przejazdy).
- Stops at red and lets others through at a [passing loop](@wiki/mijanki).

## Why is my train standing still?

It will tell you: in a bubble above it, behind its icon [on the list](@wiki/pociagi-i-wagony) and in its panel. “Show me where” takes you straight to the trouble.

| What it says          | What it means                                         | What to do                                                           |
| --------------------- | ----------------------------------------------------- | -------------------------------------------------------------------- |
| Waiting for green     | The section ahead is taken                            | Usually nothing, it is Tuesday                                       |
| Nowhere to go         | The track is cut or a stop has gone                   | Mend the track, check the route                                      |
| Track is missing      | Somebody took it up                                   | Lay the tile the game shows                                          |
| Loop too short        | The longest train does not fit                        | Make it longer, the game says by how much                            |
| No wire               | An electric train has reached a gap                   | Hang the [missing wire](@wiki/tunele-i-trakcja)                      |
| In the siding         | You were away for more than {bez-ciebie-godzin} hours | Nothing, it is already leaving                                       |
| In the garage         | There was no free track for it                        | Choose “Bring it to a station…”                                      |
| Waiting for the crane | It crashed                                            | Wait up to {dzwig-do} seconds and read about [crashes](@wiki/kraksy) |

> One train on one track needs nothing, two need a [passing loop](@wiki/mijanki). [Signals](@wiki/semafory) only matter in a crowd.

## When to hire the second one

When the first train leaves people behind on the platform. Another one on the same line roughly doubles the income, until the platforms run dry. After that a longer line pays better, because [tickets are paid by distance](@wiki/turysci-i-bilety).

## Somebody else’s train on your track

The name of the owner is under the name of the train and on the big map, and a click opens its panel. Walk up to it and choose “Send away”: a tow truck takes it to a free stop of its owner, or to the garage. Whoever stands on someone else’s track for {porzucony} minutes gets towed without anybody asking. It is free and slightly embarrassing.

## My train is in the garage. What now?

Nothing bad has happened to it. It has left the map, but stays on your list with its route, driver, carriages and orders. Open its panel, choose “Bring it to a station…” and pick a stop. A minute later at most it is back at work.

Delivery is free when the game or the owner of the track sent it there. If you put it away yourself, bringing it back costs about a hundredth of its price.

## Where does the line number come from?

Trains on the same route share a number, and the display shows it next to the destination. Type your own, up to four characters, on the Route tab.
