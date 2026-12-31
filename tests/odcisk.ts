import {CHUNK} from '../src/shared/geo.ts'
import {hash} from '../src/shared/random.ts'
import type {WorldGen} from '../src/shared/worldgen.ts'

const kawalki: readonly (readonly [number, number])[] = [
  ...Array.from({length: 49}, (_, i) => [(i % 7) - 3, Math.floor(i / 7) - 3] as const),
  ...Array.from({length: 24}, (_, i) => [(hash(i, 1) % 160) - 80, (hash(i, 2) % 160) - 80] as const)
]

/**
 * Odcisk wszystkiego, co świat bierze z generatora, oprócz gminnych sklepów i rodzajów chat, bo te rosną razem z katalogiem.
 * Żywy świat ma w bazie tylko to, co ktoś zmienił, a reszta liczy się od nowa przy każdym starcie: jedno inne pole i czyjś tor
 * stoi w jeziorze.
 */
export function odcisk(gen: WorldGen): Record<'teren' | 'wysokosci' | 'krainy' | 'drogi' | 'wsie' | 'chaty' | 'zloza' | 'cuda', number> {
  const out = {teren: 0, wysokosci: 0, krainy: 0, drogi: 0, wsie: 0, chaty: 0, zloza: 0, cuda: 0}
  const add = (what: keyof typeof out, ...n: number[]): void => {
    for (const v of n) out[what] = hash(out[what], v)
  }
  const text = (s: string): number => [...s].reduce((sum, c) => hash(sum, c.codePointAt(0)!), 0)
  for (const [cx, cy] of kawalki) {
    const {kind, height, biome} = gen.chunk(cx, cy)
    for (const k of kind) add('teren', k)
    for (const h of height) add('wysokosci', Math.round(h * 1000))
    for (const b of biome) add('krainy', b)
    for (const layer of [gen.roads(cx, cy), gen.surface(cx, cy)]) for (const v of layer ?? [255]) add('drogi', v)
  }
  const r = CHUNK * 30
  for (const v of gen.villagesIn(-r, -r, r, r)) {
    add('wsie', v.x, v.y, v.site)
    const chaty = gen.houses(v)
    add('chaty', chaty.length, ...chaty.flatMap(h => [h.x, h.y]))
  }
  for (const d of gen.depositsIn(-r, -r, r, r)) add('zloza', d.x, d.y, d.site, text(d.resource))
  for (const s of gen.sightsIn(-r, -r, r, r)) add('cuda', s.x, s.y, s.size, text(s.id), text(s.name))
  return out
}
