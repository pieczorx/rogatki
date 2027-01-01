import {shade} from '../kit.ts'
import type {Bryla} from './bryla.ts'
import {flatEnd, Hull, type Levels, type Nose, type Profile} from './hull.ts'
import {write} from './letters.ts'
import type {Part} from './livery.ts'
import {wkladana} from './napis.ts'
import {both, circle, flat, frame, GOLD, headlight, rim} from './parts.ts'

// Opływowa suknia Pm36-1 i Mallarda: gładka blacha od budki po zderzaki, a pod nią zwykły parowóz

const LV: Levels = {belt: 1, top: 2, eave: 3, edge: 4}
const GORA: Profile = [
  [0.246, 0.244],
  [0.24, 0.305],
  [0.2, 0.405],
  [0.15, 0.497],
  [0.085, 0.574],
  [0, 0.6]
]
const DOL: Profile = [
  [0.244, 0.062],
  [0.252, 0.15],
  [0.246, 0.244]
]

/** `x` to cofnięcie na wysokości zderzaków, a `k` mówi, jak mocno czoło kładzie się wyżej */
const ring = (w: number, x: number, k: number): Nose['rings'][number] => ({
  w,
  back: [x, x + 0.004 * k, x + 0.034 * k, x + 0.095 * k, x + 0.19 * k, x + 0.29 * k]
})
/** Oba pasy mają te same pierścienie, więc na czole schodzą się bez szpary */
const NOS: Nose = {length: 0.34, rings: [ring(0, 0, 1), ring(0.45, 0.025, 0.95), ring(0.78, 0.09, 0.78), ring(0.95, 0.19, 0.46)]}
const WARGA: Nose = {
  length: NOS.length,
  rings: NOS.rings.map(r => ({w: r.w, back: [r.back[0]! + 0.045, r.back[0]! + 0.006, r.back[0]!]}))
}

/** Kolej na okrągłym znaku i numer na czole */
const NAPISY: Readonly<Record<string, readonly [string, string]>> = {mallard: ['LNER', '4468']}

export function otulina(s: Bryla, p: Part, rear: number, front: number): void {
  const {c} = p
  const [kolej, numer] = NAPISY[p.v.id] ?? ['PKP', 'Pm36-1']
  const suknia = new Hull(s, GORA, LV, rear, front, flatEnd(GORA.length), NOS)
  suknia.skin((_part, _ring, band) => (band >= LV.edge ? c.roof : band === LV.edge - 1 ? shade(c.body, 1.12) : c.body))
  // Fartuch kończy się przed kołami napędnymi i łukiem wraca pod pomost
  const kolo = front - NOS.length - 0.01
  const fartuch = new Hull(s, DOL, {belt: 1, top: 2, eave: 2, edge: 2}, kolo, front, flatEnd(DOL.length), WARGA)
  fartuch.skin(() => shade(c.body, 0.94))
  const luk: readonly (readonly [number, number])[] = [
    [kolo + 0.012, 0.066],
    [kolo - 0.03, 0.13],
    [kolo - 0.075, 0.185],
    [kolo - 0.14, 0.224],
    [kolo - 0.22, 0.244]
  ]
  both(side => {
    for (let i = 1; i < luk.length; i++) {
      const [x0, y0] = luk[i - 1]!
      const [x1, y1] = luk[i]!
      const z = side * 0.249
      if (side > 0) s.quad([x1, y1, z], [x0, y0, z], [x0, 0.246, z], [x1, 0.246, z], shade(c.body, 0.94))
      else s.quad([x0, y0, z], [x1, y1, z], [x1, 0.246, z], [x0, 0.246, z], shade(c.body, 0.94))
      // Srebrny szew biegnie po krawędzi
      const f = frame([(x0 + x1) / 2, (y0 + y1) / 2 + 0.01, z], [0, 0, side])
      const [dx, dy] = [((x0 - x1) / 2) * side, (y0 - y1) / 2]
      const w = 0.009
      const szew: [number, number][] = [
        [-dx, -dy - w],
        [dx, dy - w],
        [dx, dy + w],
        [-dx, -dy + w]
      ]
      flat(s, f, side > 0 ? szew : szew.reverse(), c.accent, 0.003)
    }
  })
  fartuch.rect(kolo, fartuch.front, 0.02, 0.22, c.accent, {lift: 0.004})
  fartuch.noseRect(1, 0, 4, 0.02, 0.22, c.accent, {lift: 0.004})
  suknia.rect(suknia.rear, kolo - 0.2, 0.04, 0.3, c.accent, {lift: 0.003})

  // Trzy smugi pędu i okrągły znak pośrodku
  const znak = suknia.front - 0.1
  for (const [level, od, dl] of [
    [1.36, 0.5, 0.52],
    [1.62, 0.42, 0.6],
    [1.88, 0.3, 0.44]
  ] as const) {
    suknia.rect(Math.max(suknia.rear + 0.02, znak - od), znak - 0.06, level - 0.035, level + 0.035, c.accent, {lift: 0.003})
    suknia.rect(znak + 0.06, suknia.front, level - 0.035, level + 0.035, c.accent, {lift: 0.003})
    suknia.nose(
      1,
      [
        [4 - dl * 3.4, level - 0.02],
        [4, level - 0.035],
        [4, level + 0.035],
        [4 - dl * 3.4, level + 0.02]
      ],
      c.accent,
      {lift: 0.003}
    )
  }
  both(side => {
    const f = suknia.onSide(znak, 1.62, side)
    flat(s, f, circle(0.052, 12), c.accent, 0.004)
    flat(s, f, circle(0.044, 12), c.body, 0.006)
    s.drobne(() => write(s, f, kolej, kolej.length > 3 ? 0.024 : 0.03, c.accent, {lift: 0.008, bold: 1.3}))
  })

  // Światła wtopione w blachę: jedno wysoko, dwa nad zderzakami
  const wysoko = suknia.noseAt(1, 0, 2.2)
  headlight(s, [wysoko[0] - 0.012, wysoko[1], 0], [1, 0.25, 0], 0.036, 1)
  for (const z of [0.148, -0.148]) {
    const at = suknia.noseAt(1, z, 0.35)
    headlight(s, [at[0] - 0.012, at[1], at[2]], [1, 0.08, z * 1.2], 0.03, 1)
  }
  s.drobne(() => {
    const f = suknia.onNose(1, 0, 1.2)
    flat(
      s,
      f,
      [
        [-0.075, -0.018],
        [0.075, -0.018],
        [0.075, 0.018],
        [-0.075, 0.018]
      ],
      '#a8231c',
      0.005
    )
    rim(s, f, 0, 0, 0.15, 0.036, 0.005, 0.008, c.accent)
    write(s, f, numer, 0.024, '#f7f2e2', {lift: 0.008, bold: 1.2})
  })
  wkladana(s, suknia.onNose(1, 0, 0.45), 0.2, 0.034, true)

  // Komin schowany w grzbiecie: zostaje podłużna szczelina
  const komin = suknia.front - 0.05
  s.box(komin, 0.58, 0, 0.17, 0.034, 0.1, shade(c.roof, 1.3), {taper: 0.84, taperZ: 0.7, top: '#0f1013'})
  s.marks.push({kind: 'komin', at: [komin, 0.64, 0]})
  s.drobne(() => {
    s.cylinder(rear + 0.05, 0.593, 0.02, 0.008, 0.04, GOLD, {sides: 5})
    s.cylinder(rear + 0.05, 0.628, 0.02, 0.013, 0.02, '#ffcf66', {sides: 6})
  })
}
