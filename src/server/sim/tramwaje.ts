import {autoType} from '../../shared/catalog/auta.ts'
import {stopTypeOf} from '../../shared/catalog/przystanki.ts'
import {type Dir, DX, DY, type Point, tileKey} from '../../shared/geo.ts'
import {msg} from '../../shared/i18n/tlumacz.ts'
import {onZebra, placeFor} from '../../shared/jazda.ts'
import {brakingDistance, headTile, type Motion, poseAt, segmentLength} from '../../shared/motion.ts'
import {kreska, PETLA, podPrad, skrzyzowania, tempoAt, ukladAt, Wezwania, zeSwiatlami} from '../../shared/pierwszenstwo.ts'
import {naPrzeciw} from '../../shared/przystanki.ts'
import type {Game} from '../game.ts'
import type {Auto, Player, Station, Train} from '../types.ts'
import {poleOdcinka} from '../../shared/nawigacja.ts'
import {autobusPrzed, celeNa, miejsceNaDrodze} from './autobusy.ts'
import {crewOf, parkingNear, placeAuto, showAuto} from './auta.ts'
import {honk} from './crossings.ts'
import {accuse} from './policja.ts'
import {relocate, specOf} from './trains.ts'

/** Tramwaj w ruchu ulicznym: tempo według torowiska, światła, przystanki po obu stronach torów i auta na szynach */

// --- Trasa ---

/** Każde pole pod prąd kosztuje tyle co pięć zwykłych, a zmiana kabiny tyle co kawałek objazdu przez pętlę */
const LEWY_TOR = 4
const ZMIANA_KABINY = 14

/** Dopłata do trasy: tramwaj trzyma się prawego toru */
export const trzymajPrawego =
  (g: Game) =>
  (x: number, y: number, d: Dir): number =>
    podPrad(g.world, x, y, d) ? LEWY_TOR : 0

/** Pola, na których pojazd obsłuży przystanek: środek peronu po każdej z jego stron */
export function peronyAt(g: Game, s: Station): Point[] {
  if (s.layer === 'bus') return celeNa(g, s).map(c => poleOdcinka(c.o, c.s))
  const twin = naPrzeciw(g.world, s)
  return twin && (twin.x !== s.x || twin.y !== s.y) ? [s, twin] : [s]
}

/** Czoło stoi przy peronie, wszystko jedno na którym jego końcu */
export function naPeronie(g: Game, s: Station, at: Point): boolean {
  const half = stopTypeOf(s).long >> 1
  const [dx, dy] = [DX[s.axis], DY[s.axis]]
  return peronyAt(g, s).some(p => {
    const along = (at.x - p.x) * dx + (at.y - p.y) * dy
    return half ? Math.abs(along) <= half && p.x + dx * along === at.x && p.y + dy * along === at.y : p.x === at.x && p.y === at.y
  })
}

/** Ile naprawdę kosztuje trasa, razem z jazdą pod prąd i zmianą kabiny */
export function kosztTrasy(g: Game, t: Train, from: Point, route: readonly Dir[], flipped: boolean): number {
  let cost = g.network.costOf(route) + (flipped ? specOf(t).length : 0)
  if (t.layer !== 'tram') return cost
  if (flipped) cost += ZMIANA_KABINY
  let {x, y} = from
  const against = trzymajPrawego(g)
  for (const d of route) {
    x += DX[d]
    y += DY[d]
    cost += against(x, y, d)
  }
  return cost
}

// --- Tempo ---

/** Najszybciej, jak wolno po polach pod składem i tuż przed nim. Poza ulicą i ciasnym łukiem Infinity. */
export function limitTorowiska(g: Game, t: Train, brake: number, dt: number): number {
  const m = t.motion
  const {length, speed} = specOf(t)
  const reach = brakingDistance(m.v, brake) + m.v * dt + 0.5
  let limit = Infinity
  let {x, y} = m
  let from = -m.d
  for (let i = 0; i < m.seg; i++) from -= segmentLength(m, i)
  for (let i = 0; i <= m.dirs.length && from < reach; i++) {
    const size = segmentLength(m, i)
    if (from + size > -length) {
      const slow = tempoAt(g.world, x, y, m.dirs[i - 1], m.dirs[i])
      if (slow < speed && from <= Math.max(0, brakingDistance(m.v, brake) - brakingDistance(slow, brake)) + m.v * dt + 0.3)
        limit = Math.min(limit, slow)
    }
    from += size
    const d = m.dirs[i]
    if (d === undefined) break
    x += DX[d]
    y += DY[d]
  }
  return limit
}

// --- Światła ---

const swiatla = new WeakMap<Game, Wezwania>()
export function wezwaniaOf(g: Game): Wezwania {
  let w = swiatla.get(g)
  if (!w) swiatla.set(g, (w = new Wezwania()))
  return w
}

/** Do kiedy tramwaj ma w nosie sygnalizator, bo prowadzący tak kazał */
const uparty = new WeakMap<Train, number>()

/** Prowadzący rusza na czerwonym, przed którym stoi. False, gdy żadnego nie ma. */
export function ruszNaCzerwonym(g: Game, t: Train): boolean {
  if (t.layer !== 'tram' || t.status !== 'czerwone') return false
  uparty.set(t, g.time + 6000)
  return true
}

/** Tyle przed krawędzią skrzyżowania staje czoło */
const LINIA = 0.2

/** Wzywa zielone na skrzyżowaniach przed sobą i mówi, ile miejsca zostało do najbliższego, na które nie wolno wjechać */
function przedSwiatlami(g: Game, t: Train, brake: number): number {
  const m = t.motion
  const w = g.world
  const calls = wezwaniaOf(g)
  let room = Infinity
  const lit = (x: number, y: number): Point | null => zeSwiatlami(w.mapa, x, y)
  for (const s of skrzyzowania(m, specOf(t).length, PETLA, lit)) {
    calls.prosi(s.x, s.y, t.id, s.z, s.na, g.time)
    const left = s.far - LINIA
    if (left < -0.1 || room < Infinity || (uparty.get(t) ?? 0) > g.time) continue
    const now = kreska(s.x, s.y, s.z, g.time, calls.at(s.x, s.y, g.time))
    if (now === 'jedz' || (now === 'zaraz-stoj' && left < brakingDistance(m.v, brake))) continue
    room = Math.max(0, left)
  }
  return room
}

// --- Auta na szynach ---

/** Pół tramwaju i pół auta: bliżej osi toru auto już zawadza */
const ZAWADZA = 0.36
/** Na chodniku, dwoma kołami na krawężniku: tramwaj przejdzie obok */
const CHODNIK = 0.43
/** Tyle czeka się na kierowcę, na pasażerów z krzepą i na lawetę. Autobus ma dłużej, bo może stać na przystanku albo na czerwonym. */
const CZEKA = {pasazerowie: 6000, kierowca: 9000, laweta: 15_000, autobus: 30_000} as const
/** Tak daleko od torów laweta odstawia autobus */
const ULICA_OBOK = 14
/** Tylu pasażerów trzeba, żeby przestawić auto */
const KRZEPA = 4
const POSTOJOWE = 120

interface Zator {
  kto: number
  od: number
}
const zatory = new WeakMap<Train, Zator>()
/** Auto, którego nie dało się nigdzie przestawić: tramwaj przeciska się obok, bo nic nie może stać wiecznie */
const mimo = new WeakMap<Train, {kto: number; until: number}>()

function najblizszeAuto(g: Game, t: Train, reach: number): {a: Auto; room: number; angle: number} | null {
  const w = g.world
  if (!w.autos.size) return null
  const head = poseAt(t.motion)
  const near = [...w.autoGrid.near(head.x, head.y, reach + 1)]
    .map(id => w.autos.get(id)!)
    .filter(a => Math.abs(a.x - head.x) + Math.abs(a.y - head.y) < 2 * reach + 2)
  if (!near.length) return null
  for (let z = 0; z <= reach + 0.4; z += 0.3) {
    const p = poseAt(t.motion, -z)
    // Auto pod wiaduktem nikomu na górze nie zawadza
    if (w.wiadukty.poziom(t.layer, p.x, p.y, p.angle) !== null) continue
    const [c, n] = [Math.cos(p.angle), Math.sin(p.angle)]
    for (const a of near) {
      const [dx, dy] = [a.x - p.x, a.y - p.y]
      const along = dx * c + dy * n
      if (along < -0.05 || along > 0.35 || Math.abs(dy * c - dx * n) > ZAWADZA) continue
      return {a, room: z + along - placeFor(autoType(a.type)) / 2, angle: p.angle}
    }
  }
  return null
}

/** Zsuwa auto z torów: na chodnik, a gdy tam ciasno, do najbliższego wolnego miejsca. False, gdy nie ma dokąd. */
export function przestaw(g: Game, a: Auto, angle: number, far = CHODNIK): boolean {
  const w = g.world
  const [tx, ty] = [Math.floor(a.x), Math.floor(a.y)]
  const long = placeFor(autoType(a.type))
  const free = (x: number, y: number): boolean => {
    for (const id of w.autoGrid.near(x, y, 1.5)) {
      const o = w.autos.get(id)!
      if (o !== a && Math.hypot(o.x - x, o.y - y) < (long + placeFor(autoType(o.type))) / 2) return false
    }
    return true
  }
  const [c, n] = [Math.cos(angle), Math.sin(angle)]
  // Najpierw na tę stronę, po której już stoi
  const side = (a.y - ty - 0.5) * c - (a.x - tx - 0.5) * n >= 0 ? 1 : -1
  const along = (a.x - tx - 0.5) * c + (a.y - ty - 0.5) * n
  let spot: {x: number; y: number; angle: number} | null = null
  for (const s of [side, -side]) {
    const [x, y] = [tx + 0.5 + c * along - n * far * s, ty + 0.5 + n * along + c * far * s]
    const [px, py] = [Math.floor(x), Math.floor(y)]
    if (!g.canStand(x, y) || w.blocked(px, py) || !free(x, y) || ((px !== tx || py !== ty) && w.tram(px, py))) continue
    spot = {x, y, angle}
    break
  }
  spot ??= parkingNear(g, a.x, a.y, a.type, a)
  if (!spot) return false
  // Auto zostaje przodem mniej więcej tam, gdzie miało
  const flip = Math.cos(a.angle - spot.angle) < 0 ? Math.PI : 0
  a.angle = spot.angle + flip
  a.v = 0
  placeAuto(g, a, spot.x, spot.y)
  g.autosMoved.add(a)
  for (const p of crewOf(g, a)) {
    g.carry(p, a.x, a.y)
    g.tell(p, {x: a.x, y: a.y})
  }
  showAuto(g, a)
  g.world.touch('auto', a)
  return true
}

const kierowca = (g: Game, a: Auto): Player | null => (a.driver?.kind === 'gracz' ? (g.world.players.get(a.driver.id) ?? null) : null)

/** Auto stoi na torach: dzwonek, potem pasażerowie albo laweta. Tramwaj zawsze w końcu pojedzie. */
function oczysc(g: Game, t: Train, a: Auto, angle: number): void {
  let z = zatory.get(t)
  if (z?.kto !== a.id) zatory.set(t, (z = {kto: a.id, od: g.time}))
  const late = g.time - z.od
  const driver = kierowca(g, a)
  if (late % 3000 < 100) honk(g, t, null)
  if (driver && late < 200) g.toast(driver, 'Stoisz na torach. Tramwaj nie ma jak cię ominąć.', 'zle')
  const people = t.groups.reduce((sum, group) => sum + group.count, 0)
  const strong = people >= KRZEPA
  if (late < (driver ? CZEKA.kierowca : strong ? CZEKA.pasazerowie : CZEKA.laweta)) return
  zatory.delete(t)
  if (!przestaw(g, a, angle)) {
    mimo.set(t, {kto: a.id, until: g.time + 10_000})
    return
  }
  const owner = driver ?? g.world.players.get(a.owner)
  if (!owner) return
  const bill = Math.min(POSTOJOWE, Math.max(0, owner.money))
  if (bill) g.earn(owner, -bill)
  g.toast(
    owner,
    strong
      ? msg('Pasażerowie przenieśli twoje auto na chodnik. Za tarasowanie torów: {ile:zl}', {ile: bill})
      : msg('Laweta zdjęła twoje auto z torów: {ile:zl}', {ile: bill}),
    'zle'
  )
}

/** To samo z autobusem, który nigdzie się nie wybiera. Kto ma kierowcę z kursem, ruszy sam. */
function zabierz(g: Game, t: Train, bus: Train): void {
  let z = zatory.get(t)
  if (z?.kto !== bus.id) zatory.set(t, (z = {kto: bus.id, od: g.time}))
  const late = g.time - z.od
  const {driver} = bus
  const siedzi = driver?.kind === 'gracz' ? g.world.players.get(driver.id) : undefined
  if (late % 3000 < 100) honk(g, t, null)
  if (siedzi && late < 200) g.toast(siedzi, 'Stoisz na torach. Tramwaj nie ma jak cię ominąć.', 'zle')
  if (late < CZEKA.autobus) return
  zatory.delete(t)
  const motion = miejsceNaDrodze(g, headTile(bus.motion), specOf(bus).length, bus, ULICA_OBOK, {bezTorow: true})
  if (!motion) return
  for (const rider of g.riders(bus)) g.stepOff(rider)
  relocate(g, bus, motion)
  const owner = g.world.players.get(bus.owner)
  if (owner) g.toast(owner, msg('Pojazd {pociag} zagradza tor, więc laweta przestawia go na bok.', {pociag: bus.name}))
}

/** Tramwaj stuknął auto: nikomu nic się nie stało, ale mandat jest prawdziwy */
export function stluczka(g: Game, t: Train, a: Auto): void {
  const angle = poseAt(t.motion).angle
  const driver = kierowca(g, a)
  honk(g, t, null)
  if (!przestaw(g, a, angle)) mimo.set(t, {kto: a.id, until: g.time + 10_000})
  if (!driver) return
  if (g.ready(driver, 'stluczka', 4000)) g.toast(driver, 'Stłuczka z tramwajem. Tramwaj wygrał, jak zawsze.', 'zle')
  accuse(g, driver, 'wymuszenie')
}

/** Czy tramwaj jedzie tu w ruchu ulicznym, gdzie kraksa z autem to tylko stłuczka */
export const wRuchu = (g: Game, t: Train, x: number, y: number): boolean => t.layer === 'tram' && ukladAt(g.world, x, y) !== null

export interface Przeszkoda {
  room: number
  /** Czeka na światło, a nie na kogoś */
  red: boolean
  /** Za jadącym autem zwalnia do jego prędkości */
  tempo: number
}

const nagle = (m: Motion, room: number): number => (m.v * m.v) / (2 * Math.max(0.05, room))

/** Co zatrzymuje tramwaj w ulicy: światła, auto na szynach albo pieszy na pasach */
export function przedCzolem(g: Game, t: Train, brake: number, piesi: ReadonlyMap<number, Player>): Przeszkoda {
  const m = t.motion
  const out: Przeszkoda = {room: Infinity, red: false, tempo: Infinity}
  const lights = przedSwiatlami(g, t, brake)
  if (lights < Infinity) {
    out.room = lights
    out.red = true
  }
  const reach = brakingDistance(m.v, brake) + m.v * 0.4 + 1.2
  const hit = najblizszeAuto(g, t, reach)
  const skip = mimo.get(t)
  if (hit && !(skip?.kto === hit.a.id && skip.until > g.time)) {
    const {a, angle} = hit
    const away = Math.cos(a.angle - angle) * a.v
    const room = Math.max(0, hit.room - 0.22)
    if (away > 0.5) out.tempo = Math.max(0.8, room > 1 ? away + 1 : away * 0.9)
    else if (room < out.room) {
      const driver = kierowca(g, a)
      // Ktoś wepchnął się tuż przed czoło: dzwonek, hamowanie i notatka dla policji
      if (driver && m.v > 1 && nagle(m, room) > brake * 1.5) {
        if (g.ready(driver, 'wymuszenie', 8000)) {
          honk(g, t, null)
          g.toast(driver, 'Wymuszenie! Tramwaj hamował awaryjnie, a pasażerowie cię zapamiętają.', 'zle')
          accuse(g, driver, 'wymuszenie')
        }
      }
      out.room = room
      out.red = false
      if (m.v === 0) oczysc(g, t, a, angle)
    }
  }
  const bus = autobusPrzed(g, t, reach)
  if (m.v === 0 && !hit && !bus) zatory.delete(t)
  if (bus) {
    if (bus.v > 0.5) out.tempo = Math.min(out.tempo, Math.max(0.8, bus.room > 1 ? bus.v + 1 : bus.v * 0.9))
    else if (bus.room < out.room) {
      out.room = bus.room
      out.red = false
      if (m.v === 0 && bus.kto.driver?.kind !== 'maszynista') zabierz(g, t, bus.kto)
    }
  }
  const cow = krowaNaTorach(g, t, reach)
  if (cow !== null && cow < out.room) {
    out.room = cow
    out.red = false
    if (m.v === 0 && g.time % 1500 < 100) honk(g, t, null)
  }
  const walker = pieszyNaPasach(g, t, reach, piesi)
  if (walker !== null && walker < out.room) {
    out.room = walker
    out.red = false
  }
  return out
}

/** Krowa na szynach: tramwaj jeździ na widoczność, więc staje przed nią i dzwoni, aż zejdzie */
function krowaNaTorach(g: Game, t: Train, reach: number): number | null {
  if (!g.world.obstacles.size) return null
  const m = t.motion
  let {x, y} = headTile(m)
  let far = -m.d
  for (let i = m.seg; i < m.dirs.length && far < reach; i++) {
    far += segmentLength(m, i)
    x += DX[m.dirs[i]!]
    y += DY[m.dirs[i]!]
    // Na polu z krową tramwaj już by w nią wjechał, więc staje przed jego krawędzią
    if (g.world.obstacles.has(g.world.klucz(t.layer, x, y, m.dirs[i]!))) return Math.max(0, far - 0.08)
  }
  return null
}

/** Tyle wolno stać na pasach przed tramwajem */
const SPACER_MS = 9000
const stoi = new WeakMap<Player, {od: number; at: number}>()

/** Pieszy, który już jest na pasach, ma pierwszeństwo także przed tramwajem, o ile ten zdąży stanąć */
function pieszyNaPasach(g: Game, t: Train, reach: number, piesi: ReadonlyMap<number, Player>): number | null {
  if (!piesi.size) return null
  const m = t.motion
  let {x, y} = headTile(m)
  let far = -m.d
  for (let i = m.seg; i < m.dirs.length && far < reach; i++) {
    far += segmentLength(m, i)
    x += DX[m.dirs[i]!]
    y += DY[m.dirs[i]!]
    const p = g.world.gora(t.layer, x, y, m.dirs[i]!) ? undefined : piesi.get(tileKey(x, y))
    if (!p || !onZebra(g.world, p.x, p.y) || far < brakingDistance(m.v, 3) - 0.1) continue
    const seen = stoi.get(p)
    if (!seen || g.time - seen.at > 1000) stoi.set(p, {od: g.time, at: g.time})
    else {
      seen.at = g.time
      if (g.time - seen.od > SPACER_MS) {
        // Motorniczy wysiada i przestawia go osobiście
        const d = m.dirs[i]!
        for (const s of [1, -1]) {
          const [px, py] = [x + 0.5 - DY[d] * 0.42 * s, y + 0.5 + DX[d] * 0.42 * s]
          if (!g.canStand(px, py)) continue
          g.teleport(p, px, py)
          g.toast(p, 'Motorniczy przestawił cię na chodnik. Bez słowa, ale z westchnieniem.')
          break
        }
        stoi.delete(p)
      } else if ((g.time - seen.od) % 3000 < 100) honk(g, t, null)
    }
    return Math.max(0, far - 0.15)
  }
  return null
}

/** Co kilka sekund: zapomina wezwania, o które nikt już nie pyta */
export function stepTramwaje(g: Game): void {
  if (g.tick % 50 === 0) wezwaniaOf(g).sprzataj(g.time)
}
