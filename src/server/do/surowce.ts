import {czynny} from '../../shared/budowy.ts'
import {stopTypeOf} from '../../shared/catalog/przystanki.ts'
import {GOODS, type Goods} from '../../shared/catalog/types.ts'
import {chunkAt, clamp} from '../../shared/geo.ts'
import {bagRoom, loadOf, TRADERS} from '../../shared/handel.ts'
import {msg} from '../../shared/i18n/tlumacz.ts'
import {miejsceNa, type Postoj, rampaOf, type UstawTowar} from '../../shared/surowce.ts'
import {ladunki} from '../../shared/wagony.ts'
import {type Game, refuse} from '../game.ts'
import {stanSurowcow} from '../sim/klopoty.ts'
import {nigdzieNieZostawi, wyladujTeraz} from '../sim/ladunki.ts'
import {czyMagazyn, naBudowe, naszych, zabierz} from '../sim/magazyny.ts'
import {zamowTowar} from '../sim/transporty.ts'
import {zapomnijSieci} from '../sim/wezel.ts'
import type {Player, Train} from '../types.ts'
import {wolno} from '../zgody.ts'
import {ownLine} from './rail.ts'
import {atDoor, theGoods, trunkNear} from './sklepy.ts'
import {amount, type Doer, int} from './wejscie.ts'

/** Najwięcej, ile da się zamówić jedną dostawą: tyle mieści największy magazyn */
const NAJWIECEJ = 20_000

const sztuk = (v: unknown, most: number): number => clamp(Math.floor(typeof v === 'number' && v >= 0 ? v : refuse('Zła liczba')), 0, most)

/** Limit i zapas jednego towaru. Puste ustawienie wraca do domyślnego. */
function ustawTowar(g: Game, p: Player, id: number, goods: Goods, ustaw: UstawTowar | null): void {
  const b = g.world.buildings.get(id)
  if (!b || !czyMagazyn(b)) return refuse('Tego magazynu już nie ma')
  if (b.owner !== p.id) refuse('To nie twój magazyn')
  const miejsce = miejsceNa(czynny(b), goods)
  if (!miejsce) refuse('Ten magazyn takiego towaru nie przyjmuje')
  const nowe: UstawTowar = {
    ...(ustaw?.limit !== undefined && {limit: sztuk(ustaw.limit, miejsce)}),
    ...(ustaw?.zapas !== undefined && {zapas: sztuk(ustaw.zapas, miejsce)})
  }
  const {[goods]: _, ...reszta} = b.ustaw ?? {}
  const wszystkie = Object.keys(nowe).length ? {...reszta, [goods]: nowe} : reszta
  if (Object.keys(wszystkie).length) b.ustaw = wszystkie
  else delete b.ustaw
  g.world.touch('budynek', b)
}

/** Z placu albo z magazynu do plecaka. Cudzego się nie bierze, chyba że właściciel dał zgodę: wtedy za darmo, jak swoje. */
function wez(g: Game, p: Player, id: number, goods: Goods, count: number): number {
  const b = atDoor(g, p, id)
  if (TRADERS[b.type]) refuse('Tu towar kupuje się przy ladzie')
  if (!g.world.industry.has(b.id) && !czyMagazyn(b)) refuse('Tu nie ma czego brać')
  if (!wolno(g, p, b.owner)) refuse('To cudzy towar. Poproś właściciela o zgodę.')
  if ((b.stock[goods] ?? 0) < 1) refuse('Tego tu nie ma')
  const lezy = Math.floor(naszych(b, goods) - naBudowe(b, goods))
  if (lezy < 1) refuse('Ten towar czeka na budowy i zakłady. Do plecaka go nie wydadzą.')
  const free = bagRoom(p.items, trunkNear(g, p)) - loadOf(p.bag)
  if (free < 1) refuse('Plecak pełny')
  const n = Math.min(count, lezy, free)
  zabierz(g, b, goods, n, 'sprzedaz')
  p.bag[goods] = (p.bag[goods] ?? 0) + n
  g.tell(p, {bag: p.bag})
  g.world.touch('gracz', p)
  return n
}

/** Zapisuje ustawienia kursu tak samo dla pociągu, ciężarówki i statku */
function zmienione(g: Game, t: Train): void {
  zapomnijSieci(g)
  const statek = g.world.promy.get(t.id)
  if (statek) return g.world.touch('statek', statek)
  g.trainsChanged.add(t)
  g.world.touch('pociag', t)
}

/** Wiadomość z sieci może zawierać cokolwiek, a tu trafia prosto do zapisu */
function czytajPostoj(v: Postoj | null): Postoj | null {
  if (v === null || typeof v !== 'object') return null
  const towary = (lista: unknown[]): Goods[] => [...new Set(lista.slice(0, Object.keys(GOODS).length).map(theGoods))]
  const out: Postoj = {
    ...(Array.isArray(v.laduj) ? {laduj: towary(v.laduj)} : Array.isArray(v.oprocz) && v.oprocz.length && {oprocz: towary(v.oprocz)}),
    ...(v.nieWyladowuj === true && {nieWyladowuj: true}),
    ...(v.pelny === true && {pelny: true})
  }
  return Object.keys(out).length ? out : null
}

function ustawPostoj(g: Game, p: Player, train: number, station: number, postoj: Postoj | null): void {
  const t = ownLine(g, p, train)
  if (!t.stops.includes(station)) refuse('Tego przystanku nie ma w kursie')
  const {[station]: _, ...reszta} = t.postoje ?? {}
  const wszystkie: Record<number, Postoj> = postoj ? {...reszta, [station]: postoj} : reszta
  if (Object.keys(wszystkie).length) t.postoje = wszystkie
  else delete t.postoje
  zmienione(g, t)
}

/** Których towarów żaden pojazd na przystanku nie zostawi. Zgoda znajomego tu nie wystarczy: od tego zależą wszystkie kursy właściciela. */
function ustawPrzyjmowanie(g: Game, p: Player, id: number, zmien: (stare: readonly Goods[]) => Goods[]): void {
  const s = g.world.stations.get(id) ?? refuse('Nie ma takiego przystanku')
  if (s.owner !== p.id) refuse('To nie twój przystanek')
  if (!rampaOf(stopTypeOf(s))) refuse('Ten przystanek nie ma rampy, więc towaru i tak nie przyjmuje')
  const nowe = zmien(s.nieBierze ?? [])
  if (nowe.length === (s.nieBierze?.length ?? 0)) return
  if (nowe.length) s.nieBierze = nowe
  else delete s.nieBierze
  g.world.odmowyVersion++
  zapomnijSieci(g)
  g.world.touch('stacja', s)
  g.out.chunk(chunkAt(s.x, s.y), 'stacja', g.stationInfo(s))
}

function wyladuj(g: Game, p: Player, train: number): void {
  const t = ownLine(g, p, train)
  const wiezie = t.cars.flatMap(ladunki)
  if (!wiezie.length) refuse('Wagony są puste')
  const zostaje = wiezie.find(l => nigdzieNieZostawi(g, t, l.goods))
  if (t.driver?.kind === 'maszynista' && zostaje && wiezie.every(l => nigdzieNieZostawi(g, t, l.goods)))
    refuse(msg('Żaden przystanek na tej trasie nie przyjmuje: {towar}', {towar: msg(GOODS[zostaje.goods].name)}))
  if (t.driver?.kind === 'maszynista') t.zrzut = true
  else wyladujTeraz(g, t)
  zmienione(g, t)
}

/** Magazyny, zamówione dostawy i to, co pojazdy robią z towarem */
export const doSurowce: Doer = (g, p, a) => {
  switch (a.t) {
    case 'surowce':
      return {ok: true, surowce: stanSurowcow(g, p)}
    case 'ustaw-towar':
      ustawTowar(g, p, int(a.id), theGoods(a.goods), a.ustaw)
      return {ok: true}
    case 'zamow-towar':
      zamowTowar(g, p, {
        do: int(a.do),
        z: a.z === null ? null : int(a.z),
        goods: theGoods(a.goods),
        n: amount(a.n, NAJWIECEJ),
        price: typeof a.price === 'number' ? a.price : refuse('Zła liczba')
      })
      return {ok: true}
    case 'wez-towar': {
      const n = wez(g, p, int(a.id), theGoods(a.goods), amount(a.count))
      if (n < a.count) g.toast(p, msg('Udało się wziąć {n} {n|sztukę|sztuki|sztuk}', {n}))
      return {ok: true}
    }
    case 'ustaw-postoj':
      ustawPostoj(g, p, int(a.train), int(a.station), czytajPostoj(a.postoj))
      return {ok: true}
    case 'przyjmuj-towar': {
      const goods = theGoods(a.goods)
      ustawPrzyjmowanie(g, p, int(a.id), stare => {
        const inne = stare.filter(o => o !== goods)
        return a.tak === false ? [...inne, goods] : inne
      })
      return {ok: true}
    }
    case 'przyjmuj-wszystko':
      ustawPrzyjmowanie(g, p, int(a.id), () => [])
      return {ok: true}
    case 'wyladuj':
      wyladuj(g, p, int(a.train))
      return {ok: true}
    default:
      return undefined
  }
}
