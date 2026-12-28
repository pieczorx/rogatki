import {type AutoType, autoType} from '../../shared/catalog/auta.ts'
import {clamp} from '../../shared/geo.ts'
import {burn, paceAt, type Pedals, type Rig, roll, shoveable} from '../../shared/jazda.ts'
import type {AutoInfo} from '../../shared/protocol.ts'
import type {Seat} from '../eyes.ts'
import {pad} from '../input/pad.ts'
import {sendAuto} from '../net.ts'
import {type Flota, shortTurn} from '../render/auta/flota.ts'
import type {Traffic} from '../render/traffic.ts'
import {actions, ui, wheel} from '../state.ts'
import {type ParkedAuto, world} from '../world.ts'
import type {Miejsce, Ruch} from './cecha.ts'

const STEP = 1 / 60
const SEND_MS = 100
/** Dwa auta stykają się, gdy ich środki są bliżej niż tyle */
const TOUCH = 0.4

/** Co się stało z autem w tej klatce; dźwięk i dym robi z tego cecha */
export interface Zajscie {
  hit: number
  skid: boolean
}

/** Prowadzi auto od razu, bez czekania na serwer, i co chwilę mówi mu, gdzie jest */
export class Kierowca {
  readonly rig: Rig = {x: 0, y: 0, angle: 0, v: 0, side: 0, wheel: 0}
  readonly #flota: Flota
  readonly #traffic: Traffic
  readonly #self: Miejsce['self']
  #info: AutoInfo | null = null
  #fuel = 1
  #sentAt = 0
  #sent = {x: 0, y: 0, v: 0}
  /** Auto w wodzie czeka na lawetę: serwer powie, gdzie je postawiła */
  #sunkAt = 0
  #space = false
  /** Kamera za autem nie szarpie się razem z kierownicą */
  #lens = 0
  /** Z góry auto ginie między domami, więc po wsiadaniu kamera sama staje za nim; kto to cofnie, tego gra już nie poprawia */
  #lower = true
  #lowered = false
  readonly last: Zajscie = {hit: 0, skid: false}

  constructor({flota, traffic}: Miejsce['view'], self: Miejsce['self']) {
    this.#flota = flota
    this.#traffic = traffic
    this.#self = self
    addEventListener('keydown', e => {
      if (e.code === 'Space' && wheel.auto && !ui.chatOpen) this.#space = true
    })
    addEventListener('keyup', e => {
      if (e.code === 'Space') this.#space = false
    })
    addEventListener('blur', () => (this.#space = false))
    world.on('moved', (x, y) => {
      if (this.#info === null || (Math.hypot(x - this.rig.x, y - this.rig.y) < 0.05 && !this.#sunkAt)) return
      Object.assign(this.rig, {x, y, v: 0, side: 0})
      const a = world.autos.get(this.#info.id)
      if (a) this.rig.angle = a.tangle
      this.#sent = {x, y, v: 0}
      this.#sunkAt = 0
    })
  }

  /** Auto, w którym siedzi gracz */
  get auto(): ParkedAuto | undefined {
    const id = ui.me?.auto
    return id == null ? undefined : world.autos.get(id)
  }

  get type(): AutoType | null {
    const a = this.auto
    return a ? autoType(a.info.type) : null
  }

  /** True, gdy to gracz trzyma kierownicę */
  get drives(): boolean {
    const d = this.auto?.info.driver
    return d?.kind === 'gracz' && d.id === ui.me?.id
  }

  move(dt: number, move: Ruch, turned: number): boolean {
    this.last.hit = 0
    this.last.skid = false
    if (ui.me?.auto == null) {
      if (wheel.auto) this.#leave()
      return false
    }
    const a = this.auto
    // Opis auta idzie osobną wiadomością, więc przez chwilę po wsiadaniu może go nie być
    if (!a) return true
    if (this.drives) this.#drive(a, dt, move, turned)
    else {
      this.#info = null
      this.#flota.mine = null
      this.#fuel = a.info.fuel
    }
    this.#self.x = a.x
    this.#self.y = a.y
    if (!wheel.auto && this.drives && this.#lower && ui.view === 'gora') {
      actions.eyes()
      this.#lowered = ui.eyes
    } else if (this.#lowered && ui.view === 'gora') this.#lower = this.#lowered = false
    this.#show(a)
    return true
  }

  #leave(): void {
    if (this.#lowered && ui.view === 'plecy') {
      actions.eyes()
      actions.eyes()
    }
    this.#lowered = false
    this.#info = null
    this.#flota.mine = null
    wheel.auto = null
    wheel.pump = null
    wheel.brake = 0
    wheel.hand = false
  }

  #drive(a: ParkedAuto, dt: number, move: Ruch, turned: number): void {
    const {rig} = this
    const {info} = a
    if (this.#info?.id !== info.id) {
      Object.assign(rig, {x: a.tx, y: a.ty, angle: a.tangle, v: 0, side: 0, wheel: 0})
      this.#lens = a.tangle
      this.#sent = {x: rig.x, y: rig.y, v: 0}
      this.#flota.mine = info.id
    }
    // Serwer liczy paliwo po swojemu i co jakiś czas mówi, ile zostało naprawdę
    if (this.#info !== info) this.#fuel = info.fuel
    this.#info = info
    if (this.#sunkAt) {
      if (performance.now() - this.#sunkAt > 2500) this.#sunkAt = 0
      return
    }
    const type = autoType(info.type)
    const pedals = this.#pedals(move, turned)
    for (let left = dt; left > 1e-4; left -= STEP) {
      const step = Math.min(STEP, left)
      const pace = paceAt(world, rig.x, rig.y)
      const out = roll(rig, pedals, type, world, step, this.#fuel <= 0)
      this.#fuel = Math.max(0, this.#fuel - burn(type, out.moved, rig.v, pace))
      this.last.hit = Math.max(this.last.hit, out.hit, this.#bump(info.id))
      this.last.skid ||= out.skid
      if (!out.water) continue
      this.#sunkAt = performance.now()
      sendAuto(rig.x, rig.y, rig.angle, rig.v)
      rig.v = rig.side = 0
      break
    }
    this.#lens += shortTurn(this.#lens, rig.angle) * (1 - Math.exp(-dt * 6))
    Object.assign(a, {x: rig.x, y: rig.y, angle: rig.angle, tx: rig.x, ty: rig.y, tangle: rig.angle, v: rig.v})
    const now = performance.now()
    const {x, y, v} = this.#sent
    if (this.#sunkAt || now - this.#sentAt < SEND_MS || (x === rig.x && y === rig.y && v === rig.v)) return
    this.#sentAt = now
    this.#sent = {x: rig.x, y: rig.y, v: rig.v}
    sendAuto(rig.x, rig.y, rig.angle, rig.v)
  }

  /** Klawisze i gałka pada kręcą kierownicą, a kciuk na ekranie pokazuje, dokąd jechać */
  #pedals(move: Ruch, turned: number): Pedals {
    const {rig} = this
    const out: Pedals = {gas: 0, brake: wheel.brake, wheel: 0, hand: wheel.hand || this.#space}
    if (ui.panel || ui.chatOpen || ui.hud || ui.phase !== 'gra') return {gas: 0, brake: 0, wheel: 0, hand: true}
    const mode = pad.ostatnieWejscie.wartosc
    const {stan} = pad
    if (mode === 'pad' && stan.polaczony) {
      const {x} = stan.lewy
      out.gas = Math.max(out.gas, stan.r2)
      out.brake = Math.max(out.brake, stan.l2)
      // Środek gałki ma być spokojny, bo na nim jedzie się prosto
      out.wheel = Math.sign(x) * Math.abs(x) ** 1.5
      out.hand ||= stan.przyciski.r1 || stan.przyciski.l1
      return out
    }
    const long = Math.hypot(move.x, move.y)
    if (mode !== 'dotyk') {
      if (move.y < -0.3) out.gas = 1
      if (move.y > 0.3) out.brake = 1
      out.wheel = Math.abs(move.x) > 0.3 ? Math.sign(move.x) : 0
      out.hand ||= move.run
      return out
    }
    if (long < 0.15) return out
    const [c, s] = [Math.cos(turned), Math.sin(turned)]
    const way = Math.atan2(move.y * c - move.x * s, move.x * c + move.y * s)
    const off = shortTurn(rig.angle, way)
    if (Math.abs(off) > 2.2 && rig.v < 1.2) {
      out.brake = Math.max(out.brake, long)
      out.wheel = clamp(-shortTurn(rig.angle + Math.PI, way) * 2, -1, 1)
      return out
    }
    out.wheel = clamp(off * 1.9, -1, 1)
    // Przed ostrym zakrętem noga sama schodzi z gazu
    if (Math.abs(off) > 1.1 && rig.v > 3) out.brake = Math.max(out.brake, 0.55)
    else if (!out.brake) out.gas = Math.max(out.gas, long)
    return out
  }

  /** Stłuczka z innym autem: odpycha i oddaje część pędu */
  #bump(me: number): number {
    let hit = 0
    for (const o of world.autos.values()) {
      if (o.info.id === me) continue
      // Radiowóz z tyłu depcze po piętach, ale nie spycha; dopiero gdy zajedzie drogę, jest w co uderzyć
      const ahead = (o.x - this.rig.x) * Math.cos(this.rig.angle) + (o.y - this.rig.y) * Math.sin(this.rig.angle)
      if (!o.info.siren || ahead > 0.2) hit = Math.max(hit, this.#touch(o.x, o.y))
    }
    for (const o of this.#traffic.cars) hit = Math.max(hit, this.#touch(o.px, o.pz))
    return hit
  }

  #touch(x: number, y: number): number {
    const {rig} = this
    const [dx, dy] = [rig.x - x, rig.y - y]
    const far = Math.hypot(dx, dy)
    if (far >= TOUCH || far < 1e-3) return 0
    const [nx, ny] = [dx / far, dy / far]
    const [px, py] = [rig.x + nx * (TOUCH - far) * 0.5, rig.y + ny * (TOUCH - far) * 0.5]
    if (shoveable(world, px, py)) {
      rig.x = px
      rig.y = py
    }
    const [fx, fy] = [Math.cos(rig.angle), Math.sin(rig.angle)]
    const speed = -(fx * nx + fy * ny) * rig.v
    if (speed <= 0) return 0
    rig.v *= 0.55
    rig.side += (-fy * nx + fx * ny) * speed * 0.6
    return speed
  }

  #show(a: ParkedAuto): void {
    const type = autoType(a.info.type)
    const pace = paceAt(world, a.x, a.y)
    // Zaokrąglone, żeby pulpit przeliczał się przy zmianie, a nie co klatkę
    const speed = Math.round(Math.abs(a.v) * 5) / 5
    const fuel = Math.round((this.drives ? this.#fuel : a.info.fuel) * 200) / 200
    const limit = pace.road ? pace.limit : 0
    const now = {id: a.info.id, speed, fuel, limit, top: type.speed, range: type.range, driver: this.drives}
    if (!wheel.auto) wheel.auto = now
    else Object.assign(wheel.auto, now)
  }

  /** Fotel kierowcy albo miejsce kamery za autem */
  seat(): (Seat & {v: number}) | null {
    const a = this.auto
    if (!a) return null
    const size = this.#flota.sizeOf(a.info.type, a.info.color)
    const behind = ui.view === 'plecy'
    const angle = behind && this.drives ? this.#lens : a.angle
    const z = this.#flota.heightOf(a.info.id) + size.tall * (behind ? 0.9 : 0.86)
    // Kamera musi patrzeć ponad głowami przechodniów, a przy większej prędkości zostaje trochę z tyłu
    // i trochę w lewo, nad osią ulicy, bo korony drzew zwisają nad prawym pasem
    const aside = behind ? 0.17 : 0
    return {
      x: a.x + Math.sin(angle) * aside,
      y: a.y - Math.cos(angle) * aside,
      z,
      angle,
      pitch: behind ? -0.18 : 0,
      roll: 0,
      back: [2.2 + Math.abs(a.v) * 0.07, 0.36],
      v: a.v
    }
  }
}
