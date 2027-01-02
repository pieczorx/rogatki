import {shade, type Vec} from '../kit.ts'
import {write} from '../models/napisy.ts'
import {type Auto, CHROM, DARK, MX, MY, MZ, type Nadwozie, PLASTIK, type Projekt} from './nadwozie.ts'
import {kratka} from './swojskie.ts'

// Auta do roboty. Ciężarówki są odrobinę węższe niż naprawdę, bo inaczej nie zmieściłyby się na swoim pasie.

/** Napis na obu bokach, czytany od lewej z każdej strony */
export const napis = (a: Auto, f: number, y: number, z: number, text: string, h: number, color: string, fit: number): Auto =>
  a.srednie(() => {
    const o = {fit: fit * MX, bold: 1.3}
    a.look({}, () => {
      write(a.s, 0, a.x(f), y * MY, z * MZ, text, h * MY, color, o)
      write(a.s, 2, a.x(f), y * MY, -z * MZ, text, h * MY, color, o)
    })
  })

/** Kogut: dwa klosze i środek */
export const kogut = (a: Auto, f: number, y: number, w: number, l = '#3f7fff', r = l): Auto => {
  a.srednie(() => a.box(f, y, 0, 0.24, 0.05, w, DARK))
  a.box(f, y + 0.04, w * 0.29, 0.22, 0.14, w * 0.36, l, {neon: 0.9, taper: 0.85})
  a.box(f, y + 0.04, -w * 0.29, 0.22, 0.14, w * 0.36, r, {neon: 0.9, taper: 0.85})
  return a.srednie(() => a.box(f, y + 0.04, 0, 0.18, 0.1, w * 0.16, '#f4f1e8'))
}

/** Prostokąt po obu stronach zabudowy, z dala od osi o z metrów */
export const tafla = (
  a: Auto,
  f0: number,
  f1: number,
  y0: number,
  y1: number,
  z: number,
  color: string,
  o: {neon?: number; gloss?: number} = {}
): Auto =>
  a.look({gloss: 0.4, ...o}, () => {
    const p = (f: number, y: number): Vec => [a.x(f), y * MY, z * MZ]
    a.both(p(f0, y0), p(f1, y0), p(f1, y1), p(f0, y1), color)
  })

export const furgon = (long: number, o: Partial<Nadwozie>): Nadwozie => ({
  long,
  wide: 1.94,
  axles: [0.2, 0.83],
  wheel: 0.36,
  tyre: 0.21,
  felga: {wzor: 'dziury', color: '#b9bfc7'},
  low: 0.3,
  crease: 0.7,
  deck: [
    [0, 1.16],
    [0.76, 1.18],
    [0.87, 1.16, 0.03],
    [0.97, 0.98, 0.05],
    [1, 0.84, 0.03]
  ],
  plan: [
    [0, 0.97],
    [0.02, 1],
    [0.88, 1],
    [0.97, 0.94],
    [1, 0.84]
  ],
  flank: [0.97, 1, 1, 0.96],
  nose: [0, 0, 0.03, 0.08],
  cab: [
    [0.004, 1.12],
    [0.014, 2.4],
    [0.03, 2.5],
    [0.64, 2.5],
    [0.71, 2.34],
    [0.89, 1.14]
  ],
  mask: '....o',
  panes: [[0.69, 0.85]],
  cabWide: [0.96, 0.87],
  ...o
})

/** Szoferka ciężarówki: pudło z wielką szybą, a za nią rama pod zabudowę */
export const ciezarowka = (long: number, cabF: number, tall: number, axles: readonly number[], o: Partial<Nadwozie> = {}): Nadwozie => ({
  long,
  wide: 2.24,
  axles,
  wheel: 0.46,
  tyre: 0.28,
  felga: {wzor: 'dziury', color: '#c9ced6'},
  low: 0.46,
  crease: 0.8,
  deck: [
    [0, 0.92],
    [cabF - 0.004, 0.92],
    [cabF, 1.5],
    [0.985, 1.5, 0.02],
    [1, 1.46, 0.02]
  ],
  plan: [
    [0, 0.72],
    [cabF - 0.004, 0.72],
    [cabF, 1],
    [0.985, 1],
    [1, 0.93]
  ],
  flank: [0.98, 1, 1, 0.97],
  lip: 0.03,
  cab: [
    [cabF, 1.46],
    [cabF + 0.004, tall - 0.08],
    [cabF + 0.02, tall],
    [0.95, tall],
    [0.968, tall - 0.08],
    [0.995, 1.48]
  ],
  mask: '....o',
  panes: [[cabF + 0.045, 0.975]],
  cabWide: [0.97, 0.91],
  paint: (_s, f, c) => (f < cabF ? '#3a3d46' : c),
  ...o
})

export const pysk = (a: Auto, y = 0.7): void => {
  a.naklejka(1, y + 0.3, 0, 1.5, 0.3, DARK)
  a.srednie(() => {
    for (let i = 0; i < 3; i++) a.naklejka(1, y + 0.33 + i * 0.09, 0, 1.4, 0.03, '#8b94a1', {lift: 0.045})
  })
  a.lampa(1, y - 0.06, 0.78, 0.34, 0.2, {out: 0.1, deep: 0.3})
  a.zderzaki(shade(a.color, 0.95), 0.4, 0.34, {out: 0.07, tyl: false})
  a.lusterka(0.975, 1.7, DARK, {out: 0.16, big: 2.6})
  a.tablice(0.44, {out: 0.1, tyl: 0.6})
}

export const UZYTKOWE: Record<string, Projekt> = {
  sprinterek: {
    k: furgon(5.4, {}),
    detale: a => {
      a.naklejka(1, 0.62, 0, 1.0, 0.2, DARK)
      a.srednie(() => a.naklejka(1, 0.71, 0, 0.94, 0.03, CHROM, {lift: 0.045}))
      a.lampa(1, 0.64, 0.72, 0.26, 0.26, {deep: 0.4})
      a.lampa(-1, 0.7, 0.88, 0.12, 0.42)
      a.zderzaki(PLASTIK, 0.32, 0.24, {out: 0.07})
      a.tablice(0.4, {out: 0.1, tyl: 0.42})
      a.pas(0.02, 0.96, 0.62, 0.7, PLASTIK, {gloss: 0.1})
      a.drzwi([0.42, 0.66, 0.85], [0.46, 0.7], DARK)
      a.lusterka(0.85, 1.3, DARK, {out: 0.14, big: 1.8})
      a.drobne(() => {
        a.box(0.0, 0.7, 0, 0.03, 1.6, 0.03, DARK)
        a.box(0.3, 1.3, 0.945, 1.5, 0.02, 0.02, DARK, {para: true})
      })
      // Drabina, bo dostawczak bez drabiny to tylko duże auto
      a.srednie(() => {
        for (const m of [0.3, 0.62]) a.box(0.32, 2.62, m, 3.2, 0.05, 0.05, CHROM)
        for (const f of [0.1, 0.32, 0.54]) a.box(f, 2.5, 0.2, 0.06, 0.12, 1.2, DARK)
      })
      a.drobne(() => {
        for (let i = 0; i < 9; i++) a.box(0.06 + i * 0.065, 2.62, 0.46, 0.05, 0.04, 0.32, CHROM)
      })
    }
  },

  kurier: {
    k: furgon(5.1, {
      wide: 1.96,
      cab: [
        [0.004, 1.12],
        [0.012, 2.46],
        [0.03, 2.56],
        [0.62, 2.56],
        [0.69, 2.38],
        [0.88, 1.14]
      ],
      panes: [[0.67, 0.84]],
      under: '#3a2f2a'
    }),
    detale: a => {
      const brown = '#4a3428'
      a.naklejka(1, 0.62, 0, 1.0, 0.18, brown)
      a.lampa(1, 0.64, 0.72, 0.26, 0.24, {deep: 0.4})
      a.lampa(-1, 0.7, 0.88, 0.12, 0.4)
      a.zderzaki(brown, 0.32, 0.24, {out: 0.07})
      a.tablice(0.4, {out: 0.1, tyl: 0.42})
      a.lusterka(0.84, 1.3, brown, {out: 0.14, big: 1.8})
      a.drzwi([0.64, 0.84], [0.68], DARK)
      const side = a.cabHalf(1.9 * MY) / MZ + 0.022
      tafla(a, 0.04, 0.61, 1.24, 1.32, a.cabHalf(1.24 * MY) / MZ + 0.012, brown)
      napis(a, 0.325, 2.05, side - 0.012, 'NIKOGO NIE BYŁO', 0.3, brown, 2.7)
      napis(a, 0.325, 1.62, side + 0.012, 'AWIZO EKSPRES', 0.24, '#fdf6e4', 2.3)
      // Paczka, która wypadnie na pierwszym zakręcie
      a.box(0.18, 2.57, 0.2, 0.62, 0.4, 0.6, '#c99a5c', {gloss: 0})
      a.box(0.33, 2.57, -0.26, 0.5, 0.28, 0.5, '#b98a4e', {gloss: 0})
      a.drobne(() => {
        a.box(0.18, 2.572, 0.2, 0.1, 0.404, 0.61, '#ecdcb4', {gloss: 0.3})
        a.box(0.33, 2.572, -0.26, 0.08, 0.284, 0.51, '#ecdcb4', {gloss: 0.3})
      })
    }
  },

  taksowka: {
    k: {
      long: 4.75,
      wide: 1.84,
      axles: [0.2, 0.81],
      wheel: 0.35,
      tyre: 0.24,
      felga: {wzor: 'dekiel', color: '#d9dde4'},
      low: 0.21,
      deck: [
        [0, 0.9, 0.02],
        [0.03, 1.0, 0.02],
        [0.2, 1.02, 0.03],
        [0.7, 1.0, 0.04],
        [0.94, 0.94, 0.05],
        [1, 0.78, 0.03]
      ],
      plan: [
        [0, 0.9],
        [0.04, 0.99],
        [0.5, 1],
        [0.93, 0.99],
        [1, 0.88]
      ],
      lip: 0.1,
      cab: [
        [0.15, 0.98],
        [0.22, 1.4],
        [0.28, 1.5],
        [0.47, 1.53],
        [0.55, 1.45],
        [0.69, 0.97]
      ],
      posts: [0.28, 0.44],
      cabWide: [0.89, 0.74]
    },
    detale: a => {
      const czarny = '#1d1e24'
      kratka(a, 1, 0.48, 0.9, 0.24, DARK, CHROM, 5)
      for (const z of [0.72, 0.48]) a.lampa(1, 0.54, z, 0.2, 0.19, {okragla: true, ramka: CHROM})
      a.lampa(-1, 0.6, 0.66, 0.3, 0.2, {deep: 0.3})
      a.zderzaki(czarny, 0.28, 0.2, {out: 0.1})
      a.tablice(0.3, {out: 0.15, tyl: 0.58})
      // Szachownica przez cały bok: po niej poznaje się taksówkę z drugiego końca ulicy
      a.pas(0.05, 0.95, 0.62, 0.82, '#fdf6e4')
      a.srednie(() => {
        const n = 18
        for (let i = 0; i < n; i++) {
          const f = 0.05 + (i * 0.9) / n
          a.pas(f, f + 0.9 / n, i % 2 ? 0.62 : 0.72, i % 2 ? 0.72 : 0.82, czarny, {lift: 0.03})
        }
      })
      a.drzwi([0.27, 0.44, 0.63], [0.31, 0.49], DARK)
      a.lusterka(0.65, 1.04, czarny)
      // Wlot na masce i rury za drzwiami: coś musi ją tak pchać
      a.bevel(0.81, 0.96, 0, 0.66, 0.2, 0.52, czarny, 0.06)
      a.srednie(() => a.box(0.885, 1.0, 0, 0.05, 0.12, 0.4, '#ff8a2a', {neon: 0.35}))
      for (const z of [0.5, -0.5]) a.box(-0.012, 0.28, z, 0.34, 0.13, 0.16, CHROM)
      // Lampa na dachu, większa niż trzeba. Stoi za głową kierowcy, bo z jego oczu zasłaniałaby pół nieba.
      const lampa = 0.4
      a.box(lampa, 1.53, 0, 0.34, 0.1, 1.0, czarny)
      a.box(lampa, 1.62, 0, 0.26, 0.24, 0.92, '#fff0b8', {neon: 0.95, taper: 0.9})
      a.srednie(() => {
        a.look({}, () => {
          write(a.s, 1, a.x(lampa) + 0.132 * MX, 1.745 * MY, 0, 'TAXI', 0.17 * MY, czarny, {fit: 0.8 * MZ, bold: 1.5})
          write(a.s, 3, a.x(lampa) - 0.132 * MX, 1.745 * MY, 0, 'TAXI', 0.17 * MY, czarny, {fit: 0.8 * MZ, bold: 1.5})
        })
      })
      // Walizka, która była tu przed autem, przywiązana sznurkiem
      a.box(0.3, 1.51, 0.08, 0.42, 0.14, 0.86, '#8a5a34', {gloss: 0.1})
      a.srednie(() => {
        a.box(0.3, 1.508, -0.16, 0.435, 0.155, 0.05, '#e9dcb8')
        a.box(0.3, 1.508, 0.3, 0.435, 0.155, 0.05, '#e9dcb8')
      })
      // Spojler to deska do prasowania: szpic z jednej strony, pokrowiec w paski i nogi na krzyż
      a.box(0.055, 1.44, -0.04, 0.44, 0.06, 1.72, '#4f9fc9', {gloss: 0.1})
      a.box(0.055, 1.44, 0.9, 0.3, 0.06, 0.2, '#4f9fc9', {gloss: 0.1})
      a.srednie(() => {
        for (const z of [-0.7, -0.42, -0.14, 0.14, 0.42, 0.7]) a.box(0.055, 1.445, z, 0.446, 0.064, 0.09, '#fdf6e4', {gloss: 0.1})
      })
      for (const z of [0.45, -0.45]) a.box(0.06, 0.98, z, 0.07, 0.48, 0.05, CHROM)
      // Łokieć kierowcy za oknem; w kraciastej koszuli, jakiejkolwiek pory roku
      a.srednie(() => {
        a.box(0.53, 1.0, -0.94, 0.5, 0.13, 0.15, '#b8402f', {gloss: 0})
        a.box(0.585, 1.0, -0.94, 0.14, 0.12, 0.13, '#eab98f', {gloss: 0})
      })
      a.drobne(() => a.box(0.5, 1.004, -0.945, 0.06, 0.134, 0.154, '#3d2a24', {gloss: 0}))
    }
  },

  radiowoz: {
    k: {
      long: 4.55,
      wide: 1.8,
      axles: [0.2, 0.805],
      wheel: 0.33,
      tyre: 0.21,
      felga: {wzor: 'szprychy', color: '#b9bfc7'},
      low: 0.19,
      deck: [
        [0, 0.86, 0.02],
        [0.025, 1.0, 0.02],
        [0.72, 0.98, 0.03],
        [0.93, 0.82, 0.06],
        [1, 0.62, 0.03]
      ],
      nose: [0, 0, 0.05, 0.1],
      cab: [
        [0.02, 0.97],
        [0.09, 1.36],
        [0.17, 1.48],
        [0.46, 1.5],
        [0.54, 1.43],
        [0.74, 0.95]
      ],
      posts: [0.22, 0.42],
      cabWide: [0.89, 0.72],
      tint: '#22303b'
    },
    detale: a => {
      const blue = '#1f56a8'
      a.naklejka(1, 0.46, 0, 0.8, 0.16, DARK)
      a.skos([
        [0.985, 0.6, 0.5],
        [0.945, 0.64, 0.8],
        [0.92, 0.8, 0.8],
        [0.96, 0.72, 0.52]
      ])
      a.lampa(-1, 0.7, 0.68, 0.3, 0.18, {deep: 0.3})
      a.zderzaki(shade(a.color, 0.95), 0.24, 0.22, {out: 0.06})
      a.tablice(0.28, {out: 0.1, tyl: 0.62})
      a.pas(0.03, 0.95, 0.58, 0.84, blue)
      a.srednie(() => a.pas(0.03, 0.95, 0.53, 0.565, '#f4f7ff'))
      napis(a, 0.5, 0.71, a.bok(0.5, 0.71) / MZ + 0.028, 'POLICJA', 0.17, '#f4f7ff', 1.1)
      a.srednie(() => {
        a.box(0.83, 0.955, 0, 0.62, 0.03, 1.1, blue)
        a.look({}, () => write(a.s, 1, a.czolo(1, 0.36) + 0.008, 0.66 * MY, 0, 'POLICJA', 0.07 * MY, blue, {fit: 0.7 * MZ}))
      })
      a.drzwi([0.23, 0.43, 0.69], [0.28, 0.48], DARK)
      a.lusterka(0.7, 1.02, blue)
      kogut(a, 0.4, 1.51, 1.1, '#3f7fff', '#3f7fff')
      a.drobne(() => a.box(0.22, 1.49, 0.2, 0.02, 0.4, 0.02, DARK))
    }
  },

  smieciarka: {
    k: ciezarowka(7.0, 0.745, 2.5, [0.17, 0.32, 0.85], {under: '#3a3d46'}),
    detale: a => {
      const c = a.color
      a.bevel(0.42, 0.95, 0, 4.3, 1.85, 2.2, c, 0.2, shade(c, 1.12))
      a.srednie(() => {
        for (const f of [0.2, 0.32, 0.44, 0.56, 0.68]) a.box(f, 1.0, 1.1, 0.12, 1.7, 0.06, shade(c, 0.82), {para: true})
      })
      // Paszcza z tyłu: naciska, mieli i nie pyta o segregację
      a.bevel(0.06, 0.72, 0, 1.1, 2.1, 2.16, shade(c, 0.86), 0.16)
      a.box(-0.018, 0.9, 0, 0.12, 0.9, 1.7, '#1d1e24')
      a.box(-0.03, 0.72, 0, 0.3, 0.16, 1.8, '#f0bf2a')
      a.box(-0.075, 0.5, 0.42, 0.55, 0.78, 0.6, '#2f8a5c', {taper: 1.12, top: '#256e49'})
      a.srednie(() => a.box(-0.075, 1.28, 0.42, 0.62, 0.08, 0.7, '#256e49'))
      pysk(a, 0.66)
      a.lampa(-1, 0.5, 0.92, 0.2, 0.16, {out: 0.1})
      kogut(a, 0.87, 2.5, 1.2, '#ffa02a')
      a.drzwi([0.775, 0.97], [0.8], DARK)
      napis(a, 0.44, 2.2, 1.135, 'PO SZÓSTEJ', 0.34, '#fdf6e4', 3)
      a.srednie(() => tafla(a, 0.19, 0.7, 1.12, 1.3, 1.137, '#fdf6e4'))
      a.srednie(() => {
        for (const m of [0.95]) a.box(0.0, 0.42, m, 0.3, 0.05, 0.3, '#8b94a1', {para: true})
      })
      bloto(a, [0.17, 0.32])
    }
  },

  strazak: {
    k: ciezarowka(7.4, 0.66, 2.5, [0.21, 0.83], {
      panes: [
        [0.69, 0.8],
        [0.825, 0.975]
      ],
      under: '#f4f1e8'
    }),
    detale: a => {
      const c = a.color
      a.bevel(0.33, 0.8, 0, 4.7, 1.8, 2.22, c, 0.08, shade(c, 1.1))
      // Żaluzje schowków, a w nich wszystko oprócz kota
      a.srednie(() => {
        for (const [f0, f1] of [
          [0.03, 0.14],
          [0.29, 0.43],
          [0.45, 0.62]
        ] as const) {
          tafla(a, f0, f1, 1.02, 2.2, 1.125, '#c3cad2', {gloss: 0.7})
          a.drobne(() => {
            for (let i = 1; i < 7; i++) tafla(a, f0, f1, 1.02 + i * 0.17, 1.045 + i * 0.17, 1.135, '#8b94a1')
          })
        }
        tafla(a, 0.02, 0.645, 2.28, 2.42, 1.13, '#f0e02a')
        tafla(a, 0.67, 0.985, 1.06, 1.2, 1.135, '#f0e02a')
      })
      pysk(a, 0.66)
      a.lampa(-1, 0.6, 0.8, 0.2, 0.2, {out: 0.1})
      a.box(-0.002, 0.95, 0, 0.1, 1.4, 1.5, '#c3cad2')
      // Drabina na dachu, sięga do gałęzi z kotem
      a.srednie(() => {
        for (const m of [0.3, -0.3]) a.box(0.38, 2.78, m, 5.8, 0.09, 0.07, '#dfe5ea')
        for (const f of [0.1, 0.36, 0.6]) a.box(f, 2.56, 0, 0.1, 0.22, 0.7, '#8b94a1')
      })
      a.drobne(() => {
        for (let i = 0; i < 14; i++) a.box(0.02 + i * 0.055, 2.79, 0, 0.06, 0.06, 0.58, '#dfe5ea')
      })
      a.srednie(() => a.walec(0.05, 2.72, 0.72, 0.16, 0.24, '#c4392c', {along: 'z', cap: '#e6dfc9', sides: 8}))
      kogut(a, 0.88, 2.5, 1.7)
      a.drzwi([0.68, 0.81, 0.97], [0.71, 0.84], CHROM)
      napis(a, 0.745, 1.32, 1.145, 'STRAŻ', 0.2, '#fdf6e4', 1)
      a.look({neon: 0.8}, () => a.srednie(() => a.box(0.01, 2.6, 0.8, 0.2, 0.14, 0.2, '#3f7fff', {para: true, neon: 0.8})))
      bloto(a, [0.21])
    }
  },

  autobus: {
    k: {
      long: 8.8,
      wide: 2.26,
      axles: [0.26, 0.745],
      wheel: 0.45,
      tyre: 0.25,
      felga: {wzor: 'dziury', color: '#b9bfc7'},
      low: 0.28,
      crease: 0.7,
      deck: [
        [0, 1.02],
        [0.01, 1.08],
        [0.99, 1.06],
        [1, 1.0]
      ],
      plan: [
        [0, 0.93],
        [0.012, 1],
        [0.985, 1],
        [1, 0.93]
      ],
      flank: [0.98, 1, 1, 0.985],
      lip: 0.02,
      cab: [
        [0.003, 1.04],
        [0.008, 2.72],
        [0.025, 2.86],
        [0.965, 2.86],
        [0.985, 2.7],
        [0.998, 1.04]
      ],
      mask: '....o',
      posts: [0.14, 0.27, 0.4, 0.53, 0.66, 0.79, 0.91],
      cabWide: [0.985, 0.93],
      frame: [0.28, 0.04],
      roof: '#f4f1e8',
      tint: '#2f4656'
    },
    detale: a => {
      // Tylna ściana: silnik i reklama pierogów
      a.naklejka(1, 0.44, 0, 1.4, 0.14, DARK)
      a.lampa(1, 0.56, 0.78, 0.36, 0.17, {out: 0.03, deep: 0.3})
      a.lampa(-1, 0.6, 0.9, 0.14, 0.4)
      a.zderzaki(shade(a.color, 0.7), 0.3, 0.2, {out: 0.05})
      a.tablice(0.34, {out: 0.08, tyl: 0.36})
      a.pas(0.01, 0.99, 0.94, 1.0, '#f4f1e8')
      a.pas(0.01, 0.99, 0.3, 0.42, shade(a.color, 0.62))
      // Drzwi po prawej, bo przystanek jest po prawej
      const right = (f0: number, f1: number): void => {
        const z = a.half(0.5) + 0.004
        const [p, q, y0, y1] = [a.x(f0), a.x(f1), 0.34 * MY, 2.5 * MY]
        const zt = a.cabHalf(y1) + 0.005
        a.look({gloss: 0.9}, () => {
          a.s.quad([p, y0, z], [q, y0, z], [q, 1.04 * MY, z], [p, 1.04 * MY, z], '#7fa3b4')
          a.s.quad([p, 1.04 * MY, z], [q, 1.04 * MY, z], [q, y1, zt], [p, y1, zt], '#7fa3b4')
        })
        a.drobne(() => {
          const m = (p + q) / 2
          a.s.quad(
            [m - 0.0025, y0, z + 0.001],
            [m + 0.0025, y0, z + 0.001],
            [m + 0.0025, 1.04 * MY, z + 0.001],
            [m - 0.0025, 1.04 * MY, z + 0.001],
            DARK
          )
          a.s.quad(
            [m - 0.0025, 1.04 * MY, z + 0.001],
            [m + 0.0025, 1.04 * MY, z + 0.001],
            [m + 0.0025, y1, zt + 0.001],
            [m - 0.0025, y1, zt + 0.001],
            DARK
          )
        })
      }
      a.srednie(() => {
        right(0.875, 0.965)
        right(0.42, 0.53)
        right(0.08, 0.17)
      })
      a.look({neon: 0.95}, () => {
        const x = a.x(0.983) + 0.004
        a.s.quad([x, 2.48 * MY, 0.115], [x, 2.48 * MY, -0.115], [x - 0.004, 2.72 * MY, -0.11], [x - 0.004, 2.72 * MY, 0.11], '#2a2118')
        a.srednie(() => write(a.s, 1, x + 0.002, 2.6 * MY, 0, '0 PĘTLA', 0.17 * MY, '#ffb84a', {fit: 0.2}))
      })
      a.lusterka(0.985, 2.0, DARK, {out: 0.16, big: 2})
      for (const f of [0.3, 0.72]) a.bevel(f, 2.86, 0, 1.6, 0.22, 1.3, '#dcd8cc', 0.06)
      napis(a, 0.605, 0.68, 1.15, 'KANAR NIE ŚPI', 0.22, '#f4f1e8', 1.25)
    }
  },

  tirowicz: {
    k: ciezarowka(11.4, 0.8, 3.0, [0.075, 0.16, 0.63, 0.9], {
      felga: {wzor: 'dziury', color: '#d6d9dd'},
      deck: [
        [0, 0.98],
        [0.55, 0.98],
        [0.56, 0.86],
        [0.796, 0.86],
        [0.8, 1.6],
        [0.985, 1.6, 0.02],
        [1, 1.56, 0.02]
      ],
      cab: [
        [0.8, 1.56],
        [0.802, 2.9],
        [0.812, 3.02],
        [0.93, 3.02],
        [0.955, 2.7],
        [0.996, 1.58]
      ],
      panes: [[0.87, 0.978]]
    }),
    detale: a => {
      // Naczepa pełna mrożonych pierogów
      const box = '#f4f1e8'
      a.bevel(0.385, 1.06, 0, 8.6, 2.14, 2.22, box, 0.05, '#e6e2d6')
      tafla(a, 0.012, 0.758, 1.12, 1.4, 1.118, a.color)
      napis(a, 0.385, 2.36, 1.12, 'PIEROGI NON STOP', 0.62, a.color, 7.4)
      a.srednie(() => {
        a.box(0.004, 1.12, 0, 0.05, 2.0, 0.05, '#8b94a1')
        for (const m of [0.5]) a.box(0.004, 1.12, m, 0.06, 2.0, 0.04, '#c3cad2', {para: true})
        a.box(0.4, 0.5, 1.04, 3.0, 0.42, 0.05, '#c3cad2', {para: true})
        a.box(0.767, 2.3, 0, 0.34, 0.8, 1.4, '#c3cad2')
        a.box(0.72, 0.42, 1.0, 1.0, 0.46, 0.2, CHROM, {para: true, gloss: 0.8})
      })
      pysk(a, 0.72)
      kratka(a, 1, 1.02, 1.5, 0.44, DARK, CHROM, 4, 0.05)
      a.lampa(-1, 0.66, 0.84, 0.3, 0.16, {out: 0.06})
      a.srednie(() => {
        a.box(0.905, 3.0, 0, 0.5, 0.5, 1.7, a.color, {taper: 0.72, taperZ: 0.92})
        a.walec(0.806, 2.0, 1.02, 0.07, 0.1, CHROM, {para: true})
      })
      for (const m of [1, -1])
        a.s.as({season: 'czysty', gloss: 0.8}, q =>
          q.cylinder(a.x(0.79), 1.0 * MY, m * 0.96 * MZ, 0.011, 2.4 * MY, CHROM, {sides: a.detal ? 4 : 6, top: '#15161a'})
        )
      a.look({neon: 0.6}, () =>
        a.srednie(() => {
          for (const z of [0, 0.36, 0.72]) a.box(0.93, 3.03, z, 0.1, 0.07, 0.14, '#ffb84a', {para: z > 0, neon: 0.6})
        })
      )
      a.drzwi([0.815, 0.97], [0.84], CHROM)
      bloto(a, [0.075, 0.16, 0.63])
    }
  }
}

/** Jeżdżą po mieście same, a w salonie osobliwości stoją na sprzedaż */
export const ULICZNE: Record<string, Projekt> = {
  karetka: {
    k: furgon(5.3, {roof: '#f7f5ee'}),
    detale: a => {
      const red = '#cf3a2e'
      a.naklejka(1, 0.62, 0, 1.0, 0.2, DARK)
      a.lampa(1, 0.64, 0.72, 0.26, 0.26, {deep: 0.4})
      a.lampa(-1, 0.7, 0.88, 0.12, 0.42)
      a.zderzaki('#e6e2d6', 0.32, 0.24, {out: 0.07})
      a.tablice(0.4, {out: 0.1, tyl: 0.42})
      a.pas(0.02, 0.96, 0.72, 0.95, red)
      a.lusterka(0.85, 1.3, red, {out: 0.14, big: 1.8})
      const side = a.cabHalf(1.8 * MY) / MZ + 0.03
      tafla(a, 0.29, 0.33, 1.4, 2.2, side, red)
      tafla(a, 0.24, 0.38, 1.67, 1.93, side + 0.004, red)
      a.srednie(() => tafla(a, 0.46, 0.6, 1.62, 2.1, side, '#3f5c70', {gloss: 0.9}))
      kogut(a, 0.6, 2.5, 1.5)
    }
  },
  lodziarka: {
    k: furgon(4.8, {roof: '#f4a9bd', panes: [[0.67, 0.85]]}),
    detale: a => {
      a.lampa(1, 0.64, 0.7, 0.24, 0.22, {okragla: true, deep: 0.4, ramka: CHROM})
      a.lampa(-1, 0.7, 0.88, 0.12, 0.3)
      a.zderzaki('#f4a9bd', 0.32, 0.24, {out: 0.07})
      a.tablice(0.4, {out: 0.1, tyl: 0.42})
      a.pas(0.02, 0.96, 0.62, 0.86, '#f4a9bd')
      a.lusterka(0.85, 1.3, CHROM, {out: 0.14, big: 1.6})
      // Okienko, w którym zawsze brakuje pistacjowych
      const side = a.cabHalf(1.7 * MY) / MZ + 0.02
      tafla(a, 0.14, 0.52, 1.36, 2.02, side, '#5a4a52')
      a.srednie(() => {
        a.box(0.33, 1.3, side + 0.06, 1.95, 0.05, 0.2, '#fbeef0', {para: true})
        const n = 6
        for (let i = 0; i < n; i++)
          a.box(0.17 + (i * 0.32) / (n - 1), 2.04, side + 0.1, 0.33, 0.1, 0.3, i % 2 ? '#fbeef0' : '#f07a96', {para: true})
      })
      a.look({gloss: 0.1}, () => {
        const [x, y] = [a.x(0.33), 2.5 * MY]
        a.s.cylinder(x, y, 0, 0.02, 0.1, '#d8a25a', {r2: 0.052, sides: a.detal ? 5 : 8})
        a.s.ico(x, y + 0.128, 0, 0.056, '#f7b8c8', {seed: 2, detail: a.detal ? 0 : 1})
        a.s.ico(x + 0.006, y + 0.185, 0.004, 0.038, '#fff3dc', {seed: 3})
        a.srednie(() => a.s.ico(x + 0.008, y + 0.222, 0.004, 0.011, '#cf3a2e', {seed: 4}))
      })
    }
  }
}

/** Chlapacze nad kołami na odkrytej ramie */
export function bloto(a: Auto, fs: readonly number[]): void {
  a.srednie(() => {
    for (const f of fs) a.box(f, 1.0, 0.9, 1.1, 0.05, 0.34, DARK, {para: true, taper: 0.9, gloss: 0.1})
  })
}
