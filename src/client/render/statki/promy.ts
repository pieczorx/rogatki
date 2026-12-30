import {Shape, shade, type Vec} from '../kit.ts'
import {beam, stick} from '../models/tools.ts'
import type {Kadlub, Lodz, ProjektStatku} from './lodz.ts'
import {
  bandera,
  beczka,
  BIEL,
  CZERN,
  CZERWIEN,
  DREWNO,
  DREWNO_J,
  graniak,
  kolo,
  komin,
  kopula,
  kotwica,
  lampka,
  maszt,
  MOSIADZ,
  nadbudowka,
  odbijacze,
  plyta,
  polery,
  POMARANCZ,
  pozycyjne,
  radar,
  reling,
  relingBurt,
  rzut,
  skrzynia,
  sruba,
  STAL,
  STAL_C,
  SZYBA,
  szalupa,
  winda,
  wioslo,
  wspolna,
  zurawiki
} from './osprzet.ts'

// Promy i statki linii. Wymiary pokładów zgadzają się z polem `poklad` w katalogu: po tym samym kawałku blachy jeździ się i chodzi.

const ASFALT = '#5f636f'
const ZOLTY = '#f0bf2a'

/** Klapa na końcu pokładu. Opuszcza ją render/statki.ts, gdy prom stanie przy pomoście. */
export function klapa(a: Lodz, x: number, y: number, dl: number, pol: number, dir: 1 | -1, color = STAL_C): void {
  a.czesc(
    'rampa',
    wspolna(`klapa${dl}${pol}${color}`, () => {
      const s = new Shape().look({season: 'czysty', gloss: 0.3})
      s.box(dl / 2, -0.024, 0, dl, 0.024, pol * 2, color, {bottom: true})
      for (const z of [-0.66, -0.22, 0.22, 0.66]) s.box(dl / 2, 0, z * pol, dl * 0.86, 0.006, 0.03, shade(color, 1.25))
      return s.box(dl - 0.025, 0, 0, 0.05, 0.007, pol * 2, ZOLTY)
    }),
    x,
    y,
    0,
    {axis: 'z', turn: dir > 0 ? 0 : Math.PI}
  )
}

/** Linie pasów i żółte krawędzie na pokładzie dla aut */
export function pasy(a: Lodz, od: number, az: number, pol: number, y: number, ile: number): void {
  a.bliski(q => {
    const n = Math.max(3, Math.round((az - od) / 0.34))
    const dx = (az - od) / n
    const kreska = (x0: number, x1: number, z: number, w: number, c: string): void => {
      q.quad([x0, y + 0.004, z + w], [x1, y + 0.004, z + w], [x1, y + 0.004, z - w], [x0, y + 0.004, z - w], c)
    }
    for (let i = 1; i < ile; i++)
      for (let k = 0; k < n; k++) kreska(od + dx * (k + 0.2), od + dx * (k + 0.8), -pol + (pol * 2 * i) / ile, 0.008, BIEL)
    for (const m of [1, -1]) kreska(od + 0.05, az - 0.05, pol * m, 0.012, ZOLTY)
  })
}

/** Kadłub promu, który ma dwa dzioby: niskie końce i burty tylko w środku */
const dwudziob = (l: number, w: number, y: number, burta: number, o: Partial<Kadlub> = {}): Kadlub => ({
  l,
  w,
  draft: 0.2,
  plan: [
    [0, 0.78],
    [0.08, 0.94],
    [0.16, 1],
    [0.84, 1],
    [0.92, 0.94],
    [1, 0.78]
  ],
  deck: [
    [0, y],
    [1, y]
  ],
  sheer: [
    [0, y],
    [0.09, y],
    [0.12, y + burta],
    [0.88, y + burta],
    [0.91, y],
    [1, y]
  ],
  rake: [0.16, 0.16],
  flare: [0.96, 0.92],
  keel: 0.75,
  rail: BIEL,
  floor: ASFALT,
  planks: 2,
  thick: 0.045,
  gloss: 0.4,
  ...o
})

/** Ławka dla kilku osób, oparciem na `turn` = 0 w stronę rufy */
function lawka(s: Shape, x: number, y: number, z: number, w: number, color: string, wzdluz = false): void {
  if (wzdluz) {
    s.box(x, y, z, w, 0.05, 0.07, color, {bottom: true})
    s.box(x, y + 0.05, z + Math.sign(z) * 0.03, w, 0.055, 0.012, shade(color, 0.85))
  } else {
    s.box(x, y, z, 0.07, 0.05, w, color, {bottom: true})
    s.box(x - 0.035, y + 0.05, z, 0.012, 0.055, w, shade(color, 0.85))
  }
}

/** Dach na słupkach nad pokładem */
function wiata(a: Lodz, x0: number, x1: number, w: number, y: number, h: number, color: string, slupkow = 4): number {
  const {s} = a
  for (let i = 0; i < slupkow; i++)
    for (const m of [1, -1]) s.box(x0 + 0.05 + ((x1 - x0 - 0.1) * i) / (slupkow - 1), y, (w - 0.03) * m, 0.022, h, 0.022, BIEL)
  plyta(s, rzut(x0 - 0.04, x1 + 0.04, w, w, [0.08, 0.08], [0.08, 0.08]), y + h, 0.035, color)
  return y + h + 0.035
}

/** Wielka śmigła na pylonie: poduszkowiec pcha się powietrzem */
function smiglo(a: Lodz, x: number, y: number, z: number, h: number, r: number, color: string): void {
  const {s} = a
  graniak(
    s,
    rzut(x - 0.16, x + 0.1, 0.05, 0.05).map(([px, pz]) => [px, pz + z] as const),
    rzut(x - 0.1, x + 0.06, 0.035, 0.035).map(([px, pz]) => [px, pz + z] as const),
    y,
    y + h,
    color
  )
  s.barrel(x - 0.02, y + h, z, 0.07, 0.3, shade(color, 0.9), {along: 'x', sides: 7})
  a.czesc(
    'sruba',
    wspolna(`smiglo${r}`, () => {
      const q = new Shape().look({season: 'czysty', gloss: 0.6})
      q.barrel(0, 0, 0, 0.045, 0.08, CZERWIEN, {along: 'x', sides: 6})
      for (let i = 0; i < 4; i++) {
        const g = (i / 4) * Math.PI * 2
        beam(q, [0, Math.cos(g) * 0.04, Math.sin(g) * 0.04], [0, Math.cos(g) * r, Math.sin(g) * r], 0.07, 0.016, CZERN, {caps: true})
      }
      return q
    }),
    x + 0.16,
    y + h,
    z,
    {axis: 'x', rate: 4}
  )
}

/** Korba, którą przewoźnik ciągnie prom po linie: drewniane koło z rączką, kręci się razem z ruchem promu */
function korba(a: Lodz, x: number, y: number, z: number, r: number): void {
  a.czesc(
    'kolo',
    wspolna(`korba${r}`, () => {
      const q = new Shape().look({season: 'czysty', gloss: 0.3})
      const at = (i: number, k: number): Vec => [Math.cos((i / 8) * Math.PI * 2) * r * k, Math.sin((i / 8) * Math.PI * 2) * r * k, 0]
      for (let i = 0; i < 8; i++) {
        beam(q, at(i, 1), at(i + 1, 1), 0.03, 0.026, i % 2 ? DREWNO : DREWNO_J, {caps: true})
        if (i % 2) stick(q, at(i, 0), at(i, 1), 0.009, STAL_C)
      }
      q.barrel(0, 0, 0, 0.032, 0.08, MOSIADZ, {along: 'z', sides: 7})
      return stick(q, [r * 0.95, 0, 0], [r * 0.95, 0, 0.11], 0.014, CZERWIEN)
    }),
    x,
    y,
    z,
    {axis: 'z', rate: 0.8}
  )
}

/** Dłubane czółno: pięć takich pod wspólnym pokładem to tratwa flisacka */
const czolno = (l: number, w: number, hull: string): Kadlub => ({
  l,
  w,
  draft: 0.05,
  hull,
  plan: [
    [0, 0.72],
    [0.1, 1],
    [0.86, 1],
    [1, 0.5]
  ],
  deck: [
    [0, 0.05],
    [1, 0.05]
  ],
  sheer: [
    [0, 0.1],
    [0.8, 0.1],
    [1, 0.17]
  ],
  rake: [0.03, 0.14],
  keel: 0.8,
  under: shade(hull, 0.7),
  wale: shade(hull, 1.08),
  floor: shade(hull, 1.2),
  planks: 1,
  gloss: 0.15
})

export const PROMY: Record<string, ProjektStatku> = {
  pychowka: {
    k: {
      l: 1.9,
      w: 0.54,
      draft: 0.06,
      plan: [
        [0, 0.62],
        [0.14, 0.88],
        [0.42, 1],
        [0.72, 0.86],
        [0.9, 0.46],
        [1, 0.12]
      ],
      deck: [
        [0, 0.12],
        [0.2, 0.12],
        [0.2, 0.04],
        [0.82, 0.04],
        [0.82, 0.14],
        [1, 0.24]
      ],
      sheer: [
        [0, 0.17],
        [0.3, 0.14],
        [0.7, 0.15],
        [0.88, 0.2],
        [1, 0.3]
      ],
      rake: [0.06, 0.26],
      flare: [0.82, 0.56],
      keel: 0.85,
      under: '#33291f',
      floor: DREWNO_J,
      planks: 3,
      gloss: 0.2
    },
    rys(a) {
      const {s, color} = a
      a.kadlub()
      // Trzy ławki w poprzek i kosz z kanapkami, bo podróż potrwa
      for (const f of [0.36, 0.53, 0.7]) s.box(a.x(f), 0.105, 0, 0.09, 0.022, a.half(f) * 1.8, shade(color, 1.35), {bottom: true})
      a.bliski(q => {
        q.box(a.x(0.27), 0.04, -0.1, 0.11, 0.07, 0.09, '#c9a35a', {top: '#d2382c'})
        kolo(q, a.x(0.85), 0.165, 0, 0.05, 0)
        // Drugi kij leży wzdłuż burty
        stick(q, [a.x(0.24), 0.15, -0.21], [a.x(0.8), 0.19, -0.17], 0.011, '#e0b87c')
        lampka(q, a.x(0.95), 0.3, 0, 0.018)
        q.box(a.x(0.95), 0.2, 0, 0.014, 0.09, 0.014, STAL_C)
        for (const m of [1, -1]) q.box(a.x(0.12), 0.12, 0.12 * m, 0.012, 0.004, 0.1, shade(color, 0.7))
      })
      // Przewoźnik stoi na rufie i pcha długim kijem
      wioslo(a, a.x(0.12) + 0.092, 0.2, 0.13, 0.5, {inside: 0.16, up: 0.04, color: '#e0b87c', swing: 0.27, burty: [1]})
      bandera(a, a.x(0.02), 0.39, -0.1, 0.14, undefined, 0.24)
      a.miejsce(a.x(0.12), 0.12, 0)
        .miejsce(a.x(0.36), 0.13, 0.1, {sit: true})
        .miejsce(a.x(0.36), 0.13, -0.1, {sit: true})
        .miejsce(a.x(0.53), 0.13, 0.08, {sit: true})
        .miejsce(a.x(0.7), 0.13, -0.05, {sit: true, angle: Math.PI})
    }
  },

  splaw: {
    k: czolno(2.3, 0.18, DREWNO),
    rys(a) {
      const {s, color} = a
      // Pięć czółen spiętych w jedną tratwę, każde z trochę innego drzewa
      for (const i of [-2, -1, 0, 1, 2]) {
        const drewno = shade(color, 1 + ((i * i) % 3) * 0.07)
        a.plywak(czolno(2.3 - Math.abs(i) * 0.05, 0.176, drewno), 0, i * 0.165)
      }
      for (const x of [-0.72, 0.02, 0.76]) s.box(x, 0.1, 0, 0.05, 0.03, 0.82, DREWNO_J, {bottom: true})
      // Ławki w poprzek, a na nich turyści przodem do widoków
      for (const x of [-0.42, -0.08, 0.26]) {
        s.box(x, 0.15, 0, 0.1, 0.022, 0.72, '#e0b87c', {bottom: true})
        a.bliski(q => {
          for (const m of [1, -1]) q.box(x, 0.06, 0.3 * m, 0.08, 0.09, 0.03, DREWNO)
        })
      }
      a.bliski(q => {
        // Świerkowe gałązki na dziobie: od nich każda fala się rozmyśla
        for (const i of [-2, -1, 0, 1, 2])
          for (const [dz, h] of [
            [-0.035, 0.16],
            [0.035, 0.12]
          ] as const)
            q.cylinder(1 - Math.abs(i) * 0.03, 0.12, i * 0.165 + dz, 0.045, h, i % 2 ? '#2f6b3a' : '#3c7f45', {r2: 0.004, sides: 5})
        for (const x of [-0.72, 0.76]) for (const i of [-1.5, -0.5, 0.5, 1.5]) q.box(x, 0.128, i * 0.165, 0.06, 0.008, 0.02, '#d8c8a0')
        skrzynia(q, 0.54, 0.05, 0.16, 0.11, DREWNO_J, 0.2)
        beczka(q, 0.55, 0.05, -0.17, 0.05, '#a8553c')
      })
      wioslo(a, -0.92 + 0.092, 0.18, 0.13, 0.52, {inside: 0.16, up: 0.04, color: '#e0b87c', swing: 0.27, burty: [1]})
      bandera(a, -1.06, 0.39, -0.32, 0.15, ['#f4f1e8', '#2f78b7'], 0.3)
      a.miejsce(-0.92, 0.1, 0)
      for (const x of [-0.42, -0.08, 0.26]) for (const z of [0.24, -0.02]) a.miejsce(x, 0.175, z, {sit: true})
      a.miejsce(-0.42, 0.175, -0.27, {sit: true}).miejsce(0.26, 0.175, -0.27, {sit: true})
    }
  },

  korbowy: {
    k: dwudziob(1.9, 1.1, 0.14, 0.04, {
      draft: 0.09,
      floor: DREWNO_J,
      planks: 4,
      thick: 0.05,
      plan: [
        [0, 0.94],
        [0.05, 1],
        [0.95, 1],
        [1, 0.94]
      ]
    }),
    rys(a) {
      const {s, color} = a
      a.kadlub()
      for (const m of [1, -1] as const) klapa(a, 0.92 * m, 0.145, 0.4, 0.42, m, DREWNO)
      a.bliski(q => {
        // Deski ściągnięte klamrami, żeby auto wiedziało, dokąd dojechać
        for (const x of [-0.45, 0.45]) q.box(x, 0.14, 0, 0.03, 0.006, 0.84, '#8a5a33')
        for (const m of [1, -1])
          reling(
            q,
            [
              [-0.8, 0.18, 0.51 * m],
              [0.8, 0.18, 0.51 * m]
            ],
            0.17,
            color,
            {step: 0.4, r: 0.012}
          )
        kolo(q, -0.55, 0.29, 0.52, 0.055, 1)
      })
      // Pomost przewoźnika za burtą, a na nim korba na drewnianym koźle
      s.box(0, 0.11, -0.6, 0.7, 0.05, 0.22, DREWNO, {bottom: true})
      for (const x of [0.13, 0.23]) beam(s, [x, 0.16, -0.67], [0.18, 0.43, -0.67], 0.03, 0.03, color, {caps: true})
      korba(a, 0.18, 0.43, -0.63, 0.13)
      // Lina od brzegu do brzegu idzie przez bloczki na dwóch słupkach
      for (const m of [1, -1]) {
        s.box(0.72 * m, 0.16, -0.55, 0.05, 0.28, 0.05, color)
        s.barrel(0.72 * m, 0.41, -0.58, 0.06, 0.03, MOSIADZ, {along: 'z', sides: 8})
        stick(s, [0.72 * m, 0.47, -0.6], [1.2 * m, -0.03, -0.6], 0.01, '#d8c8a0')
      }
      stick(s, [-0.72, 0.47, -0.6], [0.72, 0.47, -0.6], 0.01, '#d8c8a0')
      // Daszek z desek na deszcz i lampa na wieczorne kursy
      for (const x of [-0.24, 0.02]) s.box(x, 0.16, -0.68, 0.024, 0.48, 0.024, DREWNO)
      s.box(-0.11, 0.64, -0.62, 0.4, 0.03, 0.26, shade(color, 0.82), {bottom: true})
      a.bliski(q => lampka(q, -0.11, 0.61, -0.62, 0.022))
      pozycyjne(a, -0.11, 0.685, -0.62, 0.016)
      a.miejsce(-0.02, 0.16, -0.6)
        .miejsce(-0.5, 0.14, 0.44, {angle: 1.57})
        .miejsce(0.5, 0.14, 0.44, {angle: 1.57})
        .miejsce(-0.62, 0.14, -0.44, {angle: -1.57})
    }
  },

  przeprawa: {
    k: dwudziob(2.4, 1.3, 0.15, 0.05, {
      draft: 0.12,
      floor: DREWNO_J,
      planks: 4,
      thick: 0.06,
      plan: [
        [0, 0.9],
        [0.06, 1],
        [0.94, 1],
        [1, 0.9]
      ]
    }),
    rys(a) {
      const {s, color} = a
      a.kadlub()
      for (const m of [1, -1] as const) klapa(a, 1.16 * m, 0.155, 0.46, 0.42, m, DREWNO)
      pasy(a, -1.12, 1.12, 0.44, 0.15, 2)
      a.bliski(q => {
        for (const m of [1, -1])
          reling(
            q,
            [
              [-1.0, 0.2, 0.6 * m],
              [1.0, 0.2, 0.6 * m]
            ],
            0.19,
            DREWNO,
            {step: 0.25, r: 0.011}
          )
        for (const m of [1, -1]) kolo(q, 0.62 * m, 0.33, 0.62 * m, 0.06, m as 1 | -1)
      })
      // Budka przewoźnika wisi za burtą, żeby nie zabierać miejsca kozom
      s.box(0.04, 0.13, -0.68, 0.42, 0.05, 0.3, DREWNO, {bottom: true})
      const [x0, x1, z0, z1] = [-0.14, 0.22, -0.81, -0.57]
      const obrys = [
        [x0, z1],
        [x1, z1],
        [x1, z0],
        [x0, z0]
      ] as const
      graniak(s, obrys, obrys, 0.18, 0.32, color)
      for (const x of [x0 + 0.015, x1 - 0.015]) for (const z of [z0 + 0.015, z1 - 0.015]) s.box(x, 0.32, z, 0.025, 0.24, 0.025, BIEL)
      plyta(
        s,
        [
          [x0 - 0.06, z1 + 0.05],
          [x1 + 0.06, z1 + 0.05],
          [x1 + 0.06, z0 - 0.05],
          [x0 - 0.06, z0 - 0.05]
        ],
        0.56,
        0.03,
        shade(color, 0.8)
      )
      // Lina, po której prom chodzi od brzegu do brzegu
      for (const m of [1, -1]) {
        s.box(0.86 * m, 0.2, -0.6, 0.05, 0.3, 0.05, STAL_C)
        s.barrel(0.86 * m, 0.47, -0.6, 0.075, 0.03, MOSIADZ, {along: 'z', sides: 8})
        stick(s, [0.86 * m, 0.54, -0.6], [1.5 * m, -0.04, -0.6], 0.011, '#d8c8a0')
      }
      stick(s, [-0.86, 0.54, -0.6], [0.86, 0.54, -0.6], 0.011, '#d8c8a0')
      a.bliski(q => {
        lampka(q, 0.04, 0.54, -0.69, 0.022)
        q.box(0.04, 0.6, -0.69, 0.02, 0.1, 0.02, STAL_C)
      })
      pozycyjne(a, 0.04, 0.68, 0.0, 0.018)
      a.miejsce(0.03, 0.18, -0.69)
        .miejsce(-0.55, 0.15, 0.5, {angle: 1.57})
        .miejsce(0.4, 0.15, 0.5, {angle: 1.57})
        .miejsce(-0.8, 0.15, -0.48, {angle: -1.57})
        .miejsce(0.7, 0.15, -0.48, {angle: -1.57})
    }
  },

  flisak: {
    k: dwudziob(3.2, 1.3, 0.16, 0.1),
    rys(a) {
      const {s, color} = a
      a.kadlub()
      a.napis('FLISAK', 0.5, 0.17, 0.085, BIEL)
      for (const m of [1, -1] as const) klapa(a, 1.56 * m, 0.165, 0.5, 0.46, m)
      pasy(a, -1.5, 1.5, 0.46, 0.16, 2)
      a.bliski(q => {
        for (const m of [1, -1])
          for (const [x0, x1] of [
            [-1.16, -0.34],
            [0.34, 1.16]
          ] as const)
            reling(
              q,
              [
                [x0, 0.26, 0.6 * m],
                [x1, 0.26, 0.6 * m]
              ],
              0.13,
              ZOLTY,
              {step: 0.2, r: 0.009}
            )
      })
      // Sterówka na bramie nad pokładem: widać z niej oba brzegi i kto nie skasował biletu
      for (const m of [1, -1]) {
        s.box(0, 0.16, 0.56 * m, 0.5, 0.42, 0.15, BIEL)
        s.box(0, 0.2, 0.64 * m, 0.3, 0.26, 0.012, shade(color, 0.9))
        a.bliski(q => kolo(q, 0.34 * m, 0.42, 0.655 * m, 0.055, m as 1 | -1))
      }
      s.box(0, 0.58, 0, 0.44, 0.05, 1.27, color, {bottom: true})
      const top = nadbudowka(a, {
        x0: -0.2,
        x1: 0.2,
        w0: 0.24,
        y: 0.63,
        h: 0.27,
        front: -0.03,
        back: -0.03,
        cut: [0.06, 0.06],
        tyl: [0.06, 0.06],
        color: BIEL,
        roof: color,
        over: 0.04,
        okna: {v: [0.36, 0.86], step: 0.1, gap: 0.02, lit: 1}
      })
      radar(a, 0, top + 0.12, 0, 0.18)
      s.box(0, top, 0, 0.03, 0.12, 0.03, STAL_C)
      komin(a, 0, 0.63, 0.5, 0.05, 0.3, [color, BIEL], {lean: 0, sides: 7, dym: 0.35})
      odbijacze(a, [0.2, 0.36, 0.64, 0.8], 'opona', 0.055)
      a.bliski(q => {
        for (const m of [1, -1]) {
          polery(q, 1.28 * m, 0.16, 0.54, 0.02)
          polery(q, 1.28 * m, 0.16, -0.54, 0.02)
          lampka(q, 0.24 * m, 0.56, 0, 0.026)
        }
      })
      pozycyjne(a, 0, 0.65, 0.6, 0.02)
      bandera(a, -0.02, top + 0.3, 0.16, 0.2, undefined, 0.3)
      a.miejsce(0.04, 0.6, 0)
        .miejsce(-0.62, 0.16, 0.52, {angle: 1.57})
        .miejsce(0.75, 0.16, 0.52, {angle: 1.57})
        .miejsce(-0.95, 0.16, -0.52, {angle: -1.57})
        .miejsce(0.55, 0.16, -0.52, {angle: -1.57})
        .miejsce(1.05, 0.16, -0.5, {angle: 0.4})
    }
  },

  fiord: {
    k: dwudziob(6.5, 1.9, 0.2, 0.34, {
      draft: 0.3,
      wale: '#1f8f5f',
      plan: [
        [0, 0.7],
        [0.05, 0.84],
        [0.13, 1],
        [0.87, 1],
        [0.95, 0.84],
        [1, 0.7]
      ],
      sheer: [
        [0, 0.2],
        [0.07, 0.2],
        [0.11, 0.54],
        [0.89, 0.54],
        [0.93, 0.2],
        [1, 0.2]
      ]
    }),
    rys(a) {
      const {s, color} = a
      const pas = color === BIEL ? '#1f8f5f' : BIEL
      a.kadlub()
      a.pas(0.13, 0.87, 0.06, 0.11, pas, {n: 7})
      a.napis('ØJEJ', 0.5, 0.3, 0.2, pas)
      for (const m of [1, -1] as const) klapa(a, 3.2 * m, 0.205, 0.56, 0.62, m)
      pasy(a, -3.1, 3.1, 0.62, 0.2, 3)
      // Kasztele po bokach niosą salon pasażerski, a środkiem jadą auta
      for (const m of [1, -1]) {
        const obrys = [
          [-2.2, 0.68 * m],
          [2.2, 0.68 * m],
          [2.05, 0.93 * m],
          [-2.05, 0.93 * m]
        ] as const
        const p = m > 0 ? obrys.toReversed() : [...obrys]
        graniak(s, p, p, 0.2, 0.76, BIEL)
        a.bliski(q => {
          q.as({gloss: 0.8}, g => {
            for (let i = 0; i < 13; i++) {
              const x = -1.92 + i * 0.32
              const v: [Vec, Vec, Vec, Vec] = [
                [x - 0.11, 0.56, 0.937 * m],
                [x + 0.11, 0.56, 0.937 * m],
                [x + 0.11, 0.7, 0.937 * m],
                [x - 0.11, 0.7, 0.937 * m]
              ]
              if (m > 0) g.quad(...v, SZYBA, i % 4 ? 1 : 0)
              else g.quad(v[1], v[0], v[3], v[2], SZYBA, i % 3 ? 1 : 0)
            }
          })
          for (const x of [-2.45, 2.45])
            reling(
              q,
              [
                [x - 0.18, 0.54, 0.88 * m],
                [x + 0.18, 0.54, 0.88 * m]
              ],
              0.12,
              BIEL,
              {step: 0.18}
            )
        })
      }
      plyta(s, rzut(-2.25, 2.25, 0.95, 0.95, [0.2, 0.2], [0.2, 0.2]), 0.76, 0.05, BIEL, '#d5dade')
      const salon = nadbudowka(a, {
        x0: -1.15,
        x1: 1.15,
        w0: 0.62,
        y: 0.81,
        h: 0.3,
        front: 0.12,
        back: 0.12,
        cut: [0.24, 0.2],
        tyl: [0.24, 0.2],
        color: BIEL,
        roof: '#d5dade',
        over: 0.05,
        okna: {v: [0.3, 0.84], step: 0.16, gap: 0.02, lit: 0.8}
      })
      const top = nadbudowka(a, {
        x0: -0.32,
        x1: 0.32,
        w0: 0.42,
        y: salon,
        h: 0.27,
        front: -0.05,
        back: -0.05,
        cut: [0.12, 0.12],
        tyl: [0.12, 0.12],
        color: BIEL,
        roof: pas,
        over: 0.05,
        okna: {v: [0.36, 0.88], step: 0.12, gap: 0.016, lit: 1}
      })
      a.bliski(q => {
        // Baterie słoneczne i kabel zwinięty jak od odkurzacza
        q.as({gloss: 0.9}, g => {
          for (const m of [1, -1])
            for (let i = 0; i < 3; i++) {
              const x = 1.36 + i * 0.27
              g.box(x * m, 0.81, 0.4, 0.23, 0.02, 0.46, '#24406b')
              g.box(x * m, 0.81, -0.4, 0.23, 0.02, 0.46, '#24406b')
            }
        })
        q.barrel(-1.0, salon + 0.1, 0, 0.1, 0.24, ZOLTY, {along: 'z', sides: 9})
        for (const m of [1, -1]) q.box(-1.0, salon, 0.15 * m, 0.24, 0.2, 0.02, STAL_C)
        stick(q, [-1.0, salon + 0.2, 0], [-1.4, 0.84, 0.05], 0.012, ZOLTY)
        q.box(-1.44, 0.81, 0.05, 0.1, 0.06, 0.08, CZERN)
        for (const m of [1, -1]) {
          reling(
            q,
            [
              [-2.15, 0.81, 0.9 * m],
              [2.15, 0.81, 0.9 * m]
            ],
            0.13,
            BIEL,
            {step: 0.32}
          )
          zurawiki(q, 0.6 * m, 0.81, 0.82 * m, 0.42, m as 1 | -1, 0.2)
          for (const x of [-1.6, 0, 1.6]) lampka(q, x, 0.745, 0.5 * m, 0.028)
        }
      })
      s.box(0, top, 0, 0.05, 0.2, 0.05, BIEL)
      radar(a, 0, top + 0.2, 0, 0.28)
      kopula(s, -0.2, top, 0.26, 0.08)
      odbijacze(a, [0.16, 0.3, 0.7, 0.84], 'opona', 0.07)
      pozycyjne(a, 0, salon + 0.04, 0.5, 0.026)
      bandera(a, -0.04, top + 0.52, 0.1, 0.3, ['#c4392c', BIEL, '#1f3157'], 0.5)
      a.miejsce(0.08, salon, 0)
      for (const m of [1, -1])
        a.miejsce(1.42, 0.83, 0.06 * m)
          .miejsce(1.95, 0.81, 0.32 * m, {angle: 0.3 * m})
          .miejsce(-1.75, 0.81, 0.3 * m, {angle: Math.PI})
          .miejsce(2.0, 0.81, 0.62 * m)
      a.miejsce(-2.05, 0.81, 0.62, {angle: Math.PI})
    }
  },

  poducha: {
    k: {
      l: 5,
      w: 2.1,
      draft: 0.03,
      plan: [
        [0, 0.8],
        [0.06, 0.95],
        [0.16, 1],
        [0.84, 1],
        [0.94, 0.94],
        [1, 0.8]
      ],
      deck: [
        [0, 0.3],
        [1, 0.3]
      ],
      wall: 0,
      rake: [-0.05, -0.05],
      flare: [1, 1],
      keel: 1,
      under: '#33343c',
      floor: 'kadlub',
      planks: 3,
      gloss: 0.12
    },
    rys(a) {
      const {s, color} = a
      a.kadlub()
      const szew = shade(color, 0.86)
      const falbanka = color === BIEL ? '#ef8fae' : BIEL
      // Falbanka dookoła i guziki, bo to naprawdę jest poduszka
      a.pas(0, 1, 0.02, 0.1, falbanka, {n: 26, gap: 0.12, out: 0.05, gloss: 0.1})
      a.bliski(q => {
        for (const x of [-2.0, -1.0, 0, 1.0, 2.0]) {
          for (const m of [1, -1]) {
            const p = a.skin(0.5 + x / 5, 0.2, 0.012)
            q.ico(p[0], p[1], p[2] * m, 0.04, falbanka)
          }
        }
        for (const x of [-1.32, 2.32]) q.box(x, 0.3, 0, 0.02, 0.006, 1.5, szew)
      })
      klapa(a, 2.42, 0.305, 0.6, 0.6, 1, shade(color, 0.7))
      pasy(a, -1.3, 2.3, 0.66, 0.3, 3)
      for (const m of [1, -1]) {
        // Wałek po bokach trzyma auta na poduszce
        s.barrel(0.5, 0.37, 0.8 * m, 0.09, 3.5, color, {along: 'x', sides: 8, cap: szew})
        a.bliski(q => {
          for (const x of [-0.7, 0.1, 0.9, 1.7]) q.barrel(x, 0.37, 0.8 * m, 0.094, 0.05, falbanka, {along: 'x', sides: 8})
        })
        smiglo(a, 1.75, 0.38, 0.86 * m, 0.52, 0.34, BIEL)
        smiglo(a, -1.95, 0.76, 0.66 * m, 0.42, 0.34, BIEL)
        // Stateczniki z kratą jak na pościeli
        const f = rzut(-2.42, -2.08, 0.018, 0.018).map(([x, z]) => [x, z + 0.86 * m] as const)
        const g = rzut(-2.46, -2.26, 0.014, 0.014).map(([x, z]) => [x, z + 0.86 * m] as const)
        graniak(s, f, g, 0.3, 1.28, i => (i % 2 ? CZERWIEN : '#e05a4e'))
      }
      const kabina = nadbudowka(a, {
        x0: -2.3,
        x1: -1.36,
        w0: 0.78,
        y: 0.3,
        h: 0.46,
        front: 0.06,
        back: 0.04,
        cut: [0.12, 0.14],
        tyl: [0.14, 0.16],
        color: BIEL,
        roof: '#d5dade',
        okna: {v: [0.4, 0.8], step: 0.15, gap: 0.03, lit: 0.8}
      })
      const top = nadbudowka(a, {
        x0: -1.95,
        x1: -1.42,
        w0: 0.34,
        y: kabina,
        h: 0.26,
        front: 0.08,
        back: 0.02,
        cut: [0.12, 0.1],
        color: BIEL,
        roof: CZERWIEN,
        over: 0.03,
        okna: {v: [0.3, 0.88], step: 0.11, gap: 0.016, lit: 1}
      })
      radar(a, -1.75, top + 0.08, 0, 0.24)
      s.box(-1.75, top, 0, 0.03, 0.08, 0.03, STAL_C)
      pozycyjne(a, -1.5, kabina + 0.02, 0.62, 0.024)
      bandera(a, -2.3, 1.18, 0, 0.28, undefined, 0.42)
      a.dym(-2.4, 0.4, 0.4, 0.4).dym(-2.4, 0.4, -0.4, 0.4)
      a.miejsce(-1.62, kabina, 0)
      for (const [x, z] of [
        [-1.12, 0.55],
        [-1.12, -0.55],
        [-0.2, 0.58],
        [0.6, -0.58],
        [1.2, 0.58],
        [1.5, -0.56]
      ] as const)
        a.miejsce(x, 0.3, z, {angle: z > 0 ? 1.2 : -1.2})
      a.miejsce(-1.14, 0.3, 0)
    }
  },

  sniadaniecki: {
    k: {
      l: 8.6,
      w: 1.8,
      draft: 0.4,
      plan: [
        [0, 0.94],
        [0.05, 1],
        [0.74, 1],
        [0.9, 0.68],
        [1, 0.06]
      ],
      deck: [
        [0, 0.3],
        [0.265, 0.3],
        [0.265, 0.74],
        [0.88, 0.74],
        [1, 0.84]
      ],
      sheer: [
        [0, 0.34],
        [0.03, 0.5],
        [0.2, 0.54],
        [0.265, 0.78],
        [0.88, 0.8],
        [1, 0.94]
      ],
      rake: [0.06, 0.44],
      flare: [1, 0.42],
      keel: 0.7,
      rail: BIEL,
      floor: ASFALT,
      planks: 2,
      thick: 0.06,
      gloss: 0.5
    },
    rys(a) {
      const {s, color} = a
      const lit = color === BIEL ? '#1f3157' : BIEL
      a.kadlub()
      a.napis('JAN ŚNIADANIECKI', 0.55, 0.36, 0.22, lit)
      a.pas(0.02, 0.96, 0.05, 0.1, CZERWIEN, {n: 6})
      a.pas(0.29, 0.74, 0.6, 0.68, SZYBA, {n: 22, gap: 0.5, glow: 1})
      klapa(a, -4.27, 0.305, 0.62, 0.62, -1)
      pasy(a, -4.25, -2.02, 0.76, 0.3, 3)
      // Brama do ładowni: tam znika reszta aut i wszystkie wagony
      s.box(-1.985, 0.3, 0, 0.03, 0.42, 1.3, CZERN)
      a.bliski(q => {
        for (let i = 0; i < 7; i++) q.box(-2.0, 0.72, -0.6 + i * 0.2, 0.03, 0.05, 0.1, i % 2 ? CZERN : ZOLTY)
        for (const m of [1, -1]) {
          lampka(q, -2.0, 0.82, 0.7 * m, 0.03)
          for (const x of [-3.9, -3.2, -2.5]) q.box(x, 0.3, 0.84 * m, 0.04, 0.3, 0.04, STAL)
        }
      })
      const y1 = nadbudowka(a, {
        x0: -2.0,
        x1: 2.35,
        w0: 0.84,
        w1: 0.78,
        y: 0.75,
        h: 0.24,
        cut: [0.2, 0.2],
        color: BIEL,
        okna: {v: [0.3, 0.72], step: 0.13, gap: 0.09, lit: 0.8}
      })
      const y2 = nadbudowka(a, {
        x0: -1.5,
        x1: 2.2,
        w0: 0.76,
        w1: 0.7,
        y: y1,
        h: 0.24,
        front: 0.08,
        cut: [0.2, 0.2],
        color: BIEL,
        okna: {v: [0.3, 0.72], step: 0.13, gap: 0.09, lit: 0.6}
      })
      const most = nadbudowka(a, {
        x0: 1.35,
        x1: 2.1,
        w0: 0.7,
        w1: 0.6,
        y: y2,
        h: 0.27,
        front: 0.06,
        cut: [0.2, 0.18],
        color: BIEL,
        roof: BIEL,
        over: 0.04,
        okna: {v: [0.34, 0.86], step: 0.12, gap: 0.018, lit: 1}
      })
      s.box(1.85, y2 + 0.02, 0, 0.2, 0.09, 1.76, BIEL, {bottom: true})
      komin(a, -0.55, y2, 0, 0.24, 0.55, ['#1f3157', BIEL], {long: 1.5, lean: 0.14, sides: 8, dym: 0.6, band: [0.35, 0.62]})
      maszt(s, 1.1, y2, 0.75, 0.035, BIEL)
      radar(a, 1.1, y2 + 0.75, 0, 0.32)
      kopula(s, 0.6, y2, 0.35, 0.1)
      a.bliski(q => {
        for (const m of [1, -1] as const) {
          for (const x of [-1.1, -0.45, 0.4]) szalupa(q, x, y1 + 0.02, 0.84 * m, 0.46, POMARANCZ, POMARANCZ)
          reling(
            q,
            [
              [-1.45, y2, 0.72 * m],
              [1.3, y2, 0.68 * m]
            ],
            0.11,
            BIEL,
            {step: 0.36}
          )
          polery(q, 3.3, 0.76, 0.24 * m, 0.03)
        }
        // Śniadanie: jajko na miękko w kieliszku, wielkie jak kapitan
        q.cylinder(0.05, y2, 0, 0.07, 0.1, BIEL, {sides: 8, r2: 0.12})
        q.lathe(
          0.05,
          y2 + 0.09,
          0,
          [
            [0.1, 0],
            [0.13, 0.08],
            [0.1, 0.18],
            [0.05, 0.24],
            [0, 0.26]
          ],
          '#f3d2b0',
          9
        )
      })
      winda(s, 3.1, 0.76, 0, 0.07)
      relingBurt(a, 0.8, 0.98, 0.12, BIEL, {n: 4, step: 0.3, dziob: true})
      kotwica(a, 0.93, 0.24)
      for (const m of [1, -1]) sruba(a, a.x(0.02), -0.2, 0.44 * m, 0.15, 4)
      pozycyjne(a, 1.9, y2 + 0.06, 0.86, 0.028)
      bandera(a, -1.96, y1 + 0.42, 0, 0.34, undefined, 0.42)
      a.miejsce(1.5, most - 0.27, 0)
        .miejsce(2.9, 0.75, 0.3)
        .miejsce(2.9, 0.75, -0.3)
      for (const m of [1, -1])
        a.miejsce(-1.75, y1, 0.3 * m, {angle: Math.PI})
          .miejsce(-1.75, y1, 0.62 * m, {angle: Math.PI})
          .miejsce(0.75, y2, 0.45 * m, {angle: 1.57 * m})
          .miejsce(-1.25, y2, 0.45 * m, {angle: 1.57 * m})
      a.miejsce(-3.6, 0.3, 0.7, {angle: 1.57})
    }
  },

  vaporetto: {
    k: {
      l: 3.3,
      w: 0.8,
      draft: 0.14,
      plan: [
        [0, 0.7],
        [0.08, 0.92],
        [0.3, 1],
        [0.72, 1],
        [0.9, 0.7],
        [1, 0.16]
      ],
      deck: [
        [0, 0.15],
        [0.86, 0.15],
        [1, 0.24]
      ],
      sheer: [
        [0, 0.22],
        [0.86, 0.22],
        [1, 0.34]
      ],
      rake: [0.06, 0.24],
      flare: [0.92, 0.62],
      keel: 0.5,
      wale: CZERN,
      rail: BIEL,
      floor: '#8d97a5',
      planks: 2,
      gloss: 0.5
    },
    rys(a) {
      const {s, color} = a
      a.kadlub()
      a.pas(0.03, 0.95, 0.03, 0.07, '#e0a92e', {n: 6})
      a.napis('SPAGHETTO', 0.3, 0.19, 0.055, BIEL, {bold: 0.8})
      const kabina = (x0: number, x1: number, przod: boolean): number =>
        nadbudowka(a, {
          x0,
          x1,
          w0: 0.33,
          w1: przod ? 0.27 : 0.33,
          y: 0.16,
          h: 0.34,
          front: przod ? 0.1 : 0,
          cut: przod ? [0.12, 0.1] : undefined,
          tyl: przod ? undefined : [0.1, 0.08],
          color: BIEL,
          roof: '#d5dade',
          over: 0.02,
          okna: {v: [0.36, 0.84], step: 0.15, gap: 0.03, lit: 1}
        })
      const y = kabina(-1.42, -0.28, false)
      kabina(0.3, 1.18, true)
      // Środkiem się wsiada: otwarty pomost pod daszkiem i sterówka z boku
      plyta(s, rzut(-0.34, 0.36, 0.36, 0.36), 0.5, 0.03, BIEL)
      for (const m of [1, -1]) s.box(0.0, 0.16, 0.34 * m, 0.03, 0.34, 0.03, '#e0a92e')
      const top = nadbudowka(a, {
        x0: 0.12,
        x1: 0.52,
        w0: 0.2,
        y: 0.53,
        h: 0.24,
        front: 0.05,
        cut: [0.08, 0.06],
        color: BIEL,
        roof: color === BIEL ? '#e0a92e' : color,
        over: 0.03,
        okna: {v: [0.3, 0.86], step: 0.1, gap: 0.016, lit: 1}
      })
      a.bliski(q => {
        q.as({neon: 0.6}, g => g.box(0.88, 0.53, 0, 0.03, 0.13, 0.26, ZOLTY))
        q.box(0.9, 0.55, 0.0, 0.03, 0.09, 0.02, CZERN)
        reling(
          q,
          [
            [1.25, 0.18, 0.2],
            [1.42, 0.21, 0.1],
            [1.42, 0.21, -0.1],
            [1.25, 0.18, -0.2]
          ],
          0.13,
          BIEL,
          {step: 0.14}
        )
        for (const m of [1, -1]) {
          kolo(q, 0.24, 0.62, 0.21 * m, 0.045, m as 1 | -1)
          lampka(q, 0, 0.485, 0.2 * m, 0.02)
        }
        // Talerz makaronu na dachu to nie reklama, tylko menu
        q.cylinder(-0.85, y, 0, 0.13, 0.02, BIEL, {sides: 10, r2: 0.16})
        q.ico(-0.85, y + 0.05, 0, 0.09, ['#f0cf6a', '#e6bd4f'], {jag: 0.2, squash: 0.6})
        q.ico(-0.85, y + 0.1, 0, 0.045, CZERWIEN, {squash: 0.7})
      })
      radar(a, 0.3, top + 0.02, 0, 0.14)
      odbijacze(a, [0.1, 0.5, 0.62, 0.76], 'opona', 0.045)
      sruba(a, a.x(0.02), -0.08, 0, 0.07)
      pozycyjne(a, 0.42, 0.56, 0.22, 0.018)
      bandera(a, -1.5, 0.6, 0, 0.2, ['#1f8f5f', BIEL, CZERWIEN], 0.4)
      a.miejsce(0.28, 0.53, 0)
        .miejsce(-0.12, 0.16, 0.2, {angle: 1.57})
        .miejsce(-0.02, 0.16, -0.2, {angle: -1.57})
        .miejsce(0.16, 0.16, 0.12, {angle: 0.4})
        .miejsce(-0.18, 0.16, -0.05, {angle: 2.6})
        .miejsce(1.28, 0.16, 0.08)
        .miejsce(1.28, 0.16, -0.1)
        .miejsce(-1.5, 0.16, 0, {angle: Math.PI})
    }
  },

  mazurski: {
    k: {
      l: 4.2,
      w: 1,
      draft: 0.18,
      plan: [
        [0, 0.72],
        [0.08, 0.94],
        [0.4, 1],
        [0.74, 0.94],
        [0.92, 0.5],
        [1, 0.06]
      ],
      deck: [
        [0, 0.2],
        [0.8, 0.2],
        [1, 0.32]
      ],
      sheer: [
        [0, 0.28],
        [0.8, 0.28],
        [1, 0.44]
      ],
      rake: [0.08, 0.34],
      flare: [0.92, 0.55],
      keel: 0.5,
      rail: BIEL,
      floor: DREWNO_J,
      planks: 3,
      gloss: 0.5
    },
    rys(a) {
      const {s, color} = a
      const pas = color === BIEL ? '#2f78b7' : BIEL
      a.kadlub()
      a.pas(0.02, 0.96, 0.05, 0.1, pas, {n: 7})
      a.napis('MAMRY', 0.86, 0.24, 0.08, pas)
      const y = nadbudowka(a, {
        x0: -1.6,
        x1: 0.95,
        w0: 0.41,
        w1: 0.36,
        y: 0.21,
        h: 0.37,
        front: 0.05,
        cut: [0.16, 0.12],
        tyl: [0.1, 0.08],
        color: BIEL,
        okna: {v: [0.3, 0.8], step: 0.2, gap: 0.035, lit: 0.9}
      })
      plyta(s, rzut(-1.72, 1.0, 0.44, 0.38, [0.16, 0.12], [0.1, 0.1]), y, 0.03, BIEL, DREWNO_J)
      const p = y + 0.03
      const top = nadbudowka(a, {
        x0: 0.3,
        x1: 0.82,
        w0: 0.27,
        w1: 0.22,
        y: p,
        h: 0.27,
        front: 0.04,
        cut: [0.12, 0.09],
        color: BIEL,
        roof: pas,
        over: 0.04,
        okna: {v: [0.36, 0.86], step: 0.11, gap: 0.018, lit: 1}
      })
      a.bliski(q => {
        reling(
          q,
          [
            [0.28, p, 0.38],
            [-1.6, p, 0.4],
            [-1.69, p, 0.3],
            [-1.69, p, -0.3],
            [-1.6, p, -0.4],
            [0.28, p, -0.38]
          ],
          0.14,
          BIEL,
          {step: 0.24}
        )
        for (const m of [1, -1]) {
          for (const x of [-1.32, -0.86, -0.4, 0.06]) lawka(q, x, p, 0.31 * m, 0.38, pas, true)
          kolo(q, 0.5, 0.42, 0.39 * m, 0.055, m as 1 | -1)
        }
        // Mikrofon przewodnika na statywie
        stick(q, [0.2, p, 0.1], [0.2, p + 0.2, 0.1], 0.006, STAL_C).ico(0.2, p + 0.22, 0.1, 0.018, CZERN)
      })
      // Brezent w paski nad rufą
      for (let i = 0; i < 5; i++) plyta(s, rzut(-1.62 + i * 0.16, -1.46 + i * 0.16, 0.4, 0.4), p + 0.34, 0.014, i % 2 ? pas : BIEL)
      for (const x of [-1.58, -0.86]) for (const m of [1, -1]) s.box(x, p, 0.38 * m, 0.016, 0.34, 0.016, BIEL)
      maszt(s, 0.36, top, 0.34, 0.018, BIEL)
      radar(a, 0.36, top + 0.34, 0, 0.17)
      bandera(a, -1.98, 0.62, 0, 0.22, undefined, 0.4)
      odbijacze(a, [0.2, 0.42, 0.64], 'balon', 0.045)
      relingBurt(a, 0.8, 0.98, 0.1, BIEL, {n: 3, step: 0.2, dziob: true})
      sruba(a, a.x(0.02), -0.1, 0, 0.09)
      pozycyjne(a, 0.62, p + 0.02, 0.29, 0.02)
      a.miejsce(0.56, p, 0).miejsce(1.4, 0.24, 0)
      for (const m of [1, -1])
        for (const x of [-1.42, -1.22, -0.9, -0.42, 0.04]) a.miejsce(x, p + 0.05, 0.3 * m, {sit: true, angle: -1.57 * m})
    }
  },

  'star-ferry': {
    k: {
      ...dwudziob(4, 1.1, 0.2, 0.12, {draft: 0.24}),
      plan: [
        [0, 0.2],
        [0.05, 0.56],
        [0.16, 0.9],
        [0.32, 1],
        [0.68, 1],
        [0.84, 0.9],
        [0.95, 0.56],
        [1, 0.2]
      ],
      sheer: [
        [0, 0.32],
        [1, 0.32]
      ],
      floor: DREWNO_J,
      flare: [0.92, 0.7],
      planks: 3
    },
    rys(a) {
      const {s, color} = a
      a.kadlub()
      a.pas(0.04, 0.96, 0.22, 0.27, BIEL, {n: 8})
      const y = nadbudowka(a, {
        x0: -1.42,
        x1: 1.42,
        w0: 0.46,
        y: 0.2,
        h: 0.32,
        cut: [0.24, 0.18],
        tyl: [0.24, 0.18],
        color,
        okna: {v: [0.42, 0.84], step: 0.18, gap: 0.05, lit: 0.8}
      })
      plyta(s, rzut(-1.66, 1.66, 0.52, 0.52, [0.34, 0.26], [0.34, 0.26]), y, 0.03, BIEL, DREWNO_J)
      const p = y + 0.03
      // Górny pokład bez ścian: zatokę ogląda się z ławki, a wiatr jest w cenie
      const dach = wiata(a, -1.42, 1.42, 0.46, p, 0.36, BIEL, 7)
      a.bliski(q => {
        for (const m of [1, -1]) {
          reling(
            q,
            [
              [-1.6, p, 0.2 * m],
              [-1.32, p, 0.46 * m],
              [1.32, p, 0.46 * m],
              [1.6, p, 0.2 * m]
            ],
            0.13,
            color,
            {step: 0.22}
          )
          for (const x of [-1.05, -0.62, 0.62, 1.05]) lawka(q, x, p, 0.36 * m, 0.34, DREWNO, true)
          for (const x of [-0.8, 0, 0.8]) lampka(q, x, dach - 0.05, 0.3 * m, 0.022)
        }
        for (const x of [-1.62, 1.62])
          reling(
            q,
            [
              [x, p, -0.2],
              [x, p, 0.2]
            ],
            0.13,
            color,
            {step: 0.2}
          )
      })
      // Po jednej sterówce na każdy koniec
      for (const m of [1, -1])
        nadbudowka(a, {
          x0: 1.0 * m - 0.17,
          x1: 1.0 * m + 0.17,
          w0: 0.22,
          y: dach,
          h: 0.24,
          front: -0.02,
          back: -0.02,
          cut: [0.07, 0.07],
          tyl: [0.07, 0.07],
          color: BIEL,
          roof: color,
          over: 0.035,
          okna: {v: [0.32, 0.86], step: 0.1, gap: 0.016, lit: 1}
        })
      komin(a, 0, dach, 0, 0.13, 0.36, [color, BIEL], {lean: 0, sides: 9, dym: 0.45})
      // Gwiazda na kominie, żeby było wiadomo, czyj to prom
      a.bliski(q => {
        for (const m of [1, -1])
          for (let i = 0; i < 5; i++) {
            const g = (i / 5) * Math.PI * 2 + Math.PI / 2
            const [t, l, r] = [g, g - 0.63, g + 0.63]
            const at = (k: number, rr: number): Vec => [Math.cos(k) * rr, dach + 0.2 + Math.sin(k) * rr, 0.136 * m]
            const [x1, x2, x3] = [at(t, 0.075), at(l, 0.03), at(r, 0.03)]
            q.tri([0, dach + 0.2, 0.136 * m], m > 0 ? x2 : x1, m > 0 ? x1 : x2, ZOLTY).tri(
              [0, dach + 0.2, 0.136 * m],
              m > 0 ? x1 : x3,
              m > 0 ? x3 : x1,
              ZOLTY
            )
          }
      })
      odbijacze(a, [0.24, 0.38, 0.62, 0.76], 'opona', 0.06)
      pozycyjne(a, 0, dach + 0.02, 0.42, 0.022)
      bandera(a, -1.0, dach + 0.5, 0, 0.22, [CZERWIEN, ZOLTY], 0.24)
      a.miejsce(1.0, dach, 0)
      for (const m of [1, -1]) for (const x of [-1.14, -0.7, 0.55, 0.98]) a.miejsce(x, p + 0.05, 0.35 * m, {sit: true, angle: -1.57 * m})
      a.miejsce(1.5, p, 0).miejsce(-1.5, p, 0, {angle: Math.PI}).miejsce(0.1, p, 0.36, {angle: 1.57})
    }
  },

  wapur: {
    k: {
      l: 6.2,
      w: 1.25,
      draft: 0.3,
      plan: [
        [0, 0.5],
        [0.05, 0.8],
        [0.16, 1],
        [0.74, 1],
        [0.9, 0.62],
        [1, 0.06]
      ],
      deck: [
        [0, 0.26],
        [0.8, 0.26],
        [1, 0.42]
      ],
      sheer: [
        [0, 0.36],
        [0.8, 0.36],
        [1, 0.56]
      ],
      rake: [0.16, 0.42],
      flare: [0.94, 0.5],
      keel: 0.5,
      hull: BIEL,
      wale: CZERN,
      rail: BIEL,
      floor: DREWNO_J,
      planks: 3,
      gloss: 0.5
    },
    rys(a) {
      const {s, color} = a
      const kolor = color === BIEL ? '#e0a92e' : color
      a.kadlub()
      a.pas(0.02, 0.96, 0.05, 0.1, CZERN, {n: 7})
      const y = nadbudowka(a, {
        x0: -2.5,
        x1: 1.7,
        w0: 0.54,
        w1: 0.48,
        y: 0.27,
        h: 0.34,
        cut: [0.24, 0.18],
        tyl: [0.2, 0.18],
        color: BIEL,
        okna: {v: [0.3, 0.8], step: 0.2, gap: 0.05, lit: 0.9}
      })
      plyta(s, rzut(-2.75, 1.8, 0.58, 0.52, [0.26, 0.2], [0.26, 0.22]), y, 0.03, BIEL, DREWNO_J)
      const p = y + 0.03
      const y2 = nadbudowka(a, {
        x0: -1.15,
        x1: 1.5,
        w0: 0.44,
        w1: 0.4,
        y: p,
        h: 0.31,
        front: 0.05,
        cut: [0.2, 0.15],
        color: BIEL,
        roof: '#d5dade',
        over: 0.05,
        okna: {v: [0.3, 0.8], step: 0.2, gap: 0.05, lit: 0.9}
      })
      const most = nadbudowka(a, {
        x0: 0.72,
        x1: 1.3,
        w0: 0.34,
        w1: 0.28,
        y: y2,
        h: 0.26,
        front: 0.03,
        cut: [0.14, 0.1],
        color: '#8a5a34',
        roof: BIEL,
        over: 0.05,
        okna: {v: [0.36, 0.88], step: 0.11, gap: 0.018, lit: 1}
      })
      komin(a, -0.05, y2, 0, 0.2, 0.66, [kolor, CZERWIEN], {long: 1.25, lean: 0.1, sides: 10, dym: 0.7, band: [0.5, 0.66]})
      maszt(s, 0.62, y2, 0.62, 0.025, '#8a5a34')
      maszt(s, -1.9, p, 0.7, 0.022, '#8a5a34')
      radar(a, 1.0, most + 0.02, 0, 0.2)
      a.bliski(q => {
        reling(
          q,
          [
            [-1.2, p, 0.54],
            [-2.5, p, 0.54],
            [-2.7, p, 0.34],
            [-2.7, p, -0.34],
            [-2.5, p, -0.54],
            [-1.2, p, -0.54]
          ],
          0.14,
          BIEL,
          {step: 0.24}
        )
        for (const m of [1, -1]) {
          for (const x of [-2.2, -1.62]) lawka(q, x, p, 0.45 * m, 0.46, '#8a5a34', true)
          for (const x of [-0.7, 0.35]) szalupa(q, x, y2 + 0.04, 0.4 * m, 0.42, BIEL, kolor)
          kolo(q, 1.25, 0.5, 0.545 * m, 0.06, m as 1 | -1)
          reling(
            q,
            [
              [-2.95, 0.3, 0.2 * m],
              [-2.6, 0.3, 0.5 * m]
            ],
            0.13,
            BIEL,
            {step: 0.16}
          )
        }
        // Samowar i szklaneczki: bez herbaty prom nie odbija
        q.lathe(
          -1.35,
          p,
          0,
          [
            [0.05, 0],
            [0.045, 0.03],
            [0.075, 0.09],
            [0.07, 0.17],
            [0.035, 0.2],
            [0.02, 0.25]
          ],
          [MOSIADZ, '#f0cf6a'],
          8
        )
        for (const z of [-0.12, 0.12]) q.cylinder(-1.35, p, z, 0.014, 0.035, '#b5402f', {sides: 6, r2: 0.018})
      })
      winda(s, 2.3, 0.33, 0, 0.05)
      relingBurt(a, 0.8, 0.98, 0.12, BIEL, {n: 4, step: 0.24, dziob: true})
      kotwica(a, 0.92, 0.18)
      sruba(a, a.x(0.03), -0.16, 0, 0.13, 4)
      pozycyjne(a, 1.05, y2 + 0.04, 0.38, 0.024)
      bandera(a, -2.95, 0.86, 0, 0.3, [CZERWIEN, BIEL], 0.5)
      a.miejsce(1.0, y2, 0)
      for (const m of [1, -1])
        a.miejsce(-2.34, p + 0.05, 0.44 * m, {sit: true, angle: -1.57 * m})
          .miejsce(-2.1, p + 0.05, 0.44 * m, {sit: true, angle: -1.57 * m})
          .miejsce(-1.62, p + 0.05, 0.44 * m, {sit: true, angle: -1.57 * m})
          .miejsce(1.9, 0.27, 0.22 * m)
      a.miejsce(-2.55, p, 0, {angle: Math.PI}).miejsce(2.05, 0.28, 0).miejsce(-1.5, p, 0.1)
    }
  },

  tamizka: {
    k: {
      l: 4.6,
      w: 0.36,
      draft: 0.16,
      plan: [
        [0, 0.9],
        [0.5, 1],
        [0.8, 0.8],
        [1, 0.05]
      ],
      deck: [
        [0, 0.2],
        [0.8, 0.22],
        [1, 0.3]
      ],
      rake: [0, 0.4],
      flare: [0.8, 0.3],
      keel: 0.2,
      floor: '#8d97a5',
      planks: 1,
      gloss: 0.6
    },
    rys(a) {
      const {s, color} = a
      for (const m of [1, -1]) a.plywak(a.k, 0, 0.45 * m)
      // Mostek między kadłubami i salon jak w autobusie, który bardzo się śpieszy
      graniak(s, rzut(-2.2, 1.5, 0.6, 0.6, [0.2, 0.2]), rzut(-2.2, 1.6, 0.63, 0.6, [0.24, 0.2]), 0.14, 0.27, color)
      const y = nadbudowka(a, {
        x0: -1.55,
        x1: 1.5,
        w0: 0.58,
        w1: 0.5,
        y: 0.27,
        h: 0.36,
        front: 0.34,
        side: 0.04,
        cut: [0.2, 0.2],
        color: BIEL,
        roof: BIEL,
        okna: {v: [0.24, 0.8], step: 0.26, gap: 0.02, lit: 1}
      })
      const top = nadbudowka(a, {
        x0: -0.05,
        x1: 0.75,
        w0: 0.4,
        w1: 0.32,
        y,
        h: 0.24,
        front: 0.24,
        back: 0.08,
        cut: [0.14, 0.12],
        color,
        roof: BIEL,
        over: 0.02,
        okna: {v: [0.3, 0.84], step: 0.14, gap: 0.018, lit: 1}
      })
      a.bliski(q => {
        reling(
          q,
          [
            [-1.6, 0.27, 0.56],
            [-2.16, 0.27, 0.56],
            [-2.16, 0.27, -0.56],
            [-1.6, 0.27, -0.56]
          ],
          0.14,
          BIEL,
          {step: 0.2}
        )
        // Kubek kawy na dachu: prawdziwy silnik tej linii
        q.cylinder(-0.75, y, 0, 0.085, 0.2, BIEL, {sides: 9, r2: 0.11}).cylinder(-0.75, y + 0.2, 0, 0.12, 0.03, '#5a3626', {sides: 9})
        q.cylinder(-0.75, y + 0.07, 0, 0.1, 0.07, color, {sides: 9, r2: 0.105})
        for (const m of [1, -1]) kolo(q, -1.72, 0.44, 0.585 * m, 0.05, m as 1 | -1)
      })
      s.box(0.1, top, 0, 0.03, 0.16, 0.03, STAL)
      radar(a, 0.1, top + 0.16, 0, 0.24)
      for (const m of [1, -1]) sruba(a, a.x(0.0), -0.08, 0.45 * m, 0.09, 4)
      pozycyjne(a, 0.55, y + 0.02, 0.44, 0.022)
      bandera(a, -2.1, 0.7, 0, 0.24, ['#1f3157', BIEL, CZERWIEN], 0.42)
      a.miejsce(0.42, y - 0.04, 0)
      for (const m of [1, -1])
        a.miejsce(-1.95, 0.27, 0.16 * m, {angle: Math.PI})
          .miejsce(-1.85, 0.27, 0.42 * m, {angle: 2.4 * m})
          .miejsce(-0.9, 0.3, 0.34 * m, {sit: true})
          .miejsce(-0.3, 0.3, 0.34 * m, {sit: true})
      a.miejsce(-2.04, 0.27, 0, {angle: Math.PI})
    }
  },

  staten: {
    k: {
      ...dwudziob(9, 1.9, 0.3, 0.2, {draft: 0.4}),
      plan: [
        [0, 0.3],
        [0.04, 0.6],
        [0.12, 0.9],
        [0.22, 1],
        [0.78, 1],
        [0.88, 0.9],
        [0.96, 0.6],
        [1, 0.3]
      ],
      sheer: [
        [0, 0.5],
        [1, 0.5]
      ],
      rake: [0.2, 0.2],
      flare: [0.94, 0.7]
    },
    rys(a) {
      const {s, color} = a
      a.kadlub()
      a.napis('STATYCZNY AJLAND', 0.5, 0.32, 0.2, '#1f3157')
      const pietro = (x: number, w: number, y: number, h: number, lit: number): number =>
        nadbudowka(a, {
          x0: -x,
          x1: x,
          w0: w,
          y,
          h,
          cut: [0.36, 0.3],
          tyl: [0.36, 0.3],
          color,
          roof: '#d5dade',
          over: 0.06,
          okna: {v: [0.32, 0.76], step: 0.2, gap: 0.07, lit}
        })
      const y1 = pietro(3.7, 0.88, 0.32, 0.36, 0.9)
      const y2 = pietro(3.4, 0.86, y1, 0.32, 0.8)
      const y3 = pietro(2.5, 0.74, y2, 0.3, 0.6)
      for (const m of [1, -1]) {
        nadbudowka(a, {
          x0: 1.95 * m - 0.24,
          x1: 1.95 * m + 0.24,
          w0: 0.36,
          y: y3,
          h: 0.28,
          front: -0.03,
          back: -0.03,
          cut: [0.1, 0.1],
          tyl: [0.1, 0.1],
          color: BIEL,
          roof: color,
          over: 0.05,
          okna: {v: [0.34, 0.88], step: 0.12, gap: 0.018, lit: 1}
        })
        a.bliski(q => {
          for (const x of [-1.3, 0, 1.3]) szalupa(q, x, y2 + 0.04, 0.8 * m, 0.46, POMARANCZ, BIEL)
          reling(
            q,
            [
              [3.45 * m, y1, -0.6],
              [3.72 * m, y1, -0.4],
              [3.72 * m, y1, 0.4],
              [3.45 * m, y1, 0.6]
            ],
            0.14,
            BIEL,
            {step: 0.22}
          )
          for (const x of [-3, -1.5, 0, 1.5, 3]) lampka(q, x, y1 - 0.03, 0.9 * m, 0.026)
          kolo(q, 2.05, y3 + 0.12, 0.38 * m, 0.055, m as 1 | -1)
        })
      }
      komin(a, 0, y3, 0, 0.28, 0.5, [color, '#1f3157'], {long: 1.3, lean: 0, sides: 10, dym: 0.7, band: [0.45, 0.66]})
      // Zielona pani z pochodnią, zamiast której wzięli lampkę z przeceny
      a.bliski(q => {
        q.cylinder(0.8, y3, 0, 0.09, 0.1, '#c9c2b4', {sides: 6})
        q.lathe(
          0.8,
          y3 + 0.1,
          0,
          [
            [0.07, 0],
            [0.05, 0.14],
            [0.04, 0.24],
            [0.045, 0.28],
            [0.02, 0.33]
          ],
          '#6fb3a0',
          7
        )
        stick(q, [0.8, y3 + 0.32, 0.04], [0.82, y3 + 0.48, 0.09], 0.014, '#6fb3a0')
        lampka(q, 0.82, y3 + 0.5, 0.09, 0.03, '#ffd36a')
      })
      maszt(s, -0.9, y3, 0.6, 0.03, BIEL)
      radar(a, -0.9, y3 + 0.6, 0, 0.32)
      odbijacze(a, [0.12, 0.22, 0.78, 0.88], 'opona', 0.09)
      pozycyjne(a, 0, y3 + 0.05, 0.72, 0.028)
      bandera(a, -0.94, y3 + 0.86, 0.1, 0.34, ['#1f3157', BIEL, color], 0.3)
      a.miejsce(1.95, y3, 0)
      for (const m of [1, -1]) {
        for (const z of [-0.44, -0.16, 0.16, 0.44]) a.miejsce(3.58 * m, y1, z, {angle: m > 0 ? 0 : Math.PI})
        a.miejsce(4.0 * m, 0.31, 0.2, {angle: m > 0 ? 0 : Math.PI}).miejsce(4.0 * m, 0.31, -0.2, {angle: m > 0 ? 0 : Math.PI})
      }
      a.miejsce(-2.0, y3, 0.1, {angle: Math.PI})
    }
  }
}
