import {gotowy} from '../../shared/budowy.ts'
import {perkOf} from '../../shared/catalog/rzeczy.ts'
import {buildingType} from '../../shared/catalog/buildings.ts'
import {GEARS} from '../../shared/characters.ts'
import {DAY_MS, darkAt, hourAt, SEASON_MS, type Season, yearAt} from '../../shared/climate.ts'
import {weatherNow} from '../../shared/events.ts'
import {type FindGroup, FIND_MS, findOf, findsIn} from '../../shared/finds.ts'
import {bitesNow, FISH_IDS, fishOf, type WaterKind, waterNear, waterOf} from '../../shared/fish.ts'
import {clamp, distance, DIRS, DX, DY, type Point, SIDES, tileKey} from '../../shared/geo.ts'
import {naKolkach, type Postac} from '../../shared/misje.ts'
import {pick, type Random} from '../../shared/random.ts'
import {snowyIn} from '../../shared/seasons.ts'
import {isWater, type Resource, Terrain} from '../../shared/worldgen.ts'
import {weatherIn, yearIn} from '../../shared/biomy.ts'
import type {Game} from '../game.ts'
import type {Auto, Building, Crossing, Player, Station, Town, Train} from '../types.ts'
import {droga, podloga} from './droga.ts'
import {postac, type RolaId} from './postacie.ts'

/** Tu się tej misji nie da zrobić. Jeden wspólny wyjątek, bo leci często i nikt nie czyta jego śladu. */
class Nie extends Error {}
const NIE = new Nie()
export const nie = (): never => {
  throw NIE
}
export const czyNie = (e: unknown): boolean => e === NIE

/** Dróżnik i jego kłopoty są przy pociągach: przy tramwaju nikt ich nie liczy, a na wiadukcie nie ma na co patrzeć */
const kolejowy = (g: Game, c: Crossing): boolean => c.category !== 'W' && g.world.naZiemi('rail', c.x, c.y) !== 0

/** Gdzie szukać zleceniodawcy */
export type Gdzie = 'wies' | 'przydomu' | 'stacja' | 'przejazd' | 'woda' | 'las' | 'plener'

const LAS = (k: Terrain): boolean => k === Terrain.FOREST
const LAD = (k: Terrain): boolean => k >= Terrain.BEACH && k <= Terrain.HILL

/** Tyle pierwszych spraw w życiu jest bardzo prostych */
const PIERWSZE = 3
export const nowicjusz = (p: Player): boolean => (p.stats.misje ?? 0) < PIERWSZE

/** Jak daleko od gracza układa się misje: nowicjusz ma wszystko pod nosem, a kto ma auto i poziom, jeździ dalej */
export const promien = (g: Game, p: Player): number => {
  if (nowicjusz(p)) return 32
  const wheels = p.gear ? (GEARS[p.gear].speed - 1) * 60 : 0
  const car = p.auto !== null || p.statek !== null || maAuto(g, p) ? 25 : 0
  return clamp(42 + p.level * 2.5 + wheels + car, 42, 110)
}

const maAuto = (g: Game, p: Player): boolean => autoObok(g, p, 60) !== null

/** Własne auto, które stoi w pobliżu */
export function autoObok(g: Game, p: Player, r: number): Auto | null {
  for (const id of g.world.autoGrid.near(p.x, p.y, r)) {
    const a = g.world.autos.get(id)
    if (a?.owner === p.id && distance(a.x, a.y, p.x, p.y) <= r) return a
  }
  return null
}

/** Wszystko, co da się powiedzieć o okolicy jednego gracza. Liczy się leniwie: pyta tylko o to, czego chce dana misja. */
export class Okolica {
  readonly g: Game
  readonly p: Player
  readonly los: Random
  readonly R: number
  readonly x: number
  readonly y: number
  /** Pola, na których ktoś już stoi */
  readonly #zajete = new Set<number>()

  constructor(g: Game, p: Player, los: Random, zajete: Iterable<Point> = []) {
    this.g = g
    this.p = p
    this.los = los
    this.R = promien(g, p)
    this.x = p.x
    this.y = p.y
    for (const q of zajete) this.#zajete.add(tileKey(Math.floor(q.x), Math.floor(q.y)))
  }

  /** Jedna z wersji */
  jedna<T>(...lista: readonly T[]): T {
    return pick(lista, this.los)
  }

  ile(od: number, doIlu: number): number {
    return od + Math.floor(this.los() * (doIlu - od + 1))
  }

  // --- Czas i niebo ---

  get godzina(): number {
    return hourAt(this.g.time)
  }

  /** Ciemno i jeszcze trochę potrwa */
  get noc(): boolean {
    return darkAt(this.godzina) > 0.75 && darkAt(hourAt(this.g.time + 150_000)) > 0.75
  }

  get kraina() {
    return this.g.world.biome(Math.floor(this.x), Math.floor(this.y))
  }

  get pora(): Season {
    return yearIn(this.kraina, yearAt(this.g.time)).season
  }

  /** Czy za chwilę pora się nie zmieni i warunek nie przepadnie w pół drogi */
  get trwale(): boolean {
    return SEASON_MS - (this.g.time % SEASON_MS) > 6 * 60_000
  }

  get snieg(): boolean {
    return this.podSniegiem(this)
  }

  /** Za granicą krainy może już nie być śniegu, chociaż u gracza jest */
  podSniegiem(q: Point): boolean {
    const kraina = this.g.world.biome(Math.floor(q.x), Math.floor(q.y))
    return snowyIn(kraina, this.g.time) && snowyIn(kraina, this.g.time + 5 * 60_000)
  }

  /** Czym da się teraz rzucać */
  get rzuca(): boolean {
    const {season} = yearAt(this.g.time)
    return this.trwale && (this.snieg || ((season === 'lato' || season === 'jesien') && !snowyIn(this.kraina, this.g.time)))
  }

  get pada(): boolean {
    const rain = (t: number): number => weatherIn(this.kraina, weatherNow(t)).rain
    return rain(this.g.time) > 0.35 && rain(this.g.time + 90_000) > 0.35
  }

  /** Czy do końca doby starczy na coś dłuższego */
  get doba(): number {
    return Math.floor(this.g.time / DAY_MS)
  }

  get naKolkach(): boolean {
    return this.p.gears.some(naKolkach)
  }

  get latarka(): boolean {
    return perkOf(this.p.items, 'swiatlo') > 1
  }

  // --- Miejsca ---

  #blisko(q: Point, od: Point, min: number, max: number): boolean {
    const far = distance(q.x, q.y, od.x, od.y)
    return far >= min && far <= max
  }

  wolne(x: number, y: number): boolean {
    return podloga(this.g, x, y) === 1 && !this.#zajete.has(tileKey(x, y))
  }

  /** Zajmuje pole, żeby dwie postacie nie stanęły jedna w drugiej */
  zajmij(x: number, y: number): Point {
    this.#zajete.add(tileKey(x, y))
    return {x: x + 0.5, y: y + 0.5}
  }

  miasta(min = 0, max = this.R, od: Point = this): Town[] {
    return [...this.g.world.townGrid.near(od.x, od.y, max)]
      .map(id => this.g.world.towns.get(id)!)
      .filter(t => this.#blisko(t, od, min, max))
      .sort((a, b) => distance(a.x, a.y, od.x, od.y) - distance(b.x, b.y, od.x, od.y))
  }

  domy(min = 0, max = this.R, od: Point = this): Building[] {
    return this.#tasuj(
      [...this.g.world.buildingGrid.near(od.x, od.y, max)]
        .map(id => this.g.world.buildings.get(id)!)
        .filter(b => gotowy(b) && this.#blisko(b, od, min, max))
    )
  }

  #tasuj<T>(lista: T[]): T[] {
    for (let i = lista.length - 1; i > 0; i--) {
      const j = Math.floor(this.los() * (i + 1))
      ;[lista[i], lista[j]] = [lista[j]!, lista[i]!]
    }
    return lista
  }

  /** Pole pod ścianą budynku, na którym da się stanąć */
  podDomem(b: Building): Point | null {
    const {size} = buildingType(b.type)
    const mid = Math.floor((size - 1) / 2)
    for (const d of SIDES) {
      const x = b.x + (DX[d] > 0 ? size : DX[d] < 0 ? -1 : mid)
      const y = b.y + (DY[d] > 0 ? size : DY[d] < 0 ? -1 : mid)
      if (this.wolne(x, y)) return this.zajmij(x, y)
    }
    return null
  }

  /** Kilka różnych progów w okolicy */
  progi(n: number, od: Point, max: number, min = 0): Point[] {
    const out: Point[] = []
    const far = (b: Building): number => distance(b.x, b.y, od.x, od.y)
    // W małym przysiółku wszystkie domy bywają bliżej niż `min`, więc wtedy bierzemy najdalszy z nich
    const bliskie = min ? this.domy(0, min, od).sort((a, b) => far(b) - far(a)) : []
    for (const b of [...this.domy(min, max, od), ...bliskie]) {
      const q = this.podDomem(b)
      if (q) out.push(q)
      if (out.length === n) return out
    }
    return nie()
  }

  /** Wolne pole tuż obok czegoś, co samo jest zajęte */
  obok(x: number, y: number, r = 2): Point | null {
    for (let i = 0; i < 16; i++) {
      const d = DIRS[(i + Math.floor(this.los() * 8)) & 7]!
      const far = 1 + (i % r)
      const [tx, ty] = [x + DX[d] * far, y + DY[d] * far]
      if (this.wolne(tx, ty) && !this.g.world.rail(tx, ty) && !this.g.world.tram(tx, ty)) return this.zajmij(tx, ty)
    }
    return null
  }

  /** Losowe pole na dworze */
  plener(min: number, max: number, od: Point = this, teren: (k: Terrain) => boolean = LAD): Point {
    const w = this.g.world
    for (let i = 0; i < 40; i++) {
      const a = this.los() * Math.PI * 2
      const far = min + this.los() * (max - min)
      const x = Math.floor(od.x + Math.cos(a) * far)
      const y = Math.floor(od.y + Math.sin(a) * far)
      if (teren(w.kind(x, y)) && this.wolne(x, y) && !w.rail(x, y) && !w.tram(x, y) && !w.road(x, y)) return this.zajmij(x, y)
    }
    return nie()
  }

  las(min: number, max: number, od: Point = this): Point {
    return this.plener(min, max, od, LAS)
  }

  /** Kilka pól rozrzuconych po okolicy, nie za blisko siebie */
  rozrzuc(n: number, od: Point, min: number, max: number, teren?: (k: Terrain) => boolean, odstep = 4): Point[] {
    const out: Point[] = []
    for (let i = 0; i < n * 6 && out.length < n; i++) {
      const q = this.plener(min, max, od, teren)
      if (out.every(o => distance(o.x, o.y, q.x, q.y) >= odstep)) out.push(q)
    }
    return out.length === n ? out : nie()
  }

  stacje(min = 0, max = this.R): Station[] {
    return this.#tasuj([...this.g.world.stationGrid.near(this.x, this.y, max)].map(id => this.g.world.stations.get(id)!)).filter(s =>
      this.#blisko(s, this, min, max)
    )
  }

  przejazdy(min = 0, max = this.R): Crossing[] {
    return this.#tasuj([...this.g.world.crossingGrid.near(this.x, this.y, max)].map(key => this.g.world.crossings.get(key)!)).filter(
      c => kolejowy(this.g, c) && this.#blisko(c, this, min, max)
    )
  }

  /** Cud natury i pole, z którego go widać */
  cud(max = this.R * 1.4): {name: string; at: Point} {
    const w = this.g.world.gen
    for (const s of w.sightsIn(this.x - max, this.y - max, this.x + max, this.y + max)) {
      if (s.kind === 'rafa') continue
      const a = Math.atan2(this.y - s.y, this.x - s.x)
      for (let i = 0; i < 8; i++) {
        const turn = a + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * 0.7
        const r = s.size * 0.75 + 2.5
        const [x, y] = [Math.floor(s.x + Math.cos(turn) * r), Math.floor(s.y + Math.sin(turn) * r)]
        if (this.wolne(x, y)) return {name: s.name, at: this.zajmij(x, y)}
      }
    }
    return nie()
  }

  zloze(rodzaje: readonly Resource[], max = this.R): {resource: Resource; at: Point} {
    const [x, y] = [Math.floor(this.x), Math.floor(this.y)]
    const r = Math.ceil(max)
    for (const d of this.#tasuj(this.g.world.gen.depositsIn(x - r, y - r, x + r, y + r))) {
      if (!rodzaje.includes(d.resource) || this.g.world.buried(d)) continue
      const at = this.obok(d.x, d.y, 3)
      if (at) return {resource: d.resource, at}
    }
    return nie()
  }

  /**
   * Woda widziana z lądu: ostatnie suche pole i pierwsze suche za wodą, jeśli widać drugi brzeg.
   * Szukamy promieniami, bo to parę tysięcy tanich pytań, a nie przegląd całej okolicy.
   */
  woda(
    max = this.R,
    od: Point = this,
    chce?: (w: WaterKind) => boolean
  ): {brzeg: Point; water: WaterKind; drugi: Point | null; szer: number} {
    const w = this.g.world
    const turn = this.los() * Math.PI * 2
    let spare: ReturnType<Okolica['woda']> | null = null
    for (let i = 0; i < 20; i++) {
      const a = turn + (i / 20) * Math.PI * 2
      let dry: Point | null = null
      for (let r = 1; r < max; r++) {
        const [x, y] = [Math.floor(od.x + Math.cos(a) * r), Math.floor(od.y + Math.sin(a) * r)]
        const water = waterOf(w.kind(x, y))
        if (!water) {
          dry = this.wolne(x, y) ? {x, y} : null
          continue
        }
        if (!dry || (chce && !chce(water)) || !this.g.canSwim(x + 0.5, y + 0.5)) break
        let szer = 1
        let drugi: Point | null = null
        for (; szer < 34; szer++) {
          const [bx, by] = [Math.floor(od.x + Math.cos(a) * (r + szer)), Math.floor(od.y + Math.sin(a) * (r + szer))]
          if (isWater(w.kind(bx, by))) continue
          if (this.wolne(bx, by)) drugi = {x: bx + 0.5, y: by + 0.5}
          break
        }
        const found = {brzeg: {x: dry.x + 0.5, y: dry.y + 0.5}, water, drugi, szer}
        if (drugi) return found
        spare ??= found
        break
      }
    }
    return spare ?? nie()
  }

  /** Miejsce, z którego da się zarzucić wędkę */
  lowisko(max = this.R): {at: Point; water: WaterKind} {
    const w = this.g.world
    const found = this.woda(max)
    for (const [dx, dy] of [
      [0, 0],
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1]
    ] as const) {
      const at = {x: found.brzeg.x + dx, y: found.brzeg.y + dy}
      if (!this.wolne(Math.floor(at.x), Math.floor(at.y))) continue
      const near = waterNear((x, y) => w.kind(x, y), at.x, at.y)
      if (near) return {at, water: near.water}
    }
    return nie()
  }

  /** Rozmiar, który trafia się mniej więcej co trzecią rybę */
  miara(water: WaterKind): number {
    const able = FISH_IDS.filter(id => bitesNow(id, water, this.g.time) && !fishOf(id).junk)
    const all = able.reduce((sum, id) => sum + fishOf(id).weight, 0)
    const chance = (cm: number): number =>
      able.reduce((sum, id) => {
        const {size, weight} = fishOf(id)
        const need = clamp((cm - size[0]) / (size[1] - size[0]), 0, 1) ** (1 / 2.6)
        return sum + (weight / all) * (1 - need)
      }, 0)
    let cm = 15
    while (cm < 60 && chance(cm + 1) > 0.42) cm++
    return cm
  }

  /** Ile znalezisk z tej grupy leży w okolicy i czeka na tego gracza */
  znaleziska(grupa: FindGroup | undefined, max = Math.min(this.R, 70)): number {
    const {g, p} = this
    // Zaraz wyrosną nowe, a te znikną
    if (FIND_MS - (g.time % FIND_MS) < 5 * 60_000) return 0
    const r = Math.ceil(max)
    const [x, y] = [Math.floor(this.x), Math.floor(this.y)]
    const taken = new Set(p.taken.keys)
    return findsIn(g.world, g.world.gen.seed, x - r, y - r, x + r, y + r, g.time).filter(
      f => (!grupa || findOf(f.find).group === grupa) && !taken.has(tileKey(f.x, f.y)) && podloga(g, f.x, f.y) === 1
    ).length
  }

  /** Pociągi, które same jeżdżą w kółko w zasięgu */
  pociagi(max = this.R): Train[] {
    const out: Train[] = []
    for (const t of this.g.world.trains.values()) {
      if (
        t.layer === 'bus' ||
        t.driver?.kind !== 'maszynista' ||
        t.stops.length < 2 ||
        !this.g.isActive(t.owner) ||
        t.status === 'wykolejony'
      )
        continue
      if (distance(t.motion.x, t.motion.y, this.x, this.y) < max) out.push(t)
    }
    return out
  }

  /** Przejazd, przez który zaraz przejedzie pociąg i będzie wracał */
  ruchliwyPrzejazd(): Crossing {
    const w = this.g.world
    for (const t of this.pociagi(this.R * 1.5)) {
      let {x, y} = t.motion
      const seen: Crossing[] = []
      for (const d of [...t.motion.dirs, ...t.route].slice(0, 400)) {
        x += DX[d]
        y += DY[d]
        const c = w.crossings.get(tileKey(x, y))
        if (c && kolejowy(this.g, c) && distance(c.x, c.y, this.x, this.y) < this.R) seen.push(c)
      }
      if (seen.length) return this.jedna(...seen)
    }
    return nie()
  }

  /** Inni gracze, z którymi można coś zrobić razem */
  ludzie(max = 28): Player[] {
    const out: Player[] = []
    for (const {player} of this.g.sessions.values()) {
      if (player !== this.p && player.riding === null && player.auto === null && distance(player.x, player.y, this.x, this.y) < max)
        out.push(player)
    }
    return out
  }

  // --- Postacie ---

  /** Zwierzak z prośbą albo odbiorca; stoi tam, gdzie da się podejść */
  osoba(rola: RolaId, gdzie: Gdzie, min = 5, max = Math.min(this.R * 0.7, 45), od: Point = this): Postac {
    const at = this.#stanowisko(gdzie, min, max, od) ?? nie()
    return postac(rola, at.x, at.y)
  }

  #stanowisko(gdzie: Gdzie, min: number, max: number, od: Point): Point | null {
    switch (gdzie) {
      case 'wies':
        return this.progi(1, od, max, min)[0]!
      case 'przydomu':
        // W głuszy nie ma domów, ale ludzie z kłopotami są wszędzie
        for (const b of this.domy(min, max, od)) {
          const at = this.podDomem(b)
          if (at) return at
        }
        return this.plener(min, max, od)
      case 'stacja':
        for (const s of this.stacje(0, max)) {
          const at = this.obok(s.x, s.y, 3)
          if (at) return at
        }
        return null
      case 'przejazd':
        for (const c of this.przejazdy(0, max)) {
          const at = this.obok(c.x, c.y, 3)
          if (at) return at
        }
        return null
      case 'woda': {
        const {brzeg} = this.woda(max, od)
        return this.wolne(Math.floor(brzeg.x), Math.floor(brzeg.y)) ? this.zajmij(Math.floor(brzeg.x), Math.floor(brzeg.y)) : null
      }
      case 'las':
        return this.las(min, max, od)
      default:
        return this.plener(min, max, od)
    }
  }

  /** Ktoś w innej wsi, a gdy takiej nie ma, to przynajmniej w innym domu */
  sasiednia(rola: RolaId, od: Point): {kto: Postac; wies: Town | null} {
    const other = this.miasta(16, this.R, this).filter(t => distance(t.x, t.y, od.x, od.y) > 14)
    for (const t of other.slice(0, 3)) {
      const [b] = this.domy(0, 9, t)
      const at = b && this.podDomem(b)
      if (at) return {kto: postac(rola, at.x, at.y), wies: t}
    }
    return {kto: this.osoba(rola, 'wies', 8, this.R, od), wies: null}
  }

  /** Trasa po polach, na przykład dla kogoś, kogo się śledzi */
  trasa(a: Point, b: Point): [number, number][] {
    return droga(this.g, a, b, true)?.trasa ?? nie()
  }
}
