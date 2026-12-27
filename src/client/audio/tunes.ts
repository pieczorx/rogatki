/**
 * Nuty. Wszystkie melodie są napisane do tej gry.
 *
 * Pięć utworów to jedna rodzina: każdy zaczyna się od tego samego motywu co gong przed zapowiedzią na peronie
 * (kwinta w górę, podwyższona czwarta, sekunda i tercja), tylko w innej tonacji, metrum i tempie.
 *
 * Zapis: takty oddziela "|". W akordach odstęp dzieli takt po równo. W melodii każda nuta to nazwa i długość
 * w krokach po ukośniku ("E5/2"), bez ukośnika trwa jeden krok, a "-" to pauza.
 */
import type {Drum, Instrument} from './instruments.ts'

export type Mood = 'start' | 'spacer' | 'budowa' | 'jazda' | 'noc'

export interface Chord {
  /** 0..11 */
  root: number
  bass: number
  tones: number[]
}

/** To, czym akompaniament dopisuje swoje nuty do taktu */
export interface Bar {
  nr: number
  inSection: number
  last: boolean
  /** Część bez melodii: oddech między zwrotkami */
  rest: boolean
  chords: Chord[]
  next: Chord
  random: () => number
  note: (instrument: Instrument, midi: number, step: number, length: number, force: number) => void
  hit: (drum: Drum, step: number, force: number) => void
}

export interface Section {
  chords: string
  /** Bez melodii gra sam akompaniament */
  melody?: string
  /** Kto prowadzi w kolejnych obiegach utworu */
  leads: Instrument[]
  second?: {melody: string; by: Instrument; force: number}
}

export interface Tune {
  /** Ćwierćnuty na minutę */
  tempo: number
  stepsPerBar: number
  stepsPerQuarter: number
  /** 0 = równo, 0.33 = triolowy swing */
  swing: number
  volume: number
  room: number
  lead: number
  sections: Record<string, Section>
  form: string[]
  backing: (bar: Bar) => void
}

const ROOTS: Record<string, number> = {C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11}
const CHORDS: Record<string, number[]> = {
  '': [0, 4, 7],
  m: [0, 3, 7],
  '6': [0, 4, 7, 9],
  m6: [0, 3, 7, 9],
  '7': [0, 4, 7, 10],
  m7: [0, 3, 7, 10],
  dim: [0, 3, 6, 9]
}

function pitchClass(name: string): number {
  const accidental = name[1] === '#' ? 1 : name[1] === 'b' ? -1 : 0
  return (ROOTS[name[0]!]! + accidental + 12) % 12
}

export function readChord(text: string): Chord {
  const [main = '', bass] = text.split('/')
  const root = /^[A-G][#b]?/.exec(main)?.[0]
  const tones = root === undefined ? undefined : CHORDS[main.slice(root.length)]
  if (root === undefined || !tones) throw new Error(`Nieznany akord: ${text}`)
  return {root: pitchClass(root), bass: pitchClass(bass ?? root), tones}
}

export interface Note {
  midi: number
  step: number
  length: number
}

export function readBar(text: string): {notes: Note[]; steps: number} {
  const notes: Note[] = []
  let step = 0
  for (const sign of text.trim().split(/\s+/)) {
    const [tone = '', long] = sign.split('/')
    const length = long === undefined ? 1 : Number(long)
    if (tone !== '-') {
      const m = /^([A-G][#b]?)(\d)$/.exec(tone)
      if (!m) throw new Error(`Nieznana nuta: ${sign}`)
      notes.push({midi: pitchClass(m[1]!) + 12 * (Number(m[2]) + 1), step, length})
    }
    step += length
  }
  return {notes, steps: step}
}

/** Dźwięk o danej klasie, najbliższy w górę od podanego */
const above = (pitch: number, low: number): number => low + ((((pitch - low) % 12) + 12) % 12)

/** Akord w ciasnym układzie, najniższy dźwięk nie niżej niż low */
const voicing = (c: Chord, low: number): number[] => c.tones.map(t => above(c.root + t, low)).toSorted((a, b) => a - b)

const chordAt = (bar: Bar, part: number): Chord => bar.chords[Math.min(bar.chords.length - 1, Math.floor(part * bar.chords.length))]!

/** Bas i kwinta na zmianę, a przed zmianą akordu krok prowadzący */
function twoBeat(bar: Bar, low: number, half: number, force: number): void {
  const a = bar.chords[0]!
  const b = bar.chords.at(-1)!
  bar.note('kontrabas', above(a.bass, low), 0, half * 0.8, force)
  const second = bar.chords.length > 1 ? above(b.bass, low) : above(a.root + 7, low - 5)
  bar.note('kontrabas', second, half, half * 0.6, force * 0.82)
  if (bar.next.bass !== b.bass && bar.random() < 0.45) {
    const goal = above(bar.next.bass, low)
    bar.note('kontrabas', goal + (bar.random() < 0.6 ? -1 : 2), half * 2 - 1, 0.8, force * 0.55)
  }
}

/** Walczyk: bas na raz, akord gitary na dwa i trzy */
function waltz(bar: Bar, force: number): void {
  const c = bar.chords[0]!
  const bass = bar.nr % 2 && bar.chords.length === 1 ? above(c.root + 7, 35) : above(c.bass, 38)
  bar.note('kontrabas', bass, 0, 3, force)
  for (const step of [2, 4]) {
    const v = voicing(chordAt(bar, step / 6), 55).slice(0, 3)
    for (const n of v) bar.note('gitara', n, step, 0.9, force * (step === 2 ? 0.34 : 0.28))
  }
  if (bar.random() < 0.3) bar.note('kontrabas', above(bar.next.bass, 38) - 1, 5, 0.8, force * 0.5)
}

export const TUNES: Record<Mood, Tune> = {
  /** Walczyk na powitanie: akordeon na peronie, zanim ruszy pierwszy pociąg */
  start: {
    tempo: 104,
    stepsPerBar: 6,
    stepsPerQuarter: 2,
    swing: 0.1,
    volume: 0.74,
    room: 0.22,
    lead: 0.6,
    form: ['A', 'A2', 'B', 'A2', 'Z', 'C', 'B', 'A2', 'Z'],
    sections: {
      A: {
        chords: 'G | D/F# | Em | C | G/B | A7 | D7 | D7',
        melody:
          'G4/2 D5/3 C#5 | A4/3 B4 A4/2 | G4/2 B4/3 A4 | E4/4 -/2 | G4/2 D5/3 E5 | C#5/3 D5 E5/2 | D5/2 A4/2 C5/2 | B4 A4 F#4/2 -/2',
        leads: ['akordeon', 'klarnet']
      },
      A2: {
        chords: 'G | D/F# | Em | C | C | G/D | D7 | G',
        melody:
          'G4/2 D5/3 C#5 | A4/3 B4 A4/2 | G4/2 B4/3 D5 | C5/2 E5/2 -/2 | E5/2 G5/3 F#5 | E5/2 D5/2 B4/2 | A4/2 C5/2 F#4/2 | G4/4 -/2',
        leads: ['akordeon', 'akordeon'],
        second: {
          melody: '-/6 | -/4 F#4 G4 | -/6 | -/3 G4 E4/2 | G4/6 | -/2 G4/4 | F#4/4 E4/2 | D4/4 -/2',
          by: 'klarnet',
          force: 0.3
        }
      },
      B: {
        chords: 'Em | B7 | Em | Em | C | G | A7 | D7',
        melody:
          'B4/2 E5/3 F#5 | G5/2 F#5/2 D#5/2 | E5/3 F#5 G5/2 | B5/4 -/2 | A5/2 G5/3 E5 | D5/3 E5 D5 B4 | C#5/2 E5/2 G5/2 | F#5/2 D5/2 -/2',
        leads: ['klarnet', 'akordeon'],
        second: {melody: 'G4/5 - | A4/5 - | B4/5 - | G4/5 - | E4/5 - | G4/5 - | E4/5 - | F#4/4 -/2', by: 'akordeon', force: 0.2}
      },
      C: {
        chords: 'G | D/F# | Em | C | G/B | A7 | D7 | D7',
        melody:
          'B4 D5 G5 D5 B4 D5 | A4 D5 F#5 D5 A4/2 | G4 B4 E5 B4 G5/2 | E5 G5 E5 C5 G4/2 | D5 G5 B5 G5 D5/2 | C#5 E5 G5 E5 A5/2 | F#5 A5 C6 A5 F#5 D5 | C5 A4 F#4/2 -/2',
        leads: ['pizzicato', 'marimba']
      },
      Z: {chords: 'G | C/G | G | D7', leads: ['akordeon']}
    },
    backing(bar) {
      waltz(bar, 0.62)
      bar.hit('miotelka', 2, 0.26)
      bar.hit('miotelka', 4, 0.22)
      if (bar.random() < 0.5) bar.hit('miotelka', 5, 0.12)
      bar.hit('zamiatanie', 0, 0.12)
      if (bar.nr % 2 === 0) bar.hit('tory', 0, bar.rest ? 0.26 : 0.17)
      if (bar.inSection === 0) bar.hit('trojkat', 0, 0.1)
      if (bar.rest) for (const [i, n] of voicing(bar.chords[0]!, 60).entries()) if (i < 3) bar.note('akordeon', n, 0, 4.6, 0.13)
    }
  },

  /** Spacer: klarnet z rękami w kieszeniach */
  spacer: {
    tempo: 98,
    stepsPerBar: 8,
    stepsPerQuarter: 2,
    swing: 0.24,
    volume: 0.7,
    room: 0.18,
    lead: 0.6,
    form: ['A', 'A2', 'B', 'A2', 'Z', 'C', 'B', 'A2', 'Z'],
    sections: {
      A: {
        chords: 'D6 | B7 | Em7 | A7 | D6 | D7/F# | G6 Gm6 | D6 A7',
        melody:
          'D5/2 A5/2 G#5 E5 F#5/2 | -/2 D#5 F#5 A5 F#5 D#5/2 | E5/2 G5/2 F#5 D5 E5/2 | -/2 C#5 E5 G5 E5 C#5/2 | D5/2 A5/2 G#5 E5 F#5/2 | A5 F#5 D5/2 C5/2 -/2 | B4/2 D5/2 Bb4 D5 E5/2 | F#5 E5 D5/2 C#5/2 -/2',
        leads: ['klarnet', 'akordeon']
      },
      A2: {
        chords: 'D6 | B7 | Em7 | A7 | G6 | D6/A | E7 A7 | D6',
        melody:
          'D5/2 A5/2 G#5 E5 F#5/2 | -/2 D#5 F#5 A5 F#5 D#5/2 | E5/2 G5/2 F#5 D5 E5/2 | -/2 C#5 E5 G5 A5 G5/2 | B5/3 A5 G5/2 E5/2 | F#5/3 E5 D5/2 B4/2 | G#4 B4 D5 E5 C#5 B4 A4/2 | D5/3 - -/4',
        leads: ['klarnet', 'klarnet'],
        second: {
          melody: '-/8 | -/8 | -/6 B4 A4 | G4/3 - -/4 | -/2 D5/2 B4/2 G4/2 | A4/3 - -/4 | -/8 | -/4 A4 B4 F#4/2',
          by: 'pizzicato',
          force: 0.4
        }
      },
      B: {
        chords: 'G6 | G#dim | D6/A | B7 | Em7 | A7 | D6 | A7',
        melody:
          'B4/3 D5 G5/2 B5/2 | G#5 F5 D5/2 B4/2 -/2 | F#5/3 E5 D5/2 A4/2 | D#5/2 F#5/2 A5/2 -/2 | G5/3 F#5 E5/2 B4/2 | C#5 E5 G5 A5 G5/2 E5/2 | D5/2 F#5/2 A5/3 - | G5 E5 C#5/2 -/4',
        leads: ['akordeon', 'klarnet']
      },
      C: {
        chords: 'D6 | B7 | Em7 | A7 | D6 | D7/F# | G6 Gm6 | D6 A7',
        melody:
          'F#5 - D5 A4 - B4 D5 - | D#5 - B4 F#4 - A4 B4 - | G5 - E5 B4 - D5 E5 - | E5 - C#5 G4 - A4 C#5 - | F#5 A5 - F#5 D5 - B4/2 | A5 - F#5 C5 - D5 F#5 - | B5/2 G5 E5 Bb5/2 G5 E5 | F#5 D5 A4/2 C#5/2 -/2',
        leads: ['marimba', 'pizzicato']
      },
      Z: {chords: 'D6 | G6 | D6 | A7', leads: ['klarnet']}
    },
    backing(bar) {
      twoBeat(bar, 38, 4, 0.66)
      for (const step of [2, 6]) {
        for (const n of voicing(chordAt(bar, step / 8), 54)) bar.note('gitara', n, step, 0.7, 0.2 + 0.04 * bar.random())
        bar.hit('miotelka', step, 0.3)
      }
      bar.hit('zamiatanie', 0, 0.12)
      bar.hit('zamiatanie', 4, 0.1)
      for (const step of [3, 7]) if (bar.random() < 0.7) bar.hit('miotelka', step, 0.13)
      if (bar.nr % 2 === 0) bar.hit('tory', 0, bar.rest ? 0.26 : 0.16)
      if (bar.nr % 8 === 3) bar.hit('klocekNiski', 5, 0.12)
      if (bar.rest && bar.inSection % 2) for (const [i, n] of voicing(bar.chords[0]!, 66).entries()) bar.note('pizzicato', n, i, 0.8, 0.26)
    }
  },

  /** Budowa: marimba dłubie, klocek przybija, a akordeon pogwizduje przy robocie */
  budowa: {
    tempo: 100,
    stepsPerBar: 8,
    stepsPerQuarter: 2,
    swing: 0.08,
    volume: 0.78,
    room: 0.16,
    lead: 0.54,
    form: ['A', 'A2', 'B', 'A2', 'C', 'Z', 'B', 'A2', 'Z'],
    sections: {
      A: {
        chords: 'Em | Em | Am6 | B7 | Em | C | D | G',
        melody:
          'E4 G4 B4 - A#4 F#4 G4 - | -/2 E5 B4 G4/2 -/2 | A4 C5 E5 - D#5 B4 C5 - | -/2 A5 F#5 D#5/2 -/2 | E5 G5 B5 - A#5 F#5 G5 - | -/2 E5 G5 C6/2 -/2 | A5 F#5 D5 - E5 F#5 A5 - | G5/2 D5/2 B4/2 -/2',
        leads: ['marimba', 'pizzicato']
      },
      A2: {
        chords: 'Em | Em | Am6 | B7 | Am | Em | F#7 B7 | Em',
        melody:
          'E4 G4 B4 - A#4 F#4 G4 - | -/2 E5 G5 B4/2 -/2 | A4 C5 E5 - D#5 B4 C5 - | -/2 F#5 A5 B4/2 -/2 | C5 E5 A5 - G5 E5 C5 - | B4 E5 G5 - F#5 E5 B4 - | A#4 C#5 E5 C#5 D#5 F#5 A5 F#5 | E5/2 B4 G4 E4/2 -/2',
        leads: ['marimba', 'marimba'],
        second: {
          melody: '-/8 | -/6 G4 A4 | -/8 | -/6 B4 A4 | E4/4 C4/4 | G4/4 E4/4 | -/8 | -/4 G4 F#4 E4/2',
          by: 'klarnet',
          force: 0.26
        }
      },
      B: {
        chords: 'G | D/F# | C/E | G/D | C | G/B | Am7 D7 | G B7',
        melody:
          'D5/2 B4 D5 G5/2 -/2 | F#5/2 D5 F#5 A5/2 -/2 | G5/2 E5 G5 C6/2 -/2 | B5 G5 D5/2 -/4 | E5/2 G5 E5 C5/2 E5/2 | D5/2 G5 D5 B4/2 D5/2 | C5 E5 G5 E5 F#5 A5 C6 A5 | G5/2 D5/2 D#5/2 F#5/2',
        leads: ['akordeon', 'klarnet']
      },
      C: {
        chords: 'Em | C | G | D | Em | C | Am6 | B7',
        melody:
          '-/2 B5/2 A#5/2 B5/2 | -/2 G5/2 -/4 | -/2 D5/2 C#5/2 D5/2 | -/2 A5/2 -/4 | -/2 G5/2 F#5/2 E5/2 | -/2 C5/2 -/4 | -/2 E5/2 F#5/2 A5/2 | -/2 D#5/2 -/4',
        leads: ['dzwonki', 'pizzicato']
      },
      Z: {chords: 'Em | C | Em | B7', leads: ['marimba']}
    },
    backing(bar) {
      twoBeat(bar, 40, 4, 0.58)
      const c = bar.chords[0]!
      const d = bar.chords.at(-1)!
      const pattern = bar.nr % 2 ? [1, 3, 5, 6] : [1, 2, 5, 7]
      for (const [i, step] of pattern.entries()) {
        const v = voicing(step < 4 ? c : d, 57)
        bar.note('pizzicato', v[i % 3]!, step, 0.8, 0.2 + 0.06 * bar.random())
      }
      // Młotek: raz mocniej, dwa razy słabiej, i chwila na obejrzenie roboty
      bar.hit('klocekNiski', 0, 0.17)
      if (bar.nr % 2) {
        bar.hit('klocek', 4, 0.15)
        bar.hit('klocek', 5, 0.09)
      }
      for (const step of [2, 6]) bar.hit('miotelka', step, 0.2)
      if (bar.nr % 4 === 0) bar.hit('tory', 0, 0.2)
      if (bar.rest) for (const n of voicing(c, 60).slice(0, 3)) bar.note('akordeon', n, 4, 2.6, 0.12)
    }
  },

  /** Jazda: spokojna polka w rytmie kół na złączach szyn */
  jazda: {
    tempo: 104,
    stepsPerBar: 8,
    stepsPerQuarter: 4,
    swing: 0.06,
    volume: 0.62,
    room: 0.12,
    lead: 0.56,
    form: ['A', 'A2', 'B', 'A2', 'Z', 'T', 'T2', 'Z', 'B', 'A2', 'Z'],
    sections: {
      A: {
        chords: 'D | D | A7 | A7 | A7 | A7 | D | D',
        melody:
          'D5 A5 G#5 A5 F#5/2 D5/2 | F#5 A5 D6/2 A5/2 -/2 | C#5 G5 F#5 G5 E5/2 C#5/2 | E5 G5 C#6/2 A5/2 -/2 | B5 A5 G5 F#5 E5 F#5 G5/2 | A5 G5 F#5 E5 C#5/2 A4/2 | D5 F#5 A5 F#5 B5 A5 F#5 D5 | A5/2 F#5/2 D5/2 -/2',
        leads: ['akordeon', 'klarnet']
      },
      A2: {
        chords: 'D | D | A7 | A7 | G | D/A | A7 | D',
        melody:
          'D5 A5 G#5 A5 F#5/2 D5/2 | F#5 A5 D6/2 A5/2 -/2 | C#5 G5 F#5 G5 E5/2 C#5/2 | E5 G5 C#6/2 A5/2 -/2 | B5/2 G5 B5 D6/2 B5/2 | A5/2 F#5 A5 D5/2 F#5/2 | E5 G5 F#5 E5 C#5 E5 A5 G5 | F#5/2 D5/2 D5/2 -/2',
        leads: ['akordeon', 'akordeon'],
        second: {
          melody:
            '-/4 F#4/2 A4/2 | -/4 A4/2 F#4/2 | -/4 G4/2 E4/2 | -/4 E4/2 G4/2 | G4/4 B4/4 | A4/4 F#4/4 | G4/4 E4/4 | A4/2 F#4/2 F#4/2 -/2',
          by: 'klarnet',
          force: 0.28
        }
      },
      B: {
        chords: 'Bm | Bm | F#7 | F#7 | Em | Bm | G | A7',
        melody:
          'B4/2 D5 F#5 B5/2 F#5/2 | A5 G5 F#5 E5 D5/4 | C#5/2 E5 F#5 A#5/2 F#5/2 | G5 F#5 E5 D5 C#5/4 | E5/2 G5 B5 G5/2 E5/2 | D5/2 F#5 B5 F#5/2 D5/2 | G5/3 F#5 E5/2 D5/2 | C#5/2 E5/2 A5/2 -/2',
        leads: ['klarnet', 'akordeon']
      },
      // Trio: subdominanta, melodia zwalnia i patrzy przez okno
      T: {
        chords: 'G | G | D7 | D7 | D7 | D7 | G | G',
        melody:
          'B5/3 A5 G5/2 D5/2 | B4/2 D5/2 G5/4 | F#5/3 G5 A5/2 C6/2 | B5/2 A5/2 F#5/4 | E5/3 F#5 A5/2 F#5/2 | D5/2 F#5/2 C5/4 | B4 D5 G5 B5 A5/2 F#5/2 | G5/4 -/4',
        leads: ['marimba', 'pizzicato']
      },
      T2: {
        chords: 'G | G | D7 | D7 | C | G/D | D7 | G',
        melody:
          'B5/3 A5 G5/2 D5/2 | B4/2 D5/2 G5/4 | F#5/3 G5 A5/2 C6/2 | B5/2 A5/2 F#5/4 | E5/2 G5 E5 C5/2 E5/2 | D5/2 B4/2 G5/4 | F#5 A5 C6 A5 F#5 E5 D5 C5 | B4/2 D5/2 G4/2 -/2',
        leads: ['akordeon', 'klarnet'],
        second: {
          melody: 'D5/4 B4/4 | G4/4 B4/4 | C5/4 A4/4 | C5/4 A4/4 | G4/4 E4/4 | B4/4 D4/4 | C5/4 A4/4 | G4/4 -/4',
          by: 'marimba',
          force: 0.26
        }
      },
      Z: {chords: 'D | G/D | D | A7 | D | G/D | D | A7', leads: ['akordeon']}
    },
    backing(bar) {
      twoBeat(bar, 38, 4, 0.5)
      if (!bar.rest) bar.note('tuba', above(bar.chords[0]!.bass, 38), 0, 1.6, 0.26)
      for (const step of [2, 6])
        for (const n of voicing(chordAt(bar, step / 8), 57).slice(0, 3)) bar.note('gitara', n, step, 0.8, 0.24 + 0.04 * bar.random())
      // Koła: ta-tam, ta-tam. Tu są głośniej niż w innych utworach, bo to one prowadzą
      bar.hit('tory', 0, 0.3)
      bar.hit('tory', 4, 0.22)
      for (let step = 0; step < 8; step++)
        if (step % 2 === 0 || bar.random() < 0.6) bar.hit('miotelka', step, step % 4 === 2 ? 0.28 : step % 2 ? 0.08 : 0.13)
      if (bar.last && !bar.rest) for (const step of [5, 6, 6.5, 7]) bar.hit('miotelka', step, 0.1 + 0.02 * step)
      if (bar.rest && bar.inSection % 4 === 3) for (const [i, n] of voicing(bar.chords[0]!, 69).entries()) bar.note('dzwonki', n, 2 * i, 2, 0.12)
    }
  },

  /** Noc: powolny kujawiak, klarnet przy ostatnim oświetlonym oknie */
  noc: {
    tempo: 76,
    stepsPerBar: 6,
    stepsPerQuarter: 2,
    swing: 0.12,
    volume: 0.78,
    room: 0.42,
    lead: 0.5,
    form: ['A', 'A2', 'Z', 'B', 'A2', 'Z', 'C', 'Z'],
    sections: {
      A: {
        chords: 'Em | Am6 | D7 | G | C | Am6 | B7 | Em',
        melody:
          'E4/2 B4/3 A#4 | F#4/2 A4/4 | F#4/2 C5/3 B4 | G4/2 B4/4 | E5/3 D5 C5/2 | B4 A4 F#4/4 | B4/2 D#5/3 C#5 | B4/2 E5/3 -',
        leads: ['klarnet', 'akordeon']
      },
      A2: {
        chords: 'Em | Am6 | D7 | G | C | Am6 | B7 | Em',
        melody:
          'E4/2 B4/3 A#4 | F#4/2 A4/3 C5 | B4/2 A4/3 F#4 | G4/4 -/2 | E5/3 D5 C5 B4 | A4/2 F#4/4 | A4/2 G4 F#4 D#4/2 | E4/4 -/2',
        leads: ['klarnet', 'klarnet'],
        second: {melody: '-/6 | -/6 | -/6 | -/2 D5/2 B4/2 | -/6 | -/6 | -/6 | -/2 G5/2 B4/2', by: 'dzwonki', force: 0.2}
      },
      B: {
        chords: 'G | D/F# | Em | Bm | C | G/B | Am7 | B7',
        melody:
          'D5/2 G5/3 F#5 | E5/2 D5/4 | B4/2 E5/3 D5 | C#5/2 B4/4 | C5/2 E5/3 G5 | F#5/2 D5/4 | E5/2 C5/3 A4 | B4/4 -/2',
        leads: ['akordeon', 'klarnet']
      },
      C: {
        chords: 'Em | Am6 | D7 | G | C | Am6 | B7 | Em',
        melody: 'B5/2 -/4 | F#5/2 A5/2 -/2 | C6/2 -/4 | B5/2 G5/2 -/2 | E5/2 G5/2 -/2 | F#5/2 -/4 | A5/2 F#5/2 D#5/2 | E5/2 -/4',
        leads: ['dzwonki', 'marimba']
      },
      Z: {chords: 'Em | C | Em | B7', leads: ['klarnet']}
    },
    backing(bar) {
      const c = bar.chords[0]!
      bar.note('kontrabas', above(c.bass, 36), 0, 4, 0.5)
      const v = voicing(c, 55)
      for (const [i, step] of [2, 3, 4].entries()) if (i < 2 || bar.random() < 0.6) bar.note('gitara', v[i % v.length]!, step, 1.6, 0.2)
      bar.hit('zamiatanie', 0, 0.09)
      if (bar.nr % 2) bar.hit('zamiatanie', 3, 0.07)
      // Daleki nocny towarowy
      if (bar.nr % 4 === 0) bar.hit('tory', 0, 0.1)
      if (bar.rest) for (const n of v.slice(0, 3)) bar.note('akordeon', n, 0, 3.8, 0.09)
    }
  }
}
