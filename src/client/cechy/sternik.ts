import {statekType, type StatekType} from '../../shared/catalog/statki.ts'
import {clamp} from '../../shared/geo.ts'
import type {StatekInfo} from '../../shared/protocol.ts'
import {windAt} from '../../shared/wiatr.ts'
import {
  bestSail,
  burnOf,
  type Fala,
  goryNear,
  iceAt,
  type Kadlub,
  mayMove,
  offWind,
  type Rafa,
  rows,
  RHYTHM,
  sail,
  seaAt,
  type Ster,
  type Warunki
} from '../../shared/zegluga.ts'
import {EYE_LEVEL, type Seat} from '../eyes.ts'
import {pad} from '../input/pad.ts'
import {morze} from '../morze.ts'
import {sendAuto} from '../net.ts'
import {reklama} from '../reklamy.ts'
import {miaraOf, type Statki, turnTo} from '../render/statki.ts'
import {PULL} from '../render/statki/wiosla.ts'
import {act, serverNow, ster, ui} from '../state.ts'
import {type Boat, world} from '../world.ts'
import type {Miejsce, Ruch} from './cecha.ts'

const STEP = 1 / 60
const SEND_MS = 100
/** Jedno pociągnięcie wiosłem: chwilę ciągnie, a potem łódka sunie sama */
const STROKE = 1.15

/** Prowadzi statek od razu, bez czekania na serwer, i co chwilę mówi mu, gdzie jest */
export class Sternik {
  readonly rig: Kadlub = {x: 0, y: 0, angle: 0, v: 0, side: 0, turn: 0}
  readonly #boats: Statki
  readonly #self: Miejsce['self']
  #info: StatekInfo | null = null
  #fuel = 1
  #sentAt = 0
  #sent = {x: 0, y: 0, angle: 0, v: 0}
  /** Kamera za rufą nie szarpie się razem ze sterem */
  #lens = 0
  #far = 0
  #rowed = false
  #sailAt = 0
  /** W co i jak mocno uderzył w tej klatce; hałas robi z tego cecha */
  readonly last: {hit: number; what: Rafa | null; ice: boolean; stroke: boolean} = {hit: 0, what: null, ice: false, stroke: false}
  #ice = false

  constructor(boats: Statki, self: Miejsce['self']) {
    this.#boats = boats
    this.#self = self
    world.on('moved', (x, y) => {
      if (this.#info === null || Math.hypot(x - this.rig.x, y - this.rig.y) < 0.05) return
      Object.assign(this.rig, {x, y, v: 0, side: 0, turn: 0})
      const b = world.statki.get(this.#info.id)
      if (b) this.rig.angle = b.tangle
      this.#sent = {x, y, angle: this.rig.angle, v: 0}
    })
  }

  /** Statek, na którego pokładzie stoi gracz */
  get boat(): Boat | undefined {
    const id = ui.me?.statek
    return id == null ? undefined : world.statki.get(id)
  }

  get type(): StatekType | null {
    const b = this.boat
    return b ? statekType(b.info.type) : null
  }

  get steers(): boolean {
    return this.boat?.info.helm === ui.me?.id && this.boat?.info.sunk === undefined
  }

  move(dt: number, move: Ruch, turned: number): boolean {
    Object.assign(this.last, {hit: 0, what: null, stroke: false})
    if (ui.me?.statek == null) {
      if (ster.statek) this.#leave()
      return false
    }
    const b = this.boat
    // Opis statku idzie osobną wiadomością, więc przez chwilę po wejściu może go nie być
    if (!b) return true
    if (this.steers) this.#steer(b, dt, move, turned)
    else {
      this.#info = null
      this.#boats.mine = null
      this.#fuel = b.info.fuel
      this.#lens += turnTo(this.#lens, b.angle) * (1 - Math.exp(-dt * 4))
    }
    this.#self.x = b.x
    this.#self.y = b.y
    this.#show(b)
    return true
  }

  #leave(): void {
    this.#info = null
    this.#boats.mine = null
    this.#far = 0
    Object.assign(ster, {statek: null, back: false, pump: null})
  }

  #steer(b: Boat, dt: number, move: Ruch, turned: number): void {
    const {rig} = this
    const {info} = b
    if (this.#info?.id !== info.id) {
      Object.assign(rig, {x: b.tx, y: b.ty, angle: b.tangle, v: 0, side: 0, turn: 0})
      this.#lens = b.tangle
      this.#sent = {x: rig.x, y: rig.y, angle: rig.angle, v: 0}
      this.#boats.mine = info.id
      ster.auto = true
    }
    if (this.#info !== info) this.#fuel = info.fuel
    this.#info = info
    const type = statekType(info.type)
    const hands = this.#hands(move, turned, type)
    const time = serverNow()
    const wind = windAt(time)
    const {pace} = seaAt(morze, type, rig.x, rig.y, time)
    const ice = iceAt(morze, rig.x, rig.y, time)
    // Pierwszy metr lodu to uderzenie, a dalej już tylko chrupie
    this.last.ice = ice && !this.#ice && Math.abs(rig.v) > 0.8
    this.#ice = ice
    this.#trim(type, info, wind.force)
    const w: Warunki = {wind, sail: info.sail ?? 0, empty: this.#fuel <= 0, pace, time, stroke: this.#row(type, hands, dt)}
    for (let left = dt; left > 1e-4; left -= STEP) {
      const out: Fala = sail(rig, hands, type, morze, w, Math.min(STEP, left))
      this.#fuel = Math.max(0, this.#fuel - burnOf(type, out.moved, rig.v))
      if (out.hit > this.last.hit) Object.assign(this.last, {hit: out.hit, what: out.what})
    }
    this.#nudge(b, type, dt)
    this.#floe(type, time)
    this.#lens += turnTo(this.#lens, rig.angle) * (1 - Math.exp((-dt * 5) / (1 + type.length * 0.16)))
    Object.assign(b, {x: rig.x, y: rig.y, angle: rig.angle, tx: rig.x, ty: rig.y, tangle: rig.angle, v: rig.v})
    const now = performance.now()
    const s = this.#sent
    if (now - this.#sentAt < SEND_MS || (s.x === rig.x && s.y === rig.y && s.angle === rig.angle && s.v === rig.v)) return
    this.#sentAt = now
    this.#sent = {x: rig.x, y: rig.y, angle: rig.angle, v: rig.v}
    sendAuto(rig.x, rig.y, rig.angle, rig.v)
  }

  /** Automat stawia tyle żagla, ile dziś można; kto woli sam, ten rusza dźwignią */
  #trim(type: StatekType, info: StatekInfo, force: number): void {
    if (!type.sail || !ster.auto || performance.now() < this.#sailAt) return
    const want = bestSail(force)
    if (Math.abs((info.sail ?? 0) - want) < 0.09) return
    this.#sailAt = performance.now() + 1500
    void act({t: 'zagiel', up: want})
  }

  /** Rytm wiosła. Kto puści i pociągnie znowu na początku ruchu, wiosłuje równo i płynie szybciej. */
  #row(type: StatekType, hands: Ster, dt: number): number {
    const {oar} = this.#boats
    if (!rows(type)) return 1
    const pulls = hands.gas > 0.1
    const before = oar.phase
    if (pulls || oar.phase > 0.02) oar.phase = (oar.phase + dt / STROKE) % 1
    if (pulls && !this.#rowed) {
      const good = before > 0.8 || before < 0.12
      ster.rytm = good ? Math.min(1, ster.rytm + 0.25) : ster.rytm * 0.5
      if (good || before > PULL) oar.phase = 0
    } else ster.rytm = Math.max(0, ster.rytm - dt * 0.09)
    this.#rowed = pulls
    if (pulls && (oar.phase < before || (before === 0 && oar.phase > 0))) this.last.stroke = true
    oar.pull += ((pulls ? 1 : 0) - oar.pull) * Math.min(1, dt * 5)
    ster.faza = Math.round(oar.phase * 20) / 20
    // Średnio wychodzi równo, tylko że raz ciągnie, a raz sunie
    const swing = oar.phase < PULL ? 1.9 : 0.35
    return swing * (1 + (RHYTHM - 1) * ster.rytm)
  }

  /** Klawisze i gałka pada kręcą sterem, a kciuk na ekranie pokazuje, dokąd płynąć */
  #hands(move: Ruch, turned: number, type: StatekType): Ster {
    if (ui.panel || ui.chatOpen || ui.hud || reklama.trwa || ui.phase !== 'gra') return {gas: 0, wheel: 0}
    const mode = pad.ostatnieWejscie.wartosc
    const {stan} = pad
    if (mode === 'pad' && stan.polaczony) {
      const {x} = stan.lewy
      return {gas: clamp(stan.r2 - stan.l2, -1, 1), wheel: Math.sign(x) * Math.abs(x) ** 1.5}
    }
    if (mode !== 'dotyk') return {gas: move.y < -0.3 ? 1 : move.y > 0.3 ? -1 : 0, wheel: Math.abs(move.x) > 0.3 ? Math.sign(move.x) : 0}
    const long = Math.hypot(move.x, move.y)
    if (ster.back) return {gas: -1, wheel: long < 0.15 ? 0 : clamp(move.x * 1.4, -1, 1)}
    if (long < 0.15) return {gas: 0, wheel: 0}
    const [c, s] = [Math.cos(turned), Math.sin(turned)]
    const off = turnTo(this.rig.angle, Math.atan2(move.y * c - move.x * s, move.x * c + move.y * s))
    // Wielki kadłub obraca się długo po puszczeniu steru, więc kontruje się wcześniej
    const wheel = clamp(off * 1.6 - this.rig.turn * (0.2 + type.length * 0.1), -1, 1)
    return {gas: long * (Math.abs(off) > 1.4 ? 0.45 : 1), wheel}
  }

  /** Burta w burtę: statki odpychają się miękko, zamiast przez siebie przepływać */
  #nudge(b: Boat, type: StatekType, dt: number): void {
    const {rig} = this
    for (const o of world.statki.values()) {
      if (o === b || o.info.hauled || o.info.sunk !== undefined) continue
      const other = statekType(o.info.type)
      if (Math.hypot(o.x - rig.x, o.y - rig.y) > (type.length + other.length) / 2 + 0.4) continue
      let [far, dx, dy] = [Infinity, 0, 0]
      for (const m of spine(type))
        for (const n of spine(other)) {
          const ex = rig.x + Math.cos(rig.angle) * m - o.x - Math.cos(o.angle) * n
          const ey = rig.y + Math.sin(rig.angle) * m - o.y - Math.sin(o.angle) * n
          const e = Math.hypot(ex, ey)
          if (e < far) [far, dx, dy] = [e, ex, ey]
        }
      const touch = (type.width + other.width) / 2
      if (far >= touch || far < 1e-3) continue
      const [nx, ny] = [dx / far, dy / far]
      const [c, s] = [Math.cos(rig.angle), Math.sin(rig.angle)]
      const [along, across] = [c * nx + s * ny, c * ny - s * nx]
      // Pusty statek na kotwicy nie może nikomu zamknąć portu: ociera się i puszcza bokiem
      const empty = o.info.helm === null
      const push = empty ? Math.sign(across) * Math.min(touch - far, dt * 0.25) : (touch - far) * 0.4
      const next = {x: rig.x + (empty ? -s : nx) * push, y: rig.y + (empty ? c : ny) * push, angle: rig.angle}
      if (mayMove(morze, type, rig, next, serverNow())) Object.assign(rig, next)
      const speed = -(along * rig.v + across * rig.side)
      if (speed <= 0) continue
      if (empty) {
        rig.v *= Math.exp(-dt * 0.5)
        continue
      }
      rig.v += along * speed * 1.1
      rig.side += across * speed * 1.1
      if (speed > this.last.hit) Object.assign(this.last, {hit: speed, what: 'pomost'})
    }
  }

  /** Góra lodowa ustępuje tylko w opowieściach */
  #floe(type: StatekType, time: number): void {
    const {rig} = this
    for (const g of goryNear(morze, rig.x, rig.y, type.length / 2 + 3, time)) {
      for (const m of spine(type)) {
        const [dx, dy] = [rig.x + Math.cos(rig.angle) * m - g.x, rig.y + Math.sin(rig.angle) * m - g.y]
        const far = Math.hypot(dx, dy)
        const touch = g.r * 0.85 + type.width / 2
        if (far >= touch || far < 1e-3) continue
        const next = {x: rig.x + (dx / far) * (touch - far), y: rig.y + (dy / far) * (touch - far), angle: rig.angle}
        if (mayMove(morze, type, rig, next, time)) Object.assign(rig, next)
        const along = (Math.cos(rig.angle) * dx + Math.sin(rig.angle) * dy) / far
        const speed = -along * rig.v
        if (speed <= 0) continue
        rig.v += along * speed * 1.3
        if (speed > this.last.hit) Object.assign(this.last, {hit: speed, what: 'skala'})
      }
    }
  }

  #show(b: Boat): void {
    const type = statekType(b.info.type)
    const wind = windAt(serverNow())
    // Zaokrąglone, żeby pulpit przeliczał się przy zmianie, a nie co klatkę
    const near = (v: number, n: number): number => Math.round(v * n) / n
    const now = {
      id: b.info.id,
      helm: this.steers,
      speed: near(Math.abs(b.v), 5),
      fuel: near(this.steers ? this.#fuel : b.info.fuel, 200),
      sail: near(b.info.sail ?? 0, 20),
      force: near(wind.force, 25),
      // Skąd wieje względem dziobu: 0 = prosto w twarz, dodatnie = z prawej
      wind: near(turnTo(b.angle, wind.angle + Math.PI), 30),
      off: near(offWind(b.angle, wind), 30),
      ice: iceAt(morze, b.x, b.y, serverNow())
    }
    if (!ster.statek) ster.statek = {...now, top: type.speed + (type.sail ?? 0)}
    else Object.assign(ster.statek, now)
  }

  /** Oczy sternika albo kamera za rufą */
  seat(): (Seat & {v: number}) | null {
    const b = this.boat
    if (!b) return null
    const m = miaraOf(b.info.type)
    const {y, pitch, roll} = this.#boats.tiltOf(b.info.id)
    if (ui.view === 'oczy') {
      const at = this.#boats.spotOf(b.info.id, ui.me!.id)
      if (at) return {x: at.x, y: at.z, z: at.y + (at.sits ? 0.2 : EYE_LEVEL), angle: b.angle, pitch, roll, v: b.v, back: [0, 0]}
    }
    const long = m.front - m.back
    // Kamera zostaje z tyłu, gdy statek się rozpędza, i dogania go na postoju
    this.#far += (Math.abs(b.v) * 0.12 - this.#far) * 0.05
    const z = y + Math.min(m.tall, 0.4 + long * 0.12) * 0.8 + 0.12
    return {x: b.x, y: b.y, z, angle: this.#lens, pitch: -0.2, roll: 0, v: b.v, back: [1.7 + long * 0.95 + this.#far, 0.34 + long * 0.13]}
  }
}

const spines = new Map<string, number[]>()
/** Koła wzdłuż osi: przy tej wielkości lepiej ślizgać się po burcie, niż haczyć rogami */
function spine(type: StatekType): number[] {
  let out = spines.get(type.id)
  if (out) return out
  const half = Math.max(0, (type.length - type.width) / 2)
  const n = Math.max(1, Math.ceil((half * 2) / Math.max(0.3, type.width * 0.7)))
  out = Array.from({length: n + 1}, (_, i) => -half + (half * 2 * i) / n)
  spines.set(type.id, out)
  return out
}
