import {czynny} from '../../shared/budowy.ts'
import type {BuildingType} from '../../shared/catalog/buildings.ts'
import type {Goods} from '../../shared/catalog/types.ts'
import {chunkAt} from '../../shared/geo.ts'
import {REGION_GOODS, TRADERS} from '../../shared/handel.ts'
import type {Layer} from '../../shared/rail.ts'
import {budynekPogoda} from '../../shared/skutki.ts'
import {bierzeTowar, miejsceNa, PLAC} from '../../shared/surowce.ts'
import {moze} from '../../shared/ziemia.ts'
import type {Game} from '../game.ts'
import type {Building, Station} from '../types.ts'
import {brakZapasu, czyMagazyn, dajSasiadowi, doloz, naRampe, przezBrame, wolne, wolneNaRampie, zabierz, zRampy} from './magazyny.ts'
import {brakNaPlacu, doWziecia, type Klasa, przesiadkaTowaru, skladDla, wywoz, type Wywoz} from './odbiorcy.ts'
import {biomeAt} from './rynek.ts'
import {okolicaOf, type Wezel} from './wezel.ts'

/**
 * Praca kopalń i fabryk oraz to, co dzieje się z towarem w węźle bez żadnego pojazdu. Co sekundę każda sztuka szuka kogoś,
 * kto jej potrzebuje, w kolejności z `odbiorcy.ts`. Zasady w docs/SUROWCE.md.
 */

/** Tyle sztuk na sekundę przenoszą ludzie z placu do sąsiada albo na rampę */
const NOSZENIE = 6
/** I tyle przechodzi przez zwykłą rampę; lepsza mnoży to przez swoje tempo */
const PRZEZ_RAMPE = 8
/** Tyle towaru krainy targ szykuje dla pociągu ponad to, co leży na ladzie */
const PACZKA = 20

const KOLEJ: readonly Layer[] = ['rail', 'woda', 'bus']

/** Przystanek, na który zakład sypie, gdy nikt po towar nie przyjeżdża: najpierw kolej, potem nabrzeże, na końcu ulica */
export function nearestStation(g: Game, b: Building, goods?: Goods): Station | null {
  const przy = okolicaOf(g).przy.get(b.id) ?? []
  for (const layer of KOLEJ) for (const {s} of przy) if (s.layer === layer && (!goods || bierzeTowar(s, goods))) return s
  return null
}

/** Co ten budynek teraz wytwarza; targ sprzedaje to, z czego słynie okolica */
export const wyrobOf = (g: Game, b: Building, type: BuildingType): Goods | undefined =>
  TRADERS[type.id] ? REGION_GOODS[biomeAt(g, b.x, b.y)] : type.makes

/** Sztuk na sekundę przy pełnym placu surowców: tyle, na ile pozwalają ludzie i pogoda */
export function tempoOf(g: Game, b: Building, type: BuildingType): number {
  if (b.szkoda) return 0
  const trader = TRADERS[type.id]
  const sky = budynekPogoda(type, g.world.biome(b.x, b.y), g.time, false)
  return (trader ? trader.rate / 60 : ((type.rate ?? 0) / 60) * b.staff) * sky
}

/** Co sekundę: kopalnie i fabryki pracują tak szybko, na ile mają ludzi i surowców, a węzły roznoszą to, co leży */
export function stepIndustry(g: Game, dt: number): void {
  const {world: w} = g
  for (const id of w.industry) pracuj(g, w.buildings.get(id)!, dt)
  for (const wezel of okolicaOf(g).wezly.values()) roznies(g, wezel, dt)
  for (const id of w.sklady) wydaj(g, w.buildings.get(id)!)
  if (Math.floor(g.time / 1000) % POKAZ_CO === 0) pokazZapelnienie(g)
}

function pracuj(g: Game, b: Building, dt: number): void {
  const type = czynny(b)
  const needs = type.needs ?? []
  const trader = TRADERS[type.id]
  // Targ nie ma załogi: towar przynoszą okoliczni, a do pociągu idzie to, co nie mieści się na ladzie
  const makes = wyrobOf(g, b, type)
  let made = tempoOf(g, b, type) * dt
  for (const n of needs) made = Math.min(made, b.stock[n] ?? 0)
  if (makes) {
    const {przy} = okolicaOf(g)
    const plac = trader ? trader.shelf + (przy.get(b.id)?.length ? PACZKA : 0) : PLAC
    made = Math.min(made, plac - (b.stock[makes] ?? 0))
  }
  if (made > 0) {
    // Szkoła i palmiarnia nic nie robią na sprzedaż, tylko palą w piecu
    for (const n of needs) zabierz(g, b, n, made, 'sasiad')
    if (makes) b.stock[makes] = (b.stock[makes] ?? 0) + made
    g.world.touch('budynek', b)
  }
  if (makes) zPlacu(g, b, makes, trader?.shelf ?? 0, dt)
}

/** Plan, z którego właściciel towaru ma pożytek: obcy zabierze dopiero to, na co nie ma już miejsca u siebie */
const swoje = (g: Game, plany: readonly Wywoz[], owner: number | null): readonly Wywoz[] =>
  owner === null ? plany : plany.filter(p => moze(g.world, p.owner, owner))

/** Wyrób schodzi z placu: do sąsiada, który go potrzebuje, do magazynu albo na rampę */
function zPlacu(g: Game, b: Building, goods: Goods, zostaje: number, dt: number): void {
  let n = Math.min(Math.floor((b.stock[goods] ?? 0) - zostaje), NOSZENIE * dt)
  if (n < 1) return
  const {przy, sasiedzi} = okolicaOf(g)
  const {zaklady, sklady} = sasiedzi.get(b.id)!
  const rampy = przy.get(b.id)!
  const oddal = (ile: number): void => {
    zabierz(g, b, goods, ile)
    n -= ile
  }
  const naPlac = (z: Building): void => {
    const ile = Math.min(n, Math.floor(brakNaPlacu(z, goods)))
    if (ile < 1) return
    z.stock[goods] = (z.stock[goods] ?? 0) + ile
    g.world.touch('budynek', z)
    oddal(ile)
  }
  const naRampie = (w: Wezel, most = Infinity): void => {
    const ile = Math.min(n, wolneNaRampie(w, goods), Math.floor(most - (w.s.cargo[goods] ?? 0)))
    if (ile < 1) return
    naRampe(g, w.s, goods, ile)
    oddal(ile)
  }
  const doMagazynow = (klasa: Klasa): void => {
    for (const m of sklady) {
      if (n < 1) return
      if (!skladDla(g, b.owner, m, goods)) continue
      const chce = klasa === 'zapas' ? brakZapasu(m, goods) : wolne(m, goods)
      const ile = przezBrame(g, m, Math.min(n, Math.floor(chce)))
      if (ile >= 1) oddal(doloz(g, m, goods, ile))
    }
  }

  for (const z of zaklady) naPlac(z)
  // Zakład po drugiej stronie przystanku dostaje towar przez rampę
  for (const w of rampy) if (w.zaklady.some(z => z !== b && brakNaPlacu(z, goods) >= 1)) naRampie(w)
  if (n < 1) return
  const plany = rampy.map(w => ({w, plany: swoje(g, wywoz(g, w, goods), b.owner)}))
  const pojazdem = (klasy: readonly Klasa[]): void => {
    for (const {w, plany: p} of plany) for (const one of p) if (klasy.includes(one.klasa)) naRampie(w, one.ile)
  }
  pojazdem(['zaklad'])
  doMagazynow('zapas')
  pojazdem(['zapas', 'sprzedaz'])
  doMagazynow('magazyn')
  pojazdem(['magazyn', 'podreczny'])
  if (n < 1) return
  const s = nearestStation(g, b, goods)
  const w = rampy.find(one => one.s === s)
  if (w) naRampie(w)
}

/** Towar na rampie idzie do zakładu obok, na sąsiedni przystanek albo, gdy żaden pojazd go stąd nie weźmie, do magazynu */
function roznies(g: Game, w: Wezel, dt: number): void {
  const {s} = w
  for (const goods of Object.keys(s.cargo) as Goods[]) {
    if ((s.cargo[goods] ?? 0) < 1) continue
    const tempo = Math.floor(PRZEZ_RAMPE * w.rampa.tempo * dt)
    for (const z of w.zaklady) {
      const ile = zRampy(g, s, goods, Math.min(tempo, Math.floor(brakNaPlacu(z, goods))))
      if (ile < 1) continue
      z.stock[goods] = (z.stock[goods] ?? 0) + ile
      g.world.touch('budynek', z)
    }
    if ((s.cargo[goods] ?? 0) < 1) continue
    const dalej = przesiadkaTowaru(g, w, goods)
    if (dalej) {
      const {na, ile} = dalej
      const droga = s.droga?.[goods] ?? 0
      const n = zRampy(g, s, goods, Math.min(tempo, wolneNaRampie(na, goods), Math.floor(Math.min(ile, 1e6))))
      if (n >= 1) naRampe(g, na.s, goods, n, droga)
      continue
    }
    if (!w.sklady.length || wywoz(g, w, goods).length) continue
    for (const m of w.sklady) {
      const jest = Math.floor(s.cargo[goods] ?? 0)
      if (jest < 1) break
      if (!skladDla(g, s.owner, m, goods)) continue
      const ile = przezBrame(g, m, Math.min(tempo, jest, Math.floor(wolne(m, goods))))
      if (ile >= 1) doloz(g, m, goods, zRampy(g, s, goods, ile))
    }
  }
}

/** Magazyn wydaje towar: zakładowi obok, a na rampę tyle, ile zabiorą pojazdy tego samego gracza i jego znajomych */
function wydaj(g: Game, b: Building): void {
  if (!czyMagazyn(b)) return
  const {przy, sasiedzi} = okolicaOf(g)
  const {zaklady} = sasiedzi.get(b.id)!
  const rampy = przy.get(b.id)!
  for (const goods of Object.keys(b.stock) as Goods[]) {
    if ((b.stock[goods] ?? 0) < 1) continue
    for (const z of zaklady) {
      if (!moze(g.world, z.owner ?? 0, b.owner)) continue
      const ile = przezBrame(g, b, Math.min(Math.floor(brakNaPlacu(z, goods)), doWziecia(b, goods, 'sasiad')))
      if (ile >= 1) dajSasiadowi(g, b, z, goods, ile)
    }
    for (const w of rampy) {
      if (!bierzeTowar(w.s, goods)) continue
      const lezy = w.s.cargo[goods] ?? 0
      const wystaw = (cel: number, klasa: Klasa): void => {
        const n = Math.min(Math.floor(cel - lezy), wolneNaRampie(w, goods), doWziecia(b, goods, klasa))
        const ile = przezBrame(g, b, n)
        if (ile >= 1) naRampe(g, w.s, goods, zabierz(g, b, goods, ile, klasa))
      }
      const obok = w.zaklady.filter(z => !zaklady.includes(z) && moze(g.world, z.owner ?? 0, b.owner))
      const brak = obok.reduce((sum, z) => sum + brakNaPlacu(z, goods), 0)
      if (brak > lezy + 1) {
        wystaw(brak, 'zaklad')
        continue
      }
      const plan = swoje(g, wywoz(g, w, goods), b.owner)[0]
      if (plan) wystaw(plan.ile, plan.klasa)
      else {
        const dalej = w.obok.length ? przesiadkaTowaru(g, w, goods) : null
        if (dalej) wystaw(Math.min(dalej.ile, PLAC), dalej.klasa)
      }
    }
  }
}

// --- Co widać na mapie ---

/** Co tyle sekund gra sprawdza, czy sterty wyglądają już inaczej */
const POKAZ_CO = 10
/** Na tyle części dzieli się wysokość sterty */
const STOPNI = 8
const pokazane = new WeakMap<Building, string>()

/** Klient rysuje magazyn od nowa po każdej wiadomości, więc dostaje ją dopiero, gdy sterta urośnie o widoczny kawałek */
function pokazZapelnienie(g: Game): void {
  for (const id of g.world.sklady) {
    const b = g.world.buildings.get(id)!
    const type = czynny(b)
    const stan = (Object.entries(b.stock) as [Goods, number][])
      .map(([goods, n]) => [goods, Math.ceil((n / Math.max(1, miejsceNa(type, goods))) * STOPNI)] as const)
      .filter(([, n]) => n > 0)
      .sort()
      .join()
    const bylo = pokazane.get(b)
    if (bylo === stan) continue
    pokazane.set(b, stan)
    const key = chunkAt(b.x, b.y)
    if (bylo !== undefined && g.watched.has(key)) g.out.chunk(key, 'budynek', g.buildingInfo(b))
  }
}
