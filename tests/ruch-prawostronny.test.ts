import {describe, expect, it} from 'vitest'
import type {Station, Train} from '../src/server/types.ts'
import {countDirs, type Dir, DX, DY, type Point} from '../src/shared/geo.ts'
import {headTile} from '../src/shared/motion.ts'
import {type PlanPary, planujPare, ROZJAZD_KOLEI, type Semafor, semaforyPary, wycen, znakiPary} from '../src/shared/pary.ts'
import {naPrzeciw} from '../src/shared/przystanki.ts'
import {ZNAK_COST} from '../src/shared/strzalki.ts'
import {Terrain} from '../src/shared/worldgen.ts'
import {Plac} from './plac.ts'

// „Dwa tory” od razu dostają znaki kierunku: pociągi jeżdżą prawym torem i nie spotykają się nos w nos

const X = 3000
const Y = 3000
const LIMITS = {tunnels: true}
const nigdy = (): boolean => false

function plac(): Plac {
  const g = new Plac()
  g.world.kind = () => Terrain.GRASS
  g.world.gen.height = () => 0
  return g
}
const planuj = (g: Plac, od: number, po: number): PlanPary =>
  planujPare(
    g.world,
    {x: X + od, y: Y},
    {x: X + po, y: Y},
    {layer: 'rail', limits: LIMITS, nad: null, laczy: true, osobno: () => true, rozjazd: ROZJAZD_KOLEI},
    true
  )!
/** Kładzie parę tak, jak robi to klient: tory, semafory i znaki, wszystko zwykłymi czynnościami */
function poloz(g: Plac, plan: PlanPary): Semafor[] {
  const [semafory, znaki] = [semaforyPary(g.world, 'rail', plan), znakiPary(g.world, 'rail', plan, nigdy, nigdy)]
  const blisko = (q: Point): void => g.put(g.p, q.x, q.y + 1)
  for (const {path} of wycen(g.world, 'rail', plan.tory, LIMITS).nowe) {
    for (let i = 0; i < path.length - 1; i += 40) {
      const part = path.slice(i, i + 41)
      blisko(part[part.length >> 1]!)
      g.do(g.p, {t: 'tor', layer: 'rail', path: part.map(q => [q.x, q.y])})
    }
  }
  for (const s of semafory) {
    blisko(s)
    g.do(g.p, {t: 'semafor', ...s})
  }
  for (const s of znaki) {
    blisko(s)
    g.do(g.p, {t: 'semafor', ...s, strzalka: true, sama: true})
  }
  return znaki
}
const stacja = (g: Plac, x: number, y = Y): Station => {
  g.put(g.p, X + x, y + 2)
  return g.world.stations.get(g.do(g.p, {t: 'stacja', layer: 'rail', x: X + x, y}).id!)!
}

describe('znaki kierunku przy dwóch torach', () => {
  it('po jednym na tor, każdy w swoją stronę, a na ślepych końcach żadnego', () => {
    const g = plac()
    const plan = planuj(g, 0, 90)
    const przed = g.p.money
    const znaki = poloz(g, plan)
    const [prawy] = plan.strony!
    expect(znaki).toHaveLength(2)
    for (const z of znaki) {
      expect(z.dir).toBe(prawy.some(q => q.x === z.x && q.y === z.y) ? 2 : 6)
      expect(countDirs(g.world.rail(z.x, z.y))).toBe(2)
    }
    expect(przed - g.p.money).toBeGreaterThan(2 * ZNAK_COST)
    // Przy samym końcu zawraca się na obu torach
    expect(g.world.zakaz('rail', X + 2, Y, 6)).toBeNull()
  })

  it('stary tor zostaje dwukierunkowy, a znak dostaje tylko ten, który przybył', () => {
    const g = plac()
    g.tor([
      [0, 0],
      [90, 0]
    ])
    const plan = planuj(g, 0, 90)
    const znaki = poloz(g, plan)
    expect(znaki).toHaveLength(1)
    expect(znaki[0]!.y).not.toBe(Y)
  })

  it('przedłużana para dostaje znaki na nowym kawałku i nie pyta o stary', () => {
    const g = plac()
    poloz(g, planuj(g, 0, 60))
    const dalej = planuj(g, 60, 120)
    const znaki = znakiPary(g.world, 'rail', dalej, nigdy, nigdy)
    expect(znaki).toHaveLength(2)
    for (const z of znaki) expect(z.x).toBeGreaterThan(X + 60)
    poloz(g, dalej)
  })

  it('trzy pociągi jeżdżą prawą stroną i żaden nie utyka nos w nos', () => {
    const g = plac()
    const plan = planuj(g, 0, 120)
    poloz(g, plan)
    const [a, b] = [stacja(g, 4), stacja(g, 116)]
    const pociagi = [20, 50, 80].map((x, i) => {
      const t = g.pociag('sa133', x, plan.strony![0][0]!.y - Y, {name: `P${i}`})
      g.zatrudnij(t, [a, b], 'wahadlo')
      return t
    })
    const [prawy, lewy] = plan.strony!
    const byl = new Map<Train, number>()
    let przyjazdow = 0
    g.run(600, () => {
      for (const t of pociagi) {
        if (byl.get(t) !== t.next) przyjazdow++
        byl.set(t, t.next)
        const {x, y} = headTile(t.motion)
        if (x < X + 20 || x > X + 100 || t.motion.v < 1) continue
        const d = t.motion.dirs[t.motion.seg] ?? (2 as Dir)
        if (DX[d]) expect(y).toBe((DX[d] > 0 ? prawy : lewy).find(q => q.x === x)!.y)
        expect(DY[d]).toBe(0)
      }
    })
    // Bez znaków i drugich przejazdów na końcach było ich na tej samej parze o połowę mniej
    expect(przyjazdow).toBeGreaterThan(95)
  })

  it('peron tylko przy jednym torze zdejmuje z niego znak, oddaje pieniądze i kurs daje się ułożyć', () => {
    const g = plac()
    const plan = planuj(g, 0, 120)
    poloz(g, plan)
    const [a, c] = [stacja(g, 4), stacja(g, 116)]
    expect(g.world.strzalki.size).toBe(2)
    const b = stacja(g, 60)
    expect(naPrzeciw(g.world, b)).toBeNull()
    expect(g.world.strzalki.size).toBe(1)
    expect([...g.world.strzalki][0]!.y).not.toBe(b.y)

    const t = g.pociag('sa133', 20)
    g.zatrudnij(t, [a, b, c], 'wahadlo')
    expect(g.run(300, () => t.next === 1 && t.wstecz === true)).toBe(true)
  })

  it('znaku postawionego ręcznie peron nie rusza', () => {
    const g = plac()
    const plan = planuj(g, 0, 120)
    const znaki = znakiPary(g.world, 'rail', plan, nigdy, nigdy)
    for (const t of plan.tory) g.tor(t.path.map(q => [q.x - X, q.y - Y] as const))
    for (const s of znaki) {
      g.put(g.p, s.x, s.y + 1)
      g.do(g.p, {t: 'semafor', ...s, strzalka: true})
    }
    stacja(g, 58)
    expect(g.world.strzalki.size).toBe(2)
  })
})
