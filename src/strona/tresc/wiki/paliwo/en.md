---
adres: fuel-and-refinery
tytul: Fuel in Wykolejka: oil, a refinery and your own station
nazwa: Fuel and refinery
opis: Where to get fuel for your own filling station, how much a tank holds, who fills up there and what they pay. From an oil field at sea to a full tank.
grupa: handel
kolejnosc: 10
obrazek: /obrazy/wiki/paliwo.webp
zmiana: 2027-01-02
---

A filling station is a hole in the ground, a dial and a queue. Somebody has to fill the hole, because fuel doesn't grow under the pump. A refinery makes it from oil, and the oil lies under the sea, waiting for somebody to turn up in a boat.

## Where does fuel come from?

1. Find an oil field. It's out on the open sea, and a dark patch and a buoy give it away.
2. Put [the Rock-a-Bye oil rig](@baza/sklepy/platforma) on it. It costs {cena:sklepy/platforma} plus materials and brings up {robi:platforma} units of oil a minute. It comes with a jetty of its own, explained in [building at sea](@wiki/morze).
3. On dry land, build [the Sparroil refinery](@baza/sklepy/rafineria) for {cena:sklepy/rafineria} plus materials. It turns one unit of [oil](@baza/towary/ropa) into one unit of [fuel](@baza/towary/paliwo), up to {robi:rafineria} a minute. So one rig is exactly enough for one refinery.
4. Put a pier next to the refinery and run a cargo ship with a [captain](@wiki/promy) between the two.
5. Hire [porters or lay a conveyor](@wiki/transport) from the pier to the refinery. The rest rolls along by itself, in drums.

The whole chain sits together in the buildings catalogue, in the “Sea” tab. A refinery needs people to work there, so keep it close to a town. Nobody else will buy oil from you, but any town will take your spare fuel.

## How do I get fuel to a station?

The same way coal gets to a steelworks. A train, a lorry or a ship takes it to the nearest loading bay, and porters or a conveyor take it from there. If the refinery is right next door, porters carry the fuel straight to the pump. You can't order any: [the wholesaler](@wiki/surowce) carries neither oil nor fuel, and only your own vehicles, porters and conveyors will take it out of your warehouse.

Stations are served before towns. When the refinery makes more than you sell, store the rest in [the Bottomless tanks](@baza/sklepy/zbiorniki-paliw). They hold {magazyn-miesci:zbiorniki-paliw} units of fuel and as much oil again.

## How much does a tank hold?

| Stand                                                            | Price                          | Level                            | Tank                         |
| ---------------------------------------------------------------- | ------------------------------ | -------------------------------- | ---------------------------- |
| [{nazwa:sklepy/dystrybutor-prl}](@baza/sklepy/dystrybutor-prl)   | {cena:sklepy/dystrybutor-prl}  | {poziom:sklepy/dystrybutor-prl}  | {zbiornik:dystrybutor-prl}   |
| [{nazwa:sklepy/stacjapaliw}](@baza/sklepy/stacjapaliw)           | {cena:sklepy/stacjapaliw}      | {poziom:sklepy/stacjapaliw}      | {zbiornik:stacjapaliw}       |
| [{nazwa:sklepy/dystrybutor}](@baza/sklepy/dystrybutor)           | {cena:sklepy/dystrybutor}      | {poziom:sklepy/dystrybutor}      | {zbiornik:dystrybutor}       |
| [{nazwa:sklepy/szybki-slupek}](@baza/sklepy/szybki-slupek)       | {cena:sklepy/szybki-slupek}    | {poziom:sklepy/szybki-slupek}    | {zbiornik:szybki-slupek}     |
| [{nazwa:sklepy/stacja-plywajaca}](@baza/sklepy/stacja-plywajaca) | {cena:sklepy/stacja-plywajaca} | {poziom:sklepy/stacja-plywajaca} | {zbiornik:stacja-plywajaca}  |

A new station opens with only {zbiornik-start} units. The little 126 takes {sztuk-w-baku:maluch} to fill and a big lorry takes {sztuk-w-baku:tirowicz}, so the second lorry finds nothing but the bucket for washing windscreens.

Stands of yours that are no more than {zbiornik-razem} tiles apart share one tank. Deliver to any of them and you can fill up at all of them. Five pumps in a row make one big station.

## Who fills up, and what do they pay?

- **The locals.** They turn up by themselves, take {klient-od} to {klient-do} units each and pay you the full price. A unit costs {paliwo-sztuka} before commission.
- **Other players.** At your station they pay you everything too, commission included.
- **You.** At your own station you fill up for free, because that fuel has been paid for once already.

In a village of a hundred people about {tankujacych:100} cars fill up every ten minutes, and in a town of a thousand about {tankujacych:1000}. All the stations in one town share the same drivers. Out in the fields only those who happen to be passing will stop.

While you're away the locals keep coming, just less often. They always leave the last {zbiornik-rezerwa} units for players.

> Go easy on the commission. At {prowizja-najwiecej}% roughly every other driver decides they can make it to the competition on fumes.

## The tank is empty. Now what?

A “No fuel” sign goes up over the station. At a player's station nothing comes out until somebody brings fuel. A council pump is kinder: even when it's dry it tops you up to {gmina-doleje}% of a tank, so you can reach the next one. For other ways out of an empty tank, see [fuel and charging](@wiki/tankowanie).

None of this applies to chargers or hydrogen, which need no deliveries. Trains, buses and ships at a quay carry on as before too.

> Have you had a station for ages? Every stand that was there before the change got a full tank. That's enough time to build a refinery, unless you're planning to finish it by Christmas.
