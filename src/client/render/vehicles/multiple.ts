import {Shape, shade} from '../kit.ts'
import {eyes, lamps, moodOf, mouth, moustache} from './faces.ts'
import {type End, flatEnd, Hull, type Nose, type Profile} from './hull.ts'
import {type Colors, decorate, door, glassFor, has, type Part, skinOf, windows} from './livery.ts'
import {against, bogie, cooler, DARK, exhaust, FRAME, GLASS, pantograph, vent} from './parts.ts'
import {DZIOB, JAJKO, KIBEL, LV, NOWY, OPLY, PLASKI, POCHYLY, SKOSNY, SZPIC, SZYBKI} from './profiles.ts'

/** Harmonijka między członami; sięga dokładnie do końca członu */
export function gangway(s: Shape, from: number, to: number, end: End, o: {d?: number; y0?: number; y1?: number; big?: boolean} = {}): void {
  const d = o.d ?? 0.38
  const y0 = o.y0 ?? 0.14
  const y1 = o.y1 ?? 0.55
  const l = Math.abs(to - from)
  s.box((from + to) / 2, y0, 0, l, y1 - y0, d, '#2f3138', {top: '#4a4e57'})
  if (o.big) {
    // Jeden grubszy fałd, żeby harmonia była harmonią także z góry
    s.box(to - end * l * 0.62, y0 - 0.012, 0, l * 0.32, y1 - y0 + 0.026, d + 0.035, '#454a54', {top: '#6a707c'})
  }
}

/** Czy ten człon ma odbierak: jeden na pociąg, a w długim dwa */
export const carriesPantograph = (p: Part): boolean => {
  if (!has(p, 'pantograf')) return false
  if (p.n === 1) return true
  if (p.n <= 4) return p.i === 1
  return p.i === 1 || p.i === p.n - 2
}

const NOSES = {plaski: PLASKI, skosny: SKOSNY, oply: OPLY, szpic: SZPIC}

/** `inset` to miejsce na oczy i lampy, które wystają przed czoło, a mają się zmieścić w długości członu */
function hullOf(s: Shape, p: Part, profile: Profile, nose: Nose, inset: number): Hull {
  const gap = 0.032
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

function ends(s: Shape, p: Part): void {
  if (!p.cabFront) gangway(s, p.h - 0.034, p.h, 1)
  if (!p.cabRear) gangway(s, -p.h + 0.034, -p.h, -1)
}

const cabs = (p: Part): End[] => [...(p.cabFront ? [1 as const] : []), ...(p.cabRear ? [-1 as const] : [])]

/** Wyświetlacz z kierunkiem nad szybą */
function board(hull: Hull, end: End, q: number, s0: number, s1: number): void {
  hull.noseRect(end, 0, q, s0, s1, DARK, {lift: 0.007})
  hull.noseRect(end, 0, q * 0.86, s0 + (s1 - s0) * 0.25, s0 + (s1 - s0) * 0.75, '#ffb52e', {lift: 0.01, glow: 1})
}

const comic = (p: Part): boolean => p.v.operator === 'polregio' || has(p, 'wasy') || !p.v.model

const moustacheColor = (c: Colors): string => against(c.front, '#4a2c1c', '#f3ead6')

/** EN57 i rodzina: pudło jak chleb, płaska ryflowana twarz */
export function kibel(p: Part): Shape {
  const s = new Shape()
  const {c, look} = p
  const flatFace = look.nose === 'plaski'
  const hull = hullOf(s, p, KIBEL, flatFace ? PLASKI : POCHYLY, comic(p) ? 0.046 : 0.018)
  hull.skin(skinOf(p, hull, {mask: true}))
  decorate(p, hull)
  const ribs = shade(look.pattern === 'dol' ? c.accent : c.body, 0.8)
  for (const k of [1.12, 1.28]) hull.rect(hull.rear, hull.front, k, k + 0.06, ribs, {lift: 0.004})

  const doors = [hull.rear + (hull.front - hull.rear) * 0.24, hull.rear + (hull.front - hull.rear) * 0.73]
  const leaf = look.pattern === 'dol' ? c.body : c.accent === c.front ? shade(c.body, 0.8) : c.accent
  for (const x of doors) door(hull, x, 0.19, leaf)
  windows(hull, hull.rear + 0.03, hull.front - (p.cabFront ? 0.1 : 0.03), doors, 0.19, {pane: 0.13, color: GLASS})

  for (const end of cabs(p)) {
    const {belt, top} = LV
    if (flatFace) {
      hull.noseRect(end, 0, 0.27, belt + 0.15, top + 0.2, GLASS, {lift: 0.006})
      hull.noseRect(end, 0.35, 0.95, belt + 0.15, top + 0.2, GLASS, {lift: 0.006})
      for (const k of [1.06, 1.3, 1.54, 1.78]) hull.noseRect(end, 0, 1, k, k + 0.09, shade(c.front, 0.78), {lift: 0.004})
    } else {
      hull.noseRect(end, 0, 1.55, belt + 0.08, top + 0.1, GLASS, {lift: 0.006})
    }
    board(hull, end, 0.45, top + 0.45, LV.eave + 0.25)
    if (comic(p)) {
      const mood = moodOf(p.v.id)
      eyes(hull, end, mood, {z: 0.13, s: 1.86, r: 0.062, lid: shade(c.front, 0.86)})
      mouth(hull, end, mood, {s: 1.22, z: 0.14, tall: 0.85})
    } else lamps(hull, end, {z: 0.15, s: 1.55, r: 0.036, red: true})
    if (has(p, 'wasy')) {
      const at = hull.noseAt(end, 0, 1.45)
      moustache(s, at, end, 0.2, moustacheColor(c))
    }
  }

  const inner = p.h - 0.34
  bogie(s, inner, {base: 0.23})
  bogie(s, -inner, {base: 0.23})
  s.box(0, 0.07, 0, p.h * 0.7, 0.08, 0.36, FRAME)
  const y = hull.roof
  if (carriesPantograph(p)) {
    pantograph(s, -0.3, y, 'romb')
    for (const x of [0.08, 0.26, 0.44]) s.box(x, y - 0.02, 0, 0.13, 0.045, 0.22, '#8f959c', {top: '#b4bac1', taper: 0.9})
  } else if (has(p, 'klimatyzator')) cooler(s, 0, y, '#d9dcdf')
  else for (const k of [-0.6, -0.3, 0, 0.3, 0.6]) vent(s, k * p.h, y, 0)
  ends(s, p)
  return s
}

/** Nowy zespół trakcyjny i szynobus: wstęga okien, maska kabiny, urządzenia na dachu */
export function modern(p: Part): Shape {
  const s = new Shape()
  const {c, look} = p
  const diesel = look.body === 'szynobus' && !has(p, 'pantograf')
  const hull = hullOf(s, p, NOWY, NOSES[look.nose], !comic(p) ? 0 : look.nose === 'plaski' ? 0.046 : 0.032)
  hull.skin(skinOf(p, hull, {mask: true, windscreen: '#171b21'}))
  decorate(p, hull)
  const {belt, top} = LV
  const l = hull.front - hull.rear
  const doors = l > 0.95 ? [hull.rear + l * 0.27, hull.rear + l * 0.75] : [hull.rear + l * 0.5]
  // Wstęga okien: ciemne tło, na nim jaśniejsze szyby
  if (look.pattern !== 'okna') hull.rect(hull.rear + 0.05, hull.front - 0.03, belt + 0.02, top - 0.02, '#20262e', {lift: 0.0045})
  windows(hull, hull.rear + 0.05, hull.front - 0.03, doors, 0.2, {
    pane: 0.22,
    gap: 0.016,
    s0: belt + 0.12,
    s1: top - 0.12,
    color: glassFor('okna'),
    lift: 0.007
  })
  const leaf = c.front === c.body ? c.accent : c.front
  for (const x of doors) door(hull, x, 0.2, leaf, {s0: 0.3, short: p.n === 1})

  for (const end of cabs(p)) {
    const low = look.nose === 'szpic' ? belt + 0.12 : belt + 0.05
    hull.noseRect(end, 0, 1.8, low + 0.08, top - 0.08, GLASS, {lift: 0.004})
    hull.noseRect(end, 2.25, 2.85, belt + 0.15, top - 0.05, GLASS, {lift: 0.006})
    if (look.nose !== 'szpic') board(hull, end, 0.7, top + 0.12, top + 0.75)
    if (comic(p)) {
      const mood = moodOf(p.v.id)
      eyes(hull, end, mood, {z: 0.128, s: look.nose === 'szpic' ? 1.72 : 1.92, r: 0.062, lid: shade(c.front, 0.86)})
      mouth(hull, end, mood, {s: 1.2, z: 0.14, tall: 0.85})
    } else {
      // Wąskie reflektory w ciemnej masce
      hull.nose(
        end,
        [
          [0.55, 1.5],
          [1.75, 1.42],
          [2.1, 1.78],
          [0.75, 1.66]
        ],
        DARK,
        {lift: 0.005}
      )
      hull.nose(
        end,
        [
          [0.7, 1.53],
          [1.65, 1.47],
          [1.9, 1.72],
          [0.85, 1.64]
        ],
        '#fff6d0',
        {lift: 0.008, glow: 1}
      )
      hull.noseRect(end, 0, 0.8, 0.3, 0.8, DARK, {lift: 0.005})
    }
  }

  const inner = p.h - (look.length < 1.45 ? 0.28 : 0.36)
  bogie(s, inner)
  bogie(s, -inner)

  const y = hull.roof
  const box = shade(c.roof, 1.18)
  if (carriesPantograph(p)) {
    const x = p.n === 1 ? -0.12 : -0.24
    pantograph(s, x, y, 'polowka', {turn: p.i > p.n / 2 ? 1 : -1})
    s.box(x + 0.42, y - 0.02, 0, 0.36, 0.05, 0.3, shade(box, 0.9), {top: box, taper: 0.94})
    if (has(p, 'klimatyzator')) cooler(s, x - 0.34, y, '#dfe2e5', {w: 0.22, fans: 1})
  } else if (has(p, 'klimatyzator')) {
    const middle = !p.cabFront && !p.cabRear
    if (!middle || p.i % 2 === 0) cooler(s, 0, y, '#dfe2e5')
    if (middle) s.box(p.i % 2 ? 0 : 0.42, y - 0.02, 0, p.i % 2 ? 0.9 : 0.34, 0.04, 0.3, shade(box, 0.9), {top: box, taper: 0.96})
    else if (p.n > 1) s.box(p.cabFront ? -0.42 : 0.42, y - 0.02, 0, 0.26, 0.045, 0.3, shade(box, 0.9), {top: box, taper: 0.94})
  } else for (const k of [-0.35, 0.05, 0.4]) vent(s, k * p.h, y)
  if (diesel && p.i === 0) {
    exhaust(s, -0.24, y, 0.11, 0.07, 0.026)
    if (p.n > 1) exhaust(s, -0.24, y, -0.11, 0.07, 0.026)
  } else if (has(p, 'komin') && p.cabRear) exhaust(s, 0.34, y, 0.1, 0.08, 0.026)
  if (has(p, 'wasy')) for (const end of cabs(p)) moustache(s, hull.noseAt(end, 0, 1.4), end, 0.2, moustacheColor(c))
  ends(s, p)
  return s
}

/** Pendolino, Struś, Kometa i Luxtorpeda */
export function fast(p: Part): Shape {
  const s = new Shape()
  const {c, look} = p
  const old = look.nose === 'oply'
  const hull = hullOf(s, p, old ? NOWY : SZYBKI, old ? JAJKO : DZIOB, 0)
  hull.skin(skinOf(p, hull, {mask: true}))
  decorate(p, hull)
  const {belt, top} = LV
  const l = hull.front - hull.rear
  const doors = p.cabFront && !old ? [hull.rear + 0.16] : p.cabRear && !old ? [hull.front - 0.16] : [hull.rear + (old ? l * 0.5 : 0.17)]
  if (look.pattern !== 'okna' && !old) hull.rect(hull.rear, hull.front, belt + 0.1, top - 0.08, '#20262e', {lift: 0.0045})
  windows(hull, hull.rear + 0.03, hull.front - 0.03, doors, 0.15, {
    pane: old ? 0.1 : 0.2,
    gap: old ? 0.025 : 0.02,
    s0: belt + 0.18,
    s1: top - 0.16,
    color: old ? GLASS : glassFor('okna'),
    lift: 0.007
  })
  for (const x of doors) door(hull, x, 0.13, look.pattern === 'okna' ? shade(c.body, 0.86) : c.accent, {leaves: 1, s1: top + 0.15})
  for (const end of cabs(p)) {
    if (old) {
      hull.noseRect(end, 0.06, 0.95, belt + 0.12, top - 0.05, GLASS, {lift: 0.006})
      hull.noseRect(end, 1.08, 1.9, belt + 0.12, top - 0.05, GLASS, {lift: 0.006})
      hull.noseRect(end, 2.1, 2.8, belt + 0.12, top - 0.05, GLASS, {lift: 0.006})
      // Grill chłodnicy
      for (const k of [1.1, 1.35, 1.6]) hull.noseRect(end, 0, 0.8, k, k + 0.12, shade(c.front, 0.6), {lift: 0.005})
      lamps(hull, end, {z: 0.13, s: 1.55, r: 0.04})
      continue
    }
    hull.noseRect(end, 0, 1.9, belt + 0.45, top + 0.35, '#0f1216', {lift: 0.005})
    hull.noseRect(end, 0, 1.6, belt + 0.55, top + 0.2, GLASS, {lift: 0.009})
    hull.noseRect(end, 2.05, 2.9, belt + 0.2, top - 0.1, GLASS, {lift: 0.006})
    if (comic(p)) eyes(hull, end, moodOf(p.v.id), {z: 0.13, s: 1.85, r: 0.05, lid: shade(c.front, 0.8)})
    else {
      hull.nose(
        end,
        [
          [0.9, 1.35],
          [2.05, 1.45],
          [2.3, 1.85],
          [1.15, 1.6]
        ],
        '#fff6d0',
        {lift: 0.006, glow: 1}
      )
    }
    hull.noseRect(end, 0, 0.9, 0.35, 0.9, DARK, {lift: 0.005})
  }
  const inner = p.h - 0.36
  bogie(s, p.cabFront && !old ? inner - 0.14 : inner)
  bogie(s, p.cabRear && !old ? -inner + 0.14 : -inner)
  const y = hull.roof
  if (carriesPantograph(p)) {
    pantograph(s, -0.2, y, 'polowka')
    s.box(0.3, y - 0.02, 0, 0.4, 0.045, 0.3, shade(c.roof, 0.9), {top: shade(c.roof, 1.15), taper: 0.94})
  } else if (has(p, 'klimatyzator') && p.i % 2 === 0)
    cooler(s, p.cabFront ? -0.4 : p.cabRear ? 0.4 : 0, y, shade(c.roof, 1.3), {h: 0.035, w: 0.36})
  else if (!old)
    s.box(p.cabRear ? 0.35 : 0, y - 0.015, 0, p.cabRear ? 0.5 : 1.1, 0.03, 0.2, shade(c.roof, 0.95), {
      top: shade(c.roof, 1.12),
      taper: 0.97
    })
  if (old) for (const x of [-0.18, 0.18]) s.box(x, y - 0.01, 0, 0.24, 0.035, 0.16, shade(c.roof, 1.15), {taper: 0.85})
  ends(s, p)
  return s
}
