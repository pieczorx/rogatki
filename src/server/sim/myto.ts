import {DAY_MS} from '../../shared/climate.ts'
import {wlasciciel} from '../../shared/drogi.ts'
import {chunkAt} from '../../shared/geo.ts'
import {msg} from '../../shared/i18n/tlumacz.ts'
import {minalKase, MYTO, naPlacu, srodekPlacu} from '../../shared/myto.ts'
import {BILET_MS, type KasaMyta, MYTO_NA_DZIEN, MYTO_NA_START, type Myto, mytoDla} from '../../shared/oplaty.ts'
import type {Effect} from '../../shared/protocol.ts'
import {placNa, type Wezel, zasieg} from '../../shared/wezly.ts'
import {dzienZ} from '../analityka/dni.ts'
import type {Game} from '../game.ts'
import type {Player} from '../types.ts'
import {zaplac} from './ksiega.ts'

/** Bramki na autostradzie po stronie serwera: kto minął kasę, ile za to schodzi z konta i kto jedzie za darmo */

type JakPrzejechal = Extract<Effect, {t: 'myto'}>['jak']

interface Stan {
  /** Ważne bilety: numer kierowcy i bramek -> do kiedy */
  bilety: Map<string, number>
  /** Ile kierowca zapłacił właścicielowi w tej dobie gry */
  dzis: Map<string, {dzien: number; ile: number}>
}
const stany = new WeakMap<Game, Stan>()
function stanOf(g: Game): Stan {
  let s = stany.get(g)
  if (!s) stany.set(g, (s = {bilety: new Map(), dzis: new Map()}))
  return s
}

export const cennik = (g: Game, w: Wezel): Myto => (w.myto ??= {zl: MYTO_NA_START, od: g.time})

/** Komu płacą kierowcy; bramki po skasowanej postaci stoją otwarte */
const panBramek = (g: Game, w: Wezel): Player | undefined => (g.world.plays(w.owner) ? g.world.players.get(w.owner) : undefined)

/** To, co widzą wszyscy; ile bramki zarabiają, wie tylko ich właściciel */
export const wezelInfo = (w: Wezel): Wezel => {
  if (!w.myto) return w
  const {kasa: _, ...myto} = w.myto
  return {...w, myto}
}

/** Pokazuje okolicy nową cenę na tablicy */
export function oglosMyto(g: Game, w: Wezel): void {
  g.world.touch('wezel', w)
  for (const key of new Set(zasieg(w).map(q => chunkAt(q.x, q.y)))) g.out.chunk(key, 'wezel', wezelInfo(w))
}

/** Kasa z bieżącej doby: po północy `dzis` zaczyna się od zera */
export function kasaOf(g: Game, w: Wezel): KasaMyta {
  const m = cennik(g, w)
  const dzien = dzienZ(g.time)
  const kasa = (m.kasa ??= {razem: 0, aut: 0, gratis: 0, dzien, dzis: 0})
  if (kasa.dzien !== dzien) Object.assign(kasa, {dzien, dzis: 0})
  return kasa
}

/** Bramki, na których leży ten odcinek drogi przejechany od poprzedniej wiadomości */
function poDrodze(g: Game, a: {x: number; y: number}, x: number, y: number): Wezel | undefined {
  const n = Math.max(1, Math.ceil(Math.hypot(x - a.x, y - a.y)))
  for (let i = 0; i <= n; i++) {
    const w = g.world.spis.na(Math.floor(a.x + ((x - a.x) * i) / n), Math.floor(a.y + ((y - a.y) * i) / n)).find(one => one.type === MYTO)
    if (w) return w
  }
  return undefined
}

/** Zgody z bramek, których już nie ma, nie zajmują miejsca w nieskończoność */
const PAMIETA_ZGOD = 80

export function zgodzSie(g: Game, p: Player, w: Wezel, zl: number): void {
  const all: NonNullable<Player['myta']> = {...p.myta, [w.id]: zl}
  const klucze = Object.keys(all).map(Number)
  if (klucze.length > PAMIETA_ZGOD) for (const id of klucze) if (!g.world.spis.all.has(id)) delete all[id]
  p.myta = all
  g.tell(p, {myta: all})
  g.world.touch('gracz', p)
}

const klucz = (p: Player, id: number): string => `${p.id}:${id}`

/** Ile ten kierowca zapłaci na tych bramkach o podanej porze. `juz` to opłaty dla tego samego właściciela wcześniej na tej trasie. */
export function ileZaplaci(g: Game, p: Player, w: Wezel, kiedy = g.time, juz = 0): number {
  const m = cennik(g, w)
  const pan = panBramek(g, w)
  const {bilety, dzis} = stanOf(g)
  if (!pan || pan === p || (bilety.get(klucz(p, w.id)) ?? 0) > kiedy || (!m.znajomi && pan.friends.includes(p.id))) return 0
  const one = dzis.get(klucz(p, pan.id))
  const zaplacone = one?.dzien === Math.floor(g.time / DAY_MS) ? one.ile : 0
  return Math.max(0, Math.min(m.zl, MYTO_NA_DZIEN - zaplacone - juz))
}

/** Pobiera opłatę. False = szlaban zostaje na dole, bo kierowca nie zgodził się jeszcze na tę cenę. */
function pobierz(g: Game, p: Player, w: Wezel): boolean {
  const m = cennik(g, w)
  const pan = panBramek(g, w)
  const stan = stanOf(g)
  const pokaz = (jak: JakPrzejechal, zl = 0): true => {
    const {x, y} = srodekPlacu(placNa(w), w)
    g.out.chunk(chunkAt(Math.floor(x), Math.floor(y)), 'efekt', {t: 'myto', id: w.id, player: p.id, x: p.x, y: p.y, zl, jak})
    return true
  }
  if (!pan || pan === p || !m.zl) return pokaz('wolne')
  const bilet = stan.bilety.get(klucz(p, w.id)) ?? 0
  if (bilet > g.time) return pokaz('bilet')
  const kasa = kasaOf(g, w)
  const gratis = (jak: JakPrzejechal): true => {
    kasa.gratis++
    g.world.touch('wezel', w)
    return pokaz(jak)
  }
  if (!m.znajomi && pan.friends.includes(p.id)) return gratis('znajomy')
  const dzien = Math.floor(g.time / DAY_MS)
  const para = klucz(p, pan.id)
  const dzis = stan.dzis.get(para)
  const zaplacone = dzis?.dzien === dzien ? dzis.ile : 0
  if (zaplacone >= MYTO_NA_DZIEN) return gratis('dosc')
  const zgoda = p.myta?.[w.id]
  const cena = mytoDla(m, zgoda, g.time)
  // Kto nie ma z czego zapłacić, ten i tak nie zostanie między szlabanami
  if (p.money < (cena ?? m.zl)) return gratis('reka')
  if (cena === null) return false
  const ile = Math.min(cena, MYTO_NA_DZIEN - zaplacone)
  zaplac(g, p, pan, ile, 'myto')
  stan.dzis.set(para, {dzien, ile: zaplacone + ile})
  stan.bilety.set(klucz(p, w.id), g.time + BILET_MS)
  kasa.razem += ile
  kasa.dzis += ile
  kasa.aut++
  g.world.touch('wezel', w)
  // Po obniżce zgoda też maleje, więc następna podwyżka znowu o nią zapyta
  if (zgoda !== cena) zgodzSie(g, p, w, cena)
  if (kasa.aut === 1) g.toast(pan, msg('Pierwsze auto na twoich bramkach: +{ile:zl}', {ile}), 'dobrze')
  return pokaz('zaplacone', ile)
}

/** Kto stoi na placu z biletem, temu nie minie on, zanim stąd wyjedzie */
const ZAPAS_MS = 30_000

/** Auto prowadzone przez gracza jedzie na (x, y). False = przed nim jest zamknięty szlaban. */
export function przezBramki(g: Game, p: Player, a: {x: number; y: number}, x: number, y: number): boolean {
  const w = poDrodze(g, a, x, y)
  if (!w) return true
  const pl = placNa(w)
  const [od, to] = [naPlacu(pl, w, a.x, a.y), naPlacu(pl, w, x, y)]
  if (!minalKase(pl, od, to)) {
    const {bilety} = stanOf(g)
    const bilet = bilety.get(klucz(p, w.id))
    if (bilet !== undefined && bilet > g.time && bilet < g.time + ZAPAS_MS) bilety.set(klucz(p, w.id), g.time + ZAPAS_MS)
    return true
  }
  if (pobierz(g, p, w)) return true
  if (g.ready(p, 'myto', 6000)) g.toast(p, msg('Szlaban czeka na twoją zgodę: {ile:zl}. Możesz też zawrócić.', {ile: cennik(g, w).zl}))
  return false
}

/** Raz na minutę: bramki należą do tego, kto ma pod nimi ziemię, a stare bilety lądują w koszu */
export function stepMyto(g: Game): void {
  const {bilety, dzis} = stanOf(g)
  for (const [key, until] of bilety) if (until <= g.time) bilety.delete(key)
  const dzien = Math.floor(g.time / DAY_MS)
  for (const [key, one] of dzis) if (one.dzien !== dzien) dzis.delete(key)
  for (const w of g.world.spis.all.values()) {
    if (w.type !== MYTO) continue
    const {x, y} = srodekPlacu(placNa(w), w)
    const pan = wlasciciel(g.world, Math.floor(x), Math.floor(y))
    if (pan === w.owner) continue
    // Nowy właściciel zaczyna z pustą kasą, a na drodze, która wróciła do gminy, szlabany stoją otwarte
    w.owner = pan
    w.myto = {...cennik(g, w), zl: pan ? cennik(g, w).zl : 0, od: g.time}
    delete w.myto.kasa
    oglosMyto(g, w)
  }
}
