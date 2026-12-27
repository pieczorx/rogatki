"""Spisuje nagrania, z których earshot nauczył się użytych tu dźwięków: python scripts/dzwieki/zrodla.py -> ZRODLA.md"""
import glob
import os
import re

import earshot
from przepisy import WSZYSTKIE

TU = os.path.dirname(os.path.abspath(__file__))
DANE = os.path.join(os.path.dirname(earshot.__file__), 'data')
WPIS = re.compile(r'^- `([^`]+)`(?: \(([a-z_/, ]+)\))?.*?: ("[^\n]*)$', re.M)


def uzyte():
    czesci = {}
    for nazwa, p in WSZYSTKIE.items():
        for w in p['warstwy']:
            c = w.get('sound') or w.get('nuta') or ('brass/low' if 'blacha' in w else None)
            if c:
                czesci.setdefault(c, set()).add(nazwa)
    return czesci


def main():
    nagrania = {}
    for plik in glob.glob(os.path.join(DANE, '*', 'CREDITS.md')):
        with open(plik, encoding='utf-8') as f:
            for nazwa, wzor, opis in WPIS.findall(f.read()):
                klucze = wzor.split(', ') if '/' in wzor else [nazwa if '/' in nazwa else 'note/' + nazwa]
                for klucz in klucze:
                    nagrania.setdefault(klucz, []).append(opis.split('; the seconds')[0])
    linie, bez, ile = [], [], 0
    for czesc, gdzie in sorted(uzyte().items()):
        skad = nagrania.get(czesc)
        if not skad:
            bez.append(f'`{czesc}`')
            continue
        ile += 1
        obce = [s for s in skad if 'CC0' not in s]
        assert not obce, obce
        linie.append(f"\n### `{czesc}`\n\nSłychać w: {', '.join(sorted(gdzie))}\n")
        if czesc.startswith('note/'):
            autorzy = sorted({s.split('" by ')[1].split(', http')[0] for s in skad})
            linie.append(f"- {len(skad)} nagrań pojedynczych nut, {'; '.join(autorzy)}, CC0 1.0")
        else:
            linie += [f"- {re.sub(r', CC0 1.0.*$', ', CC0 1.0', s)}" for s in dict.fromkeys(skad)]
    tekst = f"""# Źródła dźwięków

Ten plik robi `scripts/dzwieki/zrodla.py`. Nagrania są w domenie publicznej (CC0 1.0), a podpis nie jest wymagany.
W grze nie ma ani jednego z tych nagrań: earshot (licencja MIT) policzył z nich modele, a z modeli nowe wersje.

Policzone w całości w kodzie albo złożone przez earshot z innych nagrań CC0: {', '.join(bez)}.
{chr(10).join(linie)}
"""
    with open(os.path.join(TU, 'ZRODLA.md'), 'w', encoding='utf-8', newline='\n') as f:
        f.write(tekst)
    print(f'{ile} rzeczy z nagrań, {len(bez)} z kodu')


if __name__ == '__main__':
    main()
