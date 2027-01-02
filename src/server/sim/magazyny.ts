import {czynny} from '../../shared/budowy.ts'
import {GOODS, type Goods} from '../../shared/catalog/types.ts'
import {distance} from '../../shared/geo.ts'
import {TRADERS} from '../../shared/handel.ts'
import {type Msg, msg} from '../../shared/i18n/tlumacz.ts'
import {bierzeTowar, limitOf, PODRECZNY, type Przewiezione, type Znaki, zapasOf} from '../../shared/surowce.ts'
import {tellLater} from '../do/ziemia.ts'
import type {Game} from '../game.ts'
import type {Building, Player, Station} from '../types.ts'
import type {Odbiorca} from './odbiorcy.ts'
import type {Wezel} from './wezel.ts'

/** Magazyny i rampy: jedyne miejsce, które zmienia ich zawartość. Zasady w docs/SUROWCE.md. */

export const czyMagazyn = (b: Building): boolean => !!czynny(b).magazyn

export const magazynyGracza = (g: Game, owner: number): Building[] =>
  [...(g.world.estates.get(owner) ?? [])].map(id => g.world.buildings.get(id)!).filter(czyMagazyn)

/** Ile jeszcze przyjmie, razem z limitem właściciela */
export const wolne = (b: Building, goods: Goods): number => Math.max(0, limitOf(czynny(b), goods, b.ustaw?.[goods]) - (b.stock[goods] ?? 0))

export const zapasMagazynu = (b: Building, goods: Goods): number => zapasOf(czynny(b), goods, b.ustaw?.[goods])

// --- Znaki ---

const PRZEWIEZIONE = ['zaplacone', 'zaliczone'] as const
const ZNAKI = ['naBudowe', 'naZaklady', ...PRZEWIEZIONE] as const
const znak = (b: Building, co: keyof Znaki, goods: Goods): number => Math.min(b[co]?.[goods] ?? 0, b.stock[goods] ?? 0)

/**
 * Ile sztuk leży tu ze starego składu albo z dawnych dostaw. Miejscowość płaci za wyrób tym więcej, im dalej go wieziono,
 * więc nie jadą na sprzedaż, ale budować z nich wolno.
 */
export const naBudowe = (b: Building, goods: Goods): number => znak(b, 'naBudowe', goods)
/** Ile sztuk przywiozła hurtownia: czekają na zakład obok i nikomu innemu się ich nie wyda */
export const naZaklady = (b: Building, goods: Goods): number => znak(b, 'naZaklady', goods)
/** Ile całych sztuk właściciel może stąd wziąć na budowę albo na statek */
export const naszych = (b: Building, goods: Goods): number => Math.max(0, Math.floor((b.stock[goods] ?? 0) - naZaklady(b, goods)))

/** Ile brakuje do zapasu, którego magazyn pilnuje na budowy. Towar dla zakładów się do niego nie liczy, bo nikt z niego nie zbuduje. */
export const brakZapasu = (b: Building, goods: Goods): number =>
  Math.max(0, Math.min(wolne(b, goods), zapasMagazynu(b, goods) - (b.stock[goods] ?? 0) + naZaklady(b, goods)))

function zapiszZnak(b: Building, co: keyof Znaki, goods: Goods, n: number): void {
  const {[goods]: _, ...reszta} = b[co] ?? {}
  const nowe = n >= 0.01 ? {...reszta, [goods]: n} : reszta
  if (Object.keys(nowe).length) b[co] = nowe
  else delete b[co]
}

/** Dzieli znaki partii między pierwsze `n` sztuk a resztę. Pierwsze idą te z hurtowni, bo reszta bywa odkładana tam, gdzie znaków nie ma. */
export function podziel({naBudowe: budowlane = 0, naZaklady: hurtowe = 0, ...reszta}: Znaki, n: number): [Znaki, Znaki] {
  const h = Math.min(hurtowe, n)
  const b = Math.min(budowlane, n - h)
  return [
    {naBudowe: b, naZaklady: h, ...przewiezione(reszta, ile => Math.min(ile, n))},
    {naBudowe: budowlane - b, naZaklady: hurtowe - h, ...przewiezione(reszta, ile => ile - n)}
  ]
}

/** Same znaki tego, co już było, przeliczone jedną funkcją; zerowych nie ma wcale */
export function przewiezione(znaki: Przewiezione, licz: (ile: number, co: keyof Przewiezione) => number = ile => ile): Przewiezione {
  const out: Przewiezione = {}
  for (const co of PRZEWIEZIONE) {
    const n = licz(znaki[co] ?? 0, co)
    if (n > 0) out[co] = n
  }
  return out
}

/**
 * Jakie znaki ma `n` sztuk zabranych ze sterty. Zakład bierze najpierw opłacone, bo to na niego czekają, a każdy inny najpierw
 * te bez znaków.
 */
export const zeSterty = (znaki: Przewiezione, lezy: number, n: number, zaklad = false): Przewiezione =>
  przewiezione(znaki, (ile, co) => Math.min(ile, zaklad && co === 'zaplacone' ? n : Math.max(0, n - Math.max(0, lezy - ile))))

const przewiezioneTu = (b: Building, goods: Goods): Przewiezione => przewiezione({}, (_, co) => znak(b, co, goods))

/** Jakie znaki ma `n` sztuk, które dostanie ten odbiorca: bierze najpierw to, co na niego czekało, a cudze dopiero na końcu */
export function znakiDla(b: Building, goods: Goods, n: number, dla: Odbiorca = 'zaklad'): Znaki {
  const [budowlane, hurtowe] = [naBudowe(b, goods), naZaklady(b, goods)]
  const byly = zeSterty(przewiezioneTu(b, goods), b.stock[goods] ?? 0, n, dla === 'zaklad' || dla === 'sasiad')
  if (!budowlane && !hurtowe) return byly
  if (dla === 'sasiad') return podziel({naBudowe: budowlane, naZaklady: hurtowe, ...byly}, n)[0]
  const luzne = Math.max(0, (b.stock[goods] ?? 0) - budowlane - hurtowe)
  return {
    naBudowe: Math.min(budowlane, dla === 'zaklad' ? n : Math.max(0, n - luzne)),
    naZaklady: Math.min(hurtowe, Math.max(0, n - luzne - budowlane)),
    ...byly
  }
}

// --- Wkładanie i wyjmowanie ---

/** Dokłada, ile się zmieści, i oddaje, ile przyjął. Co się nie zmieściło, ma znaki z `podziel(znaki, przyjęte)[1]`. */
export function doloz(g: Game, b: Building, goods: Goods, n: number, znaki: Znaki = {}): number {
  const moved = Math.min(n, wolne(b, goods))
  if (moved <= 0) return 0
  const [ze] = podziel(znaki, moved)
  for (const co of ZNAKI) if (ze[co]) zapiszZnak(b, co, goods, znak(b, co, goods) + ze[co])
  b.stock[goods] = (b.stock[goods] ?? 0) + moved
  g.world.touch('budynek', b)
  return moved
}

/** Zabiera, ile jest, i oddaje, ile zabrał. Z jakimi znakami, mówi wcześniej `znakiDla`. */
export function zabierz(g: Game, b: Building, goods: Goods, n: number, dla: Odbiorca = 'zaklad'): number {
  const moved = Math.min(n, b.stock[goods] ?? 0)
  if (moved <= 0) return 0
  const ze = znakiDla(b, goods, moved, dla)
  for (const co of ZNAKI) if (ze[co]) zapiszZnak(b, co, goods, znak(b, co, goods) - ze[co])
  b.stock[goods]! -= moved
  if (b.stock[goods]! <= 0) delete b.stock[goods]
  g.world.touch('budynek', b)
  return moved
}

/** Surowiec trafia na plac zakładu. Znak przychodzi razem z nim, żeby nikt nie wyniósł go potem do plecaka. */
export function naPlac(g: Game, z: Building, goods: Goods, n: number, znaki: Znaki = {}): void {
  for (const co of ['naZaklady', ...PRZEWIEZIONE] as const) if (znaki[co]) zapiszZnak(z, co, goods, znak(z, co, goods) + znaki[co])
  z.stock[goods] = (z.stock[goods] ?? 0) + n
  g.world.touch('budynek', z)
}

/** Wszystko, z czego gracz może budować: skład podręczny i magazyny, bez tego, co hurtownia przywiozła dla zakładów */
export const razemMa = (g: Game, p: Player, goods: Goods): number =>
  (p.depot[goods] ?? 0) + magazynyGracza(g, p.id).reduce((sum, b) => sum + naszych(b, goods), 0)

/** Zużywa towar gracza: najpierw to, co jest pod ręką, potem z magazynów od najbliższego. Czy starczy, mówi wcześniej `razemMa`. */
export function zuzyj(g: Game, p: Player, goods: Goods, n: number, przy: {x: number; y: number}): void {
  const reka = Math.min(n, p.depot[goods] ?? 0)
  if (reka > 0) {
    p.depot[goods]! -= reka
    if (p.depot[goods]! <= 0) delete p.depot[goods]
  }
  const far = (b: Building): number => distance(b.x, b.y, przy.x, przy.y)
  let brak = n - reka
  for (const b of magazynyGracza(g, p.id).sort((a, b) => far(a) - far(b))) brak -= zabierz(g, b, goods, Math.min(brak, naszych(b, goods)))
}

// --- Tempo ---

/** Przez bramę magazynu przechodzi najwyżej `tempo` sztuk na sekundę, obojętnie czy z placu, czy na rampę */
const bramy = new WeakMap<Building, {at: number; sztuk: number}>()
/** Tyle sekund postoju nadrabia brama naraz */
const NADRABIA_S = 2

/** Ile sztuk przejdzie teraz przez bramę tego budynku; tam, gdzie magazynu nie ma, nie ma i bramy */
export function wBramie(g: Game, b: Building): number {
  const tempo = czynny(b).magazyn?.tempo
  if (!tempo) return Infinity
  const most = tempo * NADRABIA_S
  const brama = bramy.get(b)
  return brama ? Math.min(most, brama.sztuk + (tempo * (g.time - brama.at)) / 1000) : most
}
/** Liczy sztuki, które właśnie przez nią przechodzą */
export function przezBrame(g: Game, b: Building, n: number): void {
  const sztuk = wBramie(g, b)
  if (sztuk < Infinity) bramy.set(b, {at: g.time, sztuk: sztuk - n})
}

// --- Rampa ---

/** Ile sztuk tragarze i taśmy mogą tu jeszcze położyć */
export const miejsceNaRampie = ({s, rampa}: Wezel, goods: Goods): number => Math.max(0, Math.floor(rampa.miejsce - (s.cargo[goods] ?? 0)))
/** To samo dla pojazdu; towar, który nie może tu przyjechać, nie ma dla niego miejsca, choćby rampa stała pusta */
export const wolneNaRampie = (w: Wezel, goods: Goods): number => (bierzeTowar(w.s, goods) ? miejsceNaRampie(w, goods) : 0)

const naRampieTu = (s: Station, goods: Goods): Przewiezione =>
  przewiezione({zaplacone: s.zaplacone?.[goods] ?? 0, zaliczone: s.zaliczone?.[goods] ?? 0}, ile => Math.min(ile, s.cargo[goods] ?? 0))
function zapiszNaRampie(s: Station, goods: Goods, znaki: Przewiezione): void {
  for (const co of PRZEWIEZIONE) {
    if (!s[co] && !znaki[co]) continue
    const {[goods]: _, ...reszta} = s[co] ?? {}
    const nowe = znaki[co] ? {...reszta, [goods]: znaki[co]} : reszta
    if (Object.keys(nowe).length) s[co] = nowe
    else delete s[co]
  }
}

/** `droga` to pola, które towar ma już za sobą, gdy tylko się tu przesiada: zapłata na końcu liczy się za całą */
export function naRampe(g: Game, s: Station, goods: Goods, n: number, droga = 0, znaki: Przewiezione = {}): void {
  if (n <= 0) return
  const lezy = s.cargo[goods] ?? 0
  const tu = naRampieTu(s, goods)
  zapiszNaRampie(
    s,
    goods,
    przewiezione(tu, (ile, co) => ile + (znaki[co] ?? 0))
  )
  const srednio = ((s.droga?.[goods] ?? 0) * lezy + droga * n) / (lezy + n)
  s.cargo[goods] = lezy + n
  if (srednio >= 1) s.droga = {...s.droga, [goods]: Math.round(srednio)}
  else if (s.droga) delete s.droga[goods]
  g.stationsChanged.add(s)
  g.world.touch('stacja', s)
}

/** Zabiera z rampy, ile jest, i mówi, jakie to ma znaki. `zaklad`, gdy towar idzie stąd prosto do zakładu. */
export function zRampy(g: Game, s: Station, goods: Goods, n: number, zaklad = false): {ile: number; znaki: Przewiezione} {
  const ile = Math.min(Math.floor(n), Math.floor(s.cargo[goods] ?? 0))
  if (ile <= 0) return {ile: 0, znaki: {}}
  const tu = naRampieTu(s, goods)
  const znaki = zeSterty(tu, s.cargo[goods]!, ile, zaklad)
  zapiszNaRampie(
    s,
    goods,
    przewiezione(tu, (jest, co) => jest - (znaki[co] ?? 0))
  )
  s.cargo[goods]! -= ile
  // Ułamek sztuki po dawnych stertach nikomu się nie przyda
  if (s.cargo[goods]! < 1) {
    delete s.cargo[goods]
    if (s.droga) delete s.droga[goods]
    zapiszNaRampie(s, goods, {})
  }
  g.stationsChanged.add(s)
  g.world.touch('stacja', s)
  return {ile, znaki}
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
 * Najpierw magazyny od najbliższego, potem skład podręczny, a resztę bierze skup, więc nic nie ginie. Skład podręczny znaków
 * nie zna, więc towaru dla zakładów nie przyjmuje: inaczej rozbiórka magazynu zamieniałaby hurtownię w materiał na budowy.
 */
export function odloz(
  g: Game,
  p: Player,
  goods: Goods,
  n: number,
  przy: {x: number; y: number},
  bez?: Building,
  znaki: Znaki = {}
): Odlozone {
  const out: Odlozone = {magazyn: 0, podreczny: 0, skup: 0, kwota: 0}
  const far = (b: Building): number => distance(b.x, b.y, przy.x, przy.y)
  let ze = znaki
  for (const b of magazynyGracza(g, p.id).sort((a, b) => far(a) - far(b))) {
    if (b === bez) continue
    const weszlo = doloz(g, b, goods, n - out.magazyn, ze)
    ze = podziel(ze, weszlo)[1]
    out.magazyn += weszlo
  }
  let zostalo = n - out.magazyn
  const reczne = ze.naZaklady ? Math.floor(zostalo - ze.naZaklady) : zostalo
  out.podreczny = Math.max(0, Math.min(reczne, PODRECZNY - (p.depot[goods] ?? 0)))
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
    const one = odloz(g, p, goods, Math.floor(n), b, b, {
      naBudowe: naBudowe(b, goods),
      naZaklady: naZaklady(b, goods),
      ...przewiezioneTu(b, goods)
    })
    for (const k of Object.keys(razem) as (keyof Odlozone)[]) razem[k] += one[k]
  }
  b.stock = {}
  delete b.naBudowe
  delete b.naZaklady
  for (const co of PRZEWIEZIONE) delete b[co]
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
    for (const b of magazyny) zostalo -= doloz(g, b, goods, zostalo, {naBudowe: zostalo})
    p.depot[goods]! -= nadwyzka - zostalo
    moved += nadwyzka - zostalo
  }
  if (!moved) return false
  g.tell(p, {depot: p.depot})
  g.world.touch('gracz', p)
  return true
}
