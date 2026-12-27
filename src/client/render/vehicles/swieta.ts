import {shade, type Vec} from '../kit.ts'
import type {Bryla} from './bryla.ts'
import type {Part} from './livery.ts'
import {beam, donut, RED, WHITE, wire} from './parts.ts'

// Dwa składy, które żyją poza rozkładem: świąteczny i widmo

const BULBS = ['#ff3b30', '#ffd23a', '#3ad46a', '#3aa0ff', '#ff7ad0'] as const

/** Sznur lampek od słupka do słupka, z lekkim zwisem; każda żarówka mruga w swoim rytmie */
function garland(s: Bryla, from: number, to: number, y: number, z: number, sag: number, first: number): void {
  const spans = Math.max(1, Math.round((to - from) / 0.27))
  const step = (to - from) / spans
  let bulb = first
  for (let i = 0; i < spans; i++) {
    const at = (k: number): Vec => [from + step * (i + k), y - sag * 4 * k * (1 - k), z]
    s.drobne(() => wire(s, [at(0), at(0.25), at(0.5), at(0.75), at(1)], 0.004, '#1f5a34'))
    for (const k of [0.12, 0.37, 0.63, 0.88]) {
      const p = at(k)
      const color = BULBS[bulb % BULBS.length]!
      s.as({gloss: 0.6}, () => s.ruch('lampka', 0, 0, bulb % 8, () => s.ico(p[0], p[1] - 0.013, p[2], 0.0145, color, {squash: 1.25})))
      bulb++
    }
  }
}

function gift(s: Bryla, x: number, y: number, z: number, w: number, h: number, paper: string, ribbon: string): void {
  s.box(x, y, z, w, h, w * 0.9, paper, {top: shade(paper, 1.18)})
  s.box(x, y, z, w * 0.2, h + 0.003, w * 0.92, ribbon)
  s.box(x, y, z, w * 1.02, h + 0.003, w * 0.18, ribbon)
  for (const side of [1, -1]) s.ico(x + side * w * 0.16, y + h + 0.012, z, w * 0.15, shade(ribbon, 1.15), {squash: 0.7})
}

/** Choinka z bombkami i gwiazdą */
function tree(s: Bryla, x: number, y: number, z: number): void {
  s.cylinder(x, y, z, 0.05, 0.05, '#c2362c', {sides: 8, r2: 0.058, top: '#5b3a24'})
  for (const [r, h, up] of [
    [0.125, 0.12, 0.045],
    [0.098, 0.11, 0.115],
    [0.068, 0.1, 0.18]
  ] as const)
    s.cylinder(x, y + up, z, r, h, up > 0.1 ? '#2f9a56' : '#27864a', {sides: 8, r2: 0.012})
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4
    const up = 0.06 + i * 0.022
    const r = 0.118 * (1 - (up - 0.045) / 0.27)
    s.ruch('lampka', 0, 0, i % 8, () => s.ico(x + Math.cos(a) * r, y + up, z + Math.sin(a) * r, 0.013, BULBS[i % BULBS.length]!))
  }
  s.as({neon: 0.8}, () => {
    for (let i = 0; i < 5; i++) {
      const [a, b, c] = [i, i + 0.5, i - 0.5].map(k => Math.PI / 2 + (k / 5) * Math.PI * 2) as [number, number, number]
      const p = (t: number, r: number): Vec => [x, y + 0.295 + Math.sin(t) * r, z + Math.cos(t) * r]
      for (const d of [0.01, -0.01]) {
        const mid: Vec = [x + d, y + 0.295, z]
        if (d > 0) s.tri(mid, p(a, 0.036), p(c, 0.015), '#ffe05a').tri(mid, p(b, 0.015), p(a, 0.036), '#ffd23a')
        else s.tri(mid, p(c, 0.015), p(a, 0.036), '#ffe05a').tri(mid, p(a, 0.036), p(b, 0.015), '#ffd23a')
      }
    }
  })
}

/** Lampki na całym składzie, prezenty i choinka na dachu, a z przodu renifer z czerwonym nosem */
export function festive(s: Bryla, p: Part): void {
  const {h} = p
  const roof = 0.612
  const front = p.cabFront ? h - 0.3 : h - 0.06
  const rear = p.cabRear ? -h + 0.3 : -h + 0.06
  for (const side of [1, -1]) garland(s, rear, front, 0.572, side * 0.216, 0.03, p.i * 3 + (side > 0 ? 0 : 2))
  if (p.cabFront) {
    // Poroże i nos: świeci zawsze, bo prowadzi przez mgłę
    for (const side of [1, -1]) {
      const root: Vec = [h - 0.36, roof - 0.02, side * 0.07]
      const mid: Vec = [h - 0.4, roof + 0.11, side * 0.14]
      const tip: Vec = [h - 0.37, roof + 0.21, side * 0.2]
      beam(s, root, mid, 0.026, '#8a5a32', 5)
      beam(s, mid, tip, 0.021, '#9c6a3c', 5)
      beam(s, mid, [h - 0.3, roof + 0.15, side * 0.19], 0.017, '#a87848', 4)
      beam(s, [h - 0.385, roof + 0.16, side * 0.17], [h - 0.46, roof + 0.2, side * 0.19], 0.016, '#a87848', 4)
    }
    s.as({neon: 1}, () => s.ico(h - 0.028, 0.27, 0, 0.04, '#ff2a1f', {detail: 1}))
  }
  if (p.i % 2 === 0) {
    const x = p.cabFront ? -0.02 : 0.1
    gift(s, x, roof, 0.03, 0.12, 0.085, '#2f8f4e', '#ffd23a')
    gift(s, x - 0.15, roof, -0.03, 0.14, 0.11, '#f4f0e4', RED)
    gift(s, x - 0.14, roof + 0.115, 0, 0.09, 0.065, '#3a78c8', WHITE)
  } else tree(s, -0.42, roof - 0.012, 0)
}

/** Prześcieradło z oczami: falujący rąbek, a z tyłu ogon */
function sheet(s: Bryla, x: number, y: number, z: number, k: number, color: string): void {
  const n = 9
  const rows = [
    [0.1, -0.02],
    [0.082, 0.07],
    [0.076, 0.135],
    [0.05, 0.185],
    [0.0, 0.2]
  ] as const
  const at = (row: number, i: number): Vec => {
    const [r, up] = rows[row]!
    const a = (i / n) * Math.PI * 2
    const wave = row ? 0 : (i % 3 ? 0.014 : -0.018) * k
    return [x + Math.cos(a) * r * k - (row ? 0 : 0.03 * k), y + up * k + wave, z + Math.sin(a) * r * k]
  }
  for (let row = 0; row < rows.length - 1; row++)
    for (let i = 0; i < n; i++) {
      const [a, b, c, d] = [at(row, i), at(row, i + 1), at(row + 1, i + 1), at(row + 1, i)]
      const tone = shade(color, 0.92 + row * 0.05)
      s.tri(b, a, d, tone)
      if (row < rows.length - 2) s.tri(b, d, c, shade(tone, 1.04))
      if (!row) s.tri(a, b, d, shade(color, 0.7))
    }
  {
    for (const e of [1, -1]) s.box(x + 0.068 * k, y + 0.112 * k, z + e * 0.028 * k, 0.02 * k, 0.034 * k, 0.022 * k, '#17323a')
    s.box(x + 0.076 * k, y + 0.07 * k, z, 0.018 * k, 0.026 * k, 0.03 * k, '#17323a')
  }
  for (const e of [1, -1]) s.ico(x + 0.05 * k, y + 0.07 * k, z + e * 0.085 * k, 0.018 * k, color)
}

/** Cały parowóz świeci od środka, w tendrze zamiast węgla jadą duchy, a z tyłu ciągną się łańcuchy */
export function ghost(s: Bryla, p: Part): void {
  const {h} = p
  sheet(s, -h + 0.33, 0.44, 0.07, 1, '#d8fff0')
  sheet(s, -h + 0.2, 0.42, -0.07, 0.82, '#bff5e4')
  for (const side of [1, -1])
    for (let i = 0; i < 4; i++) donut(s, -h + 0.06 + (i % 2) * 0.012, 0.2 - i * 0.035, side * 0.12, 0.018, 0.006, ['#7fd0b8', '#9fe8d0'], 6)
  // Świeci wszystko, co nie jest oknem ani lampą, także to, co ma już własny ruch: koła, wiązary i budka
  for (let i = 0; i < s.fx.length; i += 4) if (!s.fx[i]) s.fx[i] = 156
  s.reszta('duch')
}
