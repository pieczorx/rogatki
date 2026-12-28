import {FLOOR} from '../../../../shared/skala.ts'
import {Shape, shade, type Vec} from '../../kit.ts'
import {
  bench,
  clutter,
  figure,
  flagpole,
  glass,
  globe,
  helipad,
  letters,
  neon,
  nth,
  on,
  pane,
  parked,
  patch,
  plate,
  shine,
  sign,
  slab,
  spin,
  T,
  type Wall,
  wall,
  wallOf
} from '../miasto/klocki.ts'
import {beam, stick} from '../tools.ts'
import {
  attyka,
  boki,
  bryla,
  drzewko,
  type Fasada,
  kepa,
  kolo,
  krag,
  maszt,
  obroc,
  odmiany,
  pietra,
  pionowy,
  type Plan,
  plyta,
  prostokat,
  scianyPlanu,
  sciety,
  skorupa,
  wejscie,
  wieko
} from './czesci.ts'
import {SZKLO, HOL, plac, przechodzien, pietrami, technika} from './plac.ts'

// Wieżowce na działce dwa na dwa

/** Biurowiec z lat siedemdziesiątych: brązowe szyby, paprotki i dalekopis na wieki */
export const biurowiec70 = odmiany(3, (s, v, random) => {
  plac(
    s,
    2,
    '#bdb6a8',
    [
      [-0.8, 0.74],
      [0.8, 0.76]
    ],
    v
  )
  const mur = nth(['#c9a26a', '#d9d2c2', '#a8785a'], v)
  const szklo = nth(
    [
      ['#6a4f38', '#7a5c42', '#5c4430'],
      ['#4f6a7a', '#5a7888', '#465e6c'],
      ['#7a6a4a', '#8a7954', '#6c5d40']
    ],
    v
  )
  const [w, d, z, n] = [1.62, 0.92, -0.36, 12]
  const plan = prostokat(w, d, 0, z)
  // Parter na słupach, bo wtedy wszystko stało na słupach
  pietra(s, prostokat(w - 0.36, d - 0.3, 0, z), 0, 1, {...HOL, mur: '#5a4a3c'}, random, 0.58)
  for (const x of [-0.74, -0.37, 0, 0.37, 0.74])
    for (const m of [-1, 1]) s.box(x, 0, z + m * (d / 2 - 0.05), 0.07, 0.58, 0.07, shade(mur, 0.9))
  s.quad([-w / 2, 0.575, z - d / 2], [w / 2, 0.575, z - d / 2], [w / 2, 0.575, z + d / 2], [-w / 2, 0.575, z + d / 2], shade(mur, 0.6))
  const y = pietra(
    s,
    plan,
    0.58,
    n,
    {mur: shade(mur, 0.7), szklo, co: 0.17, okno: 0.9, wys: 0.56, lit: 0.45, pas: mur, pasDeep: 0.045},
    random
  )
  for (const [, q] of boki(0, z, w, d, 0.58).entries())
    for (const m of [-0.5, 0.5]) slab(s, q, m * (Math.abs(q.oz) > 0.5 ? w : d), 0, 0.09, n * FLOOR, 0.05, shade(mur, 1.08), {bottom: false})
  // Szyb windy z boku i zegar, który stanął na fajrancie
  s.box(-w / 2 - 0.09, 0, z, 0.18, y + 0.5, 0.4, shade(mur, 0.85), {top: '#66656c'})
  const f = wall(-w / 2 - 0.09, z + 0.2, 0)
  krag(s, f, 0, y + 0.2, 0.14, '#33343c', 0.01, 0, 10)
  krag(s, f, 0, y + 0.2, 0.12, '#fbf3dc', 0.014, 1, 10)
  plate(s, f, 0, y + 0.2, 0.016, 0.1, '#26262e', 0.018)
  plate(s, f, 0.028, y + 0.12, 0.016, 0.08, '#26262e', 0.018)
  attyka(s, plan, y, mur, {h: 0.12})
  clutter(s, 0.1, y + 0.012, z, w - 0.6, d - 0.3, random, 0.5)
  sign(
    s,
    wall(0.1, z + d / 2 + 0.05, 0),
    nth(['CENTRALA', 'ZJEDNOCZENIE', 'BIPROBIUR'], v),
    0,
    y - 0.13 + 0.3,
    0.16,
    null,
    nth(['#ff6a4a', '#7fd8ff', '#ffc24a'], v),
    {neon: 0.95}
  )
  wejscie(s, wall(0, z + d / 2 - 0.15, 0), '#5a3a26', {wide: 0.7, h: 0.5, deep: 0.36, hol: false})
  for (let i = 0; i < 3; i++)
    flagpole(
      s,
      0.36 + i * 0.16,
      0.42,
      0.95,
      0,
      nth(
        [
          [T.biel, T.czerwien],
          ['#2f78b0', T.zolty],
          [T.zielen, T.biel]
        ] as const,
        i
      ) as [string, string]
    )
  parked(s, -0.4, 0.5, 0, 0, 0.95)
  patch(s, -0.4, 0.5, 0.75, 0.34, '#6d6f78', 1)
  // Rzeźba z epoki: gołąb, atom albo makaron
  s.box(0.2, 0, 0.78, 0.18, 0.16, 0.18, '#a39d92')
  s.tube(
    [
      [0.12, 0.16, 0.78],
      [0.1, 0.42, 0.74],
      [0.3, 0.5, 0.82],
      [0.3, 0.28, 0.76],
      [0.18, 0.34, 0.86]
    ],
    0.026,
    '#8d97a5',
    {sides: 5}
  )
  przechodzien(s, -0.1, 0.72, v)
  przechodzien(s, 0.5, 0.86, v + 1)
})

/** Schodkowy: tarasów tyle, że sąsiedzi machają sobie konewkami */
export const schodkowy = odmiany(3, (s, v, random) => {
  plac(
    s,
    2,
    '#c9c2b2',
    [
      [-0.86, 0.86],
      [0.86, 0.86]
    ],
    v
  )
  const mur = nth(['#efe2c4', '#d3a184', '#dfe3e0'], v)
  let y = 0
  const tiers = [3, 3, 3, 3, 3]
  for (const [k, n] of tiers.entries()) {
    const w = 1.72 - k * 0.3
    const [x, z] = [k * 0.03, -0.1 - k * 0.09]
    const plan = prostokat(w, w - 0.12, x, z)
    if (!k) y = pietra(s, plan, 0, 1, {...HOL, mur: shade(mur, 0.78)}, random, 0.58)
    y = pietra(
      s,
      plan,
      y,
      n - (k ? 0 : 1),
      {mur: shade(mur, 1 - (k % 2) * 0.07), szklo: SZKLO, co: 0.21, okno: 0.62, wys: 0.6, lit: 0.62, pas: shade(mur, 0.86)},
      random
    )
    attyka(s, prostokat(w + 0.06, w - 0.06, x, z), y - 0.01, shade(mur, 1.08), {h: 0.09, floor: '#8fae5a'})
    if (k === tiers.length - 1) break
    const front = z + (w - 0.12) / 2
    for (let i = 0; i < 5 - k; i++) {
      const px = x + ((i + 0.5) / (5 - k) - 0.5) * (w - 0.2)
      if (i % 2) drzewko(s, px, front - 0.05, 0.36, i + k * 3, y)
      else kepa(s, px, y, front - 0.05, 0.085, i + k)
    }
    for (const m of [-1, 1]) for (let i = 0; i < 2; i++) kepa(s, x + m * (w / 2 - 0.06), y, z - 0.3 + i * 0.36, 0.08, i + k + 4)
    if (k === 1) figure(s, x + 0.2, front - 0.06, 0.32, '#c9574b', {y: y + 0.01})
  }
  s.cylinder(0.12, y, -0.46, 0.17, 0.3, shade(mur, 0.92), {sides: 8, top: '#8f8e95'})
  maszt(s, 0.12, y + 0.3, -0.46, 1.1)
  wejscie(s, wall(0, 0.7, 0), nth(['#7a4a34', '#33506b', '#4f6f5a'], v), {
    wide: 0.8,
    deep: 0.2,
    napis: nth(['TARASY', 'STOPNIE', 'WYŻYNA'], v)
  })
  for (const x of [-0.46, 0.46]) globe(s, x, 0.9, 0.46)
  przechodzien(s, 0.2, 0.88, v)
})

/** Korkociąg: skręcony, bo rysunek leżał na wirówce */
export const korkociag = odmiany(3, (s, v, random) => {
  plac(
    s,
    2,
    '#c4c2bd',
    [
      [-0.82, 0.8],
      [0.82, 0.8],
      [0.84, -0.84]
    ],
    v
  )
  const szklo = nth([SZKLO, ['#7f9fb0', '#a9c0c8', '#6f8fa2'], ['#b08a5a', '#c29a66', '#9c784c']], v)
  const z = -0.12
  const n = 25
  const twist = (t: number): Plan => obroc(sciety(1.18 - t * 0.28, 1.18 - t * 0.28, 0.16), t * Math.PI * 0.72, 1, 0, z)
  pietra(s, sciety(1.12, 1.12, 0.16, 0, z), 0, 1, {...HOL, mur: '#4b505b'}, random, 0.62)
  plyta(s, sciety(1.3, 1.3, 0.2, 0, z), 0.6, 0.05, '#eef1f2')
  skorupa(s, pietrami(0.65, n, twist), {szklo, pas: '#e9edef', wys: 0.72, co: 0.21, lit: 0.55}, random)
  // Krawędzie jak wstęgi: po nich widać skręt z drugiego końca miasta
  const top = 0.65 + n * FLOOR
  for (let k = 0; k < 8; k += 2) {
    const pts = Array.from({length: 14}, (_, i): Vec => {
      const [x, pz] = twist(i / 13)[k]!
      return [x * 1.012, 0.65 + (i / 13) * n * FLOOR, z + (pz - z) * 1.012]
    })
    s.tube(pts, 0.032, '#f4f6f7', {sides: 4})
  }
  attyka(s, twist(1), top, '#eef1f2', {h: 0.16, t: 0.06})
  s.cylinder(0, top, z, 0.2, 0.32, '#c3c7c9', {sides: 8, top: '#66656c'})
  maszt(s, 0, top + 0.3, z, 1.3)
  wejscie(s, wall(0, z + 0.56, 0), '#33363f', {wide: 0.6, deep: 0.2, napis: 'SKRĘT'})
  bench(s, -0.42, 0.8, 0)
  przechodzien(s, 0.28, 0.76, v)
  parked(s, 0.42, 0.93, 0, 13, 0.6)
})

/** Dziurawiec: dziura jest na wynajem, chętnych brak, wiatr korzysta */
export const dziurawiec = odmiany(3, (s, v, random) => {
  plac(
    s,
    2,
    '#bfbab0',
    [
      [-0.84, 0.78],
      [0.84, 0.78]
    ],
    v
  )
  const mur = nth(['#e6e2d8', '#3f4754', '#c97a58'], v)
  const akcent = nth(['#e0653a', '#e8b52a', '#f0e4cc'], v)
  const [w, d, z] = [1.5, 0.86, -0.28]
  const f: Fasada = {mur, szklo: SZKLO, co: 0.215, okno: 0.66, wys: 0.6, lit: 0.6}
  let y = pietra(s, prostokat(w, d, 0, z), 0, 1, {...HOL, mur: shade(mur, 0.75)}, random, 0.58)
  y = pietra(s, prostokat(w, d, 0, z), y, 7, f, random)
  const low = y
  // Dziura na pięć pięter: dwa filary i wściekle kolorowe wnętrze
  for (const m of [-1, 1]) y = pietra(s, prostokat(0.36, d, m * (w / 2 - 0.18), z), low, 5, {...f, co: 0.18}, random)
  const hole = w - 0.72
  s.quad(
    [-hole / 2, low + 0.005, z + d / 2],
    [hole / 2, low + 0.005, z + d / 2],
    [hole / 2, low + 0.005, z - d / 2],
    [-hole / 2, low + 0.005, z - d / 2],
    '#8fae5a'
  )
  s.quad(
    [-hole / 2, y - 0.002, z - d / 2],
    [hole / 2, y - 0.002, z - d / 2],
    [hole / 2, y - 0.002, z + d / 2],
    [-hole / 2, y - 0.002, z + d / 2],
    akcent
  )
  for (const m of [-1, 1]) {
    const q: Wall = wall(m * (hole / 2), z, (-m * Math.PI) / 2, low)
    plate(s, q, 0, 0, d, y - low, akcent, 0.012)
  }
  const top = pietra(s, prostokat(w, d, 0, z), y, 5, f, random)
  for (const p of [z + d / 2 + 0.012, z - d / 2 - 0.012]) {
    s.box(0, low - 0.03, p, hole + 0.08, 0.05, 0.03, akcent, {bottom: true}).box(0, y - 0.02, p, hole + 0.08, 0.05, 0.03, akcent, {
      bottom: true
    })
    for (const m of [-1, 1]) s.box(m * (hole / 2 + 0.02), low, p, 0.05, y - low, 0.03, akcent)
  }
  // W dziurze ogród i huśtawka dla ludzi bez wyobraźni
  drzewko(s, -0.2, z - 0.05, 0.95, v + 3, low)
  kepa(s, 0.26, low, z + 0.2, 0.12, 4)
  for (const x of [0.1, 0.26]) stick(s, [x, y, z + 0.1], [x, low + 0.5, z + 0.1], 0.006, '#4a4a52')
  s.box(0.18, low + 0.48, z + 0.1, 0.22, 0.025, 0.09, '#a8753f', {bottom: true})
  figure(s, 0.18, z + 0.12, 0.3, '#c9574b', {y: low + 0.46, hair: '#c98a3f'})
  technika(s, prostokat(w + 0.03, d + 0.03, 0, z), top, 0.5, 0.4, -0.3, z, shade(mur, 0.95))
  maszt(s, 0.5, top, z - 0.2, 0.9)
  wejscie(s, wall(0, z + d / 2, 0), akcent, {wide: 0.7, deep: 0.2, napis: nth(['DZIURA', 'PRZEWIEW', 'LUKA'], v), litery: akcent})
  bench(s, -0.3, 0.62, 0)
  parked(s, 0.42, 0.72, 0, 9, 0.95)
  przechodzien(s, -0.06, 0.6, v)
})

/** Pionowy las: sześćset drzew i jeden dzięcioł z kredytem hipotecznym */
export const pionowylas = odmiany(2, (s, v, random) => {
  plac(
    s,
    2,
    '#b9b4a6',
    [
      [-0.8, 0.82],
      [0.8, 0.82]
    ],
    v
  )
  const mur = nth(['#5a5f64', '#efe9dc'], v)
  const edge = nth(['#efe9dc', '#8a6a4a'], v)
  const [w, d, z, n] = [1.08, 0.98, -0.2, 17]
  pietra(s, prostokat(w, d, 0, z), 0, 1, {...HOL, mur: '#4b505b'}, random, 0.6)
  const y0 = 0.6
  const y = pietra(s, prostokat(w, d, 0, z), y0, n, {mur, szklo: SZKLO, co: 0.24, okno: 0.7, wys: 0.7, lit: 0.6}, random)
  // Balkony wyskakują na przemian z każdej strony, a na każdym coś rośnie
  const walls = boki(0, z, w, d, y0)
  for (let r = 0; r < n; r++) {
    for (const [i, q] of walls.entries()) {
      const long = i % 2 ? d : w
      const at = (((r * 2 + i * 3 + v) % 3) - 1) * long * 0.24
      const wide = long * 0.5
      const py = r * FLOOR
      slab(s, q, at, py - 0.03, wide, 0.12, 0.2, edge)
      const [x, , pz] = on(q, at - wide * 0.28, 0, 0.12)
      const [x2, , z2] = on(q, at + wide * 0.26, 0, 0.12)
      if ((r + i) % 3 === 0) drzewko(s, x, pz, 0.3 + random() * 0.08, r * 4 + i, y0 + py + 0.07)
      else kepa(s, x, y0 + py + 0.07, pz, 0.085, r + i)
      if ((r * 3 + i) % 5 < 2) kepa(s, x2, y0 + py + 0.07, z2, 0.07, r * 2 + i)
    }
  }
  attyka(s, prostokat(w + 0.05, d + 0.05, 0, z), y, edge, {h: 0.1, floor: '#7fa648'})
  for (const [x, p] of [
    [-0.32, -0.46],
    [0.3, -0.4],
    [0.02, 0.05],
    [-0.36, 0.04]
  ] as const)
    drzewko(s, x, p, 0.55, Math.round(x * 20) + 9, y)
  s.box(0.32, y, 0.02, 0.24, 0.24, 0.22, mur, {top: '#8fae5a'})
  wejscie(s, wall(0, z + d / 2, 0), '#6f5a42', {wide: 0.6, deep: 0.22, napis: 'LAS', litery: '#bff08a'})
  globe(s, -0.36, 0.86, 0.44)
  bench(s, 0.4, 0.84, 0)
  przechodzien(s, 0.1, 0.72, v)
})

/** Wieżowiec z lądowiskiem: prezes ląduje, prezes odlatuje, winda stoi */
export const ladowisko = odmiany(2, (s, v, random) => {
  plac(
    s,
    2,
    '#b5b3ae',
    [
      [-0.82, 0.8],
      [0.84, 0.8]
    ],
    v
  )
  const mur = nth(['#33404e', '#4a4038'], v)
  const szklo = nth(
    [
      ['#5f8fae', '#6b9cbb', '#54829f'],
      ['#a8875a', '#b89566', '#96784f']
    ],
    v
  )
  const [w, d, z, n] = [1.24, 1.06, -0.22, 20]
  const plan = sciety(w, d, 0.2, 0, z)
  pietra(s, sciety(w - 0.1, d - 0.1, 0.18, 0, z), 0, 1, {...HOL, mur}, random, 0.62)
  const y = pietra(
    s,
    plan,
    0.62,
    n,
    {mur, szklo, co: 0.2, okno: 0.86, wys: 0.76, lit: 0.55, zebro: '#c9d2d8', zebroCo: 2, zebroDeep: 0.03},
    random
  )
  for (const k of [6, 13]) plyta(s, sciety(w + 0.09, d + 0.09, 0.22, 0, z), 0.62 + k * FLOOR - 0.05, 0.1, '#d5dade')
  attyka(s, sciety(w + 0.05, d + 0.05, 0.21, 0, z), y, '#d5dade', {h: 0.14})
  s.box(-0.24, y, z - 0.1, 0.44, 0.4, 0.5, mur, {top: '#66656c'})
  maszt(s, -0.3, y + 0.4, z - 0.2, 1.1)
  // Okrągła patelnia wysunięta za krawędź, bo na dachu było już zajęte
  const [hx, hz, hy] = [0.24, z + 0.3, y + 0.5]
  for (const [ax, az] of [
    [0.02, z],
    [0.44, z - 0.02],
    [0.24, z + 0.42]
  ] as const)
    beam(s, [ax, y - 0.02, az], [hx + (ax - hx) * 0.8, hy, hz + (az - hz) * 0.8], 0.05, 0.05, '#c9d2d8')
  helipad(s, hx, hy, hz, 0.44)
  const heli = new Shape().look({season: 'czysty', gloss: 0.5})
  const c = nth(['#c9372c', '#e0b32c'], v)
  heli.ico(0, 0.15, 0, 0.13, [c, shade(c, 1.1), shade(c, 0.9)], {squash: 0.85})
  heli.ico(0.07, 0.165, 0, 0.09, '#9cc4d0', {squash: 0.85})
  beam(heli, [-0.08, 0.17, 0], [-0.38, 0.22, 0], 0.05, 0.05, c, {tip: 0.5})
  heli.box(-0.38, 0.18, 0, 0.07, 0.14, 0.014, c, {taper: 0.7, bottom: true}).box(0, 0.26, 0, 0.03, 0.06, 0.03, '#33343c')
  for (const m of [-0.08, 0.08])
    heli
      .box(0, 0.005, m, 0.26, 0.012, 0.014, '#33343c', {bottom: true})
      .box(0.06, 0.01, m, 0.012, 0.07, 0.012, '#33343c')
      .box(-0.06, 0.01, m, 0.012, 0.07, 0.012, '#33343c')
  s.add(heli, hx, hy + 0.055, hz, 0.5)
  const blades = new Shape()
    .look({season: 'czysty'})
    .box(0, 0, 0, 0.62, 0.01, 0.035, '#33343c', {bottom: true})
    .box(0, 0.001, 0, 0.035, 0.01, 0.62, '#33343c', {bottom: true})
  spin(s, {shape: blades, x: hx, y: hy + 0.375, z: hz, axis: 'y', spins: 900})
  wejscie(s, wall(0, z + d / 2 - 0.05, 0), '#c9d2d8', {wide: 0.64, deep: 0.24, napis: nth(['ZARZĄD', 'PREZES'], v)})
  parked(s, -0.4, 0.74, 0, 11, 0.95)
  bench(s, 0.42, 0.8, 0)
  przechodzien(s, 0.12, 0.62, v)
})

/** Art déco: złote słońce na czubku i portier, który pamięta jazz */
export const artdeco = odmiany(3, (s, v, random) => {
  plac(
    s,
    2,
    '#c4b8a0',
    [
      [-0.86, 0.84],
      [0.86, 0.84]
    ],
    v
  )
  const mur = nth(['#e6d3ac', '#8f9a94', '#c98f72'], v)
  const gold = '#d9a836'
  const zelen = nth(['#3f7a6a', '#c9a03a', '#4f8a80'], v)
  const z = -0.14
  let y = pietra(
    s,
    prostokat(1.62, 1.36, 0, z),
    0,
    1,
    {...HOL, mur: shade(mur, 0.72), zebro: shade(mur, 0.9), zebroDeep: 0.03},
    random,
    0.64
  )
  const f: Fasada = {
    mur,
    szklo: ['#4f6f80', '#5a7c8e'],
    co: 0.18,
    okno: 0.5,
    wys: 0.7,
    lit: 0.6,
    zebro: shade(mur, 1.1),
    zebroCo: 1,
    zebroDeep: 0.04
  }
  // Uskoki coraz węższe, a pion żeber ciągnie wzrok do góry
  for (const [w, d, n, c] of [
    [1.62, 1.36, 4, 0.12],
    [1.24, 1.06, 6, 0.14],
    [0.92, 0.8, 7, 0.12],
    [0.64, 0.56, 4, 0.1]
  ] as const) {
    y = pietra(s, sciety(w, d, c, 0, z), y, n, {...f, co: w > 1 ? 0.21 : 0.17}, random)
    plyta(s, sciety(w + 0.07, d + 0.07, c, 0, z), y - 0.02, 0.06, zelen, '#9c968a')
    for (const {w: q, wide} of scianyPlanu(sciety(w, d, c, 0, z), y + 0.04)) {
      if (wide < 0.3) continue
      // Grzebień attyki: środek najwyżej
      for (let i = 0; i < 5; i++)
        slab(s, q, (i - 2) * wide * 0.13, 0, wide * 0.1, 0.24 - Math.abs(i - 2) * 0.07, 0.05, i === 2 ? gold : shade(mur, 1.08), {
          from: -0.06,
          bottom: false
        })
    }
  }
  // Korona: wachlarze promieni na cztery strony
  const crown = y + 0.04
  bryla(
    s,
    [
      {plan: kolo(8, 0.3, 0, z), y: crown},
      {plan: kolo(8, 0.27, 0, z), y: crown + 0.4},
      {plan: kolo(8, 0.17, 0, z), y: crown + 0.75},
      {plan: kolo(8, 0.05, 0, z), y: crown + 1}
    ],
    (i, k) => (k % 2 ? gold : shade(gold, 0.82 + i * 0.08))
  )
  for (const a of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    const q = wall(Math.sin(a) * 0.29, z + Math.cos(a) * 0.29, a, crown)
    for (let i = 0; i < 5; i++) {
      const t = Math.PI * (0.18 + i * 0.16)
      const p = (r: number, dt: number): Vec => on(q, Math.cos(t + dt) * r, Math.sin(t + dt) * r + 0.02, 0.012 - r * 0.1)
      neon(s, g => g.tri(p(0.05, 0), p(0.34, -0.12), p(0.34, 0.12), '#ffdf8a'), 0.55)
    }
  }
  s.cylinder(0, crown + 0.98, z, 0.035, 1.3, '#d5dade', {sides: 6, r2: 0.008})
  neon(s, q => q.box(0, crown + 2.26, z, 0.04, 0.05, 0.04, '#ff4a35'))
  const g = wall(0, z + 0.68, 0)
  slab(s, g, 0, 0, 0.6, 0.86, 0.05, shade(mur, 0.85), {bottom: false})
  for (let i = 0; i < 5; i++) slab(s, g, (i - 2) * 0.09, 0.62, 0.05, 0.36 - Math.abs(i - 2) * 0.08, 0.02, gold, {from: 0.05})
  wejscie(s, {...g, z: g.z + 0.05}, '#5a4326', {wide: 0.42, h: 0.5, deep: 0.2, hol: false})
  for (const x of [-0.42, 0.42]) {
    globe(s, x, 0.78, 0.46)
    s.box(x, 0, 0.9, 0.24, 0.06, 0.1, T.grafit, {top: '#5f9636'})
  }
  parked(s, 0, 0.88, 0, 1, 0.8)
  przechodzien(s, 0.24, 0.72, v)
  shine(s, 0, 0.5, 1.6, '#ffd08a', 0.7)
})

/** Szkieletor: budowa rozpoczęta, zakończenie w następnej kadencji */
export const szkieletor = odmiany(2, (s, v, random) => {
  patch(s, 0, 0, 1.99, 1.99, '#b09a74', 0, 'zwykly')
  const c = '#b9b4aa'
  const [w, d, x, z, n] = [1.24, 0.92, -0.22, -0.3, 13]
  for (let r = 0; r <= n; r++) {
    const y = 0.5 + r * FLOOR
    if (r < n || v) plyta(s, prostokat(w, d, x, z), y - 0.04, 0.05, shade(c, 0.95 + (r % 3) * 0.03))
    if (r === n) break
    for (const px of [-1, -0.33, 0.33, 1])
      for (const pz of [-1, 1]) s.box(x + px * (w / 2 - 0.05), y, z + pz * (d / 2 - 0.05), 0.05, FLOOR - 0.03, 0.05, c)
  }
  for (const px of [-1, -0.33, 0.33, 1])
    for (const pz of [-1, 0, 1]) s.box(x + px * (w / 2 - 0.05), 0, z + pz * (d / 2 - 0.05), 0.06, 0.5, 0.06, c)
  s.box(x, 0, z, 0.3, 0.5 + n * FLOOR + 0.4, 0.3, shade(c, 0.85))
  // Trzy mieszkania już ktoś zasiedlił, z firankami i pelargonią
  const f = wallOf(x, z, w, d, 0)
  for (const [i, [a, r]] of (
    [
      [-0.38, 2],
      [0.02, 5],
      [0.42, 3],
      [-0.38, 8]
    ] as const
  ).entries()) {
    const y = 0.51 + r * FLOOR
    slab(s, f, a, y, 0.38, 0.36, 0.02, nth(['#d9b27c', '#93acc2', '#d8a497', '#a4b89d'], i), {from: -0.03})
    pane(s, {...f, z: f.z - 0.01}, a, y + 0.1, 0.18, 0.19, random, {frame: T.biel, flowers: true, lit: 1})
  }
  // Siatka zabezpieczająca przed inwestorem
  const mesh = wallOf(x, z, w, d, 3)
  s.as({sway: 0.08}, q => plate(q, mesh, 0, 1.4, d, 2.4, '#4f8a5f', 0.02))
  slab(s, f, 0.1, 0.5 + 10 * FLOOR, 0.9, 0.5, 0.02, '#f0bf2a')
  letters(s, {...f, z: f.z + 0.02}, 'TERMIN:', 0.1, 0.5 + 10 * FLOOR + 0.36, 0.11, '#26262e', {bold: 1.5})
  letters(s, {...f, z: f.z + 0.02}, nth(['WKRÓTCE', 'KIEDYŚ'], v), 0.1, 0.5 + 10 * FLOOR + 0.15, 0.13, '#c9372c', {bold: 1.5})
  // Żuraw obraca się, żeby było widać postęp
  const [cx, cz, ch] = [0.76, -0.5, 7.4]
  for (const a of [-0.07, 0.07]) for (const b of [-0.07, 0.07]) s.box(cx + a, 0, cz + b, 0.024, ch, 0.024, '#e0a92e')
  for (let i = 0; i < 18; i++) {
    const y0 = (i * ch) / 18
    const m = i % 2 ? 1 : -1
    beam(s, [cx - 0.07 * m, y0, cz + 0.07], [cx + 0.07 * m, y0 + ch / 18, cz + 0.07], 0.012, 0.012, '#e0a92e')
    beam(s, [cx + 0.07, y0, cz - 0.07 * m], [cx + 0.07, y0 + ch / 18, cz + 0.07 * m], 0.012, 0.012, '#e0a92e')
  }
  s.box(cx, 0, cz, 0.34, 0.1, 0.34, '#8f8a84')
  const arm = new Shape()
  arm.box(0, 0, 0, 0.2, 0.18, 0.2, '#e0a92e', {bottom: true}).box(-0.11, 0.02, 0.06, 0.12, 0.14, 0.1, '#9cc4d0', {bottom: true})
  beam(arm, [0.1, 0.2, 0], [-1.5, 0.2, 0], 0.09, 0.05, '#e0a92e', {caps: true})
  beam(arm, [0, 0.2, 0], [0.55, 0.2, 0], 0.09, 0.05, '#e0a92e', {caps: true})
  arm.box(0.5, 0.02, 0, 0.18, 0.2, 0.13, '#8f8a84', {bottom: true}).box(0, 0.18, 0, 0.05, 0.5, 0.05, '#e0a92e', {taper: 0.4})
  stick(arm, [0, 0.66, 0], [-1.2, 0.22, 0], 0.008, '#33343c')
  stick(arm, [0, 0.66, 0], [0.5, 0.22, 0], 0.008, '#33343c')
  stick(arm, [-1.05, 0.2, 0], [-1.05, -0.5, 0], 0.006, '#33343c')
  arm.box(-1.05, -0.62, 0, 0.16, 0.12, 0.12, '#a5503a', {bottom: true})
  spin(s, {shape: arm, x: cx, y: ch, z: cz, axis: 'y', spins: 12, turn: 0.4})
  // Plac budowy: płot, barak, betoniarka i pięciu patrzących
  for (let i = 0; i < 6; i++) if (i !== 3) slab(s, wall(-0.82 + i * 0.33, 0.95, 0), 0, 0, 0.32, 0.26, 0.02, i % 2 ? '#d9d4c8' : '#4f7fa8')
  s.box(0.66, 0, 0.44, 0.52, 0.34, 0.26, '#d98a3a', {top: '#b9723a'})
  pane(s, wall(0.66, 0.57, 0), 0.1, 0.14, 0.14, 0.13, random, {frame: T.biel, lit: 1})
  plate(s, wall(0.66, 0.57, 0), -0.13, 0.01, 0.15, 0.3, '#8a5a38', 0.01)
  s.barrel(-0.72, 0.2, 0.52, 0.11, 0.2, '#e0a92e', {sides: 8}).box(-0.72, 0, 0.52, 0.16, 0.12, 0.14, '#4b505b')
  for (let i = 0; i < 4; i++) s.box(-0.3, i * 0.06, 0.6, 0.26, 0.055, 0.16, i % 2 ? '#a5503a' : '#b0603f')
  s.ico(0.14, 0.02, 0.62, 0.16, ['#d9c08a', '#cdb27a'], {squash: 0.6, flat: 0.1, seed: 2})
  for (const [i, px] of [-0.52, 0.32, 0.46].entries()) {
    figure(s, px, 0.76, 0.33, '#e5822c', {hair: '#5a3f2c'})
    s.box(px, 0.33, 0.755, 0.1, 0.035, 0.1, i ? '#f0bf2a' : T.biel, {taper: 0.7})
  }
  shine(s, 0.5, 0.7, 0.9, '#ffd9a0', 0.6)
})

/** Klin: na najostrzejszym rogu mieści się biurko i pół prezesa */
export const klin = odmiany(3, (s, v, random) => {
  plac(
    s,
    2,
    '#c4c0b6',
    [
      [-0.84, 0.4],
      [0.84, 0.4]
    ],
    v
  )
  const mur = nth(['#efeade', '#b0553c', '#4b5563'], v)
  const szklo = nth([SZKLO, ['#4f6f80', '#5a7c8e'], ['#8fb0b8', '#9dbec6']] as const, v)
  // Dziób patrzy na ulicę, więc wejście jest z czubka
  const plan = (k = 0): Plan => [
    [-0.09 - k, 0.72 + k],
    [0.09 + k, 0.72 + k],
    [0.82 + k, -0.62],
    [0.76 + k, -0.8 - k],
    [-0.76 - k, -0.8 - k],
    [-0.82 - k, -0.62]
  ]
  let y = pietra(s, plan(), 0, 1, {...HOL, mur: shade(mur, 0.75)}, random, 0.62)
  plyta(s, plan(0.05), y - 0.02, 0.06, shade(mur, 1.1))
  y = pietra(s, plan(), y, 15, {mur, szklo, co: 0.2, okno: 0.6, wys: 0.62, lit: 0.6, pas: shade(mur, 0.88), pasDeep: 0.02}, random)
  plyta(s, plan(0.06), y - 0.02, 0.07, shade(mur, 1.1))
  // Dach ścięty w stronę dziobu, cały ze szkła
  const [a, b] = [plan(-0.05), y + 0.05]
  const rise = (z: number): number => b + 0.12 + (0.72 - z) * 0.5
  glass(s, q => {
    for (let i = 0; i < a.length; i++) {
      const [p, r] = [a[i]!, a[(i + 1) % a.length]!]
      q.quad([p[0], b, p[1]], [r[0], b, r[1]], [r[0], rise(r[1]), r[1]], [p[0], rise(p[1]), p[1]], '#8fb6c4', 0.25)
    }
    for (let i = 1; i < a.length - 1; i++) {
      const at = (k: number): Vec => [a[k]![0], rise(a[k]![1]), a[k]![1]]
      q.tri(at(0), at(i), at(i + 1), nth(szklo, i), 0.12 + i * 0.05)
    }
  })
  krag(s, wall(0, 0.72, 0), 0, y - 0.35, 0.09, '#d9a836', 0.05, 0, 9)
  wejscie(s, wall(0, 0.72, 0), shade(mur, 0.6), {wide: 0.2, h: 0.48, deep: 0.16, hol: false})
  pionowy(
    s,
    wall(0.455, 0.05, Math.atan2(1.34, 0.73)),
    nth(['KLIN', 'OSTRY', 'BOK'], v),
    0,
    2.4,
    0.24,
    '#26262e',
    nth(['#ffc24a', '#ff6a5a', '#7fe0ff'], v)
  )
  for (const x of [-0.42, 0.42]) globe(s, x, 0.62, 0.46)
  bench(s, 0.62, 0.72, 0.5)
  parked(s, -0.6, 0.8, 0, 3, 0.95)
  przechodzien(s, 0.24, 0.88, v)
})

/** Wieża z klocków: proszę nie wyciągać dolnych */
export const klockowiec = odmiany(3, (s, v, random) => {
  plac(
    s,
    2,
    '#c9c2b2',
    [
      [-0.84, 0.82],
      [0.84, 0.82]
    ],
    v
  )
  const wood = nth(
    [
      ['#d9b27c', '#cfa56c', '#e2be8c'],
      ['#c98a6a', '#d99c7c', '#b97a5c'],
      ['#e6e1d6', '#d8d2c4', '#f1ede4']
    ],
    v
  )
  const z = -0.14
  const L = 1.26
  const H = 0.46
  const n = 21
  for (let r = 0; r < n; r++) {
    const along = r % 2 === 0
    for (let k = 0; k < 3; k++) {
      // Wyciągnięte klocki: jeden brakuje, inny sterczy, a ktoś i tak tam mieszka
      if (r > 2 && r < n - 1 && (r * 7 + k * 5 + v * 3) % 11 === 0) continue
      const push = r > 1 && (r * 5 + k * 3 + v) % 7 === 0 ? (k % 2 ? 0.16 : -0.16) : 0
      const off = (k - 1) * (L / 3)
      const c = nth(wood, r * 2 + k)
      const [x, pz, w, d] = along ? [push, z + off, L, L / 3 - 0.018] : [off, z + push, L / 3 - 0.018, L]
      const y = r * H
      s.box(x, y, pz, w, H - 0.016, d, c, {bottom: push !== 0})
      const q = boki(x, pz, w, d, y)
      const face = (i: number, cols: number): void => {
        const wide = i % 2 ? d : w
        glass(s, g => {
          for (let m = 0; m < cols; m++)
            plate(
              g,
              q[i]!,
              ((m + 0.5) / cols - 0.5) * wide * 0.94,
              0.11,
              (wide / cols) * 0.5,
              0.24,
              nth(SZKLO, m + r),
              0.008,
              (r ? random() < 0.6 : true) ? 1 : 0
            )
        })
      }
      if (along) {
        if (k === 2) face(0, 5)
        if (k === 0) face(2, 5)
        face(1, 1)
        face(3, 1)
      } else {
        if (k === 2) face(1, 5)
        if (k === 0) face(3, 5)
        face(0, 1)
        face(2, 1)
      }
    }
  }
  const y = n * H
  s.box(0.2, y, z - 0.1, 0.36, 0.24, 0.3, nth(wood, 1), {top: '#8f8e95'})
  maszt(s, -0.3, y, z - 0.3, 0.8)
  // Zapasowy klocek czeka na chętnego
  s.add(new Shape().box(0, 0, 0, 0.7, 0.2, 0.2, nth(wood, 2)), 0.4, 0.012, 0.8, 0.3)
  wejscie(s, wall(0, z + L / 2 - 0.006, 0), '#7a4a34', {
    wide: 0.3,
    h: 0.44,
    deep: 0.18,
    hol: false,
    napis: nth(['NIE RUSZAĆ', 'OSTROŻNIE', 'TWÓJ RUCH'], v)
  })
  figure(s, -0.36, 0.72, 0.33, '#4f7390')
  przechodzien(s, 0.1, 0.8, v)
})

/** Krzywy pion: poziomica się pomyliła, inwestor nie */
export const krzywypion = odmiany(3, (s, v, random) => {
  plac(
    s,
    2,
    '#bfbbb2',
    [
      [-0.84, 0.84],
      [0.84, 0.84]
    ],
    v
  )
  const szklo = nth(
    [
      ['#5f8fae', '#6b9cbb', '#54829f'],
      ['#b5754a', '#c48456', '#a3673f'],
      ['#6f9a86', '#7daa95', '#628b78']
    ],
    v
  )
  const n = 18
  const lean = (t: number): Plan => prostokat(0.86, 0.96, -0.42 + t * 0.86, -0.22)
  const rings = pietrami(0.6, n, lean)
  pietra(s, prostokat(0.86, 0.96, -0.42, -0.22), 0, 1, {...HOL, mur: '#33363f'}, random, 0.6)
  skorupa(s, rings, {szklo, pas: '#e4e2da', wys: 0.72, co: 0.21, lit: 0.58}, random)
  const y = 0.6 + n * FLOOR
  // Krzyżowe zastrzały na bokach pokazują, że to celowo
  for (const z of [0.272, -0.712])
    for (let i = 0; i < 4; i++) {
      const [a, b] = [i / 4, (i + 1) / 4]
      const at = (t: number, m: number): Vec => [-0.42 + t * 0.86 + m * 0.43, 0.6 + t * n * FLOOR, z]
      beam(s, at(a, i % 2 ? 1 : -1), at(b, i % 2 ? -1 : 1), 0.045, 0.045, '#f1efe8')
    }
  attyka(s, lean(1), y, '#e4e2da', {h: 0.12})
  clutter(s, 0.44, y + 0.012, -0.22, 0.6, 0.7, random, 0.5)
  // Podparty kijem. Na wszelki wypadek gołąb pcha z drugiej strony.
  beam(s, [0.86, 0, -0.22], [0.36, 3.55, -0.22], 0.1, 0.1, '#a8753f', {caps: true})
  s.box(0.86, 0, -0.22, 0.24, 0.06, 0.24, '#8f8a84')
  s.as({season: 'czysty'}, q =>
    q
      .box(0.93, y - 0.12, -0.05, 0.1, 0.07, 0.07, '#9aa3ad', {bottom: true})
      .box(0.89, y - 0.05, -0.05, 0.05, 0.05, 0.045, '#7f8a96', {bottom: true})
  )
  wejscie(s, wall(-0.42, 0.26, 0), '#33363f', {wide: 0.5, deep: 0.22, napis: nth(['PION', 'POZIOM', 'PROSTO'], v)})
  parked(s, 0.3, 0.56, 0, 10, 0.95)
  bench(s, 0.2, 0.86, 0)
  przechodzien(s, -0.14, 0.7, v)
  globe(s, -0.8, 0.52, 0.44)
})

/** Żagiel: biurowiec płynie z wiatrem, kotwicę ma w piwnicy */
export const zagiel = odmiany(2, (s, v, random) => {
  plac(
    s,
    2,
    '#c9cdca',
    [
      [-0.84, 0.84],
      [0.84, 0.84]
    ],
    v
  )
  const szklo = nth(
    [
      ['#7fb5c9', '#8dc3d6', '#72a7bb'],
      ['#d9a08a', '#e6b09a', '#c98f7a']
    ],
    v
  )
  const n = 24
  const z = -0.34
  // Rzut to łuk: przód wybrzuszony, tył prosty; u góry żagiel się zwęża i przesuwa do masztu
  const luk = (t: number): Plan => {
    const w = 1.56 * (1 - t ** 2.1 * 0.86)
    const x = -0.78 + w / 2
    const belly = 0.72 * Math.sin(Math.PI * (0.32 + t * 0.6)) + 0.08
    const front = Array.from({length: 7}, (_, i) => {
      const u = i / 6
      return [x + (u - 0.5) * w, z + 0.12 + Math.sin(u * Math.PI) * belly] as const
    })
    return [...front, [x + w / 2, z - 0.24], [x - w / 2, z - 0.24]]
  }
  pietra(s, luk(0), 0, 1, {...HOL, mur: '#4b5563', co: 0.26}, random, 0.6)
  skorupa(s, pietrami(0.6, n, luk), {szklo, pas: '#f2f4f3', wys: 0.76, co: 0.24, lit: 0.55}, random)
  const y = 0.6 + n * FLOOR
  wieko(s, luk(1), y, '#dfe6ea')
  // Maszt z bomem i proporczyk
  const mast = nth(['#f4f6f7', '#5a4038'], v)
  s.box(-0.83, 0, z - 0.06, 0.09, y + 1.5, 0.11, mast, {taper: 0.4})
  for (const t of [0.24, 0.5, 0.74]) {
    const w = 1.56 * (1 - t ** 2.1 * 0.86)
    s.box(-0.78 + w / 2, 0.6 + t * n * FLOOR - 0.03, z - 0.28, w, 0.06, 0.09, mast, {bottom: true})
  }
  s.as({sway: 0.5, season: 'czysty'}, q => {
    const p = y + 1.46
    q.tri([-0.82, p, z - 0.06], [-0.82, p - 0.3, z - 0.06], [-0.3, p - 0.16, z - 0.06], '#c9372c').tri(
      [-0.82, p - 0.3, z - 0.06],
      [-0.82, p, z - 0.06],
      [-0.3, p - 0.16, z - 0.06],
      '#a82a22'
    )
  })
  neon(s, q => q.box(-0.83, y + 1.5, z - 0.06, 0.05, 0.05, 0.05, '#ff4a35'))
  // Fontanna udaje morze
  s.as({gloss: 0.9, season: 'czysty'}, q => plyta(q, kolo(10, 0.3, 0.52, 0.66, 0.2), 0, 0.035, '#46abd0'))
  for (const [x, p] of [
    [0.42, 0.64],
    [0.6, 0.68]
  ] as const)
    s.lathe(
      x,
      0.03,
      p,
      [
        [0.03, 0],
        [0.012, 0.16],
        [0.04, 0.2],
        [0, 0.22]
      ],
      '#d9f0f7',
      5
    )
  wejscie(s, wall(-0.06, 0.38, 0.06), '#f2f4f3', {wide: 0.5, deep: 0.2, napis: nth(['ŻAGIEL', 'SZKWAŁ'], v)})
  bench(s, -0.5, 0.82, 0)
  przechodzien(s, 0.12, 0.78, v)
})

/** Kryształ: rośnie sam, pod warunkiem że płacisz na czas */
export const krysztal = odmiany(3, (s, v, random) => {
  plac(
    s,
    2,
    '#b9b6bf',
    [
      [-0.84, 0.8],
      [0.84, 0.8]
    ],
    v
  )
  const szklo = nth(
    [
      ['#8a7fc0', '#a094d6', '#766bab'],
      ['#5fa9a4', '#74c0ba', '#4f9590'],
      ['#c07f9a', '#d695b0', '#a96c86']
    ],
    v
  )
  const spike = (x: number, z: number, r: number, h: number, seed: number, dx: number, dz: number, n: number): void => {
    // Ostrosłup z odchyloną osią; na każdym piętrze te same kanty, więc wygląda jak wyrośnięty, a nie zbudowany
    const plan = (t: number): Plan => {
      const k = t < 0.12 ? 0.8 + t * 1.7 : t < 0.72 ? 1 - (t - 0.12) * 0.28 : (1 - (t - 0.72) / 0.28) * 0.83 + 0.02
      return obroc(kolo(6, r * k), seed * 0.5, 1, x + dx * t, z + dz * t)
    }
    skorupa(s, pietrami(0, n, plan, h / n), {szklo, wys: 1, co: 0.26, lit: 0.42}, random)
  }
  spike(0, -0.2, 0.52, 9.4, v + 1, 0.12, -0.05, 22)
  spike(0.48, 0.06, 0.32, 5.2, v + 2, 0.12, 0.06, 12)
  spike(-0.5, -0.02, 0.34, 6.4, v + 3, -0.1, 0, 15)
  spike(-0.32, -0.66, 0.22, 4.2, v + 5, -0.06, -0.04, 10)
  spike(0.5, -0.6, 0.24, 7, v + 4, 0.08, -0.04, 16)
  // Drobne kryształki przy ziemi świecą, żeby nikt się nie potknął
  neon(
    s,
    q => {
      for (let i = 0; i < 9; i++) {
        const a = 0.3 + i * 0.34
        const [x, z] = [Math.cos(a) * 0.8 * (i % 2 ? 1 : 0.86), 0.05 + Math.sin(a) * 0.6]
        if (Math.abs(x) < 0.26 && z > 0.2) continue
        q.lathe(
          x,
          0,
          z,
          [
            [0.045, 0],
            [0.06, 0.12 + (i % 3) * 0.05],
            [0, 0.22 + (i % 3) * 0.08]
          ],
          nth(szklo, i),
          5,
          i
        )
      }
    },
    0.5
  )
  wejscie(s, wall(0, 0.27, 0), '#33303f', {wide: 0.46, deep: 0.24, napis: nth(['KRYSZTAŁ', 'SZMARAGD', 'RUBIN'], v)})
  slab(s, wall(0, 0.26, 0), 0, 0, 0.56, 0.6, 0.02, '#4b4759', {bottom: false})
  bench(s, 0.42, 0.82, 0)
  przechodzien(s, -0.2, 0.72, v)
  shine(shine(s, 0.4, 0.4, 1, nth(['#b59aff', '#7ff0e0', '#ff9ac0'], v), 0.7), -0.4, 0.4, 1, nth(['#b59aff', '#7ff0e0', '#ff9ac0'], v), 0.7)
})

/** Falujące balkony: na czternastym piętrze choroba morska */
export const falujacy = odmiany(3, (s, v, random) => {
  plac(
    s,
    2,
    '#c4c2ba',
    [
      [-0.86, 0.86],
      [0.86, 0.86]
    ],
    v
  )
  const plyty = nth(['#f4f2ec', '#e8d2b4', '#c9dbe0'], v)
  const [z, n] = [-0.16, 20]
  const core = sciety(1.02, 0.94, 0.14, 0, z)
  pietra(s, core, 0, 1, {...HOL, mur: '#4b5563'}, random, 0.62)
  const y0 = 0.62
  pietra(s, core, y0, n, {mur: '#5f7686', szklo: SZKLO, co: 0.215, okno: 0.86, wys: 0.8, lit: 0.6}, random)
  const m = 18
  for (let r = 0; r <= n; r++) {
    // Każda płyta to ten sam owal z trochę inną falą
    const plan = Array.from({length: m}, (_, i) => {
      const a = -Math.PI / 2 + (i / m) * Math.PI * 2
      const wave = 0.1 * Math.sin(a * 3 + r * 0.42 + v) + 0.06 * Math.sin(a * 2 - r * 0.27)
      const sq = 1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)), 0.78)
      return [Math.cos(a) * (0.6 + wave) * sq, z - Math.sin(a) * (0.56 + wave) * sq] as const
    })
    plyta(s, plan, y0 + r * FLOOR - 0.03, 0.055, plyty)
  }
  const top = y0 + n * FLOOR + 0.025
  s.box(0, top, z, 0.6, 0.3, 0.5, '#5f7686', {top: '#8fae5a'})
  for (const [x, p] of [
    [-0.42, z + 0.3],
    [0.44, z + 0.26],
    [0.42, z - 0.36]
  ] as const)
    kepa(s, x, top, p, 0.11, Math.round(x * 10) + 6)
  maszt(s, 0, top + 0.3, z, 0.9)
  wejscie(s, wall(0, z + 0.47, 0), '#33363f', {wide: 0.56, deep: 0.3, napis: nth(['FALA', 'PRZYPŁYW', 'BRYZA'], v)})
  parked(s, -0.4, 0.8, 0, 8, 0.95)
  bench(s, 0.42, 0.84, 0)
  przechodzien(s, 0.16, 0.74, v)
})

/** Pagodowiec: dach na każdym piętrze, bo nigdy nie wiadomo, które zaleje */
export const pagodowiec = odmiany(2, (s, v, random) => {
  plac(
    s,
    2,
    '#c9bda6',
    [
      [-0.86, 0.6],
      [0.86, 0.6]
    ],
    v
  )
  const mur = nth(['#b5402f', '#efe2c4'], v)
  const roof = nth(['#2f6b5f', '#3f4a5a'], v)
  const gold = '#d9a836'
  const z = -0.14
  let y = 0
  const tiers = 8
  for (let k = 0; k < tiers; k++) {
    const w = 1.36 - k * 0.12
    const n = k ? 2 : 1
    y = pietra(
      s,
      prostokat(w, w, 0, z),
      y,
      n,
      k
        ? {
            mur,
            szklo: ['#e9c98a', '#7fa3b0', '#dcb878'],
            co: 0.18,
            okno: 0.62,
            wys: 0.6,
            lit: 0.72,
            zebro: shade(mur, 0.75),
            zebroCo: 2,
            zebroDeep: 0.02
          }
        : {...HOL, mur: shade(mur, 0.7), zebro: mur, zebroDeep: 0.03},
      random,
      k ? FLOOR : 0.64
    )
    // Dach z zadartymi rogami
    const [o, i, h] = [w / 2 + 0.2, w / 2 - 0.07, 0.24]
    for (const a of [0, 1, 2, 3]) {
      const p = (px: number, py: number, pz: number): Vec => {
        const [c, n1] = [Math.cos((a * Math.PI) / 2), Math.sin((a * Math.PI) / 2)]
        return [px * c + pz * n1, y + py, z - px * n1 + pz * c]
      }
      const c = shade(roof, a % 2 ? 0.92 : 1.05)
      const [l, l2, r2, r] = [p(-o, 0.11, o), p(-o * 0.5, 0, o * 0.97), p(o * 0.5, 0, o * 0.97), p(o, 0.11, o)]
      const [tl, tr] = [p(-i, h, i), p(i, h, i)]
      const [ml, mr] = [p(-i * 0.5, h, i), p(i * 0.5, h, i)]
      s.quad(l, l2, ml, tl, c).quad(l2, r2, mr, ml, shade(c, 1.06)).quad(r2, r, tr, mr, c)
      const u = (q: Vec): Vec => [q[0], q[1] - 0.03, q[2]]
      const [il, ir] = [p(-w / 2, -0.02, w / 2), p(w / 2, -0.02, w / 2)]
      s.quad(u(l2), u(l), il, il, shade(roof, 0.55))
        .quad(u(r2), u(l2), il, ir, shade(mur, 0.6))
        .tri(u(r), u(r2), ir, shade(roof, 0.55))
        .tri(u(l2), u(l), il, shade(roof, 0.55))
      s.quad(u(l), u(l2), l2, l, gold).quad(u(l2), u(r2), r2, l2, gold).quad(u(r2), u(r), r, r2, gold)
      if (k % 2 === 0)
        neon(
          s,
          g =>
            g.lathe(
              p(o * 0.94, 0, o * 0.94)[0],
              y - 0.08,
              p(o * 0.94, 0, o * 0.94)[2],
              [
                [0.02, 0],
                [0.04, 0.05],
                [0.02, 0.12]
              ],
              '#ff6a3a',
              6
            ),
          0.7
        )
    }
    y += h * 0.55
  }
  s.box(0, y, z, 0.36, 0.24, 0.36, mur)
  for (let i = 0; i < 5; i++) s.cylinder(0, y + 0.24 + i * 0.17, z, 0.13 - i * 0.018, 0.045, gold, {sides: 8})
  s.cylinder(0, y + 0.24, z, 0.026, 1.3, gold, {sides: 6, r2: 0.008})
  wejscie(s, wall(0, z + 0.68, 0), shade(mur, 0.6), {wide: 0.5, h: 0.5, deep: 0.2})
  // Lwy strażnicy i stoisko z pierożkami
  for (const x of [-0.4, 0.4]) {
    s.box(x, 0, 0.84, 0.16, 0.16, 0.16, '#a39d92')
    s.box(x, 0.16, 0.82, 0.09, 0.09, 0.13, gold)
      .box(x, 0.22, 0.88, 0.11, 0.11, 0.08, shade(gold, 0.85))
      .box(x, 0.24, 0.925, 0.05, 0.05, 0.03, gold)
  }
  przechodzien(s, 0.16, 0.86, v)
  shine(s, 0, 0.75, 1.3, '#ffb060', 0.9)
})

/** Rakieta: odlot planowany, silniki w leasingu, mieszkańcy przypięci */
export const rakieta = odmiany(3, (s, v, random) => {
  plac(s, 2, '#a9a6a4', [], v)
  const [body, fin] = nth(
    [
      ['#efece4', '#c9372c'],
      ['#c9d3d8', '#e0a92e'],
      ['#e3c9a8', '#2f6f7a']
    ] as const,
    v
  )
  const z = -0.1
  const n = 24
  const sides = 12
  const r = (t: number): number =>
    t < 0.62 ? 0.4 + 0.16 * Math.sin((t / 0.62) * Math.PI * 0.62) : 0.549 * Math.sqrt(Math.max(0.001, 1 - ((t - 0.62) / 0.4) ** 2))
  const y0 = 0.72
  const rings = pietrami(y0, n, t => kolo(sides, r(t), 0, z))
  bryla(s, rings, (i, k) => (i === 7 || i === 15 ? fin : i > n - 6 ? shade(fin, 0.94 + (k % 2) * 0.1) : shade(body, 0.95 + (k % 2) * 0.07)))
  // Bulaje w szachownicę
  for (let i = 1; i < n - 6; i++) {
    if (i === 7 || i === 15) continue
    for (let k = i % 2; k < sides; k += 2) {
      const {w} = scianyPlanu(rings[i]!.plan, rings[i]!.y)[k]!
      krag(s, w, 0, FLOOR * 0.5, 0.095, shade(body, 0.7), 0.012, 0, 8)
      const lit = random() < 0.6 ? 1 : 0
      glass(s, g => krag(g, w, 0, FLOOR * 0.5, 0.07, T.szyba, 0.018, lit, 8))
    }
  }
  const top = y0 + n * FLOOR
  maszt(s, 0, top - 0.04, z, 1, fin)
  // Cztery stateczniki, dysza i kłęby pary, w których jest recepcja
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4
    const [c, q] = [Math.cos(a), Math.sin(a)]
    const p = (d: number, y: number, m: number): Vec => [c * d - q * m, y, z + q * d + c * m]
    const pts: readonly (readonly [number, number])[] = [
      [0.36, 3.1],
      [0.36, 0.95],
      [0.88, 0],
      [0.92, 0.9]
    ]
    for (const m of [0.035, -0.035]) {
      const [A, B, C, D] = pts.map(([d, y]) => p(d, y, m)) as [Vec, Vec, Vec, Vec]
      if (m > 0) s.quad(D, C, B, A, fin)
      else s.quad(A, B, C, D, fin)
    }
    const edge = [pts[0]!, pts[3]!, pts[2]!, pts[1]!]
    for (let k = 0; k < 3; k++) {
      const [e, g] = [edge[k]!, edge[k + 1]!]
      s.quad(p(e[0], e[1], 0.035), p(e[0], e[1], -0.035), p(g[0], g[1], -0.035), p(g[0], g[1], 0.035), shade(fin, 0.75)).quad(
        p(g[0], g[1], 0.035),
        p(g[0], g[1], -0.035),
        p(e[0], e[1], -0.035),
        p(e[0], e[1], 0.035),
        shade(fin, 0.75)
      )
    }
  }
  s.lathe(
    0,
    0.5,
    z,
    [
      [0.36, 0],
      [0.24, 0.24]
    ],
    '#4b505b',
    10
  )
  pietra(s, kolo(8, 0.34, 0, z), 0, 1, {...HOL, mur: '#5a5f68', co: 0.27}, random, 0.52)
  neon(
    s,
    q =>
      q.lathe(
        0,
        0.5,
        z,
        [
          [0.355, 0],
          [0.33, -0.001]
        ],
        '#ffb04a',
        10
      ),
    0.8
  )
  s.as({season: 'czysty'}, q => {
    for (let i = 0; i < 9; i++) {
      const a = 0.9 + (i / 9) * Math.PI * 1.75
      q.ico(Math.sin(a + Math.PI * 0.05) * 0.6, 0.08, z + Math.cos(a) * 0.56, 0.14 + (i % 3) * 0.045, ['#f4f4f2', '#e4e6e8', '#d8dcdf'], {
        jag: 0.1,
        squash: 0.75,
        seed: i,
        flat: 0.6
      })
    }
  })
  wejscie(s, wall(0, z + 0.32, 0), fin, {wide: 0.26, h: 0.44, deep: 0.3, hol: false})
  sign(s, wall(0, 0.72, 0), nth(['START', 'ODLOT', 'BAZA'], v), 0, 0.42, 0.1, '#26262e', '#ffd27a', {neon: 1})
  for (const m of [-0.22, 0.22]) s.box(m, 0, 0.71, 0.025, 0.42, 0.025, '#33343c')
  figure(s, 0.42, 0.72, 0.34, '#f4f4f2', {hair: '#33343c'})
  s.as({gloss: 0.7}, q => q.ico(0.42, 0.32, 0.72, 0.075, '#dfe9ee'))
  przechodzien(s, -0.5, 0.8, v)
})

/** Siatka: szkielet na wierzchu, wstyd w środku */
export const siatkowiec = odmiany(3, (s, v, random) => {
  plac(
    s,
    2,
    '#bcbab4',
    [
      [-0.86, 0.86],
      [0.86, 0.86]
    ],
    v
  )
  const rama = nth(['#f1efe8', '#c9573a', '#33363f'], v)
  const szklo = nth([SZKLO, ['#7f9aa8', '#8ca8b5', '#728d9a'], ['#a9c4c0', '#b8d2ce', '#9ab5b1']] as const, v)
  const z = -0.1
  const sides = 10
  const n = 22
  const r = (t: number): number => 0.6 + 0.14 * Math.sin(t * Math.PI * 0.95) - t * 0.14
  const y0 = 0.6
  const H = n * FLOOR
  pietra(s, kolo(sides, 0.55, 0, z), 0, 1, {...HOL, mur: '#4b5563', co: 0.36}, random, y0)
  skorupa(
    s,
    pietrami(y0, n, t => kolo(sides, r(t), 0, z)),
    {szklo, pas: shade(szklo[0]!, 0.7), wys: 0.84, co: 0.2, lit: 0.55},
    random
  )
  // Ukośna krata biegnie przez całą wysokość w dwie strony
  const steps = 11
  const at = (i: number, k: number): Vec => {
    const p = kolo(sides, r(i / steps) + 0.02, 0, z)
    const j = ((Math.floor(k) % sides) + sides) % sides
    if (Number.isInteger(k)) return [p[j]![0], y0 + (i / steps) * H, p[j]![1]]
    const [a, b] = [p[j]!, p[(j + 1) % sides]!]
    return [(a[0] + b[0]) / 2, y0 + (i / steps) * H, (a[1] + b[1]) / 2]
  }
  for (let i = 0; i < steps; i++)
    for (let k = 0; k < sides; k++)
      for (const m of [0.5, -0.5]) beam(s, at(i, k + (i % 2 ? 0.5 : 0)), at(i + 1, k + (i % 2 ? 0.5 : 0) + m), 0.034, 0.05, rama)
  for (const i of [0, steps]) plyta(s, kolo(sides, r(i / steps) + 0.05, 0, z), y0 + (i / steps) * H - 0.03, 0.07, rama)
  const top = y0 + H
  bryla(
    s,
    [
      {plan: kolo(sides, r(1) - 0.04, 0, z), y: top + 0.04},
      {plan: kolo(sides, 0.28, 0, z), y: top + 0.36},
      {plan: kolo(sides, 0.05, 0, z), y: top + 0.52}
    ],
    (i, k) => nth(szklo, i + k)
  )
  maszt(s, 0, top + 0.5, z, 1.1, rama)
  wejscie(s, wall(0, z + 0.525, 0), rama, {wide: 0.32, deep: 0.26, napis: nth(['SIATKA', 'KRATA', 'RUSZT'], v)})
  bench(s, -0.42, 0.84, 0)
  parked(s, 0.44, 0.84, 0, 13, 0.95)
  przechodzien(s, 0.12, 0.8, v)
})

/** Serowiec: dziury w cenie, mysz w zarządzie wspólnoty */
export const serowiec = odmiany(2, (s, v, random) => {
  plac(
    s,
    2,
    '#cfc6b0',
    [
      [-0.84, 0.84],
      [0.86, 0.3]
    ],
    v
  )
  const c = nth(['#f0c23a', '#e8a24a'], v)
  const rind = nth(['#d98a2a', '#b5503a'], v)
  // Trójkątny kawałek stoi na sztorc, skórką do tyłu
  const plan: Plan = [
    [-0.82, 0.42],
    [0.74, 0.42],
    [0.86, 0.1],
    [0.86, -0.74],
    [0.7, -0.86]
  ]
  const n = 14
  const y0 = 0.6
  const H = n * FLOOR
  bryla(
    s,
    [
      {plan, y: 0},
      {plan, y: y0 + H}
    ],
    () => c
  )
  const walls = scianyPlanu(plan, 0)
  for (const k of [2, 3]) plate(s, walls[k]!.w, 0, 0, walls[k]!.wide, y0 + H, rind, 0.004)
  // Dziury: każda to okrągłe okno innej wielkości, a niektóre są po prostu dziurami
  const holes = (w: Wall, wide: number, seed: number): void => {
    for (let r = 0; r < n; r++) {
      const cols = Math.max(1, Math.floor(wide / 0.36))
      for (let i = 0; i < cols; i++) {
        const size = 0.09 + ((r * 7 + i * 5 + seed) % 5) * 0.018
        const a = ((i + 0.5) / cols - 0.5) * wide * 0.94 + (((r * 3 + i + seed) % 3) - 1) * 0.045
        const y = y0 + (r + 0.5) * FLOOR + (((r + i * 2) % 3) - 1) * 0.05
        krag(s, w, a, y, size + 0.03, shade(c, 0.76), 0.007, 0, 9)
        const lit = random() < 0.65 ? 1 : 0
        glass(s, g => krag(g, w, a - 0.008, y - 0.01, size, T.szyba, 0.012, lit, 9))
      }
    }
  }
  holes(walls[0]!.w, walls[0]!.wide, 1)
  holes(walls[4]!.w, walls[4]!.wide, 4)
  holes({...walls[2]!.w}, walls[2]!.wide, 2)
  const top = y0 + H
  // Mysz ma penthouse i ogon za krawędzią
  s.as({season: 'czysty'}, q => {
    const [mx, mz] = [0.4, -0.16]
    q.ico(mx, top + 0.17, mz, 0.24, ['#a3a0a8', '#96939b', '#b0adb5'], {squash: 0.8, flat: 0.8, seed: 2})
    q.ico(mx - 0.22, top + 0.24, mz + 0.1, 0.14, ['#b0adb5', '#a3a0a8'], {seed: 3})
    for (const m of [-0.09, 0.11])
      q.barrel(mx - 0.2 + m, top + 0.4, mz + 0.06 - m * 0.4, 0.085, 0.03, '#a3a0a8', {along: 'z', sides: 9, cap: '#e8a9a4'})
    q.box(mx - 0.33, top + 0.2, mz + 0.19, 0.035, 0.035, 0.035, '#33343c')
    for (const m of [-0.06, 0.04]) q.box(mx - 0.25 + m, top + 0.28, mz + 0.2 - m * 0.3, 0.03, 0.035, 0.02, '#26262e')
    q.tube(
      [
        [mx + 0.2, top + 0.06, mz - 0.1],
        [mx + 0.42, top + 0.05, mz - 0.1],
        [mx + 0.48, top - 0.3, mz - 0.1],
        [mx + 0.5, top - 0.7, mz - 0.02]
      ],
      0.022,
      '#d99a94',
      {sides: 5, r2: 0.01}
    )
  })
  maszt(s, 0.7, top, -0.7, 0.7)
  wejscie(s, wall(0.1, 0.42, 0), '#a8632a', {wide: 0.5, deep: 0.2, napis: nth(['GOUDA', 'OSCYP'], v)})
  // Okruchy na placu
  for (const [x, z, k] of [
    [-0.4, 0.72, 0.12],
    [0.56, 0.8, 0.08],
    [-0.2, 0.86, 0.06]
  ] as const)
    s.ico(x, k * 0.5, z, k, [c, shade(c, 0.92)], {jag: 0.2, squash: 0.8, seed: Math.round(x * 9)})
  bench(s, 0.28, 0.86, 0)
  przechodzien(s, 0, 0.74, v)
})

/** Stumetrowa iglica: ostatnie piętro widzi jutro o kwadrans wcześniej */
export const iglica = odmiany(3, (s, v, random) => {
  plac(
    s,
    2,
    '#c1c3c4',
    [
      [-0.86, 0.86],
      [0.86, 0.86],
      [-0.88, -0.88]
    ],
    v
  )
  const szklo = nth(
    [
      ['#6fa3c4', '#7fb3d3', '#6093b3'],
      ['#8f9aa8', '#9ea9b7', '#808b99'],
      ['#5f9a92', '#6eaaa2', '#528a82']
    ],
    v
  )
  const rama = nth(['#eef2f4', '#d9c08a', '#e6ede9'], v)
  const z = -0.12
  let y = pietra(s, sciety(1.44, 1.3, 0.24, 0, z), 0, 1, {...HOL, mur: '#33404e', zebro: rama, zebroDeep: 0.03}, random, 0.66)
  plyta(s, sciety(1.54, 1.4, 0.26, 0, z), y - 0.02, 0.06, rama)
  // Cztery teleskopowe segmenty, każdy węższy, każdy z pierścieniem światła
  for (const [k, [w, n]] of (
    [
      [1.34, 11],
      [1.04, 10],
      [0.74, 9],
      [0.46, 7]
    ] as const
  ).entries()) {
    const c = w * 0.18
    const low = y
    skorupa(
      s,
      pietrami(y, n, t => sciety(w - t * 0.1, (w - t * 0.1) * 0.92, c, 0, z)),
      {szklo, pas: shade(szklo[2]!, 0.75), wys: 0.86, co: w > 1 ? 0.22 : 0.2, lit: 0.55},
      random
    )
    y += n * FLOOR
    for (const m of [0, 2, 4, 6]) {
      const [a, b] = [sciety(w, w * 0.92, c, 0, z)[m]!, sciety(w - 0.1, (w - 0.1) * 0.92, c, 0, z)[m]!]
      beam(s, [a[0], low, a[1]], [b[0], y, b[1]], 0.035, 0.035, rama)
    }
    plyta(s, sciety(w - 0.04, (w - 0.04) * 0.92, c, 0, z), y - 0.01, 0.08, rama)
    neon(
      s,
      q => {
        for (const {w: e, wide} of scianyPlanu(sciety(w - 0.03, (w - 0.03) * 0.92, c, 0, z), y - 0.05))
          plate(q, e, 0, 0, wide, 0.03, nth(['#9fe0ff', '#ffd98a', '#9fffe0'], v), 0.004)
      },
      0.8
    )
    y += 0.07
    if (k < 3) for (const m of [-1, 1]) kepa(s, m * (w / 2 - 0.12), y, z + w * 0.4, 0.07, k + m + 3)
  }
  bryla(
    s,
    [
      {plan: kolo(6, 0.17, 0, z), y},
      {plan: kolo(6, 0.09, 0, z), y: y + 1.2},
      {plan: kolo(6, 0.012, 0, z), y: y + 3.4}
    ],
    (i, k) => shade(rama, 0.9 + ((i + k) % 2) * 0.1)
  )
  for (const t of [0.7, 1.4, 2.1]) neon(s, q => q.cylinder(0, y + t, z, 0.13 - t * 0.035, 0.03, '#ff5a45', {sides: 6}))
  wejscie(s, wall(0, z + 0.65, 0), '#33404e', {wide: 0.8, h: 0.54, deep: 0.24, napis: nth(['STO METRÓW', 'WYŻEJ', 'SZPIC'], v)})
  for (const x of [-0.42, 0.42]) globe(s, x, 0.86, 0.46)
  parked(s, 0, 0.93, 0, 11, 0.6)
  przechodzien(s, 0.26, 0.82, v)
})
