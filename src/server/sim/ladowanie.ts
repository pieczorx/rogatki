import {czynny, gotowy} from '../../shared/budowy.ts'
import {autoType} from '../../shared/catalog/auta.ts'
import {buildingType} from '../../shared/catalog/buildings.ts'
import {drogaPod} from '../../shared/drogi.ts'
import {chunkAt, distance, type Point} from '../../shared/geo.ts'
import {msg} from '../../shared/i18n/tlumacz.ts'
import {farFrom, fillCost, HOSE, marginFor} from '../../shared/jazda.ts'
import {type Linia, rzut} from '../../shared/pasy.ts'
import {
  czasDo,
  goscie,
  KOLEJ_MS,
  type Ladowanie,
  type LadowarkaInfo,
  ladowarka,
  naleznosc,
  OSTRZEZENIE_MS,
  poLadowaniu,
  type Przerwa,
  PRZERWA_MS,
  stanLadowania,
  trwa,
  W_KOLEJCE
} from '../../shared/ladowanie.ts'
import {type Game, refuse} from '../game.ts'
import {tellLater} from '../do/ziemia.ts'
import type {Auto, Building, Player} from '../types.ts'
import {fleetOf, naUlicy, parkAt, parkingNear, showAuto, zaplacStand} from './auta.ts'
import {naUboczu} from './ubocze.ts'

/**
 * Ładowanie aut na prąd. Inaczej niż przy benzynie należy do auta, a nie do kierowcy: zapisuje się razem z autem (`Auto.lad`)
 * i liczy ze znaczników czasu, więc trwa dalej, gdy gracz wyjdzie z gry albo gdy serwer wstanie od nowa.
 * Czasy, opłaty i rozkład obcych są w `shared/ladowanie.ts`.
 */

/** Czeka na wolne miejsce. `do` to chwila, do której ładowarka jest już trzymana dla niego. */
interface Czeka {
  player: Player
  auto: Auto
  do: number | null
}

/** Ładowarka, przy której dzieje się coś z udziałem graczy. O pozostałych nikt nie musi pamiętać. */
export interface Stanowisko {
  auto: Auto | null
  kolejka: Czeka[]
  przerwy: Przerwa[]
}

/** Co ile taktów liczy się prąd i kolejki */
const CO_TAKTOW = 10
/** Tyle trwa restart. Za dłuższą przerwę w pracy serwera opłata za postój nie rośnie. */
const RESTART_MS = 60_000
/** Od tej ładowarki trzeba odjechać, żeby zwolnić miejsce następnemu */
const Z_DROGI = 2.5

const NALADOWANE = 1
const OSTRZEZONY = 2
const PLACI = 4

/** Czy kabel sięga do tego miejsca, z zapasem w metrach pola */
const siega = (b: Building, {x, y}: Point, zapas = 0): boolean => farFrom(buildingType(b.type), b, x, y) <= HOSE - zapas

/** Ładowarka, do której podpięte jest auto */
const przyKtorej = (g: Game, a: Auto): Building | undefined => (a.lad ? g.world.buildings.get(a.lad.stand) : undefined)

/** Mówi, czy kabel do danego miejsca leżałby w poprzek pasa, po którym jeżdżą auta */
function wPoprzek(g: Game, b: Building): (p: Point) => boolean {
  const {size} = buildingType(b.type)
  const pasy: Linia[] = []
  for (let dx = -1; dx <= size; dx++)
    for (let dy = -1; dy <= size; dy++)
      for (const o of g.world.mapa.ziemia(b.x + dx, b.y + dy)?.odcinki ?? []) if (o.rodzaj === 'auto') pasy.push(o.linia)
  const [x, y] = [b.x + size / 2, b.y + size / 2]
  return p => {
    for (let t = 0.1; t < 1; t += 0.1)
      for (const l of pasy) if (Math.abs(rzut(l, x + (p.x - x) * t, y + (p.y - y) * t)?.bok ?? 1) < 0.12) return true
    return false
  }
}

/** Miejsce na uboczu dla auta na kablu: takie, do którego kabel sięga, a najlepiej po tej samej stronie ulicy */
export function naUboczuPrzyKablu(g: Game, a: Auto, b = przyKtorej(g, a)): {x: number; y: number; angle: number} | null {
  if (!b) return null
  const poprzek = wPoprzek(g, b)
  return naUboczu(g, a, q => siega(b, q, 0.02) && !poprzek(q)) ?? naUboczu(g, a, q => siega(b, q, 0.02))
}

/** To, co o ładowaniu wiedzą przeglądarki. Reszta to rachunki serwera. */
export function naKablu({stand, typ, at, koniec, brak, swoja, wolne, prad, postoj}: Ladowanie): Ladowanie {
  return {
    stand,
    typ,
    at,
    prad,
    postoj,
    ...(koniec !== undefined && {koniec}),
    ...(brak && {brak}),
    ...(swoja && {swoja}),
    ...(wolne && {wolne})
  }
}

function stanowisko(g: Game, id: number): Stanowisko {
  const {prad} = fleetOf(g)
  let s = prad.get(id)
  if (!s) prad.set(id, (s = {auto: null, kolejka: [], przerwy: []}))
  return s
}

/** Od tej chwili obcy omijają ładowarkę: rządzą tu gracze */
function otworz(s: Stanowisko, now: number): void {
  if (s.przerwy.at(-1)?.[1] !== null) s.przerwy.push([now, null])
}
function zamknij(s: Stanowisko, now: number): void {
  const last = s.przerwy.at(-1)
  if (s.auto || s.kolejka.length || !last || last[1] !== null) return
  s.przerwy[s.przerwy.length - 1] = [last[0], now]
}

export function ladowarkaInfo(g: Game, id: number): LadowarkaInfo | null {
  const s = fleetOf(g).prad.get(id)
  if (!s) return null
  return {
    przerwy: s.przerwy,
    kolejka: s.kolejka.map(q => ({id: q.player.id, name: q.player.name, ...(q.do !== null && {do: q.do})}))
  }
}

const oglos = (g: Game, b: Building): void => g.out.chunk(chunkAt(b.x, b.y), 'ladowarka', {id: b.id, stan: ladowarkaInfo(g, b.id)})

/** Kto zajmuje ładowarkę i do kiedy najpóźniej; null = wolna. Infinity, gdy właściciel stoi u siebie. */
export function zajeta(g: Game, b: Building): {auto: Auto | null; do: number} | null {
  const s = fleetOf(g).prad.get(b.id)
  if (s?.auto?.lad) return {auto: s.auto, do: g.time + stanLadowania(s.auto.fuel, s.auto.lad, g.time).laweta}
  const obcy = b.owner === null ? goscie(b.id, g.time, s?.przerwy ?? []) : []
  return obcy.length ? {auto: null, do: obcy.at(-1)!.do} : null
}

// --- Podłączanie ---

/** Wszystko, czego trzeba, żeby podpiąć kabel. Kto ma swoją kolej, ten przechodzi, a reszta czeka. */
export function podlacz(g: Game, p: Player, a: Auto, b: Building): void {
  const type = autoType(a.type)
  if (a.owner !== p.id) refuse(a.owner ? 'Ładować może tylko właściciel auta' : 'To auto na próbę. Prądem martwi się sprzedawca.')
  if (!siega(b, a)) refuse('Kabel nie sięga, podjedź bliżej')
  if (Math.abs(a.v) > 0.3) refuse('Najpierw stań')
  if (a.fuel > 0.99) refuse('Bateria pełna. Więcej się nie zmieści.')
  const kto = zajeta(g, b)
  if (kto) refuse(kto.do < Infinity ? msg('Zajęte. Zwolni się najpóźniej za {czas}.', {czas: trwa(kto.do - g.time)}) : 'Zajęte')
  const s = stanowisko(g, b.id)
  // W przebudowie działa jeszcze stara ładowarka
  const typ = czynny(b).id
  const first = s.kolejka[0]
  if (first && first.player !== p) refuse(msg('Teraz kolej na kogoś innego: {kto}', {kto: first.player.name}))
  if (p.money < 1) refuse(msg('Brakuje {ile:zl}', {ile: 1 - p.money}))
  s.auto = a
  s.kolejka = s.kolejka.filter(q => q.player !== p)
  otworz(s, g.time)
  a.v = 0
  a.lad = {
    stand: b.id,
    typ,
    at: g.time,
    ...(b.owner === p.id && {swoja: true}),
    prad: 0,
    postoj: 0,
    marza: marginFor(b, p.id),
    naliczone: 0,
    owed: 0,
    share: 0,
    zysk: 0,
    wiesc: 0
  }
  if (!a.driver) naBok(g, a, b)
  g.world.touch('auto', a)
  showAuto(g, a)
  oglos(g, b)
  const czas = trwa(czasDo(ladowarka(typ), a.fuel))
  g.toast(p, msg('{auto} się ładuje. Do pełna {czas}. Możesz wysiąść i wrócić później.', {auto: msg(type.name), czas}), 'dobrze')
}

/** Kto wysiada, zostawia auto obok jezdni, ale na długość kabla: przez kilka godzin nie ma prawa nikomu zawadzać */
export function naBok(g: Game, a: Auto, b = przyKtorej(g, a)): void {
  if (!drogaPod(g.world, a.x, a.y)) return
  const spot = naUboczuPrzyKablu(g, a, b)
  if (!spot) return
  parkAt(g, a, {...spot, angle: spot.angle + (Math.cos(a.angle - spot.angle) < 0 ? Math.PI : 0)})
}

/** Co wyszło z całego ładowania, do napisu dla gracza */
export interface Rachunek {
  procent: number
  prad: number
  postoj: number
}

/** Odpina kabel i zamyka rachunek. Wolno wołać zawsze: bez kabla nic nie robi. */
export function odlacz(g: Game, a: Auto): Rachunek | null {
  if (!a.lad) return null
  rozlicz(g, a)
  const l = a.lad
  delete a.lad
  const b = g.world.buildings.get(l.stand)
  const s = fleetOf(g).prad.get(l.stand)
  if (s?.auto === a) {
    s.auto = null
    zamknij(s, g.time)
  }
  if (b) {
    zaplacStand(g, b, a.owner, l.share, l.zysk)
    oglos(g, b)
  }
  g.world.touch('auto', a)
  g.autosChanged.add(a)
  naUlicy(g, a)
  return {procent: Math.round(a.fuel * 100), prad: l.prad, postoj: l.postoj}
}

/** To samo, ale z wiadomością dla właściciela auta */
export function odlaczZWiescia(g: Game, a: Auto, powod?: string): void {
  const r = odlacz(g, a)
  const p = g.world.players.get(a.owner)
  if (!r || !p) return
  const dane = {auto: msg(autoType(a.type).name), procent: r.procent, prad: r.prad, postoj: r.postoj}
  if (powod) return tellLater(g, p, msg(powod, dane))
  g.toast(
    p,
    r.postoj
      ? msg('Odłączone przy {procent}%. Prąd {prad:zl}, postój {postoj:zl}.', dane)
      : msg('Odłączone przy {procent}%. Prąd {prad:zl}.', dane)
  )
}

/** Ładowarka za chwilę zniknie z mapy: kto przy niej stoi albo czeka, dowiaduje się od razu */
export function zwolnij(g: Game, b: Building): void {
  const s = fleetOf(g).prad.get(b.id)
  if (!s) return
  if (s.auto) odlaczZWiescia(g, s.auto, 'Ktoś zburzył ładowarkę. {auto} ma {procent}% baterii.')
  for (const q of s.kolejka) g.toast(q.player, 'Ładowarka zniknęła, a kolejka razem z nią', 'zle')
  fleetOf(g).prad.delete(b.id)
}

// --- Prąd i opłaty ---

/**
 * Dolicza wszystko, co wydarzyło się od ostatniego razu, choćby minął tydzień: najpierw prąd, potem postój. Bierze tylko tyle,
 * ile jest w portfelu, a właściciel ładowarki dostaje swoją część od razu, więc nic nie czeka w pamięci na lepsze czasy.
 */
export function rozlicz(g: Game, a: Auto): void {
  const l = a.lad
  const p = g.world.players.get(a.owner)
  const b = l && g.world.buildings.get(l.stand)
  if (!l || !p || !b) return
  const {at} = l
  // Cofnięty zegar serwera nie może policzyć tej samej godziny dwa razy
  l.at = Math.max(at, g.time)
  if (b.owner === p.id) l.swoja = true
  else delete l.swoja
  // Umówionej prowizji nikt już nie podniesie, ale obniżyć może
  l.marza = Math.min(l.marza, marginFor(b, p.id))
  if (l.koniec === undefined) lej(g, p, a, l, b, at)
  if (l.koniec === undefined) return
  if (l.swoja) l.wolne = Math.max(0, g.time - l.koniec)
  // Gracz nie miał jak wejść i odłączyć auta, więc za przerwę w pracy serwera nie płaci
  else if (g.time - at > RESTART_MS) l.wolne = (l.wolne ?? 0) + g.time - Math.max(at, l.koniec)
  const razem = naleznosc(l, g.time)
  const nowe = Math.min(razem - l.naliczone, Math.max(0, Math.floor(p.money)))
  l.naliczone = Math.max(l.naliczone, razem)
  if (nowe <= 0) return
  l.postoj += nowe
  g.earn(p, -nowe, 'pojazdy')
  dlaWlasciciela(g, b, p, l, nowe)
}

function lej(g: Game, p: Player, a: Auto, l: NonNullable<Auto['lad']>, b: Building, at: number): void {
  const k = ladowarka(l.typ)
  const type = autoType(a.type)
  const pelno = fillCost(type, 1, l.marza)
  const chce = poLadowaniu(k, a.fuel, g.time - at) - a.fuel
  const stac = Math.max(0, (p.money - l.owed) / pelno)
  const part = Math.min(chce, stac)
  const bylo = a.fuel
  a.fuel = bylo + part > 1 - 1e-9 ? 1 : bylo + part
  if (stac < chce) l.brak = true
  if (l.brak || a.fuel === 1) l.koniec = at + czasDo(k, bylo, a.fuel)
  l.owed += part * pelno
  l.share += part * (pelno - fillCost(type, 1))
  const pay = Math.min(Math.floor(l.owed + 1e-6), Math.max(0, Math.floor(p.money)))
  if (pay > 0) {
    l.owed -= pay
    l.prad += pay
    g.earn(p, -pay, 'pojazdy')
  }
  const dla = Math.floor(l.share)
  if (dla < 1) return
  l.share -= dla
  dlaWlasciciela(g, b, p, l, dla)
}

/** Pieniądze idą do tego, kto ma ładowarkę teraz. Gminna bierze je dla siebie. */
function dlaWlasciciela(g: Game, b: Building, p: Player, l: NonNullable<Auto['lad']>, ile: number): void {
  const owner = b.owner === null || b.owner === p.id ? undefined : g.world.players.get(b.owner)
  if (!owner) return
  l.zysk += ile
  g.earn(owner, ile, 'sklepy')
}

// --- Wiadomości ---

function wiesci(g: Game, a: Auto, l: NonNullable<Auto['lad']>): void {
  const p = g.world.players.get(a.owner)
  if (!p || l.koniec === undefined) return
  const k = ladowarka(l.typ)
  const {gratis} = stanLadowania(a.fuel, l, g.time)
  const dane = {auto: msg(autoType(a.type).name), procent: Math.round(a.fuel * 100), stawka: k.stawka, limit: k.limit, czas: trwa(gratis)}
  if (!(l.wiesc & NALADOWANE)) {
    l.wiesc |= NALADOWANE
    const text = l.brak
      ? msg('Karta odrzucona, więc ładowanie stanęło na {procent}%: {auto}', dane)
      : l.swoja
        ? msg('Naładowane do pełna: {auto}', dane)
        : msg('Naładowane do pełna: {auto}. Potem postój kosztuje {stawka:zl} za minutę, najwyżej {limit:zl}.', dane)
    if (g.isOnline(p.id)) g.toast(p, text, l.brak ? 'zle' : 'dobrze')
    else tellLater(g, p, text)
  }
  if (l.swoja) return
  const przed = Math.min(OSTRZEZENIE_MS, (k.zapas * 60_000) / 2)
  if (gratis <= przed && gratis > 0 && !(l.wiesc & OSTRZEZONY)) {
    l.wiesc |= OSTRZEZONY
    g.toast(p, msg('{auto} stoi pod ładowarką. Za {czas} zacznie się opłata: {stawka:zl} za minutę.', dane), 'zle')
  }
  if (gratis === 0 && !(l.wiesc & PLACI)) {
    l.wiesc |= PLACI | OSTRZEZONY
    g.toast(p, msg('{auto} zajmuje ładowarkę. Od teraz płacisz {stawka:zl} za minutę, najwyżej {limit:zl}.', dane), 'zle')
  }
}

/** Limit wyczerpany, a auto dalej blokuje ładowarkę: laweta stawia je na najbliższym wolnym miejscu przy krawężniku */
function odstaw(g: Game, a: Auto, b: Building): void {
  const p = g.world.players.get(a.owner)
  const spot = parkingNear(g, b.x + 0.5, b.y + 0.5, a.type, a, q => farFrom(buildingType(b.type), b, q.x, q.y) > Z_DROGI)
  const r = odlacz(g, a)!
  if (spot) {
    parkAt(g, a, spot)
    fleetOf(g).street.delete(a.id)
  }
  const dane = {auto: msg(autoType(a.type).name), postoj: r.postoj}
  if (p) tellLater(g, p, msg('Laweta zdjęła auto z ładowarki i stoi ono obok, przy ulicy: {auto}. Za postój: {postoj:zl}.', dane))
}

// --- Kolejka ---

/** Staje w kolejce albo z niej wychodzi */
export function kolejka(g: Game, p: Player, a: Auto, b: Building, stan: boolean): void {
  const {prad} = fleetOf(g)
  if (!stan) {
    const s = prad.get(b.id)
    if (!s?.kolejka.some(q => q.player === p)) return
    s.kolejka = s.kolejka.filter(q => q.player !== p)
    zamknij(s, g.time)
    return oglos(g, b)
  }
  if (a.owner !== p.id) refuse('Ładować może tylko właściciel auta')
  if (a.lad) refuse('To auto już się ładuje')
  if (a.fuel > 0.99) refuse('Bateria pełna. Więcej się nie zmieści.')
  if (distance(a.x, a.y, b.x + 0.5, b.y + 0.5) > W_KOLEJCE) refuse('Auto stoi za daleko od ładowarki')
  if (!zajeta(g, b) && !prad.get(b.id)?.kolejka.length) refuse('Wolne. Podjedź i podłącz.')
  // W dwóch kolejkach naraz stać się nie da
  for (const [id, s] of prad) {
    const other = s.kolejka.some(q => q.player === p) && g.world.buildings.get(id)
    if (other) kolejka(g, p, a, other, false)
  }
  const s = stanowisko(g, b.id)
  s.kolejka.push({player: p, auto: a, do: null})
  otworz(s, g.time)
  oglos(g, b)
}

function przesun(g: Game, b: Building, s: Stanowisko): void {
  const przed = s.kolejka.length
  s.kolejka = s.kolejka.filter(({player: p, auto: a}) => {
    if (
      g.isOnline(p.id) &&
      g.world.autos.get(a.id) === a &&
      a.owner === p.id &&
      !a.lad &&
      distance(a.x, a.y, b.x + 0.5, b.y + 0.5) <= W_KOLEJCE
    )
      return true
    g.toast(p, 'Auto odjechało od ładowarki, więc wypadasz z kolejki')
    return false
  })
  const q = s.kolejka[0]
  if (q && !zajeta(g, b)) {
    if (q.do !== null && q.do < g.time) {
      s.kolejka.shift()
      g.toast(q.player, 'Twoja kolej minęła. Ładowarka nie mogła dłużej czekać.', 'zle')
    } else {
      const nowa = q.do === null
      q.do ??= g.time + KOLEJ_MS
      // Kto stoi już przy ładowarce, ten nie musi nic klikać
      if (siega(b, q.auto) && Math.abs(q.auto.v) < 0.05 && q.auto.fuel <= 0.99 && q.player.money >= 1)
        return podlacz(g, q.player, q.auto, b)
      if (nowa) {
        g.toast(q.player, msg('Twoja kolej przy ładowarce. Podjedź w ciągu {czas}.', {czas: trwa(KOLEJ_MS)}), 'dobrze')
        oglos(g, b)
      }
    }
  }
  if (s.kolejka.length === przed) return
  zamknij(s, g.time)
  oglos(g, b)
}

// --- Zegar ---

/** Raz na sekundę i tylko tam, gdzie stoi albo czeka auto gracza */
export function stepLadowanie(g: Game): void {
  const {prad} = fleetOf(g)
  if (!prad.size || g.tick % CO_TAKTOW) return
  for (const [id, s] of prad) {
    const b = g.world.buildings.get(id)
    if (!b) {
      if (s.auto) odlaczZWiescia(g, s.auto, 'Ktoś zburzył ładowarkę. {auto} ma {procent}% baterii.')
      prad.delete(id)
      continue
    }
    if (s.auto) pilnuj(g, s.auto, b)
    if (s.kolejka.length) przesun(g, b, s)
    if (s.auto || s.kolejka.length) continue
    s.przerwy = s.przerwy.filter(([, koniec]) => koniec === null || koniec > g.time - PRZERWA_MS)
    if (!s.przerwy.length) prad.delete(id)
  }
}

function pilnuj(g: Game, a: Auto, b: Building): void {
  const l = a.lad
  if (!l) return
  if (!siega(b, a)) return odlaczZWiescia(g, a, 'Kabel się wypiął, bo auto stoi za daleko: {auto}, {procent}%')
  // Nowa ładowarka to inne czasy i inne opłaty, a na te nikt się jeszcze nie zgodził
  if (czynny(b).id !== l.typ) return odlaczZWiescia(g, a, 'Ładowarka jest po przebudowie, więc podłącz auto od nowa: {auto}, {procent}%')
  const widac = (): string => `${Math.round(a.fuel * 100)}|${l.koniec}|${l.swoja}|${l.prad}|${l.postoj}`
  const bylo = widac()
  rozlicz(g, a)
  wiesci(g, a, l)
  if (widac() === bylo) g.world.moved('auto', a)
  else {
    g.world.touch('auto', a)
    g.autosChanged.add(a)
  }
  if (l.koniec !== undefined && !l.swoja && l.naliczone >= ladowarka(l.typ).limit) odstaw(g, a, b)
}

/** Po starcie serwera: auto dalej wisi na kablu, o ile ładowarka jeszcze stoi, a za czas, gdy serwer spał, liczy się sam prąd */
export function wznow(g: Game, a: Auto): void {
  const l = a.lad as Ladowanie
  const b = g.world.buildings.get(l.stand)
  const s = b && stanowisko(g, b.id)
  if (!b || !s || s.auto || !gotowy(b) || czynny(b).fuel !== 'prad' || !siega(b, a) || !g.world.players.has(a.owner)) {
    delete a.lad
    g.world.touch('auto', a)
    return
  }
  s.auto = a
  s.przerwy = [[l.at, null]]
  rozlicz(g, a)
  // Pieniądze zeszły już z konta, więc bateria musi trafić do bazy razem z nimi: inaczej drugi restart policzyłby ten prąd jeszcze raz
  g.world.touch('auto', a)
}
