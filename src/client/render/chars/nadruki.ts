import {ShapeUtils, Vector2} from 'three'
import {BRANDS, znakMarki} from '../../../shared/catalog/marki.ts'
import type {Garment} from '../../../shared/catalog/ubrania.ts'
import {hash} from '../../../shared/random.ts'
import {type Look3D, shade} from '../kit.ts'
import {linesOf} from '../models/litery.ts'
import type {Clay, P2, P3, View} from './clay.ts'
import {type Chest, chestOf, dye, type HumanRig} from './krawiec.ts'

/**
 * Nadruki i wzory są z geometrii, a nie z tekstur: każdy kształt przycina się do ścianek ubrania i kładzie tuż nad nimi.
 * Leży więc dokładnie na każdej sylwetce, zgina się razem z nią, działa w tłumie, w lustrze i na miniaturze,
 * a z daleka znika sam, bo `lighten` wyrzuca drobne kawałki.
 */
type Facet = Clay['facets'][number]
/** Wypukły wielokąt na ubraniu; `nad` podnosi go nad inne naklejki */
interface Naklejka {
  p: readonly P2[]
  kolor: string
  nad?: number
  look?: Partial<Look3D>
}

/** Ścianki naklejek: wzór nie może trafić na napis, który już leży na piersi */
const naklejone = new WeakSet<Facet>()
/** Komu krój sam nakleił znak albo napis; reszcie dokleja go `finish` w miejscu, które pasuje do rzeczy */
const podpisane = new WeakMap<Clay, Garment>()

const normal = ([a, b, c]: Facet['p']): P3 => {
  const [ux, uy, uz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
  const [vx, vy, vz] = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]
  const n: P3 = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]
  const l = Math.hypot(...n) || 1
  return [n[0] / l, n[1] / l, n[2] / l]
}

/** Część ścianki pod wielokątem, który biegnie przeciwnie do zegara */
function przytnij(f: Facet, poly: readonly P2[], flat: (p: P3) => P2): P3[] {
  let inside: P3[] = [...f.p]
  for (let i = 0; i < poly.length && inside.length; i++) {
    const a = poly[i]!
    const b = poly[(i + 1) % poly.length]!
    const side = (p: P3): number => {
      const [x, y] = flat(p)
      return (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0])
    }
    const keep: P3[] = []
    for (let k = 0; k < inside.length; k++) {
      const p = inside[k]!
      const q = inside[(k + 1) % inside.length]!
      const [s, t] = [side(p), side(q)]
      if (s >= 0) keep.push(p)
      if (s * t < 0) {
        const m = s / (s - t)
        keep.push([p[0] + (q[0] - p[0]) * m, p[1] + (q[1] - p[1]) * m, p[2] + (q[2] - p[2]) * m])
      }
    }
    inside = keep
  }
  return inside
}

function polozona(c: Clay, f: Facet, n: P3, o: Naklejka, flat: (p: P3) => P2): void {
  const p = przytnij(f, o.p, flat)
  if (p.length < 3) return
  const up = 0.1 + (o.nad ?? 0)
  const lifted = p.map((q): P3 => [q[0] + n[0] * up, q[1] + n[1] * up, q[2] + n[2] * up])
  for (let k = 1; k < lifted.length - 1; k++) {
    const [a, b, d] = [lifted[0]!, lifted[k]!, lifted[k + 1]!]
    const area = Math.hypot(
      (b[1] - a[1]) * (d[2] - a[2]) - (b[2] - a[2]) * (d[1] - a[1]),
      (b[2] - a[2]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[2] - a[2]),
      (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0])
    )
    if (area < 0.012) continue
    const made: Facet = {p: [a, b, d], color: o.kolor, look: o.look ?? f.look, skin: f.skin}
    naklejone.add(made)
    c.facets.push(made)
  }
}

const poleOf = (p: readonly P2[]): number =>
  p.reduce((s, a, i) => s + a[0] * p[(i + 1) % p.length]![1] - p[(i + 1) % p.length]![0] * a[1], 0)
const wLewo = (p: readonly P2[]): readonly P2[] => (poleOf(p) < 0 ? p.toReversed() : p)

/** Nakleja kształty narysowane na płasko, patrząc z danej strony */
export function naklej(c: Clay, list: readonly Facet[], shapes: readonly Naklejka[], view: View = 'przod'): void {
  // Z tyłu i na lewym boku napis musi biec w drugą stronę, żeby dało się go przeczytać
  const flat = (p: P3, n: P3): P2 =>
    view === 'gora' ? [p[0], -p[2]] : view === 'tyl' ? [-p[0], p[1]] : view === 'bok' ? [n[0] > 0 ? -p[2] : p[2], p[1]] : [p[0], p[1]]
  const gotowe = shapes.map(s => {
    const p = wLewo(s.p)
    const [xs, ys] = [p.map(q => q[0]), p.map(q => q[1])]
    return {s: {...s, p}, box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] as const}
  })
  for (const f of list) {
    if (naklejone.has(f)) continue
    const n = normal(f.p)
    const face = view === 'przod' ? n[2] : view === 'tyl' ? -n[2] : view === 'gora' ? n[1] : Math.abs(n[0])
    if (face < 0.12) continue
    const plane = (p: P3): P2 => flat(p, n)
    // Obrys odbity w lustrze biegłby zgodnie z zegarem, ale rzut z tej strony odbija też ściankę, więc wszystko się zgadza
    const q = f.p.map(plane)
    const [x0, x1] = [Math.min(q[0]![0], q[1]![0], q[2]![0]), Math.max(q[0]![0], q[1]![0], q[2]![0])]
    const [y0, y1] = [Math.min(q[0]![1], q[1]![1], q[2]![1]), Math.max(q[0]![1], q[1]![1], q[2]![1])]
    for (const {s, box} of gotowe) if (box[0] < x1 && box[2] > x0 && box[1] < y1 && box[3] > y0) polozona(c, f, n, s, plane)
  }
}

// --- Kolory ---

const rgb = (color: string): [number, number, number] => {
  const n = Number.parseInt(color.slice(1), 16)
  return [n >> 16, (n >> 8) & 255, n & 255]
}
const jasnosc = (color: string): number => {
  const [r, g, b] = rgb(color)
  return (r * 0.3 + g * 0.59 + b * 0.11) / 255
}
const daleko = (a: string, b: string): number => {
  const [p, q] = [rgb(a), rgb(b)]
  return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) / 255
}
const mieszaj = (a: string, b: string, t: number): string => {
  const [p, q] = [rgb(a), rgb(b)]
  return `#${p
    .map((v, i) =>
      Math.round(v + (q[i]! - v) * t)
        .toString(16)
        .padStart(2, '0')
    )
    .join('')}`
}
/** Odcień tego samego materiału: mankiet w innym kolorze zostaje bez wzoru */
function tenSam(color: string, main: string): boolean {
  const [a, b] = [rgb(color), rgb(main)]
  const [m, k] = [Math.max(...a, 1), Math.max(...b, 1)]
  return m / k > 0.5 && m / k < 1.7 && Math.hypot(a[0] / m - b[0] / k, a[1] / m - b[1] / k, a[2] / m - b[2] / k) < 0.16
}
/** Kolor, który widać na tle; gdy żaden nie pasuje, wygrywa biel albo atrament */
export const widoczny = (tlo: string, ...kolory: string[]): string =>
  kolory.find(k => daleko(k, tlo) > 0.55 || Math.abs(jasnosc(k) - jasnosc(tlo)) > 0.4) ?? (jasnosc(tlo) > 0.5 ? '#26232e' : '#f7f5ee')

// --- Napisy i znaki ---

/** Kreska o stałej grubości w układzie siatki 4×6, z przyciętymi rogami */
function kreski(znak: string, w: number): readonly (readonly P2[])[] {
  return linesOf(znak).flatMap(line =>
    line.slice(1).map((b, i): readonly P2[] => {
      const a = line[i]!
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
      const [dx, dy] = [((b[0] - a[0]) / l) * w, ((b[1] - a[1]) / l) * w]
      return [
        [a[0] - dx + dy, a[1] - dy - dx],
        [b[0] + dx + dy, b[1] + dy - dx],
        [b[0] + dx - dy, b[1] + dy + dx],
        [a[0] - dx - dy, a[1] - dy + dx]
      ]
    })
  )
}
const ODSTEP = 5.7
const szeroki = (tekst: string): number => tekst.length * ODSTEP - (ODSTEP - 4)

/** Napis w ramce: wąskie litery rosną w górę, bo na piersi szerokości zawsze brakuje */
export function napis(tekst: string, at: Chest, kolor: string): Naklejka[] {
  const wiersze = tekst.split('|')
  const sx = Math.min((at.w * 2) / Math.max(...wiersze.map(szeroki)), 0.75)
  const wys = (at.h * 2) / (wiersze.length * 8 - 2)
  const sy = Math.min(wys, sx * 1.75)
  return wiersze.flatMap((wiersz, k) => {
    const x0 = at.x - (szeroki(wiersz) * sx) / 2
    // Długie słowo jest drobne, więc dostaje grubszą kreskę
    const gruba = 0.44 + Math.max(0, 0.4 - sx) * 0.9
    const y0 = at.y + (wiersze.length * 8 - 2) * sy * 0.5 - 6 * sy - k * 8 * sy
    return [...wiersz].flatMap((litera, i) =>
      kreski(litera, gruba).map(p => ({p: p.map(([x, y]): P2 => [x0 + (i * ODSTEP + x) * sx, y0 + y * sy]), kolor, nad: 0.12}))
    )
  })
}

const trojkaty = new Map<string, readonly {kolor: 0 | 1 | 2; p: readonly P2[]}[]>()
/** Znak marki pocięty na wypukłe kawałki, w kwadracie od -1 do 1 */
function znakPlaski(znak: string): readonly {kolor: 0 | 1 | 2; p: readonly P2[]}[] {
  let gotowy = trojkaty.get(znak)
  if (gotowy) return gotowy
  gotowy = znakMarki(znak).flatMap(({kolor, p}) => {
    const male = p.map(([x, y]): P2 => [x / 10, y / 10])
    const wypukly = male.every((a, i) => {
      const [b, d] = [male[(i + 1) % male.length]!, male[(i + 2) % male.length]!]
      return (b[0] - a[0]) * (d[1] - b[1]) - (b[1] - a[1]) * (d[0] - b[0]) >= -1e-6
    })
    if (wypukly) return [{kolor, p: male}]
    return ShapeUtils.triangulateShape(
      male.map(([x, y]) => new Vector2(x, y)),
      []
    ).map(t => ({kolor, p: wLewo(t.map(i => male[i!]!))}))
  })
  trojkaty.set(znak, gotowy)
  return gotowy
}

export function znak(id: string | undefined, tlo: string, x: number, y: number, r: number): Naklejka[] {
  const marka = id === undefined ? undefined : BRANDS.get(id)
  if (!marka) return []
  // Znak w kolorze ubrania zniknąłby na nim, więc wtedy zamienia się na jasny albo ciemny
  const kolory = marka.kolory.map(k => (daleko(k, tlo) > 0.3 ? k : widoczny(tlo, marka.kolory[1], marka.kolory[2])))
  return znakPlaski(marka.znak).map(({kolor, p}, i) => ({
    p: p.map(([u, v]): P2 => [x + u * r, y + v * r]),
    kolor: kolory[kolor]!,
    nad: 0.1 + Math.min(i, 30) * 0.004
  }))
}

const slowa = (g: Garment): string[] => g.print?.split(',') ?? []
const markaZnaku = (g: Garment, slowo: string): string | undefined => slowo.split(':')[1] ?? g.brand

/** Znak i napis z opisu ubrania, zmieszczone w ramce */
function godlo(g: Garment, at: Chest, tlo: string): Naklejka[] {
  const list = slowa(g)
  const z = list.find(s => s === 'znak' || s.startsWith('znak:'))
  const n = list.find(s => s === 'napis' || s.startsWith('napis:'))
  const tekst = n?.slice(6) || (g.brand && BRANDS.get(g.brand)?.napis) || ''
  const kolor = widoczny(tlo, dye(g, 1), dye(g, 2))
  if (z && n)
    return [
      ...znak(markaZnaku(g, z), tlo, at.x, at.y + at.h * 0.42, Math.min(at.w, at.h * 0.62)),
      ...napis(tekst, {...at, y: at.y - at.h * 0.68, h: at.h * 0.3}, kolor)
    ]
  if (z) return znak(markaZnaku(g, z), tlo, at.x, at.y, Math.min(at.w, at.h) * 1.05)
  if (!n) return []
  // Na kratce i skosach litery giną, więc dostają gładkie pole
  const pole = list.some(s => s in WZORY)
    ? [{p: prostokat(at.x - at.w * 1.12, at.y - at.h * 0.62, at.x + at.w * 1.12, at.y + at.h * 0.62), kolor: tlo, nad: 0.05}]
    : []
  return [...pole, ...napis(tekst, pole.length ? {...at, h: at.h * 0.5} : at, kolor)]
}

/** Nadruk na piersi. Kroje wołają to same, gdy ubranie ma `print`; `cloth` to pierwsze ścianki tkaniny, na której leży. */
export function putPrint(rig: HumanRig, cloth: readonly Facet[], g: Garment, at = chestOf(rig)): void {
  podpisane.set(rig.c, g)
  if (!g.print || !cloth.length) return
  const from = rig.c.facets.indexOf(cloth[0]!)
  const list = rig.c.facets.slice(Math.max(0, from))
  naklej(rig.c, list, godlo(g, {...at, w: at.w * 1.18, h: at.h * 1.12}, dye(g)))
}

/** Znak marki na dowolnej rzeczy: bok buta, przód czapki, klapa plecaka */
export function putMark(c: Clay, list: readonly Facet[], g: Garment, at: Chest, view: View = 'przod', tlo = dye(g)): void {
  podpisane.set(c, g)
  naklej(c, list, godlo(g, at, tlo), view)
}

// --- Wzory ---

interface Tlo {
  g: Garment
  main: string
  drugi: string
  trzeci: string
  skora: string
  /** Dół i góra ubrania */
  y0: number
  y1: number
}
/** Wzór powtarza się w kratce; kształt (i, j) może wystawać z niej o `zapas` */
interface Wzor {
  du: number
  dv: number
  zapas?: number
  obrot?: number
  v0?: number
  ksztalty: (i: number, j: number) => readonly Naklejka[]
}

const DUZO = 90
/** Tyle ścianek wolno dołożyć jednemu wzorowi, ubraniu razem ze wzorem i wszystkim wzorom na jednej osobie: takich osób bywa na ekranie setka */
const [NA_WZOR, NA_UBRANIE, NA_OSOBE] = [1250, 2000, 1750]
const wzorow = new WeakMap<Clay, number>()
const prostokat = (x0: number, y0: number, x1: number, y1: number): P2[] => [
  [x0, y0],
  [x1, y0],
  [x1, y1],
  [x0, y1]
]
const romb = (x: number, y: number, w: number, h: number): P2[] => [
  [x, y - h],
  [x + w, y],
  [x, y + h],
  [x - w, y]
]
/** Plama: wypukła, ale za każdym razem trochę inna */
const plama = (x: number, y: number, rx: number, ry: number, ziarno: number, n = 6): P2[] =>
  Array.from({length: n}, (_, i): P2 => {
    const a = ((i + (hash(ziarno, i, 3) % 60) / 130) / n) * Math.PI * 2
    return [x + Math.cos(a) * rx, y + Math.sin(a) * ry]
  })
const pasek = (dv: number, h: number, kolor: string, o: Partial<Naklejka> = {}): Wzor => ({
  du: Infinity,
  dv,
  ksztalty: (_, j) => [{p: prostokat(-DUZO, j * dv, DUZO, j * dv + h), kolor, ...o}]
})
/** Rozsiane po całości: co drugi rząd przesunięty o pół, a każdy kształt trochę z równego */
const rozsiane = (du: number, dv: number, zapas: number, rysuj: (x: number, y: number, z: number) => readonly Naklejka[]): Wzor => ({
  du,
  dv,
  zapas,
  ksztalty: (i, j) => {
    const z = hash(i + 40, j + 40, 11)
    return rysuj((i + 0.5 + (j & 1) * 0.5 + ((z % 7) - 3) * 0.03) * du, (j + 0.5 + (((z >> 3) % 7) - 3) * 0.03) * dv, z)
  }
})
const kwiat = (x: number, y: number, r: number, kolor: string, oko: string, ziarno = 0): Naklejka[] => [
  ...[0, 1, 2].map((k): Naklejka => {
    const a = (k * Math.PI) / 3 + ziarno
    const [c, s] = [Math.cos(a), Math.sin(a)]
    const [w, l] = [r * 0.3, r]
    return {
      p: (
        [
          [-w, -l * 0.8],
          [0, -l],
          [w, -l * 0.8],
          [w, l * 0.8],
          [0, l],
          [-w, l * 0.8]
        ] as const
      ).map(([u, v]): P2 => [x + u * c - v * s, y + u * s + v * c]),
      kolor,
      nad: 0.02 * k
    }
  }),
  {p: romb(x, y, r * 0.36, r * 0.36), kolor: oko, nad: 0.08}
]
const serce = (x: number, y: number, r: number, kolor: string): Naklejka[] =>
  [1, -1].map(s => ({
    p: wLewo(
      (
        [
          [0, -1],
          [1, 0.1],
          [0.95, 0.65],
          [0.5, 0.9],
          [0, 0.5]
        ] as const
      ).map(([u, v]): P2 => [x + u * r * s, y + v * r])
    ),
    kolor
  }))
/** Renifer z klocków, patrzy raz w lewo, raz w prawo */
const renifer = (x: number, y: number, s: number, k: number, kolor: string): Naklejka[] =>
  (
    [
      [-1.5, 1.2, 1.1, 2.2],
      [-1.5, 0, -1.15, 1.2],
      [-0.9, 0, -0.55, 1.2],
      [0.2, 0, 0.55, 1.2],
      [0.75, 0, 1.1, 1.2],
      [0.8, 2.2, 1.3, 3.3],
      [0.8, 2.9, 2, 3.5],
      [0.6, 3.5, 0.85, 4.8],
      [0, 4.2, 0.6, 4.45],
      [1.3, 3.5, 1.55, 4.8],
      [1.55, 4.2, 2.1, 4.45]
    ] as const
  ).map(([a, b, c, d]) => ({p: wLewo(prostokat(x + a * s * k, y + b * k, x + c * s * k, y + d * k)), kolor}))
const zygzak = (du: number, y: number, h: number, w: number, kolor: string, i: number): Naklejka[] => {
  const x = i * du
  return [
    {
      p: [
        [x, y],
        [x + du / 2, y + h],
        [x + du / 2, y + h + w],
        [x, y + w]
      ],
      kolor
    },
    {
      p: [
        [x + du / 2, y + h],
        [x + du, y],
        [x + du, y + w],
        [x + du / 2, y + h + w]
      ],
      kolor
    }
  ]
}

const WZORY: Readonly<Record<string, (t: Tlo) => readonly Wzor[]>> = {
  paski: t => [pasek(3.1, 1.45, t.drugi)],
  prazki: t => [{...pasek(1.9, 0.26, t.drugi), obrot: Math.PI / 2}],
  krata: t => [
    pasek(4.4, 1.5, t.drugi),
    {...pasek(4.4, 1.5, mieszaj(t.drugi, t.main, 0.25), {nad: 0.04}), obrot: Math.PI / 2},
    {...pasek(4.4, 0.32, t.trzeci, {nad: 0.08}), v0: 2.8},
    {...pasek(4.4, 0.32, t.trzeci, {nad: 0.1}), v0: 2.8, obrot: Math.PI / 2}
  ],
  skos: t => [{...pasek(3.4, 1.2, t.drugi), obrot: 0.8}],
  szlaban: t => [{...pasek(5, 2.5, t.drugi), obrot: 0.7}],
  szachownica: t => [
    {
      du: 4.4,
      dv: 4.4,
      ksztalty: (i, j) => [
        {p: prostokat(i * 4.4, j * 4.4, i * 4.4 + 2.2, j * 4.4 + 2.2), kolor: t.drugi},
        {p: prostokat(i * 4.4 + 2.2, j * 4.4 + 2.2, i * 4.4 + 4.4, j * 4.4 + 4.4), kolor: t.drugi}
      ]
    }
  ],
  pas: t => {
    const h = t.y1 - t.y0
    const y = t.y0 + h * 0.52
    const w = Math.max(1.4, Math.min(3, h * 0.17))
    return [
      {
        du: Infinity,
        dv: Infinity,
        ksztalty: () => [
          {p: prostokat(-DUZO, y, DUZO, y + w), kolor: t.drugi},
          {p: prostokat(-DUZO, y - w * 0.5, DUZO, y - w * 0.22), kolor: t.trzeci}
        ]
      }
    ]
  },
  fale: t => [{du: 3.4, dv: 3.2, ksztalty: (i, j) => zygzak(3.4, j * 3.2, 1.1, 0.8, j & 1 ? t.trzeci : t.drugi, i)}],
  jodelka: t => [
    {
      du: 2.6,
      dv: 1.9,
      zapas: 0.6,
      ksztalty: (i, j) => {
        const [x, y, s] = [i * 2.6, j * 1.9, i & 1 ? 1 : -1]
        const [a, b] = [y + 0.7 - 0.7 * s, y + 0.7 + 0.7 * s]
        return [
          {
            p: [
              [x + 0.1, a],
              [x + 2.5, b],
              [x + 2.5, b + 0.42],
              [x + 0.1, a + 0.42]
            ],
            kolor: t.drugi
          }
        ]
      }
    }
  ],
  romby: t => [
    {
      du: 4.6,
      dv: 6.4,
      zapas: 1,
      ksztalty: (i, j) => {
        const [x, y] = [(i + 0.5) * 4.6, (j + 0.5) * 6.4]
        return [
          {p: romb(x, y, 2.1, 3), kolor: i & 1 ? t.drugi : t.trzeci},
          {p: romb(x, y, 0.4, 0.55), kolor: i & 1 ? t.trzeci : t.drugi, nad: 0.05}
        ]
      }
    }
  ],
  kropki: t => [rozsiane(3.5, 3, 0.9, (x, y) => [{p: plama(x, y, 0.8, 0.8, 0), kolor: t.drugi}])],
  gwiazdki: t => [
    rozsiane(3.9, 3.3, 1.2, (x, y, z) => {
      const r = z % 3 ? 0.75 : 1.15
      const kolor = z % 4 ? t.drugi : t.trzeci
      return [
        {p: romb(x, y, r * 0.34, r), kolor},
        {p: romb(x, y, r, r * 0.34), kolor, nad: 0.02}
      ]
    })
  ],
  serca: t => [rozsiane(4, 3.5, 1.1, (x, y) => serce(x, y, 1.05, t.drugi))],
  kwiaty: t => [
    rozsiane(4.4, 3.9, 1.5, (x, y, z) =>
      kwiat(x, y, z % 3 ? 1.35 : 0.95, z % 2 ? t.drugi : t.trzeci, z % 2 ? t.trzeci : t.drugi, (z % 10) / 10)
    )
  ],
  moro: t => [
    rozsiane(6.2, 4.4, 2.4, (x, y, z) => [
      {p: plama(x, y, 2 + (z % 5) * 0.2, 1.1 + (z % 3) * 0.25, z), kolor: t.drugi},
      {p: plama(x + 2.4, y + 1.5, 1.6, 0.95 + (z % 4) * 0.12, z + 7, 5), kolor: t.trzeci, nad: 0.04}
    ])
  ],
  panterka: t => [
    rozsiane(3, 2.6, 1.2, (x, y, z) => [
      {p: plama(x, y, 0.95, 0.72 + (z % 4) * 0.07, z), kolor: t.drugi},
      {p: plama(x + 0.12, y - 0.05, 0.46, 0.34, z + 3, 5), kolor: shade(t.main, 0.86), nad: 0.04}
    ])
  ],
  zebra: t => [
    {
      du: 6,
      dv: 2.3,
      zapas: 1.2,
      ksztalty: (i, j) => {
        const [x, y, h] = [(i + (j & 1) * 0.5) * 6, j * 2.3, 0.42 + (hash(i + 9, j + 9) % 4) * 0.1]
        return [
          {
            p: [
              [x, y],
              [x + 2, y - h * 0.4],
              [x + 4.4, y - h * 0.2],
              [x + 6.4, y + 0.7],
              [x + 4, y + h + 0.5],
              [x + 1.6, y + h]
            ],
            kolor: t.drugi
          }
        ]
      }
    }
  ],
  plamy: t => [
    rozsiane(7.5, 6.4, 2, (x, y, z) => [
      {p: plama(x, y, 1.1 + (z % 4) * 0.25, 0.9 + (z % 3) * 0.3, z, 7), kolor: t.drugi},
      {p: plama(x + 1.9, y - 1, 0.4, 0.45, z + 1, 5), kolor: t.drugi}
    ])
  ],
  dziury: t => [
    rozsiane(7.8, 6.6, 1.8, (x, y, z) => [
      {p: plama(x, y, 1.6, 1.15, z, 7), kolor: mieszaj(t.main, '#ffffff', 0.4)},
      {p: plama(x, y, 1.15, 0.75, z, 7), kolor: t.skora, nad: 0.04},
      {p: prostokat(x - 1.1, y - 0.1, x + 1.1, y + 0.1), kolor: mieszaj(t.main, '#ffffff', 0.55), nad: 0.08}
    ])
  ],
  laty: t => [
    rozsiane(7.6, 6.6, 1.8, (x, y, z) => {
      const [r, a] = [1.5, ((z % 9) - 4) * 0.06]
      const kolor = z % 2 ? t.drugi : t.trzeci
      const obroc = (p: readonly P2[]): P2[] =>
        p.map(([u, v]): P2 => [x + u * Math.cos(a) - v * Math.sin(a), y + u * Math.sin(a) + v * Math.cos(a)])
      const nic = widoczny(kolor, '#f7f5ee')
      return [
        {p: obroc(prostokat(-r, -r, r, r)), kolor},
        ...[-0.8, 0, 0.8].flatMap((k): Naklejka[] => [
          {p: obroc(prostokat(k - 0.22, r - 0.28, k + 0.22, r + 0.28)), kolor: nic, nad: 0.05},
          {p: obroc(prostokat(k - 0.22, -r - 0.28, k + 0.22, -r + 0.28)), kolor: nic, nad: 0.05}
        ])
      ]
    })
  ],
  cwieki: () => [
    rozsiane(3.2, 2.8, 0.6, (x, y) => [
      {p: romb(x, y, 0.5, 0.5), kolor: '#aeb4bf', look: {gloss: 0.9}},
      {p: romb(x - 0.08, y + 0.1, 0.22, 0.22), kolor: '#f2f5f8', nad: 0.12, look: {gloss: 0.9}}
    ])
  ],
  cekiny: t => [
    rozsiane(2.9, 2.4, 0.6, (x, y, z) => [
      {p: romb(x, y, 0.42, 0.55), kolor: mieszaj(z % 3 ? t.main : t.drugi, '#ffffff', 0.62), look: {gloss: 1, neon: 0.16}}
    ])
  ],
  holo: () => [{...pasek(5.2, 0.7, '#f4fbff', {look: {gloss: 1, neon: 0.1}}), obrot: 0.9}],
  haft: t => {
    const rzad = (v: number, k: number): Wzor => ({
      du: 3.6,
      dv: Infinity,
      zapas: 1.2,
      ksztalty: i => [
        ...kwiat((i + 0.5) * 3.6, v, 1.05, (i + k) & 1 ? t.drugi : t.trzeci, (i + k) & 1 ? t.trzeci : t.drugi),
        {p: romb((i + 1) * 3.6, v + 0.25, 0.3, 0.8), kolor: (i + k) & 1 ? t.trzeci : t.drugi}
      ]
    })
    const h = t.y1 - t.y0
    return h > 9 ? [rzad(t.y0 + 2, 0), rzad(t.y0 + h * 0.66, 1)] : [rzad(t.y0 + h * 0.5, 0)]
  },
  renifery: t => {
    const h = t.y1 - t.y0
    const y = t.y0 + h * 0.4
    return [
      {
        du: 5.2,
        dv: Infinity,
        zapas: 1.5,
        ksztalty: i => renifer((i + 0.5) * 5.2, y, i & 1 ? 1 : -1, 0.95, t.drugi)
      },
      {
        du: 2.4,
        dv: Infinity,
        ksztalty: i => [...zygzak(2.4, y - 1.9, 0.8, 0.55, t.trzeci, i), ...zygzak(2.4, y + 5.4, 0.8, 0.55, t.trzeci, i)]
      }
    ]
  },
  odblask: t => {
    const h = t.y1 - t.y0
    const look = {neon: 0.45, gloss: 0.6}
    return [
      {
        du: Infinity,
        dv: Infinity,
        ksztalty: () =>
          (h > 9 ? [0.2, 0.44] : [0.35]).map(k => ({
            p: prostokat(-DUZO, t.y0 + h * k, DUZO, t.y0 + h * k + 1.5),
            kolor: '#e9eef2',
            look
          }))
      }
    ]
  }
}

const TECZA = ['#7fe3e8', '#9ab6ff', '#d7a2ff', '#ff9ed2', '#ffd59a', '#c8f7a8'] as const

/** Zwykła zmiana kolorów ścianek: nie dokłada ani jednego trójkąta */
function przemaluj(slowo: string, list: readonly Facet[], t: Tlo): void {
  list.forEach((f, i) => {
    const y = (f.p[0][1] + f.p[1][1] + f.p[2][1]) / 3
    const k = (y - t.y0) / Math.max(1, t.y1 - t.y0)
    if (slowo === 'gradient') f.color = mieszaj(t.drugi, t.main, Math.min(1, Math.max(0, k * 1.25 - 0.12)))
    else if (slowo === 'holo') {
      f.color = TECZA[Math.floor(Math.abs(y * 0.55 + f.p[0][0] * 0.4 + f.p[0][2] * 0.3)) % TECZA.length]!
      f.look = {...f.look, gloss: 0.95}
    } else if (slowo === 'cekiny') {
      f.color = shade(f.color, 0.86 + (hash(i, 17) % 5) * 0.08)
      f.look = {...f.look, gloss: 0.9}
    } else if (slowo === 'neon') f.look = {...f.look, neon: 0.28}
  })
}

/** `skala` powiększa cały wzór, a razem z nim oczka i kreski */
function rozloz(c: Clay, list: readonly Facet[], w: Wzor, skala: number): void {
  const [cos, sin] = [Math.cos(w.obrot ?? 0), Math.sin(w.obrot ?? 0)]
  const v0 = w.v0 ?? 0
  const zapas = w.zapas ?? 0
  const kratki = new Map<number, readonly Naklejka[]>()
  for (const f of list) {
    const n = normal(f.p)
    const [ax, ay, az] = [Math.abs(n[0]), Math.abs(n[1]), Math.abs(n[2])]
    // Każda ścianka bierze wzór z tej strony, z której najlepiej ją widać; na płaskich ściankach szwu nie widać
    const rzut: (p: P3) => P2 =
      ay > 0.85 && ay > ax && ay > az
        ? n[1] > 0
          ? p => [p[0], -p[2]]
          : p => [p[0], p[2]]
        : ax > az
          ? n[0] > 0
            ? p => [-p[2], p[1]]
            : p => [p[2], p[1]]
          : n[2] > 0
            ? p => [p[0], p[1]]
            : p => [-p[0], p[1]]
    const flat = (p: P3): P2 => {
      const [x, y] = rzut(p)
      return [(x * cos + y * sin) / skala, (y * cos - x * sin) / skala - v0]
    }
    const q = f.p.map(flat)
    const zakres = (k: 0 | 1, krok: number): [number, number] => {
      if (krok === Infinity) return [0, 0]
      const [a, b, d] = [q[0]![k], q[1]![k], q[2]![k]]
      return [Math.floor((Math.min(a, b, d) - zapas) / krok), Math.floor((Math.max(a, b, d) + zapas) / krok)]
    }
    const [i0, i1] = zakres(0, w.du)
    const [j0, j1] = zakres(1, w.dv)
    for (let i = i0; i <= i1; i++)
      for (let j = j0; j <= j1; j++) {
        const klucz = (i + 500) * 1000 + j + 500
        let shapes = kratki.get(klucz)
        if (!shapes) kratki.set(klucz, (shapes = w.ksztalty(i, j).map(s => ({...s, p: wLewo(s.p)}))))
        for (const s of shapes) polozona(c, f, n, s, flat)
      }
  }
}

/** Lampasy na rękawach i nogawkach: cztery Abibasa stoją krzywo jak szlabany po awarii */
function lampasy(rig: HumanRig, list: readonly Facet[], kolor: string, cztery: boolean): void {
  const {shoulder, leg, wear} = rig
  const boki = list.filter(({p: [a, b, d]}) => {
    const [x, y] = [Math.abs(a[0] + b[0] + d[0]) / 3, (a[1] + b[1] + d[1]) / 3]
    return x > shoulder[0] + 0.4 || (y < wear.waist && x > leg.at[0] + 0.4)
  })
  const ile = cztery ? [-1.35, -0.45, 0.45, 1.35] : [0]
  naklej(
    rig.c,
    boki,
    ile.map((x, i): Naklejka => {
      const [w, krzywo] = cztery ? [0.26, (i % 2 ? 1 : -1) * 0.28] : [0.75, 0]
      return {
        p: [
          [x - w - krzywo, 0],
          [x + w - krzywo, 0],
          [x + w + krzywo, 60],
          [x - w + krzywo, 60]
        ],
        kolor
      }
    }),
    'bok'
  )
}

/** Miejsce na znak tam, gdzie krój sam o niego nie zadbał */
function domyslnie(rig: HumanRig, list: readonly Facet[], g: Garment): void {
  const {c} = rig
  if (g.slot === 'nogi') {
    const [x, y] = rig.leg.at
    putMark(c, list, g, {x: x + 0.3, y: y - 3.4, w: 1.9, h: 1.9})
    return
  }
  if (g.slot === 'tors' || g.slot === 'wierzch' || g.slot === 'calosc') putPrint(rig, list, g)
}

/** Po uszyciu: wzór na całym ubraniu i znak, jeśli krój go jeszcze nie nakleił. Woła to rejestr krojów po każdym `make`. */
export function finish(rig: HumanRig, made: readonly Facet[], g: Garment): void {
  if (!g.print) return
  const {c} = rig
  const main = dye(g)
  const list = made.filter(f => !naklejone.has(f) && tenSam(f.color, main))
  if (!list.length) return
  const ys = list.flatMap(f => [f.p[0][1], f.p[1][1], f.p[2][1]])
  const t: Tlo = {
    g,
    main,
    drugi: dye(g, 1),
    trzeci: dye(g, 2),
    skora: rig.tone.skin,
    y0: ys.reduce((a, b) => Math.min(a, b)),
    y1: ys.reduce((a, b) => Math.max(a, b))
  }
  if (podpisane.get(c) !== g) domyslnie(rig, made, g)
  for (const slowo of slowa(g)) {
    if (slowo === 'lampas' || slowo === 'lampas4') lampasy(rig, made, widoczny(main, t.drugi, t.trzeci), slowo === 'lampas4')
    if (['gradient', 'holo', 'cekiny', 'neon'].includes(slowo)) przemaluj(slowo, list, t)
    const wzory = WZORY[slowo]?.(t)
    if (!wzory) continue
    // Szalik i puchówka mają dużo drobnych ścianek: tam wzór rośnie, a w ostateczności gubi cienkie kreski z końca listy
    const przed = c.facets.length
    const mam = wzorow.get(c) ?? 0
    const limit = Math.min(NA_WZOR, NA_UBRANIE - made.length, NA_OSOBE - mam)
    for (const [skala, czesc] of [
      [1, 1],
      [1.4, 1],
      [1.9, 1],
      [2.6, 1],
      [2.6, 0.5]
    ] as const) {
      c.facets.length = przed
      for (const w of wzory.slice(0, Math.ceil(wzory.length * czesc))) rozloz(c, list, w, skala)
      if (c.facets.length - przed < limit) break
    }
    wzorow.set(c, mam + c.facets.length - przed)
  }
}
