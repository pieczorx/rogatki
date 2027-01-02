import {chance} from '../../../../shared/random.ts'
import {shade, type Vec} from '../../kit.ts'
import type {Bryla} from '../bryla.ts'
import {BARWY} from '../ladunki.ts'
import {write} from '../letters.ts'
import type {Part} from '../livery.ts'
import {beam, both, circle, drum, flat, type Frame, frame, pane, place, rim, turned, wire} from '../parts.ts'
import {listek, owal, podwozie} from './czesci.ts'
import type {Projekty} from './projekt.ts'
import {galazka} from './wrzos.ts'

interface Pole {
  x: number
  half: number
  z: number
  dno: number
  y: number
  ile: number
  h: number
  dolem: readonly [number, number]
}
/** Lawenda na stojąco, gęsto jak na polu; podnosi się razem z zapełnieniem */
function lawenda(s: Bryla, o: Pole): void {
  const kwiat = [...BARWY.lawenda, '#bfaef0', '#9a85da']
  s.ruch('poziom', o.y - o.dno, o.dolem[0], o.dolem[1], () => {
    owal(
      s,
      [
        [o.half, o.z, o.y - 0.01],
        [o.half * 0.55, o.z * 0.55, o.y + 0.028],
        [0, 0, o.y + 0.04]
      ],
      ['#5d7a4c', '#6c8b58'],
      {x: o.x, n: 12}
    )
    for (let i = 0; i < o.ile; i++) {
      const a = i * 2.39996
      const q = Math.sqrt((i + 0.4) / o.ile)
      const [u, v] = [Math.cos(a) * q, Math.sin(a) * q]
      const barwy = [i % 2 ? '#7f9a68' : '#6f8c5a', kwiat[i % kwiat.length]!, kwiat[(i * 3 + 1) % kwiat.length]!, kwiat[0]!]
      const h = o.h * (1.1 - q * q * 0.28) * (0.85 + chance(i, 44) * 0.3)
      galazka(
        s,
        [o.x + u * o.half * 0.93, o.y + 0.03 * (1 - q * q) - 0.012, v * o.z * 0.9],
        [u * 0.34 + chance(i, 45) * 0.24 - 0.12, 1, v * 0.3 + chance(i, 46) * 0.24 - 0.12],
        h,
        0.02,
        barwy,
        i
      )
    }
  })
}

/** Gałązka lawendy na płaskiej powierzchni: malowana albo haftowana */
function haft(s: Bryla, f: Frame, a: number, b: number, h: number, pochyl: number, kolor: string, lift: number): void {
  const na = (x: number, y: number): [number, number] => [a + x + y * pochyl, b + y]
  flat(s, f, [na(-0.003, 0), na(0.003, 0), na(0.003, h * 0.6), na(-0.003, h * 0.6)], '#6f8c5a', lift)
  flat(s, f, [na(0, h * 0.12), na(h * 0.2, h * 0.2), na(h * 0.24, h * 0.34), na(h * 0.06, h * 0.22)], '#7f9a68', lift)
  for (let i = 0; i < 4; i++) {
    const y = h * (0.46 + i * 0.13)
    const w = h * (0.12 - i * 0.02)
    for (const e of [1, -1]) {
      const p = [na(0, y), na(e * w, y + h * 0.03), na(e * w * 0.9, y + h * 0.12), na(0, y + h * 0.09)]
      flat(s, f, e > 0 ? p : p.reverse(), shade(kolor, 0.92 + i * 0.1), lift)
    }
  }
}

// --- Wanna ---

const WANNA_N = 18
/** Przekroje wanny: wzdłuż, w poprzek, wysokość nad pokładem; od spodu po wywiniętym brzegu do środka */
const WANNA = [
  [0.27, 0.1, 0.065],
  [0.37, 0.165, 0.085],
  [0.42, 0.198, 0.15],
  [0.442, 0.214, 0.25],
  [0.452, 0.22, 0.318],
  [0.482, 0.25, 0.326],
  [0.49, 0.258, 0.342],
  [0.478, 0.246, 0.357],
  [0.448, 0.216, 0.35],
  [0.425, 0.198, 0.25],
  [0.395, 0.175, 0.15],
  [0.34, 0.14, 0.1]
] as const
/** Brzeg wanny od strony głowy jest wyższy, jak w każdej porządnej wannie */
const naWannie = (i: number, r: number, out = 0): Vec => {
  const k = Math.min(WANNA.length - 2, Math.floor(r))
  const t = r - k
  const m = (j: 0 | 1 | 2): number => WANNA[k]![j] + (WANNA[k + 1]![j] - WANNA[k]![j]) * t
  const a = (i / WANNA_N) * Math.PI * 2
  const glowa = Math.max(0, -Math.cos(a) - 0.25) ** 1.5
  const h = m(2)
  return [Math.cos(a) * (m(0) + out) - glowa * h * 0.12, 0.185 + h * (1 + glowa * 0.4), -Math.sin(a) * (m(1) + out)]
}

/** Wanna na lwich łapach: mosiężne krany, prysznic, piana i kaczuszki na kafelkach */
function wanna(p: Part): Bryla {
  const {c} = p
  const {s, l, y} = podwozie(p, shade(c.accent, 0.55), '#e9e7f3')
  const mosiadz = c.roof
  // Kafelki w szachownicę
  const pod = frame([0, y, 0], [0, 1, 0], [0, 0, -1])
  s.as({gloss: 0.8}, () =>
    s.drobne(() => {
      const [nx, nz] = [13, 5]
      const [a, b] = [(2 * l) / nx, 0.47 / nz]
      for (let i = 0; i < nx; i++)
        for (let k = (i + 1) % 2; k < nz; k += 2)
          pane(s, pod, -l + a * (i + 0.5), -0.235 + b * (k + 0.5), a, b, shade(c.accent, 1.1), 0.0015)
    })
  )
  const srodek = '#e3e9ee'
  const barwy = [...[0.72, 0.84, 0.97, 1, 0.9, 1.04, 1.06, 1.04].map(k => shade(c.body, k)), ...[1, 0.94, 0.88].map(k => shade(srodek, k))]
  s.as({gloss: 0.85}, () => {
    for (let r = 0; r < WANNA.length - 1; r++)
      for (let i = 0; i < WANNA_N; i++) {
        const [a, b, d, e] = [naWannie(i, r), naWannie(i + 1, r), naWannie(i + 1, r + 1), naWannie(i, r + 1)]
        s.tri(a, b, d, barwy[r]!).tri(a, d, e, barwy[r]!)
      }
    const dno = Array.from({length: WANNA_N}, (_, i) => naWannie(i, WANNA.length - 1))
    for (let i = 1; i < dno.length - 1; i++) s.tri(dno[0]!, dno[i]!, dno[i + 1]!, shade(srodek, 0.85))
  })
  // Lwie łapy
  s.as({gloss: 0.9}, () => {
    for (const e of [1, -1])
      both(side => {
        const [x, z] = [e * 0.285, side * 0.135]
        s.tube(
          [
            [x - e * 0.035, y + 0.135, z * 0.98],
            [x + e * 0.025, y + 0.095, z + side * 0.04],
            [x + e * 0.03, y + 0.03, z + side * 0.05]
          ],
          0.036,
          mosiadz,
          {sides: 6, r2: 0.022}
        )
        s.ico(x + e * 0.036, y + 0.02, z + side * 0.06, 0.034, [mosiadz, shade(mosiadz, 1.2)], {squash: 0.62, flat: 0.9})
        s.drobne(() => {
          const pazur = shade(mosiadz, 1.25)
          for (const k of [-0.022, 0, 0.022]) s.box(x + e * 0.036 + k, y, z + side * 0.088, 0.016, 0.022, 0.024, pazur, {taper: 0.7})
        })
      })
  })
  // Malowane gałązki i ręcznik przewieszony przez brzeg
  both(side => {
    const wBurcie = (x: number, h: number): Frame => {
      const a = Math.acos(x / 0.44)
      const q = Math.sin(a)
      return frame([x, y + h, side * 0.209 * q], [x * 0.35, -0.12, side])
    }
    s.drobne(() => {
      for (const [x, h, k] of [
        [side * -0.1, 0.135, -0.3],
        [side * -0.06, 0.13, 0],
        [side * -0.02, 0.135, 0.3]
      ] as const)
        haft(s, wBurcie(x, h), 0, 0, 0.15, k, c.accent, 0.009)
    })
    const x = side * 0.17
    const szlak: readonly (readonly [number, number])[] = [
      [0.19, 0.32],
      [0.218, 0.362],
      [0.25, 0.362],
      [0.264, 0.34],
      [0.256, 0.24],
      [0.25, 0.13]
    ]
    s.as({gloss: 0}, () => {
      for (let i = 0; i < szlak.length - 1; i++) {
        const [[z0, h0], [z1, h1]] = [szlak[i]!, szlak[i + 1]!]
        const q = 0.945
        const w = 0.085
        const r = [
          [x - w * side, y + h1, side * z1 * q],
          [x + w * side, y + h1, side * z1 * q],
          [x + w * side, y + h0, side * z0 * q],
          [x - w * side, y + h0, side * z0 * q]
        ] as const
        s.quad(r[0], r[1], r[2], r[3], i === 4 ? shade(c.accent, 0.92) : c.accent)
        s.quad(r[3], r[2], r[1], r[0], shade(c.accent, 0.7))
      }
    })
    s.drobne(() => {
      const f = frame([x, y + 0.185, side * 0.2385], [0, -0.05, side])
      for (const b of [-0.02, -0.036]) pane(s, f, 0, b, 0.17, 0.008, '#f4f1e8', 0.003)
      for (let i = 0; i < 6; i++) pane(s, f, -0.071 + i * 0.0284, -0.066, 0.01, 0.022, shade(c.accent, 1.3), 0.002)
    })
  })
  krany(s, 0.53, y, mosiadz)
  // Piana wychodzi z wanny od strony głowy
  s.as({gloss: 0.7}, () => {
    const baniek: readonly (readonly [number, number, number, number])[] = [
      [-0.47, 0.5, 0.06, 0.052],
      [-0.5, 0.49, -0.03, 0.058],
      [-0.45, 0.49, -0.12, 0.047],
      [-0.5, 0.027, -0.16, 0.044],
      [-0.43, 0.02, -0.19, 0.03],
      [-0.455, 0.535, 0.01, 0.03],
      [-0.485, 0.54, -0.065, 0.026]
    ]
    const rysuj = (od: number, doo: number): void => {
      for (let i = od; i < doo; i++) {
        const [x, h, z, r] = baniek[i]!
        s.ico(x, y + h, z, r, i % 2 ? ['#ffffff', '#eae2fa'] : ['#ffffff', '#f2f7fb', '#e6eef6'], {seed: i})
      }
    }
    rysuj(0, 4)
    s.drobne(() => rysuj(4, baniek.length))
  })
  kaczka(s, [-0.5, y, 0.175], 1, 1, '#f7c52f')
  kaczka(s, [0.455, y, -0.185], -1, 0.72, '#f7c52f')
  kaczka(s, [0.38, y, -0.215], -1, 0.5, '#f7c52f')
  return s
}

/** Kolumna z kranami: dwa kurki, wylewka i prysznic, który kiwa się nad wanną */
function krany(s: Bryla, x: number, y: number, m: string): void {
  const jasny = shade(m, 1.25)
  s.as({gloss: 1}, () => {
    s.cylinder(x, y, 0, 0.032, 0.014, jasny, {sides: 8})
    s.tube(
      [
        [x, y, 0],
        [x, y + 0.62, 0],
        [x - 0.03, y + 0.7, 0],
        [x - 0.1, y + 0.735, 0],
        [x - 0.19, y + 0.725, 0]
      ],
      0.013,
      m,
      {sides: 6}
    )
    s.barrel(x, y + 0.43, 0, 0.02, 0.17, m, {along: 'z', sides: 7})
    s.tube(
      [
        [x, y + 0.43, 0],
        [x - 0.07, y + 0.455, 0],
        [x - 0.1, y + 0.445, 0],
        [x - 0.108, y + 0.405, 0]
      ],
      0.019,
      m,
      {sides: 6, r2: 0.016}
    )
    for (const e of [1, -1]) {
      const f = frame([x, y + 0.43, e * 0.085], [0, 0, e])
      drum(s, f, 0.018, 0.018, 7, jasny)
      const g = {...f, o: place(f, 0, 0, 0.022)}
      for (const a of [0.4, 0.4 + Math.PI / 2])
        beam(s, place(g, Math.cos(a) * 0.042, Math.sin(a) * 0.042), place(g, -Math.cos(a) * 0.042, -Math.sin(a) * 0.042), 0.014, jasny, 4)
      s.drobne(() => {
        drum(s, {...g, o: place(g, 0, 0, 0.004)}, 0.014, 0.008, 7, '#f4f1e8', e > 0 ? '#d8432f' : '#3f7fc0')
      })
    }
    s.drobne(() => {
      for (const h of [0.3, 0.55]) s.cylinder(x, y + h, 0, 0.02, 0.018, jasny, {sides: 7})
    })
  })
  // Słuchawka
  const [px, py] = [x - 0.19, y + 0.725]
  s.ruch('wahacz', px, py, 0.16, () =>
    s.as({gloss: 1}, () => {
      const f = frame([px, py + 0.01, 0], [-0.25, -1, 0], [1, 0, 0])
      turned(
        s,
        f,
        [
          [0, -0.008],
          [0.018, 0],
          [0.02, 0.022],
          [0.07, 0.045],
          [0.072, 0.06],
          [0, 0.062]
        ],
        10,
        [m, m, jasny, m, '#e9dcb8']
      )
      s.drobne(() => {
        for (const [a, b] of [...circle(0.045, 8), ...circle(0.02, 4)]) flat(s, f, circle(0.006, 4, a, b), '#5a4a2a', 0.0635)
      })
    })
  )
}

/** Gumowa kaczuszka; `way` to strona, w którą patrzy */
function kaczka(s: Bryla, [x, y, z]: Vec, way: 1 | -1, k: number, kolor: string): void {
  s.as({gloss: 0.9}, () => {
    const g = 0.085 * k
    owal(
      s,
      [
        [g * 0.55, g * 0.45, y],
        [g, g * 0.72, y + g * 0.35],
        [g * 0.85, g * 0.62, y + g * 0.8],
        [0, 0, y + g * 0.95]
      ],
      [shade(kolor, 0.9), kolor, shade(kolor, 1.1)],
      {x, z, n: 8}
    )
    s.cylinder(x - way * g * 0.95, y + g * 0.45, z, g * 0.3, g * 0.55, kolor, {sides: 5, r2: 0})
    s.ico(x + way * g * 0.45, y + g * 1.35, z, g * 0.55, [kolor, shade(kolor, 1.1)])
    beam(s, [x + way * g * 0.85, y + g * 1.3, z], [x + way * g * 1.25, y + g * 1.22, z], g * 0.42, '#e8742a', 4)
    s.drobne(() => {
      for (const e of [1, -1]) {
        s.box(x + way * g * 0.78, y + g * 1.45, z + e * g * 0.28, g * 0.16, g * 0.2, g * 0.14, '#16181d')
        if (k > 0.8) s.ico(x - way * g * 0.15, y + g * 0.62, z + e * g * 0.62, g * 0.38, shade(kolor, 1.08), {squash: 0.7})
      }
    })
  })
}

// --- Woreczek na mole ---

const WOREK_N = 22
const WOREK_X = -0.145
/** Przekroje woreczka: wzdłuż, w poprzek, wysokość, jak głębokie są fałdy */
const WOREK = [
  [0.4, 0.16, 0, 0],
  [0.49, 0.225, 0.045, 0.008],
  [0.52, 0.256, 0.14, 0.01],
  [0.505, 0.248, 0.235, 0.014],
  [0.455, 0.215, 0.31, 0.022],
  [0.42, 0.188, 0.345, 0.026],
  [0.422, 0.19, 0.372, 0.026],
  [0.462, 0.222, 0.415, 0.022],
  [0.505, 0.25, 0.47, 0.02],
  [0.488, 0.234, 0.466, 0.02],
  [0.43, 0.193, 0.405, 0.022],
  [0.395, 0.164, 0.355, 0.024],
  [0.43, 0.19, 0.24, 0.01]
] as const
const naWorku = (i: number, r: number, out = 0): Vec => {
  const [rx, rz, h, fald] = WOREK[r]!
  const a = (i / WOREK_N) * Math.PI * 2
  const q = (((i % 2) + 2) % 2 ? fald : -fald) + out
  // Brzeg falbanki nie jest równy
  const fala = r === 8 || r === 9 ? 0.016 * Math.sin(a * 3 + 0.8) : 0
  return [WOREK_X + Math.cos(a) * (rx + q), 0.187 + h + fala, -Math.sin(a) * (rz + q * 0.8)]
}

/** Lniany woreczek ściągnięty wstążką, z haftem i zakazem wstępu dla moli; mól z walizką czeka na autobus */
function mole(p: Part): Bryla {
  const {c} = p
  const {s, l, y} = podwozie(p, '#6b5238', '#a98a62')
  const len = [0.78, 0.92, 1, 1.03, 0.94, 0.86, 0.98, 1.04, 1.08, 0.86, 0.74, 0.66]
  s.as({gloss: 0}, () => {
    for (let r = 0; r < WOREK.length - 1; r++)
      for (let i = 0; i < WOREK_N; i++) {
        const k = shade(r > 7 ? c.roof : c.body, len[r]! * (i % 2 ? 1 : 0.95))
        const [a, b, d, e] = [naWorku(i, r), naWorku(i + 1, r), naWorku(i + 1, r + 1), naWorku(i, r + 1)]
        s.tri(a, b, d, k).tri(a, d, e, k)
      }
    const dno = Array.from({length: WOREK_N}, (_, i) => naWorku(i, WOREK.length - 1))
    for (let i = 1; i < dno.length - 1; i++) s.tri(dno[0]!, dno[i]!, dno[i + 1]!, shade(c.roof, 0.5))
  })
  // Wstążka i dwie wielkie kokardy
  s.as({gloss: 0.5}, () => {
    for (let i = 0; i < WOREK_N; i++) {
      const at = (j: number, h: number, out: number): Vec => {
        const [x, , z] = naWorku(j, 5, out)
        return [x, y + h, z]
      }
      const k = i % 2 ? c.accent : shade(c.accent, 1.12)
      s.quad(at(i, 0.335, 0.012), at(i + 1, 0.335, 0.012), at(i + 1, 0.385, 0.012), at(i, 0.385, 0.012), k)
      s.quad(at(i, 0.385, 0.012), at(i + 1, 0.385, 0.012), at(i + 1, 0.388, 0.004), at(i, 0.388, 0.004), shade(c.accent, 1.3))
    }
  })
  both(side => kokarda(s, frame([WOREK_X, y + 0.36, side * 0.212], [0, -0.1, side]), c.accent))
  // Haft i naszywka
  both(side => {
    const f = (x: number, h: number): Frame => {
      const q = Math.sqrt(1 - (x / 0.52) ** 2)
      return frame([WOREK_X + x, y + h, side * (0.256 * q + 0.006)], [x * 0.5, 0.02, side])
    }
    s.drobne(() => {
      for (const e of [1, -1]) {
        const g = f(e * 0.235, 0.075)
        for (const [a, h, k] of [
          [-0.04, 0.13, -0.3],
          [0, 0.155, 0],
          [0.04, 0.13, 0.3]
        ] as const)
          haft(s, g, a, 0, h, k, c.accent, 0.009)
        // Kokardka przy bukieciku
        flat(
          s,
          g,
          [
            [-0.03, 0.03],
            [0, 0.042],
            [0.03, 0.03],
            [0.03, 0.056],
            [0, 0.044],
            [-0.03, 0.056]
          ],
          '#d8432f',
          0.011
        )
      }
    })
    zakaz(s, f(0, 0.155))
  })
  // Szew na dole i łata po czyimś śniadaniu
  s.drobne(() => {
    for (let i = 0; i < WOREK_N; i++) {
      const [a, b] = [naWorku(i, 1, 0.003), naWorku(i + 1, 1, 0.003)]
      const m = (t: number, d: number): Vec => [a[0] + (b[0] - a[0]) * t, a[1] + d, a[2] + (b[2] - a[2]) * t]
      s.quad(m(0.2, -0.004), m(0.75, -0.004), m(0.75, 0.005), m(0.2, 0.005), c.accent)
    }
  })
  przystanek(s, l - 0.045, y, c)
  mol(s, l - 0.155, y, c)
  return s
}

function kokarda(s: Bryla, f: Frame, kolor: string): void {
  s.as({gloss: 0.5, sway: 0.02}, () => {
    for (const e of [1, -1]) {
      const p = (a: number, b: number, d: number): Vec => place(f, e * a, b, d)
      const petla = (q: readonly Vec[], k: string): void => void listek(s, e > 0 ? q : [...q].reverse(), k, shade(kolor, 0.7))
      // Pętla ma wierzch i cofnięty spód, więc z boku widać w niej dziurę
      petla(
        [
          p(0.01, -0.012, 0.022),
          p(0.075, -0.05, 0.05),
          p(0.125, -0.03, 0.03),
          p(0.13, 0.03, 0.03),
          p(0.075, 0.055, 0.05),
          p(0.01, 0.014, 0.022)
        ],
        kolor
      )
      petla([p(0.02, -0.01, 0.008), p(0.1, -0.03, 0.006), p(0.12, 0.02, 0.006), p(0.02, 0.012, 0.008)], shade(kolor, 0.72))
      // Końce
      petla(
        [p(0, -0.01, 0.018), p(0.045, -0.135, 0.044), p(0.072, -0.11, 0.046), p(0.098, -0.125, 0.044), p(0.03, 0, 0.018)],
        shade(kolor, 1.1)
      )
    }
    const [x, y, z] = place(f, 0, 0, 0.026)
    s.ico(x, y, z, 0.026, [shade(kolor, 1.25), kolor])
  })
}

/** Naszywka: molom wstęp wzbroniony */
function zakaz(s: Bryla, f: Frame): void {
  const r = 0.068
  drum(s, f, r, 0.011, 12, '#c9362b', '#f8f3e6')
  const g = {...f, o: place(f, 0, 0, 0.011)}
  s.drobne(() => {
    const [duze, male] = [circle(r, 12), circle(r * 0.8, 12)]
    for (let i = 0; i < 12; i++) {
      const j = (i + 1) % 12
      flat(s, g, [duze[i]!, duze[j]!, male[j]!, male[i]!], '#d8432f', 0.001)
    }
    const szary = '#8d8273'
    for (const e of [1, -1]) {
      const gora = [
        [0, 0.008],
        [e * 0.04, 0.036],
        [e * 0.046, 0.012],
        [0, -0.006]
      ] as [number, number][]
      const dol = [
        [0, -0.002],
        [e * 0.032, -0.008],
        [e * 0.026, -0.034],
        [0, -0.018]
      ] as [number, number][]
      for (const q of [gora, dol]) flat(s, g, e > 0 ? q.reverse() : q, szary, 0.0012)
    }
    pane(s, g, 0, 0, 0.011, 0.05, '#4d463c', 0.0018)
    const [cos, sin] = [Math.cos(-0.78), Math.sin(-0.78)]
    const na = (a: number, b: number): [number, number] => [a * cos - b * sin, a * sin + b * cos]
    flat(s, g, [na(-r * 0.85, -0.0065), na(r * 0.85, -0.0065), na(r * 0.85, 0.0065), na(-r * 0.85, 0.0065)], '#d8432f', 0.0026)
  })
}

/** Słupek przystanku, z którego mole odjeżdżają na zawsze */
function przystanek(s: Bryla, x: number, y: number, c: Part['c']): void {
  const z = -0.15
  s.cylinder(x, y, z, 0.04, 0.024, '#6d737e', {sides: 7, top: '#8d949e'})
  beam(s, [x, y, z], [x, y + 0.66, z], 0.018, '#4c515b', 6)
  s.box(x, y + 0.5, z, 0.018, 0.17, 0.2, c.accent, {bottom: true, top: shade(c.accent, 1.3)})
  s.drobne(() => {
    for (const e of [1, -1]) {
      const f = frame([x + e * 0.009, y + 0.585, z], [e, 0, 0])
      rim(s, f, 0, 0, 0.17, 0.14, 0.008, 0.004, '#f4f1e8')
      // Autobus
      pane(s, f, 0, 0.022, 0.11, 0.058, '#f4f1e8', 0.002)
      for (const a of [-0.034, 0, 0.034]) pane(s, f, a, 0.03, 0.026, 0.024, c.accent, 0.003)
      for (const a of [-0.03, 0.03]) flat(s, f, circle(0.012, 7, a, -0.009), '#f4f1e8', 0.0035)
      write(s, {...f, o: place(f, 0, -0.044)}, 'MOL', 0.032, '#f4f1e8', {lift: 0.002, bold: 1.3})
    }
    // Rozkład jazdy
    for (const e of [1, -1]) {
      const f = frame([x, y + 0.3, z + e * 0.01], [0, 0, e])
      pane(s, f, 0, 0, 0.06, 0.08, '#f4f1e8', 0.002)
      for (const b of [0.022, 0.008, -0.006, -0.02]) pane(s, f, 0, b, 0.044, 0.005, '#6d737e', 0.003)
    }
  })
}

/** Mól z walizką: kapelusz, futerko i skrzydła złożone jak płaszcz */
function mol(s: Bryla, x: number, y: number, c: Part['c']): void {
  const z = 0.035
  const [futro, skrzydlo, ciemny] = ['#d9c8a6', '#c2a67c', '#3f352b']
  s.as({gloss: 0.05}, () => {
    for (const e of [1, -1]) {
      beam(s, [x, y + 0.07, z + e * 0.022], [x + 0.005, y, z + e * 0.026], 0.016, ciemny, 4)
      s.box(x + 0.014, y, z + e * 0.026, 0.044, 0.014, 0.026, ciemny)
    }
    owal(
      s,
      [
        [0.028, 0.032, y + 0.055],
        [0.055, 0.06, y + 0.1],
        [0.05, 0.055, y + 0.16],
        [0.06, 0.066, y + 0.185],
        [0.03, 0.034, y + 0.225]
      ],
      [shade(futro, 0.85), futro, shade(futro, 1.12), shade(futro, 1.2)],
      {x, z, n: 8}
    )
    s.ico(x + 0.008, y + 0.265, z, 0.058, [futro, shade(futro, 1.1)])
    // Skrzydła z oczkami
    for (const e of [1, -1]) {
      const q = (a: number, h: number, w: number): Vec => [x + a, y + h, z + e * w]
      const gorne = [q(-0.03, 0.2, 0.03), q(-0.095, 0.29, 0.1), q(-0.165, 0.24, 0.15), q(-0.145, 0.125, 0.14), q(-0.04, 0.12, 0.04)]
      const dolne = [q(-0.035, 0.14, 0.03), q(-0.125, 0.13, 0.13), q(-0.105, 0.035, 0.11), q(-0.045, 0.05, 0.04)]
      listek(s, gorne, skrzydlo, shade(skrzydlo, 1.15))
      listek(s, dolne, shade(skrzydlo, 0.82), shade(skrzydlo, 0.95))
    }
    // Kapelusz
    s.cylinder(x + 0.004, y + 0.303, z, 0.062, 0.01, ciemny, {sides: 9})
    s.cylinder(x + 0.002, y + 0.313, z, 0.04, 0.045, ciemny, {sides: 9, r2: 0.034, top: shade(ciemny, 1.4)})
  })
  s.drobne(() => {
    s.cylinder(x + 0.002, y + 0.313, z, 0.042, 0.012, c.accent, {sides: 9})
    for (const e of [1, -1]) {
      // Pierzaste czułki
      const at = (t: number): Vec => [x + 0.03 + t * 0.05, y + 0.3 + t * 0.055 - t * t * 0.02, z + e * (0.03 + t * 0.065)]
      wire(s, [at(0), at(0.5), at(1)], 0.006, ciemny)
      for (const t of [0.35, 0.6, 0.85]) {
        const [a, b, d] = at(t)
        beam(s, [a - 0.01, b + 0.014, d + e * 0.008], [a + 0.01, b - 0.014, d + e * 0.004], 0.005, ciemny)
      }
      const o = frame([x + 0.052, y + 0.272, z + e * 0.027], [1, 0.05, e * 0.45])
      drum(s, o, 0.021, 0.008, 8, '#fbf7ea')
      drum(s, {...o, o: place(o, 0, -0.005, 0.008)}, 0.011, 0.002, 6, '#15161c')
      beam(s, [x + 0.06, y + 0.302, z + e * 0.012], [x + 0.054, y + 0.293, z + e * 0.045], 0.007, ciemny)
      // Oczka na skrzydłach, z obu stron
      for (const n of [1, -1]) {
        const g = frame([x - 0.112 + n * 0.0035, y + 0.2, z + e * 0.106], [n * 0.66, 0, n * e * 0.75])
        flat(s, g, circle(0.028, 7), '#f4e8cc', 0.004)
        flat(s, g, circle(0.015, 6), c.accent, 0.006)
      }
    }
    beam(s, [x + 0.045, y + 0.175, z + 0.03], [x + 0.06, y + 0.13, z + 0.1], 0.016, shade(futro, 0.8), 4)
  })
  // Walizka z naklejką
  const [wx, wz] = [x + 0.06, z + 0.118]
  s.as({gloss: 0.4}, () => {
    s.bevel(wx, y, wz, 0.13, 0.1, 0.055, '#9a5c34', {r: 0.01, top: '#b87445', edge: '#c98756'})
    s.drobne(() => {
      wire(
        s,
        [
          [wx - 0.022, y + 0.1, wz],
          [wx - 0.018, y + 0.124, wz],
          [wx + 0.018, y + 0.124, wz],
          [wx + 0.022, y + 0.1, wz]
        ],
        0.009,
        ciemny,
        4
      )
      for (const e of [1, -1]) {
        for (const a of [-0.04, 0.04]) s.box(wx + a, y, wz + e * 0.028, 0.012, 0.1, 0.004, '#5f3a20')
        const f = frame([wx, y + 0.052, wz + e * 0.0275], [0, 0, e])
        flat(s, f, circle(0.022, 8), c.accent, 0.002)
        pane(s, f, 0, 0, 0.026, 0.008, '#f4f1e8', 0.003)
      }
    })
  })
}

/** Kaczuszka pływa po lawendzie i podnosi się razem z nią */
function wWannie(s: Bryla): void {
  const [dno, y] = [0.33, 0.508]
  lawenda(s, {x: 0.005, half: 0.432, z: 0.198, dno, y, ile: 106, h: 0.155, dolem: [0.92, 0.84]})
  s.ruch('poziom', y - dno, 0.92, 0.84, () => kaczka(s, [0.09, y + 0.11, 0.02], -1, 0.85, '#f7c52f'))
}

export const LAWENDA: Projekty = {
  'towarowy-wanna': {model: wanna, towar: wWannie},
  'towarowy-mole': {
    model: mole,
    towar: s => lawenda(s, {x: WOREK_X, half: 0.39, z: 0.158, dno: 0.38, y: 0.572, ile: 112, h: 0.19, dolem: [1, 1]})
  }
}
