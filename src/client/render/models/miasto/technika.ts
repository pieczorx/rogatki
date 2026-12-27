import {Shape, shade, type Vec} from '../../kit.ts'
import {variants} from '../tools.ts'
import {
  ac,
  bush,
  door,
  dumpsters,
  fenced,
  figure,
  flatRoof,
  gableRoof,
  glass,
  lawn,
  neon,
  nth,
  pane,
  panes,
  parked,
  patch,
  plate,
  shell,
  shine,
  sign,
  slab,
  spin,
  spread,
  T,
  tree,
  wall,
  wallOf
} from './klocki.ts'

// Prąd, woda i produkcja na mniejszą skalę. Front na +Z.

const TAU = Math.PI * 2

/** Wieża ciśnień: woda na górze, gołębie na jeszcze wyższej górze */
export const wiezacisnien = variants(3, (v, random) => {
  const s = new Shape()
  lawn(s, 0, 0, 0.99, 0.99)
  s.as({season: 'odsniezany'}, q => q.cylinder(0, 0, 0, 0.42, 0.014, T.sciezka, {sides: 12}))
  const [brick, trim, roof] = nth(
    [
      ['#a5563f', '#d9c4a0', '#4f7a68'],
      ['#b5694a', '#e6d9bc', '#8b95a1'],
      ['#c9c0ac', '#b8613f', '#b8613f']
    ] as const,
    v
  )
  const n = 10
  s.cylinder(0, 0, 0, 0.31, 0.14, shade(brick, 0.8), {sides: n})
  s.cylinder(0, 0.14, 0, 0.27, 1.32, brick, {sides: n, r2: 0.22})
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n) * TAU
    const q = wall(Math.cos(a) * 0.262, -Math.sin(a) * 0.262, Math.PI / 2 + a)
    const u = wall(Math.cos(a) * 0.385, -Math.sin(a) * 0.385, Math.PI / 2 + a)
    // Pilastry zwężają się razem z trzonem
    s.quad(
      [q.x - q.rx * 0.02, 0.14, q.z - q.rz * 0.02],
      [q.x + q.rx * 0.02, 0.14, q.z + q.rz * 0.02],
      [q.x * 0.83 + q.rx * 0.02, 1.46, q.z * 0.83 + q.rz * 0.02],
      [q.x * 0.83 - q.rx * 0.02, 1.46, q.z * 0.83 - q.rz * 0.02],
      trim
    )
    if (i % 2 === 0)
      for (const y of [0.46, 0.94])
        pane(s, wall(q.x * (1 - y * 0.12), q.z * (1 - y * 0.12), Math.PI / 2 + a), 0, y, 0.07, 0.17, random, {frame: trim, lit: 0.6})
    pane(s, u, 0, 1.76, 0.09, 0.16, random, {frame: trim, lit: 0.5})
  }
  s.cylinder(0, 1.44, 0, 0.23, 0.18, shade(brick, 0.9), {sides: n, r2: 0.39}).cylinder(0, 1.62, 0, 0.39, 0.4, brick, {sides: n})
  for (const y of [1.6, 1.98]) s.cylinder(0, y, 0, 0.42, 0.045, trim, {sides: n})
  s.lathe(
    0,
    2.02,
    0,
    [
      [0.46, 0],
      [0.24, 0.24],
      [0.12, 0.32],
      [0.12, 0.44],
      [0.16, 0.46],
      [0, 0.66]
    ],
    [roof, shade(roof, 1.12), trim, roof, roof],
    n
  )
  s.box(0, 2.66, 0, 0.014, 0.18, 0.014, T.czern).box(0.04, 2.78, 0, 0.1, 0.03, 0.01, T.zolty, {bottom: true})
  door(s, wall(0, 0.3, 0), 0, '#5a3a26', {wide: 0.14, h: 0.34, frame: trim})
  s.as({season: 'czysty'}, q => {
    for (let i = 0; i < 4; i++) q.box(Math.cos(i * 1.4) * 0.38, 2.09, Math.sin(i * 1.4) * 0.38, 0.05, 0.045, 0.03, '#8d929c', {taper: 0.7})
  })
  bush(s, -0.4, 0.36, 0.08, 1)
  bush(s, 0.4, -0.38, 0.09, 2)
  figure(s, 0.3, 0.38, 0.27, '#2f78b0')
  return shine(s, 0, 0.36, 1.1, '#ffc27a', 0.7)
})

/** Wiatrak koźlak: miele od 1784 roku, z przerwami na brak wiatru */
export const wiatrak = variants(2, (v, random) => {
  const s = new Shape()
  lawn(s, 0, 0, 0.99, 0.99, '#93b552')
  const wood = v ? '#7a5638' : '#a57a4c'
  s.cylinder(0, 0, 0, 0.36, 0.18, '#9a948a', {sides: 9, r2: 0.3, top: '#aca69b'})
  s.lathe(
    0,
    0.18,
    0,
    [
      [0.29, 0],
      [0.21, 1.02],
      [0, 1.02]
    ],
    wood,
    8,
    Math.PI / 8
  )
  for (let i = 1; i < 6; i++)
    s.cylinder(0, 0.18 + i * 0.17, 0, 0.29 - i * 0.0133 + 0.006, 0.014, shade(wood, 0.75), {sides: 8, turn: Math.PI / 8})
  s.lathe(
    0,
    1.2,
    0,
    [
      [0.25, 0],
      [0.23, 0.1],
      [0, 0.34]
    ],
    ['#5a4a40', '#6b5a4c'],
    8,
    Math.PI / 8
  )
  door(s, wall(0, 0.268, 0, 0.17), 0, '#4a3322', {wide: 0.14, h: 0.3, step: false, frame: '#e6d6b0'})
  for (let i = 0; i < 3; i++) s.box(0, 0, 0.36 + i * 0.045, 0.2, 0.17 - i * 0.055, 0.05, '#aca69b')
  pane(s, wall(0, 0.238, 0, 0), 0, 0.72, 0.09, 0.11, random, {frame: '#e6d6b0', lit: 1})
  // Skrzydła z płótnem
  const sails = new Shape()
  sails.barrel(0, 0, 0, 0.055, 0.12, '#4a3322', {along: 'z', sides: 7})
  for (let i = 0; i < 4; i++) {
    const t = (i / 4) * TAU + 0.3
    const [c, n] = [Math.cos(t), Math.sin(t)]
    const p = (r: number, k: number, z: number): Vec => [c * r - n * k, n * r + c * k, z]
    sails.tube([p(0, 0, 0.03), p(0.86, 0, 0.03)], 0.014, '#5a4030', {sides: 4})
    sails
      .quad(p(0.2, 0.0, 0.034), p(0.84, 0.0, 0.034), p(0.84, 0.15, 0.05), p(0.2, 0.15, 0.05), '#efe6d0')
      .quad(p(0.84, 0.0, 0.03), p(0.2, 0.0, 0.03), p(0.2, 0.15, 0.046), p(0.84, 0.15, 0.046), '#d9cdb0')
    for (let k = 0; k < 6; k++)
      sails.quad(
        p(0.2 + k * 0.128, 0, 0.056),
        p(0.212 + k * 0.128, 0, 0.056),
        p(0.212 + k * 0.128, 0.16, 0.058),
        p(0.2 + k * 0.128, 0.16, 0.058),
        '#8a6a4a'
      )
  }
  spin(s, {shape: sails, x: 0, y: 1.22, z: 0.3, axis: 'z', spins: -55})
  s.box(0, 1.19, 0.24, 0.06, 0.06, 0.14, '#4a3322', {bottom: true})
  for (const [x, z] of [
    [0.34, 0.36],
    [0.4, 0.27],
    [0.36, 0.3]
  ] as const)
    s.ico(x, 0.06, z, 0.065, '#e6dcc4', {squash: 1.2, seed: Math.round(x * 90)})
  figure(s, -0.3, 0.36, 0.28, '#efe6d2', {hair: '#efe6d2'})
  fenced(s, 0, 0, 0.96, 0.96, 'deski', '#a8856a', [-0.12, 0.12], 0.09)
  return shine(s, 0, 0.38, 0.9, '#ffc27a', 0.5)
})

/** Turbina: ptaki omijają, sąsiedzi protestują, światło się świeci */
export const turbina = variants(2, v => {
  const s = new Shape()
  lawn(s, 0, 0, 0.99, 0.99, '#93b552')
  const h = 4.2
  s.as({season: 'odsniezany'}, q => q.cylinder(0, 0, 0, 0.26, 0.05, T.beton, {sides: 10}))
  s.cylinder(0, 0.05, 0, 0.1, h, '#eef0f0', {sides: 9, r2: 0.05})
  for (const y of [0.06, 0.5]) s.cylinder(0, y, 0, 0.104 - y * 0.012, 0.16, v ? '#6fae6a' : '#cf5a4a', {sides: 9, r2: 0.102 - y * 0.013})
  s.bevel(0, h - 0.02, -0.06, 0.16, 0.15, 0.42, '#eef0f0', {r: 0.04, bottom: true})
  neon(s, q => q.box(0, h + 0.14, -0.2, 0.05, 0.05, 0.05, '#ff4a35'))
  const rotor = new Shape()
  rotor.barrel(0, 0, 0, 0.075, 0.1, '#e2e6e8', {along: 'z', sides: 8})
  for (let i = 0; i < 3; i++) {
    const t = (i / 3) * TAU + Math.PI / 2
    const [c, n] = [Math.cos(t), Math.sin(t)]
    const p = (r: number, k: number, z: number): Vec => [c * r - n * k, n * r + c * k, z]
    const [a, b, d, e] = [p(0.05, -0.035, 0.02), p(0.05, 0.05, -0.01), p(0.5, 0.085, -0.005), p(0.5, -0.03, 0.025)]
    const [f, g] = [p(1.85, 0.015, 0.02), p(1.85, -0.015, 0.025)]
    rotor.quad(a, e, d, b, '#f4f6f6').quad(e, g, f, d, '#f4f6f6').quad(b, d, e, a, '#cfd6d9').quad(d, f, g, e, '#cfd6d9')
    const [x, y, u, w] = [p(1.6, -0.018, 0.027), p(1.7, -0.017, 0.027), p(1.7, 0.03, 0.017), p(1.6, 0.036, 0.016)]
    rotor.quad(x, y, u, w, '#cf3a2e')
  }
  spin(s, {shape: rotor, x: 0, y: h + 0.05, z: 0.2, axis: 'z', spins: -110})
  s.box(-0.32, 0, 0.28, 0.2, 0.2, 0.16, '#5f8a78', {top: '#4a6f60'})
  plate(s, wall(-0.32, 0.361, 0), 0, 0.02, 0.09, 0.14, '#e0b32c')
  s.as({season: 'czysty'}, q => {
    for (const [x, z] of [
      [0.3, 0.3],
      [0.36, -0.2]
    ] as const) {
      q.ico(x, 0.1, z, 0.062, ['#f2eee4', '#e6e0d2'], {jag: 0.2, seed: 3}).box(x + 0.065, 0.09, z, 0.045, 0.045, 0.04, '#3a3530')
      for (const [a, b] of [
        [-0.03, 0.025],
        [0.03, 0.025],
        [-0.03, -0.025],
        [0.03, -0.025]
      ] as const)
        q.box(x + a, 0, z + b, 0.014, 0.06, 0.014, '#3a3530')
    }
  })
  bush(s, 0.4, 0.42, 0.06, 3)
  return s
})

/** Farma słoneczna: owce koszą, panele się opalają */
export const farmasloneczna = variants(2, v => {
  const s = new Shape()
  lawn(s, 0, 0, 1.99, 1.99, '#93b552')
  for (let r = 0; r < 5; r++) {
    const z = 0.62 - r * 0.36
    for (const x of [-0.46, 0.42]) {
      if (r === 0 && x > 0) continue
      const [w, d, up, y] = [0.8, 0.24, 0.17, 0.07]
      const n = 6
      for (const k of [-0.3, 0.3])
        s.box(x + k, 0, z - d * 0.3, 0.018, y + up * 0.8, 0.018, T.stal).box(x + k, 0, z + d * 0.3, 0.018, y + up * 0.2, 0.018, T.stal)
      const at = (px: number, t: number, k: number): Vec => [px, y + up * t + k, z + d / 2 - d * t]
      s.quad(at(x + w / 2, 0, 0), at(x - w / 2, 0, 0), at(x - w / 2, 1, 0), at(x + w / 2, 1, 0), '#8b94a1')
      s.quad(at(x - w / 2, 0, 0.012), at(x + w / 2, 0, 0.012), at(x + w / 2, 1, 0.012), at(x - w / 2, 1, 0.012), '#d5dade')
      s.as({gloss: 0.95, season: 'odsniezany'}, q => {
        for (let i = 0; i < n; i++)
          for (const [a, b] of [
            [0.04, 0.48],
            [0.52, 0.96]
          ] as const) {
            const [l, e] = [x - w / 2 + (w * i) / n + 0.007, x - w / 2 + (w * (i + 1)) / n - 0.007]
            q.quad(
              at(l, a, 0.018),
              at(e, a, 0.018),
              at(e, b, 0.018),
              at(l, b, 0.018),
              nth(['#1f3f78', '#26498a', '#2a5194'], i + r + (a > 0.5 ? 1 : 0))
            )
          }
      })
    }
  }
  // Stacja transformatorowa
  patch(s, 0.52, 0.66, 0.74, 0.46, '#b5b0a4', 1)
  s.box(0.42, 0, 0.64, 0.32, 0.3, 0.24, v ? '#7fa06a' : '#d9d3c4', {top: '#5a626f'})
  plate(s, wall(0.42, 0.761, 0), 0, 0.02, 0.12, 0.23, '#5a626f')
  s.tri([0.52, 0.2, 0.764], [0.56, 0.2, 0.764], [0.54, 0.25, 0.764], '#f0bf2a')
  for (const x of [0.7, 0.8]) {
    s.box(x, 0, 0.62, 0.07, 0.16, 0.12, T.stal)
    for (const z of [0.58, 0.66]) s.cylinder(x, 0.16, z, 0.016, 0.08, '#c98a5a', {sides: 6})
  }
  s.as({season: 'czysty'}, q => {
    for (const [i, [x, z]] of (
      [
        [-0.02, 0.44],
        [0.05, 0.08],
        [-0.02, -0.3],
        [-0.94, 0.42]
      ] as const
    ).entries()) {
      const m = i % 2 ? -1 : 1
      q.ico(x, 0.1, z, 0.062, ['#f2eee4', '#e6e0d2'], {jag: 0.2, seed: i}).box(
        x + m * 0.065,
        0.085,
        z,
        0.045,
        0.045,
        0.04,
        i === 2 ? '#e6dccb' : '#3a3530'
      )
      for (const [a, b] of [
        [-0.03, 0.025],
        [0.03, 0.025],
        [-0.03, -0.025],
        [0.03, -0.025]
      ] as const)
        q.box(x + a, 0, z + b, 0.014, 0.06, 0.014, '#3a3530')
    }
  })
  figure(s, 0.2, 0.84, 0.28, T.pomarancz, {hair: '#f0bf2a'})
  fenced(s, 0, 0, 1.95, 1.95, 'siatka', '#8a9490', [0.3, 0.6], 0.2)
  return shine(s, 0.45, 0.8, 0.8, '#ffe0a8', 0.4)
})

/** Oczyszczalnia: mieszadła kręcą się w kółko, goście nie */
export const oczyszczalnia = variants(2, (v, random) => {
  const s = new Shape()
  lawn(s, 0, 0, 1.99, 1.99)
  patch(s, 0, 0.8, 1.98, 0.3, '#8f8f95', 1)
  for (const [i, [x, z, r]] of (
    [
      [-0.48, -0.46, 0.44],
      [0.5, -0.5, 0.4],
      [-0.52, 0.32, 0.3]
    ] as const
  ).entries()) {
    const n = 14
    s.cylinder(x, 0, z, r, 0.2, '#c4bfb2', {sides: n, top: '#dcd8cc'})
    const p = (k: number, m: number, y: number): Vec => [x + Math.cos((k / n) * TAU) * m, y, z - Math.sin((k / n) * TAU) * m]
    s.as({gloss: 0.8, season: 'czysty'}, q => {
      for (let k = 0; k < n; k++)
        q.tri(
          [x, 0.206, z],
          p(k, r * 0.86, 0.206),
          p(k + 1, r * 0.86, 0.206),
          nth(i === 1 ? ['#5aa8b8', '#64b4c2'] : ['#7a8a5a', '#86965f'], k)
        )
    })
    // Mostek zgarniacza krąży nad wodą
    const arm = new Shape()
    arm.box(0, 0, 0, r * 1.86, 0.02, 0.07, T.stal, {bottom: true})
    for (const m of [-1, 1]) arm.box(0, 0.09, m * 0.035, r * 1.86, 0.01, 0.01, T.zolty, {bottom: true})
    for (let k = 0; k <= 4; k++) for (const m of [-1, 1]) arm.box((k / 4 - 0.5) * r * 1.8, 0.02, m * 0.035, 0.01, 0.07, 0.01, T.zolty)
    arm.cylinder(0, 0.02, 0, 0.05, 0.08, T.blekitM, {sides: 7})
    arm.box(r * 0.55, -0.045, 0, r * 0.7, 0.05, 0.02, '#8b94a1', {bottom: true})
    spin(s, {shape: arm, x, y: 0.25, z, axis: 'y', spins: 24 - i * 6})
  }
  // Rury w kolorach, które coś kiedyś znaczyły
  for (const [y, c, dz] of [
    [0.09, '#2f78b0', 0],
    [0.09, '#6f9a3a', 0.07]
  ] as const)
    s.tube(
      [
        [-0.05, y, -0.46 + dz],
        [0.08, y, -0.46 + dz],
        [0.08, y, 0.28 + dz],
        [0.34, y, 0.28 + dz]
      ],
      0.028,
      c,
      {sides: 6}
    )
  shell(s, 0.56, 0, 0.32, 0.66, 0.5, 0.5, v ? '#d9cdb8' : '#e3e0d5')
  flatRoof(s, 0.56, 0.5, 0.32, 0.66, 0.5, '#2f78b0', {h: 0.06})
  const f = wall(0.56, 0.57, 0)
  door(s, f, 0.18, '#2f78b0', {lamp: true})
  panes(s, f, [-0.2, -0.02], [0.16], 0.13, 0.18, random, {frame: T.biel})
  panes(s, wall(0.89, 0.32, Math.PI / 2), [-0.12, 0.12], [0.16], 0.14, 0.18, random, {frame: T.biel})
  ac(s, 0.42, 0.512, 0.3, 0.18)
  s.cylinder(0.76, 0.5, 0.2, 0.05, 0.3, T.stal, {sides: 7})
  // Klamerka na nosie to wyposażenie służbowe
  figure(s, -0.1, 0.72, 0.29, T.pomarancz, {hair: '#f0bf2a'})
  s.box(-0.1, 0.235, 0.76, 0.02, 0.03, 0.025, '#f0bf2a')
  parked(s, 0.5, 0.82, 0, 4, 0.9)
  sign(s, f, 'NIE WĄCHAĆ', -0.02, 0.42, 0.055, '#f0bf2a', T.czern, {deep: 0.012, neon: 0.2})
  tree(s, -0.86, 0.78, 0.7, 3 + v)
  tree(s, 0.9, -0.88, 0.6, 5, 'swierk')
  fenced(s, 0, 0, 1.95, 1.95, 'siatka', '#8a9490', [0.2, 0.86], 0.18)
  return shine(s, 0.5, 0.72, 1.1, '#ffe0a8', 0.6)
})

/** Szklarnia: pomidory świecą nocą na różowo i nikt nie pyta dlaczego */
export const szklarnia = variants(2, v => {
  const s = new Shape()
  patch(s, 0, 0, 1.99, 1.99, '#b5a88a', 0)
  for (let i = 0; i < 3; i++) {
    const x = -0.6 + i * 0.56
    const [w, d, h, r, z] = [0.52, 1.5, 0.38, 0.24, -0.16]
    const [l, e, f, b] = [x - w / 2, x + w / 2, z + d / 2, z - d / 2]
    // Uprawy stoją w środku, a szyba jest nad nimi: tylko ściany, żeby było je widać
    for (let k = 0; k < 9; k++) {
      const p = b + 0.1 + k * 0.163
      for (const m of [-0.13, 0.13]) {
        s.box(x + m, 0, p, 0.12, 0.05, 0.13, T.ziemia)
        s.as({season: 'czysty'}, q =>
          q
            .box(x + m, 0.05, p, 0.09, 0.2, 0.1, i === 2 ? '#6fa53c' : '#4f8a3a', {taper: 0.6})
            .box(x + m + 0.03, 0.14, p + 0.03, 0.03, 0.03, 0.03, i === 1 ? '#f0bf2a' : '#d8352a')
            .box(x + m - 0.03, 0.09, p + 0.03, 0.03, 0.03, 0.03, i === 1 ? '#f0bf2a' : '#d8352a')
        )
      }
    }
    neon(
      s,
      q => {
        for (const m of [-0.13, 0.13]) q.box(x + m, 0.34, z, 0.03, 0.016, d - 0.1, v ? '#ff8ad8' : '#ffb0e6', {bottom: true})
      },
      0.9
    )
    glass(s, q => {
      const c = '#b9dcd6'
      for (let k = 0; k < 8; k++) {
        const [p0, p1] = [f - (d * k) / 8, f - (d * (k + 1)) / 8]
        // Co druga tafla jest otwarta albo pęknięta, więc widać uprawy bez przezroczystości
        if (k % 2 === 0) q.quad([l, h, p1 + 0.012], [l, h, p0 - 0.012], [x, h + r, p0 - 0.012], [x, h + r, p1 + 0.012], c, 0.6)
        if (k % 3 !== 1) q.quad([e, h, p0 - 0.012], [e, h, p1 + 0.012], [x, h + r, p1 + 0.012], [x, h + r, p0 - 0.012], shade(c, 0.94), 0.6)
        if (k % 2) q.quad([l, 0.05, p1], [l, 0.05, p0], [l, h, p0], [l, h, p1], c, 0.6)
        q.quad([e, 0.05, p0], [e, 0.05, p1], [e, h, p1], [e, h, p0], c, 0.6)
      }
      q.quad([l, 0, b], [l, h, b], [e, h, b], [e, 0, b], c, 0.6).tri([l, h, b], [x, h + r, b], [e, h, b], c, 0.6)
      q.tri([l, h, f], [e, h, f], [x, h + r, f], c, 0.6)
      q.quad([l, 0, f], [x - 0.1, 0, f], [x - 0.1, h, f], [l, h, f], c, 0.6).quad(
        [x + 0.1, 0, f],
        [e, 0, f],
        [e, h, f],
        [x + 0.1, h, f],
        c,
        0.6
      )
    })
    for (let k = 0; k <= 8; k++) {
      const p = f - (d * k) / 8
      s.tube(
        [
          [l, 0, p],
          [l, h, p],
          [x, h + r, p],
          [e, h, p],
          [e, 0, p]
        ],
        0.011,
        T.biel,
        {sides: 4, caps: false}
      )
    }
    s.box(x, h + r - 0.01, z, 0.03, 0.03, d, T.biel, {bottom: true})
  }
  // Traktorek ze skrzynkami i pani od pomidorów
  parked(s, 0.62, 0.8, Math.PI, 5, 0.86)
  for (let i = 0; i < 6; i++) {
    const [x, y] = [-0.82 + (i % 3) * 0.17, Math.floor(i / 3) * 0.08]
    s.box(x, y, 0.8, 0.15, 0.07, 0.12, T.drewnoJ).box(x, y + 0.055, 0.8, 0.13, 0.03, 0.1, '#d8352a', {taper: 0.85})
  }
  figure(s, -0.28, 0.8, 0.28, '#6fa53c', {hair: '#e6c98a'})
  s.cylinder(0.92, 0, -0.7, 0.07, 0.4, '#2f78b0', {sides: 8, top: '#5a9ac8'})
  return shine(shine(s, -0.3, -0.1, 1.8, v ? '#ff90dc' : '#ffb0e6', 1.1), 0.4, -0.1, 1.6, v ? '#ff90dc' : '#ffb0e6', 0.9)
})

/** Rozlewnia kwasu chlebowego: miedziane kadzie i butelka, przy której kościół wygląda skromnie */
export const kwas = variants(2, (v, random) => {
  const s = new Shape()
  patch(s, 0, 0, 1.99, 1.99, '#a39c90', 0)
  const brick = v ? '#8d4634' : '#b5664a'
  const [x, z, w, d, h] = [-0.12, -0.4, 1.6, 1.04, 0.98]
  shell(s, x, 0, z, w, h, d, brick)
  for (const m of [-1, 0, 1])
    gableRoof(s, x + (m * w) / 3, h, z, w / 3, 0.24, d, '#4f5a62', {along: 'z', wall: brick, eave: 0, verge: 0.03})
  const f = wallOf(x, z, w, d, 0)
  slab(s, f, 0, h - 0.05, w + 0.02, 0.045, 0.03, '#d9c4a0')
  slab(s, f, 0, 0, w, 0.07, 0.015, shade(brick, 0.7), {bottom: false})
  // Za szybą lśnią kadzie
  for (const a of [-0.5, 0.02]) {
    slab(s, f, a, 0.08, 0.5, 0.74, 0.02, '#d9c4a0', {bottom: false})
    s.as({season: 'czysty'}, q => plate(q, f, a, 0.1, 0.45, 0.68, '#5a3f2a', 0.022, 0.8))
    s.as({gloss: 0.9, season: 'czysty'}, q => plate(q, f, a, 0.1, 0.32, 0.34, '#d98a4a', 0.026, 0.9))
    const e = [f.x + a, z + d / 2 + 0.026] as const
    s.as({gloss: 0.9, season: 'czysty'}, q =>
      q.tri([e[0] - 0.16, 0.44, e[1]], [e[0] + 0.16, 0.44, e[1]], [e[0], 0.62, e[1]], '#e6a05a', 0.9)
    )
    plate(s, f, a, 0.6, 0.05, 0.18, '#c9783a', 0.028, 0.6)
    for (const m of [-0.075, 0.075]) plate(s, f, a + m, 0.1, 0.012, 0.68, '#33363f', 0.03)
  }
  slab(s, f, 0.56, 0, 0.32, 0.5, 0.02, '#2f6f4a', {bottom: false})
  for (let i = 1; i < 5; i++) plate(s, f, 0.56, i * 0.1, 0.32, 0.008, '#24573a', 0.022)
  sign(s, f, 'KWAS CHLEBOWY', 0, 0.88, 0.085, null, '#ffe0a0', {neon: 0.9})
  panes(s, wallOf(x, z, w, d, 1), [-0.3, 0, 0.3], [0.24], 0.18, 0.4, random, {frame: '#d9c4a0', bars: [2, 2]})
  panes(s, wallOf(x, z, w, d, 2), spread(5, w * 0.94), [0.24], 0.18, 0.4, random, {frame: '#d9c4a0', bars: [2, 2]})
  // Butelka
  s.as({season: 'odsniezany', gloss: 0.7}, q => {
    q.lathe(
      0.82,
      0,
      -0.62,
      [
        [0.15, 0],
        [0.16, 0.05],
        [0.16, 0.92],
        [0.06, 1.24],
        [0.055, 1.52],
        [0.07, 1.54],
        [0.07, 1.62],
        [0, 1.62]
      ],
      ['#6a3f1f', '#7a4a24', '#7a4a24', '#8a5528', '#7a4a24', '#e0b32c', '#e0b32c'],
      9
    )
    q.lathe(
      0.82,
      0.3,
      -0.62,
      [
        [0.164, 0],
        [0.164, 0.44]
      ],
      '#f6e3b8',
      9
    )
    q.lathe(
      0.82,
      0.42,
      -0.62,
      [
        [0.167, 0],
        [0.167, 0.18]
      ],
      '#cf3a2e',
      9
    )
  })
  // Skrzynki, beczki, dostawa
  for (let i = 0; i < 9; i++) {
    const [px, y, pz] = [-0.84 + (i % 3) * 0.17, Math.floor(i / 3) * 0.1, 0.36]
    if (i === 8) continue
    s.box(px, y, pz, 0.15, 0.09, 0.13, nth(['#cf5a3a', '#e0b32c', '#2f6f4a'], i))
    for (let k = 0; k < 4; k++)
      s.box(px - 0.045 + (k % 2) * 0.09, y + 0.09, pz - 0.03 + Math.floor(k / 2) * 0.06, 0.03, 0.03, 0.03, '#6a3f1f', {taper: 0.5})
  }
  for (const [px, pz] of [
    [-0.3, 0.32],
    [-0.14, 0.38],
    [-0.22, 0.52]
  ] as const)
    s.lathe(
      px,
      0,
      pz,
      [
        [0.055, 0],
        [0.075, 0.08],
        [0.055, 0.17],
        [0, 0.17]
      ],
      ['#a8753f', '#a8753f', '#c99a5a'],
      8
    )
      .cylinder(px, 0.04, pz, 0.071, 0.014, T.stal, {sides: 8})
      .cylinder(px, 0.12, pz, 0.071, 0.014, T.stal, {sides: 8})
  const van = new Shape()
  parked(van, 0, 0, 0, 12, 1, 0)
  s.add(van, 0.44, 0.012, 0.5, -Math.PI / 2 + 0.05)
  figure(s, 0.1, 0.52, 0.29, '#2f6f4a')
  figure(s, 0.72, 0.36, 0.28, '#e6c98a', {hair: '#efe6d2'})
  // Degustacja: kolejka z własnymi słoikami
  s.box(-0.56, 0, 0.8, 0.44, 0.14, 0.14, T.drewno, {top: T.drewnoJ})
  for (let i = 0; i < 4; i++) s.as({gloss: 0.7}, q => q.box(-0.7 + i * 0.09, 0.14, 0.8, 0.035, 0.06, 0.035, '#a8602a'))
  for (let i = 0; i < 3; i++) figure(s, -0.24 + i * 0.13, 0.82, 0.27, nth(['#c9574b', '#6f93b8', '#e0b04a'], i))
  dumpsters(s, 0.82, 0.86, 1)
  s.box(-0.7, h + 0.1, z - 0.24, 0.12, 0.7, 0.12, brick, {top: T.czern})
  return shine(shine(s, -0.36, 0.35, 1.7, '#ffb870', 1.2), 0.5, 0.4, 1.1, '#ffd9a0', 0.6)
})
