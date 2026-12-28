import {Shape, shade, type Vec} from '../kit.ts'
import {ball} from '../models/bits.ts'
import {beam, stick, turned} from '../models/tools.ts'
import {ladowisko, smiglowiec} from './jacht.ts'
import type {Lodz, P2, ProjektStatku} from './lodz.ts'
import {
  armata,
  bandera,
  beczka,
  BIEL,
  CZERN,
  CZERWIEN,
  DREWNO,
  DREWNO_C,
  DREWNO_J,
  graniak,
  grot,
  kolo,
  komin,
  kopula,
  kotwica,
  lampka,
  lina,
  maszt,
  MOSIADZ,
  nadbudowka,
  plyta,
  polery,
  pozycyjne,
  radar,
  rejowy,
  reling,
  relingBurt,
  rzut,
  sruba,
  STAL_C,
  ster,
  szalupa,
  SZYBA_C,
  wanty,
  wieza,
  winda,
  zurawiki
} from './osprzet.ts'

// Okręty wojenne: działa obracają się groźnie, ale strzelają najwyżej konfetti

/** Furty armatnie z wystającymi lufami po obu burtach */
export function furty(a: Lodz, f0: number, f1: number, y: number, n: number, size: number, lid: string): void {
  if (a.far) {
    a.pas(f0, f1, y - size * 0.4, y + size * 0.4, '#2a2024', {n: 1})
    return
  }
  for (let i = 0; i < n; i++) {
    const f = f0 + ((f1 - f0) * i) / (n - 1)
    const d = size / 2 / a.k.l
    a.pas(f - d, f + d, y - size * 0.45, y + size * 0.45, '#1c1618', {n: 1, out: 0.008})
    const [p, q] = [a.skin(f, y, 0), a.skin(f, y + size * 0.5, 0.01)]
    for (const m of [1, -1]) {
      a.s.tube(
        [
          [p[0], y - size * 0.05, (p[2] - 0.02) * m],
          [p[0], y, (p[2] + size * 1.1) * m]
        ],
        size * 0.2,
        CZERN,
        {sides: 5, r2: size * 0.16}
      )
      beam(a.s, [q[0], q[1], q[2] * m], [q[0], q[1] + size * 0.35, (q[2] + size * 0.75) * m], size, 0.014, lid, {caps: true})
    }
  }
}

/** Pawęż z rzędami złoconych okien i galerią */
export function pawez(a: Lodz, y0: number, rows: number, h: number, w: number, zloto: string): void {
  const x = a.x(0)
  for (let r = 0; r < rows; r++) {
    const half = w * (1 - r * 0.08)
    a.s.box(x - 0.02, y0 + r * h, 0, 0.06, 0.022, half * 2 + 0.05, zloto, {bottom: true})
    const n = a.far ? 1 : 5
    for (let i = 0; i < n; i++) {
      const z = ((i + 0.5) / n - 0.5) * 2 * half
      const k = (half / n) * 0.72
      a.s.quad(
        [x - 0.012, y0 + r * h + h * 0.25, z - k],
        [x - 0.012, y0 + r * h + h * 0.25, z + k],
        [x - 0.012, y0 + r * h + h * 0.84, z + k],
        [x - 0.012, y0 + r * h + h * 0.84, z - k],
        '#ffd98a',
        1
      )
    }
  }
}

/** Samolot pokładowy; nos w +X, rozpiętość około 1,2 długości */
export function samolot(s: Shape, x: number, y: number, z: number, k: number, color: string, turn = 0, delta = true): void {
  const q = new Shape().look({season: 'czysty', gloss: 0.5})
  q.tube(
    [
      [-0.2, 0.06, 0],
      [0.1, 0.06, 0],
      [0.26, 0.05, 0]
    ],
    0.034,
    color,
    {sides: 6, r2: 0.006}
  )
  const plat = (pts: readonly P2[], h: number, c: string): void => void graniak(q, pts, pts, h, h + 0.01, c, shade(c, 1.08), shade(c, 0.7))
  if (delta) {
    plat(
      [
        [-0.17, 0.2],
        [-0.08, 0.2],
        [0.09, 0],
        [-0.08, -0.2],
        [-0.17, -0.2],
        [-0.13, 0]
      ],
      0.055,
      shade(color, 0.92)
    )
    for (const m of [1, -1]) beam(q, [-0.16, 0.07, 0.03 * m], [-0.22, 0.15, 0.055 * m], 0.01, 0.07, color, {caps: true, tip: 0.5})
  } else {
    plat(
      [
        [-0.03, 0.27],
        [0.06, 0.27],
        [0.08, 0],
        [0.06, -0.27],
        [-0.03, -0.27],
        [-0.04, 0]
      ],
      0.04,
      shade(color, 0.92)
    )
    plat(
      [
        [-0.21, 0.09],
        [-0.15, 0.09],
        [-0.14, 0],
        [-0.15, -0.09],
        [-0.21, -0.09]
      ],
      0.07,
      color
    )
    q.box(-0.19, 0.07, 0, 0.06, 0.09, 0.01, color, {taper: 0.6})
    q.box(0.265, -0.0, 0, 0.008, 0.11, 0.016, CZERN)
  }
  q.as({gloss: 1}, g => g.ico(0.09, 0.088, 0, 0.026, '#2b4257', {squash: 0.7}))
  for (const [dx, dz] of [
    [0.13, 0],
    [-0.08, 0.04],
    [-0.08, -0.04]
  ] as const)
    stick(q, [dx, 0, dz], [dx, 0.05, dz], 0.008, CZERN)
  s.add(q, x, y, z, turn, k)
}

/** Podwójne działko przeciwlotnicze */
function dzialko(s: Shape, x: number, y: number, z: number, k: number, color: string, back = false): void {
  const d = back ? -1 : 1
  s.cylinder(x, y, z, 0.05 * k, 0.05 * k, color, {sides: 6})
  for (const o of [-0.016, 0.016]) stick(s, [x, y + 0.06 * k, z + o * k], [x + 0.15 * k * d, y + 0.15 * k, z + o * k], 0.009 * k, CZERN)
}

export const WOJENNE: Record<string, ProjektStatku> = {
  blyskotka: {
    k: {
      l: 7,
      w: 0.94,
      draft: 0.24,
      plan: [
        [0, 0.5],
        [0.06, 0.74],
        [0.25, 0.94],
        [0.5, 1],
        [0.7, 0.86],
        [0.88, 0.44],
        [1, 0.02]
      ],
      deck: [
        [0, 0.27],
        [0.4, 0.26],
        [0.62, 0.28],
        [0.62, 0.45],
        [0.85, 0.5],
        [1, 0.62]
      ],
      sheer: [
        [0, 0.275],
        [0.4, 0.265],
        [0.62, 0.285],
        [0.62, 0.455],
        [0.85, 0.505],
        [1, 0.64]
      ],
      rake: [0.12, 0.42],
      flare: [0.93, 0.4],
      keel: 0.35,
      under: '#6e3a35',
      floor: '#8a8f8c',
      rail: '#aab2b8',
      planks: 2,
      gloss: 0.25
    },
    rys(a) {
      const {s, color} = a
      const jasny = shade(color, 1.12)
      const ciemny = shade(color, 0.8)
      a.kadlub()
      a.napis('H34', 0.86, 0.24, 0.17, BIEL)
      a.bulaje(0.66, 0.9, 0.37, 9, 0.015, '#4d6a7a', null)
      a.bulaje(0.12, 0.58, 0.17, 16, 0.014, '#4d6a7a', null)
      // Mostek w trzech piętrach
      const y1 = nadbudowka(a, {
        x0: 0.72,
        x1: 1.5,
        w0: 0.27,
        w1: 0.23,
        y: 0.45,
        h: 0.22,
        front: 0.04,
        cut: [0.14, 0.12],
        color: jasny,
        roof: ciemny,
        over: 0.02,
        okna: {v: [0.4, 0.62], step: 0.045, gap: 0.09, lit: 0.6}
      })
      const y2 = nadbudowka(a, {
        x0: 0.8,
        x1: 1.38,
        w0: 0.21,
        w1: 0.19,
        y: y1,
        h: 0.2,
        front: 0.02,
        cut: [0.12, 0.1],
        color: jasny,
        roof: ciemny,
        over: 0.045,
        okna: {v: [0.42, 0.78], step: 0.075, gap: 0.02, lit: 1}
      })
      nadbudowka(a, {x0: 0.86, x1: 1.12, w0: 0.12, y: y2, h: 0.13, front: 0.03, color: jasny, roof: ciemny})
      s.box(0.98, y2 + 0.13, 0, 0.09, 0.05, 0.36, ciemny, {bottom: true})
      // Maszt palowy, reje i radar
      maszt(s, 0.62, 0.45, 1.5, 0.03, jasny)
      for (const m of [1, -1]) stick(s, [0.42, 0.45, 0.16 * m], [0.62, 1.35, 0], 0.014, jasny)
      stick(s, [0.62, 1.5, -0.26], [0.62, 1.5, 0.26], 0.012, jasny)
      stick(s, [0.62, 1.28, -0.18], [0.62, 1.28, 0.18], 0.012, jasny)
      radar(a, 0.62, 1.95, 0, 0.26, '#c3cad0')
      komin(a, 0.12, 0.27, 0, 0.17, 0.72, [jasny, ciemny], {long: 1.35, lean: 0.14, dym: 0.55, band: [0.7, 0.8]})
      komin(a, -0.72, 0.27, 0, 0.17, 0.66, [jasny, ciemny], {long: 1.35, lean: 0.14, dym: 0.55, band: [0.7, 0.8]})
      // Rufowe stanowisko i trzy pary wież
      const r = nadbudowka(a, {
        x0: -1.95,
        x1: -1.35,
        w0: 0.2,
        y: 0.265,
        h: 0.2,
        cut: [0.08, 0.08],
        tyl: [0.08, 0.08],
        color: jasny,
        roof: ciemny,
        over: 0.02,
        okna: {v: [0.4, 0.66], step: 0.045, gap: 0.09}
      })
      wieza(a, 2.35, 0.545, 0, 0.32, 2, jasny)
      wieza(a, 1.78, 0.68, 0, 0.32, 2, jasny)
      s.cylinder(1.78, 0.46, 0, 0.16, 0.2, ciemny, {sides: 9})
      wieza(a, -1.68, r + 0.05, 0, 0.32, 2, jasny, true)
      wieza(a, -2.5, 0.32, 0, 0.32, 2, jasny, true)
      a.bliski(q => {
        // Aparat torpedowy między kominami
        q.cylinder(-0.3, 0.26, 0, 0.12, 0.05, ciemny, {sides: 9})
        for (const z of [-0.09, -0.03, 0.03, 0.09])
          q.barrel(-0.3, 0.345, z, 0.028, 0.52, z > 0 ? jasny : shade(jasny, 0.95), {sides: 6, cap: CZERN})
        zurawiki(q, 0.3, 0.27, 0.34, 0.34, 1, 0.24, null, BIEL)
        zurawiki(q, 0.3, 0.27, -0.34, 0.34, -1, 0.24, null, BIEL)
        szalupa(q, -1.12, 0.28, 0.24, 0.3, jasny, '#8a8a72')
        // Bomby głębinowe w zrzutni; w środku ogórki
        for (const z of [-0.17, 0.17])
          for (let i = 0; i < 4; i++) q.barrel(-3.12 + i * 0.075, 0.31, z, 0.034, 0.08, '#4f6b4a', {along: 'z', sides: 7, cap: '#3f573c'})
        for (const m of [1, -1]) {
          // Zdwojone działka przeciwlotnicze
          for (const x of [-1.12, 0.36]) {
            q.cylinder(x, 0.46 - (x < 0 ? 0.19 : 0), 0.3 * m, 0.045, 0.06, ciemny, {sides: 6})
            for (const d of [-0.014, 0.014])
              stick(q, [x, 0.53 - (x < 0 ? 0.19 : 0), 0.3 * m + d], [x + 0.13, 0.62 - (x < 0 ? 0.19 : 0), 0.3 * m + d], 0.008, CZERN)
          }
          polery(q, 2.75, 0.555, 0.1 * m, 0.016)
          polery(q, -2.95, 0.275, 0.2 * m, 0.016)
        }
        lina(q, [0.62, 1.9, 0], [3.4, 0.66, 0], 0.005, STAL_C)
        lina(q, [0.62, 1.9, 0], [-3.3, 0.36, 0], 0.005, STAL_C)
        beam(q, [0.98, y2 + 0.2, 0], [1.16, y2 + 0.2, 0], 0.03, 0.03, CZERN, {caps: true})
        q.as({neon: 0.8}, g => g.cylinder(0.9, y2 + 0.18, 0.13, 0.035, 0.03, '#ffe9a8', {sides: 7}))
      })
      winda(s, 2.9, 0.58, 0, 0.045)
      relingBurt(a, 0.64, 0.98, 0.09, '#b9c1c7', {n: 5, step: 0.3})
      relingBurt(a, 0.02, 0.6, 0.09, '#b9c1c7', {n: 6, step: 0.34, rufa: true})
      kotwica(a, 0.93, 0.15)
      for (const m of [1, -1]) sruba(a, -3.2, -0.14, 0.14 * m, 0.09)
      pozycyjne(a, 1.1, y1 + 0.08, 0.215, 0.024)
      bandera(a, -3.42, 0.72, 0, 0.32, undefined, 0.45)
      a.miejsce(1.2, y2 + 0.02, 0)
        .miejsce(2.95, 0.6, 0.1)
        .miejsce(2.05, 0.51, -0.2)
        .miejsce(-0.95, 0.265, 0.1)
        .miejsce(-2.05, 0.27, -0.1, {angle: Math.PI})
        .miejsce(-2.95, 0.27, 0, {angle: Math.PI})
    }
  },

  kanonierka: {
    k: {
      l: 2.7,
      w: 0.68,
      draft: 0.12,
      plan: [
        [0, 0.82],
        [0.2, 0.96],
        [0.5, 1],
        [0.75, 0.78],
        [0.92, 0.36],
        [1, 0.03]
      ],
      deck: [
        [0, 0.2],
        [0.6, 0.22],
        [1, 0.34]
      ],
      sheer: [
        [0, 0.21],
        [0.6, 0.235],
        [1, 0.37]
      ],
      rake: [0, 0.4],
      flare: [0.86, 0.36],
      keel: 0.2,
      under: '#6e3a35',
      floor: '#7d8584',
      planks: 1,
      gloss: 0.3
    },
    rys(a) {
      const {s, color} = a
      const jasny = shade(color, 1.12)
      const ciemny = shade(color, 0.76)
      a.kadlub()
      a.napis('712', 0.74, 0.14, 0.11, BIEL)
      const y1 = nadbudowka(a, {
        x0: -0.6,
        x1: 0.42,
        w0: 0.24,
        w1: 0.2,
        y: 0.215,
        h: 0.2,
        front: 0.08,
        side: 0.02,
        cut: [0.12, 0.08],
        tyl: [0.06, 0.05],
        color: jasny,
        roof: ciemny,
        okna: {v: [0.45, 0.68], step: 0.05, gap: 0.12, lit: 0.6}
      })
      const y2 = nadbudowka(a, {
        x0: -0.22,
        x1: 0.32,
        w0: 0.19,
        w1: 0.16,
        y: y1,
        h: 0.19,
        front: 0.05,
        side: 0.02,
        cut: [0.1, 0.07],
        color: jasny,
        roof: ciemny,
        over: 0.02,
        okna: {v: [0.36, 0.8], step: 0.08, gap: 0.02, lit: 1}
      })
      wieza(a, 0.74, 0.3, 0, 0.25, 1, jasny)
      wieza(a, -0.92, 0.26, 0, 0.22, 2, jasny, true)
      for (const m of [1, -1]) stick(s, [-0.2, y2, 0.1 * m], [-0.1, y2 + 0.42, 0], 0.014, jasny)
      stick(s, [-0.02, y2, 0], [-0.1, y2 + 0.42, 0], 0.014, jasny)
      radar(a, -0.1, y2 + 0.42, 0, 0.2, '#c3cad0')
      a.bliski(q => {
        for (const m of [1, -1]) {
          // Wyrzutnie: jedna na rakiety, jedna na mandaty
          beam(q, [-0.42, 0.24, 0.27 * m], [-0.72, 0.36, 0.29 * m], 0.08, 0.08, ciemny, {caps: true})
          kolo(q, 0.05, 0.32, 0.225 * m, 0.045, m as 1 | -1)
          lampka(q, 0.1, y2 + 0.03, 0.12 * m, 0.02)
          polery(q, 1.05, 0.33, 0.07 * m, 0.012)
        }
        q.box(-1.15, 0.205, 0, 0.22, 0.05, 0.12, '#33343c', {taper: 0.8}).box(-1.18, 0.25, 0, 0.12, 0.03, 0.05, '#f07a2a')
        // Kapok w rozmiarze uniwersalnym, czyli za dużym
        q.box(-0.62, 0.3, 0.06, 0.02, 0.12, 0.1, '#f07a2a')
        q.as({neon: 1}, g => g.ico(0.05, y2 + 0.04, 0, 0.026, '#3a8cff'))
        lina(q, [-0.1, y2 + 0.4, 0], [1.28, 0.38, 0], 0.004, STAL_C)
      })
      relingBurt(a, 0.02, 0.98, 0.1, '#b9c1c7', {n: 8, step: 0.24, rufa: true, dziob: true, r: 0.005})
      kotwica(a, 0.93, 0.08)
      for (const m of [1, -1]) sruba(a, a.x(0.03), -0.08, 0.16 * m, 0.06, 4)
      pozycyjne(a, 0.2, y1 + 0.08, 0.185, 0.016)
      bandera(a, a.x(0.01), 0.58, 0, 0.2, undefined, 0.36)
      a.miejsce(0.12, y2 + 0.02, 0.08)
        .miejsce(0.5, 0.235, 0.14)
        .miejsce(0.5, 0.235, -0.14)
        .miejsce(-0.72, 0.21, 0.1, {angle: Math.PI})
        .miejsce(-1.24, 0.2, 0.16, {angle: Math.PI})
    }
  },

  galeon: {
    k: {
      l: 5.2,
      w: 1.42,
      draft: 0.34,
      plan: [
        [0, 0.62],
        [0.1, 0.8],
        [0.35, 1],
        [0.66, 0.96],
        [0.84, 0.66],
        [1, 0.05]
      ],
      deck: [
        [0, 1.16],
        [0.14, 1.08],
        [0.14, 0.84],
        [0.32, 0.8],
        [0.32, 0.52],
        [0.72, 0.52],
        [0.72, 0.74],
        [1, 0.86]
      ],
      sheer: [
        [0, 1.3],
        [0.14, 1.2],
        [0.14, 0.98],
        [0.32, 0.93],
        [0.32, 0.67],
        [0.72, 0.67],
        [0.72, 0.86],
        [1, 1.0]
      ],
      rake: [0.12, 0.6],
      flare: [1, 0.6],
      keel: 0.45,
      wale: '#c4392c',
      rail: MOSIADZ,
      floor: '#c08b52',
      planks: 4,
      gloss: 0.25
    },
    rys(a) {
      const {s, color} = a
      a.kadlub()
      for (const y of [0.2, 0.42]) a.pas(0.02, 0.97, [y + 0.12, y + 0.05], [y + 0.15, y + 0.08], shade(color, 0.66), {n: 8, gloss: 0})
      furty(a, 0.2, 0.76, 0.34, 9, 0.1, CZERWIEN)
      furty(a, 0.38, 0.68, 0.53 - 0.02, 5, 0.075, CZERWIEN)
      pawez(a, 0.6, 3, 0.22, 0.4, MOSIADZ)
      // Trzy maszty z czerwonymi krzyżami i smok na dziobie
      const [m1, m2, m3] = [1.22, 0.02, -1.42]
      for (const [x, y, h] of [
        [m1, 0.74, 2.7],
        [m2, 0.5, 3.4],
        [m3, 0.84, 2.0]
      ] as const)
        maszt(s, x, y, h, 0.055, DREWNO)
      rejowy(a, m1 + 0.07, 2.4, 1.7, 1.15, {znak: 'krzyz', belly: 0.22})
      rejowy(a, m1 + 0.06, 3.2, 1.15, 0.68, {belly: 0.2})
      rejowy(a, m2 + 0.07, 2.5, 2.0, 1.4, {znak: 'krzyz', belly: 0.22})
      rejowy(a, m2 + 0.06, 3.5, 1.35, 0.84, {belly: 0.2})
      grot(a, m3 - 0.05, 1.5, 1.2, 1.0, {peak: 0.3, belly: 0.12})
      wanty(a, m1, 2.6, 0.74, 0.18, 7)
      wanty(a, m2, 2.9, 0.5, 0.2, 7)
      for (const [x, y, r] of [
        [m1, 2.62, 0.13],
        [m2, 2.98, 0.15]
      ] as const)
        s.cylinder(x, y, 0, r * 0.75, 0.12, DREWNO_C, {sides: 8, r2: r, top: DREWNO})
      beam(s, [a.x(0.96), 0.94, 0], [a.x(1) + 0.95, 1.36, 0], 0.08, 0.08, DREWNO, {caps: true, tip: 0.5})
      const zloty = MOSIADZ
      s.tube(
        [
          [a.x(1) - 0.1, 0.78, 0],
          [a.x(1) + 0.14, 0.86, 0],
          [a.x(1) + 0.2, 1.02, 0],
          [a.x(1) + 0.32, 1.08, 0]
        ],
        0.09,
        zloty,
        {sides: a.far ? 4 : 6, r2: 0.06}
      )
      a.bliski(q => {
        beam(q, [a.x(1) + 0.3, 1.09, 0], [a.x(1) + 0.52, 1.03, 0], 0.11, 0.08, zloty, {caps: true, tip: 0.6})
        beam(q, [a.x(1) + 0.3, 1.02, 0], [a.x(1) + 0.46, 0.96, 0], 0.08, 0.03, shade(zloty, 0.8), {caps: true, tip: 0.6})
        for (const m of [1, -1]) {
          q.box(a.x(1) + 0.34, 1.12, 0.045 * m, 0.03, 0.035, 0.02, CZERWIEN)
          beam(q, [a.x(1) + 0.28, 1.13, 0.03 * m], [a.x(1) + 0.18, 1.26, 0.07 * m], 0.03, 0.03, zloty, {tip: 0.1})
          // Latarnie rufowe
          q.as({neon: 0.8}, g =>
            g.lathe(
              a.x(0) - 0.04,
              1.4,
              0.3 * m,
              [
                [0.03, 0],
                [0.055, 0.05],
                [0.055, 0.11],
                [0.02, 0.17]
              ],
              '#ffcf6a',
              6
            )
          )
          stick(q, [a.x(0.01), 1.28, 0.3 * m], [a.x(0) - 0.04, 1.4, 0.3 * m], 0.012, MOSIADZ)
          for (const x of [0.45, -0.38]) armata(q, x, 0.52, 0.48 * m, 0.26, m as 1 | -1)
        }
        // Kulig: sanki zamiast kul
        q.box(-0.02, 0.56, 0.24, 0.3, 0.03, 0.13, CZERWIEN, {bottom: true})
        for (const m of [1, -1])
          q.tube(
            [
              [-0.16, 0.53, 0.24 + 0.055 * m],
              [0.12, 0.53, 0.24 + 0.055 * m],
              [0.2, 0.6, 0.24 + 0.055 * m]
            ],
            0.01,
            DREWNO,
            {sides: 4}
          )
        beczka(q, -0.6, 0.52, -0.24, 0.08)
        beczka(q, -0.66, 0.52, -0.05, 0.08)
        lina(q, [a.x(1) + 0.9, 1.34, 0], [m1, 3.35, 0], 0.007, '#4a3a2c')
        lina(q, [m1, 3.35, 0], [m2, 3.8, 0], 0.007, '#4a3a2c')
        lina(q, [m2, 3.8, 0], [m3, 2.76, 0], 0.007, '#4a3a2c')
        lina(q, [m3, 2.76, 0], [a.x(0.01), 1.32, 0], 0.007, '#4a3a2c')
        ster(q, a.x(0.2), 0.82, 0, 0.14)
      })
      s.box(a.x(0) - 0.02, -0.3, 0, 0.12, 0.8, 0.04, shade(color, 0.7))
      kotwica(a, 0.88, 0.2)
      pozycyjne(a, a.x(0.76), 0.88, 0.62, 0.024)
      bandera(a, m2, 4.05, 0, 0.42, [BIEL, CZERWIEN])
      bandera(a, m1, 3.6, 0, 0.3, [CZERWIEN, CZERWIEN])
      a.miejsce(a.x(0.17), 0.84, 0)
        .miejsce(a.x(0.06), 1.13, 0.2)
        .miejsce(a.x(0.06), 1.13, -0.2)
        .miejsce(0.75, 0.52, 0.2)
        .miejsce(0.75, 0.52, -0.25)
        .miejsce(-0.3, 0.52, 0)
        .miejsce(1.7, 0.79, 0.14)
        .miejsce(2.1, 0.83, -0.02)
    }
  },

  orzeszek: {
    k: {
      l: 5.2,
      w: 0.5,
      draft: 0.3,
      plan: [
        [0, 0.12],
        [0.12, 0.6],
        [0.35, 1],
        [0.7, 1],
        [0.9, 0.5],
        [1, 0.04]
      ],
      deck: [
        [0, 0.1],
        [0.12, 0.17],
        [0.85, 0.2],
        [1, 0.26]
      ],
      rake: [-0.02, 0.16],
      flare: [1.28, 1.1],
      keel: 0.7,
      under: '#33343c',
      wale: '#33343c',
      floor: '#4a4f52',
      planks: 2,
      gloss: 0.3
    },
    rys(a) {
      const {s, color} = a
      a.kadlub()
      const jasny = shade(color, 1.15)
      a.pas(0.16, 0.84, 0.09, 0.11, CZERN, {n: 20, gap: 0.5, gloss: 0})
      // Kiosk z numerem i lornetką
      const low = rzut(-0.42, 0.52, 0.17, 0.17, [0.2, 0.13], [0.24, 0.13])
      graniak(
        s,
        low,
        rzut(-0.36, 0.48, 0.15, 0.15, [0.18, 0.11], [0.22, 0.11]),
        0.18,
        0.56,
        i => (i % 2 ? shade(jasny, 0.94) : jasny),
        '#4a4f52'
      )
      graniak(s, rzut(-0.02, 0.48, 0.15, 0.15, [0.18, 0.11]), rzut(0.0, 0.46, 0.14, 0.14, [0.16, 0.1]), 0.56, 0.7, jasny, '#4a4f52')
      for (const [i, h] of [0.62, 0.46].entries()) s.cylinder(-0.08 - i * 0.12, 0.56, 0, 0.022, h, STAL_C, {sides: 5})
      s.box(-0.05, 1.16, 0, 0.09, 0.05, 0.05, STAL_C, {bottom: true})
      wieza(a, 0.98, 0.25, 0, 0.26, 1, jasny)
      a.bliski(q => {
        // Peryskop ma oko i nie boi się go użyć
        q.box(-0.002, 1.165, 0, 0.006, 0.036, 0.036, '#8fd0e8')
        const p = 0.158
        for (const m of [1, -1]) {
          const napis = (xs: readonly (readonly [number, number, number, number])[]): void => {
            for (const [x, y, w, h] of xs) q.box(x * m, 0.3 + y, p * m, w, h, 0.014, BIEL)
          }
          // 85A, jak na zdjęciach
          napis([
            [-0.16, 0, 0.08, 0.018],
            [-0.16, 0.06, 0.08, 0.018],
            [-0.16, 0.12, 0.08, 0.018],
            [-0.195, 0, 0.018, 0.138],
            [-0.125, 0, 0.018, 0.138]
          ])
          napis([
            [-0.03, 0, 0.08, 0.018],
            [-0.03, 0.06, 0.08, 0.018],
            [-0.03, 0.12, 0.08, 0.018],
            [-0.065, 0.06, 0.018, 0.078],
            [0.005, 0, 0.018, 0.07]
          ])
          napis([
            [0.1, 0.12, 0.08, 0.018],
            [0.1, 0.055, 0.08, 0.018],
            [0.065, 0, 0.018, 0.138],
            [0.135, 0, 0.018, 0.138]
          ])
          reling(
            q,
            [
              [0.9 + 0.35, 0.2, 0.19 * m],
              [2.0, 0.22, 0.12 * m]
            ],
            0.1,
            '#8d97a5',
            {step: 0.24, r: 0.004}
          )
          reling(
            q,
            [
              [-0.55, 0.19, 0.22 * m],
              [-1.9, 0.165, 0.14 * m]
            ],
            0.1,
            '#8d97a5',
            {step: 0.27, r: 0.004}
          )
          beam(q, [-2.2, 0.0, 0.05 * m], [-2.35, 0.0, 0.4 * m], 0.2, 0.02, color, {caps: true})
        }
        // Wiewiórka w luku. To ona wymyśliła nazwę.
        q.cylinder(-0.85, 0.18, 0, 0.09, 0.03, STAL_C, {sides: 8, top: CZERN})
        ball(q, -0.85, 0.19, 0, 0.05, '#c4642f', 6)
        ball(q, -0.82, 0.29, 0, 0.036, '#c4642f', 6)
        for (const m of [1, -1])
          q.box(-0.83, 0.345, 0.02 * m, 0.014, 0.03, 0.012, '#c4642f', {taper: 0.3}).box(-0.79, 0.318, 0.014 * m, 0.006, 0.01, 0.008, CZERN)
        q.tube(
          [
            [-0.9, 0.22, 0],
            [-0.97, 0.32, 0],
            [-0.93, 0.42, 0]
          ],
          0.03,
          '#d87a3f',
          {sides: 5, r2: 0.045}
        )
        ball(q, -0.775, 0.235, 0, 0.022, '#a8703d', 5)
        // Przecinak do sieci na dziobie
        for (let i = 0; i < 5; i++)
          beam(q, [2.2 + i * 0.07, 0.24 + i * 0.012, 0], [2.23 + i * 0.07, 0.32 + i * 0.012, 0], 0.012, 0.045, STAL_C, {tip: 0.1})
        lina(q, [2.5, 0.28, 0], [0.2, 0.84, 0], 0.004, CZERN)
        lina(q, [-0.2, 0.9, 0], [-2.45, 0.14, 0], 0.004, CZERN)
        q.box(1.6, 0.21, 0, 0.3, 0.02, 0.12, shade(color, 0.7))
      })
      s.box(-2.4, -0.3, 0, 0.22, 0.52, 0.03, shade(color, 0.8))
      for (const m of [1, -1]) sruba(a, -2.35, -0.12, 0.14 * m, 0.1, 3)
      pozycyjne(a, 0.3, 0.6, 0.158, 0.016)
      bandera(a, -0.38, 1.0, 0, 0.22, undefined, 0.42)
      a.miejsce(0.22, 0.56, 0)
        .miejsce(1.45, 0.205, 0)
        .miejsce(1.85, 0.215, 0)
        .miejsce(-1.25, 0.18, 0, {angle: Math.PI})
        .miejsce(-0.62, 0.185, 0.08)
    }
  },

  gawron: {
    k: {
      l: 6.2,
      w: 1.0,
      draft: 0.24,
      plan: [
        [0, 0.82],
        [0.3, 1],
        [0.55, 1],
        [0.75, 0.8],
        [0.9, 0.42],
        [1, 0.02]
      ],
      deck: [
        [0, 0.32],
        [0.26, 0.32],
        [0.26, 0.5],
        [0.7, 0.5],
        [1, 0.58]
      ],
      sheer: [
        [0, 0.33],
        [0.26, 0.33],
        [0.26, 0.51],
        [0.7, 0.51],
        [1, 0.62]
      ],
      rake: [0.05, 0.55],
      flare: [0.82, 0.3],
      keel: 0.3,
      under: '#6e3a35',
      wale: '#7f8d96',
      floor: '#5f6a6e',
      planks: 1,
      gloss: 0.2,
      // Rufa wciąż czeka na farbę
      paint: (strip, f, color) => (strip >= 2 ? (f < 0.2 ? '#a8553c' : f < 0.31 ? '#b8705a' : color) : undefined)
    },
    rys(a) {
      const {s, color} = a
      const jasny = shade(color, 1.1)
      a.kadlub()
      a.napis('241', 0.84, 0.3, 0.17, BIEL)
      // Same skosy: radar nie widzi, inwestor też nie
      const y1 = nadbudowka(a, {
        x0: -1.35,
        x1: 1.35,
        w0: 0.46,
        w1: 0.42,
        y: 0.5,
        h: 0.34,
        front: 0.22,
        back: 0.14,
        side: 0.09,
        cut: [0.3, 0.2],
        tyl: [0.16, 0.14],
        color: jasny,
        roof: '#5f6a6e'
      })
      const y2 = nadbudowka(a, {
        x0: 0.1,
        x1: 1.14,
        w0: 0.33,
        w1: 0.3,
        y: y1,
        h: 0.28,
        front: 0.2,
        back: 0.12,
        side: 0.07,
        cut: [0.24, 0.16],
        tyl: [0.12, 0.1],
        color: jasny,
        roof: '#5f6a6e',
        okna: {v: [0.46, 0.8], step: 0.16, gap: 0.02, color: SZYBA_C, lit: 1, sciany: [1, 2, 3, 4, 5]}
      })
      const wierza = rzut(0.2, 0.66, 0.16, 0.16, [0.1, 0.08], [0.1, 0.08])
      graniak(s, wierza, rzut(0.32, 0.54, 0.05, 0.05, [0.05, 0.03], [0.05, 0.03]), y2, y2 + 0.62, jasny, '#5f6a6e')
      kopula(s, 0.43, y2 + 0.62, 0, 0.09, '#c3cad0')
      radar(a, 0.43, y2 + 0.76, 0, 0.2, '#c3cad0')
      const kom = rzut(-0.86, -0.36, 0.2, 0.2, [0.1, 0.08], [0.1, 0.08])
      graniak(s, kom, rzut(-0.8, -0.46, 0.13, 0.13, [0.08, 0.06], [0.08, 0.06]), y1, y1 + 0.3, jasny, CZERN)
      a.dym(-0.63, y1 + 0.3, 0, 0.3)
      wieza(a, 2.0, 0.59, 0, 0.38, 1, jasny)
      ladowisko(a, -2.3, 0.32, 0.4, '#5f6a6e', BIEL)
      a.bliski(q => {
        // Rusztowanie i folia: „jeszcze tylko odbiory”
        for (const x of [-1.62, -1.4]) for (const m of [1, -1]) stick(q, [x, 0.32, 0.4 * m], [x, 1.1, 0.36 * m], 0.012, '#f0bf2a')
        for (const y of [0.62, 0.86, 1.1]) for (const x of [-1.62, -1.4]) stick(q, [x, y, -0.38], [x, y, 0.38], 0.01, '#f0bf2a')
        q.box(-1.51, 0.85, 0, 0.26, 0.018, 0.8, DREWNO_J, {bottom: true})
        q.box(-1.51, 0.87, 0.2, 0.07, 0.16, 0.09, '#f07a2a', {taper: 0.85})
          .box(-1.51, 1.03, 0.2, 0.06, 0.065, 0.06, '#e8b48a')
          .box(-1.51, 1.09, 0.2, 0.075, 0.03, 0.07, '#f0bf2a')
        q.box(-0.95, y1 + 0.002, 0.14, 0.42, 0.012, 0.3, '#2f78b7', {taper: 0.9})
          .box(-1.0, y1 + 0.012, -0.12, 0.05, 0.07, 0.05, '#a8553c')
          .box(-0.9, y1 + 0.012, -0.16, 0.05, 0.07, 0.05, BIEL)
        // Gawron na maszcie. Czekał osiemnaście lat, poczeka i dziś.
        ball(q, 0.36, y2 + 0.66, 0.09, 0.04, '#1f2230', 6)
        ball(q, 0.4, y2 + 0.72, 0.09, 0.024, '#1f2230', 6)
        q.box(0.432, y2 + 0.722, 0.09, 0.03, 0.01, 0.01, '#8d97a5')
        beam(q, [0.33, y2 + 0.68, 0.09], [0.26, y2 + 0.66, 0.09], 0.03, 0.012, '#1f2230', {caps: true})
        for (const m of [1, -1]) {
          kolo(q, -0.2, 0.68, 0.425 * m, 0.05, m as 1 | -1)
          for (let i = 0; i < 3; i++)
            beam(q, [-0.1 + i * 0.09, y1, 0.02], [-0.1 + i * 0.09, y1 + 0.16, 0.24 * m], 0.05, 0.05, STAL_C, {caps: true})
          polery(q, 2.6, 0.57, 0.08 * m, 0.016)
        }
      })
      relingBurt(a, 0.02, 0.25, 0.1, '#b9c1c7', {n: 3, step: 0.3, rufa: true})
      relingBurt(a, 0.72, 0.97, 0.1, '#b9c1c7', {n: 4, step: 0.26})
      kotwica(a, 0.94, 0.13)
      for (const m of [1, -1]) sruba(a, a.x(0.03), -0.14, 0.22 * m, 0.1, 5)
      pozycyjne(a, 0.7, y2 - 0.06, 0.29, 0.02)
      bandera(a, -3.04, 0.78, 0, 0.3, undefined, 0.46)
      a.miejsce(0.86, y2, 0)
        .miejsce(1.62, 0.5, 0.24)
        .miejsce(1.62, 0.5, -0.24)
        .miejsce(-2.3, 0.34, 0.12, {angle: Math.PI})
        .miejsce(-2.3, 0.34, -0.14, {angle: Math.PI})
        .miejsce(2.45, 0.56, 0)
    }
  },

  pancernik: {
    k: {
      l: 12.4,
      w: 1.95,
      draft: 0.5,
      plan: [
        [0, 0.3],
        [0.08, 0.6],
        [0.25, 0.94],
        [0.5, 1],
        [0.66, 0.88],
        [0.84, 0.46],
        [1, 0.02]
      ],
      deck: [
        [0, 0.56],
        [0.3, 0.6],
        [0.6, 0.62],
        [0.82, 0.74],
        [1, 1.02]
      ],
      sheer: [
        [0, 0.57],
        [0.3, 0.61],
        [0.6, 0.63],
        [0.82, 0.76],
        [1, 1.06]
      ],
      rake: [0.3, 0.5],
      flare: [0.97, 0.4],
      keel: 0.6,
      under: '#6e3a35',
      floor: '#c39a68',
      rail: '#aab2b8',
      planks: 4,
      gloss: 0.25
    },
    rys(a) {
      const {s, color} = a
      const jasny = shade(color, 1.1)
      const ciemny = shade(color, 0.8)
      a.kadlub()
      a.bulaje(0.66, 0.92, 0.5, 14, 0.02, '#4d6a7a', null)
      a.bulaje(0.06, 0.24, 0.36, 10, 0.02, '#4d6a7a', null)
      // Pagoda: każde piętro dobudował inny admirał
      const y0 = 0.62
      const baza = nadbudowka(a, {
        x0: -1.9,
        x1: 1.7,
        w0: 0.58,
        w1: 0.46,
        y: y0,
        h: 0.2,
        cut: [0.4, 0.26],
        tyl: [0.4, 0.26],
        color: jasny,
        roof: ciemny,
        over: 0.02,
        okna: {v: [0.4, 0.64], step: 0.05, gap: 0.16, lit: 0.5}
      })
      let y = nadbudowka(a, {
        x0: -1.5,
        x1: 1.3,
        w0: 0.42,
        w1: 0.34,
        y: baza,
        h: 0.18,
        cut: [0.3, 0.18],
        tyl: [0.3, 0.2],
        color: jasny,
        roof: ciemny,
        over: 0.02
      })
      const x = 0.86
      for (const [w, h, o] of [
        [0.27, 0.24, 0.05],
        [0.23, 0.2, 0.06],
        [0.2, 0.2, 0.05],
        [0.17, 0.18, 0.07],
        [0.14, 0.18, 0.04]
      ] as const)
        y = nadbudowka(a, {
          x0: x - w * 1.15,
          x1: x + w * 1.1,
          w0: w,
          y,
          h,
          cut: [w * 0.5, w * 0.4],
          tyl: [w * 0.5, w * 0.4],
          color: jasny,
          roof: ciemny,
          over: o,
          okna: {v: [0.4, 0.76], step: 0.08, gap: 0.03, lit: 1}
        })
      s.box(x, y, 0, 0.12, 0.08, 0.72, ciemny, {bottom: true})
      radar(a, x, y + 0.08, 0, 0.34, '#c3cad0')
      komin(a, -0.12, baza + 0.18, 0, 0.27, 0.86, [jasny, jasny], {long: 1.4, lean: 0.42, sides: 9, dym: 0.9})
      for (const m of [1, -1]) stick(s, [-0.95, baza, 0.2 * m], [-1.15, 2.2, 0], 0.02, jasny)
      stick(s, [-0.72, baza, 0], [-1.15, 2.2, 0], 0.02, jasny)
      stick(s, [-1.15, 1.95, -0.34], [-1.15, 1.95, 0.34], 0.014, jasny)
      const tyl = nadbudowka(a, {
        x0: -1.75,
        x1: -1.3,
        w0: 0.24,
        y: baza,
        h: 0.3,
        tyl: [0.12, 0.1],
        cut: [0.12, 0.1],
        color: jasny,
        roof: ciemny,
        over: 0.04,
        okna: {v: [0.4, 0.7], step: 0.07, gap: 0.05}
      })
      // Największe działa świata
      for (const [px, py, back] of [
        [3.05, 0.78, false],
        [2.0, 0.98, false],
        [-2.85, 0.68, true]
      ] as const) {
        s.cylinder(px, 0.58, 0, 0.44, py - 0.6, ciemny, {sides: a.far ? 8 : 12})
        wieza(a, px, py, 0, 0.92, 3, jasny, back)
      }
      wieza(a, 1.42, baza + 0.2, 0, 0.42, 3, jasny)
      wieza(a, -2.02, baza + 0.02, 0, 0.42, 3, jasny, true)
      for (const m of [1, -1]) wieza(a, 0.1, baza - 0.02, 0.56 * m, 0.34, 3, jasny)
      a.bliski(q => {
        for (const m of [1, -1] as const) {
          for (const px of [-1.6, -1.2, -0.8, -0.4, 0.5, 0.9, 1.3])
            dzialko(q, px, y0, (0.74 - Math.abs(px) * 0.03) * m, 1.1, ciemny, px < 0)
          for (const px of [-1.0, -0.55, 0.35]) dzialko(q, px, baza + 0.02, 0.44 * m, 0.9, ciemny, px < 0)
          szalupa(q, -2.3, 0.62, 0.6 * m, 0.5, jasny, '#8a8a72')
          polery(q, 4.6, 0.86, 0.2 * m, 0.028)
          polery(q, -5.4, 0.58, 0.24 * m, 0.028)
          // Katapulty z wodnosamolotami
          beam(q, [-4.4, 0.68, 0.34 * m], [-5.3, 0.68, 0.42 * m], 0.08, 0.05, STAL_C, {caps: true})
          kolo(q, 1.0, baza + 0.1, 0.41 * m, 0.06, m)
        }
        samolot(q, -4.7, 0.73, 0.37, 1.35, '#4f7a4a', Math.PI, false)
        q.box(-4.7, 0.6, -0.1, 0.5, 0.03, 0.3, ciemny)
        // Bufet: jeden stolik, jedno krzesło, jedna zupa
        const bx = -3.75
        q.box(bx, 0.6, 0.42, 0.14, 0.1, 0.14, CZERWIEN, {top: BIEL}).box(bx - 0.14, 0.6, 0.42, 0.07, 0.06, 0.07, DREWNO)
        q.lathe(
          bx,
          0.7,
          0.42,
          [
            [0.02, 0],
            [0.045, 0.03],
            [0.036, 0.026]
          ],
          BIEL,
          7
        )
        stick(q, [bx + 0.1, 0.6, 0.54], [bx + 0.1, 0.92, 0.54], 0.01, DREWNO)
        q.lathe(
          bx + 0.02,
          0.86,
          0.46,
          [
            [0.2, 0],
            [0, 0.09]
          ],
          [CZERWIEN, BIEL],
          8
        )
        // Złoty krążek na dziobie: rolka z łososiem
        for (const m of [1, -1]) {
          const p = a.skin(0.985, 0.8, 0.01)
          q.barrel(p[0] + 0.03, 0.82, p[2] * m, 0.075, 0.03, CZERN, {along: 'z', sides: 8, cap: BIEL}).barrel(
            p[0] + 0.03,
            0.82,
            (p[2] + 0.004) * m,
            0.036,
            0.032,
            '#f07a4a',
            {along: 'z', sides: 6}
          )
        }
        lina(q, [-1.15, 2.18, 0], [6.1, 1.1, 0], 0.006, STAL_C)
        lina(q, [-1.15, 2.18, 0], [-6.05, 0.66, 0], 0.006, STAL_C)
        lampka(q, -1.5, tyl + 0.06, 0, 0.05)
      })
      winda(s, 4.95, 0.88, 0, 0.08)
      relingBurt(a, 0.64, 0.985, 0.1, '#b9c1c7', {n: 6, step: 0.4})
      relingBurt(a, 0.01, 0.6, 0.1, '#b9c1c7', {n: 8, step: 0.5, rufa: true})
      kotwica(a, 0.95, 0.26)
      for (const z of [-0.36, -0.13, 0.13, 0.36]) sruba(a, a.x(0.03), -0.28, z, 0.15, 3)
      pozycyjne(a, 0.9, 1.35, 0.3, 0.03)
      bandera(a, -6.1, 1.14, 0, 0.42, undefined, 0.56)
      a.miejsce(1.0, baza + 0.2, 0.22)
        .miejsce(4.1, 0.8, 0.12)
        .miejsce(4.4, 0.83, -0.14)
        .miejsce(2.52, 0.68, -0.6)
        .miejsce(2.52, 0.68, 0.6)
        .miejsce(-3.5, 0.6, -0.3)
        .miejsce(-3.52, 0.6, 0.62)
        .miejsce(-5.75, 0.565, 0, {angle: Math.PI})
    }
  },

  lotniskowiec: {
    k: {
      l: 14,
      w: 1.8,
      draft: 0.5,
      plan: [
        [0, 0.84],
        [0.1, 0.98],
        [0.3, 1],
        [0.7, 0.92],
        [0.88, 0.5],
        [1, 0.03]
      ],
      deck: [
        [0, 0.74],
        [1, 0.78]
      ],
      rake: [0.2, 0.9],
      flare: [0.94, 0.34],
      keel: 0.6,
      under: '#6e3a35',
      floor: '#4a5054',
      planks: 1,
      gloss: 0.25
    },
    rys(a) {
      const {s, color} = a
      const jasny = shade(color, 1.1)
      const ciemny = shade(color, 0.8)
      a.kadlub()
      a.napis('ENTERPRAJZ', 0.46, 0.3, 0.26, BIEL)
      // Pokład lotniczy ze skośnym pasem: szerszy niż statek i niż rozsądek
      const poklad: P2[] = [
        [-6.85, 0.9],
        [-5.6, 1.12],
        [-3.2, 1.12],
        [-2.6, 1.34],
        [1.6, 1.34],
        [2.4, 1.06],
        [4.6, 0.96],
        [6.7, 0.62],
        [6.95, 0.3],
        [6.95, -0.4],
        [6.6, -0.7],
        [2.6, -0.92],
        [1.0, -1.34],
        [-4.6, -1.34],
        [-6.2, -1.05],
        [-6.85, -0.9]
      ]
      plyta(s, poklad, 0.8, 0.1, jasny, '#4a5054')
      const y = 0.9
      const kreska = (x0: number, z0: number, x1: number, z1: number, w: number, c: string, n = 1): void => {
        const l = Math.hypot(x1 - x0, z1 - z0)
        const [nx, nz] = [(-(z1 - z0) / l) * (w / 2), ((x1 - x0) / l) * (w / 2)]
        for (let i = 0; i < n; i++) {
          const [t0, t1] = [i / n, n === 1 ? 1 : (i + 0.55) / n]
          const at = (t: number, m: number): Vec => [x0 + (x1 - x0) * t + nx * m, y + 0.006, z0 + (z1 - z0) * t + nz * m]
          s.quad(at(t0, 1), at(t1, 1), at(t1, -1), at(t0, -1), c)
        }
      }
      kreska(-6.6, 0.42, 1.0, -1.08, 0.05, BIEL)
      kreska(-6.6, -0.42, -1.2, -1.28, 0.05, BIEL)
      kreska(-6.5, 0.0, -0.1, -1.14, 0.05, '#f0bf2a', a.far ? 1 : 16)
      kreska(1.4, -0.42, 6.7, -0.2, 0.03, BIEL)
      kreska(1.4, 0.28, 6.7, 0.22, 0.03, BIEL)
      a.bliski(q => {
        // Liny hamujące i pasy dla pieszych, bo przepisy to przepisy
        for (const x of [-5.6, -5.25, -4.9, -4.55]) kreska(x, 0.36, x - 0.06, -0.62, 0.016, CZERN)
        for (let i = 0; i < 7; i++) kreska(0.9 + i * 0.09, 0.7, 0.9 + i * 0.09, 0.4, 0.05, BIEL)
        for (const [x, z, w, d] of [
          [2.9, 0.72, 0.9, 0.46],
          [-3.9, 0.84, 0.9, 0.44]
        ] as const) {
          q.box(x, y, z, w, 0.004, d, '#3a4044')
          for (const m of [1, -1]) kreska(x - w / 2, z + (d / 2) * m, x + w / 2, z + (d / 2) * m, 0.03, '#f0bf2a', 6)
        }
        // Wielkie 67 na dziobie, do czytania z chmur
        for (const [x, z, w, d] of [
          [6.35, -0.3, 0.05, 0.26],
          [6.0, -0.3, 0.05, 0.26],
          [5.65, -0.3, 0.05, 0.26],
          [6.0, -0.43, 0.75, 0.05],
          [5.82, -0.17, 0.4, 0.05],
          [6.35, 0.16, 0.05, 0.26],
          [6.0, 0.29, 0.75, 0.05]
        ] as const)
          q.box(x, y, z, w, 0.007, d, BIEL)
      })
      // Wyspa z masztem
      const [ix, iz] = [-0.6, 1.02]
      const wyspa = new Shape().look({season: 'czysty', gloss: 0.25})
      const b = {s: wyspa, far: a.far} as Lodz
      let top = nadbudowka(b, {
        x0: -0.72,
        x1: 0.72,
        w0: 0.24,
        y: 0,
        h: 0.42,
        cut: [0.14, 0.1],
        tyl: [0.14, 0.1],
        color: jasny,
        roof: ciemny,
        over: 0.03,
        okna: {v: [0.6, 0.78], step: 0.06, gap: 0.12, lit: 0.6}
      })
      top = nadbudowka(b, {
        x0: -0.45,
        x1: 0.6,
        w0: 0.22,
        y: top,
        h: 0.22,
        front: -0.03,
        cut: [0.12, 0.1],
        color: jasny,
        roof: ciemny,
        over: 0.06,
        okna: {v: [0.34, 0.8], step: 0.09, gap: 0.02, lit: 1}
      })
      top = nadbudowka(b, {
        x0: -0.2,
        x1: 0.46,
        w0: 0.19,
        y: top,
        h: 0.2,
        front: -0.03,
        cut: [0.1, 0.08],
        color: jasny,
        roof: ciemny,
        over: 0.04,
        okna: {v: [0.34, 0.84], step: 0.09, gap: 0.02, lit: 1}
      })
      wyspa.cylinder(-0.02, top, 0, 0.05, 0.7, jasny, {sides: 6, r2: 0.03})
      for (const h of [0.3, 0.5]) stick(wyspa, [-0.02, top + h, -0.22], [-0.02, top + h, 0.22], 0.014, jasny)
      wyspa.box(-0.56, 0.45, 0, 0.26, 0.5, 0.3, ciemny, {taper: 0.85, top: CZERN})
      kopula(wyspa, 0.3, top, 0.05, 0.08, '#c3cad0')
      s.add(wyspa, ix, y, iz)
      radar(a, ix - 0.02, y + top + 0.7, iz, 0.42, '#c3cad0')
      a.dym(ix - 0.56, y + 0.98, iz, 0.4)
      a.bliski(q => {
        q.add(liczba67(), ix + 0.1, y + 0.06, iz + 0.26)
        const szary = '#9aa7b0'
        for (const [x, z, k] of [
          [4.4, 0.62, 2.7],
          [3.75, 0.7, 2.7],
          [1.95, 0.98, 2.5],
          [1.3, 1.0, 2.5],
          [-2.0, 1.04, 2.6],
          [-2.6, 1.02, 2.6]
        ] as const)
          samolot(q, x, y, z, 1.7, szary, -k)
        samolot(q, 5.2, y, -0.1, 1.8, szary, 0)
        // Żółty samolot od oprysków zaparkował bez pytania
        samolot(q, -5.4, y, 0.86, 1.6, '#f0c62a', 2.9, false)
        smiglowiec(q, -6.2, y, 0.55, 0.9, '#4f6b4a', 0.6)
        for (const [x, z, c] of [
          [0.8, 0.96, '#f0bf2a'],
          [2.4, 0.56, CZERWIEN],
          [4.7, -0.5, '#2f8a5c'],
          [-3.2, 0.7, '#f0bf2a']
        ] as const)
          q.box(x, y, z, 0.06, 0.14, 0.08, c, {taper: 0.85})
            .box(x, y + 0.14, z, 0.055, 0.06, 0.055, '#e8b48a')
            .box(x, y + 0.19, z, 0.065, 0.02, 0.065, c)
        q.box(1.0, y, 1.2, 0.2, 0.07, 0.11, '#f0bf2a').box(0.95, y + 0.07, 1.2, 0.07, 0.05, 0.1, CZERN)
        // Galerie pod pokładem i łodzie
        for (const m of [1, -1]) for (const x of [-4.2, -1.4, 0.4]) q.box(x, 0.66, 1.0 * m, 0.7, 0.1, 0.3, ciemny, {bottom: true})
        for (const m of [1, -1])
          for (let i = 0; i < 8; i++)
            lampka(q, -6.4 + i * 1.7, y - 0.04, (i < 1 || i > 5 ? 0.98 - (i > 5 ? 0.2 * (i - 5) : 0) : 1.1) * m, 0.022, '#7fe0a0')
        zurawiki(q, -3.3, 0.5, 1.06, 0.4, 1, 0.24, null, jasny)
      })
      kotwica(a, 0.95, 0.28)
      for (const z of [-0.46, -0.16, 0.16, 0.46]) sruba(a, a.x(0.02), -0.26, z, 0.17, 5)
      pozycyjne(a, 1.6, 0.84, 1.36, 0.03)
      bandera(a, ix - 0.02, y + top + 0.55, iz - 0.2, 0.3)
      bandera(a, -6.8, 1.42, 0.7, 0.4, undefined, 0.52)
      a.miejsce(6.2, y + 0.005, 0).miejsce(ix + 0.98, y, iz)
      for (const [x, z] of [
        [3.3, 0.1],
        [3.3, -0.4],
        [2.3, 0.0],
        [0.3, -0.1],
        [0.3, 0.35],
        [-0.6, -0.4],
        [-1.6, 0.3],
        [-2.6, 0.2],
        [-3.4, 0.35],
        [-6.5, -0.2],
        [-6.5, 0.12]
      ] as const)
        a.miejsce(x, y, z, x < -6 ? {angle: Math.PI} : {})
      a.miejsce(4.9, y, 0.45)
    }
  }
}

/** Numer burtowy na wyspie, z obu stron */
function liczba67(): Shape {
  const s = new Shape().look({season: 'czysty'})
  for (const [x, y, w, h] of [
    [-0.16, 0, 0.03, 0.26],
    [-0.1, 0, 0.14, 0.03],
    [-0.1, 0.115, 0.14, 0.03],
    [-0.1, 0.23, 0.14, 0.03],
    [-0.045, 0, 0.03, 0.13],
    [0.1, 0.23, 0.14, 0.03],
    [0.155, 0, 0.03, 0.25]
  ] as const)
    s.box(x, y, 0, w, h, 0.012, BIEL)
  return turned(s, 0)
}
