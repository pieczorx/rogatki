import {Shape, shade, type Vec} from '../../kit.ts'
import {
  awning,
  bench,
  bush,
  canopy,
  door,
  fence,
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
  pane,
  panes,
  parasol,
  parked,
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
  spire,
  T,
  table,
  tree,
  wall,
  wallOf
} from '../miasto/klocki.ts'
import {variants} from '../tools.ts'
import {arch, dome, statue} from './cuda/czesci.ts'
import {palma} from './czesci.ts'
import {gmach, jupiter, kolejka, ktos, kula, TAU, znak, zaplecze, ZLOTO} from './publiczne-czesci.ts'

// Scena, galeria i rozrywka: wszystko, po co wychodzi się z domu wieczorem. Front na +Z.

/** Teatr lalek: kukiełki większe od dyrektora, a jedna tańczy nad wejściem na sznurkach */
export const teatrlalek = variants(3, (v, random) => {
  const s = new Shape()
  const [mur, a, b] = nth(
    [
      ['#6a3f7a', '#f0bf2a', '#cf3a4a'],
      ['#2f6f7a', '#f0a03a', '#e0607a'],
      ['#a83a44', '#f2d06a', '#3f7fa8']
    ] as const,
    v
  )
  paving(s, 0, 0, 0.99, 0.99, 0.2, '#cbbfae')
  const [z, w, d, h] = [-0.14, 0.84, 0.6, 0.72]
  shell(s, 0, 0, z, w, h, d, mur)
  flatRoof(s, 0, h, z, w, d, a, {h: 0.05})
  const f = wall(0, z + d / 2, 0)
  // Kurtyna: fałdy i scena w ścianie
  s.as({season: 'czysty'}, q => plate(q, f, 0, 0.16, 0.6, 0.42, '#2a1a24', 0.006, 0.75))
  for (const m of [-1, 1])
    for (let i = 0; i < 4; i++)
      slab(s, f, m * (0.29 - i * 0.032), 0.16, 0.032, 0.42 - i * 0.05, 0.03 + (i % 2) * 0.015, i % 2 ? b : shade(b, 0.82), {bottom: true})
  for (let i = 0; i < 6; i++)
    znak(
      s,
      f,
      [
        [-0.3 + i * 0.1, 0.58],
        [-0.25 + i * 0.1, 0.49],
        [-0.2 + i * 0.1, 0.58]
      ],
      i % 2 ? b : a,
      0.05
    )
  slab(s, f, 0, 0.58, 0.68, 0.03, 0.06, a)
  slab(s, f, 0, 0.12, 0.66, 0.045, 0.1, a, {top: '#a8753f'})
  // Aktorzy w okienku
  for (const [x, c, k] of [
    [-0.1, '#f0bf2a', '#cf3a2e'],
    [0.09, '#e8d3b4', '#3f7fa8']
  ] as const)
    s.lathe(
      x,
      0.165,
      z + d / 2 + 0.04,
      [
        [0.04, 0],
        [0.03, 0.07],
        [0, 0.09]
      ],
      k,
      7
    )
      .ico(x, 0.27, z + d / 2 + 0.04, 0.038, c)
      .lathe(
        x,
        0.29,
        z + d / 2 + 0.04,
        [
          [0.035, 0],
          [0, 0.08]
        ],
        k,
        6
      )
  sign(s, wall(0, z + d / 2 + 0.03, 0), 'TEATR LALEK', 0, 0.66, 0.07, null, a, {neon: 1})
  zaplecze(s, wallOf(0, z, w, d, 2), w, h, a)
  // Wielka dłoń trzyma krzyżak, a pod nim wiruje kukiełka
  const [hx, hz] = [0.0, z]
  s.box(hx, h, hz - 0.1, 0.05, 0.86, 0.05, T.stal)
  s.box(hx, h + 0.82, hz + 0.02, 0.12, 0.1, 0.28, '#f2dcc4', {bottom: true})
  for (let i = 0; i < 4; i++) s.box(hx - 0.045 + i * 0.03, h + 0.78, hz + 0.18, 0.025, 0.05, 0.07, '#f2dcc4', {bottom: true})
  const lalka = new Shape().look({season: 'czysty'})
  lalka.box(0, 0.74, 0, 0.36, 0.022, 0.04, T.drewno, {bottom: true}).box(0, 0.74, 0, 0.04, 0.022, 0.3, T.drewno, {bottom: true})
  for (const [x, y] of [
    [-0.16, 0.46],
    [0.16, 0.5],
    [0, 0.6]
  ] as const)
    lalka.box(x, y, 0, 0.005, 0.74 - y, 0.005, '#f2f2f0')
  lalka
    .ico(0, 0.52, 0, 0.09, '#f0d3b4')
    .lathe(
      0,
      0.57,
      0,
      [
        [0.085, 0],
        [0.05, 0.08],
        [0, 0.15]
      ],
      b,
      8
    )
    .ico(0, 0.52, 0.095, 0.02, '#cf3a2e')
  for (const m of [-0.035, 0.035]) lalka.box(m, 0.53, 0.078, 0.016, 0.022, 0.012, T.czern)
  lalka.lathe(
    0,
    0.2,
    0,
    [
      [0.12, 0],
      [0.1, 0.1],
      [0.05, 0.24]
    ],
    ['#3f8f6a', '#4aa07a'],
    8
  )
  lalka
    .tube(
      [
        [0.05, 0.4, 0],
        [0.12, 0.38, 0],
        [0.16, 0.46, 0.02]
      ],
      0.02,
      '#4aa07a',
      {sides: 5}
    )
    .tube(
      [
        [-0.05, 0.4, 0],
        [-0.12, 0.36, 0.02],
        [-0.16, 0.44, 0.03]
      ],
      0.02,
      '#4aa07a',
      {sides: 5}
    )
  lalka
    .tube(
      [
        [0.04, 0.21, 0],
        [0.06, 0.1, 0.05],
        [0.05, 0.02, 0.0]
      ],
      0.02,
      a,
      {sides: 5}
    )
    .tube(
      [
        [-0.04, 0.21, 0],
        [-0.07, 0.12, 0.02],
        [-0.04, 0.05, 0.08]
      ],
      0.02,
      a,
      {sides: 5}
    )
  spin(s, {shape: lalka, x: hx, y: h + 0.05, z: hz + 0.1, axis: 'y', spins: 66})
  // Widownia: pierwszy rząd to krasnale, bo nic by nie widziały
  for (let i = 0; i < 5; i++) ktos(s, -0.26 + i * 0.13, 0.36, i + v, {h: 0.15, turn: Math.PI})
  for (let i = 0; i < 3; i++) ktos(s, -0.2 + i * 0.2, 0.45, i * 2 + v, {h: 0.25, turn: Math.PI})
  for (const k of [1, 3] as const) pane(s, wallOf(0, z, w, d, k), 0, 0.3, 0.14, 0.2, random, {frame: a, bars: [1, 1], lit: 1})
  door(s, wallOf(0, z, w, d, 1), 0.18, a, {wide: 0.14, h: 0.32})
  return shine(s, 0, 0.35, 1, '#ffd08a', 1)
})

/** Kino samochodowe: ekran, rzędy aut i ktoś, kto zawsze zostawia włączone światła */
export const kinosamochodowe = variants(2, v => {
  const s = new Shape()
  patch(s, 0, 0, 2.99, 2.99, '#7f828c', 0)
  // Ekran na kratownicy: zachód słońca i odjeżdżający pociąg
  const z = -1.2
  for (const x of [-1.1, -0.4, 0.4, 1.1]) {
    s.box(x, 0, z - 0.08, 0.06, 1.62, 0.06, T.stal)
    s.tube(
      [
        [x, 1.1, z - 0.1],
        [x, 0, z - 0.24]
      ],
      0.02,
      T.stal,
      {sides: 4}
    )
  }
  s.box(0, 0.42, z, 2.5, 1.18, 0.07, '#2a2c34', {bottom: true})
  const e = wall(0, z + 0.035, 0)
  s.as({season: 'czysty', neon: 0.85}, q => {
    plate(q, e, 0, 0.48, 2.38, 0.3, v ? '#2f4a7a' : '#5a3f6a', 0.006)
    plate(q, e, 0, 0.78, 2.38, 0.24, v ? '#4a7ab0' : '#c9576a', 0.006)
    plate(q, e, 0, 1.02, 2.38, 0.24, v ? '#7ab0d8' : '#f0905a', 0.006)
    plate(q, e, 0, 1.26, 2.38, 0.28, v ? '#a8d4ec' : '#f9c878', 0.006)
    znak(
      q,
      e,
      Array.from({length: 14}, (_, i): [number, number] => [0.5 + Math.cos((i / 14) * TAU) * 0.24, 0.98 + Math.sin((i / 14) * TAU) * 0.24]),
      v ? '#f6f6ee' : '#fff0b0',
      0.009
    )
    for (const [i, x] of [-0.87, -0.6, -0.25, 0.1, 0.86].entries())
      znak(
        q,
        e,
        [
          [x - 0.3, 0.76],
          [x + 0.3, 0.76],
          [x + 0.04, 1.0 + (i % 3) * 0.08]
        ],
        v ? '#22365a' : '#3f2a4f',
        0.012
      )
    // Pociąg na horyzoncie
    plate(q, e, 0, 0.72, 2.38, 0.05, '#1f1a28', 0.015)
    for (let i = 0; i < 4; i++) {
      plate(q, e, -0.62 + i * 0.2, 0.78, 0.18, 0.1, '#16141f', 0.018)
      for (let k = 0; k < 3; k++) plate(q, e, -0.67 + i * 0.2 + k * 0.05, 0.82, 0.03, 0.035, '#ffe08a', 0.021)
    }
    plate(q, e, 0.22, 0.78, 0.24, 0.075, '#16141f', 0.018)
    plate(q, e, 0.28, 0.85, 0.035, 0.07, '#16141f', 0.018)
    for (let i = 0; i < 3; i++)
      znak(
        q,
        e,
        Array.from({length: 7}, (_, k): [number, number] => [
          0.2 - i * 0.12 + Math.cos((k / 7) * TAU) * (0.035 + i * 0.015),
          0.98 + i * 0.05 + Math.sin((k / 7) * TAU) * (0.035 + i * 0.015)
        ]),
        '#f6e6d8',
        0.02
      )
  })
  sign(s, wall(0, z + 0.05, 0), 'KONIEC', -0.7, 1.36, 0.14, null, '#cf3a3a', {neon: 1})
  neon(s, q => {
    for (let i = 0; i < 26; i++) q.ico(-1.22 + i * 0.0976, 1.63, z + 0.01, 0.022, i % 2 ? '#ffd35a' : '#ff6a5a')
  })
  sign(s, wall(0, z - 0.035, Math.PI), 'KINO', 0, 1, 0.4, null, '#ffd35a', {neon: 0.7})
  // Rzędy aut na garbach, w każdym ktoś z popcornem
  const auta = [0, 1, 3, 8, 9, 22, 24, 25, 27, 31, 2, 10]
  for (let r = 0; r < 3; r++) {
    const pz = -0.34 + r * 0.56
    s.box(0, 0, pz + 0.24, 2.4, 0.035, 0.12, '#6d707a', {taperZ: 0.5})
    for (let i = 0; i < 4; i++) {
      const x = -0.92 + i * 0.6 + (r % 2) * 0.1
      const n = r * 4 + i
      if ((n * 5 + v) % 11 === 3) continue
      parked(s, x, pz, Math.PI / 2 + (n % 3 === 0 ? 0.05 : 0), nth(auta, n * 3 + v), 0.88)
      s.box(x + 0.22, 0, pz + 0.06, 0.018, 0.26, 0.018, T.stal).box(x + 0.22, 0.24, pz + 0.06, 0.05, 0.07, 0.04, '#33363f', {bottom: true})
      if (n === 5 || n === 2) {
        ktos(s, x, pz + 0.04, n + v, {h: 0.2, y: 0.19, turn: Math.PI})
        s.box(x + 0.05, 0.25, pz - 0.02, 0.04, 0.05, 0.04, '#cf3a2e', {taper: 1.2, bottom: true})
      }
    }
  }
  // Budka z popcornem i projektor
  const [bx, bz] = [1.04, 1.16]
  shell(s, bx, 0, bz, 0.56, 0.44, 0.4, '#f2e6d0')
  const f = wall(bx, bz + 0.2, 0)
  for (let i = 0; i < 7; i++) plate(s, f, -0.24 + i * 0.08, 0, 0.04, 0.16, '#cf3a2e', 0.004)
  s.as({season: 'czysty'}, q => plate(q, f, 0, 0.17, 0.42, 0.18, '#4a2f22', 0.005, 1))
  awning(s, f, 0, 0.4, 0.52, '#cf3a2e', T.biel, 0.16, 7)
  flatRoof(s, bx, 0.44, bz, 0.56, 0.4, '#cf3a2e', {h: 0.04})
  s.box(bx, 0.47, bz, 0.26, 0.24, 0.26, '#cf3a2e', {taper: 1.18})
  for (let i = 0; i < 4; i++)
    for (const k of [0, 1, 2, 3] as const)
      plate(s, wallOf(bx, bz, 0.275, 0.275, k), -0.095 + i * 0.066, 0.47, 0.03, 0.23, i % 2 ? T.biel : '#cf3a2e', 0.008)
  for (let i = 0; i < 9; i++)
    s.ico(bx + Math.cos(i * 2.4) * 0.1, 0.74 + (i % 3) * 0.03, bz + Math.sin(i * 2.4) * 0.1, 0.055, i % 2 ? '#fff4d0' : '#f7e4a8', {
      seed: i,
      jag: 0.15
    })
  kolejka(
    s,
    [
      [bx - 0.42, bz + 0.18],
      [bx - 1.0, bz + 0.2]
    ],
    0.15,
    v * 2,
    0.27
  )
  // Reflektor wożony w kółko nad placem
  const wiazka = new Shape().look({neon: 0.5})
  wiazka.tri([0, 0, 0.02], [0, 0, -0.02], [0.5, 0.42, -0.07], '#fff2c0').tri([0.5, 0.42, -0.07], [0.5, 0.42, 0.07], [0, 0, 0.02], '#fff2c0')
  spin(s, {shape: wiazka, x: -1.3, y: 0.16, z: 1.28, axis: 'y', spins: 60})
  s.cylinder(-1.3, 0, 1.28, 0.08, 0.13, '#33363f', {sides: 8}).box(-1.3, 0.12, 1.28, 0.09, 0.06, 0.09, T.stal)
  roofSign(s, -0.74, 0.02, 1.36, 'AUTOKINO', 0.17, '#ff7a6a')
  hedge(s, 1.44, -0.9, 1.44, 0.7, 0.18, 0.08)
  hedge(s, -1.44, -0.9, -1.44, 0.98, 0.18, 0.08)
  return shine(
    shine(shine(s, 0, -0.7, 2, v ? '#a8d0ff' : '#ffb090', 1.1), bx, 1.3, 0.9, '#ffd08a', 0.9),
    -0.4,
    0.5,
    1.4,
    v ? '#a8d0ff' : '#ffb090',
    0.4
  )
})

/** Amfiteatr: kamienne schody, żaglowy dach nad orkiestrą i dyrygent, który widzi tylko plecy skrzypiec */
export const amfiteatr = variants(2, v => {
  const s = new Shape()
  const kamien = v ? '#d3bf98' : '#c9c4b8'
  lawn(s, 0, 0, 2.99, 2.99)
  // Widownia w półkolu od strony ulicy, z trzema przejściami
  const [cx, cz] = [0, -0.62]
  const rows = 6
  const sek = 14
  const ludzie = ['#c9574b', '#2f78b0', '#e0b04a', '#6fa53c', '#e98fa8', '#33506b'] as const
  for (let r = 0; r < rows; r++) {
    const [r0, r1] = [0.86 + r * 0.17, 0.86 + (r + 1) * 0.17]
    const y = 0.08 + r * 0.095
    for (let i = 0; i < sek; i++) {
      const [a, b] = [(-0.04 + (i / sek) * 1.08) * Math.PI, (-0.04 + ((i + 1) / sek) * 1.08) * Math.PI]
      const p = (t: number, q: number, h: number): Vec => [clampX(cx + Math.cos(t) * q), h, Math.min(1.46, cz + Math.sin(t) * q)]
      const c = shade(kamien, (i + r) % 2 ? 1.02 : 0.97)
      s.quad(p(a, r0, y), p(b, r0, y), p(b, r1, y), p(a, r1, y), c)
      s.quad(p(a, r0, y - 0.095), p(b, r0, y - 0.095), p(b, r0, y), p(a, r0, y), shade(kamien, 0.8))
      if (r === rows - 1) s.quad(p(b, r1, 0), p(a, r1, 0), p(a, r1, y), p(b, r1, y), shade(kamien, 0.86))
      const t = (a + b) / 2
      if (i % 5 !== 2 && (i * 7 + r * 5 + v) % 9 < 6) {
        const [x, h, z] = p(t, r0 + 0.08, y)
        if (Math.abs(x) < 1.4 && z < 1.4)
          s.box(x, h, z, 0.06, 0.09, 0.055, nth(ludzie, i + r * 2)).box(
            x,
            h + 0.09,
            z,
            0.046,
            0.046,
            0.046,
            nth(['#8a6242', '#c98a3f', '#5a3f2c', '#cfd0cc'], i * 3 + r)
          )
      }
    }
  }
  // Scena i dach jak dwa żagle
  s.box(cx, 0, cz - 0.16, 1.5, 0.14, 0.72, '#8a5a34', {top: '#b5824a'})
  s.box(cx, 0.14, cz - 0.52, 1.5, 0.74, 0.05, v ? '#8f3a44' : '#2f4f7a')
  for (let i = 0; i < 10; i++) plate(s, wall(cx, cz - 0.495, 0), -0.68 + i * 0.151, 0.14, 0.05, 0.74, v ? '#a84a54' : '#3f6394', 0.004)
  const zagiel = (m: number): void => {
    const g: Vec[][] = Array.from({length: 5}, (_, i) =>
      Array.from({length: 4}, (_, k): Vec => {
        const [u, w] = [i / 4, k / 3]
        return [cx + m * (0.06 + u * 0.92), 1.32 - u * 0.52 + w * 0.1 - Math.sin(u * Math.PI) * 0.12, cz - 0.62 + w * (0.92 - u * 0.2)]
      })
    )
    for (let i = 0; i < 4; i++)
      for (let k = 0; k < 3; k++) {
        const q = [g[i]![k]!, g[i + 1]![k]!, g[i + 1]![k + 1]!, g[i]![k + 1]!] as const
        const c = (i + k) % 2 ? '#fbf7ec' : '#ece6d6'
        if (m > 0) s.quad(q[3], q[2], q[1], q[0], c).quad(q[0], q[1], q[2], q[3], '#d9d2c0')
        else s.quad(q[0], q[1], q[2], q[3], c).quad(q[3], q[2], q[1], q[0], '#d9d2c0')
      }
  }
  zagiel(1)
  zagiel(-1)
  s.box(cx, 0.14, cz - 0.6, 0.06, 1.3, 0.06, T.stal)
  for (const m of [-1, 1])
    s.box(cx + m * 0.96, 0, cz - 0.56, 0.05, 0.84, 0.05, T.stal).box(cx + m * 0.94, 0, cz + 0.12, 0.05, 0.9, 0.05, T.stal)
  s.as({neon: 1}, q => {
    for (let i = 0; i < 7; i++) q.ico(cx - 0.72 + i * 0.24, 0.96 + (3 - Math.abs(i - 3)) * 0.09, cz + 0.2, 0.026, '#ffe6a0')
  })
  // Orkiestra: pulpity, bęben i kontrabas większy od kontrabasisty
  for (let r = 0; r < 2; r++)
    for (let i = 0; i < 5; i++) {
      const t = Math.PI * (0.15 + i * 0.175)
      const q = 0.36 + r * 0.2
      const [x, z] = [cx + Math.cos(t) * q * 1.2, cz + 0.12 - Math.sin(t) * q * 0.72]
      ktos(s, x, z, i, {h: 0.23, y: 0.14, color: '#22242b', turn: Math.atan2(cx - x, cz + 0.16 - z)})
      s.box(x * 0.86 + cx * 0.14, 0.14, z * 0.8 + (cz + 0.16) * 0.2, 0.01, 0.12, 0.01, T.stal)
      s.box(x * 0.93, 0.25, z + 0.05, 0.035, 0.075, 0.02, nth(['#b5713a', '#8f4a2a', ZLOTO], i + r), {bottom: true})
    }
  s.cylinder(cx + 0.58, 0.14, cz - 0.34, 0.1, 0.09, '#cf3a2e', {sides: 10, top: '#f7f1e2'})
  s.box(cx - 0.62, 0.14, cz - 0.34, 0.13, 0.26, 0.06, '#a8623a', {taper: 0.7}).box(cx - 0.62, 0.4, cz - 0.34, 0.022, 0.17, 0.022, T.drewnoC)
  // Dyrygent na podeście kręci się w stronę oklasków
  s.box(cx, 0.14, cz + 0.12, 0.13, 0.05, 0.13, '#cf3a2e')
  const mistrz = new Shape()
  ktos(mistrz, 0, 0, 1, {h: 0.27, y: 0, color: '#16171c', turn: Math.PI, hair: '#e6e6e0'})
  for (const m of [-1, 1])
    mistrz.tube(
      [
        [m * 0.045, 0.17, 0],
        [m * 0.12, 0.23 + (m > 0 ? 0.03 : 0), -0.04]
      ],
      0.012,
      '#16171c',
      {sides: 4}
    )
  mistrz.tube(
    [
      [0.12, 0.26, -0.04],
      [0.17, 0.32, -0.08]
    ],
    0.005,
    '#ffffff',
    {sides: 3}
  )
  spin(s, {shape: mistrz, x: cx, y: 0.19, z: cz + 0.12, axis: 'y', spins: 18})
  // Dojście, kasa i drzewa za sceną
  sign(s, wall(0, cz + 0.205, 0), 'AMFITEATR', 0, 0.085, 0.075, null, '#ffe9b8', {neon: 0.9})
  for (const [x, z, k] of [
    [-1.28, -1.24, 4],
    [1.26, -1.22, 6],
    [-0.9, -1.34, 2],
    [0.86, -1.34, 8]
  ] as const)
    tree(s, x, z, 0.92, k + v)
  jupiter(s, -1.34, -0.5, 1.2, 0.9, 0.26)
  jupiter(s, 1.34, -0.5, 1.2, -0.9, 0.26)
  return shine(shine(s, cx, cz + 0.3, 1.7, '#ffe0a0', 1.2), 0, 0.6, 1.4, '#ffd9a0', 0.4)
})
const clampX = (x: number): number => Math.max(-1.46, Math.min(1.46, x))

/** Galeria sztuki: banan na taśmie, kostka stojąca na rogu i znawca, który stoi za blisko */
export const galeriasztuki = variants(3, (v, random) => {
  const s = new Shape()
  const akcent = nth(['#cf3a5a', '#2f78b0', '#e08a2a'], v)
  paving(s, 0, 0, 1.99, 1.99, 0.33, '#c9c9c4')
  // Trzy białe pudła, przesunięte jak od niechcenia
  const pudlo = (x: number, y: number, z: number, w: number, h: number, d: number): void => {
    shell(s, x, y, z, w, h, d, '#f3f2ee')
    flatRoof(s, x, y + h, z, w, d, '#ffffff', {h: 0.05})
    if (y) s.quad([x - w / 2, y, z - d / 2], [x + w / 2, y, z - d / 2], [x + w / 2, y, z + d / 2], [x - w / 2, y, z + d / 2], '#c4c4c0')
  }
  pudlo(-0.26, 0, -0.46, 1.3, 0.62, 0.88)
  pudlo(0.24, 0.62, -0.5, 1.3, 0.52, 0.8)
  glass(s, q => plate(q, wall(-0.26, -0.02, 0), 0.24, 0.03, 0.74, 0.52, '#a8d0dc', 0.006, 1))
  for (let i = 0; i < 5; i++) slab(s, wall(-0.26, -0.02, 0), -0.13 + i * 0.185, 0.03, 0.016, 0.52, 0.02, '#33363f')
  door(s, wall(-0.26, -0.02, 0), 0.24, '#33363f', {wide: 0.18, h: 0.38, step: false})
  zaplecze(s, wallOf(-0.26, -0.46, 1.3, 0.88, 2), 1.3, 0.62, '#33363f')
  // Banan przyklejony do ściany
  const f = wall(0.24, -0.1, 0)
  const banan = Array.from({length: 8}, (_, i): Vec => {
    const t = -2.5 + (i / 7) * 1.9
    return on(f, -0.16 + Math.cos(t) * 0.3, 1.09 + Math.sin(t) * 0.2, 0.05)
  })
  for (let i = 0; i < 7; i++)
    s.as({neon: 0.2}, q =>
      q.tube([banan[i]!, banan[i + 1]!], [0.03, 0.05, 0.058, 0.06, 0.058, 0.05, 0.036][i]!, i === 0 || i === 6 ? '#8a6a2a' : '#f5cf2a', {
        sides: 6
      })
    )
  const tasma = (a: number, y: number, k: number): void => {
    const p = [
      [-0.17, -0.035],
      [0.17, -0.035],
      [0.17, 0.035],
      [-0.17, 0.035]
    ].map(([u, w]) => on(f, a + u! * Math.cos(k) - w! * Math.sin(k), y + u! * Math.sin(k) + w! * Math.cos(k), 0.115))
    s.quad(p[0]!, p[1]!, p[2]!, p[3]!, '#b9bcc0')
  }
  tasma(-0.17, 0.91, 0.72)
  sign(s, f, 'GALERIA', 0.3, 0.73, 0.1, null, akcent, {neon: 1})
  for (const k of [1, 3] as const)
    pane(s, wallOf(-0.26, -0.46, 1.3, 0.88, k), 0, 0.1, 0.4, 0.38, random, {frame: '#33363f', bars: [1, 0], lit: 1})
  pane(s, wallOf(0.24, -0.5, 1.3, 0.8, 2), 0, 0.72, 0.8, 0.28, random, {frame: '#33363f', bars: [3, 0], lit: 1})
  // Kostka na rogu powoli się obraca i kosztuje więcej niż budynek
  const kostka = new Shape()
  const r = 0.26
  const [g0, d0]: Vec[] = [
    [0, r * 1.5, 0],
    [0, -r * 0.24, 0]
  ]
  const w1 = Array.from({length: 3}, (_, i): Vec => [Math.cos((i / 3) * TAU) * r, r * 0.92, Math.sin((i / 3) * TAU) * r])
  const w2 = Array.from({length: 3}, (_, i): Vec => [Math.cos(((i + 0.5) / 3) * TAU) * r, r * 0.34, Math.sin(((i + 0.5) / 3) * TAU) * r])
  kostka.as({gloss: 0.7}, q => {
    for (let i = 0; i < 3; i++) {
      const [a, b, c] = [w1[i]!, w2[i]!, w1[(i + 1) % 3]!]
      const poprz = w2[(i + 2) % 3]!
      q.quad(g0!, c, b, a, shade(akcent, 1.1))
      q.quad(d0!, poprz, a, b, shade(akcent, 0.72 + i * 0.1))
    }
  })
  s.cylinder(0.6, 0, 0.5, 0.2, 0.06, '#33363f', {sides: 10}).cylinder(0.6, 0.06, 0.5, 0.03, 0.08, T.stal, {sides: 6})
  spin(s, {shape: kostka, x: 0.6, y: 0.19, z: 0.5, axis: 'y', spins: 15})
  // Rzeźba z drutu: podpisana „Poniedziałek”
  s.box(-0.7, 0, 0.5, 0.2, 0.12, 0.2, '#ffffff')
  s.tube(
    Array.from({length: 16}, (_, i): Vec => [-0.7 + Math.sin(i * 1.9) * 0.1, 0.13 + i * 0.026, 0.5 + Math.cos(i * 1.3) * 0.09]),
    0.013,
    '#33363f',
    {sides: 4}
  )
  // Goście: jeden fotografuje gaśnicę, bo też ładna
  for (const [i, [x, z, t]] of (
    [
      [-0.08, 0.36, 3.0],
      [0.1, 0.42, 3.3],
      [-0.44, 0.52, -1.5],
      [0.3, 0.66, 1.2],
      [0.42, 0.22, 2.9]
    ] as const
  ).entries()) {
    ktos(s, x, z, i, {h: 0.28, turn: t, color: i % 2 ? '#22242b' : nth(['#cf3a5a', '#f2f2ee', '#3f6f8a'], i + v)})
    if (i === 1) s.box(x, 0.275, z, 0.1, 0.022, 0.1, akcent)
  }
  s.box(0.52, 0.02, -0.05, 0.05, 0.14, 0.05, '#cf2f28').box(0.52, 0.16, -0.05, 0.02, 0.03, 0.02, T.czern)
  bench(s, -0.3, 0.84, 0, '#33363f')
  tree(s, -0.86, -0.02, 0.6, 5)
  hedge(s, 0.3, 0.92, 0.92, 0.92, 0.1, 0.07)
  globe(s, -0.52, 0.82, 0.48)
  return shine(shine(s, -0.02, 0.3, 1.3, '#f2f6ff', 1.1), 0.6, 0.5, 0.8, '#fff0e0', 0.5)
})

/** Filharmonia: białe szpice, które po zmroku świecą jak lampion */
export const filharmonia = variants(2, (v, random) => {
  const s = new Shape()
  paving(s, 0, 0, 2.99, 2.99, 0.33, '#b5b6ba', 0)
  const swiatlo = v ? '#dceaff' : '#fff2dc'
  // Rzędy ostrych dachów różnej wysokości; ściany żłobione jak organy
  const bryla = (x: number, z: number, w: number, d: number, h: number, up: number, k: number): void => {
    s.as({neon: 0.17}, q => {
      const n = Math.max(3, Math.round(w / 0.13))
      const m = Math.max(3, Math.round(d / 0.13))
      const [x0, x1, z0, z1] = [x - w / 2, x + w / 2, z - d / 2, z + d / 2]
      const szczyt = x0 + w * k
      const dach = (px: number): number => h + up * (px < szczyt ? (px - x0) / (szczyt - x0) : (x1 - px) / (x1 - szczyt))
      for (let i = 0; i < n; i++) {
        const [a, b] = [x0 + (i / n) * w, x0 + ((i + 1) / n) * w]
        const c = i % 2 ? '#f7f8f6' : '#e6e9ea'
        q.quad([a, 0, z1], [b, 0, z1], [b, dach(b), z1], [a, dach(a), z1], c).quad(
          [b, 0, z0],
          [a, 0, z0],
          [a, dach(a), z0],
          [b, dach(b), z0],
          c
        )
      }
      // Przełamanie na szczycie domyka trójkątem
      for (const [zz, s1] of [
        [z1, 1],
        [z0, -1]
      ] as const) {
        const i = Math.floor(((szczyt - x0) / w) * n)
        const [a, b] = [x0 + (i / n) * w, x0 + ((i + 1) / n) * w]
        const p: [Vec, Vec, Vec] = [
          [a, dach(a), zz],
          [b, dach(b), zz],
          [szczyt, h + up, zz]
        ]
        if (szczyt - a > 0.002 && b - szczyt > 0.002) {
          if (s1 > 0) q.tri(p[0], p[1], p[2], '#f7f8f6')
          else q.tri(p[1], p[0], p[2], '#f7f8f6')
        }
      }
      for (let i = 0; i < m; i++) {
        const [a, b] = [z0 + (i / m) * d, z0 + ((i + 1) / m) * d]
        const c = i % 2 ? '#f0f2f2' : '#dde1e3'
        q.quad([x1, 0, b], [x1, 0, a], [x1, h, a], [x1, h, b], c).quad([x0, 0, a], [x0, 0, b], [x0, h, b], [x0, h, a], c)
      }
      q.quad([x0, h, z1], [szczyt, h + up, z1], [szczyt, h + up, z0], [x0, h, z0], '#fbfcfb').quad(
        [szczyt, h + up, z1],
        [x1, h, z1],
        [x1, h, z0],
        [szczyt, h + up, z0],
        '#eceff0'
      )
    })
  }
  bryla(-0.86, -0.6, 0.72, 1.3, 0.86, 0.62, 0.35)
  bryla(-0.3, -0.72, 0.5, 1.1, 1.2, 0.86, 0.6)
  bryla(0.32, -0.62, 0.78, 1.36, 0.98, 0.74, 0.4)
  bryla(0.98, -0.74, 0.62, 1.02, 0.74, 0.6, 0.66)
  // Niskie wejście ze szkła
  s.box(0.02, 0.44, 0.24, 1.7, 0.06, 0.5, '#ffffff', {bottom: true})
  const f = wall(0.02, 0.44, 0)
  glass(s, q => {
    for (let i = 0; i < 10; i++)
      plate(q, f, -0.765 + i * 0.17, 0.02, 0.15, 0.42, nth(['#c9e4ee', '#d6ecf4'], i), 0.002, random() < 0.9 ? 1 : 0)
  })
  for (let i = 0; i <= 10; i++) slab(s, f, -0.85 + i * 0.17, 0, 0.018, 0.44, 0.03, '#5a626f', {bottom: false})
  roofSign(s, 0.02, 0.5, 0.4, 'FILHARMONIA', 0.15, '#7ab8ff')
  // Klucz wiolinowy przed wejściem obraca się na cokole
  const [kx, kz] = [-0.86, 0.86]
  s.cylinder(kx, 0, kz, 0.2, 0.08, '#8f9298', {sides: 12})
  const klucz = new Shape()
  const pkt: Vec[] = [
    [0.02, 0.0, 0],
    [-0.07, 0.03, 0],
    [-0.07, 0.1, 0],
    [0.02, 0.12, 0],
    [0.03, 0.3, 0],
    [0.02, 0.62, 0],
    [0.07, 0.8, 0],
    [0.13, 0.7, 0],
    [0.08, 0.56, 0],
    [-0.1, 0.42, 0],
    [-0.15, 0.3, 0],
    [-0.08, 0.2, 0],
    [0.07, 0.2, 0],
    [0.13, 0.29, 0],
    [0.07, 0.38, 0],
    [-0.02, 0.34, 0]
  ]
  klucz.as({gloss: 0.7, neon: 0.25}, q => q.tube(pkt, 0.022, ZLOTO, {sides: 5}))
  spin(s, {shape: klucz, x: kx, y: 0.08, z: kz, axis: 'y', spins: 24})
  // Kwintet spóźnionych w drodze na próbę
  for (let i = 0; i < 5; i++) {
    const [x, z] = [0.34 + i * 0.19, 0.86 + (i % 2) * 0.1]
    ktos(s, x, z, i + v, {h: 0.28, color: '#22242b', turn: -1.3})
    if (i !== 4)
      s.box(x + 0.07, 0.04, z, 0.035, 0.16 + (i % 3) * 0.05, 0.07, nth(['#7a3a2a', '#33363f', '#8f5a2f'], i), {taper: 0.7, bottom: true})
  }
  // Kontrabas jedzie wózkiem, bo ma bilet ulgowy
  s.box(1.24, 0.06, 0.72, 0.17, 0.32, 0.1, '#a8623a', {taper: 0.72, bottom: true})
    .box(1.24, 0.38, 0.72, 0.025, 0.2, 0.025, T.drewnoC)
    .barrel(1.24, 0.03, 0.76, 0.03, 0.12, T.czern, {along: 'x', sides: 7})
  for (let i = 0; i < 4; i++) ktos(s, -0.42 + i * 0.16, 0.72 + (i % 2) * 0.07, i * 2 + v + 1, {h: 0.28, turn: Math.PI})
  patch(s, 0.02, 0.78, 0.36, 0.6, '#8f2a3a', 1)
  s.as({gloss: 0.92, season: 'czysty'}, q => q.box(0.62, 0, 1.28, 1.2, 0.02, 0.2, '#7ab0c8'))
  tree(s, -1.3, 0.5, 0.7, 4)
  tree(s, -1.28, 1.28, 0.64, 6)
  tree(s, 1.3, 0.24, 0.66, 3)
  bench(s, -0.4, 1.28, 0, '#5a626f')
  globe(s, -0.32, 1.02, 0.52)
  globe(s, 0.4, 1.08, 0.52)
  return shine(shine(shine(s, 0, 0.6, 1.8, swiatlo, 1.2), -0.9, 0, 1.4, swiatlo, 0.6), 0.95, 0, 1.4, swiatlo, 0.6)
})

/** Opera miejska: kopuła, lira na szczycie i diva, której aria trwa od niedzieli */
export const operamiejska = variants(2, (v, random) => {
  const s = new Shape()
  const [mur, trim, dach] = v ? (['#e9c9a8', '#fdf4e2', '#4f8f80'] as const) : (['#efe0bc', '#fffaf0', '#7a4a52'] as const)
  paving(s, 0, 0, 2.99, 2.99, 0.33, '#c4b8a4', 0)
  const z = -0.6
  gmach(s, 0, z - 0.1, 2.4, 1.2, 2, random, {
    mur,
    trim,
    pietro: 0.56,
    co: 0.3,
    okno: [0.15, 0.36],
    przerwa: 1.5,
    naPietrach: 2,
    dach: 'kopertowy',
    kolor: dach,
    wznios: 0.3,
    pane: {frame: trim, bars: [1, 2], sill: trim, lit: 0.7}
  })
  // Wieża sceniczna i kopuła nad widownią
  shell(s, 0, 1.2, z - 0.36, 1.1, 0.62, 0.56, shade(mur, 0.97))
  gableRoof(s, 0, 1.82, z - 0.36, 1.1, 0.24, 0.56, dach, {wall: mur, eave: 0.05, verge: 0.05})
  s.cylinder(0, 1.2, z + 0.2, 0.52, 0.24, trim, {sides: 16})
  for (let i = 0; i < 8; i++) {
    const t = ((i * 2 + 1) / 16) * TAU
    s.as({neon: 0.7}, q => plate(q, wall(Math.sin(t) * 0.51, z + 0.2 + Math.cos(t) * 0.51, t, 1.2), 0, 0.05, 0.09, 0.14, '#ffe6a8', 0.004))
  }
  const top = dome(s, 0, 1.44, z + 0.2, 0.53, 0.42, dach, {sides: 16, rib: trim, lantern: 0.08, stone: trim, ball: ZLOTO, tip: 0.05})
  // Fasada z arkadami, loggią i posągami
  const [fz, fw] = [z + 0.56, 1.5]
  s.box(0, 0, fz + 0.1, fw + 0.06, 0.12, 0.3, '#a89c88')
  s.box(0, 0.12, fz + 0.05, fw, 0.5, 0.2, trim)
  const f = wall(0, fz + 0.15, 0, 0.12)
  for (let i = 0; i < 5; i++) {
    const a = -0.58 + i * 0.29
    arch(s, f, a, 0, 0.19, 0.42, i % 2 ? '#5a3228' : '#7a4a34', {frame: ZLOTO, edge: 0.016, glow: 0.55, bars: 1})
    // Okna foyer na piętrze
    arch(s, wall(0, fz, 0, 0.62), a, 0.1, 0.16, 0.42, '#ffe2a0', {frame: trim, edge: 0.024, glow: 1, bars: 1})
  }
  s.box(0, 0.62, fz + 0.08, fw + 0.06, 0.045, 0.28, trim, {bottom: true})
  s.box(0, 0.665, fz - 0.03, fw, 0.6, 0.06, mur)
  for (let i = 0; i < 6; i++) {
    const x = -0.725 + i * 0.29
    s.cylinder(x, 0.665, fz + 0.14, 0.026, 0.52, trim, {sides: 7})
  }
  for (let i = 0; i < 19; i++) s.box(-0.72 + i * 0.08, 0.665, fz + 0.2, 0.018, 0.075, 0.018, trim)
  s.box(0, 0.74, fz + 0.2, fw, 0.02, 0.03, trim, {bottom: true})
  s.box(0, 1.185, fz + 0.07, fw + 0.1, 0.12, 0.3, trim, {bottom: true})
  sign(s, wall(0, fz + 0.22, 0), 'OPERA', 0, 1.245, 0.095, null, '#8f5a2a', {neon: 0.8})
  for (const x of [-0.72, -0.36, 0.36, 0.72]) statue(s, x, 1.305, fz + 0.12, 0.26, trim)
  // Lira na szczycie kopuły
  const lira = new Shape()
  lira.as({gloss: 0.7, neon: 0.25}, q => {
    for (const m of [-1, 1])
      q.tube(
        [
          [0, 0.02, 0],
          [m * 0.1, 0.07, 0],
          [m * 0.13, 0.2, 0],
          [m * 0.08, 0.3, 0],
          [m * 0.12, 0.38, 0]
        ],
        0.02,
        ZLOTO,
        {sides: 5}
      )
    q.box(0, 0.3, 0, 0.2, 0.022, 0.022, ZLOTO, {bottom: true})
    for (let i = -2; i <= 2; i++) q.box(i * 0.026, 0.06, 0, 0.006, 0.24, 0.006, '#fff2c8')
  })
  spin(s, {shape: lira, x: 0, y: top - 0.04, z: z + 0.2, axis: 'y', spins: 20})
  // Schody, czerwony dywan i diva na balkonie
  for (let i = 0; i < 4; i++) s.box(0, 0, fz + 0.28 + (3 - i) * 0.055, 1.1, 0.03 * (i + 1), 0.09, shade('#d3c8b4', 0.94 + i * 0.02))
  patch(s, 0, 0.88, 0.3, 0.72, '#a82a3a', 1)
  ktos(s, 0, fz + 0.1, 6, {h: 0.28, y: 0.665, color: '#cf2f5a', hair: '#c98a3f'})
  s.lathe(
    0,
    0.665,
    fz + 0.1,
    [
      [0.1, 0],
      [0.05, 0.14]
    ],
    '#cf2f5a',
    8
  )
  s.as({neon: 0.4, season: 'czysty'}, q => {
    for (const [x, y] of [
      [0.12, 1.0],
      [0.2, 1.08],
      [-0.14, 1.05]
    ] as const)
      q.ico(x, y, fz + 0.24, 0.022, '#ffe08a').box(x + 0.018, y, fz + 0.24, 0.007, 0.07, 0.007, '#ffe08a')
  })
  // Goście w kapeluszach i bryczka na gapę
  for (let i = 0; i < 7; i++) {
    const [x, pz] = [(i % 2 ? 1 : -1) * (0.26 + (i >> 1) * 0.12), 0.72 + (i % 3) * 0.14]
    ktos(s, x, pz, i, {
      h: 0.28,
      turn: Math.PI + (i % 2 ? 0.4 : -0.4),
      color: i % 2 ? '#22242b' : nth(['#8f2f5a', '#2f6f7a', '#c9a03c', '#6a4a8a'], i + v)
    })
    if (i % 2) s.cylinder(x, 0.28, pz, 0.035, 0.06, '#16171c', {sides: 7}).cylinder(x, 0.28, pz, 0.06, 0.008, '#16171c', {sides: 8})
  }
  // Fontanny po bokach placu
  for (const m of [-1, 1]) {
    s.cylinder(m * 0.98, 0, 0.86, 0.28, 0.07, trim, {sides: 12, top: '#a89c88'})
    s.as({gloss: 0.9, season: 'czysty'}, q => q.cylinder(m * 0.98, 0.04, 0.86, 0.24, 0.025, '#6fc0d8', {sides: 12}))
    s.as({neon: 0.25, season: 'czysty'}, q =>
      q.lathe(
        m * 0.98,
        0.06,
        0.86,
        [
          [0.03, 0],
          [0.02, 0.2],
          [0.07, 0.26],
          [0.13, 0.1]
        ],
        '#d6f2fb',
        8
      )
    )
    tree(s, m * 1.3, 1.3, 0.7, m > 0 ? 3 : 6)
    globe(s, m * 0.6, 1.18, 0.56)
    flagpole(s, m * 1.0, 0.36, 1.1, 0, m > 0 ? [T.biel, T.czerwien] : [ZLOTO, '#8f2a3a'])
    flowers(s, m * 0.98, 1.3, 0.36, 0.12, m + 3)
  }
  return shine(shine(shine(s, 0, 0.5, 1.9, '#ffdc98', 1.3), -0.98, 0.86, 0.8, '#a8e4ff', 0.6), 0.98, 0.86, 0.8, '#a8e4ff', 0.6)
})

/** Dmuchany zamek: trzy wieże pełne powietrza, w środku dzieci wielkości piłek */
export const dmuchaniec = variants(3, v => {
  const s = new Shape()
  const [a, b, c] = nth(
    [
      ['#cf3a4a', '#f0bf2a', '#3f7fc8'],
      ['#8a4aa8', '#5fc08a', '#f08a3a'],
      ['#2f9ab0', '#f06a8a', '#f0d03a']
    ] as const,
    v
  )
  lawn(s, 0, 0, 0.99, 0.99)
  const z = -0.1
  s.as({gloss: 0.5, season: 'czysty'}, q => {
    q.bevel(0, 0, z, 0.84, 0.13, 0.7, a, {r: 0.045, edge: shade(a, 1.1)})
    for (const m of [-1, 1]) {
      for (let i = 0; i < 4; i++) q.barrel(m * 0.35, 0.17 + i * 0.075, z, 0.05, 0.5, i % 2 ? b : c, {along: 'z', sides: 7})
      for (const n of [-1, 1]) {
        const [x, pz] = [m * 0.36, z + n * 0.29]
        for (let i = 0; i < 4; i++)
          q.lathe(
            x,
            0.1 + i * 0.13,
            pz,
            [
              [0.07, 0],
              [0.09, 0.065],
              [0.07, 0.13]
            ],
            i % 2 ? b : a,
            8
          )
        q.lathe(
          x,
          0.62,
          pz,
          [
            [0.11, 0],
            [0.09, 0.08],
            [0.03, 0.2],
            [0, 0.22]
          ],
          c,
          8
        )
        q.ico(x, 0.86, pz, 0.028, b)
      }
    }
    for (let i = 0; i < 4; i++) q.barrel(0, 0.17 + i * 0.075, z - 0.29, 0.05, 0.58, i % 2 ? c : b, {along: 'x', sides: 7})
    // Łuk nad wejściem
    q.tube(
      Array.from({length: 7}, (_, i): Vec => [-0.27 + (i / 6) * 0.54, 0.5 + Math.sin((i / 6) * Math.PI) * 0.14, z + 0.29]),
      0.052,
      b,
      {sides: 7, caps: false}
    )
    // Ślizg i zdjęte buty
    q.quad([-0.13, 0.02, 0.46], [0.13, 0.02, 0.46], [0.13, 0.13, 0.25], [-0.13, 0.13, 0.25], c)
    for (const m of [-1, 1])
      q.tube(
        [
          [m * 0.14, 0.03, 0.45],
          [m * 0.14, 0.15, 0.25]
        ],
        0.028,
        a,
        {sides: 6}
      )
  })
  sign(s, wall(0, z + 0.345, 0), 'HOP!', 0, 0.62, 0.1, null, T.biel, {neon: 0.9})
  // Skaczą na zmianę, wirując razem z podłogą
  const skok = new Shape()
  for (let i = 0; i < 4; i++) {
    const t = (i / 4) * TAU
    ktos(skok, Math.cos(t) * 0.15, -Math.sin(t) * 0.13, i * 2 + v, {h: 0.17, y: [0, 0.12, 0.04, 0.17][i]!, turn: t})
  }
  spin(s, {shape: skok, x: 0, y: 0.135, z: z - 0.02, axis: 'y', spins: 95})
  for (let i = 0; i < 6; i++) s.box(-0.42 + i * 0.045, 0.012, 0.44, 0.026, 0.024, 0.05, nth(['#cf3a2e', '#2f78b0', '#f0bf2a'], i >> 1))
  // Dmuchawa i opiekun, który też by chciał
  s.box(0.42, 0, 0.36, 0.1, 0.1, 0.1, '#e5822c').barrel(0.42, 0.05, 0.27, 0.03, 0.12, '#5a626f', {along: 'z', sides: 6})
  ktos(s, 0.26, 0.42, 3 + v, {h: 0.27, turn: Math.PI + 0.3})
  bush(s, -0.44, -0.46, 0.05, 2)
  return shine(s, 0, 0.2, 1, '#ffe0c0', 0.8)
})

/** Kręgielnia: kręgiel większy od komina, a na dachu kula toczy się i nigdy nie trafia */
export const kregielnia = variants(3, (v, random) => {
  const s = new Shape()
  const [mur, a, b] = nth(
    [
      ['#2f3a5a', '#ff5a8a', '#4ae0ff'],
      ['#4a2f4f', '#ffb03a', '#8aff9a'],
      ['#2f4f4a', '#ff6a4a', '#ffe04a']
    ] as const,
    v
  )
  patch(s, 0, 0, 1.99, 1.99, '#8d8f97', 0)
  const [z, w, d, h] = [-0.38, 1.8, 1.02, 0.64]
  shell(s, 0, 0, z, w, h, d, mur)
  flatRoof(s, 0, h, z, w, d, a, {h: 0.06, floor: '#4a4f5a'})
  const f = wall(0, z + d / 2, 0)
  shopfront(s, f, -0.36, 0.02, 0.9, 0.38, '#22242b', {goods: [a, b, '#ffffff']})
  for (const m of [0.36, 0.54]) door(s, f, m, a, {wide: 0.16, h: 0.36, step: false, frame: '#22242b'})
  canopy(s, f, 0.45, 0.43, 0.5, 0.18, a)
  for (const k of [0, 1, 2, 3] as const) neon(s, q => plate(q, wallOf(0, z, w, d, k), 0, h - 0.07, (k % 2 ? d : w) - 0.04, 0.025, b, 0.01))
  sign(s, f, 'KRĘGLE', -0.36, 0.505, 0.11, null, b, {neon: 1})
  panes(s, wallOf(0, z, w, d, 1), [-0.25, 0.1], [0.18], 0.2, 0.22, random, {frame: '#22242b', lit: 1})
  panes(s, wallOf(0, z, w, d, 3), [-0.2, 0.2], [0.18], 0.2, 0.22, random, {frame: '#22242b', lit: 1})
  zaplecze(s, wallOf(0, z, w, d, 2), w, h - 0.08, a)
  // Tor na dachu i dziesięć kręgli
  s.box(-0.22, h + 0.01, z - 0.12, 1.2, 0.03, 0.44, '#d9a860', {top: '#e6bd7a'})
  for (let i = 1; i < 6; i++) s.box(-0.22, h + 0.04, z - 0.34 + i * 0.0733, 1.2, 0.003, 0.006, '#b5824a')
  const kregiel = (x: number, y: number, pz: number, k: number): void => {
    s.as({gloss: 0.6, neon: k > 1 ? 0.2 : 0}, q =>
      q.lathe(
        x,
        y,
        pz,
        [
          [0.045 * k, 0],
          [0.075 * k, 0.1 * k],
          [0.07 * k, 0.17 * k],
          [0.032 * k, 0.29 * k],
          [0.03 * k, 0.32 * k],
          [0.044 * k, 0.38 * k],
          [0.03 * k, 0.43 * k],
          [0, 0.45 * k]
        ],
        ['#fbfaf5', '#fbfaf5', '#fbfaf5', '#cf2f38', '#fbfaf5', '#fbfaf5', '#fbfaf5'],
        k > 1 ? 12 : 7
      )
    )
  }
  let n = 0
  for (let r = 0; r < 4; r++)
    for (let i = 0; i <= r; i++) if (n++ !== 6) kregiel(-0.5 - r * 0.075, h + 0.04, z - 0.12 + (i - r / 2) * 0.095, 0.42)
  const kula1 = new Shape()
  kula(kula1, 0, 0, 0, 0.12, [a, shade(a, 1.15), a], 10, 6)
  for (const [x, y] of [
    [-0.03, 0.03],
    [0.03, 0.03],
    [0, -0.025]
  ] as const)
    kula1.box(x, y, 0.108, 0.025, 0.025, 0.02, '#22242b', {bottom: true})
  spin(s, {shape: kula1, x: 0.12, y: h + 0.16, z: z - 0.1, axis: 'z', spins: 160})
  // Kręgiel-olbrzym z neonem
  kregiel(0.68, 0, 0.42, 3.4)
  neon(s, q => {
    for (const y of [0.98, 1.05])
      q.lathe(
        0.68,
        y,
        0.42,
        [
          [0.112, 0],
          [0.12, 0.012],
          [0.112, 0.024]
        ],
        b,
        12
      )
  })
  // Drużyna w koszulach i ktoś z palcem w kuli
  for (let i = 0; i < 4; i++) {
    const [x, pz] = [-0.62 + i * 0.22, 0.5 + (i % 2) * 0.12]
    ktos(s, x, pz, i + v, {h: 0.28, color: i % 2 ? a : b, turn: nth([0.8, -0.8, 2.4, 0.3], i)})
    s.as({gloss: 0.6}, q => q.ico(x + 0.07, 0.1, pz + 0.05, 0.036, nth(['#33363f', a, '#2f78b0'], i), {detail: 1}))
  }
  parked(s, -0.5, 0.86, 0.05, 32, 0.84)
  parked(s, 0.16, 0.86, 0, 22, 0.84)
  bush(s, 0.88, 0.88, 0.08, 3)
  return shine(shine(s, -0.3, 0.35, 1.3, a, 0.8), 0.6, 0.4, 1, b, 0.6)
})

/** Grająca fontanna: słupy wody w kole, każdy świeci na swój kolor, a wieczorem tańczą do walca */
export const fontanna = variants(2, v => {
  const s = new Shape()
  const kamien = v ? '#d3c4a4' : '#c9c9c4'
  paving(s, 0, 0, 1.99, 1.99, 0.25, shade(kamien, 0.94))
  s.cylinder(0, 0, 0, 0.78, 0.1, kamien, {sides: 20, top: shade(kamien, 1.08)})
  s.as({gloss: 0.95, season: 'czysty'}, q => {
    q.cylinder(0, 0.06, 0, 0.7, 0.045, '#3f9ab8', {sides: 20})
    for (let i = 0; i < 20; i += 1) {
      const p = (k: number, r: number): Vec => [Math.cos((k / 20) * TAU) * r, 0.1055, -Math.sin((k / 20) * TAU) * r]
      if (i % 2) q.quad(p(i, 0.5), p(i, 0.62), p(i + 1, 0.62), p(i + 1, 0.5), '#5fb8d0')
    }
  })
  s.lathe(
    0,
    0.08,
    0,
    [
      [0.26, 0],
      [0.24, 0.12],
      [0.09, 0.16],
      [0.08, 0.36],
      [0.3, 0.44],
      [0.3, 0.48],
      [0, 0.44]
    ],
    [kamien, shade(kamien, 0.9), kamien, shade(kamien, 0.92), kamien, '#5fb8d0'],
    14
  )
  const kolory = ['#ff7a9a', '#ffd06a', '#8affc0', '#8ac8ff', '#c89aff', '#ff9a6a'] as const
  const slup = (q: Shape, x: number, y: number, z: number, h: number, r: number, c: string): Shape =>
    q.lathe(
      x,
      y,
      z,
      [
        [r, 0],
        [r * 0.7, h * 0.6],
        [r * 1.5, h * 0.92],
        [r * 1.2, h],
        [0, h * 1.03]
      ],
      [c, c, '#f4fcff', '#f4fcff'],
      6
    )
  s.as({neon: 0.3, season: 'czysty'}, q => slup(q, 0, 0.52, 0, 0.72, 0.05, '#bfeaff'))
  for (let i = 0; i < 7; i++) {
    const t = (i / 7) * TAU
    s.as({neon: 0.3, season: 'czysty'}, q =>
      q.tube(
        [
          [Math.cos(t) * 0.05, 1.12, Math.sin(t) * 0.05],
          [Math.cos(t) * 0.16, 1.05, Math.sin(t) * 0.16],
          [Math.cos(t) * 0.25, 0.56, Math.sin(t) * 0.25]
        ],
        0.012,
        '#d6f2fc',
        {sides: 3}
      )
    )
  }
  // Dwa kręgi strumieni kręcą się w przeciwne strony
  for (const [r, n, spins, wys] of [
    [0.42, 8, 34, 0.34],
    [0.6, 12, -22, 0.2]
  ] as const) {
    const krag = new Shape().look({neon: 0.4, season: 'czysty'})
    for (let i = 0; i < n; i++) {
      const t = (i / n) * TAU
      slup(krag, Math.cos(t) * r, 0, -Math.sin(t) * r, wys * (0.7 + (i % 3) * 0.25), 0.026, nth(kolory, i + v))
    }
    spin(s, {shape: krag, x: 0, y: 0.105, z: 0, axis: 'y', spins})
  }
  // Melomani, dziecko, które sprawdza, czy mokra, i nuty na murku
  for (const [i, [x, z]] of (
    [
      [-0.86, 0.5],
      [-0.6, 0.82],
      [-0.44, 0.9],
      [0.62, 0.8],
      [0.86, 0.46],
      [0.88, -0.5],
      [-0.88, -0.46]
    ] as const
  ).entries())
    ktos(s, x, z, i + v, {h: i === 2 ? 0.17 : 0.27, turn: Math.atan2(-x, -z)})
  ktos(s, 0.2, 0.66, 5, {h: 0.17, y: 0.1, turn: 2.9})
  for (const [x, z, t] of [
    [0, 0.9, 0],
    [0.9, 0, -Math.PI / 2],
    [-0.9, 0, Math.PI / 2]
  ] as const)
    bench(s, x, z, t + Math.PI)
  for (const [x, z, k] of [
    [-0.86, -0.86, 3],
    [0.86, -0.86, 5]
  ] as const)
    tree(s, x, z, 0.66, k)
  for (const m of [-1, 1]) globe(s, m * 0.88, 0.9, 0.52)
  return shine(shine(shine(s, 0, 0, 1.7, '#9ad8ff', 1.1), -0.5, 0.4, 0.9, '#ff9ac0', 0.6), 0.5, 0.4, 0.9, '#c0a0ff', 0.6)
})

/** Palmiarnia: szklany las, w którym zawsze jest lipiec, i papuga, która zna rozkład jazdy */
export const palmiarnia = variants(2, v => {
  const s = new Shape()
  const rama = v ? '#f4f4ee' : '#3f7a5f'
  lawn(s, 0, 0, 2.99, 2.99)
  s.as({season: 'odsniezany'}, q => q.box(0, 0, 0.9, 0.4, 0.016, 1.16, T.sciezka))
  const z = -0.4
  // Podmurówka i rośliny w środku: zieleń widać przez szkło
  s.box(0, 0, z, 2.6, 0.12, 1.36, '#c4bba8', {top: '#6a5a3a'})
  for (const [i, [x, pz, h]] of (
    [
      [0, z, 1.5],
      [-0.34, z + 0.2, 0.9],
      [0.36, z - 0.16, 1.0],
      [-0.9, z + 0.1, 0.66],
      [0.92, z - 0.06, 0.62]
    ] as const
  ).entries())
    palma(s, x, pz, h * 0.86, i + 2, 0.1, 'czysty')
  s.as({season: 'czysty'}, q => {
    for (let i = 0; i < 12; i++)
      q.ico(-1.14 + i * 0.208, 0.22, z + Math.sin(i * 2) * 0.42, 0.14, nth(['#4f9a3f', '#6fb04a', '#3f8a4a'], i), {seed: i, jag: 0.2})
  })
  // Szkielet: beczkowy dach po bokach i kopuła w środku; szyby rzadkie, żeby las nie zniknął
  const zebro = (x: number, r: number, h: number): void => {
    s.tube(
      Array.from({length: 9}, (_, i): Vec => {
        const t = (i / 8) * Math.PI
        return [x, 0.12 + h * 0.45 + Math.sin(t) * h * 0.55, z + Math.cos(t) * r]
      }),
      0.016,
      rama,
      {sides: 4, caps: false}
    )
    for (const m of [-1, 1]) s.box(x, 0.12, z + m * r, 0.028, h * 0.45, 0.028, rama)
  }
  for (const m of [-1, 1]) {
    for (let i = 0; i < 4; i++) zebro(m * (0.62 + i * 0.22), 0.6, 0.86)
    for (let k = 0; k < 5; k++) {
      const t = (k / 4) * Math.PI
      s.box(m * 0.95, 0.12 + 0.387 + Math.sin(t) * 0.473, z + Math.cos(t) * 0.6, 0.68, 0.016, 0.016, rama, {bottom: true})
    }
    s.as({gloss: 0.95, season: 'czysty'}, q => {
      for (let i = 0; i < 3; i++)
        for (let k = 0; k < 8; k++) {
          if ((i + k) % 2) continue
          const p = (n: number, x: number): Vec => {
            const t = (n / 8) * Math.PI
            return [x, 0.12 + 0.387 + Math.sin(t) * 0.473, z + Math.cos(t) * 0.6]
          }
          const [x0, x1] = [m * 0.95 - 0.33 + i * 0.22, m * 0.95 - 0.11 + i * 0.22]
          q.quad(p(k, x0), p(k, x1), p(k + 1, x1), p(k + 1, x0), '#c6e8ec', 0.35)
        }
    })
  }
  const R = 0.66
  const H = 1.5
  for (let i = 0; i < 12; i++) {
    const t = (i / 12) * TAU
    const at = (k: number, a: number): Vec => {
      const u = (k / 6) * (Math.PI / 2)
      return [Math.sin(a) * Math.cos(u) * R, 0.72 + Math.sin(u) * (H - 0.6), z + Math.cos(a) * Math.cos(u) * R]
    }
    s.tube(
      Array.from({length: 6}, (_, k) => at(k, t)),
      0.015,
      rama,
      {sides: 4, caps: false}
    )
    s.box(Math.sin(t) * R, 0.12, z + Math.cos(t) * R, 0.026, 0.62, 0.026, rama)
    for (const k of [0, 2, 4]) s.tube([at(k, t), at(k, t + TAU / 12)], 0.012, rama, {sides: 3, caps: false})
    if (i % 2)
      s.as({gloss: 0.95, season: 'czysty'}, q => {
        for (const k of [0, 2]) q.quad(at(k, t), at(k, t + TAU / 12), at(k + 1, t + TAU / 12), at(k + 1, t), '#c6e8ec', 0.35)
      })
  }
  s.cylinder(0, 0.72 + H - 0.66, z, 0.16, 0.14, rama, {sides: 10})
  spire(s, 0, 0.86 + H - 0.66, z, 0.2, 0.2, rama, 10)
  // Wejście
  const pz = z + 0.76
  s.box(0, 0, pz, 0.44, 0.5, 0.2, rama)
  gableRoof(s, 0, 0.5, pz, 0.44, 0.16, 0.2, rama, {along: 'z', wall: rama, eave: 0.03, verge: 0.03})
  const f = wall(0, pz + 0.1, 0)
  for (const a of [-0.09, 0.09]) door(s, f, a, v ? '#3f7a5f' : '#e9e6da', {wide: 0.16, h: 0.36, step: false})
  sign(s, f, 'PALMIARNIA', 0, 0.44, 0.06, null, v ? '#2f6a4f' : '#fff2c8', {neon: 1})
  // Papuga na obręczy
  s.box(0.46, 0, 0.52, 0.022, 0.66, 0.022, T.drewnoC).box(0.52, 0.64, 0.52, 0.16, 0.018, 0.018, T.drewnoC, {bottom: true})
  const papuga = new Shape()
  papuga
    .ico(0, -0.14, 0, 0.05, '#cf3a2e', {squash: 1.4})
    .ico(0, -0.05, 0.02, 0.034, '#cf3a2e')
    .box(0, -0.065, 0.06, 0.02, 0.026, 0.026, '#f0bf2a', {bottom: true})
  papuga.box(0, -0.29, -0.03, 0.024, 0.12, 0.016, '#2f78b0', {bottom: true})
  for (const m of [-1, 1]) papuga.box(m * 0.045, -0.2, -0.01, 0.018, 0.11, 0.06, m > 0 ? '#3fa05a' : '#f0bf2a', {bottom: true})
  papuga.tube(
    Array.from({length: 9}, (_, i): Vec => [Math.sin((i / 8) * TAU) * 0.1, -0.11 + Math.cos((i / 8) * TAU) * 0.1, 0]),
    0.007,
    ZLOTO,
    {sides: 4, caps: false}
  )
  spin(s, {shape: papuga, x: 0.58, y: 0.62, z: 0.52, axis: 'y', spins: 30})
  // Kaktusy, staw z liliami i zwiedzający w hawajskich koszulach
  for (const [i, [x, d]] of (
    [
      [-0.5, 0.56],
      [-0.72, 0.62],
      [-0.6, 0.78]
    ] as const
  ).entries()) {
    s.cylinder(x, 0, d, 0.06, 0.07, '#c67c5b', {sides: 7, r2: 0.07, top: T.ziemia})
    s.as({season: 'igly'}, q => {
      if (i === 1) q.ico(x, 0.13, d, 0.075, '#5f9a5a')
      else
        q.cylinder(x, 0.06, d, 0.034, 0.2 + i * 0.03, '#4f8a4a', {sides: 6})
          .box(x + 0.05, 0.14, d, 0.06, 0.03, 0.03, '#4f8a4a')
          .box(x + 0.075, 0.14, d, 0.03, 0.08, 0.03, '#4f8a4a')
    })
    s.as({season: 'kwiat'}, q => q.ico(x, i === 1 ? 0.21 : 0.28 + i * 0.03, d, 0.02, '#f06a9a'))
  }
  const [sx, sz] = [0.98, 0.94]
  s.cylinder(sx, 0, sz, 0.42, 0.03, '#a8a294', {sides: 13})
  s.as({gloss: 0.9, season: 'czysty'}, q => q.cylinder(sx, 0.01, sz, 0.37, 0.026, '#3f94a4', {sides: 13}))
  s.as({season: 'igly'}, q => {
    for (let i = 0; i < 5; i++)
      q.cylinder(sx + Math.cos(i * 2.1) * 0.22, 0.036, sz + Math.sin(i * 2.1) * 0.2, 0.07, 0.006, i % 2 ? '#5fa04a' : '#4f8f4a', {sides: 8})
  })
  s.as({season: 'kwiat'}, q => q.ico(sx + 0.22, 0.06, sz, 0.034, '#f7c6da').ico(sx - 0.11, 0.06, sz + 0.17, 0.03, '#ffffff'))
  // Żaba na liściu siedzi od otwarcia
  s.ico(sx - 0.19, 0.06, sz - 0.12, 0.034, '#7fc04a', {squash: 0.7})
  for (let i = 0; i < 6; i++)
    ktos(s, -0.16 + (i % 3) * 0.16, 0.66 + Math.floor(i / 3) * 0.26, i + v, {
      h: i === 4 ? 0.18 : 0.28,
      turn: Math.PI + (i % 3) * 0.3,
      color: nth(['#f06a5a', '#3fb0a0', '#f0c03a', '#8a6ad0'], i)
    })
  parasol(s, -1.06, 1.08, 0.24, '#3f9a6a', T.biel, 0.42)
  table(s, -1.06, 1.08, T.biel)
  ktos(s, -0.88, 1.12, 5, {h: 0.23, y: 0.03, turn: -Math.PI / 2})
  flowers(s, -0.42, 1.28, 0.4, 0.16, 2)
  flowers(s, 0.42, 1.28, 0.3, 0.16, 5)
  bench(s, 0.42, 0.98, 0)
  globe(s, -0.28, 1.12, 0.52)
  globe(s, 0.28, 0.56, 0.52)
  fence(s, -1.46, 1.46, -0.3, 1.46, 'prety', '#3a4a40', 0.16)
  fence(s, 0.3, 1.46, 1.46, 1.46, 'prety', '#3a4a40', 0.16)
  return shine(shine(shine(s, 0, z, 1.8, '#d0ffb8', 0.9), 0, 0.5, 1, '#ffe9c0', 0.6), -1, z, 1.2, '#d0ffb8', 0.5)
})
