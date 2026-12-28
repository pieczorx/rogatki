import {Shape, shade, type Vec} from '../../../kit.ts'
import {
  ac,
  balcony,
  bench,
  chimney,
  door,
  dormer,
  figure,
  flatRoof,
  flowers,
  gableRoof,
  globe,
  lawn,
  letters,
  neon,
  nth,
  pane,
  panes,
  parked,
  patch,
  paving,
  plate,
  shell,
  shine,
  sign,
  slab,
  T,
  table,
  thuja,
  tree,
  wall,
  wallOf
} from '../../miasto/klocki.ts'
import {beam, stick, turned} from '../../tools.ts'
import {koza, odmiany, palma, pionowy, szczapy} from '../czesci.ts'
import {czesc, gwiazda, kolejka, ognisko, smuzka, wycinanka, zarowki} from './klocki.ts'

// Noclegi: od piętrowego łóżka na dachu do hotelu z połową gwiazdki. Front na +Z.

const {PI, cos, sin} = Math

/** Hostel: łóżko piętrowe na dachu, bo w środku się nie zmieściło */
export const hostel = odmiany(3, (s, v, random) => {
  const [mur, a] = nth(
    [
      ['#e8a23f', '#2f6f7a'],
      ['#5fa8a0', '#c9483a'],
      ['#c97a9a', '#3a4a7a']
    ] as const,
    v
  )
  paving(s, 0, 0, 0.99, 0.99, 0.25, '#bdb6a8')
  const [w, d, h, z] = [0.82, 0.56, 1.3, -0.18]
  shell(s, 0, 0, z, w, h, d, mur)
  const f = wallOf(0, z, w, d, 0)
  door(s, f, 0.24, a, {wide: 0.2, h: 0.42, frame: '#f7f3ea', lamp: true})
  panes(s, f, [-0.22], [0.16], 0.3, 0.2, random, {frame: '#f7f3ea', bars: [2, 0], lit: 1})
  panes(s, f, [-0.27, 0, 0.27], [0.6, 0.96], 0.15, 0.2, random, {frame: '#f7f3ea', bars: [1, 1]})
  for (const k of [1, 2, 3] as const)
    panes(s, wallOf(0, z, w, d, k), k === 2 ? [-0.24, 0.24] : [0], [0.18, 0.6, 0.96], 0.15, 0.2, random, {frame: '#f7f3ea'})
  sign(s, f, 'HOSTEL', 0, 0.5, 0.075, a, '#fff6da', {neon: 1, wide: w, deep: 0.03})
  flatRoof(s, 0, h, z, w, d, a, {h: 0.06})
  // Łóżko piętrowe i ktoś, kto wylosował górę
  const b = czesc()
  for (const x of [-0.31, 0.31]) for (const k of [-0.13, 0.13]) b.box(x, 0, k, 0.036, 0.56, 0.036, '#b98a50')
  for (const [i, y] of [0.08, 0.34].entries()) {
    b.box(0, y, 0, 0.62, 0.03, 0.27, '#a8753f', {bottom: true}).box(0, y + 0.03, 0, 0.58, 0.05, 0.25, '#f7f5ee')
    b.box(0.08, y + 0.05, 0, 0.42, 0.055, 0.262, i ? '#d8453a' : '#3f7fb0', {taper: 0.97}).box(
      -0.21,
      y + 0.08,
      0,
      0.12,
      0.045,
      0.19,
      '#ffffff',
      {taper: 0.85}
    )
    b.ico(-0.2, y + 0.14, 0, 0.052, '#e8b48a', {detail: 1}).ico(-0.225, y + 0.155, 0, 0.05, i ? '#33343c' : '#c98a3f')
  }
  for (const k of [0.16, 0.28, 0.4]) b.box(0.31, k, 0.16, 0.1, 0.016, 0.016, '#b98a50', {bottom: true})
  for (const x of [0.265, 0.355]) b.box(x, 0, 0.16, 0.018, 0.52, 0.018, '#b98a50')
  s.add(b, 0, h + 0.012, z + 0.02)
  const zzz = wall(-0.08, z + 0.1, 0)
  neon(s, q => letters(letters(q, zzz, 'Z', -0.02, h + 0.72, 0.08, a, {bold: 1.6}), zzz, 'Z', 0.1, h + 0.84, 0.11, a, {bold: 1.6}))
  // Plecaki przed wejściem i mapa, której nikt nie umie złożyć
  for (const [i, x] of [-0.36, -0.2, 0.02].entries()) {
    figure(s, x, 0.3 + (i % 2) * 0.06, 0.33, nth(['#6fa53c', '#e8875a', '#5f9ac0'], i + v), {
      hair: nth(['#c98a3f', '#33343c', '#5a3f2c'], i)
    })
    s.bevel(x, 0.13, 0.24 + (i % 2) * 0.06, 0.12, 0.18, 0.07, nth(['#d8453a', '#3f6f9a', '#e0a22c'], i), {r: 0.02, bottom: true}).barrel(
      x,
      0.33,
      0.24 + (i % 2) * 0.06,
      0.028,
      0.13,
      '#8f9aa5',
      {sides: 6}
    )
  }
  s.box(0.42, 0, 0.32, 0.05, 0.14, 0.2, '#8f9aa5')
  for (const k of [0.26, 0.38]) s.barrel(0.33, 0.07, k, 0.065, 0.014, '#23242b', {along: 'x', sides: 9})
  return void shine(s, 0.1, 0.3, 1.1, '#ffd8a0', 0.9)
})

/** Motel: szyld z daleka obiecuje, zasłony z bliska wyjaśniają */
export const motel = odmiany(2, (s, v, random) => {
  const [mur, a, c] = v ? ['#e8d8c0', '#2f7a86', '#5fe8ff'] : ['#f0d9c4', '#c9483a', '#ff6ab0']
  paving(s, 0, 0, 1.99, 1.99, 0.5, '#6a6d78')
  // Dwa piętra w literę L, galeria i rząd drzwi
  const [z, w, d, h] = [-0.66, 1.86, 0.5, 0.94]
  shell(s, 0, 0, z, w, h, d, mur)
  const f = wallOf(0, z, w, d, 0)
  for (const y of [0, 0.47])
    for (let i = 0; i < 5; i++) {
      const x = -0.74 + i * 0.37
      door(s, f, x - 0.08, nth([a, shade(a, 1.15)], i), {wide: 0.14, h: 0.34, y, step: false, pane: false})
      pane(s, f, x + 0.09, y + 0.12, 0.14, 0.16, random, {frame: '#f7f3ea', lit: 0.65})
      letters(s, f, String((y ? 21 : 11) + i), x - 0.08, y + 0.28, 0.045, '#fff6da', {out: 0.018})
    }
  slab(s, f, 0, 0.43, w, 0.03, 0.2, '#d8d2c4')
  slab(s, f, 0, 0.58, w, 0.018, 0.018, a, {from: 0.18})
  for (let i = 0; i <= 26; i++) plate(s, f, -w / 2 + 0.01 + i * 0.0707, 0.46, 0.012, 0.12, a, 0.196)
  for (const x of [-0.9, -0.3, 0.3, 0.9]) s.box(x, 0, z + d / 2 + 0.19, 0.03, h, 0.03, '#f7f3ea')
  s.box(0, h, z + 0.1, w + 0.08, 0.05, d + 0.28, a, {top: '#a9a49c', bottom: true})
  ac(s, -0.5, h + 0.05, z, 0.2)
  ac(s, 0.4, h + 0.05, z, 0.2)
  // Schody na galerię
  for (let i = 0; i < 9; i++) s.box(0.92 - i * 0.045, i * 0.05, z + d / 2 + 0.29, 0.05, 0.03, 0.15, '#d8d2c4', {bottom: true})
  // Szyld na dwóch słupach: strzałka z żarówek
  const [sx, sz] = [-0.62, 0.55]
  for (const m of [-0.16, 0.16]) s.box(sx + m, 0, sz, 0.045, 1.5, 0.045, '#8f9aa5')
  const g = wall(sx, sz + 0.05, 0)
  const tyl = wall(sx, sz - 0.05, PI)
  s.box(sx, 0.98, sz, 0.66, 0.3, 0.1, a, {bottom: true}).box(sx, 0.76, sz, 0.46, 0.18, 0.08, '#fff6da', {bottom: true})
  neon(s, q => {
    letters(letters(q, g, 'MOTEL', 0, 1.13, 0.13, c, {out: 0.008, bold: 1.5}), tyl, 'MOTEL', 0, 1.13, 0.13, c, {out: 0.008, bold: 1.5})
    letters(q, wall(sx, sz + 0.04, 0), 'WOLNE', 0, 0.85, 0.07, '#d8342a', {out: 0.008})
    for (let i = 0; i < 9; i++) q.box(sx - 0.29 + i * 0.0725, 1.285, sz + 0.03, 0.03, 0.03, 0.03, i % 2 ? '#fff3c8' : '#ffb04a')
  })
  const strzala = wycinanka(
    [
      [-0.4, 0.05],
      [-0.4, -0.02],
      [0.1, -0.02],
      [0.1, -0.12],
      [0.3, 0.03],
      [0.1, 0.18],
      [0.1, 0.08],
      [-0.33, 0.08]
    ],
    0.05,
    '#f0bf2a',
    '#c98a1a',
    {neon: 0.5}
  )
  s.add(turned(strzala, 0, 0, -0.35), sx + 0.12, 1.42, sz)
  // Auta przed pokojami i automat z lodem
  parked(s, 0.05, 0.22, 0, v)
  parked(s, 0.62, 0.22, 0, 2 + v)
  parked(s, 0.5, 0.78, PI / 2, 8)
  for (const x of [-0.24, 0.34, 0.92]) s.as({season: 'odsniezany'}, q => q.box(x, 0, 0.1, 0.02, 0.006, 0.44, '#f2eee4'))
  s.box(-0.88, 0, -0.18, 0.12, 0.3, 0.14, '#5fb0d8')
  neon(s, q => plate(q, wall(-0.88, -0.108, 0), 0, 0.12, 0.09, 0.14, '#d4f2ff', 0.004))
  palma(s, -0.74, 0.8, 0.8, v)
  figure(s, -0.2, 0.62, 0.33, '#8c6bb8', {hair: '#c98a3f'})
  figure(s, -0.12, -0.24, 0.33, '#f0bf2a', {y: 0.46, hair: '#33343c'})
  shine(s, sx, sz + 0.2, 1.3, c, 1)
  shine(s, 0.2, -0.1, 1.3, '#ffcf8a', 0.7)
})

/** Pensjonat U Haliny: gospodyni w oknie, firanki pod linijkę */
export const pensjonat = odmiany(2, (s, v, random) => {
  const [mur, dach, a] = v ? ['#f2dcb0', '#7a4438', '#3f7a4f'] : ['#d8e2d4', '#b8553a', '#a83a4a']
  lawn(s, 0, 0, 1.99, 1.99, '#8ab04a')
  patch(s, 0, 0.62, 0.3, 0.74, T.sciezka, 1)
  const [w, d, h, z] = [1.3, 0.9, 1.05, -0.28]
  shell(s, 0, 0, z, w, h, d, mur)
  s.box(0, 0, z, w + 0.04, 0.09, d + 0.04, '#a59d90')
  const f = wallOf(0, z, w, d, 0)
  door(s, f, 0, a, {wide: 0.24, h: 0.44, y: 0.08, frame: '#f7f3ea', roof: dach, lamp: true})
  const okno = {frame: '#f7f3ea', bars: [1, 1], shutters: a, flowers: true} as const
  panes(s, f, [-0.42, 0.42], [0.2, 0.68], 0.19, 0.24, random, okno)
  panes(s, f, [0], [0.68], 0.19, 0.24, random, {...okno, lit: 1})
  for (const k of [1, 3] as const)
    panes(s, wallOf(0, z, w, d, k), [-0.22, 0.22], [0.2, 0.68], 0.17, 0.24, random, {frame: '#f7f3ea', bars: [1, 1]})
  panes(s, wallOf(0, z, w, d, 2), [-0.42, 0, 0.42], [0.2, 0.68], 0.17, 0.24, random, {frame: '#f7f3ea'})
  gableRoof(s, 0, h, z, w, 0.62, d, dach, {wall: mur, eave: 0.1, verge: 0.08})
  for (const x of [-0.36, 0.36]) dormer(s, x, h + 0.08, z + d / 2 - 0.05, 0.26, 0.26, 0.4, mur, dach, random)
  chimney(s, 0.3, h + 0.42, z - 0.1, 0.34)
  smuzka(s, 0.3, h + 0.83, z - 0.1, 0.26, '#f2efe8', 0.024)
  // Halina na balkonie z lornetką
  balcony(s, f, 0, 0.64, 0.36, a, {deep: 0.14, h: 0.12})
  figure(s, 0, z + d / 2 + 0.09, 0.33, '#e8a0b4', {y: 0.64, hair: '#cfd0cc'})
  for (const m of [-0.022, 0.022]) s.barrel(m, 0.915, z + d / 2 + 0.16, 0.016, 0.06, '#23242b', {along: 'z', sides: 6})
  // Tabliczka z regulaminem dłuższym od pobytu
  for (const m of [-0.27, 0.27]) s.box(-0.6 + m, 0, 0.72, 0.025, 0.5, 0.025, T.drewnoC)
  sign(s, wall(-0.6, 0.72, 0), 'U HALINY', 0, 0.42, 0.085, '#f7f3ea', a, {neon: 0.4, deep: 0.03, wide: 0.66})
  slab(s, wall(-0.6, 0.72, 0), 0, 0.12, 0.46, 0.18, 0.02, '#f7f3ea')
  for (let i = 0; i < 6; i++)
    plate(s, wall(-0.6, 0.72, 0), (i % 3) * -0.02, 0.145 + i * 0.024, 0.36 - (i % 3) * 0.05, 0.008, '#5a5248', 0.024)
  flowers(s, 0.42, 0.34, 0.6, 0.16, v + 1)
  flowers(s, -0.42, 0.34, 0.6, 0.16, v + 5)
  table(s, 0.6, 0.72, T.biel)
  figure(s, 0.45, 0.72, 0.28, '#5f9ac0', {y: 0.04})
  s.cylinder(0.6, 0.11, 0.72, 0.03, 0.05, '#f7f3ea', {sides: 7, top: '#a8602a'})
  s.add(
    new Shape()
      .box(0, 0, 0, 0.05, 0.06, 0.1, '#e89a4a')
      .ico(0, 0.09, 0.05, 0.035, '#e89a4a')
      .tube(
        [
          [0, 0.05, -0.05],
          [0.02, 0.13, -0.09]
        ],
        0.009,
        '#e89a4a',
        {sides: 3}
      ),
    0.16,
    0,
    0.5,
    0.8
  )
  tree(s, 0.8, -0.72, 0.85, v + 2)
  tree(s, -0.82, -0.7, 0.7, v + 4, 'owoc')
  for (const x of [-0.2, 0.2]) thuja(s, x, 0.86, 0.4, v)
  shine(s, 0, 0.35, 1.3, '#ffd090', 0.9)
})

/** Schronisko: kamień, bale i kolejka po wrzątek */
export const schronisko = odmiany(2, (s, v, random) => {
  lawn(s, 0, 0, 1.99, 1.99, '#7f9f56')
  // Skała, na której stoi dom
  s.as({season: 'zwykly'}, q => {
    for (const [i, [x, z, r]] of (
      [
        [-0.72, -0.72, 0.36],
        [0.1, -0.84, 0.3],
        [0.8, -0.6, 0.34],
        [-0.86, -0.1, 0.2]
      ] as const
    ).entries())
      q.ico(x * 0.95, r * 0.3, z * 0.8, r, ['#8f8d8a', '#a39f98', '#7d7b7a'], {squash: 1.2, jag: 0.22, seed: i + v})
  })
  const [w, d, z, y0] = [1.36, 0.92, -0.12, 0.34]
  shell(s, 0, 0, z, w, y0, d, '#9a948c')
  for (let i = 0; i < 26; i++)
    plate(
      s,
      wallOf(0, z, w, d, i % 3 === 2 ? 1 : 0),
      -0.6 + ((i * 7) % 13) * 0.09 * (i % 3 === 2 ? 0.7 : 1),
      0.03 + ((i * 5) % 4) * 0.075,
      0.09,
      0.06,
      nth(['#aea89f', '#857f78', '#b8b2a8'], i),
      0.004
    )
  // Bale
  const h = 0.62
  const bal = ['#8a5a33', '#9c6a3e', '#7a4e2c'] as const
  shell(s, 0, y0, z, w - 0.02, h, d - 0.02, '#7a4e2c')
  for (let i = 0; i < 6; i++) {
    const y = y0 + 0.05 + i * 0.103
    for (const m of [-1, 1]) {
      s.barrel(0, y, z + (m * d) / 2 - m * 0.005, 0.054, w + 0.14, nth(bal, i), {along: 'x', sides: 6})
      s.barrel((m * w) / 2 - m * 0.005, y + 0.05, z, 0.054, d + 0.14, nth(bal, i + 1), {along: 'z', sides: 6})
    }
  }
  const f = wallOf(0, z, w + 0.09, d + 0.09, 0, y0)
  door(s, f, 0.02, '#5a3a22', {wide: 0.22, h: 0.42, frame: '#e8d8b4', step: false, lamp: true})
  panes(s, f, [-0.46, 0.46], [0.18], 0.24, 0.22, random, {frame: '#e8d8b4', bars: [1, 1], shutters: '#a83a2e', lit: 1})
  for (const k of [1, 3] as const)
    panes(s, wallOf(0, z, w + 0.09, d + 0.09, k, y0), [-0.2, 0.2], [0.18], 0.18, 0.22, random, {frame: '#e8d8b4', bars: [1, 1]})
  // Stromy dach do samej ziemi prawie
  gableRoof(s, 0, y0 + h, z, w + 0.06, 0.8, d + 0.04, v ? '#5a6a5a' : '#7a3f34', {wall: '#8a5a33', eave: 0.17, verge: 0.13, thick: 0.05})
  dormer(s, 0, y0 + h + 0.08, z + d / 2 - 0.02, 0.4, 0.32, 0.5, '#9c6a3e', v ? '#5a6a5a' : '#7a3f34', random)
  s.box(-0.4, y0 + h + 0.3, z - 0.16, 0.18, 0.62, 0.16, '#9a948c').box(-0.4, y0 + h + 0.92, z - 0.16, 0.22, 0.04, 0.2, '#7d7873')
  smuzka(s, -0.4, y0 + h + 0.98, z - 0.16, 0.34, '#f2efe8', 0.032)
  sign(s, wall(0, z + d / 2 + 0.2, 0), 'SCHRONISKO', 0, y0 + 0.54, 0.075, '#5a3a22', '#ffe6b0', {neon: 0.6, deep: 0.03})
  // Schody i taras
  for (let i = 0; i < 6; i++) s.box(0.02, 0, z + d / 2 + 0.1 + (5 - i) * 0.055, 0.36, (i + 1) * 0.056, 0.06, i % 2 ? '#aea89f' : '#9a948c')
  // Drogowskaz: wszędzie jest „tylko pół godziny”
  s.box(0.72, 0, 0.62, 0.035, 0.74, 0.035, T.drewnoC)
  for (const [i, [y, m, c]] of (
    [
      [0.6, 1, '#d8342a'],
      [0.48, -1, '#2f6fb0'],
      [0.36, 1, '#f0bf2a']
    ] as const
  ).entries()) {
    const deska = wycinanka(
      [
        [-0.12, -0.045],
        [0.14, -0.045],
        [0.2, 0],
        [0.14, 0.045],
        [-0.12, 0.045]
      ],
      0.02,
      '#d8b070'
    )
    s.add(turned(deska, 0, m > 0 ? 0.1 : PI - 0.2), 0.72 + m * 0.04, y, 0.64)
    s.as({season: 'czysty'}, q =>
      plate(q, wall(0.72 + m * 0.02, 0.652 + i * 0.001, 0), 0, y - 0.02, 0.05, 0.04, '#f7f5ee', 0.006).box(
        0.72 + m * 0.02,
        y - 0.006,
        0.66,
        0.05,
        0.014,
        0.003,
        c
      )
    )
  }
  // Stół z turystami, narty przy ścianie, koza przy plecaku
  s.box(-0.5, 0.11, 0.66, 0.5, 0.022, 0.15, T.drewno, {bottom: true})
  for (const m of [-0.2, 0.2]) s.box(-0.5 + m, 0, 0.66, 0.03, 0.11, 0.12, T.drewnoC)
  for (const m of [-0.14, 0.14]) s.box(-0.5, 0.055, 0.66 + m, 0.5, 0.018, 0.07, T.drewno, {bottom: true})
  for (const [i, [x, k]] of (
    [
      [-0.64, 0.53],
      [-0.44, 0.53],
      [-0.55, 0.8],
      [-0.36, 0.8]
    ] as const
  ).entries())
    figure(s, x, k, 0.28, nth(['#d8453a', '#f0bf2a', '#5f9ac0', '#6fa53c'], i + v), {y: 0.045, hair: nth(['#33343c', '#c98a3f'], i)})
  for (const x of [-0.6, -0.4]) s.cylinder(x, 0.132, 0.66, 0.022, 0.03, '#d8453a', {sides: 6, top: '#a8602a'})
  for (const [i, x] of [0.62, 0.67].entries())
    beam(s, [x, 0, 0.42], [x + 0.01, 0.62, 0.37], 0.03, 0.012, nth(['#d8453a', '#3f9fc7'], i + v), {caps: true})
  koza(s, 0.4, 0.01, 0.76, 2.5)
  s.bevel(0.24, 0, 0.8, 0.13, 0.17, 0.09, '#e0702a', {r: 0.02}).barrel(0.24, 0.19, 0.8, 0.028, 0.14, '#8f9aa5', {sides: 6})
  szczapy(s, 0.78, 0.22, 0.24, PI / 2)
  for (const [x, z2, t] of [
    [-0.86, 0.34, 0.9],
    [0.88, -0.2, 0.8],
    [-0.5, -0.86, 1.2],
    [0.5, -0.88, 1.05]
  ] as const)
    tree(s, x, z2, t, v + Math.round(x * 10), 'swierk')
  shine(s, 0, 0.5, 1.2, '#ffbf78', 0.9)
})

/** Glamping: dzwon z płótna, żyrandol i dywan na trawie */
export const glamping = odmiany(2, (s, v) => {
  lawn(s, 0, 0, 1.99, 1.99, '#86ab4a')
  const plotno = v ? '#e8dcc0' : '#f2ead6'
  const namiot = (x: number, z: number, r: number, turn: number, c: string): void => {
    const q = new Shape()
    q.as({season: 'odsniezany'}, p => p.cylinder(0, 0, 0, r * 1.28, 0.05, '#b98a50', {sides: 14, top: '#cfa268'}))
    const n = 12
    const at = (i: number, k: number, h: number): Vec => {
      const t = ((i - 0.5) / n) * PI * 2 - PI / 2
      return [cos(t) * k, 0.05 + h, -sin(t) * k]
    }
    const [h1, h2] = [r * 0.5, r * 1.75]
    for (let i = 0; i < n; i++) {
      const k = i % 2 ? shade(c, 0.95) : c
      // Front jest rozsunięty i widać ciepłe wnętrze
      if (i === 0) {
        q.as({season: 'czysty'}, p =>
          p
            .quad(at(i, r * 0.96, 0), at(i + 1, r * 0.96, 0), at(i + 1, r * 0.96, h1), at(i, r * 0.96, h1), '#ffbf78', 0.9)
            .tri(at(i, r * 0.96, h1), at(i + 1, r * 0.96, h1), at(0.5, r * 0.62, h1 * 1.75), '#ffbf78', 0.9)
        )
        for (const m of [0, 1])
          q.tri(at(m, r * 0.97, 0), at(m ? 0.62 : 0.38, r * 0.66, h1 * 1.7), at(m, r * 1.02, h1), nth(['#e8a03a', '#c95b6a'], v)).tri(
            at(m, r * 1.02, h1),
            at(m ? 0.62 : 0.38, r * 0.66, h1 * 1.7),
            at(m, r * 0.97, 0),
            nth(['#e8a03a', '#c95b6a'], v)
          )
      } else q.quad(at(i, r, 0), at(i + 1, r, 0), at(i + 1, r, h1), at(i, r, h1), k)
      const mid = r * 0.46
      if (i === 0) {
        q.tri(at(i, r * 1.05, h1 - 0.02), at(0.5, r * 0.6, h1 * 1.8), at(i, mid, h1 + (h2 - h1) * 0.45), k)
          .tri(at(0.5, r * 0.6, h1 * 1.8), at(i + 1, r * 1.05, h1 - 0.02), at(i + 1, mid, h1 + (h2 - h1) * 0.45), k)
          .tri(at(i, mid, h1 + (h2 - h1) * 0.45), at(0.5, r * 0.6, h1 * 1.8), at(i + 1, mid, h1 + (h2 - h1) * 0.45), k)
      } else
        q.quad(
          at(i, r * 1.05, h1 - 0.02),
          at(i + 1, r * 1.05, h1 - 0.02),
          at(i + 1, mid, h1 + (h2 - h1) * 0.45),
          at(i, mid, h1 + (h2 - h1) * 0.45),
          k
        )
      q.tri(at(i, mid, h1 + (h2 - h1) * 0.45), at(i + 1, mid, h1 + (h2 - h1) * 0.45), [0, 0.05 + h2, 0], shade(k, 1.04))
      if (i % 2) stick(q, at(i, r * 1.05, h1 - 0.02), [at(i, r * 1.36, 0)[0], 0.02, at(i, r * 1.36, 0)[2]], 0.005, '#8a7a5a')
    }
    q.box(0, 0.05 + h2 - 0.02, 0, 0.024, 0.12, 0.024, '#d9a93c')
    // Żyrandol świeci nad wejściem
    neon(q, p => {
      for (const m of [-0.05, 0, 0.05]) p.box(m, 0.05 + h1 * 1.15 - (m ? 0 : 0.03), r * 0.9, 0.026, 0.035, 0.026, '#fff0b0', {bottom: true})
    })
    s.add(q, x, 0, z, turn)
  }
  namiot(-0.42, -0.36, 0.42, 0.25, plotno)
  namiot(0.5, -0.5, 0.34, -0.3, shade(plotno, 0.94))
  // Dywan, sofa i wiaderko z szampanem na środku łąki
  s.as({season: 'odsniezany'}, q => {
    q.box(-0.2, 0.004, 0.5, 0.66, 0.012, 0.44, '#a8344a')
      .box(-0.2, 0.0045, 0.5, 0.56, 0.014, 0.34, '#d9a93c')
      .box(-0.2, 0.005, 0.5, 0.5, 0.016, 0.28, '#7a2438')
  })
  s.box(-0.2, 0.02, 0.36, 0.42, 0.09, 0.15, '#3f7a7a').box(-0.2, 0.11, 0.3, 0.42, 0.11, 0.05, '#3f7a7a')
  for (const m of [-0.2, 0.2]) s.box(-0.2 + m, 0.02, 0.36, 0.05, 0.14, 0.16, '#4f8f8f')
  figure(s, -0.28, 0.37, 0.27, '#f7f3ea', {y: 0.08, hair: '#33343c'})
  figure(s, -0.12, 0.37, 0.27, '#e8875a', {y: 0.08, hair: '#c98a3f'})
  s.as({gloss: 0.8, season: 'odsniezany'}, q =>
    q
      .cylinder(-0.42, 0.02, 0.58, 0.045, 0.08, '#c3ccd8', {sides: 8, r2: 0.055, top: '#e6f3f8'})
      .add(
        turned(
          new Shape().cylinder(0, 0, 0, 0.02, 0.1, '#3f6f45', {sides: 6}).cylinder(0, 0.1, 0, 0.009, 0.05, '#d9a93c', {sides: 6}),
          0,
          0,
          -0.35
        ),
        -0.42,
        0.06,
        0.58
      )
  )
  ognisko(s, 0.42, 0.42)
  figure(s, 0.66, 0.44, 0.33, '#6f93b8', {hair: '#5a3f2c'})
  stick(s, [0.63, 0.2, 0.46], [0.46, 0.17, 0.43], 0.006, T.drewnoC)
  bench(s, 0.42, 0.72, PI, T.drewnoJ)
  // Girlanda na słupkach
  const slupy: Vec[] = [
    [-0.86, 0.62, 0.28],
    [-0.5, 0.66, 0.84],
    [0.12, 0.66, 0.86],
    [0.78, 0.62, 0.3]
  ]
  for (const [x, y, z] of slupy) s.box(x, 0, z, 0.022, y, 0.022, T.drewnoC)
  for (let i = 0; i < 3; i++) zarowki(s, slupy[i]!, slupy[i + 1]!, 7, ['#ffd27a'])
  sign(s, wall(0.66, 0.86, 0), 'GLAMPING', 0, 0.2, 0.06, T.drewno, '#fff1c9', {neon: 0.5, deep: 0.02})
  for (const m of [-0.16, 0.16]) s.box(0.66 + m, 0, 0.85, 0.02, 0.17, 0.02, T.drewnoC)
  for (const [x, z, h] of [
    [-0.88, -0.86, 0.95],
    [0.05, -0.88, 0.8],
    [0.9, -0.05, 0.7]
  ] as const)
    tree(s, x, z, h, v + Math.round(x * 7))
  flowers(s, -0.8, 0.68, 0.22, 0.3, v + 2)
  shine(s, -0.35, 0.05, 1.1, '#ffbf78', 1)
})

/** Hotel miejski: trzy gwiazdki i pół, tę połówkę widać z drugiego końca miasta */
export const hotelmiejski = odmiany(2, (s, v, random) => {
  const [mur, a, c] = v ? ['#c9b8a0', '#2a3f5a', '#8ad0ff'] : ['#e6dcc6', '#7a2f3a', '#ffd27a']
  paving(s, 0, 0, 1.99, 1.99, 0.33, '#c2bbad')
  const [w, d, z] = [1.62, 1.12, -0.3]
  // Parter, wieża z ryzalitem i attyka
  shell(s, 0, 0, z, w + 0.1, 0.62, d + 0.1, shade(mur, 0.86))
  slab(s, wallOf(0, z, w + 0.1, d + 0.1, 0), 0, 0.6, w + 0.18, 0.05, 0.06, '#f2eee4')
  const [y, h] = [0.65, 2.66]
  shell(s, 0, y, z, w, h, d, mur)
  s.box(0, y - 0.03, z, w + 0.18, 0.03, d + 0.18, '#f2eee4', {bottom: true})
  const f = wallOf(0, z, w, d, 0, y)
  shell(s, 0, y, z + d / 2 + 0.06, 0.52, h + 0.16, 0.14, shade(mur, 1.08))
  const g = wall(0, z + d / 2 + 0.13, 0, y)
  for (let r = 0; r < 7; r++) {
    const oy = 0.1 + r * 0.37
    for (const x of [-0.66, -0.4, 0.4, 0.66]) pane(s, f, x, oy, 0.15, 0.24, random, {frame: '#f2eee4', lit: 0.7, sill: '#f2eee4'})
    for (const x of [-0.12, 0.12]) pane(s, g, x, oy, 0.16, 0.26, random, {frame: '#f2eee4', lit: 0.85, bars: [1, 0]})
    if (r % 2) for (const x of [-0.53, 0.53]) balcony(s, f, x, oy - 0.03, 0.46, a, {deep: 0.1, h: 0.1})
  }
  for (const k of [1, 3] as const)
    panes(
      s,
      wallOf(0, z, w, d, k, y),
      [-0.36, -0.12, 0.12, 0.36],
      Array.from({length: 7}, (_, i) => 0.1 + i * 0.37),
      0.13,
      0.24,
      random,
      {frame: '#f2eee4'}
    )
  panes(
    s,
    wallOf(0, z, w, d, 2, y),
    [-0.6, -0.36, -0.12, 0.12, 0.36, 0.6],
    Array.from({length: 7}, (_, i) => 0.1 + i * 0.37),
    0.13,
    0.24,
    random,
    {glass: '#5a7f98'}
  )
  s.box(0, y + h, z, w + 0.1, 0.05, d + 0.1, '#f2eee4', {bottom: true})
  flatRoof(s, 0, y + h + 0.05, z, w, d, a, {h: 0.1})
  // Gwiazdki: trzy całe, czwarta pęknięta w połowie
  const top = y + h + 0.16
  s.box(0, top, z + 0.42, 1.5, 0.05, 0.06, T.stal)
  for (let i = 0; i < 4; i++) {
    const x = -0.56 + i * 0.375
    const gw = czesc({neon: 0.5})
    const punkty = gwiazda(0.185)
    if (i < 3) gw.add(wycinanka(punkty, 0.07, '#ffc93a', '#c98a1a', {neon: 0.5}))
    else {
      gw.add(
        wycinanka(
          punkty.filter(([px]) => px < 0.02),
          0.07,
          '#ffc93a',
          '#c98a1a',
          {neon: 0.5}
        )
      )
    }
    s.box(x, top, z + 0.42, 0.024, 0.16, 0.024, T.stal)
    s.add(i === 3 ? turned(gw, 0, 0, 0.12) : gw, x, top + 0.28, z + 0.42)
  }
  // Drabina i ktoś, kto obiecał ją naprawić
  for (const m of [-0.04, 0.04]) stick(s, [0.68 + m, top - 0.1, z + 0.5], [0.66 + m, top + 0.32, z + 0.42], 0.009, T.drewno)
  for (let i = 0; i < 5; i++) s.box(0.675, top - 0.04 + i * 0.075, z + 0.49 - i * 0.015, 0.08, 0.01, 0.01, T.drewno)
  figure(s, 0.7, z + 0.36, 0.3, '#e07a2a', {y: top - 0.12, hair: '#f0bf2a'})
  s.box(-0.4, y + h + 0.06, z - 0.2, 0.5, 0.26, 0.4, shade(mur, 0.92), {top: '#8f8e95'})
  ac(s, 0.3, y + h + 0.06, z - 0.2, 0.24)
  pionowy(s, wall(-w / 2 + 0.02, z + d / 2 + 0.03, 0), 'HOTEL', -0.04, y + 1.95, 0.17, a, c)
  // Wejście: baldachim, dywan, boy z walizkami
  const front = z + (d + 0.1) / 2
  const e = wall(0, front, 0)
  s.as({season: 'czysty', gloss: 0.7}, q => plate(q, e, 0, 0.03, 1.5, 0.48, '#ffcf8a', 0.01, 1))
  for (let i = 0; i <= 8; i++) slab(s, e, -0.76 + i * 0.19, 0, 0.03, 0.55, 0.02, a, {bottom: false})
  door(s, e, 0, a, {wide: 0.3, h: 0.46, frame: '#d9a93c', step: false})
  for (const x of [-0.3, 0.3]) s.cylinder(x, 0, front + 0.4, 0.026, 0.52, '#d9a93c', {sides: 7})
  s.box(0, 0.5, front + 0.22, 0.76, 0.08, 0.46, a, {bottom: true, top: shade(a, 1.2)})
  neon(s, q => {
    for (let i = 0; i < 9; i++) q.box(-0.33 + i * 0.0825, 0.52, front + 0.457, 0.032, 0.032, 0.012, '#fff0c0', {bottom: true})
  })
  s.box(0, 0, front + 0.36, 0.28, 0.014, 0.7, '#a82438')
  figure(s, -0.22, front + 0.3, 0.34, '#a82438', {hair: '#a82438'})
  const wozek = new Shape().box(0, 0.05, 0, 0.2, 0.02, 0.12, '#d9a93c', {bottom: true})
  wozek
    .box(-0.05, 0.07, 0, 0.09, 0.12, 0.1, '#8a5a33')
    .box(0.05, 0.07, 0, 0.08, 0.09, 0.1, '#3f6f9a')
    .box(0.0, 0.18, 0, 0.12, 0.07, 0.09, '#c9574b')
  for (const m of [-0.09, 0.09]) wozek.box(m, 0.02, 0, 0.012, 0.36, 0.012, '#d9a93c')
  wozek.box(0, 0.38, 0, 0.19, 0.014, 0.014, '#d9a93c', {bottom: true})
  s.add(wozek, -0.42, 0, front + 0.34, 0.2)
  parked(s, 0.62, 0.72, PI, 3)
  figure(s, 0.24, front + 0.46, 0.33, '#e8c15a', {hair: '#33343c'})
  for (const x of [-0.72, 0.72]) {
    s.cylinder(x, 0, front + 0.12, 0.08, 0.12, '#f2eee4', {sides: 8, r2: 0.1, top: '#6b4a33'})
    s.as({season: 'igly'}, q => q.ico(x, 0.24, front + 0.12, 0.12, '#4f8f45', {detail: 1}))
  }
  for (const x of [-0.92, 0.92]) globe(s, x, 0.9, 0.55)
  kolejka(s, -0.75, 0.78, 2, v)
  shine(s, 0, 0.6, 1.6, c, 1)
})
