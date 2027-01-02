---
adres: porters-and-conveyors
tytul: Porters and conveyors in Wykolejka: prices and which to pick
nazwa: Porters and conveyors
opis: How to get coal from a mine to a loading bay and from there to the works. What porters charge, what a conveyor costs and when each one pays off.
grupa: handel
kolejnosc: 9
obrazek: /obrazy/wiki/transport.webp
zmiana: 2027-01-02
---

Coal has no legs. To get from the mine to the loading bay, it has to be carried or given a lift. Over a short distance that's a job for porters with trolleys and for conveyors, over a long one for [trains, lorries and ships](@wiki/surowce). You can see every trolley and every crate on the map, and what's inside.

## How do I hire porters?

1. Click a mine, a factory, a warehouse, a market, a filling station or a stop with a loading bay and find “Transport”.
2. Choose the other place, up to {tragarz-pol} tiles away from wall to wall, and the direction.
3. Type how many you want. One route takes {tragarzy-najwiecej} of them at most.

Can't be bothered to choose? The “Connect what's needed” button hires porters wherever they are missing.

You don't have to pick the goods either, because porters know what to carry:

- out of a mine or a factory, whatever it makes,
- into a factory, whatever it is short of, and into a filling station, [fuel](@wiki/paliwo),
- to a loading bay, what vehicles will collect there,
- from a loading bay, what no vehicle takes.

If you'd rather decide yourself, tick the goods and type how many pieces should always stay inside.

## What do porters charge?

A trolley holds {wozek} pieces. You pay for each piece carried, and more the further it goes. A porter with nothing to do costs nothing.

| Distance            | For a hundred pieces | One porter per minute   |
| ------------------- | -------------------- | ----------------------- |
| 3 tiles             | {noszenie:3/100}     | {na-minute:3/1} pieces  |
| 8 tiles             | {noszenie:8/100}     | {na-minute:8/1} pieces  |
| {tragarz-pol} tiles | {noszenie:15/100}    | {na-minute:15/1} pieces |

They use the pavement, and where there isn't one they cross the grass and the street. They won't walk through water or other people's buildings, and they cut through yours only when there's no other way. A longer way means fewer trips.

When your money runs out, the porters stop. When you've been away for more than {bez-ciebie-godzin} hours, they go home, just like [drivers](@wiki/maszynisci) do.

## How do I lay a conveyor?

1. Take the conveyor tool. It joins the toolbar with the goal about hauling goods, or at level {na-pasku:tasma} at the latest.
2. Drag it from the wall of one building to the wall of another, up to {tasma-pol} tiles.
3. Done. The gates at both ends, one out and one in, build themselves.

A conveyor always has two lanes, so it works both ways. You can branch it and join it to others, and every crate finds its own way to a gate that will take it.

Click a gate to choose which goods it lets through and how many should stay inside. A building can have plenty of them, say one for coal and another for bricks, and one conveyor with all its branches can have up to {bramek-na-tasmie}.

Under a street or a railway it runs through a culvert: straight only, and no more than {przepust-pol} tiles in a row. In a pavement it hides under a grate, so the pavement stays in one piece. You can stand there and watch iron ore pass beneath your shoes.

| What                       | Price           |
| -------------------------- | --------------- |
| A tile of conveyor         | {tasma-cena}    |
| A tile of culvert          | {przepust-cena} |
| A gate                     | {bramka-cena}   |
| All of it, 10 grassy tiles | {tasma:10}      |

You pay once and after that it works for free. Take it away and {odkup}% of the price comes back, while a culvert pays back as much as an ordinary tile.

## Porters or a conveyor?

- **Porters** for a start and wherever there isn't much to carry. They cost nothing up front and you can let them go at any time.
- **A conveyor** where goods never stop coming. The one above, 10 tiles long, pays for itself after {tasma-zwrot:10} pieces.
- **A vehicle** for everywhere a conveyor can't reach.

Nobody says you can't have both. Coal takes the conveyor, and one porter carries the bricks and enjoys the company.

A works pays for each piece delivered once. Ore that takes the conveyor back to the station and rides the train again is sightseeing at your expense.

## Why is nobody carrying anything?

The reason is next to the route, in the same panel. It's usually one of these:

- there's nothing to take, because only what should stay inside is left,
- the other place is full,
- the stop [doesn't accept those goods](@wiki/surowce),
- water or someone else's building is in the way,
- your account is empty.

A conveyor is much the same, only check the filter on the gate as well. A crate won't leave until somebody at the other end wants it.

> Been playing for a while? The works, warehouses and loading bays that used to swap goods by themselves already have their porters. Look at “Transport” where things are busiest: it may be time for a conveyor.
