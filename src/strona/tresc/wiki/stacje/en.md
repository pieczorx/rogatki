---
adres: stations
tytul: Rogatki stops: where to build them and when to upgrade
nazwa: Stops
opis: Where to put a train stop, how many people it holds at each level, why your platform is empty and when a stop turns into a station.
grupa: kolej
kolejnosc: 2
obrazek: /obrazy/wiki/stacje.webp
zmiana: 2026-12-28
---

A stop is a place where people wait for your train and form opinions. Build it well and there will be more people and fewer opinions.

## Where can a stop stand?

By a straight piece of track, with one free tile next to it for the platform. Not on a bend, not on a level crossing and no closer than {przystanki-odstep} tiles to another stop. An open field will do as well: three tiles of track are then included.

A stop carries people from its own surroundings, not from the whole town. While you place it there is a circle on the ground, and every home that will use it has a green outline. One sentence tells you how many people will board, where they will go and what they will pay. If the circle is red, nobody will come.

## From a stop to a station

| Level        | Price               | Platform holds               | People come from             | Trains stop within         |
| ------------ | ------------------- | ---------------------------- | ---------------------------- | -------------------------- |
| 1            | {przystanek-cena:1} | {przystanek-miejsc:1} people | {przystanek-okolica:1} tiles | {przystanek-staje:1} tiles |
| 2            | {przystanek-cena:2} | {przystanek-miejsc:2}        | {przystanek-okolica:2}       | {przystanek-staje:2}       |
| 3            | {przystanek-cena:3} | {przystanek-miejsc:3}        | {przystanek-okolica:3}       | {przystanek-staje:3}       |
| 4            | {przystanek-cena:4} | {przystanek-miejsc:4}        | {przystanek-okolica:4}       | {przystanek-staje:4}       |
| 5, a station | {przystanek-cena:5} | {przystanek-miejsc:5}        | {przystanek-okolica:5}       | {przystanek-staje:5}       |

Anyone who does not fit on the platform goes home, so a full platform is money walking away. If it is packed every time you arrive, upgrade it. If a handful of people are waiting, buy them a faster train instead.

The last column is about precision. At a small stop you have to brake right by the platform. At a station you can pull up with the elegance of a dropped wardrobe and it still counts.

## Why is my platform empty?

- **There is nowhere to go.** People only come if the track leads to another stop with something around it.
- **The other stop is too close.** Anybody will walk a dozen tiles, and a ride to the next street pays pennies. The full fare starts at {pelny-bilet} tiles. Inside a town, people ride the [tram](@wiki/tramwaje).
- **Nobody lives here.** What counts is homes and jobs inside the circle, not the name on the sign.
- **The village is small.** A place with 40 residents sends about a dozen travellers a minute when things go well. More homes, more passengers.
- **There is another stop next door.** Everybody walks to the closer one, so two side by side share the same people.
- **It is winter.** People travel most in spring and least in winter, and frankly who can blame them.

What helps is a good destination. A resort, a fair or a monument at the end of the line can pull up to three times as many people out of their houses.

## What else a stop does

- Within {kasa-pol} tiles of it you can buy trains and carriages, use the workshop and take [jobs](@wiki/jak-zarobic) from the board.
- Homes within {okolica-pol} tiles pay {okolica-przystanek}% more rent, because everybody likes to live near a railway and complain about the noise.
- Mines and factories a few tiles away load their goods here. Any neighbouring village buys wood, coal and grain until it has had enough. A factory on the same line comes first, and hardly ever has enough.
- When someone else’s train calls at your stop, you get {cudzy-pociag}% of its tickets.
- Nobody can be run over on a platform. It is the only place in the world with that guarantee.

> Name it as soon as it stands, because the first name of your own is free then. Click the stop, then the pencil. Later a new name costs {nazwa-przystanku:1} and up, at a full station {nazwa-przystanku:5} and up, and more the more people have got used to the old one.

One person can own 80 stops. If you knock one down, {odkup}% of the money comes back, including what you spent on upgrades. Once you have two, it is time for a [driver](@wiki/maszynisci) or a longer [train](@wiki/pociagi-i-wagony).
