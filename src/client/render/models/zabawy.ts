import {Shape, shade, type Vec} from '../kit.ts'
import {ball} from './bits.ts'
import {beam, disc, stick, turned} from './tools.ts'

/** Rekwizyty zabaw i wydarzeń: festyn, wyścig, wędka, śnieżki, gołębie, kometa */

const nowy = (gloss = 0): Shape => new Shape().look({season: 'czysty', gloss})

const KOLORY = ['#e2543c', '#ffc83d', '#45a772', '#45a7d8', '#ef8a3a', '#b06cc8'] as const
/** Mocne barwy, bo poświata sama rozjaśnia je do pasteli */
export const FAJERWERKI = ['#ff2412', '#ffa000', '#12d850', '#1478ff', '#ff28a8', '#ffd23c'] as const

// --- Rzuty ---

export const snowball = (): Shape => nowy().ico(0, 0, 0, 0.13, ['#ffffff', '#eaf2fb', '#dbe8f6'], {jag: 0.12, seed: 3})

export function tomato(): Shape {
  const s = nowy(0.6).ico(0, 0, 0, 0.13, ['#e23a2a', '#d02c20', '#f04a34'], {squash: 0.86, seed: 5})
  s.look({gloss: 0})
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2
    beam(s, [0, 0.1, 0], [Math.cos(a) * 0.1, 0.09, Math.sin(a) * 0.1], 0.04, 0.02, '#4f9a3a', {tip: 0})
  }
  return s
}

/** Plama po trafieniu: płaska gwiazda na ziemi */
export function splat(): Shape {
  const s = nowy(0.3)
  const n = 9
  const at = (i: number): Vec => {
    const a = (i / (n * 2)) * Math.PI * 2
    const r = i % 2 ? 0.16 : 0.3 + ((i * 37) % 11) / 60
    return [Math.cos(a) * r, 0, -Math.sin(a) * r]
  }
  for (let i = 0; i < n * 2; i++) s.tri([0, 0.03, 0], at(i), at(i + 1), i % 2 ? '#ffffff' : '#e8e8e8')
  return s
}

// --- Woda ---

/** Kółko na wodzie, promień 1 */
export function ripple(): Shape {
  const s = nowy(0.5)
  const n = 12
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2
    const b = ((i + 1) / n) * Math.PI * 2
    const at = (t: number, r: number): Vec => [Math.cos(t) * r, 0, -Math.sin(t) * r]
    s.quad(at(a, 0.91), at(a, 1), at(b, 1), at(b, 0.91), '#ffffff')
  }
  return s
}

/** Przerębel: ciemna woda w wianku z kawałków lodu */
export function iceHole(): Shape {
  const s = nowy(0.6)
  disc(s, 0, 0.012, 0, 0.34, '#1d3f5e', 8)
  disc(s, 0.03, 0.016, -0.02, 0.24, '#28577c', 7)
  s.look({gloss: 0.3})
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2
    const r = 0.37 + (i % 3) * 0.02
    s.box(Math.cos(a) * r, 0, Math.sin(a) * r, 0.15 + (i % 2) * 0.05, 0.06 + (i % 3) * 0.035, 0.12, i % 2 ? '#d9ecf8' : '#f4fafe', {
      taper: 0.6
    })
  }
  return s
}

/** Wykrzyknik nad spławikiem */
export function alarm(): Shape {
  const s = new Shape().look({season: 'czysty', neon: 0.85})
  s.lathe(
    0,
    0.2,
    0,
    [
      [0.05, 0],
      [0.11, 0.36],
      [0, 0.42]
    ],
    ['#ffb52e', '#ffd24a'],
    6
  )
  return s.ico(0, 0.08, 0, 0.075, '#ffd24a')
}

// --- Cele i wyścigi ---

/** Pinezka nad miejscem, do którego trzeba dotrzeć. Ostrzem w zero. */
export function pin(): Shape {
  const s = new Shape().look({season: 'czysty', neon: 0.45})
  s.lathe(
    0,
    0,
    0,
    [
      [0, 0],
      [0.3, 0.52],
      [0.34, 0.74],
      [0.22, 0.98],
      [0, 1.06]
    ],
    ['#d8322a', '#e8483a', '#f25d48', '#ff7a62'],
    8
  )
  return s.look({neon: 0.8}).ico(0, 0.7, 0, 0.2, '#fff6dc')
}

/** Strzałka na ziemi przy nogach, ostrzem w +X */
export function arrow(): Shape {
  const s = new Shape().look({season: 'czysty', neon: 0.55})
  return s.prism(
    [
      [0.34, 0],
      [-0.12, -0.24],
      [-0.02, 0],
      [-0.12, 0.24]
    ],
    0,
    0.06,
    '#e09a1c',
    {top: '#ffd24a', bottom: true}
  )
}

/** Brama startu albo mety; przejście wzdłuż X */
export function gate(finish: boolean): Shape {
  const s = nowy()
  const a = finish ? '#24272f' : '#45a772'
  for (const z of [-0.95, 0.95]) {
    s.bevel(0, 0, z, 0.34, 0.12, 0.34, '#8a5f3c', {r: 0.04})
    for (let i = 0; i < 5; i++) s.box(0, 0.12 + i * 0.32, z, 0.12, 0.32, 0.12, i % 2 ? '#fbf3df' : a)
    ball(s, 0, 1.72, z, 0.1, '#ffc83d')
  }
  const n = 10
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < 2; j++) {
      const z = -0.86 + ((i + 0.5) / n) * 1.72
      const sag = Math.sin(((i + 0.5) / n) * Math.PI) * -0.07
      s.box(0, 1.3 + j * 0.17 + sag, z, 0.05, 0.175, 1.72 / n, (i + j) % 2 ? '#fbf3df' : a, {bottom: true})
    }
  }
  return s
}

// --- Gołębie ---

/** Gołąb przodem do +X */
export function pigeon(): Shape {
  const s = nowy()
  const szary = '#8f9bb0'
  s.lathe(
    0,
    0.09,
    0,
    [
      [0.03, 0],
      [0.1, 0.06],
      [0.085, 0.14],
      [0, 0.18]
    ],
    [shade(szary, 0.86), szary, shade(szary, 1.1)],
    7
  )
  beam(s, [-0.05, 0.18, 0], [-0.24, 0.13, 0], 0.09, 0.03, '#6f7a90', {tip: 1.2, caps: true})
  beam(s, [0.05, 0.2, 0], [0.1, 0.32, 0], 0.075, 0.075, '#5fa088', {tip: 0.8})
  s.ico(0.115, 0.345, 0, 0.055, '#7c879e')
  beam(s, [0.15, 0.345, 0], [0.22, 0.33, 0], 0.03, 0.025, '#e8a23a', {tip: 0.2})
  for (const z of [-0.05, 0.05]) {
    s.box(0.135, 0.355, z * 0.95, 0.02, 0.02, 0.012, '#24272f')
    s.box(-0.02, 0.13, z * 1.9, 0.18, 0.1, 0.03, '#a9b4c6', {taper: 0.75})
    stick(s, [0.01, 0, z * 0.7], [0, 0.1, z * 0.7], 0.012, '#e07a4a')
  }
  return s
}

/** Transparent strajkujących: kromka w czerwonym kole, bo pisać nie umieją */
export function placard(): Shape {
  const s = nowy()
  for (const z of [-0.4, 0.4]) stick(s, [0, 0, z], [0, 0.95, z], 0.022, '#8a5f3c')
  s.box(0, 0.5, 0, 0.04, 0.5, 0.95, '#fbf3df', {bottom: true})
  for (const k of [1, -1]) {
    s.bevel(k * 0.03, 0.6, 0, 0.03, 0.26, 0.3, '#d9a05a', {r: 0.012, bottom: true})
    s.box(k * 0.036, 0.63, 0, 0.03, 0.18, 0.22, '#f7deae', {bottom: true})
    for (const [y, z] of [
      [0.56, -0.33],
      [0.86, -0.33],
      [0.56, 0.33],
      [0.86, 0.33]
    ] as const)
      s.box(k * 0.026, y, z, 0.02, 0.05, 0.12, '#d8322a', {bottom: true})
  }
  return s
}

// --- Festyn ---

/** Stoisko z daszkiem w pasy. `kind`: 0 balony, 1 kiełbasa z grilla, 2 wata cukrowa, 3 loteria z misiami */
export function stall(kind: number): Shape {
  const s = nowy()
  const a = KOLORY[kind % KOLORY.length]!
  const w = 0.92
  s.bevel(0, 0, 0.18, w, 0.4, 0.3, '#a8713f', {r: 0.02, top: '#d9a566'})
  for (let i = 0; i < 4; i++) s.box(-w / 2 + (i + 0.5) * (w / 4), 0.04, 0.336, w / 4 - 0.02, 0.33, 0.012, i % 2 ? '#fbf3df' : a)
  for (const x of [-w / 2 + 0.04, w / 2 - 0.04])
    for (const z of [-0.32, 0.3]) stick(s, [x, 0, z], [x, z < 0 ? 1.2 : 1, z], 0.024, '#fbf3df')
  const n = 6
  for (let i = 0; i < n; i++) {
    const l = -w / 2 - 0.05 + (i / n) * (w + 0.1)
    const r = l + (w + 0.1) / n
    const c = i % 2 ? '#fbf3df' : a
    const tyl: number[] = [1.24, -0.4]
    const przod: number[] = [0.98, 0.44]
    s.quad([l, przod[0]!, przod[1]!], [r, przod[0]!, przod[1]!], [r, tyl[0]!, tyl[1]!], [l, tyl[0]!, tyl[1]!], c)
    s.quad(
      [l, tyl[0]! - 0.02, tyl[1]!],
      [r, tyl[0]! - 0.02, tyl[1]!],
      [r, przod[0]! - 0.02, przod[1]!],
      [l, przod[0]! - 0.02, przod[1]!],
      shade(c, 0.66)
    )
    // Falbanka z przodu
    s.tri([l, 0.98, 0.44], [(l + r) / 2, 0.86, 0.45], [r, 0.98, 0.44], shade(c, 0.94))
  }
  s.as({neon: 0.9}, q => {
    for (let i = 0; i < 5; i++) q.ico(-w / 2 + (i + 0.5) * (w / 5), 0.9, 0.42, 0.028, '#ffe08a')
  })
  if (kind === 0) {
    for (let i = 0; i < 7; i++) {
      const x = 0.24 + Math.cos(i * 2.4) * 0.17
      const z = -0.05 + Math.sin(i * 2.4) * 0.17
      const y = 1.38 + (i % 3) * 0.14
      stick(s, [0.24, 0.5, -0.05], [x, y, z], 0.006, '#fbf3df')
      s.as({gloss: 0.7}, q => ball(q, x, y, z, 0.12, KOLORY[i % 6]!))
    }
  } else if (kind === 1) {
    s.box(0, 0.4, 0.14, 0.5, 0.06, 0.2, '#3a4152', {top: '#22252e'})
    for (let i = 0; i < 4; i++) beam(s, [-0.17 + i * 0.11, 0.48, 0.06], [-0.17 + i * 0.11, 0.48, 0.21], 0.05, 0.05, '#b5502c', {caps: true})
    s.as({neon: 0.8}, q => q.box(0, 0.455, 0.14, 0.44, 0.008, 0.15, '#ff7a2e'))
  } else if (kind === 2) {
    for (const [x, c] of [
      [-0.24, '#ffb3d1'],
      [0, '#bfe3ff'],
      [0.24, '#ffb3d1']
    ] as const) {
      stick(s, [x, 0.4, 0.16], [x, 0.6, 0.16], 0.014, '#fbf3df')
      s.ico(x, 0.7, 0.16, 0.12, [c, shade(c, 1.06), shade(c, 0.94)], {jag: 0.16, seed: 4, squash: 1.15})
    }
  } else {
    for (const [x, c] of [
      [-0.26, '#a8713f'],
      [0, '#d9a566'],
      [0.26, '#8f9bb0']
    ] as const) {
      ball(s, x, 0.4, 0.14, 0.1, c)
      ball(s, x, 0.56, 0.15, 0.075, c)
      for (const d of [-0.055, 0.055]) s.ico(x + d, 0.71, 0.15, 0.03, shade(c, 0.8))
      s.box(x, 0.6, 0.225, 0.03, 0.02, 0.014, '#24272f')
    }
  }
  return s
}

/** Podest karuzeli i jej słup */
export function carouselBase(): Shape {
  const s = nowy()
  s.lathe(
    0,
    0,
    0,
    [
      [0.98, 0],
      [0.98, 0.1],
      [0.92, 0.14],
      [0, 0.14]
    ],
    ['#c8453a', '#fbf3df', '#d9a566'],
    12
  )
  return s.cylinder(0, 0.14, 0, 0.13, 1.1, '#ffc83d', {sides: 8})
}

/** Ruchoma część karuzeli: dach w kliny i drezynki zamiast koni */
export function carouselTop(): Shape {
  const s = nowy()
  const n = 12
  const at = (i: number, r: number, y: number): Vec => [Math.cos((i / n) * Math.PI * 2) * r, y, -Math.sin((i / n) * Math.PI * 2) * r]
  for (let i = 0; i < n; i++) {
    const c = i % 2 ? '#fbf3df' : '#e2543c'
    s.tri(at(i, 1.02, 1.24), at(i + 1, 1.02, 1.24), [0, 1.72, 0], c)
    s.tri(at(i + 1, 1.02, 1.24), at(i, 1.02, 1.24), [0, 1.3, 0], shade(c, 0.7))
    s.quad(at(i, 1.03, 1.12), at(i + 1, 1.03, 1.12), at(i + 1, 1.03, 1.26), at(i, 1.03, 1.26), i % 2 ? '#e2543c' : '#ffc83d')
    s.as({neon: 0.95}, q => q.ico(...at(i, 1.05, 1.19), 0.03, '#ffe9a8'))
  }
  ball(s, 0, 1.7, 0, 0.1, '#ffc83d')
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2
    const x = Math.cos(a) * 0.68
    const z = -Math.sin(a) * 0.68
    const y = 0.32 + (i % 2) * 0.12
    stick(s, [x, 0.14, z], [x, 1.22, z], 0.018, '#ffc83d')
    const wozek = nowy().bevel(0, 0, 0, 0.34, 0.12, 0.2, KOLORY[i]!, {r: 0.03})
    wozek.box(0.14, 0.12, 0, 0.05, 0.14, 0.16, shade(KOLORY[i]!, 0.8))
    for (const u of [-0.1, 0.1]) for (const v of [-0.1, 0.1]) wozek.barrel(u, -0.01, v, 0.05, 0.03, '#3a4152', {along: 'z', sides: 6})
    s.add(wozek, x, y, z, a + Math.PI / 2)
  }
  return s
}

/** Słup z girlandą żarówek do punktu (dx, dz) */
export function garland(dx: number, dz: number, i: number): Shape {
  const s = nowy()
  for (let k = 0; k < 4; k++) s.box(0, k * 0.4, 0, 0.07, 0.4, 0.07, k % 2 ? '#fbf3df' : '#d8322a')
  ball(s, 0, 1.6, 0, 0.075, '#ffc83d')
  const n = 9
  const at = (t: number): Vec => [dx * t, 1.62 - Math.sin(t * Math.PI) * 0.36, dz * t]
  for (let k = 0; k < n; k++) {
    stick(s, at(k / n), at((k + 1) / n), 0.009, '#4d5566')
    const [x, y, z] = at((k + 0.5) / n)
    if (k % 2) s.as({neon: 1}, q => q.ico(x, y - 0.05, z, 0.045, FAJERWERKI[(k + i) % 5]!))
    else {
      const l = Math.hypot(dx, dz) || 1
      const [u, v] = [(dx / l) * 0.07, (dz / l) * 0.07]
      const c = KOLORY[(k + i) % 6]!
      s.tri([x - u, y, z - v], [x + u, y, z + v], [x, y - 0.16, z], c).tri([x + u, y, z + v], [x - u, y, z - v], [x, y - 0.16, z], c)
    }
  }
  return s
}

/** Kawałek toru wystawowego pod parowóz na zlocie */
export function showTrack(length: number): Shape {
  const s = nowy()
  s.box(0, 0, 0, length, 0.05, 0.7, '#a69a8c', {taperZ: 0.85})
  for (let x = -length / 2 + 0.12; x < length / 2; x += 0.24) s.box(x, 0.05, 0, 0.09, 0.03, 0.5, '#6b4a33')
  for (const z of [-0.155, 0.155]) s.as({gloss: 0.7}, q => q.box(0, 0.05, z, length, 0.065, 0.035, '#c3c9d2'))
  for (const x of [-length / 2, length / 2]) s.box(x, 0.05, 0, 0.1, 0.26, 0.5, '#d8322a', {top: '#fbf3df'})
  return s
}

// --- Niebo ---

/** Głowa komety, lecąca w +X */
export const comet = (): Shape =>
  new Shape()
    .look({season: 'czysty', neon: 1})
    .ico(0, 0, 0, 0.42, ['#9fe6ff', '#5cc4ff', '#d8f6ff'], {jag: 0.16, seed: 8})
    .add(
      turned(
        new Shape().look({season: 'czysty', neon: 0.55}).lathe(
          0,
          0,
          0,
          [
            [0.34, 0],
            [0.17, 1.1],
            [0, 2.9]
          ],
          ['#3aa8ff', '#1456d8'],
          6
        ),
        0,
        0,
        Math.PI / 2
      ),
      -0.1,
      0,
      0
    )

/** Jedna iskra: fajerwerk, warkocz komety */
export const ember = (): Shape => new Shape().look({season: 'czysty', neon: 1}).ico(0, 0, 0, 0.5, '#ffffff')

/** Odcinek długości 1 wzdłuż +X, do żyłek i smug */
export const segment = (): Shape => nowy().box(0.5, -0.5, 0, 1, 1, 1, '#f4f6fa', {bottom: true})
