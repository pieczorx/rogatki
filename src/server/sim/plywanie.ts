import {GEARS} from '../../shared/characters.ts'
import {chunkAt} from '../../shared/geo.ts'
import {WAVE_MS} from '../../shared/wypadek.ts'
import {Terrain} from '../../shared/worldgen.ts'
import {mount} from '../do/fun.ts'
import type {Game, Session} from '../game.ts'
import {shore} from './seasons.ts'
import {homeOf} from './wypadki.ts'

/** Co tyle pól licznik idzie do bazy, a nie po każdym ruchu ręką */
const COUNT = 5

function leave(g: Game, s: Session): void {
  g.swimmers.delete(s)
  s.deepSince = 0
  const {stowed, player} = s
  s.stowed = null
  if (!stowed || player.gear !== null || player.riding !== null || player.auto !== null || player.statek !== null) return
  // Sanki mogły w tym czasie stracić śnieg, a wtedy po prostu zostają w bagażu
  if (!GEARS[stowed].snow) mount(g, player, stowed)
}

/** Po każdym kroku kogoś, kto jest w wodzie albo właśnie z niej wyszedł */
export function swim(g: Game, s: Session, move: number): void {
  const p = s.player
  if (!g.canSwim(p.x, p.y)) {
    leave(g, s)
    return
  }
  if (!g.swimmers.has(s)) {
    g.swimmers.add(s)
    if (p.gear !== null) {
      // Pojazd z jazdy próbnej zostaje na brzegu, bo jest z salonu
      s.stowed = p.gears.includes(p.gear) ? p.gear : null
      mount(g, p, null)
    }
  }
  s.swum += move
  if (s.swum < COUNT) return
  const whole = Math.floor(s.swum)
  s.swum -= whole
  g.bump(p, 'plywanie', whole)
}

/** Co sekundę: z głębokiego oceanu fala wyrzuca na brzeg, bo wpław nie ma dokąd dopłynąć */
export function stepSwim(g: Game): void {
  for (const s of g.swimmers) {
    const p = s.player
    if (p.riding !== null || p.auto !== null || p.statek !== null || !g.canSwim(p.x, p.y)) {
      leave(g, s)
      continue
    }
    if (g.world.kind(Math.floor(p.x), Math.floor(p.y)) !== Terrain.OCEAN) {
      s.deepSince = 0
      continue
    }
    if (!s.deepSince) {
      s.deepSince = g.time
      g.toast(p, 'Tu jest głęboko. Fala już cię widzi.')
      continue
    }
    if (g.time - s.deepSince < WAVE_MS) continue
    g.out.chunk(chunkAt(p.x, p.y), 'efekt', {t: 'chlup', x: p.x, y: p.y})
    const at = shore(g, p.x, p.y) ?? homeOf(g, p)
    leave(g, s)
    g.teleport(p, at.x, at.y)
    g.toast(p, 'Fala odstawiła cię na brzeg. Reklamacji nie przyjmuje.')
  }
}
