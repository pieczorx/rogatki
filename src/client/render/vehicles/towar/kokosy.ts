import {hash} from '../../../../shared/random.ts'
import {shade, type Vec} from '../../kit.ts'
import type {Bryla} from '../bryla.ts'
import {BARWY, prog} from '../ladunki.ts'
import {write} from '../letters.ts'
import type {Part} from '../livery.ts'
import {beam, both, circle, drum, fan, flat, type Frame, frame, pane, place, rim, wire} from '../parts.ts'
import {gwiazdka, lina, listek, naczynie, obrecz, oko, owal, type Pierscien, podwozie} from './czesci.ts'
import type {Projekty} from './projekt.ts'

const mid = (a: Vec, b: Vec, k: number): Vec => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]

/** Kokos z trzema oczkami; co któryś jest już rozłupany i widać biały miąższ */
function kokos(s: Bryla, [x, y, z]: Vec, r: number, i: number): void {
  const h = hash(i, 23)
  const c = BARWY.kokosy[h % 3]!
  if (i % 13 === 4) {
    s.as({gloss: 0.5}, () =>
      s.lathe(
        x,
        y - r * 0.8,
        z,
        [
          [r * 0.45, 0],
          [r * 0.98, r * 0.55],
          [r * 0.94, r * 1.1],
          [r * 0.76, r * 1.1],
          [r * 0.4, r * 0.62],
          [0, r * 0.55]
        ],
        [shade(c, 0.9), c, '#fffaf0', '#f4efe2', '#e4f2f4'],
        6,
        h & 3
      )
    )
    return
  }
  s.ico(x, y, z, r, [c, shade(c, 1.1), shade(c, 0.9)], {seed: i, jag: 0.07})
  // Oczka patrzą w bok i trochę w górę, na przemian w obie strony
  const a = ((h >>> 2) & 15) * 0.13 - 1 + (z < 0 || (z === 0 && i % 2) ? Math.PI : 0)
  const f = frame([x, y, z], [Math.sin(a) * 0.8, 0.6, Math.cos(a) * 0.8])
  s.drobne(() => {
    for (const [u, v] of [
      [-0.28, 0.12],
      [0.28, 0.12],
      [0, -0.28]
    ] as const)
      flat(s, f, circle(r * 0.2, 3, u * r, v * r, Math.PI / 2), '#2e1c10', r * 0.93)
  })
}

/** Układa kokosy warstwami wszędzie tam, gdzie się mieszczą; w każdej następnej leżą w dołkach poprzedniej */
function stos(
  s: Bryla,
  r: number,
  [x0, x1]: readonly [number, number],
  dno: (x: number, z: number) => number,
  warstw: number,
  wolno: (x: number, y: number, z: number, k: number) => boolean,
  limit: number
): void {
  const miejsca: Vec[] = []
  const d = r * 2.04
  for (let k = 0; k < warstw; k++) {
    const nx = Math.floor((x1 - x0) / d)
    for (let i = 0; i <= nx; i++)
      for (const z of k % 2 ? [-r, r] : [-d, 0, d]) {
        const x = (x0 + x1) / 2 + (i - nx / 2 + (k % 2 ? 0.5 : 0)) * d
        const g = hash(i, k, Math.round(z * 99))
        const p: Vec = [
          x + ((g & 7) - 3.5) * 0.0018,
          dno(x, z) + r + k * r * 1.5 + (((g >>> 3) & 7) - 3.5) * 0.0015,
          z + (((g >>> 6) & 7) - 3.5) * 0.0015
        ]
        if (wolno(...p, k)) miejsca.push(p)
      }
  }
  const n = Math.min(limit, miejsca.length)
  for (const [i, m] of miejsca.slice(0, n).entries()) s.ruch('sztuka', 0, 0, prog(i, n), () => kokos(s, m, r, i))
}

/** Liście palmy: każdy łamie się w połowie, a na wietrze kiwa */
function korona(s: Bryla, [x, y, z]: Vec, ile: number, rx: number, rz: number, zielen: string, obrot = 0.2): void {
  s.as({sway: 0.1}, () => {
    for (let i = 0; i < ile; i++) {
      const a = (i / ile) * Math.PI * 2 + obrot
      const [u, v] = [Math.cos(a), Math.sin(a)]
      const k = 0.9 + (hash(i, 4) % 3) * 0.06
      const at = (d: number, h: number, e: number): Vec => [x + u * d * rx * k - v * e, y + h, z + v * d * rz * k + u * e]
      const c = shade(zielen, [1, 1.16, 1.3][i % 3]!)
      const [lewy, prawy, grzbiet] = [at(0.5, 0.03, 0.038), at(0.5, 0.03, -0.038), at(0.55, 0.058, 0)]
      listek(s, [at(0, 0, 0), lewy, grzbiet], c)
      listek(s, [at(0, 0, 0), grzbiet, prawy], shade(c, 0.88))
      listek(s, [lewy, at(1, -0.055, 0), grzbiet], shade(c, 1.1))
      listek(s, [grzbiet, at(1, -0.055, 0), prawy], shade(c, 0.96))
    }
  })
}

/** Pień z obręczami po starych liściach */
function pien(s: Bryla, os: readonly Vec[], r: number, r2: number): void {
  s.tube(os, r, '#a3784a', {sides: 7, r2})
  s.drobne(() => {
    const n = os.length - 1
    for (let k = 0; k < n; k++)
      for (const q of [0.25, 0.75]) {
        const t = r + (r2 - r) * ((k + q) / n)
        beam(s, mid(os[k]!, os[k + 1]!, q - 0.05), mid(os[k]!, os[k + 1]!, q + 0.05), t * 2.3, '#7f5a34', 6)
      }
  })
}

const fala = (i: number): number => (i % 2 ? 0.02 : -0.008)

const HX = 0
const HL = 0.37
const HZ = 0.2
/** Płótno hamaka: zwisa w środku, a brzegi ma wyżej */
const plotno = (x: number, z: number): number => 0.185 + 0.085 + 0.2 * ((x - HX) / HL) ** 2 + 0.13 * (z / HZ) ** 2

/** Bezludna wyspa: dwie palmy, między nimi hamak pełen kokosów, a większa palma ma ciemne okulary i wolne do piątku */
function palma(p: Part): Bryla {
  const {c} = p
  const {s, l, y} = podwozie(p, shade(c.accent, 0.62), c.accent)
  // Woda i plaża
  s.as({gloss: 0.9}, () =>
    both(side => {
      const n = 10
      for (let i = 0; i < n; i++) {
        const at = (k: number, h: number, z: number): Vec => [-l + (2 * l * k) / n, y + h, side * z]
        const [a, b] = side > 0 ? [i, i + 1] : [i + 1, i]
        const k = shade(c.accent, [0.95, 1.1, 1.02][i % 3]!)
        s.quad(at(a, -0.045, 0.24), at(b, -0.045, 0.24), at(b, fala(b), 0.257), at(a, fala(a), 0.257), k)
        s.quad(at(a, fala(a), 0.257), at(b, fala(b), 0.257), at(b, 0.003, 0.2), at(a, 0.003, 0.2), shade(k, 1.25))
      }
    })
  )
  const piasek: Pierscien[] = [
    [0.625, 0.228, y - 0.002],
    [0.545, 0.196, y + 0.032],
    [0.3, 0.1, y + 0.045],
    [0, 0, y + 0.048]
  ]
  owal(s, piasek, [shade(c.body, 0.93), c.body, shade(c.body, 1.05)], {n: 16})
  s.drobne(() => obrecz(s, [0.612, 0.224, y - 0.001], 0.008, 0.014, '#f4fdff', {n: 16}))
  const [wysoka, niska]: Vec[] = [
    [-0.43, y + 0.69, 0],
    [0.53, y + 0.47, 0]
  ]
  pien(s, [[-0.4, y + 0.02, 0], [-0.475, y + 0.2, 0], [-0.49, y + 0.42, 0], wysoka!], 0.042, 0.026)
  pien(s, [[0.4, y + 0.02, 0], [0.475, y + 0.17, 0], [0.51, y + 0.33, 0], niska!], 0.038, 0.022)
  korona(s, [-0.43, y + 0.71, 0], 8, 0.262, 0.27, c.roof, Math.PI / 8)
  korona(s, [0.53, y + 0.485, 0], 7, 0.155, 0.235, c.roof, 0.45)
  leniuch(s, [-0.43, y + 0.625, 0])
  s.drobne(() => {
    for (const [a, b] of [
      [0.03, 0.03],
      [-0.032, 0.012],
      [0.01, -0.034]
    ] as const)
      s.ico(0.53 + a, y + 0.45, b, 0.03, BARWY.kokosy)
  })
  hamak(s, c.accent, '#f6f1e4')
  both(side => plaza(s, y, side, c.accent))
  deska(s, l - 0.03, y)
  return s
}

/** Głowa palmy: kokos w ciemnych okularach, taki sam z obu burt, bo nie chce mu się odwracać */
function leniuch(s: Bryla, [x, y, z]: Vec): void {
  s.ico(x, y, z, 0.082, ['#8c6239', '#a4784b', '#96693c'], {detail: 1})
  both(side => {
    const f = frame([x, y + 0.006, z + side * 0.07], [0, 0.05, side])
    s.as({gloss: 1}, () => {
      for (const e of [-1, 1])
        flat(
          s,
          f,
          [
            [e * 0.03 - 0.023, -0.014],
            [e * 0.03 - 0.008, -0.024],
            [e * 0.03 + 0.008, -0.024],
            [e * 0.03 + 0.023, -0.014],
            [e * 0.03 + 0.027, 0.016],
            [e * 0.03 - 0.027, 0.016]
          ],
          '#16181d',
          0.014
        )
      pane(s, f, 0, 0.013, 0.125, 0.009, '#e8433a', 0.016)
    })
    s.drobne(() => {
      for (const e of [-1, 1]) {
        pane(s, f, e * 0.03 - 0.01, 0.002, 0.007, 0.014, '#8fb8d8', 0.0155)
        beam(s, place(f, e * 0.06, 0.013, 0.014), place(f, e * 0.082, 0.014, -0.05), 0.008, '#e8433a')
      }
      wire(s, [place(f, -0.016, -0.042, 0.004), place(f, 0.004, -0.05, 0.004), place(f, 0.026, -0.04, 0.003)], 0.009, '#3a1c10')
    })
  })
}

function hamak(s: Bryla, pas: string, jasny: string): void {
  const [nx, nz] = [8, 5]
  const at = (i: number, k: number): Vec => {
    const [x, z] = [HX - HL + (2 * HL * i) / nx, -HZ + (2 * HZ * k) / nz]
    return [x, plotno(x, z), z]
  }
  for (let k = 0; k < nz; k++) {
    const c = k % 2 ? jasny : pas
    for (let i = 0; i < nx; i++) {
      const q = [at(i, k + 1), at(i + 1, k + 1), at(i + 1, k), at(i, k)] as [Vec, Vec, Vec, Vec]
      s.quad(...q, shade(c, i % 2 ? 1 : 0.95)).quad(q[3], q[2], q[1], q[0], shade(c, 0.78))
    }
  }
  // Drążki na końcach i sznury do pni
  for (const [e, px, py] of [
    [-1, -0.49, 0.185 + 0.44],
    [1, 0.518, 0.185 + 0.36]
  ] as const) {
    const x = HX + e * HL
    wire(
      s,
      [0, 1, 2, 3, 4, 5].map((k): Vec => at(e > 0 ? nx : 0, k)),
      0.02,
      '#a8703d',
      4
    )
    for (const k of [0, 2.5, 5])
      beam(s, [x, plotno(x, -HZ + (2 * HZ * k) / 5), -HZ + (2 * HZ * k) / 5], [px - e * 0.02, py, 0], 0.009, '#e4d3a8')
    s.drobne(() => {
      for (const h of [-0.016, 0, 0.016])
        beam(s, [px - 0.003, py + h - 0.006, 0], [px + 0.003, py + h + 0.006, 0], 0.088 - (e > 0 ? 0.018 : 0), '#e4d3a8', 6)
    })
  }
  // Frędzle
  s.drobne(() =>
    both(side => {
      for (let i = 0; i < 16; i++) {
        const x = HX - HL + (2 * HL * (i + 0.5)) / 16
        const h = plotno(x, HZ)
        listek(
          s,
          [
            [x - 0.016, h, side * HZ],
            [x + 0.016, h, side * HZ],
            [x, h - 0.045, side * (HZ + 0.008)]
          ],
          i % 2 ? jasny : pas
        )
      }
    })
  )
}

/** Na piasku przy każdej burcie: walizka z naklejkami, napój z parasolką i rozgwiazda */
function plaza(s: Bryla, y: number, side: number, kolor: string): void {
  s.drobne(() => {
    const [wx, wz] = [-side * 0.25, side * 0.19]
    s.bevel(wx, y + 0.02, wz, 0.15, 0.085, 0.05, '#b5563c', {r: 0.012, top: '#cf6f52'})
    const f = frame([wx, y + 0.062, wz + side * 0.025], [0, 0, side])
    for (const a of [-0.045, 0.045]) pane(s, f, a, 0, 0.01, 0.084, '#6e3324', 0.001)
    gwiazdka(s, {...f, o: place(f, 0, 0.004)}, 0.022, 5, '#ffd23a', {lift: 0.002})
    wire(
      s,
      [
        [wx - 0.022, y + 0.103, wz],
        [wx - 0.018, y + 0.122, wz],
        [wx + 0.018, y + 0.122, wz],
        [wx + 0.022, y + 0.103, wz]
      ],
      0.01,
      '#6e3324'
    )
    // Kokos ze słomką i parasolką
    const [kx, kz] = [side * 0.12, side * 0.195]
    s.lathe(
      kx,
      y + 0.012,
      kz,
      [
        [0.018, 0],
        [0.036, 0.022],
        [0.034, 0.046],
        [0, 0.044]
      ],
      ['#8c6239', '#a4784b', '#fffaf0'],
      7
    )
    beam(s, [kx + 0.01, y + 0.05, kz], [kx + 0.03, y + 0.11, kz], 0.007, '#e8433a')
    beam(s, [kx - 0.01, y + 0.05, kz], [kx - 0.022, y + 0.105, kz], 0.005, '#c9a06a')
    s.cylinder(kx - 0.022, y + 0.095, kz, 0.036, 0.018, kolor, {sides: 7, r2: 0})
    gwiazdka(s, frame([side * 0.3, y + 0.028, side * 0.165], [0, 1, 0]), 0.038, 5, '#f0803a', {lift: 0.008, wglebienie: 0.4})
  })
}

/** Deska surfingowa wbita w piasek */
function deska(s: Bryla, x: number, y: number): void {
  const obrys = (k: number): Vec[] =>
    (
      [
        [-0.035, 0],
        [0.035, 0],
        [0.058, 0.12],
        [0.058, 0.26],
        [0.034, 0.36],
        [0, 0.4],
        [-0.034, 0.36],
        [-0.058, 0.26],
        [-0.058, 0.12]
      ] as const
    ).map(([a, h]): Vec => [x - 0.03 + a * k + h * 0.05, y - 0.005 + 0.2 + (h - 0.2) * (k < 1 ? 0.93 : 1), 0])
  const [pelna, pas] = [obrys(1), obrys(0.34)]
  s.as({gloss: 0.9}, () =>
    both(side => {
      const na = (q: readonly Vec[], z: number): Vec[] =>
        (side > 0 ? [...q] : q.toReversed()).map((v): Vec => [v[0], v[1], v[2] + side * z + 0.14])
      fan(s, na(pelna, 0.011), '#ffcf3a')
      fan(s, na(pas, 0.0125), '#e8433a')
    })
  )
  for (let i = 0; i < pelna.length; i++) {
    const [a, b] = [pelna[i]!, pelna[(i + 1) % pelna.length]!]
    s.quad([a[0], a[1], 0.129], [b[0], b[1], 0.129], [b[0], b[1], 0.151], [a[0], a[1], 0.151], '#fff3d0')
  }
}

/** Układ na środku ścianki `i` w pasie `k` owalu o `n` bokach */
function scianka(r: readonly Pierscien[], k: number, i: number, n: number, x: number): Frame {
  const at = ([rx, rz, y]: Pierscien, j: number): Vec => {
    const a = (j / n) * Math.PI * 2
    return [x + Math.cos(a) * rx, y, -Math.sin(a) * rz]
  }
  const [a, b, c, d] = [at(r[k]!, i), at(r[k]!, i + 1), at(r[k + 1]!, i + 1), at(r[k + 1]!, i)]
  const [ux, uz] = [b[0] - a[0], b[2] - a[2]]
  const g = mid(mid(a, b, 0.5), mid(c, d, 0.5), 1)
  const o = mid(a, b, 0.5)
  const [vx, vy, vz] = [g[0] - o[0], g[1] - o[1], g[2] - o[2]]
  return frame(mid(o, g, 0.5), [-uz * vy, uz * vx - ux * vz, ux * vy])
}

const KX = 0.19
const KOSZ: Pierscien[] = [
  [0.4, 0.185, 0.02],
  [0.455, 0.215, 0.12],
  [0.49, 0.235, 0.255]
]

/** Małpi gaj: domek na drzewie, liany i kosz kokosów, nad którym na ogonie wisi małpa i liczy */
function malpa(p: Part): Bryla {
  const {c} = p
  const {s, l, y} = podwozie(p, '#4a3a2c', shade(c.body, 1.1))
  const kora = c.roof
  // Kosz pleciony: na gładkich ściankach co drugie oczko jest jaśniejsze
  const splot = KOSZ.map(([a, b, h]): Pierscien => [a, b, y + h])
  naczynie(s, splot, [shade(c.accent, 0.82), shade(c.accent, 0.94)], {
    x: KX,
    n: 16,
    srodek: shade(c.accent, 0.55),
    brzeg: shade(c.accent, 1.2),
    gruba: 0.024
  })
  obrecz(s, [0.488, 0.234, y + 0.232], 0.036, 0.016, shade(c.accent, 1.15), {x: KX, n: 16})
  s.drobne(() => {
    for (let k = 0; k < 2; k++)
      for (let i = 0; i < 16; i++) {
        const f = scianka(splot, k, i, 16, KX)
        const w = [0.15, 0.17][k]! * (i % 8 < 2 || i % 8 > 5 ? 0.62 : 1)
        const h = k ? 0.118 : 0.1
        for (const [a, b] of [
          [-0.25, 0.25],
          [0.25, -0.25]
        ] as const)
          pane(s, f, a * w, b * h, w * 0.46, h * 0.42, shade(c.accent, 1.18), 0.004)
      }
  })
  both(side => tabliczka(s, y, side))
  drzewo(s, l, y, kora, c.body)
  domek(s, y, c.accent, kora, c.body)
  lianyIbanany(s, y, c.body)
  wiszaca(s, 0.12, y + 0.715)
  return s
}

/** Rachunki małpy: doszła do dwóch */
function tabliczka(s: Bryla, y: number, side: number): void {
  const f = frame([KX, y + 0.125, side * 0.24], [0, -0.1, side])
  s.box(KX, y + 0.07, side * 0.236, 0.27, 0.11, 0.02, '#8a5a30', {bottom: true, top: '#a8703d'})
  s.drobne(() => {
    pane(s, f, 0, 0, 0.245, 0.088, '#2f4438', 0.0085)
    write(s, f, '1 2 1 2', 0.05, '#f6f1e4', {lift: 0.0105, bold: 1.1})
    for (const e of [-0.11, 0.11]) lina(s, [KX + e, y + 0.18, side * 0.24], [KX + e * 0.95, y + 0.25, side * 0.245], 0, 0.008, '#e4d3a8', 1)
  })
}

/** Drzewo z korzeniami, grubą gałęzią nad całym wagonem i kępami liści */
function drzewo(s: Bryla, l: number, y: number, kora: string, zielen: string): void {
  s.lathe(
    -0.52,
    y,
    0,
    [
      [0.16, 0],
      [0.1, 0.07],
      [0.08, 0.3],
      [0.085, 0.62]
    ],
    [shade(kora, 0.85), kora, shade(kora, 1.1)],
    8
  )
  both(side => {
    for (const [dx, dz] of [
      [0.1, 0.19],
      [-0.12, 0.2]
    ] as const)
      beam(s, [-0.52 + dx * 0.4, y + 0.09, side * dz * 0.35], [-0.52 + dx * 1.2, y + 0.005, side * dz], 0.06, kora, 5)
  })
  s.tube(
    [
      [-0.54, y + 0.5, 0],
      [-0.4, y + 0.66, 0],
      [-0.1, y + 0.715, 0],
      [0.25, y + 0.71, 0],
      [0.6, y + 0.68, 0]
    ],
    0.06,
    shade(kora, 1.08),
    {sides: 6, r2: 0.024}
  )
  const liscie = [zielen, shade(zielen, 1.18), shade(zielen, 0.88), shade(zielen, 1.05)]
  s.as({sway: 0.04}, () => {
    for (const [x, h, z, r, q] of [
      [-0.55, 0.68, 0.09, 0.15, 0.66],
      [-0.58, 0.66, -0.11, 0.15, 0.66],
      [-0.33, 0.71, 0, 0.13, 0.5],
      [0.58, 0.69, 0.01, 0.125, 0.62]
    ] as const)
      s.ico(x, y + h, z, r, liscie, {squash: q, jag: 0.16, seed: Math.round(x * 50), detail: x < -0.5 && z > 0 ? 1 : 0})
  })
}

/** Domek na drzewie: okno świeci po zmroku, a po drabinie nikt nie chodzi, bo są liany */
function domek(s: Bryla, y: number, dach: string, kora: string, zielen: string): void {
  const [x, h] = [-0.535, y + 0.3]
  const sciana = '#c99a5e'
  s.box(x, h - 0.025, 0, 0.35, 0.025, 0.5, kora, {top: '#a8703d', bottom: true})
  s.box(x, h, 0, 0.25, 0.17, 0.32, sciana, {top: '#8a5a30'})
  s.gable(x, h + 0.16, 0, 0.33, 0.12, 0.44, dach, {along: 'x', wall: sciana})
  s.quad(
    [x - 0.165, h + 0.16, -0.22],
    [x + 0.165, h + 0.16, -0.22],
    [x + 0.165, h + 0.16, 0.22],
    [x - 0.165, h + 0.16, 0.22],
    shade(dach, 0.6)
  )
  both(side => {
    beam(s, [x + 0.13, h - 0.02, side * 0.23], [-0.5, y + 0.12, side * 0.06], 0.022, kora, 4)
    const f = frame([x, h + 0.08, side * 0.16], [0, 0, side])
    pane(s, f, 0, 0.005, 0.085, 0.085, '#ffd98a', 0.002, 1)
    s.drobne(() => {
      for (const a of [-0.085, 0.085]) pane(s, f, a, 0, 0.005, 0.165, '#8a5a30', 0.0015)
      rim(s, f, 0, 0.005, 0.085, 0.085, 0.012, 0.012, kora)
      pane(s, f, 0, 0.005, 0.009, 0.085, kora, 0.006)
      pane(s, f, 0, 0.005, 0.085, 0.009, kora, 0.006)
      // Barierka i drabina sznurowa
      for (const a of [-0.165, 0, 0.165]) beam(s, [x + a, h, side * 0.243], [x + a, h + 0.07, side * 0.243], 0.012, kora)
      beam(s, [x - 0.165, h + 0.07, side * 0.243], [x + 0.165, h + 0.07, side * 0.243], 0.012, shade(kora, 1.3))
      for (const e of [-0.03, 0.03])
        beam(s, [x - 0.05 + e, h - 0.02, side * 0.252], [x - 0.05 + e, y + 0.01, side * 0.246], 0.008, '#e4d3a8')
      for (let i = 0; i < 4; i++)
        beam(s, [x - 0.088, y + 0.045 + i * 0.062, side * 0.25], [x - 0.012, y + 0.045 + i * 0.062, side * 0.25], 0.013, '#a8703d')
      // Słomiane rzędy na dachu
      for (const k of [0.3, 0.64]) {
        const [z, up] = [0.22 * (1 - k), h + 0.161 + 0.12 * k]
        beam(s, [x - 0.166, up, side * z], [x + 0.166, up, side * z], 0.012, shade(dach, 0.75))
      }
    })
  })
  // Chorągiewka z liścia
  s.drobne(() =>
    listek(
      s,
      [
        [x + 0.165, h + 0.27, 0],
        [x + 0.22, h + 0.29, 0.01],
        [x + 0.24, h + 0.25, 0],
        [x + 0.19, h + 0.235, -0.01]
      ],
      shade(zielen, 1.4)
    )
  )
}

function lianyIbanany(s: Bryla, y: number, zielen: string): void {
  s.as({sway: 0.07}, () => {
    for (const [x, z, dl] of [
      [-0.22, 0.05, 0.3],
      [-0.12, -0.06, 0.24],
      [0.34, 0.05, 0.22],
      [0.55, -0.06, 0.3]
    ] as const) {
      const g: Vec = [x, y + 0.69, z * 0.4]
      const d: Vec = [x + 0.03, y + 0.69 - dl, z]
      wire(s, [g, mid(g, [d[0] - 0.05, d[1], d[2]], 0.5), d], 0.014, shade(zielen, 0.8))
      s.drobne(() => {
        for (const q of [0.35, 0.62, 0.9]) {
          const m = mid(g, d, q)
          const e = q > 0.5 && q < 0.8 ? -1 : 1
          listek(
            s,
            [
              m,
              [m[0] + e * 0.03, m[1] + 0.012, m[2] + 0.015],
              [m[0] + e * 0.055, m[1] - 0.02, m[2]],
              [m[0] + e * 0.025, m[1] - 0.02, m[2] - 0.012]
            ],
            shade(zielen, 1.35)
          )
        }
      })
    }
  })
  // Kiść bananów na deser
  s.as({gloss: 0.5}, () => {
    const [x, h] = [0.44, y + 0.66]
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.5
      const [u, v] = [Math.cos(a), Math.sin(a)]
      s.tube(
        [
          [x + u * 0.01, h, v * 0.01],
          [x + u * 0.045, h - 0.045, v * 0.045],
          [x + u * 0.035, h - 0.095, v * 0.035]
        ],
        0.019,
        i % 2 ? '#ffd83a' : '#f2c41c',
        {sides: 4, r2: 0.008}
      )
    }
    s.drobne(() => s.cylinder(x, h - 0.01, 0, 0.018, 0.045, '#7a5a1c', {sides: 5}))
  })
}

/** Małpa głową w dół: ogon owinięty o gałąź, po kokosie w każdej ręce */
function wiszaca(s: Bryla, x: number, g: number): void {
  const [futro, ciemne, buzia] = ['#b06a30', '#8f4f24', '#f6d3a4']
  s.ruch('wahacz', x, g, 0.16, () => {
    // Ogon
    const petla = Array.from({length: 6}, (_, i): Vec => {
      const a = -Math.PI / 2 - (i / 5) * Math.PI * 1.6
      return [x + Math.cos(a) * 0.048, g + Math.sin(a) * 0.056, -0.02 + i * 0.008]
    })
    s.tube([[x - 0.01, g - 0.13, 0], [x - 0.018, g - 0.085, -0.006], ...petla], 0.016, ciemne, {sides: 4, r2: 0.009})
    // Brzuch i nogi podwinięte przy ogonie
    s.ico(x, g - 0.165, 0, 0.066, [futro, shade(futro, 1.1)], {squash: 1.2})
    s.ico(x + 0.022, g - 0.17, 0, 0.052, buzia, {squash: 1.15})
    both(side => {
      s.tube(
        [
          [x, g - 0.13, side * 0.035],
          [x + 0.05, g - 0.1, side * 0.065],
          [x + 0.035, g - 0.055, side * 0.06]
        ],
        0.019,
        futro,
        {sides: 5, r2: 0.014}
      )
      s.drobne(() => s.ico(x + 0.045, g - 0.05, side * 0.062, 0.021, buzia, {squash: 0.6}))
    })
    // Chustka wisi, jak chce grawitacja
    s.as({gloss: 0.3}, () => {
      s.cylinder(x + 0.004, g - 0.228, 0, 0.05, 0.022, '#d8432f', {sides: 7})
      for (const e of [-1, 1])
        listek(
          s,
          [
            [x - 0.045, g - 0.212, e * 0.006],
            [x - 0.04, g - 0.212, e * 0.03],
            [x - 0.062, g - 0.29, e * 0.042],
            [x - 0.066, g - 0.285, e * 0.014]
          ],
          '#e8553f'
        )
    })
    // Głowa, uszy i buzia do góry nogami
    const h = g - 0.275
    s.ico(x + 0.008, h, 0, 0.066, [futro, shade(futro, 1.08)], {detail: 1})
    both(side => {
      const u = frame([x + 0.006, h + 0.004, side * 0.06], [0.35, 0, side])
      drum(s, u, 0.03, 0.014, 7, futro, buzia)
      const f: Frame = frame([x + 0.056, h - 0.012, side * 0.034], [0.85, -0.05, side * 0.55])
      flat(s, f, circle(0.029, 8), buzia, 0.008)
      s.drobne(() => oko(s, {...f, o: place(f, 0, 0, 0.0085)}, 0.016, [0, -0.6]))
    })
    s.ico(x + 0.062, h + 0.028, 0, 0.036, [buzia, shade(buzia, 1.05)], {squash: 0.72})
    s.drobne(() => {
      wire(
        s,
        [
          [x + 0.088, h + 0.036, -0.02],
          [x + 0.099, h + 0.029, 0],
          [x + 0.088, h + 0.036, 0.02]
        ],
        0.006,
        '#6e2f24'
      )
      for (const e of [-0.007, 0.007]) s.box(x + 0.095, h + 0.012, e, 0.006, 0.006, 0.006, '#4a2418')
    })
    // Ręce na boki i dwa kokosy: raz, dwa
    both(side => {
      s.tube(
        [
          [x, g - 0.215, side * 0.045],
          [x + 0.012, g - 0.23, side * 0.115],
          [x + 0.02, g - 0.3, side * 0.155]
        ],
        0.018,
        futro,
        {sides: 5, r2: 0.014}
      )
      s.ico(x + 0.022, g - 0.335, side * 0.16, 0.04, BARWY.kokosy, {seed: 3})
      s.drobne(() => s.ico(x + 0.02, g - 0.3, side * 0.156, 0.02, buzia, {squash: 0.7}))
    })
  })
}

const R_HAMAK = 0.05
const R_KOSZ = 0.06

/** Kokosy w hamaku leżą na płótnie, a im wyżej, tym bliżej środka, bo brzeg już ich nie trzyma */
const wHamaku = (s: Bryla): void =>
  stos(
    s,
    R_HAMAK,
    [HX - 0.3, HX + 0.3],
    plotno,
    4,
    (x, _, z, k) => Math.abs(z) < [0.13, 0.08, 0.11, 0.06][k]! && Math.abs(x - HX) < [0.33, 0.29, 0.22, 0.1][k]!,
    45
  )

/** Kokosy w koszu trzymają się owalu ścianek */
const wKoszu = (s: Bryla): void =>
  stos(
    s,
    R_KOSZ,
    [KX - 0.46, KX + 0.46],
    () => 0.185 + 0.033,
    3,
    (x, y, z) => {
      const q = Math.min(1, (y - 0.185) / 0.255)
      const [rx, rz] = [0.4 + 0.09 * q - 0.026, 0.185 + 0.05 * q - 0.026]
      const [u, v] = [(Math.abs(x - KX) + R_KOSZ * 0.8) / rx, (Math.abs(z) + R_KOSZ * 0.8) / rz]
      return u * u + v * v < 1.3 && Math.abs(z) + R_KOSZ < rz + 0.006
    },
    48
  )

export const KOKOSY: Projekty = {
  'towarowy-palma': {model: palma, towar: wHamaku},
  'towarowy-malpa': {model: malpa, towar: wKoszu}
}
