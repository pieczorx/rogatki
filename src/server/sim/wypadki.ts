import {chunkAt, dirsOf, distance, DX, DY, stepLength, tileKey} from '../../shared/geo.ts'
import {czynny, gotowy} from '../../shared/budowy.ts'
import {autoType} from '../../shared/catalog/auta.ts'
import {buildingType} from '../../shared/catalog/buildings.ts'
import {msg} from '../../shared/i18n/tlumacz.ts'
import {poseAt, tileAt} from '../../shared/motion.ts'
import {SAFE_MS, SCENE_MS, type Sprawca} from '../../shared/wypadek.ts'
import {cutLine} from '../do/fishing.ts'
import {mount} from '../do/fun.ts'
import {quitRace} from '../do/race.ts'
import {careFor} from '../do/rzeczy.ts'
import type {Game} from '../game.ts'
import type {Auto, Building, Player, Train} from '../types.ts'
import {onZebra} from '../../shared/jazda.ts'
import {autobusW, osPojazdu, ruchOf, stluczkaAutobusu} from './autobusy.ts'
import {crewOf, placeAuto} from './auta.ts'
import {honk} from './crossings.ts'
import {poZderzeniu} from './sekrety/pociagi.ts'
import {zapal} from './plonace.ts'
import {helperAt} from './skutki.ts'
import {specOf} from './trains.ts'
import {stluczka, wRuchu} from './tramwaje.ts'

/** Własny budynek najbliżej miejsca, w którym gracz jest teraz */
function nearestOwn(g: Game, p: Player): Building | null {
  let best: Building | null = null
  let near = Infinity
  for (const id of g.world.estates.get(p.id) ?? []) {
    const b = g.world.buildings.get(id)!
    // Na placu budowy nie ma jeszcze łóżka
    if (!gotowy(b)) continue
    const far = distance(b.x, b.y, p.x, p.y)
    if (far >= near) continue
    near = far
    best = b
  }
  return best
}

/** Wolne pole przy ścianie; na drodze budzi się tylko ten, kto nie ma innego wyjścia */
function doorstep(g: Game, b: Building): {x: number; y: number} | null {
  const {size} = buildingType(b.type)
  for (const onRoad of [false, true]) {
    for (let r = 1; r <= 4; r++) {
      const far = size - 1 + r
      for (let i = -r; i <= far; i++) {
        for (const [dx, dy] of [
          [i, far],
          [i, -r],
          [-r, i],
          [far, i]
        ] as const) {
          const [x, y] = [b.x + dx, b.y + dy]
          if (!g.canStand(x, y) || g.world.blocked(x, y) || g.world.rail(x, y) || g.world.tram(x, y)) continue
          if (onRoad || !g.world.road(x, y)) return {x: x + 0.5, y: y + 0.5}
        }
      }
    }
  }
  return null
}

/** Miejsce, w którym gracz wraca do życia: przy najbliższym własnym budynku, a bez niego tam, gdzie zaczyna każdy */
export function homeOf(g: Game, p: Player): {x: number; y: number} {
  const own = nearestOwn(g, p)
  return (own && doorstep(g, own)) ?? g.spawnSpot(p)
}

/** Autobus i ciężarówka jadą tym samym mechanizmem co pociąg, ale pod nikim nie leżą tory */
export function sprawca(t: Train): Sprawca {
  if (t.layer === 'tram') return 'tramwaj'
  const {lead} = specOf(t)
  if (t.layer === 'bus') return lead.class === 'ciezarowka' ? 'ciezarowka' : 'autobus'
  return lead.traction === 'reczny' ? 'drezyna' : 'pociag'
}
export const sprawcaAuto = (a: Auto): Sprawca =>
  a.driver?.kind === 'policja' ? 'radiowoz' : autoType(a.type).body === 'ciezarowka' ? 'ciezarowka' : 'auto'

/** Ktoś wpadł pod pociąg albo auto: kawałki lecą z pędem `v` w stronę `angle`, a postać budzi się u siebie, biedniejsza */
export function runOver(g: Game, p: Player, angle: number, v: number, czym: Sprawca = 'pociag'): void {
  const s = g.sessions.get(p.id)
  // Drugi wagon nie rozjeżdża kogoś, kogo rozjechał już pierwszy
  if (!s || p.riding !== null || s.safeUntil > g.time) return
  s.safeUntil = g.time + SCENE_MS + SAFE_MS

  if (g.casts.has(p.id)) cutLine(g, p, 'Wędka pojechała dalej')
  quitRace(g, p)
  s.stowed = null
  if (p.gear !== null) mount(g, p, null)
  const auto = p.auto === null ? undefined : g.world.autos.get(p.auto)
  if (auto) {
    auto.driver = null
    auto.v = 0
    g.autosChanged.add(auto)
  }
  if (p.auto !== null) g.tell(p, {auto: (p.auto = null)})

  const help = helperAt(g, 'leczenie', p.x, p.y)
  const bill = Math.round(careFor(g, p) * (1 - (help?.effect.power ?? 0)))
  if (bill) g.earn(p, -bill, 'kary')
  const dropped = Object.values(p.bag).reduce((sum, n) => sum + n, 0)
  if (dropped) g.tell(p, {bag: (p.bag = {})})

  const key = chunkAt(p.x, p.y)
  // Własne auto zostaje na miejscu, a jego kierowca budzi się u siebie i chce wiedzieć, gdzie
  const zostalo = auto?.owner === p.id ? {auto: auto.id} : {}
  const effect = {t: 'rozjechany', x: p.x, y: p.y, angle, v, player: p.id, look: p.look, bill, dropped, czym, ...zostalo} as const
  g.out.chunk(key, 'efekt', effect)
  g.bump(p, 'rozjechany')
  // Karetka z bliska jest szybsza niż droga do domu, chyba że dom stoi tuż obok
  const ward = help && doorstep(g, help.b)
  let home = homeOf(g, p)
  if (ward && distance(ward.x, ward.y, p.x, p.y) < distance(home.x, home.y, p.x, p.y)) {
    home = ward
    g.toast(
      p,
      msg('Karetka była szybsza: {co}. Rachunek niższy o {n}%.', {
        co: msg(czynny(help.b).name),
        n: Math.round(help.effect.power * 100)
      }),
      'info'
    )
  }
  g.teleport(p, home.x, home.y)
  // Z domu nie widać już miejsca wypadku, a własny koniec chce się zobaczyć
  if (!s.chunks.has(key)) g.out.player(p.id, 'efekt', effect)
}

/** Wolniejszy pociąg tylko popycha */
const DEADLY = 1
/** Tyle od osi toru sięga pudło wagonu */
const HALF = 0.32
/** Po przeniesieniu w inne miejsce każdy ma chwilę, żeby zejść z torów */
const GRACE_MS = 600
/** Szybciej nikt nie chodzi, więc dłuższy skok to przeniesienie */
const JUMP = 2.5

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

/** Na krawędzi peronu stoi się na polu toru, ale nie na torze, więc nikt tam na nikogo nie trąbi */
function czekaObok(g: Game, {x, y}: Player): boolean {
  const [px, py] = [Math.floor(x), Math.floor(y)]
  if (!sheltered(g, px, py) || g.world.crossings.has(tileKey(px, py))) return false
  return dirsOf(g.world.rail(px, py) | g.world.tram(px, py)).every(
    d => Math.abs((x - px - 0.5) * DY[d] - (y - py - 0.5) * DX[d]) / stepLength(d) > HALF
  )
}

/** Od osi autobusu do lusterka i jeszcze łokieć */
const PRZY_AUTOBUSIE = 0.26

/** Tak daleko od osi sięga przód, który rozjeżdża */
const PRZED_MASKA = 0.19
const TAKT_S = 0.1

/** Groźny jest tylko przód autobusu: kto przed taktem stał przed nim, ten jest już pod maską, a kto dotknął boku, obok niej */
function podPrzodem(t: Train, x: number, y: number): boolean {
  const przod = osPojazdu(t)[0]
  if (!przod) return false
  const [c, s] = [Math.cos(przod.angle), Math.sin(przod.angle)]
  const [dx, dy] = [x - przod.x, y - przod.y]
  return dx * c + dy * s > -t.motion.v * TAKT_S - 0.06 && Math.abs(dy * c - dx * s) < PRZED_MASKA
}

/** Bok jadącego autobusu tylko odsuwa, o ile jest dokąd */
function odepchnij(g: Game, p: Player, t: Train): void {
  let [os] = osPojazdu(t)
  for (const q of osPojazdu(t)) if (os && distance(q.x, q.y, p.x, p.y) < distance(os.x, os.y, p.x, p.y)) os = q
  if (!os) return
  const [nx, ny] = [-Math.sin(os.angle), Math.cos(os.angle)]
  const bok = (p.x - os.x) * nx + (p.y - os.y) * ny
  const o = Math.sign(bok || 1) * (PRZY_AUTOBUSIE + 0.05) - bok
  const [x, y] = [p.x + nx * o, p.y + ny * o]
  if (!g.canStand(x, y) || g.world.blocked(Math.floor(x), Math.floor(y))) return
  g.teleport(p, x, y)
  if (g.ready(p, 'otarcie', 900)) g.out.player(p.id, 'efekt', {t: 'stluczka', x, y, v: 1.2, player: p.id})
}

const walkers = new Map<number, Player>()
/** Kto stoi na którym polu toru */
export const naTorach: ReadonlyMap<number, Player> = walkers

/** Co takt: kto stoi na torze przed jadącym pociągiem, ten właśnie przestaje */
export function stepAccidents(g: Game): void {
  walkers.clear()
  const {piesi, na: autobusy} = ruchOf(g)
  piesi.clear()
  for (const s of g.sessions.values()) {
    const {player: p, was} = s
    if (p.riding !== null || p.auto !== null || p.statek !== null) continue
    if (!was) s.was = {x: p.x, y: p.y, safe: g.time + GRACE_MS}
    else {
      if (Math.abs(was.x - p.x) + Math.abs(was.y - p.y) > JUMP) was.safe = g.time + GRACE_MS
      was.x = p.x
      was.y = p.y
    }
    const [x, y] = [Math.floor(p.x), Math.floor(p.y)]
    if (autobusy.size && (g.world.road(x, y) || p.z)) {
      piesi.set(tileKey(x, y), p)
      const bus =
        autobusy.has(tileKey(x, y)) && !(was && was.safe > g.time) ? autobusW(g, p.x, p.y, p.z ?? 0, PRZY_AUTOBUSIE, DEADLY) : null
      // Na pasach i przy wiacie kierowca zawsze zdąży
      if (bus && !sheltered(g, x, y) && !onZebra(g.world, p.x, p.y)) {
        if (podPrzodem(bus.t, p.x, p.y)) runOver(g, p, bus.angle, bus.t.motion.v, sprawca(bus.t))
        else odepchnij(g, p, bus.t)
        continue
      }
    }
    // Kto stoi na estakadzie albo na górze nad tunelem, pod tym pociąg tylko przejeżdża
    if ((!g.world.rail(x, y) && !g.world.tram(x, y)) || (p.z ?? 0) > 0.5 || czekaObok(g, p)) continue
    walkers.set(tileKey(x, y), p)
    if (!was || was.safe > g.time || sheltered(g, x, y)) continue
    const hit = hitBy(g, p.x, p.y, HALF)
    if (hit) runOver(g, p, hit.angle, hit.t.motion.v, sprawca(hit.t))
  }
  for (const a of g.autosMoved) if (a.owner || a.driver) shove(g, a)
  if (g.tick % 5) return
  if (g.world.autos.size) for (const t of g.world.trains.values()) if (t.layer !== 'bus' && t.motion.v > DEADLY) sweep(g, t)
  if (walkers.size)
    for (const t of g.world.trains.values()) if (t.layer !== 'bus' && t.driver?.kind === 'maszynista' && t.motion.v > DEADLY) warn(g, t)
}

/** Auta stojące na torze przed czołem */
function sweep(g: Game, t: Train): void {
  const head = poseAt(t.motion)
  for (const id of g.world.autoGrid.near(head.x, head.y, 2)) shove(g, g.world.autos.get(id)!)
}

/** Pociąg zawsze wygrywa: auto ląduje obok toru, a kto w nim siedział, ten kończy jak pieszy */
function shove(g: Game, a: Auto): void {
  // Taksówka staje przed rogatkami sama, a pasażer nie ma wpływu na to, jak ona jedzie, więc nie może za to oberwać
  if (a.driver?.kind === 'taksowkarz') return
  const [x, y] = [Math.floor(a.x), Math.floor(a.y)]
  const bus = autobusW(g, a.x, a.y, a.z ?? 0, 0.24, DEADLY)
  if (bus) {
    stluczkaAutobusu(g, bus.t, a)
    return poZderzeniu(g, bus.t, a)
  }
  if (sheltered(g, x, y)) return
  const hit = hitBy(g, a.x, a.y, 0.6)
  if (!hit) return
  if (wRuchu(g, hit.t, x, y)) {
    if (!hitBy(g, a.x, a.y, 0.34)) return
    stluczka(g, hit.t, a)
    return poZderzeniu(g, hit.t, a)
  }
  const inside = [...crewOf(g, a)]
  for (const side of [1, -1]) {
    const angle = hit.angle + (side * Math.PI) / 2
    const [nx, ny] = [a.x + Math.cos(angle) * 1.6, a.y + Math.sin(angle) * 1.6]
    if (!g.canStand(nx, ny) || g.world.blocked(Math.floor(nx), Math.floor(ny))) continue
    g.stale(chunkAt(a.x, a.y))
    placeAuto(g, a, nx, ny)
    break
  }
  a.v = 0
  a.angle += 1.1
  g.stale(chunkAt(a.x, a.y))
  g.autosMoved.add(a)
  zapal(g, a)
  for (const p of inside) runOver(g, p, hit.angle, hit.t.motion.v, sprawca(hit.t))
  poZderzeniu(g, hit.t, a, inside)
}

/** Maszynista trąbi na każdego, kto stoi mu na drodze */
function warn(g: Game, t: Train): void {
  const m = t.motion
  let {x, y} = tileAt(m, m.seg)
  for (let i = m.seg, far = 0; i < m.dirs.length && far < 10 + m.v * 2; i++, far++) {
    x += DX[m.dirs[i]!]
    y += DY[m.dirs[i]!]
    const p = g.world.gora(t.layer, x, y, m.dirs[i]!) ? undefined : walkers.get(tileKey(x, y))
    if (!p || !g.ready(p, 'trabienie', 1500)) continue
    honk(g, t, null)
    return
  }
}
