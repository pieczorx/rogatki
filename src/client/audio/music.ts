/**
 * Dworcowa kapela: mały sekwencer WebAudio, który gra nuty z tunes.ts na instrumentach z instruments.ts.
 *
 * Utwór nie jest nagraniem w pętli. Sekwencer układa go takt po takcie: przechodzi przez formę (A, A2, B...),
 * za każdym obiegiem zmienia prowadzącego i ozdobniki, a co jakiś czas melodia milknie na kilka taktów,
 * żeby dało się tego słuchać godzinę.
 */
import {sequence} from '../../shared/random.ts'
import {drumSamples, noteSamples, roomSamples, SR, type Drum, type Instrument} from './instruments.ts'
import {readBar, readChord, TUNES, type Chord, type Mood, type Note, type Tune} from './tunes.ts'

export type {Mood} from './tunes.ts'

interface Score {
  chords: Chord[][]
  melody: Note[][]
  second: Note[][]
}

interface Cue {
  step: number
  force: number
  note?: {instrument: Instrument; midi: number; length: number}
  drum?: Drum
}

/** Miejsce na scenie (-1 lewo, 1 prawo) i głośność w miksie */
const STAGE: Record<Instrument | Drum, [pan: number, level: number]> = {
  kontrabas: [-0.05, 0.8],
  tuba: [0.1, 0.5],
  pizzicato: [-0.3, 0.8],
  gitara: [0.35, 0.9],
  marimba: [0.22, 0.6],
  dzwonki: [0.4, 0.4],
  akordeon: [-0.2, 0.42],
  klarnet: [0.15, 0.32],
  miotelka: [0.12, 0.85],
  zamiatanie: [-0.12, 0.85],
  hihat: [0.3, 0.8],
  stopa: [0, 0.7],
  klocek: [0.38, 0.8],
  klocekNiski: [-0.38, 0.8],
  talerz: [-0.3, 0.5],
  tory: [0, 1.5],
  trojkat: [0.45, 0.5]
}

/** Instrumenty, którym sekwencer sam kończy nutę. Struny, sztabki i bębny gasną same */
const HELD = new Set<Instrument>(['akordeon', 'klarnet', 'tuba'])

/** O ile sekund naprzód układamy nuty */
const AHEAD = 0.6
const EVERY_MS = 110
/** Zmiana nastroju czeka chwilę: kto wsiada i od razu wysiada, nie zrywa melodii w pół taktu */
const SETTLE_MS = 1200
const CROSSFADE = 2.6

const scores = new Map<string, Score>()

const readBars = (text: string | undefined): Note[][] => (text ? text.split('|').map(b => readBar(b).notes) : [])

function score(mood: Mood, name: string): Score {
  const id = `${mood}:${name}`
  let s = scores.get(id)
  if (!s) {
    const section = TUNES[mood].sections[name]!
    s = {
      chords: section.chords.split('|').map(b => b.trim().split(/\s+/).map(readChord)),
      melody: readBars(section.melody),
      second: readBars(section.second?.melody)
    }
    scores.set(id, s)
  }
  return s
}

/** Układa kolejne takty utworu. Same nuty, bez dźwięku */
export class Composer {
  readonly #mood: Mood
  readonly #tune: Tune
  readonly #random: () => number
  #section: number
  #bar = 0
  #nr = 0
  #round = 0

  constructor(mood: Mood, random: () => number, section = 0) {
    this.#mood = mood
    this.#tune = TUNES[mood]
    this.#random = random
    this.#section = section % this.#tune.form.length
  }

  /** Od której części zacząć, gdy utwór wróci: ledwo zaczętą gramy jeszcze raz */
  get resumeAt(): number {
    return this.#bar > 2 ? (this.#section + 1) % this.#tune.form.length : this.#section
  }

  nextBar(): Cue[] {
    const tune = this.#tune
    const random = this.#random
    const name = tune.form[this.#section]!
    const section = tune.sections[name]!
    const s = score(this.#mood, name)
    const last = this.#bar === s.chords.length - 1
    const following = (this.#section + 1) % tune.form.length
    const next = last ? score(this.#mood, tune.form[following]!).chords[0]![0]! : s.chords[this.#bar + 1]![0]!
    const cues: Cue[] = []
    const note = (instrument: Instrument, midi: number, step: number, length: number, force: number): void => {
      cues.push({step, force: force * (0.9 + 0.2 * random()), note: {instrument, midi, length}})
    }
    const lead = section.leads[this.#round % section.leads.length]!
    // Fraza rośnie do połowy części i opada, jak oddech miecha
    const phrase = 0.88 + 0.2 * Math.sin((Math.PI * (this.#bar + 0.5)) / s.chords.length)
    for (const n of s.melody[this.#bar] ?? []) {
      const accent = n.step === 0 ? 1 : n.step % 2 ? 0.8 : 0.9
      const force = tune.lead * accent * phrase
      // Przednutka od dołu na dłuższych nutach: ludowy ozdobnik, za każdym razem w innym miejscu
      const grace = HELD.has(lead) && n.length >= 2 && random() < 0.16 ? 0.22 : 0
      if (grace) note(lead, n.midi - 1, n.step, grace, force * 0.7)
      note(lead, n.midi, n.step + grace, (n.length - grace) * 0.94, force)
    }
    if (section.second)
      for (const n of s.second[this.#bar] ?? []) note(section.second.by, n.midi, n.step, n.length * 0.94, section.second.force)
    tune.backing({
      nr: this.#nr,
      inSection: this.#bar,
      last,
      rest: section.melody === undefined,
      chords: s.chords[this.#bar]!,
      next,
      random,
      note,
      hit: (drum, step, force) => cues.push({step, force: force * (0.88 + 0.24 * random()), drum})
    })
    this.#nr++
    if (last) {
      this.#bar = 0
      this.#section = following
      if (following === 0) this.#round++
    } else this.#bar++
    return cues
  }
}

const barsIn = (mood: Mood): number => TUNES[mood].form.reduce((sum, name) => sum + score(mood, name).chords.length, 0)

/** Ile sekund trwa jeden obieg utworu */
export const roundLength = (mood: Mood): number => {
  const t = TUNES[mood]
  return (barsIn(mood) * t.stepsPerBar * 60) / t.stepsPerQuarter / t.tempo
}

/** Nuty z jednego obiegu, w kolejności, w jakiej się pojawią */
function notesAhead(mood: Mood, section: number): [Instrument, number][] {
  const composer = new Composer(mood, sequence(7), section)
  const notes = new Map<string, [Instrument, number]>()
  for (let i = barsIn(mood); i > 0; i--)
    for (const {note} of composer.nextBar()) if (note) notes.set(`${note.instrument}:${note.midi}`, [note.instrument, note.midi])
  return [...notes.values()]
}

const buffers = new WeakMap<BaseAudioContext, Map<string, AudioBuffer>>()

function buffer(ctx: BaseAudioContext, key: string, make: () => Float32Array): AudioBuffer {
  let map = buffers.get(ctx)
  if (!map) buffers.set(ctx, (map = new Map()))
  let b = map.get(key)
  if (!b) {
    const y = make()
    b = ctx.createBuffer(1, y.length, SR)
    b.getChannelData(0).set(y)
    map.set(key, b)
  }
  return b
}

const noteBuffer = (ctx: BaseAudioContext, instrument: Instrument, midi: number): AudioBuffer =>
  buffer(ctx, `${instrument}:${midi}`, () => noteSamples(instrument, midi))

/** Jeden grający utwór. Dwa mogą brzmieć naraz, gdy jeden przechodzi w drugi */
export class Player {
  readonly mood: Mood
  readonly #ctx: BaseAudioContext
  readonly #tune: Tune
  readonly #composer: Composer
  readonly #out: GainNode
  readonly #places = new Map<string, AudioNode>()
  readonly #random: () => number
  readonly #playing = new Set<AudioBufferSourceNode>()
  #step = 0
  #time: number
  #cues: Cue[] = []

  constructor(ctx: BaseAudioContext, bus: MusicBus, mood: Mood, start: number, section = 0) {
    this.#ctx = ctx
    this.mood = mood
    this.#tune = TUNES[mood]
    this.#time = start
    this.#random = sequence(Math.round(start * 1000) + mood.length * 131)
    this.#composer = new Composer(mood, this.#random, section)
    this.#out = ctx.createGain()
    this.#out.gain.value = this.#tune.volume
    this.#out.connect(bus.input)
    const send = ctx.createGain()
    send.gain.value = this.#tune.room
    this.#out.connect(send)
    send.connect(bus.room)
  }

  get resumeAt(): number {
    return this.#composer.resumeAt
  }

  /** Głośność całego utworu dojdzie do celu w podanym czasie: tak robimy przejścia */
  fade(to: number, seconds: number, from?: number): void {
    const g = this.#out.gain
    const now = this.#ctx.currentTime
    g.cancelScheduledValues(now)
    g.setValueAtTime(from === undefined ? g.value : from * this.#tune.volume, now)
    g.linearRampToValueAtTime(to * this.#tune.volume, now + seconds)
  }

  /** Układa wszystko, co ma zabrzmieć przed podaną chwilą */
  plan(until: number): void {
    // Po uśpionej karcie nie nadrabiamy zaległych taktów
    if (this.#time < this.#ctx.currentTime - 0.25) this.#time = this.#ctx.currentTime + 0.05
    const length = 60 / this.#tune.tempo / this.#tune.stepsPerQuarter
    while (this.#time < until) {
      if (this.#step === 0) this.#cues = this.#composer.nextBar()
      for (const c of this.#cues)
        if (Math.floor(c.step) === this.#step) this.#play(c, this.#time + this.#offset(c.step) * length, length)
      this.#time += length
      this.#step = (this.#step + 1) % this.#tune.stepsPerBar
    }
  }

  end(): void {
    for (const s of this.#playing) s.stop()
    this.#playing.clear()
    this.#out.disconnect()
  }

  /** Swing: drugi krok w parze przychodzi później. Wynik liczony od początku kroku */
  #offset(step: number): number {
    const x = step % 2
    const s = this.#tune.swing
    const swung = x < 1 ? x * (1 + s) : 1 + s + (x - 1) * (1 - s)
    return swung - Math.floor(x)
  }

  #place(what: Instrument | Drum): AudioNode {
    let node = this.#places.get(what)
    if (!node) {
      const [side, level] = STAGE[what]
      const g = this.#ctx.createGain()
      g.gain.value = level
      const p = this.#ctx.createStereoPanner()
      p.pan.value = side
      g.connect(p)
      p.connect(this.#out)
      this.#places.set(what, (node = g))
    }
    return node
  }

  #play(c: Cue, time: number, step: number): void {
    const ctx = this.#ctx
    // Człowiek nie trafia co do milisekundy
    const at = Math.max(ctx.currentTime, time + (this.#random() - 0.5) * 0.01)
    const source = ctx.createBufferSource()
    const gain = ctx.createGain()
    const force = c.force ** 1.15
    gain.gain.setValueAtTime(force, at)
    let end = 0
    if (c.note) {
      const {instrument, midi, length} = c.note
      source.buffer = noteBuffer(ctx, instrument, midi)
      if (HELD.has(instrument)) {
        end = at + Math.min(length * step, source.buffer.duration - 0.12)
        gain.gain.setValueAtTime(force, end)
        gain.gain.setTargetAtTime(0, end, instrument === 'tuba' ? 0.05 : 0.04)
      }
    } else if (c.drum) {
      const {drum} = c
      const version = Math.floor(this.#random() * 4)
      source.buffer = buffer(ctx, `${drum}#${version}`, () => drumSamples(drum, version))
      source.playbackRate.value = 0.97 + 0.06 * this.#random()
    }
    source.connect(gain)
    gain.connect(this.#place(c.note?.instrument ?? c.drum!))
    source.start(at)
    if (end) source.stop(end + 0.35)
    this.#playing.add(source)
    source.addEventListener('ended', () => {
      this.#playing.delete(source)
      gain.disconnect()
    })
  }
}

export interface MusicBus {
  input: AudioNode
  room: AudioNode
}

/** Wspólna szyna muzyki: łagodny kompresor i pogłos małej sali */
export function musicBus(ctx: BaseAudioContext, to: AudioNode): MusicBus {
  const glue = ctx.createDynamicsCompressor()
  glue.threshold.value = -20
  glue.knee.value = 12
  glue.ratio.value = 2.2
  glue.attack.value = 0.018
  glue.release.value = 0.22
  glue.connect(to)
  const room = ctx.createConvolver()
  room.normalize = false
  // Splot wymaga częstotliwości próbkowania kontekstu, więc przeliczamy pogłos sami
  const ratio = SR / ctx.sampleRate
  const reverb = ctx.createBuffer(2, Math.floor((0.9 * SR) / ratio), ctx.sampleRate)
  for (const side of [0, 1] as const) {
    const from = roomSamples(0.9, side)
    const into = reverb.getChannelData(side)
    for (let i = 0; i < into.length; i++) {
      const x = i * ratio
      const j = Math.floor(x)
      into[i] = (from[j]! * (1 - (x - j)) + (from[j + 1] ?? 0) * (x - j)) * Math.sqrt(ratio)
    }
  }
  room.buffer = reverb
  room.connect(glue)
  return {input: glue, room}
}

export class Music {
  readonly #ctx: AudioContext
  readonly #bus: MusicBus
  readonly #resume = new Map<Mood, number>()
  #player: Player | null = null
  #wanted: Mood | null = null
  #settle: ReturnType<typeof setTimeout> | null = null
  #clock: ReturnType<typeof setInterval> | null = null
  /** Nuty do policzenia z góry, po jednej między krokami, żeby nie zaciąć animacji */
  #todo: [Instrument, number][] = []

  constructor(ctx: AudioContext, to: AudioNode) {
    this.#ctx = ctx
    this.#bus = musicBus(ctx, to)
  }

  /** Zmienia utwór z płynnym przejściem; null ucisza muzykę */
  play(mood: Mood | null): void {
    if (mood === this.#wanted) return
    this.#wanted = mood
    if (this.#settle) clearTimeout(this.#settle)
    this.#settle = null
    if (!this.#player || mood === null) this.#switch(mood)
    else this.#settle = setTimeout(() => this.#switch(mood), SETTLE_MS)
  }

  #switch(mood: Mood | null): void {
    this.#settle = null
    const old = this.#player
    if (old?.mood === mood) return
    const ctx = this.#ctx
    if (old) {
      // Gdy utwór wróci, zacznie od następnej części, a nie zawsze od pierwszego taktu
      this.#resume.set(old.mood, old.resumeAt)
      old.plan(ctx.currentTime + CROSSFADE)
      old.fade(0, CROSSFADE)
      setTimeout(() => old.end(), CROSSFADE * 1000 + 100)
    }
    this.#player = null
    if (mood) {
      const section = this.#resume.get(mood) ?? 0
      this.#player = new Player(ctx, this.#bus, mood, ctx.currentTime + (old ? CROSSFADE * 0.55 : 0.4), section)
      this.#player.fade(1, old ? CROSSFADE * 0.8 : 0.8, old ? 0.2 : 0.5)
      this.#todo = notesAhead(mood, section)
    }
    this.#run()
  }

  #run(): void {
    if (this.#clock || !this.#player) return
    const work = (): void => {
      if (!this.#player) {
        if (this.#clock) clearInterval(this.#clock)
        this.#clock = null
        return
      }
      // W uśpionej karcie zegar dźwięku stoi, więc nic się nie dokłada
      this.#player.plan(this.#ctx.currentTime + AHEAD)
      const note = this.#todo.shift()
      if (note) noteBuffer(this.#ctx, ...note)
    }
    this.#clock = setInterval(work, EVERY_MS)
    work()
  }
}
