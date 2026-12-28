import {shade} from '../kit.ts'
import {type Auto, CHROM, DARK, PLASTIK, type Projekt} from './nadwozie.ts'
import {kratka} from './swojskie.ts'

// Kanciaste, wysokie i na wielkich kołach. Pod blokiem też radzą sobie dobrze.

/** Koło zapasowe na tylnych drzwiach */
const zapas = (a: Auto, y: number, r: number, z = 0, color = PLASTIK): Auto =>
  a.walec(-0.018, y, z, r, 0.2, color, {cap: '#aab1ba', sides: a.detal ? 6 : 10})

/** Kierownica i fotele tam, gdzie nie ma dachu */
export const wnetrze = (a: Auto, f: number, floor: number, color: string): Auto =>
  a.srednie(() => {
    a.box(f, floor, 0.36, 0.46, 0.28, 0.46, color, {para: true})
    a.box(f - 0.24 / a.k.long, floor + 0.22, 0.36, 0.14, 0.5, 0.46, shade(color, 1.1), {para: true, taper: 0.85})
    a.box(f + 0.5 / a.k.long, floor + 0.36, -0.36, 0.05, 0.22, 0.34, DARK)
  })

const PUDLO = [0.98, 1, 1, 0.95] as const

export const TERENOWE: Record<string, Projekt> = {
  gklasa: {
    k: {
      long: 4.6,
      wide: 1.86,
      axles: [0.195, 0.81],
      wheel: 0.4,
      tyre: 0.27,
      felga: {wzor: 'szprychy', color: '#5b616b'},
      low: 0.42,
      deck: [
        [0, 1.16],
        [0.72, 1.17],
        [0.96, 1.13, 0.01],
        [1, 1.1]
      ],
      plan: [
        [0, 0.99],
        [0.02, 1],
        [0.98, 1],
        [1, 0.98]
      ],
      flank: PUDLO,
      lip: 0.05,
      crease: 0.8,
      cab: [
        [0.004, 1.14],
        [0.025, 1.92],
        [0.05, 1.98],
        [0.6, 1.98],
        [0.625, 1.93],
        [0.69, 1.15]
      ],
      posts: [0.23, 0.43],
      cabWide: [0.93, 0.85],
      tint: '#2b3a47'
    },
    detale: a => {
      a.naklejka(1, 0.72, 0, 1.0, 0.3, DARK)
      a.srednie(() => {
        for (const y of [0.76, 0.85, 0.94]) a.naklejka(1, y, 0, 0.94, 0.035, CHROM, {lift: 0.045, gloss: 0.9})
      })
      a.lampa(1, 0.75, 0.7, 0.27, 0.24, {okragla: true, ramka: DARK, out: 0.045})
      // Kierunkowskazy jak pierożki na błotnikach
      a.box(0.93, 1.13, 0.76, 0.24, 0.08, 0.14, '#f0902a', {para: true, taper: 0.8, neon: 0.3})
      a.lampa(-1, 0.62, 0.8, 0.14, 0.2)
      a.zderzaki(shade(a.color, 0.8), 0.46, 0.2, {out: 0.12})
      a.tablice(0.5, {out: 0.16, tyl: 0.52, przod: true})
      for (const f of [0.195, 0.81]) a.nadkole(f, PLASTIK, {to: 1.3, out: 0.07})
      a.srednie(() => a.pas(0.3, 0.7, 0.8, 0.87, DARK, {lift: 0.04}))
      a.box(0.5, 0.36, 0.95, 1.7, 0.08, 0.14, DARK, {para: true})
      zapas(a, 1.12, 0.36, -0.1)
      a.drzwi([0.24, 0.44, 0.66], [0.29, 0.48], DARK)
      a.lusterka(0.67, 1.24, a.color, {out: 0.1, big: 1.4})
      a.srednie(() => {
        for (const m of [0.66, -0.66]) a.box(0.32, 1.99, m, 2.2, 0.05, 0.05, DARK)
      })
    }
  },

  defender: {
    k: {
      long: 4.3,
      wide: 1.79,
      axles: [0.215, 0.82],
      wheel: 0.41,
      tyre: 0.24,
      felga: {wzor: 'dziury', color: '#efeade'},
      low: 0.46,
      deck: [
        [0, 1.18],
        [0.66, 1.19],
        [0.7, 1.17, 0.03],
        [0.97, 1.12, 0.04],
        [1, 1.08]
      ],
      plan: [
        [0, 1],
        [1, 1]
      ],
      flank: PUDLO,
      lip: 0.04,
      crease: 0.86,
      cab: [
        [0.004, 1.16],
        [0.012, 1.9],
        [0.04, 2.0],
        [0.6, 2.0],
        [0.62, 1.94],
        [0.665, 1.18]
      ],
      posts: [0.22, 0.44],
      cabWide: [0.95, 0.88],
      roof: '#f1ead8'
    },
    detale: a => {
      a.naklejka(1, 0.66, 0, 0.76, 0.36, '#3a3d46')
      kratka(a, 1, 0.68, 0.7, 0.32, DARK, '#8b94a1', 5, 0.045)
      a.lampa(1, 0.78, 0.6, 0.22, 0.2, {okragla: true, ramka: '#efeade'})
      a.lampa(1, 0.64, 0.68, 0.09, 0.08, {okragla: true, color: '#f0902a', moc: 0.3})
      a.lampa(-1, 0.78, 0.8, 0.1, 0.09, {okragla: true})
      a.lampa(-1, 0.65, 0.8, 0.1, 0.09, {okragla: true, color: '#f0902a', moc: 0.3})
      a.box(1.02, 0.5, 0, 0.16, 0.16, 1.84, DARK)
      a.tablice(0.52, {out: 0.18, tyl: 0.56})
      for (const f of [0.215, 0.82]) a.nadkole(f, DARK, {to: 1.26, out: 0.06})
      // Koło na masce, komin do brodzenia i bagażnik na całą wyprawę
      a.srednie(() =>
        a.s.as({season: 'czysty'}, q =>
          q
            .cylinder(a.x(0.84), 1.18 * 0.156, 0, 0.053, 0.026, DARK, {sides: 9, top: '#4a4d57'})
            .cylinder(a.x(0.84), 1.35 * 0.156, 0, 0.026, 0.004, '#efeade', {sides: 7})
        )
      )
      a.srednie(() => {
        a.box(0.66, 1.16, 0.93, 0.09, 0.86, 0.09, DARK)
        a.box(0.67, 2.0, 0.93, 0.16, 0.12, 0.12, DARK)
      })
      a.srednie(() => {
        for (const m of [0.72, -0.72]) a.box(0.31, 2.08, m, 2.3, 0.05, 0.05, DARK)
        for (const f of [0.06, 0.22, 0.4, 0.56]) a.box(f, 2.03, 0, 0.06, 0.06, 1.46, DARK)
      })
      a.box(0.2, 2.1, 0.3, 0.7, 0.24, 0.55, '#6f7a4a', {gloss: 0.1})
      a.box(0.41, 2.1, -0.25, 0.8, 0.18, 0.6, '#b98a52', {gloss: 0.1})
      a.drobne(() => {
        a.box(0.3, 2.1, -0.55, 0.3, 0.34, 0.16, '#c4392c')
        for (const m of [0.4, 0.62]) a.box(-0.005, 1.0, m, 0.05, 1.05, 0.03, DARK)
        for (let i = 0; i < 5; i++) a.box(-0.008, 1.1 + i * 0.19, 0.51, 0.05, 0.03, 0.22, DARK)
      })
      a.drzwi([0.23, 0.44, 0.64], [0.28, 0.48], DARK)
      a.lusterka(0.69, 1.3, DARK, {out: 0.1, big: 1.3})
    }
  },

  wrangler: {
    k: {
      dach: 1.77,
      long: 4.1,
      wide: 1.6,
      axles: [0.2, 0.815],
      wheel: 0.43,
      tyre: 0.28,
      felga: {wzor: 'szprychy', color: '#3a3d46'},
      low: 0.48,
      deck: [
        [0, 1.12],
        [0.62, 1.12],
        [0.68, 1.16, 0.03],
        [0.97, 1.09, 0.04],
        [1, 1.04, 0.02]
      ],
      plan: [
        [0, 1],
        [0.64, 1],
        [0.98, 0.82],
        [1, 0.8]
      ],
      flank: PUDLO,
      lip: 0.05,
      crease: 0.8,
      pit: [0.05, 0.61, 0.66, '#33353e']
    },
    detale: a => {
      const {s} = a
      wnetrze(a, 0.42, 0.7, '#8a6a48')
      a.box(0.17, 0.7, 0, 0.4, 0.24, 1.2, '#8a6a48')
      // Pałąk i szyba, którą można położyć na masce
      const bar = (f0: number, y0: number, f1: number, y1: number, z: number): void => {
        for (const m of [1, -1])
          s.tube(
            [
              [a.x(f0), y0 * 0.156, m * z * 0.1458],
              [a.x(f1), y1 * 0.156, m * z * 0.1458]
            ],
            0.0055,
            DARK,
            {sides: a.detal ? 3 : 4, caps: false}
          )
      }
      a.srednie(() => {
        bar(0.3, 0.8, 0.3, 1.84, 0.66)
        bar(0.3, 1.84, 0.05, 1.1, 0.66)
        bar(0.3, 1.84, 0.6, 1.82, 0.66)
        a.box(0.3, 1.81, 0, 0.09, 0.07, 1.34, DARK)
        a.box(0.6, 1.79, 0, 0.09, 0.07, 1.34, DARK)
      })
      a.look({gloss: 0.9}, () => {
        const [x0, x1, y0, y1, z0, z1] = [a.x(0.655), a.x(0.605), 1.14 * 0.156, 1.8 * 0.156, 0.108, 0.1]
        s.quad([x0, y0, z0], [x0, y0, -z0], [x1, y1, -z1], [x1, y1, z1], '#7fa9bd').quad(
          [x0, y0, -z0],
          [x0, y0, z0],
          [x1, y1, z1],
          [x1, y1, -z1],
          '#5d8296'
        )
      })
      for (const m of [0.72, -0.72]) a.srednie(() => a.box(0.63, 1.12, m, 0.08, 0.7, 0.05, a.color))
      // Siedem szczelin, tyle ile dni tygodnia w terenie
      a.srednie(() => {
        for (let i = 0; i <= 3; i++) a.naklejka(1, 0.66, i * 0.105, 0.055, 0.32, DARK)
      })
      a.lampa(1, 0.76, 0.5, 0.22, 0.2, {okragla: true, ramka: DARK})
      a.lampa(-1, 0.72, 0.7, 0.14, 0.2)
      for (const f of [0.2, 0.815]) {
        const z = f > 0.5 ? 0.86 : 0.88
        a.box(f, 0.96, z, 1.06, 0.06, 0.34, DARK, {para: true, taper: 0.8, gloss: 0.1})
        a.box(f - 0.13, 0.68, z, 0.08, 0.3, 0.3, DARK, {para: true, gloss: 0.1})
      }
      a.box(1.03, 0.54, 0, 0.16, 0.16, 1.7, DARK)
      a.box(-0.02, 0.54, 0, 0.14, 0.16, 1.6, DARK)
      a.tablice(0.42, {out: 0.2, tyl: 0.56})
      zapas(a, 1.0, 0.4)
      a.walec(1.045, 0.62, 0, 0.07, 0.4, '#8b94a1', {along: 'z', sides: 6})
      a.lusterka(0.62, 1.2, DARK, {out: 0.14, big: 1.2})
      a.look({neon: 0.5}, () =>
        a.srednie(() => a.walec(0.61, 1.92, 0.24, 0.08, 0.1, DARK, {para: true, cap: '#fff4d0', neon: 0.4, sides: 6}))
      )
    }
  },

  f150: {
    k: {
      long: 5.6,
      wide: 2.03,
      axles: [0.195, 0.81],
      wheel: 0.43,
      tyre: 0.28,
      felga: {wzor: 'szprychy', color: '#c9ced6'},
      low: 0.42,
      deck: [
        [0, 1.2],
        [0.335, 1.2],
        [0.36, 1.17],
        [0.7, 1.18],
        [0.74, 1.23, 0.02],
        [0.97, 1.16, 0.04],
        [1, 1.08, 0.01]
      ],
      plan: [
        [0, 0.97],
        [0.02, 1],
        [0.96, 1],
        [1, 0.93]
      ],
      flank: [0.96, 1, 0.99, 0.93],
      crease: 0.8,
      cab: [
        [0.34, 1.15],
        [0.355, 1.78],
        [0.39, 1.94],
        [0.55, 1.96],
        [0.6, 1.88],
        [0.72, 1.2]
      ],
      posts: [0.52],
      cabWide: [0.89, 0.75],
      pit: [0.02, 0.335, 0.76, '#3a3d46']
    },
    detale: a => {
      a.naklejka(1, 0.66, 0, 1.24, 0.4, CHROM, {gloss: 0.9})
      kratka(a, 1, 0.7, 1.12, 0.32, DARK, CHROM, 3, 0.05)
      a.lampa(1, 0.72, 0.82, 0.3, 0.3, {out: 0.05, deep: 0.3})
      a.lampa(-1, 0.74, 0.87, 0.17, 0.38)
      a.zderzaki(CHROM, 0.44, 0.2, {out: 0.14})
      a.tablice(0.47, {out: 0.18, tyl: 0.47})
      for (const f of [0.195, 0.81]) a.nadkole(f, shade(a.color, 0.9), {to: 1.28, out: 0.04})
      a.box(0.5, 0.36, 1.0, 1.9, 0.07, 0.18, DARK, {para: true})
      a.drzwi([0.37, 0.53, 0.7], [0.41, 0.56], CHROM)
      a.lusterka(0.7, 1.24, a.color, {out: 0.14, big: 1.7})
      // Na pace bele siana i chłodziarka: do pracy albo na mecz
      a.box(0.1, 0.78, 0, 0.7, 0.4, 1.2, '#dcb456', {top: '#ecca70', gloss: 0})
      a.box(0.25, 0.78, 0.3, 0.6, 0.42, 0.5, '#c4392c', {top: '#f4f1e8'})
      a.drobne(() => a.box(0.1, 0.79, 0, 0.72, 0.41, 0.06, '#a87a30', {gloss: 0}))
      a.naklejka(-1, 0.78, 0, 1.1, 0.2, shade(a.color, 0.85))
    }
  },

  hummer: {
    k: {
      long: 5.0,
      wide: 2.14,
      axles: [0.19, 0.82],
      wheel: 0.47,
      tyre: 0.33,
      felga: {wzor: 'dziury', color: '#c9ced6'},
      low: 0.52,
      deck: [
        [0, 1.36],
        [0.66, 1.36],
        [0.7, 1.32, 0.01],
        [0.97, 1.26, 0.01],
        [1, 1.18]
      ],
      plan: [
        [0, 0.98],
        [0.02, 1],
        [0.97, 1],
        [1, 0.96]
      ],
      flank: [0.96, 1, 0.98, 0.9],
      lip: 0.1,
      crease: 0.95,
      cab: [
        [0.01, 1.33],
        [0.05, 1.86],
        [0.09, 1.94],
        [0.59, 1.94],
        [0.61, 1.88],
        [0.655, 1.34]
      ],
      posts: [0.24, 0.42],
      cabWide: [0.88, 0.76],
      tint: '#2b3a47',
      frame: [0.09, 0.05]
    },
    detale: a => {
      a.naklejka(1, 0.82, 0, 1.96, 0.36, CHROM, {gloss: 0.9})
      a.srednie(() => {
        for (let i = 0; i <= 3; i++) a.naklejka(1, 0.85, i * 0.17, 0.1, 0.3, DARK, {lift: 0.05})
      })
      a.lampa(1, 0.87, 0.8, 0.26, 0.24, {okragla: true, ramka: DARK, out: 0.06})
      a.lampa(-1, 0.86, 0.88, 0.16, 0.3)
      a.zderzaki(PLASTIK, 0.54, 0.24, {out: 0.16})
      a.tablice(0.58, {out: 0.2, tyl: 0.6})
      for (const f of [0.19, 0.82]) a.nadkole(f, PLASTIK, {to: 1.26, out: 0.08})
      a.box(0.505, 0.42, 1.05, 1.9, 0.08, 0.2, PLASTIK, {para: true})
      a.look({neon: 0.6}, () => {
        for (const m of [-0.6, -0.3, 0, 0.3, 0.6]) a.srednie(() => a.box(0.585, 1.95, m, 0.12, 0.08, 0.12, '#ffb84a', {neon: 0.6}))
      })
      a.srednie(() => {
        for (const m of [0.74, -0.74]) a.box(0.3, 2.0, m, 2.2, 0.05, 0.05, DARK)
        for (const f of [0.12, 0.3, 0.48]) a.box(f, 1.97, 0, 0.06, 0.05, 1.5, DARK)
      })
      zapas(a, 1.22, 0.42, 0)
      a.drzwi([0.25, 0.43, 0.63], [0.29, 0.47], DARK)
      a.lusterka(0.64, 1.44, DARK, {out: 0.12, big: 1.9})
      a.drobne(() => {
        for (const z of [0.4, -0.4]) a.box(0.84, 1.3, z, 0.5, 0.03, 0.34, DARK)
      })
    }
  }
}
