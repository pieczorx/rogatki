import {shade} from '../kit.ts'
import {type Auto, CHROM, DARK, PLASTIK, type Projekt} from './nadwozie.ts'
import {belki, kratka} from './swojskie.ts'

// Przywiezione z Reichu, z demoludów i z filmów

/** Lampy, tablice i to, co doktor dołożył w garażu: takie samo z drzwiami w górze i na dole */
function wehikul(a: Auto): void {
  a.naklejka(1, 0.34, 0, 1.7, 0.18, DARK)
  for (const z of [0.72, 0.46]) a.lampa(1, 0.36, z, 0.22, 0.14)
  a.naklejka(-1, 0.44, 0, 1.76, 0.26, DARK)
  a.lampa(-1, 0.47, 0.56, 0.5, 0.2)
  a.tablice(0.26, {out: 0.06, tyl: 0.5})
  a.pas(0.02, 0.98, 0.43, 0.49, DARK)
  // Żaluzje i sprzęt z garażu doktora
  a.srednie(() => {
    for (let i = 0; i < 5; i++) a.box(0.13 + i * 0.055, 0.9 + i * 0.048, 0, 0.16, 0.03, 1.12 - i * 0.05, DARK)
  })
  a.box(0.055, 0.86, 0, 0.3, 0.2, 1.3, '#7d858f', {taper: 0.85})
  a.look({gloss: 0.6}, () => {
    a.walec(0.03, 1.12, 0.42, 0.13, 0.4, '#c9ced6', {para: true, cap: '#4a4f59', sides: 7})
  })
  a.box(0.09, 1.02, 0, 0.26, 0.16, 0.26, '#f4f1e8', {taper: 0.7})
  a.look({neon: 0.8}, () => {
    a.pas(0.05, 0.38, 0.62, 0.645, '#6fd0ff', {neon: 0.8})
    a.pas(0.7, 0.95, 0.52, 0.545, '#6fd0ff', {neon: 0.8})
  })
}

export const ZAGRANICZNE: Record<string, Projekt> = {
  golf: {
    k: {
      long: 4.02,
      wide: 1.71,
      axles: [0.205, 0.8],
      wheel: 0.31,
      felga: {wzor: 'szprychy', color: '#cfd4da'},
      low: 0.2,
      deck: [
        [0, 0.86, 0.01],
        [0.03, 0.96, 0.01],
        [0.72, 0.95, 0.03],
        [0.95, 0.8, 0.05],
        [1, 0.68, 0.03]
      ],
      plan: [
        [0, 0.88],
        [0.05, 1],
        [0.9, 1],
        [0.96, 0.95],
        [1, 0.82]
      ],
      nose: [0, 0, 0.05, 0.1],
      cab: [
        [0.02, 0.92],
        [0.1, 1.34],
        [0.16, 1.41],
        [0.48, 1.43],
        [0.55, 1.38],
        [0.73, 0.92]
      ],
      posts: [0.23, 0.44],
      cabWide: [0.9, 0.73]
    },
    detale: a => {
      a.naklejka(1, 0.52, 0, 0.8, 0.09, DARK)
      a.lampa(1, 0.5, 0.56, 0.36, 0.13, {out: 0.045, deep: 0.3})
      a.lampa(-1, 0.6, 0.62, 0.26, 0.24)
      a.zderzaki(shade(a.color, 0.94), 0.24, 0.24, {out: 0.07})
      a.zderzaki(PLASTIK, 0.32, 0.07, {out: 0.09})
      a.tablice(0.3, {out: 0.13, tyl: 0.62})
      a.pas(0.04, 0.95, 0.46, 0.52, PLASTIK, {gloss: 0.1})
      a.drzwi([0.24, 0.45, 0.68], [0.29, 0.5], a.color)
      a.lusterka(0.68, 0.98)
      a.spojler(0.075, 1.4, 1.2, 0.28, a.color, {nogi: 0.4})
      // Butla z gazem nie zmieściła się w kole zapasowym
      a.look({gloss: 0.6}, () => a.walec(0.32, 1.56, 0, 0.17, 0.86, '#3f7fb5', {cap: '#f0bf2a', sides: 7}))
      belki(a, [0.24, 0.4], 1.42, 1.1, DARK)
      a.walec(-0.005, 0.22, 0.5, 0.045, 0.2, '#8b94a1', {cap: DARK, sides: 6})
    }
  },

  passerati: {
    k: {
      long: 4.68,
      wide: 1.75,
      axles: [0.2, 0.795],
      wheel: 0.32,
      felga: {wzor: 'gwiazda', color: '#cfd4da'},
      low: 0.2,
      deck: [
        [0, 0.88, 0.01],
        [0.025, 0.98, 0.01],
        [0.7, 0.97, 0.03],
        [0.94, 0.82, 0.06],
        [1, 0.68, 0.03]
      ],
      nose: [0, 0, 0.05, 0.1],
      cab: [
        [0.015, 0.95],
        [0.07, 1.38],
        [0.12, 1.47],
        [0.46, 1.5],
        [0.535, 1.44],
        [0.72, 0.94]
      ],
      posts: [0.2, 0.34, 0.5],
      cabWide: [0.89, 0.71]
    },
    detale: a => {
      kratka(a, 1, 0.5, 0.66, 0.15, DARK, CHROM, 3)
      a.lampa(1, 0.5, 0.56, 0.38, 0.15, {out: 0.045, deep: 0.3})
      a.lampa(-1, 0.6, 0.64, 0.3, 0.22)
      a.zderzaki(shade(a.color, 0.95), 0.24, 0.24, {out: 0.07})
      a.lampa(1, 0.3, 0.55, 0.16, 0.08, {out: 0.09, moc: 0.35})
      a.tablice(0.3, {out: 0.1, tyl: 0.62})
      a.pas(0.04, 0.95, 0.48, 0.515, CHROM, {gloss: 0.9})
      a.drzwi([0.33, 0.49, 0.67], [0.37, 0.54], CHROM)
      a.lusterka(0.68, 1)
      a.srednie(() => {
        for (const m of [0.52, -0.52]) a.box(0.29, 1.53, m, 1.7, 0.04, 0.05, CHROM)
      })
      // Boks na narty, używany od 2004 roku jako schowek na kaczkę dla cioci
      a.bevel(0.3, 1.58, -0.12, 1.7, 0.26, 0.66, '#2f323b', 0.1)
      a.box(-0.01, 0.3, 0, 0.16, 0.05, 0.06, CHROM)
      // Tedeik kopci na zimnym i na ciepłym
      a.walec(-0.005, 0.2, 0.52, 0.045, 0.2, '#6a7079', {cap: '#15161a', sides: 6})
      a.drobne(() =>
        a.look({gloss: 0}, () =>
          a.s
            .ico(a.x(-0.045), 0.05, 0.075, 0.017, '#4a4b52', {seed: 3, jag: 0.2})
            .ico(a.x(-0.075), 0.066, 0.08, 0.024, '#5b5c64', {seed: 5, jag: 0.2})
        )
      )
    }
  },

  trabant: {
    k: {
      long: 3.56,
      wide: 1.51,
      axles: [0.225, 0.795],
      wheel: 0.28,
      tyre: 0.14,
      felga: {wzor: 'dekiel', color: '#d8d4c4'},
      low: 0.23,
      deck: [
        [0, 0.92, -0.05],
        [0.04, 0.95, -0.03],
        [0.2, 0.93, 0.01],
        [0.72, 0.92, 0.03],
        [0.94, 0.86, 0.05],
        [1, 0.76, 0.03]
      ],
      plan: [
        [0, 0.94],
        [0.03, 1],
        [0.95, 1],
        [1, 0.9]
      ],
      nose: [0.02, 0, 0, 0.05],
      cab: [
        [0.15, 0.9],
        [0.25, 1.32],
        [0.31, 1.41],
        [0.5, 1.43],
        [0.56, 1.38],
        [0.7, 0.9]
      ],
      posts: [0.38],
      cabWide: [0.89, 0.76],
      roof: '#efe9d8'
    },
    detale: a => {
      kratka(a, 1, 0.46, 0.84, 0.22, '#d4d0c2', CHROM, 4)
      a.lampa(1, 0.48, 0.54, 0.22, 0.19, {okragla: true, ramka: CHROM, out: 0.05})
      a.lampa(-1, 0.52, 0.62, 0.11, 0.28, {ramka: CHROM})
      a.zderzaki('#d9d6cc', 0.32, 0.11, {out: 0.11})
      a.tablice(0.28, {out: 0.15, tyl: 0.5})
      a.pas(0.02, 0.98, 0.66, 0.71, '#efe9d8')
      a.drzwi([0.36, 0.66], [0.42])
      a.lusterka(0.66, 0.98, CHROM)
      // Dwa suwy, dwa kłęby dymu
      a.walec(0.02, 0.17, 0.4, 0.035, 0.24, '#6a7079', {cap: '#15161a', sides: 6})
      a.drobne(() =>
        a.look({gloss: 0}, () =>
          a.s
            .ico(a.x(-0.05), 0.046, 0.058, 0.018, '#b9c4cc', {seed: 3, jag: 0.2})
            .ico(a.x(-0.09), 0.066, 0.05, 0.025, '#cbd5dc', {seed: 5, jag: 0.2})
        )
      )
      // Karton, z którego jest zrobiony
      a.drobne(() => {
        a.naklejka(1, 0.79, 0, 0.13, 0.055, CHROM, {lift: 0.03})
        a.naklejka(-1, 0.74, 0, 0.4, 0.06, '#c79a5e', {lift: 0.03})
      })
    }
  },

  lada: {
    k: {
      long: 4.08,
      wide: 1.61,
      axles: [0.215, 0.815],
      wheel: 0.3,
      tyre: 0.17,
      felga: {wzor: 'dziury', color: '#cfd4da'},
      low: 0.22,
      deck: [
        [0, 0.9, 0.01],
        [0.03, 0.95, 0.01],
        [0.72, 0.95, 0.01],
        [0.97, 0.9, 0.01],
        [1, 0.86]
      ],
      plan: [
        [0, 0.97],
        [0.02, 1],
        [0.98, 1],
        [1, 0.98]
      ],
      flank: [0.96, 1, 1, 0.92],
      lip: 0.05,
      cab: [
        [0.17, 0.92],
        [0.265, 1.38],
        [0.3, 1.43],
        [0.51, 1.44],
        [0.55, 1.4],
        [0.69, 0.92]
      ],
      posts: [0.3, 0.45],
      cabWide: [0.89, 0.77]
    },
    detale: a => {
      // Atrapa chłodnicy z ambicjami
      a.naklejka(1, 0.46, 0, 0.78, 0.36, CHROM, {gloss: 0.9})
      a.srednie(() => {
        a.naklejka(1, 0.49, 0, 0.68, 0.3, '#5d626c', {lift: 0.045})
        a.drobne(() => {
          for (let i = -3; i <= 3; i++) if (i) a.box(1.006, 0.49, i * 0.095, 0.03, 0.3, 0.025, CHROM, {gloss: 0.9})
          a.box(1.006, 0.49, 0, 0.03, 0.3, 0.025, CHROM, {gloss: 0.9})
        })
      })
      a.lampa(1, 0.5, 0.6, 0.32, 0.22, {ramka: CHROM})
      a.lampa(-1, 0.52, 0.58, 0.34, 0.24, {ramka: CHROM})
      a.zderzaki(CHROM, 0.32, 0.13, {out: 0.12})
      a.tablice(0.3, {out: 0.16, tyl: 0.55})
      a.pas(0.03, 0.97, 0.64, 0.67, DARK)
      a.drzwi([0.28, 0.45, 0.66], [0.33, 0.5])
      a.lusterka(0.65, 0.99, DARK)
      // Nieład w bagażniku: klapa na sznurek, dywan na dachu
      a.look({gloss: 0}, () => a.walec(0.38, 1.6, 0.1, 0.14, 1.9, '#a63d3a', {cap: '#d9b36a', sides: 7}))
      belki(a, [0.29, 0.48], 1.43, 1.1)
      a.box(0.1, 0.95, 0.1, 0.5, 0.18, 0.6, '#b98a52', {gloss: 0.1})
    }
  },

  garbus: {
    k: {
      long: 4.07,
      wide: 1.3,
      axles: [0.205, 0.785],
      wheel: 0.32,
      tyre: 0.15,
      felga: {wzor: 'dekiel', color: '#e9e4d6', bialy: true},
      low: 0.26,
      arches: false,
      deck: [
        [0, 0.42, 0.06],
        [0.05, 0.66, 0.08],
        [0.14, 0.84, 0.06],
        [0.6, 0.9, 0.05],
        [0.7, 0.88, 0.1],
        [0.86, 0.72, 0.16],
        [0.96, 0.52, 0.14],
        [1, 0.4, 0.05]
      ],
      plan: [
        [0, 0.5],
        [0.07, 0.72],
        [0.24, 1],
        [0.66, 1],
        [0.88, 0.74],
        [1, 0.46]
      ],
      flank: [0.96, 1, 0.96, 0.8],
      lip: 0.14,
      cab: [
        [0.09, 0.74],
        [0.15, 1.03],
        [0.23, 1.28],
        [0.33, 1.45],
        [0.44, 1.51],
        [0.53, 1.49],
        [0.59, 1.4],
        [0.68, 0.94]
      ],
      mask: '.oo...o',
      posts: [0.38],
      panes: [
        [0.24, 0.375],
        [0.4, 0.63]
      ],
      cabWide: [0.97, 0.72]
    },
    detale: a => {
      a.blotnik(0.205, 0.45, 0.24, shade(a.color, 0.97))
      a.blotnik(0.785, 0.45, 0.24, shade(a.color, 0.97))
      // Stopień, na którym jeździło się na gapę
      a.box(0.495, 0.24, 0.74, 1.5, 0.06, 0.22, DARK, {para: true})
      a.lampa(1, 0.52, 0.62, 0.24, 0.22, {okragla: true, ramka: CHROM, out: -0.22, deep: 0.2})
      a.lampa(-1, 0.5, 0.64, 0.12, 0.17, {out: -0.16, ramka: CHROM, deep: 0.16})
      a.zderzaki(CHROM, 0.3, 0.09, {out: 0.16})
      a.tablice(0.26, {out: 0.2, tyl: 0.46})
      a.drzwi([0.39, 0.64], [0.44])
      a.lusterka(0.65, 0.98, CHROM)
      a.drobne(() => {
        a.box(0.84, 0.86, 0, 1.1, 0.02, 0.03, CHROM)
        for (let i = 0; i < 4; i++) a.box(0.075 + i * 0.012, 0.76 + i * 0.04, 0, 0.03, 0.02, 0.5, DARK)
      })
      // Kwiatek do kożucha
      a.drobne(() => {
        for (const [f, y, c] of [
          [0.5, 0.5, '#f0bf2a'],
          [0.56, 0.62, '#ef8f9f']
        ] as const)
          a.pas(f - 0.018, f + 0.018, y, y + 0.12, c)
      })
    }
  },

  mini: {
    k: {
      long: 3.05,
      wide: 1.44,
      axles: [0.17, 0.835],
      wheel: 0.26,
      tyre: 0.17,
      felga: {wzor: 'szprychy', color: '#e6e8ea'},
      low: 0.18,
      deck: [
        [0, 0.78, 0.01],
        [0.03, 0.85, 0.01],
        [0.74, 0.86, 0.04],
        [0.93, 0.78, 0.08],
        [1, 0.64, 0.05]
      ],
      plan: [
        [0, 0.88],
        [0.05, 1],
        [0.92, 1],
        [1, 0.86]
      ],
      cab: [
        [0.03, 0.82],
        [0.085, 1.24],
        [0.15, 1.33],
        [0.5, 1.36],
        [0.6, 1.3],
        [0.74, 0.84]
      ],
      posts: [0.38],
      cabWide: [0.92, 0.76],
      roof: '#f4f1e8'
    },
    detale: a => {
      a.naklejka(1, 0.34, 0, 0.74, 0.22, CHROM, {gloss: 0.9})
      kratka(a, 1, 0.36, 0.64, 0.17, DARK, CHROM, 3, 0.045)
      a.lampa(1, 0.42, 0.52, 0.22, 0.19, {okragla: true, ramka: CHROM, out: 0.05, deep: 0.3})
      a.lampa(-1, 0.46, 0.56, 0.12, 0.22, {ramka: CHROM})
      a.zderzaki(CHROM, 0.24, 0.07, {out: 0.1})
      a.tablice(0.2, {out: 0.14, tyl: 0.42})
      a.nadkole(0.17, DARK, {to: 1.28, out: 0.05})
      a.nadkole(0.835, DARK, {to: 1.28, out: 0.05})
      a.drzwi([0.36, 0.68], [0.42])
      a.lusterka(0.69, 0.9, '#f4f1e8')
      // Dwa pasy na masce dodają dziesięć koni
      for (const z of [0.2, -0.2]) a.srednie(() => a.box(0.845, 0.885, z, 0.52, 0.02, 0.16, '#f4f1e8', {gloss: 0.5}))
      a.look({neon: 0.4}, () => {
        for (const z of [0.16, 0.36])
          a.srednie(() => a.walec(1.0, 0.31, z, 0.075, 0.1, CHROM, {cap: '#fff4d0', para: true, sides: 7, neon: 0.4}))
      })
    }
  },

  kaczka: {
    k: {
      long: 3.83,
      wide: 1.18,
      axles: [0.185, 0.81],
      wheel: 0.33,
      tyre: 0.13,
      felga: {wzor: 'dekiel', color: '#d6d2c2'},
      low: 0.34,
      arches: false,
      deck: [
        [0, 0.62, 0.04],
        [0.06, 0.86, 0.03],
        [0.62, 1.0, 0.03],
        [0.72, 0.99, 0.08],
        [0.92, 0.8, 0.14],
        [0.97, 0.66, 0.1],
        [1, 0.5, 0.02]
      ],
      plan: [
        [0, 0.86],
        [0.06, 1],
        [0.64, 1],
        [0.94, 0.62],
        [1, 0.5]
      ],
      flank: [1, 1, 0.99, 0.86],
      cab: [
        [0.03, 0.82],
        [0.08, 1.18],
        [0.17, 1.44],
        [0.29, 1.58],
        [0.43, 1.62],
        [0.55, 1.55],
        [0.67, 1.02]
      ],
      mask: '.o...o',
      posts: [0.22, 0.42],
      cabWide: [0.97, 0.82],
      roof: '#4a4c55'
    },
    detale: a => {
      a.blotnik(0.185, 0.42, 0.13, a.color)
      a.blotnik(0.81, 0.45, 0.28, shade(a.color, 0.96))
      // Reflektory na patyku, jak u ślimaka
      a.walec(0.915, 0.94, 0.42, 0.12, 0.18, '#d6d2c2', {para: true, cap: '#fff4d0', sides: 8})
      a.look({neon: 0.75}, () => a.walec(0.94, 0.94, 0.42, 0.1, 0.04, '#fff4d0', {para: true, neon: 0.75}))
      a.srednie(() => a.box(0.915, 0.92, 0, 0.05, 0.05, 0.9, '#d6d2c2'))
      a.drobne(() => {
        for (const z of [0.1, 0.24]) a.box(0.83, 0.93, z, 0.8, 0.05, 0.03, shade(a.color, 0.85), {para: true})
        for (const y of [0.5, 0.58, 0.66]) a.naklejka(1, y - 0.08, 0, 0.44, 0.03, CHROM, {lift: 0.04, gloss: 0.8})
        for (let i = 0; i < 6; i++) a.box(0.2 + i * 0.05, 1.56 + (i > 1 && i < 5 ? 0.06 : 0), 0, 0.03, 0.02, 0.88, '#5d606b', {gloss: 0})
      })
      a.lampa(-1, 0.5, 0.42, 0.14, 0.12, {okragla: true})
      a.zderzaki('#d6d2c2', 0.34, 0.09, {out: 0.14})
      a.tablice(0.3, {out: 0.18, tyl: 0.42})
      a.drzwi([0.24, 0.43, 0.62], [0.47])
      a.lusterka(0.63, 1.08, '#d6d2c2')
      a.pas(0.03, 0.62, 0.6, 0.64, shade(a.color, 0.8))
    }
  },

  pincet: {
    k: {
      long: 2.97,
      wide: 1.35,
      axles: [0.19, 0.81],
      wheel: 0.26,
      tyre: 0.14,
      felga: {wzor: 'dekiel', color: '#efeade', bialy: true},
      low: 0.2,
      deck: [
        [0, 0.6, 0.05],
        [0.06, 0.78, 0.04],
        [0.2, 0.84, 0.03],
        [0.68, 0.86, 0.04],
        [0.88, 0.78, 0.08],
        [0.97, 0.64, 0.08],
        [1, 0.5, 0.03]
      ],
      plan: [
        [0, 0.72],
        [0.07, 0.92],
        [0.18, 1],
        [0.84, 1],
        [0.95, 0.88],
        [1, 0.7]
      ],
      flank: [0.94, 1, 0.94, 0.78],
      lip: 0.13,
      cab: [
        [0.07, 0.76],
        [0.14, 1.06],
        [0.24, 1.27],
        [0.38, 1.35],
        [0.53, 1.32],
        [0.6, 1.24],
        [0.72, 0.84]
      ],
      mask: '.o...o',
      posts: [0.44],
      cabWide: [0.92, 0.72]
    },
    detale: a => {
      a.lampa(1, 0.52, 0.45, 0.2, 0.18, {okragla: true, ramka: CHROM, out: 0.04, deep: 0.3})
      a.lampa(1, 0.4, 0.45, 0.09, 0.06, {okragla: true, color: '#f0902a', moc: 0.3})
      // Wąsik zamiast grilla, bo silnik i tak jest z tyłu
      a.naklejka(1, 0.5, 0, 0.42, 0.035, CHROM, {lift: 0.05, gloss: 0.9})
      a.naklejka(1, 0.46, 0, 0.1, 0.11, '#c4392c', {lift: 0.06})
      a.lampa(-1, 0.46, 0.44, 0.1, 0.17, {ramka: CHROM})
      a.zderzaki(CHROM, 0.27, 0.07, {out: 0.12})
      a.tablice(0.24, {out: 0.16, tyl: 0.42})
      a.drzwi([0.42, 0.67], [0.6])
      a.lusterka(0.67, 0.9, CHROM)
      // Dach z materiału zwija się jak roleta
      a.box(0.44, 1.35, 0, 0.62, 0.03, 0.78, '#4a4c55', {gloss: 0})
      a.look({gloss: 0}, () => a.walec(0.335, 1.38, 0, 0.055, 0.8, '#5d606b', {along: 'z', sides: 6}))
      a.drobne(() => {
        for (let i = 0; i < 4; i++) a.box(0.05 + i * 0.014, 0.66 + i * 0.05, 0, 0.03, 0.02, 0.5, DARK)
      })
      // Koszyk na bazylię
      a.srednie(() => a.box(0.13, 0.84, 0, 0.26, 0.16, 0.5, '#b98a52', {taper: 1.1, gloss: 0}))
      a.look({gloss: 0}, () => a.srednie(() => a.box(0.13, 1.0, 0, 0.24, 0.1, 0.46, '#5a9a45', {taper: 0.7, gloss: 0})))
    }
  },

  multipla: {
    k: {
      long: 3.99,
      wide: 1.88,
      axles: [0.17, 0.82],
      wheel: 0.31,
      felga: {wzor: 'kolpak', color: '#c9ced6'},
      low: 0.2,
      deck: [
        [0, 0.9, 0.01],
        [0.03, 1.0, 0.01],
        [0.78, 1.0, 0.02],
        [0.83, 0.98, 0.02],
        [0.96, 0.72, 0.05],
        [1, 0.56, 0.03]
      ],
      plan: [
        [0, 0.9],
        [0.05, 1],
        [0.86, 1],
        [0.95, 0.94],
        [1, 0.78]
      ],
      cab: [
        [0.015, 0.97],
        [0.045, 1.5],
        [0.1, 1.64],
        [0.42, 1.7],
        [0.6, 1.6],
        [0.73, 1.2],
        [0.77, 0.98]
      ],
      mask: 'o...o.',
      posts: [0.2, 0.42],
      cabWide: [0.93, 0.8],
      frame: [0.06, 0.04]
    },
    detale: a => {
      // Fałda pod szybą, od której wszystko się zaczęło
      a.bevel(0.765, 0.97, 0, 0.42, 0.17, 1.62, a.color, 0.08, shade(a.color, 1.08))
      a.look({neon: 0.6}, () => a.walec(0.81, 1.06, 0.56, 0.07, 0.12, CHROM, {para: true, cap: '#fff4d0', neon: 0.6, sides: 7}))
      a.lampa(1, 0.42, 0.56, 0.27, 0.23, {okragla: true, ramka: DARK, out: 0.03, deep: 0.3})
      a.lampa(1, 0.27, 0.6, 0.12, 0.1, {okragla: true, out: 0.05, moc: 0.4})
      a.naklejka(1, 0.32, 0, 0.62, 0.1, DARK, {lift: 0.05})
      a.lampa(-1, 0.72, 0.76, 0.18, 0.3)
      a.zderzaki(shade(a.color, 0.92), 0.22, 0.2, {out: 0.05})
      a.tablice(0.27, {out: 0.1, tyl: 0.6})
      a.pas(0.04, 0.95, 0.42, 0.48, PLASTIK, {gloss: 0.1})
      a.drzwi([0.21, 0.43, 0.72], [0.26, 0.48], DARK)
      a.lusterka(0.73, 1.06, DARK, {big: 1.3})
    }
  },

  delorean: {
    k: {
      long: 4.27,
      wide: 1.9,
      axles: [0.21, 0.775],
      wheel: 0.32,
      tyre: 0.24,
      felga: {wzor: 'gwiazda', color: '#aeb6bf'},
      low: 0.17,
      crease: 0.46,
      deck: [
        [0, 0.84],
        [0.02, 0.88],
        [0.3, 0.86],
        [0.68, 0.76, 0.01],
        [0.96, 0.62, 0.01],
        [1, 0.57]
      ],
      plan: [
        [0, 0.97],
        [0.02, 1],
        [0.96, 0.98],
        [1, 0.94]
      ],
      flank: [0.96, 1, 0.98, 0.93],
      lip: 0.05,
      tail: [0.1, 0, 0, 0.02],
      nose: [0.12, 0, 0.02, 0.05],
      cab: [
        [0.05, 0.85],
        [0.36, 1.12],
        [0.4, 1.16],
        [0.5, 1.16],
        [0.54, 1.12],
        [0.76, 0.74]
      ],
      mask: '....o',
      panes: [[0.3, 0.38]],
      cabWide: [0.9, 0.6],
      under: '#4d525b'
    },
    skrzydla: {
      panes: [
        [0.3, 0.38],
        [0.41, 0.7]
      ]
    },
    detale: a => {
      wehikul(a)
      if (!a.otwarte) return void a.drzwi([0.395, 0.665], [0.44], DARK)
      const {s} = a
      // Ciemne wnętrze widoczne przez otwarte drzwi
      const [x0, x1] = [a.x(0.4), a.x(0.66)]
      const [yl, yb, yr] = [0.05, 0.128, 0.175]
      a.look({gloss: 0.1}, () => {
        const [zb, zr] = [a.bok(0.5, 0.5) + 0.003, a.cabHalf(0.17) + 0.004]
        a.both([x0, yl, zb], [x1, yl, zb], [x1, yb, zb - 0.006], [x0, yb, zb - 0.006], '#23252c')
        a.both([x0, yb, zb - 0.006], [x1, yb, zb - 0.006], [a.x(0.545), yr, zr], [x0, yr, zr], '#2d3038')
        a.box(0.47, 0.42, 0.42, 0.5, 0.42, 0.44, '#565a64', {para: true, taper: 0.9})
      })
      // Drzwi do góry jak skrzydła: dolna płyta i szyba przy dachu
      for (const m of [1, -1]) {
        const h = (x: number, y: number, z: number): readonly [number, number, number] => [x, y, m * z]
        const [ix, iy, iz] = [0.05, 0.172, 0.268] as const
        const face = (
          p: ReturnType<typeof h>,
          q: ReturnType<typeof h>,
          u: ReturnType<typeof h>,
          v: ReturnType<typeof h>,
          c: string,
          d: string
        ): void => {
          if (m > 0) s.quad(p, q, u, v, c).quad(q, p, v, u, d)
          else s.quad(q, p, v, u, c).quad(p, q, u, v, d)
        }
        a.look({gloss: 0.7}, () => {
          face(h(x0, iy, ix), h(x1 - 0.03, iy, ix), h(x1 - 0.01, iz, 0.135), h(x0, iz, 0.135), '#7e97a5', '#3f5c70')
          face(h(x0, iz, 0.135), h(x1 - 0.01, iz, 0.135), h(x1, iz + 0.008, 0.222), h(x0, iz + 0.008, 0.222), '#565a64', a.color)
        })
      }
    }
  },

  mustang: {
    k: {
      long: 4.66,
      wide: 1.84,
      axles: [0.215, 0.805],
      wheel: 0.33,
      tyre: 0.24,
      felga: {wzor: 'szprychy', color: '#cfd4da'},
      low: 0.2,
      deck: [
        [0, 0.92, 0.01],
        [0.03, 0.96, 0.01],
        [0.24, 0.95, 0.01],
        [0.62, 0.89, 0.04],
        [0.96, 0.84, 0.06],
        [1, 0.8, 0.04]
      ],
      plan: [
        [0, 0.94],
        [0.03, 1],
        [0.96, 0.98],
        [1, 0.9]
      ],
      nose: [0.1, 0.06, 0.02, 0],
      tail: [0.08, 0.03, 0, 0],
      cab: [
        [0.06, 0.93],
        [0.29, 1.24],
        [0.36, 1.31],
        [0.46, 1.32],
        [0.51, 1.28],
        [0.62, 0.88]
      ],
      posts: [0.34],
      panes: [[0.355, 0.6]],
      cabWide: [0.86, 0.68]
    },
    detale: a => {
      a.naklejka(1, 0.44, 0, 1.24, 0.26, '#17181c')
      a.lampa(1, 0.47, 0.74, 0.21, 0.19, {okragla: true, ramka: CHROM})
      a.srednie(() => a.naklejka(1, 0.54, 0, 0.26, 0.1, CHROM, {lift: 0.05, gloss: 0.9}))
      for (const z of [0.44, 0.58, 0.72]) a.lampa(-1, 0.56, z, 0.09, 0.2, {ramka: CHROM})
      a.zderzaki(CHROM, 0.3, 0.1, {out: 0.1})
      a.tablice(0.24, {out: 0.14, tyl: 0.4})
      a.drzwi([0.36, 0.6], [0.42])
      // Wlot powietrza w biodrze
      a.srednie(() => a.pas(0.29, 0.345, 0.55, 0.72, DARK, {lift: 0.03}))
      a.srednie(() => a.pas(0.06, 0.94, 0.27, 0.33, '#f4f1e8'))
      a.lusterka(0.6, 0.98, CHROM)
      // Pasy przez całe auto
      for (const z of [0.24, -0.24]) {
        a.srednie(() => {
          a.box(0.79, 0.922, z, 1.44, 0.03, 0.24, '#f4f1e8', {gloss: 0.5})
          a.box(0.41, 1.345, z, 0.5, 0.02, 0.24, '#f4f1e8', {gloss: 0.5})
        })
      }
      a.bevel(0.76, 0.93, 0, 0.7, 0.09, 0.42, a.color, 0.05)
      a.spojler(0.015, 1.0, 1.6, 0.18, a.color)
      a.walec(0.0, 0.24, 0.5, 0.05, 0.24, CHROM, {para: true, cap: DARK, sides: 6})
    }
  },

  impala: {
    k: {
      long: 5.41,
      wide: 2.0,
      axles: [0.22, 0.79],
      wheel: 0.34,
      tyre: 0.22,
      felga: {wzor: 'dekiel', color: '#b9bfc7'},
      low: 0.22,
      deck: [
        [0, 0.88, 0.01],
        [0.03, 0.94, 0.01],
        [0.2, 0.99, 0.01],
        [0.42, 0.92, 0.01],
        [0.66, 0.93, 0.04],
        [0.97, 0.9, 0.04],
        [1, 0.86, 0.02]
      ],
      plan: [
        [0, 0.96],
        [0.03, 1],
        [0.97, 1],
        [1, 0.96]
      ],
      nose: [0.06, 0.03, 0, 0],
      cab: [
        [0.2, 0.92],
        [0.3, 1.33],
        [0.35, 1.38],
        [0.5, 1.39],
        [0.55, 1.35],
        [0.64, 0.92]
      ],
      posts: [0.34, 0.44],
      cabWide: [0.86, 0.72]
    },
    detale: a => {
      kratka(a, 1, 0.46, 1.84, 0.24, DARK, CHROM, 4)
      for (const z of [0.76, 0.54]) a.lampa(1, 0.48, z, 0.19, 0.17, {okragla: true, ramka: CHROM})
      a.lampa(-1, 0.55, 0.62, 0.6, 0.15, {ramka: CHROM})
      a.zderzaki(CHROM, 0.3, 0.15, {out: 0.14})
      a.tablice(0.3, {out: 0.18, tyl: 0.36})
      a.pas(0.04, 0.96, 0.58, 0.61, CHROM, {gloss: 0.9})
      a.pas(0.27, 0.74, 0.26, 0.31, CHROM, {gloss: 0.9})
      a.drzwi([0.3, 0.44, 0.6], [0.34, 0.49])
      a.lusterka(0.61, 1.0, CHROM)
      a.srednie(() => a.box(0.42, 1.35, 0, 1.1, 0.02, 1.3, CHROM, {gloss: 0.9}))
      // Worek soli na duchy
      a.box(0.11, 0.99, 0.2, 0.55, 0.16, 0.5, '#e8e0cc', {taper: 0.8, gloss: 0})
      a.drobne(() => a.box(0.11, 1.02, 0.46, 0.2, 0.06, 0.02, '#a63d3a', {gloss: 0}))
    }
  },

  londyn: {
    k: {
      prawa: true,
      long: 4.58,
      wide: 1.62,
      axles: [0.195, 0.81],
      wheel: 0.33,
      tyre: 0.16,
      felga: {wzor: 'dekiel', color: '#b9bfc7'},
      low: 0.25,
      deck: [
        [0, 0.76, 0.03],
        [0.04, 0.94, 0.03],
        [0.1, 1.0, 0.02],
        [0.68, 1.04, 0.04],
        [0.92, 1.0, 0.1],
        [1, 0.86, 0.06]
      ],
      plan: [
        [0, 0.8],
        [0.05, 0.94],
        [0.14, 1],
        [0.7, 1],
        [0.94, 0.8],
        [1, 0.62]
      ],
      flank: [0.98, 1, 0.97, 0.84],
      lip: 0.12,
      cab: [
        [0.075, 0.96],
        [0.13, 1.5],
        [0.19, 1.7],
        [0.32, 1.78],
        [0.5, 1.77],
        [0.57, 1.68],
        [0.68, 1.02]
      ],
      mask: 'o....o',
      posts: [0.23, 0.42],
      cabWide: [0.94, 0.76]
    },
    detale: a => {
      a.blotnik(0.81, 0.47, 0.13, a.color)
      a.blotnik(0.195, 0.45, 0.06, a.color)
      a.naklejka(1, 0.42, 0, 0.6, 0.46, CHROM, {gloss: 0.9, lift: 0.04})
      kratka(a, 1, 0.45, 0.5, 0.4, DARK, CHROM, 5, 0.055)
      a.lampa(1, 0.6, 0.58, 0.24, 0.21, {okragla: true, ramka: CHROM, out: -0.06, deep: 0.4})
      a.lampa(-1, 0.56, 0.52, 0.12, 0.18, {ramka: CHROM})
      a.zderzaki(CHROM, 0.3, 0.1, {out: 0.14})
      a.tablice(0.26, {out: 0.18, tyl: 0.44, color: '#f2d23a'})
      a.drzwi([0.23, 0.42, 0.63], [0.38, 0.47])
      a.lusterka(0.64, 1.1, CHROM)
      // Świeci tylko wtedy, gdy nie pada
      a.box(0.5, 1.78, 0, 0.24, 0.05, 0.62, DARK)
      a.box(0.5, 1.82, 0, 0.2, 0.15, 0.56, '#ffa62b', {neon: 0.9, taper: 0.9})
      a.srednie(() => a.box(0.93, 1.09, 0, 0.1, 0.06, 0.05, CHROM))
    }
  },

  taryfa: {
    k: {
      long: 5.05,
      wide: 1.92,
      axles: [0.215, 0.8],
      wheel: 0.34,
      tyre: 0.2,
      felga: {wzor: 'dekiel', color: '#b9bfc7'},
      low: 0.24,
      deck: [
        [0, 0.8, 0.02],
        [0.03, 0.94, 0.02],
        [0.16, 1.0, 0.03],
        [0.68, 1.02, 0.05],
        [0.93, 0.98, 0.07],
        [1, 0.84, 0.03]
      ],
      plan: [
        [0, 0.88],
        [0.04, 0.98],
        [0.1, 1],
        [0.92, 1],
        [1, 0.88]
      ],
      lip: 0.13,
      cab: [
        [0.14, 0.96],
        [0.22, 1.44],
        [0.28, 1.55],
        [0.4, 1.6],
        [0.52, 1.57],
        [0.57, 1.48],
        [0.66, 1.0]
      ],
      mask: 'o....o',
      posts: [0.27, 0.43],
      cabWide: [0.89, 0.73]
    },
    detale: a => {
      kratka(a, 1, 0.46, 1.1, 0.26, DARK, CHROM, 4)
      for (const z of [0.72, 0.48]) a.lampa(1, 0.52, z, 0.2, 0.17, {okragla: true, ramka: CHROM})
      a.lampa(-1, 0.52, 0.7, 0.14, 0.24, {ramka: CHROM})
      a.zderzaki(CHROM, 0.3, 0.16, {out: 0.15})
      a.tablice(0.31, {out: 0.19, tyl: 0.52})
      // Szachownica biegnie przez całe auto
      a.srednie(() => {
        const n = 24
        a.pas(0.06, 0.94, 0.68, 0.8, '#f4f1e8')
        a.drobne(() => {
          for (let i = 0; i < n; i++) {
            const f = 0.06 + (i * 0.88) / n
            const y = i % 2 ? 0.68 : 0.74
            a.pas(f, f + 0.88 / n, y, y + 0.06, '#1d1e24', {lift: 0.03})
          }
        })
      })
      a.drzwi([0.27, 0.43, 0.61], [0.31, 0.48])
      a.lusterka(0.62, 1.08, CHROM)
      a.box(0.42, 1.62, 0, 0.26, 0.05, 0.86, DARK)
      a.box(0.42, 1.66, 0, 0.2, 0.17, 0.8, '#fff0b8', {neon: 0.9, taper: 0.9})
      a.drobne(() => {
        for (const m of [-0.18, 0, 0.18]) a.box(0.42, 1.7, m, 0.215, 0.09, 0.09, '#c4392c')
      })
    }
  },

  kamper: {
    k: {
      long: 4.45,
      wide: 1.76,
      axles: [0.19, 0.78],
      wheel: 0.32,
      tyre: 0.17,
      felga: {wzor: 'dekiel', color: '#efe9d8', bialy: true},
      low: 0.24,
      deck: [
        [0, 0.94, 0.02],
        [0.03, 1.04, 0.02],
        [0.92, 1.08, 0.03],
        [0.98, 1.0, 0.06],
        [1, 0.88, 0.06]
      ],
      plan: [
        [0, 0.84],
        [0.05, 0.98],
        [0.1, 1],
        [0.88, 1],
        [0.96, 0.94],
        [1, 0.78]
      ],
      flank: [0.94, 1, 0.99, 0.93],
      cab: [
        [0.01, 1.0],
        [0.04, 1.74],
        [0.09, 1.9],
        [0.3, 1.96],
        [0.74, 1.96],
        [0.86, 1.84],
        [0.89, 1.72],
        [0.965, 1.06]
      ],
      mask: 'o.....o',
      posts: [0.2, 0.42, 0.64, 0.82],
      cabWide: [0.94, 0.76],
      frame: [0.18, 0.04],
      roof: '#f4efe0',
      paint: (strip, _f, c) => (strip >= 2 ? '#f4efe0' : c)
    },
    detale: a => {
      const w = '#f4efe0'
      a.pas(0.03, 0.97, 0.86, 0.93, w, {lift: 0.03})
      // Biały klin na nosie
      a.srednie(() => {
        const [x, y0, y1] = [a.x(1) + 0.004, 0.56 * 0.156, 0.99 * 0.156]
        a.look({gloss: 0.5}, () => {
          a.s.tri([x + 0.002, y0, 0], [x - 0.002, y1, -0.072], [x - 0.002, y1, 0.072], w)
        })
      })
      a.lampa(1, 0.5, 0.52, 0.25, 0.22, {okragla: true, ramka: CHROM, out: 0.05, deep: 0.35})
      a.lampa(-1, 0.52, 0.6, 0.13, 0.2, {ramka: CHROM})
      a.zderzaki(w, 0.28, 0.13, {out: 0.14})
      a.tablice(0.29, {out: 0.18, tyl: 0.42})
      a.drzwi([0.42, 0.64, 0.84], [0.45, 0.68])
      a.lusterka(0.89, 1.26, CHROM, {out: 0.12, big: 1.2})
      // Podnoszony dach w pasy: w nocy śpią tu dwie osoby i jedna gitara
      const [x0, x1, y] = [a.x(0.24), a.x(0.68), 1.99 * 0.156]
      const z = 0.082
      a.srednie(() => {
        a.look({gloss: 0}, () => {
          const n = 6
          for (let i = 0; i < n; i++) {
            const [p, q] = [x0 + ((x1 - x0) * i) / n, x0 + ((x1 - x0) * (i + 1)) / n]
            const h = (x: number): number => y + 0.012 + ((x - x0) / (x1 - x0)) * 0.075
            a.both([p, y, z], [q, y, z], [q, h(q), z], [p, h(p), z], i % 2 ? '#e2693a' : '#f0c24a')
          }
          a.s.quad([x1, y, z], [x1, y, -z], [x1, y + 0.087, -z], [x1, y + 0.087, z], '#e2693a')
        })
        const lid: readonly (readonly [number, number])[] = [
          [x0 - 0.01, y + 0.012],
          [x1 + 0.012, y + 0.09]
        ]
        const [p, q] = [lid[0]!, lid[1]!]
        a.look({gloss: 0.4}, () => {
          const e = z + 0.008
          a.s
            .quad([p[0], p[1], e], [q[0], q[1], e], [q[0], q[1], -e], [p[0], p[1], -e], w)
            .quad([p[0], p[1] - 0.008, -e], [q[0], q[1] - 0.008, -e], [q[0], q[1] - 0.008, e], [p[0], p[1] - 0.008, e], shade(w, 0.75))
            .quad([q[0], q[1] - 0.008, e], [q[0], q[1] - 0.008, -e], [q[0], q[1], -e], [q[0], q[1], e], shade(w, 0.9))
          a.both([p[0], p[1] - 0.008, e], [q[0], q[1] - 0.008, e], [q[0], q[1], e], [p[0], p[1], e], shade(w, 0.9))
        })
      })
      // Kwiaty siły
      a.drobne(() => {
        for (const [f, y0, c] of [
          [0.36, 0.5, '#f0bf2a'],
          [0.5, 0.62, '#ef6f8f'],
          [0.59, 0.42, '#f4efe0']
        ] as const) {
          a.pas(f - 0.022, f + 0.022, y0, y0 + 0.17, c)
          a.pas(f - 0.007, f + 0.007, y0 + 0.055, y0 + 0.115, '#e2693a', {lift: 0.03})
        }
      })
    }
  }
}
