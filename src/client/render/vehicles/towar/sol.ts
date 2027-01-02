import {hash} from '../../../../shared/random.ts'
import {shade, Shape, type Vec} from '../../kit.ts'
import type {Bryla} from '../bryla.ts'
import {BARWY, prog} from '../ladunki.ts'
import {write} from '../letters.ts'
import type {Part} from '../livery.ts'
import {beam, both, drum, fan, flat, frame, pane, place, turned, wire} from '../parts.ts'
import {lina, owal, podwozie} from './czesci.ts'
import type {Projekty} from './projekt.ts'

const Y = 0.185
/** Szklanka leżącej solniczki: od grubego dna do szyjki, a przekrój to ośmiokąt leżący na płask */
const DNO = -0.49
const SZYJKA = 0.215
const COS = Math.cos(Math.PI / 8)
const promien = (x: number): number => 0.272 + ((x - DNO) / (SZYJKA - DNO)) * (0.195 - 0.272)
const OBRUS = Y + 0.008
const os = (r: number): number => OBRUS + r * COS
const osmiokat = (x: number, r: number, cy = os(r)): Vec[] =>
  Array.from({length: 8}, (_, i): Vec => {
    const a = ((i + 0.5) / 8) * Math.PI * 2
    return [x, cy + Math.sin(a) * r, Math.cos(a) * r]
  })

/** Solniczka z baru leży na obrusie w kratkę, podparta tostami, a jajko na miękko już czeka pod dziurkami */
function solniczka(p: Part): Bryla {
  const {c} = p
  const {s, l, y} = podwozie(p, '#7a5a3c', '#f6f1e4')
  obrus(s, l, y)
  const [szklo, krawedz] = [shade(c.body, 0.84), shade(c.body, 1.12)]
  const [a, b] = [osmiokat(DNO, promien(DNO)), osmiokat(SZYJKA, promien(SZYJKA))]
  s.as({gloss: 1}, () => {
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8
      // Ścianki patrzą do środka: z zewnątrz widać przez bliższą sól i dalszą ścianę, jak przez szkło
      s.quad(a[i]!, a[j]!, b[j]!, b[i]!, shade(szklo, 0.94 + (i % 3) * 0.05))
      beam(s, a[i]!, b[i]!, 0.02, krawedz, 4)
      // Grube dno
      const [d, e] = [osmiokat(DNO - 0.03, 0.262, os(0.272)), osmiokat(DNO - 0.006, 0.276, os(0.272))]
      s.quad(d[j]!, d[i]!, e[i]!, e[j]!, shade(c.body, 1.06)).quad(e[j]!, e[i]!, a[i]!, a[j]!, c.body)
      s.tri(d[i]!, d[j]!, [DNO - 0.018, os(0.272), 0], shade(c.body, i % 2 ? 0.9 : 1.02))
      s.tri(a[j]!, a[i]!, [DNO + 0.004, os(0.272), 0], shade(szklo, 0.96))
    }
    // Spód nakrętki, widoczny przez szkło
    fan(s, b, shade(c.accent, 0.8))
    // Odblaski po obu stronach
    both(side => {
      const pas = (i: number, k0: number, k1: number, x0: number, x1: number, kolor: string): void => {
        const at = (x: number, k: number): Vec => {
          const r = osmiokat(x, promien(x) + 0.003)
          const [u, v] = [r[i]!, r[(i + 1) % 8]!]
          return [x, u[1] + (v[1] - u[1]) * k, side * (u[2] + (v[2] - u[2]) * k)]
        }
        const q = [at(x0, k0), at(x1, k0), at(x1, k1), at(x0, k1)] as [Vec, Vec, Vec, Vec]
        if (side > 0) s.quad(...q, kolor)
        else s.quad(q[3], q[2], q[1], q[0], kolor)
      }
      pas(0, 0.34, 0.56, DNO + 0.04, -0.02, '#ffffff')
      pas(0, 0.34, 0.56, 0.02, 0.1, '#ffffff')
      pas(7, 0.3, 0.44, DNO + 0.1, 0.14, '#f2fbff')
    })
  })
  nakretka(s, c.accent, c.roof)
  // Tosty zamiast klinów
  both(side => {
    for (const x of [-0.37, 0.06]) tost(s, x, y, side)
  })
  jajko(s, l - 0.045, y)
  s.drobne(() => {
    for (const [x, z] of [
      [0.33, 0.19],
      [0.36, 0.205],
      [0.35, 0.175],
      [0.3, -0.2],
      [0.335, -0.185]
    ] as const)
      s.ico(x, y + 0.018, z, 0.011, '#2b2420')
  })
  return s
}

/** Obrus w kratkę z ząbkami zwisającymi za burtą */
function obrus(s: Bryla, l: number, y: number): void {
  const czerwony = '#d0453a'
  const n = 12
  const w = (2 * l) / n
  const f = frame([0, y, 0], [0, 1, 0], [0, 0, -1])
  s.box(0, y, 0, 2 * l, 0.006, 0.474, '#f6f1e4')
  s.drobne(() => {
    for (let i = 0; i < n; i++)
      for (let k = 0; k < 6; k++) if ((i + k) % 2) pane(s, f, -l + w * (i + 0.5), -0.1975 + k * 0.079, w, 0.079, czerwony, 0.0075)
  })
  both(side => {
    for (let i = 0; i < n; i++) {
      const [x0, x1] = [-l + w * i, -l + w * (i + 1)]
      const at = (x: number, h: number): Vec => [x, y + h, side * (0.238 - h * 0.06)]
      const q = [at(x0, 0.006), at(x0, -0.03), at((x0 + x1) / 2, -0.06), at(x1, -0.03), at(x1, 0.006)]
      fan(s, side > 0 ? q : q.toReversed(), i % 2 ? czerwony : '#f6f1e4')
    }
  })
}

/** Metalowa nakrętka z karbami; dziurki układają się w literę S */
function nakretka(s: Bryla, metal: string, jasny: string): void {
  const r = promien(SZYJKA)
  const f = frame([SZYJKA, Y + 0.193, 0], [1, 0, 0])
  s.as({gloss: 0.9}, () => {
    turned(
      s,
      f,
      [
        [r * 0.9, -0.01],
        [0.188, 0],
        [0.191, 0.02],
        [0.183, 0.03],
        [0.183, 0.12],
        [0.17, 0.145],
        [0.13, 0.165],
        [0, 0.178]
      ],
      12,
      [metal, jasny, metal, metal, shade(metal, 1.15), jasny, shade(jasny, 1.12)]
    )
    s.drobne(() => {
      for (let i = 0; i < 12; i++) {
        const a = ((i + 0.5) / 12) * Math.PI * 2
        beam(
          s,
          place(f, Math.cos(a) * 0.182, Math.sin(a) * 0.182, 0.035),
          place(f, Math.cos(a) * 0.182, Math.sin(a) * 0.182, 0.115),
          0.016,
          shade(metal, 0.72),
          4
        )
      }
    })
  })
  for (const [a, b] of [
    [0.052, 0.07],
    [0, 0.086],
    [-0.052, 0.062],
    [-0.03, 0.02],
    [0.022, -0.012],
    [0.056, -0.05],
    [0, -0.084],
    [-0.054, -0.064]
  ] as const)
    drum(s, {...f, o: place(f, a, b, 0.166)}, 0.015, 0.008, 6, shade(metal, 0.6), '#23252b')
  // Zawieszka na łańcuszku
  both(side => {
    const g = frame([SZYJKA - 0.07, Y + 0.17, side * 0.205], [0, 0.1, side])
    s.drobne(() => {
      wire(
        s,
        [
          [SZYJKA + 0.01, Y + 0.3, side * 0.165],
          [SZYJKA - 0.04, Y + 0.235, side * 0.205],
          [SZYJKA - 0.07, Y + 0.212, side * 0.206]
        ],
        0.008,
        jasny
      )
      s.as({gloss: 0.9}, () => {
        flat(
          s,
          g,
          [
            [-0.075, -0.032],
            [0.075, -0.032],
            [0.075, 0.026],
            [0.06, 0.042],
            [-0.06, 0.042],
            [-0.075, 0.026]
          ],
          jasny,
          0.004
        )
        write(s, g, 'SÓL', 0.05, '#2b2d33', {lift: 0.0055, bold: 1.3})
      })
    })
  })
}

function tost(s: Bryla, x: number, y: number, side: number): void {
  const plan: [number, number][] = [
    [0.1, 0.008],
    [0.262, 0.008],
    [0.262, 0.118],
    [0.236, 0.128]
  ]
  const at = (i: number, dx: number): Vec => [x + dx, y + plan[i]![1], side * plan[i]![0]]
  const srodek: Vec = [x, y + 0.05, side * 0.215]
  for (const e of [1, -1]) {
    const q = [0, 1, 2, 3].map(i => at(i, e * 0.022))
    fan(s, side * e > 0 ? q.toReversed() : q, '#c98a42')
    const m = q.map((v): Vec => [v[0] + e * 0.002, v[1] + (srodek[1] - v[1]) * 0.22, v[2] + (srodek[2] - v[2]) * 0.22])
    s.drobne(() => fan(s, side * e > 0 ? m.toReversed() : m, '#f4d9a0'))
  }
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    const q = [at(i, 0.022), at(i, -0.022), at(j, -0.022), at(j, 0.022)] as [Vec, Vec, Vec, Vec]
    if (side < 0) s.quad(...q, '#a8682c')
    else s.quad(q[3], q[2], q[1], q[0], '#a8682c')
  }
}

/** Jajko na miękko w kieliszku, trochę przejęte rolą */
function jajko(s: Bryla, x: number, y: number): void {
  s.as({gloss: 0.7}, () => {
    s.lathe(
      x,
      y + 0.006,
      0,
      [
        [0.036, 0],
        [0.014, 0.016],
        [0.016, 0.03],
        [0.042, 0.052],
        [0.045, 0.075]
      ],
      ['#3f8fb0', '#4fa3c4', '#3f8fb0', '#6fbcd8'],
      8
    )
    s.lathe(
      x,
      y + 0.06,
      0,
      [
        [0.038, 0],
        [0.044, 0.035],
        [0.036, 0.072],
        [0.03, 0.07],
        [0, 0.066]
      ],
      ['#f6dcc0', '#fbe8d2', '#ffffff', '#ffb52e'],
      9
    )
    s.drobne(() =>
      both(side => {
        for (const e of [-0.016, 0.016]) s.ico(x + e, y + 0.108, side * 0.039, 0.007, '#23252b')
        wire(
          s,
          [
            [x - 0.009, y + 0.094, side * 0.044],
            [x, y + 0.089, side * 0.045],
            [x + 0.009, y + 0.094, side * 0.044]
          ],
          0.005,
          '#8a3f2a'
        )
      })
    )
  })
}

/** Dokąd sięga plaster soli na wysokości `h`: przy szyjce szklanka jest niższa, więc wyższe plastry są krótsze */
const przod = (h: number): number => {
  const r = (h + 0.05) / (1.9 * COS)
  return Math.min(SZYJKA - 0.015, DNO + ((0.272 - r) / (0.272 - 0.195)) * (SZYJKA - DNO))
}

/** Sól w leżącej szklance: poziome plastry, każdy dokładnie tak szeroki, jak szeroka jest w tym miejscu solniczka */
function solWSzkle(s: Bryla): void {
  const ile = 12
  const [dno, wys] = [0.02, 0.4]
  const luz = 0.02
  const szer = (x: number, h: number): number => {
    const r = promien(x) - luz
    const d = h + OBRUS - os(promien(x))
    const bok = r * Math.sin(Math.PI / 8)
    return Math.max(0.01, Math.abs(d) <= bok ? r * COS : r * COS - (Math.abs(d) - bok))
  }
  for (let k = 0; k < ile; k++)
    s.ruch('sztuka', 0, 0, prog(k, ile), () =>
      s.as({gloss: 0.35}, () => {
        const [h0, h1] = [dno + ((wys - dno) * k) / ile, dno + ((wys - dno) * (k + 1)) / ile]
        const [x0, x1] = [DNO + 0.015, przod(h1)]
        const pierscien = (h: number): Vec[] => [
          [x1, OBRUS + h, szer(x1, h)],
          [x1, OBRUS + h, -szer(x1, h)],
          [x0, OBRUS + h, -szer(x0, h)],
          [x0, OBRUS + h, szer(x0, h)]
        ]
        const [a, b] = [pierscien(h0), pierscien(h1)]
        const c = BARWY.sol[k % 2 ? 0 : 2]!
        for (let i = 0; i < 4; i++) {
          const j = (i + 1) % 4
          s.quad(a[i]!, a[j]!, b[j]!, b[i]!, i % 2 ? c : shade(c, 0.97))
        }
        s.quad(b[3]!, b[0]!, b[1]!, b[2]!, '#ffffff')
        // Kilka większych kryształków na wierzchu; następny plaster je przykryje
        for (let i = 0; i < 4; i++) {
          const g = hash(k, i, 6)
          const x = x0 + 0.06 + (x1 - x0 - 0.12) * ((i + (g & 7) / 9) / 4)
          const z = (((g >>> 3) & 31) / 31 - 0.5) * 1.3 * szer(x, h1)
          s.box(x, OBRUS + h1 - 0.006, z, 0.04, 0.026, 0.036, BARWY.sol[i % 3]!, {top: '#ffffff', taper: 0.75})
        }
      })
    )
}

/** Na jakiej wysokości biegnie `k`-ta warstwa soli w miejscu `i` */
const warstwa = (i: number, k: number): number => 0.05 + k * 0.095 + (((i * 7 + k * 4) % 5) - 2) * 0.009

/** Komora solna: bloki z kopalni, drewniane stemple, a pod belką kołysze się żyrandol z kryształów */
function wieliczka(p: Part): Bryla {
  const {c} = p
  const {s, l, y} = podwozie(p, '#4a4f57', shade(c.body, 0.8))
  const [drewno, ciemne] = ['#9a6a3a', '#7a5028']
  // Ściany z bloków: każdy trochę inny, a na kancie łapie światło
  s.as({gloss: 0.6}, () => {
    both(side => {
      for (let i = 0; i < 6; i++) {
        const h = hash(i, side > 0 ? 3 : 4)
        const w = (2 * l - 0.03) / 6
        const k = shade(c.body, 0.92 + (h % 5) * 0.06)
        s.bevel(-l + 0.015 + w * (i + 0.5), y, side * 0.217, w - 0.006, 0.225 + ((h >>> 3) % 4) * 0.018, 0.062, k, {
          r: 0.016,
          top: shade(k, 1.35),
          edge: shade(k, 1.22)
        })
      }
      s.drobne(() => {
        // Warstwy soli biegną przez wszystkie bloki, jak w prawdziwej ścianie
        const f = frame([0, y, side * 0.2488], [0, 0, side])
        const n = 9
        for (let k = 0; k < 2; k++)
          for (let i = 0; i < n; i++) {
            const [x0, x1] = [-l + 0.03 + ((2 * l - 0.06) * i) / n, -l + 0.03 + ((2 * l - 0.06) * (i + 1)) / n]
            const gr = k ? 0.016 : 0.03
            const q: [number, number][] = [
              [x0, warstwa(i, k)],
              [x1, warstwa(i + 1, k)],
              [x1, warstwa(i + 1, k) + gr + (i % 3) * 0.004],
              [x0, warstwa(i, k) + gr + ((i + 2) % 3) * 0.004]
            ]
            flat(s, f, side > 0 ? q : q.map(([a, b]): [number, number] => [-a, b]).toReversed(), k ? '#d9a898' : c.roof, 0.002)
          }
        godlo(s, [0, y + 0.13, side * 0.25], side, c.accent)
      })
    })
    for (const e of [1, -1]) {
      s.bevel(e * (l - 0.035), y, 0, 0.07, e > 0 ? 0.2 : 0.3, 0.38, shade(c.body, 1.04), {
        r: 0.016,
        top: shade(c.body, 1.4),
        edge: shade(c.body, 1.25)
      })
    }
  })
  // Stemple, na nich strop z jednej belki
  for (const x of [-0.43, 0.43]) {
    both(side => {
      s.cylinder(x, y + 0.21, side * 0.217, 0.024, 0.47, drewno, {sides: 6, r2: 0.021})
      beam(s, [x, y + 0.53, side * 0.213], [x, y + 0.675, side * 0.085], 0.026, ciemne, 4)
      s.drobne(() => {
        s.box(x, y + 0.235, side * 0.217, 0.062, 0.022, 0.062, ciemne, {bottom: true})
      })
    })
    s.barrel(x, y + 0.695, 0, 0.028, 0.52, drewno, {along: 'z', sides: 6, cap: '#d9b070'})
  }
  s.barrel(0, y + 0.745, 0, 0.03, 1.12, shade(drewno, 1.1), {sides: 6, cap: '#d9b070'})
  zyrandol(s, y, c.accent)
  skarbnik(s, -l + 0.1, y + 0.02, c.roof, c.accent)
  krysztaly(s, l - 0.09, y, c.roof)
  return s
}

/** Skrzyżowane młotki górnicze w wieńcu */
function godlo(s: Bryla, o: Vec, side: number, zloto: string): void {
  const f = frame(o, [0, 0, side])
  s.as({gloss: 0.8}, () => {
    drum(s, f, 0.066, 0.008, 9, '#3a3f47', '#2f343b')
    for (const e of [1, -1]) {
      beam(s, place(f, -e * 0.034, -0.038, 0.01), place(f, e * 0.026, 0.026, 0.01), 0.01, zloto, 4)
      const [a, b] = [place(f, e * 0.026 - 0.02, 0.026 + e * 0.02, 0.011), place(f, e * 0.026 + 0.02, 0.026 - e * 0.02, 0.011)]
      beam(s, a, b, 0.02, shade(zloto, 1.2), 4)
    }
  })
}

/** Żyrandol, po którym w kopalni został tylko haczyk: dwa piętra świec i kryształy, które się kiwają */
function zyrandol(s: Bryla, y: number, zloto: string): void {
  const hak = y + 0.715
  const krysztal = (x: number, h: number, z: number, r: number, kolor: string): void => {
    s.as({neon: 0.5, gloss: 1}, () =>
      s.lathe(
        x,
        h - r * 1.5,
        z,
        [
          [0, 0],
          [r * 0.72, r],
          [0, r * 1.5]
        ],
        [kolor, '#f4fbff'],
        4
      )
    )
  }
  s.ruch('wahacz', 0, hak, 0.09, () => {
    beam(s, [0, hak, 0], [0, y + 0.47, 0], 0.014, zloto, 4)
    s.as({gloss: 0.95}, () => {
      for (const [r, h, n] of [
        [0.172, y + 0.475, 10],
        [0.095, y + 0.58, 6]
      ] as const) {
        const na = (i: number, q = r): Vec => {
          const a = (i / n) * Math.PI * 2
          return [Math.cos(a) * q, h, Math.sin(a) * q]
        }
        for (let i = 0; i < n; i++) beam(s, na(i), na(i + 1), 0.022, zloto)
        for (let i = 0; i < n; i += 2) {
          const [x, , z] = na(i)
          s.drobne(() => beam(s, [0, h + 0.012, 0], [x, h, z], 0.01, shade(zloto, 0.85)))
          // Świeca i płomień
          s.cylinder(x, h + 0.006, z, 0.014, 0.032, '#fffaf0', {sides: 4})
          s.as({neon: 1}, () => s.cylinder(x, h + 0.04, z, 0.014, 0.036, '#ffb030', {sides: 4, r2: 0}))
        }
        for (let i = 0; i < n; i++) {
          const [x, , z] = na(i + 0.5)
          const rysuj = (): void => krysztal(x, h - 0.004, z, n > 6 ? 0.036 : 0.026, i % 2 ? '#a8dcff' : '#ffe08a')
          if (n > 6) rysuj()
          else s.drobne(rysuj)
        }
      }
      krysztal(0, y + 0.47, 0, 0.06, '#a8dcff')
      s.drobne(() => {
        // Sznury koralików od góry do obręczy
        for (let i = 0; i < 5; i++) {
          const a = ((i + 0.5) / 5) * Math.PI * 2
          lina(s, [0, hak - 0.02, 0], [Math.cos(a) * 0.168, y + 0.48, Math.sin(a) * 0.168], 0.035, 0.008, '#eaf6ff', 4)
        }
        s.ico(0, y + 0.59, 0, 0.022, zloto)
      })
    })
  })
  s.drobne(() => s.barrel(0, hak + 0.004, 0, 0.034, 0.03, '#4c515b', {sides: 6}))
}

/** Skarbnik wyrzeźbiony w soli, z lampką w ręku: pilnuje, żeby nikt nie lizał ścian */
function skarbnik(s: Bryla, x: number, y: number, sol: string, zloto: string): void {
  const cien = shade(sol, 0.86)
  s.as({gloss: 0.5}, () => {
    s.bevel(x + 0.02, y - 0.02, 0, 0.17, 0.19, 0.3, shade(sol, 0.78), {r: 0.02, top: cien})
    owal(
      s,
      [
        [0.07, 0.085, y + 0.17],
        [0.075, 0.09, y + 0.24],
        [0.045, 0.055, y + 0.33]
      ],
      [cien, sol],
      {x: x + 0.01, n: 8}
    )
    s.ico(x + 0.015, y + 0.355, 0, 0.056, [sol, shade(sol, 0.95)])
    // Broda, nos i kapelusz
    const czubek: Vec = [x + 0.1, y + 0.25, 0]
    s.tri(czubek, [x + 0.06, y + 0.365, -0.045], [x + 0.055, y + 0.365, 0.045], '#ffffff')
    s.tri([x + 0.02, y + 0.33, 0.05], czubek, [x + 0.055, y + 0.365, 0.045], shade(sol, 0.96))
    s.tri(czubek, [x + 0.02, y + 0.33, -0.05], [x + 0.06, y + 0.365, -0.045], shade(sol, 0.96))
    s.ico(x + 0.075, y + 0.368, 0, 0.018, shade(sol, 1.05))
    s.cylinder(x + 0.01, y + 0.385, 0, 0.07, 0.016, cien, {sides: 8, top: cien})
    s.cylinder(x + 0.01, y + 0.4, 0, 0.05, 0.085, sol, {sides: 7, r2: 0.012, top: sol})
    both(side => {
      beam(s, [x + 0.02, y + 0.295, side * 0.06], [x + 0.075, y + 0.235, side * 0.11], 0.034, sol, 5)
      s.drobne(() => s.ico(x + 0.063, y + 0.378, side * 0.022, 0.007, '#3a3f47'))
    })
  })
  // Lampka górnicza i kilof
  s.as({gloss: 0.8}, () => {
    s.cylinder(x + 0.085, y + 0.17, 0.118, 0.021, 0.014, zloto, {sides: 6})
    s.as({neon: 0.95}, () => s.cylinder(x + 0.085, y + 0.184, 0.118, 0.016, 0.032, '#ffd76a', {sides: 6}))
    s.cylinder(x + 0.085, y + 0.216, 0.118, 0.022, 0.018, zloto, {sides: 6, r2: 0.006})
    beam(s, [x + 0.07, y + 0.165, -0.115], [x + 0.085, y + 0.36, -0.13], 0.014, '#9a6a3a', 4)
    wire(
      s,
      [
        [x + 0.03, y + 0.335, -0.13],
        [x + 0.085, y + 0.365, -0.13],
        [x + 0.14, y + 0.33, -0.13]
      ],
      0.016,
      '#8d97a5',
      4
    )
  })
}

/** Kryształy soli to zawsze sześciany, tylko każdy stoi inaczej; jeden ktoś podświetlił od środka */
function krysztaly(s: Bryla, x: number, y: number, sol: string): void {
  const szescian = (dx: number, h: number, z: number, a: number, turn: number, kolor: string): void => {
    const k = new Shape().look({gloss: 0.9, season: 'czysty'})
    k.bevel(0, 0, 0, a, a, a, kolor, {r: a * 0.12, top: shade(kolor, 1.1), edge: '#ffffff'})
    s.add(k, x + dx, y + h, z, turn)
  }
  szescian(-0.02, 0.0, 0.07, 0.15, 0.5, shade(sol, 0.94))
  szescian(-0.035, 0, -0.1, 0.12, 0.2, shade(sol, 0.98))
  s.drobne(() => {
    szescian(-0.02, 0.15, 0.075, 0.075, 0.9, sol)
    szescian(-0.13, 0, -0.02, 0.06, 0.8, sol)
  })
  // Lampa solna
  s.as({neon: 0.7}, () =>
    s.ico(x + 0.01, y + 0.17, -0.1, 0.07, ['#ff9a5a', '#ffb47a', '#ff8a4a'], {jag: 0.2, squash: 1.3, seed: 4, flat: 0.7})
  )
}

export const SOL: Projekty = {
  'towarowy-solniczka': {model: solniczka, towar: solWSzkle},
  'towarowy-wieliczka': {model: wieliczka, loze: [{x: 0.015, half: 0.5, z: 0.182, dno: 0.2, brzeg: 0.42, gora: 0.5, czub: 0.15}]}
}
