import {BufferAttribute, BufferGeometry} from 'three'
import {Shape, type Vec} from '../kit.ts'
import type {Tabliczka} from './napis.ts'
import {type Opening, type Seat, stillPassenger} from './podrozni.ts'

/**
 * Części, które ruszają się albo znikają same w shaderze (material.ts). Do każdej idą trzy liczby a, b, c:
 * dzięki temu cały pojazd z kołami, wiązarami, lampami i pasażerami to dalej jedna siatka.
 */
export const RUCH = {
  /** Obraca się wokół osi na wysokości b w punkcie a, tak szybko, jak toczy się po szynie; c = 1 skręca na łuku jak w autobusie */
  kolo: 1,
  /** a = promień korby, b = promień koła, c = 0 przy korbie, 1 przy krzyżulcu, który chodzi tylko w przód i w tył */
  drag: 2,
  /** Waha się wokół punktu (a, b) o c radianów, w rytmie z wahacz.ts */
  wahacz: 3,
  /** Bęben o osi wzdłuż pojazdu, na wysokości b */
  beben: 4,
  /** Leżący krążek wokół pionu w punkcie (a, c) */
  wiatrak: 5,
  /** Reflektor; a > 0 z przodu, a < 0 z tyłu */
  biala: 6,
  czerwona: 7,
  /** Widać tylko, gdy ten koniec jest czołem pociągu, i na chwilę znika przy mrugnięciu */
  oko: 8,
  /** Widać zawsze, gdy nie widać oka */
  powieka: 9,
  /** Maszynista: c = 2, widać go, gdy ktoś prowadzi. Pasażerów rysuje podrozni.ts. */
  pasazer: 10,
  /** Skrzydło drzwi, które odjeżdża o a */
  drzwi: 11,
  /** Lampka choinkowa; c = przesunięcie w fazie */
  lampka: 12,
  /** Świeci na zielono i niebiesko, pulsując: duch */
  duch: 13,
  /** Ściany budki: znikają, gdy patrzymy z jej środka, a reszta pojazdu zostaje */
  budka: 14,
  /** Idzie za torem na łuku, a pudło nad nim zostaje proste */
  wozek: 15,
  /** Obraca się wokół osi w punkcie (a, b) w rytmie wahacza; c = 1 wstecz, -1 w przód, jak pedały */
  korba: 16,
  /** Łączy belkę z korbą: a = odległość zaczepu od osi wahacza, b = promień korby, c = 0 przy korbie, 1 przy belce */
  korbowod: 17,
  /** Światło stopu: jaśnieje przy hamowaniu */
  stop: 18,
  /** Kierunkowskaz; c = 1 prawy, -1 lewy */
  migacz: 19,
  /** Pałąk trolejbusu od dachu na wysokości a do drutu na wysokości b: idzie za drutem na boki, a bez sieci opada */
  palak: 20,
  // Ładunek. Cały towar jest jedną siatką, a ile go widać, mówi czwarta liczba `run`: zapełnienie od 0 do 1.
  /** Sztuka towaru: widać ją od zapełnienia c */
  sztuka: 21,
  /** Wierzch sypkiego towaru: przy pustym wagonie leży o a niżej i ma b długości i c szerokości, bo lej zwęża się ku dołowi */
  poziom: 22,
  /** Kopiec, który rośnie od punktu (a, b, c), zawsze pod tym samym kątem */
  kopiec: 23,
  /** Słupek wskaźnika: rośnie od wysokości b */
  slupek: 24
} as const
export type Ruch = keyof typeof RUCH

interface Span {
  from: number
  to: number
  kind: number
  a: number
  b: number
  c: number | ((x: number, y: number, z: number) => number)
}

/** Miejsca, z których trains.ts puszcza dym, parę i iskry */
export interface Mark {
  kind: 'komin' | 'spaliny' | 'cylinder' | 'drut' | 'kuchnia' | 'szlif'
  at: Vec
}

/** Kształt pojazdu: zwykłe klocki, a do tego części ruchome i drobiazgi, których z daleka się nie rysuje */
export class Bryla extends Shape {
  readonly moves: Span[] = []
  readonly marks: Mark[] = []
  /** Okna prawej burty, w których pokazują się ludzie, i miejsca na wierzchu; z nich powstaje `seats` */
  readonly openings: Opening[] = []
  readonly open: Seat[] = []
  /** Miejsca pasażerów w kolejności zajmowania */
  seats: readonly Seat[] = []
  /** Tabliczki, na których zamiast fabrycznego napisu może stać cel kursu; patrz napis.ts */
  readonly tabliczki: Tabliczka[] = []
  readonly #fine: [number, number][] = []
  readonly #litery: [number, number][] = []
  #inFine = false

  /** Pomija trójkąty bez pola: powstają tam, gdzie dwa fazowania schodzą się w jeden punkt, i tylko psują światło */
  override tri(a: Vec, b: Vec, c: Vec, color: string, glow = 0): this {
    const [ux, uy, uz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
    const [vx, vy, vz] = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]
    const area = (uy * vz - uz * vy) ** 2 + (uz * vx - ux * vz) ** 2 + (ux * vy - uy * vx) ** 2
    return area < 1e-16 ? this : super.tri(a, b, c, color, glow)
  }

  ruch(kind: Ruch, a: number, b: number, c: Span['c'], draw: (s: this) => void): this {
    const from = this.vertices
    draw(this)
    this.moves.push({from, to: this.vertices, kind: RUCH[kind], a, b, c})
    return this
  }

  /** Dokłada na koniec inną zastygłą bryłę, taką jak jest */
  dolacz(o: Bryla): this {
    for (const co of ['position', 'normal', 'color', 'fx'] as const) for (const n of o[co]) this[co].push(n)
    return this
  }

  /** Nadaje ruch wszystkiemu, co jeszcze własnego nie ma */
  reszta(kind: Ruch): void {
    this.moves.push({from: 0, to: this.vertices, kind: RUCH[kind], a: 0, b: 0, c: 0})
  }

  /** Drobiazg: ramka okna, poręcz, napis. Znika, gdy kamera odjedzie. */
  drobne(draw: (s: this) => void): this {
    if (this.#inFine) {
      draw(this)
      return this
    }
    this.#inFine = true
    const from = this.vertices
    draw(this)
    this.#inFine = false
    this.#fine.push([from, this.vertices])
    return this
  }

  /** Fabryczny napis na tabliczce. Da się go pominąć bez budowania modelu od nowa. */
  litery(draw: (s: this) => void): this {
    const from = this.vertices
    this.drobne(draw)
    this.#litery.push([from, this.vertices])
    return this
  }

  /** Najpierw wierzchołki, które rysują się zawsze, potem drobiazgi, a na końcu fabryczne napisy */
  order(): {list: Uint32Array; coarse: number; plain: number} {
    const n = this.vertices
    const list = new Uint32Array(n)
    let at = 0
    let next = 0
    for (const [from, to] of this.#fine) {
      for (let i = next; i < from; i++) list[at++] = i
      next = to
    }
    for (let i = next; i < n; i++) list[at++] = i
    const coarse = at
    const letter = (i: number): boolean => this.#litery.some(([from, to]) => i >= from && i < to)
    for (const [from, to] of this.#fine) for (let i = from; i < to; i++) if (!letter(i)) list[at++] = i
    const plain = at
    for (const [from, to] of this.#litery) for (let i = from; i < to; i++) list[at++] = i
    return {list, coarse, plain}
  }
}

/** Skala liczb a, b, c zapisanych jako całkowite */
export const RUCH_SCALE = 8192

export interface Baked {
  /** Wszystko */
  full: BufferGeometry
  /** To samo bez drobiazgów; dzieli z `full` pamięć karty graficznej */
  lite: BufferGeometry
  /** Wszystko oprócz fabrycznych napisów na tabliczkach */
  plain: BufferGeometry
  tabliczki: readonly Tabliczka[]
  /** Najwyższy punkt */
  top: number
  marks: readonly Mark[]
  seats: readonly Seat[]
  /** Kiedy ostatnio było widać; patrz Fleet */
  used: number
  /** Towar, którego widać tyle, ile go jest: cień musi to policzyć tak samo */
  ladunek: boolean
}

/** Cztery liczby na wierzchołek: a, b, c i rodzaj ruchu */
function codes(s: Bryla): Int16Array {
  const raw = new Int16Array(s.vertices * 4)
  // Od końca, bo część zagnieżdżona (maszynista w budce) kończy się wcześniej i ma pierwszeństwo
  for (const m of [...s.moves].reverse()) {
    for (let i = m.from; i < m.to; i++) {
      const c = typeof m.c === 'number' ? m.c : m.c(s.position[i * 3]!, s.position[i * 3 + 1]!, s.position[i * 3 + 2]!)
      raw[i * 4] = Math.round(m.a * RUCH_SCALE)
      raw[i * 4 + 1] = Math.round(m.b * RUCH_SCALE)
      raw[i * 4 + 2] = Math.round(c * RUCH_SCALE)
      raw[i * 4 + 3] = m.kind
    }
  }
  return raw
}

const WARM = [1, 0.93, 0.72] as const
const OFF = [0.2, 0.23, 0.26] as const

/**
 * Dokłada do `out` człon zastygły jak do zdjęcia, na zwykłym materiale świata: oczy otwarte, lampy zapalone,
 * ludzie na miejscach. `front` i `rear` to lampy na końcach członu, jak w material.ts, a `x` to jego miejsce w składzie.
 */
export function still(out: Shape, s: Bryla, x: number, front: number, rear: number, crowd = 0.72): void {
  const raw = codes(s)
  for (let i = 0; i < s.vertices; i += 3) {
    const kind = raw[i * 4 + 3]!
    const lamp = raw[i * 4]! > 0 ? front : rear
    if (kind === RUCH.oko && lamp !== 1) continue
    if (kind === RUCH.powieka && lamp === 1) continue
    if (kind === RUCH.pasazer) {
      if (front !== 1) continue
    }
    const paint = kind === RUCH.biala ? (lamp === 1 ? WARM : OFF) : null
    const lit = kind === RUCH.lampka || (kind === RUCH.biala && lamp === 1) ? 242 : kind === RUCH.duch ? 150 : -1
    for (let k = i; k < i + 3; k++) {
      const p = k * 3
      out.position.push(s.position[p]! + x, s.position[p + 1]!, s.position[p + 2]!)
      out.normal.push(s.normal[p]!, s.normal[p + 1]!, s.normal[p + 2]!)
      if (paint) out.color.push(paint[0], paint[1], paint[2])
      else out.color.push(s.color[p]!, s.color[p + 1]!, s.color[p + 2]!)
      const f = k * 4
      out.fx.push(lit < 0 ? s.fx[f]! : lit, s.fx[f + 1]!, s.fx[f + 2]!, s.fx[f + 3]!)
    }
  }
  const seed = Math.round(x * 100) * 131 + s.seats.length
  s.seats.slice(0, Math.round(s.seats.length * crowd)).forEach((seat, i) => {
    for (const p of [seat.right, seat.left]) if (p) stillPassenger(out, p, seat.pose, x, seed + i)
  })
}

/** Ładunek zapełniony w `fill`, zastygły do zdjęcia: liczy to samo co shader (material.ts) */
export function zapelnij(s: Bryla, fill: number): Bryla {
  const out = new Bryla()
  if (fill <= 0) return out
  const f = Math.min(1, fill)
  const raw = codes(s)
  for (let i = 0; i < s.vertices; i += 3) {
    const kind = raw[i * 4 + 3]!
    const [a, b, c] = [raw[i * 4]! / RUCH_SCALE, raw[i * 4 + 1]! / RUCH_SCALE, raw[i * 4 + 2]! / RUCH_SCALE]
    if (kind === RUCH.sztuka && f < c) continue
    for (let k = i; k < i + 3; k++) {
      let [x, y, z] = [s.position[k * 3]!, s.position[k * 3 + 1]!, s.position[k * 3 + 2]!]
      if (kind === RUCH.poziom) {
        y -= a * (1 - f)
        x *= b + (1 - b) * f
        z *= c + (1 - c) * f
      } else if (kind === RUCH.kopiec) {
        const g = Math.cbrt(f)
        ;[x, y, z] = [a + (x - a) * g, b + (y - b) * g, c + (z - c) * g]
      } else if (kind === RUCH.slupek) y = b + (y - b) * f
      out.position.push(x, y, z)
      for (let j = 0; j < 3; j++) {
        out.normal.push(s.normal[k * 3 + j]!)
        out.color.push(s.color[k * 3 + j]!)
      }
      for (let j = 0; j < 4; j++) out.fx.push(s.fx[k * 4 + j]!)
    }
  }
  return out
}

/** Zamienia kształt w dwie siatki o wspólnych tablicach: pełną i odchudzoną */
export function bake(s: Bryla): Baked {
  const {list, coarse, plain: bare} = s.order()
  const n = list.length
  const position = new Float32Array(n * 3)
  const normal = new Int8Array(n * 3)
  const color = new Uint8Array(n * 3)
  const fx = new Uint8Array(n * 4)
  const ruch = new Int16Array(n * 4)
  const raw = codes(s)

  let top = 0
  for (let k = 0; k < n; k++) {
    const i = list[k]!
    for (let j = 0; j < 3; j++) {
      position[k * 3 + j] = s.position[i * 3 + j]!
      normal[k * 3 + j] = Math.round(s.normal[i * 3 + j]! * 127)
      color[k * 3 + j] = Math.max(0, Math.min(255, Math.round(s.color[i * 3 + j]! * 255)))
    }
    top = Math.max(top, s.position[i * 3 + 1]!)
    for (let j = 0; j < 4; j++) {
      fx[k * 4 + j] = s.fx[i * 4 + j]!
      ruch[k * 4 + j] = raw[i * 4 + j]!
    }
    // Okna domów gasną nad ranem, a w pociągu światło pali się całą noc
    if (fx[k * 4]! > 0 && fx[k * 4]! < 128) fx[k * 4 + 3] = (fx[k * 4 + 3]! & 0xe0) | 24 | (fx[k * 4 + 3]! & 7)
  }
  const full = new BufferGeometry()
  full.setAttribute('position', new BufferAttribute(position, 3))
  full.setAttribute('normal', new BufferAttribute(normal, 3, true))
  full.setAttribute('color', new BufferAttribute(color, 3, true))
  full.setAttribute('fx', new BufferAttribute(fx, 4, true))
  full.setAttribute('ruch', new BufferAttribute(ruch, 4))
  const lite = new BufferGeometry()
  for (const [name, attribute] of Object.entries(full.attributes)) lite.setAttribute(name, attribute)
  lite.setDrawRange(0, coarse)
  const plain = new BufferGeometry()
  for (const [name, attribute] of Object.entries(full.attributes)) plain.setAttribute(name, attribute)
  plain.setDrawRange(0, bare)
  return {
    full,
    lite,
    plain,
    tabliczki: s.tabliczki,
    top,
    marks: s.marks,
    seats: s.seats,
    used: 0,
    ladunek: s.moves.some(m => m.kind >= RUCH.sztuka)
  }
}
