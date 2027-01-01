---
adres: trams
tytul: Trams in Wykolejka: how to build a line that earns
nazwa: Trams
opis: What a tram line costs, why your tram is stuck in traffic and how to get it out. Loops, depots, tracks of its own, and who gives way.
grupa: kolej
kolejnosc: 9
obrazek: /obrazy/wiki/tramwaje.webp
zmiana: 2026-12-30
---

A tram is a train with better manners: it runs along the street, gets by without barriers and picks people up right outside their door. A short ride pays pennies, so it lives on crowds and not on distance.

## How to build a tram line

1. Take the tram tool (key **6**). It joins the toolbar when a goal asks for it, or at level {na-pasku:tramwaj} at the latest.
2. Draw the track along a street. It sticks to the road by itself and comes in pairs, one track each way. **R** switches between two tracks and one.
3. Put up stops (key **7**), {przystanek-cena:tram-1} each. They fit on the pavement, so nobody has to lose a house. Trams in both directions use the same one.
4. Buy a tram at the stop. The cheapest is [{nazwa:tramwaje/lodz-5n}](@baza/tramwaje/lodz-5n) at {cena:tramwaje/lodz-5n}, plus {dowoz:lodz-5n} for delivery. At your own depot there is no delivery to pay.
5. Drive it yourself, or hire a [driver](@wiki/maszynisci) for {maszynista-cena}.

The goal for the first tram pays {nagroda:tramwaj}, so the game buys you a good part of the line.

## How much does a tram earn?

People get on a tram from {tramwaj-od} tiles, and on a train only from {najkrotszy-kurs}. Anyone closer walks, and they are right. The full fare starts at {pelny-bilet} tiles, though, so a line round the market square looks charming and earns enough for ice cream. A long one is best: the estate, the centre, the far end of town, the next town.

## Why is my tram so slow?

Because it is stuck in traffic like everybody else. In the road it does {tramwaj-ulica} km/h at most, in a tight bend {tramwaj-luk} km/h. On tracks of its own there is no limit beyond what the factory put in. There are four cures:

- **Track beside the street.** The “Beside the street” switch lays the rails next to the road, on grass, concrete or ballast.
- **An [{nazwa:przekroje/2+tt+2}](@wiki/wezly).** Trams have the middle of the road to themselves, one track each way, and the cars can only watch. From level {poziom:przekroje/2+tt+2}.
- **[Barriers](@wiki/przejazdy) where it crosses a street.** Without them a tram slows to {tramwaj-przejazd} km/h there. With full ones it does not slow at all.
- **A loop instead of a dead end.** The tram turns round on the move, and the driver does not have to walk to the other cab. It needs a free square past the end of the track, about four by four tiles.

## Who gives way?

At an ordinary junction, everybody gives way to the tram, whichever side it comes from. Only signs and traffic lights outrank it. A tram turning on green lets the cars going straight pass first, and one leaving a loop or a depot waits like anyone else. If you push in front of a tram in a car, there is a [fine](@wiki/policja) for that.

A car parked on the rails will not hold up the line for ever. First comes the bell, then the stronger passengers get off and move it by hand. If there is not enough muscle on board, a tow truck comes.

> A tram does not wait for people who are only thinking about crossing. It does wait for those already on the zebra. The difference can hurt, see [getting run over](@wiki/potracenia).

## What does it cost?

| Item                                                                  | Price                                    |
| --------------------------------------------------------------------- | ---------------------------------------- |
| Track, a tile                                                         | {tramwaj-pole}                           |
| Tunnel, a tile                                                        | {tramwaj-tunel}                          |
| Stop                                                                  | {przystanek-cena:tram-1}                      |
| [Depot](@baza/sklepy/zajezdnia), from level {poziom:sklepy/zajezdnia} | {cena:sklepy/zajezdnia} and three tracks |
| Cheapest tram                                                         | {cena:tramwaje/lodz-5n}                  |
| Most expensive tram                                                   | {cena:tramwaje/tramwaj-krancowka}        |

On paper the track is dearer than a railway. In practice it is often cheaper, because nobody owns the street and you do not have to buy land under it. There is no wire to hang either. The trams bring their own, and nobody has ever asked how.

You can live without a depot, but it sells trams with no delivery to pay, and drivers near one take a smaller cut. Three tracks run in under the roof.

## Tram or train?

- **Choose a tram** when it is close, crowded and the land is expensive.
- **Choose a train** when it is far, when you want to carry goods or when the platforms are overflowing. Carriages can be added to a locomotive one by one. A tram can only be coupled to one more exactly like it, if the model allows it.

Track for trams and track for trains are two separate worlds. They may cross each other, but only straight on. The models come from Łódź, Warsaw, Kraków and Silesia, then from Prague, Lisbon and San Francisco. They are all in the [tram list](@baza/tramwaje).
