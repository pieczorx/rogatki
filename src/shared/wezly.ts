import {bit, type Dir, DX, DY, hasDir, isDiagonal, opposite, type Point, SIDES, tileKey, turn} from './geo.ts'
import type {TrackError} from './rail.ts'
import {WIADUKT_LIST} from './catalog/wiadukty.ts'
import {
  kierunekPlacu,
  liniaPasa,
  miedzyWyspami,
  MYTO,
  naPlacu,
  osPasa,
  plac,
  type PlacMyta,
  skrajPlacu,
  SZLABAN,
  zPlacu
} from './myto.ts'
import type {Myto} from './oplaty.ts'
import {ROADS, roadType} from './drogi.ts'
import {odOsi} from './pierwszenstwo.ts'
import {
  BOK,
  type Brama,
  czytaj,
  kat,
  lagodnie,
  type Linia,
  naLinii,
  type Odcinek,
  odcinek,
  PAS,
  type PasyView,
  type Plyta,
  polacz,
  polaczone,
  type Port,
  type Przeciecie,
  type Ramie,
  przeciecia,
  type Przekroj,
  PRZEKROJE,
  przekroj,
  ramiona,
  Rysik,
  rzut,
  type Skret,
  styk,
  zgraj
} from './pasy.ts'
import {szerokaRura, type TunelView} from './tunele.ts'
import {polaWiaduktu, type Wiadukt, wysokosc} from './wiadukty.ts'

// Ronda, estakady i węzły. Każdy jest rysunkiem z tych samych linii co zwykłe pasy, tylko że linie mają też wysokość.
// Opis i dodawanie nowych: docs/DROGI.md

/** Rondo albo węzeł na mapie */
export interface Wezel {
  id: number
  type: string
  /** Lewy górny róg pola pod całością */
  x: number
  y: number
  /** Obrót co 90° zgodnie z zegarem */
  turn: number
  /** Długość estakady w polach; reszta typów ma stałą */
  n: number
  /** Przekrój estakady; reszta typów ma stały */
  przekroj: number
  /** Nawierzchnia */
  kind: number
  owner: number
  /** Jezdnia na wiadukcie, który stoi na stoku: poziom gruntu pod oboma końcami */
  z?: readonly [number, number]
  /** Cennik bramek na autostradzie */
  myto?: Myto
}

/** Tyle nad ziemią biegnie poziom węzła: pod spodem zmieści się autobus */
export const PIETRO = 0.76
/** Estakada wznosi się wyżej, żeby pod nią przeszedł pociąg razem z drutem */
export const WYSOKO = 1.26
/** Najniższa jezdnia, pod którą da się przejechać */
export const PRZESWIT = 0.62
/** Tyle miejsca nad sobą chce pociąg pod drutem */
export const NAD_TOREM = 1.12
/** Pół pasa razem z marginesem */
const BRZEG = 0.16

// --- Szkic: linie w układzie węzła ---

interface Styk {
  x: number
  y: number
  z: number
  a: number
}
export interface PasSzkicu {
  od: number
  do: number
  linia: Linia
  krzyz?: boolean
  /** Styki, na których ma się pierwszeństwo przed tym pasem */
  ustap?: number[]
  krag?: boolean
  slaby?: boolean
  /** Przejazd z pasa na pas: jedzie się nim, ale nikt go nie maluje */
  zmiana?: boolean
  /** Zaczyna się za szlabanem */
  bramka?: boolean
  /** Numer pasa w przekroju `trasa`; -1 to łącznica */
  nr: number
  trasa?: Przekroj
}
export interface Filar {
  x: number
  y: number
  z: number
  a: number
  /** Pół szerokości głowicy */
  half: number
}
export interface Szkic {
  w: number
  h: number
  styki: Styk[]
  pasy: PasSzkicu[]
  porty: Port[]
  filary: Filar[]
  /** Pola, na których jezdnia leży na ziemi albo za nisko, żeby pod nią przejechać */
  ziemia: Point[]
  /** Pola, nad którymi coś wisi, i na jakiej najmniejszej wysokości */
  nad: (Point & {z: number})[]
  /** Pola wyspy: wolne, można na nich coś postawić */
  wyspa: Point[]
  /** Osie dróg na wprost, do rysunku całego przekroju naraz */
  osie: {p: Przekroj; linia: Linia}[]
  /** Środki rond i promień ich wewnętrznego pasa */
  kola: {x: number; y: number; z: number; r: number}[]
}

type Z = (s: number) => number

/** Rysuje węzeł w układzie, w którym środek ma współrzędne (0, 0), a północ jest u góry */
class Kreslarz {
  readonly w: number
  readonly h: number
  readonly styki: Styk[] = []
  readonly pasy: PasSzkicu[] = []
  readonly porty: Port[] = []
  readonly filary: Filar[] = []
  readonly kola: Szkic['kola'] = []
  readonly #trasy: Trasa[] = []

  constructor(w: number, h: number) {
    this.w = w
    this.h = h
  }

  styk(x: number, y: number, a: number, z = 0): number {
    const at = this.styki.findIndex(s => Math.abs(s.x - x) + Math.abs(s.y - y) + Math.abs(s.z - z) < 0.004 && Math.cos(s.a - a) > 0.99)
    return at >= 0 ? at : this.styki.push({x, y, z, a}) - 1
  }

  pas(od: number, to: number, linia: Linia, o: Partial<PasSzkicu> = {}): void {
    this.pasy.push({od, do: to, linia, nr: -1, ...o})
  }

  /** Droga na wprost przez węzeł. `c` to przesunięcie osi w prawo od środka, `z` wysokość w odległości `s` od środka. */
  trasa(p: Przekroj, d: Dir, z: Z = () => 0, o: {c?: number; od?: number; do?: number; filary?: boolean} = {}): Trasa {
    const long = DX[d] ? this.w / 2 : this.h / 2
    const t = new Trasa(this, p, d, z, o.c ?? 0, o.od ?? -long, o.do ?? long, o.filary ?? true)
    this.#trasy.push(t)
    if (o.od === undefined) this.port(opposite(d), p.wide, -(o.c ?? 0))
    if (o.do === undefined) this.port(d, p.wide, o.c ?? 0)
    return t
  }

  /** Port na krawędzi `d`, `wide` pól szeroki, środkiem przesunięty o `c` w prawo, patrząc na zewnątrz */
  port(d: Dir, wide: number, c = 0): void {
    const r = turn(d, 2)
    const [mx, my] = [(DX[d] * this.w) / 2 + DX[r] * c, (DY[d] * this.h) / 2 + DY[r] * c]
    const along = d === 0 || d === 4
    this.porty.push({
      d,
      wide,
      x: Math.round(along ? mx - wide / 2 + this.w / 2 : d === 2 ? this.w - 1 : 0),
      y: Math.round(along ? (d === 4 ? this.h - 1 : 0) : my - wide / 2 + this.h / 2)
    })
  }

  /** Gładka łącznica między dwoma stykami przez podane punkty (x, y, wysokość) */
  lacznica(
    od: number,
    to: number,
    przez: readonly (readonly [number, number, number])[] = [],
    o: Partial<PasSzkicu> = {},
    filary = true
  ): void {
    const linia = splajn(this.styki[od]!, this.styki[to]!, przez)
    this.pas(od, to, linia, o)
    if (filary) this.podeprzyj(linia)
  }

  /** Łuk o stałym promieniu od styku; `by` w stopniach, dodatni w prawo. Musi trafić w styk `to`. */
  luk(od: number, to: number, r: number, by: number, o: Partial<PasSzkicu> = {}): void {
    const [a, b] = [this.styki[od]!, this.styki[to]!]
    const linia = new Rysik(a.x, a.y, a.a, a.z).luk(r, (by * Math.PI) / 180, b.z).linia()
    this.pas(od, to, linia, o)
    this.podeprzyj(linia)
  }

  podeprzyj(l: Linia, half = 0.16, step = 1.9): void {
    for (let s = step / 2; s < l.long; s += step) {
      const p = punkt(l, s)
      if (p.z > 0.5) this.filary.push({...p, half})
    }
  }

  gotowe(wyspa: Point[] = []): Szkic {
    for (const t of this.#trasy) t.potnij()
    const [w, h] = [this.w, this.h]
    const move = <T extends Point>(q: T): T => ({...q, x: q.x + w / 2, y: q.y + h / 2})
    const pasy = this.pasy.map(k => ({...k, linia: przenies(k.linia, w / 2, h / 2)}))
    return {
      w,
      h,
      styki: this.styki.map(move),
      pasy,
      porty: this.porty,
      filary: this.filary.map(move),
      wyspa,
      osie: this.#trasy.map(t => ({p: t.p, linia: przenies(t.os(), w / 2, h / 2)})),
      kola: this.kola.map(move),
      ...slad(pasy, w, h, wyspa)
    }
  }
}

const punkt = (l: Linia, s: number): Styk => {
  const q = naLinii(l, s, {x: 0, y: 0, z: 0, angle: 0})
  return {x: q.x, y: q.y, z: q.z, a: q.angle}
}
export const przenies = (l: Linia, dx: number, dy: number): Linia => ({
  ...l,
  p: l.p.map((v, i) => (i % 4 === 0 ? v + dx : i % 4 === 1 ? v + dy : v))
})

/** Droga na wprost, od której odchodzą łącznice. Tnie się sama tam, gdzie ktoś poprosił o styk. */
class Trasa {
  readonly #k: Kreslarz
  readonly p: Przekroj
  readonly d: Dir
  readonly #z: Z
  readonly #c: number
  readonly #od: number
  readonly #do: number
  readonly #ciecia: Set<number>[]

  constructor(k: Kreslarz, p: Przekroj, d: Dir, z: Z, c: number, od: number, to: number, filary: boolean) {
    this.#k = k
    this.p = p
    this.d = d
    this.#z = z
    this.#c = c
    this.#od = od
    this.#do = to
    this.#ciecia = p.pasy.map(() => new Set([od, to]))
    if (filary)
      for (let s = od + 1; s < to; s += 2) {
        const r = turn(d, 2)
        if (z(s) > 0.5) k.filary.push({x: DX[d] * s + DX[r] * c, y: DY[d] * s + DY[r] * c, z: z(s), a: kat(d), half: p.half - 0.12})
      }
  }

  /** Styk na pasie `nr` w miejscu `s` wzdłuż kierunku drogi */
  na(nr: number, s: number): number {
    this.#ciecia[nr]!.add(s)
    const q = this.p.pasy[nr]!
    const r = turn(this.d, 2)
    const o = this.#c + q.at - this.p.wide / 2
    return this.#k.styk(DX[this.d] * s + DX[r] * o, DY[this.d] * s + DY[r] * o, kat(q.way > 0 ? this.d : opposite(this.d)), this.#z(s))
  }

  os(): Linia {
    const n = Math.round((this.#do - this.#od) / 0.25)
    const r = turn(this.d, 2)
    const s = Array.from({length: n + 1}, (_, i) => ((this.#do - this.#od) * i) / n)
    const at = (l: number): number[] => {
      const f = this.#od + l
      return [DX[this.d] * f + DX[r] * this.#c, DY[this.d] * f + DY[r] * this.#c, this.#z(f), kat(this.d)]
    }
    return {p: s.flatMap(at), s, long: this.#do - this.#od}
  }

  potnij(): void {
    this.p.pasy.forEach((q, nr) => {
      const list = [...this.#ciecia[nr]!].toSorted((a, b) => (a - b) * q.way)
      for (let i = 1; i < list.length; i++) {
        const [a, b] = [list[i - 1]!, list[i]!]
        const [od, to] = [this.na(nr, a), this.na(nr, b)]
        const p: number[] = []
        const s: number[] = [0]
        const n = Math.max(1, Math.ceil(Math.abs(b - a) / 0.4))
        const [m, l] = [this.#k.styki[od]!, this.#k.styki[to]!]
        for (let j = 0; j <= n; j++) {
          const t = j / n
          p.push(m.x + (l.x - m.x) * t, m.y + (l.y - m.y) * t, this.#z(a + (b - a) * t), m.a)
          if (j) s.push(Math.abs(b - a) * t)
        }
        // Płaski kawałek nie potrzebuje punktów pośrednich
        const flat = p.every((v, k) => k % 4 !== 2 || Math.abs(v - p[2]!) < 1e-4)
        this.#k.pas(
          od,
          to,
          flat ? {p: [...p.slice(0, 4), ...p.slice(-4)], s: [0, Math.abs(b - a)], long: Math.abs(b - a)} : {p, s, long: s.at(-1)!},
          {nr, trasa: this.p}
        )
      }
    })
  }
}

/** Krzywa przez punkty, która zaczyna się i kończy w kierunku styków. Wysokość idzie łagodnie, bez garbów. */
function splajn(a: Styk, b: Styk, przez: readonly (readonly [number, number, number])[]): Linia {
  const pts = [[a.x, a.y, a.z] as const, ...przez, [b.x, b.y, b.z] as const]
  const far = pts.slice(1).map((q, i) => Math.hypot(q[0] - pts[i]![0], q[1] - pts[i]![1]))
  const n = pts.length
  const tan = pts.map((_, i): [number, number, number] => {
    if (i === 0) return [Math.cos(a.a), Math.sin(a.a), 0]
    if (i === n - 1) return [Math.cos(b.a), Math.sin(b.a), 0]
    const [p, q] = [pts[i - 1]!, pts[i + 1]!]
    const [d0, d1] = [far[i - 1]!, far[i]!]
    const l = d0 + d1
    // Nachylenie w punkcie pośrednim: płasko, jeśli to szczyt albo dołek
    const [z0, z1] = [(pts[i]![2] - p[2]) / d0, (q[2] - pts[i]![2]) / d1]
    return [(q[0] - p[0]) / l, (q[1] - p[1]) / l, z0 * z1 <= 0 ? 0 : (2 * z0 * z1) / (z0 + z1)]
  })
  const p: number[] = []
  const s: number[] = [0]
  let angle = a.a
  for (let i = 0; i < n - 1; i++) {
    const [u, v, du, dv, l] = [pts[i]!, pts[i + 1]!, tan[i]!, tan[i + 1]!, far[i]!]
    const m = Math.max(4, Math.ceil(l / 0.14))
    // Przy mocnym skręcie cięciwa jest krótsza niż droga, więc styczne muszą być dłuższe
    const cos = du[0] * dv[0] + du[1] * dv[1]
    const k = l * (1 + 0.18 * (1 - cos))
    for (let j = i ? 1 : 0; j <= m; j++) {
      const t = j / m
      const [h0, h1, h2, h3] = [2 * t ** 3 - 3 * t * t + 1, t ** 3 - 2 * t * t + t, -2 * t ** 3 + 3 * t * t, t ** 3 - t * t]
      const [e0, e1, e2, e3] = [6 * t * t - 6 * t, 3 * t * t - 4 * t + 1, -6 * t * t + 6 * t, 3 * t * t - 2 * t]
      const at = (c: 0 | 1): number => h0 * u[c] + h1 * du[c] * k + h2 * v[c] + h3 * dv[c] * k
      const by = (c: 0 | 1): number => e0 * u[c] + e1 * du[c] * k + e2 * v[c] + e3 * dv[c] * k
      const z = h0 * u[2] + h1 * du[2] * l + h2 * v[2] + h3 * dv[2] * l
      const [x, y] = [at(0), at(1)]
      let d = Math.atan2(by(1), by(0)) - angle
      d -= Math.round(d / (Math.PI * 2)) * Math.PI * 2
      angle += d
      if (p.length) s.push(s.at(-1)! + Math.hypot(x - p.at(-4)!, y - p.at(-3)!))
      p.push(x, y, Math.max(0, z), angle)
    }
  }
  return {p, s, long: s.at(-1)!}
}

/** Które pola zajmuje jezdnia na ziemi, a nad którymi tylko przechodzi */
function slad(pasy: readonly PasSzkicu[], w: number, h: number, wyspa: readonly Point[]): Pick<Szkic, 'ziemia' | 'nad'> {
  const low = new Map<number, Point>()
  const over = new Map<number, Point & {z: number}>()
  for (const {linia: l} of pasy) {
    const n = Math.ceil(l.long / 0.12)
    for (let i = 0; i <= n; i++) {
      const {x, y, z, a} = punkt(l, (l.long * i) / n)
      for (const side of [-BRZEG - 0.06, 0, BRZEG + 0.06]) {
        const [tx, ty] = [Math.floor(x - Math.sin(a) * side), Math.floor(y + Math.cos(a) * side)]
        if (tx < 0 || ty < 0 || tx >= w || ty >= h) continue
        const key = ty * w + tx
        if (z < PRZESWIT) low.set(key, {x: tx, y: ty})
        else {
          const old = over.get(key)
          if (!old || z < old.z) over.set(key, {x: tx, y: ty, z})
        }
      }
    }
  }
  for (const q of wyspa) low.delete(q.y * w + q.x)
  return {ziemia: [...low.values()], nad: [...over.values()]}
}

// --- Rondo ---

interface RamieRonda {
  /** Kąt, pod którym ramię odchodzi od środka */
  a: number
  /** Styki wjazdów i wyjazdów, oba od prawej strony jadącego */
  wjazdy: number[]
  wyjazdy: number[]
}
interface PasyRonda {
  /** Promienie pasów od zewnątrz */
  r: number[]
  /** Z zewnętrznego pasa trzeba zjechać najbliższym zjazdem */
  turbina?: boolean
  z?: number
  /** Ile łuku zabiera wjazd: mniej znaczy ostrzej */
  luz?: number
}

/** Kierunek jazdy po rondzie w punkcie o danym kącie: odwrotnie do ruchu wskazówek zegara */
const wzdluz = (a: number): number => a - Math.PI / 2

function spirala(cx: number, cy: number, r0: number, a0: number, r1: number, a1: number, z: number): Linia {
  const n = Math.max(3, Math.ceil(((a0 - a1) * Math.max(r0, r1)) / 0.16))
  const p: number[] = []
  const s: number[] = [0]
  for (let i = 0; i <= n; i++) {
    const t = i / n
    const [a, r] = [a0 + (a1 - a0) * t, r0 + (r1 - r0) * lagodnie(t)]
    const [x, y] = [cx + Math.cos(a) * r, cy + Math.sin(a) * r]
    if (i) s.push(s.at(-1)! + Math.hypot(x - p.at(-4)!, y - p.at(-3)!))
    const lean = Math.atan(((r1 - r0) * 6 * t * (1 - t)) / ((a0 - a1) * r))
    p.push(x, y, z, wzdluz(a) + lean)
  }
  return {p, s, long: s.at(-1)!}
}

/** Rondo o środku (cx, cy). Wjazdy i wyjazdy to styki, które już są na rysunku. */
function rondo(k: Kreslarz, cx: number, cy: number, arms: readonly RamieRonda[], o: PasyRonda): void {
  const {r, z = 0} = o
  k.kola.push({x: cx, y: cy, z, r: r.at(-1)!})
  const list = arms.toSorted((a, b) => b.a - a.a)
  interface Styczna {
    /** Kąt, pod którym łuk dotyka pasa ronda, najbliższy kątowi ramienia */
    a: number
    by: number
    radius: number
    /** Odległość od początku łuku do środka ronda, wzdłuż jazdy, i odległość samego styku */
    y0: number
    far: number
  }
  /** Łuk w prawo, który z prostej wchodzi gładko na okrąg `j` albo z niego schodzi */
  const styczna = (arm: RamieRonda, s: Styk, j: number, wjazd: boolean): Styczna => {
    const [hx, hy] = [Math.cos(s.a), Math.sin(s.a)]
    const [dx, dy] = [s.x - cx, s.y - cy]
    const off = dy * hx - dx * hy
    const far = (wjazd ? -1 : 1) * (dx * hx + dy * hy)
    const want = Math.min(far - 0.02, r[j]! * 1.02 + (o.luz ?? 0.6))
    const radius = Math.max(0.12, (want * want - r[j]! ** 2 + off * off) / (2 * (r[j]! - off)))
    const y0 = Math.sqrt(Math.max(0, (radius + r[j]!) ** 2 - (off + radius) ** 2))
    const by = Math.atan2(y0, off + radius)
    const a = s.a + Math.PI / 2 + (wjazd ? by : -by)
    return {a: a - Math.round((a - arm.a) / (Math.PI * 2)) * Math.PI * 2, by, radius, y0, far}
  }
  const naPasie = (a: number, j: number): number => k.styk(cx + Math.cos(a) * r[j]!, cy + Math.sin(a) * r[j]!, wzdluz(a), z)
  // Prawy pas wjeżdża na zewnętrzny, a kto ma dalej, ten na wewnętrzny
  const dokad = (arm: RamieRonda, m: number): number[] =>
    r.length === 1 ? [0] : arm.wjazdy.length === 1 ? r.map((_, j) => j) : [Math.min(m, r.length - 1)]
  // Zjeżdża się z zewnętrznego, a na turbinowym lewym pasem także z wewnętrznego
  const skad = (arm: RamieRonda, m: number): number => (o.turbina && arm.wyjazdy.length > 1 ? Math.min(m, r.length - 1) : 0)
  const wezly = list.map(arm => ({
    wloty: arm.wjazdy.flatMap((s, m) => dokad(arm, m).map(j => ({s, j, t: styczna(arm, k.styki[s]!, j, true)}))),
    wyloty: arm.wyjazdy.map((s, m) => ({s, j: skad(arm, m), t: styczna(arm, k.styki[s]!, skad(arm, m), false)}))
  }))
  /** Na każdym pasie jedno miejsce, w którym kończą się wjazdy z ramienia, i jedno, w którym zaczynają się zjazdy */
  const wlot = list.map((arm, i) => r.map((_, j) => Math.min(arm.a - 0.35, ...wezly[i]!.wloty.filter(q => q.j === j).map(q => q.t.a))))
  const wylot = list.map((arm, i) => r.map((_, j) => Math.max(arm.a + 0.35, ...wezly[i]!.wyloty.filter(q => q.j === j).map(q => q.t.a))))
  const pierscien = (j0: number, a0: number, j1: number, a1: number, extra: Partial<PasSzkicu> = {}): void =>
    k.pas(naPasie(a0, j0), naPasie(a1, j1), spirala(cx, cy, r[j0]!, a0, r[j1]!, a1, z), extra)
  list.forEach((arm, i) => {
    const next = (i + 1) % list.length
    const lap = next <= i ? Math.PI * 2 : 0
    for (const {s, j, t} of wezly[i]!.wloty) {
      const at = k.styki[s]!
      const linia = new Rysik(at.x, at.y, at.a, at.z)
        .prosto(t.far - t.y0, z)
        .luk(t.radius, t.by, z)
        .linia()
      k.pas(s, naPasie(t.a, j), linia, {ustap: wlot[i]!.slice(0, j + 1).map((a, m) => naPasie(a, m))})
      if (t.a - wlot[i]![j]! > 0.004) pierscien(j, t.a, j, wlot[i]![j]!)
    }
    for (const {s, j, t} of wezly[i]!.wyloty) {
      if (wylot[i]![j]! - t.a > 0.004) pierscien(j, wylot[i]![j]!, j, t.a)
      const linia = new Rysik(cx + Math.cos(t.a) * r[j]!, cy + Math.sin(t.a) * r[j]!, wzdluz(t.a), z)
        .luk(t.radius, t.by, z)
        .prosto(t.far - t.y0, k.styki[s]!.z)
        .linia()
      k.pas(naPasie(t.a, j), s, linia)
    }
    for (let j = 0; j < r.length; j++) {
      const [x, e, to] = [wylot[i]![j]!, wlot[i]![j]!, wylot[next]![j]! - lap]
      // Za ramieniem dalej dookoła; z zewnętrznego pasa turbiny trzeba już było zjechać
      if (!o.turbina || j > 0 || !arm.wyjazdy.length) pierscien(j, x, j, e, {krag: true})
      if (o.turbina && j > 0) pierscien(j, x, j - 1, wlot[i]![j - 1]!, {krag: true, zmiana: true})
      pierscien(j, e, j, to)
      // Z wewnętrznego na zewnętrzny, żeby zdążyć na zjazd
      if (j > 0 && !o.turbina) pierscien(j, e, j - 1, wylot[next]![j - 1]! - lap, {zmiana: true})
    }
  })
}

// --- Katalog ---

export type GrupaWezla = 'rondo' | 'estakada' | 'wezel' | 'myto'
export interface TypWezla {
  id: string
  name: string
  joke: string
  grupa: GrupaWezla
  level: number
  /** Bok w polach przed obrotem; estakada ma długość według gracza */
  w: number
  h: number
  /** Ronda: promienie pasów i ile pól wyspy zostaje wolnych */
  rondo?: PasyRonda & {wyspa: readonly [number, number][]}
  /** Najgorsza nawierzchnia, na jakiej da się to zbudować */
  roads: readonly string[]
  /** Dopłata za projekt, rzeźby i tych, którzy stoją i patrzą */
  extra: number
  /** Rodzaj wiaduktu, na którym leży ta jezdnia. Takiego typu nie ma na liście do budowy: powstaje sam z drogi. */
  wiadukt?: string
  rysuj?: (n: number, p: Przekroj, z?: Wezel['z']) => Szkic
}

const PO = (key: string): Przekroj => PRZEKROJE.find(p => p.key === key)!
const SZYBKA = PO('2+2-bariera')
/** Zwykła droga 1+1 jako przekrój, żeby dało się ją poprowadzić przez węzeł */
const ZWYKLA: Przekroj = {
  ...PO('jedno'),
  id: 0,
  key: '1+1',
  name: 'Zwykła droga',
  znak: '1+1',
  pasy: [
    {at: 0.5 - BOK, way: -1, rodzaj: 'auto'},
    {at: 0.5 + BOK, way: 1, rodzaj: 'auto'}
  ],
  half: 0.29
}
export const przekrojWezla = (id: number): Przekroj | undefined => (id ? przekroj(id) : ZWYKLA)

/** Most: płasko na wysokości `top` do odległości `c` od środka, a potem zjazd na długości `l` */
const garb =
  (top: number, c: number, l: number): Z =>
  s =>
    top * (1 - lagodnie(Math.min(1, Math.max(0, (Math.abs(s) - c) / l))))

const E = 0
const S = Math.PI / 2
const W = Math.PI
const N = -Math.PI / 2

/** Skrzyżowanie na ziemi w środku węzła: każdy wlot z każdym wylotem, poza zawracaniem */
function skrzyzuj(k: Kreslarz, wloty: readonly number[], wyloty: readonly number[], slabe: ReadonlySet<number> = new Set()): void {
  const dir = (a: number): Dir => (((((Math.round(a / (Math.PI / 2)) + 1) % 4) + 4) % 4) * 2) as Dir
  for (const i of wloty)
    for (const o of wyloty) {
      const [a, b] = [k.styki[i]!, k.styki[o]!]
      const [da, db] = [dir(a.a), dir(b.a)]
      if (db === opposite(da)) continue
      const l = polacz({x: a.x, y: a.y, d: da}, {x: b.x, y: b.y, d: db})
      k.pas(i, o, a.z ? {...l, p: l.p.map((v, m) => (m % 4 === 2 ? a.z : v))} : l, {krzyz: true, ...(slabe.has(i) && {slaby: true})})
    }
}

/** Dwie szybkie drogi, z których wschód-zachód idzie górą, i zjazdy w prawo na wszystkie cztery strony */
function krzyzak(w: number, z: Z, P: number, kolano: readonly [number, number]): {k: Kreslarz; a: Trasa; b: Trasa; ost: number} {
  const k = new Kreslarz(w, w)
  const p = SZYBKA
  const a = k.trasa(p, 2, z)
  const b = k.trasa(p, 4)
  const ost = p.pasy.length - 1
  // Prawoskręty: z jezdni na wschód na południe i tak dalej dookoła
  const [u, v] = kolano
  const przez = (x: 1 | -1, y: 1 | -1, najpierwX: boolean): [number, number, number][] => {
    const list: [number, number, number][] = [
      [u * x, v * y, 0],
      [v * x, u * y, 0]
    ]
    return najpierwX ? list : list.reverse()
  }
  k.lacznica(a.na(ost, -P), b.na(ost, P), przez(-1, 1, true))
  k.lacznica(b.na(ost, -P), a.na(0, -P), przez(-1, -1, false))
  k.lacznica(a.na(0, P), b.na(0, -P), przez(1, -1, true))
  k.lacznica(b.na(0, P), a.na(ost, P), przez(1, 1, false))
  return {k, a, b, ost}
}

/** Ślimaki koniczyny: w lewo jedzie się trzy razy w prawo */
function slimaki(k: Kreslarz, a: Trasa, b: Trasa, r: number, ost: number): void {
  const o = a.p.pasy[ost]!.at - a.p.wide / 2
  const t = o + r
  k.luk(a.na(ost, t), b.na(0, t), r, 270)
  k.luk(b.na(0, -t), a.na(0, t), r, 270)
  k.luk(a.na(0, -t), b.na(ost, -t), r, 270)
  k.luk(b.na(ost, t), a.na(ost, -t), r, 270)
}

function koniczyna(): Szkic {
  const {k, a, b, ost} = krzyzak(16, garb(PIETRO, 3, 3.2), 7.6, [5.9, 1.3])
  slimaki(k, a, b, 1.3, ost)
  return k.gotowe()
}

function diament(): Szkic {
  const k = new Kreslarz(15, 8)
  const a = k.trasa(SZYBKA, 2, garb(PIETRO, 1.1, 3.2))
  const J = 1.75
  // Droga poprzeczna: trzy kawałki między dwoma skrzyżowaniami
  const os = (y0: number, y1: number): void => {
    for (const side of [1, -1]) {
      const [from, to] = side > 0 ? [Math.max(y0, y1), Math.min(y0, y1)] : [Math.min(y0, y1), Math.max(y0, y1)]
      const [p, q] = [k.styk(side * BOK, from, side > 0 ? N : S), k.styk(side * BOK, to, side > 0 ? N : S)]
      k.pas(p, q, new Rysik(side * BOK, from, side > 0 ? N : S).prosto(Math.abs(to - from)).linia())
    }
  }
  os(4, J + 0.5)
  os(J - 0.5, -J + 0.5)
  os(-J - 0.5, -4)
  k.port(0, 1)
  k.port(4, 1)
  for (const m of [1, -1]) {
    const [y, on, off] = [m * J, m > 0 ? 3 : 0, m > 0 ? E : W]
    // Zjazd dochodzi z lewej strony jadącego dołem, wjazd odchodzi po drugiej
    const wlot = k.styk(-m * 0.5, y, off)
    const wylot = k.styk(m * 0.5, y, off)
    k.lacznica(a.na(on, -m * 6.6), wlot, [[-m * 2.6, y + m * 0.02, 0]])
    k.lacznica(wylot, a.na(on, m * 6.6), [[m * 2.6, y + m * 0.02, 0]])
    skrzyzuj(
      k,
      [wlot, k.styk(BOK, y + 0.5, N), k.styk(-BOK, y - 0.5, S)],
      [wylot, k.styk(BOK, y - 0.5, N), k.styk(-BOK, y + 0.5, S)],
      new Set([wlot])
    )
  }
  return k.gotowe()
}

function polkoniczyna(): Szkic {
  const k = new Kreslarz(15, 14)
  const a = k.trasa(SZYBKA, 2, garb(PIETRO, 2.5, 3.2))
  const b = k.trasa(ZWYKLA, 4, undefined, {od: -4.7, do: 4.7})
  const r = 1.3
  const [o, u] = [0.505, BOK]
  // Kto wjeżdża z bocznej w lewo, ten kręci ślimaka; kto zjeżdża, staje przed skrzyżowaniem
  k.luk(b.na(0, -(o + r)), a.na(0, u + r), r, 270)
  k.luk(b.na(1, o + r), a.na(3, -(u + r)), r, 270)
  for (const m of [1, -1]) {
    const y = m * 5.2
    const wlot = k.styk(-m * 0.5, y, m > 0 ? E : W)
    k.lacznica(a.na(m > 0 ? 3 : 0, -m * 6.4), wlot, [[-m * 3.6, m * 4.3, 0]])
    // Boczna: przez skrzyżowanie prosto i dalej do granicy
    const [dolIn, dolOut] = [k.styk(BOK, y + 0.5, N), k.styk(-BOK, y + 0.5, S)]
    const [goraIn, goraOut] = [k.styk(-BOK, y - 0.5, S), k.styk(BOK, y - 0.5, N)]
    skrzyzuj(k, [wlot, dolIn, goraIn], [dolOut, goraOut], new Set([wlot]))
    const edge = m * 7
    const far = 1.3
    if (m > 0) {
      k.pas(k.styk(BOK, edge, N), dolIn, new Rysik(BOK, edge, N).prosto(far).linia())
      k.pas(dolOut, k.styk(-BOK, edge, S), new Rysik(-BOK, y + 0.5, S).prosto(far).linia())
    } else {
      k.pas(k.styk(-BOK, edge, S), goraIn, new Rysik(-BOK, edge, S).prosto(far).linia())
      k.pas(goraOut, k.styk(BOK, edge, N), new Rysik(BOK, y - 0.5, N).prosto(far).linia())
    }
  }
  k.port(0, 1)
  k.port(4, 1)
  // Zjazdy z bocznej w prawo prosto na szybką
  k.lacznica(b.na(0, 3.9), a.na(3, 7.2), [
    [2.5, 1.9, 0],
    [5.4, 1.35, 0]
  ])
  k.lacznica(b.na(1, -3.9), a.na(0, -7.2), [
    [-2.5, -1.9, 0],
    [-5.4, -1.35, 0]
  ])
  return k.gotowe()
}

function trabka(): Szkic {
  const k = new Kreslarz(16, 14)
  // Szybka biegnie trzy pola poniżej środka, bo cała zabawa jest nad nią
  const Y = 3
  const a = k.trasa(SZYBKA, 2, undefined, {c: Y})
  const b = k.trasa(SZYBKA, 4, s => PIETRO * (1 - lagodnie(Math.min(1, Math.max(0, (s - Y - 1.05) / 2)))), {od: Y - 1.1})
  const r = 1.45
  const [x0, y0] = [-0.215 - r, Y - 0.505 - r]
  // Z zachodniej jezdni w lewo: ślimak w prawo i górą na południe
  const top = k.styk(x0 + r, y0, S, PIETRO)
  k.luk(a.na(0, x0), top, r, 270)
  k.lacznica(top, b.na(2, Y - 1.1), [])
  k.pas(k.styk(-0.505, y0, S, PIETRO), b.na(3, Y - 1.1), new Rysik(-0.505, y0, S, PIETRO).prosto(Y - 1.1 - y0).linia())
  k.pasy.pop()
  // Z południa na zachód: górą, dookoła ślimaka i w dół
  for (const nr of [1, 0]) {
    const from = b.na(nr, Y - 1.1)
    const {x, y} = k.styki[from]!
    const pen = new Rysik(x, y, N, PIETRO).prosto(y - y0).luk(x - x0, (-140 * Math.PI) / 180, PIETRO * 0.5)
    const pol = k.styk(pen.x, pen.y, pen.angle, pen.z)
    k.pas(from, pol, pen.linia())
    k.podeprzyj(pen.linia())
    k.lacznica(pol, a.na(0, nr === 0 ? -6.9 : -5.4))
  }
  // I dwa zwykłe prawoskręty
  k.lacznica(a.na(3, -7.2), b.na(3, 6.9), [
    [-3.2, 4.3, 0],
    [-1.25, 5.4, 0]
  ])
  k.lacznica(b.na(0, 6.9), a.na(3, 7.2), [
    [1.25, 5.4, 0],
    [3.2, 4.3, 0]
  ])
  // Prawa jezdnia na południe zaczyna się dopiero od tego prawoskrętu
  return bezSlepych(k.gotowe())
}

/** Usuwa kawałki pasów, na które nikt nie może wjechać */
function bezSlepych(s: Szkic): Szkic {
  let {pasy} = s
  const naBrzegu = (i: number): boolean => {
    const q = s.styki[i]!
    return q.x < 0.01 || q.y < 0.01 || q.x > s.w - 0.01 || q.y > s.h - 0.01
  }
  for (let again = true; again;) {
    const to = new Set(pasy.map(p => p.do))
    const od = new Set(pasy.map(p => p.od))
    const left = pasy.filter(p => (to.has(p.od) || naBrzegu(p.od)) && (od.has(p.do) || naBrzegu(p.do)))
    again = left.length < pasy.length
    pasy = left
  }
  return {...s, pasy, ...slad(pasy, s.w, s.h, s.wyspa)}
}

function turbina(): Szkic {
  const {k, a, b, ost} = krzyzak(22, garb(PIETRO, 6.4, 3), 10.4, [8.4, 1.5])
  const [P, r1, r2, r3] = [6.6, 4.5, 3.2, 1.9]
  const H = PIETRO
  // Ze wschodniej na północ: nad południową nitką, potem pod wschodnią
  k.lacznica(a.na(ost, -P), b.na(0, -r3), [
    [-3, 3, H],
    [0, r1, H],
    [2.6, 2.7, H * 0.45],
    [r2, 0, 0]
  ])
  k.lacznica(a.na(0, P), b.na(ost, r3), [
    [3, -3, H],
    [0, -r1, H],
    [-2.6, -2.7, H * 0.45],
    [-r2, 0, 0]
  ])
  // Z południowej na wschód: pod zachodnią nitką, potem nad południową
  k.lacznica(b.na(ost, -P), a.na(ost, r3), [
    [-3, -3, 0],
    [-r1, 0, 0],
    [-2.7, 2.6, H * 0.6],
    [0, r2, H]
  ])
  k.lacznica(b.na(0, P), a.na(0, -r3), [
    [3, 3, 0],
    [r1, 0, 0],
    [2.7, -2.6, H * 0.6],
    [0, -r2, H]
  ])
  return k.gotowe()
}

/** Lewoskręty prosto nad środkiem, każda para na własnym piętrze */
function pietra(k: Kreslarz, a: Trasa, b: Trasa, ost: number, P: number): void {
  const [h1, h2] = [PIETRO * 2, PIETRO * 2.9]
  const [q, u, v] = [0.35, 3.3, 1.4]
  // Najpierw w bok, potem w górę: inaczej mur łącznicy stanąłby na prawym pasie
  const zjazd = P - 2.1
  /** Punkty lewoskrętu z zachodu na północ; pozostałe trzy to jego obroty */
  const przez = (n: number, h: number): [number, number, number][] =>
    (
      [
        [-zjazd, v, 0.02],
        [-u, v, h * 0.82],
        [-q, -q, h],
        [v, -u, h * 0.82],
        [v, -zjazd, 0.02]
      ] as [number, number, number][]
    ).map(p => {
      let [x, y] = p
      for (let i = 0; i < n; i++) [x, y] = [-y, x]
      return [x, y, p[2]]
    })
  k.lacznica(a.na(ost, -P), b.na(0, -P), przez(0, h1))
  k.lacznica(a.na(0, P), b.na(ost, P), przez(2, h1))
  k.lacznica(b.na(ost, -P), a.na(ost, P), przez(1, h2))
  k.lacznica(b.na(0, P), a.na(0, -P), przez(3, h2))
}

function spaghetti(): Szkic {
  const {k, a, b, ost} = krzyzak(24, garb(PIETRO, 1.6, 3.4), 11.4, [9.6, 1.5])
  pietra(k, a, b, ost, 9.6)
  return k.gotowe()
}

function platanina(): Szkic {
  const {k, a, b, ost} = krzyzak(26, garb(PIETRO, 3.2, 3.2), 12.4, [10.6, 1.5])
  slimaki(k, a, b, 1.5, ost)
  pietra(k, a, b, ost, 10.6)
  return k.gotowe()
}

function podEstakada(): Szkic {
  const k = new Kreslarz(19, 8)
  const a = k.trasa(SZYBKA, 2, garb(PIETRO, 3.4, 3.1))
  const [R, D] = [1.75, 2.7]
  const wrota = (o: number, y: number, d: number): number => k.styk(o, y, d)
  const arms: RamieRonda[] = []
  for (const m of [1, -1]) {
    // Droga dolna
    const [i, o] = [wrota(m * BOK, m * D, m > 0 ? N : S), wrota(-m * BOK, m * D, m > 0 ? S : N)]
    const [pi, po] = [wrota(m * BOK, m * 4, m > 0 ? N : S), wrota(-m * BOK, m * 4, m > 0 ? S : N)]
    k.pas(pi, i, new Rysik(m * BOK, m * 4, m > 0 ? N : S).prosto(4 - D).linia())
    k.pas(o, po, new Rysik(-m * BOK, m * D, m > 0 ? S : N).prosto(4 - D).linia())
    arms.push({a: m > 0 ? S : -S + Math.PI * 2, wjazdy: [i], wyjazdy: [o]})
    // Zjazd z góry i wjazd na nią
    const [zi, zo] = [wrota(-m * D, m * 0.42, m > 0 ? E : W), wrota(-m * D, -m * 0.42, m > 0 ? W : E)]
    k.lacznica(a.na(m > 0 ? 3 : 0, -m * 8.8), zi, [
      [-m * 6.6, m * 1.2, 0],
      [-m * 4.5, m * 1.2, 0]
    ])
    k.lacznica(zo, a.na(m > 0 ? 0 : 3, -m * 8.8), [
      [-m * 4.5, -m * 1.2, 0],
      [-m * 6.6, -m * 1.2, 0]
    ])
    arms.push({a: m > 0 ? Math.PI : 0, wjazdy: [zi], wyjazdy: [zo]})
  }
  k.port(0, 1)
  k.port(4, 1)
  rondo(k, 0, 0, arms, {r: [R]})
  // Filary mostu stoją na wyspie, a nie na jezdni ronda
  return k.gotowe()
}

/** Swindon: pięć małych rond ustawionych w kółko, a w środku szóste, po którym jeździ się pod prąd */
function magiczne(): Szkic {
  const k = new Kreslarz(9, 9)
  const [R, r, u] = [2.55, 0.62, 0.17]
  const at = [90 + 38, 90 - 38, 0, -90, 180].map(v => (v * Math.PI) / 180)
  const mid = at.map(a => ({x: Math.cos(a) * R, y: Math.sin(a) * R}))
  // Boczne ronda na południu trafiają w środki pól
  mid[0] = {x: -2, y: 2.05}
  mid[1] = {x: 2, y: 2.05}
  const arms: RamieRonda[][] = mid.map(() => [])
  const D = 0.98
  /** Dwa pasy między rondami: wychodzą z jednego i wchodzą do drugiego */
  const link = (i: number, j: number): void => {
    const [p, q] = [mid[i]!, mid[j]!]
    const a = Math.atan2(q.y - p.y, q.x - p.x)
    const [c, s] = [Math.cos(a), Math.sin(a)]
    const long = Math.hypot(q.x - p.x, q.y - p.y)
    const side = (from: Point, way: number): [number, number] => {
      const b = a + (way < 0 ? Math.PI : 0)
      const [x, y] = [from.x + c * way * D - Math.sin(b) * u, from.y + s * way * D + Math.cos(b) * u]
      const [m, n] = [k.styk(x, y, b), k.styk(x + c * way * (long - 2 * D), y + s * way * (long - 2 * D), b)]
      if (m !== n) k.pas(m, n, new Rysik(x, y, b).prosto(long - 2 * D).linia())
      return [m, n]
    }
    const [out, into] = side(p, 1)
    const [back, home] = side(q, -1)
    arms[i]!.push({a, wyjazdy: [out], wjazdy: [home]})
    arms[j]!.push({a: a + Math.PI, wyjazdy: [back], wjazdy: [into]})
  }
  for (const [i, j] of [
    [0, 1],
    [1, 2],
    [2, 3],
    [3, 4],
    [4, 0]
  ] as const)
    link(i, j)
  // Wyloty na cztery strony świata, z południa dwa
  const wylot = (i: number, d: Dir): void => {
    const {x, y} = mid[i]!
    const r2 = turn(d, 2)
    const far = (DX[d] ? 4.5 - x * DX[d] : 4.5 - y * DY[d]) - D
    const [ox, oy] = [x + DX[d] * D, y + DY[d] * D]
    const [px, py] = [ox + DX[r2] * u, oy + DY[r2] * u]
    const out = k.styk(px, py, kat(d))
    // Na granicy pasy muszą trafić w zwykłą drogę
    const edge = k.styk(ox + DX[d] * far + DX[r2] * BOK, oy + DY[d] * far + DY[r2] * BOK, kat(d))
    k.pas(out, edge, splajn(k.styki[out]!, k.styki[edge]!, []))
    const back = opposite(d)
    const into = k.styk(ox - DX[r2] * u, oy - DY[r2] * u, kat(back))
    const start = k.styk(ox + DX[d] * far - DX[r2] * BOK, oy + DY[d] * far - DY[r2] * BOK, kat(back))
    k.pas(start, into, splajn(k.styki[start]!, k.styki[into]!, []))
    arms[i]!.push({a: kat(d), wyjazdy: [out], wjazdy: [into]})
  }
  wylot(0, 4)
  wylot(1, 4)
  wylot(2, 2)
  wylot(3, 0)
  wylot(4, 6)
  k.port(4, 1, 2)
  k.port(4, 1, -2)
  k.port(2, 1)
  k.port(0, 1)
  k.port(6, 1)
  mid.forEach((m, i) => {
    const norm = arms[i]!.map(q => ({...q, a: ((q.a % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)}))
    rondo(k, m.x, m.y, norm, {r: [r], luz: 0.3})
  })
  return k.gotowe([{x: 4, y: 4}])
}

/** Wjazd jest na dole, a zjazd dopiero ze środka i górą. Da się wyjechać, tylko mało kto to zauważa. */
function bezWyjscia(): Szkic {
  const k = new Kreslarz(15, 15)
  const [R, r] = [3.3, 1.95]
  const H = PIETRO
  const arms: {a: number; wjazd: number; wyjazd: number}[] = []
  for (const d of SIDES) {
    const q = turn(d, 2)
    const at = (o: number, f: number): [number, number] => [DX[d] * f + DX[q] * o, DY[d] * f + DY[q] * o]
    const edge = 7.5
    const back = opposite(d)
    const start = k.styk(...at(-BOK, edge), kat(back))
    const into = k.styk(...at(-0.5, 4.2), kat(back))
    k.lacznica(start, into, [[...at(-0.5, 6.3), 0]])
    const out = k.styk(...at(0.02, 2.5), kat(d), H)
    const end = k.styk(...at(BOK, edge), kat(d))
    k.lacznica(out, end, [
      [...at(0.04, 4), H],
      [...at(0.1, 6.4), 0.02]
    ])
    arms.push({a: ((kat(d) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2), wjazd: into, wyjazd: out})
    k.port(d, 1)
  }
  rondo(
    k,
    0,
    0,
    arms.map(m => ({a: m.a, wjazdy: [m.wjazd], wyjazdy: []})),
    {r: [R]}
  )
  rondo(
    k,
    0,
    0,
    arms.map(m => ({a: m.a, wjazdy: [], wyjazdy: [m.wyjazd]})),
    {r: [r], z: H}
  )
  // Jedyny ślimak do środka jest po przeciwnej stronie niż wszyscy myślą
  const outer = k.pasy.filter(p => p.krag && k.styki[p.od]!.z === 0)
  const inner = k.pasy.filter(p => p.krag && k.styki[p.od]!.z > 0)
  for (const [i, m] of outer.entries()) {
    const from = k.styki[m.do]!
    const a0 = Math.atan2(from.y, from.x)
    const goal = inner
      .map(p => p.od)
      .toSorted((p, q) => cofka(a0, k.styki[p]!) - cofka(a0, k.styki[q]!))
      // Wjeżdża się przed zjazdem, a nie tuż za nim, bo tam pasy by się przecięły
      .find(p => cofka(a0, k.styki[p]!) > 0.6)!
    if (i % 2) continue
    const l = splajn(from, k.styki[goal]!, [])
    // Wznosi się dopiero po odejściu od koła, a na górze jest, zanim wejdzie w następne
    const z = (s: number): number => H * lagodnie(Math.min(1, Math.max(0, s / l.long - 0.15) / 0.75))
    k.pas(m.do, goal, {...l, p: l.p.map((v, j) => (j % 4 === 2 ? z(l.s[(j - 2) / 4]!) : v))})
  }
  return bezSlepych(k.gotowe([{x: 7, y: 7}]))
}
/** O ile trzeba się cofnąć po kole od kąta `a` do punktu */
const cofka = (a: number, q: Styk): number => (((a - Math.atan2(q.y, q.x)) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)

/** Najazd, płaski środek i zjazd */
export const NAJAZD = 4
export const ESTAKADA = {min: 2 * NAJAZD + 1, max: 40} as const
function estakada(n: number, p: Przekroj): Szkic {
  const k = new Kreslarz(n, p.wide)
  k.trasa(p, 2, garb(WYSOKO, n / 2 - NAJAZD - 0.1, NAJAZD))
  return k.gotowe()
}

const MIEJSKIE = ['plyty', 'asfalt', 'kostka', 'trylinka', 'ekspresowka', 'autostrada'] as const
const ASFALTOWE = ['asfalt', 'ekspresowka', 'autostrada'] as const
const SZYBKIE = ['ekspresowka', 'autostrada'] as const

export const WEZLY: readonly TypWezla[] = [
  {
    id: 'rondo-mini',
    name: 'Minirondo',
    joke: 'Talerz przykręcony do skrzyżowania.',
    grupa: 'rondo',
    level: 3,
    w: 1,
    h: 1,
    roads: MIEJSKIE,
    extra: 120
  },
  {
    id: 'rondo',
    name: 'Rondo',
    joke: 'Patron zostanie wybrany po burzliwej sesji rady.',
    grupa: 'rondo',
    level: 4,
    w: 3,
    h: 3,
    rondo: {r: [1.16], wyspa: [[1, 1]]},
    roads: MIEJSKIE,
    extra: 400
  },
  {
    id: 'rondo-2',
    name: 'Rondo dwupasowe',
    joke: 'Wewnętrzny pas jest dla odważnych i dla zagubionych.',
    grupa: 'rondo',
    level: 7,
    w: 6,
    h: 6,
    rondo: {
      r: [2.62, 2.3],
      wyspa: [
        [2, 2],
        [3, 2],
        [2, 3],
        [3, 3]
      ]
    },
    roads: ASFALTOWE,
    extra: 1200
  },
  {
    id: 'rondo-tramwajowe',
    name: 'Rondo tramwajowe',
    joke: 'Tramwaj jako jedyny jedzie prosto i nie pyta o drogę.',
    grupa: 'rondo',
    level: 8,
    w: 7,
    h: 7,
    rondo: {
      r: [3.12, 2.8],
      wyspa: Array.from({length: 25}, (_, i): [number, number] => [1 + (i % 5), 1 + Math.floor(i / 5)]).filter(
        ([x, y]) => x === 3 || y === 3 || (Math.abs(x - 3) < 2 && Math.abs(y - 3) < 2)
      )
    },
    roads: ASFALTOWE,
    extra: 1800
  },
  {
    id: 'rondo-turbo',
    name: 'Rondo turbinowe',
    joke: 'Pas wybiera się przed rondem. Potem już tylko żal.',
    grupa: 'rondo',
    level: 9,
    w: 6,
    h: 6,
    rondo: {
      r: [2.62, 2.3],
      turbina: true,
      wyspa: [
        [2, 2],
        [3, 2],
        [2, 3],
        [3, 3]
      ]
    },
    roads: ASFALTOWE,
    extra: 1800
  },
  {
    id: 'estakada',
    name: 'Estakada',
    joke: 'Szlabanu nie ma. Pieniędzy też już nie.',
    grupa: 'estakada',
    level: 9,
    w: 0,
    h: 0,
    roads: ASFALTOWE,
    extra: 3000,
    rysuj: estakada
  },
  {
    id: 'diament',
    name: 'Diament',
    joke: 'Najtańszy węzeł świata, stąd nazwa.',
    grupa: 'wezel',
    level: 10,
    w: 15,
    h: 8,
    roads: SZYBKIE,
    extra: 6000,
    rysuj: diament
  },
  {
    id: 'polkoniczyna',
    name: 'Półkoniczyna',
    joke: 'Na drugą połowę zabrakło szczęścia.',
    grupa: 'wezel',
    level: 11,
    w: 15,
    h: 14,
    roads: SZYBKIE,
    extra: 8000,
    rysuj: polkoniczyna
  },
  {
    id: 'trabka',
    name: 'Trąbka',
    joke: 'Zawsze ktoś na niej trąbi.',
    grupa: 'wezel',
    level: 11,
    w: 16,
    h: 14,
    roads: SZYBKIE,
    extra: 8000,
    rysuj: trabka
  },
  {
    id: 'pod-estakada',
    name: 'Rondo pod estakadą',
    joke: 'Górą się jedzie, dołem się myśli.',
    grupa: 'wezel',
    level: 12,
    w: 19,
    h: 8,
    roads: SZYBKIE,
    extra: 9000,
    rysuj: podEstakada
  },
  {
    id: 'koniczyna',
    name: 'Koniczyna',
    joke: 'Żeby skręcić w lewo, skręć w prawo. Trzy razy.',
    grupa: 'wezel',
    level: 13,
    w: 16,
    h: 16,
    roads: SZYBKIE,
    extra: 14_000,
    rysuj: koniczyna
  },
  {
    id: 'turbina',
    name: 'Turbina',
    joke: 'Pasażerowie z tyłu proszą o torebkę.',
    grupa: 'wezel',
    level: 15,
    w: 22,
    h: 22,
    roads: SZYBKIE,
    extra: 24_000,
    rysuj: turbina
  },
  {
    id: 'swindon',
    name: 'Magiczne rondo ze Swindon',
    joke: 'Pięć rond w jednym. Anglicy uznali, że to pomoże.',
    grupa: 'wezel',
    level: 14,
    w: 9,
    h: 9,
    roads: ASFALTOWE,
    extra: 18_000,
    rysuj: magiczne
  },
  {
    id: 'bez-wyjscia',
    name: 'Węzeł bez wyjścia',
    joke: 'Zjazd istnieje. W 1998 ktoś go nawet użył.',
    grupa: 'wezel',
    level: 16,
    w: 15,
    h: 15,
    roads: ASFALTOWE,
    extra: 20_000,
    rysuj: bezWyjscia
  },
  {
    id: 'spaghetti',
    name: 'Spaghetti',
    joke: 'Al dente, z betonem. Porcja dla całego województwa.',
    grupa: 'wezel',
    level: 18,
    w: 24,
    h: 24,
    roads: SZYBKIE,
    extra: 40_000,
    rysuj: spaghetti
  },
  {
    id: 'platanina',
    name: 'Plątanina z Chongqingu',
    joke: 'Nawigacja mówi tu: „powodzenia”.',
    grupa: 'wezel',
    level: 22,
    w: 26,
    h: 26,
    roads: SZYBKIE,
    extra: 65_000,
    rysuj: platanina
  }
]

// --- Jezdnia na wiadukcie ---

const pokladId = (wiadukt: string): string => `wiadukt-${wiadukt}`
const POKLADY = WIADUKT_LIST.map((t): TypWezla => ({
  id: pokladId(t.id),
  name: t.name,
  joke: t.joke,
  grupa: 'estakada',
  level: t.level,
  w: 0,
  h: 0,
  roads: ROADS.map(r => r.key),
  extra: 0,
  wiadukt: t.id,
  rysuj: (n, p, z) => {
    const rysunek = (grunt?: Wezel['z']): Szkic => {
      const k = new Kreslarz(n, 1)
      k.trasa(p, 2, s => wysokosc({type: t.id, n, z: grunt}, s + n / 2), {filary: false})
      return k.gotowe()
    }
    if (!z) return rysunek()
    // To, co jest rampą, a co już przęsłem, zależy od wysokości nad gruntem, a nie nad morzem
    const {ziemia, nad} = rysunek()
    return {...rysunek(z), ziemia, nad: nad.map(q => ({...q, z: q.z + Math.min(...z)}))}
  }
}))

// --- Bramki na autostradzie ---

export const placNa = (w: Pick<Wezel, 'przekroj'>): PlacMyta => plac(przekrojWezla(w.przekroj)!)

/** Rozszerzenie drogi z wyspami i kasami: pasy się rozchodzą, mijają okienka i schodzą z powrotem */
function placBramek(p: Przekroj): Szkic {
  const pl = plac(p)
  const half = pl.long / 2
  const k = new Kreslarz(pl.long, pl.wide)
  for (const q of pl.pasy) {
    const a = q.way > 0 ? 0 : Math.PI
    const at = (s: number): number => k.styk(s, osPasa(pl, q, s), a)
    const [od, kasa, to] = [at(-half * q.way), at(SZLABAN * q.way), at(half * q.way)]
    k.pas(od, kasa, liniaPasa(pl, q, -half * q.way, SZLABAN * q.way), {nr: q.nr, trasa: p})
    k.pas(kasa, to, liniaPasa(pl, q, SZLABAN * q.way, half * q.way), {nr: q.nr, trasa: p, bramka: true})
  }
  k.port(6, p.wide)
  k.port(2, p.wide)
  const s = k.gotowe()
  // Wyspy, budki i dach stoją na całym placu, a nie tylko tam, gdzie biegną pasy
  const pola = new Map(s.ziemia.map(q => [q.y * 64 + q.x, {x: q.x, y: q.y}]))
  for (let x = 0; x < pl.long; x++)
    for (let y = 0; y < pl.wide; y++)
      if (Math.abs(x + 0.5 - half) < 2 || (y > 0 && y < pl.wide - 1)) pola.set(y * 64 + x, {x, y})
  return {...s, ziemia: [...pola.values()]}
}

export const BRAMKI: TypWezla = {
  id: MYTO,
  name: 'Bramki',
  joke: 'Przerwa techniczna tylko w długie weekendy.',
  grupa: 'myto',
  level: 8,
  w: 0,
  h: 0,
  roads: SZYBKIE,
  extra: 3000,
  rysuj: (_n, p) => placBramek(p)
}

/** Jezdnia albo chodnik na całej długości wiaduktu: zwykły węzeł, więc auta, piesi i autobusy znają go bez osobnych reguł */
export function pokladWiaduktu(w: Wiadukt, kind: number, id = 0): Wezel {
  const pola = polaWiaduktu(w)
  const [a, b] = [pola[0]!, pola.at(-1)!]
  const turn = (w.dir / 2 + 3) & 3
  const base = {id, type: pokladId(w.type), x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), turn, n: w.n, przekroj: 0, kind, owner: w.owner}
  return w.z ? {...base, z: w.z} : base
}

const byId = new Map([...WEZLY, ...POKLADY, BRAMKI].map(w => [w.id, w]))
export const typWezla = (id: string): TypWezla | undefined => byId.get(id)
/** Czy ten węzeł to jezdnia na wiadukcie, a nie osobna budowla */
export const naWiadukcie = (w: Pick<Wezel, 'type'>): boolean => typWezla(w.type)?.wiadukt !== undefined

// --- Szkic po obrocie ---

const obroc = (s: Szkic, turns: number): Szkic => {
  let out = s
  for (let i = 0; i < turns; i++) {
    const {w, h} = out
    const tile = <T extends Point>(q: T): T => ({...q, x: h - 1 - q.y, y: q.x})
    const at = <T extends Styk>(q: T): T => ({...q, x: h - q.y, y: q.x, a: q.a + Math.PI / 2})
    const obroc = (l: Linia): Linia => ({
      ...l,
      p: l.p.map((v, j, p) => (j % 4 === 0 ? h - p[j + 1]! : j % 4 === 1 ? p[j - 1]! : j % 4 === 3 ? v + Math.PI / 2 : v))
    })
    out = {
      w: h,
      h: w,
      styki: out.styki.map(at),
      pasy: out.pasy.map(k => ({...k, linia: obroc(k.linia)})),
      osie: out.osie.map(k => ({...k, linia: obroc(k.linia)})),
      kola: out.kola.map(q => ({...q, x: h - q.y, y: q.x})),
      porty: out.porty.map(p => {
        const d = turn(p.d, 2)
        // Pierwsze pole portu to po obrocie to, które było ostatnie, gdy bieg się odwraca
        const last = p.d === 2 || p.d === 6 ? {x: p.x, y: p.y + p.wide - 1} : {x: p.x, y: p.y}
        return {...tile(last), d, wide: p.wide}
      }),
      filary: out.filary.map(at),
      ziemia: out.ziemia.map(tile),
      nad: out.nad.map(tile),
      wyspa: out.wyspa.map(tile)
    }
  }
  return out
}

const szkice = new Map<string, Szkic>()
/** Rysunek węzła po obrocie, z rogiem w (0, 0). Ronda poznają swoje pasy dopiero na mapie, bo zależą od dróg dookoła. */
export function szkicWezla(type: TypWezla, turns: number, n: number, id: number, z?: Wezel['z']): Szkic {
  const key = `${type.id} ${turns & 3} ${type.w ? '' : `${n} ${id} ${z ?? ''}`}`
  let s = szkice.get(key)
  if (s) return s
  if (type.rysuj) s = obroc(type.rysuj(n, przekrojWezla(id) ?? SZYBKA, z), turns & 3)
  else {
    const wyspa = (type.rondo?.wyspa ?? []).map(([x, y]) => ({x, y}))
    const free = new Set(wyspa.map(q => q.y * type.w + q.x))
    const ziemia = Array.from({length: type.w * type.h}, (_, i) => ({x: i % type.w, y: Math.floor(i / type.w)})).filter(
      q => !free.has(q.y * type.w + q.x)
    )
    // Droga podejdzie w dowolnym miejscu boku, byle nie w samym rogu
    const skip = type.w > 2 ? 1 : 0
    const porty = SIDES.map((d): Port => {
      const along = d === 0 || d === 4
      return {d, wide: type.w - 2 * skip, x: along ? skip : d === 2 ? type.w - 1 : 0, y: along ? (d === 4 ? type.h - 1 : 0) : skip}
    })
    s = {w: type.w, h: type.h, styki: [], pasy: [], porty, filary: [], ziemia, nad: [], wyspa, osie: [], kola: []}
  }
  szkice.set(key, s)
  return s
}
export const szkicNaMapie = (w: Pick<Wezel, 'type' | 'turn' | 'n' | 'przekroj' | 'z'>): Szkic =>
  szkicWezla(typWezla(w.type)!, w.turn, w.n, w.przekroj, w.z)

// --- Pasy na mapie ---

const skretO = (a: number, b: number): Skret => {
  const by = b - a
  return by > 0.6 ? (by > 4 ? -1 : 1) : by < -0.6 ? -1 : 0
}
const strona = (a: number): Dir => (((((Math.round(a / (Math.PI / 2)) + 1) % 4) + 4) % 4) * 2) as Dir
const pelny = (a: number): number => ((a % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)

/** Pola portu na mapie, rosnąco wzdłuż krawędzi */
const polaPortu = (p: Port): Point[] =>
  Array.from({length: p.wide}, (_, i) => (p.d === 0 || p.d === 4 ? {x: p.x + i, y: p.y} : {x: p.x, y: p.y + i}))
const portNaMapie = (w: Wezel, p: Port): Port => ({...p, x: p.x + w.x, y: p.y + w.y})

/** Środek krawędzi, na której leży port */
const srodekPortu = (p: Port): Point =>
  p.d === 0 || p.d === 4 ? {x: p.x + p.wide / 2, y: p.y + (p.d === 4 ? 1 : 0)} : {x: p.x + (p.d === 2 ? 1 : 0), y: p.y + p.wide / 2}

/** Pasy drogi za portem; `o` od środka portu w prawo, patrząc na zewnątrz */
function zaPortem(v: PasyView, p: Port): Przeciecie[] {
  const k = p.d === 0 || p.d === 2 ? 1 : -1
  return polaPortu(p).flatMap(({x, y}, i) =>
    polaczone(v, x, y, p.d)
      ? przeciecia(v, x + DX[p.d], y + DY[p.d], opposite(p.d)).map(q => ({...q, o: -q.o + k * (i + 0.5 - p.wide / 2), out: !q.out}))
      : []
  )
}

/** Droga szersza od portu: sama schodzi się do jego pasów */
const szerszaZa = (v: PasyView, p: Port): boolean =>
  polaPortu(p).some(({x, y}) => {
    const z = polaczone(v, x, y, p.d) ? czytaj(v.pasy(x + DX[p.d], y + DY[p.d])) : null
    return z?.rola === 'prosta' && z.przekroj.wide > p.wide
  })

const naBrzegu = (s: Szkic, q: Styk): boolean => q.x < 0.01 || q.y < 0.01 || q.x > s.w - 0.01 || q.y > s.h - 0.01

/** Styki węzła na jednym porcie, w układzie portu */
function stykiPortu(s: Szkic, p: Port): (Przeciecie & {styk: number})[] {
  const c = srodekPortu(p)
  const r = turn(p.d, 2)
  return s.styki.flatMap((q, styk) => {
    const [dx, dy] = [q.x - c.x, q.y - c.y]
    const o = dx * DX[r] + dy * DY[r]
    if (Math.abs(dx * DX[p.d] + dy * DY[p.d]) > 0.01 || Math.abs(o) > p.wide / 2) return []
    return [{o, out: Math.cos(q.a - kat(p.d)) > 0, rodzaj: 'auto' as const, nr: styk, styk}]
  })
}

/** Zjeżdża w bok na ostatnim polu linii, żeby trafić w węższą drogę za portem */
function dociagnij(l: Linia, by: number, start: boolean): Linia {
  const p: number[] = []
  const s: number[] = [0]
  // Prosta ma tylko dwa punkty, a tu potrzeba ich więcej
  const n = Math.max(l.s.length - 1, Math.ceil(l.long / 0.12))
  const near = Math.min(1.2, l.long)
  const bok = (far: number): number => by * lagodnie(Math.max(0, 1 - (start ? far : l.long - far) / near))
  for (let i = 0; i <= n; i++) {
    const far = (l.long * i) / n
    const q = punkt(l, far)
    const side = bok(far)
    const tilt = Math.atan((bok(far + 0.01) - bok(far - 0.01)) / 0.02)
    const [x, y] = [q.x - Math.sin(q.a) * side, q.y + Math.cos(q.a) * side]
    if (i) s.push(s.at(-1)! + Math.hypot(x - p.at(-4)!, y - p.at(-3)!))
    p.push(x, y, q.z, q.a + (far > 0.01 && far < l.long - 0.01 ? tilt : 0))
  }
  return {p, s, long: s.at(-1)!}
}

export interface PlytaWezla extends Plyta {
  rodzaj: 'wezel'
  wezel: Wezel
  /** Wszystko, co ma być narysowane: także pasy do portów, za którymi nie ma jeszcze drogi */
  pasy: readonly (Odcinek & Pick<PasSzkicu, 'trasa' | 'zmiana'>)[]
}

const kluczWezla = (w: Wezel, i: number): number => -(w.id * 4096 + i + 1)

/** Pasy węzła na mapie, dociągnięte do dróg, które do niego dochodzą */
export function plytaWezla(v: PasyView, w: Wezel): PlytaWezla {
  const type = typWezla(w.type)!
  const s = szkicNaMapie(w)
  const porty = s.porty.map(p => portNaMapie(w, p))
  const base = {rodzaj: 'wezel', x: w.x, y: w.y, w: s.w, h: s.h, porty, wezel: w} as const
  if (type.grupa === 'rondo') {
    const [arms, pasy] = pasyRonda(v, w, type)
    return {...base, ramiona: arms, pasy, odcinki: pasy}
  }
  // Gdzie pas na porcie ma się przesunąć, żeby trafić w węższego sąsiada, i które porty w ogóle dokądś prowadzą
  const ruch = new Map<number, number>()
  const martwe = new Set(s.styki.flatMap((q, i) => (naBrzegu(s, q) ? [i] : [])))
  for (const [i, p] of s.porty.entries()) {
    const own = stykiPortu(s, p)
    const his = szerszaZa(v, porty[i]!) ? own : zaPortem(v, porty[i]!)
    if (!his.length) continue
    for (const q of own) if (his.some(k => k.out === q.out)) martwe.delete(q.styk)
    if (his.length >= own.length) continue
    const fit = zgraj(own, his)
    own.forEach((q, j) => ruch.set(q.styk, (fit[j]!.o - q.o) * (q.out ? 1 : -1)))
  }
  const klucze = s.styki.map((q, i): number => {
    if (!naBrzegu(s, q)) return kluczWezla(w, i)
    const by = ruch.get(i) ?? 0
    // Na wiadukcie, który stoi na stoku, pas zaczyna się od gruntu, a dla drogi za nim grunt to zero
    const z = w.z ? 0 : q.z
    return styk(q.x + w.x - Math.sin(q.a) * by, q.y + w.y + Math.cos(q.a) * by, strona(q.a), z)
  })
  const pasy = s.pasy.map((k): PlytaWezla['pasy'][number] => {
    let linia = przenies(k.linia, w.x, w.y)
    const [a, b] = [ruch.get(k.od), ruch.get(k.do)]
    if (a) linia = dociagnij(linia, a, true)
    if (b) linia = dociagnij(linia, b, false)
    return naOdcinek(k, linia, klucze)
  })
  // Pas donikąd widać, ale nikt w tle nim nie pojedzie
  let zywe = s.pasy.map((k, i) => ({k, o: pasy[i]!}))
  for (let again = true; again;) {
    const [to, od] = [new Set(zywe.map(q => q.k.do)), new Set(zywe.map(q => q.k.od))]
    const zyje = (i: number, set: Set<number>): boolean => (naBrzegu(s, s.styki[i]!) ? !martwe.has(i) : set.has(i))
    const left = zywe.filter(({k}) => zyje(k.od, to) && zyje(k.do, od))
    again = left.length < zywe.length
    zywe = left
  }
  // Po kładce chodzą ludzie, a auta z tła nie mają jej w planach
  return {...base, pasy, odcinki: roadType(w.kind).foot ? [] : zywe.map(q => q.o)}
}

function naOdcinek(k: PasSzkicu, linia: Linia, klucze: readonly number[], skret?: Skret): PlytaWezla['pasy'][number] {
  const [a, b] = [linia.p[3]!, linia.p.at(-1)!]
  return {
    rodzaj: 'auto',
    od: klucze[k.od]!,
    do: klucze[k.do]!,
    linia,
    wjazd: strona(a),
    wyjazd: strona(b),
    skret: skret ?? (k.nr >= 0 ? 0 : skretO(a, b)),
    nr: k.nr,
    ...(k.trasa && {trasa: k.trasa}),
    ...(k.zmiana && {zmiana: true}),
    ...(k.krzyz && {krzyz: true}),
    ...(k.slaby && {slaby: true}),
    ...(k.krag && {krag: true}),
    ...(k.bramka && {bramka: true}),
    ...(k.ustap && {ustap: k.ustap.map(i => klucze[i]!)})
  }
}

/** Pasy, do których klinem schodzi się droga szersza od wjazdu na rondo, od środka portu; null, gdy mieści się cała */
function waskiPort(v: PasyView, p: Port): Przeciecie[] | null {
  if (!szerszaZa(v, p)) return null
  return (p.wide > 1 ? [BOK, BOK + PAS] : [BOK]).flatMap((o, nr) => [
    {o, out: true, rodzaj: 'auto', nr},
    {o: -o, out: false, rodzaj: 'auto', nr}
  ])
}

/** Ramiona ronda biorą się z dróg, które do niego doprowadzono */
function pasyRonda(v: PasyView, w: Wezel, type: TypWezla): [Ramie[], PlytaWezla['pasy']] {
  const [cx, cy] = [w.x + type.w / 2, w.y + type.h / 2]
  const arms = ramiona(v, w.x, w.y, type.w, type.h)
  for (const a of arms) a.znak = 'ustap'
  for (const p of szkicNaMapie(w).porty.map(q => portNaMapie(w, q))) {
    const pasy = waskiPort(v, p)
    const ramie = pasy && arms.find(a => a.d === p.d && a.przekroj)
    if (!ramie) continue
    const [c, r] = [srodekPortu(p), turn(p.d, 2)]
    const bramy = (out: boolean): Ramie['wloty'] =>
      pasy
        .filter(q => q.out === out)
        .map(q => ({x: c.x + DX[r] * q.o, y: c.y + DY[r] * q.o, d: out ? p.d : opposite(p.d), rodzaj: q.rodzaj, nr: q.nr}))
        // Od prawej strony jadącego
        .reverse()
    Object.assign(ramie, {przekroj: p.wide > 1 ? PO('2+2') : null, wloty: bramy(false), wyloty: bramy(true)})
  }
  if (!type.rondo)
    return [
      arms,
      talerz(
        arms.flatMap(a => a.wloty),
        arms.flatMap(a => a.wyloty),
        cx,
        cy
      )
    ]
  const k = new Kreslarz(type.w, type.h)
  const local = (b: Brama): number => k.styk(b.x - cx, b.y - cy, kat(b.d))
  const auta = <T extends {rodzaj: string}>(list: T[]): T[] => list.filter(q => q.rodzaj !== 'tramwaj')
  const list = arms.map((a): RamieRonda => {
    const ends = [...a.wloty, ...a.wyloty]
    const [mx, my] = [ends.reduce((sum, q) => sum + q.x, 0) / ends.length - cx, ends.reduce((sum, q) => sum + q.y, 0) / ends.length - cy]
    // Ramię odsunięte od osi wjeżdża pod własnym kątem
    return {a: pelny(Math.atan2(my, mx)), wjazdy: auta(a.wloty).map(local), wyjazdy: auta(a.wyloty).map(local)}
  })
  const brzeg = k.styki.length
  if (list.length) rondo(k, 0, 0, list, type.rondo)
  const klucze = k.styki.map((q, i) => (i < brzeg ? styk(q.x + cx, q.y + cy, strona(q.a)) : kluczWezla(w, i)))
  // Kierunkowskaz w prawo dopiero przy zjeździe, a przy wjeździe żaden
  return [arms, k.pasy.map(q => naOdcinek(q, przenies(q.linia, cx, cy), klucze, q.do < brzeg ? 1 : 0))]
}

/** Minirondo: prosto i w prawo jak na zwykłym skrzyżowaniu, a w lewo i z powrotem dookoła talerza */
function talerz(wloty: readonly Brama[], wyloty: readonly Brama[], cx: number, cy: number): Odcinek[] {
  const out: Odcinek[] = []
  for (const a of wloty)
    for (const b of wyloty) {
      const by = (b.d - a.d + 8) & 7
      if (by === 4 && wyloty.length > 1) continue
      let linia: Linia | undefined
      if (by === 6 || by === 4) {
        const f = kat(a.d)
        const [c, s] = [Math.cos(f), Math.sin(f)]
        const at = (o: number, l: number): [number, number, number] => [cx + c * l - s * o, cy + s * l + c * o, 0]
        const [from, to] = [
          {x: a.x, y: a.y, z: 0, a: f},
          {x: b.x, y: b.y, z: 0, a: kat(b.d)}
        ]
        linia = splajn(from, to, by === 6 ? [at(0.24, 0.02), at(0.02, 0.25)] : [at(0.24, 0.02), at(0, 0.25), at(-0.24, 0)])
      }
      out.push({...odcinek(a, b, 'auto', -1, linia), krzyz: true})
    }
  return out
}

/**
 * Pasy, które węzeł pokazuje sąsiadowi. Rondo i skrzyżowanie przyjmują, co dojedzie, więc widać tylko tyle,
 * ile miałaby zwykła ulica.
 */
export function pasyPortu(v: PasyView, w: Wezel, x: number, y: number, d: Dir): Przeciecie[] {
  const s = szkicNaMapie(w)
  const p = s.porty.map(q => portNaMapie(w, q)).find(q => q.d === d && polaPortu(q).some(t => t.x === x && t.y === y))
  if (!p || !hasDir(v.road(x, y), d)) return []
  const r = turn(d, 2)
  const c = srodekPortu(p)
  const shift = (c.x - x - 0.5) * DX[r] + (c.y - y - 0.5) * DY[r]
  const tutaj = (list: readonly Przeciecie[]): Przeciecie[] =>
    list.map(q => ({o: q.o + shift, out: q.out, rodzaj: q.rodzaj, nr: q.nr})).filter(q => Math.abs(q.o) <= 0.5)
  if (typWezla(w.type)!.grupa === 'rondo') {
    const waskie = waskiPort(v, p)
    if (waskie) return tutaj(waskie)
    return v.pasy(x + DX[d], y + DY[d])
      ? []
      : [
          {o: BOK, out: true, rodzaj: 'auto', nr: 0},
          {o: -BOK, out: false, rodzaj: 'auto', nr: 0}
        ]
  }
  return tutaj(stykiPortu(s, {...p, x: p.x - w.x, y: p.y - w.y}))
}

// --- Pola ---

const doPola = <T extends Point>(w: Wezel, list: readonly T[]): T[] => list.map(q => ({...q, x: q.x + w.x, y: q.y + w.y}))
export const polaWezla = (w: Wezel): Point[] => doPola(w, szkicNaMapie(w).ziemia)
export const nadPolami = (w: Wezel): (Point & {z: number})[] => doPola(w, szkicNaMapie(w).nad)
export const wyspaRonda = (w: Wezel): Point[] => doPola(w, szkicNaMapie(w).wyspa)
/** Wszystkie pola, na których węzeł coś ma: na ziemi albo w powietrzu */
export function zasieg(w: Wezel): Point[] {
  const seen = new Map<number, Point>()
  for (const {x, y} of [...polaWezla(w), ...nadPolami(w)]) seen.set(tileKey(x, y), {x, y})
  return [...seen.values()]
}

/** Cena: ziemia jak zwykła droga, a każde pole w powietrzu to beton, zbrojenie i pan z chorągiewką */
export function cenaWezla(w: Pick<Wezel, 'type' | 'turn' | 'n' | 'przekroj' | 'kind'>): number {
  const type = typWezla(w.type)!
  // Sam wiadukt już stoi i swoje kosztował, więc płaci się jak na moście: za nawierzchnię
  if (type.wiadukt) return roadType(w.kind).cost * w.n
  const s = szkicNaMapie(w)
  const air = s.nad.reduce((sum, q) => sum + 260 + 340 * q.z, 0)
  return Math.round((s.ziemia.length * roadType(w.kind).cost * 1.5 + air + type.extra) / 10) * 10
}

// --- Spis węzłów świata ---

/** Pasy, które przechodzą przez pole albo tuż obok niego */
const naPolu = new WeakMap<Szkic, Map<number, PasSzkicu[]>>()
function pasyPola(s: Szkic, x: number, y: number): readonly PasSzkicu[] {
  let map = naPolu.get(s)
  if (!map) {
    naPolu.set(s, (map = new Map()))
    for (const k of s.pasy)
      for (let i = 0, n = Math.ceil(k.linia.long / 0.2); i <= n; i++) {
        const q = punkt(k.linia, (k.linia.long * i) / n)
        // Razem ze środkiem: pas biegnący dokładnie środkiem pola nie dotyka rogami jego samego, tylko sąsiadów
        for (const dx of [-0.6, 0, 0.6])
          for (const dy of [-0.6, 0, 0.6]) {
            const key = Math.floor(q.y + dy) * 64 + Math.floor(q.x + dx)
            const list = map.get(key)
            if (!list) map.set(key, [k])
            else if (list.at(-1) !== k) list.push(k)
          }
      }
  }
  return map.get(y * 64 + x) ?? BEZ_PASOW
}
const BEZ_PASOW: readonly PasSzkicu[] = []

/** Dla każdego pola: przez które krawędzie wyjeżdżają z niego pasy */
const wyjazdy = new WeakMap<Szkic, Map<number, number>>()
function przejazdy(s: Szkic): ReadonlyMap<number, number> {
  let map = wyjazdy.get(s)
  if (map) return map
  wyjazdy.set(s, (map = new Map()))
  for (const {linia: l} of s.pasy) {
    let [x, y] = [NaN, NaN]
    for (let i = 0, n = Math.ceil(l.long / 0.06); i <= n; i++) {
      const q = punkt(l, (l.long * i) / n)
      const [nx, ny] = [Math.floor(q.x), Math.floor(q.y)]
      const d = SIDES.find(k => DX[k] === nx - x && DY[k] === ny - y)
      if (d !== undefined) map.set(y * 64 + x, (map.get(y * 64 + x) ?? 0) | bit(d))
      ;[x, y] = [nx, ny]
    }
  }
  return map
}

const NIC: readonly Wezel[] = []
const ZADNE: readonly PlytaWezla[] = []

/** Od osi pasa do barierki: na łącznicy i dodatek na pobocze szybkiej drogi */
export const SZEROKO = 0.25
export const POBOCZE = 0.09
/** Odległość do barierki przy najbliższym pasie: `brzeg` to miejsce barierki, a `bok` punktu, oba od osi pasa */
interface Luz {
  luz: number
  linia: Linia
  s: number
  bok: number
  brzeg: number
}
/** Od środka auta do boku, którym ociera się o barierkę */
const POL_AUTA = 0.12
/** Najwyższy stopień, na jaki da się wejść jednym krokiem; różnica pięter jest dużo większa */
const PROG = 0.12

/** Czy pole leży na osi ronda, którą tramwaj przejedzie prosto przez wyspę. Rondo musi mieć pole dokładnie pośrodku. */
export function naOsiRonda(w: Pick<Wezel, 'type' | 'x' | 'y'>, x: number, y: number): boolean {
  const t = typWezla(w.type)
  return t?.rondo !== undefined && t.w % 2 === 1 && (x - w.x === (t.w - 1) / 2 || y - w.y === (t.h - 1) / 2)
}

/** Pasy dla aut na szerokiej drodze: wzdłuż nich tor nie pobiegnie, ale w poprzek i na skos przejdzie */
export function naPasach(v: Pick<PasyView, 'pasy'>, x: number, y: number): boolean {
  const z = czytaj(v.pasy(x, y))
  return (z?.rola === 'skos' || (z?.rola === 'prosta' && z.przekroj.wide > 1)) && (odOsi(v, x, y) ?? 1) >= 0.5
}

/**
 * Tor nie przejdzie przez węzeł ani pod za niską estakadą. Kolej nie przetnie też łuku ani skrzyżowania szerokiej drogi.
 * Tramwaj jedzie przez skrzyżowanie prosto, wzdłuż alei i na jej łuku tylko torowiskiem, a przez rondo tylko środkiem.
 */
export function bezToru(
  v: Pick<PasyView, 'pasy'> & TunelView & {spis: SpisWezlow},
  x: number,
  y: number,
  kolej: boolean,
  d: Dir | null
): TrackError | null {
  const skos = d !== null && isDiagonal(d)
  if (v.spis.na(x, y).length) {
    if (v.spis.nad(x, y) < NAD_TOREM) return 'wezel'
    const w = v.spis.ziemia(x, y)
    if (w && (kolej || skos || !naOsiRonda(w, x, y))) return 'wezel'
  }
  const z = czytaj(v.pasy(x, y))
  if (!z || z.rola === 'wezel') return null
  // Dach szerokiego tunelu sięga też nad szczelinę między skałami
  if (szerokaRura(v, x, y)) return 'w-skale'
  if (z.rola === 'luk' || z.rola === 'zalom') return !kolej && (odOsi(v, x, y) ?? 1) < 0.5 ? null : 'skrzyzowanie'
  if (z.rola === 'skrzyzowanie') return kolej || skos ? 'skrzyzowanie' : null
  // Tor na ukos minąłby co drugi rząd pól skosu samymi rogami
  if (z.rola === 'skos' && d !== null && skos && (d & 3) !== (z.dir & 3)) return 'skos-przez-skos'
  if (kolej || d === null || !naPasach(v, x, y)) return null
  // Na skos tor pasy tylko przecina, a czy na pewno w całości, pilnuje `fits`
  return (d & 3) === (z.dir & 3) ? 'pasy' : null
}

/** Ronda i węzły jednego świata według pól. Ten sam spis ma serwer i klient. */
export class SpisWezlow {
  readonly all = new Map<number, Wezel>()
  readonly #view: PasyView
  readonly #at = new Map<number, Wezel[]>()
  readonly #nad = new Map<number, number>()
  readonly #wyspy = new Set<number>()
  readonly #plyty = new Map<number, PlytaWezla>()
  readonly #lista = new Map<number, readonly PlytaWezla[]>()

  constructor(view: PasyView) {
    this.#view = view
  }

  add(w: Wezel): void {
    if (!typWezla(w.type)) return
    this.remove(w.id)
    this.all.set(w.id, w)
    for (const q of wyspaRonda(w)) this.#wyspy.add(tileKey(q.x, q.y))
    for (const q of zasieg(w)) {
      const key = tileKey(q.x, q.y)
      this.#at.set(key, [...(this.#at.get(key) ?? []), w])
    }
    this.#przelicz(w)
  }

  remove(id: number): void {
    const w = this.all.get(id)
    if (!w) return
    this.all.delete(id)
    this.#plyty.delete(id)
    for (const q of wyspaRonda(w)) this.#wyspy.delete(tileKey(q.x, q.y))
    for (const q of zasieg(w)) {
      const key = tileKey(q.x, q.y)
      const left = this.#at.get(key)!.filter(k => k.id !== id)
      if (left.length) this.#at.set(key, left)
      else this.#at.delete(key)
    }
    this.#przelicz(w)
  }

  #przelicz(w: Wezel): void {
    this.#lista.clear()
    for (const q of nadPolami(w)) {
      const key = tileKey(q.x, q.y)
      const low = Math.min(
        ...(this.#at.get(key) ?? []).flatMap(k =>
          nadPolami(k)
            .filter(t => t.x === q.x && t.y === q.y)
            .map(t => t.z)
        )
      )
      if (low < Infinity) this.#nad.set(key, low)
      else this.#nad.delete(key)
    }
  }

  /** Węzły, które mają coś na tym polu albo nad nim */
  na(x: number, y: number): readonly Wezel[] {
    return this.#at.get(tileKey(x, y)) ?? NIC
  }

  /** Ile jest miejsca nad polem do spodu najniższej jezdni */
  nad(x: number, y: number): number {
    return this.#nad.get(tileKey(x, y)) ?? Infinity
  }

  /** Węzeł, który stoi na tym polu ziemi */
  ziemia(x: number, y: number): Wezel | undefined {
    return this.na(x, y).find(w => polaWezla(w).some(q => q.x === x && q.y === y))
  }

  /** Czy to pole jest wyspą ronda */
  wyspa(x: number, y: number): boolean {
    return this.#wyspy.has(tileKey(x, y))
  }

  plyta(w: Wezel): PlytaWezla {
    let p = this.#plyty.get(w.id)
    if (!p) this.#plyty.set(w.id, (p = plytaWezla(this.#view, w)))
    return p
  }

  plyty(x: number, y: number): readonly PlytaWezla[] {
    const key = tileKey(x, y)
    const list = this.#at.get(key)
    if (!list) return ZADNE
    let out = this.#lista.get(key)
    if (!out) this.#lista.set(key, (out = list.map(w => this.plyta(w))))
    return out
  }

  porty(x: number, y: number, d: Dir): readonly Przeciecie[] {
    const w = this.ziemia(x, y)
    return w ? pasyPortu(this.#view, w, x, y, d) : []
  }

  /** Droga w tym prostokącie się zmieniła, więc węzły obok niej mogą mieć inne dojazdy. Zwraca te węzły. */
  zapomnij(x0 = -Infinity, y0 = -Infinity, x1 = Infinity, y1 = Infinity): Wezel[] {
    const obok = this.wokol(x0, y0, x1, y1)
    for (const w of obok) this.#plyty.delete(w.id)
    if (obok.length) this.#lista.clear()
    return obok
  }

  /** Węzły, które stoją w prostokącie albo tuż przy nim */
  wokol(x0: number, y0: number, x1: number, y1: number): Wezel[] {
    return [...this.all.values()].filter(w => {
      const s = szkicNaMapie(w)
      return x1 >= w.x - 2 && y1 >= w.y - 2 && x0 <= w.x + s.w + 2 && y0 <= w.y + s.h + 2
    })
  }

  /** Czy któryś pas węzła prowadzi z tego pola na sąsiednie w stronę `d` */
  przejazd(x: number, y: number, d: Dir): boolean {
    return this.na(x, y).some(w => hasDir(przejazdy(szkicNaMapie(w)).get((y - w.y) * 64 + x - w.x) ?? 0, d))
  }

  /** Wysokość, na której się tu stoi: ta sama co dotąd, a gdy jezdni już nie ma, najbliższa */
  poziom(px: number, py: number, z: number): number {
    return !z && !this.na(Math.floor(px), Math.floor(py)).length ? 0 : (this.stopy(px, py, z, 0.3, 0.2) ?? this.osiadz(px, py, z))
  }

  osiadz(px: number, py: number, z: number): number {
    return this.stopy(px, py, z, Infinity, 0.1) ?? 0
  }

  /** Krok z (x0, y0) na (x, y): nowa wysokość albo null, gdy po drodze jest barierka */
  krok(x0: number, y0: number, z0: number, x: number, y: number, prog?: number, zapas?: number): number | null {
    if (!z0 && !this.na(Math.floor(x), Math.floor(y)).length) return 0
    return this.stopy(x, y, this.poziom(x0, y0, z0), prog, zapas)
  }

  /** Czy pod kołami jest łącznica albo rondo, czy droga, która idzie przez węzeł na wprost; null poza węzłem */
  lacznica(px: number, py: number, z: number): boolean | null {
    let near = SZEROKO + POBOCZE
    let out: boolean | null = null
    for (const w of this.na(Math.floor(px), Math.floor(py)))
      // Przy bramkach obowiązuje znak z drogi, a nie z węzła: nagłe ograniczenie byłoby tylko pułapką na mandat
      for (const k of w.type === MYTO ? BEZ_PASOW : pasyPola(szkicNaMapie(w), Math.floor(px) - w.x, Math.floor(py) - w.y)) {
        const hit = rzut(k.linia, px - w.x, py - w.y, z, 0.3)
        // Tam, gdzie łącznica dopiero się odrywa, obowiązuje jeszcze znak z głównej drogi
        const far = hit ? Math.abs(hit.bok) - (k.trasa ? 0.08 : 0) : Infinity
        if (far < near) [near, out] = [far, !k.trasa]
      }
    return out
  }

  /** Ile jest od punktu do najbliższej barierki: dodatnie na jezdni, ujemne za nią. null, gdy barierki tu nie ma. */
  #luz(px: number, py: number, z: number, miasto: boolean): Luz | null {
    let best: Luz | null = null
    for (const w of this.na(Math.floor(px), Math.floor(py))) {
      const type = typWezla(w.type)!
      if (type.grupa === 'rondo' || type.grupa === 'myto') continue
      const szkic = szkicNaMapie(w)
      const {pasy} = this.plyta(w)
      // W mieście wzdłuż zwykłej ulicy jest chodnik, więc barierki stoją dopiero na wysokości
      const naZiemi = type.grupa === 'estakada' || !miasto || SZYBKIE.some(key => key === roadType(w.kind).key)
      if (z < 0.05 && szkic.kola.some(k => k.z < 0.05 && Math.hypot(px - w.x - k.x, py - w.y - k.y) < k.r - SZEROKO + 0.1)) return null
      for (const k of pasyPola(szkic, Math.floor(px) - w.x, Math.floor(py) - w.y)) {
        const {linia} = pasy[szkic.pasy.indexOf(k)]!
        const hit = rzut(linia, px, py, z, 0.3)
        if (!hit) continue
        const brzeg = SZEROKO + 0.005 + (k.trasa ? POBOCZE : 0)
        const luz = brzeg - Math.abs(hit.bok)
        if (k.krzyz && luz > -0.2) return null
        if ((z < 0.05 && !naZiemi) || (best && best.luz >= luz)) continue
        best = {luz, linia, ...hit, brzeg}
      }
    }
    return best
  }

  /**
   * Auto jedzie z (x0, y0) na (x, y) i ociera się o barierkę węzła: gdzie się o nią opiera i pod jakim kątem ona biegnie.
   * null, gdy żadnej nie dotyka.
   */
  barierka(x0: number, y0: number, x: number, y: number, z: number, miasto: boolean): {x: number; y: number; angle: number} | null {
    if (!z && !this.na(Math.floor(x), Math.floor(y)).length) return null
    const myto = this.na(Math.floor(x), Math.floor(y)).find(w => w.type === MYTO)
    if (myto) return przyWyspie(myto, x0, y0, x, y)
    const tam = this.#luz(x, y, z, miasto)
    if (!tam || Math.abs(tam.luz) >= POL_AUTA + 0.2) return null
    const tu = this.#luz(x0, y0, z, miasto)?.luz ?? tam.luz
    const side = tu < 0 ? -1 : 1
    // Kto już się o nią ociera, tego powoli od niej odsuwa, zamiast trzymać w środku
    const chce = Math.min(POL_AUTA, tu * side + 0.02)
    if (tam.luz * side >= chce) return null
    const q = naLinii(tam.linia, tam.s, {x: 0, y: 0, z: 0, angle: 0})
    const bok = (Math.sign(tam.bok) || 1) * (tam.brzeg - side * chce)
    return {x: q.x - Math.sin(q.angle) * bok, y: q.y + Math.cos(q.angle) * bok, angle: q.angle}
  }

  /**
   * Na jakiej wysokości nad gruntem stoi ten, kto był na wysokości `z` i zrobił krok na punkt (px, py).
   * null, gdy nie ma tam po czym stać: za barierką estakady albo w murze najazdu. `prog` to najwyższy stopień,
   * a `zapas` powiększa jezdnię o pół auta.
   */
  stopy(px: number, py: number, z: number, prog = PROG, zapas = 0): number | null {
    const here = this.na(Math.floor(px), Math.floor(py))
    if (!here.length) return z < prog || this.#zeStoku(Math.floor(px), Math.floor(py), z, prog) ? 0 : null
    let [best, sufit] = [null as number | null, Infinity]
    /** `od` to wysokość, od której liczy się stopień: kto stoi na ziemi, ten na stoku jest już tak wysoko jak ona */
    const maybe = (h: number, od = z): void => {
      if (Math.abs(h - od) < prog && (best === null || Math.abs(h - z) < Math.abs(best - z))) best = h
    }
    for (const w of here) {
      const ziemia = w.z && z < 0.03 ? grunt(w, px, py) : 0
      // Nasyp rampy jest pełny, więc pod jej wysoki koniec też się nie wejdzie
      if (naWiadukcie(w) && polaWezla(w).some(q => q.x === Math.floor(px) && q.y === Math.floor(py))) sufit = PRZESWIT
      for (const k of pasyPola(szkicNaMapie(w), Math.floor(px) - w.x, Math.floor(py) - w.y)) {
        const hit = rzut(k.linia, px - w.x, py - w.y, z, Infinity)
        if (!hit || Math.abs(hit.bok) > (k.trasa ? SZEROKO + POBOCZE : SZEROKO) + zapas) continue
        const h = punkt(k.linia, hit.s).z
        sufit = Math.min(sufit, h - (w.z ? grunt(w, px, py) : 0))
        maybe(h, ziemia || z)
      }
    }
    // Pod niskim końcem najazdu jest ściana, a nie przejście
    if (sufit > PRZESWIT || sufit < 0.03) maybe(0)
    return best
  }

  /** Czy na to pole schodzi się z końca jezdni wiaduktu, który stoi na stoku: tam ziemia jest wysoko, a nie w dole */
  #zeStoku(x: number, y: number, z: number, prog: number): boolean {
    return SIDES.some(d => {
      const [ex, ey] = [x + DX[d], y + DY[d]]
      return this.na(ex, ey).some(
        w =>
          w.z !== undefined &&
          Math.abs(z - grunt(w, ex + 0.5, ey + 0.5)) < prog + 0.1 &&
          szkicNaMapie(w).porty.some(p => p.d === opposite(d) && p.x + w.x === ex && p.y + w.y === ey)
      )
    })
  }
}

/** Auto przy bramkach ociera się o wyspę albo o skraj placu: gdzie wtedy jest jego środek; null, gdy jedzie swoim pasem */
function przyWyspie(w: Wezel, x0: number, y0: number, x: number, y: number): {x: number; y: number; angle: number} | null {
  const pl = placNa(w)
  const [byl, {s, o}] = [naPlacu(pl, w, x0, y0), naPlacu(pl, w, x, y)]
  // Kto jedzie polem obok placu, ten zostaje za barierką
  const obok = Math.abs(byl.o) > skrajPlacu(pl, byl.s) + 0.15
  const na = obok ? Math.sign(byl.o) * Math.max(Math.abs(o), skrajPlacu(pl, s) + POL_AUTA) : miedzyWyspami(pl, s, o, POL_AUTA).o
  if (Math.abs(na - o) < 1e-6) return null
  return {...zPlacu(pl, w, s, na), angle: kat(kierunekPlacu(w))}
}

/** Poziom gruntu pod jezdnią wiaduktu: prosta między ziemią na jednym i na drugim końcu */
function grunt({x, y, turn, n, z}: Wezel, px: number, py: number): number {
  if (!z) return 0
  const s = [px - x, py - y, x + n - px, y + n - py][turn & 3]!
  return z[0] + (z[1] - z[0]) * Math.min(1, Math.max(0, s / n))
}
