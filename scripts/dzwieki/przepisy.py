"""
Przepisy na wszystkie dźwięki gry.
n = ile wariantów, lufs = głośność najgłośniejszych 400 ms, dl = najdłuższa długość, petla = (od, najkrócej, najdłużej).
okno = co ile sekund wyrównywać głośność pętli (0.9): silnik na krótkim oknie nie pulsuje w rytmie sklejek.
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
d('tor', [w('metal/drop', 0, pitch=(-4, -5, -3, -6), cut=[0, 0.6]), w('step/gravel', -5, 0.03, pitch=-3),
          w('hammer/drop', -2, (0.25, 0.23, 0.27, 0.24), cut=[0, 0.3], pitch=(2, 1, 3, 0))], n=4, lufs=-20, dl=0.62)
d('stacja', [w('saw/wood', -3, 0, stale=0, cut=[0.2, 1.0]), w('knock/hollow', 0, 0.85, pitch=-2, events=seria(3, 0.2, loose=0.1)),
             w('hammer/nail', -2, 0.85, stale=1, cut=[0, 0.7]), w('bell/shop', -14, 1.4)], lufs=-19, dl=1.95)
d('zburz', [w('break/crate', 0, pitch=-3), w('land/wood', -4, 0.12, pitch=-4), w('metal/drop', -10, 0.22, pitch=-3),
            w('dice/throw', -9, 0.3, pitch=-6), szum(0.9, 'pink', -20, 0.1, lowpass=[3000, 500], decay=0.8)], n=2, lufs=-18, dl=1.2)
d('most', [w('anvil/strike', 0, stale=1, cut=[0, 0.45], pitch=(0, -1), events=seria(4, 0.32, loose=0.05)),
           w('hammer/drop', -5, cut=[0, 0.2], events=seria(4, 0.32, loose=0.05))], n=2, lufs=-19, dl=1.7, sala='room')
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
# drewniana żerdź pęka na dwa razy, a kawałek spada na drogę
d('szlaban-trzask', [w('twigs/snap', 0, stale=0, pitch=(-4, -5)), w('twigs/snap', -4, 0.07, stale=[1, 3], pitch=-9),
                     w('land/wood', -7, 0.35, stale=0, pitch=2)], n=2, lufs=-18, dl=1.2)
# krótko i długo, nerwowo dwa razy, i jedno obrażone „tuuut”
d('klakson', [w('car_horn/honk', (0, 0, -40), 0, stale=(0, 1, 0), cut=[0, 0.14], pitch=(0, 2, 0)),
              w('car_horn/honk', 0, (0.24, 0.2, 0), stale=(0, 1, 0), pitch=(0, 2, -4), cut=[0, 0.48], stretch=(1.4, 0.5, 1.8))], n=3, lufs=-21, dl=1.1)
d('poslizg', [w('tyres/screech', 0, cut=[0, 1.1]), szum(1.0, 'pink', -20, highpass=600, lowpass=3000, decay=0.9)], n=2, lufs=-21, dl=1.25)
d('bum', [w('car_door/slam', 0, pitch=-6), w('impact/car', -2, 0.01), w('jump/spring', -3, 0.12, pitch=-3), w('jump/spring', -8, 0.42, pitch=2),
          w('can/drop', -9, 0.4, pitch=-4), w('car_horn/honk', -15, 0.3, cut=[0, 0.2], pitch=5)] + kolpak(0.72, -3), n=3, lufs=-16, dl=2.7)
# mówi pod nosem, sapie i na koniec wzdycha
d('mamrot', [kod('mamrot', 0, 0, wersje=[7, 8, 1, 9], sylaby=6, ton=105, tempo=0.15, rozmiar=0.98), w('snore/person', -14, 0, stale=0, cut=[0.3, 1.2], pitch=2),
             w('sigh/person', -8, 1.05, stale=[1, 0, 1, 1], cut=[0, 0.6], pitch=-2)], n=4, lufs=-22, dl=1.8)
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

# ---------------------------------------------------------------------------------------------- pogoda i pory roku
d('deszcz', [w('rain/leaves', 0, dur=13), w('rain/street', -4, dur=27, lowpass=7000), w('rain/umbrella', -16, dur=27, lowpass=3000),
             w('drip/drop', -20, 4, events=seria(6, 3.3, loose=0.6))], lufs=-31, petla=(1.0, 8, 10.5), szew=1.2, rowno=False)
d('grzmot', [w('thunder/crack', 0, stale=(0, 1, 0), pitch=(0, -2, -5)), w('thunder/roll', (-6, -4, -2), 0.3, stale=(0, 1, 1), pitch=(0, -2, -3)),
             w('rumble/quake', -14, 0.4, lowpass=220)], n=3, lufs=-17, dl=5.5)
d('grzmot-daleko', [w('thunder/distant', 0, stale=[0, 1], pitch=(0, -3)), w('thunder/roll', -12, 0.8, lowpass=500)], n=2, lufs=-24, dl=6)
d('zamiec', [w('wind/mountain', 0, dur=27, pitch=2), w('wind/window', -5, dur=27, pitch=3, lowpass=5000), w('wind/open', -6, dur=27)],
  lufs=-30, petla=(1.5, 12, 16), szew=1.5, rowno=False)
# noc w środku lata: świerszcze bliżej niż w tle nocy
d('lato', [w('night/crickets', 0, dur=27, pitch=3, highpass=2500, lowpass=9000), w('wind/trees', -10, dur=27, lowpass=2500)],
  lufs=-35, petla=(1.5, 9, 13), szew=1.2, rowno=False)
d('krok-snieg', [w('step/snow', 0, stale=[0, 1, 2, 3, 4]), w('step/snow', -4, 0.05, pitch=-4), w('land/dirt', -14, pitch=2, cut=[0, 0.15])], n=5, lufs=-28, dl=0.34)
d('krok-chodnik', [w('step/concrete', 0, stale=[0, 1, 2, 3, 4], cut=[0, 0.25]), w('step/stone', -8, cut=[0, 0.2], pitch=1)], n=5, lufs=-30, dl=0.26)
d('lod', [w('ice/crack', 0, stale=[0, 1], pitch=(-3, -5)), w('note/glass_pluck', -18, 0.05, pitch=(-7, -10), lowpass=2500)], n=2, lufs=-24, dl=1.3, sala='room')

# ---------------------------------------------------------------------------------------------- zabawy
# zamach, świst żyłki, a dopiero potem spławik wpada do wody
d('wedka-rzut', [w('swish/cane', 0, stale=0), w('ratchet/wrench', -12, 0.12, stale=0, cut=[0, 0.5], pitch=9, fade_out=0.2), w('splash/chip', -4, 0.72, pitch=3)],
  lufs=-22, dl=1.35)
d('branie', [w('drip/bloop', 0, 0, pitch=(-3, 0)), w('splash/chip', -5, 0.1, pitch=2), w('bell/bike', -13, 0.12, stale=0, pitch=5, cut=[0, 0.35])], n=2, lufs=-20, dl=0.7)
d('kolowrotek', [w('ratchet/wrench', 0, stale=0, cut=[0, 0.9], pitch=2, lowpass=7000, fade_in=0.05, fade_out=0.05, events=seria(9, 0.82)),
                 w('ratchet/wrench', -8, 0.41, stale=1, cut=[0, 0.8], pitch=4, lowpass=7000, fade_in=0.05, fade_out=0.05, events=seria(9, 0.82))],
  lufs=-29, petla=(0.4, 1.6, 4.2))
d('ryba', [w('splash/small', 0, stale=[0, 1]), w('splash/chip', -4, 0.22, events=seria(4, 0.11, loose=0.4, softer=-1.5)), w('clap/hands', -14, 0.3, pitch=-5, events=seria(3, 0.12))],
  n=2, lufs=-20, dl=1.2)
d('plusk', [w('splash/plunge', 0, stale=[0, 1], pitch=(2, 0))], n=2, lufs=-22, dl=0.9)
# jedna ręka wchodzi w wodę i ją odgarnia; gra na każde pociągnięcie, więc krótko i cicho
d('plywanie', [w('splash/plunge', 0, stale=[0, 1, 2, 1], pitch=(-3, -2, -3, -4)), w('splash/small', -7, 0.03, pitch=(-2, -1, -3, 0)),
               w('faucet/run', -10, 0.05, stale=0, cut=[1, 1.45], pitch=(-3, -4, -2, -3), fade_in=0.05, decay=0.3)], n=4, lufs=-28, dl=0.5)
d('aparat', [w('shutter/mirror', 0), w('camera/shutter', -3, 0.02, stale=0), w('ratchet/wrench', -16, 0.3, stale=0, cut=[0, 0.3], pitch=8)], n=2, lufs=-20, dl=0.7)
d('rzut', [w('swish/flick', 0), w('swish/cane', -5, pitch=3, cut=[0, 0.3])], n=3, lufs=-24, dl=0.35)
d('sniezka', [w('step/snow', 0, pitch=(-3, -5, -1)), w('land/dirt', -3, 0.0, pitch=1, cut=[0, 0.2]), w('step/snow', -7, 0.06, pitch=4)], n=3, lufs=-19, dl=0.45)
d('pomidor', [w('step/mud', 0, pitch=(1, -1, 3), cut=[0, 0.4]), w('splash/chip', -4, 0.01, pitch=-5), w('land/dirt', -6, cut=[0, 0.15])], n=3, lufs=-19, dl=0.5)
d('zbierz', [w('pop/pluck', 0, pitch=(0, 2, 4)), w('step/leaves', -9, cut=[0, 0.2], pitch=4), nuta('note/glockenspiel', 'G6', 0.05, -9, 0.6),
             nuta('note/glockenspiel', 'C7', 0.13, -9, 0.8)], n=3, lufs=-23, dl=0.8)
d('prezent', [w('paper/crumple', 0, cut=[0, 0.5], pitch=2), w('paper/rip', -2, 0.35, cut=[0, 0.5]), nuta('note/glockenspiel', 'E6', 0.75, -5, 0.8),
              nuta('note/glockenspiel', 'G6', 0.85, -5, 0.8), nuta('note/glockenspiel', 'C7', 0.95, -4, 1.2)], lufs=-21, dl=2.0)
d('fajerwerk', [w('kettle/whistle', -9, 0, stale=0, cut=[4.3, 4.9], pitch=(-3, 0, 2), glide=(5, 7, 6), fade_out=0.1), w('explosion/far', 0, 0.62, pitch=(3, 5, 1)),
                w('explosion/small', -4, 0.62, pitch=2), w('fire/camp', -9, 0.8, dur=1.6, pitch=5, decay=1.0)], n=3, lufs=-19, dl=2.6)
d('oklaski', [w('applause/audience', 0, stale=0), w('laugh/crowd', -12, 0.3, stale=0)], lufs=-22, dl=2.9)
d('smiech', [w('laugh/person', 0, stale=[0, 1], pitch=(4, 6), cut=[0, 1.6])], n=2, lufs=-22, dl=1.7)
d('kichniecie', [w('sneeze/person', 0, stale=0, pitch=4)], lufs=-22, dl=1.2)

# ---------------------------------------------------------------------------------------------- żywy świat
d('kaczka', [w('duck/quack', 0, stale=[0, 1])], n=2, lufs=-24, dl=1.2)
d('dzik', [w('pig/oink', 0, stale=[0, 1], pitch=-5), w('pig/oink', -3, 0.4, stale=[1, 0], pitch=-7)], n=2, lufs=-23, dl=1.1)
# bocian nie śpiewa, tylko klekocze dziobem
d('bocian', [w('knock/hollow', 0, 0, pitch=9, cut=[0, 0.08], events=seria(17, 0.095, faster=0.965, loose=0.1))], lufs=-24, dl=1.5)
d('wrona', [w('crow/caw', 0, stale=[0, 1], events=seria(3, 0.55, loose=0.2))], n=2, lufs=-26, dl=1.9)
d('dzwon', [w('note/church_bell', 0, pitch=-3)], lufs=-23, dl=5)
d('wycieraczki', [w('wipers/sweep', 0)], lufs=-31, petla=(0.3, 1.6, 4.6), rowno=False)

# ---------------------------------------------------------------------------------------------- wypadki
# najpierw uderzenie w środek ciała, potem zgniatana blacha i szkło, a na końcu coś się jeszcze turla
d('czolowka', [w('impact/car', 0, pitch=(-7, -5, -8)), w('explosion/near', -3, 0, pitch=-3, lowpass=1600), w('boom/heavy', -4, 0.01, pitch=-2),
               w('gate/metal', -2, 0.02, stale=0, pitch=(-7, -5, -8)), w('car_trunk/slam', -2, 0.09, pitch=(-6, -8, -5)),
               w('metal/drop', -3, 0.12, pitch=(-9, -7, -11), events=seria(3, 0.19, loose=0.4)), w('glass/break', -4, (0.12, 0.18, 0.09), pitch=-2),
               w('plate/break', -9, 0.4, pitch=2), w('can/drop', -9, 0.6, pitch=-7, scatter=rozsyp(6, 1.4, 2, pitch=4, gain=9)),
               w('step/gravel', -13, 0.4, scatter=rozsyp(20, 1.6, 3, pitch=4, gain=12)), w('chain/rattle', -15, 0.8, pitch=-5)], n=3, lufs=-15, dl=3.1, sala='room')
d('szczatki', [w('metal/drop', 0, cut=[0.02, 0.9], pitch=(-5, -3, -7), events=seria(3, 0.21, loose=0.4, softer=-2)), w('pot_lid/set', -4, (0.1, 0.16, 0.06), pitch=(-6, -4, -8)),
               w('can/drop', -5, (0.3, 0.24, 0.36), pitch=(-3, -5, -1)), w('gate/metal', -13, 0, pitch=2, cut=[0, 0.7]), w('nail/drop', -11, 0.5, pitch=-3)],
  n=3, lufs=-20, dl=1.5)
# gumowa kaczka, mlask i kapanie: ma być śmiesznie, a nie strasznie
d('rozjechany', [w('toy/squeak', -9, 0, pitch=(3, 5, 1), cut=[0, 0.16]), w('step/mud', 0, 0.07, pitch=(-3, -5, -1)), w('splash/small', -3, 0.08, pitch=(-5, -3, -7)), w('punch/body', -3, 0.06, pitch=-3), w('land/dirt', -7, 0.07, pitch=-4),
                 w('step/mud', -7, 0.32, pitch=(4, 2, 6), scatter=rozsyp(8, 0.7, 3, pitch=5, gain=8)), w('drip/bloop', -11, (0.62, 0.7, 0.56), pitch=-3)],
  n=3, lufs=-18, dl=1.35)
d('burzenie', [w('break/crate', 0, pitch=(-5, -7), events=seria(2, 0.28)), w('explosion/far', -3, 0, pitch=-2, lowpass=900), w('heavy_drop/floor', -4, 0.3, pitch=(-5, -7)),
               w('break/rock', -3, 0.25, pitch=-4, scatter=rozsyp(11, 1.5, 3, pitch=4, gain=9)), w('step/gravel', -10, 0.5, scatter=rozsyp(26, 1.4, 4, pitch=4, gain=12)),
               w('glass/break', -13, 0.45), szum(1.9, 'pink', -19, 0.3, lowpass=[3500, 600], fade_in=0.15, decay=1.5)], n=2, lufs=-17, dl=2.5)

# ---------------------------------------------------------------------------------------------- miasto i ludzie
d('dzwonek-sklepu', [w('bell/shop', 0), w('door/opening', -9, 0, cut=[0.1, 0.8])], lufs=-23, dl=1.6)
d('sms', [nuta('note/glockenspiel', 'G5', 0, 0, 0.4), nuta('note/glockenspiel', 'D6', 0.13, 0, 0.8), w('phone/vibrate', -10, 0, cut=[0.1, 0.4], fade_out=0.08)],
  lufs=-23, dl=0.95)
# dzwoni, a przy tym drepcze po stole
d('telefon', [w('phone/ring', 0, 0, stale=0, cut=[0.04, 1.6]), w('phone/vibrate', -9, 0, stale=0)], lufs=-22, dl=2.0)
d('drzwi-auta', [w('belt/buckle', -9, 0, pitch=2, cut=[0, 0.12]), w('car_door/slam', 0, 0.05, stale=[0, 1], pitch=(0, -1)), w('car_trunk/slam', -9, 0.05)],
  n=2, lufs=-21, dl=0.75)
# prawdziwy silnik zwalnia jak taśma, aż stanie
d('zgasl', [w('car_engine/start', 0, stale=0, cut=[1.5, 3.2], halt=1.2)], lufs=-21, dl=2.0)
d('mandat', [w('whistle/referee', -1, 0, stale=1, cut=[0, 0.16]), w('whistle/referee', 0, 0.2, stale=1, stretch=1.3), w('stamp/press', 0, 0.95, pitch=-2),
             w('knock/table', -1, 0.95, pitch=-7), w('drop/sack', -7, 0.95, pitch=2)], lufs=-20, dl=1.4)
d('mlotek', [w('hammer/nail', 0, stale=[0, 1, 2], cut=[0.565, 0.87], pitch=(-2, -3, -1), events=seria(2, 0.36, loose=0.1))], n=3, lufs=-22, dl=0.8, sala='room')
d('semafor', [w('switch/panel', 0)], lufs=-29, dl=0.25)
d('pukanie', [w('door/knock', 0, stale=[1, 2], pitch=(0, -1), events=seria(3, 0.19, loose=0.1)), w('knock/hollow', -8, pitch=-4, events=seria(3, 0.19, loose=0.1))],
  n=2, lufs=-24, dl=0.95)

# ---------------------------------------------------------------------------------------------- auta i maszyny: pętle
# równa praca prawdziwego silnika, sklejona z zakładką
d('silnik', [w('car_engine/start', 0, stale=0, cut=[1.5, 3.1], pitch=5, fade_in=0.25, fade_out=0.25, events=seria(9, 1.2))], lufs=-28, petla=(0.4, 1.8, 3.6), okno=0.22)
# ten sam silnik wyżej, a pod nim kosiarka: dopiero razem brzmi jak sześć cylindrów i za głośny wydech
d('silnik-sportowy', [w('car_engine/start', 0, stale=0, cut=[1.5, 3.1], pitch=9, fade_in=0.25, fade_out=0.25, events=seria(12, 1.2)),
                      w('lawn_mower/run', -5, stale=0, cut=[2.7, 4.9], fade_in=0.25, fade_out=0.25, events=seria(6, 1.8))], lufs=-27, petla=(0.4, 1.8, 3.6),
  okno=0.22)
d('silnik-elektryczny', [kod('buczenie', 0, 0, dl=9, hz=82, gwizd=880), szum(9, 'pink', -13, highpass=250, lowpass=1600)], lufs=-31, petla=(0.8, 2.4, 3.8))
d('syrena', [kod('syrena', 0, 0, dl=9)], lufs=-24, petla=(1.1, 2.1, 3.4), rowno=False, sala='room')
d('tankowanie', [w('drink/pour', 0, stale=0, cut=[0.8, 3.2], pitch=-8, fade_in=0.5, fade_out=0.5, events=seria(4, 2.6)), w('hose/spray', -9, stale=0, cut=[1, 5], lowpass=2200, pitch=-4),
                 kod('buczenie', 0, -7, dl=10, hz=50, gwizd=310), w('tick/key', -14, 0.1, pitch=4, events=seria(40, 0.25))], lufs=-29, petla=(0.8, 2.2, 4.5))
d('ladowanie', [w('fridge/hum', 0, dur=9, pitch=5), kod('ladowarka', 0, -6, dl=9)], lufs=-31, petla=(0.8, 1.5, 4.9), rowno=False)
d('dzwig', [w('garage_door/open', 0, stale=0, cut=[2.0, 7.0], pitch=-1), w('ratchet/wrench', -9, stale=0, cut=[0.1, 2.1], pitch=-7, events=seria(4, 2.0))],
  lufs=-27, petla=(0.5, 2.4, 4.6))

# ---------------------------------------------------------------------------------------------- easter eggi
# maluch: rozrusznik kręci dwa razy na darmo, strzela z rury i za trzecim razem silnik jednak zaskakuje
d('rozrusznik', [w('car_engine/start', 0, 0, stale=0, cut=[0, 0.95], pitch=4, fade_out=0.12), w('car_engine/start', 0, 1.15, stale=0, cut=[0, 1.0], pitch=3, fade_out=0.12),
                 w('explosion/small', -5, 2.32, pitch=5, cut=[0, 0.5]), w('car_engine/start', -2, 2.42, stale=0, cut=[1.2, 2.9], pitch=6, fade_in=0.1, fade_out=0.35)], lufs=-22, dl=3.6)
d('piskle', [w('chirp/robin', 0, stale=[0, 1], cut=[0, 0.7], pitch=5)], n=2, lufs=-26, dl=0.7)

# ---------------------------------------------------------------------------------------------- krainy: tło
KRAINA = dict(lufs=-32, petla=(1.5, 12, 15), szew=1.5, rowno=False)
d('dzungla', [w('jungle/night', 0, dur=22), w('forest/morning', -7, dur=22, pitch=-3), w('parrot/squawk', -15, 5, stale=0, lowpass=4000),
              w('monkey/screech', -20, 9, stale=0, cut=[0.5, 3.5], lowpass=2600), w('drip/plink', -18, 3, events=seria(5, 2.9, loose=0.6))], **KRAINA)
# suchy wiatr niesie piasek: mało dołu i trochę szelestu
d('pustynia', [w('wind/mountain', 0, dur=22, pitch=2, highpass=150), w('wind/gale', -8, dur=22, lowpass=3000),
               szum(22, 'pink', -24, highpass=3200, lowpass=9000)], **KRAINA)
d('bagno', [w('jungle/night', -2, dur=22, lowpass=5000), w('frog/croak', -4, 2.5, pitch=-3, events=seria(5, 3.1, loose=0.5)), w('frog/croak', -11, 4, pitch=1, events=seria(9, 1.7, loose=0.6), lowpass=3000),
            w('bubble/rise', -12, 3, pitch=-6, events=seria(5, 3.7, loose=0.5)), w('mosquito/buzz', -26, 7, stale=0)], **KRAINA)
d('wulkan', [w('rumble/quake', 0, dur=22, lowpass=500), w('fire/large', -9, dur=22, pitch=-5, lowpass=1500), w('thunder/distant', -7, 4, stale=0, pitch=-3, lowpass=600),
             w('pot/boil', -12, stale=0, cut=[0.5, 3.0], pitch=-14, lowpass=1500, fade_in=0.4, fade_out=0.4, events=seria(5, 4.4)), w('break/rock', -19, 9, pitch=-4, lowpass=1800)], **KRAINA)
d('mewy', [w('waves/rocks', 0, dur=22), w('waves/sand', -7, dur=22), kod('mewa', 4, -11), kod('mewa', 8.6, -17, krzyki=3, ton=960), kod('mewa', 12.2, -14, krzyki=5, ton=830, tempo=0.3),
           w('wind/open', -13, dur=22)], **KRAINA)
