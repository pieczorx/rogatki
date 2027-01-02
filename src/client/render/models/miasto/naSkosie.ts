import type {BuildingType} from '../../../../shared/catalog/buildings.ts'
import {Shape, shade, type Vec} from '../../kit.ts'
import {stick, variants} from '../tools.ts'
import {beds, bench, bush, dumpsters, fence, flowers, hedge, laundry, nth, T, table, thuja} from './klocki.ts'

// Podwórko budynku, który stoi frontem do drogi na skos. Dom jest obrócony o 45 stopni, a jego pole nie, więc z tyłu zostaje
// trójkąt: z tarasem i praniem przy domu, z zapleczem przy sklepie, z zielenią przy wieżowcu.
// Układ ten sam, co modelu domu: zero to jego środek, a +Z patrzy na drogę.

/** Środek pola za domem i pół jego przekątnej */
const [TYL, PRZEKATNA] = [-0.41, Math.SQRT1_2]
const DOM = 0.49
/** Tam, gdzie tylna ściana domu dochodzi do granicy pola */
const ROG = PRZEKATNA + TYL + DOM
const SZPIC = TYL - PRZEKATNA

/** Obrys domu razem z podwórkiem, w prawo od szpica */
const OBRYS: readonly (readonly [number, number])[] = [
  [0, SZPIC],
  [PRZEKATNA, TYL],
  [DOM, PRZEKATNA + TYL - DOM],
  [DOM, DOM],
  [-DOM, DOM],
  [-DOM, PRZEKATNA + TYL - DOM],
  [-PRZEKATNA, TYL]
]

/** Plac z płyt na całym trójkącie, rzędami coraz krótszymi aż do szpica */
function plyty(s: Shape, color: string): void {
  const rzedow = 4
  const gleboko = -DOM - SZPIC
  s.as({season: 'odsniezany'}, q => {
    for (let i = 0; i < rzedow; i++) {
      const [z0, z1] = [-DOM - (gleboko * i) / rzedow, -DOM - (gleboko * (i + 1)) / rzedow]
      const [a, b] = [z0 - SZPIC, z1 - SZPIC]
      const n = Math.max(1, Math.round((a * 2) / 0.26))
      for (let k = 0; k < n; k++) {
        const u = (j: number, half: number): number => -half + (2 * half * j) / n
        q.quad(
          [u(k, a), 0.012, z0],
          [u(k + 1, a), 0.012, z0],
          [u(k + 1, b), 0.012, z1],
          [u(k, b), 0.012, z1],
          shade(color, 0.94 + ((i * 3 + k * 5) % 4) * 0.025)
        )
      }
    }
  })
}

/** Płotek po granicy pola, z obu stron szpica */
function zaPlotem(s: Shape, kind: 'sztachety' | 'deski' | 'siatka', color: string): void {
  for (const m of [-1, 1]) fence(s, m * (PRZEKATNA - 0.06), TYL - 0.01, m * 0.02, SZPIC + 0.05, kind, color)
}

/** Krasnal z ekierką: to on wyznaczył te czterdzieści pięć stopni i jest z nich dumny */
function krasnal(s: Shape, x: number, z: number): void {
  s.as({season: 'czysty'}, q => {
    q.box(x, 0, z, 0.05, 0.05, 0.04, '#3f5f9a', {taper: 0.85})
    q.box(x, 0.05, z, 0.036, 0.034, 0.034, '#eabf9a')
    q.box(x, 0.046, z + 0.016, 0.034, 0.03, 0.014, '#f2eee4', {taper: 0.5})
    q.cylinder(x, 0.082, z, 0.03, 0.06, '#cf3a2e', {r2: 0.003, sides: 6})
    // Ekierka trzyma się go z przodu, a przyprostokątne ma równe co do milimetra
    const [a, b, c]: Vec[] = [
      [x + 0.03, 0.004, z + 0.024],
      [x + 0.092, 0.004, z + 0.024],
      [x + 0.03, 0.066, z + 0.024]
    ]
    for (const [p, r] of [
      [a!, b!],
      [b!, c!],
      [c!, a!]
    ] as const)
      stick(q, p, r, 0.005, '#f0bf2a')
  })
}

const dom = variants(3, v => {
  const s = new Shape()
  if (v === 0) {
    zaPlotem(s, 'sztachety', T.biel)
    laundry(s, -0.02, -0.68, 0.4)
    bush(s, 0.4, -0.6, 0.075, 3)
    bush(s, -0.44, -0.57, 0.06, 8)
    krasnal(s, 0.17, -0.57)
  } else if (v === 1) {
    for (const m of [-1, 1]) {
      const plot = hedge(new Shape(), -0.38, 0, 0.38, 0, 0.16, 0.08)
      s.add(plot, m * 0.325, 0, -0.735, (-m * Math.PI) / 4)
    }
    table(s, -0.1, -0.63, T.biel, 0)
    beds(s, 0.3, -0.58, 0.24, 0.13, 5)
    krasnal(s, 0.08, -0.84)
  } else {
    zaPlotem(s, 'deski', T.drewnoJ)
    thuja(s, 0, -0.95, 0.42, 1)
    thuja(s, -0.14, -0.82, 0.34, 2)
    flowers(s, 0.28, -0.57, 0.34, 0.1, 7)
    bench(s, -0.3, -0.58, Math.PI)
    krasnal(s, 0.09, -0.78)
  }
  return s
})

const sklep = variants(2, v => {
  const s = new Shape()
  plyty(s, T.beton)
  zaPlotem(s, 'siatka', T.stal)
  dumpsters(s, v ? 0.2 : -0.2, -0.6, 2)
  // Skrzynki po dostawie: jedna została otwarta i ktoś już z niej podjadał
  for (const [x, y, z, c] of [
    [-0.02, 0, -0.78, T.drewnoJ],
    [0.1, 0, -0.76, T.drewno],
    [0.03, 0.075, -0.77, T.drewnoJ]
  ] as const)
    s.box(v ? -x - 0.1 : x + 0.08, 0.012 + y, z, 0.11, 0.075, 0.09, c, {top: y ? T.drewnoC : shade(c, 1.1)})
  krasnal(s, 0, -0.95)
  return s
})

const wiezowiec = variants(2, v => {
  const s = new Shape()
  plyty(s, T.plyta)
  for (const m of [-1, 1]) {
    s.add(new Shape().box(0, 0, 0, 0.6, 0.07, 0.11, T.beton, {top: T.ziemia}), m * 0.33, 0.012, -0.73, (-m * Math.PI) / 4)
    for (let i = 0; i < 4; i++) {
      const u = 0.16 + i * 0.135
      bush(s, m * u, SZPIC + 0.06 + u * 1.0, 0.055, i + v * 5, undefined, 0.07)
    }
  }
  thuja(s, 0, -0.97, 0.5, v)
  bench(s, 0, -0.66, 0, nth([T.drewno, T.drewnoJ], v))
  krasnal(s, 0.2, -0.56)
  return s
})

/** Podwórko za budynkiem; wygląd zależy od tego, kto tu mieszka albo handluje */
export const podworkoNaSkos = (type: BuildingType, seed: number): Shape =>
  (type.group === 'dom' ? dom : type.group === 'wiezowiec' ? wiezowiec : sklep)(seed)

/** Podmurówka na stoku: schodzi od podłogi do najniższego gruntu i ma ten sam zarys co dom z podwórkiem */
export function podmurowkaNaSkos(spad: number): Shape {
  const s = new Shape()
  const dol = -spad - 0.08
  for (const [i, [x, z]] of OBRYS.entries()) {
    const [u, v] = OBRYS[(i + 1) % OBRYS.length]!
    s.quad([u, dol, v], [x, dol, z], [x, 0.004, z], [u, 0.004, v], '#a39c90')
  }
  // Na równym zostaje zwykły grunt, a tu trzeba go podsypać
  s.as({season: 'odsniezany'}, q => q.tri([-ROG, 0.006, -DOM], [ROG, 0.006, -DOM], [0, 0.006, SZPIC], T.sciezka))
  for (const m of [-1, 1]) {
    const bok: Vec[] = [
      [m * DOM, 0.006, PRZEKATNA + TYL - DOM],
      [m * PRZEKATNA, 0.006, TYL],
      [m * ROG, 0.006, -DOM],
      [m * DOM, 0.006, -DOM]
    ]
    if (m < 0) bok.reverse()
    s.quad(bok[0]!, bok[1]!, bok[2]!, bok[3]!, T.sciezka)
  }
  return s
}
