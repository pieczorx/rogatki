import {hash} from '../../../../shared/random.ts'
import {shade, type Vec} from '../../kit.ts'
import type {Bryla} from '../bryla.ts'
import {write} from '../letters.ts'
import type {Part} from '../livery.ts'
import {beam, both, circle, drum, fan, flat, frame, pane, place, turned, WHITE, wire} from '../parts.ts'
import {listek, naczynie, nity, oko, type Pierscien, podwozie} from './czesci.ts'
import type {Projekty} from './projekt.ts'

const mid = (a: Vec, b: Vec, k: number): Vec => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]
const minus = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const iloczyn = (a: Vec, b: Vec): Vec => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const wersor = (a: Vec): Vec => {
  const d = Math.hypot(...a) || 1
  return [a[0] / d, a[1] / d, a[2] / d]
}

const NW = 14
const WX = 0.05
/** Stok wulkanu: promień wzdłuż, promień w poprzek, wysokość nad pokładem */
const STOK = [
  [0.53, 0.262, 0],
  [0.47, 0.245, 0.09],
  [0.4, 0.228, 0.235],
  [0.335, 0.205, 0.37],
  [0.3, 0.19, 0.44]
] as const

/** Kieszonkowy wulkan: po stokach płynie świecąca lawa, na brzegu wiszą lampki, a z boku zakłopotana mina i przeprosiny */
function wulkan(p: Part): Bryla {
  const {c} = p
  const {s, l, y} = podwozie(p, '#3d3430', '#d9bd7e')
  const at = (i: number, k: number): Vec => {
    const j = ((i % NW) + NW) % NW
    const a = (j / NW) * Math.PI * 2
    const [rx, rz, h] = STOK[k]!
    // Stopa i brzeg krateru są poszarpane, a stok z miną zostaje gładki
    const los = (hash(j, k, 5) & 255) / 255 - 0.5
    const q = 1 + (k === 0 || k === 3 ? los * 0.05 : 0)
    return [WX + Math.cos(a) * rx * q, y + h + (k === 4 ? los * 0.07 : 0), -Math.sin(a) * rz * Math.min(q, 1.02)]
  }
  const barwa = (i: number, k: number): string => shade(c.body, [0.82, 0.92, 1.02, 1.16][k]! * (0.94 + (hash(i, k, 8) % 5) * 0.035))
  for (let k = 0; k < 4; k++)
    for (let i = 0; i < NW; i++)
      s.tri(at(i, k), at(i + 1, k), at(i + 1, k + 1), barwa(i, k)).tri(at(i, k), at(i + 1, k + 1), at(i, k + 1), shade(barwa(i, k), 1.05))
  // Krater: im głębiej, tym goręcej, a na dnie bulgocze
  const wewn = (i: number, k: number): Vec => {
    const [x, h, z] = at(i, 4)
    const q = [0.88, 0.8, 0.62][k]!
    return [WX + (x - WX) * q, [h - 0.008, y + 0.33, y + 0.17][k]!, z * q]
  }
  for (let i = 0; i < NW; i++) {
    s.quad(at(i, 4), at(i + 1, 4), wewn(i + 1, 0), wewn(i, 0), shade(c.body, 1.4))
    s.quad(wewn(i, 0), wewn(i + 1, 0), wewn(i + 1, 1), wewn(i, 1), '#4a2a24')
    s.as({neon: 0.45}, () => s.quad(wewn(i, 1), wewn(i + 1, 1), wewn(i + 1, 2), wewn(i, 2), i % 2 ? '#a83a16' : '#c04818'))
  }
  s.as({neon: 0.75}, () => {
    for (let i = 0; i < NW; i++) s.tri(wewn(i, 2), wewn(i + 1, 2), [WX, y + 0.185, 0], i % 3 ? c.accent : '#ffb03a')
  })
  s.marks.push({kind: 'kuchnia', at: [WX + 0.2, y + 0.5, 0]})
  // Lawa: środek strugi jest wyżej niż jej brzegi, a na dole robi się kałuża
  for (const [i, doKad] of [
    [1.7, 0],
    [5.4, 1],
    [6.6, 0],
    [8.7, 0],
    [11.9, 1],
    [13.3, 0]
  ] as const) {
    const punkt = (k: number): {o: Vec; b: Vec; n: Vec} => {
      const j = Math.floor(i)
      const [a, b] = [at(j, k), at(j + 1, k)]
      const w = k ? minus(at(j, k), at(j, k - 1)) : minus(at(j, 1), at(j, 0))
      return {o: mid(a, b, i - j), b: wersor(minus(b, a)), n: wersor(iloczyn(minus(b, a), w))}
    }
    const przekroj = (k: number): [Vec, Vec, Vec] => {
      const {o, b, n} = punkt(k)
      const w = k === 4 ? 0.042 : k === doKad ? 0.05 : 0.024 + (hash(k, Math.floor(i)) % 3) * 0.006
      const q = (e: number, up: number): Vec => [o[0] + b[0] * e + n[0] * up, o[1] + b[1] * e + n[1] * up, o[2] + b[2] * e + n[2] * up]
      return [q(-w, 0.001), q(0, 0.018), q(w, 0.001)]
    }
    s.as({neon: 0.8, gloss: 0.6}, () => {
      for (let k = 4; k > doKad; k--) {
        const [[a, b, d], [e, f, g]] = [przekroj(k - 1), przekroj(k)]
        const jasna = k > 3 ? '#ffc24a' : k > 2 ? shade(c.accent, 1.25) : c.accent
        s.quad(a, b, f, e, jasna).quad(b, d, g, f, k > 2 ? '#ffb03a' : shade(c.accent, 1.15))
      }
      const [lewy, srodek, prawy] = przekroj(doKad)
      const {n} = punkt(doKad)
      // Język lawy kończy się okrągło
      const dol: Vec = doKad
        ? mid(srodek, punkt(0).o, 0.35)
        : [srodek[0] + n[0] * 0.03, y + 0.004, Math.max(-0.28, Math.min(0.28, srodek[2] + n[2] * 0.03))]
      s.tri(lewy, dol, srodek, c.accent).tri(dol, prawy, srodek, shade(c.accent, 1.15))
    })
  }
  both(side => mina(s, side > 0 ? [at(10, 2), at(11, 2), at(11, 3), at(10, 3)] : [at(3, 2), at(4, 2), at(4, 3), at(3, 3)], c.body))
  lampki(s, i => mid(at(i, 4), at(i, 3), 0.12))
  both(side => tabliczka(s, side * (l - 0.11), y, side))
  palemka(s, -l + 0.085, y, 0.03, c.roof)
  dinozaur(s, -l + 0.1, y, -0.17, c.roof)
  // Odłamki obsydianu, które wypadły po drodze
  s.as({gloss: 1}, () =>
    s.drobne(() => {
      for (const [i, [x, z]] of (
        [
          [-0.5, 0.2],
          [-0.42, 0.215],
          [0.53, -0.16],
          [0.5, -0.2]
        ] as const
      ).entries())
        s.ico(x, y + 0.015, z, 0.03, ['#2b2636', '#4a4260'], {seed: i, jag: 0.3, flat: 0.5})
    })
  )
  return s
}

/** Zakłopotany uśmiech i rumieńce na gładkiej ściance stoku */
function mina(s: Bryla, q: readonly Vec[], skala: string): void {
  const o = mid(mid(q[0]!, q[1]!, 0.5), mid(q[2]!, q[3]!, 0.5), 0.45)
  const f = frame(o, iloczyn(minus(q[1]!, q[0]!), minus(q[3]!, q[0]!)))
  for (const e of [-1, 1]) {
    oko(s, {...f, o: place(f, e * 0.043, 0.02, 0.002)}, 0.034, [-e * 0.5, 0.5])
    s.drobne(() => {
      // Brwi uniesione w środku: naprawdę mu przykro
      beam(s, place(f, e * 0.074, 0.054, 0.01), place(f, e * 0.018, 0.072, 0.01), 0.014, shade(skala, 0.5), 4)
      flat(s, f, circle(0.018, 7, e * 0.074, -0.026), '#f08a7a', 0.004)
    })
  }
  s.drobne(() =>
    wire(
      s,
      [place(f, -0.034, -0.038, 0.006), place(f, -0.013, -0.05, 0.006), place(f, 0.013, -0.045, 0.006), place(f, 0.034, -0.054, 0.006)],
      0.011,
      '#2a1c1a',
      4
    )
  )
}

/** Lampki choinkowe dookoła krateru, bo wybucha tylko w święta */
function lampki(s: Bryla, at: (i: number) => Vec): void {
  const barwy = ['#ff4a4a', '#ffd23a', '#4fd06a', '#4fb8ff', '#ff8ad0']
  s.drobne(() => {
    for (let i = 0; i < NW; i++) {
      const [a, b] = [at(i), at(i + 1)]
      const na = (p: Vec): Vec => [WX + (p[0] - WX) * 1.05, p[1] - 0.01, p[2] * 1.06]
      const m = mid(na(a), na(b), 0.5)
      const nizej: Vec = [WX + (m[0] - WX) * 1.05, m[1] - 0.03, m[2] * 1.05]
      wire(s, [na(a), nizej, na(b)], 0.007, '#234a2c')
      s.ruch('lampka', 0, 0, i % 8, () =>
        s.cylinder(nizej[0], nizej[1] - 0.026, nizej[2], 0.009, 0.026, barwy[i % 5]!, {sides: 5, r2: 0.013})
      )
    }
  })
}

function tabliczka(s: Bryla, x: number, y: number, side: number): void {
  const z = side * 0.225
  beam(s, [x, y - 0.004, z - side * 0.01], [x, y + 0.13, z - side * 0.01], 0.018, '#8a5a30', 4)
  s.box(x, y + 0.085, z, 0.2, 0.075, 0.016, '#f0dcae', {top: '#fbeecb', bottom: true})
  s.drobne(() => write(s, frame([x, y + 0.123, z + side * 0.008], [0, 0, side]), 'SORKI', 0.042, '#5a2a1c', {lift: 0.002, bold: 1.3}))
}

/** Palemka, która wyrosła u stóp, zanim ktoś ją ostrzegł */
function palemka(s: Bryla, x: number, y: number, z: number, zielen: string): void {
  const pien: Vec[] = [
    [x, y - 0.005, z],
    [x - 0.012, y + 0.15, z],
    [x + 0.005, y + 0.3, z],
    [x + 0.035, y + 0.41, z]
  ]
  s.tube(pien, 0.026, '#9a7040', {sides: 6, r2: 0.016})
  s.drobne(() => {
    for (let k = 0; k < 3; k++)
      for (const q of [0.3, 0.7]) {
        const [a, b] = [mid(pien[k]!, pien[k + 1]!, q), mid(pien[k]!, pien[k + 1]!, q + 0.07)]
        beam(s, a, b, 0.056 - k * 0.006, '#7a5530', 5)
      }
  })
  const [px, py] = [x + 0.035, y + 0.41]
  s.as({sway: 0.12}, () => {
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + 0.3
      const [u, v] = [Math.cos(a), Math.sin(a)]
      const r = 0.15 + (i % 3) * 0.012
      const q = (d: number, h: number, e: number): Vec => [px + u * d * r - v * e, py + h, z + v * d * r + u * e]
      const c = shade(zielen, i % 2 ? 1.35 : 1.1)
      listek(s, [q(0, 0, 0), q(0.5, 0.035, 0.03), q(0.62, 0.05, 0), q(0.5, 0.035, -0.03)], c)
      listek(s, [q(0.5, 0.035, 0.03), q(1, -0.045, 0), q(0.5, 0.035, -0.03), q(0.62, 0.05, 0)], shade(c, 1.12))
    }
  })
  s.drobne(() => {
    for (const e of [0, 2.1, 4.2]) s.ico(px + Math.cos(e) * 0.022, py - 0.016, z + Math.sin(e) * 0.022, 0.018, '#8c6239')
  })
}

/** Mały dinozaur, który słyszał już coś o wulkanach i woli popatrzeć z boku */
function dinozaur(s: Bryla, x: number, y: number, z: number, zielen: string): void {
  const c = shade(zielen, 1.6)
  s.as({gloss: 0.4}, () => {
    s.ico(x, y + 0.055, z, 0.05, [c, shade(c, 1.1)], {squash: 0.8})
    s.tube(
      [
        [x + 0.03, y + 0.065, z],
        [x + 0.055, y + 0.115, z],
        [x + 0.065, y + 0.17, z]
      ],
      0.022,
      c,
      {sides: 5, r2: 0.015}
    )
    s.ico(x + 0.08, y + 0.178, z, 0.026, [c, shade(c, 1.1)], {squash: 0.75})
    s.drobne(() => {
      s.tube(
        [
          [x - 0.035, y + 0.05, z],
          [x - 0.07, y + 0.03, z],
          [x - 0.082, y + 0.045, z + 0.02]
        ],
        0.02,
        c,
        {sides: 5, r2: 0.004}
      )
      for (const a of [-0.025, 0.025]) for (const b of [-0.022, 0.022]) s.cylinder(x + a, y, z + b, 0.014, 0.04, shade(c, 0.85), {sides: 5})
      for (const e of [1, -1]) s.box(x + 0.088, y + 0.183, z + e * 0.019, 0.01, 0.012, 0.006, '#16181d', {bottom: true})
    })
  })
}

/** Gruba rura o zmiennym promieniu: palec, ręka. Zgina się w jednej płaszczyźnie, prostopadłej do `bok`. */
function konczyna(
  s: Bryla,
  os: readonly (readonly [x: number, y: number, z: number, r: number])[],
  bok: Vec,
  n: number,
  barwy: readonly string[]
): void {
  const pierscien = os.map(([x, y, z, r], k) => {
    const [a, b] = [os[Math.max(0, k - 1)]!, os[Math.min(os.length - 1, k + 1)]!]
    const t = wersor([b[0] - a[0], b[1] - a[1], b[2] - a[2]])
    const v = iloczyn(t, bok)
    return circle(r, n, 0, 0, Math.PI / n).map(([p, q]): Vec => [
      x + bok[0] * p + v[0] * q,
      y + bok[1] * p + v[1] * q,
      z + bok[2] * p + v[2] * q
    ])
  })
  for (let k = 0; k < os.length - 1; k++)
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n
      s.quad(pierscien[k]![i]!, pierscien[k]![j]!, pierscien[k + 1]![j]!, pierscien[k + 1]![i]!, barwy[k % barwy.length]!)
    }
}

const DLON: Pierscien[] = [
  [0.31, 0.13, 0.01],
  [0.42, 0.19, 0.09],
  [0.46, 0.21, 0.25]
]
const SX = 0.08

/** Smocza łapa otwarta do góry: garść obsydianu między pazurami, rękaw swetra, a na palcu plaster */
function smok(p: Part): Bryla {
  const {c} = p
  const {s, l, y} = podwozie(p, '#4a3f3a', '#8a7a68')
  const [ciemna, jasna] = [shade(c.body, 0.78), shade(c.body, 1.2)]
  const brzuch = '#c9d98a'
  // Dłoń
  const dlon = DLON.map(([a, b, h]): Pierscien => [a, b, y + h])
  s.as({gloss: 0.6}, () =>
    naczynie(s, dlon, [ciemna, c.body], {x: SX, n: 14, srodek: brzuch, dno: shade(brzuch, 0.85), brzeg: jasna, gruba: 0.032})
  )
  // Poduszki na dnie, jak u kota
  s.drobne(() => {
    const f = frame([SX, y + 0.021, 0], [0, 1, 0], [0, 0, -1])
    const poduszka = (a: number, b: number, ra: number, rb: number): void =>
      flat(
        s,
        f,
        circle(1, 10, 0, 0, 0.3).map(([u, v]): [number, number] => [a + u * ra, b + v * rb]),
        '#e8a088',
        0.002
      )
    poduszka(-0.07, 0, 0.1, 0.058)
    for (const [a, b] of [
      [0.06, 0.06],
      [0.1, 0.02],
      [0.1, -0.022],
      [0.06, -0.062]
    ] as const)
      poduszka(a, b, 0.03, 0.019)
  })
  // Łuski na dłoni, na zakładkę
  s.drobne(() => {
    for (let k = 0; k < 2; k++)
      for (let i = 0; i < 14; i++) {
        const na = (u: number, v: number, up: number): Vec => {
          const a = ((i + 0.5 + u + k * 0.5) / 14) * Math.PI * 2
          const [[ax, az, ay], [bx, bz, by]] = [dlon[1]!, dlon[2]!]
          const w = v + k * 0.5
          return [SX + Math.cos(a) * (ax + (bx - ax) * w + up), ay + (by - ay) * w, -Math.sin(a) * (az + (bz - az) * w + up)]
        }
        const c1 = shade(c.body, [1.25, 1.08, 1.16][(i + k) % 3]!)
        fan(s, [na(0, -0.06, 0.012), na(0.36, 0.14, 0.009), na(0.36, 0.42, 0.002), na(-0.36, 0.42, 0.002), na(-0.36, 0.14, 0.009)], c1)
      }
  })
  // Palce po bokach i jeden z przodu, każdy z pazurem nad ładunkiem
  both(side => {
    for (const [n, x] of [-0.17, 0.27].entries()) {
      const wys = n ? 0 : 0.03
      palec(
        s,
        [
          [x, y + 0.004, side * 0.12, 0.02],
          [x, y + 0.045, side * 0.175, 0.052],
          [x, y + 0.16, side * 0.214, 0.063],
          [x, y + 0.32, side * 0.217, 0.055],
          [x, y + 0.45 + wys, side * 0.2, 0.05],
          [x, y + 0.53 + wys, side * 0.15, 0.038]
        ],
        [side, 0, 0],
        [0, 0.7, -side * 0.72],
        0.17,
        c.body,
        c.accent
      )
      if (n === 0 && side > 0) plaster(s, [x, y + 0.37, side * 0.215], 0.055)
      if (n === 1 && side < 0) plaster(s, [x, y + 0.37, side * 0.215], 0.055)
      if (n === 1 && side > 0) pierscionek(s, [x, y + 0.27, side * 0.214], 0.058)
      if (n === 0 && side < 0) pierscionek(s, [x, y + 0.27, side * 0.214], 0.058)
    }
  })
  palec(
    s,
    [
      [SX + 0.33, y + 0.006, 0, 0.02],
      [SX + 0.43, y + 0.065, 0, 0.066],
      [SX + 0.51, y + 0.16, 0, 0.076],
      [SX + 0.545, y + 0.32, 0, 0.068],
      [SX + 0.52, y + 0.46, 0, 0.06],
      [SX + 0.44, y + 0.56, 0, 0.046]
    ],
    [0, 0, -1],
    [-0.75, 0.66, 0],
    0.2,
    c.body,
    c.accent
  )
  reka(s, l, y, c.body, c.accent, c.roof)
  przybory(s, l, y, c.roof)
  return s
}

/** Palec z łuskami na grzbiecie i zakrzywionym pazurem na końcu */
function palec(
  s: Bryla,
  os: readonly (readonly [number, number, number, number])[],
  bok: Vec,
  kierunek: Vec,
  dl: number,
  skora: string,
  pazur: string
): void {
  s.as({gloss: 0.6}, () => {
    konczyna(s, os, bok, 7, [shade(skora, 0.85), shade(skora, 0.92), skora, shade(skora, 1.1), shade(skora, 1.22)])
    const [x, y, z, r] = os.at(-1)!
    const t = wersor(kierunek)
    // Pazur zagina się do środka dłoni, a nie do góry
    const q = (k: number, w: number): readonly [number, number, number, number] => [
      x + t[0] * dl * k,
      y + t[1] * dl * (k - 0.45 * k * k),
      z + t[2] * dl * k,
      r * w
    ]
    s.as({gloss: 0.95}, () =>
      konczyna(s, [q(-0.12, 0.8), q(0.12, 1.02), q(0.4, 0.78), q(0.75, 0.42), q(1, 0.02)], bok, 6, [
        shade(pazur, 0.8),
        pazur,
        shade(pazur, 1.05),
        WHITE
      ])
    )
  })
  // Grzebień na grzbiecie palca
  s.drobne(() => {
    for (let k = 0; k < os.length - 1; k++) {
      const [a, b] = [os[k]!, os[k + 1]!]
      const t = wersor([b[0] - a[0], b[1] - a[1], b[2] - a[2]])
      // Na zewnątrz zgięcia
      const n = iloczyn(t, bok).map(v => -v) as unknown as Vec
      const at = (q: number, up: number, w: number): Vec => {
        const r = a[3] + (b[3] - a[3]) * q + up
        return [
          a[0] + (b[0] - a[0]) * q + n[0] * r + bok[0] * w,
          a[1] + (b[1] - a[1]) * q + n[1] * r + bok[1] * w,
          a[2] + (b[2] - a[2]) * q + n[2] * r + bok[2] * w
        ]
      }
      if (k < 2) continue
      const c = shade(skora, 1.5)
      const [p0, p1, p2, top] = [at(0.15, -0.012, 0.022), at(0.15, -0.012, -0.022), at(0.95, -0.012, 0), at(0.72, 0.014, 0)]
      s.tri(p1, p0, top, c).tri(p0, p2, top, shade(c, 1.2)).tri(p2, p1, top, shade(c, 1.1))
      s.tri(p0, p1, top, c).tri(p2, p0, top, shade(c, 1.2)).tri(p1, p2, top, shade(c, 1.1))
    }
  })
}

/** Plaster w kropki po spotkaniu z rycerzem */
function plaster(s: Bryla, [x, y, z]: Vec, r: number): void {
  s.drobne(() => {
    const side = Math.sign(z)
    beam(s, [x, y - 0.02, z], [x, y + 0.02, z], r * 2.16, '#f2c9a0', 7)
    const f = frame([x, y, z + side * r * 0.99], [0, 0, side])
    pane(s, f, 0, 0, 0.036, 0.03, '#fff3e0', 0.004)
    nity(s, f, [-0.038, 0.008], [-0.026, -0.008], 2, 0.003, '#c98a5a')
    nity(s, f, [0.026, 0.008], [0.038, -0.008], 2, 0.003, '#c98a5a')
  })
}

function pierscionek(s: Bryla, [x, y, z]: Vec, r: number): void {
  const side = Math.sign(z)
  s.as({gloss: 1}, () => {
    s.drobne(() => beam(s, [x, y - 0.012, z], [x, y + 0.012, z], r * 2.2, '#e8a92c', 7))
    s.as({neon: 0.3}, () =>
      turned(
        s,
        frame([x, y, z + side * (r - 0.006)], [0, 0, side]),
        [
          [0.03, -0.012],
          [0.026, 0.006],
          [0.012, 0.014],
          [0, 0.014]
        ],
        6,
        ['#a3161d', '#f0455a', '#ff9aa8']
      )
    )
  })
}

/** Ręka w swetrze na drutach: ściągacz, paski i kolce, które się przez niego przebiły */
function reka(s: Bryla, l: number, y: number, skora: string, pazur: string, welna: string): void {
  const [x0, x1] = [-l + 0.005, -0.49]
  s.as({gloss: 0.6}, () =>
    konczyna(
      s,
      [
        [-0.54, y + 0.18, 0, 0.15],
        [-0.44, y + 0.16, 0, 0.13],
        [-0.385, y + 0.14, 0, 0.14],
        [-0.35, y + 0.13, 0, 0.1]
      ],
      [0, 0, 1],
      10,
      [skora, shade(skora, 1.1)]
    )
  )
  const pasy: readonly (readonly [number, number, string])[] = [
    [x0, 0.168, welna],
    [x0 + 0.06, 0.182, welna],
    [x0 + 0.09, 0.184, '#f4e3bd'],
    [x0 + 0.12, 0.184, welna],
    [x0 + 0.15, 0.182, '#f4e3bd'],
    [x0 + 0.18, 0.178, welna],
    [x1 - 0.035, 0.168, shade(welna, 0.8)],
    [x1 - 0.03, 0.19, shade(welna, 1.15)],
    [x1 + 0.025, 0.188, shade(welna, 0.8)],
    [x1 + 0.028, 0.148, welna]
  ]
  const f = frame([0, y + 0.188, 0], [1, 0, 0])
  for (let k = 0; k < pasy.length - 1; k++) {
    const [[a, r, c], [b, q]] = [pasy[k]!, pasy[k + 1]!]
    turned(
      s,
      f,
      [
        [r, a],
        [q, b]
      ],
      12,
      [c]
    )
  }
  drum(s, frame([x0, y + 0.188, 0], [-1, 0, 0]), 0.168, 0.006, 12, shade(welna, 0.8), shade(welna, 0.7))
  s.drobne(() => {
    // Oczka ściągacza
    for (let i = 1; i < 6; i++) {
      const a = (i / 6) * Math.PI
      const at = (x: number): Vec => [x, y + 0.188 + Math.sin(a) * 0.191, Math.cos(a) * 0.191]
      beam(s, at(x1 - 0.028), at(x1 + 0.024), 0.012, shade(welna, 0.72), 4)
    }
  })
  for (const [x, h] of [
    [x0 + 0.06, 0.09],
    [x0 + 0.17, 0.08]
  ] as const)
    s.cylinder(x, y + 0.36, 0, 0.034, h, pazur, {sides: 5, r2: 0})
  s.cylinder(-0.425, y + 0.275, 0, 0.03, 0.065, pazur, {sides: 5, r2: 0})
}

/** Lakier do paznokci i cążki, które się poddały */
function przybory(s: Bryla, l: number, y: number, lakier: string): void {
  s.drobne(() => {
    both(side => {
      const [x, z] = [side * 0.02 - 0.4, side * 0.205]
      s.as({gloss: 1}, () => {
        s.cylinder(x, y, z, 0.034, 0.06, lakier, {sides: 7, r2: 0.028, top: shade(lakier, 1.4)})
        s.cylinder(x, y + 0.06, z, 0.015, 0.06, '#23252b', {sides: 6, r2: 0.011})
      })
      const [cx, cz] = [l - 0.055, side * 0.15]
      s.as({gloss: 0.8}, () => {
        beam(s, [cx - 0.05, y + 0.008, cz - 0.03], [cx + 0.02, y + 0.008, cz + 0.02], 0.016, '#c4c9d1', 4)
        beam(s, [cx + 0.03, y + 0.008, cz - 0.05], [cx + 0.02, y + 0.03, cz + 0.02], 0.016, '#aab1ba', 4)
      })
    })
  })
}

export const OBSYDIAN: Projekty = {
  'towarowy-wulkan': {
    model: wulkan,
    loze: [{x: WX, half: 0.245, z: 0.152, dno: 0.36, brzeg: 0.605, gora: 0.7, owal: true, dolem: 0.82, czub: 0.09}]
  },
  'towarowy-smok': {
    model: smok,
    loze: [{x: SX, half: 0.405, z: 0.168, dno: 0.225, brzeg: 0.445, gora: 0.6, owal: true, dolem: 0.85, czub: 0.13}]
  }
}
