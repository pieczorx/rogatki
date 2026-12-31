import {describe, expect, it} from 'vitest'
import {ClientWorld} from '../src/client/world.ts'
import {Store} from '../src/server/store.ts'
import type {Building, Player} from '../src/server/types.ts'
import {World} from '../src/server/world.ts'
import {VILLAGE_HOMES} from '../src/shared/catalog/budynki/chaty.ts'
import {countDirs, dirsOf, DX, DY, hasDir, opposite, type Point, SIDES, tileIndex, tileKey, toChunk} from '../src/shared/geo.ts'
import {isWater, WorldGen} from '../src/shared/worldgen.ts'
import {plotAt} from '../src/shared/ziemia.ts'
import {odcisk} from './odcisk.ts'
import {TestGame} from './pomoc.ts'

/** Policzone na wersji 0.3, a chaty na 0.6.1. Kto widzi tu czerwone, ten właśnie zmienił mapę komuś, kto już na niej coś zbudował. */
const ODCISKI: readonly (readonly [number, ReturnType<typeof odcisk>])[] = [
  [
    1,
    {
      teren: 3349041194,
      wysokosci: 2130488123,
      krainy: 3152217301,
      drogi: 2781917839,
      wsie: 1837890657,
      chaty: 2288347362,
      zloza: 641197143,
      cuda: 79703943
    }
  ],
  [
    7,
    {
      teren: 414591283,
      wysokosci: 1090475005,
      krainy: 1752767803,
      drogi: 3833231908,
      wsie: 3161846053,
      chaty: 2576385710,
      zloza: 1110894970,
      cuda: 350343271
    }
  ],
  [
    42,
    {
      teren: 1927949068,
      wysokosci: 2856637528,
      krainy: 1485571435,
      drogi: 386828647,
      wsie: 414361587,
      chaty: 996690061,
      zloza: 2336298349,
      cuda: 1455988207
    }
  ],
  [
    2026,
    {
      teren: 730655951,
      wysokosci: 2269767197,
      krainy: 1949563263,
      drogi: 971634556,
      wsie: 3579188163,
      chaty: 1062709484,
      zloza: 80960035,
      cuda: 369906308
    }
  ],
  [
    -44,
    {
      teren: 1086293564,
      wysokosci: 147099082,
      krainy: 824141414,
      drogi: 3882327286,
      wsie: 2088251826,
      chaty: 1488590296,
      zloza: 1502250544,
      cuda: 2646894129
    }
  ],
  [
    31337,
    {
      teren: 852648403,
      wysokosci: 2427555305,
      krainy: 661768565,
      drogi: 4043173561,
      wsie: 1215570040,
      chaty: 3879582428,
      zloza: 2007438271,
      cuda: 3446668628
    }
  ],
  [
    990017,
    {
      teren: 4178639422,
      wysokosci: 1597004606,
      krainy: 3424841143,
      drogi: 223589871,
      wsie: 92980727,
      chaty: 1469471639,
      zloza: 279989913,
      cuda: 504538100
    }
  ],
  [
    -5,
    {
      teren: 912309749,
      wysokosci: 257972282,
      krainy: 3367957923,
      drogi: 3520198146,
      wsie: 2423298067,
      chaty: 936770272,
      zloza: 4083235394,
      cuda: 2379645989
    }
  ]
]

const roadsOf = (gen: WorldGen): ((x: number, y: number) => number) => {
  const known = new Map<number, Uint8Array | null>()
  return (x, y) => {
    const key = tileKey(toChunk(x), toChunk(y))
    if (!known.has(key)) known.set(key, gen.roads(toChunk(x), toChunk(y)))
    return known.get(key)?.[tileIndex(x, y)] ?? 0
  }
}

describe('teren żywego świata', () => {
  it.each(ODCISKI)(
    'ziarno %i: teren, krainy, drogi, wsie, chaty, złoża i cuda są co do pola takie jak w poprzedniej wersji',
    (seed, was) => {
      expect(odcisk(new WorldGen(seed))).toEqual(was)
    }
  )

  it('chaty i gminne sklepy stoją przy drodze, a nie na niej', () => {
    for (const seed of [2026, 1, 7, 42]) {
      const gen = new WorldGen(seed)
      const road = roadsOf(gen)
      for (const v of gen.villagesIn(-400, -400, 400, 400)) {
        expect(gen.houses(v).length).toBeGreaterThan(4)
        for (const h of [...gen.houses(v), ...gen.shops(v)]) expect(road(h.x, h.y), `${seed}: ${v.x},${v.y} ${h.type}`).toBe(0)
        expect(gen.houses(v).some(h => SIDES.some(d => road(h.x + DX[d], h.y + DY[d])))).toBe(true)
      }
    }
  })
})

/** Prosta szosa z dala od domów i skrzyżowań */
function straight(w: World, ok: (q: Point) => boolean): Point {
  const home = w.towns.get(w.spawnTown!)!
  for (let r = 0; r < 60; r++)
    for (let x = home.x - r; x <= home.x + r; x++)
      for (let y = home.y - r; y <= home.y + r; y++) {
        if (Math.max(Math.abs(x - home.x), Math.abs(y - home.y)) !== r) continue
        const mask = w.road(x, y)
        if (countDirs(mask) === 2 && hasDir(mask, opposite(dirsOf(mask)[0]!)) && !w.blocked(x, y) && !isWater(w.kind(x, y)) && ok({x, y}))
          return {x, y}
      }
  throw new Error('Nie ma prostej drogi')
}

/** Świat z poprzedniej wersji: chata na jezdni i brak notatki, że ktoś już posprzątał */
function oldWorld(owner: (g: TestGame, p: Player) => number | null): {store: Store; hut: Building; ends: Point[]; seen: Point} {
  const store = new Store(':memory:')
  const g = new TestGame(store, 7)
  const p = g.join('ala')
  const w = g.world
  const town = w.towns.get(w.spawnTown!)!
  const at = straight(w, q => w.townAt(q.x, q.y) === town && Math.hypot(q.x - town.x, q.y - town.y) > 2)
  const ends = dirsOf(w.road(at.x, at.y)).map(d => ({x: at.x + DX[d], y: at.y + DY[d]}))
  const hut: Building = {
    id: w.newId(),
    type: VILLAGE_HOMES[0]!,
    ...at,
    town: town.id,
    owner: owner(g, p),
    stock: {drewno: 2},
    staff: 0,
    people: 4
  }
  w.addBuilding(hut)
  if (hut.owner !== null) w.setParcel({id: plotAt(at.x, at.y), owner: hut.owner, until: g.now + 1e9, price: null})
  w.note('domy-z-drogi', false)
  w.save()
  return {store, hut: {...hut}, ends, seen: at}
}

const connected = (w: World, from: Point, to: Point, most = 80): boolean => {
  const seen = new Set([tileKey(from.x, from.y)])
  let edge = [from]
  for (let i = 0; i < most && edge.length; i++) {
    const next: Point[] = []
    for (const q of edge) {
      if (q.x === to.x && q.y === to.y) return true
      for (const d of dirsOf(w.road(q.x, q.y))) {
        const n = {x: q.x + DX[d], y: q.y + DY[d]}
        if (seen.has(tileKey(n.x, n.y))) continue
        expect(hasDir(w.road(n.x, n.y), opposite(d)), `urwana droga ${n.x},${n.y}`).toBe(true)
        seen.add(tileKey(n.x, n.y))
        next.push(n)
      }
    }
    edge = next
  }
  return false
}

describe('dom na drodze w zapisanym świecie', () => {
  it('chata gminy przenosi się obok razem z lokatorami i tylko raz', () => {
    const {store, hut, seen} = oldWorld(() => null)
    const w = new World(store, 7)
    const now = w.buildings.get(hut.id)!
    expect(w.road(now.x, now.y)).toBe(0)
    expect(w.byRoad(now.x, now.y)).toBe(true)
    expect(Math.hypot(now.x - hut.x, now.y - hut.y)).toBeLessThan(13)
    expect({...now, x: 0, y: 0}).toEqual({...hut, x: 0, y: 0})
    expect(w.townAt(now.x, now.y)?.id).toBe(hut.town)
    expect(w.road(seen.x, seen.y)).not.toBe(0)
    expect(w.occupied.has(tileKey(seen.x, seen.y))).toBe(false)
    w.save()
    expect(new World(store, 7).buildings.get(hut.id)).toEqual(now)
  })

  it('domu gracza nikt nie rusza: droga go omija i dalej prowadzi tam, gdzie prowadziła', () => {
    const {store, hut, ends, seen} = oldWorld((_, p) => p.id)
    const w = new World(store, 7)
    expect(w.buildings.get(hut.id)).toEqual(hut)
    expect(w.road(seen.x, seen.y)).toBe(0)
    expect(connected(w, ends[0]!, ends[1]!)).toBe(true)
    // Klient dostaje drogi z serwera, więc widzi ten sam objazd
    const g = new TestGame(store, 7)
    const client = new ClientWorld()
    client.reset(7)
    client.addChunk(g.game.chunkInfo(w.chunk(toChunk(seen.x), toChunk(seen.y)).key))
    for (const q of ends)
      if (toChunk(q.x) === toChunk(seen.x) && toChunk(q.y) === toChunk(seen.y)) expect(client.road(q.x, q.y)).toBe(w.road(q.x, q.y))
  })
})

describe('złoża a drogi', () => {
  const pair = (g: TestGame, client: ClientWorld, x: number, y: number): void => {
    for (const dx of [-1, 0, 1])
      for (const dy of [-1, 0, 1]) {
        const c = g.world.chunk(toChunk(x) + dx, toChunk(y) + dy)
        if (!client.chunks.has(c.key)) client.addChunk(g.game.chunkInfo(c.key))
      }
  }
  /** Wszystkie złoża, które generator położył na szosie */
  const onRoad = (gen: WorldGen): Point[] => {
    const road = roadsOf(gen)
    return gen.depositsIn(-500, -500, 500, 500).filter(d => [0, 1, 2, 3].some(i => road(d.x + (i & 1), d.y + (i >> 1))))
  }

  it('złoża na szosie nie ma ani na serwerze, ani u klienta, a kopalnia, która już na nim stoi, zostaje', () => {
    const store = new Store(':memory:')
    const g = new TestGame(store, 2026)
    const client = new ClientWorld()
    client.reset(2026)
    const list = onRoad(g.world.gen)
    expect(list.length).toBeGreaterThan(3)
    for (const {x, y} of list) {
      expect(g.world.blocked(x, y)).toBe(false)
      pair(g, client, x, y)
      for (let i = 0; i < 4; i++) expect(client.blocked(x + (i & 1), y + (i >> 1))).toBe(g.world.blocked(x + (i & 1), y + (i >> 1)))
      expect(client.deposit(x, y)).toBeUndefined()
    }
    const mine = list[0]!
    g.world.addBuilding({id: g.world.newId(), type: 'wyrab', ...mine, town: null, owner: 1, stock: {}, staff: 1})
    g.world.save()
    const again = new TestGame(store, 2026)
    again.world.chunk(toChunk(mine.x), toChunk(mine.y))
    expect(again.world.deposits.get(tileKey(mine.x, mine.y))).toMatchObject(mine)
  })

  it('złoże poza drogą zostaje na swoim miejscu', () => {
    const g = new TestGame(undefined, 2026)
    const road = roadsOf(g.world.gen)
    const clear = g.world.gen.depositsIn(-200, -200, 200, 200).filter(d => ![0, 1, 2, 3].some(i => road(d.x + (i & 1), d.y + (i >> 1))))
    expect(clear.length).toBeGreaterThan(10)
    for (const d of clear) expect(g.world.blocked(d.x, d.y)).toBe(true)
  })
})
