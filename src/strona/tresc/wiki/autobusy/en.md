---
adres: buses-and-trolleybuses
tytul: Buses and trolleybuses in Wykolejka: a line without track
nazwa: Buses and trolleybuses
opis: How to start a bus line without laying any track, which bus is good at what, how to hang wires for a trolleybus and what a depot is for.
grupa: kolej
kolejnosc: 10
obrazek: /obrazy/wiki/autobusy.webp
zmiana: 2026-12-30
---

The bus is the only vehicle in this game with everything already in place. The streets are standing there, the people are standing there, and so is the traffic. All that is missing is two stops and you.

## How to start a bus line

1. Take the bus tool (key **7**). It joins the toolbar soon after your first adventures with a train, or at level {na-pasku:autobus} at the latest.
2. Put up a stop by a street, close to houses. It costs {przystanek-cena:bus-1} and serves both sides of the road at once.
3. Put up another one that can be reached by road. Under {autobus-od} tiles people would rather walk.
4. Walk up to the stop and buy a bus. The cheapest is [{nazwa:autobusy/autosan-h9}](@baza/autobusy/autosan-h9) at {cena:autobusy/autosan-h9}, plus {dowoz:autosan-h9} for delivery.
5. Drive it yourself, or hire a [driver](@wiki/maszynisci) for {maszynista-cena}.

You never draw the route. The bus finds the shortest way along the lanes it is allowed to use. When it has to turn back, it uses a roundabout or goes round the block, and at a dead end it turns on the spot. It likes [roundabouts](@wiki/wezly) best, because nobody honks at it there.

## Why is my bus not moving?

The bus panel says so in one sentence. It is usually one of these:

- **Barriers.** A bus waits at a [level crossing](@wiki/przejazdy) like everybody else, even when the train is yours.
- **Lights and trams.** It has a red light or is letting a tram go first.
- **A parked car.** It drives round if there is room. If there is not, the passengers soon get off and carry the car onto the pavement.
- **Two buses at one stop.** [{nazwa:przystanki/bus-zatoka}](@baza/przystanki/bus-zatoka) helps: on the shelter side the bus pulls off the road and does not hold up the rest of the town.

On an avenue with a bus lane, the bus has a lane to itself and watches the traffic through the window.

## Which bus should I buy?

The shop has {autobusow-ile} buses and {trolejbusow-ile} trolleybuses. They do not run from worst to best. Each one earns somewhere else:

| Where it runs                    | Take                                                       | What it does                          |
| -------------------------------- | ---------------------------------------------------------- | ------------------------------------- |
| villages and cobbles             | [{nazwa:autobusy/pesero}](@baza/autobusy/pesero)           | faster than the others on a bad road  |
| the school run                   | [{nazwa:autobusy/gimbus}](@baza/autobusy/gimbus)           | earns most in the morning             |
| after dark                       | [{nazwa:autobusy/nocny-marek}](@baza/autobusy/nocny-marek) | tickets cost more at night            |
| near landmarks                   | [{nazwa:autobusy/routemaster}](@baza/autobusy/routemaster) | tourists pay extra for the upper deck |
| a crowded centre                 | [{nazwa:autobusy/ikarus-280}](@baza/autobusy/ikarus-280)   | more doors, so stops are shorter      |
| next to a station with no trains | [{nazwa:autobusy/za-pociag}](@baza/autobusy/za-pociag)     | picks up people from cancelled trains |
| above everybody                  | [{nazwa:autobusy/szczudlarz}](@baza/autobusy/szczudlarz)   | cars drive underneath                 |

There are also buses that somebody in Poland remembers from their own street: from Łódź, such as the [{nazwa:autobusy/ikarus-lodz}](@baza/autobusy/ikarus-lodz), from Warsaw, Kraków, Silesia, Gdańsk and the country coach stations. The rest are in the [bus list](@baza/autobusy). The card in the shop says exactly what each extra does.

## The trolleybus, a bus on a lead

A trolleybus is cheaper than a similar bus, but it only goes where two wires hang over the street. You may hang them from level {narzedzie:trolejbus}:

1. Take the bus tool and switch to **Wires**.
2. Pick a start and follow the street past the last stop. A tile costs {siec-pole}, and you get {odkup}% back when you take it down.
3. Wires join up by themselves at junctions. Remember the place where the trolleybus turns round, too.

The game puts up the posts, the arms and the cables between houses. The wires also fit under a [viaduct](@wiki/wiadukty) and through a tunnel.

Some models have a battery. [{nazwa:trolejbusy/trollino-12}](@baza/trolejbusy/trollino-12) goes {bateria:trollino-12} tiles without wires and then has to charge. The others stop where the wires stop and look up in reproach.

> Check the [trolleybus list](@baza/trolejbusy) before you buy. A battery costs less than wires over a whole roundabout.

## What is a depot for?

A vehicle bought at a stop has to be delivered, and that costs money. At your own depot there is nothing extra to pay, and the bus is waiting in the yard.

| Depot                                                                  | Level                                  | Price                                |
| ---------------------------------------------------------------------- | -------------------------------------- | ------------------------------------ |
| [Bus](@baza/sklepy/zajezdnia-autobusowa)                               | {poziom:sklepy/zajezdnia-autobusowa}   | {cena:sklepy/zajezdnia-autobusowa}   |
| [Trolleybus](@baza/sklepy/zajezdnia-trolejbusowa), sells buses as well | {poziom:sklepy/zajezdnia-trolejbusowa} | {cena:sklepy/zajezdnia-trolejbusowa} |

With one bus it is a whim. With ten it saves money, and it is a fine place to stand proudly with a mug of tea.

## Bus, tram or train?

- **Choose a bus** when you want to start cheaply and today. It carries fewer people and sits in traffic, but it does not ask for a single tile of track.
- **Choose a [tram](@wiki/tramwaje)** when the buses on one street start travelling in herds.
- **Choose a train** when it is far. A bus will reach the next town, but everyone on it will be friends by then.
