import {shade, type Vec} from '../kit.ts'
import {type Auto, CHROM, DARK, MX, MY, MZ, type Nadwozie, type Projekt} from './nadwozie.ts'

// Prąd i wodór: czysto, gładko i bez rury wydechowej

/** Cienka listwa świetlna na całą szerokość */
const listwa = (a: Auto, dir: 1 | -1, y: number, w: number, h = 0.05, color?: string): Auto =>
  a.lampa(dir, y, 0, w, h, {moc: 0.8, out: 0.04, deep: 0.2, ...(color ? {color} : {})})

/** Skośne lampy na zaokrąglonych rogach maski: cztery punkty [f, y, z w metrach] */
const skos = (a: Auto, pts: readonly [Vec, Vec, Vec, Vec], color = '#f4f7ff', neon = 0.75): Auto =>
  a.look({neon, gloss: 0.9}, () => {
    const p = ([f, y, z]: Vec): Vec => [a.x(f), y * MY, z * MZ]
    const [q, r, u, v] = pts
    a.both(p(q), p(r), p(u), p(v), color)
  })

/** Gładki nos bez grilla: wszystkie Teslunie mają tę samą minę */
const teslunia = (long: number, wide: number, tall: number, o: Partial<Nadwozie>): Nadwozie => ({
  long,
  wide,
  axles: [0.2, 0.805],
  wheel: 0.35,
  tyre: 0.25,
  felga: {wzor: 'aero', color: '#b9bfc7'},
  low: 0.18,
  crease: 0.56,
  deck: [
    [0, 0.8, 0.03],
    [0.03, 0.98, 0.02],
    [0.16, 1.0, 0.01],
    [0.7, 0.92, 0.03],
    [0.9, 0.78, 0.05],
    [1, 0.56, 0.04]
  ],
  plan: [
    [0, 0.82],
    [0.05, 0.96],
    [0.16, 1],
    [0.86, 1],
    [0.95, 0.91],
    [1, 0.74]
  ],
  nose: [0.02, 0, 0.03, 0.1],
  cab: [
    [0.07, 0.95],
    [0.24, tall - 0.12],
    [0.36, tall - 0.01],
    [0.46, tall],
    [0.55, tall - 0.06],
    [0.75, 0.88]
  ],
  mask: 'ooooo',
  posts: [0.27, 0.45],
  cabWide: [0.88, 0.66],
  tint: '#22303b',
  front: '#3a5566',
  ...o
})

const teslowe = (a: Auto, y = 0.6): void => {
  skos(a, [
    [0.985, y - 0.06, 0.5],
    [0.945, y - 0.01, 0.8],
    [0.9, y + 0.16, 0.85],
    [0.95, y + 0.05, 0.58]
  ])
  a.naklejka(1, 0.22, 0, 1.0, 0.1, DARK)
  a.tablice(0.36, {out: 0.05, tyl: 0.6})
  a.srednie(() => a.pas(0.29, 0.72, 0.2, 0.26, DARK))
}

export const PRAD: Record<string, Projekt> = {
  'teslunia-s': {
    k: teslunia(4.97, 1.94, 1.44, {
      cab: [
        [0.05, 0.98],
        [0.25, 1.32],
        [0.36, 1.43],
        [0.46, 1.44],
        [0.54, 1.38],
        [0.72, 0.9]
      ]
    }),
    detale: a => {
      teslowe(a)
      a.lampa(-1, 0.72, 0.56, 0.5, 0.11, {deep: 0.4})
      a.srednie(() => a.naklejka(-1, 0.86, 0, 1.1, 0.035, CHROM, {gloss: 0.9}))
      a.spojler(0.03, 1.04, 1.3, 0.14, '#23252c', {nogi: 0.5})
      a.drzwi([0.28, 0.45, 0.68], [0.33, 0.5])
      a.lusterka(0.69, 0.98)
    }
  },

  'teslunia-3': {
    k: teslunia(4.69, 1.85, 1.46, {
      deck: [
        [0, 0.82, 0.02],
        [0.03, 1.0, 0.02],
        [0.17, 1.02, 0.01],
        [0.7, 0.92, 0.04],
        [0.9, 0.76, 0.07],
        [1, 0.52, 0.05]
      ],
      cab: [
        [0.14, 0.99],
        [0.27, 1.34],
        [0.37, 1.44],
        [0.46, 1.46],
        [0.55, 1.39],
        [0.75, 0.88]
      ]
    }),
    detale: a => {
      teslowe(a, 0.58)
      a.lampa(-1, 0.76, 0.62, 0.34, 0.13, {deep: 0.4})
      a.drzwi([0.29, 0.46, 0.7], [0.34, 0.51], DARK)
      a.lusterka(0.71, 0.98, DARK)
    }
  },

  'teslunia-y': {
    k: teslunia(4.75, 1.92, 1.64, {
      low: 0.22,
      wheel: 0.37,
      deck: [
        [0, 0.88, 0.02],
        [0.03, 1.1, 0.02],
        [0.16, 1.12, 0.01],
        [0.7, 1.0, 0.04],
        [0.9, 0.84, 0.07],
        [1, 0.58, 0.05]
      ],
      cab: [
        [0.03, 1.08],
        [0.15, 1.42],
        [0.3, 1.6],
        [0.43, 1.64],
        [0.54, 1.57],
        [0.75, 0.97]
      ]
    }),
    detale: a => {
      teslowe(a, 0.64)
      a.lampa(-1, 0.86, 0.64, 0.34, 0.13, {deep: 0.4})
      a.spojler(0.05, 1.18, 1.3, 0.16, '#23252c', {nogi: 0.5})
      a.drzwi([0.27, 0.46, 0.7], [0.32, 0.51], DARK)
      a.lusterka(0.71, 1.06, DARK)
      // Kabel do domu sąsiada
      a.drobne(() =>
        a.look({gloss: 0.2}, () =>
          a.s.tube(
            [
              [a.x(0.13), 0.12, -0.143],
              [a.x(0.1), 0.06, -0.17],
              [a.x(0.03), 0.01, -0.175],
              [a.x(-0.02), 0.008, -0.13]
            ],
            0.005,
            '#3fbf7f',
            {sides: 4}
          )
        )
      )
    }
  },

  'teslunia-x': {
    k: teslunia(5.04, 1.98, 1.7, {
      low: 0.24,
      wheel: 0.38,
      deck: [
        [0, 0.88, 0.02],
        [0.03, 1.08, 0.02],
        [0.7, 1.02, 0.04],
        [0.9, 0.88, 0.06],
        [1, 0.62, 0.05]
      ],
      cab: [
        [0.03, 1.06],
        [0.16, 1.46],
        [0.3, 1.66],
        [0.43, 1.7],
        [0.54, 1.62],
        [0.74, 0.99]
      ],
      posts: [0.23, 0.45],
      panes: [
        [0.05, 0.215],
        [0.47, 0.72]
      ]
    }),
    detale: a => {
      teslowe(a, 0.66)
      a.lampa(-1, 0.84, 0.56, 0.5, 0.12, {deep: 0.4})
      a.drzwi([0.46, 0.68], [0.5])
      a.lusterka(0.7, 1.08)
      // Tylne drzwi jak skrzydła mewy: otwierają się nawet w garażu, raz
      const [x0, x1] = [a.x(0.235), a.x(0.45)]
      const [yb, yd, yr] = [0.27 * MY, 1.0 * MY, 1.6 * MY]
      const [zb, zr] = [a.bok(0.34, 0.6) + 0.002, a.cabHalf(yr) + 0.003]
      a.look({gloss: 0.1}, () => {
        a.both([x0, yb, zb], [x1, yb, zb], [x1, yd, zb - 0.004], [x0, yd, zb - 0.004], '#23252c')
        a.both([x0, yd, zb - 0.004], [x1, yd, zb - 0.004], [x1 - 0.004, yr, zr], [x0 + 0.004, yr, zr], '#2d3038')
        a.box(0.33, 0.5, 0.66, 0.5, 0.36, 0.4, '#efeade', {para: true})
        a.box(0.285, 0.84, 0.64, 0.14, 0.5, 0.4, '#dcd6c6', {para: true})
      })
      const wing = (p: Vec, q: Vec, u: Vec, v: Vec, out: string, inn: string): void => {
        a.both(p, q, u, v, inn)
        a.both(q, p, v, u, out)
      }
      const [h0, h1, z0, z1, z2] = [1.7 * MY, 0.36, 0.045, 0.165, 0.245]
      a.look({gloss: 0.7}, () => {
        wing([x0, h0, z0], [x1, h0, z0], [x1, h1, z1], [x0, h1, z1], '#3f5c70', '#2b3a47')
        wing([x0, h1, z1], [x1, h1, z1], [x1, h1 - 0.012, z2], [x0, h1 - 0.012, z2], a.color, '#565a64')
        wing(
          [x0, h1 - 0.012, z2],
          [x1, h1 - 0.012, z2],
          [x1, h1 - 0.055, z2 + 0.022],
          [x0, h1 - 0.055, z2 + 0.022],
          shade(a.color, 0.92),
          '#565a64'
        )
      })
    }
  },

  cyberklocek: {
    k: {
      long: 5.5,
      wide: 2.04,
      axles: [0.185, 0.815],
      wheel: 0.44,
      tyre: 0.3,
      felga: {wzor: 'aero', color: '#6a7079'},
      low: 0.38,
      crease: 0.78,
      deck: [
        [0, 1.2],
        [0.72, 1.14],
        [1, 0.86]
      ],
      plan: [
        [0, 0.98],
        [1, 0.95]
      ],
      flank: [0.94, 1, 0.97, 0.95],
      lip: 0.04,
      cab: [
        [0.0, 1.18],
        [0.52, 1.8],
        [0.54, 1.8],
        [0.93, 0.92]
      ],
      mask: '..o',
      posts: [0.54],
      panes: [
        [0.33, 0.52],
        [0.55, 0.79]
      ],
      cabWide: [0.95, 0.74],
      frame: [0.09, 0.03],
      tint: '#22303b',
      front: '#2c3f4f',
      under: '#3a3d46'
    },
    detale: a => {
      // Narysowany linijką, bo cyrkiel był w leasingu
      listwa(a, 1, 0.8, 1.86, 0.045, '#f4f7ff')
      listwa(a, -1, 1.1, 1.9, 0.05)
      a.zderzaki('#3a3d46', 0.42, 0.24, {out: 0.05})
      for (const f of [0.185, 0.815]) {
        const r = a.r
        const n = 4
        const z = a.half(f) + 0.004
        const p = (i: number, k: number): Vec => {
          const t = (i / n) * Math.PI
          return [a.x(f) - Math.cos(t) * r * k, Math.max(0.055, r + Math.sin(t) * r * k * 0.98), z]
        }
        a.look({gloss: 0.1}, () => {
          for (let i = 0; i < n; i++) a.both(p(i, 1.12), p(i + 1, 1.12), p(i + 1, 1.36), p(i, 1.36), '#33363f')
        })
      }
      a.tablice(0.5, {out: 0.08, tyl: 0.62})
      a.drzwi([0.36, 0.54, 0.73], [], DARK)
      a.lusterka(0.76, 1.2, '#3a3d46', {out: 0.12})
      // Pancerna szyba po prezentacji
      a.drobne(() => {
        const [x, y, z] = [a.x(0.655), 1.29 * MY, a.cabHalf(1.29 * MY) + 0.0036]
        for (let i = 0; i < 6; i++) {
          const t = i * 1.05
          a.both(
            [x, y, z],
            [x + Math.cos(t) * 0.022, y + Math.sin(t) * 0.017, z],
            [x + Math.cos(t + 0.12) * 0.022, y + Math.sin(t + 0.12) * 0.017, z],
            [x, y, z],
            '#e6edf2'
          )
        }
      })
      // Roleta paki
      a.drobne(() => {
        for (let i = 0; i < 8; i++) a.box(0.03 + i * 0.045, 1.215 + i * 0.054, 0, 0.02, 0.02, 1.4, shade(a.color, 0.7))
      })
    }
  },

  tajkun: {
    k: {
      long: 4.96,
      wide: 1.95,
      axles: [0.2, 0.79],
      wheel: 0.36,
      tyre: 0.29,
      felga: {wzor: 'szprychy', color: '#c9ced6', zacisk: '#8fd03f'},
      low: 0.16,
      crease: 0.52,
      deck: [
        [0, 0.74, 0.04],
        [0.03, 0.9, 0.04],
        [0.18, 0.96, 0],
        [0.45, 0.86, 0.02],
        [0.68, 0.86, 0.02],
        [0.82, 0.86, -0.06],
        [0.93, 0.7, 0],
        [1, 0.5, 0.03]
      ],
      plan: [
        [0, 0.84],
        [0.05, 0.95],
        [0.19, 1],
        [0.45, 0.93],
        [0.8, 0.96],
        [0.94, 0.88],
        [1, 0.74]
      ],
      flank: [0.94, 1, 0.93, 0.78],
      lip: 0.14,
      cab: [
        [0.06, 0.92],
        [0.22, 1.18],
        [0.34, 1.34],
        [0.44, 1.38],
        [0.52, 1.35],
        [0.57, 1.27],
        [0.73, 0.85]
      ],
      mask: '.oo..o',
      posts: [0.29, 0.44],
      panes: [
        [0.2, 0.28],
        [0.3, 0.43],
        [0.445, 0.7]
      ],
      cabWide: [0.86, 0.62],
      tint: '#22303b'
    },
    detale: a => {
      skos(a, [
        [0.965, 0.5, 0.56],
        [0.935, 0.54, 0.84],
        [0.905, 0.71, 0.82],
        [0.935, 0.67, 0.6]
      ])
      // Łzy pod lampami
      a.srednie(() =>
        skos(
          a,
          [
            [1.0, 0.22, 0.6],
            [0.965, 0.24, 0.8],
            [0.952, 0.48, 0.79],
            [0.985, 0.46, 0.6]
          ],
          '#17181c',
          0
        )
      )
      a.naklejka(1, 0.2, 0, 0.9, 0.1, DARK)
      listwa(a, -1, 0.7, 1.5, 0.05)
      a.zderzaki(a.color, 0.2, 0.22, {out: 0.03, przod: false})
      a.tablice(0.28, {out: 0.06, tyl: 0.42})
      a.srednie(() => a.pas(0.3, 0.72, 0.18, 0.24, DARK))
      a.drzwi([0.3, 0.45, 0.68], [0.35, 0.5], a.color)
      a.lusterka(0.68, 0.94)
      a.spojler(0.045, 0.98, 1.2, 0.14, '#23252c')
    }
  },

  rimak: {
    k: {
      long: 4.75,
      wide: 1.99,
      axles: [0.205, 0.79],
      wheel: 0.35,
      tyre: 0.32,
      felga: {wzor: 'gwiazda', color: '#2f323b', zacisk: '#3fbfe0'},
      low: 0.13,
      crease: 0.46,
      deck: [
        [0, 0.76, 0],
        [0.03, 0.88, 0],
        [0.2, 0.92, -0.02],
        [0.44, 0.76, 0.01],
        [0.66, 0.74, 0.02],
        [0.8, 0.78, -0.08],
        [0.93, 0.58, 0],
        [1, 0.36, 0.03]
      ],
      plan: [
        [0, 0.9],
        [0.03, 0.98],
        [0.2, 1],
        [0.42, 0.9],
        [0.8, 0.97],
        [0.93, 0.88],
        [1, 0.68]
      ],
      flank: [0.95, 1, 0.92, 0.74],
      lip: 0.14,
      cab: [
        [0.05, 0.86],
        [0.24, 1.08],
        [0.36, 1.18],
        [0.47, 1.2],
        [0.56, 1.13],
        [0.78, 0.7]
      ],
      mask: 'oo.oo',
      panes: [[0.36, 0.72]],
      cabWide: [0.8, 0.54],
      tint: '#1d2831',
      front: '#2c3f4f',
      under: '#1b1c21'
    },
    detale: a => {
      skos(a, [
        [0.97, 0.45, 0.42],
        [0.935, 0.52, 0.78],
        [0.91, 0.6, 0.8],
        [0.945, 0.53, 0.44]
      ])
      // Krawat na boku: znak rozpoznawczy producenta
      a.srednie(() => {
        const z = (f: number, y: number): number => a.bok(f, y) + 0.003
        const p = (f: number, y: number): Vec => [a.x(f), y * MY, z(f, y)]
        a.look({gloss: 0.3}, () => {
          a.both(p(0.31, 0.26), p(0.42, 0.24), p(0.38, 0.5), p(0.31, 0.5), '#17181c')
          a.both(p(0.31, 0.5), p(0.38, 0.5), p(0.33, 0.72), p(0.3, 0.74), '#17181c')
        })
      })
      listwa(a, -1, 0.66, 1.6, 0.045)
      a.srednie(() => {
        a.naklejka(-1, 0.34, 0, 1.6, 0.26, '#17181c')
        a.box(0.0, 0.16, 0, 0.2, 0.14, 1.4, '#17181c')
      })
      a.look({neon: 0.9}, () => a.pas(0.32, 0.68, 0.15, 0.175, '#3fd0ff', {neon: 0.9, lift: 0.04}))
      a.tablice(0.15, {przod: false, tyl: 0.42})
      a.spojler(0.03, 1.02, 1.6, 0.3, '#1f2127', {nogi: 0.5, tilt: 0.05})
      a.drzwi([0.42, 0.67], [], a.color)
      a.lusterka(0.67, 0.86, '#1f2127', {out: 0.12})
    }
  },

  wulinek: {
    k: {
      long: 2.92,
      wide: 1.5,
      axles: [0.17, 0.835],
      wheel: 0.27,
      tyre: 0.15,
      felga: {wzor: 'kolpak', color: '#f1f3f5'},
      low: 0.2,
      deck: [
        [0, 0.9, 0.01],
        [0.03, 0.98, 0.01],
        [0.8, 0.98, 0.02],
        [0.95, 0.86, 0.04],
        [1, 0.72, 0.02]
      ],
      plan: [
        [0, 0.92],
        [0.05, 1],
        [0.93, 1],
        [1, 0.86]
      ],
      cab: [
        [0.02, 0.95],
        [0.045, 1.52],
        [0.1, 1.62],
        [0.6, 1.62],
        [0.67, 1.55],
        [0.82, 0.96]
      ],
      posts: [0.4],
      cabWide: [0.92, 0.8],
      roof: '#fbfbf8'
    },
    detale: a => {
      a.naklejka(1, 0.5, 0, 1.2, 0.2, '#23252c')
      a.lampa(1, 0.5, 0.44, 0.2, 0.17, {okragla: true, out: 0.045})
      a.lampa(-1, 0.56, 0.52, 0.18, 0.15, {okragla: true, out: 0.045})
      a.naklejka(-1, 0.52, 0, 0.7, 0.2, '#23252c')
      a.tablice(0.28, {out: 0.05, tyl: 0.34, color: '#8fd3a0'})
      a.drzwi([0.37, 0.76], [0.43], '#fbfbf8')
      a.lusterka(0.78, 1.05, '#fbfbf8')
      a.srednie(() => a.pas(0.03, 0.96, 0.3, 0.36, '#fbfbf8'))
      // Kluczyk do nakręcania
      a.look({gloss: 0.8}, () => {
        a.walec(0.3, 1.72, 0, 0.03, 0.05, CHROM, {along: 'x', sides: 5})
        a.srednie(() => {
          const [x, y] = [a.x(0.3), 1.62 * MY]
          a.s.cylinder(x, y, 0, 0.006, 0.03, '#e0a92e', {sides: 5})
          for (const m of [1, -1]) a.s.barrel(x, y + 0.047, m * 0.02, 0.02, 0.012, '#e0a92e', {along: 'x', sides: 8, cap: '#f2c65a'})
        })
      })
    }
  },

  meleks: {
    k: {
      glowa: 0.33,
      long: 2.5,
      wide: 1.24,
      axles: [0.18, 0.82],
      wheel: 0.23,
      tyre: 0.18,
      felga: {wzor: 'kolpak', color: '#f1f3f5'},
      low: 0.24,
      deck: [
        [0, 0.62, 0.01],
        [0.04, 0.72, 0.01],
        [0.34, 0.72, 0.01],
        [0.72, 0.74, 0.02],
        [0.92, 0.7, 0.05],
        [1, 0.5, 0.03]
      ],
      plan: [
        [0, 0.9],
        [0.06, 1],
        [0.86, 1],
        [1, 0.72]
      ],
      pit: [0.38, 0.72, 0.34, '#4a4d57']
    },
    detale: a => {
      const {s} = a
      a.box(0.33, 0.7, 0, 0.42, 0.14, 1.1, '#efeade')
      a.box(0.22, 0.8, 0, 0.12, 0.42, 1.1, '#e2dccb', {taper: 0.92})
      a.box(0.66, 0.74, -0.28, 0.05, 0.24, 0.3, DARK)
      // Dach na czterech patykach i frędzelki
      a.srednie(() => {
        for (const f of [0.14, 0.76])
          for (const z of [0.52, -0.52])
            s.tube(
              [
                [a.x(f), 0.7 * MY, z * MZ],
                [a.x(f < 0.5 ? 0.17 : 0.66), 1.7 * MY, z * MZ * 0.95]
              ],
              0.0045,
              CHROM,
              {sides: 4, caps: false}
            )
      })
      a.bevel(0.42, 1.68, 0, 1.6, 0.09, 1.22, '#fbfbf8', 0.04)
      a.srednie(() => {
        const n = a.detal ? 4 : 10
        for (let i = 0; i < n; i++)
          a.box(0.13 + (i * 0.58) / (n - 1), 1.61, 0.6, (1.5 / n) * 0.8, 0.09, 0.015, i % 2 ? a.color : '#fbfbf8', {para: true})
      })
      a.lampa(1, 0.5, 0.36, 0.16, 0.13, {okragla: true, ramka: CHROM, out: 0.05})
      a.lampa(-1, 0.44, 0.44, 0.12, 0.1)
      a.zderzaki(DARK, 0.27, 0.09, {out: 0.08})
      a.tablice(0.3, {out: 0.1, przod: false})
      // Kije golfowe udają, że ktoś tu gra w golfa
      a.srednie(() => {
        a.box(0.07, 0.72, 0.2, 0.2, 0.5, 0.2, '#c4392c')
        for (const m of [0.14, 0.2, 0.26]) a.box(0.07, 1.2, m, 0.03, 0.16 + m * 0.4, 0.03, CHROM)
      })
    }
  },

  izera: {
    k: {
      long: 4.5,
      wide: 1.86,
      axles: [0.2, 0.8],
      wheel: 0.36,
      tyre: 0.22,
      felga: {wzor: 'aero', color: '#c9ced6'},
      low: 0.2,
      crease: 0.5,
      deck: [
        [0, 0.92, 0.02],
        [0.05, 1.08, 0.02],
        [0.7, 1.04, 0.03],
        [0.93, 0.92, 0.05],
        [1, 0.74, 0.03]
      ],
      flank: [1.06, 1.02, 0.95, 0.84],
      lip: 0.14,
      cab: [
        [0.03, 1.04],
        [0.13, 1.5],
        [0.27, 1.64],
        [0.46, 1.64],
        [0.55, 1.55],
        [0.72, 1.02]
      ],
      mask: '.....',
      panes: [],
      cabWide: [0.86, 0.66]
    },
    detale: a => {
      // Stoi pod płachtą od premiery. Wstęga czeka na przecięcie.
      const drape = shade(a.color, 0.86)
      a.look({gloss: 0.05}, () => {
        a.srednie(() => {
          for (const f of [0.36, 0.5, 0.64]) a.pas(f - 0.008, f + 0.008, 0.24, 0.98, drape, {lift: 0.025, gloss: 0.05})
          const n = a.detal ? 6 : 12
          for (let i = 0; i < n; i++) {
            const f = 0.33 + (i * 0.34) / n
            const z = a.bok(f, 0.3)
            const w = (0.34 / n) * 4.5 * MX
            a.both(
              [a.x(f), 0.04, z + 0.01],
              [a.x(f) + w, 0.04, z + 0.004],
              [a.x(f) + w, 0.06, z],
              [a.x(f), 0.06, z],
              i % 2 ? drape : a.color
            )
          }
        })
      })
      a.box(0.4, 1.655, 0, 0.3, 0.03, 1.26, '#f2c65a', {gloss: 0.8})
      a.srednie(() => {
        const bow = '#f2c65a'
        for (const m of [1, -1]) a.box(0.4, 1.68, m * 0.17, 0.2, 0.2, 0.28, bow, {taper: 0.7, gloss: 0.8})
        a.box(0.4, 1.68, 0, 0.14, 0.14, 0.12, shade(bow, 0.85), {gloss: 0.8})
        for (const y of [1.14]) a.box(0.4, y - 0.8, 0.94, 0.26, 0.75, 0.025, bow, {para: true, gloss: 0.8})
      })
    }
  },

  mirajka: {
    k: {
      long: 4.97,
      wide: 1.88,
      axles: [0.205, 0.795],
      wheel: 0.36,
      tyre: 0.24,
      felga: {wzor: 'gwiazda', color: '#c9ced6'},
      low: 0.18,
      crease: 0.56,
      deck: [
        [0, 0.8, 0.02],
        [0.03, 1.0, 0.02],
        [0.14, 1.02, 0.01],
        [0.7, 0.93, 0.03],
        [0.9, 0.82, 0.05],
        [1, 0.62, 0.04]
      ],
      plan: [
        [0, 0.84],
        [0.05, 0.97],
        [0.14, 1],
        [0.86, 1],
        [0.96, 0.92],
        [1, 0.78]
      ],
      nose: [0.05, 0, 0.02, 0.08],
      cab: [
        [0.05, 0.99],
        [0.23, 1.32],
        [0.34, 1.44],
        [0.45, 1.47],
        [0.53, 1.41],
        [0.72, 0.9]
      ],
      mask: 'oo..o',
      posts: [0.27, 0.44],
      cabWide: [0.87, 0.66],
      tint: '#22303b'
    },
    detale: a => {
      // Paszcza na powietrze: z tlenu i wodoru zostaje szklanka wody
      const wide = (y0: number, y1: number, w0: number, w1: number, c: string, lift: number): void => {
        const [x0, x1] = [a.czolo(1, y0) + lift, a.czolo(1, y1) + lift]
        a.look({gloss: 0.3}, () =>
          a.s.quad([x0, y0 * MY, w0 * MZ], [x0, y0 * MY, -w0 * MZ], [x1, y1 * MY, -w1 * MZ], [x1, y1 * MY, w1 * MZ], c)
        )
      }
      wide(0.22, 0.5, 0.72, 0.4, '#17181c', 0.004)
      skos(a, [
        [0.985, 0.56, 0.46],
        [0.945, 0.6, 0.82],
        [0.93, 0.68, 0.82],
        [0.965, 0.65, 0.5]
      ])
      listwa(a, -1, 0.8, 1.56, 0.055)
      a.tablice(0.3, {out: 0.05, tyl: 0.56, color: '#bfe6f5'})
      wodorowe(a, 0.3, 0.7, 0.2)
      a.drzwi([0.28, 0.45, 0.67], [0.33, 0.5])
      a.lusterka(0.68, 0.99)
    }
  },

  neksio: {
    k: {
      long: 4.67,
      wide: 1.88,
      axles: [0.2, 0.805],
      wheel: 0.38,
      tyre: 0.24,
      felga: {wzor: 'aero', color: '#dfe5ea'},
      low: 0.24,
      crease: 0.66,
      deck: [
        [0, 0.96, 0.02],
        [0.03, 1.12, 0.02],
        [0.7, 1.06, 0.03],
        [0.92, 0.94, 0.05],
        [1, 0.72, 0.03]
      ],
      nose: [0.03, 0, 0.02, 0.08],
      cab: [
        [0.02, 1.09],
        [0.1, 1.5],
        [0.22, 1.64],
        [0.46, 1.66],
        [0.55, 1.57],
        [0.73, 1.03]
      ],
      posts: [0.22, 0.42],
      cabWide: [0.88, 0.7],
      roof: '#eef3f6',
      tint: '#22303b'
    },
    detale: a => {
      listwa(a, 1, 0.8, 1.5, 0.045, '#f4f7ff')
      a.naklejka(1, 0.36, 0, 0.9, 0.26, '#17181c')
      a.lampa(1, 0.42, 0.66, 0.2, 0.18, {out: 0.03, deep: 0.3, moc: 0.5})
      for (const z of [0.76]) a.lampa(-1, 0.68, z, 0.2, 0.26, {deep: 0.3})
      a.tablice(0.4, {out: 0.05, tyl: 0.6, color: '#bfe6f5'})
      for (const f of [0.2, 0.805]) a.nadkole(f, '#4a4f59', {to: 1.26, out: 0.03})
      wodorowe(a, 0.31, 0.7, 0.28)
      a.drzwi([0.24, 0.43, 0.68], [0.28, 0.48], a.color)
      a.lusterka(0.69, 1.14)
      a.srednie(() => {
        for (const m of [0.56, -0.56]) a.box(0.31, 1.67, m, 1.7, 0.04, 0.05, CHROM)
      })
    }
  },

  wodnik: {
    k: {
      long: 4.3,
      wide: 1.74,
      axles: [0.25, 0.79],
      wheel: 0.33,
      tyre: 0.13,
      felga: {wzor: 'aero', color: '#7fd8f0'},
      low: 0.14,
      crease: 0.44,
      deck: [
        [0, 0.36, 0.02],
        [0.08, 0.56, 0.04],
        [0.25, 0.8, 0.06],
        [0.5, 0.84, 0.05],
        [0.79, 0.76, 0.02],
        [0.92, 0.56, 0.05],
        [1, 0.34, 0.04]
      ],
      plan: [
        [0, 0.24],
        [0.1, 0.56],
        [0.25, 0.84],
        [0.45, 0.98],
        [0.7, 1],
        [0.86, 0.9],
        [0.95, 0.68],
        [1, 0.42]
      ],
      flank: [0.94, 1, 0.92, 0.7],
      lip: 0.18,
      cab: [
        [0.3, 0.78],
        [0.36, 1.06],
        [0.46, 1.25],
        [0.57, 1.3],
        [0.69, 1.2],
        [0.79, 0.98],
        [0.86, 0.68]
      ],
      mask: '.ooooo',
      cabWide: [0.7, 0.36],
      tint: '#3f9fc4',
      front: '#7fd0e8',
      frame: [0.015, 0.03]
    },
    detale: a => {
      // Paliwo widać z zewnątrz: trzy błękitne kule w ogonie
      a.look({neon: 0.5, gloss: 0.9}, () => {
        for (const [f, y, r] of [
          [0.26, 0.98, 0.21],
          [0.165, 0.84, 0.16],
          [0.09, 0.7, 0.12]
        ] as const)
          a.s.ico(a.x(f), y * MY, 0, r * MZ, ['#8fe4ff', '#b9f0ff', '#6fd0f0'], {detail: a.detal ? 0 : 1})
      })
      a.srednie(() => {
        for (const [f, y, r] of [
          [0.215, 0.94, 0.13],
          [0.13, 0.78, 0.1]
        ] as const)
          a.walec(f, y, 0, r, 0.05, CHROM, {sides: 7})
      })
      // Zakryte tylne koła i ogon, który trzyma prosto
      a.srednie(() => a.pas(0.17, 0.33, 0.2, 0.62, '#dfeaf0', {lift: 0.05}))
      a.box(0.03, 0.4, 0, 0.6, 0.78, 0.03, '#7fd8f0', {taper: 0.45})
      listwa(a, 1, 0.24, 0.6, 0.05, '#9feaff')
      skos(
        a,
        [
          [0.985, 0.34, 0.36],
          [0.945, 0.4, 0.62],
          [0.915, 0.5, 0.64],
          [0.95, 0.44, 0.4]
        ],
        '#dff8ff'
      )
      a.look({neon: 0.8}, () => a.pas(0.34, 0.7, 0.2, 0.23, '#6fe0ff', {neon: 0.8, lift: 0.03}))
      a.lampa(-1, 0.24, 0, 0.3, 0.06, {moc: 0.7})
      a.drzwi([0.48, 0.7])
      a.drobne(() => a.look({gloss: 0.9}, () => a.s.ico(a.x(-0.035), 0.012, 0, 0.011, '#7fd8f0', {squash: 0.7})))
    }
  }
}

/** Błękitna fala na progu i kropla pod zderzakiem: znak, że zamiast spalin leci woda */
function wodorowe(a: Auto, f0: number, f1: number, y: number): void {
  a.srednie(() => a.pas(f0, f1, y, y + 0.07, '#5fc8e8', {neon: 0.25}))
  a.drobne(() => {
    a.pas(0.09, 0.12, 0.82, 0.92, '#5fc8e8', {neon: 0.4})
    a.look({gloss: 0.9}, () =>
      a.s.ico(a.x(-0.02), 0.01, 0.04, 0.009, '#7fd8f0', {squash: 0.7}).ico(a.x(-0.045), 0.006, 0.05, 0.006, '#9fe4f5', {squash: 0.6})
    )
  })
}
