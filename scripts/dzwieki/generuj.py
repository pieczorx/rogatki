"""
Robi wszystkie dźwięki gry i zapisuje je w public/dzwieki. Przepisy są w przepisy.py.

    python scripts/dzwieki/generuj.py                 wszystko
    python scripts/dzwieki/generuj.py krok- kasa      tylko nazwy z tym początkiem

Potrzebne: earshot (github.com/Leonxlnx/earshot) i ffmpeg na PATH.
Każdy gotowy plik mp3 jest dekodowany i sprawdzany jeszcze raz: trzaski, ucięte końce, przesterowanie.
"""
import json
import os
import subprocess
import sys
from concurrent.futures import ProcessPoolExecutor
from types import SimpleNamespace

import numpy as np
from scipy import signal

SR = 48000
TU = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, TU)
CEL = os.path.normpath(os.path.join(TU, '..', '..', 'public', 'dzwieki'))
PETLE = os.path.join(TU, 'petle.json')
POMIARY = os.path.join(TU, 'pomiary.json')
ZAKLADKA = 0.1  # s dźwięku pętli przed początkiem i za końcem: kodek mp3 przesuwa plik, a pętla i tak trafia w szew
STALE = 1_000_000  # ziarno warstwy z 'stale': to samo nagranie w każdym wariancie
PROBY = 6
CISZA = 240  # próbek ciszy na początku: kodek mp3 rozmazuje atak o kilka milisekund i bez niej plik zaczyna się trzaskiem


def _katalog():
    """earshot.recipe z dwiema zmianami: ziarno od STALE w górę to zawsze to samo nagranie, a 'cut' wycina z nagrania
    przed zmianą wysokości (earshot robi to po niej, więc obniżony dźwięk zaczynałby się w innym miejscu)"""
    from earshot import recipe
    if hasattr(recipe, '_wytnij'):
        return recipe
    stary_take, stary_one = recipe._take, recipe._one
    recipe._wytnij = None

    def take(sid, seed, req):
        y, meta = stary_take(sid, seed // STALE - 1 if seed >= STALE else seed, req)
        if recipe._wytnij:
            od, do = (int(v * SR) for v in recipe._wytnij)
            y = _stereo(y)[od:do]
            if len(y) < 480:
                raise ValueError(f'{sid}: wycinek {recipe._wytnij} jest za końcem nagrania')
            y = y * _obwiednia(len(y), 0.004, 0.02)[:, None]
        return y, meta

    def one(lay, *reszta):
        recipe._wytnij = lay.get('_wytnij')
        try:
            return stary_one(lay, *reszta)
        finally:
            recipe._wytnij = None

    recipe._take, recipe._one = take, one
    return recipe


def _hz(ton):
    nazwy = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
    pol = nazwy[ton[0]] + ton.count('#') - ton.count('b')
    return 440 * 2 ** ((pol + 12 * (int(ton[-1]) + 1) - 69) / 12)


def _stereo(y):
    return y if y.ndim == 2 else np.stack([y, y], 1)


def _obwiednia(n, wejscie, wyjscie):
    w = np.ones(n)
    a, b = min(n, int(wejscie * SR)), min(n, int(wyjscie * SR))
    if a > 1:
        w[:a] = 0.5 - 0.5 * np.cos(np.linspace(0, np.pi, a))
    if b > 1:
        w[-b:] *= 0.5 + 0.5 * np.cos(np.linspace(0, np.pi, b))
    return w


def _koniec(y, k):
    """ostatnie k sekund cichnie równo w decybelach, więc koniec nie brzmi jak ucięty"""
    k = min(len(y), int(k * SR))
    y = y.copy()
    y[-k:] *= (10 ** (np.linspace(0, -60, k) / 20))[:, None]
    return y


def _nuta(warstwa, ziarno):
    """dźwięk instrumentu z katalogu w podanej wysokości"""
    from earshot.sounds import registry
    y, _ = registry.render(warstwa['nuta'], seed=ziarno, pitch=warstwa['ton'], check=False)
    y = _stereo(y)
    if 'dlug' in warstwa:
        y = y[:int(warstwa['dlug'] * SR)]
        y = y * _obwiednia(len(y), 0, min(0.12, warstwa['dlug'] / 2))[:, None]
    return y


def _blacha(warstwa, ziarno):
    """prawdziwy niski dźwięk instrumentów dętych, przewinięty na podaną wysokość"""
    from earshot.sounds import registry
    y, _ = registry.render('brass/low', seed=0, check=False)
    ile = _hz(warstwa['blacha']) / 77.78
    y = signal.resample_poly(_stereo(y), 480, int(round(480 * ile)), axis=0)
    y = y[int(0.02 * SR):int((0.02 + warstwa.get('dlug', 0.3)) * SR)]
    r = np.random.default_rng(ziarno)
    y = y * _obwiednia(len(y), 0.012, 0.07)[:, None]
    if 'opad' in warstwa:  # ostatnia nuta zjeżdża w dół
        t = np.cumsum(2 ** (np.linspace(0, warstwa['opad'], len(y)) / 12))
        y = np.stack([np.interp(t, np.arange(len(y)), y[:, k]) for k in (0, 1)], 1)
        y = _koniec(y, 0.4)
    return y * r.uniform(0.95, 1)


def _kod(warstwa, ziarno):
    """dźwięk policzony od zera w synteza.py"""
    import synteza
    dane = dict(warstwa['dane'])
    wersje = dane.pop('wersje', None)  # ziarna wybrane po odsłuchu, po jednym na wariant
    return _stereo(getattr(synteza, warstwa['kod'])(wersje[ziarno % 101 % len(wersje)] if wersje else ziarno, **dane))


def _surowe(warstwy, ziarno):
    """miks warstw: przepisy earshot (po najwyżej 12) i nasze nuty, blacha i kod"""
    recipe = _katalog()
    zwykle, wlasne = [], []
    for w in warstwy:
        # Krotka to osobna wartość dla każdego wariantu
        w = {k: v[ziarno % 101 % len(v)] if isinstance(v, tuple) else v for k, v in w.items()}
        (wlasne if any(k in w for k in ('nuta', 'blacha', 'kod')) else zwykle).append(w)
    kawalki, uzyte = [], []
    for i in range(0, len(zwykle), recipe.LAYERS):
        grupa = []
        for w in zwykle[i:i + recipe.LAYERS]:
            w = dict(w)
            if 'stale' in w:
                s = w.pop('stale')  # lista = po jednym nagraniu na wariant
                w['seed'] = ((s[ziarno % 101 % len(s)] if isinstance(s, list) else s) + 1) * STALE
            uzyte.append(w.get('sound'))
            grupa.append(w)
        wyciecia = [w.pop('cut', None) for w in grupa]
        r = recipe.check({'name': 'warstwy', 'layers': grupa})
        for w, c in zip(r['layers'], wyciecia):
            if c and 'recipe' in w:
                w['cut'] = c
            elif c:  # początek w nagraniu, a długość taka, jaka ma być słychać
                wys = w.get('pitch', 0)
                w['_wytnij'] = [c[0], c[0] + (c[1] - c[0]) * 2 ** ((wys + w.get('glide', wys)) / 24)]
        kawalki.append(recipe._mix(r, ziarno, [])[0])
        for w in grupa:
            if 'recipe' in w:
                uzyte += [x.get('sound') for x in recipe.cookbook()[w['recipe']]['layers']]
    for w in wlasne:
        zrob = _nuta if 'nuta' in w else _blacha if 'blacha' in w else _kod
        y = zrob(w, ziarno)
        y = y * (recipe.PEAK / (np.abs(y).max() + 1e-9)) * 10 ** (w.get('gain', 0) / 20)
        kawalki.append(np.concatenate([np.zeros((int(w.get('at', 0) * SR), 2)), y]))
        uzyte.append(w.get('nuta', 'brass/low' if 'blacha' in w else None))
    y = np.zeros((max(len(k) for k in kawalki), 2))
    for k in kawalki:
        y[:len(k)] += k
    return y, [u for u in uzyte if u]


def _tnij(y, dl):
    """najwyżej dl sekund, z wyciszeniem równym w decybelach, żeby koniec nie brzmiał jak ucięty"""
    n = int(dl * SR)
    if len(y) <= n:
        return y
    return _koniec(y[:n], min(0.45, 0.35 * dl))


def _wyrownaj(y, okno=0.9, ile=0.85):
    """równa głośność pętli w czasie: nagranie nie może podjeżdżać i odjeżdżać"""
    m = signal.fftconvolve((y ** 2).mean(1), np.hanning(int(okno * SR)) / np.hanning(int(okno * SR)).sum(), 'same')
    g = (np.sqrt(np.median(m)) / np.sqrt(np.maximum(m, m.max() * 1e-4))) ** ile
    return y * np.clip(g, 0.2, 5)[:, None]


def _wyostrz(y, ile):
    """sapnięcia głośniej, przerwy między nimi ciszej"""
    e = np.sqrt(signal.fftconvolve((y ** 2).mean(1), np.hanning(2400) / np.hanning(2400).sum(), 'same').clip(1e-9))
    return y * np.clip((e / np.median(e)) ** ile, 0.25, 3)[:, None]


def _petla(y, najmniej, najwiecej, szew=0.25):
    """pętla z najlepszym szwem: szukamy początku i długości, przy których obwiednia po szwie jest najbardziej podobna
    do początku, potem dosuwamy co do próbki i płynnie przechodzimy z końca w początek"""
    x, krok = int(szew * SR), 96
    okno = int(max(0.6, szew) * SR) // krok
    mono = y.mean(1)
    obw = np.sqrt(signal.fftconvolve(mono ** 2, np.ones(480) / 480, 'same').clip(0))[::krok]
    najlepszy, s, L = -9, 0, int(najwiecej * SR)
    for start in range(0, SR // krok, SR // 20 // krok):
        wzor = obw[start:start + okno] - obw[start:start + okno].mean()
        for i in range(start + int(najmniej * SR) // krok, start + int(najwiecej * SR) // krok):
            o = obw[i:i + okno]
            if len(o) < okno:
                break
            o = o - o.mean()
            p = float((o * wzor).sum() / (np.linalg.norm(o) * np.linalg.norm(wzor) + 1e-9))
            if p > najlepszy:
                najlepszy, s, L = p, start * krok, (i - start) * krok
    y, mono = y[s:], mono[s:]
    k = signal.correlate(mono[L - 240:L + 240 + x], mono[:x], 'valid')
    L = min(L - 240 + int(np.argmax(k)), len(y) - x)
    podobne = float(np.corrcoef(mono[:x], mono[L:L + x])[0, 1])
    t = np.linspace(0, np.pi / 2, x)[:, None]
    we, wy = (np.sin(t), np.cos(t)) if podobne < 0.5 else (np.sin(t) ** 2, np.cos(t) ** 2)
    cialo = y[:L].copy()
    cialo[:x] = y[:x] * we + y[L:L + x] * wy
    return cialo, najlepszy


def _zapisz(sciezka, y, mono, kbps):
    from earshot.synth import master
    master.write(sciezka, y, mono=mono, bitrate=f'{kbps}k')


def _odczytaj(sciezka, mono):
    p = subprocess.run(['ffmpeg', '-v', 'error', '-i', sciezka, '-f', 'f32le', '-ar', str(SR), '-'], capture_output=True, check=True)
    return _stereo(np.frombuffer(p.stdout, np.float32).reshape(-1, 1 if mono else 2).astype(np.float64).repeat(2 if mono else 1, 1))


def _audyt(y, uzyte, wiele, tonalny, petla):
    from earshot.sounds import registry
    pozwala = ['stacked', 'silence', 'tail'] if wiele else []
    for u in uzyte:
        d = registry.get(u)
        pozwala += list(d.allows) + (['ring'] if d.pitch else [])
    if tonalny:
        pozwala += ['ring', 'rising_glide']
    d = SimpleNamespace(kind='bed' if petla else 'object', pitch=None, loop=petla, allows=tuple(pozwala))
    return [w['code'] + ': ' + w['msg'] for w in registry.audit(y, d)['warnings']]


def zrob(praca):
    """jeden plik: (nazwa pliku, opis)"""
    from earshot.make import marks
    from earshot.sounds import registry
    from earshot.synth import master, space
    from earshot.forge import dsp
    nazwa, plik, nr, p = praca
    registry.load()
    warstwy, uwagi = p['warstwy'], []
    dlugi_koniec = 0
    for proba in range(PROBY):
        ziarno = nr + 101 * (proba - bool(dlugi_koniec))
        y, uzyte = _surowe(warstwy, ziarno)
        if p.get('sala'):
            y = space.room(y, p['sala'], r=dsp.rng(31337 + ziarno))
        mono = not p.get('stereo')
        if mono:
            y = _stereo(y.mean(1))
        petla = p.get('petla')
        szew = None
        if petla:
            od, najmniej, najwiecej = petla
            y = y[int(od * SR):]
            if p.get('rowno', True):
                y = _wyrownaj(y, p.get('okno', 0.9))
            if p.get('rytm'):
                y = _wyostrz(y, p['rytm'])
            y, szew = _petla(y, najmniej, najwiecej, p.get('szew', 0.25))
            dl = len(y) / SR
            # Filtr w finish rusza od zera i na szwie zostawiałby skok, więc bierzemy drugi obieg, już rozpędzony
            y = master.finish(np.tile(y, (2, 1)), lufs=p['lufs'], loop=True)[len(y):]
            z = int(ZAKLADKA * SR)
            y = np.concatenate([y[-z:], y, y[:z]])
        else:
            y = _tnij(y, p['dl']) if p.get('dl') else y
            y = _koniec(y, dlugi_koniec) if dlugi_koniec else y
            y = master.finish(y, lufs=p['lufs'], lift=registry.LIFT)
            y = np.concatenate([np.zeros((CISZA, 2)), y, np.zeros((3 * CISZA, 2))])
        sciezka = os.path.join(CEL, plik)
        _zapisz(sciezka, y, mono, p.get('kbps', 96))
        gotowy = _odczytaj(sciezka, mono)
        if petla:
            gotowy = gotowy[z:z + int(dl * SR)]
        wiele = len(warstwy) > 1 or any(k in w for w in warstwy for k in ('scatter', 'events', 'recipe'))
        tonalny = any(k in w for w in warstwy for k in ('nuta', 'blacha', 'kod'))
        uwagi = _audyt(gotowy, uzyte, wiele, tonalny, bool(petla))
        if not uwagi:
            break
        if any(u.startswith('truncated') for u in uwagi):
            dlugi_koniec = 0.3 * len(y) / SR
    opis = {'nazwa': nazwa, 'dl': round(len(gotowy) / SR, 2), 'lufs': round(master.loudness(gotowy), 1),
            'szczyt': marks(gotowy)['peak_s'], 'tp': round(master.true_peak_db(gotowy), 1),
            'kb': round(os.path.getsize(sciezka) / 1024, 1), 'proba': proba,
            'jasnosc': _jasnosc(gotowy), 'ok': not uwagi}
    if uwagi:
        opis['uwagi'] = uwagi
    if petla:
        opis['petla'] = round(dl, 4)
        opis['szew'] = round(szew, 2)
    return plik, opis


def _jasnosc(y):
    f, m = signal.welch(y.mean(1), SR, nperseg=min(4096, len(y)))
    return int((f * m).sum() / (m.sum() + 1e-20))


def main():
    import przepisy
    filtr = sys.argv[1:]
    os.makedirs(CEL, exist_ok=True)
    pomiary = json.load(open(POMIARY, encoding='utf-8')) if os.path.exists(POMIARY) else {}
    prace, spodziewane = [], set()
    for nazwa, p in przepisy.WSZYSTKIE.items():
        n = p.get('n', 1)
        for k in range(n):
            plik = f'{nazwa}-{k + 1}.mp3' if n > 1 else f'{nazwa}.mp3'
            spodziewane.add(plik)
            if not filtr or any(nazwa.startswith(f) for f in filtr):
                prace.append((nazwa, plik, k, p))
    for stary in os.listdir(CEL):
        if stary.endswith('.mp3') and stary not in spodziewane:
            os.remove(os.path.join(CEL, stary))
    pomiary = {k: v for k, v in pomiary.items() if k in spodziewane}
    zle = 0
    with ProcessPoolExecutor(int(os.environ.get('WATKI', '8'))) as ex:
        for plik, o in ex.map(zrob, prace):
            pomiary[plik] = o
            zle += not o['ok']
            print(f"{plik:32} {o['dl']:5.2f} s  szczyt {o['szczyt']:.2f}  {o['lufs']:6.1f} LUFS  {o['tp']:5.1f} dBTP  "
                  f"{o['jasnosc']:5} Hz  {o['kb']:5.0f} KB  {'clean' if o['ok'] else '; '.join(o['uwagi'])}"
                  + (f"  petla {o['petla']} szew {o['szew']}" if 'petla' in o else ''), flush=True)
    json.dump(dict(sorted(pomiary.items())), open(POMIARY, 'w', encoding='utf-8', newline='\n'), indent=0, ensure_ascii=False)
    json.dump({o['nazwa']: o['petla'] for o in pomiary.values() if 'petla' in o},
              open(PETLE, 'w', encoding='utf-8', newline='\n'), indent=2)
    print(f"{len(prace)} plików, razem w folderze {sum(o['kb'] for o in pomiary.values()) / 1024:.2f} MB, z uwagami: {zle}")


if __name__ == '__main__':
    main()
