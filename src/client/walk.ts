import {RUN_SPEED, SWIM_SPEED, WALK_SPEED} from '../shared/balance.ts'
import {chunkAt, type Dir, DIRS, dirsOf, DX, DY, inWorld, isDiagonal, type Point, SIDES, tileKey, tileOf, turn} from '../shared/geo.ts'
import {strideAt} from '../shared/drogi.ts'
import {krokPieszo, naWierzchu, tempoNaZboczu, tunelPod, zar} from '../shared/gory.ts'
import {MinHeap} from '../shared/heap.ts'
import {isRock} from '../shared/worldgen.ts'
import {barred} from '../shared/zwodzone.ts'
import {omin} from './przeszkody.ts'
import {szlaki} from './szlaki.ts'
import {world} from './world.ts'

const SIZE = 0.12
/** Czy ten krok kończy się na rogatce zwodzonego mostu */
const gated = (from: Point, x: number, y: number): boolean => barred(world, from, {x, y}, world.now, SIZE)
/** Wpław jest wolniej, więc rzekę opłaca się przepłynąć dopiero, gdy most jest daleko */
const WET = RUN_SPEED / SWIM_SPEED

const open = (from: Point, x: number, y: number, z = 0): boolean => {
  const [ax, ay, bx, by] = [Math.floor(from.x), Math.floor(from.y), Math.floor(x), Math.floor(y)]
  const under = isRock(world.kind(ax, ay))
  if (!isRock(world.kind(bx, by))) return world.walkable(x, y, under ? 0 : z) || world.swims(x, y, under ? 0 : z)
  const top = naWierzchu(world, ax, ay, under && z > 0.03, bx, by)
  return top === null ? false : !top || !(world.gen.sightWall(bx, by) || szlaki.wall(x, y) || zar(world, x, y))
}

/** Czy w tym polu tunel skręca na skos: tam środek przejścia leży na rogu pól, więc liczy się tylko sama postać */
const slanted = (p: Point): boolean =>
  tunelPod(world, p.x, p.y) && dirsOf(world.rail(p.x, p.y) | world.tram(p.x, p.y) | world.road(p.x, p.y)).some(isDiagonal)

/** Czy postać o swojej grubości zmieści się w tym punkcie, idąc z `from` */
const fits = (from: Point, x: number, y: number, z: number): boolean =>
  open(from, x, y, z) &&
  ((z <= 0.03 && slanted({x: Math.floor(from.x), y: Math.floor(from.y)})) ||
    (open(from, x - SIZE, y, z) && open(from, x + SIZE, y, z) && open(from, x, y - SIZE, z) && open(from, x, y + SIZE, z)))

/** Krok w dowolną stronę; o ścianę postać się ślizga, zamiast stanąć. Pod górę robi krótsze kroki. */
export function stepBy(at: {x: number; y: number; z?: number}, dx: number, dy: number): void {
  // Ktoś mógł postawić dom tam, gdzie stoimy: wtedy wolno wyjść w każdą stronę
  const {x: x0, y: y0} = at
  const [tx, ty] = [Math.floor(x0), Math.floor(y0)]
  const rock = isRock(world.kind(tx, ty))
  const z = rock ? (at.z ?? 0) : world.spis.poziom(x0, y0, at.z ?? 0)
  const step = Math.hypot(dx, dy)
  const [nx, ny] = step ? [Math.floor(x0 + (dx / step) * 0.3), Math.floor(y0 + (dy / step) * 0.3)] : [tx, ty]
  if (step && (rock ? z > 0.03 : isRock(world.kind(nx, ny)) && naWierzchu(world, tx, ty, false, nx, ny))) {
    const slow = tempoNaZboczu(world, x0, y0, dx / step, dy / step, szlaki.has(tx, ty))
    dx *= slow
    dy *= slow
  }
  const free = !fits(at, x0, y0, z)
  const ok = (x: number, y: number): boolean =>
    (z > 0 || !gated({x: x0, y: y0}, x, y)) && (fits({x: x0, y: y0}, x, y, z) || (free && inWorld(Math.floor(x), Math.floor(y))))
  if (ok(at.x + dx, at.y + dy)) {
    at.x += dx
    at.y += dy
  } else if (ok(at.x + dx, at.y)) at.x += dx
  else if (ok(at.x, at.y + dy)) at.y += dy
  const {x, y} = at
  // Drobiazgi stoją na ziemi, więc na estakadzie nikt się o nie nie potyka
  if (!z) omin(at, x0, y0, dx, dy)
  // Drobiazg przy samej ścianie nie wypycha w ścianę
  if (!ok(at.x, at.y)) {
    at.x = x
    at.y = y
  }
  at.z = krokPieszo(world, x0, y0, z, at.x, at.y) ?? z
}

/** Czy krok na skos prowadzi po moście, a nie obok niego */
const bridged = (a: Point, b: Point, d: Dir): boolean =>
  [a, b].some(q => {
    const bridge = world.bridge(q.x, q.y)
    return bridge !== undefined && bridge.dir % 4 === d % 4
  })

/** Czy prosto między dwoma suchymi miejscami trzeba by przejść przez wodę */
function soaks(a: Point, b: Point): boolean {
  if (world.swims(a.x, a.y) || world.swims(b.x, b.y)) return false
  const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 0.08)
  for (let i = 1; i < n; i++) if (world.swims(a.x + ((b.x - a.x) * i) / n, a.y + ((b.y - a.y) * i) / n)) return true
  return false
}

const middle = (p: Point): Point => ({x: Math.floor(p.x) + 0.5, y: Math.floor(p.y) + 0.5})
/** Pomost ma pół pola szerokości, więc z rogu pola wchodzi się na niego przez środek, a nie na skos przez wodę */
const legs = (a: Point, b: Point): Point[] => (soaks(a, b) ? [middle(a), middle(b), b] : [b])

const W_POLU = [-0.36, -0.24, -0.12, 0, 0.12, 0.24, 0.36]
/** Tyle od osi toru, a pół metra od krawędzi peronu, stoją podróżni: tam nigdy nic nie zawadza */
const PAS = 0.56

const stanie = (p: Point): boolean => fits(p, p.x, p.y, 0)
const naPrzystanku = (x: number, y: number): boolean => world.occupied(x, y) && world.stationOn(x, y) !== undefined

/**
 * Punkt, przez który prowadzi droga po tym polu. Zwykle to środek, ale na peronie stoi tam budynek, więc idzie się
 * pasem dla czekających albo najbliższym mu wolnym miejscem. Null, gdy pole jest zastawione całe.
 */
function przez(x: number, y: number): Point | null {
  const s = naPrzystanku(x, y) ? world.stationOn(x, y) : undefined
  const [cx, cy] = [x + 0.5, y + 0.5]
  if (!s) return {x: cx, y: cy}
  const long = Math.hypot(DX[s.side], DY[s.side])
  const wGlab = ((x - s.x) * DX[s.side] + (y - s.y) * DY[s.side]) / long
  // Pod kładką drugi peron leży za drugim torem, a na skos sąsiednie rzędy pól są bliżej siebie
  const pas = [PAS, -1 / long - PAS].map(o => o - wGlab).find(o => Math.abs(o) <= 0.5) ?? 0
  const [ox, oy] = [cx + (DX[s.side] / long) * pas, cy + (DY[s.side] / long) * pas]
  if (stanie({x: ox, y: oy})) return {x: ox, y: oy}
  let best: Point | null = null
  let near = Infinity
  for (const u of W_POLU)
    for (const v of W_POLU) {
      const p = {x: cx + u, y: cy + v}
      const far = Math.hypot(p.x - ox, p.y - oy)
      if (far >= near || !stanie(p)) continue
      best = p
      near = far
    }
  return best
}
/** Czy prosto z jednego miejsca w drugie nie stoi ściana ani ławka */
function prosto(a: Point, b: Point): boolean {
  const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 0.07))
  for (let i = 1; i <= n; i++) {
    const [x, y] = [a.x + ((b.x - a.x) * i) / n, a.y + ((b.y - a.y) * i) / n]
    if (!fits(a, x, y, 0)) return false
  }
  return true
}

/**
 * Droga piechotą albo wpław, żeby kliknięcie za domem nie kończyło się na ścianie.
 * Tyle pól ma wczytana mapa: mniejszy `limit` odmawiał drogi dookoła jeziora.
 */
export function findPath(from: Point & {z?: number}, to: Point, limit = 26_000): Point[] | null {
  const start = {x: Math.floor(from.x), y: Math.floor(from.y)}
  const goal = {x: Math.floor(to.x), y: Math.floor(to.y)}
  // Peron ma ściany w środku pola, więc przejście na sąsiednie sprawdza się krok po kroku
  const punkty = new Map<number, Point | null>()
  const punkt = (x: number, y: number): Point | null => {
    const key = tileKey(x, y)
    let p = punkty.get(key)
    if (p === undefined) punkty.set(key, (p = przez(x, y)))
    return p
  }
  // O to samo pole pyta ośmiu sąsiadów, a odpowiedź kosztuje: lód, most i deski pomostu
  const known = new Map<number, 'ląd' | 'woda' | 'skała' | null>()
  const under = (x: number, y: number): 'ląd' | 'woda' | 'skała' | null => {
    const key = tileKey(x, y)
    let what = known.get(key)
    if (what === undefined) {
      const [px, py] = [x + 0.5, y + 0.5]
      what = isRock(world.kind(x, y))
        ? world.chunks.has(chunkAt(x, y)) && !world.gen.sightWall(x, y) && !zar(world, px, py)
          ? 'skała'
          : null
        : naPrzystanku(x, y)
          ? punkt(x, y) && 'ląd'
          : world.walkable(px, py)
            ? 'ląd'
            : world.swims(px, py)
              ? 'woda'
              : null
      known.set(key, what)
    }
    return what
  }
  // Na skos dworzec wchodzi między pola, więc o jego ścianę zahacza się także z pola obok
  const obok = new Map<number, boolean>()
  const przyPeronie = (x: number, y: number): boolean => {
    const key = tileKey(x, y)
    let is = obok.get(key)
    if (is === undefined) obok.set(key, (is = naPrzystanku(x, y) || SIDES.some(d => naPrzystanku(x + DX[d], y + DY[d]))))
    return is
  }
  const free = (x: number, y: number): boolean => under(x, y) !== null
  const wet = (x: number, y: number): boolean => under(x, y) === 'woda'
  if (!free(goal.x, goal.y)) return null
  // Kto wskazał ławkę albo ścianę dworca, ten staje przed nią
  const pas = naPrzystanku(goal.x, goal.y) ? punkt(goal.x, goal.y) : null
  const cel = pas && !stanie(to) ? pas : to
  const zPasa = !pas || cel === pas || prosto(pas, cel)
  // Nad tunelem jest też zbocze, więc jedno pole to czasem dwa miejsca: pod spodem i, z numerem o jeden większym, na wierzchu
  const spot = (x: number, y: number, top: boolean): number => tileKey(x, y) * 2 + (top ? 1 : 0)
  const inside = tunelPod(world, start.x, start.y) && (from.z ?? 0) <= 0.03
  const first = spot(start.x, start.y, !inside && isRock(world.kind(start.x, start.y)))
  const best = new Map<number, number>([[first, 0]])
  const back = new Map<number, number>()
  const heap = new MinHeap()
  const end = spot(goal.x, goal.y, under(goal.x, goal.y) === 'skała' && !(inside && tunelPod(world, goal.x, goal.y)))
  heap.push(first, 0)
  for (let visited = 0; heap.size && visited < limit; visited++) {
    const key = heap.pop()
    if (key === end) {
      const out: Point[] = []
      let k = back.get(key)
      for (; k !== undefined && back.has(k); k = back.get(k)) {
        const p = tileOf(Math.floor(k / 2))
        out.push(punkt(p.x, p.y)!)
      }
      // Z miejsca za ławką najpierw wychodzi się na pas dla czekających
      if (naPrzystanku(start.x, start.y) && back.has(key) && !prosto(from, out.at(-1) ?? pas ?? cel)) out.push(punkt(start.x, start.y)!)
      out.reverse()
      // A za ławkę wchodzi się dopiero stamtąd
      if (pas && cel !== pas && zPasa && !prosto(out.at(-1) ?? from, cel)) out.push(pas)
      out.push({x: cel.x, y: cel.y})
      return out.flatMap((p, i) => (i === 0 || i === out.length - 1 ? legs(out[i - 1] ?? from, p) : [p]))
    }
    const p = tileOf(Math.floor(key / 2))
    const above = key % 2 === 1
    const g = best.get(key)!
    for (const d of DIRS) {
      const x = p.x + DX[d]
      const y = p.y + DY[d]
      if (!free(x, y)) continue
      const rock = under(x, y) === 'skała'
      const top = rock && naWierzchu(world, p.x, p.y, above, x, y)
      if (top === null) continue
      // Na skos tylko wtedy, gdy oba rogi są wolne, inaczej postać zahaczy o ścianę. Skośny most ma pod rogiem deski.
      if (isDiagonal(d)) {
        const [a, b] = [turn(d, 1), turn(d, -1)].map(s => ({x: p.x + DX[s], y: p.y + DY[s]})) as [Point, Point]
        if (!(free(a.x, a.y) && free(b.x, b.y)) && !bridged(p, {x, y}, d)) continue
        // Między dwoma suchymi polami nie ścina się rogu przez wodę, skoro obok jest sucho
        if (wet(a.x, a.y) !== wet(b.x, b.y) && !wet(p.x, p.y) && !wet(x, y)) continue
      }
      if (przyPeronie(x, y) || przyPeronie(p.x, p.y)) {
        // Na wyspie za ławkami jest drugi pas, a na niego wchodzi się od drugiego toru
        const wejdzie = (tu: Point): boolean =>
          x === goal.x && y === goal.y ? prosto(tu, cel) || (pas !== null && zPasa && prosto(tu, pas)) : prosto(tu, punkt(x, y)!)
        // Kto stoi między ławkami, ten rusza z miejsca, w którym jest, a nie ze środka pola
        const zMiejsca = key === first && wejdzie(from)
        if (!zMiejsca && !wejdzie(punkt(p.x, p.y) ?? from)) continue
      }
      const far = isDiagonal(d) ? Math.SQRT2 : 1
      const climb =
        top || above ? tempoNaZboczu(world, p.x + 0.5, p.y + 0.5, DX[d] / far, DY[d] / far, szlaki.has(p.x, p.y) && szlaki.has(x, y)) : 1
      const next = g + (far * (wet(x, y) ? WET : 1)) / strideAt(world, x + 0.5, y + 0.5, null) / climb
      const n = spot(x, y, top)
      if (next >= (best.get(n) ?? Infinity)) continue
      best.set(n, next)
      back.set(n, key)
      heap.push(n, next + Math.hypot(x - goal.x, y - goal.y))
    }
  }
  return pas && cel !== pas ? findPath(from, pas, limit) : null
}

/** Marsz po wyznaczonej drodze */
export class Stroll {
  #path: Point[] = []
  #stuck = 0

  get active(): boolean {
    return this.#path.length > 0
  }

  get goal(): Point | null {
    return this.#path.at(-1) ?? null
  }

  start(from: Point & {z?: number}, to: Point): boolean {
    // Na estakadzie są barierki, więc idzie się po prostu przed siebie
    const onDeck = from.z && !isRock(world.kind(Math.floor(from.x), Math.floor(from.y)))
    this.#path = onDeck ? [{x: to.x, y: to.y}] : (findPath(from, to) ?? [])
    this.#stuck = 0
    return this.active
  }

  stop(): void {
    this.#path = []
  }

  /** Zwraca, czy biegnie; daleką drogę pokonuje biegiem */
  step(at: {x: number; y: number; z: number}, dt: number, swim = SWIM_SPEED): boolean {
    const goal = this.#path[0]
    if (!goal) return false
    const dx = goal.x - at.x
    const dy = goal.y - at.y
    const far = Math.hypot(dx, dy)
    const wet = world.swims(at.x, at.y, at.z)
    const run = !wet && this.#path.length > 5
    const step = (wet ? swim : run ? RUN_SPEED : WALK_SPEED) * dt
    // Między ławkami a ścianą dworca liczy się każdy krok, a przystanek na chodniku kończy się tuż za plecami czekających,
    // więc tam dochodzi się co do centymetra
    const ciasno = this.#path
      .slice(0, 2)
      .some(p => {
        const [x, y] = [Math.floor(p.x), Math.floor(p.y)]
        return world.occupied(x, y) || world.podloga(p.x, p.y) || world.stationOn(x, y)
      })
    if (far < Math.max(ciasno ? 0.02 : 0.12, step)) {
      if (ciasno) stepBy(at, dx, dy)
      this.#path.shift()
      return run
    }
    const {x, y} = at
    stepBy(at, (dx / far) * step, (dy / far) * step)
    // Przed rogatką się czeka, a potem idzie dalej, zamiast zapominać, dokąd
    const waits = !at.z && gated({x, y}, x + (dx / far) * step, y + (dy / far) * step)
    this.#stuck = !waits && Math.hypot(at.x - x, at.y - y) < step * 0.25 ? this.#stuck + dt : 0
    if (this.#stuck > 0.4) this.stop()
    return run
  }
}
