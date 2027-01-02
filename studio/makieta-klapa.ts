import {BODIES, type BodyId, CAVE_WEAR, FACES, HAIR_COLORS, type HairId, HAIRS, type Look} from '../src/shared/ludzie.ts'
import {ROADS} from '../src/shared/drogi.ts'
import {DX, DY} from '../src/shared/geo.ts'
import type {BridgeInfo, PlayerInfo} from '../src/shared/protocol.ts'
import {LIFT_MS, stopyNaKlapie} from '../src/shared/zwodzone.ts'
import {serverNow} from '../src/client/state.ts'
import {world} from '../src/client/world.ts'

// Most zwodzony z ludźmi na krawędzi: `klapa=6` tylu wisi, `otwarty=0.5` stoi w połowie, a bez tego rusza się w kółko.
// `most=191` stawia go na miejscu innego mostu z makiety, `typ=taler` zmienia rodzaj.

const TRWA = 9000
const ludzik = (i: number): Look => ({
  body: Object.keys(BODIES)[i % 5] as BodyId,
  skin: [2, 6, 0, 10, 4, 8, 1, 11, 3, 7][i % 10]!,
  face: i % FACES.length,
  hair: Object.keys(HAIRS)[i % Object.keys(HAIRS).length] as HairId,
  hairColor: (i * 5 + 2) % HAIR_COLORS.length,
  beard: 'brak',
  wear: CAVE_WEAR
})

export function podniesMost(ilu: number, query: URLSearchParams): () => void {
  const stary = world.bridges.get(Number(query.get('most') ?? 190))!
  world.removeBridge(stary.id)
  const b: BridgeInfo = {id: 700_000, type: query.get('typ') ?? 'zwodzony', owner: 1, x: stary.x, y: stary.y, dir: stary.dir, n: stary.n}
  const asfalt = ROADS.find(r => r.key === 'asfalt')!.id
  const maska = (1 << b.dir) | (1 << (b.dir + 4) % 8)
  world.putBridge(b)
  world.setTiles(
    Array.from({length: b.n + 6}, (_, i) => [b.x + DX[b.dir] * (i - 3), b.y + DY[b.dir] * (i - 3), 0, 0, maska, 0, asfalt, 0]).flat()
  )
  const ludzie = Array.from({length: ilu}, (_, i): PlayerInfo => {
    const m = Number(query.get('od') ?? 0) + i
    return {id: 800_000 + i, name: '', country: '', look: ludzik(i), level: 1, ...stopyNaKlapie(b, m), riding: null, wisi: {most: b.id, m}}
  })
  world.putPlayers(ludzie)
  const stoi = query.has('otwarty') ? Number(query.get('otwarty')) : null
  const start = serverNow()
  return () => {
    const t = serverNow()
    const k = stoi ?? Math.max(0, Math.min(1, 1.6 * Math.sin(((t - start) / TRWA) * Math.PI * 2)))
    b.lift = {to: 'gora', at: t - LIFT_MS * k}
    if (k === 0) b.lift = {to: 'dzwoni', at: t}
    world.putBridge({...b})
  }
}
