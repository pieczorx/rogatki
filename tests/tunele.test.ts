import {beforeEach, describe, expect, it} from 'vitest'
import type {Player} from '../src/server/types.ts'
import {ROADS} from '../src/shared/drogi.ts'
import {tileKey} from '../src/shared/geo.ts'
import {naWierzchu} from '../src/shared/gory.ts'
import {footing} from '../src/shared/jazda.ts'
import {czytaj, PRZEKROJE} from '../src/shared/pasy.ts'
import {drillCost} from '../src/shared/rail.ts'
import {szerokaRura, wScianieTunelu} from '../src/shared/tunele.ts'
import {cenaPola, planujDroge} from '../src/shared/ukladanie.ts'
import {Terrain} from '../src/shared/worldgen.ts'
import {TestGame} from './pomoc.ts'

// Szeroka droga pod górą: jeden tunel na całą jezdnię, także tam, gdzie skała zaczyna się nierówno

const O = {x: 140, y: 100}
const kindOf = (key: string): number => ROADS.find(r => r.key === key)!.id
const przekroj = (key: string): number => PRZEKROJE.find(p => p.key === key)!.id
let g: TestGame
let p: Player
/** Skała w polach liczonych od O */
let skala: (x: number, y: number) => boolean

beforeEach(() => {
  g = new TestGame()
  p = g.join('ala')
  const w = g.world
  // Z lewej góra zaczyna się o pole później niż z prawej
  skala = (x, y) => y > -12 && y < 12 && x >= (y > 0 ? 5 : 6) && x < 12
  w.kind = (x, y) => (skala(x - O.x, y - O.y) ? Terrain.MOUNTAIN : Terrain.GRASS)
  w.gen.height = () => 0
  w.deposits.clear()
  w.towns.clear()
  w.plots.clear()
  for (const b of Array.from(w.buildings.values())) w.removeBuilding(b)
  for (let x = O.x - 40; x < O.x + 60; x++)
    for (let y = O.y - 40; y < O.y + 40; y++) {
      for (const warstwa of ['road', 'rail', 'tram'] as const) if (w[warstwa](x, y)) w.setTile(warstwa, x, y, 0)
      w.occupied.delete(tileKey(x, y))
    }
  w.blocked = (x, y) => w.occupied.has(tileKey(x, y))
  Object.assign(p, {level: 60, money: 1e9})
  g.put(p, O.x + 2, O.y - 3)
})

const trasa = (...pola: [number, number][]): [number, number][] => {
  const out: [number, number][] = [pola[0]!]
  for (const [tx, ty] of pola.slice(1)) {
    let [x, y] = out.at(-1)!
    while (x !== tx || y !== ty) out.push([(x += Math.sign(tx - x)), (y += Math.sign(ty - y))])
  }
  return out.map(([x, y]) => [O.x + x, O.y + y])
}
const poloz = (key: string, road: string, ...pola: [number, number][]): void =>
  void g.do(p, {t: 'droga', path: trasa(...pola), kind: kindOf(road), przekroj: przekroj(key)})
const powod = (key: string, road: string, ...pola: [number, number][]): string =>
  g.refusal(p, {t: 'droga', path: trasa(...pola), kind: kindOf(road), przekroj: przekroj(key)})
/** Pola drogi w tym miejscu, od lewej */
const wPoprzek = (x: number): number[] =>
  Array.from({length: 13}, (_, i) => i - 6).filter(y => g.world.pasy(O.x + x, O.y + y) !== 0)

describe('szeroka droga przez górę', () => {
  it('każdy szeroki przekrój przebija się prosto przez skałę, a gracz płaci za skucie każdego pola', () => {
    for (const q of PRZEKROJE.filter(k => k.wide > 1 || k.half > 0.29)) {
      const y = -5
      const road = q.roads.includes('asfalt') ? 'asfalt' : q.roads.at(-1)!
      const plan = planujDroge(
        g.world,
        trasa([0, y], [18, y]).map(([a, b]) => ({x: a, y: b})),
        kindOf(road),
        q.id,
        p.id
      )
      expect(plan.error, q.key).toBeNull()
      const podGora = plan.zmiany.filter(z => skala(z.x - O.x, z.y - O.y))
      expect(podGora.length, q.key).toBeGreaterThanOrEqual(6 * q.wide)
      expect(plan.cost, q.key).toBeGreaterThanOrEqual(
        plan.zmiany.reduce((sum, z) => sum + cenaPola(z.surface, z.pasy), 0) + podGora.length * drillCost(Terrain.MOUNTAIN)
      )
    }
  })

  it('zakrętu, skrzyżowania ani skosu w skale nie będzie, i gra mówi, co zrobić', () => {
    expect(powod('2+2', 'asfalt', [0, 2], [8, 2], [8, 9])).toMatch(/biegnie tylko prosto/)
    poloz('2+2', 'asfalt', [0, 2], [18, 2])
    expect(powod('2+2', 'asfalt', [8, -8], [8, 9])).toMatch(/biegnie tylko prosto|tunel/)
  })

  it('pod dachem jest cały plaster, gdy choć jedno pole leży w skale, a wąska droga dalej ma zwykłą rurę', () => {
    poloz('2+2-bariera', 'autostrada', [0, 0], [18, 0])
    const [a, b] = wPoprzek(5) as [number, number]
    expect([skala(5, a), skala(5, b)]).toEqual([false, true])
    for (const y of [a, b]) {
      expect(szerokaRura(g.world, O.x + 5, O.y + y)?.przekroj.key).toBe('2+2-bariera')
      expect(szerokaRura(g.world, O.x + 4, O.y + y)).toBeNull()
      expect(szerokaRura(g.world, O.x + 12, O.y + y)).toBeNull()
    }
    g.do(p, {t: 'droga', path: trasa([0, -8], [18, -8]), kind: kindOf('asfalt')})
    expect(g.world.road(O.x + 8, O.y - 8)).not.toBe(0)
    expect(szerokaRura(g.world, O.x + 8, O.y - 8)).toBeNull()
  })

  it('krótka szczelina między skałami zostaje pod dachem, a długa nie', () => {
    const stara = skala
    skala = (x, y) => stara(x, y) && x !== 8
    poloz('2+2', 'asfalt', [0, 3], [18, 3])
    const y = wPoprzek(8)[0]!
    expect(szerokaRura(g.world, O.x + 8, O.y + y)).not.toBeNull()
    skala = (x, y) => stara(x, y) && (x < 6 || x > 9)
    for (const x of [7, 8]) expect(szerokaRura(g.world, O.x + x, O.y + y)).toBeNull()
  })
})

describe('w środku szerokiego tunelu', () => {
  it('zmienia się pas, nie wychodząc na szczyt, a ściana trzyma po obu stronach', () => {
    poloz('2+2-bariera', 'autostrada', [0, 0], [18, 0])
    const w = g.world
    const [a, b] = wPoprzek(5) as [number, number]
    // Z pola na łące na pole w skale, i z powrotem, cały czas pod dachem
    expect(naWierzchu(w, O.x + 5, O.y + a, false, O.x + 5, O.y + b)).toBe(false)
    expect(naWierzchu(w, O.x + 5, O.y + a, false, O.x + 6, O.y + b)).toBe(false)
    // Kto podchodzi z boku, ten się wspina
    expect(naWierzchu(w, O.x + 8, O.y + b + 1, true, O.x + 8, O.y + b)).toBe(true)
    for (const x of [5.5, 8.5]) {
      expect(footing(w, O.x + x, O.y + a + 0.5)).toBe('jedzie')
      expect(footing(w, O.x + x, O.y + a + 1)).toBe('jedzie')
      expect(footing(w, O.x + x, O.y + a + 0.02)).toBe('stop')
      expect(footing(w, O.x + x, O.y + b + 0.98)).toBe('stop')
    }
    // Przed górą nie ma żadnej ściany
    expect(wScianieTunelu(w, O.x + 2.5, O.y + a + 0.01)).toBe(false)
  })

  it('pasy pod górą biegną tak samo jak na łące', () => {
    poloz('3+3', 'asfalt', [0, 2], [18, 2])
    for (const y of wPoprzek(2)) expect(g.world.pasy(O.x + 8, O.y + y)).toBe(g.world.pasy(O.x + 2, O.y + y))
    expect(czytaj(g.world.pasy(O.x + 8, O.y + wPoprzek(8)[0]!))?.rola).toBe('prosta')
  })
})
