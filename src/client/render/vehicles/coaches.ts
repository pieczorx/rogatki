import {shade} from '../kit.ts'
import {Bryla} from './bryla.ts'
import {type End, flatEnd, Hull} from './hull.ts'
import {tag, textWidth, write} from './letters.ts'
import {tabliczka, wkladana} from './napis.ts'
import {type Colors, decorate, door, glassFor, has, paintLook, type Part, ribs, skinOf, trims, windows} from './livery.ts'
import {
  against,
  arch,
  beam,
  belly,
  bogie,
  both,
  buffers,
  cooler,
  DARK,
  exhaust,
  frame,
  GLASS,
  grab,
  headlight,
  IRON,
  ladder,
  lantern,
  pane,
  pedestal,
  plate,
  railing,
  rim,
  roofBox,
  slat,
  vent,
  wire
} from './parts.ts'
import {KIBEL, LV, LV_PIETRO, PIETRO} from './profiles.ts'

/** Napis na obu burtach */
export function signs(s: Bryla, hull: Hull, text: string, x: number, level: number, h: number, color: string, board?: string): void {
  s.drobne(() =>
    both(side => {
      const f = hull.onSide(x, level, side)
      if (!board) return void write(s, f, text, h, color, {lift: 0.01})
      // Na desce mieści się cała relacja, więc z kursem stoi na niej numer i cel
      const w = Math.max(textWidth(text) * h, 0.26)
      pane(s, f, 0, 0, w + h * 0.7, h * 1.6, board, 0.008)
      rim(s, f, 0, 0, w + h * 0.7, h * 1.6, 0.006, 0.012, shade(board, 0.6))
      tabliczka(s, {f, h, w, color, neon: 0, lift: 0.01, bold: 1.15}, text)
    })
  )
}

/** Tablica relacji pod dachem, dla wagonu bez własnej deski */
const relacja = (s: Bryla, hull: Hull): void => both(side => wkladana(s, hull.onSide(0, hull.lv.eave - 0.12, side), 0.32, 0.036, true))

/** Odkryty pomost z balustradą i słupkami pod dach; `tip` to skraj pojazdu */
export function openPlatform(
  s: Bryla,
  from: number,
  tip: number,
  end: End,
  c: Colors,
  o: {z: number; floor: number; roof: number; panel?: string; dash?: number}
): void {
  const l = Math.abs(tip - from)
  const mid = (from + tip) / 2
  s.box(mid, o.floor - 0.03, 0, l, 0.03, o.z * 2, '#7a5a3a', {top: '#a37b4d', bottom: true})
  const x = tip - end * 0.016
  const z = o.z - 0.015
  const post = '#d1a93c'
  s.as({gloss: 0.7}, () => {
    for (const side of [1, -1]) {
      beam(s, [x, o.floor, side * z], [x, o.roof, side * z], 0.02, post, 4)
      beam(s, [from + end * 0.02, o.floor + 0.14, side * z], [x, o.floor + 0.14, side * z], 0.016, post)
      s.drobne(() => {
        beam(s, [from + end * 0.02, o.floor, side * z], [from + end * 0.02, o.roof, side * z], 0.014, post)
        beam(s, [from + end * 0.02, o.floor + 0.07, side * z], [x, o.floor + 0.07, side * z], 0.01, post)
      })
    }
  })
  // Stopnie po obu stronach
  both(side => {
    s.box(mid, o.floor - 0.085, side * (z + 0.012), l * 0.8, 0.012, 0.05, '#8a5a30', {top: '#c08a50', bottom: true})
    s.drobne(() => {
      for (const k of [-0.36, 0.36]) s.box(mid + k * l, o.floor - 0.085, side * z, 0.01, 0.07, 0.012, IRON)
    })
  })
  if (o.panel) {
    // Fartuch przed motorniczym, wygięty jak tarcza
    const high = o.dash ?? 0.17
    s.bevel(x - end * 0.002, o.floor - 0.05, 0, 0.03, high + 0.04, o.z * 1.9, o.panel, {r: 0.014, top: shade(o.panel, 1.3)})
    s.drobne(() => {
      const f = frame([x + end * 0.0135, o.floor + high * 0.45, 0], [end, 0, 0])
      rim(s, f, 0, 0, o.z * 1.6, high * 0.72, 0.006, 0.004, '#e8c987')
    })
  } else {
    for (const side of [1, -1])
      s.open.push({
        right: {x: mid + end * 0.01, y: o.floor + 0.075, z: side * 0.105, turn: side > 0 ? 0.35 * end : Math.PI - 0.35 * end, r: 0.046},
        pose: 1
      })
    railing(
      s,
      [
        [x, o.floor, z],
        [x, o.floor, z * 0.33],
        [x, o.floor, -z * 0.33],
        [x, o.floor, -z]
      ],
      0.14,
      c.accent
    )
  }
}

/** Kolorowy napis, którego przewoźnik nie zamawiał */
export function graffiti(hull: Hull, x: number, side: End, seed: number): void {
  hull.shape.drobne(s => tag(s, hull.onSide(x, 1.46, side), seed, 0.105, 0.0095))
}

/** Wałki gumowe wokół przejścia, czerwone lampki i drabinka na szczycie wagonu */
function wagonEnd(s: Bryla, p: Part, x: number, end: End, o: {roof: number; wall: string}): void {
  const reach = Math.abs(end * p.h - x)
  s.as({gloss: 0.1}, () => {
    s.box(x + (end * reach) / 2, 0.17, 0, reach + 0.012, 0.36, 0.17, '#2b2d34', {bottom: true, top: '#454a55'})
    both(side =>
      s.bevel(x + end * (reach / 2 + 0.002), 0.18, side * 0.098, reach + 0.012, 0.37, 0.042, '#33363e', {r: 0.014, top: '#50555f'})
    )
    s.barrel(x + end * (reach / 2 + 0.002), 0.548, 0, 0.022, reach + 0.012, '#3b3f48', {sides: 7})
  })
  plate(s, end * p.h + end * 0.002, end, -0.055, 0.055, 0.2, 0.49, shade(o.wall, 0.8))
  s.drobne(() => {
    plate(s, end * p.h + end * 0.0035, end, -0.03, 0.03, 0.34, 0.46, GLASS, 0.8)
    for (const [z, y] of [
      [0.19, 0.205],
      [-0.19, 0.205]
    ] as const)
      headlight(s, [x + end * 0.001, y, z], [end, 0, 0], 0.017, end, {red: true, rim: DARK, n: 6})
    for (const dz of [0.15, 0.2]) beam(s, [x + end * 0.012, 0.25, dz], [x + end * 0.012, o.roof - 0.09, dz], 0.008, '#c4c9d1')
    for (let i = 0; i < 5; i++) s.box(x + end * 0.012, 0.27 + i * 0.05, 0.175, 0.008, 0.006, 0.05, '#c4c9d1')
  })
}

const seedOf = (p: Part): number => (p.v.price ^ (p.v.id.length * 37)) & 255

/** Wagon osobowy; z balkonem to skansen z odkrytymi pomostami */
export function coach(p: Part): Bryla {
  const s = new Bryla()
  paintLook(s)
  const {c, look, v} = p
  const open = has(p, 'balkon')
  const reach = open ? 0.2 : 0.045
  const hull = new Hull(s, KIBEL, LV, -p.h + reach, p.h - reach, flatEnd(7), flatEnd(7))
  hull.skin(skinOf(p, hull))
  decorate(p, hull)
  const low = look.pattern === 'dol' ? c.accent : c.body
  trims(hull, c.roof, shade(low, 0.6))
  if (v.id === 'wagon-ryflak' || v.id === 'wagon-bonanza') ribs(hull, [1.12, 1.27, 1.42, 1.57, 1.72], shade(c.body, 1.3), 0.009, 0.008)
  else if (!open && look.pattern !== 'fala') ribs(hull, [1.14], shade(low, 0.86))
  // Wagon z desek: pionowe listwy na dole burty
  if (open) {
    const n = Math.round((hull.front - hull.rear) / 0.062)
    s.drobne(() =>
      both(side => {
        for (let i = 1; i < n; i++) {
          const f = hull.onSide(hull.rear + ((hull.front - hull.rear) * i) / n, 1.45, side)
          slat(s, f, 0, 0, 0.007, 0.14, 0.004, shade(c.body, 0.78))
        }
      })
    )
    ribs(hull, [LV.belt - 0.06, 1.08], c.accent, 0.012, 0.009)
  }

  const wide = 0.115
  const leaf = look.pattern === 'okna' || look.pattern === 'dol' ? c.front : c.accent
  const doors = open ? [] : [hull.rear + 0.085, hull.front - 0.085]
  for (const x of doors) door(hull, x, wide, leaf === c.body ? shade(c.body, 0.75) : leaf, {leaves: 1})
  const modernGlass = look.pattern === 'okna'
  const curtains: Record<string, string> = {
    'wagon-112a': '#d8b25a',
    'wagon-wars': '#f3ead6',
    'wagon-boazeria': '#8e2230',
    'wagon-sypialny': '#6d7fb0',
    'wagon-kuszetka': '#8fa6cf',
    'wagon-ci28': '#d9c98f',
    'wagon-orient': '#c0392b',
    'wagon-balowy': '#f0d58a'
  }
  windows(hull, open ? hull.rear + 0.03 : hull.rear + 0.17, open ? hull.front - 0.03 : hull.front - 0.17, [], 0, {
    pane: open ? 0.085 : modernGlass ? 0.17 : 0.125,
    gap: open ? 0.04 : modernGlass ? 0.024 : 0.036,
    color: glassFor(look.pattern),
    seed: seedOf(p),
    blind: curtains[v.id] ?? '#c9b98f',
    ...(modernGlass ? {} : {frame: open ? c.accent : '#cfd4da'})
  })

  for (const end of [1, -1] as const) {
    const x = end * (p.h - reach)
    buffers(s, end * p.h, end, {y: 0.152, z: 0.16, reach: open ? 0.06 : reach + 0.012, hook: true})
    if (open) {
      openPlatform(s, x, end * (p.h - 0.03), end, c, {z: 0.21, floor: 0.19, roof: 0.545})
      s.as({season: 'odsniezany', gloss: 0.15}, () =>
        arch(s, Math.min(x, end * (p.h - 0.012)), Math.max(x, end * (p.h - 0.012)), 0.53, 0.243, 0.1, c.roof, {n: 6})
      )
      const f = frame([x + end * 0.001, 0.36, 0], [end, 0, 0])
      pane(s, f, 0, 0, 0.13, 0.33, c.accent, 0.003)
      s.drobne(() => {
        pane(s, f, 0, 0.08, 0.08, 0.1, GLASS, 0.005, 1)
        rim(s, f, 0, 0.08, 0.08, 0.1, 0.008, 0.01, '#e8c987')
      })
      s.bevel(end * (p.h - 0.052), 0.11, 0, 0.03, 0.08, 0.42, shade(c.body, 0.7), {r: 0.008, bottom: true})
    } else wagonEnd(s, p, x, end, {roof: hull.roof, wall: c.body})
  }
  if (p.h < 0.8) {
    for (const x of [p.h - 0.38, 0.38 - p.h]) pedestal(s, x, {r: 0.07, top: 0.145, n: 10, fork: '#33363e'})
    belly(s, 0.48 - p.h, p.h - 0.48, 0.135, seedOf(p))
  } else {
    for (const x of [p.h - 0.34, 0.34 - p.h]) bogie(s, x, {modern: modernGlass})
    belly(s, 0.55 - p.h, p.h - 0.55, 0.135, seedOf(p))
  }

  const y = hull.roof
  if (v.id === 'wagon-wars') {
    // Kuchnia: komin, wentylator i zapach schabowego
    exhaust(s, -0.5, y, 0.08, 0.075, 0.028, '#8b919b', 'kuchnia')
    exhaust(s, -0.41, y, 0.08, 0.055, 0.022, '#8b919b')
    cooler(s, -0.2, y, '#dfe2e5', {w: 0.24, fans: 1})
    vent(s, 0.55, y)
  } else if (has(p, 'klimatyzator')) {
    cooler(s, -0.36, y, '#dfe2e5', {w: 0.34})
    if (v.id !== 'wagon-ciszy' && v.id !== 'wagon-caferegio') roofBox(s, 0.42, y, 0.36, 0.036, 0.28, shade(c.roof, 1.18))
  } else for (const k of [-0.66, -0.33, 0, 0.33, 0.66]) vent(s, k * p.h, y, 0, shade(c.roof, 1.4))
  if (has(p, 'graffiti')) {
    graffiti(hull, 0.3, 1, v.id.length)
    graffiti(hull, 0.3, -1, v.id.length + 2)
  }
  if (has(p, 'latarnia')) lantern(s, [-p.h + 0.045, 0.43, 0.15], -1, 0.03, '#b3261e', {red: true})
  if (v.id === 'wagon-kolejka') queue(s, hull)
  if (v.id === 'wagon-koza') stove(s, hull)
  if (v.id === 'wagon-widokowy') lookout(s, p, hull)

  const sign = look.sign ?? ''
  const word = sign.startsWith('kl.') ? sign.slice(4) : sign
  let deska = false
  if (look.pattern !== 'fala' && word && word.length <= 12) {
    const below = look.pattern === 'okna' ? c.body : look.pattern === 'dol' ? c.accent : c.body
    if (word.length === 1) signs(s, hull, word, hull.front - 0.23, 1.5, 0.1, against(below, DARK, '#fff3cf'))
    else if (word === sign && /^[A-ZĄĆĘŁŃÓŚŻŹI]{3,6}$/.test(word))
      signs(s, hull, word, has(p, 'graffiti') ? -0.3 : 0, 1.5, 0.1, against(below, DARK, '#fff3cf'))
    else if (sign === word) {
      signs(s, hull, word, has(p, 'graffiti') ? -0.4 : 0, 1.55, 0.034, '#23252b', '#f4f1e8')
      deska = true
    }
  }
  if (!deska) relacja(s, hull)
  return s
}

/** Kolejka do toalety nie zmieściła się w środku: ktoś stoi na stopniu z rolką */
function queue(s: Bryla, hull: Hull): void {
  const x = hull.front - 0.3
  s.drobne(() => {
    const f = hull.onSide(x, 1.5, 1)
    pane(s, f, 0, 0, 0.1, 0.05, '#d8322a', 0.012)
    write(s, f, 'WC', 0.034, '#ffffff', {lift: 0.014, bold: 1.4})
    const g = hull.onSide(x, 1.5, -1)
    pane(s, g, 0, 0, 0.1, 0.05, '#d8322a', 0.012)
    write(s, g, 'WC', 0.034, '#ffffff', {lift: 0.014, bold: 1.4})
  })
}

/** Wagon z piecykiem: rura z daszkiem, drewno pod podłogą i kot na dachu, bo tam najcieplej */
function stove(s: Bryla, hull: Hull): void {
  const y = hull.roof
  s.marks.push({kind: 'kuchnia', at: [0.22, y + 0.16, 0.07]})
  s.cylinder(0.22, y - 0.03, 0.07, 0.026, 0.13, '#2b2d33', {sides: 7})
  s.drobne(() => {
    for (const k of [0.02, 0.07]) s.cylinder(0.22, y + k, 0.07, 0.031, 0.012, '#4a4e58', {sides: 7})
  })
  s.cylinder(0.22, y + 0.125, 0.07, 0.05, 0.03, '#33363e', {sides: 7, r2: 0.006, top: '#4a4e58'})
  // Kot w kłębek: pręgowany, z ogonem dookoła
  const fur = '#e08a3a'
  s.as({gloss: 0}, () => {
    s.ico(0.06, y + 0.024, 0.05, 0.062, [fur, '#f0a254', '#c9722a'], {squash: 0.62, flat: 0.7})
    s.ico(0.112, y + 0.05, 0.078, 0.034, fur)
    for (const e of [-1, 1]) s.cylinder(0.112 + e * 0.017, y + 0.072, 0.082, 0.011, 0.026, '#c9722a', {sides: 4, r2: 0})
    s.drobne(() =>
      wire(
        s,
        [
          [0.01, y + 0.02, 0.09],
          [0.05, y + 0.018, 0.118],
          [0.1, y + 0.02, 0.112]
        ],
        0.02,
        '#c9722a',
        4
      )
    )
  })
  both(side => {
    for (let i = 0; i < 5; i++)
      s.barrel(-0.05 + (i % 3) * 0.05 + (i > 2 ? 0.025 : 0), 0.075 + (i > 2 ? 0.036 : 0), side * 0.212, 0.021, 0.05, '#7a5433', {
        along: 'z',
        sides: 6,
        cap: '#d9b07a'
      })
  })
}

/** Taras na końcu wagonu z leżakiem i lornetką na ekrany akustyczne */
function lookout(s: Bryla, p: Part, hull: Hull): void {
  const y = hull.roof
  // Szklana kopuła na dachu
  s.as({gloss: 0.95, season: 'czysty'}, () => {
    const x0 = -0.42
    const x1 = 0.42
    const n = 6
    for (let i = 0; i < n; i++) {
      const a = x0 + ((x1 - x0) * i) / n
      const b = x0 + ((x1 - x0) * (i + 1)) / n
      both(side => {
        const q = [
          [a + 0.004, y - 0.05, side * 0.18],
          [b - 0.004, y - 0.05, side * 0.18],
          [b - 0.004, y + 0.1, side * 0.13],
          [a + 0.004, y + 0.1, side * 0.13]
        ] as const
        if (side > 0) s.quad(q[0], q[1], q[2], q[3], i % 2 ? '#5f93ad' : '#6fa3bb', 1)
        else s.quad(q[1], q[0], q[3], q[2], i % 2 ? '#5f93ad' : '#6fa3bb', 1)
      })
      s.quad(
        [a + 0.004, y + 0.1, 0.13],
        [b - 0.004, y + 0.1, 0.13],
        [b - 0.004, y + 0.1, -0.13],
        [a + 0.004, y + 0.1, -0.13],
        '#86b9cf',
        0.6
      )
    }
    for (const x of [x0, x1]) plate(s, x, x > 0 ? 1 : -1, -0.13, 0.13, y - 0.02, y + 0.1, '#5f93ad', 1)
  })
  s.drobne(() => {
    for (let i = 0; i <= 6; i++) {
      const x = -0.42 + i * 0.14
      wire(
        s,
        [
          [x, y - 0.05, 0.182],
          [x, y + 0.102, 0.132],
          [x, y + 0.102, -0.132],
          [x, y - 0.05, -0.182]
        ],
        0.012,
        p.c.accent
      )
    }
  })
}

/** Wagon piętrowy: dwa rzędy okien, dolny prawie przy torach */
export function doubleDeck(p: Part): Bryla {
  const s = new Bryla()
  paintLook(s)
  const {c, look} = p
  const reach = 0.045
  const hull = new Hull(s, PIETRO, LV_PIETRO, -p.h + reach, p.h - reach, flatEnd(9), flatEnd(9))
  hull.skin(skinOf(p, hull))
  decorate(p, hull)
  const mid = 0
  const l = hull.front - hull.rear
  both(side => {
    slat(s, hull.onSide(mid, 7 - 0.04, side), 0, 0, l, 0.012, 0.011, shade(c.roof, 0.85), shade(c.roof, 1.2))
    slat(s, hull.onSide(mid, 3.5, side), 0, 0, l, 0.012, 0.007, look.pattern === 'fala' ? '#ffffff' : c.accent)
    slat(s, hull.onSide(mid, 0.6, side), 0, 0, l, 0.014, 0.006, shade(c.body, 0.55))
  })
  const leaf = look.pattern === 'dol' ? c.front : c.accent
  const doors = [hull.rear + 0.26, hull.front - 0.26]
  for (const x of doors) door(hull, x, 0.17, leaf, {s0: 0.35, s1: 3.3, low: 1.75, high: 3})
  const modernGlass = look.pattern !== 'dwa-pasy'
  const style = {
    pane: modernGlass ? 0.17 : 0.13,
    gap: modernGlass ? 0.022 : 0.034,
    color: GLASS,
    seed: seedOf(p),
    ...(modernGlass ? {} : {frame: '#d9dde2'})
  }
  if (modernGlass)
    s.as({gloss: 0.8}, () => {
      hull.rect(doors[0]! + 0.1, doors[1]! - 0.1, 2.04, 2.98, '#1b1f26', {lift: 0.0045})
      hull.rect(hull.rear + 0.03, hull.front - 0.03, 4.04, 4.96, '#1b1f26', {lift: 0.0045})
    })
  windows(hull, doors[0]! + 0.12, doors[1]! - 0.12, [], 0, {...style, s0: 2.12, s1: 2.9})
  windows(hull, hull.rear + 0.05, hull.front - 0.05, [], 0, {...style, s0: 4.12, s1: 4.88})
  for (const end of [1, -1] as const) {
    buffers(s, end * p.h, end, {y: 0.152, z: 0.16, reach: reach + 0.012})
    wagonEnd(s, p, end * (p.h - reach), end, {roof: 0.72, wall: c.body})
    bogie(s, end * (p.h - 0.21), {base: 0.19, modern: modernGlass})
  }
  belly(s, 0.42 - p.h, p.h - 0.42, 0.08, seedOf(p), {low: 0.032})
  const y = hull.roof
  if (has(p, 'klimatyzator')) for (const x of [-0.5, 0.5]) cooler(s, x, y, '#dfe2e5', {w: 0.28, fans: 1, d: 0.24, h: 0.04})
  else for (const k of [-0.6, -0.2, 0.2, 0.6]) vent(s, k * p.h, y, 0, shade(c.roof, 1.3))
  if (look.sign) signs(s, hull, look.sign, 0, 3.5, 0.034, '#23252b', '#f4f1e8')
  grab(s, hull.front - 0.03, 0.2, 0.4, 0.25)
  ladder(s, hull.rear + 0.03, 0.15, 0.7, 0.252, 0.246, '#c4c9d1', 0.045)
  return s
}
