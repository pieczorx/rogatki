import {REFUND} from '../../shared/balance.ts'
import {chunkAt, type Dir, hasDir, opposite} from '../../shared/geo.ts'
import {msg} from '../../shared/i18n/tlumacz.ts'
import {miejsce} from '../../shared/kursy.ts'
import {headTile} from '../../shared/motion.ts'
import {naPrzeciw, polaToru} from '../../shared/przystanki.ts'
import {poSzynach} from '../../shared/rail.ts'
import {SIGNAL_COST} from '../../shared/semafory.ts'
import {ZNAK_COST} from '../../shared/strzalki.ts'
import {type Game, refuse} from '../game.ts'
import {defy, dropSignal, isSwitch, signalInfo, signalsChanged} from '../sim/semafory.ts'
import {odcinekOd, odswiezStrzalki, torZnaku} from '../sim/strzalki.ts'
import {ruszNaCzerwonym} from '../sim/tramwaje.ts'
import {rehearse} from '../sim/zasieg.ts'
import type {Player, Signal, Station} from '../types.ts'
import {signalId} from '../world.ts'
import {wolno, zwroc} from '../zgody.ts'
import {dir, type Doer, needNear, tile} from './wejscie.ts'

/** Tyle milisekund wolno po postawieniu znaku sprawdzać, komu odciął drogę */
const NA_KURSY = 8

/** Znak kierunku działa na całym odcinku, więc staje tylko tam, gdzie wiadomo, o który odcinek chodzi i że da się z niego wrócić */
function sprawdzOdcinek(g: Game, x: number, y: number, d: Dir): void {
  const s = {x, y, dir: d}
  const o = odcinekOd(g, s) ?? refuse('Znak kierunku stoi przy torze, który biegnie dalej w obie strony')
  if (o.slepy) refuse('Ten tor kończy się ślepo: kto wjechałby tu zgodnie ze znakiem, już by nie wrócił')
  const layer = torZnaku(g, s)
  const inny = o.pola.map(q => g.world.jednaStrona[layer].get(g.world.klucz(layer, q.x, q.y, q.d))).find(Boolean)
  if (!inny) return
  const zgodny = o.pola.some(q => g.world.jednaStrona[layer].get(g.world.klucz(layer, q.x, q.y, q.d))?.d === q.d)
  refuse(zgodny ? 'Ten odcinek jest już jednokierunkowy' : 'Na tym odcinku stoi już znak w drugą stronę. Najpierw go zburz.')
}

/** Mówi, których kursów nowy znak już nie przepuści: lepiej usłyszeć to od razu niż od stojącego pociągu */
function komuOdcial(g: Game, p: Player, s: Signal): void {
  const until = performance.now() + NA_KURSY
  const layer = torZnaku(g, s)
  const siec = g.network.component(layer, s.x, s.y, s.dir)
  for (const t of g.world.trains.values()) {
    if (performance.now() > until) return
    if (t.layer !== layer || t.driver?.kind !== 'maszynista' || t.stops.length < 2 || t.status === 'brak-trasy') continue
    const {x, y} = headTile(t.motion)
    if (g.network.component(layer, x, y) !== siec) continue
    const stops = t.stops.flatMap(id => g.world.stations.get(id) ?? [])
    if (stops.length < t.stops.length) continue
    const {fault} = rehearse(g, t, stops, t.tryb ?? 'petla', miejsce(t), until)
    if (!fault?.znak) continue
    g.toast(
      p,
      msg('Ten znak odcina kurs: {pociag} nie dojedzie już do przystanku {stacja}.', {pociag: t.name, stacja: fault.do!.name}),
      'zle'
    )
    return
  }
}

function placeSignal(g: Game, p: Player, x: number, y: number, d: Dir, strzalka: boolean, sama = false): void {
  const w = g.world
  needNear(p, x, y)
  const mask = hasDir(w.rail(x, y), d) ? w.rail(x, y) : w.tram(x, y)
  if (!hasDir(mask, d)) refuse('Semafor stoi przy torze i patrzy wzdłuż niego')
  if (w.wiadukt(x, y)) refuse(strzalka ? 'Na wiadukcie i pod nim znak się nie zmieści' : 'Na wiadukcie i pod nim semafor się nie zmieści')
  if (isSwitch(mask))
    refuse(
      strzalka ? 'Na zwrotnicy znak nie stanie: postaw go na torze za nią' : 'Na zwrotnicy semafor nie stanie: postaw go pole wcześniej'
    )
  if (w.road(x, y)) refuse('Na przejeździe stoją już rogatki')
  if (!wolno(g, p, w.trackOwner(x, y)))
    refuse(strzalka ? 'Znak kierunku stawia się przy własnym torze' : 'Semafor stawia się przy własnym torze')
  if (w.signals.has(signalId(x, y, d))) refuse('W tę stronę semafor już tu stoi')
  if (strzalka) sprawdzOdcinek(g, x, y, d)
  g.charge(p, strzalka ? ZNAK_COST : SIGNAL_COST, 'tory')
  const s: Signal = {id: signalId(x, y, d), x, y, dir: d, owner: p.id, red: false, ...(strzalka && {strzalka: true, ...(sama && {sama})})}
  w.addSignal(s)
  signalsChanged(g, x, y)
  g.out.chunk(chunkAt(x, y), 'semafor', signalInfo(s))
  g.experience(p, 3, 'budowa')
  if (!strzalka) return g.bump(p, 'semafory')
  odswiezStrzalki(g)
  komuOdcial(g, p, s)
}

function removeSignal(g: Game, p: Player, x: number, y: number, d: Dir): void {
  needNear(p, x, y)
  const s = g.world.signals.get(signalId(x, y, d)) ?? refuse('Tu nie ma semafora')
  // Przy własnym torze wolno zdjąć także ten, który postawił gość
  if (!wolno(g, p, s.owner) && !wolno(g, p, g.world.trackOwner(x, y))) refuse(s.strzalka ? 'To nie twój znak' : 'To nie twój semafor')
  dropSignal(g, s)
  signalsChanged(g, x, y)
  zwroc(g, p, s.owner, (s.strzalka ? ZNAK_COST : SIGNAL_COST) * REFUND, 'tory')
}

/**
 * Nowy peron tylko przy jednym z dwóch torów. Znak, który przyszedł razem z torami, wpuszczałby do niego z jednej strony, a kto
 * tu zawraca, musi wjechać i z drugiej. Znak postawiony ręcznie zostaje, bo ktoś tak chciał.
 */
export function ustapPeronowi(g: Game, p: Player, s: Station): void {
  if (!poSzynach(s.layer) || naPrzeciw(g.world, s)) return
  const strony = g.world.jednaStrona[s.layer]
  const znaki = new Set(
    polaToru(s).flatMap(q => [s.axis, opposite(s.axis)].flatMap(d => strony.get(g.world.klucz(s.layer, q.x, q.y, d))?.znak ?? []))
  )
  for (const id of znaki) {
    const znak = g.world.signals.get(id)
    if (!znak?.sama) continue
    dropSignal(g, znak)
    signalsChanged(g, znak.x, znak.y)
    zwroc(g, p, znak.owner, ZNAK_COST, 'tory')
    g.toast(p, 'Peron jest tylko przy jednym torze, więc zniknął z niego znak kierunku. Pociągi wjadą tu z obu stron.', 'info')
  }
  if (znaki.size) odswiezStrzalki(g)
}

/** Stawianie i zdejmowanie semaforów, jazda na czerwonym i zamykanie torów przed obcymi */
export const doSignals: Doer = (g, p, a) => {
  switch (a.t) {
    case 'semafor': {
      const at = tile(a.x, a.y)
      placeSignal(g, p, at.x, at.y, dir(a.dir), a.strzalka === true, a.sama === true)
      return {ok: true}
    }
    case 'zburz-semafor': {
      const at = tile(a.x, a.y)
      removeSignal(g, p, at.x, at.y, dir(a.dir))
      return {ok: true}
    }
    case 'na-czerwonym': {
      const t = p.riding === null ? undefined : g.world.trains.get(p.riding)
      if (!t || t.driver?.kind !== 'gracz' || t.driver.id !== p.id) return refuse('Nie prowadzisz pociągu')
      if (!defy(g, t) && !ruszNaCzerwonym(g, t)) refuse('Przed pociągiem nie ma czerwonego')
      return {ok: true}
    }
    case 'tylko-moje':
      p.closed = a.on === true
      if (p.closed) g.track.closed.add(p.id)
      else g.track.closed.delete(p.id)
      g.tell(p, {closed: p.closed})
      g.world.touch('gracz', p)
      return {ok: true}
    default:
      return undefined
  }
}
