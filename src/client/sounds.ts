import {watch} from 'vue'
import {vehicle} from '../shared/catalog/vehicles.ts'
import type {Action, CarInfo, Effect} from '../shared/protocol.ts'
import {isRock, isWater, Terrain} from '../shared/worldgen.ts'
import {audio, type LoopHandle, type LoopName, type SoundName} from './audio/audio.ts'
import {profile} from './profile.ts'
import type {Cue} from './render/crossings.ts'
import type {Stage} from './render/stage.ts'
import type {Trains} from './render/trains.ts'
import {acted, ui} from './state.ts'
import {world} from './world.ts'

interface Engine {
  motor: LoopHandle
  rails: LoopHandle
  brake: LoopHandle | null
  speed: number
}

interface Scene {
  stage: Stage
  trains: Trains
  ringing: readonly {x: number; y: number}[]
  self: {x: number; y: number}
}

const MOTORS: Record<string, LoopName> = {
  reczny: 'drezyna',
  para: 'para',
  spalinowy: 'diesel',
  elektryczny: 'elektryk',
  hybryda: 'elektryk',
  wodor: 'elektryk'
}

function hornOf(car: CarInfo): SoundName {
  if (car.upgrades?.includes('trabka')) return 'trabka-tir'
  const v = vehicle(car.type)
  if (v.class === 'tramwaj') return 'dzwonek-tramwaju'
  if (v.traction === 'reczny') return 'dzwonek-drezyny'
  if (v.traction === 'para') return 'gwizd-parowy'
  return v.traction === 'spalinowy' ? 'trabka-diesel' : 'trabka-elektryk'
}

const ACTION_SOUNDS: Partial<Record<Action['t'], SoundName>> = {
  trakcja: 'trakcja',
  droga: 'tor',
  stacja: 'stacja',
  budynek: 'stacja',
  'zaloz-miasto': 'awans',
  'zburz-tor': 'zburz',
  'zburz-stacje': 'zburz',
  'zburz-budynek': 'zburz',
  'kup-pociag': 'zakup',
  'kup-wagon': 'zakup',
  'kup-miasto': 'zakup',
  'ulepsz-pociag': 'zakup',
  'ulepsz-stacje': 'zakup',
  'ulepsz-przejazd': 'zakup',
  zatrudnij: 'gwizdek',
  tabliczka: 'zakup',
  dzialka: 'pieczatka',
  krowa: 'krowa',
  wsiadz: 'drzwi-zamknij',
  wysiadz: 'drzwi-otworz'
}

/** Najbliższe tyle pociągów słychać naraz */
const HEARD = 4

/** Łączy to, co dzieje się w świecie, z dźwiękami. Nic innego nie musi wiedzieć o `audio`. */
export class Sounds {
  readonly #engines = new Map<number, Engine>()
  readonly #bells = new Map<string, LoopHandle>()
  #slow = 0
  #stride = 0

  constructor() {
    watch(
      () => [profile.sound, profile.music] as const,
      ([sound, music]) => audio.volumes(sound, music),
      {immediate: true}
    )
    watch(
      () => ui.panel?.kind,
      (now, before) => audio.play(now ? 'ui-otworz' : before ? 'ui-zamknij' : 'ui-klik', {volume: 0.6})
    )
    watch(
      () => ui.toasts.at(-1),
      t => {
        if (t?.tone === 'zle') audio.play(/Brakuje|pieni/.test(t.text) ? 'brak-pieniedzy' : 'ui-blad', {volume: 0.7})
      }
    )
    watch(
      () => ui.me?.goal,
      (now, before) => {
        if (before !== undefined && now !== undefined && now > before) audio.play('pieczatka')
      }
    )
    watch(
      () => {
        const id = ui.me?.riding
        return id == null ? null : (world.trains.get(id)?.status ?? null)
      },
      (now, before) => {
        if (now === 'stacja' && before === 'jazda') {
          audio.play('drzwi-otworz')
          audio.play('zapowiedz', {delay: 350, volume: 0.7})
        } else if (now === 'jazda' && before === 'stacja') audio.play('drzwi-zamknij')
      }
    )
    document.addEventListener('click', e => {
      if (e.target instanceof Element && e.target.closest('button')) audio.play('ui-klik', {volume: 0.5})
    })
    acted(action => this.#done(action))
  }

  ui(name: SoundName): void {
    audio.play(name, {volume: 0.7})
  }

  #done(action: Action): void {
    if (action.t === 'tor') {
      const rock = action.path.some(([x, y]) => isRock(world.kind(x, y)))
      const water = action.path.some(([x, y]) => isWater(world.kind(x, y)))
      // Kilka uderzeń młota, tym więcej, im dłuższy odcinek
      for (let i = 0; i < Math.min(5, 1 + action.path.length / 5); i++) audio.play('tor', {delay: i * 130, volume: 0.8})
      if (water) audio.play('most', {delay: 200})
      if (rock) audio.play('tunel', {delay: 260})
      return
    }
    const name = ACTION_SOUNDS[action.t]
    if (name) audio.play(name, {volume: 0.8})
  }

  readonly cue: Cue = (name, x, y) => {
    if (name === 'szlaban') audio.at('szlaban-trzask', x, y)
    else if (name === 'klakson') {
      audio.at('klakson', x, y)
      audio.at('mamrot', x, y, {delay: 700, volume: 0.8})
    } else if (name === 'pisk') audio.at('poslizg', x, y, {volume: 0.8})
    else audio.at('krowa', x, y)
  }

  effect(e: Effect): void {
    if (e.t === 'zarobek') {
      const mine = e.player === ui.me?.id
      for (let i = 0; i < (mine ? Math.min(4, 1 + e.people / 8) : 1); i++)
        audio.at('kasa', e.x, e.y, {delay: i * 110, volume: mine ? 1 : 0.4})
    } else if (e.t === 'trabi') {
      const lead = world.trains.get(e.train)?.cars[0]
      if (lead) audio.at(hornOf(lead), e.x, e.y)
    } else if (e.t === 'bum') audio.at('bum', e.x, e.y)
    else if (e.t === 'krzyk') {
      const w = world.players.get(e.player)
      if (w) audio.at('mamrot', w.x, w.y, {rate: 1.25})
    } else if (e.t === 'awans' && e.player === ui.me?.id) audio.play('awans')
  }

  /** Krok co stały kawałek drogi, z dźwiękiem podłoża */
  step(dt: number, at: {x: number; y: number}): void {
    this.#stride -= dt
    if (this.#stride > 0) return
    this.#stride = 0.29
    const x = Math.floor(at.x)
    const y = Math.floor(at.y)
    const kind = world.kind(x, y)
    const hard = world.road(x, y) || world.rail(x, y) || world.tram(x, y)
    audio.play(isWater(kind) ? 'krok-deski' : hard || kind >= Terrain.HILL ? 'krok-zwir' : 'krok-trawa', {volume: 0.35})
  }

  update(dt: number, s: Scene): void {
    const {focus} = s.stage
    audio.listener(focus.x, focus.z, s.stage.turned, s.stage.distance / 34)
    this.#trains(s)
    this.#ring(s.ringing, focus.x, focus.z)
    this.#slow -= dt
    if (this.#slow > 0) return
    this.#slow = 0.6
    this.#surroundings(focus.x, focus.z)
    audio.music(ui.phase === 'start' ? 'start' : ui.drive ? 'jazda' : ui.tool ? 'budowa' : ui.hour > 21 || ui.hour < 5.5 ? 'noc' : 'spacer')
  }

  #trains({stage, trains}: Scene): void {
    const near = [...world.moving.values()]
      .map(t => ({t, spot: trains.spot(t.id), info: world.trains.get(t.id)}))
      .filter(o => o.spot && o.info && (o.t.motion.v > 0.05 || o.t.id === ui.me?.riding))
      .map(o => ({...o, far: Math.hypot(o.spot!.x - stage.focus.x, o.spot!.y - stage.focus.z)}))
      .filter(o => o.far < 42)
      .sort((a, b) => a.far - b.far)
      .slice(0, HEARD)
    const heard = new Set<number>()
    for (const {t, spot, info} of near) {
      heard.add(t.id)
      const {x, y} = spot!
      const top = trains.consist(t.id)?.speed ?? 5
      const k = Math.min(1, t.motion.v / top)
      const v = vehicle(info!.cars[0]!.type)
      let e = this.#engines.get(t.id)
      if (!e) {
        const motor: LoopName = v.class === 'tramwaj' ? 'tramwaj' : MOTORS[v.traction ?? 'reczny']!
        e = {motor: audio.loop(motor, {volume: 0, x, y}), rails: audio.loop('tory', {volume: 0, x, y}), brake: null, speed: 0}
        this.#engines.set(t.id, e)
      }
      // Drezyna i para grają tylko w ruchu, a silnik mruczy też na postoju
      const idle = v.traction === 'reczny' ? 0 : v.traction === 'para' ? 0.15 : 0.35
      e.motor.set({volume: (idle + (1 - idle) * k) * 0.6, rate: 0.62 + k * 0.62, x, y})
      e.rails.set({volume: k * 0.55, rate: 0.45 + t.motion.v * 0.085, x, y})
      const braking = t.motion.v > 1.4 && t.motion.v < e.speed - 0.004
      if (braking && !e.brake) e.brake = audio.loop('hamowanie', {volume: 0.4, x, y})
      if (e.brake) {
        e.brake.set({volume: 0.4 * k, x, y})
        if (!braking && t.motion.v >= e.speed) {
          e.brake.stop(200)
          e.brake = null
        }
      }
      if (t.motion.v < 0.1 && e.brake) {
        e.brake.stop(150)
        e.brake = null
      }
      e.speed = t.motion.v
    }
    for (const [id, e] of this.#engines) {
      if (heard.has(id)) continue
      for (const loop of [e.motor, e.rails, e.brake]) loop?.stop(500)
      this.#engines.delete(id)
    }
  }

  #ring(ringing: Scene['ringing'], fx: number, fy: number): void {
    const near = ringing
      .map(c => ({...c, far: Math.hypot(c.x - fx, c.y - fy)}))
      .filter(c => c.far < 30)
      .sort((a, b) => a.far - b.far)
      .slice(0, 2)
    const keys = new Set(near.map(c => `${c.x},${c.y}`))
    for (const c of near) {
      const key = `${c.x},${c.y}`
      if (!this.#bells.has(key)) this.#bells.set(key, audio.loop('przejazd', {volume: 0.55, x: c.x, y: c.y}))
    }
    for (const [key, loop] of this.#bells) {
      if (keys.has(key)) continue
      loop.stop(250)
      this.#bells.delete(key)
    }
  }

  /** Tło dźwiękowe zależy od tego, co widać: próbka kilkudziesięciu pól wokół środka obrazu */
  #surroundings(fx: number, fy: number): void {
    let forest = 0
    let water = 0
    let town = 0
    let high = 0
    const n = 48
    for (let i = 0; i < n; i++) {
      const a = i * 2.4
      const r = Math.sqrt(i / n) * 17
      const x = Math.floor(fx + Math.cos(a) * r)
      const y = Math.floor(fy + Math.sin(a) * r)
      const kind = world.kind(x, y)
      if (isWater(kind)) water++
      else if (kind === Terrain.FOREST) forest++
      else if (kind >= Terrain.HILL) high++
      if (world.occupied(x, y)) town++
    }
    const dark = ui.hour > 20.5 || ui.hour < 5 ? 1 : 0
    const part = (v: number, full: number): number => Math.min(1, v / n / full)
    audio.ambience({
      forest: Math.max(0.12, part(forest, 0.5)) * (1 - dark * 0.85),
      water: part(water, 0.45),
      town: part(town, 0.3),
      wind: 0.1 + part(high, 0.5) * 0.7,
      night: dark
    })
  }
}
