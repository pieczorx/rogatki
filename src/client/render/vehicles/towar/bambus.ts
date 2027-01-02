import {hash} from '../../../../shared/random.ts'
import {shade, type Vec} from '../../kit.ts'
import type {Bryla} from '../bryla.ts'
import {BARWY, type Loze, type Sztuka, sztuki} from '../ladunki.ts'
import type {Part} from '../livery.ts'
import {beam, both, circle, drum, flat, type Frame, frame, pane, place, turned, WHITE, wire} from '../parts.ts'
import {lina, listek, nity, obrecz, oko, owal, podwozie} from './czesci.ts'
import type {Projekty} from './projekt.ts'

const PRZEKROJ = '#e4ecc0'
const SZNUR = '#d9c08a'

/** Bambusowa tyczka z kolankami i jasnym przekrojem na końcach */
function tyczka(s: Bryla, a: Vec, b: Vec, t: number, kolor: string, kolanka: number, n = 5): void {
  beam(s, a, b, t, kolor, n)
  const d: Vec = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
  const gora: Vec = Math.abs(d[1]) > 0.9 * Math.hypot(...d) ? [1, 0, 0] : [0, 1, 0]
  for (const [o, k] of [
    [b, 1],
    [a, -1]
  ] as const)
    flat(s, frame(o, [d[0] * k, d[1] * k, d[2] * k], gora), circle(t / 2, n, 0, 0, Math.PI / 2), PRZEKROJ)
  const l = Math.hypot(...d)
  const at = (k: number): Vec => [a[0] + d[0] * k, a[1] + d[1] * k, a[2] + d[2] * k]
  s.drobne(() => {
    for (let i = 1; i <= kolanka; i++) {
      const k = i / (kolanka + 1)
      beam(s, at(k - 0.006 / l), at(k + 0.006 / l), t * 1.2, shade(kolor, 0.72), n)
    }
  })
}

/** Dwa wąskie liście bambusa wyrastające z punktu w stronę `w` */
function liscie(s: Bryla, [x, y, z]: Vec, w: number, dl = 0.09): void {
  for (const e of [1, -1])
    listek(
      s,
      [
        [x, y, z],
        [x + w * dl * 0.5, y + 0.022, z + e * 0.006],
        [x + w * dl, y - 0.006 + e * 0.014, z + e * 0.04],
        [x + w * dl * 0.45, y - 0.002, z + e * 0.032]
      ],
      e > 0 ? '#5f9a3a' : '#79b548'
    )
}

/** Tyczka w ładunku: kolanka co kawałek, a na niektórych jeszcze listki */
const tyczki: Sztuka = {
  w: 0,
  h: 0.058,
  d: 0.067,
  okragle: true,
  draw: (s, x, y, z, i, long) => {
    const h = hash(i, 41)
    const l = long * (0.94 + (h & 7) / 130)
    const dx = x + (((h >>> 3) & 7) - 3.5) * 0.003
    const c = BARWY.bambus[h % 3]!
    tyczka(s, [dx - l / 2, y + 0.032, z], [dx + l / 2, y + 0.032, z], 0.065, c, 3)
    if (i % 5 === 2) s.drobne(() => liscie(s, [dx + l / 2 - 0.02, y + 0.045, z], 1, 0.07))
  }
}

const NA_TRATWIE: Loze = {x: -0.16, half: 0.42, z: 0.185, dno: 0.272, gora: 0.54}

/** Tratwa rozbitka na falach: pod bambusem bale wiązane liną, na maszcie koszula z krawatem, na rufie skarpeta od wiatru */
function tratwa(p: Part): Bryla {
  const {c} = p
  const {s, l, y} = podwozie(p, '#1f6f92', '#3aa0c0')
  morze(s, l, y)
  // Bale, każdy trochę inny, i trzy żerdzie, na których leży ładunek
  for (let i = 0; i < 6; i++) {
    const h = hash(i, 12)
    const z = (i - 2.5) * 0.073
    const k = shade(c.body, 0.84 + (h % 5) * 0.06)
    const [x0, x1] = [-l + 0.05 + (h & 7) * 0.006, l - 0.03 - ((h >>> 3) & 7) * 0.006]
    s.barrel((x0 + x1) / 2, y + 0.028, z, 0.037, x1 - x0, k, {sides: 6, cap: shade(c.body, 1.35)})
  }
  for (const x of [-0.44, -0.12, 0.2]) {
    s.barrel(x, y + 0.072, 0, 0.018, 0.44, shade(c.body, 0.7), {along: 'z', sides: 6, cap: shade(c.body, 1.3)})
    s.drobne(() => {
      for (let i = 0; i < 6; i++)
        for (const e of i % 2 ? [-0.016] : [0.016]) {
          const z = (i - 2.5) * 0.073
          beam(s, [x + e - 0.012, y + 0.05, z - 0.034], [x - e, y + 0.096, z], 0.013, SZNUR)
          beam(s, [x - e, y + 0.096, z], [x + e + 0.012, y + 0.05, z + 0.034], 0.013, SZNUR)
        }
    })
  }
  // Kłonice z bambusa i lina od góry
  for (const x of [-0.47, 0.16]) {
    both(side => {
      tyczka(s, [x, y + 0.03, side * 0.212], [x, y + 0.4, side * 0.212], 0.036, c.roof, 2)
      s.drobne(() => {
        for (const h of [0.07, 0.09]) beam(s, [x - 0.024, y + h, side * 0.212], [x + 0.024, y + h, side * 0.212], 0.044, SZNUR, 4)
      })
    })
    lina(s, [x, y + 0.385, -0.212], [x, y + 0.385, 0.212], 0.012, 0.014, SZNUR, 4)
  }
  koszula(s, 0.33, y, c.accent, c.roof)
  skarpeta(s, -l + 0.07, y)
  // Beczka z zapasami, na niej krab, a obok list w butelce
  s.as({gloss: 0.3}, () =>
    s.lathe(
      l - 0.13,
      y + 0.06,
      0.11,
      [
        [0.055, 0],
        [0.074, 0.05],
        [0.074, 0.09],
        [0.056, 0.14],
        [0, 0.14]
      ],
      ['#9a5f32', '#b0713c', '#9a5f32', '#7a4826'],
      8
    )
  )
  s.drobne(() => {
    for (const h of [0.02, 0.105]) s.cylinder(l - 0.13, y + 0.06 + h, 0.11, 0.0735, 0.014, '#4c515b', {sides: 8})
    krab(s, l - 0.13, y + 0.2, 0.11)
    s.as({gloss: 1}, () => {
      const f = frame([l - 0.2, y + 0.088, -0.13], [1, 0.16, 0.3])
      turned(
        s,
        f,
        [
          [0.022, 0],
          [0.026, 0.01],
          [0.026, 0.07],
          [0.01, 0.095],
          [0.01, 0.12]
        ],
        7,
        ['#4fae8a', '#6fcfa8', '#8fe0c0', '#4fae8a']
      )
      drum(s, {...f, o: place(f, 0, 0, 0.118)}, 0.009, 0.014, 6, '#b98a55')
      drum(s, {...f, o: place(f, 0, 0, 0.02)}, 0.0275, 0.03, 7, '#fff6e0', null)
    })
  })
  // Wiosło wetknięte między bale
  beam(s, [-0.5, y + 0.075, -0.12], [-l + 0.01, y + 0.38, -0.2], 0.018, '#a8703d', 5)
  beam(s, [-0.5, y + 0.075, 0.12], [-l + 0.01, y + 0.38, 0.2], 0.018, '#a8703d', 5)
  for (const side of [1, -1])
    listek(
      s,
      [
        [-l + 0.03, y + 0.33, side * 0.19],
        [-l - 0.01, y + 0.37, side * 0.2],
        [-l - 0.03, y + 0.5, side * 0.236],
        [-l + 0.02, y + 0.5, side * 0.232],
        [-l + 0.045, y + 0.38, side * 0.2]
      ],
      '#c98a4b'
    )
  return s
}

/** Wysokość fali w punkcie `i` burty */
const fala = (i: number): number => (i % 2 ? 0.032 : -0.004) + ((i * 5) % 3) * 0.004

/** Fale dookoła pokładu, a w nich krążą dwie płetwy */
function morze(s: Bryla, l: number, y: number): void {
  const n = 12
  s.as({gloss: 0.9}, () =>
    both(side => {
      for (let i = 0; i < n; i++) {
        const [a, b] = side > 0 ? [i, i + 1] : [i + 1, i]
        const x = (k: number): number => -l + (2 * l * k) / n
        const k = ['#2b86a8', '#3aa0c0', '#2f93b4'][i % 3]!
        s.quad(
          [x(a), y - 0.05, side * 0.246],
          [x(b), y - 0.05, side * 0.246],
          [x(b), y + fala(b), side * 0.264],
          [x(a), y + fala(a), side * 0.264],
          k
        )
        s.quad(
          [x(a), y + fala(a), side * 0.264],
          [x(b), y + fala(b), side * 0.264],
          [x(b), y + 0.004, side * 0.205],
          [x(a), y + 0.004, side * 0.205],
          shade(k, 1.25)
        )
        s.drobne(() => beam(s, [x(a), y + fala(a) + 0.002, side * 0.262], [x(b), y + fala(b) + 0.002, side * 0.262], 0.012, '#f2fbff'))
      }
    })
  )
  both(side => {
    const x = side * 0.06 - 0.1
    s.ruch('wahacz', x, y - 0.2, 0.16, () =>
      s.as({gloss: 0.8}, () => {
        listek(
          s,
          [
            [x - 0.06, y, side * 0.247],
            [x + 0.07, y, side * 0.247],
            [x + 0.035, y + 0.07, side * 0.247],
            [x - 0.035, y + 0.125, side * 0.247],
            [x - 0.03, y + 0.06, side * 0.247]
          ],
          '#5f6f80',
          '#4a5867'
        )
      })
    )
  })
}

/** Żagiel z koszuli: reja przechodzi przez rękawy, a krawat łopocze */
function koszula(s: Bryla, x: number, y: number, kolor: string, drzewce: string): void {
  tyczka(s, [x, y + 0.04, 0], [x, 0.958, 0], 0.034, drzewce, 5, 6)
  tyczka(s, [x - 0.275, 0.885, 0], [x + 0.275, 0.885, 0], 0.022, drzewce, 2)
  const jasny = shade(kolor, 1.06)
  s.as({gloss: 0.1, sway: 0.05}, () => {
    s.bevel(x, 0.6, 0, 0.27, 0.285, 0.1, kolor, {r: 0.035, top: jasny, edge: shade(kolor, 0.93), bottom: true})
    for (const e of [1, -1])
      s.tube(
        [
          [x + e * 0.1, 0.845, 0],
          [x + e * 0.19, 0.83, 0.005],
          [x + e * 0.25, 0.74, 0.012]
        ],
        0.046,
        shade(kolor, 0.95),
        {sides: 7, r2: 0.052}
      )
    both(side => {
      const f = frame([x, 0.74, side * 0.05], [0, 0, side])
      // Kołnierzyk i krawat
      for (const e of [1, -1]) {
        const rog: [number, number][] = [
          [0, 0.1],
          [e * 0.065, 0.135],
          [e * 0.05, 0.075]
        ]
        flat(s, f, e > 0 ? rog.toReversed() : rog, jasny, 0.008)
      }
      flat(
        s,
        f,
        [
          [-0.009, 0.08],
          [-0.03, -0.075],
          [0, -0.105],
          [0.03, -0.075],
          [0.009, 0.08]
        ],
        '#d8432f',
        0.006
      )
      flat(
        s,
        f,
        [
          [-0.012, 0.075],
          [0.012, 0.075],
          [0.017, 0.105],
          [-0.017, 0.105]
        ],
        '#b93324',
        0.012
      )
      s.drobne(() => {
        for (const [b, w] of [
          [0.02, 0.018],
          [-0.025, 0.026],
          [-0.065, 0.032]
        ] as const)
          flat(
            s,
            f,
            [
              [-w / 2 - 0.004, b - 0.008],
              [w / 2 + 0.002, b + 0.006],
              [w / 2 + 0.002, b + 0.016],
              [-w / 2 - 0.004, b + 0.002]
            ],
            '#ffd76a',
            0.0075
          )
        // Kieszonka z długopisem i łata
        pane(s, f, 0.075, 0.03, 0.055, 0.055, shade(kolor, 0.86), 0.003)
        pane(s, f, 0.075, 0.052, 0.055, 0.012, shade(kolor, 0.78), 0.0045)
        pane(s, f, 0.088, 0.068, 0.008, 0.035, '#2f6db0', 0.006)
        pane(s, f, -0.085, -0.07, 0.055, 0.05, '#7fb8d0', 0.003)
        nity(s, f, [-0.105, -0.088], [-0.065, -0.088], 3, 0.003, '#2f5f7a')
        nity(s, f, [-0.105, -0.052], [-0.065, -0.052], 3, 0.003, '#2f5f7a')
      })
    })
  })
}

/** Skarpeta w paski zamiast rękawa lotniskowego */
function skarpeta(s: Bryla, x: number, y: number): void {
  tyczka(s, [x, y + 0.04, 0], [x, y + 0.6, 0], 0.024, '#a8703d', 0)
  s.as({sway: 0.16}, () => {
    const os: Vec[] = [
      [x + 0.01, y + 0.57, 0],
      [x + 0.055, y + 0.568, 0],
      [x + 0.1, y + 0.56, 0],
      [x + 0.145, y + 0.545, 0],
      [x + 0.185, y + 0.515, 0],
      [x + 0.2, y + 0.46, 0]
    ]
    for (let i = 0; i < os.length - 1; i++)
      s.tube([os[i]!, os[i + 1]!], 0.036 - i * 0.001, i % 2 ? WHITE : '#d8432f', {sides: 6, caps: i === 4, r2: 0.035 - i * 0.001})
  })
}

function krab(s: Bryla, x: number, y: number, z: number): void {
  s.as({gloss: 0.7}, () => {
    s.ico(x, y + 0.018, z, 0.034, ['#e0532f', '#f0693f'], {squash: 0.6})
    for (const e of [1, -1]) {
      wire(
        s,
        [
          [x + e * 0.028, y + 0.02, z],
          [x + e * 0.055, y + 0.035, z + 0.006],
          [x + e * 0.05, y + 0.06, z + 0.006]
        ],
        0.01,
        '#e0532f'
      )
      s.ico(x + e * 0.048, y + 0.066, z + 0.006, 0.015, '#f0693f')
      beam(s, [x + e * 0.01, y + 0.03, z], [x + e * 0.012, y + 0.055, z], 0.006, '#e0532f')
      s.ico(x + e * 0.012, y + 0.058, z, 0.008, '#16181d')
    }
  })
}

const PRZED_PANDA: Loze = {x: 0.29, half: 0.445, z: 0.15, dno: 0.217, gora: 0.51}

const naSkali = (a: number, r: number): [number, number] => [Math.cos(a) * r, Math.sin(a) * r - 0.008]

/** Panda siedzi na wadze łazienkowej, przytula cały pęk bambusa i próbuje już pierwszej tyczki */
function panda(p: Part): Bryla {
  const {c} = p
  const {s, l, y} = podwozie(p, shade(c.body, 0.62), c.body)
  const [futro, czarne] = [c.accent, c.roof]
  const jasne = shade(c.body, 1.35)
  // Waga, której wskazówka utknęła na czerwonym
  s.as({gloss: 0.7}, () => {
    s.bevel(-0.43, y, 0, 0.58, 0.1, 0.5, jasne, {r: 0.025, top: shade(c.body, 1.6), edge: shade(c.body, 1.5)})
    both(side => {
      const f = frame([-0.43, y + 0.05, side * 0.25], [0, 0, side])
      drum(s, f, 0.062, 0.016, 12, shade(c.body, 0.6), '#fbfaf4')
      s.drobne(() => {
        for (let i = 0; i < 7; i++) {
          const a = Math.PI * (1.08 - (i / 7) * 1.16)
          const b = a - Math.PI * 0.145
          flat(
            s,
            f,
            [naSkali(b, 0.036), naSkali(b, 0.05), naSkali(a, 0.05), naSkali(a, 0.036)],
            ['#4fae4a', '#4fae4a', '#9ac23a', '#f2c41c', '#f29a1c', '#e0453a', '#c8202d'][i]!,
            0.0175
          )
        }
      })
      // Obie burty patrzą na osobną tarczę, więc wskazówka dygocze przy swoim końcu skali
      s.ruch('wahacz', -0.43, y + 0.042, 0.12, () => {
        flat(
          s,
          f,
          [
            [-0.004, -0.014],
            [0.006, -0.01],
            [0.047, 0.004],
            [-0.004, 0.0]
          ],
          '#23252b',
          0.02
        )
      })
      s.drobne(() => drum(s, {...f, o: place(f, 0, -0.008, 0.019)}, 0.009, 0.005, 6, '#23252b'))
    })
  })
  // Brzuch z centymetrem krawieckim, czarne barki
  owal(
    s,
    [
      [0.19, 0.2, y + 0.1],
      [0.235, 0.24, y + 0.17],
      [0.235, 0.245, y + 0.27],
      [0.195, 0.215, y + 0.37],
      [0.13, 0.15, y + 0.455],
      [0, 0, y + 0.47]
    ],
    [shade(futro, 0.94), futro, czarne, shade(czarne, 1.25)],
    {x: -0.45, n: 12}
  )
  obrecz(s, [0.236, 0.243, y + 0.2], 0.03, 0.006, '#f2c230', {x: -0.45, n: 12})
  s.drobne(() => {
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2 + 0.13
      const at = (h: number): Vec => [-0.45 + Math.cos(a) * 0.243, y + h, -Math.sin(a) * 0.25]
      beam(s, at(0.204), at(i % 4 ? 0.214 : 0.226), 0.006, '#5a4a1c')
    }
    both(side =>
      listek(
        s,
        [
          [-0.26, y + 0.2, side * 0.155],
          [-0.235, y + 0.2, side * 0.145],
          [-0.225, y + 0.12, side * 0.15],
          [-0.25, y + 0.12, side * 0.16]
        ],
        '#f2c230'
      )
    )
    s.ico(-l + 0.035, y + 0.17, 0, 0.04, futro)
  })
  glowa(s, -0.4, y + 0.582, futro, czarne)
  both(side => {
    // Nogi po obu stronach pęku, podeszwami do przodu
    s.tube(
      [
        [-0.42, y + 0.16, side * 0.19],
        [-0.25, y + 0.16, side * 0.222],
        [-0.12, y + 0.13, side * 0.222]
      ],
      0.066,
      czarne,
      {sides: 7, r2: 0.056}
    )
    const f = frame([-0.1, y + 0.135, side * 0.222], [1, 0.1, 0])
    turned(
      s,
      f,
      [
        [0.05, -0.05],
        [0.066, 0],
        [0.066, 0.03],
        [0.05, 0.05],
        [0, 0.05]
      ],
      8,
      [czarne, shade(czarne, 1.2), shade(czarne, 1.35), shade(czarne, 1.1)]
    )
    s.drobne(() => {
      flat(s, f, circle(0.022, 7, 0, -0.012), '#e0a0a0', 0.053)
      for (const [a, b] of [
        [-0.027, 0.018],
        [0, 0.032],
        [0.027, 0.018]
      ] as const)
        flat(s, f, circle(0.0095, 5, a, b), '#e0a0a0', 0.053)
    })
    // Ramiona obejmują bambus od góry
    s.tube(
      [
        [-0.4, y + 0.37, side * 0.16],
        [-0.22, y + 0.35, side * 0.225],
        [-0.02, y + 0.36, side * 0.215],
        [0.05, y + 0.39, side * 0.14]
      ],
      0.06,
      czarne,
      {sides: 7, r2: 0.05}
    )
    s.ico(0.06, y + 0.405, side * 0.1, 0.06, [czarne, shade(czarne, 1.25)], {squash: 0.8})
    s.drobne(() => {
      for (const e of [-0.028, 0, 0.028]) beam(s, [0.06 + e, y + 0.4, side * 0.065], [0.06 + e, y + 0.38, side * 0.04], 0.012, WHITE, 4)
    })
  })
  // Kłonice i żerdzie, na których leży bambus
  for (const x of [0.24, 0.62]) {
    s.barrel(x, y + 0.016, 0, 0.016, 0.44, shade(c.body, 0.7), {along: 'z', sides: 6, cap: PRZEKROJ})
    both(side => {
      tyczka(s, [x, y, side * 0.19], [x, y + 0.4, side * 0.19], 0.034, jasne, 2)
      s.drobne(() => {
        for (const h of [0.03, 0.044]) beam(s, [x - 0.022, y + h, side * 0.19], [x + 0.022, y + h, side * 0.19], 0.042, SZNUR, 4)
      })
    })
  }
  // Ogryzione kawałki i listki: dieta trwa od rana
  s.drobne(() => {
    for (const [x, z, a] of [
      [0.36, 0.21, 0.5],
      [0.47, -0.205, -0.4],
      [0.5, 0.215, -0.2],
      [0.12, -0.2, 0.3]
    ] as const) {
      tyczka(s, [x - 0.035, y + 0.014, z - a * 0.03], [x + 0.035, y + 0.014, z + a * 0.03], 0.026, '#a8d466', 1)
      liscie(s, [x + 0.05, y + 0.012, z], 1, 0.06)
    }
  })
  return s
}

/** Głowa pandy z tyczką w pyszczku, którą widać z obu burt */
function glowa(s: Bryla, x: number, y: number, futro: string, czarne: string): void {
  owal(
    s,
    [
      [0.09, 0.1, y - 0.155],
      [0.16, 0.18, y - 0.09],
      [0.175, 0.205, y],
      [0.15, 0.17, y + 0.085],
      [0.08, 0.09, y + 0.14],
      [0, 0, y + 0.155]
    ],
    [shade(futro, 0.9), shade(futro, 0.96), futro, futro, shade(futro, 1.04)],
    {x, n: 12}
  )
  both(side => {
    s.ico(x - 0.02, y + 0.13, side * 0.135, 0.055, [czarne, shade(czarne, 1.3)], {squash: 0.95})
    // Łaty pod oczami są większe niż oczy, więc widać je też z samego boku
    const f: Frame = frame([x + 0.138, y + 0.012, side * 0.118], [0.85, 0.05, side * 0.6])
    const lata = circle(0.05, 9).map(([a, b]): [number, number] => [a * 0.95 - side * b * 0.35, b * 1.15])
    flat(s, f, lata, czarne, 0.012)
    for (let i = 0; i < 9; i++) {
      const [a, b] = [lata[i]!, lata[(i + 1) % 9]!]
      s.quad(place(f, ...a, -0.03), place(f, ...b, -0.03), place(f, ...b, 0.012), place(f, ...a, 0.012), czarne)
    }
    s.drobne(() => oko(s, {...f, o: place(f, side * -0.006, 0.012, 0.012)}, 0.022, [side * 0.3, -0.4]))
  })
  s.ico(x + 0.165, y - 0.055, 0, 0.075, [shade(futro, 1.04), futro], {squash: 0.72})
  s.as({gloss: 0.8}, () => s.ico(x + 0.228, y - 0.03, 0, 0.024, '#16181d', {squash: 0.7}))
  s.ruch('wahacz', x + 0.1, y - 0.1, 0.07, () => {
    const px = x + 0.235
    tyczka(s, [px, y - 0.092, -0.215], [px, y - 0.075, 0.225], 0.03, '#a8d466', 4)
    liscie(s, [px, y - 0.07, 0.2], 1)
    liscie(s, [px, y - 0.085, -0.19], 1)
    s.drobne(() => s.ico(x + 0.19, y - 0.118, 0, 0.034, '#b95a5a', {squash: 0.5}))
  })
}

export const BAMBUS: Projekty = {
  'towarowy-tratwa': {model: tratwa, towar: s => void sztuki(s, 'bambus', NA_TRATWIE, tyczki)},
  'towarowy-panda': {model: panda, towar: s => void sztuki(s, 'bambus', PRZED_PANDA, tyczki)}
}
