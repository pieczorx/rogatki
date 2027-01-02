import {hash} from '../../../../shared/random.ts'
import {shade, type Vec} from '../../kit.ts'
import type {Bryla} from '../bryla.ts'
import {write} from '../letters.ts'
import type {Part} from '../livery.ts'
import {beam, both, circle, drum, flat, type Frame, frame, GOLD, pane, place, rim, slat, turned, wire} from '../parts.ts'
import {lina, listek, naczynie, obrecz, odwrotnie, oko, owal, palak, plyta, podwozie} from './czesci.ts'
import type {Projekty} from './projekt.ts'

/** Tyle boków ma słoik, a słup bursztynu w środku tyle samo, więc ścianki leżą równo */
const BOKI = 14

/**
 * Miejsce na ściance owalu: `u` to droga po szkle od środka burty w prawo, `h` wysokość. Etykieta i litery siadają dzięki temu
 * na ściankach, a nie wiszą przed nimi.
 */
function naSzkle(x: number, rx: number, rz: number, side: number, u: number, h: number): Frame {
  const rog = (k: number): [number, number] => {
    const a = ((k + 0.5) * 2 * Math.PI) / BOKI
    return [Math.sin(a) * rx, Math.cos(a) * rz]
  }
  let k = -1
  let zostalo = Math.abs(u) + rog(0)[0]
  let dlugosc = 2 * rog(0)[0]
  while (zostalo > dlugosc) {
    zostalo -= dlugosc
    k++
    dlugosc = Math.hypot(rog(k + 1)[0] - rog(k)[0], rog(k + 1)[1] - rog(k)[1])
  }
  const [[a, b], [c, d]] = [rog(k), rog(k + 1)]
  const [du, dw] = [(c - a) / dlugosc, (d - b) / dlugosc]
  const w = u < 0 ? -side : side
  return frame([x + w * (a + du * zostalo), h, side * (b + dw * zostalo)], [-dw * w, 0, du * side])
}

/** Wielki słoik po ogórkach na obrusie w kratkę: zakrętka stoi obok, koper został, a na etykiecie ktoś poprawił, co jest w środku */
function sloik(p: Part): Bryla {
  const {c} = p
  const {s, l, y} = podwozie(p, '#6b4a2c', '#8a633c')
  const [x, rx, rz] = [-0.125, 0.33, 0.222]
  const dno = y + 0.006
  // Obrus zwisa z pokładu
  s.as({gloss: 0}, () => {
    s.box(0, y - 0.052, 0, 2 * l - 0.03, 0.056, 0.484, c.accent, {bottom: true})
    s.drobne(() => {
      const top = frame([0, y + 0.004, 0], [0, 1, 0], [0, 0, -1])
      const [nx, nz] = [13, 6]
      const [a, b] = [(2 * l - 0.03) / nx, 0.484 / nz]
      for (let i = 0; i < nx; i++) {
        for (let k = 0; k < nz; k++) if ((i + k) % 2) pane(s, top, (i - (nx - 1) / 2) * a, (k - (nz - 1) / 2) * b, a, b, c.body, 0.001)
        if (i % 2)
          both(side => pane(s, frame([(i - (nx - 1) / 2) * a, y - 0.024, side * 0.242], [0, 0, side]), 0, 0, a, 0.054, c.body, 0.001))
      }
    })
  })
  const SZKLO = '#cfe9dd'
  s.as({gloss: 0.95}, () => {
    // Szkło widać tylko z tyłu: przednia ścianka jest przezroczysta, więc jej nie ma, a zostają grube dno, gwint i błyski
    const pierscienie = [
      [0.96, 0],
      [1, 0.05],
      [1, 0.4],
      [0.93, 0.455],
      [0.8, 0.49],
      [0.8, 0.565]
    ] as const
    const at = (i: number, k: number): Vec => {
      const a = (i / BOKI) * Math.PI * 2
      const [q, h] = pierscienie[k]!
      return [x + Math.cos(a) * rx * q, dno + h, -Math.sin(a) * rz * q]
    }
    for (let k = 0; k < pierscienie.length - 1; k++)
      for (let i = 0; i < BOKI; i++) {
        s.quad(at(i + 1, k), at(i, k), at(i, k + 1), at(i + 1, k + 1), shade(SZKLO, [0.8, 0.94, 1, 1.04, 0.98][k]! * (i % 2 ? 1 : 0.97)))
        if (k === 4) s.quad(at(i, k), at(i + 1, k), at(i + 1, k + 1), at(i, k + 1), shade(SZKLO, i % 2 ? 1 : 0.94))
      }
    const tu = {x, n: BOKI}
    flat(
      s,
      frame([x, dno + 0.012, 0], [0, 1, 0], [0, 0, -1]),
      circle(1, BOKI).map(([a, b]) => [a * rx * 0.97, b * rz * 0.97] as const),
      '#a9cfbd'
    )
    obrecz(s, [rx * 0.96, rz * 0.96, dno], 0.03, 0.012, '#a9d2bf', tu)
    const pasek = (q: number, d: number, a: number, b: number, kolor: string): void =>
      owal(
        s,
        [
          [rx * q + d, rz * q + d, dno + a],
          [rx * q + d, rz * q + d, dno + b]
        ],
        kolor,
        tu
      )
    pasek(1, 0.002, 0.394, 0.404, '#f2fbf6')
    obrecz(s, [rx * 0.8, rz * 0.8, dno + 0.515], 0.018, 0.01, '#dff4ea', tu)
    // Brzeg zawinięty do środka, a pod nim dalej widać bursztyn
    owal(
      s,
      [
        [rx * 0.8, rz * 0.8, dno + 0.545],
        [rx * 0.8 + 0.01, rz * 0.8 + 0.01, dno + 0.562],
        [rx * 0.8 - 0.002, rz * 0.8 - 0.002, dno + 0.577],
        [rx * 0.8 - 0.022, rz * 0.8 - 0.022, dno + 0.566]
      ],
      ['#d8efe4', '#f8fffb', '#e3f5ec'],
      tu
    )
    s.as({gloss: 0}, () => pasek(0.8, 0.005, 0.492, 0.508, '#c9a46a'))
    both(side => {
      for (const [u, h, w, d] of [
        [-0.335, 0.2, 0.02, 0.27],
        [-0.302, 0.22, 0.008, 0.2],
        [0.34, 0.25, 0.012, 0.17],
        [-0.12, 0.362, 0.07, 0.014],
        [0.16, 0.055, 0.1, 0.01]
      ] as const)
        pane(s, naSzkle(x, rx, rz, side, u, dno + h), 0, 0, w, d, '#ffffff', 0.004)
    })
  })
  // Etykieta: z tyłu też ją widać, przez szkło
  both(side => {
    const [u0, u1] = [-0.27, 0.27]
    const ile = 9
    const q = 1.008
    for (let i = 0; i < ile; i++) {
      const at = (k: number, h: number): Vec => naSzkle(x, rx * q, rz * q, side, u0 + ((u1 - u0) * k) / ile, dno + h).o
      for (const [a, b, kolor] of [
        [0.095, 0.115, c.body],
        [0.115, 0.315, '#fbf5e2'],
        [0.315, 0.335, c.body]
      ] as const)
        s.quad(at(i, a), at(i + 1, a), at(i + 1, b), at(i, b), kolor)
      if (i % 3 === 0) s.quad(at(i + 3, 0.095), at(i, 0.095), at(i, 0.335), at(i + 3, 0.335), '#d9cfb4')
    }
    s.drobne(() => {
      const pisz = (text: string, h: number, b: number, kolor: string): void => {
        const krok = h * 0.9
        ;[...text].forEach((litera, i) =>
          write(s, naSzkle(x, rx * q, rz * q, side, (i - (text.length - 1) / 2) * krok, dno + b), litera, h, kolor, {bold: 1.35})
        )
      }
      pisz('OGÓRKI', 0.062, 0.258, shade(c.body, 0.8))
      pisz('BURSZTYN', 0.046, 0.165, '#d2691e')
      for (const [i, u] of [-0.15, -0.09, -0.03, 0.03, 0.09, 0.15].entries())
        pane(s, naSzkle(x, rx * q, rz * q, side, u, dno + 0.25 + i * 0.004), 0, 0, 0.066, 0.011, '#d8322a', 0.008)
    })
  })
  // Koper przywiązany sznurkiem do szyjki
  const [kx, kz] = [x - rx * 0.8 - 0.03, 0.03]
  s.as({sway: 0.03}, () => {
    wire(
      s,
      [
        [kx - 0.06, y + 0.01, kz + 0.03],
        [kx - 0.045, y + 0.36, kz + 0.02],
        [kx, y + 0.53, kz],
        [kx - 0.01, y + 0.68, kz]
      ],
      0.016,
      '#5f9a3a',
      5
    )
    for (let i = 0; i < 9; i++) {
      const a = (i / 8) * Math.PI * 2
      const r = i < 8 ? 0.085 : 0
      const na: Vec = [kx - 0.01 + Math.cos(a) * r, y + 0.725 + (i < 8 ? 0 : 0.03), kz + Math.sin(a) * r]
      beam(s, [kx - 0.01, y + 0.675, kz], na, 0.008, '#6fae45')
      s.cylinder(na[0], na[1] - 0.005, na[2], 0.032, 0.022, i % 2 ? '#d9cf3a' : '#c3c531', {sides: 5, r2: 0.014, top: '#efe56a'})
    }
    s.drobne(() => {
      for (const [h, w] of [
        [0.2, 1],
        [0.3, -1],
        [0.42, 1],
        [0.6, -1]
      ] as const)
        for (const k of [-0.03, 0, 0.03]) {
          const o: Vec = [kx - 0.045 + (h > 0.5 ? 0.045 : 0), y + h, kz + 0.015]
          beam(s, o, [o[0] - 0.045 + Math.abs(k) * 0.4, y + h + 0.05 + k, o[2] + w * 0.06], 0.007, '#7cba4e')
        }
    })
  })
  s.drobne(() => {
    both(side => {
      for (const [a, b] of [
        [0.03, 0.055],
        [0.06, 0.085]
      ] as const)
        beam(s, [x + 0.045, dno + 0.5, side * (rz * 0.8 + 0.01)], [x + a + b, dno + 0.41 + a, side * (rz + 0.012)], 0.009, '#c9a46a')
    })
  })
  // Zakrętka oparta o słoik
  const z = frame([0.345, y + 0.152, 0], [0.8, 0.6, 0])
  s.as({gloss: 0.8}, () => {
    const r = 0.18
    drum(s, z, r, 0.05, 16, c.body, null)
    turned(
      s,
      z,
      [
        [r, 0.05],
        [r * 0.9, 0.058],
        [r * 0.84, 0.05],
        [0, 0.05]
      ],
      16,
      [shade(c.body, 1.5), shade(c.body, 0.8), c.accent]
    )
    flat(s, odwrotnie(z), circle(r, 16), c.roof)
    const g = {...z, o: place(z, 0, 0, 0.051)}
    flat(
      s,
      g,
      circle(1, 9).map(([a, b]) => [a * 0.1 + b * 0.012, b * 0.042] as const),
      '#5aa53c',
      0.003
    )
    s.drobne(() => {
      flat(
        s,
        g,
        circle(1, 7).map(([a, b]) => [a * 0.07 + b * 0.01 - 0.01, b * 0.016 + 0.012] as const),
        '#8fcf5f',
        0.005
      )
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2
        const at = (up: number): Vec => place(z, Math.cos(a) * r, Math.sin(a) * r, up)
        beam(s, at(0.004), at(0.046), 0.014, shade(c.body, 1.3))
      }
    })
  })
  // Jeden ogórek nie dał się zjeść, a czosnek nikogo nie obchodzi
  for (const [ox, oz, w] of [
    [0.37, 0.19, 1],
    [-0.44, -0.185, -1]
  ] as const)
    s.as({gloss: 0.6}, () => {
      const f = frame([ox - 0.075, y + 0.04, oz], [1, 0.02, w * 0.12])
      turned(
        s,
        f,
        [
          [0, 0],
          [0.028, 0.012],
          [0.037, 0.06],
          [0.034, 0.12],
          [0.018, 0.15],
          [0, 0.155]
        ],
        7,
        ['#7dbb4a', '#4f9a35', '#458c2f', '#5aa53c', '#9ccf66']
      )
      s.drobne(() => {
        for (let i = 0; i < 7; i++)
          s.cylinder(ox - 0.05 + i * 0.016, y + 0.066 - (i % 2) * 0.006, oz + ((i % 3) - 1) * 0.02, 0.007, 0.012, '#a6d672', {
            sides: 4,
            r2: 0
          })
      })
    })
  s.lathe(
    0.43,
    y + 0.004,
    -0.185,
    [
      [0.02, 0],
      [0.042, 0.02],
      [0.034, 0.045],
      [0.008, 0.066],
      [0.006, 0.09]
    ],
    ['#efe6e0', '#fbf6f2', '#e7d5dc', '#d8c8b0'],
    7
  )
  return s
}

/** Kandelabr: trzy świece na złotym ramieniu; płomień świeci zawsze */
function swieca(s: Bryla, x: number, y: number, z: number, h: number): void {
  s.drobne(() => s.cylinder(x, y, z, 0.02, 0.012, GOLD, {sides: 6, r2: 0.026, top: shade(GOLD, 1.3)}))
  s.cylinder(x, y + 0.012, z, 0.011, h, '#fff6dc', {sides: 5})
  s.as({neon: 0.95}, () => s.cylinder(x, y + h + 0.012, z, 0.011, 0.034, '#ffb52e', {sides: 4, r2: 0}))
}

/** Bursztynowa sala: złote ramy, lustra na obu końcach, a pod łukiem buja się żyrandol */
function komnata(p: Part): Bryla {
  const {c} = p
  const {s, l, y} = podwozie(p, '#4a2a14', '#7a4a24')
  const [hx, hz, h] = [l - 0.05, 0.228, 0.3]
  const zloto = c.accent
  const jasne = shade(zloto, 1.2)
  s.as({gloss: 0.85}, () => {
    naczynie(
      s,
      [
        [hx, hz, y],
        [hx, hz, y + h]
      ],
      c.body,
      {kanty: true, gruba: 0.026, srodek: shade(c.body, 0.62), brzeg: jasne, dno: '#5e3418'}
    )
    for (const [b, wys, out, k] of [
      [0, 0.032, 0.012, 0.85],
      [h - 0.026, 0.026, 0.016, 1]
    ] as const)
      both(side => s.box(0, y + b, side * (hz + 0.002), 2 * hx, wys, 2 * out, shade(zloto, k), {bottom: true, top: jasne}))
    both(side => {
      const ile = 6
      const a = (2 * (hx - 0.03)) / ile
      const f = frame([0, y + 0.032 + (h - 0.058) / 2, side * hz], [0, 0, side])
      for (let i = 0; i < ile; i++) {
        const u = (i - (ile - 1) / 2) * a
        rim(s, f, u, 0, a - 0.062, h - 0.11, 0.014, 0.016, zloto)
        // Mozaika: w każdej ramie sześć kawałków, każdy z innego morza
        s.as({neon: 0.14, gloss: 1}, () => {
          const [w, v] = [(a - 0.064) / 2, (h - 0.112) / 2]
          const m: [number, number] = [((hash(i, 3) & 31) / 31 - 0.5) * w * 0.9, ((hash(i, 4) & 31) / 31 - 0.5) * v * 0.8]
          const rama = [
            [-w, -v],
            [w * 0.1, -v],
            [w, -v],
            [w, v * 0.2],
            [w, v],
            [-w * 0.3, v],
            [-w, v],
            [-w, -v * 0.1]
          ] as const
          rama.forEach((r, k) => {
            const n = rama[(k + 1) % rama.length]!
            const kolor = shade(c.body, [1.1, 1.35, 0.85, 1.22, 0.95, 1.45, 0.78, 1.28][(k + i * 3) % 8]!)
            flat(
              s,
              f,
              [
                [u + m[0], m[1]],
                [u + r[0], r[1]],
                [u + n[0], n[1]]
              ],
              kolor,
              0.004
            )
          })
        })
      }
      for (let i = 0; i <= ile; i++) {
        const u = (i - ile / 2) * a
        slat(s, f, u, 0, 0.026, h - 0.058, 0.016, shade(zloto, 1.08))
        s.drobne(() => {
          slat(s, f, u, (h - 0.058) / 2 - 0.014, 0.038, 0.022, 0.022, jasne)
          slat(s, f, u, -(h - 0.058) / 2 + 0.01, 0.036, 0.02, 0.02, zloto)
        })
      }
    })
    // Ściany z lustrami: od środka lustro, od zewnątrz bursztyn
    const szczyt = [
      [-0.235, 0],
      [0.235, 0],
      [0.235, 0.45],
      [0.19, 0.47],
      [0.17, 0.53],
      [0.11, 0.56],
      [0.07, 0.615],
      [0, 0.635],
      [-0.07, 0.615],
      [-0.11, 0.56],
      [-0.17, 0.53],
      [-0.19, 0.47],
      [-0.235, 0.45]
    ] as const
    for (const e of [1, -1]) {
      plyta(s, frame([e * (hx - 0.012), y, 0], [e, 0, 0]), szczyt, 0.036, c.body, {brzeg: zloto, tyl: shade(c.body, 0.9)})
      for (const w of [1, -1]) {
        const srodek = w === -1
        const f = frame([e * (hx + (srodek ? -0.012 : 0.024)), y + (srodek ? 0.34 : 0.28), 0], [e * w, 0, 0])
        const luk = (q: number): [number, number][] => [
          [-0.15 * q, -0.2 * q],
          [0.15 * q, -0.2 * q],
          [0.15 * q, 0.1 * q],
          [0.1 * q, 0.19 * q],
          [0, 0.235 * q],
          [-0.1 * q, 0.19 * q],
          [-0.15 * q, 0.1 * q]
        ]
        flat(s, f, luk(1.14), zloto, 0.006)
        flat(s, f, luk(1.05), jasne, 0.009)
        flat(s, f, luk(0.95), srodek ? '#bcd9e6' : shade(c.body, 1.25), 0.012)
        if (srodek)
          for (const [k, t] of [
            [-0.05, 0.03],
            [0.0, 0.012]
          ] as const)
            flat(
              s,
              f,
              [
                [k - 0.06, -0.16],
                [k - 0.06 + t, -0.16],
                [k + 0.07 + t, 0.12],
                [k + 0.07, 0.12]
              ],
              '#f4fcff',
              0.014
            )
        else
          s.as({neon: 0.14}, () => {
            for (let i = 0; i < 7; i++) {
              const q = luk(0.93)
              const [a, b] = [q[i]!, q[(i + 1) % 7]!]
              flat(s, f, [[0.02, 0.03], a, b], shade(c.body, [0.9, 1.4, 1.05, 1.3, 0.8, 1.2, 1.45][i]!), 0.014)
            }
          })
      }
      // Korona ze szczytu: kropla bursztynu w złotych liściach
      const k = e * (hx + 0.006)
      s.as({neon: 0.3, gloss: 1}, () => s.ico(k, y + 0.685, 0, 0.042, ['#ffae3a', '#ffc861', '#f08a1c'], {squash: 1.25}))
      s.cylinder(k, y + 0.628, 0, 0.034, 0.024, zloto, {sides: 7, r2: 0.022})
      both(side => {
        beam(s, [k, y + 0.64, side * 0.02], [k, y + 0.69, side * 0.07], 0.022, zloto, 4)
        swieca(s, k, y + 0.47, side * 0.21, 0.05)
      })
    }
  })
  // W środku złote płyciny i posadzka w szachownicę
  s.drobne(() => {
    both(side => {
      const w = frame([0, y + h / 2 + 0.01, side * (hz - 0.026)], [0, 0, -side])
      for (let i = 0; i < 6; i++) {
        const u = (i - 2.5) * ((2 * hx - 0.06) / 6)
        pane(s, w, u, 0, 0.18, 0.21, shade(zloto, 0.9), 0.002)
        pane(s, w, u, 0, 0.155, 0.185, shade(c.body, 1.05), 0.003)
      }
    })
    const f = frame([0, y + 0.01, 0], [0, 1, 0], [0, 0, -1])
    const [nx, nz] = [14, 4]
    const [a, b] = [(2 * hx - 0.06) / nx, 0.1]
    for (let i = 0; i < nx; i++)
      for (let k = 0; k < nz; k++) if ((i + k) % 2) pane(s, f, (i - (nx - 1) / 2) * a, (k - (nz - 1) / 2) * b, a, b, '#e0b06a', 0.002)
  })
  // Łuk nad salą
  s.as({gloss: 0.9}, () => {
    both(side => s.box(0, y + h - 0.01, side * 0.222, 0.07, 0.05, 0.05, zloto, {taper: 0.7, top: jasne, bottom: true}))
    palak(s, [0, y + h + 0.03, -0.222], [0, y + h + 0.03, 0.222], 0.37, 0.013, zloto, {n: 8})
    s.ico(0, y + h + 0.41, 0, 0.026, jasne)
  })
  // Żyrandol buja się razem z wagonem
  const hak = y + h + 0.39
  s.ruch('wahacz', 0, hak, 0.13, () =>
    s.as({gloss: 0.9}, () => {
      const g = hak - 0.19
      beam(s, [0, hak, 0], [0, g, 0], 0.01, jasne, 4)
      s.lathe(
        0,
        g - 0.03,
        0,
        [
          [0, 0],
          [0.03, 0.022],
          [0.016, 0.05],
          [0.028, 0.065],
          [0, 0.085]
        ],
        [zloto, jasne, zloto, jasne],
        7
      )
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2
        const [cx, cz] = [Math.cos(a), Math.sin(a)]
        wire(
          s,
          [
            [cx * 0.02, g, cz * 0.02],
            [cx * 0.07, g - 0.02, cz * 0.07],
            [cx * 0.115, g + 0.012, cz * 0.115]
          ],
          0.012,
          zloto,
          4
        )
        swieca(s, cx * 0.115, g + 0.012, cz * 0.115, 0.03)
        s.as({neon: 0.3}, () =>
          s.drobne(() => {
            const o: Vec = [cx * 0.07, g - 0.056, cz * 0.07]
            s.cylinder(o[0], o[1], o[2], 0.012, 0.03, '#ffae3a', {sides: 4, r2: 0})
            s.cylinder(o[0], o[1] - 0.018, o[2], 0.001, 0.018, '#f08a1c', {sides: 4, r2: 0.012})
          })
        )
      }
      s.as({neon: 0.3}, () => s.ico(0, g - 0.05, 0, 0.022, ['#ffae3a', '#f08a1c'], {squash: 1.4}))
    })
  )
  return s
}

/**
 * Bryła bursztynu, przez którą widać. Rysuje się tylko jej tylna ścianka i dół, a z przodu zostają krawędzie i błyski, więc
 * to, co w niej utknęło, jest naprawdę w środku.
 */
function zatopione(s: Bryla, x: number, y: number, rx: number, rz: number, h: number, kolor: string): void {
  const n = 9
  const pietra = [
    [0.66, 0],
    [0.93, 0.16],
    [1, 0.46],
    [0.82, 0.76],
    [0.4, 0.97]
  ] as const
  const at = (i: number, k: number): Vec => {
    const j = ((i % n) + n) % n
    const los = (hash(j, k, 5) & 255) / 255 - 0.5
    const a = ((j + (k % 2) * 0.5) / n) * Math.PI * 2
    const q = pietra[k]![0] * (1 + los * 0.13)
    return [x + Math.cos(a) * rx * q, y + h * (pietra[k]![1] + (k ? los * 0.05 : 0)), -Math.sin(a) * rz * q]
  }
  const sciany: [Vec, Vec, Vec][] = []
  for (let k = 0; k < pietra.length - 1; k++)
    for (let i = 0; i < n; i++)
      if (k % 2) sciany.push([at(i, k), at(i + 1, k), at(i + 1, k + 1)], [at(i, k), at(i + 1, k + 1), at(i, k + 1)])
      else sciany.push([at(i, k), at(i + 1, k), at(i, k + 1)], [at(i + 1, k), at(i + 1, k + 1), at(i, k + 1)])
  const czubek: Vec = [x + 0.01, y + h, 0.01]
  for (let i = 0; i < n; i++) sciany.push([at(i, 4), at(i + 1, 4), czubek])
  s.as({gloss: 1, neon: 0.5}, () => {
    for (const [i, [a, b, d]] of sciany.entries()) {
      s.tri(d, b, a, shade(kolor, 1.02 + (hash(i, 9) % 7) * 0.08))
      if (i < 2 * n) s.tri(a, b, d, shade(kolor, 0.8 + (hash(i, 8) % 5) * 0.06))
    }
    for (let i = 0; i < n; i++) s.tri(at(i, 0), at(i + 1, 0), [x, y + 0.004, 0], shade(kolor, 0.85))
  })
  s.as({gloss: 1, neon: 0.5}, () => {
    s.drobne(() => {
      for (let i = 0; i < n; i++)
        for (const k of [1, 2, 3]) {
          beam(s, at(i, k), at(i, k + 1), 0.006, '#ffd894')
          if (k < 3) beam(s, at(i, k), at(i + (k % 2 ? 1 : -1), k + 1), 0.006, '#ffd894')
        }
    })
    // Błyski na kilku ściankach
    for (const i of [22, 33, 40, 51, 58, 69]) {
      const [a, b, d] = sciany[i]!
      const m: Vec = [(a[0] + b[0] + d[0]) / 3, (a[1] + b[1] + d[1]) / 3, (a[2] + b[2] + d[2]) / 3]
      const k = (v: Vec, q: number): Vec => [m[0] + (v[0] - m[0]) * q, m[1] + (v[1] - m[1]) * q, m[2] + (v[2] - m[2]) * q]
      s.tri(k(a, 0.72), k(b, -0.1), k(d, 0.5), '#ffe3ad')
    }
  })
}

/** Komar z długim nosem i walizeczką: środek tułowia w (x, y) */
function owad(s: Bryla, x: number, y: number): void {
  const [ciemny, jasny] = ['#3a2a1e', '#8a6a48']
  turned(
    s,
    frame([x - 0.02, y, 0], [-0.9, -0.42, 0]),
    [
      [0.03, 0],
      [0.036, 0.04],
      [0.034, 0.08],
      [0.027, 0.115],
      [0.016, 0.145],
      [0, 0.17]
    ],
    7,
    [jasny, ciemny, jasny, ciemny, jasny]
  )
  s.ico(x + 0.01, y + 0.02, 0, 0.046, [ciemny, '#4a3626'], {squash: 1.05})
  s.ico(x + 0.07, y + 0.022, 0, 0.036, [ciemny, '#4a3626'])
  both(side => {
    oko(s, frame([x + 0.078, y + 0.036, side * 0.022], [0.55, 0.2, side]), 0.026, [0.4, 0.3])
    // Nogi jak u pająka, tylko chudsze
    for (const [a, b] of [
      [0.03, 0.06],
      [0, 0],
      [-0.03, -0.07]
    ] as const)
      wire(
        s,
        [
          [x + a, y, side * 0.03],
          [x + a + b * 0.8, y + 0.035, side * 0.085],
          [x + a + b * 1.5, y - 0.1, side * 0.115],
          [x + a + b * 1.5 + 0.02, y - 0.13, side * 0.12]
        ],
        0.009,
        ciemny
      )
    s.as({gloss: 1}, () =>
      listek(
        s,
        [
          [x + 0.01, y + 0.055, side * 0.012],
          [x - 0.06, y + 0.06, side * 0.07],
          [x - 0.15, y + 0.1, side * 0.1],
          [x - 0.165, y + 0.13, side * 0.075],
          [x - 0.09, y + 0.11, side * 0.03]
        ],
        '#fff3d6',
        '#f3dcae'
      )
    )
    beam(s, [x + 0.09, y + 0.045, side * 0.012], [x + 0.125, y + 0.085, side * 0.03], 0.006, ciemny)
  })
  beam(s, [x + 0.095, y + 0.012, 0], [x + 0.19, y - 0.045, 0], 0.011, ciemny, 4)
}

/** Muzealny cokół z komarem w bursztynie: sznury, lampki i skrzynia ze zbiorami */
function komar(p: Part): Bryla {
  const {c} = p
  const {s, l, y} = podwozie(p, '#3a2c22', '#7d5535')
  const drewno = c.roof
  const kx = 0.43
  // Skrzynia wyłożona aksamitem
  const [x0, x1, hz, h] = [-l + 0.012, 0.115, 0.218, 0.275]
  const [sx, hx] = [(x0 + x1) / 2, (x1 - x0) / 2]
  s.as({gloss: 0.5}, () => {
    naczynie(
      s,
      [
        [hx, hz, y],
        [hx, hz, y + h]
      ],
      c.body,
      {x: sx, kanty: true, gruba: 0.024, srodek: '#7c2230', brzeg: shade(drewno, 1.25), dno: '#5e1824'}
    )
    both(side => {
      const f = frame([sx, y + h / 2, side * hz], [0, 0, side])
      for (const b of [-h / 2 + 0.02, h / 2 - 0.02]) slat(s, f, 0, b, 2 * hx, 0.04, 0.014, drewno)
      for (const a of [-hx + 0.022, -0.2, 0.2, hx - 0.022]) slat(s, f, a, 0, 0.044, h, 0.018, shade(drewno, 1.12))
      s.drobne(() => {
        write(s, f, 'MUZEUM', 0.06, c.accent, {lift: 0.003, bold: 1.3})
        for (const a of [-hx + 0.022, -0.2, 0.2, hx - 0.022])
          for (const b of [-h / 2 + 0.02, h / 2 - 0.02]) pane(s, f, a, b, 0.014, 0.014, shade(GOLD, 1.2), 0.0195)
        // Kieliszek i strzałka „tą stroną do góry”
        for (const e of [-1, 1]) {
          const g = {...f, o: place(f, e * (hx + 0.2) * 0.5, 0, 0.003)}
          pane(s, g, 0, -0.03, 0.012, 0.05, '#f4f1e8')
          flat(
            s,
            g,
            [
              [-0.034, 0],
              [0.034, 0],
              [0, 0.05]
            ],
            '#f4f1e8'
          )
          pane(s, g, 0, -0.06, 0.06, 0.012, '#f4f1e8')
        }
      })
    })
    for (const e of [1, -1]) {
      const f = frame([sx + e * hx, y + h / 2, 0], [e, 0, 0])
      for (const b of [-h / 2 + 0.02, h / 2 - 0.02]) slat(s, f, 0, b, 2 * hz, 0.04, 0.01, drewno)
      s.drobne(() => slat(s, f, 0, 0.02, 0.12, 0.02, 0.03, GOLD))
    }
  })
  // Cokół
  s.as({gloss: 0.7}, () => {
    s.bevel(kx, y, 0, 0.5, 0.05, 0.4, shade(c.body, 0.8), {r: 0.012, top: shade(c.body, 1.1)})
    s.box(kx, y + 0.05, 0, 0.4, 0.14, 0.34, c.body, {taper: 0.96})
    s.bevel(kx, y + 0.19, 0, 0.45, 0.035, 0.38, shade(c.body, 1.3), {r: 0.012, top: shade(c.body, 1.5), bottom: true})
    both(side => {
      const f = frame([kx, y + 0.128, side * 0.169], [0, 0.05, side])
      pane(s, f, 0, 0, 0.3, 0.1, '#f0cf7a', 0.004)
      rim(s, f, 0, 0, 0.29, 0.09, 0.01, 0.01, GOLD)
      s.drobne(() => {
        write(s, {...f, o: place(f, 0, 0.02)}, 'DALEKO', 0.03, '#3a2a1e', {lift: 0.006, bold: 1.4})
        write(s, {...f, o: place(f, 0, -0.021)}, 'JESZCZE?', 0.03, '#3a2a1e', {lift: 0.006, bold: 1.4})
      })
    })
  })
  zatopione(s, kx, y + 0.226, 0.275, 0.235, 0.5, c.accent)
  owad(s, kx - 0.005, y + 0.49)
  s.drobne(() =>
    s.as({neon: 0.5}, () => {
      for (const [a, b, d] of [
        [-0.13, 0.33, 0.07],
        [0.15, 0.6, -0.05],
        [0.12, 0.3, 0.06],
        [-0.1, 0.62, -0.06]
      ] as const)
        s.ico(kx + a, y + b, d, 0.013, '#ffe3a8')
    })
  )
  // Słupki ze sznurem: patrzeć wolno, chuchać nie
  s.as({gloss: 0.9}, () => {
    const slupek = (x: number, z: number): void => {
      s.cylinder(x, y, z, 0.022, 0.012, GOLD, {sides: 7, r2: 0.014})
      s.cylinder(x, y + 0.012, z, 0.008, 0.088, shade(GOLD, 1.1), {sides: 5})
      s.ico(x, y + 0.108, z, 0.017, shade(GOLD, 1.25))
    }
    for (const x of [0.17, l - 0.025]) both(side => slupek(x, side * 0.216))
  })
  s.as({gloss: 0}, () => {
    both(side => lina(s, [0.17, y + 0.09, side * 0.216], [l - 0.025, y + 0.09, side * 0.216], 0.045, 0.02, '#c8283a', 6))
    lina(s, [l - 0.025, y + 0.09, 0.216], [l - 0.025, y + 0.09, -0.216], 0.045, 0.02, '#c8283a', 5)
  })
  // Lampki na skrzyni świecą na eksponat
  both(side => {
    const z = side * 0.17
    wire(
      s,
      [
        [x1 - 0.012, y + h, z],
        [x1 - 0.03, y + h + 0.2, z],
        [x1 + 0.012, y + h + 0.26, z * 0.9]
      ],
      0.014,
      '#2b2d34',
      4
    )
    const f = frame([x1 + 0.006, y + h + 0.262, z * 0.9], [0.93, -0.3, -side * 0.2])
    drum(s, f, 0.02, 0.05, 8, '#2b2d34', null, 0, 0.036)
    s.as({neon: 0.9}, () => flat(s, f, circle(0.034, 8), '#fff0c0', 0.046))
    flat(s, odwrotnie(f), circle(0.02, 8), '#3a3d45')
  })
  return s
}

export const BURSZTYN: Projekty = {
  'towarowy-sloik': {
    model: sloik,
    loze: [{x: -0.125, half: 0.305, z: 0.2, dno: 0.205, brzeg: 0.615, gora: 0.66, owal: true, szklo: true, czub: 0.05}]
  },
  'towarowy-komnata': {model: komnata, loze: [{x: 0, half: 0.6, z: 0.198, dno: 0.2, brzeg: 0.485, gora: 0.6, czub: 0.1}]},
  'towarowy-komar': {model: komar, loze: [{x: -0.304, half: 0.392, z: 0.192, dno: 0.2, brzeg: 0.47, gora: 0.6, czub: 0.12}]}
}
