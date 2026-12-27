import {Shape, shade} from '../kit.ts'
import {type End, flatEnd, Hull} from './hull.ts'
import {type Colors, decorate, door, glassFor, has, type Part, skinOf, windows} from './livery.ts'
import {textWidth, write} from './letters.ts'
import {against, axle, beam, bogie, buffers, cooler, DARK, frame, FRAME, GLASS, lantern, vent} from './parts.ts'
import {KIBEL, LV, LV_PIETRO, PIETRO} from './profiles.ts'

/** Napis na obu burtach */
export function signs(s: Shape, hull: Hull, text: string, x: number, level: number, h: number, color: string, plate?: string): void {
  for (const side of [1, -1] as const) {
    const p = hull.sideAt(x, level, side)
    const f = frame(p, [0, 0, side])
    if (plate) {
      const w = textWidth(text) * h + h * 0.7
      const t = h * 0.8
      s.quad(
        [x - (w / 2) * side, p[1] - t, p[2] + side * 0.006],
        [x + (w / 2) * side, p[1] - t, p[2] + side * 0.006],
        [x + (w / 2) * side, p[1] + t, p[2] + side * 0.006],
        [x - (w / 2) * side, p[1] + t, p[2] + side * 0.006],
        plate
      )
    }
    write(s, f, text, h, color, {lift: 0.01})
  }
}

/** Odkryty pomost z balustradą i słupkami pod dach; `tip` to skraj pojazdu */
export function openPlatform(
  s: Shape,
  from: number,
  tip: number,
  end: End,
  c: Colors,
  o: {z: number; floor: number; roof: number; panel?: string; dash?: number}
): void {
  const l = Math.abs(tip - from)
  const mid = (from + tip) / 2
  s.box(mid, o.floor - 0.03, 0, l, 0.03, o.z * 2, '#7a5a3a', {top: '#a37b4d'})
  const x = tip - end * 0.015
  const z = o.z - 0.015
  const post = '#c9a23a'
  for (const side of [1, -1]) {
    beam(s, [x, o.floor, side * z], [x, o.roof, side * z], 0.022, post)
    beam(s, [from + end * 0.02, o.floor + 0.13, side * z], [x, o.floor + 0.13, side * z], 0.018, post)
  }
  if (o.panel) {
    // Fartuch przed motorniczym
    s.box(x, o.floor - 0.03, 0, 0.026, o.dash ?? 0.17, o.z * 1.86, o.panel, {top: shade(o.panel, 1.25)})
  } else {
    beam(s, [x, o.floor + 0.13, -z], [x, o.floor + 0.13, z], 0.018, post)
    for (const k of [-0.5, 0, 0.5]) beam(s, [x, o.floor, k * z], [x, o.floor + 0.13, k * z], 0.012, c.accent)
  }
}

/** Kolorowy zygzak, którego przewoźnik nie zamawiał */
export function graffiti(hull: Hull, x: number, side: End, seed: number): void {
  const colors = ['#ff5fa2', '#37c8e0', '#ffd23a', '#7bd651', '#b46cf0']
  const at = (i: number): string => colors[(i + seed) % colors.length]!
  const l = 0.095
  hull.side(
    [
      [x - 2.2 * l, 1],
      [x + 2.1 * l, 1],
      [x + 2.35 * l, 2.42],
      [x - 1.95 * l, 2.3]
    ],
    '#1d1d22',
    {lift: 0.0072, only: side}
  )
  for (let i = 0; i < 4; i++) {
    const a = x + (i - 2) * l
    const high = i % 2 ? 1.94 : 2.36
    const low = i % 2 ? 1.02 : 1.1
    const lean = i % 2 ? 0.022 : 0.006
    hull.side(
      [
        [a + 0.004, low],
        [a + l - 0.004, low + 0.1],
        [a + l + lean - 0.004, high - 0.02],
        [a + lean + 0.006, high - 0.12]
      ],
      at(i),
      {lift: 0.0085, only: side}
    )
    hull.side(
      [
        [a + 0.028, low + 0.32],
        [a + l - 0.03, low + 0.36],
        [a + l - 0.03 + lean * 0.6, low + 0.62],
        [a + 0.028 + lean * 0.6, low + 0.58]
      ],
      i % 2 ? '#ffffff' : at(i + 2),
      {lift: 0.0098, only: side}
    )
  }
}

/** Wagon osobowy; z balkonem to skansen z odkrytymi pomostami */
export function coach(p: Part): Shape {
  const s = new Shape()
  const {c, look} = p
  const open = has(p, 'balkon')
  const reach = open ? 0.2 : 0.05
  const hull = new Hull(s, KIBEL, LV, -p.h + reach, p.h - reach, flatEnd(7), flatEnd(7))
  hull.skin(skinOf(p, hull))
  decorate(p, hull)
  if (p.v.id === 'wagon-ryflak')
    for (const k of [1.1, 1.3, 1.5, 1.7]) hull.rect(hull.rear, hull.front, k, k + 0.09, shade(c.body, 1.35), {lift: 0.005})

  const wide = 0.115
  const leaf = look.pattern === 'okna' || look.pattern === 'dol' ? c.front : c.accent
  const doors = open ? [] : [hull.rear + 0.085, hull.front - 0.085]
  for (const x of doors) door(hull, x, wide, leaf === c.body ? shade(c.body, 0.75) : leaf, {leaves: 1})
  windows(hull, open ? hull.rear + 0.03 : hull.rear + 0.17, open ? hull.front - 0.03 : hull.front - 0.17, [], 0, {
    pane: open ? 0.085 : 0.125,
    gap: open ? 0.04 : 0.036,
    color: glassFor(look.pattern)
  })

  for (const end of [1, -1] as const) {
    buffers(s, end * p.h, end, {y: 0.155})
    const x = end * (p.h - reach)
    if (open) {
      openPlatform(s, x, end * (p.h - 0.03), end, c, {z: 0.21, floor: 0.19, roof: 0.555})
      s.box(end * (p.h - 0.11), 0.555, 0, 0.18, 0.045, 0.44, c.roof, {taperZ: 0.72, taper: 1})
      s.box(x + end * 0.004, 0.19, 0, 0.008, 0.33, 0.12, c.accent)
    } else s.box(x + end * 0.02, 0.17, 0, 0.04, 0.37, 0.2, '#2f3138', {top: '#50555f'})
  }
  if (p.h < 0.8) for (const x of [p.h - 0.38, 0.38 - p.h]) axle(s, x, {r: 0.07})
  else for (const x of [p.h - 0.34, 0.34 - p.h]) bogie(s, x)
  s.box(0, 0.075, 0, p.h * 0.7, 0.07, 0.34, FRAME)

  const y = hull.roof
  if (has(p, 'klimatyzator')) {
    cooler(s, -0.36, y, '#dfe2e5', {w: 0.32})
    if (p.v.id !== 'wagon-ciszy' && p.v.id !== 'wagon-caferegio')
      s.box(0.42, y - 0.015, 0, 0.3, 0.035, 0.26, shade(c.roof, 0.95), {top: shade(c.roof, 1.2), taper: 0.94})
  } else for (const k of [-0.66, -0.33, 0, 0.33, 0.66]) vent(s, k * p.h, y, 0, shade(c.roof, 1.4))
  if (has(p, 'graffiti')) {
    graffiti(hull, 0.3, 1, p.v.id.length)
    graffiti(hull, 0.3, -1, p.v.id.length + 2)
  }
  if (has(p, 'latarnia')) lantern(s, [-p.h + 0.045, 0.43, 0.15], -1, 0.03, '#b3261e')

  const sign = look.sign ?? ''
  const word = sign.startsWith('kl.') ? sign.slice(4) : sign
  if (look.pattern !== 'fala' && /^[0-9A-ZĄĆĘŁŃÓŚŻŹ]{1,6}$/.test(word)) {
    const below = look.pattern === 'okna' ? c.body : look.pattern === 'dol' ? c.accent : c.body
    const digit = word.length === 1
    signs(
      s,
      hull,
      word,
      digit ? hull.front - 0.23 : has(p, 'graffiti') ? -0.3 : 0,
      digit ? 1.5 : 1.44,
      digit ? 0.125 : 0.125,
      against(below, DARK, '#fff3cf')
    )
  }
  return s
}

/** Wagon piętrowy: dwa rzędy okien, dolny prawie przy torach */
export function doubleDeck(p: Part): Shape {
  const s = new Shape()
  const {c, look} = p
  const reach = 0.05
  const hull = new Hull(s, PIETRO, LV_PIETRO, -p.h + reach, p.h - reach, flatEnd(9), flatEnd(9))
  hull.skin(skinOf(p, hull))
  decorate(p, hull)
  const leaf = look.pattern === 'dol' ? c.front : c.accent
  const doors = [hull.rear + 0.26, hull.front - 0.26]
  for (const x of doors) {
    hull.rect(x - 0.085, x + 0.085, 0.4, 3.4, leaf, {lift: 0.005})
    hull.rect(x - 0.065, x - 0.008, 1.7, 3.1, GLASS, {lift: 0.008, glow: 1})
    hull.rect(x + 0.008, x + 0.065, 1.7, 3.1, GLASS, {lift: 0.008, glow: 1})
  }
  windows(hull, doors[0]! + 0.09, doors[1]! - 0.09, [], 0, {pane: 0.14, s0: 2.12, s1: 2.92, color: GLASS})
  windows(hull, hull.rear + 0.05, hull.front - 0.05, [], 0, {pane: 0.14, s0: 4.12, s1: 4.88, color: GLASS})
  for (const end of [1, -1] as const) {
    buffers(s, end * p.h, end, {y: 0.155})
    s.box(end * (p.h - 0.03), 0.17, 0, 0.04, 0.4, 0.22, '#2f3138', {top: '#50555f'})
    bogie(s, end * (p.h - 0.2), {base: 0.18})
  }
  const y = hull.roof
  if (has(p, 'klimatyzator')) for (const x of [-0.5, 0.5]) cooler(s, x, y, '#dfe2e5', {w: 0.24, fans: 1})
  else for (const k of [-0.6, -0.2, 0.2, 0.6]) vent(s, k * p.h, y, 0, shade(c.roof, 1.3))
  return s
}
