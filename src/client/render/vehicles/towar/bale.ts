import {shade, type Vec} from '../../kit.ts'
import type {Bryla} from '../bryla.ts'
import type {Part} from '../livery.ts'
import {beam, both, circle, drum, fan, flat, type Frame, frame, GOLD, pane, place, slat, wire} from '../parts.ts'
import {listek, nity, oko, owal, podwozie, waz} from './czesci.ts'
import type {Projekty} from './projekt.ts'

/** Serce na powierzchni, z dwóch wypukłych połówek */
function serce(s: Bryla, f: Frame, r: number, kolor: string, lift = 0.002, glow = 0): void {
  for (const e of [1, -1]) {
    const p = (
      [
        [0, -1],
        [0.72, -0.1],
        [0.98, 0.35],
        [0.82, 0.78],
        [0.42, 0.86],
        [0, 0.48]
      ] as const
    ).map(([a, b]) => [a * e * r, b * r] as const)
    flat(s, f, e > 0 ? p : p.toReversed(), kolor, lift, glow)
  }
}

/** Dom w częściach: ściany z bali na zrąb, dwie krokwie z wiechą i samotne drzwi z sercem, które zawsze zostają */
function chatka(p: Part): Bryla {
  const {c} = p
  const {s, l, y} = podwozie(p, c.roof, '#8a7050')
  const czolo = '#e8c48e'
  const r = 0.039
  const krok = 0.071
  const [x0, x1] = [-l + 0.065, 0.3]
  const z = 0.232
  // Długa ściana: trzeci bal jest jeszcze niedocięty i siedzi w nim piła
  both(side => {
    const dalej = side > 0 ? 0 : 0.14
    for (const [k, koniec] of [x1 + 0.055, x1 + 0.055, -0.12 + dalej].entries()) {
      const a = x0 - 0.06
      const b = koniec
      const barwa = shade(c.body, [0.92, 1.1, 1][k]!)
      s.barrel((a + b) / 2, y + r + k * krok, side * z, r, b - a, barwa, {sides: 7, cap: czolo})
      // Mech między balami
      if (k)
        s.drobne(() =>
          beam(
            s,
            [a + 0.05, y + k * krok + 0.003, side * (z + 0.026)],
            [b - 0.04, y + k * krok + 0.003, side * (z + 0.026)],
            0.014,
            '#7d9a4a'
          )
        )
      s.drobne(() => {
        for (const [x, e] of [
          [a, -1],
          [b, 1]
        ] as const)
          flat(s, frame([x, y + r + k * krok, side * z], [e, 0, 0]), circle(r * 0.5, 6), '#c98f56', 0.0015)
      })
    }
    const px = -0.12 + dalej
    pila(s, px - 0.1, y + r + 2 * krok, side * z)
  })
  // Krótkie ściany przekładają się z długimi; tylna sięga krokwi
  for (const [x, ile] of [
    [x0, 5],
    [x1, 2]
  ] as const)
    for (let k = 0; k < ile; k++) {
      const h = y + r + krok / 2 + k * krok
      const d = k < 3 ? 0.555 : 0.52
      s.barrel(x, h, 0, r, d, shade(c.body, [1.06, 0.95, 1.12, 1, 0.9][k]!), {along: 'z', sides: 7, cap: czolo})
      s.drobne(() => both(side => flat(s, frame([x, h, (side * d) / 2], [0, 0, side]), circle(r * 0.5, 6), '#c98f56', 0.0015)))
    }
  // Numery montażowe na balach, jak w instrukcji
  s.drobne(() =>
    both(side => {
      for (const [i, x] of [-0.47, 0.17].entries()) {
        const f = frame([x, y + r + krok * (i ? 1 : 0), side * (z + r - 0.001)], [0, 0, side])
        pane(s, f, 0, 0, 0.06, 0.036, '#fff3d8', 0.003)
        const g = {...f, o: place(f, 0, 0, 0.004)}
        if (i)
          flat(
            s,
            g,
            side > 0
              ? [
                  [-0.02, -0.01],
                  [0.004, 0],
                  [-0.02, 0.01]
                ]
              : [
                  [0.02, 0.01],
                  [-0.004, 0],
                  [0.02, -0.01]
                ],
            '#d8432f',
            0
          )
        else for (const a of [-0.014, 0, 0.014]) pane(s, g, a, 0, 0.006, 0.022, '#d8432f')
        if (i) pane(s, g, side * 0.012, 0, 0.016, 0.006, '#d8432f')
      }
    })
  )
  // Więźba: krokwie, kalenica i parę łat
  const swieze = '#dcae74'
  const szczyt = 0.868
  const podstawa = y + 0.245
  const krokwie = [x0 + 0.005, x0 + 0.29] as const
  for (const [i, x] of krokwie.entries()) {
    both(side => {
      // Przednia para stoi na słupkach, bo ściana jeszcze do niej nie dorosła
      if (i) beam(s, [x, y + 0.2, side * (z - 0.005)], [x, podstawa + 0.03, side * (z - 0.005)], 0.034, swieze, 4)
      beam(s, [x, podstawa, side * (z + 0.012)], [x, szczyt, side * -0.012], 0.034, shade(swieze, 1 + i * 0.06), 4)
    })
    beam(s, [x, 0.7, -0.088], [x, 0.7, 0.088], 0.024, shade(swieze, 0.88), 4)
  }
  s.barrel((krokwie[0] + krokwie[1]) / 2, szczyt - 0.012, 0, 0.019, 0.37, shade(swieze, 0.95), {sides: 6, cap: czolo})
  both(side => {
    for (const t of [0.2, 0.45, 0.7]) {
      const [h, d] = [podstawa + (szczyt - podstawa) * t + 0.022, (z + 0.012) * (1 - t) + 0.01]
      s.box((krokwie[0] + krokwie[1]) / 2 + side * (t - 0.4) * 0.06, h, side * d, 0.35, 0.014, 0.03, shade(swieze, 1.14), {bottom: true})
    }
  })
  wiecha(s, krokwie[1] + 0.05, szczyt)
  drzwi(s, 0.49, y, c.accent)
  // Klucz imbusowy i instrukcja, na której brakuje ostatniej strony
  both(side => {
    const [kx, kz] = [side > 0 ? 0.13 : 0.1, side * 0.278]
    s.as({gloss: 0.8}, () => {
      wire(
        s,
        [
          [kx - 0.1, y + 0.012, kz],
          [kx + 0.055, y + 0.128, kz],
          [kx + 0.085, y + 0.088, kz]
        ],
        0.02,
        '#aab1ba',
        6
      )
    })
  })
  s.drobne(() => {
    const f = frame([0.38, y + 0.002, 0.15], [0, 1, 0], [0.3, 0, -1])
    pane(s, f, 0, 0, 0.1, 0.13, '#f7f5ee')
    for (const b of [0.04, 0.022]) pane(s, f, 0, b, 0.07, 0.006, '#8d97a5', 0.001)
    domek(s, f)
  })
  return s
}

/** Rysunek domku w instrukcji */
function domek(s: Bryla, f: Frame): void {
  pane(s, f, 0, -0.035, 0.05, 0.03, '#b87a3a', 0.001)
  flat(
    s,
    f,
    [
      [-0.034, -0.02],
      [0.034, -0.02],
      [0, 0.008]
    ],
    '#d8432f',
    0.0015
  )
}

/** Piła płatnica, która utknęła w połowie bala */
function pila(s: Bryla, x: number, y: number, z: number): void {
  const at = (a: number, h: number, t: number): Vec => [x + t, y + h, z + a]
  s.as({gloss: 0.85}, () => {
    const obrys: [number, number][] = [
      [-0.05, 0.004],
      [0.05, 0.0],
      [0.05, 0.085],
      [-0.05, 0.05]
    ]
    for (const e of [1, -1])
      fan(
        s,
        (e > 0 ? obrys.toReversed() : obrys).map(([a, h]) => at(a, h, e * 0.003)),
        '#cfd6de'
      )
    s.quad(at(-0.05, 0.05, 0.003), at(0.05, 0.085, 0.003), at(0.05, 0.085, -0.003), at(-0.05, 0.05, -0.003), '#e8ecf0')
  })
  s.box(x, y + 0.02, z + 0.035, 0.024, 0.086, 0.03, '#d8432f', {top: '#f0634f'})
}

/** Wiecha na kalenicy: wieniec ze wstążkami, bo dach jest gotowy w jednej trzeciej */
function wiecha(s: Bryla, x: number, y: number): void {
  beam(s, [x - 0.03, y - 0.03, 0], [x - 0.03, y + 0.085, 0], 0.014, '#8a5a30', 5)
  const zielen = ['#4f8f3e', '#6fae4a', '#3f7a34']
  both(side => {
    const f = frame([x - 0.03, y + 0.01, side * 0.001], [0, 0, side])
    const n = 10
    for (let i = 0; i < n; i++) {
      const at = (k: number, q: number, up: number): Vec => {
        const a = (k / n) * Math.PI * 2
        const g = q + (k % 2 ? 0.012 : 0)
        return place(f, Math.cos(a) * g, Math.sin(a) * g, up)
      }
      s.quad(at(i, 0.068, 0), at(i + 1, 0.068, 0), at(i + 1, 0.053, 0.024), at(i, 0.053, 0.024), zielen[i % 3]!)
      s.quad(at(i, 0.053, 0.024), at(i + 1, 0.053, 0.024), at(i + 1, 0.032, 0), at(i, 0.032, 0), shade(zielen[(i + 1) % 3]!, 0.85))
    }
    s.drobne(() => {
      for (const i of [0, 2, 4, 6, 8])
        s.ico(
          ...place(f, Math.cos(i * 0.628 + 0.3) * 0.054, Math.sin(i * 0.628 + 0.3) * 0.054, 0.024),
          0.011,
          ['#d8432f', '#f2c21a', '#f4f1e8'][i % 3]!
        )
    })
  })
  for (const [i, barwa] of ['#d8432f', '#f4f1e8', '#3f6fa8'].entries()) {
    const a = x - 0.06 + i * 0.03
    s.as({sway: 0.12}, () => {
      for (let k = 0; k < 2; k++) {
        const at = (j: number, e: number): Vec => [
          a + e * 0.01 + j * (i - 1) * 0.012,
          y - 0.05 - j * 0.05,
          0.018 * (j % 2 ? 1 : -1) * (i % 2 ? 1 : -1)
        ]
        listek(s, [at(k, -1), at(k + 1, -1), at(k + 1, 1), at(k, 1)], barwa, shade(barwa, 0.9))
      }
    })
  }
}

/** O grubość deski wyżej */
const nad = (v: Vec): Vec => [v[0], v[1] + 0.018, v[2]]

/** Zielone drzwi w samej futrynie, z daszkiem, wycieraczką i lampką: dom zaczyna się od drzwi */
function drzwi(s: Bryla, x: number, y: number, kolor: string): void {
  const [w, h] = [0.2, 0.4]
  const futryna = '#f0e6d0'
  const jasny = shade(kolor, 1.25)
  for (const e of [-1, 1]) s.box(x + e * (w / 2 + 0.016), y, 0, 0.034, h + 0.02, 0.09, futryna, {top: '#ffffff'})
  s.box(x, y + h + 0.004, 0, w + 0.066, 0.034, 0.1, futryna, {bottom: true})
  s.as({gloss: 0.45}, () => {
    for (let i = 0; i < 4; i++)
      s.box(x - w / 2 + (w * (i + 0.5)) / 4, y + 0.012, 0, w / 4 - 0.004, h - 0.01, 0.044, shade(kolor, [1, 1.12, 0.94, 1.06][i]!))
    s.box(x, y + 0.012, 0, w, h - 0.012, 0.03, shade(kolor, 0.6))
  })
  // Próg i stopień na obie strony, bo nie wiadomo, gdzie będzie ogród
  s.box(x, y, 0, w + 0.11, 0.022, 0.3, '#b9b3a6', {top: '#d6d0c2'})
  both(side => {
    const f = frame([x, y + h / 2, side * 0.022], [0, 0, side])
    s.as({neon: 0.35}, () => serce(s, {...f, o: place(f, 0, 0.082)}, 0.045, '#ffe29a', 0.003))
    s.drobne(() => {
      for (const b of [-0.135, 0.155]) {
        slat(s, f, 0, b, w - 0.01, 0.026, 0.008, jasny)
        nity(s, {...f, o: place(f, 0, b, 0.008)}, [-0.08, 0], [0.08, 0], 3, 0.006, '#5d636d')
      }
      // Klamka i dzwonek
      drum(s, {...f, o: place(f, side * 0.078, -0.03)}, 0.011, 0.014, 6, GOLD)
      slat(s, {...f, o: place(f, 0, 0, 0.012)}, side * 0.062, -0.03, 0.04, 0.011, 0.008, GOLD)
      drum(s, frame([x - 0.116, y + 0.2, side * 0.045], [0, 0, side]), 0.01, 0.005, 6, GOLD, '#fff6d0')
      // Wycieraczka w paski
      const m = frame([x, y + 0.023, side * 0.1], [0, 1, 0], [0, 0, -1])
      pane(s, m, 0, 0, 0.15, 0.075, '#a8703d')
      for (const a of [-0.05, -0.017, 0.017, 0.05]) pane(s, m, a, 0, 0.014, 0.075, '#d8432f', 0.001)
    })
    // Lampka nad drzwiami
    s.as({neon: 0.75}, () => s.ico(x + 0.118, y + 0.335, side * 0.062, 0.022, '#ffd98a', {squash: 1.2}))
    s.drobne(() => s.cylinder(x + 0.118, y + 0.355, side * 0.062, 0.03, 0.018, '#33363d', {sides: 6, r2: 0.006}))
  })
  // Daszek z dwóch desek
  both(side => {
    const a: Vec[] = [
      [x - 0.16, y + h + 0.03, side * 0.118],
      [x + 0.16, y + h + 0.03, side * 0.118],
      [x + 0.16, y + h + 0.125, 0],
      [x - 0.16, y + h + 0.125, 0]
    ]
    const [p, q, r, t] = a as [Vec, Vec, Vec, Vec]
    const pas = (k: readonly [Vec, Vec, Vec, Vec], barwa: string): void => {
      if (side > 0) s.quad(...k, barwa)
      else s.quad(k[3], k[2], k[1], k[0], barwa)
    }
    pas([nad(p), nad(q), nad(r), nad(t)], kolor)
    pas([t, r, q, p], shade(kolor, 0.55))
    pas([p, q, nad(q), nad(p)], jasny)
    pas([q, r, nad(r), nad(q)], jasny)
    pas([t, p, nad(p), nad(t)], jasny)
    beam(s, [x, y + h - 0.02, side * 0.045], [x, y + h + 0.04, side * 0.1], 0.018, futryna, 4)
  })
  for (const e of [1, -1]) {
    const f = frame([x + e * 0.13, y + h + 0.03, 0], [e, 0, 0])
    flat(
      s,
      f,
      [
        [-0.1, 0],
        [0.1, 0],
        [0, 0.085]
      ],
      futryna
    )
  }
}

/** Łoś tragarz: bale leżą na siodle między kłonicami z poroża, a na rogach wisi reszta bagażu i pomarańczowy kogut */
function los(p: Part): Bryla {
  const {c} = p
  const {s, l, y} = podwozie(p, '#3f4a38', '#7d9460')
  const futro = c.body
  const ciemne = shade(futro, 0.72)
  const jasne = shade(futro, 1.25)
  const pysk = shade(futro, 1.55)
  const rog = c.accent
  // Tułów z garbem na łopatkach
  waz(
    s,
    [
      [[-0.62, 0.395, 0], 0.06, 0.055],
      [[-0.56, 0.395, 0], 0.15, 0.095],
      [[-0.4, 0.385, 0], 0.19, 0.11],
      [[-0.1, 0.385, 0], 0.185, 0.105],
      [[0.14, 0.395, 0], 0.195, 0.12],
      [[0.27, 0.42, 0], 0.17, 0.125],
      [[0.36, 0.49, 0], 0.115, 0.105],
      [[0.43, 0.6, 0], 0.075, 0.085],
      [[0.455, 0.66, 0], 0.06, 0.06]
    ],
    [ciemne, futro, futro, futro, shade(futro, 1.06), futro, shade(futro, 0.92)],
    9,
    Math.PI / 18
  )
  // Łeb z wielkim nosem i brodą
  waz(
    s,
    [
      [[0.4, 0.655, 0], 0.055, 0.05],
      [[0.45, 0.66, 0], 0.085, 0.085],
      [[0.53, 0.63, 0], 0.072, 0.075],
      [[0.6, 0.59, 0], 0.062, 0.062],
      [[0.65, 0.562, 0], 0.086, 0.088],
      [[0.696, 0.53, 0], 0.088, 0.09],
      [[0.73, 0.505, 0], 0.052, 0.056]
    ],
    [futro, shade(futro, 1.06), futro, jasne, pysk, shade(pysk, 1.08)],
    8,
    Math.PI / 8
  )
  s.as({sway: 0.05}, () =>
    waz(
      s,
      [
        [[0.52, 0.565, 0], 0.03, 0.05],
        [[0.508, 0.5, 0], 0.026, 0.045],
        [[0.5, 0.44, 0], 0.008, 0.012]
      ],
      [ciemne, shade(ciemne, 0.85)],
      5
    )
  )
  both(side => {
    // Nogi jak szczudła i kopyta
    for (const [x, kolano] of [
      [-0.47, -0.02],
      [0.19, 0.018]
    ] as const) {
      waz(
        s,
        [
          [[x, 0.38, side * 0.13], 0.042, 0.06],
          [[x + kolano, 0.285, side * 0.148], 0.03, 0.034],
          [[x, y + 0.03, side * 0.15], 0.024, 0.026]
        ],
        [futro, shade(futro, 1.7)],
        5
      )
      s.drobne(() => s.box(x + 0.008, y, side * 0.15, 0.075, 0.036, 0.062, '#2b241e', {taper: 0.72, top: '#4a4038'}))
    }
    // Oko, dziurka w nosie i uśmiech
    const f = frame([0.498, 0.68, side * 0.066], [0.3, 0.28, side])
    oko(s, f, 0.03, [side * 0.4, -0.1])
    s.drobne(() => {
      wire(s, [place(f, -0.032, 0.036, 0.004), place(f, 0, 0.046, 0.006), place(f, 0.032, 0.034, 0.004)], 0.013, ciemne, 4)
      drum(s, frame([0.708, 0.565, side * 0.052], [0.55, 0.45, side * 0.8]), 0.014, 0.003, 6, '#2a1a12')
      wire(
        s,
        [
          [0.712, 0.495, side * 0.05],
          [0.67, 0.488, side * 0.078],
          [0.62, 0.515, side * 0.072],
          [0.6, 0.54, side * 0.066]
        ],
        0.008,
        '#2a1a12'
      )
    })
    // Uszy
    waz(
      s,
      [
        [[0.43, 0.715, side * 0.06], 0.016, 0.02],
        [[0.4, 0.735, side * 0.115], 0.012, 0.034],
        [[0.375, 0.745, side * 0.165], 0.004, 0.008]
      ],
      [futro, jasne],
      5
    )
    poroze(s, side, rog)
  })
  s.ico(-0.64, 0.42, 0, 0.035, [futro, jasne], {squash: 1.3})
  // Derka w kratę i siodło z dwóch belek
  both(side => {
    const czerwony = '#b83a2e'
    const [a, b] = [-0.36, 0.06]
    const pas = (u0: number, u1: number, h0: number, h1: number, z0: number, z1: number, kolor: string): void => {
      const q: [Vec, Vec, Vec, Vec] = [
        [u0, h0, side * z0],
        [u1, h0, side * z0],
        [u1, h1, side * z1],
        [u0, h1, side * z1]
      ]
      if (side < 0) q.reverse()
      s.quad(...q, kolor)
    }
    pas(a, b, 0.315, 0.42, 0.21, 0.213, czerwony)
    pas(a, b, 0.42, 0.495, 0.213, 0.135, shade(czerwony, 1.12))
    s.drobne(() => {
      for (let i = 0; i < 5; i++) pas(a + 0.03 + i * 0.085, a + 0.05 + i * 0.085, 0.315, 0.42, 0.212, 0.215, i % 2 ? '#f4e3bd' : '#23356b')
      pas(a, b, 0.36, 0.374, 0.2135, 0.2145, '#f4e3bd')
      for (let i = 0; i < 7; i++)
        beam(s, [a + 0.03 + i * 0.06, 0.317, side * 0.211], [a + 0.03 + i * 0.06, 0.29, side * 0.212], 0.009, '#f4e3bd')
    })
  })
  for (const x of KLONICE) {
    s.box(x, 0.474, 0, 0.056, 0.032, 0.48, '#8a5a30', {top: '#b87a3a', bottom: true})
    both(side => klonica(s, x, side, rog))
  }
  // Popręg pod brzuchem
  s.drobne(() => {
    for (const x of [-0.3, 0])
      wire(
        s,
        [
          [x, 0.33, 0.212],
          [x, 0.282, 0.14],
          [x, 0.268, 0],
          [x, 0.282, -0.14],
          [x, 0.33, -0.212]
        ],
        0.016,
        '#5f3c22'
      )
  })
  // Kogut między rogami: ładunek ponadgabarytowy
  s.cylinder(0.45, 0.735, 0, 0.036, 0.018, '#33363d', {sides: 8})
  s.ruch('lampka', 0, 0, 1, () =>
    s.as({neon: 0.8, gloss: 0.8}, () =>
      s.lathe(
        0.45,
        0.753,
        0,
        [
          [0.03, 0],
          [0.03, 0.03],
          [0.018, 0.048],
          [0, 0.052]
        ],
        ['#ff8a1c', '#ffa53a', '#ffc06a'],
        8
      )
    )
  )
  // Trawa i kamień na podłodze, bo las pojechał z nim
  for (const [x, z, r] of [
    [0.55, 0.14, 0.05],
    [-0.66, -0.13, 0.045]
  ] as const)
    s.ico(x, y + 0.004, z, r, ['#8d97a5', '#a5aebb', '#78828f'], {squash: 0.7, jag: 0.15, flat: 0.1, seed: 4})
  s.drobne(() => {
    for (const [x, z] of [
      [0.62, -0.1],
      [0.48, -0.17],
      [-0.56, 0.16],
      [-0.1, 0.02]
    ] as const)
      for (const e of [-1, 0, 1])
        listek(
          s,
          [
            [x + e * 0.018, y, z],
            [x + e * 0.018 + 0.014, y, z + 0.006],
            [x + e * 0.04, y + 0.06 - Math.abs(e) * 0.016, z]
          ],
          '#8fc24a'
        )
    muchomor(s, l - 0.06, y, 0.06, 0.03)
    muchomor(s, l - 0.03, y, 0.115, 0.02)
  })
  return s
}

const KLONICE = [-0.47, -0.16, 0.15] as const

/** Kłonica wycięta jak tyka poroża */
function klonica(s: Bryla, x: number, side: number, rog: string): void {
  const z = side * 0.222
  s.as({gloss: 0.3}, () => {
    waz(
      s,
      [
        [[x, 0.47, z], 0.02, 0.022],
        [[x + 0.008, 0.62, z * 1.04], 0.018, 0.02],
        [[x - 0.012, 0.745, z * 1.1], 0.015, 0.02],
        [[x - 0.036, 0.84, z * 1.13], 0.005, 0.006]
      ],
      [shade(rog, 0.86), rog, shade(rog, 1.14)],
      5
    )
    s.drobne(() =>
      waz(
        s,
        [
          [[x - 0.004, 0.695, z * 1.07], 0.012, 0.014],
          [[x + 0.04, 0.755, z * 1.12], 0.01, 0.012],
          [[x + 0.055, 0.825, z * 1.14], 0.004, 0.004]
        ],
        [rog, shade(rog, 1.14)],
        4
      )
    )
  })
}

/** Łopata poroża z palcami: gruba, więc widać ją z boku i z góry. Zwisa z niej latarnia i czerwona szmatka, a na prawej jest gniazdo. */
function poroze(s: Bryla, side: 1 | -1, rog: string): void {
  // u wzdłuż wagonu, v od łba na zewnątrz i w górę
  const o: Vec = [0.455, 0.72, side * 0.045]
  const at = (u: number, v: number, t = 0): Vec => [o[0] + u, o[1] + v * 0.8 + t * 0.55, o[2] + side * (v * 0.56 - t * 0.83)]
  const obrys: [number, number][] = [
    [0.02, 0.0],
    [0.032, 0.058],
    [0.12, 0.052],
    [0.19, 0.088],
    [0.13, 0.098],
    [0.168, 0.152],
    [0.1, 0.138],
    [0.078, 0.165],
    [0.108, 0.245],
    [0.05, 0.208],
    [0.034, 0.288],
    [-0.008, 0.226],
    [-0.036, 0.298],
    [-0.062, 0.228],
    [-0.1, 0.288],
    [-0.11, 0.212],
    [-0.16, 0.246],
    [-0.148, 0.168],
    [-0.184, 0.158],
    [-0.13, 0.108],
    [-0.05, 0.075],
    [-0.02, 0.055],
    [-0.02, 0.0]
  ]
  const srodek: [number, number] = [-0.01, 0.13]
  const n = obrys.length
  s.as({gloss: 0.35}, () => {
    for (let i = 0; i < n; i++) {
      const [a, b] = [obrys[i]!, obrys[(i + 1) % n]!]
      const g: [Vec, Vec, Vec] = [at(...srodek, 0.004), at(...a, 0.014), at(...b, 0.014)]
      const d: [Vec, Vec, Vec] = [at(...srodek, -0.018), at(...b, -0.008), at(...a, -0.008)]
      const k: [Vec, Vec, Vec, Vec] = [at(...a, -0.008), at(...b, -0.008), at(...b, 0.014), at(...a, 0.014)]
      if (side < 0) for (const q of [g, d, k]) q.reverse()
      s.tri(...g, i % 2 ? rog : shade(rog, 1.1))
        .tri(...d, shade(rog, 0.72))
        .quad(...k, shade(rog, 1.22))
    }
  })
  if (side > 0) {
    // Gniazdo z pisklęciem
    const [gx, gy, gz] = at(-0.05, 0.13, 0.042)
    s.drobne(() => {
      owal(
        s,
        [
          [0.04, 0.034, gy - 0.008],
          [0.052, 0.046, gy + 0.018],
          [0.036, 0.03, gy + 0.02],
          [0, 0, gy + 0.008]
        ],
        ['#8a6a3a', '#a8864a', '#5f4626'],
        {x: gx, z: gz, n: 8}
      )
      s.ico(gx, gy + 0.034, gz, 0.024, ['#ffd84d', '#ffe27a'])
      s.cylinder(gx + 0.022, gy + 0.034, gz, 0.007, 0.012, '#e8632a', {sides: 4, r2: 0})
      for (const e of [-1, 1]) s.box(gx + 0.016, gy + 0.04, gz + e * 0.012, 0.007, 0.007, 0.005, '#16181d')
    })
  }
  // Latarnia kiwa się na palcu z przodu, czerwona szmatka ostrzega z tyłu
  const [hx, hy, hz] = at(0.185, 0.088)
  s.ruch('wahacz', hx, hy, 0.22, () => {
    beam(s, [hx, hy, hz], [hx, hy - 0.035, hz], 0.007, '#33363d', 4)
    s.cylinder(hx, hy - 0.05, hz, 0.026, 0.018, '#33363d', {sides: 6, r2: 0.008})
    s.as({neon: 0.8}, () => s.cylinder(hx, hy - 0.095, hz, 0.02, 0.045, '#ffd27a', {sides: 6}))
    s.cylinder(hx, hy - 0.105, hz, 0.026, 0.01, '#33363d', {sides: 6})
  })
  const [rx, ry, rz] = at(-0.155, 0.235)
  s.as({sway: 0.1}, () => {
    listek(
      s,
      [
        [rx, ry + 0.004, rz - 0.022],
        [rx, ry + 0.004, rz + 0.022],
        [rx - 0.012, ry - 0.09, rz + 0.026],
        [rx - 0.012, ry - 0.07, rz],
        [rx - 0.012, ry - 0.09, rz - 0.018]
      ],
      '#e0453a'
    )
    listek(
      s,
      [
        [rx - 0.02, ry + 0.004, rz],
        [rx + 0.02, ry + 0.002, rz],
        [rx + 0.016, ry - 0.082, rz + 0.008],
        [rx - 0.02, ry - 0.07, rz + 0.008]
      ],
      '#c9362b'
    )
  })
}

function muchomor(s: Bryla, x: number, y: number, z: number, r: number): void {
  s.cylinder(x, y, z, r * 0.45, r * 1.3, '#f7efdd', {sides: 5, r2: r * 0.35})
  s.lathe(
    x,
    y + r * 1.15,
    z,
    [
      [r, 0],
      [r * 0.75, r * 0.5],
      [0, r * 0.8]
    ],
    ['#d8322a', '#e84a3a'],
    7
  )
  for (const a of [0.4, 2.6, 4.6])
    s.box(x + Math.cos(a) * r * 0.6, y + r * 1.62, z + Math.sin(a) * r * 0.6, r * 0.26, r * 0.14, r * 0.26, '#ffffff')
}

export const BALE: Projekty = {
  'towarowy-chatka': {model: chatka, loze: [{x: -0.135, half: 0.385, z: 0.19, dno: 0.2, gora: 0.68}]},
  'towarowy-los': {model: los, loze: [{x: -0.165, half: 0.43, z: 0.192, dno: 0.507, gora: 0.845}]}
}
