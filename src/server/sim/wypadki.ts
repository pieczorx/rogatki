import {chunkAt, distance, DX, DY, tileKey} from '../../shared/geo.ts'
import {poseAt, tileAt} from '../../shared/motion.ts'
import type {Game} from '../game.ts'
import type {Auto, Player, Train} from '../types.ts'
import {honk} from './crossings.ts'
import {specOf} from './trains.ts'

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

/** Wolniejszy pociąg tylko popycha */
const DEADLY = 1
/** Tyle od osi toru sięga pudło wagonu */
const HALF = 0.32
/** Po przeniesieniu w inne miejsce każdy ma chwilę, żeby zejść z torów */
const GRACE_MS = 600
/** Szybciej nikt nie chodzi, więc dłuższy skok to przeniesienie */
const JUMP = 2.5

const last = new WeakMap<Player, {x: number; y: number; safe: number}>()

/** Najbliższy punkt jadącego składu, jeśli ktoś w tym miejscu właśnie nim oberwał */
function hitBy(g: Game, x: number, y: number, reach: number): {t: Train; angle: number} | null {
  for (const t of g.track.on.get(tileKey(Math.floor(x), Math.floor(y))) ?? []) {
    if (t.motion.v <= DEADLY) continue
    const {length} = specOf(t)
    for (let z = 0; z <= length; z += 0.25) {
      const p = poseAt(t.motion, z)
      if (distance(p.x, p.y, x, y) < reach) return {t, angle: p.angle}
    }
  }
  return null
}

/** Za rogatkami i na stacji nikt nie ginie: pociąg i tak tam trąbi, a obsługa ma refleks */
function sheltered(g: Game, x: number, y: number): boolean {
  const c = g.world.crossings.get(tileKey(x, y))
  if (c && c.category !== 'D' && c.category !== 'C') return true
  for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) if (g.world.stationAt.has(tileKey(x + dx, y + dy))) return true
  return false
}

const walkers = new Map<number, Player>()

/** Co takt: kto stoi na torze przed jadącym pociągiem, ten właśnie przestaje */
export function stepAccidents(g: Game): void {
  walkers.clear()
  for (const {player: p} of g.sessions.values()) {
    if (p.riding !== null || p.auto !== null) continue
    const was = last.get(p)
    if (!was) last.set(p, {x: p.x, y: p.y, safe: g.time + GRACE_MS})
    else {
      if (Math.abs(was.x - p.x) + Math.abs(was.y - p.y) > JUMP) was.safe = g.time + GRACE_MS
      was.x = p.x
      was.y = p.y
    }
    const [x, y] = [Math.floor(p.x), Math.floor(p.y)]
    if (!g.world.rail(x, y) && !g.world.tram(x, y)) continue
    walkers.set(tileKey(x, y), p)
    if (!was || was.safe > g.time || sheltered(g, x, y)) continue
    const hit = hitBy(g, p.x, p.y, HALF)
    if (hit) runOver(g, p, hit.angle, hit.t.motion.v)
  }
  for (const a of g.autosMoved) if (a.owner || a.driver) shove(g, a)
  if (g.tick % 5) return
  if (g.world.autos.size) for (const t of g.world.trains.values()) if (t.motion.v > DEADLY) sweep(g, t)
  if (walkers.size) for (const t of g.world.trains.values()) if (t.driver?.kind === 'maszynista' && t.motion.v > DEADLY) warn(g, t)
}

/** Auta stojące na torze przed czołem */
function sweep(g: Game, t: Train): void {
  const head = poseAt(t.motion)
  for (const id of g.world.autoGrid.near(head.x, head.y, 2)) shove(g, g.world.autos.get(id)!)
}

/** Pociąg zawsze wygrywa: auto ląduje obok toru, a kto w nim siedział, ten kończy jak pieszy */
function shove(g: Game, a: Auto): void {
  const [x, y] = [Math.floor(a.x), Math.floor(a.y)]
  if (sheltered(g, x, y)) return
  const hit = hitBy(g, a.x, a.y, 0.6)
  if (!hit) return
  const driver = a.driver?.kind === 'gracz' ? g.world.players.get(a.driver.id) : undefined
  for (const side of [1, -1]) {
    const angle = hit.angle + (side * Math.PI) / 2
    const [nx, ny] = [a.x + Math.cos(angle) * 1.6, a.y + Math.sin(angle) * 1.6]
    if (!g.canStand(nx, ny) || g.world.blocked(Math.floor(nx), Math.floor(ny))) continue
    g.world.moveAuto(a, nx, ny)
    break
  }
  a.v = 0
  a.angle += 1.1
  g.autosMoved.add(a)
  if (!driver) return
  a.driver = null
  driver.auto = null
  g.tell(driver, {auto: null})
  g.autosChanged.add(a)
  runOver(g, driver, hit.angle, hit.t.motion.v)
}

/** Maszynista trąbi na każdego, kto stoi mu na drodze */
function warn(g: Game, t: Train): void {
  const m = t.motion
  let {x, y} = tileAt(m, m.seg)
  for (let i = m.seg, far = 0; i < m.dirs.length && far < 10 + m.v * 2; i++, far++) {
    x += DX[m.dirs[i]!]
    y += DY[m.dirs[i]!]
    const p = walkers.get(tileKey(x, y))
    if (!p || !g.ready(p, 'trabienie', 1500)) continue
    honk(g, t, null)
    return
  }
}
