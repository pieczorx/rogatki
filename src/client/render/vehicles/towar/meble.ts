import {shade, type Vec} from '../../kit.ts'
import type {Bryla} from '../bryla.ts'
import {write} from '../letters.ts'
import type {Part} from '../livery.ts'
import {beam, both, circle, drum, flat, type Frame, frame, GOLD, IRON, pane, place, rim, slat, STEEL, turned, wire} from '../parts.ts'
import {gwiazdka, listek, odwrotnie, owal, plyta, podwozie} from './czesci.ts'
import type {Projekty} from './projekt.ts'

/** Prostokąt do `plyta`: od a0 do a1 i od b0 do b1 */
const prostokat = (a0: number, b0: number, a1: number, b1: number): [number, number][] => [
  [a0, b0],
  [a1, b0],
  [a1, b1],
  [a0, b1]
]

/** Fotel wujka: nikt go nie zniósł po schodach, więc jedzie na dachu */
function fotel(s: Bryla, x: number, y: number, kolor: string): void {
  const jasny = shade(kolor, 1.2)
  s.as({gloss: 0.05}, () => {
    s.bevel(x, y + 0.02, 0, 0.17, 0.065, 0.21, kolor, {r: 0.014, top: jasny, bottom: true})
    s.bevel(x - 0.07, y + 0.07, 0, 0.05, 0.125, 0.2, kolor, {r: 0.016, top: jasny})
    both(side => s.bevel(x + 0.012, y + 0.07, side * 0.092, 0.15, 0.048, 0.04, shade(kolor, 0.85), {r: 0.012, top: kolor}))
    s.bevel(x + 0.02, y + 0.083, 0, 0.12, 0.02, 0.135, '#f4e9cf', {r: 0.008})
  })
  s.drobne(() => {
    for (const a of [-0.065, 0.065]) both(side => s.box(x + a, y, side * 0.085, 0.018, 0.022, 0.018, '#5e3a1c'))
    const f = frame([x - 0.044, y + 0.14, 0], [1, 0, 0])
    for (const a of [-0.05, 0, 0.05]) for (const b of [-0.012, 0.024]) pane(s, f, a, b, 0.01, 0.01, '#f2d27a', 0.002)
  })
}

/** Rower z kierownicą w górze, powieszony na burcie w punkcie (x, y) */
function rower(s: Bryla, x: number, y: number, z: number, kolor: string): void {
  const side = Math.sign(z)
  const at = (a: number, b: number): Vec => [x + a, y + b, z + side * 0.006]
  const r = 0.078
  for (const a of [-0.13, 0.13]) {
    const f = frame([x + a, y, z], [0, 0, side])
    turned(
      s,
      f,
      [
        [r, 0],
        [r, 0.012],
        [r * 0.82, 0.012],
        [r * 0.82, 0]
      ],
      11,
      ['#23252b', '#3a3d45', '#9aa1ab']
    )
    s.drobne(() => {
      for (let i = 0; i < 4; i++) {
        const k = (i / 4) * Math.PI + 0.3
        const [p, q] = [Math.cos(k) * r * 0.85, Math.sin(k) * r * 0.85]
        beam(s, at(a - p, -q), at(a + p, q), 0.004, '#d5dae0')
      }
    })
  }
  for (const [a, b] of [
    [at(-0.13, 0), at(-0.05, 0.085)],
    [at(-0.13, 0), at(-0.02, 0.005)],
    [at(-0.02, 0.005), at(-0.058, 0.11)],
    [at(-0.02, 0.005), at(0.085, 0.085)],
    [at(-0.05, 0.085), at(0.085, 0.09)],
    [at(0.13, 0), at(0.075, 0.135)]
  ] as const)
    beam(s, a, b, 0.012, kolor, 4)
  s.drobne(() => {
    s.box(x - 0.062, y + 0.108, z + side * 0.006, 0.056, 0.013, 0.02, '#5e3a1c', {bottom: true})
    beam(s, at(0.075, 0.135), at(0.04, 0.15), 0.012, '#23252b', 4)
    drum(s, frame(at(-0.02, 0.005), [0, 0, side]), 0.02, 0.008, 7, '#8d97a5')
  })
}

/** Cały dobytek wujka: pod plandeką i przed nią meble, na wierzchu fotel, lampa i kaktus, a na desce kreski za każdy kurs */
function wujek(p: Part): Bryla {
  const {c} = p
  const {s, l, y} = podwozie(p, '#33363d', shade(c.roof, 1.15))
  const jasny = shade(c.body, 1.22)
  // Burty z desek na kłonicach
  both(side => {
    for (const [i, b] of [0.014, 0.09].entries())
      s.box(0, y + b, side * 0.226, 2 * l - 0.04, 0.066, 0.02, shade(c.roof, 1.1 + i * 0.16), {top: shade(c.roof, 1.5), bottom: true})
    for (const x of [-l + 0.05, -0.12, 0.22, l - 0.05])
      s.box(x, y - 0.03, side * 0.241, 0.034, 0.215, 0.018, c.accent, {top: shade(c.accent, 1.2)})
  })
  for (const e of [1, -1]) s.box(e * (l - 0.02), y + 0.014, 0, 0.022, 0.142, 0.45, shade(c.roof, 1.18), {top: shade(c.roof, 1.5)})
  // Pięć kresek: jedziemy już piąty raz
  s.drobne(() =>
    both(side => {
      const f = frame([-0.36, y + 0.047, side * 0.2365], [0, 0, side])
      for (const a of [-0.045, -0.015, 0.015, 0.045]) pane(s, f, a, 0, 0.009, 0.05, '#fffdf2', 0.001)
      flat(
        s,
        f,
        [
          [-0.07, -0.022],
          [0.066, 0.014],
          [0.07, 0.024],
          [-0.066, -0.012]
        ],
        '#fffdf2',
        0.002
      )
    })
  )
  // Plandeka: trochę klapnięta między pałąkami, boki podwinięte
  const wezly = [-l + 0.02, -0.46, -0.28, -0.11]
  const przekroj = [
    [0.243, 0.255],
    [0.243, 0.425],
    [0.17, 0.515],
    [0, 0.545],
    [-0.17, 0.515],
    [-0.243, 0.425],
    [-0.243, 0.255]
  ] as const
  const at = (i: number, k: number, d = 0): Vec => {
    const [z, h] = przekroj[k]!
    const klap = i % 3 && k > 0 && k < 6 ? 0.01 : 0
    return [wezly[i]!, y + h - klap - d, z * (1 - d * 2)]
  }
  s.as({gloss: 0.15}, () => {
    for (let i = 0; i < 3; i++)
      for (let k = 0; k < 6; k++) {
        const kolor = shade(c.body, [1.12, 1.28, 1.4, 1.36, 1.24, 1.1][k]! * (i === 1 ? 0.96 : 1))
        s.quad(at(i, k), at(i + 1, k), at(i + 1, k + 1), at(i, k + 1), kolor)
        s.quad(at(i, k + 1, 0.006), at(i + 1, k + 1, 0.006), at(i + 1, k, 0.006), at(i, k, 0.006), shade(c.body, 0.7))
      }
    for (let k = 1; k < 5; k++) s.tri(at(0, 0), at(0, k), at(0, k + 1), c.body)
    s.tri(at(0, 0), at(0, 5), at(0, 6), c.body)
    both(side =>
      s.barrel((wezly[0]! + wezly[3]!) / 2, y + 0.25, side * 0.243, 0.022, wezly[3]! - wezly[0]!, jasny, {
        sides: 6,
        cap: shade(c.body, 0.7)
      })
    )
  })
  s.drobne(() =>
    both(side => {
      const f = frame([(wezly[0]! + wezly[3]!) / 2, y + 0.345, side * 0.243], [0, 0, side])
      write(s, f, 'PRZEPROWADZKA', 0.037, '#fffdf2', {bold: 1.4})
      // Łata, bo plandeka też jedzie piąty raz
      const g = frame([-0.545, y + 0.463, side * 0.2065], [0, 0.73, side * 0.9])
      pane(s, g, 0, 0, 0.09, 0.08, c.accent, 0.006)
      for (const a of [-0.045, 0.045]) for (const b of [-0.025, 0.025]) pane(s, g, a, b, 0.02, 0.005, '#fffdf2', 0.008)
      for (const x of [wezly[0]! + 0.06, -0.36, wezly[3]! - 0.05])
        beam(s, [x, y + 0.235, side * 0.252], [x, y + 0.14, side * 0.247], 0.008, '#e9dcb8')
    })
  )
  both(side => {
    for (const x of [wezly[0]! + 0.012, wezly[3]! - 0.012]) beam(s, [x, y + 0.1, side * 0.222], [x, y + 0.43, side * 0.23], 0.018, STEEL, 4)
  })
  // Na dachu
  const dach = y + 0.538
  s.box(-0.34, dach - 0.008, 0, 0.5, 0.014, 0.2, '#c99a5f', {top: '#dcb27a', bottom: true})
  fotel(s, -0.34, dach + 0.006, '#c9483a')
  s.drobne(() => {
    for (const x of [-0.385, -0.285])
      both(side =>
        wire(
          s,
          [
            [x, y + 0.12, side * 0.252],
            [x, y + 0.44, side * 0.252],
            [x, dach + 0.05, side * 0.118],
            [x, dach + 0.128, side * 0.1],
            [x, dach + 0.13, 0]
          ],
          0.01,
          '#d9b06a',
          4
        )
      )
  })
  // Lampa z abażurem, zawsze zapalona, bo nikt nie pamięta, gdzie ma wyłącznik
  const lx = -0.17
  s.cylinder(lx, dach, 0.03, 0.035, 0.012, IRON, {sides: 8})
  beam(s, [lx, dach, 0.03], [lx - 0.01, dach + 0.17, 0.03], 0.012, GOLD, 4)
  s.as({neon: 0.45}, () =>
    s.lathe(
      lx - 0.01,
      dach + 0.14,
      0.03,
      [
        [0.07, 0],
        [0.036, 0.09],
        [0, 0.09]
      ],
      [c.accent, shade(c.accent, 1.3)],
      9
    )
  )
  s.drobne(() => {
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2
      s.box(lx - 0.01 + Math.cos(a) * 0.066, dach + 0.124, 0.03 + Math.sin(a) * 0.066, 0.008, 0.018, 0.008, '#c9483a')
    }
  })
  // Kaktus przeżył wszystkie pięć kursów
  const kx = -0.52
  s.cylinder(kx, dach, -0.02, 0.03, 0.045, '#b8583a', {sides: 7, r2: 0.04, top: '#4a3626'})
  owal(
    s,
    [
      [0.024, 0.024, dach + 0.045],
      [0.031, 0.031, dach + 0.09],
      [0.026, 0.026, dach + 0.145],
      [0, 0, dach + 0.168]
    ],
    ['#3f8f4a', '#4fa55a', '#5fb568'],
    {x: kx, z: -0.02, n: 7}
  )
  for (const e of [1, -1]) {
    const o: Vec = [kx, dach + 0.085 + e * 0.014, -0.02 + e * 0.02]
    wire(s, [o, [kx, o[1] + 0.005, o[2] + e * 0.035], [kx, o[1] + 0.045, o[2] + e * 0.038]], 0.024, '#4fa55a', 5)
  }
  s.drobne(() => gwiazdka(s, frame([kx, dach + 0.168, -0.02], [0, 1, 0], [1, 0, 0]), 0.022, 5, '#ff7ab0', {lift: 0.003}))
  // Materac w paski robi za przednią ścianę
  const mx = l - 0.085
  const m = frame([mx - 0.035, y + 0.006, 0], [1, 0.05, 0])
  s.as({gloss: 0}, () => {
    plyta(
      s,
      m,
      [
        [-0.2, 0],
        [0.2, 0],
        [0.215, 0.02],
        [0.215, 0.395],
        [0.2, 0.415],
        [-0.2, 0.415],
        [-0.215, 0.395],
        [-0.215, 0.02]
      ],
      0.07,
      '#f2eee2',
      {brzeg: '#dfe6ee'}
    )
    for (const [f, up] of [
      [m, 0.071],
      [odwrotnie(m), 0.001]
    ] as const)
      for (const a of [-0.17, -0.102, -0.034, 0.034, 0.102, 0.17]) pane(s, f, a, 0.21, 0.03, 0.4, jasny, up)
  })
  s.drobne(() => {
    for (const b of [0.14, 0.31]) {
      for (const up of [-0.003, 0.074]) pane(s, up > 0 ? m : odwrotnie(m), 0, b, 0.436, 0.012, '#c8483a', Math.abs(up))
      both(side => beam(s, place(m, side * 0.217, b, -0.002), place(m, side * 0.217, b, 0.074), 0.012, '#c8483a'))
    }
  })
  // Na jednej burcie rower, na drugiej zwinięty dywan
  rower(s, 0.22, y + 0.092, 0.254, '#d8432f')
  const dz = -0.266
  s.barrel(0.2, y + 0.088, dz, 0.022, 0.52, '#a83a4a', {sides: 7, cap: '#e8c9a0'})
  s.drobne(() => {
    for (const a of [-0.2, -0.12, 0.12, 0.2]) s.barrel(0.2 + a, y + 0.088, dz, 0.0228, 0.03, '#e8c14a', {sides: 7})
    for (const a of [-0.05, 0.05]) beam(s, [0.2 + a, y + 0.15, -0.238], [0.2 + a, y + 0.06, dz - 0.02], 0.01, '#f0e2b6', 4)
    for (const e of [1, -1])
      for (const k of [-0.012, 0, 0.012])
        beam(s, [0.2 + e * 0.26, y + 0.088 + k, dz], [0.2 + e * 0.285, y + 0.08 + k, dz], 0.005, '#f4e9cf')
  })
  return s
}

/** Kawałek dachu nad szczytem domu: dwa spady po `szer` długości */
function okap(s: Bryla, x: number, y: number, szer: number, kolor: string): void {
  both(side => {
    const [dz, dy] = [0.262, 0.33]
    const d = Math.hypot(dz, dy)
    const f = frame([x, y, side * dz], [0, dz / d, (side * dy) / d])
    plyta(s, f, prostokat(-szer / 2, 0, szer / 2, d + 0.006), 0.022, kolor, {tyl: shade(kolor, 0.7), brzeg: shade(kolor, 1.25)})
    s.drobne(() => {
      for (let i = 0; i < 5; i++) slat(s, f, 0, (d * (i + 0.5)) / 5 - 0.03, szer, 0.012, 0.03, shade(kolor, 0.82))
    })
  })
}

/** Domek jak dla lalek: dwa szczyty z tapetą, jedna ściana z oknami, a z drugiej strony buty gości przy wejściu */
function pokoj(p: Part): Bryla {
  const {c} = p
  const {s, l, y} = podwozie(p, '#5b4a42', '#c08a54')
  const [hx, hz] = [l - 0.035, 0.235]
  const tapeta = c.body
  const wzor = shade(tapeta, 1.13)
  const biel = c.roof
  s.as({gloss: 0.1}, () => {
    // Klepka i dywan
    s.drobne(() => {
      const f = frame([0, y, 0], [0, 1, 0], [0, 0, -1])
      for (let i = 0; i < 9; i++)
        for (const k of [0, 1]) pane(s, f, -0.58 + i * 0.145 + (k ? 0.07 : 0), k * 0.2 - 0.1, 0.07, 0.19, '#d8a56b', 0.001)
      pane(s, f, 0, 0.01, 0.9, 0.34, shade(c.accent, 0.8), 0.003)
      pane(s, f, 0, 0.01, 0.84, 0.28, '#f2e2bd', 0.004)
      pane(s, f, 0, 0.01, 0.78, 0.22, c.accent, 0.005)
      for (const a of [-0.26, 0, 0.26]) gwiazdka(s, {...f, o: place(f, a, 0.01)}, 0.09, 4, '#f2e2bd', {lift: 0.006, wglebienie: 0.55})
      for (const e of [1, -1]) for (let i = 0; i < 7; i++) pane(s, f, e * 0.462, 0.01 + (i - 3) * 0.05, 0.024, 0.01, '#f2e2bd', 0.003)
    })
    // Szczyty
    const szczyt = [
      [-hz, 0],
      [hz, 0],
      [hz, 0.37],
      [0, 0.67],
      [-hz, 0.37]
    ] as const
    for (const e of [1, -1]) {
      plyta(s, frame([e * hx, y, 0], [e, 0, 0]), szczyt, 0.03, biel, {tyl: tapeta, brzeg: shade(biel, 0.92)})
      okap(s, e * (hx + 0.002), y + 0.355, 0.13, c.accent)
      const w = frame([e * hx, y, 0], [-e, 0, 0])
      for (const a of [-0.18, -0.09, 0, 0.09, 0.18])
        pane(s, w, a, 0.11 + (0.47 - Math.abs(a) * 0.9) / 2, 0.034, 0.47 - Math.abs(a) * 0.9, wzor, 0.002)
      pane(s, w, 0, 0.05, 2 * hz - 0.005, 0.1, biel, 0.003)
      slat(s, w, 0, 0.108, 2 * hz - 0.005, 0.016, 0.01, c.accent)
      // Belki w szczycie
      s.drobne(() => {
        const z = frame([e * (hx + 0.03), y, 0], [e, 0, 0])
        slat(s, z, 0, 0.36, 2 * hz, 0.022, 0.008, c.accent)
        slat(s, z, 0, 0.02, 2 * hz, 0.04, 0.01, '#9a8f88')
        slat(s, z, 0, 0.5, 0.022, 0.26, 0.008, c.accent)
      })
    }
  })
  s.box(0, y + 0.635, 0, 2 * hx, 0.028, 0.028, '#8a5a30', {bottom: true, top: '#b07a46'})
  // Wejście: drzwi, wycieraczka i tabliczka
  const d = frame([hx + 0.03, y, 0.08], [1, 0, 0])
  s.as({gloss: 0.5}, () => {
    pane(s, d, 0, 0.155, 0.15, 0.28, c.accent, 0.006)
    rim(s, d, 0, 0.155, 0.14, 0.27, 0.016, 0.014, '#ffffff')
  })
  s.drobne(() => {
    rim(s, d, 0, 0.09, 0.075, 0.08, 0.008, 0.008, shade(c.accent, 0.8))
    for (const b of [0.2, 0.245]) pane(s, d, 0, b, 0.08, 0.036, '#ffe29a', 0.008, 1)
    drum(s, {...d, o: place(d, 0.052, 0.14, 0.006)}, 0.01, 0.014, 6, GOLD)
    const t = frame([hx + 0.032, y + 0.215, -0.12], [1, 0, 0])
    pane(s, t, 0, 0, 0.16, 0.07, '#8a5a30', 0.004)
    write(s, t, 'GOŚĆ', 0.036, '#fff3d0', {lift: 0.006})
    // Doniczka pod drzwiami
    s.cylinder(hx + 0.052, y - 0.002, -0.12, 0.022, 0.03, '#b8583a', {sides: 6, r2: 0.028})
    s.ico(hx + 0.052, y + 0.055, -0.12, 0.034, ['#5f9a4a', '#6fae55', '#e85a7a'], {jag: 0.1})
  })
  // Drugi szczyt: okrągłe okno z sercem
  const o = frame([-hx - 0.03, y + 0.24, 0], [-1, 0, 0])
  drum(s, o, 0.1, 0.01, 12, '#ffffff')
  flat(s, o, circle(0.082, 12), '#ffe29a', 0.011, 1)
  s.drobne(() => {
    slat(s, o, 0, 0, 0.014, 0.17, 0.016, '#ffffff')
    slat(s, o, 0, 0, 0.17, 0.014, 0.016, '#ffffff')
  })
  // Obraz z widokiem na góry i kukułka na wewnętrznych ścianach
  const a = frame([-hx, y + 0.28, 0], [1, 0, 0])
  rim(s, a, 0, 0, 0.2, 0.14, 0.02, 0.018, GOLD)
  pane(s, a, 0, 0, 0.2, 0.14, '#a9d8ee', 0.004)
  flat(
    s,
    a,
    [
      [-0.1, -0.07],
      [0.1, -0.07],
      [0.1, -0.02],
      [0.05, 0.03],
      [0.0, -0.01],
      [-0.04, 0.045],
      [-0.1, -0.03]
    ],
    '#5f8f6a',
    0.006
  )
  s.drobne(() => {
    drum(s, {...a, o: place(a, 0.065, 0.045, 0.005)}, 0.014, 0.002, 7, '#ffd23a')
    flat(
      s,
      a,
      [
        [-0.058, 0.02],
        [-0.022, 0.02],
        [-0.04, 0.045]
      ],
      '#ffffff',
      0.0075
    )
  })
  const k = frame([hx, y + 0.3, 0], [-1, 0, 0])
  s.drobne(() => {
    plyta(
      s,
      k,
      [
        [-0.05, -0.05],
        [0.05, -0.05],
        [0.05, 0.03],
        [0, 0.075],
        [-0.05, 0.03]
      ],
      0.03,
      '#8a5a30',
      {brzeg: '#5e3a1c'}
    )
    flat(s, k, circle(0.034, 9), '#fff8e0', 0.032)
    pane(s, k, 0, 0.012, 0.006, 0.026, '#23252b', 0.034)
    pane(s, k, 0.008, 0, 0.02, 0.006, '#23252b', 0.034)
    for (const e of [-0.025, 0.025]) beam(s, place(k, e, -0.05, 0.015), place(k, e, -0.13 - e, 0.015), 0.005, GOLD)
    for (const e of [-0.025, 0.025]) s.cylinder(...place(k, e, -0.16 - e, 0.015), 0.008, 0.03, '#5e3a1c', {sides: 5})
  })
  // Ściana z trzema oknami: przez nie też widać meble
  const zs = -hz + 0.012
  const okna = [-0.415, 0, 0.415]
  s.as({gloss: 0.1}, () => {
    s.box(0, y, zs, 2 * hx, 0.115, 0.024, biel, {top: '#ffffff'})
    s.box(0, y + 0.345, zs, 2 * hx, 0.045, 0.024, biel, {top: c.accent, bottom: true})
    for (const x of [-hx + 0.014, -0.2075, 0.2075, hx - 0.014]) s.box(x, y + 0.115, zs, Math.abs(x) > 0.3 ? 0.03 : 0.056, 0.23, 0.024, biel)
    const w = frame([0, y, zs + 0.012], [0, 0, 1])
    pane(s, w, 0, 0.057, 2 * hx, 0.112, biel, 0.002)
    slat(s, w, 0, 0.108, 2 * hx, 0.016, 0.01, c.accent)
    pane(s, w, 0, 0.367, 2 * hx, 0.044, tapeta, 0.002)
    for (const x of [-0.2075, 0.2075]) pane(s, w, x, 0.23, 0.056, 0.23, tapeta, 0.002)
    const z = frame([0, y, zs - 0.012], [0, 0, -1])
    slat(s, z, 0, 0.02, 2 * hx, 0.04, 0.01, '#9a8f88')
    for (const x of okna) {
      slat(s, z, x, 0.1, 0.38, 0.018, 0.016, '#ffffff')
      s.box(x, y + 0.115, zs, 0.012, 0.23, 0.014, '#ffffff')
      s.box(x, y + 0.255, zs, 0.36, 0.012, 0.014, '#ffffff', {bottom: true})
      // Firanki upięte na boki
      both(e =>
        listek(
          s,
          [
            [x + e * 0.178, y + 0.34, zs + 0.018],
            [x + e * 0.178, y + 0.13, zs + 0.018],
            [x + e * 0.14, y + 0.17, zs + 0.03],
            [x + e * 0.125, y + 0.24, zs + 0.03],
            [x + e * 0.04, y + 0.34, zs + 0.018]
          ],
          c.accent,
          shade(c.accent, 1.15)
        )
      )
      s.drobne(() => {
        s.box(x, y + 0.045, zs - 0.032, 0.3, 0.04, 0.034, '#8a5a30', {top: '#4a3626', bottom: true})
        for (const [i, e] of [-0.11, -0.055, 0, 0.055, 0.11].entries())
          s.lathe(
            x + e,
            y + 0.08,
            zs - 0.032,
            [
              [0.014, 0],
              [0.026, 0.022],
              [0, 0.04]
            ],
            ['#4f8f4a', ['#e8485a', '#fff3d8', '#f2c230'][(i + Math.round(x * 3 + 3)) % 3]!],
            5
          )
      })
    }
  })
  // Lampa na belce buja się w drodze
  s.ruch('wahacz', 0.0, y + 0.64, 0.16, () => {
    beam(s, [0, y + 0.64, 0], [0, y + 0.54, 0], 0.008, '#23252b', 4)
    s.as({gloss: 0.3}, () =>
      s.lathe(
        0,
        y + 0.47,
        0,
        [
          [0.078, 0],
          [0.066, 0.032],
          [0.022, 0.07],
          [0, 0.074]
        ],
        [c.accent, shade(c.accent, 1.2), shade(c.accent, 1.35)],
        10
      )
    )
    s.as({neon: 0.9}, () => s.ico(0, y + 0.474, 0, 0.032, '#ffe9a8'))
  })
  // Komin i antena
  s.box(hx - 0.02, y + 0.46, 0.12, 0.08, 0.24, 0.08, '#b5563c', {bottom: true})
  s.box(hx - 0.02, y + 0.7, 0.12, 0.098, 0.022, 0.098, '#8f4230', {top: '#3a2a26', bottom: true})
  s.drobne(() => {
    beam(s, [-hx, y + 0.66, 0], [-hx, y + 0.775, 0], 0.01, STEEL, 4)
    for (const [b, w] of [
      [0.77, 0.07],
      [0.745, 0.09],
      [0.72, 0.11]
    ] as const)
      beam(s, [-hx, y + b, -w], [-hx, y + b, w], 0.007, STEEL)
  })
  // Goście zdjęli buty
  s.drobne(() => {
    for (const [i, kolor] of ['#8a3a2c', '#2f5f8a', '#3a3d45', '#d8527a'].entries())
      for (const e of [-0.02, 0.02]) {
        const x = -0.42 + i * 0.27 + e
        const z = 0.212 + (i === 2 && e > 0 ? 0.006 : 0)
        s.box(x, y, z, 0.028, 0.01, 0.06, '#23252b')
        s.box(x, y + 0.01, z + 0.012, 0.026, 0.034, 0.03, kolor, {top: '#1d1f24', taper: 0.9})
        s.box(x, y + 0.01, z - 0.016, 0.026, 0.016, 0.028, shade(kolor, 1.15), {taper: 0.8})
      }
  })
  return s
}

/** Płaszcz na wieszaku, szeroki wzdłuż wagonu; `h` to haczyk */
function plaszcz(s: Bryla, x: number, h: number, z: number, kolor: string, futro = false): void {
  const f = frame([x, h, z - 0.02], [0, 0, 1])
  plyta(
    s,
    f,
    futro
      ? [
          [-0.115, -0.28],
          [-0.06, -0.3],
          [0, -0.28],
          [0.06, -0.3],
          [0.115, -0.28],
          [0.1, -0.09],
          [0.04, -0.035],
          [-0.04, -0.035],
          [-0.1, -0.09]
        ]
      : [
          [-0.095, -0.31],
          [0.095, -0.31],
          [0.07, -0.15],
          [0.095, -0.08],
          [0.035, -0.04],
          [-0.035, -0.04],
          [-0.095, -0.08],
          [-0.07, -0.15]
        ],
    0.042,
    kolor,
    {brzeg: shade(kolor, 0.8)}
  )
  s.drobne(() => {
    beam(s, [x, h + 0.008, z], [x, h - 0.04, z], 0.007, STEEL)
    both(side => {
      const g = frame([x, h, z + side * 0.021], [0, 0, side])
      for (const e of [1, -1]) {
        const klapa: [number, number][] = [
          [0, -0.13],
          [e * 0.034, -0.06],
          [e * 0.02, -0.042],
          [0, -0.06]
        ]
        flat(s, g, e > 0 ? klapa : klapa.toReversed(), shade(kolor, futro ? 1.35 : 1.25), 0.002)
      }
      for (const b of [-0.15, -0.2, -0.25]) pane(s, g, 0.012, b, 0.012, 0.012, futro ? '#3a2a1e' : GOLD, 0.002)
    })
  })
}

/** Szafa, która gra: na górze gramofon, w środku meble i płaszcze, a za nimi przejście tam, gdzie pada śnieg */
function szafa(p: Part): Bryla {
  const {c} = p
  const {s, y} = podwozie(p, '#2f2620', '#5a3a24')
  const [hx, hz] = [0.69, 0.212]
  const jasny = shade(c.body, 1.3)
  const ciemny = c.roof
  const podloga = y + 0.122
  const gora = y + 0.53
  s.as({gloss: 0.65}, () => {
    // Nogi i szuflady
    for (const x of [-hx + 0.05, hx - 0.05])
      both(side => s.ico(x, y + 0.018, side * (hz - 0.035), 0.042, [c.accent, shade(c.accent, 0.85)], {squash: 0.7}))
    s.box(0, y + 0.028, 0, 2 * hx, 0.094, 2 * hz, c.body, {top: shade(ciemny, 1.3), bottom: true})
    both(side => {
      s.box(0, y + 0.112, side * hz, 2 * hx + 0.03, 0.016, 0.022, jasny, {bottom: true, top: shade(jasny, 1.15)})
      s.box(0, y + 0.026, side * hz, 2 * hx + 0.03, 0.014, 0.022, ciemny, {bottom: true})
      const f = frame([0, y + 0.076, side * hz], [0, 0, side])
      for (const a of [-0.45, 0, 0.45]) {
        rim(s, f, a, 0, 0.39, 0.036, 0.012, 0.01, jasny)
        s.drobne(() => {
          for (const e of [-0.1, 0.1]) drum(s, {...f, o: place(f, a + e, 0)}, 0.011, 0.018, 6, c.accent, shade(c.accent, 1.3))
        })
      }
    })
    // Boki z płycinami i narożniki
    for (const e of [1, -1]) {
      s.box(e * (hx - 0.014), podloga, 0, 0.028, gora - podloga, 2 * hz, c.body)
      const f = frame([e * hx, (podloga + gora) / 2, 0], [e, 0, 0])
      for (const b of [-0.1, 0.1]) rim(s, f, 0, b, 0.3, 0.13, 0.018, 0.014, jasny)
      s.drobne(() => gwiazdka(s, {...f, o: place(f, 0, 0.1)}, 0.045, 6, c.accent, {lift: 0.004}))
      both(side => {
        s.cylinder(e * (hx - 0.022), podloga, side * (hz - 0.012), 0.024, gora - podloga, jasny, {sides: 7, r2: 0.021})
        if (e > 0) s.box(0.345, podloga, side * (hz - 0.012), 0.028, gora - podloga, 0.024, jasny)
      })
    }
    // Gzyms bez dachu: z góry widać, co się zmieściło
    both(side => {
      s.box(0, gora, side * (hz - 0.016), 2 * hx + 0.03, 0.026, 0.044, c.body, {bottom: true})
      s.box(0, gora + 0.026, side * (hz - 0.012), 2 * hx + 0.07, 0.02, 0.064, jasny, {bottom: true, top: shade(jasny, 1.12)})
      const f = frame([0, gora + 0.046, side * (hz - 0.016)], [0, 0, side])
      const luk = (q: number): [number, number][] => [
        [-0.24 * q, 0],
        [0.24 * q, 0],
        [0.2 * q, 0.026 * q],
        [0.12 * q, 0.034 * q],
        [0.075 * q, 0.066 * q],
        [0, 0.08 * q],
        [-0.075 * q, 0.066 * q],
        [-0.12 * q, 0.034 * q],
        [-0.2 * q, 0.026 * q]
      ]
      plyta(s, {...f, o: place(f, 0, 0, -0.012)}, luk(1), 0.022, c.body, {brzeg: c.accent})
      // Złota nutka w koronie szafy
      s.drobne(() => {
        for (const g of [f, {...f, o: place(f, 0, 0, -0.013), r: [-f.r[0], 0, 0], n: [0, 0, -f.n[2]]} as Frame]) {
          const up = g === f ? 0.012 : 0.002
          flat(
            s,
            g,
            circle(1, 7, 0, 0).map(([a, b]) => [a * 0.017 - 0.012, b * 0.012 + 0.018] as const),
            c.accent,
            up
          )
          pane(s, g, 0.002, 0.04, 0.007, 0.046, c.accent, up)
          flat(
            s,
            g,
            [
              [0.005, 0.045],
              [0.028, 0.034],
              [0.026, 0.046],
              [0.005, 0.063]
            ],
            c.accent,
            up
          )
        }
      })
    })
    for (const e of [1, -1])
      s.box(e * (hx - 0.07), gora + 0.02, 0, 0.17, 0.026, 2 * hz - 0.03, c.body, {bottom: true, top: shade(c.body, 1.15)})
  })
  // Otwarte drzwi z lustrem; po drugiej stronie szafy drzwi zabrał wujek
  both(side => {
    const [dx, dz] = [0.315, 0.024]
    const q = Math.hypot(dx, dz)
    const f = frame([0.35 + dx / 2, podloga + 0.008, side * (hz + 0.004 + dz / 2)], [-dz / q, 0, (side * dx) / q])
    s.as({gloss: 0.6}, () =>
      plyta(s, f, prostokat(-dx / 2, 0, dx / 2, gora - podloga - 0.014), 0.016, shade(c.body, 1.55), {brzeg: c.body, tyl: c.body})
    )
    const b = (gora - podloga) / 2
    const g = {...f, o: place(f, 0, 0, 0.016)}
    s.as({gloss: 1}, () => {
      rim(s, g, 0, b, 0.2, 0.3, 0.018, 0.012, c.accent)
      pane(s, g, 0, b, 0.2, 0.3, '#b9d6e4', 0.003)
      for (const [k, w] of [
        [-0.03, 0.03],
        [0.02, 0.012]
      ] as const)
        flat(
          s,
          g,
          [
            [k - 0.05, b - 0.13],
            [k - 0.05 + w, b - 0.13],
            [k + 0.04 + w, b + 0.13],
            [k + 0.04, b + 0.13]
          ],
          '#f4fcff',
          0.005
        )
    })
    // Klamka i krawat, którego nikt nie umie zawiązać
    s.drobne(() => {
      const a = side * 0.128
      flat(
        s,
        g,
        [
          [a - 0.008, b + 0.15],
          [a - 0.016, b - 0.06],
          [a, b - 0.085],
          [a + 0.016, b - 0.06],
          [a + 0.008, b + 0.15]
        ],
        '#c8323a',
        0.008
      )
      for (const k of [0.1, 0.045, -0.01]) pane(s, g, a, b + k, 0.022, 0.009, '#f4f1e8', 0.0095)
      drum(s, {...g, o: place(g, a, b + 0.15)}, 0.01, 0.016, 6, c.accent)
    })
  })
  // Płaszcze na drążku w poprzek, więc z burty widać każdy w całości
  for (const [x, z, kolor, futro] of [
    [-0.42, 0.155, '#3f6fa8', false],
    [-0.4, 0.085, '#a87a4a', true],
    [-0.4, -0.085, '#d9a441', false],
    [-0.42, -0.155, '#b8323a', true]
  ] as const)
    plaszcz(s, x, gora - 0.014, z, kolor, futro)
  s.barrel(-0.41, gora - 0.008, 0, 0.011, 2 * hz - 0.05, STEEL, {along: 'z', sides: 6})
  // Za nimi inna kraina: świeci śniegiem
  const z = frame([-hx + 0.028, podloga, 0], [1, 0, 0])
  s.as({neon: 0.55}, () => {
    const luk: [number, number][] = [
      [-0.16, 0],
      [0.16, 0],
      [0.16, 0.24],
      [0.1, 0.34],
      [0, 0.37],
      [-0.1, 0.34],
      [-0.16, 0.24]
    ]
    flat(s, z, luk, '#8fc8f2', 0.003)
    flat(
      s,
      z,
      [
        [-0.16, 0],
        [0.16, 0],
        [0.16, 0.12],
        [0.06, 0.16],
        [-0.06, 0.1],
        [-0.16, 0.14]
      ],
      '#f2faff',
      0.005
    )
    for (const [a, b] of [
      [-0.09, 0.27],
      [0.03, 0.31],
      [0.11, 0.22],
      [-0.02, 0.21]
    ] as const)
      gwiazdka(s, {...z, o: place(z, a, b)}, 0.016, 4, '#ffffff', {lift: 0.007, wglebienie: 0.35})
  })
  s.as({gloss: 0.3}, () => {
    owal(
      s,
      [
        [0.13, 0.17, podloga - 0.004],
        [0.105, 0.13, podloga + 0.03],
        [0.05, 0.06, podloga + 0.05],
        [0, 0, podloga + 0.055]
      ],
      ['#e4f0fa', '#f6fbff', '#ffffff'],
      {x: -hx + 0.14, n: 9}
    )
    for (const [dx, dz, k] of [
      [0.1, 0.075, 1],
      [0.07, -0.085, 0.78]
    ] as const) {
      const [jx, jy] = [-hx + 0.02 + dx, podloga + 0.03]
      s.cylinder(jx, jy, dz, 0.012, 0.04, '#6b4a2c', {sides: 5})
      for (const [i, r] of [0.07, 0.054, 0.036].entries())
        s.cylinder(jx, jy + (0.03 + i * 0.065) * k, dz, r * k, 0.09 * k, i % 2 ? '#3f8a5a' : '#2f7a4c', {sides: 7, r2: 0})
      s.drobne(() => s.cylinder(jx, jy + 0.195 * k, dz, 0.022 * k, 0.05 * k, '#ffffff', {sides: 7, r2: 0}))
    }
  })
  // Gramofon na szafie: płyta się kręci
  const [gx, gy] = [hx - 0.075, gora + 0.046]
  s.as({gloss: 0.7}, () => {
    s.bevel(gx, gy, 0, 0.14, 0.04, 0.14, shade(c.body, 1.2), {r: 0.008, top: jasny})
    s.ruch('wiatrak', gx, 0, 0, () => {
      s.cylinder(gx, gy + 0.042, 0, 0.06, 0.007, '#1d1f24', {sides: 10})
      s.cylinder(gx, gy + 0.049, 0, 0.022, 0.002, '#d8432f', {sides: 6})
      s.box(gx + 0.041, gy + 0.049, 0, 0.022, 0.0015, 0.008, '#8d97a5')
    })
    const f = frame([gx - 0.03, gy + 0.07, -0.05], [0.84, 0.5, 0.2])
    wire(s, [[gx - 0.05, gy + 0.03, -0.055], [gx - 0.06, gy + 0.06, -0.055], place(f, 0, 0, 0.01)], 0.016, shade(c.accent, 0.85), 5)
    const trabka = [
      [0.008, 0],
      [0.018, 0.045],
      [0.036, 0.085],
      [0.076, 0.115]
    ] as const
    turned(s, f, trabka, 10, [c.accent, shade(c.accent, 1.1), shade(c.accent, 1.2)])
    turned(s, f, trabka.toReversed(), 10, [shade(c.accent, 1.35), shade(c.accent, 0.9), shade(c.accent, 0.5)])
  })
  // Po drugiej stronie pudła na kapelusze, a na nich kapelusz
  const px = -hx + 0.075
  s.cylinder(px, gy, 0.03, 0.06, 0.06, '#e58aa6', {sides: 10, top: '#f2a9bf'})
  s.drobne(() => {
    s.cylinder(px, gy + 0.042, 0.03, 0.064, 0.02, '#fbe3ea', {sides: 10})
    s.box(px, gy, 0.03, 0.016, 0.063, 0.122, '#fbe3ea')
  })
  s.box(px, gy, -0.1, 0.11, 0.05, 0.1, '#5f8f8a', {top: '#79aaa4'})
  s.cylinder(px, gy + 0.062, 0.03, 0.075, 0.008, '#3a3d45', {sides: 10})
  s.cylinder(px, gy + 0.07, 0.03, 0.042, 0.055, '#3a3d45', {sides: 9, r2: 0.046, top: '#4c515b'})
  s.drobne(() => s.cylinder(px, gy + 0.072, 0.03, 0.0445, 0.014, '#c8323a', {sides: 9}))
  return s
}

export const MEBLE: Projekty = {
  'towarowy-wujek': {
    model: wujek,
    loze: [
      {x: -0.37, half: 0.262, z: 0.19, dno: 0.2, gora: 0.6},
      {x: 0.195, half: 0.3, z: 0.19, dno: 0.2, gora: 0.8}
    ]
  },
  'towarowy-pokoj': {model: pokoj, loze: [{x: 0, half: 0.53, z: 0.185, dno: 0.192, gora: 0.6}]},
  'towarowy-szafa': {model: szafa, loze: [{x: 0.12, half: 0.39, z: 0.185, dno: 0.31, gora: 0.7}]}
}
