import {autoType} from '../../shared/catalog/auta.ts'
import {statekType, type StatekType} from '../../shared/catalog/statki.ts'
import {chunkAt, distance, DX, DY, type Point} from '../../shared/geo.ts'
import {msg} from '../../shared/i18n/tlumacz.ts'
import {chodliwe, type Dok, dosun, gdzieNa, type NaPokladzie, wolneMiejsce, wSwiecie} from '../../shared/poklady.ts'
import {AUTO_ZA, RIDE_FEE} from '../../shared/semafory.ts'
import {plotAt} from '../../shared/ziemia.ts'
import {tellLater} from '../do/ziemia.ts'
import type {Game} from '../game.ts'
import type {Auto, Player, Statek, Station} from '../types.ts'
import {crewOf, parkAt, parkingNear, showAuto} from './auta.ts'
import {ruchOf} from './ruchwodny.ts'
import {shore} from './seasons.ts'
import {afloat, armadaOf, crewOn, getOff, getOn, showStatek} from './statki.ts'

/**
 * Auta i piesi na promie. W porcie pokład z opuszczoną rampą jest zwykłym kawałkiem drogi (shared/poklady.ts), więc serwer
 * nie ma tu nic do roboty. Gdy prom odbija, każde auto i każdy pieszy dostaje miejsce liczone od środka statku, a po drugiej
 * stronie wraca na ziemię dokładnie tam, gdzie stał. Dlatego nikt nie wypadnie do wody: ani po restarcie, ani bez internetu.
 */

/** Tyle prom czeka na auto, które stanęło na rampie */
const CIERPLIWOSC_MS = 20_000
/** Tak blisko końca pokładu tylne koła stoją jeszcze na rampie */
const NA_RAMPIE = 0.26
/** Rampa sięga pomostu tylko wtedy, gdy koniec promu jest tak blisko jego środka i patrzy prosto na niego */
const PRZY_POMOSCIE = 1.15
const PROSTO = 0.86

const czekaja = new WeakMap<Statek, number>()

interface Gosc<T> {
  kto: T
  at: NaPokladzie
}

/** Rampa zachodzi na pomost, a kto na nim stoi, ten jest jeszcze na lądzie */
function naPromie(g: Game, d: Dok, {x, y}: Point): NaPokladzie | null {
  const at = gdzieNa(d, x, y)
  return at && !(at.rampa && g.world.najazd(Math.floor(x), Math.floor(y))) ? at : null
}

function autaTu(g: Game, d: Dok): Gosc<Auto>[] {
  const out: Gosc<Auto>[] = []
  for (const id of g.world.autoGrid.near(d.x, d.y, d.type.length / 2 + 1)) {
    const kto = g.world.autos.get(id)!
    const at = kto.prom || kto.z ? null : naPromie(g, d, kto)
    if (at) out.push({kto, at})
  }
  return out
}

function pieszoTu(g: Game, d: Dok): Gosc<Player>[] {
  const out: Gosc<Player>[] = []
  for (const kto of g.playersNear(d.x, d.y, d.type.length / 2 + 1)) {
    if (kto.riding !== null || kto.auto !== null || kto.statek !== null || kto.z) continue
    const at = naPromie(g, d, kto)
    if (at) out.push({kto, at})
  }
  return out
}

const naSkraju = (d: Dok, {u}: NaPokladzie): boolean => {
  const {od, do: az} = d.type.poklad!
  return u * d.kon > (d.kon > 0 ? az : -od) - NA_RAMPIE
}

/** Ktoś właśnie jedzie przez pomost w stronę promu albo z niego */
const naPomoscie = (g: Game, d: Dok): boolean =>
  [...g.world.autoGrid.near(d.x, d.y, d.type.length / 2 + 2)].some(id => {
    const a = g.world.autos.get(id)!
    return a.driver !== null && !a.prom && g.world.najazd(Math.floor(a.x), Math.floor(a.y)) !== undefined
  })

/** Auto wjeżdża, zjeżdża albo stanęło na rampie, więc prom jeszcze nie odbije */
export function rampaZajeta(g: Game, s: Statek): boolean {
  const d = g.world.rampy.all.get(s.id)
  if (!d || !(naPomoscie(g, d) || autaTu(g, d).some(({kto, at}) => naSkraju(d, at) || Math.abs(kto.v) > 0.3))) {
    czekaja.delete(s)
    return false
  }
  const od = czekaja.get(s) ?? g.time
  czekaja.set(s, od)
  return g.time - od < CIERPLIWOSC_MS
}

/** Przystań, na której ten koniec promu może położyć rampę */
function pomostPrzy(g: Game, s: Statek, type: StatekType): 1 | -1 | null {
  for (const id of g.world.stationGrid.near(s.x, s.y, type.length / 2 + 2)) {
    const o = g.world.stations.get(id)!
    if (o.layer !== 'woda') continue
    const [lx, ly] = [DX[o.side], DY[o.side]]
    for (const kon of type.dwustronny ? ([1, -1] as const) : type.rufa ? ([-1] as const) : ([1] as const)) {
      const dziob = wSwiecie(s, (type.length / 2) * kon, 0)
      const wprost = (Math.cos(s.angle) * lx + Math.sin(s.angle) * ly) * kon
      if (wprost > PROSTO && distance(dziob.x, dziob.y, o.x + 0.5, o.y + 0.5) < PRZY_POMOSCIE) return kon
    }
  }
  return null
}

/** Rampa opada na pomost, a wszyscy na pokładzie stoją znowu na ziemi */
function opuscRampe(g: Game, s: Statek): void {
  const type = statekType(s.type)
  const kon = pomostPrzy(g, s, type)
  if (!kon) return
  const {x, y, angle} = s
  g.world.rampy.opusc({id: s.id, x, y, angle, type, kon})
  for (const a of g.world.autaNa(s.id)) {
    g.world.przypnij(a)
    showAuto(g, a)
  }
  showStatek(g, s)
}

/** Kto wszedł na prom stojący przy pomoście, ten chodzi po nim jak po lądzie */
export function naZiemie(g: Game, s: Statek): void {
  for (const p of crewOn(g, s)) if (s.helm !== p.id && p.na) getOff(g, p, wSwiecie(s, p.na.u, p.na.v))
}

/** Rampa w górę: kto jest na pokładzie, płynie razem z promem */
export function podniesRampe(g: Game, s: Statek): void {
  const d = g.world.rampy.all.get(s.id)
  if (!d) return
  const {type} = d
  const [auta, piesi] = [autaTu(g, d), pieszoTu(g, d)]
  g.world.rampy.podnies(s.id)
  czekaja.delete(s)
  const zajete: NaPokladzie[] = []
  for (const {kto: a, at} of auta) {
    // Auto płynie z tym, kto nim przyjechał, choćby wysiadł popatrzeć na wodę. Bez niego nikt by go po drugiej stronie nie odebrał.
    const jest = crewOf(g, a).size > 0 || piesi.some(({kto}) => kto.id === a.owner) || crewOn(g, s).some(p => p.id === a.owner)
    const miejsce = !jest || zajete.length >= type.auta! ? undefined : naSkraju(d, at) ? wolneMiejsce(type, zajete) : at
    if (miejsce) {
      zajete.push(miejsce)
      wez(g, s, a, miejsce)
    } else
      naBrzeg(
        g,
        a,
        jest ? 'Prom pełny. Auto {auto} czeka na brzegu na następny.' : 'Auto bez kierowcy nie płynie. {auto} czeka przy przystani.'
      )
  }
  for (const {kto, at} of piesi) getOn(g, kto, s, dosun(type, at))
  showStatek(g, s)
}

function wez(g: Game, s: Statek, a: Auto, {u, v}: NaPokladzie): void {
  a.v = 0
  const kat = a.angle - s.angle
  g.world.przypnij(a, {statek: s.id, u, v, a: Math.atan2(Math.sin(kat), Math.cos(kat))})
  przesun(g, s, a)
  showAuto(g, a)
}

/** Obsługa odstawia auto na najbliższy brzeg */
function naBrzeg(g: Game, a: Auto, text: string): void {
  const brzeg = parkingNear(g, a.x, a.y, a.type, a)
  const lad = brzeg ? null : shore(g, a.x, a.y)
  g.world.przypnij(a)
  parkAt(g, a, brzeg ?? (lad && parkingNear(g, lad.x, lad.y, a.type, a)) ?? {...(lad ?? a), angle: a.angle})
  const owner = g.world.players.get(a.owner)
  if (owner) tellLater(g, owner, msg(text, {auto: msg(autoType(a.type).name)}))
}

function przesun(g: Game, s: Statek, a: Auto): void {
  const {u, v, a: kat} = a.prom!
  const {x, y} = wSwiecie(s, u, v)
  const [przed, dzialka] = [chunkAt(a.x, a.y), plotAt(a.x, a.y)]
  g.world.moveAuto(a, x, y)
  a.angle = Math.atan2(Math.sin(s.angle + kat), Math.cos(s.angle + kat))
  // Kto widzi tylko nowy kawałek, nie dostał wiadomości o wjeździe na prom
  if (przed !== chunkAt(x, y)) for (const key of [przed, chunkAt(x, y)]) g.out.chunk(key, 'auta', [g.autoInfo(a)])
  for (const p of crewOf(g, a)) {
    g.carry(p, x, y)
    if (dzialka !== plotAt(x, y)) g.explore(p)
  }
}

/** Statek się przesunął, a z nim wszystko, co na nim stoi */
export function przewiez(g: Game, s: Statek): void {
  for (const a of g.world.autaNa(s.id)) przesun(g, s, a)
}

/** Prom znika z wody: sprzedany, na lawecie albo na dnie. Auta wracają na brzeg. */
export function oddajAuta(g: Game, s: Statek): void {
  const d = g.world.rampy.all.get(s.id)
  const auta = [...g.world.autaNa(s.id), ...(d ? autaTu(g, d).map(({kto}) => kto) : [])]
  g.world.rampy.podnies(s.id)
  for (const a of auta) naBrzeg(g, a, 'Prom dalej nie płynie. Auto {auto} stoi na brzegu.')
}

/** Za auto płaci się raz, gdy prom już dobije: armatorowi, tak jak za bilet. Oddaje tych, którym za przeprawę już policzono. */
export function zaAuta(g: Game, s: Statek, z: Station, d: Station): ReadonlySet<Player> {
  const policzeni = new Set<Player>()
  const owner = g.world.players.get(s.owner)
  const cena = Math.round(distance(z.x, z.y, d.x, d.y) * RIDE_FEE * AUTO_ZA)
  if (!owner || !cena) return policzeni
  for (const a of g.world.autaNa(s.id)) {
    const p = [...crewOf(g, a)][0] ?? g.world.players.get(a.owner)
    if (!p || p === owner || p.money < cena) continue
    g.earn(p, -cena, 'bilety')
    g.earn(owner, cena, 'bilety')
    g.track.pay(owner.id, 'bilety', cena)
    g.toast(p, msg('Przeprawa z autem: {ile:zl}', {ile: cena}))
    policzeni.add(p)
  }
  return policzeni
}

/** Krok po pokładzie w rejsie; klient liczy go tak samo, od środka statku */
export function krokPoPokladzie(g: Game, p: Player, u: number, v: number, stride: number): number | null {
  const s = g.world.statki.get(p.statek ?? -1)
  if (!s || !p.na || s.helm === p.id) return null
  const move = Math.hypot(u - p.na.u, v - p.na.v)
  if (move > stride || !chodliwe(statekType(s.type), u, v, 0.02)) {
    g.tell(p, {na: p.na})
    return null
  }
  p.na = {u, v}
  const at = wSwiecie(s, u, v)
  g.carry(p, at.x, at.y)
  return move
}

/** Kilka razy na sekundę: prom, który stanął przy pomoście, opuszcza rampę. Tak samo po restarcie, naprawie i pod ręką gracza. */
export function stepPoklady(g: Game): void {
  const {kursy} = ruchOf(g)
  const {helms} = armadaOf(g)
  for (const s of g.world.samochodowe) {
    if (kursy.get(s.id)?.rejs || !afloat(s) || Math.abs(s.v) > 0.05 || (helms.get(s.id)?.pace ?? 0) > 0.05) continue
    if (!g.world.rampy.all.has(s.id)) opuscRampe(g, s)
    if (g.world.rampy.all.has(s.id)) naZiemie(g, s)
  }
}
