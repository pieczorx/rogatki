import {Shape, shade, type Vec} from '../../kit.ts'
import {
  awning,
  bin,
  bush,
  door,
  figure,
  flatRoof,
  flowers,
  glass,
  letters,
  neon,
  nth,
  patch,
  paving,
  plate,
  shell,
  shine,
  shopfront,
  sign,
  slab,
  spin,
  T,
  wall,
  wallOf
} from '../miasto/klocki.ts'
import {turned, variants} from '../tools.ts'

// Stacja z kawałków. Benzyna jest swojska i kolorowa, prąd biały i czysty, wodór błękitny i z innej planety.
// Płyta i dach sięgają samej krawędzi pola, więc sąsiednie kawałki zrastają się bez szwu.

/** Spód każdego dachu: pod nim mieści się tir */
const DACH = 0.86
const GRUBY = 0.13

const BENZYNA = {pas: '#d13a2c', linia: '#ffd23f', plyta: '#6b6e77', spod: '#e9e5d9', wierzch: '#c9c5ba'} as const
const PRAD = {biel: '#f6f8f8', zielen: '#46d98a', plyta: '#d9dee0'} as const
const WODOR = {biel: '#eef7fb', blekit: '#6fd8ff', plyta: '#c4d8e4', ciemny: '#2c5a78'} as const

const plyta = (s: Shape, n: number, color: string): Shape => patch(s, 0, 0, n, n, color, 0)

/** Kabel albo wąż przez kolejne punkty */
const kabel = (s: Shape, points: readonly Vec[], color: string, r = 0.007): Shape =>
  s.as({season: 'czysty', gloss: 0.3}, q => q.tube(points, r, color, {sides: 4, caps: false}))

/** Kawałek dachu benzynowego nad kwadratem o boku n */
function dach(s: Shape, n: number): Shape {
  const h = n / 2
  s.quad([-h, DACH, -h], [h, DACH, -h], [h, DACH, h], [-h, DACH, h], BENZYNA.spod)
  s.quad([-h, DACH + GRUBY, h], [h, DACH + GRUBY, h], [h, DACH + GRUBY, -h], [-h, DACH + GRUBY, -h], BENZYNA.wierzch)
  for (const side of [0, 1, 2, 3] as const) {
    const w = wallOf(0, 0, n, n, side, DACH)
    s.as({gloss: 0.4}, q => plate(q, w, 0, 0, n, GRUBY, BENZYNA.pas, 0))
    neon(s, q => plate(q, w, 0, 0.022, n, 0.026, BENZYNA.linia, 0.003), 0.85)
    plate(s, w, 0, GRUBY - 0.02, n, 0.02, '#f2eee4', 0.003)
  }
  for (let x = 0; x < n; x++) {
    for (let z = 0; z < n; z++) {
      const [px, pz] = [x - h + 0.5, z - h + 0.5]
      neon(s, q => {
        for (const m of [-0.25, 0.25]) q.box(px + m, DACH - 0.012, pz, 0.1, 0.012, 0.42, '#fff3d4', {bottom: true})
      })
    }
  }
  return shine(s, 0, 0, 0.9 + n * 0.55, '#fff0cc', 1.2)
}

/** Słup z odbojnikiem w żółto-czarne pasy */
function slup(s: Shape, x: number, z: number, w: number): Shape {
  s.box(x, 0, z, w, DACH, w, '#e4e2da')
  for (let i = 0; i < 4; i++) s.box(x, 0.012 + i * 0.035, z, w + 0.012, 0.035, w + 0.012, i % 2 ? '#2a2b33' : '#f0bf2a')
  return s
}

/** To, co ląduje na każdym płaskim dachu */
function naDachu(s: Shape, v: number, x: number, z: number): void {
  const y = DACH + GRUBY
  if (v === 0) {
    // Gołębie
    for (const [dx, dz, t] of [
      [0, 0, 0.4],
      [0.13, 0.06, 2.2],
      [-0.09, 0.14, 4]
    ] as const) {
      const one = new Shape()
      one.box(0, 0.012, 0, 0.055, 0.03, 0.03, '#8d95a3', {taper: 0.7}).box(0.026, 0.035, 0, 0.02, 0.024, 0.02, '#6f7a8c')
      s.add(one, x + dx, y, z + dz, t)
    }
  } else if (v === 1) {
    s.box(x, y, z, 0.2, 0.09, 0.14, '#aeb3b6', {top: '#c3c7c9'}).cylinder(x, y + 0.09, z, 0.05, 0.012, T.stal, {sides: 7, top: T.czern})
  } else {
    s.as({gloss: 0.9, season: 'zwykly'}, q => q.cylinder(x, y, z, 0.15, 0.002, '#9fb4c0', {sides: 7}))
    s.ico(x + 0.12, y + 0.022, z - 0.1, 0.03, '#e7e2d6', {seed: 3})
  }
}

const wiata = (n: 1 | 2 | 3): ((seed: number) => Shape) =>
  variants(3, v => {
    const s = new Shape()
    plyta(s, n, BENZYNA.plyta)
    dach(s, n)
    // Ćwiartki słupów stoją w samych rogach: cztery małe daszki mają w środku jeden słup, a nie cztery
    if (n === 1) for (const x of [-0.48, 0.48]) for (const z of [-0.48, 0.48]) slup(s, x, z, 0.04)
    else if (n === 2) slup(s, 0, 0, 0.11)
    else for (const x of [-0.5, 0.5]) for (const z of [-0.5, 0.5]) slup(s, x, z, 0.09)
    if (n > 1)
      for (const side of [0, 2] as const)
        sign(s, wallOf(0, 0, n, n, side, DACH), n === 2 ? 'DO PEŁNA' : 'TANIEJ NIE BYŁO', 0, 0.077, 0.05, null, '#fff6dc', {neon: 1})
    naDachu(s, v, n === 1 ? 0.1 : n * 0.25, n === 1 ? -0.1 : -n * 0.22)
    if (n === 3) naDachu(s, (v + 1) % 3, -0.8, 0.5)
    return s
  })

/** Wysepka z krawężnikiem */
function wysepka(s: Shape, w: number, d: number, color: string, edge: string): Shape {
  return s.as({season: 'odsniezany'}, q => q.bevel(0, 0, 0, w, 0.045, d, color, {r: 0.015, edge}))
}

/** Pistolet z wężem wracającym do obudowy */
function pistolet(s: Shape, x: number, y: number, z: number, m: number, color: string): void {
  s.box(x, y, z + m * 0.012, 0.026, 0.05, 0.024, color, {bottom: true})
  s.box(x, y + 0.045, z + m * 0.02, 0.014, 0.014, 0.045, T.czern, {bottom: true})
  kabel(
    s,
    [
      [x, y, z + m * 0.014],
      [x + 0.012, y - 0.09, z + m * 0.04],
      [x + 0.02, 0.07, z + m * 0.052],
      [x + 0.035, y - 0.06, z + m * 0.02]
    ],
    T.czern,
    0.006
  )
}

const wiadro = (s: Shape, x: number, z: number, color: string): Shape => {
  s.cylinder(x, 0.012, z, 0.026, 0.055, color, {sides: 7, r2: 0.034, top: '#8fc3d6'})
  return s.tube(
    [
      [x, 0.03, z],
      [x + 0.03, 0.16, z - 0.02]
    ],
    0.005,
    T.drewnoJ,
    {sides: 3}
  )
}

// --- Benzyna ---

const dystrybutorPrl = variants(4, v => {
  const s = new Shape()
  const [a, b] = nth(
    [
      ['#c4392c', '#f3e6c8'],
      ['#2f6f9c', '#f0d9a0'],
      ['#3f7f5a', '#f3e6c8'],
      ['#e0a02a', '#f7f0dd']
    ] as const,
    v
  )
  plyta(s, 1, '#837c72')
  paving(s, 0, 0, 0.98, 0.98, 0.14, '#928a7e', 1)
  wysepka(s, 0.66, 0.34, '#b9b3a8', '#d8d2c4')
  const [x, y] = [-0.05, 0.045]
  s.as({gloss: 0.5}, q => {
    q.bevel(x, y, 0, 0.19, 0.05, 0.15, shade(a, 0.7), {r: 0.012})
    q.bevel(x, y + 0.05, 0, 0.17, 0.2, 0.13, a, {r: 0.02})
    q.bevel(x, y + 0.25, 0, 0.18, 0.03, 0.14, b, {r: 0.01})
    // Tarcza jak na wieży ratuszowej, tylko wskazówka kosztuje
    q.barrel(x, y + 0.36, 0, 0.088, 0.11, a, {along: 'z', sides: 12, cap: b})
  })
  for (const m of [1, -1]) {
    const w = wall(x, m * 0.055, m > 0 ? 0 : Math.PI, y + 0.36)
    neon(s, q => q.barrel(x, y + 0.36, m * 0.054, 0.07, 0.008, '#fff8e2', {along: 'z', sides: 12}), 0.45)
    s.as({season: 'czysty'}, () => {
      for (let i = 0; i < 8; i++) {
        const t = (i / 8) * Math.PI * 2
        plate(s, w, Math.sin(t) * 0.055, Math.cos(t) * 0.055 - 0.005, 0.007, 0.01, T.czern, 0.0045)
      }
      const t = 0.6 + v
      const p = (r: number, side: number): Vec => [
        x + m * (Math.sin(t) * r + Math.cos(t) * side),
        y + 0.36 + Math.cos(t) * r - Math.sin(t) * side,
        m * 0.061
      ]
      s.tri(p(-0.012, -0.007), p(-0.012, 0.007), p(0.052, 0), '#d8322a')
    })
    plate(s, wallOf(x, 0, 0.17, 0.13, m > 0 ? 0 : 2, y), 0, 0.12, 0.13, 0.05, b, 0.003)
    letters(s, wallOf(x, 0, 0.17, 0.13, m > 0 ? 0 : 2, y), 'ETYLINA', 0, 0.145, 0.022, a, {out: 0.005})
    plate(s, wallOf(x, 0, 0.17, 0.13, m > 0 ? 0 : 2, y), 0, 0.2, 0.11, 0.03, '#2f323b', 0.003)
  }
  // Szklana kula na czubku świeci nawet wtedy, gdy benzyny nie dowieźli
  s.cylinder(x, y + 0.445, 0, 0.022, 0.025, T.stal, {sides: 6})
  neon(s, q => q.ico(x, y + 0.52, 0, 0.056, ['#fff1c9', '#ffe7a8'], {detail: 1}), 0.75)
  s.box(x + 0.1, y + 0.2, 0, 0.03, 0.06, 0.03, T.czern, {bottom: true})
  kabel(
    s,
    [
      [x + 0.09, y + 0.09, 0.01],
      [x + 0.17, y + 0.02, 0.04],
      [x + 0.21, y + 0.09, 0.02],
      [x + 0.16, y + 0.2, 0],
      [x + 0.115, y + 0.24, 0]
    ],
    T.czern,
    0.009
  )
  // Olej w puszkach i kto go poda
  s.box(0.24, 0.045, 0, 0.12, 0.1, 0.1, '#7a5a3c')
  for (let i = 0; i < 4; i++)
    s.cylinder(0.21 + (i % 2) * 0.055, 0.145, i > 1 ? 0.025 : -0.025, 0.021, 0.05, i % 3 ? b : a, {sides: 6, top: '#c9ced6'})
  wiadro(s, -0.28, 0.08, '#5b7f9c')
  if (v % 2) figure(s, -0.3, -0.3, 0.32, '#3f6fa0')
  else {
    s.box(-0.32, 0.012, -0.3, 0.11, 0.07, 0.1, '#7a5a3c').box(-0.32, 0.08, -0.35, 0.11, 0.1, 0.016, '#8d6a48')
    s.box(-0.32, 0.082, -0.3, 0.09, 0.012, 0.07, a)
  }
  if (v > 1) bush(s, 0.38, -0.36, 0.08, v)
  return shine(s, x, 0.1, 1, '#ffdf9c', 0.8)
})

const dystrybutor = variants(3, v => {
  const s = new Shape()
  plyta(s, 1, BENZYNA.plyta)
  dach(s, 1)
  wysepka(s, 0.8, 0.3, '#c9c5ba', '#f0bf2a')
  const y = 0.045
  // Obudowa rośnie w słup i trzyma dach
  s.as({gloss: 0.5}, q => {
    q.bevel(0, y, 0, 0.26, 0.32, 0.14, '#f2eee4', {r: 0.018})
    q.bevel(0, y + 0.32, 0, 0.28, 0.1, 0.16, BENZYNA.pas, {r: 0.02})
    q.box(0, y + 0.42, 0, 0.1, DACH - y - 0.42, 0.08, '#e4e2da')
    for (const m of [1, -1]) q.box(m * 0.12, y, 0, 0.03, 0.32, 0.15, BENZYNA.pas)
  })
  for (const side of [0, 2] as const) {
    const m = side ? -1 : 1
    const w = wallOf(0, 0, 0.26, 0.14, side, y)
    s.as({season: 'czysty', gloss: 0.6}, q => plate(q, w, 0, 0.2, 0.19, 0.1, '#23252c', 0.004))
    sign(s, w, '7.99', 0.02, 0.268, 0.034, null, '#ffb84a', {neon: 1})
    sign(s, w, '100.01', 0, 0.222, 0.026, null, '#ffb84a', {neon: 0.9})
    neon(s, q => plate(q, wallOf(0, 0, 0.28, 0.16, side, y), 0, 0.35, 0.22, 0.04, BENZYNA.linia, 0.003), 0.8)
    for (const [i, c] of ['#2f8a5c', '#23252c', '#e0a02a'].entries()) pistolet(s, -0.066 + i * 0.066, y + 0.11, m * 0.07, m, c)
  }
  // Rękawiczki foliowe, ściągaczka i kosz, w którym zawsze jest osa
  s.box(0.3, y, 0, 0.09, 0.2, 0.08, '#8b94a1').box(0.3, y + 0.2, 0, 0.1, 0.06, 0.09, '#2f78b0')
  wiadro(s, -0.3, 0.05, v === 1 ? '#2f8a5c' : '#3f7fb5')
  bin(s, -0.31, -0.07)
  naDachu(s, v, 0.18, -0.2)
  if (v === 2) figure(s, 0.3, 0.32, 0.32, '#6fa53c')
  return s
})

const szybkiSlupek = variants(3, v => {
  const s = new Shape()
  plyta(s, 1, BENZYNA.plyta)
  for (let i = 0; i < 4; i++) {
    // Strzałki na jezdni, żeby nikt się nie zastanawiał
    const x = -0.36 + i * 0.24
    patch(s, x, 0.38, 0.12, 0.05, i % 2 ? '#f0bf2a' : '#f2eee4', 1)
    patch(s, x, -0.38, 0.12, 0.05, i % 2 ? '#f0bf2a' : '#f2eee4', 1)
  }
  wysepka(s, 0.62, 0.32, '#c9c5ba', '#f0bf2a')
  const y = 0.045
  s.as({gloss: 0.6}, q => {
    q.bevel(0, y, 0, 0.24, 0.78, 0.13, '#26282f', {r: 0.03})
    q.bevel(0, y + 0.78, 0, 0.3, 0.13, 0.17, '#f0bf2a', {r: 0.03})
  })
  for (const side of [0, 2] as const) {
    const m = side ? -1 : 1
    const w = wallOf(0, 0, 0.24, 0.13, side, y)
    // Szewrony biegną do góry coraz jaśniej
    neon(s, q => {
      for (let i = 0; i < 4; i++) {
        const [b, z] = [y + 0.42 + i * 0.075, m * 0.069]
        for (const k of [1, -1]) {
          const p: readonly [Vec, Vec, Vec, Vec] = [
            [k * 0.085, b, z],
            [0, b + 0.05, z],
            [0, b + 0.08, z],
            [k * 0.085, b + 0.03, z]
          ]
          const [e, f, g, h] = p
          if (k * m > 0) q.quad(e, h, g, f, nth(['#e0582c', '#ee7a2c', '#f79c2e', '#ffc23a'], i))
          else q.quad(e, f, g, h, nth(['#e0582c', '#ee7a2c', '#f79c2e', '#ffc23a'], i))
        }
      }
    })
    sign(s, wallOf(0, 0, 0.3, 0.17, side, y), 'ON', 0, 0.846, 0.07, null, '#26282f', {neon: 0.2})
    s.as({season: 'czysty', gloss: 0.6}, q => plate(q, w, 0, 0.28, 0.17, 0.09, '#111318', 0.004))
    sign(s, w, '8.49', 0, 0.326, 0.045, null, '#ff9d2e', {neon: 1})
    // Wąż gruby jak ręka na sprężynowym wysięgniku
    s.box(0.07 * m, y + 0.13, m * 0.08, 0.045, 0.09, 0.03, '#e0582c', {bottom: true})
    s.box(0.07 * m, y + 0.21, m * 0.095, 0.02, 0.02, 0.06, '#8b94a1', {bottom: true})
    kabel(
      s,
      [
        [0.07 * m, y + 0.13, m * 0.085],
        [0.13 * m, 0.06, m * 0.13],
        [0.2 * m, y + 0.1, m * 0.1],
        [0.19 * m, y + 0.45, m * 0.05],
        [0.13 * m, y + 0.62, 0]
      ],
      '#1d1e24',
      0.011
    )
  }
  for (const x of [-0.26, 0.26])
    for (let i = 0; i < 4; i++)
      s.cylinder(x, y + i * 0.045, 0, 0.022, 0.045, i % 2 ? '#26282f' : '#f0bf2a', {sides: 6, top: i === 3 ? '#26282f' : '#f0bf2a'})
  if (v === 1)
    s.box(-0.36, 0.012, 0, 0.13, 0.2, 0.13, '#2f78b0', {top: '#4f98d0'}).cylinder(-0.36, 0.21, 0, 0.025, 0.02, '#f2eee4', {sides: 6})
  if (v === 2)
    for (let i = 0; i < 3; i++)
      s.barrel(0.38, 0.05 + i * 0.045, 0, 0.055 - i * 0.002, 0.045, '#24252c', {along: 'z', sides: 8, cap: '#4a4d57'})
  shine(s, 0, 0.2, 1.1, '#ffb347', 0.9)
  return s
})

// --- Prąd ---

/** Piorun na płasko, namalowany na ziemi */
function piorun(s: Shape, x: number, z: number, k: number, color: string): void {
  const y = 0.0175
  const p = (a: number, b: number): Vec => [x + a * k, y, z + b * k]
  s.as({season: 'odsniezany'}, q => {
    q.quad(p(-0.3, 0.12), p(0.1, 0.12), p(0.34, -1), p(-0.06, -1), color)
    q.quad(p(-0.34, 1), p(0.3, -0.12), p(-0.1, -0.12), p(-0.1, -0.1), color)
    q.tri(p(-0.34, 1), p(0.3, -0.12), p(-0.12, -0.12), color)
  })
}

const gniazdko = variants(4, v => {
  const s = new Shape()
  const mur = nth(['#e9dcc0', '#dfe3e2', '#e6c9b0', '#cfd9c4'], v)
  patch(s, 0, 0, 1, 1, '#8aba4c', 0, 'trawa')
  paving(s, 0, 0.17, 0.98, 0.62, 0.2, '#d6d2c8', 1)
  // Kawałek garażu z rynną, bo prąd ciągnie się z domu
  const z = -0.3
  s.box(0, 0, z, 0.84, 0.05, 0.16, '#a59c90').box(0, 0.05, z, 0.8, 0.42, 0.12, mur)
  s.box(0, 0.47, z + 0.02, 0.92, 0.035, 0.24, '#a5563f', {taperZ: 0.6, bottom: true}).box(0, 0.5, z, 0.9, 0.025, 0.1, '#8d4632')
  const w = wallOf(0, z, 0.8, 0.12, 0)
  // Drzwiczki i wieszak na grabie
  plate(s, w, -0.25, 0.05, 0.2, 0.32, '#b9bfc4', 0.006)
  for (let i = 0; i < 5; i++) plate(s, w, -0.25, 0.075 + i * 0.058, 0.18, 0.008, '#8d959c', 0.009)
  s.as({gloss: 0.7, season: 'czysty'}, q => q.bevel(0.08, 0.2, z + 0.075, 0.15, 0.17, 0.05, PRAD.biel, {r: 0.02, bottom: true}))
  neon(s, q => q.barrel(0.08, 0.315, z + 0.101, 0.026, 0.006, PRAD.zielen, {along: 'z', sides: 9}))
  neon(s, q => plate(q, wall(0.08, z + 0.1, 0), 0, 0.22, 0.09, 0.012, PRAD.zielen, 0.002), 0.8)
  // Wtyczka taka, że jej nie zgubisz
  const plug = new Shape()
  plug.barrel(0, 0, 0, 0.034, 0.075, '#2b2d35', {along: 'x', sides: 8, cap: '#3f424c'})
  for (const m of [-0.013, 0.013]) plug.box(0.052, -0.004, m, 0.035, 0.008, 0.007, '#e0a92e', {bottom: true})
  s.add(plug, 0.2, 0.05, 0.12, 0.5)
  kabel(
    s,
    [
      [0.08, 0.2, z + 0.09],
      [0.1, 0.1, z + 0.16],
      [0.17, 0.02, z + 0.2],
      [0.27, 0.02, z + 0.3],
      [0.2, 0.02, z + 0.42],
      [0.08, 0.02, z + 0.36],
      [0.09, 0.02, z + 0.28],
      [0.2, 0.026, z + 0.3],
      [0.16, 0.05, 0.1]
    ],
    '#e8702a',
    0.009
  )
  neon(s, q => q.box(0.32, 0.34, z + 0.08, 0.035, 0.05, 0.035, '#ffe2a8', {bottom: true}), 0.9)
  // Krasnal pilnuje licznika
  const g = 0.35
  s.as({season: 'czysty'}, q => {
    q.cylinder(g, 0.012, 0.02, 0.034, 0.055, nth(['#2f78b0', '#c4392c', '#2f8a5c', '#e0a02a'], v), {sides: 6, r2: 0.022})
    q.ico(g, 0.085, 0.02, 0.026, '#f0c39a', {seed: 2}).box(g, 0.055, 0.042, 0.03, 0.03, 0.012, '#f7f5ee')
    q.cylinder(g, 0.1, 0.02, 0.026, 0.07, '#d13a2c', {sides: 6, r2: 0})
  })
  flowers(s, -0.36, -0.12, 0.16, 0.12, v + 1)
  if (v % 2) bush(s, 0.42, z, 0.07, v)
  else s.box(-0.38, 0.012, 0.3, 0.1, 0.09, 0.1, '#a8653f', {taper: 1.15}).ico(-0.38, 0.15, 0.3, 0.07, '#5a9a45', {seed: v, jag: 0.15})
  return shine(s, 0.1, 0, 0.9, '#d8ffe4', 0.6)
})

const slupekMiejski = variants(3, v => {
  const s = new Shape()
  plyta(s, 1, PRAD.plyta)
  paving(s, 0, -0.32, 1, 0.36, 0.18, '#e4e6e4', 0)
  patch(s, 0, 0.18, 0.96, 0.6, '#3fae7a', 1)
  patch(s, 0, 0.18, 0.9, 0.54, '#4dbd88', 2)
  piorun(s, 0, 0.2, 0.17, '#f6f8f8')
  const z = -0.22
  s.cylinder(0, 0.006, z, 0.1, 0.03, '#b9bfc2', {sides: 10})
  s.as({gloss: 0.7, season: 'czysty'}, q => {
    q.cylinder(0, 0.036, z, 0.066, 0.36, PRAD.biel, {sides: 10, r2: 0.06})
    q.cylinder(0, 0.42, z, 0.06, 0.03, '#2b2f38', {sides: 10, r2: 0.05, top: '#3a3f4a'})
  })
  neon(s, q => q.cylinder(0, 0.392, z, 0.064, 0.028, PRAD.zielen, {sides: 10}))
  s.as({gloss: 0.9, season: 'czysty'}, q => q.box(0, 0.24, z + 0.052, 0.07, 0.09, 0.02, '#1f2a33', {bottom: true}))
  neon(s, q => plate(q, wall(0, z + 0.062, 0), 0, 0.26, 0.045, 0.045, '#7ff0b4', 0.002), 0.8)
  for (const m of [1, -1]) {
    s.box(m * 0.07, 0.2, z, 0.03, 0.05, 0.04, '#2b2f38', {bottom: true})
    kabel(
      s,
      [
        [m * 0.08, 0.2, z],
        [m * 0.11, 0.08, z + 0.03],
        [m * 0.17, 0.025, z + 0.09],
        [m * 0.15, 0.12, z + 0.03],
        [m * 0.075, 0.27, z + 0.02]
      ],
      '#2b2f38',
      0.008
    )
  }
  // Miasto dosadziło zieleń z budżetu obywatelskiego
  if (v === 0) {
    s.bevel(0.32, 0.006, z - 0.04, 0.24, 0.1, 0.14, '#cfd3d2', {r: 0.015, top: T.ziemia})
    for (const x of [0.26, 0.34, 0.4]) bush(s, x, z - 0.04, 0.05, Math.round(x * 50), undefined, 0.08)
  } else if (v === 1) {
    for (const x of [0.26, 0.36]) s.barrel(x, 0.075, z - 0.02, 0.062, 0.012, '#2b2f38', {along: 'x', sides: 9, cap: PRAD.zielen})
    s.box(0.31, 0.1, z - 0.02, 0.1, 0.02, 0.02, PRAD.zielen, {bottom: true})
  } else {
    figure(s, 0.28, z, 0.32, '#5f7f9f')
    s.box(0.245, 0.17, z + 0.05, 0.02, 0.035, 0.01, '#2b2f38', {bottom: true})
  }
  s.box(-0.36, 0.006, z, 0.018, 0.42, 0.018, T.stal).box(-0.36, 0.33, z + 0.012, 0.13, 0.13, 0.012, '#2f78b7')
  sign(s, wall(-0.36, z + 0.018, 0), 'P', 0, 0.395, 0.08, null, '#f6f8f8', {neon: 0.4})
  return shine(s, 0, 0, 0.95, '#bfffdc', 0.8)
})

/** Smukła rama ładowarki: dwie nogi, pustka w środku i czerwona wkładka */
function superslup(s: Shape, x: number, z: number, h: number, inner: string, light: string): void {
  const [w, d, t] = [0.17, 0.085, 0.036]
  s.as({gloss: 0.8, season: 'czysty'}, q => {
    for (const m of [1, -1]) q.bevel(x + m * (w / 2 - t / 2), 0.03, z, t, h, d, PRAD.biel, {r: 0.012})
    q.bevel(x, h - 0.02, z, w, 0.06, d, PRAD.biel, {r: 0.022, bottom: true})
    q.box(x, 0.03, z, w - t * 2, h * 0.3, d * 0.8, PRAD.biel)
    for (const m of [1, -1]) q.box(x + m * (w / 2 - t - 0.003), 0.03, z, 0.006, h - 0.05, d * 0.86, inner)
  })
  neon(s, q => q.box(x, h - 0.03, z, w - t * 2, 0.01, d * 0.6, light, {bottom: true}))
}

const superladowajka = variants(3, v => {
  const s = new Shape()
  plyta(s, 1, '#e6e8e8')
  const red = '#e02f2f'
  patch(s, 0, 0.16, 0.92, 0.64, '#c9ced1', 1)
  for (const x of [-0.44, 0.44]) patch(s, x, 0.16, 0.02, 0.64, '#fbfcfc', 2)
  piorun(s, 0, 0.2, 0.16, red)
  const z = -0.26
  s.as({season: 'odsniezany'}, q => q.bevel(0, 0, z, 0.46, 0.03, 0.2, '#cfd4d6', {r: 0.012}))
  superslup(s, 0, z, 0.52, red, '#ff5a4a')
  neon(s, q => plate(q, wall(0, z + 0.045, 0), 0, 0.53, 0.07, 0.012, red, 0.002), 0.9)
  neon(s, q => plate(q, wall(0, z - 0.045, Math.PI), 0, 0.53, 0.07, 0.012, red, 0.002), 0.9)
  s.box(0.0, 0.3, z + 0.02, 0.03, 0.06, 0.04, '#23252c', {bottom: true})
  kabel(
    s,
    [
      [0.03, 0.17, z + 0.035],
      [0.08, 0.05, z + 0.1],
      [0.12, 0.04, z + 0.14],
      [0.1, 0.16, z + 0.09],
      [0.0, 0.31, z + 0.045]
    ],
    '#23252c',
    0.011
  )
  // Obok nudy tyle, co na trzydzieści minut: ławka, donica albo wypożyczony leżak
  if (v === 0) {
    s.bevel(0.34, 0, z, 0.2, 0.12, 0.18, '#f6f8f8', {r: 0.02, top: T.ziemia})
    for (let i = 0; i < 4; i++)
      s.as({season: 'trawa', sway: 0.3}, q =>
        q.cylinder(0.28 + i * 0.04, 0.11, z + (i % 2 ? 0.03 : -0.03), 0.02, 0.15, '#7fae5a', {sides: 4, r2: 0})
      )
  } else if (v === 1) {
    s.box(-0.33, 0.07, z, 0.22, 0.02, 0.09, '#cfa268', {bottom: true}).box(-0.33, 0.1, z - 0.04, 0.22, 0.06, 0.014, '#cfa268', {
      bottom: true
    })
    for (const x of [-0.42, -0.24]) s.box(x, 0.006, z, 0.016, 0.07, 0.08, '#8d959c')
    figure(s, 0.33, z, 0.32, red)
  } else {
    s.box(0.34, 0.006, z, 0.13, 0.34, 0.12, '#f6f8f8', {top: '#dfe3e4'})
    s.as({gloss: 0.9, season: 'czysty'}, q => plate(q, wall(0.34, z + 0.06, 0), 0, 0.13, 0.09, 0.17, '#2f3d48', 0.004, 1))
    neon(
      s,
      q => {
        for (let i = 0; i < 6; i++)
          plate(
            q,
            wall(0.34, z + 0.06, 0),
            -0.022 + (i % 2) * 0.044,
            0.15 + Math.floor(i / 2) * 0.047,
            0.022,
            0.032,
            nth(['#ff8a5a', '#6fd8a0', '#ffd25a'], i),
            0.006
          )
      },
      0.5
    )
  }
  return shine(s, 0, 0, 1, '#ffd9d2', 0.9)
})

const megapasek = variants(3, v => {
  const s = new Shape()
  plyta(s, 1, '#e9ecec')
  const lime = '#b6f23a'
  // Podest sięga krawędzi, więc kilka pasków obok siebie to jeden długi
  s.as({season: 'odsniezany'}, q => q.box(0, 0, -0.18, 1, 0.045, 0.26, '#cdd3d5', {top: '#dfe4e5'}))
  neon(s, q => {
    q.box(0, 0.02, -0.048, 1, 0.012, 0.006, lime)
    q.box(0, 0.02, -0.312, 1, 0.012, 0.006, lime)
  })
  for (const [i, x] of [-0.33, 0, 0.33].entries()) {
    patch(s, x, 0.22, 0.3, 0.5, '#c4cacd', 1)
    neon(s, q => patch(q, x, 0.45, 0.24, 0.014, lime, 2), 0.5)
    s.as({gloss: 0.8, season: 'czysty'}, q => {
      q.bevel(x, 0.045, -0.18, 0.09, 0.56, 0.1, PRAD.biel, {r: 0.024})
      q.box(x, 0.3, -0.127, 0.062, 0.2, 0.008, '#1b2127')
    })
    neon(s, q => {
      q.box(x, 0.07, -0.128, 0.012, 0.21, 0.006, lime)
      plate(q, wall(x, -0.123, 0), 0, 0.4, 0.042, 0.05, '#dfffb0', 0.002)
      // Wskaźnik mocy: im dalej, tym bardziej do końca skali
      for (let k = 0; k < 4; k++) plate(q, wall(x, -0.123, 0), 0, 0.315 + k * 0.019, 0.042, 0.012, k <= i + v ? lime : '#3f4a52', 0.002)
    })
    s.box(x + 0.055, 0.24, -0.16, 0.022, 0.06, 0.03, '#1b2127', {bottom: true})
    kabel(
      s,
      [
        [x + 0.05, 0.52, -0.17],
        [x + 0.1, 0.3, -0.12],
        [x + 0.09, 0.1, -0.09],
        [x + 0.075, 0.12, -0.13],
        [x + 0.06, 0.26, -0.15]
      ],
      '#1b2127',
      0.012
    )
  }
  // Listwa światła nad głowami i transformator, który buczy w tonacji C
  s.box(0, 0.68, -0.2, 1, 0.022, 0.06, PRAD.biel, {bottom: true})
  neon(s, q => q.box(0, 0.672, -0.2, 1, 0.008, 0.03, '#f4ffe0', {bottom: true}))
  for (const x of [-0.165, 0.165]) s.box(x, 0.045, -0.24, 0.02, 0.64, 0.02, '#cdd3d5')
  s.bevel(nth([-0.28, 0.28, 0], v), 0.006, -0.42, 0.34, 0.26, 0.13, '#dfe4e5', {r: 0.012})
  for (let i = 0; i < 4; i++) plate(s, wall(nth([-0.28, 0.28, 0], v), -0.485, Math.PI), 0, 0.06 + i * 0.045, 0.26, 0.018, '#aab2b6', 0.003)
  shine(s, 0, 0.05, 1.3, '#efffcf', 1.1)
  return s
})

const wiataSolarna = variants(3, v => {
  const s = new Shape()
  plyta(s, 2, '#dfe3e4')
  const t = 0.05
  s.quad([-1, DACH, -1], [1, DACH, -1], [1, DACH, 1], [-1, DACH, 1], '#e9eded')
  s.quad([-1, DACH + t, 1], [1, DACH + t, 1], [1, DACH + t, -1], [-1, DACH + t, -1], '#f1f4f4')
  for (const side of [0, 1, 2, 3] as const) {
    const w = wallOf(0, 0, 2, 2, side, DACH)
    plate(s, w, 0, 0, 2, t, PRAD.biel, 0)
    neon(s, q => plate(q, w, 0, 0.012, 2, 0.014, PRAD.zielen, 0.003))
  }
  s.as({gloss: 0.9}, q => {
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 6; j++) {
        const [x, z] = [-0.75 + i * 0.5, -0.833 + j * 0.3333]
        const y = DACH + t + 0.004
        const c = (i + j + v) % 3 ? '#1f3f78' : '#2a5194'
        q.quad([x - 0.235, y, z + 0.155], [x + 0.235, y, z + 0.155], [x + 0.235, y, z - 0.155], [x - 0.235, y, z - 0.155], c)
        q.quad(
          [x - 0.004, y + 0.001, z + 0.155],
          [x + 0.004, y + 0.001, z + 0.155],
          [x + 0.004, y + 0.001, z - 0.155],
          [x - 0.004, y + 0.001, z - 0.155],
          '#6f93c4'
        )
      }
  })
  // Jedna noga rozchodzi się w cztery gałęzie jak drzewo
  s.cylinder(0, 0, 0, 0.075, 0.05, '#c4cacd', {sides: 8})
  s.as({gloss: 0.6}, q => {
    q.cylinder(0, 0.05, 0, 0.045, 0.5, PRAD.biel, {sides: 8, r2: 0.036})
    for (const x of [-1, 1])
      for (const z of [-1, 1])
        q.tube(
          [
            [0, 0.52, 0],
            [x * 0.1, 0.76, z * 0.1],
            [x * 0.48, DACH, z * 0.48]
          ],
          0.026,
          PRAD.biel,
          {sides: 5, r2: 0.016, caps: false}
        )
  })
  neon(s, q => {
    q.cylinder(0, 0.3, 0, 0.044, 0.02, PRAD.zielen, {sides: 8})
    for (const x of [-0.5, 0.5]) q.box(x, DACH - 0.01, 0, 0.05, 0.01, 1.4, '#f2fff8', {bottom: true})
  })
  if (v === 1) naDachu(s, 0, 0.3, 0.42)
  return shine(s, 0, 0, 1.9, '#e2fff0', 1.1)
})

// --- Wodór ---

/** Płytki w plaster miodu */
function plaster(s: Shape, n: number): void {
  plyta(s, n, WODOR.plyta)
  const r = 0.12
  s.as({season: 'odsniezany'}, q => {
    for (let i = -4; i <= 4; i++)
      for (let j = -5; j <= 5; j++) {
        const [x, z] = [i * r * 1.74 * 1.02 + (j % 2 ? r * 0.87 : 0), j * r * 1.52]
        if (Math.abs(x) > n / 2 - r || Math.abs(z) > n / 2 - r || (i * 7 + j * 5) % 3 === 0) continue
        const p = (k: number): Vec => [x + Math.sin((k * Math.PI) / 3) * r * 0.92, 0.012, z + Math.cos((k * Math.PI) / 3) * r * 0.92]
        const c = (i + j) % 2 ? '#d3e4ed' : '#dcebf2'
        for (let k = 1; k < 5; k++) q.tri(p(0), p(k), p(k + 1), c)
      }
  })
}

const wodorSlupek = variants(3, v => {
  const s = new Shape()
  plaster(s, 1)
  const z = -0.08
  s.cylinder(0, 0.006, z, 0.2, 0.04, '#d6e4ec', {sides: 10, r2: 0.17, top: '#eaf4f9'})
  neon(s, q => q.cylinder(0, 0.046, z, 0.15, 0.012, WODOR.blekit, {sides: 10}))
  // Kapsuła, która wygląda, jakby miała wystartować
  s.as({gloss: 0.9, season: 'czysty'}, q => {
    q.lathe(
      0,
      0.058,
      z,
      [
        [0.07, 0],
        [0.115, 0.09],
        [0.125, 0.2]
      ],
      [WODOR.biel, '#e2f0f7'],
      10
    )
    q.lathe(
      0,
      0.33,
      z,
      [
        [0.125, 0],
        [0.115, 0.12],
        [0.075, 0.21],
        [0, 0.25]
      ],
      ['#f7fcfe', WODOR.biel, '#dcecf5'],
      10
    )
  })
  neon(s, q => q.cylinder(0, 0.258, z, 0.116, 0.072, WODOR.blekit, {sides: 10}))
  s.as({gloss: 0.8, season: 'czysty'}, q => {
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + 0.3
      q.box(Math.cos(a) * 0.122, 0.255, z + Math.sin(a) * 0.122, 0.018, 0.078, 0.018, WODOR.biel)
    }
  })
  neon(s, q => q.ico(0, 0.62, z, 0.03, '#b9f0ff', {seed: 1}))
  s.cylinder(0, 0.575, z, 0.006, 0.03, T.stal, {sides: 4})
  sign(s, wall(0, z + 0.107, 0), 'H2', 0, 0.42, 0.06, null, WODOR.ciemny, {neon: 0.1})
  // Pistolet oszroniony, trzymać w rękawicy
  s.box(0.14, 0.2, z + 0.02, 0.05, 0.05, 0.06, WODOR.ciemny, {bottom: true})
  s.barrel(0.17, 0.24, z + 0.08, 0.02, 0.1, '#e6f6fc', {along: 'z', sides: 6, cap: WODOR.blekit})
  kabel(
    s,
    [
      [0.1, 0.12, z + 0.05],
      [0.19, 0.04, z + 0.13],
      [0.27, 0.05, z + 0.12],
      [0.24, 0.17, z + 0.06],
      [0.17, 0.22, z + 0.05]
    ],
    '#8fd0ea',
    0.012
  )
  s.as({season: 'czysty', gloss: 0.4}, q => {
    for (const [x, d, r] of [
      [0.24, 0.14, 0.05],
      [0.31, 0.06, 0.03],
      [0.17, 0.2, 0.026]
    ] as const)
      q.ico(x, 0.012, d, r, ['#f4fbff', '#dff2fb'], {squash: 0.4, seed: Math.round(x * 90), flat: 0})
  })
  if (v === 0) figure(s, -0.33, 0.1, 0.32, WODOR.biel, {head: '#bfe6f5'})
  if (v === 1) {
    s.box(-0.34, 0.006, z, 0.12, 0.3, 0.1, WODOR.biel, {taper: 0.92})
    neon(s, q => plate(q, wall(-0.34, z + 0.048, 0), 0, 0.17, 0.08, 0.08, '#8fe4ff', 0.004), 0.8)
  }
  if (v === 2) {
    // Kaczka lubi to, co leci z rury
    s.as({gloss: 0.9}, q => q.cylinder(-0.33, 0.012, 0.18, 0.1, 0.004, '#7fd0e8', {sides: 8}))
    s.as({season: 'czysty'}, q =>
      q
        .ico(-0.33, 0.045, 0.18, 0.034, '#f5cf3a', {squash: 0.8, seed: 2})
        .ico(-0.305, 0.085, 0.18, 0.02, '#f5cf3a', {seed: 3})
        .box(-0.28, 0.076, 0.18, 0.02, 0.01, 0.016, '#e8702a', {bottom: true})
    )
  }
  return shine(s, 0, 0, 1.05, '#8fe0ff', 1)
})

const wodorKule = variants(3, v => {
  const s = new Shape()
  plaster(s, 2)
  const kula = (x: number, z: number, r: number, y: number): void => {
    const h = y + r
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + 0.4
      const [c, n] = [Math.cos(a), Math.sin(a)]
      s.tube(
        [
          [x + c * r * 0.95, 0, z + n * r * 0.95],
          [x + c * r * 0.9, h, z + n * r * 0.9]
        ],
        0.017,
        '#9fb4c0',
        {sides: 5, caps: false}
      )
    }
    s.as({gloss: 0.8, season: 'zwykly'}, q => q.ico(x, h, z, r, [WODOR.biel, '#e4f1f8', '#f6fbfe'], {detail: 1}))
    // Pas świetlny wokół równika
    neon(
      s,
      q => {
        const n = 14
        const p = (i: number, y0: number): Vec => {
          const a = (i / n) * Math.PI * 2
          return [x + Math.cos(a) * (r + 0.008), y0, z - Math.sin(a) * (r + 0.008)]
        }
        for (let i = 0; i < n; i++) q.quad(p(i, h - 0.016), p(i + 1, h - 0.016), p(i + 1, h + 0.016), p(i, h + 0.016), WODOR.blekit)
      },
      0.9
    )
    s.cylinder(x, h + r - 0.01, z, 0.05, 0.04, '#9fb4c0', {sides: 7}).cylinder(x, h + r + 0.03, z, 0.016, 0.07, '#c4d3dc', {sides: 5})
  }
  kula(-0.42, -0.4, 0.4, 0.2)
  kula(0.46, -0.52, 0.31, 0.2)
  kula(0.34, 0.12, 0.2, 0.18)
  const rura = (points: readonly Vec[]): void => {
    s.as({gloss: 0.7}, q => q.tube(points, 0.022, '#8fb9cc', {sides: 6}))
  }
  rura([
    [-0.1, 0.58, -0.34],
    [0.06, 0.58, -0.4],
    [0.2, 0.52, -0.46]
  ])
  rura([
    [-0.42, 0.2, -0.3],
    [-0.42, 0.08, 0.1],
    [-0.42, 0.08, 0.5],
    [-0.42, 0.24, 0.56]
  ])
  rura([
    [0.34, 0.2, 0.2],
    [0.3, 0.08, 0.36],
    [0.1, 0.08, 0.52],
    [0.02, 0.24, 0.56]
  ])
  // Schodki na największą kulę i tabliczka, której nikt nie czyta
  for (let i = 0; i < 7; i++) s.box(-0.86 + i * 0.012, 0.08 + i * 0.09, -0.36 + i * 0.012, 0.1, 0.014, 0.12, '#c4d3dc', {bottom: true})
  for (const z of [-0.43, -0.28])
    s.tube(
      [
        [-0.91, 0, z],
        [-0.83, 0.76, z + 0.07]
      ],
      0.007,
      '#9fb4c0',
      {sides: 3, caps: false}
    )
  // Dwa stanowiska z przodu
  for (const [i, x] of [-0.42, 0.02].entries()) {
    s.as({gloss: 0.8, season: 'czysty'}, q => {
      q.bevel(x, 0.006, 0.62, 0.2, 0.42, 0.14, WODOR.biel, {r: 0.05})
      q.box(x, 0.25, 0.692, 0.12, 0.1, 0.006, '#17384c')
    })
    neon(s, q => {
      q.box(x, 0.1, 0.692, 0.14, 0.018, 0.006, WODOR.blekit)
      q.box(x, 0.4, 0.692, 0.1, 0.01, 0.006, WODOR.blekit)
    })
    sign(s, wall(x, 0.695, 0), i ? '700' : 'H2', 0, 0.3, 0.05, null, '#9feaff', {neon: 1})
    kabel(
      s,
      [
        [x + 0.1, 0.32, 0.64],
        [x + 0.17, 0.12, 0.7],
        [x + 0.2, 0.05, 0.74],
        [x + 0.16, 0.16, 0.72],
        [x + 0.1, 0.22, 0.68]
      ],
      '#8fd0ea',
      0.012
    )
  }
  // Płomyk na kominku pokazuje, że wodór się nie nudzi
  s.cylinder(0.84, 0, 0.1, 0.03, 0.9, '#c4d3dc', {sides: 6, r2: 0.022}).cylinder(0.84, 0.88, 0.1, 0.034, 0.03, '#8fb9cc', {sides: 6})
  neon(s, q => q.cylinder(0.84, 0.91, 0.1, 0.024, 0.1, '#7fc8ff', {sides: 5, r2: 0}))
  s.box(0.6, 0.006, 0.66, 0.36, 0.2, 0.24, '#d6e4ec', {top: '#eaf4f9'})
  neon(s, q => plate(q, wall(0.6, 0.78, 0), 0, 0.13, 0.3, 0.02, WODOR.blekit, 0.003), 0.8)
  letters(s, wall(0.6, 0.78, 0), 'NIE TOCZYĆ', 0, 0.075, 0.042, WODOR.ciemny, {out: 0.005})
  if (v === 1) figure(s, 0.28, 0.72, 0.33, '#f0a030', {head: '#f2f6f8'})
  if (v === 2)
    for (const x of [-0.8, -0.7, 0.9])
      s.cylinder(x, 0.006, 0.7, 0.036, 0.22, '#6fb8d8', {sides: 7}).cylinder(x, 0.226, 0.7, 0.014, 0.03, T.stal, {sides: 5})
  shine(s, -0.2, 0.7, 1.4, '#8fe0ff', 1)
  return shine(s, 0, -0.4, 1.5, '#a8e6ff', 0.7)
})

const wiataChmura = variants(3, v => {
  const s = new Shape()
  plaster(s, 2)
  // Cztery napompowane poduszki na białej ramie
  for (const cx of [-0.5, 0.5]) {
    for (const cz of [-0.5, 0.5]) {
      const n = 4
      const h = (i: number, j: number): number => {
        const [a, b] = [Math.sin((i / n) * Math.PI), Math.sin((j / n) * Math.PI)]
        return DACH + 0.05 + Math.sqrt(a * b) * 0.17
      }
      const p = (i: number, j: number, m: number): Vec => [
        cx - 0.5 + i / n,
        m > 0 ? h(i, j) : DACH + 0.02 - (h(i, j) - DACH - 0.05) * 0.45,
        cz - 0.5 + j / n
      ]
      s.as({gloss: 0.6, season: 'zwykly'}, q => {
        for (let i = 0; i < n; i++)
          for (let j = 0; j < n; j++) {
            q.quad(p(i, j + 1, 1), p(i + 1, j + 1, 1), p(i + 1, j, 1), p(i, j, 1), (i + j) % 2 ? '#e6f5fc' : '#d6eefa')
          }
      })
      neon(
        s,
        q => {
          for (let i = 0; i < n; i++)
            for (let j = 0; j < n; j++)
              q.quad(p(i, j, -1), p(i + 1, j, -1), p(i + 1, j + 1, -1), p(i, j + 1, -1), (i + j) % 2 ? '#bfeaff' : '#a8e0fb')
        },
        0.3
      )
    }
  }
  for (const side of [0, 1, 2, 3] as const) {
    const w = wallOf(0, 0, 2, 2, side, DACH)
    plate(s, w, 0, 0, 2, 0.05, '#f4fafd', 0)
    neon(s, q => plate(q, w, 0, 0.016, 2, 0.014, WODOR.blekit, 0.003))
  }
  // Noga jak kielich
  s.as({gloss: 0.8}, q =>
    q.lathe(
      0,
      0,
      0,
      [
        [0.13, 0],
        [0.05, 0.12],
        [0.036, 0.4],
        [0.07, 0.66],
        [0.26, DACH]
      ],
      ['#dcebf2', '#f4fafd', '#f4fafd', '#e6f3f9'],
      8
    )
  )
  neon(s, q => q.cylinder(0, 0.36, 0, 0.044, 0.05, WODOR.blekit, {sides: 8}))
  if (v) naDachu(s, 0, v === 1 ? 0.0 : -0.02, 0.02)
  return shine(s, 0, 0, 1.9, '#a8e6ff', 1)
})

// --- Reszta stacji ---

const pylon = variants(3, v => {
  const s = new Shape()
  plyta(s, 1, '#6b6e77')
  s.as({season: 'trawa'}, q => q.bevel(0, 0, 0, 0.86, 0.05, 0.5, '#7fae45', {r: 0.02}))
  s.bevel(0, 0.04, 0, 0.46, 0.05, 0.2, '#c9c5ba', {r: 0.015})
  const [w, d] = [0.42, 0.11]
  const rows = [
    ['PB95', nth(['7.99', '8.15', '7.69'], v), '#2f8a5c'],
    ['ON', nth(['8.49', '7.95', '8.88'], v), '#26282f'],
    ['PRĄD', nth(['2.40', '1.99', '2.79'], v), '#46b87a'],
    ['H2', nth(['69', '72', '66'], v), '#3f9fc4']
  ] as const
  s.as({gloss: 0.5}, q => {
    for (const m of [1, -1]) q.box(m * (w / 2 - 0.02), 0.08, 0, 0.05, 1.3, d, '#e4e2da')
    q.box(0, 0.36, 0, w - 0.05, 0.92, d * 0.86, '#2f323b')
    q.bevel(0, 1.28, 0, w + 0.06, 0.26, d + 0.05, BENZYNA.pas, {r: 0.03, bottom: true})
  })
  for (const side of [0, 2] as const) {
    const f = wallOf(0, 0, w, d * 0.86, side)
    rows.forEach(([name, price, color], i) => {
      const y = 1.06 - i * 0.215
      s.as({season: 'czysty'}, q => plate(q, f, -0.09, y, 0.17, 0.18, color, 0.004))
      s.as({season: 'czysty'}, q => plate(q, f, 0.095, y, 0.17, 0.18, '#16181d', 0.004))
      sign(s, f, name, -0.09, y + 0.09, name.length > 3 ? 0.045 : 0.07, null, '#fdf8ea', {neon: 0.7})
      sign(s, f, price, 0.095, y + 0.09, 0.055, null, '#ffb84a', {neon: 1})
    })
    const top = wallOf(0, 0, w + 0.06, d + 0.05, side, 1.28)
    sign(s, top, 'STACYJKA', 0, 0.16, 0.062, null, '#fff6dc', {neon: 1})
    neon(s, q => plate(q, top, 0, 0.05, 0.4, 0.022, BENZYNA.linia, 0.004))
  }
  // Kropla obraca się nad cenami i wygląda na droższą z każdym obrotem
  const drop = new Shape().as({gloss: 0.9, season: 'czysty', neon: 0.35}, q =>
    q.lathe(
      0,
      0,
      0,
      [
        [0, 0],
        [0.08, 0.05],
        [0.09, 0.11],
        [0.04, 0.2],
        [0, 0.28]
      ],
      ['#f0a020', '#ffbf3a', '#ffd25a', '#ffe08a'],
      8
    )
  )
  s.cylinder(0, 1.53, 0, 0.012, 0.06, T.stal, {sides: 5})
  spin(s, {shape: drop, x: 0, y: 1.58, z: 0, axis: 'y', spins: 14})
  flowers(s, -0.32, 0.08, 0.16, 0.16, v + 1)
  bush(s, 0.33, -0.05, 0.08, v + 3)
  if (v === 1) bush(s, 0.36, 0.14, 0.06, 9)
  return shine(s, 0, 0.25, 1.4, '#ffd9a0', 0.9)
})

const kiosk = variants(3, (v, random) => {
  const s = new Shape()
  const a = nth(['#d13a2c', '#2f8a5c', '#e08a2a'], v)
  plyta(s, 1, BENZYNA.plyta)
  paving(s, 0, 0.32, 0.98, 0.34, 0.17, '#c9c5ba', 1)
  const [z, w, d, h] = [-0.13, 0.84, 0.54, 0.5]
  shell(s, 0, 0, z, w, h, d, '#f2eee4')
  const f = wallOf(0, z, w, d, 0)
  shopfront(s, f, -0.1, 0, 0.54, 0.36, a, {goods: ['#cf3a2e', '#f0bf2a', '#2f78b0', '#7fb347', '#f2eee4']})
  door(s, f, 0.29, a, {wide: 0.19, h: 0.4, step: false})
  awning(s, f, -0.1, 0.44, 0.58, a, T.biel, 0.13, 6)
  flatRoof(s, 0, h, z, w, d, a, {h: 0.06})
  for (const side of [1, 3] as const) {
    const q = wallOf(0, z, w, d, side)
    glass(s, g => plate(g, q, 0, 0.18, 0.26, 0.17, '#86aebd', 0.006, 1))
    slab(s, q, 0, 0.36, 0.32, 0.03, 0.05, a)
  }
  // Hot dog wielkości kajaka, w okularach przeciwsłonecznych
  const y = h + 0.06
  const dog = new Shape()
  dog.as({season: 'odsniezany'}, q => {
    q.bevel(0, 0, 0.062, 0.6, 0.12, 0.1, '#d89a52', {r: 0.045, bottom: true, top: '#e6b673'})
    q.bevel(0, 0, -0.062, 0.6, 0.12, 0.1, '#d89a52', {r: 0.045, bottom: true, top: '#e6b673'})
    q.bevel(0, 0.05, 0, 0.74, 0.12, 0.105, '#b5452f', {r: 0.045, bottom: true, top: '#c95a40'})
    for (let i = 0; i < 8; i++) q.box(-0.29 + i * 0.075, 0.165, i % 2 ? 0.02 : -0.02, 0.07, 0.016, 0.022, '#f2c12c')
    for (const m of [-1, 1]) q.box(0.32, 0.1, m * 0.034, 0.1, 0.05, 0.05, '#16181d', {bottom: true})
  })
  for (const x of [-0.18, 0.18]) s.box(x, y - 0.05, z, 0.03, 0.1, 0.03, T.stal)
  s.add(dog, 0, y + 0.045, z, 0.28)
  sign(s, wall(0, z + d / 2 + 0.012, 0), 'HOT DOGI', 0, h + 0.022, 0.05, a, '#fff6dc', {neon: 1, wide: w, pad: 0.012, deep: 0.02})
  // To, po co naprawdę się tu zatrzymujesz: kanistry, butle i jeden powerbank
  const x = 0.36
  s.box(-0.4, 0.012, 0.24, 0.12, 0.2, 0.13, '#8d959c', {top: '#aab2b6'})
  for (let i = 0; i < 3; i++) {
    s.cylinder(-0.44 + i * 0.04, 0.03 + (i % 2) * 0.09, 0.31, 0.018, 0.08, nth(['#3f7fb5', '#e08a2a', '#6fb8d8'], i), {sides: 6})
  }
  s.box(x + 0.04, 0.012, 0.24, 0.1, 0.12, 0.05, '#cf3a2e').box(x + 0.04, 0.132, 0.24, 0.05, 0.02, 0.02, T.czern, {bottom: true})
  s.box(x + 0.04, 0.012, 0.32, 0.1, 0.12, 0.05, '#3f7f5a').box(x + 0.04, 0.132, 0.32, 0.05, 0.02, 0.02, T.czern, {bottom: true})
  if (random() < 0.7) figure(s, -0.12, 0.34, 0.32, nth(['#6fa53c', '#2f78b0', '#a8629c'], v))
  bin(s, 0.12, 0.3)
  return shine(s, 0, 0.3, 1.2, '#ffd9a0', 1)
})

/** Szczotka myjni: stojący wałek z frędzli, w kolorach, których nie ma żadne auto */
function szczotka(q: Shape, x: number, y: number, z: number, r: number, h: number, colors: readonly [string, string]): void {
  const n = 9
  const at = (i: number, k: number, py: number): Vec => [
    x + Math.cos((i / (n * 2)) * Math.PI * 2) * r * k,
    y + py,
    z - Math.sin((i / (n * 2)) * Math.PI * 2) * r * k
  ]
  for (let i = 0; i < n * 2; i++) {
    const [a, b] = i % 2 ? [1, 0.72] : [0.72, 1]
    const c = colors[i % 4 < 2 ? 0 : 1]
    q.quad(at(i, a, 0), at(i + 1, b, 0), at(i + 1, b, h), at(i, a, h), c)
    q.tri(at(i, a, h), at(i + 1, b, h), [x, y + h - 0.03, z], shade(c, 0.8))
  }
}

const myjniaZetony = variants(3, v => {
  const s = new Shape()
  const [a, b] = nth(
    [
      ['#2f9fd0', '#f0503a'],
      ['#e0588a', '#f7d23a'],
      ['#3fae7a', '#f28a2c']
    ] as const,
    v
  )
  plyta(s, 1, '#7a8088')
  patch(s, 0, 0, 0.72, 1, '#93b6c4', 1)
  s.as({gloss: 0.9}, q => patch(q, 0, 0, 0.1, 1, '#4d565e', 2))
  // Dwa słupy ze szczotkami i trzecia szczotka na belce: auto przejeżdża między nimi wzdłuż osi Z
  for (const m of [-1, 1]) {
    s.box(m * 0.46, 0, 0, 0.07, 1.02, 0.16, '#f2f5f5')
    s.box(m * 0.46, 0, 0, 0.08, 0.1, 0.4, '#c9ced1', {top: '#dfe3e4'})
    s.box(m * 0.385, 0.1, 0, 0.12, 0.03, 0.05, T.stal, {bottom: true}).box(m * 0.385, 0.77, 0, 0.12, 0.03, 0.05, T.stal, {bottom: true})
    s.as({season: 'czysty'}, q => szczotka(q, m * 0.395, 0.12, 0, 0.085, 0.66, [a, b]))
  }
  const y = 0.9
  const walek = new Shape().look({season: 'czysty'})
  szczotka(walek, 0, 0, 0, 0.1, 0.78, [b, a])
  s.add(turned(walek, 0, 0, Math.PI / 2), 0.39, y + 0.02, 0)
  s.box(0, 1.02, 0, 1, 0.09, 0.22, a, {bottom: true, top: '#dfe3e4'})
  for (const side of [0, 2] as const) sign(s, wallOf(0, 0, 1, 0.22, side, 1.02), 'SZCZOTKI', 0, 0.045, 0.06, null, '#fbfdfd', {neon: 1})
  // Automat na żetony: jeden zawsze się zacina
  s.box(0.42, 0.012, 0.36, 0.12, 0.32, 0.1, '#f2f5f5', {top: a})
  const automat = wall(0.42, 0.41, 0)
  neon(s, q => plate(q, automat, 0, 0.24, 0.07, 0.04, '#ffd25a', 0.003), 0.9)
  plate(s, automat, 0, 0.13, 0.04, 0.05, '#33343c', 0.003)
  s.as({gloss: 0.8, season: 'odsniezany'}, q => q.barrel(0.42, 0.4, 0.36, 0.07, 0.03, '#f3bb34', {along: 'z', sides: 12, cap: '#ffd86a'}))
  s.as({season: 'czysty', gloss: 0.3}, q => {
    for (const [i, [x, z]] of (
      [
        [-0.24, 0.3],
        [0.12, 0.36],
        [-0.1, 0.42],
        [0.24, -0.3],
        [-0.28, -0.36],
        [0.05, -0.2],
        [0.2, 0.14],
        [-0.18, 0.1]
      ] as const
    ).entries())
      q.ico(x, 0.012, z, 0.04 + ((i + v) % 3) * 0.014, '#fbfdfd', {seed: i + v, squash: 0.6, flat: 0})
    for (const [x, u, z, r] of [
      [0.2, 1.18, 0.02, 0.06],
      [0.3, 1.25, -0.02, 0.035],
      [-0.26, 1.16, 0.04, 0.045]
    ] as const)
      q.ico(x, u, z, r, ['#dff4fb', '#f4fcff'], {detail: 1})
  })
  return shine(s, 0, 0, 1.1, '#d8f6ff', 0.9)
})

const kompresor = variants(3, v => {
  const s = new Shape()
  plyta(s, 1, BENZYNA.plyta)
  patch(s, 0, 0.12, 0.9, 0.6, '#5d606a', 1)
  s.as({season: 'odsniezany'}, q => q.bevel(0, 0, -0.26, 0.9, 0.04, 0.26, '#c9c5ba', {r: 0.012, edge: '#f0bf2a'}))
  // Kompresor z manometrem jak budzik
  const x = -0.24
  s.as({gloss: 0.5}, q => {
    q.bevel(x, 0.04, -0.27, 0.17, 0.34, 0.13, '#2f78b0', {r: 0.02})
    q.barrel(x, 0.45, -0.27, 0.075, 0.06, '#f2eee4', {along: 'z', sides: 12, cap: '#fffaf0'})
  })
  s.as({season: 'czysty'}, () => {
    const z = -0.237
    s.tri([x - 0.006, 0.44, z], [x + 0.006, 0.445, z], [x + 0.045, 0.495, z], '#d8322a')
    for (let i = 0; i < 6; i++) {
      const t = -2.1 + (i / 5) * 4.2
      plate(s, wall(x, z - 0.003, 0), Math.sin(t) * 0.058, 0.447 + Math.cos(t) * 0.058, 0.008, 0.012, T.czern, 0.001)
    }
  })
  sign(s, wall(x, -0.205, 0), 'PSSST', 0, 0.28, 0.034, null, '#f2eee4', {neon: 0.5})
  kabel(
    s,
    [
      [x + 0.08, 0.2, -0.24],
      [x + 0.14, 0.06, -0.14],
      [x + 0.08, 0.02, 0.0],
      [x - 0.06, 0.02, 0.04],
      [x - 0.1, 0.02, -0.06],
      [x + 0.02, 0.022, -0.1],
      [x + 0.12, 0.022, 0.05]
    ],
    '#f0bf2a',
    0.01
  )
  // Odkurzacz: beczka, która zjadła już trzy kolczyki
  s.as({gloss: 0.6}, q => {
    q.cylinder(0.14, 0.04, -0.27, 0.09, 0.26, '#cf3a2e', {sides: 10})
    q.cylinder(0.14, 0.3, -0.27, 0.094, 0.04, '#c9ced6', {sides: 10})
    q.cylinder(0.14, 0.34, -0.27, 0.08, 0.06, '#2a2b33', {sides: 10, r2: 0.05})
  })
  kabel(
    s,
    [
      [0.2, 0.24, -0.2],
      [0.28, 0.4, -0.12],
      [0.34, 0.2, -0.04],
      [0.3, 0.03, 0.06],
      [0.18, 0.03, 0.08]
    ],
    '#3a3d46',
    0.016
  )
  s.box(0.14, 0.02, 0.085, 0.07, 0.02, 0.03, T.czern, {bottom: true})
  // Opony: letnie, zimowe i ta trzecia
  const stos = v === 1 ? 2 : 3
  for (let i = 0; i < stos; i++) {
    const at = 0.04 + i * 0.045
    s.cylinder(0.36, at, -0.27, 0.07, 0.042, '#24252c', {sides: 10, top: '#3a3c45'})
  }
  if (v === 1) s.ico(0.36, 0.17, -0.27, 0.06, '#6fa544', {seed: 2, jag: 0.15}).ico(0.37, 0.22, -0.25, 0.026, '#e98fa8', {seed: 3})
  if (v === 2) figure(s, 0.02, 0.18, 0.32, '#e5822c')
  s.box(-0.42, 0.04, -0.27, 0.02, 0.5, 0.02, T.stal).box(-0.42, 0.42, -0.255, 0.13, 0.13, 0.012, '#f2eee4')
  letters(s, wall(-0.42, -0.248, 0), '0 ZŁ', 0, 0.485, 0.045, '#2f78b0', {out: 0.004})
  neon(s, q => q.box(-0.42, 0.54, -0.25, 0.09, 0.02, 0.05, '#ffe2a8', {bottom: true}), 0.9)
  return shine(s, -0.1, 0, 0.9, '#ffe2b0', 0.6)
})

/** Dystrybutory, ładowarki, wodór. Klucz to id z katalogu; front patrzy w +Z, środek kwadratu leży w (0, 0). */
export const MODELE_PALIWA: Record<string, (seed: number) => Shape> = {
  'dystrybutor-prl': dystrybutorPrl,
  dystrybutor,
  'szybki-slupek': szybkiSlupek,
  gniazdko,
  'slupek-miejski': slupekMiejski,
  superladowajka,
  megapasek,
  'wodor-slupek': wodorSlupek,
  'wodor-kule': wodorKule,
  'wiata-1': wiata(1),
  'wiata-2': wiata(2),
  'wiata-3': wiata(3),
  'wiata-solarna': wiataSolarna,
  'wiata-chmura': wiataChmura,
  pylon,
  'kiosk-stacja': kiosk,
  'myjnia-zetony': myjniaZetony,
  kompresor
}
