import {czynny} from '../../shared/budowy.ts'
import {buildingType} from '../../shared/catalog/buildings.ts'
import {stopTypeOf} from '../../shared/catalog/przystanki.ts'
import type {Goods} from '../../shared/catalog/types.ts'
import {vehicle} from '../../shared/catalog/vehicles.ts'
import {DX, DY, hasDir, SIDES, tileKey} from '../../shared/geo.ts'
import {bierzeTowar, miejsceNa, type Rampa, rampaOf} from '../../shared/surowce.ts'
import {MAX_TASMY, odstep, polaBudynku, polaRampy, type Przeplyw, zasiegTragarzy} from '../../shared/transport.ts'
import {wozi, wziacWszystko} from '../../shared/wagony.ts'
import {moze} from '../../shared/ziemia.ts'
import type {Game} from '../game.ts'
import type {Building, Station, Tasma, Tragarze, Train} from '../types.ts'

/**
 * Mapa dróg towaru. Połączenie to trasa tragarzy albo taśma od bramki do bramki, węzeł to przystanek z rampą i wszystko, co
 * jest z nim połączone, a sieć to węzły jednego gracza połączone kursami jego pojazdów. Tu jest tylko to, co z czym się łączy;
 * kto czego chce, mówi `odbiorcy.ts`, a kto i kiedy rusza, `transport.ts`.
 */

/** Koniec połączenia: budynek albo przystanek z rampą */
export type Koniec = {b: Building; w?: undefined} | {w: Wezel; b?: undefined}

export interface Polaczenie {
  /** Numer trasy tragarzy, a dla taśmy liczba ujemna */
  id: number
  owner: number
  z: number
  do: number
  zrodlo: Koniec
  cel: Koniec
  /** Filtr na wyjściu i na wejściu; brak = gra sama wie */
  wy: Przeplyw
  we?: readonly Goods[]
  /** Od ściany do ściany, a na taśmie tyle pól, ile ma droga */
  pol: number
  /** Dokładnie jedno z dwóch: tragarze albo taśma z gotową drogą i kluczami bramek */
  trasa?: Tragarze
  tasma?: {droga: number[]; wy: number; we: number}
}

export interface Wezel {
  s: Station
  rampa: Rampa
  /** Zakłady i magazyny, do których ktoś stąd nosi, obojętnie co */
  zaklady: Building[]
  sklady: Building[]
  /** Przystanki innych linii, na które towar przechodzi bez pojazdu */
  obok: Wezel[]
  /** Co stąd wychodzi i co tu wchodzi */
  stad: Polaczenie[]
  tu: Polaczenie[]
  /** To samo dla jednego towaru, po filtrach; liczy się przy pierwszym pytaniu */
  dla: Map<Goods, DlaTowaru>
}

export interface DlaTowaru {
  /** Zakłady, które ten towar przerabiają */
  zaklady: Building[]
  /** Magazyny, które mają na niego miejsce */
  sklady: Building[]
  obok: Wezel[]
  /** Zakłady i magazyny, z których ten towar trafia na rampę */
  znosza: Building[]
}

interface Okolica {
  wersja: number
  wezly: Map<number, Wezel>
  polaczenia: Polaczenie[]
  /** Budynek albo przystanek -> połączenia, które stąd wychodzą i które tu dochodzą */
  stad: Map<number, Polaczenie[]>
  tu: Map<number, Polaczenie[]>
  /** Odpowiedzi `rampyZ` i `rampyDo`: pyta o nie każdy układany kurs */
  rampy: Map<string, Wezel[]>
}

const okolice = new WeakMap<Game, Okolica>()
/** Taśma od bramki do bramki zachowuje numer, dopóki stoi serwer: klient poznaje po nim jadące pojemniki */
const numery = new WeakMap<Game, Map<string, number>>()

const dopisz = <T>(map: Map<number, T[]>, key: number, one: T): void => {
  const list = map.get(key)
  if (list) list.push(one)
  else map.set(key, [one])
}

/** Ściana pola, w której siedzi bramka */
export const kluczBramki = (t: {x: number; y: number}, dir: number): number => tileKey(t.x, t.y) * 8 + dir

/** Co stoi na tym końcu, o ile działa: zakład, magazyn albo przystanek z rampą. Plac budowy jeszcze niczego nie przyjmuje. */
export function koniecOf(g: Game, wezly: ReadonlyMap<number, Wezel>, id: number): Koniec | null {
  const w = wezly.get(id)
  if (w) return {w}
  return g.world.industry.has(id) || g.world.sklady.has(id) ? {b: g.world.buildings.get(id)!} : null
}

export const polaKonca = (k: Koniec): {x: number; y: number}[] => (k.b ? polaBudynku(k.b) : polaRampy(k.w.s))
const naPalach = (k: Koniec): boolean => !!(k.b ? buildingType(k.b.type).naMorzu : stopTypeOf(k.w.s).morski)
/** Jak daleko tragarze chodzą między tymi miejscami: po wodzie nie chodzą wcale */
export const zasiegMiedzy = (z: Koniec, cel: Koniec): number => zasiegTragarzy(naPalach(z), naPalach(cel))
export const czyjKoniec = (k: Koniec): number | null => (k.b ? k.b.owner : k.w.s.owner)

/**
 * Czy ta osoba może stąd zabierać i tam zanosić. Swoje i za zgodą zawsze, z gminnego targu też. Na cudzą rampę wolno wystawiać
 * towar, a cudzy zakład karmić, tak jak pociągiem. Z cudzej rampy bierze tylko zakład, bo po to tam leży.
 */
export function wolnoNosic(g: Game, kto: number, z: Koniec, cel: Koniec): boolean {
  const karmi = cel.b !== undefined && g.world.industry.has(cel.b.id)
  const brac = z.b ? z.b.owner === null || moze(g.world, kto, z.b.owner) : karmi || moze(g.world, kto, z.w.s.owner)
  return brac && (cel.w !== undefined || karmi || moze(g.world, kto, cel.b.owner))
}

/** Taśmy, które wychodzą z tej bramki, z drogą do każdej bramki, która coś przyjmuje */
function tasmyZ(g: Game, wezly: ReadonlyMap<number, Wezel>, t: Tasma, dir: number, wy: Przeplyw): Polaczenie[] {
  const w = g.world
  const z = w.koniecNa(t.x + DX[dir]!, t.y + DY[dir]!)
  const zrodlo = z === null ? null : koniecOf(g, wezly, z)
  if (!zrodlo) return []
  let znane = numery.get(g)
  if (!znane) numery.set(g, (znane = new Map()))
  const out: Polaczenie[] = []
  const skad = new Map<number, Tasma | null>([[t.id, null]])
  let fala: Tasma[] = [t]
  for (let n = 1; fala.length && n <= MAX_TASMY; n++) {
    const dalej: Tasma[] = []
    for (const at of fala) {
      for (const b of at.bramki ?? []) {
        if (!b.we || (at === t && b.dir === dir)) continue
        const id = w.koniecNa(at.x + DX[b.dir], at.y + DY[b.dir])
        const cel = id === null || id === z ? null : koniecOf(g, wezly, id)
        if (!cel || !wolnoNosic(g, t.owner, zrodlo, cel)) continue
        const droga = [at.x + DX[b.dir], at.y + DY[b.dir]]
        for (let q: Tasma | null = at; q; q = skad.get(q.id) ?? null) droga.unshift(q.x, q.y)
        droga.unshift(t.x + DX[dir]!, t.y + DY[dir]!)
        const [a, c] = [kluczBramki(t, dir), kluczBramki(at, b.dir)]
        const key = `${a} ${c}`
        let numer = znane.get(key)
        if (numer === undefined) znane.set(key, (numer = -1 - znane.size))
        out.push({
          id: numer,
          owner: t.owner,
          z: z!,
          do: id!,
          zrodlo,
          cel,
          wy,
          ...(b.we.towary && {we: b.we.towary}),
          pol: n,
          tasma: {droga, wy: a, we: c}
        })
      }
      for (const d of SIDES) {
        const next = hasDir(at.m, d) ? w.tasma(at.x + DX[d], at.y + DY[d]) : undefined
        if (!next || skad.has(next.id)) continue
        skad.set(next.id, at)
        dalej.push(next)
      }
    }
    fala = dalej
  }
  return out
}

/** Co jest z czym połączone. Zmienia się tylko z zabudową, trasami i taśmami, więc liczy się raz na każdą zmianę. */
export function okolicaOf(g: Game): Okolica {
  const {world: w} = g
  const known = okolice.get(g)
  if (known?.wersja === w.wezlyVersion) return known
  const wezly = new Map<number, Wezel>()
  for (const s of w.stations.values()) {
    const rampa = rampaOf(stopTypeOf(s))
    if (rampa) wezly.set(s.id, {s, rampa, zaklady: [], sklady: [], obok: [], stad: [], tu: [], dla: new Map()})
  }
  const polaczenia: Polaczenie[] = []
  for (const t of w.tragarze.values()) {
    const [zrodlo, cel] = [koniecOf(g, wezly, t.z), koniecOf(g, wezly, t.do)]
    if (!zrodlo || !cel || !wolnoNosic(g, t.owner, zrodlo, cel)) continue
    const pol = Math.round(odstep(polaKonca(zrodlo), polaKonca(cel)) * 10) / 10
    polaczenia.push({id: t.id, owner: t.owner, z: t.z, do: t.do, zrodlo, cel, wy: t, pol, trasa: t})
  }
  for (const t of w.tasmy.values()) for (const b of t.bramki ?? []) if (b.wy) polaczenia.push(...tasmyZ(g, wezly, t, b.dir, b.wy))

  const stad = new Map<number, Polaczenie[]>()
  const tu = new Map<number, Polaczenie[]>()
  for (const p of polaczenia) {
    dopisz(stad, p.z, p)
    dopisz(tu, p.do, p)
  }
  for (const [id, n] of wezly) {
    n.stad = stad.get(id) ?? []
    n.tu = tu.get(id) ?? []
    const domy = new Set(n.stad.flatMap(p => p.cel.b ?? []))
    n.zaklady = [...domy].filter(b => w.industry.has(b.id))
    n.sklady = [...domy].filter(b => w.sklady.has(b.id))
    n.obok = [...new Set(n.stad.flatMap(p => p.cel.w ?? []))]
  }
  const nowa = {wersja: w.wezlyVersion, wezly, polaczenia, stad, tu, rampy: new Map<string, Wezel[]>()}
  okolice.set(g, nowa)
  return nowa
}

export const wezelOf = (g: Game, s: Station): Wezel | undefined => okolicaOf(g).wezly.get(s.id)

/** Czy filtry po obu stronach puszczają ten towar */
export const przepuszcza = ({wy, we}: Polaczenie, goods: Goods): boolean =>
  (!wy.towary || wy.towary.includes(goods)) && (!we || we.includes(goods))

/** Czy ktoś wskazał ten towar palcem, a nie zostawił wyboru grze */
export const wskazany = (p: Polaczenie, goods: Goods): boolean => (p.wy.towary !== undefined || p.we !== undefined) && przepuszcza(p, goods)

/** Kto przy tej rampie bierze i daje ten towar */
export function dlaTowaru(w: Wezel, goods: Goods): DlaTowaru {
  let out = w.dla.get(goods)
  if (out) return out
  const cele = new Set<Building>()
  const obok = new Set<Wezel>()
  for (const p of w.stad) {
    if (!przepuszcza(p, goods)) continue
    if (p.cel.b) cele.add(p.cel.b)
    else obok.add(p.cel.w)
  }
  out = {
    zaklady: [...cele].filter(b => czynny(b).needs?.includes(goods)),
    sklady: [...cele].filter(b => miejsceNa(czynny(b), goods) > 0),
    obok: [...obok],
    znosza: [...new Set(w.tu.flatMap(p => (p.zrodlo.b && przepuszcza(p, goods) ? [p.zrodlo.b] : [])))]
  }
  w.dla.set(goods, out)
  return out
}

/** Rampy po jednej stronie budynku, od najbliższej: podłączone wprost albo przez magazyn */
function rampyPrzy(g: Game, b: Building, strona: 'stad' | 'tu', goods: Goods | undefined): Wezel[] {
  const o = okolicaOf(g)
  const key = `${b.id} ${strona} ${goods}`
  const known = o.rampy.get(key)
  if (known) return known
  const out = new Set<Wezel>()
  const wolno = (p: Polaczenie): boolean => goods === undefined || przepuszcza(p, goods)
  const drugi = (p: Polaczenie): Koniec => (strona === 'stad' ? p.cel : p.zrodlo)
  for (const p of o[strona].get(b.id) ?? []) {
    if (!wolno(p)) continue
    const {b: dom, w} = drugi(p)
    if (w) out.add(w)
    else if (g.world.sklady.has(dom.id) && (goods === undefined || miejsceNa(czynny(dom), goods)))
      for (const q of o[strona].get(dom.id) ?? []) {
        const dalej = drugi(q).w
        if (dalej && wolno(q)) out.add(dalej)
      }
  }
  const sciany = polaBudynku(b)
  const lista = [...out]
    .map(w => ({w, pol: odstep(sciany, polaRampy(w.s))}))
    .sort((x, y) => x.pol - y.pol || x.w.s.id - y.w.s.id)
    .map(one => one.w)
  o.rampy.set(key, lista)
  return lista
}
/** Rampy, na które ten budynek wystawia towar, i te, z których go dostaje */
export const rampyZ = (g: Game, b: Building, goods?: Goods): Wezel[] => rampyPrzy(g, b, 'stad', goods)
export const rampyDo = (g: Game, b: Building, goods?: Goods): Wezel[] => rampyPrzy(g, b, 'tu', goods)

// --- Sieć jednego gracza ---

/** Czy ten skład ma choć jeden wagon na towar */
export const towarowy = (t: Pick<Train, 'cars'>): boolean => t.cars.some(c => vehicle(c.type).cargo)

/** Czy ten skład zabierze stąd taki towar: pozwala na to kurs i jest wagon, do którego on wejdzie */
export const laduje = (t: Train, station: number, goods: Goods): boolean =>
  (t.postoje?.[station]?.laduj?.includes(goods) ?? true) && wozi(t.cars, goods)
/** Czy wolno tu zostawić ten towar: zgodzić się musi i kurs, i przystanek */
export const wyladowuje = (t: Train | null, s: Station, goods: Goods): boolean => !t?.postoje?.[s.id]?.nieWyladowuj && bierzeTowar(s, goods)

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
  /** Czy któryś kurs ma ustawienia przystanków albo któraś przesiadka filtr */
  ustawione: boolean
  /** Towary, których nie przyjmuje choć jeden z tych przystanków: tylko one mają własne odległości */
  odmowy: ReadonlySet<Goods>
  /** Towary, które mają tu wagony tylko dla siebie: pociąg bez mieszanych nie jest drogą dla reszty, więc te też liczą się osobno */
  swoje: ReadonlySet<Goods>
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
    const znak = trains
      .map(
        t =>
          `${t.id}:${t.stops.join()}${t.postoje ? JSON.stringify(t.postoje) : ''}${wziacWszystko(t.cars) ? '' : `!${swojeTowary(t).join()}`}`
      )
      .join(' ')
    const same = old?.wlasciciele.get(owner)
    wlasciciele.set(owner, same && same.wersja === wersja && same.znak === znak ? same : ulozSiec(owner, znak, wersja, trains, wezly))
  }
  sieci.set(g, {at: g.time, wersja, wlasciciele})
  return wlasciciele
}

export const siecOf = (g: Game, owner: number): Siec | undefined => wszystkieSieci(g).get(owner)

/** Towary, pod które są wagony w tym składzie */
const swojeTowary = (t: Train): Goods[] => [...new Set(t.cars.flatMap(c => vehicle(c.type).wozi ?? []))]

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
  // Filtr przy przesiadce między rampami też sprawia, że każdy towar ma własne odległości
  const ustawione = trains.some(t => t.postoje !== undefined) || lista.some(w => w.stad.some(p => p.cel.w && (p.wy.towary || p.we)))
  const odmowy = new Set(lista.flatMap(w => w.s.nieBierze ?? []))
  const swoje = new Set(trains.flatMap(t => (wziacWszystko(t.cars) ? [] : swojeTowary(t))))
  return {owner, znak, wersja, wezly: lista, nr, kursy, przy, rzedy: new Map(), ustawione, odmowy, swoje}
}

/**
 * Ile dzieli węzeł `z` od każdego innego: przejazd liczy się raz, choćby po drodze było pięć przystanków. Na przystanek, który
 * towaru nie przyjmuje, nie da się go zawieźć, ale z rampy na rampę tragarze przenoszą go i tam, a wyjechać wolno zewsząd.
 */
export function rzad(S: Siec, goods: Goods, z: number): Uint16Array {
  const co = S.ustawione || S.odmowy.has(goods) || S.swoje.has(goods) ? goods : '*'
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
      const tu = S.wezly[i]!
      const {s} = tu
      for (const o of dlaTowaru(tu, goods).obok) {
        const n = S.nr.get(o.s.id)
        if (n !== undefined) dojdz(n, d + PRZEJSCIE)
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
