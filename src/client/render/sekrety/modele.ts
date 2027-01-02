import {InstancedMesh, Matrix4, Quaternion, type Scene, Vector3, Euler} from 'three'
import {autoModel, autoModelMid, wheelModel, wheelSpots} from '../auta/index.ts'
import {Shape, shade, type Vec, WORLD} from '../kit.ts'
import {MODELE as MISJE} from '../models/misje.ts'
import {propShape} from '../models/props.ts'
import {beam, disc, stick, warp} from '../models/tools.ts'
import {debris} from '../models/track.ts'
import {pigeon} from '../models/zabawy.ts'

/**
 * Rekwizyty easter eggów z dziennika. Przód patrzy na +X, a spód stoi na y = 0, chyba że przy modelu jest napisane inaczej.
 * Miarą jest dorosła osoba, która ma 0,34 pola.
 */

const nowy = (gloss = 0): Shape => new Shape().look({season: 'czysty', gloss})
const GRAFIT = '#2c3040'
const KREM = '#fbf3df'
const ZOLTY = '#ffc83d'
const CZERWONY = '#e2453c'

const miejsce = (at: Vec, r: Vec): Matrix4 => new Matrix4().compose(new Vector3(...at), new Quaternion(), new Vector3(...r))
/** Jajo o trzech różnych promieniach: brzuch, głowa, łapa */
const kula = (s: Shape, at: Vec, r: Vec, color: string | readonly string[], detail: 0 | 1 = 1): Shape =>
  s.place(nowy().ico(0, 0, 0, 1, color, {detail}), miejsce(at, r))
const lustro = (draw: (z: 1 | -1) => void): void => {
  draw(1)
  draw(-1)
}

// --- Auta ---

export const CIEZARKA = '#e8793a'
export const MALUCH = '#d8b13c'

/** Ten sam kształt odlany z betonu, razem ze szybami i światłami */
function zBetonu(src: Shape): Shape {
  const s = warp(src, p => p)
  const wzor = nowy().tri([0, 0, 0], [1, 0, 0], [0, 1, 0], '#fff')
  const ile = wzor.fx.length / 3
  for (let i = 0; i < s.fx.length; i++) s.fx[i] = wzor.fx[i % ile]!
  for (let i = 0; i < s.color.length; i += 3) {
    const jasno = (s.color[i]! + s.color[i + 1]! + s.color[i + 2]!) / 3
    const k = 0.34 + 0.22 * Math.min(1, jasno)
    ;[s.color[i], s.color[i + 1], s.color[i + 2]] = [k, k * 0.985, k * 0.95]
  }
  return s
}

function pomnik(): Shape {
  const s = nowy()
  s.bevel(0, 0, 0, 1.24, 0.09, 0.66, '#a9a499', {r: 0.03, top: '#bdb8ac'}).bevel(0, 0.09, 0, 1.06, 0.07, 0.5, '#b5b0a5', {
    r: 0.02,
    top: '#c6c1b6'
  })
  s.add(zBetonu(autoModelMid('betoniarka', CIEZARKA)), 0, 0.15, 0)
  // Tabliczka z jednym zdaniem, którego z góry i tak nikt nie przeczyta
  s.box(0.1, 0.015, 0.335, 0.34, 0.06, 0.008, '#c79a3a')
  for (const y of [0.032, 0.052]) s.box(0.1, y, 0.341, 0.24, 0.007, 0.004, '#6f5320')
  // Zacieki: beton wylał się na trawę
  for (const [x, z, r] of [
    [0.66, 0.2, 0.16],
    [-0.62, -0.24, 0.19],
    [-0.3, 0.4, 0.14],
    [0.34, -0.4, 0.17]
  ] as const)
    s.cylinder(x, 0, z, r, 0.022, '#a29d92', {sides: 9, r2: r * 0.86, top: '#b3aea3'})
  return s
}

/** Zmięta blacha, rysy i dwa plastry; środek wgniecenia na y = 0, licem do +X */
function wgniecenie(): Shape {
  const s = nowy(0.3)
  const brzeg = Array.from({length: 9}, (_, i): Vec => {
    const a = (i / 9) * Math.PI * 2
    const r = i % 2 ? 0.085 : 0.125
    return [0.012, Math.sin(a) * r * 0.85, Math.cos(a) * r]
  })
  brzeg.forEach(
    (p, i) =>
      void s.tri([-0.01, 0, 0], p, brzeg[(i + 1) % 9]!, i % 2 ? '#3b4150' : '#565d6e').tri([-0.01, 0, 0], brzeg[(i + 1) % 9]!, p, '#3b4150')
  )
  for (const k of [1, -1]) {
    const koniec = (m: number): Vec => [0.02, 0.075 * m * k, 0.075 * m]
    beam(s, koniec(-1), koniec(1), 0.05, 0.014, '#f0b98a', {caps: true})
  }
  return s.box(0.029, -0.022, 0, 0.006, 0.044, 0.044, '#f8d7b6')
}

function srubka(): Shape {
  const s = nowy(0.9)
  s.cylinder(0, 0.028, 0, 0.034, 0.02, '#c9d2de', {sides: 6}).cylinder(0, 0, 0, 0.014, 0.03, '#9aa5b5', {sides: 6})
  return s.box(0, 0.0485, 0, 0.046, 0.003, 0.01, '#5c6675')
}

function drzwi(): Shape {
  const s = nowy(0.4)
  s.bevel(0, 0, 0, 0.17, 0.085, 0.016, MALUCH, {r: 0.006, bottom: true}).box(0.01, 0.085, 0, 0.13, 0.055, 0.01, '#9fc4d6', {taper: 0.8})
  return s.box(-0.055, 0.055, 0.01, 0.026, 0.008, 0.006, '#c9d2de')
}
const silnik = (): Shape => {
  const s = nowy(0.5).bevel(0, 0, 0, 0.1, 0.06, 0.09, '#6c7484', {r: 0.01, bottom: true})
  for (const z of [-0.025, 0.025]) s.cylinder(0.015, 0.06, z, 0.018, 0.03, '#8d97a8', {sides: 7})
  return s.tube(
    [
      [-0.05, 0.03, 0.03],
      [-0.085, 0.045, 0.03],
      [-0.1, 0.02, 0.03]
    ],
    0.008,
    CZERWONY
  )
}

/** Pieróg z falbanką, prosto z wody, więc się świeci */
function pierog(): Shape {
  const s = nowy(0.55)
  const polkole = (r: number): [number, number][] =>
    Array.from({length: 8}, (_, i) => [Math.cos((i / 7) * Math.PI) * r, -Math.sin((i / 7) * Math.PI) * r])
  s.prism(polkole(0.075), 0, 0.012, '#ead49c', {top: '#f5e5bb', bottom: true})
  kula(s, [0, 0.014, -0.026], [0.056, 0.026, 0.026], ['#f7e9c4', '#f2e0b2'])
  for (let i = 0; i < 7; i++) {
    const a = ((i + 0.5) / 7) * Math.PI
    s.box(Math.cos(a) * 0.069, 0.01, -Math.sin(a) * 0.069, 0.012, 0.009, 0.012, '#fbf0d2', {taper: 0.6})
  }
  return s
}

function skorka(): Shape {
  const s = nowy(0.35)
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.3
    const [c, n] = [Math.cos(a), Math.sin(a)]
    beam(s, [0, 0.055, 0], [c * 0.06, 0.05, n * 0.06], 0.036, 0.009, '#ffd838')
    beam(s, [c * 0.055, 0.052, n * 0.055], [c * 0.115, 0.006, n * 0.115], 0.038, 0.009, '#f6c51e', {tip: 0.35, caps: true})
  }
  return s.cylinder(0, 0.05, 0, 0.012, 0.035, '#7a5a22', {sides: 5, r2: 0.008})
}

/** Płomień stoi na ziemi i świeci */
const plomien = (): Shape => {
  const s = nowy()
  s.as({neon: 1}, q => {
    q.lathe(
      0,
      0,
      0,
      [
        [0.05, 0],
        [0.07, 0.05],
        [0.035, 0.15],
        [0, 0.24]
      ],
      ['#ff8a1e', '#ff7410', '#ff5a10'],
      6
    )
    q.lathe(
      0.012,
      0.004,
      0.012,
      [
        [0.03, 0.01],
        [0.042, 0.05],
        [0.018, 0.11],
        [0, 0.15]
      ],
      ['#ffe26a', '#ffd23f', '#ffb52e'],
      6
    )
  })
  return s
}

// --- Ludzie i perony ---

function mis(): Shape {
  const s = nowy()
  const [futro, jasne] = ['#b57a45', '#e2b98a']
  kula(s, [0, 0.07, 0], [0.058, 0.066, 0.058], futro)
  kula(s, [0.032, 0.068, 0], [0.034, 0.044, 0.038], jasne)
  kula(s, [0.008, 0.165, 0], [0.052, 0.05, 0.054], futro)
  kula(s, [0.05, 0.152, 0], [0.022, 0.018, 0.022], jasne, 0)
  s.box(0.068, 0.156, 0, 0.01, 0.01, 0.014, GRAFIT)
  lustro(z => {
    kula(s, [-0.004, 0.212, z * 0.04], [0.014, 0.021, 0.021], futro, 0)
    kula(s, [0.054, 0.02, z * 0.045], [0.036, 0.02, 0.021], futro, 0)
    kula(s, [0.03, 0.095, z * 0.062], [0.034, 0.018, 0.018], futro, 0)
    s.ico(0.05, 0.178, z * 0.021, 0.007, GRAFIT)
  })
  // Kokardka i bilet w łapie
  lustro(z => void s.box(0.05, 0.11, z * 0.018, 0.012, 0.022, 0.026, CZERWONY, {taperZ: 0.6}))
  return s.box(0.068, 0.085, 0.066, 0.004, 0.04, 0.055, KREM, {bottom: true}).box(0.0705, 0.1, 0.066, 0.002, 0.008, 0.04, '#45a772')
}

function lodowka(): Shape {
  const s = nowy(0.5)
  s.bevel(0, 0, 0, 0.17, 0.34, 0.18, '#f4f6f8', {r: 0.022, edge: '#dfe5ec', bottom: true})
  s.box(0.0855, 0.222, 0, 0.004, 0.006, 0.17, '#9aa5b5')
  for (const [y, h] of [
    [0.24, 0.055],
    [0.1, 0.085]
  ] as const)
    s.box(0.094, y, -0.06, 0.014, h, 0.014, '#8d97a8', {bottom: true})
  // Magnesy z wycieczek
  for (const [y, z, c] of [
    [0.19, 0.04, CZERWONY],
    [0.17, 0.01, '#45a7d8'],
    [0.15, 0.05, ZOLTY]
  ] as const)
    s.box(0.088, y, z, 0.006, 0.022, 0.026, c)
  return s
}

function lezak(kolor: string): () => Shape {
  return () => {
    const s = nowy()
    const drewno = '#c99a5f'
    lustro(z => {
      beam(s, [0.17, 0, z * 0.085], [-0.13, 0.17, z * 0.085], 0.014, 0.014, drewno)
      beam(s, [-0.12, 0, z * 0.075], [0.06, 0.11, z * 0.075], 0.013, 0.013, shade(drewno, 0.85))
    })
    // Płótno w pasy, trochę obwisłe
    const luk: [number, number][] = [
      [0.15, 0.022],
      [0.06, 0.03],
      [-0.04, 0.075],
      [-0.125, 0.165]
    ]
    for (let i = 0; i < 3; i++)
      for (let k = 0; k < 5; k++) {
        const [a, b] = [-0.08 + k * 0.032, -0.08 + (k + 1) * 0.032]
        const c = k % 2 ? KREM : kolor
        const [[ax, ay], [bx, by]] = [luk[i]!, luk[i + 1]!]
        s.quad([ax, ay, b], [ax, ay, a], [bx, by, a], [bx, by, b], c).quad(
          [ax, ay, a],
          [ax, ay, b],
          [bx, by, b],
          [bx, by, a],
          shade(c, 0.8)
        )
      }
    return s
  }
}

function grill(): Shape {
  const s = nowy(0.3)
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.4
    stick(s, [Math.cos(a) * 0.075, 0, Math.sin(a) * 0.075], [Math.cos(a) * 0.045, 0.15, Math.sin(a) * 0.045], 0.007, '#8d97a8')
  }
  s.lathe(
    0,
    0.12,
    0,
    [
      [0.03, 0],
      [0.085, 0.03],
      [0.095, 0.06]
    ],
    ['#b5342a', CZERWONY],
    10
  )
  s.as({neon: 0.8}, q => void disc(q, 0, 0.165, 0, 0.085, '#ff7a2a', 10))
  for (let i = -2; i <= 2; i++) s.box(i * 0.034, 0.178, 0, 0.006, 0.004, 0.17, '#5c6675')
  for (const [x, z] of [
    [-0.045, 0.02],
    [0.0, -0.01],
    [0.045, 0.015]
  ] as const)
    s.barrel(x, 0.194, z, 0.0125, 0.085, '#b5552e', {along: 'z', sides: 6, cap: '#8f3f20'})
  return s
}

function magnetofon(): Shape {
  const s = nowy(0.35)
  s.bevel(0, 0, 0, 0.06, 0.105, 0.2, '#3a4152', {r: 0.012, bottom: true})
  lustro(z => void s.barrel(0.03, 0.045, z * 0.058, 0.034, 0.008, '#1f2430', {along: 'x', sides: 10, cap: '#8d97a8'}))
  s.as({neon: 0.8}, q => void q.box(0.031, 0.072, 0, 0.004, 0.014, 0.05, '#7cf0c0'))
  return s.tube(
    [
      [0, 0.1, -0.08],
      [0, 0.14, -0.07],
      [0, 0.14, 0.07],
      [0, 0.1, 0.08]
    ],
    0.007,
    '#c9d2de'
  )
}

/** Zegar dworcowy na słupku: wszyscy robią mu zdjęcie */
function zegar(): Shape {
  const s = nowy(0.3)
  s.cylinder(0, 0, 0, 0.055, 0.035, GRAFIT, {sides: 8, r2: 0.035}).cylinder(0, 0.035, 0, 0.018, 0.44, GRAFIT, {sides: 7})
  s.barrel(0, 0.56, 0, 0.115, 0.055, '#1d3a66', {sides: 16})
  lustro(k => {
    const x = k * 0.0285
    s.as({glow: 0.8}, q => void q.barrel(x, 0.56, 0, 0.098, 0.004, '#fbf8ee', {sides: 16}))
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2
      s.box(x + k * 0.003, 0.556 + Math.cos(a) * 0.082, Math.sin(a) * 0.082, 0.003, i % 3 ? 0.008 : 0.014, i % 3 ? 0.006 : 0.01, GRAFIT, {
        bottom: true
      })
    }
    beam(s, [x + k * 0.005, 0.56, 0], [x + k * 0.005, 0.605, 0.028 * k], 0.005, 0.012, GRAFIT)
    beam(s, [x + k * 0.006, 0.56, 0], [x + k * 0.006, 0.632, -0.03 * k], 0.005, 0.008, GRAFIT)
  })
  return s
}

const moneta = (): Shape => nowy(0.9).cylinder(0, 0, 0, 0.035, 0.009, '#e0a92c', {sides: 10, top: ZOLTY})

/** Rozłożona gazeta, akurat na cały brzuch */
function gazeta(): Shape {
  const s = nowy()
  const kartka = (z: number): number => 0.03 * Math.cos(z * 9)
  for (let i = 0; i < 6; i++) {
    const [a, b] = [-0.15 + i * 0.05, -0.1 + i * 0.05]
    const c = i % 2 ? '#f3eddd' : '#faf5e8'
    s.quad([-0.11, kartka(a), a], [-0.11, kartka(b), b], [0.11, kartka(b), b], [0.11, kartka(a), a], c)
    s.quad([0.11, kartka(a), a], [0.11, kartka(b), b], [-0.11, kartka(b), b], [-0.11, kartka(a), a], shade(c, 0.85))
  }
  for (let k = 0; k < 2; k++)
    for (let i = 0; i < 5; i++) {
      const z = -0.08 + k * 0.15
      s.box(0.06 - i * 0.032, kartka(z) + 0.002, z, 0.01, 0.002, 0.09, '#6f7480')
    }
  return s.box(0.092, kartka(0) + 0.0015, 0, 0.018, 0.003, 0.2, GRAFIT)
}

function laptop(): Shape {
  const s = nowy(0.4)
  s.bevel(0, 0, 0, 0.085, 0.01, 0.13, '#aeb6c2', {r: 0.003, bottom: true}).box(-0.008, 0.01, 0, 0.045, 0.002, 0.11, '#3a4152')
  beam(s, [0.042, 0.006, 0], [0.066, 0.088, 0], 0.13, 0.006, '#aeb6c2', {caps: true})
  s.as({neon: 1}, q => void q.quad([0.039, 0.012, -0.058], [0.039, 0.012, 0.058], [0.061, 0.084, 0.058], [0.061, 0.084, -0.058], '#173a2c'))
  s.as({neon: 1}, q => {
    for (let i = 0; i < 5; i++) {
      const u = 0.2 + i * 0.14
      const long = [0.05, 0.075, 0.035, 0.06, 0.045][i]!
      const at = (v: number, z: number): Vec => [0.0385 + 0.022 * v - 0.001, 0.012 + 0.072 * v, z]
      q.quad(at(u, -0.048), at(u, -0.048 + long), at(u + 0.055, -0.048 + long), at(u + 0.055, -0.048), i % 2 ? '#7cf0c0' : '#ffd23f')
    }
  })
  return s
}

// --- Zwierzęta i ich rzeczy ---

const koperta = (): Shape => {
  const s = nowy().box(0, 0, 0, 0.085, 0.006, 0.12, KREM, {bottom: true})
  s.tri([-0.04, 0.0065, 0.058], [-0.04, 0.0065, -0.058], [0.012, 0.0068, 0], '#e6dcc0')
  return s.box(0.026, 0.006, -0.042, 0.022, 0.0015, 0.022, CZERWONY)
}
const torba = (): Shape => {
  const s = nowy().bevel(0, -0.1, 0, 0.1, 0.085, 0.06, '#b5552e', {r: 0.012, bottom: true})
  s.box(0, -0.06, 0.031, 0.1, 0.045, 0.006, '#8f3f20').box(0, -0.045, 0.035, 0.018, 0.018, 0.004, ZOLTY)
  for (const x of [-0.025, 0.012]) s.box(x, -0.02, 0, 0.03, 0.02, 0.045, KREM)
  return s.tube(
    [
      [-0.045, -0.02, 0],
      [-0.02, 0.03, 0],
      [0.02, 0.03, 0],
      [0.045, -0.02, 0]
    ],
    0.006,
    '#8f3f20'
  )
}

const RUDY = '#e8943f'
/** Kot siedzi i patrzy przed siebie; ogon rusza się osobno */
function kot(): Shape {
  const s = nowy()
  kula(s, [-0.02, 0.055, 0], [0.05, 0.055, 0.042], [RUDY, '#dd8431'])
  kula(s, [0.022, 0.075, 0], [0.034, 0.052, 0.034], RUDY)
  kula(s, [0.04, 0.06, 0], [0.018, 0.036, 0.022], '#fbf0dc', 0)
  kula(s, [0.042, 0.145, 0], [0.038, 0.035, 0.042], RUDY)
  kula(s, [0.072, 0.135, 0], [0.016, 0.014, 0.02], '#fbf0dc', 0)
  s.box(0.086, 0.138, 0, 0.006, 0.007, 0.009, '#e06a7a')
  lustro(z => {
    s.tri([0.05, 0.165, z * 0.012], [0.03, 0.165, z * 0.036], [0.038, 0.208, z * 0.03], '#c96f24').tri(
      [0.03, 0.165, z * 0.036],
      [0.05, 0.165, z * 0.012],
      [0.038, 0.208, z * 0.03],
      '#f3b9a0'
    )
    s.ico(0.074, 0.154, z * 0.018, 0.0075, '#2f6b45')
    kula(s, [0.05, 0.012, z * 0.018], [0.02, 0.012, 0.011], '#fbf0dc', 0)
    for (const y of [0.13, 0.14]) stick(s, [0.078, y, z * 0.014], [0.084, y + 0.004, z * 0.058], 0.0015, '#fbf8ee')
  })
  for (const [x, y] of [
    [-0.055, 0.085],
    [-0.035, 0.1],
    [-0.01, 0.112]
  ] as const)
    s.box(x, y, 0, 0.011, 0.008, 0.055, '#b85f1c')
  return s
}
const kociOgon = (): Shape =>
  nowy()
    .tube(
      [
        [0, 0, 0],
        [-0.045, 0.008, 0],
        [-0.085, 0.035, 0],
        [-0.095, 0.085, 0],
        [-0.08, 0.115, 0]
      ],
      0.0125,
      RUDY,
      {r2: 0.009}
    )
    .ico(-0.078, 0.12, 0, 0.013, '#fbf0dc')

const kapelusz = (): Shape => {
  const s = nowy()
  // Czapka z dwoma daszkami i klapkami związanymi na górze
  s.lathe(
    0,
    0,
    0,
    [
      [0.05, 0],
      [0.05, 0.018],
      [0.032, 0.046],
      [0, 0.056]
    ],
    ['#a07a4a', '#b58c58', '#8c6a3e'],
    9
  )
  for (const k of [1, -1]) s.box(k * 0.055, 0, 0, 0.042, 0.007, 0.062, '#8c6a3e', {bottom: true, taperZ: 0.7})
  lustro(z => void kula(s, [0, 0.03, z * 0.046], [0.022, 0.022, 0.007], '#a07a4a', 0))
  return s.box(0, 0.054, 0, 0.012, 0.01, 0.03, '#6f5230')
}
const lupa = (): Shape => {
  const s = nowy(0.7)
  s.barrel(0, 0.06, 0, 0.034, 0.008, '#c79a3a', {along: 'x', sides: 12}).barrel(0.003, 0.06, 0, 0.027, 0.006, '#cfe8f5', {
    along: 'x',
    sides: 12
  })
  return stick(s, [0, 0.026, 0], [0, -0.03, 0], 0.008, '#6f4a28')
}

/** S, T, O i P na siatce trzy na pięć */
const LITERY = [
  [7, 4, 7, 1, 7],
  [7, 2, 2, 2, 2],
  [7, 5, 5, 5, 7],
  [7, 5, 7, 4, 4]
] as const
/** Ośmiokątny znak na patyku, większy od tego, kto go niesie */
function stop(): Shape {
  const s = nowy(0.3)
  stick(s, [0, 0, 0], [0, 0.15, 0], 0.008, '#c9d2de')
  const krag = (r: number, x: number): Vec[] =>
    Array.from({length: 8}, (_, i) => [x, 0.205 + Math.sin(((i + 0.5) / 8) * Math.PI * 2) * r, Math.cos(((i + 0.5) / 8) * Math.PI * 2) * r])
  for (const k of [1, -1]) {
    for (const [r, x, c] of [
      [0.076, 0.004, KREM],
      [0.068, 0.006, CZERWONY]
    ] as const) {
      const p = krag(r, k * x)
      for (let i = 1; i < 7; i++) s.tri(p[0]!, p[k > 0 ? i + 1 : i]!, p[k > 0 ? i : i + 1]!, c)
    }
    LITERY.forEach((litera, i) =>
      litera.forEach((rzad, y) => {
        for (let x = 0; x < 3; x++)
          if (rzad & (4 >> x))
            s.box(k * 0.0075, 0.222 - y * 0.0085, -k * (-0.0475 + i * 0.027 + x * 0.0072), 0.002, 0.0085, 0.0073, KREM, {bottom: true})
      })
    )
  }
  return s
}
const podkladka = (): Shape => {
  const s = nowy().box(0, 0, 0, 0.085, 0.006, 0.065, '#8a5f3c', {bottom: true}).box(-0.004, 0.006, 0, 0.07, 0.002, 0.055, KREM)
  for (let i = 0; i < 4; i++) s.box(0.018 - i * 0.014, 0.0078, -0.004, 0.005, 0.001, 0.038, CZERWONY)
  return s.box(0.036, 0.005, 0, 0.012, 0.007, 0.026, '#c9d2de')
}
const helm = (): Shape => {
  const s = nowy(0.4).lathe(
    0,
    0,
    0,
    [
      [0.052, 0],
      [0.05, 0.02],
      [0.032, 0.042],
      [0, 0.05]
    ],
    [ZOLTY, '#ffd668', '#ffe08a'],
    9
  )
  return s.cylinder(0.006, -0.002, 0, 0.064, 0.007, '#e0a92c', {sides: 10}).box(0, 0.03, 0, 0.09, 0.02, 0.012, '#e0a92c', {taper: 0.5})
}

const SIERSC = '#8a5f3c'
/** York: pół psa, pół fryzury, a na głowie kokardka */
function york(): Shape {
  const s = nowy()
  kula(s, [-0.005, 0.055, 0], [0.066, 0.034, 0.036], ['#5c5f6e', '#6a6e7e'])
  kula(s, [0.062, 0.088, 0], [0.034, 0.034, 0.034], SIERSC)
  kula(s, [0.092, 0.078, 0], [0.018, 0.014, 0.017], '#b0804f', 0)
  s.ico(0.109, 0.084, 0, 0.0065, '#1d1a1c')
  lustro(z => {
    s.tri([0.066, 0.11, z * 0.012], [0.05, 0.108, z * 0.032], [0.054, 0.146, z * 0.03], SIERSC).tri(
      [0.05, 0.108, z * 0.032],
      [0.066, 0.11, z * 0.012],
      [0.054, 0.146, z * 0.03],
      '#b0804f'
    )
    s.ico(0.088, 0.096, z * 0.015, 0.006, '#1d1a1c')
    for (const x of [0.04, -0.045]) s.box(x, 0, z * 0.022, 0.018, 0.035, 0.018, SIERSC)
    // Sierść do samej ziemi
    beam(s, [-0.055, 0.03, z * 0.034], [0.045, 0.03, z * 0.034], 0.008, 0.045, '#767b8c')
    s.box(0.06, 0.122, z * 0.012, 0.012, 0.02, 0.02, '#ff5a9e', {taperZ: 0.5})
  })
  return s.tube(
    [
      [-0.06, 0.07, 0],
      [-0.085, 0.1, 0],
      [-0.078, 0.12, 0]
    ],
    0.01,
    '#6a6e7e'
  )
}

// --- Pogoda ---

const KULE = ['#fff', '#eaf2fb', '#dbe8f6'] as const
const sniegowa = (): Shape => nowy().ico(0, 1, 0, 1, KULE, {detail: 1, jag: 0.05, seed: 3})
const marchewka = (): Shape => {
  const s = nowy().place(nowy().cylinder(0, 0, 0, 0.02, 0.13, '#ef7a2a', {r2: 0, sides: 6}), new Matrix4().makeRotationZ(-Math.PI / 2))
  return s
}
/** Oczy, guziki i ręce z patyków; głowa na wysokości z `balwan` w pogoda.ts */
function dodatki(): Shape {
  const s = nowy()
  lustro(z => void s.ico(0.078, 0.545, z * 0.032, 0.011, '#1d1a1c'))
  for (const y of [0.3, 0.36, 0.41]) s.ico(0.117 - Math.abs(y - 0.35) * 0.3, y, 0, 0.0115, '#1d1a1c')
  lustro(z => {
    stick(s, [0, 0.37, z * 0.1], [0.03, 0.44, z * 0.27], 0.009, '#6e4526')
    stick(s, [0.02, 0.42, z * 0.21], [0.07, 0.45, z * 0.23], 0.006, '#6e4526')
  })
  return s
}
const czapka = (): Shape => {
  const s = nowy(0.35)
  s.cylinder(0, 0, 0, 0.075, 0.035, '#1d3a66', {sides: 10})
    .cylinder(0, 0.035, 0, 0.075, 0.03, '#24447c', {sides: 10, r2: 0.1})
    .cylinder(0, 0.065, 0, 0.1, 0.01, '#1d3a66', {sides: 10, r2: 0.09})
  s.cylinder(0, 0.004, 0, 0.0765, 0.012, CZERWONY, {sides: 10})
  return s.box(0.083, -0.002, 0, 0.05, 0.007, 0.09, '#171d2b', {bottom: true, taperZ: 0.8}).box(0.077, 0.03, 0, 0.008, 0.022, 0.022, ZOLTY)
}
const garnek = (): Shape => {
  const s = nowy(0.4).lathe(
    0,
    0,
    0,
    [
      [0.1, 0],
      [0.155, 0.05],
      [0.15, 0.13],
      [0.125, 0.17],
      [0.15, 0.19],
      [0.125, 0.19],
      [0.11, 0.15],
      [0, 0.145]
    ],
    [GRAFIT, '#343a4c', GRAFIT, '#434a5e', '#434a5e', '#1b1f2b', '#12151d'],
    11
  )
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2
    s.box(Math.cos(a) * 0.08, -0.03, Math.sin(a) * 0.08, 0.03, 0.04, 0.03, '#1b1f2b')
  }
  return s
}

const jajko = (): Shape => {
  const s = nowy(0.6)
  for (const [x, z, r] of [
    [0, 0, 0.05],
    [0.035, 0.02, 0.03],
    [-0.03, 0.025, 0.028],
    [0.005, -0.035, 0.03]
  ] as const)
    s.cylinder(x, 0, z, r, 0.007, '#fffdf6', {sides: 9, r2: r * 0.85})
  return kula(s, [0.003, 0.009, 0.002], [0.021, 0.014, 0.021], '#ffb52e')
}
const solniczka = (): Shape =>
  nowy(0.5)
    .cylinder(0, 0, 0, 0.016, 0.034, '#e8f2f7', {sides: 7, r2: 0.013})
    .cylinder(0, 0.034, 0, 0.015, 0.012, '#8d97a8', {sides: 7, r2: 0.009})

/** Zygzak od chmury do ziemi */
function piorun(): Shape {
  const s = nowy()
  const p: Vec[] = [
    [0, 0, 0],
    [0.16, 0.9, 0.05],
    [-0.14, 1.5, -0.04],
    [0.2, 2.6, 0.06],
    [-0.05, 3.3, 0],
    [0.28, 4.6, -0.05],
    [0.1, 6.5, 0]
  ]
  s.as({neon: 1}, q => {
    q.tube(p, 0.03, '#fff8c8', {sides: 4, r2: 0.06})
    q.tube([p[3]!, [0.6, 1.9, 0.2], [0.75, 1.3, 0.15]], 0.025, '#ffe98a', {sides: 4, r2: 0.005})
  })
  return s
}

/** Parasol prawdziwych rozmiarów; uchwyt na y = 0 */
function parasol(): Shape {
  const s = nowy(0.3)
  stick(s, [0, -0.02, 0], [0, 0.3, 0], 0.008, '#5e3a20')
  s.tube(
    [
      [0, -0.02, 0],
      [0.012, -0.04, 0],
      [0.03, -0.035, 0],
      [0.034, -0.015, 0]
    ],
    0.008,
    '#5e3a20'
  )
  for (let i = 0; i < 8; i++) {
    const [a, b] = [(i / 8) * Math.PI * 2, ((i + 1) / 8) * Math.PI * 2]
    const at = (t: number, r: number, y: number): Vec => [Math.cos(t) * r, y, -Math.sin(t) * r]
    const c = i % 2 ? '#2f6fb5' : ZOLTY
    s.quad(at(a, 0.25, 0.2), at(b, 0.25, 0.2), at(b, 0.14, 0.275), at(a, 0.14, 0.275), c).tri(
      at(a, 0.14, 0.275),
      at(b, 0.14, 0.275),
      [0, 0.305, 0],
      c
    )
    s.quad(at(b, 0.25, 0.2), at(a, 0.25, 0.2), at(a, 0.14, 0.275), at(b, 0.14, 0.275), shade(c, 0.7)).tri(
      at(b, 0.14, 0.275),
      at(a, 0.14, 0.275),
      [0, 0.305, 0],
      shade(c, 0.7)
    )
  }
  return s.cylinder(0, 0.3, 0, 0.007, 0.03, '#5e3a20', {sides: 5, r2: 0.003})
}

const kolko = wheelSpots('maluch')[0]!

const MODELE = {
  cyberklocek: () => autoModelMid('cyberklocek', '#b9c0c8'),
  tirowicz: () => autoModelMid('tirowicz', '#e2543c'),
  bananowoz: () => autoModelMid('bananowoz', '#ffd838'),
  malucha: () => autoModel('maluch', MALUCH, false),
  kolo: () => wheelModel('maluch'),
  drzwi,
  silnik,
  zderzak: () => debris('zderzak'),
  kolpak: () => debris('kolpak'),
  lusterko: () => debris('lusterko'),
  pomnik,
  wgniecenie,
  srubka,
  pierog,
  skorka,
  plomien,
  mis,
  lodowka,
  lezakZolty: lezak(ZOLTY),
  lezakNiebieski: lezak('#45a7d8'),
  lezakCzerwony: lezak(CZERWONY),
  grill,
  magnetofon,
  zegar,
  moneta,
  gazeta,
  laptop,
  lawka: MISJE.lawka,
  krowa: () => propShape('krowa', 1),
  golab: pigeon,
  koperta,
  torba,
  kot,
  kociOgon,
  walizka: MISJE.walizka,
  kapelusz,
  lupa,
  stop,
  podkladka,
  helm,
  york,
  sniegowa,
  marchewka,
  dodatki,
  czapka,
  garnek,
  jajko,
  solniczka,
  piorun,
  parasol,
  latarka: MISJE.latarka
} satisfies Record<string, () => Shape>
export type Rekwizyt = keyof typeof MODELE
export const REKWIZYTY = Object.keys(MODELE) as Rekwizyt[]
export const rekwizyt = (name: Rekwizyt): Shape => MODELE[name]()
/** Gdzie maluch ma koła; model koła jest jeden, a skala osobna dla każdej osi */
export const KOLA = wheelSpots('maluch').map(w => ({...w, skala: w.r / kolko.r}))

export interface Ustawienie {
  /** Kierunek w świecie, w który patrzy przód */
  kat?: number
  /** Nos w górę i przechył na bok */
  pochyl?: number
  przechyl?: number
  skala?: number
  /** Osobno w pionie, na przykład topniejący bałwan */
  wysoko?: number
}

/** Tyle sztuk jednego rekwizytu mieści się na scenie */
const NAJWIECEJ = 160

/** Jedna siatka na rodzaj rekwizytu, bez względu na to, ile scenek go używa. Modele powstają dopiero przy pierwszym użyciu. */
export class Rzeczy {
  readonly #scene: Scene
  readonly #sa = new Map<Rekwizyt, {mesh: InstancedMesh; n: number}>()
  readonly #m = new Matrix4()
  readonly #at = new Vector3()
  readonly #q = new Quaternion()
  readonly #e = new Euler()
  readonly #s = new Vector3()

  constructor(scene: Scene) {
    this.#scene = scene
  }

  begin(): void {
    for (const r of this.#sa.values()) r.n = 0
  }

  end(): void {
    for (const {mesh, n} of this.#sa.values()) {
      mesh.count = n
      mesh.visible = n > 0
      if (n) mesh.instanceMatrix.needsUpdate = true
    }
  }

  /** `h` to wysokość, a `x` i `y` miejsce na mapie */
  put(name: Rekwizyt, x: number, y: number, h: number, {kat = 0, pochyl = 0, przechyl = 0, skala = 1, wysoko = 1}: Ustawienie = {}): void {
    if (skala <= 0.001) return
    let r = this.#sa.get(name)
    if (!r) {
      const mesh = new InstancedMesh(MODELE[name]().build(), WORLD, NAJWIECEJ)
      mesh.frustumCulled = false
      mesh.castShadow = mesh.receiveShadow = true
      this.#scene.add(mesh)
      this.#sa.set(name, (r = {mesh, n: 0}))
    }
    if (r.n >= NAJWIECEJ) return
    this.#q.setFromEuler(this.#e.set(przechyl, -kat, pochyl, 'YZX'))
    r.mesh.setMatrixAt(r.n++, this.#m.compose(this.#at.set(x, h, y), this.#q, this.#s.set(skala, skala * wysoko, skala)))
  }
}
