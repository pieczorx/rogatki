import {Shape, shade, type Vec} from '../../kit.ts'
import {
  bench,
  bush,
  canopy,
  clutter,
  door,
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
  pane,
  panes,
  parasol,
  patch,
  paving,
  plate,
  roofSign,
  shell,
  shine,
  shopfront,
  sign,
  slab,
  spin,
  spread,
  T,
  table,
  tree,
  type Wall,
  wall,
  wallOf
} from '../miasto/klocki.ts'
import {variants} from '../tools.ts'
import {ganek, gmach, karetka, kogut, kolejka, ktos, placka, serce, TAU, znak, ZLOTO} from './publiczne-czesci.ts'

// Zdrowie: każdy wielki znak widać z daleka, bo szuka się go w pośpiechu. Front na +Z.

/** Krzyż z dwóch belek, środek w (0, 0, 0), widoczny z obu stron */
function krzyz(r: number, deep: number, color: string): Shape {
  return new Shape()
    .look({neon: 0.95})
    .box(0, -r * 0.33, 0, r * 2, r * 0.66, deep, color, {bottom: true})
    .box(0, -r, 0, r * 0.66, r * 2, deep, color, {bottom: true})
}

/** Apteka: zielony krzyż kręci się nad drzwiami, a w witrynie stoi słój z czymś na wszystko */
export const apteka = variants(3, (v, random) => {
  const s = new Shape()
  const [mur, drewno] = nth(
    [
      ['#efe6d2', '#3f6f55'],
      ['#d9e4dc', '#7a4a34'],
      ['#e9d6c4', '#2f5f6a']
    ] as const,
    v
  )
  paving(s, 0, 0, 0.99, 0.99, 0.2, '#c9c2b4')
  const h = gmach(s, 0, -0.15, 0.82, 0.6, 2, random, {
    mur,
    pietro: 0.46,
    co: 0.27,
    okno: [0.13, 0.24],
    przerwa: 1,
    dach: 'kopertowy',
    kolor: '#8f4a3a',
    wznios: 0.2,
    pane: {frame: T.biel, bars: [1, 1], sill: T.biel, flowers: v === 1, lit: 0.6}
  })
  const f = wall(0, 0.15, 0)
  shopfront(s, f, 0, 0.02, 0.74, 0.36, drewno, {door: 0, goods: ['#4fa05a', '#e0b04a', '#c9574b', '#5f9ac0']})
  sign(s, f, 'APTEKA', 0, 0.45, 0.095, drewno, '#fff0c8', {neon: 0.9, wide: 0.76, deep: 0.03})
  // Słoje z niebieskim i czerwonym lekarstwem na poniedziałki
  for (const [x, c] of [
    [-0.33, '#3f86d0'],
    [0.33, '#d0453f']
  ] as const) {
    s.box(x, 0, 0.26, 0.12, 0.09, 0.12, drewno)
    s.as({neon: 0.7, gloss: 0.8}, q =>
      q.lathe(
        x,
        0.09,
        0.26,
        [
          [0.035, 0],
          [0.055, 0.04],
          [0.05, 0.11],
          [0.02, 0.15],
          [0.02, 0.17]
        ],
        c,
        8
      )
    )
    s.ico(x, 0.28, 0.26, 0.026, ZLOTO)
  }
  s.box(0.35, h - 0.36, 0.22, 0.03, 0.03, 0.16, T.stal, {bottom: true})
  const znakS = krzyz(0.13, 0.05, '#3fe07a')
  spin(s, {shape: znakS, x: 0.35, y: h - 0.34, z: 0.35, axis: 'y', spins: 90})
  // Wielka tabletka na dachu, bo jedna reklama to za mało
  s.barrel(-0.06, h + 0.24, -0.15, 0.085, 0.16, '#e9e6de', {along: 'x', sides: 7, cap: '#f7f5ee'})
  s.barrel(0.1, h + 0.24, -0.15, 0.087, 0.16, '#d0453f', {along: 'x', sides: 7})
  s.ico(-0.14, h + 0.24, -0.15, 0.083, '#f7f5ee').ico(0.18, h + 0.24, -0.15, 0.085, '#d0453f')
  for (let i = 0; i < 3; i++)
    ktos(s, -0.12 + i * 0.13, 0.39 + (i % 2) * 0.03, i + v * 2, {h: 0.25, turn: i ? -1.3 : Math.PI, hair: i === 2 ? '#e2e2dc' : undefined})
  return shine(s, 0, 0.35, 1, '#a0ffc0', 0.9)
})

/** Weterynarz rodzinny: wielka łapa nad drzwiami, a w poczekalni sami porządni obywatele */
export const weterynarz = variants(3, (v, random) => {
  const s = new Shape()
  const [mur, a] = nth(
    [
      ['#dfe8dc', '#3f8f7a'],
      ['#f0dfc6', '#c9703a'],
      ['#dde4ee', '#5a6fb0']
    ] as const,
    v
  )
  lawn(s, 0, 0, 0.99, 0.99)
  s.as({season: 'odsniezany'}, q => q.box(0.05, 0, 0.34, 0.8, 0.014, 0.28, T.sciezka))
  const [z, w, d, h] = [-0.14, 0.78, 0.58, 0.5]
  shell(s, 0, 0, z, w, h, d, mur)
  for (const k of [0, 1, 2, 3] as const) plate(s, wallOf(0, z, w, d, k), 0, 0, k % 2 ? d : w, 0.08, a, 0.005)
  gableRoof(s, 0, h, z, w, 0.28, d, shade(a, 0.8), {wall: mur, eave: 0.06, verge: 0.04})
  const f = wall(0, z + d / 2, 0)
  door(s, f, 0.2, a, {wide: 0.16, h: 0.35, step: true, frame: T.biel})
  // Małe drzwi dla małych pacjentów
  door(s, f, 0.35, a, {wide: 0.08, h: 0.15, step: false, frame: T.biel, pane: false})
  pane(s, f, -0.16, 0.14, 0.32, 0.24, random, {frame: T.biel, bars: [1, 0], lit: 1})
  ktos(s, -0.22, z + d / 2 - 0.07, 3, {h: 0.24, y: 0.05, color: '#f2f4f2'})
  for (const k of [1, 2, 3] as const)
    panes(s, wallOf(0, z, w, d, k), k === 2 ? [-0.2, 0.2] : [0], [0.16], 0.16, 0.2, random, {frame: T.biel, bars: [1, 1], lit: 0.7})
  // Łapa i szyld
  s.box(-0.02, h + 0.2, 0.13, 0.03, 0.2, 0.03, T.stal)
  for (const back of [0, Math.PI]) {
    const q = wall(-0.02, 0.15 - (back ? 0.04 : 0), back)
    const kolo = (x: number, y: number, r: number, sq = 1): [number, number][] =>
      Array.from({length: 10}, (_, i) => [x + Math.cos((i / 10) * TAU) * r, y + Math.sin((i / 10) * TAU) * r * sq])
    neon(
      s,
      n => {
        znak(n, q, kolo(0, h + 0.4, 0.2), T.biel, 0.004)
        znak(n, q, kolo(0, h + 0.35, 0.085, 0.8), a, 0.012)
        for (const [x, y] of [
          [-0.105, 0.42],
          [-0.04, 0.485],
          [0.04, 0.485],
          [0.105, 0.42]
        ] as const)
          znak(n, q, kolo(x, h + y, 0.034, 1.2), a, 0.012)
      },
      0.55
    )
  }
  sign(s, f, 'DO LEKARZA', -0.02, 0.44, 0.068, null, shade(a, 0.75), {neon: 0.5})
  // Pacjenci: noga w gipsie, kołnierz i ktoś, kto tylko towarzyszy
  bench(s, -0.24, 0.34, 0)
  ktos(s, -0.31, 0.35, 0, {h: 0.23, y: 0.05})
  ktos(s, -0.17, 0.35, 2, {h: 0.23, y: 0.05})
  s.box(-0.145, 0.02, 0.4, 0.05, 0.05, 0.1, T.biel)
  s.lathe(
    -0.31,
    0.2,
    0.35,
    [
      [0.04, 0],
      [0.095, 0.075]
    ],
    '#f2f0ea',
    8
  ).lathe(
    -0.31,
    0.2,
    0.35,
    [
      [0.093, 0.075],
      [0.038, 0]
    ],
    '#d9d6ce',
    8
  )
  ktos(s, 0.1, 0.4, 5, {h: 0.26, turn: 2.8})
  tree(s, -0.42, -0.42, 0.55, v + 3)
  flowers(s, 0.42, 0.44, 0.1, 0.08, v)
  bush(s, 0.43, -0.4, 0.06, 2)
  return shine(s, 0.05, 0.3, 1, '#ffe9c0', 0.8)
})

/** Dentysta: ząb wielkości domu. Dom wielkości zęba. */
export const dentysta = variants(3, (v, random) => {
  const s = new Shape()
  const a = nth(['#2f9ab0', '#e0708a', '#5f8f4a'], v)
  paving(s, 0, 0, 0.99, 0.99, 0.2, '#cdd3d2')
  // Dziąsło, a w nim ząb z oknami
  s.bevel(0, 0, -0.1, 0.92, 0.16, 0.7, '#e58a90', {r: 0.05, edge: '#f0a3a6'})
  const [cz, y0] = [-0.1, 0.12]
  const obrys = (y: number, i: number): [number, number] => {
    const t = (i / 16) * TAU
    const k = 1 + 0.09 * Math.cos(4 * t) * -1
    const r = [0.3, 0.36, 0.375, 0.34][y]! * k
    return [Math.cos(t) * r * 1.08, -Math.sin(t) * r * 0.84]
  }
  const poziomy = [0, 0.2, 0.46, 0.66]
  s.as({gloss: 0.55}, q => {
    for (let k = 0; k < 3; k++)
      for (let i = 0; i < 16; i++) {
        const [p0, p1, p2, p3] = [obrys(k, i), obrys(k, i + 1), obrys(k + 1, i + 1), obrys(k + 1, i)]
        q.quad(
          [p0[0], y0 + poziomy[k]!, cz + p0[1]],
          [p1[0], y0 + poziomy[k]!, cz + p1[1]],
          [p2[0], y0 + poziomy[k + 1]!, cz + p2[1]],
          [p3[0], y0 + poziomy[k + 1]!, cz + p3[1]],
          nth(['#f4f2ea', '#fbfaf5', '#ffffff'], k)
        )
      }
    // Korona z czterema guzkami
    for (let i = 0; i < 16; i++) {
      const [p0, p1] = [obrys(3, i), obrys(3, i + 1)]
      q.tri([p0[0], y0 + 0.66, cz + p0[1]], [p1[0], y0 + 0.66, cz + p1[1]], [0, y0 + 0.62, cz], '#ece8dc')
    }
    for (const [x, z] of [
      [-0.17, -0.13],
      [0.17, -0.13],
      [0.17, 0.13],
      [-0.17, 0.13]
    ] as const)
      q.ico(x, y0 + 0.65, cz + z, 0.145, ['#ffffff', '#f7f5ee'], {squash: 0.8, detail: 1})
  })
  const f = wall(0, cz + 0.3, 0, y0)
  door(s, f, 0, a, {wide: 0.17, h: 0.33, step: true, frame: T.biel})
  slab(s, f, 0, 0.36, 0.44, 0.13, 0.05, a)
  sign(s, wall(0, cz + 0.35, 0, y0), 'DENTYSTA', 0, 0.425, 0.066, null, T.biel, {neon: 1})
  for (const m of [-1, 1]) {
    const q = wall(m * 0.33, cz + 0.12, m * 1.05, y0)
    pane(s, q, 0, 0.2, 0.14, 0.2, random, {frame: a, bars: [1, 0], lit: 1})
  }
  pane(s, wall(0, cz - 0.3, Math.PI, y0), 0, 0.2, 0.16, 0.2, random, {frame: a, lit: 1})
  // Szczoteczka sama myje ząb, dookoła i bez końca
  const szczotka = new Shape().look({season: 'czysty'})
  szczotka.tube(
    [
      [0.47, -0.52, 0.02],
      [0.48, 0.12, 0]
    ],
    0.024,
    a,
    {sides: 6}
  )
  szczotka.box(0.465, 0.12, 0, 0.05, 0.05, 0.2, a, {bottom: true})
  for (let i = 0; i < 5; i++) szczotka.box(0.425, 0.125, -0.08 + i * 0.04, 0.05, 0.04, 0.026, i % 2 ? '#8fd0e8' : T.biel, {bottom: true})
  spin(s, {shape: szczotka, x: 0, y: y0 + 0.56, z: cz, axis: 'y', spins: 48})
  // Piana i dwoje pacjentów: jeden wychodzi, drugi się rozmyśla
  for (const [x, z, r] of [
    [-0.36, 0.3, 0.05],
    [-0.42, 0.24, 0.035],
    [0.4, 0.27, 0.045]
  ] as const)
    s.as({gloss: 0.7}, q => q.ico(x, r + 0.01, z, r, '#e6f6ff'))
  ktos(s, 0.2, 0.4, 1 + v, {h: 0.27, turn: 0.4})
  s.box(0.2, 0.2, 0.435, 0.12, 0.045, 0.014, T.biel, {bottom: true})
  ktos(s, -0.2, 0.42, 4 + v, {h: 0.2, turn: 0.9})
  return shine(s, 0, 0.3, 1, '#dff4ff', 0.9)
})

/** Stacja krwiodawstwa: kropla na dachu i czekolada przy wyjściu */
export const krwiodawstwo = variants(2, (v, random) => {
  const s = new Shape()
  const mur = v ? '#e9dccf' : '#eceae4'
  const czerwony = '#cf2f3a'
  paving(s, 0, 0, 0.99, 0.99, 0.2, '#c9c6be')
  const [z, w, d, h] = [-0.15, 0.84, 0.58, 0.56]
  shell(s, 0, 0, z, w, h, d, mur)
  for (const k of [0, 1, 2, 3] as const) plate(s, wallOf(0, z, w, d, k), 0, h - 0.14, k % 2 ? d : w, 0.05, czerwony, 0.005)
  flatRoof(s, 0, h, z, w, d, czerwony, {h: 0.06})
  const f = wall(0, z + d / 2, 0)
  glass(s, q => plate(q, f, -0.2, 0.05, 0.36, 0.34, T.szyba, 0.008, 1))
  for (const a of [-0.38, -0.2, -0.02]) slab(s, f, a, 0.05, 0.02, 0.34, 0.02, T.biel)
  // Fotel z dawcą w oknie
  s.box(-0.24, 0.05, z + d / 2 - 0.1, 0.24, 0.07, 0.1, czerwony)
  door(s, f, 0.2, czerwony, {wide: 0.18, h: 0.37, frame: T.biel})
  canopy(s, f, 0.2, 0.4, 0.28, 0.12, czerwony)
  sign(s, f, 'ODDAJ KREW', 0, 0.485, 0.072, T.biel, czerwony, {neon: 0.7, wide: 0.7, deep: 0.02})
  for (const k of [1, 2, 3] as const)
    panes(s, wallOf(0, z, w, d, k), k === 2 ? [-0.24, 0, 0.24] : [0], [0.15], 0.16, 0.2, random, {frame: T.biel, lit: 0.7})
  // Kropla: czerwona, błyszcząca i z uśmiechem
  const kropla = new Shape()
  kropla.as({gloss: 0.85, neon: 0.28}, q =>
    q.lathe(
      0,
      0,
      0,
      [
        [0, 0],
        [0.12, 0.035],
        [0.19, 0.13],
        [0.175, 0.24],
        [0.09, 0.39],
        [0.03, 0.5],
        [0, 0.57]
      ],
      [shade(czerwony, 0.8), czerwony, czerwony, shade(czerwony, 1.1), shade(czerwony, 1.1)],
      12
    )
  )
  for (const back of [0, Math.PI]) {
    const q = wall(0, back ? -0.186 : 0.186, back)
    for (const m of [-0.055, 0.055]) plate(kropla, q, m, 0.16, 0.026, 0.045, '#3a1015', 0.004)
    znak(
      kropla,
      q,
      [
        [-0.07, 0.12],
        [0, 0.075],
        [0.07, 0.12],
        [0, 0.1]
      ],
      '#fff0ee',
      0.006
    )
  }
  s.cylinder(0, h + 0.01, z, 0.11, 0.06, T.stal, {sides: 9})
  spin(s, {shape: kropla, x: 0, y: h + 0.06, z, axis: 'y', spins: 30})
  // Każdy dostaje osiem czekolad, więc wychodzi się z tortem
  ktos(s, 0.22, 0.38, 2 + v, {h: 0.28})
  s.box(0.22, 0.12, 0.44, 0.13, 0.07, 0.07, '#6a3f26', {bottom: true})
  for (const m of [-1, 0, 1]) plate(s, wall(0.22, 0.475, 0), m * 0.038, 0.13, 0.03, 0.045, '#f0c040', 0.003)
  ktos(s, -0.16, 0.36, 5 + v, {h: 0.27, turn: Math.PI})
  ktos(s, -0.3, 0.4, 1 + v, {h: 0.26, turn: Math.PI * 0.8})
  for (const back of [0, Math.PI]) znak(s, wall(-0.42, 0.42, back), serce(0, 0.33, 0.07), czerwony, 0.008)
  s.box(-0.42, 0, 0.42, 0.016, 0.28, 0.016, T.stal)
  bush(s, 0.43, 0.42, 0.05, 1)
  return shine(s, 0, 0.32, 1, '#ffd0c8', 0.9)
})

/** Pogotowie: trzy bramy, karetki gotowe do drogi i obracające się światło na wieży */
export const pogotowie = variants(2, (v, random) => {
  const s = new Shape()
  const pas = v ? '#e5822c' : '#cf3a2e'
  patch(s, 0, 0, 1.99, 1.99, '#8d8f97', 0)
  const [z, w, d, h] = [-0.46, 1.86, 0.94, 0.72]
  shell(s, 0, 0, z, w, h, d, '#eceae2')
  flatRoof(s, 0, h, z, w, d, pas, {h: 0.07})
  const f = wall(0, z + d / 2, 0)
  for (const k of [0, 1, 2, 3] as const) {
    const q = wallOf(0, z, w, d, k)
    plate(s, q, 0, 0.56, k % 2 ? d : w, 0.05, pas, 0.005)
  }
  // Bramy: jedna otwarta, bo zawsze ktoś właśnie wyjeżdża
  for (let i = 0; i < 3; i++) {
    const a = -0.62 + i * 0.5
    slab(s, f, a, 0, 0.44, 0.52, 0.02, T.stal, {bottom: false})
    if (i === 1) s.as({season: 'czysty'}, q => plate(q, f, a, 0, 0.38, 0.47, '#2d2a28', 0.024, 0.8))
    else {
      plate(s, f, a, 0, 0.38, 0.47, '#d9dcdc', 0.024)
      for (let j = 0; j < 4; j++) plate(s, f, a, 0.1 + j * 0.095, 0.38, 0.01, '#a8adb0', 0.026)
      glass(s, q => plate(q, f, a, 0.3, 0.3, 0.075, T.szyba, 0.028, 0.8))
    }
    plate(s, f, a, 0.6, 0.12, 0.09, T.biel, 0.01)
    sign(s, f, String(i + 1), a, 0.645, 0.07, null, pas, {neon: 0.4})
  }
  door(s, f, 0.76, pas, {wide: 0.16, h: 0.36, frame: T.biel})
  pane(s, f, 0.76, 0.42, 0.18, 0.1, random, {frame: T.biel, lit: 1})
  panes(s, wallOf(0, z, w, d, 1), spread(3, 0.8), [0.2], 0.17, 0.24, random, {frame: T.biel, bars: [1, 0]})
  panes(s, wallOf(0, z, w, d, 3), spread(3, 0.8), [0.2], 0.17, 0.24, random, {frame: T.biel, bars: [1, 0]})
  panes(s, wallOf(0, z, w, d, 2), spread(6, 1.7), [0.2], 0.17, 0.24, random, {frame: T.biel, bars: [1, 0]})
  roofSign(s, -0.2, h + 0.03, z + 0.28, 'POGOTOWIE', 0.17, '#ff5a4a')
  // Wieża ze światłem
  const [tx, tz] = [0.72, z - 0.1]
  shell(s, tx, h, tz, 0.34, 0.62, 0.34, '#eceae2')
  for (const k of [0, 1, 2, 3] as const)
    s.add(krzyz(0.09, 0.012, pas), ...srodek(wallOf(tx, tz, 0.34, 0.34, k), h + 0.34), (k * Math.PI) / 2)
  flatRoof(s, tx, h + 0.62, tz, 0.34, 0.34, pas, {h: 0.04})
  s.cylinder(tx, h + 0.63, tz, 0.07, 0.05, T.czern, {sides: 8})
  const kog = new Shape()
  kog.as({neon: 1}, q => q.cylinder(0, 0, 0, 0.055, 0.1, '#4a8aff', {sides: 8, top: '#8fc0ff'}))
  kog.as({neon: 0.7}, q =>
    q
      .tri([0.05, 0.03, 0.02], [0.05, 0.03, -0.02], [0.42, 0.09, -0.1], '#9ac4ff')
      .tri([0.42, 0.09, -0.1], [0.42, 0.09, 0.1], [0.05, 0.03, 0.02], '#9ac4ff')
  )
  spin(s, {shape: kog, x: tx, y: h + 0.68, z: tz, axis: 'y', spins: 420})
  // Plac: dwie karetki, nosze i kawa, która stygnie od 1974
  karetka(s, -0.62, 0.4, -Math.PI / 2 + 0.06)
  karetka(s, -0.12, 0.44, -Math.PI / 2)
  kogut(s, -0.12, 0.3, 0.44)
  patch(s, 0.3, 0.44, 0.012, 0.8, T.biel, 1)
  patch(s, -0.37, 0.44, 0.012, 0.8, T.biel, 1)
  patch(s, -0.87, 0.44, 0.012, 0.8, T.biel, 1)
  s.box(0.56, 0.13, 0.36, 0.34, 0.03, 0.13, '#f0f0ea', {bottom: true}).box(0.56, 0.16, 0.36, 0.24, 0.045, 0.1, pas)
  for (const m of [-0.13, 0.13]) for (const n of [-0.05, 0.05]) s.box(0.56 + m, 0, 0.36 + n, 0.012, 0.13, 0.012, T.stal)
  s.box(0.41, 0.17, 0.36, 0.07, 0.07, 0.07, '#8a6242')
  ktos(s, 0.8, 0.36, 2, {color: pas, turn: -Math.PI / 2, h: 0.29})
  ktos(s, 0.33, 0.52, 5, {color: pas, turn: 2, h: 0.28})
  table(s, 0.68, 0.78, T.biel)
  s.cylinder(0.68, 0.125, 0.78, 0.024, 0.05, pas, {sides: 6})
  for (let i = 0; i < 3; i++)
    s.as({neon: 0.2, sway: 0.6}, q => q.ico(0.68 + i * 0.012, 0.2 + i * 0.045, 0.78, 0.016 + i * 0.005, '#f2f2f0'))
  bench(s, 0.42, 0.86, 0)
  ktos(s, 0.46, 0.87, 1, {h: 0.23, y: 0.05, color: pas})
  ktos(s, 0.9, 0.8, 4, {h: 0.28, color: '#f2f4f2', turn: -1.3})
  hedge(s, -0.94, 0.95, 0.16, 0.95, 0.12, 0.06)
  return shine(shine(shine(s, -0.1, 0.35, 1.5, '#fff0e0', 1), 0.7, 0.5, 1, '#ffd0c0', 0.6), tx, 0.1, 1.1, '#7aa8ff', 0.5)
})

/** Punkt na ścianie jako (x, y, z) */
const srodek = (w: Wall, y: number): [number, number, number] => {
  const p = on(w, 0, y, 0.004)
  return [p[0], p[1], p[2]]
}

/** Bocian na skrzydłach, z zawiniątkiem w dziobie; leci w stronę -Z, gdy krąży zgodnie z wirnikiem */
function bocian(x: number, y: number, z: number, paczka: boolean): Shape {
  const s = new Shape().look({season: 'czysty'})
  s.ico(x, y, z, 0.09, '#fbfaf5', {squash: 0.7}).tube(
    [
      [x, y + 0.02, z - 0.06],
      [x, y + 0.07, z - 0.18],
      [x, y + 0.06, z - 0.25]
    ],
    0.026,
    '#fbfaf5',
    {sides: 5}
  )
  s.ico(x, y + 0.065, z - 0.27, 0.036, '#fbfaf5').box(x, y + 0.045, z - 0.36, 0.018, 0.02, 0.15, '#e5622c', {bottom: true})
  for (const m of [-1, 1]) {
    const p: Vec[] = [
      [x + m * 0.05, y + 0.03, z - 0.07],
      [x + m * 0.4, y + 0.13, z - 0.03],
      [x + m * 0.38, y + 0.12, z + 0.09],
      [x + m * 0.05, y + 0.03, z + 0.07]
    ]
    s.quad(p[0]!, p[1]!, p[2]!, p[3]!, '#fbfaf5').quad(p[3]!, p[2]!, p[1]!, p[0]!, '#e6e4dc')
    const t: Vec[] = [
      [x + m * 0.24, y + 0.087, z - 0.05],
      [x + m * 0.44, y + 0.14, z - 0.04],
      [x + m * 0.42, y + 0.128, z + 0.12],
      [x + m * 0.22, y + 0.08, z + 0.1]
    ]
    s.quad(t[0]!, t[1]!, t[2]!, t[3]!, '#22242b').quad(t[3]!, t[2]!, t[1]!, t[0]!, '#22242b')
    s.box(x + m * 0.02, y - 0.02, z + 0.16, 0.012, 0.012, 0.2, '#e5622c')
  }
  if (paczka) s.box(x, y - 0.03, z - 0.4, 0.008, 0.08, 0.008, T.biel).ico(x, y - 0.08, z - 0.4, 0.058, '#f0b7c4', {squash: 1.15})
  return s
}

/** Porodówka: bociany krążą nad dachem i lądują po kolei, jak samoloty */
export const porodowka = variants(2, (v, random) => {
  const s = new Shape()
  const [mur, roz, blekit] = v ? (['#e6ddd0', '#e98fa8', '#7fb4d8'] as const) : (['#f0e3d6', '#ef9fb0', '#8fbfe0'] as const)
  lawn(s, 0, 0, 1.99, 1.99)
  s.as({season: 'odsniezany'}, q => q.box(0, 0, 0.5, 0.5, 0.014, 0.98, T.sciezka))
  const h = gmach(s, 0, -0.42, 1.8, 0.9, 2, random, {
    mur,
    pietro: 0.5,
    co: 0.3,
    okno: [0.16, 0.27],
    przerwa: 0.9,
    naPietrach: 2,
    dach: 'plaski',
    pane: {frame: T.biel, bars: [1, 0], sill: T.biel, lit: 0.85}
  })
  // Co drugie okno ma różową albo niebieską okiennicę
  const f = wall(0, 0.03, 0)
  for (const [i, a] of [-0.72, 0.72].entries())
    for (const y of [0.18, 0.68]) slab(s, f, a, y + 0.31, 0.2, 0.04, 0.05, (i + (y > 0.5 ? 1 : 0)) % 2 ? roz : blekit)
  for (const a of [-0.09, 0.09]) door(s, f, a, a < 0 ? roz : blekit, {wide: 0.16, h: 0.36, step: false, frame: T.biel})
  ganek(s, f, 0, 0.44, 0.54, 0.24, roz)
  sign(s, f, 'PORODÓWKA', 0, 0.84, 0.1, T.biel, '#c9506f', {neon: 0.7, wide: 0.88, deep: 0.03})
  // Gniazdo na kominie; bocian dyżurny
  const [gx, gz] = [-0.55, -0.5]
  s.box(gx, h, gz, 0.18, 0.3, 0.18, '#b5654a')
  s.lathe(
    gx,
    h + 0.3,
    gz,
    [
      [0.12, 0],
      [0.24, 0.05],
      [0.25, 0.11],
      [0.16, 0.09],
      [0, 0.06]
    ],
    ['#7a5a38', '#8f6f48', '#a8875a', '#6a4d30'],
    10
  )
  for (const m of [-0.03, 0.03]) s.box(gx + m, h + 0.36, gz, 0.012, 0.16, 0.012, '#e5622c')
  s.ico(gx, h + 0.57, gz, 0.085, '#fbfaf5', {squash: 0.8}).box(gx, h + 0.54, gz - 0.09, 0.09, 0.06, 0.08, '#22242b')
  s.tube(
    [
      [gx, h + 0.6, gz + 0.05],
      [gx, h + 0.76, gz + 0.09]
    ],
    0.024,
    '#fbfaf5',
    {sides: 5}
  )
  s.ico(gx, h + 0.78, gz + 0.09, 0.036, '#fbfaf5').box(gx, h + 0.765, gz + 0.18, 0.018, 0.018, 0.14, '#e5622c', {bottom: true})
  // Krąg podejścia do lądowania
  const lot = new Shape().add(bocian(0.62, 0, 0, true)).add(bocian(0.62, 0.16, 0, v === 1), 0, 0, 0, Math.PI)
  spin(s, {shape: lot, x: 0.1, y: h + 0.7, z: -0.3, axis: 'y', spins: 44})
  // Wielki smoczek przed wejściem
  const [sx, sz] = [-0.66, 0.56]
  s.cylinder(sx, 0, sz, 0.22, 0.06, T.biel, {sides: 12})
  s.lathe(
    sx,
    0.06,
    sz,
    [
      [0.16, 0],
      [0.17, 0.05],
      [0.075, 0.07],
      [0.06, 0.12],
      [0.1, 0.2],
      [0.095, 0.27],
      [0.05, 0.32],
      [0, 0.33]
    ],
    [blekit, blekit, '#f0dcae', '#f0dcae', '#f7e6bd', '#f7e6bd', '#f7e6bd'],
    12
  )
  // Ojcowie chodzą w kółko od rana
  const [ox, oz] = [0.6, 0.56]
  placka(s, ox, oz, 0.3, T.sciezka, {y: 0.0155})
  const wir = new Shape()
  for (let i = 0; i < 4; i++) {
    const t = (i / 4) * TAU
    ktos(wir, Math.cos(t) * 0.22, -Math.sin(t) * 0.22, i * 3 + v, {h: 0.27, y: 0, turn: t + Math.PI})
  }
  spin(s, {shape: wir, x: ox, y: 0.016, z: oz, axis: 'y', spins: 70})
  s.box(ox, 0, oz, 0.06, 0.05, 0.06, T.stal).lathe(
    ox,
    0.05,
    oz,
    [
      [0.05, 0],
      [0.05, 0.02],
      [0.02, 0.03]
    ],
    '#8a8f98',
    7
  )
  // Ktoś już wychodzi z zawiniątkiem i balonami
  ktos(s, 0.02, 0.5, 1, {h: 0.28})
  s.box(0.02, 0.13, 0.55, 0.1, 0.05, 0.05, roz, {bottom: true})
  s.as({sway: 0.6, season: 'czysty', gloss: 0.5}, q => {
    for (let i = 0; i < 3; i++) {
      const [x, y] = [0.1 + i * 0.05, 0.5 + (i % 2) * 0.09]
      q.box(x, 0.2, 0.48, 0.005, y - 0.2, 0.005, T.biel).ico(x, y + 0.05, 0.48, 0.05, nth([roz, blekit, '#f0d060'], i), {squash: 1.15})
    }
  })
  tree(s, -0.86, 0.9, 0.55, 5)
  tree(s, 0.88, 0.92, 0.5, 2)
  flowers(s, -0.34, 0.86, 0.2, 0.12, v)
  globe(s, 0.32, 0.88, 0.48)
  globe(s, -0.3, 0.3, 0.48)
  return shine(shine(s, 0, 0.3, 1.5, '#ffe0d0', 1), ox, oz, 0.8, '#fff0d0', 0.5)
})

/** Szpital powiatowy: karetka pod wiatą, kroplówka na spacerze i lekarz, który biegnie */
export const szpitalik = variants(2, (v, random) => {
  const s = new Shape()
  const [mur, pas] = v ? (['#d9e4e6', '#3f7fa0'] as const) : (['#ece6d6', '#4f8f7a'] as const)
  paving(s, 0, 0, 1.99, 1.99, 0.33, '#c4c1b8')
  const h = gmach(s, -0.2, -0.46, 1.46, 0.86, 3, random, {
    mur,
    pietro: 0.42,
    co: 0.25,
    okno: [0.14, 0.24],
    przerwa: 0.5,
    dach: 'plaski',
    pane: {frame: T.biel, bars: [1, 0], lit: 0.75}
  })
  const f = wall(-0.2, -0.03, 0)
  for (let r = 1; r < 3; r++) plate(s, f, 0, 0.07 + r * 0.42, 1.46, 0.04, pas, 0.024)
  door(s, f, -0.09, pas, {wide: 0.16, h: 0.34, step: false, frame: T.biel})
  door(s, f, 0.09, pas, {wide: 0.16, h: 0.34, step: false, frame: T.biel})
  sign(s, f, 'SZPITAL', 0, 0.44, 0.1, '#cf2f3a', T.biel, {neon: 1, wide: 0.6, deep: 0.04})
  // Krzyż świeci na czerwono z trzech ulic
  s.box(-0.62, h, -0.4, 0.05, 0.16, 0.05, T.stal)
  const kr = krzyz(0.22, 0.09, '#f0404a')
  spin(s, {shape: kr, x: -0.62, y: h + 0.36, z: -0.4, axis: 'y', spins: 26})
  // Izba przyjęć z podjazdem
  const [ix, iz] = [0.72, -0.5]
  shell(s, ix, 0, iz, 0.46, 0.5, 0.82, shade(mur, 0.95))
  flatRoof(s, ix, 0.5, iz, 0.46, 0.82, pas, {h: 0.05})
  const g = wall(ix, iz + 0.41, 0)
  s.as({season: 'czysty'}, q => plate(q, g, 0, 0, 0.36, 0.38, '#9cc6da', 0.008, 1))
  slab(s, g, 0, 0, 0.018, 0.38, 0.014, T.biel)
  s.box(ix, 0.42, iz + 0.62, 0.5, 0.045, 0.46, '#cf2f3a', {bottom: true, top: '#e0e0da'})
  for (const m of [-0.22, 0.22]) s.box(ix + m, 0, iz + 0.82, 0.03, 0.42, 0.03, T.stal)
  sign(s, wall(ix, iz + 0.85, 0), 'SOR', 0, 0.443, 0.04, null, T.biel, {neon: 1})
  karetka(s, ix, 0.32, -Math.PI / 2)
  kogut(s, ix, 0.292, 0.32)
  clutter(s, 0.1, h + 0.01, -0.46, 0.7, 0.6, random, 0.7)
  panes(s, wallOf(ix, iz, 0.46, 0.82, 1), spread(3, 0.76), [0.16], 0.15, 0.2, random, {frame: T.biel, lit: 0.8})
  // Pacjenci na spacerze z kroplówką; lekarz biega dookoła klombu
  const [kx, kz] = [-0.44, 0.5]
  placka(s, kx, kz, 0.42, '#d9cdb2', {y: 0.0165})
  s.cylinder(kx, 0, kz, 0.2, 0.05, '#a39a88', {sides: 12, top: '#6f9a4a'})
  flowers(s, kx, kz, 0.2, 0.2, v + 2)
  s.as({season: 'kwiat'}, q => {
    for (let i = 0; i < 10; i++)
      q.box(kx + Math.cos(i * 0.63) * 0.14, 0.05, kz + Math.sin(i * 0.63) * 0.14, 0.04, 0.06, 0.04, i % 2 ? '#cf3a4a' : '#f6f2ea')
  })
  const bieg = new Shape()
  ktos(bieg, 0.31, 0, 4, {h: 0.29, y: 0, color: '#f4f6f4', turn: Math.PI})
  bieg.box(0.31, 0.12, -0.07, 0.07, 0.09, 0.012, '#c98f52', {bottom: true})
  spin(s, {shape: bieg, x: kx, y: 0.017, z: kz, axis: 'y', spins: 95})
  for (const [i, [x, z]] of (
    [
      [-0.88, 0.16],
      [0.06, 0.66]
    ] as const
  ).entries()) {
    ktos(s, x, z, i * 3 + v, {h: 0.27, color: i ? '#a8c8e0' : '#d0b8e0', turn: i ? -0.6 : 0.5, hair: '#cfd0cc'})
    s.box(x + 0.09, 0, z, 0.012, 0.36, 0.012, T.stal)
      .box(x + 0.09, 0, z, 0.08, 0.015, 0.08, T.stal)
      .box(x + 0.07, 0.27, z, 0.045, 0.075, 0.02, '#bfe4f0', {bottom: true})
  }
  bench(s, -0.86, 0.72, Math.PI / 2)
  ktos(s, -0.85, 0.72, 6, {h: 0.22, y: 0.05, turn: Math.PI / 2, color: '#a8c8e0'})
  tree(s, -0.86, 0.94, 0.55, 5)
  tree(s, 0.3, 0.86, 0.6, 3)
  hedge(s, -0.6, 0.95, 0.12, 0.95, 0.12, 0.06)
  globe(s, 0.36, 0.3, 0.5)
  return shine(shine(s, -0.2, 0.2, 1.4, '#e8f4ff', 1), ix, 0.3, 1, '#ffd0c8', 0.8)
})

/** Sanatorium: tarasy, tężnia, pijalnia i wieczorek taneczny, który trwa od turnusu pierwszego */
export const sanatorium = variants(2, (v, random) => {
  const s = new Shape()
  const [mur, drewno, dach] = v ? (['#e9dfc8', '#7a5a3a', '#5f8a78'] as const) : (['#f4ecda', '#8a5a34', '#a8483a'] as const)
  lawn(s, 0, 0, 2.99, 2.99)
  s.as({season: 'odsniezany'}, q => q.box(0.1, 0, 0.5, 2.4, 0.016, 0.34, T.sciezka).box(-0.3, 0, 0.98, 0.34, 0.016, 0.98, T.sciezka))
  // Główny dom z werandami i wieżyczką
  const [x0, z, w, d] = [-0.32, -0.86, 2.1, 0.86]
  const h = gmach(s, x0, z, w, d, 3, random, {
    mur,
    trim: drewno,
    pietro: 0.46,
    co: 0.3,
    okno: [0.15, 0.27],
    dach: 'kopertowy',
    kolor: dach,
    wznios: 0.34,
    pane: {frame: T.biel, bars: [1, 1], lit: 0.8}
  })
  const f = wall(x0, z + d / 2, 0)
  for (let r = 0; r < 3; r++) {
    const y = 0.46 * r + 0.03
    if (r) {
      slab(s, f, 0, y, w, 0.03, 0.22, drewno)
      for (let i = 0; i <= 20; i++)
        if (i % 2 === 0) slab(s, f, (i / 20 - 0.5) * (w - 0.03), y + 0.03, 0.014, 0.12, 0.014, T.biel, {from: 0.2, bottom: false})
      slab(s, f, 0, y + 0.15, w, 0.016, 0.02, T.biel, {from: 0.198})
    }
    for (let i = 0; i <= 7; i++) slab(s, f, (i / 7 - 0.5) * (w - 0.05), y, 0.032, 0.46, 0.032, drewno, {from: 0.19, bottom: false})
  }
  slab(s, f, 0, 0.03 + 3 * 0.46 - 0.03, w + 0.04, 0.03, 0.26, drewno, {top: dach})
  // Kuracjusze w kocach na werandzie
  for (const [i, [a, r]] of (
    [
      [-0.75, 1],
      [-0.15, 1],
      [0.45, 1],
      [-0.45, 2],
      [0.15, 2],
      [0.75, 2]
    ] as const
  ).entries()) {
    const [px, pz] = [x0 + a, z + d / 2 + 0.1]
    const y = 0.46 * r + 0.06
    s.box(px, y, pz, 0.09, 0.05, 0.16, nth(['#c9574b', '#2f78b0', '#e0b04a'], i)).box(
      px,
      y + 0.05,
      pz - 0.05,
      0.05,
      0.05,
      0.05,
      nth(['#8a6242', '#cfd0cc', '#5a3f2c'], i)
    )
  }
  door(s, f, 0, drewno, {wide: 0.22, h: 0.36, step: true, frame: T.biel})
  sign(s, wall(x0, z + d / 2 + 0.23, 0), 'SANATORIUM', 0, 0.47, 0.095, drewno, '#ffe8b8', {neon: 0.9, wide: 0.94, deep: 0.02})
  // Wieżyczka
  s.cylinder(x0 - 0.92, 0, z + 0.36, 0.24, h + 0.3, mur, {sides: 10})
  for (let r = 0; r < 4; r++)
    for (let i = 0; i < 4; i++) {
      const t = -1.4 + i * 0.72
      pane(s, wall(x0 - 0.92 + Math.sin(t) * 0.231, z + 0.36 + Math.cos(t) * 0.231, t), 0, 0.14 + r * 0.42, 0.1, 0.2, random, {
        frame: T.biel,
        lit: 0.9
      })
    }
  s.lathe(
    x0 - 0.92,
    h + 0.3,
    z + 0.36,
    [
      [0.3, 0],
      [0.24, 0.12],
      [0.1, 0.32],
      [0.03, 0.44],
      [0, 0.6]
    ],
    [dach, shade(dach, 1.08), dach, ZLOTO],
    10
  )
  // Tężnia: tarnina, sól i powietrze jak nad morzem, tylko bez morza
  const [tx, tz] = [1.12, -0.5]
  for (let i = 0; i < 5; i++) {
    const zz = tz - 0.8 + i * 0.4
    for (const m of [-1, 1])
      s.tube(
        [
          [tx + m * 0.22, 0, zz],
          [tx + m * 0.1, 0.86, zz]
        ],
        0.022,
        '#6a4a2c',
        {sides: 4}
      )
    s.box(tx, 0.84, zz, 0.3, 0.04, 0.05, '#6a4a2c', {bottom: true})
  }
  for (const m of [-1, 1]) {
    const p = (zz: number, y: number): Vec => [tx + m * (0.19 - y * 0.12), y, zz]
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 3; j++) {
        const [a, b] = [tz - 0.78 + i * 0.195, tz - 0.78 + (i + 1) * 0.195]
        const [y0, y1] = [0.1 + j * 0.23, 0.1 + (j + 1) * 0.23]
        const c = nth(['#6f6a4a', '#857d58', '#5f5c40', '#9a916a'], i * 3 + j * 2)
        if (m > 0) s.quad(p(b, y0), p(a, y0), p(a, y1), p(b, y1), c)
        else s.quad(p(a, y0), p(b, y0), p(b, y1), p(a, y1), c)
      }
  }
  s.box(tx, 0, tz, 0.56, 0.05, 1.7, '#8a8f8a', {top: '#8fc0c8'})
  gableRoof(s, tx, 0.88, tz, 0.3, 0.12, 1.64, '#7a5a3a', {along: 'z', wall: '#6a4a2c', eave: 0.06, verge: 0.03, thick: 0.02})
  // Pijalnia: źródełko pod kopułką i kubek z dziobkiem
  const [px, pz] = [0.72, 0.98]
  placka(s, px, pz, 0.42, '#d9cdb2', {y: 0.017, n: 12})
  for (let i = 0; i < 6; i++) {
    const t = (i / 6) * TAU
    s.cylinder(px + Math.cos(t) * 0.28, 0, pz + Math.sin(t) * 0.28, 0.024, 0.52, T.biel, {sides: 6})
  }
  s.lathe(
    px,
    0.52,
    pz,
    [
      [0.36, 0],
      [0.34, 0.06],
      [0.22, 0.2],
      [0.05, 0.28],
      [0, 0.38]
    ],
    [T.biel, dach, shade(dach, 1.08), ZLOTO],
    12
  )
  s.cylinder(px, 0, pz, 0.11, 0.17, '#b9b0a0', {sides: 9})
  s.as({neon: 0.35, gloss: 0.8, season: 'czysty'}, q => q.ico(px, 0.2, pz, 0.075, '#8fd8f0', {squash: 0.8}))
  kolejka(
    s,
    [
      [px - 0.2, pz + 0.3],
      [px - 0.72, pz + 0.34]
    ],
    0.15,
    v * 2,
    0.26
  )
  // Dancing: pary obracają się każda po swojemu, a wszystkie razem wokół parkietu
  const [dx, dz] = [-0.94, 0.98]
  s.box(dx, 0, dz, 0.88, 0.04, 0.8, '#a8753f', {top: '#c9935a'})
  const parkiet = new Shape()
  for (let i = 0; i < 4; i++) {
    const t = (i / 4) * TAU
    const [a, b] = [Math.cos(t) * 0.24, -Math.sin(t) * 0.24]
    ktos(parkiet, a - 0.045, b, i * 2 + v, {h: 0.27, y: 0, turn: Math.PI / 2, hair: '#e2e2dc'})
    ktos(parkiet, a + 0.045, b, i * 2 + 1 + v, {h: 0.25, y: 0, turn: -Math.PI / 2, hair: i % 2 ? '#cfd0cc' : '#c98a3f'})
  }
  spin(s, {shape: parkiet, x: dx, y: 0.04, z: dz, axis: 'y', spins: 54})
  // Lampiony i orkiestra z jednego akordeonu
  for (const [a, b] of [
    [-0.42, -0.38],
    [0.42, -0.38],
    [0.42, 0.38],
    [-0.42, 0.38]
  ] as const)
    s.box(dx + a, 0, dz + b, 0.025, 0.62, 0.025, drewno)
  neon(
    s,
    q => {
      for (let k = 0; k < 4; k++) {
        const [a, b] = nth(
          [
            [
              [-0.42, -0.38],
              [0.42, -0.38]
            ],
            [
              [0.42, -0.38],
              [0.42, 0.38]
            ],
            [
              [0.42, 0.38],
              [-0.42, 0.38]
            ],
            [
              [-0.42, 0.38],
              [-0.42, -0.38]
            ]
          ] as const,
          k
        )
        for (let i = 1; i < 5; i++) {
          const t = i / 5
          q.ico(
            dx + a[0] + (b[0] - a[0]) * t,
            0.6 - Math.sin(t * Math.PI) * 0.08,
            dz + a[1] + (b[1] - a[1]) * t,
            0.026,
            nth(['#ff7a5a', '#ffd35a', '#7affb0', '#8ac0ff'], i + k)
          )
        }
      }
    },
    0.95
  )
  ktos(s, dx, dz - 0.46, 5, {h: 0.28})
  s.box(dx, 0.11, dz - 0.4, 0.13, 0.08, 0.05, '#cf3a2e', {bottom: true})
  // Alejka
  for (const [i, x] of [-0.62, 0.0, 0.32].entries()) bench(s, x, 0.76, 0, i ? T.drewno : drewno)
  ktos(s, 0.02, 0.77, 6, {h: 0.23, y: 0.05, hair: '#e2e2dc'})
  ktos(s, 0.3, 0.77, 3, {h: 0.23, y: 0.05, hair: '#cfd0cc'})
  parasol(s, 0.16, 1.2, 0.2, dach, T.biel, 0.38)
  table(s, 0.16, 1.2, T.biel)
  tree(s, -1.32, 0.3, 0.8, 5)
  tree(s, 1.32, 0.56, 0.62, 2, 'swierk')
  tree(s, 1.34, 1.32, 0.66, 4, 'swierk')
  tree(s, 0.3, 1.34, 0.6, 7)
  flowers(s, -0.52, 0.28, 0.3, 0.12, 2)
  flowers(s, 0.12, 0.28, 0.3, 0.12, 5)
  globe(s, -0.52, 1.36, 0.5)
  globe(s, 0.5, 0.42, 0.5)
  return shine(shine(shine(s, x0, 0, 1.8, '#ffd9a0', 0.9), dx, dz, 1.2, '#ffc890', 1), px, pz, 0.9, '#c0f0ff', 0.7)
})
