import {readdirSync, readFileSync, statSync} from 'node:fs'
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import {audio, MAX_LOOPS, MAX_VOICES, Sound} from '../src/client/audio/audio.ts'
import {landSounds} from '../src/client/audio/kraina.ts'
import {drumSamples, noteSamples, type Drum, type Instrument} from '../src/client/audio/instruments.ts'
import {Composer, roundLength} from '../src/client/audio/music.ts'
import {LOOPS, SOUNDS, type SoundName} from '../src/client/audio/names.ts'
import {HEARING, makeRoom, pickLoops, place, type Playing} from '../src/client/audio/space.ts'
import {readBar, readChord, TUNES, type Mood} from '../src/client/audio/tunes.ts'
import {sequence} from '../src/shared/random.ts'

const FOLDER = new URL('../public/dzwieki/', import.meta.url)
const MEASURED = new URL('../scripts/dzwieki/pomiary.json', import.meta.url)

const filesOf = (name: string, takes: number): string[] =>
  takes === 1 ? [`${name}.mp3`] : Array.from({length: takes}, (_, i) => `${name}-${i + 1}.mp3`)

describe('pliki dźwięków', () => {
  const inFolder = readdirSync(FOLDER)

  it('każda nazwa ma plik, a każdy plik nazwę', () => {
    const named = [...Object.entries(SOUNDS).flatMap(([name, n]) => filesOf(name, n)), ...Object.keys(LOOPS).map(name => `${name}.mp3`)]
    expect(named.toSorted()).toEqual(inFolder.toSorted())
  })

  it('żadna zarezerwowana nazwa nie czeka na plik', () => {
    // Nazwa z nowe.ts gra ciszę i nikt by tego nie zauważył
    const reserved = [...readFileSync(new URL('../src/client/audio/nowe.ts', import.meta.url), 'utf8').matchAll(/'([^']+)'/g)].map(
      m => m[1]!
    )
    expect(reserved.filter(name => !Object.hasOwn(SOUNDS, name) && !Object.hasOwn(LOOPS, name))).toEqual([])
  })

  it('pliki są niepuste i razem mieszczą się w 6 MB', () => {
    const sizes = inFolder.map(f => statSync(new URL(f, FOLDER)).size)
    expect(Math.min(...sizes)).toBeGreaterThan(800)
    expect(sizes.reduce((a, b) => a + b, 0)).toBeLessThan(6 * 1024 * 1024)
  })

  it('ostatni pomiar każdego pliku jest czysty, a warianty są równie głośne', () => {
    const measured = JSON.parse(readFileSync(MEASURED, 'utf8')) as Record<string, {ok: boolean; lufs: number}>
    expect(Object.keys(measured).toSorted()).toEqual(inFolder.toSorted())
    expect(Object.entries(measured).filter(([, m]) => !m.ok)).toEqual([])
    for (const [name, takes] of Object.entries(SOUNDS)) {
      const levels = filesOf(name, takes).map(f => measured[f]!.lufs)
      expect(Math.max(...levels) - Math.min(...levels), name).toBeLessThan(1.5)
    }
  })
})

describe('miejsce dźwięku', () => {
  const ear = {x: 100, y: 50, heading: 0, zoom: 20}

  it('cichnie z odległością i milknie za granicą słyszenia', () => {
    const levels = [0, 5, 10, 20, 40].map(d => place(ear, 100 + d, 50).volume)
    expect(levels[0]).toBe(1)
    for (let i = 1; i < levels.length; i++) expect(levels[i]).toBeLessThan(levels[i - 1]!)
    expect(levels.at(-1)).toBeGreaterThan(0)
    expect(place(ear, 100, 50 + HEARING).volume).toBe(0)
    expect(place(ear, 100 + 30, 50 + 40).volume).toBe(0)
  })

  it('strona zależy od obrotu kamery tak samo jak w Stage', () => {
    // Obrót 0: kamera patrzy na północ, więc wschód jest po prawej
    expect(place(ear, 110, 50).pan).toBeGreaterThan(0.3)
    expect(place(ear, 90, 50).pan).toBeLessThan(-0.3)
    expect(place(ear, 100, 40).pan).toBeCloseTo(0)
    // Ćwierć obrotu: po prawej jest północ
    const turned = {...ear, heading: Math.PI / 2}
    expect(place(turned, 100, 40).pan).toBeGreaterThan(0.3)
    expect(place(turned, 110, 50).pan).toBeCloseTo(0)
    for (let x = -60; x < 60; x += 7) expect(Math.abs(place(ear, 100 + x, 50).pan)).toBeLessThanOrEqual(0.8)
  })

  it('z daleka świat brzmi ciszej, a dziwne liczby niczego nie psują', () => {
    expect(place({...ear, zoom: 74}, 104, 50).volume).toBeLessThan(place(ear, 104, 50).volume * 0.6)
    expect(place(ear, Number.NaN, 50)).toEqual({volume: 0, pan: 0})
  })
})

const voice = (name: string, volume: number, at: number): Playing => ({name, volume, at})

describe('limity', () => {
  it('jedna nazwa oddaje miejsce najstarszego głosu', () => {
    const playing = [voice('krok', 0.5, 2), voice('krok', 0.5, 1), voice('bum', 0.1, 0)]
    expect(makeRoom(playing, voice('krok', 0.5, 3), 2, 10)).toEqual([1])
    expect(makeRoom(playing, voice('krok', 0.5, 3), 3, 10)).toEqual([])
  })

  it('gdy gra komplet, ustępuje najcichszy, a cichszy od wszystkich nie zagra', () => {
    const playing = [voice('a', 0.9, 0), voice('b', 0.2, 1), voice('c', 0.6, 2)]
    expect(makeRoom(playing, voice('d', 0.5, 3), 4, 3)).toEqual([1])
    expect(makeRoom(playing, voice('d', 0.1, 3), 4, 3)).toBeNull()
  })

  it('z wielu pętli grają najgłośniejsze, najwyżej kilka jednego rodzaju', () => {
    const loops = Array.from({length: 30}, (_, i) => ({name: i % 3 ? 'diesel' : 'tory', level: (i + 1) / 40, live: false}))
    const picked = pickLoops(loops, () => 3, 5)
    expect(picked.size).toBe(5)
    expect(picked.has(29)).toBe(true)
    expect([...picked].filter(i => loops[i]!.name === 'diesel')).toHaveLength(3)
    expect(pickLoops([{name: 'x', level: 0.001, live: true}], () => 3, 5).size).toBe(0)
  })
})

describe('tło krainy', () => {
  it('łąka brzmi swojsko, a dżungla zamienia skowronki na papugi', () => {
    expect(landSounds(new Map([['laki', 1]]), 1)).toEqual({jungle: 0, desert: 0, swamp: 0, volcano: 0, coast: 0, wind: 0, homely: 1})
    const jungle = landSounds(new Map([['dzungla', 1]]), 0)
    expect(jungle.jungle).toBe(1)
    expect(jungle.homely).toBe(0)
  })

  it('na granicy krain tło przechodzi płynnie', () => {
    const border = landSounds(
      new Map([
        ['laki', 0.5],
        ['pustynia', 0.5]
      ]),
      0
    )
    expect(border.desert).toBeCloseTo(0.5)
    expect(border.homely).toBeCloseTo(0.5)
  })

  it('mewy krzyczą tylko nad wodą', () => {
    const tropics = new Map([['tropiki', 1]] as const)
    expect(landSounds(tropics, 0).coast).toBe(0)
    expect(landSounds(tropics, 1).coast).toBe(1)
  })
})

describe('silnik bez WebAudio', () => {
  it('niczego nie gra i niczego nie psuje', () => {
    expect(() => {
      audio.volumes(0.5, Number.NaN)
      audio.listener(1, 2, 3, 4)
      audio.play('ui-klik', {volume: 0.5, pan: -1, rate: 1.1, delay: 50})
      audio.play('nie-ma-takiego' as SoundName)
      audio.at('klakson', 5, 5)
      audio.ambience({forest: 1, water: 0.5, town: 0, wind: 0, night: 0})
      audio.music('spacer')
      const loop = audio.loop('diesel', {volume: 0.4})
      loop.set({rate: 1.3, x: 4, y: 5})
      loop.stop(200)
      loop.stop()
      audio.music(null)
    }).not.toThrow()
  })
})

// --- Udawana przeglądarka: tyle WebAudio, ile silnik naprawdę woła ---

class Param {
  value = 0
  setTargetAtTime(v: number): void {
    this.value = v
  }
  setValueAtTime(v: number): void {
    this.value = v
  }
  linearRampToValueAtTime(v: number): void {
    this.value = v
  }
  cancelScheduledValues(): void {}
}

class FakeNode extends EventTarget {
  gain = new Param()
  pan = new Param()
  playbackRate = new Param()
  threshold = new Param()
  knee = new Param()
  ratio = new Param()
  attack = new Param()
  release = new Param()
  buffer: {duration: number} | null = null
  loop = false
  started: number | null = null
  stopped: number | null = null
  connect<T>(to: T): T {
    return to
  }
  disconnect(): void {}
  start(at: number): void {
    this.started = at
  }
  stop(at: number): void {
    this.stopped = at
  }
}

let sources: FakeNode[] = []
let gains: FakeNode[] = []
let contexts: FakeContext[] = []
let missing: (url: string) => boolean = () => false
let allowed = true
const requested: string[] = []

class FakeContext extends EventTarget {
  state = 'suspended'
  currentTime = 10
  sampleRate = 48_000
  destination = new FakeNode()
  constructor() {
    super()
    contexts.push(this)
  }
  resume(): Promise<void> {
    if (allowed) this.state = 'running'
    return Promise.resolve()
  }
  suspend(): Promise<void> {
    this.state = 'suspended'
    return Promise.resolve()
  }
  createGain = (): FakeNode => {
    const g = new FakeNode()
    gains.push(g)
    return g
  }
  createStereoPanner = (): FakeNode => new FakeNode()
  createDynamicsCompressor = (): FakeNode => new FakeNode()
  createConvolver = (): FakeNode => new FakeNode()
  createBuffer = (_: number, length: number): object => ({
    duration: length / 48_000,
    getChannelData: () => new Float32Array(length)
  })
  createBufferSource(): FakeNode {
    const s = new FakeNode()
    sources.push(s)
    return s
  }
}

const doc = Object.assign(new EventTarget(), {hidden: false})
const win = new EventTarget()

/** Pozwala dokończyć się obietnicom wczytywania i zegarom pętli */
const settle = async (ms = 200): Promise<void> => {
  await vi.advanceTimersByTimeAsync(ms)
}
const wake = async (): Promise<FakeContext> => {
  win.dispatchEvent(new Event('pointerdown'))
  await settle()
  return contexts[0]!
}
const liveLoops = (): FakeNode[] => sources.filter(s => s.loop && s.started !== null && s.stopped === null)
const oneShots = (): FakeNode[] => sources.filter(s => !s.loop && s.started !== null)
const live = (): FakeNode[] => oneShots().filter(s => s.stopped === null)

describe('silnik w przeglądarce', () => {
  let sound: Sound

  beforeEach(() => {
    vi.useFakeTimers()
    sources = []
    gains = []
    contexts = []
    requested.length = 0
    missing = () => false
    allowed = true
    doc.hidden = false
    vi.stubGlobal('window', win)
    vi.stubGlobal('document', doc)
    vi.stubGlobal('AudioContext', FakeContext)
    vi.stubGlobal(
      'OfflineAudioContext',
      class {
        decodeAudioData = (): Promise<object> => Promise.resolve({duration: 1})
      }
    )
    vi.stubGlobal('fetch', (url: string) => {
      requested.push(url)
      return Promise.resolve({ok: !missing(url), status: 404, arrayBuffer: () => Promise.resolve(new ArrayBuffer(8))})
    })
    sound = new Sound()
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('przed pierwszym gestem milczy, a potem pętle i tło ruszają same', async () => {
    sound.play('ui-klik')
    sound.loop('diesel')
    sound.ambience({forest: 1, water: 0, town: 0, wind: 0, night: 0})
    await settle()
    expect(contexts).toHaveLength(0)
    expect(requested).toHaveLength(0)
    await wake()
    expect(oneShots()).toHaveLength(0)
    expect(sources.filter(s => s.loop && s.started !== null)).toHaveLength(2)
  })

  it('gdy przeglądarka nie pozwoli, próbuje przy następnym geście', async () => {
    allowed = false
    await wake()
    sound.play('ui-klik')
    expect(sources).toHaveLength(0)
    allowed = true
    await wake()
    sound.play('ui-klik')
    await settle()
    expect(contexts).toHaveLength(1)
    expect(oneShots()).toHaveLength(1)
  })

  it('dwa takie same dźwięki w jednej chwili to jeden, tak głośny jak głośniejszy', async () => {
    const ctx = await wake()
    sound.play('klakson', {volume: 0.3})
    sound.play('klakson', {volume: 0.8})
    expect(oneShots()).toHaveLength(1)
    ctx.currentTime += 0.5
    sound.play('klakson')
    expect(oneShots()).toHaveLength(2)
  })

  it('pilnuje limitu głosów', async () => {
    const ctx = await wake()
    for (let round = 0; round < 4; round++) {
      ctx.currentTime += 0.1
      for (const name of Object.keys(SOUNDS) as SoundName[]) sound.play(name)
    }
    expect(oneShots().length).toBeGreaterThan(MAX_VOICES)
    expect(live().length).toBeLessThanOrEqual(MAX_VOICES)
  })

  it('pilnuje limitu pętli i oddaje miejsce najbliższym', async () => {
    await wake()
    sound.listener(0, 0, 0, 20)
    const names = Object.keys(LOOPS) as (keyof typeof LOOPS)[]
    for (let i = 0; i < 60; i++) sound.loop(names[i % names.length]!, {x: i / 2, y: 0})
    await settle(400)
    expect(liveLoops()).toHaveLength(MAX_LOOPS)
    sound.listener(500, 500, 0, 20)
    await settle(400)
    expect(liveLoops()).toHaveLength(0)
  })

  it('trzecia syrena milczy, a muzyka ustępuje, dopóki którąś słychać', async () => {
    await wake()
    sound.listener(0, 0, 0, 20)
    const sirens = [1, 2, 3].map(x => sound.loop('syrena', {x, y: 0}))
    await settle(400)
    expect(liveLoops()).toHaveLength(2)
    const quiet = gains.filter(g => Math.abs(g.gain.value - 10 ** (-8 / 20)) < 0.001)
    expect(quiet).toHaveLength(1)
    for (const s of sirens) s.stop(100)
    await settle(400)
    expect(quiet[0]!.gain.value).toBe(1)
  })

  it('nie gra z daleka', async () => {
    await wake()
    sound.listener(0, 0, 0, 20)
    sound.at('bum', HEARING + 1, 0)
    expect(oneShots()).toHaveLength(0)
    sound.at('bum', 5, 0)
    expect(oneShots()).toHaveLength(1)
  })

  it('przeżywa brak pliku i nie pyta o niego w kółko', async () => {
    missing = url => url.includes('krowa') || url.includes('diesel')
    await wake()
    await settle(1000)
    const before = requested.length
    const loop = sound.loop('diesel')
    for (let i = 0; i < 5; i++) {
      sound.play('krowa')
      await settle(300)
    }
    loop.stop()
    expect(oneShots()).toHaveLength(0)
    expect(requested.length - before).toBeLessThanOrEqual(1)
  })

  it('cichnie w schowanej karcie i wraca po jej pokazaniu', async () => {
    const ctx = await wake()
    sound.play('krowa')
    doc.hidden = true
    doc.dispatchEvent(new Event('visibilitychange'))
    await settle()
    expect(ctx.state).toBe('suspended')
    expect(live()).toHaveLength(0)
    sound.play('krowa')
    expect(live()).toHaveLength(0)
    doc.hidden = false
    doc.dispatchEvent(new Event('visibilitychange'))
    await settle()
    expect(ctx.state).toBe('running')
    ctx.currentTime += 1
    sound.play('krowa')
    expect(live()).toHaveLength(1)
  })
})

describe('muzyka', () => {
  it.each(Object.entries(TUNES))('%s: takty mają równo kroków, a akordy dają się przeczytać', (_, tune) => {
    for (const name of tune.form) expect(tune.sections[name], name).toBeDefined()
    for (const [name, section] of Object.entries(tune.sections)) {
      const bars = section.chords.split('|')
      for (const bar of bars) for (const c of bar.trim().split(/\s+/)) expect(readChord(c).tones.length).toBeGreaterThan(2)
      for (const voice of [section.melody, section.second?.melody]) {
        if (voice === undefined) continue
        const melody = voice.split('|')
        expect(melody.length, name).toBe(bars.length)
        melody.forEach((bar, i) => expect(readBar(bar).steps, `${name}, takt ${i + 1}`).toBe(tune.stepsPerBar))
      }
    }
  })

  it('utwory trwają ponad półtorej minuty i mają miejsca na oddech bez melodii', () => {
    for (const [mood, tune] of Object.entries(TUNES)) {
      expect(roundLength(mood as Mood), mood).toBeGreaterThan(90)
      expect(tune.form.filter(name => tune.sections[name]!.melody === undefined).length, mood).toBeGreaterThan(1)
    }
  })

  it('każda nuta ułożona przez kapelę brzmi: bez ciszy, przesterowania i trzasku na końcu', () => {
    const notes = new Map<string, [Instrument, number]>()
    const drums = new Set<Drum>()
    for (const mood of Object.keys(TUNES) as Mood[]) {
      const composer = new Composer(mood, sequence(3))
      for (let i = 0; i < 160; i++)
        for (const {note, drum} of composer.nextBar()) {
          if (note) notes.set(`${note.instrument}:${note.midi}`, [note.instrument, note.midi])
          if (drum) drums.add(drum)
        }
    }
    const all: [string, Float32Array][] = [
      ...[...notes].map(([id, n]): [string, Float32Array] => [id, noteSamples(...n)]),
      ...[...drums].map((d): [string, Float32Array] => [d, drumSamples(d, 1)])
    ]
    expect(notes.size).toBeGreaterThan(80)
    for (const [id, y] of all) {
      const peak = y.reduce((m, v) => Math.max(m, Math.abs(v)), 0)
      expect(peak, id).toBeGreaterThan(0.5)
      expect(peak, id).toBeLessThanOrEqual(1)
      expect(Math.abs(y.at(-1)!), id).toBeLessThan(0.01)
    }
  })
})
