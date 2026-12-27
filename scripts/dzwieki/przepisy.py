"""
Przepisy na wszystkie dźwięki gry.
n = ile wariantów, lufs = głośność najgłośniejszych 400 ms, dl = najdłuższa długość, petla = (od, najkrócej, najdłużej).
"""
from klocki import blacha, gwizd_parowy, kod, kolpak, nuta, para, przesun, rozsyp, seria, stuk_kol, szum, w

WSZYSTKIE = {}


def d(nazwa, warstwy, n=1, lufs=-20, dl=None, **reszta):
    WSZYSTKIE[nazwa] = {'warstwy': warstwy, 'n': n, 'lufs': lufs, **({'dl': dl} if dl else {}), **reszta}


# ---------------------------------------------------------------------------------------------- interfejs
d('ui-klik', [w('tick/key'), w('knock/wood', -7, pitch=5)], n=3, lufs=-29, dl=0.12)
# tekturowy bilet wysunięty z kasy i wsunięty z powrotem
d('ui-otworz', [w('slide/paper', 0, pitch=1), w('stapler/desk', -5, 0.17, pitch=3), w('paper/card', -8, 0.2)], lufs=-26, dl=0.5)
d('ui-zamknij', [w('slide/paper', 0, pitch=-3), w('paper/card', -3, 0.18, pitch=-2)], lufs=-27, dl=0.5)
d('ui-blad', [w('knock/wood', 0, pitch=-4), w('knock/wood', 0, 0.14, pitch=-7), w('buzzer/deny', -5, 0.02, pitch=-3)], lufs=-23, dl=0.6)
d('zakup', [w('coins/handful', -5, cut=[0, 0.4]), w('stapler/desk', -2, 0.3, pitch=-2), w('bell/desk', -4, 0.42, pitch=1), w('paper/card', -9, 0.4)],
  lufs=-21, dl=1.3)
d('brak-pieniedzy', [w('coin/drop', 0), w('sigh/person', -4, 0.4, cut=[0, 0.7], pitch=2)], lufs=-22, dl=1.2)
# stuk w poduszkę z tuszem, a potem porządne przybicie
d('pieczatka', [w('stamp/press', -8, pitch=3), w('stamp/press', 0, 0.24, pitch=-2), w('knock/table', -1, 0.24, pitch=-7), w('drop/sack', -7, 0.24, pitch=2),
                w('paper/card', -11, 0.4)], n=2, lufs=-19, dl=0.75)
# krótki tusz weselnej kapeli i radosne „tu-tut” parowozu
TUSZ = [('G3', 0, .1), ('C4', .12, .1), ('E4', .24, .1), ('G4', .36, .22), ('F4', .6, .1), ('D4', .72, .1), ('E4', .84, .7)]
d('awans', [blacha(t, at, dl) for t, at, dl in TUSZ] + [blacha('C3', .36, .2, -4), blacha('G3', .6, .2, -5), blacha('C3', .84, .8, -3), blacha('G3', .84, .7, -5)]
  + [nuta('note/glockenspiel', t, 0.84 + 0.07 * i, -9, 1.2) for i, t in enumerate(['C6', 'E6', 'G6', 'C7'])]
  + [w('snare/brush', -8, 0, events=seria(3, 0.12)), w('crash/bright', -14, 0.84), w('timpani/hit', -7, 0.84)]
  + gwizd_parowy(1.35, 0.12, -7) + gwizd_parowy(1.6, 0.4, -6), lufs=-18, dl=2.6)

# ---------------------------------------------------------------------------------------------- budowanie
d('tor', [w('dumbbell/place', 0, pitch=1), w('metal/drop', -9, 0.01, pitch=2, cut=[0, 0.4]), w('step/gravel', -4, 0.03, pitch=-3),
          w('hammer/nail', -2, 0.2, stale=[0, 1, 2, 3], cut=[0, 0.25], pitch=-2), w('anvil/strike', -14, 0.2, pitch=3, cut=[0, 0.3])], n=4, lufs=-20, dl=0.62)
d('stacja', [w('saw/wood', -3, 0, stale=0, cut=[0.2, 1.0]), w('knock/hollow', 0, 0.85, pitch=-2, events=seria(3, 0.2, loose=0.1)),
             w('hammer/nail', -2, 0.85, stale=1, cut=[0, 0.7]), w('bell/shop', -14, 1.4)], lufs=-19, dl=1.95)
d('zburz', [w('break/crate', 0, pitch=-3), w('land/wood', -4, 0.12, pitch=-4), w('metal/drop', -10, 0.22, pitch=-3),
            w('dice/throw', -9, 0.3, pitch=-6), szum(0.9, 'pink', -20, 0.1, lowpass=[3000, 500], decay=0.8)], n=2, lufs=-18, dl=1.2)
d('most', [w('brake_drum/hit', -3, stale=0, pitch=-5, cut=[0, 0.35], events=seria(4, 0.27, loose=0.06)),
           w('hammer/drop', 0, 0, cut=[0, 0.25], events=seria(4, 0.27, loose=0.06)), w('gate/metal', -8, 1.1, cut=[0, 0.6], pitch=-2)],
  n=2, lufs=-19, dl=1.7, sala='room')
d('tunel', [w('explosion/near', 0, pitch=-5, lowpass=2600), w('boom/heavy', -4, 0.01, pitch=-3), w('rumble/quake', -9, 0.1, lowpass=300),
            w('break/rock', -8, 0.35, pitch=-3, scatter=rozsyp(8, 1.3, 2, pitch=4, gain=10)), w('step/gravel', -13, 0.5, scatter=rozsyp(22, 1.3, 3, pitch=4, gain=12))],
  n=2, lufs=-16, dl=2.3, sala='hall')
# klucz dociąga linkę, a na koniec idzie prąd
d('trakcja', [w('ratchet/wrench', 0, stale=0, cut=[0, 0.9], pitch=(0, -2)), w('water/sizzle', -9, 0.75, highpass=2500, pitch=5, cut=[0, 0.25])],
  n=2, lufs=-21, dl=1.1)

# ---------------------------------------------------------------------------------------------- kroki
d('krok-trawa', [w('step/lawn', 0, stale=[0, 1, 2, 3, 4], cut=[0, 0.35]), w('step/leaves', -11, cut=[0, 0.3], pitch=-1),
                 w('land/grass', -5, cut=[0, 0.25], pitch=2)], n=5, lufs=-31, dl=0.32)
d('krok-zwir', [w('step/gravel', 0), w('step/twigs', -13, 0.01, cut=[0, 0.2], pitch=3), w('land/dirt', -8, pitch=3, cut=[0, 0.2])], n=5, lufs=-29, dl=0.28)
d('krok-deski', [w('step/floorboard', 0, pitch=1, cut=[0, 0.3]), w('knock/hollow', -10, pitch=-3, cut=[0, 0.2]), w('step/wood', -2)], n=5, lufs=-28, dl=0.28)

# ---------------------------------------------------------------------------------------------- stacja i drzwi
d('drzwi-otworz', para(0, 0.55, -3) + [w('window/open', 0, 0.12, stale=0, cut=[0.4, 1.0], pitch=-2),
                                       w('drawer/wood', -5, 0.15, stale=2, pitch=-7, lowpass=2500), w('door/shut', -6, 0.68, pitch=2, cut=[0, 0.25])],
  lufs=-23, dl=0.95)
d('drzwi-zamknij', [w('truck/reverse', -8, 0, stale=0, cut=[0.0, 0.5], highpass=900), w('window/open', -4, 0.45, stale=0, cut=[0.4, 1.0], pitch=-3),
                    w('car_door/slam', 0, 0.95, pitch=-2, cut=[0, 0.35])] + para(0.97, 0.45, -5), lufs=-22, dl=1.5)
# nasza melodia: skala z podwyższoną czwartą, jak w góralskiej kapeli, w rytmie mazurka
d('zapowiedz', [nuta('note/vibraphone', 'G4', 0, 0, 1.6), nuta('note/vibraphone', 'D5', 0.26, -1, 1.6), nuta('note/vibraphone', 'C#5', 0.42, -3, 1.3),
                nuta('note/vibraphone', 'A4', 0.68, -2, 1.5), nuta('note/vibraphone', 'B4', 0.94, 0, 2.0), nuta('note/vibraphone', 'G4', 0.94, -6, 2.0),
                nuta('note/tubular_bell', 'G4', 0.94, -16, 1.6)], lufs=-22, dl=2.7, sala='hall')
d('gwizdek', [w('whistle/referee', -1, 0, stale=[0, 1], cut=[0, 0.16]), w('whistle/referee', 0, 0.26, stale=[0, 1], stretch=1.7)], n=2, lufs=-21, dl=1.2)

# ---------------------------------------------------------------------------------------------- trąbienie
d('trabka-diesel', [w('train/horn', 0, stale=0, cut=[0, 1.6]), w('train/horn', -4, stale=1, cut=[0, 1.6], pitch=-3)], lufs=-18, dl=1.9)
# dwa tony, niski i wysoki, jak w zespole trakcyjnym
d('trabka-elektryk', [w('train/horn', 0, stale=1, pitch=2, cut=[0, 0.5], fade_out=0.08), w('car_horn/honk', -7, stale=1, pitch=-3, cut=[0, 0.45]),
                      w('train/horn', 0, 0.46, stale=0, pitch=6, cut=[0, 0.85], fade_out=0.12), w('car_horn/honk', -8, 0.46, stale=1, pitch=1, cut=[0, 0.5])],
  lufs=-19, dl=1.6)
d('gwizd-parowy', gwizd_parowy(0, 0.22) + gwizd_parowy(0.42, 1.1) + para(1.4, 0.7, -14), lufs=-18, dl=2.3, sala='hall')
d('dzwonek-tramwaju', [w('brake_drum/hit', 0, stale=0, pitch=(4, 3), events=seria(2, 0.18)), w('bell/desk', -5, stale=0, pitch=(-5, -6), events=seria(2, 0.18))],
  n=2, lufs=-20, dl=1.3)
# trąbka z ciężarówki przykręcona do pociągu: krótko, krótko i do oporu
d('trabka-tir', [w('car_horn/honk', gl, at, stale=0, cut=[0, min(dl, .48)], pitch=wys, stretch=1 if dl < 1 else 1.9)
                 for at, dl in [(0, .16), (.24, .16), (.48, 1.1)] for gl, wys in [(0, -4), (-2, -8)]]
  + [w('train/horn', -8, at, stale=0, cut=[0, dl], pitch=3, fade_out=0.05) for at, dl in [(0, .16), (.24, .16), (.48, .85)]] + para(1.3, 0.35, -14),
  lufs=-17, dl=1.8)
d('dzwonek-drezyny', [w('bell/bike', 0)], n=2, lufs=-22, dl=1.2)

# ---------------------------------------------------------------------------------------------- jazda: pętle
# Dźwignia drezyny skrzypi w tę i z powrotem, pod spodem turla się koło
d('drezyna', [w('swing/creak', -2, 0, stale=0, cut=[0, 1.1], pitch=2, fade_out=0.2, events=seria(8, 1.2)),
              w('door/creak', -12, 0.6, stale=1, cut=[0, 0.4], pitch=6, fade_out=0.15, events=seria(8, 1.2)),
              w('lock/latch', -9, 0.05, pitch=-4, events=seria(8, 1.2)), w('knock/hollow', -8, 0.62, pitch=-6, events=seria(8, 1.2)),
              w('skateboard/roll', -7, stale=0, cut=[1.4, 4.4], pitch=-4, lowpass=1800, fade_in=0.4, fade_out=0.4, events=seria(4, 2.6))],
  lufs=-28, petla=(1.2, 2.2, 5.0), rowno=False)
d('diesel', [w('motorboat/run', 0, stale=0, cut=[1, 5], pitch=-7), w('tractor/idle', -3, stale=0, cut=[3.6, 8.2], pitch=-3)], lufs=-26,
  petla=(0.2, 2.6, 4.2))
d('elektryk', [w('fridge/hum', 0, dur=9, pitch=9, highpass=180), kod('buczenie', 0, -6, dl=9, hz=110, gwizd=520)], lufs=-29, petla=(0.8, 3.0, 5.0))
d('para', [w('steam_engine/chuff', 0, stale=0, cut=[0.2, 5.6]), szum(7, 'brown', -17, lowpass=250)], lufs=-25, petla=(0.1, 3.2, 4.7), rytm=0.9)
d('tramwaj', [w('subway/arrive', 0, stale=1, cut=[0.2, 3.6], fade_in=0.4, fade_out=0.4, events=seria(4, 3.0)), kod('buczenie', 0, -12, dl=10, hz=75, gwizd=410)],
  lufs=-28, petla=(1.0, 3.0, 5.5))
d('tory', [w('subway/arrive', 0, stale=0, cut=[0.2, 3.6], fade_in=0.4, fade_out=0.4, events=seria(4, 3.0))]
  + [x for i in range(9) for x in stuk_kol(1.15 * i, -3 if i % 2 else -5)], lufs=-27, petla=(0.4, 1.6, 5.0), rowno=False)
# pisk klocków: metal po metalu, wysoko i nierówno
d('hamowanie', [w('subway/arrive', 0, stale=0, cut=[4.5, 7.5], fade_in=0.3, fade_out=0.3, events=seria(3, 2.6))], lufs=-28, petla=(0.4, 1.6, 3.6))
d('hamulec', [w('subway/arrive', 0, stale=0, cut=[4.6, 6.6], highpass=700, fade_in=0.2, fade_out=0.3), w('tyres/screech', -13, 0.3, cut=[0, 0.9], pitch=5, highpass=1500),
              w('dumbbell/place', -5, 1.75, pitch=-5)] + para(1.75, 0.8, -5), lufs=-21, dl=2.6)

# ---------------------------------------------------------------------------------------------- przejazd
d('przejazd', [w('bell/desk', 0, stale=0, pitch=-9, cut=[0, 0.9], events=seria(32, 0.3)), w('brake_drum/hit', -7, stale=0, pitch=3, cut=[0, 0.4], events=seria(32, 0.3))],
  lufs=-26, petla=(0.7, 2.0, 5.2), rowno=False)
# drewniana żerdź pęka, drzazgi lecą, a resztka jeszcze się buja
d('szlaban-trzask', [w('twigs/snap', 0, pitch=-5), w('twigs/snap', -4, 0.07, pitch=-9), w('land/wood', -7, 0.35, pitch=2), w('jump/spring', -17, 0.16, pitch=-7)],
  n=2, lufs=-18, dl=1.2)
# krótko i długo, nerwowo dwa razy, i jedno obrażone „tuuut”
d('klakson', [w('car_horn/honk', (0, 0, -40), 0, stale=(0, 1, 0), cut=[0, 0.14], pitch=(0, 2, 0)),
              w('car_horn/honk', 0, (0.24, 0.2, 0), stale=(0, 1, 0), pitch=(0, 2, -4), cut=[0, 0.48], stretch=(1.4, 0.5, 1.8))], n=3, lufs=-21, dl=1.1)
d('poslizg', [w('tyres/screech', 0, cut=[0, 1.1]), szum(1.0, 'pink', -20, highpass=600, lowpass=3000, decay=0.9)], n=2, lufs=-21, dl=1.25)
d('bum', [w('car_door/slam', 0, pitch=-6), w('impact/car', -2, 0.01), w('jump/spring', -3, 0.12, pitch=-3), w('jump/spring', -8, 0.42, pitch=2),
          w('can/drop', -9, 0.4, pitch=-4), w('car_horn/honk', -15, 0.3, cut=[0, 0.2], pitch=5)] + kolpak(0.72, -3), n=3, lufs=-16, dl=2.7)
# mówi pod nosem, sapie i na koniec wzdycha
d('mamrot', [kod('mamrot', 0, 0, sylaby=6, ton=105, tempo=0.15, rozmiar=0.98), w('snore/person', -14, 0, cut=[0.3, 1.2], pitch=2),
             w('sigh/person', -8, 1.05, cut=[0, 0.6], pitch=-2)], n=4, lufs=-22, dl=1.8)
d('krowa', [w('cow/moo', 0, stale=[0, 1, 2])], n=3, lufs=-22, dl=2.6)

# ---------------------------------------------------------------------------------------------- pieniądze
d('kasa', [w('cash_register/open', 0, stale=0, cut=[0.55, 1.35]), w('coins/floor', -5, 0.22, pitch=1), w('coin/cup', -6, 0.4, pitch=1)], n=4, lufs=-22, dl=1.15)

# ---------------------------------------------------------------------------------------------- tło: długie pętle
TLO = dict(lufs=-32, petla=(1.5, 17, 20.5), szew=1.5, rowno=False)
d('las', [w('forest/morning', 0, dur=27), w('wind/trees', -9, dur=27, lowpass=4000), w('chirp/robin', -13, 3, stale=1, pitch=1, events=seria(3, 7.7, loose=0.4))], **TLO)
d('woda', [w('waves/sand', 0, dur=27), w('stream/trickle', -10, dur=27, pitch=-2), w('water/plop', -13, 4, events=seria(5, 4.4, loose=0.5)),
           w('duck/quack', -24, 12, stale=0, lowpass=3000)], **TLO)
d('miasto', [w('city/distant', 0, dur=27, lowpass=5000), w('cafe/busy', -14, dur=27, lowpass=2600), w('bell/bike', -22, 6, stale=0, lowpass=5000),
             w('dog/bark', -22, 13.5, lowpass=2200, events=seria(2, 0.45)), w('step/concrete', -20, 16, events=seria(7, 0.52, loose=0.1), lowpass=4500),
             w('pass/car', -13, 18, lowpass=1500)], **TLO)
d('wiatr', [w('wind/open', 0, dur=27, lowpass=4500), w('wind/mountain', -7, dur=27, lowpass=2500), w('wind/trees', -10, dur=27, pitch=-2)], **TLO)
d('noc', [w('night/crickets', 0, dur=27, lowpass=8000), w('owl/hoot', -15, 7, stale=0, lowpass=2500), w('frog/croak', -21, 13, lowpass=2500, events=seria(3, 0.8, loose=0.3)),
          w('wind/trees', -14, dur=27, lowpass=1800)], **TLO)
