import {describe, expect, it} from 'vitest'
import type {Player} from '../src/server/types.ts'
import {wiaduktType} from '../src/shared/catalog/wiadukty.ts'
import {ROADS} from '../src/shared/drogi.ts'
import {type Dir, DX, DY, hasDir, opposite, type Point, tileKey} from '../src/shared/geo.ts'
import {say} from '../src/shared/i18n/tlumacz.ts'
import {czytaj, PRZEKROJE} from '../src/shared/pasy.ts'
import {planujDroge, planujWezel} from '../src/shared/ukladanie.ts'
import {polaWiaduktu, type Wiadukt, zastawia} from '../src/shared/wiadukty.ts'
import {nadPolami, type Wezel} from '../src/shared/wezly.ts'
import {Terrain} from '../src/shared/worldgen.ts'
import {plotAt} from '../src/shared/ziemia.ts'
import {TestGame} from './pomoc.ts'

const kind = (key: string): number => ROADS.find(r => r.key === key)!.id
const przekroj = (key: string): number => PRZEKROJE.find(p => p.key === key)!.id
const odcinek = (x: number, y: number, d: Dir, n: number): Point[] =>
  Array.from({length: n}, (_, i) => ({x: x + DX[d] * i, y: y + DY[d] * i}))
const para = (path: readonly Point[]): [number, number][] => path.map(q => [q.x, q.y])

/** Płaska łąka bez niczego */
function laka(): {g: TestGame; p: Player; x: number; y: number} {
  const g = new TestGame()
  const w = g.world
  w.kind = () => Terrain.GRASS
  w.gen.height = () => 0
  w.blocked = (x, y) => w.occupied.has(tileKey(x, y)) || zastawia(w.wiadukt(x, y), w.road(x, y))
  for (let x = 90; x < 190; x++) for (let y = 50; y < 150; y++) if (w.road(x, y)) w.setTile('road', x, y, 0)
  const p = g.join('ala')
  Object.assign(p, {money: 1e9, level: 60})
  g.put(p, 140, 100)
  return {g, p, x: 140, y: 100}
}

describe('estakada nad cudzymi torami', () => {
  const estakada = (x: number, y: number, n: number, owner: number): Wezel => ({
    id: 0,
    type: 'estakada',
    x,
    y,
    turn: 0,
    n,
    przekroj: przekroj('2+2-bariera'),
    kind: kind('autostrada'),
    owner
  })

  it('przechodzi nad cudzym pasem torów bez kupowania ziemi, na której leżą', () => {
    const {g, p, x, y} = laka()
    const ola = g.join('ola')
    Object.assign(ola, {money: 1e9, level: 60})
    g.put(ola, x, y)
    for (const i of [0, 1]) g.do(ola, {t: 'tor', layer: 'rail', path: para(odcinek(x + i, y - 12, 4, 24))})
    const pas = [0, 1].map(i => plotAt(x + i, y))
    for (const plot of pas) expect(g.world.parcel(plot)?.owner).toBe(ola.id)
    const w = estakada(x - 9, y, 20, p.id)
    const plan = planujWezel(g.world, w, p.id)
    expect(plan.error).toBeNull()
    // Pole obok torów, ale na tej samej cudzej działce, też nie jest do kupienia
    expect(nadPolami(w).some(q => pas.includes(plotAt(q.x, q.y)) && !g.world.rail(q.x, q.y))).toBe(true)
    expect(plan.pola.some(q => pas.includes(plotAt(q.x, q.y)))).toBe(false)
    g.do(p, {t: 'wezel', type: w.type, x: w.x, y: w.y, turn: 0, n: w.n, przekroj: w.przekroj, kind: w.kind})
    for (const plot of pas) expect(g.world.parcel(plot)?.owner).toBe(ola.id)
    // Najazd dalej potrzebuje własnej ziemi
    const obok = planujWezel(g.world, estakada(x + 3, y + 8, 20, p.id), p.id)
    expect(obok.pola.some(q => plotAt(q.x, q.y) === plotAt(x + 3, y + 8))).toBe(true)
  })

  it('cudza działka bez toru dalej nie daje przejść górą', () => {
    const {g, p, x, y} = laka()
    const ola = g.join('ola')
    Object.assign(ola, {money: 1e9, level: 60})
    g.put(ola, x, y)
    g.do(ola, {t: 'kup-dzialke', plot: plotAt(x, y), price: 1e6})
    expect(g.world.parcel(plotAt(x, y))?.owner).toBe(ola.id)
    const w = estakada(x - 9, y, 20, p.id)
    expect(planujWezel(g.world, w, p.id).pola.some(q => plotAt(q.x, q.y) === plotAt(x, y))).toBe(true)
  })
})

describe('koniec wiaduktu i droga przed nim', () => {
  const asfalt = kind('asfalt')
  const {rampa} = wiaduktType('krata')
  /** Wiadukt z zachodu na wschód nad torem i to, co ma stać przed jego wschodnim końcem */
  function most(przed: (at: {g: TestGame; p: Player; konec: Point}) => void): {g: TestGame; p: Player; w: Wiadukt; konec: Point; x: number; y: number} {
    const at = laka()
    const {g, p, x, y} = at
    g.do(p, {t: 'tor', layer: 'rail', path: para(odcinek(x, y - 12, 4, 24))})
    const konec = {x: x + rampa, y}
    przed({g, p, konec})
    g.do(p, {t: 'wiadukt', type: 'krata', x: x - rampa, y, dir: 2, n: 2 * rampa + 1})
    return {...at, w: [...g.world.wiadukty.all.values()][0]!, konec}
  }
  const jezdnia = ({g, p, w}: Pick<ReturnType<typeof most>, 'g' | 'p' | 'w'>): void =>
    g.do(p, {t: 'droga', path: para([{x: w.x - 1, y: w.y}, ...polaWiaduktu(w)]), kind: asfalt}) as never
  const polaczony = (g: TestGame, {x, y}: Point): boolean => hasDir(g.world.road(x, y), 2) && hasDir(g.world.road(x + 1, y), opposite(2))

  it('do szerokiej alei biegnącej w poprzek dochodzi skrzyżowaniem', () => {
    const at = most(({g, p, konec}) =>
      g.do(p, {t: 'droga', path: para(odcinek(konec.x + 2, konec.y - 8, 4, 17)), kind: asfalt, przekroj: przekroj('2+2')})
    )
    jezdnia(at)
    expect(polaczony(at.g, at.konec)).toBe(true)
    expect(czytaj(at.g.world.pasy(at.konec.x + 1, at.konec.y))?.rola).toBe('skrzyzowanie')
    const ramiona = at.g.world.mapa.ziemia(at.konec.x + 1, at.konec.y)!.ramiona!
    expect(ramiona.map(r => r.d).toSorted()).toEqual([0, 4, 6])
    expect(ramiona.find(r => r.d === 6)!.wloty).toHaveLength(1)
  })

  it('aleja idąca na wprost schodzi się do wiaduktu klinem', () => {
    const at = most(({g, p, konec}) =>
      g.do(p, {t: 'droga', path: para(odcinek(konec.x + 1, konec.y, 2, 9)), kind: asfalt, przekroj: przekroj('2+2')})
    )
    jezdnia(at)
    expect(polaczony(at.g, at.konec)).toBe(true)
    expect(czytaj(at.g.world.pasy(at.konec.x + 1, at.konec.y))?.rola).toBe('prosta')
  })

  it('łączy się też z drogą, która przed nim skręca na skos', () => {
    const at = most(({g, p, konec}) =>
      g.do(p, {
        t: 'droga',
        path: para([...odcinek(konec.x + 1, konec.y, 3, 5)]),
        kind: asfalt
      })
    )
    jezdnia(at)
    expect(polaczony(at.g, at.konec)).toBe(true)
  })

  it('do gotowego wiaduktu z jezdnią da się dociągnąć drogę także z drugiej strony', () => {
    const at = most(() => undefined)
    jezdnia(at)
    const {g, p, konec} = at
    const przed = g.world.surface(konec.x, konec.y)
    // Lepsza nawierzchnia dojazdu nie rusza jezdni na wiadukcie, bo tę zna jego obiekt
    g.do(p, {t: 'droga', path: para(odcinek(konec.x + 8, konec.y, 6, 9)), kind: kind('ekspresowka')})
    expect(polaczony(g, konec)).toBe(true)
    expect(g.world.surface(konec.x, konec.y)).toBe(przed)
  })

  it('droga położona w poprzek tuż za gotowym wiaduktem podłącza się sama', () => {
    const at = most(() => undefined)
    jezdnia(at)
    const path = odcinek(at.konec.x + 1, at.konec.y - 6, 4, 13)
    at.g.do(at.p, {t: 'droga', path: para(path), kind: asfalt})
    expect(polaczony(at.g, at.konec)).toBe(true)
  })

  it('gdy się nie da, plan pokazuje pole i mówi dlaczego', () => {
    // Autostrada przed wiaduktem biegnie na skos, a do niej nic nie dochodzi z boku
    const at = most(({g, p, konec}) => {
      const start = {x: konec.x, y: konec.y - 8}
      const skos = odcinek(start.x + 6, start.y, 3, 16)
      g.do(p, {
        t: 'droga',
        path: para([...odcinek(start.x, start.y, 2, 6), ...skos, ...odcinek(skos.at(-1)!.x + 1, skos.at(-1)!.y, 2, 6)]),
        kind: kind('autostrada'),
        przekroj: przekroj('2+2-bariera')
      })
      expect(g.world.road(konec.x + 1, konec.y)).toBe(0)
    })
    const {g, p, w, konec} = at
    const z = Array.from({length: 24}, (_, i) => i + 1).find(i => g.world.road(konec.x + i, konec.y))!
    // Skos leży dalej, więc jego pole przenosi się tuż za koniec rampy
    const pole = {x: konec.x + z, y: konec.y}
    const code = g.world.pasy(pole.x, pole.y)
    g.world.setTile('road', konec.x + 1, konec.y, g.world.road(pole.x, pole.y))
    g.world.setPasy(konec.x + 1, konec.y, code)
    const zly = planujDroge(g.world, [{x: w.x - 1, y: w.y}, ...polaWiaduktu(w)], asfalt, 0, p.id)
    expect(zly.error).toBeNull()
    expect(zly.urwane).toHaveLength(1)
    expect(zly.urwane[0]).toMatchObject({koniec: konec, d: 2, at: {x: konec.x + 1, y: konec.y}})
    expect(say(zly.urwane[0]!.text)).toContain('na skos')
  })
})
