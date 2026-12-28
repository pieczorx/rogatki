import {shade, type Vec} from '../kit.ts'
import {type Auto, CHROM, DARK, MY, MZ, PLASTIK, type Projekt} from './nadwozie.ts'
import {kratka} from './swojskie.ts'
import {bloto, ciezarowka, furgon, kogut, napis, pysk, tafla} from './uzytkowe.ts'

// Traktory, walce, limuzyny i cała reszta, której nikt nie bierze na zakupy, a każdy by chciał.

type Ciecie = readonly [f: number, srodek: number, wysokosc: number, szerokosc: number]

/** Obły kadłub z przekrojów wzdłuż auta; wysokość i szerokość to połówki, wszystko w metrach */
function kadlub(a: Auto, cuts: readonly Ciecie[], color: string | readonly string[], sides = [10, 7, 5][a.detal]!): void {
  const {s} = a
  const at = ([f, y, h, w]: Ciecie, i: number): Vec => {
    const t = (i / sides) * Math.PI * 2 + 0.3
    return [a.x(f), (y + Math.sin(t) * h) * MY, Math.cos(t) * w * MZ]
  }
  const paint = (k: number): string => (typeof color === 'string' ? color : color[k % color.length]!)
  a.look({gloss: 0.5}, () => {
    for (let k = 1; k < cuts.length; k++)
      for (let i = 0; i < sides; i++)
        s.quad(at(cuts[k - 1]!, i), at(cuts[k]!, i), at(cuts[k]!, i + 1), at(cuts[k - 1]!, i + 1), paint(k - 1))
    const [back, front] = [cuts[0]!, cuts.at(-1)!]
    for (let i = 0; i < sides; i++) {
      s.tri([a.x(back[0]), back[1] * MY, 0], at(back, i), at(back, i + 1), paint(0))
      s.tri([a.x(front[0]), front[1] * MY, 0], at(front, i + 1), at(front, i), paint(cuts.length - 2))
    }
  })
}

/** Daszek na czterech patykach: dół i góra każdego w ułamkach długości i metrach */
const daszek = (a: Auto, f0: number, f1: number, y0: number, y1: number, z: number, color: string): void => {
  a.srednie(() => {
    for (const f of [f0, f1]) a.box(f, y0, z, 0.06, y1 - y0, 0.06, DARK, {para: true})
  })
  const f = (f0 + f1) / 2
  a.bevel(f, y1, 0, (f1 - f0) * a.k.long + 0.3, 0.1, z * 2 + 0.24, color, 0.04, shade(color, 1.12))
}

/** Kółko kierownicy na drążku */
const kierownica = (a: Auto, f: number, y: number, z = 0): void => {
  a.srednie(() => {
    a.box(f, y - 0.3, z, 0.05, 0.34, 0.05, DARK)
    a.walec(f - 0.02 / a.k.long, y + 0.06, z, 0.17, 0.04, DARK, {along: 'x', cap: PLASTIK, sides: 8})
  })
}

const fotel = (a: Auto, f: number, y: number, z = 0, w = 0.5): void => {
  a.box(f, y, z, 0.46, 0.12, w, '#2b2630')
  a.srednie(() => a.box(f - 0.22 / a.k.long, y + 0.08, z, 0.12, 0.46, w, '#2b2630', {taper: 0.9}))
}

const ogien = (a: Auto, f0: number, y: number, h: number): void => {
  a.srednie(() => {
    for (const [i, c] of (['#ffb52e', '#f0642a'] as const).entries()) {
      const k = 1 - i * 0.34
      a.pas(f0 - 0.2 * k, f0, y - (h * k) / 2, y + (h * k) / 2, c, {lift: 0.02 + i * 0.012})
      for (const [dy, l] of [
        [0.3, 0.1],
        [-0.3, 0.07]
      ] as const)
        a.pas(f0 - 0.2 * k - l * k, f0 - 0.2 * k, y + dy * h * k - 0.03, y + dy * h * k + 0.03, c, {lift: 0.02 + i * 0.012})
    }
  })
}

export const ROBOCZE: Record<string, Projekt> = {
  wanna: {
    k: {
      glowa: 0.4,
      long: 2.45,
      wide: 1.24,
      axles: [0.2, 0.8],
      wheel: 0.22,
      tyre: 0.14,
      felga: {wzor: 'gwiazda', color: '#e4e8ec'},
      low: 0.28,
      crease: 0.62,
      deck: [
        [0, 0.98],
        [0.1, 0.88],
        [0.5, 0.82],
        [0.9, 0.86],
        [1, 0.94]
      ],
      plan: [
        [0, 0.62],
        [0.05, 0.86],
        [0.16, 1],
        [0.84, 1],
        [0.95, 0.86],
        [1, 0.62]
      ],
      flank: [0.7, 0.93, 1, 0.97],
      lip: 0.05,
      nose: [0.3, 0.14, 0.03, 0],
      tail: [0.3, 0.14, 0.03, 0],
      pit: [0.08, 0.92, 0.72, '#9fe0f4'],
      arches: false
    },
    detale: a => {
      const {s} = a
      // Piana po brzegi i kaczka, która zna drogę
      a.look({gloss: 0.2}, () => {
        const n = a.detal === 2 ? 3 : 9
        for (let i = 0; i < n; i++) {
          const [f, z] = [0.17 + ((i * 0.37) % 0.66), ((i * 0.53) % 0.8) - 0.4]
          s.ico(a.x(f), 0.76 * MY, z * MZ, (0.1 + (i % 3) * 0.035) * MZ, i % 2 ? '#ffffff' : '#eaf7fb', {seed: i})
        }
      })
      a.srednie(() => {
        a.look({gloss: 0.7}, () => {
          s.ico(a.x(0.72), 0.86 * MY, 0.3 * MZ, 0.12 * MZ, '#ffcf2e', {seed: 4})
          s.ico(a.x(0.76), 1.02 * MY, 0.3 * MZ, 0.08 * MZ, '#ffd84a', {seed: 5})
          a.box(0.81, 0.99, 0.3, 0.09, 0.04, 0.08, '#f0862a')
        })
        // Prysznic zamiast dachu
        s.as({gloss: 0.9, season: 'czysty'}, q =>
          q.tube(
            [
              [a.x(0.95), 0.92 * MY, 0],
              [a.x(0.97), 1.55 * MY, 0],
              [a.x(0.9), 1.78 * MY, 0],
              [a.x(0.7), 1.74 * MY, 0]
            ],
            0.0052,
            CHROM,
            {sides: 5}
          )
        )
      })
      a.box(0.68, 1.62, 0, 0.3, 0.09, 0.32, CHROM, {taper: 0.4, gloss: 0.9})
      a.srednie(() => {
        for (const m of [0.2, -0.2]) a.walec(0.93, 1.0, m, 0.07, 0.1, m > 0 ? '#d8322a' : '#3f7fb5', {along: 'x', cap: CHROM})
        a.box(0.88, 0.94, 0, 0.22, 0.07, 0.09, CHROM, {gloss: 0.9})
      })
      a.lampa(1, 0.66, 0.24, 0.15, 0.13, {okragla: true, ramka: CHROM, out: 0.08})
      a.lampa(-1, 0.64, 0.24, 0.12, 0.1, {out: 0.06})
      a.tablice(0.5, {out: 0.1, przod: false})
      // Szczotka na długim kiju i mydło w podróży
      a.srednie(() => {
        a.box(0.3, 0.86, -0.56, 0.9, 0.035, 0.035, '#c98f4e')
        a.box(0.13, 0.84, -0.56, 0.2, 0.09, 0.11, '#efe0c0')
        a.box(0.5, 0.82, 0.56, 0.2, 0.06, 0.12, '#f4a9bd')
      })
      for (const f of [0.2, 0.8]) a.box(f, 0.2, 0.5, 0.16, 0.16, 0.12, '#e0b84a', {para: true, taper: 0.6, gloss: 0.8})
    }
  },

  widlak: {
    k: {
      dach: 1.98,
      glowa: 0.4,
      long: 2.3,
      wide: 1.16,
      axles: [0.17, 0.82],
      wheel: 0.27,
      tyre: 0.2,
      felga: {wzor: 'dziury', color: '#e9edf0'},
      low: 0.2,
      crease: 0.6,
      deck: [
        [0, 1.08],
        [0.06, 1.16],
        [0.34, 1.12],
        [0.36, 0.86],
        [0.62, 0.8],
        [0.64, 0.52],
        [0.8, 0.52],
        [0.82, 0.98],
        [1, 0.86]
      ],
      plan: [
        [0, 0.82],
        [0.1, 1],
        [1, 1]
      ],
      paint: (_s, f, c) => (f < 0.14 ? '#2f323b' : c)
    },
    detale: a => {
      fotel(a, 0.44, 0.86, 0, 0.5)
      kierownica(a, 0.76, 1.14)
      daszek(a, 0.14, 0.88, 1.0, 2.0, 0.48, '#2f323b')
      a.drobne(() => {
        for (let i = 0; i < 4; i++) a.box(0.26 + i * 0.17, 2.1, 0, 0.05, 0.04, 1.0, a.color)
      })
      // Maszt, widły i paleta, której nikt nie zamawiał
      for (const z of [0.3]) a.box(1.03, 0.12, z, 0.1, 2.2, 0.1, '#3a3d46', {para: true})
      a.srednie(() => {
        a.box(1.03, 2.2, 0, 0.09, 0.09, 0.7, '#3a3d46')
        a.box(1.03, 0.9, 0, 0.07, 0.07, 0.6, CHROM)
        a.walec(1.03, 1.2, 0, 0.05, 0.05, CHROM)
        a.box(1.07, 0.34, 0, 0.06, 0.5, 0.8, '#4a4d57')
        for (const y of [0.42, 0.62]) a.drobne(() => a.box(1.085, y, 0, 0.06, 0.05, 0.84, a.color))
      })
      a.box(1.27, 0.3, 0.24, 0.92, 0.05, 0.12, '#8b94a1', {para: true, gloss: 0.8})
      a.srednie(() => {
        for (const z of [-0.36, 0, 0.36]) a.box(1.28, 0.35, z, 0.8, 0.09, 0.12, '#c99a5c', {gloss: 0})
        a.box(1.28, 0.44, 0, 0.82, 0.04, 0.96, '#b98a4e', {gloss: 0})
      })
      a.box(1.28, 0.48, 0.02, 0.62, 0.6, 0.78, '#d0a468', {gloss: 0})
      a.srednie(() => {
        a.box(1.28, 0.482, 0.02, 0.12, 0.604, 0.79, '#e9d8a8', {gloss: 0.3})
        a.box(1.28, 1.08, 0.1, 0.4, 0.26, 0.4, '#b98a4e', {gloss: 0})
      })
      napis(a, 1.28, 0.78, 0.42, 'SZKŁO', 0.16, '#c4392c', 0.5)
      a.lampa(1, 0.66, 0.44, 0.14, 0.12, {okragla: true, out: 0.05})
      a.lampa(-1, 0.74, 0.42, 0.12, 0.12)
      a.srednie(() => {
        a.box(-0.004, 0.5, 0, 0.06, 0.12, 0.96, '#f0bf2a')
        for (const z of [-0.36, -0.12, 0.12, 0.36]) a.box(-0.008, 0.5, z, 0.06, 0.12, 0.1, DARK)
      })
      a.box(0.5, 2.1, 0, 0.16, 0.14, 0.16, '#ffa02a', {neon: 0.8, taper: 0.8})
      a.walec(0.16, 1.24, 0, 0.17, 0.72, '#cfd4da', {along: 'z', cap: '#aeb6c2'})
    }
  },

  ciagnik: {
    k: {
      glowa: 0.3,
      long: 3.3,
      wide: 0.98,
      axles: [0.235, 0.85],
      wheel: 0.42,
      tyre: 0.24,
      felga: {wzor: 'dziury', color: '#f0c23a'},
      kola: [
        {r: 0.76, z: 1.02},
        {r: 0.42, z: 0.8}
      ],
      arches: false,
      low: 0.52,
      crease: 0.9,
      deck: [
        [0, 1.02],
        [0.46, 1.02],
        [0.47, 1.44, 0.05],
        [0.96, 1.38, 0.05],
        [1, 1.3, 0.03]
      ],
      plan: [
        [0, 0.86],
        [0.46, 0.86],
        [0.47, 0.74],
        [1, 0.66]
      ],
      cab: [
        [0.09, 1.04],
        [0.1, 2.16],
        [0.13, 2.26],
        [0.42, 2.26],
        [0.45, 2.16],
        [0.47, 1.04]
      ],
      cabWide: [1.06, 0.98],
      frame: [0.1, 0.06],
      posts: [0.24],
      roof: '#f1ead6',
      paint: (s, f, c) => (f < 0.46 || s === 0 ? '#3a3d46' : c)
    },
    detale: a => {
      const c = a.color
      // Błotniki nad wielkimi kołami: na nich jeździ cała rodzina
      a.bevel(0.235, 1.5, 0.78, 1.1, 0.08, 0.46, c, 0.03, shade(c, 1.1))
      a.bevel(0.235, 1.5, -0.78, 1.1, 0.08, 0.46, c, 0.03, shade(c, 1.1))
      a.srednie(() => {
        for (const [f, y] of [
          [0.05, 1.22],
          [0.42, 1.22]
        ] as const)
          a.box(f, y, 0.78, 0.1, 0.34, 0.44, c, {para: true})
      })
      kratka(a, 1, 0.72, 0.6, 0.56, DARK, CHROM, 5, 0.03)
      a.lampa(1, 1.02, 0.34, 0.2, 0.18, {okragla: true, ramka: CHROM, out: 0.1, deep: 0.2})
      a.srednie(() => {
        for (const f of [0.55, 0.62, 0.69, 0.76]) a.box(f, 0.98, 0.37, 0.1, 0.26, 0.03, DARK, {para: true})
        // Komin z klapką, która klaszcze
        a.s.as({gloss: 0.7, season: 'czysty'}, q =>
          q.cylinder(a.x(0.7), 1.46 * MY, 0.16 * MZ, 0.0068, 0.62 * MY, '#3a3d46', {sides: a.detal ? 5 : 8, top: '#15161a'})
        )
        a.box(0.715, 2.1, 0.16, 0.16, 0.03, 0.12, '#5d6674')
        a.box(0.85, 0.5, 0, 0.16, 0.12, 1.5, '#3a3d46')
        a.box(0.235, 0.7, 0, 0.24, 0.24, 1.7, '#3a3d46')
        // Zaczep z łańcuchem i kanister na wszelki wypadek
        a.box(-0.03, 0.62, 0, 0.3, 0.08, 0.34, '#5d6674')
        a.box(-0.02, 1.1, 0.34, 0.16, 0.34, 0.26, '#3f7a3a')
        a.box(0.12, 2.27, 0.3, 0.14, 0.1, 0.14, '#fff4d0', {para: true, neon: 0.5})
      })
      a.lampa(-1, 1.12, 0.4, 0.12, 0.1, {out: 0.05})
      a.tablice(0.82, {out: 0.06, przod: false})
      a.box(0.4, 2.27, 0, 0.18, 0.14, 0.18, '#ffa02a', {neon: 0.8, taper: 0.8})
      napis(a, 0.72, 1.3, 0.38, 'CIAPEK', 0.12, '#f7f1e2', 1.2)
    }
  },

  walec: {
    k: {
      dach: 2.34,
      glowa: 0.42,
      long: 3.7,
      wide: 1.5,
      axles: [0.18, 0.84],
      wheel: 0.6,
      tyre: 0.22,
      felga: {wzor: 'dekiel', color: '#8b94a1', opona: '#aeb6c2'},
      kola: [
        {r: 0.6, z: 0.96},
        {r: 0.6, z: 0.96}
      ],
      arches: false,
      low: 0.62,
      crease: 0.95,
      deck: [
        [0, 1.36],
        [0.02, 1.42],
        [0.34, 1.42],
        [0.35, 1.08],
        [0.58, 1.08],
        [0.6, 1.36],
        [0.97, 1.3],
        [1, 1.2]
      ],
      plan: [
        [0, 0.86],
        [0.05, 1],
        [0.95, 1],
        [1, 0.86]
      ]
    },
    detale: a => {
      // Dwa bębny: co wjedzie pod spód, zostaje na płasko
      const steel = '#aeb6c2'
      for (const f of [0.18, 0.84]) a.walec(f, 0.6, 0, 0.6, 1.66, steel, {along: 'z', cap: '#8b94a1', sides: [16, 10, 6][a.detal]!})
      a.srednie(() => {
        for (const f of [0.18, 0.84]) {
          a.box(f, 0.55, 0.99, 0.2, 0.62, 0.05, DARK, {para: true})
          a.box(f, 1.1, 0.9, 0.24, 0.1, 0.22, DARK, {para: true})
        }
      })
      fotel(a, 0.4, 1.08, 0, 0.6)
      kierownica(a, 0.56, 1.5)
      daszek(a, 0.3, 0.62, 1.34, 2.36, 0.66, a.color)
      a.box(0.46, 2.46, 0, 0.18, 0.14, 0.18, '#ffa02a', {neon: 0.8, taper: 0.8})
      a.srednie(() => {
        for (const z of [-0.6, -0.36, -0.12, 0.12, 0.36, 0.6])
          a.naklejka(1, 0.86, z, 0.13, 0.2, z % 0.48 > 0 ? DARK : '#f0bf2a', {lift: 0.04})
        a.pas(0.02, 0.34, 1.02, 1.12, DARK)
        a.pas(0.6, 0.98, 1.02, 1.12, DARK)
        for (const f of [0.1, 0.16, 0.22]) a.box(f, 1.14, 0.735, 0.1, 0.16, 0.03, DARK, {para: true})
        a.s.as({gloss: 0.7, season: 'czysty'}, q =>
          q.cylinder(a.x(0.12), 1.44 * MY, 0.4 * MZ, 0.006, 0.4 * MY, '#3a3d46', {sides: 6, top: '#15161a'})
        )
      })
      a.lampa(1, 1.12, 0.5, 0.18, 0.12, {out: 0.05})
      a.lampa(-1, 1.16, 0.5, 0.14, 0.1)
      napis(a, 0.79, 1.18, 0.77, 'ROMEK', 0.14, '#2e3038', 1)
      // Płaska kaczka na przednim zderzaku. Przepraszamy.
      a.srednie(() => a.box(0.72, 1.36, 0.3, 0.3, 0.03, 0.24, '#ffcf2e'))
      a.tablice(0.9, {out: 0.06, przod: false})
    }
  },

  koparka: {
    k: {
      glowa: 0.52,
      budka: true,
      long: 3.1,
      wide: 1.86,
      axles: [0.14, 0.5, 0.86],
      wheel: 0.33,
      tyre: 0.3,
      felga: {wzor: 'dziury', color: '#5d6674'},
      arches: false,
      low: 0.5,
      crease: 0.7,
      deck: [
        [0, 0.78],
        [1, 0.78]
      ],
      plan: [
        [0, 0.6],
        [1, 0.6]
      ],
      kola: [
        {r: 0.33, z: 0.98},
        {r: 0.33, z: 0.98},
        {r: 0.33, z: 0.98}
      ],
      paint: () => '#3a3d46'
    },
    detale: a => {
      const c = a.color
      // Gąsienice wokół kół
      const belt = '#2b2d35'
      a.box(0.5, 0.62, 0.78, 2.3, 0.09, 0.42, belt, {para: true, gloss: 0.1})
      a.srednie(() => {
        a.box(0.5, 0.01, 0.78, 2.3, 0.07, 0.42, belt, {para: true, gloss: 0.1})
        for (const f of [0.045, 0.955]) a.box(f, 0.17, 0.78, 0.1, 0.36, 0.42, belt, {para: true, gloss: 0.1})
      })
      a.drobne(() => {
        for (let i = 0; i < 9; i++) a.box(0.14 + i * 0.09, 0.7, 0.78, 0.08, 0.04, 0.44, '#4a4d57', {para: true, gloss: 0.1})
      })
      // Obrotnica, przeciwwaga i kabina
      a.box(0.5, 0.78, 0, 0.9, 0.16, 0.9, DARK)
      a.bevel(0.26, 0.94, 0, 1.5, 0.86, 1.72, c, 0.12, shade(c, 1.1))
      a.bevel(0.03, 0.9, 0, 0.5, 0.8, 1.66, '#3a3d46', 0.14)
      a.box(0.6, 0.94, 0, 0.8, 0.22, 1.7, c)
      a.bevel(0.6, 1.16, -0.44, 0.9, 1.34, 0.8, c, 0.08, shade(c, 1.12))
      a.look({gloss: 0.95}, () => {
        a.box(0.6, 1.42, -0.44, 0.92, 0.88, 0.62, '#6d9cb3', {gloss: 0.95})
        a.box(0.6, 1.42, -0.44, 0.7, 0.88, 0.82, '#3f5c70', {gloss: 0.95})
      })
      a.srednie(() => {
        for (const y of [1.15, 1.32, 1.49]) a.box(0.2, y, 0.865, 0.8, 0.06, 0.03, DARK, {para: true})
        a.s.as({gloss: 0.7, season: 'czysty'}, q =>
          q.cylinder(a.x(0.16), 1.8 * MY, 0.4 * MZ, 0.0062, 0.4 * MY, '#3a3d46', {sides: 6, top: '#15161a'})
        )
      })
      a.box(0.6, 2.5, -0.44, 0.18, 0.13, 0.18, '#ffa02a', {neon: 0.8, taper: 0.8})
      // Ramię złożone jak u kogoś, kto czeka na przerwę
      const belka = (p: Vec, q: Vec, w: number, h: number, color: string): void => {
        const d: Vec = [q[0] - p[0], q[1] - p[1], 0]
        const l = Math.hypot(d[0], d[1])
        const n: Vec = [(-d[1] / l) * h, (d[0] / l) * h, 0]
        const v = (o: Vec, k: number, z: number): Vec => [o[0] + n[0] * k, o[1] + n[1] * k, z]
        a.look({gloss: 0.5}, () => {
          a.both(v(p, -1, w), v(q, -1, w), v(q, 1, w), v(p, 1, w), color)
          a.s.quad(v(p, 1, w), v(q, 1, w), v(q, 1, -w), v(p, 1, -w), shade(color, 1.1))
          a.s.quad(v(p, -1, -w), v(q, -1, -w), v(q, -1, w), v(p, -1, w), shade(color, 0.7))
          a.s.quad(v(q, -1, w), v(q, -1, -w), v(q, 1, -w), v(q, 1, w), color)
          a.s.quad(v(p, -1, -w), v(p, -1, w), v(p, 1, w), v(p, 1, -w), color)
        })
      }
      const at = (f: number, y: number): Vec => [a.x(f), y * MY, 0]
      belka(at(0.72, 1.1), at(1.02, 2.5), 0.1 * MZ, 0.014, c)
      belka(at(1.0, 2.52), at(1.36, 2.1), 0.1 * MZ, 0.013, c)
      belka(at(1.34, 2.2), at(1.36, 0.95), 0.085 * MZ, 0.012, shade(c, 0.92))
      a.srednie(() => {
        belka(at(0.82, 1.1), at(1.1, 2.2), 0.04 * MZ, 0.004, CHROM)
        belka(at(1.12, 2.62), at(1.34, 2.36), 0.04 * MZ, 0.004, CHROM)
      })
      a.box(1.31, 0.5, 0, 0.5, 0.5, 0.7, '#4a4d57', {taper: 0.86})
      a.srednie(() => {
        for (const z of [-0.26, -0.09, 0.09, 0.26]) a.box(1.24, 0.4, z, 0.1, 0.14, 0.08, CHROM, {taper: 0.6})
      })
      a.lampa(1, 0.6, 0.3, 0.12, 0.1, {out: 0.05})
      a.lampa(-1, 0.6, 0.3, 0.12, 0.1, {out: 0.05})
      napis(a, 0.25, 1.62, 0.87, 'MIETEK', 0.16, '#2e3038', 1)
    }
  },

  buggy: {
    k: {
      dach: 1.55,
      glowa: 0.42,
      long: 3.3,
      wide: 1.36,
      axles: [0.19, 0.83],
      wheel: 0.33,
      tyre: 0.24,
      felga: {wzor: 'szprychy', color: '#f4f4ef'},
      kola: [
        {r: 0.42, z: 0.94},
        {r: 0.34, z: 0.86}
      ],
      arches: false,
      low: 0.3,
      crease: 0.5,
      deck: [
        [0, 0.74],
        [0.24, 0.86],
        [0.3, 0.74],
        [0.6, 0.72],
        [0.7, 0.86, 0.04],
        [0.94, 0.66, 0.06],
        [1, 0.5, 0.03]
      ],
      plan: [
        [0, 0.6],
        [0.24, 0.84],
        [0.3, 1],
        [0.62, 1],
        [0.74, 0.8],
        [1, 0.52]
      ],
      pit: [0.3, 0.68, 0.36, '#3a3d46']
    },
    detale: a => {
      for (const z of [0.3, -0.3]) fotel(a, 0.42, 0.4, z, 0.42)
      kierownica(a, 0.62, 0.92, -0.3)
      // Klatka z rurek i bateria lamp na dachu
      a.srednie(() => {
        const rura = (p: Vec, q: Vec): void =>
          void a.s.tube(
            [
              [a.x(p[0]), p[1] * MY, p[2] * MZ],
              [a.x(q[0]), q[1] * MY, q[2] * MZ]
            ],
            0.0056,
            a.color,
            {sides: a.detal ? 3 : 5, caps: false}
          )
        for (const m of [1, -1]) {
          rura([0.28, 0.8, 0.58 * m], [0.34, 1.52, 0.5 * m])
          rura([0.34, 1.52, 0.5 * m], [0.56, 1.5, 0.5 * m])
          rura([0.56, 1.5, 0.5 * m], [0.72, 0.84, 0.46 * m])
          rura([0.34, 1.5, 0.5 * m], [0.08, 0.76, 0.3 * m])
          rura([0.3, 0.6, 0.66 * m], [0.68, 0.6, 0.6 * m])
        }
        rura([0.34, 1.52, -0.5], [0.34, 1.52, 0.5])
        rura([0.56, 1.5, -0.5], [0.56, 1.5, 0.5])
        for (const f of [0.19, 0.83]) a.box(f, 0.36, 0, 0.12, 0.08, 1.4, '#4a4d57')
      })
      for (const z of [0.14, 0.38]) a.box(0.57, 1.54, z, 0.1, 0.14, 0.17, '#fff4d0', {para: true, neon: 0.7})
      a.lampa(1, 0.42, 0.32, 0.2, 0.18, {okragla: true, ramka: CHROM, out: 0.08})
      a.lampa(-1, 0.5, 0.3, 0.12, 0.1)
      // Silnik na wierzchu, deska na plecach
      a.bevel(0.1, 0.72, 0, 0.6, 0.3, 0.62, '#5d6674', 0.06)
      a.srednie(() => {
        for (const m of [1, -1]) a.walec(0.02, 0.66, 0.24 * m, 0.06, 0.5, CHROM, {cap: '#15161a'})
        a.walec(0.1, 1.1, 0, 0.16, 0.14, CHROM, {along: 'z', cap: '#c4392c'})
      })
      a.box(0.42, 1.6, -0.1, 1.9, 0.05, 0.36, '#f4d35e', {taper: 0.9, taperZ: 0.6})
      a.srednie(() => a.box(0.42, 1.606, -0.1, 1.7, 0.05, 0.08, '#2f9aa0', {taper: 0.9}))
      a.tablice(0.5, {out: 0.1, przod: false})
      a.zderzaki('#4a4d57', 0.32, 0.08, {out: 0.1, tyl: false})
      // Chorągiewka, żeby było go widać zza wydmy
      a.srednie(() => {
        a.box(0.06, 0.9, -0.34, 0.02, 0.98, 0.02, DARK)
        a.box(-0.01, 1.7, -0.34, 0.36, 0.17, 0.02, '#f0642a')
      })
    }
  },

  bananowoz: {
    k: {
      glowa: 0.46,
      czubek: 1.16,
      long: 3.7,
      wide: 1.3,
      axles: [0.24, 0.76],
      wheel: 0.28,
      tyre: 0.18,
      felga: {wzor: 'kolpak', color: '#6f9c3c'},
      arches: false,
      low: 0.26,
      crease: 0.36,
      deck: [
        [0, 0.42],
        [1, 0.42]
      ],
      plan: [
        [0, 0.4],
        [0.2, 0.86],
        [0.8, 0.86],
        [1, 0.4]
      ],
      paint: () => '#4a4d57',
      kola: [
        {r: 0.28, z: 0.66},
        {r: 0.28, z: 0.66}
      ]
    },
    detale: a => {
      const c = a.color
      const tip = '#5b4226'
      // Jeden banan, zero emisji, dużo potasu
      kadlub(
        a,
        [
          [-0.03, 1.56, 0.06, 0.07],
          [0.03, 1.42, 0.12, 0.13],
          [0.12, 1.12, 0.3, 0.36],
          [0.25, 0.84, 0.42, 0.52],
          [0.4, 0.72, 0.42, 0.58],
          [0.58, 0.7, 0.42, 0.58],
          [0.75, 0.82, 0.4, 0.52],
          [0.88, 1.08, 0.3, 0.36],
          [0.97, 1.36, 0.14, 0.16],
          [1.02, 1.52, 0.07, 0.08]
        ],
        [tip, c, c, c, c, c, c, c, tip]
      )
      a.srednie(() => {
        // Kokpit wycięty w skórce i szybka
        a.box(0.46, 1.06, 0, 0.8, 0.09, 0.66, '#3a2f2a')
        for (const z of [0.42]) a.box(0.46, 1.08, z, 0.9, 0.09, 0.08, shade(c, 1.12), {para: true})
        a.box(0.33, 1.08, 0, 0.1, 0.44, 0.56, '#8a4f2a', {taper: 0.9})
        a.box(0.585, 1.1, 0, 0.04, 0.26, 0.6, '#a9dcee', {gloss: 0.95, taperZ: 0.8})
        // Plamki dojrzałości i naklejka
        for (const [f, y, z, l] of [
          [0.24, 0.9, 0.53, 0.26],
          [0.36, 0.66, 0.6, 0.18],
          [0.7, 0.88, 0.56, 0.2],
          [0.62, 0.62, 0.6, 0.12]
        ] as const)
          a.box(f, y, z, l, 0.06, 0.03, tip, {para: true, gloss: 0.2})
        a.walec(0.5, 0.86, 0.575, 0.16, 0.05, '#2f6fb5', {along: 'z', cap: '#3f8fd0', para: true, sides: 10})
      })
      napis(a, 0.5, 0.86, 0.612, 'BIO', 0.12, '#ffffff', 0.24)
      kierownica(a, 0.55, 1.18, -0.24)
      a.lampa(1, 0.32, 0.12, 0.12, 0.08, {out: 0.02})
      a.box(0.93, 0.86, 0.26, 0.12, 0.16, 0.16, '#fff4d0', {para: true, neon: 0.7})
      a.box(0.1, 0.8, 0.28, 0.08, 0.12, 0.12, '#e2352b', {para: true, neon: 0.5})
      // Mała małpka na bagażniku pilnuje kierunkowskazów
      a.srednie(() => {
        a.look({}, () => {
          a.s.ico(a.x(0.17), 1.52 * MY, 0, 0.13 * MZ, '#8a5a34', {seed: 2})
          a.s.ico(a.x(0.18), 1.76 * MY, 0, 0.11 * MZ, '#8a5a34', {seed: 3})
          a.s.ico(a.x(0.2), 1.74 * MY, 0, 0.075 * MZ, '#e0b48a', {seed: 5})
        })
        for (const m of [0.12]) a.walec(0.18, 1.79, m, 0.05, 0.03, '#e0b48a', {para: true, sides: 6})
      })
      a.tablice(0.3, {out: 0.06, przod: false})
    }
  },

  hotrod: {
    k: {
      long: 4.3,
      wide: 1.44,
      axles: [0.17, 0.87],
      wheel: 0.33,
      tyre: 0.22,
      felga: {wzor: 'szprychy', color: '#e4e8ec', bialy: true},
      kola: [
        {r: 0.44, z: 0.98},
        {r: 0.33, z: 0.88}
      ],
      arches: false,
      low: 0.3,
      crease: 0.62,
      deck: [
        [0, 0.8],
        [0.06, 1.0, 0.02],
        [0.52, 1.02, 0.02],
        [0.54, 0.62],
        [0.8, 0.6],
        [0.82, 1.02],
        [0.93, 1.0],
        [0.94, 0.5],
        [1, 0.46]
      ],
      plan: [
        [0, 0.8],
        [0.08, 1],
        [0.5, 1],
        [0.54, 0.62],
        [0.8, 0.52],
        [0.94, 0.52],
        [1, 0.4]
      ],
      cab: [
        [0.09, 0.98],
        [0.13, 1.46],
        [0.19, 1.56],
        [0.44, 1.56],
        [0.48, 1.48],
        [0.51, 0.99]
      ],
      posts: [0.27],
      frame: [0.14, 0.05],
      cabWide: [0.92, 0.82]
    },
    detale: a => {
      // V8 bez maski, bo maska tylko by tłumiła
      a.bevel(0.67, 0.58, 0, 0.9, 0.34, 0.5, '#5d6674', 0.05)
      a.srednie(() => {
        for (const m of [1, -1])
          for (let i = 0; i < 4; i++)
            a.s.tube(
              [
                [a.x(0.6 + i * 0.05), 0.8 * MY, m * 0.26 * MZ],
                [a.x(0.59 + i * 0.05), 0.76 * MY, m * 0.46 * MZ],
                [a.x(0.55 + i * 0.04), 0.5 * MY, m * 0.56 * MZ]
              ],
              0.0048,
              '#e4e8ec',
              {sides: a.detal ? 3 : 5}
            )
        for (const m of [1, -1]) a.walec(0.44, 0.4, 0.8 * m, 0.07, 1.2, CHROM, {cap: '#15161a'})
        for (const f of [0.17, 0.87]) a.box(f, 0.32, 0, 0.1, 0.08, 1.5, CHROM)
      })
      a.box(0.67, 0.92, 0, 0.6, 0.1, 0.34, CHROM, {gloss: 0.9})
      a.walec(0.67, 1.12, 0, 0.17, 0.2, '#c4392c', {along: 'z', cap: CHROM, sides: 8})
      a.srednie(() => a.box(0.67, 1.2, 0, 0.42, 0.12, 0.2, '#e4e8ec', {taper: 0.7, gloss: 0.9}))
      kratka(a, 1, 0.5, 0.01, 0.01, DARK, CHROM, 1)
      a.srednie(() => {
        a.box(0.938, 0.5, 0, 0.05, 0.5, 0.6, CHROM, {gloss: 0.9})
        a.box(0.944, 0.54, 0, 0.05, 0.42, 0.48, DARK)
      })
      a.box(0.93, 0.7, 0.5, 0.16, 0.2, 0.2, '#fff4d0', {para: true, neon: 0.7})
      a.lampa(-1, 0.66, 0.44, 0.13, 0.13, {okragla: true, ramka: CHROM, out: 0.05})
      ogien(a, 0.5, 0.78, 0.34)
      a.drzwi([0.2, 0.46], [0.25])
      a.tablice(0.44, {out: 0.1, przod: false})
      // Kostki pod lusterkiem widać nawet z drugiego pasa
      a.drobne(() => {
        for (const z of [0.05, -0.08]) a.box(0.455, 1.2, z, 0.1, 0.09, 0.1, '#f7f5ee')
      })
    }
  },

  monster: {
    k: {
      long: 4.5,
      wide: 1.68,
      axles: [0.16, 0.84],
      wheel: 0.8,
      tyre: 0.5,
      felga: {wzor: 'gwiazda', color: '#f0c23a'},
      kola: [
        {r: 0.8, z: 1.33},
        {r: 0.8, z: 1.33}
      ],
      arches: false,
      low: 1.24,
      crease: 1.6,
      deck: [
        [0, 1.78, 0.02],
        [0.03, 1.94, 0.02],
        [0.7, 1.92, 0.03],
        [0.95, 1.8, 0.05],
        [1, 1.62, 0.03]
      ],
      cab: [
        [0.02, 1.9],
        [0.08, 2.44],
        [0.14, 2.52],
        [0.46, 2.52],
        [0.53, 2.44],
        [0.71, 1.9]
      ],
      posts: [0.22, 0.4],
      cabWide: [0.88, 0.74]
    },
    detale: a => {
      // Rodzinne kombi po rozmowie z ambitnym sąsiadem
      a.srednie(() => {
        for (const f of [0.16, 0.84]) {
          a.walec(f, 0.8, 0, 0.13, 1.9, '#c9ced6', {along: 'z'})
          a.box(f, 0.66, 0, 0.36, 0.32, 0.4, '#3a3d46')
          for (const [df, z] of [
            [0.04, 0.6],
            [-0.04, 0.6]
          ] as const)
            a.box(f + df, 0.86, z, 0.1, 0.5, 0.1, df > 0 ? '#f0c23a' : '#c4392c', {para: true, gloss: 0.8})
        }
        a.box(0.5, 1.1, 0.5, 3.6, 0.14, 0.14, '#3a3d46', {para: true})
        for (const m of [1, -1])
          a.s.tube(
            [
              [a.x(0.2), 0.84 * MY, m * 0.4 * MZ],
              [a.x(0.5), 1.12 * MY, m * 0.3 * MZ],
              [a.x(0.8), 0.84 * MY, m * 0.4 * MZ]
            ],
            0.0066,
            '#c9ced6',
            {sides: 4}
          )
      })
      kratka(a, 1, 1.42, 0.9, 0.2, DARK, CHROM, 3)
      a.lampa(1, 1.46, 0.64, 0.3, 0.16, {deep: 0.3})
      a.lampa(-1, 1.5, 0.64, 0.24, 0.24)
      a.zderzaki('#2e3038', 1.24, 0.2, {out: 0.1})
      a.tablice(1.28, {out: 0.13, tyl: 1.6})
      ogien(a, 0.86, 1.6, 0.4)
      a.drzwi([0.23, 0.42, 0.68], [0.28, 0.48])
      a.lusterka(0.67, 1.98)
      napis(a, 0.36, 1.66, 0.86, 'TEDEIK', 0.22, '#f7f1e2', 1.3)
      for (const z of [0.18, 0.48]) a.box(0.44, 2.54, z, 0.12, 0.17, 0.2, '#fff4d0', {para: true, neon: 0.75})
      a.srednie(() => a.box(0.43, 2.52, 0, 0.1, 0.05, 1.3, DARK))
    }
  },

  foodtruck: {
    k: furgon(5.2, {
      cab: [
        [0.004, 1.12],
        [0.008, 2.5],
        [0.02, 2.58],
        [0.66, 2.58],
        [0.69, 2.3],
        [0.86, 1.14]
      ],
      panes: [[0.7, 0.83]],
      cabWide: [0.985, 0.94]
    }),
    detale: a => {
      const cream = '#fbf3df'
      kratka(a, 1, 0.56, 1.1, 0.26, DARK, CHROM, 3)
      a.lampa(1, 0.6, 0.72, 0.24, 0.24, {okragla: true, deep: 0.4, ramka: CHROM})
      a.lampa(-1, 0.7, 0.88, 0.12, 0.34)
      a.zderzaki(CHROM, 0.32, 0.2, {out: 0.08})
      a.tablice(0.4, {out: 0.11, tyl: 0.42})
      a.pas(0.02, 0.96, 0.6, 0.74, cream)
      a.lusterka(0.83, 1.3, DARK, {out: 0.14, big: 1.6})
      const side = a.cabHalf(1.8 * MY) / MZ + 0.02
      // Okno wydawania, a nad nim klapa zamiast markizy
      tafla(a, 0.1, 0.56, 1.34, 2.14, side + 0.01, '#4a3428')
      a.srednie(() => {
        a.box(0.33, 1.26, side + 0.09, 2.6, 0.06, 0.26, '#c99a5c', {para: true})
        a.box(0.33, 2.16, side + 0.17, 2.5, 0.06, 0.42, a.color, {para: true})
        for (const [f, c] of [
          [0.14, '#d8322a'],
          [0.17, '#f0c23a'],
          [0.5, '#d8322a']
        ] as const)
          a.box(f, 1.32, side + 0.08, 0.09, 0.2, 0.09, c, {para: true, taper: 0.5})
        tafla(a, 0.34, 0.53, 1.5, 2.06, side + 0.016, '#2e3a34')
      })
      napis(a, 0.435, 1.88, side + 0.022, 'BUŁA 22', 0.17, '#f7f1e2', 0.8)
      napis(a, 0.435, 1.64, side + 0.022, 'Z WODĄ 41', 0.13, '#ffd84a', 0.8)
      napis(a, 0.33, 0.96, a.bok(0.33, 0.96) / MZ + 0.012, 'U GRUBEGO', 0.26, cream, 2.4)
      // Burger wielkości reputacji
      a.look({gloss: 0.3}, () => {
        const sides = [12, 8, 6][a.detal]!
        const [x, y] = [a.x(0.3), 2.58 * MY]
        a.s.cylinder(x, y, 0, 0.075, 0.02, '#d99a4a', {sides})
        a.s.cylinder(x, y + 0.02, 0, 0.082, 0.01, '#6fae45', {sides})
        a.s.cylinder(x, y + 0.03, 0, 0.078, 0.014, '#6a3a22', {sides})
        a.srednie(() => a.s.cylinder(x, y + 0.044, 0, 0.084, 0.005, '#ffc83d', {sides: 4}))
        a.s.cylinder(x, y + 0.049, 0, 0.08, 0.018, '#e0a552', {sides, r2: 0.066})
        a.s.cylinder(x, y + 0.067, 0, 0.066, 0.014, '#e0a552', {sides, r2: 0.026, top: '#eab766'})
      })
      a.srednie(() => {
        a.box(0.56, 2.58, 0.4, 0.4, 0.2, 0.4, '#8b94a1')
        a.walec(0.1, 2.72, -0.5, 0.1, 0.1, '#5d6674', {along: 'z'})
      })
    }
  },

  karawan: {
    k: {
      long: 5.25,
      wide: 1.84,
      axles: [0.19, 0.81],
      wheel: 0.34,
      tyre: 0.2,
      felga: {wzor: 'gwiazda', color: '#d9dde2'},
      low: 0.2,
      deck: [
        [0, 0.92, 0.02],
        [0.02, 1.04, 0.02],
        [0.72, 1.0, 0.04],
        [0.95, 0.88, 0.06],
        [1, 0.7, 0.03]
      ],
      nose: [0, 0, 0.04, 0.08],
      cab: [
        [0.012, 1.02],
        [0.03, 1.56],
        [0.06, 1.68],
        [0.5, 1.68],
        [0.57, 1.56],
        [0.72, 1.0]
      ],
      posts: [0.33, 0.5],
      cabWide: [0.92, 0.8],
      frame: [0.12, 0.06],
      tint: '#2b303a'
    },
    detale: a => {
      const gold = '#d9b24a'
      kratka(a, 1, 0.46, 0.8, 0.3, DARK, CHROM, 5)
      a.lampa(1, 0.54, 0.68, 0.3, 0.17, {deep: 0.3})
      a.lampa(-1, 0.62, 0.74, 0.16, 0.3)
      a.zderzaki(shade(a.color, 0.9), 0.24, 0.2, {out: 0.06})
      a.tablice(0.28, {out: 0.1, tyl: 0.48})
      a.pas(0.02, 0.97, 0.64, 0.67, gold)
      a.drzwi([0.33, 0.51, 0.7], [0.38, 0.54])
      a.lusterka(0.68, 1.04)
      // Firanki, relingi i wieniec: ostatni kurs ma swoją oprawę
      const side = a.cabHalf(1.3 * MY) / MZ + 0.018
      a.srednie(() => {
        for (const f of [0.08, 0.13, 0.18, 0.23, 0.28]) tafla(a, f, f + 0.026, 1.14, 1.5, side, '#e9e2f2', {gloss: 0.1})
        a.box(0.27, 1.76, 0.6, 2.2, 0.05, 0.05, gold, {para: true, gloss: 0.9})
        for (const f of [0.08, 0.27, 0.46]) a.box(f, 1.68, 0.6, 0.06, 0.1, 0.06, gold, {para: true, gloss: 0.9})
      })
      a.look({gloss: 0.1}, () => {
        const n = a.detal === 2 ? 4 : 11
        for (let i = 0; i < n; i++) {
          const t = (i / n) * Math.PI * 2
          a.s.ico(
            a.x(0.27) + Math.cos(t) * 0.055,
            1.78 * MY,
            Math.sin(t) * 0.055,
            0.0155,
            ['#3f7a3a', '#f4f1e8', '#3f7a3a', '#d86a8a'][i % 4]!,
            {seed: i}
          )
        }
      })
      napis(a, 0.42, 1.31, side + 0.004, 'NIE MA POŚPIECHU', 0.075, gold, 0.62)
      a.srednie(() => {
        a.box(0.955, 0.94, 0, 0.12, 0.12, 0.06, gold, {taper: 0.4, gloss: 0.9})
        a.box(0.6, 1.0, 0, 0.02, 0.02, 1.2, DARK)
      })
    }
  },

  limuzyna: {
    k: {
      long: 8.7,
      wide: 1.86,
      axles: [0.135, 0.875],
      wheel: 0.35,
      tyre: 0.21,
      felga: {wzor: 'gwiazda', color: '#f0d27a'},
      low: 0.2,
      crease: 0.56,
      deck: [
        [0, 0.84, 0.02],
        [0.015, 1.0, 0.02],
        [0.84, 0.98, 0.03],
        [0.975, 0.86, 0.05],
        [1, 0.68, 0.03]
      ],
      nose: [0, 0, 0.04, 0.09],
      cab: [
        [0.17, 0.98],
        [0.205, 1.42],
        [0.23, 1.5],
        [0.72, 1.5],
        [0.75, 1.42],
        [0.84, 0.98]
      ],
      posts: [0.29, 0.38, 0.47, 0.56, 0.65],
      cabWide: [0.89, 0.76],
      tint: '#22242e',
      pit: [0.022, 0.135, 0.62, '#7fd6f2']
    },
    detale: a => {
      const gold = '#f0c64a'
      kratka(a, 1, 0.42, 0.9, 0.34, gold, '#fff0b8', 5)
      a.lampa(1, 0.5, 0.72, 0.22, 0.2, {ramka: gold, deep: 0.3})
      a.lampa(-1, 0.6, 0.62, 0.4, 0.14)
      a.zderzaki(gold, 0.24, 0.17, {out: 0.07})
      a.tablice(0.3, {out: 0.1, tyl: 0.42})
      a.pas(0.02, 0.985, 0.5, 0.54, gold)
      a.drzwi([0.205, 0.3, 0.48, 0.66, 0.75], [0.24, 0.5, 0.69], gold)
      a.lusterka(0.815, 1.02)
      // Jacuzzi w bagażniku: bagaż jedzie osobno
      a.look({gloss: 0.2}, () => {
        const piana = [
          [0.05, 0.3, 0.1],
          [0.08, -0.2, 0.12],
          [0.11, 0.26, 0.09],
          [0.06, -0.42, 0.08]
        ] as const
        for (const [f, z, r] of piana.slice(a.detal)) a.s.ico(a.x(f), 0.78 * MY, z * MZ, r * MZ, '#ffffff', {seed: r * 100})
      })
      a.srednie(() => {
        // Chorągiewki, antena i szyberdach, z którego zawsze ktoś macha
        for (const m of [1, -1]) {
          a.box(0.955, 0.9, 0.66 * m, 0.03, 0.42, 0.03, gold)
          a.box(0.944, 1.16, 0.66 * m, 0.2, 0.15, 0.015, '#fff')
        }
        a.box(0.42, 1.515, 0, 0.9, 0.05, 0.9, '#22242e', {gloss: 0.9})
        a.box(0.185, 1.2, 0, 0.03, 0.6, 0.03, gold)
        a.walec(0.185, 1.8, 0, 0.12, 0.05, gold, {along: 'x', cap: '#fff0b8'})
        for (const f of [0.255, 0.345, 0.435, 0.525, 0.615])
          a.look({neon: 0.5}, () => a.box(f, 1.545, 0.62, 0.12, 0.03, 0.06, '#ff9ad0', {para: true, neon: 0.6}))
      })
      napis(a, 0.52, 0.76, a.bok(0.52, 0.76) / MZ + 0.012, 'OSTATNI WIECZÓR WOLNOŚCI', 0.17, '#fff', 3.6)
    }
  },

  szambiarka: {
    k: ciezarowka(7.1, 0.73, 2.5, [0.17, 0.31, 0.86], {under: '#3a3d46'}),
    detale: a => {
      const c = a.color
      const obrecze: Ciecie[] = [0.17, 0.35, 0.53].flatMap((f): Ciecie[] => [
        [f, 1.98, 0.94, 1.0],
        [f + 0.01, 1.98, 0.94, 1.0]
      ])
      kadlub(
        a,
        [
          [0.0, 1.98, 0.6, 0.64],
          [0.025, 1.98, 0.88, 0.94],
          ...(a.detal === 2 ? [] : obrecze),
          [0.68, 1.98, 0.88, 0.94],
          [0.705, 1.98, 0.6, 0.64]
        ],
        a.detal === 2 ? c : [c, c, '#e6dfc9', c, '#e6dfc9', c, '#e6dfc9', c, c],
        [14, 9, 6][a.detal]!
      )
      a.srednie(() => {
        a.box(0.35, 0.92, 0, 4.7, 0.16, 1.2, '#3a3d46')
        a.walec(0.35, 2.9, 0, 0.24, 0.16, '#8b94a1', {along: 'z', cap: CHROM})
        a.box(0.5, 2.88, 0, 0.5, 0.14, 0.5, '#8b94a1')
        // Wąż na boku i zawór z tyłu: najważniejsze, żeby był zakręcony
        a.walec(0.35, 1.12, 1.0, 0.13, 4.2, '#c98f4e', {sides: 6, para: true, cap: '#2e3038'})
        a.walec(-0.012, 1.5, 0, 0.2, 0.16, '#c4392c', {cap: '#e2543c'})
        a.box(-0.02, 1.86, 0, 0.1, 0.05, 0.4, '#f0bf2a')
      })
      pysk(a, 0.66)
      a.lampa(-1, 0.5, 0.7, 0.2, 0.16, {out: 0.1})
      a.srednie(() => tafla(a, 0.13, 0.58, 1.76, 2.34, 1.012, '#e6dfc9'))
      napis(a, 0.355, 2.14, 1.03, 'PERŁA', 0.36, shade(c, 0.6), 2.6)
      napis(a, 0.355, 1.87, 1.03, 'CZUĆ JAKOŚĆ', 0.15, shade(c, 0.6), 2.2)
      kogut(a, 0.87, 2.5, 1.1, '#ffa02a')
      a.drzwi([0.76, 0.97], [0.79], DARK)
      bloto(a, [0.17, 0.31])
    }
  },

  pomocnik: {
    k: ciezarowka(7.3, 0.72, 2.56, [0.18, 0.86], {under: '#3a3d46'}),
    detale: a => {
      const c = a.color
      a.box(0.33, 0.94, 0, 5.2, 0.14, 2.2, '#8b94a1', {gloss: 0.6})
      a.srednie(() => {
        a.box(0.33, 1.08, 1.05, 5.2, 0.08, 0.08, c, {para: true})
        a.box(-0.03, 0.86, 0, 0.3, 0.1, 2.1, '#f0bf2a')
        a.box(0.68, 1.08, 0, 0.3, 0.9, 2.1, c)
        a.walec(0.63, 1.24, 0, 0.16, 0.5, '#5d6674', {along: 'z', cap: CHROM})
        a.box(0.57, 1.22, 0, 0.6, 0.03, 0.04, DARK)
      })
      // Pasażer: czyjś maluch, który znowu nie dojechał
      const [red, glass] = ['#c4392c', '#3f5c70']
      a.bevel(0.3, 1.24, 0, 2.9, 0.52, 1.36, red, 0.12, shade(red, 1.1))
      a.box(0.29, 1.74, 0, 1.6, 0.44, 1.16, red, {taper: 0.72, taperZ: 0.86, top: shade(red, 1.1)})
      a.srednie(() => {
        a.box(0.29, 1.79, 0, 1.5, 0.3, 1.18, glass, {taper: 0.78, taperZ: 0.88, gloss: 0.9})
        a.box(0.29, 1.79, 0, 1.62, 0.3, 1.0, glass, {taper: 0.76, taperZ: 0.86, gloss: 0.9})
        a.box(0.502, 1.42, 0.46, 0.05, 0.16, 0.2, '#e9e2c8', {para: true})
        for (const f of [0.17, 0.43])
          a.walec(f, 1.32, 0.66, 0.24, 0.12, '#24252c', {along: 'z', cap: '#cfd4da', para: true, sides: a.detal ? 6 : 10})
        a.box(0.12, 1.4, 0, 0.05, 0.1, 1.42, CHROM)
        // Para spod maski
        a.look({}, () => {
          a.s.ico(a.x(0.1), 1.98 * MY, 0.1 * MZ, 0.024, '#eef2f5', {seed: 3})
          a.s.ico(a.x(0.07), 2.3 * MY, 0.02, 0.018, '#f7f9fa', {seed: 4})
        })
      })
      pysk(a, 0.66)
      a.lampa(-1, 0.6, 0.8, 0.2, 0.16, {out: 0.1})
      kogut(a, 0.86, 2.56, 1.7, '#ffa02a')
      a.drzwi([0.76, 0.97], [0.79], DARK)
      napis(a, 0.86, 1.18, 1.145, 'POMOC', 0.2, '#2e3038', 1.2)
      napis(a, 0.33, 0.965, 1.112, 'POMOCNA DŁOŃ, TWARDY RACHUNEK', 0.1, '#2e3038', 4.6)
      bloto(a, [0.18])
    }
  },

  betoniarka: {
    k: ciezarowka(7.6, 0.75, 2.55, [0.16, 0.29, 0.87], {under: '#3a3d46'}),
    detale: a => {
      const c = a.color
      const [w, d] = ['#f4f1e8', shade(c, 0.94)]
      // Gruszka w paski: kręci się, dopóki nikt nie patrzy
      const przekroje: Ciecie[] = [
        [0.0, 2.72, 0.34, 0.36],
        [0.05, 2.62, 0.46, 0.5],
        [0.14, 2.4, 0.72, 0.76],
        [0.24, 2.22, 0.94, 0.98],
        [0.35, 2.12, 1.06, 1.08],
        [0.46, 2.06, 1.06, 1.08],
        [0.56, 2.02, 0.94, 0.98],
        [0.65, 2.0, 0.66, 0.7],
        [0.68, 2.0, 0.3, 0.32]
      ]
      // Z daleka zostaje bez szyjki, bo zasłania ją lej
      kadlub(a, przekroje.slice(a.detal >> 1), ['#5d6674', w, d, w, d, w, d, '#5d6674'].slice(a.detal >> 1), [13, 9, 4][a.detal]!)
      a.srednie(() => {
        a.box(0.35, 0.92, 0, 5.2, 0.14, 1.4, '#3a3d46')
        a.box(0.68, 1.06, 0, 0.36, 1.1, 1.3, '#3a3d46')
        for (const m of [0.6]) a.box(0.08, 1.06, m, 0.18, 1.3, 0.16, '#3a3d46', {para: true})
        // Lej, rynna i drabinka
        a.box(-0.02, 2.92, 0, 0.6, 0.36, 0.8, '#8b94a1', {taper: 1.3})
        a.box(-0.055, 1.42, 0, 0.7, 0.08, 0.42, '#8b94a1')
        a.box(-0.03, 1.0, 0.84, 0.05, 1.9, 0.05, CHROM)
        a.box(-0.03, 1.0, 1.04, 0.05, 1.9, 0.05, CHROM)
        a.walec(0.7, 1.3, 0.94, 0.18, 0.7, '#c9ced6', {para: true, cap: '#8b94a1'})
      })
      a.drobne(() => {
        for (let i = 0; i < 6; i++) a.box(-0.03, 1.2 + i * 0.28, 0.94, 0.04, 0.03, 0.2, CHROM)
      })
      pysk(a, 0.66)
      a.lampa(-1, 0.6, 0.7, 0.2, 0.16, {out: 0.1})
      kogut(a, 0.88, 2.55, 1.1, '#ffa02a')
      a.drzwi([0.785, 0.97], [0.81], DARK)
      napis(a, 0.87, 1.2, 1.145, 'GRUSZKA', 0.19, w, 1.25)
      bloto(a, [0.16, 0.29])
    }
  },

  autokar: {
    k: {
      long: 10.4,
      wide: 2.3,
      axles: [0.2, 0.29, 0.79],
      wheel: 0.47,
      tyre: 0.26,
      felga: {wzor: 'dziury', color: '#d6d9dd'},
      low: 0.28,
      crease: 0.8,
      deck: [
        [0, 1.42],
        [0.008, 1.5],
        [0.965, 1.48],
        [1, 1.2, 0.03]
      ],
      plan: [
        [0, 0.95],
        [0.01, 1],
        [0.98, 1],
        [1, 0.92]
      ],
      flank: [0.98, 1, 1, 0.985],
      nose: [0, 0, 0.06, 0.12],
      lip: 0.02,
      cab: [
        [0.003, 1.46],
        [0.01, 3.06],
        [0.03, 3.22],
        [0.9, 3.22],
        [0.945, 3.06],
        [0.988, 1.4]
      ],
      mask: 'o...o',
      posts: [0.13, 0.25, 0.37, 0.49, 0.61, 0.73, 0.85],
      cabWide: [0.985, 0.91],
      frame: [0.34, 0.08],
      tint: '#1f2733',
      roof: '#f4f1e8'
    },
    detale: a => {
      const c = a.color
      const pale = shade(c, 1.5)
      a.naklejka(1, 0.5, 0, 1.5, 0.2, DARK)
      a.lampa(1, 0.66, 0.84, 0.3, 0.24, {out: 0.03, deep: 0.36})
      a.lampa(-1, 0.7, 0.94, 0.14, 0.6)
      a.zderzaki(shade(c, 0.7), 0.3, 0.24, {out: 0.06})
      a.tablice(0.36, {out: 0.09, tyl: 0.4})
      // Fala na boku, jak na każdym autokarze od trzydziestu lat
      a.pas(0.01, 0.96, 0.3, 0.44, shade(c, 0.6))
      a.srednie(() => {
        for (let i = 0; i < 4; i++) a.pas(0.02, 0.17 - i * 0.03, 0.6 + i * 0.18, 0.69 + i * 0.18, i % 2 ? '#f4f1e8' : pale)
        for (const f of [0.39, 0.5, 0.61, 0.72]) a.pas(f - 0.001, f + 0.001, 0.46, 1.24, shade(c, 0.5), {lift: 0.03})
      })
      const right = a.half(0.5) / MZ + 0.004
      a.srednie(() => {
        a.box(0.9, 0.34, right - 0.02, 0.7, 2.2, 0.05, '#7fa3b4', {gloss: 0.9})
        a.box(0.5, 0.34, right - 0.02, 0.6, 2.2, 0.05, '#7fa3b4', {gloss: 0.9})
      })
      // Lusterka jak uszy zająca
      a.srednie(() => {
        for (const m of [1, -1]) {
          a.box(0.985, 2.9, 1.1 * m, 0.36, 0.07, 0.07, DARK)
          a.box(1.008, 2.3, 1.16 * m, 0.14, 0.6, 0.24, DARK)
        }
      })
      for (const f of [0.22, 0.6]) a.bevel(f, 3.2, 0, 1.7, 0.2, 1.4, '#dcd8cc', 0.06)
      napis(a, 0.345, 1.2, 1.168, 'PIELGRZYM', 0.46, '#f4f1e8', 3)
      napis(a, 0.665, 1.2, 1.168, 'SIKU ZA TRZY GODZINY', 0.2, '#f4f1e8', 2.7)
      a.look({neon: 0.8}, () => {
        a.srednie(() => a.box(0.957, 2.8, 0, 0.06, 0.2, 1.2, '#ffb84a', {neon: 0.8}))
      })
    }
  },

  kombajn: {
    k: {
      glowa: 0.78,
      long: 6.3,
      wide: 2.3,
      axles: [0.14, 0.72],
      wheel: 0.5,
      tyre: 0.3,
      felga: {wzor: 'dziury', color: '#f0c23a'},
      kola: [
        {r: 0.46, z: 1.1},
        {r: 0.82, z: 1.18}
      ],
      arches: false,
      low: 0.72,
      crease: 1.2,
      deck: [
        [0, 1.7],
        [0.05, 2.1],
        [0.16, 2.3],
        [0.62, 2.3],
        [0.64, 1.62],
        [1, 1.5]
      ],
      plan: [
        [0, 0.72],
        [0.06, 0.78],
        [0.62, 0.78],
        [1, 0.72]
      ],
      cab: [
        [0.66, 1.6],
        [0.665, 2.9],
        [0.68, 3.02],
        [0.92, 3.02],
        [0.95, 2.9],
        [0.97, 1.52]
      ],
      cabWide: [0.7, 0.68],
      mask: '....o',
      frame: [0.16, 0.06],
      roof: '#f4f1e8'
    },
    detale: a => {
      const c = a.color
      // Zbiornik pełen ziarna i rura, z której sypie się na przyczepę
      a.box(0.4, 2.3, 0, 1.9, 0.3, 1.5, c, {taper: 1.14, top: '#e8c65a'})
      a.srednie(() => {
        a.look({}, () => a.s.ico(a.x(0.4), 2.56 * MY, 0, 0.075, '#e8c65a', {seed: 7}))
        a.walec(0.3, 2.74, 0.86, 0.12, 2.7, '#d6d9dd', {cap: DARK, sides: 7})
        a.box(0.51, 1.7, 0.86, 0.26, 1.1, 0.26, '#d6d9dd')
        a.pas(0.06, 0.62, 1.5, 1.7, '#f4f1e8')
        for (const f of [0.2, 0.3, 0.4, 0.5]) a.box(f, 0.96, 0.9, 0.34, 0.36, 0.03, DARK, {para: true})
        a.box(0.72, 0.7, 0, 0.3, 0.2, 2.1, '#3a3d46')
        a.box(0.14, 0.4, 0, 0.18, 0.14, 2.0, '#3a3d46')
        // Schodki i barierka
        a.box(0.68, 1.55, 0.98, 1.1, 0.06, 0.34, '#5d6674', {para: true})
        a.box(0.68, 2.05, 1.12, 1.1, 0.04, 0.04, CHROM, {para: true})
      })
      // Heder: nagarniacz w zbożu
      a.box(1.05, 0.5, 0, 0.9, 0.5, 1.0, shade(c, 0.86), {taper: 0.8})
      a.box(1.115, 0.22, 0, 0.36, 0.52, 2.62, c)
      a.srednie(() => {
        a.box(1.17, 0.18, 0, 0.5, 0.08, 2.62, '#5d6674')
        for (const m of [1, -1]) a.box(1.18, 0.2, 1.29 * m, 0.7, 0.56, 0.05, c)
        a.walec(1.19, 0.72, 0, 0.06, 2.5, DARK, {along: 'z'})
        for (let i = 0; i < 6; i++) {
          const t = (i / 6) * Math.PI * 2
          a.box(1.19 + (Math.cos(t) * 0.36) / 6.3, 0.7 + Math.sin(t) * 0.34, 0, 0.05, 0.05, 2.46, i % 2 ? '#f0c23a' : '#c4392c')
        }
        for (const m of [1.2, 0.4]) a.walec(1.19, 0.72, m, 0.32, 0.03, '#f0c23a', {along: 'z', para: true, sides: 6})
      })
      a.drobne(() => {
        for (let i = 0; i < 9; i++) a.box(1.225, 0.16, -1.16 + i * 0.29, 0.24, 0.05, 0.05, CHROM, {taper: 0.4})
      })
      a.lampa(-1, 1.2, 0.6, 0.18, 0.18)
      a.box(0.935, 3.02, 0.36, 0.1, 0.13, 0.18, '#fff4d0', {para: true, neon: 0.7})
      a.box(0.7, 3.02, 0, 0.18, 0.14, 0.18, '#ffa02a', {neon: 0.8, taper: 0.8})
      napis(a, 0.34, 1.96, a.half(0.34) / MZ + 0.012, 'BIZONEK', 0.32, '#f4f1e8', 2.4)
      a.tablice(1.3, {out: 0.05, przod: false})
    }
  },

  bolid: {
    k: {
      solo: true,
      glowa: 0.47,
      czubek: 0.98,
      long: 4.75,
      wide: 1.5,
      axles: [0.15, 0.79],
      wheel: 0.35,
      tyre: 0.32,
      felga: {wzor: 'gwiazda', color: '#2e3038'},
      kola: [
        {r: 0.36, z: 1.0},
        {r: 0.35, z: 0.98}
      ],
      arches: false,
      low: 0.09,
      crease: 0.26,
      lip: 0.08,
      deck: [
        [0, 0.36],
        [0.16, 0.5],
        [0.32, 0.64, 0.02],
        [0.52, 0.66, 0.02],
        [0.56, 0.54, 0.02],
        [0.72, 0.5, 0.02],
        [0.94, 0.32, 0.02],
        [1, 0.24, 0.01]
      ],
      plan: [
        [0, 0.24],
        [0.16, 0.38],
        [0.3, 0.92],
        [0.5, 1],
        [0.57, 0.62],
        [0.68, 0.32],
        [1, 0.15]
      ]
    },
    detale: a => {
      const c = a.color
      const white = '#f7f5ee'
      // Wlot nad głową, zagłówek i obręcz, której wszyscy najpierw nie lubili
      kadlub(
        a,
        [
          [0.12, 0.56, 0.12, 0.08],
          [0.28, 0.76, 0.24, 0.16],
          [0.38, 0.92, 0.27, 0.17],
          [0.41, 0.94, 0.25, 0.15]
        ],
        [c, white, c],
        [8, 6, 4][a.detal]!
      )
      a.srednie(() => {
        a.box(0.415, 0.84, 0, 0.05, 0.22, 0.18, DARK)
        a.box(0.47, 0.64, 0, 0.62, 0.06, 0.46, DARK)
        // Kask w środku
        a.look({gloss: 0.8}, () => a.s.ico(a.x(0.455), 0.82 * MY, 0, 0.13 * MZ, '#f0c23a', {seed: 2, detail: a.detal ? 0 : 1}))
        a.box(0.483, 0.79, 0, 0.06, 0.07, 0.19, '#22242e', {gloss: 0.9})
        for (const m of [1, -1])
          a.s.tube(
            [
              [a.x(0.4), 0.9 * MY, m * 0.2 * MZ],
              [a.x(0.48), 1.0 * MY, m * 0.24 * MZ],
              [a.x(0.55), 0.96 * MY, 0]
            ],
            0.0052,
            DARK,
            {sides: 4}
          )
        a.box(0.552, 0.6, 0, 0.05, 0.36, 0.05, DARK)
        // Wahacze
        for (const f of [0.15, 0.79]) for (const d of [-0.035, 0.035]) a.box(f + d, 0.36, 0, 0.04, 0.03, 1.5, DARK)
        a.box(0.4, 0.08, 0, 2.3, 0.05, 1.86, DARK)
      })
      // Skrzydła: z przodu trzyma asfalt, z tyłu sponsorów
      a.box(0.985, 0.12, 0, 0.5, 0.05, 1.96, white)
      a.srednie(() => {
        a.box(0.955, 0.2, 0.62, 0.3, 0.04, 0.68, c, {para: true})
        a.box(0.975, 0.1, 0.99, 0.6, 0.28, 0.04, c, {para: true})
      })
      a.box(0.03, 0.92, 0, 0.36, 0.06, 1.5, c)
      a.box(0.03, 0.6, 0.75, 0.48, 0.52, 0.05, white, {para: true})
      a.srednie(() => {
        a.box(0.05, 1.05, 0, 0.18, 0.04, 1.5, white)
        a.box(0.05, 0.36, 0, 0.12, 0.6, 0.1, DARK)
      })
      a.box(-0.004, 0.3, 0, 0.05, 0.14, 0.12, '#ff3a2a', {neon: 0.9})
      a.pas(0.33, 0.52, 0.4, 0.5, white)
      napis(a, 0.42, 0.33, a.bok(0.42, 0.33) / MZ + 0.012, 'OLEJ Z FRYTEK', 0.1, white, 1.0)
      a.srednie(() => {
        a.walec(0.9, 0.36, 0, 0.09, 0.03, white, {along: 'x', sides: 8})
        a.box(0.62, 0.55, 0, 1.4, 0.03, 0.12, white)
      })
      napis(a, 0.03, 0.86, 0.785, '1½', 0.2, c, 0.34)
    }
  }
}
