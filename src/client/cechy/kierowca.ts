import {type AutoType, autoType} from '../../shared/catalog/auta.ts'
import {clamp} from '../../shared/geo.ts'
import {burn, paceAt, type Pedals, type Rig, roll, shoveable} from '../../shared/jazda.ts'
import type {AutoInfo} from '../../shared/protocol.ts'
import type {Seat} from '../eyes.ts'
import {pad} from '../input/pad.ts'
import {sendAuto} from '../net.ts'
import {reklama} from '../reklamy.ts'
import {type Flota, shortTurn, type Size, sizeOf} from '../render/auta/flota.ts'
import {seatSpot} from '../render/auta/index.ts'
import {type Miara, miaraOf} from '../render/statki.ts'
import type {Traffic} from '../render/traffic.ts'
import {actions, ui, wheel} from '../state.ts'
import {uklad} from '../ui/uklad.ts'
import {type ParkedAuto, world} from '../world.ts'
import type {Miejsce, Ruch} from './cecha.ts'

const STEP = 1 / 60
const SEND_MS = 100
/** Auto z tła ulicy; dokładne wymiary zna tylko rysunek */
const PLAIN = {front: 0.3, back: -0.3, half: 0.14, tall: 0.3}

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
  /** O tyle dalej staje kamera, żeby było widać sanki ciągnięte za autem */
  #tail = 0
  /** Pokład zasłania nadbudówka, więc na promie kamera wjeżdża nad nią; od 0 do 1 */
  #nadPromem = 0
  #prom: Miara | null = null
  /** Z góry auto ginie między domami, więc po wsiadaniu kamera sama staje za nim; kto to cofnie, tego gra już nie poprawia */
  #lower = true
  #lowered = false
  #seated = false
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
      Object.assign(this.rig, {x, y, z: world.spis.osiadz(x, y, this.rig.z ?? 0), v: 0, side: 0})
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
    if (this.drives && !a.info.prom) this.#drive(a, dt, move, turned)
    else {
      this.#info = null
      this.#flota.mine = null
      this.#fuel = a.info.fuel
      // Na promie auto stoi, a dokąd płynie, wie świat (world.step)
      this.#lens = a.angle
    }
    this.#self.x = a.x
    this.#self.y = a.y
    this.#self.z = a.z
    const prom = a.info.prom ? world.statki.get(a.info.prom.statek)?.info.type : world.rampy.pod(a.x, a.y)?.type.id
    if (prom) this.#prom = miaraOf(prom)
    this.#nadPromem += ((prom ? 1 : 0) - this.#nadPromem) * (1 - Math.exp(-dt * 2.5))
    // Wieść, kto prowadzi, bywa późniejsza niż samo wsiadanie, więc kamera czeka na nią, a nie na pierwszą klatkę
    if (!this.#seated && this.drives) {
      this.#seated = true
      if (this.#lower && ui.view === 'gora') {
        actions.eyes()
        this.#lowered = ui.eyes
      }
    } else if (this.#lowered && ui.view === 'gora') this.#lower = this.#lowered = false
    this.#show(a)
    return true
  }

  #leave(): void {
    if (this.#lowered && ui.view === 'plecy') {
      actions.eyes()
      actions.eyes()
    }
    this.#lowered = this.#seated = false
    this.#info = null
    this.#sunkAt = 0
    this.#nadPromem = 0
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
      Object.assign(rig, {x: a.tx, y: a.ty, z: a.z, angle: a.tangle, v: 0, side: 0, wheel: 0})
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
      const pace = paceAt(world, rig.x, rig.y, rig.z)
      const out = roll(rig, pedals, type, world, step, this.#fuel <= 0, sizeOf(info.type))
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
    this.#tail += ((a.info.kulig ?? 0) * 0.75 - this.#tail) * (1 - Math.exp(-dt * 2))
    this.#flota.steer = rig.wheel
    Object.assign(a, {x: rig.x, y: rig.y, z: rig.z ?? 0, angle: rig.angle, tx: rig.x, ty: rig.y, tangle: rig.angle, v: rig.v})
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
    if (ui.panel || ui.chatOpen || ui.hud || reklama.trwa || ui.phase !== 'gra') return {gas: 0, brake: 0, wheel: 0, hand: true}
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
      // Radiowóz depcze po piętach, ale nie spycha; dopiero gdy zajeżdża drogę, jest w co uderzyć
      if (!o.info.siren || ui.me?.wanted?.late) hit = Math.max(hit, this.#touch(o.x, o.y, o.z, o.angle, sizeOf(o.info.type)))
    }
    for (const o of this.#traffic.zawady) if (o.autobus) hit = Math.max(hit, this.#touch(o.x, o.y, o.z, o.angle, o.size))
    for (const o of this.#traffic.cars) hit = Math.max(hit, this.#touch(o.px, o.pz, o.z, o.angle, PLAIN))
    return hit
  }

  /** Każde auto to dwa koła na osiach: przy tej wielkości lepiej ślizgać się po zderzaku, niż haczyć rogami */
  #touch(x: number, y: number, z: number, angle: number, size: Pick<Size, 'front' | 'back' | 'half'>): number {
    const {rig} = this
    if (Math.abs((rig.z ?? 0) - z) > 0.4) return 0
    const own = sizeOf(this.#info!.type)
    if (Math.hypot(rig.x - x, rig.y - y) > own.front + size.front + 0.3) return 0
    let [far, dx, dy] = [Infinity, 0, 0]
    for (const mine of [own.front - own.half, own.back + own.half]) {
      // Długi autobus to więcej kół, żeby nikt nie wjechał mu między osie
      const [od, po] = [size.back + size.half, size.front - size.half]
      const n = Math.max(2, Math.ceil((po - od) / (size.half * 2)))
      for (let i = 0; i <= n; i++) {
        const his = od + ((po - od) * i) / n
        const ex = rig.x + Math.cos(rig.angle) * mine - x - Math.cos(angle) * his
        const ey = rig.y + Math.sin(rig.angle) * mine - y - Math.sin(angle) * his
        const e = Math.hypot(ex, ey)
        if (e < far) [far, dx, dy] = [e, ex, ey]
      }
    }
    const touch = own.half + size.half
    if (far >= touch || far < 1e-3) return 0
    const [nx, ny] = [dx / far, dy / far]
    const [px, py] = [rig.x + nx * (touch - far) * 0.5, rig.y + ny * (touch - far) * 0.5]
    if (shoveable(world, px, py, rig.z)) {
      rig.x = px
      rig.y = py
    }
    // Ginie tylko prędkość w stronę zderzaka: otarcie bokiem prawie nic nie kosztuje, a czołówka wszystko
    const [along, across] = [Math.cos(rig.angle) * nx + Math.sin(rig.angle) * ny, Math.cos(rig.angle) * ny - Math.sin(rig.angle) * nx]
    const speed = -(along * rig.v + across * rig.side)
    if (speed <= 0) return 0
    rig.v += along * speed * 1.15
    rig.side += across * speed * 1.15
    return speed
  }

  #show(a: ParkedAuto): void {
    const type = autoType(a.info.type)
    const pace = paceAt(world, a.x, a.y, a.z)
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
    const size = sizeOf(a.info.type)
    const behind = ui.view === 'plecy'
    const angle = behind && this.drives ? this.#lens : a.angle
    const h = this.#flota.heightOf(a.info.id)
    if (!behind) {
      const [along, up, side] = seatSpot(a.info.type)
      const [c, s] = [Math.cos(angle), Math.sin(angle)]
      return {x: a.x + c * along - s * side, y: a.y + s * along + c * side, z: h + up, angle, pitch: 0, roll: 0, v: a.v, back: [0, 0]}
    }
    const {tall, front, back} = this.#prom ?? {tall: 0, front: 0, back: 0}
    const nad = this.#nadPromem
    const z = h + size.tall * 0.9 + nad * tall * 0.6
    // Kamera musi patrzeć ponad głowami przechodniów, a przy większej prędkości zostaje trochę z tyłu
    // i trochę w lewo, nad osią ulicy, bo korony drzew zwisają nad prawym pasem. Na leżącym telefonie z prawej jest pulpit.
    const far = 1.9 + size.front + Math.abs(a.v) * 0.07 + this.#tail + nad * (front - back) * 0.5
    const aside = uklad.lezy ? -0.22 : 0.17
    return {
      x: a.x + Math.sin(angle) * aside,
      y: a.y - Math.cos(angle) * aside,
      z,
      angle,
      pitch: -0.18 - this.#tail * 0.013 - nad * 0.3,
      roll: 0,
      back: [far, 0.36],
      v: a.v
    }
  }
}
