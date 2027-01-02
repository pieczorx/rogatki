---
adres: goods-and-warehouses
tytul: Goods in Wykolejka: from the mine to a finished house
nazwa: Goods and warehouses
opis: How to get coal to a brickworks and bricks to a building site. Mines, warehouses, freight trains and lorries in one example, step by step.
grupa: handel
kolejnosc: 9
obrazek: /obrazy/wiki/surowce.webp
zmiana: 2027-01-02
---

Coal doesn't come out of thin air, although it often goes back into it. Somebody digs it up, somebody hauls it, and somebody else turns it into bricks and wonders why there are none left. One sentence explains all the rest: **trains do the long trips, [porters and conveyors](@wiki/transport) do the short ones.**

## From the mine to a house, step by step

You're building a [block of flats](@baza/domy/blok) and it wants {potrzeba:blok/cegly} bricks. You can build only with your own, and nobody will sell you any, so let's make some:

1. Build a coal mine on a [deposit](@wiki/budowanie). It costs {cena:sklepy/kopalnia} and starts piling coal in its yard at once.
2. Build a railway stop nearby. In the mine's panel, hire porters to carry the coal to the loading bay. They walk up to {tragarz-pol} tiles.
3. Put a second stop by a [brickworks](@baza/sklepy/cegielnia) and join the two with track. Hire porters here too: from the loading bay to the brickworks.
4. Buy an engine, couple a goods wagon and hire a [driver](@wiki/maszynisci). The train knows by itself that the coal is for the brickworks.
5. Build a warehouse by the brickworks, say [{nazwa:sklepy/plac-skladowy}](@baza/sklepy/plac-skladowy) for {cena:sklepy/plac-skladowy}, and send porters there with the bricks.
6. Pick the block in the catalogue. The bricks come from your warehouse and you pay only for the lorry: {dowoz-towaru:45/100} from a hundred tiles away.

That's all. “Connect what's needed” in the panel can even hire the porters for you. And you get paid for the coal you bring, as long as somebody carries it from the loading bay to the brickworks.

## How does a train know what to take?

It looks at who is waiting along the route and takes what somebody needs. Works that are short of something come first, then warehouses below their reserve, then towns that will buy the goods, and last of all warehouses with room to spare.

Goods can change on the way, too. A train leaves ore on a quay, a barge takes it across the bay and another train brings it to the steelworks. All it takes is porters or a conveyor between the quay and the track.

If you have opinions of your own, you can set every stop on the route separately: what may be loaded, where nothing gets left behind, and where to wait for full wagons, for {pelny-sklad} minutes at most.

## Mixed wagon or one kind only?

A **mixed** wagon has compartments, one kind of goods in each. [{nazwa:pociagi/towarowy-res}](@baza/pociagi/towarowy-res) has {przegrody:towarowy-res}, so it takes some from every mine it passes.

A wagon **for one kind** takes nothing else, but it loads {szybciej} times faster and holds more: [{nazwa:pociagi/towarowy-halda}](@baza/pociagi/towarowy-halda) carries {wozi-towaru:towarowy-halda} pieces of coal, the biggest mixed wagon {wozi-towaru:towarowy-pietrowy} of anything. A train can have both, and the special ones fill up first.

## What if I don't want something here?

Click your stop with a loading bay and find “What may arrive here”. Whatever you switch off, no vehicle will leave there.

This is about arrivals only: a mine by the bay keeps filling it and trains keep taking it away. Don't want to ship something out? Just don't carry it to the bay.

## Which warehouse should I build?

Room is counted separately for each kind of goods:

| Warehouse                                                  | Price                       | Pieces of each kind            | What for              |
| ---------------------------------------------------------- | --------------------------- | ------------------------------ | --------------------- |
| [{nazwa:sklepy/plac-skladowy}](@baza/sklepy/plac-skladowy) | {cena:sklepy/plac-skladowy} | {magazyn-miesci:plac-skladowy} | wood, planks, bricks  |
| [{nazwa:sklepy/halda}](@baza/sklepy/halda)                 | {cena:sklepy/halda}         | {magazyn-miesci:halda}         | coal, ore, salt       |
| [{nazwa:sklepy/silos}](@baza/sklepy/silos)                 | {cena:sklepy/silos}         | {magazyn-miesci:silos}         | grain and the like    |
| [{nazwa:sklepy/zbiorniki-paliw}](@baza/sklepy/zbiorniki-paliw) | {cena:sklepy/zbiorniki-paliw} | {magazyn-miesci:zbiorniki-paliw} | oil and fuel |
| [{nazwa:sklepy/hala-magazyn}](@baza/sklepy/hala-magazyn)   | {cena:sklepy/hala-magazyn}  | {magazyn-miesci:hala-magazyn}  | everything            |
| [{nazwa:sklepy/centrum-log}](@baza/sklepy/centrum-log)     | {cena:sklepy/centrum-log}   | {magazyn-miesci:centrum-log}   | everything, only more |

The Resources panel lets you decide how much to accept and how much to keep for building. Without a warehouse you keep {sklad} pieces of each kind on hand.

## What is the wholesaler for?

For works that don't have a mine of their own yet. Build a warehouse nearby, run porters or a conveyor between them, and order coal or ore in the Resources panel. The wholesaler charges more than double what the goods are worth and comes from far away. It never carries oil or fuel: for those you [put to sea](@wiki/paliwo).

You can't build anything with that coal and nobody will buy it, the works can only use it up. The bricks that come out of it are entirely yours.

## Train, lorry or ship?

- **A train** earns the most and pays nothing for fuel. One wagon, for example [{nazwa:pociagi/towarowy-eaos}](@baza/pociagi/towarowy-eaos), takes {wozi-towaru:towarowy-eaos} pieces, and you can have several.
- **[A lorry](@baza/ciezarowki)** uses any street, so instead of track it needs two loading bays at {przystanek-cena:bus-rampa} each. It carries little and burns fuel on every tile. Good for a start and for the last stretch.
- **[A ship](@wiki/porty)** takes the most at once and is in no hurry at all.

## Why has my steelworks stopped?

Click it and it will tell you. There is no ore, nobody works there, the yard is full or nobody carries anything away. It also says who has what it needs nearest, and how many tiles away.

The yard holds {plac} pieces of each kind. A full yard stops the work, and quite right too, because where would it all go?

> Carry the first load yourself. Walk up to the mine, take some coal in your rucksack or your car boot and unload it in the warehouse by the brickworks. It's slow, but on the way you'll understand why people invented railways.
