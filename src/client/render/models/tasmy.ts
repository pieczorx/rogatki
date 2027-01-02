import {Shape, shade, type Vec} from '../kit.ts'
import type {P2} from './ukos.ts'

// Taśmociąg: dwa pasy gumy obok siebie, na trawie na niskim stelażu, a w chodniku w kanale pod kratą. Model stoi na środku pola,
// +X to wschód, +Z południe, a y = 0 to grunt. Jadąca guma jest osobno, bo ma własny shader (render/tasmy.ts).

/** Wierzch gumy nad trawą; w kanale leży prawie na samym dnie, bo chodnik ma tylko trzy setne grubości */
export const WYSOKO = 0.1
export const W_KANALE = 0.0085
/** Od osi taśmy do środka pasa i pół szerokości gumy */
export const PAS = 0.12
export const GUMA = 0.099
/** Pół taśmy razem z bandami i pół kanału razem z ramą. Kanał jest węższy, żeby po obu stronach kraty zostało trochę płyt. */
const POL = 0.262
const KANAL = 0.236
/** Środek rozjazdu w chodniku jest trochę szerszy, żeby pojemnik na łuku nie jechał pod płytami */
const ROZJAZD = 0.3
/** Płyty chodnika leżą na tej wysokości, a krata równo z nimi */
const KRATA = 0.0365
/** Od środka pola do kaptura i do portalu: pojemnik mieści się w nich cały, zanim zniknie */
export const OSLONA = 0.2
/** Stąd rozjazd jest stołem z rolkami, a nie gumą */
const STOL = 0.3

const RAMA = '#8f9cab'
const RAMA_JASNA = '#b6c1cd'
const NOGI = '#5a6470'
const CIEMNO = '#16181d'
const DNO = '#2a2e35'
const STAL = '#9aa5b1'

/** Kawałek osi: punkt i kierunek w prawo od jazdy */
interface Wezel {
  x: number
  z: number
  nx: number
  nz: number
}
const bok = ({x, z, nx, nz}: Wezel, off: number, y: number): Vec => [x + nx * off, y, z + nz * off]

/** Prosta z zachodu na wschód, pocięta tam, gdzie taśma może zacząć schodzić pod chodnik */
const prosta = (od = -0.5, dokad = 0.5): Wezel[] =>
  [od, -0.34, -0.2, 0.2, 0.34, dokad].filter((x, i) => i === 0 || i === 5 || (x > od && x < dokad)).map(x => ({x, z: 0, nx: 0, nz: 1}))

const LUK = 7
/** Zakręt ze wschodu na południe, wokół rogu pola; prawa strona jadącego jest na zewnątrz */
const zakret = (n = LUK): Wezel[] =>
  Array.from({length: n + 1}, (_, i) => {
    const a = (i / n) * (Math.PI / 2)
    const [nx, nz] = [-Math.sin(a), -Math.cos(a)]
    return {x: 0.5 + nx * 0.5, z: 0.5 + nz * 0.5, nx, nz}
  })

/** Listwa wzdłuż osi między odsunięciami `a` i `b`, od wysokości `dol` do `gora`, bez spodu */
function listwa(s: Shape, line: readonly Wezel[], a: number, b: number, dol: number, gora: number, color: string, top = color): void {
  const [m, n] = [Math.min(a, b), Math.max(a, b)]
  for (let i = 1; i < line.length; i++) {
    const [p, q] = [line[i - 1]!, line[i]!]
    s.quad(bok(p, m, gora), bok(p, n, gora), bok(q, n, gora), bok(q, m, gora), top)
    s.quad(bok(p, n, gora), bok(p, n, dol), bok(q, n, dol), bok(q, n, gora), color)
    s.quad(bok(q, m, gora), bok(q, m, dol), bok(p, m, dol), bok(p, m, gora), color)
  }
}

/** Zamyka listwę na końcu linii; `przod` mówi, czy to jej ostatni punkt */
function czolo(s: Shape, k: Wezel, a: number, b: number, dol: number, gora: number, color: string, przod: boolean): void {
  const [m, n] = przod ? [Math.max(a, b), Math.min(a, b)] : [Math.min(a, b), Math.max(a, b)]
  s.quad(bok(k, m, dol), bok(k, n, dol), bok(k, n, gora), bok(k, m, gora), color)
}

/** Spód stelaża. Z góry go nie widać, ale bez niego taśma nie rzucałaby cienia. */
function spod(s: Shape, line: readonly Wezel[], y: number): void {
  for (let i = 1; i < line.length; i++) {
    const [p, q] = [line[i - 1]!, line[i]!]
    s.quad(bok(q, -POL, y), bok(q, POL, y), bok(p, POL, y), bok(p, -POL, y), NOGI)
  }
}

/** Dwie nogi z poprzeczką; idą też w głąb, bo na zboczu grunt ucieka spod taśmy */
function nogi(s: Shape, k: Wezel): void {
  for (const e of [-1, 1]) {
    const [x, , z] = bok(k, e * 0.232, 0)
    s.box(x, -0.3, z, 0.034, 0.37, 0.034, NOGI)
    s.box(x, 0, z, 0.06, 0.012, 0.06, shade(NOGI, 0.85))
  }
}

const bandy = (s: Shape, line: readonly Wezel[], strony: readonly number[] = [-1, 1]): void => {
  for (const e of strony) listwa(s, line, e * 0.222, e * POL, 0.056, 0.12, RAMA, RAMA_JASNA)
}
/** Próg między pasami, żeby pojemniki się nie mijały na grubość lakieru */
const srodek = (s: Shape, line: readonly Wezel[]): void => listwa(s, line, -0.019, 0.019, 0.09, 0.109, RAMA, RAMA_JASNA)

// --- Na trawie ---

export type Uklad = 'prosta' | 'zakret' | 'te' | 'krzyz' | 'koniec'

/** Obrót o ćwierć pola: wschód przechodzi na południe */
const cwierc = ([x, y, z]: Vec, n: number): Vec => {
  let [a, b] = [x, z]
  for (let i = 0; i < n; i++) [a, b] = [-b, a]
  return [a, y, b]
}
const obroc = (line: readonly Wezel[], n: number): Wezel[] =>
  line.map(k => {
    const [x, , z] = cwierc([k.x, 0, k.z], n)
    const [nx, , nz] = cwierc([k.nx, 0, k.nz], n)
    return {x, z, nx, nz}
  })

/** Ćwierć koła w rogu między wschodem a południem, licząc od środka pola */
const rog = (r: number, n = 5): P2[] =>
  Array.from({length: n + 1}, (_, i) => {
    const a = (i / n) * (Math.PI / 2)
    return [0.5 - Math.sin(a) * r, 0.5 - Math.cos(a) * r]
  })

/** Wypukły wielokąt na wysokości `y`, licem do góry */
function plat(s: Shape, points: readonly P2[], y: number, color: string): void {
  let area = 0
  for (const [i, [a, b]] of points.entries()) {
    const [c, d] = points[(i + 1) % points.length]!
    area += a * d - c * b
  }
  const p = area > 0 ? points.toReversed() : points
  for (let i = 2; i < p.length; i++) s.tri([p[0]![0], y, p[0]![1]], [p[i - 1]![0], y, p[i - 1]![1]], [p[i]![0], y, p[i]![1]], color)
}
const prostokat = (x0: number, x1: number, z0: number, z1: number): P2[] => [
  [x0, z0],
  [x1, z0],
  [x1, z1],
  [x0, z1]
]

/** Stół z kulkami, po którym pojemnik skręca w każdą stronę. `n` to liczba ramion: trzy (zachód, wschód, południe) albo cztery. */
function rozjazd(s: Shape, ramion: 3 | 4): void {
  const y = WYSOKO - 0.006
  const q = POL
  plat(s, prostokat(-q, q, -q, q), y, STAL)
  for (let i = 0; i < ramion; i++) {
    const k = [0, 1, 2, 3][i]!
    plat(
      s,
      prostokat(q, 0.5, -q, q).map(([x, z]): P2 => {
        const [a, , b] = cwierc([x, 0, z], k)
        return [a, b]
      }),
      y,
      STAL
    )
  }
  const luki = ramion === 4 ? [0, 1, 2, 3] : [0, 1]
  for (const k of luki) {
    const naRogu = (r: number): Vec[] => rog(r).map(([x, z]) => cwierc([x, 0, z], k))
    const [brzeg, srod] = [naRogu(0.5 - 0.222), cwierc([q, 0, q], k)]
    for (let i = 1; i < brzeg.length; i++) {
      const [a, b] = [brzeg[i - 1]!, brzeg[i]!]
      plat(
        s,
        [
          [srod[0], srod[2]],
          [a[0], a[2]],
          [b[0], b[2]]
        ],
        y,
        STAL
      )
    }
    bandy(s, obroc(zakret(5), k), [-1])
  }
  if (ramion === 3) bandy(s, prosta(), [-1])
  // Kulki: z bliska błyszczą, a z daleka robią ze stołu jaśniejszą kratkę
  s.as({gloss: 0.7}, () => {
    for (let i = -2; i <= 2; i++)
      for (let j = -2; j <= 2; j++) {
        const [x, z, r] = [i * 0.095, j * 0.095, 0.021]
        const top: Vec = [x, y + 0.012, z]
        const p = (a: number, b: number): Vec => [x + a * r, y, z + b * r]
        s.tri(p(-1, 1), p(1, 1), top, '#dfe6ee').tri(p(1, 1), p(1, -1), top, '#c5ced8')
        s.tri(p(1, -1), p(-1, -1), top, '#e9eff5').tri(p(-1, -1), p(-1, 1), top, '#b3bdc8')
      }
  })
  spod(s, prosta(), 0.05)
  for (const e of [-1, 1])
    for (const f of [-1, 1]) {
      s.box(e * 0.22, -0.3, f * 0.22, 0.036, 0.37, 0.036, NOGI)
    }
}

/** Ślepy koniec: wałek, na którym guma zawraca, i odbój w paski */
function koniec(s: Shape): void {
  const line = prosta(-0.2)
  bandy(s, line)
  srodek(s, line)
  spod(s, line, 0.05)
  for (const e of [-1, 1]) czolo(s, line[0]!, e * 0.222, e * POL, 0.056, 0.12, RAMA, false)
  s.as({gloss: 0.5}, () => s.barrel(-0.2, 0.074, 0, 0.026, 0.43, '#c9d2db', {along: 'z', sides: 8}))
  for (let i = 0; i < 6; i++) s.box(-0.245, 0.06, (i - 2.5) * 0.088, 0.026, 0.11, 0.088, i % 2 ? '#23252b' : '#f2c21a')
  for (const e of [-1, 1]) s.box(-0.245, -0.3, e * 0.2, 0.03, 0.36, 0.03, NOGI)
  nogi(s, {x: 0.1, z: 0, nx: 0, nz: 1})
}

const NA_TRAWIE: Readonly<Record<Uklad, (s: Shape) => void>> = {
  prosta: s => {
    const line = prosta()
    bandy(s, line)
    srodek(s, line)
    spod(s, line, 0.05)
    nogi(s, {x: 0, z: 0, nx: 0, nz: 1})
  },
  zakret: s => {
    const line = zakret()
    bandy(s, line)
    srodek(s, line)
    spod(s, line, 0.05)
    nogi(s, zakret(2)[1]!)
  },
  te: s => rozjazd(s, 3),
  krzyz: s => rozjazd(s, 4),
  koniec
}

// --- Pod kratą ---

/** Wielokąty, które trzeba wyciąć z chodnika, żeby zmieścił się w nim kanał */
const WYKROJ: Readonly<Record<Uklad, readonly (readonly P2[])[]>> = {
  prosta: [prostokat(-0.5, 0.5, -KANAL, KANAL)],
  zakret: zakret()
    .slice(1)
    .map((q, i): P2[] => {
      const p = zakret()[i]!
      return [
        [p.x - p.nx * KANAL, p.z - p.nz * KANAL],
        [p.x + p.nx * KANAL, p.z + p.nz * KANAL],
        [q.x + q.nx * KANAL, q.z + q.nz * KANAL],
        [q.x - q.nx * KANAL, q.z - q.nz * KANAL]
      ]
    }),
  te: [prostokat(-0.5, 0.5, -KANAL, KANAL), prostokat(-ROZJAZD, ROZJAZD, -KANAL, ROZJAZD), prostokat(-KANAL, KANAL, 0, 0.5)],
  krzyz: [prostokat(-0.5, 0.5, -KANAL, KANAL), prostokat(-ROZJAZD, ROZJAZD, -ROZJAZD, ROZJAZD), prostokat(-KANAL, KANAL, -0.5, 0.5)],
  koniec: [prostokat(-0.22, 0.5, -KANAL, KANAL)]
}
/** To samo obrócone o `n` ćwierci */
export const wykroj = (uklad: Uklad, n: number): P2[][] =>
  WYKROJ[uklad].map(w =>
    w.map(([x, z]): P2 => {
      const [a, , b] = cwierc([x, 0, z], n)
      return [a, b]
    })
  )

const RANT = '#77828e'
const PRET = '#a7b2bd'
/** Pręty sięgają do połowy ramy */
const PRETY = KANAL - 0.014

/** Ścianki kanału i kątownik, na którym leży krata */
function koryto(s: Shape, line: readonly Wezel[], strony: readonly number[] = [-1, 1], pol = KANAL): void {
  for (const e of strony) {
    listwa(s, line, e * (pol - 0.022), e * pol, 0, KRATA + 0.001, shade(RANT, 0.55), RANT)
  }
}
/** Pręty w poprzek co jedną dwunastą pola i jeden wzdłuż, między pasami */
function prety(s: Shape, line: readonly Wezel[], n: number): void {
  const long = (i: number): Wezel => {
    const t = (i / n) * (line.length - 1)
    const k = Math.min(line.length - 2, Math.floor(t))
    const [p, q, f] = [line[k]!, line[k + 1]!, t - k]
    return {x: p.x + (q.x - p.x) * f, z: p.z + (q.z - p.z) * f, nx: p.nx + (q.nx - p.nx) * f, nz: p.nz + (q.nz - p.nz) * f}
  }
  const g = 0.085
  for (let i = 0; i < n; i++) {
    const [p, q] = [long(i + 0.5 - g), long(i + 0.5 + g)]
    s.quad(bok(p, -PRETY, KRATA), bok(p, PRETY, KRATA), bok(q, PRETY, KRATA), bok(q, -PRETY, KRATA), PRET)
  }
  for (let i = 1; i < line.length; i++) {
    const [p, q] = [line[i - 1]!, line[i]!]
    s.quad(bok(p, -0.011, KRATA), bok(p, 0.011, KRATA), bok(q, 0.011, KRATA), bok(q, -0.011, KRATA), RANT)
  }
}
const dno = (s: Shape, line: readonly Wezel[]): void => {
  for (let i = 1; i < line.length; i++) {
    const [p, q] = [line[i - 1]!, line[i]!]
    s.quad(bok(p, -KANAL, 0.005), bok(p, KANAL, 0.005), bok(q, KANAL, 0.005), bok(q, -KANAL, 0.005), DNO)
  }
}

function rozjazdPodKrata(s: Shape, ramion: 3 | 4): void {
  const gora = ramion === 4 ? -ROZJAZD : -KANAL
  plat(s, prostokat(-ROZJAZD, ROZJAZD, gora, ROZJAZD), 0.005, DNO)
  plat(s, prostokat(-0.25, 0.25, -0.25, 0.25), 0.0075, shade(STAL, 0.62))
  const ramie: Wezel[] = [ROZJAZD, 0.5].map(x => ({x, z: 0, nx: 0, nz: 1}))
  for (let i = 0; i < ramion; i++) {
    const line = obroc(ramie, i)
    dno(s, line)
    koryto(s, line)
    prety(s, line, 2)
  }
  // Rama wokół środka: kątowniki między ramionami, a przy trzech ramionach jeszcze cała ściana od północy
  const r = ROZJAZD
  for (const e of [-1, 1])
    for (const f of ramion === 4 ? [-1, 1] : [1]) {
      s.box(e * (r - 0.011), 0, f * ((r + KANAL - 0.022) / 2), 0.022, KRATA + 0.001, r - KANAL + 0.022, RANT)
      s.box(e * ((r + KANAL - 0.022) / 2), 0, f * (r - 0.011), r - KANAL + 0.022, KRATA + 0.001, 0.022, RANT)
    }
  if (ramion === 3)
    koryto(
      s,
      [-r, r].map(x => ({x, z: 0, nx: 0, nz: 1})),
      [-1]
    )
  for (let i = 0; i < 7; i++) {
    const x = ((i + 0.5) / 7 - 0.5) * 2 * r
    plat(s, prostokat(x - 0.007, x + 0.007, gora, r), KRATA, PRET)
  }
  plat(s, prostokat(-r, r, -0.011, 0.011), KRATA + 0.0004, RANT)
}

const POD_KRATA: Readonly<Record<Uklad, (s: Shape) => void>> = {
  prosta: s => {
    const line = [-0.5, 0.5].map(x => ({x, z: 0, nx: 0, nz: 1}))
    dno(s, line)
    koryto(s, line)
    prety(s, line, 12)
  },
  zakret: s => {
    const line = zakret()
    dno(s, line)
    koryto(s, line)
    prety(s, line, 10)
  },
  te: s => rozjazdPodKrata(s, 3),
  krzyz: s => rozjazdPodKrata(s, 4),
  koniec: s => {
    const line = [-0.22, 0.5].map(x => ({x, z: 0, nx: 0, nz: 1}))
    dno(s, line)
    koryto(s, line)
    s.box(-0.21, 0, 0, 0.022, KRATA + 0.001, 2 * KANAL, RANT)
    prety(s, line, 9)
  }
}

// --- Kaptury i portale ---

const GUMY = ['#2f333b', '#3b404a', '#292c33']
/** Gumowe paski w otworze, każdy trochę inny; `x` to płaszczyzna otworu, licem do środka pola */
function paski(s: Shape, x: number, z0: number, z1: number, dol: number, gora: number): void {
  s.quad([x + 0.03, dol - 0.03, z0], [x + 0.03, dol - 0.03, z1], [x + 0.03, gora, z1], [x + 0.03, gora, z0], CIEMNO)
  const n = 5
  const w = (z1 - z0) / n
  for (let i = 0; i < n; i++) {
    const [a, b] = [z0 + w * i + 0.002, z0 + w * (i + 1) - 0.002]
    const low = dol + 0.012 + ((i * 7) % 3) * 0.006
    s.quad([x, low, a], [x, low, b], [x, gora, b], [x, gora, a], GUMY[i % 3]!)
  }
}

/** Bryła o stałym przekroju bocznym, od `-pol` do `pol` w poprzek; punkty [x, y] idą górą od przodu do tyłu */
function daszek(s: Shape, przekroj: readonly P2[], pol: number, dach: string, sciana: string, podloga = 0): void {
  for (let i = 1; i < przekroj.length; i++) {
    const [[a, b], [c, d]] = [przekroj[i - 1]!, przekroj[i]!]
    s.quad([a, b, -pol], [a, b, pol], [c, d, pol], [c, d, -pol], dach)
    for (const e of [1, -1]) {
      const q: [Vec, Vec, Vec, Vec] = [
        [a, podloga, e * pol],
        [c, podloga, e * pol],
        [c, d, e * pol],
        [a, b, e * pol]
      ]
      if (e > 0) s.quad(...q, sciana)
      else s.quad(q[1], q[0], q[3], q[2], sciana)
    }
  }
  const [x, y] = przekroj.at(-1)!
  s.quad([x, podloga, pol], [x, podloga, -pol], [x, y, -pol], [x, y, pol], sciana)
}

/** Front z dwoma otworami: słupki po bokach i w środku oraz belka nad nimi */
function front(s: Shape, x: number, pol: number, dol: number, otwor: number, gora: number, color: string): void {
  const w = pol - 0.225
  for (const e of [-1, 1]) s.box(x + 0.015, 0, e * (pol - w / 2), 0.034, gora, w, color)
  s.box(x + 0.015, dol - 0.01, 0, 0.034, gora - dol + 0.01, 0.03, color)
  s.box(x + 0.015, otwor, 0, 0.034, gora - otwor, 2 * pol, color, {bottom: true})
  for (const [a, b] of [
    [-0.225, -0.015],
    [0.015, 0.225]
  ] as const)
    paski(s, x + 0.012, a, b, dol, otwor)
}

const BETON = '#c3beb2'
const ZOLTY = '#f2c21a'

/** Kaptur nad wjazdem do przepustu, po wschodniej stronie pola. W chodniku taśma jest już w ziemi, więc wystarczy niska klapa. */
export function kaptur(niski: boolean): Shape {
  const s = new Shape().look({season: 'odsniezany'})
  const x = OSLONA
  if (niski) {
    daszek(
      s,
      [
        [x, 0.1],
        [0.4, 0.1],
        [0.515, 0.03]
      ],
      0.275,
      BETON,
      shade(BETON, 0.85)
    )
    front(s, x, 0.275, 0.028, 0.084, 0.1, shade(BETON, 0.9))
  } else {
    daszek(
      s,
      [
        [x, 0.3],
        [0.36, 0.3],
        [0.515, 0.05]
      ],
      0.29,
      BETON,
      shade(BETON, 0.85),
      -0.3
    )
    front(s, x, 0.29, WYSOKO, 0.27, 0.3, shade(BETON, 0.9))
  }
  const h = niski ? 0.1 : 0.3
  // Pas ostrzegawczy na krawędzi, bo to o nią się potykają
  const n = 8
  const w = (niski ? 0.55 : 0.58) / n
  for (let i = 0; i < n; i++) s.box(x + 0.018, h, (i - (n - 1) / 2) * w, 0.05, 0.008, w, i % 2 ? '#23252b' : ZOLTY)
  return s
}

/** Barwy strzałek: co wyjeżdża z budynku, jest zielone, a co do niego wjeżdża, niebieskie */
export const KIERUNEK = {wy: '#35b44a', we: '#2e8ff0'} as const

/** Strzałka leżąca na dachu, grotem w stronę `way` (1 = wschód), środek w (x, z) */
function strzalka(s: Shape, x: number, z: number, way: 1 | -1, long: number, wide: number, y: number, color: string): void {
  const ksztalt = (g: number): P2[][] => {
    const [l, w] = [long / 2 + g, wide / 2 + g * 1.5]
    const szyja = long * 0.02
    return [
      [
        [x + way * l, z],
        [x - way * (szyja + g * 0.4), z - w],
        [x - way * (szyja + g * 0.4), z + w]
      ],
      prostokat(Math.min(x - way * l, x - way * szyja), Math.max(x - way * l, x - way * szyja), z - wide * 0.21 - g, z + wide * 0.21 + g)
    ]
  }
  for (const p of ksztalt(0.014)) plat(s, p, y + 0.004, '#f7f5ee')
  s.as({neon: 0.5}, () => {
    for (const p of ksztalt(0)) plat(s, p, y + 0.008, color)
  })
}

export interface Portal {
  wy: boolean
  we: boolean
  /** Barwa jedynego towaru, który tędy wolno; bez niej bramka przepuszcza, co trzeba */
  barwaWy?: string | undefined
  barwaWe?: string | undefined
  /** Otwór jest przy ziemi, bo taśma wychodzi spod kraty albo z przepustu */
  nisko: boolean
  /** Jak głęboko rękaw wchodzi w pole budynku: nie każda ściana stoi na samej krawędzi */
  rekaw: number
  /** Stoi na chodniku przy jezdni, więc musi być płytszy */
  plytki: boolean
}

const TYNK = '#eceae2'
const DACH = '#333c49'

/** Portal bramki w ścianie po wschodniej stronie pola */
export function portal({wy, we, barwaWy, barwaWe, nisko, rekaw, plytki}: Portal): Shape {
  const s = new Shape().look({season: 'odsniezany'})
  const x = plytki ? 0.31 : OSLONA
  const [pol, h] = [0.29, 0.36]
  const dol = nisko ? 0.045 : WYSOKO
  s.box((x + 0.5) / 2 + 0.015, -0.3, 0, 0.5 - x - 0.03, h + 0.3, 2 * pol, TYNK)
  front(s, x, pol, dol, dol + 0.175, h, TYNK)
  // Rękaw do prawdziwej ściany budynku
  s.box(0.5 + rekaw / 2, -0.3, 0, rekaw, h + 0.26, 2 * pol - 0.06, shade(TYNK, 0.86), {top: shade(DACH, 1.15)})
  const [d0, d1] = [x - 0.045, 0.505]
  s.box((d0 + d1) / 2, h, 0, d1 - d0, 0.026, 2 * pol + 0.05, DACH, {top: shade(DACH, 1.12), bottom: true})
  const y = h + 0.026
  const cx = (d0 + d1) / 2 + 0.018
  const obie = wy && we
  const long = plytki ? 0.16 : 0.245
  // Jadący trzyma się prawej, więc wyjazd na zachód jest po północnej stronie, a wjazd po południowej
  if (wy) strzalka(s, cx, obie ? -0.15 : 0, -1, long, obie ? 0.25 : 0.4, y, KIERUNEK.wy)
  if (we) strzalka(s, cx, obie ? 0.15 : 0, 1, long, obie ? 0.25 : 0.4, y, KIERUNEK.we)
  // Kolor towaru na okapie: widać go z góry i od frontu
  const okap = (z: number, w: number, color: string): void =>
    void s.as({gloss: 0.3, neon: 0.12}, () => s.box(d0 - 0.008, h - 0.022, z, 0.05, 0.062, w, color, {bottom: true}))
  const [wz, w] = obie ? [0.15, 0.27] : [0, 0.5]
  if (wy && barwaWy) okap(-wz, w, barwaWy)
  if (we && barwaWe) okap(wz, w, barwaWe)
  return s
}

// --- Pamięć modeli ---

const znane = new Map<string, Shape>()
const raz = (key: string, make: () => Shape): Shape => {
  let s = znane.get(key)
  if (!s) znane.set(key, (s = make()))
  return s
}

export const tasmaShape = (uklad: Uklad, krata: boolean): Shape =>
  raz(`${uklad}${krata}`, () => {
    // Guma i rolki się ruszają, a po kracie chodzą ludzie, więc śnieg tu nie leży
    const s = new Shape().look({season: 'odsniezany'})
    ;(krata ? POD_KRATA : NA_TRAWIE)[uklad](s)
    return s.look()
  })
export const kapturShape = (niski: boolean): Shape => raz(`kaptur${niski}`, () => kaptur(niski))
export const portalShape = (p: Portal): Shape =>
  raz(`portal${p.wy}${p.we}${p.barwaWy}${p.barwaWe}${p.nisko}${p.rekaw}${p.plytki}`, () => portal(p))

/** Odcinki gumy na polu: od `p` do `q` środkiem pasa, u rośnie z jazdą od 0 do 1 na całe pole */
export interface Odcinek {
  a: Vec
  b: Vec
  c: Vec
  d: Vec
  u0: number
  u1: number
}
/** Guma na polu w układzie modelu: a i b to lewy i prawy brzeg na początku, c i d prawy i lewy na końcu */
export function guma(uklad: Uklad): Odcinek[] {
  const out: Odcinek[] = []
  const pas = (line: readonly Wezel[], off: number, wstecz: boolean, u0 = 0, u1 = 1): void => {
    const n = line.length - 1
    const long = [0]
    for (let i = 1; i <= n; i++) long.push(long[i - 1]! + Math.hypot(line[i]!.x - line[i - 1]!.x, line[i]!.z - line[i - 1]!.z))
    const u = (i: number): number => u0 + (u1 - u0) * (long[i]! / long[n]!)
    for (let i = 1; i <= n; i++) {
      const [p, q] = [line[i - 1]!, line[i]!]
      const [m, k] = [off - GUMA, off + GUMA]
      if (wstecz) out.push({a: bok(q, k, 0), b: bok(q, m, 0), c: bok(p, m, 0), d: bok(p, k, 0), u0: 1 - u(i), u1: 1 - u(i - 1)})
      else out.push({a: bok(p, m, 0), b: bok(p, k, 0), c: bok(q, k, 0), d: bok(q, m, 0), u0: u(i - 1), u1: u(i)})
    }
  }
  if (uklad === 'te' || uklad === 'krzyz') {
    const ramie = [STOL, 0.34, 0.5].map(x => ({x, z: 0, nx: 0, nz: 1}))
    for (let i = 0; i < (uklad === 'krzyz' ? 4 : 3); i++) {
      const line = obroc(ramie, i)
      pas(line, PAS, false, 0.5 + STOL, 1)
      pas(line, -PAS, true, 0.5 + STOL, 1)
    }
    return out
  }
  const line = uklad === 'zakret' ? zakret() : uklad === 'koniec' ? prosta(-0.19) : prosta()
  const od = uklad === 'koniec' ? 0.31 : 0
  pas(line, PAS, false, od)
  pas(line, -PAS, true, od)
  return out
}
