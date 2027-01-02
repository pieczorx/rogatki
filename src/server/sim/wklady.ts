import {cenaKategorii, CATEGORIES} from '../../shared/balance.ts'
import {tileKey} from '../../shared/geo.ts'
import {polaPrzejazdu} from '../../shared/przejazdy.ts'
import type {CrossingCategory} from '../../shared/protocol.ts'
import type {Crossing} from '../types.ts'
import type {World} from '../world.ts'

/** Kto ile zapłacił za przejazd: od tego zależy, komu i ile wraca, gdy ktoś go obniży */

export const ktora = (c: CrossingCategory): number => CATEGORIES.indexOf(c)
/** Przejazd jest tak dobry jak najlepsze z jego pól; poszerzona droga dokłada do wiaduktu zwykłe pola */
export const najlepsza = (wpisy: readonly Crossing[]): CrossingCategory =>
  wpisy.reduce<CrossingCategory>((best, c) => (ktora(c.category) > ktora(best) ? c.category : best), 'D')

/** Kto ile zapłacił za to, co tu stoi. Dawny przejazd liczy się raz, choćby miał kilka pól. */
export function wklady(wpisy: readonly Crossing[]): Map<number, number> {
  const out = new Map<number, number>()
  const dodaj = (kto: number, ile: number): void => void out.set(kto, (out.get(kto) ?? 0) + ile)
  const dawny = wpisy.filter(c => !c.wklad).sort((a, b) => ktora(b.category) - ktora(a.category))[0]
  if (dawny) dodaj(dawny.owner, cenaKategorii('D', dawny.category))
  for (const c of wpisy) for (const [kto, ile] of Object.entries(c.wklad ?? {})) dodaj(Number(kto), ile)
  return out
}

/** Całą kwotę trzyma jedno pole, więc przejazd rozcięty na dwa nie odda jej dwa razy */
export function zapiszWklady(wpisy: readonly Crossing[], ile: ReadonlyMap<number, number>): void {
  for (const [i, c] of wpisy.entries()) c.wklad = i ? {} : Object.fromEntries([...ile].filter(([, n]) => n > 0))
}

/** Przejazdy sprzed wersji 0.14 nie mówią, kto za nie płacił. Dostają ten zapis raz, przy starcie, póki żaden nie jest rozcięty. */
export function spiszWklady(w: World): void {
  for (const c of w.crossings.values()) {
    if (c.wklad) continue
    const wpisy = polaPrzejazdu(w, c.x, c.y).flatMap(q => w.crossings.get(tileKey(q.x, q.y)) ?? [])
    zapiszWklady(wpisy, wklady(wpisy))
    for (const one of wpisy) w.touchCrossing(one)
  }
}
