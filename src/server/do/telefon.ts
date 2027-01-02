import {buildingType} from '../../shared/catalog/buildings.ts'
import {ITEMS} from '../../shared/catalog/rzeczy.ts'
import {cleanName} from '../../shared/characters.ts'
import {distance} from '../../shared/geo.ts'
import {MEET_REACH, SMS_A_MINUTE, SMS_ALL, SMS_KEPT, SMS_LENGTH} from '../../shared/handel.ts'
import {msg} from '../../shared/i18n/tlumacz.ts'
import {friendLimit} from '../../shared/limity.ts'
import type {Friend, PhoneState, Sms} from '../../shared/protocol.ts'
import {maBilet} from '../bilet-stan.ts'
import {type Game, refuse} from '../game.ts'
import {addressOf, order, ordersOf, pickUp} from '../sim/kurier.ts'
import type {Player} from '../types.ts'
import {pozwalaja} from '../zgody.ts'
import {samSieRozpakuj, zwrocDary} from './dary.ts'
import {znakOf} from './kompas.ts'
import {amount, type Doer, int, text} from './wejscie.ts'
import {tellLater} from './ziemia.ts'

const MAX_ASKS = 20
const MAX_BLOCKED = 200
/** Tyle własnych budynków pokazuje się jako adres dostawy */
const HOMES = 12

export const hasPhone = (p: Player): boolean => (p.items.telefon ?? 0) > 0
const without = (list: number[], id: number): number[] => list.filter(n => n !== id)

// --- Co widać w telefonie ---

/** `me` to właściciel telefonu; bez niego osoba jest dopiero kimś, kto prosi albo ma zakaz */
function friendOf(g: Game, id: number, me?: Player): Friend[] {
  const p = g.world.players.get(id)
  if (!p) return []
  const online = g.isOnline(id)
  const znak = me && p.friends.includes(me.id) && znakOf(g, id)
  return [
    {
      id,
      name: p.name,
      look: p.look,
      country: p.country ?? '',
      online,
      ...(me && online && {at: {x: p.x, y: p.y}}),
      ...(me && {shelf: Object.keys(p.items).filter(i => ITEMS.get(i)?.show)}),
      ...(znak && {znak}),
      ...(maBilet(g, id) && {bilet: true}),
      ...(me && g.world.zgoda(me.id, id) && {moze: true}),
      ...(me && g.world.zgoda(id, me.id) && {pozwala: true})
    }
  ]
}

/** Przegląd wszystkich budynków świata, więc nie częściej niż co kilkanaście sekund na osobę */
const addresses = new WeakMap<Player, {at: number; ids: number[]}>()
function homesOf(g: Game, p: Player): PhoneState['homes'] {
  let known = addresses.get(p)
  if (!known || g.time - known.at > 15_000) {
    const ids: number[] = []
    for (const b of g.world.buildings.values()) if (b.owner === p.id) ids.push(b.id)
    addresses.set(p, (known = {at: g.time, ids}))
  }
  return known.ids
    .flatMap(id => {
      const b = g.world.buildings.get(id)
      return b?.owner === p.id ? [{id, name: buildingType(b.type).name, b}] : []
    })
    .sort((a, b) => distance(a.b.x, a.b.y, p.x, p.y) - distance(b.b.x, b.b.y, p.x, p.y))
    .slice(0, HOMES)
    .map(({b, ...home}) => ({...home, ...addressOf(g, b)}))
}

function phoneOf(g: Game, p: Player): PhoneState {
  return {
    friends: p.friends.flatMap(id => friendOf(g, id, p)),
    asks: p.asks.flatMap(id => friendOf(g, id)),
    blocked: p.blocked.flatMap(id => friendOf(g, id)),
    sms: p.sms,
    deliveries: ordersOf(g, p).map(({id, item, count, to, arrives, state, x, y}) => {
      const home = g.world.buildings.get(to)
      return {id, item, count, to, toName: home ? buildingType(home.type).name : '', arrives, state, x, y}
    }),
    shops: p.shops.flatMap(id => {
      const b = g.world.buildings.get(id)
      if (!b) return []
      const town = b.town === null ? undefined : g.world.towns.get(b.town)
      const {name} = buildingType(b.type)
      const far = Math.round(distance(b.x, b.y, p.x, p.y))
      return [{id, name: town ? msg('{co}, {miasto}', {co: msg(name), miasto: town.name}) : name, type: b.type, far, x: b.x, y: b.y}]
    }),
    homes: hasPhone(p) ? homesOf(g, p) : []
  }
}

/** Coś się w telefonie zmieniło: nowy znajomy, prośba albo paczka */
export function pushPhone(g: Game, p: Player): void {
  if (!g.isOnline(p.id)) return
  count(g, p)
  g.tell(p, {pozwalaja: pozwalaja(g, p)})
  g.out.player(p.id, 'telefon', phoneOf(g, p))
}

export function count(g: Game, p: Player): void {
  p.unread = p.asks.length + p.sms.filter(s => s.fresh).length
  g.tell(p, {unread: p.unread})
  g.world.touch('gracz', p)
}

// --- Znajomi ---

/** Druga osoba, która stoi obok: numerami nie wymienia się przez płot dwóch krain */
function besides(g: Game, p: Player, id: number): Player {
  const other = g.sessions.get(id)?.player ?? refuse('Nie ma tu tej osoby')
  if (other === p) refuse('Własny numer już znasz')
  if (distance(p.x, p.y, other.x, other.y) > MEET_REACH) refuse('Trzeba się spotkać, podejdź bliżej')
  return other
}

function befriend(g: Game, a: Player, b: Player): void {
  if ([a, b].some(p => p.friends.length >= friendLimit(p.level))) refuse('Książka telefoniczna pękła w szwach')
  for (const [p, other] of [
    [a, b],
    [b, a]
  ] as const) {
    p.friends = [...without(p.friends, other.id), other.id]
    p.asks = without(p.asks, other.id)
    // Usuwanie i dodawanie tej samej osoby nie robi z nikogo duszy towarzystwa
    if (p.friends.length > (p.stats.znajomi ?? 0)) g.bump(p, 'znajomi')
    g.toast(p, msg('{imie}: numer zapisany', {imie: other.name}), 'dobrze')
    pushPhone(g, p)
  }
}

function invite(g: Game, p: Player, id: number): void {
  const other = besides(g, p, id)
  if (p.friends.includes(id)) refuse('Ten numer już masz')
  if (p.asks.includes(id)) return befriend(g, p, other)
  if (!hasPhone(p)) {
    // Zapraszać da się tylko z telefonem, ale druga strona i tak ma wiedzieć, że ktoś chciał
    if (!other.blocked.includes(p.id) && g.ready(p, `chce:${id}`, 60_000))
      g.toast(
        other,
        hasPhone(other)
          ? msg('{imie} chce cię dodać do znajomych, ale nie ma telefonu. Zaproś ze swojego.', {imie: p.name})
          : msg('{imie} chce cię dodać do znajomych. Wystarczy wam jeden telefon na dwoje.', {imie: p.name})
      )
    refuse('Najpierw telefon. Mają go w sklepie z elektroniką.')
  }
  if (!g.ready(p, 'zapros', 1500)) return
  // Kto ma zakaz, ten się o nim nie dowie
  if (other.blocked.includes(p.id) || other.asks.includes(p.id)) return
  p.blocked = without(p.blocked, id)
  other.asks = [...other.asks, p.id].slice(-MAX_ASKS)
  g.toast(other, msg('{imie} chce się wymienić numerem', {imie: p.name}))
  pushPhone(g, other)
}

function answer(g: Game, p: Player, id: number, ok: boolean): void {
  if (!p.asks.includes(id)) refuse('Ta osoba o nic nie prosi')
  if (ok) return befriend(g, p, besides(g, p, id))
  p.asks = without(p.asks, id)
  pushPhone(g, p)
}

/** Zgoda na budowanie u siebie. Cofnięta działa od zaraz, a to, co już stoi, zostaje. */
function consent(g: Game, p: Player, id: number, on: boolean): void {
  const other = g.world.players.get(id)
  if (!other || !p.friends.includes(id)) return refuse('Nie masz tego numeru')
  if (p.zgody.includes(id) === on) return
  p.zgody = on ? [...p.zgody, id] : without(p.zgody, id)
  // Od zgody zależy, czyi tragarze i czyje taśmy mają tu wstęp
  g.world.wezlyVersion++
  g.world.touch('gracz', p)
  pushPhone(g, p)
  pushPhone(g, other)
  // Kto bawi się przełącznikiem, ten nie zasypie nikogo wiadomościami
  if (!g.ready(p, `zgoda:${id}:${on}`, 60_000)) return
  tellLater(
    g,
    other,
    on
      ? msg('{imie} pozwala ci budować u siebie: tory, drogi, przystanki i domy', {imie: p.name})
      : msg('{imie}: koniec budowania u mnie. To, co stoi, zostaje.', {imie: p.name})
  )
}

/** Znajomość kończy się z obu stron, razem z rozmową i zgodą na budowanie */
function forget(g: Game, p: Player, id: number): void {
  const other = g.world.players.get(id)
  p.friends = without(p.friends, id)
  p.zgody = without(p.zgody, id)
  g.world.wezlyVersion++
  if (other) {
    zwrocDary(
      g,
      p.sms.filter(s => s.with === id),
      other
    )
    zwrocDary(
      g,
      other.sms.filter(s => s.with === p.id),
      p
    )
  }
  p.sms = p.sms.filter(s => s.with !== id)
  if (other?.friends.includes(p.id)) {
    other.friends = without(other.friends, p.id)
    other.zgody = without(other.zgody, p.id)
    other.sms = other.sms.filter(s => s.with !== p.id)
    count(g, other)
    pushPhone(g, other)
  }
}

function block(g: Game, p: Player, id: number, on: boolean): void {
  if (id === p.id || !g.world.players.has(id)) refuse('Nie ma takiej osoby')
  if (on) {
    forget(g, p, id)
    p.asks = without(p.asks, id)
    p.blocked = [...without(p.blocked, id), id].slice(-MAX_BLOCKED)
  } else p.blocked = without(p.blocked, id)
  pushPhone(g, p)
}

// --- Wiadomości ---

const sentAt = new WeakMap<Player, number[]>()

export function keep(g: Game, p: Player, sms: Sms): void {
  p.sms.push(sms)
  const wypada: Sms[] = []
  if (p.sms.filter(s => s.with === sms.with).length > SMS_KEPT)
    wypada.push(
      ...p.sms.splice(
        p.sms.findIndex(s => s.with === sms.with),
        1
      )
    )
  if (p.sms.length > SMS_ALL) wypada.push(p.sms.shift()!)
  for (const s of wypada) samSieRozpakuj(g, p, s)
}

/** Znajomy, do którego wolno teraz coś wysłać: zablokowany nie jest już niczyim znajomym */
export function mozePisac(g: Game, p: Player, to: number): Player {
  if (!hasPhone(p)) refuse('Najpierw telefon. Mają go w sklepie z elektroniką.')
  const other = g.world.players.get(to)
  if (!other || !p.friends.includes(to) || other.blocked.includes(p.id)) return refuse('Nie masz tego numeru')
  if (ostatnio(g, p).length >= SMS_A_MINUTE) refuse('Telefon się grzeje. Chwila przerwy.')
  return other
}

const ostatnio = (g: Game, p: Player): number[] => (sentAt.get(p) ?? []).filter(at => g.time - at < 60_000)

/** Wiadomości i prezenty mają wspólny limit na minutę */
export function wyslano(g: Game, p: Player): void {
  sentAt.set(p, [...ostatnio(g, p), g.time])
}

function write(g: Game, p: Player, to: number, raw: string): void {
  const other = mozePisac(g, p, to)
  const clean = cleanName(raw, '', SMS_LENGTH)
  if (!clean) refuse('Pusta wiadomość')
  wyslano(g, p)
  keep(g, p, {with: to, mine: true, text: clean, at: g.time})
  const sms: Sms = {with: p.id, mine: false, text: clean, at: g.time, fresh: true}
  keep(g, other, sms)
  g.world.touch('gracz', p)
  count(g, other)
  g.out.player(to, 'sms', sms, p.name)
}

function read(g: Game, p: Player, from: number): void {
  let changed = false
  for (const s of p.sms) {
    if (s.with !== from || !s.fresh) continue
    delete s.fresh
    changed = true
  }
  if (changed) count(g, p)
}

/** Znajomi, wiadomości i zamówienia z dostawą */
export const doPhone: Doer = (g, p, a) => {
  switch (a.t) {
    case 'telefon':
      if (a.read !== undefined) read(g, p, int(a.read))
      return {ok: true, phone: phoneOf(g, p)}
    case 'gdzie-znajomi':
      return {ok: true, friends: p.friends.flatMap(id => friendOf(g, id, p))}
    case 'zapros':
      invite(g, p, int(a.player))
      return {ok: true}
    case 'przyjmij':
      answer(g, p, int(a.player), a.ok === true)
      return {ok: true}
    case 'usun-znajomego':
      forget(g, p, int(a.player))
      pushPhone(g, p)
      return {ok: true}
    case 'zgoda':
      consent(g, p, int(a.player), a.on === true)
      return {ok: true}
    case 'zablokuj':
      block(g, p, int(a.player), a.on === true)
      return {ok: true}
    case 'sms':
      write(g, p, int(a.to), text(a.text))
      return {ok: true}
    case 'zamow':
      return {ok: true, id: order(g, p, int(a.shop), text(a.item), amount(a.count, 20), int(a.to))}
    case 'odbierz':
      pickUp(g, p, int(a.id))
      return {ok: true}
    default:
      return undefined
  }
}
