import {Shape, shade, type Vec} from '../kit.ts'
import {graffiti, openPlatform} from './coaches.ts'
import {eyes, lamps, moodOf, mouth, moustache} from './faces.ts'
import {type End, flatEnd, Hull, type Nose, type Profile} from './hull.ts'
import {textWidth, write} from './letters.ts'
import {decorate, door, glassFor, has, type Part, skinOf, windows} from './livery.ts'
import {carriesPantograph, gangway} from './multiple.ts'
import {against, axle, beam, bell, bogie, cooler, DARK, flat, frame, FRAME, GLASS, lantern, pantograph, place, vent} from './parts.ts'
import {
  LV,
  LV_PIETRO,
  NISKI_OPLY,
  NISKI_SKOSNY,
  NISKI_SZPIC,
  PAROWKA,
  PIETRO,
  PIETRO_OPLY,
  PIETRO_PLASKI,
  PLASKI,
  POCHYLY,
  POMOST,
  TRAMWAJ_KANCIASTY,
  TRAMWAJ_NISKI,
  TRAMWAJ_STARY
} from './profiles.ts'

/** `inset` to miejsce na latarnię i oczy, które wystają przed czoło */
function hullOf(s: Shape, p: Part, profile: Profile, nose: Nose, inset: number): Hull {
  const gap = has(p, 'harmonia') ? 0.055 : 0.032
  return new Hull(
    s,
    profile,
    LV,
    -p.h + (p.cabRear ? inset : gap),
    p.h - (p.cabFront ? inset : gap),
    p.cabRear ? nose : flatEnd(profile.length),
    p.cabFront ? nose : flatEnd(profile.length)
  )
}

function joints(s: Shape, p: Part, y0: number, y1: number): void {
  const big = has(p, 'harmonia')
  const gap = big ? 0.057 : 0.034
  const o = {d: 0.38, y0, y1, big}
  if (!p.cabFront) gangway(s, p.h - gap, p.h, 1, o)
  if (!p.cabRear) gangway(s, -p.h + gap, -p.h, -1, o)
}

const cabs = (p: Part): End[] => [...(p.cabFront ? [1 as const] : []), ...(p.cabRear ? [-1 as const] : [])]

/** Numer linii na dachu nad szybą, pochylony ku kamerze. Najkrótsza droga, żeby poznać tramwaj. */
export function lineNumber(s: Shape, p: Part, at: Vec, end: End, h = 0.1): void {
  const text = p.look.sign ?? ''
  if (!/^[0-9A-Z][-0-9A-Z]{0,2}$/.test(text)) return
  const old = p.look.body === 'tramwaj-stary' || p.look.body === 'tramwaj-linowy'
  const w = textWidth(text) * h + h * 0.6
  const tall = h * 1.45
  const f = frame(at, [end, 0.75, 0])
  const back = old ? '#f7f1de' : '#1a1c20'
  const rim: Vec[] = [place(f, -w / 2, 0), place(f, w / 2, 0), place(f, w / 2, tall), place(f, -w / 2, tall)]
  // Tył tablicy schodzi na dach, więc z żadnej strony nie widać pustki
  const foot = (v: Vec): Vec => [v[0] - end * 0.05, at[1] - 0.02, v[2]]
  s.quad(rim[0]!, rim[1]!, rim[2]!, rim[3]!, back)
  s.quad(rim[3]!, rim[2]!, foot(rim[2]!), foot(rim[3]!), DARK)
  s.tri(rim[1]!, foot(rim[2]!), rim[2]!, DARK).tri(rim[0]!, rim[3]!, foot(rim[3]!), DARK)
  write(s, frame(place(f, 0, tall / 2), f.n), text, h, old ? '#b3261e' : '#ffc23a', {lift: 0.004, bold: 1.3, glow: 1})
}

/** Drążek z krążkiem, którym starsze tramwaje sięgały do drutu */
function trolley(s: Shape, x: number, y: number): void {
  s.cylinder(x, y - 0.01, 0, 0.05, 0.04, FRAME, {sides: 6})
  beam(s, [x, y + 0.03, 0], [x - 0.42, 0.885, 0], 0.018, '#4a3a2c')
  s.box(x - 0.42, 0.875, 0, 0.035, 0.022, 0.02, '#c9a23a')
}

/** Drewniak z pomostami (5N, Sanok) i obły powojenny (13N, T3, Düwag) */
export function oldTram(p: Part): Shape {
  const s = new Shape()
  const {c, look} = p
  const round = look.nose === 'oply'
  const open = has(p, 'balkon') && !round
  const nose = round ? PAROWKA : POMOST
  const hull = open
    ? new Hull(s, TRAMWAJ_STARY, LV, -p.h + 0.19, p.h - 0.19, flatEnd(7), flatEnd(7))
    : hullOf(s, p, TRAMWAJ_STARY, nose, p.v.id === 'tramwaj-pralka' ? 0.055 : has(p, 'latarnia') || !round ? 0.036 : 0.004)
  hull.skin(skinOf(p, hull, {mask: false}))
  decorate(p, hull)
  const {belt, top} = LV
  const l = hull.front - hull.rear
  const leaf = look.pattern === 'dol' ? shade(c.body, 0.86) : c.accent
  const doors = open
    ? []
    : round
      ? p.n > 1
        ? [(hull.rear + hull.front) / 2]
        : [hull.rear + 0.12, (hull.rear + hull.front) / 2, hull.front - 0.1]
      : [hull.rear + 0.09, hull.front - 0.09]
  const wide = round ? 0.15 : 0.13
  for (const x of doors) door(hull, x, wide, leaf, {s0: 0.6, s1: top + 0.1})
  windows(hull, hull.rear + 0.02, hull.front - 0.02, doors, wide, {pane: round ? 0.15 : 0.12, gap: 0.03, color: glassFor(look.pattern)})
  if (!round && l > 0.4) hull.rect(hull.rear, hull.front, top + 0.15, top + 0.55, shade(c.accent, 0.95), {lift: 0.004})

  const y = hull.roof
  for (const end of cabs(p)) {
    const front = end > 0
    if (open) {
      const x = end * (p.h - 0.19)
      openPlatform(s, x, end * p.h, end, c, {z: 0.2, floor: 0.17, roof: 0.53, panel: c.accent, dash: 0.2})
      s.box(end * (p.h - 0.1), 0.53, 0, 0.2, 0.055, 0.42, c.roof, {taperZ: 0.7, taper: 0.96})
      s.box(x + end * 0.004, 0.17, 0, 0.008, 0.33, 0.13, shade(c.body, 0.8))
      if (front) lantern(s, [p.h - 0.045, 0.3, 0], 1, 0.044)
      if (front) lineNumber(s, p, [p.h - 0.06, 0.585, 0], 1, 0.085)
      continue
    }
    const washing = p.v.id === 'tramwaj-pralka'
    if (washing) washer(hull, end)
    else if (round) {
      hull.noseRect(end, 0, 1.85, belt + 0.1, top + 0.1, GLASS, {lift: 0.006})
      hull.noseRect(end, 2.1, 2.85, belt + 0.1, top - 0.05, GLASS, {lift: 0.006})
    } else {
      hull.noseRect(end, 0, 0.4, belt + 0.08, top, GLASS, {lift: 0.006})
      hull.noseRect(end, 0.5, 0.95, belt + 0.08, top, GLASS, {lift: 0.006})
      hull.noseRect(end, 1.12, 1.88, belt + 0.08, top, GLASS, {lift: 0.006})
    }
    if (front || p.n > 1) {
      if (has(p, 'latarnia') || !round) lantern(s, [hull.noseAt(end, 0, 1.5)[0] - end * 0.01, 0.225, 0], end, 0.045)
      else if (!washing) lamps(hull, end, {z: 0.115, s: 1.45, r: 0.036, rim: '#d9dde2'})
    } else lamps(hull, end, {z: 0.12, s: 1.35, r: 0.022, glow: '#ff5140'})
    const roofX = end * p.h - end * (round ? 0.17 : 0.06)
    if (front) lineNumber(s, p, [roofX, round ? y - 0.03 : y - 0.025, 0], end, 0.095)
    // Listwa zderzaka
    hull.noseRect(end, 0, 2, 0.1, 0.7, shade(c.accent, 0.6), {lift: 0.008})
  }

  if (look.length <= 1.1 && p.n === 1) {
    for (const x of [0.2, -0.2]) axle(s, x, {r: 0.068})
    s.box(0, 0.06, 0, 0.5, 0.06, 0.4, FRAME)
  } else for (const x of [p.h - 0.33, 0.33 - p.h]) bogie(s, x, {r: 0.06, base: 0.18})

  if (!round) {
    // Świetlik: podwyższony środek dachu z rzędem okienek
    s.box(0, y - 0.015, 0, l * 0.82, 0.05, 0.19, shade(c.body, 0.92), {top: shade(c.roof, 1.12), taperZ: 0.9})
  } else for (const x of [-0.12, 0.2]) vent(s, x * p.h * 1.6, y - 0.004, 0, shade(c.roof, 1.35))
  const high = round ? y : y + 0.035
  if (carriesPantograph(p)) pantograph(s, p.n > 1 ? 0 : -0.05, high, p.n > 1 ? 'polowka' : 'romb')
  else if (p.i === 0 && !has(p, 'pantograf')) trolley(s, 0.12, high)
  if (has(p, 'dzwonek') && p.cabFront) bell(s, hull.front - 0.12, high - 0.004, round ? 0.1 : 0.13)
  if (has(p, 'graffiti')) graffiti(hull, 0.1, 1, 1)
  joints(s, p, 0.14, 0.53)
  return s
}

/** Pralka Frania ma z przodu okrągłe drzwiczki, a za nimi pianę */
function washer(hull: Hull, end: End): void {
  const s = hull.shape
  const p = hull.noseAt(end, 0, 2.15)
  const f = frame([p[0] - end * 0.01, p[1], 0], [end, 0.35, 0])
  const ring = (r: number, n: number, color: string, lift: number, glow = 0): void =>
    flat(
      s,
      f,
      Array.from({length: n}, (_, i): [number, number] => [Math.cos((i / n) * Math.PI * 2) * r, Math.sin((i / n) * Math.PI * 2) * r]),
      color,
      lift,
      glow
    )
  ring(0.135, 12, '#aeb6bd', 0.03)
  ring(0.108, 12, '#2f7fa0', 0.034, 1)
  ring(0.045, 7, '#e9f8ff', 0.038, 1)
}

/** 105Na i rodzina: pudełko po butach na kołach */
export function boxTram(p: Part): Shape {
  const s = new Shape()
  const {c, look} = p
  const nose = look.nose === 'plaski' ? PLASKI : look.nose === 'skosny' ? POCHYLY : NISKI_OPLY
  const hull = hullOf(s, p, TRAMWAJ_KANCIASTY, nose, 0.02)
  hull.skin(skinOf(p, hull, {mask: false}))
  decorate(p, hull)
  const {belt, top} = LV
  const aquarium = p.v.id === 'warszawa-105n'
  const l = hull.front - hull.rear
  const doors = p.n > 1 ? [hull.rear + l * 0.24, hull.rear + l * 0.76] : [hull.rear + l * 0.14, hull.rear + l * 0.5, hull.rear + l * 0.87]
  const leaf = look.pattern === 'okna' ? shade(c.body, 0.82) : look.pattern === 'dol' ? shade(c.body, 0.9) : shade(c.body, 0.78)
  for (const x of doors) door(hull, x, 0.17, leaf, {s0: 0.5, s1: top + 0.1})
  windows(hull, hull.rear + 0.02, hull.front - 0.02, doors, 0.17, {
    pane: 0.16,
    gap: 0.022,
    s0: aquarium ? belt - 0.12 : belt + 0.08,
    color: glassFor(look.pattern)
  })
  const q = hull.rings(1)
  for (const end of cabs(p)) {
    const edge = q > 2 ? 1.9 : 0.96
    hull.noseRect(end, 0, edge, belt + (aquarium ? -0.1 : 0.06), top - 0.02, GLASS, {lift: 0.006})
    hull.noseRect(end, 0, 0.75, top + 0.1, LV.eave - 0.05, DARK, {lift: 0.005})
    hull.noseRect(end, 0, 1, 0.1, 0.9, shade(c.front, 0.55), {lift: 0.006})
    if (end > 0 || p.n > 1) lamps(hull, end, {z: 0.14, s: 1.42, r: 0.034, rim: '#d9dde2'})
    else lamps(hull, end, {z: 0.15, s: 1.4, r: 0.024, glow: '#ff5140'})
    if (end > 0) lineNumber(s, p, [p.h - (look.nose === 'plaski' ? 0.075 : 0.16), hull.roof - 0.012, 0], 1, 0.095)
  }
  for (const x of [p.h - 0.32, 0.32 - p.h]) bogie(s, x, {r: 0.06, base: 0.18})
  s.box(0, 0.045, 0, 0.3, 0.05, 0.36, FRAME)
  const y = hull.roof
  if (carriesPantograph(p)) {
    pantograph(s, p.n > 1 ? 0 : 0.08, y, 'romb')
    s.box(-0.32, y - 0.01, 0, 0.26, 0.04, 0.22, shade(c.roof, 1.15), {top: shade(c.roof, 1.4), taper: 0.92})
  } else for (const x of [-0.25, 0.15]) s.box(x, y - 0.01, 0, 0.2, 0.035, 0.18, shade(c.roof, 1.15), {top: shade(c.roof, 1.4), taper: 0.9})
  if (has(p, 'graffiti')) {
    graffiti(hull, -0.02, 1, 0)
    graffiti(hull, 0.06, -1, 3)
  }
  joints(s, p, 0.1, 0.52)
  return s
}

/** Niskopodłogowy wąż: szyby prawie do ziemi, wszystko ciężkie na dachu */
export function lowTram(p: Part): Shape {
  const s = new Shape()
  const {c, look} = p
  const nose = look.nose === 'szpic' ? NISKI_SZPIC : look.nose === 'oply' ? NISKI_OPLY : NISKI_SKOSNY
  const hull = hullOf(s, p, TRAMWAJ_NISKI, nose, has(p, 'wasy') || !p.v.model ? 0.04 : 0)
  hull.skin(skinOf(p, hull, {mask: look.pattern !== 'dol'}))
  decorate(p, hull)
  const {belt, top} = LV
  // W długich wagonach co drugi człon wisi między sąsiadami i nie ma kół
  const hanging = p.n >= 5 && p.i % 2 === 1
  if (look.pattern !== 'okna') hull.rect(hull.rear, hull.front, belt + 0.02, top, '#20262e', {lift: 0.0045})
  const mid = (hull.front + hull.rear) / 2
  const doors = p.n === 1 ? [mid - 0.24, mid + 0.24] : p.n >= 5 && !hanging && !p.cabFront && !p.cabRear ? [] : [mid]
  windows(hull, hull.rear, hull.front, doors, 0.22, {
    pane: 0.24,
    gap: 0.018,
    s0: belt - (hanging ? 0.15 : 0) + 0.1,
    s1: top - 0.1,
    color: glassFor('okna'),
    lift: 0.007
  })
  const leaf = look.pattern === 'okna' ? c.accent : c.front === c.body ? c.accent : c.front
  for (const x of doors) {
    hull.rect(x - 0.11, x + 0.11, 0.3, top + 0.15, leaf, {lift: 0.0055})
    hull.rect(x - 0.092, x - 0.01, 1.1, top, glassFor('okna'), {lift: 0.008, glow: 1})
    hull.rect(x + 0.01, x + 0.092, 1.1, top, glassFor('okna'), {lift: 0.008, glow: 1})
  }
  for (const end of cabs(p)) {
    hull.noseRect(end, 0, 1.95, belt - 0.1, top + 0.25, '#14181e', {lift: 0.005})
    hull.noseRect(end, 0, 1.75, belt + 0.05, top - 0.05, GLASS, {lift: 0.008})
    hull.noseRect(end, 2.1, 2.9, belt + 0.1, top - 0.05, GLASS, {lift: 0.006})
    if (has(p, 'wasy') || !p.v.model) {
      const mood = moodOf(p.v.id)
      eyes(hull, end, mood, {z: 0.115, s: 1.5, r: 0.048, lid: shade(c.front, 0.8)})
      if (has(p, 'wasy')) moustache(s, hull.noseAt(end, 0, 1.05), end, 0.17, against(c.front, '#4a2c1c', '#f3ead6'))
      else mouth(hull, end, mood, {s: 0.8, z: 0.13, tall: 0.9})
    } else {
      hull.nose(
        end,
        [
          [0.75, 1.2],
          [1.9, 1.3],
          [2.2, 1.72],
          [0.95, 1.45]
        ],
        '#fff6d0',
        {lift: 0.006, glow: 1}
      )
    }
    if (end > 0) lineNumber(s, p, [end * p.h - end * (nose.length * 0.62 + 0.03), hull.roof - 0.03, 0], end, 0.095)
  }
  if (!hanging) bogie(s, p.cabFront ? -0.08 : p.cabRear ? 0.08 : 0, {r: 0.055, base: 0.22})
  if (p.n === 1 || (!hanging && p.h > 0.62)) bogie(s, p.cabFront ? -p.h + 0.3 : p.h - 0.3, {r: 0.055, base: 0.18})
  const y = hull.roof
  const light = shade(c.roof, 1.25)
  if (carriesPantograph(p)) {
    pantograph(s, 0, y, 'polowka')
    s.box(0.27, y - 0.015, 0, 0.2, 0.045, 0.27, shade(light, 0.85), {top: light, taper: 0.93})
  } else if (has(p, 'klimatyzator') && (p.cabFront || p.cabRear || p.n < 4))
    cooler(s, p.cabFront ? -0.14 : 0.14, y, '#dfe2e5', {w: 0.28, d: 0.24, h: 0.045})
  else s.box(0, y - 0.015, 0, p.h * 0.95, 0.045, 0.28, shade(light, 0.85), {top: light, taper: 0.94})
  if (has(p, 'reklama')) {
    // Reklama na całą szybę: słońce i coś do jedzenia
    hull.rect(hull.rear + 0.02, hull.front - 0.02, 0.5, 1.9, '#ffd23a', {lift: 0.0052, only: 1})
    hull.rect(hull.rear + 0.02, hull.front - 0.02, 0.5, 1.9, '#ff7aa8', {lift: 0.0052, only: -1})
  }
  joints(s, p, 0.07, 0.535)
  return s
}

/** Piętrus: Balonik, Ding Ding i Bar Mleczny */
export function deckTram(p: Part): Shape {
  const s = new Shape()
  const {c, look} = p
  const round = look.nose === 'oply'
  const narrow = PIETRO.map(([z, y]) => [z * 0.92, y] as const)
  const hull = new Hull(
    s,
    narrow,
    LV_PIETRO,
    -p.h + 0.02,
    p.h - 0.033,
    round ? PIETRO_OPLY : PIETRO_PLASKI,
    round ? PIETRO_OPLY : PIETRO_PLASKI
  )
  hull.skin(skinOf(p, hull, {mask: false}))
  decorate(p, hull)
  const doors = round ? [0] : [hull.rear + 0.1, hull.front - 0.1]
  for (const x of doors) door2(hull, x, c.accent === c.body ? c.front : c.accent)
  windows(hull, hull.rear + 0.01, hull.front - 0.01, doors, 0.15, {pane: 0.13, gap: 0.026, s0: 2.1, s1: 2.95, color: GLASS})
  windows(hull, hull.rear + 0.01, hull.front - 0.01, [], 0, {pane: 0.13, gap: 0.026, s0: 4.08, s1: 4.92, color: GLASS})
  const q = round ? 1.85 : 0.94
  for (const end of [1, -1] as const) {
    hull.noseRect(end, 0, q, 2.08, 2.95, GLASS, {lift: 0.006})
    hull.noseRect(end, 0, q, 4.08, 4.9, GLASS, {lift: 0.006})
    if (end > 0) lantern(s, [hull.noseAt(end, 0, 1.4)[0] - 0.01, 0.16, 0], 1, 0.042)
    else lamps(hull, end, {z: 0.13, s: 1.4, r: 0.022, glow: '#ff5140'})
    hull.noseRect(end, 0, 0.8, 3.25, 3.75, '#1a1c20', {lift: 0.006})
    hull.noseRect(end, 0, 0.65, 3.4, 3.6, '#ffc23a', {lift: 0.009, glow: 1})
  }
  if (p.h > 0.55) for (const x of [p.h - 0.34, 0.34 - p.h]) bogie(s, x, {base: 0.18})
  else for (const x of [0.17, -0.17]) axle(s, x, {r: 0.066})
  const y = hull.roof
  if (has(p, 'pantograf')) pantograph(s, 0, y, 'romb', {top: y + 0.1})
  else {
    s.cylinder(0.1, y - 0.01, 0, 0.05, 0.03, FRAME, {sides: 6})
    beam(s, [0.1, y + 0.02, 0], [-0.28, y + 0.06, 0], 0.018, '#4a3a2c')
  }
  if (has(p, 'dzwonek')) bell(s, hull.front - 0.03, y - 0.012, 0.08)
  if (has(p, 'reklama')) {
    for (const side of [1, -1] as const) {
      hull.rect(-0.3, 0.3, 3.15, 3.9, side > 0 ? '#ffd23a' : '#ff7aa8', {lift: 0.005, only: side})
      hull.rect(-0.24, -0.1, 3.3, 3.75, '#d8322a', {lift: 0.008, only: side})
      hull.rect(-0.05, 0.24, 3.42, 3.6, '#7a3b12', {lift: 0.008, only: side})
    }
  }
  return s
}

function door2(hull: Hull, x: number, color: string): void {
  hull.rect(x - 0.075, x + 0.075, 0.5, 3.2, color, {lift: 0.005})
  hull.rect(x - 0.055, x - 0.008, 1.8, 3, GLASS, {lift: 0.008, glow: 1})
  hull.rect(x + 0.008, x + 0.055, 1.8, 3, GLASS, {lift: 0.008, glow: 1})
}
