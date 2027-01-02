import {
  BITE_GRACE,
  BITE_MS,
  type FishId,
  fishOf,
  fishPrice,
  MAX_TAPS,
  pickFish,
  pullSeed,
  replayPull,
  type WaterKind,
  waterNear
} from '../../shared/fish.ts'
import {traitOf} from '../../shared/catalog/rzeczy.ts'
import {statekType} from '../../shared/catalog/statki.ts'
import {type Msg, msg} from '../../shared/i18n/tlumacz.ts'
import {planksAt} from '../../shared/pomosty.ts'
import type {Catch} from '../../shared/protocol.ts'
import {skutek} from '../../shared/skutki.ts'
import {zaBurta} from '../../shared/zajecia.ts'
import {zWody} from '../cele/ukryte.ts'
import {type Game, refuse} from '../game.ts'
import {ryba} from '../sim/misje.ts'
import {rybkaSpelnia} from '../sim/sekrety-swiat.ts'
import type {Player, Statek} from '../types.ts'
import {addGear} from './fun.ts'
import {advanceOrders} from './orders.ts'
import {dobity, miejsceNa, wodaPod, wRejsie} from './zajecia.ts'

/** Zarzucona wędka. Co weźmie i kiedy, wie tylko serwer. */
export interface Cast {
  /** Skąd łowi: krok w bok zwija wędkę */
  x: number
  y: number
  water: WaterKind
  biteAt: number
  /** Ile razy ryba już odpłynęła */
  missed: number
  bitten: boolean
  fish: FishId
  size: number
  hooked: {at: number; seed: number} | null
  /** Dobra wędka i zanęta skracają czekanie */
  wait: number
  /** Łowi z burty tego statku; `x` i `y` to wtedy miejsce na pokładzie */
  statek?: Statek
}

const PATIENCE = 4

function bait(g: Game, c: Cast): void {
  // Statek mógł w tym czasie wypłynąć z rzeki na jezioro
  if (c.statek) c.water = wodaPod(g, c.statek) ?? c.water
  const {x, y} = c.statek ?? c
  const {fish, size} = pickFish(c.water, g.time, g.random(), g.random())
  c.fish = fish
  c.size = size
  c.bitten = false
  c.biteAt = g.time + ((2500 + g.random() * 5500) * c.wait) / skutek('ryby', g.world.biome(Math.floor(x), Math.floor(y)), g.time)
}

/** Z pokładu łowi się za bliższą burtą, a spławik płynie razem ze statkiem */
function zPokladu(g: Game, p: Player): {x: number; y: number} {
  const s = wRejsie(g, p)
  const water = wodaPod(g, s) ?? refuse('Tu nie ma wody')
  if (g.casts.has(p.id)) reel(g, p)
  const {u, v} = miejsceNa(s, p)
  zarzuc(g, p, {x: u, y: v, water, statek: s})
  return zaBurta(s, statekType(s.type).width, {u, v})
}

function zarzuc(g: Game, p: Player, gdzie: Pick<Cast, 'x' | 'y' | 'water' | 'statek'>): void {
  const wait = traitOf(p.items, g.sessions.get(p.id)?.buffs ?? {}, 'branie', g.time)
  const c: Cast = {...gdzie, biteAt: 0, missed: 0, bitten: false, fish: 'plotka', size: 0, hooked: null, wait}
  bait(g, c)
  g.casts.set(p.id, c)
  g.showPlayer(p)
}

export function cast(g: Game, p: Player): {x: number; y: number} {
  if (p.riding !== null) refuse('Z pociągu ryby nie biorą')
  if (p.statek !== null) return zPokladu(g, p)
  if (g.canSwim(p.x, p.y)) refuse('Najpierw na brzeg. Ryby już się śmieją.')
  const spot =
    waterNear(
      (x, y) => g.world.kind(x, y),
      p.x,
      p.y,
      (x, y) => planksAt(g.world, x + 0.5, y + 0.5)
    ) ?? refuse('Tu nie ma wody')
  if (g.casts.has(p.id)) reel(g, p)
  zarzuc(g, p, {x: p.x, y: p.y, water: spot.water})
  return {x: spot.x + 0.5, y: spot.y + 0.5}
}

export function reel(g: Game, p: Player): void {
  if (g.casts.delete(p.id)) g.showPlayer(p)
}

/** Zwija wędkę z powodem, o którym klient jeszcze nie wie */
export function cutLine(g: Game, p: Player, why: Msg): void {
  reel(g, p)
  g.out.player(p.id, 'bez-wedki', why)
}

/** Co takt, bo branie liczy się w ułamkach sekundy */
export function stepFishing(g: Game): void {
  for (const [id, c] of g.casts) {
    const p = g.sessions.get(id)?.player
    if (!p) {
      g.casts.delete(id)
      continue
    }
    if (c.statek && (p.statek !== c.statek.id || dobity(g, c.statek))) {
      cutLine(g, p, 'Dobijamy do brzegu. Wędka zwinięta.')
      continue
    }
    if (c.hooked) {
      // Zapas na cały hol i kiepskie łącze; potem ryba uznaje sprawę za zakończoną
      if (g.time - c.hooked.at > 32_000) cutLine(g, p, 'Ryba się znudziła')
    } else if (!c.bitten) {
      if (g.time < c.biteAt) continue
      c.bitten = true
      c.biteAt = g.time
      g.out.player(id, 'branie')
    } else if (g.time > c.biteAt + BITE_MS + BITE_GRACE) {
      if (++c.missed >= PATIENCE) cutLine(g, p, 'Przynęta zjedzona. Ryby dziękują.')
      else bait(g, c)
    }
  }
}

export function strike(g: Game, p: Player): {seed: number; fight: number} {
  const c = g.casts.get(p.id) ?? refuse('Najpierw zarzuć wędkę')
  if (c.hooked) return refuse('Już ciągniesz')
  if (!c.bitten || g.time > c.biteAt + BITE_MS + BITE_GRACE) {
    bait(g, c)
    refuse('Za wcześnie! Spłoszona.')
  }
  c.hooked = {at: g.time, seed: pullSeed(p.id, g.tick)}
  return {seed: c.hooked.seed, fight: fishOf(c.fish).fight}
}

type Records = Partial<Record<FishId, {name: string; size: number; by?: number}>>

export function land(g: Game, p: Player, taps: unknown): Catch | null {
  const c = g.casts.get(p.id)
  if (!c?.hooked) return refuse('Nic nie masz na haczyku')
  if (!Array.isArray(taps) || taps.length > MAX_TAPS) return refuse('Żyłka się zaplątała')
  let last = 0
  for (const t of taps as unknown[]) {
    if (typeof t !== 'number' || !Number.isFinite(t) || t < last) return refuse('Żyłka się zaplątała')
    last = t
  }
  const {fight} = fishOf(c.fish)
  const pull = replayPull(c.hooked.seed, fight, taps as number[])
  // Kto przysłał wynik, zanim zdążył go rozegrać, ten go nie rozegrał
  const honest = g.time - c.hooked.at >= pull.time - 700
  reel(g, p)
  if (pull.end !== 'zlowiona' || !honest) return null

  const {fish, size} = c
  const {junk, name} = fishOf(fish)
  const price = fishPrice(fish, size)
  const best = size > (p.fish[fish] ?? 0)
  if (best) {
    p.fish[fish] = size
    g.tell(p, {fish: p.fish})
  }
  const records = g.world.noted<Records>('ryby', {})
  const old = records[fish]
  const record = !junk && size > (old?.size ?? 0)
  if (record) {
    records[fish] = {name: p.name, size, by: p.id}
    g.world.note('ryby', records)
    // Pierwsza płotka na serwerze to jeszcze nie sensacja
    const [small, big] = fishOf(fish).size
    if (old && size > small + (big - small) * 0.45)
      g.out.all('megafon', msg('{imie}: {ryba}, {n} cm. Nowy rekord!', {imie: p.name, ryba: msg(name), n: size}))
  }
  g.earn(p, price)
  g.experience(p, junk ? 2 : 4 + Math.round(fight * 10), 'przygody')
  g.bump(p, junk ? 'smieci' : 'ryby')
  if (junk) zWody(g, p, fish)
  if (!junk) {
    advanceOrders(g, p, o => o.kind === 'ryby')
    ryba(g, p, size)
  }
  if (fish === 'skladak' && !p.gears.includes('rower')) {
    addGear(g, p, 'rower')
    g.toast(p, 'Składak już twój. Mokre siodełko gratis.', 'dobrze')
  }
  if (fish === 'zlota') rybkaSpelnia(g, p)
  g.world.touch('gracz', p)
  return {fish, size, price, best, record}
}
