import {DRIVER_SHARE, fare, STATION_SHARE} from '../../shared/balance.ts'
import {BRAKE} from '../../shared/consist.ts'
import {type Dir, DIRS, distance, DX, DY, type Point, stepLength, tileKey, tileOf} from '../../shared/geo.ts'
import {msg} from '../../shared/i18n/tlumacz.ts'
import {obieg, type Tryb} from '../../shared/kursy.ts'
import {type Motion, tileAt, tilesIn} from '../../shared/motion.ts'
import {cenaTorow, obowiazuje, WZOR_POL, wGore, type ZnanaStawka} from '../../shared/oplaty.ts'
import type {OplatyKursu} from '../../shared/protocol.ts'
import {poSzynach} from '../../shared/rail.ts'
import {tellLater} from '../do/ziemia.ts'
import {type Game, refuse} from '../game.ts'
import type {Player, Station, Train} from '../types.ts'
import {drive, trasaDo, type Trip} from './objazd.ts'
import {specOf} from './trains.ts'
import {firstStop} from './zasieg.ts'

/**
 * Opłaty za cudze tory: ile bierze właściciel, ile płaci pociąg, który już jeździ, i ile wyjdzie z całego kursu, zanim
 * ktokolwiek go zapisze. Same pieniądze schodzą z konta w trains.ts, a zasady są w shared/oplaty.ts.
 */

/** Ile razy zwykłą stawkę bierze dziś właściciel torów od tej osoby */
export function stawkaU(g: Game, owner: number, kto: number): number {
  const s = g.world.players.get(owner)?.stawka
  if (s?.zgodaPlaci !== true && g.world.zgoda(owner, kto)) return 0
  return s?.razy ?? 1
}

/** Zapamiętuje, co teraz obowiązuje ten pociąg. True, gdy właśnie wyszła na jaw nowa podwyżka. */
function sprawdz(g: Game, t: Train, owner: number): boolean {
  const stara = t.tory?.[owner]
  const teraz = obowiazuje(stara, stawkaU(g, owner, t.owner), g.time)
  if (teraz === stara) return false
  t.tory = {...t.tory, [owner]: teraz}
  g.world.touch('pociag', t)
  return teraz.od !== undefined && teraz.od !== stara?.od
}

/** Ile razy zwykłą stawkę płaci ten pociąg na torach tego właściciela */
export function stawkaPociagu(g: Game, t: Train, owner: number): number {
  if (sprawdz(g, t, owner)) oglos(g, owner, [t])
  return t.tory![owner]!.razy
}

/** Właściciel torów zmienił cenę: kto po nich jeździ, dowiaduje się od razu, jedną wiadomością o wszystkich swoich pociągach */
export function powiedzJezdzacym(g: Game, owner: number): void {
  const drozej = new Map<number, Train[]>()
  for (const t of [...g.world.trains.values(), ...g.world.garaz.values()]) {
    if (!t.tory?.[owner] || t.owner === owner || !sprawdz(g, t, owner)) continue
    const lista = drozej.get(t.owner)
    if (lista) lista.push(t)
    else drozej.set(t.owner, [t])
  }
  for (const pociagi of drozej.values()) oglos(g, owner, pociagi)
}

/** Wiadomość o podwyżce: kwota przed i po, a przy niej przycisk do kursu */
function oglos(g: Game, owner: number, pociagi: readonly Train[]): void {
  const p = g.world.players.get(pociagi[0]!.owner)
  if (!p) return
  let naKurs: {t: Train; pol: number} | null = null
  for (const t of pociagi) {
    const pol = zaKurs(g, t)?.pola.get(owner) ?? 0
    if (pol > (naKurs?.pol ?? 0)) naKurs = {t, pol}
  }
  const t = naKurs?.t ?? pociagi[0]!
  const {razy, nowa = razy} = t.tory![owner]!
  const ile = (ile: number): number => wGore(cenaTorow(naKurs?.pol ?? WZOR_POL, specOf(t).length, ile))
  const dane = {kto: g.nameOf(owner), pociag: t.name, bylo: ile(razy), bedzie: ile(nowa), n: pociagi.length - 1, pol: WZOR_POL}
  const text = naKurs
    ? dane.n
      ? msg('Drożeją tory, właściciel: {kto}. {pociag}: za kurs {bylo:zl}, a za dobę {bedzie:zl}. Dotyczy też {n} {n|innego|innych|innych}.', dane)
      : msg('Drożeją tory, właściciel: {kto}. {pociag}: za kurs {bylo:zl}, a za dobę {bedzie:zl}.', dane)
    : msg('Drożeją tory, właściciel: {kto}. {pociag}: za {pol} pól {bylo:zl}, a za dobę {bedzie:zl}.', dane)
  if (g.isOnline(p.id)) g.out.player(p.id, 'dymek', {text, tone: 'info', kurs: t.id})
  else tellLater(g, p, text)
}

// --- Ile wyjdzie z drogi ---

/** Dokłada do `pola` cudze pola z jednego dojazdu: właściciel -> ile pól */
function policz(g: Game, t: Train, {way, route, potem}: Trip, pola: Map<number, number>): void {
  let {x, y} = tileAt(way, tilesIn(way) - 1)
  for (const d of route) {
    x += DX[d]
    y += DY[d]
    const owner = g.world.wlascicielToru(t.layer, x, y, d)
    if (owner && owner !== t.owner) pola.set(owner, (pola.get(owner) ?? 0) + 1)
  }
  if (potem) policz(g, t, potem, pola)
}

/** Ile zapłaci za ten jeden dojazd */
export function sumaDojazdu(g: Game, t: Train, trip: Trip): number {
  const pola = new Map<number, number>()
  policz(g, t, trip, pola)
  const {length} = specOf(t)
  return [...pola].reduce((sum, [owner, pol]) => sum + cenaTorow(pol, length, stawkaU(g, owner, t.owner)), 0)
}

/**
 * Opłaty za drogę do każdego z miejsc, które znalazł przegląd torów. `stany` to koszt wjazdu na pole w danym kierunku,
 * więc drogę czyta się z niego od końca, a wspólny początek liczy się raz.
 */
export function zaDojazdy(g: Game, t: Train, stany: ReadonlyMap<number, number>): (perony: readonly Point[]) => number {
  const {length} = specOf(t)
  const stawki = new Map<number, number>()
  const zaPole = (x: number, y: number, d: Dir): number => {
    const owner = g.world.wlascicielToru(t.layer, x, y, d)
    if (!owner || owner === t.owner) return 0
    let razy = stawki.get(owner)
    if (razy === undefined) stawki.set(owner, (razy = stawkaU(g, owner, t.owner)))
    return cenaTorow(1, length, razy)
  }
  const znane = new Map<number, number>()
  const doStanu = (koniec: number): number => {
    const slad: [stan: number, cena: number][] = []
    let stan: number | undefined = koniec
    while (stan !== undefined && !znane.has(stan)) {
      const d = (stan % 8) as Dir
      const {x, y} = tileOf(Math.floor(stan / 8))
      const przed = tileKey(x - DX[d], y - DY[d]) * 8
      const koszt: number = stany.get(stan)! - stepLength(d)
      slad.push([stan, zaPole(x, y, d)])
      // Zero na razie, żeby pomyłka w zapisie nie zapętliła szukania
      znane.set(stan, 0)
      stan = DIRS.map(z => przed + z).find(s => Math.abs((stany.get(s) ?? Infinity) - koszt) < 1e-6)
    }
    let suma = stan === undefined ? 0 : znane.get(stan)!
    for (const [s, cena] of slad.reverse()) znane.set(s, (suma += cena))
    return suma
  }
  return perony => {
    let [best, koszt] = [-1, Infinity]
    for (const {x, y} of perony)
      for (const d of DIRS) {
        const stan = tileKey(x, y) * 8 + d
        const ile = stany.get(stan) ?? Infinity
        if (ile < koszt) [best, koszt] = [stan, ile]
      }
    return best < 0 ? 0 : doStanu(best)
  }
}

/** Tyle sekund pociąg stoi na pustym peronie, od otwarcia do zamknięcia drzwi */
const PUSTY_PERON_S = 1.9
const dlugosc = (route: readonly Dir[]): number => route.reduce<number>((sum, d) => sum + stepLength(d), 0)

interface Okrazenie {
  /** Właściciel torów -> ile jego pól */
  pola: Map<number, number>
  sekund: number
  komplet: number
}

/** Jedno pełne okrążenie, bez dojazdu na pierwszy przystanek. Null, gdy tego kursu nie da się przejechać. */
function okrazenie(g: Game, t: Train, stops: readonly Station[], tryb: Tryb, first: number): Okrazenie | null {
  const kolej = obieg(stops.length, tryb)
  const {speed, acc, seats, comfort} = specOf(t)
  const pola = new Map<number, number>()
  let [m, droga, komplet]: [Motion, number, number] = [t.motion, 0, 0]
  for (let i = first; i <= first + kolej.length; i++) {
    const to = stops[kolej[i % kolej.length]!]!
    const next = drive(g, t, m, to)
    if (!next) return null
    const trip = next === m ? undefined : trasaDo(next)
    if (i > first && trip) {
      const from = stops[kolej[(i - 1) % kolej.length]!]!
      policz(g, t, trip, pola)
      droga += dlugosc(trip.route) + (trip.potem ? dlugosc(trip.potem.route) : 0)
      const bilet = fare(distance(from.x, from.y, to.x, to.y), comfort) * seats * (1 - DRIVER_SHARE)
      komplet += bilet * (to.owner === t.owner ? 1 : 1 - STATION_SHARE)
    }
    m = next
  }
  // Najszybciej, jak się da: im krótsze okrążenie, tym więcej schodzi na godzinę, a tu nie wolno obiecać za mało
  const postoj = PUSTY_PERON_S + speed / (2 * acc) + speed / (2 * BRAKE)
  return {pola, sekund: droga / speed + kolej.length * postoj, komplet}
}

/** Okrążenie kursu, którym ten pociąg już jeździ */
function zaKurs(g: Game, t: Train): Okrazenie | null {
  if (!poSzynach(t.layer) || t.garaz || t.stops.length < 2) return null
  const stops = t.stops.flatMap(id => g.world.stations.get(id) ?? [])
  return stops.length < t.stops.length ? null : okrazenie(g, t, stops, t.tryb ?? 'petla', firstStop(g, t, stops))
}

/**
 * Komu i ile zapłaci kurs, zanim gracz go zapisze. Kto już nim jeździ (`jezdzi`), widzi to, co płaci teraz, i zapowiedzianą
 * podwyżkę, a nowy kurs liczy się od razu po dzisiejszej cenie.
 */
export function opisOplat(g: Game, t: Train, stops: readonly Station[], tryb: Tryb, first: number, jezdzi: boolean): OplatyKursu | null {
  if (!poSzynach(t.layer) || stops.length < 2) return null
  const o = okrazenie(g, t, stops, tryb, first)
  if (!o) return null
  const {length} = specOf(t)
  const komu = [...o.pola].flatMap(([id, pol]): OplatyKursu['komu'] => {
    const dzis = stawkaU(g, id, t.owner)
    const s: ZnanaStawka = jezdzi ? obowiazuje(t.tory?.[id], dzis, g.time) : {razy: dzis}
    const zl = (razy: number): number => wGore(cenaTorow(pol, length, razy))
    if (!s.razy && !s.nowa) return []
    return [
      {
        id,
        kto: g.nameOf(id),
        razy: s.razy,
        zl: zl(s.razy),
        ...(s.nowa !== undefined && s.od !== undefined && {potem: {zl: zl(s.nowa), od: s.od}})
      }
    ]
  })
  if (!komu.length) return null
  return {komu: komu.sort((a, b) => b.zl - a.zl), obieg: Math.round(o.sekund), komplet: Math.round(o.komplet)}
}

const ZMIENILA_SIE = 'Właśnie zmieniła się cena za cudze tory na tej trasie. Spójrz na nową i zapisz kurs jeszcze raz.'

/**
 * Nowy kurs płaci od razu dzisiejszą stawkę, ale tylko taką, którą gracz miał przed oczami. Gdy w międzyczasie urosła ponad
 * zwykłą, kurs się nie zapisze, więc nikt nie zapłaci ceny, której nie widział.
 */
export function uzgodnijTory(
  g: Game,
  t: Train,
  stops: readonly Station[],
  tryb: Tryb,
  first: number,
  widzial: ReadonlyMap<number, number>
): Train['tory'] {
  const o = poSzynach(t.layer) ? okrazenie(g, t, stops, tryb, first) : null
  if (!o?.pola.size) return t.tory
  const out = {...t.tory}
  for (const owner of o.pola.keys()) {
    const dzis = stawkaU(g, owner, t.owner)
    if (dzis > Math.max(1, widzial.get(owner) ?? 0)) refuse(ZMIENILA_SIE)
    out[owner] = {razy: dzis}
  }
  return out
}

/** Ile trzeba odczekać do następnej zmiany stawki, w milisekundach */
export const doZmiany = (p: Player, teraz: number, co: number): number => Math.max(0, (p.stawka?.od ?? -Infinity) + co - teraz)
