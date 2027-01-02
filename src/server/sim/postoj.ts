import {DX, DY, type Point, tileOf} from '../../shared/geo.ts'
import {type Msg, msg} from '../../shared/i18n/tlumacz.ts'
import {headingAt, headTile, tilesIn, tileAt} from '../../shared/motion.ts'
import type {Powod} from '../../shared/protocol.ts'
import {poSzynach} from '../../shared/rail.ts'
import {defaultExit, planLoop} from '../../shared/semafory.ts'
import type {Game} from '../game.ts'
import type {Station, Train} from '../types.ts'
import {closedTo} from './kraksy.ts'
import {ileNaMijanke, najdluzszy, zaKrotka} from './mijanie.ts'
import {course, viewOf} from './semafory.ts'
import {specOf} from './trains.ts'
import {powodPrzerwy} from './wyrwa.ts'
import {dlaczegoNie} from './zasieg.ts'

/** Pojazd, który stoi, mówi po ludzku, na co czeka. Krótkich postojów nikt nie musi tłumaczyć. */

/** Tyle trwa chwila: światła i mijanka zwykle zdążą się w niej zmienić */
export const CHWILA_MS = 4000
/** Tak daleko od miejsca spotkania szuka się prostego kawałka na mijankę, co tyle pól */
const OKOLICA = 60
const CO = 4

const sameText = (a: Msg, b: Msg): boolean => JSON.stringify(a) === JSON.stringify(b)

/** Zapisuje powód i rozsyła opis tylko wtedy, gdy naprawdę się zmienił */
export function tlumacz(g: Game, t: Train, powod: Powod | null): void {
  const trip = g.track.trip(t)
  const old = trip.powod
  const ten = old && powod && old.x === powod.x && old.y === powod.y && old.drugi?.id === powod.drugi?.id
  if (old === powod || (ten && sameText(old.text, powod.text))) return
  // Światła, auto, znowu światła: dla gracza to jeden postój
  if (!old) trip.powodOd = g.time
  trip.powod = powod
  g.trainsChanged.add(t)
}

const tutaj = (t: Train, text: Msg): Powod => ({text, ...headTile(t.motion)})

/** Najbliższe miejsce na drodze pojazdu, w którym zmieści się mijanka; gdy nie ma żadnego, tam, gdzie stoi */
function naMijanke(g: Game, t: Train): Point {
  const at = headTile(t.motion)
  if (!poSzynach(t.layer)) return at
  const przed = course(g, t, OKOLICA).map(tileOf)
  const za = g.track.under(t).map(tileOf)
  for (let i = 0; i < Math.max(przed.length, za.length); i += CO) {
    for (const p of [przed[i], za[i]]) if (p && 'path' in planLoop(g.world, t.layer, p.x, p.y, {tunnels: false})) return p
  }
  return at
}

const mijanki = new WeakMap<Train, {foe: Train; at: Point}>()

/** Dlaczego pojazd stoi przed drugim pojazdem, razem z odnośnikiem do tamtego i jego właściciela */
export const czekaNa = (g: Game, t: Train, foe: Train): Powod => ({...stoiPrzed(g, t, foe), drugi: ktoZagradza(g, t, foe)})

export const ktoZagradza = (g: Game, t: Train, foe: Train): Powod['drugi'] => ({
  id: foe.id,
  name: foe.name,
  ...(foe.owner !== t.owner && {kto: g.nameOf(foe.owner)})
})

function stoiPrzed(g: Game, t: Train, foe: Train): Powod {
  const drugi = foe.name
  const at = headTile(foe.motion)
  if (g.track.trip(t).yields?.to === foe) return tutaj(t, msg('Ustępuje: czeka na mijance, aż przejedzie {drugi}.', {drugi}))
  if (foe.status === 'wykolejony') return {text: msg('Czeka, aż dźwig pozbiera z torów {drugi}.', {drugi}), ...at}
  const krotka = zaKrotka(g, t)
  if (krotka) {
    const n = ileNaMijanke(najdluzszy(g, t))
    const text = msg(
      'Czeka, bo mijanka jest za krótka: ma {a} {a|pole|pola|pól}, a najdłuższy skład tej linii potrzebuje {n}. Wydłuż ją.',
      {a: krotka.pol, n}
    )
    return {text, ...krotka.at, rada: 'tor'}
  }
  if (g.track.trip(foe).wait?.by === t) {
    // Szukanie miejsca na mijankę trochę trwa, a para stoi tak samo przez wiele sekund
    let known = mijanki.get(t)
    if (known?.foe !== foe) mijanki.set(t, (known = {foe, at: naMijanke(g, t)}))
    return {text: msg('Stoi nos w nos z pojazdem {drugi} i nie ma go gdzie ominąć. Pomoże mijanka.', {drugi}), ...known.at, rada: 'mijanka'}
  }
  if (!foe.motion.v && !foe.driver) {
    const cudzy = foe.owner !== t.owner
    return {
      text: cudzy
        ? msg('Tor zajmuje pojazd {drugi}, który tu zaparkował. Należy do: {kto}.', {drugi, kto: g.nameOf(foe.owner)})
        : msg('Tor zajmuje {drugi}, bo stoi tu bez maszynisty.', {drugi}),
      ...at,
      ...(cudzy && g.world.wlascicielKlucza(g.track.under(foe)[0]!) === t.owner && {zawadza: foe.id})
    }
  }
  const droga = course(g, t, OKOLICA)
  const pod = g.track.under(foe)
  const [czolo, ogon] = [droga.indexOf(pod[0]!), droga.indexOf(pod.at(-1)!)]
  if (ogon >= 0 && (czolo < 0 || ogon < czolo)) return {text: msg('Czeka, aż {drugi} z przodu odjedzie kawałek dalej.', {drugi}), ...at}
  return {text: msg('Czeka, aż {drugi} zjedzie z jednego toru.', {drugi}), ...at}
}

const zbadane = new WeakMap<Train, string>()

/** Maszynista nie ma dokąd jechać. Szukanie przyczyny kosztuje, więc do zmiany torów wystarczy raz. */
export function bezDrogi(g: Game, t: Train, goal: Station | undefined): void {
  const {x, y} = headTile(t.motion)
  const key = `${g.network.stamp(t.layer, x, y, headingAt(t.motion, t.motion.seg))} ${goal?.id} ${x} ${y} ${t.przerwa?.x} ${t.przerwa?.y}`
  if (zbadane.get(t) === key && g.track.trip(t).powod) return
  zbadane.set(t, key)
  tlumacz(
    g,
    t,
    goal ? (powodPrzerwy(t, goal) ?? dlaczegoNie(g, t, goal)) : tutaj(t, msg('W kursie zostało za mało przystanków. Ułóż go jeszcze raz.'))
  )
}

export const naBocznicy = (g: Game, t: Train): void =>
  tlumacz(
    g,
    t,
    tutaj(
      t,
      t.layer === 'woda'
        ? 'Armatora dawno nie było, więc kapitan czeka na niego przy brzegu.'
        : 'Właściciela dawno nie było, więc maszynista czeka na niego na bocznicy.'
    )
  )

export const wKorku = (g: Game, t: Train, red: boolean): void =>
  tlumacz(g, t, tutaj(t, red ? msg('Czeka na zielone światło.') : msg('Ktoś stoi na torach: auto albo pieszy.')))

/** Gracz daje gaz, a pojazd ani drgnie: mówi, czego brakuje na następnym polu */
export function niePojedzie(g: Game, t: Train): void {
  const m = t.motion
  const last = tilesIn(m) - 1
  const at = tileAt(m, last)
  const heading = headingAt(m, last)
  const d = heading === null ? null : defaultExit(viewOf(g, t.layer), at.x, at.y, heading, t.steer)
  if (d === null) return tlumacz(g, t, {text: msg('Dalej nie ma toru. Zmień kierunek i jedź z powrotem.'), ...at})
  const to = {x: at.x + DX[d], y: at.y + DY[d]}
  if (specOf(t).electric && !g.world.drut(t.layer, to.x, to.y, d))
    return tlumacz(g, t, {text: msg('Nad dalszym torem nie ma drutu, a ten pojazd jeździ na prąd.'), ...to, rada: 'drut'})
  if (closedTo(g, t)?.(to.x, to.y, d))
    tlumacz(g, t, {
      text: msg('Dalej tor prywatny: {kto} wpuszcza tylko swoje pociągi i znajomych ze zgodą.', {
        kto: g.nameOf(g.world.wlascicielToru(t.layer, to.x, to.y, d))
      }),
      ...to
    })
}
