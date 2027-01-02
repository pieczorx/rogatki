import {chance, hash} from '../../../../shared/random.ts'
import {shade, type Vec} from '../../kit.ts'
import type {Bryla} from '../bryla.ts'
import {BARWY, prog} from '../ladunki.ts'
import {write} from '../letters.ts'
import type {Part} from '../livery.ts'
import {beam, both, circle, drum, flat, frame, pane, place, turned, wire} from '../parts.ts'
import {cialo, lina, listek, naczynie, owal, podwozie, type Zebro} from './czesci.ts'
import {owoce} from './jagody.ts'
import type {Projekty} from './projekt.ts'

const GNIAZDO = {x: 0.125, half: 0.43, z: 0.235, h: 0.215} as const

/** Żuraw w kaloszach stoi na jednej nodze nad gniazdem z gałęzi, w którym jedzie żurawina */
function zuraw(p: Part): Bryla {
  const {c} = p
  const {s, l, y} = podwozie(p, '#4c5a38', '#7d9150')
  gniazdo(s, y, c.accent)
  ptak(s, -0.415, y, c)
  // Kałuża, bo żuraw lubi mokro
  s.as({gloss: 1}, () =>
    flat(
      s,
      frame([-0.42, y + 0.002, 0], [0, 1, 0], [0, 0, -1]),
      circle(1, 11).map(([a, b], i) => [a * (0.15 + (i % 3) * 0.015), b * (0.17 + (i % 4) * 0.012)]),
      '#5f95b5'
    )
  )
  for (const [x, z, h] of [
    [-l + 0.05, 0.19, 0.4],
    [-l + 0.1, 0.215, 0.31],
    [-l + 0.04, -0.2, 0.34],
    [l - 0.05, -0.2, 0.36],
    [l - 0.1, -0.215, 0.27]
  ] as const)
    palka(s, x, y, z, h)
  zaba(s, l - 0.065, y, 0.175)
  return s
}

/** Gniazdo: kosz z gałęzi, z których każda sterczy trochę inaczej */
function gniazdo(s: Bryla, y: number, owoc: string): void {
  const g = GNIAZDO
  const n = 16
  s.as({gloss: 0}, () => {
    naczynie(
      s,
      [
        [g.half - 0.09, g.z - 0.06, y],
        [g.half - 0.02, g.z - 0.015, y + 0.09],
        [g.half, g.z, y + g.h]
      ],
      ['#6b4a2e', '#7d5836'],
      {x: g.x, n, gruba: 0.035, srodek: '#4a3220', dno: '#3a281a', brzeg: '#96703f'}
    )
    const patyk = (i: number, ile: number): void => {
      const h = hash(i, 53)
      const a = ((i + chance(i, 7)) / ile) * Math.PI * 2
      const up = 0.03 + chance(i, 11) * (g.h - 0.015)
      const dl = 0.16 + (h & 7) * 0.012
      const at = (t: number, e: number): Vec => {
        const k = (up + e) / g.h
        const q = 0.005 + Math.abs(t) * 0.02
        const r = (v: number, d: number): number => v - d * Math.max(0, 1 - k) ** 1.4 + q
        const b = a + t * dl * 2.6
        return [g.x + Math.cos(b) * r(g.half, 0.085), y + Math.max(0.012, up + e), -Math.sin(b) * r(g.z, 0.055)]
      }
      const skos = (chance(i, 13) - 0.5) * 0.09
      wire(s, [at(-1, -skos), at(0, 0), at(1, skos)], 0.017, ['#8a6238', '#a87c48', '#6f4c2c', '#b98d58'][h % 4]!)
    }
    for (let i = 0; i < 12; i++) patyk(i, 12)
    s.drobne(() => {
      for (let i = 12; i < 38; i++) patyk(i, 26)
      // Gałązki żurawiny wplecione w brzeg
      for (let i = 0; i < 8; i++) {
        const a = ((i + 0.3) / 8) * Math.PI * 2
        const at = (q: number, e: number, h: number): Vec => [
          g.x + Math.cos(a + e) * (g.half + q),
          y + g.h + h,
          -Math.sin(a + e) * (g.z + q)
        ]
        listek(s, [at(0.01, -0.1, -0.02), at(0.026, 0, -0.05), at(0.012, 0.1, -0.015), at(0, 0, 0.012)], i % 2 ? '#4f8038' : '#6a9a48')
        const [bx, by, bz] = at(0.018, 0.14, -0.035)
        s.as({gloss: 0.8}, () => s.ico(bx, by, bz, 0.017, owoc))
      }
    })
  })
}

function ptak(s: Bryla, x: number, y: number, c: Part['c']): void {
  const [pioro, jasne, czarne] = [c.body, shade(c.body, 1.25), c.roof]
  const noga = '#3a3d45'
  // Tułów wisi nisko, żeby starczyło miejsca na długą szyję
  const t = y - 0.05
  // Noga robocza i ta w zapasie
  s.as({gloss: 0.2}, () => {
    beam(s, [x, y + 0.1, 0], [x - 0.012, y + 0.225, 0], 0.022, noga, 5)
    beam(s, [x - 0.012, y + 0.215, 0], [x + 0.005, t + 0.4, 0], 0.026, noga, 5)
    s.ico(x - 0.012, y + 0.22, 0, 0.021, shade(noga, 1.3))
    beam(s, [x + 0.01, t + 0.4, 0.045], [x + 0.095, t + 0.285, 0.05], 0.026, noga, 5)
    beam(s, [x + 0.095, t + 0.285, 0.05], [x - 0.005, t + 0.262, 0.052], 0.022, noga, 5)
    s.ico(x + 0.095, t + 0.285, 0.05, 0.02, shade(noga, 1.3))
  })
  kalosz(s, [x, y, 0], 0, c.accent)
  kalosz(s, [x - 0.08, t + 0.272, 0.052], -1.25, c.accent)
  s.as({gloss: 0.15}, () => {
    cialo(
      s,
      [
        [x - 0.19, 0, 0, t + 0.45],
        [x - 0.14, 0.055, 0.06, t + 0.44],
        [x - 0.05, 0.105, 0.1, t + 0.43],
        [x + 0.05, 0.115, 0.105, t + 0.445],
        [x + 0.13, 0.08, 0.075, t + 0.48],
        [x + 0.17, 0.042, 0.042, t + 0.515]
      ],
      (k, i) => shade(i > 5 ? shade(pioro, 0.85) : pioro, [1.1, 1, 1.05, 1.1, 1.15][k]! * (i % 2 ? 1 : 0.96)),
      {n: 10}
    )
    // Skrzydła w trzech rzędach piór, lotki czarne
    both(side => {
      for (const [row, ile, kolor] of [
        [0, 4, czarne],
        [1, 4, jasne],
        [2, 3, pioro]
      ] as const)
        for (let i = 0; i < ile; i++) {
          const u = i / (ile - 1)
          const a = x + 0.085 - row * 0.005 - u * 0.12 + row * 0.03
          const h = t + 0.5 - u * 0.02 + row * 0.014
          const z = side * (0.094 + row * 0.011 - u * 0.012)
          const dl = 0.17 - row * 0.045
          const k = shade(kolor, 1 - (i % 2) * 0.1)
          listek(
            s,
            [
              [a, h, z],
              [a - dl * 0.5, h - 0.075, z + side * 0.012],
              [a - dl, h - 0.085 + u * 0.03, z],
              [a - dl * 0.55, h - 0.01, z]
            ],
            k,
            k
          )
        }
    })
    // Pióropusz z tyłu
    s.as({sway: 0.05}, () => {
      for (let i = 0; i < 7; i++) {
        const e = (i - 3) / 3
        listek(
          s,
          [
            [x - 0.12, t + 0.5 - Math.abs(e) * 0.03, e * 0.05],
            [x - 0.2, t + 0.46 - Math.abs(e) * 0.02, e * 0.11 + 0.022],
            [x - 0.25 + Math.abs(e) * 0.03, t + 0.33 + (i % 2) * 0.03, e * 0.13],
            [x - 0.2, t + 0.45 - Math.abs(e) * 0.02, e * 0.11 - 0.022]
          ],
          i % 2 ? czarne : shade(czarne, 1.5),
          shade(czarne, 0.8)
        )
      }
    })
  })
  // Szyja i głowa: pochyla się nad gniazdem i sprawdza, czy owoców nie ubyło
  const [sx, sy] = [x + 0.14, t + 0.5]
  s.ruch('wahacz', sx, sy, 0.13, () => {
    const [hx, hy] = [x + 0.25, y + 0.712]
    s.as({gloss: 0.15}, () => {
      s.tube(
        [
          [sx - 0.01, sy, 0],
          [sx + 0.05, sy + 0.06, 0],
          [sx + 0.045, sy + 0.135, 0]
        ],
        0.045,
        shade(pioro, 1.12),
        {sides: 7, r2: 0.032}
      )
      s.tube(
        [
          [sx + 0.046, sy + 0.13, 0],
          [sx + 0.03, sy + 0.2, 0],
          [sx + 0.05, sy + 0.25, 0],
          [hx, hy, 0]
        ],
        0.032,
        czarne,
        {sides: 7, r2: 0.03}
      )
      s.ico(hx, hy, 0, 0.046, [czarne, shade(czarne, 1.4)], {squash: 0.9})
      // Czerwona czapeczka
      s.ico(hx + 0.002, hy + 0.024, 0, 0.033, [c.accent, shade(c.accent, 1.2)], {squash: 0.7})
      // Dziób z owocem na końcu
      const f = frame([hx + 0.03, hy - 0.004, 0], [0.93, -0.37, 0], [0.37, 0.93, 0])
      turned(
        s,
        f,
        [
          [0.022, 0],
          [0.014, 0.06],
          [0.005, 0.175]
        ],
        5,
        ['#d9b060', '#e8c67c']
      )
      const [bx, by, bz] = place(f, 0, -0.004, 0.185)
      s.as({gloss: 0.8}, () => s.ico(bx, by, bz, 0.024, BARWY.zurawina))
      // Szalik
      const k = frame([sx + 0.045, sy + 0.085, 0], [0.1, 1, 0], [1, 0, 0])
      turned(
        s,
        k,
        [
          [0.036, -0.018],
          [0.052, -0.006],
          [0.05, 0.014],
          [0.034, 0.024]
        ],
        8,
        [shade(c.accent, 0.8), c.accent, shade(c.accent, 1.15)]
      )
      s.as({sway: 0.06}, () => {
        for (const e of [1, -1])
          listek(
            s,
            [
              [sx + 0.012, sy + 0.095, e * 0.02],
              [sx - 0.07, sy + 0.075 - (e > 0 ? 0 : 0.03), e * 0.05 + 0.02],
              [sx - 0.075, sy + 0.035 - (e > 0 ? 0 : 0.03), e * 0.05 + 0.012],
              [sx + 0.006, sy + 0.06, e * 0.022]
            ],
            c.accent
          )
      })
    })
    s.drobne(() => {
      for (const e of [1, -1]) {
        const o = frame([hx + 0.018, hy + 0.006, e * 0.039], [0.35, 0.1, e])
        drum(s, o, 0.0125, 0.006, 7, '#f2b53a')
        drum(s, {...o, o: place(o, 0, 0, 0.006)}, 0.0065, 0.002, 5, '#15161c')
        listek(
          s,
          [
            [hx - 0.01, hy - 0.002, e * 0.044],
            [sx + 0.022, sy + 0.215, e * 0.034],
            [sx + 0.03, sy + 0.165, e * 0.033],
            [hx - 0.045, hy - 0.022, e * 0.042]
          ],
          '#f4f1e8',
          '#f4f1e8'
        )
      }
    })
  })
}

/** Gumowy kalosz; `obrot` pochyla go w płaszczyźnie burty */
function kalosz(s: Bryla, [x, y, z]: Vec, obrot: number, kolor: string): void {
  const [cos, sin] = [Math.cos(obrot), Math.sin(obrot)]
  const at = (a: number, h: number, w: number): Vec => [x + a * cos - h * sin, y + a * sin + h * cos, z + w]
  s.as({gloss: 0.9}, () => {
    const f = frame(at(0, 0.02, 0), [-sin, cos, 0], [cos, sin, 0])
    turned(
      s,
      f,
      [
        [0.03, 0],
        [0.03, 0.075],
        [0.037, 0.08],
        [0.037, 0.094],
        [0, 0.094]
      ],
      7,
      [kolor, shade(kolor, 1.3), shade(kolor, 1.3), '#3a2420']
    )
    const g = frame(at(-0.03, 0.022, 0), [cos, sin, 0], [-sin, cos, 0])
    turned(
      s,
      g,
      [
        [0, 0],
        [0.026, 0.006],
        [0.031, 0.06],
        [0.02, 0.095],
        [0, 0.1]
      ],
      6,
      [kolor, kolor, shade(kolor, 1.12), kolor]
    )
  })
}

/** Pałka wodna z dwoma liśćmi */
function palka(s: Bryla, x: number, y: number, z: number, h: number): void {
  s.as({sway: 0.04}, () => {
    beam(s, [x, y, z], [x + 0.01, y + h, z], 0.01, '#7d9a4a')
    s.cylinder(x + 0.008, y + h - 0.1, z, 0.02, 0.085, '#6b4426', {sides: 6, r2: 0.018, top: '#8a5a34'})
    for (const e of [1, -1])
      listek(
        s,
        [
          [x - 0.01, y, z],
          [x + 0.012, y, z],
          [x + e * 0.045, y + h * 0.62, z + 0.008]
        ],
        e > 0 ? '#6a9438' : '#86ae4c'
      )
  })
}

/** Żaba, która wolałaby siedzieć gdzie indziej */
function zaba(s: Bryla, x: number, y: number, z: number): void {
  const [k, jasna] = ['#5f9a34', '#86bf52']
  s.as({gloss: 0.6}, () => {
    s.ico(x, y + 0.034, z, 0.05, [k, jasna], {squash: 0.72, flat: 0.95})
    s.drobne(() => {
      for (const e of [1, -1]) {
        s.ico(x + 0.018, y + 0.074, z + e * 0.022, 0.018, k)
        s.ico(x + 0.027, y + 0.078, z + e * 0.024, 0.012, '#fbf7ea')
        s.box(x + 0.037, y + 0.074, z + e * 0.024, 0.005, 0.011, 0.007, '#15161c')
        s.ico(x - 0.02, y + 0.018, z + e * 0.044, 0.024, jasna, {squash: 0.7})
        s.box(x + 0.035, y, z + e * 0.032, 0.034, 0.01, 0.018, jasna)
      }
      // Skrzywiona mina
      wire(
        s,
        [
          [x + 0.04, y + 0.03, z + 0.024],
          [x + 0.05, y + 0.037, z],
          [x + 0.04, y + 0.03, z - 0.024]
        ],
        0.005,
        '#2f4f1c'
      )
    })
  })
}

// --- Słój konfitur ---

const OS = 0.185 + 0.305
/** Profil szkła od dna do szyjki: gdzie i jaki promień */
const SZKLO = [
  [-0.625, 0.215],
  [-0.6, 0.252],
  [-0.54, 0.268],
  [0.27, 0.268],
  [0.345, 0.245],
  [0.385, 0.21],
  [0.415, 0.205]
] as const
const promien = (x: number): number => {
  const k = Math.max(0, SZKLO.findIndex(([a]) => a >= x) - 1)
  const [[x0, r0], [x1, r1]] = [SZKLO[k]!, SZKLO[k + 1]!]
  return r0 + ((r1 - r0) * (x - x0)) / (x1 - x0)
}
const zebro = (x: number, r: number): Zebro => [x, r, r, OS]

/** Słój leży na drewnianych kołyskach: pokrywka w kratkę na sznurku, etykieta, łyżka na wierzchu i kanapka z przodu */
function konfitura(p: Part): Bryla {
  const {c} = p
  const {s, l, y} = podwozie(p, '#6b4a34', '#b08a5e')
  const szyba = c.roof
  // Bliższej ścianki nie widać, więc rysuje się tylko ta po drugiej stronie, od środka: dzięki temu słój jest przezroczysty
  s.as({gloss: 0.9}, () => {
    cialo(
      s,
      SZKLO.map(([x, r]) => zebro(x, r)),
      (k, i) => shade(szyba, [0.8, 0.86, 0.92, 0.84, 0.78, 0.74][k]! * (i % 2 ? 1 : 0.97)),
      {n: 18, wnetrze: true}
    )
    const dno = frame([-0.622, OS, 0], [1, 0, 0])
    flat(s, dno, circle(0.215, 18), shade(szyba, 0.78))
    // Grube dno, pierścień przy szyjce i paski światła
    cialo(
      s,
      [zebro(-0.655, 0), zebro(-0.64, 0.17), zebro(-0.655, 0.2), zebro(-0.648, 0.235), zebro(-0.612, 0.258), zebro(-0.59, 0.262)],
      (k, i) => shade(szyba, [0.72, 0.82, 1.06, 0.95, 1.08][k]! * (i % 3 ? 1 : 0.94)),
      {n: 18}
    )
    cialo(s, [zebro(0.335, 0.25), zebro(0.345, 0.256), zebro(0.358, 0.244)], [shade(szyba, 1.1), shade(szyba, 0.95)], {n: 18})
    for (const [i, w, x0, x1] of [
      [2.1, 0.22, -0.56, 0.26],
      [2.75, 0.1, -0.5, 0.1],
      [6.7, 0.22, -0.56, 0.26],
      [6.15, 0.1, -0.5, 0.1],
      [-1.9, 0.14, -0.5, 0.2],
      [-7.1, 0.14, -0.5, 0.2]
    ] as const) {
      const at = (x: number, e: number): Vec => {
        const a = ((i + e * w) / 18) * Math.PI * 2
        return [x, OS + Math.sin(a) * 0.2695, Math.cos(a) * 0.2695]
      }
      s.quad(at(x0, -1), at(x1, -1), at(x1 - 0.03, 1), at(x0 + 0.03, 1), '#ffffff')
    }
  })
  // Etykieta
  both(side => {
    const od = side > 0 ? -0.5 : 4.5
    s.as({gloss: 0.1}, () => {
      cialo(s, [zebro(-0.37, 0.274), zebro(0.12, 0.274)], c.accent, {n: 12, od, do: od + 2})
      s.drobne(() => {
        const f = frame([-0.125, OS, side * 0.2647], [0, 0, side])
        const g = frame([-0.125, OS + 0.137, side * 0.229], [0, 0.5, side * 0.866])
        for (const b of [-0.058, 0.062]) pane(s, f, 0, b, 0.45, 0.007, c.body, 0.002)
        write(s, f, 'OD BABCI', 0.07, c.body, {lift: 0.002, bold: 1.3})
        for (const [a, b, r] of [
          [-0.03, -0.012, 0.03],
          [0.035, -0.02, 0.026],
          [0.008, 0.026, 0.024]
        ] as const) {
          flat(s, g, circle(r, 8, a, b), '#c4283a', 0.002)
          flat(s, g, circle(r * 0.25, 5, a + r * 0.35, b + r * 0.35), '#ffd9dc', 0.003)
        }
        for (const e of [1, -1])
          flat(
            s,
            g,
            [
              [e * 0.055, 0.01],
              [e * 0.1 - 0.012, e > 0 ? -0.008 : 0.032],
              [e * 0.15, 0.022],
              [e * 0.1 + 0.012, e > 0 ? 0.032 : -0.008]
            ],
            '#5f8f3a',
            0.002
          )
      })
    })
  })
  pokrywka(s, c)
  // Kołyski
  s.as({gloss: 0.3}, () => {
    for (const x of [-0.45, 0.18]) {
      s.box(x, y, 0, 0.07, 0.04, 0.44, '#8a5a34', {top: '#a8713f'})
      both(side => {
        const q = (a: number, h: number, z: number): Vec => [x + a, y + h, side * z]
        for (const [z0, z1, h0, h1] of [[0.12, 0.215, 0.07, 0.15]] as const) {
          const gora = [q(-0.035, h0, z0), q(0.035, h0, z0), q(0.035, h1, z1), q(-0.035, h1, z1)] as const
          const bok = [q(-0.035, 0.03, z1), q(0.035, 0.03, z1), q(0.035, h1, z1), q(-0.035, h1, z1)] as const
          if (side > 0) s.quad(gora[3], gora[2], gora[1], gora[0], '#a8713f').quad(bok[0], bok[1], bok[2], bok[3], '#8a5a34')
          else s.quad(gora[0], gora[1], gora[2], gora[3], '#a8713f').quad(bok[3], bok[2], bok[1], bok[0], '#8a5a34')
          for (const e of [1, -1]) {
            const sciana = [q(e * 0.035, 0.03, z0), q(e * 0.035, 0.03, z1), q(e * 0.035, h1, z1), q(e * 0.035, h0, z0)]
            const na = e * side > 0 ? sciana.reverse() : sciana
            s.quad(na[0]!, na[1]!, na[2]!, na[3]!, '#7a4e2c')
          }
        }
      })
    }
  })
  lyzka(s, c)
  kanapka(s, l - 0.075, y)
  return s
}

/** Ściereczka w kratkę na pokrywce: krążek z przodu, falbana za sznurkiem i kokarda */
function pokrywka(s: Bryla, c: Part['c']): void {
  const n = 20
  const krata = (i: number, k: number): string => ((i + k) % 2 ? c.body : c.accent)
  const at = (i: number, x: number, r: number): Vec => {
    const a = (i / n) * Math.PI * 2
    return [x, OS + Math.sin(a) * r, Math.cos(a) * r]
  }
  s.as({gloss: 0.1}, () => {
    for (let i = 0; i < n; i++) {
      // Falbana rozchodzi się za sznurkiem i faluje
      const [x0, r0, x1, r1] = i % 2 ? [0.335, 0.278, 0.35, 0.25] : [0.35, 0.25, 0.335, 0.278]
      const [a, b, d, e] = [at(i, x0, r0), at(i, 0.418, 0.222), at(i + 1, 0.418, 0.222), at(i + 1, x1, r1)]
      s.quad(a, b, d, e, shade(krata(i, 0), 0.85)).quad(e, d, b, a, krata(i, 0))
      s.quad(at(i, 0.43, 0.225), at(i, 0.475, 0.235), at(i + 1, 0.475, 0.235), at(i + 1, 0.43, 0.225), krata(i, 1))
      s.quad(at(i, 0.475, 0.235), at(i, 0.5, 0.212), at(i + 1, 0.5, 0.212), at(i + 1, 0.475, 0.235), krata(i, 0))
    }
    const f = frame([0.5, OS, 0], [1, 0, 0])
    flat(s, f, circle(0.212, n), c.accent)
    s.drobne(() => {
      const bok = 0.061
      for (let i = -3; i <= 3; i++)
        for (let k = -3; k <= 3; k++) {
          const wKole = Math.hypot(Math.abs(i) + 0.5, Math.abs(k) + 0.5) * bok < 0.214
          if ((i + k) % 2 && wKole) pane(s, f, i * bok, k * bok, bok, bok, c.body, 0.002)
        }
    })
    // Sznurek z kokardą
    cialo(
      s,
      [
        [0.414, 0.221, 0.221, OS],
        [0.418, 0.234, 0.234, OS],
        [0.43, 0.234, 0.234, OS],
        [0.435, 0.221, 0.221, OS]
      ],
      ['#a8803f', '#d6ad66', '#b98f4a'],
      {n: 14}
    )
    const [kx, ky] = [0.424, OS + 0.236]
    for (const e of [1, -1]) {
      wire(
        s,
        [
          [kx, ky, 0],
          [kx + 0.01, ky + 0.045, e * 0.045],
          [kx + 0.005, ky + 0.018, e * 0.088],
          [kx, ky, 0]
        ],
        0.015,
        '#d6ad66',
        4
      )
      lina(s, [kx, ky, 0], [kx + 0.06, ky - 0.055, e * 0.09], -0.012, 0.012, '#c49a52', 3)
    }
    s.ico(kx, ky + 0.004, 0, 0.018, '#b98f4a')
  })
}

/** Łyżka przywiązana na wierzchu, jeszcze z konfiturą */
function lyzka(s: Bryla, c: Part['c']): void {
  const top = OS + 0.277
  s.as({gloss: 1}, () => {
    const stal = '#c9d0d8'
    const at = (x: number, w: number, h: number): [Vec, Vec] => [
      [x, top + h, w],
      [x, top + h, -w]
    ]
    const trzonek = [
      at(-0.58, 0.02, 0.014),
      at(-0.54, 0.03, 0.006),
      at(-0.44, 0.022, 0.004),
      at(-0.16, 0.012, 0.006),
      at(-0.08, 0.014, 0.012)
    ]
    for (let i = 0; i < trzonek.length - 1; i++) {
      const [[a, b], [d, e]] = [trzonek[i]!, trzonek[i + 1]!]
      s.quad(a, d, e, b, i % 2 ? stal : shade(stal, 1.1))
      s.quad(b, e, d, a, shade(stal, 0.7))
    }
    // Czerpak
    owal(
      s,
      [
        [0.05, 0.035, top - 0.006],
        [0.092, 0.062, top + 0.012],
        [0.1, 0.068, top + 0.028],
        [0.088, 0.058, top + 0.028]
      ],
      [shade(stal, 0.75), stal, shade(stal, 1.15)],
      {x: 0, n: 12}
    )
    owal(
      s,
      [
        [0.09, 0.06, top + 0.026],
        [0.05, 0.034, top + 0.046],
        [0, 0, top + 0.05]
      ],
      [BARWY.zurawina[2]!, BARWY.zurawina[0]!],
      {x: 0.005, n: 10}
    )
    s.drobne(() => {
      for (const [a, b] of [
        [-0.02, 0.015],
        [0.03, -0.014],
        [0.045, 0.02]
      ] as const)
        s.ico(a, top + 0.045, b, 0.02, BARWY.zurawina)
    })
  })
  // Gumki trzymają trzonek i sięgają do kołysek
  s.drobne(() => {
    for (const x of [-0.45, 0.18]) {
      const a = (k: number): Vec => {
        const q = Math.PI / 2 + k * 0.56
        return [x, OS + Math.sin(q) * 0.279 + (k ? 0 : 0.016), Math.cos(q) * 0.279]
      }
      for (let i = -4; i < 4; i++) beam(s, a(i), a(i + 1), 0.014, c.body, 4)
    }
  })
}

/** Kromka z konfiturą, nadgryziona */
function kanapka(s: Bryla, x: number, y: number): void {
  const ksztalt: readonly (readonly [number, number])[] = [
    [-0.11, 0],
    [0.11, 0],
    [0.115, 0.13],
    [0.085, 0.15],
    [0.05, 0.145],
    [0.03, 0.175],
    [-0.01, 0.185],
    [-0.02, 0.215],
    [-0.09, 0.205],
    [-0.125, 0.165],
    [-0.11, 0.13]
  ]
  // Kromka oparta o słój, posmarowaną stroną do przodu
  const f = frame([x + 0.03, y, 0], [0.97, 0.24, 0], [-0.24, 0.97, 0])
  const tyl = {...f, o: place(f, 0, 0, -0.04), r: [-f.r[0], -f.r[1], -f.r[2]] as Vec, n: [-f.n[0], -f.n[1], -f.n[2]] as Vec}
  s.as({gloss: 0.05}, () => {
    flat(s, f, ksztalt, '#efd49c')
    flat(s, tyl, ksztalt.map(([a, b]): [number, number] => [-a, b]).reverse(), '#e2c084')
    for (let i = 0; i < ksztalt.length; i++) {
      const [a, b] = [ksztalt[i]!, ksztalt[(i + 1) % ksztalt.length]!]
      s.quad(place(f, ...a, -0.04), place(f, ...b, -0.04), place(f, ...b), place(f, ...a), i > 2 && i < 7 ? '#f4dfae' : '#a8682c')
    }
  })
  s.as({gloss: 0.9}, () => {
    flat(
      s,
      f,
      ksztalt.map(([a, b]): [number, number] => [a * 0.82, 0.014 + b * 0.85]),
      BARWY.zurawina[0]!,
      0.008
    )
    s.drobne(() => {
      for (const [a, b] of [
        [-0.05, 0.12],
        [0.05, 0.07],
        [-0.03, 0.05],
        [0.03, 0.12]
      ] as const) {
        const [px, py, pz] = place(f, a, b, 0.01)
        s.ico(px, py, pz, 0.019, BARWY.zurawina)
      }
    })
  })
}

/** Konfitura w słoju: poziome warstwy od dna, na każdej pływają owoce, a z boku widać je przez szkło */
function wSloju(s: Bryla): void {
  const n = 11
  const [x0, x1, luz] = [-0.595, 0.395, 0.014]
  const pola = [x0, -0.53, -0.37, -0.21, -0.05, 0.11, 0.27, 0.345, x1]
  const R = 0.268 - luz
  const m = BARWY.zurawina
  const ciemny = [shade(m[2]!, 0.72), shade(m[2]!, 0.9), m[2]!, m[0]!]
  const h = (k: number): number => -R * 0.985 + (k / n) * R * 1.93
  const z = (x: number, d: number): number => Math.sqrt(Math.max(0, (promien(x) - luz) ** 2 - d * d))
  for (let k = 0; k < n; k++) {
    const [d0, d1] = [h(k), h(k + 1)]
    s.ruch('sztuka', 0, 0, prog(k, n), () =>
      s.as({gloss: 0.9, neon: 0.1}, () => {
        for (let i = 0; i < pola.length - 1; i++) {
          const [a, b] = [pola[i]!, pola[i + 1]!]
          both(side => {
            const q = [
              [a, OS + d0, side * z(a, d0)],
              [b, OS + d0, side * z(b, d0)],
              [b, OS + d1, side * z(b, d1)],
              [a, OS + d1, side * z(a, d1)]
            ] as const
            const kolor = ciemny[hash(i, k, side + 3) % 4]!
            if (side > 0) s.quad(q[0], q[1], q[2], q[3], kolor)
            else s.quad(q[3], q[2], q[1], q[0], kolor)
          })
          const w = OS + d1
          s.quad([a, w, z(a, d1)], [b, w, z(b, d1)], [b, w, -z(b, d1)], [a, w, -z(a, d1)], shade(m[2]!, i % 2 ? 1 : 0.94))
        }
        for (const e of [1, -1]) {
          const x = e > 0 ? x1 : x0
          const [a, b] = [z(x, d0), z(x, d1)]
          s.quad([x, OS + d0, e * a], [x, OS + d0, -e * a], [x, OS + d1, -e * b], [x, OS + d1, e * b], ciemny[k % 2]!)
        }
        for (let i = 0; i < 8; i++) {
          const g = hash(i, k, 21)
          const x = x0 + 0.08 + ((i + (g & 15) / 15) / 8) * 0.86
          const bok = z(x, d1) - 0.03
          if (bok < 0.02) continue
          s.cylinder(x, OS + d1 - 0.004, ((((g >>> 5) & 31) / 31) * 2 - 1) * bok, 0.03, 0.024, m[g % 2]!, {sides: 5, r2: 0})
        }
      })
    )
  }
}

export const ZURAWINA: Projekty = {
  'towarowy-zuraw': {
    model: zuraw,
    towar: s =>
      owoce(s, {
        x: GNIAZDO.x,
        half: GNIAZDO.half - 0.04,
        z: GNIAZDO.z - 0.038,
        dno: 0.235,
        y: 0.375,
        czub: 0.085,
        ile: 38,
        r: 0.04,
        dolem: [0.9, 0.78],
        barwy: BARWY.zurawina,
        tlo: '#7d1826',
        gloss: 0.8
      })
  },
  'towarowy-konfitura': {model: konfitura, towar: wSloju}
}
