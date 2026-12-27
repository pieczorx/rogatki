import {Shape, shade, type Vec} from '../kit.ts'
import {eye, moodOf, moustache} from './faces.ts'
import {has, type Part} from './livery.ts'
import {
  axle,
  beam,
  bell,
  buffers,
  circle,
  DARK,
  drum,
  flat,
  FRAME,
  frame,
  GLASS,
  GOLD,
  LAMP,
  lantern,
  luminance,
  RED,
  STEEL,
  tube
} from './parts.ts'

interface Plan {
  /** Osie napędne i toczne z przodu oraz z tyłu */
  drivers: number
  lead: number
  trail: number
  r: number
  /** Blachy, które odrzucają dym od kabiny */
  deflectors: boolean
  tender: number
}

const PLANS: Readonly<Record<string, Plan>> = {
  px48: {drivers: 4, lead: 0, trail: 0, r: 0.07, deflectors: false, tender: 0.36},
  tkt48: {drivers: 4, lead: 1, trail: 1, r: 0.088, deflectors: false, tender: 0},
  ol49: {drivers: 3, lead: 1, trail: 1, r: 0.108, deflectors: true, tender: 0.5},
  ty2: {drivers: 5, lead: 1, trail: 0, r: 0.08, deflectors: true, tender: 0.52},
  pm36: {drivers: 3, lead: 2, trail: 1, r: 0.118, deflectors: true, tender: 0.54},
  pt47: {drivers: 4, lead: 1, trail: 1, r: 0.104, deflectors: true, tender: 0.52},
  'stalowy-dziadek': {drivers: 4, lead: 1, trail: 0, r: 0.094, deflectors: false, tender: 0.52}
}
const PLAN: Plan = {drivers: 4, lead: 1, trail: 0, r: 0.085, deflectors: false, tender: 0.5}

const WHEEL = '#d23a2a'

/** Prawdziwa czerń zlewa się w plamę, więc czarny parowóz jest tu z grafitu */
const graphite = (color: string): string => (luminance(color) < 0.17 ? (color === '#1d1d20' ? '#565a66' : shade(color, 2)) : color)

/** Prostokąt na bocznej ścianie, po obu stronach */
function sides(s: Shape, x0: number, x1: number, y0: number, y1: number, z: number, color: string, glow = 0): void {
  s.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], color, glow)
  s.quad([x1, y0, -z], [x0, y0, -z], [x0, y1, -z], [x1, y1, -z], color, glow)
}

/** Belka bez spodu i końców, których i tak nikt nie zobaczy */
function ledge(s: Shape, x0: number, x1: number, y0: number, y1: number, z: number, color: string, top: string): void {
  sides(s, x0, x1, y0, y1, z, color)
  s.quad([x0, y1, z], [x1, y1, z], [x1, y1, -z], [x0, y1, -z], top)
}

/** Parowóz: kocioł z obręczami, komin, zbieralnik i piasecznica, budka, korbowody, a za tym tender */
export function steam(p: Part): Shape {
  const s = new Shape()
  const {c, v} = p
  const plan = PLANS[v.id] ?? PLAN
  const small = p.h < 0.65
  const body = graphite(c.body)
  const black = '#34363e'
  const frontX = p.h - 0.055
  const tenderLong = plan.tender
  // Budka stoi tuż przed tendrem, a w tendrzaku przed skrzynią węglową
  const cabRear = tenderLong ? -p.h + tenderLong + 0.05 : -p.h + 0.2
  const cabLong = small ? 0.2 : 0.23
  const cabFront = cabRear + cabLong
  const y = 0.4
  const r = small ? 0.118 : 0.138
  const smoke = frontX - 0.05
  const smokeLong = 0.19

  // Pomost jest wąski, żeby z góry było widać czerwone koła
  ledge(s, cabRear, frontX, 0.12, 0.18, 0.1, WHEEL, WHEEL)
  ledge(s, cabFront, frontX - 0.04, 0.23, 0.25, 0.17, WHEEL, '#666a76')
  s.box(frontX - 0.012, 0.11, 0, 0.034, 0.1, 0.44, RED)
  buffers(s, p.h, 1, {y: 0.16, z: 0.15, reach: 0.06, color: STEEL})

  // Kocioł: spodu nie widać spod pomostu
  const boilerRear = cabFront - 0.01
  const boilerFront = smoke - smokeLong
  tube(s, boilerRear, boilerFront, y, r, 10, -1, 6, body)
  tube(s, boilerFront - 0.004, smoke, y, r + 0.01, 10, -2, 7, black)
  const hoops = has(p, 'wasy') ? 2 : 3
  for (let i = 0; i < hoops; i++) {
    const x = boilerRear + 0.05 + ((boilerFront - boilerRear - 0.07) * i) / (hoops - 1)
    tube(s, x - 0.012, x + 0.012, y, r + 0.005, 10, 0, 5, c.accent)
  }
  // Drzwi dymnicy
  drum(
    s,
    frame([smoke, y, 0], [1, 0, 0]),
    r + 0.01,
    0.026,
    has(p, 'wasy') ? 9 : 10,
    black,
    luminance(c.front) < 0.17 ? '#5b5e69' : c.front,
    0,
    r * 0.74
  )
  if (has(p, 'wasy')) {
    for (const side of [1, -1] as const)
      eye(s, [smoke + 0.016, y + 0.04, side * 0.06], [1, 0.4, side * 0.1], 0.048, moodOf(v.id), side, '#7d808a')
    moustache(s, [smoke + 0.026, y - 0.04, 0], 1, 0.165, '#f3ead6')
  }
  if (has(p, 'latarnia')) {
    lantern(s, [smoke - 0.02, y + r + 0.03, 0], 1, 0.036, GOLD)
    for (const side of [1, -1]) flat(s, frame([frontX - 0.01, 0.245, side * 0.15], [1, 0.5, 0]), circle(0.034, 6), LAMP, 0.012, 1)
  }

  // Komin z kołnierzem, piasecznica i zbieralnik pary
  const top = y + r
  const tall = small ? 0.17 : v.id === 'stalowy-dziadek' ? 0.17 : 0.125
  s.lathe(
    smoke - 0.1,
    top - 0.02,
    0,
    [
      [0.052, 0],
      [0.038, 0.035],
      [0.044, tall - 0.02],
      [0.064, tall],
      [0, tall - 0.012]
    ],
    [black, black, c.accent, '#0d0d10'],
    7
  )
  const dome = (x: number, k: number, color: string): void => {
    s.lathe(
      x,
      top - 0.02,
      0,
      [
        [0.062 * k, 0],
        [0.058 * k, 0.05 * k],
        [0.032 * k, 0.082 * k],
        [0, 0.088 * k]
      ],
      color,
      6
    )
  }
  const span = boilerFront - boilerRear
  dome(boilerRear + span * 0.72, 1, shade(body, 1.25))
  dome(boilerRear + span * 0.34, 1.1, GOLD)
  if (has(p, 'dzwonek')) bell(s, boilerRear + span * 0.53, top - 0.005, 0, 1.05)

  if (plan.deflectors)
    for (const side of [1, -1]) s.box(smoke - 0.12, 0.33, side * 0.205, 0.26, 0.21, 0.014, shade(body, 1.15), {top: c.accent})

  // Budka
  const cabTop = 0.59
  const cabMid = (cabRear + cabFront) / 2
  const wide = 0.44
  s.box(cabMid, 0.215, 0, cabLong, cabTop - 0.215, wide, body)
  sides(s, cabRear + 0.045, cabFront - 0.04, 0.425, 0.55, wide / 2 + 0.003, GLASS, 1)
  sides(s, cabRear, cabFront, 0.375, 0.395, wide / 2 + 0.003, c.accent)
  for (const w of [0.165, -0.165])
    s.quad(
      [cabFront + 0.003, 0.47, w + 0.035],
      [cabFront + 0.003, 0.47, w - 0.035],
      [cabFront + 0.003, 0.555, w - 0.035],
      [cabFront + 0.003, 0.555, w + 0.035],
      GLASS,
      1
    )
  s.box(cabMid - 0.02, cabTop, 0, cabLong + 0.09, 0.05, wide + 0.05, shade(body, 0.9), {top: shade(body, 1.35), taper: 0.96, taperZ: 0.6})

  // Koła i korbowody
  const wheelRear = cabRear + 0.03 + plan.trail * 0.14
  const wheelFront = smoke - 0.14 - plan.lead * 0.1
  const gap = Math.min((wheelFront - wheelRear) / Math.max(1, plan.drivers - 1), plan.r * 2.1)
  const start = plan.trail ? wheelRear + plan.r * 0.6 : (wheelFront + wheelRear) / 2 - (gap * (plan.drivers - 1)) / 2
  const z = 0.212
  for (let i = 0; i < plan.drivers; i++) driver(s, start + i * gap, plan.r, z)
  for (let i = 0; i < plan.lead; i++) axle(s, smoke - 0.05 - i * 0.14, {r: 0.05, face: WHEEL, sides: 6, z: 0.2})
  if (plan.trail) axle(s, cabRear + 0.07, {r: 0.05, face: WHEEL, sides: 6, z: 0.2})
  const last = start + gap * (plan.drivers - 1)
  const steel = '#e6eaf0'
  for (const side of [1, -1]) {
    const rod = side * (z + 0.016)
    const [a, b] = side > 0 ? [start - 0.02, last + 0.02] : [last + 0.02, start - 0.02]
    s.quad([a, plan.r - 0.014, rod], [b, plan.r - 0.014, rod], [b, plan.r + 0.014, rod], [a, plan.r + 0.014, rod], steel)
    s.quad(
      [a, plan.r + 0.014, rod],
      [b, plan.r + 0.014, rod],
      [b, plan.r + 0.014, rod - side * 0.014],
      [a, plan.r + 0.014, rod - side * 0.014],
      steel
    )
    // Korbowód idzie skosem do cylindra
    beam(s, [start + gap, plan.r, side * (z + 0.026)], [smoke - 0.13, 0.17, side * (z + 0.026)], 0.024, steel)
    s.box(smoke - 0.09, 0.115, side * 0.2, 0.15, 0.11, 0.09, body, {top: shade(body, 1.3)})
  }

  if (tenderLong) tender(s, p, body, -p.h + 0.055, -p.h + tenderLong)
  else {
    // Tendrzak: skrzynie z wodą po bokach kotła i węgiel za budką
    for (const side of [1, -1]) s.box(cabFront + 0.18, 0.25, side * 0.175, 0.36, 0.19, 0.09, body, {top: shade(body, 1.3)})
    sides(s, cabFront + 0.02, cabFront + 0.34, 0.385, 0.4, 0.223, c.accent)
    s.box(cabRear - 0.065, 0.13, 0, 0.13, 0.3, 0.42, body, {top: '#1a1a1d'})
    coal(s, cabRear - 0.065, 0.43, 0.12, 0.36, 0.05)
    s.box(-frontX + 0.012, 0.11, 0, 0.034, 0.1, 0.44, RED)
    buffers(s, -p.h, -1, {y: 0.16, z: 0.15, reach: 0.06})
  }
  return s
}

/** Koło napędne z przeciwwagą; górę obręczy widać z kamery, dołu nie widać prawie wcale */
function driver(s: Shape, x: number, r: number, z: number): void {
  const n = 8
  for (const side of [1, -1]) {
    const at = (i: number, deep: number): Vec => {
      const a = (i / n) * Math.PI * 2 * side
      return [x + Math.cos(a) * r, r + Math.sin(a) * r, side * (z - deep)]
    }
    for (let i = 1; i < n - 1; i++) s.tri(at(0, 0), at(i, 0), at(i + 1, 0), WHEEL)
    // Obręcz: dwa segmenty na samej górze i jeden punkt styku na dole
    for (const i of [1, 2]) s.quad(at(i, 0.04), at(i + 1, 0.04), at(i + 1, 0), at(i, 0), STEEL)
  }
}

/** Kupka węgla: dwie ścięte bryły różnej wysokości */
function coal(s: Shape, x: number, y: number, w: number, d: number, h: number, color = '#24232a'): void {
  s.box(x - w * 0.22, y, d * 0.06, w * 0.56, h, d * 0.86, color, {top: shade(color, 1.9), taper: 0.5})
  s.box(x + w * 0.22, y, -d * 0.05, w * 0.54, h * 0.75, d * 0.88, color, {top: shade(color, 1.6), taper: 0.55})
}

function tender(s: Shape, p: Part, body: string, rear: number, front: number): void {
  const {c} = p
  const l = front - rear
  const mid = (front + rear) / 2
  const d = 0.44
  sides(s, rear, front, 0.12, 0.165, 0.18, WHEEL)
  s.box(mid, 0.165, 0, l, 0.25, d, body, {top: DARK})
  // Burty wokół węgla
  for (const side of [1, -1]) s.box(mid, 0.41, side * (d / 2 - 0.014), l, 0.05, 0.026, body, {top: c.accent})
  s.box(rear + 0.013, 0.41, 0, 0.026, 0.05, d, body, {top: c.accent})
  sides(s, rear + 0.02, front - 0.02, 0.3, 0.325, d / 2 + 0.003, c.accent)
  coal(s, mid + 0.02, 0.41, l * 0.86, d * 0.82, 0.085)
  for (const x of p.h < 0.65 || has(p, 'wasy') ? [mid - 0.11, mid + 0.1] : [mid - 0.16, mid, mid + 0.16])
    axle(s, x, {r: 0.056, face: WHEEL, sides: 6, z: 0.2})
  s.box(rear + 0.008, 0.11, 0, 0.03, 0.09, 0.43, RED)
  buffers(s, -p.h, -1, {y: 0.155, z: 0.15, reach: 0.055, sides: 5})
  // Mostek między budką a tendrem
  s.box(front + 0.03, 0.2, 0, 0.09, 0.015, 0.24, FRAME)
}
