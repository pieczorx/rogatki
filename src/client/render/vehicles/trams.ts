import {shade, type Vec} from '../kit.ts'
import {Bryla} from './bryla.ts'
import {graffiti, openPlatform} from './coaches.ts'
import {cabWindow, eyes, lamps, moodOf, moustache, mouth, strip, tailLamps, windscreen} from './faces.ts'
import {type End, flatEnd, Hull, type Nose, type Profile} from './hull.ts'
import {textWidth, write} from './letters.ts'
import {tabliczka, type Tabliczka, wkladana} from './napis.ts'
import {decorate, door, glassFor, has, paintLook, type Part, ribs, skinOf, trims, windows} from './livery.ts'
import {cabs, carriesPantograph, gangway} from './multiple.ts'
import {
  against,
  arch,
  axle,
  beam,
  bell,
  belly,
  bogie,
  both,
  circle,
  cooler,
  DARK,
  drum,
  exhaust,
  flat,
  frame,
  FRAME,
  GLASS,
  headlight,
  IRON,
  lantern,
  mirror,
  pane,
  pantograph,
  place,
  plate,
  rim,
  roofBox,
  roofCable,
  slat,
  vent,
  STEEL
} from './parts.ts'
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
function hullOf(s: Bryla, p: Part, profile: Profile, nose: Nose, inset: number): Hull {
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

function joints(s: Bryla, p: Part, y0: number, y1: number): void {
  const big = has(p, 'harmonia')
  const gap = big ? 0.057 : 0.034
  const o = {d: 0.38, y0, y1, folds: big ? 3 : 2}
  if (!p.cabFront) gangway(s, p.h - gap, p.h, 1, o)
  if (!p.cabRear) gangway(s, -p.h + gap, -p.h, -1, o)
}

const seedOf = (p: Part): number => (p.v.price ^ (p.v.id.length * 53) ^ (p.i * 11)) & 255

/** Numer linii na dachu nad szybą, pochylony ku kamerze. Najkrótsza droga, żeby poznać tramwaj. */
export function lineNumber(s: Bryla, p: Part, at: Vec, end: End, h = 0.1): void {
  const sign = p.look.sign ?? ''
  const text = /^[0-9A-Z][-0-9A-Z°]{0,3}$/.test(sign) ? sign : ''
  const old = p.look.body === 'tramwaj-stary' || p.look.body === 'tramwaj-linowy'
  // Dwie cyfry mieszczą się zawsze, bo numer zmienia się razem z kursem
  const litery = Math.max(textWidth(text), textWidth('00')) * h
  const w = litery + h * 0.6
  const tall = h * 1.45
  const f = frame(at, [end, 0.75, 0])
  const back = old ? '#f7f1de' : '#1a1c20'
  const numer: Tabliczka = {
    f: frame(place(f, 0, tall / 2), f.n),
    h,
    w: litery,
    color: old ? '#b3261e' : '#ffc23a',
    neon: old ? 0.12 : 0.55,
    lift: 0.004,
    bold: 1.3,
    co: 'linia'
  }
  // Kto z fabryki nie ma numeru, dostaje tablicę dopiero z kursem
  if (!text) return tabliczka(s, {...numer, deska: back}, '')
  const corners: Vec[] = [place(f, -w / 2, 0), place(f, w / 2, 0), place(f, w / 2, tall), place(f, -w / 2, tall)]
  // Tył tablicy schodzi na dach, więc z żadnej strony nie widać pustki
  const foot = (v: Vec): Vec => [v[0] - end * 0.05, at[1] - 0.02, v[2]]
  s.quad(corners[0]!, corners[1]!, corners[2]!, corners[3]!, back)
  s.quad(corners[3]!, corners[2]!, foot(corners[2]!), foot(corners[3]!), DARK)
  s.tri(corners[1]!, foot(corners[2]!), corners[2]!, DARK).tri(corners[0]!, corners[3]!, foot(corners[3]!), DARK)
  s.drobne(() => rim(s, numer.f, 0, 0, w * 0.96, tall * 0.92, 0.006, 0.01, old ? '#7a2a22' : '#3a3d45'))
  tabliczka(s, numer, text)
}

/** Drążek z krążkiem, którym starsze tramwaje sięgały do drutu */
function trolley(s: Bryla, x: number, y: number): void {
  s.cylinder(x, y - 0.01, 0, 0.055, 0.03, FRAME, {sides: 7})
  s.cylinder(x, y + 0.018, 0, 0.03, 0.026, IRON, {sides: 6})
  beam(s, [x + 0.05, y + 0.022, 0.02], [x - 0.42, 0.885, 0], 0.018, '#4a3a2c', 4)
  s.drobne(() => {
    for (const z of [0.024, -0.024]) beam(s, [x + 0.05, y + 0.025, z], [x - 0.09, y + 0.075, z * 0.4], 0.011, '#c4c9d1')
    beam(s, [x - 0.38, 0.87, 0], [x - 0.47, y + 0.01, 0.05], 0.004, '#8a5a30')
  })
  s.as({gloss: 0.8}, () => s.barrel(x - 0.42, 0.888, 0, 0.016, 0.022, '#e0b23a', {along: 'z', sides: 7}))
}

/** Deska ochronna z siatką pod czołem: zgarnia zagapionych */
function lifeguard(s: Bryla, x: number, end: End, d = 0.34): void {
  s.box(x - end * 0.03, 0.03, 0, 0.012, 0.05, d, '#7a5433', {top: '#a3744a', bottom: true})
  s.drobne(() => {
    for (const z of [-0.4, -0.2, 0, 0.2, 0.4]) beam(s, [x - end * 0.03, 0.075, z * d], [x - end * 0.05, 0.13, z * d], 0.008, IRON)
  })
}

/** Skrzynki piaskowe i osłona wózka między osiami, żeby pod tramwajem nie było pustki */
function truck(s: Bryla, half: number): void {
  s.bevel(0, 0.052, 0, half * 2 - 0.02, 0.05, 0.36, '#4a3f38', {r: 0.012, bottom: true, top: '#5d5148'})
  s.drobne(() =>
    both(side => {
      s.box(0, 0.05, side * 0.185, half * 2.5, 0.014, 0.014, '#7a5433', {bottom: true})
      for (const x of [-half * 0.5, half * 0.5]) s.cylinder(x, 0.096, side * 0.17, 0.014, 0.034, '#c9a24a', {sides: 6})
    })
  )
}

/** Drewniak z pomostami (5N, Sanok) i obły powojenny (13N, T3, Düwag) */
export function oldTram(p: Part): Bryla {
  const s = new Bryla()
  paintLook(s)
  s.look({gloss: 0.62})
  const {c, look, v} = p
  const round = look.nose === 'oply'
  const open = has(p, 'balkon') && !round
  const nose = round ? PAROWKA : POMOST
  const washing = v.id === 'tramwaj-pralka'
  const hull = open
    ? new Hull(s, TRAMWAJ_STARY, LV, -p.h + 0.19, p.h - 0.19, flatEnd(7), flatEnd(7))
    : hullOf(s, p, TRAMWAJ_STARY, nose, washing ? 0.055 : has(p, 'latarnia') || !round ? 0.04 : 0.012)
  hull.skin(skinOf(p, hull, {mask: false}))
  decorate(p, hull)
  const {belt, top} = LV
  const l = hull.front - hull.rear
  const low = look.pattern === 'dol' ? c.accent : c.body
  trims(hull, c.roof, shade(low, 0.55))
  // Złote paski i pola szparunków: bez nich to tylko pudełko
  const gold = washing ? c.accent : '#e8c987'
  if (!round) {
    ribs(hull, [belt - 0.05], gold, 0.007, 0.007)
    s.drobne(() => {
      const n = Math.max(2, Math.round(l / 0.24))
      both(side => {
        for (let i = 0; i < n; i++) {
          const f = hull.onSide(hull.rear + (l * (i + 0.5)) / n, 1.42, side)
          rim(s, f, 0, 0, l / n - 0.05, 0.088, 0.004, 0.003, gold)
        }
      })
    })
  } else {
    ribs(hull, [belt - 0.02], '#dfe3e7', 0.008, 0.008)
    ribs(hull, [1.06], shade(low, 0.8), 0.008, 0.006)
  }
  const leaf = look.pattern === 'dol' ? shade(c.body, 0.86) : c.accent
  const doors = open
    ? []
    : round
      ? p.n > 1
        ? [(hull.rear + hull.front) / 2]
        : [hull.rear + 0.12, (hull.rear + hull.front) / 2, hull.front - 0.1]
      : [hull.rear + 0.09, hull.front - 0.09]
  const wide = round ? 0.15 : 0.13
  for (const x of doors) door(hull, x, wide, leaf, {s0: 0.6, s1: top + 0.1, leaves: round ? 2 : 1})
  windows(hull, hull.rear + 0.02, hull.front - 0.02, doors, wide + 0.02, {
    pane: round ? 0.15 : 0.115,
    gap: 0.032,
    color: glassFor(look.pattern),
    frame: round ? '#cfd4da' : '#9a6a3c',
    seed: seedOf(p),
    ...(round ? {} : {blind: '#d9c9a0'})
  })
  if (!round && l > 0.4) {
    // Górne szybki w kolorze miodu
    s.as({gloss: 0.8}, () => {
      const n = Math.max(3, Math.round(l / 0.1))
      for (let i = 0; i < n; i++) {
        const x = hull.rear + (l * (i + 0.5)) / n
        hull.rect(x - l / n / 2 + 0.008, x + l / n / 2 - 0.008, top + 0.18, top + 0.62, i % 2 ? '#e8b84a' : '#d9833a', {
          lift: 0.005,
          glow: 0.8
        })
      }
    })
  }

  const y = hull.roof
  for (const end of cabs(p)) {
    const front = end > 0
    if (open) {
      const x = end * (p.h - 0.19)
      const tip = end * p.h
      openPlatform(s, x, tip, end, c, {z: 0.2, floor: 0.17, roof: 0.52, panel: c.accent, dash: 0.2})
      s.as({season: 'odsniezany', gloss: 0.2}, () =>
        arch(s, Math.min(x - end * 0.01, tip), Math.max(x - end * 0.01, tip), 0.505, 0.215, 0.092, c.roof, {n: 6})
      )
      const f = frame([x + end * 0.001, 0.33, 0], [end, 0, 0])
      pane(s, f, 0, 0, 0.14, 0.33, shade(c.body, 0.8), 0.003)
      s.drobne(() => {
        pane(s, f, 0, 0.07, 0.09, 0.12, GLASS, 0.005, 1)
        rim(s, f, 0, 0.07, 0.09, 0.12, 0.008, 0.01, '#9a6a3c')
        // Korba nastawnika na słupku
        s.cylinder(end * (p.h - 0.06), 0.17, 0.08, 0.022, 0.16, '#3a3d45', {sides: 7, top: '#e0b23a'})
        beam(s, [end * (p.h - 0.06), 0.337, 0.08], [end * (p.h - 0.09), 0.34, 0.05], 0.012, '#e0b23a')
      })
      headlight(s, [tip - end * 0.004, 0.225, 0], [end, 0, 0], 0.022, end, {red: true, rim: '#e8c987', n: 7})
      lantern(s, [end * (p.h - 0.045), 0.31, 0], end, 0.04, '#e0b23a')
      if (front) lineNumber(s, p, [p.h - 0.06, 0.585, 0], 1, 0.085)
      wkladana(s, frame([tip + end * 0.004, 0.5, 0], [end, 0.2, 0]), 0.26, 0.032, true)
      lifeguard(s, tip, end, 0.32)
      continue
    }
    if (washing) washer(hull, end)
    else if (round) windscreen(hull, end, 1.95, belt - 0.02, top + 0.2, {inset: 0.1, mask: '#1a1d23', driver: true})
    else {
      const s0 = belt + 0.06
      cabWindow(hull, end, 0, s0, top, 0.1, {frame: '#9a6a3c', wiper: 0})
      for (const z of [-0.125, 0.125])
        cabWindow(hull, end, z, s0, top, 0.105, {frame: '#9a6a3c', driver: front === z > 0, wiper: z > 0 ? -1 : 1})
      hull.noseRect(end, 0, 1.9, top + 0.12, top + 0.7, shade(c.accent, 0.95), {lift: 0.004})
      hull.noseRect(end, 0, 1.95, belt - 0.12, belt - 0.02, gold, {lift: 0.007})
    }
    if (!washing) {
      if (has(p, 'latarnia') || !round) {
        const at = hull.noseAt(end, 0, 1.45)
        lantern(s, [at[0] - end * 0.004, at[1], 0], end, 0.044, round ? '#dfe3e7' : '#e0b23a')
        tailLamps(hull, end, 0.13, 1.25, 0.018)
      } else lamps(hull, end, {z: 0.118, s: 1.45, r: 0.036, dz: -0.066})
    } else tailLamps(hull, end, 0.15, 1.2, 0.018)
    const roofX = end * p.h - end * (round ? 0.17 : 0.06)
    if (front || p.n > 1) lineNumber(s, p, [roofX, round ? y - 0.03 : y - 0.025, 0], end, 0.09)
    // Drewniak ma deskę z trasą nad oknami, a obły pod szybą
    wkladana(s, hull.onNose(end, 0, washing ? 0.95 : round ? belt - 0.16 : top + 0.41), round ? 0.2 : 0.25, 0.03, true)
    // Listwa zderzaka
    s.as({gloss: 0.4}, () => hull.noseRect(end, 0, 2, 0.1, 0.8, round ? '#4a4e57' : shade(c.accent, 0.55), {lift: 0.012}))
    lifeguard(s, hull.noseAt(end, 0, 0.3)[0], end, 0.34)
    if (round) mirror(s, hull.noseAt(end, 0.16, 2.4)[0], 0.42, 0.215, end, '#3a3d45')
  }

  if (look.length <= 1.1 && p.n === 1) {
    for (const x of [0.2, -0.2]) axle(s, x, {r: 0.068, n: 11})
    truck(s, 0.2)
  } else {
    const at =
      p.n > 1 ? [...(p.cabFront ? [p.h - 0.33] : [p.h - 0.2]), ...(p.cabRear ? [0.33 - p.h] : [0.2 - p.h])] : [p.h - 0.33, 0.33 - p.h]
    for (const x of at) bogie(s, x, {r: 0.06, base: 0.18, z: 0.2, color: '#5d5148'})
    belly(s, Math.min(...at) + 0.17, Math.max(...at) - 0.17, 0.1, seedOf(p), {z: 0.18, low: 0.04})
  }

  if (!round) {
    // Świetlik: podwyższony środek dachu z rzędem okienek
    s.as({season: 'odsniezany'}, () => {
      s.box(0, y - 0.015, 0, l * 0.84, 0.05, 0.19, shade(c.body, 0.92), {top: shade(c.roof, 1.12), taperZ: 0.92})
      s.box(0, y + 0.034, 0, l * 0.88, 0.012, 0.215, shade(c.roof, 0.95), {top: shade(c.roof, 1.2), bottom: true})
    })
    s.drobne(() =>
      both(side => {
        const n = Math.max(3, Math.round(l / 0.13))
        for (let i = 0; i < n; i++) {
          const f = frame([-l * 0.42 + (l * 0.84 * (i + 0.5)) / n, y + 0.012, side * 0.0925], [0, 0.15, side])
          pane(s, f, 0, 0, (l * 0.84) / n - 0.03, 0.026, '#e8b84a', 0.001, 0.8)
        }
      })
    )
  } else {
    for (const x of [-0.12, 0.2]) vent(s, x * p.h * 1.6, y - 0.004, 0, shade(c.roof, 1.35))
    if (p.h > 0.5) roofCable(s, -p.h * 0.5, p.h * 0.45, y - 0.012, 0.09)
  }
  const high = round ? y : y + 0.045
  if (carriesPantograph(p)) pantograph(s, p.n > 1 ? 0 : -0.05, high, p.n > 1 ? 'polowka' : 'romb')
  else if (p.i === 0 && !has(p, 'pantograf')) trolley(s, 0.12, high)
  if (has(p, 'dzwonek') && p.cabFront) bell(s, hull.front - 0.12, high - 0.004, round ? 0.1 : 0.13)
  if (has(p, 'graffiti')) graffiti(hull, 0.1, 1, 1)
  if (has(p, 'reklama')) banner(s, hull, ['#2f6fd0', '#f7f1de'], 'SARDINHA')
  if (v.id === 'helsinki-sparakoff') pub(s, hull)
  joints(s, p, 0.14, 0.53)
  return s
}

/** Reklama na desce nad oknami */
function banner(s: Bryla, hull: Hull, [back, ink]: readonly [string, string], text: string): void {
  both(side => {
    const f = hull.onSide((hull.front + hull.rear) / 2, 4.45, side)
    const w = Math.min(0.52, (hull.front - hull.rear) * 0.8)
    s.box((hull.front + hull.rear) / 2, f.o[1] - 0.005, f.o[2] + side * 0.002, w, 0.08, 0.014, back, {top: shade(back, 1.2), bottom: true})
    s.drobne(() => {
      const g = frame([(hull.front + hull.rear) / 2, f.o[1] + 0.035, f.o[2] + side * 0.009], [0, 0, side])
      rim(s, g, 0, 0, w - 0.02, 0.062, 0.006, 0.005, ink)
      write(s, g, text, 0.04, ink, {lift: 0.003, bold: 1.4})
    })
  })
}

/** Kufel na dachu i na burcie, bo w środku jest bar */
function pub(s: Bryla, hull: Hull): void {
  const y = hull.roof + 0.045
  s.as({gloss: 0.7}, () => {
    s.cylinder(-0.12, y, 0, 0.06, 0.12, '#f0a52c', {sides: 9, r2: 0.066})
    for (let i = 0; i < 5; i++) s.ico(-0.12 + Math.cos(i * 1.26) * 0.036, y + 0.125, Math.sin(i * 1.26) * 0.036, 0.036, '#fff8e8')
    s.ico(-0.12, y + 0.14, 0, 0.04, '#ffffff')
    beam(s, [-0.06, y + 0.095, 0], [-0.01, y + 0.09, 0], 0.018, '#f6c05a', 4)
    beam(s, [-0.01, y + 0.095, 0], [-0.01, y + 0.035, 0], 0.018, '#f6c05a', 4)
    beam(s, [-0.01, y + 0.03, 0], [-0.06, y + 0.025, 0], 0.018, '#f6c05a', 4)
  })
}

/** Szlifierka szyn: tarcze przy szynach i zbiornik z wodą; iskry dokłada trains.ts */
function grinder(s: Bryla, hull: Hull): void {
  // Kogut i armatka na wodę, bo iskry lubią trawę
  s.cylinder(-0.42, hull.roof - 0.01, 0, 0.032, 0.02, DARK, {sides: 8})
  s.ruch('lampka', 0, 0, 0, () => s.cylinder(-0.42, hull.roof + 0.01, 0, 0.026, 0.034, '#ff9a1f', {sides: 8, r2: 0.02}))
  s.cylinder(-0.24, hull.roof - 0.01, 0.06, 0.05, 0.075, '#3f8fc4', {sides: 9, top: '#63b0e0'})
  beam(s, [-0.24, hull.roof + 0.06, 0.06], [-0.13, hull.roof + 0.1, 0.06], 0.018, STEEL, 5)
  both(side => {
    s.marks.push({kind: 'szlif', at: [-0.05, 0.01, side * 0.2]})
    s.bevel(0, 0.03, side * 0.17, 0.16, 0.075, 0.06, '#f2c41c', {r: 0.012, bottom: true, top: '#ffd94a'})
    s.ruch('kolo', 0, 0.05, 0, () => drum(s, frame([0, 0.05, side * 0.195], [0, 0, side]), 0.05, 0.022, 9, '#8b919b', '#5d636d'))
  })
}

/** Pralka Frania ma z przodu okrągłe drzwiczki, a za nimi pianę i pranie, które się kręci */
function washer(hull: Hull, end: End): void {
  const s = hull.shape
  const p = hull.noseAt(end, 0, 2.15)
  const f = frame([p[0] - end * 0.012, p[1], 0], [end, 0.12, 0])
  s.look({gloss: 0.8})
  drum(s, f, 0.14, 0.034, 14, '#aeb6bd', '#dfe6ea', 0, 0.128)
  drum(s, f, 0.106, 0.04, 14, '#8b939b', '#1f5a78', 0.8, 0.104)
  s.look({gloss: 0.3})
  s.ruch('beben', 0, p[1], 0, () => {
    for (const [a, r, color] of [
      [0.3, 0.05, '#e8553a'],
      [1.9, 0.055, '#f6c915'],
      [3.4, 0.05, '#e9f8ff'],
      [4.8, 0.045, '#5ab0c4']
    ] as const)
      flat(s, f, circle(r * 0.62, 6, Math.cos(a) * 0.055, Math.sin(a) * 0.055, a), color, 0.0415, 0.5)
  })
  for (const [a, b, r] of [
    [-0.05, -0.06, 0.03],
    [0, -0.075, 0.034],
    [0.05, -0.062, 0.028]
  ] as const)
    flat(s, f, circle(r, 7, a, b), '#ffffff', 0.043, 0.6)
  s.drobne(() => {
    slat(s, f, 0.122, 0, 0.018, 0.05, 0.048, '#5a5e67')
    // Pokrętła programów nad drzwiczkami
    const g = hull.onNose(end, 0, 4.4)
    for (const a of [-0.07, 0, 0.07]) drum(s, {...g, o: place(g, a, 0)}, 0.018, 0.018, 7, '#5ab0c4', '#f4fbff')
  })
  const q = hull.noseAt(end, 0, 1.2)
  headlight(s, [q[0] - end * 0.004, q[1], 0.09], [end, 0.05, 0], 0.028, end)
  headlight(s, [q[0] - end * 0.004, q[1], -0.09], [end, 0.05, 0], 0.028, end)
  s.look({gloss: 0.55})
}

/** 105Na i rodzina: pudełko po butach na kołach */
export function boxTram(p: Part): Bryla {
  const s = new Bryla()
  paintLook(s)
  const {c, look, v} = p
  const nose = look.nose === 'plaski' ? PLASKI : look.nose === 'skosny' ? POCHYLY : NISKI_OPLY
  const hull = hullOf(s, p, TRAMWAJ_KANCIASTY, nose, 0.026)
  hull.skin(skinOf(p, hull, {mask: false}))
  decorate(p, hull)
  const {belt, top, eave} = LV
  const aquarium = v.id === 'warszawa-105n'
  const l = hull.front - hull.rear
  const low = look.pattern === 'dol' ? c.accent : c.body
  trims(hull, c.roof, shade(low, 0.55))
  ribs(hull, [1.15, 1.42], shade(low, 0.88), 0.007, 0.005)
  const doors = p.n > 1 ? [hull.rear + l * 0.24, hull.rear + l * 0.76] : [hull.rear + l * 0.14, hull.rear + l * 0.5, hull.rear + l * 0.87]
  const leaf = look.pattern === 'okna' ? shade(c.body, 0.82) : look.pattern === 'dol' ? shade(c.body, 0.9) : shade(c.body, 0.78)
  for (const x of doors) door(hull, x, 0.17, leaf, {s0: 0.5, s1: top + 0.1})
  windows(hull, hull.rear + 0.02, hull.front - 0.02, doors, 0.19, {
    pane: 0.16,
    gap: 0.026,
    s0: aquarium ? belt - 0.12 : belt + 0.08,
    color: glassFor(look.pattern),
    frame: '#3a3d45',
    seed: seedOf(p)
  })
  const q = hull.rings(1)
  for (const end of cabs(p)) {
    const s0 = belt + (aquarium ? -0.12 : 0.02)
    if (q > 2) windscreen(hull, end, 1.95, s0, top + 0.05, {mask: '#1a1d23', inset: 0.08})
    else {
      windscreen(hull, end, 0.98, s0, top + 0.02, {mask: '#1a1d23', inset: 0.05})
      s.as({gloss: 0.92}, () => hull.noseRect(end, 1.12, 1.9, belt + 0.1, top - 0.08, GLASS, {lift: 0.006, glow: 0.11}))
    }
    hull.noseRect(end, 0, 0.78, top + 0.14, eave - 0.02, '#121419', {lift: 0.007})
    s.drobne(() => {
      const f = hull.onNose(end, 0, (top + eave) / 2 + 0.05)
      rim(s, f, 0, 0, 0.24, 0.036, 0.007, 0.012, '#3a3d45')
    })
    const f = hull.onNose(end, 0, (top + eave) / 2 + 0.06)
    tabliczka(s, {f, h: 0.034, w: 0.2, color: '#ffc23a', neon: 0.5, lift: 0.011, bold: 1.3, co: 'cel'}, look.sign?.slice(0, 7) ?? '')
    // Gumowy zderzak na całą szerokość, a w nim hak
    s.as({gloss: 0.15}, () => hull.noseRect(end, 0, q - 0.04, 0.35, 0.98, '#24262c', {lift: 0.02}))
    hull.noseRect(end, 0, 0.9, 0.02, 0.3, shade(c.front, 0.55), {lift: 0.006})
    if (v.id === 'tramwaj-dzialkowy') {
      const mood = moodOf(v.id)
      eyes(hull, end, mood, {z: 0.145, s: 1.5, r: 0.042, lid: shade(c.front, 0.8)})
      mouth(hull, end, mood, {s: 1.2, z: 0.1, tall: 0.45})
      tailLamps(hull, end, 0.19, 1.2, 0.016)
    } else lamps(hull, end, {z: 0.148, s: 1.42, r: 0.034, dz: -0.066})
    lineNumber(s, p, [end * (p.h - (look.nose === 'plaski' ? 0.075 : 0.16)), hull.roof - 0.012, 0], end, 0.09)
    mirror(s, end * (p.h - 0.03), 0.43, 0.228, end, '#2b2d34')
    lifeguard(s, hull.noseAt(end, 0, 0.3)[0], end, 0.36)
  }
  const at = p.n > 1 ? [p.cabFront ? p.h - 0.32 : p.h - 0.2, p.cabRear ? 0.32 - p.h : 0.2 - p.h] : [p.h - 0.32, 0.32 - p.h]
  for (const x of at) bogie(s, x, {r: 0.06, base: 0.18, z: 0.205})
  belly(s, Math.min(...at) + 0.17, Math.max(...at) - 0.17, 0.09, seedOf(p), {z: 0.19, low: 0.035})
  const y = hull.roof
  const light = shade(c.roof, 1.3)
  if (carriesPantograph(p)) {
    pantograph(s, p.n > 1 ? 0 : 0.08, y, 'romb')
    roofBox(s, -0.33, y, 0.26, 0.04, 0.24, light)
    roofCable(s, -0.2, 0.0, y, 0.1)
  } else for (const x of [-0.25, 0.15]) roofBox(s, x, y, 0.22, 0.034, 0.2, light)
  if (p.n === 1) vent(s, 0.42, y, 0, light)
  if (has(p, 'graffiti')) {
    graffiti(hull, -0.02, 1, 0)
    graffiti(hull, 0.06, -1, 3)
  }
  joints(s, p, 0.1, 0.52)
  if (v.id === 'tramwaj-szlifierka') grinder(s, hull)
  return s
}

/** Niskopodłogowy wąż: szyby prawie do ziemi, wszystko ciężkie na dachu */
export function lowTram(p: Part): Bryla {
  const s = new Bryla()
  paintLook(s)
  s.look({gloss: 0.7})
  const {c, look, v} = p
  const nose = look.nose === 'szpic' ? NISKI_SZPIC : look.nose === 'oply' ? NISKI_OPLY : NISKI_SKOSNY
  const comic = has(p, 'wasy') || !v.model
  const hull = hullOf(s, p, TRAMWAJ_NISKI, nose, comic ? 0.04 : 0.01)
  hull.skin(skinOf(p, hull, {mask: look.pattern !== 'dol'}))
  decorate(p, hull)
  const {belt, top} = LV
  trims(hull, c.roof, '#2b2e35')
  // W długich wagonach co drugi człon wisi między sąsiadami i nie ma kół
  const hanging = p.n >= 5 && p.i % 2 === 1
  if (look.pattern !== 'okna') s.as({gloss: 0.85}, () => hull.rect(hull.rear, hull.front, belt + 0.02, top, '#171b21', {lift: 0.0045}))
  const mid = (hull.front + hull.rear) / 2
  const doors = p.n === 1 ? [mid - 0.24, mid + 0.24] : p.n >= 5 && !hanging && !p.cabFront && !p.cabRear ? [] : [mid]
  windows(hull, hull.rear, hull.front, doors, 0.22, {
    pane: 0.24,
    gap: 0.016,
    s0: belt - (hanging ? 0.15 : 0) + 0.1,
    s1: top - 0.1,
    color: glassFor('okna'),
    seed: seedOf(p)
  })
  const leaf = look.pattern === 'okna' ? c.accent : c.front === c.body ? c.accent : c.front
  for (const x of doors) door(hull, x, 0.21, leaf, {s0: 0.25, s1: top + 0.12, low: 1.05, high: top, glass: glassFor('okna')})
  // Cienka linia światła pod oknami; nocą ciągnie się przez cały tramwaj
  s.as({neon: 0.4}, () =>
    both(side => slat(s, hull.onSide(mid, top + 0.5, side), 0, 0, (hull.front - hull.rear) * 0.92, 0.005, 0.004, shade(c.accent, 1.3)))
  )
  for (const end of cabs(p)) {
    windscreen(hull, end, 1.98, belt - 0.12, top + 0.28, {mask: '#12161b', inset: 0.13})
    s.as({gloss: 0.92}, () => hull.noseRect(end, 2.1, 2.9, belt + 0.1, top - 0.05, GLASS, {lift: 0.006, glow: 0.11}))
    // Z fabryki ma tylko numer na dachu, a kierunek zapala się dopiero z kursem
    const f = hull.onNose(end, 0, top + 0.14)
    tabliczka(s, {f, h: 0.026, w: 0.19, color: '#ffc23a', neon: 0.5, lift: 0.012, bold: 1.2, co: 'cel'}, '')
    if (comic) {
      const mood = moodOf(v.id)
      eyes(hull, end, mood, {z: 0.115, s: 1.45, r: 0.046, lid: shade(c.front, 0.8), up: 0.25})
      tailLamps(hull, end, 0.17, 1.3, 0.015)
      if (has(p, 'wasy')) moustache(s, hull.noseAt(end, 0, 1.05), end, 0.17, against(c.front, '#4a2c1c', '#f3ead6'))
      else mouth(hull, end, mood, {s: 0.8, z: 0.13, tall: 0.9})
    } else {
      s.as({gloss: 0.85}, () =>
        hull.nose(
          end,
          [
            [0.62, 1.05],
            [2.02, 1.12],
            [2.35, 1.8],
            [0.85, 1.52]
          ],
          '#14181d',
          {lift: 0.005}
        )
      )
      strip(hull, end, [
        [0.86, 1.25],
        [1.85, 1.32],
        [2.12, 1.68],
        [1.0, 1.46]
      ])
      strip(
        hull,
        end,
        [
          [0.74, 1.1],
          [1.84, 1.16],
          [1.86, 1.25],
          [0.8, 1.19]
        ],
        true
      )
    }
    lineNumber(s, p, [end * p.h - end * (nose.length * 0.62 + 0.03), hull.roof - 0.03, 0], end, 0.09)
    // Dzielony zderzak, który się podnosi, gdy trzeba sprzęgu
    s.as({gloss: 0.2}, () => hull.noseRect(end, 0, 2.6, 0.1, 0.7, '#22252b', {lift: 0.008}))
    s.drobne(() => {
      const f = hull.onNose(end, 0, 0.9)
      slat(s, f, 0, 0, 0.09, 0.012, 0.007, '#d9dde2')
    })
    mirror(s, hull.noseAt(end, 0.18, 2.6)[0], 0.41, 0.222, end, shade(c.front, 0.6))
  }
  if (!hanging) bogie(s, p.cabFront ? -0.08 : p.cabRear ? 0.08 : 0, {r: 0.055, base: 0.22, z: 0.2, modern: true})
  if (p.n === 1 || (!hanging && p.h > 0.62)) bogie(s, p.cabFront ? -p.h + 0.3 : p.h - 0.3, {r: 0.055, base: 0.18, z: 0.2, modern: true})
  if (hanging) belly(s, hull.rear + 0.04, hull.front - 0.04, 0.06, seedOf(p), {z: 0.19, low: 0.022})
  // Fartuch z wycięciem na koła: błotnik nad wózkiem
  const y = hull.roof
  const light = shade(c.roof, 1.25)
  if (carriesPantograph(p)) {
    pantograph(s, 0, y, 'polowka', {color: '#8f959e'})
    if (p.h > 0.52) roofBox(s, 0.32, y, 0.2, 0.045, 0.29, light)
    roofCable(s, -p.h * 0.7, -0.14, y, 0.11, '#d8322a')
  } else if (has(p, 'klimatyzator') && (p.cabFront || p.cabRear || p.n < 4)) {
    cooler(s, p.cabFront ? -0.16 : 0.16, y, '#dfe2e5', {w: 0.3, d: 0.27, h: 0.045})
  } else {
    roofBox(s, 0, y, p.h * 1.05, 0.046, 0.3, light)
    roofCable(s, -p.h * 0.75, p.h * 0.75, y, 0.165, '#d8322a')
  }
  if (has(p, 'reklama')) {
    // Reklama na całą burtę: słońce i coś do jedzenia
    hull.rect(hull.rear + 0.02, hull.front - 0.02, 0.5, 1.9, '#ffd23a', {lift: 0.0052, only: 1})
    hull.rect(hull.rear + 0.02, hull.front - 0.02, 0.5, 1.9, '#ff7aa8', {lift: 0.0052, only: -1})
    s.drobne(() =>
      both(side => {
        const f = hull.onSide(p.i % 2 ? 0.28 * side : -0.28 * side, 1.4, side)
        flat(s, f, circle(0.046, 10), side > 0 ? '#e8553a' : '#fff3cf', 0.0085)
        flat(s, f, circle(0.024, 7), side > 0 ? '#ffb23a' : '#e8553a', 0.0095)
      })
    )
  }
  joints(s, p, 0.07, 0.535)
  return s
}

/** Piętrus: Balonik, Ding Ding i Bar Mleczny */
export function deckTram(p: Part): Bryla {
  const s = new Bryla()
  paintLook(s)
  s.look({gloss: 0.62})
  const {c, look, v} = p
  const round = look.nose === 'oply'
  const narrow = PIETRO.map(([z, y]) => [z * 0.92, y] as const)
  const ends = round ? PIETRO_OPLY : PIETRO_PLASKI
  const hull = new Hull(s, narrow, LV_PIETRO, -p.h + 0.036, p.h - 0.036, ends, ends)
  hull.skin(skinOf(p, hull, {mask: false}))
  decorate(p, hull)
  const l = hull.front - hull.rear
  const mid = (hull.front + hull.rear) / 2
  both(side => {
    slat(s, hull.onSide(mid, 6.96, side), 0, 0, l, 0.012, 0.011, shade(c.roof, 0.85), shade(c.roof, 1.2))
    for (const k of [1.86, 3.12, 3.9]) slat(s, hull.onSide(mid, k, side), 0, 0, l, 0.008, 0.007, '#e8c987')
  })
  const doors = round ? [mid] : [hull.rear + 0.1, hull.front - 0.1]
  const leaf = c.accent === c.body ? c.front : c.accent
  for (const x of doors) door(hull, x, 0.15, leaf, {s0: 0.45, s1: 3.05, low: 1.75, high: 2.95})
  const style = {pane: 0.13, gap: 0.03, color: GLASS, frame: round ? '#cfd4da' : '#9a6a3c', seed: seedOf(p)}
  windows(hull, hull.rear + 0.01, hull.front - 0.01, doors, 0.17, {...style, s0: 2.12, s1: 2.92})
  windows(hull, hull.rear + 0.01, hull.front - 0.01, [], 0, {...style, s0: 4.1, s1: 4.88})
  for (const end of [1, -1] as const) {
    if (round) {
      windscreen(hull, end, 1.95, 2.02, 3, {mask: '#1a1d23', inset: 0.09})
      windscreen(hull, end, 1.95, 4.02, 5, {mask: '#1a1d23', inset: 0.09, driver: false, wipers: false})
    } else {
      for (const z of [-0.105, 0.105]) {
        cabWindow(hull, end, z, 2.1, 2.94, 0.17, {frame: '#9a6a3c', driver: end > 0 === z > 0, wiper: z > 0 ? -1 : 1})
        cabWindow(hull, end, z, 4.1, 4.88, 0.17, {frame: '#9a6a3c', wiper: 0})
      }
    }
    const at = hull.noseAt(end, 0, 1.45)
    lantern(s, [at[0] - end * 0.002, at[1], 0], end, 0.042, '#e0b23a')
    tailLamps(hull, end, 0.15, 1.3, 0.018)
    // Skrzynka z nazwą trasy
    const f = hull.onNose(end, 0, 3.5)
    pane(s, f, 0, 0, 0.27, 0.06, '#1a1c20', 0.006)
    s.drobne(() => rim(s, f, 0, 0, 0.27, 0.06, 0.008, 0.012, '#e8c987'))
    tabliczka(s, {f, h: 0.044, w: 0.24, color: '#ffc23a', neon: 0.4, lift: 0.008, bold: 1.2}, look.sign ?? '')
    s.as({gloss: 0.2}, () => hull.noseRect(end, 0, round ? 1.98 : 0.98, 0.1, 0.7, '#33363e', {lift: 0.012}))
    lifeguard(s, hull.noseAt(end, 0, 0.3)[0], end, 0.34)
  }
  if (p.h > 0.55) {
    for (const x of [p.h - 0.34, 0.34 - p.h]) bogie(s, x, {base: 0.18, r: 0.062, z: 0.205})
    belly(s, 0.52 - p.h, p.h - 0.52, 0.08, seedOf(p), {z: 0.18, low: 0.035})
  } else {
    for (const x of [0.17, -0.17]) axle(s, x, {r: 0.066, n: 11})
    truck(s, 0.17)
  }
  const y = hull.roof
  if (has(p, 'pantograf')) pantograph(s, 0, y - 0.006, 'romb', {top: y + 0.066, folded: true})
  else {
    s.cylinder(0.1, y - 0.01, 0, 0.05, 0.03, FRAME, {sides: 7})
    beam(s, [0.1, y + 0.02, 0], [-0.28, y + 0.056, 0], 0.018, '#4a3a2c', 4)
  }
  for (const x of [-0.3, 0.3]) vent(s, x * p.h * 1.7, y - 0.012, 0, shade(c.roof, 1.2))
  if (has(p, 'komin')) exhaust(s, -p.h * 0.62, y - 0.02, 0.07, 0.09, 0.026, '#8b919b', 'kuchnia')
  if (has(p, 'dzwonek')) bell(s, hull.front - 0.03, y - 0.03, 0.08)
  if (has(p, 'reklama')) {
    both(side => {
      const f = hull.onSide(0, 3.5, side)
      pane(s, f, 0, 0, 0.6, 0.09, side > 0 ? '#ffd23a' : '#ff7aa8', 0.0075)
      s.drobne(() => write(s, f, side > 0 ? 'DIM SUM' : 'NOODLE', 0.06, '#c8232b', {lift: 0.01, bold: 1.5}))
    })
  }
  if (v.id === 'tramwaj-barowy') {
    // Menu na burcie i zasłonki
    s.drobne(() =>
      both(side => {
        const f = hull.onSide(0.02, 3.5, side)
        pane(s, f, 0, 0, 0.62, 0.085, '#2f6fa0', 0.008)
        write(s, f, 'BAR MLECZNY', 0.05, '#ffffff', {lift: 0.0105, bold: 1.4})
      })
    )
  }
  plate(s, -p.h + 0.034, -1, -0.02, 0.02, 0.2, 0.21, '#e8c987')
  return s
}
