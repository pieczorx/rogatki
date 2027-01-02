import {shade, Shape, type Vec} from '../../kit.ts'
import type {Bryla} from '../bryla.ts'
import {BARWY, prog} from '../ladunki.ts'
import type {Part} from '../livery.ts'
import {beam, both, circle, drum, flat, type Frame, frame, pane, place, slat, turned, wire} from '../parts.ts'
import {gwiazdka, listek, naczynie, owal, palak, podwozie, waz} from './czesci.ts'
import type {Projekty} from './projekt.ts'

/** Przegródki foremki: cztery w rzędzie, dwa rzędy */
const KOSTKI = {x0: -0.515, x1: 0.285, z: 0.222, dno: 0.222, gora: 0.405} as const
const KROK = (KOSTKI.x1 - KOSTKI.x0) / 4
const srodekKostki = (i: number): [x: number, z: number] => [KOSTKI.x0 + KROK * ((i % 4) + 0.5), (i < 4 ? 1 : -1) * (KOSTKI.z / 2 + 0.002)]

/** Gumowa foremka na lód: osiem kubełków pod wspólnym kołnierzem i jeden wygięty róg, za który już ktoś ciągnął */
function foremka(p: Part): Bryla {
  const {c} = p
  const {s, l, y} = podwozie(p, '#3b5668', '#b9d3de')
  const {x0, x1, z, dno, gora} = KOSTKI
  const jasny = shade(c.body, 1.25)
  const [fx0, fx1, fz] = [x0 - 0.06, x1 + 0.04, 0.272]
  // Wszystko, co u góry, podnosi się przy wygiętym rogu
  const gnij = ([a, b, d]: Vec): Vec => {
    const k = Math.max(0, 1 - Math.hypot(a - fx0, (d - fz) * 0.9) / 0.27)
    const wys = Math.max(0, (b - y) / (gora - y))
    return [a + k * k * 0.03 * wys, b + k * k * 0.15 * wys, d - k * k * 0.03 * wys]
  }
  const quad = (a: Vec, b: Vec, d: Vec, e: Vec, kolor: string): void => void s.quad(gnij(a), gnij(b), gnij(d), gnij(e), kolor)
  s.as({gloss: 0.55}, () => {
    for (let i = 0; i < 8; i++) {
      const [cx, cz] = srodekKostki(i)
      // Kubełek z zewnątrz zwęża się ku dołowi, a w środku jest ciemniejszy
      const [a, b, e, f] = [KROK / 2 - 0.004, z / 2 - 0.004, KROK / 2 - 0.026, z / 2 - 0.026]
      const rogi = (u: number, v: number, h: number): Vec[] => [
        [cx - u, h, cz + v],
        [cx + u, h, cz + v],
        [cx + u, h, cz - v],
        [cx - u, h, cz - v]
      ]
      const [g, d] = [rogi(a, b, gora), rogi(e, f, y)]
      const [gw, dw] = [rogi(a - 0.01, b - 0.01, gora + 0.001), rogi(e - 0.006, f - 0.006, dno - 0.012)]
      for (let k = 0; k < 4; k++) {
        const n = (k + 1) % 4
        quad(d[k]!, d[n]!, g[n]!, g[k]!, shade(c.body, i % 2 ? 0.96 : 1.04))
        quad(dw[n]!, dw[k]!, gw[k]!, gw[n]!, shade(c.body, [0.62, 0.72, 0.8, 0.7][k]!))
      }
      quad(dw[0]!, dw[1]!, dw[2]!, dw[3]!, shade(c.body, 0.5))
      // Śnieżynka na burcie
      const side = cz > 0 ? 1 : -1
      if (i === 4 || i === 0) continue
      const sn = frame([cx, y + 0.115, cz + side * (z / 2 - 0.013)], [0, -0.12, side])
      s.drobne(() => {
        for (const t of [0, 1, 2]) {
          const q = (t / 3) * Math.PI
          const [cs, si] = [Math.cos(q) * 0.05, Math.sin(q) * 0.05]
          beam(s, place(sn, -cs, -si, 0.001), place(sn, cs, si, 0.001), 0.011, c.accent)
        }
        gwiazdka(s, sn, 0.03, 6, c.accent, {lift: 0.008, wglebienie: 0.5, obrot: 0})
      })
    }
    // Kołnierz: kratka między kubełkami i brzeg wywinięty na zewnątrz
    const xs = Array.from({length: 5}, (_, i) => x0 + KROK * i)
    const g = gora + 0.001
    const t = 0.0145
    const plat = (ax: number, bx: number, az: number, bz: number): void => quad([ax, g, bz], [bx, g, bz], [bx, g, az], [ax, g, az], jasny)
    const wzdluz = [
      [z - t + 0.002, z],
      [-0.0125, 0.0125],
      [-z, -z + t - 0.002]
    ] as const
    for (let i = 0; i < 4; i++) for (const [a, b] of wzdluz) plat(xs[i]! + (i ? t : 0.0125), xs[i + 1]! - t + (i === 3 ? 0.002 : 0), a, b)
    for (const [i, x] of xs.entries()) if (i) plat(x - t, x + (i < 4 ? t : 0), -z, z)
    // Przy wygiętym końcu kratka dzieli się tak samo jak brzeg, inaczej zostałyby między nimi szpary
    for (const k of [-1, -0.5, 0, 0.5]) plat(x0, x0 + t, k * z, (k + 0.5) * z)
    const obwod = [0, t, KROK - t, KROK + t].map((u): [number, number] => [u / (x1 - x0), 1])
    const dodaj = (ax: number, az: number, bx: number, bz: number, ile: number): void => {
      for (let i = 0; i < ile; i++) obwod.push([ax + ((bx - ax) * i) / ile, az + ((bz - az) * i) / ile])
    }
    dodaj(1, 1, 1, -1, 1)
    dodaj(1, -1, 0, -1, 1)
    dodaj(0, -1, 0, 1, 4)
    const na = ([a, b]: readonly [number, number], k: number, h: number): Vec => [
      x0 - k * (x0 - fx0) + a * (x1 - x0 + k * (fx1 - x1 + x0 - fx0)),
      g + h,
      b * (z + k * (fz - z))
    ]
    for (let i = 0; i < obwod.length; i++) {
      const [a, b] = [obwod[i]!, obwod[(i + 1) % obwod.length]!]
      quad(na(a, 0.8, 0.012), na(b, 0.8, 0.012), na(b, 0, 0), na(a, 0, 0), jasny)
      quad(na(a, 1, 0), na(b, 1, 0), na(b, 0.8, 0.012), na(a, 0.8, 0.012), shade(c.body, 1.45))
      quad(na(a, 0.94, -0.026), na(b, 0.94, -0.026), na(b, 1, 0), na(a, 1, 0), c.body)
      quad(na(a, 0, -0.026), na(b, 0, -0.026), na(b, 0.94, -0.026), na(a, 0.94, -0.026), shade(c.body, 0.6))
    }
  })
  // Sople pod kołnierzem
  s.drobne(() =>
    s.as({gloss: 1}, () =>
      both(side => {
        for (const [i, x] of [-0.33, -0.3, -0.12, 0.07, 0.1, 0.25].entries()) {
          const h = [0.06, 0.035, 0.05, 0.065, 0.04, 0.05][i]!
          s.cylinder(x * side - 0.03, gora - 0.025 - h, side * 0.256, 0.001, h, '#e0f4fb', {sides: 5, r2: 0.011})
        }
      })
    )
  )
  // Plaster na pęknięciu: pamiątka po peronie
  both(side => {
    const [cx, cz] = srodekKostki(side > 0 ? 0 : 4)
    const f = frame([cx, y + 0.1, cz + side * (z / 2 - 0.012)], [0, -0.1, side])
    s.drobne(() => {
      wire(
        s,
        [
          [-0.055, 0.075],
          [-0.02, 0.045],
          [-0.035, 0.01],
          [0.01, -0.02],
          [-0.005, -0.06]
        ].map(([a, b]) => place(f, a!, b!, 0.0015)),
        0.006,
        shade(c.body, 0.45)
      )
      for (const o of [0.7, -0.7]) {
        const [cs, sn] = [Math.cos(o), Math.sin(o)]
        const g = {...f, r: [f.r[0] * cs, sn, f.r[2] * cs] as Vec, u: [-f.r[0] * sn, cs, -f.r[2] * sn] as Vec}
        pane(s, g, 0, 0, 0.1, 0.03, '#f0c090', o > 0 ? 0.005 : 0.0065)
        pane(s, g, 0, 0, 0.032, 0.026, '#fbe3c4', o > 0 ? 0.0075 : 0.0082)
      }
    })
  })
  lemoniada(s, 0.47, y, -0.105)
  pingwin(s, 0.47, y, 0.115)
  // Kałuża po ostatniej kostce
  s.as({gloss: 1}, () =>
    owal(
      s,
      [
        [0.07, 0.05, y],
        [0.06, 0.042, y + 0.004],
        [0, 0, y + 0.005]
      ],
      '#8fd0ea',
      {x: l - 0.1, z: 0.13, n: 9}
    )
  )
  return s
}

/** Kostka lodu: sfazowana, z jaśniejszym odbiciem na wierzchu */
function kostka(i: number, w: number, h: number, d: number): Shape {
  const k = new Shape()
  k.look({season: 'czysty', gloss: 1})
  const barwa = BARWY.lod[i % 3]!
  k.bevel(0, 0, 0, w, h, d, barwa, {r: 0.016, top: shade(barwa, 1.08), edge: '#f2fbff', bottom: true})
  const f = frame([0, h, 0], [0, 1, 0], [0, 0, -1])
  flat(
    k,
    f,
    [
      [-w * 0.3, d * 0.08],
      [-w * 0.18, d * 0.02],
      [w * 0.02, d * 0.3],
      [-w * 0.1, d * 0.32]
    ],
    '#ffffff',
    0.001
  )
  return k
}

/** Kostki wypełniają kubełki, a potem rosną na nich następne, każda trochę przekręcona */
function wForemce(s: Bryla): void {
  const ile = 16
  for (let i = 0; i < ile; i++) {
    const pietro = i >> 3
    const k = [1, 6, 3, 4, 2, 5, 0, 7][i % 8]!
    const [x, z] = srodekKostki(k)
    s.ruch('sztuka', 0, 0, prog(i, ile), () => {
      if (pietro) s.add(kostka(i, 0.142, 0.118, 0.142), x, KOSTKI.gora + 0.012, z, ((i * 5) % 7) * 0.11 - 0.33)
      else s.add(kostka(i, 0.142, 0.19, 0.16), x, KOSTKI.dno, z)
    })
  }
}

/** Szklanka lemoniady, która czeka na swoją kostkę: cytryna, słomka i papierowy parasol */
function lemoniada(s: Bryla, x: number, y: number, z: number): void {
  s.as({gloss: 1}, () => {
    owal(
      s,
      [
        [0.066, 0.066, y],
        [0.07, 0.07, y + 0.03]
      ],
      '#e8fbff',
      {x, z, n: 10}
    )
    owal(
      s,
      [
        [0.07, 0.07, y + 0.03],
        [0.088, 0.088, y + 0.225],
        [0, 0, y + 0.225]
      ],
      ['#ffe066', '#fff0a0'],
      {x, z, n: 10}
    )
    naczynie(
      s,
      [
        [0.088, 0.088, y + 0.225],
        [0.093, 0.093, y + 0.275]
      ],
      '#d6f2fa',
      {x, z, n: 10, gruba: 0.009, srodek: '#c5e8ef', brzeg: '#ffffff', dno: '#fff0a0'}
    )
    // Paski połysku, bo szkło jest tylko na niby
    for (const a of [0.9, 2.3, 4.0, 5.4]) {
      const at = (o: number, r: number, h: number): Vec => [x + Math.cos(a + o) * r, y + h, z - Math.sin(a + o) * r]
      s.quad(at(-0.1, 0.073, 0.045), at(0.1, 0.073, 0.045), at(0.1, 0.0885, 0.21), at(-0.1, 0.0885, 0.21), '#ffffff')
    }
    s.add(kostka(1, 0.055, 0.05, 0.055), x - 0.03, y + 0.205, z + 0.025, 0.5)
  })
  // Plasterek cytryny nacięty na brzegu
  both(side => {
    const f = frame([x + 0.068, y + 0.285, z + 0.06 + side * 0.006], [0.15 * side, 0, side])
    flat(s, f, circle(0.05, 11), '#f2c21a')
    flat(s, f, circle(0.042, 11), '#fff6c8', 0.001)
    s.drobne(() => {
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2
        flat(
          s,
          f,
          [
            [Math.cos(a) * 0.008, Math.sin(a) * 0.008],
            [Math.cos(a - 0.38) * 0.036, Math.sin(a - 0.38) * 0.036],
            [Math.cos(a + 0.38) * 0.036, Math.sin(a + 0.38) * 0.036]
          ],
          '#ffd93a',
          0.002
        )
      }
    })
  })
  // Słomka w paski, zgięta w stronę pingwina
  const sl: Vec[] = [
    [x - 0.015, y + 0.2, z],
    [x - 0.035, y + 0.42, z + 0.01],
    [x - 0.03, y + 0.455, z + 0.05],
    [x - 0.02, y + 0.435, z + 0.12]
  ]
  for (let i = 0; i < 6; i++) {
    const at = (k: number): Vec => [
      sl[0]![0] + ((sl[1]![0] - sl[0]![0]) * k) / 6,
      sl[0]![1] + ((sl[1]![1] - sl[0]![1]) * k) / 6,
      sl[0]![2] + ((sl[1]![2] - sl[0]![2]) * k) / 6
    ]
    beam(s, at(i), at(i + 1), 0.018, i % 2 ? '#ffffff' : '#e0453a', 5)
  }
  wire(s, sl.slice(1), 0.018, '#e0453a', 5)
  // Parasolka
  const [px, py, pz] = [x + 0.035, y + 0.43, z - 0.05]
  beam(s, [x + 0.01, y + 0.2, z - 0.03], [px, py, pz], 0.008, '#c98f4e', 4)
  const f = frame([px, py, pz], [0.18, 1, -0.2], [1, 0, 0])
  const n = 8
  for (let i = 0; i < n; i++) {
    const at = (k: number, r: number, up: number): Vec =>
      place(f, Math.cos((k / n) * Math.PI * 2) * r, Math.sin((k / n) * Math.PI * 2) * r, up)
    const barwa = i % 2 ? '#ff7aa0' : '#ffe27a'
    s.tri(at(i, 0.09, -0.032), at(i + 1, 0.09, -0.032), place(f, 0, 0, 0.022), barwa).tri(
      at(i + 1, 0.09, -0.032),
      at(i, 0.09, -0.032),
      place(f, 0, 0, 0.016),
      shade(barwa, 0.75)
    )
  }
}

/** Pingwin przyszedł sprawdzić, czy to na pewno jego lód */
function pingwin(s: Bryla, x: number, y: number, z: number): void {
  const czarny = '#2b3140'
  s.as({gloss: 0.4}, () => {
    owal(
      s,
      [
        [0.055, 0.05, y + 0.006],
        [0.075, 0.068, y + 0.05],
        [0.066, 0.06, y + 0.12],
        [0.05, 0.048, y + 0.158],
        [0.058, 0.056, y + 0.19],
        [0.046, 0.044, y + 0.226],
        [0, 0, y + 0.244]
      ],
      [czarny, czarny, shade(czarny, 1.2), czarny, shade(czarny, 1.15), czarny],
      {x, z, n: 9}
    )
    owal(
      s,
      [
        [0.04, 0.03, y + 0.012],
        [0.058, 0.042, y + 0.052],
        [0.05, 0.036, y + 0.115],
        [0.02, 0.016, y + 0.148]
      ],
      '#f7f9fb',
      {x, z: z + 0.032, n: 8}
    )
    owal(
      s,
      [
        [0.026, 0.02, y + 0.168],
        [0.04, 0.026, y + 0.188],
        [0.032, 0.022, y + 0.214],
        [0, 0, y + 0.22]
      ],
      '#f7f9fb',
      {x, z: z + 0.034, n: 7}
    )
  })
  const f = frame([x, y + 0.19, z + 0.058], [0, 0.05, 1])
  s.drobne(() => {
    for (const e of [-1, 1]) {
      drum(s, {...f, o: place(f, e * 0.017, 0.008)}, 0.008, 0.005, 6, '#16181d')
      flat(s, f, circle(0.007, 5, e * 0.03, -0.006), '#f2a0a0', 0.003)
    }
    turned(
      s,
      {...f, o: place(f, 0, -0.006)},
      [
        [0.013, 0],
        [0, 0.034]
      ],
      5,
      ['#f59a1c']
    )
    for (const e of [-1, 1]) s.box(x + e * 0.03, y, z + 0.05, 0.036, 0.012, 0.056, '#f59a1c', {taper: 0.8})
  })
  for (const e of [-1, 1])
    listek(
      s,
      [
        [x + e * 0.05, y + 0.145, z],
        [x + e * 0.066, y + 0.1, z + 0.022],
        [x + e * 0.1, y + 0.05, z + 0.008],
        [x + e * 0.068, y + 0.09, z - 0.022]
      ],
      shade(czarny, 1.1)
    )
}

/** Zarys kry z góry: poszarpany, żeby nikt nie pomylił jej z deską */
const KRA: readonly (readonly [x: number, z: number])[] = [
  [-0.69, 0.09],
  [-0.66, 0.2],
  [-0.5, 0.235],
  [-0.34, 0.215],
  [-0.17, 0.245],
  [0.02, 0.222],
  [0.2, 0.248],
  [0.38, 0.225],
  [0.55, 0.238],
  [0.67, 0.17],
  [0.705, 0.02],
  [0.66, -0.15],
  [0.56, -0.236],
  [0.36, -0.222],
  [0.19, -0.246],
  [0.0, -0.224],
  [-0.18, -0.243],
  [-0.36, -0.22],
  [-0.52, -0.238],
  [-0.67, -0.19],
  [-0.7, -0.05]
]
const kra = (k: number): [number, number][] => KRA.map(([a, b]) => [a * (1 - (k - 1) * 0.02) * Math.min(1, k), b * k])

/** Foka na krze: podbija piłkę nosem, a za nią jadą bloki lodu. Pod krą chlupie morze, tylko nie wiadomo które. */
function foka(p: Part): Bryla {
  const {c} = p
  const {s, l, y} = podwozie(p, '#2f5f86', '#3f93c4')
  const lod = c.body
  const cien = shade(lod, 0.78)
  const wierzch = y + 0.09
  // Grzbiety fal przy burcie
  s.drobne(() =>
    both(side => {
      for (let i = 0; i < 8; i++) {
        const x = -l + 0.08 + i * 0.185
        flat(
          s,
          frame([x, y + 0.002, side * 0.213], [0, 1, 0], [0, 0, -side]),
          [
            [-0.05, -0.018],
            [0.05, -0.018],
            [0.02, 0.006],
            [-0.02, 0.006]
          ],
          '#bfe6f5'
        )
      }
    })
  )
  // Kra: poszarpany brzeg, dwa odcienie i czapa śniegu
  const pas = (k0: number, h0: number, k1: number, h1: number, barwy: readonly string[]): void => {
    const [a, b] = [kra(k0), kra(k1)]
    for (let i = 0; i < a.length; i++) {
      const j = (i + 1) % a.length
      s.quad(
        [a[i]![0], h0, a[i]![1]],
        [a[j]![0], h0, a[j]![1]],
        [b[j]![0], h1, b[j]![1]],
        [b[i]![0], h1, b[i]![1]],
        barwy[(i * 2) % barwy.length]!
      )
    }
  }
  s.as({gloss: 0.95}, () => {
    pas(0.94, y, 1.05, y + 0.035, [cien, shade(lod, 0.7), shade(lod, 0.84)])
    pas(1.05, y + 0.035, 1.02, wierzch - 0.022, [shade(lod, 0.92), shade(lod, 0.84), lod])
  })
  pas(1.02, wierzch - 0.022, 0.95, wierzch, ['#ffffff', shade(lod, 1.06)])
  s.prism(kra(0.95).toReversed(), wierzch - 0.02, 0.02, '#ffffff', {top: '#fbfeff'})
  // Kryształy trzymają bloki na miejscu
  s.as({gloss: 1}, () =>
    both(side => {
      for (const [x, h, t] of [
        [-0.64, 0.1, -0.3],
        [-0.44, 0.07, 0.2],
        [-0.22, 0.085, -0.15],
        [-0.02, 0.11, 0.3]
      ] as const) {
        const z = side * 0.226
        s.lathe(
          x,
          wierzch - 0.01,
          z,
          [
            [0.032, 0],
            [0.036, h * 0.55],
            [0, h]
          ],
          ['#9bd3ea', '#e0f4fb'],
          5,
          t * 3
        )
        s.drobne(() =>
          s.lathe(
            x + 0.045,
            wierzch - 0.01,
            z * 0.98,
            [
              [0.02, 0],
              [0.022, h * 0.3],
              [0, h * 0.55]
            ],
            ['#bfe6f5', '#ffffff'],
            5,
            t
          )
        )
      }
    })
  )
  // Sople z brzegu kry nad wodą
  s.drobne(() =>
    s.as({gloss: 1}, () =>
      both(side =>
        [-0.5, -0.17, 0.2, 0.55].forEach((x, i) =>
          s.cylinder(x, y + 0.002, side * 0.25, 0.002, 0.045 + (i % 2) * 0.01, '#e0f4fb', {sides: 4, r2: 0.014})
        )
      )
    )
  )
  zwierz(s, c.roof, c.accent, wierzch)
  drogowskaz(s, 0.085, wierzch, -0.185)
  walizka(s, 0.13, wierzch, 0.16)
  // Wiaderko śledzi na podróż
  const [wx, wz] = [0.635, 0.13]
  s.as({gloss: 0.6}, () =>
    naczynie(
      s,
      [
        [0.034, 0.034, wierzch],
        [0.045, 0.045, wierzch + 0.075]
      ],
      '#e8a92c',
      {x: wx, z: wz, n: 9, gruba: 0.007, srodek: '#5f6f7f', brzeg: '#ffce5a'}
    )
  )
  s.drobne(() => {
    palak(s, [wx, wierzch + 0.07, wz - 0.044], [wx, wierzch + 0.07, wz + 0.044], 0.045, 0.004, '#8d97a5', {n: 6, sides: 4})
    s.as({gloss: 0.9}, () => {
      for (const [dx, dz, t] of [
        [-0.012, -0.012, -0.5],
        [0.014, 0.01, 0.6]
      ] as const) {
        const g: Vec = [wx + dx + t * 0.03, wierzch + 0.11, wz + dz]
        beam(s, [wx + dx, wierzch + 0.05, wz + dz], g, 0.022, '#8fb3c9', 5)
        listek(s, [g, [g[0] + 0.026, g[1] + 0.032, g[2]], [g[0], g[1] + 0.018, g[2]], [g[0] - 0.026, g[1] + 0.032, g[2]]], '#aecbdc')
      }
    })
  })
  return s
}

/** Sama foka: wygięta jak banan, z szalikiem i piłką, która się kręci */
function zwierz(s: Bryla, skora: string, szalik: string, y: number): void {
  const brzuch = shade(skora, 1.55)
  const jasna = shade(skora, 1.18)
  s.as({gloss: 0.7}, () => {
    waz(
      s,
      [
        [[0.12, y + 0.05, 0], 0.035, 0.028],
        [[0.19, y + 0.075, 0], 0.085, 0.07],
        [[0.29, y + 0.115, 0], 0.128, 0.11],
        [[0.395, y + 0.165, 0], 0.138, 0.125],
        [[0.465, y + 0.25, 0], 0.108, 0.105],
        [[0.495, y + 0.33, 0], 0.08, 0.08],
        [[0.515, y + 0.395, 0], 0.092, 0.088],
        [[0.55, y + 0.452, 0], 0.07, 0.066],
        [[0.572, y + 0.474, 0], 0.035, 0.03]
      ],
      [skora, jasna, skora, jasna, skora, jasna, skora, jasna],
      9,
      Math.PI / 2
    )
    // Jasny brzuszek z przodu
    waz(
      s,
      [
        [[0.33, y + 0.06, 0], 0.07, 0.05],
        [[0.43, y + 0.115, 0], 0.096, 0.09],
        [[0.505, y + 0.215, 0], 0.076, 0.08],
        [[0.528, y + 0.3, 0], 0.045, 0.05]
      ],
      [shade(brzuch, 0.94), brzuch, shade(brzuch, 1.06)],
      8,
      Math.PI / 8
    )
    both(side => {
      // Płetwy: przednie rozłożone na lodzie, tylne zadarte
      const pletwa = (q: readonly Vec[], barwa: string): void => listek(s, side > 0 ? q : q.toReversed(), barwa, shade(barwa, 0.75))
      pletwa(
        [
          [0.36, y + 0.13, side * 0.1],
          [0.36, y + 0.03, side * 0.2],
          [0.415, y + 0.008, side * 0.262],
          [0.485, y + 0.01, side * 0.225],
          [0.45, y + 0.11, side * 0.1]
        ],
        shade(skora, 1.08)
      )
      pletwa(
        [
          [0.145, y + 0.04, side * 0.01],
          [0.055, y + 0.09, side * 0.03],
          [0.02, y + 0.15, side * 0.07],
          [0.06, y + 0.14, side * 0.1],
          [0.15, y + 0.07, side * 0.05]
        ],
        jasna
      )
    })
  })
  // Pysk: policzki, nos i wąsy
  s.as({gloss: 0.6}, () => {
    both(side => s.ico(0.585, y + 0.437, side * 0.03, 0.038, [brzuch, shade(brzuch, 1.06)]))
    s.ico(0.606, y + 0.465, 0, 0.022, '#1d1f24')
  })
  both(side => {
    const f = frame([0.566, y + 0.492, side * 0.052], [0.55, 0.38, side])
    s.as({gloss: 1}, () => {
      drum(s, f, 0.022, 0.01, 8, '#101216')
      s.drobne(() => {
        flat(s, f, circle(0.007, 5, side * 0.006, 0.008), '#ffffff', 0.0115)
        flat(s, f, circle(0.0035, 4, side * -0.007, -0.006), '#ffffff', 0.0115)
      })
    })
    s.drobne(() => {
      for (const [i, h] of [-0.012, 0, 0.012].entries())
        beam(s, [0.598, y + 0.436 + h, side * 0.052], [0.6 - i * 0.008, y + 0.425 + h * 2.4, side * 0.115], 0.004, '#f4f6f8')
      for (const [dx, dh] of [
        [0, 0],
        [0.012, -0.012],
        [-0.01, -0.014]
      ] as const)
        s.box(0.594 + dx, y + 0.438 + dh, side * 0.066, 0.005, 0.005, 0.005, '#3a3d45')
    })
  })
  // Szalik: gruby zwój na szyi i dwa końce z frędzlami
  const o: Vec = [0.487, y + 0.312, 0]
  const f = frame(o, [0.28, 1, 0], [1, 0, 0])
  turned(
    s,
    f,
    [
      [0.08, -0.03],
      [0.108, -0.016],
      [0.112, 0.008],
      [0.088, 0.03]
    ],
    10,
    [shade(szalik, 0.85), szalik, shade(szalik, 1.2)]
  )
  s.drobne(() =>
    turned(
      s,
      f,
      [
        [0.1125, -0.008],
        [0.1125, 0.004]
      ],
      10,
      ['#fff3d8']
    )
  )
  for (const [dz, dl] of [
    [0.05, 0.15],
    [-0.012, 0.11]
  ] as const)
    s.as({sway: 0.05}, () => {
      const a: Vec = [0.585, y + 0.305, dz]
      const at = (k: number, e: number): Vec => [a[0] + 0.02 + Math.sin(k * 2.4) * 0.016, a[1] - k * dl, a[2] + e * 0.024]
      for (let i = 0; i < 3; i++)
        listek(s, [at(i / 3, 1), at((i + 1) / 3, 1), at((i + 1) / 3, -1), at(i / 3, -1)], i % 2 ? '#fff3d8' : szalik)
      s.drobne(() => {
        for (const e of [-0.8, -0.27, 0.27, 0.8]) beam(s, at(1, e), at(1 + 0.025 / dl, e), 0.007, szalik)
      })
    })
  // Piłka plażowa kręci się na nosie
  const [px, py, r] = [0.632, y + 0.573, 0.085]
  s.ruch('korba', px, py, 2, () =>
    s.as({gloss: 0.8}, () => {
      const g = frame([px, py, 0], [0, 0, 1])
      const n = 12
      const szer = [-1, -0.62, 0, 0.62, 1]
      for (let k = 0; k < 4; k++)
        for (let i = 0; i < n; i++) {
          const at = (a: number, b: number): Vec => {
            const q = Math.sqrt(Math.max(0, 1 - szer[b]! ** 2)) * r
            return place(g, Math.cos((a / n) * Math.PI * 2) * q, Math.sin((a / n) * Math.PI * 2) * q, szer[b]! * r)
          }
          const barwa = ['#ffffff', '#e0453a', '#ffffff', '#2f9fd0', '#ffffff', '#f2c21a'][(i >> 1) % 6]!
          const [a, b, d, e] = [at(i, k), at(i + 1, k), at(i + 1, k + 1), at(i, k + 1)]
          if (k) s.tri(a, b, k === 3 ? d : d, barwa)
          if (k < 3) s.tri(a, d, e, barwa)
        }
    })
  )
}

/** Drogowskaz nad morze: każda strzałka zna inne */
function drogowskaz(s: Bryla, x: number, y: number, z: number): void {
  beam(s, [x, y - 0.01, z], [x + 0.008, y + 0.56, z], 0.026, '#a8703d', 5)
  s.ico(x + 0.008, y + 0.56, z, 0.02, '#ffffff')
  for (const [i, [h, way, barwa]] of (
    [
      [0.475, 1, '#2f9fd0'],
      [0.385, -1, '#f2c21a'],
      [0.295, 1, '#e0705a']
    ] as const
  ).entries()) {
    const [a, b, t] = [-0.05 - i * 0.008, 0.115 - i * 0.012, 0.034]
    both(side => {
      const f = frame([x, y + h, z + side * 0.016], [0, 0, side])
      const e = way * side
      const q: [number, number][] = [
        [a * e, -t],
        [b * e, -t],
        [(b + 0.038) * e, 0],
        [b * e, t],
        [a * e, t]
      ]
      flat(s, f, e > 0 ? q : q.toReversed(), barwa)
      s.drobne(() => {
        // Fala, słońce albo kotwica zamiast nazwy
        const g = {...f, o: place(f, 0.03 * e, 0)}
        if (i === 0)
          for (const v of [-0.01, 0.01])
            wire(
              s,
              [-0.05, -0.025, 0, 0.025, 0.05].map((u, k) => place(g, u, v + (k % 2 ? 0.007 : -0.005), 0.002)),
              0.007,
              '#ffffff'
            )
        else if (i === 1) gwiazdka(s, g, 0.027, 8, '#e0632a', {wglebienie: 0.6, lift: 0.002})
        else {
          slat(s, g, 0, 0, 0.007, 0.044, 0.002, '#ffffff')
          slat(s, g, 0, 0.012, 0.024, 0.006, 0.002, '#ffffff')
          wire(
            s,
            [
              [-0.02, -0.006],
              [-0.012, -0.018],
              [0, -0.023],
              [0.012, -0.018],
              [0.02, -0.006]
            ].map(([u, v]) => place(g, u!, v!, 0.002)),
            0.007,
            '#ffffff'
          )
        }
      })
    })
    const [x0, x1] = way > 0 ? [x + a, x + b] : [x - b, x - a]
    for (const e of [-1, 1]) {
      const g = frame([(x0 + x1) / 2, y + h + e * t, z], [0, e, 0], [1, 0, 0])
      pane(s, g, 0, 0, 0.032, x1 - x0, shade(barwa, e > 0 ? 1.25 : 0.7))
    }
    const tyl = frame([x + way * a, y + h, z], [-way, 0, 0])
    pane(s, tyl, 0, 0, 0.032, 2 * t, shade(barwa, 0.8))
    for (const e of [-1, 1]) {
      const n: Vec = [way * t, e * 0.038, 0]
      const mid: Vec = [x + way * (b + 0.019), y + h + (e * t) / 2, z]
      pane(s, frame(mid, n, [0, 0, 1]), 0, 0, Math.hypot(t, 0.038), 0.032, shade(barwa, 1.1))
    }
  }
}

/** Walizka z naklejką palmy */
function walizka(s: Bryla, x: number, y: number, z: number): void {
  s.as({gloss: 0.4}, () => s.bevel(x, y, z, 0.135, 0.095, 0.05, '#a8552f', {r: 0.014, top: '#c9703f', edge: '#d98a55'}))
  s.drobne(() => {
    for (const e of [-0.042, 0.042]) s.box(x + e, y - 0.001, z, 0.012, 0.098, 0.053, '#6d3520')
    palak(s, [x - 0.022, y + 0.095, z], [x + 0.022, y + 0.095, z], 0.022, 0.005, '#6d3520', {n: 5, sides: 4})
    both(side => {
      const f: Frame = frame([x, y + 0.047, z + side * 0.025], [0, 0, side])
      flat(s, f, circle(0.025, 9), '#bfe6f5', 0.002)
      pane(s, f, 0, -0.006, 0.005, 0.026, '#8a5a30', 0.003)
      gwiazdka(s, {...f, o: place(f, 0, 0.008)}, 0.017, 5, '#4f8f3e', {lift: 0.004, wglebienie: 0.3})
    })
  })
}

export const LOD: Projekty = {
  'towarowy-foremka': {model: foremka, towar: wForemce},
  'towarowy-foka': {model: foka, loze: [{x: -0.335, half: 0.35, z: 0.2, dno: 0.276, gora: 0.68}]}
}
