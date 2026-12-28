import {FLOOR} from '../../../../shared/skala.ts'
import {shade} from '../../kit.ts'
import {
  ac,
  antenna,
  balcony,
  bays,
  bench,
  dish,
  dumpsters,
  figure,
  flagpole,
  flowers,
  glass,
  globe,
  hedge,
  laundry,
  lawn,
  letters,
  neon,
  nth,
  on,
  pane,
  parked,
  patch,
  paving,
  plate,
  shell,
  shine,
  sign,
  slab,
  solar,
  spire,
  T,
  table,
  tank,
  wall,
  wallOf
} from '../miasto/klocki.ts'
import {beam} from '../tools.ts'
import {
  attyka,
  boki,
  bryla,
  drzewko,
  kepa,
  kolo,
  lukowe,
  odmiany,
  opona,
  pietra,
  type Plan,
  plyta,
  prostokat,
  scianyPlanu,
  sciety,
  wejscie
} from './czesci.ts'

// Duże domy: blok, loft, tarasy, zamek na kredyt i falowiec dłuższy niż kolejka w poniedziałek

/** Loft w fabryce: maszyny wywieziono, przeciąg zostawiono i wpisano do ceny */
export const loftfabryka = odmiany(2, (s, v, random) => {
  paving(s, 0, 0, 1.99, 1.99, 0.33, '#a8a097', 0)
  const brick = nth(['#a5503a', '#8f4a38'], v)
  const trim = '#d9b89a'
  const [x, z, w, d] = [0.3, -0.36, 1.3, 1.14]
  const n = 4
  const step = 0.5
  const h = 0.06 + n * step
  shell(s, x, 0, z, w, h, d, brick)
  for (const [i, q] of boki(x, z, w, d).entries()) {
    const wide = i % 2 ? d : w
    const cols = i % 2 ? 3 : 4
    for (let k = 0; k <= cols; k++) slab(s, q, (k / cols - 0.5) * (wide - 0.05), 0, 0.07, h, 0.03, shade(brick, 0.88), {bottom: false})
    for (let r = 0; r < n; r++) {
      for (let k = 0; k < cols; k++) {
        if (!i && !r && k === 1) continue
        lukowe(s, q, ((k + 0.5) / cols - 0.5) * (wide - 0.05), 0.1 + r * step, 0.2, 0.22, '#33363f', random, 0.75)
      }
      slab(s, q, 0, r * step + 0.03, wide, 0.025, 0.036, trim, {bottom: false})
    }
    slab(s, q, 0, h - 0.06, wide + 0.05, 0.08, 0.055, trim)
  }
  attyka(s, prostokat(w, d, x, z), h, shade(brick, 0.9), {h: 0.1})
  // Szklana nadbudówka, w której mieszka właściciel wszystkiego
  glass(s, q => shell(q, x + 0.1, h, z - 0.1, 0.8, 0.38, 0.62, '#8fb6c4', undefined))
  for (const [i, q] of boki(x + 0.1, z - 0.1, 0.8, 0.62, h).entries())
    for (let k = 0; k <= 4; k++) slab(s, q, (k / 4 - 0.5) * (i % 2 ? 0.62 : 0.8), 0, 0.022, 0.38, 0.012, '#33363f', {bottom: false})
  s.box(x + 0.1, h + 0.38, z - 0.1, 0.92, 0.04, 0.74, '#33363f', {bottom: true})
  tank(s, x - 0.44, h + 0.02, z + 0.3, 0.15, 0.46, '#8a6a4a')
  for (const px of [0.5, 0.75]) kepa(s, px + 0.05, h + 0.02, 0.1, 0.08, Math.round(px * 10))
  // Hala z dachem w zęby
  const [hx, hw] = [-0.66, 0.62]
  shell(s, hx, 0, z, hw, 0.6, d, shade(brick, 1.1))
  for (let i = 0; i < 3; i++) {
    const [f, b] = [z + d / 2 - (i * d) / 3, z + d / 2 - ((i + 1) * d) / 3]
    const [l, r] = [hx - hw / 2, hx + hw / 2]
    glass(s, q => q.quad([l, 0.6, f], [r, 0.6, f], [r, 0.86, f], [l, 0.86, f], '#9cc4d0', 1))
    s.quad([l, 0.86, f], [r, 0.86, f], [r, 0.6, b], [l, 0.6, b], '#6f737c')
    s.tri([r, 0.6, f], [r, 0.6, b], [r, 0.86, f], brick).tri([l, 0.6, b], [l, 0.6, f], [l, 0.86, f], brick)
  }
  const g = wallOf(hx, z, hw, d, 0)
  slab(s, g, 0, 0, 0.44, 0.48, 0.02, '#4f7a72', {bottom: false})
  glass(s, q => plate(q, g, 0, 0.26, 0.36, 0.17, '#9cc4d0', 0.024, 1))
  sign(s, g, nth(['KAWA', 'JOGA'], v), 0, 0.6, 0.1, '#26262e', '#ffd27a', {neon: 1})
  // Komin z pionowym napisem, żeby było wiadomo, za co się płaci
  bryla(
    s,
    [
      {plan: kolo(8, 0.15, -0.84, -0.86), y: 0},
      {plan: kolo(8, 0.105, -0.84, -0.86), y: 3.1}
    ],
    (i, k) => shade(brick, 0.92 + (k % 2) * 0.12)
  )
  for (const y of [2.86, 3.08]) s.cylinder(-0.84, y, -0.86, 0.13, 0.05, trim, {sides: 8, turn: Math.PI / 8})
  for (const [i, c] of [...'LOFT'].entries())
    letters(s, wall(-0.84, -0.72 + i * -0.004, 0), c, 0, 2.6 - i * 0.24, 0.18, T.biel, {bold: 1.6})
  const f = wallOf(x, z, w, d, 0)
  wejscie(s, f, '#33363f', {a: -0.157, wide: 0.26, h: 0.48, deep: 0.16, hol: false})
  // Podwórko: lampki, kontener z burgerem i rowery bez przerzutek
  for (const px of [-0.4, 0.86]) s.box(px, 0, 0.62, 0.03, 0.6, 0.03, '#33363f')
  s.tube(
    [
      [-0.4, 0.58, 0.62],
      [0.23, 0.46, 0.62],
      [0.86, 0.58, 0.62]
    ],
    0.005,
    '#26262e',
    {sides: 3, caps: false}
  )
  neon(s, q => {
    for (let i = 0; i < 8; i++) {
      const t = (i + 0.5) / 8
      q.box(-0.4 + 1.26 * t, 0.42 + (t * 2 - 1) ** 2 * 0.12, 0.62, 0.028, 0.032, 0.028, '#ffd27a', {bottom: true})
    }
  })
  s.box(-0.62, 0, 0.62, 0.6, 0.34, 0.3, '#c9502f', {top: '#a8432a'})
  s.as({season: 'czysty'}, q => plate(q, wall(-0.62, 0.77, 0), 0, 0.15, 0.4, 0.15, '#ffcf8a', 0.006, 1))
  slab(s, wall(-0.62, 0.77, 0), 0, 0.32, 0.44, 0.02, 0.12, '#f2eee4')
  for (const px of [0, 0.36]) table(s, px, 0.76, T.drewnoJ)
  figure(s, -0.58, 0.9, 0.33, '#5a7f5a', {hair: '#33343c'})
  figure(s, 0.2, 0.84, 0.33, '#d3a549', {hair: '#c98a3f'})
  drzewko(s, 0.84, 0.82, 0.72, 4)
  opona(s, 0.58, 0, 0.9)
  shine(shine(s, 0.1, 0.5, 1.4, '#ffcf90', 1.1), -0.62, 0.7, 1, '#ffb060', 0.9)
})

/** Blok z wielkiej płyty: jedenaście pięter, dwie windy, jedna jeździ */
export const plytak = odmiany(3, (s, v, random) => {
  lawn(s, 0, 0, 1.99, 1.99)
  const [base, a, b] = nth(
    [
      ['#c9c6be', '#aeb0b2', '#8f9398'],
      ['#efe6d2', '#e0a86a', '#7fa3b5'],
      ['#e6e8e0', '#8fb58a', '#e2c45a']
    ] as const,
    v
  )
  const [n, w, d, z] = [11, 1.84, 0.66, -0.56]
  const y0 = 0.2
  const h = y0 + n * FLOOR
  shell(s, 0, 0, z, w, y0, d, '#8f8a84')
  pietra(s, prostokat(w, d, 0, z), y0, n, {mur: base, szklo: T.szyba, co: 0.23, okno: 0.56, wys: 0.52, lit: 0.62, bez: [0]}, random)
  const f = wallOf(0, z, w, d, 0, y0)
  // Cztery pionowe pasy: okna, loggie, klatka schodowa
  const cw = w / 8
  for (let c = 0; c < 8; c++) {
    const at = (c - 3.5) * cw
    const loggia = c === 1 || c === 3 || c === 4 || c === 6
    const klatka = c === 2 || c === 5
    if (loggia) plate(s, f, at, 0, cw - 0.012, n * FLOOR, shade(c % 3 ? a : b, 1), 0.003)
    if (klatka) slab(s, f, at, 0, cw * 0.86, n * FLOOR + 0.12, 0.04, shade(base, 0.9), {bottom: false})
    for (let r = 0; r < n; r++) {
      const y = r * FLOOR
      if (klatka) pane(s, {...f, z: f.z + 0.04}, at, y + 0.02, 0.1, 0.2, random, {lit: 0.45})
      else pane(s, f, at, y + 0.11, loggia ? 0.12 : 0.14, 0.22, random, {frame: T.biel, lit: 0.65})
      if (!loggia) continue
      // Loggia każdego lokatora wygląda inaczej, choć spółdzielnia zabrania
      const kind = Math.floor(random() * 7)
      slab(s, f, at, y - 0.02, cw - 0.02, 0.03, 0.12, '#b9b5ac')
      if (kind === 0) {
        slab(s, f, at, y + 0.01, cw - 0.02, 0.37, 0.115, nth([a, '#f2eee4', b], r + c), {bottom: false})
        glass(s, q => plate(q, f, at, y + 0.15, cw - 0.05, 0.18, T.szyba, 0.12, random() < 0.6 ? 1 : 0))
      } else {
        slab(s, f, at, y + 0.01, cw - 0.02, 0.13, 0.014, nth([b, a, '#f2eee4'], r * 2 + c), {from: 0.105})
        if (kind === 1) dish(s, ...on(f, at + 0.05, y + 0.2, 0.16), 0.06)
        else if (kind === 2) plate(s, f, at, y - 0.02, 0.12, 0.15, nth(['#c9574b', '#6f93b8', '#e3c055'], r + c), 0.124)
        else if (kind === 3) kepa(s, ...on(f, at, y + 0.1, 0.08), 0.045, r + c)
      }
    }
  }
  // Szwy między płytami: najcieplejsze miejsce w bloku
  for (let r = 0; r <= n; r++)
    for (const [i, q] of boki(0, z, w, d, y0).entries()) plate(s, q, 0, r * FLOOR - 0.006, i % 2 ? d : w, 0.012, shade(base, 0.72), 0.0045)
  for (const k of [1, 3] as const) {
    const q = wallOf(0, z, w, d, k, y0)
    plate(s, q, 0, n * FLOOR - 1.05, 0.52, 0.92, a, 0.006)
    letters(s, q, nth(['7B', '12', '4A'], v), 0, n * FLOOR - 0.6, 0.42, T.biel, {bold: 1.5, out: 0.012})
  }
  attyka(s, prostokat(w + 0.03, d + 0.03, 0, z), h, shade(base, 0.86), {h: 0.09})
  for (const c of [2, 5]) {
    const x = (c - 3.5) * cw
    s.box(x, h, z - 0.04, 0.3, 0.26, 0.34, shade(base, 0.92), {top: '#66656c'})
    antenna(s, x + 0.08, h + 0.26, z, 0.42)
    wejscie(s, wall(x, z + d / 2 + 0.04, 0), nth(['#a8433a', '#3f6a8a'], c), {wide: 0.26, h: 0.44, deep: 0.17, hol: false})
  }
  ac(s, 0, h + 0.012, z, 0.2)
  // Osiedle: parking, trzepak, dywan i mecz na trzech
  const fz = z + d / 2
  patch(s, 0, fz + 0.17, 1.98, 0.16, T.plyta, 1)
  bays(s, 0.44, 0.52, 4, 0.24, 0.5, random, 0.75)
  patch(s, 0.44, 0.88, 1.06, 0.2, '#6d6f78', 1)
  for (const k of [-0.16, 0.16]) s.box(-0.62 + k, 0, 0.32, 0.02, 0.32, 0.02, T.czerwien)
  s.box(-0.62, 0.31, 0.32, 0.34, 0.02, 0.02, T.czerwien, {bottom: true})
  plate(s, wall(-0.6, 0.334, 0), 0, 0.1, 0.19, 0.23, '#a8433a')
  plate(s, wall(-0.6, 0.306, Math.PI), 0, 0.1, 0.19, 0.23, '#8f3a32')
  drzewko(s, -0.84, 0.58, 0.95, 4)
  drzewko(s, -0.36, 0.78, 0.8, 7)
  drzewko(s, -0.86, 0.02, 0.75, 9)
  bench(s, -0.6, 0.62, 0)
  figure(s, -0.56, 0.64, 0.31, '#8a5a7a', {y: 0.05, hair: '#cfd0cc'})
  figure(s, -0.2, 0.42, 0.33, '#4f7390')
  dumpsters(s, 0.78, 0.13, 3)
  hedge(s, -0.95, 0.94, -0.2, 0.94, 0.14)
  shine(shine(s, -0.35, 0.05, 1.1, '#ffc98a', 0.8), 0.35, 0.05, 1.1, '#ffc98a', 0.8)
})

/** Apartamentowiec z ogrodami: na każdym tarasie las i jeden jeż z meldunkiem */
export const ogrodowiec = odmiany(2, (s, v, random) => {
  paving(s, 0, 0, 1.99, 1.99, 0.33, '#c9c4b8', 0)
  const white = nth(['#f1ede4', '#e4d8c4'], v)
  const wood = nth(['#b07f4a', '#6f5a4a'], v)
  let y = 0
  for (let k = 0; k < 5; k++) {
    const [w, d] = [1.78 - k * 0.24, 1.42 - k * 0.2]
    const [x, z] = [(v ? 1 : -1) * k * 0.09, -0.24 - k * 0.08]
    const n = k === 4 ? 1 : 2
    const plan = sciety(w - 0.14, d - 0.14, 0.12, x, z)
    y = pietra(s, plan, y, n, {mur: wood, szklo: ['#7fa9b8', '#6f98a8'], co: 0.24, okno: 0.82, wys: 0.78, lit: 0.6}, random)
    // Falujące płyty balkonów wystają na każdym piętrze, a donice idą po krawędzi
    for (let r = 0; r < n; r++) {
      const py = y - r * FLOOR - 0.03
      plyta(s, sciety(w, d, 0.18, x, z), py, 0.05, white, r ? '#d9cfbd' : '#8fae5a')
      if (!r) continue
      for (const [i, {w: q, wide}] of scianyPlanu(sciety(w, d, 0.18, x, z), py + 0.05).entries())
        glass(s, g => plate(g, q, 0, 0, wide, 0.11, i % 2 ? '#a9cdd8' : '#b8d8e0', -0.012, 0))
    }
    for (let i = 0; i < 9 - k; i++) {
      const {w: q, wide} = scianyPlanu(sciety(w, d, 0.18, x, z), y + 0.02)[i % 8]!
      const [px, py, pz] = on(q, (random() - 0.5) * wide * 0.75, 0, -0.09)
      if (i % 3 === 1) drzewko(s, px, pz, 0.34 + random() * 0.14, i + k * 3, py)
      else kepa(s, px, py, pz, 0.075 + random() * 0.03, i + k * 5)
    }
  }
  const [tx, tz] = [(v ? 1 : -1) * 0.36, -0.56]
  s.box(tx, y + 0.02, tz, 0.3, 0.2, 0.24, wood, {top: white})
  solar(s, tx, y + 0.24, tz, 0.26, 1)
  // Pnącza schodzą od dachu po same skrzynki na listy
  s.as({season: 'lisc', hue: 5, sway: 0.15}, q => {
    for (let i = 0; i < 12; i++) {
      const {w: side, wide} = scianyPlanu(sciety(1.78, 1.42, 0.18, 0, -0.24), 0)[(i * 3) % 8]!
      const top = 0.8
      const l = 0.2 + random() * 0.35
      plate(q, side, (random() - 0.5) * wide * 0.8, top - l, 0.07 + random() * 0.05, l, nth(['#5f9636', '#4f8a3a', '#6fa53c'], i), 0.012)
    }
  })
  const f = wallOf(0, -0.24, 1.64, 1.28, 0)
  wejscie(s, f, '#33363f', {wide: 0.5, deep: 0.2, napis: 'OGRÓD', litery: '#bff08a'})
  for (const x of [-0.72, -0.4, 0.4, 0.72]) {
    s.box(x, 0, 0.78, 0.24, 0.09, 0.24, T.grafit, {top: T.ziemia})
    drzewko(s, x, 0.78, 0.74, Math.round(x * 11) + 20, 0.06)
  }
  bench(s, 0, 0.84, 0)
  figure(s, 0.18, 0.62, 0.33, '#6f8f5a', {hair: '#5a3f2c'})
  // Jeż: najmniejszy lokator, największa kaucja
  s.ico(-0.16, 0.035, 0.62, 0.04, ['#6a5240', '#7a6250'], {squash: 0.8, jag: 0.25, seed: 3}).box(
    -0.12,
    0.02,
    0.62,
    0.02,
    0.02,
    0.022,
    '#d9b48a'
  )
  globe(s, -0.2, 0.9, 0.42)
  globe(s, 0.2, 0.9, 0.42)
  shine(s, 0, 0.6, 1.8, '#ffe0b0', 1.1)
})

/** Zamek dewelopera: baszty M2, lochy jako miejsca postojowe i fosa w cenie czynszu */
export const zamekdewelopera = odmiany(2, (s, v, random) => {
  lawn(s, 0, 0, 2.99, 2.99, '#7fae45')
  const stone = nth(['#d9ccb0', '#c3bfb8'], v)
  const roof = nth(['#a8472f', '#3f5f7a'], v)
  // Fosa i wyspa
  s.as({gloss: 0.9, season: 'czysty'}, q => plyta(q, sciety(2.84, 2.6, 0.4, 0, -0.14), 0, 0.02, '#3f8fa8'))
  plyta(s, sciety(2.5, 2.24, 0.34, 0, -0.16), 0, 0.12, '#8f8a80', '#a5a58a')
  const okna = {mur: stone, szklo: T.szyba, co: 0.24, okno: 0.46, wys: 0.56, lit: 0.65}
  const blanki = (plan: Plan, y: number): void => {
    plyta(s, plan, y, 0.07, shade(stone, 1.06))
    for (const {w, wide} of scianyPlanu(plan, y + 0.07)) {
      const n = Math.max(1, Math.round(wide / 0.16))
      for (let i = 0; i < n; i++)
        slab(s, w, ((i + 0.5) / n - 0.5) * wide, 0, (wide / n) * 0.55, 0.08, 0.05, shade(stone, 1.1), {from: -0.05, bottom: false})
    }
  }
  // Mury mieszkalne dookoła dziedzińca
  for (const [x, z, w, d, bez] of [
    [-0.96, -0.2, 0.36, 1.6, [0, 2]],
    [0.96, -0.2, 0.36, 1.6, [0, 2]],
    [0, -1, 1.7, 0.36, [1, 3]]
  ] as const) {
    const top = pietra(s, prostokat(w, d, x, z), 0.12, 3, {...okna, bez, pas: shade(stone, 0.9)}, random)
    blanki(prostokat(w + 0.05, d + 0.05, x, z), top)
  }
  for (const x of [-0.6, 0.6]) {
    const top = pietra(s, prostokat(0.56, 0.24, x, 0.62), 0.12, 2, okna, random)
    blanki(prostokat(0.6, 0.28, x, 0.62), top)
  }
  // Donżon: osiem pięter apartamentów z balkonami, bo rycerze też lubią słońce
  const keep = sciety(1.06, 0.92, 0.16, 0, -0.42)
  const top = pietra(s, keep, 0.12, 9, {...okna, mur: shade(stone, 1.05), pas: shade(stone, 0.92)}, random)
  const f = wall(0, 0.04, 0, 0.12)
  for (let r = 2; r < 9; r++)
    for (const a of [-0.24, 0.24])
      if ((r + (a > 0 ? 1 : 0)) % 2) balcony(s, f, a, r * FLOOR + 0.05, 0.24, '#33343c', {deep: 0.12, rail: 'plyta', stuff: r % 3})
  blanki(sciety(1.14, 1, 0.18, 0, -0.42), top)
  bryla(
    s,
    [
      {plan: sciety(0.86, 0.72, 0.14, 0, -0.42), y: top + 0.07},
      {plan: prostokat(0.5, 0.04, 0, -0.42).flatMap(p => [p, p]), y: top + 0.8}
    ],
    (i, k) => shade(roof, 0.92 + (k % 2) * 0.12)
  )
  // Baszty: każda wyższa od poprzedniej, bo projekt zmieniano w trakcie
  for (const [i, [x, z, n]] of (
    [
      [-0.98, 0.62, 5],
      [0.98, 0.62, 6],
      [-0.98, -1, 7],
      [0.98, -1, 5]
    ] as const
  ).entries()) {
    const y = pietra(s, kolo(8, 0.27, x, z), 0.12, n, {...okna, co: 0.3, okno: 0.4, mur: shade(stone, 0.97)}, random)
    s.cylinder(x, y, z, 0.31, 0.08, shade(stone, 1.08), {sides: 8, turn: Math.PI / 8})
    spire(s, x, y + 0.08, z, 0.36, 0.95 + (i % 2) * 0.2, roof, 8)
    beam(s, [x, y + 1, z], [x, y + 1.5 + (i % 2) * 0.2, z], 0.018, 0.018, T.biel)
    s.as({sway: 0.4, season: 'czysty'}, q => {
      const p = y + 1.44 + (i % 2) * 0.2
      const c = nth(['#c9372c', '#e0b32c'], i)
      q.tri([x, p, z], [x, p - 0.16, z], [x + 0.26, p - 0.08, z], c).tri(
        [x, p - 0.16, z],
        [x, p, z],
        [x + 0.26, p - 0.08, z],
        shade(c, 0.85)
      )
    })
  }
  // Brama z mostem zwodzonym i szlabanem na pilota
  shell(s, 0, 0.12, 0.66, 0.6, 1.1, 0.36, shade(stone, 1.04))
  blanki(prostokat(0.66, 0.42, 0, 0.66), 1.22)
  const g = wall(0, 0.84, 0, 0.12)
  lukowe(s, g, 0, 0, 0.32, 0.34, shade(stone, 0.75), random, 0)
  s.as({season: 'czysty'}, q => plate(q, g, 0, 0, 0.28, 0.4, '#3a2f2a', 0.016))
  for (let i = 0; i < 5; i++) plate(s, g, (i - 2) * 0.06, 0.2, 0.014, 0.28, '#6f6a62', 0.02)
  for (const a of [-0.2, 0.2]) pane(s, g, a, 0.64, 0.09, 0.2, random, {frame: shade(stone, 0.8), lit: 1})
  s.box(0, 0.06, 1.12, 0.36, 0.05, 0.6, '#8a6a42', {top: '#a88556', bottom: true})
  for (const m of [-0.17, 0.17]) beam(s, [m, 0.6, 0.85], [m, 0.12, 1.38], 0.014, 0.014, '#4a4a52')
  sign(s, wall(0, 0.85, 0), nth(['ZAMEK M3', 'DWÓR M4'], v), 0, 0.68, 0.085, '#26262e', '#ffd27a', {neon: 1})
  // Baner, bez którego nie ma osiedla
  slab(s, wall(-0.6, 0.76, 0), 0, 0.42, 0.5, 0.26, 0.02, '#f0bf2a')
  letters(s, wall(-0.6, 0.78, 0), 'OSTATNIE', 0, 0.61, 0.055, '#26262e', {out: 0.012, bold: 1.5})
  letters(s, wall(-0.6, 0.78, 0), 'KOMNATY', 0, 0.5, 0.055, '#c9372c', {out: 0.012, bold: 1.5})
  patch(s, 0, 1.44, 0.44, 0.1, '#b9b3a6')
  parked(s, 0.66, 1.33, 0, 13, 0.95)
  parked(s, -0.6, 1.33, 0, 2, 0.95)
  s.box(0.24, 0, 1.43, 0.05, 0.2, 0.05, '#e0b32c').box(0.04, 0.16, 1.43, 0.36, 0.022, 0.022, T.czerwien, {bottom: true})
  figure(s, 0.3, 1.3, 0.34, '#8d9bb0', {hair: '#5a626f'})
  for (const [x, z] of [
    [-1.34, 1.34],
    [1.34, 1.32],
    [1.36, -1.36],
    [-1.36, -1.36]
  ] as const)
    drzewko(s, x, z, 0.8, Math.round(x * 5 + z * 3) + 20)
  flowers(s, -1, 1.4, 0.4, 0.1, 3)
  shine(shine(s, 0, 1.2, 1.6, '#ffd08a', 1.2), 0, 0.3, 1.6, '#ffd08a', 0.8)
})

/** Falowiec: tak długi, że na jednym końcu pada, a na drugim suszy się pranie */
export const falowiec = odmiany(2, (s, v, random) => {
  lawn(s, 0, 0, 5.99, 1.99, '#83b346')
  const [base, ...tint] = nth(
    [
      ['#e9e2d2', '#7fa3b5', '#d9b27c', '#a4b89d'],
      ['#dfe3df', '#c98a6a', '#8fa9b8', '#e2c45a']
    ] as const,
    v
  )
  const n = 10
  const y0 = 0.3
  const parts = 12
  const mid = (i: number): number => -0.3 + Math.sin((i / parts) * Math.PI * 3) * 0.24
  const x = (i: number): number => -2.9 + (i / parts) * 5.8
  const deep = 0.31
  for (let i = 0; i < parts; i++) {
    const [a, b] = [mid(i), mid(i + 1)]
    const plan: Plan = [
      [x(i), a + deep],
      [x(i + 1), b + deep],
      [x(i + 1), b - deep],
      [x(i), a - deep]
    ]
    const stair = i % 3 === 1
    const c = nth(tint, i)
    s.prism([...plan], 0, y0, '#8f8a84')
    const top = pietra(
      s,
      plan,
      y0,
      n,
      {mur: base, szklo: T.szyba, co: 0.245, okno: 0.55, wys: 0.52, lit: 0.6, bez: i === 0 ? [1] : i === parts - 1 ? [3] : [1, 3]},
      random
    )
    const [front, , back] = scianyPlanu(plan, y0)
    if (stair) {
      // Klatka schodowa: szklany pion i wejście z daszkiem
      slab(s, front!.w, 0, 0, 0.2, n * FLOOR + 0.14, 0.05, c, {bottom: false})
      glass(s, q => {
        for (let r = 0; r < n; r++) plate(q, front!.w, 0, r * FLOOR + 0.06, 0.12, 0.28, '#8fb6c4', 0.055, random() < 0.5 ? 0.9 : 0)
      })
      wejscie(s, {...front!.w, y: 0}, shade(c, 0.8), {wide: 0.26, h: 0.46, deep: 0.15, hol: false})
    }
    // Od frontu ciągłe balkony falują razem z domem, od tyłu galerie
    for (let r = 0; r < n; r++) {
      const y = r * FLOOR
      if (!stair) {
        slab(s, front!.w, 0, y - 0.02, front!.wide, 0.03, 0.11, '#c9c4b8')
        plate(s, front!.w, 0, y + 0.01, front!.wide, 0.12, (r + i) % 4 ? c : shade(base, 1.03), 0.108)
      }
      plate(s, back!.w, 0, y - 0.02, back!.wide, 0.13, shade(base, 0.86), 0.05)
    }
    for (const {w, wide} of [front!, back!]) slab(s, {...w, y: top}, 0, -0.02, wide + 0.02, 0.1, 0.03, shade(base, 0.85))
    s.quad(
      [x(i), top + 0.02, a + deep],
      [x(i + 1), top + 0.02, b + deep],
      [x(i + 1), top + 0.02, b - deep],
      [x(i), top + 0.02, a - deep],
      '#77767d'
    )
    if (stair) {
      s.box((x(i) + x(i + 1)) / 2, top, (a + b) / 2, 0.28, 0.24, 0.3, shade(base, 0.92), {top: '#66656c'})
      antenna(s, (x(i) + x(i + 1)) / 2 + 0.06, top + 0.24, (a + b) / 2, 0.4)
    }
    if (i % 4 === 3) dish(s, x(i) + 0.2, top + 0.14, a, 0.08)
  }
  for (const [k, side] of [
    [1, 0],
    [3, 1]
  ] as const) {
    const q = side ? wall(x(0), mid(0), -Math.PI / 2, y0) : wall(x(parts), mid(parts), Math.PI / 2, y0)
    plate(s, q, 0, n * FLOOR - 1.2, 0.5, 1, nth(tint, k), 0.012)
    letters(s, q, side ? 'OD' : 'DO', 0, n * FLOOR - 0.7, 0.3, T.biel, {bold: 1.5, out: 0.016})
  }
  // Przed blokiem życie: chodnik, ławki, drzewa i parking na jedno auto za dużo
  patch(s, 0, 0.46, 5.9, 0.14, T.plyta, 1)
  bays(s, 1.5, 0.76, 6, 0.24, 0.42, random, 0.45)
  bays(s, -1.9, 0.76, 5, 0.24, 0.42, random, 0.4)
  for (const [px, pz, ph] of [
    [-2.8, 0.76, 0.9],
    [-0.9, 0.72, 0.95],
    [-0.1, 0.8, 0.8],
    [0.5, 0.74, 0.9],
    [2.66, 0.74, 1]
  ] as const)
    drzewko(s, px, pz, ph, Math.round(px * 7) + 31)
  for (const px of [-0.5, 0.2]) bench(s, px, 0.64, 0)
  figure(s, -0.46, 0.66, 0.31, '#8a5a7a', {y: 0.05, hair: '#cfd0cc'})
  figure(s, 0.36, 0.5, 0.33, '#d3a549')
  laundry(s, -0.52, 0.86, 0.42)
  for (const px of [-2.2, -0.75, 0.75, 2.2]) globe(s, px, 0.54, 0.44)
  flagpole(s, 2.4, 0.9, 0.8)
  shine(shine(shine(s, -2.2, 0.5, 1.1, '#ffc98a', 0.8), 0, 0.5, 1.2, '#ffc98a', 0.8), 2.2, 0.5, 1.1, '#ffc98a', 0.8)
})
