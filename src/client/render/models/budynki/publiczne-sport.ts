import {Shape, shade, type Vec} from '../../kit.ts'
import {
  awning,
  bench,
  bin,
  bush,
  door,
  fence,
  fenced,
  flagpole,
  flatRoof,
  glass,
  globe,
  hedge,
  lawn,
  neon,
  nth,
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
import {opona} from './czesci.ts'
import {gmach, jupiter, kolejka, ktos, kula, OBROT, okrag, pasy, placka, TAU, trybuna, zaplecze, ZLOTO} from './publiczne-czesci.ts'

// Boiska, tory i stadiony. Zawsze coś się rusza, a obok siedzi ktoś, kto zrobiłby to lepiej. Front na +Z.

/** Zawodnik w ruchu: ręce i nogi w rozkroku, patrzy w +X */
function biegacz(color: string, i: number, h = 0.27): Shape {
  const s = new Shape()
  const k = h / 0.27
  ktos(s, 0, 0, i, {h, y: 0, color, turn: Math.PI / 2})
  s.tube(
    [
      [0.02 * k, 0.15 * k, 0.05 * k],
      [0.09 * k, 0.17 * k, 0.07 * k]
    ],
    0.014 * k,
    color,
    {sides: 4}
  )
  s.tube(
    [
      [-0.02 * k, 0.15 * k, -0.05 * k],
      [-0.08 * k, 0.11 * k, -0.07 * k]
    ],
    0.014 * k,
    color,
    {sides: 4}
  )
  return s
}

/** Linie boiska w prostokącie o bokach (w, d) */
function linie(s: Shape, x: number, z: number, w: number, d: number, t = 0.014, color: string = T.biel, lift = 2): Shape {
  for (const m of [-1, 1]) patch(patch(s, x, z + (m * (d - t)) / 2, w, t, color, lift), x + (m * (w - t)) / 2, z, t, d, color, lift)
  return s
}

/** Bramka z siatką; stoi na linii x i patrzy w stronę `m` */
function bramka(s: Shape, x: number, z: number, m: number, wide: number, h: number, color: string = T.biel): Shape {
  for (const k of [-1, 1]) s.box(x, 0, z + (k * wide) / 2, 0.022, h, 0.022, color)
  s.box(x, h - 0.011, z, 0.022, 0.022, wide + 0.022, color, {bottom: true})
  for (let i = 0; i <= 4; i++) {
    const zz = z + (i / 4 - 0.5) * wide
    s.tube(
      [
        [x, h, zz],
        [x - m * h * 0.35, h * 0.5, zz],
        [x - m * h * 0.45, 0, zz]
      ],
      0.005,
      '#dfe3e6',
      {sides: 3}
    )
  }
  for (const [y, b] of [
    [h * 0.5, h * 0.35],
    [h * 0.12, h * 0.44]
  ] as const)
    s.box(x - m * b, y, z, 0.006, 0.006, wide, '#dfe3e6', {bottom: true})
  return s
}

/** Tablica wyników: dwie strony, świeci na bursztynowo */
function tablica(s: Shape, x: number, z: number, y: number, text: string, h = 0.2, turn = 0): Shape {
  const q = new Shape()
  const w = 0.16 + text.length * h * 0.62
  for (const m of [-1, 1]) q.box((m * w) / 2.6, 0, 0, 0.035, y, 0.035, T.stal)
  q.box(0, y, 0, w, h * 1.7, 0.07, '#1f2229', {bottom: true})
  for (const back of [0, Math.PI]) sign(q, wall(0, back ? -0.035 : 0.035, back), text, 0, y + h * 0.85, h, null, '#ffb84a', {neon: 1})
  return s.add(q, x, 0, z, turn)
}

/** Siłownia pod chmurką: sprzęty w dwóch kolorach, emeryt robi więcej niż wnuk */
export const silowniaplener = variants(3, v => {
  const s = new Shape()
  const [a, b] = nth(
    [
      ['#2f8a4a', '#f0bf2a'],
      ['#2f78b0', '#e5822c'],
      ['#cf3a5a', '#4a4f5a']
    ] as const,
    v
  )
  lawn(s, 0, 0, 0.99, 0.99)
  placka(s, 0, 0.02, 0.44, '#b8705a', {n: 12, rz: 0.4})
  // Orbitrek: nogi chodzą, a świat stoi
  const slup = (x: number, z: number, h: number): Shape => s.cylinder(x, 0, z, 0.028, h, a, {sides: 7}).ico(x, h + 0.01, z, 0.034, b)
  slup(-0.26, -0.12, 0.46)
  s.box(-0.26, 0.1, -0.02, 0.2, 0.025, 0.05, b, {bottom: true})
  ktos(s, -0.26, 0.0, 1 + v, {h: 0.27, y: 0.12, turn: Math.PI, hair: '#e2e2dc'})
  for (const m of [-1, 1])
    s.tube(
      [
        [-0.26 + m * 0.07, 0.42, -0.1],
        [-0.26 + m * 0.07, 0.24, -0.02]
      ],
      0.012,
      b,
      {sides: 4}
    )
  // Twister: talerz z ćwiczącym kręci się naprawdę
  slup(0.24, -0.16, 0.5)
  s.tube(
    [
      [0.12, 0.34, -0.12],
      [0.24, 0.38, -0.16],
      [0.36, 0.34, -0.12]
    ],
    0.014,
    b,
    {sides: 4}
  )
  const talerz = new Shape()
  talerz.cylinder(0, 0, 0, 0.09, 0.02, b, {sides: 10})
  ktos(talerz, 0, 0, 4 + v, {h: 0.27, y: 0.02})
  s.cylinder(0.24, 0, -0.02, 0.03, 0.05, a, {sides: 6})
  spin(s, {shape: talerz, x: 0.24, y: 0.05, z: -0.02, axis: 'y', spins: 170})
  // Drążki: jeden wisi, drugi liczy na głos i oszukuje
  for (const x of [-0.12, 0.2]) s.cylinder(x, 0, 0.26, 0.02, 0.46, a, {sides: 6})
  s.box(0.04, 0.45, 0.26, 0.36, 0.022, 0.022, b, {bottom: true})
  ktos(s, 0.02, 0.26, 2 + v, {h: 0.27, y: 0.12})
  for (const m of [-1, 1]) s.box(0.02 + m * 0.05, 0.3, 0.26, 0.022, 0.16, 0.022, nth(['#c9574b', '#2f78b0', '#e0b04a'], v))
  ktos(s, 0.34, 0.3, 5 + v, {h: 0.27, turn: -1.4})
  // Rowerek dla rozmowy
  slup(-0.32, 0.28, 0.3)
  s.box(-0.24, 0.13, 0.28, 0.08, 0.02, 0.08, b, {bottom: true}).box(-0.24, 0, 0.28, 0.02, 0.14, 0.02, a)
  ktos(s, -0.235, 0.28, 0 + v, {h: 0.23, y: 0.12, turn: -Math.PI / 2, hair: '#cfd0cc'})
  sign(s, wall(0, 0.462, 0), 'RAZ DWA', 0, 0.075, 0.055, a, T.biel, {deep: 0.02, neon: 0.4})
  s.box(0, 0, 0.45, 0.02, 0.06, 0.02, T.stal)
  tree(s, -0.4, -0.4, 0.62, v + 3)
  bush(s, 0.42, -0.4, 0.07, v)
  globe(s, 0.42, 0.42, 0.46)
  return shine(s, 0, 0.1, 1, '#ffe9c0', 0.6)
})

/** Boisko wiejskie: owca kosi, wujek sędziuje, a bramkarz właśnie odbiera telefon */
export const boiskowiejskie = variants(3, v => {
  const s = new Shape()
  const [a, b] = nth(
    [
      ['#cf3a2e', '#2f6fb0'],
      ['#f0bf2a', '#3a3f4a'],
      ['#e5822c', '#3f8f5a']
    ] as const,
    v
  )
  lawn(s, 0, 0, 1.99, 1.99)
  s.as({season: 'trawa'}, q => {
    for (let i = 0; i < 6; i++) q.box(-0.72 + i * 0.27, 0, 0.12, 0.135, 0.012, 1.26, '#7fb04a')
  })
  // Linie z wapna: prowadził je ktoś po imieninach
  for (let i = 0; i < 12; i++) {
    const x = -0.8 + i * 0.145
    patch(s, x, -0.5 + Math.sin(i * 1.7) * 0.012, 0.15, 0.016, T.biel, 2)
    patch(s, x, 0.74 + Math.sin(i * 2.3) * 0.014, 0.15, 0.016, T.biel, 2)
  }
  for (const x of [-0.87, 0, 0.87]) patch(s, x, 0.12, 0.016, 1.24, T.biel, 2)
  okrag(s, 0, 0.12, 0.2, 0.016, T.biel, {n: 14, y: 0.019})
  for (const m of [-1, 1]) {
    bramka(s, m * 0.88, 0.12, -m, 0.44, 0.3)
    placka(s, m * 0.78, 0.12, 0.1, '#a8845a', {n: 8, y: 0.0175, season: 'zwykly'})
  }
  // Mecz krąży wokół piłki, bo taka jest taktyka
  const mecz = new Shape()
  for (let i = 0; i < 6; i++) {
    const t = (i / 6) * TAU + (i % 2) * 0.3
    const r = 0.24 + (i % 3) * 0.07
    mecz.add(biegacz(i % 2 ? a : b, i + v), Math.cos(t) * r, 0, -Math.sin(t) * r, t + Math.PI / 2)
  }
  spin(s, {shape: mecz, x: 0.06, y: 0.014, z: 0.12, axis: 'y', spins: 48})
  s.ico(0.06, 0.05, 0.12, 0.036, T.biel, {detail: 1})
  ktos(s, -0.78, 0.1, 2, {h: 0.28, color: '#8a4a9a', turn: Math.PI / 2})
  s.box(-0.735, 0.22, 0.13, 0.014, 0.05, 0.02, T.czern)
  ktos(s, 0.78, 0.14, 4, {h: 0.28, color: '#3f9a8a', turn: -Math.PI / 2})
  // Owca kosi od wtorku
  const owca = (x: number, z: number, t: number): void => {
    const q = new Shape()
    q.ico(0, 0.115, 0, 0.09, ['#f4f1e8', '#e9e5d9'], {squash: 0.8, jag: 0.1, seed: 3}).box(0.1, 0.07, 0, 0.06, 0.07, 0.05, '#4a4038', {
      bottom: true
    })
    for (const i of [-0.045, 0.045]) for (const k of [-0.035, 0.035]) q.box(i, 0, k, 0.018, 0.06, 0.018, '#4a4038')
    s.add(q, x, 0.012, z, t)
  }
  owca(-0.46, 0.6, 0.6)
  owca(0.52, -0.3, 2.4)
  // Trybuna z palet, szopa klubowa i tablica z kredą
  for (let i = 0; i < 3; i++) s.box(-0.2, 0, -0.68 - i * 0.1, 1.1, 0.07 + i * 0.075, 0.1, T.drewnoC, {top: T.drewnoJ})
  for (let i = 0; i < 8; i++) ktos(s, -0.68 + i * 0.135, -0.7 - (i % 3) * 0.1, i + v, {h: 0.23, y: 0.05 + (i % 3) * 0.075})
  shell(s, 0.7, 0, -0.76, 0.42, 0.36, 0.32, '#d9c9a0')
  s.quad([0.45, 0.36, -0.56], [0.95, 0.36, -0.56], [0.95, 0.46, -0.96], [0.45, 0.46, -0.96], '#8a929c').quad(
    [0.45, 0.45, -0.96],
    [0.95, 0.45, -0.96],
    [0.95, 0.35, -0.56],
    [0.45, 0.35, -0.56],
    '#5a626f'
  )
  door(s, wall(0.7, -0.6, 0), 0.09, a, {wide: 0.13, h: 0.28, step: false})
  sign(s, wall(0.7, -0.6, 0), 'LZS', -0.1, 0.22, 0.09, T.biel, a, {neon: 0.5})
  for (const x of [0.28, 0.44]) s.box(x, 0, -0.62, 0.02, 0.42, 0.02, T.drewnoC)
  s.box(0.36, 0.24, -0.62, 0.24, 0.17, 0.02, '#2f4a3f', {bottom: true})
  sign(s, wall(0.36, -0.609, 0), nth(['7:7', '0:9', '3:2'], v), 0, 0.325, 0.085, null, T.biel, {neon: 0.15})
  // Wujek z gwizdkiem
  ktos(s, 0.36, 0.5, 6, {h: 0.29, color: '#22242b', turn: -2.4})
  s.box(0.395, 0.2, 0.52, 0.02, 0.02, 0.035, ZLOTO)
  s.box(0.9, 0, 0.9, 0.03, 0.72, 0.03, T.drewnoC).box(0.86, 0.66, 0.9, 0.1, 0.05, 0.07, T.stal, {bottom: true})
  neon(s, q => q.box(0.85, 0.645, 0.9, 0.07, 0.014, 0.05, '#fff2c8'))
  tree(s, -0.88, -0.86, 0.8, 4)
  fence(s, -0.96, 0.95, 0.72, 0.95, 'deski', '#b5905a', 0.12)
  return shine(shine(s, 0, 0.12, 1.5, '#fff2d0', 0.8), 0.8, 0.7, 0.7, '#fff2d0', 0.6)
})

/** Minigolf: wiatrak pilnuje dołka, wieloryb połyka piłki, a flamingi liczą uderzenia */
export const minigolf = variants(2, v => {
  const s = new Shape()
  const a = v ? '#3f7fc8' : '#cf3a4a'
  lawn(s, 0, 0, 1.99, 1.99)
  s.as({season: 'odsniezany'}, q => q.box(0, 0, 0.02, 0.2, 0.012, 1.9, '#d9c9a4').box(0, 0, 0.06, 1.9, 0.0115, 0.18, '#d9c9a4'))
  const tor = (x: number, z: number, w: number, d: number): void => {
    s.box(x, 0, z, w, 0.028, d, '#c98a4a', {top: '#c98a4a'})
    s.as({season: 'odsniezany'}, q => q.box(x, 0.02, z, w - 0.05, 0.014, d - 0.05, '#3f9a55'))
    for (const m of [-1, 1]) {
      s.box(x + (m * (w - 0.025)) / 2, 0.028, z, 0.025, 0.03, d, T.drewnoJ)
      s.box(x, 0.028, z + (m * (d - 0.025)) / 2, w, 0.03, 0.025, T.drewnoJ)
    }
  }
  const dolek = (x: number, z: number, c: string): void => {
    placka(s, x, z, 0.035, '#1f2a20', {n: 8, y: 0.0355})
    s.box(x, 0.034, z, 0.01, 0.34, 0.01, T.biel)
    s.as({sway: 0.6, season: 'czysty'}, q =>
      q.tri([x, 0.37, z], [x, 0.28, z], [x + 0.13, 0.325, z], c).tri([x + 0.13, 0.325, z], [x, 0.28, z], [x, 0.37, z], c)
    )
  }
  // Tor pierwszy: wiatrak
  tor(-0.52, -0.46, 0.4, 0.9)
  dolek(-0.52, -0.8, a)
  const [wx, wz] = [-0.52, -0.42]
  for (const m of [-1, 1]) s.box(wx + m * 0.11, 0.03, wz, 0.08, 0.14, 0.24, '#f4efe2')
  s.box(wx, 0.17, wz, 0.32, 0.32, 0.26, '#f4efe2', {taper: 0.72, bottom: true})
  spire(s, wx, 0.49, wz, 0.19, 0.18, a, 4)
  plate(s, wall(wx, wz + 0.115, 0), 0, 0.26, 0.09, 0.1, T.szyba, 0.012, 1)
  const smigla = new Shape()
  smigla.barrel(0, 0, 0, 0.03, 0.06, T.drewnoC, {along: 'z', sides: 7})
  for (let i = 0; i < 4; i++) {
    const q = new Shape()
    q.box(0, 0.02, 0, 0.018, 0.33, 0.014, T.drewnoC).box(0.04, 0.1, 0, 0.075, 0.24, 0.008, i % 2 ? T.biel : a, {bottom: true})
    smigla.place(q, OBROT.clone().makeRotationZ((i * Math.PI) / 2))
  }
  spin(s, {shape: smigla, x: wx, y: 0.46, z: wz + 0.17, axis: 'z', spins: 150})
  // Tor drugi: wieloryb z ogonem i fontanną
  tor(0.5, -0.46, 0.5, 0.8)
  dolek(0.62, -0.16, '#f0bf2a')
  const [vx, vz] = [0.46, -0.56]
  s.as({gloss: 0.4}, q =>
    q.ico(vx, 0.14, vz, 0.2, ['#3f7fae', '#4a8cbc', '#5f9cc8'], {detail: 1, squash: 0.85}).tube(
      [
        [vx, 0.16, vz - 0.12],
        [vx, 0.22, vz - 0.26],
        [vx, 0.36, vz - 0.3]
      ],
      0.07,
      '#3f7fae',
      {sides: 6, r2: 0.03}
    )
  )
  for (const m of [-1, 1])
    s.box(vx + m * 0.075, 0.35, vz - 0.3, 0.13, 0.03, 0.08, '#4a8cbc', {bottom: true, taper: 0.8}).box(
      vx + m * 0.13,
      0.19,
      vz + 0.12,
      0.025,
      0.035,
      0.03,
      T.czern
    )
  s.box(vx, 0.035, vz + 0.17, 0.17, 0.09, 0.04, '#2a1f2a', {bottom: true}).box(vx, 0.12, vz + 0.175, 0.2, 0.025, 0.04, '#f4efe2', {
    bottom: true
  })
  s.as({neon: 0.2, season: 'czysty'}, q => {
    for (let i = 0; i < 5; i++)
      q.tube(
        [
          [vx, 0.3, vz],
          [vx + Math.cos(i * 1.26) * 0.06, 0.46, vz + Math.sin(i * 1.26) * 0.06],
          [vx + Math.cos(i * 1.26) * 0.12, 0.38, vz + Math.sin(i * 1.26) * 0.12]
        ],
        0.01,
        '#c6ecfa',
        {sides: 3}
      )
  })
  // Tor trzeci: pętla; czwarty: zamek z mostem
  tor(-0.52, 0.58, 0.78, 0.34)
  dolek(-0.24, 0.58, '#8a4a9a')
  s.tube(
    Array.from({length: 13}, (_, i): Vec => [
      -0.56 + Math.sin((i / 12) * TAU) * 0.15,
      0.2 - Math.cos((i / 12) * TAU) * 0.16,
      0.54 + (i / 12) * 0.08
    ]),
    0.024,
    '#f0bf2a',
    {sides: 5, caps: false}
  )
  tor(0.52, 0.56, 0.7, 0.4)
  dolek(0.78, 0.56, '#2f8a5c')
  for (const [x, z] of [
    [0.4, 0.42],
    [0.4, 0.7]
  ] as const) {
    s.cylinder(x, 0.03, z, 0.06, 0.26, '#c4b8a4', {sides: 8})
    spire(s, x, 0.29, z, 0.08, 0.14, a, 8)
  }
  s.box(0.4, 0.14, 0.56, 0.06, 0.1, 0.2, '#c4b8a4', {bottom: true})
  // Flamingi
  for (const [x, z, t] of [
    [0.12, -0.82, 0.4],
    [0.0, -0.72, -0.5],
    [0.92, -0.04, 1]
  ] as const) {
    const q = new Shape()
    q.box(0, 0, 0, 0.012, 0.17, 0.012, '#e08a9a')
      .ico(0, 0.2, 0, 0.055, '#f59ab0', {squash: 0.75})
      .tube(
        [
          [0.03, 0.21, 0],
          [0.07, 0.3, 0],
          [0.04, 0.35, 0],
          [0.075, 0.355, 0]
        ],
        0.014,
        '#f59ab0',
        {sides: 4}
      )
      .box(0.095, 0.34, 0, 0.026, 0.016, 0.014, T.czern)
    s.add(q, x, 0.01, z, t)
  }
  // Gracze: jeden celuje, drugi już tłumaczy
  ktos(s, -0.36, -0.14, 1 + v, {h: 0.27, turn: 2.8})
  s.tube(
    [
      [-0.33, 0.13, -0.18],
      [-0.42, 0.03, -0.26]
    ],
    0.008,
    T.stal,
    {sides: 3}
  )
  s.ico(-0.46, 0.05, -0.27, 0.018, T.biel)
  ktos(s, -0.84, 0.32, 3 + v, {h: 0.27, turn: 0.6})
  ktos(s, 0.18, 0.38, 5 + v, {h: 0.17, turn: 1.2})
  ktos(s, 0.9, 0.3, 0 + v, {h: 0.27, turn: -2})
  // Budka z kijami
  shell(s, 0.14, 0, 0.86, 0.26, 0.32, 0.2, '#f4efe2')
  awning(s, wall(0.14, 0.96, 0), 0, 0.28, 0.26, a, T.biel, 0.1, 5)
  s.box(0.14, 0.32, 0.86, 0.32, 0.025, 0.26, a, {bottom: true})
  sign(s, wall(0.14, 0.96, 0), 'GOLF', 0, 0.1, 0.075, null, a, {neon: 0.5})
  fenced(s, 0, 0, 1.94, 1.94, 'sztachety', T.biel, [-0.3, 0.32], 0.11)
  for (const [x, z] of [
    [-0.1, 0.32],
    [0.14, -0.3]
  ] as const)
    globe(s, x, z, 0.46)
  return shine(shine(s, -0.5, -0.3, 1.1, '#ffe9c0', 0.8), 0.5, 0.2, 1.2, '#ffe9c0', 0.8)
})

/** Strzelnica: tarcze, kaczki na taśmie i nagroda, której nikt jeszcze nie wygrał */
export const strzelnica = variants(2, v => {
  const s = new Shape()
  const a = v ? '#3f6f4a' : '#cf5a2e'
  lawn(s, 0, 0, 1.99, 1.99)
  // Kulochwyt z ziemi i trawy
  const wal = (x: number, z: number, w: number, d: number, h: number): void => {
    s.as({season: 'trawa'}, q =>
      q.box(x, 0, z, w, h, d, '#7a9a4a', {taper: w > d ? 0.94 : 0.35, taperZ: w > d ? 0.3 : 0.94, top: '#8fb055'})
    )
  }
  wal(0, -0.82, 1.9, 0.34, 0.5)
  wal(-0.86, -0.12, 0.24, 1.06, 0.36)
  wal(0.86, -0.12, 0.24, 1.06, 0.36)
  patch(s, 0, -0.1, 1.44, 1.1, '#d3c092', 1, 'zwykly')
  // Tarcze: im dalej od środka, tym więcej dziur
  for (const [i, x] of [-0.52, -0.18].entries()) {
    for (const m of [-0.07, 0.07])
      s.tube(
        [
          [x + m, 0, -0.5],
          [x, 0.44, -0.54]
        ],
        0.012,
        T.drewnoC,
        {sides: 4}
      )
    const q = new Shape()
    for (const [k, [r, c]] of (
      [
        [0.17, '#f4efe0'],
        [0.135, '#2f2f36'],
        [0.1, '#3f86c0'],
        [0.065, '#cf3a2e'],
        [0.03, '#f0cf3a']
      ] as const
    ).entries())
      q.cylinder(0, 0, 0, r, 0.02 + k * 0.003, c, {sides: 14})
    s.place(q, OBROT.clone().setPosition(x, 0.3, -0.52))
    for (let k = 0; k < 7; k++)
      plate(s, wall(x, -0.495, 0), Math.cos(k * 2 + i) * 0.14, 0.29 + Math.sin(k * 2 + i) * 0.14, 0.014, 0.014, '#22242b', 0.006)
  }
  // Kaczki jeżdżą w kółko za płotkiem
  const kolo = new Shape()
  for (let i = 0; i < 7; i++) {
    const t = (i / 7) * TAU
    const q = new Shape()
    q.ico(0, 0.05, 0, 0.055, '#f0bf2a', {squash: 0.75})
      .ico(0.045, 0.1, 0, 0.032, '#f0bf2a')
      .box(0.085, 0.09, 0, 0.026, 0.012, 0.022, '#e5822c')
    kolo.add(q, Math.cos(t) * 0.27, 0, -Math.sin(t) * 0.27, t + Math.PI / 2)
  }
  kolo.cylinder(0, -0.03, 0, 0.3, 0.025, '#5fa0c0', {sides: 14})
  spin(s, {shape: kolo, x: 0.4, y: 0.16, z: -0.36, axis: 'y', spins: 52})
  s.cylinder(0.4, 0, -0.36, 0.05, 0.14, T.stal, {sides: 7})
  s.box(0.4, 0, -0.03, 0.7, 0.15, 0.03, a)
  for (let i = 0; i < 6; i++) s.box(0.1 + i * 0.12, 0.15, -0.03, 0.09, 0.05, 0.03, i % 2 ? T.biel : a, {taper: 0.4})
  // Wiata ze stanowiskami
  for (const x of [-0.72, -0.24, 0.24, 0.72]) for (const z of [0.42, 0.78]) s.box(x, 0, z, 0.04, z > 0.5 ? 0.6 : 0.68, 0.04, T.drewno)
  s.quad([-0.82, 0.58, 0.88], [0.82, 0.58, 0.88], [0.82, 0.72, 0.32], [-0.82, 0.72, 0.32], a).quad(
    [-0.82, 0.55, 0.88],
    [-0.82, 0.69, 0.32],
    [0.82, 0.69, 0.32],
    [0.82, 0.55, 0.88],
    shade(a, 0.55)
  )
  s.quad([-0.82, 0.55, 0.88], [0.82, 0.55, 0.88], [0.82, 0.58, 0.88], [-0.82, 0.58, 0.88], T.biel)
  s.box(0, 0, 0.42, 1.5, 0.2, 0.1, T.drewnoC, {top: T.drewnoJ})
  sign(s, wall(0, 0.885, 0), 'STRZELNICA', 0, 0.5, 0.11, T.biel, a, {neon: 0.8, deep: 0.02, wide: 1.1})
  for (const [i, x] of [-0.48, 0, 0.48].entries()) {
    ktos(s, x, 0.55, i * 2 + v, {h: 0.28, turn: Math.PI})
    // Wiatrówka na korek
    s.box(x + 0.04, 0.2, 0.46, 0.018, 0.022, 0.2, '#4a3a2c', {bottom: true})
    s.box(x, 0.21, 0.55, 0.11, 0.035, 0.06, '#33363f', {bottom: true})
  }
  // Nagrody: pluszowy dzik i mniejszy pluszowy dzik
  s.box(-0.6, 0, 0.74, 0.22, 0.24, 0.14, T.drewno)
  s.ico(-0.6, 0.33, 0.74, 0.09, '#c98a9a', {squash: 0.95})
    .ico(-0.6, 0.44, 0.76, 0.06, '#d99aa8')
    .box(-0.6, 0.42, 0.82, 0.04, 0.03, 0.03, '#b8707f')
  for (const m of [-1, 1]) s.box(-0.6 + m * 0.04, 0.48, 0.75, 0.022, 0.03, 0.014, '#c98a9a')
  ktos(s, 0.14, 0.76, 4 + v, {h: 0.17, turn: -1.8})
  ktos(s, 0.62, 0.74, 1 + v, {h: 0.28, turn: 2.4})
  for (const m of [-1, 1]) {
    s.box(m * 0.92, 0, 0.6, 0.018, 0.5, 0.018, T.stal)
    s.as({sway: 0.6, season: 'czysty'}, q =>
      q
        .tri([m * 0.92, 0.5, 0.6], [m * 0.92, 0.36, 0.6], [m * 0.92 + 0.17, 0.43, 0.6], '#cf3a2e')
        .tri([m * 0.92 + 0.17, 0.43, 0.6], [m * 0.92, 0.36, 0.6], [m * 0.92, 0.5, 0.6], '#cf3a2e')
    )
  }
  tree(s, -0.86, 0.84, 0.6, 5)
  return shine(shine(s, 0, 0.6, 1.2, '#ffd9a0', 0.9), 0, -0.3, 1.1, '#fff2d0', 0.7)
})

/** Korty tenisowe: ceglana mączka, sędzia na drabinie i piłka, która zawsze jest autowa */
export const kort = variants(3, v => {
  const s = new Shape()
  const [maczka, obrzeze] = nth(
    [
      ['#c9643c', '#a84f30'],
      ['#3f7fb0', '#3f8f5f'],
      ['#5f9a4a', '#4a7f3c']
    ] as const,
    v
  )
  patch(s, 0, 0, 1.99, 1.99, obrzeze, 0)
  for (const [x, i] of [
    [-0.47, 0],
    [0.47, 1]
  ] as const) {
    patch(s, x, 0.08, 0.74, 1.5, maczka, 1)
    linie(s, x, 0.08, 0.6, 1.3)
    for (const m of [-0.235, 0.235]) patch(s, x + m, 0.08, 0.012, 1.3, T.biel, 2)
    for (const m of [-0.34, 0.34]) patch(s, x, 0.08 + m, 0.47, 0.012, T.biel, 2)
    patch(s, x, 0.08, 0.012, 0.68, T.biel, 2)
    // Siatka
    for (const m of [-1, 1]) s.box(x + m * 0.35, 0, 0.08, 0.022, 0.17, 0.022, '#2f4a3a')
    for (let k = 0; k < 13; k++) s.box(x - 0.33 + k * 0.055, 0.02, 0.08, 0.004, 0.12, 0.004, '#33363f')
    for (const y of [0.05, 0.09]) s.box(x, y, 0.08, 0.7, 0.004, 0.004, '#33363f', {bottom: true})
    s.box(x, 0.135, 0.08, 0.7, 0.02, 0.01, T.biel, {bottom: true})
    // Gracze i rakiety
    for (const m of [-1, 1]) {
      const [px, pz] = [x + m * 0.14, 0.08 + m * 0.54]
      ktos(s, px, pz, i * 2 + (m > 0 ? 1 : 0) + v, {h: 0.28, color: T.biel, turn: m > 0 ? Math.PI : 0})
      s.tube(
        [
          [px + m * 0.05, 0.17, pz - m * 0.02],
          [px + m * 0.12, 0.24, pz - m * 0.05]
        ],
        0.009,
        '#cf3a2e',
        {sides: 4}
      )
      const q = new Shape().cylinder(0, 0, 0, 0.044, 0.008, '#f0d23a', {sides: 9})
      s.place(q, OBROT.clone().setPosition(px + m * 0.145, 0.28, pz - m * 0.06))
    }
  }
  // Piłki latają po łuku nad siatką
  spin(s, {shape: new Shape().ico(0, 0.46, 0, 0.026, '#d8f03a', {detail: 1}), x: -0.47, y: 0, z: 0.08, axis: 'x', spins: 210})
  spin(s, {shape: new Shape().ico(0, 0.46, 0, 0.026, '#d8f03a', {detail: 1}), x: 0.47, y: 0, z: 0.08, axis: 'x', spins: -170, turn: 2})
  // Sędzia między kortami: widzi oba, nie zgadza się z żadnym
  for (const m of [-0.05, 0.05]) for (const n of [-0.05, 0.05]) s.box(m, 0, 0.08 + n, 0.016, 0.4, 0.016, T.biel)
  s.box(0, 0.4, 0.08, 0.14, 0.02, 0.14, T.biel, {bottom: true}).box(0, 0.42, 0.02, 0.14, 0.12, 0.015, T.biel)
  ktos(s, 0, 0.09, 3, {h: 0.23, y: 0.42, color: '#2f4a6b'})
  s.box(0, 0.63, 0.09, 0.09, 0.012, 0.12, T.biel, {bottom: true})
  // Domek klubowy z tarasem
  shell(s, -0.1, 0, -0.82, 1.1, 0.42, 0.28, '#f4efe2')
  flatRoof(s, -0.1, 0.42, -0.82, 1.1, 0.28, '#2f6f4a', {h: 0.05})
  const f = wall(-0.1, -0.68, 0)
  glass(s, q => plate(q, f, -0.28, 0.06, 0.44, 0.26, T.szyba, 0.006, 1))
  door(s, f, 0.08, '#2f6f4a', {wide: 0.15, h: 0.32, step: false})
  awning(s, f, 0.33, 0.36, 0.36, '#2f6f4a', T.biel, 0.1, 6)
  zaplecze(s, wallOf(-0.1, -0.82, 1.1, 0.28, 2), 1.1, 0.42, '#2f6f4a')
  roofSign(s, -0.1, 0.44, -0.74, 'TENIS', 0.17, '#d8f03a')
  for (const k of [0, 1]) table(s, 0.62 + k * 0.22, -0.8, T.biel)
  ktos(s, 0.74, -0.72, 5, {h: 0.24})
  // Zbieracz piłek ma ich już cały kosz
  s.cylinder(0.92, 0, 0.62, 0.05, 0.12, '#33363f', {sides: 7})
  for (let i = 0; i < 6; i++) s.ico(0.92 + Math.cos(i) * 0.028, 0.13 + (i % 2) * 0.02, 0.62 + Math.sin(i) * 0.028, 0.02, '#d8f03a')
  bench(s, 0, 0.6, 0)
  for (const x of [-0.97, 0.97]) fence(s, x, -0.6, x, 0.96, 'siatka', '#2f5f45', 0.34)
  fence(s, -0.97, 0.97, 0.97, 0.97, 'siatka', '#2f5f45', 0.34)
  jupiter(s, -0.94, -0.62, 1.1, 0.9, 0.22)
  jupiter(s, 0.94, 0.92, 1.1, -2.4, 0.22)
  return shine(shine(s, -0.47, 0.08, 1.2, '#f2f6ff', 1), 0.47, 0.08, 1.2, '#f2f6ff', 1)
})

/** Park linowy: słupy, mosty z belek i zjazd, z którego słychać całą okolicę */
export const parklinowy = variants(2, v => {
  const s = new Shape()
  const a = v ? '#e5822c' : '#cf3a4a'
  lawn(s, 0, 0, 1.99, 1.99)
  s.as({season: 'zwykly'}, q => q.box(0, 0, 0.1, 1.5, 0.013, 1.3, '#b5905a'))
  const slupy = [
    [-0.7, 0.5, 0.92],
    [-0.7, -0.5, 1.1],
    [0.02, -0.7, 1.24],
    [0.7, -0.42, 1.06],
    [0.62, 0.42, 0.86]
  ] as const
  // Drzewa z platformami
  for (const [i, [x, z, h]] of slupy.entries()) {
    s.cylinder(x, 0, z, 0.055, h + 0.36, '#7a5a3a', {sides: 7, r2: 0.04})
    s.cylinder(x, h - 0.4, z, 0.17, 0.035, T.drewnoJ, {sides: 8})
    for (let k = 0; k < 8; k++) {
      const t = (k / 8) * TAU
      if (k % 2) s.box(x + Math.cos(t) * 0.155, h - 0.365, z + Math.sin(t) * 0.155, 0.012, 0.13, 0.012, T.drewnoC)
    }
    s.as({season: 'lisc', sway: 0.3}, q =>
      q.ico(
        x,
        h + 0.42,
        z,
        0.24,
        nth(
          [
            ['#5f9636', '#74ab42'],
            ['#4f8a3a', '#66a044']
          ],
          i
        ),
        {seed: i + 2, jag: 0.12, squash: 0.85}
      )
    )
  }
  const p = (i: number): readonly [number, number, number] => [slupy[i]![0], slupy[i]![2] - 0.36, slupy[i]![1]]
  const miedzy = (i: number, t: number, dy = 0): Vec => {
    const [a0, b0] = [p(i), p(i + 1)]
    const g = 0.2 + t * 0.6
    return [a0[0] + (b0[0] - a0[0]) * g, a0[1] + (b0[1] - a0[1]) * g + dy - Math.sin(t * Math.PI) * 0.045, a0[2] + (b0[2] - a0[2]) * g]
  }
  for (let i = 0; i < 4; i++) {
    for (const dy of [0, 0.22])
      s.tube(
        Array.from({length: 6}, (_, k) => miedzy(i, k / 5, dy)),
        dy ? 0.007 : 0.01,
        '#33363f',
        {sides: 3, caps: false}
      )
    // Każdy most inny: deski, obręcze, opony i sama lina
    for (let k = 0; k < 6; k++) {
      const q = miedzy(i, (k + 0.5) / 6)
      if (i === 0) s.box(q[0], q[1], q[2], 0.17, 0.018, 0.05, k % 2 ? T.drewno : T.drewnoJ, {bottom: true})
      else if (i === 1 && k % 2) s.box(q[0], q[1] - 0.01, q[2], 0.05, 0.022, 0.16, a, {bottom: true})
      else if (i === 2 && k % 2)
        s.place(
          new Shape().lathe(
            0,
            -0.015,
            0,
            [
              [0.045, 0],
              [0.075, 0.006],
              [0.075, 0.03],
              [0.045, 0.036],
              [0.045, 0]
            ],
            '#2a2b30',
            9
          ),
          OBROT.clone().setPosition(q[0], q[1] - 0.03, q[2])
        )
      if (k % 2) s.box(q[0], q[1], q[2], 0.005, 0.22, 0.005, '#33363f')
    }
  }
  // Śmiałkowie w kaskach
  const kask = (x: number, y: number, z: number, i: number, turn: number): void => {
    ktos(s, x, z, i, {h: 0.24, y, turn})
    s.lathe(
      x,
      y + 0.205,
      z,
      [
        [0.045, 0],
        [0.04, 0.03],
        [0, 0.048]
      ],
      nth([a, '#f0bf2a', '#2f78b0'], i),
      7
    )
  }
  const m1 = miedzy(0, 0.55)
  kask(m1[0], m1[1] + 0.018, m1[2], 1 + v, Math.PI)
  const m2 = miedzy(1, 0.4)
  kask(m2[0], m2[1] + 0.012, m2[2], 4 + v, 1.8)
  kask(slupy[2][0] + 0.1, slupy[2][2] - 0.365, slupy[2][1] + 0.05, 2 + v, 0)
  // Tyrolka: karuzela z krzesełkami na linach dookoła wielkiego słupa
  const [tx, tz] = [0.0, 0.16]
  s.cylinder(tx, 0, tz, 0.06, 1.46, '#6a4a2c', {sides: 8}).cylinder(tx, 1.46, tz, 0.1, 0.05, a, {sides: 8})
  const lot = new Shape()
  for (let i = 0; i < 3; i++) {
    const t = (i / 3) * TAU
    const q = new Shape()
    q.tube(
      [
        [0.04, 0.88, 0],
        [0.42, 0.34, 0]
      ],
      0.006,
      '#33363f',
      {sides: 3}
    )
    q.box(0.42, 0.02, 0, 0.09, 0.016, 0.07, a, {bottom: true})
    q.box(0.42, 0.03, 0, 0.006, 0.31, 0.006, '#33363f')
    ktos(q, 0.42, 0, i * 2 + v, {h: 0.22, y: 0.035, turn: Math.PI})
    q.lathe(
      0.42,
      0.225,
      0,
      [
        [0.042, 0],
        [0.036, 0.028],
        [0, 0.044]
      ],
      nth(['#f0bf2a', '#2f78b0', a], i),
      7
    )
    lot.add(q, 0, 0, 0, t)
  }
  spin(s, {shape: lot, x: tx, y: 0.54, z: tz, axis: 'y', spins: 105})
  // Drabina wejściowa, kasa i mama, która nie patrzy
  for (const m of [-0.05, 0.05]) s.box(-0.7 + m, 0, 0.7, 0.018, 0.52, 0.018, T.drewnoC)
  for (let i = 0; i < 6; i++) s.box(-0.7, 0.06 + i * 0.08, 0.7, 0.11, 0.014, 0.014, T.drewnoJ, {bottom: true})
  shell(s, 0.66, 0, 0.82, 0.3, 0.3, 0.2, '#c69a62')
  s.box(0.66, 0.3, 0.82, 0.38, 0.03, 0.28, a, {bottom: true})
  sign(s, wall(0.66, 0.92, 0), 'LINY', 0, 0.22, 0.075, T.biel, a, {neon: 0.7})
  s.as({season: 'czysty'}, q => plate(q, wall(0.66, 0.92, 0), 0, 0.07, 0.18, 0.1, '#3a2a20', 0.004, 1))
  kolejka(
    s,
    [
      [0.44, 0.88],
      [-0.36, 0.88]
    ],
    0.16,
    v * 2,
    0.26
  )
  bush(s, -0.88, -0.86, 0.1, 2)
  bush(s, 0.88, -0.84, 0.09, 4)
  globe(s, -0.92, 0.9, 0.46)
  opona(s, 0.3, 0.012, 0.62)
  return shine(shine(s, 0, 0.2, 1.4, '#ffe9c0', 0.8), 0.66, 0.9, 0.7, '#ffd08a', 0.7)
})

/** Lodowisko: łyżwiarze krążą, rolba za nimi, a pingwin z tworzywa uczy jeździć dorosłych */
export const lodowisko = variants(2, v => {
  const s = new Shape()
  const a = v ? '#cf3a4a' : '#2f6fb0'
  paving(s, 0, 0, 1.99, 1.99, 0.33, '#b9bfc6')
  const [cz, rx, rz] = [0.14, 0.84, 0.6]
  const n = 24
  const at = (i: number, k: number, y: number): Vec => [Math.cos((i / n) * TAU) * rx * k, y, cz - Math.sin((i / n) * TAU) * rz * k]
  s.as({gloss: 1, season: 'czysty'}, q => {
    for (let i = 0; i < n; i++) q.tri([0, 0.03, cz], at(i, 1, 0.03), at(i + 1, 1, 0.03), i % 2 ? '#dff2fa' : '#cfe9f5')
  })
  okrag(s, 0, cz, 0.16, 0.014, '#cf3a2e', {n: 14, y: 0.032})
  for (let i = 0; i < n; i++) {
    const [p0, p1, q0, q1] = [at(i, 1, 0), at(i + 1, 1, 0), at(i, 1.045, 0), at(i + 1, 1.045, 0)]
    const up = (p: Vec, y: number): Vec => [p[0], y, p[2]]
    if (i === 17 || i === 18) continue
    s.quad(q0, q1, up(q1, 0.16), up(q0, 0.16), i % 3 ? T.biel : a)
      .quad(up(p1, 0.03), up(p0, 0.03), up(p0, 0.16), up(p1, 0.16), '#e9eef2')
      .quad(up(p0, 0.16), up(q0, 0.16), up(q1, 0.16), up(p1, 0.16), a)
  }
  const jada = new Shape()
  for (let i = 0; i < 7; i++) {
    const t = (i / 7) * TAU
    const r = 0.36 + (i % 3) * 0.075
    const q = biegacz(nth(['#c9574b', '#e0b04a', '#6fa53c', '#e98fa8', '#8a4a7a'], i + v), i, i % 4 === 3 ? 0.18 : 0.27)
    q.box(0.01, -0.01, 0, 0.1, 0.012, 0.07, '#cfd6dc', {bottom: true})
    jada.add(q, Math.cos(t) * r, 0, -Math.sin(t) * r, t + Math.PI / 2)
  }
  spin(s, {shape: jada, x: 0, y: 0.042, z: cz, axis: 'y', spins: 66})
  // Solistka na środku robi piruet
  const piruet = new Shape()
  ktos(piruet, 0, 0, 6, {h: 0.29, y: 0, color: '#d85a9a', hair: '#c98a3f'})
  piruet.lathe(
    0,
    0.09,
    0,
    [
      [0.11, 0],
      [0.04, 0.04]
    ],
    '#f08abf',
    8
  )
  for (const m of [-1, 1])
    piruet.tube(
      [
        [m * 0.04, 0.18, 0],
        [m * 0.06, 0.32, 0]
      ],
      0.011,
      '#d85a9a',
      {sides: 4}
    )
  spin(s, {shape: piruet, x: 0, y: 0.036, z: cz, axis: 'y', spins: 390})
  // Rolba, pingwin i ktoś, kto właśnie usiadł
  s.box(-0.64, 0.05, cz - 0.02, 0.17, 0.13, 0.13, a, {bottom: true})
    .box(-0.67, 0.18, cz - 0.02, 0.1, 0.07, 0.12, '#dfe3e6')
    .box(-0.55, 0.03, cz - 0.02, 0.04, 0.05, 0.17, '#33363f')
  for (const m of [-1, 1]) s.barrel(-0.64, 0.055, cz - 0.02 + m * 0.07, 0.03, 0.02, T.czern, {along: 'z', sides: 7})
  s.lathe(
    0.6,
    0.03,
    cz - 0.08,
    [
      [0.05, 0],
      [0.065, 0.06],
      [0.05, 0.15],
      [0.035, 0.19],
      [0, 0.22]
    ],
    '#22242b',
    8
  )
  s.box(0.6, 0.06, cz - 0.02, 0.07, 0.1, 0.02, T.biel).box(0.6, 0.19, cz - 0.03, 0.025, 0.018, 0.04, '#e5822c')
  ktos(s, 0.68, cz - 0.08, 4 + v, {h: 0.27, y: 0.036, turn: -Math.PI / 2})
  s.box(0.3, 0.036, cz + 0.42, 0.08, 0.09, 0.07, '#5f8fb0').box(0.3, 0.126, cz + 0.42, 0.07, 0.07, 0.07, '#8a6242')
  // Pawilon z łyżwami i gorącą czekoladą
  shell(s, -0.1, 0, -0.76, 1.5, 0.46, 0.4, '#e9e4d8')
  flatRoof(s, -0.1, 0.46, -0.76, 1.5, 0.4, a, {h: 0.06})
  const f = wall(-0.1, -0.56, 0)
  glass(s, q => plate(q, f, -0.36, 0.05, 0.62, 0.3, T.szyba, 0.006, 1))
  door(s, f, 0.08, a, {wide: 0.17, h: 0.36, step: false, frame: T.biel})
  awning(s, f, 0.46, 0.4, 0.44, a, T.biel, 0.13, 6)
  s.as({season: 'czysty'}, q => plate(q, f, 0.46, 0.15, 0.38, 0.17, '#5a3a26', 0.006, 0.9))
  zaplecze(s, wallOf(-0.1, -0.76, 1.5, 0.4, 2), 1.5, 0.46, a)
  roofSign(s, -0.1, 0.49, -0.66, 'LODOWISKO', 0.18, '#8adcff')
  // Lampki nad taflą
  const slupki = [
    [-0.86, -0.42],
    [0.86, -0.42],
    [0.86, 0.72],
    [-0.86, 0.72]
  ] as const
  for (const [x, z] of slupki) s.box(x, 0, z, 0.026, 0.8, 0.026, '#33363f')
  neon(s, q => {
    for (let k = 0; k < 4; k++) {
      const [p, r] = [slupki[k]!, slupki[(k + 1) % 4]!]
      for (let i = 1; i < 8; i++) {
        const t = i / 8
        q.ico(
          p[0] + (r[0] - p[0]) * t,
          0.79 - Math.sin(t * Math.PI) * 0.1,
          p[1] + (r[1] - p[1]) * t,
          0.02,
          nth(['#ff7a7a', '#ffd86a', '#8affb0', '#8ac8ff'], i + k)
        )
      }
    }
  })
  bench(s, -0.5, 0.9, Math.PI)
  ktos(s, 0.2, 0.9, 2 + v, {h: 0.27, turn: Math.PI})
  ktos(s, 0.62, -0.44, 5 + v, {h: 0.27, turn: Math.PI})
  tree(s, 0.86, -0.82, 0.8, 3, 'swierk')
  return shine(shine(s, 0, cz, 1.6, '#cfeaff', 1.1), 0.3, -0.5, 0.9, '#ffd08a', 0.7)
})

/** Hala sportowa: dach jak fala, przez szkło widać mecz, a nad wejściem kręci się piłka */
export const hala = variants(3, (v, random) => {
  const s = new Shape()
  const [mur, a, b] = nth(
    [
      ['#dfe3e6', '#cf4a2e', '#2f3a4a'],
      ['#e9e2d0', '#2f7fb0', '#33363f'],
      ['#d9e0d8', '#3f8f5a', '#2f3a34']
    ] as const,
    v
  )
  patch(s, 0, 0, 2.99, 2.99, '#9a9da4', 0)
  const [z, w, d] = [-0.52, 2.6, 1.6]
  const h = 0.92
  shell(s, 0, 0, z, w, h, d, mur)
  for (const k of [0, 1, 2, 3] as const) plate(s, wallOf(0, z, w, d, k), 0, 0, k % 2 ? d : w, 0.16, b, 0.006)
  // Dach falą, wyższy w środku
  const n = 14
  const fala = (i: number): number => h + 0.05 + Math.sin((i / n) * Math.PI) * 0.4 + Math.sin((i / n) * Math.PI * 3) * 0.05
  const [zf, zb] = [z + d / 2 + 0.1, z - d / 2 - 0.08]
  for (let i = 0; i < n; i++) {
    const [x0, x1, y0, y1] = [-w / 2 - 0.08 + (i / n) * (w + 0.16), -w / 2 - 0.08 + ((i + 1) / n) * (w + 0.16), fala(i), fala(i + 1)]
    s.quad([x0, y0, zf], [x1, y1, zf], [x1, y1, zb], [x0, y0, zb], i % 2 ? '#8d98a4' : '#9aa5b0')
    s.quad([x0, y0 - 0.08, zf], [x1, y1 - 0.08, zf], [x1, y1, zf], [x0, y0, zf], a).quad(
      [x1, y1 - 0.08, zb],
      [x0, y0 - 0.08, zb],
      [x0, y0, zb],
      [x1, y1, zb],
      a
    )
    s.quad([x0, y0 - 0.08, zb], [x1, y1 - 0.08, zb], [x1, y1 - 0.08, zf], [x0, y0 - 0.08, zf], shade('#8d98a4', 0.6))
    if (i > 0 && i < n - 1) {
      glass(s, q =>
        q.quad(
          [x0, h, z + d / 2 - 0.02],
          [x1, h, z + d / 2 - 0.02],
          [x1, y1 - 0.07, z + d / 2 - 0.02],
          [x0, y0 - 0.07, z + d / 2 - 0.02],
          '#8fb8c8',
          1
        )
      )
      s.quad([x1, h, z - d / 2], [x0, h, z - d / 2], [x0, y0 - 0.07, z - d / 2], [x1, y1 - 0.07, z - d / 2], mur)
    }
  }
  for (const m of [-1, 1]) s.box(m * (w / 2 + 0.075), fala(0) - 0.08, z, 0.02, 0.08, d + 0.18, a, {bottom: true})
  // Przeszklony front: parkiet, kosz i cienie zawodników
  const f = wall(0, z + d / 2, 0)
  glass(s, q => plate(q, f, -0.62, 0.18, 1.1, 0.56, '#a8d0dc', 0.004, 1))
  s.as({season: 'czysty', neon: 0.25}, q => {
    plate(q, f, -0.62, 0.18, 1.1, 0.12, '#d9a35c', 0.007)
    for (const [i, x] of [-1.0, -0.76, -0.5, -0.24].entries()) {
      const y = 0.24 + (i === 1 ? 0.08 : 0)
      plate(q, f, x, y, 0.07, 0.17, i % 2 ? a : '#f4f4f0', 0.01).tri(
        ...((
          [
            [x - 0.03, y],
            [x + 0.03, y],
            [x, y - 0.05]
          ] as const
        ).map(([u, k]): Vec => [u, k, z + d / 2 + 0.01]) as [Vec, Vec, Vec]),
        b
      )
      plate(q, f, x, y + 0.17, 0.055, 0.06, nth(['#8a6242', '#c98a3f', '#5a3f2c'], i), 0.01)
    }
    plate(q, f, -0.12, 0.46, 0.05, 0.16, '#ffffff', 0.01)
    plate(q, f, -0.16, 0.5, 0.08, 0.016, '#e5622c', 0.013)
  })
  for (let i = 0; i <= 6; i++) slab(s, f, -1.17 + i * 0.183, 0.16, 0.02, 0.6, 0.03, b)
  // Wejście
  s.box(0.66, 0, z + d / 2 + 0.12, 0.9, 0.6, 0.26, a, {top: shade(a, 1.1)})
  const g = wall(0.66, z + d / 2 + 0.25, 0)
  glass(s, q => plate(q, g, 0, 0.02, 0.7, 0.38, T.szyba, 0.004, 1))
  for (const x of [-0.2, 0, 0.2]) slab(s, g, x, 0, 0.02, 0.4, 0.02, T.biel)
  sign(s, g, 'HALA', 0, 0.5, 0.13, null, T.biel, {neon: 1})
  const pilka = new Shape()
  pilka.as({neon: 0.25}, q => kula(q, 0, 0, 0, 0.2, ['#e07a2a', '#ea8a36', '#e07a2a'], 14, 8))
  for (const m of [0, Math.PI / 2])
    pilka.add(
      new Shape().tube(
        Array.from({length: 13}, (_, i): Vec => [Math.cos((i / 12) * TAU) * 0.2, Math.sin((i / 12) * TAU) * 0.2, 0]),
        0.008,
        '#3a2418',
        {sides: 3, caps: false}
      ),
      0,
      0,
      0,
      m
    )
  pilka.tube(
    Array.from({length: 13}, (_, i): Vec => [Math.cos((i / 12) * TAU) * 0.2, 0, Math.sin((i / 12) * TAU) * 0.2]),
    0.008,
    '#3a2418',
    {sides: 3, caps: false}
  )
  s.cylinder(0.66, 0.6, z + d / 2 + 0.12, 0.07, 0.06, b, {sides: 9})
  spin(s, {shape: pilka, x: 0.66, y: 0.85, z: z + d / 2 + 0.12, axis: 'y', spins: 80})
  for (const k of [1, 3] as const) {
    const q = wallOf(0, z, w, d, k)
    glass(s, r => plate(r, q, 0, 0.6, d - 0.3, 0.2, '#8fb8c8', 0.006, random() < 0.6 ? 1 : 0.6))
    for (let i = 0; i < 6; i++) slab(s, q, -d / 2 + 0.15 + i * 0.26, 0.16, 0.05, h - 0.18, 0.03, shade(mur, 0.9), {bottom: false})
  }
  zaplecze(s, wallOf(0, z, w, d, 2), w - 0.2, 0.7, b)
  // Boisko do trójek przed halą i kurier po bilet
  patch(s, -0.62, 0.98, 1.3, 0.72, '#3f7f9a', 1)
  linie(s, -0.62, 0.98, 1.22, 0.64)
  okrag(s, -1.23, 0.98, 0.32, 0.014, T.biel, {from: -0.25, to: 0.25, n: 10, y: 0.019})
  s.box(-1.34, 0, 0.98, 0.04, 0.5, 0.04, T.stal)
    .box(-1.28, 0.42, 0.98, 0.02, 0.2, 0.3, T.biel, {bottom: true})
    .box(-1.22, 0.46, 0.98, 0.1, 0.012, 0.1, '#e5622c', {bottom: true})
  for (const [i, [x, zz, t]] of (
    [
      [-0.96, 0.94, -1.6],
      [-0.7, 1.12, -2],
      [-0.6, 0.84, -1.2],
      [-0.34, 1.02, -1.7]
    ] as const
  ).entries())
    ktos(s, x, zz, i, {color: i % 2 ? a : '#f0bf2a', turn: t})
  s.ico(-0.9, 0.3, 0.98, 0.034, '#e07a2a', {detail: 1})
  parked(s, 0.62, 1.12, Math.PI, 7, 0.96)
  for (let i = 0; i < 4; i++) ktos(s, 0.36 + i * 0.16, 0.72 + (i % 2) * 0.06, i * 2 + v, {h: 0.29, turn: Math.PI, color: b})
  flagpole(s, 1.2, 0.5, 1, 0, [T.biel, a])
  tree(s, 1.3, 1.3, 0.62, 5)
  bin(s, 1.24, 0.72)
  globe(s, 0.12, 0.7, 0.54)
  return shine(shine(shine(s, -0.6, 0.6, 1.6, '#e8f4ff', 1.1), 0.66, 0.7, 1.1, '#fff0d8', 0.9), -0.7, 1, 0.8, '#fff0d8', 0.4)
})

/** Owalny tor jako pierścień kafli: prosta, łuk, prosta, łuk */
function owal(l: number, r: number): (t: number, out: number) => readonly [number, number, number] {
  // Obwód: dwie proste po 2l i dwa półkola o promieniu r; zwraca x, z i kierunek jazdy
  const luk = Math.PI * r
  const all = 4 * l + 2 * luk
  return (t, out) => {
    let k = (((t % 1) + 1) % 1) * all
    if (k < 2 * l) return [-l + k, r + out, 0]
    k -= 2 * l
    if (k < luk) {
      const a = k / r
      return [l + Math.sin(a) * (r + out), Math.cos(a) * (r + out), a]
    }
    k -= luk
    if (k < 2 * l) return [l - k, -(r + out), Math.PI]
    k -= 2 * l
    const a = k / r
    return [-l - Math.sin(a) * (r + out), -Math.cos(a) * (r + out), Math.PI + a]
  }
}

/** Pas nawierzchni wzdłuż owalu */
function wstega(
  s: Shape,
  tor: ReturnType<typeof owal>,
  a: number,
  b: number,
  n: number,
  y: number,
  color: (i: number) => string,
  cz = 0
): Shape {
  for (let i = 0; i < n; i++) {
    const p = (t: number, out: number): Vec => {
      const [x, z] = tor(t, out)
      return [x, y, z + cz]
    }
    s.quad(p(i / n, b), p((i + 1) / n, b), p((i + 1) / n, a), p(i / n, a), color(i))
  }
  return s
}

/** Motocykl żużlowy w poślizgu, zawodnik pochylony do środka */
function zuzlowiec(color: string): Shape {
  const s = new Shape()
  for (const x of [-0.08, 0.08])
    s.place(new Shape().cylinder(0, -0.012, 0, 0.056, 0.024, '#1f2026', {sides: 9}), OBROT.clone().setPosition(x, 0.056, 0))
  s.box(0, 0.06, 0, 0.13, 0.05, 0.03, '#8a929c', {bottom: true}).box(-0.02, 0.1, 0, 0.09, 0.025, 0.035, color, {bottom: true})
  s.tube(
    [
      [0.08, 0.056, 0],
      [0.05, 0.16, 0]
    ],
    0.009,
    T.stal,
    {sides: 4}
  ).box(0.05, 0.155, 0, 0.012, 0.012, 0.12, T.czern)
  s.box(-0.01, 0.12, 0.012, 0.06, 0.1, 0.075, color, {taper: 0.9}).ico(0.012, 0.25, 0.016, 0.04, color)
  s.box(0.045, 0.24, 0.016, 0.02, 0.022, 0.05, '#22242b')
  s.tube(
    [
      [0.0, 0.12, 0.04],
      [0.05, 0.02, 0.09]
    ],
    0.014,
    '#33363f',
    {sides: 4}
  )
  // Żużel spod koła
  for (let i = 0; i < 4; i++) s.ico(-0.16 - i * 0.05, 0.03 + i * 0.012, -0.015 * i, 0.022 + i * 0.006, '#6a4a3a', {seed: i})
  return s
}

/** Stadion żużlowy: czterech w lewo, tysiące na trybunach i jeden, który zapomniał kasku */
export const zuzel = variants(2, v => {
  const s = new Shape()
  const [a, b] = v ? (['#2f6fb0', '#f0bf2a'] as const) : (['#cf3a2e', '#f4f1e8'] as const)
  patch(s, 0, 0, 3.99, 3.99, '#a09c94', 0)
  const cz = 0.12
  // Tor okrągły jak lubi wirnik: zawodnicy naprawdę po nim jeżdżą
  const [r0, r1] = [0.74, 1.12]
  const n = 32
  const p = (i: number, r: number, y: number): Vec => [Math.cos((i / n) * TAU) * r, y, cz - Math.sin((i / n) * TAU) * r]
  s.as({season: 'odsniezany'}, q => {
    for (let i = 0; i < n; i++) {
      q.quad(p(i, r0, 0.016), p(i, r1, 0.03), p(i + 1, r1, 0.03), p(i + 1, r0, 0.016), i % 2 ? '#8a5644' : '#80503f')
      q.quad(p(i, r0 - 0.03, 0.02), p(i, r0, 0.02), p(i + 1, r0, 0.02), p(i + 1, r0 - 0.03, 0.02), i % 2 ? T.biel : a)
    }
  })
  s.as({season: 'trawa'}, q => {
    for (let i = 0; i < n; i++) q.tri([0, 0.018, cz], p(i, r0 - 0.03, 0.018), p(i + 1, r0 - 0.03, 0.018), i % 4 < 2 ? '#7fb04a' : '#74a544')
  })
  // Banda dmuchana z reklamami
  for (let i = 0; i < n; i++) {
    const c = i % 4 < 2 ? a : b
    s.quad(p(i + 1, r1 + 0.02, 0), p(i, r1 + 0.02, 0), p(i, r1 + 0.02, 0.15), p(i + 1, r1 + 0.02, 0.15), c)
    s.quad(p(i, r1 + 0.08, 0), p(i + 1, r1 + 0.08, 0), p(i + 1, r1 + 0.08, 0.15), p(i, r1 + 0.08, 0.15), shade(c, 0.85))
    s.quad(p(i, r1 + 0.02, 0.15), p(i, r1 + 0.08, 0.15), p(i + 1, r1 + 0.08, 0.15), p(i + 1, r1 + 0.02, 0.15), shade(c, 1.1))
  }
  // Linia startu z taśmą
  patch(s, 0, cz + (r0 + r1) / 2, 0.03, r1 - r0, T.biel, 3)
  for (const zz of [r0 - 0.04, r1 + 0.05]) s.box(0, 0, cz + zz, 0.03, 0.34, 0.03, T.stal)
  s.box(0, 0.3, cz + (r0 + r1) / 2, 0.012, 0.012, r1 - r0, b, {bottom: true})
  const wyscig = new Shape()
  for (const [i, [t, r]] of (
    [
      [0, 0.82],
      [0.42, 0.95],
      [0.85, 0.86],
      [1.25, 1.02]
    ] as const
  ).entries())
    wyscig.add(zuzlowiec(nth(['#cf3a2e', '#2f6fb0', '#f4f1e8', '#f0bf2a'], i)), Math.cos(t) * r, 0, -Math.sin(t) * r, t + Math.PI / 2 + 0.3)
  spin(s, {shape: wyscig, x: 0, y: 0.03, z: cz, axis: 'y', spins: 205})
  // Trybuny z czterech stron; główna pod dachem
  trybuna(s, 0, -1.16, 0, 2.7, 5, [a, b], {full: 0.62, gap: 0.135})
  for (const x of [-1.3, -0.45, 0.45, 1.3]) s.box(x, 0, -1.84, 0.06, 1.12, 0.06, T.stal)
  s.quad([-1.45, 1.0, -1.05], [1.45, 1.0, -1.05], [1.45, 1.16, -1.92], [-1.45, 1.16, -1.92], a).quad(
    [-1.45, 1.13, -1.92],
    [1.45, 1.13, -1.92],
    [1.45, 0.97, -1.05],
    [-1.45, 0.97, -1.05],
    shade(a, 0.5)
  )
  s.quad([-1.45, 0.94, -1.05], [1.45, 0.94, -1.05], [1.45, 1.0, -1.05], [-1.45, 1.0, -1.05], T.biel)
  shell(s, 0, 0, -1.84, 2.7, 0.9, 0.14, '#d3cdc0')
  sign(s, wall(0, -1.912, Math.PI), 'ŻUŻEL', 0, 0.56, 0.34, null, a, {neon: 0.6})
  trybuna(s, -1.4, cz, Math.PI / 2, 1.8, 4, [b, a], {full: 0.5, gap: 0.135})
  trybuna(s, 1.4, cz, -Math.PI / 2, 1.8, 4, [b, a], {full: 0.5, gap: 0.135})
  // Park maszyn: boksy, mechanicy i zapasowe koła
  for (let i = 0; i < 4; i++) {
    const x = -1.62 + i * 0.36
    s.box(x, 0.34, 1.66, 0.36, 0.025, 0.34, T.biel, {bottom: true})
    for (const m of [-1, 1]) s.box(x + m * 0.155, 0, 1.66, 0.02, 0.34, 0.3, i % 2 ? a : b)
    s.box(x, 0, 1.52, 0.33, 0.34, 0.02, i % 2 ? a : b)
    if (i !== 1) s.add(zuzlowiec(nth(['#cf3a2e', '#2f6fb0', '#3f8f5a', '#f0bf2a'], i)), x, 0.012, 1.7, -Math.PI / 2, 0.92)
    ktos(s, x + 0.1, 1.88, i + v, {h: 0.27, turn: Math.PI, color: '#4a5a6a'})
  }
  // Brama kibica, wieża sędziów, kiełbasa
  const h = gmach(s, 0.52, 1.62, 0.8, 0.42, 2, () => 0.3, {
    mur: '#e9e4d8',
    trim: a,
    pietro: 0.42,
    co: 0.26,
    okno: [0.18, 0.2],
    przerwa: 0.3,
    dach: 'plaski'
  })
  door(s, wall(0.52, 1.83, 0), 0, a, {wide: 0.18, h: 0.34, frame: T.biel})
  roofSign(s, 0.52, h + 0.02, 1.72, 'ŻUŻEL', 0.24, v ? '#7ac0ff' : '#ff6a5a')
  const [bx, bz] = [1.4, 1.62]
  shell(s, bx, 0, bz, 0.5, 0.36, 0.3, '#f2e2c0')
  awning(s, wall(bx, bz + 0.15, 0), 0, 0.32, 0.5, a, T.biel, 0.16, 6)
  s.box(bx, 0.36, bz, 0.56, 0.03, 0.36, a, {bottom: true})
  s.as({neon: 0.2}, q =>
    q.barrel(bx, 0.47, bz, 0.07, 0.4, '#b8502e', {along: 'x', sides: 8}).barrel(bx, 0.44, bz, 0.085, 0.3, '#e6bd7a', {along: 'x', sides: 8})
  )
  kolejka(
    s,
    [
      [bx - 0.36, bz + 0.24],
      [bx - 0.62, bz + 0.27]
    ],
    0.13,
    3,
    0.27
  )
  for (const [x, z, t] of [
    [-1.7, -1.1, 0.75],
    [1.7, -1.1, -0.75],
    [-1.72, 1.3, 2.2],
    [1.72, 1.24, -2.2]
  ] as const)
    jupiter(s, x, z, 1.5, t, 0.36)
  tablica(s, 0, cz - 0.02, 0.3, nth(['45:45', '51:39'], v), 0.14)
  return shine(shine(shine(s, -0.5, cz, 2.2, '#f2f6ff', 1.2), 0.5, cz, 2.2, '#f2f6ff', 1.2), 0.5, 1.8, 1.4, '#ffe0b0', 0.8)
})

/** Bolid: niski, szybki, z wielkim skrzydłem i jeszcze większym rachunkiem za opony */
function bolid(color: string, nr?: string): Shape {
  const s = new Shape()
  s.box(0, 0.035, 0, 0.36, 0.05, 0.11, color, {taper: 0.94, bottom: true})
    .box(0.21, 0.035, 0, 0.16, 0.035, 0.06, color, {bottom: true})
    .box(-0.05, 0.085, 0, 0.16, 0.045, 0.07, shade(color, 0.85), {taper: 0.7})
  s.box(0.29, 0.03, 0, 0.05, 0.012, 0.25, '#22242b', {bottom: true}).box(-0.2, 0.11, 0, 0.06, 0.014, 0.22, '#22242b', {bottom: true})
  for (const m of [-1, 1]) s.box(-0.2, 0.05, m * 0.1, 0.05, 0.075, 0.01, color)
  for (const x of [-0.13, 0.2]) for (const m of [-1, 1]) s.barrel(x, 0.045, m * 0.105, 0.047, 0.05, '#1c1d22', {along: 'z', sides: 7})
  s.ico(0.03, 0.12, 0, 0.03, '#f4f1e8')
  if (nr) sign(s, wall(0, 0.056, 0), nr, -0.02, 0.06, 0.04, null, T.biel, {neon: 0.1})
  return s
}

/** Tor wyścigowy: szachownica, serwis, wieża i bolid, który kręci bączki, bo wygrał */
export const torwyscigowy = variants(2, v => {
  const s = new Shape()
  const [a, b] = v ? (['#2f6fc0', '#f0bf2a'] as const) : (['#cf2f28', '#22242b'] as const)
  lawn(s, 0, 0, 4.98, 4.98)
  const cz = -0.32
  const [l, r] = [0.92, 1.0]
  const tor = owal(l, r)
  const n = 44
  s.as({season: 'odsniezany'}, q => {
    wstega(q, tor, -0.3, 0.3, n, 0.016, i => (i % 2 ? '#4a4d57' : '#50535e'), cz)
    wstega(q, tor, 0.3, 0.37, n * 2, 0.022, i => (i % 2 ? T.biel : '#cf3a2e'), cz)
    wstega(q, tor, -0.37, -0.3, n * 2, 0.022, i => (i % 2 ? T.biel : '#cf3a2e'), cz)
  })
  // Pułapka żwirowa w zakręcie i opony
  placka(s, 1.98, 0.92, 0.36, '#d9c08a', {n: 12, y: 0.015, rz: 0.24})
  for (let i = 0; i < 7; i++) {
    const t = -0.8 + i * 0.26
    const [x, z] = [l + Math.cos(t) * 1.46, cz + Math.sin(t) * 1.46]
    if (x < 2.42) s.cylinder(x, 0, z, 0.055, 0.1, i % 2 ? '#22242b' : T.biel, {sides: 8, top: '#33363f'})
  }
  // Szachownica na starcie i brama
  const mz = cz + r
  for (let i = 0; i < 2; i++)
    for (let k = 0; k < 8; k++) patch(s, -0.2 + i * 0.075, mz - 0.2625 + k * 0.075, 0.075, 0.075, (i + k) % 2 ? '#1c1d22' : T.biel, 3)
  for (const m of [-1, 1]) s.box(-0.16, 0, mz + m * 0.44, 0.07, 0.72, 0.07, T.stal)
  s.box(-0.16, 0.66, mz, 0.1, 0.2, 1.0, b, {bottom: true})
  for (const t of [Math.PI / 2, -Math.PI / 2]) {
    const q = wall(-0.16 + Math.sign(t) * 0.05, mz, t)
    sign(s, q, 'META', 0, 0.76, 0.12, null, T.biel, {neon: 1})
    pasy(s, q, 0, 0.66, 1, 0.025, 20, T.biel, '#cf3a2e')
  }
  // Rzędy startowe i wyścig: samochody stoją w pędzie, bo tor jest owalny
  for (let i = 0; i < 6; i++) {
    const [x, z] = [-0.5 - i * 0.24, mz + (i % 2 ? 0.13 : -0.13)]
    patch(s, x + 0.2, z, 0.012, 0.17, T.biel, 3)
  }
  for (const [i, [t, o]] of (
    [
      [0.02, 0.1],
      [0.11, -0.08],
      [0.235, 0.12],
      [0.33, 0],
      [0.52, 0.1],
      [0.6, -0.1],
      [0.79, 0.05],
      [0.9, -0.08]
    ] as const
  ).entries()) {
    const [x, z, k] = tor(t, o)
    s.add(bolid(nth(['#cf2f28', '#2f6fc0', '#f0bf2a', '#f4f1e8', '#3f9a5a', '#e5822c'], i + v)), x, 0.02, z + cz, k)
  }
  // W środku: zwycięzca kręci bączki, dym się ściele
  const [bx, bz] = [-0.36, cz - 0.02]
  placka(s, bx, bz, 0.48, '#5d606b', {n: 16, y: 0.0155})
  okrag(s, bx, bz, 0.25, 0.05, '#2a2b30', {n: 16, y: 0.018})
  const baczek = new Shape()
  baczek.add(bolid(a, '1'), 0, 0, 0.25, 0.35)
  baczek.as({season: 'czysty'}, q => {
    for (let i = 0; i < 6; i++) {
      const t = -1.9 - i * 0.3
      q.ico(Math.cos(t) * 0.27, 0.04 + i * 0.014, -Math.sin(t) * 0.27, 0.05 + i * 0.012, ['#eceae6', '#dcdad6'], {seed: i, jag: 0.15})
    }
  })
  spin(s, {shape: baczek, x: bx, y: 0.018, z: bz, axis: 'y', spins: 210})
  // Podium
  for (const [i, [x, h]] of (
    [
      [0.52, 0.2],
      [0.34, 0.14],
      [0.7, 0.1]
    ] as const
  ).entries()) {
    s.box(x, 0, bz - 0.16, 0.17, h, 0.17, i ? T.biel : ZLOTO)
    sign(s, wall(x, bz - 0.075, 0), String(i + 1), 0, h / 2 + 0.01, 0.08, null, i ? '#33363f' : T.biel, {neon: 0.2})
    ktos(s, x, bz - 0.16, i * 2, {h: 0.27, y: h, color: nth([a, '#f0bf2a', '#3f9a5a'], i)})
  }
  s.lathe(
    0.52,
    0.46,
    bz - 0.13,
    [
      [0.02, 0],
      [0.012, 0.03],
      [0.045, 0.06],
      [0.05, 0.11]
    ],
    ZLOTO,
    8
  )
  for (let i = 0; i < 5; i++) ktos(s, 0.36 + i * 0.12, bz + 0.18 + (i % 2) * 0.05, i + 3, {h: 0.27, turn: Math.PI})
  // Trybuna główna i padok od ulicy
  const tz = 1.36
  trybuna(s, -0.7, tz + 0.04, Math.PI, 2.5, 4, [a, v ? b : '#f4f1e8'], {full: 0.62, gap: 0.165, step: 0.15, up: 0.11})
  shell(s, -0.7, 0, tz + 0.7, 2.5, 0.62, 0.08, '#d3cdc0')
  sign(s, wall(-0.7, tz + 0.74, 0), 'TOR WYŚCIGOWY', 0, 0.36, 0.24, null, a, {neon: 0.8})
  for (const x of [-1.9, -1.1, -0.3, 0.5]) s.box(x, 0.5, tz + 0.72, 0.05, 0.62, 0.05, T.stal)
  s.quad([-2.0, 1.12, tz + 0.8], [0.6, 1.12, tz + 0.8], [0.6, 0.98, tz], [-2.0, 0.98, tz], T.biel).quad(
    [-2.0, 0.95, tz],
    [0.6, 0.95, tz],
    [0.6, 1.09, tz + 0.8],
    [-2.0, 1.09, tz + 0.8],
    '#8a929c'
  )
  s.quad([-2.0, 1.06, tz + 0.8], [0.6, 1.06, tz + 0.8], [0.6, 1.12, tz + 0.8], [-2.0, 1.12, tz + 0.8], a)
  // Garaże i wieża kontroli
  const gx = 1.42
  for (let i = 0; i < 4; i++) {
    const x = gx - 0.54 + i * 0.36
    shell(s, x, 0, 1.6, 0.35, 0.36, 0.4, i % 2 ? T.biel : a)
    s.as({season: 'czysty'}, q => plate(q, wall(x, 1.4, Math.PI), 0, 0, 0.28, 0.28, '#2a2c34', 0.004, 0.9))
    s.as({season: 'czysty'}, q => plate(q, wall(x, 1.8, 0), 0, 0.12, 0.2, 0.14, T.szyba, 0.004, 0.9))
  }
  s.box(gx, 0.36, 1.6, 1.5, 0.04, 0.5, '#33363f', {bottom: true})
  const wx = 2.1
  s.cylinder(wx, 0, 1.2, 0.13, 0.95, T.biel, {sides: 10})
  for (let i = 0; i < 4; i++) s.cylinder(wx, 0.12 + i * 0.2, 1.2, 0.134, 0.09, i % 2 ? T.biel : a, {sides: 10})
  s.cylinder(wx, 0.95, 1.2, 0.2, 0.05, '#33363f', {sides: 10, r2: 0.27})
  glass(s, q => {
    for (let i = 0; i < 10; i++) {
      const t = ((i + 0.5) / 10) * TAU
      plate(q, wall(wx + Math.sin(t) * 0.245, 1.2 + Math.cos(t) * 0.245, t), 0, 1.0, 0.15, 0.16, '#9cd0e4', 0, 1)
    }
  })
  s.cylinder(wx, 1.16, 1.2, 0.3, 0.05, a, {sides: 10})
  s.box(wx, 1.21, 1.2, 0.02, 0.4, 0.02, T.stal)
  const flaga = new Shape().look({season: 'czysty'})
  for (let i = 0; i < 4; i++)
    for (let k = 0; k < 3; k++)
      for (const back of [0, Math.PI])
        plate(flaga, wall(0.045 + i * 0.075, back ? -0.003 : 0.003, back), 0, k * 0.065, 0.075, 0.065, (i + k) % 2 ? '#1c1d22' : T.biel, 0)
  spin(s, {shape: flaga, x: wx, y: 1.4, z: 1.2, axis: 'y', spins: 34})
  // Serwis: cztery opony w dwie sekundy, piąta w kanapce
  s.add(bolid('#f0bf2a', '5'), 1.1, 0.02, 1.16, 0)
  for (let i = 0; i < 5; i++) ktos(s, 0.86 + i * 0.13, 1.16 + (i % 2 ? 0.2 : -0.2), i * 2, {h: 0.25, color: a, turn: i % 2 ? Math.PI : 0})
  for (let i = 0; i < 3; i++) s.cylinder(1.62, i * 0.05, 1.12, 0.055, 0.045, '#1c1d22', {sides: 9})
  // Parking kibiców i okolica
  patch(s, 0, 2.28, 4.6, 0.34, '#8d9099', 1)
  for (const [i, x] of [-2.0, -1.3, 0.16, 0.86, 1.9].entries()) parked(s, x, 2.28, i % 2 ? 0 : Math.PI, nth([0, 9, 24, 27, 14], i + v), 0.9)
  for (const [x, z, k] of [
    [-2.24, -2.2, 3],
    [2.22, -2.24, 5],
    [-2.26, 1.02, 6],
    [0.2, -2.3, 2]
  ] as const)
    tree(s, x, z, 0.8, k)
  for (const [x, z, t] of [
    [-2.2, -1.56, 0.8],
    [2.24, -1.56, -0.8],
    [-2.3, 0.62, 1.9],
    [0.86, 1.1, Math.PI]
  ] as const)
    jupiter(s, x, z, 1.35, t, 0.32)
  return shine(
    shine(shine(shine(s, -1, cz, 2.2, '#f2f6ff', 1), 1, cz, 2.2, '#f2f6ff', 1), -0.7, 2, 1.6, '#ffe0b0', 0.7),
    1.4,
    1.5,
    1.2,
    '#ffe9c8',
    0.7
  )
})

/** Stadion miejski: misa z tysiącami głów, dach na masztach i fala, która okrąża trybuny */
export const stadionwielki = variants(3, (v, random) => {
  const s = new Shape()
  const [a, b, neonik] = nth(
    [
      ['#cf2f38', '#f4f1e8', '#ff5a5a'],
      ['#2f5fb0', '#f4f1e8', '#6ab0ff'],
      ['#2f8a4a', '#f0c02a', '#7aff9a']
    ] as const,
    v
  )
  paving(s, 0, 0, 3.99, 3.99, 0.5, '#b5b4b0', 0)
  // Misa: rzędy wokół murawy, prostokąt z zaokrąglonymi rogami
  const N = 40
  const obrys = (i: number, k: number): readonly [number, number] => {
    const t = ((i + 0.5) / N) * TAU
    const [c, e] = [Math.cos(t), Math.sin(t)]
    const q = 3.4
    const r = 1 / (Math.abs(c) ** q + Math.abs(e) ** q) ** (1 / q)
    return [c * r * (1.0 + k), -e * r * (0.78 + k)]
  }
  const rows = 6
  const p = (i: number, k: number, y: number): Vec => {
    const [x, z] = obrys(i, k)
    return [x, y, z - 0.06]
  }
  for (let r = 0; r < rows; r++) {
    const [k0, k1] = [r * 0.105, (r + 1) * 0.105]
    const y = 0.12 + r * 0.11
    for (let i = 0; i < N; i++) {
      const sektor = Math.floor(i / 5) % 2 ? a : shade(a, 0.86)
      s.quad(p(i, k0, y), p(i, k1, y), p(i + 1, k1, y), p(i + 1, k0, y), i % 5 ? sektor : '#d3cdc0')
      s.quad(p(i + 1, k0, y - 0.11), p(i, k0, y - 0.11), p(i, k0, y), p(i + 1, k0, y), shade(sektor, 0.7))
    }
  }
  // Kibice: bryłki w barwach, w jednym sektorze układają pasy
  for (let r = 0; r < rows; r++)
    for (let i = 0; i < N * 2; i++) {
      if (Math.floor(i / 2) % 5 === 0 || random() < 0.45) continue
      const at = i / 2
      const [q0, q1] = [obrys(Math.floor(at), (r + 0.5) * 0.105), obrys(Math.floor(at) + 1, (r + 0.5) * 0.105)]
      const t = (i % 2) * 0.5 + 0.25
      const [x, z] = [q0[0] + (q1[0] - q0[0]) * t, q0[1] + (q1[1] - q0[1]) * t]
      const y = 0.12 + r * 0.11
      s.box(
        x,
        y,
        z - 0.06,
        0.06,
        0.1,
        0.06,
        Math.floor(at) > 26 && Math.floor(at) < 34 ? (r % 2 ? a : b) : nth([a, b, a, '#33363f'], i * 3 + r)
      )
    }
  // Elewacja z żeber i świecąca wstęga
  const kz = rows * 0.105
  const top = 0.12 + (rows - 1) * 0.11 + 0.12
  for (let i = 0; i < N; i++) {
    s.quad(p(i, kz, 0), p(i + 1, kz, 0), p(i + 1, kz + 0.06, top), p(i, kz + 0.06, top), i % 2 ? '#e6e3da' : '#d9d5ca')
    s.quad(p(i + 1, kz, 0.6), p(i, kz, 0.6), p(i, kz + 0.06, top), p(i + 1, kz + 0.06, top), '#c4beb2')
    s.as({neon: 0.9}, q =>
      q.quad(
        p(i, kz + 0.012, 0.07),
        p(i + 1, kz + 0.012, 0.07),
        p(i + 1, kz + 0.018, 0.15),
        p(i, kz + 0.018, 0.15),
        i % 2 ? neonik : shade(neonik, 0.85)
      )
    )
    if (i % 2 === 0)
      s.quad(
        p(i, kz + 0.012, 0.22),
        p(i + 1, kz + 0.012, 0.22),
        p(i + 1, kz + 0.05, top - 0.06),
        p(i, kz + 0.05, top - 0.06),
        i % 4 ? a : b
      )
  }
  // Dach: pierścień żagli zawieszony na masztach
  for (let i = 0; i < N; i++) {
    const hi = (q: number): number => 1.18 + (q % 5 === 0 ? 0.07 : 0)
    const [o0, o1, i1, i0] = [p(i, kz + 0.07, hi(i)), p(i + 1, kz + 0.07, hi(i + 1)), p(i + 1, 0.2, 1.06), p(i, 0.2, 1.06)]
    s.quad(i0, o0, o1, i1, i % 2 ? '#f4f3ee' : '#e6e5df').quad(i1, o1, o0, i0, '#b9b7b0')
  }
  for (let i = 0; i < N; i += 5) {
    const [x, z] = obrys(i, kz + 0.075)
    const zz = z - 0.06
    s.box(x, 0, zz, 0.05, 1.62, 0.05, T.biel)
    const m = p(i, 0.24, 1.07)
    s.tube([[x, 1.6, zz], m], 0.009, '#c9ced3', {sides: 3})
    neon(s, q => q.ico(x, 1.65, zz, 0.035, neonik))
  }
  // Murawa
  s.as({season: 'odsniezany'}, q => {
    for (let i = 0; i < 9; i++) q.box(-0.72 + i * 0.18, 0, -0.06, 0.18, 0.02, 1.08, i % 2 ? '#5fa044' : '#6fb04f')
  })
  const lin = (x: number, z: number, w: number, d: number): Shape =>
    s.as({season: 'odsniezany'}, q => q.box(x, 0.02, z - 0.06, w, 0.002, d, T.biel))
  for (const m of [-1, 1]) {
    lin(0, m * 0.5, 1.5, 0.014)
    lin(m * 0.75, 0, 0.014, 1.0)
    lin(m * 0.6, 0.2, 0.3, 0.012)
    lin(m * 0.6, -0.2, 0.3, 0.012)
    lin(m * 0.45, 0, 0.012, 0.4)
    bramka(s, m * 0.76, -0.06, -m, 0.26, 0.15)
  }
  lin(0, 0, 0.014, 1.0)
  okrag(s, 0, -0.06, 0.15, 0.013, T.biel, {n: 14, y: 0.0225})
  const mecz = new Shape()
  for (let i = 0; i < 9; i++) {
    const t = i * 0.8
    const q = 0.14 + ((i * 5) % 4) * 0.09
    mecz.add(biegacz(i % 2 ? a : '#f0f0ea', i, 0.17), Math.cos(t) * q, 0, -Math.sin(t) * q, t + Math.PI / 2)
  }
  spin(s, {shape: mecz, x: 0, y: 0.022, z: -0.06, axis: 'y', spins: 36})
  s.ico(0.02, 0.045, -0.04, 0.022, '#ffffff', {detail: 1})
  for (const m of [-1, 1]) ktos(s, m * 0.7, -0.06, m + 2, {h: 0.17, y: 0.02, color: '#f0d23a', turn: (-m * Math.PI) / 2})
  // Telebimy nad narożnikami
  tablica(s, 0, -1.12, 1.16, nth(['3:0', '2:2', '1:0'], v), 0.2)
  // Wejście, kasy, kibice z trąbką i puchar
  const fz = 1.42
  s.box(0, 0, fz, 0.92, 0.56, 0.3, a, {top: shade(a, 1.1)})
  const f = wall(0, fz + 0.15, 0)
  for (const x of [-0.26, 0, 0.26]) s.as({season: 'czysty'}, q => plate(q, f, x, 0, 0.18, 0.34, '#2a2c34', 0.004, 0.8))
  sign(s, f, 'STADION', 0, 0.45, 0.14, null, T.biel, {neon: 1})
  s.cylinder(-0.98, 0, 1.7, 0.16, 0.08, '#8f9298', {sides: 12})
  const puchar = new Shape()
  puchar.as({gloss: 0.8, neon: 0.15}, q => {
    q.lathe(
      0,
      0,
      0,
      [
        [0.1, 0],
        [0.09, 0.05],
        [0.03, 0.09],
        [0.03, 0.16],
        [0.12, 0.24],
        [0.15, 0.42],
        [0.13, 0.42],
        [0.05, 0.28],
        [0, 0.26]
      ],
      ZLOTO,
      12
    )
    for (const m of [-1, 1])
      q.tube(
        [
          [m * 0.13, 0.38, 0],
          [m * 0.22, 0.36, 0],
          [m * 0.2, 0.26, 0],
          [m * 0.1, 0.24, 0]
        ],
        0.014,
        ZLOTO,
        {sides: 5}
      )
  })
  spin(s, {shape: puchar, x: -0.98, y: 0.08, z: 1.7, axis: 'y', spins: 28})
  for (let i = 0; i < 9; i++)
    ktos(s, -0.56 + i * 0.16, 1.74 + (i % 3) * 0.07, i, {h: 0.27, turn: Math.PI + (i % 3) * 0.2 - 0.2, color: i % 3 ? a : b})
  kolejka(
    s,
    [
      [1.0, 1.72],
      [1.72, 1.74]
    ],
    0.15,
    v,
    0.27
  )
  shell(s, 0.86, 0, 1.56, 0.24, 0.32, 0.2, T.biel)
  s.box(0.86, 0.32, 1.56, 0.3, 0.03, 0.26, a, {bottom: true})
  sign(s, wall(0.86, 1.66, 0), 'BILETY', 0, 0.255, 0.05, null, a, {neon: 0.8})
  for (const [x, z, k] of [
    [-1.76, 1.76, 3],
    [1.78, -1.78, 5],
    [-1.78, -1.78, 7]
  ] as const)
    tree(s, x, z, 0.72, k)
  flagpole(s, -0.56, 1.62, 1, 0, [b, a])
  flagpole(s, 0.56, 1.62, 1, 0, [a, b])
  hedge(s, -1.9, 1.2, -1.9, 1.56, 0.14, 0.08)
  return shine(shine(shine(s, -0.5, 0, 2.4, '#f2f8ff', 1.3), 0.5, 0, 2.4, '#f2f8ff', 1.3), 0, 1.75, 1.5, neonik, 0.7)
})
