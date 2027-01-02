import {chance, hash} from '../../../../shared/random.ts'
import {shade, type Vec} from '../../kit.ts'
import type {Bryla} from '../bryla.ts'
import {BARWY} from '../ladunki.ts'
import type {Part} from '../livery.ts'
import {beam, both, drum, fan, flat, frame, GOLD, pane, place, STEEL, wire} from '../parts.ts'
import {cialo, gwiazdka, listek, odwrotnie, oko, owal, plyta, podwozie, type Punkt, waz} from './czesci.ts'
import type {Projekty} from './projekt.ts'

/** Srebrna ryba o środku w `o`: pysk w stronę `d`, grzbiet w stronę `grzbiet` */
function ryba(s: Bryla, o: Vec, d: Vec, grzbiet: Vec, dl: number, i: number): void {
  const f = frame(o, d, grzbiet)
  const at = (w: number, h: number, t: number): Vec => place(f, w * dl, h * dl, t * dl)
  const pierscien = (w: number, h: number, t: number): Vec[] => [at(w, 0, t), at(0, h, t), at(-w, 0, t), at(0, -h, t)]
  const pierscienie = [pierscien(0.012, 0.045, -0.28), pierscien(0.09, 0.17, 0), pierscien(0.085, 0.14, 0.27)]
  const pysk = at(0, -0.02, 0.47)
  const gora = ['#8fb2c8', '#a9c6d6', '#7a9fb8'][i % 3]!
  const barwy = [gora, gora, '#f2f8fb', '#f2f8fb']
  s.as({gloss: 0.45}, () => {
    for (let k = 0; k < 4; k++) {
      const j = (k + 1) % 4
      for (const [r, q] of [pierscienie.slice(0, 2), pierscienie.slice(1)]) s.quad(r![k]!, r![j]!, q![j]!, q![k]!, barwy[k]!)
      s.tri(pierscienie[2]![k]!, pierscienie[2]![j]!, pysk, shade(barwy[k]!, 0.88))
    }
    listek(s, [at(0, 0, -0.25), at(0, 0.17, -0.5), at(0, 0, -0.4), at(0, -0.17, -0.5)], shade(gora, 0.68), shade(gora, 0.68))
  })
  s.drobne(() => {
    for (const e of [1, -1]) {
      const oczko = (r: number, w: number): Vec[] => [
        at(e * w, 0.045 - r, 0.27),
        at(e * (w - 0.004), 0.045, 0.27 - r),
        at(e * (w - 0.02), 0.045 + r, 0.27),
        at(e * (w - 0.02), 0.045, 0.27 + r)
      ]
      for (const [r, w, c] of [
        [0.046, 0.09, '#ffffff'],
        [0.026, 0.096, '#16202b']
      ] as const)
        fan(s, e > 0 ? oczko(r, w) : oczko(r, w).reverse(), c)
    }
  })
}
// --- Kula Złotej Rybki ---

const KULA = {rx: 0.335, rz: 0.28, n: 18} as const
/** Profil szkła od dna do szyjki: jaka część promienia i na jakiej wysokości */
const SZKLO = [
  [0.42, 0.222],
  [0.74, 0.246],
  [0.93, 0.308],
  [1, 0.39],
  [1, 0.48],
  [0.94, 0.568],
  [0.82, 0.642],
  [0.67, 0.694]
] as const
function promien(y: number): number {
  const k = Math.min(SZKLO.length - 2, Math.max(0, SZKLO.findIndex(([, h]) => h >= y) - 1))
  const [[q0, y0], [q1, y1]] = [SZKLO[k]!, SZKLO[k + 1]!]
  return q0 + ((q1 - q0) * (y - y0)) / (y1 - y0)
}
/** Punkt na kuli: `i` z osiemnastu części obwodu, licząc od przodu w stronę lewej burty */
const naKuli = (i: number, y: number, q = promien(y)): Vec => {
  const a = (i / KULA.n) * Math.PI * 2
  return [Math.cos(a) * KULA.rx * q, y, -Math.sin(a) * KULA.rz * q]
}

/** Akwarium na drewnianej podstawce, w nim zamek, a na brzegu złota rybka w koronie, która przyjmuje życzenia */
function kula(p: Part): Bryla {
  const {c} = p
  const {s, l, y} = podwozie(p, shade(c.roof, 0.5), shade(c.roof, 0.8))
  const {n} = KULA
  // Podstawka
  s.as({gloss: 0.35}, () => {
    for (const [x, z] of [
      [0.2, 0.17],
      [0.2, -0.17],
      [-0.2, 0.17],
      [-0.2, -0.17]
    ] as const)
      s.box(x, y, z, 0.06, 0.02, 0.06, shade(c.roof, 0.65))
    owal(
      s,
      [
        [0.3, 0.24, y + 0.016],
        [0.32, 0.262, y + 0.044],
        [0.285, 0.232, y + 0.05],
        [0.285, 0.232, y + 0.068],
        [0.25, 0.205, y + 0.072]
      ],
      [c.roof, shade(c.roof, 1.12), shade(c.roof, 0.85), shade(c.roof, 1.2)],
      {n}
    )
  })
  zwirek(s)
  zamek(s, -0.13, 0.306)
  wodorosty(s)
  // Szkło widać tylko po drugiej stronie, od środka; z bliższej zostają brzeg i błyski
  const szyba = shade(c.body, 1.28)
  s.as({gloss: 0.95}, () => {
    for (let k = 1; k < SZKLO.length - 1; k++)
      for (let i = 0; i < n; i++) {
        const [a, b] = [SZKLO[k]![1], SZKLO[k + 1]![1]]
        const kolor = shade(szyba, [0, 0.84, 0.9, 0.95, 1, 1.04, 1.08][k]! * (i % 2 ? 1 : 0.97))
        s.quad(naKuli(i + 1, a), naKuli(i, a), naKuli(i, b), naKuli(i + 1, b), kolor)
      }
    owal(
      s,
      (
        [
          [0.69, 0.692],
          [0.88, 0.735],
          [0.9, 0.752],
          [0.68, 0.727],
          [0.645, 0.696]
        ] as const
      ).map(([q, h]) => [KULA.rx * q, KULA.rz * q, h] as const),
      [shade(c.body, 1.2), '#ffffff', shade(c.body, 1.35), shade(c.body, 1.15)],
      {n}
    )
    const blysk = (i: number, e: number, y0: number, y1: number): void => {
      const at = (w: number, t: number): Vec => {
        const h = y0 + (y1 - y0) * t
        // Końce węższe, żeby błysk był zaokrąglony jak szkło
        return naKuli(i + w * e * (t === 0 || t === 1 ? 0.45 : 1), h, promien(h) + 0.012)
      }
      for (const [t0, t1] of [
        [0, 0.22],
        [0.22, 0.6],
        [0.6, 1]
      ] as const)
        s.quad(at(-1, t0), at(1, t0), at(1, t1), at(-1, t1), '#ffffff')
    }
    for (const strona of [1, -1]) {
      const od = (k: number): number => 9 + strona * k
      blysk(od(2.3), 0.15, 0.4, 0.6)
      blysk(od(1.8), 0.07, 0.42, 0.55)
      blysk(od(7.3), 0.1, 0.32, 0.42)
    }
  })
  rybka(s, c.accent)
  okienko(s, l, y, c)
  s.drobne(() => siatka(s, -l + 0.06, y, c))
  return s
}

const KAMYKI = ['#e9cf9f', '#f3e3c3', '#d99f6c', '#c7b08a', '#e7b0a0'] as const
function zwirek(s: Bryla): void {
  const pierscienie = [
    [0.42, 0.224],
    [0.74, 0.248],
    [0.91, 0.3],
    [0.62, 0.316],
    [0.3, 0.308]
  ] as const
  const {n} = KULA
  for (let k = 0; k < pierscienie.length - 1; k++)
    for (let i = 0; i < n; i++) {
      const at = (j: number, w: number): Vec => {
        const [q, h] = pierscienie[w]!
        return naKuli(j, h + (w > 1 ? (chance(j % n, w, 5) - 0.5) * 0.016 : 0), q)
      }
      const barwa = (e: number): string => KAMYKI[hash(i, k, e) % KAMYKI.length]!
      s.tri(at(i, k), at(i + 1, k), at(i + 1, k + 1), barwa(1)).tri(at(i, k), at(i + 1, k + 1), at(i, k + 1), barwa(2))
    }
  fan(
    s,
    Array.from({length: n}, (_, i) => naKuli(i, 0.308 + (chance(i, 4, 5) - 0.5) * 0.016, 0.3)),
    KAMYKI[1]
  )
}

function zamek(s: Bryla, x: number, y: number): void {
  const [mur, dach] = ['#f0d9b5', '#d8577a']
  s.box(x, y, 0, 0.14, 0.085, 0.09, mur, {top: shade(mur, 0.85)})
  for (const [dx, r, h, dz] of [
    [-0.075, 0.04, 0.165, 0.015],
    [0.07, 0.034, 0.12, -0.015]
  ] as const) {
    s.cylinder(x + dx, y, dz, r, h, shade(mur, 1.05), {sides: 8})
    s.cylinder(x + dx, y + h, dz, r * 1.4, r * 1.9, dach, {sides: 8, r2: 0})
  }
  s.drobne(() => {
    for (const k of [-0.028, 0, 0.028]) for (const e of [1, -1]) s.box(x + k, y + 0.085, e * 0.036, 0.016, 0.016, 0.018, mur)
    both(side => {
      const f = frame([x, y, side * 0.046], [0, 0, side])
      flat(
        s,
        f,
        [
          [-0.022, 0],
          [0.022, 0],
          [0.022, 0.035],
          [0, 0.055],
          [-0.022, 0.035]
        ],
        '#6b4a4f'
      )
      pane(s, frame([x - 0.075, y + 0.115, 0.015 + side * 0.039], [0, 0, side]), 0, 0, 0.016, 0.03, '#6b4a4f', 0.001)
      pane(s, frame([x + 0.07, y + 0.08, -0.015 + side * 0.033], [0, 0, side]), 0, 0, 0.014, 0.026, '#6b4a4f', 0.001)
    })
  })
}

function wodorosty(s: Bryla): void {
  s.as({sway: 0.05, gloss: 0.1}, () => {
    for (const [i, [x, z, h]] of (
      [
        [0.03, 0.13, 0.2],
        [0.05, -0.14, 0.23],
        [-0.25, 0.08, 0.17],
        [-0.24, -0.09, 0.21]
      ] as const
    ).entries()) {
      const k = i % 2 ? '#3f9a5a' : '#62b84e'
      const at = (t: number, e: number): Vec => [
        x + Math.sin(t * 7 + i) * 0.018 + e * 0.017 * (1 - t * 0.7),
        0.3 + h * t,
        z + e * 0.006 + Math.cos(t * 5 + i) * 0.008
      ]
      for (const t of [0, 1 / 3, 2 / 3]) listek(s, [at(t, -1), at(t, 1), at(t + 1 / 3, 1), at(t + 1 / 3, -1)], shade(k, 0.85 + t * 0.3))
    }
  })
}

/** Złota rybka przewieszona przez brzeg jak sąsiadka w oknie */
function rybka(s: Bryla, kolor: string): void {
  const jasny = shade(kolor, 1.22)
  s.ruch('wahacz', 0.3, 0.74, 0.07, () => {
    s.as({gloss: 0.85}, () => {
      waz(
        s,
        [
          [[0.145, 0.565, 0], 0.012, 0.026],
          [[0.185, 0.64, 0], 0.038, 0.05],
          [[0.24, 0.725, 0], 0.066, 0.08],
          [[0.315, 0.79, 0], 0.08, 0.09],
          [[0.395, 0.812, 0], 0.074, 0.078],
          [[0.445, 0.805, 0], 0.046, 0.048],
          [[0.462, 0.8, 0], 0.02, 0.02]
        ],
        [shade(kolor, 0.92), kolor, shade(kolor, 1.06), jasny, shade(kolor, 1.1), kolor],
        9
      )
      // Jasny brzuszek oparty o brzeg
      waz(
        s,
        [
          [[0.235, 0.685, 0], 0.03, 0.03],
          [[0.3, 0.745, 0], 0.062, 0.058],
          [[0.385, 0.775, 0], 0.058, 0.05],
          [[0.435, 0.785, 0], 0.03, 0.03]
        ],
        ['#ffd98a', '#ffe3a3', '#ffd98a'],
        8
      )
      // Usta w zdziwione kółko
      const f = frame([0.455, 0.797, 0], [1, -0.05, 0])
      s.drobne(() => drum(s, f, 0.022, 0.014, 8, shade(kolor, 1.15), '#c4573a', 0, 0.019))
    })
    // Welonowy ogon wisi w wodzie
    s.as({gloss: 0.4, sway: 0.05}, () => {
      for (const e of [-1, 0, 1])
        listek(
          s,
          [
            [0.152, 0.578, 0],
            [0.07, 0.6 + e * 0.01, e * 0.06],
            [0.0, 0.53, e * 0.1],
            [0.03, 0.455, e * 0.085],
            [0.1, 0.49, e * 0.03]
          ],
          e ? jasny : shade(kolor, 1.08),
          e ? jasny : shade(kolor, 1.08)
        )
      // Płetwa na grzbiecie i dwie z boku, oparte o brzeg jak łokcie
      listek(
        s,
        [
          [0.315, 0.868, 0],
          [0.235, 0.9, 0],
          [0.15, 0.845, 0],
          [0.14, 0.755, 0],
          [0.2, 0.74, 0]
        ],
        jasny,
        jasny
      )
      both(side => {
        const q: Vec[] = [
          [0.33, 0.775, side * 0.07],
          [0.35, 0.768, side * 0.13],
          [0.3, 0.768, side * 0.2],
          [0.245, 0.77, side * 0.17],
          [0.27, 0.775, side * 0.07]
        ]
        listek(s, side > 0 ? q : q.reverse(), jasny)
      })
    })
    both(side => oko(s, frame([0.4, 0.828, side * 0.062], [0.5, 0.12, side]), 0.031, [side * 0.35, -0.1]))
    s.drobne(() => both(side => drum(s, frame([0.418, 0.784, side * 0.058], [0.5, -0.1, side]), 0.014, 0.006, 6, '#ff8f7a')))
    korona(s, [0.335, 0.868, 0])
  })
}

function korona(s: Bryla, o: Vec): void {
  const f = frame(o, [0.12, 1, 0], [-1, 0.12, 0])
  const n = 6
  const at = (i: number, r: number, h: number): Vec => {
    const a = (i / n) * Math.PI * 2
    return place(f, Math.cos(a) * r, Math.sin(a) * r, h)
  }
  s.as({gloss: 0.35}, () => {
    for (let i = 0; i < n; i++) {
      const [a, b] = [at(i, 0.05, 0), at(i + 1, 0.05, 0)]
      const [d, e] = [at(i, 0.053, 0.034), at(i + 1, 0.053, 0.034)]
      const czub = at(i + 0.5, 0.062, 0.072)
      s.quad(a, b, e, d, '#ffc933').quad(b, a, d, e, GOLD).tri(d, e, czub, '#ffdd63').tri(e, d, czub, '#f2b93c')
      const [x, y, z] = at(i + 0.5, 0.061, 0.063)
      s.drobne(() =>
        s.lathe(
          x,
          y,
          z,
          [
            [0, 0],
            [0.011, 0.01],
            [0, 0.021]
          ],
          i % 2 ? '#e0475a' : '#4fb3e8',
          5
        )
      )
    }
  })
}

/** Okienko podawcze: dzwonek i podania, a pierwsze trzy mają już złotą gwiazdkę */
function okienko(s: Bryla, l: number, y: number, c: Part['c']): void {
  const x = l - 0.085
  const drewno = shade(c.roof, 0.9)
  s.box(x, y, 0, 0.11, 0.075, 0.4, drewno, {top: shade(c.roof, 1.25)})
  s.drobne(() =>
    s.as({gloss: 1}, () => {
      s.cylinder(x, y + 0.075, 0.13, 0.045, 0.012, '#6a4a2a', {sides: 9})
      s.lathe(
        x,
        y + 0.087,
        0.13,
        [
          [0.04, 0],
          [0.034, 0.022],
          [0.018, 0.034],
          [0, 0.037]
        ],
        [GOLD, '#ffd05a', '#ffe28e'],
        9
      )
      s.cylinder(x, y + 0.122, 0.13, 0.008, 0.014, STEEL, {sides: 5})
    })
  )
  s.box(x, y + 0.075, -0.09, 0.085, 0.022, 0.13, '#efe6cf', {top: '#fffaf0'})
  s.drobne(() => {
    const f = frame([x, y + 0.097, -0.09], [0, 1, 0], [1, 0, 0])
    for (const k of [0, 1, 2]) {
      gwiazdka(s, {...f, o: place(f, -0.038 + k * 0.038, 0.018)}, 0.018, 5, GOLD)
      pane(s, f, -0.038 + k * 0.038, -0.012, 0.026, 0.005, '#8a93a0', 0.002)
      pane(s, f, -0.038 + k * 0.038, -0.024, 0.026, 0.005, '#8a93a0', 0.002)
    }
    for (const e of [1, -1]) s.box(x, y + (e > 0 ? 0.05 : 0.014), 0, 0.116, 0.009, 0.404, shade(drewno, 0.75), {bottom: true})
  })
}

/** Siatka na patyku i puszka z pokarmem: nikt się nie przyznaje, do czego jest siatka */
function siatka(s: Bryla, x: number, y: number, c: Part['c']): void {
  beam(s, [x + 0.01, y, -0.1], [x - 0.01, y + 0.39, -0.1], 0.018, c.accent, 5)
  const [cx, cy] = [x - 0.012, y + 0.47]
  const obrecz = Array.from({length: 11}, (_, i): Vec => {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2
    return [cx, cy + Math.sin(a) * 0.085, -0.1 + Math.cos(a) * 0.085]
  })
  s.tube(obrecz, 0.008, STEEL, {sides: 4})
  s.as({sway: 0.03}, () => {
    for (let i = 0; i < 10; i++)
      listek(s, [obrecz[i]!, obrecz[i + 1]!, [cx - 0.055, cy - 0.03, -0.1]], i % 2 ? '#d7eee2' : '#b9dccb', i % 2 ? '#c3dfd1' : '#a9cdbb')
  })
  s.as({gloss: 0.6}, () => s.cylinder(x + 0.01, y, 0.11, 0.055, 0.12, c.accent, {sides: 10, top: '#8a5a34'}))
  s.cylinder(x + 0.01, y + 0.03, 0.11, 0.057, 0.055, '#fff6df', {sides: 10})
  s.drobne(() => {
    for (let i = 0; i < 6; i++) {
      const a = i * 2.4
      const r = 0.012 + i * 0.006
      s.box(x + 0.01 + Math.cos(a) * r, y + 0.118, 0.11 + Math.sin(a) * r, 0.018, 0.008, 0.014, ['#e0475a', '#f0b43a', '#6fae45'][i % 3]!)
    }
    const f = frame([x + 0.01, y + 0.057, 0.167], [0, 0, 1])
    plyta(
      s,
      f,
      RYBKA.map(([a, b]): Punkt => [a * 0.04, b * 0.04]),
      0.002,
      c.accent,
      {tyl: null}
    )
  })
}
const RYBKA: readonly Punkt[] = [
  [1, 0],
  [0.55, 0.42],
  [-0.1, 0.4],
  [-0.55, 0.08],
  [-1, 0.45],
  [-0.85, 0],
  [-1, -0.45],
  [-0.55, -0.08],
  [-0.1, -0.4],
  [0.55, -0.42]
]

const WODA = {dno: 0.322, y: 0.664} as const
/** Woda jest jak szkło: widać jej dalszą ściankę i wierzch, a przez bliższą ryby, które się w niej mieszczą */
function wKuli(s: Bryla): void {
  const {n} = KULA
  const {dno, y} = WODA
  const warstwy = 9
  const wys = (k: number): number => dno - 0.012 + ((y - dno + 0.012) * k) / warstwy
  const luz = 0.028
  for (let k = 0; k < warstwy; k++)
    s.ruch('sztuka', 0, 0, k ? (k + 0.35) / warstwy : 0.004, () =>
      s.as({gloss: 0.7}, () => {
        for (let i = 0; i < n; i++) {
          const at = (j: number, h: number): Vec => naKuli(j, h, promien(h) - luz)
          const kolor = shade('#3f9fce', 0.82 + (k / warstwy) * 0.42 + (hash(i, k, 8) % 3) * 0.02)
          s.quad(at(i + 1, wys(k)), at(i, wys(k)), at(i, wys(k + 1)), at(i + 1, wys(k + 1)), kolor)
        }
      })
    )
  // Ławica krąży dookoła zamku
  const ile = 15
  for (let i = 0; i < ile; i++) {
    const h = dno + 0.03 + ((y - dno - 0.07) * i) / (ile - 1)
    const a = i * 2.39996 + 0.7
    const q = (promien(h) - luz) * (i % 3 ? 0.74 : 0.5)
    const w = i % 5 ? 1 : -1
    s.ruch('sztuka', 0, 0, i ? Math.min(0.97, (h + 0.03 - dno) / (y - dno)) : 0.004, () =>
      ryba(
        s,
        [Math.cos(a) * KULA.rx * q, h, -Math.sin(a) * KULA.rz * q],
        [-Math.sin(a) * w, (chance(i, 3) - 0.5) * 0.5, -Math.cos(a) * w],
        [0, 1, 0],
        0.17 + chance(i, 9) * 0.04,
        i
      )
    )
  }
  const rozszerza = promien(dno) / promien(y)
  s.ruch('poziom', y - dno, rozszerza, rozszerza, () => {
    s.as({gloss: 0.5}, () => {
      const at = (i: number, q: number): Vec => naKuli(i, y, (promien(y) - luz + 0.004) * q)
      for (let i = 0; i < n; i++) {
        s.quad(at(i, 0.86), at(i, 1), at(i + 1, 1), at(i + 1, 0.86), '#d9f4fb')
        s.tri([0, y, 0], at(i, 0.86), at(i + 1, 0.86), i % 2 ? '#7fcfe9' : '#8bd6ed')
      }
    })
    // Kilka wystawia grzbiet albo pysk, bo na górze jest ciekawiej
    for (let i = 0; i < 8; i++) {
      const a = i * 2.39996 + 1.9
      const q = Math.sqrt((i + 0.5) / 8) * 0.6
      const t = a + 1.3 + chance(i, 12) * 1.4
      ryba(
        s,
        [Math.cos(a) * KULA.rx * q - 0.02, y + 0.012, -Math.sin(a) * KULA.rz * q],
        [Math.cos(t), i % 3 ? 0.12 : 0.75, -Math.sin(t)],
        [0, 1, 0],
        0.19 + chance(i, 14) * 0.03,
        i
      )
    }
  })
}

// --- Pelikan Kurier ---

/** Worek pod dziobem: gdzie, połowa szerokości, głębokość i wysokość brzegu */
const WOREK = [
  [-0.14, 0.1, 0.12, 0.53],
  [-0.05, 0.185, 0.25, 0.51],
  [0.07, 0.232, 0.298, 0.497],
  [0.21, 0.242, 0.303, 0.492],
  [0.35, 0.22, 0.285, 0.492],
  [0.48, 0.17, 0.225, 0.5],
  [0.59, 0.11, 0.14, 0.515],
  [0.67, 0.055, 0.065, 0.532],
  [0.71, 0.018, 0.02, 0.545]
] as const
const BOKI = 9
const wWorku = (k: number, j: number, luz = 0): Vec => {
  const [x, w, d, h] = WOREK[k]!
  const a = (j / BOKI) * Math.PI
  return [x, h - Math.max(0.004, d - luz) * Math.sin(a) ** 0.7, Math.cos(a) * Math.max(0.004, w - luz)]
}

/** Pelikan siedzi z tyłu, a cały przód wagonu to jego dziób; na kiwnięcie przesyłka uznana za przyjętą */
function pelikan(p: Part): Bryla {
  const {c} = p
  const {s, y} = podwozie(p, shade(c.roof, 0.72), shade(c.roof, 1.12))
  const skora = shade(c.accent, 1.2)
  s.as({gloss: 0.45}, () => {
    for (let k = 0; k < WOREK.length - 1; k++)
      for (let j = 0; j < BOKI; j++) {
        const kolor = shade(skora, (k % 2 ? 1.02 : 0.95) * (j === 4 ? 0.9 : j > 1 && j < 7 ? 0.97 : 1.03))
        s.quad(wWorku(k, j + 1), wWorku(k + 1, j + 1), wWorku(k + 1, j), wWorku(k, j), kolor)
        const g = 0.014
        s.quad(wWorku(k, j, g), wWorku(k + 1, j, g), wWorku(k + 1, j + 1, g), wWorku(k, j + 1, g), shade('#d9705a', j % 2 ? 0.95 : 0.88))
      }
    // Dolna szczęka: dwa pręty, na których wisi worek
    both(side =>
      waz(
        s,
        WOREK.map(([x, w, , h], k) => [[x, h + 0.004, side * (w - 0.004)], 0.02 - k * 0.0007, 0.022 - k * 0.0008] as const),
        [c.accent, shade(c.accent, 1.1)],
        5
      )
    )
    s.drobne(() =>
      both(side => {
        // Żyłki na worku
        for (const k of [2, 3, 4])
          for (const d of [0.25, 0.65]) {
            const at = (j: number): Vec => {
              const [a, b] = [wWorku(k, side > 0 ? j : BOKI - j, -0.003), wWorku(k + 1, side > 0 ? j : BOKI - j, -0.003)]
              return [a[0] + (b[0] - a[0]) * d, a[1] + (b[1] - a[1]) * d, a[2] + (b[2] - a[2]) * d]
            }
            wire(s, [at(0.6), at(1.6), at(2.6), at(3.4)], 0.006, shade(c.accent, 0.82))
          }
      })
    )
  })
  tulowPelikana(s, y, c)
  glowaPelikana(s, c)
  return s
}

function tulowPelikana(s: Bryla, y: number, c: Part['c']): void {
  const bialy = c.body
  s.as({gloss: 0.12}, () => {
    cialo(
      s,
      [
        [-0.69, 0.03, 0.05, 0.44],
        [-0.62, 0.11, 0.13, 0.405],
        [-0.52, 0.175, 0.2, 0.372],
        [-0.4, 0.195, 0.228, 0.378],
        [-0.29, 0.185, 0.215, 0.375],
        [-0.2, 0.15, 0.17, 0.375],
        [-0.14, 0.085, 0.1, 0.38],
        [-0.12, 0, 0, 0.385]
      ],
      (k, i) => shade(bialy, [0.9, 0.94, 0.98, 1, 1.02, 1, 0.97][k]! * (i >= 6 ? 0.88 : 1) * (i % 2 ? 1 : 0.975)),
      {n: 12}
    )
    fan(
      s,
      Array.from({length: 8}, (_, i): Vec => {
        const a = (-i / 8) * Math.PI * 2
        return [-0.69, 0.44 + Math.sin(a) * 0.03, Math.cos(a) * 0.05]
      }).reverse(),
      shade(bialy, 0.85)
    )
    // Szyja wygięta w tył
    waz(
      s,
      [
        [[-0.27, 0.43, 0], 0.13, 0.13],
        [[-0.305, 0.52, 0], 0.088, 0.088],
        [[-0.3, 0.6, 0], 0.07, 0.07],
        [[-0.25, 0.675, 0], 0.07, 0.07],
        [[-0.2, 0.7, 0], 0.07, 0.07]
      ],
      [shade(bialy, 0.97), bialy, shade(bialy, 1.03), bialy],
      9
    )
    // Kuper
    for (let i = 0; i < 5; i++) {
      const e = (i - 2) / 2
      const pioro: Vec[] = [
        [-0.63, 0.46, e * 0.05 - 0.02],
        [-0.63, 0.46, e * 0.05 + 0.02],
        [-0.735, 0.525 - Math.abs(e) * 0.035, e * 0.12 + 0.02],
        [-0.745, 0.51 - Math.abs(e) * 0.035, e * 0.12 - 0.02]
      ]
      const rysuj = (): void => listek(s, pioro, shade(bialy, i % 2 ? 0.94 : 1), shade(bialy, 0.8))
      if (i % 2) s.drobne(rysuj)
      else rysuj()
    }
    // Złożone skrzydła: lotki ciemne, wyżej białe
    both(side => {
      for (const [row, ile, kolor] of [
        [0, 5, '#3b4250'],
        [1, 5, shade(bialy, 0.9)],
        [2, 4, bialy]
      ] as const)
        for (let i = 0; i < ile; i++) {
          const u = i / (ile - 1)
          const x = -0.24 - u * 0.2 + row * 0.035
          const h = 0.475 - u * 0.005 + row * 0.022
          const z = 0.196 + row * 0.006 - Math.abs(u - 0.5) * 0.012
          const dl = 0.27 - row * 0.075
          const k = shade(kolor, 1 - (i % 2) * 0.07)
          const pioro: Vec[] = [
            [x, h, side * (z - row * 0.012)],
            [x - dl * 0.45, h - 0.1 + row * 0.012, side * (z + 0.05)],
            [x - dl, h - 0.085 + u * 0.05, side * (z - 0.01 - u * 0.05)],
            [x - dl * 0.55, h + 0.005, side * (z - 0.035)]
          ]
          const rysuj = (): void => listek(s, side > 0 ? pioro.reverse() : pioro, k, k)
          if (row < 2) rysuj()
          else s.drobne(rysuj)
        }
    })
  })
  // Łapy z błoną
  s.as({gloss: 0.3}, () =>
    both(side => {
      const f = frame([-0.15, y, side * 0.225], [0, 1, 0], [0, 0, -1])
      plyta(
        s,
        f,
        [
          [-0.03, -0.018],
          [0.1, -0.05],
          [0.082, -0.018],
          [0.12, 0],
          [0.082, 0.018],
          [0.1, 0.05],
          [-0.03, 0.018]
        ],
        0.014,
        c.accent,
        {tyl: null}
      )
      beam(s, [-0.16, y + 0.01, side * 0.222], [-0.19, y + 0.09, side * 0.17], 0.03, shade(c.accent, 0.9), 4)
    })
  )
  torba(s, c)
}

/** Torba kurierska przez ramię: z prawej klapa i listy, z lewej paczka na sznurku */
function torba(s: Bryla, c: Part['c']): void {
  const granat = c.roof
  const pas = shade(granat, 0.8)
  const [x, y, z] = [-0.43, 0.215, 0.246]
  s.as({gloss: 0.25}, () => {
    s.bevel(x, y, z, 0.19, 0.135, 0.06, granat, {r: 0.012, top: shade(granat, 0.6)})
    const f = frame([x, y + 0.13, z + 0.03], [0, 0, 1])
    plyta(
      s,
      f,
      [
        [-0.096, 0.012],
        [-0.096, -0.062],
        [-0.07, -0.082],
        [0.07, -0.082],
        [0.096, -0.062],
        [0.096, 0.012]
      ],
      0.005,
      shade(granat, 1.25),
      {tyl: null}
    )
    // Pasek idzie przez grzbiet na drugą stronę
    const luk = (t: number): Vec => {
      const a = t * Math.PI
      const q = 1.05
      return [x + 0.13 * Math.sin(a), 0.378 + Math.sin(a) * 0.197 * q, Math.cos(a) * 0.232 * q]
    }
    for (let i = 0; i < 8; i++) {
      const [a, b] = [luk(i / 8), luk((i + 1) / 8)]
      const q = (v: Vec, e: number): Vec => [v[0] + e * 0.018, v[1], v[2]]
      s.quad(q(a, -1), q(a, 1), q(b, 1), q(b, -1), pas)
    }
    s.drobne(() => {
      wire(s, [luk(0), [x - 0.005, 0.33, 0.255]], 0.022, pas, 4)
      wire(s, [luk(1), [x - 0.005, 0.34, -0.255]], 0.022, pas, 4)
      s.as({gloss: 1}, () => pane(s, f, 0, -0.066, 0.035, 0.022, GOLD, 0.0065))
    })
  })
  // Listy nie zmieściły się pod klapą
  for (const [dx, t, h] of [
    [-0.045, 0.12, 0.06],
    [0.03, -0.15, 0.045]
  ] as const) {
    const f = frame([x + dx, y + 0.12 + h / 2, z - 0.004], [t * 0.4, 0, 1], [t, 1, 0])
    s.drobne(() => {
      for (const g of [f, odwrotnie(f)]) pane(s, g, 0, 0, 0.09, 0.07, '#fffaf0', 0.006)
      pane(s, f, 0.03, 0.02, 0.018, 0.018, '#d8432f', 0.0075)
      pane(s, f, -0.01, 0.012, 0.034, 0.005, '#8a93a0', 0.0075)
    })
  }
  s.drobne(() => {
    s.box(x, 0.225, -0.258, 0.17, 0.115, 0.056, '#c99a5f', {top: '#dcb27a'})
    s.box(x + 0.02, 0.223, -0.258, 0.012, 0.12, 0.061, '#fff2d0')
    s.box(x, 0.275, -0.258, 0.174, 0.012, 0.061, '#fff2d0', {bottom: true})
    for (const e of [1, -1]) s.ico(x + 0.02 + e * 0.02, 0.352, -0.258, 0.016, '#fff2d0', {squash: 0.7})
  })
}

function glowaPelikana(s: Bryla, c: Part['c']): void {
  const bialy = c.body
  const [hx, hy] = [-0.185, 0.68]
  s.ruch('wahacz', -0.27, 0.62, 0.05, () => {
    s.as({gloss: 0.15}, () => {
      cialo(
        s,
        [
          [hx - 0.125, 0, 0, hy + 0.01],
          [hx - 0.095, 0.055, 0.055, hy + 0.01],
          [hx - 0.03, 0.092, 0.092, hy + 0.008],
          [hx + 0.045, 0.09, 0.086, hy],
          [hx + 0.1, 0.06, 0.062, hy - 0.008],
          [hx + 0.125, 0, 0, hy - 0.01]
        ],
        (k, i) => (k === 3 ? shade(c.accent, 1.35) : shade(bialy, i % 2 ? 1.02 : 0.98)),
        {n: 8}
      )
      // Czubek z piór z tyłu głowy
      s.drobne(() => {
        for (const e of [-1, 0, 1])
          listek(
            s,
            [
              [hx - 0.085, hy + 0.045, e * 0.02],
              [hx - 0.17, hy + 0.06 - Math.abs(e) * 0.02, e * 0.055 + 0.012],
              [hx - 0.185, hy + 0.03 - Math.abs(e) * 0.02, e * 0.065],
              [hx - 0.095, hy + 0.01, e * 0.025]
            ],
            shade(bialy, e ? 0.94 : 1),
            shade(bialy, 0.86)
          )
      })
    })
    // Górna połowa dzioba jest wąska, więc nie zasłania przesyłki
    s.as({gloss: 0.5}, () => {
      waz(
        s,
        [
          [[hx + 0.075, hy - 0.012, 0], 0.062, 0.042],
          [[hx + 0.24, hy + 0.052, 0], 0.058, 0.03],
          [[hx + 0.48, hy + 0.14, 0], 0.048, 0.022],
          [[hx + 0.68, hy + 0.208, 0], 0.056, 0.022],
          [[hx + 0.77, hy + 0.235, 0], 0.036, 0.022],
          [[hx + 0.805, hy + 0.222, 0], 0.016, 0.018]
        ],
        [c.accent, shade(c.accent, 1.08), shade(c.accent, 1.16), shade(c.accent, 1.05), '#d8432f'],
        8,
        Math.PI / 8
      )
      s.drobne(() =>
        wire(
          s,
          [
            [hx + 0.12, hy + 0.035, 0],
            [hx + 0.25, hy + 0.086, 0],
            [hx + 0.48, hy + 0.163, 0],
            [hx + 0.7, hy + 0.234, 0]
          ],
          0.014,
          '#d8432f',
          4
        )
      )
    })
    both(side => oko(s, frame([hx + 0.045, hy + 0.028, side * 0.077], [0.3, 0.15, side]), 0.03, [side * 0.3, -0.3]))
    // Czapka kuriera z daszkiem i znaczkiem-kopertą
    const k = hy + 0.06
    s.as({gloss: 0.3}, () => {
      s.cylinder(hx - 0.02, k, 0, 0.086, 0.038, shade(c.roof, 0.75), {sides: 10, r2: 0.09})
      s.lathe(
        hx - 0.02,
        k + 0.036,
        0,
        [
          [0.09, 0],
          [0.118, 0.03],
          [0.108, 0.058],
          [0, 0.07]
        ],
        [shade(c.roof, 0.95), c.roof, shade(c.roof, 1.2)],
        10
      )
      const daszek: Vec[] = [
        [hx + 0.05, k + 0.012, -0.072],
        [hx + 0.115, k - 0.004, -0.05],
        [hx + 0.13, k - 0.008, 0],
        [hx + 0.115, k - 0.004, 0.05],
        [hx + 0.05, k + 0.012, 0.072]
      ]
      listek(s, daszek.reverse(), shade(c.roof, 0.55), shade(c.roof, 0.4))
    })
    s.drobne(() => {
      const f = frame([hx + 0.082, k + 0.052, 0], [1, 0.1, 0])
      pane(s, f, 0, 0, 0.05, 0.034, '#fffaf0', 0.012)
      for (const e of [1, -1]) beam(s, place(f, e * 0.024, 0.016, 0.013), place(f, 0, -0.002, 0.014), 0.004, '#d8432f')
    })
  })
}

/** Sterta w worku: im wyżej, tym szerzej, a na wierzchu ryby leżą, jak spadły */
function wDziobie(s: Bryla): void {
  const [dno, y, czub] = [0.245, 0.47, 0.085]
  const szer = (x: number): number => {
    const k = Math.max(
      1,
      WOREK.findIndex(([a]) => a >= x)
    )
    const [a, b] = [WOREK[k - 1]!, WOREK[k]!]
    return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]) - 0.018
  }
  const [x0, x1] = [-0.1, 0.62]
  const wys = (x: number, v: number): number => {
    const t = Math.min(1, Math.max(0, (x - x0) / (x1 - x0)))
    return y + czub * (1 - v * v) * Math.sin(Math.PI * t) ** 0.8
  }
  s.ruch('poziom', y - dno, 0.8, 0.62, () => {
    const nx = 8
    const at = (i: number, v: number): Vec => {
      const x = x0 + ((x1 - x0) * i) / nx
      return [x, wys(x, v) - 0.012, v * szer(x)]
    }
    for (let i = 0; i < nx; i++)
      for (const v of [-1, -0.5, 0, 0.5])
        s.quad(at(i, v + 0.5), at(i + 1, v + 0.5), at(i + 1, v), at(i, v), shade(BARWY.ryby[(hash(i, v * 2 + 4) >>> 2) % 3]!, 0.6))
    // Przy burtach leżą bokiem, pyskami na zewnątrz, więc z każdej strony ktoś patrzy; na wierzchu kilka w poprzek tamtych
    const polozona = (x: number, z: number, h: number, kat: number, spad: number, i: number): void => {
      const [a, b] = [Math.cos(kat), Math.sin(kat)]
      const w = i % 3 ? 1 : -1
      ryba(s, [x, h, z], [a, spad, b], [-b * w, 0.18, a * w], 0.235 + chance(i, 35) * 0.035, i)
    }
    both(side => {
      for (const [i, x] of [-0.03, 0.075, 0.175, 0.275, 0.375, 0.47].entries()) {
        const kat = [1.9, 1.45, 1.75, 1.3, 1.1, 0.75][i]! + (chance(i, side + 40) - 0.5) * 0.3
        polozona(x, side * (szer(x) - 0.108), y + 0.042 + (i % 2) * 0.014, side * kat, -0.06, i + (side > 0 ? 0 : 7))
      }
    })
    for (const [i, [x, z, kat, h]] of (
      [
        [0.01, 0.02, 2.7, 0.02],
        [0.13, -0.075, 0.5, 0.01],
        [0.16, 0.08, 3.6, 0.01],
        [0.33, -0.065, 2.9, 0.01],
        [0.36, 0.06, 0.2, 0.01],
        [0.53, 0.01, 0.15, 0],
        [0.07, -0.01, 1.2, 0.045],
        [0.24, -0.03, -0.35, 0.05],
        [0.42, 0.01, 3.3, 0.045]
      ] as const
    ).entries())
      polozona(x, z, wys(x, 0) + h, kat, 0.08, i + 2)
    // Ta chce wiedzieć, dokąd jedzie
    ryba(s, [0.3, wys(0.3, 0) + 0.075, 0.05], [0.35, 0.9, 0.25], [-0.9, 0.35, 0], 0.25, 1)
  })
}
export const RYBY: Projekty = {
  'towarowy-kula': {model: kula, towar: wKuli},
  'towarowy-pelikan': {model: pelikan, towar: wDziobie}
}
