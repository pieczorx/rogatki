---
adres: stations
tytul: Rogatki stops: which one to choose and where to build it
nazwa: Stops
opis: Which stop to choose for trains, trams and buses, where to build it, what to rebuild it into and why your platform is empty.
grupa: kolej
kolejnosc: 2
obrazek: /obrazy/wiki/stacje.webp
zmiana: 2026-12-30
---

A stop is a place where people wait for your train and form opinions. Build it well for more people and fewer opinions.

## Where can a stop stand?

- **Train stops** go by a straight piece of track with free ground next to it for the platform. An open field will do as well: three tiles of track are included.
- **Tram stops** go by the rails, in the street or on their own track. The smallest ones stand on the pavement, so nobody has to lose a house.
- **Bus stops** go by any ordinary street and serve both sides at once. [Trolleybuses](@wiki/autobusy) use the same ones.

Not on a bend, not on a junction, not on a level crossing and no closer than {przystanki-odstep} tiles to another stop. A bigger stop takes up more tiles, and the ground shows you which ones.

Diagonal track is fine too. In an open field **R** turns the stop by an eighth, and beside track it flips the platform over. A two-sided platform [brings its own second track](@wiki/mijanki).

A stop carries people from its own surroundings, not from the whole town. While you place it, homes that will use it get a green outline, and one sentence says how many people will board, where they go and what they pay. If the circle is red, nobody will come.

## Which stop should I choose?

There are {przystanek-rodzajow:rail} kinds for trains, {przystanek-rodzajow:tram} for trams and {przystanek-rodzajow:bus} for buses. They do not run from worst to best. Each is good at something else:

| You want                          | Take                                                               | Price                           |
| --------------------------------- | ------------------------------------------------------------------ | ------------------------------- |
| the cheapest start                | a plain stop                                                       | {przystanek-cena:rail-1}        |
| a roof for rain and winter        | [{nazwa:przystanki/rail-wiata}](@baza/przystanki/rail-wiata)       | {cena:przystanki/rail-wiata}    |
| room for five carriages           | [{nazwa:przystanki/rail-dlugi}](@baza/przystanki/rail-dlugi)       | {cena:przystanki/rail-dlugi}    |
| a cheaper driver                  | [{nazwa:przystanki/rail-stacyjka}](@baza/przystanki/rail-stacyjka) | {cena:przystanki/rail-stacyjka} |
| two tracks at one platform        | [{nazwa:przystanki/rail-wyspa}](@baza/przystanki/rail-wyspa)       | {cena:przystanki/rail-wyspa}    |
| quick boarding in the street      | [{nazwa:przystanki/tram-wieden}](@baza/przystanki/tram-wieden)     | {cena:przystanki/tram-wieden}   |
| people changing lines             | [{nazwa:przystanki/tram-wezel}](@baza/przystanki/tram-wezel)       | {cena:przystanki/tram-wezel}    |
| no queue of cars behind the bus   | [{nazwa:przystanki/bus-zatoka}](@baza/przystanki/bus-zatoka)       | {cena:przystanki/bus-zatoka}    |
| tourists and a giant strawberry   | [{nazwa:przystanki/bus-truskawka}](@baza/przystanki/bus-truskawka) | {cena:przystanki/bus-truskawka} |

The whole catalogue is in the [stop database](@baza/przystanki), and in the game under “More kinds”.

Every stop has three numbers. **Places** is how many people fit on each side of the tracks. The rest go home, so a full platform is money walking away. A big station beside a tiny village stays empty, because only people from around it wait there. The panel says which of the two limits the queue. **Reach** is how many tiles people will walk to it. **Platform** is how long a train can stand at it in full, and the more doors at the platform, the shorter the stop.

## Rebuilding

The panel of a stop lists what it can turn into, the price, and what you gain and lose. You pay the difference, but at least a quarter of the new price. People, routes and the name stay. If the new one does not fit, “Show what is in the way” moves the camera there.

Is the stop a few tiles off? Demolish it and build a new one next to it within five minutes. It keeps the name, the queue and the routes.

## Two sides, two queues

With two tracks, and on any street, people stand on the side they will leave from. The panel and the counters in the world show both queues. If only one side fills up, that direction is short of a service. Between two tracks people simply walk across to their train.

## Why is my platform empty?

- **There is nowhere to go.** The track has to lead to another stop with something around it.
- **The other stop is too close.** Anybody will walk a dozen tiles. The full fare starts at {pelny-bilet} tiles, and inside a town people ride the [tram](@wiki/tramwaje).
- **Nobody lives here.** Homes and jobs inside the circle count, not the name on the sign.
- **The village is small.** 40 residents make a dozen travellers a minute at best.
- **It is a ramp.** Ramps are for goods only, so nobody waits there.
- **There is another stop next door.** They share people.
- **It is winter.** People travel least then. Who can blame them.

A good destination helps. A resort, a fair or a monument at the end of the line can attract up to three times as many people.

## What else a stop does

- Within {kasa-pol} tiles of it you can buy trains and carriages, use the workshop and take [jobs](@wiki/jak-zarobic) from the board.
- Homes within {okolica-pol} tiles pay {okolica-przystanek}% more rent. Everybody loves a railway to complain about.
- Mines and factories a few tiles away load their goods here. Neighbouring villages buy wood, coal and grain until they have enough. A factory on the same line comes first.
- When someone else’s train calls at your stop, you get {cudzy-pociag}% of its tickets.
- Nobody can be run over on a platform, and nowhere else is that guaranteed. Stand there and you [board by yourself](@wiki/turysci-i-bilety).

> Name it as soon as it stands, because the first name of your own is free then. Click the stop, then the pencil. Later a new name costs {nazwa-przystanku:1} and up, or {nazwa-przystanku:5} at the biggest stations.

One person can own 80 stops. If you knock one down, {odkup}% of the money comes back, including what you spent on rebuilding. Once you have two, it is time for a [driver](@wiki/maszynisci) or a longer [train](@wiki/pociagi-i-wagony).
