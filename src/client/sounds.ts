import {watch} from 'vue'
import type {BiomeId} from '../shared/biomy.ts'
import {buildingType} from '../shared/catalog/buildings.ts'
import {vehicle} from '../shared/catalog/vehicles.ts'
import {layerOf} from '../shared/consist.ts'
import {yearAt} from '../shared/climate.ts'
import {drogaPod} from '../shared/drogi.ts'
import {weatherNow} from '../shared/events.ts'
import type {Action, CarInfo, Effect} from '../shared/protocol.ts'
import {isRock, isWater, Terrain} from '../shared/worldgen.ts'
import {audio, type LoopHandle, type LoopName, type SoundName} from './audio/audio.ts'
import {landSounds} from './audio/kraina.ts'
import {revs} from './cechy/silniki.ts'
import {party} from './party.ts'
import {glosnosc} from './profile.ts'
import {CADENCE} from './render/chars/actor.ts'
import type {Cue} from './render/crossings.ts'
import {weatherHere, yearHere} from './render/klimat.ts'
import type {Stage} from './render/stage.ts'
import type {Trains} from './render/trains.ts'
import {acted, aktualizuje, serverNow, ster, ui} from './state.ts'
import {world} from './world.ts'

interface Engine {
  motor: LoopHandle
  /** Autobus nie ma szyn, które by stukały */
  rails: LoopHandle | null
  brake: LoopHandle | null
  wipers: LoopHandle | null
  speed: number
  /** Autobus stoi z otwartymi drzwiami */
  drzwi: boolean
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
  if (layerOf(v) === 'bus') return v.look.body === 'malowany' || v.look.body === 'jeepney' ? 'trabka-tir' : 'klakson'
  if (v.traction === 'reczny') return 'dzwonek-drezyny'
  if (v.traction === 'para') return 'gwizd-parowy'
  return v.traction === 'spalinowy' ? 'trabka-diesel' : 'trabka-elektryk'
}

const ACTION_SOUNDS: Partial<Record<Action['t'], SoundName>> = {
  trakcja: 'trakcja',
  siec: 'trakcja',
  'zdejmij-siec': 'zburz',
  tasma: 'tor',
  'zburz-tasme': 'zburz',
  tragarze: 'gwizdek',
  podlacz: 'gwizdek',
  droga: 'tor',
  most: 'most',
  wiadukt: 'most',
  'zburz-wiadukt': 'zburz',
  stacja: 'stacja',
  semafor: 'stacja',
  'zburz-semafor': 'zburz',
  'polacz-miasta': 'awans',
  'zburz-tor': 'zburz',
  'zburz-droge': 'zburz',
  'zburz-most': 'zburz',
  wezel: 'most',
  'zburz-wezel': 'burzenie',
  'cofnij-droge': 'zburz',
  'zburz-stacje': 'zburz',
  'zburz-budynek': 'burzenie',
  marza: 'ui-klik',
  'kup-pociag': 'zakup',
  'kup-wagon': 'zakup',
  'kup-dzialke': 'pieczatka',
  wystaw: 'pieczatka',
  przedluz: 'pieczatka',
  'ulepsz-pociag': 'zakup',
  'ulepsz-stacje': 'zakup',
  'ulepsz-przejazd': 'zakup',
  zatrudnij: 'gwizdek',
  'kopiuj-kurs': 'gwizdek',
  odeslij: 'gwizdek',
  tabliczka: 'zakup',
  krowa: 'krowa',
  zbierz: 'zbierz',
  'wez-zlecenie': 'pieczatka',
  tytul: 'pieczatka',
  wyscig: 'gwizdek',
  dolacz: 'gwizdek',
  wsiadz: 'drzwi-zamknij',
  wysiadz: 'drzwi-otworz'
}

/** Na ekranie startowym nikt się jeszcze nie spodziewa dźwięku, więc gra odzywa się ciszej niż w środku */
const PRZED_WEJSCIEM = 0.6

/** Najbliższe tyle pociągów słychać naraz */
const HEARD = 4

/** Łączy to, co dzieje się w świecie, z dźwiękami. Nic innego nie musi wiedzieć o `audio`. */
export class Sounds {
  readonly #engines = new Map<number, Engine>()
  readonly #bells = new Map<string, LoopHandle>()
  #slow = 0
  #stride = 0
  #flash = 0
  #hour = -1
  #before: Action['t'] | null = null

  constructor() {
    watch(
      () => {
        const [efekty, muzyka] = glosnosc()
        const ile = ui.phase === 'start' ? PRZED_WEJSCIEM : 1
        // Pod planszą silnik mruczałby bez końca. Przy krótkiej przerwie zostaje muzyka, a na odświeżenie czeka się w ciszy.
        return [aktualizuje() ? 0 : efekty * ile, ui.phase === 'nowa-wersja' ? 0 : muzyka * ile] as const
      },
      ([sound, music]) => audio.volumes(sound, music),
      {immediate: true}
    )
    watch(
      () => ui.panel?.kind,
      (now, before) => audio.play(now ? 'ui-otworz' : before ? 'ui-zamknij' : 'ui-klik', {volume: 0.6})
    )
    watch(
      () => ui.wiki,
      otwarta => audio.play(otwarta ? 'ui-otworz' : 'ui-zamknij', {volume: 0.6})
    )
    watch(
      () => ui.toasts.at(-1),
      t => {
        if (t?.tone === 'zle') audio.play(/Brakuje|pieni/.test(t.key) ? 'brak-pieniedzy' : 'ui-blad', {volume: 0.7})
      }
    )
    watch(
      () => party.megafon?.id,
      id => {
        if (id !== undefined) audio.play('zapowiedz', {volume: 0.7})
      }
    )
    watch(
      () => (ui.me ? ui.me.goal + ui.me.cele.ile : undefined),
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
    // Mijanka stawia cztery semafory jeden po drugim, a to jedna budowa
    const again = action.t === 'semafor' && this.#before === 'semafor' && ui.tool?.kind === 'mijanka'
    this.#before = action.t
    if (action.t === 'tor') {
      const rock = action.path.some(([x, y]) => isRock(world.kind(x, y)))
      const water = action.path.some(([x, y]) => isWater(world.kind(x, y)))
      // Kilka uderzeń młota, tym więcej, im dłuższy odcinek
      for (let i = 0; i < Math.min(5, 1 + action.path.length / 5); i++) audio.play('tor', {delay: i * 130, volume: 0.8})
      if (water) audio.play('most', {delay: 200})
      if (rock) audio.play('tunel', {delay: 260})
      return
    }
    if (action.t === 'budynek' || action.t === 'ulepsz-budynek') {
      const {size} = buildingType(action.t === 'budynek' ? action.type : action.to)
      // Im większa budowa, tym dłużej stukają; na koniec coś ciężkiego siada na miejscu
      const hits = Math.min(5, 2 + size)
      for (let i = 0; i < hits; i++) audio.play('mlotek', {delay: i * 190, volume: 0.7})
      audio.play('stacja', {delay: hits * 190, volume: 0.8})
      return
    }
    if (again) return
    const name = ACTION_SOUNDS[action.t]
    if (name) audio.play(name, {volume: 0.8})
  }

  readonly cue: Cue = (name, x, y) => {
    if (name === 'szlaban') audio.at('szlaban-trzask', x, y)
    else if (name === 'klakson') {
      audio.at('klakson', x, y)
      audio.at('mamrot', x, y, {delay: 700, volume: 0.8})
    } else if (name === 'pisk') audio.at('poslizg', x, y, {volume: 0.8})
    else if (name === 'mlotek') audio.at('mlotek', x, y, {volume: 0.22, rate: 0.85 + Math.random() * 0.35})
    else if (name === 'ladunek') audio.at('stacja', x, y, {volume: 0.3})
    else if (name === 'odbior') audio.at('oklaski', x, y, {volume: 0.4})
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
    else if (e.t === 'gest' || e.t === 'prezent' || e.t === 'brawo') {
      const mine = e.player === ui.me?.id
      const at = mine ? ui.me : world.players.get(e.player)
      if (!at) return
      if (e.t === 'prezent') audio.at('prezent', at.x, at.y, {delay: 500})
      else if (e.t === 'brawo') audio.at('oklaski', at.x, at.y, {volume: mine ? 0.8 : 0.4})
      else if (e.gesture === 'smieje') audio.at('smiech', at.x, at.y)
      else if (e.gesture === 'kibicuje') audio.at('oklaski', at.x, at.y, {volume: 0.4})
      else if (e.gesture === 'placze') audio.at('mamrot', at.x, at.y, {rate: 0.75, volume: 0.7})
    } else if (e.t === 'rzut') audio.at('rzut', e.x, e.y, {delay: 300})
  }

  /** Krok co stały kawałek drogi, z dźwiękiem podłoża */
  step(dt: number, at: {x: number; y: number; run: boolean}): void {
    this.#stride -= dt
    if (this.#stride > 0) return
    // Postać stawia dwie stopy na dwukrok, ale przy tym tempie każda osobno brzmiałaby jak werbel
    this.#stride = 1 / (at.run ? CADENCE.run : CADENCE.walk)
    const x = Math.floor(at.x)
    const y = Math.floor(at.y)
    const kind = world.kind(x, y)
    const year = yearHere(x, y, yearAt(serverNow()))
    const street = drogaPod(world, at.x, at.y) !== null
    const track = world.szyny(x, y) !== 0
    let name: SoundName = 'krok-trawa'
    if (isWater(kind)) name = !street && !track && year.ice > 0.5 ? 'krok-snieg' : 'krok-deski'
    // Ulice są odśnieżone, a wszędzie indziej zimą skrzypi
    else if (street) name = world.townAt(x, y) ? 'krok-chodnik' : 'krok-zwir'
    else if (year.snow > 0.45) name = 'krok-snieg'
    else if (track || kind >= Terrain.HILL) name = 'krok-zwir'
    audio.play(name, {volume: 0.35})
  }

  update(dt: number, s: Scene): void {
    const {focus} = s.stage
    audio.listener(focus.x, focus.z, s.stage.turned, s.stage.inside > 0.5 ? 0.15 : s.stage.distance / 34)
    this.#trains(s)
    this.#ring(s.ringing, focus.x, focus.z)
    this.#thunder(s.stage)
    this.#slow -= dt
    if (this.#slow > 0) return
    this.#slow = 0.6
    this.#surroundings(focus.x, focus.z)
    audio.music(
      ui.phase === 'start' || ster.orkiestra
        ? 'start'
        : ui.drive
          ? 'jazda'
          : ui.tool
            ? 'budowa'
            : ui.hour > 21 || ui.hour < 5.5
              ? 'noc'
              : 'spacer'
    )
  }

  /** Najpierw błysk, potem grzmot: im mniejsza burza, tym dalej */
  #thunder(stage: Stage): void {
    if (stage.flash > 0.5 && this.#flash <= 0.5) {
      const near = Math.random() < stage.weather.storm * 0.6
      audio.play(near ? 'grzmot' : 'grzmot-daleko', {
        delay: near ? 350 + Math.random() * 700 : 1500 + Math.random() * 2500,
        volume: near ? 0.8 : 0.6
      })
    }
    this.#flash = stage.flash
  }

  #trains({stage, trains}: Scene): void {
    const near = [...world.moving.values()]
      .map(t => ({t, spot: trains.spot(t.id), info: world.trains.get(t.id)}))
      // Autobus z kierowcą mruczy też na przystanku, a przy okazji słychać jego drzwi
      .filter(o => o.spot && o.info && (o.t.motion.v > 0.05 || o.t.id === ui.me?.riding || (o.t.motion.szlak && o.info.driver)))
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
      const bus = t.motion.szlak !== undefined
      const drzwi = bus && info!.status === 'stacja'
      let e = this.#engines.get(t.id)
      if (!e) {
        const motor: LoopName =
          v.class === 'tramwaj' ? 'tramwaj' : bus && v.traction !== 'spalinowy' ? 'silnik-elektryczny' : MOTORS[v.traction ?? 'reczny']!
        const rails = bus ? null : audio.loop('tory', {volume: 0, x, y})
        e = {motor: audio.loop(motor, {volume: 0, x, y}), rails, brake: null, wipers: null, speed: 0, drzwi}
        this.#engines.set(t.id, e)
      }
      // Drezyna i para grają tylko w ruchu, a silnik mruczy też na postoju
      const idle = v.traction === 'reczny' ? 0 : v.traction === 'para' ? 0.15 : 0.35
      if (drzwi !== e.drzwi) audio.at(drzwi ? 'drzwi-otworz' : 'drzwi-zamknij', x, y, {volume: 0.45})
      e.drzwi = drzwi
      // Autobus zmienia biegi, a tramwaj i pociąg tylko się rozpędzają
      const rate = bus ? revs(k, v.traction !== 'spalinowy') : 0.62 + k * 0.62
      e.motor.set({volume: (idle + (1 - idle) * k) * (bus ? 0.42 : 0.6), rate, x, y})
      if (e.rails) {
        // Na wiadukcie koła dudnią: głośniej i niżej niż na podsypce, która tłumi
        const dudni = world.wiadukty.poziom(null, x, y, spot!.angle) !== null
        e.rails.set({volume: k * (dudni ? 0.9 : 0.55), rate: (0.45 + t.motion.v * 0.085) * (dudni ? 0.74 : 1), x, y})
      }
      const braking = !bus && t.motion.v > 1.4 && t.motion.v < e.speed - 0.004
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
      // Wycieraczki słychać tylko z własnej kabiny
      const wet = t.id === ui.me?.riding && stage.weather.rain > 0.3
      if (wet) (e.wipers ??= audio.loop('wycieraczki', {volume: 0, x, y})).set({volume: stage.weather.rain * 0.4, x, y})
      else if (e.wipers) {
        e.wipers.stop(400)
        e.wipers = null
      }
      e.speed = t.motion.v
    }
    for (const [id, e] of this.#engines) {
      if (heard.has(id)) continue
      for (const loop of [e.motor, e.rails, e.brake, e.wipers]) loop?.stop(500)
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
    const lands = new Map<BiomeId, number>()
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
      const land = world.biome(x, y)
      lands.set(land, (lands.get(land) ?? 0) + 1 / n)
    }
    const dark = ui.hour > 20.5 || ui.hour < 5 ? 1 : 0
    const part = (v: number, full: number): number => Math.min(1, v / n / full)
    const time = serverNow()
    const year = yearHere(fx, fy, yearAt(time))
    const weather = weatherHere(fx, fy, weatherNow(time))
    // Zimą i w deszczu ptaki milczą
    const birds = (1 - dark * 0.85) * (1 - year.snow * 0.75) * (1 - weather.rain * 0.7)
    // W dżungli słychać papugi zamiast skowronków, a mewy tylko tam, gdzie widać wodę
    const {homely, wind, ...beds} = landSounds(lands, part(water, 0.25))
    const hour = Math.floor(ui.hour)
    if (hour !== this.#hour) {
      // W mieście słychać pełne godziny, ale tylko te, o których się nie śpi
      if (this.#hour >= 0 && town > 9 && hour % 3 === 0 && hour >= 6 && hour <= 21) audio.play('dzwon', {volume: 0.35})
      this.#hour = hour
    }
    // Jesienią i zimą nad polami kraczą wrony
    if (!dark && homely > 0.5 && town < 6 && year.bloom < 0.2 && Math.max(year.autumn, year.snow) > 0.4 && Math.random() < 0.02)
      audio.at('wrona', fx + (Math.random() - 0.5) * 16, fy + (Math.random() - 0.5) * 16, {volume: 0.5})
    audio.ambience({
      ...beds,
      rain: weather.rain * 0.9,
      blizzard: Math.max(0, weather.wind - 0.6) * 1.4 * (weather.snowfall > 0.4 ? 1 : 0.4),
      summer: dark * Math.max(0, 1 - year.bloom - year.autumn - year.snow) * (1 - weather.rain) * 0.8 * homely,
      forest: Math.max(0.12, part(forest, 0.5)) * birds * homely,
      water: part(water, 0.45) * (1 - beds.coast),
      town: part(town, 0.3),
      wind: Math.min(1, 0.1 + part(high, 0.5) * 0.7 + wind),
      night: dark * (1 - year.snow * 0.7) * homely
    })
  }
}
