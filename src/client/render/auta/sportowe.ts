import {shade} from '../kit.ts'
import {type Auto, CHROM, DARK, MX, MY, MZ, type Projekt} from './nadwozie.ts'
import {kratka} from './swojskie.ts'

// Niskie, szerokie i głodne. Każde poznaje się po tyle, bo tylko tył widać.

/** Lampa na błotniku: kosz z kloszem pochylonym do góry */
const oko = (a: Auto, f: number, z: number, r: number, h: number, color = '#fff4d0'): Auto => {
  const n = [9, 6, 4][a.detal]!
  const [cx, cz] = [a.x(f), z * MZ]
  const top = h * MY
  a.look({neon: 0.75, gloss: 0.9}, () => {
    for (const m of [1, -1]) {
      const p = (i: number): readonly [number, number, number] => {
        const t = (i / n) * Math.PI * 2
        const u = Math.cos(t) * r * MX
        return [cx + u * 0.8, top - u * 0.62, m * cz - Math.sin(t) * r * MZ]
      }
      for (let i = 0; i < n; i++) a.s.tri([cx + 0.002, top + 0.004, m * cz], p(i), p(i + 1), color)
    }
  })
  return a
}

/** Dyfuzor z żeberkami */
const dyfuzor = (a: Auto, w: number, y = 0.18): Auto =>
  a.srednie(() => {
    a.box(0.01, y - 0.03, 0, 0.2, 0.16, w, DARK)
    a.drobne(() => {
      for (const m of [0.12, 0.34, 0.56]) a.box(-0.008, y - 0.03, m, 0.14, 0.12, 0.03, shade(DARK, 1.5), {para: true})
    })
  })

const rury = (a: Auto, y: number, zs: readonly number[], r = 0.05, color = CHROM): Auto =>
  a.srednie(() => {
    for (const z of zs) a.walec(0.0, y, z, r, 0.18, color, {para: z !== 0, cap: '#15161a', sides: a.detal ? 5 : 7})
  })

/** Trójkątny albo skośny wlot na boku: łamana [f, y] po powierzchni drzwi */
const wlot = (a: Auto, pts: readonly (readonly [number, number])[], color = '#1b1c21', lift = 0.02): Auto =>
  a.srednie(() => {
    const p = ([f, y]: readonly [number, number], m: number): readonly [number, number, number] => [
      a.x(f),
      y * MY,
      m * (a.bok(f, y) + lift * MZ)
    ]
    a.look({gloss: 0.2}, () => {
      for (let i = 1; i < pts.length - 1; i++) {
        a.s.tri(p(pts[0]!, 1), p(pts[i]!, 1), p(pts[i + 1]!, 1), color)
        a.s.tri(p(pts[0]!, -1), p(pts[i + 1]!, -1), p(pts[i]!, -1), color)
      }
    })
  })

export const SPORTOWE: Record<string, Projekt> = {
  porszak: {
    k: {
      long: 4.5,
      wide: 1.86,
      axles: [0.24, 0.785],
      wheel: 0.34,
      tyre: 0.29,
      felga: {wzor: 'szprychy', color: '#cfd4da', zacisk: '#e0312a'},
      low: 0.16,
      crease: 0.52,
      deck: [
        [0, 0.68, 0.05],
        [0.04, 0.82, 0.05],
        [0.14, 0.9, 0.03],
        [0.26, 0.92, 0],
        [0.5, 0.82, 0.02],
        [0.68, 0.84, 0.02],
        [0.8, 0.85, -0.04],
        [0.92, 0.7, 0],
        [1, 0.48, 0.03]
      ],
      plan: [
        [0, 0.8],
        [0.05, 0.92],
        [0.2, 1],
        [0.32, 0.98],
        [0.48, 0.92],
        [0.8, 0.94],
        [0.93, 0.86],
        [1, 0.7]
      ],
      flank: [0.93, 1, 0.93, 0.76],
      lip: 0.13,
      nose: [0.02, 0, 0.03, 0.08],
      cab: [
        [0.05, 0.78],
        [0.2, 1.05],
        [0.33, 1.24],
        [0.44, 1.3],
        [0.53, 1.28],
        [0.585, 1.2],
        [0.72, 0.83]
      ],
      mask: '.oo..o',
      posts: [0.42],
      panes: [
        [0.3, 0.405],
        [0.425, 0.7]
      ],
      cabWide: [0.86, 0.62],
      frame: [0.055, 0.05]
    },
    detale: a => {
      oko(a, 0.89, 0.62, 0.15, 0.755)
      a.naklejka(1, 0.24, 0, 0.7, 0.1, DARK)
      a.srednie(() => a.naklejka(1, 0.22, 0.56, 0.32, 0.12, DARK))
      // Jedna czerwona kreska przez cały tył
      a.lampa(-1, 0.6, 0, 1.32, 0.06, {moc: 0.6, out: 0.04, deep: 0.2})
      a.zderzaki(a.color, 0.22, 0.26, {out: 0.04, przod: false})
      a.tablice(0.18, {out: 0.06, tyl: 0.34})
      a.drobne(() => {
        for (let i = 0; i < 5; i++) a.box(0.075 + i * 0.016, 0.855 + i * 0.032, 0, 0.04, 0.02, 0.8, DARK)
      })
      a.spojler(0.05, 1.02, 1.4, 0.34, a.color, {nogi: 0.42, tilt: 0.05})
      rury(a, 0.22, [0.34, 0.5])
      a.drzwi([0.4, 0.66], [0.45], a.color)
      a.lusterka(0.66, 0.9)
      a.srednie(() => a.pas(0.33, 0.72, 0.2, 0.26, DARK))
    }
  },

  lambo: {
    k: {
      long: 4.78,
      wide: 2.02,
      axles: [0.21, 0.78],
      wheel: 0.35,
      tyre: 0.33,
      felga: {wzor: 'gwiazda', color: '#2f323b', zacisk: '#f0c21a'},
      low: 0.13,
      crease: 0.42,
      deck: [
        [0, 0.78, 0],
        [0.03, 0.86, 0],
        [0.24, 0.9, -0.02],
        [0.44, 0.74, 0],
        [0.66, 0.72, 0.01],
        [0.8, 0.7, -0.05],
        [0.94, 0.48, -0.01],
        [1, 0.3, 0]
      ],
      plan: [
        [0, 0.9],
        [0.03, 0.98],
        [0.22, 1],
        [0.42, 0.93],
        [0.76, 0.97],
        [0.92, 0.88],
        [1, 0.62]
      ],
      flank: [0.94, 1, 0.94, 0.78],
      lip: 0.12,
      tail: [0.16, 0.06, 0, 0.02],
      nose: [0.02, 0, 0.02, 0.04],
      cab: [
        [0.1, 0.86],
        [0.32, 1.08],
        [0.42, 1.14],
        [0.5, 1.14],
        [0.56, 1.08],
        [0.8, 0.66]
      ],
      mask: '....o',
      panes: [[0.41, 0.72]],
      cabWide: [0.8, 0.52],
      frame: [0.05, 0.05],
      tint: '#22303b',
      front: '#33485a',
      under: '#23252c'
    },
    detale: a => {
      // Klin z lampami jak złe brwi
      a.look({neon: 0.75, gloss: 0.9}, () => {
        for (const m of [1, -1]) {
          const p = (f: number, y: number, z: number): readonly [number, number, number] => [a.x(f), y * MY, m * z * MZ]
          const [q, r, u, v] = [p(0.985, 0.42, 0.5), p(0.945, 0.5, 0.74), p(0.905, 0.6, 0.8), p(0.945, 0.535, 0.52)]
          if (m > 0) a.s.quad(q, r, u, v, '#f4f7ff')
          else a.s.quad(r, q, v, u, '#f4f7ff')
        }
      })
      a.srednie(() => a.naklejka(1, 0.15, 0.4, 0.56, 0.13, '#17181c'))
      wlot(a, [
        [0.3, 0.32],
        [0.44, 0.34],
        [0.34, 0.68],
        [0.29, 0.7]
      ])
      a.naklejka(-1, 0.5, 0, 1.66, 0.24, '#1b1c21')
      for (const z of [0.5, 0.7]) a.lampa(-1, 0.6, z, 0.16, 0.07, {moc: 0.6})
      dyfuzor(a, 1.5)
      rury(a, 0.4, [0], 0.1, '#8b94a1')
      a.tablice(0.14, {przod: false, tyl: 0.28})
      // Żaluzje nad dwunastoma cylindrami
      a.srednie(() => {
        for (let i = 0; i < 4; i++) a.box(0.13 + i * 0.047, 0.9 + i * 0.055, 0, 0.17, 0.035, 0.92 - i * 0.08, DARK)
      })
      a.spojler(0.02, 1.06, 1.76, 0.3, '#23252c', {nogi: 0.6, tilt: 0.06, koniec: 0.14})
      a.drzwi([0.42, 0.66], [], DARK)
      a.lusterka(0.66, 0.86, DARK, {out: 0.12})
    }
  },

  ferrarka: {
    k: {
      long: 4.36,
      wide: 1.97,
      axles: [0.225, 0.785],
      wheel: 0.33,
      tyre: 0.3,
      felga: {wzor: 'szprychy', color: '#d6d9dd'},
      low: 0.13,
      crease: 0.44,
      deck: [
        [0, 0.8, 0],
        [0.02, 0.84, 0],
        [0.3, 0.84, 0],
        [0.5, 0.76, 0],
        [0.68, 0.74, 0.01],
        [0.82, 0.68, 0.01],
        [0.96, 0.46, 0.02],
        [1, 0.34, 0.01]
      ],
      plan: [
        [0, 0.96],
        [0.02, 1],
        [0.34, 1],
        [0.5, 0.95],
        [0.82, 0.96],
        [0.95, 0.88],
        [1, 0.76]
      ],
      flank: [0.95, 1, 0.97, 0.86],
      lip: 0.08,
      cab: [
        [0.06, 0.82],
        [0.34, 1.07],
        [0.42, 1.12],
        [0.52, 1.12],
        [0.57, 1.07],
        [0.74, 0.72]
      ],
      mask: 'o...o',
      posts: [0.42],
      panes: [
        [0.35, 0.41],
        [0.43, 0.7]
      ],
      cabWide: [0.84, 0.62]
    },
    detale: a => {
      // Skrzydło, na którym można postawić kolację dla sześciu osób
      const [x0, x1] = [a.x(0.0), a.x(0.115)]
      const w = 0.93 * MZ
      const [yb, yt] = [0.82 * MY, 1.13 * MY]
      a.look({gloss: 0.6}, () => {
        for (const m of [1, -1]) {
          const p = (x: number, y: number, z: number): readonly [number, number, number] => [x, y, m * z]
          const t = 0.007
          const [o1, o2, o3, o4] = [p(x0, yb, w), p(x1 + 0.03, yb, w), p(x1, yt, w), p(x0 - 0.004, yt, w)]
          const [i1, i2, i3, i4] = [p(x0, yb, w - t), p(x1 + 0.03, yb, w - t), p(x1, yt, w - t), p(x0 - 0.004, yt, w - t)]
          if (m > 0) a.s.quad(o1, o2, o3, o4, a.color).quad(i2, i1, i4, i3, shade(a.color, 0.85))
          else a.s.quad(o2, o1, o4, o3, a.color).quad(i1, i2, i3, i4, shade(a.color, 0.85))
          const f: readonly (readonly [number, number, number])[] = [i2, o2, o3, i3]
          if (m > 0) a.s.quad(f[1]!, f[0]!, f[3]!, f[2]!, a.color)
          else a.s.quad(f[0]!, f[1]!, f[2]!, f[3]!, a.color)
        }
      })
      a.box(0.056, 1.09, 0, 0.5, 0.05, 1.9, a.color, {top: shade(a.color, 1.1), gloss: 0.6})
      a.naklejka(-1, 0.44, 0, 1.7, 0.3, '#1b1c21')
      for (const z of [0.44, 0.7]) a.lampa(-1, 0.52, z, 0.18, 0.16, {okragla: true})
      rury(a, 0.24, [0, 0.12], 0.05)
      dyfuzor(a, 1.4)
      a.tablice(0.17, {przod: false, tyl: 0.36})
      // Lampy pod szybką w zderzaku i podnoszone na masce
      a.lampa(1, 0.24, 0.58, 0.36, 0.09, {out: 0.03, deep: 0.3})
      a.box(0.87, 0.6, 0.58, 0.26, 0.05, 0.34, shade(a.color, 0.92), {para: true})
      a.naklejka(1, 0.14, 0, 0.8, 0.08, '#17181c')
      wlot(a, [
        [0.31, 0.5],
        [0.4, 0.42],
        [0.37, 0.62],
        [0.31, 0.66]
      ])
      a.srednie(() => a.pas(0.02, 0.96, 0.4, 0.43, '#1b1c21'))
      a.drobne(() => {
        for (const m of [0.2]) a.box(0.84, 0.665, m, 0.3, 0.02, 0.14, '#1b1c21', {para: true})
        for (let i = 0; i < 6; i++) a.box(0.13 + i * 0.03, 0.89 + i * 0.027, 0, 0.05, 0.02, 0.9, '#1b1c21')
      })
      a.drzwi([0.41, 0.66])
      a.lusterka(0.65, 0.86)
    }
  },

  bugatka: {
    k: {
      long: 4.5,
      wide: 2.03,
      axles: [0.2, 0.79],
      wheel: 0.36,
      tyre: 0.33,
      felga: {wzor: 'gwiazda', color: '#cfd4da', zacisk: '#e0312a'},
      low: 0.14,
      crease: 0.5,
      deck: [
        [0, 0.72, 0.04],
        [0.04, 0.86, 0.03],
        [0.2, 0.94, 0],
        [0.42, 0.82, 0.02],
        [0.66, 0.84, 0.02],
        [0.8, 0.84, -0.02],
        [0.94, 0.66, 0.04],
        [1, 0.46, 0.03]
      ],
      plan: [
        [0, 0.78],
        [0.05, 0.92],
        [0.2, 1],
        [0.42, 0.93],
        [0.8, 0.97],
        [0.93, 0.88],
        [1, 0.7]
      ],
      flank: [0.94, 1, 0.92, 0.74],
      lip: 0.15,
      nose: [0.03, 0, 0.04, 0.1],
      cab: [
        [0.08, 0.86],
        [0.22, 1.05],
        [0.33, 1.17],
        [0.43, 1.21],
        [0.52, 1.19],
        [0.58, 1.12],
        [0.73, 0.82]
      ],
      mask: '.....o',
      panes: [[0.38, 0.72]],
      cabWide: [0.84, 0.6],
      // Dwa kolory rozdzielone łukiem za drzwiami
      paint: (strip, f, c) => (f < 0.4 || (strip === 0 && f < 0.72) ? shade(c, 0.32) : c),
      tint: '#22303b'
    },
    detale: a => {
      // Podkowa: najdroższy grill na świecie
      a.naklejka(1, 0.2, 0, 0.42, 0.36, CHROM, {lift: 0.05, gloss: 0.9})
      a.naklejka(1, 0.23, 0, 0.33, 0.29, '#17181c', {lift: 0.065})
      a.srednie(() => a.naklejka(1, 0.2, 0.52, 0.42, 0.16, '#17181c'))
      oko(a, 0.92, 0.64, 0.14, 0.69)
      // Srebrne „C" za drzwiami
      a.srednie(() => {
        const [r, n] = [0.047, a.detal ? 6 : 10]
        const [cx, cy, z] = [a.x(0.435), 0.092, a.bok(0.42, 0.55) + 0.003]
        a.look({gloss: 0.9}, () => {
          for (let i = 0; i < n; i++) {
            const t = (k: number): number => Math.PI * (0.42 + (k / n) * 1.16)
            const p = (k: number, q: number): readonly [number, number, number] => [
              cx + Math.cos(t(k)) * r * q,
              cy + Math.sin(t(k)) * r * q,
              z - Math.max(0, Math.sin(t(k))) * 0.012
            ]
            a.both(p(i, 1), p(i, 0.84), p(i + 1, 0.84), p(i + 1, 1), CHROM)
          }
        })
      })
      // Dwa wloty na dachu karmią szesnaście cylindrów
      a.box(0.33, 1.13, 0.36, 0.5, 0.14, 0.24, '#d6d9dd', {para: true, taper: 0.8, gloss: 0.8})
      a.srednie(() => a.box(0.392, 1.15, 0.36, 0.03, 0.09, 0.17, '#17181c', {para: true}))
      a.box(0.17, 0.94, 0, 0.7, 0.1, 0.62, '#4a4f59', {taper: 0.85})
      a.drobne(() => {
        for (let i = 0; i < 4; i++) a.box(0.12 + i * 0.032, 1.03, 0, 0.05, 0.03, 0.5, CHROM)
      })
      for (const z of [0.44, 0.68]) a.lampa(-1, 0.54, z, 0.17, 0.15, {okragla: true})
      dyfuzor(a, 1.2)
      rury(a, 0.26, [0], 0.12)
      a.tablice(0.15, {przod: false, tyl: 0.36})
      a.spojler(0.035, 1.0, 1.4, 0.26, shade(a.color, 0.32), {nogi: 0.36})
      a.drzwi([0.45, 0.66], [], a.color)
      a.lusterka(0.65, 0.92)
    }
  },

  maklaren: {
    k: {
      long: 4.59,
      wide: 1.95,
      axles: [0.215, 0.795],
      wheel: 0.34,
      tyre: 0.32,
      felga: {wzor: 'gwiazda', color: '#2f323b', zacisk: '#f0c21a'},
      low: 0.12,
      crease: 0.42,
      deck: [
        [0, 0.7, 0.02],
        [0.04, 0.84, 0],
        [0.22, 0.9, -0.03],
        [0.44, 0.66, 0.02],
        [0.66, 0.68, 0.02],
        [0.8, 0.76, -0.1],
        [0.93, 0.56, 0],
        [1, 0.34, 0.03]
      ],
      plan: [
        [0, 0.84],
        [0.04, 0.95],
        [0.2, 1],
        [0.42, 0.86],
        [0.62, 0.88],
        [0.8, 0.98],
        [0.93, 0.88],
        [1, 0.68]
      ],
      flank: [0.96, 1, 0.92, 0.74],
      lip: 0.14,
      cab: [
        [0.08, 0.84],
        [0.26, 1.08],
        [0.38, 1.18],
        [0.48, 1.19],
        [0.56, 1.12],
        [0.76, 0.68]
      ],
      mask: '....o',
      panes: [[0.4, 0.72]],
      cabWide: [0.74, 0.5],
      tint: '#1d2831',
      front: '#2c3f4f',
      roof: '#1f2127',
      under: '#1b1c21'
    },
    detale: a => {
      // Uśmiechnięte lampy
      a.look({neon: 0.8, gloss: 0.9}, () => {
        for (const m of [1, -1]) {
          const p = (f: number, y: number, z: number): readonly [number, number, number] => [a.x(f), y * MY, m * z * MZ]
          const [q, r, u, v] = [p(0.99, 0.35, 0.4), p(0.945, 0.43, 0.72), p(0.89, 0.66, 0.78), p(0.945, 0.51, 0.6)]
          if (m > 0) a.s.quad(q, r, u, v, '#f4f7ff')
          else a.s.quad(r, q, v, u, '#f4f7ff')
        }
      })
      a.naklejka(1, 0.13, 0, 1.0, 0.12, '#17181c')
      wlot(a, [
        [0.31, 0.26],
        [0.6, 0.3],
        [0.44, 0.6],
        [0.31, 0.72]
      ])
      a.box(0.31, 1.12, 0, 0.42, 0.16, 0.34, '#1f2127', {taper: 0.8})
      a.naklejka(-1, 0.4, 0, 1.4, 0.26, '#17181c')
      // Tylne światła to jedna cienka linia
      a.lampa(-1, 0.66, 0.42, 0.62, 0.04, {moc: 0.7, out: 0.05})
      dyfuzor(a, 1.4)
      rury(a, 0.5, [0], 0.09, '#c98a52')
      a.tablice(0.14, {przod: false, tyl: 0.3})
      a.spojler(0.03, 1.08, 1.6, 0.36, a.color, {nogi: 0.44, tilt: 0.06, koniec: 0.12})
      a.drzwi([0.42, 0.68], [], a.color)
      a.lusterka(0.66, 0.84, '#1f2127', {out: 0.18})
      a.srednie(() => a.pas(0.3, 0.7, 0.14, 0.19, a.color, {lift: 0.05}))
    }
  },

  godzilla: {
    k: {
      long: 4.65,
      wide: 1.9,
      axles: [0.2, 0.8],
      wheel: 0.35,
      tyre: 0.29,
      felga: {wzor: 'szprychy', color: '#8b94a1', zacisk: '#e0a92e'},
      low: 0.16,
      crease: 0.56,
      deck: [
        [0, 0.96, 0],
        [0.02, 1.02, 0],
        [0.2, 1.0, 0.01],
        [0.68, 0.92, 0.03],
        [0.92, 0.82, 0.04],
        [1, 0.66, 0.02]
      ],
      plan: [
        [0, 0.92],
        [0.03, 1],
        [0.28, 1],
        [0.45, 0.95],
        [0.82, 0.98],
        [0.96, 0.92],
        [1, 0.8]
      ],
      nose: [0, 0, 0.04, 0.1],
      cab: [
        [0.07, 0.98],
        [0.25, 1.28],
        [0.34, 1.37],
        [0.46, 1.38],
        [0.52, 1.33],
        [0.69, 0.9]
      ],
      posts: [0.33],
      panes: [
        [0.22, 0.31],
        [0.33, 0.66]
      ],
      cabWide: [0.86, 0.66],
      tint: '#2b3a47'
    },
    detale: a => {
      a.naklejka(1, 0.24, 0, 1.1, 0.32, '#17181c')
      a.lampa(1, 0.58, 0.64, 0.24, 0.16, {out: 0.03, deep: 0.5})
      // Cztery okrągłe światła, po których poznaje się plecy Godzilli
      for (const z of [0.42, 0.7]) a.lampa(-1, 0.68, z, 0.2, 0.17, {okragla: true, ramka: DARK, moc: 0.65})
      a.zderzaki(a.color, 0.28, 0.28, {out: 0.05, przod: false})
      dyfuzor(a, 1.3, 0.2)
      rury(a, 0.22, [0.42, 0.6], 0.06)
      a.tablice(0.26, {out: 0.06, tyl: 0.42})
      a.spojler(0.05, 1.24, 1.66, 0.28, a.color, {nogi: 0.56, tilt: 0.03})
      wlot(a, [
        [0.655, 0.4],
        [0.69, 0.4],
        [0.69, 0.68],
        [0.665, 0.68]
      ])
      a.srednie(() => a.box(0.84, 0.925, 0.3, 0.3, 0.03, 0.2, '#17181c', {para: true}))
      a.pas(0.29, 0.71, 0.18, 0.25, DARK)
      a.drzwi([0.32, 0.63], [0.37], a.color)
      a.lusterka(0.64, 1.0)
    }
  },

  supra: {
    k: {
      long: 4.51,
      wide: 1.83,
      axles: [0.205, 0.785],
      wheel: 0.33,
      tyre: 0.28,
      felga: {wzor: 'szprychy', color: '#e6e8ea'},
      low: 0.15,
      crease: 0.5,
      deck: [
        [0, 0.7, 0.05],
        [0.04, 0.86, 0.03],
        [0.2, 0.92, 0.01],
        [0.62, 0.82, 0.03],
        [0.82, 0.8, 0.02],
        [0.94, 0.66, 0.05],
        [1, 0.46, 0.04]
      ],
      plan: [
        [0, 0.8],
        [0.06, 0.96],
        [0.2, 1],
        [0.46, 0.93],
        [0.8, 0.97],
        [0.94, 0.86],
        [1, 0.68]
      ],
      flank: [0.93, 1, 0.94, 0.78],
      lip: 0.13,
      cab: [
        [0.08, 0.88],
        [0.23, 1.14],
        [0.33, 1.26],
        [0.44, 1.28],
        [0.51, 1.22],
        [0.67, 0.81]
      ],
      mask: 'oo..o',
      posts: [0.34],
      panes: [
        [0.24, 0.32],
        [0.34, 0.64]
      ],
      cabWide: [0.86, 0.64]
    },
    detale: a => {
      a.naklejka(1, 0.18, 0, 0.9, 0.2, '#17181c')
      for (const [f, z] of [
        [0.945, 0.6],
        [0.915, 0.72]
      ] as const)
        oko(a, f, z, 0.09, f > 0.93 ? 0.63 : 0.7)
      for (const z of [0.36, 0.53, 0.7]) a.lampa(-1, 0.56, z, 0.14, 0.13, {okragla: true, color: z < 0.4 ? '#f0902a' : '#e2352b'})
      // Skrzydło wielkości deski do prasowania
      a.spojler(0.07, 1.36, 1.66, 0.34, a.color, {nogi: 0.66, tilt: 0.05, koniec: 0.05})
      a.box(0.09, 0.86, 0.66, 0.3, 0.5, 0.06, a.color, {para: true, taper: 0.7})
      dyfuzor(a, 1.0)
      a.walec(0.0, 0.24, 0.5, 0.1, 0.24, CHROM, {cap: '#15161a', sides: 8})
      a.tablice(0.16, {out: 0.05, tyl: 0.34})
      wlot(a, [
        [0.29, 0.42],
        [0.33, 0.42],
        [0.32, 0.66],
        [0.295, 0.7]
      ])
      // Naklejki dodają moc, najwięcej te szybkie i wściekłe
      a.srednie(() => {
        a.pas(0.34, 0.66, 0.4, 0.5, '#4fc04a')
        a.pas(0.42, 0.74, 0.5, 0.54, '#2f78b7', {lift: 0.025})
      })
      a.drzwi([0.34, 0.63], [0.39], a.color)
      a.lusterka(0.63, 0.88)
      a.srednie(() => a.box(0.8, 0.83, 0, 0.5, 0.05, 0.5, shade(a.color, 0.9), {taper: 0.8}))
    }
  },

  aston: {
    k: {
      long: 4.57,
      wide: 1.7,
      axles: [0.215, 0.79],
      wheel: 0.33,
      tyre: 0.19,
      felga: {wzor: 'gwiazda', color: '#d6d9dd'},
      low: 0.19,
      crease: 0.54,
      deck: [
        [0, 0.68, 0.04],
        [0.03, 0.82, 0.03],
        [0.2, 0.9, 0.02],
        [0.64, 0.88, 0.05],
        [0.86, 0.84, 0.05],
        [0.96, 0.72, 0.06],
        [1, 0.56, 0.03]
      ],
      plan: [
        [0, 0.76],
        [0.05, 0.92],
        [0.18, 1],
        [0.84, 1],
        [0.95, 0.9],
        [1, 0.72]
      ],
      flank: [0.93, 1, 0.93, 0.78],
      lip: 0.14,
      cab: [
        [0.1, 0.86],
        [0.23, 1.18],
        [0.32, 1.32],
        [0.42, 1.35],
        [0.5, 1.31],
        [0.54, 1.24],
        [0.65, 0.86]
      ],
      mask: 'oo...o',
      posts: [0.32],
      panes: [
        [0.24, 0.31],
        [0.33, 0.62]
      ],
      cabWide: [0.86, 0.66]
    },
    detale: a => {
      // Grill w kształcie uprzejmego uśmiechu
      a.naklejka(1, 0.36, 0, 0.6, 0.2, CHROM, {gloss: 0.9, lift: 0.04})
      kratka(a, 1, 0.385, 0.52, 0.14, '#23252c', CHROM, 3, 0.055)
      oko(a, 0.93, 0.6, 0.13, 0.755)
      a.srednie(() => a.lampa(1, 0.34, 0.5, 0.1, 0.09, {okragla: true, color: '#f0902a', moc: 0.3}))
      for (const y of [0.46, 0.6]) a.lampa(-1, y, 0.52, 0.1, 0.09, {okragla: true, ramka: CHROM})
      a.zderzaki(CHROM, 0.27, 0.08, {out: 0.11})
      a.tablice(0.23, {out: 0.15, tyl: 0.42})
      a.srednie(() => a.pas(0.645, 0.69, 0.5, 0.64, '#23252c'))
      a.drobne(() => a.pas(0.65, 0.69, 0.56, 0.58, CHROM, {lift: 0.03, gloss: 0.9}))
      a.bevel(0.8, 0.88, 0, 0.72, 0.07, 0.3, a.color, 0.04)
      rury(a, 0.22, [0.4], 0.045)
      a.drzwi([0.33, 0.61], [0.38])
      // Marcin lubi wiedzieć, kto jedzie z tyłu
      a.lusterka(0.88, 0.94, CHROM, {out: -0.08})
      a.srednie(() => a.pas(0.26, 0.74, 0.22, 0.26, CHROM, {gloss: 0.9}))
    }
  },

  rolls: {
    k: {
      long: 5.7,
      wide: 1.98,
      axles: [0.195, 0.825],
      wheel: 0.4,
      tyre: 0.25,
      felga: {wzor: 'szprychy', color: '#d6d9dd'},
      low: 0.2,
      crease: 0.7,
      deck: [
        [0, 0.86, 0.02],
        [0.03, 1.0, 0.02],
        [0.2, 1.08, 0.02],
        [0.68, 1.12, 0.03],
        [0.95, 1.06, 0.05],
        [1, 1.0, 0.04]
      ],
      plan: [
        [0, 0.88],
        [0.04, 0.98],
        [0.1, 1],
        [0.95, 1],
        [1, 0.94]
      ],
      flank: [0.95, 1, 0.97, 0.88],
      lip: 0.1,
      cab: [
        [0.13, 1.04],
        [0.225, 1.52],
        [0.29, 1.62],
        [0.46, 1.64],
        [0.52, 1.58],
        [0.64, 1.09]
      ],
      posts: [0.235, 0.4],
      cabWide: [0.88, 0.72],
      paint: (strip, _f, c) => (strip >= 1 ? c : shade(c, 0.98)),
      tint: '#22303b'
    },
    detale: a => {
      // Świątynia na kółkach, z figurką, która wyskakuje na życzenie
      a.box(0.998, 0.38, 0, 0.12, 0.68, 0.86, CHROM, {gloss: 0.9})
      a.srednie(() => a.box(0.998, 1.06, 0, 0.14, 0.07, 0.94, '#e4e8ec', {taper: 0.92, gloss: 0.9}))
      a.drobne(() => {
        for (let i = -4; i <= 4; i++) a.box(1.009, 0.42, i * 0.085, 0.03, 0.6, 0.03, '#4a4f59')
        a.box(0.995, 1.13, 0, 0.06, 0.1, 0.05, CHROM, {taper: 0.5, gloss: 0.9})
        a.box(0.985, 1.19, 0, 0.12, 0.05, 0.12, CHROM, {taper: 0.4, gloss: 0.9})
      })
      a.lampa(1, 0.76, 0.7, 0.4, 0.12, {out: 0.04, deep: 0.3})
      a.lampa(1, 0.48, 0.72, 0.18, 0.15, {okragla: true, moc: 0.4, ramka: CHROM})
      a.lampa(-1, 0.62, 0.74, 0.16, 0.3, {ramka: CHROM})
      a.zderzaki(shade(a.color, 0.96), 0.22, 0.2, {out: 0.06})
      a.srednie(() => a.naklejka(1, 0.23, 0, 1.3, 0.07, CHROM, {lift: 0.09, gloss: 0.9}))
      a.tablice(0.27, {out: 0.1, tyl: 0.46})
      a.srednie(() => {
        a.pas(0.04, 0.96, 0.9, 0.925, CHROM, {gloss: 0.9})
        a.pas(0.27, 0.75, 0.22, 0.27, CHROM, {gloss: 0.9})
      })
      // Maska z polerowanej stali
      a.srednie(() => a.box(0.82, 1.13, 0, 1.44, 0.025, 0.9, '#aab0b8', {taper: 0.98, gloss: 0.9}))
      a.drzwi([0.24, 0.415, 0.6], [0.4, 0.435])
      a.lusterka(0.62, 1.16)
    }
  }
}
