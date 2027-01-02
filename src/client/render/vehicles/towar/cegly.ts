import {hash} from '../../../../shared/random.ts'
import {shade, type Vec} from '../../kit.ts'
import type {Bryla} from '../bryla.ts'
import {BARWY, prog} from '../ladunki.ts'
import type {Part} from '../livery.ts'
import {beam, both, circle, drum, flat, type Frame, frame, IRON, pane, place, rim, slat, STEEL, turned, wire} from '../parts.ts'
import {listek, obrecz, owal, podwozie} from './czesci.ts'
import type {Projekty} from './projekt.ts'

const kolorCegly = (i: number): string => shade(BARWY.cegly[hash(i, 3) % 3]!, 0.9 + ((hash(i, 5) & 15) / 15) * 0.25)

/** Cegła leżąca środkiem spodu w (x, y, z), długa wzdłuż wagonu i obrócona o `obrot` */
function cegla(s: Bryla, [x, y, z]: Vec, w: number, h: number, d: number, kolor: string, obrot = 0): void {
  const [cos, sin] = [Math.cos(obrot), Math.sin(obrot)]
  const at = (a: number, b: number, up: number): Vec => [x + (a * w * cos + b * d * sin) / 2, y + up, z + (b * d * cos - a * w * sin) / 2]
  const [a, b, c, e] = [at(-1, 1, 0), at(1, 1, 0), at(1, -1, 0), at(-1, -1, 0)]
  const [A, B, C, E] = [at(-1, 1, h), at(1, 1, h), at(1, -1, h), at(-1, -1, h)]
  s.quad(a, b, B, A, kolor).quad(b, c, C, B, shade(kolor, 0.94)).quad(c, e, E, C, kolor).quad(e, a, A, E, shade(kolor, 0.94))
  s.quad(A, B, C, E, shade(kolor, 1.14))
}

const rog = ([x0, x1, z, y]: readonly [number, number, number, number], g: number): Vec[] => [
  [x1 - g, y, z - g],
  [x1 - g, y, -z + g],
  [x0 + g, y, -z + g],
  [x0 + g, y, z - g]
]

/** Niecka taczki: dno i góra to dwa różne prostokąty, więc z przodu ma dziób */
function niecka(
  s: Bryla,
  dol: readonly [x0: number, x1: number, z: number, y: number],
  gora: readonly [x0: number, x1: number, z: number, y: number],
  kolor: string,
  srodek: string,
  brzeg: string
): void {
  const [a, b] = [rog(dol, 0), rog(gora, 0)]
  const [c, d] = [rog([dol[0], dol[1], dol[2], dol[3] + 0.012], 0.012), rog(gora, 0.016)]
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    s.quad(a[i]!, a[j]!, b[j]!, b[i]!, i % 2 ? shade(kolor, 1.05) : kolor)
    s.quad(c[j]!, c[i]!, d[i]!, d[j]!, srodek)
    s.quad(b[i]!, b[j]!, d[j]!, d[i]!, brzeg)
  }
  s.quad(a[3]!, a[2]!, a[1]!, a[0]!, shade(kolor, 0.7)).quad(c[0]!, c[1]!, c[2]!, c[3]!, shade(srodek, 0.8))
}

/** Taczka, której murarz zrobił sobie przerwę: kask wisi na rączce, kielnia stoi w zaprawie, a kanapka jest nadgryziona */
function murarz(p: Part): Bryla {
  const {c} = p
  const {s, l, y} = podwozie(p, c.roof, '#b9a98c')
  const rama = shade(c.roof, 1.5)
  s.as({gloss: 0.7}, () => {
    niecka(s, [-0.24, 0.19, 0.15, y + 0.155], [-0.35, 0.41, 0.255, y + 0.38], c.body, shade(c.body, 0.62), shade(c.body, 1.5))
    // Zawinięty brzeg i przetłoczenia
    both(side => {
      beam(s, [-0.36, y + 0.378, side * 0.257], [0.42, y + 0.378, side * 0.257], 0.022, shade(c.body, 1.25), 5)
      s.drobne(() => {
        for (const k of [-0.2, -0.05, 0.1])
          beam(s, [k * 0.9, y + 0.175, side * 0.162], [k * 1.25, y + 0.35, side * 0.247], 0.014, shade(c.body, 1.25), 4)
      })
    })
    for (const [x, h] of [
      [-0.36, 0.378],
      [0.42, 0.378]
    ] as const)
      beam(s, [x, y + h, 0.257], [x, y + h, -0.257], 0.022, shade(c.body, 1.25), 5)
  })
  // Rama: od osi koła pod niecką aż do rączek
  const [kx, ky, kr] = [0.415, y + 0.118, 0.118]
  both(side => {
    wire(
      s,
      [
        [kx, ky, side * 0.052],
        [0.14, y + 0.15, side * 0.095],
        [-0.24, y + 0.15, side * 0.15],
        [-0.4, y + 0.24, side * 0.19]
      ],
      0.026,
      rama,
      5
    )
    s.as({gloss: 0.4}, () => beam(s, [-0.385, y + 0.232, side * 0.187], [-l + 0.01, y + 0.305, side * 0.205], 0.04, c.accent, 6))
    // Nogi ze stopkami
    beam(s, [-0.16, y + 0.15, side * 0.14], [-0.25, y + 0.008, side * 0.165], 0.024, rama, 4)
    beam(s, [-0.3, y + 0.17, side * 0.162], [-0.25, y + 0.008, side * 0.165], 0.024, rama, 4)
    s.box(-0.25, y, side * 0.165, 0.07, 0.014, 0.05, IRON)
    s.drobne(() => beam(s, [kx, ky, side * 0.052], [0.33, y + 0.3, side * 0.11], 0.016, rama, 4))
  })
  // Koło, które naprawdę się toczy
  s.ruch('korba', kx, ky, -2, () =>
    both(side => {
      const f = frame([kx, ky, 0], [0, 0, side])
      turned(
        s,
        f,
        [
          [kr, 0],
          [kr, 0.022],
          [kr * 0.9, 0.036],
          [kr * 0.7, 0.032],
          [kr * 0.66, 0.018]
        ],
        12,
        ['#25262c', '#33353d', '#25262c', c.accent]
      )
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI
        pane(
          s,
          {...f, r: [Math.cos(a) * f.r[0], Math.sin(a), 0], u: [-Math.sin(a) * f.r[0], Math.cos(a), 0]},
          0,
          0,
          kr * 1.38,
          0.026,
          shade(c.accent, 1.15),
          0.012
        )
      }
      drum(s, f, 0.026, 0.05, 7, IRON, STEEL)
    })
  )
  // Kielnia wbita w kleks zaprawy, na każdej burcie
  both(side => {
    const x = side * 0.06 - 0.02
    s.as({gloss: 0.1}, () =>
      s.ico(x, y + 0.004, side * 0.212, 0.06, ['#a9a49a', '#bdb8ad', '#98938a'], {squash: 0.5, jag: 0.15, seed: 2 + side, flat: 0})
    )
    const f = frame([x, y + 0.02, side * 0.226], [0, -0.05, side])
    s.as({gloss: 0.9}, () => {
      const ostrze: [number, number][] = [
        [0, -0.01],
        [0.062, 0.135],
        [0.02, 0.165],
        [-0.02, 0.165],
        [-0.062, 0.135]
      ]
      flat(s, f, ostrze, '#dfe4ea', 0.01)
      for (let i = 0; i < 5; i++) {
        const [a, b] = [ostrze[i]!, ostrze[(i + 1) % 5]!]
        s.quad(place(f, ...a, 0), place(f, ...b, 0), place(f, ...b, 0.01), place(f, ...a, 0.01), '#9aa1ab')
      }
      wire(s, [place(f, 0, 0.145, 0.012), place(f, 0, 0.18, 0.03), place(f, 0, 0.215, 0.022)], 0.016, STEEL, 4)
    })
    s.as({gloss: 0.4}, () => beam(s, place(f, 0, 0.205, 0.022), place(f, 0, 0.315, 0.022), 0.034, '#b8763a', 6))
    s.drobne(() => beam(s, place(f, 0, 0.3, 0.022), place(f, 0, 0.32, 0.022), 0.04, c.accent, 6))
  })
  przerwa(s, l, y, c.accent)
  return s
}

/** Z tyłu, między rączkami: kask, termos, kanapka i gazeta */
function przerwa(s: Bryla, l: number, y: number, kolor: string): void {
  const x = -l + 0.1
  // Kask założony na rączkę
  s.as({gloss: 0.8}, () => {
    const [kx, kz] = [-l + 0.045, 0.205]
    owal(
      s,
      [
        [0.085, 0.072, y + 0.318],
        [0.085, 0.072, y + 0.326],
        [0.066, 0.06, y + 0.328],
        [0.058, 0.052, y + 0.37],
        [0.03, 0.028, y + 0.398],
        [0, 0, y + 0.402]
      ],
      [kolor, shade(kolor, 1.15), kolor, shade(kolor, 1.12), shade(kolor, 1.25)],
      {x: kx, z: kz, n: 10}
    )
    flat(s, frame([kx, y + 0.318, kz], [0, -1, 0], [1, 0, 0]), circle(0.072, 8), shade(kolor, 0.55))
    s.drobne(() => s.box(kx, y + 0.385, kz, 0.085, 0.022, 0.014, shade(kolor, 1.3)))
  })
  // Skrzynka po gwoździach robi za stół
  s.box(x, y, 0, 0.13, 0.085, 0.21, '#b98a55', {top: '#d6aa70'})
  s.drobne(() => {
    for (const e of [1, -1])
      for (const h of [0.024, 0.062]) pane(s, frame([x + e * 0.065, y + h, 0], [e, 0, 0]), 0, 0, 0.2, 0.03, '#a3743f', 0.003)
  })
  s.as({gloss: 0.8}, () => {
    s.cylinder(x + 0.02, y + 0.085, -0.068, 0.027, 0.1, '#3f6fa8', {sides: 8})
    s.cylinder(x + 0.02, y + 0.185, -0.068, 0.02, 0.028, '#dfe4ea', {sides: 8})
    s.drobne(() => s.cylinder(x + 0.02, y + 0.12, -0.068, 0.0285, 0.018, '#f4f1e8', {sides: 8}))
  })
  s.drobne(() => {
    // Kanapka z ząbkami
    const g = frame([x - 0.005, y + 0.087, 0.045], [0, 1, 0], [0.5, 0, 1])
    pane(s, g, 0, 0, 0.11, 0.09, '#f4f1e8', 0.001)
    for (const [h, k] of [
      [0.012, '#d9a050'],
      [0.018, '#6fae4a'],
      [0.024, '#e0685a'],
      [0.036, '#e6b468']
    ] as const)
      flat(
        s,
        g,
        [
          [-0.04, -0.03],
          [0.04, -0.03],
          [0.036, 0.0],
          [0.012, 0.01],
          [0.008, 0.034],
          [-0.04, 0.034]
        ],
        k,
        h
      )
  })
}

/** Ceglany mur z blankami jedzie przez świat: serce na ścianie, latarnia, bluszcz i zakaz przeskakiwania */
function mur(p: Part): Bryla {
  const {c} = p
  const {s, l, y} = podwozie(p, c.roof)
  const [X, Z, gr, H] = [l - 0.005, 0.262, 0.05, 0.33]
  const jasna = shade(c.body, 1.22)
  s.as({gloss: 0.08}, () => {
    both(side => s.box(0, y - 0.02, side * (Z - gr / 2), 2 * X, H + 0.02, gr, c.body, {top: c.accent, bottom: true}))
    for (const e of [1, -1]) s.box(e * (X - gr / 2), y, 0, gr, H, 2 * (Z - gr), c.body, {top: c.accent})
    // Blanki z czapkami; jednej brakuje kawałka
    const ile = 6
    both(side => {
      for (let i = 0; i < ile; i++) {
        const x = (-X + 0.05 + ((2 * X - 0.1) * i) / (ile - 1)) * side
        const h = i === 3 ? 0.028 : 0.075
        s.box(x, y + H, side * (Z - gr / 2), 0.105, h, gr, i % 2 ? shade(c.body, 1.08) : c.body, {top: shade(c.body, 1.1)})
        if (i !== 3)
          s.box(x, y + H + h, side * (Z - gr / 2), 0.125, 0.02, gr + 0.02, c.accent, {
            bottom: true,
            top: shade(c.accent, 1.08),
            taperZ: 0.6,
            taper: 0.9
          })
      }
    })
    for (const e of [1, -1]) {
      s.box(e * (X - gr / 2), y + H, 0, gr, 0.075, 0.13, c.body)
      s.box(e * (X - gr / 2), y + H + 0.075, 0, gr + 0.02, 0.02, 0.15, c.accent, {
        bottom: true,
        top: shade(c.accent, 1.08),
        taperZ: 0.9,
        taper: 0.6
      })
    }
    // Fugi i cegły, które wyszły przed szereg
    const [rzedy, cegiel] = [6, 8]
    const [h, w] = [H / rzedy, (2 * X) / cegiel]
    s.drobne(() => {
      both(side => {
        const f = frame([0, y, side * Z], [0, 0, side])
        for (let r = 0; r < rzedy; r++) {
          if (r) pane(s, f, 0, r * h, 2 * X, 0.007, c.accent, 0.001)
          for (let i = 0; i <= cegiel; i++) {
            const a = -X + w * (i + (r % 2) * 0.5)
            if (i && a < X - 0.01) pane(s, f, a, (r + 0.5) * h, 0.007, h, c.accent, 0.001)
            const los = hash(i, r, side + 5) % 9
            if (los < 3 && a + w < X)
              slat(s, f, a + w / 2, (r + 0.5) * h, w - 0.012, h - 0.01, 0.005 + los * 0.003, los === 1 ? shade(c.body, 0.8) : jasna)
          }
        }
      })
      for (const e of [1, -1] as const) {
        const f = frame([e * X, y, 0], [e, 0, 0])
        for (let r = 1; r < rzedy; r++) pane(s, f, 0, r * h, 2 * (Z - gr), 0.007, c.accent, 0.001)
        for (let r = 0; r < rzedy; r++)
          for (const a of r % 2 ? [-0.13, 0, 0.13] : [-0.065, 0.065, 0.19, -0.19]) pane(s, f, a, (r + 0.5) * h, 0.007, h, c.accent, 0.001)
      }
    })
  })
  both(side => {
    grafiti(s, frame([-0.03 * side, y + 0.175, side * (Z + 0.011)], [0, 0, side]))
    zakaz(s, frame([0.36 * side, y + 0.2, side * (Z + 0.012)], [0, 0, side]))
    bluszcz(s, -0.5 * side, y - 0.01, side * (Z + 0.014), side)
  })
  latarnia(s, -X + 0.05, y + H + 0.02, 0)
  // Puszka po farbie stoi tam, gdzie brakło cegły, więc wiadomo, kto się tu podpisał
  both(side => {
    const x = (-X + 0.05 + ((2 * X - 0.1) * 3) / 5) * side
    const z = side * (Z - gr / 2)
    s.as({gloss: 0.8}, () => {
      s.cylinder(x, y + H + 0.028, z, 0.021, 0.07, '#ff5fa2', {sides: 8})
      s.cylinder(x, y + H + 0.098, z, 0.021, 0.012, '#dfe4ea', {sides: 8, r2: 0.01})
      s.drobne(() => s.cylinder(x, y + H + 0.11, z, 0.008, 0.012, '#f4f1e8', {sides: 6}))
    })
  })
  return s
}

/** Serce namalowane sprejem, przebite strzałą i z zaciekami */
function grafiti(s: Bryla, f: Frame): void {
  const serce = (k: number, kolor: string, lift: number): void => {
    const pol: [number, number][] = [
      [0, -0.52],
      [0, 0.24],
      [-0.1, 0.4],
      [-0.27, 0.45],
      [-0.44, 0.36],
      [-0.5, 0.16],
      [-0.42, -0.06]
    ]
    const a = pol.map(([u, v]): [number, number] => [u * k, v * k])
    flat(s, f, a, kolor, lift)
    flat(s, f, a.map(([u, v]): [number, number] => [-u, v]).reverse(), kolor, lift)
  }
  s.as({gloss: 0.5}, () => {
    serce(0.29, '#2a1a22', 0.001)
    serce(0.25, '#ff5fa2', 0.003)
    s.drobne(() => {
      serce(0.15, '#ff9cc6', 0.0045)
      for (const [a, b, h] of [
        [-0.07, -0.085, 0.06],
        [0.045, -0.11, 0.045],
        [0.1, -0.03, 0.05]
      ] as const)
        pane(s, f, a, b - h / 2, 0.011, h, '#ff5fa2', 0.0035)
      // Strzała
      const g: Frame = {...f, r: [f.r[0] * 0.94, 0.34, 0], u: [-f.r[0] * 0.34, 0.94, 0]}
      pane(s, g, 0, 0, 0.36, 0.014, '#f6f1e4', 0.006)
      flat(
        s,
        g,
        [
          [0.17, -0.032],
          [0.225, 0],
          [0.17, 0.032]
        ],
        '#f6f1e4',
        0.006
      )
      for (const a of [-0.17, -0.145])
        flat(
          s,
          g,
          [
            [a - 0.03, -0.03],
            [a, 0],
            [a - 0.03, 0.03]
          ],
          '#f6f1e4',
          0.006
        )
    })
  })
}

/** Okrągły znak: ludzik w skoku, przekreślony */
function zakaz(s: Bryla, f: Frame): void {
  s.as({gloss: 0.6}, () => {
    drum(s, f, 0.078, 0.008, 12, '#8d97a5', '#d8322a')
    flat(s, f, circle(0.06, 12), '#f7f5ee', 0.0095)
    s.drobne(() => {
      const kij = (a: number, b: number, c: number, d: number, t = 0.011, kolor = '#23252b', lift = 0.011): void => {
        const dl = Math.hypot(c - a, d - b)
        const [u, v] = [(-(d - b) / dl) * (t / 2), ((c - a) / dl) * (t / 2)]
        flat(
          s,
          f,
          [
            [a - u, b - v],
            [c - u, d - v],
            [c + u, d + v],
            [a + u, b + v]
          ],
          kolor,
          lift
        )
      }
      flat(s, f, circle(0.011, 6, 0.016, 0.034), '#23252b', 0.011)
      kij(0.01, 0.022, -0.006, -0.008, 0.016)
      kij(-0.006, -0.008, 0.024, -0.016)
      kij(-0.006, -0.008, -0.03, -0.024)
      kij(0.008, 0.016, 0.036, 0.014)
      kij(0.008, 0.016, -0.02, 0.022)
      kij(-0.043, 0.043, 0.043, -0.043, 0.013, '#d8322a', 0.0125)
    })
  })
}

/** Bluszcz wspina się od dołu po murze */
function bluszcz(s: Bryla, x: number, y: number, z: number, side: number): void {
  const zielen = ['#4f8f3e', '#6aa84a', '#3d7433']
  s.as({gloss: 0.1, sway: 0.03}, () => {
    for (let i = 0; i < 15; i++) {
      const h = hash(i, 12, side + 3)
      const t = i / 14
      const [a, b] = [(((h & 31) / 31) * 2 - 1) * 0.1 * (1.1 - t * 0.7), t * 0.3 + 0.02]
      const r = 0.036 - t * 0.012
      const k = ((h >>> 5) & 31) / 5
      const rog = (o: number, q: number): Vec => [
        x + a + Math.cos(k + o) * r * q,
        y + b + Math.sin(k + o) * r * q,
        z + side * (0.001 + ((h >>> 11) & 3) * 0.003)
      ]
      const lisc = [rog(0, 1.3), rog(1.4, 0.8), rog(3.1, 0.75), rog(-1.4, 0.8)]
      const kolor = zielen[h % 3]!
      if (i > 8) s.drobne(() => listek(s, lisc, kolor))
      else listek(s, lisc, kolor)
    }
  })
}

/** Stara latarnia na murze; świeci zawsze, a po zmroku mocno */
function latarnia(s: Bryla, x: number, y: number, z: number): void {
  const zel = '#2b2e36'
  const gora = y + 0.335
  s.as({gloss: 0.5}, () => {
    s.cylinder(x, y + 0.07, z, 0.026, 0.04, zel, {sides: 6, r2: 0.013})
    wire(
      s,
      [
        [x, y, z],
        [x, gora, z],
        [x + 0.03, gora + 0.05, z],
        [x + 0.085, gora + 0.055, z],
        [x + 0.11, gora + 0.025, z]
      ],
      0.018,
      zel,
      5
    )
    const lx = x + 0.11
    s.cylinder(lx, gora - 0.005, z, 0.05, 0.035, zel, {sides: 6, r2: 0.012})
    flat(s, frame([lx, gora - 0.005, z], [0, -1, 0], [1, 0, 0]), circle(0.05, 6), shade(zel, 0.7))
    s.as({neon: 0.75}, () => s.cylinder(lx, gora - 0.075, z, 0.022, 0.07, '#ffe29a', {sides: 6, r2: 0.038}))
    s.cylinder(lx, gora - 0.088, z, 0.016, 0.014, zel, {sides: 6, r2: 0.024})
    s.drobne(() =>
      wire(
        s,
        [
          [x, gora - 0.06, z],
          [x + 0.03, gora - 0.03, z],
          [x + 0.035, gora + 0.02, z],
          [x + 0.015, gora + 0.015, z]
        ],
        0.009,
        zel,
        4
      )
    )
  })
}

/** Środek ścianki `i` pieca o `n` bokach i jej kierunek */
const scianaPieca = (x: number, y: number, r: number, i: number, n: number): Frame => {
  const a = (i / n) * Math.PI * 2
  const q = r * Math.cos(Math.PI / n)
  return frame([x + Math.cos(a) * q, y, -Math.sin(a) * q], [Math.cos(a), 0, -Math.sin(a)])
}

/** Otwór z łukiem: prostokąt i trzy kliny nad nim */
const luk = (w: number, h: number): [number, number][] => [
  [-w / 2, 0],
  [w / 2, 0],
  [w / 2, h - w / 2],
  [w * 0.36, h - w * 0.15],
  [0, h],
  [-w * 0.36, h - w * 0.15],
  [-w / 2, h - w / 2]
]

/** Piec z kopułą i kominem: w środku żar, a cegły wyjeżdżają z niego na trzech wózkach, jeszcze ciepłe */
function cegielnia(p: Part): Bryla {
  const {c} = p
  const {s, l, y} = podwozie(p, c.roof, '#8a7a68')
  const [px, r, n] = [0.335, 0.255, 12]
  const obrot = Math.PI / n
  const o = {x: px, n, obrot}
  const jasna = shade(c.body, 1.25)
  s.as({gloss: 0.1}, () => {
    obrecz(s, [r, r, y], 0.05, 0.014, '#6b625c', o)
    owal(
      s,
      [
        [r, r, y],
        [r, r, y + 0.235],
        [r * 0.92, r * 0.92, y + 0.315],
        [r * 0.72, r * 0.72, y + 0.385],
        [r * 0.42, r * 0.42, y + 0.43],
        [r * 0.2, r * 0.2, y + 0.44]
      ],
      [c.body, shade(c.body, 1.12), jasna, shade(c.body, 1.35), shade(c.body, 1.4)],
      o
    )
    // Otwór w kopule
    s.cylinder(px, y + 0.435, 0, 0.06, 0.03, shade(c.body, 0.75), {sides: 8})
    s.as({neon: 0.8}, () => flat(s, frame([px, y + 0.467, 0], [0, 1, 0], [0, 0, -1]), circle(0.045, 8), '#ff8a2a'))
    s.as({gloss: 0.5}, () => {
      obrecz(s, [r, r, y + 0.216], 0.028, 0.01, c.accent, o)
      obrecz(s, [r * 0.86, r * 0.86, y + 0.33], 0.024, 0.012, shade(c.accent, 0.85), o)
    })
    s.drobne(() => {
      // Pojedyncze cegły na obwodzie
      for (let i = 0; i < n; i++)
        for (let k = 0; k < 4; k++) {
          const f = scianaPieca(px, y + 0.075 + k * 0.038, r, i, n)
          for (const e of [-1, 1]) {
            const los = hash(i * 2 + e, k, 7) % 5
            if (los > 1 || i % 6 === 0 || i % 6 === 3) continue
            slat(s, f, e * 0.032 + (k % 2 ? 0.012 : -0.004), 0, 0.05, 0.028, 0.006, los ? jasna : shade(c.body, 0.72))
          }
        }
    })
  })
  // Wylot pieca patrzy na wózki, a po bokach są paleniska
  for (const [i, w, h] of [
    [6, 0.13, 0.19],
    [9, 0.1, 0.13],
    [3, 0.1, 0.13]
  ] as const) {
    const f = scianaPieca(px, y + 0.03, r, i, n)
    const ramka = luk(w + 0.045, h + 0.026)
    s.as({gloss: 0.1}, () => flat(s, f, ramka, '#d9c7ae', 0.016))
    for (let k = 1; k < ramka.length; k++) {
      const [a, b] = [ramka[k]!, ramka[(k + 1) % ramka.length]!]
      s.quad(place(f, ...a, 0), place(f, ...b, 0), place(f, ...b, 0.016), place(f, ...a, 0.016), '#b8a58c')
    }
    s.as({neon: 0.7}, () => {
      flat(s, f, luk(w, h), '#e8481c', 0.0175)
      flat(s, f, luk(w * 0.66, h * 0.66), '#ffb03a', 0.019)
    })
    if (i === 6) continue
    // Ruszt i drzwiczki odchylone na zawiasach
    for (const a of [-0.03, 0, 0.03]) slat(s, f, a, h * 0.36, 0.009, h * 0.72, 0.026, '#23252b')
    s.drobne(() => {
      const d = frame(place(f, w / 2 + 0.03, h * 0.45, 0.03), [f.n[0] + f.r[0] * 0.9, 0, f.n[2] + f.r[2] * 0.9])
      pane(s, d, 0.02, 0, 0.07, h * 0.8, '#3a3d45', 0)
      pane(s, {...d, r: [-d.r[0], 0, -d.r[2]], n: [-d.n[0], 0, -d.n[2]]}, -0.02, 0, 0.07, h * 0.8, '#2b2d34', 0)
      // Manometr, który dawno wyszedł poza skalę
      const m = scianaPieca(px, y + 0.275, r * 0.975, i, n)
      s.as({gloss: 0.8}, () => {
        drum(s, m, 0.03, 0.016, 9, STEEL, '#f7f5ee')
        pane(s, {...m, r: [m.r[0] * 0.7, 0.7, 0], u: [-m.r[0] * 0.7, 0.7, 0]}, 0.008, 0, 0.032, 0.006, '#d8322a', 0.018)
      })
    })
  }
  // Komin
  const [kx, kh] = [l - 0.072, 0.735]
  s.as({gloss: 0.1}, () => {
    s.box(kx, y, 0, 0.14, 0.11, 0.2, shade(c.body, 0.85), {top: '#b8a58c'})
    owal(
      s,
      [
        [0.06, 0.06, y + 0.11],
        [0.044, 0.044, y + kh - 0.05],
        [0.056, 0.056, y + kh - 0.035],
        [0.056, 0.056, y + kh],
        [0.036, 0.036, y + kh],
        [0.034, 0.034, y + kh - 0.05]
      ],
      [c.body, '#d9c7ae', '#efe2cc', '#d9c7ae', '#1b1c20'],
      {x: kx, n: 8, obrot: Math.PI / 8}
    )
    for (const h of [0.26, 0.42, 0.58]) {
      const q = 0.06 - ((h - 0.11) / (kh - 0.16)) * 0.016
      obrecz(s, [q, q, y + h], 0.036, 0.005, c.accent, {x: kx, n: 8, obrot: Math.PI / 8})
    }
  })
  s.marks.push({kind: 'komin', at: [kx, y + kh + 0.02, 0]})
  // Tor i trzy wózki
  both(side => s.box(-0.33, y, side * 0.105, 0.8, 0.014, 0.018, '#8d97a5', {top: '#c4c9d1'}))
  for (const [i, x] of WOZKI.entries()) {
    s.as({gloss: 0.3}, () => {
      s.box(x, y + 0.036, 0, 0.246, 0.02, 0.44, '#3a3d45', {bottom: true})
      s.box(x, y + 0.056, 0, 0.252, 0.018, 0.45, '#cdb898', {bottom: true, top: '#dccaac'})
    })
    both(side => {
      for (const e of [-0.07, 0.07]) drum(s, frame([x + e, y + 0.03, side * 0.105], [0, 0, side]), 0.028, 0.026, 8, '#5d636d', '#aab1ba')
      s.drobne(() => {
        const f = frame([x, y + 0.047, side * 0.22], [0, 0, side])
        for (const a of [-0.09, 0, 0.09]) drum(s, {...f, o: place(f, a, 0)}, 0.008, 0.006, 5, '#8d97a5')
      })
    })
    if (i) beam(s, [x - 0.15, y + 0.045, 0], [x - 0.11, y + 0.045, 0], 0.014, IRON, 4)
  }
  // Rękawice i szczypce na podstawie komina
  s.drobne(() => {
    both(side => {
      const f = frame([kx, y + 0.06, side * 0.1], [0, 0, side])
      rim(s, f, 0, 0, 0.07, 0.05, 0.01, 0.008, '#3a3d45')
      s.as({neon: 0.5}, () => pane(s, f, 0, 0, 0.07, 0.05, '#ff7a1c', 0.002))
      for (const a of [-0.018, 0.018]) pane(s, f, a, 0, 0.008, 0.05, '#23252b', 0.004)
    })
  })
  return s
}
const WOZKI = [-0.59, -0.325, -0.06] as const

/** Oczy i brwi na boku cegły: im dłużej stygnie, tym poważniejsza mina */
function mina(s: Bryla, f: Frame, zlosc: number): void {
  for (const e of [-1, 1]) {
    pane(s, f, e * 0.026, 0.002, 0.022, 0.024, '#ffffff', 0.002)
    pane(s, f, e * 0.022, -0.001, 0.011, 0.014, '#16181d', 0.0035)
    flat(
      s,
      f,
      [
        [e * 0.026 - 0.014, 0.012 - e * zlosc * 0.008],
        [e * 0.026 + 0.014, 0.012 + e * zlosc * 0.008],
        [e * 0.026 + 0.014, 0.019 + e * zlosc * 0.008],
        [e * 0.026 - 0.014, 0.019 - e * zlosc * 0.008]
      ],
      '#3a1a12',
      0.004
    )
  }
}

/** Cegły luzem w taczce: im wyżej, tym szersza niecka, a na górze usypany czub */
function wTaczce(s: Bryla): void {
  const h = 0.055
  const miejsca: [at: Vec, w: number, d: number, obrot: number][] = []
  for (let r = 0; r < 6; r++) {
    const t = Math.min(0.9, (r * (h + 0.002)) / 0.225)
    const czub = Math.max(0, r - 3)
    const [x0, x1, z] = [-0.226 - 0.11 * t + czub * 0.085, 0.176 + 0.2 * t - czub * 0.085, 0.138 + 0.1 * t - czub * 0.05]
    const [nx, nz] = [Math.round((x1 - x0) / 0.14), Math.round((2 * z) / 0.072)]
    const [dx, dz] = [(x1 - x0) / nx, (2 * z) / nz]
    for (let a = 0; a < nx; a++)
      for (let b = 0; b < nz; b++)
        miejsca.push([
          [x0 + dx * (a + 0.5), 0.354 + r * (h + 0.002), (b - (nz - 1) / 2) * dz],
          dx - 0.005,
          dz - 0.004,
          ((hash(a, b, r) & 31) / 31 - 0.5) * (r > 3 ? 0.35 : 0.05)
        ])
  }
  for (const [i, [at, w, d, obrot]] of miejsca.entries())
    s.ruch('sztuka', 0, 0, prog(i, miejsca.length), () => cegla(s, at, w, h, d, kolorCegly(i), obrot))
}
/** Cegły między ścianami: warstwa po warstwie, po pięć w poprzek, a na wierzchu kilka rzuconych byle jak */
function zaMurem(s: Bryla): void {
  const [nx, ny, nz] = [7, 6, 5]
  const [w, h, d] = [1.145 / nx, 0.07, 0.42 / nz]
  const razem = nx * ny + 6
  let i = 0
  for (let r = 0; r < ny; r++)
    for (let a = 0; a < nx; a++) {
      const x = -0.5725 + w * (a + 0.5)
      const y = 0.19 + r * h
      const k = i++
      s.ruch('sztuka', 0, 0, prog(k, razem), () => {
        s.box(x, y, 0, w - 0.008, h - 0.004, nz * d - 0.004, shade(BARWY.cegly[2]!, 0.72))
        // Każda cegła w rzędzie ma swój odcień i szparę do sąsiedniej
        for (let b = 0; b < nz; b++) {
          const g = frame([x, y + h - 0.004, (b - (nz - 1) / 2) * d], [0, 1, 0], [0, 0, -1])
          pane(s, g, 0, 0, w - 0.012, d - 0.01, shade(kolorCegly(k * nz + b), 1.1), 0.002)
        }
      })
    }
  for (let b = 0; b < 6; b++) {
    const los = hash(b, 91)
    const at: Vec = [-0.47 + b * 0.19, 0.19 + ny * h, (((los & 31) / 31) * 2 - 1) * 0.11]
    s.ruch('sztuka', 0, 0, prog(i++, razem), () => cegla(s, at, 0.155, 0.064, 0.078, kolorCegly(b + 300), ((los >>> 6) & 31) / 12))
  }
}

/** Cegły na wózkach ułożone w kratkę, żeby żar przeszedł między nimi; przy piecu jeszcze się żarzą */
function naWozkach(s: Bryla): void {
  const [warstw, h] = [7, 0.049]
  const razem = warstw * WOZKI.length
  for (let r = 0; r < warstw; r++)
    for (const [k, x] of WOZKI.entries()) {
      const i = r * WOZKI.length + k
      const y = 0.26 + r * h
      const kolor = (n: number): string =>
        k === 2 ? ['#ff8a3a', '#f26a2a', '#ffa552'][n % 3]! : shade(kolorCegly(n + i * 9), k ? 1.12 : 1)
      s.ruch('sztuka', 0, 0, prog(i, razem), () =>
        s.as({neon: k === 2 ? 0.2 : 0, gloss: 0.1}, () => {
          if (r % 2)
            for (const a of [-0.088, 0, 0.088])
              for (const b of [-0.104, 0.104])
                s.box(x + a, y, b, 0.056, h - 0.002, 0.2, kolor(a > 0 ? 1 : b > 0 ? 2 : 3), {top: shade(kolor(1), 1.12)})
          else for (let b = 0; b < 5; b++) s.box(x, y, (b - 2) * 0.092, 0.236, h - 0.002, 0.052, kolor(b), {top: shade(kolor(b), 1.14)})
          if (r === warstw - 1 && k < 2) both(side => mina(s, frame([x, y + h / 2, side * 0.2105], [0, 0, side]), 1 - 2 * k))
        })
      )
    }
}

export const CEGLY: Projekty = {
  'towarowy-murarz': {model: murarz, towar: wTaczce},
  'towarowy-mur': {model: mur, towar: zaMurem},
  'towarowy-cegielnia': {model: cegielnia, towar: naWozkach}
}
