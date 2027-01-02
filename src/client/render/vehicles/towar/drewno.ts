import {hash} from '../../../../shared/random.ts'
import {shade, type Vec} from '../../kit.ts'
import type {Bryla} from '../bryla.ts'
import {BARWY, prog} from '../ladunki.ts'
import type {Part} from '../livery.ts'
import {beam, blacha, both, circle, drum, flat, frame, pane, place, rim, slat, STEEL, wire} from '../parts.ts'
import {belka, lina, listek, nity, oko, plyta, podwozie, type Przekroj, type Punkt, tulow, wstega} from './czesci.ts'
import type {Projekty} from './projekt.ts'

// --- Kłody ---

/** Ile kłód w każdym rzędzie, od dołu, i co ile leżą w poprzek */
interface Stos {
  x: number
  half: number
  dno: number
  rzedy: readonly number[]
  krok: number
}

/** Stos kłód: każda trochę inna, z korą, słojami i czasem z sękiem */
function stos(s: Bryla, {x, half, dno, rzedy, krok}: Stos): void {
  const n = rzedy.reduce((a, b) => a + b, 0)
  let i = 0
  for (const [r, ile] of rzedy.entries())
    for (let k = 0; k < ile; k++, i++) {
      const h = hash(i, 77)
      const q = 0.05 + ((h & 15) / 15) * 0.0035
      const l = 2 * half * (0.95 + (((h >>> 4) & 7) / 7) * 0.05)
      const [cx, cy, cz] = [x + (((h >>> 7) & 7) / 7 - 0.5) * 0.02, dno + 0.052 + r * 0.09, (k - (ile - 1) / 2) * krok]
      const kora = BARWY.drewno[h % 3]!
      s.ruch('sztuka', 0, 0, prog(i, n), () =>
        s.as({gloss: 0.15}, () => {
          s.barrel(cx, cy, cz, q, l, kora, {sides: 8, cap: '#dcae78'})
          s.drobne(() => {
            for (const end of [1, -1]) {
              const f = frame([cx + (end * l) / 2, cy, cz], [end, 0, 0])
              flat(s, f, circle(q * 0.68, 7), '#c08a50', 0.0012)
              flat(s, f, circle(q * 0.44, 6), '#e2b985', 0.0024)
            }
            // Obcięta gałąź
            if (h % 3 === 0) {
              const a = Math.PI * (0.3 + ((h >>> 10) % 5) * 0.1)
              const f = frame(
                [cx + (((h >>> 13) & 7) / 7 - 0.5) * l * 0.7, cy + Math.sin(a) * q * 0.9, cz + Math.cos(a) * q * 0.9],
                [0, Math.sin(a), Math.cos(a)],
                [1, 0, 0]
              )
              drum(s, f, 0.016, 0.014, 5, kora, '#dcae78')
            }
          })
        })
      )
    }
}

// --- Wagony ---

/** Sanki drwala z własnym śniegiem: wygięte płozy, oparcie z sercem, a z przodu pieniek z siekierą, która tam już została */
function drwal(p: Part): Bryla {
  const {c} = p
  const {s, l, y} = podwozie(p, '#3b3f48')
  const jasne = shade(c.body, 1.35)
  s.as({gloss: 0.35}, () => {
    // Śnieg jedzie razem z sankami, bo skąd go wziąć w lipcu
    s.bevel(0, y - 0.004, 0, 2 * l - 0.01, 0.034, 0.468, '#dfeaf2', {r: 0.014, top: '#fbfdff', edge: '#eef5fa'})
    for (const [x, z, r] of [
      [0.47, 0.13, 0.055],
      [-0.47, -0.15, 0.06],
      [0.02, 0.18, 0.045],
      [0.2, -0.17, 0.05],
      [-0.3, 0.17, 0.05]
    ] as const)
      s.ico(x, y + 0.024, z, r, ['#f3f8fc', '#ffffff', '#e3edf4'], {squash: 0.5, flat: 0.1, seed: Math.round(r * 900)})
  })
  s.as({gloss: 0.3}, () => {
    // Płozy zawinięte w ślimaka, okute od spodu
    const ploza: readonly Punkt[] = [
      [-0.535, 0.27],
      [-0.49, 0.24],
      [-0.42, 0.232],
      [0.2, 0.232],
      [0.33, 0.25],
      [0.43, 0.3],
      [0.5, 0.385],
      [0.515, 0.47],
      [0.48, 0.54],
      [0.415, 0.555],
      [0.37, 0.515],
      [0.375, 0.465],
      [0.415, 0.45]
    ]
    blacha(s, wstega(ploza, 0.044, 0.03), 0.236, 0.05, c.body, jasne, true)
    s.as({gloss: 0.8}, () =>
      blacha(
        s,
        wstega(
          ploza.slice(0, 9).map(([x, h], i) => [x + (i > 5 ? 0.02 : 0), h - (i > 6 ? 0.01 : 0.024)]),
          0.01
        ),
        0.24,
        0.058,
        STEEL,
        '#d5dae0'
      )
    )
    // Stojaki i poprzeczki
    for (const x of [-0.45, -0.15, 0.15]) {
      both(side => s.box(x, 0.25, side * 0.211, 0.05, 0.07, 0.04, shade(c.body, 0.85), {taperZ: 1, taper: 0.8}))
      s.box(x, 0.312, 0, 0.06, 0.036, 0.52, c.body, {top: jasne, bottom: true})
    }
    for (const z of [-0.2, -0.1, 0, 0.1, 0.2])
      s.box(-0.15, 0.346, z, 0.74, 0.016, 0.07, shade(c.body, z ? 1.12 : 1.25), {bottom: true, top: jasne})
    // Kłonice z czerwonymi czubkami trzymają kłody z boku
    for (const x of [-0.4, -0.15, 0.1])
      both(side => {
        belka(s, [x, 0.315, side * 0.244], [x, 0.66, side * 0.262], 0.034, 0.03, c.body, {gora: [1, 0, 0]})
        s.cylinder(x, 0.655, side * 0.262, 0.022, 0.045, c.accent, {sides: 6, r2: 0.01, top: shade(c.accent, 1.3)})
      })
  })
  oparcie(s, c.body, c.accent)
  // Pieniek
  const px = 0.325
  s.as({gloss: 0.05}, () => {
    const kora = '#6b4a30'
    s.lathe(
      px,
      y + 0.02,
      0,
      [
        [0.125, 0],
        [0.1, 0.05],
        [0.098, 0.2],
        [0.088, 0.206]
      ],
      [shade(kora, 0.85), kora, shade(kora, 1.3)],
      11
    )
    const wierzch = frame([px, y + 0.226, 0], [0, 1, 0], [0, 0, -1])
    flat(s, wierzch, circle(0.088, 11), '#e6bd88')
    s.drobne(() => {
      for (const [k, r] of [0.07, 0.05, 0.03].entries()) flat(s, wierzch, circle(r, 9), k % 2 ? '#e6bd88' : '#c9945c', 0.0012 * (k + 1))
      // Od marca zdążył puścić listek
      beam(s, [px - 0.05, y + 0.22, 0.05], [px - 0.065, y + 0.3, 0.055], 0.009, '#5f9a3a', 4)
      for (const e of [1, -1])
        listek(
          s,
          [
            [px - 0.065, y + 0.295, 0.055],
            [px - 0.065 + e * 0.03, y + 0.305, 0.065],
            [px - 0.065 + e * 0.052, y + 0.335, 0.055],
            [px - 0.065 + e * 0.018, y + 0.33, 0.045]
          ],
          '#7fbf4a'
        )
    })
  })
  siekiera(s, [px - 0.045, 0.515, 0], c.accent)
  // Sznurek do ciągnięcia
  lina(s, [0.505, 0.5, 0.21], [0.505, 0.5, -0.21], 0.13, 0.014, '#e8dcc0', 6)
  return s
}

/** Oparcie sanek z wyciętym sercem, a na nim uszatka w kratę */
function oparcie(s: Bryla, drewno: string, krata: string): void {
  const x = -0.545
  s.as({gloss: 0.3}, () => {
    both(side => belka(s, [x + 0.03, 0.33, side * 0.16], [x, 0.7, side * 0.17], 0.03, 0.034, drewno, {gora: [1, 0, 0]}))
    for (const [k, h] of [0.44, 0.545, 0.65].entries()) {
      const at = x + 0.022 - (h - 0.33) * 0.08
      s.box(at, h - 0.04, 0, 0.024, 0.085, 0.4 - k * 0.02, shade(drewno, 1.1 + k * 0.1), {top: shade(drewno, 1.5), bottom: true})
    }
    for (const e of [1, -1]) {
      const f = frame([x + 0.01 + e * 0.014, 0.545, 0], [e, 0, 0])
      s.drobne(() =>
        plyta(
          s,
          f,
          [
            [0, -0.032],
            [0.034, 0.006],
            [0.03, 0.026],
            [0.014, 0.03],
            [0, 0.016],
            [-0.014, 0.03],
            [-0.03, 0.026],
            [-0.034, 0.006]
          ],
          0.004,
          krata
        )
      )
    }
  })
  // Uszatka
  s.as({gloss: 0}, () => {
    const h = 0.695
    const n = 10
    const ciemny = shade(krata, 0.42)
    const pierscienie = [
      [0.068, 0],
      [0.074, 0.04],
      [0.058, 0.08],
      [0, 0.098]
    ] as const
    const at = (i: number, k: number): Vec => {
      const a = (i / n) * Math.PI * 2
      return [x + 0.012 + Math.cos(a) * pierscienie[k]![0] * 0.85, h + pierscienie[k]![1], -Math.sin(a) * pierscienie[k]![0] * 1.15]
    }
    for (let k = 0; k < 3; k++)
      for (let i = 0; i < n; i++) {
        const kolor = (i + k) % 2 ? krata : i % 2 ? ciemny : shade(krata, 0.7)
        if (k < 2) s.quad(at(i, k), at(i + 1, k), at(i + 1, k + 1), at(i, k + 1), kolor)
        else s.tri(at(i, k), at(i + 1, k), at(i, 3), kolor)
      }
    const futro = '#f1e6d2'
    s.bevel(x + 0.068, h - 0.004, 0, 0.024, 0.05, 0.11, futro, {r: 0.01, bottom: true})
    for (const e of [1, -1]) {
      s.bevel(x + 0.012, h - 0.075, e * 0.086, 0.06, 0.1, 0.026, futro, {r: 0.01, bottom: true})
      s.drobne(() => pane(s, frame([x + 0.012, h - 0.025, e * 0.099], [0, 0, e]), 0, 0, 0.036, 0.07, krata, 0.001))
    }
    s.ico(x + 0.012, h + 0.1, 0, 0.018, futro)
  })
}

/** Siekiera wbita w pieniek; `o` to środek obucha */
function siekiera(s: Bryla, o: Vec, kolor: string): void {
  const [dx, dy] = [0.7, 0.714]
  const at = (wzdluz: number, ostrze: number): Punkt => [dx * wzdluz + dy * ostrze, dy * wzdluz - dx * ostrze]
  const f = frame([o[0], o[1], o[2] - 0.016], [0, 0, 1])
  s.as({gloss: 0.9}, () => {
    plyta(
      s,
      f,
      [at(-0.034, -0.045), at(-0.03, 0.03), at(-0.07, 0.125), at(0.02, 0.14), at(0.062, 0.115), at(0.034, 0.03), at(0.036, -0.045)],
      0.032,
      '#9aa3ae',
      {
        brzeg: '#c6ced6'
      }
    )
    // Wyostrzona krawędź
    plyta(
      s,
      f,
      [at(-0.062, 0.1), at(-0.07, 0.125), at(0.02, 0.14), at(0.062, 0.115), at(0.055, 0.092), at(0.014, 0.114)],
      0.0334,
      '#f2f6fa',
      {od: -0.0007}
    )
  })
  const koniec: Vec = [o[0] + dx * 0.31, o[1] + dy * 0.31, o[2]]
  s.as({gloss: 0.4}, () => {
    belka(s, [o[0] - dx * 0.055, o[1] - dy * 0.055, o[2]], koniec, 0.026, 0.034, '#d9a45c')
    belka(s, [o[0] + dx * 0.2, o[1] + dy * 0.2, o[2]], [koniec[0] + dx * 0.012, koniec[1] + dy * 0.012, o[2]], 0.033, 0.041, kolor)
  })
  // Pająk też się zdążył wprowadzić
  s.drobne(() => {
    const nic = '#f4f7fa'
    const [a, b] = [0.1, 0.24].map((t): Vec => [o[0] + dx * t, o[1] + dy * t - 0.02, 0])
    const dol: Vec = [o[0] + 0.125, o[1] - 0.1, 0]
    for (const [k, t] of [
      [a!, dol],
      [b!, dol]
    ] as const)
      beam(s, k, t, 0.005, nic)
    for (const t of [0.3, 0.55, 0.8]) {
      const na = (q: Vec): Vec => [dol[0] + (q[0] - dol[0]) * t, dol[1] + (q[1] - dol[1]) * t, 0]
      beam(s, na(a!), na(b!), 0.005, nic)
    }
  })
}

/** Bóbr na etacie: kask, serwetka pod brodą, pogryziony słupek w łapach, a kłody na grzbiecie w uprzęży z kłonicami */
function bobr(p: Part): Bryla {
  const {c} = p
  const {s, y} = podwozie(p, '#4a3d33', '#7a6650')
  const jasny = shade(c.body, 1.28)
  const brzuch = '#c9a47c'
  const grzbiet = 0.4
  s.as({gloss: 0.1}, () => {
    tulow(
      s,
      [
        [-0.585, 0.25, 0.05, 0.05],
        [-0.55, 0.28, 0.1, 0.14],
        [-0.45, 0.3, 0.15, 0.22],
        [-0.25, 0.32, 0.18, 0.262],
        [0.05, 0.32, 0.18, 0.258],
        [0.24, 0.34, 0.17, 0.215],
        [0.36, 0.38, 0.155, 0.16],
        [0.44, 0.42, 0.13, 0.13]
      ],
      (k, i) =>
        i === 7 || i === 8 || i === 9 || i === 10 ? brzuch : (i + k) % 3 === 0 ? jasny : i > 1 && i < 4 ? shade(c.body, 0.86) : c.body,
      {n: 12, plask: grzbiet}
    )
    // Łapy z tyłu, płetwiaste
    both(side => {
      s.ico(-0.33, 0.285, side * 0.18, 0.112, [c.body, jasny], {squash: 0.95, seed: 2})
      const f = frame([-0.27, y, side * 0.2], [0, 1, 0], [0, 0, -1])
      const lapa: Punkt[] = [
        [-0.07, side * -0.05],
        [0.07, side * -0.065],
        [0.05, side * -0.03],
        [0.095, side * -0.02],
        [0.06, side * 0.01],
        [0.1, side * 0.03],
        [-0.07, side * 0.035]
      ]
      plyta(s, f, lapa, 0.032, '#d98b3a', {brzeg: '#b56f2a', tyl: null})
    })
  })
  ogon(s, c.roof)
  // Uprząż: dwa pasy pod brzuchem i kłonice na kłody
  for (const x of [-0.38, 0.1]) {
    const gruby: readonly Przekroj[] = [
      [x - 0.03, 0.32, 0.19, x < 0 ? 0.25 : 0.25],
      [x + 0.03, 0.32, 0.19, x < 0 ? 0.265 : 0.25]
    ]
    s.as({gloss: 0.5}, () => {
      tulow(s, gruby, () => c.accent, {n: 12, plask: grzbiet + 0.01})
      s.box(x, grzbiet - 0.006, 0, 0.07, 0.032, 0.5, c.accent, {top: shade(c.accent, 1.3), bottom: true})
      both(side => {
        belka(s, [x, grzbiet - 0.01, side * 0.252], [x, 0.7, side * 0.266], 0.04, 0.026, shade(c.accent, 0.8), {gora: [1, 0, 0]})
        s.box(x, 0.695, side * 0.266, 0.042, 0.03, 0.036, '#f2c41c', {taper: 0.6, bottom: true})
      })
      s.drobne(() => both(side => rim(s, frame([x, 0.335, side * 0.256], [0, 0, side]), 0, 0, 0.024, 0.034, 0.012, 0.012, '#f2c41c')))
    })
  }
  // Pas wzdłuż grzbietu łączy oba
  s.box(-0.14, grzbiet, 0, 0.44, 0.02, 0.1, shade(c.accent, 0.8), {top: c.accent})
  glowaBobra(s, c.body, c.accent)
  // Pogryziony słupek: zostało w nim w sam raz na jeden kęs
  s.as({gloss: 0.1}, () => {
    s.lathe(
      0.685,
      y,
      0,
      [
        [0.048, 0],
        [0.05, 0.05],
        [0.02, 0.095],
        [0.022, 0.11],
        [0.05, 0.155],
        [0.048, 0.205],
        [0, 0.205]
      ],
      ['#8a5a30', '#f0cf98', '#e0b878', '#f0cf98', '#8a5a30', '#dcae78'],
      8
    )
    s.drobne(() => {
      for (let i = 0; i < 5; i++) {
        const h = hash(i, 9)
        s.box(0.56 + (h % 9) * 0.012, y, -0.15 + i * 0.065, 0.026, 0.009, 0.014, '#f0cf98', {taper: 0.5})
      }
    })
    both(side => {
      s.tube(
        [
          [0.4, 0.37, side * 0.14],
          [0.54, 0.29, side * 0.15],
          [0.65, 0.315, side * 0.075]
        ],
        0.042,
        c.body,
        {sides: 6, r2: 0.03}
      )
      s.ico(0.665, 0.32, side * 0.058, 0.036, shade(c.roof, 0.9), {squash: 0.85})
    })
  })
  return s
}

/** Płaski ogon w kratkę, który klepie w takt szyn i robi kłodom za oparcie */
function ogon(s: Bryla, kolor: string): void {
  // Środek i połowa szerokości od nasady do czubka
  const rzedy = [
    [-0.545, 0.25, 0.05],
    [-0.6, 0.31, 0.09],
    [-0.63, 0.4, 0.15],
    [-0.645, 0.51, 0.175],
    [-0.655, 0.62, 0.165],
    [-0.67, 0.71, 0.115],
    [-0.685, 0.755, 0.05]
  ] as const
  const n = 5
  const gruby = 0.022
  const at = (k: number, i: number, e: number): Vec => {
    const [x, h, w] = rzedy[k]!
    const u = (i / n) * 2 - 1
    return [x + e * gruby * (1 - Math.abs(u) ** 3), h, u * w]
  }
  s.ruch('wahacz', -0.53, 0.24, 0.07, () =>
    s.as({gloss: 0.45}, () => {
      for (let k = 0; k < rzedy.length - 1; k++)
        for (let i = 0; i < n; i++) {
          const kratka = (i + k) % 2 ? shade(kolor, 1.3) : kolor
          s.quad(at(k, i + 1, 1), at(k, i, 1), at(k + 1, i, 1), at(k + 1, i + 1, 1), kratka)
          s.quad(at(k, i, -1), at(k, i + 1, -1), at(k + 1, i + 1, -1), at(k + 1, i, -1), kratka)
        }
    })
  )
}

function glowaBobra(s: Bryla, futro: string, kask: string): void {
  const jasny = shade(futro, 1.28)
  const [x, y] = [0.47, 0.55]
  s.as({gloss: 0.12}, () => {
    s.ico(x, y, 0, 0.185, [futro, jasny, shade(futro, 1.12)], {detail: 1, squash: 0.88})
    // Policzki i pysk
    both(side => s.ico(x + 0.13, y - 0.06, side * 0.056, 0.086, ['#dcbb92', '#d1ac80', '#e5c8a2'], {squash: 0.82, seed: 4}))
    s.box(x + 0.145, y - 0.145, 0, 0.06, 0.04, 0.1, shade(futro, 0.45), {bottom: true, taper: 0.8})
    both(side => {
      s.ico(x - 0.055, y + 0.085, side * 0.17, 0.052, [futro, jasny], {seed: 6})
      s.drobne(() => s.ico(x - 0.035, y + 0.085, side * 0.188, 0.032, '#e7b79a', {seed: 6}))
    })
  })
  s.as({gloss: 0.9}, () => {
    s.ico(x + 0.2, y - 0.012, 0, 0.046, ['#2a1d18', '#3a2a22'], {squash: 0.72})
    // Dwa zęby, którymi zarabia
    both(side => s.box(x + 0.196, y - 0.2, side * 0.0245, 0.022, 0.108, 0.045, '#fff6dc', {top: '#ffffff', bottom: true, taper: 1.05}))
  })
  both(side => oko(s, frame([x + 0.128, y + 0.05, side * 0.108], [0.72, 0.15, side * 0.68]), 0.042, [side * -0.3, 0.1]))
  s.drobne(() => {
    both(side => {
      for (const k of [-0.02, 0, 0.02])
        beam(s, [x + 0.17, y - 0.055 + k * 0.5, side * 0.12], [x + 0.14, y - 0.05 + k * 2, side * 0.21], 0.006, '#2a1d18')
      belka(s, [x + 0.145, y + 0.105, side * 0.055], [x + 0.115, y + 0.108, side * 0.13], 0.014, 0.018, shade(futro, 0.45))
    })
  })
  // Kask z żebrem i daszkiem
  s.as({gloss: 0.85}, () => {
    const h = y + 0.1
    s.lathe(
      x - 0.02,
      h,
      0,
      [
        [0.168, 0],
        [0.16, 0.06],
        [0.112, 0.115],
        [0.05, 0.138],
        [0, 0.142]
      ],
      [kask, shade(kask, 1.1), shade(kask, 1.2), shade(kask, 1.3)],
      12
    )
    s.lathe(
      x - 0.005,
      h - 0.004,
      0,
      [
        [0.13, 0],
        [0.19, 0],
        [0.19, 0.014],
        [0.16, 0.02]
      ],
      [shade(kask, 0.6), shade(kask, 1.2), shade(kask, 1.1)],
      12
    )
    const zebro = (z: number): void =>
      wire(
        s,
        [
          [x - 0.172, h + 0.07, z],
          [x - 0.115, h + 0.13, z],
          [x - 0.02, h + 0.149 - Math.abs(z) * 0.3, z],
          [x + 0.075, h + 0.13, z],
          [x + 0.132, h + 0.07, z]
        ],
        0.016,
        shade(kask, 1.35),
        4
      )
    zebro(0)
    s.drobne(() => both(side => zebro(side * 0.035)))
    s.drobne(() => both(side => pane(s, frame([x - 0.02, h + 0.045, side * 0.164], [0, 0.25, side]), 0, 0, 0.06, 0.04, '#f4f1e8', 0.004)))
  })
  // Serwetka w kratkę
  s.as({gloss: 0.1}, () => {
    const f = frame([x + 0.065, y - 0.195, 0], [0.9, 0.35, 0])
    const n = 4
    for (let i = 0; i < n; i++)
      for (let k = 0; k <= i; k++) {
        const w = 0.052
        const [cx, cy] = [(k - i / 2) * w, -0.14 + i * 0.046]
        pane(s, f, cx, cy + 0.03, w, 0.046, (i + k) % 2 ? '#f7f3ea' : '#d8432f', 0.006)
      }
  })
}

/** Trzy stalowe szpony zaciśnięte na kłodach, a z przodu kasjer, który pilnuje kwitu */
function szpony(p: Part): Bryla {
  const {c} = p
  const {s, l, y} = podwozie(p, '#33363e', '#5a5f69')
  const jasny = shade(c.body, 1.22)
  s.as({gloss: 0.6}, () => {
    s.bevel(-0.13, y - 0.002, 0, 1.18, 0.05, 0.17, c.accent, {r: 0.012, top: shade(c.accent, 1.6)})
    for (const x of [-0.56, -0.13, 0.3]) szpon(s, x, y, c.body, c.roof, c.accent)
    // Pasy ostrzegawcze na brzegu pokładu
    s.drobne(() =>
      both(side => {
        const f = frame([0, y - 0.022, side * 0.2355], [0, 0, side])
        for (let i = 0; i < 20; i++) {
          const a = -l + 0.02 + i * ((2 * l - 0.04) / 20)
          flat(
            s,
            f,
            [
              [a, -0.018],
              [a + 0.034, -0.018],
              [a + 0.05, 0.018],
              [a + 0.016, 0.018]
            ],
            i % 2 ? '#23252b' : '#f2c41c',
            0.002
          )
        }
      })
    )
  })
  kasjer(s, 0.6, y, c.body, jasny, c.accent, c.roof)
  return s
}

/** Para szponów na jednej ławie: pomarańczowe ramię, sworzeń, stalowy czubek nad kłodami */
function szpon(s: Bryla, x: number, y: number, kolor: string, stal: string, ciemny: string): void {
  s.bevel(x, y, 0, 0.17, 0.055, 0.44, kolor, {r: 0.014, top: shade(kolor, 1.25), edge: shade(kolor, 1.15)})
  const ramie: readonly Punkt[] = [
    [0.15, 0.2],
    [0.245, 0.195],
    [0.284, 0.27],
    [0.286, 0.46],
    [0.272, 0.585],
    [0.222, 0.6],
    [0.24, 0.45],
    [0.238, 0.3],
    [0.205, 0.25],
    [0.15, 0.245]
  ]
  const czubek: readonly Punkt[] = [
    [0.222, 0.585],
    [0.282, 0.56],
    [0.276, 0.68],
    [0.222, 0.785],
    [0.13, 0.84],
    [0.05, 0.82],
    [0.018, 0.735],
    [0.075, 0.77],
    [0.135, 0.768],
    [0.19, 0.71],
    [0.214, 0.64]
  ]
  both(side => {
    for (const [ksztalt, kol, w] of [
      [ramie, kolor, 0.088],
      [czubek, stal, 0.066]
    ] as const) {
      const f = frame([x - w / 2, 0, 0], [1, 0, 0])
      // Na tej ścianie `a` rośnie ku lewej burcie, stąd minus
      s.as({gloss: kol === stal ? 0.95 : 0.6}, () =>
        plyta(
          s,
          f,
          ksztalt.map(([z, h]): Punkt => [-side * z, h]),
          w,
          kol,
          {brzeg: shade(kol, 1.25)}
        )
      )
    }
    // Sworzeń i siłownik na grzbiecie szponu
    s.drobne(() => {
      for (const e of [1, -1]) {
        drum(s, frame([x + e * 0.044, 0.585, side * 0.25], [e, 0, 0]), 0.026, 0.012, 7, ciemny, STEEL)
        beam(s, [x + e * 0.062, 0.24, side * 0.25], [x + e * 0.062, 0.42, side * 0.264], 0.028, ciemny, 4)
        beam(s, [x + e * 0.062, 0.42, side * 0.264], [x + e * 0.05, 0.575, side * 0.256], 0.014, '#e8edf2')
      }
      nity(s, frame([x, 0.37, side * 0.2835], [0, 0, side]), [0, -0.06], [0, 0.06], 2, 0.009, STEEL)
    })
  })
}

/** Budka z oczami i czwartą, małą łapką: trzyma w niej kwit i patrzy, czy się zgadza */
function kasjer(s: Bryla, x: number, y: number, kolor: string, jasny: string, ciemny: string, stal: string): void {
  s.as({gloss: 0.6}, () => {
    s.bevel(x, y, 0, 0.2, 0.06, 0.4, ciemny, {r: 0.014, top: shade(ciemny, 1.5)})
    s.bevel(x, y + 0.06, 0, 0.19, 0.26, 0.36, kolor, {r: 0.03, top: jasny, edge: shade(kolor, 1.12)})
    s.bevel(x, y + 0.315, 0, 0.21, 0.03, 0.39, ciemny, {r: 0.01, top: shade(ciemny, 1.6), bottom: true})
    const przod = frame([x + 0.095, y + 0.21, 0], [1, 0, 0])
    both(side => {
      // Oczy jak gogle na narożnikach: widać je i z przodu, i z burty. Brwi ściągnięte, bo pilnuje.
      const f = frame([x + 0.082, y + 0.215, side * 0.167], [0.72, 0.06, side * 0.69])
      drum(s, f, 0.07, 0.008, 10, ciemny, shade(ciemny, 1.5), 0, 0.066, -0.06)
      oko(s, {...f, o: place(f, 0, 0, 0.008)}, 0.058, [side * 0.2, -0.3])
      belka(s, place(f, side * -0.07, 0.078, 0.02), place(f, side * 0.06, 0.042, 0.02), 0.034, 0.026, ciemny)
      const bok = frame([x - 0.03, y + 0.21, side * 0.18], [0, 0, side])
      // Szczelina, z której wychodzi paragon
      rim(s, bok, 0, -0.085, 0.1, 0.014, 0.01, 0.01, stal)
      s.drobne(() => {
        pane(s, bok, 0, -0.118, 0.085, 0.066, '#fbf8ee', 0.01)
        for (const k of [0, 1, 2]) pane(s, bok, -0.008 + k * 0.004, -0.1 - k * 0.014, 0.05 - k * 0.008, 0.005, '#8d97a5', 0.0115)
      })
    })
    // Usta: kratka głośnika
    s.drobne(() => {
      for (const k of [-0.05, -0.025, 0, 0.025, 0.05]) slat(s, przod, k, -0.09, 0.012, 0.045, 0.008, ciemny)
      nity(s, frame([x, y + 0.345, 0], [0, 1, 0], [1, 0, 0]), [-0.16, 0.08], [0.16, 0.08], 5, 0.009, stal)
    })
  })
  // Łapka z kwitem kiwa się w drodze
  const [lx, ly] = [x - 0.02, y + 0.345]
  s.cylinder(lx, ly, 0, 0.045, 0.025, kolor, {sides: 9, top: jasny})
  s.ruch('wahacz', lx, ly + 0.02, 0.1, () => {
    s.as({gloss: 0.6}, () => {
      beam(s, [lx, ly + 0.01, 0], [lx - 0.055, ly + 0.14, 0], 0.036, kolor, 5)
      drum(s, frame([lx - 0.055, ly + 0.14, 0.024], [0, 0, 1]), 0.024, 0.006, 7, ciemny, stal)
      drum(s, frame([lx - 0.055, ly + 0.14, -0.024], [0, 0, -1]), 0.024, 0.006, 7, ciemny, stal)
      beam(s, [lx - 0.055, ly + 0.14, 0], [lx + 0.03, ly + 0.235, 0], 0.028, jasny, 5)
      for (const z of [0.016, -0.016])
        wire(
          s,
          [
            [lx + 0.03, ly + 0.235, 0],
            [lx + 0.055, ly + 0.25, z * 1.6],
            [lx + 0.085, ly + 0.24, z * 0.4]
          ],
          0.014,
          stal,
          4
        )
    })
    s.as({gloss: 0.1}, () => {
      const kwit: Vec[] = [
        [lx + 0.02, ly + 0.07, 0],
        [lx + 0.125, ly + 0.07, 0.012],
        [lx + 0.13, ly + 0.25, 0],
        [lx + 0.025, ly + 0.25, 0]
      ]
      listek(s, kwit, '#fdfbf3', '#f1ecdc')
      for (const e of [1, -1]) {
        const f = frame([lx + 0.076, ly + 0.16, e * 0.007], [0, 0, e])
        s.drobne(() => {
          for (const k of [0.055, 0.035, 0.015, -0.005]) pane(s, f, -0.006, k, 0.07 - (k > 0.02 ? 0 : 0.02), 0.007, '#7d8794', 0.001)
        })
        drum(s, {...f, o: place(f, 0.015, -0.045)}, 0.026, 0.002, 8, '#d8322a', '#e8574a')
      }
    })
  })
}

export const DREWNO: Projekty = {
  'towarowy-drwal': {model: drwal, towar: s => stos(s, {x: -0.15, half: 0.36, dno: 0.362, rzedy: [4, 3, 4], krok: 0.109})},
  'towarowy-bobr': {model: bobr, towar: s => stos(s, {x: -0.14, half: 0.37, dno: 0.424, rzedy: [4, 3, 4], krok: 0.112})},
  'towarowy-szpony': {model: szpony, towar: s => stos(s, {x: -0.13, half: 0.58, dno: 0.24, rzedy: [4, 3, 4, 3, 2], krok: 0.107})}
}
