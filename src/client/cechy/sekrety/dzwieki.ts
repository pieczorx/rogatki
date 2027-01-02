import {type Instrument, noteSamples, SR} from '../../audio/instruments.ts'

/** Dźwięki, których potrzebują tylko easter eggi. Liczy je przeglądarka, więc nie ma na nie plików. */

const {sin, PI, abs, exp, floor, min, max} = Math

/** Nuty [instrument, wysokość, kiedy, jak długo, jak głośno], czas w sekundach */
type Nuta = readonly [Instrument, number, number, number, number]

function zagraj(nuty: readonly Nuta[], sekund: number): Float32Array {
  const out = new Float32Array(floor(sekund * SR))
  const gotowe = new Map<string, Float32Array>()
  for (const [kto, midi, kiedy, dlugo, sila] of nuty) {
    const klucz = `${kto}${midi}`
    let probki = gotowe.get(klucz)
    if (!probki) gotowe.set(klucz, (probki = noteSamples(kto, midi)))
    const od = floor(kiedy * SR)
    const n = min(probki.length, floor(dlugo * SR), out.length - od)
    for (let i = 0; i < n; i++) out[od + i]! += probki[i]! * sila * min(1, (n - i) / 1500)
  }
  return rowno(out)
}

/** Najgłośniejsze miejsce ma zawsze tę samą głośność */
function rowno(out: Float32Array): Float32Array {
  let szczyt = 0.001
  for (const v of out) szczyt = max(szczyt, abs(v))
  for (let i = 0; i < out.length; i++) out[i]! *= 0.8 / szczyt
  return out
}

/** Cztery akordy na ognisko: rozłożone od basu w górę, po osiem ósemek */
export function gitara(): Float32Array {
  const AKORDY = [
    [45, 57, 60, 64],
    [41, 53, 57, 60],
    [48, 55, 60, 64],
    [43, 55, 59, 62]
  ] as const
  const KROK = 0.25
  const nuty: Nuta[] = []
  AKORDY.forEach((a, t) => {
    ;[0, 1, 2, 3, 2, 3, 1, 2].forEach((k, i) => nuty.push(['gitara', a[k]!, (t * 8 + i) * KROK, 1.4, i ? 0.4 : 0.6]))
  })
  return zagraj(nuty, 8.6)
}

/** Kapela gra do końca, choćby nie wiem co: walc na klarnet, akordeon i kontrabas */
export function orkiestra(): Float32Array {
  const MELODIA = [67, 71, 74, 79, 78, 76, 74, 71, 69, 72, 76, 74, 71, 67, 69, 66, 67, 67] as const
  const DLUGO = [1, 1, 1, 2, 1, 1, 1, 1, 2, 1, 1, 1, 1, 1, 1, 2, 2, 1] as const
  const KROK = 0.36
  const nuty: Nuta[] = []
  let t = 0
  MELODIA.forEach((m, i) => {
    nuty.push(['klarnet', m, t * KROK, DLUGO[i]! * KROK * 0.95, 0.42])
    t += DLUGO[i]!
  })
  for (let takt = 0; takt * 3 < t; takt++) {
    const bas = [43, 43, 48, 43, 45, 38, 43, 43][takt % 8]!
    nuty.push(['kontrabas', bas, takt * 3 * KROK, KROK, 0.4])
    for (const k of [1, 2]) for (const d of [12, 16, 19]) nuty.push(['akordeon', bas + d, (takt * 3 + k) * KROK, KROK * 0.5, 0.14])
  }
  return zagraj(nuty, t * KROK + 0.4)
}

/** Kropla w pusty garnek */
export function garnek(): Float32Array {
  const out = new Float32Array(floor(0.5 * SR))
  for (let i = 0; i < out.length; i++) {
    const t = i / SR
    out[i] =
      sin(t * 1320 * PI * 2) * exp(-t * 11) + sin(t * 2893 * PI * 2) * 0.6 * exp(-t * 17) + sin(t * 4410 * PI * 2) * 0.35 * exp(-t * 26)
  }
  return rowno(out)
}

/** Bęben talerza obcych: coś między piłą a theremin */
export function ufo(): Float32Array {
  const out = new Float32Array(floor(7 * SR))
  let faza = 0
  for (let i = 0; i < out.length; i++) {
    const t = i / SR
    faza += (330 + sin(t * 5.2) * 70 + sin(t * 0.9) * 90) / SR
    out[i] = (sin(faza * PI * 2) + sin(faza * PI * 4) * 0.25) * min(1, t * 1.5) * min(1, (7 - t) * 1.2) * (0.75 + sin(t * 23) * 0.25)
  }
  return rowno(out)
}

/** Dzwonki u sań: równy, szybki bieg */
export function dzwoneczki(): Float32Array {
  const out = new Float32Array(floor(2 * SR))
  for (let k = 0; k < 16; k++) {
    const od = floor(k * 0.125 * SR)
    const sila = k % 2 ? 0.5 : 1
    const ton = 3100 + (k % 4) * 190
    for (let i = 0; i < 0.28 * SR && od + i < out.length; i++) {
      const t = i / SR
      out[od + i]! +=
        (sin(t * ton * PI * 2) + sin(t * ton * 1.51 * PI * 2) * 0.6 + sin(t * ton * 2.17 * PI * 2) * 0.3) * exp(-t * 19) * sila
    }
  }
  return rowno(out)
}
