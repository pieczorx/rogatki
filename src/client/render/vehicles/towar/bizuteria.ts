import {hash} from '../../../../shared/random.ts'
import {shade, type Vec} from '../../kit.ts'
import type {Bryla} from '../bryla.ts'
import {BARWY} from '../ladunki.ts'
import {write} from '../letters.ts'
import type {Part} from '../livery.ts'
import {beam, both, circle, drum, flat, type Frame, frame, IRON, pane, place, rim, slat, turned, wire} from '../parts.ts'
import {gwiazdka, lina, listek, naczynie, obrecz, odwrotnie, owal, palak, plyta, podwozie} from './czesci.ts'
import type {Projekty} from './projekt.ts'

const KLEJNOTY = ['#ff3f5f', '#35b8ff', '#3fd07a', '#b46cf0', '#ffffff'] as const

/** Oszlifowany kamień na powierzchni `f`: osiem boków, płaska góra */
function kamien(s: Bryla, f: Frame, r: number, kolor: string, o: {wys?: number; b?: number; boki?: number} = {}): void {
  const n = o.boki ?? 8
  const h = o.wys ?? r * 0.7
  const at = (i: number, q: number, up: number): Vec => {
    const a = ((i + 0.5) / n) * Math.PI * 2
    return place(f, Math.cos(a) * q, Math.sin(a) * q * (o.b ?? 1), up)
  }
  s.as({gloss: 1, neon: 0.25}, () => {
    for (let i = 0; i < n; i++) {
      s.quad(at(i, r, 0), at(i + 1, r, 0), at(i + 1, r * 0.55, h), at(i, r * 0.55, h), shade(kolor, [0.75, 1, 1.15, 0.9][i % 4]!))
      if (i && i < n - 1) s.tri(at(0, r * 0.55, h), at(i, r * 0.55, h), at(i + 1, r * 0.55, h), shade(kolor, 1.3))
    }
  })
}

interface Skarb {
  x: number
  half: number
  z: number
  dno: number
  brzeg: number
  owal?: boolean
  /** O tyle skarb wystaje w środku ponad brzeg */
  czub: number
  /** Tu coś stoi i skarb robi temu miejsce */
  wolne?: readonly [x: number, r: number]
  ziarno: number
  monety?: number
}

/**
 * Góra złota, która podnosi się z zapełnieniem: monety na sztorc i na płask, klejnoty, sznury pereł i to, co akurat było
 * pod ręką. Wszystko jest jednym ruchem, więc puchar nie wisi w powietrzu, gdy złota jest mało.
 * `naWierzchu` dorysowuje rzeczy na czubku.
 */
function skarbiec(s: Bryla, o: Skarb, naWierzchu: (s: Bryla) => void): void {
  const nx = 9
  const nz = 5
  const y = o.brzeg - 0.045
  const na = (u: number, v: number): readonly [number, number] => {
    const [a, b] = o.owal ? [u * Math.sqrt(1 - (v * v) / 2), v * Math.sqrt(1 - (u * u) / 2)] : [u, v]
    return [o.x + a * o.half, b * o.z]
  }
  const wys = (u: number, v: number): number => {
    const e = Math.max(Math.abs(u) ** 2.4, Math.abs(v) ** 2)
    return y + (e > 0.995 ? -0.02 : o.czub * (1 - e))
  }
  const punkt = (u: number, v: number): Vec => {
    const [x, z] = na(u, v)
    return [x, wys(u, v), z]
  }
  const zloto = BARWY.bizuteria
  s.ruch('poziom', y - o.dno - 0.012, 1, 1, () =>
    s.as({gloss: 0.9, neon: 0.16}, () => {
      const at = (i: number, k: number): Vec => {
        const p = punkt((i / nx) * 2 - 1, (k / nz) * 2 - 1)
        const brzeg = !i || !k || i === nx || k === nz
        return brzeg ? p : [p[0], p[1] + ((hash(o.ziarno, i, k) & 255) / 255 - 0.5) * 0.034, p[2]]
      }
      for (let i = 0; i < nx; i++)
        for (let k = 0; k < nz; k++) {
          const [a, b, c, d] = [at(i, k + 1), at(i + 1, k + 1), at(i + 1, k), at(i, k)]
          const kolor = (j: number): string => shade(zloto[hash(o.ziarno, i * 2 + j, k) % 3]!, 0.86 + (hash(i, k, j) % 5) * 0.05)
          if ((i + k) % 2) s.tri(a, b, c, kolor(0)).tri(a, c, d, kolor(1))
          else s.tri(a, b, d, kolor(0)).tri(b, c, d, kolor(1))
        }
      const miejsce = (i: number, sol: number): [number, number] => [
        (((i * 0.618 + (hash(o.ziarno, i, sol) & 63) / 300) % 1) * 2 - 1) * 0.86,
        (((i * 0.382 + (hash(o.ziarno, i, sol + 1) & 63) / 300) % 1) * 2 - 1) * 0.8
      ]
      const wolne = (x: number, z: number, r: number): boolean => !o.wolne || Math.hypot(x - o.wolne[0], z) > o.wolne[1] + r
      // Monety
      for (let i = 0; i < (o.monety ?? 26); i++) {
        const [x, h, z] = punkt(...miejsce(i, 2))
        if (!wolne(x, z, 0.02)) continue
        const los = hash(o.ziarno, i, 7)
        const a = ((los & 63) / 63) * Math.PI * 2
        const stoi = los % 4 === 0
        const f = frame(
          [x, h + (stoi ? 0.014 : 0.008), z],
          [Math.cos(a) * (stoi ? 1 : 0.42), stoi ? 0.35 : 1, Math.sin(a) * (stoi ? 1 : 0.42)],
          [0.3, stoi ? 1 : 0.1, 0.9]
        )
        drum(s, f, 0.024, 0.007, 7, '#d99a1c', i % 3 ? '#ffd54a' : '#ffe48a')
        if (stoi) flat(s, odwrotnie(f), circle(0.024, 7), '#ffd54a')
      }
      // Klejnoty
      for (let i = 0; i < 9; i++) {
        const [u, v] = miejsce(i, 11)
        const [x, h, z] = punkt(u * 0.95, v * 0.9)
        if (!wolne(x, z, 0.03)) continue
        kamien(s, frame([x, h - 0.004, z], [u * 0.4, 1, v * 0.5], [1, 0.1, 0]), 0.03 + (i % 3) * 0.005, KLEJNOTY[i % 5]!, {
          wys: 0.03,
          boki: 6
        })
      }
      naWierzchu(s)
    })
  )
}

/** Puchar z winem, podstawą w (x, y, z) */
function puchar(s: Bryla, x: number, y: number, z: number, k = 1): void {
  s.lathe(
    x,
    y,
    z,
    (
      [
        [0.036, 0],
        [0.012, 0.018],
        [0.012, 0.045],
        [0.04, 0.07],
        [0.046, 0.115],
        [0.036, 0.11],
        [0, 0.08]
      ] as const
    ).map(([r, h]) => [r * k, h * k] as const),
    ['#e0a520', '#ffc72e', '#ffe07a', '#ffc72e', '#fff0b0', '#a8323a'],
    8
  )
}

/** Sznur pereł przez podane punkty */
function perly(s: Bryla, punkty: readonly Vec[], r: number): void {
  s.as({gloss: 1}, () => {
    for (const [x, y, z] of punkty) s.ico(x, y, z, r, ['#ffffff', '#f3e9ee'])
  })
}

const SZKATULKA: Skarb = {x: -0.015, half: 0.435, z: 0.184, dno: 0.325, brzeg: 0.485, czub: 0.045, wolne: [0.1, 0.1], ziarno: 4, monety: 24}

/** Szkatułka z pozytywką: lustro w wieku, korbka z boku, a na środku baletnica, która nie umie przestać */
function baletnica(p: Part): Bryla {
  const {c} = p
  const {s, y} = podwozie(p, '#4a2a44', '#7a4a70')
  const [hx, hz] = [0.47, 0.215]
  const zloto = c.accent
  const jasne = shade(zloto, 1.2)
  const gora = y + 0.3
  const sx = -0.015
  s.as({gloss: 0.7}, () => {
    for (const x of [-0.42, 0.39]) both(side => s.ico(x, y + 0.018, side * 0.185, 0.045, [zloto, jasne], {squash: 0.7}))
    s.bevel(sx, y + 0.028, 0, 2 * hx + 0.04, 0.03, 2 * hz + 0.03, zloto, {r: 0.008, top: jasne, bottom: true})
    naczynie(
      s,
      [
        [hx, hz, y + 0.058],
        [hx, hz, gora]
      ],
      c.body,
      {x: sx, kanty: true, gruba: 0.026, srodek: c.roof, brzeg: jasne, dno: shade(c.roof, 0.9)}
    )
    both(side => {
      const f = frame([sx, y + 0.058, side * hz], [0, 0, side])
      // Dolna szufladka z kluczykiem, wyżej pikowany aksamit
      slat(s, f, 0, 0.1, 2 * hx, 0.014, 0.012, zloto)
      slat(s, f, 0, 0.235, 2 * hx, 0.016, 0.014, zloto)
      rim(s, f, 0, 0.048, 2 * hx - 0.08, 0.06, 0.014, 0.014, shade(c.body, 1.25))
      for (const e of [1, -1]) slat(s, f, e * (hx - 0.014), 0.12, 0.03, 0.24, 0.016, zloto)
      const ile = 7
      for (let i = 0; i < ile; i++) {
        const u = ((i - (ile - 1) / 2) * (2 * hx - 0.07)) / ile
        const [w, h] = [(hx - 0.035) / ile, 0.056]
        const srodek = place(f, u, 0.167, 0.016)
        const rogi = [
          [-w, -h],
          [w, -h],
          [w, h],
          [-w, h]
        ].map(([a, b]) => place(f, u + a!, 0.167 + b!, 0.001))
        for (let k = 0; k < 4; k++) s.tri(rogi[k]!, rogi[(k + 1) % 4]!, srodek, shade(c.body, [0.95, 1.2, 1.45, 1.15][k]!))
        s.drobne(() => gwiazdka(s, {...f, o: srodek}, 0.014, 4, jasne, {lift: 0.001}))
      }
      s.drobne(() => {
        for (const a of [-0.26, 0.26]) drum(s, {...f, o: place(f, a, 0.048)}, 0.016, 0.02, 7, zloto, jasne)
        pane(s, f, 0, 0.05, 0.05, 0.044, jasne, 0.003)
        drum(s, {...f, o: place(f, 0, 0.056, 0.003)}, 0.008, 0.001, 6, '#23252b')
        pane(s, f, 0, 0.043, 0.006, 0.018, '#23252b', 0.005)
      })
    })
    // Wieko z lustrem, pochylone do tyłu
    const w = frame([sx - hx + 0.012, gora + 0.004, 0], [0.97, 0.24, 0])
    const luk = (q: number, d = 0): [number, number][] =>
      (
        [
          [-0.215, 0],
          [0.215, 0],
          [0.215, 0.24],
          [0.17, 0.3],
          [0.09, 0.315],
          [0, 0.365],
          [-0.09, 0.315],
          [-0.17, 0.3],
          [-0.215, 0.24]
        ] as const
      ).map(([a, b]) => [a * q, 0.17 + (b - 0.17) * q + d] as [number, number])
    plyta(s, {...w, o: place(w, 0, 0, -0.03)}, luk(1), 0.03, c.body, {brzeg: zloto, tyl: c.body})
    flat(s, w, luk(0.94), zloto, 0.002)
    s.as({gloss: 1}, () => {
      flat(s, w, luk(0.82), '#bfe0ee', 0.005)
      for (const [k, t] of [
        [-0.06, 0.035],
        [0, 0.013]
      ] as const)
        flat(
          s,
          w,
          [
            [k - 0.06, 0.06],
            [k - 0.06 + t, 0.06],
            [k + 0.05 + t, 0.26],
            [k + 0.05, 0.26]
          ],
          '#f6fdff',
          0.007
        )
    })
    const tyl = {...odwrotnie(w), o: place(w, 0, 0, -0.03)}
    flat(s, tyl, luk(0.8), shade(c.body, 1.3), 0.003)
    gwiazdka(s, {...tyl, o: place(tyl, 0, 0.17)}, 0.1, 6, zloto, {lift: 0.008, wglebienie: 0.42})
    kamien(s, {...tyl, o: place(tyl, 0, 0.17, 0.008)}, 0.034, '#ff5f8a')
    kamien(s, {...w, o: place(w, 0, 0.345, 0.003)}, 0.026, '#ff5f8a', {boki: 6})
    // Łańcuszki trzymają wieko
    s.drobne(() => both(side => lina(s, [sx - 0.2, gora, side * (hz - 0.012)], place(w, -side * 0.2, 0.2, 0.004), 0.02, 0.008, jasne, 5)))
  })
  // Korbka pozytywki nakręca się sama
  both(side =>
    s.ruch('korba', 0.36, y + 0.225, side * 2, () =>
      s.as({gloss: 0.9}, () => {
        const f = frame([0.36, y + 0.225, side * (hz + 0.002)], [0, 0, side])
        drum(s, f, 0.013, 0.05, 7, jasne)
        for (const e of [1, -1]) {
          const o = {...f, o: place(f, e * 0.036, 0, 0.034)}
          turned(
            s,
            o,
            [
              [0.034, 0],
              [0.034, 0.014],
              [0.014, 0.014],
              [0.014, 0]
            ],
            9,
            [zloto, jasne, shade(zloto, 0.8)]
          )
          flat(s, odwrotnie(o), circle(0.034, 9), zloto)
        }
      })
    )
  )
  // Podest i tancerka
  const [bx, by] = [SZKATULKA.wolne![0], gora + 0.022]
  s.as({gloss: 0.9}, () => {
    s.cylinder(bx, y + 0.07, 0, 0.07, by - y - 0.07, '#ffffff', {sides: 12, top: '#fff6fa'})
    s.cylinder(bx, by - 0.018, 0, 0.082, 0.016, zloto, {sides: 12, r2: 0.086, top: jasne})
    s.cylinder(bx, by - 0.002, 0, 0.066, 0.006, '#ffffff', {sides: 12})
  })
  s.ruch('wiatrak', bx, 0, 0, () => tancerka(s, bx, by + 0.004, c))
  return s
}

/** Baletnica na palcach, z ramionami nad głową i nogą w bok */
function tancerka(s: Bryla, x: number, y: number, c: Part['c']): void {
  const skora = '#f3c9a8'
  const roz = c.roof
  const suknia = shade(c.body, 1.35)
  s.as({gloss: 0.35}, () => {
    // Noga, na której stoi, i ta zgięta
    wire(
      s,
      [
        [x, y, 0],
        [x, y + 0.085, 0],
        [x, y + 0.17, 0]
      ],
      0.022,
      '#fff1ee',
      6
    )
    s.cylinder(x, y, 0, 0.006, 0.03, '#ff8ab0', {sides: 6, r2: 0.014})
    wire(
      s,
      [
        [x, y + 0.165, 0],
        [x + 0.075, y + 0.13, 0.02],
        [x + 0.012, y + 0.085, 0.01]
      ],
      0.02,
      '#fff1ee',
      5
    )
    // Tutu z trzech warstw tiulu
    for (const [r, h, d, kolor] of [
      [0.118, 0.152, 0.018, shade(roz, 0.94)],
      [0.108, 0.166, 0.016, '#ffffff'],
      [0.088, 0.18, 0.014, roz]
    ] as const) {
      const n = 10
      const at = (i: number, q: number, up: number): Vec => {
        const a = (i / (2 * n)) * Math.PI * 2
        return [x + Math.cos(a) * q, y + up, -Math.sin(a) * q]
      }
      for (let i = 0; i < 2 * n; i++) {
        const fala = (k: number): number => h - (k % 2 ? d : 0)
        s.tri(at(i, r, fala(i)), at(i + 1, r, fala(i + 1)), [x, y + h + 0.018, 0], shade(kolor, i % 2 ? 1 : 0.95))
        s.tri(at(i + 1, r, fala(i + 1)), at(i, r, fala(i)), [x, y + h + 0.006, 0], shade(kolor, 0.85))
      }
    }
    s.lathe(
      x,
      y + 0.175,
      0,
      [
        [0.026, 0],
        [0.021, 0.02],
        [0.03, 0.062],
        [0.011, 0.078],
        [0.011, 0.098]
      ],
      [suknia, suknia, skora, skora],
      8
    )
    s.ico(x, y + 0.298, 0, 0.034, skora, {detail: 0, squash: 1.1})
    // Kok i opaska
    s.ico(x - 0.008, y + 0.312, 0, 0.034, '#5a3222', {squash: 0.95})
    s.ico(x - 0.02, y + 0.345, 0, 0.018, '#5a3222')
    for (const e of [1, -1]) {
      wire(
        s,
        [
          [x, y + 0.238, e * 0.028],
          [x + 0.004, y + 0.285, e * 0.075],
          [x + 0.006, y + 0.345, e * 0.066],
          [x + 0.006, y + 0.385, e * 0.016]
        ],
        0.014,
        skora,
        5
      )
      s.drobne(() => {
        s.box(x + 0.031, y + 0.298, e * 0.011, 0.004, 0.009, 0.006, '#23252b')
        s.box(x + 0.03, y + 0.289, e * 0.018, 0.004, 0.006, 0.008, '#ff9ab0')
      })
    }
    s.drobne(() => s.cylinder(x - 0.02, y + 0.336, 0, 0.0215, 0.007, c.accent, {sides: 7}))
  })
}

const KUFER: Skarb = {x: 0, half: 0.4, z: 0.176, dno: 0.2, brzeg: 0.455, czub: 0.1, ziarno: 9, monety: 24}

/** Połowa wieka kufra: drewniany łuk z żelaznymi pasami, odchylony na zawiasach przy końcu skrzyni */
function wieko(s: Bryla, e: 1 | -1, y: number, c: Part['c']): void {
  const kat = 0.46
  // Układ wieka: `u` idzie w górę od zawiasu, a `n` na zewnątrz
  const f = frame([e * 0.436, y, 0], [e * Math.cos(kat), -Math.sin(kat), 0])
  const dl = 0.375
  const n = 6
  const at = (k: number, b: number, d = 0): Vec => {
    const a = Math.PI * (1 - k / n)
    return place(f, Math.cos(a) * (0.205 + d), b, Math.sin(a) * (0.1 + d))
  }
  s.as({gloss: 0.3}, () => {
    for (let k = 0; k < n; k++) {
      s.quad(at(k, 0), at(k + 1, 0), at(k + 1, dl), at(k, dl), shade(c.body, [0.95, 1.12, 1.24, 1.18, 1.3, 1][k]!))
      s.quad(at(k, dl, -0.016), at(k + 1, dl, -0.016), at(k + 1, 0, -0.016), at(k, 0, -0.016), k % 2 ? '#96303a' : '#a83a44')
      s.quad(at(k, dl), at(k + 1, dl), at(k + 1, dl, -0.016), at(k, dl, -0.016), c.accent)
      if (!k) continue
      // Ścianka przy zawiasie, z obu stron
      s.tri(at(k + 1, 0), at(k, 0), at(0, 0), shade(c.body, 0.8)).tri(at(0, 0.006), at(k, 0.006), at(k + 1, 0.006), '#7c2530')
    }
    both(side => {
      const k = side > 0 ? n : 0
      const [a, b] = [at(k, 0, -0.016), at(k, dl, -0.016)]
      const [p, q] = [at(k, 0), at(k, dl)]
      if (side > 0) s.quad(a, b, q, p, c.accent)
      else s.quad(p, q, b, a, c.accent)
    })
  })
  for (const b of [0.03, 0.19, dl - 0.024])
    for (let k = 0; k < n; k++) {
      s.as({gloss: 0.75}, () =>
        s.quad(at(k, b - 0.021, 0.008), at(k + 1, b - 0.021, 0.008), at(k + 1, b + 0.021, 0.008), at(k, b + 0.021, 0.008), c.accent)
      )
      s.drobne(() =>
        s.quad(
          at(k + 0.4, b - 0.007, 0.01),
          at(k + 0.6, b - 0.007, 0.01),
          at(k + 0.6, b + 0.007, 0.01),
          at(k + 0.4, b + 0.007, 0.01),
          shade(c.accent, 1.5)
        )
      )
    }
}
/** Czaszka z przepaską i piszczelami: uśmiechnięta, bo załoga jest nieletnia */
function czaszka(s: Bryla, f: Frame, k: number): void {
  const biel = '#fbf7ea'
  s.as({gloss: 0.3}, () => {
    for (const e of [1, -1]) {
      beam(s, place(f, -0.085 * k * e, -0.062 * k, 0.008), place(f, 0.085 * k * e, 0.03 * k, 0.008), 0.018 * k, biel, 4)
      for (const d of [1, -1])
        for (const g of [1, -1])
          flat(
            s,
            f,
            circle(0.0155 * k, 6, d * 0.088 * k + (g > 0 ? 0 : d * 0.006), (d * e > 0 ? 0.032 : -0.064) * k + g * 0.011 * k),
            biel,
            0.019 * k
          )
    }
    drum(s, {...f, o: place(f, 0, 0.018 * k, 0.01)}, 0.056 * k, 0.018, 11, shade(biel, 0.85), biel)
    pane(s, f, 0, -0.038 * k, 0.062 * k, 0.046 * k, biel, 0.0285)
  })
  const g = {...f, o: place(f, 0, 0, 0.0295)}
  flat(s, g, circle(0.0165 * k, 8, -0.021 * k, 0.02 * k), '#23252b')
  flat(s, g, circle(0.018 * k, 8, 0.022 * k, 0.02 * k), '#c8323a')
  s.drobne(() => {
    flat(
      s,
      g,
      [
        [-0.056 * k, 0.052 * k],
        [-0.05 * k, 0.045 * k],
        [0.054 * k, 0.012 * k],
        [0.054 * k, 0.022 * k]
      ],
      '#c8323a',
      0.0006
    )
    drum(s, {...g, o: place(g, -0.016 * k, 0.026 * k)}, 0.005 * k, 0.001, 5, '#ffffff')
    flat(
      s,
      g,
      [
        [-0.006 * k, -0.008 * k],
        [0.006 * k, -0.008 * k],
        [0, 0.004 * k]
      ],
      '#23252b'
    )
    // Uśmiech z jednym złotym zębem
    for (const [i, a] of [-0.024, -0.008, 0.008, 0.024].entries()) {
      const b = -0.03 - (i === 1 || i === 2 ? 0.008 : 0)
      pane(s, g, a * k, b * k, 0.017 * k, 0.005 * k, '#23252b', 0.0004)
      if (i < 3) pane(s, g, (a + 0.008) * k, (b - 0.008) * k, 0.004 * k, 0.014 * k, '#23252b', 0.0004)
    }
    pane(s, g, 0.016 * k, -0.046 * k, 0.012 * k, 0.011 * k, '#ffc72e', 0.0006)
  })
}

/** Papuga w kapeluszu: siedzi na wieku i komentuje rozkład */
function papuga(s: Bryla, x: number, y: number, z: number): void {
  const [zielona, niebieska, czerwona] = ['#3fae4a', '#2f8fd0', '#e0453a']
  s.as({gloss: 0.3}, () => {
    s.lathe(
      x,
      y,
      z,
      [
        [0.022, 0],
        [0.042, 0.03],
        [0.038, 0.07],
        [0.03, 0.09],
        [0.034, 0.118],
        [0.018, 0.142],
        [0, 0.146]
      ],
      [zielona, shade(zielona, 1.15), '#f2c93a', czerwona, shade(czerwona, 1.1)],
      8
    )
    both(side => {
      listek(
        s,
        [
          [x + 0.02, y + 0.08, z + side * 0.036],
          [x + 0.005, y + 0.03, z + side * 0.05],
          [x - 0.05, y - 0.02, z + side * 0.036],
          [x - 0.022, y + 0.07, z + side * 0.034]
        ],
        side > 0 ? niebieska : shade(niebieska, 1.1),
        shade(niebieska, 1.1)
      )
      s.drobne(() => {
        drum(s, frame([x + 0.012, y + 0.113, z + side * 0.029], [0.25, 0.1, side]), 0.011, 0.005, 7, '#ffffff')
        drum(s, frame([x + 0.014, y + 0.113, z + side * 0.034], [0.25, 0.1, side]), 0.005, 0.002, 5, '#23252b')
      })
    })
    // Dziób i ogon
    s.tri([x + 0.028, y + 0.125, z + 0.014], [x + 0.064, y + 0.098, z], [x + 0.028, y + 0.125, z - 0.014], '#ffb52e')
    s.tri([x + 0.028, y + 0.1, z + 0.012], [x + 0.064, y + 0.098, z], [x + 0.028, y + 0.125, z + 0.014], '#f29a1c')
    s.tri([x + 0.028, y + 0.125, z - 0.014], [x + 0.064, y + 0.098, z], [x + 0.028, y + 0.1, z - 0.012], '#f29a1c')
    for (const [k, kolor] of [czerwona, niebieska, '#f2c93a'].entries())
      beam(
        s,
        [x - 0.02, y + 0.02, z + (k - 1) * 0.014],
        [x - 0.085, y - 0.055 + Math.abs(k - 1) * 0.012, z + (k - 1) * 0.022],
        0.016,
        kolor,
        4
      )
    // Trójgraniasty kapelusz
    s.cylinder(x - 0.002, y + 0.138, z, 0.044, 0.02, '#23252b', {sides: 3, r2: 0.052, turn: 0})
    s.cylinder(x - 0.002, y + 0.146, z, 0.026, 0.028, '#2f323a', {sides: 7, r2: 0.02})
  })
}

/** Kufer, który otwiera się na dwie strony: złoto w środku, papuga na wieku, na burtach czaszka, a mapa wisi z boku */
function pirat(p: Part): Bryla {
  const {c} = p
  const {s, l, y} = podwozie(p, c.roof, '#c9a468')
  const [hx, hz, h] = [0.43, 0.206, 0.27]
  // Piasek z plaży, na której kufer stał za długo
  s.as({gloss: 0}, () =>
    s.drobne(() => {
      for (const [x, z, r] of [
        [-0.55, 0.1, 0.1],
        [0.57, -0.08, 0.09],
        [0.52, 0.16, 0.06]
      ] as const)
        owal(
          s,
          [
            [r, r * 0.8, y - 0.002],
            [r * 0.5, r * 0.4, y + r * 0.22],
            [0, 0, y + r * 0.3]
          ],
          ['#e3c88e', '#efd9a6'],
          {x, z, n: 8}
        )
    })
  )
  s.as({gloss: 0.3}, () => {
    naczynie(
      s,
      [
        [hx, hz - 0.012, y],
        [hx, hz, y + h]
      ],
      c.body,
      {kanty: true, gruba: 0.022, srodek: shade(c.body, 0.55), brzeg: c.accent, dno: '#3a2415'}
    )
    both(side => {
      const f = frame([0, y + h / 2, side * (hz - 0.005)], [0, -0.045, side])
      for (const [i, b] of [-0.1, -0.033, 0.034, 0.1].entries())
        slat(s, f, 0, b, 2 * hx - 0.02, 0.06, 0.008, shade(c.body, [1.05, 1.22, 1.1, 1.3][i]!))
    })
  })
  s.as({gloss: 0.75}, () => {
    both(side => {
      const f = frame([0, y + h / 2, side * (hz - 0.005)], [0, -0.045, side])
      for (const a of [-hx + 0.02, -0.2, 0.2, hx - 0.02]) slat(s, f, a, 0, 0.044, h, 0.016, c.accent)
      slat(s, f, 0, -h / 2 + 0.014, 2 * hx, 0.028, 0.018, shade(c.accent, 0.9))
      s.drobne(() => {
        for (const a of [-hx + 0.02, -0.2, 0.2, hx - 0.02])
          for (const b of [-0.08, 0, 0.08]) pane(s, f, a, b, 0.014, 0.014, shade(c.accent, 1.45), 0.018)
      })
      czaszka(s, {...f, o: place(f, 0, 0.012, 0.01)}, 1.28)
    })
    for (const e of [1, -1]) {
      const f = frame([e * hx, y + h / 2, 0], [e, 0, 0])
      for (const a of [-0.17, 0.17]) slat(s, f, a, 0, 0.044, h, 0.014, c.accent)
      // Uchwyt z liny
      s.drobne(() => lina(s, place(f, -0.075, 0.05, 0.02), place(f, 0.075, 0.05, 0.02), 0.05, 0.02, '#d9b06a', 6))
    }
  })
  wieko(s, 1, y + h + 0.004, c)
  wieko(s, -1, y + h + 0.004, c)
  papuga(s, -0.618, y + h + 0.332, 0.02)
  // Mapa z krzyżykiem: peron drugi, tor przy ścianie
  both(side => {
    const f = frame([side * 0.315, y + 0.215, side * 0.226], [0, 0.04, side])
    s.as({gloss: 0}, () => {
      plyta(
        s,
        f,
        [
          [-0.075, -0.09],
          [-0.02, -0.105],
          [0.04, -0.088],
          [0.08, -0.1],
          [0.074, 0.05],
          [0.03, 0.062],
          [-0.03, 0.052],
          [-0.078, 0.064]
        ],
        0.005,
        '#f0dcae',
        {brzeg: '#c9a468'}
      )
      s.drobne(() => {
        for (const [i, [a, b]] of (
          [
            [-0.055, -0.07],
            [-0.03, -0.045],
            [-0.035, -0.012],
            [-0.01, 0.01]
          ] as const
        ).entries())
          pane(s, f, a, b, i % 2 ? 0.018 : 0.008, i % 2 ? 0.006 : 0.016, '#8a5a30', 0.0065)
        write(s, {...f, o: place(f, 0.038, 0.022)}, 'X', 0.036, '#d8322a', {lift: 0.0065, bold: 1.8})
        write(s, {...f, o: place(f, 0.03, -0.05)}, 'TOR 2', 0.022, '#6b4a2c', {lift: 0.0065, bold: 1.3})
      })
    })
  })
  // Kotwica na przodzie, a na tyle beczułka z zapasem oranżady
  const k = frame([l - 0.03, y + 0.16, 0], [0.97, 0.24, 0])
  s.as({gloss: 0.5}, () => {
    beam(s, place(k, 0, -0.13, 0), place(k, 0, 0.1, 0), 0.026, IRON, 4)
    beam(s, place(k, -0.06, 0.065, 0), place(k, 0.06, 0.065, 0), 0.02, IRON, 4)
    both(e => wire(s, [place(k, 0, -0.13), place(k, e * 0.06, -0.115), place(k, e * 0.1, -0.055)], 0.026, IRON, 4))
    s.drobne(() => both(e => beam(s, place(k, e * 0.1, -0.06), place(k, e * 0.075, -0.045), 0.034, IRON, 4)))
    beam(s, place(k, 0, -0.03, -0.01), [0.47, y + 0.06, 0], 0.02, '#8a5a30', 4)
  })
  s.as({gloss: 0.35}, () => {
    s.barrel(-l + 0.085, y + 0.075, -0.09, 0.07, 0.13, '#a8703d', {sides: 9, cap: '#d9a866'})
    s.drobne(() => {
      for (const d of [-0.04, 0.04]) s.barrel(-l + 0.085 + d, y + 0.075, -0.09, 0.0745, 0.016, IRON, {sides: 9})
    })
  })
  return s
}

const KORONA: Skarb = {x: 0, half: 0.44, z: 0.178, dno: 0.3, brzeg: 0.5, owal: true, czub: 0.1, ziarno: 13, monety: 20}

/** Złota korona pełna klejnotów na aksamitnej poduszce, obok nadgryziony gofr i prośba, żeby nie siadać */
function korona(p: Part): Bryla {
  const {c} = p
  const {s, l, y} = podwozie(p, '#3a2420', '#6b3a30')
  const zloto = c.body
  const jasne = shade(zloto, 1.25)
  // Poduszka: wypukła, z lamówką i frędzlami
  const pol: [number, number] = [l - 0.03, 0.232]
  const rog = (q: number): [number, number][] => {
    const [a, b] = [pol[0] * q, pol[1] * q]
    // Rogi wystają jak uszy, a boki są trochę wciągnięte: tak wygląda wypchana poduszka
    return [
      [a, b],
      [a * 0.945, b * 0.55],
      [a * 0.945, -b * 0.55],
      [a, -b],
      [a * 0.84, -b * 0.9],
      [0, -b * 0.97],
      [-a * 0.84, -b * 0.9],
      [-a, -b],
      [-a * 0.945, -b * 0.55],
      [-a * 0.945, b * 0.55],
      [-a, b],
      [-a * 0.84, b * 0.9],
      [0, b * 0.97],
      [a * 0.84, b * 0.9]
    ]
  }
  s.as({gloss: 0.15}, () => {
    const pas = [
      [0.9, 0],
      [1, 0.058],
      [0.95, 0.1],
      [0.84, 0.124]
    ] as const
    const rzedy = pas.map(([q, h]) => rog(q).map(([a, b]): Vec => [a, y + h, b]))
    for (let k = 0; k < 3; k++)
      for (let i = 0; i < 14; i++) {
        const j = (i + 1) % 14
        const kolor = shade(c.accent, [0.8, 1.15, 1.35][k]! * (i % 2 ? 1 : 0.94))
        s.quad(rzedy[k]![i]!, rzedy[k]![j]!, rzedy[k + 1]![j]!, rzedy[k + 1]![i]!, kolor)
      }
    for (let i = 0; i < 14; i++) s.tri(rzedy[3]![i]!, rzedy[3]![(i + 1) % 14]!, [0, y + 0.118, 0], shade(c.accent, 1.45))
  })
  s.as({gloss: 0.5}, () => {
    const szew = rog(1.003).map(([a, b]): Vec => [a, y + 0.058, b])
    wire(s, [...szew, szew[0]!], 0.018, c.body, 4)
    for (const a of [1, -1])
      for (const b of [1, -1]) {
        const o: Vec = [a * (pol[0] - 0.004), y + 0.055, b * (pol[1] - 0.002)]
        s.ico(o[0], o[1], o[2], 0.024, jasne)
        s.cylinder(o[0], y - 0.045, o[2], 0.03, 0.085, zloto, {sides: 7, r2: 0.012})
        s.drobne(() => s.cylinder(o[0], y + 0.018, o[2], 0.02, 0.012, shade(c.accent, 1.3), {sides: 7}))
      }
  })
  // Obręcz: gronostaj, złoto i kamienie
  const [rx, rz] = [0.475, 0.205]
  const dno = y + 0.1
  const n = 20
  const q = (i: number, w: number, h: number): Vec => {
    const a = (i / n) * Math.PI * 2
    return [Math.cos(a) * (rx + w), dno + h, -Math.sin(a) * (rz + w)]
  }
  s.as({gloss: 0.05}, () => {
    obrecz(s, [rx - 0.004, rz - 0.004, dno], 0.062, 0.022, c.roof, {n})
    s.drobne(() => {
      for (let i = 0; i < n; i++) {
        const a = ((i + 0.5) / n) * Math.PI * 2
        const f = frame(
          [Math.cos(a) * (rx + 0.0165), dno + 0.034 + (i % 2) * 0.006, -Math.sin(a) * (rz + 0.0165)],
          [Math.cos(a) / rx, 0.1, -Math.sin(a) / rz]
        )
        flat(
          s,
          f,
          [
            [0, -0.018],
            [0.007, -0.006],
            [0, 0.016],
            [-0.007, -0.006]
          ],
          '#2b2422',
          0.004
        )
      }
    })
  })
  s.as({gloss: 1}, () => {
    for (let i = 0; i < n; i++) {
      // Zęby korony: co piąty wysoki z kulą, między nimi niższe
      const wys = (k: number): number => [0.345, 0.2, 0.275, 0.2][((k % 4) + 4) % 4]!
      const [a, b] = [wys(i), wys(i + 1)]
      const odchyl = (h: number): number => 0.004 + Math.max(0, h - 0.06) * 0.07
      const [p0, p1] = [q(i, 0, 0.05), q(i + 1, 0, 0.05)]
      const [t0, t1] = [q(i, odchyl(a), a), q(i + 1, odchyl(b), b)]
      const [m0, m1] = [q(i, odchyl(0.17), 0.17), q(i + 1, odchyl(0.17), 0.17)]
      const kolor = shade(zloto, [1, 1.1, 0.95, 1.06][i % 4]!)
      s.quad(p0, p1, m1, m0, kolor).quad(m0, m1, t1, t0, shade(kolor, 1.12))
      const w = -0.014
      const [u0, u1] = [q(i, w, 0.02), q(i + 1, w, 0.02)]
      const [v0, v1] = [q(i, odchyl(a) + w * 0.6, a), q(i + 1, odchyl(b) + w * 0.6, b)]
      s.quad(u1, u0, v0, v1, shade(zloto, 0.72))
      s.quad(t0, t1, v1, v0, shade(zloto, 1.5))
      if (i % 2 === 0) {
        const k = t0
        if (i % 4 === 0) {
          s.ico(k[0], k[1] + 0.018, k[2], 0.027, [jasne, '#fff2c0'])
        } else s.drobne(() => s.ico(k[0], k[1] + 0.012, k[2], 0.018, '#ffffff'))
      }
    }
    s.drobne(() => {
      for (let i = 0; i < n; i++) s.quad(q(i, 0.016, 0.158), q(i + 1, 0.016, 0.158), q(i + 1, 0.016, 0.174), q(i, 0.016, 0.174), jasne)
    })
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2
      const o: Vec = [Math.cos(a) * (rx + 0.006), dno + 0.115, -Math.sin(a) * (rz + 0.006)]
      const f = frame(o, [Math.cos(a) / rx, 0.02, -Math.sin(a) / rz])
      if (i % 2 === 0) kamien(s, f, i % 4 ? 0.026 : 0.034, KLEJNOTY[(i / 2) % 4]!, {b: i % 4 ? 1 : 1.1, boki: 6, wys: 0.018})
      else s.drobne(() => gwiazdka(s, f, 0.018, 4, '#ffffff', {lift: 0.005, wglebienie: 0.5}))
    }
    // Dwa pałąki spotykają się pod jabłkiem z krzyżykiem
    palak(s, [-rx - 0.012, dno + 0.3, 0], [rx + 0.012, dno + 0.3, 0], 0.27, 0.017, zloto, {n: 10})
    palak(s, [0, dno + 0.3, -rz - 0.012], [0, dno + 0.3, rz + 0.012], 0.27, 0.017, zloto, {n: 6})
    s.ico(0, dno + 0.592, 0, 0.042, [jasne, zloto])
    s.box(0, dno + 0.625, 0, 0.018, 0.055, 0.018, jasne)
    s.box(0, dno + 0.642, 0, 0.05, 0.016, 0.018, jasne, {bottom: true})
    s.drobne(() => {
      for (const i of [1, 2, 3, 7, 8, 9]) {
        const t = i / 10
        s.ico(-(rx + 0.012) * Math.cos(Math.PI * t), dno + 0.322 + 0.27 * Math.sin(Math.PI * t), 0, 0.014, '#ffffff')
      }
    })
  })
  gofr(s, l - 0.1, y + 0.118, 0.12)
  // Karteczka od królowej
  both(side => {
    const f = frame([-side * (l - 0.135), y + 0.155, side * 0.205], [0, 0.28, side])
    s.as({gloss: 0.1}, () => {
      plyta(
        s,
        f,
        [
          [-0.1, -0.04],
          [0.1, -0.04],
          [0.1, 0.045],
          [-0.1, 0.045]
        ],
        0.006,
        '#fffaf0',
        {brzeg: c.body}
      )
      s.drobne(() => {
        rim(s, {...f, o: place(f, 0, 0.0025, 0.006)}, 0, 0, 0.18, 0.066, 0.006, 0.004, c.body)
        write(s, {...f, o: place(f, 0, 0.021)}, 'NIE', 0.024, '#a3161d', {lift: 0.0075, bold: 1.3})
        write(s, {...f, o: place(f, 0, -0.014)}, 'SIADAĆ', 0.024, '#a3161d', {lift: 0.0075, bold: 1.3})
      })
    })
  })
  return s
}

/** Gofr z bitą śmietaną i truskawką, raz nadgryziony */
function gofr(s: Bryla, x: number, y: number, z: number): void {
  const f = frame([x, y + 0.002, z], [0.1, 1, 0], [0, 0, -1])
  s.as({gloss: 0.1}, () => {
    plyta(
      s,
      f,
      [
        [-0.075, -0.075],
        [0.075, -0.075],
        [0.075, 0.03],
        [0.05, 0.035],
        [0.045, 0.055],
        [0.02, 0.055],
        [0.015, 0.075],
        [-0.075, 0.075]
      ],
      0.026,
      '#dba04e',
      {brzeg: '#b87a30'}
    )
    s.drobne(() => {
      for (const a of [-0.05, -0.017, 0.017, 0.05]) for (const b of [-0.05, -0.017, 0.017]) pane(s, f, a, b, 0.02, 0.02, '#a8682a', 0.0265)
    })
    const o = place(f, -0.015, -0.01, 0.026)
    s.lathe(
      ...o,
      [
        [0.046, 0],
        [0.05, 0.016],
        [0.03, 0.03],
        [0.032, 0.042],
        [0, 0.066]
      ],
      ['#fffaf2', '#ffffff', '#f4ece4', '#ffffff'],
      8
    )
    s.cylinder(o[0] + 0.018, o[1] + 0.05, o[2] + 0.012, 0.02, 0.036, '#e0303a', {sides: 6, r2: 0.006, turn: 0.4})
  })
}

/** Perły rozsypane wzdłuż wagonu od `x`, falą wokół `z` */
const sznur = (ile: number, x: number, y: number, z: number): Vec[] =>
  Array.from({length: ile}, (_, i) => [x + i * 0.032, y + Math.sin(i * 1.1) * 0.006, z + Math.sin(i * 0.9) * 0.04])

/** Szabla wbita w złoto w punkcie (x, y, z) */
function szabla(s: Bryla, x: number, y: number, z: number): void {
  const f = frame([x, y, z], [-0.3, 0, 1], [0.22, 1, 0])
  plyta(
    s,
    f,
    [
      [-0.014, 0],
      [0.014, 0],
      [0.02, 0.12],
      [0.012, 0.2],
      [-0.01, 0.2],
      [-0.004, 0.12]
    ],
    0.008,
    '#dfe6ee'
  )
  s.box(...place(f, 0.001, 0.2, 0.004), 0.075, 0.014, 0.03, '#ffc72e', {bottom: true})
  beam(s, place(f, 0.001, 0.21, 0.004), place(f, -0.006, 0.27, 0.004), 0.02, '#7a2f24', 5)
  s.ico(...place(f, -0.006, 0.275, 0.004), 0.016, '#ffe07a')
}

export const BIZUTERIA: Projekty = {
  'towarowy-baletnica': {
    model: baletnica,
    towar: s =>
      skarbiec(s, SZKATULKA, () => {
        puchar(s, -0.3, SZKATULKA.brzeg - 0.02, -0.07)
        perly(s, sznur(7, -0.25, SZKATULKA.brzeg + 0.004, 0.07), 0.014)
      })
  },
  'towarowy-pirat': {
    model: pirat,
    towar: s =>
      skarbiec(s, KUFER, () => {
        puchar(s, 0.14, KUFER.brzeg + 0.03, -0.03, 1.15)
        szabla(s, -0.12, KUFER.brzeg - 0.03, 0.03)
      })
  },
  'towarowy-korona': {
    model: korona,
    towar: s =>
      skarbiec(s, KORONA, () => {
        kamien(s, frame([0.02, KORONA.brzeg + 0.03, 0], [0.1, 1, 0.1], [1, 0, 0]), 0.085, '#35b8ff', {wys: 0.055})
        perly(s, sznur(6, 0.15, KORONA.brzeg + 0.012, -0.045), 0.015)
        puchar(s, -0.2, KORONA.brzeg + 0.008, 0.02, 0.9)
      })
  }
}
