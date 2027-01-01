---
adres: fares-and-tourists
tytul: Train fares in Wykolejka: who pays what, and tourists
nazwa: Fares and tourists
opis: The exact formula for a ticket, why long routes win, who takes a cut and how to make tourists pay {turysta-placi}% more for looking at a geyser.
grupa: kolej
kolejnosc: 12
obrazek: /obrazy/wiki/turysci-i-bilety.webp
zmiana: 2026-12-29
---

Nobody in Wykolejka dodges the fare. Everyone pays when they get off, the amount jumps up over the platform, and the only question is why it is so small. Here is why.

## How much is a ticket?

**({bilet-start} + {bilet-pole} for every tile) × comfort of the train**

The distance is measured in a straight line between the stops. Bends, detours and scenic mistakes are at your expense.

| Distance  | [Handcar](@baza/pociagi/drezyna) | Ordinary train | [ED250 express](@baza/pociagi/ed250) |
| --------- | -------------------------------- | -------------- | ------------------------------------ |
| 15 tiles  | {bilet-za:15/drezyna}            | {bilet-za:15}  | {bilet-za:15/ed250}                  |
| 40 tiles  | {bilet-za:40/drezyna}            | {bilet-za:40}  | {bilet-za:40/ed250}                  |
| 100 tiles | {bilet-za:100/drezyna}           | {bilet-za:100} | {bilet-za:100/ed250}                 |
| 200 tiles | {bilet-za:200/drezyna}           | {bilet-za:200} | {bilet-za:200/ed250}                 |
| 500 tiles | {bilet-za:500/drezyna}           | {bilet-za:500} | {bilet-za:500/ed250}                 |

Two conclusions. First, under {pelny-bilet} tiles the ticket shrinks to pennies, and nobody waits for a train that goes less than {najkrotszy-kurs} tiles, because walking is quicker. People take a [tram](@wiki/tramwaje) from {tramwaj-od} tiles up. Secondly, comfort multiplies everything, so [soft seats and air conditioning](@wiki/pociagi-i-wagony) pay back fastest on long lines.

## Who takes a cut?

- **The driver** keeps {maszynista-bierze}%. If you drive yourself, you keep it, along with the boredom.
- **The owner of the stop** gets {cudzy-pociag}%, if it is not yours.
- **The owner of the track** gets {cudzy-tor} for every tile, times the length of your train. On your own track you pay nothing.
- **Your absence.** While you are out of the game, {bez-ciebie}% of the money comes in at first, and less with every hour.

## Where do tourists come from?

Tourists pay **{turysta-placi}%** more than anybody else. They turn up at a stop that stands within 14 tiles of something worth photographing: a geyser, a waterfall, a [natural wonder](@wiki/krainy) or a [landmark](@wiki/cuda-swiata) that somebody built. They pay extra both ways: going there and coming back.

A natural wonder brings about 18 tourists a minute all by itself, with no town in sight. That is as many as come from a village of over sixty people, and you do not have to build homes for any of them.

## How to build a tourist line

1. Find a wonder. Press **M** for the map, explore, or ask in the chat.
2. Put a stop within 14 tiles of it.
3. Join it to a stop in a town a long way away. Tourists like distance: far stops draw them several times better than near ones.
4. Send a comfortable train with a [driver](@wiki/maszynisci).

At 200 tiles one tourist on an [EN96](@baza/pociagi/en96) pays {turysta-za:200/en96}. A handcar in the same time collects enough for a sandwich.

> Look into the calendar (key **K**). During a village fete, tickets to that town cost double. On a rally day steam engines earn double, and on No Delays Day everybody earns 1.5 times more, provided nobody crashes.

## Seasons

People travel most in spring ({chec:wiosna}% more than usual), a little more in summer, normally in autumn and least in winter. The price of a ticket stays the same, only the crowd changes. Winter is therefore a good time for repairs, new [stops](@wiki/stacje) and a snow plough.

## Can I travel for free?

Stand on the platform and you will board whatever pulls in without pressing anything. The screen counts down first, so one step aside is enough to stay behind. Once inside, choose the stop where you want to get off.

On your own train the ride is free. On somebody else’s you pay the owner {cudzym-20} for every 20 tiles, and if you are broke you travel for nothing. Wykolejka has seen worse things than a passenger without a ticket.
