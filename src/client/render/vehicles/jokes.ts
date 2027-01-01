import {type Shape, shade, type Vec} from '../kit.ts'
import {DACH_AUTOBUSU} from './autobusy.ts'
import type {Bryla} from './bryla.ts'
import {write} from './letters.ts'
import {has, type Part} from './livery.ts'
import {beam, circle, donut, fan, flag, frame, GOLD, RED, STEEL, WHITE} from './parts.ts'

// Żart opowiada zdanie z katalogu jednym przedmiotem na dachu, bo to dach widać z kamery najlepiej.
// `y` to wysokość dachu w osi, `x` to wolne miejsce za kabiną pierwszego członu.
type Joke = (s: Shape, x: number, y: number, p: Part) => void

/** Płaski krążek leżący na wysokości y */
function disc(s: Shape, x: number, y: number, z: number, r: number, n: number, color: string, wide = 1): void {
  fan(
    s,
    circle(r, n).map(([a, b]): Vec => [x + a * wide, y, z - b]),
    color
  )
}

/** Dwustronny trójkąt: ucho, płetwa, listek */
function leaf(s: Shape, a: Vec, b: Vec, c: Vec, front: string, back = front): void {
  s.tri(a, b, c, front).tri(a, c, b, back)
}

function ball(s: Shape, x: number, y: number, z: number, r: number, color: string, n = 6): void {
  s.lathe(
    x,
    y,
    z,
    [
      [r * 0.55, 0],
      [r, r * 0.8],
      [r * 0.6, r * 1.6],
      [0, r * 1.85]
    ],
    [color, color, shade(color, 1.18)],
    n
  )
}

/** Stożek o czubku w dowolnym miejscu: ucho, pióropusz, dziób */
function spike(s: Shape, x: number, y: number, z: number, r: number, tip: Vec, colors: readonly string[], turn = 0): void {
  const n = 5
  const ring = circle(r, n, 0, 0, turn).map(([a, b]): Vec => [x + a, y, z - b])
  for (let i = 0; i < n; i++) s.tri(ring[i]!, ring[(i + 1) % n]!, tip, colors[i % colors.length]!)
}

/** Spiczaste uszy elfa, odchylone do tyłu */
const elfEars: Joke = (s, _x, y, p) => {
  const x = p.h - 0.36
  for (const side of [1, -1]) {
    spike(
      s,
      x,
      y - 0.05,
      side * 0.15,
      0.062,
      [x - 0.17, y + 0.1, side * 0.235],
      ['#f6cba6', '#ffe3cb', '#efb98f', '#e8ab7e', '#f6cba6'],
      0.3
    )
  }
}

/** Uchwyt, za który bierze się żelazko */
const iron: Joke = (s, _x, y, p) => {
  const front = p.h - 0.5
  const rear = front - 0.42
  beam(s, [front, y - 0.03, 0], [front - 0.03, y + 0.13, 0], 0.05, '#2b2d33', 4)
  beam(s, [rear, y - 0.02, 0], [rear + 0.03, y + 0.13, 0], 0.05, '#2b2d33', 4)
  s.box((front + rear) / 2, y + 0.11, 0, front - rear + 0.02, 0.05, 0.075, '#2b2d33', {top: '#4a4e58', taper: 0.94})
  s.cylinder(rear - 0.1, y - 0.01, 0, 0.06, 0.03, RED, {sides: 7, top: WHITE})
}

const clock =
  (hour: number, minute: number): Joke =>
  (s, x, y) => {
    const f = frame([x, y + 0.11, 0], [0.55, 0.85, 0])
    beam(s, [x, y - 0.01, 0], [x, y + 0.1, 0], 0.05, '#3a3c42', 4)
    const face = circle(0.13, 10)
    const at = (a: number, b: number, c: number): Vec => [
      f.o[0] + f.r[0] * a + f.u[0] * b + f.n[0] * c,
      f.o[1] + f.r[1] * a + f.u[1] * b + f.n[1] * c,
      f.o[2] + f.r[2] * a + f.u[2] * b + f.n[2] * c
    ]
    fan(
      s,
      face.map(([a, b]) => at(a * 1.15, b * 1.15, 0)),
      '#14284b'
    )
    fan(
      s,
      face.map(([a, b]) => at(a, b, 0.006)),
      '#fffbe8',
      1
    )
    for (const [turn, l, w] of [
      [hour / 12, 0.06, 0.012],
      [minute / 60, 0.1, 0.008]
    ] as const) {
      const a = Math.PI / 2 - turn * Math.PI * 2
      const [cx, cy] = [Math.cos(a), Math.sin(a)]
      s.quad(
        at(cy * w, -cx * w, 0.012),
        at(cx * l + cy * w, cy * l - cx * w, 0.012),
        at(cx * l - cy * w, cy * l + cx * w, 0.012),
        at(-cy * w, cx * w, 0.012),
        RED
      )
    }
  }

/** Rolka papieru, która odwinęła się przez pół dachu */
const paper: Joke = (s, x, y) => {
  s.barrel(x, y + 0.07, 0, 0.08, 0.17, WHITE, {along: 'z', sides: 8, cap: '#d9b98c'})
  s.box(x - 0.24, y + 0.002, 0, 0.44, 0.008, 0.15, WHITE)
  s.quad([x - 0.46, y + 0.01, 0.075], [x - 0.46, y + 0.01, -0.075], [x - 0.52, y + 0.055, -0.075], [x - 0.52, y + 0.055, 0.075], '#ece6d6')
}

const elfHat: Joke = (s, _x, y, p) => {
  const x = p.h - 0.34
  s.cylinder(x, y - 0.03, 0, 0.13, 0.045, WHITE, {sides: 8, r2: 0.12})
  s.cylinder(x, y + 0.012, 0, 0.11, 0.1, '#1f8f5f', {sides: 7, r2: 0.055})
  const tip: Vec = [x - 0.17, y + 0.15, 0.03]
  const ring = circle(0.055, 5).map(([a, b]): Vec => [x + a, y + 0.112, -b])
  for (let i = 0; i < 5; i++) s.tri(ring[i]!, ring[(i + 1) % 5]!, tip, '#27a870')
  ball(s, tip[0], tip[1] - 0.03, tip[2], 0.024, GOLD, 5)
}

const JOKES: Readonly<Record<string, Joke>> = {
  // „Cała szkoła o siódmej rano”: tornister
  sa103(s, x, y) {
    s.box(x, y - 0.01, 0, 0.2, 0.12, 0.2, '#2f6fd0', {top: '#3f86e8', taper: 0.94})
    s.box(x + 0.045, y + 0.109, 0, 0.14, 0.012, 0.21, '#f6c915')
    s.box(x + 0.112, y + 0.03, 0, 0.03, 0.06, 0.14, '#f6c915', {top: '#ffe06a'})
    beam(s, [x - 0.06, y + 0.1, 0.06], [x - 0.1, y + 0.2, 0.08], 0.02, '#f08a1c')
  },
  // „Brzmi jak dostawczak”: paczki na bagażniku
  sa109(s, x, y) {
    s.box(x - 0.06, y - 0.01, 0, 0.44, 0.02, 0.3, STEEL)
    s.box(x + 0.06, y + 0.01, 0.03, 0.17, 0.1, 0.2, '#b9834f', {top: '#d7a46b'})
    s.box(x + 0.06, y + 0.111, 0.03, 0.03, 0.004, 0.2, '#f3e6c8')
    s.box(x - 0.15, y + 0.01, -0.02, 0.18, 0.14, 0.18, '#c98a4b', {top: '#e0ad74'})
    s.box(x - 0.15, y + 0.151, -0.02, 0.18, 0.004, 0.03, '#f3e6c8')
  },
  sa108: iron,
  sa105: iron,
  // „Kupiony z drugiej ręki”: metka z ceną
  lint27(s, x, y) {
    const f = frame([x, y + 0.05, 0], [0.3, 1, 0], [-1, 0, 0])
    s.box(x, y - 0.01, 0, 0.18, 0.05, 0.3, '#e0b01c', {top: '#ffe14d', taper: 0.96})
    write(s, frame([x, y + 0.042, 0], [0, 1, 0], [-1, 0, 0]), '-30', 0.115, RED, {bold: 1.5})
    beam(s, [x - 0.08, y + 0.04, 0.12], [x - 0.2, y + 0.02, 0.05], 0.014, f.n[1] > 0 ? WHITE : STEEL)
  },
  // Nadzieja: czterolistna koniczyna
  sa133(s, x, y) {
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4
      s.cylinder(x + Math.cos(a) * 0.075, y - 0.005, Math.sin(a) * 0.075, 0.068, 0.045 + (i % 2) * 0.008, '#2f9a46', {
        sides: 6,
        r2: 0.056,
        top: i % 2 ? '#4fc262' : '#43b457'
      })
    }
    s.box(x - 0.13, y, 0, 0.12, 0.02, 0.022, '#2f7a3a')
  },
  // Widmo: prześcieradło z oczami
  sa134(s, x, y) {
    s.lathe(
      x,
      y - 0.01,
      0,
      [
        [0.13, 0],
        [0.09, 0.08],
        [0.082, 0.16],
        [0.045, 0.215],
        [0, 0.225]
      ],
      ['#dfe9f2', '#f2f7fb', '#ffffff', '#ffffff'],
      7
    )
    for (const z of [0.034, -0.034])
      fan(
        s,
        circle(0.02, 5).map(([a, b]): Vec => [x + 0.088, y + 0.135 + b * 1.3, z - a]),
        '#1a1c22'
      )
  },
  // Kibelek: deska i klapa
  en57(s, x, y) {
    s.cylinder(x, y - 0.01, 0, 0.09, 0.06, WHITE, {sides: 8, r2: 0.12, top: '#7fc4e0'})
    donut(s, x, y + 0.055, 0, 0.115, 0.034, ['#ffffff', '#f1ede2'], 9, 1.12)
    s.box(x - 0.17, y - 0.01, 0, 0.07, 0.15, 0.24, WHITE, {top: '#ece6d6'})
    s.box(x - 0.17, y + 0.14, 0, 0.03, 0.016, 0.04, STEEL)
  },
  en71: paper,
  'wagon-kolejka': (s, _x, y, p) => paper(s, 0.3, y, p),
  // Brakujące ogniwo: łańcuch z przerwą
  sa139(s, x, y) {
    donut(s, x + 0.07, y + 0.035, 0, 0.075, 0.026, [GOLD, '#ffd970'], 7, 1.35)
    donut(s, x - 0.2, y + 0.035, 0, 0.075, 0.026, [GOLD, '#ffd970'], 7, 1.35)
  },
  // Po liftingu: plaster na czole
  '14we'(s, _x, y, p) {
    const x = p.h - 0.4
    for (const k of [1, -1]) {
      const f = [Math.cos(0.75) * 0.17, Math.sin(0.75) * 0.17 * k] as const
      const w = [-f[1] * 0.27, f[0] * 0.27] as const
      const at = (a: number, b: number): Vec => [x + f[0] * a + w[0] * b, y + 0.012 + (k > 0 ? 0.006 : 0), f[1] * a + w[1] * b]
      fan(s, k > 0 ? [at(-1, 1), at(1, 1), at(1, -1), at(-1, -1)] : [at(-1, 1), at(1, 1), at(1, -1), at(-1, -1)], '#f0bd8f')
    }
    s.box(x, y + 0.012, 0, 0.055, 0.01, 0.055, '#fbe2c8')
  },
  // Tygrys: okrągłe uszy, a paski na dachu i ogon dostaje każdy człon
  en57al(s, _x, y, p) {
    const x = p.h - 0.24
    for (const side of [1, -1]) {
      const z = side * 0.13
      s.cylinder(x, y - 0.06, z, 0.08, 0.13, '#f07d1a', {sides: 7, r2: 0.05, top: '#ff9a3c'})
      const f = frame([x + 0.068, y + 0.015, z], [1, 0.3, 0])
      fan(
        s,
        circle(0.038, 6).map(([a, b]): Vec => [f.o[0] + f.r[0] * a + f.u[0] * b, f.o[1] + f.u[1] * b, f.o[2] + f.r[2] * a]),
        '#ffe3c4'
      )
    }
  },
  // Do Zakopanego: narty i walizka
  ed72(s, x, y) {
    s.box(x - 0.1, y - 0.01, 0.075, 0.17, 0.08, 0.12, '#8a4a2a', {top: '#b56a3c'})
    for (const z of [-0.04, -0.1]) {
      s.box(x - 0.08, y + 0.005, z, 0.56, 0.014, 0.04, '#1f6fd0', {top: z < -0.05 ? '#f6c915' : '#ff5a3c'})
      s.quad(
        [x + 0.2, y + 0.019, z + 0.02],
        [x + 0.2, y + 0.019, z - 0.02],
        [x + 0.26, y + 0.06, z - 0.01],
        [x + 0.26, y + 0.06, z + 0.01],
        '#f7f5ee'
      )
    }
  },
  // Cierpliwość: ślimak
  sa136(s, x, y) {
    s.box(x + 0.02, y - 0.01, 0, 0.3, 0.05, 0.1, '#d9b98c', {top: '#ecd2a8', taper: 0.85})
    s.barrel(x - 0.03, y + 0.1, 0, 0.085, 0.09, '#a8603a', {along: 'z', sides: 9, cap: '#d08a54'})
    for (const z of [0.0465, -0.0465]) {
      const spiral = circle(0.045, 6).map(([a, b]): Vec => [x - 0.03 + a, y + 0.1 + b, z])
      fan(s, z > 0 ? spiral : spiral.reverse(), '#7a3b22')
    }
    for (const z of [0.03, -0.03]) beam(s, [x + 0.14, y + 0.03, z], [x + 0.2, y + 0.13, z * 1.5], 0.018, '#ecd2a8')
  },
  // Na Hel: flaming, a człon dalej parawan
  sa138(s, x, y) {
    const pink = '#ff86ac'
    donut(s, x, y + 0.03, 0, 0.105, 0.042, [pink, '#ff9dbd'], 9)
    beam(s, [x + 0.1, y + 0.05, 0], [x + 0.135, y + 0.19, 0], 0.04, pink, 4)
    beam(s, [x + 0.12, y + 0.19, 0], [x + 0.19, y + 0.18, 0], 0.05, pink, 4)
    beam(s, [x + 0.19, y + 0.18, 0], [x + 0.225, y + 0.145, 0], 0.03, '#2b2d33')
    leaf(s, [x - 0.1, y + 0.05, 0.03], [x - 0.1, y + 0.05, -0.03], [x - 0.19, y + 0.14, 0], '#ffb3cb', '#ff86ac')
  },
  en96: elfHat,
  en76: elfEars,
  en62a: elfEars,
  // Zakup pod wpływem impulsu: kokarda
  en63a(s, x, y) {
    const red = '#e0301e'
    s.box(x - 0.04, y + 0.001, 0, 0.055, 0.012, 0.31, red, {top: '#ff4a38'})
    for (const side of [1, -1]) {
      const z = side * 0.085
      s.box(x - 0.04, y + 0.01, z, 0.1, 0.085, 0.13, red, {top: '#ff6a55', taperZ: 0.6, taper: 0.9})
      s.box(x - 0.04 + side * 0.09, y + 0.008, z * 0.8, 0.13, 0.012, 0.05, '#ff4a38')
    }
    s.box(x - 0.04, y + 0.01, 0, 0.06, 0.075, 0.055, '#ff8a78')
  },
  // Gdy kończą się druty: wtyczka
  en63h(s, x, y) {
    s.box(x, y + 0.005, 0, 0.13, 0.085, 0.13, '#2b2f38', {top: '#4b515d', taper: 0.85})
    for (const z of [0.032, -0.032]) beam(s, [x + 0.05, y + 0.045, z], [x + 0.15, y + 0.045, z], 0.028, '#e6eaf0', 4)
    const cord: Vec[] = [
      [x - 0.05, y + 0.04, 0],
      [x - 0.16, y + 0.03, 0.07],
      [x - 0.26, y + 0.025, -0.05],
      [x - 0.36, y + 0.02, 0.04]
    ]
    for (let i = 1; i < cord.length; i++) beam(s, cord[i - 1]!, cord[i]!, 0.028, '#f6c915')
  },
  // Nad morze: koło ratunkowe i mewa
  ed78(s, x, y) {
    donut(s, x, y + 0.03, 0, 0.11, 0.04, [RED, RED, WHITE, WHITE], 8)
    const g = x - 0.24
    s.box(g, y + 0.01, 0, 0.13, 0.055, 0.06, WHITE, {top: '#ffffff', taper: 0.7})
    beam(s, [g + 0.05, y + 0.05, 0], [g + 0.09, y + 0.1, 0], 0.045, WHITE, 4)
    beam(s, [g + 0.09, y + 0.1, 0], [g + 0.135, y + 0.09, 0], 0.02, '#f6a11c')
    for (const side of [1, -1])
      leaf(s, [g + 0.05, y + 0.06, side * 0.03], [g - 0.05, y + 0.06, side * 0.03], [g - 0.06, y + 0.11, side * 0.15], '#c3ccd6')
  },
  // Co weekend w góry: plecak z karimatą
  ep07p(s, _x, y, p) {
    const x = p.h - 0.4
    s.box(x, y - 0.01, 0, 0.17, 0.14, 0.17, '#1f8f5f', {top: '#2fb57a', taper: 0.82})
    s.barrel(x - 0.11, y + 0.045, 0, 0.045, 0.24, '#f08a1c', {along: 'z', sides: 6, cap: '#ffc06a'})
    s.box(x + 0.09, y, 0, 0.03, 0.06, 0.1, '#f6c915')
  },
  // Jajecznica szybsza niż narty: patelnia
  'wagon-caferegio'(s, _x, y) {
    s.cylinder(0.1, y - 0.005, 0, 0.12, 0.035, '#2b2d33', {sides: 9, r2: 0.135, top: '#40434c'})
    beam(s, [0.23, y + 0.02, 0], [0.42, y + 0.045, 0], 0.035, '#5a3a24', 4)
    disc(s, 0.09, y + 0.036, 0.01, 0.1, 8, '#fffdf4', 1.05)
    ball(s, 0.11, y + 0.034, 0.02, 0.036, '#ffb61c')
    ball(s, 0.055, y + 0.034, -0.035, 0.03, '#ffb61c')
  },
  // Schabowy z ziemniakami i koperkiem
  'wagon-wars'(s, _x, y) {
    s.cylinder(0.05, y - 0.005, 0, 0.12, 0.022, WHITE, {sides: 10, r2: 0.15, top: '#ffffff'})
    disc(s, 0.09, y + 0.026, 0.045, 0.075, 7, '#b86a24', 1.2)
    s.box(0.09, y + 0.02, 0.045, 0.13, 0.022, 0.09, '#c97a2c', {top: '#e09a48', taper: 0.85})
    for (const [dx, dz] of [
      [-0.045, -0.05],
      [0.02, -0.075]
    ] as const)
      s.box(dx, y + 0.02, dz, 0.055, 0.035, 0.05, '#f6dc7a', {top: '#ffeb9c', taper: 0.7})
    disc(s, -0.05, y + 0.028, 0.04, 0.035, 6, '#5cb04a')
  },
  // Woda gazowana: bąbelki
  babel(s, x, y) {
    ball(s, x, y - 0.01, 0.03, 0.085, '#bfeef6')
    ball(s, x - 0.17, y - 0.01, -0.05, 0.06, '#e6fbff')
    ball(s, x + 0.1, y - 0.01, -0.09, 0.045, '#8fdcea', 5)
  },
  opozniony: clock(9, 40),
  zastepczy(s, _x, y) {
    // Kartka zza szyby, tylko że na dachu
    s.box(-0.2, y - 0.02, 0, 0.5, 0.03, 0.27, '#e0b01c', {top: '#ffe14d'})
    write(s, frame([-0.2, y + 0.011, 0], [0, 1, 0], [0, 0, -1]), 'BUS', 0.17, '#14284b', {bold: 1.4})
  },
  // Paprotka w doniczce
  'wagon-boazeria'(s, _x, y) {
    s.cylinder(0.12, y - 0.01, 0, 0.055, 0.075, '#b8532f', {sides: 7, r2: 0.075, top: '#4a2f1a'})
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2
      const [cx, cz] = [Math.cos(a), Math.sin(a)]
      leaf(
        s,
        [0.12 - cz * 0.03, y + 0.06, cx * 0.03],
        [0.12 + cz * 0.03, y + 0.06, -cx * 0.03],
        [0.12 + cx * 0.19, y + 0.1 + (i % 2) * 0.05, cz * 0.19],
        i % 2 ? '#4fae4a' : '#3a8f3f'
      )
    }
  },
  'wagon-ciszy'(s, _x, y) {
    const f = (x: number, z: number): ReturnType<typeof frame> => frame([x, y + 0.03, z], [0, 1, 0], [0, 0, -1])
    write(s, f(0.02, 0.02), 'Z', 0.2, '#7b6fb0', {bold: 1.5})
    write(s, f(0.19, -0.02), 'Z', 0.15, '#7b6fb0', {bold: 1.5})
    write(s, f(0.32, -0.05), 'Z', 0.11, '#7b6fb0', {bold: 1.5})
  },
  // Śliwki w wiadrze i słonecznik
  'tramwaj-dzialkowy'(s, _x, y) {
    s.cylinder(0.38, y - 0.01, 0.05, 0.06, 0.09, '#7fc4e0', {sides: 7, r2: 0.078, top: '#5b2a6e'})
    for (const [dx, dz] of [
      [0.03, -0.01],
      [-0.03, 0.03]
    ] as const)
      s.box(0.38 + dx, y + 0.075, 0.05 + dz, 0.05, 0.04, 0.05, '#6f3a8c', {top: '#9355b3', taper: 0.6})
    beam(s, [0.4, y - 0.01, -0.1], [0.42, y + 0.16, -0.1], 0.02, '#3f8a3a')
    const f = frame([0.425, y + 0.17, -0.1], [0.6, 0.8, 0])
    for (const [r, color, lift] of [
      [0.075, '#ffc72e', 0],
      [0.035, '#6b3f1c', 0.006]
    ] as const) {
      fan(
        s,
        circle(r, 8).map(([a, b]): Vec => [
          f.o[0] + f.r[0] * a + f.u[0] * b + f.n[0] * lift,
          f.o[1] + f.u[1] * b + f.n[1] * lift,
          f.o[2] + f.r[2] * a
        ]),
        color
      )
    }
  },
  // Kanka z mlekiem
  'tramwaj-barowy'(s, _x, y) {
    s.lathe(
      0.38,
      y - 0.02,
      0,
      [
        [0.085, 0],
        [0.085, 0.05],
        [0.045, 0.075],
        [0.055, 0.092],
        [0, 0.096]
      ],
      ['#dfe6ec', '#c3ccd6', '#f7fafc', '#ffffff'],
      7
    )
  },
  // Gumowa kaczka, która pobiła rekord
  mallard(s, _x, y) {
    const zolta = '#ffcf2e'
    const x = -0.02
    s.as({gloss: 0.7}, () => {
      s.ico(x, y + 0.035, 0, 0.1, [zolta, '#ffdb5c', '#f2b81c'], {squash: 0.72, flat: 0.5})
      ball(s, x + 0.07, y + 0.075, 0, 0.056, zolta, 8)
      leaf(s, [x - 0.06, y + 0.05, 0.04], [x - 0.06, y + 0.05, -0.04], [x - 0.15, y + 0.13, 0], '#ffdb5c', '#f2b81c')
      s.box(x + 0.135, y + 0.105, 0, 0.055, 0.02, 0.06, '#f0701c', {top: '#ff8a3a', taper: 0.7})
      for (const side of [1, -1]) s.box(x + 0.105, y + 0.138, side * 0.034, 0.018, 0.018, 0.014, '#1d1d22')
    })
  },
  // Sushi na drogę: łosoś na ryżu, przewiązany nori
  shinkansen(s, x, y) {
    for (const [dx, ryba, paski] of [
      [0.02, '#ff7a4a', '#ffb08a'],
      [-0.26, '#e8413a', '#ff7a70']
    ] as const) {
      s.box(x + dx, y - 0.01, 0, 0.13, 0.075, 0.2, '#fffdf4', {top: '#ffffff', taper: 0.9})
      s.box(x + dx, y + 0.062, 0, 0.145, 0.034, 0.24, ryba, {top: paski, taper: 0.85})
      s.box(x + dx, y - 0.005, 0, 0.15, 0.106, 0.05, '#1f3a2c')
    }
  },
  // Kto zabił? Lupa i odcisk palca
  'wagon-orient'(s, _x, y) {
    donut(s, 0.06, y + 0.03, 0, 0.105, 0.028, [GOLD, '#ffd970'], 10)
    disc(s, 0.06, y + 0.032, 0, 0.088, 10, '#bfe6f5')
    beam(s, [-0.05, y + 0.03, 0.02], [-0.27, y + 0.03, 0.09], 0.042, '#4a2f1a', 5)
    for (const r of [0.055, 0.03]) donut(s, 0.06, y + 0.036, 0, r, 0.006, ['#8e2230'], 8)
  },
  // Fortepian z podniesioną klapą, bo w środku tańczą
  'wagon-balowy'(s, _x, y) {
    const lakier = '#24222b'
    s.as({gloss: 0.9}, () => {
      for (const [dx, dz] of [
        [-0.11, 0.06],
        [0.11, 0.06],
        [0, -0.08]
      ] as const)
        s.box(dx, y - 0.02, dz, 0.026, 0.09, 0.026, lakier)
      s.box(0, y + 0.06, -0.01, 0.3, 0.06, 0.2, lakier, {top: '#c98d1e', bottom: true})
      s.box(0, y + 0.06, 0.115, 0.3, 0.026, 0.06, lakier, {top: '#fffdf4', bottom: true})
      const [a, b, c, d]: Vec[] = [
        [-0.15, y + 0.12, -0.11],
        [0.15, y + 0.12, -0.11],
        [0.15, y + 0.24, 0.03],
        [-0.15, y + 0.24, 0.03]
      ]
      s.quad(a!, b!, c!, d!, lakier).quad(d!, c!, b!, a!, '#3a3744')
    })
    beam(s, [0.12, y + 0.12, 0.07], [0.12, y + 0.22, 0.01], 0.012, GOLD, 4)
    for (let i = 0; i < 6; i++) s.box(-0.125 + i * 0.05, y + 0.087, 0.105, 0.018, 0.01, 0.034, '#1d1d22')
  },
  // Taras na dachu: parasol, leżak i roślinka
  'wagon-antresola'(s, _x, y) {
    beam(s, [0.02, y - 0.01, 0.02], [0.02, y + 0.11, 0.02], 0.014, '#f4f1e8', 4)
    s.lathe(
      0.02,
      y + 0.082,
      0.02,
      [
        [0.13, 0],
        [0.07, 0.038],
        [0, 0.056]
      ],
      ['#e8553a', '#fff6e0'],
      8
    )
    s.box(0.24, y, 0, 0.17, 0.016, 0.09, '#1f8fd0', {top: '#5cb8ea'})
    s.quad([0.16, y + 0.012, 0.045], [0.1, y + 0.07, 0.045], [0.1, y + 0.07, -0.045], [0.16, y + 0.012, -0.045], '#5cb8ea')
    s.quad([0.16, y + 0.012, -0.045], [0.1, y + 0.07, -0.045], [0.1, y + 0.07, 0.045], [0.16, y + 0.012, 0.045], '#1f8fd0')
    s.cylinder(-0.26, y - 0.01, -0.05, 0.03, 0.045, '#b8532f', {sides: 6, r2: 0.04, top: '#4a2f1a'})
    ball(s, -0.26, y + 0.03, -0.05, 0.05, '#4fae4a')
  },
  // Paczka z kokardą z taśmy
  'towarowy-kurier'(s, _x, y) {
    s.box(0.1, y - 0.02, 0, 0.26, 0.16, 0.22, '#c99a5b', {top: '#ddb57c'})
    s.box(0.1, y - 0.018, 0, 0.045, 0.164, 0.224, '#a8763c', {top: '#b98a4e'})
  },
  // Sztabki, które nie zmieściły się w środku
  'towarowy-sejf'(s, _x, y) {
    s.as({gloss: 0.9}, () => {
      for (const z of [-0.075, 0, 0.075]) s.box(0, y - 0.01, z, 0.18, 0.045, 0.066, GOLD, {top: '#ffe08a', taper: 0.84, taperZ: 0.7})
      for (const z of [-0.038, 0.038]) s.box(0, y + 0.035, z, 0.18, 0.045, 0.066, '#f0b93c', {top: '#ffe9a8', taper: 0.84, taperZ: 0.7})
      s.box(0, y + 0.08, 0, 0.18, 0.045, 0.066, GOLD, {top: '#fff0bd', taper: 0.84, taperZ: 0.7})
    })
  },
  // Mała rakieta, dla której jest to paliwo
  'towarowy-rakieta'(s) {
    const [x, y] = [0.54, 0.56]
    s.as({gloss: 0.7}, () =>
      s.lathe(
        x,
        y,
        0,
        [
          [0.03, 0],
          [0.062, 0.06],
          [0.066, 0.17],
          [0.045, 0.27],
          [0, 0.36]
        ],
        ['#5a626d', '#f4f6f8', '#f4f6f8', '#e0301e'],
        9
      )
    )
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4
      const [cx, cz] = [Math.cos(a), Math.sin(a)]
      leaf(
        s,
        [x + cx * 0.05, y + 0.13, cz * 0.05],
        [x + cx * 0.04, y + 0.01, cz * 0.04],
        [x + cx * 0.125, y - 0.01, cz * 0.125],
        '#e0301e',
        '#b82418'
      )
    }
    for (const z of [0.064, -0.064]) s.box(x, y + 0.13, z, 0.045, 0.045, 0.012, '#2f86c4', {top: '#7fc4e0'})
  },
  // Kieliszek szampana z bąbelkami
  'reims-citadis'(s, x, y) {
    s.as({gloss: 0.85}, () =>
      s.lathe(
        x,
        y - 0.01,
        0,
        [
          [0.06, 0],
          [0.012, 0.016],
          [0.012, 0.085],
          [0.05, 0.13],
          [0.062, 0.25],
          [0, 0.252]
        ],
        ['#e6f1f6', '#cfe3ec', '#e6f1f6', '#f6d76a', '#fff3b8'],
        9
      )
    )
    for (const [dx, dy, dz] of [
      [0.02, 0.26, 0.015],
      [-0.025, 0.285, -0.01],
      [0.008, 0.315, -0.02]
    ] as const)
      ball(s, x + dx, y + dy, dz, 0.016, '#fffbe0', 5)
  },
  // Żagiel na silnym wietrze
  'marsylia-flexity'(s, x, y) {
    s.box(x - 0.02, y - 0.01, 0, 0.3, 0.05, 0.13, '#8a5a30', {top: '#b98a4e', taper: 0.86, taperZ: 0.8})
    beam(s, [x + 0.02, y + 0.02, 0], [x + 0.02, y + 0.34, 0], 0.018, '#5a3a24', 4)
    leaf(s, [x + 0.005, y + 0.07, 0], [x + 0.005, y + 0.33, 0], [x - 0.19, y + 0.08, 0.05], '#ffffff', '#e6ebf0')
    leaf(s, [x + 0.035, y + 0.3, 0], [x + 0.035, y + 0.08, 0], [x + 0.15, y + 0.08, 0.03], '#e8553a', '#c9402a')
  },
  // Korona z czerwoną poduszką
  'tramwaj-kareta'(s, x, y) {
    s.as({gloss: 0.9}, () => {
      s.cylinder(x, y - 0.015, 0, 0.1, 0.055, GOLD, {sides: 10, r2: 0.108, top: '#a3161d'})
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2
        const [cx, cz] = [Math.cos(a) * 0.1, Math.sin(a) * 0.1]
        spike(s, x + cx, y + 0.035, cz, 0.032, [x + cx * 1.15, y + 0.115, cz * 1.15], [GOLD, '#ffd970', '#c98d1e'])
        ball(s, x + cx * 1.15, y + 0.108, cz * 1.15, 0.014, i % 2 ? '#e0301e' : '#2f86c4', 5)
      }
    })
  }
}

/** Ogon komety, pióra strusia i inne ozdoby ostatniego członu */
function tails(s: Shape, p: Part, y: number): void {
  if (p.v.id === 'kometa') {
    const x = -p.h + 0.72
    for (const [z, l, color] of [
      [0, 0.66, '#ffc72e'],
      [0.1, 0.5, '#ff7a2f'],
      [-0.1, 0.5, '#ff7a2f']
    ] as const) {
      s.tri([x, y - 0.03, z + 0.055], [x, y + 0.07, z], [x - l, y + 0.05, z], color)
      s.tri([x, y + 0.07, z], [x, y - 0.03, z - 0.055], [x - l, y + 0.05, z], shade(color, 1.1))
      s.tri([x, y - 0.03, z + 0.055], [x, y - 0.03, z - 0.055], [x, y + 0.07, z], '#fff0a8')
    }
  }
  if (p.v.id === 'strus') {
    const x = -p.h + 0.7
    for (let i = -2; i <= 2; i++) {
      const lean = i * 0.055
      leaf(
        s,
        [x, y - 0.03, lean - 0.035],
        [x, y - 0.03, lean + 0.035],
        [x - 0.18, y + 0.2 - Math.abs(i) * 0.03, lean * 2.3],
        i % 2 ? '#e58fa3' : '#f3ede2',
        i % 2 ? '#c9708a' : '#d9d0c0'
      )
    }
  }
  if (p.v.id === 'en57al') {
    beam(s, [-p.h + 0.3, y - 0.01, 0], [-p.h + 0.2, y + 0.13, 0.05], 0.045, '#f07d1a', 4)
    beam(s, [-p.h + 0.2, y + 0.13, 0.05], [-p.h + 0.06, y + 0.16, 0.12], 0.045, '#1f2f5c', 4)
  }
}

/** Pręgi zbiegające się ku grzbietowi */
function tiger(s: Shape, y: number): void {
  for (let i = 0; i < 6; i++) {
    const x = -0.62 + i * 0.21
    if (x > 0.45) continue
    for (const side of [1, -1]) {
      const a: Vec = [x - 0.055, y - 0.027, side * 0.166]
      const b: Vec = [x + 0.055, y - 0.027, side * 0.166]
      const tip: Vec = [x + 0.07, y + 0.003, side * -0.004]
      if (side > 0) s.tri(a, b, tip, '#1f2f5c')
      else s.tri(b, a, tip, '#1f2f5c')
    }
  }
}

/** Parawan na drugim członie, bo na pierwszym siedzi flaming */
function windbreak(s: Shape, y: number): void {
  const colors = ['#1f8fd0', '#ffffff', '#f6c915', '#ffffff', '#e8553a', '#ffffff']
  const at = (i: number, up: number): Vec => [-0.3 + i * 0.1, y - 0.01 + up, (i >>> 1) % 2 ? 0.07 : -0.03]
  for (let i = 0; i < 6; i++) {
    const q = [at(i, 0), at(i + 1, 0), at(i + 1, 0.14), at(i, 0.14)] as const
    s.quad(q[0], q[1], q[2], q[3], colors[i]!).quad(q[3], q[2], q[1], q[0], shade(colors[i]!, 0.9))
  }
  for (const i of [0, 2, 4, 6]) beam(s, at(i, 0), at(i, 0.17), 0.02, '#8a5a30')
}

const HEIGHT: Partial<Record<Part['look']['body'], number>> = {
  kibel: 0.632,
  wagon: 0.632,
  skrzynia: 0.62,
  szybki: 0.572,
  parowoz: 0.63,
  'tramwaj-stary': 0.612,
  'tramwaj-kanciasty': 0.585,
  'tramwaj-niski': 0.592,
  'tramwaj-pietrowy': 0.842,
  'wagon-pietrowy': 0.842,
  ...DACH_AUTOBUSU
}

/** Jeden żart na pojazd: rzecz na dachu, którą widać z kamery */
export function joke(s: Bryla, p: Part): void {
  const y = HEIGHT[p.look.body] ?? 0.615
  if (p.i === 0) JOKES[p.v.id]?.(s, p.n === 1 ? p.h - 0.45 : p.h - 0.5, y, p)
  if (p.v.id === 'sa138' && p.i === 1) windbreak(s, y)
  if (p.v.id === 'en57al') tiger(s, y)
  if (p.cabRear) tails(s, p, y)
  // Flagę stawiamy na tyle; drezyna i platforma mają własne miejsce
  if (has(p, 'flaga') && p.cabRear && p.look.body !== 'drezyna' && p.look.body !== 'platforma') {
    const x = p.look.body === 'parowoz' ? -p.h + 0.075 : p.look.body === 'szybki' ? -p.h + 0.46 : -p.h + 0.24
    flag(s, x, p.look.body === 'parowoz' ? 0.42 : y - 0.02, 0.12, {h: p.look.body === 'parowoz' ? 0.42 : 0.24, way: 1})
  }
}
