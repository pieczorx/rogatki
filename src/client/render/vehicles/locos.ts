import {shade, type Vec} from '../kit.ts'
import {Bryla} from './bryla.ts'
import {cabWindow, eyes, lamps, moodOf, moustache, mouth, strip, tailLamps, windscreen} from './faces.ts'
import {type End, flatEnd, Hull} from './hull.ts'
import {write} from './letters.ts'
import {wkladana} from './napis.ts'
import {KROJE, odbieraki} from './kroje.ts'
import {decorate, has, louvre, numberOf, paintLook, type Part, ribs, sideWindow, skinOf, tone, trims} from './livery.ts'
import {gangway} from './multiple.ts'
import {
  against,
  antenna,
  beam,
  belly,
  bell,
  bogie,
  both,
  buffers,
  circle,
  cooler,
  DARK,
  exhaust,
  FRAME,
  frame,
  GLASS,
  GLASS_LIGHT,
  grab,
  guard,
  headlight,
  horns,
  IRON,
  ladder,
  mirror,
  pane,
  passenger,
  pedestal,
  plate,
  railing,
  RED,
  resistor,
  rim,
  roofBox,
  roofCable,
  RUBBER,
  sides,
  slat,
  STEEL,
  wire
} from './parts.ts'
import {KLUSKA, LOKOMOTYWA, LV, PLASKI, POCHYLY, SZPIC} from './profiles.ts'

/** Środek budki Pchełki; stąd bierze go też widok z kabiny */
export const PCHELKA = {cab: -0.055}

/** Trzy osie w wózku mają ciężkie towarowe */
const SIX_AXLES = new Set(['et21', 'et22', 'st43', 'st44', 'st40', 'sp45', 'e6act', 'sm48', 'euro9000', 'halny'])

/** Belka zderzakowa z hakiem, lemieszem i schodkami dla ustawiacza */
function beamEnd(s: Bryla, p: Part, end: End, color: string, o: {buffer: number; y: number; d?: number}): void {
  const x = end * (p.h - o.buffer)
  s.bevel(x - end * 0.02, o.y - 0.045, 0, 0.05, 0.084, o.d ?? 0.45, color, {r: 0.01, bottom: true})
  buffers(s, end * p.h, end, {y: o.y, z: 0.15, reach: o.buffer + 0.006})
  guard(s, x - end * 0.02, end, {color: '#3a3d45', d: 0.4, y1: o.y - 0.035})
}

/** Lokomotywa z pudłem na całą długość i kabiną z obu stron: siódemka, Byk, Gagarin, Gryf */
export function boxLoco(p: Part): Bryla {
  const s = new Bryla()
  paintLook(s)
  const {c, look, v} = p
  const electric = has(p, 'pantograf')
  const six = SIX_AXLES.has(v.id)
  const kroj = KROJE[v.id]
  const nose = kroj?.nose ?? (look.nose === 'plaski' ? PLASKI : look.nose === 'skosny' ? POCHYLY : look.nose === 'oply' ? KLUSKA : SZPIC)
  const szyby = kroj?.szyby ?? (nose === KLUSKA ? 'luk' : nose === SZPIC ? 'panorama' : 'dwie')
  const buffer = 0.058
  const hull = new Hull(
    s,
    LOKOMOTYWA,
    LV,
    -p.h + (p.cabRear ? buffer : 0.035),
    p.h - (p.cabFront ? buffer : 0.035),
    p.cabRear ? nose : flatEnd(7),
    p.cabFront ? nose : flatEnd(7)
  )
  hull.skin(skinOf(p, hull, {mask: kroj?.maska ?? (look.pattern !== 'dol' || v.operator === 'polregio')}))
  decorate(p, hull)
  const {belt, top, eave} = LV
  const {front, rear} = hull
  const low = look.pattern === 'dol' ? c.accent : c.body
  trims(hull, c.roof, shade(low, 0.6))
  if (!kroj && nose !== SZPIC && look.pattern !== 'fala')
    ribs(hull, v.id === 'ep09' || v.id === 'eu160' ? [1.2] : [1.12, 1.32], shade(low, 0.88))

  // Maszynownia: na zmianę żaluzje i okienka
  const a = rear + (p.cabRear ? 0.25 : 0.06)
  const b = front - (p.cabFront ? 0.25 : 0.06)
  if (kroj) kroj.burta(p, hull, a, b)
  else {
    const count = Math.max(3, Math.round((b - a) / 0.19))
    const wide = (b - a) / count
    for (let i = 0; i < count; i++) {
      const x = a + i * wide
      if (i % 2 === (count % 2 ? 0 : 1)) louvre(hull, x + 0.014, x + wide - 0.014, belt + 0.16, top - 0.02, shade(c.body, 0.8), 5)
      else sideWindow(hull, x + 0.04, x + wide - 0.04, {pane: 0.1, color: GLASS, s0: belt + 0.36, s1: top - 0.1, frame: STEEL, empty: true})
    }
  }
  // Tabliczka z numerem w odlewanej ramce
  const text = numberOf(p) || look.sign || v.name.slice(0, 9)
  s.drobne(() =>
    both(side => {
      const f = hull.onSide((a + b) / 2, kroj?.numer ?? 1.62, side)
      write(s, f, text, 0.036, tone(p), {lift: 0.009, bold: 1.3})
    })
  )

  for (const end of [1, -1] as const) {
    if (!(end > 0 ? p.cabFront : p.cabRear)) {
      gangway(s, end * (p.h - 0.037), end * p.h, end, {folds: 1})
      continue
    }
    const x = end > 0 ? front : rear
    // Okno i drzwi kabiny z poręczami i drabinką
    sideWindow(hull, Math.min(x - end * 0.02, x - end * 0.105), Math.max(x - end * 0.02, x - end * 0.105), {
      pane: 0.1,
      color: GLASS,
      s0: belt + 0.12,
      s1: top,
      frame: RUBBER,
      // Skosy i fale malowania zachodzą aż na kabinę
      ...(kroj && {lift: 0.0045}),
      empty: true
    })
    const doorAt = x - end * 0.178
    hull.rect(doorAt - 0.044, doorAt + 0.044, 0.45, top + 0.2, shade(c.body, 0.86), {lift: 0.004})
    s.drobne(() => {
      both(side => {
        const f = hull.onSide(doorAt, belt + 0.5, side)
        pane(s, f, 0, 0, 0.05, 0.07, GLASS_LIGHT, 0.006, 0.6)
        rim(s, f, 0, 0, 0.05, 0.07, 0.007, 0.008, RUBBER)
        pane(s, hull.onSide(doorAt, belt - 0.25, side), 0.02, 0, 0.022, 0.007, STEEL, 0.008)
      })
    })
    for (const e of [-1, 1]) grab(s, doorAt + e * 0.055, 0.2, 0.43, 0.25)
    ladder(s, doorAt, 0.04, 0.15, 0.236, 0.244, IRON, 0.07)

    const driver = end > 0
    if (szyby === 'dwie') {
      const o = {s0: belt + 0.14, s1: nose === PLASKI ? top + 0.12 : top + 0.02, w: 0.155, z: 0.105, ...kroj?.okno}
      for (const z of [-o.z, o.z])
        cabWindow(hull, end, z, o.s0, o.s1, o.w, {frame: RUBBER, driver: driver === z > 0, wiper: z > 0 ? -1 : 1})
      const board = hull.onNose(end, 0, eave - (nose === PLASKI ? 0.2 : 0.35))
      if (!kroj) s.drobne(() => slat(s, board, 0, 0, 0.36, 0.008, 0.012, shade(c.front, 0.7)))
    } else if (szyby === 'luk') {
      s.as({gloss: 0.92}, () => {
        hull.noseRect(end, 0.06, 0.95, belt + 0.1, top, GLASS, {lift: 0.006, glow: 0.11})
        hull.noseRect(end, 1.08, 1.9, belt + 0.1, top, GLASS, {lift: 0.006, glow: 0.11})
      })
      if (driver) passenger(s, hull.onNose(end, 0.1, belt + 0.4), 0, 0, 1.15, v.price & 31, 2)
      s.drobne(() => {
        for (const q of [0, 1.01, 1.96])
          hull.noseRect(end, Math.max(0, q - 0.05), q + 0.05, belt + 0.02, top + 0.08, c.accent, {lift: 0.011})
        for (const k of [belt + 0.02, top]) hull.noseRect(end, 0, 1.96, k, k + 0.08, c.accent, {lift: 0.011})
      })
    } else windscreen(hull, end, 1.95, kroj?.okno?.s0 ?? belt + 0.02, kroj?.okno?.s1 ?? top + 0.05, {mask: '#14171c', driver, inset: 0.13})

    const plain = v.operator !== 'polregio' && !has(p, 'wasy')
    if (kroj) kroj.czolo(p, hull, end, text)
    else if (plain) {
      if (nose === SZPIC) {
        s.as({gloss: 0.8}, () =>
          hull.nose(
            end,
            [
              [0.55, 1.3],
              [2, 1.3],
              [2.25, 1.84],
              [0.8, 1.62]
            ],
            '#14171c',
            {lift: 0.005}
          )
        )
        strip(hull, end, [
          [0.72, 1.42],
          [1.8, 1.44],
          [2.02, 1.74],
          [0.9, 1.58]
        ])
        strip(
          hull,
          end,
          [
            [0.66, 1.3],
            [1.7, 1.3],
            [1.72, 1.38],
            [0.7, 1.38]
          ],
          true
        )
      } else lamps(hull, end, {z: 0.158, s: 1.4, r: 0.032, dz: -0.068})
      const at = hull.noseAt(end, 0, eave + (nose === SZPIC ? 0.4 : 0.35))
      headlight(s, [at[0] - end * 0.006, at[1], 0], [end, 0.16, 0], nose === SZPIC ? 0.022 : 0.034, end, {hood: nose === PLASKI})
    } else {
      eyes(hull, end, moodOf(v.id), {z: 0.142, s: 1.55, r: 0.047, lid: shade(c.front, 0.84)})
      tailLamps(hull, end, 0.066, 1.5, 0.017)
      if (has(p, 'wasy')) moustache(s, hull.noseAt(end, 0, 1.18), end, 0.2, against(c.front, '#4a2c1c', '#f3ead6'))
      else if (!v.model) mouth(hull, end, moodOf(v.id), {s: 1, z: 0.12, tall: 0.6})
      const at = hull.noseAt(end, 0, eave + 0.35)
      headlight(s, [at[0] - end * 0.006, at[1], 0], [end, 0.16, 0], 0.03, end)
    }
    if (!kroj)
      s.drobne(() => write(s, hull.onNose(end, 0, 1.45), text.slice(-3), 0.04, against(c.front, DARK, '#f7f2e2'), {lift: 0.007, bold: 1.3}))
    beamEnd(s, p, end, kroj?.belka ?? (v.operator === 'intercity' ? '#2a2d34' : RED), {buffer, y: 0.14})
    mirror(s, x - end * 0.012, 0.43, 0.247, end, shade(c.body, 0.6))
    horns(s, x - end * 0.12, hull.roof - 0.012, end, 0.09)
    wkladana(s, frame([x - end * 0.15, hull.roof + 0.032, 0], [end, 0.75, 0]), 0.3, 0.052)
  }
  const out = p.h - (kroj?.wozek ?? (six ? 0.43 : 0.39))
  for (const x of [out, -out]) bogie(s, x, {r: 0.074, base: six ? 0.35 : 0.25, axles: six ? 3 : 2, color: '#565b65', n: six ? 8 : 10})
  belly(s, -out + (six ? 0.26 : 0.21), out - (six ? 0.26 : 0.21), 0.13, v.price & 63)

  const y = hull.roof
  const light = shade(c.roof, 1.25)
  if (kroj) kroj.dach(p, s, y)
  else if (electric) {
    const lead = p.cabFront ? 1 : -1
    const kind = look.nose === 'plaski' || look.nose === 'oply' || v.id === 'et22' ? 'romb' : 'polowka'
    odbieraki(p, s, y, kind)
    if (kind === 'romb') {
      resistor(s, -0.09, y, 0.2, 0.22)
      roofBox(s, 0.1, y, 0.13, 0.045, 0.16, light)
    } else roofBox(s, 0, y, p.h * 0.56, 0.05, 0.26, light)
    roofCable(s, -0.3, 0.3, y, 0.135)
    if (has(p, 'klimatyzator') && !has(p, 'wasy')) cooler(s, lead * 0.02, y + 0.04, '#dfe2e5', {w: 0.16, fans: 1, h: 0.018, d: 0.18})
  } else {
    cooler(s, -0.3, y, light, {w: 0.42, d: 0.3, h: 0.048})
    roofBox(s, 0.2, y, 0.34, 0.042, 0.26, light)
    exhaust(s, 0.13, y + 0.034, 0, 0.055, 0.03)
    exhaust(s, 0.27, y + 0.034, 0, 0.055, 0.03)
    antenna(s, 0.44, y)
  }
  return s
}

/** Maska silnika: ścięta pokrywa, żebra drzwiczek i uchwyty */
function bonnet(s: Bryla, x0: number, x1: number, y: number, h: number, d: number, color: string, lid: string): void {
  const l = Math.abs(x1 - x0)
  const mid = (x0 + x1) / 2
  s.box(mid, y, 0, l, h * 0.8, d, color)
  const t = y + h * 0.8
  const z = d / 2
  const zt = z * 0.68
  const top = y + h
  for (const side of [1, -1]) {
    const q: Vec[] = [
      [x0, t, side * z],
      [x1, t, side * z],
      [x1, top, side * zt],
      [x0, top, side * zt]
    ]
    if (side > 0) s.quad(q[0]!, q[1]!, q[2]!, q[3]!, shade(color, 1.1))
    else s.quad(q[1]!, q[0]!, q[3]!, q[2]!, shade(color, 1.1))
  }
  s.quad([x0, top, zt], [x1, top, zt], [x1, top, -zt], [x0, top, -zt], lid)
  s.quad([x1, t, z], [x1, t, -z], [x1, top, -zt], [x1, top, zt], color)
  s.quad([x0, t, -z], [x0, t, z], [x0, top, zt], [x0, top, -zt], color)
  s.drobne(() => {
    const n = Math.max(1, Math.round(l / 0.13))
    both(side => {
      const f = frame([mid, y + h * 0.4, side * z], [0, 0, side])
      for (let i = 1; i < n; i++) slat(s, f, -l / 2 + (l * i) / n, 0, 0.007, h * 0.7, 0.005, shade(color, 0.82))
      for (let i = 0; i < n; i++) pane(s, f, -l / 2 + (l * (i + 0.8)) / n, 0.02, 0.018, 0.006, '#e4e8ec', 0.006)
    })
    for (let i = 1; i < n; i++) s.box(x0 + ((x1 - x0) * i) / n, top, 0, 0.007, 0.005, zt * 1.9, shade(lid, 0.8))
  })
}

/** Manewrówka: długa maska z silnikiem z przodu, kabina jak wieża, krótka maska z tyłu */
export function hoodLoco(p: Part): Bryla {
  if (p.v.id === 'traktor') return tractor(p)
  if (p.v.id === 'sm03') return pchelka(p)
  if (p.look.nose === 'skosny') return boxLoco(p)
  const s = new Bryla()
  paintLook(s)
  const {c, look, v} = p
  const long = look.length > 1.45
  const hydrogen = v.traction === 'wodor'
  const deck = 0.19
  const l = p.h - 0.058
  const striped = look.pattern === 'dwa-pasy' || look.pattern === 'pas'
  s.bevel(0, 0.115, 0, 2 * l, deck - 0.115, 0.48, shade(c.body, 0.66), {r: 0.012, top: '#77705f', bottom: true})
  sides(s, -l + 0.02, l - 0.02, 0.132, 0.168, 0.2412, c.accent)
  const cab = long ? -0.44 : -0.22
  const cabLong = long ? 0.3 : 0.32
  const cabFront = cab + cabLong / 2
  const cabRear = cab - cabLong / 2
  const front = l - 0.08
  const rear = -l + 0.08
  const high = long ? 0.335 : 0.285
  const wide = long ? 0.35 : 0.33
  bonnet(s, cabFront, front, deck, high, wide, c.body, shade(c.body, 1.18))
  bonnet(s, rear, cabRear, deck, high * (long ? 0.8 : 0.92), wide, c.body, shade(c.body, 1.18))

  const roofY = 0.605
  s.ruch('budka', 0, 0, 0, () => {
    // Kabina jak wieża: okna w ramkach dookoła, daszek z okapem
    s.bevel(cab, deck, 0, cabLong, roofY - deck, 0.46, c.body, {r: 0.018})
    sides(
      s,
      cabRear + 0.02,
      cabFront - 0.02,
      deck + 0.01,
      deck + 0.12,
      0.2312,
      look.pattern === 'gladki' ? shade(c.body, 0.92) : shade(c.body, 0.84)
    )
    const glass = (f: ReturnType<typeof frame>, w: number, h: number, seat?: number): void => {
      s.as({gloss: 0.92}, () => pane(s, f, 0, 0, w, h, GLASS, 0.0015, 1))
      s.drobne(() => {
        rim(s, f, 0, 0, w, h, 0.01, 0.009, RUBBER)
        if (seat !== undefined) passenger(s, f, 0, -h / 2, 1.5, seat, 2)
      })
    }
    both(side => {
      for (const [i, k] of [-0.25, 0.25].entries())
        glass(frame([cab + k * cabLong, 0.492, side * 0.23], [0, 0, side]), cabLong * 0.4, 0.13, i === 1 && side > 0 ? 4 : undefined)
    })
    for (const end of [1, -1] as const) {
      const sill = deck + high * (end < 0 && long ? 0.8 : end < 0 ? 0.92 : 1) + 0.016
      for (const z of [0.12, -0.12])
        glass(frame([cab + (end * cabLong) / 2, (sill + 0.575) / 2, z], [end, 0, 0]), 0.15, 0.575 - sill, end > 0 && z > 0 ? 4 : undefined)
    }
    s.as({gloss: 0.12, season: 'odsniezany'}, () => {
      s.box(cab, roofY, 0, cabLong + 0.07, 0.014, 0.5, shade(c.roof, 0.85), {bottom: true})
      s.box(cab, roofY + 0.014, 0, cabLong + 0.05, 0.03, 0.48, c.roof, {taper: 0.94, taperZ: 0.72, top: shade(c.roof, 1.1)})
    })
    horns(s, cab + 0.05, roofY + 0.042, 1, 0.05)
    antenna(s, cab - 0.08, roofY + 0.044, -0.06)
  })

  wkladana(s, frame([cabFront - 0.02, roofY + 0.074, 0], [1, 0.75, 0]), 0.3, 0.052)
  wkladana(s, frame([cabRear + 0.02, roofY + 0.074, 0], [-1, 0.75, 0]), 0.3, 0.052)

  const z = wide / 2 + 0.0035
  const y1 = deck + high * 0.8
  if (striped) {
    for (const [x0, x1, t] of [
      [cabFront, front, y1],
      [rear, cabRear, deck + high * (long ? 0.64 : 0.73)]
    ] as const) {
      sides(s, x0, x1, t - 0.07, t - 0.03, z, c.accent)
      if (look.pattern === 'dwa-pasy') sides(s, x0, x1, deck + 0.03, deck + 0.066, z, c.accent)
    }
  } else if (look.pattern === 'skos') {
    for (const [x0, x1, lean, t] of [
      [front - 0.26, front - 0.01, 0.12, y1],
      [rear + 0.01, rear + 0.13, 0.05, deck + high * 0.73]
    ] as const) {
      s.quad([x0, deck, z], [x1, deck, z], [x1, t, z], [x0 + lean, t, z], c.accent)
      s.quad([x1, deck, -z], [x0, deck, -z], [x0 + lean, t, -z], [x1, t, -z], c.accent)
    }
  }
  // Kratki chłodnicy na masce
  const grille = '#24272d'
  both(side => {
    const n = long ? 3 : 2
    for (let i = 0; i < n; i++) {
      const f = frame([front - 0.075 - i * 0.12, deck + high * 0.42, side * z], [0, 0, side])
      pane(s, f, 0, 0, 0.09, high * 0.36, grille, 0.0015)
      for (const k of [-0.3, -0.1, 0.1, 0.3]) slat(s, f, 0, k * high * 0.36, 0.088, 0.007, 0.007, shade(c.body, 0.9))
    }
  })
  for (const end of [1, -1] as const) {
    const x = end > 0 ? front : rear
    const tall = high * (end < 0 ? (long ? 0.64 : 0.73) : 0.8)
    plate(s, x + end * 0.004, end, -wide / 2, wide / 2, deck, deck + tall, c.front === c.body ? shade(c.body, 0.95) : c.front)
    const f = frame([x + end * 0.004, deck + tall * 0.4, 0], [end, 0, 0])
    pane(s, f, 0, 0, 0.18, tall * 0.6, grille, 0.002)
    for (const k of [-0.36, -0.18, 0, 0.18, 0.36]) slat(s, f, 0, k * tall * 0.6, 0.18, 0.008, 0.008, shade(c.body, 0.85))
    for (const side of [1, -1]) {
      headlight(s, [x + end * 0.004, deck + tall * 0.84, side * (wide / 2 - 0.045)], [end, 0.05, 0], 0.03, end)
      headlight(s, [x + end * 0.004, deck + tall * 0.84, side * (wide / 2 - 0.1)], [end, 0.05, 0], 0.016, end, {red: true, rim: DARK, n: 6})
    }
    s.ruch('budka', 0, 0, 0, () => s.box(cab + end * (cabLong / 2 + 0.03), roofY - 0.02, 0, 0.012, 0.05, 0.06, DARK))
    headlight(s, [cab + end * (cabLong / 2 + 0.034), roofY + 0.012, 0], [end, 0.05, 0], 0.03, end, {hood: true})
    // Belka w pasy ostrzegawcze
    const beamX = end * l
    s.box(beamX - end * 0.012, 0.09, 0, 0.034, 0.112, 0.48, DARK, {bottom: true})
    for (let i = 0; i < 5; i++) {
      const a = -0.236 + i * 0.1
      const q: Vec[] = [
        [beamX + end * 0.0065, 0.093, a],
        [beamX + end * 0.0065, 0.093, a + 0.045],
        [beamX + end * 0.0065, 0.199, a + 0.074],
        [beamX + end * 0.0065, 0.199, a + 0.029]
      ]
      if (end > 0) s.quad(q[3]!, q[2]!, q[1]!, q[0]!, '#f2c41c')
      else s.quad(q[0]!, q[1]!, q[2]!, q[3]!, '#f2c41c')
    }
    buffers(s, end * p.h, end, {y: 0.146, z: 0.15, reach: 0.062})
    guard(s, beamX - end * 0.02, end, {color: '#33363e', d: 0.4, y1: 0.088})
    const rail = '#f2c41c'
    both(side => {
      const near = end > 0 ? cabFront + 0.04 : cabRear - 0.02
      const far = end * (l - 0.03)
      if (Math.abs(far - near) > 0.12) {
        railing(
          s,
          Math.abs(far - near) > 0.4
            ? [
                [near, deck, side * 0.228],
                [(near + far) / 2, deck, side * 0.228],
                [far, deck, side * 0.228],
                [far, deck, side * 0.1]
              ]
            : [
                [near, deck, side * 0.228],
                [far, deck, side * 0.228],
                [far, deck, side * 0.1]
              ],
          0.14,
          rail
        )
      }
    })
    ladder(s, end * (l - 0.075), 0.03, 0.17, 0.245, 0.245, IRON, 0.08)
  }
  const text = numberOf(p)
  if (text)
    s.drobne(() =>
      both(side =>
        write(s, frame([cab, deck + 0.066, side * 0.2315], [0, 0, side]), text, 0.032, against(c.body, DARK, '#f7f2e2'), {bold: 1.2})
      )
    )
  const lid = deck + high
  if (hydrogen) {
    // Zbiorniki wodoru zamiast komina
    s.look({gloss: 0.75})
    for (const side of [0.075, -0.075]) {
      s.barrel(0.24, lid + 0.034, side, 0.05, 0.42, '#dfe9ee', {sides: 9, cap: c.accent})
      for (const x of [0.12, 0.36]) s.box(x, lid - 0.01, side, 0.02, 0.09, 0.104, c.accent)
    }
    paintLook(s)
    both(side => write(s, frame([0.2, deck + 0.13, side * (z + 0.002)], [0, 0, side]), 'H2', 0.12, '#ffffff', {bold: 1.5}))
  } else {
    exhaust(s, cabFront + 0.14, lid, 0, 0.09, 0.034)
    cooler(s, front - 0.17, lid - 0.004, shade(c.body, 1.2), {w: 0.24, d: 0.2, h: 0.022, fans: long ? 2 : 1})
    if (long) roofBox(s, cabFront + 0.32, lid, 0.18, 0.03, 0.17, shade(c.body, 1.2))
  }
  const six = SIX_AXLES.has(v.id)
  const out = l - (six ? 0.32 : 0.24)
  for (const x of [out, -out]) bogie(s, x, {r: 0.07, base: six ? 0.33 : 0.23, axles: six ? 3 : 2, color: '#565b65', n: six ? 8 : 10})
  belly(s, -out + (six ? 0.25 : 0.2), out - (six ? 0.25 : 0.2), 0.115, v.price & 31)
  if (v.id === 'plug-sniezny') plough(s, p, l)
  return s
}

/** Pchełka: dwie osie, dwie niskie maski i budka wyższa niż cała reszta */
function pchelka(p: Part): Bryla {
  const s = new Bryla()
  paintLook(s)
  const {c} = p
  const l = p.h - 0.058
  const deck = 0.2
  const [cabRear, cabFront] = [PCHELKA.cab - 0.145, PCHELKA.cab + 0.145]
  const front = l - 0.045
  const rear = -l + 0.045
  const glass = (f: ReturnType<typeof frame>, w: number, h: number, seat?: number): void => {
    s.as({gloss: 0.92}, () => pane(s, f, 0, 0, w, h, GLASS, 0.0015, 1))
    s.drobne(() => {
      rim(s, f, 0, 0, w, h, 0.01, 0.009, RUBBER)
      if (seat !== undefined) passenger(s, f, 0, -h / 2, 1.5, seat, 2)
    })
  }
  s.bevel(0, 0.13, 0, 2 * l, deck - 0.13, 0.47, shade(c.body, 0.6), {r: 0.01, top: '#77705f', bottom: true})
  sides(s, -l + 0.05, l - 0.05, 0.176, 0.192, 0.2362, RED)
  bonnet(s, cabFront, front, deck, 0.24, 0.35, c.body, shade(c.body, 1.18))
  bonnet(s, rear, cabRear, deck, 0.2, 0.35, c.body, shade(c.body, 1.18))
  // Żaluzje na bokach masek
  both(side => {
    for (const [x, w, y] of [
      [(cabFront + front) / 2 + 0.02, 0.09, 0.29],
      [(rear + cabRear) / 2, 0.07, 0.275]
    ] as const) {
      const f = frame([x, y, side * 0.1765], [0, 0, side])
      pane(s, f, 0, 0, w, 0.1, shade(c.body, 0.4), 0.0015)
      for (const k of [-0.036, -0.012, 0.012, 0.036]) slat(s, f, 0, k, w, 0.009, 0.007, shade(c.body, 0.9))
    }
  })

  const roofY = 0.585
  s.ruch('budka', 0, 0, 0, () => {
    s.bevel(PCHELKA.cab, deck - 0.03, 0, cabFront - cabRear, 0.24, 0.462, c.body, {r: 0.014})
    s.box(PCHELKA.cab, deck + 0.2, 0, cabFront - cabRear - 0.01, roofY - deck - 0.2, 0.452, c.body, {taper: 0.95, taperZ: 0.92})
    both(side => {
      // Wielka szyba, drzwi z małym okienkiem i napis kredą
      const n: Vec = [0, 0.1, side]
      glass(frame([PCHELKA.cab + 0.05, 0.488, side * 0.2205], n), 0.13, 0.125, side > 0 ? 4 : undefined)
      glass(frame([PCHELKA.cab - 0.085, 0.488, side * 0.2205], n), 0.06, 0.125)
      s.drobne(() => {
        const f = frame([PCHELKA.cab - 0.085, 0.31, side * 0.232], [0, 0, side])
        rim(s, f, 0, 0, 0.08, 0.17, 0.005, 0.004, shade(c.body, 0.75))
        const g = frame([PCHELKA.cab + 0.05, 0.32, side * 0.232], [0, 0, side])
        write(s, {...g, o: [g.o[0], 0.35, g.o[2]]}, 'PKP', 0.034, '#f7f2e2', {lift: 0.003, bold: 1.2})
        write(s, {...g, o: [g.o[0], 0.296, g.o[2]]}, 'SM03', 0.034, '#f7f2e2', {lift: 0.003, bold: 1.2})
      })
    })
    for (const end of [1, -1] as const) {
      const x = end > 0 ? cabFront : cabRear
      for (const z of [0.105, -0.105])
        glass(frame([x - end * 0.01, 0.51, z], [end, 0.08, 0]), 0.145, 0.105, end > 0 && z > 0 ? 4 : undefined)
    }
    s.as({gloss: 0.12, season: 'odsniezany'}, () => {
      s.box(PCHELKA.cab, roofY, 0, 0.33, 0.013, 0.47, shade(c.roof, 0.85), {bottom: true})
      s.box(PCHELKA.cab, roofY + 0.013, 0, 0.31, 0.026, 0.45, c.roof, {taper: 0.92, taperZ: 0.7, top: shade(c.roof, 1.15)})
    })
    horns(s, PCHELKA.cab + 0.02, roofY + 0.036, 1, 0.05)
  })
  wkladana(s, frame([cabFront - 0.02, roofY + 0.068, 0], [1, 0.75, 0]), 0.28, 0.05)
  wkladana(s, frame([cabRear + 0.02, roofY + 0.068, 0], [-1, 0.75, 0]), 0.28, 0.05)
  // Rura wydechowa wspina się po czole budki
  // Po stronie pomocnika, bo maszyniście stałaby przed nosem
  s.box(cabFront + 0.018, deck, -0.2, 0.034, 0.4, 0.034, '#2c2f36')
  exhaust(s, cabFront + 0.018, roofY + 0.01, -0.2, 0.07, 0.022, '#2c2f36')

  for (const end of [1, -1] as const) {
    const [x, tall] = end > 0 ? [front, 0.192] : [rear, 0.16]
    const f = frame([x + end * 0.003, deck + tall * 0.52, 0], [end, 0, 0])
    pane(s, f, 0, 0, 0.17, tall * 0.8, '#24272d', 0.002)
    for (const k of [-0.36, -0.18, 0, 0.18, 0.36]) slat(s, f, 0, k * tall * 0.8, 0.17, 0.007, 0.009, shade(c.body, 1.05))
    s.drobne(() => rim(s, f, 0, 0, 0.17, tall * 0.8, 0.01, 0.01, shade(c.body, 1.2)))
    for (const side of [1, -1]) {
      headlight(s, [x + end * 0.002, deck + tall * 0.8, side * 0.128], [end, 0.05, 0], 0.029, end)
      headlight(s, [x + end * 0.002, deck + tall * 0.34, side * 0.128], [end, 0.05, 0], 0.014, end, {red: true, rim: DARK, n: 6})
    }
    s.ruch('budka', 0, 0, 0, () =>
      headlight(s, [(end > 0 ? cabFront : cabRear) + end * 0.004, roofY - 0.004, 0], [end, 0.05, 0], 0.024, end)
    )
    // Pomarańczowa płyta na całą szerokość: Pchełka jest mała, więc musi być widoczna
    s.bevel(end * (l - 0.014), 0.06, 0, 0.034, 0.168, 0.48, c.accent, {r: 0.01, bottom: true, top: shade(c.accent, 1.15)})
    buffers(s, end * p.h, end, {y: 0.15, z: 0.15, reach: 0.062})
    both(side => {
      beam(s, [end * (l - 0.03), deck, side * 0.215], [end * (l - 0.03), 0.4, side * 0.215], 0.012, '#f4f1e8')
      beam(s, [end * (l - 0.03), 0.4, side * 0.215], [(end > 0 ? cabFront : cabRear) + end * 0.01, 0.4, side * 0.215], 0.012, '#f4f1e8')
    })
  }
  for (const x of [0.205, -0.205]) pedestal(s, x, {r: 0.09, top: 0.16, face: '#7d838d', fork: '#4a4e57', n: 11})
  ladder(s, PCHELKA.cab - 0.085, 0.045, 0.17, 0.236, 0.24, IRON, 0.08)
  belly(s, -0.1, 0.1, 0.13, 5, {z: 0.17})
  return s
}

/** Dwustronny lemiesz odśnieżny z wirnikiem i kogutem */
function plough(s: Bryla, p: Part, l: number): void {
  const x = p.h - 0.004
  const back = l - 0.03
  const red = '#d0342a'
  const at = (k: number, y: number, side: number): Vec => [x - k * (x - back) * 0.94, y, side * k * 0.255]
  both(side => {
    // Ostrze zwija się do przodu u góry, żeby śnieg leciał na boki
    const rows = [
      [0.012, 0],
      [0.09, 0.03],
      [0.2, 0.026],
      [0.27, 0]
    ] as const
    for (let i = 0; i < 3; i++) {
      const [y0, d0] = rows[i]!
      const [y1, d1] = rows[i + 1]!
      const a: Vec = [at(0, y0, side)[0] - d0, y0, 0]
      const b: Vec = [at(1, y0, side)[0] - d0, y0, side * 0.255]
      const c: Vec = [at(1, y1, side)[0] - d1, y1, side * 0.255]
      const d: Vec = [at(0, y1, side)[0] - d1, y1, 0]
      const color = i === 0 ? '#f2c41c' : i % 2 ? red : shade(red, 1.12)
      if (side > 0) s.quad(b, a, d, c, color).quad(a, b, c, d, shade(red, 0.6))
      else s.quad(a, b, c, d, color).quad(b, a, d, c, shade(red, 0.6))
    }
    beam(s, [back - 0.02, 0.15, side * 0.12], [x - 0.05, 0.12, side * 0.06], 0.03, STEEL, 4)
  })
  s.drobne(() => {
    for (const k of [-1, 1])
      wire(
        s,
        [
          [x - 0.012, 0.27, k * 0.012],
          [x - 0.1, 0.27, k * 0.18]
        ],
        0.014,
        '#ffffff'
      )
  })
  // Kogut na dachu
  s.cylinder(-0.22, 0.645, 0.14, 0.024, 0.012, DARK, {sides: 7})
  s.ruch('lampka', 0, 0, 0, () => s.as({neon: 0.9}, () => s.cylinder(-0.22, 0.657, 0.14, 0.02, 0.034, '#ff8a1c', {sides: 7, r2: 0.016})))
}

/** Traktor, który zgubił pole: wielkie koła z tyłu, małe z przodu, rura do nieba */
function tractor(p: Part): Bryla {
  const s = new Bryla()
  paintLook(s)
  const {c} = p
  const l = p.h - 0.062
  s.bevel(0, 0.118, 0, 2 * l, 0.05, 0.3, FRAME, {r: 0.01, top: '#5a5e67', bottom: true})
  for (const end of [1, -1] as const) {
    s.bevel(end * (l - 0.012), 0.1, 0, 0.032, 0.092, 0.44, '#f2c41c', {r: 0.008, bottom: true})
    buffers(s, end * p.h, end, {y: 0.146, z: 0.15, reach: 0.064})
  }
  // Maska z grillem i okrągłymi ślepiami
  s.bevel(0.21, 0.2, 0, 0.44, 0.2, 0.2, c.body, {r: 0.032, top: shade(c.body, 1.15)})
  const f = frame([0.43, 0.29, 0], [1, 0, 0])
  pane(s, f, 0, 0, 0.13, 0.13, '#ece6d6', 0.002)
  for (const k of [-0.045, -0.015, 0.015, 0.045]) slat(s, f, k, 0, 0.01, 0.12, 0.007, '#2c2f35')
  for (const side of [1, -1]) headlight(s, [0.41, 0.345, side * 0.128], [1, 0.05, 0], 0.036, 1, {rim: c.body})
  for (const side of [1, -1]) headlight(s, [-0.39, 0.3, side * 0.13], [-1, 0, 0], 0.02, -1, {red: true})
  both(side => {
    const g = frame([0.18, 0.29, side * 0.1], [0, 0, side])
    for (const a of [-0.1, 0, 0.1]) {
      pane(s, g, a, 0, 0.07, 0.09, shade(c.body, 0.45), 0.0015)
      for (const k of [-0.025, 0, 0.025]) slat(s, g, a, k, 0.068, 0.008, 0.006, shade(c.body, 0.8))
    }
  })
  exhaust(s, 0.12, 0.39, 0.055, 0.24, 0.017, '#2c2f35')
  s.barrel(0.12, 0.47, 0.055, 0.026, 0.1, '#8b919b', {sides: 7})
  // Kabina: słupki, szyby i traktorzysta za kierownicą
  s.bevel(-0.24, 0.17, 0, 0.3, 0.17, 0.3, c.body, {r: 0.014})
  const post = '#2f2f31'
  for (const x of [-0.375, -0.105]) for (const z of [0.138, -0.138]) beam(s, [x, 0.33, z], [x, 0.6, z], 0.024, post, 4)
  s.ruch('pasazer', 0, 0, 2, () => {
    s.box(-0.27, 0.34, 0, 0.1, 0.1, 0.13, '#3f6a4a', {taper: 0.8})
    s.ico(-0.26, 0.48, 0, 0.05, '#8a5230')
    s.cylinder(-0.255, 0.51, 0, 0.052, 0.022, '#2f4f78', {sides: 7, r2: 0.04})
    s.box(-0.2, 0.51, 0, 0.05, 0.008, 0.06, '#2f4f78', {bottom: true})
  })
  beam(s, [-0.12, 0.34, 0], [-0.17, 0.42, 0], 0.014, DARK)
  s.drobne(() => s.barrel(-0.175, 0.425, 0, 0.036, 0.008, DARK, {sides: 8}))
  s.as({season: 'odsniezany', gloss: 0.4}, () =>
    s.bevel(-0.24, 0.592, 0, 0.36, 0.04, 0.36, shade(c.body, 0.95), {r: 0.016, top: shade(c.body, 1.12), bottom: true})
  )
  wkladana(s, frame([-0.1, 0.664, 0], [1, 0.75, 0]), 0.24, 0.046)
  // Tylne koła po pas, z bieżnikiem i żółtą felgą
  for (const [x, r, z, n] of [
    [-0.24, 0.15, 0.228, 12],
    [0.31, 0.078, 0.2, 9]
  ] as const) {
    s.ruch('kolo', x, r, 0, () =>
      both(side => {
        const g = frame([x, r, side * (z - 0.05)], [0, 0, side])
        for (let i = 0; i < n; i++) {
          const [a, b] = [(i / n) * Math.PI * 2, ((i + 1) / n) * Math.PI * 2]
          const q = i % 2 ? r : r * 0.93
          const at = (t: number, k: number, d: number): Vec => [
            g.o[0] + g.r[0] * Math.cos(t) * k,
            g.o[1] + Math.sin(t) * k,
            g.o[2] + side * d
          ]
          s.quad(at(a, q, 0), at(b, q, 0), at(b, q, 0.05), at(a, q, 0.05), i % 2 ? '#26262b' : '#18181c')
          s.quad(at(a, q, 0.05), at(b, q, 0.05), at(b, r * 0.58, 0.052), at(a, r * 0.58, 0.052), '#222226')
        }
        s.as({gloss: 0.5}, () => {
          for (let i = 0; i < 6; i++) {
            const pts = circle(r * 0.6, 6).slice(i, i + 1)[0]!
            const nxt = circle(r * 0.6, 6)[(i + 1) % 6]!
            s.tri(
              [g.o[0] + g.r[0] * pts[0], g.o[1] + pts[1], g.o[2] + side * 0.052],
              [g.o[0] + g.r[0] * nxt[0], g.o[1] + nxt[1], g.o[2] + side * 0.052],
              [g.o[0], g.o[1], g.o[2] + side * 0.04],
              i % 2 ? '#f2c41c' : '#d9a914'
            )
          }
        })
      })
    )
  }
  both(side => {
    // Błotnik łamany nad tylnym kołem
    const arc: Vec[] = [-0.2, 0.25, 0.5, 0.75, 1.2].map((t): Vec => [
      -0.24 + Math.cos(t * Math.PI) * 0.175,
      0.15 + Math.sin(t * Math.PI) * 0.175,
      0
    ])
    for (let i = 1; i < arc.length - 1; i++) {
      const [a, b] = [arc[i - 1]!, arc[i]!]
      const z0 = side * 0.15
      const z1 = side * 0.24
      const q: Vec[] = [
        [a[0], a[1], z1],
        [a[0], a[1], z0],
        [b[0], b[1], z0],
        [b[0], b[1], z1]
      ]
      if (side > 0) s.quad(q[0]!, q[1]!, q[2]!, q[3]!, shade(c.body, 1.1))
      else s.quad(q[1]!, q[0]!, q[3]!, q[2]!, shade(c.body, 1.1))
    }
  })
  bell(s, 0.36, 0.4, -0.05, 0.6)
  return s
}
