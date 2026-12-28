import {afterEach, beforeEach, describe, expect, it} from 'vitest'
import {ui} from '../src/client/state.ts'
import {world} from '../src/client/world.ts'
import type {Player} from '../src/server/types.ts'
import {SEASON_MS} from '../src/shared/climate.ts'
import {CHUNK, chunkAt} from '../src/shared/geo.ts'
import {TestGame} from './pomoc.ts'

const SUMMER = 1_800_000_000_000 + SEASON_MS * 1.5

let g: TestGame
let p: Player

beforeEach(() => {
  g = new TestGame()
  g.now = SUMMER
  g.run(0.1)
  p = g.join('ala')
  world.reset(g.world.gen.seed)
  ui.clockShift = g.now - Date.now()
})
afterEach(() => {
  ui.me = null
})

describe('własna postać', () => {
  const FAR = 6 * CHUNK

  it('nie znika po długim marszu, choć serwer nie odsyła jej własnego ruchu', () => {
    const other = g.join('ola')
    ui.me = g.game.meOf(p)
    world.putPlayers([g.game.playerInfo(p), g.game.playerInfo(other)])
    // Serwer przesuwa środek razem z postacią, a sprzątanie idzie kilka razy na sekundę
    for (let x = p.x; x < p.x + FAR; x += CHUNK / 2) {
      world.center = chunkAt(x, p.y)
      world.forgetFar()
    }
    expect(world.players.has(p.id)).toBe(true)
    expect(world.players.has(other.id)).toBe(false)
  })

  it('zostaje po pożegnaniu ze starego połączenia, a znika dopiero z całym światem', () => {
    ui.me = g.game.meOf(p)
    world.putPlayers([g.game.playerInfo(p)])
    world.removePlayer(p.id)
    expect(world.players.has(p.id)).toBe(true)
    world.reset(g.world.gen.seed)
    expect(world.players.has(p.id)).toBe(false)
  })
})
