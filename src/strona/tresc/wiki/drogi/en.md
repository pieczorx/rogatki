---
adres: roads
tytul: Roads in Rogatki: surfaces, prices and speed limits
nazwa: Roads
opis: Road surfaces from mud to motorway, and pavements for people. What a tile costs, how fast you may go and how to upgrade a road without tearing it up.
grupa: auta
kolejnosc: 10
obrazek: /obrazy/wiki/drogi.webp
zmiana: 2026-12-30
---

Start with gravel: it's cheaper than cobbles and quicker too. A road only does two jobs anyway. It lets a car go faster than somebody walking next to it, and it tells the police how fast is too fast. The surface you choose decides both.

## Which surface should I pick?

Prices are per tile. The limit is what the sign says outside towns. Past the white board with a place name it's 50 km/h at most, even if somebody ran a motorway through the middle of the village.

| Surface                                              | Per tile                      | Level                      | Limit                     |
| ---------------------------------------------------- | ----------------------------- | -------------------------- | ------------------------- |
| [{nazwa:drogi/polna}](@baza/drogi/polna)             | {cena-pola:drogi/polna}       | {poziom:drogi/polna}       | {limit:drogi/polna}       |
| [{nazwa:drogi/szutrowa}](@baza/drogi/szutrowa)       | {cena-pola:drogi/szutrowa}    | {poziom:drogi/szutrowa}    | {limit:drogi/szutrowa}    |
| [{nazwa:drogi/kamienna}](@baza/drogi/kamienna)       | {cena-pola:drogi/kamienna}    | {poziom:drogi/kamienna}    | {limit:drogi/kamienna}    |
| [{nazwa:drogi/plyty}](@baza/drogi/plyty)             | {cena-pola:drogi/plyty}       | {poziom:drogi/plyty}       | {limit:drogi/plyty}       |
| [{nazwa:drogi/asfalt}](@baza/drogi/asfalt)           | {cena-pola:drogi/asfalt}      | {poziom:drogi/asfalt}      | {limit:drogi/asfalt}      |
| [{nazwa:drogi/ekspresowka}](@baza/drogi/ekspresowka) | {cena-pola:drogi/ekspresowka} | {poziom:drogi/ekspresowka} | {limit:drogi/ekspresowka} |
| [{nazwa:drogi/autostrada}](@baza/drogi/autostrada)   | {cena-pola:drogi/autostrada}  | {poziom:drogi/autostrada}  | {limit:drogi/autostrada}  |

There's also the [log road](@baza/drogi/bale) ({cena-pola:drogi/bale}, {limit:drogi/bale}, free massage), and two town surfaces from level {poziom:drogi/trylinka}: [hex paving](@baza/drogi/trylinka) for {cena-pola:drogi/trylinka} and [grant-funded paving](@baza/drogi/kostka) for {cena-pola:drogi/kostka}, both {limit:drogi/kostka}.

After gravel, concrete slabs are the sensible step, and they go "tu-dum, tu-dum" for no extra charge. When one lane each way isn't enough any more, see [roundabouts and wide roads](@wiki/wezly).

## Does a better road make my car faster?

Yes, and by a lot. A car reaches its full speed only on a motorway. On tarmac it gets most of it, while on a dirt road a fast car loses half of what the brochure promised. A cheap [Baby Fiat lookalike](@baza/auta/maluch) manages {jedzie:maluch/polna} km/h on dirt, {jedzie:maluch/asfalt} on tarmac and {jedzie:maluch/autostrada} on a motorway. Off the road it crawls at about {jedzie:maluch/pole} km/h, so ploughing across a field is a shortcut only on the map. Rain and ice slow everything down, as the page about [weather](@wiki/pogoda) explains.

That's also why an expensive sports car in a village without tarmac is mostly a very loud ornament.

## How to build or upgrade a road

1. Pick the road tool (key 4) and choose a surface.
2. Click the start, then the end. A road needs at least two tiles and goes diagonally by itself when that is shorter.
3. Check the bill. Land you don't own is added to it.
4. Click to confirm.

Drawing over an existing road upgrades it. You pay the difference between the two surfaces, but at least a quarter of the new one's price. A worse surface never replaces a better one, so nobody can turn your motorway into a mud bath out of spite.

**Z** undoes a mistake until you put the tool away. Roads that belong to the council may be upgraded by anyone. It's the noblest way of spending money in the game: you pay, everybody drives, nobody says thank you.

## Can a road go diagonally?

Every one can: a dirt track, an expressway, an avenue with trams. Pavements and cycle paths can too. With a road in your hand, **R** switches between three ways: diagonal if shorter, always diagonal and no diagonals. A diagonal costs no extra, since you pay by the tile and it needs fewer of them.

It is broad in the shoulders, though, and cuts the corners of the tiles beside it. So it needs free space on both sides, and it joins other roads straight on or at a right angle. The only bus stops it takes are the ones that fit right on the pavement.

[Avenues and other wide roads](@wiki/wezly) come with three more rules. They need a few straight tiles before and after a bend, and the game tells you how many. Side streets and stops only fit where they run straight. And they change width along a whole diagonal at once, because halfway through nobody would know which lane they were in.

## Crossings, bridges and houses

A road crosses a railway straight or at an angle, as long as it does not bend on the rails. Only a wide road on a diagonal insists on straight track. A category D [level crossing](@wiki/przejazdy) appears there: a cross on a post and a lot of trust. Over water you need a [bridge](@wiki/mosty) first, one that can carry cars.

Through a [mountain](@wiki/gory) the road takes a tunnel, which makes itself from level {narzedzie:tunel} and costs {tunel-droga} a tile. Houses don't step aside for a road. Tarmac and the two town pavings get pavements, street lamps and zebra crossings by themselves when they run through a town.

## Can I pull over?

Yes, even in the woods. Trees keep their distance from the road, so there is always a verge you can pull onto and get back from. In town the pavement plays that part, to the despair of everyone walking on it.

## What about people on foot?

They get pavements, from the same tool. You walk faster on them than on grass, fastest of all on a [promenade](@baza/drogi/deptak) ({cena-pola:drogi/deptak} a tile), while bikes and scooters like the [cycle path](@baza/drogi/rowerowa) best ({cena-pola:drogi/rowerowa}). The cheapest is a [gravel path](@baza/drogi/zwirek) for {cena-pola:drogi/zwirek}. Several pavements side by side grow into a square, and a pavement laid across a street paints a zebra crossing on it. Crossroads have zebras anyway, and nobody dies on those.

## Can I remove a road?

Only one on your own land or your own bridge. {odkup}% of the price comes back. A council road can't be torn up at all, however much the traffic annoys you.

> Before you upgrade everything, upgrade the way from your house to the nearest fuel. That's the road you'll drive most, usually with the needle on empty.

Now all you need is something to drive on it: see [cars](@wiki/auta). How much you can get away with above the limit is in [police](@wiki/policja).
