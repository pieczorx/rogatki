import {yearAt} from '../../shared/climate.ts'
import {hash} from '../../shared/random.ts'
import {frozenAt, type RailTrouble, SEASON_NEWS, TROUBLE_NEWS, troubleAt} from '../../shared/seasons.ts'
import type {Game} from '../game.ts'
import type {Player} from '../types.ts'

/** Najbliższe pole, na którym da się stanąć */
export function shore(g: Game, x: number, y: number): {x: number; y: number} | null {
  for (let r = 1; r <= 40; r++) {
    // Kolejne kwadraty wokół, każdy tylko po obwodzie
    for (let i = -r; i <= r; i++) {
      for (const [dx, dy] of [
        [i, -r],
        [i, r],
        [-r, i],
        [r, i]
      ] as const) {
        const at = {x: Math.floor(x) + dx + 0.5, y: Math.floor(y) + dy + 0.5}
        if (g.canStand(at.x, at.y) && !g.world.blocked(Math.floor(at.x), Math.floor(at.y))) return at
      }
    }
  }
  return null
}

/** Stawia na brzegu kogoś, pod kim nie ma już lodu */
function rescue(g: Game, p: Player): void {
  const at = shore(g, p.x, p.y)
  if (!at) return
  g.teleport(p, at.x, at.y)
  g.toast(p, 'Lód puścił. Na szczęście brzeg nie.')
}

export interface Climate {
  season: string
  trouble: RailTrouble
  frozen: boolean
  /** Kiedy ostatnio był o tym komunikat */
  said: Partial<Record<RailTrouble, number>>
}

export const climateAt = (time: number): Climate => ({
  season: yearAt(time).season,
  trouble: troubleAt(time),
  frozen: frozenAt(time),
  said: {}
})

/** Ten sam komunikat najwyżej raz na tyle, choćby deszcz padał na zmianę */
const REPEAT_MS = 10 * 60_000

/** Raz na sekundę: zapowiedzi i odwilż */
export function stepSeasons(g: Game): void {
  const {climate: was, time} = g
  const {season} = yearAt(time)
  if (season !== was.season) {
    was.season = season
    g.out.all('megafon', SEASON_NEWS[season])
  }
  const trouble = troubleAt(time)
  if (trouble !== was.trouble) {
    const before = was.trouble
    was.trouble = trouble
    const news = TROUBLE_NEWS[trouble]
    // Koniec upału albo deszczu każdy widzi sam, a koniec zimy warto ogłosić
    const matters = trouble !== 'brak' || before === 'snieg' || before === 'zamiec'
    if (matters && news.length && time - (was.said[trouble] ?? 0) > REPEAT_MS) {
      was.said[trouble] = time
      g.out.all('megafon', news[hash(Math.floor(time / REPEAT_MS), 7) % news.length]!)
    }
  }
  const frozen = frozenAt(time)
  if (frozen === was.frozen) return
  was.frozen = frozen
  if (frozen) g.out.all('megafon', 'Lód trzyma. Przeręble w cenie wędki.')
  // Kto pływa w morzu, ten robi to z własnej woli
  else
    for (const s of g.sessions.values())
      if (s.player.riding === null && s.player.statek === null && !g.swimmers.has(s) && !g.canStand(s.player.x, s.player.y))
        rescue(g, s.player)
}
