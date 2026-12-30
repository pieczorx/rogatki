import {beforeEach, describe, expect, it} from 'vitest'
import {steps} from './sklepy-pomoc.ts'
import type {Player} from '../src/server/types.ts'
import {runOver} from '../src/server/sim/wypadki.ts'
import {buildingShape} from '../src/client/render/models/index.ts'
import {hasShape, itemShape} from '../src/client/render/models/rzeczy.ts'
import {POKAZY} from '../src/client/cechy/zabawki.ts'
import {SWIM_SPEED} from '../src/shared/balance.ts'
import {BUILDING_LIST, type BuildingType, wartoscOf} from '../src/shared/catalog/buildings.ts'
import {NOWE_DOMY} from '../src/shared/catalog/budynki/nowe-domy.ts'
import {USLUGI} from '../src/shared/catalog/budynki/uslugi.ts'
import {ITEM_LIST, ITEMS, perkOf, SHELVES, usable} from '../src/shared/catalog/rzeczy.ts'
import {NOWE_RZECZY} from '../src/shared/catalog/rzeczy-nowe.ts'
import {SEASON_MS} from '../src/shared/climate.ts'
import {appealOf, fullIncome, paybackMinutes, tradeOf} from '../src/shared/czynsz.ts'
import {landPace, shoutRange, swimPace} from '../src/shared/dzialanie.ts'
import {distance, type Point, tileKey} from '../src/shared/geo.ts'
import {auraAt, HART, krok, type Ochrona, silaOf} from '../src/shared/skutki.ts'
import {hospitalBill} from '../src/shared/wypadek.ts'
import {Terrain} from '../src/shared/worldgen.ts'
import {buriedEpoch, DIG_REACH, nearestBuried} from '../src/shared/zakopane.ts'
import {TestGame} from './pomoc.ts'

let g: TestGame
let ala: Player
beforeEach(() => {
  g = new TestGame()
  ala = g.join('ala')
  ala.money = 1000
})

const uses = (item: string): object[] =>
  g
    .events('efekt')
    .map(e => e[1])
    .filter(e => e.t === 'uzyto' && e.item === item)

describe('katalog', () => {
  it('przybyło usług, domów i rzeczy, a każda ma swój model', () => {
    expect(USLUGI.length).toBeGreaterThanOrEqual(45)
    expect(NOWE_DOMY.length).toBeGreaterThanOrEqual(30)
    expect(NOWE_RZECZY.length).toBeGreaterThanOrEqual(150)
    expect([...USLUGI, ...NOWE_DOMY].every(b => buildingShape(b.id, 1).build().attributes.position!.count > 300)).toBe(true)
    expect(NOWE_RZECZY.filter(i => !hasShape(i.id)).map(i => i.id)).toEqual([])
  })

  it('ceny usług i domów rosną płynnie, od paru złotych prawie do milionów', () => {
    for (const list of [USLUGI, NOWE_DOMY]) {
      const costs = list.map(b => b.price!).toSorted((a, b) => a - b)
      expect(costs[0]).toBeLessThan(500)
      expect(costs.at(-1)).toBeGreaterThan(900_000)
      for (let i = 1; i < costs.length; i++) expect(costs[i]! / costs[i - 1]!, String(costs[i])).toBeLessThan(5)
    }
  })

  it('nic nie zwraca się od razu, a żaden budynek nie bije innego ceną, poziomem i wszystkim, co daje', () => {
    const moje = new Set([...USLUGI, ...NOWE_DOMY].map(b => b.id))
    const list = BUILDING_LIST.filter(b => b.price && tradeOf(b))
    const najlepiej = appealOf({mood: 99, park: true, sklep: true, stacja: true, cud: true})
    for (const b of list) expect(paybackMinutes(b) / (b.housing ? najlepiej : 1), b.id).toBeGreaterThan(12)
    const koszt = (b: BuildingType): number[] => [
      wartoscOf(b),
      b.level,
      b.size,
      Object.values(b.materials ?? {}).reduce((sum, n) => sum + n, 0)
    ]
    const zysk = (b: BuildingType): number[] => [fullIncome(b), b.housing ?? 0, b.mood ?? 0, b.visitors ?? 0, b.jobs ?? 0]
    const lepsze: string[] = []
    for (const a of list)
      for (const b of list) {
        if (a === b || !(moje.has(a.id) || moje.has(b.id)) || tradeOf(a) !== tradeOf(b) || a.shelf !== b.shelf) continue
        const [ka, kb, za, zb] = [koszt(a), koszt(b), zysk(a), zysk(b)]
        // Trzy procent dochodu to żadna różnica: gracz i tak zobaczy dwie takie same liczby
        if (ka.every((k, i) => k <= kb[i]!) && za.every((z, i) => z >= zb[i]! * 0.97)) lepsze.push(`${a.id} > ${b.id}`)
      }
    expect(lepsze).toEqual([])
  })

  it('dwie rzeczy ani dwa budynki nie nazywają się tak samo', () => {
    const names = [...ITEM_LIST, ...BUILDING_LIST].map(i => i.name.toLowerCase())
    expect(names.filter((n, i) => names.indexOf(n) !== i)).toEqual([])
  })

  it('każdy nowy dom ma dokąd rosnąć albo sam jest celem', () => {
    const goals = new Set(BUILDING_LIST.flatMap(b => b.into ?? []))
    for (const b of NOWE_DOMY) expect((b.into?.length ?? 0) > 0 || goals.has(b.id), b.id).toBe(true)
  })

  it('nowa rzecz stoi na ziemi, mieści się na półce i nie jest płaską plamą', () => {
    for (const {id} of NOWE_RZECZY) {
      const box = itemShape(id).build()
      box.computeBoundingBox()
      const {min, max} = box.boundingBox!
      expect(min.y, id).toBeGreaterThan(-0.05)
      expect(max.y, id).toBeGreaterThan(0.08)
      expect(Math.max(max.x, -min.x, max.z, -min.z, max.y), id).toBeLessThan(0.8)
      expect(box.attributes.position!.count / 3, id).toBeLessThan(1300)
    }
  })

  it('co ma działać dla wszystkich obok, to naprawdę ma pokaz', () => {
    const quiet = NOWE_RZECZY.filter(i => usable(i) && !i.buff && !Object.hasOwn(POKAZY, i.id)).map(i => i.id)
    expect(quiet).toEqual([])
    for (const id of Object.keys(POKAZY)) expect(ITEMS.has(id), id).toBe(true)
  })

  it('w nowych sklepach jest coś na każdą kieszeń', () => {
    const shelves = new Set(Object.values(SHELVES).flat())
    expect(NOWE_RZECZY.filter(i => i.price < 20).length).toBeGreaterThan(15)
    expect(NOWE_RZECZY.filter(i => i.price > 100_000).length).toBeGreaterThan(3)
    expect(ITEM_LIST.every(i => shelves.has(i.id))).toBe(true)
  })
})

describe('sprzęt', () => {
  it('kalosze oddają tylko to, co zabrały deszcz i śnieg', () => {
    const goly: Ochrona = {warm: 0, wet: 0}
    let zysk = 0
    for (const land of ['laki', 'tajga', 'pustynia'] as const)
      for (let time = 0; time < SEASON_MS * 4; time += 20_000) {
        const z = (item?: string): number => krok(land, time, null, goly, HART, 1, perkOf(item ? {[item]: 1} : {}, 'slota'))
        const kroki = [z(), z('kalosze'), z('parasol-groszki'), z('raki')]
        expect(kroki, `${land} ${time}`).toEqual(kroki.toSorted((a, b) => a - b))
        expect(kroki[3]).toBeLessThanOrEqual(1)
        const {rain, snowfall} = auraAt(land, time).weather
        if (!rain && !snowfall && !silaOf('bloto', land, time) && !silaOf('zaspy', land, time) && !silaOf('gololedz', land, time))
          expect(kroki[3]).toBeCloseTo(kroki[0]!)
        zysk = Math.max(zysk, kroki[3]! - kroki[0]!)
      }
    expect(zysk).toBeGreaterThan(0.08)
    expect(landPace({raki: 1}, {}, 0)).toBe(1)
  })

  it('w płetwach płynie się szybciej i serwer na to pozwala', () => {
    expect(swimPace({})).toBe(SWIM_SPEED)
    const fast = swimPace({pletwy: 1, 'kolo-flaming': 1})
    expect(fast).toBeCloseTo(SWIM_SPEED * 1.5)
    const sea = findSea()
    const swim = (items: Record<string, number>): number => {
      ala.items = items
      g.put(ala, sea.x, sea.y)
      Object.assign(g.game.sessions.get(ala.id)!, {stride: 0, strideAt: g.now})
      const from = ala.x
      let {x} = ala
      for (let i = 0; i < 30; i++) {
        g.run(0.1)
        g.game.walk(ala.id, (x += fast / 10), ala.y, true)
      }
      return ala.x - from
    }
    expect(swim({pletwy: 1})).toBeCloseTo(fast * 3, 1)
    expect(swim({})).toBeLessThan(fast * 3 - 0.5)
  })

  it('z megafonem kierowcę słychać z daleka', () => {
    expect(shoutRange({megafon: 1})).toBe(shoutRange({}) * 3)
    const {x, y} = ala
    g.world.obstacles.set(tileKey(Math.floor(x) + 12, Math.floor(y)), {
      x: Math.floor(x) + 12,
      y: Math.floor(y),
      kind: 'krowa',
      variant: 0,
      nerve: 2,
      until: Infinity,
      by: null
    })
    g.do(ala, {t: 'krzyknij'})
    expect(g.world.obstacles.size).toBe(1)
    g.run(3)
    ala.items = {megafon: 1}
    g.do(ala, {t: 'krzyknij'})
    expect(g.world.obstacles.size).toBe(0)
  })

  it('termos dwa razy nie liczy, ale kawa działa z nim o połowę dłużej', () => {
    ala.items = {kawa: 1, termos: 1}
    g.do(ala, {t: 'uzyj', item: 'kawa'})
    const {buffs} = g.game.sessions.get(ala.id)!
    expect(buffs.bieg!.until - g.now).toBeCloseTo(ITEMS.get('kawa')!.buff!.s * 1500)
    expect(perkOf({termos: 1, 'lodowka-turystyczna': 1}, 'sytosc')).toBe(2)
  })

  it('zabawka się nie zużywa, ale musi odpocząć', () => {
    ala.items = {kurczak: 1}
    g.do(ala, {t: 'uzyj', item: 'kurczak'})
    expect(ala.items.kurczak).toBe(1)
    expect(uses('kurczak')).toHaveLength(1)
    g.run(1)
    expect(g.refusal(ala, {t: 'uzyj', item: 'kurczak'})).toContain('odpoczynku')
    g.run(5)
    g.do(ala, {t: 'uzyj', item: 'kurczak'})
    expect(uses('kurczak')).toHaveLength(2)
  })

  it('apteczka zużywa się po wypadku zamiast pieniędzy, a polisa oddaje połowę', () => {
    ala.items = {apteczka: 1, polisa: 1}
    expect(g.refusal(ala, {t: 'uzyj', item: 'apteczka'})).toContain('samo')
    runOver(g.game, ala, 0, 5)
    expect(ala.money).toBe(1000)
    expect(ala.items.apteczka).toBeUndefined()
    g.run(12)
    runOver(g.game, ala, 0, 5)
    expect(ala.money).toBe(1000 - hospitalBill(1000) / 2)
  })

  it('lina działa tylko w wodzie i stawia na brzegu', () => {
    ala.items = {lina: 1}
    expect(g.refusal(ala, {t: 'uzyj', item: 'lina'})).toContain('wody')
    const wet = findSea()
    g.put(ala, wet.x, wet.y)
    g.run(1)
    g.do(ala, {t: 'uzyj', item: 'lina'})
    expect(g.game.canStand(ala.x, ala.y)).toBe(true)
    expect(ala.items.lina).toBe(1)
  })

  it('parasol widzą inni od razu po kupieniu', () => {
    const shop = steps.addShop(g, 'dyskont', null)
    const id = Object.keys(SHELVES).find(k => SHELVES[k]!.includes('parasol-groszki'))!
    shop.type = id
    g.put(ala, shop.x - 1, shop.y)
    g.do(ala, {t: 'kup', shop: shop.id, item: 'parasol-groszki', count: 1})
    expect(g.game.playerInfo(ala).parasol).toBe(true)
    expect(g.events('gracze').some(e => e[1].some(p => p.id === ala.id && p.parasol))).toBe(true)
  })
})

/** Kawałek morza: ono nie zamarza, więc pora roku nie ma znaczenia */
function findSea(): Point {
  const [cx, cy] = [Math.floor(ala.x), Math.floor(ala.y)]
  const sea = (x: number, y: number): boolean => Array.from({length: 10}, (_, i) => g.world.kind(x + i, y)).every(k => k === Terrain.SEA)
  for (let r = 3; r < 1500; r += 3)
    for (let i = -r; i <= r; i += 3)
      for (const [x, y] of [
        [cx + i, cy - r],
        [cx + i, cy + r],
        [cx - r, cy + i],
        [cx + r, cy + i]
      ] as const)
        if (sea(x, y)) return {x, y}
  throw new Error('Nie ma morza')
}

describe('wykrywacz metali', () => {
  const near = (): {x: number; y: number} | null =>
    nearestBuried(g.world, g.world.gen.seed, ala.x, ala.y, buriedEpoch(g.now), ala.taken.keys)

  it('mówi, dokąd iść, a na miejscu wykopuje skarb tylko raz', () => {
    ala.items = {wykrywacz: 1}
    const spot = near()!
    expect(distance(spot.x, spot.y, ala.x, ala.y)).toBeGreaterThan(DIG_REACH)
    g.do(ala, {t: 'uzyj', item: 'wykrywacz'})
    expect(uses('wykrywacz')).toMatchObject([{cel: spot}])
    expect(ala.money).toBe(1000)
    g.put(ala, spot.x, spot.y)
    g.run(7)
    g.do(ala, {t: 'uzyj', item: 'wykrywacz'})
    expect(ala.money).toBeGreaterThan(1000)
    const {money} = ala
    g.run(7)
    g.do(ala, {t: 'uzyj', item: 'wykrywacz'})
    expect(ala.money).toBe(money)
    expect(near()).not.toEqual(spot)
  })
})
