import {hash} from '../../../shared/random.ts'
import {shade} from '../kit.ts'
import {Bryla} from './bryla.ts'
import {cabWindow, display, eyes, lamps, moodOf, moustache, mouth, strip, tailLamps, windscreen} from './faces.ts'
import {type End, flatEnd, Hull, type Nose, type Profile} from './hull.ts'
import {tag, write} from './letters.ts'
import {wkladana} from './napis.ts'
import {type Colors, decorate, door, glassFor, has, numberOf, paintLook, type Part, ribs, skinOf, tone, trims, windows} from './livery.ts'
import {
  against,
  antenna,
  autoCoupler,
  belly,
  bogie,
  both,
  cooler,
  DARK,
  exhaust,
  GLASS,
  guard,
  headlight,
  horns,
  mirror,
  pantograph,
  resistor,
  roofBox,
  roofCable,
  slat,
  vent
} from './parts.ts'
import {DZIOB, JAJKO, KIBEL, LV, NOWY, OPLY, PLASKI, POCHYLY, SKOSNY, SZPIC, SZYBKI} from './profiles.ts'

/** Harmonijka między członami; wchodzi kawałek w sąsiada, więc na łuku nie widać szpary */
export function gangway(
  s: Bryla,
  from: number,
  to: number,
  end: End,
  o: {d?: number; y0?: number; y1?: number; folds?: number} = {}
): void {
  const d = o.d ?? 0.37
  const y0 = o.y0 ?? 0.13
  const y1 = o.y1 ?? 0.555
  const tip = to + end * 0.03
  const l = Math.abs(tip - from)
  const mid = (from + tip) / 2
  s.as({gloss: 0}, () => {
    s.box(mid, y0, 0, l, y1 - y0, d, '#26282e', {top: '#3a3d45', bottom: true})
    const folds = o.folds ?? 2
    for (let i = 0; i < folds; i++) {
      const x = from + (tip - from) * ((i + 0.55) / folds)
      s.bevel(x, y0 - 0.012, 0, (l / folds) * 0.62, y1 - y0 + 0.028, d + 0.034, i % 2 ? '#3b3f48' : '#454a55', {r: 0.012, top: '#565c68'})
    }
  })
}

/** Czy ten człon ma odbierak: jeden na pociąg, a w długim dwa */
export const carriesPantograph = (p: Part): boolean => {
  if (!has(p, 'pantograf')) return false
  if (p.n === 1) return true
  if (p.n <= 4) return p.i === 1
  return p.i === 1 || p.i === p.n - 2
}

const NOSES = {plaski: PLASKI, skosny: SKOSNY, oply: OPLY, szpic: SZPIC}

/** `inset` to miejsce na oczy i sprzęg, które wystają przed czoło, a mają się zmieścić w długości członu */
function hullOf(s: Bryla, p: Part, profile: Profile, nose: Nose, inset: number): Hull {
  const gap = 0.034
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

function ends(s: Bryla, p: Part): void {
  if (!p.cabFront) gangway(s, p.h - 0.036, p.h, 1)
  if (!p.cabRear) gangway(s, -p.h + 0.036, -p.h, -1)
}

export const cabs = (p: Part): End[] => [...(p.cabFront ? [1 as const] : []), ...(p.cabRear ? [-1 as const] : [])]

const comic = (p: Part): boolean => p.v.operator === 'polregio' || has(p, 'wasy') || !p.v.model

const moustacheColor = (c: Colors): string => against(c.front, '#4a2c1c', '#f3ead6')

const seedOf = (p: Part): number => hash(p.v.id.length * 7 + p.v.price, p.i, 3) & 255

/** Numer na burcie: z przodu prawa, z tyłu lewa, jak na prawdziwym */
function sideNumber(s: Bryla, hull: Hull, p: Part, x: number, level: number, h = 0.03): void {
  const text = numberOf(p)
  if (!text) return
  s.drobne(() => both(side => write(s, hull.onSide(x, level, side), text, h, tone(p), {lift: 0.007})))
}

/** Wózki: skrajne pod kabinami, a między członami jeden wspólny */
function jointed(s: Bryla, p: Part, out: number, o: Parameters<typeof bogie>[2] = {}): number[] {
  const at = [...(p.cabFront ? [p.h - out] : []), p.cabRear ? -p.h + out : -p.h]
  for (const x of at) bogie(s, x, o)
  return at
}

/** EN57 i rodzina: pudło jak chleb, płaska ryflowana twarz */
export function kibel(p: Part): Bryla {
  const s = new Bryla()
  paintLook(s)
  const {c, look} = p
  const flatFace = look.nose === 'plaski'
  const inset = 0.042
  const hull = hullOf(s, p, KIBEL, flatFace ? PLASKI : POCHYLY, inset)
  hull.skin(skinOf(p, hull, {mask: true}))
  decorate(p, hull)
  const low = look.pattern === 'dol' ? c.accent : c.body
  ribs(hull, [1.1, 1.26, 1.42], shade(low, 0.86))
  trims(hull, c.roof, shade(low, 0.62))
  ribs(hull, [LV.top + 0.42], shade(c.body, 0.9), 0.006, 0.005)

  const l = hull.front - hull.rear
  const doors = [hull.rear + l * 0.24, hull.rear + l * 0.73]
  const leaf = look.pattern === 'dol' ? c.body : c.accent === c.front ? shade(c.body, 0.8) : c.accent
  for (const x of doors) door(hull, x, 0.19, leaf)
  windows(hull, hull.rear + 0.03, hull.front - (p.cabFront ? 0.1 : 0.03), doors, 0.23, {
    pane: 0.12,
    gap: 0.036,
    color: GLASS,
    frame: '#c9ced4',
    blind: '#d9c9a0',
    seed: seedOf(p)
  })
  sideNumber(s, hull, p, (doors[0]! + doors[1]!) / 2, 1.72, 0.028)
  if (has(p, 'graffiti') && p.i % 2)
    s.drobne(() => both(side => tag(s, hull.onSide(hull.rear + l * 0.485, 1.42, side), p.v.id.length + p.i + side, 0.085, 0.0095)))

  for (const end of cabs(p)) {
    const {belt, top} = LV
    const s0 = belt + 0.14
    const s1 = top + 0.12
    if (flatFace) {
      for (const [i, z] of [-0.136, 0, 0.136].entries())
        cabWindow(hull, end, z, s0, s1, i === 1 ? 0.092 : 0.114, {
          driver: i === (end > 0 ? 2 : 0),
          frame: shade(c.front, 0.55),
          wiper: i === 1 ? 0 : i === 0 ? 1 : -1
        })
      // Ryfle na czole zawijają się na naroża
      for (const k of [1.04, 1.22, 1.4]) hull.noseRect(end, 0, 1.6, k, k + 0.08, shade(c.front, 0.72), {lift: 0.005})
    } else {
      windscreen(hull, end, 1.75, s0 - 0.05, s1 + 0.05, {mask: '#1a1d23', driver: true})
    }
    const roofLamp = hull.noseAt(end, 0, LV.edge - 0.05)
    display(s, hull.onNose(end, 0, LV.eave - 0.12), look.sign ?? '', 0.2, 0.042)
    headlight(s, [roofLamp[0] + end * 0.002, roofLamp[1] - 0.008, 0], [end, 0.25, 0], 0.026, end)
    if (comic(p)) {
      const mood = moodOf(p.v.id)
      eyes(hull, end, mood, {z: 0.15, s: 1.66, r: 0.045, lid: shade(c.front, 0.86)})
      tailLamps(hull, end, 0.076, 1.72, 0.017)
      if (!p.v.model) mouth(hull, end, mood, {s: 1.1, z: 0.12, tall: 0.6})
    } else lamps(hull, end, {z: 0.16, s: 1.6, r: 0.034, dz: -0.066})
    if (has(p, 'wasy')) moustache(s, hull.noseAt(end, 0, 1.45), end, 0.2, moustacheColor(c))
    hull.noseRect(end, 0, 1.9, 0.15, 0.8, '#2d3037', {lift: 0.012})
    const x = end * (p.h - inset)
    autoCoupler(s, x + end * 0.036, end, 0.118)
    guard(s, x + end * 0.01, end, {color: shade(c.front, 0.55), d: 0.42})
    mirror(s, x - end * 0.09, 0.42, 0.25, end, shade(c.front, 0.6))
    horns(s, x - end * 0.17, hull.roof - 0.01, end, 0.085)
  }

  const inner = p.h - 0.33
  bogie(s, inner, {base: 0.24, r: 0.066})
  bogie(s, -inner, {base: 0.24, r: 0.066})
  belly(s, -inner + 0.2, inner - 0.2, 0.135, seedOf(p))
  const y = hull.roof
  if (carriesPantograph(p)) {
    pantograph(s, -0.36, y, 'romb')
    if (p.h > 0.7) pantograph(s, 0.46, y, 'romb', {folded: true, turn: -1})
    resistor(s, 0.08, y, 0.3)
    roofCable(s, -0.24, 0.34, y, 0.115)
  } else if (has(p, 'klimatyzator')) {
    cooler(s, 0, y, '#d9dcdf')
    for (const k of [-0.55, 0.55]) vent(s, k * p.h, y)
  } else for (const k of [-0.62, -0.31, 0, 0.31, 0.62]) if (!(p.i === 0 && Math.abs(k - 0.31) < 0.01)) vent(s, k * p.h, y, 0)
  ends(s, p)
  return s
}

/** Nowy zespół trakcyjny i szynobus: wstęga okien, maska kabiny, urządzenia na dachu */
export function modern(p: Part): Bryla {
  const s = new Bryla()
  paintLook(s)
  const {c, look} = p
  const {belt, top} = LV
  const diesel = look.body === 'szynobus' && !has(p, 'pantograf')
  const nose = NOSES[look.nose]
  const inset = 0.028
  const hull = hullOf(s, p, NOWY, nose, inset)
  hull.skin(skinOf(p, hull, {mask: true}))
  decorate(p, hull)
  trims(hull, c.roof, '#2c2f36')
  const l = hull.front - hull.rear
  const doors = l > 0.95 ? [hull.rear + l * 0.27, hull.rear + l * 0.75] : [hull.rear + l * 0.5]
  // Wstęga okien: połyskliwe czarne tło, na nim jaśniejsze szyby
  if (look.pattern !== 'okna')
    s.as({gloss: 0.8}, () => hull.rect(hull.rear + 0.03, hull.front, belt + 0.02, top - 0.02, '#1b1f26', {lift: 0.0045}))
  windows(hull, hull.rear + 0.05, hull.front - 0.02, doors, 0.23, {
    pane: 0.2,
    gap: 0.014,
    s0: belt + 0.12,
    s1: top - 0.12,
    color: glassFor('okna'),
    seed: seedOf(p)
  })
  const leaf = c.front === c.body ? c.accent : c.front
  for (const x of doors) door(hull, x, 0.2, leaf, {s0: 0.3, short: p.n === 1, s1: top + 0.25})
  // Świecący pasek nad drzwiami i kreska numeru
  s.drobne(() =>
    both(side => {
      for (const x of doors) {
        const f = hull.onSide(x, top + 0.62, side)
        display(s, f, null, 0.12, 0.018)
      }
    })
  )
  sideNumber(s, hull, p, (doors[0]! + (doors[1] ?? doors[0]! + 0.5)) / 2, 1.5, 0.026)

  for (const end of cabs(p)) {
    const szpic = look.nose === 'szpic'
    const flatFace = look.nose === 'plaski'
    if (flatFace) {
      windscreen(hull, end, 0.98, belt - 0.05, top + 0.3, {mask: '#15181d', inset: 0.06})
      hull.noseRect(end, 1.15, 1.85, belt + 0.1, top, GLASS, {lift: 0.006, glow: 0.11})
    } else {
      windscreen(hull, end, 1.95, szpic ? belt - 0.02 : belt - 0.06, top + (szpic ? 0.05 : 0.3), {mask: '#15181d', inset: 0.12})
      s.as({gloss: 0.92}, () => hull.noseRect(end, 2.2, 2.88, belt + 0.12, top - 0.06, GLASS, {lift: 0.006, glow: 0.11}))
    }
    if (szpic) wkladana(s, hull.onNose(end, 0, top + 0.4), 0.2, 0.03)
    else display(s, hull.onNose(end, 0, flatFace ? top + 0.55 : top + 0.5), look.sign ?? '', 0.19, 0.036)
    if (comic(p)) {
      const mood = moodOf(p.v.id)
      eyes(hull, end, mood, {z: szpic ? 0.122 : 0.136, s: szpic ? 1.5 : 1.62, r: 0.044, lid: shade(c.front, 0.86), up: szpic ? 0.4 : 0.2})
      tailLamps(hull, end, 0.07, szpic ? 1.42 : 1.5, 0.015)
      if (!p.v.model) mouth(hull, end, mood, {s: 0.98, z: 0.12, tall: 0.6})
    } else if (flatFace) lamps(hull, end, {z: 0.16, s: 1.5, r: 0.03, dz: -0.06})
    else {
      // Skośne reflektory w ciemnej masce, pod nimi cienka czerwona kreska
      s.as({gloss: 0.8}, () =>
        hull.nose(
          end,
          [
            [0.62, 1.42],
            [1.9, 1.34],
            [2.2, 1.86],
            [0.8, 1.66]
          ],
          '#15181d',
          {lift: 0.005}
        )
      )
      strip(hull, end, [
        [0.78, 1.52],
        [1.72, 1.5],
        [1.98, 1.78],
        [0.9, 1.63]
      ])
      strip(
        hull,
        end,
        [
          [0.72, 1.42],
          [1.62, 1.38],
          [1.66, 1.46],
          [0.76, 1.49]
        ],
        true
      )
    }
    // Pokrywa sprzęgu z podziałem na dwie klapy i dolny spojler
    hull.noseRect(end, 0, 0.72, 0.5, 1.18, shade(c.front, 0.72), {lift: 0.006})
    s.drobne(() => {
      const f = hull.onNose(end, 0, 0.85)
      slat(s, f, 0, 0, 0.004, 0.055, 0.009, DARK)
    })
    hull.noseRect(end, 0, 2.4, 0.02, 0.4, '#24272e', {lift: 0.007})
    const x = end * (p.h - inset)
    guard(s, x + end * 0.004, end, {color: '#33363e', d: 0.4, y0: 0.016, y1: 0.066, deep: 0.1})
    if (diesel) horns(s, end * (p.h - inset - nose.length * 0.86), hull.roof - 0.01, end, -0.02)
    else antenna(s, end * (p.h - inset - nose.length * 0.95), hull.roof)
  }

  const out = look.length < 1.45 ? 0.27 : 0.33
  if (p.n === 1) {
    bogie(s, p.h - out, {modern: true})
    bogie(s, out - p.h, {modern: true})
    belly(s, out - p.h + 0.19, p.h - out - 0.19, 0.1, seedOf(p), {low: 0.032})
  } else {
    const at = jointed(s, p, out, {modern: true})
    const from = Math.min(...at) + 0.2
    const to = at.length > 1 ? Math.max(...at) - 0.2 : p.h - 0.2
    belly(s, from, to, 0.1, seedOf(p), {low: 0.032})
  }

  const y = hull.roof
  const box = shade(c.roof, 1.16)
  if (carriesPantograph(p)) {
    const x = p.n === 1 ? -0.16 : -0.26
    pantograph(s, x, y, 'polowka', {turn: p.i > p.n / 2 ? 1 : -1, color: '#8f959e'})
    roofBox(s, x + 0.46, y, 0.38, 0.055, 0.32, box)
    roofCable(s, x + 0.08, x + 0.3, y, 0.1, '#d8322a')
    if (has(p, 'klimatyzator') && p.h > 0.7) cooler(s, x - 0.32, y, '#dfe2e5', {w: 0.22, fans: 1})
  } else if (has(p, 'klimatyzator')) {
    const middle = !p.cabFront && !p.cabRear
    const shift = p.cabFront ? -0.1 : p.cabRear ? 0.1 : 0
    if (!middle || p.i % 2 === 0) cooler(s, p.n > 1 ? shift : 0, y, '#dfe2e5')
    if (middle) roofBox(s, p.i % 2 ? 0 : 0.46, y, p.i % 2 ? 0.95 : 0.34, 0.048, 0.32, box)
    else if (p.n > 1) roofBox(s, p.cabFront ? -0.48 : 0.48, y, 0.32, 0.05, 0.32, box)
  } else for (const k of [-0.42, 0.02, 0.36]) vent(s, k * p.h, y)
  if (diesel && p.i === 0) {
    for (const z of p.n > 1 ? [0.1, -0.1] : [0.1]) exhaust(s, -0.28 * p.h * 1.2, y - 0.01, z, 0.055, 0.022)
  } else if (has(p, 'komin') && p.cabRear) exhaust(s, 0.3, y, 0.1, 0.07, 0.024)
  if (has(p, 'wasy')) for (const end of cabs(p)) moustache(s, hull.noseAt(end, 0, 1.4), end, 0.2, moustacheColor(c))
  ends(s, p)
  return s
}

/** Pendolino, Struś, Kometa i Luxtorpeda */
export function fast(p: Part): Bryla {
  const s = new Bryla()
  paintLook(s)
  const {c, look} = p
  const {belt, top} = LV
  const old = look.nose === 'oply'
  const hull = hullOf(s, p, old ? NOWY : SZYBKI, old ? JAJKO : DZIOB, old ? 0.012 : 0)
  hull.skin(skinOf(p, hull, {mask: true}))
  decorate(p, hull)
  trims(hull, c.roof, old ? c.accent : '#2c2f36')
  const l = hull.front - hull.rear
  const doors = p.cabFront && !old ? [hull.rear + 0.16] : p.cabRear && !old ? [hull.front - 0.16] : [hull.rear + (old ? l * 0.5 : 0.17)]
  if (look.pattern !== 'okna' && !old)
    s.as({gloss: 0.8}, () => hull.rect(hull.rear, hull.front, belt + 0.1, top - 0.08, '#1b1f26', {lift: 0.0045}))
  windows(hull, hull.rear + 0.03, hull.front - 0.03, doors, 0.16, {
    pane: old ? 0.095 : 0.17,
    gap: old ? 0.032 : 0.022,
    s0: belt + 0.2,
    s1: top - 0.18,
    color: old ? GLASS : glassFor('okna'),
    seed: seedOf(p),
    ...(old ? {frame: '#e8c987', blind: '#8e2230'} : {})
  })
  for (const x of doors)
    door(hull, x, 0.13, look.pattern === 'okna' ? shade(c.body, 0.86) : c.accent, {leaves: 1, s1: top + 0.2, low: belt - 0.1})
  sideNumber(s, hull, p, hull.rear + l * 0.55, 1.4, 0.026)

  for (const end of cabs(p)) {
    wkladana(s, hull.onNose(end, 0, top + (old ? 0.5 : 0.62)), 0.2, 0.03)
    if (old) {
      s.as({gloss: 0.92}, () => {
        for (const [a, b] of [
          [0.06, 0.95],
          [1.08, 1.9],
          [2.1, 2.8]
        ] as const)
          hull.noseRect(end, a, b, belt + 0.12, top - 0.02, GLASS, {lift: 0.006, glow: 0.11})
      })
      // Grill chłodnicy i chromowane wąsy na masce
      hull.noseRect(end, 0, 0.86, 0.95, 1.8, '#2a1418', {lift: 0.003})
      for (const k of [1.0, 1.17, 1.34, 1.51, 1.68])
        s.as({gloss: 0.8}, () => hull.noseRect(end, 0, 0.8, k, k + 0.08, '#e8c987', {lift: 0.008}))
      lamps(hull, end, {z: 0.142, s: 1.5, r: 0.042, rim: '#e8c987', dz: 0.052})
      const roof = hull.noseAt(end, 0, LV.edge - 0.2)
      headlight(s, [roof[0], roof[1], 0], [end, 0.4, 0], 0.03, end, {rim: '#e8c987'})
      hull.noseRect(end, 0, 2.6, 0.1, 0.62, '#2b2e35', {lift: 0.008})
      continue
    }
    s.as({gloss: 0.9}, () => {
      hull.noseRect(end, 0, 1.92, belt + 0.38, top + 0.4, '#0d1014', {lift: 0.004})
      hull.noseRect(end, 0, 1.62, belt + 0.5, top + 0.22, GLASS, {lift: 0.008, glow: 0.11})
      hull.noseRect(end, 2.05, 2.9, belt + 0.2, top - 0.1, GLASS, {lift: 0.006, glow: 0.11})
    })
    s.drobne(() =>
      hull.nose(
        end,
        [
          [0.12, belt + 0.55],
          [0.4, belt + 0.55],
          [0.78, top + 0.18],
          [0.5, top + 0.18]
        ],
        '#7fa3b8',
        {lift: 0.0095, glow: 0.11}
      )
    )
    if (comic(p)) {
      eyes(hull, end, moodOf(p.v.id), {z: 0.13, s: 1.7, r: 0.042, lid: shade(c.front, 0.8), up: 0.5})
      tailLamps(hull, end, 0.08, 1.4, 0.014)
    } else {
      s.as({gloss: 0.9}, () =>
        hull.nose(
          end,
          [
            [0.75, 1.24],
            [2.15, 1.38],
            [2.45, 1.92],
            [1.05, 1.68]
          ],
          '#0d1014',
          {lift: 0.004}
        )
      )
      strip(hull, end, [
        [0.95, 1.38],
        [2.02, 1.48],
        [2.25, 1.8],
        [1.15, 1.6]
      ])
      strip(
        hull,
        end,
        [
          [0.8, 1.22],
          [2.1, 1.34],
          [2.12, 1.42],
          [0.84, 1.3]
        ],
        true
      )
    }
    // Klapa sprzęgu na czubku nosa i spojler
    s.drobne(() => {
      for (const side of [1, -1]) slat(s, hull.onNose(end, 0.03 * side, 1.2), 0, 0, 0.005, 0.07, 0.004, shade(c.front, 1.9))
    })
    hull.noseRect(end, 0, 2.7, 0.05, 0.66, '#1c1f25', {lift: 0.006})
  }
  const out = old ? 0.36 : 0.5
  if (p.n === 1) {
    bogie(s, p.h - out, {modern: !old})
    bogie(s, out - p.h, {modern: !old})
    belly(s, out - p.h + 0.2, p.h - out - 0.2, 0.09, seedOf(p), {low: 0.03})
  } else {
    // W wielkiej prędkości każdy wagon ma własne dwa wózki
    const a = p.cabFront ? p.h - out : p.h - 0.3
    const b = p.cabRear ? out - p.h : 0.3 - p.h
    bogie(s, a, {modern: true, n: 8})
    bogie(s, b, {modern: true, n: 8})
    belly(s, b + 0.2, a - 0.2, 0.09, seedOf(p), {low: 0.03})
  }
  const y = hull.roof
  if (carriesPantograph(p)) {
    pantograph(s, -0.2, y, 'polowka', {color: '#8f959e'})
    roofBox(s, 0.34, y, 0.44, 0.045, 0.3, shade(c.roof, 1.12))
    roofCable(s, -0.1, 0.1, y, 0.08, '#d8322a')
  } else if (has(p, 'klimatyzator') && p.i % 2 === 0)
    cooler(s, p.cabFront ? -0.4 : p.cabRear ? 0.4 : 0, y, shade(c.roof, 1.3), {h: 0.035, w: 0.36})
  else if (!old) roofBox(s, p.cabRear ? 0.35 : 0, y, p.cabRear ? 0.5 : 1.1, 0.026, 0.22, shade(c.roof, 1.1))
  if (old) {
    for (const x of [-0.18, 0.18]) roofBox(s, x, y, 0.26, 0.03, 0.17, shade(c.roof, 1.15))
    horns(s, 0.36, y - 0.01, 1, 0.03)
  }
  ends(s, p)
  return s
}
