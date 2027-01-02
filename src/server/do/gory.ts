import type {StampId} from '../../shared/album.ts'
import {hourAt, yearAt} from '../../shared/climate.ts'
import {yearIn} from '../../shared/biomy.ts'
import {msg} from '../../shared/i18n/tlumacz.ts'
import {metry, nagrodaZaSzczyt, type Szczyt, szczytPod} from '../../shared/szczyty.ts'
import {chunkAt} from '../../shared/geo.ts'
import type {Game} from '../game.ts'
import type {Player} from '../types.ts'
import {paste} from './album.ts'

/** Od tylu metrów szczyt liczy się do najwyższych */
const HIGH = 2200
const CROWN = 10
/** Kto stoi pod krzyżem, ten przysyła krok za krokiem, a pieczątkę przybija się raz */
const STAMP_MS = 4000

/** Za co należy się pieczątka na tym szczycie w tej chwili */
function stampsFor(g: Game, p: Player, s: Szczyt): StampId[] {
  const hour = hourAt(g.time)
  const {snow} = yearIn(g.world.biome(s.x, s.y), yearAt(g.time))
  return [
    s.typ === 'krzyz' ? 'gora-krzyz' : 'gora-schronisko',
    ...(metry(s.high) >= HIGH ? (['gora-wysoka'] as const) : []),
    ...(hour > 22 || hour < 4 ? (['gora-noc'] as const) : []),
    ...(hour >= 5 && hour < 7 ? (['gora-wschod'] as const) : []),
    ...(snow > 0.5 ? (['gora-zima'] as const) : []),
    ...((p.szczyty?.length ?? 0) >= CROWN ? (['gora-korona'] as const) : [])
  ]
}

/** Ktoś wszedł na zbocze. Jeśli to sam szczyt, widzi stamtąd pół okolicy, a za pierwszym razem dostaje też nagrodę. */
export function onSlope(g: Game, p: Player): void {
  const s = szczytPod(g.world.gen, p.x, p.y)
  if (!s || !g.ready(p, 'szczyt', STAMP_MS)) return
  g.lookFrom(p, s)
  if (!p.szczyty?.includes(s.id)) {
    p.szczyty = [...(p.szczyty ?? []), s.id]
    g.tell(p, {szczyty: p.szczyty})
    const prize = nagrodaZaSzczyt(s)
    g.earn(p, prize, 'misje')
    g.experience(p, 8 + Math.round(s.high * 2), 'przygody')
    g.bump(p, 'szczyty')
    g.out.chunk(chunkAt(p.x, p.y), 'efekt', {
      t: 'brawo',
      player: p.id,
      text: msg('{nazwa}, {m} m. Nagroda {ile:zl}, widok gratis.', {nazwa: msg(s.name), m: metry(s.high), ile: prize})
    })
    g.world.touch('gracz', p)
  }
  for (const stamp of stampsFor(g, p, s)) paste(g, p, stamp)
}
