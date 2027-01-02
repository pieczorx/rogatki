import {describe, expect, it} from 'vitest'
import type {Building, Station} from '../src/server/types.ts'
import {GOODS} from '../src/shared/catalog/types.ts'
import {przySciane, ulozTasme} from '../src/shared/tasmy.ts'
import {polaBudynku, polaRampy} from '../src/shared/transport.ts'
import {Terrain} from '../src/shared/worldgen.ts'
import {Kraina, X, Y} from './surowce-pomoc.ts'

/** Dwie rampy przy jednym torze i taśma, która odwozi rudę z drugiej z powrotem na pierwszą */
function petla(): {g: Kraina; a: Station; b: Station} {
  const g = new Kraina()
  g.dopinaj = false
  g.world.kind = () => Terrain.GRASS
  g.world.gen.height = () => 0
  g.put(g.p, X + 20, Y + 3)
  g.tor([
    [0, 0],
    [60, 0]
  ])
  const [a, b] = [g.stop('A', 15), g.stop('B', 35)]
  return {g, a, b}
}
const pola = (k: Building | Station): {x: number; y: number}[] => ('stock' in k ? polaBudynku(k) : polaRampy(k))
function tasma(g: Kraina, z: Building | Station, cel: Building | Station): void {
  const path = ulozTasme(g.world, g.p.id, przySciane(g.world, g.p.id, pola(z)), przySciane(g.world, g.p.id, pola(cel)))!
  g.do(g.p, {t: 'tasma', path: path.map(q => [q.x, q.y]), z: z.id, do: cel.id})
  for (const one of g.do(g.p, {t: 'transport', id: z.id}).transport!.bramki)
    if (one.dokad.some(m => m.id === cel.id))
      g.do(g.p, {
        t: 'bramka',
        x: one.x,
        y: one.y,
        dir: one.bramka.dir,
        ustaw: {...(one.bramka.we && {we: one.bramka.we}), wy: {towary: ['ruda']}}
      })
}
const ruda = (b: Building | Station): number => ('stock' in b ? b.stock.ruda : b.cargo.ruda) ?? 0

describe('ten sam towar wożony w kółko', () => {
  it('zakład płaci za sztukę raz, choć taśma odwozi rudę i pociąg wiezie ją znowu', () => {
    const {g, a, b} = petla()
    const huta = g.budynek('huta', 36, 4)
    huta.staff = 0
    // Huta jest podłączona, więc pociąg ma dla kogo wozić, ale do środka nic nie wchodzi
    g.do(g.p, {t: 'tragarze', z: b.id, do: huta.id, ile: 1, towary: null, zostaw: 20_000})
    tasma(g, b, a)
    a.cargo.ruda = 200
    const t = g.towarowy(15)
    g.zatrudnij(t, [a, b])
    const przed = g.p.stats.towary ?? 0
    let naB = 0
    let bylo = 0
    g.run(600, () => {
      const jest = ruda(b)
      if (jest > bylo) naB += jest - bylo
      bylo = jest
    })
    expect(g.razem('ruda')).toBe(200)
    // Ruda naprawdę krążyła, a zapłata i punkty były za dwieście sztuk
    expect(naB).toBeGreaterThan(400)
    expect((g.p.stats.towary ?? 0) - przed).toBeLessThanOrEqual(200)
    expect(t.earned).toBeLessThan(200 * GOODS.ruda.price * 2)
  })

  it('punkty za dowóz do własnego magazynu też są raz', () => {
    const {g, a, b} = petla()
    const hala = g.budynek('hala-magazyn', 36, 4)
    tasma(g, b, hala)
    tasma(g, hala, a)
    a.cargo.ruda = 200
    const t = g.towarowy(15)
    g.zatrudnij(t, [a, b])
    const przed = g.p.stats.towary ?? 0
    g.run(600)
    expect(g.razem('ruda')).toBe(200)
    expect((g.p.stats.towary ?? 0) - przed).toBeLessThanOrEqual(200)
    expect((g.p.stats.towary ?? 0) - przed).toBeGreaterThan(0)
  })
})
