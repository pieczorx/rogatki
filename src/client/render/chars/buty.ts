import {type CutId, type Garment, garment} from '../../../shared/catalog/ubrania.ts'
import {shade} from '../kit.ts'
import {B} from './bones.ts'
import type {Clay, P3} from './clay.ts'
import {type Cut, dye, type HumanRig, radiusAt} from './krawiec.ts'
import {putMark} from './nadruki.ts'

type Facet = Clay['facets'][number]

interface ShoePlan {
  color: string
  sole: string
  trim?: string
  laces?: string
  /** Podnosi cholewkę nad kostkę */
  high?: number
  /** Grubość podeszwy */
  thick?: number
  /** Nosek z gumy albo ze stali */
  toe?: string
  gloss?: number
}

/** Zwykły but: podeszwa, cholewka z noskiem i język */
export function shoe(rig: HumanRig, o: ShoePlan): void {
  const {c, foot, ankle} = rig
  const [x, , z] = foot.at
  const [w, h, l] = foot.size
  const top = ankle + (o.high ?? 0.5)
  const trim = o.trim ?? shade(o.color, 0.85)
  const thick = o.thick ?? 1.05
  c.as({gloss: o.gloss ?? 0}, () =>
    c.pair(() => {
      c.bone(B.FOOT_L).slab([x, thick / 2, z + l * 0.42], [w * 2.1, thick, l * 2.12], o.sole, {r: 0.6})
      const made = c.part(() =>
        c.limb(
          [
            {p: [x, h * 0.5, z - l * 0.56], r: [w * 0.78, h * 0.4]},
            {p: [x, h * 0.72, z - l * 0.1], r: [w * 0.96, h * 0.62]},
            {p: [x, h * 0.58, z + l * 0.62], r: [w * 1.02, h * 0.5]},
            {p: [x, h * 0.42, z + l * 1.28], r: [w * 0.84, h * 0.34]}
          ],
          [trim, o.color, o.toe ?? trim],
          {sides: 8, up: [0, 1, 0]}
        )
      )
      c.warp(made, (p): P3 => [p[0], Math.max(thick * 0.7, p[1]), p[2]])
      const shaft = [
        {p: [x, h * 0.6, z - 0.1] as P3, r: [w * 0.86, w * 0.92] as const},
        {p: [x, top, z - 0.1] as P3, r: [w * 0.92, w * 0.96] as const}
      ]
      c.limb(shaft, o.high ? o.color : trim, {sides: 8, up: [0, 0, 1]})
      const laces = o.laces
      if (laces)
        for (const t of [0.24, 0.46, 0.68])
          c.slab([x, h * (1.3 - t * 0.5), z + l * t], [w * 1.1, 0.3, 0.55], laces, {r: 0.1, turn: [0.35, 0, 0]})
    })
  )
}

/** Podeszwa, która wystaje spod bosej stopy */
function podeszwa(rig: HumanRig, kolor: string, gruba = 0.95, spod = shade(kolor, 0.8)): void {
  const {c, foot} = rig
  const [x, , z] = foot.at
  const [w, , l] = foot.size
  c.bone(B.FOOT_L)
    .slab([x, gruba * 0.66, z + l * 0.42], [w * 2.12, gruba * 0.68, l * 2.16], kolor, {r: 0.5})
    .slab([x, gruba * 0.18, z + l * 0.42], [w * 2.02, gruba * 0.36, l * 2.06], spod, {r: 0.4})
}

/** Pasek w poprzek stopy, od podeszwy do podeszwy */
function pasek(rig: HumanRig, z0: number, szeroki: number, kolor: string, o: {wys?: number; gruby?: number; z1?: number} = {}): void {
  const {c, foot} = rig
  const [x, , z] = foot.at
  const [w, h, l] = foot.size
  const y = h * (o.wys ?? 1.22)
  const [a, b] = [z + l * z0, z + l * (o.z1 ?? z0)]
  const r = [o.gruby ?? 0.34, l * szeroki] as const
  c.bone(B.FOOT_L).limb(
    [
      {p: [x - w * 1.02, 0.7, b], r},
      {p: [x - w * 0.8, y * 0.72, (a + b) / 2], r},
      {p: [x, y, a], r},
      {p: [x + w * 0.8, y * 0.72, (a + b) / 2], r},
      {p: [x + w * 1.02, 0.7, b], r}
    ],
    kolor,
    {sides: 6, up: [0, 0, 1]}
  )
}

const DLUGIE = new Set<CutId>([
  'jeansy',
  'dres',
  'bojowki',
  'eleganckie',
  'dzwony',
  'leginsy',
  'kombinezon',
  'ogrodniczki',
  'pizama',
  'kostium'
])
/** Skarpeta chowa się pod długą nogawką, a pod szortami sięga pół łydki */
const dlugaNogawka = (rig: HumanRig): boolean => {
  const {nogi, calosc} = rig.look.wear
  return [nogi, calosc].some(id => DLUGIE.has(garment(id)?.cut ?? 'skora')) || rig.hides('nogawka-dol')
}

function skarpeta(rig: HumanRig, kolor: string, sciagacz: string, wysoko = 0.62): void {
  const {c, foot, ankle, knee} = rig
  const [x, , z] = foot.at
  const [w, h, l] = foot.size
  const top = dlugaNogawka(rig) ? ankle + 0.5 : ankle + (knee - ankle) * wysoko
  const r = (y: number): number => radiusAt(rig.legs, y) + 0.22
  c.pair(() => {
    const made = c.bone(B.FOOT_L).part(() =>
      c.limb(
        [
          {p: [x, h * 0.42, z - l * 0.48], r: [w * 0.7, h * 0.46]},
          {p: [x, h * 0.66, z], r: [w * 0.86, h * 0.68]},
          {p: [x, h * 0.5, z + l * 0.6], r: [w * 0.98, h * 0.54]},
          {p: [x, h * 0.38, z + l * 1.22], r: [w * 0.92, h * 0.4]}
        ],
        [kolor, kolor, sciagacz],
        {sides: 8, up: [0, 1, 0]}
      )
    )
    c.warp(made, (p): P3 => [p[0], Math.max(0.05, p[1]), p[2]])
    c.bone(p => (p[1] > ankle + 0.4 ? [B.LEG_L, B.LEG_L, 0] : [B.FOOT_L, B.FOOT_L, 0])).limb(
      [
        {p: [x, h * 0.7, z], r: r(ankle)},
        {p: [x, ankle + 0.6, z], r: r(ankle + 0.6)},
        ...(top > ankle + 1.5 ? [{p: [x, (ankle + top) / 2, z] as P3, r: r((ankle + top) / 2)}] : []),
        {p: [x, top - 0.7, z], r: r(top)},
        {p: [x, top, z], r: r(top) + 0.12}
      ],
      top > ankle + 1.5 ? [kolor, kolor, kolor, sciagacz] : [kolor, kolor, sciagacz],
      {sides: 8, up: [0, 0, 1]}
    )
  })
}

/** Cholewa na łydce; spodnie chowają się do środka */
function cholewa(rig: HumanRig, top: number, grow: number, kolory: readonly string[], rozszerz = 0.35): void {
  const {c, foot, ankle} = rig
  const [x, , z] = foot.at
  const h = foot.size[1]
  const ys = [h * 0.55, ankle + 0.9, (ankle + top) / 2 + 0.4, top - 0.9, top]
  c.pair(() =>
    c
      .bone(p => (p[1] > ankle + 0.5 ? [B.LEG_L, B.LEG_L, 0] : [B.FOOT_L, B.FOOT_L, 0]))
      .limb(
        ys.map((y, i) => ({
          p: [x, y, z - 0.05] as P3,
          r: Math.max(foot.size[0] * 0.84, radiusAt(rig.legs, y) + grow) + (rozszerz * i) / 4
        })),
        kolory,
        {sides: 8, up: [0, 0, 1]}
      )
  )
}

/** Znak na zewnętrznych bokach obu butów */
function znakZBoku(rig: HumanRig, list: readonly Facet[], g: Garment, at: {z: number; y: number; r: number}, tlo = dye(g)): void {
  const zewnatrz = (s: 1 | -1): Facet[] => list.filter(f => f.p.reduce((sum, p) => sum + p[0], 0) * s > 0 && bok(f) * s > 0)
  const ramka = (x: number): {x: number; y: number; w: number; h: number} => ({x, y: at.y, w: at.r, h: at.r})
  putMark(rig.c, zewnatrz(1), g, ramka(-at.z), 'bok', tlo)
  putMark(rig.c, zewnatrz(-1), g, ramka(at.z), 'bok', tlo)
}
const bok = ({p: [a, b, d]}: Facet): number => (b[1] - a[1]) * (d[2] - a[2]) - (b[2] - a[2]) * (d[1] - a[1])

/** Znak z wierzchu paska albo kapcia, czytany od przodu */
function znakZGory(rig: HumanRig, list: readonly Facet[], g: Garment, z: number, r: number, tlo = dye(g)): void {
  const x = rig.foot.at[0]
  for (const s of [1, -1])
    putMark(
      rig.c,
      list.filter(f => f.p[0][0] * s > 0),
      g,
      {x: x * s, y: -z, w: r, h: r},
      'gora',
      tlo
    )
}

const BIEL = '#f7f5ee'

export const BUTY: Readonly<Partial<Record<CutId, Cut>>> = {
  sneakersy: {
    covers: ['stopa'],
    make: (rig, g) => {
      const [, h, l] = rig.foot.size
      const made = rig.c.part(() => {
        shoe(rig, {color: dye(g), sole: dye(g, 1), trim: dye(g, 2), laces: BIEL, thick: 1.25})
        // Pięta z drugiego koloru, żeby but miał przód i tył także z góry
        rig.c.pair(() =>
          rig.c
            .bone(B.FOOT_L)
            .slab([rig.foot.at[0], h * 0.78, rig.foot.at[2] - l * 0.6], [rig.foot.size[0] * 1.1, h * 0.8, 0.7], dye(g, 1), {
              r: 0.25
            })
        )
      })
      if (g.print) znakZBoku(rig, made, g, {z: rig.foot.at[2] + l * 0.3, y: h * 0.72, r: h * 0.5})
    }
  },
  trampki: {
    covers: ['stopa', 'nogawka-dol'],
    make: (rig, g) => {
      const {c, foot, ankle} = rig
      const [w, h, l] = foot.size
      const [x, , z] = foot.at
      const top = ankle + 2.6
      const made = c.part(() => {
        shoe(rig, {color: dye(g), sole: BIEL, trim: dye(g), laces: BIEL, thick: 1.15, high: 2.6})
        c.pair(() => {
          c.bone(B.FOOT_L).ball([x, h * 0.44, z + l * 1.16], [w * 0.82, h * 0.4, l * 0.36], BIEL, {sides: 8, rings: 4})
          c.slab([x, 0.75, z + l * 0.42], [w * 2.16, 0.28, l * 2.16], dye(g, 1) === BIEL ? dye(g, 2) : dye(g, 1), {r: 0.12})
          for (const k of [0.25, 0.75]) c.slab([x, ankle + k * 2.4, z + w * 0.98], [w * 0.95, 0.3, 0.3], BIEL, {r: 0.1})
          c.slab([x, top - 0.6, z - w * 0.98], [0.6, 1.4, 0.3], dye(g, 1), {r: 0.1})
        })
      })
      if (g.print?.includes('znak')) znakZBoku(rig, made, g, {z: z - 0.1, y: ankle + 1.1, r: 1.35})
    }
  },
  polbuty: {
    covers: ['stopa'],
    make: (rig, g) => {
      const {c, foot} = rig
      const [w, h, l] = foot.size
      const [x, , z] = foot.at
      shoe(rig, {color: dye(g), sole: shade(dye(g, 2), 0.7), trim: shade(dye(g), 1.12), thick: 0.7, high: 0.15, gloss: 0.7})
      c.pair(() => {
        c.bone(B.FOOT_L).slab([x, 0.6, z - l * 0.42], [w * 1.6, 1.2, l * 0.5], shade(dye(g, 2), 0.6), {r: 0.2})
        // Szew na nosku i sprzączka
        c.stripe(
          [
            [x - w * 0.8, h * 0.72, z + l * 0.82],
            [x, h * 0.96, z + l * 0.9],
            [x + w * 0.8, h * 0.72, z + l * 0.82]
          ],
          0.2,
          dye(g, 1)
        )
        c.as({gloss: 0.8}, () => c.slab([x, h * 1.2, z + l * 0.3], [w * 0.9, 0.35, 1], dye(g, 1), {r: 0.12, turn: [0.3, 0, 0]}))
      })
    }
  },
  szpilki: {
    covers: ['stopa'],
    make: (rig, g) => {
      const {c, foot} = rig
      const [w, h, l] = foot.size
      const [x, , z] = foot.at
      c.pair(() => {
        c.bone(B.FOOT_L).as({gloss: 0.8}, () => {
          const made = c.part(() =>
            c.limb(
              [
                {p: [x, h * 0.98, z - l * 0.6], r: [w * 0.6, h * 0.34]},
                {p: [x, h * 0.8, z - l * 0.1], r: [w * 0.7, h * 0.46]},
                {p: [x, h * 0.4, z + l * 0.6], r: [w * 0.82, h * 0.36]},
                {p: [x, h * 0.2, z + l * 1.45], r: [w * 0.22, h * 0.16]}
              ],
              dye(g),
              {sides: 8, up: [0, 1, 0]}
            )
          )
          c.warp(made, (p): P3 => [p[0], Math.max(0.12, p[1]), p[2]])
          c.limb(
            [
              {p: [x, h * 0.8, z - l * 0.55], r: w * 0.34},
              {p: [x, h * 0.35, z - l * 0.62], r: w * 0.14},
              {p: [x, 0, z - l * 0.66], r: w * 0.15}
            ],
            dye(g, 1),
            {sides: 5, up: [0, 0, 1]}
          )
          c.ball([x, h * 0.72, z + l * 0.78], [0.55, 0.45, 0.55], dye(g, 2), {sides: 5, rings: 3})
        })
        c.ball([x, h * 0.92, z + l * 0.12], [w * 0.62, h * 0.42, l * 0.42], rig.tone.skin, {sides: 7, rings: 4})
      })
    }
  },
  kozaki: {
    covers: ['stopa', 'lydka', 'nogawka-dol'],
    make: (rig, g) => {
      const {c, foot, knee, ankle} = rig
      const [w, , l] = foot.size
      const [x, , z] = foot.at
      const [kolor, drugi, trzeci] = [dye(g), dye(g, 1), dye(g, 2)]
      const cieple = (g.warm ?? 0) >= 0.4
      const top = cieple ? ankle + (knee - ankle) * 0.86 : knee - 0.2
      const gloss = cieple ? 0 : 0.55
      const but = (): void => {
        shoe(rig, {color: kolor, sole: shade(drugi, 0.7), trim: shade(kolor, 1.1), thick: cieple ? 1.3 : 0.8, high: 0.6})
        cholewa(rig, top, cieple ? 0.75 : 0.45, [kolor, kolor, shade(kolor, 1.05), drugi])
      }
      c.as({gloss}, but)
      c.pair(() => {
        if (cieple) {
          // Futro dookoła góry
          const r = radiusAt(rig.legs, top) + 0.9
          for (let i = 0; i < 7; i++) {
            const a = (i / 7) * Math.PI * 2
            c.bone(B.LEG_L).ball(
              [x + Math.sin(a) * r, top - 0.1, z + Math.cos(a) * r],
              [1.05, 0.95, 1.05],
              i % 2 ? drugi : shade(drugi, 0.92),
              {
                sides: 5,
                rings: 3
              }
            )
          }
        } else {
          c.bone(B.FOOT_L).slab([x, 0.65, z - l * 0.45], [w * 1.4, 1.3, l * 0.5], shade(drugi, 0.55), {r: 0.2})
          c.slab([x + w * 0.98, foot.size[1] * 0.95, z + 0.2], [0.35, 0.8, 1.1], trzeci, {r: 0.12})
        }
      })
    }
  },
  trapery: {
    covers: g => ((g.warm ?? 0) >= 0.8 ? ['stopa', 'lydka', 'nogawka-dol'] : ['stopa', 'nogawka-dol']),
    make: (rig, g) => {
      const {c, foot, ankle, knee} = rig
      const [w, h, l] = foot.size
      const [x, , z] = foot.at
      const [kolor, drugi, trzeci] = [dye(g), dye(g, 1), dye(g, 2)]
      const made = c.part(() => {
        shoe(rig, {color: kolor, sole: shade(drugi, 0.62), trim: shade(kolor, 0.85), laces: trzeci, thick: 1.5, high: 2.4})
        if ((g.warm ?? 0) >= 0.8) {
          const top = ankle + (knee - ankle) * 0.8
          cholewa(rig, top, 1.05, [kolor, drugi, kolor, trzeci], 0.2)
        } else
          c.pair(() => {
            c.bone(B.LEG_L).limb(
              [ankle + 2.2, ankle + 3.1].map(y => ({p: [x, y, z - 0.1] as P3, r: w * 0.98})),
              drugi,
              {sides: 8, up: [0, 0, 1]}
            )
          })
        // Bieżnik, który widać z boku
        c.pair(() => {
          for (let i = 0; i < 5; i++)
            c.bone(B.FOOT_L).slab([x, 0.4, z + l * (-0.45 + i * 0.44)], [w * 2.3, 0.8, l * 0.22], shade(drugi, 0.45), {r: 0.15})
          for (const k of [0.2, 0.6]) c.slab([x, ankle + k * 2.6, z + w], [w * 1.1, 0.32, 0.4], trzeci, {r: 0.1})
        })
      })
      if (g.print?.includes('znak')) znakZBoku(rig, made, g, {z: z - 0.1, y: ankle + 1, r: h * 0.5})
    }
  },
  kalosze: {
    covers: ['stopa', 'lydka', 'nogawka-dol'],
    make: (rig, g) => {
      const {c, foot, ankle, knee} = rig
      const top = ankle + (knee - ankle) * 0.92
      const made = c.part(() =>
        c.as({gloss: 0.8}, () => {
          shoe(rig, {color: dye(g), sole: shade(dye(g, 2), 0.8), trim: shade(dye(g), 0.92), thick: 1.2, high: 0.6})
          cholewa(rig, top, 0.7, [dye(g), dye(g), dye(g), dye(g, 1)], 0.6)
        })
      )
      if (g.print?.includes('znak')) znakZBoku(rig, made, g, {z: foot.at[2], y: (ankle + top) / 2 + 0.6, r: 1.5})
    }
  },
  klapki: {
    covers: [],
    make: (rig, g) => {
      const {c, foot} = rig
      const made = c.part(() =>
        c.pair(() => {
          podeszwa(rig, dye(g, 1), 1.05, dye(g))
          pasek(rig, 0.55, 0.44, dye(g))
        })
      )
      znakZGory(rig, made, g, foot.at[2] + foot.size[2] * 0.55, foot.size[0] * 0.62)
    }
  },
  'klapki-skarpety': {
    covers: ['stopa'],
    make: (rig, g) => {
      const {c, foot} = rig
      skarpeta(rig, dye(g, 1), dye(g, 2), 0.7)
      const made = c.part(() =>
        c.pair(() => {
          podeszwa(rig, shade(dye(g), 0.9), 1.05)
          pasek(rig, 0.5, 0.42, dye(g), {wys: 1.36, gruby: 0.36})
        })
      )
      znakZGory(rig, made, {...g, print: 'znak'}, foot.at[2] + foot.size[2] * 0.5, foot.size[0] * 0.6)
    }
  },
  japonki: {
    covers: [],
    make: (rig, g) => {
      const {c, foot} = rig
      const [x, , z] = foot.at
      const [w, h, l] = foot.size
      c.pair(() => {
        podeszwa(rig, dye(g), 0.85, dye(g, 1))
        for (const s of [1, -1])
          c.stripe(
            [
              [x - w * 0.3, h * 0.6, z + l * 1.05],
              [x + s * w * 0.42 - w * 0.1, h * 1.12, z + l * 0.62],
              [x + s * w * 1.02, 0.8, z + l * 0.02]
            ],
            0.42,
            dye(g, 1)
          )
        c.ball([x - w * 0.3, h * 0.7, z + l * 1.02], [0.5, 0.45, 0.5], dye(g, 2), {sides: 5, rings: 3})
      })
    }
  },
  sandaly: {
    covers: [],
    make: (rig, g) => {
      const {c, foot, ankle} = rig
      const [x, , z] = foot.at
      const [w, h, l] = foot.size
      c.pair(() => {
        podeszwa(rig, dye(g, 1), 0.95, shade(dye(g), 0.7))
        pasek(rig, 0.95, 0.17, dye(g), {wys: 0.98})
        pasek(rig, 0.42, 0.17, dye(g), {wys: 1.24})
        const r = radiusAt(rig.legs, ankle) + 0.35
        c.bone(B.FOOT_L).limb(
          [ankle - 0.3, ankle + 0.5].map(y => ({p: [x, y, z] as P3, r})),
          dye(g),
          {sides: 8, up: [0, 0, 1]}
        )
        c.slab([x, h * 0.9, z - l * 0.56], [w * 0.5, h * 0.9, 0.4], dye(g), {r: 0.12})
        c.as({gloss: 0.7}, () => c.slab([x + r, ankle + 0.1, z + 0.3], [0.35, 0.9, 0.9], dye(g, 2), {r: 0.12}))
      })
    }
  },
  skarpety: {
    covers: ['stopa'],
    make: (rig, g) => skarpeta(rig, dye(g), dye(g, 1), 0.78)
  },
  kapcie: {
    covers: ['stopa'],
    make: (rig, g) => {
      const {c, foot, ankle} = rig
      const [x, , z] = foot.at
      const [w, h, l] = foot.size
      const [kolor, futro] = [dye(g), dye(g, 1)]
      const made = c.part(() =>
        c.pair(() => {
          c.bone(B.FOOT_L).slab([x, 0.4, z + l * 0.42], [w * 2.2, 0.8, l * 2.15], shade(dye(g, 2), 0.85), {r: 0.35})
          const but = c.part(() => {
            c.ball([x, h * 0.55, z + l * 0.62], [w * 1.16, h * 0.74, l * 0.92], kolor, {sides: 9, rings: 5})
            c.ball([x, h * 0.55, z - l * 0.18], [w * 0.98, h * 0.62, l * 0.6], shade(kolor, 0.93), {sides: 8, rings: 4})
          })
          c.warp(but, (p): P3 => [p[0], Math.max(0.5, p[1]), p[2]])
          const r = radiusAt(rig.legs, ankle) + 0.55
          for (let i = 0; i < 7; i++) {
            const a = (i / 7) * Math.PI * 2
            c.ball([x + Math.sin(a) * r, h * 1.02, z + Math.cos(a) * r], [0.95, 0.8, 0.95], i % 2 ? futro : shade(futro, 0.93), {
              sides: 5,
              rings: 3
            })
          }
        })
      )
      znakZGory(rig, made, g, z + l * 0.78, w * 0.7)
      // Bez znaku kapeć dostaje pompon
      if (!g.print?.includes('znak'))
        c.pair(() => c.bone(B.FOOT_L).ball([x, h * 1.12, z + l * 1.02], [0.95, 0.9, 0.95], futro, {sides: 6, rings: 4}))
    }
  },
  kroksy: {
    covers: [],
    make: (rig, g) => {
      const {c, foot} = rig
      const [x, , z] = foot.at
      const [w, h, l] = foot.size
      const kolor = dye(g)
      c.pair(() => {
        podeszwa(rig, kolor, 1.35, shade(kolor, 0.82))
        const nosek = c.part(() =>
          c.ball([x, h * 0.5, z + l * 0.78], [w * 1.12, h * 0.82, l * 0.82], kolor, {sides: 10, rings: 5, pow: 2.3})
        )
        c.warp(nosek, (p): P3 => [p[0], Math.max(0.6, p[1]), p[2]])
        for (const [u, v] of [
          [-0.45, 0.6],
          [0, 0.55],
          [0.45, 0.6],
          [-0.32, 0.92],
          [0.32, 0.92],
          [0, 1.18]
        ] as const) {
          const n: P3 = [u * 0.5, 1, (v - 0.75) * 0.6]
          const y = h * (0.5 + 0.82 * Math.sqrt(Math.max(0.1, 1 - (u * 0.95) ** 2 - ((v - 0.78) / 0.82) ** 2)))
          c.disc([x + u * w, y, z + l * v], n, 0.34, 0.12, shade(kolor, 0.5), {sides: 5, bevel: 0.05})
        }
        // Pasek na pięcie w trybie sportowym
        c.limb(
          [
            [w * 1.02, h * 0.95, l * 0.3],
            [w * 0.86, h * 0.9, -l * 0.4],
            [0, h * 0.86, -l * 0.74],
            [-w * 0.86, h * 0.9, -l * 0.4],
            [-w * 1.02, h * 0.95, l * 0.3]
          ].map(([a, b, d]) => ({p: [x + a!, b!, z + d!] as P3, r: [0.45, 0.25] as const})),
          dye(g, 1),
          {sides: 4}
        )
        for (const s of [1, -1]) c.disc([x + s * w * 1.06, h * 0.95, z + l * 0.3], [s, 0, 0], 0.55, 0.25, dye(g, 2), {sides: 6})
      })
    }
  }
}
