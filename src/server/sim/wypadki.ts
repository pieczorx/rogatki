import {chunkAt} from '../../shared/geo.ts'
import type {Game} from '../game.ts'
import type {Player} from '../types.ts'

/** Jaką część gotówki zostawia się w szpitalu i ile najwyżej */
const HOSPITAL = 0.08
const HOSPITAL_MOST = 5000

/** Miejsce, w którym gracz wraca do życia: przy własnym budynku, a bez niego tam, gdzie zaczyna każdy */
export function homeOf(g: Game, p: Player): {x: number; y: number} {
  for (const b of g.world.buildings.values()) {
    if (b.owner !== p.id) continue
    for (let far = 1; far <= 4; far++) {
      for (const [dx, dy] of [
        [0, far],
        [far, 0],
        [0, -far],
        [-far, 0]
      ] as const) {
        const [x, y] = [b.x + dx, b.y + dy]
        if (g.canStand(x, y) && !g.world.blocked(x, y) && !g.world.rail(x, y)) return {x: x + 0.5, y: y + 0.5}
      }
    }
  }
  return g.spawnSpot()
}

/** Ktoś wpadł pod pociąg albo auto: kawałki lecą z pędem `v` w stronę `angle`, a postać budzi się u siebie, biedniejsza */
export function runOver(g: Game, p: Player, angle: number, v: number): void {
  g.out.chunk(chunkAt(p.x, p.y), 'efekt', {t: 'rozjechany', x: p.x, y: p.y, angle, v, player: p.id, look: p.look})
  const bill = Math.min(HOSPITAL_MOST, Math.max(0, Math.round(p.money * HOSPITAL)))
  if (bill) g.earn(p, -bill)
  g.toast(p, bill ? `Składanie w całość: ${bill.toLocaleString('pl-PL')} zł` : 'Składanie w całość na koszt gminy', 'zle')
  g.bump(p, 'rozjechany')
  const home = homeOf(g, p)
  g.teleport(p, home.x, home.y)
}

/** Co takt: kto stoi na torze przed jadącym pociągiem, ten właśnie przestaje */
export function stepAccidents(_g: Game): void {}
