import {buildingType} from '../../shared/catalog/buildings.ts'
import {stopTypeOf} from '../../shared/catalog/przystanki.ts'
import type {Goods} from '../../shared/catalog/types.ts'
import {vehicle} from '../../shared/catalog/vehicles.ts'
import {tileKey} from '../../shared/geo.ts'
import {bierzeTowar, type Rampa, rampaOf, ZASIEG_WEZLA} from '../../shared/surowce.ts'
import {obokSiebie, odPrzystanku, poSasiedzku} from '../../shared/wezel.ts'
import type {Game} from '../game.ts'
import type {Building, Station, Train} from '../types.ts'

/**
 * Mapa dróg towaru. Węzeł to przystanek z rampą i wszystko, co stoi do `ZASIEG_WEZLA` pól od niego, a sieć to węzły jednego
 * gracza połączone kursami jego pojazdów. Tu są tylko miejsca i odległości; kto czego chce, mówi `odbiorcy.ts`.
 */

export interface Wezel {
  s: Station
  rampa: Rampa
  zaklady: Building[]
  sklady: Building[]
  /** Przystanki innych linii, na które towar przechodzi bez pojazdu */
  obok: Wezel[]
}

interface Okolica {
  wersja: number
  wezly: Map<number, Wezel>
  /** Budynek -> węzły w zasięgu, od najbliższego */
  przy: Map<number, Wezel[]>
  /** Zakład albo magazyn -> to, co stoi tak blisko, że nie potrzebuje rampy */
  sasiedzi: Map<number, {zaklady: Building[]; sklady: Building[]}>
}

const KUBEL = 16
/** Największy budynek i najdłuższy peron razem, żeby szukanie w siatce niczego nie minęło */
const ZAPAS = 12

const okolice = new WeakMap<Game, Okolica>()

/** Kto obok kogo stoi. Zmienia się tylko z zabudową, więc liczy się raz na każdą zmianę. */
export function okolicaOf(g: Game): Okolica {
  const {world: w} = g
  const known = okolice.get(g)
  if (known?.wersja === w.wezlyVersion) return known
  const wezly = new Map<number, Wezel>()
  for (const s of w.stations.values()) {
    const rampa = rampaOf(stopTypeOf(s))
    if (rampa) wezly.set(s.id, {s, rampa, zaklady: [], sklady: [], obok: []})
  }
  for (const a of wezly.values())
    for (const id of w.stationGrid.near(a.s.x, a.s.y, ZASIEG_WEZLA + ZAPAS)) {
      const b = wezly.get(id)
      if (b && b !== a && obokSiebie(a.s, b.s)) a.obok.push(b)
    }

  const przy = new Map<number, Wezel[]>()
  const sasiedzi: Okolica['sasiedzi'] = new Map()
  const kubly = new Map<number, Building[]>()
  const wszystkie = [...new Set([...w.industry, ...w.sklady])].map(id => w.buildings.get(id)!)
  for (const b of wszystkie) {
    const type = buildingType(b.type)
    const blisko: {n: Wezel; far: number}[] = []
    for (const id of w.stationGrid.near(b.x + type.size / 2, b.y + type.size / 2, ZASIEG_WEZLA + ZAPAS)) {
      const n = wezly.get(id)
      const far = n ? odPrzystanku(b, n.s, type) : Infinity
      if (far > ZASIEG_WEZLA) continue
      blisko.push({n: n!, far})
      if (w.industry.has(b.id)) n!.zaklady.push(b)
      if (w.sklady.has(b.id)) n!.sklady.push(b)
    }
    przy.set(
      b.id,
      blisko.sort((a, c) => a.far - c.far || a.n.s.id - c.n.s.id).map(one => one.n)
    )
    const key = tileKey(Math.floor(b.x / KUBEL), Math.floor(b.y / KUBEL))
    const kubel = kubly.get(key)
    if (kubel) kubel.push(b)
    else kubly.set(key, [b])
  }
  for (const b of wszystkie) {
    const [kx, ky] = [Math.floor(b.x / KUBEL), Math.floor(b.y / KUBEL)]
    const obok: {zaklady: Building[]; sklady: Building[]} = {zaklady: [], sklady: []}
    for (let dx = -2; dx <= 2; dx++)
      for (let dy = -2; dy <= 2; dy++)
        for (const o of kubly.get(tileKey(kx + dx, ky + dy)) ?? []) {
          if (o === b || !poSasiedzku(b, o)) continue
          if (w.industry.has(o.id)) obok.zaklady.push(o)
          if (w.sklady.has(o.id)) obok.sklady.push(o)
        }
    sasiedzi.set(b.id, obok)
  }
  const nowa = {wersja: w.wezlyVersion, wezly, przy, sasiedzi}
  okolice.set(g, nowa)
  return nowa
}

export const wezelOf = (g: Game, s: Station): Wezel | undefined => okolicaOf(g).wezly.get(s.id)

// --- Sieć jednego gracza ---

/** Czy ten skład ma choć jeden wagon na towar */
export const towarowy = (t: Pick<Train, 'cars'>): boolean => t.cars.some(c => vehicle(c.type).cargo)

export const laduje = (t: Train, station: number, goods: Goods): boolean => t.postoje?.[station]?.laduj?.includes(goods) ?? true
/** Czy wolno tu zostawić ten towar: zgodzić się musi i kurs, i przystanek. Bez pojazdu to samo przejście z sąsiedniej rampy. */
export const wyladowuje = (t: Train | null, s: Station, goods: Goods): boolean =>
  !t?.postoje?.[s.id]?.nieWyladowuj && bierzeTowar(s, goods)

export interface Kurs {
  /** Null to samo przejście towaru na sąsiedni przystanek, bez pojazdu */
  t: Train | null
  /** Przystanki kursu jako numery w `Siec.wezly`, każdy raz */
  stops: readonly number[]
}

export interface Siec {
  owner: number
  znak: string
  wersja: number
  wezly: Wezel[]
  /** Przystanek -> numer w `wezly` */
  nr: Map<number, number>
  kursy: Kurs[]
  /** Numer węzła -> kursy, które tu stają */
  przy: number[][]
  /** Odległości między węzłami, osobno dla towarów, których nie wszędzie wolno ładować */
  rzedy: Map<Goods | '*', (Uint16Array | undefined)[]>
  /** Czy któryś kurs ma ustawienia przystanków */
  ustawione: boolean
  /** Towary, których nie przyjmuje choć jeden z tych przystanków: tylko one mają własne odległości */
  odmowy: ReadonlySet<Goods>
}

/** Przejazd jednym pojazdem i przejście na sąsiednią rampę: przesiadka jest tania, więc liczy się przede wszystkim liczba przejazdów */
const PRZEJAZD = 8
const PRZEJSCIE = 1
export const DALEKO = 0xffff

interface Sieci {
  at: number
  wersja: number
  wlasciciele: Map<number, Siec>
}
const sieci = new WeakMap<Game, Sieci>()
const SWIEZE_MS = 1000

/** Kursy albo ustawienia przystanków zmieniły się w tej chwili i nikt nie chce czekać sekundy, aż mapa sama to zauważy */
export const zapomnijSieci = (g: Game): void => void sieci.delete(g)

/** Sieci wszystkich, którzy mają pojazdy z maszynistą i wagonem na towar */
export function wszystkieSieci(g: Game): ReadonlyMap<number, Siec> {
  const old = sieci.get(g)
  const wersja = g.world.wezlyVersion
  if (old && old.wersja === wersja && g.time - old.at < SWIEZE_MS) return old.wlasciciele
  const {wezly} = okolicaOf(g)
  const flota = new Map<number, Train[]>()
  for (const t of g.world.pojazdy()) {
    if (t.driver?.kind !== 'maszynista' || t.stops.length < 2 || !towarowy(t)) continue
    const all = flota.get(t.owner)
    if (all) all.push(t)
    else flota.set(t.owner, [t])
  }
  const wlasciciele = new Map<number, Siec>()
  for (const [owner, trains] of flota) {
    const znak = trains.map(t => `${t.id}:${t.stops.join()}${t.postoje ? JSON.stringify(t.postoje) : ''}`).join(' ')
    const same = old?.wlasciciele.get(owner)
    wlasciciele.set(owner, same && same.wersja === wersja && same.znak === znak ? same : ulozSiec(owner, znak, wersja, trains, wezly))
  }
  sieci.set(g, {at: g.time, wersja, wlasciciele})
  return wlasciciele
}

export const siecOf = (g: Game, owner: number): Siec | undefined => wszystkieSieci(g).get(owner)

function ulozSiec(owner: number, znak: string, wersja: number, trains: readonly Train[], wezly: ReadonlyMap<number, Wezel>): Siec {
  const nr = new Map<number, number>()
  const lista: Wezel[] = []
  const numer = (w: Wezel): number => {
    let n = nr.get(w.s.id)
    if (n === undefined) {
      nr.set(w.s.id, (n = lista.length))
      lista.push(w)
    }
    return n
  }
  const kursy = trains.map((t): Kurs => ({
    t,
    stops: [...new Set(t.stops)].flatMap(id => {
      const w = wezly.get(id)
      return w ? [numer(w)] : []
    })
  }))
  // Po drugiej stronie przesiadki towar czeka na inny pojazd albo jest już u celu
  const zPojazdem = lista.length
  for (let i = 0; i < zPojazdem; i++) for (const o of lista[i]!.obok) numer(o)
  const przy: number[][] = lista.map(() => [])
  for (const [k, {stops}] of kursy.entries()) for (const i of stops) przy[i]!.push(k)
  const ustawione = trains.some(t => t.postoje !== undefined)
  const odmowy = new Set(lista.flatMap(w => w.s.nieBierze ?? []))
  return {owner, znak, wersja, wezly: lista, nr, kursy, przy, rzedy: new Map(), ustawione, odmowy}
}

/**
 * Ile dzieli węzeł `z` od każdego innego: przejazd liczy się raz, choćby po drodze było pięć przystanków. Przystanek, który tego
 * towaru nie przyjmuje, jest nieosiągalny, ale wyjechać z niego wolno: to, co już tam leży, ma dokąd jechać.
 */
export function rzad(S: Siec, goods: Goods, z: number): Uint16Array {
  const co = S.ustawione || S.odmowy.has(goods) ? goods : '*'
  let rzedy = S.rzedy.get(co)
  if (!rzedy) S.rzedy.set(co, (rzedy = Array.from({length: S.wezly.length})))
  const known = rzedy[z]
  if (known) return known
  const out = new Uint16Array(S.wezly.length).fill(DALEKO)
  out[z] = 0
  const jechal = new Set<number>()
  const kolejka: number[][] = [[z]]
  const dojdz = (i: number, d: number): void => {
    if (d >= out[i]!) return
    out[i] = d
    ;(kolejka[d] ??= []).push(i)
  }
  for (let d = 0; d < kolejka.length; d++) {
    for (const i of kolejka[d] ?? []) {
      if (out[i] !== d) continue
      const {s, obok} = S.wezly[i]!
      for (const o of obok) {
        const n = S.nr.get(o.s.id)
        if (n !== undefined && bierzeTowar(o.s, goods)) dojdz(n, d + PRZEJSCIE)
      }
      for (const k of S.przy[i]!) {
        const {t, stops} = S.kursy[k]!
        if (jechal.has(k) || (t && !laduje(t, s.id, goods))) continue
        jechal.add(k)
        for (const n of stops) if (wyladowuje(t, S.wezly[n]!.s, goods)) dojdz(n, d + PRZEJAZD)
      }
    }
  }
  return (rzedy[z] = out)
}

/** Najbliżej celu, na ile ten pojazd może towar podwieźć, licząc od któregokolwiek przystanku oprócz `bez` */
export function podwiezie(S: Siec, {t, stops}: Kurs, goods: Goods, cel: number, bez: number): number {
  let best = DALEKO
  for (const n of stops) if (n !== bez && wyladowuje(t, S.wezly[n]!.s, goods)) best = Math.min(best, rzad(S, goods, n)[cel]!)
  return best
}

/** Czy najkrótsza droga stąd do celu zaczyna się od przejścia na ten sąsiedni przystanek */
export const przejsciem = (S: Siec, goods: Goods, z: number, na: number, cel: number): boolean =>
  rzad(S, goods, z)[cel] === rzad(S, goods, na)[cel]! + PRZEJSCIE

/** Ta sama sieć bez jednego pojazdu: kurs automatyczny pyta, co zabiorą dalej inni, a nie on sam */
export function siecBez(g: Game, owner: number, bez: Train): Siec | undefined {
  const S = siecOf(g, owner)
  const reszta = S?.kursy.flatMap(({t}) => (t && t !== bez ? [t] : [])) ?? []
  return reszta.length ? ulozSiec(owner, '', S!.wersja, reszta, okolicaOf(g).wezly) : undefined
}
