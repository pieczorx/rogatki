import {canUse} from '../../shared/balance.ts'
import {stopTypeOf} from '../../shared/catalog/przystanki.ts'
import type {Vehicle} from '../../shared/catalog/types.ts'
import {clamp, distance} from '../../shared/geo.ts'
import {msg} from '../../shared/i18n/tlumacz.ts'
import {NAJWIECEJ_NARAZ} from '../../shared/kupno.ts'
import {MIN_STOPS, obieg, type Tryb} from '../../shared/kursy.ts'
import {vehicleLimit} from '../../shared/limity.ts'
import {przystankiKursu} from '../../shared/linia.ts'
import {headTile} from '../../shared/motion.ts'
import type {Kupno, LiniaDoKupna} from '../../shared/protocol.ts'
import {cenaMaszynisty} from '../../shared/przystanki.ts'
import {stajePrzy} from '../../shared/surowce.ts'
import {cenaPojazdu} from '../../shared/zajezdnie.ts'
import {type Game, Refusal, refuse} from '../game.ts'
import {dajZnacWlascicielowi} from '../sim/garaz.ts'
import {numerJak} from '../sim/linie.ts'
import {stationOf} from '../sim/passengers.ts'
import {peronyAt} from '../sim/tramwaje.ts'
import {przymiarka} from '../sim/zakup.ts'
import {firstStop, peronyW, powodZ, rehearse, wSieci} from '../sim/zasieg.ts'
import type {Player, Station, Train} from '../types.ts'
import {
  deliver,
  miejsceNowego,
  needPasuje,
  nowyPojazd,
  ownLine,
  policzZakup,
  przyKasie,
  type PrzyKasie,
  wKurs,
  zatrudniony
} from './rail.ts'
import {needTool} from './wejscie.ts'

/**
 * Kilka pojazdów naraz, od razu na istniejącą linię. Pierwszy staje tam, gdzie się kupuje, i rusza, a reszta czeka w garażu na
 * swoją kolej: pojawia się co `odstep`, każdy dopiero wtedy, gdy poprzednik zwolni miejsce. Dzięki temu dziesięć autobusów nie
 * zatka przystanku. Płaci się za wszystkie z góry i wszystkie się sprawdza, więc nigdy nie przyjeżdża połowa zamówienia.
 */

/** Gęściej niż tak i tak by się dogoniły, a rzadziej nikt nie chce czekać na to, za co zapłacił */
const ODSTEP = {min: 12_000, max: 60_000}
/** Postój na przystanku i rozpędzanie się, w sekundach */
const NA_PRZYSTANEK = 6
/** Ulice i tory nie biegną prosto od przystanku do przystanku */
const NADDATEK = 1.35
/** Pojazd zwalnia na zakrętach i za innymi */
const SREDNIA = 0.6
/** Tyle milisekund wolno sprawdzać wybraną linię w jednym pytaniu */
const CIERPLIWOSC = 6

interface Linia {
  wzor: Train
  stops: Station[]
  tryb: Tryb
}

/** Ile razem ma trwać okrążenie, podzielone po równo między pojazdy tej linii */
export function odstepLinii(v: Pick<Vehicle, 'speed'>, stops: readonly Station[], tryb: Tryb, pojazdow: number): number {
  const kolej = obieg(stops.length, tryb).map(i => stops[i]!)
  const pol = kolej.reduce((sum, s, i) => {
    const na = kolej[(i + 1) % kolej.length]!
    return sum + distance(s.x, s.y, na.x, na.y)
  }, 0)
  const sekund = (pol * NADDATEK) / (v.speed * SREDNIA) + kolej.length * NA_PRZYSTANEK
  return Math.round(clamp((sekund * 1000) / Math.max(1, pojazdow), ODSTEP.min, ODSTEP.max))
}

const pasuje = (v: Vehicle, s: Station): boolean => stajePrzy(v, stopTypeOf(s))

const moi = (g: Game, p: Player, t: Pick<Train, 'layer' | 'stops'>): number =>
  [...g.world.taborOf(p.id)].filter(o => o.stops.length > 1 && przystankiKursu(o) === przystankiKursu(t)).length

/** Linie, po których ten pojazd mógłby jeździć, od tych z największą liczbą pojazdów. Drogę sprawdza się dopiero po wybraniu. */
function linieDla(g: Game, p: Player, {v, layer}: PrzyKasie, sieci: readonly number[]): LiniaDoKupna[] {
  const out = new Map<string, LiniaDoKupna>()
  for (const t of g.world.taborOf(p.id)) {
    if (t.layer !== layer || t.driver?.kind !== 'maszynista' || t.stops.length < MIN_STOPS) continue
    const klucz = `${przystankiKursu(t)} ${t.tryb ?? 'petla'} ${t.linia ?? ''}`
    const jest = out.get(klucz)
    if (jest) {
      jest.pojazdow++
      continue
    }
    const stops = t.stops.flatMap(s => g.world.stations.get(s) ?? [])
    if (stops.length !== t.stops.length || !stops.every(s => pasuje(v, s))) continue
    if (!sieci.some(dom => stops.every(s => peronyW(g, s, dom).length))) continue
    out.set(klucz, {
      train: t.id,
      ...(t.linia !== undefined && {linia: t.linia}),
      skad: stops[0]!.name,
      dokad: stops.at(-1)!.name,
      przystankow: stops.length,
      pojazdow: 1
    })
  }
  return [...out.values()].toSorted((a, b) => b.pojazdow - a.pojazdow)
}

function linia(g: Game, p: Player, v: Vehicle, id: number): Linia {
  const wzor = ownLine(g, p, id)
  if (wzor.driver?.kind !== 'maszynista' || wzor.stops.length < MIN_STOPS) refuse('Ten pojazd nie ma jeszcze kursu')
  const stops = wzor.stops.map(s => g.world.stations.get(s) ?? refuse('Nie ma takiego przystanku'))
  for (const s of stops) needPasuje(v, s)
  return {wzor, stops, tryb: wzor.tryb ?? 'petla'}
}

const wolneMiejsca = (p: Player, ma: number): number => Math.max(0, vehicleLimit(p.level) - ma)

/** Zanim ktoś zapłaci: ile się zmieści, na jakie linie i czy na tę wybraną dojedzie. Null, gdy trzeba zapytać jeszcze raz. */
export function kupno(
  g: Game,
  p: Player,
  type: string,
  station: number,
  depot: number | undefined,
  wybrana: number | undefined
): Kupno | null {
  const limit = vehicleLimit(p.level)
  const ma = [...g.world.taborOf(p.id)].length
  const out: Kupno = {ma, limit, najem: 0, linie: []}
  try {
    const kasa = przyKasie(g, p, type, station, depot)
    if (!canUse('maszynista', p.level)) return out
    const motion = miejsceNowego(g, p, kasa)
    const niby = przymiarka(g, p, kasa.v, motion, `${station} ${depot ?? ''}`)
    const dom = wSieci(g, niby)
    // Przystanek tramwaju ma dwa tory, a każdy bywa w osobnej sieci
    const skad = [dom, ...(kasa.s ? peronyAt(g, kasa.s) : [])]
    out.linie = linieDla(g, p, kasa, [...new Set(skad.map(q => g.network.component(kasa.layer, q.x, q.y)))])
    out.najem = cenaMaszynisty(stationOf(g, niby))
    if (wybrana === undefined) return out
    const l = linia(g, p, kasa.v, wybrana)
    const {fault, done} = rehearse(g, niby, l.stops, l.tryb, firstStop(g, niby, l.stops), performance.now() + CIERPLIWOSC)
    if (!done) return null
    out.odstep = odstepLinii(kasa.v, l.stops, l.tryb, moi(g, p, l.wzor) + 1)
    if (fault) out.zle = powodZ(fault)
    return out
  } catch (error) {
    if (!(error instanceof Refusal)) throw error
    return {...out, zle: {text: error.reason, x: Math.floor(p.x), y: Math.floor(p.y)}}
  }
}


/**
 * Kupuje `ile` sztuk. Z `wybrana` wszystkie dostają maszynistę, kurs i numer tej linii, a bez niej te, które się nie mieszczą,
 * czekają w garażu.
 */
export function kupKilka(
  g: Game,
  p: Player,
  type: string,
  station: number,
  depot: number | undefined,
  ile: number,
  wybrana?: number
): number {
  const kasa = przyKasie(g, p, type, station, depot)
  const {v, layer, b, s, moje} = kasa
  if (ile < 1 || ile > NAJWIECEJ_NARAZ) refuse(msg('Naraz można kupić najwyżej {n}', {n: NAJWIECEJ_NARAZ}))
  if (v.price === 0 && ile > 1) refuse('Darmowy egzemplarz jest jeden na osobę')
  const wolne = wolneMiejsca(p, moje.length)
  if (ile > wolne) refuse(msg('Na tym poziomie zmieści się jeszcze {n} {n|pojazd|pojazdy|pojazdów}', {n: wolne}))
  const motion = miejsceNowego(g, p, kasa)
  const na = wybrana === undefined ? null : linia(g, p, v, wybrana)
  let najem = 0
  let next = 0
  if (na) {
    needTool(p, 'maszynista')
    const niby = nowyPojazd(g, p, v, layer, motion)
    next = firstStop(g, niby, na.stops)
    const {fault} = rehearse(g, niby, na.stops, na.tryb, next)
    if (fault) refuse(fault.text)
    najem = cenaMaszynisty(stationOf(g, niby))
  }
  g.charge(p, ile * (cenaPojazdu(v, b !== null) + najem), 'pojazdy')

  const co = na ? odstepLinii(v, na.stops, na.tryb, moi(g, p, na.wzor) + ile) : 0
  const pierwszy = deliver(g, p, v, layer, motion)
  const at = headTile(motion)
  const reszta = Array.from({length: ile - 1}, (_, i) => {
    const t = nowyPojazd(g, p, v, layer, {...motion, x: at.x, y: at.y, dirs: [], seg: 0, d: 0, v: 0, target: 0})
    delete t.motion.szlak
    t.status = 'garaz'
    t.garaz = {
      od: g.time,
      powod: na ? 'Nowy. Wyjedzie, gdy przyjdzie jego kolej.' : 'Nowy. Dowieź go, gdzie chcesz.',
      gratis: true,
      ...(na && {nowy: true, dokad: s?.id ?? na.stops[next]!.id, bedzie: g.time + (i + 1) * co, ...(b && {brama: b.id})})
    }
    g.world.addTrain(t)
    dajZnacWlascicielowi(g, t)
    return t
  })
  if (na) {
    const {wzor} = na
    for (const t of [pierwszy, ...reszta]) {
      zatrudniony(g, p, t)
      if (t.garaz) Object.assign(t, {stops: [...wzor.stops], next, ...(wzor.tryb && {tryb: wzor.tryb}), ...(wzor.auto && {auto: true})})
      else wKurs(g, t, [...wzor.stops], na.tryb, next, wzor.auto === true)
      if (wzor.postoje) t.postoje = structuredClone(wzor.postoje)
      numerJak(g, t, wzor)
    }
  }
  policzZakup(g, p, kasa, ile)
  return pierwszy.id
}
