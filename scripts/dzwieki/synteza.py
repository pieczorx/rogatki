"""
Dźwięki, których earshot nie ma w katalogu, policzone od zera: głos bez słów, dzwony i buczenie silnika.
Każda funkcja dostaje ziarno i zwraca mono 48 kHz.
"""
import numpy as np
from scipy import signal

SR = 48000

# Formanty (Hz) polskich samogłosek męskiego głosu
SAMOGLOSKI = {
    'a': (730, 1220, 2500, 3500),
    'e': (560, 1750, 2500, 3500),
    'o': (520, 900, 2450, 3400),
    'u': (320, 720, 2300, 3300),
    'y': (380, 1550, 2450, 3400),
    'm': (260, 1000, 2200, 3000),
}


def _obwiednia(n, wejscie, wyjscie):
    w = np.ones(n)
    a, b = min(n, int(wejscie * SR)), min(n, int(wyjscie * SR))
    if a > 1:
        w[:a] = 0.5 - 0.5 * np.cos(np.linspace(0, np.pi, a))
    if b > 1:
        w[-b:] *= 0.5 + 0.5 * np.cos(np.linspace(0, np.pi, b))
    return w


def _rezonans(x, tor, szerokosc):
    """filtr rezonansowy o częstotliwości zmiennej w czasie: co 2,5 ms nowe współczynniki, stan przechodzi dalej"""
    krok, y, zi = 120, np.zeros_like(x), np.zeros(2)
    for i in range(0, len(x), krok):
        f = tor[min(i, len(tor) - 1)]
        r = np.exp(-np.pi * szerokosc / SR)
        a = [1, -2 * r * np.cos(2 * np.pi * f / SR), r * r]
        b = [(1 - r) * np.sqrt(1 - 2 * r * np.cos(4 * np.pi * f / SR) + r * r)]
        y[i:i + krok], zi = signal.lfilter(b, a, x[i:i + krok], zi=zi)
    return y


def mamrot(ziarno, sylaby=6, ton=135, tempo=0.135, rozmiar=1.06, zlosc=1.0):
    """
    Oburzony kierowca gada pod nosem: głośnia (impulsy z drżeniem) przez cztery ruchome formanty. Sylaby są losowe,
    więc nie ma tu żadnych słów, a melodia zdania idzie w górę i kończy się pretensją w dół.
    """
    r = np.random.default_rng(700 + ziarno)
    ton = ton * r.uniform(0.88, 1.15)  # każdy wariant to inny kierowca
    plan = []  # (samogłoska, długość, przerwa przed, spółgłoska)
    for i in range(sylaby):
        dl = tempo * r.uniform(0.75, 1.25) * (1.9 if i == sylaby - 1 else 1)
        zwarcie = r.uniform(0.03, 0.055) if i else 0.01
        plan.append((r.choice(list('aeouy')), dl, zwarcie, r.choice(list('bmgrdw'))))
    n = int((sum(p[1] + p[2] for p in plan) + 0.12) * SR)
    t = np.arange(n) / SR
    glosnosc, wezly, zdarzenia = np.zeros(n), [], []
    at = 0.02
    for i, (sam, dl, zwarcie, spol) in enumerate(plan):
        at += zwarcie
        a, b = int(at * SR), int((at + dl) * SR)
        # b, d, g zamykają usta do końca, a m, r, w tylko przymykają
        dno = 0.05 if spol in 'bdg' else 0.3
        akcent = r.uniform(0.75, 1.0) * (1.15 if i in (0, sylaby - 1) else 1)
        ksztalt = np.sin(np.linspace(0, np.pi, b - a)) ** 0.55
        glosnosc[a:b] = np.maximum(glosnosc[a:b], akcent * ksztalt)
        glosnosc[max(0, a - int(zwarcie * SR)):a] = dno
        wezly += [(at, 'u' if spol in 'bmw' else 'y'), (at + 0.4 * dl, sam), (at + 0.75 * dl, sam)]
        zdarzenia.append((a, spol))
        at += dl
    glosnosc = signal.sosfiltfilt(signal.butter(2, 28, fs=SR, output='sos'), glosnosc).clip(0)

    # Melodia: skok w górę na środku, zjazd na końcu, każda sylaba trochę inaczej
    x = t / t[-1]
    pol = 5.5 * zlosc * np.sin(np.pi * x ** 0.8) - 4 * x ** 3
    pol += np.interp(x, np.linspace(0, 1, sylaby + 2), r.uniform(-1.6, 1.6, sylaby + 2) * zlosc)
    f0 = ton * 2 ** (pol / 12) * (1 + 0.012 * np.interp(t, np.arange(0, t[-1] + 0.02, 0.011), r.normal(size=len(np.arange(0, t[-1] + 0.02, 0.011)))))
    faza = np.cumsum(f0) / SR
    pila = 2 * (faza % 1) - 1
    # Pochodna przepływu głośni: ostre zamknięcie i miękkie otwarcie
    zrodlo = np.where(faza % 1 < 0.62, np.sin(np.pi * (faza % 1) / 0.62) ** 2, 0)
    zrodlo = np.diff(zrodlo, prepend=0) * SR / 400 + 0.12 * pila
    szum = signal.sosfilt(signal.butter(1, [900, 6000], 'band', fs=SR, output='sos'), r.normal(size=n))
    chrypa = 1 + 0.25 * zlosc * np.sin(np.pi * faza) * (x > 0.35)
    zrodlo = zrodlo * chrypa + 0.10 * szum * (0.4 + 0.6 * np.abs(np.sin(np.pi * faza)))

    czasy = [w[0] for w in wezly]
    y = np.zeros(n)
    for k, (sila, szer) in enumerate([(1.0, 90), (0.62, 110), (0.28, 170), (0.14, 250)]):
        tor = np.interp(t, czasy, [SAMOGLOSKI[w[1]][k] * rozmiar for w in wezly])
        tor = signal.sosfiltfilt(signal.butter(1, 14, fs=SR, output='sos'), tor)
        y += sila * _rezonans(zrodlo, tor, szer)
    y *= glosnosc
    for a, spol in zdarzenia:
        if spol in 'bdg':  # małe puknięcie warg albo języka
            m = min(int(0.018 * SR), n - a)
            pas = {'b': (300, 1200), 'd': (2000, 5000), 'g': (900, 2600)}[spol]
            puk = signal.sosfilt(signal.butter(2, pas, 'band', fs=SR, output='sos'), r.normal(size=m)) * np.linspace(1, 0, m) ** 2
            y[a:a + m] += 0.25 * puk * np.abs(y).max() / (np.abs(puk).max() + 1e-9)
    y = signal.sosfilt(signal.butter(2, 110, 'high', fs=SR, output='sos'), y)
    return y * _obwiednia(n, 0.01, 0.06)


def dzwon(ziarno, hz=620, czasy=1.0, uderzenia=((0, 1.0),), jasny=1.0, dl=1.6):
    """uderzany dzwon albo czasza: tony własne z lekkim rozstrojeniem (dudnienie) i stuk serca"""
    r = np.random.default_rng(300 + ziarno)
    n = int(dl * SR)
    y = np.zeros(n)
    tony = [(0.5, 0.18, 1.3), (1, 1, 1), (1.19, 0.35, 0.8), (1.51, 0.22, 0.55), (2.0, 0.55, 0.6), (2.67, 0.32, 0.36), (3.01, 0.24, 0.3),
            (4.17, 0.2, 0.2), (5.43, 0.13, 0.13), (6.8, 0.08, 0.09)]
    for kiedy, sila in uderzenia:
        i0 = int(kiedy * SR)
        t = np.arange(n - i0) / SR
        for k, a, gasnie in tony:
            f = hz * k * r.uniform(0.998, 1.002)
            if f > 14000:
                continue
            a = a * (jasny if k > 1.8 else 1) * r.uniform(0.85, 1.15)
            e = np.exp(-t / (0.42 * czasy * gasnie))
            y[i0:] += sila * a * e * (np.sin(2 * np.pi * f * t) + 0.6 * np.sin(2 * np.pi * f * 1.0032 * t + 1))
        m = int(0.02 * SR)
        stuk = signal.sosfilt(signal.butter(2, [1500, 7000], 'band', fs=SR, output='sos'), r.normal(size=m)) * np.linspace(1, 0, m) ** 3
        y[i0:i0 + m] += 2.2 * sila * stuk
    a = int(0.001 * SR)
    y[:a] *= np.linspace(0, 1, a)
    return y * _obwiednia(n, 0, 0.1)


def buczenie(ziarno, dl=8, hz=100, gwizd=640):
    """silniki trakcyjne: przydźwięk sieci, wycie przekładni i falownika. Wysokość zmienia potem gra, razem z prędkością"""
    r = np.random.default_rng(500 + ziarno)
    n = int(dl * SR)
    t = np.arange(n) / SR
    faluje = 1 + 0.003 * np.sin(2 * np.pi * 0.7 * t) + 0.002 * np.sin(2 * np.pi * 1.9 * t)
    faza = 2 * np.pi * np.cumsum(faluje) / SR
    y = np.zeros(n)
    for k, a in [(1, 0.7), (2, 1.0), (3, 0.5), (4, 0.42), (6, 0.3), (8, 0.14), (12, 0.08)]:
        y += a * np.sin(hz * k * faza + r.uniform(0, 6))
    for krotnosc, a in [(1, 0.34), (1.013, 0.2), (2, 0.12), (3.02, 0.05)]:
        y += a * np.sin(gwizd * krotnosc * faza + r.uniform(0, 6)) * (1 + 0.25 * np.sin(2 * np.pi * r.uniform(3, 7) * t))
    return y


def syrena(ziarno, dl=9, niski=435, wysoki=580, krok=0.55):
    """dwa tony na zmianę z głośnika tubowego: tuba nie gra dołu ani samej góry i trochę przesterowuje"""
    n = int(dl * SR)
    t = np.arange(n) / SR
    ton = np.where((t / krok).astype(int) % 2, niski, wysoki).astype(float)
    ton = signal.sosfiltfilt(signal.butter(1, 45, fs=SR, output='sos'), ton)
    faza = 2 * np.pi * np.cumsum(ton) / SR
    y = sum(np.sin(k * faza) / k ** 0.9 for k in range(1, 12))
    y = np.tanh(1.6 * y)
    y = signal.sosfilt(signal.butter(2, [420, 4200], 'band', fs=SR, output='sos'), y)
    for hz, dobroc, sila in ((1150, 2.5, 0.8), (2300, 3, 0.5)):
        b, a = signal.iirpeak(hz, dobroc, fs=SR)
        y += sila * signal.lfilter(b, a, y)
    # Przerwa między tonami jest krótsza od mrugnięcia, ale bez niej słychać jeden pływający ton
    y *= 1 - 0.35 * np.exp(-((((t + krok / 2) % krok) - krok / 2) / 0.012) ** 2)
    return y


def mewa(ziarno, krzyki=4, ton=880, tempo=0.36):
    """krzyk mewy: pierwszy długi, następne coraz krótsze, każdy szybko w górę i powoli w dół, z chrypą w środku"""
    r = np.random.default_rng(970 + ziarno)
    ton = ton * r.uniform(0.92, 1.1)
    kawalki = []
    for i in range(krzyki):
        dl = tempo * (1.5 if i == 0 else 1 - 0.07 * i) * r.uniform(0.9, 1.1)
        n = int(dl * SR)
        x = np.linspace(0, 1, n)
        t = np.arange(n) / SR
        f = ton * np.interp(x, [0, 0.16, 0.45, 1], [0.78, 1.36, 1.22, 0.7]) * (1 + 0.012 * np.sin(2 * np.pi * 31 * t))
        faza = 2 * np.pi * np.cumsum(f) / SR
        y = np.zeros(n)
        for k in range(1, 10):
            srodek = f * k
            barwa = 0.35 + 1.3 * np.exp(-((srodek - 2500) / 900) ** 2) + 0.5 * np.exp(-((srodek - 4600) / 900) ** 2)
            y += barwa * np.sin(k * faza + r.uniform(0, 6)) / k ** 0.55 * (srodek < 9000)
        chrypa = np.exp(-((x - 0.4) / 0.25) ** 2)
        y *= 1 - 0.45 * chrypa * (0.5 + 0.5 * np.sin(faza / 2))
        y += 0.5 * chrypa * signal.sosfilt(signal.butter(2, [1800, 5200], 'band', fs=SR, output='sos'), r.normal(size=n))
        y *= np.sin(np.pi * x ** 0.6) ** 0.8 * (1 - 0.1 * i)
        kawalki += [y, np.zeros(int(r.uniform(0.05, 0.1) * SR))]
    return np.concatenate(kawalki)


def ladowarka(ziarno, dl=9, krok=1.6):
    """słupek z prądem: przydźwięk transformatora i cichy ton, który co chwilę podjeżdża w górę"""
    r = np.random.default_rng(990 + ziarno)
    n = int(dl * SR)
    t = np.arange(n) / SR
    y = sum(a * np.sin(2 * np.pi * 100 * k * t + r.uniform(0, 6)) for k, a in [(1, 0.5), (2, 0.8), (3, 0.35), (4, 0.3), (6, 0.16), (10, 0.07)])
    x = (t % krok) / krok
    # Całkowita liczba okresów w kroku, żeby następny podjazd zaczynał się tam, gdzie skończył poprzedni
    f = 330 * 2 ** (np.clip(x / 0.75, 0, 1) * 7 / 12)
    faza = 2 * np.pi * np.cumsum(f) / SR
    y += 0.55 * np.sin(np.pi * np.clip(x / 0.92, 0, 1)) ** 1.5 * (np.sin(faza) + 0.3 * np.sin(2 * faza) + 0.12 * np.sin(3 * faza))
    return y
