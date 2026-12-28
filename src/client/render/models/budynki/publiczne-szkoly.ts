import {Shape, shade, type Vec} from '../../kit.ts'
import {
  antenna,
  bench,
  bush,
  clockFace,
  door,
  fence,
  fenced,
  flagpole,
  flatRoof,
  flowers,
  gableRoof,
  glass,
  globe,
  hedge,
  lawn,
  neon,
  nth,
  on,
  type Pane,
  pane,
  panes,
  parked,
  patch,
  paving,
  plate,
  roofSign,
  shell,
  shine,
  sign,
  slab,
  spin,
  spire,
  T,
  table,
  tree,
  wall,
  wallOf
} from '../miasto/klocki.ts'
import {variants} from '../tools.ts'
import {ganek, gmach, gwiazda, jupiter, ktos, kula, okrag, placka, TAU, znak, ZLOTO} from './publiczne-czesci.ts'

// Od żłobka po liceum. Front na +Z.

/** Kogucik na dachu, który naprawdę pokazuje wiatr */
function kogucik(s: Shape, x: number, y: number, z: number, color = ZLOTO): Shape {
  s.box(x, y, z, 0.014, 0.12, 0.014, T.czern)
  const one = new Shape()
  one.box(0, 0, 0, 0.17, 0.012, 0.012, T.czern, {bottom: true})
  one.box(0.01, 0.012, 0, 0.09, 0.05, 0.016, color, {bottom: true, taper: 0.7}).box(0.055, 0.05, 0, 0.03, 0.045, 0.016, color)
  one.box(-0.055, 0.03, 0, 0.04, 0.07, 0.014, shade(color, 0.85)).box(0.062, 0.095, 0, 0.022, 0.018, 0.012, '#cf3a2e')
  return spin(s, {shape: one, x, y: y + 0.12, z, axis: 'y', spins: 22})
}

/** Wiejska szkółka: jedna klasa, dzwonek na wieżyczce i zadanie, nad którym myśli cała wieś */
export const szkolka = variants(3, (v, random) => {
  const s = new Shape()
  const [mur, dach, drzwi] = nth(
    [
      ['#b5483a', '#59626f', '#f2eee4'],
      ['#e3bd72', '#8f4a35', '#2f6f4a'],
      ['#8aa88f', '#6f4a3a', '#7a3b35']
    ] as const,
    v
  )
  lawn(s, 0, 0, 0.99, 0.99)
  patch(s, 0, 0.34, 0.18, 0.3, T.sciezka)
  const [z, w, d, h] = [-0.14, 0.6, 0.56, 0.46]
  s.box(0, 0, z, w + 0.05, 0.05, d + 0.05, '#8f8a84')
  shell(s, 0, 0.05, z, w, h, d, mur)
  for (const k of [0, 1, 2, 3] as const) {
    const q = wallOf(0, z, w, d, k, 0.05)
    for (let i = 1; i < 6; i++) plate(s, q, 0, i * 0.075, k % 2 ? d : w, 0.008, shade(mur, 0.8), 0.003)
    for (const m of [-1, 1]) slab(s, q, m * ((k % 2 ? d : w) / 2 - 0.014), 0, 0.028, h, 0.01, T.biel, {bottom: false})
  }
  gableRoof(s, 0, 0.05 + h, z, w, 0.27, d, dach, {along: 'z', wall: mur, eave: 0.06, verge: 0.05})
  const f = wallOf(0, z, w, d, 0, 0.05)
  door(s, f, 0, drzwi, {wide: 0.14, h: 0.3, step: false, frame: T.biel})
  const okna: Pane = {frame: T.biel, sill: T.biel, bars: [1, 2], lit: 1}
  for (const a of [-0.19, 0.19]) pane(s, f, a, 0.13, 0.11, 0.2, random, okna)
  for (const k of [1, 3] as const) panes(s, wallOf(0, z, w, d, k, 0.05), [-0.17, 0, 0.17], [0.13], 0.11, 0.2, random, okna)
  sign(s, f, 'SZKOŁA', 0, 0.43, 0.065, T.biel, mur, {pad: 0.02, deep: 0.025, neon: 0.25})
  // Wieżyczka z dzwonkiem, który słychać przez trzy pola
  const [ty, tz] = [0.66, 0.04]
  shell(s, 0, ty, tz, 0.15, 0.13, 0.15, mur)
  for (const [i, j] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1]
  ] as const)
    s.box(i * 0.062, ty + 0.13, tz + j * 0.062, 0.024, 0.14, 0.024, T.biel)
  s.box(0, ty + 0.12, tz, 0.17, 0.02, 0.17, T.biel, {bottom: true})
  s.as({gloss: 0.6}, q =>
    q.lathe(
      0,
      ty + 0.155,
      tz,
      [
        [0.048, 0],
        [0.03, 0.03],
        [0.024, 0.07],
        [0, 0.09]
      ],
      ZLOTO,
      7
    )
  )
  spire(s, 0, ty + 0.27, tz, 0.14, 0.18, dach, 4, null)
  kogucik(s, 0, ty + 0.43, tz)
  // Lekcja na dworze: tablica, zadanie i trzy różne odpowiedzi
  for (const m of [-0.09, 0.09]) s.box(-0.3 + m, 0, 0.22, 0.016, 0.26, 0.016, T.drewnoC)
  s.box(-0.3, 0.11, 0.22, 0.24, 0.16, 0.014, T.drewno, {bottom: true})
  const t = wall(-0.3, 0.227, 0)
  plate(s, t, 0, 0.12, 0.215, 0.135, '#2f5a4a', 0.004)
  sign(s, t, '2+2?', 0, 0.19, 0.06, null, T.biel, {neon: 0.1})
  for (let i = 0; i < 3; i++) ktos(s, -0.41 + i * 0.11, 0.38 + (i % 2) * 0.03, i + v * 2, {h: 0.17, turn: Math.PI})
  ktos(s, -0.12, 0.26, 5, {h: 0.25, color: '#5a4a6a', hair: '#cfd0cc'})
  flagpole(s, 0.24, 0.36, 0.62)
  tree(s, 0.4, 0.28, 0.5, v * 3 + 2)
  // Szczapy pod piec: każdy uczeń przynosi jedną
  for (let i = 0; i < 5; i++)
    s.box(0.41, (i > 2 ? 1 : 0) * 0.045, -0.24 + (i % 3) * 0.055 + (i > 2 ? 0.027 : 0), 0.13, 0.042, 0.048, '#c69a62')
  s.box(0.2, 0.55, z - 0.16, 0.06, 0.24, 0.06, '#8d8a86').box(0.2, 0.79, z - 0.16, 0.09, 0.025, 0.09, T.czern, {bottom: true})
  fence(s, -0.48, 0.48, -0.12, 0.48, 'sztachety', T.biel, 0.12)
  fence(s, 0.12, 0.48, 0.48, 0.48, 'sztachety', T.biel, 0.12)
  return shine(s, 0, 0.25, 1.1, '#ffd9a0', 0.9)
})

/** Wózek dziecięcy, zaparkowany równiej niż niejedno auto */
function wozek(s: Shape, x: number, z: number, color: string, turn: number): void {
  const one = new Shape()
  one.box(0, 0.045, 0, 0.12, 0.055, 0.075, color, {taper: 1.15, bottom: true})
  one.box(-0.035, 0.1, 0, 0.065, 0.05, 0.085, shade(color, 0.85), {taperZ: 0.6})
  one.tube(
    [
      [0.055, 0.08, 0],
      [0.115, 0.15, 0]
    ],
    0.007,
    T.czern,
    {sides: 3}
  )
  for (const a of [-0.04, 0.04]) for (const b of [-0.036, 0.036]) one.barrel(a, 0.024, b, 0.024, 0.012, T.czern, {along: 'z', sides: 6})
  s.add(one, x, 0.012, z, turn)
}

/** Żłobek: na dachu kręci się karuzela znad łóżeczka, przed wejściem korek wózków */
export const zlobek = variants(3, (v, random) => {
  const s = new Shape()
  const [mur, a, b] = nth(
    [
      ['#f3dfc4', '#7fb9c9', '#ef9fa8'],
      ['#d9e6d2', '#e8b04a', '#8a9fd0'],
      ['#f0d3d6', '#7fb08a', '#e8b04a']
    ] as const,
    v
  )
  paving(s, 0, 0, 0.99, 0.99, 0.2, '#d3cbbb')
  const [z, w, d, h] = [-0.14, 0.84, 0.6, 0.56]
  s.bevel(0, 0, z, w, h, d, mur, {r: 0.07, edge: shade(mur, 1.04)})
  const f = wallOf(0, z, w, d, 0)
  // Okrągłe okna w kolorowych obwódkach
  for (const [i, x] of [-0.28, 0.28].entries()) {
    const c = i ? a : b
    znak(
      s,
      f,
      Array.from({length: 10}, (_, k) => [x + Math.cos((k / 10) * TAU) * 0.115, 0.3 + Math.sin((k / 10) * TAU) * 0.115]),
      c,
      0.006
    )
    glass(s, q =>
      q.as({glow: 1}, g =>
        znak(
          g,
          f,
          Array.from({length: 10}, (_, k) => [x + Math.cos((k / 10) * TAU) * 0.085, 0.3 + Math.sin((k / 10) * TAU) * 0.085]),
          T.szyba,
          0.012
        )
      )
    )
  }
  door(s, f, 0, a, {wide: 0.16, h: 0.34, frame: T.biel, step: true})
  ganek(s, f, 0, 0.4, 0.28, 0.14, b)
  sign(s, f, 'ŻŁOBEK', 0, 0.55, 0.075, T.biel, shade(a, 0.7), {neon: 0.6})
  for (const k of [1, 2, 3] as const)
    panes(s, wallOf(0, z, w, d, k), k === 2 ? [-0.24, 0, 0.24] : [-0.14, 0.14], [0.2], 0.13, 0.2, random, {
      frame: k === 2 ? a : b,
      lit: 0.9
    })
  // Karuzela: gwiazdka, kaczka, księżyc i lokomotywa
  s.tube(
    [
      [-0.3, h, z - 0.18],
      [-0.3, h + 0.5, z - 0.18],
      [-0.22, h + 0.62, z - 0.12],
      [0, h + 0.64, z]
    ],
    0.022,
    T.biel,
    {sides: 6}
  )
  const mobil = new Shape().look({season: 'czysty'})
  mobil.cylinder(0, 0, 0, 0.05, 0.03, a, {sides: 8})
  for (let i = 0; i < 4; i++) {
    const t = (i / 4) * TAU
    const [x, pz] = [Math.cos(t) * 0.24, -Math.sin(t) * 0.24]
    mobil.tube(
      [
        [0, 0.01, 0],
        [x, 0.02, pz]
      ],
      0.009,
      T.biel,
      {sides: 4}
    )
    mobil.box(x, -0.12, pz, 0.006, 0.14, 0.006, T.biel)
    const one = new Shape()
    if (i === 0) for (const side of [0, Math.PI]) znak(one, wall(0, 0, side), gwiazda(0, 0, 0.09), '#f0bf2a', 0.012)
    else if (i === 1)
      one
        .ico(0, 0, 0, 0.06, '#f0bf2a', {squash: 0.75})
        .ico(0.05, 0.06, 0, 0.036, '#f0bf2a')
        .box(0.095, 0.05, 0, 0.03, 0.014, 0.024, '#e5822c')
    else if (i === 2) for (const side of [0, Math.PI]) znak(one, wall(0, 0, side), gwiazda(0, 0, 0.075, 4, 0.55), '#f2eee4', 0.012)
    else
      one
        .box(0, -0.04, 0, 0.13, 0.05, 0.06, '#cf3a2e', {bottom: true})
        .box(-0.035, 0.01, 0, 0.05, 0.05, 0.06, '#2f78b0')
        .box(0.04, 0.01, 0, 0.022, 0.05, 0.022, T.czern)
    mobil.add(one, x, -0.17, pz, t)
  }
  spin(s, {shape: mobil, x: 0, y: h + 0.61, z, axis: 'y', spins: 55})
  for (let i = 0; i < 4; i++) wozek(s, -0.38 + i * 0.14, 0.36, nth([a, b, '#e8b04a', '#8a9fd0'], i + v), Math.PI / 2 + 0.05)
  ktos(s, 0.24, 0.32, 1, {h: 0.27})
  ktos(s, 0.33, 0.3, 3, {h: 0.13, turn: -0.4})
  // Klocki większe od dzieci
  for (const [i, [x, pz, c, y]] of (
    [
      [0.41, 0.42, '#cf3a2e', 0],
      [0.3, 0.45, '#2f78b0', 0],
      [0.36, 0.435, '#f0bf2a', 0.09]
    ] as const
  ).entries()) {
    s.box(x, y, pz, 0.09, 0.09, 0.09, c)
    sign(s, wall(x, pz + 0.045, 0), 'ABC'[i]!, 0, y + 0.045, 0.05, null, T.biel, {neon: 0.1})
  }
  return shine(s, 0, 0.3, 1, '#ffd9a0', 0.8)
})

/** Stacja meteo: kopuła radaru, wiatromierz i budka, w której pogoda jest zawsze ładna */
export const stacjameteo = variants(2, (v, random) => {
  const s = new Shape()
  lawn(s, 0, 0, 0.99, 0.99)
  patch(s, 0.05, 0.3, 0.16, 0.38, T.sciezka)
  const mur = v ? '#dcd3bf' : '#c9d5da'
  const [x, z, w, d, h] = [0.14, -0.16, 0.6, 0.5, 0.5]
  shell(s, x, 0, z, w, h, d, mur)
  const f = wallOf(x, z, w, d, 0)
  for (const k of [0, 1, 2, 3] as const) plate(s, wallOf(x, z, w, d, k), 0, 0, k % 2 ? d : w, 0.09, '#5f7f98', 0.005)
  door(s, f, -0.09, '#e5822c', {wide: 0.15, h: 0.33, step: true})
  pane(s, f, 0.13, 0.15, 0.2, 0.19, random, {frame: T.biel, bars: [1, 0], lit: 1})
  for (const k of [1, 3] as const) pane(s, wallOf(x, z, w, d, k), 0, 0.16, 0.18, 0.18, random, {frame: T.biel, bars: [1, 0]})
  sign(s, f, 'METEO', 0, 0.42, 0.075, null, '#2f5f80', {neon: 0.8})
  flatRoof(s, x, h, z, w, d, T.biel, {h: 0.05})
  // Radar w białej piłce
  s.cylinder(x + 0.12, h, z - 0.05, 0.1, 0.12, '#9aa5ae', {sides: 8})
  s.as({gloss: 0.25}, q =>
    kula(q, x + 0.12, h + 0.27, z - 0.05, 0.19, ['#dfe6ea', '#eef2f4', '#f7f9fa', '#ffffff', '#ffffff', '#ffffff'], 10, 6)
  )
  neon(s, q => q.box(x + 0.12, h + 0.455, z - 0.05, 0.03, 0.035, 0.03, '#ff4a35'))
  // Maszt: wiatromierz kręci się tym szybciej, im bardziej nikt nie wierzy w prognozę
  const [mx, mz] = [x - 0.2, z + 0.12]
  s.box(mx, h, mz, 0.022, 0.42, 0.022, T.stal)
  const kubki = new Shape()
  for (let i = 0; i < 3; i++) {
    const t = (i / 3) * TAU
    const [a, b] = [Math.cos(t) * 0.11, -Math.sin(t) * 0.11]
    kubki.tube(
      [
        [0, 0, 0],
        [a, 0, b]
      ],
      0.007,
      T.stal,
      {sides: 3}
    )
    kubki.ico(a, 0, b, 0.034, '#cf3a2e')
  }
  spin(s, {shape: kubki, x: mx, y: h + 0.43, z: mz, axis: 'y', spins: 420})
  const strzalka = new Shape()
  strzalka.box(0, 0, 0, 0.24, 0.014, 0.014, T.czern, {bottom: true}).box(-0.1, -0.03, 0, 0.06, 0.075, 0.012, '#f0bf2a', {bottom: true})
  spin(s, {shape: strzalka, x: mx, y: h + 0.3, z: mz, axis: 'y', spins: 17})
  // Klatka meteorologiczna: żaluzje i jeden wróbel w środku
  const [kx, kz] = [-0.34, 0.12]
  for (const a of [-0.055, 0.055]) for (const b of [-0.045, 0.045]) s.box(kx + a, 0, kz + b, 0.014, 0.2, 0.014, T.biel)
  s.box(kx, 0.2, kz, 0.15, 0.13, 0.12, T.biel, {bottom: true})
  for (const k of [0, 1, 3] as const)
    for (let i = 0; i < 4; i++) plate(s, wallOf(kx, kz, 0.15, 0.12, k, 0.2), 0, 0.018 + i * 0.028, 0.1, 0.012, '#b9b4aa', 0.003)
  gableRoof(s, kx, 0.33, kz, 0.15, 0.05, 0.12, '#cf3a2e', {wall: T.biel, eave: 0.02, verge: 0.02, thick: 0.014})
  s.box(kx + 0.03, 0.4, kz, 0.03, 0.025, 0.02, '#7a5a3a').box(kx + 0.048, 0.415, kz, 0.018, 0.018, 0.016, '#7a5a3a')
  // Rękaw lotniskowy
  s.box(-0.4, 0, 0.42, 0.016, 0.5, 0.016, T.biel)
  s.as({sway: 0.7, season: 'czysty'}, q => {
    for (let i = 0; i < 4; i++)
      q.barrel(-0.36 + i * 0.055, 0.46 - i * 0.012, 0.42, 0.036 - i * 0.005, 0.055, i % 2 ? T.biel : '#e5622c', {sides: 6})
  })
  ktos(s, -0.16, 0.34, 2 + v, {h: 0.27, color: '#f0bf2a'})
  // Parasol na wszelki wypadek, choć prognoza mówi inaczej
  s.box(-0.09, 0.14, 0.37, 0.01, 0.24, 0.01, T.czern).lathe(
    -0.09,
    0.35,
    0.37,
    [
      [0.12, 0],
      [0.075, 0.045],
      [0, 0.065]
    ],
    '#2f78b0',
    7
  )
  bush(s, 0.42, 0.4, 0.06, 3)
  return shine(s, 0.1, 0.25, 0.9, '#dff0ff', 0.7)
})

/** Kredka albo ołówek wielkości słupa ogłoszeniowego */
function kredka(s: Shape, x: number, y: number, z: number, r: number, h: number, color: string): void {
  s.cylinder(x, y, z, r, h, color, {sides: 6})
  s.lathe(
    x,
    y + h,
    z,
    [
      [r, 0],
      [r * 0.42, r * 1.3],
      [0, r * 2.2]
    ],
    ['#e6c99a', color],
    6
  )
  s.cylinder(x, y + h * 0.02, z, r * 1.04, r * 0.3, shade(color, 0.7), {sides: 6})
}

/** Przedszkole: kredki zamiast kolumn, tęcza nad drzwiami i karuzela, z której nikt nie chce zejść */
export const przedszkole = variants(3, (v, random) => {
  const s = new Shape()
  const [mur, dach] = nth(
    [
      ['#f3e3bd', '#d8674a'],
      ['#cfe0d8', '#e0a03a'],
      ['#ecd2c4', '#5f8fa8']
    ] as const,
    v
  )
  const barwy = ['#cf3a2e', '#f0a030', '#f0d23a', '#4fa05a', '#3f86c0', '#8a5aa8'] as const
  lawn(s, 0, 0, 1.99, 1.99)
  patch(s, 0.3, 0.42, 0.34, 1.1, '#e6cf9a')
  const [x, z, w, d, h] = [0.14, -0.5, 1.6, 0.78, 0.62]
  s.box(x, 0, z, w + 0.05, 0.06, d + 0.05, '#a8a095')
  shell(s, x, 0.06, z, w, h, d, mur)
  gableRoof(s, x, h + 0.06, z, w, 0.36, d, dach, {wall: mur, eave: 0.09, verge: 0.06})
  const f = wallOf(x, z, w, d, 0, 0.06)
  for (const [i, a] of [-0.6, -0.32, 0.4, 0.66].entries())
    pane(s, f, a, 0.14, 0.19, 0.28, random, {frame: barwy[(i * 2) % 6]!, bars: [1, 1], sill: T.biel, lit: 1})
  for (const k of [1, 2, 3] as const)
    panes(s, wallOf(x, z, w, d, k, 0.06), k === 2 ? [-0.6, -0.2, 0.2, 0.6] : [-0.2, 0.2], [0.16], 0.18, 0.26, random, {
      frame: barwy[k + 1]!,
      bars: [1, 1],
      lit: 0.9
    })
  // Kredki trzymają dach
  for (const [i, px] of [-0.64, -0.3, 0.6, 0.92].entries())
    kredka(s, px, 0, z + d / 2 + 0.09, 0.058, 0.74 + (i % 2) * 0.14, barwy[(i * 2 + v) % 6]!)
  // Tęcza nad wejściem
  const g = wall(0.16, z + d / 2 + 0.02, 0, 0.06)
  door(s, wall(0.16, z + d / 2, 0, 0.06), 0, '#3f86c0', {wide: 0.22, h: 0.36, step: true, frame: T.biel})
  for (let i = 0; i < 6; i++) {
    const [r0, r1] = [0.2 + i * 0.032, 0.232 + i * 0.032]
    for (let k = 0; k < 9; k++) {
      const p = (n: number, r: number): Vec => on(g, Math.cos((n / 9) * Math.PI) * r, 0.36 + Math.sin((n / 9) * Math.PI) * r, 0.05)
      s.as({neon: 0.18}, q =>
        q
          .quad(p(k, r0), p(k, r1), p(k + 1, r1), p(k + 1, r0), barwy[5 - i]!)
          .quad(p(k, r1), p(k, r0), p(k + 1, r0), p(k + 1, r1), shade(barwy[5 - i]!, 0.7))
      )
    }
  }
  roofSign(s, x, h + 0.42, z, 'PRZEDSZKOLE', 0.13, '#ffe08a')
  // Karuzela
  placka(s, -0.52, 0.42, 0.44, '#e0b98a')
  s.cylinder(-0.52, 0, 0.42, 0.05, 0.09, T.stal, {sides: 7})
  const kolo = new Shape()
  kolo.cylinder(0, 0, 0, 0.3, 0.035, barwy[1], {sides: 12, top: '#f2e2c0'})
  for (let i = 0; i < 6; i++) {
    const t = (i / 6) * TAU
    const [px, pz] = [Math.cos(t) * 0.25, -Math.sin(t) * 0.25]
    kolo.box(px, 0.035, pz, 0.014, 0.15, 0.014, barwy[i]!)
    kolo
      .quad([0, 0.18, 0], [px, 0.18, pz], [px, 0.192, pz], [0, 0.192, 0], T.stal)
      .quad([px, 0.18, pz], [0, 0.18, 0], [0, 0.192, 0], [px, 0.192, pz], T.stal)
    if (i % 2) ktos(kolo, px * 0.7, pz * 0.7, i + v, {h: 0.18, y: 0.035, turn: t})
  }
  kolo.box(0, 0.035, 0, 0.03, 0.17, 0.03, T.stal)
  spin(s, {shape: kolo, x: -0.52, y: 0.07, z: 0.42, axis: 'y', spins: 130})
  // Piaskownica i babki, które stoją dłużej niż zamki
  s.box(0.72, 0, 0.5, 0.46, 0.06, 0.4, T.drewno, {top: '#ecd596'})
  for (const [i, [a, b]] of (
    [
      [-0.12, -0.08],
      [0, 0.06],
      [0.12, -0.05]
    ] as const
  ).entries())
    s.cylinder(0.72 + a, 0.06, 0.5 + b, 0.04, 0.05, shade('#e0c488', 0.96 + i * 0.03), {sides: 6, r2: 0.026})
  ktos(s, 0.86, 0.6, 4, {h: 0.16, y: 0.06, turn: 2.4})
  s.box(0.6, 0.06, 0.58, 0.05, 0.05, 0.05, '#cf3a2e', {taper: 1.2})
  // Dwójkami za panią
  for (let i = 0; i < 6; i++) ktos(s, 0.24 + (i % 2) * 0.1, 0.24 + Math.floor(i / 2) * 0.14, i + v, {h: 0.17, color: '#f0a030'})
  ktos(s, 0.3, 0.74, 7, {h: 0.28, color: '#5f9a8a'})
  tree(s, -0.84, -0.72, 0.85, 4 + v)
  tree(s, 0.86, 0.86, 0.6, 8)
  bench(s, -0.8, -0.04, 0)
  // Płot z kredek; jedną ktoś już zastrugał za krótko
  for (let i = 0; i < 24; i++) {
    const px = -0.95 + i * 0.0826
    if (px > 0.1 && px < 0.48) continue
    kredka(s, px, 0, 0.955, 0.022, i === 6 ? 0.06 : 0.13, barwy[(i + v) % 6]!)
  }
  globe(s, 0.06, 0.86, 0.46)
  return shine(shine(s, 0.2, 0.1, 1.5, '#ffd9a0', 1), -0.5, 0.45, 0.9, '#ffe9c0', 0.5)
})

const pacholek = (s: Shape, x: number, z: number, lezy = false): Shape => {
  if (lezy) return s.barrel(x, 0.035, z, 0.03, 0.1, '#e5622c', {along: 'x', sides: 6})
  s.box(x, 0.01, z, 0.07, 0.012, 0.07, T.czern).cylinder(x, 0.02, z, 0.028, 0.055, '#e5622c', {sides: 6, r2: 0.017})
  return s
    .cylinder(x, 0.075, z, 0.017, 0.022, T.biel, {sides: 6, r2: 0.012})
    .cylinder(x, 0.097, z, 0.012, 0.03, '#e5622c', {sides: 6, r2: 0.004})
}

/** Szkoła jazdy: elka krąży po placu, instruktor trzyma się za głowę, pachołki się nie skarżą */
export const naukajazdy = variants(2, (v, random) => {
  const s = new Shape()
  const niebieski = v ? '#c9352a' : '#2f6fb0'
  patch(s, 0, 0, 1.99, 1.99, '#7d808a', 0)
  // Plac manewrowy: rondo, koperta i łuk
  const [cx, cz, r] = [-0.36, 0.3, 0.46]
  placka(s, cx, cz, r + 0.13, '#5d606b', {n: 20, y: 0.013})
  okrag(s, cx, cz, r + 0.12, 0.014, T.biel, {n: 24})
  okrag(s, cx, cz, r - 0.13, 0.014, T.biel, {n: 20})
  placka(s, cx, cz, r - 0.15, T.trawnik, {season: 'trawa', y: 0.018})
  tree(s, cx, cz, 0.55, v + 5)
  for (let i = 0; i < 9; i++) {
    const t = (i / 9) * TAU + 0.2
    pacholek(s, cx + Math.cos(t) * (r + 0.13), cz + Math.sin(t) * (r + 0.13), i === 3)
  }
  const elka = new Shape()
  parked(elka, 0, 0, 0, v ? 8 : 25, 0.86, 0)
  elka.box(-0.02, 0.215, 0, 0.09, 0.07, 0.07, niebieski, {bottom: true})
  for (const t of [Math.PI / 2, -Math.PI / 2])
    sign(elka, wall(-0.02 + Math.sign(t) * 0.045, 0, t), 'L', 0, 0.25, 0.05, null, T.biel, {neon: 0.8})
  const runda = new Shape().add(elka, 0, 0, r, 0)
  spin(s, {shape: runda, x: cx, y: 0.016, z: cz, axis: 'y', spins: 62})
  // Koperta: tak się parkuje, gdy patrzy egzaminator
  for (const [a, b, w, d] of [
    [0.62, 0.86, 0.6, 0.012],
    [0.62, 0.62, 0.6, 0.012],
    [0.32, 0.74, 0.012, 0.24],
    [0.92, 0.74, 0.012, 0.24]
  ] as const)
    patch(s, a, b, w, d, '#f0bf2a', 2)
  parked(s, 0.62, 0.76, 0.42, v ? 0 : 13, 0.86)
  pacholek(s, 0.36, 0.6, true)
  pacholek(s, 0.9, 0.9)
  ktos(s, 0.34, 0.4, 5, {h: 0.28, color: niebieski, hair: '#33343c'})
  // Ręce za głową
  for (const m of [-1, 1]) s.box(0.34 + m * 0.06, 0.2, 0.4, 0.025, 0.09, 0.03, niebieski)
  // Biuro z wielką kostką L
  const h = gmach(s, 0.34, -0.66, 1.2, 0.56, 1, random, {
    mur: '#e9e2d2',
    trim: niebieski,
    pietro: 0.5,
    co: 0.34,
    okno: [0.2, 0.24],
    przerwa: 0.42
  })
  const f = wall(0.34, -0.38, 0)
  door(s, f, 0, niebieski, {wide: 0.18, h: 0.36, frame: T.biel})
  sign(s, f, 'NAUKA JAZDY', 0, h - 0.07, 0.085, niebieski, T.biel, {deep: 0.03, neon: 0.9, wide: 1.1})
  s.box(0.34, h, -0.66, 0.06, 0.16, 0.06, T.stal)
  const kostka = new Shape()
  kostka.box(0, 0, 0, 0.36, 0.36, 0.36, niebieski, {bottom: true})
  for (let k = 0; k < 4; k++) sign(kostka, wallOf(0, 0, 0.36, 0.36, k as 0, 0), 'L', 0, 0.18, 0.24, null, T.biel, {neon: 1})
  spin(s, {shape: kostka, x: 0.34, y: h + 0.15, z: -0.66, axis: 'y', spins: 40})
  // Górka do ruszania z ręcznego
  s.quad([-0.94, 0.01, -0.3], [-0.62, 0.01, -0.3], [-0.62, 0.16, -0.62], [-0.94, 0.16, -0.62], '#6d707a').quad(
    [-0.62, 0.01, -0.94],
    [-0.94, 0.01, -0.94],
    [-0.94, 0.16, -0.62],
    [-0.62, 0.16, -0.62],
    '#62656f'
  )
  s.tri([-0.62, 0, -0.3], [-0.62, 0, -0.94], [-0.62, 0.16, -0.62], '#9a968e').tri(
    [-0.94, 0, -0.94],
    [-0.94, 0, -0.3],
    [-0.94, 0.16, -0.62],
    '#9a968e'
  )
  // Światła, na których zawsze jest czerwone
  s.box(0.94, 0, 0.2, 0.024, 0.62, 0.024, T.stal).box(0.94, 0.42, 0.2, 0.08, 0.22, 0.07, T.czern, {bottom: true})
  neon(s, q => {
    for (const [i, c] of ['#3a6a4a', '#6a5a2a', '#ff4a35'].entries())
      plate(q, wall(0.94, 0.235, 0), 0, 0.44 + i * 0.065, 0.045, 0.045, c, 0.004)
  })
  for (const [i, c] of ['#cf3a2e', '#2f78b0', '#f0bf2a'].entries()) {
    const px = -0.42 + i * 0.12
    s.box(px, 0, -0.3, 0.014, 0.34, 0.014, T.stal)
    const q = wall(px, -0.29, 0)
    znak(s, q, gwiazda(0, 0.36, 0.055, i === 0 ? 3 : 8, i === 0 ? 0.5 : 0.92), c, 0.004)
    znak(s, q, gwiazda(0, 0.36, 0.034, i === 0 ? 3 : 8, i === 0 ? 0.5 : 0.92), T.biel, 0.007)
  }
  jupiter(s, -0.94, 0.94, 0.8, (Math.PI * 3) / 4 - 0.1, 0.2)
  return shine(shine(s, cx, cz, 1.7, '#eef4ff', 1), 0.34, -0.3, 1.2, '#ffd9a0', 0.8)
})

/** Uniwersytet Trzeciego Wieku: na dachu kłębek z drutami, na ławce rada wydziału */
export const trzeciwiek = variants(3, (v, random) => {
  const s = new Shape()
  const [mur, welna] = nth(
    [
      ['#dcc7a0', '#c9574b'],
      ['#c9d2c0', '#8a6ab0'],
      ['#e0b9a8', '#3f8fa0']
    ] as const,
    v
  )
  paving(s, 0, 0, 0.99, 0.99, 0.2, '#c9c1b1')
  const h = gmach(s, 0, -0.16, 0.82, 0.56, 1, random, {
    mur,
    pietro: 0.5,
    co: 0.28,
    okno: [0.15, 0.24],
    przerwa: 0.24,
    pane: {frame: T.biel, bars: [1, 1], flowers: true, lit: 1}
  })
  const f = wall(0, 0.12, 0)
  door(s, f, 0, '#6a4a34', {wide: 0.16, h: 0.35, frame: T.biel, lamp: true})
  sign(s, f, 'UTW', 0, h - 0.04, 0.09, mur, welna, {neon: 0.7, wide: 0.36})
  // Kłębek z nitką, która schodzi po ścianie aż do robótki
  const klebek = new Shape()
  const r = 0.23
  kula(klebek, 0, 0, 0, r, welna, 11, 7)
  for (const [a, b] of [
    [0.4, 0],
    [1.1, 0.9],
    [-0.7, 1.8],
    [0.1, 2.6]
  ] as const) {
    const pts = Array.from({length: 11}, (_, i): Vec => {
      const t = (i / 10) * TAU
      const [x0, y0] = [Math.cos(t) * r * 1.02, Math.sin(t) * r * 1.02]
      const y = y0 * Math.cos(a)
      const z = y0 * Math.sin(a)
      return [x0 * Math.cos(b) + z * Math.sin(b), y, -x0 * Math.sin(b) + z * Math.cos(b)]
    })
    klebek.tube(pts, 0.014, shade(welna, 1.18), {sides: 3, caps: false})
  }
  spin(s, {shape: klebek, x: 0.06, y: h + r + 0.03, z: -0.18, axis: 'y', spins: 12})
  for (const m of [-1, 1])
    s.tube(
      [
        [0.06 - m * 0.3, h + 0.04, -0.18 + 0.1],
        [0.06 + m * 0.2, h + 0.56, -0.18 - 0.08]
      ],
      0.013,
      '#d9b27a',
      {sides: 5}
    ).ico(0.06 + m * 0.21, h + 0.575, -0.182, 0.03, T.biel)
  s.tube(
    [
      [0.2, h + 0.09, 0],
      [0.31, h + 0.08, 0.14],
      [0.33, 0.3, 0.16],
      [0.3, 0.13, 0.33]
    ],
    0.009,
    welna,
    {sides: 3}
  )
  // Rada wydziału na ławce
  bench(s, 0.26, 0.36, 0)
  ktos(s, 0.2, 0.37, 2, {h: 0.23, y: 0.06, color: '#8a5a8a', hair: '#e2e2dc'})
  ktos(s, 0.32, 0.37, 0, {h: 0.23, y: 0.06, color: '#5f7f98', hair: '#cfd0cc'})
  s.box(0.3, 0.13, 0.42, 0.07, 0.05, 0.02, welna)
  // Partia szachów trwa od wiosny
  table(s, -0.26, 0.35, '#e9dfc6')
  for (let i = 0; i < 3; i++) s.box(-0.29 + i * 0.03, 0.125, 0.34 + (i % 2) * 0.03, 0.014, 0.03, 0.014, i % 2 ? T.czern : T.biel)
  ktos(s, -0.4, 0.35, 3, {h: 0.23, y: 0.03, turn: Math.PI / 2, hair: '#e2e2dc', color: '#6a7f5a'})
  ktos(s, -0.13, 0.36, 5, {h: 0.23, y: 0.03, turn: -Math.PI / 2, hair: '#cfd0cc', color: '#a8874a'})
  flowers(s, 0, 0.46, 0.2, 0.05, v)
  return shine(s, 0, 0.3, 1, '#ffd9a0', 0.9)
})

/** Czapa kucharza; `r` to promień otoka */
function czapa(s: Shape, x: number, y: number, z: number, r: number): void {
  s.cylinder(x, y, z, r, r * 0.7, '#f4f1ea', {sides: 14})
  for (let i = 0; i < 14; i += 1) {
    const t = ((i + 0.5) / 14) * TAU
    s.box(x + Math.cos(t) * r * 0.99, y + r * 0.08, z - Math.sin(t) * r * 0.99, r * 0.07, r * 0.55, r * 0.07, '#dcd8ce')
  }
  for (let i = 0; i < 6; i++) {
    const t = (i / 6) * TAU
    s.ico(x + Math.cos(t) * r * 0.62, y + r * 1.12, z - Math.sin(t) * r * 0.62, r * 0.62, ['#ffffff', '#f4f1ea', '#e9e5db'], {
      jag: 0.05,
      seed: i
    })
  }
  s.ico(x, y + r * 1.42, z, r * 0.72, ['#ffffff', '#f7f4ee'], {detail: 1, jag: 0.04, seed: 9})
}

/** Szkoła gastronomiczna: czapa na dachu, kocioł na dziedzińcu, z którego każdy dostanie, i sałata na ocenę */
export const gastronomik = variants(2, (v, random) => {
  const s = new Shape()
  const [mur, akcent] = v ? (['#e6cfa2', '#2f7a5a'] as const) : (['#e9dccb', '#c9453a'] as const)
  paving(s, 0, 0, 1.99, 1.99, 0.33, '#c6bfb1')
  const h = gmach(s, -0.06, -0.48, 1.7, 0.82, 2, random, {
    mur,
    trim: T.biel,
    okno: [0.15, 0.25],
    co: 0.29,
    przerwa: 0.5,
    pane: {frame: T.biel, bars: [1, 1], sill: T.biel, lit: 0.8}
  })
  const f = wall(-0.06, -0.07, 0)
  for (const a of [-0.1, 0.1]) door(s, f, a, akcent, {wide: 0.17, h: 0.36, step: false, frame: T.biel})
  ganek(s, f, 0, 0.44, 0.56, 0.2, akcent)
  sign(s, wall(-0.06, -0.07, 0), 'GASTRONOMIK', 0, 0.575, 0.1, akcent, '#fff0d0', {deep: 0.07, neon: 0.9, wide: 1.16})
  czapa(s, 0.2, h + 0.01, -0.5, 0.38)
  for (const x of [-0.72, -0.56])
    s.cylinder(x, h, -0.62, 0.05, 0.3, T.blacha, {sides: 7}).cylinder(x, h + 0.3, -0.62, 0.075, 0.04, T.stal, {sides: 7, r2: 0.03})
  // Kocioł: chochla miesza bez przerwy, a zupa i tak przywiera
  const [kx, kz] = [-0.5, 0.5]
  for (let i = 0; i < 6; i++) {
    const t = (i / 6) * TAU
    s.box(kx + Math.cos(t) * 0.16, 0, kz + Math.sin(t) * 0.16, 0.05, 0.06, 0.12, T.drewnoC)
  }
  neon(s, q => {
    for (let i = 0; i < 5; i++)
      q.lathe(
        kx + Math.cos(i * 1.3) * 0.1,
        0.01,
        kz + Math.sin(i * 1.3) * 0.1,
        [
          [0.045, 0],
          [0, 0.13]
        ],
        i % 2 ? '#ffb03a' : '#ff6a2a',
        4,
        i
      )
  })
  s.as({gloss: 0.5}, q =>
    q.lathe(
      kx,
      0.1,
      kz,
      [
        [0.17, 0],
        [0.27, 0.07],
        [0.29, 0.26],
        [0.31, 0.27],
        [0.27, 0.28]
      ],
      ['#6d757f', '#7d8691', '#a3acb5', '#8d97a2'],
      12
    )
  )
  placka(s, kx, kz, 0.275, v ? '#c98a3a' : '#c9452f', {y: 0.355, season: 'czysty'})
  s.as({season: 'czysty'}, q => {
    for (let i = 0; i < 7; i++)
      q.box(kx + Math.cos(i * 2.4) * 0.17, 0.35, kz + Math.sin(i * 2.4) * 0.17, 0.05, 0.02, 0.04, nth(['#f0a03a', '#6fa53c', '#f4e6c0'], i))
  })
  const chochla = new Shape()
  chochla.tube(
    [
      [0.17, 0.02, 0],
      [0.08, 0.5, 0]
    ],
    0.018,
    T.drewnoJ,
    {sides: 5}
  )
  chochla.ico(0.17, 0.02, 0, 0.05, T.drewno)
  spin(s, {shape: chochla, x: kx, y: 0.33, z: kz, axis: 'y', spins: 110})
  // Klasa w białych czapkach czeka na werdykt
  for (let i = 0; i < 5; i++) {
    const x = -0.06 + i * 0.16
    ktos(s, x, 0.42 + (i % 2) * 0.07, i + v, {h: 0.26, color: '#f4f1ea', turn: i < 2 ? -1.2 : -0.6})
    s.cylinder(x, 0.26, 0.42 + (i % 2) * 0.07, 0.036, 0.05, '#ffffff', {sides: 6, r2: 0.046})
  }
  ktos(s, -0.5, 0.88, 6, {h: 0.29, color: '#f4f1ea', turn: Math.PI, hair: '#33343c'})
  s.cylinder(-0.5, 0.29, 0.88, 0.04, 0.09, '#ffffff', {sides: 6, r2: 0.05})
  // Zioła w skrzynkach i jabłko za karę
  for (let i = 0; i < 3; i++) {
    s.box(0.42 + i * 0.22, 0, 0.84, 0.18, 0.09, 0.14, T.drewno, {top: T.ziemia})
    s.as({season: 'lisc', sway: 0.2}, q => {
      for (let k = 0; k < 6; k++)
        q.box(
          0.36 + i * 0.22 + (k % 3) * 0.055,
          0.08,
          0.81 + (k > 2 ? 0.06 : 0),
          0.04,
          0.05 + (k % 2) * 0.03,
          0.04,
          nth(['#5f9636', '#7fb347', '#8fae5a'], i + k),
          {taper: 0.5}
        )
    })
  }
  tree(s, 0.82, 0.32, 0.7, 6 + v, 'owoc')
  globe(s, 0.3, 0.7, 0.48)
  return shine(shine(s, -0.06, 0.15, 1.6, '#ffd9a0', 1), kx, kz, 0.9, '#ff9a4a', 0.9)
})

/** Liceum: ceglana wieża z zegarem, a dookoła niej krąży papierowy samolot z ostatniej ławki */
export const liceum = variants(2, (v, random) => {
  const s = new Shape()
  const [mur, trim, dach] = v ? (['#d9c092', '#f7efdc', '#8f4a35'] as const) : (['#a8523c', '#ead9bc', '#59626f'] as const)
  lawn(s, 0, 0, 1.99, 1.99)
  patch(s, 0, 0.5, 0.4, 0.98, T.sciezka)
  const z = -0.44
  gmach(s, 0, z, 1.84, 0.76, 2, random, {
    mur,
    trim,
    pietro: 0.5,
    co: 0.25,
    okno: [0.13, 0.3],
    przerwa: 0.5,
    naPietrach: 2,
    dach: 'kopertowy',
    kolor: dach,
    wznios: 0.3,
    pane: {frame: trim, bars: [1, 2], lit: 0.7}
  })
  // Ryzalit z wejściem i schodkowym szczytem
  const [tz, tw] = [z + 0.4, 0.5]
  s.box(0, 0, tz, tw + 0.05, 0.1, 0.45, '#8f867a')
  shell(s, 0, 0.1, tz, tw, 1.5, 0.4, mur)
  const f = wall(0, tz + 0.2, 0, 0.1)
  for (const m of [-1, 1]) slab(s, f, m * (tw / 2 - 0.03), 0, 0.06, 1.5, 0.02, trim, {bottom: false})
  door(s, f, 0, '#5a3a26', {wide: 0.22, h: 0.42, step: false, frame: trim})
  sign(s, f, 'LICEUM', 0, 0.56, 0.095, trim, '#6a3a2a', {deep: 0.03, neon: 0.4, wide: tw})
  pane(s, f, 0, 0.72, 0.2, 0.36, random, {frame: trim, bars: [2, 2], sill: trim, lit: 1})
  for (const k of [0, 1, 2, 3] as const) {
    const q = wallOf(0, tz, tw, 0.4, k, 0.1)
    clockFace(s, q, 0, 1.3, 0.12, '#5a4a34')
    slab(s, q, 0, 1.48, (k % 2 ? 0.4 : tw) + 0.06, 0.05, 0.04, trim)
  }
  spire(s, 0, 1.65, tz, 0.36, 0.62, dach, 4)
  for (const m of [-1, 1]) for (const n of [-1, 1]) s.box(m * 0.23, 1.63, tz + n * 0.18, 0.06, 0.12, 0.06, trim, {taper: 0.4})
  for (let i = 0; i < 3; i++) s.box(0, 0, tz + 0.24 + (2 - i) * 0.05, 0.5, 0.034 * (i + 1), 0.09, '#b5ab98')
  // Papierowy samolot
  const lot = new Shape().look({season: 'czysty'})
  const [n, l, p, k]: Vec[] = [
    [0.62, 0, 0.09],
    [0.56, 0.02, -0.07],
    [0.68, 0.02, -0.07],
    [0.62, -0.035, -0.06]
  ]
  lot.tri(n!, l!, k!, '#ffffff').tri(n!, k!, l!, '#e6e6e0').tri(n!, k!, p!, '#ffffff').tri(n!, p!, k!, '#e6e6e0')
  spin(s, {shape: lot, x: 0, y: 1.78, z: tz, axis: 'y', spins: -58})
  // Przerwa: jedni czytają, inni udają
  for (const [i, [x, pz, t]] of (
    [
      [-0.42, 0.42, 0.6],
      [-0.3, 0.5, -1.2],
      [0.36, 0.36, 1.4],
      [0.5, 0.42, -1.5],
      [0.08, 0.7, 0.1],
      [-0.06, 0.8, 0.3]
    ] as const
  ).entries())
    ktos(s, x, pz, i + v * 3, {h: 0.27, turn: t})
  s.box(0.43, 0.13, 0.4, 0.05, 0.035, 0.04, '#f0bf2a')
  // Kto usiadł pod dębem, ten ma okienko
  tree(s, -0.68, 0.56, 1, 3 + v)
  tree(s, 0.72, 0.62, 0.86, 7 + v)
  ktos(s, -0.6, 0.74, 4, {h: 0.23, y: 0})
  bench(s, 0.72, 0.36, 0)
  // Stojak na rowery
  for (let i = 0; i < 4; i++) {
    const x = -0.9 + i * 0.09
    s.tube(
      [
        [x, 0, 0.16],
        [x, 0.13, 0.18],
        [x, 0.13, 0.28],
        [x, 0, 0.3]
      ],
      0.008,
      T.stal,
      {sides: 3}
    )
    if (i % 2) {
      for (const m of [-0.075, 0.075]) s.barrel(x + 0.03, 0.055, 0.23 + m, 0.052, 0.01, T.czern, {along: 'x', sides: 8})
      s.tube(
        [
          [x + 0.03, 0.055, 0.155],
          [x + 0.03, 0.12, 0.2],
          [x + 0.03, 0.055, 0.23],
          [x + 0.03, 0.125, 0.29]
        ],
        0.009,
        nth(['#cf3a2e', '#2f78b0'], i >> 1),
        {sides: 3}
      )
    }
  }
  fenced(s, 0, 0, 1.94, 1.94, 'mur', shade(mur, 1.04), [-0.24, 0.24], 0.14)
  flagpole(s, 0.34, 0.86, 0.9)
  globe(s, -0.26, 0.66, 0.5)
  globe(s, 0.26, 0.3, 0.5)
  return shine(shine(s, 0, 0.3, 1.7, '#ffd9a0', 1), 0, 0.85, 0.9, '#ffd9a0', 0.5)
})

/** Szkoła muzyczna w kształcie fortepianu: klawisze nad wejściem, pod klapą sala koncertowa */
export const muzyczna = variants(2, (v, random) => {
  const s = new Shape()
  const lakier = v ? '#6a2a26' : '#24252c'
  paving(s, 0, 0, 1.99, 1.99, 0.33, '#cfc8ba')
  const plan = [
    [-0.82, 0.18],
    [0.82, 0.18],
    [0.82, -0.16],
    [0.74, -0.36],
    [0.52, -0.46],
    [0.3, -0.54],
    [0.18, -0.7],
    [0, -0.88],
    [-0.34, -0.94],
    [-0.66, -0.88],
    [-0.82, -0.66]
  ] as const
  // Parter ze szkła, na nim lakierowane pudło
  glass(s, q => {
    for (let i = 0; i < plan.length; i++) {
      const [a, b] = [plan[i]!, plan[(i + 1) % plan.length]!]
      const k = 0.94
      const [ax, az, bx, bz] = [a[0] * k, (a[1] + 0.36) * k - 0.36, b[0] * k, (b[1] + 0.36) * k - 0.36]
      const n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 0.24))
      for (let j = 0; j < n; j++) {
        const p = (t: number, y: number): Vec => [ax + (bx - ax) * t, y, az + (bz - az) * t]
        q.quad(
          p(j / n, 0),
          p((j + 1) / n, 0),
          p((j + 1) / n, 0.42),
          p(j / n, 0.42),
          nth(['#8fb8c4', '#9cc4d0', '#86aebd'], i + j),
          random() < 0.8 ? 1 : 0
        )
      }
    }
  })
  s.as({gloss: 0.75}, q => q.prism(plan, 0.42, 0.46, lakier, {top: '#c9973f', bottom: true}))
  for (const y of [0.42, 0.84])
    s.as({gloss: 0.5}, q =>
      q.prism(
        plan.map(([x, z]) => [x * 1.02, (z + 0.36) * 1.02 - 0.36] as const),
        y,
        0.04,
        shade(lakier, 1.5),
        {top: y > 0.5 ? '#c9973f' : shade(lakier, 1.5), bottom: true}
      )
    )
  // Struny
  for (let i = 0; i < 9; i++)
    s.box(-0.7 + i * 0.13, 0.885, -0.3 - (4 - Math.abs(i - 3)) * 0.02, 0.012, 0.008, 0.8 - Math.max(0, i - 3) * 0.11, '#f0dca0')
  // Klapa odchylona na kiju
  const lid = (x: number, z: number, y: number): Vec => [-0.82 + (x + 0.82) * 0.86, 0.9 + (x + 0.82) * 0.5 + y, z]
  s.as({gloss: 0.75}, q => {
    const mid = lid(0, -0.3, 0)
    const low = lid(0, -0.3, -0.03)
    for (let i = 0; i < plan.length; i++) {
      const [a, b] = [plan[i]!, plan[(i + 1) % plan.length]!]
      q.tri(mid, lid(a[0], a[1], 0), lid(b[0], b[1], 0), lakier)
      q.tri(low, lid(b[0], b[1], -0.03), lid(a[0], a[1], -0.03), shade(lakier, 1.35))
      q.quad(lid(a[0], a[1], -0.03), lid(b[0], b[1], -0.03), lid(b[0], b[1], 0), lid(a[0], a[1], 0), shade(lakier, 1.2))
    }
  })
  s.tube([[0.7, 0.88, 0.06], lid(0.62, 0.06, -0.03)], 0.02, ZLOTO, {sides: 5})
  // Klawiatura
  s.box(0, 0.44, 0.29, 1.66, 0.12, 0.24, lakier, {bottom: true})
  for (let i = 0; i < 14; i++) {
    const x = -0.76 + i * 0.117
    s.box(x, 0.56, 0.3, 0.109, i === 5 ? 0.018 : 0.034, 0.24, '#f6f2e8')
    if (![2, 6, 9, 13].includes(i)) s.box(x + 0.058, 0.59, 0.25, 0.06, 0.035, 0.14, '#1d1d22')
  }
  for (const m of [-1, 1]) s.box(m * 0.84, 0.42, 0.29, 0.06, 0.24, 0.27, lakier)
  const f = wall(0, 0.411, 0)
  sign(s, f, 'SZKOŁA MUZYCZNA', 0, 0.5, 0.07, null, '#ffe0a0', {neon: 1})
  for (const x of [-0.78, 0.78]) s.cylinder(x, 0, 0.34, 0.045, 0.44, ZLOTO, {sides: 7, r2: 0.06})
  door(s, wall(0, 0.17, 0), 0, '#7a4a2c', {wide: 0.24, h: 0.36, step: false, frame: ZLOTO})
  patch(s, 0, 0.62, 0.26, 0.7, '#8f2a3a', 1)
  // Nuty na chodniku i ktoś, kto ćwiczy od rana
  for (const [i, [x, z]] of (
    [
      [-0.62, 0.62],
      [-0.42, 0.72],
      [0.72, 0.56]
    ] as const
  ).entries()) {
    s.ico(x, 0.045, z, 0.06, T.czern, {squash: 0.7}).box(x + 0.05, 0.05, z, 0.016, 0.34 - (i % 2) * 0.06, 0.016, T.czern)
    s.box(x + 0.09, 0.33 - (i % 2) * 0.06, z, 0.09, 0.05, 0.014, T.czern, {bottom: true})
  }
  s.cylinder(0.46, 0, 0.72, 0.14, 0.07, lakier, {sides: 10, top: '#c9973f'})
  const tancerka = new Shape()
  ktos(tancerka, 0, 0, 6, {h: 0.3, y: 0, color: '#f0b7c4', hair: '#5a3f2c'})
  tancerka.lathe(
    0,
    0.09,
    0,
    [
      [0.12, 0],
      [0.05, 0.05]
    ],
    '#f7d3da',
    9
  )
  for (const m of [-1, 1])
    tancerka.tube(
      [
        [m * 0.04, 0.18, 0],
        [m * 0.1, 0.27, 0],
        [m * 0.02, 0.34, 0]
      ],
      0.01,
      '#8a6242',
      {sides: 4}
    )
  spin(s, {shape: tancerka, x: 0.46, y: 0.07, z: 0.72, axis: 'y', spins: 150})
  ktos(s, -0.2, 0.74, 3, {color: '#2a2b33'})
  s.box(-0.14, 0.13, 0.8, 0.05, 0.14, 0.03, '#b5713a').box(-0.14, 0.26, 0.8, 0.016, 0.1, 0.016, T.drewnoC)
  ktos(s, 0.16, 0.86, 1, {turn: Math.PI})
  bench(s, -0.6, 0.9, 0)
  tree(s, 0.84, -0.8, 0.8, 4)
  hedge(s, 0.5, -0.9, 0.66, -0.9, 0.14)
  globe(s, -0.86, 0.5, 0.5)
  globe(s, 0.86, 0.8, 0.5)
  antenna(s, -0.7, 0.9, -0.7, 0.16)
  return shine(shine(s, 0, 0.5, 1.6, '#ffd9a0', 1.1), 0, -0.4, 1.3, '#cfe6ff', 0.5)
})
