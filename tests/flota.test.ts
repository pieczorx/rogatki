import {describe, expect, it} from 'vitest'
import {planBuilding} from '../src/client/plany/budynki.ts'
import {EMPTY} from '../src/client/plany/plan.ts'
import {ui} from '../src/client/state.ts'
import {world} from '../src/client/world.ts'
import {DX, DY} from '../src/shared/geo.ts'
import {isWater, Terrain} from '../src/shared/worldgen.ts'
import type {Shape} from '../src/client/render/kit.ts'
import {STATKI_3D, statekModel, statekModelFar, statekParts, statekSeats, statekShape} from '../src/client/render/statki/index.ts'
import {Store} from '../src/server/store.ts'
import {shoreTrouble, waterNear} from '../src/shared/brzeg.ts'
import {BUILDING_LIST, type BuildingType, buildingType} from '../src/shared/catalog/buildings.ts'
import {STATEK_LIST, statkiIn} from '../src/shared/catalog/statki.ts'
import flota from '../src/shared/i18n/en/flota.ts'
import promy from '../src/shared/i18n/en/promy.ts'
import type {Dict} from '../src/shared/i18n/tlumacz.ts'
import {cellsOf} from '../src/shared/obrys.ts'
import {TestGame} from './pomoc.ts'

const triangles = (s: Shape): number => s.vertices / 3
/** Port przy brzegu; to, co stoi na pełnym morzu, sprawdza morze.test.ts */
const przyBrzegu = (b: BuildingType): boolean => b.shelf === 'port' && !b.naMorzu
function bounds(s: Shape): {low: number[]; high: number[]} {
  const [low, high] = [
    [Infinity, Infinity, Infinity],
    [-Infinity, -Infinity, -Infinity]
  ]
  s.position.forEach((v, i) => {
    low[i % 3] = Math.min(low[i % 3]!, v)
    high[i % 3] = Math.max(high[i % 3]!, v)
  })
  return {low, high}
}
const sound = (s: Shape): void => {
  for (const list of [s.position, s.normal, s.color]) {
    expect(list.length).toBe(s.vertices * 3)
    expect(list.every(Number.isFinite)).toBe(true)
  }
  expect(s.fx.length).toBe(s.vertices * 4)
  let flat = 0
  for (let i = 0; i < s.normal.length; i += 9) if (Math.hypot(s.normal[i]!, s.normal[i + 1]!, s.normal[i + 2]!) < 0.5) flat++
  expect(flat).toBe(0)
}

describe('katalog statków', () => {
  it('nazwy, żarty i numery się nie powtarzają, a każdy statek ma model', () => {
    for (const pick of ['id', 'name', 'joke'] as const) expect(new Set(STATEK_LIST.map(s => s[pick])).size).toBe(STATEK_LIST.length)
    expect(Object.keys(STATKI_3D).sort()).toEqual(STATEK_LIST.map(s => s.id).sort())
  })

  it('silnik ma paliwo i bak, a żaglówka wiatr', () => {
    for (const s of STATEK_LIST) {
      expect(!!s.fuel, s.id).toBe(!!s.range)
      if (s.group === 'zagiel') expect(s.sail, s.id).toBeGreaterThan(s.speed)
      expect(s.length, s.id).toBeLessThanOrEqual(14)
      expect(s.colors.length, s.id).toBeGreaterThanOrEqual(3)
    }
  })

  it('ceny rosną równo, bez schodów, a poziom idzie za ceną', () => {
    expect(STATEK_LIST.length).toBeGreaterThanOrEqual(55)
    expect(STATEK_LIST[0]!.price).toBe(180)
    expect(STATEK_LIST[0]!.level).toBe(1)
    expect(STATEK_LIST.at(-1)!.price).toBeGreaterThan(5_000_000)
    for (let i = 1; i < STATEK_LIST.length; i++) {
      const [a, b] = [STATEK_LIST[i - 1]!, STATEK_LIST[i]!]
      expect(b.price / a.price, b.id).toBeGreaterThan(1)
      expect(b.price / a.price, b.id).toBeLessThan(1.35)
      expect(b.level - a.level, b.id).toBeGreaterThanOrEqual(0)
      expect(b.level - a.level, b.id).toBeLessThanOrEqual(1)
    }
  })

  it('każdy statek buduje jakaś stocznia, a szopa tylko małe', () => {
    const sold = new Set(['stocznia-mala', 'stocznia', 'stocznia-duza'].flatMap(id => statkiIn(id).map(s => s.id)))
    expect(STATEK_LIST.filter(s => !sold.has(s.id)).map(s => s.id)).toEqual([])
    expect(statkiIn('stocznia-mala')[0]!.id).toBe('tratwa')
    expect(statkiIn('dom')).toEqual([])
    // Do każdej stoczni warto pójść po coś, czego nie ma w pozostałych, i da się to kupić niedługo po jej budowie
    const yards = ['stocznia-mala', 'stocznia', 'stocznia-duza']
    for (const id of yards) {
      const other = new Set(yards.filter(y => y !== id).flatMap(y => statkiIn(y).map(s => s.id)))
      const only = statkiIn(id).filter(s => !other.has(s.id))
      expect(only.length, id).toBeGreaterThanOrEqual(10)
      expect(only[0]!.level, id).toBeLessThanOrEqual(buildingType(id).level + 3)
    }
  })
})

describe('modele statków', () => {
  it.each(STATEK_LIST.map(s => [s.id, s] as const))('%s ma porządny model na swoją miarę', (id, t) => {
    for (const color of t.colors) {
      const [near, far] = [statekModel(id, color), statekModelFar(id, color)]
      sound(near)
      sound(far)
      expect(triangles(near)).toBeLessThanOrEqual(t.length > 6 ? 9000 : t.length > 2 ? 5000 : 2600)
      expect(triangles(far)).toBeLessThanOrEqual(t.length > 6 ? 1300 : t.length > 2 ? 900 : 700)
      expect(statekModel(id, color)).toBe(near)
    }
    const color = t.colors[0]!
    const {low, high} = bounds(statekModel(id, color))
    // Dziób i rufa zgadzają się z katalogiem; bukszpryt i silnik za rufą mogą wystawać
    expect(high[0]! - low[0]!, 'długość').toBeGreaterThan(t.length * 0.9)
    expect(high[0]! - low[0]!, 'długość').toBeLessThan(t.length * 1.3 + 0.1)
    expect(high[2]! - low[2]!, 'szerokość').toBeGreaterThan(t.width * 0.85)
    expect(high[2]! - low[2]!, 'szerokość').toBeLessThan(t.width * 1.45 + 0.1)
    expect(low[1]!, 'dno').toBeLessThan(0)
    for (const p of statekParts(id, color)) {
      if (p.shape) sound(p.shape)
      else expect(p.kind).toBe('dym')
      expect(Math.abs(p.x)).toBeLessThan(t.length * 0.75)
    }
    expect(triangles(statekShape(id, color))).toBeGreaterThanOrEqual(triangles(statekModel(id, color)))
  })

  it.each(STATEK_LIST.map(s => [s.id, s] as const))('%s ma miejsce dla każdego, kto wsiada', (id, t) => {
    const seats = statekSeats(id)
    expect(seats.length).toBe(t.seats)
    for (const s of seats) {
      expect(Math.abs(s.x)).toBeLessThan(t.length / 2 + 0.05)
      expect(Math.abs(s.z)).toBeLessThan(t.width / 2 + 0.05)
      expect(s.y).toBeGreaterThan(0.01)
    }
    for (const [i, a] of seats.entries())
      for (const b of seats.slice(i + 1))
        expect(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z), 'dwie osoby w jednym miejscu').toBeGreaterThan(0.1)
  })
})

describe('port', () => {
  /** Ląd do y = 9, dalej woda */
  const beach = (_x: number, y: number): Terrain => (y > 9 ? Terrain.BEACH : Terrain.LAKE)

  it('pomost zaczyna się przy brzegu, a reszta stoi w wodzie', () => {
    const pomost = buildingType('pomost')
    // Front na południe: ląd jest pod spodem, a deski idą na północ
    expect(shoreTrouble(pomost, 5, 8, 0, beach)).toBeNull()
    expect(shoreTrouble(pomost, 5, 9, 0, beach)).toBeNull()
    expect(shoreTrouble(pomost, 5, 10, 0, beach)).not.toBeNull()
    expect(shoreTrouble(pomost, 5, 6, 0, beach)).toBe('Pierwszym polem trzeba dotknąć brzegu')
    expect(shoreTrouble(pomost, 5, 8, 2, beach)).not.toBeNull()
    for (let turn = 0; turn < 4; turn++) {
      const kinds: Record<number, (x: number, y: number) => Terrain> = {
        0: beach,
        1: (x, y) => beach(y, 19 - x),
        2: (x, y) => beach(x, 19 - y),
        3: (x, y) => beach(y, x)
      }
      const fits = Array.from({length: 20}, (_, i) => i).some(
        i => !shoreTrouble(pomost, turn % 2 ? i : 5, turn % 2 ? 5 : i, turn, kinds[turn]!)
      )
      expect(fits, `obrót ${turn}`).toBe(true)
    }
  })

  it('szopa szkutnika stoi też nad rzeką, a duże budynki portowe nad jeziorem i morzem', () => {
    const river = (x: number): Terrain => (x > 9 ? Terrain.RIVER : Terrain.BEACH)
    expect(waterNear(buildingType('stocznia-mala'), 7, 0, river)).toBe(true)
    expect(waterNear(buildingType('stocznia-mala'), 2, 0, river)).toBe(false)
    expect(waterNear(buildingType('latarnia'), 9, 0, river)).toBe(false)
  })

  it('na półce jest z czego wybierać, a cena idzie w parze z poziomem', () => {
    const port = BUILDING_LIST.filter(b => b.shelf === 'port').sort((a, b) => a.price! - b.price!)
    expect(port.length).toBeGreaterThanOrEqual(16)
    expect(port[0]!.level).toBe(1)
    for (let i = 1; i < port.length; i++) expect(port[i]!.level - port[i - 1]!.level, port[i]!.id).toBeGreaterThanOrEqual(-1)
  })

  it('każde molo da się postawić na prostym brzegu, a na każdą deskę da się dojść z lądu', () => {
    for (const b of BUILDING_LIST.filter(b => b.shelf === 'port' && b.onWater)) {
      expect(shoreTrouble(b, 5, 10 - b.size, 0, beach), b.id).toBeNull()
      const boards = new Set(
        cellsOf(b)
          .filter(c => !c.solid)
          .map(c => `${c.x},${c.y}`)
      )
      const reached = [...boards].filter(at => at.endsWith(`,${b.size - 1}`))
      expect(reached.length, b.id).toBeGreaterThan(0)
      for (const at of reached) {
        boards.delete(at)
        const [x, y] = at.split(',').map(Number) as [number, number]
        for (const next of [`${x + 1},${y}`, `${x - 1},${y}`, `${x},${y + 1}`, `${x},${y - 1}`]) if (boards.delete(next)) reached.push(next)
      }
      expect([...boards], b.id).toEqual([])
    }
  })

  it('każdy budynek na wodzie ma deski, po których się chodzi, i woda albo brzeg pod sobą', () => {
    const port = BUILDING_LIST.filter(przyBrzegu)
    for (const b of port) {
      expect(!!b.onWater || !!b.nearWater, b.id).toBe(true)
      if (!b.onWater) continue
      expect(b.deck, b.id).toBe(true)
      expect(
        cellsOf(b).some(c => !c.solid),
        b.id
      ).toBe(true)
    }
  })
})

it('w prawdziwym świecie da się postawić pomost, molo i stocznię, a wszystko naraz się nie mieści', () => {
  const g = new TestGame(new Store(':memory:'), 1)
  const p = g.join('bosman')
  Object.assign(p, {money: 1e8, level: 30, depot: {drewno: 999, deski: 999, cegly: 999, stal: 999}})
  const {x: hx, y: hy} = g.world.towns.get(g.world.spawnTown!)!
  /** Pierwsze miejsce w okolicy, które przyjmie serwer; brzegi szuka ta sama reguła, której używa podgląd */
  const settle = (id: string): string | null => {
    const type = buildingType(id)
    const kind = (x: number, y: number): Terrain => g.world.kind(x, y)
    for (let r = 4; r < 200; r += 2) {
      for (let i = -r; i <= r; i += 2) {
        for (const [x, y] of [
          [hx + i, hy - r],
          [hx + i, hy + r],
          [hx - r, hy + i],
          [hx + r, hy + i]
        ] as [number, number][]) {
          for (let turn = 0; turn < 4; turn++) {
            if (type.onWater ? shoreTrouble(type, x, y, turn, kind) : !waterNear(type, x, y, kind)) continue
            g.put(p, x, y)
            const done = g.game.act(p.id, {t: 'budynek', type: id, x, y, turn})
            if (!done.ok) continue
            expect(g.refusal(p, {t: 'budynek', type: id, x, y, turn})).toBeTruthy()
            return null
          }
        }
      }
    }
    return id
  }
  for (const id of ['pomost', 'molo', 'marina-jachtowa', 'stocznia-mala', 'stocznia', 'latarnia-rozewie']) expect(settle(id), id).toBeNull()
})

it('podgląd sam dosuwa port do brzegu i ustawia go tyłem do wody', () => {
  // Jezioro przy Jagodnie: plaża biegnie tu ze wschodu na zachód, a woda jest na północy
  world.reset(2026)
  ui.me = {id: 1, level: 30, money: 1e9, depot: {drewno: 999, deski: 999, cegly: 999, stal: 999, szklo: 999}} as NonNullable<typeof ui.me>
  const plan = (type: string, x: number, y: number, turn?: number): ReturnType<typeof planBuilding> =>
    planBuilding(
      {kind: 'budynek', type, ...(turn !== undefined && {turn})},
      {
        start: null,
        hover: {x: Math.floor(x), y: Math.floor(y)},
        exact: {x, y},
        near: () => true,
        fail: (draft, error, more) => ({draft, plan: {...EMPTY, ...more, error}, actions: null})
      }
    )
  for (const type of BUILDING_LIST.filter(przyBrzegu)) {
    for (const x of [170.5, 174.5, 178.5]) {
      const {draft, plan: result} = plan(type.id, x, 121.5)
      const {x: x0, y: y0, size, dir, water} = draft.area!.front!
      expect(result.error, `${type.id} ${x}`).toBeNull()
      expect(water).toBe(true)
      // Od środka na przemian w tył, aż za plecy: tam ma być woda
      const [cx, cy] = [x0 + (size - 1) / 2, y0 + (size - 1) / 2]
      const back = [1, 2, 3].map(far => size / 2 - 0.5 + far)
      expect(
        back.some(far => isWater(world.kind(Math.round(cx - DX[dir] * far), Math.round(cy - DY[dir] * far)))),
        `${type.id} ${x}: ${dir}`
      ).toBe(true)
    }
  }
  // Bez materiałów miejsce jest dobre, ale stawiać nie ma z czego, a karta mówi, ile czego brakuje; magazyny liczą się tak samo
  Object.assign(ui.me!, {depot: {cegly: 20}, zapasy: {cegly: 15}})
  const {plan: brak, actions} = plan('stocznia', 174.5, 121.5)
  expect([brak.error, actions]).toEqual(['Brakuje materiałów', null])
  expect(brak.materialy!.wycena!.brak).toEqual([{goods: 'cegly', trzeba: 60, ma: 35}])
  // Obrót z ręki zostaje, a dom nigdzie nie skacze
  expect(plan('stocznia', 174.5, 121.5, 3).draft.area!.front!.dir).toBe(2)
  const {size} = buildingType('dom')
  expect(plan('dom', 174.5, 128.5).draft.area!.front).toMatchObject({x: Math.floor(174.5 - (size - 1) / 2), water: false})
})

it('port i statki mówią też po angielsku', () => {
  const dict: Dict = {...flota, ...promy}
  const port = BUILDING_LIST.filter(przyBrzegu)
  const texts = [...port, ...STATEK_LIST].flatMap(x => [x.name, x.joke, ...('real' in x && x.real ? [x.real] : [])])
  expect(texts.filter(t => !dict[t]?.trim())).toEqual([])
  for (const [key, text] of Object.entries(flota)) {
    expect(text, key).not.toMatch(/[ąćęłńóśźż„]/i)
    if (/[.!?]$/.test(key)) expect(text, key).toMatch(/[.!?]$/)
  }
  for (const list of [port, STATEK_LIST]) expect(new Set(list.map(x => dict[x.name]!.toLowerCase())).size).toBe(list.length)
})
