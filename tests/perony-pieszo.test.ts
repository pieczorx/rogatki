import {afterEach, beforeEach, describe, expect, it} from 'vitest'
import {STOPS, type StopType} from '../src/shared/catalog/przystanki.ts'
import {CHUNK, chunkAt, type Dir, DX, DY, isDiagonal, type Point, stepLength} from '../src/shared/geo.ts'
import {tylkoTowar} from '../src/shared/kolejka.ts'
import type {StationInfo} from '../src/shared/protocol.ts'
import {naPrzeciw} from '../src/shared/przystanki.ts'
import {Terrain} from '../src/shared/worldgen.ts'
import {TOP} from '../src/client/render/models/stations-czesci.ts'
import {stationModel} from '../src/client/render/models/stations.ts'
import {naMiejscuCzekania, naPeronie, wolneNaPasie} from '../src/client/render/podlogi.ts'
import {perony} from '../src/client/render/torowisko.ts'
import {Stroll} from '../src/client/walk.ts'
import {world} from '../src/client/world.ts'
import {TestGame} from './pomoc.ts'

// Na każdy peron da się wejść pieszo: z ulicy za dworcem, od końca peronu i przez tory, a w ścianę nikt nie wchodzi

const O = {x: 160, y: 160}

/** Bez podsłuchu z vitest, bo zapamiętałby miliony pytań o pola */
const podstaw = (co: Partial<typeof world>): void => void Object.assign(world, co)
const PODSTAWIONE = ['kind', 'corner', 'road', 'rail', 'tram'] as const

/** Przystanek na równej ziemi, przy jednym albo dwóch prostych torach wzdłuż osi */
function postaw(kind: StopType, axis: Dir, side: Dir, x = O.x, y = O.y): StationInfo {
  const s = {
    id: 7,
    name: 'Próba',
    layer: kind.layers[0]!,
    x,
    y,
    axis,
    side,
    level: kind.ranga,
    waiting: [],
    ...(!kind.dawny && {type: kind.id})
  } as unknown as StationInfo
  const wzdluz = (1 << axis) | (1 << ((axis + 4) & 7))
  // Na skos drugi tor za wyspą leży o rząd dalej, bo co drugi rząd jest przesunięty o pół pola
  const rzedy = kind.uklad === 'wyspa' ? [0, isDiagonal(axis) ? 3 : 2] : kind.uklad === 'dwa' ? [0, -1] : [0]
  const tor = (px: number, py: number): number => (rzedy.includes((px - x) * DX[side] + (py - y) * DY[side]) ? wzdluz : 0)
  podstaw({rail: s.layer === 'rail' ? tor : () => 0, tram: s.layer === 'tram' ? tor : () => 0})
  world.removeStation(7)
  world.putStation(s)
  return s
}

/** Punkt przystanku: `i` pól wzdłuż peronu od środka i `z` od osi toru w jego stronę */
const punkt = (s: StationInfo, i: number, z: number): Point => ({
  x: s.x + 0.5 + (DX[s.axis] * i + DX[s.side] * z) / stepLength(s.axis),
  y: s.y + 0.5 + (DY[s.axis] * i + DY[s.side] * z) / stepLength(s.axis)
})

function idz(from: Point, to: Point): {x: number; y: number; z: number} {
  const at = {...from, z: 0}
  const s = new Stroll()
  if (!s.start(at, to)) return at
  for (let i = 0; i < 2000 && s.active; i++) s.step(at, 0.05)
  return at
}

beforeEach(() => {
  const g = new TestGame()
  world.reset(g.world.gen.seed)
  for (let dx = -CHUNK; dx <= CHUNK; dx += CHUNK)
    for (let dy = -CHUNK; dy <= CHUNK; dy += CHUNK) world.addChunk(g.game.chunkInfo(chunkAt(O.x + dx, O.y + dy)))
  podstaw({kind: () => Terrain.GRASS, corner: () => 0, road: () => 0})
  world.gen.sightWall = () => false
})
afterEach(() => {
  for (const co of PODSTAWIONE) delete (world as Partial<typeof world>)[co]
  world.reset(1)
})

/** Rodzaj bez bryły nie mówi, gdzie stoją ściany */
const maModel = (k: StopType): boolean => {
  try {
    return stationModel(k.id, 1).shape.vertices > 0
  } catch {
    return false
  }
}
const dlaLudzi = [...STOPS.values()].filter(k => !tylkoTowar(k) && maModel(k))
const zPeronem = dlaLudzi.filter(k => (k.layers[0] === 'rail' || k.layers[0] === 'tram') && k.deep)
const naUlicy = dlaLudzi.filter(k => (k.layers[0] === 'tram' || k.layers[0] === 'bus') && !k.deep && !k.dawny)

describe('wejście na peron', () => {
  it.each(zPeronem.map(k => k.id))('%s: da się dojść wszędzie, gdzie stoją podróżni', id => {
    const kind = STOPS.get(id)!
    // Obrócony i o parę pól dalej, bo od miejsca zależy odmiana budynku
    for (const [axis, side, dalej] of [
      [0, 2, 0],
      [2, 0, 1],
      [0, 6, 3],
      [1, 3, 0],
      [3, 1, 2],
      [3, 5, 1]
    ] as [Dir, Dir, number][]) {
      const s = postaw(kind, axis, side, O.x + dalej, O.y)
      const pol = kind.long / 2 - 0.35
      const {pierwszy, drugi} = perony(s)
      const cele = [-pol, 0, pol].map(i => punkt(s, i, pierwszy.od + 0.14))
      // Druga strona wyspy i kładki ma swój pas przy drugim torze
      if (drugi && naPrzeciw(world, s)) cele.push(punkt(s, pol, drugi.far - 0.56))
      // Tam, gdzie prowadzi „Stań na peronie”, gra musi widzieć czekającego
      const pasy = ([0, 1] as const).flatMap(strona => wolneNaPasie(s, strona, 0) ?? [])
      for (const from of [punkt(s, 0, -4), punkt(s, kind.long / 2 + 2, 1), punkt(s, 0.3, kind.deep + 2.5)])
        for (const to of cele) {
          const at = idz(from, to)
          expect(Math.hypot(at.x - to.x, at.y - to.y), `${id}: z ${JSON.stringify(from)} na ${JSON.stringify(to)}`).toBeLessThan(0.2)
          expect(world.ground(at.x, at.y)).toBeGreaterThan(TOP - 0.03)
        }
      for (const pas of pasy) {
        const at = idz(punkt(s, kind.long / 2 + 2, 1), pas)
        expect(naPeronie(at.x, at.y)?.id, `${id} w osi ${axis}: stoi w ${at.x}, ${at.y}`).toBe(s.id)
      }
    }
  })

  it.each(naUlicy.map(k => k.id))('%s: na wąskim chodniku dochodzi się tak, że gra widzi czekającego', id => {
    for (const [axis, side] of [
      [0, 2],
      [2, 4]
    ] as [Dir, Dir][]) {
      const s = postaw(STOPS.get(id)!, axis, side)
      Object.assign(s, {waski: true})
      const wzdluz = (1 << axis) | (1 << ((axis + 4) & 7))
      podstaw({road: (x, y) => ((x - s.x) * DX[side] + (y - s.y) * DY[side] === 0 ? wzdluz : 0)})
      let bylo = 0
      for (const strona of [0, 1] as const) {
        const pas = wolneNaPasie(s, strona, 0)
        if (!pas) continue
        for (const from of [punkt(s, 0.3, 3), punkt(s, 2.4, 0.9), punkt(s, -2.4, -0.9), punkt(s, -0.3, -3)]) {
          const at = idz(from, pas)
          expect(naPeronie(at.x, at.y)?.id, `${id}: z ${JSON.stringify(from)} stoi w ${at.x}, ${at.y}`).toBe(s.id)
          bylo++
        }
      }
      expect(bylo).toBeGreaterThan(0)
    }
  })

  it.each([
    [2, 4],
    [1, 3]
  ] as [Dir, Dir][])('w głębi hali (oś %i) stoi się na peronie, ale pociąg zabiera dopiero z pasa', (axis, side) => {
    const s = postaw(STOPS.get('rail-skrzydla')!, axis, side)
    // Przejście między ławkami, a nie sama ławka
    const [wHali, pas] = [punkt(s, 0.9, 1.1), wolneNaPasie(s, 0, 0)!]
    expect(naPeronie(wHali.x, wHali.y)?.id).toBe(s.id)
    expect(naMiejscuCzekania(s, wHali.x, wHali.y)).toBe(false)
    const at = idz(wHali, pas)
    expect(naMiejscuCzekania(s, at.x, at.y)).toBe(true)
  })

  it('przez ścianę dworca się nie przechodzi, a na peronie stoi się na peronie', () => {
    const s = postaw(STOPS.get('rail-stacyjka')!, 0, 2)
    let mur = 0
    for (let i = -1.4; i <= 1.4; i += 0.1)
      for (let z = 0.7; z < 1.5; z += 0.1) {
        const at = punkt(s, i, z)
        if (world.podloga(at.x, at.y)?.mur) mur++
      }
    expect(mur).toBeGreaterThan(20)
    const pas = punkt(s, 0, 0.56)
    expect(world.walkable(pas.x, pas.y)).toBe(true)
    expect(world.ground(pas.x, pas.y)).toBeCloseTo(TOP, 1)
    // Obok peronu jest zwykła ziemia
    const obok = punkt(s, 2.5, 0.56)
    expect(world.ground(obok.x, obok.y)).toBe(0)
  })
})
