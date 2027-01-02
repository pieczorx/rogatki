import {czynny, gotowy} from '../../shared/budowy.ts'
import {autoType} from '../../shared/catalog/auta.ts'
import {type BuildingType, buildingType} from '../../shared/catalog/buildings.ts'
import {chunkAt, distance, DX, DY, type Point, SIDES, tileKey, tileOf} from '../../shared/geo.ts'
import {type Msg, msg} from '../../shared/i18n/tlumacz.ts'
import {farFrom} from '../../shared/jazda.ts'
import {howLong} from '../../shared/miasta.ts'
import {headTile} from '../../shared/motion.ts'
import {auraAt} from '../../shared/skutki.ts'
import {isRock, isWater} from '../../shared/worldgen.ts'
import {
  type CiosW,
  DROGA_TORNADA,
  gdzieTornado,
  KRATER_MS,
  LEJ,
  METEORYT_MS,
  type MojaSzkoda,
  NAJDALEJ,
  najwyzejZl,
  NAJWYZEJ_RZECZY,
  naprawaAuta,
  naprawaBudynku,
  naprawaPola,
  nazwaOchrony,
  OCHRONA,
  ochronaOd,
  OD_POZIOMU,
  type Oslona,
  OSTRZEZENIE_METEO_MS,
  OSTRZEZENIE_MS,
  pasuje,
  PRZERWA_H,
  SAMO_MS,
  STACJA_METEO,
  type StanZywiolow,
  type SzkodaPola,
  ZYWIOL_IDS,
  type ZywiolId,
  zywiolOf,
  type ZywiolTeraz
} from '../../shared/zywioly.ts'
import type {Game} from '../game.ts'
import type {Auto, Building, Player, Train} from '../types.ts'
import {SEMAFOR} from '../znaki.ts'
import {fleetOf, showAuto} from './auta.ts'
import {przewroc} from './kraksy.ts'
import {stepPlonace} from './plonace.ts'

/**
 * Groźna pogoda. Raz na kilkanaście godzin jedno zjawisko na całej mapie: najpierw zapowiedź z megafonu, potem uderzenia,
 * każde sprawdza ochronę w chwili, gdy trafia, więc wał postawiony minutę przed wodą też się liczy.
 * Cały stan leży w jednej notatce świata, a szkody przy rzeczach, więc restart niczego nie gubi ani nie psuje drugi raz.
 */

const GODZINA = 60 * 60_000
/** Gdy nie ma kogo albo czego ruszyć, próbuje się znowu po takim czasie */
const PONOW_MS = 60_000
/** Wokół wsi, w której zaczynają nowe osoby, i wokół pierwszych wsi początkujących nie dzieje się nic */
const SPOKOJ_WSI = 24
const SPOKOJ_STARTU = 12
/** Tyle pól od wody sięga powódź, a tyle od skały lawina */
const BRZEG = 3
const STOK = 4
/** Tyle leży przewrócony skład, zanim podniesie go dźwig */
const LEZY_MS = 3 * 60_000
/** W tylu miejscach gracza szuka się czegoś, w co dałoby się trafić */
const PROBY = 6

interface Cel extends Point {
  co: CiosW
  id: number
  at: number
}

/** To, co przeżywa restart */
interface Zapis extends StanZywiolow {
  nastepny: number
  zaczete: boolean
  cele: Cel[]
  /** Ile rzeczy każdego gracza zepsuło to zjawisko i na jaką kwotę */
  rachunki: Record<number, {n: number; zl: number}>
}
export interface Stan extends Zapis {
  /** Numery uszkodzonych budynków oraz uszkodzonych i płonących aut */
  budynki: Set<number>
  auta: Set<number>
  /** W co tornado już trafiło, żeby ochrona nie chwaliła się co sekundę */
  widziane: Set<string>
  /** Co gracz ma już na swojej liście szkód */
  wyslane: Map<number, string>
}

const stany = new WeakMap<Game, Stan>()

const losowaPrzerwa = (g: Game): number => (PRZERWA_H[0] + g.random() * (PRZERWA_H[1] - PRZERWA_H[0])) * GODZINA

export function stanOf(g: Game): Stan {
  const known = stany.get(g)
  if (known) return known
  const pusty: Zapis = {nastepny: 0, zaczete: false, cele: [], rachunki: {}, teraz: null, pola: [], kratery: [], plonace: []}
  const zapis = {...pusty, ...g.world.noted<Partial<Zapis>>('zywioly', {})}
  const s: Stan = {...zapis, budynki: new Set(), auta: new Set(), widziane: new Set(), wyslane: new Map()}
  stany.set(g, s)
  for (const b of g.world.buildings.values()) if (b.szkoda) s.budynki.add(b.id)
  for (const a of g.world.autos.values()) if (a.szkoda || a.plonie) s.auta.add(a.id)
  for (const p of s.pola) g.world.uszkodzTor(p.x, p.y, true)
  if (!s.nastepny) {
    s.nastepny = g.time + losowaPrzerwa(g)
    zapisz(g, s)
  }
  return s
}

function zapisz(g: Game, s: Stan): void {
  const {nastepny, zaczete, cele, rachunki, teraz, pola, kratery, plonace} = s
  g.world.note('zywioly', {nastepny, zaczete, cele, rachunki, teraz, pola, kratery, plonace} satisfies Zapis)
}

/** Połączona postać bierze też rachunek szkód z trwającego zjawiska, a po usuniętej (`na` = null) nic nie zostaje */
export function przepiszRachunek(g: Game, z: number, na: number | null): void {
  const s = stanOf(g)
  s.wyslane.delete(z)
  const stary = s.rachunki[z]
  if (!stary) return
  delete s.rachunki[z]
  if (na !== null) {
    const {n, zl} = s.rachunki[na] ?? {n: 0, zl: 0}
    s.rachunki[na] = {n: n + stary.n, zl: zl + stary.zl}
  }
  zapisz(g, s)
}

export const stanZywiolow = (g: Game): StanZywiolow => {
  const {teraz, pola, kratery, plonace} = stanOf(g)
  return {teraz, pola, kratery, plonace}
}

/** Mówi wszystkim, co się zmieniło, i zapisuje */
export function oglos(g: Game, s: Stan): void {
  zapisz(g, s)
  g.out.all('zywiol', stanZywiolow(g))
}

// --- Kogo i co wolno ruszyć ---

/** Właściciel, który gra właśnie teraz i nie jest początkujący */
const doswiadczony = (g: Game, id: number | null): Player | undefined => {
  const p = id ? g.sessions.get(id)?.player : undefined
  return p && p.level >= OD_POZIOMU ? p : undefined
}

/** Miejsca, w których zaczynają nowe osoby; liczone raz na sekundę, i to tylko wtedy, gdy coś się dzieje */
const spokojne = new WeakMap<Game, {tick: number; lista: (Point & {r: number})[]}>()
function wSpokoju(g: Game, x: number, y: number): boolean {
  let s = spokojne.get(g)
  if (s?.tick !== g.tick) {
    const start = g.world.towns.get(g.world.spawnTown ?? -1)
    const lista = start ? [{x: start.x, y: start.y, r: SPOKOJ_WSI}] : []
    for (const p of g.world.players.values())
      if (p.start && p.level < OD_POZIOMU) for (const [px, py] of [p.start.a, p.start.b]) lista.push({x: px, y: py, r: SPOKOJ_STARTU})
    spokojne.set(g, (s = {tick: g.tick, lista}))
  }
  return g.world.townAt(Math.floor(x), Math.floor(y))?.id === g.world.spawnTown || s.lista.some(q => distance(q.x, q.y, x, y) < q.r)
}

const srodek = (b: Building): Point => {
  const pol = buildingType(b.type).size / 2
  return {x: b.x + pol, y: b.y + pol}
}

const przyWodzie = (g: Game, x: number, y: number, size = 1): boolean => {
  for (let i = -BRZEG; i < size + BRZEG; i++)
    for (let k = -BRZEG; k < size + BRZEG; k++) if (isWater(g.world.kind(Math.floor(x) + i, Math.floor(y) + k))) return true
  return false
}

/** Najbliższa skała nad torem: stamtąd zejdzie lawina */
function skalaNad(g: Game, x: number, y: number): Point | null {
  let best: Point | null = null
  let near = STOK + 0.5
  for (let i = -STOK; i <= STOK; i++)
    for (let k = -STOK; k <= STOK; k++) {
      const far = Math.hypot(i, k)
      if (far >= near || !isRock(g.world.kind(x + i, y + k))) continue
      near = far
      best = {x: x + i + 0.5, y: y + k + 0.5}
    }
  return best
}

/** Im wyżej, tym bliżej do pioruna */
const wysoki = (type: BuildingType): boolean => type.group === 'wiezowiec' || (type.housing ?? 0) / type.size ** 2 >= 80
const mieszka = (type: BuildingType): boolean => type.group === 'dom' || type.group === 'wiezowiec'

/** W jakie budynki trafia który żywioł */
const BUDYNKI: Record<ZywiolId, ((g: Game, b: Building, type: BuildingType) => boolean) | null> = {
  pozar: (_g, _b, type) => mieszka(type) || type.group === 'fabryka',
  tornado: () => true,
  piorun: (_g, _b, type) => wysoki(type),
  grad: (_g, _b, type) => mieszka(type) || type.group === 'sklep',
  powodz: (g, b, type) => mieszka(type) && przyWodzie(g, b.x, b.y, type.size),
  lawina: null,
  meteoryt: () => true
}

const polaWokol = function* (x: number, y: number, r: number): Generator<Point> {
  const [cx, cy] = [Math.floor(x), Math.floor(y)]
  for (let i = -r; i <= r; i++) for (let k = -r; k <= r; k++) if (i * i + k * k <= r * r) yield {x: cx + i, y: cy + k}
}

/** Kawałki linii, w które trafia ten żywioł */
function rodzajPola(g: Game, co: ZywiolId, x: number, y: number): SzkodaPola['co'] | null {
  const w = g.world
  if (co === 'piorun') return w.znaki.at(x, y) & SEMAFOR ? 'semafor' : w.wire(x, y) ? 'siec' : null
  // Most stoi nad wodą po to, żeby mu było wszystko jedno, a na wiadukt fala nie wejdzie
  if (co === 'powodz')
    return (w.rail(x, y) || w.tram(x, y)) && !isWater(w.kind(x, y)) && !w.wiadukt(x, y) && przyWodzie(g, x, y) ? 'tor' : null
  // W tunelu lawiny nie słychać
  if (co === 'lawina') return w.rail(x, y) && !isRock(w.kind(x, y)) && skalaNad(g, x, y) ? 'tor' : null
  return null
}

const MA_POLA: ReadonlySet<ZywiolId> = new Set(['piorun', 'powodz', 'lawina'])

/** Wszystko w okolicy, w co ten żywioł mógłby trafić i co naprawdę wolno mu ruszyć */
function* wZasiegu(g: Game, co: ZywiolId, x: number, y: number, r: number): Generator<Cel> {
  const w = g.world
  const wolno = (c: Cel): boolean => !!doswiadczony(g, czyje(g, c)) && !wSpokoju(g, c.x, c.y)
  const pasujeBudynek = BUDYNKI[co]
  if (pasujeBudynek)
    for (const id of w.buildingGrid.near(x, y, r + 4)) {
      const b = w.buildings.get(id)!
      const c = {co: 'budynek' as const, id, ...srodek(b), at: 0}
      if (b.szkoda || b.budowa || distance(c.x, c.y, x, y) > r || !pasujeBudynek(g, b, buildingType(b.type)) || !wolno(c)) continue
      yield c
    }
  if (co === 'grad' || co === 'tornado')
    for (const id of w.autoGrid.near(x, y, r)) {
      const a = w.autos.get(id)!
      const c = {co: 'auto' as const, id, x: a.x, y: a.y, at: 0}
      if (!a.owner || a.szkoda || a.plonie || a.driver || a.prom || a.stolen || distance(a.x, a.y, x, y) > r || !wolno(c)) continue
      yield c
    }
  if (co === 'tornado')
    for (const id of w.trainGrid.near(x, y, r)) {
      const t = w.trains.get(id)!
      const head = headTile(t.motion)
      const c = {co: 'pociag' as const, id, x: head.x + 0.5, y: head.y + 0.5, at: 0}
      if (distance(c.x, c.y, x, y) <= r && stoi(g, t) && wolno(c)) yield c
    }
  if (MA_POLA.has(co))
    for (const q of polaWokol(x, y, r)) {
      const rodzaj = rodzajPola(g, co, q.x, q.y)
      const c = rodzaj && {co: rodzaj, id: tileKey(q.x, q.y), x: q.x + 0.5, y: q.y + 0.5, at: 0}
      if (c && !stanOf(g).pola.some(p => p.id === c.id) && wolno(c)) yield c
    }
}

/** Pusty skład na szynach: kto ma w środku ludzi albo właśnie jedzie, tego tornado omija z grzeczności */
const stoi = (g: Game, t: Train): boolean =>
  t.motion.v === 0 && t.layer !== 'bus' && t.status !== 'wykolejony' && !t.groups.length && !g.hasRiders(t)

const semaforyNa = (g: Game, x: number, y: number): {owner: number}[] =>
  [...g.world.signalGrid.near(x, y, 0)].map(id => g.world.signals.get(id)!).filter(one => one.x === x && one.y === y && !one.strzalka)

/** Czyj jest cel w tej chwili: w bazie nie ma tu numeru gracza, więc przy łączeniu postaci nie trzeba niczego przepisywać */
function czyje(g: Game, c: {co: CiosW; id: number}): number | null {
  const w = g.world
  if (c.co === 'budynek') return w.buildings.get(c.id)?.owner ?? null
  if (c.co === 'auto') return w.autos.get(c.id)?.owner ?? null
  if (c.co === 'pociag') return w.trains.get(c.id)?.owner ?? null
  if (c.co === 'pole') return null
  const {x, y} = tileOf(c.id)
  return (c.co === 'semafor' ? semaforyNa(g, x, y)[0]?.owner : w.trackOwner(x, y)) || null
}

// --- Ochrona ---

function* ochronaWokol(g: Game, co: ZywiolId, x: number, y: number, dalej = 0): Generator<Oslona & {far: number}> {
  const w = g.world
  const reach = NAJDALEJ[co] + dalej
  for (const id of w.ozdobaGrid.near(x, y, reach)) {
    const o = w.ozdoby.get(id)!
    const ochrona = ochronaOd(o.type)
    if (ochrona?.przed === co && ochrona.co === 'ozdoba')
      yield {id, type: o.type, x: o.x, y: o.y, r: ochrona.r, far: distance(o.x, o.y, x, y)}
  }
  if (!Object.values(OCHRONA).some(o => o.przed === co && o.co === 'budynek')) return
  for (const id of w.buildingGrid.near(x, y, reach + 4)) {
    const b = w.buildings.get(id)!
    // Ochrona działa na pewno: bez patrzenia na załogę i na to, czy remizie też zerwało dach
    if (!gotowy(b)) continue
    const type = czynny(b)
    const ochrona = ochronaOd(type.id)
    if (ochrona?.przed === co && ochrona.co === 'budynek')
      yield {id, type: type.id, ...srodek(b), r: ochrona.r, far: farFrom(buildingType(b.type), b, x, y)}
  }
}

/** Najbliższa rzecz, która chroni to miejsce przed tym żywiołem */
export function oslona(g: Game, co: ZywiolId, x: number, y: number): Oslona | null {
  let best: (Oslona & {far: number}) | null = null
  for (const o of ochronaWokol(g, co, x, y)) if (o.far <= o.r && (!best || o.far < best.far)) best = o
  return best
}

/** Ochrona, która ma coś do powiedzenia w tym zjawisku; ekran pokazuje ją w pracy */
function oslonyPrzy(g: Game, z: ZywiolTeraz): Oslona[] {
  const r = z.co === 'tornado' ? DROGA_TORNADA : zywiolOf(z.co).r
  return [...ochronaWokol(g, z.co, z.x, z.y, r)]
    .filter(o => o.far <= o.r + r)
    .sort((a, b) => a.far - b.far)
    .slice(0, 24)
    .map(({id, type, x, y, r: zasieg}) => ({id, type, x, y, r: zasieg}))
}

// --- Zapowiedź ---

/** Najbliższa miejscowość: po niej każdy wie, gdzie patrzeć */
function miejsce(g: Game, x: number, y: number): string {
  const tu = g.world.townAt(Math.floor(x), Math.floor(y))
  if (tu) return tu.name
  let best = ''
  let near = Infinity
  for (const t of g.world.towns.values()) {
    const far = distance(t.x, t.y, x, y)
    if (far >= near) continue
    near = far
    best = t.name
  }
  return best
}

const zeStacjaMeteo = (g: Game, x: number, y: number): boolean => {
  for (const id of g.world.buildingGrid.near(x, y, STACJA_METEO.r + 1)) {
    const b = g.world.buildings.get(id)!
    if (b.type === STACJA_METEO.type && gotowy(b) && farFrom(buildingType(b.type), b, x, y) <= STACJA_METEO.r) return true
  }
  return false
}

/** Zapowiada zjawisko w tym miejscu. `za` podają tylko testy i studio, żeby nie czekać dwóch minut. */
function zapowiedz(g: Game, s: Stan, co: ZywiolId, x: number, y: number, za?: number): ZywiolTeraz {
  const ostrzezenie = za ?? (zeStacjaMeteo(g, x, y) ? OSTRZEZENIE_METEO_MS : OSTRZEZENIE_MS)
  const start = g.time + ostrzezenie
  const skala = co === 'lawina' ? skalaNad(g, Math.floor(x), Math.floor(y)) : null
  const z: ZywiolTeraz = {
    id: g.world.newId(),
    co,
    x,
    y,
    miejsce: miejsce(g, x, y),
    od: g.time,
    start,
    koniec: start + zywiolOf(co).ms,
    kat: skala ? Math.atan2(y - skala.y, x - skala.x) : g.random() * Math.PI * 2,
    ziarno: Math.floor(g.random() * 1000),
    oslony: []
  }
  z.oslony = oslonyPrzy(g, z)
  Object.assign(s, {teraz: z, zaczete: false, cele: [], rachunki: {}})
  s.widziane.clear()
  if (ostrzezenie > 0) g.out.all('megafon', msg(zywiolOf(co).zapowiedz, {miejsce: z.miejsce, czas: howLong(ostrzezenie)}))
  oglos(g, s)
  return z
}

/**
 * Wywołuje zjawisko od ręki. Tylko dla testów i studia: żadna czynność z sieci tu nie prowadzi, więc nikt nie przyśle
 * tornada sąsiadowi.
 */
export const wywolaj = (g: Game, co: ZywiolId, x: number, y: number, za = 0): ZywiolTeraz => zapowiedz(g, stanOf(g), co, x, y, za)

const losuj = <T>(g: Game, list: readonly T[]): T | undefined => list[Math.floor(g.random() * list.length)]

/** Kolejność losowa, ale cięższe trafiają się wcześniej */
const przemieszaj = (g: Game, lista: readonly ZywiolId[]): ZywiolId[] =>
  lista
    .map(co => ({co, los: g.random() ** (1 / zywiolOf(co).waga)}))
    .sort((a, b) => b.los - a.los)
    .map(one => one.co)

/** Szuka kogoś, kto gra, czegoś, co ma, i żywiołu, który pasuje do tamtejszej pogody */
export function wybierz(g: Game): {co: ZywiolId; x: number; y: number} | null {
  const gracze = [...g.sessions.values()].map(one => one.player).filter(p => p.level >= OD_POZIOMU)
  const w = g.world
  for (let i = 0; i < 3 && gracze.length; i++) {
    const [p] = gracze.splice(Math.floor(g.random() * gracze.length), 1) as [Player]
    const miejsca: Point[] = [
      ...[...(w.estates.get(p.id) ?? [])].map(id => srodek(w.buildings.get(id)!)),
      ...[...(w.stops.get(p.id) ?? [])].map(id => w.stations.get(id)!),
      ...(fleetOf(g).owned.get(p.id) ?? [])
    ]
    for (let k = 0; k < PROBY; k++) {
      const tu = losuj(g, miejsca)
      if (!tu) break
      const [x, y] = [Math.floor(tu.x), Math.floor(tu.y)]
      const start = g.time + (zeStacjaMeteo(g, x, y) ? OSTRZEZENIE_METEO_MS : OSTRZEZENIE_MS)
      const land = w.biome(x, y)
      for (const co of przemieszaj(
        g,
        // Pogoda wynika z zegara, więc z góry wiadomo, jaka będzie, gdy przyjdzie pora
        ZYWIOL_IDS.filter(one => pasuje(one, auraAt(land, start + zywiolOf(one).ms / 3)))
      )) {
        const cel = losuj(
          g,
          [...wZasiegu(g, co, x, y, Math.min(zywiolOf(co).r, 14))].filter(c => czyje(g, c) === p.id)
        )
        if (cel) return {co, x: cel.x, y: cel.y}
      }
    }
  }
  return null
}

// --- Przebieg ---

/** Kiedy uderza który z kolei cel, w milisekundach od początku */
function chwila(g: Game, co: ZywiolId, i: number, ile: number): number {
  const {ms} = zywiolOf(co)
  switch (co) {
    case 'pozar':
      return 2000
    case 'meteoryt':
      return METEORYT_MS.dach
    case 'lawina':
      return 9000 + i * 900
    case 'powodz':
      return ms * (0.3 + (0.25 * i) / ile)
    default:
      return ms * (0.15 + (0.65 * (i + g.random())) / ile)
  }
}

/** Puste pole na krater: niczyje, a gdy wszystko wokół ma właściciela, to chociaż nic na nim nie stoi */
function poleNaKrater(g: Game, x: number, y: number): Point | null {
  const w = g.world
  const puste = (q: Point): boolean => w.vacant(q.x, q.y)
  const wolne = (q: Point): boolean =>
    g.canStand(q.x + 0.5, q.y + 0.5) && !w.blocked(q.x, q.y) && !w.rail(q.x, q.y) && !w.tram(q.x, q.y) && !w.road(q.x, q.y)
  const pola = [...polaWokol(x, y, 14)].sort((a, b) => distance(a.x, a.y, x, y) - distance(b.x, b.y, x, y))
  return pola.find(puste) ?? pola.find(wolne) ?? null
}

function zacznij(g: Game, s: Stan, z: ZywiolTeraz): void {
  s.zaczete = true
  g.out.all('megafon', msg(zywiolOf(z.co).start, {miejsce: z.miejsce}))
  z.oslony = oslonyPrzy(g, z)
  if (z.co !== 'tornado') {
    const {r, ciosow} = zywiolOf(z.co)
    const cele = [...wZasiegu(g, z.co, z.x, z.y, r)].sort((a, b) => distance(a.x, a.y, z.x, z.y) - distance(b.x, b.y, z.x, z.y))
    s.cele = cele.slice(0, ciosow).map((c, i, all) => ({...c, at: z.start + chwila(g, z.co, i, all.length)}))
  }
  if (z.co === 'meteoryt') {
    const q = poleNaKrater(g, z.x, z.y)
    if (q) {
      z.pole = {x: q.x + 0.5, y: q.y + 0.5}
      s.cele.push({co: 'pole', id: 0, ...z.pole, at: z.start + METEORYT_MS.krater})
    }
  }
  oglos(g, s)
}

function przebieg(g: Game, s: Stan, z: ZywiolTeraz): void {
  if (g.time < z.start) {
    // Kto zdąży postawić ochronę, widzi na ekranie, że już się liczy
    if (Math.floor(g.time / 1000) % 3 === 0) odswiezOslony(g, s, z)
    return
  }
  if (!s.zaczete) zacznij(g, s, z)
  if (g.time >= z.koniec) return skoncz(g, s, z)
  if (Math.floor(g.time / 1000) % 3 === 0) odswiezOslony(g, s, z)
  if (z.co === 'tornado') {
    const tu = gdzieTornado(z, g.time)
    for (const c of wZasiegu(g, 'tornado', tu.x, tu.y, LEJ)) {
      const klucz = `${c.co} ${c.id}`
      if (s.widziane.has(klucz) || s.widziane.size >= zywiolOf('tornado').ciosow * 2) continue
      s.widziane.add(klucz)
      uderz(g, s, z, c)
    }
    return
  }
  const teraz = s.cele.filter(c => c.at <= g.time)
  if (!teraz.length) return
  s.cele = s.cele.filter(c => c.at > g.time)
  for (const c of teraz) uderz(g, s, z, c)
  zapisz(g, s)
}

function odswiezOslony(g: Game, s: Stan, z: ZywiolTeraz): void {
  const teraz = oslonyPrzy(g, z)
  if (teraz.map(o => o.id).join() === z.oslony.map(o => o.id).join()) return
  z.oslony = teraz
  oglos(g, s)
}

function skoncz(g: Game, s: Stan, z: ZywiolTeraz): void {
  // Po długim postoju serwera nikt nie musi słuchać wieści z wczoraj
  if (g.time < z.koniec + 60_000) g.out.all('megafon', msg(zywiolOf(z.co).koniec, {miejsce: z.miejsce}))
  Object.assign(s, {teraz: null, zaczete: false, cele: [], rachunki: {}, nastepny: g.time + losowaPrzerwa(g)})
  oglos(g, s)
}

/** Jedno uderzenie: albo przejmuje je ochrona, albo coś się psuje */
function uderz(g: Game, s: Stan, z: ZywiolTeraz, c: Cel): void {
  const auto = c.co === 'auto' ? g.world.autos.get(c.id) : undefined
  const {x, y} = auto ?? c
  const tarcza = oslona(g, z.co, x, y)
  g.out.chunk(chunkAt(x, y), 'efekt', {
    t: 'cios',
    co: z.co,
    w: c.co,
    id: c.id,
    x,
    y,
    ...(tarcza && {tarcza: {type: tarcza.type, x: tarcza.x, y: tarcza.y}})
  })
  if (c.co === 'pole') {
    s.kratery.push({id: g.world.newId(), x, y, do: g.time + KRATER_MS, kamien: true})
    oglos(g, s)
    return
  }
  const p = doswiadczony(g, czyje(g, c))
  if (!p) return
  if (!tarcza) return zepsuj(g, s, z, c, p)
  if (g.ready(p, `tarcza ${z.id}`, 10 * 60_000))
    g.toast(p, msg('{co} działa: {rzecz} bez szwanku.', {co: msg(nazwaOchrony(tarcza.type)), rzecz: nazwaCelu(g, c)}), 'dobrze')
}

const NAZWY_POL: Record<SzkodaPola['co'] | 'pociag' | 'pole', string> = {
  tor: 'Tor',
  siec: 'Sieć nad torem',
  semafor: 'Semafor',
  pociag: 'Pociąg',
  pole: 'Pole'
}
function nazwaCelu(g: Game, c: {co: CiosW; id: number}): Msg {
  if (c.co === 'budynek') return msg(buildingType(g.world.buildings.get(c.id)!.type).name)
  if (c.co === 'auto') return msg(autoType(g.world.autos.get(c.id)!.type).name)
  return msg(NAZWY_POL[c.co])
}

function zepsuj(g: Game, s: Stan, z: ZywiolTeraz, c: Cel, p: Player): void {
  const rachunek = (s.rachunki[p.id] ??= {n: 0, zl: 0})
  const zostalo = najwyzejZl(p.level) - rachunek.zl
  if (rachunek.n >= NAJWYZEJ_RZECZY || zostalo <= 0) return
  const nazwa = nazwaCelu(g, c)
  let koszt = 0
  if (c.co === 'budynek') {
    const b = g.world.buildings.get(c.id)!
    if (b.szkoda) return
    koszt = Math.min(zostalo, naprawaBudynku(buildingType(b.type), z.co))
    b.szkoda = {przez: z.co, at: g.time, do: g.time + SAMO_MS.budynek, koszt}
    s.budynki.add(b.id)
    pokazBudynek(g, b)
  } else if (c.co === 'auto') {
    const a = g.world.autos.get(c.id)!
    if (a.szkoda || a.plonie || a.driver) return
    koszt = Math.min(zostalo, naprawaAuta(a.type, z.co))
    a.szkoda = {przez: z.co, at: g.time, do: g.time + SAMO_MS.auto, koszt}
    s.auta.add(a.id)
    pokazAuto(g, a)
  } else if (c.co === 'pociag') {
    const t = g.world.trains.get(c.id)
    if (!t || !stoi(g, t)) return
    przewroc(g, t, LEZY_MS)
    rachunek.n++
    g.toast(p, msg('Tornado kładzie na bok {pociag}. Dźwig już jedzie i za nic nie płacisz.', {pociag: t.name}), 'zle')
    return
  } else if (c.co !== 'pole') {
    if (s.pola.some(one => one.id === c.id)) return
    koszt = naprawaPola(c.co)
    const {x, y} = tileOf(c.id)
    s.pola.push({id: c.id, x, y, co: c.co, przez: z.co, do: g.time + SAMO_MS[c.co]})
    g.world.uszkodzTor(x, y, true)
    oglos(g, s)
  }
  rachunek.n++
  rachunek.zl += koszt
  rozeslij(g, s)
  const co = {zjawisko: msg(zywiolOf(z.co).nazwa), rzecz: nazwa, koszt}
  // Ta sama rada cztery razy z rzędu to już nie rada, tylko wyrzut
  const pierwsza = rachunek.n === 1
  g.out.player(p.id, 'dymek', {
    text: pierwsza
      ? msg('{zjawisko}: {rzecz} do naprawy za {koszt:zl}. {rada}', {...co, rada: msg(zywiolOf(z.co).rada)})
      : msg('{zjawisko}: {rzecz} do naprawy za {koszt:zl}.', co),
    tone: 'zle',
    szkody: true
  })
}

const pokazBudynek = (g: Game, b: Building): void => {
  g.world.touch('budynek', b)
  g.out.chunk(chunkAt(b.x, b.y), 'budynek', g.buildingInfo(b))
}
export const pokazAuto = (g: Game, a: Auto): void => {
  g.world.touch('auto', a)
  showAuto(g, a)
}

// --- Naprawa ---

/** Wszystko, co ten gracz ma do naprawy */
export function mojeSzkody(g: Game, id: number): MojaSzkoda[] {
  const s = stanOf(g)
  const w = g.world
  const out: MojaSzkoda[] = []
  for (const n of s.budynki) {
    const b = w.buildings.get(n)
    if (b?.owner !== id || !b.szkoda) continue
    out.push({co: 'budynek', id: n, ...srodek(b), type: b.type, przez: b.szkoda.przez, do: b.szkoda.do, koszt: b.szkoda.koszt})
  }
  for (const n of s.auta) {
    const a = w.autos.get(n)
    if (a?.owner !== id || !a.szkoda) continue
    out.push({co: 'auto', id: n, x: a.x, y: a.y, type: a.type, przez: a.szkoda.przez, do: a.szkoda.do, koszt: a.szkoda.koszt})
  }
  for (const p of s.pola)
    if (czyje(g, p) === id) out.push({co: p.co, id: p.id, x: p.x + 0.5, y: p.y + 0.5, przez: p.przez, do: p.do, koszt: naprawaPola(p.co)})
  return out.sort((a, b) => a.do - b.do || a.id - b.id)
}

/** Każdy, komu coś się zepsuło albo naprawiło, dostaje nową listę; reszta nie dostaje nic */
export function rozeslij(g: Game, s: Stan): void {
  const komu = new Set(s.wyslane.keys())
  for (const n of s.budynki) komu.add(g.world.buildings.get(n)?.owner ?? 0)
  for (const n of s.auta) komu.add(g.world.autos.get(n)?.owner ?? 0)
  for (const p of s.pola) komu.add(czyje(g, p) ?? 0)
  for (const id of komu) {
    const p = g.sessions.get(id)?.player
    if (!p) {
      s.wyslane.delete(id)
      continue
    }
    const szkody = mojeSzkody(g, id)
    const klucz = szkody.map(one => `${one.co} ${one.id}`).join()
    if (klucz === (s.wyslane.get(id) ?? '')) continue
    if (klucz) s.wyslane.set(id, klucz)
    else s.wyslane.delete(id)
    g.tell(p, {szkody})
  }
}

/** Usuwa jedną szkodę; oddaje false, gdy już jej nie ma */
export function usun(g: Game, s: Stan, {co, id}: {co: MojaSzkoda['co']; id: number}): boolean {
  const w = g.world
  let gdzie: Point | null = null
  if (co === 'budynek') {
    const b = w.buildings.get(id)
    s.budynki.delete(id)
    if (!b?.szkoda) return false
    delete b.szkoda
    pokazBudynek(g, b)
    gdzie = srodek(b)
  } else if (co === 'auto') {
    const a = w.autos.get(id)
    if (!a?.plonie) s.auta.delete(id)
    if (!a?.szkoda) return false
    delete a.szkoda
    pokazAuto(g, a)
    gdzie = a
  } else {
    const at = s.pola.findIndex(p => p.id === id)
    if (at < 0) return false
    const [p] = s.pola.splice(at, 1) as [SzkodaPola]
    w.uszkodzTor(p.x, p.y, false)
    oglos(g, s)
    gdzie = {x: p.x + 0.5, y: p.y + 0.5}
  }
  g.out.chunk(chunkAt(gdzie.x, gdzie.y), 'efekt', {t: 'naprawione', x: gdzie.x, y: gdzie.y})
  return true
}

/** To, na co nikt nie miał czasu, naprawia się samo: ekipa z gminy też musi mieć coś do roboty */
function samonaprawa(g: Game, s: Stan): void {
  const w = g.world
  for (const id of s.budynki) {
    const b = w.buildings.get(id)
    if (!b?.szkoda || b.szkoda.do <= g.time) usun(g, s, {co: 'budynek', id})
  }
  for (const id of s.auta) {
    const a = w.autos.get(id)
    if (!a || (!a.szkoda && !a.plonie) || (a.szkoda && a.szkoda.do <= g.time)) usun(g, s, {co: 'auto', id})
  }
  // Rozebrany tor nie ma już czego naprawiać
  for (const p of s.pola.filter(one => one.do <= g.time || !(w.rail(one.x, one.y) || w.tram(one.x, one.y)))) usun(g, s, p)
  const kratery = s.kratery.filter(k => k.do > g.time)
  if (kratery.length !== s.kratery.length) {
    s.kratery = kratery
    oglos(g, s)
  }
  rozeslij(g, s)
}

/** Kto wraca do gry, słyszy, co się stało, i ma przycisk do naprawy */
export function przypomnijSzkody(g: Game, p: Player): void {
  const szkody = mojeSzkody(g, p.id)
  if (!szkody.length) return
  const s = stanOf(g)
  s.wyslane.set(p.id, szkody.map(one => `${one.co} ${one.id}`).join())
  g.out.player(p.id, 'dymek', {
    text: msg('Po groźnej pogodzie czeka {n} {n|rzecz|rzeczy|rzeczy} do naprawy, razem za {koszt:zl}.', {
      n: szkody.length,
      koszt: szkody.reduce((sum, one) => sum + one.koszt, 0)
    }),
    tone: 'zle',
    szkody: true
  })
}

/** Raz na sekundę */
export function stepZywioly(g: Game): void {
  const s = stanOf(g)
  stepPlonace(g, s)
  if (Math.floor(g.time / 1000) % 5 === 0) samonaprawa(g, s)
  if (s.teraz) return przebieg(g, s, s.teraz)
  if (g.time < s.nastepny) return
  const cel = wybierz(g)
  if (cel) zapowiedz(g, s, cel.co, cel.x, cel.y)
  else s.nastepny = g.time + PONOW_MS
}

/** Pole przy torze, na które wypadnie auto: z boku, a dopiero potem gdziekolwiek obok */
export function pobocze(g: Game, x: number, y: number): Point {
  for (const r of [1, 2])
    for (const d of SIDES) {
      const [tx, ty] = [x + DX[d] * r, y + DY[d] * r]
      const w = g.world
      if (g.canStand(tx + 0.5, ty + 0.5) && !w.blocked(tx, ty) && !w.rail(tx, ty) && !w.tram(tx, ty) && !w.road(tx, ty))
        return {x: tx + 0.5, y: ty + 0.5}
    }
  return {x: x + 0.5, y: y + 0.5}
}
