import {GIFTS} from '../../shared/balance.ts'
import {DAY_MS} from '../../shared/climate.ts'
import {ITEMS} from '../../shared/catalog/rzeczy.ts'
import {GOODS, type Goods} from '../../shared/catalog/types.ts'
import {
  type Dar,
  FOTEK_NA_DZIEN,
  FOTEK_OSOBY,
  FOTEK_RAZEM,
  FOTKA_CO_MS,
  FOTKA_MS,
  LIMIT_DNIA,
  naPrezent,
  opisDaru,
  RZECZY_NA_DZIEN,
  SZTUK,
  wartosc
} from '../../shared/dary.ts'
import {type FindId, FINDS} from '../../shared/finds.ts'
import {bagRoom, loadOf} from '../../shared/handel.ts'
import {msg} from '../../shared/i18n/tlumacz.ts'
import type {NowyDar, Sms} from '../../shared/protocol.ts'
import {oczysc} from '../fotki.ts'
import {type Game, refuse} from '../game.ts'
import type {Player} from '../types.ts'
import {trunkNear} from './sklepy.ts'
import {count, hasPhone, keep, mozePisac, pushPhone, wyslano} from './telefon.ts'
import {type Doer, int, text} from './wejscie.ts'
import {tellLater} from './ziemia.ts'

/**
 * Prezenty z telefonu. Rzecz znika nadawcy od razu i czeka w rozmowie, aż druga osoba ją rozpakuje, więc nieobecny
 * niczego nie traci, a w pełnym plecaku nic nie przepada.
 */

/** Dokłada zawartość prezentu do kieszeni; kto pyta o miejsce w plecaku, robi to wcześniej */
export function wloz(p: Player, dar: Dar): void {
  if (dar.t === 'pieniadze') p.money += dar.ile
  else if (dar.t === 'znalezisko') p.pocket[dar.co] = (p.pocket[dar.co] ?? 0) + 1
  else if (dar.t === 'rzecz') p.items[dar.co] = (p.items[dar.co] ?? 0) + 1
  else if (dar.t === 'towar') p.bag[dar.co] = (p.bag[dar.co] ?? 0) + dar.ile
}

function oddajDo(g: Game, p: Player, dar: Dar): void {
  // Pieniądze idą przez księgę, żeby panel finansów wiedział, skąd się wzięły
  if (dar.t === 'pieniadze') return g.earn(p, dar.ile, 'inne')
  wloz(p, dar)
  g.tell(p, {pocket: p.pocket, items: p.items, bag: p.bag})
  g.world.touch('gracz', p)
}

/** Rozmowa znika, a w niej nierozpakowane prezenty: wracają do tego, kto je wysłał */
export function zwrocDary(g: Game, sms: readonly Sms[], nadawca: Player): void {
  for (const s of sms) samSieRozpakuj(g, nadawca, s)
}

/** Prezent, którego nikt nie rozpakował, a rozmowa już się na nim nie mieści, wchodzi do kieszeni sam */
export function samSieRozpakuj(g: Game, p: Player, s: Sms): void {
  if (s.mine || !s.czeka || !s.dar) return
  // Znak znika od razu, żeby tej samej paczki nikt nie oddał drugi raz
  delete s.czeka
  oddajDo(g, p, s.dar)
}

const zabierz = (skad: Partial<Record<string, number>>, co: string, n: number): void => {
  skad[co]! -= n
  if (!skad[co]) delete skad[co]
}

/** Sprawdza, czy prezent istnieje i czy wolno go dać. Niczego jeszcze nie zabiera. */
function przygotuj(p: Player, co: Partial<Record<'money' | 'find' | 'item' | 'goods' | 'n', unknown>>): Dar {
  if (co.money !== undefined) {
    const ile = int(co.money)
    if (!GIFTS.includes(ile)) refuse('Taka suma nie wchodzi w grę')
    if (p.money < ile) refuse(msg('Brakuje {ile:zl}', {ile: ile - p.money}))
    return {t: 'pieniadze', ile}
  }
  if (co.find !== undefined) {
    const find = text(co.find) as FindId
    return Object.hasOwn(FINDS, find) && p.pocket[find] ? {t: 'znalezisko', co: find} : refuse('Tego nie masz w kieszeni')
  }
  if (co.item !== undefined) {
    const id = text(co.item)
    if (!Object.hasOwn(p.items, id) || !p.items[id]) refuse('Tego nie masz')
    return naPrezent(ITEMS.get(id)) ? {t: 'rzecz', co: id} : refuse('To nie zmieści się w paczce. Wysyła się jedzenie i drobiazgi.')
  }
  const goods = text(co.goods) as Goods
  const n = int(co.n ?? 1)
  if (!Object.hasOwn(GOODS, goods)) refuse('Nie ma takiego towaru')
  if (n < 1 || n > SZTUK) refuse(msg('Do paczki wchodzi {n} {n|sztuka|sztuki|sztuk}', {n: SZTUK}))
  return (p.bag[goods] ?? 0) >= n ? {t: 'towar', co: goods, ile: n} : refuse('Tyle nie masz')
}

/** Limit liczy się na dobę w grze i na osobę, która daje; ten sam co przy prezencie z ręki do ręki */
function dzisiaj(g: Game, p: Player): Player['gave'] {
  const day = Math.floor(g.time / DAY_MS)
  if (p.gave.day !== day) p.gave = {day, sum: 0}
  return p.gave
}

function podaruj(g: Game, p: Player, to: number, co: NowyDar): void {
  const other = mozePisac(g, p, to)
  if (typeof co !== 'object' || co === null) return refuse('Pusta paczka')
  if (!hasPhone(other)) refuse('Ta osoba nie ma telefonu, więc nie odbierze prezentu')
  const gave = dzisiaj(g, p)
  let dar: Dar
  if ('photo' in co) {
    const obraz = oczysc(co.photo) ?? refuse('To nie wygląda na zdjęcie')
    if ((gave.fotki ?? 0) >= FOTEK_NA_DZIEN) refuse('Na dziś koniec kliszy')
    if (!g.ready(p, 'fotka', FOTKA_CO_MS)) refuse('Klisza się przewija')
    wyslano(g, p)
    gave.fotki = (gave.fotki ?? 0) + 1
    dar = {t: 'zdjecie', id: g.world.newId()}
    g.world.store.dodajFotke({id: dar.id, od: p.id, at: g.time, data: obraz}, {osoby: FOTEK_OSOBY, razem: FOTEK_RAZEM, ms: FOTKA_MS})
  } else {
    dar = przygotuj(p, co)
    const ile = wartosc(dar)
    if (gave.sum + ile > LIMIT_DNIA) refuse(msg('Na dziś koniec hojności. Dziennie daje się najwyżej {ile:zl}.', {ile: LIMIT_DNIA}))
    if (dar.t !== 'pieniadze' && (gave.rzeczy ?? 0) >= RZECZY_NA_DZIEN) refuse('Na dziś koniec hojności')
    wyslano(g, p)
    gave.sum += ile
    if (dar.t === 'pieniadze') g.charge(p, dar.ile, 'inne')
    else {
      gave.rzeczy = (gave.rzeczy ?? 0) + 1
      if (dar.t === 'znalezisko') zabierz(p.pocket, dar.co, 1)
      else if (dar.t === 'rzecz') {
        zabierz(p.items, dar.co, 1)
        // Nie da się dalej chwalić czymś, co jedzie już do kogoś innego
        if (p.show === dar.co && !p.items[dar.co]) {
          p.show = null
          g.showPlayer(p)
        }
      } else if (dar.t === 'towar') zabierz(p.bag, dar.co, dar.ile)
      g.tell(p, {pocket: p.pocket, items: p.items, bag: p.bag, show: p.show})
    }
    g.bump(p, 'prezenty')
    g.experience(p, 3, 'przygody')
  }
  const czeka = dar.t !== 'zdjecie' && {czeka: true as const}
  keep(g, p, {with: to, mine: true, text: '', at: g.time, dar, ...czeka})
  const sms: Sms = {with: p.id, mine: false, text: '', at: g.time, dar, ...czeka, fresh: true}
  keep(g, other, sms)
  g.world.touch('gracz', p)
  if (g.isOnline(to)) g.out.player(to, 'sms', sms, p.name)
  else if (czeka) tellLater(g, other, msg('Prezent od {imie} czeka w telefonie: {co}', {imie: p.name, co: opisDaru(dar)}))
  pushPhone(g, p)
  count(g, other)
  pushPhone(g, other)
}

function rozpakuj(g: Game, p: Player, from: number, at: number): void {
  const s = p.sms.find(one => one.with === from && one.at === at && !one.mine && one.czeka)
  if (!s?.dar) return refuse('Ta paczka jest już pusta')
  if (s.dar.t === 'towar') {
    const free = bagRoom(p.items, trunkNear(g, p)) - loadOf(p.bag)
    if (s.dar.ile > free) refuse('Plecak pełny. Paczka poczeka, aż zrobisz miejsce.')
  }
  delete s.czeka
  oddajDo(g, p, s.dar)
  const od = g.world.players.get(from)
  const kopia = od?.sms.find(one => one.with === p.id && one.at === at && one.mine && one.czeka)
  if (od && kopia) {
    delete kopia.czeka
    g.world.touch('gracz', od)
    pushPhone(g, od)
    if (g.isOnline(from)) g.toast(od, msg('{imie} rozpakowuje prezent: {co}', {imie: p.name, co: opisDaru(s.dar)}), 'dobrze')
  }
  pushPhone(g, p)
}

/** Obrazek dostaje tylko ten, kto ma go w swojej rozmowie; null, gdy zdążył wyblaknąć */
const fotka = (g: Game, p: Player, id: number): Uint8Array | null =>
  p.sms.some(s => s.dar?.t === 'zdjecie' && s.dar.id === id) ? g.world.store.fotka(id) : refuse('Nie ma takiego zdjęcia')

export const doDary: Doer = (g, p, a) => {
  switch (a.t) {
    case 'podaruj':
      podaruj(g, p, int(a.to), a.dar)
      return {ok: true}
    case 'rozpakuj':
      rozpakuj(g, p, int(a.from), typeof a.at === 'number' ? a.at : 0)
      return {ok: true}
    case 'fotka':
      return {ok: true, fotka: fotka(g, p, int(a.id))}
    default:
      return undefined
  }
}
