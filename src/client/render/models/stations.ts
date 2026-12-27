import {Shape, shade, type Vec} from '../kit.ts'
import {clock, flag, lamp, peg, shed} from './bits.ts'
import {beam, C, decal, flat, hip, roof, stick, variants, walls, windows} from './tools.ts'
import type {Random} from '../../../shared/random.ts'

/** Peron zaczyna się tuż za skrajnią wagonu; bliżej toru nie wolno niczego postawić */
const EDGE = 0.36
/** Długość peronu na kolejnych poziomach */
const LENGTH = [0.96, 1.5, 2.1, 2.6, 2.96] as const

/** Granatowa tablica z białą ramką; pasek zamiast nazwy, bo nazwę wypisuje gra */
function board(s: Shape, x: number, y: number, z: number, w: number): void {
  s.box(x, y, z, w, 0.17, 0.025, C.white, {bottom: true})
  for (const side of [0, 2] as const) {
    const at = side ? -0.0125 : 0.0125
    decal(s, side, x, y + 0.085, z + at, w - 0.03, 0.14, C.navy)
    decal(s, side, x, y + 0.085, z + at, w * 0.6, 0.04, C.white, 0, 0.012)
  }
  for (const k of [-1, 1]) stick(s, [x + k * w * 0.36, 0.1, z], [x + k * w * 0.36, y + 0.03, z], 0.014, C.steelDark)
}

/** Wiata na słupkach: dach w jedną stronę, ławka i ktoś, kto czeka od rana */
function shelter(s: Shape, x: number, y: number, z: number, w: number, color: string, glass: string): void {
  s.quad([x - w / 2, y, z + 0.1], [x + w / 2, y, z + 0.1], [x + w / 2, y + 0.36, z + 0.1], [x - w / 2, y + 0.36, z + 0.1], glass)
  s.quad([x + w / 2, y, z + 0.1], [x - w / 2, y, z + 0.1], [x - w / 2, y + 0.36, z + 0.1], [x + w / 2, y + 0.36, z + 0.1], glass)
  for (const k of [-1, 1]) {
    s.box(x + (k * w) / 2, y, z + 0.1, 0.03, 0.38, 0.03, C.steelDark)
    s.box(x + (k * w) / 2, y, z - 0.1, 0.03, 0.42, 0.03, C.steelDark)
  }
  shed(s, x, y, z, w + 0.12, 0.34, 0.38, 0.45, color)
  s.box(x, y + 0.08, z + 0.05, w * 0.74, 0.025, 0.08, C.wood)
}

/** Dach peronowy na jednym rzędzie słupów, z falbanką pod okapem */
function canopy(s: Shape, x: number, z: number, w: number, y: number, color: string, posts: number): void {
  const d = 0.42
  const l = x - w / 2
  const r = x + w / 2
  for (const k of [-1, 1]) {
    const e = z + (k * d) / 2
    if (k > 0) s.quad([l, y + 0.05, e], [r, y + 0.05, e], [r, y, z], [l, y, z], color)
    else s.quad([r, y + 0.05, e], [l, y + 0.05, e], [l, y, z], [r, y, z], shade(color, 1.12))
  }
  s.quad([l, y - 0.02, z - d / 2], [r, y - 0.02, z - d / 2], [r, y - 0.02, z + d / 2], [l, y - 0.02, z + d / 2], shade(color, 0.6))
  s.quad([l, y - 0.03, z + d / 2], [r, y - 0.03, z + d / 2], [r, y + 0.05, z + d / 2], [l, y + 0.05, z + d / 2], C.white)
  s.quad([r, y - 0.03, z - d / 2], [l, y - 0.03, z - d / 2], [l, y + 0.05, z - d / 2], [r, y + 0.05, z - d / 2], C.white)
  for (const [e, a, b] of [
    [r, z + d / 2, z - d / 2],
    [l, z - d / 2, z + d / 2]
  ] as const)
    s.quad([e, y - 0.03, a], [e, y - 0.03, b], [e, y + 0.05, b], [e, y + 0.05, a], C.white)
  for (let i = 0; i < posts; i++) {
    const px = l + (w * (i + 0.5)) / posts
    s.box(px, 0.17, z, 0.04, y - 0.18, 0.04, C.green)
  }
}

function platform(s: Shape, length: number, depth: number, top: string, h = 0.17): void {
  const z = EDGE + depth / 2
  s.box(0, 0, z, length, h, depth, C.concrete, {top})
  // Żółta linia, za którą i tak wszyscy stoją
  flat(s, 0, h + 0.005, EDGE + 0.07, length, 0.03, C.yellow)
}

/** Budynek dworca frontem do torów i do miasta: obie strony mają drzwi i okna */
function hall(
  s: Shape,
  random: Random,
  x: number,
  z: number,
  w: number,
  h: number,
  d: number,
  wall: string,
  tiles: string,
  floors: number
): void {
  const trim = '#fbf3e0'
  s.box(x, 0, z, w + 0.03, 0.1, d + 0.03, C.stone)
  walls(s, x, 0.1, z, w, h - 0.1, d, wall)
  s.box(x, h - 0.03, z, w + 0.06, 0.05, d + 0.06, trim)
  const n = Math.max(2, Math.round(w / 0.22))
  for (let f = 0; f < floors; f++) {
    const y = 0.27 + f * 0.3
    for (let i = 0; i < n; i++) {
      const px = x + (i - (n - 1) / 2) * (w / n)
      for (const side of [0, 2] as const) {
        const e = z + (side ? -d / 2 : d / 2)
        const door = f === 0 && i === Math.floor(n / 2)
        decal(s, side, px, door ? y - 0.05 : y, e, 0.13, door ? 0.27 : 0.2, trim)
        decal(
          s,
          side,
          px,
          door ? y - 0.06 : y,
          e,
          0.095,
          door ? 0.24 : 0.16,
          door ? '#7a4a2a' : C.glass,
          door ? 0 : random() < 0.8 ? 1 : 0,
          0.012
        )
      }
    }
    for (const side of [1, 3] as const) decal(s, side, x + (side === 1 ? w / 2 : -w / 2), y, z, 0.12, 0.17, C.glass, 1)
  }
  hip(s, x, h + 0.02, z, w + 0.12, 0.24, d + 0.14, tiles, w * 0.55)
}

const RAIL_WALLS = ['#b8583f', '#ecc98a', '#a9c4a4'] as const
const RAIL_TILES = ['#5b4a4c', '#a8432f', '#7a3b35'] as const

function railStation(level: number): (seed: number) => Shape {
  return variants(3, (v, random) => {
    const s = new Shape()
    const length = LENGTH[level - 1]!
    const wall = RAIL_WALLS[v]!
    const tiles = RAIL_TILES[v]!
    if (level === 1) {
      platform(s, length, 0.52, '#d3ccbd')
      shelter(s, 0.16, 0.17, 0.72, 0.5, ['#3f7fb5', '#c9502f', '#3f8f6a'][v]!, '#a9cfdf')
      board(s, -0.27, 0.42, 0.78, 0.36)
      peg(s, 0.1, 0.2, 0.7, 0.27, [C.red, C.navy, '#7a4aa0'][v]!)
      return s
    }
    platform(s, length, level > 3 ? 0.52 : 0.46, level > 3 ? '#c9b9a6' : '#d3ccbd')
    const deep = EDGE + (level > 3 ? 0.52 : 0.46)
    const half = length / 2

    if (level === 2) {
      hall(s, random, -0.08, deep + 0.24, 0.8, 0.5, 0.4, wall, tiles, 1)
      s.box(0.12, 0.62, deep + 0.24, 0.08, 0.24, 0.08, C.brickDark, {top: C.black})
      board(s, 0.5, 0.42, 0.72, 0.4)
      s.add(new Shape().box(0, 0.17, 0, 0.26, 0.03, 0.08, C.wood).box(0, 0.2, 0.035, 0.26, 0.07, 0.015, C.wood), -0.5, 0, 0.72)
    } else if (level === 3) {
      hall(s, random, 0, deep + 0.27, 0.96, 0.8, 0.46, wall, tiles, 2)
      // Ryzalit z trójkątnym szczytem i zegarem od strony torów
      s.box(0, 0.1, deep + 0.04, 0.34, 0.76, 0.08, shade(wall, 1.1))
      roof(s, 0, 0.86, deep + 0.12, 0.42, 0.2, 0.3, tiles, {along: 'z', wall: shade(wall, 1.1)})
      clock(s, 0, 1.18, deep + 0.1, 0.13)
      canopy(s, 0.72, 0.64, 0.62, 0.62, '#8fa3b5', 2)
      canopy(s, -0.72, 0.64, 0.62, 0.62, '#8fa3b5', 2)
      board(s, 0, 0.44, 0.76, 0.44)
      s.box(0.3, 0.98, deep + 0.3, 0.09, 0.26, 0.09, C.brickDark, {top: C.black})
    } else {
      const big = level === 5
      const z = deep + 0.27
      hall(s, random, 0, z, big ? 1.5 : 1.3, big ? 0.72 : 0.62, 0.46, wall, tiles, big ? 2 : 1)
      // Hala główna: wielkie okno, które świeci na całą okolicę
      const hw = big ? 0.66 : 0.52
      const hh = big ? 1.16 : 0.96
      walls(s, 0, 0, z, hw, hh, 0.64, shade(wall, 1.1))
      roof(s, 0, hh, z, hw + 0.12, 0.26, 0.7, tiles, {along: 'z', wall: shade(wall, 1.1)})
      for (const side of [0, 2] as const) {
        const e = z + (side ? -0.32 : 0.32)
        decal(s, side, 0, hh * 0.62, e, hw * 0.72, hh * 0.5, '#fbf3e0')
        for (const k of [-1, 0, 1]) decal(s, side, k * hw * 0.225, hh * 0.62, e, hw * 0.19, hh * 0.45, '#8fc4d8', 1, 0.012)
        decal(s, side, 0, 0.15, e, hw * 0.5, 0.26, '#7a4a2a')
      }
      canopy(s, half * 0.6, 0.62, half * 0.74, 0.64, '#8fa3b5', big ? 3 : 2)
      canopy(s, -half * 0.6, 0.62, half * 0.74, 0.64, '#8fa3b5', big ? 3 : 2)
      board(s, 0, 0.5, 0.74, 0.5)
      if (big) {
        // Wieża zegarowa: cztery tarcze i każda ma swoje zdanie
        const x = 0.62
        const top = 1.6
        walls(s, x, 0.4, z, 0.28, top - 0.4, 0.28, wall)
        s.box(x, top, z, 0.36, 0.05, 0.36, '#fbf3e0', {bottom: true})
        hip(s, x, top + 0.05, z, 0.34, 0.36, 0.34, tiles)
        stick(s, [x, top + 0.38, z], [x, top + 0.58, z], 0.012, C.gold)
        for (const [i, side] of ([0, 1, 2, 3] as const).entries()) {
          const px = x + (side === 1 ? 0.14 : side === 3 ? -0.14 : 0)
          const pz = z + (side === 0 ? 0.14 : side === 2 ? -0.14 : 0)
          decal(s, side, px, top - 0.2, pz, 0.21, 0.21, C.navy)
          decal(s, side, px, top - 0.2, pz, 0.17, 0.17, '#fff6d8', 1, 0.012)
          decal(s, side, px, top - 0.17, pz, 0.02, 0.07, C.black, 0, 0.018)
          decal(
            s,
            side,
            side === 0 || side === 2 ? px + (i ? -0.03 : 0.03) : px,
            top - 0.2,
            side === 1 || side === 3 ? pz + 0.03 : pz,
            0.07,
            0.018,
            C.red,
            0,
            0.018
          )
        }
        // Flagi nad wejściem
        for (const k of [-0.2, 0.2]) {
          stick(s, [k, 1.3, z - 0.3], [k, 1.62, z - 0.34], 0.01, C.white)
          flag(s, k, 1.47, z - 0.335, 0.17, 0.14)
        }
      } else clock(s, 0, 1.3, z, 0.13)
    }
    for (let i = 0; i < Math.min(level, 4); i++) {
      const x = -half + 0.16 + (i * (length - 0.32)) / Math.max(1, Math.min(level, 4) - 1)
      if (level < 3 || i === 0 || i === Math.min(level, 4) - 1) s.add(lamp(new Shape(), 0, 0, 0.44), x, 0.17, deep - 0.05)
    }
    for (let i = 0; i < level - 1; i++) {
      peg(
        s,
        -half + 0.34 + ((i * 0.618 + v * 0.2) % 1) * (length - 0.7),
        0.17,
        0.5 + (i % 2) * 0.1,
        0.26,
        [C.red, C.navy, '#3f8f6a', '#e58a1f'][i]!
      )
    }
    // Kwietnik z napisem, którego nie widać spod aksamitek
    if (level > 1) s.box(half - 0.2, 0.17, deep - 0.12, 0.2, 0.06, 0.09, C.wood, {top: '#e8508a'})
    return s
  })
}

const GLASS = ['#f2c12e', '#e8508a', '#3f9fc7', '#5fb155', '#e58a1f', '#8a5fc0'] as const

/** Przystanek tramwajowy. Na końcu drabinki czeka „stajnia jednorożców”: kolorowy dach na białych gałęziach. */
function tramStop(level: number): (seed: number) => Shape {
  return variants(3, (v, random) => {
    const s = new Shape()
    const length = LENGTH[level - 1]!
    const half = length / 2
    const paint = [C.red, '#2f6fb0', C.green][v]!
    platform(s, length, level > 3 ? 0.62 : 0.4, '#c9c4ba', 0.09)
    // Słupek z rozkładem: czerwona głowa, żółta kartka
    const sign = (x: number): void => {
      stick(s, [x, 0.09, 0.5], [x, 0.66, 0.5], 0.016, C.steel)
      s.box(x, 0.62, 0.5, 0.2, 0.17, 0.03, C.white, {bottom: true})
      for (const side of [0, 2] as const) {
        const e = 0.5 + (side ? -0.015 : 0.015)
        decal(s, side, x, 0.705, e, 0.17, 0.14, paint)
        decal(s, side, x, 0.72, e, 0.1, 0.045, C.white, 0, 0.012)
        decal(s, side, x, 0.675, e, 0.13, 0.025, C.white, 0, 0.012)
      }
      s.box(x, 0.34, 0.5, 0.1, 0.13, 0.025, C.yellow, {bottom: true})
    }
    sign(-half + 0.14)
    if (level < 5) {
      const n = Math.min(3, level)
      const w = level === 1 ? 0.46 : 0.52
      for (let i = 0; i < n; i++) shelter(s, 0.12 + (i - (n - 1) / 2) * 0.68, 0.09, 0.62, w, paint, '#b7dbe6')
    } else {
      // Podwójny rząd białych „drzew” i dach z kolorowych szyb
      const z = 0.72
      const cols = 6
      const cell = (length - 0.1) / cols
      const y = (k: number, edge: boolean): number => 0.95 + (k % 2 ? 0.14 : 0) + (edge ? 0.1 : 0)
      for (let i = 0; i < cols; i++) {
        const l = -half + 0.05 + i * cell
        const r = l + cell
        for (let j = 0; j < 2; j++) {
          const n = z - 0.3 + j * 0.34
          const f = n + 0.34
          const a: Vec = [l, y(i, j === 1), f]
          const b: Vec = [r, y(i + 1, j === 1), f]
          const c: Vec = [r, y(i + 1, j === 0), n]
          const d: Vec = [l, y(i, j === 0), n]
          s.quad(a, b, c, d, GLASS[(i * 2 + j * 3 + v) % 6]!, 1).quad(d, c, b, a, GLASS[(i * 2 + j * 3 + v + 1) % 6]!, 1)
        }
      }
      for (let i = 0; i < 4; i++) {
        const x = -half + 0.35 + i * ((length - 0.7) / 3)
        stick(s, [x, 0.09, z], [x, 0.6, z], 0.028, C.white)
        for (const [dx, dz] of [
          [-0.2, -0.24],
          [0.2, -0.24],
          [0.2, 0.28],
          [-0.2, 0.28]
        ] as const)
          stick(s, [x, 0.58, z], [x + dx, 0.98, z + dz], 0.018, C.white)
      }
      for (const x of [-0.6, 0.5]) s.box(x, 0.17, z + 0.12, 0.4, 0.03, 0.1, C.wood)
      sign(half - 0.14)
      // Mały jednorożec pilnuje stajni
      const u = new Shape()
      u.box(0, 0.12, 0, 0.2, 0.1, 0.08, '#fffaf5', {bottom: true})
      for (const x of [-0.075, 0.075]) u.box(x, 0, 0, 0.035, 0.12, 0.06, '#efe6ea')
      beam(u, [0.08, 0.2, 0], [0.13, 0.32, 0], 0.06, 0.06, '#fffaf5')
      u.box(0.16, 0.3, 0, 0.1, 0.06, 0.055, '#fffaf5', {bottom: true})
      beam(u, [0.15, 0.36, 0], [0.19, 0.48, 0], 0.026, 0.026, C.gold, {tip: 0})
      beam(u, [0.1, 0.38, 0], [0.04, 0.24, 0], 0.035, 0.05, '#e8508a')
      beam(u, [-0.1, 0.21, 0], [-0.18, 0.1, 0], 0.035, 0.035, '#8a5fc0', {tip: 0})
      s.add(u, 0.02, 0.09, 1.26, 0.4, 1.25)
      s.box(0.02, 0, 1.26, 0.44, 0.09, 0.3, C.concrete)
    }
    if (level > 1) {
      // Tablica, która zawsze pokazuje „za 3 min”
      const x = half - 0.12
      stick(s, [x, 0.09, 0.78], [x, 0.8, 0.78], 0.016, C.steelDark)
      s.box(x - 0.08, 0.68, 0.78, 0.3, 0.13, 0.05, C.black, {bottom: true})
      for (const side of [0, 2] as const) decal(s, side, x - 0.08, 0.745, 0.78 + (side ? -0.025 : 0.025), 0.22, 0.05, '#ffb02e', 1)
    }
    if (level === 4) {
      // Kasa biletowa z zegarem
      s.box(0, 0, 1.12, 0.6, 0.46, 0.3, '#f3e6c8')
      hip(s, 0, 0.46, 1.12, 0.7, 0.2, 0.4, paint, 0.3)
      windows(s, 0, 1.27, [-0.18, 0.18], [0.26], 0.14, 0.18, random, {frame: C.white, lit: 1})
      decal(s, 0, 0, 0.18, 1.27, 0.13, 0.34, C.woodDark)
      decal(s, 2, 0, 0.28, 0.97, 0.36, 0.18, '#ffe6a8', 1)
      clock(s, 0, 0.78, 1.12, 0.12)
    }
    for (let i = 0; i < level; i++) {
      peg(
        s,
        -half + 0.3 + ((i * 0.618 + v * 0.23) % 1) * (length - 0.5),
        0.09,
        0.46 + (i % 2) * 0.08,
        0.26,
        ['#e58a1f', C.navy, '#7a4aa0', '#3f8f6a', C.red][i]!
      )
    }
    return s
  })
}

const RAIL = [1, 2, 3, 4, 5].map(railStation)
const TRAM = [1, 2, 3, 4, 5].map(tramStop)

/** Peron przy torze biegnącym wzdłuż X, po stronie +Z */
export function stationShape(level: number, layer: 'rail' | 'tram', seed: number): Shape {
  const at = Math.max(1, Math.min(5, Math.round(level))) - 1
  return (layer === 'tram' ? TRAM : RAIL)[at]!(seed)
}
