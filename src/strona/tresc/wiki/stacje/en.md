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

Not on a bend, not on a junction, not on a level crossing and no closer than {przystanki-odstep} tiles to another stop. A bigger stop takes up more tiles, and the ground shows you which ones. If something is in the way, the game points at it.

Diagonal track is no trouble: every train station and tram stop stands by it just as it does by a straight one. In an open field **R** turns the stop by an eighth, and next to existing track it flips the platform to the other side.

A stop carries people from its own surroundings, not from the whole town. While you place it, every home that will use it has a green outline, and one sentence says how many people will board, where they will go and what they will pay. If the circle is red, nobody will come.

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

Every stop has three numbers. **Places** is how many people fit, the same on each side of the tracks. Anyone who does not fit goes home, so a full platform is money walking away. **Reach** is how many tiles people will walk to it. **Platform** is how long a train can stand at it in full, and the more doors at the platform, the shorter the stop.

## Rebuilding

The panel of a stop lists what it can turn into, the price, and what you gain and lose. You pay the difference, but at least a quarter of the new price. People, routes and the name stay. If the new one does not fit, the game says what is in the way, and “Show what is in the way” moves the camera there.

## A platform with two tracks

[{nazwa:przystanki/rail-wyspa}](@baza/przystanki/rail-wyspa) lies between the tracks, and [{nazwa:przystanki/rail-kladka}](@baza/przystanki/rail-kladka) spans them. You do not need the second track beforehand: it is laid together with the stop and joins the line again past the platform, with points at each end. It is part of the price you see before you click, and on an electrified line it gets its wire straight away. Rebuilding an old stop works the same way.

The line needs another three or four tiles past the platform, because the second track has to join something. At the end of a line one set of points is enough. And if somebody’s barn is in the way, the game shows you which one.

## Two sides, two queues

With two tracks, and on any ordinary street, people stand on the side their train or bus will leave from. Nobody going west waits on the eastbound platform. The panel shows both queues separately, and in the world there are two counters above them. If only one side fills up, that direction is short of a service.

## Why is my platform empty?

- **There is nowhere to go.** People only come if the track leads to another stop with something around it.
- **The other stop is too close.** Anybody will walk a dozen tiles, and a ride to the next street pays pennies. The full fare starts at {pelny-bilet} tiles. Inside a town, people ride the [tram](@wiki/tramwaje).
- **Nobody lives here.** What counts is homes and jobs inside the circle, not the name on the sign.
- **The village is small.** A place with 40 residents sends about a dozen travellers a minute at best.
- **There is another stop next door.** Everybody walks to the closer one, so the two share the same people.
- **It is winter.** People travel most in spring and least in winter, and frankly who can blame them.

What helps is a good destination. A resort, a fair or a monument at the end of the line can pull up to three times as many people out of their houses.

## What else a stop does

- Within {kasa-pol} tiles of it you can buy trains and carriages, use the workshop and take [jobs](@wiki/jak-zarobic) from the board.
- Homes within {okolica-pol} tiles pay {okolica-przystanek}% more rent, because everybody likes to live near a railway and complain about the noise.
- Mines and factories a few tiles away load their goods here. Any neighbouring village buys wood, coal and grain until it has had enough. A factory on the same line comes first, and hardly ever has enough.
- When someone else’s train calls at your stop, you get {cudzy-pociag}% of its tickets.
- Nobody can be run over on a platform. It is the only place in the world with that guarantee.

> Name it as soon as it stands, because the first name of your own is free then. Click the stop, then the pencil. Later a new name costs {nazwa-przystanku:1} and up, at the biggest stations {nazwa-przystanku:5} and up, and more the more people have got used to the old one.

One person can own 80 stops. If you knock one down, {odkup}% of the money comes back, including what you spent on rebuilding. Once you have two, it is time for a [driver](@wiki/maszynisci) or a longer [train](@wiki/pociagi-i-wagony).
