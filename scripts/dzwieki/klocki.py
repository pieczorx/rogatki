"""Klocki, z których składamy przepisy: skróty warstw i rzeczy, które wracają w kilku dźwiękach."""


def w(sound, gain=0, at=0, **reszta):
    """warstwa z katalogu earshot; krotka zamiast liczby to osobna wartość dla każdego wariantu"""
    d = {'sound': sound, **reszta}
    if gain:
        d['gain'] = gain
    if at:
        d['at'] = at if isinstance(at, tuple) else round(at, 3)
    return d


def nuta(instrument, ton, at=0, gain=0, dlug=None):
    d = {'nuta': instrument, 'ton': ton, 'at': at, 'gain': gain}
    return {**d, 'dlug': dlug} if dlug else d


def blacha(ton, at=0, dlug=0.3, gain=0, opad=None):
    d = {'blacha': ton, 'at': at, 'gain': gain, 'dlug': dlug}
    return {**d, 'opad': opad} if opad else d


def kod(co, at=0, gain=0, **dane):
    """dźwięk policzony od zera funkcją z synteza.py"""
    return {'kod': co, 'at': at, 'gain': gain, 'dane': dane}


def szum(dur, color='brown', gain=0, at=0, **reszta):
    return {'source': 'noise', 'color': color, 'dur': dur, 'gain': gain, 'at': at, **reszta}


def seria(count, gap, **reszta):
    return {'count': count, 'gap': gap, **reszta}


def rozsyp(rate, dur, rate_to=None, pitch=2, gain=8, **reszta):
    d = {'rate': rate, 'dur': dur, 'pitch': pitch, 'gain': gain, **reszta}
    return {**d, 'rate_to': rate_to} if rate_to else d


def przesun(warstwy, at=0, gain=0):
    """te same warstwy później i ciszej"""
    return [{**x, 'at': round(x.get('at', 0) + at, 3), 'gain': x.get('gain', 0) + gain} for x in warstwy]


def gwizd_parowy(at=0, dlug=1.0, gain=0):
    """gwizdek parowozu: ten sam gwizd czajnika na trzech wysokościach naraz i para"""
    k = [4.3, 4.3 + min(1.35, dlug)]
    return [
        w('kettle/whistle', gain, at, stale=0, cut=k, pitch=-14, fade_in=0.05, fade_out=0.18),
        w('kettle/whistle', gain - 2, at, stale=0, cut=k, pitch=-18, fade_in=0.07, fade_out=0.2),
        w('kettle/whistle', gain - 5, at + 0.02, stale=1, cut=k, pitch=-23, fade_in=0.04, fade_out=0.16),
        szum(dlug + 0.25, 'pink', gain - 13, at, highpass=1200, lowpass=9000, fade_in=0.03, fade_out=0.3),
    ]


def para(at=0, dur=0.6, gain=-8):
    """syk pary albo sprężonego powietrza"""
    return [szum(dur, 'white', gain, at, highpass=1500, lowpass=[9000, 4000], fade_in=0.02, decay=dur),
            w('spray_can/spray', gain - 4, at, pitch=-4)]


def stuk_kol(at=0, gain=0):
    """jedno „ta-tam”: dwie osie wózka na złączu szyn"""
    return [w('knock/table', gain, at, pitch=-7, events=seria(2, 0.105, softer=-2)),
            w('dumbbell/place', gain - 5, at, pitch=-2, cut=[0, 0.1], events=seria(2, 0.105, softer=-2)),
            w('drop/sack', gain - 9, at, pitch=2, lowpass=300)]


def kolpak(at=0, gain=0, ile=11):
    """kołpak wiruje na asfalcie coraz szybciej, aż siądzie"""
    return [w('pot_lid/set', gain, at, stale=0, cut=[0, 0.3], pitch=1, fade_out=0.12, events=seria(ile, 0.2, faster=0.86, softer=-0.8)),
            w('coin/drop', gain - 3, at, pitch=-9)]
