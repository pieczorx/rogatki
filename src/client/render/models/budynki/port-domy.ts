import {Shape, shade, type Vec} from '../../kit.ts'
import {kontener, stos} from '../../statki/ladunek.ts'
import {beczka, kolo, lina, reling, skrzynia} from '../../statki/osprzet.ts'
import {fish} from '../bits.ts'
import {
  ac,
  awning,
  bench,
  bush,
  chimney,
  clockFace,
  door,
  fence,
  figure,
  flagpole,
  flatRoof,
  gableRoof,
  hipRoof,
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
  shine,
  sign,
  slab,
  spin,
  spread,
  T,
  table,
  wall,
  wallOf
} from '../miasto/klocki.ts'
import {beam, stick, turned, variants} from '../tools.ts'
import {lampaMorska, mewa, zwoj, szyld} from './port-klocki.ts'

// Domy przy nabrzeżu: jedzenie, papiery i skrzynie. Front na +Z, woda zwykle z tyłu.

const {PI} = Math
const rybka = (color: string): Shape => fish(0.06, [color, shade(color, 1.2), color])

/** Wieża ratownika: krzesło, które jest wyższe od rozsądku */
const wiezaRatownika = variants(4, (v, random) => {
  const s = new Shape()
  const [A, B] = nth(
    [
      ['#cf3a2e', T.biel],
      ['#f0bf2a', '#cf3a2e'],
      ['#2f78b0', T.biel],
      ['#e5822c', T.biel]
    ] as const,
    v
  )
  patch(s, 0, 0, 0.98, 0.98, '#e6d2a0', 0)
  for (let i = 0; i < 4; i++) patch(s, -0.28 + (i % 2) * 0.5, -0.26 + (i > 1 ? 0.5 : 0), 0.22, 0.16, '#efdcae', 1)
  const h = 0.72
  for (const x of [-1, 1])
    for (const z of [-1, 1]) beam(s, [0.3 * x, 0, 0.26 * z - 0.06], [0.2 * x, h, 0.18 * z - 0.06], 0.04, 0.04, T.biel)
  for (const x of [-1, 1]) {
    beam(s, [0.28 * x, 0.18, -0.28], [0.22 * x, 0.56, 0.12], 0.02, 0.03, T.biel)
    beam(s, [0.28 * x, 0.18, 0.18], [0.22 * x, 0.56, -0.24], 0.02, 0.03, T.biel)
  }
  s.box(0, h, -0.06, 0.52, 0.03, 0.46, T.drewnoJ, {bottom: true})
  if (v % 2) {
    // Budka z daszkiem, na zimne lato
    s.box(0, h + 0.03, -0.12, 0.44, 0.3, 0.3, A)
    s.as({season: 'czysty', gloss: 0.9}, q => plate(q, wallOf(0, -0.12, 0.44, 0.3, 0, h + 0.03), 0, 0.12, 0.34, 0.13, T.szyba, 0.006, 1))
    for (const k of [1, 3] as const)
      s.as({season: 'czysty', gloss: 0.9}, q => plate(q, wallOf(0, -0.12, 0.44, 0.3, k, h + 0.03), 0, 0.12, 0.2, 0.13, T.szyba, 0.006, 1))
    hipRoof(s, 0, h + 0.33, -0.12, 0.44, 0.13, 0.3, B, 0.12, 0.06)
    reling(
      s,
      [
        [-0.24, h + 0.03, 0.02],
        [-0.24, h + 0.03, 0.15],
        [0.24, h + 0.03, 0.15],
        [0.24, h + 0.03, 0.02]
      ],
      0.12,
      T.biel,
      {step: 0.2, r: 0.008}
    )
  } else {
    s.box(0, h + 0.03, -0.12, 0.26, 0.13, 0.16, T.biel).box(0, h + 0.16, -0.19, 0.26, 0.2, 0.03, A)
    s.box(0, h + 0.13, -0.08, 0.09, 0.14, 0.08, A, {taper: 0.85})
      .box(0, h + 0.27, -0.09, 0.07, 0.075, 0.07, '#e8b48a')
      .box(0, h + 0.335, -0.09, 0.085, 0.02, 0.085, B)
    s.box(0, h + 0.295, -0.053, 0.066, 0.02, 0.006, T.czern)
    stick(s, [0.17, h, -0.2], [0.17, h + 0.62, -0.2], 0.01, T.biel)
    s.lathe(
      0.1,
      h + 0.52,
      -0.12,
      [
        [0.34, 0],
        [0.2, 0.09],
        [0, 0.14]
      ],
      [A, B],
      9
    )
    s.lathe(
      0.1,
      h + 0.515,
      -0.12,
      [
        [0, 0.13],
        [0.34, 0]
      ],
      shade(A, 0.7),
      9
    )
  }
  for (let i = 0; i < 6; i++) s.box(0, 0.09 + i * 0.11, 0.21 - i * 0.014, 0.18, 0.018, 0.03, T.drewnoC, {bottom: true})
  for (const x of [-0.09, 0.09]) stick(s, [x, 0, 0.225], [x, h, 0.13], 0.012, T.biel)
  kolo(s, 0.235, 0.46, 0.17, 0.075)
  // Flaga: biała, czyli wolno, ale nikt nie pamięta, co znaczyła
  s.box(-0.38, 0, -0.36, 0.02, 1.3, 0.02, T.biel)
  s.as({sway: 0.4, season: 'czysty'}, q => q.box(-0.27, 1.12, -0.36, 0.2, 0.14, 0.006, v === 2 ? '#cf3a2e' : T.biel, {bottom: true}))
  s.box(0.36, 0.0, 0.32, 0.1, 0.42, 0.024, B, {taper: 0.7}).box(0.36, 0.18, 0.334, 0.05, 0.02, 0.004, A)
  mewa(s, -0.32, 0.03, 0.3, random() * 6)
  return shine(s, 0, 0.3, 0.8, '#ffd9a0', 0.4)
})

/** Wędzarnia: dym wchodzi w rybę, w deski i w sąsiadów */
const wedzarnia = variants(3, (v, random) => {
  const s = new Shape()
  const [paint, accent] = nth(
    [
      ['#6a4630', '#f0bf2a'],
      ['#4f4038', '#e5822c'],
      ['#7a5238', '#cf3a2e']
    ] as const,
    v
  )
  paving(s, 0, 0, 1.98, 1.98, 0.33, '#d9c79a')
  const [x, z, w, d, h] = [-0.3, -0.42, 1.3, 1.0, 0.62]
  s.box(x, 0, z, w, h, d, '#8f6844')
  for (const k of [0, 1, 2, 3] as const) {
    const q = wallOf(x, z, w, d, k)
    const l = k % 2 ? d : w
    for (const a of spread(Math.round(l / 0.13), l)) if (Math.round(a * 20) % 2 === 0) plate(s, q, a, 0, 0.065, h, paint, 0.004)
    slab(s, q, 0, 0, l, 0.07, 0.015, shade(paint, 0.7), {bottom: false})
  }
  const f = wallOf(x, z, w, d, 0)
  // Okienko z kolejką
  s.as({season: 'czysty'}, q => plate(q, f, -0.2, 0.2, 0.62, 0.27, '#5a3a24', 0.01, 0.8))
  slab(s, f, -0.2, 0.17, 0.7, 0.03, 0.12, T.drewnoJ)
  awning(s, f, -0.2, 0.58, 0.8, accent, T.biel, 0.2, 7)
  door(s, f, 0.44, accent, {wide: 0.2, h: 0.42, frame: T.biel, step: false})
  pane(s, wallOf(x, z, w, d, 1), 0, 0.2, 0.4, 0.22, random, {frame: T.biel, lit: 1, bars: [1, 0]})
  gableRoof(s, x, h, z, w, 0.3, d, '#454a52', {along: 'x', wall: '#8f6844', eave: 0.08, verge: 0.06})
  // Ryby na żerdzi nad dachem: złote, znaczy gotowe
  const [ry, rz] = [h + 1.0, z + 0.16]
  for (const m of [-1, 1]) {
    beam(s, [x + m * 0.58, h + 0.12, rz - 0.14], [x + m * 0.52, ry + 0.06, rz], 0.045, 0.045, T.drewnoC)
    beam(s, [x + m * 0.58, h + 0.08, rz + 0.16], [x + m * 0.52, ry + 0.06, rz], 0.045, 0.045, T.drewnoC)
  }
  s.barrel(x, ry, rz, 0.026, 1.2, T.drewno, {along: 'x', sides: 6})
  const zlota = turned(fish(0.21, ['#8f5524', '#d9963a', '#c07a2c']).look({season: 'czysty'}), 0, 0, -PI / 2)
  for (let i = 0; i < 4; i++) {
    const px = x - 0.39 + i * 0.26
    stick(s, [px, ry, rz], [px, ry - 0.1, rz], 0.008, T.biel)
    s.add(zlota, px, ry - 0.3, rz, (i % 2 ? 0.3 : -0.25) + v * 0.1)
  }
  // Piec wędzarniczy z ceglanym kominem
  const [kx, kz] = [0.62, -0.66]
  s.box(kx, 0, kz, 0.44, 0.52, 0.5, '#a5563f', {taper: 0.92}).box(kx, 0.52, kz, 0.3, 0.2, 0.34, '#94493a', {taper: 0.7})
  chimney(s, kx, 0.7, kz, 0.72, '#a5563f', 0.2)
  neon(s, q => plate(q, wallOf(kx, kz, 0.44, 0.5, 0), 0, 0.08, 0.2, 0.14, '#ff8a3a', 0.012), 0.9)
  s.as({season: 'czysty'}, q => {
    for (let i = 0; i < 4; i++)
      q.ico(kx + i * 0.06, 1.56 + i * 0.13, kz - i * 0.02, 0.08 + i * 0.026, ['#dcdad4', '#eceae4', '#cfccc6'], {jag: 0.1, seed: i + v})
  })
  for (let i = 0; i < 6; i++)
    s.barrel(kx - 0.12 + (i % 3) * 0.12 + (i > 2 ? 0.05 : 0), 0.06 + (i > 2 ? 0.1 : 0), kz + 0.42, 0.055, 0.24, T.drewno, {
      along: 'z',
      sides: 6,
      cap: '#d9b27a'
    })
  szyld(s, x, z + d / 2 + 0.09, nth(['POD FLĄDRĄ', 'WĘDZARNIA', 'Z DYMEM'], v), 0, h + 0.13, 0.1, shade(paint, 0.7), '#fff4d6', {
    deep: 0.025,
    pad: 0.025,
    neon: 0.9
  })
  // Stoliki, parasole i mewa, która je zna
  for (const [i, [tx, tz]] of (
    [
      [0.68, 0.1],
      [0.3, 0.66],
      [-0.36, 0.7]
    ] as const
  ).entries()) {
    table(s, tx, tz, T.drewnoJ)
    if (i < 2) parasol(s, tx, tz, 0.27, i % 2 ? T.biel : accent, i % 2 ? paint : T.biel, 0.44)
    s.box(tx - 0.03, 0.17, tz, 0.1, 0.012, 0.06, T.biel).add(rybka('#d9963a'), tx - 0.03, 0.2, tz, i, 0.6)
  }
  s.box(-0.84, 0, 0.42, 0.03, 0.42, 0.24, T.drewnoC)
  for (let i = 0; i < 5; i++) s.box(-0.822, 0.12 + i * 0.05, 0.42, 0.006, 0.012, 0.18 - (i % 3) * 0.03, i ? T.biel : accent)
  for (const [i, px] of [-0.64, -0.82].entries())
    figure(s, px, 0.34 + i * 0.14, 0.3 + i * 0.02, nth(['#8a6fb0', '#c9574b', '#2f8a5c'], i + v))
  s.box(0.9, 0, 0.84, 0.12, 0.2, 0.12, '#2f8a5c')
  mewa(s, 0.68, 0.2, 0.18, 1)
  mewa(s, x + 0.3, ry + 0.03, rz, random() * 6)
  lampaMorska(s, -0.92, 0.88, 0)
  return shine(s, x - 0.2, 0.3, 1.2, '#ffcf8a', 0.9)
})

/** Tawerna: krzywa z zasady, z łodzią zamiast daszku */
const tawerna = variants(3, (v, random) => {
  const s = new Shape()
  const [mur, belka, dach] = nth(
    [
      ['#e8d9b8', '#5a3f2a', '#6a4436'],
      ['#d8c0a0', '#4a3a30', '#4d5a5f'],
      ['#e0c8a8', '#6a4a30', '#7a4a34']
    ] as const,
    v
  )
  paving(s, 0, 0, 1.98, 1.98, 0.28, '#b5a78c')
  const [x, z, w, d, h, h2] = [-0.18, -0.3, 1.44, 1.2, 0.56, 0.52]
  s.box(x, 0, z, w, h, d, '#a89a86')
  // Dół z kamienia, piętro wysunięte i podparte belkami
  for (const k of [0, 1, 2, 3] as const) {
    const q = wallOf(x, z, w, d, k)
    const l = k % 2 ? d : w
    for (let i = 0; i < 9; i++)
      plate(s, q, (((i * 5) % 9) / 9 - 0.44) * l, 0.03 + ((i * 7) % 5) * 0.1, 0.13, 0.07, i % 2 ? '#968873' : '#b8aa94', 0.004)
  }
  s.box(x, h, z, w + 0.18, h2, d + 0.18, mur, {bottom: true})
  s.box(x, h, z, w + 0.2, 0.05, d + 0.2, belka, {bottom: true})
  for (const k of [0, 1, 2, 3] as const) {
    const q = wallOf(x, z, w + 0.18, d + 0.18, k, h)
    const l = (k % 2 ? d : w) + 0.18
    for (const a of spread(5, l * 1.18)) if (Math.abs(a) < l / 2) plate(s, q, a, 0, 0.05, h2, belka, 0.008)
    plate(s, q, 0, h2 - 0.05, l, 0.05, belka, 0.009)
    for (const a of k % 2 ? [0] : [-0.32, 0.32])
      pane(s, q, a, 0.21, 0.2, 0.2, random, {frame: belka, lit: 1, bars: [1, 1], glass: '#c9a24a'})
  }
  gableRoof(s, x, h + h2, z, w + 0.18, 0.52, d + 0.18, dach, {along: 'z', wall: mur, eave: 0.1, verge: 0.1})
  const g = wall(x, z + d / 2 + 0.09, 0, h + h2)
  pane(s, g, 0, 0.1, 0.18, 0.18, random, {frame: belka, lit: 1, glass: '#c9a24a', bars: [1, 1]})
  chimney(s, x + 0.5, h + h2 + 0.1, z - 0.34, 0.5, '#8a7a68', 0.14)
  const f = wallOf(x, z, w, d, 0)
  door(s, f, 0.0, '#7a3f26', {wide: 0.26, h: 0.44, frame: belka, step: false, lamp: true})
  for (const a of [-0.45, 0.45]) pane(s, f, a, 0.18, 0.26, 0.22, random, {frame: belka, lit: 1, bars: [2, 1], glass: '#c9a24a'})
  // Pół łodzi nad wejściem i szyld z dorszem, który widział wiele
  const luk = new Shape().look({season: 'czysty', gloss: 0.3})
  const rim: Vec[] = Array.from({length: 7}, (_, i): Vec => {
    const t = i / 6
    return [-0.42 + t * 0.84, 0.1 * Math.abs(t - 0.5) * 2, 0.26 * Math.sin(Math.PI * t) ** 0.7]
  })
  for (let i = 1; i < 7; i++) {
    const [p, q] = [rim[i - 1]!, rim[i]!]
    const c = i % 2 ? '#cf3a2e' : '#c23428'
    luk.quad([p[0], p[1], p[2]], [q[0], q[1], q[2]], [q[0] * 0.86, 0.16, 0], [p[0] * 0.86, 0.16, 0], c)
    luk.quad([q[0], q[1], q[2]], [p[0], p[1], p[2]], [p[0] * 0.86, 0.15, 0], [q[0] * 0.86, 0.15, 0], '#7a5a3a')
    stick(luk, [p[0], p[1], p[2] + 0.004], [q[0], q[1], q[2] + 0.004], 0.014, T.biel)
  }
  s.add(luk, x, h - 0.17, z + d / 2 + 0.004)
  beam(s, [x + 0.86, h + 0.42, z + 0.5], [x + 1.1, h + 0.42, z + 0.5], 0.03, 0.03, T.czern, {caps: true})
  s.box(x + 1.0, h + 0.12, z + 0.5, 0.24, 0.26, 0.03, '#3a2a20', {bottom: true})
  for (const m of [1, -1]) s.add(rybka('#8fa3b0'), x + 1.0, h + 0.25, z + 0.5 + 0.026 * m, m > 0 ? 0 : Math.PI, 1.5)
  szyld(s, x, z + d / 2 + 0.1, nth(['SUCHY DORSZ', 'TAWERNA', 'POD WANTĄ'], v), 0, h + 0.1, 0.085, '#3a2a20', '#ffcf6a', {
    deep: 0.02,
    pad: 0.025,
    neon: 0.9
  })
  // Beczki zamiast stołów, kotwica zamiast rzeźby
  for (const [i, [bx, bz]] of (
    [
      [0.74, 0.62],
      [0.36, 0.78],
      [-0.62, 0.72]
    ] as const
  ).entries()) {
    beczka(s, bx, 0, bz, 0.1, i % 2 ? '#8a5a33' : T.drewno)
    for (const k of [0, 1])
      s.cylinder(bx - 0.03 + k * 0.06, 0.225, bz + 0.02 - k * 0.04, 0.02, 0.045, k ? '#f0bf2a' : '#e8c878', {sides: 6, top: T.biel})
  }
  figure(s, 0.56, 0.62, 0.32, '#33506b', {hair: '#cfd0cc'})
  figure(s, -0.44, 0.76, 0.33, T.biel, {hair: '#7a3f26'})
  const [ax, az] = [-0.86, 0.5]
  stick(s, [ax, 0.02, az], [ax - 0.06, 0.62, az - 0.02], 0.026, T.czern)
  stick(s, [ax - 0.18, 0.5, az], [ax + 0.08, 0.53, az], 0.02, T.czern)
  for (const m of [1, -1]) beam(s, [ax, 0.03, az], [ax + 0.16 * m, 0.18, az + 0.02], 0.045, 0.045, T.czern, {tip: 0.4})
  lina(s, [ax - 0.06, 0.6, az], [ax + 0.14, 0.02, az + 0.2], 0.012, '#d8c8a0')
  zwoj(s, 0.86, -0.7, 0.08, 0)
  skrzynia(s, 0.8, 0, -0.3, 0.2, undefined, 0.4)
  mewa(s, x, h + h2 + 0.56, z + 0.5, random() * 6)
  lampaMorska(s, 0.9, 0.9, 0)
  return shine(s, x, 0.6, 1.4, '#ffb45a', 1)
})

/** Hala rybna: łuk z blachy, stoły z lodem i kot na stanowisku kontroli jakości */
const halaRybna = variants(3, (v, random) => {
  const s = new Shape()
  const [paint, roofing] = nth(
    [
      ['#2f8fa0', '#c3cad0'],
      ['#c9574b', '#8d97a5'],
      ['#3f8f6f', '#d8b07c']
    ] as const,
    v
  )
  paving(s, 0, 0, 2.98, 2.98, 0.4, '#bfb9ab')
  const [z0, z1, w, h] = [-1.36, 0.5, 2.5, 0.62]
  const n = 9
  const at = (i: number, k = 1): Vec => [Math.cos((i / n) * Math.PI) * (w / 2) * k, h + Math.sin((i / n) * Math.PI) * 0.72 * k, 0]
  for (const m of [1, -1]) {
    s.box((w / 2 - 0.05) * m, 0, (z0 + z1) / 2, 0.1, h, z1 - z0, T.ceglaC)
    const q = wall((w / 2) * m, (z0 + z1) / 2, (m * Math.PI) / 2)
    for (const a of spread(4, z1 - z0)) pane(s, q, a, 0.16, 0.28, 0.32, random, {frame: T.biel, lit: 1, bars: [1, 1]})
  }
  // Dach łukowy z żebrami
  for (let i = 0; i < n; i++) {
    const [p, q] = [at(i), at(i + 1)]
    const c = i === 3 || i === 5 ? T.szyba : i % 2 ? roofing : shade(roofing, 0.93)
    s.as({gloss: c === T.szyba ? 0.8 : 0.4}, g =>
      g.quad([p[0], p[1], z1 + 0.08], [p[0], p[1], z0 - 0.06], [q[0], q[1], z0 - 0.06], [q[0], q[1], z1 + 0.08], c, c === T.szyba ? 0.7 : 0)
    )
    s.quad(
      [p[0], p[1] - 0.03, z0 - 0.06],
      [p[0], p[1] - 0.03, z1 + 0.08],
      [q[0], q[1] - 0.03, z1 + 0.08],
      [q[0], q[1] - 0.03, z0 - 0.06],
      shade(roofing, 0.6)
    )
    for (const z of [z1 + 0.085, z0 - 0.065]) beam(s, [p[0], p[1], z], [q[0], q[1], z], 0.05, 0.08, paint, {caps: true})
    // Szyba w tylnym łuku, żeby było widać morze
    s.as({season: 'czysty', gloss: 0.7}, g =>
      g
        .tri([0, h, z0 + 0.02], [q[0] * 0.98, q[1] - 0.02, z0 + 0.02], [p[0] * 0.98, p[1] - 0.02, z0 + 0.02], T.szyba, 0.7)
        .tri([0, h, z0 + 0.03], [p[0] * 0.98, p[1] - 0.02, z0 + 0.03], [q[0] * 0.98, q[1] - 0.02, z0 + 0.03], T.szybaC, 0.7)
    )
  }
  s.box(0, 0, z0 + 0.02, w, h, 0.08, T.ceglaC)
  const back = wall(0, z0 - 0.02, Math.PI)
  for (const a of [-0.8, 0.8]) pane(s, back, a, 0.18, 0.34, 0.3, random, {frame: T.biel, lit: 1, bars: [1, 1]})
  plate(s, back, 0, 0, 0.6, 0.5, paint, 0.01)
  for (let i = 0; i < 4; i++) plate(s, back, 0, 0.08 + i * 0.11, 0.58, 0.012, shade(paint, 0.7), 0.014)
  for (let i = 1; i < n; i++) beam(s, [0, h, z0], [at(i)[0] * 0.98, at(i)[1] - 0.03, z0], 0.03, 0.03, paint)
  for (const x of [-0.62, 0.62]) for (const z of [z1 - 0.06, -0.4]) s.box(x, 0, z, 0.07, h + 0.5, 0.07, paint)
  s.box(0, h - 0.02, z1 + 0.02, w, 0.07, 0.07, paint, {bottom: true})
  szyld(s, 0, z1 + 0.07, 'HALA RYBNA', 0, h + 0.28, 0.17, paint, '#fff4d6', {deep: 0.03, pad: 0.04, neon: 0.9})
  clockFace(s, wall(0, z1 + 0.1, 0), 0, h + 0.55, 0.09, T.czern)
  // Lady z lodem: dorsz, śledź i coś, co się rusza
  const ryby = ['#8fa3b0', '#d8d2c4', '#e08a5a', '#6f8fa8', '#c9574b']
  for (const [r, z] of [-0.86, -0.2, 0.36].entries())
    for (const m of [1, -1]) {
      s.box(0.6 * m, 0, z, 0.84, 0.2, 0.3, r % 2 ? T.biel : paint, {top: '#dff2fa'})
      s.box(0.6 * m, 0.2, z, 0.8, 0.03, 0.26, '#e8f6fc', {taper: 0.95})
      for (let i = 0; i < 4; i++)
        s.add(
          rybka(nth(ryby, i + r * 2 + (m > 0 ? 1 : 0) + v)),
          0.6 * m - 0.28 + i * 0.19,
          0.265,
          z + ((i % 2) - 0.5) * 0.06,
          1.2 + (i % 3) * 0.2,
          0.85
        )
    }
  for (const [i, [x, z]] of (
    [
      [0, -0.9],
      [0.1, -0.16],
      [-0.12, 0.4]
    ] as const
  ).entries())
    figure(s, x, z, 0.32, nth([T.biel, '#e5822c', '#33506b'], i), {hair: i ? '#8a5a33' : '#cfd0cc'})
  for (const z of [-0.8, 0.0]) neon(s, q => q.box(0, h + 0.42, z, 0.5, 0.03, 0.06, '#fff4d6'))
  // Przed halą: skrzynki, waga i wielka obracana ryba
  for (const [i, [x, z, y]] of (
    [
      [-1.15, 0.86, 0],
      [-0.95, 0.9, 0],
      [-1.05, 0.88, 0.1],
      [1.1, 0.86, 0],
      [1.15, 1.1, 0]
    ] as const
  ).entries()) {
    s.box(x, y, z, 0.19, 0.09, 0.14, nth(['#2f78b0', '#cf3a2e', '#f0bf2a'], i), {top: '#dff2fa'})
    if (i !== 0) s.add(rybka(nth(ryby, i)), x, y + 0.12, z, 0.4 * i, 0.7)
  }
  s.box(0.95, 0, 1.24, 0.07, 1.0, 0.07, T.stal)
  const znak = new Shape().look({season: 'czysty', gloss: 0.7})
  znak.add(fish(0.26, ['#e5822c', '#f0a04a', '#e5822c']), 0, 0.12, 0)
  spin(s, {shape: znak, x: 0.95, y: 1.02, z: 1.24, axis: 'y', spins: 70})
  // Kot
  s.box(-0.4, 0, 0.86, 0.09, 0.11, 0.16, '#d98a2e', {taper: 0.85}).box(-0.4, 0.1, 0.94, 0.085, 0.075, 0.07, '#d98a2e')
  for (const m of [1, -1]) s.box(-0.4 + 0.025 * m, 0.17, 0.94, 0.024, 0.03, 0.02, '#d98a2e', {taper: 0.2})
  s.add(rybka('#8fa3b0'), -0.4, 0.03, 1.08, 1.6, 0.6)
  bench(s, 0.1, 1.3, Math.PI)
  lampaMorska(s, -1.36, 1.36, 0)
  lampaMorska(s, 1.36, 0.7, 0)
  mewa(s, 0.4, h + 0.74, -0.4, 2)
  mewa(s, -0.72, 0.03, 1.2, random() * 6)
  return shine(s, 0, 0.7, 1.6, '#ffe2ac', 0.9)
})

/** Latarnia Rozespana: czerwony walec na białym domu, a na szczycie soczewka, która naprawdę się obraca */
const latarnia = variants(2, (v, random) => {
  const s = new Shape()
  const [A, B] = nth(
    [
      ['#3f6f9f', T.biel],
      ['#7a5a9a', T.biel]
    ] as const,
    v
  )
  s.as({season: 'trawa'}, q => q.box(0, 0, 0, 1.98, 0.05, 1.98, '#8fae5a', {taper: 0.98}))
  patch(s, 0.1, 0.72, 0.3, 0.5, '#d9c79a', 1)
  s.box(0, 0.04, 0.72, 0.3, 0.014, 0.52, '#d9c79a')
  const [tx, tz] = [-0.18, -0.3]
  // Dom latarnika
  s.box(0.44, 0.04, -0.12, 0.78, 0.44, 0.62, T.biel)
  const f = wallOf(0.44, -0.12, 0.78, 0.62, 0, 0.04)
  door(s, f, -0.12, A, {wide: 0.2, h: 0.36, frame: A, step: false, lamp: true})
  pane(s, f, 0.2, 0.15, 0.17, 0.17, random, {frame: A, lit: 1, bars: [1, 1], flowers: true})
  for (const k of [1, 2] as const)
    pane(s, wallOf(0.44, -0.12, 0.78, 0.62, k, 0.04), 0.05, 0.15, 0.17, 0.17, random, {frame: A, lit: 1, bars: [1, 1]})
  gableRoof(s, 0.44, 0.48, -0.12, 0.78, 0.3, 0.62, A, {along: 'x', wall: T.biel, eave: 0.07, verge: 0.05})
  chimney(s, 0.62, 0.62, -0.24, 0.26, T.cegla, 0.09)
  // Wieża: mur na dole, stalowy walec na górze
  s.lathe(
    tx,
    0.04,
    tz,
    [
      [0.44, 0],
      [0.4, 0.5],
      [0.36, 1.0],
      [0.4, 1.04],
      [0.4, 1.09]
    ],
    [B, shade(B, 0.97), A, A],
    12
  )
  s.lathe(
    tx,
    1.13,
    tz,
    [
      [0.32, 0],
      [0.31, 0.26],
      [0.3, 0.5],
      [0.29, 0.76],
      [0.28, 1.0]
    ],
    [A, shade(A, 1.12), A, shade(A, 1.12)],
    12
  )
  for (let i = 0; i < 12; i++) {
    const g = (i / 12) * Math.PI * 2
    s.ico(tx + Math.cos(g) * 0.312, 1.38, tz + Math.sin(g) * 0.312, 0.012, shade(A, 0.7))
  }
  for (const [y, g, r] of [
    [0.34, 0, 0.42],
    [0.72, 0.9, 0.39],
    [1.34, 0, 0.312],
    [1.78, -0.8, 0.3],
    [0.62, 3.4, 0.4]
  ] as const) {
    const q = wall(tx + Math.sin(g) * r, tz + Math.cos(g) * r, g, y)
    pane(s, q, 0, 0, 0.09, 0.15, random, {frame: v ? '#33506b' : T.biel, lit: 1})
  }
  // Galeria i laterna
  const y = 2.13
  s.cylinder(tx, y, tz, 0.42, 0.05, '#33343c', {sides: 12, r2: 0.44})
  const ring = Array.from({length: 13}, (_, i): Vec => [
    tx + Math.cos((i / 12) * Math.PI * 2) * 0.41,
    y + 0.05,
    tz + Math.sin((i / 12) * Math.PI * 2) * 0.41
  ])
  reling(s, ring, 0.16, '#33343c', {step: 0.5, r: 0.009})
  s.cylinder(tx, y + 0.05, tz, 0.24, 0.1, B, {sides: 10})
  for (let i = 0; i < 8; i++) {
    const g = (i / 8) * Math.PI * 2
    stick(
      s,
      [tx + Math.cos(g) * 0.23, y + 0.15, tz + Math.sin(g) * 0.23],
      [tx + Math.cos(g) * 0.23, y + 0.47, tz + Math.sin(g) * 0.23],
      0.012,
      '#33343c'
    )
  }
  s.lathe(
    tx,
    y + 0.47,
    tz,
    [
      [0.29, 0],
      [0.28, 0.04],
      [0.16, 0.18],
      [0.05, 0.24]
    ],
    ['#33343c', A, A],
    10
  )
  // Szlafmyca w paski, z pomponem opadającym na bok
  const czapka: readonly (readonly [number, number, number])[] = [
    [0, 0.5, 0.31],
    [0.01, 0.64, 0.27],
    [0.06, 0.79, 0.21],
    [0.17, 0.89, 0.15],
    [0.31, 0.89, 0.1],
    [0.42, 0.79, 0.055]
  ]
  s.as({season: 'odsniezany'}, q => {
    q.cylinder(tx, y + 0.44, tz, 0.34, 0.1, T.biel, {sides: 12})
    const n = 10
    const at = (i: number, k: number): Vec => {
      const [px, py, r] = czapka[k]!
      // Pierścienie kładą się razem z czapką, inaczej czubek byłby spłaszczony
      const lean = k * 0.32
      const [c, w] = [Math.cos((i / n) * Math.PI * 2) * r, -Math.sin((i / n) * Math.PI * 2) * r]
      return [tx + px + c * Math.cos(lean), y + py - c * Math.sin(lean), tz + w]
    }
    for (let k = 0; k < czapka.length - 1; k++)
      for (let i = 0; i < n; i++) q.quad(at(i, k), at(i + 1, k), at(i + 1, k + 1), at(i, k + 1), k % 2 ? T.biel : A)
    q.ico(tx + 0.46, y + 0.7, tz, 0.085, T.biel, {detail: 1, jag: 0.08})
  })
  // Zamknięte oczy: na dyżurze się nie śpi, tylko odpoczywa
  const twarz = wall(tx, tz + 0.31, 0, 1.74)
  for (const m of [-1, 1]) {
    const luk = Array.from({length: 5}, (_, i): Vec =>
      on(
        twarz,
        m * 0.12 + (i / 4 - 0.5) * 0.17,
        0.03 - Math.sin((i / 4) * Math.PI) * 0.06,
        0.012 - Math.abs(m * 0.12 + (i / 4 - 0.5) * 0.17) ** 2 * 1.5
      )
    )
    s.tube(luk, 0.02, '#23242b', {sides: 4})
  }
  // Soczewka: dwa jasne snopy, a między nimi ciemno
  const lampa = new Shape().look({season: 'czysty'})
  lampa.box(0, 0, 0, 0.07, 0.24, 0.16, '#33343c')
  neon(lampa, q => {
    for (const m of [1, -1]) {
      q.barrel(0.07 * m, 0.13, 0, 0.1, 0.07, '#fff6d8', {sides: 8})
      beam(q, [0.1 * m, 0.13, 0], [0.86 * m, 0.13, 0], 0.13, 0.13, '#fff1c0', {tip: 0.06})
    }
  })
  spin(s, {shape: lampa, x: tx, y: y + 0.16, z: tz, axis: 'y', spins: 130})
  // Ogródek latarnika: hamak, bo kiedyś trzeba spać
  fence(s, -0.92, 0.92, -0.2, 0.92, 'sztachety', T.biel, 0.17)
  fence(s, 0.2, 0.92, 0.92, 0.92, 'sztachety', T.biel, 0.17)
  for (const x of [-0.84, -0.32]) s.box(x, 0.04, 0.5, 0.04, 0.34, 0.04, T.drewnoC)
  for (let i = 0; i < 4; i++) {
    const dip = (k: number): Vec => [-0.82 + k * 0.12, 0.34 - Math.sin((k / 4) * Math.PI) * 0.16, 0.5]
    beam(s, dip(i), dip(i + 1), 0.16, 0.012, i % 2 ? '#f0bf2a' : '#c9574b', {caps: true})
  }
  s.box(-0.58, 0.19, 0.5, 0.2, 0.05, 0.08, '#33506b').box(-0.44, 0.23, 0.5, 0.06, 0.05, 0.06, '#e8b48a')
  bush(s, 0.78, 0.62, 0.13, 2)
  mewa(s, 0.44, 0.81, -0.12, random() * 6)
  shine(s, tx, tz + 0.9, 2.6, '#ffeab0', 1)
  return shine(s, 0.4, 0.4, 0.9, '#ffd9a0', 0.7)
})

/** Ceglany magazyn: cztery bramy, wszystkie czwarte */
const magazyn = variants(3, (v, random) => {
  const s = new Shape()
  const [mur, akcent] = nth(
    [
      [T.cegla, '#33506b'],
      ['#8a6a58', '#2f8a5c'],
      ['#a8553c', '#4b505b']
    ] as const,
    v
  )
  patch(s, 0, 0, 2.98, 2.98, '#a5a298', 0)
  const [x, z, w, d, h] = [0, -0.5, 2.8, 1.7, 0.98]
  s.box(x, 0, z, w, h, d, mur)
  for (const k of [0, 1, 2, 3] as const) {
    const q = wallOf(x, z, w, d, k)
    const l = k % 2 ? d : w
    for (const a of spread(k % 2 ? 4 : 5, l + (k % 2 ? 0.42 : 0.5)))
      if (Math.abs(a) < l / 2 + 0.01)
        slab(s, q, Math.max(-l / 2 + 0.05, Math.min(l / 2 - 0.05, a)), 0, 0.1, h, 0.03, shade(mur, 0.88), {bottom: false})
    slab(s, q, 0, h - 0.07, l, 0.07, 0.045, shade(mur, 1.12))
    if (k) panes(s, q, spread(k % 2 ? 3 : 4, l), [0.58], 0.24, 0.24, random, {frame: T.biel, lit: 0.6, bars: [2, 1], sill: shade(mur, 0.8)})
  }
  // Dwa dachy obok siebie, ze świetlikami
  for (const m of [1, -1])
    gableRoof(s, 0.7 * m, h, z, 1.4, 0.36, d, m > 0 ? '#6a4a40' : '#74524a', {along: 'z', wall: shade(mur, 1.05), eave: 0.0, verge: 0.05})
  const f = wallOf(x, z, w, d, 0)
  for (const [i, a] of spread(4, w).entries()) {
    const open = i === (v + 1) % 4
    plate(s, f, a, 0.14, 0.44, 0.52, open ? '#23262d' : akcent, 0.012)
    if (!open) for (let k = 0; k < 5; k++) plate(s, f, a, 0.2 + k * 0.1, 0.42, 0.012, shade(akcent, 0.75), 0.016)
    else s.box(a - 0.06, 0.14, z + d / 2 - 0.02, 0.2, 0.2, 0.1, '#c98f54')
    sign(s, f, '4', a, 0.79, 0.12, T.zolty, T.czern, {deep: 0.012, pad: 0.025, neon: 0.2, wide: 0.17})
  }
  s.box(0, 0, z + d / 2 + 0.19, w, 0.14, 0.38, T.beton, {top: T.plyta})
  for (let i = 0; i < 14; i++) if (i % 2) s.box(-1.3 + i * 0.2, 0.04, z + d / 2 + 0.382, 0.2, 0.06, 0.004, T.zolty)
  s.box(0, 0.74 + 0.16, z + d / 2 + 0.17, w - 0.1, 0.03, 0.4, shade(akcent, 1.1), {bottom: true})
  szyld(s, 0, z + d / 2 + 0.06, 'MAGAZYN PORTOWY', 0, h + 0.17, 0.13, akcent, '#fff4d6', {deep: 0.03, pad: 0.035, neon: 0.7})
  // Plac: palety, kontener i wózek widłowy w połowie skrętu
  kontener(s, -1.0, 0, 1.12, 0.8, nth(['#2f78b7', '#e07a2a', '#c4392c'], v), 0.05)
  const wozek = new Shape().look({season: 'czysty', gloss: 0.4})
  wozek.box(0, 0.05, 0, 0.26, 0.12, 0.16, '#f0bf2a').box(-0.1, 0.17, 0, 0.07, 0.08, 0.15, T.czern)
  for (const a of [-0.09, 0.09]) for (const m of [1, -1]) wozek.barrel(a, 0.045, 0.085 * m, 0.045, 0.03, T.czern, {along: 'z', sides: 7})
  for (const m of [1, -1]) {
    stick(wozek, [0.06, 0.17, 0.07 * m], [0.02, 0.36, 0.07 * m], 0.01, T.czern)
    wozek.box(0.15, 0.03, 0.05 * m, 0.018, 0.44, 0.018, T.stal).box(0.24, 0.12, 0.05 * m, 0.18, 0.012, 0.025, T.stal, {bottom: true})
  }
  wozek
    .box(-0.02, 0.36, 0, 0.18, 0.014, 0.17, T.czern, {bottom: true})
    .box(-0.03, 0.17, 0, 0.07, 0.12, 0.08, '#e5822c')
    .box(-0.03, 0.28, 0, 0.055, 0.06, 0.055, '#e8b48a')
  wozek.box(0.27, 0.135, 0, 0.17, 0.15, 0.17, '#c98f54')
  s.add(wozek, 0.36, 0, 0.98, 0.7)
  for (const [i, [px, pz]] of (
    [
      [1.0, 0.9],
      [1.24, 0.9],
      [1.1, 1.2]
    ] as const
  ).entries()) {
    skrzynia(s, px, 0, pz, 0.2, undefined, i * 0.2)
    if (i < 2) skrzynia(s, px + 0.03, 0.18, pz, 0.15, undefined, i * 0.5 + 0.3)
  }
  beczka(s, -0.3, 0, 1.2, 0.08, '#cf3a2e')
  beczka(s, -0.12, 0, 1.24, 0.08, '#2f78b0')
  s.box(-0.06, 0.14, z + d / 2 + 0.26, 0.07, 0.07, 0.13, '#4b505b', {taper: 0.85}).box(
    -0.06,
    0.2,
    z + d / 2 + 0.33,
    0.06,
    0.055,
    0.05,
    '#4b505b'
  )
  figure(s, 0.7, 1.3, 0.32, '#33506b', {hair: '#f0bf2a'})
  for (const px of [-1.36, 1.36]) lampaMorska(s, px, 1.36, 0, 0.8)
  mewa(s, 0.7, h + 0.37, z, random() * 6)
  return shine(s, 0, 0.8, 1.6, '#ffd9a0', 0.8)
})

/** Kapitanat: szklana głowa na chudej szyi, z której widać wszystkie błędy */
const kapitanat = variants(3, (v, random) => {
  const s = new Shape()
  const [paint, akcent] = nth(
    [
      [T.biel, '#2f78b0'],
      ['#d8d2c4', '#cf3a2e'],
      [T.biel, '#2f8a5c']
    ] as const,
    v
  )
  paving(s, 0, 0, 1.98, 1.98, 0.33, T.plyta)
  const [x, z] = [-0.1, -0.2]
  s.box(x, 0, z, 1.56, 0.62, 1.2, paint)
  for (const k of [0, 1, 2, 3] as const) {
    const q = wallOf(x, z, 1.56, 1.2, k)
    const l = k % 2 ? 1.2 : 1.56
    s.as({season: 'czysty', gloss: 0.9}, g => {
      for (const a of spread(k % 2 ? 4 : 5, l * 0.96))
        if (!(k === 0 && Math.abs(a) < 0.1))
          plate(g, q, a, 0.24, (l * 0.96) / (k % 2 ? 4 : 5) - 0.04, 0.24, T.szyba, 0.008, a > 0 ? 1 : 0.6)
    })
    slab(s, q, 0, 0.12, l, 0.05, 0.012, akcent, {bottom: false})
  }
  door(s, wallOf(x, z, 1.56, 1.2, 0), 0, akcent, {wide: 0.24, h: 0.42, frame: T.stal, step: false, lamp: true, roof: akcent})
  flatRoof(s, x, 0.62, z, 1.56, 1.2, shade(paint, 0.9), {floor: T.papa})
  szyld(s, x, z + 0.62, 'KAPITANAT', 0, 0.78, 0.13, akcent, '#fff4d6', {deep: 0.03, pad: 0.03, neon: 0.9})
  // Trzon wieży i głowa
  const [tx, tz] = [x + 0.24, z - 0.2]
  s.lathe(
    tx,
    0.62,
    tz,
    [
      [0.27, 0],
      [0.22, 0.4],
      [0.21, 1.1],
      [0.32, 1.36]
    ],
    [paint, shade(paint, 0.96), paint],
    10
  )
  for (let i = 0; i < 4; i++) {
    const g = 0.2
    pane(s, wall(tx + Math.sin(g) * 0.225, tz + Math.cos(g) * 0.225, g, 0.86 + i * 0.24), 0, 0, 0.08, 0.12, random, {frame: akcent, lit: 1})
  }
  const y = 1.98
  s.lathe(
    tx,
    y,
    tz,
    [
      [0.34, 0],
      [0.5, 0.06],
      [0.5, 0.12]
    ],
    [shade(paint, 0.8), akcent],
    10
  )
  s.as({season: 'czysty', gloss: 0.95}, q =>
    q.lathe(
      tx,
      y + 0.12,
      tz,
      [
        [0.42, 0],
        [0.5, 0.3]
      ],
      T.szyba,
      10
    )
  )
  for (let i = 0; i < 10; i++) {
    const g = ((i + 0.0) / 10) * Math.PI * 2
    const w = wall(tx + Math.sin(g + Math.PI / 10) * 0.44, tz + Math.cos(g + Math.PI / 10) * 0.44, g + Math.PI / 10, y + 0.12)
    const at = (a: number, b: number, o: number): Vec => [w.x + w.rx * a + w.ox * o, w.y + b, w.z + w.rz * a + w.oz * o]
    s.as({season: 'czysty', gloss: 0.95}, q =>
      q.quad(at(-0.12, 0.02, -0.02), at(0.12, 0.02, -0.02), at(0.135, 0.27, 0.05), at(-0.135, 0.27, 0.05), i % 3 ? '#7fb0c8' : '#a8d0e0', 1)
    )
  }
  s.lathe(
    tx,
    y + 0.42,
    tz,
    [
      [0.56, 0],
      [0.56, 0.05],
      [0.3, 0.12]
    ],
    [akcent, shade(paint, 0.94)],
    10
  )
  s.cylinder(tx, y + 0.54, tz, 0.3, 0.02, T.papa, {sides: 10})
  s.box(tx, y + 0.54, tz, 0.05, 0.5, 0.05, T.biel)
  stick(s, [tx - 0.22, y + 0.84, tz], [tx + 0.22, y + 0.84, tz], 0.01, T.biel)
  s.cylinder(tx + 0.16, y + 0.55, tz + 0.12, 0.08, 0.1, T.biel, {sides: 7, r2: 0.05})
  const radar = new Shape().look({season: 'czysty', gloss: 0.5})
  radar.box(0, 0, 0, 0.05, 0.05, 0.05, T.stal).box(0, 0.04, 0, 0.62, 0.07, 0.05, akcent, {bottom: true})
  spin(s, {shape: radar, x: tx, y: y + 1.04, z: tz, axis: 'y', spins: 260})
  neon(s, q => q.ico(tx + 0.22, y + 0.88, tz, 0.026, '#ff4a3a'))
  // Maszt sygnałowy: kula w górę znaczy „zaraz wracam”
  s.box(0.78, 0, 0.62, 0.03, 1.5, 0.03, T.biel)
  stick(s, [0.52, 1.2, 0.62], [0.96, 1.2, 0.62], 0.01, T.biel)
  s.ico(0.58, 1.06, 0.62, 0.05, T.czern)
  s.as({season: 'czysty', sway: 0.35}, q => {
    for (let i = 0; i < 4; i++)
      q.box(0.9, 1.08 - i * 0.12, 0.62, 0.12, 0.09, 0.006, nth(['#f0bf2a', '#cf3a2e', T.biel, '#2f78b0'], i + v), {bottom: true})
  })
  ac(s, x - 0.5, 0.64, z + 0.3, 0.2)
  bench(s, -0.6, 0.72, 0)
  figure(s, 0.3, 0.72, 0.33, T.granat, {hair: T.biel})
  figure(s, 0.46, 0.76, 0.32, '#e5822c')
  kolo(s, x - 0.62, 0.42, z + 0.62, 0.07)
  zwoj(s, -0.82, 0.8, 0.08, 0)
  mewa(s, tx - 0.2, y + 0.55, tz - 0.12, random() * 6)
  shine(s, tx, tz, 1.4, '#cfeaff', 0.7)
  return shine(s, x, 0.6, 1.2, '#ffd9a0', 0.8)
})

/** Dźwig portowy na czterech nogach, z ładunkiem, który wisi od piątku */
const dzwig = variants(3, (v, random) => {
  const s = new Shape()
  const c = nth(['#2f78b0', '#e0a92e', '#c4392c'], v)
  patch(s, 0, 0, 1.98, 1.98, '#a5a298', 0)
  for (const x of [-0.62, 0.62]) {
    s.box(x, 0, 0, 0.06, 0.035, 1.94, T.stal)
    for (const z of [-0.5, 0.5]) {
      beam(s, [x, 0.08, z], [x * 0.52, 1.02, z * 0.52], 0.11, 0.11, c)
      s.box(x, 0, z, 0.15, 0.1, 0.24, T.czern)
    }
    beam(s, [x * 0.8, 0.46, -0.4], [x * 0.8, 0.46, 0.4], 0.06, 0.07, shade(c, 0.85))
  }
  for (const z of [-0.4, 0.4]) beam(s, [-0.5, 0.46, z], [0.5, 0.46, z], 0.06, 0.07, shade(c, 0.85))
  s.box(0, 1.0, 0, 0.8, 0.09, 0.7, c, {bottom: true})
  s.cylinder(0, 1.09, 0, 0.26, 0.08, T.stal, {sides: 10})
  // Maszynownia z kabiną i ramieniem nad wodę (-Z)
  s.box(0, 1.17, 0.16, 0.5, 0.36, 0.7, c, {top: shade(c, 0.8)})
  for (const k of [1, 3] as const)
    for (let i = 0; i < 4; i++) plate(s, wallOf(0, 0.16, 0.5, 0.7, k, 1.17), 0.1, 0.08 + i * 0.06, 0.36, 0.02, shade(c, 0.65), 0.006)
  s.box(0, 1.2, 0.56, 0.44, 0.26, 0.16, T.czern)
  s.box(0.3, 1.14, -0.24, 0.2, 0.28, 0.26, T.biel, {bottom: true, top: c})
  s.as({season: 'czysty', gloss: 0.95}, q => {
    plate(q, wall(0.3, -0.37, Math.PI, 1.14), 0, 0.06, 0.16, 0.18, T.szyba, 0.006, 1)
    plate(q, wall(0.4, -0.24, Math.PI / 2, 1.14), 0, 0.06, 0.2, 0.18, T.szyba, 0.006, 1)
  })
  sign(s, wall(-0.25, 0.16, -Math.PI / 2, 1.17), nth(['PORT', 'HEJ HOP', 'DO GÓRY'], v), 0, 0.2, 0.1, null, T.biel, {neon: 0.7})
  const [foot, tip] = [
    [0, 1.42, -0.1],
    [0, 2.86, -0.92]
  ] as const
  const at = (t: number, x: number, u: number): Vec => [
    x * 0.13 * (1 - t * 0.62),
    foot[1] + (tip[1] - foot[1]) * t + u * 0.05 * (1 - t * 0.5),
    foot[2] + (tip[2] - foot[2]) * t + u * 0.08 * (1 - t * 0.5)
  ]
  for (const x of [1, -1]) for (const u of [1, -1]) stick(s, at(0, x, u), at(1, x, u), 0.018, c)
  for (let i = 0; i < 7; i++) {
    for (const x of [1, -1]) stick(s, at(i / 7, x, -1), at((i + 1) / 7, x, 1), 0.01, c)
    for (const u of [1, -1]) stick(s, at(i / 7, 1, u), at((i + 1) / 7, -1, u), 0.01, c)
  }
  beam(s, [0, 1.52, 0.3], [0, 2.3, 0.16], 0.07, 0.07, c, {caps: true})
  for (const x of [0.05, -0.05]) {
    stick(s, [x, 2.3, 0.16], [x, tip[1], tip[2]], 0.008, T.czern)
    stick(s, [x, 2.3, 0.16], [x, 1.46, 0.6], 0.008, T.czern)
    stick(s, [x * 0.6, tip[1], tip[2]], [x * 0.6, 1.42, tip[2]], 0.007, T.czern)
  }
  s.box(0, 1.3, tip[2], 0.08, 0.13, 0.07, T.zolty)
  neon(s, q => q.ico(0, tip[1] + 0.05, tip[2], 0.03, '#ff5a3a'))
  // Ładunek: fortepian, sejf albo krowa w szelkach
  const [ly, lz] = [0.72, tip[2] + 0.02]
  for (const x of [0.12, -0.12]) lina(s, [0, 1.3, tip[2]], [x, ly + 0.26, lz], 0.006, '#d8c8a0')
  if (v === 0) {
    s.as({season: 'czysty', gloss: 0.9}, q =>
      q.box(0, ly + 0.08, lz, 0.4, 0.09, 0.2, T.czern, {bottom: true}).box(-0.06, ly + 0.17, lz - 0.02, 0.28, 0.02, 0.16, '#3a3b46')
    )
    s.box(0.0, ly + 0.17, lz + 0.085, 0.34, 0.012, 0.045, T.biel)
    for (const x of [-0.15, 0.15]) s.box(x, ly, lz, 0.025, 0.08, 0.025, T.czern, {bottom: true})
  } else if (v === 1) {
    s.box(0, ly, lz, 0.28, 0.28, 0.2, '#4b505b', {bottom: true}).barrel(0, ly + 0.15, lz + 0.11, 0.05, 0.02, T.zolty, {
      along: 'z',
      sides: 8
    })
  } else {
    s.box(0, ly + 0.08, lz, 0.32, 0.16, 0.15, T.biel, {bottom: true})
      .box(0.19, ly + 0.14, lz, 0.1, 0.11, 0.1, T.biel, {bottom: true})
      .box(0.25, ly + 0.13, lz, 0.04, 0.06, 0.08, '#e8a8a0', {bottom: true})
    for (const [x, z] of [
      [-0.06, 0.077],
      [0.08, -0.077]
    ] as const)
      s.box(x, ly + 0.12, lz + z, 0.1, 0.09, 0.006, T.czern, {bottom: true})
    for (const x of [-0.11, 0.11]) for (const m of [1, -1]) s.box(x, ly, lz + 0.05 * m, 0.03, 0.09, 0.03, T.biel, {bottom: true})
    s.box(0, ly + 0.05, lz, 0.05, 0.2, 0.156, '#e5822c', {bottom: true})
  }
  for (let i = 0; i < 9; i++) s.box(0.34, 0.12 + i * 0.1, 0.38 - i * 0.012, 0.14, 0.012, 0.02, T.biel, {bottom: true})
  skrzynia(s, -0.2, 0, 0.72, 0.22, undefined, 0.2)
  skrzynia(s, 0.04, 0, 0.78, 0.16, undefined, 0.6)
  figure(s, 0.36, 0.8, 0.33, '#e5822c', {hair: '#f0bf2a'})
  beczka(s, -0.84, 0, 0.8, 0.08, '#2f8a5c')
  mewa(s, 0.0, 1.55, 0.3, random() * 6)
  lampaMorska(s, 0.86, 0.9, 0)
  return shine(s, 0, -0.2, 1.3, '#fff0c8', 0.8)
})

/** Dworzec promowy: szklany hol, rękaw na prom i kolejka aut, w której już ktoś trąbi */
const dworzec = variants(3, (v, random) => {
  const s = new Shape()
  const akcent = nth(['#1f5a8c', '#cf3a2e', '#2f8a5c'], v)
  patch(s, 0, 0, 4.98, 4.98, '#8f8d86', 0)
  // Pasy do odprawy
  for (const x of [0.25, 0.85, 1.45, 2.05]) for (let i = 0; i < 7; i++) patch(s, x, 2.2 - i * 0.42, 0.03, 0.24, T.biel, 1)
  for (const [i, [x, z]] of (
    [
      [0.55, 1.9],
      [0.55, 1.15],
      [0.55, 0.4],
      [1.15, 1.7],
      [1.15, 0.9],
      [1.75, 1.95],
      [1.75, 0.55]
    ] as const
  ).entries())
    parked(s, x, z, Math.PI / 2, (i * 5 + v * 3) % 14, 0.92)
  // Hol
  const [hx, hz, w, d, h] = [-1.1, -0.9, 2.6, 1.9, 0.98]
  s.box(hx, 0, hz, w, h, d, T.biel)
  for (const k of [0, 1, 2, 3] as const) {
    const q = wallOf(hx, hz, w, d, k)
    const l = k % 2 ? d : w
    const n = k % 2 ? 5 : 7
    s.as({season: 'czysty', gloss: 0.9}, g => {
      for (const [i, a] of spread(n, l * 0.96).entries())
        for (const y of [0.1, 0.52])
          plate(g, q, a, y, (l * 0.96) / n - 0.035, 0.38, (i + (y > 0.3 ? 1 : 0)) % 3 ? T.szyba : '#7fa8c0', 0.008, (i * 3 + k) % 4 ? 1 : 0)
    })
  }
  // Dach jak fala, bo architekt też był nad morzem
  const wave = (i: number): readonly [number, number] => [
    hx - w / 2 - 0.16 + ((w + 0.32) * i) / 12,
    h + 0.14 + Math.sin((i / 12) * Math.PI * 2.2 + 0.4) * 0.14
  ]
  for (let i = 0; i < 12; i++) {
    const [[xa, ya], [xb, yb]] = [wave(i), wave(i + 1)]
    const [z0, z1] = [hz - d / 2 - 0.12, hz + d / 2 + 0.3]
    s.quad([xa, ya, z1], [xb, yb, z1], [xb, yb, z0], [xa, ya, z0], i % 2 ? '#e6eaec' : '#d8dee2')
    s.quad([xa, ya - 0.05, z0], [xb, yb - 0.05, z0], [xb, yb - 0.05, z1], [xa, ya - 0.05, z1], '#9aa3ab')
    s.quad([xa, ya - 0.05, z1], [xb, yb - 0.05, z1], [xb, yb, z1], [xa, ya, z1], akcent).quad(
      [xb, yb - 0.05, z0],
      [xa, ya - 0.05, z0],
      [xa, ya, z0],
      [xb, yb, z0],
      akcent
    )
    s.quad(
      [xa, h - 0.02, hz + d / 2 - 0.01],
      [xb, h - 0.02, hz + d / 2 - 0.01],
      [xb, yb - 0.04, hz + d / 2 - 0.01],
      [xa, ya - 0.04, hz + d / 2 - 0.01],
      '#8fb0c4',
      0.7
    )
  }
  const f = wallOf(hx, hz, w, d, 0)
  slab(s, f, 0, 0, 0.72, 0.5, 0.14, akcent)
  s.as({season: 'czysty', gloss: 0.9}, q => plate(q, f, 0, 0.02, 0.58, 0.42, '#a8d0e0', 0.146, 1))
  szyld(s, hx, hz + d / 2 + 0.31, 'DWORZEC PROMOWY', 0.36, h + 0.38, 0.16, akcent, '#fff4d6', {deep: 0.03, pad: 0.04, neon: 0.9})
  // Rękaw nad pasami: wchodzi się tu, a wychodzi w Szwecji
  s.box(1.2, 0.94, -1.5, 2.1, 0.36, 0.42, T.biel, {bottom: true, top: '#d8dee2'})
  for (const k of [0, 2] as const)
    s.as({season: 'czysty', gloss: 0.9}, g => {
      for (const a of spread(6, 2.0)) plate(g, wallOf(1.2, -1.5, 2.1, 0.42, k, 0.94), a, 0.1, 0.28, 0.18, T.szyba, 0.008, 1)
    })
  for (const x of [0.75, 2.0]) s.box(x, 0, -1.5, 0.12, 0.94, 0.2, T.betonC)
  s.box(2.06, 0.9, -2.0, 0.42, 0.42, 0.7, akcent, {bottom: true, top: shade(akcent, 0.8)})
  for (let i = 0; i < 4; i++) s.box(2.06, 0.9, -1.72 - i * 0.18, 0.44, 0.44, 0.03, T.czern, {bottom: true})
  // Budki kontroli i tablica odjazdów
  for (const x of [0.25, 1.45]) {
    s.box(x, 0, -0.42, 0.22, 0.4, 0.34, T.biel, {top: akcent})
    s.as({season: 'czysty', gloss: 0.9}, q => {
      for (const k of [0, 1, 3] as const) plate(q, wallOf(x, -0.42, 0.22, 0.34, k), 0, 0.18, 0.17, 0.16, T.szyba, 0.006, 1)
    })
    stick(s, [x + 0.13, 0.22, -0.28], [x + 0.62, 0.22, -0.28], 0.014, '#cf3a2e')
  }
  for (const x of [0.3, 2.36]) s.box(x, 0, 0.72, 0.06, 0.92, 0.06, T.stal)
  s.box(1.33, 0.88, 0.72, 2.16, 0.26, 0.08, '#23262d', {bottom: true})
  for (const [i, t] of ['YSTAD 12 SPÓŹN.', 'SZAFA 7', 'BUŁKI 9'].entries())
    sign(s, wall(1.33, 0.765, 0), t, [-0.52, 0.32, 0.82][i]!, 1.01, 0.068, null, nth(['#ffb52e', '#7fffb0', '#7fd0ff'], i), {neon: 1})
  // Wieża z zegarem i wielkie P jak prom
  s.box(-2.26, 0, 0.9, 0.36, 1.86, 0.36, akcent, {top: shade(akcent, 0.8)})
  for (const k of [0, 1, 3] as const) clockFace(s, wallOf(-2.26, 0.9, 0.36, 0.36, k), 0, 1.62, 0.13, T.czern)
  for (const [i, c] of ['P', 'R', 'O', 'M'].entries())
    sign(s, wallOf(-2.26, 0.9, 0.36, 0.36, 0), c, 0, 1.3 - i * 0.26, 0.17, null, T.biel, {neon: 1})
  for (const [i, x] of [-1.7, -1.3, -0.9].entries())
    flagpole(
      s,
      x,
      1.9,
      1.1,
      0,
      nth(
        [
          [T.biel, T.czerwien],
          ['#1f5a9c', '#f0bf2a'],
          ['#cf3a2e', T.biel]
        ] as const,
        i
      )
    )
  bench(s, -1.7, 0.6, 0)
  bench(s, -0.6, 0.6, 0)
  for (const [i, [x, z]] of (
    [
      [-1.3, 1.0],
      [-1.14, 1.06],
      [-0.4, 1.3],
      [-0.9, 1.5],
      [0.24, 0.0]
    ] as const
  ).entries()) {
    figure(s, x, z, 0.3 + (i % 3) * 0.02, nth(['#c9574b', '#2f8a5c', '#8a6fb0', '#f0bf2a', '#33506b'], i))
    s.box(x + 0.13, 0, z, 0.09, 0.14, 0.06, nth(['#2f78b0', '#cf3a2e', '#33343c'], i + v))
  }
  // Szafa na dachu osobówki, czyli prawdziwy cel podróży
  s.box(1.15, 0.3, 1.7, 0.24, 0.1, 0.5, '#c98f54', {bottom: true, top: '#d9a468'})
  for (const [x, z] of [
    [-2.36, -2.3],
    [2.36, 2.36],
    [2.36, 0.1],
    [-0.1, 2.36]
  ] as const)
    lampaMorska(s, x, z, 0, 0.9)
  mewa(s, hx + 0.3, h + 0.27, hz, 2)
  mewa(s, 1.6, 1.32, -1.5, random() * 6)
  shine(s, 1.1, 0.8, 2, '#fff0c8', 0.8)
  return shine(s, hx, 0.5, 1.8, '#ffe2ac', 0.9)
})

/** Terminal: dwie suwnice nad wodą, a przed nimi klocki, z których nikt nie buduje */
const terminal = variants(3, (v, random) => {
  const s = new Shape()
  const [farba, akcent] = nth(
    [
      ['#2f78b0', '#f0bf2a'],
      ['#cf3a2e', T.biel],
      ['#e0a92e', '#33506b']
    ] as const,
    v
  )
  patch(s, 0, 0, 6.98, 6.98, '#8f8d86', 0)
  for (let i = 0; i < 8; i++) patch(s, 3.2, 3.0 - i * 0.78, 0.04, 0.42, T.biel, 1)
  for (const z of [-3.1, -1.75]) s.box(0, 0, z, 6.9, 0.03, 0.06, T.stal)
  // Suwnice nabrzeżowe: ramię wystaje nad wodę
  for (const [i, cx] of [-1.9, 1.5].entries()) {
    const y = 2.5
    for (const x of [-0.42, 0.42]) {
      for (const z of [-3.1, -1.75]) {
        s.box(cx + x, 0.12, z, 0.13, y - 0.1, 0.13, farba)
        s.box(cx + x, 0, z, 0.24, 0.13, 0.3, T.czern)
      }
      beam(s, [cx + x, 1.0, -3.1], [cx + x, 1.0, -1.75], 0.09, 0.12, farba)
      beam(s, [cx + x, 1.02, -1.75], [cx + x, y, -3.1], 0.06, 0.07, shade(farba, 0.86))
      s.box(cx + x * 0.42, y, -2.0, 0.09, 0.14, 3.0, farba, {bottom: true})
      beam(s, [cx + x, y, -2.96], [cx + x * 0.3, 3.5, -2.7], 0.08, 0.08, farba)
      stick(s, [cx + x * 0.36, 3.5, -2.7], [cx + x * 0.42, y + 0.14, -3.48], 0.014, T.czern)
      stick(s, [cx + x * 0.36, 3.5, -2.7], [cx + x * 0.42, y + 0.14, -0.7], 0.014, T.czern)
    }
    for (const z of [-3.1, -1.75]) s.box(cx, y - 0.02, z, 1.0, 0.13, 0.13, farba, {bottom: true})
    for (const z of [-3.4, -2.6, -1.4, -0.56]) s.box(cx, y, z, 0.42, 0.06, 0.07, shade(farba, 0.86), {bottom: true})
    s.box(cx, y + 0.14, -1.3, 0.56, 0.3, 0.6, T.biel, {top: T.stal})
    sign(s, wall(cx, -0.98, 0), nth(['1', '2'], i), 0, y + 0.3, 0.17, null, farba, {neon: 0.8})
    const tz = i ? -2.5 : -0.95
    s.box(cx, y - 0.12, tz, 0.3, 0.12, 0.26, T.czern, {bottom: true}).box(cx + 0.16, y - 0.36, tz + 0.1, 0.17, 0.24, 0.2, akcent, {
      bottom: true
    })
    const ly = i ? 1.25 : 1.0
    for (const m of [1, -1])
      for (const k of [1, -1]) stick(s, [cx + 0.1 * m, y - 0.12, tz + 0.08 * k], [cx + 0.3 * m, ly + 0.36, tz + 0.1 * k], 0.007, T.czern)
    s.box(cx, ly + 0.32, tz, 0.76, 0.05, 0.28, akcent, {bottom: true})
    kontener(s, cx, ly, tz, 0.76, nth(['#c4392c', '#2f8a5c', '#e07a2a'], i + v))
    neon(s, q => q.ico(cx, 3.55, -2.7, 0.045, '#ff5a3a'))
  }
  // Plac z kontenerami ułożonymi według koloru humoru
  const wys = [
    [3, 2, 3, 1],
    [2, 3, 3, 2],
    [3, 3, 1, 2],
    [1, 2, 2, 3],
    [2, 1, 3, 3]
  ] as const
  for (let r = 0; r < 2; r++)
    for (let c = 0; c < 4; c++) stos(s, -2.86 + c * 1.02, 0, 0.55 + r * 1.62, 0.94, 0.34, 0.32, wys[(r * 3 + c + v) % 5]!, r * 4 + c + v)
  stos(s, 1.4, 0, 0.55, 0.94, 0.34, 0.32, [2, 3, 1, 2], v + 9)
  // Wóz, który to wszystko nosi, i jedna otwarta skrzynia z kaczkami
  const woz = new Shape().look({season: 'czysty', gloss: 0.4})
  woz
    .box(0, 0.12, 0, 0.7, 0.16, 0.34, '#f0bf2a')
    .box(-0.24, 0.28, 0, 0.2, 0.16, 0.3, '#f0bf2a')
    .box(0.02, 0.28, 0.09, 0.2, 0.22, 0.15, T.szyba, {top: '#f0bf2a'})
  for (const a of [-0.24, 0.24]) for (const m of [1, -1]) woz.barrel(a, 0.1, 0.18 * m, 0.1, 0.07, T.czern, {along: 'z', sides: 8})
  beam(woz, [-0.26, 0.42, -0.08], [0.56, 0.86, -0.08], 0.1, 0.1, '#f0bf2a', {caps: true})
  woz.box(0.6, 0.7, -0.08, 0.09, 0.16, 0.5, T.stal, {bottom: true})
  s.add(woz, 1.5, 0, 2.3, 0.2)
  kontener(s, 2.24, 0.36, 2.14, 0.9, '#2f78b7', Math.PI / 2 + 0.2)
  const [kx, kz] = [2.62, 0.4]
  kontener(s, kx, 0, kz, 0.94, '#c4392c', -Math.PI / 2)
  for (const m of [1, -1]) s.box(kx + 0.27 * m, 0.03, kz + 0.55, 0.012, 0.34, 0.2, '#a8302a')
  for (let i = 0; i < 9; i++) {
    const [x, z] = [kx - 0.16 + (i % 3) * 0.16 + (i % 2) * 0.03, kz + 0.62 + Math.floor(i / 3) * 0.15]
    s.as({season: 'czysty', gloss: 0.8}, q =>
      q
        .box(x, 0, z, 0.06, 0.045, 0.085, '#f6c915', {taper: 0.8})
        .box(x, 0.04, z + 0.022, 0.045, 0.045, 0.045, '#f6c915')
        .box(x, 0.052, z + 0.052, 0.024, 0.012, 0.02, '#e5822c')
    )
  }
  // Ciężarówka w kolejce, brama i szlaban
  s.box(0.6, 0, 3.24, 0.5, 0.5, 0.36, T.biel, {top: akcent})
  pane(s, wallOf(0.6, 3.24, 0.5, 0.36, 1), 0, 0.2, 0.22, 0.18, random, {frame: farba, lit: 1})
  pane(s, wallOf(0.6, 3.24, 0.5, 0.36, 0), 0, 0.2, 0.3, 0.18, random, {frame: farba, lit: 1})
  stick(s, [0.9, 0.3, 3.3], [2.1, 0.3, 3.3], 0.022, T.biel)
  for (let i = 0; i < 4; i++) s.box(1.05 + i * 0.3, 0.275, 3.3, 0.14, 0.05, 0.05, '#cf3a2e', {bottom: true})
  for (const x of [0.92, 2.3]) s.box(x, 0, 3.36, 0.1, 1.06, 0.1, farba)
  s.box(1.61, 1.0, 3.36, 1.5, 0.09, 0.1, farba, {bottom: true})
  szyld(s, 1.61, 3.42, 'TERMINAL', 0, 1.2, 0.17, akcent, akcent === T.biel ? farba : T.czern, {deep: 0.03, pad: 0.04, neon: 0.7})
  fence(s, -3.4, 3.4, 0.3, 3.4, 'siatka', '#8b94a1', 0.34)
  fence(s, 2.4, 3.4, 3.4, 3.4, 'siatka', '#8b94a1', 0.34)
  for (const [x, z] of [
    [-3.3, -0.7],
    [3.3, -0.7],
    [-3.3, 3.1],
    [3.3, 2.0]
  ] as const) {
    s.box(x, 0, z, 0.06, 1.8, 0.06, T.stal)
    neon(s, q => q.box(x, 1.78, z, 0.3, 0.06, 0.1, '#fff4d6'))
    shine(s, x * 0.8, z, 2, '#fff0c8', 0.8)
  }
  for (const [i, [x, z]] of (
    [
      [1.0, 2.9],
      [2.3, 1.6],
      [-0.4, -0.9]
    ] as const
  ).entries())
    figure(s, x, z, 0.32, i % 2 ? '#33506b' : '#e5822c', {hair: '#f0bf2a'})
  mewa(s, -1.9, 2.95, -1.3, random() * 6)
  mewa(s, 1.4, 0.98, 0.3, 2)
  return s
})

export const PORT_DOMY: Record<string, (seed: number) => Shape> = {
  'wieza-ratownika': wiezaRatownika,
  'smazalnia-ryb': wedzarnia,
  tawerna,
  'hala-rybna': halaRybna,
  'latarnia-rozewie': latarnia,
  'magazyn-portowy': magazyn,
  kapitanat,
  'dzwig-portowy': dzwig,
  'dworzec-promowy': dworzec,
  'terminal-kontenerowy': terminal
}
