import {Shape, type Vec} from '../../render/kit.ts'
import {letters, wall} from '../../render/models/miasto/klocki.ts'

/** Modele, których potrzebują tylko easter eggi. Przód patrzy w +Z, a to, co jedzie, w +X. */

const {sin, cos, PI, abs, max, min, sqrt} = Math
const KOSC = '#efe6d0'
const KOSC_CIEN = '#cdbf9f'

// --- Budynki ---

/** Świecący grzyb: kapelusz jak lampka, kropki jeszcze jaśniejsze */
export function grzyb(v: number): Shape {
  const s = new Shape()
  const [kapelusz, kropka] = (
    [
      ['#5fe04a', '#e2ffb8'],
      ['#46d8b0', '#d4fff0'],
      ['#b4e83a', '#fbffc8']
    ] as const
  )[v]!
  const jeden = (x: number, z: number, k: number): void => {
    s.look({neon: 0.35, season: 'czysty'})
    s.lathe(
      x,
      0,
      z,
      [
        [0.03 * k, 0],
        [0.022 * k, 0.09 * k],
        [0.02 * k, 0.13 * k]
      ],
      '#d9f2c0',
      7
    )
    s.look({neon: 1, season: 'czysty'})
    s.lathe(
      x,
      0.11 * k,
      z,
      [
        [0.03 * k, 0],
        [0.095 * k, 0.012 * k],
        [0.078 * k, 0.06 * k],
        [0.03 * k, 0.092 * k],
        [0, 0.098 * k]
      ],
      kapelusz,
      9
    )
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * PI * 2 + v
      s.ico(x + cos(a) * 0.062 * k, (0.11 + 0.056) * k, z + sin(a) * 0.062 * k, 0.014 * k, kropka)
    }
  }
  jeden(0, 0, 1)
  jeden(0.11, 0.05, 0.62)
  if (v) jeden(-0.07, 0.09, 0.45)
  return s.look()
}

/** Karta z krzywym zdjęciem; z obu stron to samo, bo nikt nie czyta drugiej strony */
export function prawko(): Shape {
  const s = new Shape().look({season: 'czysty', neon: 0.25})
  s.bevel(0, 0, 0, 0.5, 0.32, 0.016, '#f6c9cf', {r: 0.02, bottom: true})
  for (const strona of [0, PI]) {
    const w = wall(0, 0.0085 * cos(strona), strona)
    letters(s, w, 'PRAWO', 0.045, 0.235, 0.05, '#8a2f45')
    letters(s, w, 'JAZDY', 0.045, 0.17, 0.05, '#8a2f45')
    const m = cos(strona)
    s.box(m * -0.17, 0.05, m * 0.01, 0.1, 0.13, 0.006, '#dfeaf2')
    s.ico(m * -0.17, 0.12, m * 0.014, 0.03, '#e5ad84')
    s.box(m * -0.17, 0.052, m * 0.014, 0.07, 0.04, 0.008, '#3f6fa8')
    for (let i = 0; i < 3; i++) s.box(m * 0.06, 0.05 + i * 0.032, m * 0.01, 0.22, 0.01, 0.004, '#b98a94')
  }
  return s.look()
}

// --- Szkielet ---

/** Na tej wysokości zaczynają się nogi */
export const BIODRO = 0.62

/** Kręgi jak koraliki na sznurku */
function kregi(s: Shape, punkty: readonly Vec[], r0: number, r1: number): void {
  punkty.forEach((p, i) => {
    const k = r0 + ((r1 - r0) * i) / (punkty.length - 1)
    s.ico(...p, k, [KOSC, KOSC_CIEN], {squash: 0.85})
    s.box(p[0], p[1] + k * 0.5, p[2], k * 0.5, k * 1.3, k * 0.35, KOSC, {taper: 0.5})
  })
}

export function kosciTulow(): Shape {
  const s = new Shape().look({season: 'czysty', neon: 0.16})
  const y = BIODRO
  kregi(
    s,
    Array.from({length: 9}, (_, i): Vec => [-0.2 + i * 0.085, y + 0.1 + sin(i * 0.38) * 0.1, 0]),
    0.05,
    0.045
  )
  kregi(
    s,
    Array.from({length: 5}, (_, i): Vec => [0.5 + i * 0.03, y + 0.19 + i * 0.075, 0]),
    0.045,
    0.035
  )
  // Żebra
  for (let i = 0; i < 6; i++) {
    const x = 0.02 + i * 0.075
    const g = y + 0.14 + sin(i * 0.5 + 0.8) * 0.06
    const r = 0.17 - Math.abs(i - 2) * 0.016
    for (const m of [-1, 1])
      s.tube(
        [
          [x, g + 0.02, 0],
          [x + 0.01, g - 0.03, m * r],
          [x + 0.03, g - 0.2, m * r * 0.9],
          [x + 0.04, g - 0.29, m * 0.03]
        ],
        0.014,
        KOSC,
        {sides: 5, r2: 0.009}
      )
  }
  // Miednica i krótkie łapki, którymi do niczego nie sięga
  s.ico(-0.02, y + 0.02, 0, 0.1, [KOSC, KOSC_CIEN], {squash: 0.7})
  for (const m of [-1, 1])
    s.tube(
      [
        [0.44, y + 0.06, m * 0.1],
        [0.5, y - 0.06, m * 0.12],
        [0.58, y - 0.03, m * 0.1]
      ],
      0.017,
      KOSC,
      {sides: 5, r2: 0.012}
    )
  // Czaszka z oczodołami i zębami
  const [cx, cy] = [0.7, y + 0.58]
  s.bevel(cx - 0.03, cy - 0.05, 0, 0.2, 0.17, 0.19, KOSC, {r: 0.04, bottom: true})
  s.bevel(cx + 0.17, cy - 0.05, 0, 0.26, 0.11, 0.14, KOSC, {r: 0.03, bottom: true})
  for (const m of [-1, 1]) {
    s.ico(cx + 0.03, cy + 0.06, m * 0.09, 0.034, '#2a2430')
    s.ico(cx + 0.27, cy + 0.02, m * 0.06, 0.014, '#2a2430')
    for (let i = 0; i < 6; i++) s.box(cx + 0.07 + i * 0.038, cy - 0.085, m * 0.058, 0.016, 0.04, 0.014, '#fffaf0', {bottom: true})
  }
  return s.look()
}

export function kosciNoga(): Shape {
  const s = new Shape().look({season: 'czysty', neon: 0.16})
  const kosc = (a: Vec, b: Vec, r: number): void => {
    s.tube([a, b], r, KOSC, {sides: 6, r2: r * 0.75})
    s.ico(...a, r * 1.7, KOSC_CIEN).ico(...b, r * 1.4, KOSC_CIEN)
  }
  kosc([0, 0, 0], [0.11, -0.24, 0], 0.033)
  kosc([0.11, -0.24, 0], [-0.03, -0.46, 0], 0.026)
  kosc([-0.03, -0.46, 0], [0.03, -0.6, 0], 0.02)
  for (const z of [-0.06, 0, 0.06])
    s.tube(
      [
        [0.03, -0.6, 0],
        [0.15, -0.605, z]
      ],
      0.015,
      KOSC,
      {sides: 5, r2: 0.008}
    )
  return s.look()
}

export function kosciOgon(): Shape {
  const s = new Shape().look({season: 'czysty', neon: 0.16})
  kregi(
    s,
    Array.from({length: 11}, (_, i): Vec => [-i * 0.075, sin(i * 0.3) * -0.07, 0]),
    0.045,
    0.014
  )
  return s.look()
}

export function kosciSzczeka(): Shape {
  const s = new Shape().look({season: 'czysty', neon: 0.16})
  s.bevel(0.17, -0.035, 0, 0.3, 0.05, 0.13, KOSC_CIEN, {r: 0.02, bottom: true})
  for (const m of [-1, 1]) for (let i = 0; i < 5; i++) s.box(0.1 + i * 0.045, 0.01, m * 0.05, 0.014, 0.032, 0.012, '#fffaf0', {taper: 0.3})
  return s.look()
}

// --- Drogi ---

export function kaczuszka(k = 1): Shape {
  const s = new Shape().look({season: 'czysty', gloss: 0.5})
  s.ico(0, 0.05 * k, 0, 0.065 * k, '#ffd23a', {squash: 0.8, detail: 1})
  s.ico(0.045 * k, 0.12 * k, 0, 0.045 * k, '#ffdb55', {detail: 1})
  s.box(0.095 * k, 0.105 * k, 0, 0.035 * k, 0.018 * k, 0.04 * k, '#f08a24', {taper: 0.7, bottom: true})
  for (const m of [-1, 1]) s.ico(0.075 * k, 0.135 * k, m * 0.022 * k, 0.009 * k, '#22222a')
  s.box(-0.07 * k, 0.06 * k, 0, 0.04 * k, 0.03 * k, 0.05 * k, '#f2c02a', {taper: 0.3})
  return s.look()
}

const POSYPKA = ['#fff6d0', '#7ad0ff', '#ffe04a', '#9be36a'] as const

/** Piana, która wychodzi z wanny: pagórek z baniek, dłuższy wzdłuż osi X */
export function goraPiany(): Shape {
  const s = new Shape().look({season: 'czysty', gloss: 0.5})
  for (let i = 0; i < 22; i++) {
    const [x, z] = [sin(i * 2.4) * (0.06 + (i % 6) * 0.036), cos(i * 2.4) * (0.03 + (i % 5) * 0.02)]
    s.ico(x, max(0, 0.09 - abs(x) * 0.3 - abs(z) * 0.4), z, 0.032 + (i % 4) * 0.009, i % 3 ? '#ffffff' : '#dcf1fb', {detail: 1})
  }
  return s.look()
}

/** Leżący pączek z różowym lukrem; `r` to cały promień */
export function paczek(r = 0.13): Shape {
  const s = new Shape().look({season: 'czysty', gloss: 0.35})
  const krag = (gora: boolean): void => {
    const n = 12
    const p = (i: number, k: number): Vec => {
      const a = (i / n) * PI * 2
      const b = (k / 8) * PI * 2
      // Lukier jest trochę grubszy i spływa nierówno
      const fala = gora ? 1.07 + (k === 0 || k === 4 ? ((i * 7) % 3) * 0.04 : 0) : 1
      const q = r * 0.64 + cos(b) * r * 0.36 * fala
      return [cos(a) * q, r * 0.36 + sin(b) * r * 0.36 * fala, -sin(a) * q]
    }
    for (let i = 0; i < n; i++)
      for (let k = gora ? 0 : 4; k < (gora ? 4 : 8); k++)
        s.quad(p(i, k), p(i + 1, k), p(i + 1, k + 1), p(i, k + 1), gora ? '#f07fb2' : '#d99a4e')
  }
  krag(false)
  krag(true)
  for (let i = 0; i < 16; i++) {
    const a = i * 2.4
    const q = r * (0.5 + ((i * 5) % 7) * 0.045)
    s.box(cos(a) * q, r * 0.71, sin(a) * q, r * 0.1, r * 0.05, r * 0.045, POSYPKA[i % 4]!)
  }
  return s.look()
}

export function nalesnik(): Shape {
  const s = new Shape().look({season: 'czysty'})
  s.lathe(
    0,
    0,
    0,
    [
      [0.24, 0],
      [0.25, 0.012],
      [0.2, 0.022],
      [0, 0.02]
    ],
    ['#dfeaf5', '#f4f8fc', '#ffffff'],
    11
  )
  for (let i = 0; i < 9; i++)
    s.cylinder(cos(i * 2.4) * 0.05 * (i % 4), 0.019, sin(i * 2.4) * 0.05 * (i % 4), 0.02, 0.004, '#cfdfee', {sides: 6})
  return s.look()
}

// --- Woda ---

export function zlotaRybka(): Shape {
  const s = new Shape().look({season: 'czysty', gloss: 0.9, neon: 0.25})
  s.ico(0, 0, 0, 0.075, '#ffc42e', {squash: 0.8, detail: 1})
  s.ico(0.05, 0.004, 0, 0.052, '#ffd65a', {squash: 0.85, detail: 1})
  for (const m of [-1, 1]) {
    s.ico(0.085, 0.016, m * 0.03, 0.013, '#1b1b22')
    s.quad([-0.06, 0, 0], [-0.16, 0.07, m * 0.05], [-0.14, 0, m * 0.03], [-0.16, -0.06, m * 0.05], '#ff9f1e')
    s.quad([-0.06, 0, 0], [-0.16, -0.06, m * 0.05], [-0.14, 0, m * 0.03], [-0.16, 0.07, m * 0.05], '#ff9f1e')
  }
  // Korona, bo złota
  for (let i = 0; i < 5; i++)
    s.cylinder(0.03 + cos(i * 1.257) * 0.022, 0.05, sin(i * 1.257) * 0.022, 0.009, 0.03, '#fff0a0', {sides: 4, r2: 0.001})
  return s.look()
}

export function list(): Shape {
  const s = new Shape().look({season: 'czysty'})
  s.box(0, 0, 0, 0.24, 0.17, 0.012, '#f6ead0', {bottom: true})
  for (let i = 0; i < 4; i++)
    for (const m of [-1, 1]) s.box(i === 3 ? -0.03 : 0, 0.125 - i * 0.032, m * 0.007, i === 3 ? 0.11 : 0.18, 0.009, 0.002, '#6d5a48')
  s.cylinder(0, 0.17, 0, 0.018, 0.03, '#d9c49a', {sides: 6})
  return s.look()
}

export function bilet87(): Shape {
  const s = new Shape().look({season: 'czysty'})
  s.box(0, 0, 0, 0.3, 0.16, 0.012, '#d8a76a', {bottom: true})
  for (const strona of [0, PI]) {
    const w = wall(0, 0.0065 * cos(strona), strona)
    letters(s, w, '1987', 0.01, 0.1, 0.07, '#4a2a18')
  }
  // Dziurka po kasowniku
  for (const m of [-1, 1]) s.box(0.11, 0.03, m * 0.0065, 0.028, 0.028, 0.001, '#3a2418')
  for (const m of [-1, 1]) s.box(-0.02, 0.028, m * 0.0065, 0.2, 0.012, 0.001, '#a8743e')
  return s.look()
}

/** Leży na plecach, drzwi ma uchylone, a na niej siedzi kaczka */
export function lodowka(): Shape {
  const s = new Shape().look({season: 'czysty', gloss: 0.5})
  s.bevel(0, 0, 0, 0.86, 0.3, 0.42, '#eef1f2', {r: 0.04})
  s.box(0.14, 0.3, 0.02, 0.5, 0.012, 0.36, '#dfe5e8')
  s.box(-0.28, 0.3, 0.02, 0.24, 0.012, 0.36, '#d6dde0')
  for (const x of [-0.05, -0.19]) s.box(x, 0.312, -0.13, 0.07, 0.02, 0.02, '#8a959c')
  // Magnes z gór i kartka z listą zakupów: wciąż się trzymają
  s.box(0.24, 0.312, 0.07, 0.07, 0.008, 0.05, '#e2453c')
  s.box(0.08, 0.312, 0.05, 0.09, 0.004, 0.12, '#fff6c8')
  for (const z of [-0.14, 0.14]) s.box(-0.44, 0.06, z, 0.03, 0.05, 0.05, '#4a5157')
  return s.look().add(kaczuszka(1.5), 0.2, 0.31, 0, 0.5)
}

const LUSKA = ['#3f7d5e', '#4f9470', '#34684e'] as const

export function potworGarb(i: number): Shape {
  const s = new Shape().look({season: 'czysty', gloss: 0.55})
  const k = [1, 0.84, 0.6][i]!
  s.ico(0, 0, 0, 0.3 * k, LUSKA[i % 3]!, {squash: 0.9, detail: 1})
  for (const x of [-0.12, 0, 0.12]) s.cylinder(x * k, 0.21 * k, 0, 0.05 * k, 0.12 * k, '#7fc79a', {sides: 4, r2: 0.002})
  return s.look()
}

export function potworGlowa(): Shape {
  const s = new Shape().look({season: 'czysty', gloss: 0.55})
  s.tube(
    [
      [-0.12, -0.15, 0],
      [0, 0.15, 0],
      [0.02, 0.42, 0],
      [0.1, 0.66, 0]
    ],
    0.11,
    LUSKA[0],
    {sides: 8, r2: 0.085}
  )
  s.ico(0.17, 0.72, 0, 0.13, LUSKA[1], {squash: 0.85, detail: 1})
  s.ico(0.29, 0.69, 0, 0.085, LUSKA[1], {squash: 0.75, detail: 1})
  for (const m of [-1, 1]) {
    s.ico(0.2, 0.8, m * 0.07, 0.04, '#fbfbf0', {detail: 1})
    s.ico(0.235, 0.805, m * 0.075, 0.018, '#1b1b22')
    s.cylinder(0.1, 0.8, m * 0.05, 0.022, 0.09, '#7fc79a', {sides: 5, r2: 0.012})
    s.ico(0.1, 0.9, m * 0.05, 0.026, '#9be0b4')
    s.ico(0.365, 0.71, m * 0.03, 0.011, '#24463a')
  }
  for (const [x, y] of [
    [-0.13, 0.12],
    [-0.1, 0.28],
    [-0.07, 0.44]
  ] as const)
    s.box(x, y, 0, 0.1, 0.08, 0.02, '#7fc79a', {taper: 0.3})
  return s.look()
}

// --- Ubrania i rzeczy ---

export function bilecik(): Shape {
  const s = new Shape().look({season: 'czysty', neon: 0.1})
  s.box(0, 0, 0, 0.13, 0.08, 0.008, '#ffd34a', {bottom: true})
  for (const m of [-1, 1]) {
    s.box(0, 0.05, m * 0.0045, 0.09, 0.012, 0.001, '#a8321f')
    s.box(-0.015, 0.025, m * 0.0045, 0.06, 0.01, 0.001, '#5a4a3a')
  }
  return s.look()
}

export function szczeka(): Shape {
  const s = new Shape().look({season: 'czysty', gloss: 0.8})
  for (const gora of [0, 1]) {
    const y = gora ? 0.075 : 0
    for (let i = 0; i < 9; i++) {
      const a = PI * (i / 8)
      const [x, z] = [cos(a) * 0.085, sin(a) * 0.07 - 0.03]
      s.box(x, y + (gora ? 0.022 : 0), z, 0.032, 0.026, 0.032, '#f0808f', {bottom: true})
      s.box(x, y + (gora ? -0.008 : 0.026), z, 0.022, 0.03, 0.022, '#fffdf4', {bottom: true})
    }
  }
  return s.look()
}

export function piskle(): Shape {
  const s = new Shape().look({season: 'czysty'})
  s.ico(0, 0.06, 0, 0.07, '#ffd84a', {detail: 1})
  s.ico(0.045, 0.14, 0, 0.05, '#ffe27a', {detail: 1})
  s.cylinder(0.09, 0.13, 0, 0.014, 0.014, '#f08a24', {sides: 4})
  s.box(0.1, 0.13, 0, 0.03, 0.014, 0.02, '#f08a24', {taper: 0.4, bottom: true})
  for (const m of [-1, 1]) {
    s.ico(0.078, 0.155, m * 0.026, 0.01, '#22222a')
    s.ico(-0.01, 0.07, m * 0.062, 0.03, '#f2c02a', {squash: 0.7})
  }
  // Resztka skorupki na głowie
  s.cylinder(0.04, 0.175, 0, 0.04, 0.025, '#fbf6ea', {sides: 7, r2: 0.012})
  return s.look()
}

// --- Nazwy ---

/** Uśmiech na czoło lokomotywy; środek w zerze, patrzy w +X */
export function usmiech(): Shape {
  const s = new Shape().look({season: 'czysty', gloss: 0.3})
  const n = 8
  const luk = (i: number, r: number): Vec => {
    const t = (i / n) * 2 - 1
    return [0, -0.075 * (1 - t * t) * r, t * 0.13 * (0.86 + r * 0.14)]
  }
  for (let i = 0; i < n; i++) {
    const [a, b] = [luk(i, 1.35), luk(i + 1, 1.35)]
    const [c, d] = [luk(i, 0.35), luk(i + 1, 0.35)]
    // Od przodu: lewa strona patrzącego to +Z
    s.quad([0.004, a[1], -a[2]], [0.004, b[1], -b[2]], [0.004, d[1], -d[2]], [0.004, c[1], -c[2]], '#d8324a')
    s.quad([0.004, c[1], -c[2]], [0.004, d[1], -d[2]], [0.004, b[1], -b[2]], [0.004, a[1], -a[2]], '#d8324a')
  }
  s.look({season: 'czysty', gloss: 0.5, neon: 0.2})
  s.box(0.007, -0.045, 0, 0.006, 0.022, 0.15, '#fffdf4', {bottom: true})
  s.look({season: 'czysty'})
  for (const m of [-1, 1]) {
    // Oczy nad uśmiechem i rumieńce po bokach
    s.ico(0.005, 0.09, m * 0.062, 0.042, '#fffdf4', {detail: 1})
    s.ico(0.036, 0.088, m * 0.056, 0.02, '#1b1b22', {detail: 1})
    s.ico(0.05, 0.098, m * 0.05, 0.007, '#ffffff')
    s.ico(0, 0.012, m * 0.15, 0.03, '#ff8fa0', {detail: 1})
  }
  return s.look()
}

export function filar(): Shape {
  const s = new Shape().look({season: 'czysty'})
  const [w, h] = [0.3, 0.77]
  s.box(0, 0, 0, w + 0.06, 0.07, w + 0.06, '#8c8378')
  for (let i = 0; i < 9; i++) {
    const y = 0.07 + i * 0.07
    s.box(0, y, 0, w - 0.012, 0.07, w - 0.012, '#d8cbb8')
    for (let k = 0; k < 4; k++) {
      const [c, n] = [k % 2 ? 0 : 1 - k, k % 2 ? 2 - k : 0]
      for (const [u, l] of i % 2
        ? ([
            [-0.075, 0.138],
            [0.075, 0.138]
          ] as const)
        : ([
            [-0.113, 0.064],
            [0, 0.138],
            [0.113, 0.064]
          ] as const))
        s.box(
          c * (w / 2 - 0.01) - n * u,
          y + 0.006,
          n * (w / 2 - 0.01) + c * u,
          c ? 0.03 : l,
          0.058,
          c ? l : 0.03,
          ['#b5573c', '#a84e35', '#bf6345'][(i + k) % 3]!
        )
    }
  }
  s.box(0, h - 0.07, 0, w + 0.08, 0.08, w + 0.08, '#8c8378')
  // Tablica z numerem peronu z czterech stron
  for (let k = 0; k < 4; k++) {
    const a = (k * PI) / 2
    const f = wall(sin(a) * (w / 2 + 0.012), cos(a) * (w / 2 + 0.012), a)
    s.box(
      sin(a) * (w / 2 + 0.006),
      0.5,
      cos(a) * (w / 2 + 0.006),
      abs(cos(a)) > 0.5 ? 0.24 : 0.012,
      0.15,
      abs(cos(a)) > 0.5 ? 0.012 : 0.24,
      '#1d2f52',
      {bottom: true}
    )
    letters(s, f, '9 3/4', 0, 0.575, 0.05, '#ffe9a8')
  }
  return s.look()
}

/** Skrzypce albo kontrabas, bo tylko te dwa zmieściły się do szalupy */
export function skrzypce(male: boolean): Shape {
  const s = new Shape().look({season: 'czysty', gloss: 0.6})
  const k = male ? 0.7 : 1.35
  const y = male ? 0.02 : -0.16
  s.ico(0, y + 0.035 * k, 0, 0.055 * k, '#a8592a', {squash: 0.9, detail: 1})
  s.ico(0, y + 0.105 * k, 0, 0.042 * k, '#b5652f', {squash: 0.9, detail: 1})
  s.box(0, y + 0.13 * k, 0.02 * k, 0.014 * k, 0.14 * k, 0.014 * k, '#3a2418')
  s.box(0, y + 0.02 * k, 0.05 * k, 0.006, 0.14 * k, 0.004, '#f4ead0')
  s.box(0.02, y + 0.07 * k, 0.065 * k, 0.17, 0.007, 0.007, '#e8dcc0')
  return s.look()
}

export function kostkaLodu(): Shape {
  const s = new Shape().look({season: 'czysty', gloss: 0.9, neon: 0.12})
  s.bevel(0, -0.12, 0, 0.32, 0.32, 0.32, '#d9f1fb', {r: 0.05})
  s.look({season: 'czysty', gloss: 0.9, neon: 0.3})
  s.box(0.02, 0.1, 0.165, 0.1, 0.05, 0.004, '#ffffff')
  // Plasterek cytryny zdradza, skąd się wzięła
  s.cylinder(0.05, 0.19, -0.03, 0.09, 0.02, '#ffe04a', {sides: 10, top: '#fff6a8'})
  return s.look()
}

// --- Ekran ---

export function gwiazdka(): Shape {
  const s = new Shape().look({season: 'czysty', neon: 0.8})
  const p = (i: number): Vec => {
    const a = (i / 10) * PI * 2 + PI / 2
    const r = i % 2 ? 0.026 : 0.06
    return [cos(a) * r, sin(a) * r, 0]
  }
  for (const z of [0.014, -0.014])
    for (let i = 0; i < 10; i++) {
      const [a, b] = [p(i), p(i + 1)]
      if (z > 0) s.tri([0, 0, z], a, b, '#ffe04a')
      else s.tri([0, 0, z], b, a, '#ffd02a')
    }
  return s.look()
}

/** Wnętrze za szybą: kwadrat o boku 1, który dostaje wymiary okna */
export function wneka(): Shape {
  const s = new Shape().look({season: 'czysty', neon: 0.35})
  s.quad([-0.5, -0.5, 0], [0.5, -0.5, 0], [0.5, 0.5, 0], [-0.5, 0.5, 0], '#f2c98a')
  // Lampa i obrazek na ścianie, bo ktoś tu mieszka
  s.look({season: 'czysty', neon: 0.9})
  s.quad([-0.34, 0.2, 0.002], [-0.14, 0.2, 0.002], [-0.19, 0.38, 0.002], [-0.29, 0.38, 0.002], '#fff2c0')
  s.look({season: 'czysty'})
  s.quad([0.16, 0.16, 0.002], [0.38, 0.16, 0.002], [0.38, 0.36, 0.002], [0.16, 0.36, 0.002], '#7a5636')
  return s.look()
}

/** Rozświetlona szyba o boku 1 */
export const szyba = (): Shape =>
  new Shape()
    .look({season: 'czysty', neon: 1})
    .quad([-0.5, -0.5, 0.005], [0.5, -0.5, 0.005], [0.5, 0.5, 0.005], [-0.5, 0.5, 0.005], '#ffd57a')
    .look()

const SIERSC = [
  ['#c98a4f', '#3f7fb0'],
  ['#9aa3ad', '#b0483f'],
  ['#8a5a3c', '#5a8f4f']
] as const

/** Ktoś od pasa w górę; stopa w zerze, wysokość 0.8 okna */
export function popiersie(v: number): Shape {
  const [siersc, sweter] = SIERSC[v]!
  const s = new Shape().look({season: 'czysty'})
  s.box(0, 0, 0.02, 0.36, 0.3, 0.04, sweter, {taper: 0.75})
  s.box(0, 0.05, 0.042, 0.3, 0.03, 0.004, '#fff2dc')
  s.ico(0, 0.44, 0.03, 0.17, siersc, {detail: 1, squash: 0.95})
  for (const m of [-1, 1]) {
    s.ico(m * 0.13, 0.6, 0.02, 0.06, siersc, {detail: 1})
    s.ico(m * 0.065, 0.48, 0.185, 0.034, '#fffdf4', {detail: 1})
    s.ico(m * 0.062, 0.478, 0.214, 0.016, '#1b1b22')
  }
  s.ico(0, 0.4, 0.185, 0.05, '#f3dfc4', {detail: 1, squash: 0.75})
  s.ico(0, 0.425, 0.23, 0.018, '#2a1f1a')
  return s.look()
}

/** Ręka do machania: bark w zerze */
export function reka(v: number): Shape {
  const [siersc, sweter] = SIERSC[v]!
  const s = new Shape().look({season: 'czysty'})
  s.box(0, 0, 0.02, 0.075, 0.26, 0.05, sweter, {bottom: true})
  s.ico(0, 0.3, 0.045, 0.055, siersc, {detail: 1})
  return s.look()
}

/** Firanka: pofałdowany kwadrat o boku 1, środek w zerze */
export function zaslona(): Shape {
  const s = new Shape().look({season: 'czysty', neon: 0.1})
  const n = 10
  const p = (i: number, y: number): Vec => [i / n - 0.5, y, i % 2 ? 0.022 : 0]
  for (let i = 0; i < n; i++) s.quad(p(i, -0.5), p(i + 1, -0.5), p(i + 1, 0.5), p(i, 0.5), i % 2 ? '#fbf4ea' : '#e6d6c8')
  for (let i = 0; i < n; i += 2) s.box((i + 1) / n - 0.5, -0.5, 0.024, 0.05, 0.05, 0.004, '#d05a5a')
  return s.look()
}

export function moneta(): Shape {
  const s = new Shape().look({season: 'czysty', gloss: 0.9, neon: 0.2})
  s.barrel(0, 0, 0, 0.06, 0.016, '#e0a020', {along: 'z', sides: 12, cap: '#ffd34a'})
  s.barrel(0, 0, 0, 0.042, 0.02, '#f2b52e', {along: 'z', sides: 10, cap: '#ffe27a'})
  return s.look()
}

// --- Daty ---

export function tort(): Shape {
  const s = new Shape().look({season: 'czysty'})
  s.cylinder(0, 0, 0, 0.2, 0.012, '#f4f1e8', {sides: 14})
  s.cylinder(0, 0.012, 0, 0.17, 0.1, '#f7b6cf', {sides: 14, top: '#fff4f8'})
  s.cylinder(0, 0.112, 0, 0.115, 0.08, '#8a5233', {sides: 12, top: '#fff4f8'})
  // Krem spływa z obu pięter
  for (let i = 0; i < 14; i++) s.ico(cos(i * 0.449) * 0.17, 0.105, sin(i * 0.449) * 0.17, 0.024, '#fffdf8')
  for (let i = 0; i < 10; i++) s.ico(cos(i * 0.628) * 0.115, 0.188, sin(i * 0.628) * 0.115, 0.02, '#fffdf8')
  for (let i = 0; i < 5; i++) {
    const [x, z] = [cos(i * 1.257) * 0.07, sin(i * 1.257) * 0.07]
    s.cylinder(x, 0.19, z, 0.01, 0.075, ['#45a772', '#3f9fc7', '#e2453c', '#8c4fc0', '#ffb03a'][i]!, {sides: 5})
    s.look({season: 'czysty', neon: 1})
    s.ico(x, 0.282, z, 0.016, '#ffd34a', {squash: 1.7})
    s.look({season: 'czysty'})
  }
  s.ico(0, 0.215, 0, 0.032, '#d8322a', {detail: 1})
  return s.look()
}

const CZARNY = '#23232b'

/** Czarny kot, przodem w +X */
export function kot(): Shape {
  const s = new Shape().look({season: 'czysty', gloss: 0.3})
  s.ico(-0.05, 0.13, 0, 0.065, CZARNY, {detail: 1, squash: 0.9})
  s.ico(0.05, 0.135, 0, 0.06, CZARNY, {detail: 1, squash: 0.9})
  s.ico(0.13, 0.2, 0, 0.056, '#2a2a33', {detail: 1, squash: 0.92})
  for (const m of [-1, 1]) {
    s.cylinder(0.125, 0.235, m * 0.032, 0.02, 0.045, CZARNY, {sides: 4, r2: 0.001})
    for (const x of [-0.08, 0.075]) s.cylinder(x, 0, m * 0.032, 0.014, 0.11, CZARNY, {sides: 5})
    s.look({season: 'czysty', neon: 0.9})
    s.ico(0.177, 0.21, m * 0.022, 0.0115, '#ffe04a')
    s.look({season: 'czysty'})
    for (const y of [0.185, 0.193]) s.box(0.17, y, m * 0.05, 0.004, 0.002, 0.05, '#d8d8e0', {bottom: true})
  }
  s.ico(0.186, 0.193, 0, 0.007, '#e08a9a')
  return s.look()
}

/** Ogon: nasada w zerze, stoi do góry jak znak zapytania */
export function kotOgon(): Shape {
  return new Shape()
    .look({season: 'czysty', gloss: 0.3})
    .tube(
      [
        [0, 0, 0],
        [-0.07, 0.05, 0],
        [-0.085, 0.14, 0],
        [-0.055, 0.21, 0],
        [-0.02, 0.2, 0]
      ],
      0.016,
      CZARNY,
      {sides: 6, r2: 0.009, caps: true}
    )
    .look()
}

export function wiadro(): Shape {
  const s = new Shape().look({season: 'czysty', gloss: 0.5})
  s.cylinder(0, 0, 0, 0.065, 0.13, '#3f9fc7', {sides: 10, r2: 0.088, top: '#bfe8fb'})
  s.tube(
    [
      [-0.088, 0.12, 0],
      [-0.06, 0.2, 0],
      [0.06, 0.2, 0],
      [0.088, 0.12, 0]
    ],
    0.006,
    '#d5dae0',
    {sides: 4}
  )
  return s.look()
}

/** Sanie z workiem prezentów; przód w +X */
export function sanie(): Shape {
  const s = new Shape().look({season: 'czysty', gloss: 0.5})
  for (const m of [-1, 1]) {
    s.tube(
      [
        [-0.5, 0.03, m * 0.16],
        [0.42, 0.03, m * 0.16],
        [0.58, 0.1, m * 0.16],
        [0.6, 0.24, m * 0.16],
        [0.52, 0.3, m * 0.16]
      ],
      0.018,
      '#e8b53a',
      {sides: 5}
    )
    for (const x of [-0.35, 0.2]) s.box(x, 0.03, m * 0.16, 0.03, 0.1, 0.03, '#c8922a')
    s.box(-0.06, 0.13, m * 0.2, 0.82, 0.2, 0.03, '#c0322a', {taper: 1.04})
    s.box(-0.06, 0.325, m * 0.2, 0.86, 0.022, 0.04, '#ffd34a', {bottom: true})
  }
  s.box(-0.06, 0.12, 0, 0.82, 0.03, 0.4, '#8f241e', {bottom: true})
  s.box(-0.46, 0.13, 0, 0.04, 0.42, 0.42, '#c0322a')
  s.box(0.35, 0.13, 0, 0.04, 0.2, 0.42, '#c0322a')
  s.ico(-0.28, 0.4, 0, 0.2, '#8a5a32', {detail: 1, squash: 0.95})
  s.cylinder(-0.28, 0.56, 0, 0.07, 0.05, '#a06c3e', {sides: 7, r2: 0.1})
  for (const [x, y, z, k, p, w] of [
    [-0.22, 0.56, 0.07, 0.11, '#45a772', '#ffd34a'],
    [-0.36, 0.56, -0.05, 0.1, '#3f7fd0', '#fffdf4'],
    [-0.27, 0.62, -0.02, 0.09, '#e2453c', '#fffdf4']
  ] as const) {
    s.box(x, y, z, k, k, k, p, {bottom: true})
    s.box(x, y, z, k * 0.22, k + 0.004, k + 0.004, w, {bottom: true})
  }
  // Dyszle do zaprzęgu
  for (const m of [-1, 1])
    s.tube(
      [
        [0.5, 0.2, m * 0.06],
        [1.3, 0.28, m * 0.08]
      ],
      0.01,
      '#6a4a2c',
      {sides: 4}
    )
  return s.look()
}

// --- Razem ---

/** Gitara z pudłem w zerze i gryfem w stronę +X, strunami do przodu (+Z) */
export function gitara(): Shape {
  const s = new Shape().look({season: 'czysty', gloss: 0.6})
  s.barrel(-0.06, 0, 0, 0.1, 0.05, '#c9803f', {along: 'z', sides: 12, cap: '#e0a05a'})
  s.barrel(0.06, 0, 0, 0.076, 0.05, '#c9803f', {along: 'z', sides: 12, cap: '#e0a05a'})
  s.barrel(0.02, 0, 0.0255, 0.03, 0.004, '#2a1a12', {along: 'z', sides: 9, cap: '#2a1a12'})
  s.box(0.25, -0.014, 0.022, 0.28, 0.028, 0.014, '#4a2d1c', {bottom: true})
  s.box(0.42, -0.024, 0.022, 0.08, 0.048, 0.014, '#33200f', {bottom: true})
  s.box(-0.08, -0.03, 0.03, 0.016, 0.06, 0.008, '#33200f', {bottom: true})
  for (const y of [-0.012, 0, 0.012]) s.box(0.16, y, 0.034, 0.5, 0.0024, 0.002, '#f4f1e8', {bottom: true})
  return s.look()
}

export const sznur = (): Shape => new Shape().look({season: 'czysty'}).cylinder(0, 0, 0, 0.012, 12, '#d5dae0', {sides: 5}).look()

export function transparent(text: string): Shape {
  const s = new Shape().look({season: 'czysty'})
  const w = max(0.7, text.length * 0.17)
  s.box(0, 0, 0, w, 0.3, 0.02, '#ffd34a', {bottom: true})
  for (const strona of [0, PI]) letters(s, wall(0, 0.011 * cos(strona), strona), text, 0, 0.15, 0.19, '#1d2f52', {bold: 1.5})
  for (const x of [-w / 2, w / 2]) {
    s.cylinder(x, -0.06, 0, 0.016, 0.42, '#a8321f', {sides: 6})
    s.ico(x, 0.38, 0, 0.035, '#e2453c', {detail: 1})
  }
  const chor = ['#e2453c', '#45a772', '#3f9fc7', '#ef8f9f'] as const
  const ile = Math.round(w / 0.1)
  for (let i = 0; i < ile; i++) {
    const x = -w / 2 + (i + 0.5) * (w / ile)
    // Ten sam trójkąt z obu stron, bo z tyłu byłby niewidzialny
    for (const k of [1, -1]) s.tri([x - 0.04 * k, 0, 0.004 * k], [x, -0.09, 0.004 * k], [x + 0.04 * k, 0, 0.004 * k], chor[i % 4]!)
  }
  return s.look()
}

// --- Bardzo rzadkie ---

/** Ta sama bryła, ale w złocie: zostaje światło i cień, a znika każdy inny kolor */
export function ozloc(src: Shape): Shape {
  const {color, fx} = src
  for (let i = 0; i < color.length; i += 3) {
    // Kolory są liniowe, więc ciemne części bez pierwiastka zlałyby się w jedną plamę
    const jasno = sqrt(color[i]! * 0.3 + color[i + 1]! * 0.55 + color[i + 2]! * 0.15)
    color[i] = min(1, 0.5 + jasno * 0.55)
    color[i + 1] = 0.22 + jasno * 0.5
    color[i + 2] = 0.01 + jasno * 0.14
  }
  // Połysk siedzi w drugiej liczbie, tak jak zapisuje go `look({gloss})`
  for (let i = 1; i < fx.length; i += 4) fx[i] = 235
  return src
}

/** Wagon do złotego parowozu: skrzynie ze skarbem albo salonka */
export function zlotyWagon(i: number): Shape {
  const s = new Shape().look({season: 'czysty', gloss: 0.92})
  const [zloto, jasne, ciemne] = ['#e8b02c', '#ffdf70', '#a87414']
  s.box(0, 0.13, 0, 1.4, 0.06, 0.4, ciemne, {bottom: true})
  for (const x of [-0.52, -0.3, 0.3, 0.52])
    for (const m of [-1, 1]) s.barrel(x, 0.09, m * 0.17, 0.09, 0.03, ciemne, {along: 'z', sides: 12, cap: jasne})
  if (i === 0) {
    s.bevel(0, 0.19, 0, 1.36, 0.14, 0.42, zloto, {r: 0.02})
    // Kopczyk monet, których i tak nikt nie policzy
    s.look({season: 'czysty', gloss: 0.9, neon: 0.25})
    for (let k = 0; k < 46; k++) {
      const [x, z] = [sin(k * 2.4) * (0.58 - (k % 7) * 0.05), cos(k * 1.7) * 0.14]
      const y = 0.33 + max(0, 0.15 - abs(x) * 0.2 - abs(z) * 0.35) * ((k % 5) / 5 + 0.35)
      s.cylinder(x, y, z, 0.05, 0.016, '#f2b52e', {sides: 8, top: '#ffe27a'})
    }
    return s.look()
  }
  s.bevel(0, 0.19, 0, 1.36, 0.36, 0.44, zloto, {r: 0.03})
  s.bevel(0, 0.55, 0, 1.4, 0.05, 0.4, jasne, {r: 0.02})
  for (const m of [-1, 1]) {
    s.box(0, 0.27, m * 0.222, 1.3, 0.018, 0.004, jasne, {bottom: true})
    for (let k = 0; k < 5; k++) {
      s.look({season: 'czysty', gloss: 0.8, neon: 0.5})
      s.box(-0.5 + k * 0.25, 0.34, m * 0.222, 0.16, 0.14, 0.006, '#fff0b8', {bottom: true})
      s.look({season: 'czysty', gloss: 0.92})
      s.box(-0.5 + k * 0.25, 0.48, m * 0.224, 0.18, 0.016, 0.008, ciemne, {bottom: true})
    }
  }
  return s.look()
}

/** Pociąg z 2077 roku: bez kół, bez maszynisty, z rozkładem do reklamacji */
export function przyszlosc(czolo: boolean): Shape {
  const s = new Shape().look({season: 'czysty', gloss: 0.95})
  const long = czolo ? 1.9 : 1.7
  // Przekrój od podłogi do dachu; czoło zwęża się w szpic
  const przekroj = (x: number, k: number): Vec[] =>
    [
      [-0.2, 0.06],
      [-0.25, 0.2],
      [-0.2, 0.42],
      [-0.08, 0.52],
      [0.08, 0.52],
      [0.2, 0.42],
      [0.25, 0.2],
      [0.2, 0.06]
    ].map(([z, y]) => [x, 0.06 + (y! - 0.06) * k, z! * (0.3 + 0.7 * k)] as Vec)
  const kroki: [number, number][] = czolo
    ? [
        [-long / 2, 1],
        [long * 0.12, 1],
        [long * 0.28, 0.86],
        [long * 0.42, 0.52],
        [long / 2, 0.16]
      ]
    : [
        [-long / 2, 1],
        [long / 2, 1]
      ]
  const barwy = ['#dfe6ee', '#f4f7fb', '#eef2f7', '#ffffff', '#eef2f7', '#f4f7fb', '#dfe6ee', '#9aa6b4']
  for (let i = 1; i < kroki.length; i++) {
    const [a, b] = [przekroj(...kroki[i - 1]!), przekroj(...kroki[i]!)]
    for (let k = 0; k < 8; k++) {
      const j = (k + 1) % 8
      s.quad(a[k]!, a[j]!, b[j]!, b[k]!, barwy[k]!)
    }
  }
  for (const [x, k, tyl] of [
    [-long / 2, 1, true],
    [long / 2, czolo ? 0.16 : 1, false]
  ] as const) {
    const p = przekroj(x, k)
    for (let i = 1; i < 7; i++) s.tri(p[0]!, p[tyl ? i + 1 : i]!, p[tyl ? i : i + 1]!, '#8793a3')
  }
  s.look({season: 'czysty', gloss: 0.9, neon: 0.9})
  for (const m of [-1, 1]) {
    const dl = czolo ? long * 0.6 : long - 0.12
    const sr = czolo ? -long * 0.19 : 0
    s.box(sr, 0.28, m * 0.238, dl, 0.11, 0.01, '#5ee6ff', {bottom: true})
    s.box(sr, 0.15, m * 0.248, dl, 0.022, 0.01, '#c48bff', {bottom: true})
    s.box(sr, 0.03, m * 0.13, dl, 0.03, 0.05, '#5ee6ff', {bottom: true})
    if (czolo) s.ico(long * 0.4, 0.17, m * 0.09, 0.035, '#ffffff', {detail: 1})
  }
  s.look({season: 'czysty'})
  if (!czolo) for (const strona of [0, PI]) letters(s, wall(0, 0.255 * cos(strona), strona), '2077', 0, 0.215, 0.07, '#33415a')
  return s.look()
}

/** Talerz: spodek, szklana kopuła i światełka dookoła */
export function talerz(): Shape {
  const s = new Shape().look({season: 'czysty', gloss: 0.95})
  s.lathe(
    0,
    -0.16,
    0,
    [
      [0.22, 0],
      [0.5, 0.06],
      [0.86, 0.16],
      [0.9, 0.2],
      [0.5, 0.3],
      [0.3, 0.34]
    ],
    ['#8b97a8', '#aab6c6', '#dfe6ee', '#c8d2de', '#eef2f7'],
    18
  )
  s.cylinder(0, -0.17, 0, 0.22, 0.02, '#9dffb0', {sides: 12})
  s.look({season: 'czysty', gloss: 0.95, neon: 0.35})
  s.ico(0, 0.18, 0, 0.3, '#9fe8ff', {detail: 1, squash: 0.85})
  // Zielony ktoś za szybą
  s.look({season: 'czysty', neon: 1})
  for (let i = 0; i < 12; i++) s.ico(cos(i * 0.5236) * 0.84, 0.03, sin(i * 0.5236) * 0.84, 0.045, ['#ffd34a', '#ff7ab8', '#7dfcff'][i % 3]!)
  return s.look()
}

/** Snop światła o wysokości 1: pionowe smugi, między którymi widać krowę */
export function promien(): Shape {
  const s = new Shape().look({season: 'czysty', neon: 1})
  const n = 14
  for (let i = 0; i < n; i++) {
    const [a, b] = [(i / n) * PI * 2, ((i + 0.32) / n) * PI * 2]
    const p = (t: number, r: number, y: number): Vec => [cos(t) * r, y, sin(t) * r]
    s.quad(p(a, 0.62, 0), p(b, 0.62, 0), p(b, 0.2, 1), p(a, 0.2, 1), '#b8ffc4')
    s.quad(p(b, 0.62, 0), p(a, 0.62, 0), p(a, 0.2, 1), p(b, 0.2, 1), '#8df2a0')
  }
  return s.look()
}

export function czapkaKonduktora(): Shape {
  const s = new Shape().look({season: 'czysty', gloss: 0.3})
  s.cylinder(0, 0, 0, 0.085, 0.045, '#1d2f52', {sides: 12})
  s.cylinder(0, 0.045, 0, 0.088, 0.045, '#26406e', {sides: 12, r2: 0.115, top: '#2d4a80'})
  s.cylinder(0, 0.008, 0, 0.088, 0.016, '#c8322a', {sides: 12})
  s.box(0.09, -0.004, 0, 0.08, 0.014, 0.13, '#14161c', {bottom: true, taper: 0.8})
  s.ico(0.1, 0.06, 0, 0.018, '#ffd34a')
  return s.look()
}
