import {Shape, shade, type Vec} from '../../kit.ts'
import {gwiazda, nutka, obwarzanek, plomien, serce} from '../budynki/uslugi/klocki.ts'
import {beam, stick, turned} from '../tools.ts'
import {cos, CZERWONY, GRAFIT, KREM, kula, napis, nowy, PI, plaska, posypka, sin, STAL, TAU, ZLOTO} from './klocki.ts'

const TECZA = ['#e2453c', '#ffc83d', '#45a772', '#3f9fc7', '#ef8f9f', '#8c4fc0'] as const
const kolor = (i: number): string => TECZA[((i % 6) + 6) % 6]!

/** Dywan z frędzlami, wygięty w falę; leci też pod graczem */
export function dywan(): Shape {
  const s = nowy(0.1)
  const n = 10
  const fala = (k: number): number => 0.14 + sin((k / n) * PI * 2.2) * 0.045
  const p = (k: number, z: number, d = 0): Vec => [-0.36 + (k / n) * 0.72, fala(k) + d, z]
  for (let k = 0; k < n; k++) {
    const pas = k === 0 || k === n - 1 ? '#f0b41c' : k === 1 || k === n - 2 ? '#2f5a8a' : k === 4 || k === 5 ? '#f0b41c' : '#a8243a'
    for (const [a, b, c] of [
      [0.23, 0.17, '#f0b41c'],
      [0.17, 0.09, k > 0 && k < n - 1 ? '#2f5a8a' : '#f0b41c'],
      [0.09, -0.09, pas],
      [-0.09, -0.17, k > 0 && k < n - 1 ? '#2f5a8a' : '#f0b41c'],
      [-0.17, -0.23, '#f0b41c']
    ] as const)
      s.quad(p(k, a), p(k + 1, a), p(k + 1, b), p(k, b), c)
    s.quad(p(k, -0.23, -0.02), p(k + 1, -0.23, -0.02), p(k + 1, 0.23, -0.02), p(k, 0.23, -0.02), '#6a1626')
    s.quad(p(k, 0.23, -0.02), p(k + 1, 0.23, -0.02), p(k + 1, 0.23), p(k, 0.23), '#c98a14').quad(
      p(k + 1, -0.23, -0.02),
      p(k, -0.23, -0.02),
      p(k, -0.23),
      p(k + 1, -0.23),
      '#c98a14'
    )
  }
  for (const m of [0, n])
    for (let i = 0; i < 7; i++) s.box((m ? 1 : -1) * 0.385, fala(m) - 0.03, -0.2 + i * 0.066, 0.05, 0.016, 0.026, KREM, {bottom: true})
  return s
}

/** Dron z czterema śmigłami; ten sam lata potem nad głową */
export function dron(): Shape {
  const s = nowy(0.5)
  s.bevel(0, 0.12, 0, 0.24, 0.1, 0.18, '#f4f6f8', {r: 0.035, bottom: true}).bevel(0, 0.2, 0, 0.14, 0.04, 0.1, GRAFIT, {r: 0.015})
  for (const x of [-1, 1])
    for (const z of [-1, 1]) {
      beam(s, [x * 0.09, 0.17, z * 0.06], [x * 0.25, 0.2, z * 0.2], 0.035, 0.03, GRAFIT, {caps: true})
      s.cylinder(x * 0.25, 0.18, z * 0.2, 0.026, 0.06, GRAFIT, {sides: 7})
      s.add(nowy(0.4).box(0, 0, 0, 0.24, 0.008, 0.026, x > 0 ? '#f0701f' : '#c3ccd8', {bottom: true}), x * 0.25, 0.24, z * 0.2, x * z * 0.7)
      s.box(x * 0.1, 0, z * 0.09, 0.016, 0.13, 0.016, GRAFIT)
    }
  for (const z of [-0.09, 0.09]) s.box(0, 0, z, 0.3, 0.014, 0.02, GRAFIT, {bottom: true})
  s.barrel(0, 0.1, 0.09, 0.045, 0.05, GRAFIT, {along: 'z', sides: 9})
  return s.as({neon: 0.8}, q =>
    q
      .barrel(0, 0.1, 0.118, 0.026, 0.008, '#5ad0ff', {along: 'z', sides: 8})
      .box(-0.09, 0.17, 0.092, 0.02, 0.02, 0.006, '#ff4a3a')
      .box(0.09, 0.17, 0.092, 0.02, 0.02, 0.006, '#4aff7a')
  )
}

/** Lustrzana kula na łańcuchu */
export function kulaDisco(): Shape {
  const s = nowy(1)
  const [n, m] = [12, 8]
  const p = (i: number, k: number): Vec => {
    const [a, b] = [(i / n) * TAU, -PI / 2 + (k / m) * PI]
    return [cos(a) * cos(b) * 0.21, 0.26 + sin(b) * 0.21, -sin(a) * cos(b) * 0.21]
  }
  for (let i = 0; i < n; i++)
    for (let k = 0; k < m; k++) {
      const c = ['#e4ecf4', '#b8c8dc', '#f4faff', '#9ab0cc', '#d8b8f0', '#a8e0f0'][(i * 5 + k * 3) % 6]!
      const jasne = (i * 7 + k * 5) % 9 === 0
      s.as({neon: jasne ? 0.8 : 0}, q => {
        const kk = jasne ? kolor(i + k) : c
        if (k === 0) q.tri(p(i, 0), p(i + 1, 1), p(i, 1), kk)
        else if (k === m - 1) q.tri(p(i, k), p(i + 1, k), p(i, m), kk)
        else q.quad(p(i, k), p(i + 1, k), p(i + 1, k + 1), p(i, k + 1), kk)
      })
    }
  return s.cylinder(0, 0.46, 0, 0.045, 0.04, STAL, {sides: 8}).cylinder(0, 0.5, 0, 0.01, 0.12, STAL, {sides: 5})
}

export const ZABAWKI: Record<string, () => Shape> = {
  serpentyny: () => {
    const s = nowy(0.15)
    for (const [i, [x, z]] of (
      [
        [-0.13, 0.04],
        [0.11, 0.08],
        [0, -0.12]
      ] as const
    ).entries()) {
      const k = kolor(i * 2)
      s.barrel(x, 0.075, z, 0.075, 0.05, k, {along: 'z', sides: 11, cap: shade(k, 1.2)}).barrel(x, 0.075, z, 0.025, 0.054, KREM, {
        along: 'z',
        sides: 8
      })
      // Sprężynka papieru w powietrzu
      const n = 16
      const p = (t: number, d: number): Vec => [
        x + 0.05 + cos(t * 0.9 + i) * 0.055 + t * 0.006,
        0.1 + t * 0.024 + d,
        z + sin(t * 0.9 + i) * 0.055
      ]
      for (let t = 0; t < n; t++)
        s.quad(p(t, 0), p(t + 1, 0), p(t + 1, 0.03), p(t, 0.03), kolor(i * 2 + (t % 2))).quad(
          p(t + 1, 0),
          p(t, 0),
          p(t, 0.03),
          p(t + 1, 0.03),
          shade(k, 0.8)
        )
    }
    return s
  },
  'zimne-ognie': () => {
    const s = nowy(0.1)
    s.box(-0.02, 0, -0.03, 0.3, 0.06, 0.13, '#2f3f7a', {top: '#ffd24a'})
    for (const [x, a] of [
      [-0.05, 0.25],
      [0.08, -0.2]
    ] as const) {
      const p = nowy().cylinder(0, 0, 0, 0.008, 0.22, STAL, {sides: 5}).cylinder(0, 0.18, 0, 0.018, 0.2, '#6a7078', {sides: 6})
      p.as({neon: 1}, q => {
        q.ico(0, 0.39, 0, 0.034, '#fff6cf')
        for (let i = 0; i < 12; i++) {
          const t = i * 2.4
          const r = 0.09 + (i % 3) * 0.04
          const d: Vec = [cos(t) * r, 0.39 + sin(i * 1.7) * r, sin(t) * r * 0.7]
          stick(q, [d[0] * 0.3, 0.39 + (d[1] - 0.39) * 0.3, d[2] * 0.3], d, 0.006, i % 2 ? '#ffe08a' : '#fff6cf')
        }
      })
      s.add(turned(p, 0, 0, a), x, 0.05, 0)
    }
    return s
  },
  petarda: () => {
    const s = nowy(0.3)
    const p = nowy(0.3)
    p.cylinder(0, 0, 0, 0.09, 0.3, CZERWONY, {sides: 11, top: KREM})
    for (const y of [0.05, 0.22]) p.cylinder(0, y, 0, 0.094, 0.03, ZLOTO, {sides: 11})
    p.add(plaska(gwiazda(0.05), 0.012, '#ffe08a'), 0, 0.15, 0.092)
    p.tube(
      [
        [0, 0.3, 0],
        [0.03, 0.37, 0],
        [-0.01, 0.43, 0.01]
      ],
      0.01,
      KREM
    )
    plomien(p, -0.01, 0.42, 0.01, 0.035)
    s.add(turned(p.look({season: 'czysty'}), 0, 0, -0.25), -0.03, 0.03, 0)
    for (let i = 0; i < 16; i++) {
      const a = i * 2.4
      const r = 0.2 + (i % 4) * 0.03
      s.add(
        turned(nowy().box(0, 0, 0, 0.045, 0.006, 0.03, kolor(i), {bottom: true}), i, i * 2),
        cos(a) * r,
        0.04 + ((i * 7) % 10) * 0.042,
        sin(a) * r * 0.8
      )
    }
    return s
  },
  'swieca-dymna': () => {
    const s = nowy(0.35)
    s.cylinder(0, 0, 0, 0.08, 0.24, '#4a5a4a', {sides: 11, top: '#23262e'})
      .cylinder(0, 0.09, 0, 0.084, 0.05, '#e85aa0', {sides: 11})
      .cylinder(0, 0.22, 0, 0.085, 0.03, STAL, {sides: 11, top: '#3a3f4a'})
    s.box(0.1, 0.12, 0, 0.022, 0.13, 0.03, STAL)
    obwarzanek(s, 0.14, 0.23, 0, 0.03, 0.007, () => STAL, 8, 4)
    s.look({gloss: 0})
    for (const [x, y, z, r, k] of [
      [0, 0.32, 0, 0.08, '#f27ab8'],
      [0.07, 0.42, 0.02, 0.1, '#e85aa0'],
      [-0.07, 0.47, 0, 0.11, '#f59ccb'],
      [0.04, 0.57, -0.02, 0.12, '#f27ab8'],
      [-0.12, 0.6, 0.04, 0.08, '#fbbcdc'],
      [0.16, 0.56, 0.03, 0.07, '#f59ccb']
    ] as const)
      s.ico(x, y, z, r, [k, shade(k, 1.05), shade(k, 0.95)], {detail: 1, jag: 0.08, seed: 5})
    return s
  },
  lampion: () => {
    const s = nowy(0.05)
    s.as({neon: 0.75}, q =>
      q.lathe(
        0,
        0.1,
        0,
        [
          [0.13, 0],
          [0.19, 0.12],
          [0.2, 0.27],
          [0.12, 0.4],
          [0, 0.43]
        ],
        ['#ff9a3a', '#ffb45a', '#ffc87a', '#ffd89a'],
        9
      )
    )
    s.lathe(
      0,
      0.08,
      0,
      [
        [0.135, 0],
        [0.135, 0.03]
      ],
      '#a8642a',
      9
    )
    plomien(s, 0, 0.0, 0, 0.055)
    s.look({season: 'czysty'})
    for (const a of [0.6, 2.2, 3.7, 5.3]) s.box(cos(a) * 0.19, 0.2, sin(a) * 0.19, 0.018, 0.16, 0.018, '#c9702a', {bottom: true})
    s.add(plaska(serce(0.06), 0.012, '#d8342a'), 0, 0.31, 0.2)
    return s
  },
  'trabka-imprezowa': () => {
    const s = nowy(0.35)
    const t = nowy(0.35)
    for (let i = 0; i < 6; i++) t.cylinder(0, i * 0.06, 0, 0.022 + i * 0.016, 0.06, kolor(i), {sides: 10, r2: 0.038 + i * 0.016})
    t.cylinder(0, -0.05, 0, 0.026, 0.06, '#ffffff', {sides: 8})
    for (let i = 0; i < 9; i++)
      t.add(
        turned(nowy().box(0, 0, 0, 0.014, 0.12, 0.006, kolor(i), {bottom: true}), 0, i * 0.7, 0.5),
        cos(i * 0.7) * 0.09,
        0.35,
        sin(i * 0.7) * 0.09
      )
    s.add(turned(t, 0.25, 0, -1), -0.22, 0.12, 0)
    return posypka(s, 10, 0.28, () => 0.0, TECZA, 0.04)
  },
  poduszka: () => {
    const s = nowy(0.45)
    s.lathe(
      -0.04,
      0,
      0,
      [
        [0.14, 0],
        [0.24, 0.05],
        [0.25, 0.09],
        [0.16, 0.15],
        [0, 0.17]
      ],
      ['#c84a78', '#e0608e', '#ea7aa2', '#f08eb2'],
      13
    )
    s.box(0.27, 0.055, 0, 0.14, 0.05, 0.09, '#e0608e', {bottom: true}).box(0.35, 0.05, 0, 0.03, 0.06, 0.12, '#c84a78', {bottom: true})
    // Ta chmurka mówi sama za siebie
    s.look({gloss: 0})
    for (const [x, y, r] of [
      [0.42, 0.14, 0.05],
      [0.37, 0.24, 0.07],
      [0.46, 0.3, 0.05]
    ] as const)
      s.ico(x, y, 0.02, r, '#b8d06a', {detail: 1, jag: 0.1})
    const w = nowy(0.2)
    for (const m of [-1, 1]) w.box(m * 0.07, 0, 0, 0.03, 0.03, 0.012, '#7a1f44')
    w.tube(
      Array.from({length: 6}, (_, i): Vec => [-0.08 + i * 0.032, -0.045 - sin((i / 5) * PI) * 0.03, 0]),
      0.011,
      '#7a1f44'
    )
    return s.add(turned(w, -PI / 2 + 0.15), -0.04, 0.17, 0.02)
  },
  kurczak: () => {
    const s = nowy(0.6)
    const k = nowy(0.6)
    k.lathe(
      0,
      0,
      0,
      [
        [0.05, 0],
        [0.13, 0.06],
        [0.12, 0.18],
        [0.045, 0.32],
        [0.05, 0.42]
      ],
      ['#f0b83a', '#f7c94a', '#ffd86a', '#f7c94a'],
      9
    )
    k.ico(0, 0.46, 0, 0.075, '#ffd86a', {detail: 1})
    k.box(0, 0.44, 0.09, 0.05, 0.05, 0.09, '#f0801f', {taper: 0.4, bottom: true}).box(0, 0.4, 0.07, 0.035, 0.05, 0.03, CZERWONY, {
      bottom: true
    })
    for (const [z, h] of [
      [0.03, 0.06],
      [-0.01, 0.08],
      [-0.05, 0.05]
    ] as const)
      k.ico(0, 0.52 + h * 0.2, z, h * 0.55, CZERWONY)
    for (const m of [-1, 1]) {
      k.ico(m * 0.05, 0.48, 0.045, 0.026, '#ffffff').box(m * 0.055, 0.475, 0.068, 0.014, 0.018, 0.006, '#1f2230')
      k.tube(
        [
          [m * 0.05, 0.02, 0],
          [m * 0.08, -0.12, 0.02],
          [m * 0.09, -0.22, 0]
        ],
        0.022,
        '#f7c94a',
        {sides: 6}
      )
      for (const a of [-0.03, 0.02]) stick(k, [m * 0.09, -0.21, 0], [m * 0.09 + a, -0.26, 0.05], 0.01, '#f0801f')
      k.add(turned(nowy(0.5).ico(0, 0, 0, 0.075, '#f0b83a', {squash: 1.5}), 0, 0, m * 0.5), m * 0.14, 0.13, 0)
    }
    const m = nowy()
    m.add(turned(k, 0, 0.2, -0.35), -0.04, 0.27, 0)
    return s.add(m, 0, 0, 0, 0, 0.8)
  },
  'pistolet-wodny': () => {
    const s = nowy(0.7)
    s.bevel(0.03, 0.22, 0, 0.42, 0.11, 0.09, '#3fb0e0', {r: 0.03, bottom: true}).bevel(-0.1, 0.02, 0, 0.09, 0.22, 0.08, '#f0701f', {
      r: 0.025
    })
    s.box(0.27, 0.25, 0, 0.09, 0.05, 0.05, '#f0701f', {bottom: true}).barrel(0.33, 0.275, 0, 0.018, 0.05, '#f7e84a', {sides: 7})
    s.tube(
      [
        [-0.04, 0.22, 0],
        [0.03, 0.15, 0],
        [-0.05, 0.12, 0]
      ],
      0.012,
      '#f0701f'
    ).box(0.0, 0.16, 0, 0.018, 0.06, 0.03, '#f7e84a', {bottom: true})
    s.as({gloss: 0.95}, q =>
      q.lathe(
        -0.04,
        0.33,
        0,
        [
          [0.05, 0],
          [0.09, 0.04],
          [0.09, 0.14],
          [0.05, 0.19]
        ],
        ['#7ad87a', '#9cf09a', '#c8ffc4'],
        10
      )
    )
    s.cylinder(-0.04, 0.51, 0, 0.04, 0.03, '#f7e84a', {sides: 8})
    return s.as({gloss: 1}, q => {
      for (const [x, y, r] of [
        [0.4, 0.28, 0.026],
        [0.46, 0.26, 0.02],
        [0.42, 0.21, 0.015],
        [0.5, 0.21, 0.018]
      ] as const)
        q.ico(x, y, 0, r, '#8ad8f4')
    })
  },
  serduszkomat: () => {
    const s = nowy(0.4)
    s.bevel(0, 0, 0, 0.28, 0.16, 0.2, '#f4f6f8', {r: 0.04, top: '#ffd0e0'}).box(0, 0.04, 0.102, 0.1, 0.06, 0.006, '#e0356a')
    s.lathe(
      0,
      0.15,
      0,
      [
        [0.05, 0],
        [0.09, 0.07]
      ],
      '#e0356a',
      10
    )
    for (const [x, y, r, k, a] of [
      [0, 0.36, 0.11, '#e8305f', 0],
      [-0.17, 0.43, 0.06, '#ff7aa0', 0.3],
      [0.17, 0.46, 0.07, '#ff5a88', -0.3],
      [0.05, 0.57, 0.045, '#ffa0ba', 0.2]
    ] as const)
      s.add(turned(plaska(serce(r), r * 0.5, k, shade(k, 0.85), 0.6), 0, 0, a), x, y, 0)
    return s
  },
  aparat: () => {
    const s = nowy(0.3)
    s.bevel(0, 0, 0, 0.46, 0.28, 0.16, GRAFIT, {r: 0.03})
      .box(0, 0.05, 0, 0.464, 0.13, 0.164, '#8a5a3a')
      .box(-0.05, 0.28, 0, 0.16, 0.06, 0.12, STAL, {taper: 0.8})
    s.cylinder(0.16, 0.28, 0, 0.035, 0.03, CZERWONY, {sides: 9}).cylinder(-0.18, 0.28, 0, 0.03, 0.025, STAL, {sides: 9})
    s.as({gloss: 0.9}, q => {
      q.barrel(0, 0.13, 0.11, 0.105, 0.09, '#23262e', {along: 'z', sides: 13, cap: '#33363f'})
        .barrel(0, 0.13, 0.158, 0.07, 0.008, '#3f5fa8', {along: 'z', sides: 12})
        .barrel(-0.02, 0.15, 0.163, 0.02, 0.004, '#cfe4ff', {along: 'z', sides: 7})
      obwarzanek(q, 0, 0.13, 0.156, 0.092, 0.01, () => STAL, 13, 4)
    })
    // Lampa z rozbłyskiem
    s.box(0.16, 0.31, 0, 0.09, 0.07, 0.06, GRAFIT)
    return s.as({neon: 1}, q =>
      q.box(0.16, 0.325, 0.032, 0.07, 0.045, 0.006, '#ffffff').add(plaska(gwiazda(0.1, 8, 0.35), 0.01, '#fff3b0'), 0.2, 0.44, 0.02)
    )
  },
  'maszyna-banki': () => {
    const s = nowy(0.4)
    s.bevel(0, 0, 0, 0.34, 0.2, 0.24, '#8a5ac0', {r: 0.04, top: '#a478d8'}).box(0, 0.05, 0.122, 0.2, 0.05, 0.006, '#ffd24a')
    s.barrel(0, 0.29, 0, 0.12, 0.12, '#3fb0c8', {along: 'z', sides: 13, cap: '#2f8aa0'})
    for (let i = 0; i < 6; i++)
      obwarzanek(s, cos(i * 1.047) * 0.075, 0.29 + sin(i * 1.047) * 0.075, 0.066, 0.027, 0.007, () => '#ffd24a', 7, 4)
    s.look({gloss: 1})
    for (const [x, y, z, r, k] of [
      [-0.2, 0.4, 0.12, 0.07, '#d8f3ff'],
      [0.17, 0.45, 0.1, 0.09, '#f0dcff'],
      [0.0, 0.54, 0.05, 0.065, '#dcffe9'],
      [0.26, 0.28, 0.16, 0.05, '#fff1d6'],
      [-0.1, 0.56, 0.15, 0.04, '#d8f3ff']
    ] as const)
      kula(s, x, y, z, r, k).box(x - r * 0.4, y + r * 0.35, z + r * 0.75, r * 0.35, r * 0.3, 0.004, '#ffffff', {bottom: true})
    return s
  },
  'kula-disco': kulaDisco,
  glosnik: () => {
    const s = nowy(0.3)
    s.bevel(0, 0.02, 0, 0.56, 0.32, 0.2, '#23262e', {r: 0.04, bottom: true, top: '#33363f'})
    for (const x of [-0.16, 0.16]) {
      s.barrel(x, 0.17, 0.1, 0.105, 0.03, '#4a4f5a', {along: 'z', sides: 13, cap: '#33363f'}).barrel(x, 0.17, 0.118, 0.045, 0.02, STAL, {
        along: 'z',
        sides: 10
      })
      s.as({neon: 1}, q => obwarzanek(q, x, 0.17, 0.115, 0.1, 0.012, i => kolor(i), 12, 4))
    }
    s.as({neon: 0.9}, q => {
      for (let i = 0; i < 4; i++) q.box(-0.045 + i * 0.03, 0.09, 0.102, 0.02, 0.05 + ((i * 7) % 4) * 0.03, 0.008, kolor(i))
    })
    s.tube(
      [
        [-0.2, 0.33, 0],
        [-0.17, 0.42, 0],
        [0.17, 0.42, 0],
        [0.2, 0.33, 0]
      ],
      0.022,
      GRAFIT,
      {sides: 6}
    )
    s.add(nutka(0.17, '#ff5a9a'), -0.32, 0.4, 0).add(nutka(0.14, '#ffd24a'), 0.29, 0.45, 0)
    return napis(s, 0, 0.29, 0.102, 'DISCO', 0.045, '#ffd24a', 0.2)
  },
  'armatka-piana': () => {
    const s = nowy(0.4)
    for (const z of [-0.13, 0.13]) s.barrel(-0.08, 0.1, z, 0.1, 0.045, '#f0b41c', {along: 'z', sides: 11, cap: GRAFIT})
    const l = nowy(0.45).lathe(
      0,
      0,
      0,
      [
        [0.05, 0],
        [0.12, 0.05],
        [0.1, 0.25],
        [0.13, 0.4],
        [0.1, 0.4],
        [0, 0.36]
      ],
      ['#2f86b8', '#3fa0d8', '#3fa0d8', '#f4f6f8', '#23262e'],
      12
    )
    s.add(turned(l, 0, 0, -1.05), -0.18, 0.13, 0)
    s.look({gloss: 0.1})
    for (const [x, y, z, r] of [
      [0.26, 0.33, 0, 0.1],
      [0.34, 0.42, 0.04, 0.075],
      [0.36, 0.26, 0.06, 0.09],
      [0.32, 0.1, 0.02, 0.1],
      [0.22, 0.06, 0.13, 0.07],
      [0.42, 0.05, 0.08, 0.06]
    ] as const)
      s.ico(x, y, z, r, ['#ffffff', '#eef8fc', '#dff0f8'], {detail: 1, jag: 0.06, seed: 2})
    return s
  },
  dron,
  dywan: () => {
    const s = nowy(0.1)
    s.add(turned(dywan(), 0.18, 0.35, 0.12), 0, 0.12, 0, 0, 0.95)
    // Dzbanek i chmurka, żeby było wiadomo, że leci
    s.as({gloss: 0.7}, q =>
      q.lathe(
        0.02,
        0.3,
        -0.02,
        [
          [0.04, 0],
          [0.07, 0.04],
          [0.025, 0.11],
          [0.035, 0.14]
        ],
        ['#c98a14', ZLOTO, '#ffd86a'],
        9
      )
    )
    s.look({gloss: 0})
    for (const [x, z, r] of [
      [-0.2, 0.05, 0.08],
      [-0.09, 0.08, 0.1],
      [0.05, 0.05, 0.085],
      [0.16, 0.07, 0.07]
    ] as const)
      s.ico(x, 0.05, z, r, ['#ffffff', '#f0f6fa'], {detail: 1, squash: 0.6})
    return s
  },
  'armatka-kasa': () => {
    const s = nowy(0.9)
    const p = nowy(0.9)
    p.bevel(0.02, 0, 0, 0.36, 0.13, 0.13, ZLOTO, {r: 0.03, bottom: true, top: '#ffe08a'}).box(0.22, 0.03, 0, 0.05, 0.07, 0.16, '#c98a14', {
      bottom: true
    })
    s.add(p, 0, 0.2, 0).add(turned(nowy(0.8).bevel(0, 0, 0, 0.09, 0.2, 0.09, GRAFIT, {r: 0.025}), 0, 0, -0.2), -0.12, 0.02, 0)
    s.look({gloss: 0.1})
    // Banknoty w szczelinie i w locie
    const b = (): Shape => {
      const q = nowy().box(0, 0, 0, 0.15, 0.008, 0.08, '#7fc08a', {bottom: true}).box(0, 0.008, 0, 0.12, 0.002, 0.055, '#a8dcae')
      return q.cylinder(0, 0.009, 0, 0.02, 0.003, '#4f8a5a', {sides: 7})
    }
    for (const [x, y, z, a, c] of [
      [0.3, 0.26, 0, 0.1, 0],
      [0.42, 0.33, 0.06, 0.5, 0.6],
      [0.36, 0.45, -0.04, -0.4, 1.4],
      [0.22, 0.52, 0.08, 0.7, 2.2],
      [0.02, 0.56, 0, -0.5, 0.4],
      [0.38, 0.1, 0.1, 0.3, 1]
    ] as const)
      s.add(turned(b(), a, c, a * 0.8), x, y, z)
    for (let i = 0; i < 4; i++) s.add(b(), 0, 0.33 + i * 0.012, 0, 0.05 * i)
    return s
  },
  jojo: () => {
    const s = nowy(0.7)
    for (const m of [-1, 1]) {
      s.add(
        turned(
          nowy(0.7).lathe(
            0,
            0,
            0,
            [
              [0.06, 0],
              [0.17, 0.03],
              [0.17, 0.07],
              [0.1, 0.1],
              [0, 0.105]
            ],
            ['#a8241f', CZERWONY, '#e85a4a', '#ffd24a'],
            14
          ),
          m * (PI / 2)
        ),
        0,
        0.17,
        m * 0.012
      )
    }
    s.barrel(0, 0.17, 0, 0.07, 0.03, KREM, {along: 'z', sides: 8})
    s.tube(
      [
        [0, 0.33, 0],
        [0.02, 0.45, 0],
        [-0.02, 0.58, 0]
      ],
      0.009,
      '#fbf6ea',
      {sides: 4}
    )
    return obwarzanek(s, -0.02, 0.61, 0, 0.03, 0.008, () => '#fbf6ea', 8, 4)
  },
  kostka: () => {
    const s = nowy(0.35)
    const k = nowy(0.35)
    k.box(0, 0, 0, 0.36, 0.36, 0.36, '#1f2230')
    const SCIANY = ['#f7f5ee', '#e0342a', '#f7c81f', '#3f9a4a', '#2f6fb8', '#f0801f']
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 3; j++) {
        const [a, b] = [-0.117 + i * 0.117, 0.012 + j * 0.117]
        const c = (n: number): string => SCIANY[(i * 5 + j * 7 + n * 3) % 6]!
        k.box(a, b, 0.181, 0.1, 0.1, 0.008, '#3f9a4a')
          .box(0.181, b, a, 0.008, 0.1, 0.1, c(1))
          .box(-0.181, b, a, 0.008, 0.1, 0.1, c(2))
          .box(a, b, -0.181, 0.1, 0.1, 0.008, c(3))
          .box(a, 0.36, -0.117 + j * 0.117, 0.1, 0.006, 0.1, c(4))
      }
    return s.add(k, 0, 0, 0, 0.5)
  },
  jednorozec: () => {
    const s = nowy(0.6)
    const r = nowy(0.6)
    obwarzanek(r, 0, 0, 0, 0.22, 0.09, i => (i % 2 ? '#fbfaff' : '#f0ecfa'), 13, 7)
    s.add(turned(r, -PI / 2), -0.03, 0.09, 0)
    s.tube(
      [
        [0.18, 0.14, 0],
        [0.24, 0.3, 0],
        [0.24, 0.42, 0]
      ],
      0.075,
      '#fbfaff',
      {sides: 8}
    )
    s.ico(0.26, 0.45, 0, 0.095, '#fbfaff', {detail: 1}).bevel(0.37, 0.39, 0, 0.13, 0.085, 0.1, '#ffd0e0', {r: 0.03, bottom: true})
    s.as({gloss: 0.9}, q => q.add(turned(nowy(0.9).cylinder(0, 0, 0, 0.026, 0.2, ZLOTO, {sides: 7, r2: 0}), 0, 0, -0.4), 0.29, 0.52, 0))
    for (const m of [-1, 1])
      s.box(0.31, 0.45, m * 0.083, 0.03, 0.035, 0.01, '#1f2230').ico(0.21, 0.55, m * 0.05, 0.028, '#ffd0e0', {squash: 1.4})
    for (let i = 0; i < 5; i++) s.ico(0.15 - (i > 2 ? 0.02 : 0), 0.5 - i * 0.07, 0, 0.05, kolor(i))
    for (let i = 0; i < 4; i++) s.ico(-0.32 - i * 0.02, 0.15 + i * 0.045, 0, 0.045, kolor(i + 2))
    return s
  },
  dinozaur: () => {
    const s = nowy(0.35)
    const z = '#5fae5a'
    s.bevel(-0.02, 0.17, 0, 0.26, 0.22, 0.17, z, {r: 0.06, bottom: true}).tube(
      [
        [-0.12, 0.27, 0],
        [-0.26, 0.17, 0],
        [-0.4, 0.12, 0]
      ],
      0.075,
      z,
      {sides: 7, r2: 0.012}
    )
    s.tube(
      [
        [0.07, 0.34, 0],
        [0.13, 0.44, 0]
      ],
      0.075,
      z,
      {sides: 7}
    )
    s.bevel(0.2, 0.44, 0, 0.26, 0.11, 0.16, z, {r: 0.035, bottom: true}).bevel(0.2, 0.385, 0, 0.22, 0.05, 0.14, shade(z, 0.85), {
      r: 0.015,
      bottom: true
    })
    for (let i = 0; i < 5; i++)
      for (const m of [-0.065, 0.065]) s.box(0.13 + i * 0.044, 0.43, m, 0.016, 0.026, 0.012, '#ffffff', {bottom: true})
    for (const m of [-1, 1]) {
      s.bevel(-0.03, 0, m * 0.07, 0.11, 0.2, 0.08, shade(z, 0.92), {r: 0.03}).bevel(0.01, 0, m * 0.07, 0.15, 0.05, 0.09, shade(z, 0.92), {
        r: 0.02
      })
      s.tube(
        [
          [0.1, 0.29, m * 0.075],
          [0.18, 0.26, m * 0.08],
          [0.19, 0.22, m * 0.08]
        ],
        0.018,
        z
      )
      s.ico(0.17, 0.56, m * 0.05, 0.034, '#ffffff', {detail: 1}).box(0.195, 0.555, m * 0.055, 0.012, 0.022, 0.014, '#1f2230')
    }
    for (let i = 0; i < 6; i++)
      s.add(
        turned(nowy(0.3).box(0, 0, 0, 0.06, 0.07, 0.016, '#f0a02a', {taper: 0.1, taperZ: 1}), 0, 0, 0.4),
        0.09 - i * 0.075,
        0.43 - i * 0.048 - (i > 1 ? 0.02 : 0),
        0
      )
    // Kluczyk do nakręcania i gniazdo na baterie
    return s.as({gloss: 0.8}, q => {
      q.barrel(-0.06, 0.27, 0.1, 0.014, 0.05, ZLOTO, {along: 'z', sides: 6})
      for (const m of [-0.035, 0.035]) obwarzanek(q, -0.06 + m, 0.27, 0.13, 0.026, 0.009, () => ZLOTO, 8, 4)
    })
  }
}
