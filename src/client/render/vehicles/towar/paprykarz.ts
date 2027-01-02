import {chance, hash} from '../../../../shared/random.ts'
import {shade, type Vec} from '../../kit.ts'
import type {Bryla} from '../bryla.ts'
import {BARWY} from '../ladunki.ts'
import type {Part} from '../livery.ts'
import {beam, both, circle, drum, fan, flat, type Frame, frame, pane, place, turned, wire} from '../parts.ts'
import {listek, odwrotnie, plyta, podwozie, type Punkt, waz} from './czesci.ts'
import type {Projekty} from './projekt.ts'

interface Masa {
  x: number
  rx: number
  rz: number
  /** Najniższe i najwyższe położenie brzegu */
  dno: number
  y: number
  /** O tyle środek kopca jest wyżej niż brzeg i gdzie ten środek leży */
  czub: number
  szczyt: number
  /** Jak kanciasty jest obwód: 1 to owal, mniej to prostokąt o okrągłych rogach */
  kant: number
  ryz: number
  /** Nic jej nie trzyma z boków, więc widać brzeg warstwy */
  brzeg?: true
}
const potega = (v: number, k: number): number => Math.sign(v) * Math.abs(v) ** k
/** Punkt obwodu o okrągłych rogach; `a` to kąt od przodu w stronę lewej burty */
const naObwodzie = (x: number, rx: number, rz: number, kant: number, a: number, y: number): Vec => [
  x + potega(Math.cos(a), kant) * rx,
  y,
  -potega(Math.sin(a), kant) * rz
]

/** Paprykarz: grudkowata pomarańczowa masa, w niej ryż, papryka i kawałki ryby */
function masa(s: Bryla, o: Masa): void {
  const n = 20
  const wys = (x: number, z: number): number => {
    const [u, v] = [(x - o.szczyt) / (o.rx * 0.8), z / o.rz]
    return o.y + o.czub * Math.max(0, 1 - u * u) * Math.max(0, 1 - v * v)
  }
  const at = (i: number, k: number): Vec => {
    const q = [1, 0.88, 0.58, 0.28, 0][k]!
    const [x, , z] = naObwodzie(o.x, o.rx * q, o.rz * q, o.kant, ((i + (k % 2) * 0.5) / n) * Math.PI * 2, 0)
    return [x, wys(x, z) + (k ? (chance(i % n, k, 17) - 0.4) * 0.02 : o.brzeg ? -0.03 : 0), z]
  }
  const barwy = [...BARWY.paprykarz, '#e57434', '#f08c4a']
  const barwa = (i: number, k: number): string => barwy[hash(i, k, 23) % barwy.length]!
  s.ruch('poziom', o.y - o.dno, 1, 1, () => {
    s.as({gloss: 0.3}, () => {
      // Dół brzegu chowa się w kromce, gdy warstwy ubywa
      for (let i = 0; o.brzeg && i < n; i++) {
        const [a, b] = [at(i, 0), at(i + 1, 0)]
        s.quad([a[0], o.dno, a[2]], [b[0], o.dno, b[2]], b, a, shade(barwa(i, 9), 0.9))
      }
      for (let k = 0; k < 4; k++)
        for (let i = 0; i < n; i++) {
          s.tri(at(i, k), at(i + 1, k), at(i, k + 1), barwa(i, k))
          if (k < 3) s.tri(at(i + 1, k), at(i + 1, k + 1), at(i, k + 1), barwa(i, k + 5))
        }
    })
    for (let i = 0; i < o.ryz; i++) {
      const a = i * 2.39996
      const q = Math.sqrt((i + 0.5) / o.ryz) * 0.93
      const [x, , z] = naObwodzie(o.x, o.rx * q, o.rz * q, 1, a, 0)
      const h = wys(x, z) + 0.004
      const t = chance(i, 51) * Math.PI
      if (i % 9 === 4) s.box(x, h, z, 0.034, 0.018, 0.026, '#c9281f', {top: '#e8412f', taper: 0.8})
      else if (i % 9 === 8) s.box(x, h, z, 0.03, 0.016, 0.03, '#6f9a3a', {top: '#8fbf4d', taper: 0.8})
      else ziarno(s, [x, h, z], [Math.cos(t), Math.sin(t)], 0.021 + chance(i, 52) * 0.008)
    }
  })
}

/** Ziarno ryżu: podłużny daszek */
function ziarno(s: Bryla, [x, y, z]: Vec, [c, d]: Punkt, r: number): void {
  const at = (u: number, v: number, h: number): Vec => [x + (c * u - d * v) * r, y + h * r, z + (d * u + c * v) * r]
  const [a, b] = [at(-0.6, 0, 0.75), at(0.6, 0, 0.75)]
  s.quad(at(-0.75, 0.48, 0), at(0.75, 0.48, 0), b, a, '#fff8e6').quad(at(0.75, -0.48, 0), at(-0.75, -0.48, 0), a, b, '#f3e6c8')
  s.tri(at(0.75, 0.48, 0), at(1.15, 0, 0), b, '#fff8e6').tri(at(1.15, 0, 0), at(0.75, -0.48, 0), b, '#f3e6c8')
  s.tri(at(-0.75, -0.48, 0), at(-1.15, 0, 0), a, '#fff8e6').tri(at(-1.15, 0, 0), at(-0.75, 0.48, 0), a, '#f3e6c8')
}

// --- Puszka bez Otwieracza ---

const PUSZKA = {x: -0.085, rx: 0.475, rz: 0.262, kant: 0.68, n: 30, dno: 0.19, h: 0.33} as const
/** Dotąd od tyłu wieczko jest jeszcze na miejscu */
const ROLKA = -0.19
const naPuszce = (i: number, out: number, h: number): Vec =>
  naObwodzie(PUSZKA.x, PUSZKA.rx + out, PUSZKA.rz + out, PUSZKA.kant, (i / PUSZKA.n) * Math.PI * 2, PUSZKA.dno + h)
/** Układ na burcie puszki, `x` pól od jej środka */
function naEtykiecie(side: number, x: number, h: number): Frame {
  const k = 2 / PUSZKA.kant
  const z = (u: number): number => PUSZKA.rz * Math.max(0, 1 - Math.abs(u / PUSZKA.rx) ** k) ** (1 / k)
  const e = 0.01
  return frame([PUSZKA.x + x, PUSZKA.dno + h, side * z(x)], [(z(x - e) - z(x + e)) / (2 * e), 0, side])
}

/** Konserwa rybna na kołach: wieczko zwinięte do połowy, a łyżka już wie, że to nie był dobry pomysł */
function puszka(p: Part): Bryla {
  const {c} = p
  const {s, l, y} = podwozie(p, '#4a5560', '#8b97a3')
  const {n, h} = PUSZKA
  const metal = c.roof
  const pas = (o0: number, h0: number, o1: number, h1: number, kolor: (i: number) => string): void => {
    for (let i = 0; i < n; i++) s.quad(naPuszce(i, o0, h0), naPuszce(i + 1, o0, h0), naPuszce(i + 1, o1, h1), naPuszce(i, o1, h1), kolor(i))
  }
  const blask = (k: number) => (i: number) => shade(metal, k * [1, 1.06, 0.94, 1.1][i % 4]!)
  s.as({gloss: 0.8}, () => {
    pas(-0.012, 0, 0.011, 0.012, blask(0.8))
    pas(0.011, 0.012, 0, 0.028, blask(1.05))
    pas(0, h - 0.03, 0.012, h - 0.016, blask(0.85))
    pas(0.012, h - 0.016, 0.006, h, blask(1.15))
    pas(0.006, h, -0.018, h - 0.006, blask(1.28))
    pas(-0.018, h - 0.006, -0.02, 0.02, i => shade('#b9985a', i % 2 ? 0.8 : 0.74))
    fan(
      s,
      Array.from({length: n}, (_, i) => naPuszce(i, -0.02, 0.02)),
      '#8d7443'
    )
  })
  s.as({gloss: 0.25}, () => {
    pas(0.002, 0.028, 0.002, 0.07, () => c.body)
    pas(0.002, 0.07, 0.002, h - 0.062, i => shade(c.accent, i % 2 ? 1 : 0.985))
    pas(0.002, h - 0.062, 0.002, h - 0.03, () => c.body)
  })
  s.drobne(() => both(side => etykieta(s, side, c)))
  wieczko(s, metal)
  lyzka(s, l - 0.105, y)
  // Ślady po łyżce i plaster na największym z nich
  s.drobne(() => {
    const f = naEtykiecie(1, 0.405, h - 0.045)
    for (const [a, b, t] of [
      [-0.025, 0.02, 0.5],
      [0.005, 0.03, -0.3],
      [0.022, 0.012, 0.2]
    ] as const)
      beam(s, place(f, a - 0.014, b - t * 0.02, 0.008), place(f, a + 0.014, b + t * 0.02, 0.008), 0.005, '#5d6670')
    const g = frame([PUSZKA.x + PUSZKA.rx + 0.003, PUSZKA.dno + 0.16, 0], [1, 0, 0])
    for (const [a, b] of [
      [0.8, 0.6],
      [0.8, -0.6]
    ] as const) {
      const r = (u: number, v: number): Punkt => [u * a - v * b, u * b + v * a]
      plyta(s, g, [r(-0.06, -0.017), r(0.06, -0.017), r(0.06, 0.017), r(-0.06, 0.017)], 0.005, '#f0b98a', {tyl: null})
    }
    pane(s, g, 0, 0, 0.03, 0.03, '#ffe3c6', 0.007)
  })
  return s
}

/** Rybka, papryka i miska ryżu; kto nie umie czytać, też wie, co je */
function etykieta(s: Bryla, side: number, c: Part['c']): void {
  const h = 0.167
  const na = (x: number): Frame => naEtykiecie(side, x * side, h)
  const duze = 1.22
  const ksztalt = (f: Frame, punkty: readonly Punkt[], kolor: string, lift: number): void =>
    flat(
      s,
      f,
      punkty.map(([a, b]): Punkt => [a * duze, b * duze]),
      kolor,
      lift
    )
  const elipsa = (a: number, b: number, x = 0, y = 0, t = 0): Punkt[] =>
    circle(1, 11).map(([u, v]): Punkt => [x + u * a * Math.cos(t) - v * b * Math.sin(t), y + u * a * Math.sin(t) + v * b * Math.cos(t)])
  // Ryba w środku, na pomarańczowym słońcu
  const r = na(0)
  ksztalt(r, elipsa(0.135, 0.08), shade(c.body, 1.35), 0.003)
  for (const e of [1, -1]) {
    const pletwa: Punkt[] = [
      [-0.06, 0],
      [-0.125, e * 0.045],
      [-0.108, 0]
    ]
    ksztalt(r, e > 0 ? pletwa : pletwa.reverse(), '#4f7c9e', 0.0045)
  }
  ksztalt(r, elipsa(0.088, 0.045, 0.012), '#6f9dbd', 0.006)
  ksztalt(r, elipsa(0.07, 0.022, 0.014, -0.016), '#d9e8f0', 0.0075)
  ksztalt(r, elipsa(0.014, 0.014, 0.062, 0.012), '#ffffff', 0.009)
  ksztalt(r, elipsa(0.007, 0.007, 0.065, 0.012), '#16202b', 0.0105)
  // Papryka
  const k = na(-0.25)
  for (const e of [-1, 1]) ksztalt(k, elipsa(0.03, 0.052, e * 0.022, -0.008, e * 0.12), '#c9281f', 0.004)
  ksztalt(k, elipsa(0.026, 0.056, 0, -0.01), '#e8412f', 0.006)
  ksztalt(k, elipsa(0.007, 0.022, -0.014, 0.0, 0.1), '#ffb3a3', 0.008)
  ksztalt(
    k,
    [
      [-0.026, 0.038],
      [0.026, 0.038],
      [0.012, 0.072],
      [-0.002, 0.072]
    ],
    '#4f8f3a',
    0.008
  )
  // Miska z górką ryżu
  const m = na(0.25)
  ksztalt(m, elipsa(0.046, 0.036, 0, 0.008), '#ffffff', 0.004)
  for (const [a, b, t] of [
    [-0.02, 0.02, 0.5],
    [0.006, 0.03, -0.4],
    [0.022, 0.014, 0.8]
  ] as const)
    ksztalt(m, elipsa(0.009, 0.004, a, b, t), '#d8c8a0', 0.006)
  ksztalt(
    m,
    [
      [-0.056, 0.004],
      [-0.034, -0.05],
      [0.034, -0.05],
      [0.056, 0.004]
    ],
    c.body,
    0.007
  )
}

/** Wieczko: tylna połowa jeszcze trzyma, przednia zwinięta w rulon na kluczyku */
function wieczko(s: Bryla, metal: string): void {
  const {n, h, dno} = PUSZKA
  const gora = dno + h - 0.004
  const brzeg = (out: number): Vec[] => {
    const punkty = Array.from({length: n}, (_, i) => naPuszce(i, out, h - 0.004)).filter(([x]) => x < ROLKA)
    const z = Math.abs(punkty[0]![2])
    return [[ROLKA, gora, -z], ...punkty.filter(q => q[0] < ROLKA - 0.01), [ROLKA, gora, z]]
  }
  s.as({gloss: 0.85}, () => {
    fan(s, brzeg(-0.014), metal)
    s.drobne(() => {
      // Przetłoczenia jak na każdej puszce
      for (const [q, k] of [
        [0.05, 0.78],
        [0.085, 1.25]
      ] as const) {
        const rant = brzeg(-q)
        for (let i = 1; i < rant.length - 2; i++) beam(s, rant[i]!, rant[i + 1]!, 0.01, shade(metal, k))
      }
    })
    // Zwinięta część świeci złotym spodem
    const r = 0.072
    const os: Vec = [ROLKA + 0.025, gora + r - 0.006, 0]
    const z = 0.238
    both(side => {
      const f = frame([os[0], os[1], 0], [0, 0, side], [0, 1, 0])
      turned(
        s,
        f,
        [
          [r, 0],
          [r, z],
          [r * 0.86, z + 0.003]
        ],
        14,
        ['#e3bf72', '#f6dc9c']
      )
      turned(
        s,
        f,
        [
          [r * 0.86, z + 0.003],
          [r * 0.62, z - 0.012],
          [r * 0.5, z + 0.002],
          [r * 0.26, z - 0.012],
          [0, z - 0.012]
        ],
        12,
        [shade(metal, 0.55), shade(metal, 1.15), shade(metal, 0.5), shade(metal, 0.4)]
      )
    })
    // Pasek, na którym rulon jeszcze się trzyma
    const [x0, x1, h0, h1] = [ROLKA - 0.03, ROLKA + 0.01, gora + 0.002, gora + 0.01]
    s.quad([x0, h0, z], [x1, h1, z], [x1, h1, -z], [x0, h0, -z], shade(metal, 1.1))
    // Kluczyk: pręt na wylot i ucho, za które już nikt nie kręci
    const [kx, ky] = os
    beam(s, [kx, ky, -z - 0.018], [kx, ky, z + 0.028], 0.02, '#8d97a5', 6)
    const ucho = Array.from({length: 13}, (_, i): Vec => {
      const a = (i / 12) * Math.PI * 2 - Math.PI / 2
      const q = [Math.cos(a) * 0.058, 0.115 + Math.sin(a) * 0.085]
      return [kx + q[0]! * 0.94 - q[1]! * 0.34, ky + q[0]! * 0.34 + q[1]! * 0.94, z + 0.026]
    })
    s.tube([[kx, ky, z + 0.026], ...ucho], 0.0125, '#aeb7c2', {sides: 5})
  })
}

/** Łyżka zgięta w pół po spotkaniu z puszką; leży w poprzek i nie chce o tym rozmawiać */
function lyzka(s: Bryla, x: number, y: number): void {
  const stal = '#e1e6ec'
  s.as({gloss: 0.9}, () => {
    // Trzonek płasko po pokładzie, a potem w górę
    waz(
      s,
      [
        [[x + 0.02, y + 0.012, 0.215], 0.006, 0.024],
        [[x + 0.02, y + 0.012, 0.18], 0.007, 0.03],
        [[x + 0.01, y + 0.012, 0.06], 0.007, 0.019],
        [[x, y + 0.014, -0.02], 0.007, 0.016],
        [[x, y + 0.035, -0.07], 0.007, 0.016],
        [[x + 0.005, y + 0.085, -0.085], 0.007, 0.016],
        [[x + 0.01, y + 0.135, -0.075], 0.007, 0.018]
      ],
      [stal, shade(stal, 0.94)],
      6
    )
    // Czerpak: wklęsły do przodu
    const f = frame([x + 0.015, y + 0.215, -0.062], [1, 0.25, 0.1])
    const rzad = (q: number, w: number): Vec[] =>
      circle(1, 12).map(([a, b]) => place(f, a * 0.062 * q, b * 0.088 * q * (b < 0 ? 1 : 0.92), w))
    const rzedy = [rzad(1, 0), rzad(0.9, 0.003), rzad(0.5, -0.022)]
    for (const [k, kolor] of [shade(stal, 1.1), shade(stal, 0.78)].entries())
      for (let i = 0; i < 12; i++) {
        const j = (i + 1) % 12
        s.quad(rzedy[k]![i]!, rzedy[k]![j]!, rzedy[k + 1]![j]!, rzedy[k + 1]![i]!, kolor)
      }
    fan(s, rzedy[2]!, shade(stal, 0.68))
    const tyl = [rzad(1, 0), rzad(0.55, -0.032)]
    for (let i = 0; i < 12; i++) {
      const j = (i + 1) % 12
      s.quad(tyl[0]![j]!, tyl[0]![i]!, tyl[1]![i]!, tyl[1]![j]!, shade(stal, i % 2 ? 0.9 : 0.96))
    }
    fan(s, tyl[1]!.toReversed(), stal)
  })
}

// --- Kanapka na Drogę ---

/** Kromka widziana z góry: wzdłuż od piętki do wierzchu, w poprzek połowa szerokości */
const BOCHEN: readonly Punkt[] = [
  [0, 0.16],
  [0.03, 0.2],
  [0.09, 0.212],
  [0.56, 0.212],
  [0.63, 0.228],
  [0.72, 0.25],
  [0.82, 0.25],
  [0.9, 0.22],
  [0.955, 0.16],
  [0.98, 0.07]
]
/** Obrys przeciwnie do zegara; zębaty róg zostaje po ugryzieniu */
const kromkaCala: readonly Punkt[] = [...BOCHEN.map(([a, b]): Punkt => [a, -b]), ...BOCHEN.toReversed()]
const UGRYZIONE: readonly Punkt[] = [
  [0.735, -0.252],
  [0.725, -0.205],
  [0.75, -0.165],
  [0.795, -0.155],
  [0.8, -0.115],
  [0.835, -0.08],
  [0.88, -0.078],
  [0.9, -0.035],
  [0.945, -0.008],
  [0.985, -0.005]
]
const kromkaUgryziona: readonly Punkt[] = [...BOCHEN.slice(0, 5).map(([a, b]): Punkt => [a, -b]), ...UGRYZIONE, ...BOCHEN.toReversed()]
const MASLO: readonly Punkt[] = [
  [0.12, -0.13],
  [0.24, -0.165],
  [0.37, -0.14],
  [0.5, -0.18],
  [0.63, -0.12],
  [0.65, 0.02],
  [0.6, 0.16],
  [0.44, 0.15],
  [0.3, 0.17],
  [0.16, 0.14]
]
const GRUBA = 0.085
const KROMKA_X = -0.37

/** Kromka na powierzchni `f`: skórka dookoła, miękisz z wierzchu i, jeśli go widać, od spodu; ugryzione boki są białe */
function kromka(s: Bryla, f: Frame, obrys: readonly Punkt[], c: Part['c'], o: {spod?: true; miekkie?: (i: number) => boolean} = {}): void {
  const n = obrys.length
  const srodek = obrys.reduce((a, [x]) => Math.max(a, x), 0) * 0.46
  const at = (i: number, q: number, h: number): Vec => {
    const [a, b] = obrys[i % n]!
    return place(f, srodek + (a - srodek) * q, b * (q - 0.02), h)
  }
  const miekisz = c.roof
  s.as({gloss: 0.1}, () => {
    for (let i = 0; i < n; i++) {
      const miekka = o.miekkie?.(i)
      const bok = miekka ? shade(miekisz, i % 2 ? 1.04 : 0.95) : shade(c.body, i % 2 ? 1 : 0.94)
      const rog = miekka ? shade(miekisz, 1.08) : shade(c.body, 1.18)
      s.tri(place(f, srodek, 0, GRUBA), at(i, 0.965, GRUBA), at(i + 1, 0.965, GRUBA), miekisz)
      s.quad(at(i, 1.02, GRUBA * 0.25), at(i + 1, 1.02, GRUBA * 0.25), at(i + 1, 1.02, GRUBA * 0.75), at(i, 1.02, GRUBA * 0.75), bok)
      s.quad(at(i, 1.02, GRUBA * 0.75), at(i + 1, 1.02, GRUBA * 0.75), at(i + 1, 0.965, GRUBA), at(i, 0.965, GRUBA), rog)
      s.quad(at(i, 0.965, 0), at(i + 1, 0.965, 0), at(i + 1, 1.02, GRUBA * 0.25), at(i, 1.02, GRUBA * 0.25), shade(bok, 0.85))
      if (o.spod) s.tri(place(f, srodek, 0, 0), at(i + 1, 0.965, 0), at(i, 0.965, 0), shade(miekisz, 0.93))
    }
  })
}
/** Otwarta kanapka na papierze: warzywa pilnują brzegów, środek jest na paprykarz, a mysz była tu pierwsza */
function kanapka(p: Part): Bryla {
  const {c} = p
  const {s, l, y} = podwozie(p, '#6b4a34', '#9a7350')
  papier(s, l, y, c)
  const dol = y + 0.014
  const lezy = frame([KROMKA_X, dol, 0], [0, 1, 0], [0, 0, -1])
  kromka(s, lezy, kromkaUgryziona, c, {miekkie: i => i >= 4 && i < 14})
  const wierzch = dol + GRUBA
  // Druga kromka odchylona jak klapa i oparta o pierwszą, posmarowana masłem
  const klapa = frame([KROMKA_X - 0.06, dol - 0.004, 0], [0.92, 0.4, 0])
  const stoi: Frame = {...klapa, r: klapa.u, u: [-klapa.r[0], -klapa.r[1], -klapa.r[2]]}
  kromka(
    s,
    stoi,
    kromkaCala.map(([a, b]): Punkt => [a * 0.74, b]),
    c,
    {spod: true}
  )
  s.drobne(() => {
    s.as({gloss: 0.4}, () => plyta(s, stoi, MASLO, 0.006, '#ffe27a', {od: GRUBA, tyl: null, brzeg: '#f2c94e'}))
    for (let i = 0; i < 9; i++) {
      const [a, b] = [0.07 + chance(i, 71) * 0.56, (chance(i, 72) - 0.5) * 0.34]
      flat(s, odwrotnie(stoi), circle(0.008 + chance(i, 73) * 0.008, 5, -a, b), shade(c.roof, 0.78), 0.0025)
    }
  })
  salata(s, wierzch, c.accent)
  both(side => {
    for (const [i, x] of [-0.25, -0.085, 0.08, 0.245].entries()) {
      const f = frame([x, wierzch + 0.062, side * 0.178], [(i - 1.5) * 0.08, 0.42, side])
      if ((i + (side > 0 ? 0 : 1)) % 2) plasterPomidora(s, f)
      else plasterOgorka(s, f)
    }
  })
  maszt(s, [0.43, wierzch - 0.03, 0.02])
  mysz(s, l - 0.085, y + 0.006, 0.165)
  s.drobne(() => {
    for (const [x, z] of [
      [0.5, 0.21],
      [0.56, 0.06],
      [0.64, -0.14]
    ] as const)
      s.ico(x, y + 0.016, z, 0.013, [c.roof, c.body], {seed: Math.round(x * 90), jag: 0.3})
  })
  return s
}

/** Papier w kratkę z podwiniętymi, pogniecionymi brzegami */
function papier(s: Bryla, l: number, y: number, c: Part['c']): void {
  const [a, b] = [l - 0.008, 0.232]
  const bialy = '#fbf8ee'
  const top = frame([0, y + 0.006, 0], [0, 1, 0], [0, 0, -1])
  s.as({gloss: 0.1}, () => {
    pane(s, top, 0, 0, 2 * a, 2 * b, bialy)
    const brzegi: Vec[] = []
    const ile = [7, 3, 7, 3]
    const rogi: Punkt[] = [
      [-a, b],
      [a, b],
      [a, -b],
      [-a, -b]
    ]
    for (let k = 0; k < 4; k++) {
      const [[x0, z0], [x1, z1]] = [rogi[k]!, rogi[(k + 1) % 4]!]
      for (let i = 0; i < ile[k]!; i++) brzegi.push([x0 + ((x1 - x0) * i) / ile[k]!, y + 0.006, z0 + ((z1 - z0) * i) / ile[k]!])
    }
    const n = brzegi.length
    const poza = (i: number): Vec => {
      const [x, , z] = brzegi[i % n]!
      const h = hash(i % n, 83)
      const w = 0.018 + ((h & 7) / 7) * 0.02
      return [
        x + (Math.abs(x) > a - 0.001 ? Math.sign(x) * w * 0.6 : 0),
        y + 0.018 + (((h >>> 3) & 7) / 7) * 0.045,
        z + (Math.abs(z) > b - 0.001 ? Math.sign(z) * w : 0)
      ]
    }
    for (let i = 0; i < n; i++) {
      const q = [brzegi[i]!, brzegi[(i + 1) % n]!, poza(i + 1), poza(i)] as const
      s.quad(q[0], q[1], q[2], q[3], shade(bialy, i % 2 ? 0.94 : 0.87)).quad(q[3], q[2], q[1], q[0], shade(bialy, i % 2 ? 1 : 0.95))
    }
  })
  s.drobne(() => {
    for (let i = 0; i < 15; i++) pane(s, top, -a + (2 * a * (i + 0.5)) / 15, 0, i % 3 ? 0.006 : 0.014, 2 * b, c.accent, 0.001)
    for (let i = 0; i < 6; i++) pane(s, top, 0, -b + (2 * b * (i + 0.5)) / 6, 2 * a, i % 3 ? 0.006 : 0.014, c.accent, 0.0015)
  })
}

/** Karbowany liść wystaje spod warzyw na obie strony */
function salata(s: Bryla, y: number, kolor: string): void {
  s.as({gloss: 0.15}, () =>
    both(side => {
      const ile = 13
      const at = (i: number, r: 0 | 1 | 2): Vec => {
        const x = -0.34 + (i / ile) * (side > 0 ? 0.69 : 0.88)
        const koniec = x > 0.42 ? (x - 0.42) * 1.1 : 0
        const fala = Math.sin(i * 1.9) * 0.5 + (i % 2 ? 0.5 : -0.5)
        return [x, y + [0.008, 0.02, 0.012 + fala * 0.026][r]!, side * ([0.1, 0.2, 0.25 + fala * 0.012][r]! - koniec)]
      }
      for (let i = 0; i < ile; i++)
        for (const r of [0, 1] as const) {
          const q = [at(i, r), at(i + 1, r), at(i + 1, (r + 1) as 1 | 2), at(i, (r + 1) as 1 | 2)]
          const barwa = shade(kolor, (r ? 1.35 : 1.15) * (i % 2 ? 1 : 0.9))
          if (r) listek(s, side > 0 ? q.reverse() : q, barwa, shade(kolor, 0.95))
          else s.drobne(() => fan(s, side > 0 ? q.reverse() : q, barwa))
        }
    })
  )
}

/** Krążek warzywa stojący na brzegu: skórka, miąższ z obu stron */
function plaster(s: Bryla, f: Frame, r: number, skorka: string, miazsz: string, srodek: string): void {
  const g = 0.009
  for (const q of [f, odwrotnie(f)]) {
    drum(s, q, r, g, 10, skorka, skorka)
    flat(s, q, circle(r * 0.87, 10), miazsz, g + 0.0015)
    s.drobne(() => flat(s, q, circle(r * 0.55, 8), srodek, g + 0.003))
  }
}
function plasterOgorka(s: Bryla, f: Frame): void {
  s.as({gloss: 0.4}, () => plaster(s, f, 0.084, '#3f7d33', '#d3ecab', '#b9dc8a'))
  s.drobne(() => {
    for (const q of [f, odwrotnie(f)]) for (const [a, b] of circle(0.031, 5)) flat(s, q, circle(0.0075, 4, a, b), '#f6fbdf', 0.0135)
  })
}
function plasterPomidora(s: Bryla, f: Frame): void {
  s.as({gloss: 0.5}, () => plaster(s, f, 0.09, '#c9281f', '#ee5a45', '#e2422f'))
  s.drobne(() => {
    for (const q of [f, odwrotnie(f)])
      for (const [a, b] of circle(0.046, 5, 0, 0, 0.3)) flat(s, q, circle(0.019, 4, a, b), '#ffb35c', 0.0135)
  })
}

/** Wykałaczka z oliwką: maszt bez żagla */
function maszt(s: Bryla, [x, y, z]: Vec): void {
  beam(s, [x, y, z], [x, y + 0.6, z], 0.02, '#e6c48a', 5)
  s.cylinder(x, y + 0.6, z, 0.01, 0.03, '#d9b074', {sides: 5, r2: 0})
  s.as({gloss: 0.8}, () => {
    const o = y + 0.47
    s.lathe(
      x,
      o,
      z,
      [
        [0.02, -0.078],
        [0.054, -0.048],
        [0.065, 0.004],
        [0.048, 0.056],
        [0.024, 0.072]
      ],
      ['#7d9a33', '#8cab3c', '#9fc04c', '#b3d062'],
      9
    )
    s.lathe(
      x,
      o + 0.07,
      z,
      [
        [0.027, 0],
        [0.02, 0.012],
        [0, 0.016]
      ],
      ['#e0412f', '#f2644f'],
      8
    )
    s.drobne(() => flat(s, frame([x + 0.05, o + 0.03, z + 0.042], [0.75, 0.35, 0.62]), circle(0.01, 6), '#f4fbd0', 0.002))
  })
}

/** Mysz z pełnymi policzkami patrzy w niebo i pogwizduje */
function mysz(s: Bryla, x: number, y: number, z: number): void {
  const [futro, brzuch, roz] = ['#9a9aa6', '#e4e1e6', '#f2a6b0']
  s.as({gloss: 0.1}, () => {
    s.cylinder(x, y, z, 0.05, 0.085, futro, {sides: 8, r2: 0.032})
    s.ico(x + 0.004, y + 0.118, z, 0.05, [futro, shade(futro, 1.1)], {squash: 0.92})
    for (const e of [1, -1]) {
      // Uszy większe niż sumienie
      const f = frame([x - 0.014, y + 0.166, z + e * 0.046], [0.75, 0.2, e * 0.35])
      listek(
        s,
        circle(0.037, 9).map(([a, b]) => place(f, a, b)),
        shade(futro, 1.1),
        futro
      )
      s.drobne(() => {
        flat(s, f, circle(0.026, 8), roz, 0.003)
        s.ico(x + 0.028, y + 0.104, z + e * 0.027, 0.026, shade(futro, 1.18))
        s.box(x + 0.03, y, z + e * 0.026, 0.045, 0.014, 0.026, roz)
      })
    }
  })
  s.drobne(() => {
    s.ico(x + 0.014, y + 0.04, z + 0.008, 0.042, brzuch, {squash: 0.95})
    for (const e of [1, -1]) {
      const f = frame([x + 0.048, y + 0.138, z + e * 0.022], [1, 0.3, e * 0.45])
      flat(s, f, circle(0.0155, 8), '#ffffff')
      flat(s, f, circle(0.0085, 6, e * 0.002, 0.006), '#16181d', 0.0015)
      for (const k of [-0.012, 0.014])
        beam(s, [x + 0.048, y + 0.108, z + e * 0.02], [x + 0.045, y + 0.108 + k, z + e * 0.085], 0.003, '#55555f')
    }
    s.box(x + 0.058, y + 0.112, z, 0.02, 0.016, 0.018, '#e0677a', {taper: 0.7})
    // Ogon, który zawsze zdradza
    wire(
      s,
      [
        [x - 0.045, y + 0.012, z],
        [x - 0.09, y + 0.01, z + 0.025],
        [x - 0.135, y + 0.02, z + 0.015],
        [x - 0.15, y + 0.06, z + 0.025]
      ],
      0.009,
      roz,
      4
    )
  })
}

export const PAPRYKARZ: Projekty = {
  'towarowy-puszka': {
    model: puszka,
    towar: s => masa(s, {x: PUSZKA.x, rx: 0.45, rz: 0.236, dno: 0.235, y: 0.465, czub: 0.085, szczyt: 0.13, kant: PUSZKA.kant, ryz: 74})
  },
  'towarowy-kanapka': {
    model: kanapka,
    towar: s => masa(s, {x: 0.03, rx: 0.365, rz: 0.15, dno: 0.286, y: 0.395, czub: 0.08, szczyt: 0.03, kant: 0.75, ryz: 66, brzeg: true})
  }
}
