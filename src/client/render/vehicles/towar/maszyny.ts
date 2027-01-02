import {shade, type Vec} from '../../kit.ts'
import type {Bryla} from '../bryla.ts'
import {BARWY, prog} from '../ladunki.ts'
import {write} from '../letters.ts'
import type {Part} from '../livery.ts'
import {
  beam,
  both,
  circle,
  DARK,
  drum,
  flat,
  type Frame,
  frame,
  GLASS,
  GOLD,
  IRON,
  pane,
  place,
  RED,
  rim,
  slat,
  STEEL,
  turned,
  wire
} from '../parts.ts'
import {naczynie, podwozie, przegroda} from './czesci.ts'
import type {Projekty} from './projekt.ts'

// --- Towar ---

const [MORSKI, ZOLTY, JASNY] = BARWY.maszyny as [string, string, string]

/** Maszyna na palecie, szeroka na 0.25, wysoka do 0.19: pralka, silnik z kołem zamachowym, kocioł albo tokarka */
function maszyna(s: Bryla, x: number, y: number, z: number, i: number): void {
  s.box(x, y, z, 0.25, 0.018, 0.2, '#b98a55', {top: '#cfa268'})
  const at = y + 0.018
  const k = [0, 1, 2, 3, 1, 0, 3, 2][i % 8]
  s.as({gloss: 0.5}, () => {
    if (k === 0) {
      s.box(x, at, z, 0.2, 0.165, 0.17, '#eef1f3', {top: '#ffffff'})
      both(side => {
        const f = frame([x, at + 0.07, z + side * 0.085], [0, 0, side])
        drum(s, f, 0.055, 0.012, 8, STEEL, JASNY)
        pane(s, f, 0, 0.076, 0.18, 0.026, MORSKI, 0.002)
        s.drobne(() => {
          flat(s, f, circle(0.036, 6), '#2f4f63', 0.0135)
          pane(s, f, -0.05, 0.076, 0.05, 0.012, '#23252b', 0.004)
          for (const a of [0.03, 0.06]) pane(s, f, a, 0.076, 0.014, 0.014, a > 0.04 ? RED : ZOLTY, 0.004)
        })
      })
    } else if (k === 1) {
      s.box(x + 0.018, at, z, 0.155, 0.09, 0.12, ZOLTY, {top: shade(ZOLTY, 1.2)})
      for (const a of [-0.03, 0.02, 0.07]) s.box(x + a, at + 0.09, z, 0.034, 0.05, 0.09, '#5d636d', {top: STEEL, taper: 0.8})
      s.barrel(x - 0.085, at + 0.07, z, 0.066, 0.03, '#3a3d45', {sides: 8, cap: '#d8432f'})
      s.drobne(() =>
        both(side => beam(s, [x - 0.03, at + 0.07, z + side * 0.068], [x + 0.095, at + 0.07, z + side * 0.068], 0.02, '#3a3d45', 3))
      )
    } else if (k === 2) {
      s.barrel(x, at + 0.085, z, 0.066, 0.17, MORSKI, {sides: 8, cap: JASNY})
      for (const a of [-0.055, 0.055]) s.box(x + a, at, z, 0.026, 0.06, 0.12, '#3a3d45')
      s.cylinder(x + 0.03, at + 0.14, z, 0.022, 0.045, GOLD, {sides: 5, r2: 0.014})
      s.drobne(() => {
        for (const a of [-0.056, 0.044]) drum(s, frame([x + a, at + 0.085, z], [1, 0, 0]), 0.069, 0.012, 8, GOLD, null)
      })
    } else {
      s.box(x, at, z, 0.22, 0.06, 0.13, JASNY, {top: shade(JASNY, 1.2)})
      s.box(x - 0.068, at + 0.06, z, 0.07, 0.085, 0.13, MORSKI, {top: shade(MORSKI, 1.25)})
      s.barrel(x + 0.03, at + 0.105, z, 0.03, 0.13, '#cfd6de', {sides: 7, cap: '#8d97a5'})
      s.box(x + 0.092, at + 0.06, z, 0.022, 0.07, 0.07, '#3a3d45', {top: STEEL})
      s.drobne(() =>
        both(side => {
          const f = frame([x - 0.068, at + 0.11, z + side * 0.065], [0, 0, side])
          for (const [n, c] of [RED, '#4fae4a', ZOLTY].entries()) pane(s, f, (n - 1) * 0.019, 0, 0.012, 0.012, c, 0.002)
        })
      )
    }
  })
}

/** Ustawia maszyny warstwami po dwie w poprzek; górna warstwa pojawia się dopiero, gdy dolna jest pełna */
function ustaw(s: Bryla, warstwy: readonly (readonly [ile: number, x: number, y: number])[], krok = 0.27): void {
  const miejsca = warstwy.flatMap(([ile, x, y]) =>
    Array.from({length: ile * 2}, (_, i): Vec => [x + ((i >> 1) - (ile - 1) / 2) * krok, y, i % 2 ? 0.108 : -0.108])
  )
  for (const [i, [x, y, z]] of miejsca.entries()) s.ruch('sztuka', 0, 0, prog(i, miejsca.length), () => maszyna(s, x, y, z, i))
}

// --- Wagony ---

/** Klucz płasko-oczkowy: płaszczyzna `f`, środek rączki w jej początku */
function klucz(s: Bryla, f: Frame, dl: number, w: number, kolor: string): void {
  const jasny = shade(kolor, 1.18)
  const t = 0.012
  slat(s, f, 0, 0, w * 0.72, dl * 0.76, t, kolor, jasny)
  const b = dl / 2 - w * 0.9
  const k = (p: [number, number][]): void =>
    flat(
      s,
      f,
      p.map(([u, v]): [number, number] => [u * w, b + v * w]),
      jasny,
      t + 0.002
    )
  k([
    [-0.55, -0.5],
    [0.55, -0.5],
    [1, 0.1],
    [-1, 0.1]
  ])
  k([
    [-1, 0.1],
    [-0.42, 0.1],
    [-0.42, 0.9],
    [-0.85, 0.9]
  ])
  k([
    [0.42, 0.1],
    [1, 0.1],
    [0.85, 0.9],
    [0.42, 0.9]
  ])
  drum(s, {...f, o: place(f, 0, -dl / 2 + w * 0.8)}, w * 0.95, t + 0.002, 7, kolor, jasny)
  flat(s, {...f, o: place(f, 0, -dl / 2 + w * 0.8)}, circle(w * 0.5, 6), DARK, t + 0.004)
}

/** Otwarta skrzynka narzędziowa: za paskiem stoją klucze od najmniejszego, a po dziesiątce został biały obrys */
function tata(p: Part): Bryla {
  const {c} = p
  const {s, l, y} = podwozie(p, shade(c.roof, 0.55))
  const [X, Z] = [l - 0.045, 0.252]
  const jasna = shade(c.body, 1.25)
  const ciemna = shade(c.body, 0.72)
  s.as({gloss: 0.75}, () => {
    // Dół z szufladami, góra otwarta
    s.box(0, y, 0, 2 * X - 0.04, 0.1, 2 * Z - 0.024, ciemna)
    naczynie(
      s,
      [
        [X, Z, y + 0.095],
        [X, Z, y + 0.315]
      ],
      c.body,
      {kanty: true, gruba: 0.026, srodek: shade(c.body, 0.6), dno: '#3a3d45', brzeg: c.accent}
    )
    for (const e of [1, -1])
      przegroda(
        s,
        e * (X + 0.004),
        0.034,
        [
          [Z + 0.006, y],
          [-Z - 0.006, y],
          [-Z - 0.006, y + 0.31],
          [-0.085, y + 0.66],
          [-0.045, y + 0.705],
          [0.045, y + 0.705],
          [0.085, y + 0.66],
          [Z + 0.006, y + 0.31]
        ],
        c.body,
        jasna
      )
    // Rączka wytarta w środku
    s.barrel(0, y + 0.645, 0, 0.024, 2 * X + 0.07, '#dfe4ea', {sides: 8, cap: IRON})
    s.barrel(0, y + 0.645, 0, 0.036, 0.34, c.accent, {sides: 8, cap: shade(c.accent, 0.8)})
    s.drobne(() => {
      for (const a of [-0.13, -0.065, 0, 0.065, 0.13]) s.barrel(a, y + 0.645, 0, 0.0385, 0.014, shade(c.accent, 0.75), {sides: 8})
    })
    both(side => {
      for (const a of [-0.255, 0.255]) {
        const f = frame([a * side, y + 0.05, side * (Z - 0.012)], [0, 0, side])
        const wysun = a < 0 ? 0.03 : 0.012
        slat(s, f, 0, 0, 0.47, 0.084, wysun, c.body, jasna)
        for (const e of [-1, 1])
          s.quad(
            ...((e > 0
              ? [place(f, 0.235, -0.042, wysun), place(f, 0.235, -0.042, 0), place(f, 0.235, 0.042, 0), place(f, 0.235, 0.042, wysun)]
              : [
                  place(f, -0.235, -0.042, 0),
                  place(f, -0.235, -0.042, wysun),
                  place(f, -0.235, 0.042, wysun),
                  place(f, -0.235, 0.042, 0)
                ]) as [Vec, Vec, Vec, Vec]),
            ciemna
          )
        const g = {...f, o: place(f, 0, 0, wysun)}
        slat(s, g, 0, 0.024, 0.3, 0.014, 0.014, c.roof)
        if (a < 0) s.drobne(() => kartka(s, g))
      }
    })
  })
  both(side => {
    const f = frame([0, y + 0.207, side * (Z + 0.001)], [0, 0, side])
    for (let i = 0; i < 7; i++) {
      const a = -0.42 + i * 0.14
      const dl = 0.13 + i * 0.0105
      const g = {...f, o: place(f, a, -0.1 + dl / 2)}
      // Dziesiątki nie ma i nigdy nie było, choć wszyscy pamiętają, że leżała tutaj
      if (i === 3) brakujacy(s, g, dl)
      else s.as({gloss: 0.95}, () => klucz(s, g, dl, 0.023 + i * 0.0026, '#b4bcc7'))
    }
    // Pasek, za którym stoją klucze
    s.as({gloss: 0.2}, () => slat(s, f, 0, -0.022, 2 * X - 0.02, 0.026, 0.022, c.accent, shade(c.accent, 1.2)))
    s.drobne(() => {
      const g = {...f, o: place(f, 0, -0.022, 0.022)}
      for (let i = 0; i < 8; i++) drum(s, {...g, o: place(g, -0.49 + i * 0.14, 0)}, 0.008, 0.004, 5, '#8a5a18', '#ffe9a8')
    })
  })
  for (const e of [1, -1]) koniecSkrzynki(s, e, X + 0.021, y, c.accent)
  return s
}

/** Karteczka na taśmie klejącej, od taty */
function kartka(s: Bryla, f: Frame): void {
  pane(s, f, 0, -0.014, 0.33, 0.042, '#f7f1df', 0.003)
  write(s, {...f, o: place(f, 0, -0.016)}, 'NIE RUSZAĆ', 0.027, '#23356b', {lift: 0.0045, bold: 1.1})
  for (const a of [-0.165, 0.165]) pane(s, f, a, -0.014, 0.022, 0.046, '#d9c98e', 0.005)
}

/** Obrys brakującego klucza, kreska po kresce, i numer pod nim */
function brakujacy(s: Bryla, f: Frame, dl: number): void {
  const bialy = '#fff6df'
  const w = 0.031
  const b = dl / 2 - w * 0.9
  const punkty: [number, number][] = [
    [-0.36 * w, -dl * 0.02],
    [-0.36 * w, b - 0.5 * w],
    [-w, b + 0.1 * w],
    [-0.85 * w, b + 0.95 * w],
    [-0.42 * w, b + 0.95 * w],
    [-0.42 * w, b + 0.2 * w],
    [0.42 * w, b + 0.2 * w],
    [0.42 * w, b + 0.95 * w],
    [0.85 * w, b + 0.95 * w],
    [w, b + 0.1 * w],
    [0.36 * w, b - 0.5 * w],
    [0.36 * w, -dl * 0.02]
  ]
  for (let i = 1; i < punkty.length; i++) {
    const [u, v] = [punkty[i - 1]!, punkty[i]!]
    const d = Math.hypot(v[0] - u[0], v[1] - u[1])
    const [p, q] = [(-(v[1] - u[1]) / d) * 0.0032, ((v[0] - u[0]) / d) * 0.0032]
    flat(
      s,
      f,
      [
        [u[0] - p, u[1] - q],
        [v[0] - p, v[1] - q],
        [v[0] + p, v[1] + q],
        [u[0] + p, u[1] + q]
      ],
      bialy,
      0.002
    )
  }
  s.drobne(() => write(s, {...f, o: place(f, 0, -dl / 2 + 0.02)}, '10', 0.036, bialy, {lift: 0.002, bold: 1.3}))
}

/** Na obu końcach skrzynki: młotek i dwa śrubokręty */
function koniecSkrzynki(s: Bryla, e: number, x: number, y: number, kolor: string): void {
  const at = (h: number, z: number, out = 0.024): Vec => [e * (x + out), y + h, z]
  s.as({gloss: 0.6}, () => {
    beam(s, at(0.12, 0), at(0.47, 0), 0.03, '#c98f4e', 6)
    const f = frame(at(0.48, 0), [0, 0, 1])
    s.box(e * (x + 0.026), y + 0.455, 0.012, 0.044, 0.05, 0.1, '#5d636d', {bottom: true, top: STEEL})
    drum(s, {...f, o: [e * (x + 0.026), y + 0.48, 0.06]}, 0.029, 0.02, 7, IRON, '#dfe4ea')
    s.box(e * (x + 0.026), y + 0.462, -0.062, 0.02, 0.036, 0.05, STEEL, {bottom: true})
    for (const [z, c] of [
      [0.135, kolor],
      [-0.135, '#2f6db0']
    ] as const) {
      beam(s, at(0.06, z), at(0.24, z), 0.014, '#dfe4ea', 5)
      turned(
        s,
        frame(at(0.235, z), [0, 1, 0], [1, 0, 0]),
        [
          [0.012, 0],
          [0.025, 0.02],
          [0.02, 0.05],
          [0.026, 0.12],
          [0, 0.14]
        ],
        6,
        [shade(c, 0.8), c, shade(c, 1.15), DARK]
      )
    }
  })
  s.drobne(() => {
    for (const [h, z, w] of [
      [0.2, 0, 0.06],
      [0.15, 0.135, 0.04],
      [0.15, -0.135, 0.04]
    ] as const)
      s.box(e * (x + 0.012), y + h, z, 0.05, 0.022, w, '#3a3d45', {bottom: true})
  })
}

/** Dźwig na gościnnych występach: kratownicowe ramię, kabina i wciągarka, a na haku dynda walizka w naklejkach */
function dzwig(p: Part): Bryla {
  const {c} = p
  const {s, l, y} = podwozie(p, c.accent, '#5b6069')
  const zolty = c.body
  const jasny = shade(zolty, 1.18)
  const ciemny = shade(zolty, 0.78)
  const ox = -0.46
  s.as({gloss: 0.6}, () => {
    s.cylinder(ox, y, 0, 0.2, 0.03, '#3a3d45', {sides: 14, top: '#5d636d'})
    s.cylinder(ox, y + 0.03, 0, 0.165, 0.022, STEEL, {sides: 14, top: IRON})
    // Nadwozie z silnikiem, a za nim przeciwwaga
    s.bevel(ox - 0.06, y + 0.05, 0, 0.3, 0.2, 0.44, zolty, {r: 0.02, top: jasny, bottom: true})
    s.bevel(-l + 0.045, y + 0.04, 0, 0.09, 0.26, 0.5, c.accent, {r: 0.014, bottom: true, top: shade(c.accent, 1.5)})
    both(side => {
      const f = frame([-l + 0.045, y + 0.17, side * 0.25], [0, 0, side])
      for (let i = 0; i < 4; i++)
        flat(
          s,
          f,
          [
            [-0.035, -0.105 + i * 0.055],
            [0.035, -0.08 + i * 0.055],
            [0.035, -0.053 + i * 0.055],
            [-0.035, -0.078 + i * 0.055]
          ],
          zolty,
          0.0015
        )
      s.drobne(() => {
        const g = frame([ox - 0.08, y + 0.15, side * 0.22], [0, 0, side])
        for (let i = 0; i < 5; i++) slat(s, g, side * (-0.06 + i * 0.022) - 0.02, -0.02, 0.011, 0.1, 0.006, '#3a3d45')
        slat(s, g, 0, 0.062, 0.24, 0.016, 0.005, c.accent)
      })
    })
  })
  kabina(s, ox + 0.16, y + 0.05, 0.125, zolty, jasny, c.roof)
  // Wciągarka: bęben z liną kręci się w drodze
  const bx = ox - 0.06
  const [by, bz] = [y + 0.285, -0.085]
  s.ruch('korba', bx, by, 2, () =>
    s.as({gloss: 0.5}, () => {
      s.barrel(bx, by, bz, 0.05, 0.14, '#8d97a5', {along: 'z', sides: 8, cap: c.roof})
      for (const e of [1, -1])
        s.barrel(bx, by, bz + e * 0.074, 0.066, 0.012, c.roof, {along: 'z', sides: 9, cap: shade(c.roof, e > 0 ? 1.15 : 0.9)})
    })
  )
  ramie(s, [ox + 0.05, y + 0.27, -0.06], [0.53, 0.915, -0.03], zolty, jasny, ciemny)
  // Kozioł i liny, które trzymają ramię
  const szczyt: Vec = [ox - 0.12, y + 0.56, -0.06]
  for (const z of [0.05, -0.17]) {
    beam(s, [ox - 0.02, y + 0.24, z], [szczyt[0], szczyt[1], z * 0.4 - 0.036], 0.026, ciemny, 4)
    beam(s, [ox - 0.19, y + 0.24, z], [szczyt[0], szczyt[1], z * 0.4 - 0.036], 0.022, ciemny, 4)
  }
  s.barrel(szczyt[0], szczyt[1], szczyt[2], 0.03, 0.1, c.roof, {along: 'z', sides: 8, cap: shade(c.roof, 1.2)})
  for (const z of [0.022, -0.022]) beam(s, [szczyt[0], szczyt[1] + 0.02, szczyt[2] + z], [0.5, 0.925, -0.03 + z * 0.6], 0.007, DARK)
  walizka(s, [0.53, 0.905, -0.03], c.roof)
  // Podpory z czerwonymi stopami
  for (const x of [-l + 0.04, l - 0.04])
    both(side => {
      s.box(x, y - 0.03, side * 0.245, 0.05, 0.05, 0.05, zolty, {top: jasny, bottom: true})
      s.cylinder(x, y - 0.085, side * 0.262, 0.013, 0.06, '#dfe4ea', {sides: 6})
      s.cylinder(x, y - 0.1, side * 0.262, 0.026, 0.016, c.roof, {sides: 7})
    })
  // Pasy w jodełkę na brzegu pokładu
  s.drobne(() =>
    both(side => {
      const f = frame([0.27, y - 0.0225, side * 0.235], [0, 0, side])
      for (let i = 0; i < 10; i++) {
        const a = -0.41 + i * 0.083
        flat(
          s,
          f,
          [
            [a - 0.03, -0.02],
            [a + 0.012, -0.02],
            [a + 0.03, 0.02],
            [a - 0.012, 0.02]
          ],
          zolty,
          0.002
        )
      }
    })
  )
  return s
}

/** Kabina z dużymi szybami, kogutem na dachu i krawatem, bo to delegacja */
function kabina(s: Bryla, x: number, y: number, z: number, zolty: string, jasny: string, czerwony: string): void {
  const [w, h, d] = [0.17, 0.36, 0.2]
  s.as({gloss: 0.7}, () => {
    s.box(x, y, z, w, h, d, zolty, {bottom: true, taper: 0.94, taperZ: 0.96})
    s.bevel(x, y + h, z, w + 0.03, 0.03, d + 0.025, jasny, {r: 0.01, bottom: true})
    s.as({gloss: 0.95}, () => {
      for (const side of [1, -1] as const) {
        const f = frame([x, y + 0.235, z + side * 0.097], [0, 0.02, side])
        pane(s, f, 0, 0, 0.125, 0.15, GLASS, 0.002)
        flat(
          s,
          f,
          [
            [-0.045, -0.075],
            [-0.02, -0.075],
            [0.03, 0.075],
            [0.005, 0.075]
          ],
          '#8fb6cc',
          0.0035
        )
      }
      const f = frame([x + w / 2 - 0.0035, y + 0.235, z], [1, 0.015, 0])
      pane(s, f, 0, 0, 0.155, 0.17, GLASS, 0.002)
      flat(
        s,
        f,
        [
          [-0.05, -0.085],
          [-0.02, -0.085],
          [0.04, 0.085],
          [0.01, 0.085]
        ],
        '#8fb6cc',
        0.0035
      )
    })
    s.as({neon: 0.4}, () => s.cylinder(x - 0.03, y + h + 0.03, z, 0.024, 0.036, '#ff8a1c', {sides: 7, r2: 0.016}))
    const k = frame([x + w / 2, y + 0.14, z], [1, 0.02, 0])
    flat(
      s,
      k,
      [
        [-0.014, -0.005],
        [0.014, -0.005],
        [0.02, 0.016],
        [-0.02, 0.016]
      ],
      shade(czerwony, 0.8),
      0.006
    )
    flat(
      s,
      k,
      [
        [0, -0.115],
        [0.026, -0.085],
        [0.012, -0.005],
        [-0.012, -0.005],
        [-0.026, -0.085]
      ],
      czerwony,
      0.005
    )
  })
  s.drobne(() => {
    for (const side of [1, -1] as const) {
      const f = frame([x, y + 0.235, z + side * 0.097], [0, 0.02, side])
      rim(s, f, 0, 0, 0.125, 0.15, 0.009, 0.006, '#23252b')
      slat(s, f, 0.05, -0.115, 0.03, 0.01, 0.012, '#23252b')
    }
    wire(
      s,
      [
        [x + 0.07, y + 0.2, z + 0.1],
        [x + 0.11, y + 0.24, z + 0.125],
        [x + 0.11, y + 0.3, z + 0.125]
      ],
      0.008,
      '#23252b'
    )
    s.box(x + 0.11, y + 0.24, z + 0.125, 0.012, 0.06, 0.036, '#23252b', {bottom: true})
  })
}

const grub = (t: number): number => 0.018 + 0.03 * Math.min(1, t / 0.14, (1 - t) / 0.3)
/** Ramię: cztery pasy i skratowanie, najgrubsze w środku */
function ramie(s: Bryla, a: Vec, b: Vec, kolor: string, jasny: string, ciemny: string): void {
  const dl = Math.hypot(b[0] - a[0], b[1] - a[1])
  const [cos, sin] = [(b[0] - a[0]) / dl, (b[1] - a[1]) / dl]
  const at = (t: number, u: number, side: number): Vec => {
    const q = grub(t)
    return [a[0] + (b[0] - a[0]) * t - sin * u * q, a[1] + (b[1] - a[1]) * t + cos * u * q, a[2] + (b[2] - a[2]) * t + side * q * 0.9]
  }
  const wezly = [0, 0.14, 0.28, 0.42, 0.56, 0.7, 0.85, 1]
  s.as({gloss: 0.5}, () => {
    for (const u of [1, -1])
      both(side => {
        for (const [p, q] of [
          [0, 0.14],
          [0.14, 0.7],
          [0.7, 1]
        ] as const)
          beam(s, at(p, u, side), at(q, u, side), 0.021, u > 0 ? jasny : kolor, 4)
      })
    both(side => {
      for (let i = 1; i < wezly.length; i++) {
        const [p, q] = [wezly[i - 1]!, wezly[i]!]
        beam(s, at(p, i % 2 ? -1 : 1, side), at(q, i % 2 ? 1 : -1, side), 0.013, ciemny)
      }
    })
    s.drobne(() => {
      for (let i = 1; i < wezly.length; i++) {
        const [p, q] = [wezly[i - 1]!, wezly[i]!]
        for (const u of [1, -1]) beam(s, at(p, u, i % 2 ? 1 : -1), at(q, u, i % 2 ? -1 : 1), 0.011, ciemny)
      }
    })
    s.barrel(b[0], b[1], b[2], 0.032, 0.05, '#3a3d45', {along: 'z', sides: 8, cap: STEEL})
  })
  s.as({neon: 0.5}, () => s.ico(b[0] + 0.012, b[1] + 0.032, b[2], 0.013, RED))
}

/** Zblocze z hakiem i walizka, która widziała już wszystkie dworce */
function walizka(s: Bryla, [x, y, z]: Vec, czerwony: string): void {
  s.ruch('wahacz', x, y, 0.09, () => {
    for (const e of [1, -1]) beam(s, [x + e * 0.014, y, z], [x + e * 0.014, y - 0.105, z], 0.007, DARK)
    s.as({gloss: 0.6}, () => {
      s.box(x, y - 0.155, z, 0.06, 0.055, 0.04, czerwony, {bottom: true, top: shade(czerwony, 1.2)})
      wire(
        s,
        [
          [x, y - 0.15, z],
          [x, y - 0.185, z],
          [x + 0.018, y - 0.198, z],
          [x + 0.016, y - 0.217, z],
          [x - 0.006, y - 0.217, z]
        ],
        0.013,
        '#3a3d45',
        5
      )
    })
    const [wy, w, h, d] = [y - 0.395, 0.25, 0.155, 0.095]
    const skora = '#a5622e'
    s.as({gloss: 0.3}, () => {
      wire(
        s,
        [
          [x - 0.045, wy + h, z],
          [x - 0.032, wy + h + 0.03, z],
          [x + 0.032, wy + h + 0.03, z],
          [x + 0.045, wy + h, z]
        ],
        0.014,
        '#5e3416',
        5
      )
      s.bevel(x, wy, z, w, h, d, skora, {r: 0.018, bottom: true, edge: shade(skora, 1.2), top: shade(skora, 1.15)})
      for (const a of [-0.078, 0.078]) s.box(x + a, wy - 0.003, z, 0.022, h + 0.006, d + 0.006, '#5e3416', {bottom: true})
      both(side => {
        const f = frame([x, wy + h / 2, z + (side * d) / 2], [0, 0, side])
        // Naklejki z podróży
        flat(s, f, circle(0.033, 9, -0.018, 0.018), '#2f9fd0', 0.0015)
        pane(s, {...f, r: [f.r[0] * 0.96, 0.26, 0], u: [-f.r[0] * 0.26, 0.96, 0]}, 0.028, -0.038, 0.062, 0.036, '#f4f1e8', 0.0025)
        s.drobne(() => {
          flat(
            s,
            f,
            [
              [-0.045, 0.006],
              [0.008, 0.006],
              [-0.012, 0.038],
              [-0.026, 0.022]
            ],
            '#f7f5ee',
            0.003
          )
          pane(s, {...f, r: [f.r[0] * 0.96, 0.26, 0], u: [-f.r[0] * 0.26, 0.96, 0]}, 0.028, -0.047, 0.062, 0.018, RED, 0.0035)
          flat(s, f, circle(0.014, 5, 0.034, 0.03, 0.3), '#ffd23a', 0.0025)
          for (const a of [-0.078, 0.078]) slat(s, f, a * side, 0.03, 0.03, 0.018, 0.008, GOLD)
        })
      })
    })
  })
}

/** Koło zębate po obu burtach, które kręci się `n` razy na obrót korby; zęby trafiają w przerwy sąsiada */
function trybik(s: Bryla, x: number, y: number, z: number, r: number, zeby: number, n: number, kolor: string, obrot: number): void {
  const gr = 0.026
  s.ruch('korba', x, y, n, () =>
    s.as({gloss: 0.85}, () =>
      both(side => {
        const f = frame([x, y, side * z], [0, 0, side])
        const o = side > 0 ? obrot : Math.PI - obrot
        drum(s, f, r, gr, zeby > 6 ? 10 : 8, shade(kolor, 0.75), kolor)
        const w = ((Math.PI * r) / zeby) * 0.5
        s.drobne(() => {
          for (let i = 0; i < zeby; i++) {
            const a = (i / zeby) * Math.PI * 2 + o
            const at = (q: number, k: number, up: number): Vec =>
              place(f, Math.cos(a) * q - Math.sin(a) * k, Math.sin(a) * q + Math.cos(a) * k, up)
            const [q0, q1, v] = [r * 0.92, r + 0.021, w * 0.66]
            s.quad(at(q0, -w, gr), at(q1, -v, gr), at(q1, v, gr), at(q0, w, gr), shade(kolor, 1.22))
            s.quad(at(q1, -v, 0), at(q1, v, 0), at(q1, v, gr), at(q1, -v, gr), kolor)
            s.quad(at(q0, -w, 0), at(q1, -v, 0), at(q1, -v, gr), at(q0, -w, gr), shade(kolor, 0.8))
            s.quad(at(q1, v, 0), at(q0, w, 0), at(q0, w, gr), at(q1, v, gr), shade(kolor, 0.8))
          }
          if (zeby > 6)
            for (let i = 0; i < 4; i++) {
              const a = ((i + 0.5) / 4) * Math.PI * 2 + o
              flat(s, f, circle(r * 0.22, 5, Math.cos(a) * r * 0.58, Math.sin(a) * r * 0.58), '#22323a', gr + 0.001)
            }
          flat(s, f, circle(r * 0.26, 6), '#d8443a', gr + 0.002)
        })
      })
    )
  )
}
/** Zegarek kieszonkowy ciągnie skrzynię pełną trybów: jest za pięć dwunasta, a z tyłu kręci się kluczyk do nakręcania */
function zegar(p: Part): Bryla {
  const {c} = p
  const {s, y} = podwozie(p, '#3a322c', shade(c.accent, 0.8))
  const mosiadz = c.body
  const jasny = shade(mosiadz, 1.3)
  const [x0, x1] = [-0.755, 0.165]
  const sx = (x0 + x1) / 2
  const hx = (x1 - x0) / 2
  s.as({gloss: 0.7}, () => {
    naczynie(
      s,
      [
        [hx, 0.236, y],
        [hx, 0.236, y + 0.265]
      ],
      shade(c.accent, 0.85),
      {x: sx, kanty: true, gruba: 0.02, srodek: shade(c.accent, 0.6), brzeg: jasny}
    )
    both(side => {
      s.box(sx, y - 0.004, side * 0.262, 2 * hx + 0.02, 0.016, 0.05, mosiadz, {top: jasny, bottom: true})
      // Mostek, który trzyma osie
      s.box(sx, y + 0.252, side * 0.25, 2 * hx + 0.02, 0.022, 0.034, mosiadz, {top: jasny, bottom: true})
    })
    for (const x of [x0 + 0.004, x1 - 0.004])
      both(side => {
        s.box(x, y, side * 0.244, 0.03, 0.29, 0.03, mosiadz)
        s.box(x, y + 0.29, side * 0.244, 0.042, 0.032, 0.042, jasny, {taper: 0.3, bottom: true})
      })
  })
  const oy = y + 0.131
  const [R, r] = [0.098, 0.047]
  for (const [i, x] of [-0.615, -0.4535, -0.292, -0.1305, 0.031].entries())
    if (i % 2) trybik(s, x, oy, 0.24, r, 5, -2, '#9fb0b8', i === 1 ? 0 : Math.PI / 5)
    else trybik(s, x, oy, 0.24, R, 10, 1, i === 2 ? c.roof : mosiadz, i === 2 ? Math.PI / 10 : 0)
  cyferblat(s, 0.475, y + 0.285, mosiadz, c.accent)
  // Kluczyk jak w nakręcanej zabawce
  s.ruch('beben', 0, oy, 0, () =>
    s.as({gloss: 0.85}, () => {
      s.barrel(x0 - 0.02, oy, 0, 0.018, 0.05, STEEL, {sides: 7})
      for (const e of [1, -1])
        for (const up of [1, -1]) {
          const f: Frame = {...frame([x0 - 0.053, oy, e * 0.06], [0, up, 0], [0, 0, -1])}
          const g = {...f, r: [f.r[0] * 0.66, 0, 0] as Vec}
          drum(s, g, 0.062, 0.01, 7, mosiadz, jasny)
          s.drobne(() => flat(s, g, circle(0.027, 5), '#4a3418', 0.0115))
        }
    })
  )
  return s
}

/** Zegarek na podpórkach, z tarczą na obie strony; w okienku chodzi balans */
function cyferblat(s: Bryla, x: number, y: number, mosiadz: string, granat: string): void {
  const jasny = shade(mosiadz, 1.3)
  const R = 0.262
  for (const e of [1, -1]) {
    s.box(x + e * 0.155, y - 0.285, 0, 0.11, 0.1, 0.2, '#7a4a26', {top: '#9a6234', taper: 0.72, taperZ: 1})
  }
  both(side => {
    const f = frame([x, y, 0], [0, 0, side])
    s.as({gloss: 0.95}, () =>
      turned(
        s,
        f,
        [
          [R, 0],
          [R, 0.045],
          [R * 0.94, 0.07],
          [R * 0.86, 0.056]
        ],
        16,
        [shade(mosiadz, 0.85), jasny, mosiadz]
      )
    )
    const d = 0.0565
    s.as({gloss: 0.5}, () => flat(s, f, circle(R * 0.87, 16), '#f8f1de', d))
    s.drobne(() => {
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2
        const g = {...f, o: place(f, Math.sin(a) * 0.196, Math.cos(a) * 0.196, d)}
        const [cos, sin] = [Math.cos(a), Math.sin(a)]
        const obr: Frame = {...g, r: [f.r[0] * cos, -sin, 0], u: [f.r[0] * sin, cos, 0]}
        pane(s, obr, 0, 0, i % 3 ? 0.011 : 0.02, i % 3 ? 0.03 : 0.044, i % 3 ? '#5a4a3a' : granat, 0.001)
      }
    })
    // Okienko z balansem
    const o: Vec = place(f, 0, -0.088, d)
    flat(s, {...f, o}, circle(0.082, 12), jasny, 0.001)
    flat(s, {...f, o}, circle(0.07, 12), '#22323a', 0.002)
    s.ruch('wahacz', x, y - 0.088, 0.95, () =>
      s.as({gloss: 0.9}, () =>
        s.drobne(() => {
          const g = {...f, o: place(f, 0, -0.088, d + 0.003)}
          const n = 10
          const at = (i: number, q: number): Vec =>
            place(g, Math.cos((i / n) * Math.PI * 2) * q, Math.sin((i / n) * Math.PI * 2) * q, 0.002)
          for (let i = 0; i < n; i++) s.quad(at(i, 0.045), at(i, 0.06), at(i + 1, 0.06), at(i + 1, 0.045), GOLD)
          pane(s, g, 0, 0, 0.1, 0.012, GOLD, 0.002)
          pane(s, g, 0, 0, 0.012, 0.1, '#ffce5a', 0.002)
          flat(s, g, circle(0.014, 6), '#e0344a', 0.004)
        })
      )
    )
    // Za pięć dwunasta
    for (const [a, dl, w] of [
      [-0.045, 0.125, 0.026],
      [-Math.PI / 6, 0.185, 0.02]
    ] as const) {
      const h: Frame = {...f, r: [f.r[0] * Math.cos(a), -Math.sin(a), 0], u: [f.r[0] * Math.sin(a), Math.cos(a), 0]}
      flat(
        s,
        h,
        [
          [0, -0.035],
          [w / 2, dl * 0.62],
          [0, dl],
          [-w / 2, dl * 0.62]
        ],
        '#1d2b4a',
        d + 0.013
      )
    }
    drum(s, {...f, o: place(f, 0, 0, d)}, 0.02, 0.018, 6, mosiadz, jasny)
  })
  // Koronka i kółko, a od niego łańcuszek do skrzyni
  s.as({gloss: 0.95}, () => {
    s.cylinder(x, y + R - 0.006, 0, 0.026, 0.02, mosiadz, {sides: 8})
    s.cylinder(x, y + R + 0.014, 0, 0.04, 0.03, jasny, {sides: 10, top: mosiadz})
    const n = 8
    s.tube(
      Array.from({length: n + 1}, (_, i): Vec => {
        const a = (i / n) * Math.PI * 2 - Math.PI / 2
        return [x + Math.cos(a) * 0.052, y + R + 0.092 + Math.sin(a) * 0.05, 0]
      }),
      0.01,
      mosiadz,
      {sides: 4, caps: false}
    )
    // Łańcuszek od kółka do skrzyni
    s.drobne(() => {
      const [a, b]: Vec[] = [
        [x - 0.05, y + R + 0.085, 0],
        [0.161, 0.455, 0]
      ]
      const ile = 9
      const at = (i: number): Vec => {
        const k = i / ile
        return [a![0] + (b![0] - a![0]) * k, a![1] + (b![1] - a![1]) * k - 0.3 * k * (1 - k), 0]
      }
      for (let i = 0; i < ile; i++) beam(s, at(i), at(i + 1), i % 2 ? 0.022 : 0.01, i % 2 ? jasny : mosiadz, 4)
    })
  })
}

export const MASZYNY: Projekty = {
  'towarowy-tata': {
    model: tata,
    towar: s =>
      ustaw(s, [
        [3, 0, 0.295],
        [3, 0, 0.489]
      ])
  },
  'towarowy-dzwig': {
    model: dzwig,
    towar: s =>
      ustaw(
        s,
        [
          [3, 0.27, 0.19],
          [2, 0.02, 0.384]
        ],
        0.268
      )
  },
  'towarowy-zegar': {
    model: zegar,
    towar: s =>
      ustaw(s, [
        [3, -0.295, 0.2],
        [3, -0.295, 0.394]
      ])
  }
}
