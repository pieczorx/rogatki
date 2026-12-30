import {gotowy} from '../../shared/budowy.ts'
import {autoType} from '../../shared/catalog/auta.ts'
import {tr} from '../../shared/i18n/tlumacz.ts'
import type {Effect} from '../../shared/protocol.ts'
import {drogaPod} from '../../shared/drogi.ts'
import {auraAt, bezPradu, KULIG_MS, maPlug, silaOf, zasypane} from '../../shared/skutki.ts'
import {audio} from '../audio/audio.ts'
import {sizeOf} from '../render/auta/flota.ts'
import type {Frame} from '../render/diorama.ts'
import {env} from '../render/env.ts'
import {Plugi} from '../render/plug.ts'
import {Sanki} from '../render/sanki.ts'
import {kaluzaAt, Laty, podKolem, Slady} from '../render/slady.ts'
import {type Komin, kominyOf} from '../render/town.ts'
import {act, type Prompt, serverNow, ui} from '../state.ts'
import {type ParkedAuto, world} from '../world.ts'
import type {Cecha, Miejsce, NowaCecha} from './cecha.ts'

/** Dalej śladów i kropel i tak nie widać */
const NEAR = 24
const SMOKE_REACH = 26
const SPRAY = ['#ffffff', '#d4ebf6', '#a9cfe2'] as const
const wild = (n: number): number => (Math.random() - 0.5) * n

/** To, co pogoda zostawia na ziemi i w powietrzu: ślady, bryzgi, dym z kominów, para z ust i ciemna wieś po burzy */
class Pogoda implements Cecha {
  readonly #view: Miejsce['view']
  readonly #self: Miejsce['self']
  readonly #slady: Slady
  readonly #laty: Laty
  readonly #plugi: Plugi
  readonly #sanki: Sanki
  #kominy: Komin[] = []
  #kominyAt = 0
  #smoke = 0
  #breathAt = 0
  #splashAt = 0
  #darkAt = 0
  #plowed = 0
  /** Goście wrócą na sanki dopiero po tej chwili */
  #kuligAt = 0
  /** Ile drogi minęło od ostatniej bryzgi, osobno dla każdego auta */
  readonly #sprayed = new WeakMap<object, number>()

  constructor({view, self, scene}: Miejsce) {
    this.#view = view
    this.#self = self
    this.#slady = new Slady(scene)
    this.#laty = new Laty(scene)
    this.#plugi = new Plugi(scene)
    this.#sanki = new Sanki(scene)
    world.on('auto-gone', id => this.#sanki.forget(id))
  }

  /** Zimą w miejscowości za każdym autem da się pociągnąć sanki */
  offers = (): Prompt[] => {
    const a = world.autos.get(ui.me?.auto ?? -1)
    if (!a || a.info.driver?.kind !== 'gracz' || a.info.driver.id !== ui.me?.id || Math.abs(a.v) > 0.4 || ui.tool) return []
    const {kulig} = a.info
    const [x, y] = [Math.floor(a.x), Math.floor(a.y)]
    if (!kulig && (serverNow() < this.#kuligAt || !world.townAt(x, y) || !zasypane(world.biome(x, y), serverNow()))) return []
    return [{id: 'kulig', icon: 'sanki', text: kulig ? tr('Zakończ kulig') : tr('Weź gości na kulig'), run: () => void this.#kulig(!kulig)}]
  }

  async #kulig(start: boolean): Promise<void> {
    if ((await act({t: 'kulig'})) && start) this.#kuligAt = serverNow() + KULIG_MS
  }

  effect = (e: Effect): void => {
    if (e.t !== 'zaspa') return
    const {x, y} = this.#sanki.lose(e.auto, e.index, e)
    const {puffs, floats} = this.#view
    const h = world.ground(x, y)
    puffs.burst(x, h + 0.1, y, 26, 1.5, ['#ffffff', '#eef4fb', '#d5e3f2'], {size: 0.12, grow: 1.3, vy: 2.6, fall: 7, life: 0.9})
    floats.add(x, h + 0.8, y, tr('HOPSA!'), 'krzyk', {life: 1.6, rise: 0.8})
    audio.at('sniezka', x, y)
    audio.at('smiech', x, y, {delay: 250, volume: 0.8})
  }

  update = (f: Frame): void => {
    const {stage} = this.#view
    const dt = Math.min(f.dt, 0.1)
    const far = stage.distance > 46
    if (world.plowed.size !== this.#plowed) {
      this.#plowed = world.plowed.size
      this.#laty.refresh()
    }
    this.#laty.update(dt, f.x, f.y, far)
    const {snowfall, rain} = stage.weather
    this.#slady.update(dt, Math.max(snowfall, rain * 0.6))
    if (!far) {
      this.#cars(f, dt)
      this.#walkers(f)
    }
    this.#plugi.show()
    this.#sanki.show(dt)
    this.#chimneys(f, dt)
    this.#breath(f)
    this.#blackout(f)
  }

  // --- Auta ---

  #cars(f: Frame, dt: number): void {
    const {flota, traffic} = this.#view
    for (const a of world.autos.values()) {
      if (Math.abs(a.x - f.x) > NEAR || Math.abs(a.y - f.y) > NEAR) continue
      const type = autoType(a.info.type)
      const size = sizeOf(a.info.type)
      const h = flota.heightOf(a.info.id)
      if (maPlug(type.body) && a.info.driver && zasypane(world.biome(Math.floor(a.x), Math.floor(a.y)), world.now))
        this.#plugi.put(a.x, h, a.y, a.angle, size.front, size.half)
      if (a.info.kulig) this.#sanki.pull(a, size.back, f.now / 1000, this.#runners)
      if (Math.abs(a.v) < 0.15) continue
      const [c, s] = [Math.cos(a.angle), Math.sin(a.angle)]
      const [bx, by] = [a.x + c * size.back * 0.6, a.y + s * size.back * 0.6]
      const under = this.#slady.wheels(a.info, bx, by, a.angle, size.half * 0.74, h)
      if (under) this.#slady.wake()
      this.#spray(a, a.x, a.y, a.angle, Math.abs(a.v), h, dt, size.half, maPlug(type.body))
      if (a.info.id === ui.me?.auto) this.#splash(a)
    }
    // Ulicznego tła jest dużo, więc bryzga tylko to, co blisko
    for (const car of traffic.cars) {
      if (Math.abs(car.px - f.x) > 14 || Math.abs(car.pz - f.y) > 14 || !car.px) continue
      const h = world.level(Math.floor(car.px), Math.floor(car.pz)) + 0.03
      if (this.#slady.wheels(car, car.px, car.pz, car.angle, 0.1, h)) this.#slady.wake()
    }
  }

  readonly #runners = (who: object, x: number, y: number): void => this.#slady.feet(who, x, y, 'plozy')

  /** Woda, śnieg albo błoto spod kół: im szybciej, tym wyżej */
  #spray(who: object, x: number, y: number, angle: number, v: number, h: number, dt: number, half: number, plow: boolean): void {
    if (v < 1.4) return
    const gone = (this.#sprayed.get(who) ?? 0) + v * dt
    const [tx, ty] = [Math.floor(x), Math.floor(y)]
    const snow = podKolem(x, y) === 'snieg'
    const wet = silaOf('mokro', world.biome(tx, ty), world.now)
    const digs = plow && snow && drogaPod(world, x, y) !== null
    if (gone < (digs ? 0.12 : 0.3) || !(snow || wet > 0.25)) {
      this.#sprayed.set(who, Math.min(gone, 1))
      return
    }
    this.#sprayed.set(who, 0)
    const [c, s] = [Math.cos(angle), Math.sin(angle)]
    const {puffs} = this.#view
    const force = Math.min(1, v / 7)
    if (digs) {
      // Pług zrzuca wszystko na prawo, prosto na czyjś odśnieżony podjazd
      for (let i = 0; i < 2; i++)
        puffs.add(x + c * 0.36 - s * half, h + 0.1, y + s * 0.36 + c * half, {
          color: i ? '#ffffff' : '#dfe9f5',
          size: 0.07 + Math.random() * 0.07,
          grow: 1.6,
          life: 0.6,
          vx: -s * (1 + v * 0.25) + wild(0.6),
          vz: c * (1 + v * 0.25) + wild(0.6),
          vy: 1.1 + Math.random(),
          fall: 5,
          drift: 0.1
        })
      return
    }
    for (const side of [-half, half]) {
      const push = Math.sign(side) * (0.4 + force * 1.2)
      puffs.add(x - c * 0.16 - s * side, h + 0.04, y - s * 0.16 + c * side, {
        color: snow ? '#f4f8fd' : SPRAY[Math.floor(Math.random() * 3)]!,
        size: snow ? 0.05 + force * 0.05 : 0.025 + force * 0.035,
        grow: snow ? 2 : 1.5,
        life: 0.35 + force * 0.25,
        vx: -s * push - c * 0.5 + wild(0.3),
        vz: c * push - s * 0.5 + wild(0.3),
        vy: 0.5 + force * 1.3,
        fall: 5,
        drift: 0.1
      })
    }
  }

  /** Własne auto wjechało w kałużę: bryzga na obie strony i słychać plusk */
  #splash(a: ParkedAuto): void {
    const now = performance.now()
    if (now < this.#splashAt || Math.abs(a.v) < 1.8) return
    const q = drogaPod(world, a.x, a.y)
    const p = q && kaluzaAt(q.x, q.y)
    if (!p || Math.hypot(p.x - a.x, p.y - a.y) > p.r + 0.16) return
    this.#splashAt = now + 260
    const force = Math.min(1, Math.abs(a.v) / 7)
    const {half} = sizeOf(a.info.type)
    const [c, s] = [Math.cos(a.angle), Math.sin(a.angle)]
    const h = world.ground(a.x, a.y) + 0.05
    // Kurtyna wody na oba chodniki, jak wtedy, gdy ktoś stoi na przystanku w jasnych spodniach
    const n = 18 + Math.round(force * 16)
    for (let i = 0; i < n; i++) {
      const side = i % 2 ? 1 : -1
      const push = side * (0.7 + Math.random() * (1.2 + force))
      const along = Math.random() * 0.4 - 0.1
      this.#view.puffs.add(a.x + c * along - s * side * half, h, a.y + s * along + c * side * half, {
        color: SPRAY[i % 3]!,
        size: 0.018 + Math.random() * 0.026,
        grow: 1.2,
        life: 0.45 + Math.random() * 0.25,
        vx: -s * push + c * a.v * 0.25,
        vz: c * push + s * a.v * 0.25,
        vy: 1 + Math.random() * (1.2 + force),
        fall: 7,
        drift: 0.05
      })
    }
    audio.at('plusk', a.x, a.y, {volume: 0.25 + force * 0.4})
  }

  // --- Piesi ---

  #walkers(f: Frame): void {
    for (const w of world.players.values()) {
      if (w.info.auto != null || w.info.riding !== null || Math.hypot(w.x - f.x, w.y - f.y) > 15 || world.swims(w.x, w.y)) continue
      const {gear} = w.info
      this.#slady.feet(w, w.x, w.y, gear === 'sanki' || gear === 'traktorek' ? 'plozy' : gear ? 'kolo' : 'buty')
      if (w.info.id === ui.me?.id && this.#self.moving && podKolem(w.x, w.y)) this.#slady.wake()
    }
  }

  /** W mróz z pyszczka leci para */
  #breath(f: Frame): void {
    if (f.now < this.#breathAt || ui.me?.auto != null || ui.me?.riding != null || ui.view === 'oczy') return
    this.#breathAt = f.now + 1900 + Math.random() * 900
    const {x, y} = this.#self
    if (world.swims(x, y) || auraAt(ui.land, serverNow()).temp > -1) return
    this.#view.puffs.add(x + wild(0.1), world.ground(x, y) + 0.5, y + 0.12, {
      color: '#f7fafd',
      size: 0.05,
      grow: 2.6,
      life: 1.1,
      vy: 0.22,
      vz: 0.2,
      drift: 0.3
    })
  }

  // --- Domy ---

  /** Im zimniej, tym więcej dymu; w lipcu nikt nie pali w piecu */
  #chimneys(f: Frame, dt: number): void {
    const {stage, puffs} = this.#view
    const {temp} = auraAt(world.biome(Math.floor(f.x), Math.floor(f.y)), serverNow())
    if (temp > 11 || stage.distance > 58) return
    if (f.now > this.#kominyAt) {
      this.#kominyAt = f.now + 2600
      this.#kominy = [...world.buildings.values()]
        .filter(b => gotowy(b) && Math.abs(b.x - f.x) < SMOKE_REACH && Math.abs(b.y - f.y) < SMOKE_REACH)
        // Kilkanaście porządnych smug z najbliższych domów zamiast pojedynczych kłębów nad całym miastem
        .sort((a, b) => Math.hypot(a.x - f.x, a.y - f.y) - Math.hypot(b.x - f.x, b.y - f.y))
        .slice(0, 60)
        .flatMap(b => kominyOf(b).slice(0, 1))
        .slice(0, 16)
    }
    if (!this.#kominy.length) return
    const cold = Math.min(1, (11 - temp) / 18)
    this.#smoke += dt * this.#kominy.length * (0.7 + cold * 1.2)
    for (; this.#smoke > 1; this.#smoke--) {
      const k = this.#kominy[Math.floor(Math.random() * this.#kominy.length)]!
      puffs.add(k.x + wild(0.04), k.h, k.y + wild(0.04), {
        color: Math.random() < 0.3 ? '#b9bcc4' : '#dcdde1',
        size: 0.08 + cold * 0.05,
        grow: 3.6,
        life: 2.1 + cold,
        vy: 0.65,
        drift: 0.45
      })
    }
  }

  /** Burza wyłączyła prąd: okna, neony i latarnie mrugają dwa razy i gasną, a po minucie wracają */
  #blackout(f: Frame): void {
    const town = world.townAt(Math.floor(f.x), Math.floor(f.y))
    const out = town !== undefined && bezPradu(town.id, world.biome(town.x, town.y), serverNow())
    if (!out) this.#darkAt = 0
    else if (!this.#darkAt) this.#darkAt = f.now
    const since = f.now - this.#darkAt
    env.brak.value = out ? (since < 900 && Math.floor(since / 130) % 2 ? 0 : 1) : 0
  }
}

export const pogoda: NowaCecha = m => new Pogoda(m)
