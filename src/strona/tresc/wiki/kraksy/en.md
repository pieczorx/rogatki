---
adres: train-crashes
tytul: Train crashes in Wykolejka: who pays and how to avoid it
nazwa: Train crashes
opis: What happens after a train crash, who gets the bill and how big it is, and the four cheap things that keep your locomotives on the rails.
grupa: kolej
kolejnosc: 8
obrazek: /obrazy/wiki/kraksy.webp
zmiana: 2026-12-28
---

Two trains cannot be in the same place at once. The game checks this regularly. The good news is that nobody dies, no train is lost for ever, and the whole thing lasts less than a minute. The bad news comes in an envelope.

## What happens after a crash?

1. The wreck lies on the track for {dzwig-od} to {dzwig-do} seconds, depending on how fast you were going.
2. Shortly before the end a crane arrives and tidies up.
3. Each train goes back, in one piece, to its owner’s nearest stop.
4. The passengers have gone home on foot. They are not coming back for this particular ride, and neither is their money.
5. Somebody gets the bill.

Meeting at walking pace is not a crash. It is bumping buffers, and it is free.

## How much does it cost?

A repair costs up to 12% of the value of the train: less when the collision was slow, at least {naprawa-najmniej} and at most {naprawa-najwiecej} for each train. A railbus for {cena:pociagi/sa109} is therefore {naprawa:sa109} at worst. With a mattress bumper it is half of that.

## Who pays?

The game looks for someone to blame in this order:

| What happened                                  | Who pays                            |
| ---------------------------------------------- | ----------------------------------- |
| Somebody ran a red signal                      | The one who ran it, for both trains |
| Somebody drove into a wreck lying on the track | The one who drove in                |
| Somebody hit the train in front                | The one behind                      |
| Somebody hit a standing train                  | The one who was moving              |
| Side-on at a junction                          | The one who drove into the side     |
| Head on, on someone’s own track                | The visitor                         |
| Nobody is clearly at fault                     | Everyone pays for their own         |

A train parked on somebody else’s track does not get to play the innocent: there, everyone pays for their own.

> Three crashes with other people’s trains in ten minutes and you are banned from foreign track for a quarter of an hour. It is not a punishment, it is a request from the neighbours.

## How not to crash

- **[Signals](@wiki/semafory)**, {semafor} each. They keep one train per section, and drivers always obey them.
- **[A passing loop](@wiki/mijanki)**, {mijanka-cala} at most, as soon as two trains share one track.
- **Braking earlier.** At 90 km/h you need about {hamowanie:90} tiles, at 140 km/h about {hamowanie:140}, and on wet autumn leaves {hamowanie:140/mokre-liscie}.
- **A mattress bumper** if you are the trusting type. It halves the bill and shortens the wait at [level crossings](@wiki/przejazdy).

After a crash your drivers get careful for four minutes and do no more than 60 km/h. It wears off.

## And when the train hits you?

If it is moving faster than a slow walk, you go to hospital. It takes {szpital-procent}% of the cash you carry, at least {szpital-najmniej} and at most {szpital-najwiecej}, and it is free if you have less than {szpital-najmniej}. You wake up outside your nearest building. Whatever was in your bag of goods is now all over the track, and there is no point going back for it.

On a platform, at a crossing of category A or B and on a viaduct you are safe. Everywhere else, look both ways. The train looks only straight ahead. More about unhappy meetings with traffic in [getting run over](@wiki/potracenia).
