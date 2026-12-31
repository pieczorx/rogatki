import {CHUNK, chunkAt, chunkKey, DIRS, DX, DY, inWorld, isDiagonal, type Point, tileKey, toChunk} from '../../shared/geo.ts'
import {MinHeap} from '../../shared/heap.ts'
import {frozenIn} from '../../shared/seasons.ts'
import {isRock, isWater, Terrain} from '../../shared/worldgen.ts'
import type {Game} from '../game.ts'

/**
 * Jak daleko jest pieszo. Nie idzie tu o każdy krok, tylko o to, czy po drodze jest rzeka, morze albo góra, więc teren ogląda
 * się z góry, po kilka pól naraz. Nieodkryta okolica jest zawsze zwykłym lądem: droga nie może zdradzić, że leży tam morze.
 */

/** Bok kratki w polach: blisko drobna, żeby widzieć mosty, a daleko cały kawałek mapy */
const [BLISKO, DALEKO] = [4, CHUNK]
/** Tyle kratek od środka w każdą stronę */
const [OKNO_BLISKO, OKNO_DALEKO] = [60, 50]
/** Wpław jest prawie trzy razy wolniej niż biegiem, a pod górę dwa */
const [WPLAW, POD_GORE] = [2.8, 2]
/** Nikt nie wie, co tam jest, ale płoty i strumyki są wszędzie */
const NIEZNANE = 1.3
/** Tyle razy dłuższa od prostej kreski bywa droga, której nikt nie policzył */
const NAOKOLO = 1.3
/** Mosty i lód zmieniają się rzadko */
const WAZNE_MS = 3 * 60_000
/** Co tyle kratek robi się przerwę */
const PORCJA = 48
/** Tak daleko od pineski na wodzie szuka się brzegu, w kratkach */
const DO_BRZEGU = 4

/** Koszt kratek w kawałku mapy: 1 to zwykły ląd, nieskończoność to ocean */
interface Teren {
  koszt: Float32Array
  until: number
}
const tereny = new WeakMap<Game, {blisko: Map<number, Teren>; daleko: Map<number, number>}>()
const terenyOf = (g: Game): {blisko: Map<number, Teren>; daleko: Map<number, number>} => {
  let t = tereny.get(g)
  if (!t) tereny.set(g, (t = {blisko: new Map(), daleko: new Map()}))
  return t
}
const NAJWIECEJ_TERENOW = 20_000

function pole(g: Game, x: number, y: number): number {
  const w = g.world
  const kind = w.kind(x, y)
  const tor = w.road(x, y) | w.rail(x, y) | w.tram(x, y)
  if (isRock(kind)) return tor ? 1 : POD_GORE
  if (!isWater(kind) || tor || w.bridgeAt.has(tileKey(x, y))) return 1
  if (kind === Terrain.OCEAN) return Infinity
  // Morze nie zamarza, a po jeziorze i rzece zimą idzie się jak po lądzie
  return kind !== Terrain.SEA && frozenIn(w.biome(x, y), g.time) ? 1 : WPLAW
}

const zwyklyLad = (kind: Terrain): boolean => !isWater(kind) && !isRock(kind)

/** Kratka jest taka jak większość jej pól, ale most wąski na jedno pole robi z niej suchy ląd */
function kratka(g: Game, x0: number, y0: number): number {
  const w = g.world
  // Prawie wszędzie jest łąka, a wtedy wystarczą cztery spojrzenia zamiast szesnastu
  if (
    zwyklyLad(w.kind(x0, y0 + 1)) &&
    zwyklyLad(w.kind(x0 + 1, y0 + 3)) &&
    zwyklyLad(w.kind(x0 + 2, y0)) &&
    zwyklyLad(w.kind(x0 + 3, y0 + 2))
  )
    return 1
  let sucho = 0
  let mokro = 0
  let skala = 0
  for (let x = x0; x < x0 + BLISKO; x++)
    for (let y = y0; y < y0 + BLISKO; y++) {
      const c = pole(g, x, y)
      if (c === 1) sucho++
      else if (c === WPLAW) mokro++
      else if (c === POD_GORE) skala++
    }
  if (sucho >= BLISKO) return 1
  const razem = sucho + skala + mokro
  return razem ? (sucho + skala * POD_GORE + mokro * WPLAW) / razem : Infinity
}

const NA_KAWALEK = CHUNK / BLISKO
/** Sam teren jednego pola, bez pytania o drogi i mosty */
function zGeneratora(g: Game, x: number, y: number): number {
  const kind = g.world.gen.kind(x, y)
  return isRock(kind) ? POD_GORE : !isWater(kind) ? 1 : kind === Terrain.OCEAN ? Infinity : WPLAW
}

/** Kawałek, którego nie ma w pamięci, ogląda się z grubsza: co drugą kratkę i prosto z generatora */
function zGrubsza(g: Game, x0: number, y0: number): Float32Array {
  const pol = NA_KAWALEK / 2
  const proby = Array.from({length: pol * pol}, (_, i) =>
    zGeneratora(g, x0 + (i % pol) * BLISKO * 2 + BLISKO, y0 + Math.floor(i / pol) * BLISKO * 2 + BLISKO)
  )
  return Float32Array.from({length: NA_KAWALEK ** 2}, (_, i) => proby[(i >> 4) * pol + ((i % NA_KAWALEK) >> 1)]!)
}

function terenBlisko(g: Game, cx: number, cy: number): number {
  const [x, y] = [cx * BLISKO, cy * BLISKO]
  const {blisko} = terenyOf(g)
  const key = chunkAt(x, y)
  let t = blisko.get(key)
  if (!t || t.until < g.time) {
    if (blisko.size > NAJWIECEJ_TERENOW) blisko.clear()
    const [x0, y0] = [toChunk(x) * CHUNK, toChunk(y) * CHUNK]
    t = {
      koszt: g.world.wPamieci(key)
        ? Float32Array.from({length: NA_KAWALEK ** 2}, (_, i) =>
            kratka(g, x0 + (i % NA_KAWALEK) * BLISKO, y0 + Math.floor(i / NA_KAWALEK) * BLISKO)
          )
        : zGrubsza(g, x0, y0),
      until: g.time + WAZNE_MS
    }
    blisko.set(key, t)
  }
  return t.koszt[(cy & (NA_KAWALEK - 1)) * NA_KAWALEK + (cx & (NA_KAWALEK - 1))]!
}

/** Cały kawałek mapy z kilku miejsc. Pyta sam generator, bo daleki kawałek bywa jeszcze w bazie, a teren się nie zmienia. */
function terenDaleko(g: Game, cx: number, cy: number): number {
  const {daleko} = terenyOf(g)
  const key = chunkKey(cx, cy)
  let koszt = daleko.get(key)
  if (koszt === undefined) {
    const [x, y] = [cx * CHUNK, cy * CHUNK]
    const proby = [0, 1, 2, 3, 4].map(i => zGeneratora(g, x + (i === 4 ? 16 : i & 1 ? 26 : 6), y + (i === 4 ? 16 : i & 2 ? 26 : 6)))
    const da = proby.filter(c => c < Infinity)
    daleko.set(key, (koszt = da.length ? da.reduce((a, b) => a + b, 0) / da.length : Infinity))
  }
  return koszt
}

/** Drogi z jednego miejsca we wszystkie strony, w kwadratowym oknie */
class Zalew {
  readonly bok: number
  readonly #n: number
  readonly #x0: number
  readonly #y0: number
  readonly #start: Point
  readonly #zajrzyj: (cx: number, cy: number) => number
  /** Koszt samych kratek; -1 = jeszcze nikt tu nie zajrzał */
  readonly #teren: Float32Array
  readonly #koszt: Float32Array
  readonly #skad: Int32Array
  /** Doszedł do brzegu okna, więc dalej też jest droga */
  otwarty = false

  constructor(od: Point, bok: number, okno: number, teren: (cx: number, cy: number) => number) {
    this.bok = bok
    this.#n = okno * 2 + 1
    this.#start = od
    this.#x0 = Math.floor(od.x / bok) - okno
    this.#y0 = Math.floor(od.y / bok) - okno
    this.#zajrzyj = teren
    this.#teren = new Float32Array(this.#n ** 2).fill(-1)
    this.#koszt = new Float32Array(this.#n ** 2).fill(Infinity)
    this.#skad = new Int32Array(this.#n ** 2).fill(-1)
  }

  #kratka(x: number, y: number): number {
    const [i, j] = [Math.floor(x / this.bok) - this.#x0, Math.floor(y / this.bok) - this.#y0]
    return i < 0 || j < 0 || i >= this.#n || j >= this.#n ? -1 : j * this.#n + i
  }

  #pole(at: number): number {
    const c = this.#teren[at]!
    return c >= 0 ? c : (this.#teren[at] = this.#zajrzyj((at % this.#n) + this.#x0, Math.floor(at / this.#n) + this.#y0))
  }

  /** Zatrzymuje się, gdy dojdzie do `cel` i nic bliższego już nie ma. True, gdy doszedł. */
  *licz(cel: Point): Generator<void, boolean> {
    const n = this.#n
    const heap = new MinHeap()
    const gotowe = new Uint8Array(n * n)
    const cele = this.#kratka(cel.x, cel.y)
    const srodek = this.#kratka(this.#start.x, this.#start.y)
    const zacznij = (di: number, dj: number): boolean => {
      const s = srodek + dj * n + di
      if (this.#pole(s) === Infinity) return false
      const c = Math.hypot(di, dj) * this.bok * WPLAW
      this.#koszt[s] = c
      heap.push(s, c)
      return true
    }
    // Z pineski na oceanie idzie się najpierw na najbliższy brzeg
    if (!zacznij(0, 0)) {
      const brzeg = this.bok === BLISKO ? DO_BRZEGU : 1
      for (let di = -brzeg; di <= brzeg; di++) for (let dj = -brzeg; dj <= brzeg; dj++) if (di || dj) zacznij(di, dj)
    }
    const krok = DIRS.map(d => DY[d] * n + DX[d])
    const dlugi = DIRS.map(d => (this.bok * (isDiagonal(d) ? Math.SQRT2 : 1)) / 2)
    let najdalej = Infinity
    for (let k = 1; heap.size; k++) {
      if (k % PORCJA === 0) yield
      if (heap.next > najdalej) break
      const at = heap.pop()
      if (gotowe[at]) continue
      gotowe[at] = 1
      if (at === cele) najdalej = this.#koszt[at]!
      const [i, j] = [at % n, Math.floor(at / n)]
      if (!i || !j || i === n - 1 || j === n - 1) {
        this.otwarty = true
        continue
      }
      const [tu, dotad] = [this.#pole(at), this.#koszt[at]!]
      for (let d = 0; d < 8; d++) {
        const next = at + krok[d]!
        if (gotowe[next]) continue
        const tam = this.#pole(next)
        const c = dotad + (tu + tam) * dlugi[d]!
        if (c >= this.#koszt[next]!) continue
        // Na skos nie przeciska się między dwiema zatokami
        if (d & 1 && this.#pole(at + krok[d - 1]!) === Infinity && this.#pole(at + krok[(d + 1) % 8]!) === Infinity) continue
        this.#koszt[next] = c
        this.#skad[next] = at
        heap.push(next, c)
      }
    }
    return najdalej < Infinity
  }

  /** Koszt dojścia w polach zwykłego lądu; undefined poza oknem */
  do({x, y}: Point): number | undefined {
    const at = this.#kratka(x, y)
    if (at < 0) return undefined
    const c = this.#koszt[at]!
    // W tej samej i w sąsiedniej kratce liczy się zwykła kreska
    return c < Infinity && Math.hypot(x - this.#start.x, y - this.#start.y) < this.bok * 1.5
      ? Math.min(c, Math.hypot(x - this.#start.x, y - this.#start.y))
      : c
  }

  /** Środki kratek od początku do tego miejsca, bez samych końców */
  droga({x, y}: Point): Point[] {
    const out: Point[] = []
    for (let at = this.#skad[this.#kratka(x, y)] ?? -1; at >= 0 && this.#skad[at]! >= 0; at = this.#skad[at]!)
      out.push({
        x: ((at % this.#n) + this.#x0 + 0.5) * this.bok,
        y: (Math.floor(at / this.#n) + this.#y0 + 0.5) * this.bok
      })
    return out.reverse()
  }
}

/** Wszystkie drogi pieszo z jednego miejsca */
export class Piechota {
  readonly od: Point
  readonly #g: Game
  readonly #znane: ReadonlySet<number>
  #blisko: Zalew
  #daleko: Zalew | null = null

  constructor(g: Game, od: Point, znane: ReadonlySet<number>) {
    this.od = od
    this.#g = g
    this.#znane = znane
    this.#blisko = new Zalew(od, BLISKO, OKNO_BLISKO, (cx, cy) => {
      const [x, y] = [cx * BLISKO, cy * BLISKO]
      return !inWorld(x, y) ? Infinity : znane.has(chunkAt(x, y)) ? terenBlisko(g, cx, cy) : NIEZNANE
    })
  }

  /** Liczy na raty. Dalekie strony ogląda dopiero wtedy, gdy celu nie widać z bliska. */
  *licz(cel: Point): Generator<void> {
    if ((yield* this.#blisko.licz(cel)) || !this.#blisko.otwarty) return
    this.#daleko = new Zalew(this.od, DALEKO, OKNO_DALEKO, (cx, cy) =>
      !inWorld(cx * CHUNK, cy * CHUNK) ? Infinity : this.#znane.has(chunkKey(cx, cy)) ? terenDaleko(this.#g, cx, cy) : NIEZNANE
    )
    yield* this.#daleko.licz(cel)
  }

  /** Koszt dojścia w polach; nieskończoność = pieszo się tam nie dostanie */
  do(p: Point): number {
    const blisko = this.#blisko.do(p)
    if (blisko !== undefined) return blisko
    if (!this.#blisko.otwarty) return Infinity
    const daleko = this.#daleko?.do(p)
    if (daleko !== undefined) return daleko
    return this.#daleko && !this.#daleko.otwarty ? Infinity : Math.hypot(p.x - this.od.x, p.y - this.od.y) * NAOKOLO
  }

  /** Którędy się tam idzie, razem z końcami */
  droga(p: Point): Point[] {
    const po = this.#blisko.do(p) === undefined ? this.#daleko : this.#blisko
    return [this.od, ...((po?.do(p) ?? Infinity) < Infinity ? po!.droga(p) : []), p]
  }
}

/** Koszt krótkiego przejścia między przystankami, prosto po kresce */
export function poKresce(g: Game, a: Point, b: Point, znane: ReadonlySet<number>): number {
  const far = Math.hypot(b.x - a.x, b.y - a.y)
  const n = Math.max(1, Math.ceil(far / BLISKO))
  let sum = 0
  for (let i = 0; i <= n; i++) {
    const [x, y] = [a.x + ((b.x - a.x) * i) / n, a.y + ((b.y - a.y) * i) / n]
    // Przystań stoi na wodzie, więc na samych końcach nic nie przeszkadza
    const konce = !i || i === n
    const c = konce ? 1 : !znane.has(chunkAt(x, y)) ? NIEZNANE : terenBlisko(g, Math.floor(x / BLISKO), Math.floor(y / BLISKO))
    if (c === Infinity) return Infinity
    sum += c
  }
  return (far * sum) / (n + 1)
}
