import {drumSamples, type Instrument, noteSamples, SR} from './instruments.ts'
import {readBar, readChord} from './tunes.ts'

/** Jedyny utwór, jaki zna głośnik z bazaru: osiem taktów na akordeon i stopę, które łączą się w pętlę. Napisany do tej gry. */
const MELODIA =
  'A4 C5 E5 E5 D5 C5 D5/2 | C5 A4 F4 A4 C5/2 A4/2 | G4 C5 E5 E5 D5 E5 C5/2 | D5 B4 G4 B4 D5/2 -/2 | ' +
  'A4 C5 E5 A5 G5 E5 D5 C5 | F5/2 E5 D5 C5/2 A4/2 | B4 D5 G5 F5 E5 D5 B4 D5 | C5/2 B4/2 A4/4'
const AKORDY = 'Am F C G Am F G Am'
/** Ósemka przy 128 uderzeniach na minutę */
const KROK = 60 / 128 / 2
const W_TAKCIE = 8

export function disco(): Float32Array {
  const akordy = AKORDY.split(' ').map(readChord)
  const out = new Float32Array(Math.round(akordy.length * W_TAKCIE * KROK * SR))
  const gotowe = new Map<string, Float32Array>()
  const dodaj = (probki: Float32Array, krok: number, sila: number, ile = probki.length / SR): void => {
    const od = Math.round(krok * KROK * SR)
    const n = Math.min(probki.length, Math.round(ile * SR))
    // Ogon ostatniej nuty przechodzi na początek pętli
    for (let i = 0; i < n; i++) out[(od + i) % out.length]! += probki[i]! * sila * Math.min(1, (n - i) / 900)
  }
  const nuta = (kto: Instrument, midi: number, krok: number, dlugo: number, sila: number): void => {
    const klucz = `${kto}${midi}`
    let probki = gotowe.get(klucz)
    if (!probki) gotowe.set(klucz, (probki = noteSamples(kto, midi)))
    dodaj(probki, krok, sila, dlugo * KROK)
  }
  const [stopa, blacha, klocek] = [drumSamples('stopa', 0), drumSamples('hihat', 1), drumSamples('klocek', 0)]
  MELODIA.split('|').forEach((takt, nr) => {
    const od = nr * W_TAKCIE
    for (const n of readBar(takt).notes) nuta('akordeon', n.midi, od + n.step, n.length * 0.92, 0.42)
    const {root, tones} = akordy[nr]!
    for (let k = 0; k < W_TAKCIE; k += 2) {
      nuta('tuba', 36 + ((root + (k % 4 ? 7 : 0)) % 12), od + k, 1.4, 0.24)
      for (const t of tones) nuta('gitara', 60 + ((root + t) % 12), od + k + 1, 0.8, 0.22)
      dodaj(stopa, od + k, 0.45)
      dodaj(blacha, od + k + 1, 0.26)
      if (k % 4) dodaj(klocek, od + k, 0.2)
    }
  })
  let szczyt = 0
  for (const v of out) szczyt = Math.max(szczyt, Math.abs(v))
  for (let i = 0; i < out.length; i++) out[i]! *= 0.8 / szczyt
  return out
}
