/**
 * Dźwięk w grze: krótkie efekty, pętle, tło okolicy i muzyka.
 *
 *   audio.play('ui-klik')
 *   audio.listener(focus.x, focus.z, stage.yaw, stage.distance)   // co klatkę
 *   audio.at('klakson', x, y)
 *   const engine = audio.loop('diesel', {x, y}); engine.set({x, y, rate: 1.2}); engine.stop(400)
 *   audio.ambience({forest: 0.8, water: 0, town: 0.2, wind: 0.1, night: 0}); audio.music('spacer')
 *
 * Wszystko wolno wołać od razu. Przed pierwszym gestem gracza jest cisza, a potem pętle, tło i muzyka ruszają same.
 * Bez WebAudio (testy, serwer) nic się nie dzieje.
 */
import {disco} from './disco.ts'
import {SR} from './instruments.ts'
import {Music, type Mood} from './music.ts'
import {LOOPS, SOUNDS, VERSION, type LoopName, type SoundName} from './names.ts'
import {clamp, makeRoom, pickLoops, place, toGain, type Listener} from './space.ts'

export type {Mood} from './music.ts'
export type {LoopName, SoundName} from './names.ts'
import type {NowaPetla, NowyDzwiek} from './nowe.ts'

export interface LoopOptions {
  /** 0..1, domyślnie 1 */
  volume?: number
  /** -1 lewo, 1 prawo */
  pan?: number
  /** Prędkość odtwarzania: 1 = normalnie, 1.2 = wyżej i szybciej */
  rate?: number
  /** Miejsce w świecie: głośność i strona liczą się same z `listener` */
  x?: number
  y?: number
}

export interface SoundOptions {
  volume?: number
  pan?: number
  rate?: number
  /** Za ile milisekund zagrać */
  delay?: number
}

export interface LoopHandle {
  set: (o: LoopOptions) => void
  stop: (fadeMs?: number) => void
}

/** Każda wartość 0..1 */
export interface Ambience {
  forest: number
  water: number
  town: number
  wind: number
  night: number
  /** Deszcz na liściach i chodniku */
  rain?: number
  /** Zamieć: wiatr, który wyje w szparach */
  blizzard?: number
  /** Świerszcze w ciepłą noc */
  summer?: number
  /** Dżungla: owady, papugi, daleka małpa */
  jungle?: number
  /** Suchy wiatr pustyni */
  desert?: number
  /** Żaby i bąble na bagnie */
  swamp?: number
  /** Pomruk wulkanu */
  volcano?: number
  /** Fale i mewy */
  coast?: number
}

interface Voice {
  name: SoundName
  volume: number
  at: number
  source: AudioBufferSourceNode
  gain: GainNode
  pan: StereoPannerNode
}

interface LoopNodes {
  source: AudioBufferSourceNode
  gain: GainNode
  pan: StereoPannerNode
}

interface Loop {
  name: LoopName
  options: LoopOptions
  /** W sekundach: tło wchodzi powoli, silnik od razu */
  ease: number
  bed: boolean
  stopped: boolean
  nodes: LoopNodes | null
}

/** Tyle dźwięku jest w pliku przed początkiem pętli (scripts/dzwieki/generuj.py) */
const MARGIN = 0.1
/** Dźwięk, który wczytał się później niż tyle sekund po swojej chwili, już nie pasuje do obrazu */
const TOO_LATE = 0.35
/** Dwa takie same dźwięki bliżej siebie niż tyle sekund zlewają się w jeden głośniejszy i brzydszy */
const SAME_INSTANT = 0.03
/** Po tylu ms wolno znów zapytać o plik, którego nie było */
const RETRY_MS = 30_000

export const MAX_VOICES = 24
export const MAX_LOOPS = 16
/** Ile naraz może grać jeden dźwięk; reszta: 3 */
const PER_NAME: Partial<Record<SoundName, number>> = {
  dzwon: 1,
  grzmot: 2,
  'grzmot-daleko': 1,
  fajerwerk: 5,
  kasa: 6,
  tor: 5,
  zapowiedz: 1,
  awans: 1,
  'gwizd-parowy': 2,
  mamrot: 2,
  czolowka: 2,
  szczatki: 5,
  burzenie: 2,
  mlotek: 5,
  telefon: 1,
  sms: 1,
  'dzwonek-sklepu': 1,
  plywanie: 5
}
/** Ile naraz może grać jedna pętla; reszta: 3. Aut na ulicy bywa więcej niż pociągów, a trzy syreny to już tylko hałas */
const LOOPS_PER_NAME: Partial<Record<LoopName, number>> = {silnik: 5, syrena: 2, dzwig: 2}
const loopLimit = (name: string): number => LOOPS_PER_NAME[name as LoopName] ?? 3

/** Dźwięki z melodią: losowa zmiana wysokości brzmiałaby jak fałsz */
const TUNED = new Set<SoundName>([
  'awans',
  'prezent',
  'zbierz',
  'dzwon',
  'zapowiedz',
  'trabka-diesel',
  'trabka-elektryk',
  'trabka-tir',
  'gwizd-parowy',
  'dzwonek-sklepu',
  'sms',
  'telefon'
])

/** O ile decybeli i na ile sekund muzyka ustępuje */
const DUCK: Partial<Record<SoundName, [decibels: number, seconds: number]>> = {
  awans: [12, 2.2],
  grzmot: [5, 2.5],
  prezent: [5, 1.4],
  bum: [8, 1.4],
  czolowka: [14, 2.8],
  rozjechany: [9, 1.3],
  burzenie: [5, 1.8],
  mandat: [5, 1.2],
  telefon: [6, 1.8],
  pieczatka: [5, 0.8],
  tunel: [5, 1],
  zapowiedz: [7, 2],
  'trabka-diesel': [3, 1.2],
  'trabka-elektryk': [3, 1],
  'trabka-tir': [4, 1.4],
  'gwizd-parowy': [3, 1.4]
}

/** O ile decybeli muzyka ustępuje, dopóki pętlę słychać z bliska */
const DUCK_LOOPS: Partial<Record<LoopName, number>> = {syrena: 8}

const BEDS: [keyof Ambience, LoopName][] = [
  ['forest', 'las'],
  ['water', 'woda'],
  ['town', 'miasto'],
  ['wind', 'wiatr'],
  ['night', 'noc'],
  ['rain', 'deszcz'],
  ['blizzard', 'zamiec'],
  ['summer', 'lato'],
  ['jungle', 'dzungla'],
  ['desert', 'pustynia'],
  ['swamp', 'bagno'],
  ['volcano', 'wulkan'],
  ['coast', 'mewy']
]

const GESTURES = ['pointerdown', 'pointerup', 'keydown', 'touchend'] as const
const URL_BASE = `${import.meta.env?.BASE_URL ?? '/'}dzwieki/`

const SILENT: LoopHandle = {set() {}, stop() {}}

export class Sound {
  #ctx: AudioContext | null = null
  #decoder: BaseAudioContext | null = null
  #soundBus!: GainNode
  #musicBus!: GainNode
  #duck!: GainNode
  #loopDuck!: GainNode
  #music: Music | null = null
  #mood: Mood | null = null
  #soundLevel = 0.7
  #musicLevel = 0.35
  #ear: Listener = {x: 0, y: 0, heading: 0, zoom: 34}
  readonly #buffers = new Map<string, AudioBuffer>()
  readonly #loading = new Map<string, Promise<AudioBuffer | null>>()
  readonly #failed = new Map<string, number>()
  readonly #lastTake = new Map<SoundName, number>()
  #voices: Voice[] = []
  readonly #loops = new Set<Loop>()
  readonly #beds = new Map<LoopName, Loop>()
  #timer: ReturnType<typeof setTimeout> | null = null
  #padPoll = 0

  constructor() {
    if (typeof window === 'undefined' || typeof document === 'undefined' || typeof AudioContext === 'undefined') return
    for (const g of GESTURES) window.addEventListener(g, this.#onGesture, {capture: true, passive: true})
    window.addEventListener('gamepadconnected', this.#pollPad)
    document.addEventListener('visibilitychange', this.#onVisibility)
  }

  play(wanted: SoundName | NowyDzwiek, o: SoundOptions = {}): void {
    if (!Object.hasOwn(SOUNDS, wanted)) return
    const name = wanted as SoundName
    const ctx = this.#ctx
    const takes: number | undefined = SOUNDS[name]
    if (!ctx || !this.#awake || !takes) return
    const volume = Math.max(0, o.volume ?? 1)
    if (volume < 0.01) return
    const at = ctx.currentTime + Math.max(0, o.delay ?? 0) / 1000
    const twin = this.#voices.findLast(v => v.name === name && Math.abs(v.at - at) < SAME_INSTANT)
    if (twin) {
      // Dwa zdarzenia w tej samej chwili: gra jeden dźwięk, tak głośno i z tej strony, jak ten bliższy
      if (volume > twin.volume) {
        twin.volume = volume
        twin.gain.gain.setTargetAtTime(volume, ctx.currentTime, 0.01)
        twin.pan.pan.setTargetAtTime(clamp(o.pan ?? 0, -1, 1), ctx.currentTime, 0.01)
      }
      return
    }
    const file = takes > 1 ? `${name}-${this.#nextTake(name, takes) + 1}` : name
    const ready = this.#buffers.get(file)
    if (ready) this.#start(name, ready, at, volume, o)
    else
      void this.#load(file).then(buffer => {
        if (buffer && this.#awake && ctx.currentTime < at + TOO_LATE) this.#start(name, buffer, at, volume, o)
      })
  }

  /** Dźwięk z miejsca w świecie: ciszej z daleka, a dalej niż 45 pól wcale */
  at(name: SoundName | NowyDzwiek, x: number, y: number, o: SoundOptions = {}): void {
    const p = place(this.#ear, x, y)
    if (p.volume < 0.012) return
    this.play(name, {...o, volume: (o.volume ?? 1) * p.volume, pan: clamp(p.pan + (o.pan ?? 0), -1, 1)})
  }

  /** Głośnik na chodniku: jeden utwór w kółko, a dworcowa kapela na ten czas ustępuje. Pusty uchwyt, gdy dźwięk śpi. */
  disco(x: number, y: number): LoopHandle {
    const ctx = this.#ctx
    if (!ctx || !this.#awake) return SILENT
    let buffer = this.#buffers.get('disco')
    if (!buffer) {
      const notes = disco()
      buffer = ctx.createBuffer(1, notes.length, SR)
      buffer.getChannelData(0).set(notes)
      this.#buffers.set('disco', buffer)
    }
    const source = ctx.createBufferSource()
    source.buffer = buffer
    source.loop = true
    const gain = ctx.createGain()
    const pan = ctx.createStereoPanner()
    source.connect(gain).connect(pan).connect(this.#soundBus)
    const aim = (o: LoopOptions, slow: number): void => {
      const at = place(this.#ear, o.x ?? x, o.y ?? y)
      gain.gain.setTargetAtTime(at.volume * (o.volume ?? 0.5), ctx.currentTime, slow)
      pan.pan.setTargetAtTime(clamp(at.pan, -1, 1), ctx.currentTime, slow)
      this.#duck.gain.setTargetAtTime(1 - at.volume * 0.9, ctx.currentTime, 0.2)
    }
    gain.gain.value = 0
    aim({}, 0.03)
    source.start()
    return {
      set: o => aim(o, 0.1),
      stop: (fadeMs = 250) => {
        this.#fade({source, gain}, fadeMs)
        this.#duck.gain.setTargetAtTime(1, ctx.currentTime, 0.6)
        source.addEventListener('ended', () => pan.disconnect())
      }
    }
  }

  /** Krótkie nagranie policzone w przeglądarce, na przykład gitara przy ognisku. Gra raz, z miejsca w świecie. */
  nagranie(klucz: string, zrob: () => Float32Array, x: number, y: number, volume = 0.6): void {
    const ctx = this.#ctx
    const at = place(this.#ear, x, y)
    if (!ctx || !this.#awake || at.volume < 0.012) return
    let buffer = this.#buffers.get(klucz)
    if (!buffer) {
      const probki = zrob()
      buffer = ctx.createBuffer(1, probki.length, SR)
      buffer.getChannelData(0).set(probki)
      this.#buffers.set(klucz, buffer)
    }
    const source = ctx.createBufferSource()
    source.buffer = buffer
    const gain = ctx.createGain()
    gain.gain.value = volume * at.volume
    const pan = ctx.createStereoPanner()
    pan.pan.value = clamp(at.pan, -1, 1)
    source.connect(gain).connect(pan).connect(this.#soundBus)
    source.addEventListener('ended', () => pan.disconnect())
    source.start()
  }

  /** Pętla, którą można zmieniać w trakcie. Cichych i nadmiarowych nie słychać, ale wracają, gdy się zbliżą */
  loop(wanted: LoopName | NowaPetla, o: LoopOptions = {}): LoopHandle {
    if (!Object.hasOwn(LOOPS, wanted)) return SILENT
    const name = wanted as LoopName
    const loop = this.#addLoop(name, o, 0.09, false)
    return {
      set: changes => {
        Object.assign(loop.options, changes)
        this.#refresh()
      },
      stop: (fadeMs = 250) => {
        loop.stopped = true
        this.#loops.delete(loop)
        this.#silence(loop, fadeMs)
        this.#refresh()
      }
    }
  }

  /** Wołane co klatkę: punkt, na który patrzy kamera, jej obrót (`Stage.yaw`) i odległość (`Stage.distance`) */
  listener(x: number, y: number, heading: number, zoom: number): void {
    this.#ear = {x, y, heading, zoom}
    if (this.#loops.size) this.#refresh()
  }

  /** Tło okolicy: ile czego słychać. Zmiany są płynne, więc można wołać tak często, jak się chce */
  ambience(mix: Ambience): void {
    for (const [key, name] of BEDS) {
      const volume = clamp(mix[key] ?? 0, 0, 1)
      const bed = this.#beds.get(name)
      if (bed) bed.options.volume = volume
      else if (volume > 0) this.#beds.set(name, this.#addLoop(name, {volume}, 1.1, true))
    }
    this.#refresh()
  }

  music(mood: Mood | null): void {
    this.#mood = mood
    if (this.#awake) this.#music?.play(this.#musicLevel > 0 ? mood : null)
  }

  /** Suwaki z ustawień, 0..1 */
  volumes(sound: number, music: number): void {
    this.#soundLevel = clamp(sound, 0, 1)
    this.#musicLevel = clamp(music, 0, 1)
    const ctx = this.#ctx
    if (!ctx) return
    this.#soundBus.gain.setTargetAtTime(toGain(this.#soundLevel), ctx.currentTime, 0.03)
    this.#musicBus.gain.setTargetAtTime(toGain(this.#musicLevel), ctx.currentTime, 0.03)
    this.music(this.#mood)
  }

  // --- Budzenie i usypianie ---

  /** Przeglądarka pozwoliła grać, a karta jest na wierzchu */
  get #awake(): boolean {
    return this.#ctx?.state === 'running' && !document.hidden
  }

  readonly #onGesture = (): void => {
    void this.#wake()
  }

  async #wake(): Promise<void> {
    if (document.hidden) return
    try {
      const ctx = (this.#ctx ??= this.#build())
      if (ctx.state !== 'running') await ctx.resume()
      if (this.#awake) this.#onAwake()
    } catch {
      // Przeglądarka jeszcze nie pozwala: spróbujemy przy następnym geście
    }
  }

  #onAwake(): void {
    for (const g of GESTURES) window.removeEventListener(g, this.#onGesture, {capture: true})
    this.music(this.#mood)
    this.#refresh()
    void this.#preload()
  }

  /** Pad nie wysyła zdarzeń o przyciskach, więc do pierwszego wciśnięcia pytamy o nie co klatkę */
  readonly #pollPad = (): void => {
    if (this.#padPoll || this.#ctx?.state === 'running') return
    const ask = (): void => {
      this.#padPoll = 0
      if (this.#ctx?.state === 'running') return
      if (navigator.getGamepads().some(pad => pad?.buttons.some(b => b.pressed))) void this.#wake()
      this.#padPoll = requestAnimationFrame(ask)
    }
    this.#padPoll = requestAnimationFrame(ask)
  }

  readonly #onVisibility = (): void => {
    const ctx = this.#ctx
    if (!ctx) return
    if (document.hidden) {
      for (const v of this.#voices) this.#fade(v, 40)
      void ctx.suspend().catch(() => {})
      return
    }
    // Telefon po rozmowie nie zawsze budzi się sam: wtedy zrobi to najbliższy gest
    for (const g of GESTURES) window.addEventListener(g, this.#onGesture, {capture: true, passive: true})
    void this.#wake()
  }

  #build(): AudioContext {
    const ctx = new AudioContext({latencyHint: 'interactive'})
    const bus = (value: number, to: AudioNode): GainNode => {
      const g = ctx.createGain()
      g.gain.value = value
      g.connect(to)
      return g
    }
    // Ogranicznik na końcu: kilka zderzeń naraz nie może przesterować głośnika
    const limiter = ctx.createDynamicsCompressor()
    limiter.threshold.value = -5
    limiter.knee.value = 4
    limiter.ratio.value = 14
    limiter.attack.value = 0.002
    limiter.release.value = 0.14
    limiter.connect(ctx.destination)
    // Pliki mają zapas głośności, tu dochodzimy do poziomu innych gier
    const master = bus(1.8, limiter)
    this.#soundBus = bus(toGain(this.#soundLevel), master)
    this.#musicBus = bus(toGain(this.#musicLevel), master)
    this.#loopDuck = bus(1, this.#musicBus)
    this.#duck = bus(1, this.#loopDuck)
    // Przy domyślnych suwakach muzyka ma być tuż pod szumem okolicy, a nie znikać
    this.#music = new Music(ctx, bus(1.5, this.#duck))
    ctx.addEventListener('statechange', () => {
      if (this.#awake) this.#onAwake()
    })
    return ctx
  }

  // --- Pliki ---

  /** Najpierw to, co musi zabrzmieć od razu po kliknięciu, potem reszta po kilka naraz */
  async #preload(): Promise<void> {
    const files = (Object.keys(SOUNDS) as SoundName[])
      .toSorted((a, b) => Number(/^(ui|krok)-/.test(b)) - Number(/^(ui|krok)-/.test(a)))
      .flatMap(name => (SOUNDS[name] > 1 ? Array.from({length: SOUNDS[name]}, (_, i) => `${name}-${i + 1}`) : [name]))
    while (files.length) await Promise.all(files.splice(0, 5).map(f => this.#load(f)))
  }

  #load(file: string): Promise<AudioBuffer | null> {
    if (Date.now() - (this.#failed.get(file) ?? -RETRY_MS) < RETRY_MS) return Promise.resolve(null)
    let job = this.#loading.get(file)
    if (!job) {
      job = this.#fetch(file).then(
        buffer => {
          this.#buffers.set(file, buffer)
          return buffer
        },
        () => {
          this.#failed.set(file, Date.now())
          this.#loading.delete(file)
          return null
        }
      )
      this.#loading.set(file, job)
    }
    return job
  }

  async #fetch(file: string): Promise<AudioBuffer> {
    const response = await fetch(`${URL_BASE}${file}.mp3?v=${VERSION}`)
    if (!response.ok) throw new Error(`${file}: ${response.status}`)
    this.#decoder ??= new OfflineAudioContext(1, 1, 48_000)
    return this.#decoder.decodeAudioData(await response.arrayBuffer())
  }

  // --- Krótkie dźwięki ---

  /** Losowy wariant, ale nigdy ten sam dwa razy z rzędu */
  #nextTake(name: SoundName, takes: number): number {
    const last = this.#lastTake.get(name)
    let take = Math.floor(Math.random() * (last === undefined ? takes : takes - 1))
    if (last !== undefined && take >= last) take++
    this.#lastTake.set(name, take)
    return take
  }

  #start(name: SoundName, buffer: AudioBuffer, at: number, volume: number, o: SoundOptions): void {
    const ctx = this.#ctx!
    const start = Math.max(ctx.currentTime, at)
    const leaving = makeRoom(this.#voices, {name, volume, at: start}, PER_NAME[name] ?? 3, MAX_VOICES)
    if (!leaving) return
    for (const i of leaving) this.#fade(this.#voices[i]!, 30)
    if (leaving.length) this.#voices = this.#voices.filter((_, i) => !leaving.includes(i))

    const source = ctx.createBufferSource()
    source.buffer = buffer
    const spread = TUNED.has(name) ? 0 : name.startsWith('ui-') ? 0.02 : 0.045
    source.playbackRate.value = clamp((o.rate ?? 1) * (1 + (Math.random() * 2 - 1) * spread), 0.25, 4)
    const gain = ctx.createGain()
    gain.gain.value = volume
    const pan = ctx.createStereoPanner()
    pan.pan.value = clamp(o.pan ?? 0, -1, 1)
    source.connect(gain).connect(pan).connect(this.#soundBus)
    const voice: Voice = {name, volume, at: start, source, gain, pan}
    this.#voices.push(voice)
    source.addEventListener('ended', () => {
      this.#voices = this.#voices.filter(v => v !== voice)
      pan.disconnect()
    })
    source.start(start)
    this.#yieldMusic(name, start, volume)
  }

  #fade(node: {source: AudioBufferSourceNode; gain: GainNode}, ms: number): void {
    const now = this.#ctx!.currentTime
    node.gain.gain.cancelScheduledValues(now)
    node.gain.gain.setTargetAtTime(0, now, ms / 4000)
    node.source.stop(now + ms / 1000)
  }

  /** Muzyka ustępuje dużym zdarzeniom i sama wraca */
  #yieldMusic(name: SoundName, at: number, volume: number): void {
    const [decibels, seconds] = DUCK[name] ?? [0, 0]
    if (!decibels || volume < 0.3) return
    const g = this.#duck.gain
    g.cancelScheduledValues(at)
    g.setTargetAtTime(10 ** (-decibels / 20), at, 0.03)
    g.setTargetAtTime(1, at + seconds, 0.4)
  }

  // --- Pętle ---

  #addLoop(name: LoopName, options: LoopOptions, ease: number, bed: boolean): Loop {
    const loop: Loop = {name, options: {...options}, ease, bed, stopped: false, nodes: null}
    this.#loops.add(loop)
    this.#refresh()
    return loop
  }

  /** Zmiany pętli zbieramy i stosujemy naraz: pozycja przychodzi co klatkę dla każdego pociągu */
  #refresh(): void {
    if (this.#timer || !this.#ctx) return
    this.#timer = setTimeout(() => {
      this.#timer = null
      if (this.#awake) this.#balance()
    }, 60)
  }

  #balance(): void {
    const all = [...this.#loops]
    const placed = all.map(({options: o}) => {
      const p = o.x === undefined || o.y === undefined ? {volume: 1, pan: 0} : place(this.#ear, o.x, o.y)
      return {volume: clamp(o.volume ?? 1, 0, 2) * p.volume, pan: clamp(p.pan + (o.pan ?? 0), -1, 1), rate: clamp(o.rate ?? 1, 0.25, 4)}
    })
    // Tło ma swoje miejsca poza limitem, bo inaczej dworzec pełen pociągów uciszyłby las
    const candidates = all.map((l, i) => ({name: l.name, level: l.bed ? 0 : placed[i]!.volume, live: l.nodes !== null}))
    const picked = pickLoops(candidates, loopLimit, MAX_LOOPS)
    const now = this.#ctx!.currentTime
    let quieter = 0
    for (const i of picked) quieter = Math.max(quieter, (DUCK_LOOPS[all[i]!.name] ?? 0) * Math.min(1, placed[i]!.volume * 1.5))
    this.#loopDuck.gain.setTargetAtTime(10 ** (-quieter / 20), now, 0.3)
    all.forEach((loop, i) => {
      const p = placed[i]!
      if (loop.bed ? p.volume <= 0.012 : !picked.has(i)) return this.#silence(loop, loop.ease * 4000)
      if (!loop.nodes) return void this.#startLoop(loop, p)
      loop.nodes.gain.gain.setTargetAtTime(p.volume, now, loop.ease)
      loop.nodes.pan.pan.setTargetAtTime(p.pan, now, 0.09)
      loop.nodes.source.playbackRate.setTargetAtTime(p.rate, now, 0.12)
    })
  }

  async #startLoop(loop: Loop, first: {volume: number; pan: number; rate: number}): Promise<void> {
    const ready = this.#buffers.get(loop.name)
    if (!ready) {
      // Po wczytaniu liczymy od nowa, bo pociąg zdążył odjechać
      if (await this.#load(loop.name)) this.#refresh()
      return
    }
    if (loop.stopped || loop.nodes) return
    const ctx = this.#ctx!
    const source = ctx.createBufferSource()
    source.buffer = ready
    source.loop = true
    source.loopStart = MARGIN
    source.loopEnd = MARGIN + LOOPS[loop.name]
    source.playbackRate.value = first.rate
    const gain = ctx.createGain()
    gain.gain.value = 0
    gain.gain.setTargetAtTime(first.volume, ctx.currentTime, loop.ease)
    const pan = ctx.createStereoPanner()
    pan.pan.value = first.pan
    source.connect(gain).connect(pan).connect(this.#soundBus)
    // Dwa pociągi tego samego typu nie mogą sapać idealnie razem
    source.start(ctx.currentTime, MARGIN + Math.random() * LOOPS[loop.name] * 0.95)
    loop.nodes = {source, gain, pan}
  }

  #silence(loop: Loop, fadeMs: number): void {
    const {nodes} = loop
    loop.nodes = null
    if (!nodes || !this.#ctx) return
    this.#fade(nodes, Math.max(20, fadeMs))
    nodes.source.addEventListener('ended', () => nodes.pan.disconnect())
  }
}

export const audio = new Sound()
