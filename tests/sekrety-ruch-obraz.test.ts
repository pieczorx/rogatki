import {Scene} from 'three'
import {beforeAll, expect, test, vi} from 'vitest'
import {vehicle} from '../src/shared/catalog/vehicles.ts'
import type {StationInfo} from '../src/shared/protocol.ts'
import ruch from '../src/shared/sekrety/ruch.ts'
import {type Scenka, type ScenkaCo, SPECJALNE, SPECJALNE_AUTA, specjalne} from '../src/shared/sekrety/scenki.ts'
import {sekretyRuchu} from '../src/client/cechy/sekrety-ruch.ts'
import {carName, carShape} from '../src/client/render/models/cars.ts'
import {czolo, siodelko} from '../src/client/render/sekrety/dach.ts'
import {czekaNaPieszych, OBROT_MS, poslizg, scena} from '../src/client/render/sekrety/podpowiedzi.ts'
import {bake} from '../src/client/render/vehicles/bryla.ts'
import {vehicleSection} from '../src/client/render/vehicles/index.ts'
import {DZIALY, ileZIlu} from '../src/client/ui/sekrety/dzialy.ts'
import {OBRAZKI, ZNAKI_DZIALOW} from '../src/client/ui/sekrety/obrazki.ts'
import {IKONY} from '../src/client/ui/ikony.ts'
import {world} from '../src/client/world.ts'
import {SEKRET_IDS, sekretOf} from '../src/shared/sekrety/index.ts'

const STACJA = 77
const POCIAG = 5
const GRACZ = 9
const WSZYSTKIE: readonly ScenkaCo[] = [
  ...(Object.keys(ruch) as (keyof typeof ruch)[]).filter(id => id !== 'teslunia'),
  ...(['goni-pociag', 'krowa-wysiada', 'slizg'] as const)
]

beforeAll(() => {
  world.stations.set(STACJA, {
    id: STACJA,
    x: 10,
    y: 10,
    axis: 2,
    side: 4,
    type: 'rail-dlugi',
    layer: 'rail',
    waiting: [[STACJA, 6]]
  } as unknown as StationInfo)
})

function teatr() {
  const powiedziane: string[] = []
  const miejsce = {x: 12, y: 10.5, z: 0, h: 0.6, angle: 0.3, pochyl: 0}
  const view = {
    floats: {say: (_x: number, _h: number, _y: number, text: string) => powiedziane.push(text), add: () => {}},
    puffs: {add: () => {}, burst: () => {}},
    people: {
      crowd: {naPeronie: () => []},
      glowa: () => ({x: 11, y: 11, h: 0, top: 0.5, yaw: 0})
    },
    trains: {
      spot: () => miejsce,
      dach: () => miejsce,
      nos: () => miejsce,
      roof: () => 0.6,
      consist: () => [1, 2],
      near: () => [POCIAG]
    }
  }
  const stage = {shake: () => {}, year: {snow: 1, summer: 0}, weather: {rain: 0, wind: 1}, dome: {full: {value: 0}}}
  const cecha = sekretyRuchu({scene: new Scene(), view, self: {x: 11, y: 11}} as never)
  return {cecha, stage, powiedziane}
}
const scenka = (co: ScenkaCo, etap?: number): Scenka => ({
  nr: 1,
  co,
  x: 11,
  y: 11,
  od: 1000,
  do: 61_000,
  los: 31_337,
  kat: 0.4,
  ref: co.includes('pomnik') || co.includes('golab') || co.includes('gazeta') ? GRACZ : co === 'semafor-dyskoteka' ? 8 * 4 : STACJA,
  pociag: POCIAG,
  tor: [
    [10, 11],
    [12, 11.5],
    [14, 11.5]
  ],
  ...(etap && {etap, zmiana: 3000})
})

test.each(WSZYSTKIE)('%s gra się od początku do końca bez wpadki, na każdym etapie', co => {
  const wpadki = vi.spyOn(console, 'error').mockImplementation(() => {})
  for (const etap of [undefined, 1, 2, 9]) {
    const {cecha, stage} = teatr()
    cecha.effect!({t: 'scenka', s: scenka(co, etap)})
    for (let time = 900; time < 62_000; time += 200)
      cecha.update!({dt: 0.2, now: time, time, x: 11, y: 11, grow: 1, riding: null, stage} as never)
  }
  expect(wpadki.mock.calls).toEqual([])
  wpadki.mockRestore()
})

test('scenka z daleka się nie rysuje, a skończona sprząta po sobie', () => {
  const {cecha, stage, powiedziane} = teatr()
  const klatka = (time: number, x = 11): void =>
    void cecha.update!({dt: 0.1, now: time, time, x, y: 11, grow: 1, riding: null, stage} as never)
  cecha.effect!({t: 'scenka', s: scenka('kaczki-gesiego')})
  klatka(2500, 300)
  expect(scena.zajete.size).toBe(0)
  klatka(2600)
  expect(czekaNaPieszych(11, 11)).toBe(true)
  expect(powiedziane).toHaveLength(1)
  // Po jedenastu sekundach ulica jest wolna, choć kaczki jeszcze drepczą po trawie
  klatka(13_000)
  expect(czekaNaPieszych(11, 11)).toBe(false)
  klatka(61_500)
  expect(scena.zajete.size).toBe(0)
})

test('auto z tła wykręca na skórce jeden pełny obrót i jedzie dalej', () => {
  const auto = {}
  scena.skorki.push({x: 5, y: 5})
  expect(poslizg(auto, 5.2, 5, 2, 1000)).toBe(0)
  const katy = [0.2, 0.5, 0.9].map(k => poslizg(auto, 6, 5, 2, 1000 + OBROT_MS * k))
  expect(katy[0]).toBeGreaterThan(0.5)
  expect(katy[1]).toBeGreaterThan(katy[0]!)
  expect(katy[2]).toBeLessThan(Math.PI * 2)
  // Zaraz potem ta sama skórka już go nie łapie
  expect(poslizg(auto, 5.2, 5, 2, 1000 + OBROT_MS + 10)).toBe(0)
  expect(poslizg(auto, 5.2, 5, 2, 1000 + OBROT_MS + 20)).toBe(0)
  scena.skorki.length = 0
})

test('auta z niespodzianką mają swój wygląd i nazwę, a zwykłe zostają zwykłe', () => {
  for (const [i, id] of SPECJALNE_AUTA.entries()) {
    expect(specjalne(SPECJALNE + i)).toBe(id)
    expect(carShape(SPECJALNE + i).vertices).toBeGreaterThan(50)
    expect(carName(SPECJALNE + i)).not.toBe(carName(i))
  }
  expect(specjalne(3)).toBeUndefined()
})

test('na dachu siada się na blasze, a nie na pantografie, a wgniecenie trafia w czoło', () => {
  for (const id of ['et22', 'ed250', 'en57', 'ty2']) {
    const baked = bake(vehicleSection(vehicle(id), 0))
    const d = siodelko(baked.full, 1.6)
    expect(d.h).toBeGreaterThan(0.25)
    expect(d.h).toBeLessThanOrEqual(baked.top)
    const c = czolo(baked.full)
    expect(c.x, id).toBeGreaterThan(0.4)
    expect(c.pochyl).toBeGreaterThanOrEqual(0)
  }
})

test('każdy sekret ma w dzienniku swój dział ze znakiem, a każdy z tej części także obrazek', () => {
  expect(DZIALY.flatMap(d => d.sekrety).sort()).toEqual([...SEKRET_IDS].sort())
  for (const d of DZIALY) expect(Object.keys(IKONY), d.id).toContain(ZNAKI_DZIALOW[d.id])
  for (const id of Object.keys(ruch)) expect(OBRAZKI[id]?.().vertices ?? 0, id).toBeGreaterThan(50)
  expect(Object.keys(OBRAZKI).filter(id => !SEKRET_IDS.some(s => s === id))).toEqual([])
})

test('nieodkryty sekret mówi tylko trop, więc trop nie powtarza nazwy', () => {
  for (const id of SEKRET_IDS) expect(sekretOf(id).trop.toLowerCase(), id).not.toContain(sekretOf(id).nazwa.toLowerCase())
})

test('licznik czyta się po polsku: ze stu, ale z dziewięćdziesięciu dziewięciu', () => {
  expect(ileZIlu(17, 100)).toBe('17 ze 100')
  expect(ileZIlu(17, 99)).toBe('17 z 99')
  expect(ileZIlu(17, 200)).toBe('17 z 200')
})
