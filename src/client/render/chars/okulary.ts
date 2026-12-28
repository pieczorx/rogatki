import {FARBY} from '../../../shared/catalog/ubrania/wiersz.ts'
import type {CutId, Garment} from '../../../shared/catalog/ubrania.ts'
import {shade} from '../kit.ts'
import {oval} from './anatomy.ts'
import {B} from './bones.ts'
import {add3, type P2, type P3, type Ring, ringAt, ringLoop, unit} from './clay.ts'
import {type Cut, dye, type HumanRig, type Piece} from './krawiec.ts'

/** Kocie oko: zadarty róg na zewnątrz */
const kocie = (r: number): P2[] => [
  [-r * 0.95, -r * 0.1],
  [-r * 0.55, -r * 0.78],
  [r * 0.45, -r * 0.82],
  [r * 1.05, -r * 0.1],
  [r * 1.55, r * 1.05],
  [r * 0.5, r * 0.82],
  [-r * 0.8, r * 0.66]
]
/** Kropla lotnika */
const kropla = (r: number): P2[] => [
  [-r * 0.95, r * 0.72],
  [-r * 1.02, r * 0.1],
  [-r * 0.5, -r * 0.95],
  [r * 0.35, -r * 1.1],
  [r * 1.08, -r * 0.35],
  [r * 1.12, r * 0.72]
]

/** Szkło, którego nie widać */
const PRZEZROCZYSTE = FARBY.bialy
/** Za ciemnym szkłem białka wystawałyby tylko skrawkami nad i pod oprawką */
const zaSzklem = (g: Garment): readonly Piece[] => (dye(g, 1) === PRZEZROCZYSTE ? [] : ['oczy'])

interface Szklo {
  obrys: (r: number) => readonly P2[]
  oprawka: string
  szkla: string
  /** O ile szkło jest mniejsze od oprawki */
  brzeg?: number
  /** Kreska z odbiciem */
  blysk?: string
  most?: number
}

/** Zwykłe okulary: dwie oprawki, dwa szkła, mostek i zauszniki. Kolejność kolorów: oprawka, szkła, zauszniki. */
function okulary(rig: HumanRig, g: Garment, o: Szklo): void {
  const {c, eye} = rig
  const {x, y, r, side, back} = eye
  const n = unit([0.16, 0, 1])
  const u = unit([n[2], 0, -n[0]])
  // Szkła stoją przed nosem, a nie w oczach
  const at: P3 = [x, y, eye.z + 1.7]
  const obrys = o.obrys(r)
  const k = 1 - (o.brzeg ?? 0.2)
  c.bone(B.HEAD)
  c.pair(() => {
    c.bone(B.HEAD)
    if (o.szkla === PRZEZROCZYSTE) {
      // Przez zerówki widać oczy, więc zostaje sama oprawka
      const punkt = ([a, b]: P2): P3 => add3(add3(at, u, a * 0.94), [0, 1, 0], b * 0.94)
      c.as({gloss: 0.7}, () =>
        c.limb(
          [...obrys, obrys[0]!, obrys[1]!].map(p => ({p: punkt(p), r: 0.45})),
          o.oprawka,
          {sides: 4, up: n, caps: 'brak'}
        )
      )
    } else {
      c.as({gloss: 0.7}, () => c.plate(obrys, at, u, [0, 1, 0], 0.7, o.oprawka))
      c.as({gloss: 1}, () => {
        c.plate(
          obrys.map(([a, b]): P2 => [a * k, b * k]),
          add3(at, n, 0.36),
          u,
          [0, 1, 0],
          0.24,
          o.szkla
        )
        c.plate(
          [
            [-r * 0.5, -r * 0.05],
            [-r * 0.22, -r * 0.05],
            [r * 0.12, r * 0.5],
            [-r * 0.16, r * 0.5]
          ],
          add3(at, n, 0.52),
          u,
          [0, 1, 0],
          0.06,
          o.blysk ?? shade(o.szkla, 1.5)
        )
      })
    }
    c.limb(
      [
        {p: add3(add3(at, u, r * 1.02), [0, r * 0.4, 0]), r: 0.42},
        {p: [side + 0.6, y + r * 0.35, back + 5], r: 0.42},
        {p: [side + 0.4, y + r * 0.2, back - 1.4], r: 0.38}
      ],
      dye(g, 2),
      {sides: 4}
    )
  })
  const most = y + r * (o.most ?? 0.35)
  c.limb(
    [
      {p: [x - r * 0.9, most, eye.z + 1.9], r: 0.42},
      {p: [0, most + 0.3, eye.z + 2.3], r: 0.42},
      {p: [-x + r * 0.9, most, eye.z + 1.9], r: 0.42}
    ],
    o.oprawka,
    {sides: 4}
  )
}

/** Szkła od skroni do skroni: jedna wygięta tafla idąca po twarzy */
function tafla(rig: HumanRig, h: number, wyzej: number, grow: number, kolor: string, szer = 1.12, n = 8): void {
  const {c, eye} = rig
  const p = (i: number, dy: number, out: number): P3 => {
    const a = ((i / n) * 2 - 1) * szer
    const y = eye.y + wyzej + dy * (1 - Math.abs(a) * 0.28)
    const s = ringAt(c.skull, y)
    return [Math.sin(a) * (eye.side + out), y, (s.z ?? 0) + Math.cos(a) * (Math.max(s.f, eye.z) + out)]
  }
  c.bone(B.HEAD)
  for (let i = 0; i < n; i++) {
    c.quad(p(i, -h, grow), p(i + 1, -h, grow), p(i + 1, h, grow), p(i, h, grow), i % 3 === 1 ? shade(kolor, 1.18) : kolor)
    c.quad(p(i, h, grow), p(i + 1, h, grow), p(i + 1, h, grow - 1.1), p(i, h, grow - 1.1), kolor)
    c.quad(p(i, -h, grow - 1.1), p(i + 1, -h, grow - 1.1), p(i + 1, -h, grow), p(i, -h, grow), kolor)
  }
  c.quad(p(n, -h, grow), p(n, -h, grow - 1.1), p(n, h, grow - 1.1), p(n, h, grow), kolor)
  c.quad(p(0, -h, grow - 1.1), p(0, -h, grow), p(0, h, grow), p(0, h, grow - 1.1), kolor)
}

export const OKULARY: Readonly<Partial<Record<CutId, Cut>>> = {
  okulary: {
    covers: zaSzklem,
    make: (rig, g) => okulary(rig, g, {obrys: kropla, oprawka: dye(g), szkla: g.colors[1] === dye(g) ? shade(dye(g), 0.7) : dye(g, 1)})
  },
  'okulary-okragle': {
    covers: zaSzklem,
    make: (rig, g) => okulary(rig, g, {obrys: r => oval(0, 0, r * 1.02, r * 1.02, 10), oprawka: dye(g), szkla: dye(g, 1), brzeg: 0.16})
  },
  'okulary-kocie': {
    covers: zaSzklem,
    make: (rig, g) => okulary(rig, g, {obrys: kocie, oprawka: dye(g), szkla: dye(g, 1), brzeg: 0.24, most: 0.15})
  },
  'okulary-sport': {
    covers: ['oczy'],
    make: (rig, g) => {
      const {c, eye} = rig
      c.as({gloss: 1}, () => tafla(rig, eye.r * 0.78, 0, 1.9, dye(g, 1)))
      tafla(rig, 0.55, eye.r * 0.86, 2.2, dye(g), 1.2)
      c.pair(() =>
        c.bone(B.HEAD).limb(
          [
            {p: [eye.side + 1, eye.y + eye.r * 0.7, 4.4], r: [0.45, 0.8]},
            {p: [eye.side + 0.5, eye.y + eye.r * 0.4, eye.back - 1.4], r: [0.4, 0.55]}
          ],
          dye(g, 2),
          {sides: 4}
        )
      )
    }
  },
  gogle: {
    covers: ['oczy'],
    make: (rig, g) => {
      const {c, eye} = rig
      const pas = (y: number, grow: number): P3[] => {
        const q: Ring = ringAt(c.skull, y)
        return ringLoop({...q, x: Math.max(q.x, eye.side - 0.2)}, 12, grow)
      }
      const [y0, y1] = [eye.y - 1.2, eye.y + 1.2]
      c.bone(B.HEAD).loft([pas(y0, 0), pas(y0, 0.7), pas(y1, 0.7), pas(y1, 0)], dye(g, 2), {caps: 'brak'})
      tafla(rig, eye.r * 1.3, 0.1, 1.7, dye(g), 1.02)
      c.as({gloss: 1}, () => tafla(rig, eye.r * 0.95, 0.1, 2.1, dye(g, 1), 0.86))
    }
  }
}
