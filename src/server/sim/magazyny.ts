import {czynny} from '../../shared/budowy.ts'
import {GOODS, type Goods} from '../../shared/catalog/types.ts'
import {distance} from '../../shared/geo.ts'
import {TRADERS} from '../../shared/handel.ts'
import {type Msg, msg} from '../../shared/i18n/tlumacz.ts'
import {limitOf, PODRECZNY, zapasOf} from '../../shared/surowce.ts'
import {tellLater} from '../do/ziemia.ts'
import type {Game} from '../game.ts'
import type {Building, Player, Station} from '../types.ts'
import type {Klasa} from './odbiorcy.ts'
import type {Wezel} from './wezel.ts'

/** Magazyny i rampy: jedyne miejsce, które zmienia ich zawartość. Zasady w docs/SUROWCE.md. */

export const czyMagazyn = (b: Building): boolean => !!czynny(b).magazyn

export const magazynyGracza = (g: Game, owner: number): Building[] =>
  [...(g.world.estates.get(owner) ?? [])].map(id => g.world.buildings.get(id)!).filter(czyMagazyn)

/** Ile jeszcze przyjmie, razem z limitem właściciela */
export const wolne = (b: Building, goods: Goods): number =>
  Math.max(0, limitOf(czynny(b), goods, b.ustaw?.[goods]) - (b.stock[goods] ?? 0))

export const zapasMagazynu = (b: Building, goods: Goods): number => zapasOf(czynny(b), goods, b.ustaw?.[goods])
/** Ile brakuje do zapasu, którego magazyn pilnuje na budowy */
export const brakZapasu = (b: Building, goods: Goods): number => Math.max(0, zapasMagazynu(b, goods) - (b.stock[goods] ?? 0))

/**
 * Ile sztuk leży tu na budowy: przyjechały z hurtowni albo ze starego składu. Miejscowość płaci za wyrób tym więcej, im dalej
 * go wieziono, więc bez tego opłacałoby się kupować maszyny w hurtowni i wozić je pociągiem, zamiast cokolwiek produkować.
 */
export const naBudowe = (b: Building, goods: Goods): number => Math.min(b.naBudowe?.[goods] ?? 0, b.stock[goods] ?? 0)

function zapiszNaBudowe(b: Building, goods: Goods, n: number): void {
  const {[goods]: _, ...reszta} = b.naBudowe ?? {}
  const nowe = n >= 0.01 ? {...reszta, [goods]: n} : reszta
  if (Object.keys(nowe).length) b.naBudowe = nowe
  else delete b.naBudowe
}

/** Dokłada, ile się zmieści, i oddaje, ile przyjął; `budowlane` to sztuki, które nie idą na sprzedaż */
export function doloz(g: Game, b: Building, goods: Goods, n: number, budowlane = 0): number {
  const moved = Math.min(n, wolne(b, goods))
  if (moved <= 0) return 0
  if (budowlane > 0) zapiszNaBudowe(b, goods, naBudowe(b, goods) + Math.min(budowlane, moved))
  b.stock[goods] = (b.stock[goods] ?? 0) + moved
  g.world.touch('budynek', b)
  return moved
}

/** Zabiera, ile jest, i oddaje, ile zabrał. Budowa i zakład biorą najpierw to, co na nie czekało, a pojazd na sprzedaż tylko resztę. */
export function zabierz(g: Game, b: Building, goods: Goods, n: number, klasa: Klasa = 'zaklad'): number {
  const moved = Math.min(n, b.stock[goods] ?? 0)
  if (moved <= 0) return 0
  const czekalo = naBudowe(b, goods)
  b.stock[goods]! -= moved
  if (czekalo) zapiszNaBudowe(b, goods, klasa === 'zaklad' ? czekalo - moved : Math.min(czekalo, b.stock[goods]!))
  if (b.stock[goods]! <= 0) delete b.stock[goods]
  g.world.touch('budynek', b)
  return moved
}

/** Wszystko, z czego gracz może budować: skład podręczny i magazyny */
export const razemMa = (g: Game, p: Player, goods: Goods): number =>
  (p.depot[goods] ?? 0) + magazynyGracza(g, p.id).reduce((sum, b) => sum + (b.stock[goods] ?? 0), 0)

/** Zużywa towar gracza: najpierw to, co jest pod ręką, potem z magazynów od najbliższego. Czy starczy, mówi wcześniej `razemMa`. */
export function zuzyj(g: Game, p: Player, goods: Goods, n: number, przy: {x: number; y: number}): void {
  const reka = Math.min(n, p.depot[goods] ?? 0)
  if (reka > 0) {
    p.depot[goods]! -= reka
    if (p.depot[goods]! <= 0) delete p.depot[goods]
  }
  const far = (b: Building): number => distance(b.x, b.y, przy.x, przy.y)
  let brak = n - reka
  for (const b of magazynyGracza(g, p.id).sort((a, b) => far(a) - far(b))) brak -= zabierz(g, b, goods, brak)
}

// --- Tempo ---

/** Przez bramę magazynu przechodzi najwyżej `tempo` sztuk na sekundę, obojętnie czy z pociągu, z placu, czy na rampę */
const bramy = new WeakMap<Building, {at: number; sztuk: number}>()
/** Tyle sekund postoju nadrabia brama naraz */
const NADRABIA_S = 2

/** Ile z `n` sztuk zmieści się teraz w bramie; policzone sztuki trzeba od razu przenieść */
export function przezBrame(g: Game, b: Building, n: number): number {
  const {tempo} = czynny(b).magazyn!
  const most = tempo * NADRABIA_S
  const brama = bramy.get(b) ?? {at: g.time, sztuk: most}
  const sztuk = Math.min(most, brama.sztuk + (tempo * (g.time - brama.at)) / 1000)
  const ile = Math.max(0, Math.min(Math.floor(n), Math.floor(sztuk)))
  bramy.set(b, {at: g.time, sztuk: sztuk - ile})
  return ile
}

// --- Rampa ---

export const wolneNaRampie = ({s, rampa}: Wezel, goods: Goods): number => Math.max(0, Math.floor(rampa.miejsce - (s.cargo[goods] ?? 0)))

/** `droga` to pola, które towar ma już za sobą, gdy tylko się tu przesiada: zapłata na końcu liczy się za całą */
export function naRampe(g: Game, s: Station, goods: Goods, n: number, droga = 0): void {
  if (n <= 0) return
  const lezy = s.cargo[goods] ?? 0
  const srednio = ((s.droga?.[goods] ?? 0) * lezy + droga * n) / (lezy + n)
  s.cargo[goods] = lezy + n
  if (srednio >= 1) s.droga = {...s.droga, [goods]: Math.round(srednio)}
  else if (s.droga) delete s.droga[goods]
  g.stationsChanged.add(s)
  g.world.touch('stacja', s)
}

export function zRampy(g: Game, s: Station, goods: Goods, n: number): number {
  const ile = Math.min(Math.floor(n), Math.floor(s.cargo[goods] ?? 0))
  if (ile <= 0) return 0
  s.cargo[goods]! -= ile
  // Ułamek sztuki po dawnych stertach nikomu się nie przyda
  if (s.cargo[goods]! < 1) {
    delete s.cargo[goods]
    if (s.droga) delete s.droga[goods]
  }
  g.stationsChanged.add(s)
  g.world.touch('stacja', s)
  return ile
}

// --- Gdy towar nie ma gdzie leżeć ---

/** Skup bierze wszystko za pół ceny: to ostatnia deska ratunku, a nie interes */
const SKUP = 0.5

export interface Odlozone {
  /** Ile trafiło do magazynów, do składu podręcznego i do skupu */
  magazyn: number
  podreczny: number
  skup: number
  kwota: number
}

/**
 * Odkłada towar, który stracił swoje miejsce: ze zburzonego magazynu, sprzedanego wagonu albo spóźnionej dostawy.
 * Najpierw magazyny od najbliższego, potem skład podręczny, a resztę bierze skup, więc nic nie ginie.
 */
export function odloz(
  g: Game,
  p: Player,
  goods: Goods,
  n: number,
  przy: {x: number; y: number},
  bez?: Building,
  budowlane = 0
): Odlozone {
  const out: Odlozone = {magazyn: 0, podreczny: 0, skup: 0, kwota: 0}
  const far = (b: Building): number => distance(b.x, b.y, przy.x, przy.y)
  for (const b of magazynyGracza(g, p.id).sort((a, b) => far(a) - far(b)))
    if (b !== bez) out.magazyn += doloz(g, b, goods, n - out.magazyn, budowlane - out.magazyn)
  let zostalo = n - out.magazyn
  out.podreczny = Math.min(zostalo, Math.max(0, PODRECZNY - (p.depot[goods] ?? 0)))
  if (out.podreczny > 0) {
    p.depot[goods] = (p.depot[goods] ?? 0) + out.podreczny
    g.tell(p, {depot: p.depot})
    g.world.touch('gracz', p)
  }
  zostalo -= out.podreczny
  if (zostalo < 1) return out
  out.skup = Math.floor(zostalo)
  out.kwota = Math.round(out.skup * GOODS[goods].price * SKUP)
  g.earn(p, out.kwota, 'towary')
  return out
}

/** Co się stało z odłożonym towarem, jednym zdaniem do dymka; `co` to nazwa towaru albo miejsca, z którego zniknął */
export function gdziePoszlo(co: Msg, {magazyn, podreczny, skup, kwota}: Odlozone): Msg {
  if (skup) return msg('{co}: na {n} szt. nie ma już miejsca, więc kupił je skup za {kwota:zl}.', {co, n: skup, kwota})
  return magazyn >= podreczny
    ? msg('{co}, {n} szt.: czeka w magazynie.', {co, n: magazyn + podreczny})
    : msg('{co}, {n} szt.: czeka w składzie podręcznym.', {co, n: magazyn + podreczny})
}

/** Towar ze zburzonego budynku wraca do właściciela, obojętnie kto burzył. Woła się po zdjęciu budynku z mapy. */
export function ocalStan(g: Game, b: Building): void {
  const p = b.owner === null ? undefined : g.world.players.get(b.owner)
  // Na straganie leży towar okolicznych, a nie gracza
  if (!p || TRADERS[b.type]) return
  const razem: Odlozone = {magazyn: 0, podreczny: 0, skup: 0, kwota: 0}
  for (const [goods, n] of Object.entries(b.stock) as [Goods, number][]) {
    if (n < 1) continue
    const one = odloz(g, p, goods, Math.floor(n), b, b, naBudowe(b, goods))
    for (const k of Object.keys(razem) as (keyof Odlozone)[]) razem[k] += one[k]
  }
  b.stock = {}
  delete b.naBudowe
  if (razem.magazyn + razem.podreczny + razem.skup) tellLater(g, p, gdziePoszlo(msg('Towar z rozbiórki'), razem))
}

/** Nadwyżka z dawnego składu ponad `PODRECZNY` przenosi się do magazynów, gdy tylko jakiś stoi. Prawda, gdy coś przeniosła. */
export function przeniesNadwyzke(g: Game, p: Player): boolean {
  let moved = 0
  let magazyny: Building[] | null = null
  for (const goods of Object.keys(p.depot) as Goods[]) {
    const nadwyzka = (p.depot[goods] ?? 0) - PODRECZNY
    if (nadwyzka <= 0) continue
    // Meblościan był dawnym składem, więc ma pierwszeństwo
    magazyny ??= magazynyGracza(g, p.id).sort((a, b) => Number(b.type === 'magazyn') - Number(a.type === 'magazyn') || a.id - b.id)
    let zostalo = nadwyzka
    // Ze starego składu nic nigdy nie jechało na sprzedaż i tak zostaje
    for (const b of magazyny) zostalo -= doloz(g, b, goods, zostalo, zostalo)
    p.depot[goods]! -= nadwyzka - zostalo
    moved += nadwyzka - zostalo
  }
  if (!moved) return false
  g.tell(p, {depot: p.depot})
  g.world.touch('gracz', p)
  return true
}
