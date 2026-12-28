import type {CutId, Garment} from '../../../shared/catalog/ubrania.ts'
import {shade} from '../kit.ts'
import {waistSkin} from './anatomy.ts'
import {B} from './bones.ts'
import {hand} from './czlowiek.ts'
import type {Clay, P2, P3} from './clay.ts'
import {ringAt} from './clay.ts'
import {type Cut, dye, type HumanRig, on, radiusAt, shell} from './krawiec.ts'
import {putMark} from './nadruki.ts'
import {strap} from './outfits.ts'

type Facet = Clay['facets'][number]
const {PI, cos, sin} = Math

// --- Szyja ---

/** Kółko dookoła szyi: miejsce i-tego z n kawałków, z przodu niżej o `opad` */
function naSzyi(rig: HumanRig, i: number, n: number, opad: number, grow: number, y = rig.wear.high): P3 {
  const a = (i / n) * PI * 2
  const przod = Math.max(0, cos(a)) ** 1.6
  return on(rig, y + 0.2 - przod * opad, a * (1 - przod * (opad > 3 ? 0.5 : 0)), grow)
}

/** Sznur na szyi, który z przodu zwisa o `opad`: punkty co `krok`, licząc po sznurze */
function sznur(rig: HumanRig, opad: number, grow: number, krok: number): P3[] {
  const y = rig.wear.high + 0.2
  const polowa: P3[] = []
  for (let i = 0; i <= 24; i++) polowa.push(on(rig, y, PI - (i / 24) * (PI - 0.95), grow))
  for (let i = 1; i <= 24; i++) polowa.push(on(rig, y - opad * (1 - (1 - i / 24) ** 1.35), 0.95 * (1 - i / 24), grow))
  const caly = [...polowa, ...polowa.toReversed().map(([x, py, z]): P3 => [-x, py, z])]
  const out: P3[] = [caly[0]!]
  let droga = 0
  for (let i = 1; i < caly.length; i++) {
    const [a, b] = [caly[i - 1]!, caly[i]!]
    droga += Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])
    if (droga < krok) continue
    out.push(b)
    droga -= krok
  }
  return out
}

/** Koniec szalika albo krawat: płat zwisający po ciele od `y` w dół */
function zwis(rig: HumanRig, a: number, y: number, dl: number, szer: number, kolory: readonly string[], grow = 1.1): Facet[] {
  const {c} = rig
  const n = kolory.length
  return c.part(() => {
    c.bone(waistSkin(c))
    for (let i = 0; i < n; i++) {
      const [y0, y1] = [y - (dl * i) / n, y - (dl * (i + 1)) / n]
      const [p, q] = [on(rig, y0, a, grow), on(rig, y1, a, grow)]
      const w = [szer, szer]
      const kolor = kolory[i]!
      const [bok, przod] = [cos(a), sin(a)]
      const rog = (r: P3, s: number, out: number, szeroko: number): P3 => [
        r[0] + s * szeroko * bok + przod * out,
        r[1],
        r[2] - s * szeroko * przod + bok * out
      ]
      c.quad(rog(q, -1, 0.7, w[1]!), rog(q, 1, 0.7, w[1]!), rog(p, 1, 0.7, w[0]!), rog(p, -1, 0.7, w[0]!), kolor)
      c.quad(rog(q, 1, 0.7, w[1]!), rog(q, 1, -0.2, w[1]!), rog(p, 1, -0.2, w[0]!), rog(p, 1, 0.7, w[0]!), shade(kolor, 0.85))
      c.quad(rog(q, -1, -0.2, w[1]!), rog(q, -1, 0.7, w[1]!), rog(p, -1, 0.7, w[0]!), rog(p, -1, -0.2, w[0]!), shade(kolor, 0.85))
      if (i === n - 1)
        c.quad(rog(q, -1, -0.2, w[1]!), rog(q, 1, -0.2, w[1]!), rog(q, 1, 0.7, w[1]!), rog(q, -1, 0.7, w[1]!), shade(kolor, 0.8))
    }
  })
}

/** Gruby zwój dookoła szyi */
function zwoj(rig: HumanRig, y: number, gruby: number, grow: number, kolor: (i: number) => string, n = 12): void {
  const {c} = rig
  const r = ringAt(rig.torso, rig.wear.high)
  const p = (i: number, k: number): P3 => {
    const [a, b] = [((i + 0.5) / n) * PI * 2, (k / 6) * PI * 2]
    const out = grow + cos(b) * gruby
    return [sin(a) * (r.x + out), y + sin(b) * gruby * 0.9 - cos(a) * 0.7, (r.z ?? 0) + cos(a) * ((cos(a) > 0 ? r.f : r.b) + out)]
  }
  c.bone(B.CHEST)
  for (let i = 0; i < n; i++) for (let k = 0; k < 6; k++) c.quad(p(i, k), p(i + 1, k), p(i + 1, k + 1), p(i, k + 1), kolor(i))
}

/** Medal ze znakiem; łańcuch sam w sobie nic nie mówi */
function medal(rig: HumanRig, g: Garment, y: number, r: number): void {
  const {c} = rig
  const at = on(rig, y, 0, 1.2)
  const made = c.part(() =>
    c.bone(B.CHEST).as({gloss: 0.95}, () => {
      c.disc(at, [0, 0.04, 1], r, 0.6, dye(g), {sides: 12, bevel: 0.35})
      c.disc([at[0], at[1], at[2] + 0.5], [0, 0.04, 1], r * 0.8, 0.2, shade(dye(g), 1.15), {sides: 12, bevel: 0.1})
    })
  )
  putMark(c, made, {...g, print: g.print ?? 'znak'}, {x: 0, y, w: r * 0.66, h: r * 0.66}, 'przod', shade(dye(g), 1.15))
}

const SZYJA: Partial<Record<CutId, Cut>> = {
  szalik: {
    covers: ['szyja'],
    make: (rig, g) => {
      const {c, wear, pivot} = rig
      const [kolor, drugi] = [dye(g), dye(g, 1)]
      const wielki = (g.warm ?? 0) >= 0.55
      const paski = g.print?.includes('paski')
      const co = (i: number): string => (paski && (i >> 1) % 2 ? drugi : i % 2 ? kolor : shade(kolor, 0.94))
      zwoj(rig, wear.high + 0.6, wielki ? 2.3 : 1.6, wielki ? 1.6 : 1.1, co)
      zwoj(rig, wear.high + (wielki ? 3.4 : 2.6), wielki ? 1.9 : 1.3, wielki ? 1.3 : 0.7, i => co(i + 1))
      const dl = Math.min(11, (wear.high - wear.low) * 0.62) * (wielki ? 1.15 : 1)
      const n = paski ? 6 : 3
      zwis(
        rig,
        0.42,
        wear.high - 0.6,
        dl,
        wielki ? 2.1 : 1.6,
        Array.from({length: n}, (_, i) => (paski && i % 2 ? drugi : kolor))
      )
      for (let i = -2; i <= 2; i++) {
        const p = on(rig, wear.high - 0.6 - dl, 0.42, 1.3)
        c.bone(waistSkin(c)).slab([p[0] + i * 0.62, p[1] - 0.8, p[2]], [0.34, 1.7, 0.3], i % 2 ? drugi : kolor, {r: 0.08})
      }
      // Drugi koniec łopocze na plecach
      const [, py, pz] = pivot[B.CAPE1]!
      const [y0, z0] = [py - 0.5, pz - 0.9]
      pivot[B.CAPE1] = [-3, y0, z0]
      pivot[B.CAPE2] = [-3, y0 - 6, z0 - 0.6]
      for (let i = 0; i < 6; i++) {
        c.bone(i < 3 ? B.CAPE1 : B.CAPE2).slab(
          [-3, y0 - 1 - i * 2, z0 - 0.1 - i * 0.2],
          [wielki ? 4 : 3.2, 2.1, 0.8],
          paski && i % 2 ? drugi : kolor,
          {
            r: 0.2
          }
        )
      }
    },
    flaps: true
  },
  komin: {
    covers: ['szyja'],
    make: (rig, g) => {
      const {wear} = rig
      for (const [i, y] of [0.4, 2.6, 4.6].entries())
        zwoj(rig, wear.high + y, 1.6 - i * 0.15, 1.1 - i * 0.35, k => ((k + i) % 2 ? dye(g) : shade(dye(g), 0.93)))
    }
  },
  apaszka: {
    covers: ['szyja'],
    make: (rig, g) => {
      const {c, wear} = rig
      zwoj(rig, wear.high + 1.4, 1.1, 0.7, i => (i % 2 ? dye(g) : shade(dye(g), 0.94)))
      const y = wear.high - 0.2
      const p = (a: number, dy: number): P3 => on(rig, y - dy, a, 1.25)
      c.bone(B.CHEST)
        .quad(p(-0.45, 5), p(0, 7.4), p(0, 0), p(-0.9, 0.4), dye(g))
        .quad(p(0, 7.4), p(0.45, 5), p(0.9, 0.4), p(0, 0), shade(dye(g), 0.95))
      c.stripe([p(-0.9, 0.8), p(-0.45, 5.3), p(0, 7.7), p(0.45, 5.3), p(0.9, 0.8)], 0.42, dye(g, 1))
      const at = on(rig, y + 0.6, 0, 2.2)
      c.ball(at, [1.3, 1, 0.9], dye(g, 2), {sides: 6, rings: 4})
    }
  },
  krawat: {
    covers: [],
    make: (rig, g) => {
      const {c, wear} = rig
      const y = wear.high - 0.4
      const dl = Math.min(13, wear.high - wear.waist + 0.5)
      shell(rig, y - 0.3, y + 0.9, 0.9, shade(dye(g), 0.9), {steps: 1})
      const wezel = on(rig, y - 0.6, 0, 1.5)
      c.bone(B.CHEST).slab(wezel, [2.2, 2, 1.2], dye(g), {r: 0.4, taper: 1.35})
      const obrys = (t: number): number => 0.75 + t * 1.15
      c.bone(waistSkin(c))
      const n = 5
      for (let i = 0; i < n; i++) {
        const [t0, t1] = [i / n, (i + 1) / n]
        const [p, q] = [on(rig, y - 1.4 - dl * t0 * 0.82, 0, 1.25), on(rig, y - 1.4 - dl * t1 * 0.82, 0, 1.25)]
        const [w0, w1] = [obrys(t0), obrys(t1)]
        const kolor = g.print?.includes('skos') && i % 2 ? dye(g, 1) : i % 2 ? dye(g) : shade(dye(g), 1.05)
        c.quad([-w1, q[1], q[2] + 0.4], [w1, q[1], q[2] + 0.4], [w0, p[1], p[2] + 0.4], [-w0, p[1], p[2] + 0.4], kolor)
        c.pair(() =>
          c.quad([w1, q[1], q[2] + 0.4], [w1, q[1], q[2] - 0.5], [w0, p[1], p[2] - 0.5], [w0, p[1], p[2] + 0.4], shade(kolor, 0.8))
        )
      }
      const [koniec, szpic] = [on(rig, y - 1.4 - dl * 0.82, 0, 1.65), on(rig, y - 1.4 - dl, 0, 1.6)]
      c.tri([-obrys(1), koniec[1], koniec[2]], szpic, [obrys(1), koniec[1], koniec[2]], dye(g))
      if (!g.print) c.as({gloss: 0.8}, () => c.slab(on(rig, y - dl * 0.45, 0, 1.9), [2.8, 0.45, 0.3], dye(g, 2), {r: 0.1}))
    }
  },
  muszka: {
    covers: [],
    make: (rig, g) => {
      const {c, wear} = rig
      const y = wear.high + 0.2
      shell(rig, y - 0.6, y + 0.6, 0.7, shade(dye(g), 0.85), {steps: 1})
      const [, , z] = on(rig, y - 0.4, 0, 1.9)
      c.pair(() => {
        c.bone(B.CHEST).limb(
          [
            {p: [0.4, y - 0.4, z], r: [0.8, 0.7]},
            {p: [2.6, y - 0.2, z + 0.1], r: [1.7, 0.7]},
            {p: [4.4, y, z - 0.4], r: [2, 0.5]}
          ],
          [dye(g), shade(dye(g), 1.08)],
          {sides: 6, up: [0, 0, 1]}
        )
      })
      c.bone(B.CHEST).slab([0, y - 0.4, z + 0.3], [1.5, 1.9, 1.3], dye(g, 1), {r: 0.4})
    }
  },
  lancuch: {
    covers: [],
    make: (rig, g) => {
      const {c, wear} = rig
      const opad = Math.min(9, (wear.high - wear.waist) * 0.75)
      c.bone(B.CHEST).as({gloss: 0.95}, () => {
        for (const [i, p] of sznur(rig, opad, 1, 1.35).entries())
          c.ball(p, i % 2 ? [0.95, 0.7, 0.8] : [0.7, 0.95, 0.8], i % 2 ? dye(g) : dye(g, 1), {sides: 5, rings: 3})
      })
      medal(rig, g, wear.high - opad - 2, 3.1)
    }
  },
  korale: {
    covers: [],
    make: (rig, g) => {
      const {c} = rig
      c.bone(B.CHEST).as({gloss: 0.85}, () => {
        for (const [rzad, opad] of [2.4, 6].entries())
          for (const [i, p] of sznur(rig, opad, 0.8, 2).entries())
            c.ball(p, [1.05, 1.05, 1.05], [dye(g), dye(g, 1), dye(g, 2)][(i + rzad) % (i % 5 ? 2 : 3)]!, {sides: 6, rings: 3})
      })
    }
  },
  boa: {
    covers: ['szyja'],
    make: (rig, g) => {
      const {c, wear} = rig
      const kolor = (i: number): string => (i % 3 ? (i % 3 === 1 ? dye(g) : shade(dye(g), 1.08)) : dye(g, 1))
      const n = 13
      for (let i = 0; i < n; i++)
        c.bone(B.CHEST).ball(naSzyi(rig, i, n, 0.8, 1.4, wear.high + 0.6), [2.1, 2, 2.1], kolor(i), {sides: 6, rings: 4})
      const dl = (wear.high - wear.low) * 0.8
      for (const s of [1, -1])
        for (let i = 0; i < 6; i++)
          c.bone(waistSkin(c)).ball(on(rig, wear.high - 1.2 - (dl * i) / 6, 0.52 * s, 1.4), [1.9, 1.8, 1.6], kolor(i + (s > 0 ? 0 : 1)), {
            sides: 6,
            rings: 4
          })
    }
  }
}

// --- Ręce ---

/** Obręcz na lewym nadgarstku */
function obrecz(rig: HumanRig, y: number, h: number, grow: number, kolor: string): void {
  const {c, hand: dlon} = rig
  const [x, , z] = dlon.at
  const r = radiusAt(rig.arms, y) + grow
  c.bone(B.HAND_L).limb(
    [
      {p: [x, y - h / 2, z], r},
      {p: [x, y + h / 2, z], r}
    ],
    kolor,
    {sides: 8, up: [0, 0, 1]}
  )
}

const RECE: Partial<Record<CutId, Cut>> = {
  rekawiczki: {
    covers: ['dlon'],
    make: (rig, g) => {
      const {c, wrist} = rig
      hand(rig, dye(g), 0.2)
      const r = radiusAt(rig.arms, wrist) + 0.5
      const [x, , z] = rig.hand.at
      c.pair(() => {
        c.bone(B.HAND_L).limb(
          [
            {p: [x, wrist - 0.9, z], r: r * 0.94},
            {p: [x, wrist + 1.5, z], r: r + 0.35},
            {p: [x, wrist + 2.1, z], r: r + 0.4}
          ],
          [dye(g), dye(g, 1), dye(g, 1)],
          {sides: 8, up: [0, 0, 1]}
        )
        c.slab([x + 0.95 * rig.hand.size + 0.25, wrist - 1.7, z], [0.3, 1.2, 1.4], dye(g, 2), {r: 0.12})
      })
    }
  },
  boks: {
    covers: ['dlon'],
    make: (rig, g) => {
      const {c, wrist, hand: dlon} = rig
      const [x, , z] = dlon.at
      const s = dlon.size
      const made = c.part(() =>
        c.pair(() => {
          c.bone(B.HAND_L).as({gloss: 0.55}, () => {
            c.ball([x, wrist - 3.1 * s, z + 0.5], [2.6 * s, 3 * s, 3.1 * s], dye(g), {sides: 9, rings: 6, pow: 2.3})
            c.ball([x - 0.5, wrist - 2.4 * s, z + 3 * s], [1.2 * s, 1.9 * s, 1.1 * s], shade(dye(g), 1.08), {sides: 6, rings: 4})
          })
          const r = radiusAt(rig.arms, wrist) + 0.8
          c.limb(
            [
              {p: [x, wrist - 0.8, z], r},
              {p: [x, wrist + 1.8, z], r: r + 0.15}
            ],
            dye(g, 1),
            {sides: 8, up: [0, 0, 1]}
          )
        })
      )
      // Znak na grzbiecie rękawicy, z zewnątrz
      for (const strona of [1, -1])
        putMark(
          c,
          made.filter(f => f.p[0][0] * strona > x),
          {...g, print: 'znak'},
          {x: -strona * (z + 0.4), y: wrist - 3 * s, w: 1.5 * s, h: 1.5 * s},
          'bok'
        )
    }
  },
  zegarek: {
    covers: [],
    make: (rig, g) => {
      const {c, wrist, hand: dlon} = rig
      const [x, , z] = dlon.at
      const y = wrist + 0.7
      obrecz(rig, y, 1.1, 0.42, dye(g))
      const at: P3 = [x + radiusAt(rig.arms, y) + 0.5, y, z]
      c.as({gloss: 0.95}, () => {
        c.disc(at, [1, 0, 0], 1.65, 0.5, dye(g, 2), {sides: 10, bevel: 0.25})
        c.disc([at[0] + 0.42, y, z], [1, 0, 0], 1.25, 0.16, dye(g, 1), {sides: 10, bevel: 0.05})
      })
      c.slab([at[0] + 0.62, y + 0.35, z], [0.1, 0.9, 0.22], '#26232e', {r: 0.03})
      c.slab([at[0] + 0.62, y, z - 0.35], [0.1, 0.22, 0.8], '#26232e', {r: 0.03})
    }
  },
  bransoleta: {
    covers: [],
    make: (rig, g) => {
      const {c, wrist, hand: dlon} = rig
      const [x, , z] = dlon.at
      c.as({gloss: 0.85}, () => {
        for (let i = 0; i < 3; i++) obrecz(rig, wrist + 0.35 + i * 0.85, 0.6, 0.38 + (i % 2) * 0.12, [dye(g), dye(g, 1), dye(g, 2)][i]!)
        const r = radiusAt(rig.arms, wrist + 1.2) + 0.7
        for (let i = 0; i < 5; i++) {
          const a = i * 1.26
          c.bone(B.HAND_L).ball(
            [x + sin(a) * r, wrist + 0.35 + (i % 3) * 0.7, z + cos(a) * r],
            [0.42, 0.42, 0.42],
            dye(g, (i % 3) as 0 | 1 | 2),
            {
              sides: 5,
              rings: 3
            }
          )
        }
      })
    }
  }
}

// --- Plecy i to, co się nosi w ręku ---

/** Rzecz w lewej dłoni: rączka siedzi w palcach, a reszta wisi pod spodem i kołysze się z ręką */
function wRece(rig: HumanRig, rysuj: (c: Clay, at: P3) => void): Facet[] {
  const {c, hold} = rig
  return c.part(() => {
    c.bone(B.HAND_L)
    rysuj(c, [hold[0] + 0.4, hold[1] - 0.6, hold[2] - 0.8])
  })
}
const raczka = (c: Clay, at: P3, szer: number, wys: number, kolor: string, r = 0.35): void => {
  c.limb(
    [
      [0, -wys, -szer],
      [0, -wys * 0.25, -szer * 0.8],
      [0, 0, 0],
      [0, -wys * 0.25, szer * 0.8],
      [0, -wys, szer]
    ].map(p => ({p: [at[0] + p[0]!, at[1] + p[1]!, at[2] + p[2]!] as P3, r})),
    kolor,
    {sides: 5}
  )
}
/** Znak z obu stron torby wiszącej bokiem do idącego */
const znakNaTorbie = (c: Clay, made: readonly Facet[], g: Garment, z: number, y: number, r: number): void => {
  for (const s of [1, -1])
    putMark(
      c,
      made.filter(({p: [a, b, d]}) => ((b[1] - a[1]) * (d[2] - a[2]) - (b[2] - a[2]) * (d[1] - a[1])) * s > 0),
      g,
      {x: -s * z, y, w: r, h: r},
      'bok'
    )
}

const PLECY: Partial<Record<CutId, Cut>> = {
  reklamowka: {
    covers: [],
    make: (rig, g) => {
      let [y, z] = [0, 0]
      const h = Math.min(7.6, rig.hold[1] - 2.6)
      const made = wRece(rig, (c, at) => {
        ;[y, z] = [at[1] - 2.2 - h / 2, at[2]]
        for (const dx of [-0.9, 0.9]) raczka(c, [at[0] + dx, at[1], at[2]], 1.7, 2.6, shade(dye(g), 0.92), 0.28)
        const torba = c.part(() => c.slab([at[0], y, z], [3, h, 6.8], dye(g), {r: 0.5, taper: 0.86}))
        // Folia nie trzyma kształtu: dół się wypycha
        c.warp(torba, p => [p[0] + (p[0] - at[0]) * Math.max(0, (y - p[1]) / h) * 0.6, p[1], p[2]])
      })
      znakNaTorbie(rig.c, made, g, z, y - 0.3, 2.4)
    }
  },
  torebka: {
    covers: [],
    make: (rig, g) => {
      let [y, z] = [0, 0]
      const made = wRece(rig, (c, at) => {
        ;[y, z] = [at[1] - 5.2, at[2]]
        raczka(c, at, 2, 2.8, dye(g, 1), 0.42)
        c.as({gloss: 0.35}, () => {
          c.slab([at[0], y, z], [2.8, 5.2, 7], dye(g), {r: 0.7, taper: 0.8})
          c.slab([at[0], y + 2, z], [3.1, 1.4, 6], shade(dye(g), 0.86), {r: 0.4})
        })
        c.as({gloss: 0.95}, () => {
          for (const dx of [1.62, -1.62]) c.slab([at[0] + dx, y + 1.5, z], [0.4, 0.9, 1.3], dye(g, 2), {r: 0.15})
          for (const dz of [-2, 2]) c.ball([at[0], y + 2.8, z + dz], [0.6, 0.5, 0.5], dye(g, 2), {sides: 5, rings: 3})
        })
      })
      znakNaTorbie(rig.c, made, g, z, y - 0.8, 1.7)
    }
  },
  walizka: {
    covers: [],
    make: (rig, g) => {
      let [y, z] = [0, 0]
      const h = Math.min(7, rig.hold[1] - 2.4)
      const made = wRece(rig, (c, at) => {
        ;[y, z] = [at[1] - 1.6 - h / 2, at[2]]
        // Walizka bez rączki też jakoś musi jechać: trzyma się ją za sznurek
        raczka(c, at, 1.6, 1.8, dye(g, 1), 0.4)
        c.slab([at[0] + 0.5, y, z], [3.6, h, 9.6], dye(g), {r: 0.8})
        for (const dz of [-2.8, 2.8]) c.slab([at[0] + 0.5, y, z + dz], [3.9, h + 0.3, 1], dye(g, 1), {r: 0.2})
        c.as({gloss: 0.9}, () => {
          for (const dy of [-1, 1])
            for (const dz of [-1, 1]) c.ball([at[0] + 0.5, y + dy * h * 0.46, z + dz * 4.4], [2, 0.8, 0.8], dye(g, 2), {sides: 5, rings: 3})
        })
      })
      znakNaTorbie(rig.c, made, g, z, y, 1.9)
    }
  },
  kosz: {
    covers: [],
    make: (rig, g) => {
      wRece(rig, (c, at) => {
        const y = at[1] - 4.6
        raczka(c, at, 3, 3.6, dye(g, 1), 0.4)
        const krag = (dy: number, r: number): {y: number; x: number; f: number; b: number; z: number; pow: number} => ({
          y: y + dy,
          x: r * 0.8,
          f: r,
          b: r,
          z: at[2],
          pow: 2
        })
        const made = c.part(() =>
          c.stack([krag(-2.4, 2.4), krag(-1, 3.1), krag(0.4, 3.4), krag(1, 3.7), krag(1.4, 3.6)], 10, [
            dye(g),
            shade(dye(g), 0.85),
            dye(g),
            dye(g, 1)
          ])
        )
        c.move(made, [at[0], 0, 0])
        for (const [dx, dz, r] of [
          [0.4, 1.4, 1.5],
          [-0.8, -1, 1.7],
          [1.1, -0.9, 1.2]
        ] as const) {
          c.ball([at[0] + dx, y + 2, at[2] + dz], [r, r * 0.7, r], dye(g, 2), {sides: 7, rings: 4})
          c.ball([at[0] + dx, y + 1.3, at[2] + dz], [r * 0.45, 0.9, r * 0.45], '#f3ead2', {sides: 5, rings: 3})
        }
      })
    }
  },
  nerka: {
    covers: [],
    make: (rig, g) => {
      const {c, wear} = rig
      const y = wear.waist - 0.6
      shell(rig, y - 0.6, y + 0.6, 1.1, shade(dye(g), 0.8), {steps: 1})
      const [, , z] = on(rig, y - 0.6, 0, 1.9)
      const made = c.part(() => {
        c.bone(waistSkin(c)).slab([0.6, y - 0.8, z], [8.4, 4, 2.6], dye(g), {r: 1.1})
        c.slab([0.6, y - 1.3, z + 1.2], [6, 2.4, 0.9], shade(dye(g), 1.1), {r: 0.5})
        c.as({gloss: 0.8}, () => c.slab([0.6, y + 0.5, z + 1.35], [6.2, 0.35, 0.3], dye(g, 2), {r: 0.1}))
      })
      putMark(c, made, g, {x: 0.6, y: y - 1.2, w: 2.4, h: 1.3})
    }
  },
  plecak: {
    covers: [],
    make: (rig, g) => {
      const {c, wear} = rig
      const {waist, high} = wear
      const y = (waist + high) / 2 + 0.6
      const [, , z] = on(rig, y, PI, 0.6)
      const h = high - waist - 0.4
      const made = c.part(() => {
        c.bone(B.CHEST).slab([0, y, z - 2.4], [10, h, 5], dye(g), {r: 1.5, taper: 0.86})
        c.slab([0, y - h * 0.16, z - 5.2], [7.6, h * 0.5, 2], dye(g, 1), {r: 0.8})
        c.slab([0, y + h * 0.42, z - 2.8], [9, 1.6, 5.4], shade(dye(g), 0.86), {r: 0.7})
        c.pair(() => {
          c.bone(B.CHEST).slab([5.4, y - h * 0.2, z - 2.2], [1.8, h * 0.45, 3.4], shade(dye(g), 0.9), {r: 0.6})
          strap(
            rig,
            [
              [waist + 1.4, 2.4],
              [y, 2.1],
              [high - 0.4, 2],
              [high + 0.5, 1.4],
              [high - 1.4, 0.78],
              [y, 0.86],
              [waist + 1.6, 1.4]
            ],
            0.95,
            dye(g, 2),
            1
          )
        })
        c.bone(B.CHEST).limb(
          [
            {p: [-1.4, y + h * 0.5, z - 1.4], r: 0.35},
            {p: [0, y + h * 0.5 + 1.4, z - 1.6], r: 0.35},
            {p: [1.4, y + h * 0.5, z - 1.4], r: 0.35}
          ],
          dye(g, 2),
          {sides: 5}
        )
      })
      putMark(c, made, g, {x: 0, y: y - h * 0.15, w: 2.9, h: h * 0.2}, 'tyl', dye(g, 1))
    }
  },
  skrzydla: {
    covers: [],
    make: (rig, g) => {
      const {c, wear, pivot} = rig
      const y = wear.high - 3
      const [, , z] = on(rig, y, PI, 0.4)
      pivot[B.CAPE1] = pivot[B.CAPE2] = [0, y, z]
      const pioro = (dl: number, szer: number): P2[] => [
        [-szer * 0.5, 0],
        [szer * 0.5, 0],
        [szer, dl * 0.6],
        [0, dl],
        [-szer * 0.8, dl * 0.5]
      ]
      const husarz = g.price > 5000
      const nietoperz = g.brand === 'toperz'
      c.pair(() => {
        c.bone(B.CAPE1)
        if (husarz) {
          // Rama nad głową, a w niej rząd piór
          const luk = Array.from({length: 7}, (_, i): P3 => {
            const t = i / 6
            return [3 + sin(t * 1.9) * 3.4, y - 4 + t * 26, z - 1.4 - t * t * 5]
          })
          c.limb(
            luk.map(p => ({p, r: 0.6})),
            dye(g, 2),
            {sides: 5}
          )
          for (let i = 0; i < 12; i++) {
            const [a, b] = [luk[i >> 1]!, luk[(i >> 1) + 1]!]
            const p: P3 = i % 2 ? [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2] : a
            c.plate(pioro(9.5, 1.5), p, [0.25, 0.9, 0.35], [0.32, 0.3, -0.9], 0.4, i % 2 ? dye(g) : dye(g, 1))
          }
          return
        }
        if (nietoperz) {
          const kosc = (a: number, dl: number): P2 => [cos(a) * dl, sin(a) * dl]
          const obrys: P2[] = [
            [0.5, 0],
            kosc(1.05, 13),
            kosc(0.75, 23),
            kosc(0.3, 15),
            kosc(0.02, 21),
            kosc(-0.4, 12),
            kosc(-0.75, 14),
            [0.5, -3]
          ]
          c.plate(obrys, [1.6, y, z - 1], [0.9, 0.1, -0.42], [0, 1, 0], 0.5, dye(g))
          for (const p of [obrys[2]!, obrys[4]!, obrys[6]!])
            c.limb(
              [
                {p: [1.8, y, z - 1.4], r: 0.5},
                {p: [1.6 + p[0] * 0.9, y + p[1] + p[0] * 0.1, z - 1.2 - p[0] * 0.42], r: 0.25}
              ],
              dye(g, 1),
              {sides: 4}
            )
          return
        }
        for (let i = 0; i < 7; i++) {
          const a = 1.25 - i * 0.34
          const dl = 19 - Math.abs(i - 2) * 2.2
          c.plate(
            pioro(dl, 2.5),
            [1.8 + i * 0.12, y + 1 - i * 0.7, z - 0.8 - i * 0.12],
            [sin(a), -cos(a), 0.1],
            [cos(a), sin(a), -0.34],
            0.5,
            i % 2 ? dye(g) : shade(dye(g), 0.94)
          )
        }
        c.ball([2.2, y - 0.4, z - 1], [2, 2.8, 1.2], dye(g, 1), {sides: 7, rings: 4})
      })
    },
    flaps: true
  },
  gitara: {
    covers: [],
    make: (rig, g) => {
      const {c, wear} = rig
      const y = (wear.waist + wear.high) / 2 - 1
      const [, , z] = on(rig, y, PI, 1)
      const drewno = dye(g)
      const made = c.part(() => {
        c.bone(B.CHEST)
        c.disc([0, -4.6, 0], [0, 0, -1], [5.4, 4.8], 1.2, drewno, {sides: 12, bevel: 0.4, edge: dye(g, 1)})
        c.disc([0, 1.6, 0], [0, 0, -1], [4.1, 3.8], 1.2, drewno, {sides: 11, bevel: 0.4, edge: dye(g, 1)})
        c.disc([0, -1.6, -1.15], [0, 0, -1], 1.7, 0.2, '#2b211c', {sides: 10})
        c.slab([0, 11, -0.6], [1.5, 15, 1], dye(g, 1), {r: 0.2})
        c.slab([0, 19.4, -0.6], [2.4, 3.2, 0.9], shade(dye(g, 1), 0.8), {r: 0.3})
        for (const x of [-0.45, 0, 0.45]) c.slab([x, 7, -1.35], [0.12, 24, 0.1], dye(g, 2), {r: 0.02})
        c.slab([0, -6.4, -1.5], [3.2, 0.7, 0.5], '#2b211c', {r: 0.1})
      })
      c.move(made, [0.6, y - 1, z - 1.6], [0, 0, -0.62])
      strap(
        rig,
        [
          [wear.high - 1, 2.5],
          [wear.high + 0.5, 1.5],
          [wear.high - 3, 0.6],
          [y, -0.2],
          [wear.waist + 0.6, -1.1],
          [wear.waist, -2.2]
        ],
        0.85,
        dye(g, 1),
        1.1
      )
    }
  }
}

export const DROBIAZGI: Readonly<Partial<Record<CutId, Cut>>> = {...SZYJA, ...RECE, ...PLECY}
