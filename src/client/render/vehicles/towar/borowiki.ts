import {hash} from '../../../../shared/random.ts'
import {shade, type Vec} from '../../kit.ts'
import type {Bryla} from '../bryla.ts'
import {BARWY} from '../ladunki.ts'
import {write} from '../letters.ts'
import type {Part} from '../livery.ts'
import {beam, both, circle, drum, fan, flat, type Frame, frame, GOLD, IRON, pane, place, rim, slat, turned} from '../parts.ts'
import {cialo, listek, naczynie, obrecz, owal, podwozie, type Zebro} from './czesci.ts'
import type {Projekty} from './projekt.ts'

const PORY = '#d9cd8c'

/** Borowik od `at` w stronę `kier`; `r` to promień kapelusza */
function borowik(s: Bryla, at: Vec, kier: Vec, r: number, kapelusz: string, trzon = '#eadfc6', boki = 6): void {
  const f = frame(at, kier, Math.abs(kier[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])
  turned(
    s,
    f,
    [
      [0.5 * r, 0],
      [0.36 * r, 0.9 * r],
      [r, 0.92 * r],
      [0.98 * r, 1.14 * r],
      [0.6 * r, 1.48 * r],
      [0, 1.6 * r]
    ],
    boki,
    [trzon, PORY, shade(kapelusz, 0.85), kapelusz, shade(kapelusz, 1.14)]
  )
}

/** Muchomor, którego nikt nie zebrał */
function muchomor(s: Bryla, x: number, y: number, z: number, r: number): void {
  borowik(s, [x, y, z], [0.1, 1, 0.05], r, '#d0382b', '#f6f1e6', 7)
  s.drobne(() => {
    for (const [a, h] of [
      [0.3, 1.32],
      [1.7, 1.34],
      [2.9, 1.3],
      [4.1, 1.33],
      [5.3, 1.31]
    ] as const) {
      const [cos, sin] = [Math.cos(a), Math.sin(a)]
      const f = frame([x + (cos * 0.78 + 0.12) * r, y + h * r, z + (sin * 0.78 + 0.06) * r], [cos * 0.68, 0.74, sin * 0.68])
      flat(s, f, circle(0.17 * r, 5), '#fbf7ee', 0.05 * r)
    }
  })
}

interface Kosz {
  x: number
  half: number
  z: number
  /** Najniższe i najwyższe położenie wierzchu */
  dno: number
  y: number
  czub: number
  ile: number
  /** Ile długości i szerokości zostaje przy dnie */
  dolem: readonly [number, number]
  owal: boolean
}
/** Grzyby w koszu: leżą gęsto, kapeluszami do góry i na boki, a cały wierzch rośnie razem z zapełnieniem */
function grzyby(s: Bryla, o: Kosz): void {
  const barwy = [BARWY.borowiki[0]!, BARWY.borowiki[1]!, '#7a4a28', '#b27b48']
  s.ruch('poziom', o.y - o.dno, o.dolem[0], o.dolem[1], () =>
    s.as({gloss: 0.3}, () => {
      owal(
        s,
        [
          [o.half, o.z, o.y - 0.01],
          [o.half * 0.6, o.z * 0.6, o.y + o.czub * 0.6],
          [0, 0, o.y + o.czub * 0.8]
        ],
        ['#5d4128', '#6b4a2c'],
        {x: o.x, kanty: !o.owal, n: 12}
      )
      for (let i = 0; i < o.ile; i++) {
        const h = hash(i, 41)
        const a = i * 2.39996
        const q = Math.sqrt((i + 0.35) / o.ile)
        // W korycie spirala rozciąga się do rogów
        const k = o.owal ? 0.84 : 0.84 * Math.min(1.25, 1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))))
        const [u, v] = [Math.cos(a) * q * k, Math.sin(a) * q * k]
        const r = 0.062 + ((h & 7) / 7) * 0.02
        const w = (Math.max(Math.abs(u) * o.half, 0.001) + r - o.half) * (u > 0 ? 1 : -1)
        const x = o.x + u * o.half - (Math.abs(u) * o.half + r > o.half ? w : 0)
        const z = Math.sign(v) * Math.min(Math.abs(v) * o.z, o.z - r * 0.9)
        const [dx, dz] = [((h >>> 3) & 15) / 15 - 0.5, ((h >>> 7) & 15) / 15 - 0.5]
        const lezy = i % 3 === 2
        borowik(
          s,
          [x - dx * r, o.y + o.czub * (1 - q * q) - r * (lezy ? 0.1 : 0.7), z - dz * r],
          lezy ? [dx * 2.6 + 0.3, 0.35, dz * 1.6] : [dx * 1.1 + u * 0.4, 1, dz * 1.1 + v * 0.4],
          r,
          barwy[h % 4]!
        )
      }
    })
  )
}

/** Pleciony kosz z pałąkiem: kraciasta ściereczka na brzegu, kozik, ślimak i drogowskaz do dużego lasu */
function grzybiarz(p: Part): Bryla {
  const {c} = p
  const {s, l, y} = podwozie(p, '#4a6336', '#6f9440')
  const [wiklina, jasna, ciemna] = [c.body, shade(c.body, 1.2), shade(c.body, 0.72)]
  const n = 18
  const profil = [
    [0.365, 0.19, 0.012],
    [0.415, 0.228, 0.09],
    [0.438, 0.245, 0.18],
    [0.446, 0.25, 0.262]
  ] as const
  const miara = (t: number): readonly [number, number, number] => {
    const k = Math.min(2, Math.floor(t * 3))
    const u = t * 3 - k
    const [a, b] = [profil[k]!, profil[k + 1]!]
    return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]
  }
  const at = (i: number, t: number, out: number): Vec => {
    const a = (i / n) * Math.PI * 2
    const [rx, rz, h] = miara(t)
    return [Math.cos(a) * (rx + out), y + h, -Math.sin(a) * (rz + out)]
  }
  s.as({gloss: 0.2}, () => {
    naczynie(
      s,
      profil.map(([a, b, h]) => [a, b, y + h] as const),
      ciemna,
      {n, gruba: 0.026, srodek: shade(c.body, 0.5), dno: shade(c.body, 0.42), brzeg: wiklina}
    )
    obrecz(s, [0.36, 0.186, y], 0.03, 0.014, c.roof, {n})
    // Brzeg skręcony z jasnej i ciemnej witki
    const q = (i: number, out: number, h: number): Vec => {
      const a = (i / n) * Math.PI * 2
      return [Math.cos(a) * (0.444 + out), y + h, -Math.sin(a) * (0.248 + out)]
    }
    for (let i = 0; i < n; i++) {
      const k = i % 2 ? jasna : shade(c.body, 0.8)
      s.quad(q(i, 0.002, 0.238), q(i + 1, 0.002, 0.238), q(i + 1.5, 0.017, 0.262), q(i + 0.5, 0.017, 0.262), shade(k, 0.9))
      s.quad(q(i + 0.5, 0.017, 0.262), q(i + 1.5, 0.017, 0.262), q(i + 2, -0.004, 0.287), q(i + 1, -0.004, 0.287), k)
      s.quad(q(i + 1, -0.004, 0.287), q(i + 2, -0.004, 0.287), q(i + 2.5, -0.028, 0.258), q(i + 1.5, -0.028, 0.258), shade(k, 0.75))
    }
  })
  // Splot: co druga witka wychodzi na wierzch, a w następnym rzędzie na odwrót
  s.drobne(() => {
    const rzedow = 5
    for (let k = 0; k < rzedow; k++)
      for (let i = 0; i < n; i++) {
        const [a, b] = [0.1 + (k / rzedow) * 0.84, 0.1 + ((k + 0.9) / rzedow) * 0.84]
        const m = (a + b) / 2
        const out = (i + k) % 2 ? 0.016 : 0.007
        const kolor = (i + k) % 2 ? jasna : wiklina
        s.quad(at(i, a, 0.001), at(i + 1, a, 0.001), at(i + 1, m, out), at(i, m, out), shade(kolor, 0.86))
        s.quad(at(i, m, out), at(i + 1, m, out), at(i + 1, b, 0.001), at(i, b, 0.001), kolor)
      }
  })
  // Pałąk z dwóch witek, skręconych ze sobą
  const luk = (t: number, r = 0, faza = 0): Vec => {
    const k = Math.cos(Math.PI * t)
    const [nx, ny] = [-k, Math.sin(Math.PI * t)]
    const b = t * 25 + faza
    return [-0.436 * k + nx * Math.cos(b) * r, y + 0.26 + 0.475 * Math.sin(Math.PI * t) + ny * Math.cos(b) * r, Math.sin(b) * r]
  }
  s.as({gloss: 0.25}, () => {
    s.tube(
      Array.from({length: 11}, (_, i) => luk(i / 10)),
      0.02,
      ciemna,
      {sides: 5}
    )
    s.drobne(() => {
      for (const faza of [0, Math.PI])
        s.tube(
          Array.from({length: 20}, (_, i) => luk(i / 19, 0.017, faza)),
          0.0115,
          faza ? jasna : wiklina,
          {sides: 3}
        )
      for (const e of [0.02, 0.98]) {
        const [x, h] = luk(e)
        s.cylinder(x, h - 0.03, 0, 0.034, 0.03, c.roof, {sides: 7})
      }
    })
  })
  // Kraciasta ściereczka przewieszona przez brzeg
  const biel = '#f7f3e6'
  both(side => {
    const srodek = side * 0.1
    const at = (u: number, v: number, out: number): Vec => {
      // v od -1 (w środku kosza) przez 0 (na brzegu) do 1 (czubek na burcie)
      const x = srodek + u * 0.15 * (v > 0 ? 1 - v * 0.45 : 1)
      const q = Math.sqrt(Math.max(0, 1 - (x / 0.46) ** 2))
      const spad = v > 0 ? v * (0.13 + 0.05 * Math.cos(u * 2.4)) : 0
      const z = v < 0 ? 0.262 + v * 0.06 : 0.27 - spad * 0.13
      return [x, y + 0.286 - spad - (v < -0.5 ? 0.02 : 0) + (v < 0 ? out : 0), side * (z * q + (v < 0 ? 0 : out))]
    }
    const pole = (u0: number, u1: number, v0: number, v1: number, out: number, k: string): void => {
      const q = [at(u0, v1, out), at(u1, v1, out), at(u1, v0, out), at(u0, v0, out)] as const
      if (side > 0) s.quad(q[0], q[1], q[2], q[3], k)
      else s.quad(q[3], q[2], q[1], q[0], k)
    }
    for (let i = 0; i < 4; i++) {
      const [a, b] = [-1 + i / 2, -0.5 + i / 2]
      pole(a, b, -1, 0, 0.002, c.accent)
      pole(a, b, 0, 0.5, 0.002, c.accent)
      pole(a, b, 0.5, 1, 0.002, shade(c.accent, 0.92))
    }
    s.drobne(() => {
      for (let i = 0; i < 6; i++)
        for (let k = 0; k < 6; k++) if ((i + k) % 2) pole(-1 + i / 3, -1 + (i + 1) / 3, -1 + k / 3, -1 + (k + 1) / 3, 0.006, biel)
    })
    // Kozik zatknięty za splot
    s.drobne(() => {
      const f = frame([side * -0.2, y + 0.15, side * 0.245], [0, 0.1, side], [0.5 * side, 0.87, 0])
      s.as({gloss: 0.5}, () => {
        slat(s, f, 0, 0.045, 0.026, 0.1, 0.022, '#b5432f')
        for (const b of [0.02, 0.07]) slat(s, f, 0, b, 0.008, 0.008, 0.025, GOLD)
      })
      s.as({gloss: 1}, () =>
        flat(
          s,
          f,
          [
            [-0.01, -0.005],
            [-0.006, -0.07],
            [0.018, -0.095],
            [0.014, -0.005]
          ],
          '#d5dae0',
          0.018
        )
      )
    })
    // Dębowe liście pod koszem
    s.drobne(() => {
      for (const [a, k] of [
        [0.49, '#c97a2c'],
        [0.44, '#d8a13a'],
        [-0.36, '#b5602a']
      ] as const) {
        const [x, z] = [a * side, side * (0.205 + (k.length % 2) * 0.01)]
        listek(
          s,
          [
            [x - 0.045, y + 0.004, z],
            [x - 0.01, y + 0.012, z + 0.024],
            [x + 0.04, y + 0.006, z + 0.008],
            [x + 0.01, y + 0.02, z - 0.02]
          ],
          k
        )
      }
    })
  })
  muchomor(s, -l + 0.07, y, -0.17, 0.05)
  muchomor(s, -l + 0.055, y, 0.165, 0.034)
  slimak(s, l - 0.075, y, -0.17, c.accent)
  drogowskaz(s, l - 0.055, y, 0.165, c.roof)
  return s
}

/** Ślimak: zdąży, jeśli nikt nie ruszy */
function slimak(s: Bryla, x: number, y: number, z: number, muszla: string): void {
  s.as({gloss: 0.6}, () => {
    cialo(
      s,
      [
        [x - 0.06, 0, 0, y + 0.01],
        [x - 0.02, 0.016, 0.018, y + 0.014],
        [x + 0.045, 0.018, 0.018, y + 0.018],
        [x + 0.065, 0, 0, y + 0.034]
      ],
      '#d8b98a',
      {z, n: 6}
    )
    for (const e of [1, -1])
      turned(
        s,
        frame([x - 0.005, y + 0.05, z], [0, 0, e]),
        [
          [0.042, 0],
          [0.036, 0.018],
          [0.014, 0.026],
          [0, 0.02]
        ],
        8,
        [muszla, shade(muszla, 1.3), '#f0dcae']
      )
    s.drobne(() => {
      for (const e of [1, -1]) {
        beam(s, [x + 0.052, y + 0.03, z + e * 0.008], [x + 0.062, y + 0.07, z + e * 0.014], 0.005, '#d8b98a')
        s.ico(x + 0.062, y + 0.072, z + e * 0.014, 0.007, '#1d1512')
      }
    })
  })
}

/** Drogowskaz do lasu: którego? dużego */
function drogowskaz(s: Bryla, x: number, y: number, z: number, slupek: string): void {
  beam(s, [x, y, z], [x, y + 0.44, z], 0.024, slupek, 5)
  s.cylinder(x, y + 0.43, z, 0.02, 0.022, shade(slupek, 1.3), {sides: 5, r2: 0})
  for (const [h, way, text] of [
    [0.375, -1, 'DUŻY'],
    [0.29, -1, 'LAS']
  ] as const) {
    const [a, b] = [x + 0.03, x + way * (text.length * 0.036 + 0.03)]
    const ksztalt: [number, number][] = [
      [a, y + h - 0.033],
      [a, y + h + 0.033],
      [b, y + h + 0.033],
      [b - 0.03, y + h],
      [b, y + h - 0.033]
    ]
    for (const e of [1, -1]) {
      const f: Frame = frame([0, 0, z + e * 0.016], [0, 0, e])
      const punkty = ksztalt.map(([px, py]): [number, number] => [px * f.r[0], py])
      flat(s, f, e > 0 ? punkty.reverse() : punkty, '#e7c98f', 0.006)
      s.drobne(() => write(s, {...f, o: [(a + b) / 2 - 0.004, y + h, z + e * 0.016]}, text, 0.04, '#4a2f1c', {lift: 0.0075, bold: 1.35}))
    }
    for (let i = 0; i < ksztalt.length; i++) {
      const [p, q] = [ksztalt[i]!, ksztalt[(i + 1) % ksztalt.length]!]
      s.quad([p[0], p[1], z + 0.022], [p[0], p[1], z - 0.022], [q[0], q[1], z - 0.022], [q[0], q[1], z + 0.022], '#b98b52')
    }
  }
}

/** Koryto w trzonie prawdziwka: otwarte od góry, grube i z brzegiem. `od` i `do` jak w `cialo`. */
function koryto(
  s: Bryla,
  zebra: readonly Zebro[],
  gruba: number,
  [n, od, doo]: readonly [number, number, number],
  k: readonly [string, string, string]
): void {
  const wewn = zebra.map(([x, a, b, y]): Zebro => [x, a - gruba, b - gruba, y])
  cialo(s, zebra, (r, i) => shade(k[0], [1, 0.95, 1.04][(r + i) % 3]!), {n, od, do: doo})
  cialo(s, wewn, k[1], {n, od, do: doo, wnetrze: true})
  const at = ([x, a, b, y]: Zebro, i: number): Vec => [x, y + Math.sin((i / n) * Math.PI * 2) * a, Math.cos((i / n) * Math.PI * 2) * b]
  for (let r = 0; r < zebra.length - 1; r++) {
    const [z0, z1, w0, w1] = [zebra[r]!, zebra[r + 1]!, wewn[r]!, wewn[r + 1]!]
    s.quad(at(w0, od), at(z0, od), at(z1, od), at(w1, od), k[2])
    s.quad(at(z0, doo), at(w0, doo), at(w1, doo), at(z1, doo), k[2])
  }
}

const TRZON = {x0: -0.33, x1: 0.3, r: 0.24, z: 0.255} as const

/** Olbrzymi borowik na boku: w trzonie jadą grzyby, a w grubym końcu mieszka krasnoludek z widokiem na tory */
function prawdziwek(p: Part): Bryla {
  const {c} = p
  const {s, l, y} = podwozie(p, '#4a6336', '#6f9440')
  const t = TRZON
  const os = y + t.r - 0.012
  s.as({gloss: 0.15}, () => {
    koryto(
      s,
      [
        [t.x0, t.r, t.z, os],
        [-0.12, t.r - 0.012, t.z - 0.012, os],
        [0.1, t.r - 0.01, t.z - 0.012, os],
        [t.x1, t.r - 0.022, t.z - 0.02, os]
      ],
      0.034,
      [16, 6, 18],
      [c.body, '#a89468', shade(c.body, 1.08)]
    )
    // Gruby koniec trzonu: domek
    cialo(
      s,
      [
        [-0.685, 0, 0, y + 0.19],
        [-0.67, 0.12, 0.13, y + 0.19],
        [-0.625, 0.215, 0.22, y + 0.21],
        [-0.53, 0.272, 0.275, y + 0.255],
        [-0.43, 0.272, 0.28, y + 0.255],
        [t.x0, t.r + 0.012, t.z + 0.004, os + 0.006]
      ],
      (k, i) => shade(c.body, [0.97, 1.03, 0.93, 1][(k * 3 + i) % 4]!),
      {n: 14}
    )
    // Ściana między domkiem a grzybami
    const sciana = frame([t.x0, os, 0], [1, 0, 0])
    flat(
      s,
      sciana,
      circle(1, 14).map(([a, b]) => [a * (t.z + 0.003), b * (t.r + 0.011)]),
      '#c9b88c'
    )
  })
  // Kapelusz stoi na sztorc jak koło
  const kapelusz = c.accent
  const ky = y + 0.382
  s.as({gloss: 0.6}, () => {
    cialo(
      s,
      [
        [0.255, 0.15, 0.15, ky - 0.1],
        [0.285, 0.35, 0.27, ky],
        [0.315, 0.385, 0.288, ky],
        [0.4, 0.375, 0.284, ky],
        [0.52, 0.3, 0.235, ky],
        [0.61, 0.18, 0.15, ky],
        [0.645, 0, 0, ky]
      ],
      (k, i) => (k === 0 ? shade(PORY, i % 2 ? 1 : 0.93) : shade(kapelusz, [0.8, 1, 1.12, 1.2, 1.28][k - 1]! * (i % 3 ? 1 : 0.94))),
      {n: 16}
    )
  })
  const naKapeluszu = (a: number, b: number, d: number): Vec => [0.47 + a * 0.1, ky + 0.318 - a * 0.07 + d, b * 0.1 + 0.03]
  s.drobne(() => {
    // Siateczka na trzonie i liść, który się przykleił
    both(side => {
      for (const [x, h] of [
        [-0.24, 0.1],
        [-0.1, 0.2],
        [0.04, 0.09],
        [0.17, 0.19]
      ] as const) {
        const q = (h - t.r + 0.012) / t.r
        const f = frame([x, y + h, side * (t.z - 0.01) * Math.sqrt(1 - q * q)], [0, q, side])
        flat(
          s,
          f,
          [
            [-0.045, 0],
            [0, -0.018],
            [0.045, 0],
            [0, 0.018]
          ],
          shade(c.body, 0.8),
          0.002
        )
      }
    })
    for (const [a, b] of [
      [1, 1],
      [-1, 1]
    ] as const)
      listek(
        s,
        [naKapeluszu(-0.6, 0, 0.012), naKapeluszu(0.1, 0.7 * a * b, 0.03), naKapeluszu(0.9, 0.1, 0.02), naKapeluszu(0.1, 0, 0.012)],
        a > 0 ? '#d8a13a' : '#c98a2c'
      )
  })
  domek(s, c, y)
  // Mech, trawa i mały sąsiad
  muchomor(s, l - 0.06, y, 0.185, 0.045)
  borowik(s, [l - 0.05, y, -0.17], [0.1, 1, 0], 0.046, kapelusz)
  s.as({sway: 0.05}, () =>
    s.drobne(() => {
      for (let i = 0; i < 12; i++) {
        const side = i % 2 ? 1 : -1
        const [x, z] = [-0.3 + (i >> 1) * 0.105, side * (0.215 + (i % 3) * 0.008)]
        listek(
          s,
          [
            [x - 0.014, y, z],
            [x + 0.014, y, z],
            [x + (i % 3) * 0.008 - 0.008, y + 0.05 + (i % 4) * 0.008, z + side * 0.01]
          ],
          i % 3 ? '#5f8f35' : '#7fae48'
        )
      }
    })
  )
  return s
}

/** Drzwi, okno, komin i lokator */
function domek(s: Bryla, c: Part['c'], y: number): void {
  const x = -0.49
  both(side => {
    // Ganek z daszkiem w kolorze mchu
    s.as({gloss: 0.3}, () => {
      s.box(x, y, side * 0.235, 0.17, 0.215, 0.088, shade(c.body, 0.88))
      const at = (a: number, h: number, z: number): Vec => [x + a, y + h, side * z]
      const pas = (a: number, b: number, kolor: string): void => {
        const q = [at(a, 0.2, 0.286), at(b, 0.285, 0.286), at(b, 0.285, 0.17), at(a, 0.2, 0.17)] as const
        const [wierzch, spod] = a * side < 0 ? [kolor, shade(kolor, 0.6)] : [shade(kolor, 0.6), kolor]
        s.quad(q[0], q[1], q[2], q[3], wierzch).quad(q[3], q[2], q[1], q[0], spod)
      }
      // Deska czołowa, bo sam daszek chowa się w krągłości trzonu
      for (const e of [1, -1]) {
        const q = [at(e * 0.116, 0.17, 0.288), at(e * 0.116, 0.203, 0.288), at(0, 0.291, 0.288), at(0, 0.25, 0.288)] as const
        if (e * side < 0) s.quad(q[3], q[2], q[1], q[0], shade(c.roof, 1.1))
        else s.quad(q[0], q[1], q[2], q[3], shade(c.roof, 0.95))
      }
      pas(-0.112, 0, c.roof)
      pas(0.112, 0, shade(c.roof, 1.15))
      const szczyt = [at(-0.085, 0.215, 0.28), at(0.085, 0.215, 0.28), at(0, 0.272, 0.28)]
      fan(s, side > 0 ? szczyt : szczyt.reverse(), shade(c.body, 0.96))
    })
    const f = frame([x, y + 0.1, side * 0.279], [0, 0, side])
    const luk: [number, number][] = [
      [-0.045, -0.095],
      [0.045, -0.095],
      [0.045, 0.045],
      [0.022, 0.077],
      [-0.022, 0.077],
      [-0.045, 0.045]
    ]
    flat(
      s,
      f,
      luk.map(([a, b]) => [a * 1.28, b * 1.12]),
      '#6b4426',
      0.002
    )
    flat(s, f, luk, c.roof, 0.005)
    s.drobne(() => {
      for (const a of [-0.015, 0.015]) pane(s, f, a, -0.01, 0.004, 0.16, shade(c.roof, 0.65), 0.0058)
      drum(s, {...f, o: place(f, 0.032, -0.015, 0.004)}, 0.007, 0.005, 6, GOLD)
      s.as({neon: 0.5}, () => drum(s, {...f, o: place(f, 0, 0.04, 0.005)}, 0.014, 0.002, 7, '#6b4426', '#ffe08a'))
      pane(s, f, 0, 0.134, 0.03, 0.03, '#f4f1e8', 0.002)
      write(s, {...f, o: place(f, 0, 0.134)}, '1', 0.022, '#3a2c26', {lift: 0.0035})
    })
    // Okienko w trzonie, w środku pali się światło
    const o = frame([-0.345, y + 0.235, side * 0.254], [0.12, -0.02, side])
    drum(s, o, 0.046, 0.016, 9, '#8a5a30', '#6b4426')
    s.as({neon: 0.55}, () => flat(s, o, circle(0.034, 9), '#ffd873', 0.0175))
    s.drobne(() => {
      slat(s, o, 0, 0, 0.008, 0.066, 0.02, '#8a5a30')
      slat(s, o, 0, 0, 0.066, 0.008, 0.02, '#8a5a30')
    })
  })
  // Okno z widokiem na tory
  const tyl = frame([-0.668, y + 0.235, 0], [-1, 0.14, 0])
  s.as({neon: 0.55}, () => pane(s, tyl, 0, 0, 0.1, 0.09, '#ffd873', 0.012))
  rim(s, tyl, 0, 0, 0.1, 0.09, 0.018, 0.02, '#8a5a30')
  s.drobne(() => {
    slat(s, tyl, 0, 0, 0.008, 0.09, 0.016, '#8a5a30')
    slat(s, tyl, 0, 0, 0.1, 0.008, 0.016, '#8a5a30')
    s.box(-0.69, y + 0.155, 0, 0.03, 0.03, 0.12, '#a8703d', {bottom: true})
    for (const z of [-0.035, 0, 0.035]) s.ico(-0.69, y + 0.195, z, 0.018, z ? '#e0453a' : '#f2c41c')
  })
  // Krzywy komin
  s.as({gloss: 0.1}, () => {
    beam(s, [-0.4, y + 0.48, -0.11], [-0.415, y + 0.64, -0.12], 0.075, '#a5573c', 6)
    s.cylinder(-0.415, y + 0.635, -0.12, 0.046, 0.022, '#c9775a', {sides: 6, top: '#1b1c20'})
  })
  s.marks.push({kind: 'kuchnia', at: [-0.415, y + 0.67, -0.12]})
  krasnal(s, -0.525, y + 0.505, 0.03)
}

/** Krasnoludek siedzi na dachu z lornetką */
function krasnal(s: Bryla, x: number, y: number, z: number): void {
  const [skora, broda] = ['#f0b892', '#f4f1e8']
  s.cylinder(x, y, z, 0.046, 0.07, '#3f6fa8', {sides: 7, r2: 0.03})
  s.ico(x - 0.004, y + 0.096, z, 0.036, skora)
  s.as({gloss: 0.1}, () => {
    s.cylinder(x + 0.006, y + 0.108, z, 0.043, 0.112, '#d0342a', {sides: 7, r2: 0})
  })
  // Broda wisi w stronę, w którą patrzy, czyli do tyłu pociągu
  s.ico(x - 0.03, y + 0.07, z, 0.032, [broda, '#e4dfd2'], {squash: 1.2})
  s.drobne(() => {
    for (const e of [1, -1]) {
      beam(s, [x + 0.004, y + 0.055, z + e * 0.035], [x - 0.05, y + 0.088, z + e * 0.024], 0.018, '#3f6fa8', 4)
      beam(s, [x - 0.036, y + 0.1, z + e * 0.014], [x - 0.078, y + 0.102, z + e * 0.016], 0.02, '#23252b', 5)
      const f = frame([x - 0.078, y + 0.102, z + e * 0.016], [-1, 0, 0])
      flat(s, f, circle(0.0095, 5), '#8fb6d8', 0.001)
      s.box(x - 0.045, y - 0.01, z + e * 0.022, 0.06, 0.022, 0.022, '#5a3a24', {bottom: true})
      s.ico(x - 0.08, y, z + e * 0.022, 0.018, IRON, {squash: 0.8})
    }
  })
}

export const BOROWIKI: Projekty = {
  'towarowy-grzybiarz': {
    model: grzybiarz,
    towar: s => grzyby(s, {x: 0, half: 0.415, z: 0.218, dno: 0.235, y: 0.432, czub: 0.075, ile: 17, dolem: [0.8, 0.74], owal: true})
  },
  'towarowy-prawdziwek': {
    model: prawdziwek,
    towar: s => grzyby(s, {x: -0.02, half: 0.29, z: 0.172, dno: 0.25, y: 0.505, czub: 0.085, ile: 16, dolem: [1, 0.55], owal: false})
  }
}
