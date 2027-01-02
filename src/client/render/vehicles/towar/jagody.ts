import {hash} from '../../../../shared/random.ts'
import {shade, type Vec} from '../../kit.ts'
import type {Bryla} from '../bryla.ts'
import {BARWY} from '../ladunki.ts'
import {write} from '../letters.ts'
import type {Part} from '../livery.ts'
import {beam, both, circle, drum, fan, flat, frame, GOLD, pane, place, slat, STEEL} from '../parts.ts'
import {cialo, listek, nity, owal, podwozie} from './czesci.ts'
import type {Projekty} from './projekt.ts'

export interface Kupka {
  x: number
  half: number
  z: number
  /** Najniższe i najwyższe położenie wierzchu */
  dno: number
  y: number
  czub: number
  ile: number
  r: number
  /** Ile długości i szerokości zostaje przy dnie */
  dolem?: readonly [number, number]
  barwy: readonly string[]
  tlo: string
  /** Koronka po kwiatku: mają ją jagody */
  koronka?: string
  gloss: number
}
/** Owoce luzem: kulki i parę listków na owalnej kupce; wierzch rośnie razem z zapełnieniem */
export function owoce(s: Bryla, o: Kupka): void {
  const [bx, bz] = o.dolem ?? [1, 1]
  s.ruch('poziom', o.y - o.dno, bx, bz, () =>
    s.as({gloss: o.gloss}, () => {
      // Bez połysku, bo jedna duża ścianka łapałaby słońce jak lusterko
      s.as({gloss: 0}, () =>
        owal(
          s,
          [
            [o.half, o.z, o.y - 0.012],
            [o.half * 0.6, o.z * 0.6, o.y + o.czub * 0.62],
            [0, 0, o.y + o.czub * 0.8]
          ],
          [o.tlo, shade(o.tlo, 1.15)],
          {x: o.x, n: 14}
        )
      )
      for (let i = 0; i < o.ile; i++) {
        const h = hash(i, 87)
        const a = i * 2.39996
        const q = Math.sqrt((i + 0.4) / o.ile) * 0.97
        const r = o.r * (0.86 + ((h & 15) / 15) * 0.3)
        const at: Vec = [
          o.x + Math.cos(a) * q * (o.half - r * 0.9),
          o.y + o.czub * (1 - q * q) + r * 0.2,
          Math.sin(a) * q * (o.z - r * 0.9)
        ]
        const barwa = (k: number): string => o.barwy[((h >>> 4) + k) % o.barwy.length]!
        s.ico(at[0], at[1], at[2], r, [barwa(0), barwa(0), barwa(1)], {seed: i, squash: 0.92})
        if (o.koronka && i % 2)
          s.drobne(() => {
            const f = frame(at, [Math.cos(a) * 0.5 * q, 1, Math.sin(a) * 0.5 * q], [1, 0, 0])
            drum(s, f, r * 0.42, r * 0.98, 5, o.koronka!, shade(o.koronka!, 0.8), 0, r * 0.48, r * 0.8)
          })
      }
      for (const [a, b, turn] of [
        [0.35, 0.2, 0.5],
        [-0.45, -0.25, 2.6]
      ] as const) {
        const [x, z, h] = [o.x + a * o.half, b * o.z, o.y + o.czub * (1 - a * a - b * b) + o.r * 0.95]
        const q = (u: number, v: number, w: number): Vec => [
          x + (Math.cos(turn) * u - Math.sin(turn) * v) * 0.06,
          h + w,
          z + (Math.sin(turn) * u + Math.cos(turn) * v) * 0.06
        ]
        listek(s, [q(-1, 0, 0), q(0, 0.5, 0.012), q(1.1, 0, 0.004), q(0, -0.5, 0.012)].reverse(), '#5f9a3c')
      }
    })
  )
}
const JAGODA = {barwy: [...BARWY.jagody, '#7b84c8'], tlo: '#2f3370', koronka: '#262a5e', gloss: 0.5} as const

/** Obwód łubianki: prostokąt o okrągłych rogach */
const LUB = 22
const zaokraglij = (v: number): number => Math.sign(v) * Math.abs(v) ** 0.62
const naLubie = (x: number, i: number, rx: number, rz: number, y: number): Vec => {
  const a = (i / LUB) * Math.PI * 2
  return [x + zaokraglij(Math.cos(a)) * rx, y, -zaokraglij(Math.sin(a)) * rz]
}
const KOSZ = {x: -0.085, dol: [0.345, 0.17], gora: [0.415, 0.235], h: 0.3} as const

/** Kobiałka z łuszczki z pałąkiem na zszywkach, cała w plamach, i maszynista, który tylko spróbował */
function lubianka(p: Part): Bryla {
  const {c} = p
  const {s, l, y} = podwozie(p, '#7a5634', '#c49a63')
  const k = KOSZ
  const at = (i: number, t: number, out = 0): Vec =>
    naLubie(k.x, i, k.dol[0] + (k.gora[0] - k.dol[0]) * t + out, k.dol[1] + (k.gora[1] - k.dol[1]) * t + out, y + 0.006 + k.h * t)
  s.as({gloss: 0.25}, () => {
    for (let i = 0; i < LUB; i++) {
      // Każda łuszczka jest osobna, co druga leży na sąsiednich
      const out = i % 2 ? 0.007 : 0
      const kolor = shade(c.body, [1, 0.9, 1.08, 0.95][(i * 3) % 4]!)
      s.quad(at(i - 0.06, 0, out), at(i + 1.06, 0, out), at(i + 1.06, 1, out), at(i - 0.06, 1, out), kolor)
      s.quad(at(i + 1, 0.02, -0.014), at(i, 0.02, -0.014), at(i, 1, -0.014), at(i + 1, 1, -0.014), shade(c.body, i % 2 ? 0.62 : 0.56))
    }
    fan(
      s,
      Array.from({length: LUB}, (_, i) => at(i, 0.03, -0.014)),
      shade(c.body, 0.48)
    )
    // Łuszczka przepleciona w połowie: raz na wierzchu, raz pod spodem
    for (let i = 1; i < LUB; i += 2) {
      s.quad(at(i - 0.06, 0.4, 0.011), at(i + 1.06, 0.4, 0.011), at(i + 1.06, 0.56, 0.011), at(i - 0.06, 0.56, 0.011), c.roof)
      s.quad(at(i - 0.06, 0.56, 0.011), at(i + 1.06, 0.56, 0.011), at(i + 1.06, 0.575, 0), at(i - 0.06, 0.575, 0), shade(c.roof, 1.25))
    }
    // Dwie opaski z szerszej łuszczki
    for (const [t0, t1, kolor] of [
      [0.03, 0.17, c.roof],
      [0.8, 1.03, shade(c.body, 1.12)]
    ] as const)
      for (let i = 0; i < LUB; i++) {
        s.quad(at(i, t0, 0.012), at(i + 1, t0, 0.012), at(i + 1, t1, 0.012), at(i, t1, 0.012), i % 2 ? kolor : shade(kolor, 0.95))
        s.quad(at(i, t1, 0.012), at(i + 1, t1, 0.012), at(i + 1, t1, -0.016), at(i, t1, -0.016), shade(kolor, 1.18))
      }
  })
  // Płaski pałąk nad środkiem, wpuszczony za opaskę
  const luk = (t: number, dx: number, out: number): Vec => {
    const a = Math.PI * t
    return [k.x + dx, y + k.h * 0.96 + Math.sin(a) ** 0.8 * (0.4 + out), Math.cos(a) * (0.245 + out)]
  }
  const jasny = shade(c.body, 1.14)
  s.as({gloss: 0.3}, () => {
    const n = 14
    for (let i = 0; i < n; i++) {
      const [a, b] = [i / n, (i + 1) / n]
      const w = 0.045
      s.quad(luk(a, -w, 0.012), luk(a, w, 0.012), luk(b, w, 0.012), luk(b, -w, 0.012), i % 2 ? jasny : shade(jasny, 0.96))
      s.quad(luk(a, w, 0), luk(a, -w, 0), luk(b, -w, 0), luk(b, w, 0), shade(c.body, 0.78))
      s.quad(luk(a, w, 0.012), luk(a, w, 0), luk(b, w, 0), luk(b, w, 0.012), c.roof)
      s.quad(luk(a, -w, 0), luk(a, -w, 0.012), luk(b, -w, 0.012), luk(b, -w, 0), c.roof)
    }
    both(side => {
      const f = frame([k.x, y + k.h * 0.6, side * 0.2215], [0, -0.21, side])
      slat(s, f, 0, 0.055, 0.09, 0.15, 0.018, jasny, shade(jasny, 1.1))
      s.drobne(() => {
        // Zszywki
        s.as({gloss: 1}, () => {
          for (const [a, b] of [
            [-0.022, 0.1],
            [0.022, 0.1],
            [-0.022, 0.0],
            [0.022, 0.0]
          ] as const)
            slat(s, f, a, b, 0.026, 0.006, 0.0225, STEEL)
          for (const a of [-0.29, -0.17, 0.17, 0.29]) slat(s, f, a * 0.95, 0.098, 0.006, 0.03, 0.017, STEEL)
        })
        // Karteczka na sznurku: jagoda i cena z targu
        const g = {...f, o: place(f, side * 0.13, 0.0, 0.016)}
        beam(s, place(f, side * 0.06, 0.12, 0.02), place(f, side * 0.13, 0.045, 0.022), 0.006, '#a07a4a')
        pane(s, g, 0, 0, 0.11, 0.085, '#fbf6e6', 0.004)
        flat(s, g, circle(0.022, 8, -0.026, 0.002), c.accent, 0.0055)
        flat(s, g, circle(0.009, 5, -0.026, 0.01), shade(c.accent, 0.6), 0.0065)
        write(s, {...g, o: place(g, 0.024, 0)}, '7', 0.045, '#c9362b', {lift: 0.0055})
      })
    })
  })
  // Soku nie dopierze się z niczego
  s.as({gloss: 0.7}, () => {
    for (const [i, t, r] of [
      [4.5, 0.62, 0.06],
      [7.6, 0.36, 0.042],
      [15.5, 0.62, 0.06],
      [18.5, 0.34, 0.045],
      [0.1, 0.55, 0.045],
      [10.9, 0.56, 0.05]
    ] as const) {
      const [a, b] = [at(i, t, 0.013), at(i + 0.01, t, 0.013)]
      const f = frame(a, [-(b[2] - a[2]), -0.0002, b[0] - a[0]])
      const plama = circle(1, 9).map(([u, v], m): [number, number] => {
        const q = r * (0.75 + (hash(m, Math.round(i * 10)) % 5) * 0.1)
        return [u * q * 0.8, v * q]
      })
      flat(s, f, plama, c.accent, 0.005)
      s.drobne(() => {
        // Zaciek i kropka obok
        flat(
          s,
          f,
          [
            [-0.01, -r * 0.5],
            [-0.006, -r * 1.9],
            [0.004, -r * 1.9],
            [0.01, -r * 0.5]
          ],
          c.accent,
          0.006
        )
        flat(s, f, circle(r * 0.22, 6, r * 1.2, r * 0.5), c.accent, 0.005)
      })
    }
  })
  lasuch(s, l - 0.115, y, 0.02, c.accent)
  // Rozsypane jagody
  s.as({gloss: 0.6}, () => {
    for (const [i, [x, z]] of (
      [
        [l - 0.05, 0.17],
        [l - 0.19, 0.19],
        [l - 0.06, -0.15],
        [l - 0.17, -0.19],
        [-l + 0.05, 0.12]
      ] as const
    ).entries())
      s.ico(x, y + 0.02, z, 0.024, BARWY.jagody[i % 3]!)
  })
  return s
}

/** Maszynista-miś patrzy niewinnie przed siebie, łapę ma w koszu, a pyszczek fioletowy */
function lasuch(s: Bryla, x: number, y: number, z: number, sok: string): void {
  const [futro, mundur, czapka] = ['#a8713f', '#2f4f78', '#1f2a40']
  const b = y + 0.075
  s.as({gloss: 0.1}, () => {
    // Skrzynka, bo bez niej nie sięga
    s.box(x, y, z, 0.16, 0.075, 0.22, '#b98a52', {top: '#d6a96c'})
    for (const e of [1, -1]) s.box(x, b, z + e * 0.038, 0.06, 0.05, 0.055, '#23304a')
    s.cylinder(x, b + 0.04, z, 0.085, 0.145, mundur, {sides: 8, r2: 0.056})
    s.ico(x + 0.008, b + 0.245, z, 0.086, [futro, shade(futro, 1.12)], {squash: 0.95})
    for (const e of [1, -1]) s.ico(x - 0.012, b + 0.312, z + e * 0.066, 0.029, shade(futro, 0.85))
    // Pyszczek powinien być jasny
    s.ico(x + 0.08, b + 0.222, z, 0.052, [sok, shade(sok, 1.2)], {squash: 0.82})
    s.cylinder(x, b + 0.302, z, 0.068, 0.045, czapka, {sides: 8, r2: 0.078, top: shade(czapka, 1.4)})
    s.box(x + 0.078, b + 0.303, z, 0.065, 0.01, 0.11, '#11161f', {bottom: true})
    // Jedna łapa za plecami, w koszu, druga przy brzuchu
    beam(s, [x - 0.01, b + 0.165, z - 0.06], [x - 0.07, b + 0.25, z - 0.085], 0.045, mundur, 5)
    beam(s, [x - 0.07, b + 0.25, z - 0.085], [x - 0.125, b + 0.262, z - 0.08], 0.038, mundur, 5)
    s.ico(x - 0.145, b + 0.25, z - 0.078, 0.033, sok)
    beam(s, [x + 0.005, b + 0.165, z + 0.06], [x + 0.045, b + 0.105, z + 0.095], 0.045, mundur, 5)
    beam(s, [x + 0.045, b + 0.105, z + 0.095], [x + 0.095, b + 0.1, z + 0.045], 0.038, mundur, 5)
    s.ico(x + 0.105, b + 0.1, z + 0.034, 0.032, sok)
  })
  s.drobne(() => {
    for (const e of [1, -1]) for (const h of [0.018, 0.05]) s.box(x, y + h, z + e * 0.11, 0.16, 0.01, 0.004, '#7a5634', {bottom: true})
    s.ico(x + 0.128, b + 0.236, z, 0.017, '#1d1512')
    for (const e of [1, -1]) {
      s.box(x + 0.084, b + 0.262, z + e * 0.034, 0.015, 0.022, 0.015, '#15161c')
      s.ico(x + 0.055, b + 0.212, z + e * 0.062, 0.022, sok)
      beam(s, [x + 0.084, b + 0.296, z + e * 0.02], [x + 0.076, b + 0.3, z + e * 0.05], 0.009, shade(futro, 0.5))
    }
    s.ico(x + 0.072, b + 0.325, z, 0.014, GOLD)
    nity(s, frame([x + 0.07, b + 0.11, z], [1, 0.2, 0]), [0, -0.04], [0, 0.04], 3, 0.008, GOLD)
  })
}

/** Skórka bułki: promień wzdłuż, w poprzek, wysokość nad pokładem. Ostatnie trzy schodzą do wgłębienia z jagodami. */
const BULKA = [
  [0.55, 0.165, 0.012],
  [0.615, 0.222, 0.06],
  [0.652, 0.262, 0.135],
  [0.63, 0.25, 0.215],
  [0.575, 0.212, 0.28],
  [0.515, 0.176, 0.305],
  [0.478, 0.152, 0.285],
  [0.455, 0.138, 0.15]
] as const
/** Punkt na skórce: `r` to numer pierścienia, może być ułamkiem; ciasto rośnie nierówno */
function naBulce(i: number, n: number, r: number, out = 0): Vec {
  const k = Math.min(BULKA.length - 2, Math.floor(r))
  const u = r - k
  const [a, b] = [BULKA[k]!, BULKA[k + 1]!]
  const m = (j: 0 | 1 | 2): number => a[j] + (b[j] - a[j]) * u
  const kat = (i / n) * Math.PI * 2
  const fala = 1 + 0.022 * Math.sin(kat * 5 + 0.6) + 0.014 * Math.sin(kat * 9)
  const grzbiet = r > 3 && r < 6.5 ? 0.012 * Math.sin(kat * 7) : 0
  return [Math.cos(kat) * (m(0) * fala + out), 0.185 + m(2) + grzbiet + out * 0.4, -Math.sin(kat) * (m(1) * fala + out)]
}

const lukier = (k: number): string => shade('#fff6e4', k)

/** Drożdżówka w papilotce: lukier spływa po bokach, a kruszonki jest więcej na jednym końcu */
function jagodzianka(p: Part): Bryla {
  const {c} = p
  const {s, l, y} = podwozie(p, '#5a4a3c', '#8c7a66')
  const n = 20
  const miekisz = '#f2dca6'
  const skorka = [shade(c.body, 1.2), shade(c.body, 1.1), c.body, shade(c.body, 0.88), shade(c.body, 0.8), c.accent, shade(miekisz, 0.9)]
  s.as({gloss: 0.22}, () => {
    for (let r = 0; r < BULKA.length - 1; r++)
      for (let i = 0; i < n; i++) {
        const kolor = shade(skorka[r]!, 0.96 + ((hash(i, r) & 7) / 7) * 0.08)
        const [a, b, d, e] = [naBulce(i, n, r), naBulce(i + 1, n, r), naBulce(i + 1, n, r + 1), naBulce(i, n, r + 1)]
        s.tri(a, b, d, kolor).tri(a, d, e, kolor)
      }
    fan(
      s,
      Array.from({length: n}, (_, i) => naBulce(i, n, BULKA.length - 1)),
      shade(c.accent, 0.8)
    )
  })
  // Papilotka w paski
  s.as({gloss: 0.2}, () => {
    const m = 40
    const at = (i: number, h: number, out: number): Vec => {
      const a = (i / m) * Math.PI * 2
      const q = (i % 2 ? 0.012 : 0) + out
      return [Math.cos(a) * (0.612 + h * 0.62 + q), y + h, -Math.sin(a) * (0.212 + h * 0.58 + q)]
    }
    for (let i = 0; i < m; i++) {
      const k = i % 4 < 2 ? '#fbf6ea' : c.accent
      const [h0, h1] = [
        [0.085, 0.1],
        [0.1, 0.1],
        [0.1, 0.085],
        [0.085, 0.085]
      ][i % 4] as [number, number]
      s.quad(at(i, 0.002, 0), at(i + 1, 0.002, 0), at(i + 1, h1, 0), at(i, h0, 0), shade(k, i % 2 ? 1 : 0.9))
      s.quad(at(i + 1, 0.002, -0.004), at(i, 0.002, -0.004), at(i, h0, -0.004), at(i + 1, h1, -0.004), '#e6dfcf')
    }
  })
  // Lukier wylany dookoła wgłębienia: spływa raz krócej, raz dłużej
  s.as({gloss: 0.9}, () => {
    const m = 36
    const dol = (j: number): number => {
      const k = ((j % m) + m) % m
      // Po dwa równe punkty: sopel ma tępy koniec
      return [2.15, 2.2, 3.5, 3.7, 2.75, 2.8, 3.65, 3.4, 1.95, 2.0, 3.55, 3.7][k % 12]!
    }
    const at = (j: number, r: number, out: number): Vec => naBulce((j / m) * n, n, r, out)
    for (let j = 0; j < m; j++) {
      s.quad(at(j, 4, 0.018), at(j + 1, 4, 0.018), at(j + 1, 5.5, 0.008), at(j, 5.5, 0.008), lukier(j % 2 ? 1 : 0.97))
      s.quad(at(j, dol(j), 0.017), at(j + 1, dol(j + 1), 0.017), at(j + 1, 4, 0.018), at(j, 4, 0.018), lukier(j % 2 ? 0.95 : 0.99))
      s.quad(at(j, dol(j) - 0.2, 0), at(j + 1, dol(j + 1) - 0.2, 0), at(j + 1, dol(j + 1), 0.017), at(j, dol(j), 0.017), lukier(0.84))
    }
  })
  // Kruszonka: garstka dookoła, a z przodu cała góra
  const okruch = (at: Vec, r: number, i: number): void =>
    void s.ico(at[0], at[1], at[2], r, [c.roof, shade(c.roof, 0.9), shade(c.body, 1.25)], {seed: i, jag: 0.22, squash: 0.8})
  for (let i = 0; i < 15; i++) {
    const h = hash(i, 61)
    const kat = (i * 0.77 - 5) * 0.16
    const r = 3.6 + ((h >>> 3) % 8) * 0.24
    okruch(naBulce((kat / (Math.PI * 2)) * n, n, r, 0.012), 0.034 + ((h & 7) / 7) * 0.018, i)
  }
  s.drobne(() => {
    for (let i = 0; i < 15; i++) {
      const h = hash(i, 62)
      const gesto = i < 9
      const kat = gesto ? (i / 9 - 0.5) * 2.1 : ((i - 9) / 6) * Math.PI * 1.3 + 1.1
      okruch(naBulce((kat / (Math.PI * 2)) * n, n, 3 + ((h >>> 3) % 9) * 0.27, 0.01), 0.02 + ((h & 7) / 7) * 0.014, i + 40)
    }
  })
  choragiewka(s, 0.55, y + 0.3, c.accent)
  wrobel(s, -0.575, y + 0.3, 0.02, 1)
  wrobel(s, l - 0.03, y, -0.19, -1)
  // Okruchy na pokładzie dla tego drugiego
  s.drobne(() => {
    for (const [x, z] of [
      [l - 0.1, -0.215],
      [l - 0.02, 0.17],
      [l - 0.05, 0.2],
      [-l + 0.02, -0.19]
    ] as const)
      okruch([x, y + 0.01, z], 0.018, Math.round(x * 100))
  })
  return s
}

/** Wykałaczka z chorągiewką wbita w lepszy koniec */
function choragiewka(s: Bryla, x: number, y: number, kolor: string): void {
  beam(s, [x, y - 0.06, 0], [x, y + 0.3, 0], 0.012, '#d9b074', 5)
  s.as({sway: 0.02}, () => {
    const [a, b] = [x - 0.235, x + 0.002]
    for (const e of [1, -1]) {
      const f = frame([0, y + 0.235, 0], [0, 0, e])
      const ksztalt: [number, number][] = [
        [b, -0.055],
        [b, 0.055],
        [a, 0.055],
        [a + 0.035, 0],
        [a, -0.055]
      ]
      const punkty = ksztalt.map(([px, py]): [number, number] => [px * f.r[0], py])
      flat(s, f, e < 0 ? punkty.reverse() : punkty, '#fff8e6', 0.004)
      s.drobne(() => {
        const g = {...f, o: [(a + b) / 2 + 0.014, y + 0.235, 0] as Vec}
        write(s, g, 'TEN', 0.062, kolor, {lift: 0.0055, bold: 1.5})
      })
    }
  })
  s.ico(x, y + 0.3, 0, 0.014, kolor)
}

/** Wróbel dziobie okruchy; `way` to strona, w którą patrzy */
function wrobel(s: Bryla, x: number, y: number, z: number, way: 1 | -1): void {
  const [braz, brzuch] = ['#8a5a34', '#e6d6bd']
  s.drobne(() => {
    for (const e of [1, -1]) beam(s, [x, y - 0.004, z + e * 0.014], [x - way * 0.006, y + 0.035, z + e * 0.012], 0.006, '#b5763a')
  })
  s.ruch('wahacz', x, y + 0.035, 0.32, () => {
    const zebra = [
      [-0.1, 0.006, 0.014, 0.072],
      [-0.045, 0.02, 0.022, 0.06],
      [0, 0.036, 0.035, 0.06],
      [0.035, 0.028, 0.028, 0.072],
      [0.05, 0, 0, 0.078]
    ] as const
    const q = zebra.map(([a, b, d, h]) => [x + way * a, b, d, y + h] as const)
    cialo(s, way > 0 ? q : q.reverse(), (_, i) => (i > 2 ? brzuch : braz), {z, n: 6})
    s.ico(x + way * 0.046, y + 0.105, z, 0.03, [braz, '#7a4a28'])
    s.cylinder(x + way * 0.046, y + 0.118, z, 0.026, 0.014, '#6d7480', {sides: 6, r2: 0.012})
    s.drobne(() => {
      beam(s, [x + way * 0.068, y + 0.1, z], [x + way * 0.1, y + 0.092, z], 0.014, '#3a3128', 4)
      for (const e of [1, -1]) {
        s.box(x + way * 0.06, y + 0.106, z + e * 0.02, 0.01, 0.01, 0.008, '#15161c')
        listek(
          s,
          [
            [x + way * 0.02, y + 0.082, z + e * 0.036],
            [x - way * 0.06, y + 0.07, z + e * 0.03],
            [x - way * 0.03, y + 0.048, z + e * 0.038]
          ],
          '#6b4426',
          '#6b4426'
        )
      }
    })
  })
}

export const JAGODY: Projekty = {
  'towarowy-lubianka': {
    model: lubianka,
    towar: s =>
      owoce(s, {...JAGODA, x: KOSZ.x, half: 0.395, z: 0.212, dno: 0.23, y: 0.445, czub: 0.07, ile: 34, r: 0.043, dolem: [0.9, 0.78]})
  },
  'towarowy-jagodzianka': {
    model: jagodzianka,
    towar: s => owoce(s, {...JAGODA, x: 0, half: 0.482, z: 0.15, dno: 0.34, y: 0.462, czub: 0.075, ile: 36, r: 0.042, dolem: [0.95, 0.95]})
  }
}
