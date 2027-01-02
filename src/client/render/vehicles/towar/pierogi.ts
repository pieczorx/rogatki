import {hash} from '../../../../shared/random.ts'
import {shade, type Vec} from '../../kit.ts'
import type {Bryla} from '../bryla.ts'
import {BARWY, prog} from '../ladunki.ts'
import {write} from '../letters.ts'
import type {Part} from '../livery.ts'
import {beam, both, circle, drum, flat, type Frame, frame, pane, place, rim, slat, STEEL, turned} from '../parts.ts'
import {naczynie, obrecz, owal, type Pierscien, podwozie} from './czesci.ts'
import type {Projekty} from './projekt.ts'

const SKWARKI = ['#b5651d', '#8a4516', '#d98c3a'] as const

/** Falbanka: okraszona masłem w naczyniu i surowa na stolnicy */
const RUMIANA = ['#d19f52', '#eac583'] as const
const SUROWA = ['#dcc48e', '#fff6dc'] as const

/** Pieróg leżący na `f`: półksiężyc z falbanką na łuku i brzuszkiem; `k` to połowa długości */
function pierog(s: Bryla, f: Frame, k: number, i: number, [ciemna, jasna]: readonly [string, string] = RUMIANA): void {
  const n = 6
  const ciasto = shade(BARWY.pierogi[i % 2]!, 0.88 + ((i * 7) % 5) * 0.025)
  const luk = (j: number, q: number, up: number): Vec => {
    const a = (j / n) * Math.PI
    return place(f, Math.cos(a) * k * q, (Math.sin(a) * q - 0.38) * k, up * k)
  }
  // Grzbiet brzuszka: dwa punkty, bo z jednego wychodzi stożek, a nie pieróg
  const [gl, gp] = [place(f, -0.36 * k, -0.08 * k, 0.5 * k), place(f, 0.36 * k, -0.08 * k, 0.5 * k)]
  for (let j = 0; j < n; j++) {
    // Co drugi ząbek falbanki jest wyżej i jaśniejszy
    const [a, b] = j % 2 ? [0.2, 0.04] : [0.04, 0.2]
    s.quad(luk(j, 1, a), luk(j + 1, 1, b), luk(j + 1, 0.74, 0.16), luk(j, 0.74, 0.16), j % 2 ? jasna : ciemna)
    s.tri(luk(j, 0.74, 0.16), luk(j + 1, 0.74, 0.16), j < n / 2 ? gp : gl, ciasto)
  }
  s.tri(luk(n / 2, 0.74, 0.16), gl, gp, ciasto)
  const [l, p] = [place(f, -0.5 * k, -0.66 * k, 0.05 * k), place(f, 0.5 * k, -0.66 * k, 0.05 * k)]
  const [lg, pg] = [luk(n, 0.74, 0.16), luk(0, 0.74, 0.16)]
  s.quad(gl, l, p, gp, shade(ciasto, 1.04)).tri(gl, lg, l, ciasto).tri(gp, p, pg, ciasto)
  s.tri(lg, luk(n, 1, 0.04), l, ciemna).tri(pg, p, luk(0, 1, 0.04), ciemna)
}

/** Kupka pierogów w owalnym naczyniu: wianki od dna, falbanką na zewnątrz, więc wyższe zachodzą na niższe jak dachówki */
function kupka(
  s: Bryla,
  x: number,
  wianki: readonly (readonly [ile: number, rx: number, rz: number, y: number])[],
  k: number,
  razem: number
): void {
  let i = 0
  for (const [w, [ile, rx, rz, y]] of wianki.entries())
    for (let j = 0; j < ile; j++, i++) {
      const h = hash(i, 41)
      const los = (o: number): number => ((h >>> o) & 31) / 31 - 0.5
      const a = ((j + (w % 2) * 0.5 + los(0) * 0.25) / ile) * Math.PI * 2
      const [u, v] = [Math.cos(a), Math.sin(a)]
      const f = frame([x + u * rx, y + los(5) * 0.008, v * rz], rx ? [u * 0.62, 1, v * 0.62] : [0.1, 1, 0.15], [
        u * rz + los(10) * 0.1 + 0.01,
        0,
        v * rx + los(15) * 0.1
      ])
      s.ruch('sztuka', 0, 0, prog(i, razem), () => pierog(s, f, k, i))
    }
}
const sr = (u: Vec, v: Vec, k: number): Vec => [u[0] + (v[0] - u[0]) * k, u[1] + (v[1] - u[1]) * k, u[2] + (v[2] - u[2]) * k]

/** Środek ścianki `i` owalu z `n` boków między dwoma pierścieniami: tu przykleja się groszki i szlaczek */
function scianka(a: Pierscien, b: Pierscien, i: number, n: number, x = 0, t = 0.5, z = 0): Frame {
  const p = ([rx, rz, y]: Pierscien, k: number): Vec => {
    const u = (k / n) * Math.PI * 2
    return [x + Math.cos(u) * rx, y, z - Math.sin(u) * rz]
  }
  const [a0, a1, b0, b1] = [p(a, i), p(a, i + 1), p(b, i), p(b, i + 1)]
  const [dol, gora] = [sr(a0, a1, 0.5), sr(b0, b1, 0.5)]
  const w: Vec = [a1[0] - a0[0], a1[1] - a0[1], a1[2] - a0[2]]
  const g: Vec = [gora[0] - dol[0], gora[1] - dol[1], gora[2] - dol[2]]
  return frame(sr(dol, gora, t), [w[1] * g[2] - w[2] * g[1], w[2] * g[0] - w[0] * g[2], w[0] * g[1] - w[1] * g[0]], g)
}

/** Obrus w kratkę na podłodze wagonu i falbana zwisająca z obu burt */
function obrus(s: Bryla, l: number, y: number, jasny: string, ciemny: string, ile: number): void {
  const w = (2 * l) / ile
  both(side => {
    for (let i = 0; i < ile; i++)
      for (const j of [0, 1]) {
        const h = 0.045
        const x = (-l + w * (i + 0.5)) * side
        const f = frame([x, y - 0.045 * j, side * (0.246 + j * 0.004)], [0, 0.1, side])
        const c = (i + j) % 2 ? jasny : ciemny
        s.as({gloss: 0.05}, () =>
          flat(
            s,
            f,
            j
              ? [
                  [-w / 2, 0],
                  [-w / 2, -h * 0.7],
                  [0, -h * 1.15],
                  [w / 2, -h * 0.7],
                  [w / 2, 0]
                ]
              : [
                  [-w / 2, -h],
                  [w / 2, -h],
                  [w / 2, 0],
                  [-w / 2, 0]
                ],
            c,
            0.004
          )
        )
      }
  })
  const z = 6
  s.drobne(() => {
    for (let i = 0; i < ile; i++)
      for (let k = 0; k < z; k++) {
        if ((i + k) % 2) continue
        const [a, b] = [-l + w * i, -0.247 + (0.494 / z) * k]
        s.quad([a, y + 0.003, b + 0.494 / z], [a + w, y + 0.003, b + 0.494 / z], [a + w, y + 0.003, b], [a, y + 0.003, b], ciemny)
      }
  })
}

/** Emaliowany garnek w groszki: przekrzywiona pokrywka, łyżka cedzakowa i rękawica na uchu */
function garnek(p: Part): Bryla {
  const {c} = p
  const {s, l, y} = podwozie(p, c.roof, '#f6f1e4')
  const x = 0.03
  const n = 18
  const jasny = shade(c.body, 1.25)
  const czarny = '#25262c'
  const P: readonly Pierscien[] = [
    [0.35, 0.2, y + 0.012],
    [0.392, 0.236, y + 0.05],
    [0.4, 0.246, y + 0.315],
    [0.418, 0.258, y + 0.35]
  ]
  obrus(s, l, y, '#f6f1e4', '#4f7fb5', 12)
  s.as({gloss: 0.9}, () => {
    naczynie(s, P, [shade(c.body, 0.8), c.body, jasny], {x, n, gruba: 0.02, srodek: '#7f95a8', dno: '#6b8196', brzeg: czarny})
    obrecz(s, [0.417, 0.257, y + 0.327], 0.023, 0.009, czarny, {x, n})
    // Groszki w trzech rzędach na przemian
    for (const [r, t] of [0.17, 0.5, 0.83].entries())
      for (let i = r % 2; i < n; i += 2) flat(s, scianka(P[1]!, P[2]!, i, n, x, t), circle(0.033, 7), c.accent, 0.0025)
    // Ucha
    for (const e of [1, -1]) {
      const u = (out: number, z: number, h = 0): Vec => [x + e * (0.385 + out), y + 0.255 + h, z]
      s.tube(
        [u(0, 0.105), u(0.062, 0.1, 0.008), u(0.098, 0.05, 0.012), u(0.098, -0.05, 0.012), u(0.062, -0.1, 0.008), u(0, -0.105)],
        0.017,
        czarny,
        {sides: 5}
      )
    }
  })
  pokrywka(s, c.body, c.accent, czarny, x)
  // Łyżka cedzakowa stoi w garnku i opiera się o brzeg
  s.as({gloss: 0.8}, () => {
    const [dol, gora]: Vec[] = [
      [x + 0.27, y + 0.07, 0.03],
      [x + 0.47, y + 0.745, 0.07]
    ]
    beam(s, dol!, gora!, 0.02, '#dfe4ea', 5)
    beam(s, [x + 0.415, y + 0.56, 0.059], gora!, 0.036, '#a8642e', 6)
    s.ico(gora![0], gora![1], gora![2], 0.021, '#c9813f')
    const f = frame([x + 0.262, y + 0.06, 0.028], [-1, 0.3, 0], [0.3, 1, 0])
    for (const g of [f, {...f, r: [-f.r[0], -f.r[1], -f.r[2]] as Vec, n: [-f.n[0], -f.n[1], -f.n[2]] as Vec}]) {
      drum(s, g, 0.062, 0.006, 9, '#aab1ba', '#dfe4ea')
      s.drobne(() => {
        for (const [a, b] of circle(0.033, 6)) flat(s, {...g, o: place(g, a, b, 0.0075)}, circle(0.008, 5), '#5d6876')
      })
    }
  })
  // Rękawica kuchenna na uchu
  s.as({gloss: 0}, () => {
    for (const e of [1, -1]) {
      const f = frame([x + 0.499, y + 0.165, 0.02], [e, 0.05, 0])
      const r = (k: [number, number][]): [number, number][] => (e > 0 ? k : k.map(([a, b]): [number, number] => [-a, b]).reverse())
      flat(
        s,
        f,
        r([
          [-0.04, 0.09],
          [-0.046, -0.03],
          [-0.026, -0.068],
          [0.026, -0.068],
          [0.046, -0.03],
          [0.04, 0.09]
        ]),
        '#3fa37a',
        0.008
      )
      flat(
        s,
        f,
        r([
          [0.036, 0.01],
          [0.044, -0.02],
          [0.074, 0.006],
          [0.07, 0.034],
          [0.054, 0.038]
        ]),
        '#3fa37a',
        0.007
      )
      pane(s, f, 0, 0.082, 0.096, 0.024, '#f6f1e4', 0.011)
      s.drobne(() => serce(s, f, 0, 0.0, 0.05, '#f2c9b8', 0.011))
    }
  })
  s.marks.push({kind: 'kuchnia', at: [x + 0.12, y + 0.44, 0]})
  return s
}

const serce = (s: Bryla, f: Frame, a: number, b: number, k: number, kolor: string, lift: number): void => {
  const lewa: [number, number][] = [
    [a, b - 0.5 * k],
    [a, b + 0.24 * k],
    [a - 0.25 * k, b + 0.46 * k],
    [a - 0.5 * k, b + 0.2 * k]
  ]
  flat(s, f, lewa, kolor, lift)
  flat(s, f, lewa.map(([u, v]): [number, number] => [2 * a - u, v]).reverse(), kolor, lift)
}

/** Pokrywka zsunięta na bok: leży na brzegu i na uchu, a przez resztę garnka widać, co się gotuje */
function pokrywka(s: Bryla, kolor: string, groszki: string, czarny: string, x: number): void {
  const prosta = frame([x - 0.375, 0.552, 0], [-0.4, 1, 0], [0, 0, -1])
  // Wzdłuż wagonu jest krótsza niż w poprzek, tak jak garnek
  const f: Frame = {...prosta, r: [prosta.r[0] * 0.78, prosta.r[1] * 0.78, 0]}
  const n = 16
  s.as({gloss: 0.9}, () => {
    turned(
      s,
      f,
      [
        [0.25, -0.004],
        [0, -0.004]
      ],
      n,
      ['#6b8196']
    )
    turned(
      s,
      f,
      [
        [0.25, -0.006],
        [0.262, 0.006],
        [0.248, 0.018],
        [0.175, 0.058],
        [0.07, 0.078],
        [0, 0.08]
      ],
      n,
      [czarny, czarny, kolor, shade(kolor, 1.15), shade(kolor, 1.25)]
    )
    for (let i = 0; i < n; i += 2) {
      const a = ((i + 0.5) / n) * Math.PI * 2
      const o = place(f, Math.cos(a) * 0.209, Math.sin(a) * 0.209, 0.0395)
      const g = frame(o, [f.n[0] * 0.212 + Math.cos(a) * 0.1, f.n[1] * 0.212 + Math.cos(a) * 0.04, -Math.sin(a) * 0.1], [0, 1, 0.01])
      flat(s, g, circle(0.026, 6), groszki, 0.002)
    }
    turned(
      s,
      {...f, o: place(f, 0, 0, 0.076)},
      [
        [0.024, 0],
        [0.018, 0.016],
        [0.044, 0.03],
        [0.044, 0.046],
        [0, 0.056]
      ],
      8,
      [czarny, czarny, '#3a3c44', '#3a3c44']
    )
  })
}

/** Obiad na stole: głęboki talerz ze szlaczkiem, obrus i kubek, z którego widelec trzyma skwarkę */
function talerz(p: Part): Bryla {
  const {c} = p
  const {s, l, y} = podwozie(p, c.roof, '#f2efe6')
  obrus(s, l, y, '#f7f5ee', shade(c.accent, 1.25), 14)
  const x = -0.105
  const n = 22
  const T: readonly Pierscien[] = [
    [0.3, 0.16, y + 0.004],
    [0.32, 0.17, y + 0.026],
    [0.45, 0.235, y + 0.09],
    [0.525, 0.276, y + 0.15],
    [0.522, 0.274, y + 0.162],
    [0.505, 0.264, y + 0.159],
    [0.428, 0.214, y + 0.138],
    [0.41, 0.203, y + 0.133],
    [0.365, 0.168, y + 0.05],
    [0, 0, y + 0.042]
  ]
  const cien = shade(c.body, 0.86)
  s.as({gloss: 0.95}, () => {
    owal(s, T, [cien, cien, shade(c.body, 0.93), c.accent, c.accent, c.body, c.accent, shade(c.body, 0.9), cien], {x, n})
    s.drobne(() => {
      for (let i = 0; i < n; i++) {
        const f = scianka(T[5]!, T[6]!, i, n, x)
        if (i % 2)
          flat(
            s,
            f,
            [
              [0, -0.026],
              [0.03, 0],
              [0, 0.026],
              [-0.03, 0]
            ],
            c.accent,
            0.002
          )
        else for (const e of [-0.02, 0.02]) flat(s, f, circle(0.011, 5, e, 0), shade(c.accent, 1.4), 0.002)
      }
    })
  })
  // Parę skwarek spadło na obrus i nikt ich nie sprząta
  s.drobne(() => {
    for (const [a, b, h] of [
      [0.44, 0.18, 0],
      [0.36, -0.2, 0],
      [-0.58, -0.2, 0],
      [-0.57, 0.2, 0]
    ] as const)
      s.ico(a, y + 0.014 + h, b, 0.022, SKWARKI, {jag: 0.3, seed: Math.round(a * 90), flat: 0.5})
  })
  // Kubek na sztućce
  const k = 0.535
  s.as({gloss: 0.85}, () => {
    const K: readonly Pierscien[] = [
      [0.07, 0.07, y + 0.004],
      [0.078, 0.078, y + 0.07],
      [0.078, 0.078, y + 0.11],
      [0.08, 0.08, y + 0.185]
    ]
    naczynie(s, K, [c.body, c.accent, c.body], {x: k, n: 10, gruba: 0.012, srodek: '#5b6876', brzeg: c.accent})
    both(side => {
      const u = (out: number, h: number): Vec => [k - 0.012 * side, y + h, side * (0.07 + out)]
      s.tube([u(0, 0.045), u(0.05, 0.05), u(0.062, 0.095), u(0.05, 0.14), u(0, 0.145)], 0.011, c.accent, {sides: 4, caps: false})
    })
    widelec(s, k - 0.018, y + 0.02, 0.01, STEEL)
    // Nóż i łyżka za widelcem
    beam(s, [k + 0.03, y + 0.03, -0.03], [k + 0.066, y + 0.36, -0.045], 0.018, '#c9ced4', 4)
    both(side =>
      drum(s, {...frame([k + 0.072, y + 0.41, -0.047], [0.1, 0, side]), u: [0.15, 1.5, 0]}, 0.038, 0.006, 9, '#aab1ba', '#eef2f6')
    )
  })
  return s
}

/** Widelec postawiony na sztorc, a na zębach skwarka wielka jak cegła */
function widelec(s: Bryla, x: number, y: number, z: number, kolor: string): void {
  const jasny = shade(kolor, 1.25)
  const gr = 0.014
  const plat = (punkty: [number, number][], barwa: string): void =>
    both(side => {
      const f = frame([x, y, z], [0, 0, side])
      const k = side > 0 ? punkty : punkty.map(([a, b]): [number, number] => [-a, b]).reverse()
      flat(s, f, k, barwa, gr / 2)
      for (let i = 0; i < k.length; i++) {
        const [a, b] = [k[i]!, k[(i + 1) % k.length]!]
        s.quad(place(f, ...a, 0), place(f, ...b, 0), place(f, ...b, gr / 2), place(f, ...a, gr / 2), shade(barwa, 0.8))
      }
    })
  plat(
    [
      [-0.011, 0],
      [0.011, 0],
      [0.016, 0.44],
      [-0.016, 0.44]
    ],
    kolor
  )
  plat(
    [
      [-0.016, 0.44],
      [0.016, 0.44],
      [0.056, 0.5],
      [0.06, 0.55],
      [-0.06, 0.55],
      [-0.056, 0.5]
    ],
    jasny
  )
  for (const a of [-0.05, -0.017, 0.017, 0.05])
    plat(
      [
        [a - 0.01, 0.55],
        [a + 0.01, 0.55],
        [a + 0.005, 0.75],
        [a - 0.005, 0.75]
      ],
      jasny
    )
  s.as({gloss: 0.5}, () => s.ico(x, y + 0.655, z, 0.072, SKWARKI, {jag: 0.22, seed: 4, squash: 0.72}))
}

/** Stół pierogarni: wałek toczy się sam, szklanka wykrawa krążki, a mąka jest już wszędzie */
function stolnica(p: Part): Bryla {
  const {c} = p
  const {s, l, y} = podwozie(p, c.roof)
  const bok = l - 0.02
  const blat = y + 0.168
  // Szafka z szufladami pod blatem
  s.box(0, y, 0, 2 * bok - 0.06, 0.13, 0.43, shade(c.accent, 0.9))
  both(side => {
    for (const [i, a] of [-0.46, 0, 0.46].entries()) {
      const f = frame([a * side, y + 0.066, side * 0.215], [0, 0, side])
      // Środkowa szuflada się nie domyka
      const wysun = i === 1 ? 0.034 : 0.01
      slat(s, f, 0, 0, 0.42, 0.104, wysun, c.accent, shade(c.accent, 1.3))
      for (const e of [-1, 1]) s.quad(...kant(f, e, 0.21, 0.052, wysun), shade(c.accent, 0.75))
      s.drobne(() => {
        rim(s, {...f, o: place(f, 0, 0, wysun)}, 0, 0, 0.36, 0.05, 0.008, 0.006, shade(c.accent, 1.25))
        s.as({gloss: 0.9}, () => slat(s, {...f, o: place(f, 0, 0, wysun)}, 0, 0.004, 0.1, 0.018, 0.02, '#f3ead2'))
      })
    }
  })
  // Blat z desek, na obu końcach z listwą
  s.bevel(0, blat - 0.042, 0, 2 * bok, 0.042, 0.55, c.body, {r: 0.012, bottom: true, top: shade(c.body, 1.16)})
  for (const e of [1, -1]) s.bevel(e * (bok - 0.018), blat - 0.006, 0, 0.036, 0.034, 0.55, shade(c.body, 0.84), {r: 0.01})
  s.drobne(() => {
    const g = frame([0, blat, 0], [0, 1, 0], [0, 0, -1])
    for (const k of [-0.165, -0.055, 0.055, 0.165]) pane(s, g, 0, k, 2 * bok - 0.08, 0.005, shade(c.body, 0.78), 0.0015)
  })
  maka(s, blat)
  // Wałek jedzie w miejscu
  const [wx, wr] = [-0.6, 0.064]
  s.ruch('korba', wx, blat + wr, -2, () =>
    s.as({gloss: 0.5}, () => {
      const drewno = '#c98f4e'
      s.barrel(wx, blat + wr, 0, wr, 0.34, drewno, {along: 'z', sides: 10, cap: shade(drewno, 1.25)})
      both(side => {
        const f = frame([wx, blat + wr, side * 0.17], [0, 0, side])
        turned(
          s,
          f,
          [
            [0.02, 0],
            [0.018, 0.02],
            [0.03, 0.045],
            [0.028, 0.085],
            [0, 0.1]
          ],
          7,
          [STEEL, c.accent, shade(c.accent, 1.2), c.accent]
        )
      })
      // Mąka przykleiła się z jednej strony, więc widać, że się kręci
      for (const [i, dl] of [0.3, 0.22, 0, 0, 0.26, 0.14, 0, 0.3, 0.2].entries()) {
        if (!dl) continue
        const a = ((i + 0.5) / 10) * Math.PI * 2
        const n: Vec = [-Math.cos(a), Math.sin(a), 0]
        const q = wr * Math.cos(Math.PI / 10)
        pane(s, frame([wx + n[0] * q, blat + wr + n[1] * q, (i % 3) * 0.02 - 0.02], n, [0, 0, 1]), 0, 0, 0.034, dl, '#f7f1e2', 0.002)
      }
    })
  )
  ciasto(s, blat)
  torba(s, bok - 0.14, blat, c.accent)
  return s
}

/** Bok wysuniętej szuflady */
const kant = (f: Frame, e: number, a: number, b: number, out: number): [Vec, Vec, Vec, Vec] =>
  e > 0
    ? [place(f, a, -b, out), place(f, a, -b, 0), place(f, a, b, 0), place(f, a, b, out)]
    : [place(f, -a, -b, 0), place(f, -a, -b, out), place(f, -a, b, out), place(f, -a, b, 0)]

/** Rozsypana mąka: plamy na blacie i smugi ściekające po burtach */
function maka(s: Bryla, blat: number): void {
  const g = frame([0, blat, 0], [0, 1, 0], [0, 0, -1])
  const biel = '#fbf7ec'
  for (const [i, [a, b, r]] of (
    [
      [-0.56, 0.1, 0.12],
      [0.56, -0.1, 0.12],
      [0.56, 0.16, 0.09],
      [-0.3, -0.18, 0.1]
    ] as const
  ).entries()) {
    const n = 9
    flat(
      s,
      g,
      Array.from({length: n}, (_, k): [number, number] => {
        const u = (k / n) * Math.PI * 2
        const q = r * (0.72 + (hash(i, k, 8) & 15) / 40)
        return [a + Math.cos(u) * q * 1.5, Math.max(-0.262, Math.min(0.262, b + Math.sin(u) * q))]
      }),
      biel,
      0.003
    )
  }
  s.drobne(() =>
    both(side => {
      const f = frame([0, blat - 0.02, side * 0.275], [0, 0, side])
      for (let i = 0; i < 9; i++) {
        const a = -0.62 + i * 0.145 + (hash(i, side + 2) & 7) * 0.006
        pane(s, f, a, 0, 0.03 + (hash(i, 9) & 7) * 0.006, 0.022, biel, 0.0015)
        // Smuga z pędu ciągnie się do tyłu
        pane(s, f, a - 0.03 * side, -0.004, 0.05, 0.006, biel, 0.0015)
      }
    })
  )
}

/** Rozwałkowane ciasto z wykrojonymi krążkami i szklanka, która je wykrawa */
function ciasto(s: Bryla, blat: number): void {
  const kolor = '#f3e0b4'
  const g = frame([-0.35, blat, 0], [0, 1, 0], [0, 0, -1])
  const n = 14
  const brzeg = (k: number, up: number, q = 1): Vec => {
    const u = (k / n) * Math.PI * 2
    const r = q * (0.9 + (hash(k % n, 23) & 7) / 50)
    return place(g, Math.cos(u) * 0.155 * r, Math.sin(u) * 0.235 * r, up)
  }
  for (let k = 0; k < n; k++) {
    s.quad(brzeg(k, 0), brzeg(k + 1, 0), brzeg(k + 1, 0.016, 0.96), brzeg(k, 0.016, 0.96), shade(kolor, 0.85))
    s.tri(brzeg(k, 0.016, 0.96), brzeg(k + 1, 0.016, 0.96), place(g, 0, 0, 0.016), kolor)
  }
  s.drobne(() => {
    for (const [a, b] of [
      [-0.06, 0.13],
      [0.055, 0.145],
      [-0.07, -0.12],
      [0.06, 0.03]
    ] as const) {
      flat(s, g, circle(0.044, 9, a, b), shade(kolor, 0.72), 0.0175)
      flat(s, g, circle(0.037, 9, a, b), '#dba965', 0.0185)
    }
  })
  // Szklanka do góry dnem: brzegi, kanty i paski połysku
  const [x, z] = [-0.3, 0.085]
  const y = blat + 0.014
  s.as({gloss: 1}, () => {
    const szklo = '#bfe3ee'
    const K = (
      [
        [0.05, 0],
        [0.05, 0.014],
        [0.048, 0.016],
        [0.042, 0.116],
        [0.044, 0.118],
        [0.044, 0.136],
        [0, 0.136]
      ] as const
    ).map(([r, h]): Pierscien => [r, r, y + h])
    owal(s, K, ['#f2fbfd', szklo, '#8fc6d6', szklo, '#f2fbfd', '#d3eef5'], {x, z, n: 10})
    s.drobne(() => {
      for (let i = 0; i < 10; i += 2)
        flat(
          s,
          scianka(K[2]!, K[3]!, i, 10, x, 0.5, z),
          [
            [-0.006, -0.046],
            [0.006, -0.046],
            [0.006, 0.044],
            [-0.006, 0.044]
          ],
          '#e9f8fb',
          0.002
        )
    })
  })
}

/** Papierowa torba mąki z rozchyloną górą */
function torba(s: Bryla, x: number, y: number, kolor: string): void {
  const papier = '#f1e6cc'
  s.as({gloss: 0.1}, () => {
    s.box(x, y, 0, 0.15, 0.22, 0.2, papier, {taper: 1.04, top: '#d8cba9'})
    // Postrzępiony brzeg
    s.drobne(() => {
      for (let i = 0; i < 10; i++) {
        const a = -0.09 + i * 0.02
        both(side => {
          const f = frame([x, y + 0.22, side * 0.104], [0, 0, side])
          flat(
            s,
            f,
            [
              [a * 0.86 - 0.009, 0],
              [a * 0.86 + 0.009, 0],
              [a * 0.86, 0.018]
            ],
            papier
          )
          flat(
            s,
            {...f, r: [-f.r[0], 0, 0], n: [0, 0, -side]},
            [
              [a * 0.86 - 0.009, 0],
              [a * 0.86 + 0.009, 0],
              [a * 0.86, 0.018]
            ],
            papier
          )
        })
      }
    })
    s.ico(x, y + 0.205, 0, 0.082, ['#fbf7ec', '#f2ecdb'], {squash: 0.62, jag: 0.1, seed: 3, flat: 0.1})
    both(side => {
      const f = frame([x, y + 0.1, side * 0.1015], [0, 0.02, side])
      pane(s, f, 0, 0, 0.154, 0.1, kolor, 0.003)
      s.drobne(() => write(s, f, 'MĄKA', 0.04, '#fff6df', {lift: 0.0045, bold: 1.05}))
    })
    for (const e of [1, -1]) {
      const f = frame([x + e * 0.0765, y + 0.1, 0], [e, 0.02, 0])
      pane(s, f, 0, 0, 0.204, 0.1, kolor, 0.003)
      // Kłos
      s.drobne(() => {
        for (const k of [-2, -1, 0, 1, 2]) {
          const dol: [number, number] = [0, k * 0.014 - 0.01]
          const gora: [number, number] = [0, k * 0.014 + 0.006]
          flat(s, f, [dol, [0.02, k * 0.014 + 0.008], gora], '#ffd34d', 0.005)
          flat(s, f, [gora, [-0.02, k * 0.014 + 0.008], dol], '#ffd34d', 0.005)
        }
      })
    }
  })
  s.as({gloss: 0}, () => s.ico(x - 0.1, y - 0.01, 0.1, 0.075, ['#fbf7ec', '#f2ecdb'], {squash: 0.5, jag: 0.16, seed: 8, flat: 0}))
}

const RZEDY = {w: 7, d: 4} as const

export const PIEROGI: Projekty = {
  'towarowy-garnek': {
    model: garnek,
    towar: s => {
      const wianki = [
        [8, 0.23, 0.095, 0.215],
        [8, 0.26, 0.115, 0.28],
        [9, 0.27, 0.125, 0.355],
        [3, 0.1, 0.03, 0.395],
        [9, 0.285, 0.15, 0.46],
        [6, 0.16, 0.08, 0.522],
        [2, 0.045, 0.02, 0.573]
      ] as const
      s.as({gloss: 0.4}, () => kupka(s, 0.03, wianki, 0.1, 45))
    }
  },
  'towarowy-talerz': {
    model: talerz,
    towar: s => {
      const wianki = [
        [9, 0.28, 0.1, 0.238],
        [4, 0.12, 0.03, 0.26],
        [10, 0.35, 0.14, 0.285],
        [7, 0.22, 0.09, 0.347],
        [4, 0.1, 0.045, 0.405],
        [1, 0, 0, 0.45]
      ] as const
      const ile = 35
      s.as({gloss: 0.5}, () => {
        kupka(s, -0.105, wianki, 0.1, ile + 4)
        // Na koniec skwarki, bo bez nich się nie liczy
        for (let i = 0; i < 12; i++) {
          const a = i * 2.4
          const q = Math.sqrt((i + 0.5) / 12)
          const y = 0.478 - q * q * 0.13
          s.ruch('sztuka', 0, 0, prog(ile + (i % 4), ile + 4), () =>
            s.box(-0.105 + Math.cos(a) * 0.27 * q, y, Math.sin(a) * 0.12 * q, 0.032, 0.024, 0.026, SKWARKI[i % 3]!, {taper: 0.75})
          )
        }
      })
    }
  },
  'towarowy-stolnica': {
    model: stolnica,
    towar: s => {
      const razem = RZEDY.w * RZEDY.d
      let i = 0
      const sztuka = (x: number, y: number, z: number): void => {
        const f = frame([x, y, z], [0, 1, 0], [-1, 0, 0])
        const k = i++
        s.ruch('sztuka', 0, 0, prog(k, razem), () => pierog(s, f, 0.07, k, SUROWA))
      }
      s.as({gloss: 0.3}, () => {
        for (let a = 0; a < RZEDY.w; a++) for (let b = 0; b < RZEDY.d; b++) sztuka(-0.13 + a * 0.094, 0.355, (b - 1.5) * 0.136)
      })
    }
  }
}
