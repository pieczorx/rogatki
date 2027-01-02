import {
  CHUNK,
  CHUNK_TILES,
  chunkAt,
  chunkKey,
  clamp,
  countDirs,
  type Dir,
  DIRS,
  dirsOf,
  DX,
  DY,
  hasDir,
  isDiagonal,
  LIMIT,
  opposite,
  type Point,
  SIDES,
  SKOSY,
  tileIndex,
  toChunk,
  turn,
  turnBetween,
  UX,
  UY
} from './geo.ts'
import {krokSkosu, type Ksztalt, PLASTER, polaSkosu, poleSkosu, rzad, rzedy, srodekSkosu, zalom, zaZalomem} from './ukos.ts'
import {dol, type PoleWiaduktu} from './wiadukty.ts'
import {carAt, carMask, drogaPod, roadType} from './drogi.ts'
import {hash} from './random.ts'
import {crossesCleanly} from './rail.ts'

// Jedno źródło prawdy o tym, gdzie na polu biegnie który pas, w którą stronę, dokąd z niego wolno i gdzie się staje.
// Korzysta z tego rysunek, ruch w tle, światła, tramwaje w jezdni i serwer. Opis i przykłady: docs/DROGI.md

/** Szerokość pasa na szerokiej drodze */
export const PAS = 0.29
/** Na zwykłej ulicy auto jedzie tyle w prawo od osi */
export const BOK = 0.138
/** Przód auta staje tyle przed krawędzią skrzyżowania */
export const LINIA = 0.31
/** Na tylu polach droga płynnie zmienia szerokość */
const ZWEZENIE = 3
/** Droga z barierą jest szybka, więc pasy schodzą się na niej dwa razy dłużej */
const ZWEZENIE_SZYBKIEJ = 6
/** Na tylu polach ta droga dopasowuje się do węższej */
export const zwezenieNa = (p: Pick<Przekroj, 'srodek'>): number => (p.srodek === 'bariera' ? ZWEZENIE_SZYBKIEJ : ZWEZENIE)

// --- Przekroje ---

export type RodzajPasa = 'auto' | 'bus' | 'tramwaj'

export interface Pas {
  /** Środek pasa od lewej krawędzi drogi, patrząc w jej kierunku */
  at: number
  /** 1 = jedzie w kierunku drogi, -1 = pod niego */
  way: 1 | -1
  rodzaj: RodzajPasa
}

/** Co rozdziela kierunki. Na torowisku kładzie się tory: jeden środkiem środkowego pola albo dwa na dwóch polach obok siebie. */
export type Srodek = 'linia' | 'zielen' | 'bariera' | 'torowisko'

/** Przekrój drogi. Numer leży w warstwie `pasy`, więc kolejność się nie zmienia, a nowe idą na koniec (najwyżej 31). */
export interface Przekroj {
  id: number
  key: string
  name: string
  /** Napis na znaku: 2+2 */
  znak: string
  /** Ile pól obok siebie zajmuje */
  wide: number
  /** Od lewej do prawej */
  pasy: readonly Pas[]
  srodek: Srodek
  /** Połowa szerokości pasa rozdziału */
  przerwa: number
  /** Szerokość pasa awaryjnego po każdej stronie; 0 = nie ma */
  awaryjny: number
  /** Połowa szerokości całej jezdni razem z tym, co rozdziela kierunki */
  half: number
  /** O tyle pól odsuwa się środek łuku od wewnętrznej krawędzi */
  luk: number
  level: number
  /** Na jakich nawierzchniach wolno; klucze z drogi.ts */
  roads: readonly string[]
  /** Ile razy cena nawierzchni za pole */
  razy: number
  joke: string
}

type Wzor = Omit<Przekroj, 'id' | 'pasy' | 'half'>

/** Droga w dwie strony: `n` pasów w każdą, a gdy podano `bus`, ostatni od osi jest dla autobusów */
const dwie = (id: number, n: number, w: Wzor, bus = false): Przekroj => {
  const strona = (way: 1 | -1): Pas[] =>
    Array.from({length: n}, (_, i) => ({
      at: w.wide / 2 + way * (w.przerwa + PAS * (i + 0.5)),
      way,
      rodzaj: bus && i === n - 1 ? 'bus' : 'auto'
    }))
  return {...w, id, pasy: [...strona(-1).reverse(), ...strona(1)], half: w.przerwa + PAS * n + w.awaryjny}
}
const TWARDE = ['plyty', 'asfalt', 'kostka', 'trylinka', 'ekspresowka', 'autostrada'] as const
const ASFALTY = ['asfalt', 'ekspresowka', 'autostrada'] as const
const SZYBKIE = ['ekspresowka', 'autostrada'] as const

export const PRZEKROJE: readonly Przekroj[] = [
  {
    id: 1,
    key: 'jedno',
    name: 'Jednokierunkowa',
    znak: '1',
    wide: 1,
    pasy: [{at: 0.5, way: 1, rodzaj: 'auto'}],
    srodek: 'linia',
    przerwa: 0,
    awaryjny: 0,
    half: 0.29,
    luk: 0,
    level: 3,
    roads: TWARDE,
    razy: 1,
    joke: 'Listonosz jeździ nią tyłem.'
  },
  {
    id: 2,
    key: 'jedno-2',
    name: 'Jednokierunkowa, dwa pasy',
    znak: '2',
    wide: 1,
    pasy: [
      {at: 0.355, way: 1, rodzaj: 'auto'},
      {at: 0.645, way: 1, rodzaj: 'auto'}
    ],
    srodek: 'linia',
    przerwa: 0,
    awaryjny: 0,
    half: 0.29,
    luk: 0,
    level: 4,
    roads: ASFALTY,
    razy: 1.1,
    joke: 'Dwa pasy, jeden kierunek, zero wymówek.'
  },
  {
    id: 3,
    key: '2+1',
    name: 'Dwa plus jeden',
    znak: '2+1',
    wide: 1,
    pasy: [
      {at: 0.22, way: -1, rodzaj: 'auto'},
      {at: 0.5, way: 1, rodzaj: 'auto'},
      {at: 0.78, way: 1, rodzaj: 'auto'}
    ],
    srodek: 'linia',
    przerwa: 0,
    awaryjny: 0,
    half: 0.42,
    luk: 0,
    level: 6,
    roads: ASFALTY,
    razy: 1.4,
    joke: 'Szwedzki patent. Traktor zostaje z prawej.'
  },
  dwie(4, 2, {
    key: '2+2',
    name: 'Aleja z trawnikiem',
    znak: '2+2',
    wide: 2,
    srodek: 'zielen',
    przerwa: 0.14,
    awaryjny: 0,
    luk: 1,
    level: 6,
    roads: ['asfalt', 'ekspresowka'],
    razy: 1.25,
    joke: 'Trawnik kosi się raz w roku, w godzinach szczytu.'
  }),
  dwie(5, 2, {
    key: '2+2-bariera',
    name: 'Dwupasmówka z barierą',
    znak: '2+2',
    wide: 2,
    srodek: 'bariera',
    przerwa: 0.07,
    awaryjny: 0.2,
    luk: 2,
    level: 8,
    roads: SZYBKIE,
    razy: 1.35,
    joke: 'Pas awaryjny: tu się dzwoni do szwagra.'
  }),
  dwie(6, 2, {
    key: '2+t+2',
    name: 'Aleja z jednym torem',
    znak: '2+T+2',
    wide: 3,
    srodek: 'torowisko',
    przerwa: 0.54,
    awaryjny: 0,
    // Na ciaśniejszym łuku tramwaj, który umie skręcać tylko po skosie, zjechałby z zieleńca na pas
    luk: 2,
    level: 8,
    roads: ['asfalt'],
    razy: 1.2,
    joke: 'Tramwaj wraca tym samym torem, więc drugi musi poczekać.'
  }),
  dwie(7, 3, {
    key: '3+3',
    name: 'Aleja 3+3',
    znak: '3+3',
    wide: 3,
    srodek: 'zielen',
    przerwa: 0.2,
    awaryjny: 0,
    luk: 1,
    level: 10,
    roads: ['asfalt', 'ekspresowka'],
    razy: 1.3,
    joke: 'Środkowy zawsze zajęty, prawy zawsze pusty.'
  }),
  dwie(8, 3, {
    key: '3+3-bariera',
    name: 'Trzypasmówka',
    znak: '3+3',
    wide: 3,
    srodek: 'bariera',
    przerwa: 0.07,
    awaryjny: 0.24,
    luk: 2,
    level: 12,
    roads: SZYBKIE,
    razy: 1.4,
    joke: 'Prawy pas jest legendą. Nikt go nie widział w użyciu.'
  }),
  dwie(
    9,
    3,
    {
      key: '2+2-bus',
      name: 'Aleja z buspasem',
      znak: '2+2+BUS',
      wide: 3,
      srodek: 'zielen',
      przerwa: 0.16,
      awaryjny: 0,
      luk: 1,
      level: 9,
      roads: ['asfalt'],
      razy: 1.35,
      joke: 'Autobus jedzie. Reszta patrzy i rozważa bilet miesięczny.'
    },
    true
  ),
  dwie(10, 4, {
    key: '4+4',
    name: 'Aleja 4+4',
    znak: '4+4',
    wide: 4,
    srodek: 'zielen',
    przerwa: 0.24,
    awaryjny: 0,
    luk: 1,
    level: 14,
    roads: ['asfalt', 'ekspresowka'],
    razy: 1.35,
    joke: 'Pieszy zaczyna przechodzić w poniedziałek.'
  }),
  dwie(11, 4, {
    key: '4+4-bariera',
    name: 'Ośmiopasmówka',
    znak: '4+4',
    wide: 4,
    srodek: 'bariera',
    przerwa: 0.09,
    awaryjny: 0.26,
    luk: 2,
    level: 16,
    roads: ['autostrada'],
    razy: 1.45,
    joke: 'Osiem pasów i korek na wszystkich.'
  }),
  dwie(12, 4, {
    key: '4+t+4',
    name: 'Szeroka aleja z jednym torem',
    znak: '4+T+4',
    wide: 5,
    srodek: 'torowisko',
    przerwa: 0.54,
    awaryjny: 0,
    luk: 1,
    level: 18,
    roads: ['asfalt'],
    razy: 1.4,
    joke: 'Osiem pasów dla aut i jeden dla tych, którzy się spieszą.'
  }),
  dwie(13, 2, {
    key: '2+tt+2',
    name: 'Aleja z torowiskiem',
    znak: '2+TT+2',
    wide: 4,
    srodek: 'torowisko',
    przerwa: 1.04,
    awaryjny: 0,
    luk: 2,
    level: 8,
    roads: ['asfalt'],
    razy: 1.2,
    joke: 'Tramwaj jedzie środkiem i patrzy na korek z góry.'
  }),
  dwie(14, 4, {
    key: '4+tt+4',
    name: 'Aleja wszystkiego naraz',
    znak: '4+TT+4',
    wide: 6,
    srodek: 'torowisko',
    przerwa: 1.04,
    awaryjny: 0,
    luk: 1,
    level: 18,
    roads: ['asfalt'],
    razy: 1.4,
    joke: 'Zmieścił się nawet tramwaj, i to w obie strony. Zabrakło miejsca na miasto.'
  })
]
export const przekroj = (id: number): Przekroj | undefined => PRZEKROJE[id - 1]
/** Osie torów w alei, w polach od osi drogi w prawo. Dwa tory leżą obok siebie, po jednym w każdą stronę. */
export const osieTorow = (p: Przekroj, skos = false): readonly number[] =>
  // Na skos sąsiednie rzędy pól są bliżej siebie, więc dwa tory biorą po co drugim
  p.srodek !== 'torowisko' ? [] : p.wide % 2 ? [0] : skos ? [-Math.SQRT1_2, Math.SQRT1_2] : [-0.5, 0.5]
export const SZEROKIE = Math.max(...PRZEKROJE.map(p => p.wide))

// --- Zapis na polu ---

/**
 * Co mówi o polu warstwa `pasy`: 16 bitów, a zero to zwykła droga, której kształt i pasy wynikają z maski `road`.
 * Droga szersza niż pole składa się z plastrów w poprzek: `kol` to numer pola od lewej, patrząc w kierunku `dir`.
 */
export type Zapis =
  /** Kierunek na skos ma tylko droga na jedno pole */
  | {rola: 'prosta'; przekroj: Przekroj; dir: Dir; kol: number}
  /** Szeroka droga na skos: `kol` to rząd pól od lewej, a pośrodku leży oś. Układ rzędów opisuje ukos.ts. */
  | {rola: 'skos'; przekroj: Przekroj; dir: Dir; kol: number}
  /** Załamanie szerokiej drogi o 45°; `dir` to wjazd od strony prostej, a `dx, dy` miejsce w prostokącie */
  | {rola: 'zalom'; przekroj: Przekroj; dir: Dir; prawo: boolean; dx: number; dy: number}
  /** Łuk o 90°: kwadrat `wide + luk` pól; `dir` to wjazd, a `dx, dy` miejsce w kwadracie */
  | {rola: 'luk'; przekroj: Przekroj; dir: Dir; prawo: boolean; dx: number; dy: number}
  | {rola: 'skrzyzowanie'; dx: number; dy: number; w: number; h: number}
  /** Pole pod rondem albo węzłem: resztę wie `Wezel` */
  | {rola: 'wezel'}

export const zapisz = (z: Zapis | null): number => {
  if (!z) return 0
  if (z.rola === 'prosta' || z.rola === 'skos') return (z.przekroj.id << 8) | ((z.dir >> 1) << 6) | ((z.dir & 1) << 4) | z.kol
  if (z.rola === 'zalom') return 0xc000 | (z.przekroj.id << 9) | ((z.dir >> 1) << 7) | (Number(z.prawo) << 6) | (z.dx << 3) | z.dy
  if (z.rola === 'luk') return 0x4000 | (z.przekroj.id << 9) | ((z.dir >> 1) << 7) | (Number(z.prawo) << 6) | (z.dx << 3) | z.dy
  if (z.rola === 'skrzyzowanie') return 0x8000 | ((z.w - 1) << 9) | ((z.h - 1) << 6) | (z.dx << 3) | z.dy
  return 0xc000
}

const znane = new Map<number, Zapis | null>()
export function czytaj(code: number): Zapis | null {
  let z = znane.get(code)
  if (z === undefined) znane.set(code, (z = rozpakuj(code)))
  return z
}
function rozpakuj(code: number): Zapis | null {
  const rola = code >> 14
  if (rola === 0) {
    const p = przekroj((code >> 8) & 31)
    if (!p) return null
    const dir = (((code >> 6) & 3) * 2 + ((code >> 4) & 1)) as Dir
    return {rola: p.wide > 1 && isDiagonal(dir) ? 'skos' : 'prosta', przekroj: p, dir, kol: code & 7}
  }
  // Pole pod węzłem ma same zera, więc numer przekroju mówi, że to załamanie
  if (rola === 1 || (rola === 3 && ((code >> 9) & 31) > 0)) {
    const p = przekroj((code >> 9) & 31)
    if (!p) return null
    return {
      rola: rola === 1 ? 'luk' : 'zalom',
      przekroj: p,
      dir: (((code >> 7) & 3) * 2) as Dir,
      prawo: ((code >> 6) & 1) === 1,
      dx: (code >> 3) & 7,
      dy: code & 7
    }
  }
  if (rola === 2) return {rola: 'skrzyzowanie', dx: (code >> 3) & 7, dy: code & 7, w: ((code >> 9) & 7) + 1, h: ((code >> 6) & 7) + 1}
  return {rola: 'wezel'}
}

/** Zapis pola, które należy do czegoś szerszego niż ono samo */
export const szeroki = (z: Zapis | null): z is Zapis => z !== null && (z.rola !== 'prosta' || z.przekroj.wide > 1)

/** O ile w prawo od osi drogi leży punkt pola, `u, v` od jego środka; null na łuku, skrzyżowaniu i pod węzłem */
export function odOsiDrogi(z: Zapis, u: number, v: number): number | null {
  if (z.rola !== 'prosta' && z.rola !== 'skos') return null
  const {przekroj: p, dir, kol} = z
  const r = turn(dir, 2)
  return (z.rola === 'skos' ? rzad(p.wide, kol) : kol + 0.5 - p.wide / 2) + u * UX[r]! + v * UY[r]!
}

// --- Widok świata ---

/** To, co pasy muszą wiedzieć o świecie. Serwer i klient podają to ze swoich danych. */
export interface PasyView {
  road(x: number, y: number): number
  rail(x: number, y: number): number
  tram(x: number, y: number): number
  surface(x: number, y: number): number
  /** Warstwa `pasy` */
  pasy(x: number, y: number): number
  /** Ilu ludzi mieszka w miejscowości na tym polu; od tego zależą światła */
  people(x: number, y: number): number
  /** Ronda i węzły, które choć kawałkiem leżą na tym polu: na ziemi albo nad nią */
  wezly?(x: number, y: number): readonly Plyta[]
  /** Pasy, które rondo albo węzeł wystawia na krawędzi pola */
  porty?(x: number, y: number, d: Dir): readonly Przeciecie[]
  /** Wiadukt pod tor; droga przechodzi pod nim, jakby toru nie było */
  wiadukt?(x: number, y: number): PoleWiaduktu | undefined
}

/** Ramiona jezdni; chodnik, który do niej dochodzi, ramieniem nie jest */
export const jezdnia = (v: Pick<PasyView, 'road' | 'surface'>, x: number, y: number): number => carMask(v, x, y)
export const polaczone = (v: Pick<PasyView, 'road' | 'surface'>, x: number, y: number, d: Dir): boolean =>
  hasDir(jezdnia(v, x, y), d) && hasDir(v.road(x + DX[d], y + DY[d]), opposite(d))

/** Skrzyżowanie: zwykłe pole z trzema ramionami albo blok pól, na których przecięły się szersze drogi */
export function toSkrzyzowanie(v: Pick<PasyView, 'road' | 'surface' | 'pasy'>, x: number, y: number): boolean {
  const z = czytaj(v.pasy(x, y))
  return z ? z.rola === 'skrzyzowanie' : countDirs(jezdnia(v, x, y)) > 2
}

// --- Linie ---

/** Linia jazdy: łamana gęsta na tyle, że auto na niej nie szarpie */
export interface Linia {
  /** Po cztery liczby na punkt: x, y, wysokość nad gruntem, kąt (rośnie w prawo i nigdy nie przeskakuje) */
  p: readonly number[]
  /** Droga od początku do każdego punktu */
  s: readonly number[]
  long: number
}

export interface Miejsce {
  x: number
  y: number
  z: number
  angle: number
}

export function naLinii(l: Linia, s: number, out: Miejsce): Miejsce {
  const n = l.s.length
  let i = 1
  if (n > 8) {
    // Połowienie, bo linie węzłów mają setki punktów
    let [a, b] = [1, n - 1]
    while (a < b) {
      const m = (a + b) >> 1
      if (l.s[m]! < s) a = m + 1
      else b = m
    }
    i = a
  } else while (i < n - 1 && l.s[i]! < s) i++
  const [s0, s1] = [l.s[i - 1]!, l.s[i]!]
  const t = s1 > s0 ? (s - s0) / (s1 - s0) : 0
  const k = clamp(t, 0, 1)
  const [a, b] = [(i - 1) * 4, i * 4]
  const {p} = l
  out.x = p[a]! + (p[b]! - p[a]!) * t
  out.y = p[a + 1]! + (p[b + 1]! - p[a + 1]!) * t
  out.z = p[a + 2]! + (p[b + 2]! - p[a + 2]!) * k
  out.angle = p[a + 3]! + (p[b + 3]! - p[a + 3]!) * k
  return out
}

export const kat = (d: Dir): number => Math.atan2(DY[d], DX[d])

/** Rysik: prowadzi linię po prostych, łukach i esach. Tak samo rysuje się pas na skrzyżowaniu i ślimak na węźle. */
export class Rysik {
  readonly #p: number[]
  readonly #s: number[] = [0]
  x: number
  y: number
  z: number
  angle: number

  constructor(x: number, y: number, angle: number, z = 0) {
    this.x = x
    this.y = y
    this.z = z
    this.angle = angle
    this.#p = [x, y, z, angle]
  }

  get long(): number {
    return this.#s.at(-1)!
  }

  #dalej(x: number, y: number, z: number, angle: number): void {
    const step = Math.hypot(x - this.x, y - this.y)
    if (step < 1e-9) return
    this.#p.push(x, y, z, angle)
    this.#s.push(this.long + step)
    Object.assign(this, {x, y, z, angle})
  }

  /** `z` to wysokość na końcu; droga wznosi się łagodnie na początku i na końcu */
  prosto(long: number, z = this.z): this {
    if (long <= 1e-6) return this
    const {x, y, angle, z: z0} = this
    const [c, s] = [Math.cos(angle), Math.sin(angle)]
    const n = Math.abs(z - z0) > 1e-4 ? Math.max(4, Math.ceil(long * 3)) : 1
    for (let i = 1; i <= n; i++) {
      const t = i / n
      this.#dalej(x + c * long * t, y + s * long * t, z0 + (z - z0) * lagodnie(t), angle)
    }
    return this
  }

  /** `by` w radianach, dodatni skręca w prawo */
  luk(radius: number, by: number, z = this.z): this {
    if (Math.abs(by) < 1e-6) return this
    const {angle, z0, ox, oy} = {
      angle: this.angle,
      z0: this.z,
      ox: this.x - Math.sin(this.angle) * radius * Math.sign(by),
      oy: this.y + Math.cos(this.angle) * radius * Math.sign(by)
    }
    const n = Math.max(3, Math.ceil(Math.abs(by) / 0.17), Math.ceil((Math.abs(by) * radius) / 0.35))
    for (let i = 1; i <= n; i++) {
      const t = i / n
      const a = angle + by * t
      this.#dalej(
        ox + Math.sin(a) * radius * Math.sign(by),
        oy - Math.cos(a) * radius * Math.sign(by),
        z0 + (z - z0) * (Math.abs(z - z0) > 1e-4 ? lagodnie(t) : t),
        a
      )
    }
    return this
  }

  /** Przejście w bok o `side` (dodatni w prawo) na odcinku `long`, zakończone w tym samym kierunku */
  esy(long: number, side: number, z = this.z): this {
    if (Math.abs(side) < 1e-4) return this.prosto(long, z)
    const {x, y, angle, z: z0} = this
    const [c, s] = [Math.cos(angle), Math.sin(angle)]
    const n = Math.max(6, Math.ceil(long / 0.12))
    for (let i = 1; i <= n; i++) {
      const t = i / n
      const [f, b] = [long * t, side * lagodnie(t)]
      this.#dalej(x + c * f - s * b, y + s * f + c * b, z0 + (z - z0) * lagodnie(t), angle + Math.atan2(side * 6 * t * (1 - t), long))
    }
    return this
  }

  linia(): Linia {
    return {p: this.#p, s: this.#s, long: this.long}
  }
}

export const lagodnie = (t: number): number => t * t * (3 - 2 * t)

/** Punkt na krawędzi pola i kierunek, w którym się ją przekracza */
export interface Brama {
  x: number
  y: number
  d: Dir
}

/** Sinus, cosinus i tangens połowy kąta skrętu o 0, 45, 90 i 135 stopni */
const SIN = [0, Math.SQRT1_2, 1, Math.SQRT1_2] as const
const COS = [1, Math.SQRT1_2, 0, -Math.SQRT1_2] as const
const TAN = [0, Math.SQRT2 - 1, 1, Math.SQRT2 + 1] as const

/** Najprostsza linia między dwiema bramami: prosta, esy, łuk z dojazdem albo nawrót */
export function polacz(a: Brama, b: Brama): Linia {
  const [f, r] = [a.d, turn(a.d, 2)]
  const [dx, dy] = [b.x - a.x, b.y - a.y]
  const ahead = dx * UX[f]! + dy * UY[f]!
  const side = dx * UX[r]! + dy * UY[r]!
  const pen = new Rysik(a.x, a.y, kat(a.d))
  const by = turnBetween(a.d, b.d)
  if (by === 0) return pen.esy(ahead, side).linia()
  if (by === -4) {
    const radius = Math.abs(side) / 2
    const far = Math.max(0.05, ahead)
    return pen
      .prosto(far)
      .luk(radius, Math.PI * Math.sign(side))
      .prosto(far - ahead)
      .linia()
  }
  // Łuk styczny do obu dróg: tyle jest do punktu, w którym się przecinają, i tyle od niego
  const k = Math.abs(by) as 1 | 2 | 3
  const za = Math.abs(side) / SIN[k]
  const przed = ahead - za * COS[k]
  const styczna = Math.max(0, Math.min(przed, za))
  return pen
    .prosto(przed - styczna)
    .luk(styczna / TAN[k], (Math.PI / 4) * by)
    .prosto(za - styczna)
    .linia()
}

/** Klucz miejsca, w którym spotykają się dwa odcinki: punkt, kierunek i poziom */
export const styk = (x: number, y: number, d: Dir, z = 0): number =>
  ((Math.round((x + LIMIT) * 64) * 2 ** 20 + Math.round((y + LIMIT) * 64)) * 8 + d) * 16 + Math.round(z * 4)

// --- Odcinki i płyty ---

/** Skręt na skrzyżowaniu: 0 prosto, 1 w prawo, -1 w lewo, 2 zawraca */
export type Skret = -1 | 0 | 1 | 2

/** Kawałek pasa w obrębie jednej płyty, zawsze w kierunku jazdy */
export interface Odcinek {
  rodzaj: RodzajPasa
  /** Styki: koniec jednego odcinka jest początkiem następnego */
  od: number
  do: number
  linia: Linia
  /** Kierunek na wjeździe i na wyjeździe */
  wjazd: Dir
  wyjazd: Dir
  skret: Skret
  /** Numer pasa w przekroju, od lewej; -1 poza przekrojem */
  nr: number
  /** Tu staje przód auta, licząc od początku; za linią jest skrzyżowanie albo tor */
  stop?: number
  /** Pod kołami leżą szyny tramwaju */
  szyny?: boolean
  /** Pole przejazdu, przed którym się tu staje, gdy nie leży ono zaraz za końcem odcinka */
  tor?: Point
  /** Prowadzi przez skrzyżowanie: wjeżdża się dopiero, gdy droga jest wolna */
  krzyz?: boolean
  /** Włącza się do ruchu, który ma pierwszeństwo: styki, na których trzeba kogoś przepuścić */
  ustap?: readonly number[]
  /** Na skrzyżowaniu pod węzłem przepuszcza tych, którzy jadą prosto drogą */
  slaby?: boolean
  /** Biegnie dalej dookoła ronda */
  krag?: boolean
  /** Zaczyna się za szlabanem bramek: auta z tła stają przed nim na chwilę */
  bramka?: boolean
}

/** Kto ma pierwszeństwo na wlocie */
export type Znak = 'swiatla' | 'glowna' | 'ustap'

/** Pas przecinający krawędź: `o` to odległość od środka pola w prawo, patrząc na zewnątrz */
export interface Przeciecie {
  o: number
  out: boolean
  rodzaj: RodzajPasa
  nr: number
}

export interface Ramie {
  /** W którą stronę ramię odchodzi */
  d: Dir
  /** Pierwsze pole ramienia i ile pól ma szerokości, licząc wzdłuż krawędzi rosnąco */
  x: number
  y: number
  wide: number
  przekroj: Przekroj | null
  /** Dokładne miejsca pasów na krawędzi; oba od prawej strony jadącego */
  wloty: (Brama & {rodzaj: RodzajPasa; nr: number})[]
  wyloty: (Brama & {rodzaj: RodzajPasa; nr: number})[]
  znak: Znak
}

/** Miejsce na brzegu ronda albo węzła, w którym podłącza się droga: `wide` pól od (x, y) wzdłuż krawędzi, rosnąco */
export interface Port extends Point {
  d: Dir
  wide: number
}

/** Kawałek jezdni, który ma własne odcinki: pole, plaster szerokiej drogi, łuk, skrzyżowanie albo węzeł */
export interface Plyta {
  rodzaj: 'pole' | 'prosta' | 'luk' | 'skrzyzowanie' | 'wezel'
  x: number
  y: number
  w: number
  h: number
  odcinki: readonly Odcinek[]
  /** Pola, gdy nie wypełniają całego prostokąta: droga na skos i jej załamanie */
  pola?: readonly Point[]
  ramiona?: readonly Ramie[]
  porty?: readonly Port[]
  /** Bariera na głównej biegnie przez skrzyżowanie: z bocznej tylko w prawo */
  bariera?: boolean
}

/** Pasy, które pole wystawia na swojej krawędzi `d`, bez oglądania się na sąsiada */
export function przeciecia(v: PasyView, x: number, y: number, d: Dir): Przeciecie[] {
  const z = czytaj(v.pasy(x, y))
  if (!z || z.rola === 'skrzyzowanie')
    return hasDir(jezdnia(v, x, y), d)
      ? [
          {o: BOK, out: true, rodzaj: 'auto', nr: 0},
          {o: -BOK, out: false, rodzaj: 'auto', nr: 0}
        ]
      : []
  if (z.rola === 'wezel') return [...(v.porty?.(x, y, d) ?? [])]
  // Do skosu nic nie dochodzi z boku, a z jego końcem wiąże się tylko załamanie
  if (z.rola === 'skos' || (z.rola === 'zalom' && isDiagonal(d))) return []
  if (z.rola === 'luk' || z.rola === 'zalom')
    return bramyZakretu(x - z.dx, y - z.dy, z).flatMap(({w: from, na, pas, nr}) => {
      const list: Przeciecie[] = []
      const a = naKrawedzi(x, y, d, from)
      if (a !== null && opposite(from.d) === d) list.push({o: a, out: false, rodzaj: pas.rodzaj, nr})
      const b = naKrawedzi(x, y, d, na)
      if (b !== null && na.d === d) list.push({o: b, out: true, rodzaj: pas.rodzaj, nr})
      return list
    })
  const {przekroj: p, dir, kol} = z
  if (p.wide === 1) {
    if (!hasDir(jezdnia(v, x, y), d)) return []
    const k = d === dir ? 1 : -1
    return p.pasy.map((q, nr) => ({o: k * (q.at - 0.5), out: q.way === k, rodzaj: q.rodzaj, nr}))
  }
  if ((d & 3) !== (dir & 3)) return []
  const k = d === dir ? 1 : -1
  return p.pasy.flatMap((q, nr) => (Math.floor(q.at) === kol ? [{o: k * (q.at - kol - 0.5), out: q.way === k, rodzaj: q.rodzaj, nr}] : []))
}

/** Odległość bramy od środka krawędzi `d` tego pola, w prawo patrząc na zewnątrz; null, gdy leży na innej krawędzi */
function naKrawedzi(x: number, y: number, d: Dir, b: Point): number | null {
  const [cx, cy] = [x + 0.5 + DX[d] / 2, y + 0.5 + DY[d] / 2]
  if (Math.abs((b.x - cx) * DX[d] + (b.y - cy) * DY[d]) > 0.01) return null
  const r = turn(d, 2)
  const o = (b.x - cx) * DX[r] + (b.y - cy) * DY[r]
  return Math.abs(o) <= 0.5 ? o : null
}

/** To samo widziane z drugiej strony krawędzi: pasy sąsiada w układzie pola (x, y) */
const obce = (v: PasyView, x: number, y: number, d: Dir): Przeciecie[] =>
  polaczone(v, x, y, d) ? przeciecia(v, x + DX[d], y + DY[d], opposite(d)).map(q => ({...q, o: -q.o, out: !q.out})) : []

/**
 * Dopasowuje własne pasy do węższego sąsiada: skrajne prawe schodzą się z prawymi, a nadmiarowe z lewej zanikają,
 * wjeżdżając na ostatni wspólny pas. To jest „suwak”.
 */
export function zgraj(own: readonly Przeciecie[], other: readonly Przeciecie[]): Przeciecie[] {
  return own.map(q => {
    const right = (a: Przeciecie, b: Przeciecie): number => (q.out ? b.o - a.o : a.o - b.o)
    const [mine, his] = [own, other].map(list => list.filter(k => k.out === q.out && k.rodzaj !== 'tramwaj').toSorted(right))
    const to =
      his![
        Math.min(
          mine!.findIndex(k => k.nr === q.nr && k.o === q.o),
          his!.length - 1
        )
      ]
    return to ? {...q, o: to.o} : q
  })
}

/** Kto się dopasowuje: szersza droga do węższej, a do skrzyżowania nikt, bo ono samo przyjmuje, co dojedzie */
function dopasowane(v: PasyView, x: number, y: number, own: readonly Przeciecie[], id: number, d: Dir, list: Przeciecie[]): boolean {
  if (!list.length || toSkrzyzowanie(v, x + DX[d], y + DY[d])) return false
  const z = czytaj(v.pasy(x + DX[d], y + DY[d]))
  // Widać tylko tę kolumnę alei, która tu dochodzi, a cała aleja sama schodzi się klinem
  if (z?.rola === 'prosta' && z.przekroj.wide > 1) return false
  if (list.length !== own.length) return list.length < own.length
  const his = z && 'przekroj' in z ? z.przekroj.id : z ? 99 : 0
  return his < id
}

const brama = (x: number, y: number, d: Dir, o: number, out: boolean): Brama => {
  const r = turn(d, 2)
  return {x: x + 0.5 + DX[d] / 2 + UX[r]! * o, y: y + 0.5 + DY[d] / 2 + UY[r]! * o, d: out ? d : opposite(d)}
}

/** Pole, na które prowadzi koniec odcinka. Na skos przechodzi się przez sam róg, więc liczy się od niego. */
export const zaBrama = (x: number, y: number, d: Dir): Point =>
  isDiagonal(d)
    ? {x: Math.round(x) - (DX[d] < 0 ? 1 : 0), y: Math.round(y) - (DY[d] < 0 ? 1 : 0)}
    : {x: Math.floor(x + DX[d] * 0.02), y: Math.floor(y + DY[d] * 0.02)}

const SKRETY: Readonly<Record<number, Skret>> = {0: 0, 1: 1, [-1]: -1, 2: 1, [-2]: -1, [-4]: 2}

export function odcinek(a: Brama, b: Brama, rodzaj: RodzajPasa, nr: number, linia = polacz(a, b)): Odcinek {
  return {
    rodzaj,
    od: styk(a.x, a.y, a.d),
    do: styk(b.x, b.y, b.d),
    linia,
    wjazd: a.d,
    wyjazd: b.d,
    skret: SKRETY[turnBetween(a.d, b.d)]!,
    nr
  }
}

/** Linia zatrzymania na wyjeździe z pola w stronę `d` */
function staje(v: PasyView, x: number, y: number, d: Dir): number | null {
  const [nx, ny] = [x + DX[d], y + DY[d]]
  if (!hasDir(jezdnia(v, x, y), d)) return null
  if (toSkrzyzowanie(v, nx, ny)) return LINIA
  const rail = dol(v.wiadukt?.(nx, ny), 'rail', v.rail(nx, ny))
  if (!rail || v.rail(x, y) || !hasDir(v.road(nx, ny), d)) return null
  // Ukośny przejazd jest dłuższy, a skos ma do szyn dalej, bo wjeżdża przez róg
  const skos = (rail & SKOSY) !== 0
  return isDiagonal(d) ? (skos ? 0.02 : 0.57) : skos ? 0.78 : 0.16
}

const zLinia = (v: PasyView, x: number, y: number, o: Odcinek): Odcinek => {
  const far = staje(v, x, y, o.wyjazd)
  const szyny = v.tram(x, y) !== 0 && (hasDir(v.tram(x, y), o.wjazd) || hasDir(v.tram(x, y), opposite(o.wjazd)))
  return {...o, ...(far !== null && {stop: o.linia.long - far}), ...(szyny && {szyny: true})}
}

/** Zwykłe pole albo droga szeroka na jedno pole: kształt wynika z maski */
function pole(v: PasyView, x: number, y: number): Odcinek[] {
  const z = czytaj(v.pasy(x, y))
  const p = z?.rola === 'prosta' ? z.przekroj : null
  const dirs = dirsOf(jezdnia(v, x, y))
  if (!dirs.length) return []
  const edge = (d: Dir): Przeciecie[] => {
    const own = przeciecia(v, x, y, d)
    const his = obce(v, x, y, d)
    return dopasowane(v, x, y, own, p?.id ?? 0, d, his) ? zgraj(own, his) : own
  }
  const out: Odcinek[] = []
  if (dirs.length === 1) {
    // Ślepy koniec: zawraca się na środku pola
    const d = dirs[0]!
    const list = edge(d)
    const [to, from] = [list.find(q => q.out), list.find(q => !q.out)]
    if (!to || !from) return []
    const [a, b] = [brama(x, y, d, from.o, false), brama(x, y, d, to.o, true)]
    const far = isDiagonal(d) ? 0.727 : 0.52
    const linia = new Rysik(a.x, a.y, kat(a.d))
      .prosto(far)
      .luk(Math.abs(to.o - from.o) / 2, -Math.PI)
      .prosto(far)
      .linia()
    return [zLinia(v, x, y, odcinek(a, b, 'auto', -1, linia))]
  }
  const [a, b] = dirs as [Dir, Dir]
  const [ea, eb] = [edge(a), edge(b)]
  for (const [from, to, d, e] of [
    [ea, eb, a, b],
    [eb, ea, b, a]
  ] as const)
    for (const q of from) {
      if (q.out) continue
      const r = to.find(k => k.out && (p ? k.nr === q.nr : true))
      if (r) out.push(zLinia(v, x, y, odcinek(brama(x, y, d, q.o, false), brama(x, y, e, r.o, true), q.rodzaj, p ? q.nr : -1)))
    }
  return out
}

// --- Plaster szerokiej drogi ---

type Prosta = Extract<Zapis, {rola: 'prosta'}>
const tejSamej = (a: Prosta, code: number): boolean => zapisz(a) === code

/** Koniec prostego odcinka: ile plastrów stąd i do jakich pasów ma się dopasować */
function kres(v: PasyView, x: number, y: number, z: Prosta, d: Dir): {far: number; cel: Przeciecie[] | null} {
  let far = 0
  const dosc = zwezenieNa(z.przekroj) * 2
  while (far < dosc && tejSamej(z, v.pasy(x + DX[d] * (far + 1), y + DY[d] * (far + 1)))) far++
  if (far >= dosc) return {far, cel: null}
  const {przekroj: p, dir, kol} = z
  const r = turn(dir, 2)
  const k = d === dir ? 1 : -1
  const his: Przeciecie[] = []
  let blok = false
  let wezel = false
  for (let i = 0; i < p.wide; i++) {
    const [tx, ty] = [x + DX[d] * far + DX[r] * (i - kol), y + DY[d] * far + DY[r] * (i - kol)]
    if (polaczone(v, tx, ty, d)) {
      blok ||= toSkrzyzowanie(v, tx + DX[d], ty + DY[d])
      wezel ||= czytaj(v.pasy(tx + DX[d], ty + DY[d]))?.rola === 'wezel'
    }
    for (const q of obce(v, tx, ty, d)) his.push({...q, o: q.o + k * (i + 0.5 - p.wide / 2)})
  }
  const z2 = czytaj(v.pasy(x + DX[d] * (far + 1), y + DY[d] * (far + 1)))
  // Szersza schodzi się do węższej sama, a z tej widać tylko jej jedną kolumnę
  if (blok || !his.length || (z2?.rola === 'prosta' && z2.przekroj.wide > p.wide)) return {far, cel: null}
  const own = wUkladzie(p, k)
  const id = z2 && 'przekroj' in z2 ? z2.przekroj.id : 0
  // Węzeł jest narysowany z góry, więc przy tej samej liczbie pasów przesuwa się droga
  const mniej = his.length !== own.length ? his.length < own.length : wezel || id < p.id
  const cel = mniej ? zgraj(own, his) : null
  return {far, cel: cel?.some((q, i) => Math.abs(q.o - own[i]!.o) > 1e-3) ? cel : null}
}

/** Pasy przekroju na krawędzi plastra, `o` od osi drogi w prawo, patrząc na zewnątrz */
const wUkladzie = (p: Przekroj, k: 1 | -1): Przeciecie[] =>
  p.pasy.map((q, nr) => ({o: k * (q.at - p.wide / 2), out: q.way === k, rodzaj: q.rodzaj, nr}))

/** Jak bardzo w tym miejscu droga jest już dopasowana do tego, co ma na końcu */
export interface Plaster {
  przekroj: Przekroj
  dir: Dir
  /** Pierwsze pole plastra od lewej strony drogi, a na skos to na jej osi */
  x: number
  y: number
  /** Zwężenie na końcu (`przod`) i na początku; `cel` to miejsca pasów u sąsiada, od osi w prawo w kierunku `dir` */
  przod: Zwezenie | null
  tyl: Zwezenie | null
  /** Droga po prostu się kończy */
  slepy: {przod: boolean; tyl: boolean}
}
export interface Zwezenie {
  far: number
  long: number
  /** Dla każdego pasa nowe miejsce od osi drogi */
  cel: readonly number[]
}

export function plaster(v: PasyView, x: number, y: number): Plaster | null {
  const z = czytaj(v.pasy(x, y))
  if (z?.rola === 'skos') {
    const [c] = plastrySkosu(v, x, y, z)
    return c ? skosPlaster(v, c, z) : null
  }
  if (z?.rola !== 'prosta') return null
  const {przekroj: p, dir, kol} = z
  const r = turn(dir, 2)
  const [f, b] = [kres(v, x, y, z, dir), kres(v, x, y, z, opposite(dir))]
  const long = Math.min(zwezenieNa(p), (f.far + b.far + 1) / 2)
  const zw = (e: typeof f, k: 1 | -1): Zwezenie | null =>
    e.cel && {far: e.far, long, cel: e.cel.toSorted((q, w) => q.nr - w.nr).map(q => k * q.o)}
  const [x0, y0] = [x - DX[r] * kol, y - DY[r] * kol]
  const end = (e: typeof f, d: Dir): boolean =>
    e.far === 0 && Array.from({length: p.wide}, (_, i) => polaczone(v, x0 + DX[r] * i, y0 + DY[r] * i, d)).every(on => !on)
  return {
    przekroj: p,
    dir,
    x: x0,
    y: y0,
    przod: zw(f, 1),
    tyl: zw(b, -1),
    slepy: {przod: end(f, dir), tyl: end(b, opposite(dir))}
  }
}

/** Czy pasy na tym plastrze naprawdę się przesuwają, a nie dopiero zbliżają do zwężenia */
export const zwezaSie = (q: Plaster): boolean => [q.przod, q.tyl].some(z => z !== null && z.far < z.long)

/** Ile z dopasowania widać w miejscu `t` plastra (0 = początek, 1 = koniec w kierunku drogi) */
export const zwezenieW = (z: Zwezenie | null, t: number, przod: boolean): number =>
  z ? 1 - lagodnie(clamp((z.far + (przod ? 1 - t : t)) / z.long, 0, 1)) : 0

/** Środek pasa `nr` od osi drogi w miejscu `t` plastra */
export function pasW(q: Plaster, nr: number, t: number): number {
  const own = q.przekroj.pasy[nr]!.at - q.przekroj.wide / 2
  let o = own
  if (q.przod) o += (q.przod.cel[nr]! - own) * zwezenieW(q.przod, t, true)
  if (q.tyl) o += (q.tyl.cel[nr]! - own) * zwezenieW(q.tyl, t, false)
  return o
}

/** Punkt plastra: `o` od osi drogi w prawo, `t` wzdłuż */
export function punktPlastra(q: Plaster, o: number, t: number): Point {
  const {dir, przekroj: p} = q
  if (isDiagonal(dir)) return punktSkosu(q, dir, o, t)
  const r = turn(dir, 2)
  const side = (p.wide - 1) / 2 + o
  return {
    x: q.x + 0.5 + DX[r] * side + DX[dir] * (t - 0.5),
    y: q.y + 0.5 + DY[r] * side + DY[dir] * (t - 0.5)
  }
}

function plasterOdcinki(v: PasyView, q: Plaster): Odcinek[] {
  const {przekroj: p, dir} = q
  const out: Odcinek[] = []
  const r = turn(dir, 2)
  const skos = isDiagonal(dir)
  p.pasy.forEach((pas, nr) => {
    const [t0, t1] = pas.way === 1 ? [0, 1] : [1, 0]
    const d = pas.way === 1 ? dir : opposite(dir)
    const at = (t: number): Point => punktPlastra(q, pasW(q, nr, t), t)
    const [a, b] = [at(t0), at(t1)]
    const kol = Math.floor(pas.at)
    const [tx, ty] = [q.x + DX[r] * kol, q.y + DY[r] * kol]
    const slepy = pas.way === 1 ? q.slepy.przod : q.slepy.tyl
    if (slepy) {
      // Na końcu drogi zawraca się z lewego pasa na lewy
      const back = p.pasy.findIndex(k => k.way !== pas.way && Math.abs(k.at - p.wide / 2 + pas.at - p.wide / 2) < 0.01)
      const promien = (k: Pas): number => Math.abs(k.at - p.wide / 2)
      const wide = promien(pas) * 2
      if (back < 0 || wide > 1.2) return
      const c = punktPlastra(q, p.pasy[back]!.at - p.wide / 2, t0)
      // Wspólny środek łuków, więc dwa auta zawracające obok siebie dzieli cały pas
      const far = (skos ? PLASTER : 1) - 0.1 - Math.max(...p.pasy.map(promien).filter(k => k <= 0.6))
      const linia = new Rysik(a.x, a.y, kat(d))
        .prosto(far)
        .luk(wide / 2, -Math.PI)
        .prosto(far)
        .linia()
      out.push(odcinek({...a, d}, {...c, d: opposite(d)}, pas.rodzaj, nr, linia))
      return
    }
    let linia: Linia | undefined
    if (zwezaSie(q)) {
      const [pts, s] = [[] as number[], [0]]
      const n = 8
      for (let i = 0; i <= n; i++) {
        const t = t0 + ((t1 - t0) * i) / n
        const h = 0.01
        const [m, w] = [at(t - h * pas.way), at(t + h * pas.way)]
        const c = at(t)
        let angle = Math.atan2(w.y - m.y, w.x - m.x)
        const base = kat(d)
        while (angle - base > Math.PI) angle -= Math.PI * 2
        while (angle - base < -Math.PI) angle += Math.PI * 2
        if (i) s.push(s.at(-1)! + Math.hypot(c.x - pts.at(-4)!, c.y - pts.at(-3)!))
        pts.push(c.x, c.y, 0, angle)
      }
      linia = {p: pts, s, long: s.at(-1)!}
    }
    const o = odcinek({...a, d}, {...b, d}, pas.rodzaj, nr, linia)
    out.push(skos ? zTorem(v, o) : zLinia(v, tx, ty, o))
  })
  return out
}

// --- Łuk szerokiej drogi ---

/** Wewnętrzny narożnik kwadratu: wokół niego biegną wszystkie pasy. `r` to promień pasa, który leży `at` od lewej. */
export function srodekLuku(x: number, y: number, p: Przekroj, dir: Dir, prawo: boolean): Point & {promien(at: number): number} {
  const n = p.wide + p.luk
  const r = turn(dir, 2)
  const side = prawo ? 1 : -1
  return {
    x: x + n / 2 + (DX[r] * side - DX[dir]) * (n / 2),
    y: y + n / 2 + (DY[r] * side - DY[dir]) * (n / 2),
    promien: at => p.luk + (prawo ? p.wide - at : at)
  }
}

type Zakret = Extract<Zapis, {rola: 'luk' | 'zalom'}>
interface PasZakretu {
  w: Brama
  na: Brama
  pas: Pas
  nr: number
}

/** Skąd i dokąd prowadzą pasy zakrętu z rogiem w (x, y) */
const bramyZakretu = (x: number, y: number, z: Zakret): PasZakretu[] =>
  z.rola === 'luk' ? bramyLuku(x, y, z.przekroj, z.dir, z.prawo) : bramyZalomu(x, y, z.przekroj, z.dir, z.prawo)

function bramyLuku(x: number, y: number, p: Przekroj, dir: Dir, prawo: boolean): PasZakretu[] {
  const c = srodekLuku(x, y, p, dir, prawo)
  const r = turn(dir, 2)
  const side = prawo ? 1 : -1
  const dalej = turn(dir, 2 * side)
  return p.pasy.map((pas, nr) => {
    const radius = c.promien(pas.at)
    const a = {x: c.x - DX[r] * radius * side, y: c.y - DY[r] * radius * side}
    const b = {x: c.x + DX[dir] * radius, y: c.y + DY[dir] * radius}
    return pas.way === 1
      ? {w: {...a, d: dir}, na: {...b, d: dalej}, pas, nr}
      : {w: {...b, d: opposite(dalej)}, na: {...a, d: opposite(dir)}, pas, nr}
  })
}

export const ksztaltZalomu = (p: Przekroj, dir: Dir, prawo: boolean): Ksztalt => zalom(p.wide, p.half, dir, prawo)

/** Punkt na osi drogi biegnącej w stronę `d`, przesunięty o `o` w prawo */
const obokOsi = (at: Point, d: Dir, o: number): Point => {
  const r = turn(d, 2)
  return {x: at.x + UX[r]! * o, y: at.y + UY[r]! * o}
}

function bramyZalomu(x: number, y: number, p: Przekroj, dir: Dir, prawo: boolean): PasZakretu[] {
  const k = ksztaltZalomu(p, dir, prawo)
  // Liczone od środka pola plastra, tak samo jak pasy skosu, żeby styki wypadły co do bitu w tym samym miejscu
  const za = zaZalomem(k, x, y)
  return p.pasy.map((pas, nr) => {
    const o = pas.at - p.wide / 2
    const [a, b] = [obokOsi({x: x + k.a.x, y: y + k.a.y}, dir, o), punktSkosu(za, k.skos, o, 0)]
    return pas.way === 1
      ? {w: {...a, d: dir}, na: {...b, d: k.skos}, pas, nr}
      : {w: {...b, d: opposite(k.skos)}, na: {...a, d: opposite(dir)}, pas, nr}
  })
}

function zakretOdcinki(v: PasyView, x: number, y: number, z: Zakret): Odcinek[] {
  return bramyZakretu(x, y, z).map(({w, na, pas, nr}) => {
    const o = odcinek(w, na, pas.rodzaj, nr)
    if (isDiagonal(na.d)) return zTorem(v, o)
    const [tx, ty] = [Math.floor(na.x - DX[na.d] * 0.01), Math.floor(na.y - DY[na.d] * 0.01)]
    return zLinia(v, tx, ty, o)
  })
}

// --- Szeroka droga na skos ---

type Skosna = Extract<Zapis, {rola: 'skos'}>

/** Punkt plastra ze środkiem na polu `c`: `o` w prawo od osi, `t` od początku (0) do końca (1) */
const punktSkosu = (c: Point, d: Dir, o: number, t: number): Point => {
  const r = turn(d, 2)
  return {x: c.x + 0.5 + UX[r]! * o + DX[d] * (t - 0.5), y: c.y + 0.5 + UY[r]! * o + DY[d] * (t - 0.5)}
}

const pasySkosu = (v: PasyView, c: Point, z: Skosna): boolean => v.pasy(c.x, c.y) === zapisz({...z, kol: rzedy(z.przekroj.wide)})

/** Środkowe pola plastrów, na których leży to pole: rząd nieparzysty zachodzi na dwa. Pierwszy jest ten za nim. */
function plastrySkosu(v: PasyView, x: number, y: number, z: Skosna): Point[] {
  const k = z.kol - rzedy(z.przekroj.wide)
  const c = srodekSkosu(x, y, z.dir, k)
  return (k & 1 ? [c, krokSkosu(c, z.dir)] : [c]).filter(q => pasySkosu(v, q, z))
}

function skosPlaster(v: PasyView, c: Point, z: Skosna): Plaster {
  const {przekroj: p, dir} = z
  const kres = (d: Dir): boolean => !pasySkosu(v, krokSkosu(c, d), z) && !polaczone(v, c.x, c.y, d)
  return {przekroj: p, dir, x: c.x, y: c.y, przod: null, tyl: null, slepy: {przod: kres(dir), tyl: kres(opposite(dir))}}
}

/** Od osi toru do zderzaka czekającego auta: gdy tor idzie pod kątem prostym i gdy na ukos */
const PRZED_TOREM = [0.73, 1.28] as const
/**
 * Linia zatrzymania przed torem, który przecina skos. Na prostej tor leży zawsze zaraz za końcem odcinka, a tu każdy pas
 * mija go w innym miejscu plastra, więc szuka się go po drodze, a odcinek zapamiętuje pole przejazdu.
 */
function zTorem(v: PasyView, o: Odcinek): Odcinek {
  const {p, long} = o.linia
  const d = o.wyjazd
  const [ex, ey] = [p.at(-4)!, p.at(-3)!]
  for (let s = -long; s < 1.6; s += 0.2) {
    const [x, y] = [Math.floor(ex + UX[d]! * s), Math.floor(ey + UY[d]! * s)]
    const [w, road] = [v.wiadukt?.(x, y), v.road(x, y)]
    const tram = dol(w, 'tram', v.tram(x, y))
    // Przed tramwajem staje się tylko tam, gdzie przecina drogę, a nie tam, gdzie jedzie nią razem z autami
    const szyny = dol(w, 'rail', v.rail(x, y)) || (crossesCleanly(tram, road) ? tram : 0)
    if (!szyny || !road) continue
    const t = dirsOf(szyny)[0]!
    // Miejsce, w którym pas przecina oś toru, od końca odcinka
    const skret = UX[d]! * UY[t]! - UY[d]! * UX[t]!
    if (Math.abs(skret) < 0.01) continue
    const far = ((x + 0.5 - ex) * UY[t]! - (y + 0.5 - ey) * UX[t]!) / skret - PRZED_TOREM[isDiagonal(t) ? 0 : 1]
    if (far <= 0 && far >= -long) return {...o, stop: long + far, tor: {x, y}}
  }
  return o
}

// --- Skrzyżowanie ---

/** Które drogi schodzą się na bloku pól i jakimi pasami */
export function ramiona(v: PasyView, x: number, y: number, w: number, h: number): Ramie[] {
  const out: Ramie[] = []
  // Na skos dochodzą tylko zwykłe drogi, a te krzyżują się na jednym polu
  for (const d of w * h === 1 && v.road(x, y) & SKOSY ? DIRS : SIDES) {
    const along = d === 0 || d === 4
    let last: {ramie: Ramie; key: number} | null = null
    for (let i = 0; i < (along ? w : h); i++) {
      const [tx, ty] = [along ? x + i : d === 2 ? x + w - 1 : x, along ? (d === 4 ? y + h - 1 : y) : y + i]
      if (!polaczone(v, tx, ty, d)) {
        last = null
        continue
      }
      const [nx, ny] = [tx + DX[d], ty + DY[d]]
      const z = czytaj(v.pasy(nx, ny))
      const p = z?.rola === 'prosta' || z?.rola === 'luk' || z?.rola === 'zalom' ? z.przekroj : null
      // Pola jednej szerokiej drogi to jedno ramię; dwie wąskie obok siebie to dwa
      const key = p && p.wide > 1 ? (z!.rola === 'prosta' ? p.id * 8 + (z as Prosta).dir : p.id * 8 + 7) : -1
      if (!last || key < 0 || last.key !== key || last.ramie.wide >= p!.wide) {
        last = {key, ramie: {d, x: nx, y: ny, wide: 0, przekroj: p, wloty: [], wyloty: [], znak: 'glowna'}}
        out.push(last.ramie)
      }
      const {ramie} = last
      ramie.wide++
      for (const q of obce(v, tx, ty, d)) {
        const b = {...brama(tx, ty, d, q.o, q.out), rodzaj: q.rodzaj, nr: q.nr}
        ;(q.out ? ramie.wyloty : ramie.wloty).push(b)
      }
    }
  }
  for (const a of out) {
    // Od prawej strony jadącego
    const prawo = (b: Brama): number => b.x * UX[turn(b.d, 2)]! + b.y * UY[turn(b.d, 2)]!
    a.wloty.sort((p, q) => prawo(q) - prawo(p))
    a.wyloty.sort((p, q) => prawo(q) - prawo(p))
  }
  return out
}

const pasow = (a: Ramie): number => (a.przekroj ? a.przekroj.pasy.length : 2)

/** Od ilu mieszkańców na skrzyżowaniu czterech ulic stają światła */
export const SWIATLA_OD = 500

/** Widełki ze skosem: nikt nie jedzie na wprost, więc przelotowa jest para, która skręca najmniej. Oddaje trzecie ramię. */
const widelki = (list: readonly Ramie[]): Ramie | undefined =>
  list.length === 3 && list.some(a => isDiagonal(a.d)) && !list.some(a => list.some(b => b.d === opposite(a.d)))
    ? list.findLast(a => list.some(b => Math.abs(turnBetween(a.d, b.d)) === 2))
    : undefined

function rozdajZnaki(v: PasyView, x: number, y: number, list: readonly Ramie[]): boolean {
  const of = (axis: 0 | 2): number => Math.max(0, ...list.filter(a => (a.d & 2) === axis).map(pasow))
  const [ns, we] = [of(0), of(2)]
  const wide = (axis: 0 | 2): boolean => list.some(a => (a.d & 2) === axis && (a.przekroj?.wide ?? 1) > 1)
  const cztery = new Set(list.map(a => a.d)).size === 4
  const swiatla =
    !v.rail(x, y) && ((wide(0) && wide(2)) || (cztery && v.people(x, y) >= SWIATLA_OD && roadType(v.surface(x, y)).city === true))
  const boczne = widelki(list)
  for (const a of list) {
    if (boczne) {
      a.znak = a === boczne ? 'ustap' : 'glowna'
      continue
    }
    const [own, other] = (a.d & 2) === 0 ? [ns, we] : [we, ns]
    const naprzeciw = list.some(b => b.d === opposite(a.d))
    a.znak = swiatla
      ? 'swiatla'
      : own !== other
        ? own > other
          ? 'glowna'
          : 'ustap'
        : // Równe drogi: przelotowa ma pierwszeństwo przed kończącą się, a na krzyżu ta z północy na południe
          list.length === 3
          ? naprzeciw
            ? 'glowna'
            : 'ustap'
          : (a.d & 2) === 0
            ? 'glowna'
            : 'ustap'
  }
  return swiatla
}

interface Relacja {
  prosto: boolean
  prawo: boolean
  lewo: boolean
}

/** Co wolno z którego pasa; pasy od prawej. Skrajne skręcają, środkowe jadą prosto. */
export function przydziel(n: number, {prosto, prawo, lewo}: Relacja, naWprost: number): Relacja[] {
  const out = Array.from({length: n}, (): Relacja => ({prosto, prawo: false, lewo: false}))
  if (!n) return out
  out[0]!.prawo = prawo
  out[n - 1]!.lewo = lewo
  if (n > 1 && !prosto)
    // Bez jazdy na wprost pasy dzielą się między oba skręty
    out.forEach((o, i) => {
      if (prawo && (!lewo || i < Math.floor(n / 2))) o.prawo = true
      else if (lewo) o.lewo = true
    })
  if (prosto && lewo && n > 2) out[n - 1]!.prosto = false
  const wprost = (): number => out.filter(o => o.prosto).length
  if (lewo && n > 1 && wprost() > naWprost) out[n - 1]!.prosto = false
  if (prawo && n > 1 && wprost() > naWprost) out[0]!.prosto = false
  return out
}

function krzyz(v: PasyView, x: number, y: number, w: number, h: number): Plyta {
  const list = ramiona(v, x, y, w, h)
  const swiatla = rozdajZnaki(v, x, y, list)
  const naPrzelot = (a: Ramie): boolean =>
    a.przekroj?.srodek === 'bariera' && list.some(b => b.d === opposite(a.d) && b.przekroj === a.przekroj)
  // Bariera nie robi przerwy dla byle uliczki
  const bariera = !swiatla && list.some(naPrzelot)
  const out: Odcinek[] = []
  for (const a of list) {
    const d = opposite(a.d)
    const inne = (k: number): Ramie[] => list.filter(b => b.wyloty.length > 0 && b.d !== a.d && Math.sign(turnBetween(d, b.d)) === k)
    let [prosto, prawo, lewo] = [inne(0), inne(1), inne(-1)]
    if (bariera) {
      lewo = []
      if (!naPrzelot(a)) prosto = []
    }
    // Naprzeciw kilku dróg prosto znaczy: w tę najbliższą
    const bok = (b: Ramie): number => Math.abs((b.wyloty[0]!.x - a.wloty[0]!.x) * DY[d] + (b.wyloty[0]!.y - a.wloty[0]!.y) * DX[d])
    if (a.wloty.length) prosto.sort((p, q) => bok(p) - bok(q))
    const auta = (b: Ramie): Ramie['wyloty'] => {
      const own = b.wyloty.filter(k => k.rodzaj === 'auto')
      return own.length ? own : b.wyloty
    }
    const osobowe = a.wloty.filter(k => k.rodzaj === 'auto')
    const plan = przydziel(
      osobowe.length,
      {prosto: prosto.length > 0, prawo: prawo.length > 0, lewo: lewo.length > 0},
      prosto[0] ? auta(prosto[0]).length : 0
    )
    const dodaj = (from: Ramie['wloty'][number], to: Ramie['wyloty'][number] | undefined): void => {
      if (to) out.push({...odcinek(from, to, from.rodzaj, -1), krzyz: true, ...(v.tram(x, y) !== 0 && {szyny: true})})
    }
    let wprost = 0
    osobowe.forEach((from, i) => {
      const co = plan[i]!
      if (co.prosto) {
        const to = auta(prosto[0]!)
        dodaj(from, to[Math.min(wprost++, to.length - 1)])
      }
      if (co.prawo) for (const b of prawo) dodaj(from, auta(b)[prosto.length || lewo.length ? 0 : Math.min(i, auta(b).length - 1)])
      if (co.lewo) for (const b of lewo) dodaj(from, auta(b).at(-1))
    })
    for (const from of a.wloty.filter(k => k.rodzaj === 'bus')) {
      const bus = (b: Ramie): Ramie['wyloty'][number] => b.wyloty.find(k => k.rodzaj === 'bus') ?? b.wyloty[0]!
      if (prosto[0]) dodaj(from, bus(prosto[0]))
      for (const b of prawo) dodaj(from, bus(b))
    }
  }
  return {rodzaj: 'skrzyzowanie', x, y, w, h, odcinki: out, ramiona: list, bariera}
}

// --- Płyta pod polem ---

/** Kawałek jezdni na ziemi, do którego należy pole. To, co wisi nad nim, podaje `wezly`. */
export function plytaNa(v: PasyView, x: number, y: number): Plyta | null {
  if (!carAt(v, x, y)) return null
  const z = czytaj(v.pasy(x, y))
  if (z?.rola === 'wezel') return null
  if (z?.rola === 'skrzyzowanie') return krzyz(v, x - z.dx, y - z.dy, z.w, z.h)
  if (z?.rola === 'luk') {
    const n = z.przekroj.wide + z.przekroj.luk
    const [bx, by] = [x - z.dx, y - z.dy]
    return {rodzaj: 'luk', x: bx, y: by, w: n, h: n, odcinki: zakretOdcinki(v, bx, by, z)}
  }
  if (z?.rola === 'zalom') {
    const k = ksztaltZalomu(z.przekroj, z.dir, z.prawo)
    const [bx, by] = [x - z.dx, y - z.dy]
    const moje = k.pola.filter(q => v.pasy(bx + q.x, by + q.y) === zapisz({...z, dx: q.x, dy: q.y}))
    return {
      rodzaj: 'luk',
      x: bx,
      y: by,
      w: k.w,
      h: k.h,
      odcinki: zakretOdcinki(v, bx, by, z),
      pola: moje.map(q => ({x: bx + q.x, y: by + q.y}))
    }
  }
  if (z?.rola === 'skos') {
    const [c] = plastrySkosu(v, x, y, z)
    if (!c) return null
    const moje = polaSkosu(c, z.dir, z.przekroj.wide).filter((q, kol) => v.pasy(q.x, q.y) === zapisz({...z, kol}))
    const [xs, ys] = [moje.map(q => q.x), moje.map(q => q.y)]
    const [x0, y0] = [Math.min(...xs), Math.min(...ys)]
    return {
      rodzaj: 'prosta',
      x: x0,
      y: y0,
      w: Math.max(...xs) - x0 + 1,
      h: Math.max(...ys) - y0 + 1,
      odcinki: plasterOdcinki(v, skosPlaster(v, c, z)),
      pola: moje
    }
  }
  if (z?.rola === 'prosta' && z.przekroj.wide > 1) {
    const q = plaster(v, x, y)!
    const r = turn(q.dir, 2)
    const [ex, ey] = [q.x + DX[r] * (q.przekroj.wide - 1), q.y + DY[r] * (q.przekroj.wide - 1)]
    return {
      rodzaj: 'prosta',
      x: Math.min(q.x, ex),
      y: Math.min(q.y, ey),
      w: Math.abs(ex - q.x) + 1,
      h: Math.abs(ey - q.y) + 1,
      odcinki: plasterOdcinki(v, q)
    }
  }
  if (countDirs(jezdnia(v, x, y)) > 2) return krzyz(v, x, y, 1, 1)
  return {rodzaj: 'pole', x, y, w: 1, h: 1, odcinki: pole(v, x, y)}
}

/**
 * Na skos granica plastrów biegnie środkiem pól z rzędów nieparzystych, więc na takim polu leżą po kawałku dwie płyty.
 * Tu jest pole tej drugiej, której `plytaNa` nie oddaje.
 */
function drugaPlyta(v: PasyView, x: number, y: number): Point | null {
  const z = czytaj(v.pasy(x, y))
  if (z?.rola === 'skos') return plastrySkosu(v, x, y, z)[1] ?? null
  if (z?.rola !== 'zalom') return null
  const k = ksztaltZalomu(z.przekroj, z.dir, z.prawo)
  const c = zaZalomem(k, x - z.dx, y - z.dy)
  const n = rzedy(z.przekroj.wide)
  for (let i = -n; i <= n; i++) {
    const q = i & 1 ? poleSkosu(krokSkosu(c, k.skos, -1), k.skos, i) : null
    if (q?.x === x && q.y === y && czytaj(v.pasy(c.x, c.y))?.rola === 'skos') return c
  }
  return null
}

const NIC: readonly Plyta[] = []

const wejscia = new WeakMap<Plyta, Map<number, Odcinek[]>>()
/** Odcinki płyty według styku, na którym się kończą */
export function wchodzace(p: Plyta): ReadonlyMap<number, readonly Odcinek[]> {
  let out = wejscia.get(p)
  if (out) return out
  out = new Map()
  for (const o of p.odcinki) {
    const list = out.get(o.do)
    if (list) list.push(o)
    else out.set(o.do, [o])
  }
  wejscia.set(p, out)
  return out
}

/** Kwadrat mapy pasów: płyty pod jego polami i to, kiedy ostatnio coś się w nich zmieniło */
interface Wycinek {
  /** Undefined to pole, o które nikt jeszcze nie pytał */
  plyty: (Plyta | null | undefined)[]
  ile: number
  wersja: number
  /** Ktoś tu zaglądał od ostatniego sprzątania */
  uzyty: boolean
}

/** Co ktoś przeczytał z mapy pasów, żeby coś policzyć. Dopóki nic z tego się nie zmieni, wyszłoby mu to samo. */
export class Slad {
  readonly #mapa: MapaPasow
  readonly #skad = new Map<Wycinek, number>()
  #sprawdzony = -1

  constructor(mapa: MapaPasow) {
    this.#mapa = mapa
  }

  dodaj(w: Wycinek): void {
    if (!this.#skad.has(w)) this.#skad.set(w, w.wersja)
  }

  dolacz(inny: Slad): void {
    for (const [w, wersja] of inny.#skad) if (!this.#skad.has(w)) this.#skad.set(w, wersja)
  }

  get aktualny(): boolean {
    const {wersja} = this.#mapa
    if (this.#sprawdzony === wersja) return true
    for (const [w, kiedy] of this.#skad) if (w.wersja !== kiedy) return false
    this.#sprawdzony = wersja
    return true
  }
}

/** Skutki przebudowy sięgają tylu pól, bo tak daleko szybka droga szuka swojego końca, a płyta ma najwyżej taki bok */
const SKUTEK = ZWEZENIE_SZYBKIEJ * 2 + 3
const NAJWIEKSZA = 8
/** Tyle pól trzyma się w pamięci, czyli kilka naprawdę wielkich miast; potem odpadają te, w których dawno nikogo nie było */
const PAMIETA = 120_000

/** Pasy z pamięcią: ta sama płyta liczy się raz, dopóki ktoś nie przebuduje drogi */
export class MapaPasow {
  readonly #view: PasyView
  readonly #wycinki = new Map<number, Wycinek>()
  #ile = 0
  /** Kolejne pytania dotyczą zwykle tego samego kwadratu */
  #key = -1
  #ostatni: Wycinek | null = null
  #slad: Slad | null = null

  constructor(view: PasyView) {
    this.#view = view
  }

  /** Rośnie z każdą przebudową. Kto trzyma odcinki dłużej, sprawdza po `sledz`, czy zmieniło się coś akurat u niego. */
  wersja = 0

  #wycinek(x: number, y: number): Wycinek {
    const key = chunkAt(x, y)
    if (key !== this.#key) {
      let w = this.#wycinki.get(key)
      if (!w) this.#wycinki.set(key, (w = {plyty: [], ile: 0, wersja: this.wersja, uzyty: true}))
      this.#key = key
      this.#ostatni = w
    }
    const w = this.#ostatni!
    w.uzyty = true
    this.#slad?.dodaj(w)
    return w
  }

  /** Kiedy ostatnio mogło się coś zmienić w okolicy tego pola */
  kiedy(x: number, y: number): number {
    return this.#wycinek(x, y).wersja
  }

  /** Liczy coś i zapisuje, z których miejsc mapy to wynika; `slad` dokłada do tego, co wiadomo już skądinąd */
  sledz<T>(licz: () => T, slad = new Slad(this)): {wynik: T; slad: Slad} {
    const before = this.#slad
    this.#slad = slad
    try {
      return {wynik: licz(), slad}
    } finally {
      this.#slad = before
      before?.dolacz(slad)
    }
  }

  /** Ktoś korzysta z wyniku policzonego wcześniej, więc zależy od tego samego */
  dolicz(slad: Slad): void {
    this.#slad?.dolacz(slad)
  }

  /** Droga się zmieniła: w podanym prostokącie albo nie wiadomo gdzie. Skutki sięgają kilku pól dalej. */
  zapomnij(x0 = -Infinity, y0 = 0, x1 = 0, y1 = 0): void {
    if (x0 === -Infinity) {
      this.wersja++
      for (const w of this.#wycinki.values()) Object.assign(w, {plyty: [], ile: 0, wersja: this.wersja})
      this.#ile = 0
      return
    }
    this.zmiana(x0, y0, x1, y1)
    const [ax, ay, bx, by] = [x0 - SKUTEK + 1, y0 - SKUTEK + 1, x1 + SKUTEK, y1 + SKUTEK]
    for (let cx = toChunk(ax); cx <= toChunk(bx + NAJWIEKSZA); cx++)
      for (let cy = toChunk(ay); cy <= toChunk(by + NAJWIEKSZA); cy++) {
        const w = this.#wycinki.get(chunkKey(cx, cy))
        if (!w?.ile) continue
        for (let x = Math.max(ax, cx * CHUNK); x < Math.min(bx + NAJWIEKSZA, (cx + 1) * CHUNK); x++)
          for (let y = Math.max(ay, cy * CHUNK); y < Math.min(by + NAJWIEKSZA, (cy + 1) * CHUNK); y++) {
            const i = tileIndex(x, y)
            const p = w.plyty[i]
            // O płycie decyduje jej róg, żeby znikała cała albo wcale
            const [px, py] = p ? [p.x, p.y] : [x, y]
            if (p === undefined || px < ax || py < ay || px >= bx || py >= by) continue
            w.plyty[i] = undefined
            w.ile--
            this.#ile--
          }
      }
  }

  /** Płyty zostają te same, ale zmieniło się coś obok nich: ograniczenie prędkości albo dojazd do węzła */
  zmiana(x0: number, y0: number, x1: number, y1: number): void {
    this.wersja++
    for (let cx = toChunk(x0 - SKUTEK); cx <= toChunk(x1 + SKUTEK + NAJWIEKSZA); cx++)
      for (let cy = toChunk(y0 - SKUTEK); cy <= toChunk(y1 + SKUTEK + NAJWIEKSZA); cy++) {
        const w = this.#wycinki.get(chunkKey(cx, cy))
        if (w) w.wersja = this.wersja
      }
  }

  #zapisz(x: number, y: number, p: Plyta | null): void {
    const w = this.#wycinek(x, y)
    if (!w.plyty.length) w.plyty = Array.from({length: CHUNK_TILES})
    const i = tileIndex(x, y)
    if (w.plyty[i] === undefined) {
      w.ile++
      this.#ile++
    }
    w.plyty[i] = p
  }

  /** Najpierw odpadają kwadraty, do których nikt nie zajrzał od poprzedniego sprzątania */
  #sprzataj(): void {
    for (let i = 0; i < 2 && this.#ile > PAMIETA / 2; i++)
      for (const w of this.#wycinki.values()) {
        if (!w.uzyty) {
          this.#ile -= w.ile
          w.plyty = []
          w.ile = 0
          if (this.#ile <= PAMIETA / 2) return
        }
        w.uzyty = false
      }
  }

  /** Kawałek jezdni na ziemi */
  ziemia(x: number, y: number): Plyta | null {
    let p = this.#wycinek(x, y).plyty[tileIndex(x, y)]
    if (p !== undefined) return p
    p = plytaNa(this.#view, x, y)
    if (this.#ile > PAMIETA) this.#sprzataj()
    if (p?.pola) {
      for (const q of p.pola) this.#zapisz(q.x, q.y, p)
      this.#zapisz(x, y, p)
    }
    // Łuk nie wypełnia całego kwadratu, a w jego rogu może leżeć cudza droga
    else if (p && p.rodzaj !== 'luk') for (let i = 0; i < p.w * p.h; i++) this.#zapisz(p.x + (i % p.w), p.y + Math.floor(i / p.w), p)
    else this.#zapisz(x, y, p)
    return p
  }
  /** Wszystkie jezdnie na tym polu, od ziemi w górę */
  na(x: number, y: number): readonly Plyta[] {
    const p = this.ziemia(x, y)
    const up = this.#view.wezly?.(x, y) ?? NIC
    if (!p) return up
    const obok = p.pola && drugaPlyta(this.#view, x, y)
    const druga = obok && this.ziemia(obok.x, obok.y)
    return druga && druga !== p ? [p, druga, ...up] : [p, ...up]
  }

  /** Dokąd wolno dalej z końca odcinka */
  dalej(o: Odcinek): Odcinek[] {
    const {p} = o.linia
    const n = p.length - 4
    const {x, y} = zaBrama(p[n]!, p[n + 1]!, o.wyjazd)
    const out: Odcinek[] = []
    for (const q of this.na(x, y)) for (const k of q.odcinki) if (k.od === o.do) out.push(k)
    return out
  }

  /** Płyta, na którą wjeżdża się z końca odcinka */
  przed(o: Odcinek): Plyta | null {
    const {p} = o.linia
    const n = p.length - 4
    const {x, y} = zaBrama(p[n]!, p[n + 1]!, o.wyjazd)
    return this.na(x, y).find(q => q.odcinki.some(k => k.od === o.do)) ?? this.ziemia(x, y)
  }

  /** Jezdnie pod punktem: jak `na`, ale przy rogu ściętym przez skos oddaje płytę tego skosu */
  podKolami(px: number, py: number): readonly Plyta[] {
    const [x, y] = [Math.floor(px), Math.floor(py)]
    const all = this.na(x, y)
    if (this.#view.road(x, y)) return all
    const q = drogaPod(this.#view, px, py)
    return q ? [...this.na(q.x, q.y), ...all] : all
  }

  /** Pas pod kołami: najbliższy na tej wysokości, razem z miejscem na nim i odległością w bok (dodatnia w prawo) */
  pod(px: number, py: number, z = 0): {odcinek: Odcinek; plyta: Plyta; s: number; bok: number} | null {
    let best: {odcinek: Odcinek; plyta: Plyta; s: number; bok: number} | null = null
    for (const plyta of this.podKolami(px, py))
      for (const o of plyta.odcinki) {
        const hit = rzut(o.linia, px, py, z)
        if (hit && Math.abs(hit.bok) < (best ? Math.abs(best.bok) : 0.5)) best = {odcinek: o, plyta, ...hit}
      }
    return best
  }
}

/** Najbliższy punkt pasa, który prowadzi mniej więcej w stronę `angle`, nie dalej niż `near` */
export function pasBlisko(plyty: readonly Plyta[], at: Point, angle: number, near = 0.7): Point | null {
  let best: Point | null = null
  const q: Miejsce = {x: 0, y: 0, z: 0, angle: 0}
  for (const p of plyty)
    for (const o of p.odcinki) {
      const hit = rzut(o.linia, at.x, at.y, 0, Infinity)
      if (!hit || Math.abs(hit.bok) >= near) continue
      naLinii(o.linia, hit.s, q)
      if (Math.cos(q.angle - angle) < 0.6) continue
      near = Math.abs(hit.bok)
      best = {x: q.x, y: q.y}
    }
  return best
}

/**
 * Czy ktoś jedzie pasem dla tych z naprzeciwka. Kto zjechał za oś zwykłej ulicy, ten tylko wyprzedza:
 * pod prąd jest dopiero tam, gdzie własny pas leży za wysepką albo nie ma go wcale.
 */
export function podPrad(mapa: MapaPasow, px: number, py: number, z: number, angle: number): boolean {
  const hit = mapa.pod(px, py, z)
  if (!hit || Math.abs(hit.bok) > 0.2 || hit.plyta.rodzaj === 'skrzyzowanie' || hit.odcinek.krzyz) return false
  const q: Miejsce = {x: 0, y: 0, z: 0, angle: 0}
  naLinii(hit.odcinek.linia, hit.s, q)
  if (Math.cos(q.angle - angle) > -0.75) return false
  const own = pasBlisko(mapa.podKolami(px, py), {x: px, y: py}, angle)
  return !own || Math.hypot(own.x - px, own.y - py) > 0.42
}

/** Najbliższe miejsce na linii; `z` odrzuca to, co biegnie nad głową albo pod mostem */
export function rzut(l: Linia, px: number, py: number, z = 0, pietro = 0.55): {s: number; bok: number} | null {
  let best: {s: number; bok: number} | null = null
  let near = Infinity
  const {p, s} = l
  for (let i = 1; i < s.length; i++) {
    const [a, b] = [(i - 1) * 4, i * 4]
    const [dx, dy] = [p[b]! - p[a]!, p[b + 1]! - p[a + 1]!]
    const long = s[i]! - s[i - 1]!
    const t = clamp(((px - p[a]!) * dx + (py - p[a + 1]!) * dy) / (long * long), 0, 1)
    if (Math.abs(p[a + 2]! + (p[b + 2]! - p[a + 2]!) * t - z) > pietro) continue
    const [ex, ey] = [px - p[a]! - dx * t, py - p[a + 1]! - dy * t]
    const far = Math.hypot(ex, ey)
    if (far >= near) continue
    near = far
    best = {s: s[i - 1]! + long * t, bok: far * Math.sign(dx * ey - dy * ex || 1)}
  }
  return best
}

// --- Światła ---

export type Swiatlo = 'czerwone' | 'zolte' | 'zielone'
const CYKL = 15_000

/** Światło dla jadących w stronę `d` przez skrzyżowanie z rogiem w (x, y); z zegara serwera, więc u wszystkich takie samo */
export function swiatloDla(x: number, y: number, d: Dir, time: number): Swiatlo {
  const at = (((time + hash(x, y, 71)) % CYKL) + CYKL + ((d & 2) === 0 ? 0 : CYKL / 2)) % CYKL
  return at < 5400 ? 'zielone' : at < 6500 ? 'zolte' : 'czerwone'
}
