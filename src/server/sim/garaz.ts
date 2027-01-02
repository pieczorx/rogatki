import {BRAKE} from '../../shared/consist.ts'
import {cenaLawety, czasLawety, type GarazInfo} from '../../shared/garaz.ts'
import {chunkAt, distance} from '../../shared/geo.ts'
import {type Msg, msg} from '../../shared/i18n/tlumacz.ts'
import {headTile, type Motion} from '../../shared/motion.ts'
import {zajezdnia} from '../../shared/zajezdnie.ts'
import {tellLater} from '../do/ziemia.ts'
import type {Game} from '../game.ts'
import type {Station, Train} from '../types.ts'
import {wolno} from '../zgody.ts'
import {nowyKurs, zwolnij} from './autobusy.ts'
import {uKogo} from './kraksy.ts'
import {stationOf} from './passengers.ts'
import {placeAt, przyPeronie, specOf, stand} from './trains.ts'
import {miejsceWZajezdni} from './zajezdnie.ts'
import {zrealizuj} from './zamowienia.ts'
import {firstStop} from './zasieg.ts'

/**
 * Garaż: pojazd, którego nie ma gdzie postawić, schodzi z mapy, ale zostaje na liście właściciela razem z kursem,
 * maszynistą, wagonami i zamówieniami. Leży w `world.garaz`, a nie w `world.trains`, bo tam wszystko zakłada szyny.
 */

/** Tyle przystanków właściciela sprawdza laweta, zanim odwiezie pojazd do garażu */
const SPRAWDZI = 12
/** Tyle czeka laweta przed zajętym przystankiem, zanim spróbuje jeszcze raz */
const PONOWNIE_MS = 5000

/** Przystanki, na których ktoś staje: kto by tam zaparkował, zaraz znowu komuś by zawadzał */
const wRozkladzie = (g: Game, t: Train): ReadonlySet<number> =>
  new Set([...g.world.trains.values()].filter(o => o !== t && o.layer === t.layer && o.driver).flatMap(o => o.stops))

export interface Szukaj {
  /** Pola, na których ma nie stanąć */
  avoid?: ReadonlySet<number>
  /** Tylko tam, gdzie nikt inny nie staje */
  naUboczu?: boolean
}

/** Wolny tor przy przystanku właściciela, na torze, na którym wolno mu stać. Null, gdy wszędzie tłok. */
export function uSiebie(g: Game, t: Train, {avoid, naUboczu}: Szukaj = {}): {stacja: Station; motion: Motion} | null {
  const owner = g.world.players.get(t.owner)
  if (!owner) return null
  const at = headTile(t.motion)
  const zajete = wRozkladzie(g, t)
  // Kto ma maszynistę, wraca na przystanek ze swojego kursu, bo na innej linii stałby do końca świata
  const nieWKursie = (s: Station): number => Number(t.driver?.kind === 'maszynista' && !t.stops.includes(s.id))
  const stations = [...(g.world.stops.get(t.owner) ?? [])]
    .flatMap(id => g.world.stations.get(id) ?? [])
    .filter(s => s.layer === t.layer && !(naUboczu && zajete.has(s.id)))
    // Własny przystanek przy cudzym torze to znowu cudzy tor
    .filter(s => s.layer === 'bus' || wolno(g, owner, g.world.trackOwner(s.x, s.y) || t.owner))
    .toSorted(
      (a, b) =>
        nieWKursie(a) - nieWKursie(b) ||
        Number(zajete.has(a.id)) - Number(zajete.has(b.id)) ||
        distance(a.x, a.y, at.x, at.y) - distance(b.x, b.y, at.x, at.y)
    )
  for (const stacja of stations.slice(0, SPRAWDZI)) {
    const motion = przyPeronie(g, stacja, specOf(t).length, {t, avoid})
    if (motion && !uKogo(g, {...t, motion})) return {stacja, motion}
  }
  return null
}

/** Ludzie wracają na przystanek, na którym wsiedli, i czekają na następny pojazd. Biletu nikt nie zapłacił, a towar zostaje w wagonach. */
export function wysadz(g: Game, t: Train): void {
  for (const rider of g.riders(t)) g.stepOff(rider)
  for (const {from, to, count} of t.groups) {
    const s = g.world.stations.get(from)
    if (!s) continue
    s.waiting[to] = (s.waiting[to] ?? 0) + count
    g.stationsChanged.add(s)
    g.world.touch('stacja', s)
  }
  t.groups = []
}

/** Lista pojazdów właściciela się zmieniła: przybył, ubył albo stoi gdzie indziej */
export function dajZnacWlascicielowi(g: Game, t: Train): void {
  g.out.player(t.owner, 'tabor', t.id)
}

/** Zdejmuje pojazd z mapy. `gratis`, gdy nie zrobił tego właściciel: wtedy dowóz nic go nie kosztuje. */
export function doGarazu(g: Game, t: Train, powod: Msg, gratis: boolean): void {
  wysadz(g, t)
  const {x, y} = headTile(t.motion)
  g.track.forget(t)
  if (t.layer === 'bus') zwolnij(g, t)
  g.motionChanged.delete(t)
  g.trainsChanged.delete(t)
  g.world.removeTrain(t)
  g.out.chunk(chunkAt(x, y), 'bez-pociagu', t.id)
  t.motion = {x, y, dirs: [], seg: 0, d: 0, v: 0, target: 0, acc: 1, brake: BRAKE}
  t.route = []
  t.status = 'garaz'
  t.waitUntil = 0
  t.garaz = {od: g.time, powod, ...(gratis && {gratis})}
  g.world.addTrain(t)
  dajZnacWlascicielowi(g, t)
}

/** Pojazd wraca na mapę i do pracy, z tym samym maszynistą i kursem */
function zGarazu(g: Game, t: Train, motion: Motion, pierwszyRaz = false): void {
  g.world.removeTrain(t)
  delete t.garaz
  t.motion = motion
  if (pierwszyRaz && t.stops.length) {
    const stops = t.stops.flatMap(s => g.world.stations.get(s) ?? [])
    t.next = firstStop(g, t, stops)
  }
  t.status = 'postoj'
  t.throttle = t.driver ? 1 : 0
  g.world.addTrain(t)
  stand(g, t)
  g.track.trip(t).powod = null
  if (stationOf(g, t)) t.status = 'stacja'
  if (t.layer === 'bus' && t.driver) nowyKurs(g, t)
  const {x, y} = headTile(motion)
  g.out.chunk(chunkAt(x, y), 'pociagi', [g.trainInfo(t)])
  g.motionChanged.add(t)
  dajZnacWlascicielowi(g, t)
}

export const garazInfo = ({cars, garaz}: Train): GarazInfo | undefined =>
  garaz && {
    powod: garaz.powod,
    cena: garaz.gratis || garaz.dokad !== undefined ? 0 : cenaLawety(cars),
    ...(garaz.dokad !== undefined && {dokad: garaz.dokad, bedzie: garaz.bedzie}),
    ...(garaz.czeka && {czeka: garaz.czeka}),
    ...(garaz.nowy && {nowy: garaz.nowy})
  }

/** Laweta rusza z garażu. Zmiana celu w drodze nic już nie kosztuje. */
export function wyslij(g: Game, t: Train, s: Station): void {
  const {x, y} = headTile(t.motion)
  const garaz = t.garaz!
  garaz.dokad = s.id
  garaz.bedzie = g.time + czasLawety(distance(x, y, s.x, s.y))
  delete garaz.czeka
  // Kto sam wybrał inny przystanek, tego nie obowiązuje już kolejka przed bramą
  delete garaz.brama
  delete garaz.nowy
  g.world.touch('pociag', t)
  dajZnacWlascicielowi(g, t)
}

/** Zajezdnia, w której go kupiono, a gdy jej już nie ma, przystanek */
function gdzieStanie(g: Game, t: Train, s: Station): Motion | null {
  const brama = t.garaz!.brama === undefined ? undefined : g.world.buildings.get(t.garaz!.brama)
  return brama && zajezdnia(brama.type) ? miejsceWZajezdni(g, brama, t.layer, specOf(t).length) : placeAt(g, s, specOf(t).length, t)
}

/** Co sekundę: lawety, które dojechały, stawiają pojazdy na torze */
export function stepGaraz(g: Game): void {
  for (const t of g.world.garaz.values()) {
    const garaz = t.garaz!
    if (garaz.dokad === undefined || garaz.bedzie! > g.time) continue
    const owner = g.world.players.get(t.owner)
    const s = g.world.stations.get(garaz.dokad)
    if (!s) {
      delete garaz.dokad
      delete garaz.bedzie
      delete garaz.czeka
      // Za kurs na przystanek, którego już nie ma, drugi raz się nie płaci
      garaz.gratis = true
      garaz.powod = 'Przystanek zniknął, zanim dojechała laweta.'
      g.world.touch('pociag', t)
      dajZnacWlascicielowi(g, t)
      if (owner) tellLater(g, owner, msg('Laweta nie znalazła przystanku. {pociag} dalej czeka w garażu.', {pociag: t.name}))
      continue
    }
    const motion = gdzieStanie(g, t, s)
    if (motion && garaz.nowy) {
      zGarazu(g, t, motion, true)
      continue
    }
    if (motion) {
      zGarazu(g, t, motion)
      // Mechanik jest na miejscu, więc zamówione wagony i ulepszenia nie czekają na następny postój
      if (t.zamowienia) zrealizuj(g, t, s)
      if (owner) tellLater(g, owner, msg('{pociag} jest już na przystanku {stacja}.', {pociag: t.name, stacja: s.name}))
      continue
    }
    garaz.bedzie = g.time + PONOWNIE_MS
    if (garaz.czeka) continue
    garaz.czeka = true
    g.world.touch('pociag', t)
    dajZnacWlascicielowi(g, t)
    // Przy kupionych naraz to zwykła kolejka, a nie kłopot, o którym trzeba pisać
    if (owner && !garaz.nowy)
      tellLater(
        g,
        owner,
        msg('Laweta z pojazdem {pociag} czeka przy przystanku {stacja}, aż zwolni się tor.', {pociag: t.name, stacja: s.name})
      )
  }
}
