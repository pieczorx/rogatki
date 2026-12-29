import type {Player, Station, Train} from '../src/server/types.ts'
import {osPojazdu} from '../src/server/sim/autobusy.ts'
import {STOPS} from '../src/shared/catalog/przystanki.ts'
import {roadType} from '../src/shared/drogi.ts'
import {countDirs, type Dir, DX, DY, hasDir, type Point, tileKey, turn} from '../src/shared/geo.ts'
import {sequence} from '../src/shared/random.ts'
import {szkicNaMapie, typWezla} from '../src/shared/wezly.ts'
import {Terrain} from '../src/shared/worldgen.ts'
import {TestGame} from './pomoc.ts'

/** Miasto na płaskiej łące, z ulicami położonymi zwykłymi narzędziami gry */
export interface Ulice {
  g: TestGame
  p: Player
  /** Ulica od punktu do punktu, prosto albo na skos; przekrój 0 to zwykła jezdnia */
  ulica(from: Point, to: Point, przekroj?: number, kind?: string): void
  /** Bez rodzaju to zwykły słupek */
  przystanek(x: number, y: number, axis: Dir, side: Dir, type?: string): Station
  autobus(vehicle: string, at: Station): Train
  kurs(t: Train, ...stops: Station[]): void
}

export const nawierzchnia = (key: string): number => {
  for (let i = 0; i < 20; i++) if (roadType(i).key === key) return i
  throw new Error(key)
}

export function ulice(size = 60, seed = 1): Ulice {
  const g = new TestGame(undefined, seed)
  const w = g.world
  w.kind = () => Terrain.GRASS
  w.blocked = (x, y) => w.occupied.has(tileKey(x, y))
  w.gen.height = () => 0
  for (let x = -20; x < size + 20; x++)
    for (let y = -20; y < size + 20; y++) {
      if (w.road(x, y)) w.setTile('road', x, y, 0)
      if (w.rail(x, y)) w.setTile('rail', x, y, 0)
    }
  w.deposits.clear()
  // Wsie zostają na mapie, ale bez domów, żeby długa ulica miała którędy iść
  for (const b of [...w.buildings.values()]) if (b.x > -30 && b.x < size + 30 && b.y > -30 && b.y < size + 30) w.removeBuilding(b)
  const p = g.join('kierownik')
  Object.assign(p, {money: 1e9, level: 60})
  const act = (a: Parameters<TestGame['do']>[1], at: Point): number | undefined => {
    g.put(p, at.x, at.y)
    return g.do(p, a).id
  }
  const out: Ulice = {
    g,
    p,
    ulica(from, to, przekroj = 0, kind = 'asfalt') {
      const [sx, sy] = [Math.sign(to.x - from.x), Math.sign(to.y - from.y)]
      const path: [number, number][] = [[from.x, from.y]]
      for (let {x, y} = from; x !== to.x || y !== to.y;) path.push([(x += x === to.x ? 0 : sx), (y += y === to.y ? 0 : sy)])
      // Gracz też kładzie długą ulicę kawałkami, bo z daleka nie sięga
      for (let i = 0; i < path.length - 1; i += 40) {
        const part = path.slice(i, i + 41)
        const mid = part[part.length >> 1]!
        act({t: 'droga', path: part, kind: nawierzchnia(kind), przekroj}, {x: mid[0], y: mid[1]})
      }
    },
    przystanek(x, y, axis, side, type) {
      const s: Station = {
        id: w.newId(),
        name: `Przystanek ${w.stations.size + 1}`,
        layer: 'bus',
        x,
        y,
        axis,
        side,
        ...(!(type && STOPS.get(type)!.deep) && {waski: true as const}),
        ...(type && {type}),
        level: 1,
        owner: p.id,
        town: null,
        waiting: {},
        cargo: {}
      }
      w.addStation(s)
      return s
    },
    autobus(vehicle, at) {
      return w.trains.get(act({t: 'kup-pociag', vehicle, station: at.id}, at)!)!
    },
    kurs(t, ...stops) {
      act({t: 'zatrudnij', train: t.id, stops: stops.map(s => s.id)}, stops[0]!)
    }
  }
  return out
}

/** Losowe miasto w kratkę: ulice, aleje z buspasem, jednokierunkowe i ronda, a przez co drugi kwartał ulica na skos albo widełki */
export function losoweMiasto(seed: number, blocks = 6): Ulice & {przystanki: Station[]; ronda: number; skosy: number} {
  const krok = 12
  const size = blocks * krok
  const m = ulice(size + 20, seed)
  const r = sequence(seed * 7 + 3)
  const wide = (): number => {
    const v = r()
    return v < 0.55 ? 0 : v < 0.7 ? 4 : v < 0.8 ? 9 : v < 0.88 ? 7 : v < 0.94 ? 3 : 1
  }
  const pion = Array.from({length: blocks + 1}, (_, i) => (i === 0 || i === blocks ? 0 : wide()))
  const poziom = Array.from({length: blocks + 1}, (_, i) => (i === 0 || i === blocks ? 0 : wide()))
  // Najpierw ronda, bo do nich ulice podpinają się same
  const ronda: Point[] = []
  for (let i = 1; i < blocks; i++)
    for (let k = 1; k < blocks; k++) {
      if (pion[i] || poziom[k] || r() > 0.35) continue
      const type = typWezla('rondo')!
      const s = szkicNaMapie({type: type.id, turn: 0, n: 0, przekroj: 0})
      const at = {x: i * krok - Math.floor(s.w / 2), y: k * krok - Math.floor(s.h / 2)}
      m.g.put(m.p, i * krok, k * krok)
      const done = m.g.game.act(m.p.id, {t: 'wezel', type: type.id, ...at, turn: 0, n: 0, przekroj: 0, kind: nawierzchnia('asfalt')})
      if (done.ok) ronda.push({x: i, y: k})
    }
  const kawalek = (a: Point, b: Point, przekroj: number): void => {
    try {
      m.ulica(a, b, przekroj)
    } catch {
      // Tu nie da się położyć takiej drogi, więc miasto ma w tym miejscu lukę
    }
  }
  // Ulica wpina się w rondo wtedy, gdy zaczyna się na jego skrajnym polu
  const polowa = 2
  for (let i = 0; i <= blocks; i++)
    for (let k = 0; k < blocks; k++) {
      const near = (a: number, b: number): number => (ronda.some(q => q.x === a && q.y === b) ? polowa : 0)
      kawalek({x: i * krok, y: k * krok + near(i, k)}, {x: i * krok, y: (k + 1) * krok - near(i, k + 1)}, pion[i]!)
      kawalek({x: k * krok + near(k, i), y: i * krok}, {x: (k + 1) * krok - near(k + 1, i), y: i * krok}, poziom[i]!)
    }
  const przystanki: Station[] = []
  const s = sequence(seed * 11 + 5)
  let skosy = 0
  for (let i = 0; i < blocks; i++)
    for (let k = 0; k < blocks; k++) {
      const at = (x: number, y: number): Point => ({x: k * krok + x, y: i * krok + y})
      const v = s()
      const ramiona =
        v < 0.3
          ? [[at(4, 0), at(4, 3), at(8, 7), at(8, 12)]]
          : v < 0.5
            ? [
                [at(6, 0), at(6, 3), at(9, 6), at(9, 12)],
                [at(6, 3), at(3, 6), at(3, 12)]
              ]
            : []
      for (const list of ramiona) for (let n = 1; n < list.length; n++) kawalek(list[n - 1]!, list[n]!, 0)
      if (!hasDir(m.g.world.road(at(7, v < 0.3 ? 6 : 4).x, at(7, v < 0.3 ? 6 : 4).y), 3)) continue
      skosy++
      if (v < 0.3) przystanki.push(m.przystanek(at(6, 5).x, at(6, 5).y, 3, 5, 'bus-szklana'))
    }
  /** Na skrzyżowaniu nikt nie czeka */
  const prosto = (x: number, y: number, d: Dir): boolean =>
    [-2, -1, 0, 1, 2].every(n => countDirs(m.g.world.road(x + DX[d] * n, y + DY[d] * n)) <= 2 || m.g.world.pasy(x, y))
  for (let i = 0; i <= blocks; i++)
    for (let k = 0; k < blocks; k++) {
      const side = (d: Dir): Dir => turn(d, 2)
      const type = ['bus-zatoka', undefined, 'bus-zadanie', undefined, 'bus-wezel'][(i * 3 + k) % 5]
      if (r() < 0.5 && prosto(i * krok, k * krok + 6, 4)) przystanki.push(m.przystanek(i * krok, k * krok + 6, 4, side(4), type))
      if (r() < 0.5 && prosto(k * krok + 6, i * krok, 2)) przystanki.push(m.przystanek(k * krok + 6, i * krok, 2, side(2), type))
    }
  return {
    ...m,
    ronda: ronda.length,
    skosy,
    przystanki: przystanki.filter(s => m.g.world.mapa.ziemia(s.x, s.y) && m.g.world.mask('bus', s.x, s.y))
  }
}

/** Pary autobusów, które właśnie przez siebie przenikają */
export function przenikaja(m: Ulice): [Train, Train][] {
  const all = [...m.g.world.trains.values()].filter(t => t.layer === 'bus')
  const na = new Map<number, Set<Train>>()
  for (const t of all)
    for (const q of osPojazdu(t)) {
      const key = tileKey(Math.floor(q.x), Math.floor(q.y))
      na.set(key, (na.get(key) ?? new Set()).add(t))
    }
  const out = new Map<string, [Train, Train]>()
  for (const here of na.values())
    for (const a of here)
      for (const b of here) {
        if (a.id >= b.id || out.has(`${a.id}:${b.id}`)) continue
        if (
          osPojazdu(a).some(q => osPojazdu(b).some(e => Math.hypot(q.x - e.x, q.y - e.y) < 0.17 && Math.abs((q.z ?? 0) - (e.z ?? 0)) < 0.4))
        )
          out.set(`${a.id}:${b.id}`, [a, b])
      }
  return [...out.values()]
}

export const krok = (q: Point, d: Dir, n = 1): Point => ({x: q.x + DX[d] * n, y: q.y + DY[d] * n})
