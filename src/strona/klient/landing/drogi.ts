import {Group, Mesh} from 'three'
import {settle} from '../../../client/render/batch.ts'
import type {Built} from '../../../client/render/ground.ts'
import {WORLD} from '../../../client/render/kit.ts'
import type {Lamp} from '../../../client/render/lamps.ts'
import {ASPHALT} from '../../../client/render/models/nawierzchnie.ts'
import {streetsLayer} from '../../../client/render/streets.ts'
import {tracksLayer} from '../../../client/render/tracks.ts'
import {type ClientChunk, world} from '../../../client/world.ts'
import {CHUNK, chunkAt, chunkKey, type Dir, DX, DY, opposite, tileIndex} from '../../../shared/geo.ts'
import {type Linia, type Miejsce, naLinii, type Odcinek} from '../../../shared/pasy.ts'
import type {TownInfo} from '../../../shared/protocol.ts'
import {planujDroge, planujWezel, type Zmiana} from '../../../shared/ukladanie.ts'
import {szkicNaMapie} from '../../../shared/wezly.ts'
import {Terrain} from '../../../shared/worldgen.ts'
import {plotAt} from '../../../shared/ziemia.ts'

/**
 * Prawdziwe drogi z gry: planuje je `ukladanie.ts`, a rysują te same warstwy, co na mapie gracza.
 * Każdy kawałek dostaje własny, pusty i płaski kąt mapy, który znika zaraz po narysowaniu.
 */
const ASFALT = 4
const AUTOSTRADA = 6
const DWUPASMOWKA = 5
const MIASTECZKO = 1
const WZDLUZ_X = 0b01000100
const WZDLUZ_Y = 0b00010001

type Pole = readonly [x: number, y: number]
type Warstwa = (c: ClientChunk) => Built

/** Droga auta po pasach, od jednego wylotu do drugiego. Wszystkie auta jadą tak samo szybko i wracają co `OBIEG`. */
export interface Trasa {
  /** O ile to auto wyprzedza zegar, żeby nikogo po drodze nie potrącić */
  start: number
  dlugosc: number
  /** Miejsce na trasie w układzie sceny */
  w(s: number, out: Miejsce): Miejsce
}

/** Lamp z gry i miejsc wolnych od asfaltu starcza na nocne zdjęcie z lotu ptaka */
export interface Wezelek {
  grupa: Group
  lampy: Lamp[]
  trasy: Trasa[]
  bok: number
  srodek: number
  /** Czy na tym punkcie zmieści się drzewo */
  wolne(x: number, z: number): boolean
}

export const OBIEG = 96
const KROK = 0.6
const TAKTY = OBIEG / KROK
/** Zderzak w zderzak z tyłu i lusterko w lusterko z boku */
const [DLUGO, SZEROKO, WYSOKO] = [1.15, 0.24, 0.25]

/** Tyle aut, ile się zmieści: każde następne szuka chwili, w której przejedzie całą trasę bez stłuczki */
function rozstaw(trasy: readonly Trasa[], ile: number): Trasa[] {
  const out: Trasa[] = []
  const zajete: Miejsce[][] = Array.from({length: TAKTY}, () => [])
  for (let i = 0; i < ile * 1.25 && out.length < ile; i++) {
    const t = trasy[i % trasy.length]!
    const punkty = Array.from({length: Math.floor(t.dlugosc / KROK)}, (_, k) => t.w(k * KROK, {x: 0, y: 0, z: 0, angle: 0}))
    for (let proba = 0; proba < TAKTY; proba += 4) {
      const start = (proba + i * 37) % TAKTY
      const stluczka = punkty.some((p, k) =>
        zajete[(k + start) % TAKTY]!.some(q => {
          const [dx, dy] = [q.x - p.x, q.y - p.y]
          const wzdluz = dx * Math.cos(p.angle) + dy * Math.sin(p.angle)
          const wBok = dy * Math.cos(p.angle) - dx * Math.sin(p.angle)
          return Math.abs(wzdluz) < DLUGO && Math.abs(wBok) < SZEROKO && Math.abs(q.z - p.z) < WYSOKO
        })
      )
      if (stluczka) continue
      for (const [k, p] of punkty.entries()) zajete[(k + start) % TAKTY]!.push(p)
      out.push({...t, start: OBIEG - start * KROK})
      break
    }
  }
  return out
}

let nr = 0
/** Pusta łąka `n` na `n` kawałków; pole (0, 0) to jej środek */
class Laka {
  readonly n: number
  readonly x: number
  readonly y: number
  readonly #kawalki: ClientChunk[] = []
  readonly #wezly: number[] = []
  /** Pole tuż przed końcem każdej drogi, która wychodzi z obrazu, i kierunek na zewnątrz */
  readonly #konce: {x: number; y: number; d: Dir}[] = []

  constructor(n: number, ulice: boolean) {
    this.n = n
    const [c0, d0] = [40 + (nr++ % 20) * 8, 40]
    this.x = (c0 + n / 2) * CHUNK
    this.y = (d0 + n / 2) * CHUNK
    // Świat gry losuje pagórki i zabytki, a tu ma być równo i pusto
    world.gen.height = () => 0
    world.gen.sightAt = () => null
    const pusto = (): Uint8Array => new Uint8Array(CHUNK * CHUNK)
    for (let i = 0; i < n * n; i++) {
      const [cx, cy] = [c0 + (i % n), d0 + Math.floor(i / n)]
      const c: ClientChunk = {
        key: chunkKey(cx, cy),
        cx,
        cy,
        kind: pusto().fill(Terrain.GRASS),
        height: new Float32Array((CHUNK + 1) ** 2),
        biome: pusto(),
        rail: pusto(),
        tram: pusto(),
        road: pusto(),
        wire: pusto(),
        surface: pusto(),
        pasy: new Uint16Array(CHUNK * CHUNK),
        deposits: []
      }
      world.chunks.set(c.key, c)
      this.#kawalki.push(c)
      if (!ulice) continue
      for (let y = 0; y < CHUNK; y++) for (let x = 0; x < CHUNK; x++) world.plots.set(plotAt(cx * CHUNK + x, cy * CHUNK + y), MIASTECZKO)
    }
    // Chodniki, zebry i latarnie dostaje tylko miejscowość, w której ma kto po nich chodzić
    if (ulice) world.towns.set(MIASTECZKO, {id: MIASTECZKO, population: 3000} as TownInfo)
  }

  #wpisz(zmiany: readonly Zmiana[]): void {
    for (const z of zmiany) {
      const c = world.chunks.get(chunkAt(z.x, z.y))
      if (!c) continue
      const at = tileIndex(z.x, z.y)
      c.road[at] = z.road
      c.pasy[at] = z.pasy
      c.surface[at] = z.surface
    }
    world.mapa.zapomnij()
    world.spis.zapomnij(this.x - this.n * CHUNK, this.y - this.n * CHUNK, this.x + this.n * CHUNK, this.y + this.n * CHUNK)
  }

  /** `d` prowadzi na zewnątrz, więc na drugim końcu auta pojawiają się i znikają */
  droga(od: Pole, d: Dir, ile: number, nawierzchnia: number, przekroj = 0): void {
    const path = Array.from({length: ile}, (_, i) => ({x: this.x + od[0] + DX[d] * i, y: this.y + od[1] + DY[d] * i}))
    const plan = planujDroge(world, path, nawierzchnia, przekroj, 1)
    if (plan.error) throw new Error(`Droga: ${JSON.stringify(plan.error)}`)
    this.#wpisz(plan.zmiany)
    this.#konce.push({...path.at(-2)!, d})
  }

  /** Pole ulicy bez porządków u sąsiadów: ten obok myśli, że droga biegnie dalej, więc urywa się równo na krawędzi */
  ulica(x: number, y: number, road: number): void {
    this.#wpisz([{x: this.x + x, y: this.y + y, road, pasy: 0, surface: road && ASFALT}])
  }

  tramwaj(od: Pole, ile: number): void {
    for (let i = 0; i < ile; i++) {
      const [x, y] = [this.x + od[0] + i, this.y + od[1]]
      world.chunks.get(chunkAt(x, y))!.tram[tileIndex(x, y)] = WZDLUZ_X
    }
    this.#wpisz([])
  }

  wezel(type: string, x: number, y: number, nawierzchnia: number): void {
    const w = {id: nr, type, x: this.x + x, y: this.y + y, turn: 0, n: 0, przekroj: 0, kind: nawierzchnia, owner: 1}
    const plan = planujWezel(world, w, 1)
    if (plan.error) throw new Error(`Węzeł: ${JSON.stringify(plan.error)}`)
    world.spis.add(w)
    this.#wezly.push(w.id)
    this.#wpisz(plan.zmiany)
  }

  /** Punkt (sx, sy) mapy trafia w początek grupy */
  *narysuj(warstwy: readonly Warstwa[], sx: number, sy: number): Generator<void, {grupa: Group; lampy: Lamp[]}> {
    const grupa = new Group()
    const lampy: Lamp[] = []
    const [ox, oy] = [this.x + sx, this.y + sy]
    for (const c of this.#kawalki)
      for (const warstwa of warstwy) {
        const {geometry, lamps} = warstwa(c)
        for (const g of Array.isArray(geometry) ? geometry : geometry ? [geometry] : []) {
          const m = settle(new Mesh(g, WORLD))
          m.castShadow = m.receiveShadow = true
          m.position.set(-ox, 0, -oy)
          m.updateMatrix()
          grupa.add(m)
        }
        for (const l of lamps ?? []) lampy.push({...l, x: l.x - ox, z: l.z - oy})
        yield
      }
    return {grupa, lampy}
  }

  /** Losowe trasy po pasach, od krawędzi do krawędzi */
  trasy(ile: number, los: () => number, sx: number, sy: number): Trasa[] {
    const naKoncach = this.#konce.map(({x, y, d}) => ({d, odcinki: world.mapa.ziemia(x, y)?.odcinki ?? []}))
    const wjazdy = naKoncach.flatMap(({d, odcinki}) => odcinki.filter(o => o.wjazd === opposite(d) && o.wyjazd === o.wjazd))
    const wyjazdy = new Set(naKoncach.flatMap(({d, odcinki}) => odcinki.filter(o => o.wyjazd === d)))
    const [ox, oy] = [this.x + sx, this.y + sy]
    const out: Trasa[] = []
    for (let i = 0; i < ile; i++) {
      const linie: Linia[] = []
      let o = wjazdy[Math.floor(los() * wjazdy.length)]
      // Kto krąży bez końca, ten nie nadaje się na trasę
      while (o && linie.length < 160) {
        linie.push(o.linia)
        if (wyjazdy.has(o)) {
          out.push(poLiniach(linie, ox, oy))
          break
        }
        const dalej: Odcinek[] = world.mapa.dalej(o)
        o = dalej[Math.floor(los() * dalej.length)]
      }
    }
    return out
  }

  sprzatnij(): void {
    for (const c of this.#kawalki) world.chunks.delete(c.key)
    for (const id of this.#wezly) world.spis.remove(id)
    this.#wpisz([])
  }
}

function poLiniach(linie: readonly Linia[], ox: number, oy: number): Trasa {
  const konce: number[] = []
  let dlugosc = 0
  for (const l of linie) konce.push((dlugosc += l.long))
  return {
    dlugosc,
    start: 0,
    w(s, out) {
      let i = 0
      while (i < konce.length - 1 && konce[i]! < s) i++
      naLinii(linie[i]!, s - (konce[i]! - linie[i]!.long), out)
      out.x -= ox
      out.y -= oy
      out.z += ASPHALT
      return out
    }
  }
}

/**
 * Rondo z tramwajem i po jednym polu każdej ulicy, która do niego dochodzi; początek układu to środek wyspy.
 * `tory` to szyny, słupy i drut na całej ulicy, po `dokad` pól w obie strony, ze skrzyżowaniem co `kwartal`.
 */
export function* rondo(dokad: number, kwartal: number): Generator<void, {grupa: Group; lampy: Lamp[]; tory: Group}> {
  const m = new Laka(2, true)
  const strony = [0, 2, 4, 6] as const
  for (const d of strony) m.droga([0, 0], d, 4, ASFALT)
  m.tramwaj([-dokad, 0], dokad * 2 + 1)
  m.wezel('rondo', -1, -1, ASFALT)
  for (const d of strony) m.ulica(DX[d] * 3, DY[d] * 3, 0)
  const ulice = yield* m.narysuj([streetsLayer], 0.5, 0.5)
  for (let i = 3; i <= dokad; i++) for (const k of [-i, i]) m.ulica(k, 0, i % kwartal ? WZDLUZ_X : WZDLUZ_X | WZDLUZ_Y)
  const {grupa: tory} = yield* m.narysuj([tracksLayer], 0.5, 0.5)
  m.sprzatnij()
  return {...ulice, tory}
}

/** Węzeł z dojazdami aż po horyzont; początek układu leży na osi drogi, która wychodzi na południe */
export function* wezel(type: string, ileAut: number, naPoludnie: number, reszta: number, los: () => number): Generator<void, Wezelek> {
  const m = new Laka(3, false)
  const s = szkicNaMapie({type, turn: 0, n: 0, przekroj: 0})
  const [x, y] = [-(s.w >> 1), -(s.h >> 1)]
  // Drogi stoją pierwsze, bo węzeł sam podpina te, które kończą się tuż przed nim
  for (const p of s.porty) {
    const [px, py] = [x + p.x + DX[p.d], y + p.y + DY[p.d]]
    // Ścieżka szerokiej drogi biegnie lewą kolumną, patrząc w stronę jazdy
    const lewa = p.wide - 1
    const od: Pole = p.d === 4 ? [px + lewa, py] : p.d === 6 ? [px, py + lewa] : [px, py]
    m.droga(od, p.d, p.d === 4 ? naPoludnie - (y + s.h) : reszta, AUTOSTRADA, p.wide > 1 ? DWUPASMOWKA : 0)
    yield
  }
  m.wezel(type, x, y, AUTOSTRADA)
  yield
  const poludnie = s.porty.find(p => p.d === 4)!
  const os = x + poludnie.x + poludnie.wide / 2
  const trasy = m.trasy(48, los, os, 0).filter(t => t.dlugosc < OBIEG)
  const {grupa, lampy} = yield* m.narysuj([streetsLayer], os, 0)
  m.sprzatnij()
  yield
  const at = {x: 0, y: 0, z: 0, angle: 0}
  const asfalt = new Set<string>()
  const komorka = (x2: number, z2: number): string => `${Math.floor(x2 * 2)} ${Math.floor(z2 * 2)}`
  const zajmij = (px: number, pz: number): void => {
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) asfalt.add(komorka(px + i * 0.4, pz + j * 0.4))
  }
  for (const {linia} of s.pasy)
    for (let i = 0; i <= linia.long; i += 0.5) {
      naLinii(linia, i, at)
      zajmij(at.x + x - os, at.y + y)
    }
  for (const t of trasy)
    for (let i = 0; i <= t.dlugosc; i += 0.5) {
      t.w(i, at)
      zajmij(at.x, at.y)
    }
  const wolne = (px: number, pz: number): boolean => !asfalt.has(komorka(px, pz))
  return {grupa, lampy, wolne, trasy: rozstaw(trasy, ileAut), bok: s.w, srodek: x + s.w / 2 - os}
}
