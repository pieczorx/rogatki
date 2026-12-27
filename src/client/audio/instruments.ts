import {sequence} from '../../shared/random.ts'

/**
 * Instrumenty dworcowej kapeli. Każdy dźwięk liczymy raz jako zwykłe próbki, a sekwencer (music.ts) tylko je
 * odtwarza. Czyste funkcje bez WebAudio, więc działają też w testach.
 */
export const SR = 44100

export type Instrument =
  | 'kontrabas'
  | 'tuba'
  | 'pizzicato'
  | 'gitara'
  | 'marimba'
  | 'dzwonki'
  | 'akordeon'
  | 'klarnet'

export type Drum =
  | 'miotelka'
  | 'zamiatanie'
  | 'hihat'
  | 'stopa'
  | 'klocek'
  | 'klocekNiski'
  | 'talerz'
  | 'tory'
  | 'trojkat'

export const toHz = (midi: number): number => 440 * 2 ** ((midi - 69) / 12)

const TAU = Math.PI * 2

function fadeEnd(y: Float32Array, seconds = 0.03): Float32Array {
  const n = Math.min(y.length, Math.round(seconds * SR))
  for (let i = 0; i < n; i++) y[y.length - 1 - i]! *= i / n
  return y
}

function toPeak(y: Float32Array, peak = 0.9): Float32Array {
  let max = 1e-9
  for (const v of y) max = Math.max(max, Math.abs(v))
  const g = peak / max
  for (let i = 0; i < y.length; i++) y[i]! *= g
  return y
}

/** Filtr dwubiegunowy: pasmo wokół f, im większe q, tym węższe */
function band(x: Float32Array, f: number, q: number): Float32Array {
  const w = (TAU * Math.min(f, SR * 0.45)) / SR
  const alfa = Math.sin(w) / (2 * q)
  const a0 = 1 + alfa
  const b0 = alfa / a0
  const a1 = (-2 * Math.cos(w)) / a0
  const a2 = (1 - alfa) / a0
  const y = new Float32Array(x.length)
  let x1 = 0
  let x2 = 0
  let y1 = 0
  let y2 = 0
  for (let i = 0; i < x.length; i++) {
    const v = x[i]!
    const o = b0 * (v - x2) - a1 * y1 - a2 * y2
    x2 = x1
    x1 = v
    y2 = y1
    y1 = o
    y[i] = o
  }
  return y
}

function low(x: Float32Array, f: number): Float32Array {
  const a = 1 - Math.exp((-TAU * f) / SR)
  let s = 0
  for (let i = 0; i < x.length; i++) {
    s += a * (x[i]! - s)
    x[i] = s
  }
  return x
}

function high(x: Float32Array, f: number): Float32Array {
  const copy = low(x.slice(), f)
  for (let i = 0; i < x.length; i++) x[i]! -= copy[i]!
  return x
}

function noise(seconds: number, random: () => number): Float32Array {
  const y = new Float32Array(Math.round(seconds * SR))
  for (let i = 0; i < y.length; i++) y[i] = random() * 2 - 1
  return y
}

interface StringShape {
  /** czas wybrzmiewania w sekundach */
  t60: number
  /** 0..1, ile góry ma szarpnięcie */
  bright: number
  /** 0..0.5, jak szybko struna traci górę */
  damping: number
  /** gdzie szarpiemy: ułamek długości struny */
  spot: number
  /** pudło rezonansowe: częstotliwości i siła */
  body: [number, number][]
  knock: number
}

/** Szarpana struna (Karplus-Strong) z pudłem rezonansowym */
function pluck(midi: number, o: StringShape, random: () => number): Float32Array {
  const f = toHz(midi)
  const n = Math.round((o.t60 * 1.05 + 0.05) * SR)
  const period = SR / f - o.damping
  const whole = Math.floor(period - 0.2)
  const rest = period - whole
  const ap = (1 - rest) / (1 + rest)
  const line = new Float32Array(whole + 1)
  const spark = low(noise((whole + 1) / SR, random), 600 + o.bright * 9000)
  const comb = Math.max(1, Math.round(whole * o.spot))
  for (let i = 0; i <= whole; i++) line[i] = spark[i]! - (i >= comb ? spark[i - comb]! : 0)
  const loss = 10 ** (-3 / (f * o.t60))
  const y = new Float32Array(n)
  let p = 0
  let last = 0
  let apIn = 0
  let apOut = 0
  for (let i = 0; i < n; i++) {
    const v = line[p]!
    y[i] = v
    const mean = loss * ((1 - o.damping) * v + o.damping * last)
    last = v
    apOut = ap * (mean - apOut) + apIn
    apIn = mean
    line[p] = apOut
    p = p === whole - 1 ? 0 : p + 1
  }
  const dry = y.slice()
  for (const [hz, force] of o.body) {
    const r = band(dry, hz, 4)
    for (let i = 0; i < n; i++) y[i]! += r[i]! * force
  }
  const knock = band(noise(0.03, random), 900, 1)
  for (let i = 0; i < knock.length; i++) y[i]! += knock[i]! * o.knock * (1 - i / knock.length) ** 2
  const attack = Math.round(0.0015 * SR)
  for (let i = 0; i < attack; i++) y[i]! *= i / attack
  return fadeEnd(toPeak(y), 0.08)
}

/** Sztabka albo dzwonek: kilka gasnących tonów i stuk pałki. tony = [krotność, siła, czas gaśnięcia] */
function bar(midi: number, tones: [number, number, number][], knock: number, random: () => number): Float32Array {
  const f = toHz(midi)
  const scale = (440 / f) ** 0.5
  const n = Math.round(Math.min(2.6, Math.max(...tones.map(t => t[2])) * scale * 1.3 + 0.05) * SR)
  const y = new Float32Array(n)
  for (const [ratio, force, time] of tones) {
    const w = (TAU * f * ratio) / SR
    if (w > Math.PI * 0.9) continue
    const g = 10 ** (-3 / (time * scale * SR))
    let e = force
    for (let i = 0; i < n; i++) {
      y[i]! += Math.sin(w * i) * e
      e *= g
    }
  }
  const tick = band(noise(0.012, random), Math.min(5000, f * 4), 0.8)
  for (let i = 0; i < tick.length; i++) y[i]! += tick[i]! * knock * (1 - i / tick.length)
  for (let i = 0; i < 30; i++) y[i]! *= i / 30
  return fadeEnd(toPeak(y), 0.05)
}

const TABLE = 2048
const SINE = Float32Array.from({length: TABLE}, (_, i) => Math.sin((TAU * i) / TABLE))

/** Jeden okres fali z podanych harmonicznych, bez aliasów */
function wave(f: number, force: (k: number) => number): Float32Array {
  const t = new Float32Array(TABLE + 1)
  const count = Math.min(40, Math.floor((SR * 0.42) / f))
  for (let k = 1; k <= count; k++) {
    const a = force(k)
    if (a === 0) continue
    let at = Math.round((k * k * 0.7 * TABLE) / TAU) % TABLE
    for (let i = 0; i < TABLE; i++) {
      t[i]! += a * SINE[at]!
      at = (at + k) & (TABLE - 1)
    }
  }
  t[TABLE] = t[0]!
  return t
}

interface ReedShape {
  /** ile sekund liczymy: dłużej żadna nuta nie trwa */
  length: number
  /** odstrojenie kolejnych stroików w centach */
  detune: number[]
  dark: (k: number, f: number) => number
  open: (k: number, f: number) => number
  /** po ilu sekundach barwa się otwiera */
  opening: number
  vibrato: number
  breath: number
  attack: number
  /** Drugi komplet stroików oktawę niżej: 0 = brak */
  low?: number
  /** Stuk klawisza i klapy */
  click?: number
}

/** Dźwięk podtrzymywany: stroik albo ustnik, z drżeniem i otwierającą się barwą. Wybrzmienie robi sekwencer */
function reed(midi: number, o: ReedShape, random: () => number): Float32Array {
  const f = toHz(midi)
  const n = Math.round(o.length * SR)
  const dark = wave(f, k => o.dark(k, f * k))
  const open = wave(f, k => o.open(k, f * k))
  const y = new Float32Array(n)
  const wobble = 5.2 + random() * 0.6
  const sets = o.detune.map(cents => ({tune: 2 ** (cents / 1200), force: 1 / o.detune.length}))
  if (o.low) sets.push({tune: 0.5 * 2 ** (-3 / 1200), force: o.low})
  for (const {tune, force} of sets) {
    const base = (f * tune * TABLE) / SR
    let phase = random() * TABLE
    // Drżenie i barwa zmieniają się wolno, więc liczymy je raz na 64 próbki
    for (let from = 0; from < n; from += 64) {
      const t = from / SR
      const enter = Math.min(1, Math.max(0, (t - 0.18) / 0.35))
      const step = base * (1 + o.vibrato * enter * Math.sin(TAU * wobble * t))
      const colour = Math.min(1, t / o.opening) * (1 - 0.25 * Math.min(1, t))
      const end = Math.min(n, from + 64)
      for (let i = from; i < end; i++) {
        phase += step
        if (phase >= TABLE) phase -= TABLE
        const j = phase | 0
        const u = phase - j
        const d = dark[j]! + (dark[j + 1]! - dark[j]!) * u
        y[i]! += force * (d + (open[j]! + (open[j + 1]! - open[j]!) * u - d) * colour)
      }
    }
  }
  const air = band(noise(o.length, random), Math.min(6000, f * 3), 0.7)
  const attack = o.attack * SR
  for (let i = 0; i < n; i++) y[i] = (y[i]! + air[i]! * o.breath) * Math.min(1, i / attack)
  if (o.click) {
    const tick = band(noise(0.02, random), 1700, 0.9)
    for (let i = 0; i < tick.length; i++) y[i]! += tick[i]! * o.click * (1 - i / tick.length) ** 2
  }
  return fadeEnd(toPeak(y), 0.1)
}

/** Górka w widmie wokół podanej częstotliwości: rezonans pudła albo czary głosowej */
const formant = (hz: number, centre: number, width: number): number => Math.exp(-(((hz - centre) / width) ** 2))

const TUNED: Record<Instrument, (midi: number, random: () => number) => Float32Array> = {
  kontrabas: (m, random) =>
    pluck(
      m,
      {
        t60: 1.5,
        bright: 0.12,
        damping: 0.42,
        spot: 0.32,
        body: [
          [95, 0.8],
          [190, 0.5],
          [420, 0.25]
        ],
        knock: 0.12
      },
      random
    ),
  pizzicato: (m, random) =>
    pluck(
      m,
      {
        t60: m > 72 ? 0.42 : 0.65,
        bright: 0.4,
        damping: 0.38,
        spot: 0.22,
        body: [
          [290, 0.9],
          [480, 0.7],
          [1100, 0.3]
        ],
        knock: 0.2
      },
      random
    ),
  gitara: (m, random) =>
    pluck(
      m,
      {
        t60: 0.28,
        bright: 0.45,
        damping: 0.35,
        spot: 0.18,
        body: [
          [210, 0.7],
          [420, 0.4]
        ],
        knock: 0.25
      },
      random
    ),
  marimba: (m, random) =>
    bar(
      m,
      [
        [1, 1, 0.75],
        [3.98, 0.22, 0.18],
        [10.2, 0.05, 0.06]
      ],
      0.12,
      random
    ),
  dzwonki: (m, random) =>
    bar(
      m,
      [
        [1, 1, 1.5],
        [2.76, 0.35, 0.8],
        [5.4, 0.18, 0.35],
        [8.9, 0.06, 0.15]
      ],
      0.15,
      random
    ),
  akordeon: (m, random) =>
    reed(
      m,
      {
        length: 2.2,
        detune: [-9, 0, 10],
        dark: (k, hz) => k ** -1.1 * (0.5 + formant(hz, 1200, 900)),
        open: (k, hz) => k ** -0.85 * (0.4 + formant(hz, 2200, 1500)) * (hz < 8000 ? 1 : 0.15),
        opening: 0.05,
        vibrato: 0.0008,
        breath: 0.02,
        attack: 0.016,
        low: 0.3,
        click: 0.25
      },
      random
    ),
  klarnet: (m, random) =>
    reed(
      m,
      {
        length: 2.2,
        detune: [0],
        dark: k => (k % 2 ? k ** -1.3 : 0.06 / k),
        open: (k, hz) => (k % 2 ? k ** -1 : 0.16 / k) * (hz < 5000 ? 1 : 0.3),
        opening: 0.07,
        vibrato: 0.0025,
        breath: 0.04,
        attack: 0.018
      },
      random
    ),
  tuba: (m, random) =>
    reed(
      m,
      {
        length: 0.9,
        detune: [0],
        dark: k => k ** -1.7,
        open: (k, hz) => k ** -1 * Math.exp(-hz / 700),
        opening: 0.05,
        vibrato: 0,
        breath: 0.03,
        attack: 0.018
      },
      random
    ),
}

function strike(
  seconds: number,
  shape: (t: number) => number,
  random: () => number,
  colour: (x: Float32Array) => Float32Array
): Float32Array {
  const y = colour(noise(seconds, random))
  for (let i = 0; i < y.length; i++) y[i]! *= shape(i / SR)
  return fadeEnd(toPeak(y), 0.01)
}

function addTone(y: Float32Array, tone: (t: number) => number): Float32Array {
  for (let i = 0; i < y.length; i++) y[i]! += tone(i / SR)
  return fadeEnd(toPeak(y), 0.01)
}

const decay = (t: number, time: number): number => 10 ** ((-3 * t) / time)

const DRUMS: Record<Drum, (random: () => number) => Float32Array> = {
  miotelka: random =>
    strike(
      0.16,
      t => Math.min(1, t / 0.006) * decay(t, 0.15),
      random,
      x => high(low(x, 5500), 900)
    ),
  zamiatanie: random =>
    strike(
      0.4,
      t => Math.sin(Math.min(1, t / 0.38) * Math.PI) ** 1.5,
      random,
      x => band(x, 3600, 0.8)
    ),
  hihat: random =>
    strike(
      0.07,
      t => decay(t, 0.06),
      random,
      x => high(high(x, 7000), 6000)
    ),
  stopa: () =>
    addTone(
      new Float32Array(Math.round(0.24 * SR)),
      t => Math.sin(TAU * (52 * t + 1.6 * (1 - Math.exp(-t * 38)))) * decay(t, 0.24) * Math.min(1, t / 0.002)
    ),
  klocek: () =>
    addTone(new Float32Array(Math.round(0.08 * SR)), t => decay(t, 0.06) * (Math.sin(TAU * 1180 * t) + 0.5 * Math.sin(TAU * 1730 * t))),
  klocekNiski: () =>
    addTone(new Float32Array(Math.round(0.1 * SR)), t => decay(t, 0.08) * (Math.sin(TAU * 760 * t) + 0.5 * Math.sin(TAU * 1190 * t))),
  talerz: random =>
    addTone(
      strike(
        1.7,
        t => decay(t, 1.6) * (0.4 + 0.6 * decay(t, 0.3)),
        random,
        x => high(x, 4200)
      ),
      t => {
        let s = 0
        for (const f of [3170, 4230, 5410, 6720]) s += Math.sin(TAU * f * t)
        return 0.05 * s * decay(t, 1.1)
      }
    ),
  // "ta-tam" kół na złączu szyn
  tory: random => {
    const once = strike(
      0.05,
      t => decay(t, 0.045),
      random,
      x => band(x, 420, 1.2)
    )
    const y = new Float32Array(Math.round(0.16 * SR))
    once.forEach((v, i) => {
      y[i]! += v
      y[i + Math.round(0.075 * SR)]! += v * 0.75
    })
    return y
  },
  trojkat: random =>
    bar(
      98,
      [
        [1, 1, 1.4],
        [2.41, 0.7, 1.1],
        [3.83, 0.4, 0.8]
      ],
      0.1,
      random
    )
}

export const noteSamples = (instrument: Instrument, midi: number): Float32Array =>
  TUNED[instrument](midi, sequence(midi * 977 + instrument.length * 31))

/** Bęben ma 4 wersje, żeby dwa uderzenia obok siebie nie były identyczne */
export const drumSamples = (drum: Drum, version: number): Float32Array => DRUMS[drum](sequence(drum.length * 7919 + (version & 3)))

/** Pogłos małej sali: gasnący szum, osobno dla lewej i prawej strony */
export function roomSamples(seconds: number, side: 0 | 1): Float32Array {
  const y = low(noise(seconds, sequence(41 + side)), 3800)
  for (let i = 0; i < y.length; i++) y[i]! *= decay(i / SR, seconds * 0.95) * Math.min(1, i / (0.004 * SR))
  let energy = 0
  for (const v of y) energy += v * v
  const g = 1 / Math.sqrt(energy)
  for (let i = 0; i < y.length; i++) y[i]! *= g
  return y
}
