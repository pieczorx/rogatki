import {describe, expect, it} from 'vitest'
import {Store} from '../src/server/store.ts'
import type {Player} from '../src/server/types.ts'
import {BRIDGES} from '../src/shared/catalog/mosty.ts'
import {cenaWiaduktu, WIADUKT_LIST, wiaduktType} from '../src/shared/catalog/wiadukty.ts'
import {footAt, ROADS, roadType} from '../src/shared/drogi.ts'
import {bit, type Dir, DX, DY, type Point} from '../src/shared/geo.ts'
import {type Msg, say} from '../src/shared/i18n/tlumacz.ts'
import {footing} from '../src/shared/jazda.ts'
import {dopasujWiadukt, planujWiadukt, wPoprzek} from '../src/shared/naWiadukcie.ts'
import {doKoncow, tileCost, trackSteps} from '../src/shared/rail.ts'
import {polaWiaduktu, type Wiadukt, wysokosc} from '../src/shared/wiadukty.ts'
import {naWiadukcie, WYSOKO} from '../src/shared/wezly.ts'
import {isBuildable, Terrain} from '../src/shared/worldgen.ts'
import {TestGame} from './pomoc.ts'

const EW = bit(2) | bit(6)
const NS = bit(0) | bit(4)
const kind = (key: string): number => ROADS.find(r => r.key === key)!.id
const odcinek = (x: number, y: number, d: Dir, n: number): Point[] =>
  Array.from({length: n}, (_, i) => ({x: x + DX[d] * i, y: y + DY[d] * i}))
const para = (path: readonly Point[]): [number, number][] => path.map(q => [q.x, q.y])

/** Pusty prostokąt, którego najwyższy róg nie wystaje ponad `most`, a przy `stok` choć jedno pole leży na zboczu */
function miejsce(g: TestGame, w: number, h: number, ok = (x: number, y: number): boolean => g.world.stok(x, y) === 0): Point {
  const home = g.world.towns.get(g.world.spawnTown!)!
  const v = g.world
  const wolne = (x: number, y: number): boolean => isBuildable(v.kind(x, y)) && !v.blocked(x, y) && !v.road(x, y) && ok(x, y)
  for (let r = 0; r < 200; r++)
    for (let i = 0; i < 48; i++) {
      const x = Math.round(home.x + Math.cos((i / 48) * 6.283) * r * 4)
      const y = Math.round(home.y + Math.sin((i / 48) * 6.283) * r * 4)
      let good = true
      for (let dx = 0; dx < w && good; dx++) for (let dy = 0; dy < h && good; dy++) good = wolne(x + dx, y + dy)
      if (good) return {x, y}
    }
  throw new Error('Nigdzie nie ma takiego miejsca')
}

interface Plac {
  g: TestGame
  p: Player
  /** Pole, na którym krzyżują się osie placu */
  x: number
  y: number
}
/** Łąka 40 na 24 z torem z północy na południe przez sam środek */
function plac(tor: 'rail' | 'tram' | 'droga' | null = 'rail', store?: Store): Plac {
  const g = new TestGame(store)
  const p = g.join('ala')
  Object.assign(p, {level: 30, money: 1e8})
  const o = miejsce(g, 40, 24)
  const [x, y] = [o.x + 20, o.y + 12]
  g.put(p, x, y)
  const path = para(odcinek(x, o.y, 4, 24))
  if (tor === 'droga') g.do(p, {t: 'droga', path, kind: kind('asfalt')})
  else if (tor) g.do(p, {t: 'tor', layer: tor, path})
  return {g, p, x, y}
}
const wiadukt = (g: TestGame): Wiadukt => [...g.world.wiadukty.all.values()][0]!
/** Wiadukt z zachodu na wschód, który przeskakuje jedno pole w środku placu */
function nad({g, p, x, y}: Plac, type = 'krata', wiecej = 0): Wiadukt {
  const {rampa} = wiaduktType(type)
  g.do(p, {t: 'wiadukt', type, x: x - rampa, y, dir: 2, n: 2 * rampa + 1 + wiecej})
  return wiadukt(g)
}

describe('wiadukt z menu mostów', () => {
  it('staje pusty nad torem, kosztuje tyle co w katalogu, a burzony oddaje połowę', () => {
    const at = plac()
    const {g, p, x, y} = at
    const przed = p.money
    const w = nad(at)
    const cena = cenaWiaduktu(wiaduktType('krata'), 13)
    expect(w).toMatchObject({layer: null, n: 13, owner: p.id})
    expect(przed - p.money).toBeGreaterThanOrEqual(cena)
    expect(g.world.rail(x, y)).toBe(NS)
    expect(g.world.blocked(x - 3, y)).toBe(true)
    expect(g.world.blocked(x, y)).toBe(false)
    const potem = p.money
    g.do(p, {t: 'zburz-wiadukt', id: w.id})
    expect(p.money - potem).toBe(Math.round(cena * 0.5))
    expect(g.world.wiadukty.all.size).toBe(0)
    expect(g.world.blocked(x - 3, y)).toBe(false)
  })

  it.each(['rail', 'tram'] as const)('po pustym biegnie potem %s, a tor pod spodem o tym nie wie', layer => {
    const at = plac()
    const {g, p, x, y} = at
    const w = nad(at)
    const przed = p.money
    const path = odcinek(x - 12, y, 2, 25)
    g.do(p, {t: 'tor', layer, path: para(path)})
    expect(wiadukt(g).layer).toBe(layer)
    expect(g.world.mask(layer, x, y, 2)).toBe(EW)
    expect(g.world.naZiemi('rail', x, y)).toBe(NS)
    // Płaci się za szyny, jak na ziemi, a nie drugi raz za wiadukt
    const szyny = tileCost(Terrain.GRASS, layer) * 25
    expect(przed - p.money).toBeGreaterThanOrEqual(szyny)
    expect(przed - p.money).toBeLessThan(cenaWiaduktu(wiaduktType('krata'), 13) / 2)
    expect(g.game.network.route(layer, path[0]!, null, path.at(-1)!, false)).toHaveLength(24)
    // Najpierw schodzi tor, a wiadukt czeka na następny
    expect(g.refusal(p, {t: 'zburz-wiadukt', id: w.id})).toContain('Najpierw zdejmij')
    g.do(p, {t: 'zburz-tor', layer, tiles: [[x - 3, y]]})
    expect(wiadukt(g).layer).toBeNull()
    expect(g.world.rail(x, y)).toBe(NS)
    g.do(p, {t: 'zburz-wiadukt', id: w.id})
    expect(g.world.wiadukty.all.size).toBe(0)
  })

  it('wchodzi się na niego od końca do końca, a wskazać można dowolne pole', () => {
    const at = plac()
    const {g, p, x, y} = at
    const w = nad(at)
    const [a, b] = [polaWiaduktu(w)[0]!, polaWiaduktu(w).at(-1)!]
    expect(g.refusal(p, {t: 'tor', layer: 'rail', path: para(odcinek(x - 12, y, 2, 12))})).toContain('od końca do końca')
    expect(doKoncow(g.world, 'rail', {x: x - 12, y}, {x: x - 2, y})).toEqual([{x: x - 12, y}, b])
    expect(doKoncow(g.world, 'rail', {x: x + 2, y}, {x: x - 12, y})).toEqual([b, {x: x - 12, y}])
    expect(doKoncow(g.world, 'rail', {x: x - 5, y}, {x: x + 3, y})).toEqual([a, b])
    // Pod przęsłem idzie się w poprzek, więc tego nikt nie przestawia
    expect(doKoncow(g.world, 'droga', {x: x + 0, y: y - 5}, {x, y})).toEqual([
      {x, y: y - 5},
      {x, y}
    ])
    const path = trackSteps(g.world, 'rail', {x: x - 12, y}, b, {tunnels: true})
    expect(path).not.toBeNull()
  })

  it('podnosi tor, który już leży, a to, co go przecina, zostawia na dole', () => {
    const at = plac()
    const {g, p, x, y} = at
    g.do(p, {t: 'tor', layer: 'rail', path: para(odcinek(x - 15, y, 2, 31)), drut: true})
    expect(g.world.rail(x, y)).toBe(EW | NS)
    const w = nad(at)
    expect(w.layer).toBe('rail')
    expect(g.world.naZiemi('rail', x, y)).toBe(NS)
    expect(g.world.mask('rail', x, y, 2)).toBe(EW)
    expect(g.game.network.route('rail', {x: x - 15, y}, null, {x: x + 15, y}, true)).toHaveLength(30)
  })

  it('przeżywa zapis i wczytanie świata razem z jezdnią', () => {
    const store = new Store(':memory:')
    const at = plac('rail', store)
    const {g, p, x, y} = at
    nad(at)
    g.do(p, {t: 'droga', path: para(odcinek(x - 10, y, 2, 21)), kind: kind('asfalt')})
    g.world.save()
    const drugi = new TestGame(store)
    expect(wiadukt(drugi)).toMatchObject({layer: 'droga', n: 13})
    expect(drugi.world.spis.na(x, y).some(naWiadukcie)).toBe(true)
    expect(drugi.world.spis.stopy(x + 0.5, y + 0.5, WYSOKO)).toBeCloseTo(WYSOKO)
  })
})

/** Czy pasami, po których jeżdżą autobusy, da się dojechać z jednego pola na drugie w tym samym wierszu */
function przejezdna(g: TestGame, od: number, to: number, y: number): boolean {
  const all = new Set(odcinek(od, y, 2, to - od + 1).flatMap(q => g.world.mapa.na(q.x, q.y).flatMap(p => p.odcinki)))
  const widziane = new Set(g.world.mapa.na(od, y).flatMap(p => p.odcinki.map(o => o.do)))
  for (let i = 0; i < 80; i++) for (const o of all) if (widziane.has(o.od)) widziane.add(o.do)
  // Pas powrotny też zaczyna się na tym polu, więc liczy się dopiero wyjazd na drugim końcu
  return g.world.mapa.na(to, y).some(p => p.odcinki.some(o => widziane.has(o.od) && widziane.has(o.do)))
}

describe('droga i chodnik po wiadukcie', () => {
  it('auto wjeżdża z ziemi na górę i zjeżdża po drugiej stronie, a pod spodem dalej biegnie tor', () => {
    const at = plac()
    const {g, p, x, y} = at
    nad(at)
    const przed = p.money
    g.do(p, {t: 'droga', path: para(odcinek(x - 10, y, 2, 21)), kind: kind('asfalt')})
    expect(przed - p.money).toBeGreaterThanOrEqual(21 * roadType(kind('asfalt')).cost)
    expect(wiadukt(g).layer).toBe('droga')
    expect(g.world.crossings.size).toBe(0)
    expect(g.world.rail(x, y)).toBe(NS)
    let z = 0
    for (let px = x - 9.5; px < x + 10; px += 0.05) {
      const py = y + 0.62
      expect(footing(g.world, px, py, z)).toBe('jedzie')
      z = g.world.spis.krok(px - 0.05, py, z, px, py, 0.3, 0.11) ?? NaN
      expect(z).toBeCloseTo(wysokosc(wiadukt(g), px - x + 6), 1)
    }
    expect(z).toBeLessThan(0.05)
    // W poprzek, dołem, przechodzi się pod przęsłem
    expect(g.world.spis.stopy(x + 0.5, y + 0.5, 0)).toBe(0)
  })

  it('autobusy i auta z tła znają pasy przez wiadukt', () => {
    const at = plac()
    const {g, p, x, y} = at
    nad(at)
    g.do(p, {t: 'droga', path: para(odcinek(x - 10, y, 2, 21)), kind: kind('asfalt')})
    expect(przejezdna(g, x - 9, x + 9, y)).toBe(true)
  })

  it.each(
    ROADS.filter(r => r.foot)
      .slice(0, 2)
      .map(r => r.key)
  )('chodnik (%s) też wchodzi na górę', key => {
    const at = plac()
    const {g, p, x, y} = at
    nad(at)
    g.do(p, {t: 'droga', path: para(odcinek(x - 10, y, 2, 21)), kind: kind(key)})
    expect(wiadukt(g).layer).toBe('droga')
    expect(footAt(g.world, x - 6, y)).toBe(true)
    let z = 0
    for (let px = x - 9.5; px < x + 10; px += 0.05) z = g.world.spis.krok(px - 0.05, y + 0.5, z, px, y + 0.5) ?? NaN
    expect(z).toBeLessThan(0.05)
  })

  it('podnosi drogę, która już leży, i nie zostawia przejazdu', () => {
    const at = plac()
    const {g, p, x, y} = at
    g.do(p, {t: 'droga', path: para(odcinek(x - 15, y, 2, 31)), kind: kind('asfalt')})
    expect(g.world.crossings.size).toBe(1)
    nad(at)
    expect(wiadukt(g).layer).toBe('droga')
    expect(g.world.crossings.size).toBe(0)
    expect(g.world.road(x, y)).toBe(0)
    expect(przejezdna(g, x - 14, x + 14, y)).toBe(true)
  })

  it('lepsza nawierzchnia podmienia starą, a cofnięcie i zburzenie oddają pusty wiadukt', () => {
    const at = plac()
    const {g, p, x, y} = at
    const w = nad(at)
    const path = para(odcinek(x - 10, y, 2, 21))
    // Ziemia pod dojazdem zostaje, więc liczy się dopiero drugi raz
    g.do(p, {t: 'droga', path, kind: kind('szutrowa')})
    g.do(p, {t: 'cofnij-droge'})
    const pusty = p.money
    g.do(p, {t: 'droga', path, kind: kind('szutrowa')})
    g.do(p, {t: 'cofnij-droge'})
    expect(p.money).toBe(pusty)
    expect(wiadukt(g).layer).toBeNull()
    g.do(p, {t: 'droga', path, kind: kind('szutrowa')})
    const [stary] = g.world.spis.na(x, y)
    g.do(p, {t: 'droga', path, kind: kind('asfalt')})
    const [nowy] = g.world.spis.na(x, y)
    expect(nowy!.id).toBe(stary!.id)
    expect(nowy!.kind).toBe(kind('asfalt'))
    g.do(p, {t: 'cofnij-droge'})
    expect(g.world.spis.na(x, y)[0]!.kind).toBe(kind('szutrowa'))
    g.do(p, {t: 'zburz-droge', tiles: [[x - 6, y]]})
    expect(wiadukt(g)).toMatchObject({id: w.id, layer: null})
    expect(g.world.road(x - 6, y)).toBe(0)
    g.do(p, {t: 'cofnij-droge'})
    expect(wiadukt(g).layer).toBe('droga')
    expect(g.world.road(x - 6, y)).toBe(EW)
  })

  it('nie wchodzi z boku, nie kończy się w połowie i nie wpycha się na tor', () => {
    const at = plac()
    const {g, p, x, y} = at
    nad(at)
    const asfalt = kind('asfalt')
    expect(g.refusal(p, {t: 'droga', path: para(odcinek(x - 4, y - 4, 4, 9)), kind: asfalt})).toContain('od końca rampy')
    expect(g.refusal(p, {t: 'droga', path: para(odcinek(x - 10, y, 2, 11)), kind: asfalt})).toContain('od końca do końca')
    const szeroka = {t: 'droga', path: para(odcinek(x - 10, y, 2, 21)), kind: kind('ekspresowka'), przekroj: 5} as const
    expect(g.refusal(p, szeroka)).toContain('zwykła droga')
    g.do(p, {t: 'tor', layer: 'rail', path: para(odcinek(x - 12, y, 2, 25))})
    expect(g.refusal(p, {t: 'droga', path: para(odcinek(x - 10, y, 2, 21)), kind: asfalt})).toContain('biegnie już tor')
  })
})

describe('odmowa mówi co i gdzie', () => {
  const plan = ({g, p}: Plac, type: string, x: number, y: number, n: number, dir: Dir = 2): {error: Msg | null; zle: Point[]} =>
    planujWiadukt(g.world, {type, x, y, dir, n}, p.id)

  it('za krótki i za długi podają, o ile pól chodzi', () => {
    const at = plac(null)
    const krotki = plan(at, 'bale', at.x - 5, at.y, 9)
    expect(say(krotki.error!)).toContain('brakuje 4 pól')
    const dlugi = plan(at, 'bale', at.x - 9, at.y, 19)
    expect(say(dlugi.error!)).toContain('o 3 pola')
    expect(dlugi.zle).toHaveLength(3)
  })

  it('na rampie wskazuje dokładnie te pola, które przeszkadzają', () => {
    const at = plac('droga')
    const {g, p, x, y} = at
    const o = plan(at, 'krata', x - 3, y, 13)
    expect(say(o.error!)).toMatch(/Rampa ma 6 pól, a na 1 z nich jest już: droga/)
    expect(o.zle).toEqual([{x, y}])
    expect(g.refusal(p, {t: 'wiadukt', type: 'krata', x: x - 3, y, dir: 2, n: 13})).toContain('droga')
    const budynek = plan({...at}, 'krata', x - 6, y, 13)
    expect(budynek.error).toBeNull()
  })

  it('kawałek toru wzdłuż wiaduktu każe dociągnąć do końców', () => {
    const at = plac()
    const {g, p, x, y} = at
    g.do(p, {t: 'tor', layer: 'rail', path: para(odcinek(x - 6, y, 2, 4))})
    const o = plan(at, 'krata', x - 6, y, 13)
    expect(say(o.error!)).toContain('Dociągnij go do obu końców')
    expect(o.zle).toEqual(odcinek(x - 6, y, 2, 4))
  })

  it('bez poziomu i za daleko nie ma o czym mówić', () => {
    const {g, p, x, y} = plac()
    p.level = 1
    expect(g.refusal(p, {t: 'wiadukt', type: 'krata', x: x - 6, y, dir: 2, n: 13})).toContain('od poziomu')
    p.level = 30
    expect(g.refusal(p, {t: 'wiadukt', type: 'nie-ma', x: x - 6, y, dir: 2, n: 13})).toContain('Nie ma takiego')
    expect(g.refusal(p, {t: 'wiadukt', type: 'krata', x: x - 6, y, dir: 3, n: 13})).toContain('Nie ma takiego')
  })

  it('dopasowuje się do przeszkody pod wskaźnikiem', () => {
    const {g, p, x, y} = plac()
    g.do(p, {t: 'tor', layer: 'rail', path: para(odcinek(x + 2, y - 10, 4, 20))})
    expect(wPoprzek(g.world, {x, y})).toBe(2)
    for (const type of WIADUKT_LIST) {
      const w = dopasujWiadukt(g.world, type, {x, y}, 2)
      expect(w.n).toBe(2 * type.rampa + 3)
      expect(w.x).toBe(x - type.rampa)
      expect(planujWiadukt(g.world, w, p.id).error).toBeNull()
    }
  })
})

describe('na zboczu', () => {
  it('stoi na łagodnym stoku, a zbyt stromy pokazuje palcem', () => {
    const g = new TestGame()
    const p = g.join('ala')
    Object.assign(p, {level: 30, money: 1e9})
    let stoi = 0
    let odmowy = 0
    const home = g.world.towns.get(g.world.spawnTown!)!
    for (let y = home.y - 200; y < home.y + 200 && stoi < 12; y += 3)
      for (let x = home.x - 200; x < home.x + 200 && stoi < 12; x += 5) {
        const pola = odcinek(x, y, 2, 15)
        const stoki = pola.map(q => g.world.stok(q.x, q.y))
        if (!stoki.some(s => s > 0.1) || pola.some(q => !isBuildable(g.world.kind(q.x, q.y)) || g.world.road(q.x, q.y))) continue
        const plan = planujWiadukt(g.world, {type: 'krata', x, y, dir: 2, n: 15}, p.id)
        if (plan.error) {
          odmowy++
          expect(plan.zle.length).toBeGreaterThan(0)
          continue
        }
        stoi++
        // Rampa zaczyna się od swojego gruntu, a nigdy pod nim
        expect(wysokosc(plan.w, 0)).toBeCloseTo(stoki[0]!, 1)
        expect(wysokosc(plan.w, 15)).toBeCloseTo(stoki.at(-1)!, 1)
      }
    expect(stoi).toBe(12)
    for (let y = home.y - 400; y < home.y + 400 && !odmowy; y += 2)
      for (let x = home.x - 400; x < home.x + 400 && !odmowy; x += 2) {
        const pola = odcinek(x, y, 2, 15)
        if (pola.some(q => !isBuildable(g.world.kind(q.x, q.y)) || g.world.road(q.x, q.y) || g.world.blocked(q.x, q.y))) continue
        const plan = planujWiadukt(g.world, {type: 'krata', x, y, dir: 2, n: 15}, p.id)
        if (!plan.error || !say(plan.error).startsWith('Za stromo')) continue
        odmowy++
        for (const q of plan.zle) expect(g.world.stok(q.x, q.y)).toBeGreaterThan(0)
      }
    expect(odmowy).toBe(1)
  })

  it('auto przejeżdża po nim od końca do końca także na stoku', () => {
    const g = new TestGame()
    const p = g.join('ala')
    Object.assign(p, {level: 30, money: 1e9})
    const home = g.world.towns.get(g.world.spawnTown!)!
    let ile = 0
    for (let y = home.y - 200; y < home.y + 200 && ile < 6; y += 3)
      for (let x = home.x - 200; x < home.x + 200 && ile < 6; x += 5) {
        const pola = odcinek(x - 3, y, 2, 19)
        if (pola.some(q => !isBuildable(g.world.kind(q.x, q.y)) || g.world.road(q.x, q.y) || g.world.blocked(q.x, q.y))) continue
        if (g.world.stok(x, y) + g.world.stok(x + 12, y) < 0.15) continue
        if (planujWiadukt(g.world, {type: 'krata', x, y, dir: 2, n: 13}, p.id).error) continue
        g.put(p, x + 6, y)
        g.do(p, {t: 'wiadukt', type: 'krata', x, y, dir: 2, n: 13})
        g.do(p, {t: 'droga', path: para(pola), kind: kind('asfalt')})
        ile++
        for (const tam of [1, -1]) {
          let z = 0
          const start = tam > 0 ? x - 2.5 : x + 15.5
          for (let i = 1; i < 360; i++) {
            const [a, b] = [start + tam * 0.05 * (i - 1), start + tam * 0.05 * i]
            const next = g.world.spis.krok(a, y + 0.5, z, b, y + 0.5, 0.3, 0.11)
            expect(next, `pole ${b - x} z ${z}`).not.toBeNull()
            z = next!
          }
          expect(z).toBeLessThan(0.03)
        }
      }
    expect(ile).toBe(6)
  })
})

it('mosty i wiadukty nie mylą sobie nazw', () => {
  for (const w of WIADUKT_LIST) expect(BRIDGES.has(w.id)).toBe(false)
})
