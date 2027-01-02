import {DEFAULT_LOOK} from '../shared/characters.ts'
import {usunieteStatystyki} from './analityka.ts'
import {forgetBanery} from './banery.ts'
import {forgetBilet} from './bilet.ts'
import {przepiszTydzien} from './cele/tydzien.ts'
import {samSieRozpakuj, zwrocDary} from './do/dary.ts'
import {dropOzdoba} from './do/ozdoby.ts'
import {scrapTrain} from './do/rail.ts'
import {pushPhone} from './do/telefon.ts'
import {electMayor} from './do/town.ts'
import {expire, showParcels} from './do/ziemia.ts'
import type {Game} from './game.ts'
import {accountWith} from './konta.ts'
import {type Kopia, retire} from './laczenie.ts'
import {dropAuto, fleetOf} from './sim/auta.ts'
import {armadaOf, dropStatek} from './sim/statki.ts'
import {przepiszRachunek} from './sim/zywioly.ts'
import {freshHobby, type Player} from './types.ts'
import {ERASED} from './world.ts'
import {closeTill} from './zakupy.ts'

/** Imię, które zostaje w papierach; to samo w każdym języku */
const NOBODY = 'N. N.'

const without = (list: readonly number[], id: number): number[] => list.filter(n => n !== id)

/** Rekordy zostają, ale już niczyje. Najstarsze nie mają numeru gracza, więc poznajemy je po imieniu. */
function forgetRecords(g: Game, p: Player): void {
  for (const note of ['ryby', 'wyscigi']) {
    const records = g.world.noted<Record<string, {name: string; country?: string; by?: number}>>(note, {})
    const mine = Object.values(records).filter(r => (r.by === undefined ? r.name === p.name : r.by === p.id))
    if (!mine.length) continue
    for (const r of mine) {
      r.name = NOBODY
      delete r.country
      delete r.by
    }
    g.world.note(note, records)
  }
}

/**
 * Kasuje konto i wszystko, co mówi o człowieku. Domy, tory i stacje zostają bezimienne, bo jeżdżą po nich cudze pociągi
 * i mieszkają w nich cudzy ludzie, a ziemia pod nimi od razu idzie na sprzedaż. Zakupy za prawdziwe pieniądze zostają
 * jako sam numer: tego wymagają przepisy o rachunkach. `from` to skrót miejsca, z którego przyszła prośba.
 */
export function eraseEverything(g: Game, p: Player, from?: string): void {
  const w = g.world
  const a = accountWith(w, p)
  retire(g, p)
  forgetRecords(g, p)
  przepiszTydzien(w, p.id, null, g.time)
  przepiszRachunek(g, p.id, null)
  forgetBanery(g, p, from)
  forgetBilet(g, p, from)
  // Świeża kopia sprzed połączenia może jeszcze czekać na zapis
  w.save()
  if (a) {
    for (const d of a.devices) w.playersByKey.delete(d.key)
    w.konta.delete(a.id)
    w.forget('konto', a.id)
  }
  for (const k of w.store.all<Kopia>('kopia')) if (k.to.id === p.id || k.from.id === p.id) w.forget('kopia', k.id)

  for (const t of w.taborOf(p.id)) scrapTrain(g, t)
  for (const auto of fleetOf(g).owned.get(p.id) ?? []) dropAuto(g, auto)
  for (const s of armadaOf(g).owned.get(p.id) ?? []) dropStatek(g, s)
  for (const o of w.ozdoby.values()) if (o.owner === p.id) dropOzdoba(g, o)
  for (const t of w.tragarze.values()) if (t.owner === p.id) w.removeTragarze(t)
  // Kto zapłaci po usunięciu postaci, nie ma już komu tego dać, więc kasa odda mu pieniądze. Tak samo po wygranym sporze.
  for (const z of w.zakupy.values()) {
    if (z.player !== p.id || (z.status !== 'czeka' && z.status !== 'spor')) continue
    z.player = 0
    w.touch('zakup', z)
    // Lepiej, żeby już nie zapłacił. Gdy Stripe milczy, zostaje zwrot.
    if (z.status === 'czeka' && z.session) void closeTill(g, z).catch(() => undefined)
  }
  for (const d of w.deliveries.values()) if (d.player === p.id) w.removeDelivery(d)

  // Kwoty zostają w sumach drugiej strony, ale już bez tego, z kim były
  for (const other of w.players.values()) {
    if (other === p || !other.ksiega?.zKim?.[p.id]) continue
    const {[p.id]: _, ...zKim} = other.ksiega.zKim
    other.ksiega = {...other.ksiega, zKim}
    w.touch('gracz', other)
  }

  w.store.fotkiOsoby(p.id, null)
  for (const other of w.players.values()) {
    if (other === p || ![...other.friends, ...other.asks, ...other.blocked, ...other.sms.map(s => s.with)].includes(p.id)) continue
    for (const list of ['friends', 'asks', 'blocked', 'zgody'] as const) other[list] = without(other[list], p.id)
    // Prezenty od usuwanej postaci zostają u obdarowanych, a nierozpakowane przez nią wracają do nadawców
    for (const s of other.sms) if (s.with === p.id) samSieRozpakuj(g, other, s)
    zwrocDary(
      g,
      p.sms.filter(s => s.with === other.id),
      other
    )
    other.sms = other.sms.filter(s => s.with !== p.id)
    if (other.kompas === p.id) other.kompas = null
    w.touch('gracz', other)
    pushPhone(g, other)
  }

  if (w.playersByKey.get(p.key) === p.id) w.playersByKey.delete(p.key)
  const {id, x, y} = p
  for (const key of Object.keys(p)) delete p[key as keyof Player]
  Object.assign(p, {
    ...freshHobby(),
    id,
    key: `${ERASED}${id}`,
    name: NOBODY,
    look: DEFAULT_LOOK,
    country: '',
    x,
    y,
    money: 0,
    xp: 0,
    level: 1,
    goal: 0,
    stats: {},
    explored: [],
    riding: null,
    auto: null,
    statek: null,
    wanted: null,
    seen: 0
  } satisfies Player)
  g.track.closed.delete(id)
  w.touch('gracz', p)

  const land = [...(w.land.get(id) ?? [])]
  for (const plot of land) w.setParcel({...w.parcel(plot)!, until: g.time, price: null})
  for (const plot of land) expire(g, plot)
  showParcels(g, land)
  for (const t of w.towns.values()) if (t.owner === id || t.rival?.id === id) electMayor(g, t)
  // Ostatnie słowo mówi baza: po odpowiedzi „usunięte” nie może już nic zostać na dysku
  w.save()
  usunieteStatystyki(id)
}
