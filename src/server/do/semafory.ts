import {REFUND} from '../../shared/balance.ts'
import {chunkAt, type Dir, hasDir} from '../../shared/geo.ts'
import {SIGNAL_COST} from '../../shared/semafory.ts'
import {type Game, refuse} from '../game.ts'
import {defy, dropSignal, isSwitch, signalInfo, signalsChanged} from '../sim/semafory.ts'
import {ruszNaCzerwonym} from '../sim/tramwaje.ts'
import type {Player} from '../types.ts'
import {signalId} from '../world.ts'
import {wolno, zwroc} from '../zgody.ts'
import {dir, type Doer, needNear, tile} from './wejscie.ts'

function placeSignal(g: Game, p: Player, x: number, y: number, d: Dir): void {
  const w = g.world
  needNear(p, x, y)
  const mask = hasDir(w.rail(x, y), d) ? w.rail(x, y) : w.tram(x, y)
  if (!hasDir(mask, d)) refuse('Semafor stoi przy torze i patrzy wzdłuż niego')
  if (w.wiadukt(x, y)) refuse('Na wiadukcie i pod nim semafor się nie zmieści')
  if (isSwitch(mask)) refuse('Na zwrotnicy semafor nie stanie: postaw go pole wcześniej')
  if (w.road(x, y)) refuse('Na przejeździe stoją już rogatki')
  if (!wolno(g, p, w.trackOwner(x, y))) refuse('Semafor stawia się przy własnym torze')
  if (w.signals.has(signalId(x, y, d))) refuse('W tę stronę semafor już tu stoi')
  g.charge(p, SIGNAL_COST, 'tory')
  const s = {id: signalId(x, y, d), x, y, dir: d, owner: p.id, red: false}
  w.addSignal(s)
  signalsChanged(g, x, y)
  g.out.chunk(chunkAt(x, y), 'semafor', signalInfo(s))
  g.bump(p, 'semafory')
  g.experience(p, 3)
}

function removeSignal(g: Game, p: Player, x: number, y: number, d: Dir): void {
  needNear(p, x, y)
  const s = g.world.signals.get(signalId(x, y, d)) ?? refuse('Tu nie ma semafora')
  // Przy własnym torze wolno zdjąć także ten, który postawił gość
  if (!wolno(g, p, s.owner) && !wolno(g, p, g.world.trackOwner(x, y))) refuse('To nie twój semafor')
  dropSignal(g, s)
  signalsChanged(g, x, y)
  zwroc(g, p, s.owner, SIGNAL_COST * REFUND, 'tory')
}

/** Stawianie i zdejmowanie semaforów, jazda na czerwonym i zamykanie torów przed obcymi */
export const doSignals: Doer = (g, p, a) => {
  switch (a.t) {
    case 'semafor': {
      const at = tile(a.x, a.y)
      placeSignal(g, p, at.x, at.y, dir(a.dir))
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
