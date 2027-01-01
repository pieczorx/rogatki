---
adres: bridges
tytul: Bridges in Wykolejka: which one to build, and what it holds
nazwa: Bridges
opis: From a few sticks for {cena:mosty/patyki} to a giant for trains. Which bridge carries people, cars or trains, how long it can be and why it slows you down.
grupa: kolej
kolejnosc: 10
obrazek: /obrazy/wiki/mosty.webp
zmiana: 2026-12-29
---

Every river in Wykolejka was put there on purpose, right between you and somewhere better. There are three ways across: swim at {plywanie} tiles per second, walk around, or build a bridge and feel important.

## How to build a bridge

1. Take the bridge tool (key **5**) and choose a bridge. It joins the toolbar with the goal that asks for one, or at level {na-pasku:most} at the latest.
2. Turn it with **R** so that it runs from bank to bank. Only straight across, no bends.
3. The game shows the price and whether the bridge is long enough. Click.
4. Run the track or the road over it. Rails cost the usual {tor-pole} a tile on top.

Order matters: first the bridge, then the track. The deep ocean is out of the question, and over a lake or a bay a bridge needs a far bank it can see. And if [boats](@wiki/statki) use the river, check that they fit underneath: a low bridge stops every taller mast.

## What does each bridge carry?

This is the only thing you must not get wrong. A footbridge will not hold a car, and a road bridge will not hold a train.

| Bridge                                 | For whom         | Level                     | Longest                    | From                    | Every further tile           |
| -------------------------------------- | ---------------- | ------------------------- | -------------------------- | ----------------------- | ---------------------------- |
| [Sticks](@baza/mosty/patyki)           | Nobody, it snaps | {poziom:mosty/patyki}     | {przeslo:mosty/patyki}     | {cena:mosty/patyki}     | {cena-pola:mosty/patyki}     |
| [Footbridge](@baza/mosty/kladka)       | People           | {poziom:mosty/kladka}     | {przeslo:mosty/kladka}     | {cena:mosty/kladka}     | {cena-pola:mosty/kladka}     |
| [Wooden bridge](@baza/mosty/drewniany) | Cars             | {poziom:mosty/drewniany}  | {przeslo:mosty/drewniany}  | {cena:mosty/drewniany}  | {cena-pola:mosty/drewniany}  |
| [Trestle](@baza/mosty/kozlowy)         | Trains           | {poziom:mosty/kozlowy}    | {przeslo:mosty/kozlowy}    | {cena:mosty/kozlowy}    | {cena-pola:mosty/kozlowy}    |
| [Stone arch](@baza/mosty/kamienny)     | Everything       | {poziom:mosty/kamienny}   | {przeslo:mosty/kamienny}   | {cena:mosty/kamienny}   | {cena-pola:mosty/kamienny}   |
| [Steel truss](@baza/mosty/kratownica)  | Trains           | {poziom:mosty/kratownica} | {przeslo:mosty/kratownica} | {cena:mosty/kratownica} | {cena-pola:mosty/kratownica} |
| [Concrete](@baza/mosty/zelbet)         | Everything       | {poziom:mosty/zelbet}     | {przeslo:mosty/zelbet}     | {cena:mosty/zelbet}     | {cena-pola:mosty/zelbet}     |

Further up come the bridges you know from postcards: {nazwa:mosty/glenfajnal} at level {poziom:mosty/glenfajnal}, where a train may go at full speed, {nazwa:mosty/golden} at level {poziom:mosty/golden}, {nazwa:mosty/akaszi} at level {poziom:mosty/akaszi}. They are all in the [bridge list](@baza/mosty).

## How do I get across a lake?

With a long bridge, because the river ones stop at nine tiles. The long ones reach up to {przeslo:mosty/grobla}, and each has its own character:

| Bridge                                | For whom   | Level                     | Longest                    | Every further tile           | Ships underneath        |
| ------------------------------------- | ---------- | ------------------------- | -------------------------- | ---------------------------- | ----------------------- |
| [Teak U Bain](@baza/mosty/ubein)      | People     | {poziom:mosty/ubein}      | {przeslo:mosty/ubein}      | {cena-pola:mosty/ubein}      | Small boats only        |
| [Pontoon Bridge](@baza/mosty/pontony) | Cars       | {poziom:mosty/pontony}    | {przeslo:mosty/pontony}    | {cena-pola:mosty/pontony}    | Small boats only        |
| [Causeway](@baza/mosty/grobla)        | Everything | {poziom:mosty/grobla}     | {przeslo:mosty/grobla}     | {cena-pola:mosty/grobla}     | Small, through culverts |
| [Fordon Bridge](@baza/mosty/fordon)   | Everything | {poziom:mosty/fordon}     | {przeslo:mosty/fordon}     | {cena-pola:mosty/fordon}     | Small yachts            |
| [Seven Miles](@baza/mosty/siedem)     | Cars       | {poziom:mosty/siedem}     | {przeslo:mosty/siedem}     | {cena-pola:mosty/siedem}     | Ferries, in the middle  |
| [Ryon Antiryon](@baza/mosty/rion)     | Cars       | {poziom:mosty/rion}       | {przeslo:mosty/rion}       | {cena-pola:mosty/rion}       | Big, between the towers |
| [Chanakkale](@baza/mosty/czanakkale)  | Everything | {poziom:mosty/czanakkale} | {przeslo:mosty/czanakkale} | {cena-pola:mosty/czanakkale} | Nearly all of them      |

A tall bridge needs a run-up, so the longer it is, the higher its middle. Over a short crossing even Chanakkale stays low.

## Why does the train slow down?

Because a cheap bridge creaks. On a wooden trestle a train does {most-tempo:kozlowy}% of its speed, on a steel truss {most-tempo:kratownica}%, on the great viaducts all of it. The limit applies until the last carriage is off, so a long train on a slow bridge takes its time.

For a railbus on a short line it does not matter. For an express that costs as much as the rest of your railway, it does: {most-tempo:kozlowy}% of {predkosc:pociagi/ed250} is an expensive way to look at a river.

> A bridge or a detour? Track along the bank is {tor-pole} a tile plus the land. A trestle over four tiles of water costs {most:kozlowy/4}. If the detour is longer than about fifteen tiles, build the bridge.

## The goal: {nagroda:most} for any bridge

One of the goals asks for a bridge and does not ask which. Sticks over a stream cost {cena:mosty/patyki} and it counts. The sticks will not hold anybody, but the paperwork is in order. A proper bridge gives more experience, though: 5 points plus 2 for every tile.

## Changing your mind

You get {odkup}% of the money back. First take off the track or the road that runs across, because a bridge will not come out from under a train. If you want to go under a hill and not over water, you need [tunnels](@wiki/tunele-i-trakcja), and for the road part have a look at [roads](@wiki/drogi).
