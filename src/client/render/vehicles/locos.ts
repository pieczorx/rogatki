import {Shape, shade, type Vec} from '../kit.ts'
import {eyes, lamps, moodOf, mouth, moustache} from './faces.ts'
import {type End, flatEnd, Hull} from './hull.ts'
import {write} from './letters.ts'
import {decorate, has, type Part, skinOf} from './livery.ts'
import {carriesPantograph, gangway} from './multiple.ts'
import {
  against,
  axle,
  beam,
  bogie,
  buffers,
  cooler,
  DARK,
  exhaust,
  frame,
  FRAME,
  GLASS,
  lantern,
  pantograph,
  railing,
  RED,
  STEEL
} from './parts.ts'
import {KLUSKA, LOKOMOTYWA, LV, PLASKI, POCHYLY, SZPIC} from './profiles.ts'

/** Trzy osie w wózku mają ciężkie towarowe */
const SIX_AXLES = new Set(['et22', 'st44', 'st40', 'e6act', 'sm48', 'halny'])

/** Złożony odbierak leży na dachu */
function foldedPantograph(s: Shape, x: number, y: number): void {
  s.box(x, y - 0.01, 0, 0.14, 0.03, 0.22, FRAME)
  for (const z of [0.08, -0.08]) beam(s, [x - 0.15, y + 0.035, z], [x + 0.15, y + 0.035, z], 0.016, '#b3372d')
  s.box(x + 0.13, y + 0.03, 0, 0.04, 0.02, 0.28, '#2f3138')
}

/** Lokomotywa z pudłem na całą długość i kabiną z obu stron: siódemka, Byk, Gagarin, Gryf */
export function boxLoco(p: Part): Shape {
  const s = new Shape()
  const {c, look, v} = p
  const electric = has(p, 'pantograf')
  const six = SIX_AXLES.has(v.id)
  const nose = look.nose === 'plaski' ? PLASKI : look.nose === 'skosny' ? POCHYLY : look.nose === 'oply' ? KLUSKA : SZPIC
  const buffer = 0.055
  const hull = new Hull(
    s,
    LOKOMOTYWA,
    LV,
    -p.h + (p.cabRear ? buffer : 0.035),
    p.h - (p.cabFront ? buffer : 0.035),
    p.cabRear ? nose : flatEnd(7),
    p.cabFront ? nose : flatEnd(7)
  )
  hull.skin(
    skinOf(p, hull, {mask: look.pattern !== 'dol' || v.operator === 'polregio', ...(nose === SZPIC ? {windscreen: '#14181e'} : {})})
  )
  decorate(p, hull)
  const {belt, top, eave} = LV
  const {front, rear} = hull
  // Żaluzje maszynowni: jasne listwy na ciemnym tle
  const vents = shade(look.pattern === 'dol' ? c.body : c.body, 0.72)
  const a = rear + (p.cabRear ? 0.24 : 0.06)
  const b = front - (p.cabFront ? 0.24 : 0.06)
  const count = Math.max(3, Math.round((b - a) / 0.2))
  const step = (b - a) / count
  for (let i = 0; i < count; i++) {
    const x = a + i * step
    if (i % 2 === (count % 2 ? 0 : 1)) {
      hull.rect(x + 0.015, x + step - 0.015, belt + 0.2, top - 0.05, vents, {lift: 0.005})
      if (look.pattern !== 'fala' && nose !== SZPIC && !six)
        for (const k of [0.44, 0.76]) hull.rect(x + 0.015, x + step - 0.015, belt + k - 0.1, belt + k, shade(c.body, 1.12), {lift: 0.008})
    } else hull.rect(x + 0.03, x + step - 0.03, belt + 0.3, top - 0.15, GLASS, {lift: 0.006, glow: 1})
  }
  for (const end of [1, -1] as const) {
    if (!(end > 0 ? p.cabFront : p.cabRear)) {
      gangway(s, end * (p.h - 0.037), end * p.h, end)
      continue
    }
    const x = end > 0 ? front : rear
    hull.rect(x - end * 0.02, x - end * 0.11, belt + 0.1, top, GLASS, {lift: 0.006, glow: 1})
    hull.rect(x - end * 0.13, x - end * 0.22, 0.4, top + 0.1, shade(c.body, 0.84), {lift: 0.005})
    if (nose === PLASKI || nose === POCHYLY) {
      hull.noseRect(end, 0.05, 0.94, belt + 0.12, top + 0.08, GLASS, {lift: 0.006})
    } else if (nose === KLUSKA) {
      hull.noseRect(end, 0.06, 0.95, belt + 0.1, top, GLASS, {lift: 0.006})
      hull.noseRect(end, 1.08, 1.9, belt + 0.1, top, GLASS, {lift: 0.006})
    } else {
      hull.noseRect(end, 0, 1.8, belt + 0.2, top - 0.08, GLASS, {lift: 0.004})
    }
    const plain = v.operator !== 'polregio' && !has(p, 'wasy')
    if (plain) {
      lamps(hull, end, {z: 0.155, s: 1.35, r: 0.034, red: true})
      if (nose !== SZPIC) {
        const at = hull.noseAt(end, 0, eave + 0.2)
        lantern(s, [at[0] - end * 0.02, at[1], 0], end, 0.032)
      }
    } else {
      eyes(hull, end, moodOf(v.id), {z: 0.13, s: 1.86, r: 0.062, lid: shade(c.front, 0.84)})
      if (has(p, 'wasy')) moustache(s, hull.noseAt(end, 0, 1.3), end, 0.2, against(c.front, '#4a2c1c', '#f3ead6'))
      else mouth(hull, end, moodOf(v.id), {s: 1.22, z: 0.14, tall: 0.8})
    }
    s.box(end * (p.h - buffer), 0.095, 0, 0.04, 0.075, 0.44, v.operator === 'intercity' ? DARK : RED)
    buffers(s, end * p.h, end, {y: 0.135, z: 0.15, reach: 0.06, sides: six ? 5 : 6})
  }
  const out = p.h - (six ? 0.44 : 0.4)
  for (const x of [out, -out]) bogie(s, x, {r: 0.072, base: six ? 0.34 : 0.24, axles: six ? 3 : 2, color: '#4a4f58'})
  s.box(0, 0.06, 0, Math.max(0.16, 2 * out - (six ? 0.5 : 0.4)), 0.08, 0.4, FRAME)

  const y = hull.roof
  const light = shade(c.roof, 1.3)
  if (electric) {
    const lead = p.cabFront ? 1 : -1
    if (carriesPantograph(p))
      pantograph(s, -lead * (p.h - 0.42), y, look.nose === 'plaski' || look.nose === 'oply' || v.id === 'et22' ? 'romb' : 'polowka', {
        turn: lead
      })
    if (v.id !== 'ep07p' && !has(p, 'wasy')) foldedPantograph(s, lead * (p.h - 0.42), y)
    s.box(0, y - 0.015, 0, p.h * 0.62, 0.05, 0.24, shade(light, 0.85), {top: light, taper: 0.93})
    if (has(p, 'klimatyzator') && !has(p, 'wasy')) cooler(s, lead * 0.02, y + 0.035, '#dfe2e5', {w: 0.18, fans: 1, h: 0.02, d: 0.2})
  } else {
    cooler(s, -0.28, y, light, {w: 0.42, d: 0.3, h: 0.045})
    s.box(0.18, y - 0.015, 0, 0.3, 0.045, 0.26, shade(light, 0.85), {top: light, taper: 0.93})
    exhaust(s, 0.12, y + 0.02, 0, 0.06, 0.035)
    exhaust(s, 0.24, y + 0.02, 0, 0.06, 0.035)
  }
  return s
}

/** Maska z ukośną pokrywą i kratą; `x0` to tył, `x1` to przód */
function bonnet(s: Shape, x0: number, x1: number, y: number, h: number, d: number, color: string, top: string): void {
  s.box((x0 + x1) / 2, y, 0, Math.abs(x1 - x0), h * 0.82, d, color, {top})
  s.box((x0 + x1) / 2, y + h * 0.82, 0, Math.abs(x1 - x0), h * 0.18, d, color, {top, taperZ: 0.72, taper: 0.97})
}

/** Boczny panel: prostokąt na pionowej ścianie po obu stronach */
function panel(s: Shape, x0: number, x1: number, y0: number, y1: number, z: number, color: string, glow = 0): void {
  s.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], color, glow)
  s.quad([x1, y0, -z], [x0, y0, -z], [x0, y1, -z], [x1, y1, -z], color, glow)
}

/** Prostokąt na ścianie prostopadłej do toru */
function plate(s: Shape, x: number, end: End, z0: number, z1: number, y0: number, y1: number, color: string, glow = 0): void {
  const a: Vec[] = [
    [x, y0, z1],
    [x, y0, z0],
    [x, y1, z0],
    [x, y1, z1]
  ]
  if (end > 0) s.quad(a[0]!, a[1]!, a[2]!, a[3]!, color, glow)
  else s.quad(a[1]!, a[0]!, a[3]!, a[2]!, color, glow)
}

/** Manewrówka: długa maska z silnikiem z przodu, kabina jak wieża, krótka maska z tyłu */
export function hoodLoco(p: Part): Shape {
  if (p.v.id === 'traktor') return tractor(p)
  if (p.look.nose === 'skosny') return boxLoco(p)
  const s = new Shape()
  const {c, look, v} = p
  const long = look.length > 1.45
  const hydrogen = v.traction === 'wodor'
  const deck = 0.185
  const l = p.h - 0.055
  const striped = look.pattern === 'dwa-pasy' || look.pattern === 'pas'
  s.box(0, 0.12, 0, 2 * l, deck - 0.12, 0.47, shade(c.body, 0.7), {top: '#6f6a5c'})
  panel(s, -l, l, 0.135, 0.17, 0.239, c.accent)
  const cab = long ? -0.44 : -0.22
  const cabLong = long ? 0.3 : 0.32
  const cabFront = cab + cabLong / 2
  const cabRear = cab - cabLong / 2
  const front = l - 0.07
  const rear = -l + 0.07
  const high = long ? 0.335 : 0.28
  const wide = long ? 0.35 : 0.33
  bonnet(s, cabFront, front, deck, high, wide, c.body, shade(c.body, 1.12))
  bonnet(s, rear, cabRear, deck, high * (long ? 0.8 : 0.92), wide, c.body, shade(c.body, 1.12))
  // Kabina z oknami dookoła i dachem na zakładkę
  const roofY = 0.6
  s.box(cab, deck, 0, cabLong, roofY - deck, 0.46, c.body)
  panel(s, cabRear, cabFront, deck, deck + 0.13, 0.233, look.pattern === 'gladki' ? c.body : shade(c.body, 0.86))
  panel(s, cabRear + 0.03, cab - 0.012, 0.42, 0.565, 0.234, GLASS, 1)
  panel(s, cab + 0.012, cabFront - 0.03, 0.42, 0.565, 0.234, GLASS, 1)
  for (const end of [1, -1] as const) {
    const x = cab + end * (cabLong / 2 + 0.003)
    const sill = deck + high * (end < 0 && long ? 0.8 : 1) + 0.02
    plate(s, x, end, 0.03, 0.2, sill, 0.575, GLASS, 1)
    plate(s, x, end, -0.2, -0.03, sill, 0.575, GLASS, 1)
  }
  s.box(cab, roofY, 0, cabLong + 0.05, 0.035, 0.49, shade(c.roof, 0.9), {top: c.roof, taper: 0.93, taperZ: 0.8})

  const z = wide / 2 + 0.004
  const y1 = deck + high * 0.82
  if (striped) {
    for (const [x0, x1, top] of [
      [cabFront, front, y1],
      [rear, cabRear, deck + high * 0.72]
    ] as const) {
      panel(s, x0, x1, top - 0.075, top - 0.03, z, c.accent)
      if (look.pattern === 'dwa-pasy') panel(s, x0, x1, deck + 0.05, deck + 0.09, z, c.accent)
    }
    // Pas przechodzi przez pokrywę, bo z góry widać głównie ją
    for (const x of [front - 0.03, cabFront + 0.06])
      s.box(x, deck + high * 0.82, 0, 0.05, high * 0.18 + 0.004, wide + 0.006, c.accent, {taperZ: 0.72, taper: 1})
  } else if (look.pattern === 'skos') {
    for (const [x0, x1, lean] of [
      [front - 0.26, front - 0.02, 0.12],
      [rear + 0.02, rear + 0.14, 0.06]
    ] as const) {
      s.quad([x0, deck, z], [x1, deck, z], [x1, y1, z], [x0 + lean, y1, z], c.accent)
      s.quad([x1, deck, -z], [x0, deck, -z], [x0 + lean, y1, -z], [x1, y1, -z], c.accent)
    }
    s.box(front - 0.09, deck + high * 0.82, 0, 0.16, high * 0.18 + 0.004, wide + 0.004, c.accent, {taperZ: 0.72, taper: 1})
  }
  // Kratki chłodnicy
  const grilles = long ? 4 : 3
  for (let i = 0; i < grilles; i++) {
    const x = cabFront + 0.06 + i * 0.13
    panel(s, x, x + 0.095, deck + 0.105, y1 - 0.09, z + 0.002, shade(c.body, 0.6))
  }
  // Czoło maski: krata, reflektory, pasy ostrzegawcze
  for (const end of [1, -1] as const) {
    const x = end > 0 ? front : rear
    const tall = high * (end < 0 ? (long ? 0.66 : 0.75) : 0.82)
    plate(s, x + end * 0.004, end, -wide / 2, wide / 2, deck, deck + tall, c.front === c.body ? shade(c.body, 0.95) : c.front)
    plate(s, x + end * 0.007, end, -0.08, 0.08, deck + 0.03, deck + tall * 0.62, '#2c2f35')
    for (const side of [1, -1]) lantern(s, [x, deck + tall * 0.78, side * (wide / 2 - 0.045)], end, 0.03, DARK, 0.25)
    lantern(s, [cab + end * (cabLong / 2 + 0.01), 0.605, 0], end, 0.03, DARK, 0.25)
    const beamX = end * (l + 0.004)
    s.box(end * (l - 0.012), 0.085, 0, 0.03, 0.11, 0.47, DARK)
    for (let i = 0; i < 5; i++) {
      const a = -0.23 + i * 0.1
      const q: Vec[] = [
        [beamX, 0.088, a],
        [beamX, 0.088, a + 0.045],
        [beamX, 0.192, a + 0.075],
        [beamX, 0.192, a + 0.03]
      ]
      if (end > 0) s.quad(q[3]!, q[2]!, q[1]!, q[0]!, '#f6c915')
      else s.quad(q[0]!, q[1]!, q[2]!, q[3]!, '#f6c915')
    }
    buffers(s, end * p.h, end, {y: 0.14, z: 0.15, reach: 0.06})
    const rail = '#f0c02c'
    for (const side of [1, -1]) {
      const near = end > 0 ? cabFront + 0.04 : cabRear - 0.02
      const far = end * (l - 0.02)
      if (Math.abs(far - near) > 0.12) {
        railing(
          s,
          [
            [near, deck, side * 0.225],
            [far, deck, side * 0.225]
          ],
          0.13,
          rail
        )
      }
    }
  }
  const lid = deck + high
  if (hydrogen) {
    // Zbiorniki wodoru zamiast komina
    for (const side of [0.075, -0.075]) s.barrel(0.24, lid + 0.02, side, 0.05, 0.42, '#dfe9ee', {sides: 7, cap: c.accent})
    for (const side of [1, -1] as const)
      write(s, frame([0.2, deck + 0.13, side * (z + 0.002)], [0, 0, side]), 'H2', 0.12, '#ffffff', {bold: 1.5})
  } else {
    exhaust(s, cabFront + 0.14, lid, 0, 0.09, 0.034)
    cooler(s, front - 0.18, lid - 0.004, shade(c.body, 1.2), {w: 0.24, d: 0.2, h: 0.02, fans: long ? 2 : 1})
    if (long) s.box(cabFront + 0.32, lid - 0.01, 0, 0.18, 0.035, 0.16, shade(c.body, 0.9), {top: shade(c.body, 1.2)})
  }
  const six = SIX_AXLES.has(v.id)
  const out = l - (six ? 0.32 : 0.24)
  for (const x of [out, -out]) bogie(s, x, {r: 0.068, base: six ? 0.33 : 0.22, axles: six ? 3 : 2, color: '#4a4f58'})
  s.box(0, 0.05, 0, 0.26, 0.08, 0.36, FRAME)
  return s
}

/** Traktor, który zgubił pole: wielkie koła z tyłu, małe z przodu, rura do nieba */
function tractor(p: Part): Shape {
  const s = new Shape()
  const {c} = p
  const l = p.h - 0.06
  s.box(0, 0.12, 0, 2 * l, 0.05, 0.34, FRAME, {top: '#5a5e67'})
  for (const end of [1, -1] as const) {
    s.box(end * (l - 0.01), 0.1, 0, 0.03, 0.09, 0.44, '#f6c915')
    buffers(s, end * p.h, end, {y: 0.145, z: 0.15, reach: 0.06})
  }
  // Maska
  s.box(0.2, 0.2, 0, 0.44, 0.17, 0.2, c.body, {top: shade(c.body, 1.15)})
  s.box(0.2, 0.37, 0, 0.44, 0.035, 0.2, c.body, {top: shade(c.body, 1.2), taper: 0.94, taperZ: 0.7})
  plate(s, 0.424, 1, -0.075, 0.075, 0.215, 0.365, '#ece6d6')
  for (const k of [-0.045, -0.015, 0.015, 0.045]) plate(s, 0.427, 1, k - 0.006, k + 0.006, 0.225, 0.355, '#2c2f35')
  for (const side of [1, -1]) lantern(s, [0.4, 0.33, side * 0.13], 1, 0.036, c.body, 0.3)
  for (const x of [0.07, 0.17, 0.27]) panel(s, x, x + 0.07, 0.235, 0.33, 0.103, shade(c.body, 0.6))
  exhaust(s, 0.12, 0.4, 0.06, 0.26, 0.018, '#2c2f35')
  // Kabina
  s.box(-0.24, 0.17, 0, 0.3, 0.17, 0.3, c.body)
  const post = '#2f2f31'
  for (const x of [-0.38, -0.1]) for (const z of [0.14, -0.14]) beam(s, [x, 0.33, z], [x, 0.6, z], 0.026, post, 4)
  s.box(-0.24, 0.34, 0, 0.25, 0.2, 0.25, GLASS, {glow: 1})
  s.box(-0.24, 0.585, 0, 0.36, 0.04, 0.36, shade(c.body, 0.9), {top: shade(c.body, 1.1), taper: 0.9})
  // Koła: tylne po pas, z żółtą felgą i błotnikiem
  axle(s, -0.24, {r: 0.15, sides: 12, face: '#2c2c30', tread: '#202024', z: 0.225})
  axle(s, 0.3, {r: 0.075, sides: 9, face: '#2c2c30', z: 0.2})
  for (const side of [1, -1] as const) {
    for (const [x, r, z] of [
      [-0.24, 0.085, 0.227],
      [0.3, 0.042, 0.202]
    ] as const) {
      const y = x < 0 ? 0.15 : 0.075
      const f = frame([x, y, side * (z + 0.003)], [0, 0, side])
      const rim = Array.from({length: 8}, (_, i): Vec => {
        const a = (i / 8) * Math.PI * 2
        return [x + Math.cos(a) * r * side, y + Math.sin(a) * r, f.o[2]]
      })
      for (let i = 1; i < 7; i++) s.tri(rim[0]!, rim[i]!, rim[i + 1]!, '#f0c02c')
    }
    s.box(-0.24, 0.3, side * 0.185, 0.3, 0.025, 0.1, c.body, {top: shade(c.body, 1.15)})
  }
  s.box(-0.02, 0.17, 0, 0.12, 0.06, 0.24, STEEL)
  return s
}
