---
adres: goods-and-warehouses
tytul: Goods in Wykolejka: from the mine to a finished house
nazwa: Goods and warehouses
opis: How to get coal to a brickworks and bricks to a building site. Mines, warehouses, freight trains and lorries in one example, step by step.
grupa: handel
kolejnosc: 9
obrazek: /obrazy/wiki/surowce.webp
zmiana: 2026-12-31
---

Coal doesn't come out of thin air, although it often goes back into it. Somebody digs it up, somebody hauls it, and somebody else turns it into bricks and wonders why there are none left. One sentence explains all the rest: **whatever stands within {wezel} tiles of a stop swaps goods with it by itself.**

## From the mine to a house, step by step

You're building a [block of flats](@baza/domy/blok) and it wants {potrzeba:blok/cegly} bricks. You can build only with your own, and nobody will sell you any, so let's make some:

1. Build a coal mine on a [deposit](@wiki/budowanie). It costs {cena:sklepy/kopalnia} and starts piling coal in its yard at once.
2. Build a railway stop next to it, no more than {wezel} tiles away. The coal walks over to the loading bay on its own.
3. Put a second stop by a [brickworks](@baza/sklepy/cegielnia) and join the two with track.
4. Buy an engine, couple a goods wagon and hire a [driver](@wiki/maszynisci). The train knows by itself that the coal is for the brickworks.
5. Build a warehouse by the brickworks, say [{nazwa:sklepy/plac-skladowy}](@baza/sklepy/plac-skladowy) for {cena:sklepy/plac-skladowy}. The bricks will stack themselves there.
6. Pick the block in the catalogue. The bricks come from your warehouse and you pay only for the lorry: {dowoz-towaru:45/100} from a hundred tiles away.

That's all. The brickworks pays you for the coal anyway, so your bricks turn out better than free.

## How does a train know what to take?

It looks at who is waiting along the route and takes what somebody needs. Works that are short of something come first, then warehouses below their reserve, then towns that will buy the goods, and last of all warehouses with room to spare.

Goods can change on the way, too. A train leaves ore on a quay, a barge takes it across the bay and another train brings it to the steelworks. There is nothing to set up, as long as the quay stands by the track. The money for the whole journey arrives at the end.

If you have opinions of your own, you can set every stop on the route separately: what may be loaded, where nothing gets left behind, and where to wait for full wagons, for {pelny-sklad} minutes at most.

## What if I don't want something here?

Click your stop with a loading bay and find “Accepted goods”. Whatever you switch off, nobody will leave there: not a train, not a lorry, not even the mine over the fence. Vehicles carry it on, and goods changing trains go round that stop. A warehouse behind the bay won't get it that way either.

Whatever is already there leaves as usual. And if something stops because of it, the game tells you which stop is being picky.

## Which warehouse should I build?

Room is counted separately for each kind of goods:

| Warehouse                                                  | Price                       | Pieces of each kind            | What for              |
| ---------------------------------------------------------- | --------------------------- | ------------------------------ | --------------------- |
| [{nazwa:sklepy/plac-skladowy}](@baza/sklepy/plac-skladowy) | {cena:sklepy/plac-skladowy} | {magazyn-miesci:plac-skladowy} | wood, planks, bricks  |
| [{nazwa:sklepy/halda}](@baza/sklepy/halda)                 | {cena:sklepy/halda}         | {magazyn-miesci:halda}         | coal, ore, salt       |
| [{nazwa:sklepy/silos}](@baza/sklepy/silos)                 | {cena:sklepy/silos}         | {magazyn-miesci:silos}         | grain and the like    |
| [{nazwa:sklepy/hala-magazyn}](@baza/sklepy/hala-magazyn)   | {cena:sklepy/hala-magazyn}  | {magazyn-miesci:hala-magazyn}  | everything            |
| [{nazwa:sklepy/centrum-log}](@baza/sklepy/centrum-log)     | {cena:sklepy/centrum-log}   | {magazyn-miesci:centrum-log}   | everything, only more |

The Resources panel lets you decide how much to accept and how much to keep for building. Without a warehouse you keep {sklad} pieces of each kind on hand.

## What is the wholesaler for?

For works that don't have a mine of their own yet. Build a warehouse right next to a brickworks or a steelworks, and the Resources panel will let you order coal or ore to it. The wholesaler charges more than double what the goods are worth and comes from far away.

You can't build anything with that coal and nobody will buy it, the works can only use it up. The bricks that come out of it are entirely yours.

## Train, lorry or ship?

- **A train** earns the most and pays nothing for fuel. One wagon, for example [{nazwa:pociagi/towarowy-eaos}](@baza/pociagi/towarowy-eaos), takes {wozi-towaru:towarowy-eaos} pieces, and you can have several.
- **[A lorry](@baza/ciezarowki)** uses any street, so instead of track it needs two loading bays at {przystanek-cena:bus-rampa} each. It carries little and burns fuel on every tile. Good for a start and for the last stretch.
- **[A ship](@wiki/porty)** takes the most at once and is in no hurry at all.

## Why has my steelworks stopped?

Click it and it will tell you. There is no ore, nobody works there, the yard is full or there is no stop around. It also says who has what it needs nearest, and how many tiles away.

The yard holds {plac} pieces of each kind. A full yard stops the work, and quite right too, because where would it all go?

> Carry the first load yourself. Walk up to the mine, take some coal in your rucksack or your car boot and unload it in the warehouse by the brickworks. It's slow, but on the way you'll understand why people invented railways.
