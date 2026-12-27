import {Shape, shade, type Vec} from '../../kit.ts'
import {variants} from '../tools.ts'
import {
  awning,
  beds,
  bench,
  bin,
  bush,
  door,
  fence,
  fenced,
  figure,
  flagpole,
  flatRoof,
  flowers,
  gableRoof,
  glass,
  globe,
  hedge,
  hipRoof,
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
  shedHouse,
  shell,
  shine,
  sign,
  slab,
  spin,
  spire,
  spread,
  T,
  table,
  tree,
  wall,
  wallOf
} from './klocki.ts'

// Rozrywka, sport i zieleń. Front na +Z.

const TAU = Math.PI * 2

/** Linia na boisku: cienki prostokąt tuż nad nawierzchnią */
const line = (s: Shape, x: number, z: number, w: number, d: number, color: string = T.biel): Shape => patch(s, x, z, w, d, color, 2)

/** Okrąg namalowany na ziemi */
function ring(s: Shape, x: number, z: number, r: number, t: number, color: string = T.biel, n = 14, from = 0, to = 1): void {
  const y = 0.0165
  s.as({season: 'odsniezany'}, q => {
    for (let i = 0; i < n; i++) {
      const [a, b] = [TAU * (from + ((to - from) * i) / n), TAU * (from + ((to - from) * (i + 1)) / n)]
      const p = (k: number, m: number): Vec => [x + Math.cos(k) * (r + m), y, z - Math.sin(k) * (r + m)]
      q.quad(p(a, -t / 2), p(a, t / 2), p(b, t / 2), p(b, -t / 2), color)
    }
  })
}

/** Jupiter: maszt z lampami, które widać aż z sąsiedniego powiatu */
function floodlight(s: Shape, x: number, z: number, h: number, turn: number): void {
  s.box(x, 0, z, 0.04, h, 0.04, T.stal)
  const w = wall(x, z, turn, h)
  slab(s, w, 0, -0.1, 0.3, 0.18, 0.03, T.stal)
  neon(s, q => {
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 2; j++) plate(q, w, -0.095 + i * 0.095, -0.08 + j * 0.075, 0.075, 0.06, '#fff6dc', 0.034)
  })
}

/** Park: staw z łabędziem, altana i alejka, na której wszyscy kiedyś całowali się po raz pierwszy */
export const park = variants(3, v => {
  const s = new Shape()
  lawn(s, 0, 0, 1.99, 1.99, '#86b849')
  const flip = v === 1 ? -1 : 1
  // Kręta alejka
  const path: [number, number][] = [
    [-0.98, 0.3],
    [-0.6, 0.36],
    [-0.25, 0.2],
    [0.05, 0.02],
    [0.4, -0.02],
    [0.72, -0.2],
    [0.98, -0.24]
  ]
  const cross: [number, number][] = [
    [0.1, 0.98],
    [0.06, 0.6],
    [0.08, 0.2],
    [0.02, -0.2],
    [-0.12, -0.6],
    [-0.1, -0.98]
  ]
  s.as({season: 'odsniezany'}, q => {
    for (const p of [path, cross]) {
      for (let i = 1; i < p.length; i++) {
        const [[x0, z0], [x1, z1]] = [p[i - 1]!, p[i]!]
        const l = Math.hypot(x1 - x0, z1 - z0)
        const [nx, nz] = [(-(z1 - z0) / l) * 0.095, ((x1 - x0) / l) * 0.095]
        const e: [number, number] = [((x1 - x0) / l) * 0.03, ((z1 - z0) / l) * 0.03]
        const y = 0.012 + (p === cross ? 0.002 : 0)
        const v4: [number, number, number][] = [
          [flip * (x0 + nx - e[0]), y, z0 + nz - e[1]],
          [flip * (x1 + nx + e[0]), y, z1 + nz + e[1]],
          [flip * (x1 - nx + e[0]), y, z1 - nz + e[1]],
          [flip * (x0 - nx - e[0]), y, z0 - nz - e[1]]
        ]
        for (const c of v4) c[0] = Math.max(-0.99, Math.min(0.99, c[0]))
        if (flip > 0) q.quad(v4[0]!, v4[1]!, v4[2]!, v4[3]!, T.sciezka)
        else q.quad(v4[3]!, v4[2]!, v4[1]!, v4[0]!, T.sciezka)
      }
    }
  })
  // Staw
  const [px, pz] = [-0.52 * flip, 0.7]
  const shore = (i: number, k: number): Vec => {
    const t = (i / 11) * TAU
    const r = (0.26 + 0.035 * Math.sin(t * 3 + 1)) * k
    return [px + Math.cos(t) * r * 1.35, 0.016, pz - Math.sin(t) * r * 0.86]
  }
  s.as({season: 'odsniezany'}, q => {
    for (let i = 0; i < 11; i++) q.tri([px, 0.016, pz], shore(i, 1.12), shore(i + 1, 1.12), '#cdb98a')
  })
  s.as({gloss: 0.95, season: 'czysty'}, q => {
    for (let i = 0; i < 11; i++) {
      const [a, b] = [shore(i, 1), shore(i + 1, 1)]
      q.tri([px, 0.022, pz], [a[0], 0.022, a[2]], [b[0], 0.022, b[2]], i % 2 ? '#4aa3b8' : '#55adc0')
    }
  })
  s.as({season: 'czysty'}, q => {
    q.ico(px - 0.08, 0.05, pz, 0.05, '#f7f5ee', {squash: 0.7, seed: 2})
      .tube(
        [
          [px - 0.045, 0.06, pz],
          [px - 0.02, 0.11, pz],
          [px - 0.03, 0.15, pz],
          [px + 0.0, 0.15, pz]
        ],
        0.011,
        '#f7f5ee',
        {sides: 4}
      )
      .box(px + 0.012, 0.143, pz, 0.025, 0.012, 0.012, T.pomarancz)
    for (const [dx, dz] of [
      [0.12, 0.05],
      [0.19, -0.02],
      [0.17, 0.09]
    ] as const)
      q.ico(px + dx, 0.035, pz + dz, 0.026, '#7a5a3a', {squash: 0.7}).ico(px + dx + 0.022, 0.06, pz + dz, 0.014, '#2f6f4a')
  })
  // Altana
  const [ax, az] = [0.58 * flip, 0.56]
  s.cylinder(ax, 0, az, 0.27, 0.05, T.beton, {sides: 8})
  for (let i = 0; i < 8; i++) {
    const t = ((i + 0.5) / 8) * TAU
    s.box(ax + Math.cos(t) * 0.22, 0.05, az - Math.sin(t) * 0.22, 0.022, 0.34, 0.022, T.biel)
  }
  s.lathe(
    ax,
    0.38,
    az,
    [
      [0, 0],
      [0.3, 0],
      [0.13, 0.15],
      [0.12, 0.2],
      [0, 0.32]
    ],
    ['#2f5f52', '#3f8a72', '#4a9a80', '#3f8a72'],
    8
  )
  s.box(ax, 0.69, az, 0.02, 0.06, 0.02, T.zolty)
  s.box(ax, 0.05, az, 0.12, 0.08, 0.12, T.drewno)
  const spots = [
    [-0.74, -0.68, 1.15],
    [-0.42, -0.36, 0.95],
    [-0.8, -0.12, 0.85],
    [0.4, -0.72, 1.2],
    [0.78, -0.62, 0.95],
    [0.3, -0.3, 0.8],
    [0.84, 0.16, 0.9],
    [-0.42, -0.8, 0.8]
  ] as const
  for (const [i, [x, z, h]] of spots.entries()) tree(s, x * flip * 0.94, z * 0.94, h, i * 3 + v, i % 5 === 4 ? 'swierk' : 'kula')
  for (const [x, z, t] of [
    [-0.24, 0.42, 0.2],
    [0.34, 0.16, 0],
    [-0.62, 0.18, 0],
    [0.24, 0.84, Math.PI / 2]
  ] as const)
    bench(s, x * flip, z, t * flip)
  flowers(s, 0.3 * flip, 0.42, 0.2, 0.2, 2)
  flowers(s, -0.22 * flip, -0.12, 0.2, 0.16, 5)
  for (const [x, z] of [
    [-0.1, 0.42],
    [-0.4, 0.14],
    [0.56, -0.24]
  ] as const)
    globe(s, x * flip, z, 0.46)
  for (const [i, [x, z]] of (
    [
      [-0.92, 0.6],
      [0.92, 0.88],
      [0.12, -0.86],
      [-0.9, 0.92]
    ] as const
  ).entries())
    bush(s, x * flip, z, 0.09, i)
  figure(s, 0.36 * flip, 0.18, 0.25, '#8a4a7a', {y: 0.05, hair: '#cfd0cc'})
  figure(s, 0.02 * flip, 0.05, 0.28, '#c9574b')
  s.as({season: 'czysty'}, q => {
    // Gołębie znają godziny karmienia
    for (let i = 0; i < 5; i++)
      q.box(flip * (0.36 + (i % 3) * 0.07), 0.014, 0.28 + (i % 2) * 0.05, 0.035, 0.03, 0.02, '#8d929c', {taper: 0.7}).box(
        flip * (0.38 + (i % 3) * 0.07),
        0.036,
        0.28 + (i % 2) * 0.05,
        0.014,
        0.018,
        0.014,
        '#6a7080'
      )
  })
  return shine(shine(shine(s, -0.1 * flip, 0.42, 1.2), -0.4 * flip, 0.14, 1.1), 0.56 * flip, -0.24, 1.2)
})

/** Kino „Tęcza”: neon mruga, popcorn droższy od biletu */
export const kino = variants(2, (v, random) => {
  const s = new Shape()
  const [a, b, name] = v ? (['#2a2f52', '#ffc24a', 'TĘCZA'] as const) : (['#8f2a3a', '#ffd98a', 'WARS'] as const)
  paving(s, 0, 0, 1.99, 1.99, 0.33, '#b3ada2', 0)
  const [z, w, d, h] = [-0.34, 1.7, 1.2, 1.25]
  shell(s, 0, 0, z, w, h, d, '#e2d9c6', a)
  const f = wallOf(0, z, w, d, 0)
  // Schodkowa fasada art déco
  for (const [i, [bw, bh]] of (
    [
      [1.0, 1.62],
      [0.66, 1.86],
      [0.34, 2.08]
    ] as const
  ).entries())
    s.box(0, 0.62, z + d / 2 - 0.02 + i * 0.012, bw, bh - 0.62, 0.2, i % 2 ? '#e2d9c6' : a, {bottom: true, top: b})
  shopGlass(s, f, 0, 0, 1.2, 0.5, a)
  for (const x of [-0.72, 0.72]) {
    // Afisze: „Pociąg widmo 7”, „Miłość na bocznicy”
    slab(s, f, x, 0.12, 0.2, 0.3, 0.02, b)
    s.as({season: 'czysty'}, q =>
      plate(
        plate(q, f, x, 0.14, 0.165, 0.26, x < 0 ? '#2f4a6b' : '#cf5a4a', 0.022, 0.9),
        f,
        x,
        0.2,
        0.08,
        0.1,
        x < 0 ? '#f0bf2a' : '#f2eee4',
        0.024,
        0.9
      )
    )
  }
  // Markiza z żarówkami
  s.box(0, 0.54, z + d / 2 + 0.17, 1.3, 0.17, 0.36, T.biel, {bottom: true, top: a})
  const m = wall(0, z + d / 2 + 0.35, 0)
  sign(s, m, 'DZIŚ SEANS O 20.15', 0, 0.625, 0.075, null, '#33363f', {neon: 0.15})
  neon(s, q => {
    for (let i = 0; i <= 16; i++)
      for (const y of [0.545, 0.7]) q.box(-0.64 + i * 0.08, y, z + d / 2 + 0.355, 0.024, 0.022, 0.018, i % 2 ? '#ffe08a' : '#ff9a5a')
  })
  // Pionowy neon
  s.box(0, 0.9, z + d / 2 + 0.17, 0.26, 1.36, 0.1, '#1d1f33', {bottom: true, top: b})
  for (const [turn, dz] of [
    [0, 0.224],
    [Math.PI, 0.116]
  ] as const)
    for (const [i, c] of [...'ONIK'].entries())
      sign(s, wall(0, z + d / 2 + dz, turn), c, 0, 1.08 + i * 0.31, 0.2, null, nth(['#ff5a7a', '#ffc24a', '#5ad0ff', '#ff8ad0'], i), {
        neon: 1
      })
  neon(s, q => {
    for (let i = 0; i < 8; i++)
      for (const x of [-0.125, 0.125]) q.box(x, 0.95 + i * 0.165, z + d / 2 + 0.225, 0.022, 0.022, 0.014, '#ffe08a')
  })
  flatRoof(s, 0, h, z, w, d, a, {h: 0.08})
  roofSign(s, 0, h + 0.012, z - 0.36, name, 0.26, b)
  s.box(-0.5, h + 0.012, z + 0.1, 0.34, 0.16, 0.24, '#c3c7c9')
  // Szpula filmu kręci się na dachu
  const reel = new Shape()
  reel.barrel(0, 0, 0, 0.24, 0.05, '#c9d0d6', {along: 'z', sides: 14})
  for (const m2 of [1, -1]) {
    const q = wall(0, m2 * 0.026, m2 > 0 ? 0 : Math.PI)
    for (let i = 0; i < 5; i++) {
      const t = (i / 5) * TAU
      plate(reel, q, Math.cos(t) * 0.14 * m2, Math.sin(t) * 0.14 - 0.045, 0.09, 0.09, '#1d1f33', 0.002)
    }
    plate(reel, q, 0, -0.03, 0.06, 0.06, '#1d1f33', 0.002)
  }
  spin(s, {shape: reel, x: 0.52, y: h + 0.34, z: z + 0.26, axis: 'z', spins: 60})
  s.box(0.52, h, z + 0.22, 0.05, 0.36, 0.03, T.stal)
  // Kolejka i dywan
  patch(s, 0, 0.66, 0.26, 0.6, '#b5342a', 1)
  for (let i = 0; i < 5; i++)
    figure(s, 0.24 + i * 0.13, 0.46 + (i % 2) * 0.05, 0.28, nth(['#2f78b0', '#e0b04a', '#c9574b', '#6fa53c', '#8a4a7a'], i + v))
  for (const x of [-0.17, 0.17])
    for (const k of [0.45, 0.68, 0.92]) s.cylinder(x, 0, k, 0.014, 0.17, '#d9b24a', {sides: 5}).box(x, 0.17, k, 0.03, 0.03, 0.03, '#d9b24a')
  s.box(-0.62, 0, 0.62, 0.2, 0.26, 0.14, T.czerwien, {top: T.biel})
  glass(s, q => q.box(-0.62, 0.26, 0.62, 0.18, 0.16, 0.12, '#ffe6b0', {glow: 1}))
  s.box(-0.62, 0.42, 0.62, 0.22, 0.03, 0.16, T.czerwien, {bottom: true})
  for (const x of [-0.12, 0.12]) s.barrel(-0.62 + x, 0.06, 0.7, 0.06, 0.015, '#f0bf2a', {along: 'z', sides: 9})
  bench(s, -0.62, 0.88, 0)
  if (random() < 0.5) bin(s, 0.9, 0.5)
  return shine(shine(s, 0, 0.55, 2.2, '#ffb0a0', 1.4), 0, 0.2, 1.4, '#ff8ab0', 0.8)
})

const shopGlass = (s: Shape, w: ReturnType<typeof wall>, a: number, y: number, wide: number, h: number, frame: string): void => {
  glass(s, q => plate(q, w, a, y + 0.03, wide, h - 0.03, '#8fb6c4', 0.01, 1))
  for (let i = 0; i <= 6; i++) slab(s, w, a + (i / 6 - 0.5) * wide, y, 0.03, h, 0.02, frame, {bottom: false})
}

/** Teatr: kolumny, maski i kaszel w najcichszym momencie */
export const teatr = variants(2, (v, random) => {
  const s = new Shape()
  const [paint, trim, roof] = v ? (['#c9776a', '#f7ead6', '#8b95a1'] as const) : (['#eadfc6', '#fbf6ea', '#5f9a86'] as const)
  paving(s, 0, 0, 1.99, 1.99, 0.25, '#c4bba8', 0)
  const z = -0.4
  shell(s, 0, 0, z, 1.5, 1.2, 1.06, paint)
  shell(s, 0, 1.2, z - 0.16, 1.02, 0.52, 0.6, paint)
  hipRoof(s, 0, 1.72, z - 0.16, 1.02, 0.2, 0.6, roof, 0.4, 0.05)
  flatRoof(s, 0, 1.2, z, 1.5, 1.06, trim, {h: 0.06, floor: '#8a857c'})
  for (const k of [1, 2, 3] as const) {
    const q = wallOf(0, z, 1.5, 1.06, k)
    panes(s, q, spread(k === 2 ? 6 : 4, k === 2 ? 1.4 : 1), [0.18, 0.66], 0.12, 0.3, random, {frame: trim, bars: [1, 2], brow: trim})
    slab(s, q, 0, 0.55, k === 2 ? 1.5 : 1.06, 0.035, 0.03, trim)
  }
  // Portyk
  const f = wall(0, z + 0.53, 0)
  for (let i = 0; i < 4; i++) s.box(0, 0, z + 0.7 + (3 - i) * 0.055, 1.24, 0.03 + i * 0.03, 0.3, '#b5ab98')
  for (let i = 0; i < 6; i++) {
    const x = -0.52 + i * 0.208
    s.cylinder(x, 0.12, z + 0.74, 0.042, 0.8, trim, {sides: 8, r2: 0.034})
      .box(x, 0.91, z + 0.74, 0.11, 0.04, 0.11, trim, {bottom: true})
      .box(x, 0.12, z + 0.74, 0.11, 0.03, 0.11, trim)
  }
  s.box(0, 0.95, z + 0.66, 1.22, 0.13, 0.28, trim, {bottom: true})
  sign(s, wall(0, z + 0.8, 0), 'TEATR MIEJSKI', 0, 1.015, 0.075, null, '#a8803a', {neon: 0.7})
  gableRoof(s, 0, 1.08, z + 0.66, 1.22, 0.32, 0.28, roof, {along: 'z', wall: trim, eave: 0.03, verge: 0.03})
  // Maski: ta wesoła i ta, która widziała rachunek za ogrzewanie
  for (const [x, c, mood] of [
    [-0.1, '#e6b84a', 1],
    [0.11, '#c9574b', -1]
  ] as const) {
    const q = wall(x, z + 0.803, 0)
    s.tri(on(q, -0.075, 1.27, 0.006), on(q, 0, 1.12, 0.006), on(q, 0.075, 1.27, 0.006), c)
    plate(s, q, 0, 1.25, 0.15, 0.05, c, 0.006)
    for (const m of [-0.035, 0.035]) plate(s, q, m, 1.25, 0.03, 0.02, T.czern, 0.01)
    plate(s, q, 0, 1.19 + mood * 0.004, 0.05, 0.014, T.czern, 0.01)
  }
  for (const x of [-0.31, 0, 0.31]) {
    door(s, f, x, '#6a3f2c', {wide: 0.17, h: 0.44, y: 0.12, step: false, frame: trim})
    glass(s, q => plate(q, f, x, 0.66, 0.14, 0.22, T.szyba, 0.01, 1))
  }
  for (const m of [-1, 1]) {
    const q = wall(m * 0.67, z + 0.53, 0)
    pane(s, q, 0, 0.2, 0.1, 0.34, random, {frame: trim, brow: trim})
    pane(s, q, 0, 0.7, 0.1, 0.28, random, {frame: trim})
    s.as({sway: 0.15}, g => plate(g, wall(m * 0.67, z + 0.55, 0), 0, 0.12, 0.13, 0.9, '#b5342a', 0.02))
    s.as({season: 'odsniezany'}, g => figure(g, m * 0.56, z + 0.66, 0.26, '#d9b24a', {y: 1.12, head: '#d9b24a', hair: '#c9a24a'}))
  }
  patch(s, 0, 0.7, 0.26, 0.56, '#b5342a', 1)
  for (const [i, x] of [-0.16, 0.2, 0.32].entries())
    figure(s, x, 0.66 + i * 0.07, 0.3, nth(['#2a2b33', '#8a2a4a', '#2a2b33'], i), {hair: nth(['#33343c', '#c98a3f', '#cfd0cc'], i)})
  for (const x of [-0.74, 0.74]) {
    flowers(s, x, 0.66, 0.36, 0.2, 3)
    tree(s, x, 0.42, 0.6, Math.round(x * 7) + 9, 'topola')
    globe(s, x * 0.62, 0.84, 0.5)
  }
  return shine(shine(shine(s, 0, 0.55, 1.9, '#ffd9a0', 1.2), -0.46, 0.84, 1), 0.46, 0.84, 1)
})

/** Orlik: jedna trybuna, cztery jupitery, wynik zawsze sporny */
export const stadion = variants(2, v => {
  const s = new Shape()
  const [a, b] = v ? (['#c9352a', '#f2eee4'] as const) : (['#2f78b0', '#f0bf2a'] as const)
  patch(s, 0, 0, 2.99, 2.99, '#a5a097', 0)
  // Tartanowa bieżnia i murawa w pasy
  const [z0, gw, gd] = [0.42, 2.1, 1.36]
  patch(s, 0, z0, gw + 0.46, gd + 0.4, '#b5553f', 1)
  for (const k of [0.07, 0.14]) {
    for (const m of [-1, 1]) {
      line(s, 0, z0 + m * (gd / 2 + k), gw + 0.2, 0.01)
      line(s, m * (gw / 2 + k + 0.02), z0, 0.01, gd + 0.1)
    }
  }
  s.as({season: 'trawa'}, q => {
    for (let i = 0; i < 10; i++) {
      const [l, r] = [-gw / 2 + (gw * i) / 10, -gw / 2 + (gw * (i + 1)) / 10]
      q.quad([l, 0.02, z0 + gd / 2], [r, 0.02, z0 + gd / 2], [r, 0.02, z0 - gd / 2], [l, 0.02, z0 - gd / 2], i % 2 ? '#5fae3f' : '#6fbd4a')
    }
  })
  const chalk = (x: number, z: number, w: number, d: number): Shape => s.box(x, 0.012, z, w, 0.012, d, T.biel)
  for (const m of [-1, 1]) {
    chalk(0, z0 + m * (gd / 2 - 0.04), gw - 0.08, 0.014)
    chalk(m * (gw / 2 - 0.04), z0, 0.014, gd - 0.08)
    chalk(m * (gw / 2 - 0.32), z0, 0.014, 0.7)
    for (const k of [-1, 1]) chalk(m * (gw / 2 - 0.18), z0 + k * 0.35, 0.28, 0.014)
    // Bramka z siatką
    for (const k of [-0.15, 0.15]) s.box(m * (gw / 2 - 0.04), 0.02, z0 + k, 0.018, 0.19, 0.018, T.biel)
    s.box(m * (gw / 2 - 0.04), 0.2, z0, 0.018, 0.018, 0.32, T.biel, {bottom: true})
    s.box(m * (gw / 2 + 0.04), 0.02, z0, 0.008, 0.15, 0.3, '#dfe4e6').box((m * gw) / 2, 0.165, z0, 0.09, 0.008, 0.3, '#dfe4e6', {
      bottom: true
    })
  }
  chalk(0, z0, 0.014, gd - 0.08)
  s.as({season: 'odsniezany'}, q => {
    for (let i = 0; i < 14; i++) {
      const p = (k: number, r: number): Vec => [Math.cos((k / 14) * TAU) * r, 0.025, z0 - Math.sin((k / 14) * TAU) * r]
      q.quad(p(i, 0.205), p(i, 0.22), p(i + 1, 0.22), p(i + 1, 0.205), T.biel)
    }
  })
  for (let i = 0; i < 12; i++)
    figure(s, -0.86 + ((i * 0.47) % 1.75), z0 - 0.5 + ((i * 0.37) % 1.02), 0.25, i % 2 ? a : b, {
      y: 0.02,
      hair: nth(['#5a3f2c', '#33343c', '#c98a3f'], i)
    })
  s.ico(0.12, 0.05, z0 + 0.1, 0.028, T.biel)
  // Trybuna z dachem i kibicami
  const rows = 6
  for (let r = 0; r < rows; r++) {
    const z = -0.52 - r * 0.13
    s.box(0, 0, z, 2.6, 0.12 + r * 0.115, 0.13, '#c4beb2')
    for (let i = 0; i < 26; i++) {
      const x = -1.25 + i * 0.1
      if (i % 9 === 4) continue
      const y = 0.12 + r * 0.115
      const seat = Math.floor(i / 9) % 2 ? a : b
      if ((i * 7 + r * 11) % 5 < 2)
        s.box(x, y, z, 0.055, 0.09, 0.05, nth([a, '#33363f', b, '#e9e4d8'], i + r)).box(x, y + 0.09, z, 0.045, 0.045, 0.045, '#e8bd94')
      else s.box(x, y, z - 0.035, 0.075, 0.055, 0.02, seat)
    }
  }
  for (const x of [-1.28, -0.43, 0.43, 1.28])
    s.box(x, 0, -1.36, 0.06, 1.42, 0.06, T.stal).tube(
      [
        [x, 1.38, -1.36],
        [x, 1.26, -0.5]
      ],
      0.022,
      T.stal,
      {sides: 4}
    )
  s.quad([-1.38, 1.26, -0.42], [1.38, 1.26, -0.42], [1.38, 1.44, -1.45], [-1.38, 1.44, -1.45], a).quad(
    [-1.38, 1.4, -1.45],
    [1.38, 1.4, -1.45],
    [1.38, 1.22, -0.42],
    [-1.38, 1.22, -0.42],
    shade(a, 0.6)
  )
  s.quad([-1.38, 1.22, -0.42], [1.38, 1.22, -0.42], [1.38, 1.26, -0.42], [-1.38, 1.26, -0.42], b)
    .quad([1.38, 1.22, -0.42], [1.38, 1.4, -1.45], [1.38, 1.44, -1.45], [1.38, 1.26, -0.42], b)
    .quad([-1.38, 1.4, -1.45], [-1.38, 1.22, -0.42], [-1.38, 1.26, -0.42], [-1.38, 1.44, -1.45], b)
  shell(s, 0, 0, -1.41, 2.6, 0.95, 0.12, '#d9d3c4')
  sign(s, wall(0, -1.471, Math.PI), 'ORLIK', 0, 0.55, 0.3, null, a, {neon: 0.4})
  // Tablica wyników
  for (const x of [1.1, 1.32]) s.box(x, 0, 1.36, 0.03, 0.5, 0.03, T.stal)
  s.box(1.21, 0.5, 1.36, 0.46, 0.3, 0.06, '#22242b', {bottom: true, top: a})
  sign(s, wall(1.21, 1.329, Math.PI), '3-3', 0, 0.65, 0.17, null, '#ffb84a', {neon: 1})
  sign(s, wall(1.21, 1.391, 0), '3-3', 0, 0.65, 0.17, null, '#ffb84a', {neon: 1})
  for (const x of [-1.42, 1.42]) {
    floodlight(s, x, -0.24, 1.7, x < 0 ? Math.PI / 2 - 0.5 : -Math.PI / 2 + 0.5)
    floodlight(s, x, 1.24, 1.7, x < 0 ? Math.PI / 2 + 0.5 : -Math.PI / 2 - 0.5)
  }
  shedHouse(s, -1.2, 1.32, 0.3, 0.22, 0.26, b, a)
  return shine(shine(shine(s, -0.6, z0, 2.4, '#f2f6ff', 1.2), 0.6, z0, 2.4, '#f2f6ff', 1.2), 0, -0.7, 1.4, '#f2f6ff', 0.5)
})

/** Boisko do kosza: mural, piłkochwyt i tablica bez siatki, bo ktoś „pożyczył” */
export const boisko = variants(3, v => {
  const s = new Shape()
  const [a, b, c] = nth(
    [
      ['#e58a3a', '#2f78b0', '#f2eee4'],
      ['#c9577a', '#3f8f9a', '#f6e3b8'],
      ['#6f9a4a', '#cf5a3a', '#f2eee4']
    ] as const,
    v
  )
  paving(s, 0, 0, 1.99, 1.99, 0.33, '#9f9b93', 0)
  patch(s, 0, 0.06, 1.72, 1.4, a, 1)
  patch(s, 0, 0.06, 1.5, 1.16, b, 1.4)
  const m0 = 0.06
  s.as({season: 'odsniezany'}, q => {
    for (const [x, z, w, d] of [
      [0, m0 + 0.58, 1.5, 0.018],
      [0, m0 - 0.58, 1.5, 0.018],
      [-0.75, m0, 0.018, 1.17],
      [0.75, m0, 0.018, 1.17],
      [0, m0, 0.018, 1.16]
    ] as const)
      patch(q, x, z, w, d, c, 2)
  })
  ring(s, 0, m0, 0.16, 0.018, c)
  for (const m of [-1, 1]) {
    patch(s, m * 0.58, m0, 0.34, 0.38, a, 1.8)
    for (const k of [-0.19, 0.19]) line(s, m * 0.58, m0 + k, 0.34, 0.016, c)
    line(s, m * 0.41, m0, 0.016, 0.38, c)
    ring(s, m * 0.66, m0, 0.44, 0.016, c, 12, m > 0 ? 0.27 : -0.23, m > 0 ? 0.73 : 0.23)
    // Kosz
    s.tube(
      [
        [m * 0.9, 0, m0],
        [m * 0.9, 0.44, m0],
        [m * 0.76, 0.56, m0]
      ],
      0.022,
      T.stal,
      {sides: 5}
    )
    s.box(m * 0.74, 0.46, m0, 0.02, 0.24, 0.34, T.biel, {bottom: true})
    for (const t of [1, -1]) plate(s, wall(m * 0.74 - m * 0.0101 * t, m0, (-m * t * Math.PI) / 2), 0, 0.5, 0.14, 0.1, '#cf3a2e', 0.001)
    const hoop = Array.from(
      {length: 8},
      (_, i) => [m * 0.665 + Math.cos((i / 7) * TAU) * 0.05, 0.5, m0 + Math.sin((i / 7) * TAU) * 0.05] as const
    )
    s.tube(hoop, 0.009, '#e5622c', {sides: 3, caps: false})
  }
  for (const [i, [x, z]] of (
    [
      [-0.5, 0.2],
      [-0.32, -0.12],
      [0.1, 0.14],
      [0.3, -0.2],
      [0.52, 0.18]
    ] as const
  ).entries())
    figure(s, x, z, 0.27, i % 2 ? '#c9352a' : '#f0bf2a', {hair: nth(['#33343c', '#5a3f2c', '#c98a3f'], i)})
  s.ico(-0.42, 0.42, 0.1, 0.035, T.pomarancz)
  // Mur z graffiti
  s.box(0, 0, -0.9, 1.9, 0.56, 0.08, '#c4beb2', {top: '#d9d4c8'})
  const w = wall(0, -0.86, 0)
  for (let i = 0; i < 12; i++) {
    const [l, r] = [-0.94 + i * 0.156, -0.94 + (i + 1) * 0.156]
    const k = 0.1 + ((i * 7) % 5) * 0.07
    s.tri(
      on(w, l, 0.02, 0.004),
      on(w, r, 0.02, 0.004),
      on(w, r, 0.02 + k, 0.004),
      nth(['#e58a3a', '#8a4a9a', '#2f9a8a', '#c9577a'], i)
    ).tri(
      on(w, l, 0.02, 0.004),
      on(w, r, 0.02 + k, 0.004),
      on(w, l, 0.02 + nth([0.38, 0.2, 0.3], i), 0.004),
      nth(['#f0bf2a', '#4a9ad0', '#e5622c'], i)
    )
  }
  sign(s, w, nth(['LEGENDY', 'KOSZ', 'TU BYŁEM'], v), 0, 0.33, 0.2, null, T.biel, {neon: 0.15})
  // Trybunka ze starych podkładów
  for (let i = 0; i < 3; i++) s.box(-0.3, 0, 0.98 - i * 0.075, 0.9, 0.18 - i * 0.055, 0.075, T.drewnoC, {top: T.drewno})
  figure(s, -0.5, 0.9, 0.26, '#8a4a7a', {y: 0.1})
  figure(s, -0.12, 0.96, 0.26, '#2f8a5c', {y: 0.14})
  tree(s, 0.72, 0.84, 0.62, v + 4)
  for (const x of [-0.93, 0.93]) floodlight(s, x, -0.74, 1, x < 0 ? 0.7 : -0.7)
  fence(s, -0.96, -0.8, -0.96, 0.8, 'siatka', '#5f7f68', 0.42)
  fence(s, 0.96, -0.8, 0.96, 0.6, 'siatka', '#5f7f68', 0.42)
  return shine(shine(s, -0.45, 0, 1.6, '#eef4ff', 1), 0.45, 0, 1.6, '#eef4ff', 1)
})

/** Skatepark: rampa, poręcz i ktoś, kto zaraz się przewróci z klasą */
export const skatepark = variants(2, v => {
  const s = new Shape()
  const c = v ? '#c4bfb4' : '#b5b9bd'
  patch(s, 0, 0, 1.99, 1.99, '#a8a7a3', 0)
  // Ćwierćrury z profilem łuku
  const quarter = (x: number, z: number, w: number, d: number, h: number, turn: number, color: string): void => {
    const q = new Shape()
    const n = 5
    const at = (i: number): [number, number] => {
      const t = (i / n) * (Math.PI / 2)
      return [d / 2 - Math.sin(t) * d * 0.82, h - Math.cos(t) * h]
    }
    for (let i = 0; i < n; i++) {
      const [[z0, y0], [z1, y1]] = [at(i), at(i + 1)]
      q.quad([-w / 2, y0, z0], [w / 2, y0, z0], [w / 2, y1, z1], [-w / 2, y1, z1], shade(color, 0.98 + i * 0.03))
      q.quad([w / 2, y0, z0], [w / 2, 0, z0], [w / 2, 0, z1], [w / 2, y1, z1], shade(color, 0.8)).quad(
        [-w / 2, 0, z0],
        [-w / 2, y0, z0],
        [-w / 2, y1, z1],
        [-w / 2, 0, z1],
        shade(color, 0.8)
      )
    }
    const back = -d / 2
    const [ze] = at(n)
    q.quad([-w / 2, h, ze], [w / 2, h, ze], [w / 2, h, back], [-w / 2, h, back], shade(color, 1.1))
    q.quad([w / 2, 0, back], [-w / 2, 0, back], [-w / 2, h, back], [w / 2, h, back], shade(color, 0.75))
    q.quad([w / 2, 0, ze], [w / 2, 0, back], [w / 2, h, back], [w / 2, h, ze], shade(color, 0.8)).quad(
      [-w / 2, 0, back],
      [-w / 2, 0, ze],
      [-w / 2, h, ze],
      [-w / 2, h, back],
      shade(color, 0.8)
    )
    q.barrel(0, h, ze, 0.013, w, '#c9d0d6', {along: 'x', sides: 5})
    for (const k of [-1, 1]) q.box((k * w) / 2, h, back + 0.01, 0.014, 0.16, 0.014, T.stal)
    q.box(0, h + 0.15, back + 0.01, w, 0.014, 0.014, T.stal, {bottom: true})
    s.add(q, x, 0, z, turn)
  }
  quarter(-0.4, -0.7, 1.05, 0.52, 0.42, 0, c)
  quarter(-0.72, 0.36, 0.9, 0.46, 0.32, Math.PI / 2, shade(c, 1.05))
  quarter(0.7, 0.62, 0.62, 0.44, 0.26, Math.PI, shade(c, 0.96))
  // Funbox
  const fb = (x: number, z: number): void => {
    s.quad([x - 0.16, 0, z + 0.42], [x + 0.16, 0, z + 0.42], [x + 0.16, 0.15, z + 0.16], [x - 0.16, 0.15, z + 0.16], shade(c, 1.12)).quad(
      [x + 0.16, 0, z - 0.42],
      [x - 0.16, 0, z - 0.42],
      [x - 0.16, 0.15, z - 0.16],
      [x + 0.16, 0.15, z - 0.16],
      shade(c, 0.94)
    )
    s.tri([x + 0.16, 0, z + 0.42], [x + 0.16, 0, z + 0.16], [x + 0.16, 0.15, z + 0.16], shade(c, 0.8)).tri(
      [x - 0.16, 0, z + 0.16],
      [x - 0.16, 0, z + 0.42],
      [x - 0.16, 0.15, z + 0.16],
      shade(c, 0.8)
    )
    s.tri([x + 0.16, 0, z - 0.16], [x + 0.16, 0, z - 0.42], [x + 0.16, 0.15, z - 0.16], shade(c, 0.8)).tri(
      [x - 0.16, 0, z - 0.42],
      [x - 0.16, 0, z - 0.16],
      [x - 0.16, 0.15, z - 0.16],
      shade(c, 0.8)
    )
    s.box(x, 0, z, 0.32, 0.15, 0.32, shade(c, 0.85), {top: shade(c, 1.1)})
  }
  fb(0.05, 0.12)
  for (const k of [-0.24, 0.04, 0.32]) s.box(0.48, 0, k - 0.1, 0.016, 0.14, 0.016, T.stal)
  s.barrel(0.48, 0.145, -0.06, 0.013, 0.66, '#f0bf2a', {along: 'z', sides: 5})
  // Niecka malowana jak wschód słońca
  s.as({season: 'odsniezany'}, q => {
    for (const [i, [r, col]] of (
      [
        [0.31, '#d5d0c4'],
        [0.27, '#e58a3a'],
        [0.2, '#f0bf2a'],
        [0.12, '#cf5a4a']
      ] as const
    ).entries())
      q.cylinder(0.62, 0, -0.58, r, 0.05 - i * 0.004 + (i ? -0.02 : 0), col, {sides: 12})
    for (let i = 0; i < 12; i++) {
      const p = (k: number, r: number, y: number): Vec => [0.62 + Math.cos((k / 12) * TAU) * r, y, -0.58 - Math.sin((k / 12) * TAU) * r]
      q.quad(p(i, 0.15, 0.052), p(i, 0.29, 0.056), p(i + 1, 0.29, 0.056), p(i + 1, 0.15, 0.052), i % 2 ? '#e58a3a' : '#f0a94a')
      q.tri([0.62, 0.05, -0.58], p(i, 0.15, 0.052), p(i + 1, 0.15, 0.052), '#cf5a4a')
    }
  })
  const skater = (x: number, y: number, z: number, color: string): void => {
    s.box(x, y + 0.02, z, 0.17, 0.012, 0.05, T.drewno, {bottom: true})
    for (const k of [-0.055, 0.055]) s.box(x + k, y, z, 0.02, 0.022, 0.045, T.biel)
    figure(s, x, z, 0.27, color, {y: y + 0.032, hair: '#33343c'})
  }
  skater(0.05, 0.42, 0.1, '#c9352a')
  skater(-0.3, 0.42, -0.84, '#2f8a5c')
  skater(0.24, 0.012, 0.66, '#f0bf2a')
  figure(s, 0.66, 0.2, 0.25, '#8a4a7a')
  const g = wall(-0.4, -0.96, Math.PI)
  for (let i = 0; i < 6; i++)
    plate(s, g, -0.44 + i * 0.175, 0.04, 0.15, 0.14 + (i % 3) * 0.08, nth(['#8a4a9a', '#e5822c', '#2f9a8a', '#c9577a'], i), 0.004)
  bench(s, -0.1, 0.9, Math.PI)
  tree(s, -0.8, 0.86, 0.6, 3 + v)
  bin(s, 0.16, 0.92, '#33363f')
  globe(s, 0.92, -0.1, 0.6)
  return shine(shine(s, 0.8, -0.1, 1.5, '#eef4ff', 1), -0.4, 0, 1.3, '#eef4ff', 0.7)
})

/** Basen miejski: trzy tory, zjeżdżalnia i zakaz biegania, którego nikt nie słyszy */
export const basen = variants(2, v => {
  const s = new Shape()
  const a = v ? '#e5822c' : '#2f78b0'
  paving(s, 0, 0, 1.99, 1.99, 0.2, '#d9d2c2', 0)
  s.box(-0.24, 0, 0.12, 1.36, 0.045, 0.8, T.biel)
  s.as({gloss: 0.95, season: 'czysty'}, q => {
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 4; j++) {
        const [l, r, f, n] = [-0.86 + i * 0.155, -0.86 + (i + 1) * 0.155, 0.46 - j * 0.17, 0.46 - (j + 1) * 0.17]
        q.quad([l, 0.05, f], [r, 0.05, f], [r, 0.05, n], [l, 0.05, n], nth(['#4fc0dc', '#5bcbe4', '#46b4d2'], i * 2 + j))
      }
  })
  for (const z of [0.29, 0.12, -0.05])
    for (let i = 0; i < 9; i++) s.box(-0.8 + i * 0.14, 0.048, z, 0.1, 0.018, 0.018, i % 2 ? T.biel : '#cf3a2e')
  for (const [i, [x, z]] of (
    [
      [-0.6, 0.36],
      [-0.2, 0.2],
      [0.1, 0.02],
      [-0.45, -0.1],
      [0.24, 0.38]
    ] as const
  ).entries())
    s.as({season: 'czysty'}, q =>
      q.box(x, 0.045, z, 0.05, 0.055, 0.05, '#e8bd94').box(x, 0.09, z, 0.054, 0.02, 0.054, nth(['#cf3a2e', '#f0bf2a', '#5a3f2c'], i))
    )
  // Dmuchany flaming
  s.as({season: 'czysty'}, q => {
    q.lathe(
      -0.02,
      0.05,
      -0.12,
      [
        [0.05, 0],
        [0.095, 0.01],
        [0.095, 0.045],
        [0.05, 0.05]
      ],
      '#f0879f',
      9
    )
    q.tube(
      [
        [0.06, 0.08, -0.12],
        [0.1, 0.18, -0.12],
        [0.07, 0.24, -0.12],
        [0.11, 0.25, -0.12]
      ],
      0.018,
      '#f0879f',
      {sides: 5}
    ).box(0.135, 0.235, -0.12, 0.03, 0.02, 0.02, T.czern)
  })
  // Słupki startowe i wieża ratownika
  for (const z of [0.38, 0.2, 0.03, -0.14]) s.box(-0.95, 0, z, 0.08, 0.13, 0.1, a, {top: T.biel})
  s.box(0.6, 0, 0.36, 0.02, 0.5, 0.02, T.biel)
    .box(0.78, 0, 0.36, 0.02, 0.5, 0.02, T.biel)
    .box(0.6, 0, 0.2, 0.02, 0.5, 0.02, T.biel)
    .box(0.78, 0, 0.2, 0.02, 0.5, 0.02, T.biel)
  s.box(0.69, 0.36, 0.28, 0.24, 0.025, 0.22, T.biel, {bottom: true}).box(0.69, 0.385, 0.2, 0.2, 0.16, 0.02, '#cf3a2e')
  figure(s, 0.69, 0.28, 0.27, '#cf3a2e', {y: 0.385})
  parasol(s, 0.69, 0.28, 0.2, '#cf3a2e', T.biel, 0.36, 0.385)
  // Zjeżdżalnia kręci się nad płotem
  const slide: Vec[] = Array.from({length: 13}, (_, i) => {
    const t = i / 12
    const k = -Math.PI * 0.5 + t * Math.PI * 2.4
    return [
      0.66 + Math.cos(k) * 0.2 - (t > 0.8 ? (t - 0.8) * 1.6 : 0),
      0.92 - t * 0.84,
      -0.5 + Math.sin(k) * 0.2 + (t > 0.85 ? (t - 0.85) * 1.2 : 0)
    ]
  })
  s.as({gloss: 0.6, season: 'czysty'}, q => q.tube(slide, 0.06, v ? '#2fa0c0' : '#f0bf2a', {sides: 7}))
  s.box(0.66, 0, -0.5, 0.05, 1, 0.05, T.stal).cylinder(0.66, 0.84, -0.72, 0.12, 0.03, T.biel, {sides: 8})
  s.box(0.66, 0, -0.84, 0.02, 0.86, 0.02, T.stal).box(0.76, 0, -0.84, 0.02, 0.86, 0.02, T.stal)
  for (let i = 0; i < 7; i++) s.box(0.71, 0.08 + i * 0.11, -0.84, 0.1, 0.014, 0.014, T.stal, {bottom: true})
  spire(s, 0.66, 1.06, -0.72, 0.17, 0.16, a, 8)
  for (const k of [-0.09, 0.09]) s.box(0.66 + k, 0.87, -0.72, 0.014, 0.2, 0.014, T.biel)
  // Szatnie i bufet
  shell(s, -0.3, 0, -0.72, 1.24, 0.46, 0.4, '#f2eee4')
  const f = wallOf(-0.3, -0.72, 1.24, 0.4, 0)
  for (let i = 0; i < 5; i++) slab(s, f, -0.52 + i * 0.15, 0, 0.11, 0.33, 0.012, i % 2 ? a : '#5bcbe4', {bottom: false})
  s.as({season: 'czysty'}, q => plate(q, f, 0.4, 0.15, 0.34, 0.2, '#5a3a26', 0.008, 0.9))
  awning(s, f, 0.4, 0.43, 0.4, '#cf3a2e', T.biel, 0.13, 6)
  flatRoof(s, -0.3, 0.46, -0.72, 1.24, 0.4, a, {h: 0.05})
  roofSign(s, -0.36, 0.472, -0.66, 'BASEN', 0.17, v ? '#ffb04a' : '#5ad0ff')
  // Leżaki
  for (let i = 0; i < 6; i++) {
    const x = -0.82 + i * 0.24
    const c = nth(['#cf3a2e', '#f0bf2a', '#2f8a5c', '#8a4a9a'], i)
    s.box(x, 0.03, 0.82, 0.1, 0.02, 0.24, c, {bottom: true})
      .quad([x - 0.05, 0.05, 0.72], [x + 0.05, 0.05, 0.72], [x + 0.05, 0.13, 0.64], [x - 0.05, 0.13, 0.64], shade(c, 1.1))
      .quad([x + 0.05, 0.05, 0.72], [x - 0.05, 0.05, 0.72], [x - 0.05, 0.13, 0.64], [x + 0.05, 0.13, 0.64], shade(c, 0.7))
    if (i % 3 === 1)
      s.as({season: 'czysty'}, q => q.box(x, 0.05, 0.84, 0.06, 0.035, 0.2, '#e8a98a').box(x, 0.05, 0.71, 0.045, 0.045, 0.045, '#e8bd94'))
    if (i % 2 === 0) parasol(s, x + 0.12, 0.76, 0.14, c, T.biel, 0.36)
  }
  hedge(s, -0.94, 0.965, 0.3, 0.965, 0.12, 0.05)
  hedge(s, 0.62, 0.965, 0.94, 0.965, 0.12, 0.05)
  return shine(shine(s, -0.25, 0.12, 1.9, '#8ae0f0', 1.1), 0.66, -0.4, 1, '#ffe0a0', 0.6)
})

/** Plac zabaw: zamek ze zjeżdżalnią, karuzela i piasek w butach do wieczora */
export const placzabaw = variants(3, v => {
  const s = new Shape()
  const [a, b, c] = nth(
    [
      ['#cf3a2e', '#f0bf2a', '#2f78b0'],
      ['#8a4a9a', '#3fa06a', '#f08a3a'],
      ['#2f9a9a', '#f0a03a', '#c9577a']
    ] as const,
    v
  )
  lawn(s, 0, 0, 0.99, 0.99)
  s.as({season: 'odsniezany'}, q => q.cylinder(0.04, 0, 0.02, 0.44, 0.014, '#e0b98a', {sides: 11}))
  // Dwie wieżyczki z mostkiem
  for (const [x, z, h, k] of [
    [-0.24, -0.24, 0.3, a],
    [0.16, -0.28, 0.22, c]
  ] as const) {
    for (const [i, j] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1]
    ] as const)
      s.box(x + i * 0.085, 0, z + j * 0.085, 0.022, h + 0.26, 0.022, b)
    s.box(x, h, z, 0.2, 0.02, 0.2, T.drewnoJ, {bottom: true})
    for (const [px, pz, w, d] of [
      [0, -0.09, 0.18, 0.012],
      [x < 0 ? -0.09 : 0.09, 0, 0.012, 0.18]
    ] as const)
      s.box(x + px, h + 0.02, z + pz, w, 0.09, d, k, {bottom: true})
    spire(s, x, h + 0.26, z, 0.165, 0.18, k, 4)
  }
  s.quad([-0.14, 0.31, -0.18], [0.06, 0.23, -0.2], [0.06, 0.23, -0.32], [-0.14, 0.31, -0.3], T.drewno).quad(
    [-0.14, 0.3, -0.3],
    [0.06, 0.22, -0.32],
    [0.06, 0.22, -0.2],
    [-0.14, 0.3, -0.18],
    T.drewnoC
  )
  // Zjeżdżalnia
  for (const [dx, k] of [
    [-0.05, 1],
    [0.05, 1]
  ] as const)
    s.quad(
      [-0.24 + dx - 0.008, 0.02, 0.12],
      [-0.24 + dx + 0.008, 0.02, 0.12],
      [-0.24 + dx + 0.008, 0.37, -0.14],
      [-0.24 + dx - 0.008, 0.37, -0.14],
      shade(b, k)
    )
  s.quad([-0.29, 0.03, 0.12], [-0.19, 0.03, 0.12], [-0.19, 0.32, -0.14], [-0.29, 0.32, -0.14], '#d9dfe3').quad(
    [-0.19, 0.02, 0.12],
    [-0.29, 0.02, 0.12],
    [-0.29, 0.31, -0.14],
    [-0.19, 0.31, -0.14],
    '#9aa3aa'
  )
  figure(s, -0.24, -0.1, 0.17, b, {y: 0.27, hair: '#c98a3f'})
  // Huśtawki
  for (const x of [0.12, 0.42])
    s.tube(
      [
        [x, 0, 0.0],
        [x, 0.36, 0.08],
        [x, 0, 0.16]
      ],
      0.012,
      a,
      {sides: 4}
    )
  s.box(0.27, 0.35, 0.08, 0.32, 0.018, 0.018, a, {bottom: true})
  for (const [x, dz] of [
    [0.2, 0.05],
    [0.34, -0.04]
  ] as const) {
    s.tube(
      [
        [x - 0.02, 0.35, 0.08],
        [x - 0.02, 0.11, 0.08 + dz]
      ],
      0.004,
      T.stal,
      {sides: 3, caps: false}
    ).tube(
      [
        [x + 0.02, 0.35, 0.08],
        [x + 0.02, 0.11, 0.08 + dz]
      ],
      0.004,
      T.stal,
      {sides: 3, caps: false}
    )
    s.box(x, 0.1, 0.08 + dz, 0.055, 0.012, 0.04, T.czern, {bottom: true})
  }
  figure(s, 0.2, 0.13, 0.17, c, {y: 0.07})
  // Karuzela
  const wheel = new Shape()
  wheel.cylinder(0, 0, 0, 0.12, 0.02, b, {sides: 10, top: c}).box(0, 0.02, 0, 0.02, 0.11, 0.02, T.stal)
  for (let i = 0; i < 4; i++) {
    const t = (i / 4) * TAU
    wheel.box(Math.cos(t) * 0.1, 0.02, Math.sin(t) * 0.1, 0.012, 0.09, 0.012, a)
    wheel.tube(
      [
        [0, 0.12, 0],
        [Math.cos(t) * 0.1, 0.11, Math.sin(t) * 0.1]
      ],
      0.006,
      a,
      {sides: 3}
    )
  }
  figure(wheel, 0.06, 0.02, 0.15, '#2f78b0', {y: 0.02, hair: '#5a3f2c'})
  figure(wheel, -0.05, -0.03, 0.15, '#f0bf2a', {y: 0.02, hair: '#c98a3f'})
  spin(s, {shape: wheel, x: -0.12, y: 0.03, z: 0.27, axis: 'y', spins: 170})
  // Bujak-kaczka
  s.box(0.2, 0, 0.33, 0.05, 0.08, 0.05, T.stal)
    .ico(0.2, 0.12, 0.33, 0.055, '#f0bf2a', {squash: 0.8})
    .ico(0.24, 0.18, 0.33, 0.032, '#f0bf2a')
    .box(0.275, 0.17, 0.33, 0.03, 0.014, 0.022, T.pomarancz)
  bench(s, 0.38, 0.4, -0.6)
  figure(s, 0.36, 0.39, 0.23, '#6a7f5a', {y: 0.05, hair: '#cfd0cc'})
  tree(s, -0.4, 0.38, 0.45, v + 2)
  fenced(s, 0, 0, 0.96, 0.96, 'sztachety', nth([b, a, c], v), [-0.08, 0.08], 0.12)
  return shine(s, 0, 0, 1.1, '#ffe0a8', 0.6)
})

/** Wesołe miasteczko: koło się kręci, wata się lepi, wygrać misia się nie da */
export const wesole = variants(2, v => {
  const s = new Shape()
  const [a, b] = v ? (['#8a3a9a', '#ffc24a'] as const) : (['#cf3a2e', '#ffe08a'] as const)
  paving(s, 0, 0, 2.99, 2.99, 0.33, '#c4b8a0', 0)
  const kolory = ['#ff6a5a', '#ffd24a', '#5ad08a', '#5ab8ff', '#d08aff', '#ff9a4a']
  // Diabelski młyn
  const [wx, wy, wz, R] = [-0.55, 1.42, -0.72, 1.12]
  const wheel = new Shape()
  const n = 12
  for (const z of [-0.09, 0.09]) {
    const rim = Array.from({length: n + 1}, (_, i) => [Math.cos((i / n) * TAU) * R, Math.sin((i / n) * TAU) * R, z] as const)
    wheel.tube(rim, 0.022, T.biel, {sides: 4, caps: false})
    wheel.tube(
      rim.map(([x, y]) => [x * 0.62, y * 0.62, z] as const),
      0.014,
      a,
      {sides: 3, caps: false}
    )
    for (let i = 0; i < n; i += 1)
      wheel.tube(
        [
          [0, 0, z],
          [Math.cos((i / n) * TAU) * R, Math.sin((i / n) * TAU) * R, z]
        ],
        0.011,
        i % 2 ? T.biel : a,
        {sides: 3, caps: false}
      )
  }
  wheel.barrel(0, 0, 0, 0.1, 0.26, a, {along: 'z', sides: 9})
  neon(wheel, q => {
    for (let i = 0; i < n * 2; i++) {
      const t = ((i + 0.5) / (n * 2)) * TAU
      q.box(Math.cos(t) * R, Math.sin(t) * R - 0.02, 0.118, 0.045, 0.045, 0.02, nth(kolory, i)).box(
        Math.cos(t) * R * 0.62,
        Math.sin(t) * R * 0.62 - 0.015,
        0.118,
        0.03,
        0.03,
        0.02,
        '#fff0c0'
      )
    }
  })
  // Gondole są symetryczne, więc nikt nie zauważy, że jeżdżą głową w dół
  for (let i = 0; i < n; i++) {
    const t = (i / n) * TAU
    const [x, y] = [Math.cos(t) * R, Math.sin(t) * R]
    const c = nth(kolory, i)
    wheel.ico(x, y, 0, 0.125, [c, shade(c, 0.88)], {squash: 1, seed: i}).box(x, y - 0.02, 0, 0.26, 0.04, 0.17, T.biel, {bottom: true})
  }
  spin(s, {shape: wheel, x: wx, y: wy, z: wz, axis: 'z', spins: 22})
  for (const z of [-0.24, 0.24]) {
    s.tube(
      [
        [wx - 0.62, 0, wz + z * 1.4],
        [wx, wy, wz + z * 0.75],
        [wx + 0.62, 0, wz + z * 1.4]
      ],
      0.04,
      T.biel,
      {sides: 5}
    )
    s.box(wx, 0.62, wz + z * 1.2, 0.56, 0.035, 0.035, T.biel, {bottom: true})
  }
  s.barrel(wx, wy, wz, 0.045, 0.46, T.stal, {along: 'z', sides: 7})
  s.box(wx, 0, wz, 0.7, 0.1, 0.4, a, {top: b})
  // Karuzela z końmi
  const [kx, kz] = [0.72, 0.5]
  const mg = new Shape()
  mg.cylinder(0, 0, 0, 0.46, 0.05, T.biel, {sides: 14, top: '#e6c98a'}).cylinder(0, 0.05, 0, 0.1, 0.56, b, {sides: 8})
  for (let i = 0; i < 14; i++) {
    const p = (k: number, r: number, y: number): Vec => [Math.cos((k / 14) * TAU) * r, y, -Math.sin((k / 14) * TAU) * r]
    const c = i % 2 ? T.biel : a
    mg.tri(p(i, 0.52, 0.6), p(i + 1, 0.52, 0.6), [0, 0.88, 0], c)
      .quad(p(i, 0.52, 0.53), p(i + 1, 0.52, 0.53), p(i + 1, 0.52, 0.6), p(i, 0.52, 0.6), i % 2 ? b : shade(a, 1.2))
      .tri(p(i + 1, 0.52, 0.53), p(i, 0.52, 0.53), [0, 0.6, 0], '#b5906a')
    neon(mg, q => q.box(...p(i, 0.525, 0.545), 0.03, 0.03, 0.03, '#ffe08a'))
  }
  mg.ico(0, 0.92, 0, 0.05, b)
  for (let i = 0; i < 7; i++) {
    const t = (i / 7) * TAU
    const horse = new Shape()
    const c = nth(['#f2eee4', '#c98a5a', '#6a4a3a', '#e6c0c8'], i)
    const y = 0.13 + (i % 2) * 0.07
    horse
      .box(0, y, 0, 0.16, 0.075, 0.06, c)
      .box(0.09, y + 0.05, 0, 0.045, 0.09, 0.045, c)
      .box(0.115, y + 0.11, 0, 0.075, 0.045, 0.04, c)
      .box(-0.09, y, 0, 0.02, 0.08, 0.02, '#5a3a2a')
      .box(0, y + 0.075, 0, 0.06, 0.016, 0.066, nth(kolory, i))
    for (const k of [-0.055, 0.055]) horse.box(k, y - 0.07, 0.018, 0.018, 0.07, 0.018, c).box(k, y - 0.07, -0.018, 0.018, 0.07, 0.018, c)
    horse.box(0, 0.05, 0, 0.012, 0.52, 0.012, '#d9b24a')
    mg.add(horse, Math.cos(t) * 0.33, 0, -Math.sin(t) * 0.33, t + Math.PI / 2)
  }
  spin(s, {shape: mg, x: kx, y: 0.012, z: kz, axis: 'y', spins: 70})
  // Kolejka górska w wersji powiatowej
  const rail: Vec[] = [
    [0.24, 0.16, -1.3],
    [0.6, 0.3, -1.34],
    [0.95, 0.95, -1.3],
    [1.25, 1.05, -1.1],
    [1.3, 0.6, -0.75],
    [1.2, 0.28, -0.45],
    [0.9, 0.32, -0.34],
    [0.72, 0.62, -0.55],
    [0.66, 0.58, -0.82],
    [0.44, 0.24, -0.98],
    [0.24, 0.16, -1.3]
  ]
  for (const k of [-0.035, 0.035])
    s.tube(
      rail.map(([x, y, z]) => [x + k * 0.7, y, z + k] as const),
      0.014,
      a,
      {sides: 4, caps: false}
    )
  for (const [x, y, z] of rail.slice(0, -1)) s.box(x, 0, z, 0.028, y - 0.01, 0.028, T.biel)
  for (const [i, [x, y, z]] of (
    [
      [0.97, 0.98, -1.28],
      [1.09, 1.02, -1.23],
      [1.2, 1.05, -1.14]
    ] as const
  ).entries())
    s.box(x, y + 0.02, z, 0.11, 0.07, 0.09, nth(kolory, i + 2), {bottom: true}).box(x, y + 0.08, z, 0.04, 0.05, 0.04, '#e8bd94')
  // Budy: strzelnica, wata cukrowa, kasa
  for (const [i, [x, z, text]] of (
    [
      [-1.12, 0.62, 'MISIE'],
      [-0.62, 0.62, 'WATA'],
      [-0.12, 0.62, 'KASA']
    ] as const
  ).entries()) {
    const c = nth(['#cf5a4a', '#e98fb0', '#4a9ad0'], i)
    shell(s, x, 0, z, 0.4, 0.42, 0.3, c)
    const f = wall(x, z + 0.15, 0)
    s.as({season: 'czysty'}, q => plate(q, f, 0, 0.14, 0.32, 0.18, '#5a3a30', 0.006, 1))
    for (let k = 0; k < 4; k++)
      s.as({season: 'czysty'}, q =>
        plate(
          q,
          f,
          -0.11 + k * 0.073,
          0.15,
          0.05,
          0.07 + (k % 2) * 0.03,
          nth(['#e6b84a', '#f2a7c0', '#8fd0c4', '#f2eee4'], k + i),
          0.01,
          0.8
        )
      )
    awning(s, f, 0, 0.42, 0.42, c, T.biel, 0.14, 6)
    s.box(x, 0.42, z, 0.44, 0.03, 0.34, T.biel, {bottom: true})
    sign(s, wall(x, z + 0.1, 0), text, 0, 0.53, 0.1, c, '#ffe9b0', {wide: 0.42, deep: 0.03, neon: 1})
    figure(s, x + 0.08, z + 0.34, 0.28, nth(['#2f78b0', '#c9574b', '#6fa53c'], i))
    figure(s, x - 0.08, z + 0.38, 0.19, nth(['#f0bf2a', '#8a4a7a', '#cf3a2e'], i))
  }
  // Brama
  for (const x of [-0.5, 0.5]) s.box(x, 0, 1.38, 0.09, 0.86, 0.09, a, {top: b})
  const gate = Array.from({length: 9}, (_, i) => [-0.5 + i * 0.125, 0.86 + Math.sin((i / 8) * Math.PI) * 0.2, 1.38] as const)
  s.tube(gate, 0.035, b, {sides: 5})
  s.box(0, 0.74, 1.38, 0.96, 0.2, 0.04, a, {bottom: true})
  for (const t of [0, Math.PI]) sign(s, wall(0, 1.38 + (t ? -0.021 : 0.021), t), 'LUNAPARK', 0, 0.84, 0.12, null, '#fff0b0', {neon: 1})
  neon(s, q => {
    for (const [i, [x, y, z]] of gate.entries()) q.box(x, y + 0.03, z, 0.04, 0.04, 0.04, nth(kolory, i))
    // Girlandy od bramy do koła
    for (let i = 0; i <= 14; i++)
      for (const m of [-1, 1])
        q.box(
          m * (0.5 + i * 0.05),
          0.84 - Math.sin((i / 14) * Math.PI) * 0.12,
          1.38 - i * 0.055,
          0.028,
          0.032,
          0.028,
          nth(kolory, i + (m > 0 ? 3 : 0))
        )
  })
  for (const m of [-1, 1]) s.box(m * 1.2, 0, 0.61, 0.03, 0.84, 0.03, T.biel)
  for (const [i, [x, z]] of (
    [
      [0.05, 1.1],
      [-0.2, 1.2],
      [0.2, 0.9],
      [0.3, 1.2],
      [-0.4, 0.1],
      [0.1, 0.0],
      [0.24, 0.1],
      [-1.2, 0.05],
      [1.2, 1.1]
    ] as const
  ).entries())
    figure(s, x, z, 0.27 + (i % 3) * 0.015, nth(['#2f78b0', '#c9574b', '#e0b04a', '#6fa53c', '#8a4a7a'], i))
  // Balony
  s.as({season: 'czysty', gloss: 0.6}, q => {
    for (let i = 0; i < 6; i++)
      q.ico(-0.2 + Math.cos(i * 2) * 0.06, 0.62 + (i % 3) * 0.08, 1.2 + Math.sin(i * 2) * 0.05, 0.05, nth(kolory, i), {
        squash: 1.15,
        seed: i
      })
  })
  s.box(-0.2, 0.3, 1.2, 0.005, 0.34, 0.005, T.biel)
  tree(s, -1.32, 1.25, 0.8, 4)
  tree(s, 1.3, 1.3, 0.7, 7)
  bench(s, -0.86, 1.3, 0)
  for (const [x, z] of [
    [-0.9, 1.05],
    [0.95, 1.2]
  ] as const)
    globe(s, x, z, 0.5)
  return shine(
    shine(shine(shine(s, wx, wz + 0.5, 2.6, '#ffb0c8', 1.6), kx, kz, 1.8, '#ffd98a', 1.5), 0, 1.3, 1.7, '#ffd0a0', 1.2),
    -0.62,
    0.9,
    1.5,
    '#ffc0b0',
    1
  )
})

/** Cyrk bez zwierząt: tygrys odszedł do korporacji */
export const cyrk = variants(2, v => {
  const s = new Shape()
  const [a, b] = v ? (['#2f5fa8', '#f0bf2a'] as const) : (['#cf3a2e', '#f2eee4'] as const)
  lawn(s, 0, 0, 1.99, 1.99, '#93ad58')
  patch(s, 0, 0.74, 0.4, 0.5, T.sciezka)
  const [z, n] = [-0.18, 16]
  const p = (i: number, r: number, y: number): Vec => [Math.cos((i / n) * TAU) * r, y, z - Math.sin((i / n) * TAU) * r]
  for (let i = 0; i < n; i++) {
    const c = i % 2 ? a : b
    s.quad(p(i, 0.74, 0), p(i + 1, 0.74, 0), p(i + 1, 0.72, 0.42), p(i, 0.72, 0.42), shade(c, 0.94))
    s.quad(p(i, 0.76, 0.38), p(i + 1, 0.76, 0.38), p(i + 1, 0.76, 0.45), p(i, 0.76, 0.45), b)
    s.quad(p(i, 0.76, 0.45), p(i + 1, 0.76, 0.45), p(i + 1, 0.36, 0.72), p(i, 0.36, 0.72), c)
    s.quad(p(i, 0.36, 0.72), p(i + 1, 0.36, 0.72), p(i + 1, 0.05, 1.22), p(i, 0.05, 1.22), shade(c, 1.05))
    s.tri(p(i + 1, 0.76, 0.38), p(i, 0.76, 0.38), [0, 0.38, z], shade(c, 0.5))
    if (i % 2) neon(s, q => q.box(...p(i, 0.77, 0.4), 0.035, 0.035, 0.035, '#ffe08a'))
  }
  flagpole(s, 0, z, 0.5, 1.2, [a, b])
  for (const i of [1, 3, 5, 7, 9, 11, 13, 15]) s.tube([p(i, 0.76, 0.44), p(i, 0.93, 0.0)], 0.007, T.stal, {sides: 3, caps: false})
  // Wejście z gębą klauna
  s.box(0, 0, 0.6, 0.5, 0.5, 0.12, b, {top: a})
  const f = wall(0, 0.66, 0)
  s.as({season: 'czysty'}, q => plate(q, f, 0, 0, 0.24, 0.32, '#3a1f22', 0.004, 0.7))
  s.box(0, 0.5, 0.6, 0.62, 0.17, 0.08, a, {bottom: true, top: b})
  sign(s, wall(0, 0.641, 0), 'CYRK', 0, 0.585, 0.12, null, v ? '#ffe08a' : '#fff0c0', {neon: 1})
  neon(s, q => {
    for (let i = 0; i < 8; i++) q.box(-0.28 + i * 0.08, 0.68, 0.62, 0.03, 0.03, 0.03, nth(['#ffd24a', '#ff6a5a', '#5ad08a', '#5ab8ff'], i))
  })
  for (const x of [-0.18, 0.18]) s.box(x, 0.32, 0.67, 0.06, 0.06, 0.02, T.czern)
  // Wóz cyrkowy, na oponie śpi kierownik
  s.box(-0.72, 0.1, 0.72, 0.44, 0.27, 0.24, a, {bottom: true})
  s.box(-0.72, 0.37, 0.72, 0.5, 0.035, 0.3, b, {bottom: true, taperZ: 0.7})
  pane(s, wall(-0.78, 0.84, 0), 0, 0.18, 0.13, 0.12, () => 0.5, {frame: b, shutters: b})
  for (const x of [-0.86, -0.58]) for (const k of [0.62, 0.82]) s.barrel(x, 0.075, k, 0.075, 0.03, b, {along: 'z', sides: 9})
  // Klaun, żongler i siłacz ze styropianem
  figure(s, 0.36, 0.76, 0.3, '#f0bf2a', {hair: '#e5622c'})
  s.box(0.36, 0.23, 0.8, 0.024, 0.024, 0.024, '#cf3a2e')
  figure(s, 0.56, 0.72, 0.3, '#2f8a5c')
  s.as({season: 'czysty'}, q => {
    for (let i = 0; i < 3; i++) q.ico(0.48 + i * 0.08, 0.42 + (i === 1 ? 0.08 : 0), 0.74, 0.024, nth(['#cf3a2e', '#f0bf2a', '#2f78b0'], i))
  })
  figure(s, 0.78, 0.78, 0.33, '#c9574b', {hair: '#33343c'})
  s.box(0.78, 0.36, 0.78, 0.34, 0.016, 0.016, T.stal, {bottom: true})
    .ico(0.61, 0.37, 0.78, 0.055, T.czern)
    .ico(0.95, 0.37, 0.78, 0.04, T.czern)
  for (let i = 0; i < 4; i++) figure(s, -0.12 - i * 0.12, 0.9, 0.24 + (i % 2) * 0.05, nth(['#2f78b0', '#c9574b', '#6fa53c', '#8a4a7a'], i))
  s.box(-0.2, 0, 0.72, 0.12, 0.03, 0.12, T.beton)
  return shine(shine(s, 0, 0.75, 1.9, '#ffd98a', 1.4), 0, z, 1.6, v ? '#a0b8ff' : '#ffb0a0', 0.9)
})

/** Żyrafa z klocków; patrzy ponad płotem prosto w okna kamienicy */
function giraffe(s: Shape, x: number, z: number, turn: number, k = 1): void {
  const q = new Shape()
  const [c, d] = ['#e6b84a', '#a8652c']
  for (const [a, b] of [
    [-0.11, -0.05],
    [-0.11, 0.05],
    [0.11, -0.05],
    [0.11, 0.05]
  ] as const)
    q.box(a, 0, b, 0.035, 0.3, 0.035, c)
  q.box(0, 0.28, 0, 0.3, 0.15, 0.14, c, {taper: 0.92}).tube(
    [
      [0.12, 0.38, 0],
      [0.22, 0.66, 0],
      [0.24, 0.8, 0]
    ],
    0.036,
    c,
    {sides: 5}
  )
  q.box(0.28, 0.78, 0, 0.13, 0.07, 0.07, c).box(0.35, 0.78, 0, 0.03, 0.05, 0.06, '#f0dcae')
  for (const m of [-0.02, 0.02]) q.box(0.245, 0.85, m, 0.012, 0.045, 0.012, d)
  for (const [a, y, w] of [
    [-0.08, 0.33, 0.06],
    [0.02, 0.36, 0.05],
    [0.09, 0.31, 0.05],
    [-0.02, 0.3, 0.04]
  ] as const)
    for (const m of [1, -1]) plate(q, wall(a, m * 0.069, m > 0 ? 0 : Math.PI), 0, y, w, w * 0.8, d, 0.003)
  s.add(q, x, 0, z, turn, k)
}

/** Zoo: żyrafy, słoń, pingwiny i goryl, który ocenia zwiedzających */
export const zoo = variants(2, v => {
  const s = new Shape()
  lawn(s, 0, 0, 2.99, 2.99, '#8bb350')
  for (const [x, z, w, d] of [
    [0, 0.1, 0.34, 2.74],
    [0, 0.12, 2.7, 0.3]
  ] as const)
    patch(s, x, z, w, d, T.sciezka, w > 1 ? 1 : 1.4)
  // Brama w kształcie dwóch słoni
  for (const m of [-1, 1]) {
    const q = new Shape()
    const g = '#8d929c'
    for (const [a, b] of [
      [-0.09, -0.06],
      [-0.09, 0.06],
      [0.09, -0.06],
      [0.09, 0.06]
    ] as const)
      q.box(a, 0, b, 0.07, 0.2, 0.07, g)
    q.box(0, 0.18, 0, 0.34, 0.25, 0.24, g, {taper: 0.85})
      .box(0.2, 0.24, 0, 0.17, 0.19, 0.18, g, {taper: 0.85})
      .tube(
        [
          [0.28, 0.32, 0],
          [0.38, 0.24, 0],
          [0.42, 0.36, 0],
          [0.38, 0.5, 0]
        ],
        0.032,
        g,
        {sides: 5}
      )
    for (const k of [-1, 1])
      q.box(0.17, 0.25, k * 0.12, 0.1, 0.16, 0.02, shade(g, 1.12)).box(0.29, 0.26, k * 0.05, 0.05, 0.02, 0.02, T.biel)
    s.box(m * 0.42, 0, 1.36, 0.4, 0.14, 0.26, '#a5563f', {top: T.beton})
    s.add(q, m * 0.42, 0.14, 1.36, m > 0 ? Math.PI : 0)
  }
  s.box(0, 0.82, 1.36, 0.9, 0.24, 0.06, '#2f6f4a', {bottom: true, top: '#3f8a5f'})
  for (const x of [-0.4, 0.4]) s.box(x, 0.14, 1.36, 0.04, 0.7, 0.04, '#2f6f4a')
  for (const t of [0, Math.PI]) sign(s, wall(0, 1.36 + (t ? -0.031 : 0.031), t), 'ZOO', 0, 0.94, 0.17, null, '#ffe08a', {neon: 1})
  // Cztery wybiegi
  const pen = (x: number, z: number, w: number, d: number, color: string, ground: 'trawa' | 'odsniezany'): void => {
    patch(s, x, z, w, d, color, 1, ground)
    fenced(s, x, z, w, d, 'deski', '#a8856a', null, 0.13)
  }
  pen(-0.8, -0.72, 1.16, 1.22, '#d9c07a', 'odsniezany')
  giraffe(s, -1.0, -0.8, 0.4)
  giraffe(s, -0.6, -0.55, 2.4, 0.85)
  shedHouse(s, -1.12, -1.12, 0.36, 0.3, 0.55, '#c98a4a', '#8a5a34')
  s.cylinder(-0.42, 0, -1.02, 0.04, 0.6, '#8a6a4a', {sides: 5})
  s.as({season: 'lisc'}, q => q.cylinder(-0.42, 0.58, -1.02, 0.28, 0.08, '#6f9a3a', {sides: 7, r2: 0.14}))
  // Pingwiny
  patch(s, 0.8, -0.72, 1.16, 1.22, '#cfe0e6', 1)
  s.as({gloss: 0.95, season: 'czysty'}, q => q.cylinder(0.92, 0, -0.52, 0.34, 0.03, '#3f9ac0', {sides: 11}))
  for (const [x, z, r, h] of [
    [0.5, -1.05, 0.26, 0.42],
    [0.86, -1.14, 0.22, 0.3],
    [0.42, -0.7, 0.18, 0.18]
  ] as const)
    s.as({season: 'odsniezany'}, q =>
      q.lathe(
        x,
        0,
        z,
        [
          [r, 0],
          [r * 0.8, h * 0.6],
          [0, h]
        ],
        ['#dfeaee', '#f7fbfc'],
        6,
        x
      )
    )
  for (const [i, [x, y, z]] of (
    [
      [0.5, 0.36, -0.98],
      [0.42, 0.14, -0.66],
      [0.72, 0.01, -0.86],
      [0.8, 0.01, -0.9],
      [0.62, 0.01, -0.5],
      [0.66, 0.01, -0.38],
      [0.88, 0.27, -1.1]
    ] as const
  ).entries()) {
    s.as({season: 'czysty'}, q =>
      q
        .box(x, y, z, 0.055, 0.1, 0.05, '#2a2b33', {taper: 0.8})
        .box(x, y + 0.012, z + 0.006, 0.036, 0.07, 0.046, '#f7f7f2', {taper: 0.8})
        .box(x, y + 0.095, z, 0.04, 0.035, 0.038, '#2a2b33')
        .box(x, y + 0.1, z + 0.026, 0.014, 0.01, 0.02, i % 2 ? T.pomarancz : T.zolty)
    )
  }
  fenced(s, 0.8, -0.72, 1.16, 1.22, 'prety', '#5f7f8a', null, 0.15)
  // Słoń i kałuża
  pen(-0.8, 0.76, 1.16, 0.84, '#c4a46a', 'odsniezany')
  s.as({gloss: 0.8, season: 'czysty'}, q => q.cylinder(-1.1, 0.0, 0.92, 0.18, 0.018, '#7a8f7a', {sides: 9}))
  const eg = v ? '#9a9aa4' : '#8d929c'
  for (const [x, z, k, t] of [
    [-0.76, 0.7, 1, 0.3],
    [-0.46, 0.92, 0.55, 0.9]
  ] as const) {
    const q = new Shape()
    for (const [a, b] of [
      [-0.11, -0.07],
      [-0.11, 0.07],
      [0.11, -0.07],
      [0.11, 0.07]
    ] as const)
      q.box(a, 0, b, 0.08, 0.18, 0.08, eg)
    q.bevel(0, 0.15, 0, 0.42, 0.28, 0.28, eg, {r: 0.06, bottom: true})
      .box(0.25, 0.24, 0, 0.18, 0.2, 0.2, eg, {taper: 0.85})
      .tube(
        [
          [0.33, 0.32, 0],
          [0.4, 0.2, 0],
          [0.41, 0.06, 0],
          [0.46, 0.04, 0]
        ],
        0.034,
        eg,
        {sides: 5}
      )
    for (const m of [-1, 1])
      q.box(0.2, 0.24, m * 0.135, 0.13, 0.2, 0.02, shade(eg, 1.12)).box(0.36, 0.23, m * 0.06, 0.08, 0.022, 0.022, T.biel)
    s.add(q, x, 0.012, z, t, k)
  }
  // Wyspa małp
  patch(s, 0.8, 0.76, 1.16, 0.84, '#4aa3b8', 1, 'czysty')
  s.lathe(
    0.8,
    0,
    0.78,
    [
      [0.34, 0],
      [0.3, 0.07],
      [0, 0.09]
    ],
    ['#a8916a', '#86ad4a'],
    9
  )
  s.cylinder(0.74, 0.07, 0.78, 0.035, 0.5, '#7a5638', {sides: 5})
    .tube(
      [
        [0.74, 0.42, 0.78],
        [0.96, 0.52, 0.8],
        [1.0, 0.4, 0.8]
      ],
      0.018,
      '#7a5638',
      {sides: 4}
    )
    .tube(
      [
        [0.74, 0.5, 0.78],
        [0.56, 0.6, 0.74]
      ],
      0.018,
      '#7a5638',
      {sides: 4}
    )
  s.cylinder(1.0, 0.24, 0.8, 0.06, 0.025, T.czern, {sides: 9}).box(1.0, 0.26, 0.8, 0.006, 0.16, 0.006, T.drewnoC)
  s.as({season: 'lisc'}, q => q.ico(0.74, 0.66, 0.78, 0.15, ['#6fa53c', '#5f9636'], {jag: 0.16, seed: 3}))
  for (const [x, y, z] of [
    [0.58, 0.07, 0.86],
    [0.96, 0.09, 0.7],
    [0.9, 0.5, 0.79]
  ] as const)
    s.as({season: 'czysty'}, q =>
      q
        .box(x, y, z, 0.075, 0.09, 0.06, '#4a3a30', {taper: 0.8})
        .box(x, y + 0.085, z, 0.06, 0.055, 0.055, '#4a3a30')
        .box(x, y + 0.092, z + 0.026, 0.036, 0.034, 0.01, '#c9a07a')
    )
  fenced(s, 0.8, 0.76, 1.16, 0.84, 'prety', '#5f7f8a', null, 0.15)
  // Alejka
  for (const [i, [x, z]] of (
    [
      [0.06, 1.0],
      [-0.08, 0.6],
      [0.08, 0.35],
      [-0.4, 0.1],
      [0.5, 0.14],
      [0.02, -0.3],
      [-0.06, -0.7],
      [0.9, 0.08]
    ] as const
  ).entries())
    figure(s, x, z, 0.24 + (i % 3) * 0.03, nth(['#2f78b0', '#c9574b', '#e0b04a', '#6fa53c', '#8a4a7a'], i))
  for (const [x, z] of [
    [-1.38, 0.12],
    [1.38, 0.12],
    [0, -1.38]
  ] as const)
    bush(s, x, z, 0.1, 2)
  for (const [x, z] of [
    [-0.14, 0.86],
    [0.14, -0.4],
    [-0.86, 0.26]
  ] as const)
    globe(s, x, z, 0.46)
  bench(s, 0.13, 0.7, -Math.PI / 2)
  s.box(-0.13, 0, 0.44, 0.02, 0.4, 0.02, T.drewnoC)
  for (const [y, t, c] of [
    [0.34, 0.3, '#2f6f4a'],
    [0.27, -0.4, '#c98a3a'],
    [0.2, 0.15, '#cf5a4a']
  ] as const)
    s.add(new Shape().box(0.03, 0, 0, 0.2, 0.05, 0.014, c, {bottom: true}), -0.13, y, 0.445, t)
  return shine(shine(shine(s, 0, 1.25, 1.5, '#ffd98a', 1), 0, 0.3, 1.5, '#ffe0a8', 0.7), 0, -0.5, 1.4, '#ffe0a8', 0.6)
})

/** Zamek: cztery baszty, duch na pół etatu i bilety w sklepiku z mieczami */
export const zamek = variants(2, (v, random) => {
  const s = new Shape()
  const [stone, roof] = v ? (['#a5563f', '#8b95a1'] as const) : (['#c4b89e', '#c65f3b'] as const)
  lawn(s, 0, 0, 2.99, 2.99, '#7fae45')
  // Fosa
  s.as({gloss: 0.95, season: 'czysty'}, q => {
    for (const [x, z, w, d] of [
      [0, 1.12, 2.7, 0.34],
      [0, -1.28, 2.7, 0.3],
      [-1.24, -0.08, 0.32, 2.7],
      [1.24, -0.08, 0.32, 2.7]
    ] as const)
      patch(q, x, z, w, d, '#4aa3b8', 1, 'czysty')
  })
  s.box(0, 0, -0.1, 2.2, 0.08, 2.06, '#8f9a6a', {top: '#b5ab8a'})
  const merlons = (x: number, y: number, z: number, w: number, d: number): void => {
    const long = Math.max(w, d)
    const n = Math.max(2, Math.round(long / 0.14))
    for (let i = 0; i < n; i++)
      if (i % 2 === 0)
        s.box(
          x + (w > d ? ((i + 0.5) / n - 0.5) * w : 0),
          y,
          z + (d >= w ? ((i + 0.5) / n - 0.5) * d : 0),
          w > d ? long / n : w,
          0.085,
          w > d ? d : long / n,
          shade(stone, 1.08)
        )
  }
  const [L, F, B] = [0.94, 0.78, -0.98]
  for (const [x, z, w, d] of [
    [0, F, 1.88, 0.14],
    [0, B, 1.88, 0.14],
    [-L, (F + B) / 2, 0.14, F - B],
    [L, (F + B) / 2, 0.14, F - B]
  ] as const) {
    s.box(x, 0.08, z, w, 0.52, d, stone, {top: shade(stone, 0.9)})
    const o = 0.045
    if (w > d) for (const m of [-1, 1]) merlons(x, 0.6, z + m * o, w, 0.05)
    else for (const m of [-1, 1]) merlons(x + m * o, 0.6, z, 0.05, d)
  }
  // Baszty okrągłe
  for (const [i, [x, z]] of (
    [
      [-L, F],
      [L, F],
      [-L, B],
      [L, B]
    ] as const
  ).entries()) {
    const h = i === 3 ? 1.35 : 0.98
    s.cylinder(x, 0, z, 0.2, h + 0.08, stone, {sides: 9, r2: 0.18})
    s.cylinder(x, h + 0.02, z, 0.225, 0.1, shade(stone, 1.08), {sides: 9})
    spire(s, x, h + 0.12, z, 0.265, 0.46, roof, 9, null)
    s.box(x, h + 0.56, z, 0.012, 0.2, 0.012, T.czern)
    s.as({sway: 0.4}, q =>
      q
        .tri([x, h + 0.76, z], [x, h + 0.66, z], [x + 0.17, h + 0.71, z], i % 2 ? '#f0bf2a' : '#cf3a2e')
        .tri([x, h + 0.66, z], [x, h + 0.76, z], [x + 0.17, h + 0.71, z], i % 2 ? '#f0bf2a' : '#cf3a2e')
    )
    for (const t of [0.3, 2, 3.8, 5.2])
      glass(s, q => plate(q, wall(x + Math.sin(t) * 0.186, z + Math.cos(t) * 0.186, t), 0, h * 0.62, 0.035, 0.12, '#3a3f4a', 0.012, 0.9))
  }
  // Brama z mostem zwodzonym
  s.box(0, 0.08, F, 0.62, 0.84, 0.26, stone, {top: shade(stone, 0.9)})
  for (const m of [-1, 1]) merlons(0, 0.92, F + m * 0.105, 0.62, 0.05)
  s.as({season: 'czysty'}, q => plate(q, wall(0, F + 0.13, 0), 0, 0.08, 0.26, 0.42, '#2a2320', 0.005, 0.6))
  for (let i = 0; i < 4; i++) plate(s, wall(0, F + 0.13, 0), -0.09 + i * 0.06, 0.3, 0.014, 0.2, '#5a626f', 0.008)
  s.box(0, 0.06, 1.12, 0.32, 0.035, 0.48, T.drewno, {top: T.drewnoJ, bottom: true})
  for (const x of [-0.15, 0.15])
    s.tube(
      [
        [x, 0.72, F + 0.13],
        [x, 0.1, 1.33]
      ],
      0.008,
      T.czern,
      {sides: 3, caps: false}
    )
  const crest = wall(0, F + 0.13, 0)
  s.tri(on(crest, -0.08, 0.76, 0.01), on(crest, 0, 0.58, 0.01), on(crest, 0.08, 0.76, 0.01), '#cf3a2e')
  plate(s, crest, 0, 0.7, 0.05, 0.04, '#f2eee4', 0.014)
  // Pałac i donżon
  shell(s, -0.22, 0.08, -0.6, 1.2, 0.86, 0.5, v ? '#d9c4a0' : '#e6dcc4')
  gableRoof(s, -0.22, 0.94, -0.6, 1.2, 0.5, 0.5, roof, {wall: v ? '#d9c4a0' : '#e6dcc4', eave: 0.05, verge: 0.03})
  panes(s, wall(-0.22, -0.35, 0, 0.08), [-0.46, -0.2, 0.06, 0.32], [0.12, 0.52], 0.1, 0.22, random, {
    frame: stone,
    bars: [1, 1],
    brow: stone
  })
  shell(s, 0.56, 0.08, -0.52, 0.46, 1.75, 0.46, stone)
  for (const k of [0, 1, 2, 3] as const) {
    const q = wallOf(0.56, -0.52, 0.46, 0.46, k, 0.08)
    slab(s, q, 0, 1.66, 0.54, 0.1, 0.045, shade(stone, 1.08))
    panes(s, q, [0], [0.5, 1.0, 1.36], 0.08, 0.17, random, {frame: shade(stone, 1.15)})
  }
  for (const m of [-1, 1]) {
    merlons(0.56, 1.84, -0.52 + m * 0.23, 0.54, 0.05)
    merlons(0.56 + m * 0.23, 1.84, -0.52, 0.05, 0.54)
  }
  hipRoof(s, 0.56, 1.83, -0.52, 0.34, 0.34, 0.34, roof, 0, 0.02)
  flagpole(s, 0.56, -0.52, 0.5, 2.12, ['#f2eee4', '#cf3a2e'])
  // Dziedziniec: studnia, turniej i rycerz na przerwie
  s.cylinder(-0.5, 0.08, 0.2, 0.09, 0.09, stone, {sides: 8, top: T.czern})
  for (const x of [-0.57, -0.43]) s.box(x, 0.08, 0.2, 0.014, 0.26, 0.014, T.drewnoC)
  gableRoof(s, -0.5, 0.34, 0.2, 0.18, 0.07, 0.12, roof, {eave: 0.02, verge: 0.01, thick: 0.014})
  for (const [i, x] of [0.3, 0.6].entries()) {
    figure(s, x, 0.32, 0.3, '#a8b0b8', {y: 0.08, head: '#a8b0b8', hair: '#8a929a'})
    s.box(x + 0.06, 0.2, 0.38, 0.05, 0.1, 0.016, i ? '#2f5fa8' : '#cf3a2e', {bottom: true}).box(
      x - 0.05,
      0.18,
      0.4,
      0.01,
      0.17,
      0.01,
      '#dfe3e6',
      {bottom: true}
    )
  }
  figure(s, 0, 0.36, 0.27, '#6fa53c', {y: 0.08})
  figure(s, -0.14, 0.42, 0.26, '#e0b04a', {y: 0.08})
  tree(s, 0.62, 0.0, 0.55, 4, 'kula', 0.08)
  neon(s, q => {
    for (const x of [-0.22, 0.22]) q.box(x, 0.38, F + 0.15, 0.035, 0.06, 0.035, '#ff9a4a')
  })
  for (const [x, z, k] of [
    [-1.3, 1.36, 3],
    [1.28, 1.36, 6],
    [-1.4, -0.2, 8]
  ] as const)
    if (Math.abs(x) < 1.32) tree(s, x, z, 0.6, k)
  return shine(shine(shine(s, 0, 1.15, 1.5, '#ffb060', 1.2), 0, 0.2, 1.7, '#ffb060', 1), 0.9, 0.9, 1, '#ffb060', 0.5)
})

/** Ogródki działkowe: osiem arów wolności i jeden zepsuty kompostownik */
export const dzialki = variants(2, (v, random) => {
  const s = new Shape()
  lawn(s, 0, 0, 1.99, 1.99, '#83b346')
  patch(s, 0, 0, 0.18, 1.98, T.sciezka, 1.4)
  patch(s, 0, 0, 1.98, 0.16, T.sciezka, 1)
  const huts = [
    ['#cfa268', '#d98a52'],
    ['#5f9a8a', '#8b95a1'],
    ['#e0b04a', '#c65f3b'],
    ['#c9776a', '#a8846a'],
    ['#7fa3c0', '#b8613f'],
    ['#a4b89d', '#6a7482']
  ] as const
  let k = v * 3
  for (const x of [-0.53, 0.53]) {
    for (const z of [-0.53, 0.53]) {
      const [c, r] = nth(huts, k)
      const m = Math.sign(x)
      shedHouse(s, x + m * 0.2, z - 0.2, 0.34, 0.26, 0.28, c, r)
      pane(s, wall(x + m * 0.2 + 0.171, z - 0.2, Math.PI / 2), 0, 0.12, 0.1, 0.1, random, {frame: T.biel})
      beds(s, x - m * 0.16, z + 0.14, 0.34, 0.34, k + 2)
      if (k % 2) beds(s, x + m * 0.24, z + 0.22, 0.22, 0.22, k + 7)
      else {
        // Szklarnia z okien po remoncie
        glass(s, q =>
          q
            .box(x + m * 0.24, 0, z + 0.2, 0.22, 0.14, 0.24, '#b5d0cc')
            .box(x + m * 0.24, 0.14, z + 0.2, 0.22, 0.08, 0.24, '#c4dcd8', {taper: 0.1, taperZ: 1})
        )
      }
      tree(s, x - m * 0.22, z - 0.26, 0.48, k + 1, 'owoc')
      flowers(s, x, z + 0.37, 0.4, 0.07, k)
      if (k % 2)
        figure(s, x + 0.02, z - 0.02, 0.27, nth(['#6a7f5a', '#c9574b', '#e0b04a', '#8a4a7a'], k), {hair: nth(['#cfd0cc', '#e6c98a'], k)})
      if (k % 3 === 0) parasol(s, x + m * 0.02, z - 0.2, 0.13, nth(['#cf3a2e', '#2f78b0'], k), T.biel, 0.32)
      if (k % 3 === 1) table(s, x + m * 0.02, z - 0.16, T.biel)
      fenced(s, x, z, 0.86, 0.86, 'siatka', '#6f8a78', null, 0.13)
      k++
    }
  }
  // Brama i regulamin na 40 punktów
  for (const x of [-0.13, 0.13]) s.box(x, 0, 0.96, 0.03, 0.5, 0.03, '#2f6f4a')
  s.box(0, 0.42, 0.96, 0.5, 0.13, 0.03, '#2f6f4a', {bottom: true})
  sign(s, wall(0, 0.976, 0), 'ROD KOLEJARZ', 0, 0.485, 0.05, null, '#fff0c0', {neon: 0.5})
  s.box(-0.02, 0.012, 0.3, 0.09, 0.05, 0.14, '#2f8a5c', {taper: 1.2}).cylinder(-0.02, 0, 0.4, 0.03, 0.02, T.czern, {sides: 6})
  globe(s, 0.08, 0.02, 0.4)
  return shine(shine(s, 0, 0, 1.1, '#ffe0a8', 0.6), 0, 0.85, 0.8, '#ffe0a8', 0.4)
})
