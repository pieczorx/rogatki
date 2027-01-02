import {shade, type Vec} from '../../kit.ts'
import type {Bryla} from '../bryla.ts'
import {BARWY, type Loze, type Sztuka, sztuki} from '../ladunki.ts'
import type {Part} from '../livery.ts'
import {beam, both, circle, drum, fan, flat, type Frame, frame, GOLD, pane, place, rim, turned, wire} from '../parts.ts'
import {gwiazdka, lina, listek, naczynie, obrecz, type Pierscien, podwozie} from './czesci.ts'
import type {Projekty} from './projekt.ts'

/** Układ na środku ścianki `i` w pasie `k` owalu o `n` bokach: wzór leży na porcelanie na płasko */
function scianka(r: readonly Pierscien[], k: number, i: number, n: number, x = 0): Frame {
  const at = ([rx, rz, y]: Pierscien, j: number): Vec => {
    const a = (j / n) * Math.PI * 2
    return [x + Math.cos(a) * rx, y, -Math.sin(a) * rz]
  }
  const [a, b, c, d] = [at(r[k]!, i), at(r[k]!, i + 1), at(r[k + 1]!, i + 1), at(r[k + 1]!, i)]
  const o = [0, 1, 2].map(q => (a[q]! + b[q]! + c[q]! + d[q]!) / 4) as [number, number, number]
  const [ux, uy, uz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
  const [vx, vy, vz] = [d[0] - a[0] + c[0] - b[0], d[1] - a[1] + c[1] - b[1], d[2] - a[2] + c[2] - b[2]]
  return frame(o, [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx])
}

/** Listek herbaty na powierzchni */
const lisc = (s: Bryla, f: Frame, a: number, b: number, r: number, obrot: number, kolor: string, lift: number): void => {
  const [c, q] = [Math.cos(obrot), Math.sin(obrot)]
  const p = (u: number, v: number): [number, number] => [a + (u * c - v * q) * r, b + (u * q + v * c) * r]
  flat(s, f, [p(-1, 0), p(-0.2, -0.42), p(0.5, -0.3), p(1.1, 0), p(0.5, 0.3), p(-0.2, 0.42)], kolor, lift)
}

/** Owalna czasza na osi `f`: pierścienie [promień w prawo, promień w górę, wysunięcie] */
function czasza(s: Bryla, f: Frame, r: readonly (readonly [number, number, number])[], n: number, barwy: readonly string[]): void {
  const at = (k: number, i: number): Vec => {
    const a = (i / n) * Math.PI * 2
    return place(f, Math.cos(a) * r[k]![0], Math.sin(a) * r[k]![1], r[k]![2])
  }
  for (let k = 0; k < r.length - 1; k++)
    for (let i = 0; i < n; i++) s.quad(at(k, i), at(k, i + 1), at(k + 1, i + 1), at(k + 1, i), barwy[Math.min(k, barwy.length - 1)]!)
}

const IX = -0.05
const BOKI = 14

/** Imbryk cioci na serwetce: pokrywka odchylona na zawiasie, na dzióbku gwizdek, a pod nim filiżanka */
function imbryk(p: Part): Bryla {
  const {c} = p
  const {s, l, y} = podwozie(p, '#5a3a28', '#8a5a38')
  const jasny = shade(c.body, 1.28)
  const brzuch: Pierscien[] = [
    [0.205, 0.155, y + 0.03],
    [0.325, 0.232, y + 0.11],
    [0.355, 0.255, y + 0.21],
    [0.32, 0.23, y + 0.315],
    [0.245, 0.185, y + 0.385]
  ]
  // Serwetka z ząbkami
  const zabki = Array.from({length: 32}, (_, i): [number, number] => {
    const a = (i / 32) * Math.PI * 2
    const q = i % 2 ? 1 : 0.93
    return [IX + Math.cos(a) * 0.4 * q, -Math.sin(a) * 0.233 * q]
  })
  s.prism(zabki, y, 0.008, shade(c.accent, 0.85), {top: c.accent})
  s.drobne(() => {
    for (let i = 0; i < 16; i++) {
      const a = ((i + 0.5) / 16) * Math.PI * 2
      drum(s, frame([IX + Math.cos(a) * 0.355, y + 0.008, -Math.sin(a) * 0.207], [0, 1, 0]), 0.009, 0.002, 5, '#8a5a38')
    }
  })
  s.as({gloss: 0.95}, () => {
    obrecz(s, [0.2, 0.15, y + 0.006], 0.03, 0.012, c.roof, {x: IX, n: BOKI})
    naczynie(s, brzuch, [shade(c.body, 0.86), c.body, c.body, jasny], {x: IX, n: BOKI, srodek: '#e6dcc6', dno: '#a8895c', brzeg: c.roof})
    // Ucho z zawijasem
    s.tube(
      [
        [IX - 0.25, y + 0.33, 0],
        [IX - 0.38, y + 0.395, 0],
        [IX - 0.49, y + 0.345, 0],
        [IX - 0.515, y + 0.23, 0],
        [IX - 0.45, y + 0.135, 0],
        [IX - 0.33, y + 0.12, 0]
      ],
      0.028,
      c.accent,
      {sides: 7}
    )
    s.ico(IX - 0.5, y + 0.365, 0, 0.036, c.roof, {squash: 0.8})
    // Dzióbek
    s.tube(
      [
        [IX + 0.27, y + 0.13, 0],
        [IX + 0.39, y + 0.17, 0],
        [IX + 0.47, y + 0.28, 0],
        [IX + 0.52, y + 0.38, 0],
        [IX + 0.57, y + 0.415, 0]
      ],
      0.075,
      c.body,
      {sides: 8, r2: 0.032}
    )
  })
  gwizdek(s, [IX + 0.565, y + 0.412, 0], c.roof)
  kwiatki(s, brzuch, c.accent, c.roof)
  pokrywka(s, y, c.body, c.accent, c.roof)
  filizanka(s, l - 0.105, y, c.accent, c.roof, c.body)
  // Torebki, których sznurki wiszą za burtą
  both(side => {
    const x = IX + side * 0.13
    s.drobne(() => {
      wire(
        s,
        [
          [x, y + 0.34, side * 0.17],
          [x, y + 0.392, side * 0.172],
          [x + side * 0.01, y + 0.3, side * 0.235],
          [x + side * 0.014, y + 0.2, side * 0.25]
        ],
        0.007,
        '#ffffff'
      )
      const f = frame([x + side * 0.014, y + 0.155, side * 0.249], [0, -0.06, side])
      for (const [g, up] of [
        [f, 0.006],
        [{...f, r: [-f.r[0], -f.r[1], -f.r[2]], n: [-f.n[0], -f.n[1], -f.n[2]]} as Frame, 0]
      ] as const)
        flat(
          s,
          g,
          [
            [-0.032, -0.045],
            [0.032, -0.045],
            [0.032, 0.03],
            [0.014, 0.047],
            [-0.014, 0.047],
            [-0.032, 0.03]
          ],
          '#f6d34a',
          up
        )
      lisc(s, f, 0, -0.008, 0.022, 0.8, '#3b7a37', 0.008)
    })
  })
  // Kostki cukru i plaster cytryny
  s.drobne(() => {
    for (const [x, z, h] of [
      [-l + 0.06, 0.16, 0],
      [-l + 0.1, 0.19, 0],
      [-l + 0.08, 0.175, 0.03],
      [l - 0.05, -0.19, 0]
    ] as const)
      s.box(x, y + h, z, 0.032, 0.03, 0.032, '#ffffff', {top: '#f2f5f8'})
    const f = frame([-l + 0.09, y, -0.17], [0, 1, 0], [1, 0, 0])
    drum(s, f, 0.05, 0.016, 12, '#f2c41c', '#fff3a8')
    gwiazdka(s, f, 0.04, 7, '#ffd84d', {lift: 0.018, wglebienie: 0.25})
  })
  return s
}

/** Mosiężny gwizdek na dzióbku, przez który ucieka para */
function gwizdek(s: Bryla, at: Vec, mosiadz: string): void {
  const f = frame(at, [0.75, 0.66, 0])
  s.as({gloss: 0.9}, () => {
    turned(
      s,
      f,
      [
        [0.034, -0.014],
        [0.044, 0],
        [0.044, 0.02],
        [0.03, 0.026],
        [0.026, 0.05]
      ],
      8,
      [mosiadz, shade(mosiadz, 1.25), mosiadz, shade(mosiadz, 0.9)]
    )
    flat(s, f, circle(0.026, 8), '#33240f', 0.05)
  })
  s.drobne(() => s.box(at[0] + 0.02, at[1] + 0.05, 0, 0.022, 0.02, 0.03, shade(mosiadz, 1.3), {bottom: true}))
  s.marks.push({kind: 'kuchnia', at: place(f, 0, 0, 0.07)})
}

/** Kwiaty na przemian duże i małe, każdy na swojej ściance */
function kwiatki(s: Bryla, brzuch: readonly Pierscien[], platki: string, srodek: string): void {
  const roz = '#f09aa8'
  for (let i = 0; i < BOKI; i++) {
    // Tam, gdzie wyrasta dzióbek i ucho, nic nie rośnie
    if ([0, 13, 6, 7].includes(i)) continue
    const duzy = i % 2 === 1
    const f = scianka(brzuch, duzy ? 1 : 2, i, BOKI, IX)
    if (duzy) gwiazdka(s, {...f, o: place(f, 0, 0.012)}, 0.06, 5, i % 4 === 1 ? platki : roz, {lift: 0.004, wglebienie: 0.55})
    s.drobne(() => {
      if (duzy) {
        const g = {...f, o: place(f, 0, 0.012)}
        drum(s, {...g, o: place(g, 0, 0, 0.004)}, 0.016, 0.006, 6, srodek)
        lisc(s, f, -0.045, -0.032, 0.022, 2.5, '#a8d08a', 0.003)
        lisc(s, f, 0.045, -0.032, 0.022, 0.6, '#a8d08a', 0.003)
      } else {
        gwiazdka(s, f, 0.036, 5, i % 4 === 2 ? platki : roz, {lift: 0.003, wglebienie: 0.55})
        for (const e of [1, -1]) lisc(s, f, e * 0.05, 0.018, 0.018, e > 0 ? 0.5 : 2.6, '#a8d08a', 0.003)
      }
    })
  }
}

/** Pokrywka odchylona do tyłu: w środku jasna, z kwiatem, którego zwykle nikt nie widzi */
function pokrywka(s: Bryla, y: number, kolor: string, jasny: string, mosiadz: string): void {
  const zawias: Vec = [IX - 0.235, y + 0.395, 0]
  const [ux, uy] = [-Math.sin(0.62), Math.cos(0.62)]
  // Oś czaszy patrzy na wierzch pokrywki, więc do tyłu
  const o: Vec = [zawias[0] + ux * 0.235, zawias[1] + uy * 0.235, 0]
  const f = frame(o, [-uy, ux, 0], [ux, uy, 0])
  s.as({gloss: 0.95}, () => {
    czasza(
      s,
      f,
      [
        [0.165, 0.215, -0.004],
        [0.19, 0.235, 0],
        [0.19, 0.235, 0.016],
        [0.14, 0.18, 0.055],
        [0.05, 0.065, 0.08],
        [0, 0, 0.088]
      ],
      12,
      [mosiadz, mosiadz, kolor, shade(kolor, 1.2)]
    )
    // Wnętrze
    const g: Frame = {...f, r: [-f.r[0], -f.r[1], -f.r[2]], n: [-f.n[0], -f.n[1], -f.n[2]]}
    fan(
      s,
      circle(1, 12).map(([a, b]) => place(g, a * 0.168, b * 0.218, 0.003)),
      jasny
    )
    s.ico(...place(f, 0, 0, 0.1), 0.04, [mosiadz, shade(mosiadz, 1.25)])
    gwiazdka(s, g, 0.075, 5, '#f09aa8', {lift: 0.006, wglebienie: 0.5})
    s.drobne(() => {
      drum(s, {...g, o: place(g, 0, 0, 0.006)}, 0.024, 0.006, 7, mosiadz)
      for (const e of [0.9, 2.3, 4, 5.4]) lisc(s, g, Math.cos(e) * 0.1, Math.sin(e) * 0.12, 0.034, e, '#6fae5a', 0.005)
    })
    s.barrel(...zawias, 0.014, 0.09, mosiadz, {along: 'z', sides: 6})
  })
}

/** Filiżanka na spodku, do której za chwilę się naleje */
function filizanka(s: Bryla, x: number, y: number, kolor: string, mosiadz: string, pasek: string): void {
  s.as({gloss: 0.95}, () => {
    s.lathe(
      x,
      y,
      0,
      [
        [0.05, 0],
        [0.092, 0.018],
        [0.088, 0.022],
        [0.04, 0.012]
      ],
      [kolor, mosiadz, shade(kolor, 0.95)],
      12
    )
    s.lathe(
      x,
      y + 0.012,
      0,
      [
        [0.03, 0],
        [0.055, 0.03],
        [0.066, 0.082],
        [0.06, 0.082],
        [0.056, 0.066],
        [0, 0.066]
      ],
      [pasek, kolor, mosiadz, kolor, '#b5702a'],
      10
    )
    s.drobne(() =>
      s.tube(
        [
          [x + 0.055, y + 0.078, 0],
          [x + 0.096, y + 0.08, 0],
          [x + 0.092, y + 0.05, 0],
          [x + 0.05, y + 0.038, 0]
        ],
        0.008,
        kolor,
        {sides: 5}
      )
    )
  })
}

/** Skrzynka herbaty z liściem na boku */
const skrzynki: Sztuka = {
  w: 0.205,
  h: 0.106,
  d: 0.19,
  draw: (s, x, y, z, i) => {
    const c = ['#c99a5e', '#b3743a', '#d9b070'][(i * 5 + (i >> 2)) % 3]!
    s.box(x, y, z, 0.192, 0.084, 0.176, c, {top: shade(c, 0.6)})
    s.box(x, y + 0.08, z, 0.168, 0.026, 0.152, BARWY.herbata[i % 3]!, {top: BARWY.herbata[(i + 1) % 3]!, taper: 0.62})
    s.drobne(() =>
      both(side => {
        // Między dwoma rzędami i tak nikt nie zajrzy
        if (side * z < 0) return
        const f = frame([x, y + 0.042, z + side * 0.088], [0, 0, side])
        for (const a of [-0.082, 0.082]) pane(s, f, a, 0, 0.018, 0.084, shade(c, 0.68), 0.0015)
        pane(s, f, 0, 0, 0.088, 0.058, '#f6f1e4', 0.0015)
        lisc(s, f, 0, 0, 0.027, 0.5, '#3b7a37', 0.003)
      })
    )
  }
}
const POD_DACHEM: Loze = {x: 0, half: 0.625, z: 0.187, dno: 0.198, gora: 0.5}

/** Okap dachu: szesnaście punktów dookoła, po cztery na bok, w rogach najwyżej */
const okap = (qx: number, qz: number, py: number, lift: number): Vec[] =>
  (
    [
      [1, 1, 0, -1],
      [1, -1, -1, 0],
      [-1, -1, 0, 1],
      [-1, 1, 1, 0]
    ] as const
  ).flatMap(([cx, cz, dx, dz]) =>
    [0, 0.5, 1, 1.5].map((t): Vec => {
      const [u, v] = [cx + dx * t, cz + dz * t]
      const k = Math.abs(t - 1) ** 3
      return [u * (qx + lift * k * 0.25), py + lift * k, v * (qz + lift * k * 0.25)]
    })
  )

/** Dach pagody: wklęsły, z rogami zadartymi do góry. `hx`, `hz` to okap, `tx`, `tz` to góra. */
function dach(
  s: Bryla,
  y: number,
  [hx, hz]: readonly [number, number],
  [tx, tz]: readonly [number, number],
  h: number,
  rog: number,
  kolor: string,
  zloto: string
): void {
  const rzedy = [okap(hx, hz, y, rog), okap((hx + tx) / 2, (hz + tz) / 2, y + h * 0.3, rog * 0.3), okap(tx, tz, y + h, 0)]
  const spod = okap(hx * 0.97, hz * 0.97, y - 0.016, rog)
  s.as({gloss: 0.6}, () => {
    for (let k = 0; k < 2; k++)
      for (let i = 0; i < 16; i++) {
        const j = (i + 1) % 16
        const c = shade(kolor, (i % 2 ? 1.12 : 1) * (k ? 1.1 : 1))
        s.quad(rzedy[k]![i]!, rzedy[k]![j]!, rzedy[k + 1]![j]!, rzedy[k + 1]![i]!, c)
      }
    for (let i = 0; i < 16; i++) {
      const j = (i + 1) % 16
      s.quad(spod[i]!, spod[j]!, rzedy[0]![j]!, rzedy[0]![i]!, zloto)
      s.tri(spod[j]!, spod[i]!, [0, y + 0.01, 0], '#7a2a1c')
    }
    for (let r = 0; r < 4; r++) {
      const i = r * 4
      const [a, b, d] = [rzedy[0]![i]!, rzedy[1]![i]!, rzedy[2]![i]!]
      wire(s, [a, b, d], 0.02, zloto, 4)
      s.box(a[0], a[1] - 0.008, a[2] * 0.985, 0.03, 0.034, 0.026, zloto, {taper: 0.3})
      // Dzwoneczek pod każdym rogiem
      const g: Vec = [a[0] * 0.97, a[1] - 0.012, a[2] * 0.94]
      s.drobne(() =>
        s.ruch('wahacz', g[0], g[1], 0.35, () =>
          s.as({gloss: 0.9}, () => {
            s.cylinder(g[0], g[1] - 0.045, g[2], 0.019, 0.045, GOLD, {sides: 5, r2: 0.005, top: '#ffce5a'})
          })
        )
      )
    }
  })
}

/** Pagoda o dwóch dachach: skrzynie herbaty jadą pod nią i po obu jej stronach, a nad nimi kołyszą się lampiony */
function pagoda(p: Part): Bryla {
  const {c} = p
  const {s, l, y} = podwozie(p, '#6b5a4c', '#c9bda4')
  const ciemny = shade(c.body, 0.78)
  const [kx, kz] = [0.25, 0.212]
  // Podest z desek
  s.box(0, y, 0, 2 * l - 0.04, 0.012, 0.45, ciemny, {top: '#b98a55'})
  s.drobne(() => {
    const f = frame([0, y + 0.012, 0], [0, 1, 0], [0, 0, -1])
    for (let i = 1; i < 12; i++) pane(s, f, -l + 0.02 + ((2 * l - 0.04) * i) / 12, 0, 0.005, 0.45, '#7a5230', 0.001)
  })
  s.as({gloss: 0.7}, () => {
    for (const x of [-l + 0.035, -kx, kx, l - 0.035]) {
      const srodek = Math.abs(x) < 0.3
      const h = srodek ? 0.375 : 0.3
      both(side => {
        s.cylinder(x, y + 0.012, side * kz, 0.019, h, c.body, {sides: 7, top: c.accent})
        s.drobne(() => {
          s.box(x, y + 0.012, side * kz, 0.05, 0.022, 0.046, '#8f8a80', {taper: 0.85})
          if (!srodek) s.box(x, y + h - 0.03, side * kz, 0.042, 0.014, 0.042, c.accent, {bottom: true})
        })
        // Na słupkach w rogach siedzą złote gałki
        if (!srodek)
          s.lathe(
            x,
            y + 0.012 + h,
            side * kz,
            [
              [0.026, 0],
              [0.03, 0.012],
              [0.018, 0.04],
              [0, 0.056]
            ],
            [c.accent, shade(c.accent, 1.2), c.accent],
            7
          )
      })
    }
    // Balustrada z kratką po obu stronach wieży
    for (const e of [1, -1])
      both(side => {
        const [a, b] = [e * (kx + 0.02), e * (l - 0.05)]
        for (const h of [0.05, 0.125]) beam(s, [a, y + h, side * kz], [b, y + h, side * kz], 0.014, h > 0.1 ? c.body : ciemny, 4)
        s.drobne(() => {
          const ile = 6
          for (let i = 0; i < ile; i++) {
            const [x0, x1] = [a + ((b - a) * i) / ile, a + ((b - a) * (i + 1)) / ile]
            beam(s, [x0, y + (i % 2 ? 0.125 : 0.05), side * kz], [x1, y + (i % 2 ? 0.05 : 0.125), side * kz], 0.008, c.accent)
          }
        })
      })
    both(e => {
      for (const h of [0.05, 0.125])
        beam(s, [e * (l - 0.035), y + h, -kz], [e * (l - 0.035), y + h, kz], 0.014, h > 0.1 ? c.body : ciemny, 4)
      s.drobne(() => {
        for (let i = 0; i < 4; i++) {
          const [a, b] = [-kz + (kz * i) / 2, -kz + (kz * (i + 1)) / 2]
          beam(s, [e * (l - 0.035), y + (i % 2 ? 0.125 : 0.05), a], [e * (l - 0.035), y + (i % 2 ? 0.05 : 0.125), b], 0.008, c.accent)
        }
      })
    })
  })
  // Belki, na których stoi niższy dach, i złota tabliczka z liściem
  both(side => {
    s.box(0, y + 0.345, side * kz, 2 * kx + 0.07, 0.03, 0.03, ciemny, {bottom: true, top: c.body})
    const f = frame([0, y + 0.325, side * (kz + 0.016)], [0, 0, side])
    s.drobne(() => {
      pane(s, f, 0, 0, 0.13, 0.075, '#3a1c14', 0.004)
      rim(s, f, 0, 0, 0.12, 0.065, 0.01, 0.01, c.accent)
      lisc(s, f, -0.014, 0, 0.032, 0.6, '#8fd07a', 0.006)
      lisc(s, f, 0.03, -0.006, 0.02, 2.2, '#6fae5a', 0.006)
    })
  })
  dach(s, y + 0.38, [0.345, 0.262], [0.15, 0.115], 0.11, 0.045, c.roof, c.accent)
  // Piętro z papierowymi oknami, które świecą po zmroku
  s.box(0, y + 0.48, 0, 0.28, 0.105, 0.215, c.body, {top: ciemny})
  both(side => {
    const f = frame([0, y + 0.535, side * 0.1075], [0, 0, side])
    pane(s, f, 0, 0, 0.2, 0.066, '#ffe7b0', 0.003, 1)
    s.drobne(() => {
      for (const a of [-0.1, -0.05, 0, 0.05, 0.1]) pane(s, f, a, 0, 0.008, 0.07, ciemny, 0.005)
      pane(s, f, 0, 0, 0.2, 0.007, ciemny, 0.005)
    })
    const g = frame([side * 0.14, y + 0.535, 0], [side, 0, 0])
    pane(s, g, 0, 0, 0.13, 0.066, '#ffe7b0', 0.003, 1)
    s.drobne(() => {
      for (const a of [-0.065, 0, 0.065]) pane(s, g, a, 0, 0.008, 0.07, ciemny, 0.005)
    })
  })
  dach(s, y + 0.585, [0.24, 0.195], [0.04, 0.034], 0.115, 0.04, c.roof, c.accent)
  s.as({gloss: 0.9}, () => {
    s.lathe(
      0,
      y + 0.69,
      0,
      [
        [0.045, 0],
        [0.05, 0.012],
        [0.02, 0.02],
        [0.032, 0.036],
        [0.012, 0.05],
        [0, 0.088]
      ],
      [c.accent, shade(c.accent, 1.2), c.accent, shade(c.accent, 1.2), c.accent],
      6
    )
  })
  // Sznury z lampionami od dachu do słupków w rogach
  for (const e of [1, -1])
    both(side => {
      const [a, b]: Vec[] = [
        [e * 0.33, y + 0.405, side * 0.245],
        [e * (l - 0.04), y + 0.345, side * kz]
      ]
      lina(s, a!, b!, 0.02, 0.008, '#4a2a20', 4)
      const m: Vec = [(a![0] + b![0]) / 2, (a![1] + b![1]) / 2 - 0.02, (a![2] + b![2]) / 2]
      lampion(s, m, c.accent, side * e > 0 ? '#f0533a' : '#ffb03a')
    })
  return s
}

function lampion(s: Bryla, [x, y, z]: Vec, zloto: string, kolor: string): void {
  s.ruch('wahacz', x, y, 0.22, () => {
    s.as({neon: 0.55}, () =>
      s.lathe(
        x,
        y - 0.085,
        z,
        [
          [0.02, 0],
          [0.04, 0.022],
          [0.04, 0.045],
          [0.02, 0.067]
        ],
        [kolor, shade(kolor, 1.15), kolor],
        7
      )
    )
    s.drobne(() => {
      for (const h of [-0.02, -0.092]) s.box(x, y + h, z, 0.036, 0.009, 0.036, zloto, {bottom: true})
      beam(s, [x, y - 0.012, z], [x, y, z], 0.006, '#4a2a20')
      listek(
        s,
        [
          [x - 0.006, y - 0.09, z],
          [x + 0.006, y - 0.09, z],
          [x + 0.01, y - 0.13, z],
          [x - 0.01, y - 0.13, z]
        ],
        zloto
      )
    })
  })
}

export const HERBATA: Projekty = {
  'towarowy-imbryk': {
    model: imbryk,
    loze: [{x: IX, half: 0.285, z: 0.205, dno: 0.27, brzeg: 0.548, gora: 0.6, owal: true, luzem: true, dolem: 0.92}]
  },
  'towarowy-pagoda': {model: pagoda, towar: s => void sztuki(s, 'herbata', POD_DACHEM, skrzynki, 1450)}
}
