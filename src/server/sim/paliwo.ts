import {czynny, gotowy} from '../../shared/budowy.ts'
import {buildingType} from '../../shared/catalog/buildings.ts'
import {chunkAt} from '../../shared/geo.ts'
import {msg} from '../../shared/i18n/tlumacz.ts'
import {MARGIN} from '../../shared/jazda.ts'
import {odstep, polaBudynku} from '../../shared/transport.ts'
import {
  BIERZE,
  cenaPaliwa,
  chec,
  DLA_GRACZY,
  klientow,
  maZbiornik,
  NA_MORZU,
  NA_STANOWISKO,
  NA_START,
  PRZEJEZDNYCH,
  sztukZa,
  WSPOLNY_ZBIORNIK,
  Z_GMINY
} from '../../shared/paliwo.ts'
import {placOf} from '../../shared/surowce.ts'
import type {Game} from '../game.ts'
import type {Building, Town} from '../types.ts'
import type {World} from '../world.ts'
import {tellLater} from '../do/ziemia.ts'
import {zabierz} from './magazyny.ts'
import {nadzor} from './ziemia.ts'

/**
 * Zbiorniki stacji benzynowych: wspólny zapas stanowisk, które stoją razem, nalewanie z niego i mieszkańcy, którzy tankują, gdy
 * nikt nie patrzy. Paliwo przywozi się tak samo jak węgiel do huty, więc o dostawach wie już `odbiorcy.ts`. Zasady w docs/PALIWO.md.
 */

// --- Stacje ---

/** Stanowiska jednego właściciela, które stoją blisko siebie i nalewają z jednego zbiornika */
export interface StacjaPaliw {
  owner: number | null
  stanowiska: Building[]
  miejsce: number
}
interface Spis {
  wersja: number
  stacje: StacjaPaliw[]
  przy: Map<number, StacjaPaliw>
}
const spisy = new WeakMap<Game, Spis>()

const nalewa = (b: Building): boolean => maZbiornik(czynny(b))

function spisz(w: World): Pick<Spis, 'stacje' | 'przy'> {
  const przy = new Map<number, StacjaPaliw>()
  const stacje: StacjaPaliw[] = []
  for (const id of w.industry) {
    const pierwszy = w.buildings.get(id)!
    if (przy.has(id) || !nalewa(pierwszy)) continue
    const s: StacjaPaliw = {owner: pierwszy.owner, stanowiska: [], miejsce: 0}
    stacje.push(s)
    // Stanowisko za stanowiskiem: długi rząd to jedna stacja, choć jego końce stoją daleko od siebie
    const kolejka = [pierwszy]
    przy.set(id, s)
    for (let b = kolejka.pop(); b; b = kolejka.pop()) {
      s.stanowiska.push(b)
      s.miejsce += placOf(czynny(b))
      const pola = polaBudynku(b)
      for (const obok of w.buildingGrid.near(b.x, b.y, WSPOLNY_ZBIORNIK + 4)) {
        const o = w.buildings.get(obok)!
        if (przy.has(obok) || o.owner !== s.owner || !nalewa(o) || odstep(pola, polaBudynku(o)) > WSPOLNY_ZBIORNIK) continue
        przy.set(obok, s)
        kolejka.push(o)
      }
    }
    s.stanowiska.sort((a, b) => a.id - b.id)
  }
  return {stacje, przy}
}

function spisOf(g: Game): Spis {
  const wersja = g.world.wezlyVersion
  let s = spisy.get(g)
  if (s?.wersja !== wersja) spisy.set(g, (s = {wersja, ...spisz(g.world)}))
  return s!
}
export const stacjaOf = (g: Game, b: Building): StacjaPaliw | undefined => spisOf(g).przy.get(b.id)

const wZbiorniku = (s: StacjaPaliw): number => s.stanowiska.reduce((sum, b) => sum + (b.stock.paliwo ?? 0), 0)
/** Ile sztuk można jeszcze nalać z tego stanowiska */
export const zasob = (g: Game, b: Building): number => {
  const s = stacjaOf(g, b)
  return s ? wZbiorniku(s) : 0
}
/** Mieszkańcy już tu nie zatankują: w zbiorniku zostało tylko to, co czeka na graczy */
export const naRezerwie = (g: Game, b: Building): boolean => zasob(g, b) < DLA_GRACZY + 1

function wypompuj(g: Game, s: StacjaPaliw, od: Building, sztuk: number): void {
  let brak = sztuk
  for (const b of [od, ...s.stanowiska]) {
    if (brak <= 0) break
    const bylo = b.stock.paliwo ?? 0
    brak -= zabierz(g, b, 'paliwo', Math.min(brak, bylo), 'sasiad')
    if (bylo >= 1 && (b.stock.paliwo ?? 0) < 1) pokaz(g, b)
  }
}

/** Dostawa trafia do jednego stanowiska, a pod ziemią spływa do wspólnego zbiornika */
function wyrownaj(g: Game, s: StacjaPaliw): void {
  for (const b of s.stanowiska) {
    // Z dystrybutora nikt paliwa nie wynosi, więc znaki przewozu już się nie przydadzą
    delete b.zaplacone
    delete b.zaliczone
    delete b.naBudowe
    delete b.naZaklady
  }
  if (s.stanowiska.length < 2) return
  const poziom = wZbiorniku(s) / s.miejsce
  for (const b of s.stanowiska) {
    const ma = poziom * placOf(czynny(b))
    if (Math.abs(ma - (b.stock.paliwo ?? 0)) < 0.01) continue
    b.stock.paliwo = ma
    g.world.touch('budynek', b)
  }
}

// --- Tankowanie ---

export interface Nalane {
  /** Jaka część baku naprawdę wpłynie */
  part: number
  /** Ile ten bak kosztuje kierowcę i ile z tego dostaje właściciel stanowiska */
  cena: number
  zysk: number
  /** Zbiornik się skończył i więcej już nie poleci */
  koniec: boolean
}

/**
 * Nalewa z tego stanowiska kawałek baku. `bak` to, co w nim już jest, a `koszt` mówi, ile złotych bez prowizji jest warta podana
 * część baku. Ze swojego zbiornika tankuje się za darmo, bo paliwo jest już zapłacone. Na cudzej stacji właściciel dostaje całą
 * cenę. Prąd i wodór nie mają zbiornika: tam dalej zarabia się samą prowizję.
 */
export function nalej(
  g: Game,
  b: Building,
  kto: number,
  bak: number,
  part: number,
  koszt: (part: number) => number,
  margin: number,
  stac: (cena: number) => boolean
): Nalane | 'brak-pieniedzy' {
  const s = nalewa(b) ? stacjaOf(g, b) : undefined
  const baza = koszt(part)
  if (!s) {
    const cena = baza * (1 + margin)
    return stac(cena) ? {part, cena, zysk: cena - baza, koniec: false} : 'brak-pieniedzy'
  }
  const trzeba = sztukZa(baza)
  const jest = wZbiorniku(s)
  let wlane = trzeba > 0 ? Math.min(1, jest / trzeba) : 1
  // Gmina ma w zbiorniku dno, a pod dnem jeszcze trochę: do ćwiartki baku doleje zawsze
  const zGminy = b.owner === null ? Math.max(0, Math.min(part, Z_GMINY - bak)) / Math.max(part, 1e-9) : 0
  wlane = Math.max(wlane, zGminy)
  const cena = b.owner === kto ? 0 : baza * wlane * (1 + margin)
  if (!stac(cena)) return 'brak-pieniedzy'
  wypompuj(g, s, b, Math.min(jest, trzeba * wlane))
  return {part: part * wlane, cena, zysk: cena, koniec: wlane < 1}
}

/** Czy to stanowisko naleje choć trochę komuś, kto ma w baku tyle; null, gdy tak, a inaczej powód */
export function czemuSucho(g: Game, b: Building, bak: number): string | null {
  if (!nalewa(b) || zasob(g, b) >= 0.05) return null
  if (b.owner !== null) return 'Zbiornik jest pusty. Ktoś musi tu najpierw dowieźć paliwo.'
  return bak < Z_GMINY - 0.01 ? null : 'Zbiornik gminy jest pusty. Dolewa z niego tylko do ćwiartki baku.'
}
export const SUCHO = 'Zbiornik się skończył. Więcej nie poleci, dopóki ktoś nie dowiezie paliwa.'

// --- Zbiorniki na początek ---

/** Nowa stacja: kierownik przywiózł parę kanistrów własnym autem */
export function naOtwarcie(b: Building): void {
  if (nalewa(b)) b.stock.paliwo = Math.max(b.stock.paliwo ?? 0, NA_START)
}

const ZALANE = 'paliwo-w-zbiornikach'
/** Świat sprzed zbiorników: każda stacja dostaje pełny, żeby po aktualizacji nikt nie został na lodzie. Raz w życiu świata. */
export function zalejStacje(g: Game): void {
  if (g.world.noted(ZALANE, false)) return
  g.world.note(ZALANE, true)
  const czyje = new Map<number, number>()
  for (const b of g.world.buildings.values()) {
    if (!gotowy(b) || !nalewa(b) || b.stock.paliwo) continue
    b.stock.paliwo = placOf(czynny(b))
    g.world.touch('budynek', b)
    if (b.owner !== null) czyje.set(b.owner, (czyje.get(b.owner) ?? 0) + 1)
  }
  for (const [id, n] of czyje) {
    const p = g.world.players.get(id)
    if (p)
      tellLater(
        g,
        p,
        msg(
          'Dystrybutory mają teraz zbiorniki. {n} {n|twoje stanowisko jest pełne|twoje stanowiska są pełne|twoich stanowisk jest pełnych}, a potem paliwo trzeba dowozić.',
          {n}
        )
      )
  }
}

// --- Mieszkańcy ---

/** Auto z miasteczka zajeżdża na stację. Płaci od razu, a ekran pokazuje, jak podjeżdża i odjeżdża. */
function klient(g: Game, s: StacjaPaliw): void {
  const wolne = Math.floor(wZbiorniku(s) - DLA_GRACZY)
  const [od, po] = BIERZE
  const sztuk = Math.min(wolne, od + Math.floor(g.random() * (po - od + 1)))
  const b = s.stanowiska[Math.floor(g.random() * s.stanowiska.length)]!
  if (sztuk < 1 || s.owner === null) return
  const owner = g.world.players.get(s.owner)
  if (!owner) return
  wypompuj(g, s, b, sztuk)
  const zaplata = Math.round(cenaPaliwa(sztuk, b.margin ?? MARGIN))
  g.earn(owner, zaplata, 'sklepy')
  const key = chunkAt(b.x, b.y)
  if (g.watched.has(key))
    g.out.chunk(key, 'efekt', {t: 'tankuje', id: b.id, amount: zaplata, player: owner.id, los: Math.floor(g.random() * 1e6)})
}

/** Ile aut na minutę ta stacja w ogóle obsłuży i jak chętnie się na nią zajeżdża */
const przepustowosc = (s: StacjaPaliw): number => s.stanowiska.reduce((sum, b) => sum + NA_STANOWISKO * (czynny(b).fast ?? 1), 0)
const ochota = (s: StacjaPaliw): number => s.stanowiska.reduce((sum, b) => sum + chec(b.margin), 0) / s.stanowiska.length

/** Co sekundę: kto z mieszkańców zajechał zatankować. Na stacji bez paliwa nikt się nawet nie zatrzyma. */
function mieszkancy(g: Game, stacje: readonly StacjaPaliw[], dt: number): void {
  const miasta = new Map<Town | null, StacjaPaliw[]>()
  for (const s of stacje) {
    if (s.owner === null || wZbiorniku(s) < DLA_GRACZY + 1) continue
    const [b] = s.stanowiska
    const town = b!.town === null ? null : (g.world.towns.get(b!.town) ?? null)
    const list = miasta.get(town)
    if (list) list.push(s)
    else miasta.set(town, [s])
  }
  for (const [town, list] of miasta) {
    const razem = list.reduce((sum, s) => sum + przepustowosc(s) * ochota(s), 0)
    for (const s of list) {
      const owner = g.world.players.get(s.owner!)
      if (!owner) continue
      const ochotnych = ochota(s)
      const sam = s.stanowiska.some(b => buildingType(b.type).naMorzu) ? NA_MORZU : PRZEJEZDNYCH
      // W miasteczku stacje dzielą się kierowcami, a za miastem każda ma swoich przejezdnych
      const naMinute = town
        ? Math.min(przepustowosc(s), (klientow(town.population) * przepustowosc(s) * ochotnych) / Math.max(razem, 1e-9)) *
          Math.min(1, ochotnych)
        : sam * ochotnych
      if (g.random() < ((naMinute * nadzor(g, owner)) / 60) * dt) klient(g, s)
    }
  }
}

// --- Co widać ---

/** Na tyle części dzieli się zbiornik na ekranie: tyle wystarczy, żeby tabliczka i panel mówiły prawdę */
const STOPNI = 10
const pokazane = new WeakMap<Building, string>()

function pokaz(g: Game, b: Building): void {
  const jest = b.stock.paliwo ?? 0
  const stan = jest < 1 ? 'pusto' : String(Math.ceil((jest / placOf(czynny(b))) * STOPNI))
  const bylo = pokazane.get(b)
  if (bylo === stan) return
  pokazane.set(b, stan)
  const key = chunkAt(b.x, b.y)
  if (bylo !== undefined && g.watched.has(key)) g.out.chunk(key, 'zbiornik', b.id, Math.round(jest * 10) / 10)
}

/** Co sekundę, zaraz po dostawach */
export function stepPaliwo(g: Game, dt: number): void {
  const {stacje} = spisOf(g)
  for (const s of stacje) wyrownaj(g, s)
  mieszkancy(g, stacje, dt)
  for (const s of stacje) for (const b of s.stanowiska) pokaz(g, b)
}
