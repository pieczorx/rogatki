import {shade} from '../kit.ts'
import {type Auto, CHROM, DARK, PLASTIK, type Projekt} from './nadwozie.ts'

// Auta, które stały na każdym podwórku. Wymiary z dowodów rejestracyjnych, reszta z pamięci taty.

/** Kratka z poziomych listew */
export const kratka = (a: Auto, dir: 1 | -1, y: number, w: number, h: number, back: string, bar: string, n = 3, lift = 0.03): Auto =>
  a.srednie(() => {
    a.naklejka(dir, y, 0, w, h, back, {lift})
    a.drobne(() => {
      for (let i = 0; i < n; i++)
        a.naklejka(dir, y + (h * (i + 0.7)) / (n + 0.6), 0, w * 0.96, 0.022, bar, {lift: lift + 0.012, gloss: 0.8})
    })
  })

/** Relingi albo bagażnik dachowy: dwie belki na nóżkach */
export const belki = (a: Auto, fs: readonly number[], y: number, w: number, color = CHROM): Auto =>
  a.srednie(() => {
    for (const f of fs) a.box(f, y, 0, 0.06, 0.05, w, color)
  })

const wycieraczki = (a: Auto, f: number, y: number): Auto =>
  a.drobne(() => {
    a.box(f, y, 0.28, 0.02, 0.02, 0.42, DARK)
    a.box(f, y, -0.22, 0.02, 0.02, 0.42, DARK)
  })

export const SWOJSKIE: Record<string, Projekt> = {
  maluch: {
    k: {
      long: 3.05,
      wide: 1.42,
      axles: [0.2, 0.795],
      wheel: 0.27,
      tyre: 0.15,
      felga: {wzor: 'dziury', color: '#cfd4da'},
      low: 0.2,
      deck: [
        [0, 0.76, 0.02],
        [0.05, 0.86, 0.02],
        [0.74, 0.87, 0.02],
        [0.95, 0.79, 0.04],
        [1, 0.72, 0.03]
      ],
      plan: [
        [0, 0.88],
        [0.05, 0.99],
        [0.94, 0.98],
        [1, 0.86]
      ],
      cab: [
        [0.05, 0.83],
        [0.19, 1.28],
        [0.29, 1.35],
        [0.52, 1.36],
        [0.585, 1.31],
        [0.74, 0.84]
      ],
      posts: [0.42],
      cabWide: [0.9, 0.75]
    },
    detale: a => {
      a.lampa(1, 0.49, 0.5, 0.2, 0.17, {okragla: true, ramka: CHROM})
      a.lampa(-1, 0.52, 0.55, 0.13, 0.2)
      a.lampa(1, 0.36, 0.5, 0.16, 0.06, {color: '#f0902a', moc: 0.3})
      a.zderzaki(CHROM, 0.29, 0.09, {out: 0.1})
      a.tablice(0.24, {out: 0.13, tyl: 0.4})
      a.drzwi([0.4, 0.68], [0.46])
      a.lusterka(0.69, 0.92, DARK)
      a.naklejka(1, 0.62, 0, 0.16, 0.05, DARK)
      // Silnik siedzi z tyłu i musi czymś oddychać
      a.drobne(() => {
        for (let i = 0; i < 5; i++) a.box(0.035 - i * 0.006, 0.56 + i * 0.055, 0, 0.03, 0.02, 0.62, DARK)
      })
      // Bagażnik na dachu, bo w środku jest rodzina
      a.srednie(() => {
        for (const f of [0.27, 0.5]) a.box(f, 1.37, 0, 0.04, 0.1, 1.02, CHROM)
      })
      a.box(0.4, 1.45, 0.08, 0.72, 0.26, 0.62, '#a8683a', {top: '#bf7f4c', gloss: 0.3})
      a.drobne(() => {
        for (const f of [0.33, 0.47]) a.box(f, 1.445, 0.08, 0.06, 0.275, 0.635, '#5f3c22')
        a.box(0.4, 1.56, 0.41, 0.16, 0.05, 0.04, '#e6c27a')
      })
      a.box(0.42, 1.45, -0.36, 0.5, 0.16, 0.24, '#3f7fb5', {top: '#5b98cb', gloss: 0.1})
      a.drobne(() => {
        a.box(0.36, 1.62, -0.36, 0.08, 0.03, 0.25, '#e9d9a8')
      })
      wycieraczki(a, 0.72, 0.9)
    }
  },

  duzyfiat: {
    k: {
      long: 4.23,
      wide: 1.63,
      axles: [0.225, 0.82],
      wheel: 0.3,
      tyre: 0.17,
      felga: {wzor: 'dekiel', color: '#b9bfc7'},
      low: 0.22,
      deck: [
        [0, 0.86, 0.02],
        [0.03, 0.93, 0.02],
        [0.2, 0.96, 0.02],
        [0.72, 0.95, 0.03],
        [0.96, 0.88, 0.04],
        [1, 0.82, 0.02]
      ],
      plan: [
        [0, 0.95],
        [0.03, 1],
        [0.97, 1],
        [1, 0.96]
      ],
      cab: [
        [0.17, 0.92],
        [0.265, 1.38],
        [0.32, 1.43],
        [0.51, 1.44],
        [0.56, 1.4],
        [0.7, 0.92]
      ],
      posts: [0.3, 0.46],
      cabWide: [0.88, 0.74]
    },
    detale: a => {
      kratka(a, 1, 0.5, 1.46, 0.25, DARK, CHROM, 4)
      for (const z of [0.62, 0.4]) a.lampa(1, 0.53, z, 0.2, 0.18, {okragla: true, ramka: CHROM})
      a.lampa(-1, 0.52, 0.6, 0.26, 0.2)
      a.lampa(-1, 0.52, 0.42, 0.1, 0.2, {color: '#f0902a'})
      a.zderzaki(CHROM, 0.33, 0.13, {out: 0.12})
      a.tablice(0.3, {out: 0.16, tyl: 0.52})
      a.pas(0.04, 0.96, 0.6, 0.635, CHROM, {gloss: 0.9})
      a.drzwi([0.28, 0.46, 0.66], [0.33, 0.51])
      a.lusterka(0.66, 1, CHROM)
      // Kapelusz na tylnej półce nosił jeszcze dziadek
      a.drobne(() => a.box(0.235, 1.03, 0.3, 0.3, 0.1, 0.3, '#8a6a3a', {taper: 0.6}))
      wycieraczki(a, 0.69, 0.98)
    }
  },

  polonez: {
    k: {
      long: 4.32,
      wide: 1.67,
      axles: [0.215, 0.8],
      wheel: 0.3,
      tyre: 0.18,
      felga: {wzor: 'dziury', color: '#aab1ba'},
      low: 0.2,
      deck: [
        [0, 0.9, 0.01],
        [0.03, 0.96, 0.01],
        [0.7, 0.93, 0.02],
        [0.95, 0.8, 0.03],
        [1, 0.72, 0.02]
      ],
      nose: [0, 0, 0.05, 0.1],
      tail: [0.04, 0, 0.02, 0.06],
      cab: [
        [0.04, 0.93],
        [0.29, 1.37],
        [0.36, 1.41],
        [0.51, 1.41],
        [0.56, 1.37],
        [0.72, 0.9]
      ],
      posts: [0.32, 0.47],
      cabWide: [0.9, 0.72]
    },
    detale: a => {
      a.naklejka(1, 0.52, 0, 1.4, 0.16, DARK)
      a.lampa(1, 0.53, 0.5, 0.34, 0.14, {out: 0.05})
      a.lampa(1, 0.53, 0.74, 0.1, 0.14, {color: '#f0902a', moc: 0.35})
      a.lampa(-1, 0.6, 0.55, 0.42, 0.18)
      a.zderzaki(PLASTIK, 0.28, 0.21, {out: 0.1})
      a.tablice(0.33, {out: 0.14, tyl: 0.63})
      a.pas(0.03, 0.97, 0.36, 0.5, PLASTIK, {gloss: 0.1})
      a.drzwi([0.31, 0.48, 0.67], [0.36, 0.53], DARK)
      a.lusterka(0.67, 0.97, DARK)
      a.spojler(0.045, 1.02, 1.46, 0.24, PLASTIK, {nogi: 0.5})
      // Hak: przyczepa z Zakopanego sama się nie przywiezie
      a.box(-0.012, 0.3, 0, 0.16, 0.05, 0.06, CHROM)
      wycieraczki(a, 0.71, 0.96)
    }
  },

  syrena: {
    k: {
      long: 4.04,
      wide: 1.58,
      axles: [0.2, 0.775],
      wheel: 0.31,
      tyre: 0.15,
      felga: {wzor: 'dekiel', color: '#d8d4c4'},
      low: 0.24,
      deck: [
        [0, 0.66, 0.05],
        [0.04, 0.82, 0.05],
        [0.16, 0.92, 0.04],
        [0.68, 0.98, 0.05],
        [0.88, 0.93, 0.08],
        [0.97, 0.8, 0.09],
        [1, 0.64, 0.05]
      ],
      plan: [
        [0, 0.72],
        [0.05, 0.9],
        [0.16, 1],
        [0.86, 1],
        [0.96, 0.92],
        [1, 0.78]
      ],
      flank: [0.95, 1, 0.93, 0.74],
      lip: 0.16,
      cab: [
        [0.09, 0.9],
        [0.17, 1.2],
        [0.27, 1.43],
        [0.42, 1.52],
        [0.53, 1.5],
        [0.58, 1.43],
        [0.67, 0.96]
      ],
      mask: 'oo...o',
      posts: [0.34],
      cabWide: [0.88, 0.66]
    },
    detale: a => {
      a.lampa(1, 0.62, 0.52, 0.23, 0.2, {okragla: true, ramka: CHROM, out: 0.06, deep: 0.3})
      kratka(a, 1, 0.36, 0.78, 0.26, '#3b3d45', CHROM, 4)
      a.lampa(1, 0.45, 0.55, 0.1, 0.08, {okragla: true, color: '#f0902a', moc: 0.3})
      a.lampa(-1, 0.5, 0.48, 0.12, 0.2, {ramka: CHROM})
      a.zderzaki(CHROM, 0.3, 0.1, {out: 0.14})
      a.tablice(0.24, {out: 0.18, tyl: 0.45})
      a.nadkole(0.2, shade(a.color, 1.04), {to: 1.4, out: 0.02})
      a.nadkole(0.775, shade(a.color, 1.04), {to: 1.4, out: 0.02})
      // Drzwi otwierają się pod wiatr, stąd „kurołapka"
      a.drzwi([0.34, 0.63], [0.58])
      a.lusterka(0.64, 1.02, CHROM)
      a.drobne(() => a.box(0.86, 1.04, 0, 0.7, 0.02, 0.04, CHROM))
    }
  },

  warszawa: {
    k: {
      long: 4.67,
      wide: 1.72,
      axles: [0.215, 0.795],
      wheel: 0.34,
      tyre: 0.17,
      felga: {wzor: 'dekiel', color: '#c9b98e', bialy: true},
      low: 0.24,
      deck: [
        [0, 0.52, 0.06],
        [0.04, 0.72, 0.07],
        [0.14, 0.9, 0.05],
        [0.64, 1.04, 0.06],
        [0.84, 1.02, 0.12],
        [0.96, 0.9, 0.13],
        [1, 0.68, 0.08]
      ],
      plan: [
        [0, 0.66],
        [0.05, 0.84],
        [0.18, 1],
        [0.84, 1],
        [0.95, 0.9],
        [1, 0.72]
      ],
      flank: [0.94, 1, 0.92, 0.68],
      lip: 0.2,
      cab: [
        [0.03, 0.72],
        [0.1, 1.05],
        [0.2, 1.37],
        [0.31, 1.57],
        [0.42, 1.64],
        [0.54, 1.61],
        [0.59, 1.53],
        [0.67, 1.04]
      ],
      mask: '.oo...o',
      posts: [0.27, 0.44],
      panes: [
        [0.18, 0.28],
        [0.295, 0.435],
        [0.45, 0.62]
      ],
      cabWide: [0.86, 0.66]
    },
    detale: a => {
      a.lampa(1, 0.68, 0.56, 0.24, 0.21, {okragla: true, ramka: CHROM, out: 0.07, deep: 0.36})
      for (const [y, w] of [
        [0.4, 1.12],
        [0.5, 0.98],
        [0.6, 0.72]
      ] as const)
        a.srednie(() => a.naklejka(1, y, 0, w, 0.06, CHROM, {lift: 0.05, gloss: 0.9}))
      a.lampa(-1, 0.5, 0.44, 0.13, 0.13, {okragla: true, ramka: CHROM})
      a.zderzaki(CHROM, 0.3, 0.13, {out: 0.18})
      a.tablice(0.24, {out: 0.22, tyl: 0.44})
      a.nadkole(0.215, a.color, {to: 1.42, out: 0.03})
      a.nadkole(0.795, a.color, {to: 1.42, out: 0.03})
      a.drzwi([0.29, 0.44, 0.62], [0.32, 0.58])
      a.pas(0.2, 0.84, 0.3, 0.34, CHROM, {gloss: 0.9})
      a.lusterka(0.65, 1.1, CHROM)
      a.drobne(() => a.box(0.84, 1.14, 0, 0.9, 0.03, 0.05, CHROM))
    }
  },

  zuk: {
    k: {
      long: 4.32,
      wide: 1.82,
      axles: [0.18, 0.79],
      wheel: 0.34,
      tyre: 0.18,
      felga: {wzor: 'dekiel', color: '#d6d2c2'},
      low: 0.3,
      deck: [
        [0, 1.08],
        [0.72, 1.1],
        [0.86, 1.14, 0.03],
        [0.97, 1.02, 0.06],
        [1, 0.86, 0.04]
      ],
      plan: [
        [0, 0.97],
        [0.02, 1],
        [0.76, 1],
        [0.94, 0.94],
        [1, 0.8]
      ],
      flank: [0.98, 1, 0.99, 0.96],
      cab: [
        [0.002, 1.05],
        [0.006, 1.98],
        [0.03, 2.1],
        [0.58, 2.14],
        [0.7, 2.06],
        [0.74, 1.94],
        [0.87, 1.12]
      ],
      mask: '.....o',
      panes: [[0.62, 0.84]],
      cabWide: [0.96, 0.86],
      paint: (strip, _f, c) => (strip === 0 ? '#e9e2cf' : c)
    },
    detale: a => {
      // Pysk w żeberka
      a.srednie(() => {
        for (let i = 0; i < 5; i++) a.naklejka(1, 0.42 + i * 0.085, 0, 0.92, 0.04, i % 2 ? '#e9e2cf' : DARK, {lift: 0.03})
      })
      a.lampa(1, 0.62, 0.6, 0.24, 0.2, {okragla: true, ramka: CHROM, out: 0.05, deep: 0.3})
      a.lampa(1, 0.88, 0.62, 0.1, 0.07, {color: '#f0902a', moc: 0.3, deep: 0.3})
      a.lampa(-1, 0.6, 0.78, 0.1, 0.22)
      a.zderzaki('#e9e2cf', 0.36, 0.13, {out: 0.1})
      a.tablice(0.38, {out: 0.14, tyl: 0.44})
      a.pas(0.03, 0.76, 1.12, 1.16, '#e9e2cf', {lift: 0.05})
      a.drobne(() => {
        for (let i = 0; i < 7; i++) a.box(0.06 + i * 0.08, 1.2, 0.86, 0.05, 0.74, 0.03, shade(a.color, 0.86), {para: true})
        a.box(0.0, 1.0, 0, 0.03, 0.95, 0.03, DARK)
      })
      a.drzwi([0.6, 0.84], [0.64])
      a.lusterka(0.84, 1.3, CHROM, {out: 0.14, big: 1.3})
      // Skrzynki z jabłkami jadą na giełdę o trzeciej w nocy
      a.box(0.32, 2.12, 0, 1.3, 0.22, 1.1, '#b98a52', {top: '#c4392c', gloss: 0.1})
      a.drobne(() => {
        for (let i = 0; i < 4; i++) a.box(0.18 + i * 0.093, 2.115, 0, 0.04, 0.24, 1.13, '#8f6636')
      })
    }
  },

  nyska: {
    k: {
      long: 4.35,
      wide: 1.84,
      axles: [0.19, 0.81],
      wheel: 0.33,
      tyre: 0.18,
      felga: {wzor: 'dekiel', color: '#efe9d8'},
      low: 0.28,
      deck: [
        [0, 1.0, 0.02],
        [0.03, 1.12, 0.02],
        [0.86, 1.16, 0.03],
        [0.96, 1.08, 0.05],
        [1, 0.9, 0.05]
      ],
      plan: [
        [0, 0.84],
        [0.05, 0.97],
        [0.12, 1],
        [0.84, 1],
        [0.94, 0.94],
        [1, 0.76]
      ],
      flank: [0.94, 1, 0.98, 0.92],
      cab: [
        [0.012, 1.08],
        [0.04, 1.82],
        [0.1, 2.0],
        [0.3, 2.08],
        [0.66, 2.08],
        [0.78, 1.98],
        [0.83, 1.84],
        [0.945, 1.13]
      ],
      mask: 'o.....o',
      posts: [0.2, 0.4, 0.6, 0.77],
      cabWide: [0.93, 0.76],
      roof: '#f1ead8',
      frame: [0.2, 0.05],
      paint: (strip, _f, c) => (strip < 1 ? '#f1ead8' : c)
    },
    detale: a => {
      a.lampa(1, 0.62, 0.52, 0.26, 0.22, {okragla: true, ramka: CHROM, out: 0.05, deep: 0.35})
      // Uśmiech od 1958 roku
      a.srednie(() => {
        a.naklejka(1, 0.42, 0, 0.9, 0.14, DARK)
        a.naklejka(1, 0.47, 0, 0.84, 0.03, CHROM, {lift: 0.045})
      })
      a.naklejka(1, 0.96, 0, 0.5, 0.05, CHROM, {lift: 0.04})
      a.lampa(-1, 0.56, 0.62, 0.12, 0.2, {ramka: CHROM})
      a.zderzaki('#f1ead8', 0.32, 0.12, {out: 0.14})
      a.tablice(0.33, {out: 0.18, tyl: 0.42})
      a.pas(0.06, 0.92, 1.0, 1.035, '#f1ead8', {lift: 0.03})
      a.drzwi([0.6, 0.79], [0.63])
      a.lusterka(0.87, 1.36, CHROM, {out: 0.14, big: 1.2})
      a.drobne(() => a.box(0.9, 1.16, 0, 0.04, 0.75, 0.05, a.color, {taper: 1}))
      a.box(0.3, 2.08, 0, 0.34, 0.12, 0.4, '#d9d2bf')
    }
  },

  tarpan: {
    k: {
      long: 4.25,
      wide: 1.78,
      axles: [0.21, 0.8],
      wheel: 0.34,
      tyre: 0.18,
      felga: {wzor: 'dziury', color: '#e7e1d0'},
      low: 0.32,
      deck: [
        [0, 1.02],
        [0.36, 1.02],
        [0.7, 1.04, 0.01],
        [0.96, 0.98, 0.01],
        [1, 0.94]
      ],
      plan: [
        [0, 0.99],
        [0.02, 1],
        [0.98, 1],
        [1, 0.98]
      ],
      flank: [0.98, 1, 1, 0.95],
      lip: 0.05,
      cab: [
        [0.36, 1.0],
        [0.375, 1.7],
        [0.41, 1.76],
        [0.6, 1.76],
        [0.635, 1.7],
        [0.71, 1.0]
      ],
      mask: '....o',
      posts: [0.52],
      cabWide: [0.93, 0.84],
      pit: [0.02, 0.35, 0.6, '#8a7a5c']
    },
    detale: a => {
      a.naklejka(1, 0.62, 0, 1.6, 0.26, DARK)
      a.lampa(1, 0.65, 0.58, 0.26, 0.2, {okragla: true, ramka: CHROM})
      a.srednie(() => a.naklejka(1, 0.72, 0, 0.7, 0.06, '#e7e1d0', {lift: 0.05}))
      a.lampa(-1, 0.6, 0.76, 0.12, 0.24)
      a.zderzaki('#e7e1d0', 0.4, 0.13, {out: 0.1})
      a.tablice(0.42, {out: 0.14, tyl: 0.44})
      a.drzwi([0.38, 0.68], [0.44], DARK)
      a.lusterka(0.68, 1.14, DARK, {out: 0.12, big: 1.2})
      // Wraca z pola, a słoma zostaje na całej gminie
      for (const [f, z, y] of [
        [0.11, 0.38, 0.62],
        [0.11, -0.38, 0.62],
        [0.27, 0.38, 0.62],
        [0.27, -0.38, 0.62],
        [0.18, 0, 1.08]
      ] as const) {
        a.box(f, y, z, 0.62, 0.46, 0.7, '#dcb456', {top: '#ecca70', gloss: 0})
        a.drobne(() => a.box(f, y + 0.01, z, 0.05, 0.47, 0.72, '#a87a30', {gloss: 0}))
      }
      wycieraczki(a, 0.7, 1.08)
    }
  },

  lublin: {
    k: {
      long: 4.9,
      wide: 1.96,
      axles: [0.2, 0.83],
      wheel: 0.35,
      tyre: 0.2,
      felga: {wzor: 'dziury', color: '#c9ced6'},
      low: 0.32,
      deck: [
        [0, 1.14],
        [0.72, 1.16],
        [0.84, 1.16, 0.02],
        [0.98, 1.0, 0.03],
        [1, 0.92, 0.02]
      ],
      plan: [
        [0, 0.98],
        [0.02, 1],
        [0.9, 1],
        [1, 0.93]
      ],
      flank: [0.98, 1, 1, 0.97],
      nose: [0, 0, 0.03, 0.06],
      cab: [
        [0.004, 1.1],
        [0.012, 2.28],
        [0.03, 2.36],
        [0.62, 2.36],
        [0.68, 2.24],
        [0.87, 1.14]
      ],
      mask: '....o',
      panes: [[0.66, 0.82]],
      cabWide: [0.97, 0.88]
    },
    detale: a => {
      a.naklejka(1, 0.62, 0, 1.7, 0.24, PLASTIK)
      a.lampa(1, 0.64, 0.68, 0.32, 0.2)
      kratka(a, 1, 0.66, 0.84, 0.16, DARK, '#8b94a1', 3, 0.045)
      a.lampa(-1, 0.6, 0.86, 0.12, 0.36)
      a.zderzaki(PLASTIK, 0.34, 0.22, {out: 0.09})
      a.tablice(0.42, {out: 0.13, tyl: 0.48})
      a.pas(0.02, 0.96, 0.62, 0.72, PLASTIK, {gloss: 0.1})
      a.drzwi([0.4, 0.63, 0.83], [0.44, 0.67], DARK)
      a.lusterka(0.83, 1.28, DARK, {out: 0.14, big: 1.7})
      a.drobne(() => {
        a.box(0.0, 0.7, 0, 0.03, 1.5, 0.03, DARK)
        a.box(0.3, 1.24, 0.955, 1.4, 0.02, 0.02, shade(a.color, 0.7), {para: true})
      })
      a.box(0.42, 2.36, 0, 0.5, 0.12, 0.5, '#c9ced6')
      wycieraczki(a, 0.86, 1.2)
    }
  },

  ogorek: {
    k: {
      long: 8.3,
      wide: 2.26,
      axles: [0.24, 0.77],
      wheel: 0.47,
      tyre: 0.24,
      felga: {wzor: 'dziury', color: '#e8dfc4'},
      low: 0.36,
      crease: 0.75,
      deck: [
        [0, 0.98, 0.04],
        [0.02, 1.3, 0.04],
        [0.06, 1.42, 0.02],
        [0.94, 1.42, 0.02],
        [0.985, 1.28, 0.06],
        [1, 1.04, 0.06]
      ],
      plan: [
        [0, 0.66],
        [0.02, 0.84],
        [0.06, 0.98],
        [0.1, 1],
        [0.91, 1],
        [0.96, 0.96],
        [0.985, 0.84],
        [1, 0.62]
      ],
      flank: [0.92, 1, 0.99, 0.93],
      cab: [
        [0.012, 1.3],
        [0.035, 2.1],
        [0.075, 2.62],
        [0.15, 2.84],
        [0.4, 2.92],
        [0.72, 2.9],
        [0.86, 2.76],
        [0.925, 2.5],
        [0.985, 1.36]
      ],
      mask: '.o.....o',
      posts: [0.13, 0.24, 0.35, 0.46, 0.57, 0.68, 0.79, 0.9],
      cabWide: [0.93, 0.68],
      frame: [0.62, 0.06],
      roof: '#efe6cb',
      paint: (strip, _f, c) => (strip === 0 ? shade(c, 0.8) : c)
    },
    detale: a => {
      a.lampa(1, 0.68, 0.5, 0.26, 0.23, {okragla: true, ramka: CHROM, out: 0.06, deep: 0.5})
      kratka(a, 1, 0.52, 0.56, 0.36, DARK, CHROM, 4, 0.05)
      a.naklejka(1, 1.0, 0, 0.8, 0.06, '#efe6cb', {lift: 0.06})
      a.lampa(-1, 0.7, 0.5, 0.14, 0.24, {ramka: CHROM})
      a.zderzaki(CHROM, 0.42, 0.14, {out: 0.2})
      a.tablice(0.44, {out: 0.26, tyl: 0.5})
      a.pas(0.03, 0.97, 1.16, 1.24, '#efe6cb', {lift: 0.03})
      a.pas(0.03, 0.97, 0.75, 0.79, '#efe6cb', {lift: 0.03})
      a.look({gloss: 0.8}, () => {
        for (const f of [0.83, 0.3]) a.srednie(() => a.pas(f - 0.035, f + 0.035, 0.5, 1.3, shade(a.color, 0.86), {lift: 0.03}))
      })
      a.drzwi([0.795, 0.865, 0.265, 0.335])
      a.lusterka(0.95, 1.7, CHROM, {out: 0.2, big: 1.9})
      // Bagaże jadą na dachu, a kogut w koszu
      a.srednie(() => {
        for (const z of [0.52, -0.52]) a.box(0.42, 3.0, z, 3.2, 0.05, 0.05, CHROM)
        for (const f of [0.26, 0.42, 0.58]) a.box(f, 2.86, 0, 0.05, 0.15, 1.08, CHROM)
      })
      a.box(0.32, 2.94, 0.2, 0.8, 0.34, 0.6, '#a8683a', {top: '#bf7f4c', gloss: 0.1})
      a.box(0.43, 2.94, -0.12, 0.7, 0.26, 0.7, '#4f6f8f', {top: '#6587a8', gloss: 0.1})
      a.box(0.54, 2.94, 0.16, 0.6, 0.3, 0.5, '#d3b15c', {top: '#e4c776', gloss: 0.1})
    }
  }
}
