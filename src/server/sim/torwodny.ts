import {bridgeType, bridgeUnder, type Placed} from '../../shared/catalog/mosty.ts'
import {type StatekType, statekType} from '../../shared/catalog/statki.ts'
import {
  CHUNK_TILES,
  chunkAt,
  DIRS,
  distance,
  DX,
  DY,
  inWorld,
  type Point,
  SIDES,
  stepLength,
  tileIndex,
  tileKey,
  tileOf
} from '../../shared/geo.ts'
import {MinHeap} from '../../shared/heap.ts'
import {type Msg, msg} from '../../shared/i18n/tlumacz.ts'
import {planksAt} from '../../shared/pomosty.ts'
import type {Miejsce} from '../../shared/postoj.ts'
import {ciasnoPod, zdanieCiasno} from '../../shared/przejscie.ts'
import {polOf, pozaNa, type Rejs, Tor, zapiszTor} from '../../shared/rejs.ts'
import {glebokoscNa, needsLift, type Pose, type Rafa, reefAt, type SeaView, touches} from '../../shared/zegluga.ts'
import {isWater, Terrain} from '../../shared/worldgen.ts'
import {opens} from '../../shared/zwodzone.ts'
import type {World} from '../world.ts'

/**
 * Tor wodny między dwiema przystaniami. Najpierw szukanie po polach, na których statek się mieści, potem prostowanie,
 * zaokrąglanie zakrętów i odsunięcie na prawo, żeby statki z naprzeciwka się mijały. Wszystko na raty, bo morze jest duże.
 */

export interface Droga {
  tor: Tor
  /** Gdzie statek się obraca: po odbiciu rufą albo, z rampą na rufie, przed celem; null, gdy nie ma na to miejsca */
  obrotnica: [od: number, przez: number] | null
  /** Zwodzone po drodze: od którego do którego miejsca trasy kadłub jest pod przęsłem */
  mosty: {id: number; od: number; do: number}[]
}

export interface Brak {
  text: Msg
  x: number
  y: number
}

export type Wynik = {droga: Droga; brak: null} | {droga: null; brak: Brak}

/** Dalej w linii prostej żaden kapitan nie popłynie */
export const NAJDALEJ = 700
/** Tyle pól najwyżej ogląda jedno szukanie */
const MOST_POL = 90_000
/** Co tyle pól jest przerwa */
const PORCJA = 250
/** Woda, którą statek chce mieć między burtą a brzegiem */
const ZAPAS = 0.22
/** Ile drożej płynie się przy samym brzegu, o pole dalej i o dwa */
const PRZY_BRZEGU = [1.6, 0.6, 0.2, 0] as const
/** Pewniejsza droga od najkrótszej: szukanie nie ogląda wtedy całego jeziora */
const SKROT = 1.15

const krazy = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a))

export interface Woda extends SeaView {
  /** Rośnie, gdy ktoś coś na wodzie zbudował albo zburzył, choćby przed chwilą */
  wersja: () => number
  /** Świat oddał swoją listę zmian i zaczyna ją od nowa */
  zapomnij: (pola: readonly Point[]) => void
}

/**
 * Woda bez zaglądania do kawałków mapy, których nikt jeszcze nie widział: wczytanie jednego stawia w nim wsie i wytycza szosy,
 * a statek przepływa ich dziesiątki.
 */
export function wodaOf(w: World): Woda {
  const kinds = new Map<number, Uint8Array>()
  const kind = (x: number, y: number): Terrain => {
    if (!inWorld(x, y)) return Terrain.OCEAN
    const key = chunkAt(x, y)
    let cell = kinds.get(key)
    if (!cell) {
      if (kinds.size > 4000) kinds.clear()
      kinds.set(key, (cell = new Uint8Array(CHUNK_TILES).fill(255)))
    }
    const i = tileIndex(x, y)
    const known = cell[i]!
    return known === 255 ? ((cell[i] = w.gen.kind(x, y)) as Terrain) : (known as Terrain)
  }
  const szczere = new Map<number, Uint8Array>()
  // Lista w świecie opróżnia się co takt, a pytanie może paść zaraz po budowie
  let wersja = 0
  let widziane = 0
  const {zmianyWody} = w
  const zapomnij = (pola: readonly Point[]): void => {
    wersja++
    for (const {x, y} of pola) for (const dx of [-1, 1]) for (const dy of [-1, 1]) szczere.delete(chunkAt(x + dx, y + dy))
  }
  const odswiez = (): void => {
    if (zmianyWody.length > widziane) zapomnij(zmianyWody.slice(widziane))
    widziane = zmianyWody.length
  }
  const pusto = (x: number, y: number): boolean => {
    for (let dx = -1; dx <= 1; dx++)
      for (let dy = -1; dy <= 1; dy++) {
        const [u, v] = [x + dx, y + dy]
        if (!isWater(kind(u, v)) || w.bridgeInfo(u, v) || w.wiadukt(u, v) || w.spis.nad(u, v) < Infinity) return false
      }
    return !blocked(x, y) && !planksAt(deski, x + 0.5, y + 0.5)
  }
  // Droga i tor na wodzie to zawsze most albo estakada, a jedno i drugie ma swój spis dla całego świata
  const nic = (): number => 0
  const blocked = (x: number, y: number): boolean => w.occupied.has(tileKey(x, y)) || w.gen.sightAt(x, y) !== null
  const deski = {
    gen: w.gen,
    kind,
    blocked,
    rail: nic,
    tram: nic,
    road: nic,
    under: (x: number, y: number) => w.under(x, y),
    bridge: (x: number, y: number) => w.bridge(x, y)
  }
  return {
    kind,
    szczere: (x, y) => {
      odswiez()
      const key = chunkAt(x, y)
      let cell = szczere.get(key)
      if (!cell) {
        if (szczere.size > 4000) szczere.clear()
        szczere.set(key, (cell = new Uint8Array(CHUNK_TILES)))
      }
      const i = tileIndex(x, y)
      cell[i] ||= pusto(x, y) ? 1 : 2
      return cell[i] === 1
    },
    wersja: () => {
      odswiez()
      return wersja
    },
    zapomnij: pola => {
      zapomnij(pola)
      widziane = 0
    },
    road: nic,
    rail: nic,
    tram: nic,
    blocked,
    // Zwodzony na trasie zawsze zdąży się podnieść, więc szuka się tak, jakby już stał
    bridgeInfo: (x, y) => {
      const b = w.bridgeInfo(x, y)
      return b && opens(b.type) ? {...b, lift: {to: 'gora', at: 0}} : b
    },
    biome: (x, y) => w.biome(x, y),
    pier: (x, y) => planksAt(deski, x + 0.5, y + 0.5),
    floor: (px, py) => w.gen.height(px, py),
    broken: () => true,
    swiatlo: (px, py) => w.wSwietle(px, py),
    spis: w.spis,
    wiadukt: (x, y) => w.wiadukt(x, y),
    now: 1e15
  }
}

/** Statek z wodą dookoła burt */
export const zLuzem = (type: StatekType, luz: number): StatekType =>
  luz ? {...type, id: `${type.id}~${luz}`, length: type.length + luz * 2, width: type.width + luz * 2} : type

/** Co wiadomo o wodzie dla jednego rodzaju statku */
class Miejsca {
  readonly #view: SeaView
  readonly #type: StatekType
  /** Po bajcie na pole: zero znaczy, że nikt jeszcze nie sprawdzał */
  readonly #open = new Map<number, Uint8Array>()
  readonly #room = new Map<number, Uint8Array>()
  readonly #half: number

  constructor(view: SeaView, type: StatekType) {
    this.#view = view
    this.#type = type
    this.#half = type.width / 2 + ZAPAS
  }

  /** Ile kawałków mapy pamięta */
  get ile(): number {
    return this.#open.size
  }

  #kawalek(all: Map<number, Uint8Array>, x: number, y: number): Uint8Array {
    const key = chunkAt(x, y)
    let cell = all.get(key)
    if (!cell) all.set(key, (cell = new Uint8Array(CHUNK_TILES)))
    return cell
  }

  rafa(px: number, py: number): Rafa | null {
    return reefAt(this.#view, this.#type, px, py)
  }

  /** Środek pola jest na wodzie dla tego statku */
  #otwarte(x: number, y: number): boolean {
    const cell = this.#kawalek(this.#open, x, y)
    const i = tileIndex(x, y)
    cell[i] ||= this.rafa(x + 0.5, y + 0.5) ? 1 : 2
    return cell[i] === 2
  }

  /** Czy koło o szerokości kadłuba mieści się w tym punkcie */
  kolo(px: number, py: number, r = this.#half): boolean {
    if (this.rafa(px, py)) return false
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4
      if (this.rafa(px + Math.cos(a) * r, py + Math.sin(a) * r)) return false
    }
    return true
  }

  /** Co nie puszcza kadłuba. Pole przed mostem samo jest wolne, ale burta już o niego zahacza. */
  zawadza(px: number, py: number): Rafa | null {
    const dookola = DIRS.map(d => this.rafa(px + (DX[d] / stepLength(d)) * this.#half, py + (DY[d] / stepLength(d)) * this.#half))
    return this.rafa(px, py) ?? (['most', 'mielizna', 'pomost'] as const).find(r => dookola.includes(r)) ?? null
  }

  /** Most, o który zahacza kadłub w tym miejscu */
  most(px: number, py: number): Placed | undefined {
    for (const [dx, dy] of [[0, 0], ...DIRS.map(d => [DX[d] / stepLength(d), DY[d] / stepLength(d)])] as const) {
      const b = bridgeUnder(this.#view, px + dx! * this.#half, py + dy! * this.#half)
      if (b) return b
    }
    return undefined
  }

  /** Ile wody ma najpłytsze miejsce pod kadłubem; płycizna bywa dopiero pod burtą */
  plycizna(px: number, py: number): number {
    const dookola = DIRS.map(d => [px + (DX[d] / stepLength(d)) * this.#half, py + (DY[d] / stepLength(d)) * this.#half] as const)
    const wody = [[px, py] as const, ...dookola].map(([x, y]) => glebokoscNa(this.#view, Math.floor(x), Math.floor(y)))
    return Math.min(...wody.filter(m => m > 0))
  }

  /** Most zwodzony, pod którym trzeba przejść samym środkiem */
  zwodzony(x: number, y: number): Placed | null {
    const b = this.#view.bridgeInfo(x, y)
    return b && needsLift(this.#type, b) ? b : null
  }

  /** 0 = nie ma przejścia, 1 = na styk, a dalej ile pól wolnej wody jest jeszcze dookoła, najwyżej 4 */
  luz(x: number, y: number): number {
    const cell = this.#kawalek(this.#room, x, y)
    const i = tileIndex(x, y)
    if (cell[i]) return cell[i] - 1
    let room = 0
    if (this.#otwarte(x, y)) {
      const r = Math.ceil(this.#half - 0.5)
      const ring = (k: number): boolean => {
        for (let dx = -k; dx <= k; dx++)
          for (const dy of Math.abs(dx) === k ? Array.from({length: 2 * k + 1}, (_, i) => i - k) : [-k, k])
            if (!this.#otwarte(x + dx, y + dy)) return false
        return true
      }
      // Sąsiad ma dookoła siebie wolne pola, więc tutaj najbliższych nie trzeba już oglądać
      let wide = 0
      for (const d of SIDES) {
        const obok = this.#kawalek(this.#room, x + DX[d], y + DY[d])[tileIndex(x + DX[d], y + DY[d])]! - 1
        if (obok > 1) wide = Math.max(wide, obok - 2 + r)
      }
      while (wide < r + 3 && ring(wide + 1)) wide++
      if (wide > r) room = 1 + wide - r
      else if (this.zwodzony(x, y) || this.kolo(x + 0.5, y + 0.5)) room = 1
    }
    cell[i] = room + 1
    return room
  }

  /** Czy cały kadłub ma pod sobą wodę */
  stoi(p: Pose): boolean {
    return !touches(this.#view, this.#type, p).n
  }
}

const znaneWody = new WeakMap<Woda, {wersja: number; typy: Map<string, Miejsca>}>()
/** Tyle kawałków mapy dla jednego rodzaju statku mieści pamięć */
const PAMIETA = 2000

/** Na tej samej wodzie pływają setki statków, więc to, co wiadomo z jednego szukania, przyda się w następnym */
function miejscaDla(view: Woda, type: StatekType): Miejsca {
  const wersja = view.wersja()
  let wody = znaneWody.get(view)
  if (wody?.wersja !== wersja) znaneWody.set(view, (wody = {wersja, typy: new Map()}))
  let m = wody.typy.get(type.id)
  if (!m || m.ile > PAMIETA) wody.typy.set(type.id, (m = new Miejsca(view, type)))
  return m
}
/** Tyle pól wody od pomostu i na boki zajmuje statek, który przy nim stoi */
const POSTOJ_DALEJ = 5
const POSTOJ_OBOK = 1
/** O tyle drożej płynie się przez miejsce, w którym zwykle ktoś cumuje */
const CUDZY_POSTOJ = 5

const postoje = new WeakMap<World, {wersja: number; pola: Map<number, number>}>()

/** Woda, na której stają statki przy przystaniach: pole -> numer przystani. Obcy tor wodny woli ją ominąć. */
function postojeOf(w: World): Map<number, number> {
  let znane = postoje.get(w)
  if (znane?.wersja === w.stationsVersion) return znane.pola
  const pola = new Map<number, number>()
  for (const s of w.stations.values()) {
    if (s.layer !== 'woda') continue
    const [lx, ly] = [DX[s.side], DY[s.side]]
    for (let far = 0; far <= POSTOJ_DALEJ; far++)
      for (let bok = -POSTOJ_OBOK; bok <= POSTOJ_OBOK; bok++) pola.set(tileKey(s.x - lx * far + ly * bok, s.y - ly * far + lx * bok), s.id)
  }
  postoje.set(w, (znane = {wersja: w.stationsVersion, pola}))
  return pola
}

/** Pola od startu do celu; `null` = nie ma przejścia, 'daleko' = nie w tym życiu */
function* szukaj(
  m: Miejsca,
  from: Point,
  to: Point,
  zajete: (x: number, y: number) => boolean = () => false
): Generator<void, Point[] | null | 'daleko'> {
  const [sx, sy, tx, ty] = [Math.floor(from.x), Math.floor(from.y), Math.floor(to.x), Math.floor(to.y)]
  const best = new Map<number, number>()
  const back = new Map<number, number>()
  const heap = new MinHeap()
  const guess = (x: number, y: number): number => {
    const [dx, dy] = [Math.abs(x - tx), Math.abs(y - ty)]
    return (Math.max(dx, dy) + 0.414 * Math.min(dx, dy)) * SKROT
  }
  const goal = tileKey(tx, ty)
  best.set(tileKey(sx, sy), 0)
  heap.push(tileKey(sx, sy), guess(sx, sy))
  const done = new Set<number>()
  for (let n = 1; heap.size; n++) {
    if (n > MOST_POL) return 'daleko'
    if (n % PORCJA === 0) yield
    const key = heap.pop()
    if (done.has(key)) continue
    done.add(key)
    if (key === goal) {
      const out: Point[] = []
      for (let at: number | undefined = key; at !== undefined; at = back.get(at)) out.push(tileOf(at))
      return out.reverse()
    }
    const {x, y} = tileOf(key)
    const g = best.get(key)!
    for (const d of DIRS) {
      const [nx, ny] = [x + DX[d], y + DY[d]]
      const next = tileKey(nx, ny)
      if (done.has(next)) continue
      const room = next === goal ? 4 : m.luz(nx, ny)
      if (!room) continue
      // Na skos nie wolno ściąć rogu brzegu
      if (d & 1 && room < 2 && (!m.luz(nx, y) || !m.luz(x, ny))) continue
      const cost = g + stepLength(d) * (1 + PRZY_BRZEGU[room - 1]! + (zajete(nx, ny) ? CUDZY_POSTOJ : 0))
      if (cost >= (best.get(next) ?? Infinity)) continue
      best.set(next, cost)
      back.set(next, key)
      heap.push(next, cost + guess(nx, ny))
    }
  }
  return null
}

const srodek = (b: Placed): Point => ({x: b.x + 0.5 + (DX[b.dir] * (b.n - 1)) / 2, y: b.y + 0.5 + (DY[b.dir] * (b.n - 1)) / 2})

/** Punkt, przez który trasa musi przejść dokładnie: przęsło zwodzonego albo wyjście z przystani */
interface Wezel extends Point {
  sztywny?: true
}

/** Pod zwodzonym płynie się w poprzek mostu, samym środkiem */
function przezMosty(m: Miejsca, pola: readonly Point[], length: number): Wezel[] {
  const out: Wezel[] = []
  for (let i = 0; i < pola.length; i++) {
    const p = pola[i]!
    const b = m.zwodzony(p.x, p.y)
    if (!b) {
      out.push({x: p.x + 0.5, y: p.y + 0.5})
      continue
    }
    const from = pola[i - 1] ?? p
    while (i + 1 < pola.length && m.zwodzony(pola[i + 1]!.x, pola[i + 1]!.y) === b) i++
    const c = srodek(b)
    const [nx, ny] = [-DY[b.dir] / stepLength(b.dir), DX[b.dir] / stepLength(b.dir)]
    const way = (from.x + 0.5 - c.x) * nx + (from.y + 0.5 - c.y) * ny > 0 ? -1 : 1
    const far = Math.min(length / 2 + 1, 4)
    // Pola tuż przed mostem i za nim są już na tej prostej
    while (out.length > 1 && !out.at(-1)!.sztywny && Math.hypot(out.at(-1)!.x - c.x, out.at(-1)!.y - c.y) < far + 0.5) out.pop()
    while (i + 1 < pola.length - 1 && Math.hypot(pola[i + 1]!.x + 0.5 - c.x, pola[i + 1]!.y + 0.5 - c.y) < far + 0.5) i++
    for (const k of [-far, far]) out.push({x: c.x + nx * way * k, y: c.y + ny * way * k, sztywny: true})
  }
  return out
}

/** Wyrzuca zakręty, które wzięły się tylko z kratki, a brzegu i tak nie bliżej niż przedtem */
function* prostuj(m: Miejsca, w: readonly Wezel[], zajete: (x: number, y: number) => boolean): Generator<void, Wezel[]> {
  const klasa = w.map(p => m.luz(Math.floor(p.x), Math.floor(p.y)))
  const widac = (a: Point, b: Point, room: number): boolean => {
    const wolnoTu = zajete(Math.floor(a.x), Math.floor(a.y)) || zajete(Math.floor(b.x), Math.floor(b.y))
    const far = Math.hypot(b.x - a.x, b.y - a.y)
    const n = Math.max(1, Math.ceil(far / 0.5))
    for (let i = 1; i < n; i++) {
      const [px, py] = [a.x + ((b.x - a.x) * i) / n, a.y + ((b.y - a.y) * i) / n]
      if (m.luz(Math.floor(px), Math.floor(py)) < Math.max(2, room) && (room > 1 || !m.kolo(px, py))) return false
      if (!wolnoTu && zajete(Math.floor(px), Math.floor(py))) return false
    }
    return true
  }
  const out: Wezel[] = [w[0]!]
  for (let i = 0; i < w.length - 1;) {
    let reach = i + 1
    if (!(w[i]!.sztywny && w[i + 1]!.sztywny)) {
      let room = 9
      let ok = i + 1
      for (let step = 1, j = i + 1; j < w.length && j - i <= 96; j += step) {
        for (let k = ok; k <= j; k++) room = Math.min(room, klasa[k]! || 9)
        if (!widac(w[i]!, w[j]!, room)) break
        ok = j
        if (w[j]!.sztywny) break
        // Sztywnego punktu nie wolno przeskoczyć
        let next = Math.min(step * 2, 16)
        for (let k = 1; k <= next; k++) if (w[j + k]?.sztywny) next = k
        step = next
      }
      reach = ok
      yield
    }
    out.push(w[reach]!)
    i = reach
  }
  return out
}

/** Zakręty po łuku: im dłuższy statek, tym szerszym. Tam, gdzie łuk zahaczyłby o brzeg, ciaśniejszym. */
function zaokraglij(m: Miejsca, w: readonly Wezel[], promien: number): Point[] {
  const out: Point[] = [w[0]!]
  for (let i = 1; i < w.length - 1; i++) {
    const [a, p, b] = [w[i - 1]!, w[i]!, w[i + 1]!]
    const [la, lb] = [Math.hypot(p.x - a.x, p.y - a.y), Math.hypot(b.x - p.x, b.y - p.y)]
    if (la < 1e-6 || lb < 1e-6) continue
    const [ux, uy, vx, vy] = [(p.x - a.x) / la, (p.y - a.y) / la, (b.x - p.x) / lb, (b.y - p.y) / lb]
    const zwrot = Math.abs(krazy(Math.atan2(vy, vx) - Math.atan2(uy, ux)))
    if (zwrot < 0.03) {
      out.push(p)
      continue
    }
    let t = Math.min(la * 0.5, lb * 0.5, promien * Math.tan(Math.min(zwrot, 2.6) / 2))
    let luk: Point[] = [p]
    for (let proba = 0; proba < 5; proba++, t *= 0.55) {
      const n = Math.max(2, Math.ceil(zwrot / 0.16))
      luk = Array.from({length: n + 1}, (_, k) => {
        const q = k / n
        const [e, f, h] = [(1 - q) ** 2, 2 * q * (1 - q), q * q]
        return {x: (p.x - ux * t) * e + p.x * f + (p.x + vx * t) * h, y: (p.y - uy * t) * e + p.y * f + (p.y + vy * t) * h}
      })
      if (luk.every(q => m.luz(Math.floor(q.x), Math.floor(q.y)) > 1 || m.kolo(q.x, q.y))) break
    }
    out.push(...luk)
  }
  out.push(w.at(-1)!)
  return out
}

/** Punkty co równe pół pola */
function gesto(punkty: readonly Point[]): Point[] {
  const tor = new Tor(zapiszTor(punkty))
  const n = Math.max(2, Math.round(tor.dlugosc / 0.5))
  return Array.from({length: n + 1}, (_, i) => tor.punkt((tor.dlugosc * i) / n))
}

/**
 * O tyle pól trasa może się przesunąć w bok na jednym polu drogi. Łagodniejszy zjazd robił z podejścia do przystani jeden wspólny
 * korytarz na dziesięć pól i dwa promy nie miały się tam jak minąć.
 */
const ZJAZD = 0.42
/** Ile z wymaganego odstępu udało się znaleźć: w wąskiej rzece liczy się każdy kawałek, bo z naprzeciwka też ktoś płynie */
const CZESCI = [1, 0.86, 0.72, 0.6, 0.48, 0.36, 0.24, 0.12] as const

/** O tyle próbuje się odsunąć trasę od brzegu, o który ociera się nawet środkiem */
const USKOKI = [0.15, -0.15, 0.3, -0.3, 0.5, -0.5] as const
/** Tyle razy trasa wraca bliżej środka w miejscu, w którym zahaczyła o brzeg, zanim cała popłynie środkiem */
const POPRAWEK = 16

/** Przesuwa trasę na prawą stronę wszędzie tam, gdzie statek ma na to wodę; null = nie zmieściła się także środkiem */
function* naPrawo(
  view: SeaView,
  m: Miejsca,
  srodkiem: readonly Point[],
  type: StatekType,
  brzegi: number,
  sztywne: readonly Point[]
): Generator<void, Tor | null> {
  const tor = new Tor(zapiszTor(srodkiem))
  const n = Math.max(2, Math.round(tor.dlugosc / 0.5))
  const krok = tor.dlugosc / n
  const chce = type.width / 2 + 0.6
  const bok = new Float64Array(n + 1)
  const kat = new Float64Array(n + 1)
  for (let i = 0; i <= n; i++) {
    if (i % 40 === 0) yield
    const s = krok * i
    kat[i] = tor.kat(s, polOf(type))
    const od = Math.min(s, tor.dlugosc - s) - brzegi
    if (od <= 0) continue
    const p = tor.punkt(s)
    if (sztywne.some(q => distance(p.x, p.y, q.x, q.y) < type.length / 2 + 1.5)) continue
    const [nx, ny] = [-Math.sin(kat[i]!), Math.cos(kat[i]!)]
    const free = CZESCI.find(part => m.stoi({x: p.x + nx * chce * part, y: p.y + ny * chce * part, angle: kat[i]!}))
    bok[i] = chce * (free ?? 0)
  }
  // Gdy nawet środkiem ociera się o brzeg, w tym jednym miejscu odsuwa się od niego w jedną albo w drugą stronę
  const uskok = new Float64Array(n + 1)
  let uskokow = 0
  let sprawdzone = 0
  // Jeden ciasny zakręt nie może zepchnąć na środek całej rzeki, bo wtedy nikt by się na niej z nikim nie minął
  for (let proba = 0; proba < POPRAWEK; proba++) {
    for (let i = 1; i <= n; i++) bok[i] = Math.min(bok[i]!, bok[i - 1]! + ZJAZD * krok)
    for (let i = n - 1; i >= 0; i--) bok[i] = Math.min(bok[i]!, bok[i + 1]! + ZJAZD * krok)
    // Zjazd na bok zaczyna się i kończy łagodnie
    const miekko = Float64Array.from(bok, (v, i) => {
      let [sum, ile] = [0, 0]
      for (let k = -4; k <= 4; k++) if (i + k >= 0 && i + k <= n) [sum, ile] = [sum + bok[i + k]!, ile + 1]
      return Math.min(v, sum / ile)
    })
    const prawy = new Tor(
      zapiszTor(
        Array.from({length: n + 1}, (_, i) => {
          const p = tor.punkt(krok * i)
          const o = miekko[i]! + uskok[i]!
          return {x: p.x - Math.sin(kat[i]!) * o, y: p.y + Math.cos(kat[i]!) * o}
        })
      )
    )
    const zla = yield* zahacza(view, type, prawy, sprawdzone)
    if (!zla) return prawy
    // Poprawka rusza trasę tylko w okolicy, więc to, co było wcześniej, już się nie zmieni
    sprawdzone = zla.s - type.length * 2 - 4
    const at = Math.round((zla.s / prawy.dlugosc) * n)
    const dookola = Math.ceil((type.length / 2 + 1) / krok)
    let ruszone = false
    for (let i = Math.max(0, at - dookola); i <= Math.min(n, at + dookola); i++) {
      if (bok[i]! > 0) ruszone = true
      bok[i] = bok[i]! < 0.15 ? 0 : bok[i]! * 0.5
    }
    if (ruszone) continue
    if (uskokow === USKOKI.length) return null
    const ile = USKOKI[uskokow++]!
    for (let i = 0; i <= n; i++) uskok[i] = ile * Math.max(0, 1 - Math.abs(i - at) / dookola) * Math.min(1, Math.min(i, n - i) / 4)
  }
  return null
}

/** To samo co `zawada`, tylko gęściej i na raty: trasa przesunięta pod sam brzeg mogłaby o niego zahaczyć między dwoma krokami */
function* zahacza(view: SeaView, type: StatekType, tor: Tor, od = 0): Generator<void, {s: number} | null> {
  const n = Math.ceil(tor.dlugosc / 0.2)
  for (let i = Math.floor((Math.max(0, od) / tor.dlugosc) * n); i <= n; i++) {
    if (i % 80 === 79) yield
    const s = (tor.dlugosc * i) / n
    const poza = pozaNa(tor, type, s)
    // Kto nie ma gdzie zawrócić, płynie tędy rufą, a rufa jest szersza od dziobu
    if (touches(view, type, poza).n || touches(view, type, {...poza, angle: poza.angle + Math.PI}).n) return {s}
  }
  return null
}

/**
 * Pierwsze miejsce trasy, w którym kadłub czegoś dotyka; null = cała trasa jest wolna. `gesto` sprawdza także to, co dzieje się
 * między krokami: lepiej wybrać trasę, która to przechodzi, ale otarcie się o mieliznę nie jest powodem, żeby nie popłynąć.
 */
export function zawada(view: SeaView, type: StatekType, tor: Tor, zwroty?: Rejs['zwroty'], gesto = false): {s: number; what: Rafa} | null {
  const n = Math.ceil(tor.dlugosc / (gesto ? 0.2 : 0.5))
  let byl = pozaNa(tor, type, 0, zwroty)
  for (let i = 0; i <= n; i++) {
    const poza = pozaNa(tor, type, (tor.dlugosc * i) / n, zwroty)
    // W obrocie dziób i rufa zataczają łuk, więc między krokami sprawdza się go gęściej
    const ile = gesto ? Math.min(6, Math.ceil(Math.abs(krazy(poza.angle - byl.angle)) / 0.12) || 1) : 1
    for (let j = 1; j <= ile; j++) {
      const s = (tor.dlugosc * Math.max(0, i - 1 + j / ile)) / n
      const {what} = touches(view, type, j === ile ? poza : pozaNa(tor, type, s, zwroty))
      if (what) return {s, what}
    }
    byl = poza
  }
  return null
}

/** Gdzie po odbiciu rufą jest dość wody, żeby obrócić się dziobem do przodu */
function obrotnicaNa(m: Miejsca, type: StatekType, tor: Tor, od: number): Droga['obrotnica'] {
  const przez = Math.max(1.6, type.length * 1.15)
  const r = type.length / 2 + 0.25
  const wolne = new Map<number, boolean>()
  const wolny = (s: number): boolean => {
    const i = Math.round(s * 2)
    let ok = wolne.get(i)
    if (ok === undefined) {
      const p = tor.punkt(i / 2)
      ok = m.luz(Math.floor(p.x), Math.floor(p.y)) > 0 && m.kolo(p.x, p.y, r) && m.kolo(p.x, p.y, r * 0.55)
      wolne.set(i, ok)
    }
    return ok
  }
  for (let s = od; s + przez < Math.min(tor.dlugosc - type.length / 2 - 1, od + 70); s += 1) {
    let ok = true
    for (let k = 0; ok && k <= przez; k += 0.5) ok = wolny(s + k)
    if (ok) return [s, przez]
  }
  return null
}

function mostyNa(w: World, type: StatekType, tor: Tor): Droga['mosty'] {
  const out: Droga['mosty'] = []
  for (let s = 0; s < tor.dlugosc; s += 0.5) {
    const p = tor.punkt(s)
    const b = w.bridgeInfo(Math.floor(p.x), Math.floor(p.y))
    if (!b || !needsLift(type, b)) continue
    const last = out.at(-1)
    const [od, za] = [s - type.length / 2 - 0.6, s + type.length / 2 + 0.6]
    if (last?.id === b.id) last.do = za
    else out.push({id: b.id, od, do: za})
  }
  return out
}

/** Prosto od przystani, dopóki kadłub ma na to miejsce, najwyżej `chce` pól */
function wyjscie(m: Miejsca, from: Miejsce, kat: number, chce: number): Point | null {
  const [c, s] = [Math.cos(kat), Math.sin(kat)]
  let far = 0
  while (far < chce && m.stoi({x: from.x + c * (far + 0.4), y: from.y + s * (far + 0.4), angle: from.angle})) far += 0.4
  return far < 0.4 ? null : {x: from.x + c * far, y: from.y + s * far}
}

interface Wyjscie {
  kat: number
  at: Point
}
const wszystkie = (m: Miejsca, from: Miejsce, chce: number): Wyjscie[] =>
  from.wyjscia.flatMap(kat => {
    const at = wyjscie(m, from, kat, chce)
    return at ? [{kat, at}] : []
  })

/**
 * Którędy odbić i z której strony dobić, żeby jak najmniej kręcić. Obie strony wybiera się razem: przy przeprawie w poprzek
 * wąskiej rzeki statek płynie w kształt litery U, a gdyby każda wybierała sama, wychodziłaby z tego ósemka.
 */
function wybierz(z: readonly Wyjscie[], cel: readonly Wyjscie[]): [Wyjscie, Wyjscie] {
  let best: [Wyjscie, Wyjscie] = [z[0]!, cel[0]!]
  let least = Infinity
  for (const a of z)
    for (const b of cel) {
      const kat = Math.atan2(b.at.y - a.at.y, b.at.x - a.at.x)
      const skret = Math.abs(krazy(kat - a.kat)) + Math.abs(krazy(kat + Math.PI - b.kat))
      if (skret < least - 1e-6) [best, least] = [[a, b], skret]
    }
  return best
}

/** To samo, ale z obu stron po prostu w stronę celu */
function naCel(a: Point, b: Point, z: readonly Wyjscie[], cel: readonly Wyjscie[]): [Wyjscie, Wyjscie] {
  const kat = Math.atan2(b.y - a.y, b.x - a.x)
  const blizej = (lista: readonly Wyjscie[], ku: number): Wyjscie =>
    lista.reduce((x, y) => (Math.abs(krazy(y.kat - ku)) < Math.abs(krazy(x.kat - ku)) ? y : x))
  return [blizej(z, kat), blizej(cel, kat + Math.PI)]
}

/** Tyle najwyżej oddaje `pozostale`: dwie burty przy jednej przystani razy dwie przy drugiej */
const POZOSTALYCH = 4

/**
 * Od strony celu bywa ślepy kąt: brzeg albo niski most tuż przed dziobem i nie ma jak zawrócić, a za rufą jest pełno wody. Na
 * wodzie statek rusza w dowolną stronę, więc tam zmienia się tylko to, z której dobija. Kto płynie stanąć na boku, ten nie ma
 * burty, którą musi dobić, i wybierze sobie inne miejsce.
 */
function pozostale(z: readonly Wyjscie[], cel: readonly Wyjscie[]): [Wyjscie, Wyjscie][] {
  if (cel.length > 2) return []
  return z.length > 2 ? cel.map(y => wybierz(z, [y])) : z.flatMap(x => cel.map((y): [Wyjscie, Wyjscie] => [x, y]))
}

/** Krótszego rejsu nie ma po co wołać kapitanem: prom sięgałby od jednego pomostu do drugiego */
const NAJBLIZEJ = 0.5

/** Prom dziobem do brzegu, a naprzeciw druga przystań: płynie się prosto, bez odbijania i skręcania */
function naprzeciw(view: Woda, type: StatekType, a: Miejsce, b: Miejsce): Tor | Brak | null {
  const [ka, kb] = [a.wyjscia[0]!, b.wyjscia[0]!]
  if (a.wyjscia.length > 1 || b.wyjscia.length > 1 || !type.dwustronny || Math.abs(krazy(ka + Math.PI - kb)) > 0.1) return null
  const [dx, dy] = [b.x - a.x, b.y - a.y]
  const wprost = dx * Math.cos(ka) + dy * Math.sin(ka)
  // Dalej niż na dwie długości zwykła trasa daje sobie radę, a przy okazji ma prawą i lewą stronę
  if (Math.abs(dy * Math.cos(ka) - dx * Math.sin(ka)) > 0.35 || wprost > type.length * 2) return null
  if (wprost < NAJBLIZEJ) return {text: 'Rzeka jest tu za wąska: ten prom sięgałby od pomostu do pomostu.', x: a.x, y: a.y}
  const tor = new Tor(zapiszTor(gesto([a, b])))
  return zawada(view, type, tor) ? null : tor
}

const daleko: Msg = 'Za daleko. Tak długiego rejsu nie ułoży żaden kapitan.'

/**
 * Gdy trasy nie ma: ta sama woda, ale dla łupinki, i pierwsze miejsce, w którym prawdziwy statek by utknął. Na morzu
 * szukanie kończy się limitem, a nie brakiem pól, więc i wtedy winny bywa niski most, a nie odległość.
 */
function* czemu(view: Woda, type: StatekType, from: Point, to: Point, limit: boolean): Generator<void, Brak> {
  const lupinka: StatekType = {...type, id: 'lupinka', length: 0.5, width: 0.2, zanurzenie: 0}
  const m = new Miejsca({...view, bridgeInfo: () => undefined, spis: undefined}, lupinka)
  const pola = yield* szukaj(m, from, to)
  if (pola === 'daleko') return {text: daleko, x: to.x, y: to.y}
  if (!pola) return {text: 'Stąd nie ma tam przejścia wodą.', x: from.x, y: from.y}
  const wielki = miejscaDla(view, type)
  /** Mosty, pod którymi ten statek przejdzie, tylko nie w tym miejscu, przez które najkrócej */
  let obok: Brak | null = null
  for (const p of pola) {
    if (wielki.luz(p.x, p.y)) continue
    const at = {x: p.x + 0.5, y: p.y + 0.5}
    const what = wielki.zawadza(at.x, at.y)
    // Most na całą szerokość wody puszcza środkiem, a kadłub zatrzymują dopiero brzegi, do których przylega
    const b = what === 'most' || what === null ? wielki.most(at.x, at.y) : undefined
    const ciasno = b && (ciasnoPod(type, b) ?? ciasnoPod(type, b, ZAPAS))
    if (ciasno) return {text: zdanieCiasno(b, ciasno), ...srodek(b)}
    if (what === 'most') {
      if (!b) return {text: 'Za nisko. Ten statek nie przepłynie pod tym, co wisi tu nad wodą.', ...at}
      obok ??= {text: msg('Za ciasno przy moście: {most}.', {most: msg(bridgeType(b.type).name)}), ...srodek(b)}
      continue
    }
    if (what === 'mielizna') {
      const wody = {a: wielki.plycizna(at.x, at.y), b: type.zanurzenie}
      return {text: msg('Za płytko: woda ma tu {a} m, a ten statek potrzebuje {b} m.', wody), ...at}
    }
    // Przy przeprawie w poprzek rzeki przeszkadzają własne pomosty, a nie czyjaś budowa
    const wlasny = [from, to].some(q => distance(q.x, q.y, at.x, at.y) < type.length / 2 + 2.5)
    if (what === 'pomost') return {text: wlasny ? 'Między przystaniami jest za ciasno dla tego statku.' : 'Ktoś zabudował tu wodę.', ...at}
    return {text: 'Za wąsko dla tego statku.', ...at}
  }
  if (obok) return obok
  return limit ? {text: daleko, x: to.x, y: to.y} : {text: 'Za wąsko dla tego statku.', x: from.x, y: from.y}
}

/** Łuk z brzegu na brzeg wąskiej rzeki, wytyczony od razu, bez kratki: na tak krótkiej drodze każdy jej zakręt byłby za ciasny */
function* wPoprzek(view: Woda, m: Miejsca, type: StatekType, a: Miejsce, b: Miejsce): Generator<void, Tor | null> {
  if (distance(a.x, a.y, b.x, b.y) > type.length * 2 + 6) return null
  // Zawracanie na jednej trzeciej długości to już nie zakręt, ale łódka obróci się prawie w miejscu
  const ostro = type.length < 2.5 ? 2.7 : 2.1
  const dalej = (p: Miejsce, kat: number, d: number): Point => ({x: p.x + Math.cos(kat) * d, y: p.y + Math.sin(kat) * d})
  for (const d of [1.6, 2.4, 3.2, 4])
    for (const ka of a.wyjscia)
      for (const kb of b.wyjscia) {
        const [od, dokad] = [dalej(a, ka, d), dalej(b, kb, d)]
        const kat = Math.atan2(dokad.y - od.y, dokad.x - od.x)
        if (Math.abs(krazy(kat - ka)) > ostro || Math.abs(krazy(kat + Math.PI - kb)) > ostro) continue
        yield
        const tor = new Tor(zapiszTor(gesto(zaokraglij(m, [a, od, dokad, b], type.length * 1.3))))
        if (!zawada(view, type, tor) && !zawada(view, type, tor.wstecz())) return tor
      }
  return null
}

/**
 * Trasa z przystani do przystani i z powrotem: obie są tą samą drogą, każda po swojej prawej stronie. Kto płynie z wody albo na
 * bok, ten nie będzie tędy wracał, więc `tamITylko` oszczędza połowę liczenia.
 */
export function* wytycz(
  w: World,
  view: Woda,
  type: StatekType,
  a: Miejsce,
  b: Miejsce,
  tamITylko = false
): Generator<void, [Wynik, Wynik]> {
  const nie = (brak: Brak): [Wynik, Wynik] => [
    {droga: null, brak},
    {droga: null, brak}
  ]
  if (distance(a.x, a.y, b.x, b.y) > NAJDALEJ) return nie({text: daleko, x: b.x, y: b.y})
  const wprost = naprzeciw(view, type, a, b)
  if (wprost && 'text' in wprost) return nie(wprost)
  if (wprost) {
    const tam: Wynik = {droga: {tor: wprost, obrotnica: null, mosty: mostyNa(w, type, wprost)}, brak: null}
    const tor = wprost.wstecz()
    return [tam, {droga: {tor, obrotnica: null, mosty: mostyNa(w, type, tor)}, brak: null}]
  }
  const m = miejscaDla(view, type)
  const prosto = type.length / 2 + 2
  const znane: {best: Tory | null; brak: Brak | null} = {best: null, brak: null}
  const byly = new Set<string>()
  const zwykle = Math.min(prosto, Math.max(0.8, distance(a.x, a.y, b.x, b.y) * 0.4))
  // Zwykle odpływa się kawałek prosto, ale gdy potem nie ma jak skręcić, próbuje się skręcić od razu. W poprzek wąskiej rzeki
  // jest odwrotnie: dopiero dalej od pomostu rufa ma gdzie zatoczyć łuk.
  const kawalki = [zwykle, zwykle * 0.55, zwykle * 0.3, ...(zwykle < prosto ? [prosto] : [])]
  const gotowe = (): boolean => !!znane.best && !znane.best.tory.includes(null)
  type Wybor = (zA: readonly Wyjscie[], zB: readonly Wyjscie[]) => [Wyjscie, Wyjscie] | undefined
  const sprobuj = function* (wyjscia: Wybor): Generator<void, void> {
    for (const chce of kawalki) {
      const [zA, zB] = [wszystkie(m, a, chce), wszystkie(m, b, chce)]
      if (!zA.length || !zB.length) {
        const ciasno = msg('Przy przystani nie ma miejsca na taki statek: ma {n} {n|pole|pola|pól} długości.', {n: Math.ceil(type.length)})
        const {x, y} = zA.length ? b : a
        znane.brak ??= {text: ciasno, x, y}
        return
      }
      const para = wyjscia(zA, zB)
      if (!para) return
      const [od, dokad] = para
      // W ciasnym miejscu dłuższy i krótszy kawałek kończą się w tym samym punkcie, a z niego wyjdzie to samo
      const klucz = [od, dokad].map(({kat, at}) => `${kat} ${at.x} ${at.y}`).join()
      if (byly.has(klucz)) continue
      byly.add(klucz)
      const wynik = yield* wytyczOd(w, view, m, type, a, b, od, dokad, tamITylko)
      if ('text' in wynik) {
        znane.brak ??= wynik
        return
      }
      if (!znane.best || !wynik.tory.includes(null)) znane.best = wynik
      if (gotowe()) return
    }
  }
  yield* sprobuj(wybierz)
  // Najłagodniejsze wyjście bywa na mieliźnie albo za cyplem, a wtedy zostaje jeszcze to od strony celu
  if (!gotowe()) yield* sprobuj((zA, zB) => naCel(a, b, zA, zB))
  if (znane.best && !gotowe()) {
    const luk = yield* wPoprzek(view, m, type, a, b)
    const {tory, od} = znane.best
    if (luk) znane.best = {tory: [tory[0] ?? luk, tory[1] ?? luk.wstecz()], od}
  }
  // Za daleko jest tak samo daleko z każdej burty, a szukanie po całym morzu trwa
  if (znane.best || znane.brak?.text !== daleko)
    for (let i = 0; i < POZOSTALYCH && !gotowe(); i++) yield* sprobuj((zA, zB) => pozostale(zA, zB)[i])
  const {best, brak} = znane
  if (!best) return nie(brak!)
  const {tory, od} = best
  return tory.map((tor): Wynik => {
    if (!tor) return {droga: null, brak: {text: 'Za wąsko dla tego statku.', x: od.x, y: od.y}}
    let obrotnica = obrotnicaNa(m, type, type.rufa ? tor.wstecz() : tor, type.length / 2 + 1)
    if (type.rufa && obrotnica) obrotnica = [tor.dlugosc - obrotnica[0] - obrotnica[1], obrotnica[1]]
    return {droga: {tor, obrotnica, mosty: mostyNa(w, type, tor)}, brak: null}
  }) as [Wynik, Wynik]
}

interface Tory {
  tory: (Tor | null)[]
  od: Point
}

/** Obie strony trasy, gdy od przystani odpływa się najpierw prosto do `od`, a do drugiej wpływa przez `dokad` */
function* wytyczOd(
  w: World,
  view: Woda,
  m: Miejsca,
  type: StatekType,
  a: Miejsce,
  b: Miejsce,
  od: Wyjscie,
  dokad: Wyjscie,
  tamITylko: boolean
): Generator<void, Tory | Brak> {
  // Własne miejsce przy pomoście niczego nie kosztuje, a obok cudzego przepływa się z daleka
  const postoj = postojeOf(w)
  const swoje = [a, b].map(p => postoj.get(tileKey(Math.floor(p.x), Math.floor(p.y))))
  const zajete = (x: number, y: number): boolean => {
    const czyj = postoj.get(tileKey(x, y))
    return czyj !== undefined && !swoje.includes(czyj)
  }
  const pola = yield* szukaj(m, od.at, dokad.at, zajete)
  if (!pola || pola === 'daleko') return yield* czemu(view, type, od.at, dokad.at, !!pola)

  const wezly = przezMosty(m, pola.slice(1, -1), type.length)
  const calosc: Wezel[] = [{...od.at, sztywny: true}, ...wezly, {...dokad.at, sztywny: true}]
  const proste = yield* prostuj(m, calosc, zajete)
  const sztywne = wezly.filter(p => p.sztywny)
  const brzegi = type.length / 2 + 1
  const obie = (srodkiem: readonly Point[]): [Point[], Point[]] => [[...srodkiem], [...srodkiem].reverse()]
  const tory: (Tor | null)[] = [null, null]
  const naStyk: (Tor | null)[] = [null, null]
  // Najpierw szerokie łuki i prawa strona, a gdy gdzieś zahaczają o brzeg, to po staremu, środkiem i ciaśniej
  for (const promien of [Math.max(1.4, type.length * 1.3), Math.max(0.8, type.length * 0.6), 0.5]) {
    const srodkiem = gesto(zaokraglij(m, [a, ...proste, b], promien))
    for (const [i, w0] of obie(srodkiem).entries()) {
      if (tory[i]) continue
      if (i && tamITylko) {
        tory[1] = tory[0] ?? naStyk[0]!
        continue
      }
      yield
      const prawy = yield* naPrawo(view, m, w0, type, brzegi, sztywne)
      if (prawy) tory[i] = prawy
      else {
        const sam = new Tor(zapiszTor(w0))
        if (!(yield* zahacza(view, type, sam))) tory[i] = sam
        else if (!naStyk[i] && !zawada(view, type, sam)) naStyk[i] = sam
      }
    }
    if (tory[0] && tory[1]) break
  }
  return {tory: tory.map((tor, i) => tor ?? naStyk[i] ?? null), od: od.at}
}

/** Najbliższe miejsce, do którego statek naprawdę dopłynie i na którym nikomu nie zawadzi */
export function redaBlisko(view: Woda, type: StatekType, from: Pose, ok: (p: Pose) => boolean, most = 2500): Pose | null {
  const m = miejscaDla(view, type)
  const start = tileKey(Math.floor(from.x), Math.floor(from.y))
  const [kolejka, byly] = [[start], new Set([start])]
  for (let i = 0; i < kolejka.length && i < most; i++) {
    const {x, y} = tileOf(kolejka[i]!)
    if (i)
      for (const angle of [from.angle, 0, Math.PI / 2, Math.PI / 4, -Math.PI / 4]) {
        const p = {x: x + 0.5, y: y + 0.5, angle}
        if (m.stoi(p) && ok(p)) return p
      }
    for (const d of SIDES) {
      const [nx, ny] = [x + DX[d], y + DY[d]]
      const key = tileKey(nx, ny)
      if (byly.has(key) || !m.luz(nx, ny)) continue
      byly.add(key)
      kolejka.push(key)
    }
  }
  return null
}

/** Najmniejszy statek z rozkładem: gdzie on nie dopłynie, tam nie dopłynie nikt */
const MALY = 'tramwaj-wodny'
const NA_PYTANIE = 1.5
interface Pytania {
  view: Woda
  praca: Map<string, Generator<void, boolean>>
}
const pytania = new WeakMap<World, Pytania>()

/** Woda jest jedna dla całego świata, więc trasy i pytania o dojazd korzystają z tej samej pamięci */
export function pytaniaOf(w: World): Pytania {
  let znane = pytania.get(w)
  if (!znane) pytania.set(w, (znane = {view: wodaOf(w), praca: new Map()}))
  return znane
}

/** Czy z jednej przystani da się dopłynąć do drugiej; null = liczy się na raty i trzeba zapytać jeszcze raz */
export function polaczone(w: World, a: Point, b: Point): boolean | null {
  const znane = pytaniaOf(w)
  const key = `${a.x} ${a.y} ${b.x} ${b.y}`
  let praca = znane.praca.get(key)
  if (!praca) znane.praca.set(key, (praca = czyDoplynie(znane.view, a, b)))
  const until = performance.now() + NA_PYTANIE
  for (;;) {
    const step = praca.next()
    if (step.done) {
      znane.praca.delete(key)
      return step.value
    }
    if (performance.now() > until) return null
  }
}

function* czyDoplynie(view: Woda, a: Point, b: Point): Generator<void, boolean> {
  const m = miejscaDla(view, statekType(MALY))
  // Sam pomost jest dla statku przeszkodą, więc płynie się z wody obok niego
  const start = (p: Point): Point | undefined =>
    DIRS.flatMap(d => [1, 2].map(n => ({x: p.x + DX[d] * n, y: p.y + DY[d] * n}))).find(q => m.luz(q.x, q.y) > 0)
  const [od, dokad] = [start(a), start(b)]
  if (!od || !dokad) return false
  const pola = yield* szukaj(m, od, dokad)
  return Array.isArray(pola)
}

/** Dokończona praca na raty; do testów i tam, gdzie i tak trzeba poczekać */
export function dokoncz<T>(praca: Generator<void, T>): T {
  for (;;) {
    const step = praca.next()
    if (step.done) return step.value
  }
}

// --- Woda zajęta przez kadłub ---

/** Woda dzieli się między statki na komórki o boku pół pola: przy całych polach dwa mijające się wchodziłyby sobie w drogę */
const KOMOREK = 32_768
export const komorka = (px: number, py: number): number => (Math.floor(px * 2) + KOMOREK / 2) * KOMOREK + Math.floor(py * 2) + KOMOREK / 2

/** Komórki pod kadłubem razem z odrobiną wody dookoła */
export function komorkiPod(type: StatekType, p: Pose, luz = 0.18): number[] {
  const out = new Set<number>()
  const [c, s] = [Math.cos(p.angle), Math.sin(p.angle)]
  const [l, w] = [type.length / 2 + luz, type.width / 2 + luz]
  const [nl, nw] = [Math.ceil((l * 2) / 0.45), Math.ceil((w * 2) / 0.45)]
  for (let i = 0; i <= nl; i++) {
    const along = -l + (l * 2 * i) / nl
    // Dziób i rufa są węższe od środka
    const wide = Math.abs(along) > l - w * 0.5 ? w * 0.6 : w
    for (let k = 0; k <= nw; k++) {
      const side = -wide + (wide * 2 * k) / nw
      out.add(komorka(p.x + c * along - s * side, p.y + s * along + c * side))
    }
  }
  return [...out]
}
