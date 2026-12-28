import type {Garment} from '../../../shared/catalog/ubrania.ts'
import {shade} from '../kit.ts'
import {B} from './bones.ts'
import {type P3, type Ring, ringAt} from './clay.ts'
import type {HumanRig} from './krawiec.ts'

/** Za co się przebieramy; słowo po `postac:` w opisie ubrania */
const POSTACIE = [
  'dzik',
  'kon',
  'szlaban',
  'pierog',
  'kosci',
  'krowa',
  'pszczola',
  'ogorek',
  'kura',
  'rekin',
  'parowoz',
  'kaktus',
  'zaba',
  'ziemniak'
] as const
export type Postac = (typeof POSTACIE)[number]

export const ktoTo = (g: Garment): Postac => {
  const slowo = g.print
    ?.split(',')
    .find(s => s.startsWith('postac:'))
    ?.slice(7)
  return POSTACIE.find(p => p === slowo) ?? 'dzik'
}

const BIEL = '#f7f5ee'
const CZERN = '#26232e'

/** Kaptur dookoła głowy z wycięciem na twarz: pod spodem widać, kto się przebrał */
function kaptur(rig: HumanRig, kolor: string): void {
  const {c, crown, chin} = rig
  const k = crown.r / 10
  const skull = c.skull
  const grow = 1.3 * k
  const n = 14
  const czolo = crown.at[1] + 1.6 * k
  const p = (y: number, i: number, out: number): P3 => {
    const a = ((i + 0.5) / n) * Math.PI * 2
    const r: Ring = ringAt(skull, y)
    const m = 2 / (r.pow ?? 2.4)
    const pow = (v: number): number => Math.sign(v) * Math.abs(v) ** m
    const [s, z] = [pow(Math.sin(a)), pow(Math.cos(a))]
    return [s * (r.x + out), y, (r.z ?? 0) + z * ((z > 0 ? r.f : r.b) + out)]
  }
  c.bone(B.HEAD)
  const ys = [chin - 0.6 * k, chin + 4.6 * k, chin + 9.4 * k, czolo, chin + 18 * k, rig.scalp - 0.4 * k]
  for (let j = 0; j < ys.length - 1; j++)
    for (let i = 0; i < n; i++) {
      const kat = ((i + 1) / n) * Math.PI * 2
      // Twarz zostaje odkryta od brody po czoło
      if (ys[j]! < czolo - 0.1 && Math.cos(kat) > 0.42) continue
      const [a, b] = [ys[j]!, ys[j + 1]!]
      c.quad(p(a, i, grow), p(a, i + 1, grow), p(b, i + 1, grow), p(b, i, grow), (i + j) % 2 ? kolor : shade(kolor, 1.03))
    }
  const top = ys.at(-1)!
  for (let i = 0; i < n; i++) c.tri(p(top, i, grow), p(top, i + 1, grow), [0, rig.scalp + grow, -0.4], shade(kolor, 1.05))
  // Lamówka dookoła twarzy
  const brzeg: P3[] = []
  for (const s of [1, -1]) {
    const bok = [chin - 0.2 * k, chin + 4.8 * k, chin + 9.6 * k, czolo - 0.4 * k].map((y): P3 => {
      const r = ringAt(skull, y)
      return [s * (r.x * 0.9 + grow * 0.7), y, (r.z ?? 0) + r.f * 0.52 + grow]
    })
    brzeg.push(...(s > 0 ? bok : bok.toReversed()))
  }
  c.limb(
    brzeg.map(q => ({p: q, r: 0.75 * k})),
    shade(kolor, 0.82),
    {sides: 5}
  )
}

/** Wielka głowa nad twarzą: ryj, uszy i oczy zamiast czapki. Kolory: główny, drugi, ozdobny. */
export function glowaZwierza(rig: HumanRig, kto: Postac, kolory: readonly [string, string, string]): void {
  const {c, crown, scalp} = rig
  const [kolor, drugi, trzeci] = kolory
  const k = crown.r / 10
  const y = crown.at[1] + 3.2 * k
  const przod = ringAt(c.skull, y).f + 1.3 * k
  kaptur(rig, kolor)
  c.bone(B.HEAD)
  const oczy = (x: number, wys: number, z: number, r = 1.7): void =>
    c.pair(() => {
      c.as({gloss: 0.8}, () => {
        c.bone(B.HEAD).ball([x * k, y + wys * k, z], [r * k, r * k, r * 0.6 * k], BIEL, {sides: 7, rings: 4})
        c.ball([x * k * 0.94, y + wys * k, z + r * 0.5 * k], [r * 0.5 * k, r * 0.58 * k, r * 0.4 * k], CZERN, {sides: 6, rings: 3})
      })
    })
  /** Ucho: płaska łza odchylona na bok */
  const ucho = (x: number, wys: number, dl: number, szer: number, odchyl: number, srodek: string): void =>
    c.pair(() => {
      const at: P3 = [x * k, y + (wys - 1.6) * k, -1.5 * k]
      const [s, z] = [Math.sin(odchyl), Math.cos(odchyl)]
      const obrys = [
        [-szer * 0.6, 0],
        [szer * 0.6, 0],
        [szer, dl * 0.5],
        [0, dl],
        [-szer, dl * 0.5]
      ].map(([a, b]) => [a! * k, b! * k] as const)
      c.bone(B.EAR_L).plate(obrys, at, [z, -s, 0.25], [s, z, 0], 1.1 * k, kolor)
      c.plate(
        obrys.map(([a, b]) => [a * 0.6, b * 0.62 + 0.8 * k] as const),
        [at[0], at[1], at[2] + 0.7 * k],
        [z, -s, 0.25],
        [s, z, 0],
        0.4 * k,
        srodek
      )
    })
  const pysk = (dl: number, r: number, barwa: string, wys = 0): P3 => {
    const koniec: P3 = [0, y + (wys - 0.6) * k, przod + dl * k]
    c.bone(B.HEAD).limb(
      [
        {p: [0, y + wys * k, przod - 2 * k], r: [r * 1.15 * k, r * k]},
        {p: koniec, r: [r * k, r * 0.86 * k]}
      ],
      barwa,
      {sides: 8, up: [0, 1, 0]}
    )
    return koniec
  }

  switch (kto) {
    case 'dzik': {
      const nos = pysk(5.4, 3.1, shade(kolor, 1.08), 0.4)
      c.disc([nos[0], nos[1], nos[2]], [0, -0.05, 1], [3 * k, 2.5 * k], 0.7 * k, trzeci, {sides: 9})
      c.pair(() => {
        c.bone(B.HEAD).ball([1.1 * k, nos[1], nos[2] + 0.7 * k], [0.55 * k, 0.8 * k, 0.3 * k], shade(trzeci, 0.5), {sides: 5, rings: 3})
        c.spike([2.6 * k, nos[1] - 1.4 * k, nos[2] - 2.4 * k], [3.8 * k, nos[1] + 1.8 * k, nos[2] - 1.4 * k], 0.8 * k, '#f3ead2', 5)
      })
      oczy(4.2, 3.6, przod - 0.6 * k, 1.3)
      ucho(6, 5.2, 5.4, 2.3, 0.45, shade(trzeci, 0.9))
      for (let i = 0; i < 6; i++) {
        const z = (4 - i * 2.8) * k
        c.bone(B.HEAD).spike(
          [0, scalp + 0.6 * k - Math.abs(i - 2) * 0.4 * k, z],
          [0, scalp + 4.2 * k - Math.abs(i - 2) * 0.7 * k, z - 1.6 * k],
          1.3 * k,
          drugi,
          4
        )
      }
      break
    }
    case 'kon': {
      const nos = pysk(8.6, 3.4, kolor, 1.6)
      c.ball([0, nos[1], nos[2]], [3.6 * k, 3 * k, 2 * k], trzeci, {sides: 8, rings: 4})
      c.pair(() =>
        c.bone(B.HEAD).ball([1.4 * k, nos[1] + 0.7 * k, nos[2] + 1.7 * k], [0.6 * k, 0.5 * k, 0.3 * k], CZERN, {sides: 5, rings: 3})
      )
      oczy(5.2, 4.4, przod - 1.6 * k, 1.7)
      ucho(4.6, 6.6, 5.4, 1.5, 0.2, trzeci)
      for (let i = 0; i < 7; i++) {
        const [a, r] = [i * 0.42, crown.r + 1.4 * k]
        c.bone(B.HEAD).slab(
          [0, crown.at[1] + Math.cos(a) * r * 0.62, 3 * k - Math.sin(a) * r * 1.05],
          [2 * k, 4 * k, 3.2 * k],
          i % 2 ? drugi : shade(drugi, 1.2),
          {r: 0.6 * k, turn: [-a, 0, 0]}
        )
      }
      break
    }
    case 'krowa': {
      const nos = pysk(3.4, 4.2, trzeci, -0.4)
      c.pair(() => {
        c.bone(B.HEAD).ball([1.9 * k, nos[1] + 0.6 * k, nos[2]], [0.7 * k, 0.9 * k, 0.4 * k], shade(trzeci, 0.5), {sides: 5, rings: 3})
        c.limb(
          [
            {p: [4.6 * k, y + 6.4 * k, 0], r: 1.3 * k},
            {p: [7.6 * k, y + 8 * k, 0.6 * k], r: 1 * k},
            {p: [8.2 * k, y + 11 * k, 1.6 * k], r: 0.35 * k}
          ],
          '#e8dcc0',
          {sides: 6}
        )
      })
      oczy(4.6, 3.8, przod - 0.8 * k, 1.6)
      ucho(8.6, 3.2, 5, 2, 1.35, trzeci)
      c.ball([-4.4 * k, y + 5.4 * k, przod - 3.4 * k], [3 * k, 2.4 * k, 1.6 * k], drugi, {sides: 7, rings: 4})
      break
    }
    case 'kura': {
      c.pair(() =>
        c.bone(B.HEAD).ball([0.9 * k, y - 1.6 * k, przod + 1.4 * k], [0.8 * k, 1.8 * k, 0.8 * k], '#d23a30', {sides: 6, rings: 4})
      )
      c.spike([0, y + 0.8 * k, przod - 0.6 * k], [0, y - 0.4 * k, przod + 5 * k], 2 * k, trzeci, 6)
      oczy(3.6, 3.4, przod - 0.6 * k, 1.5)
      for (let i = 0; i < 4; i++)
        c.bone(B.HEAD).ball([0, scalp + (2.4 - Math.abs(i - 1.2) * 0.9) * k, (4 - i * 3) * k], [0.9 * k, 2.4 * k, 1.9 * k], '#d23a30', {
          sides: 6,
          rings: 4
        })
      break
    }
    case 'pszczola':
      c.pair(() => {
        c.bone(B.EAR_L).limb(
          [
            {p: [2.4 * k, scalp - 0.4 * k, 2 * k], r: 0.4 * k},
            {p: [3.6 * k, scalp + 4 * k, 3 * k], r: 0.35 * k},
            {p: [5 * k, scalp + 6.4 * k, 4.4 * k], r: 0.35 * k}
          ],
          CZERN,
          {sides: 5}
        )
        c.ball([5.1 * k, scalp + 6.8 * k, 4.6 * k], [1.2 * k, 1.2 * k, 1.2 * k], drugi, {sides: 6, rings: 4})
      })
      oczy(4.4, 3.2, przod - 0.8 * k, 2)
      break
    case 'rekin':
      oczy(6.4, 2.6, przod - 3 * k, 1.4)
      c.bone(B.HEAD).plate(
        [
          [-4 * k, 0],
          [4.4 * k, 0],
          [-2.4 * k, 8 * k]
        ],
        [0, scalp - 0.4 * k, -1 * k],
        [0, 0, 1],
        [0, 1, 0],
        1.4 * k,
        shade(kolor, 0.9)
      )
      // Zęby wiszą nad czołem, więc wyraz twarzy sam się robi zaniepokojony
      for (let i = -3; i <= 3; i++) {
        const a = i * 0.24
        const at: P3 = [Math.sin(a) * (crown.r + 1.2 * k), crown.at[1] + 1.8 * k, Math.cos(a) * przod]
        c.spike(at, [at[0], at[1] - 2.8 * k, at[2] + 0.2 * k], 1 * k, BIEL, 4)
      }
      break
    case 'zaba':
      c.pair(() => {
        c.bone(B.HEAD).ball([5 * k, y + 7.4 * k, 3 * k], [3.4 * k, 3.4 * k, 3.2 * k], kolor, {sides: 8, rings: 5})
        c.as({gloss: 0.8}, () => {
          c.ball([5.2 * k, y + 7.8 * k, 5 * k], [2.3 * k, 2.4 * k, 1.7 * k], BIEL, {sides: 7, rings: 4})
          c.ball([5.2 * k, y + 7.8 * k, 6.4 * k], [1 * k, 1.4 * k, 0.6 * k], CZERN, {sides: 6, rings: 3})
        })
      })
      break
    case 'szlaban': {
      // Ramię szlabanu leży na głowie i pilnuje, żeby nikt nie podszedł za blisko
      const at = scalp + 1.8 * k
      for (let i = 0; i < 7; i++)
        c.bone(B.HEAD).slab([(-14 + i * 4.6) * k, at + (i - 3) * 0.5 * k, 2 * k], [4.7 * k, 2.4 * k, 1.8 * k], i % 2 ? BIEL : '#d23a30', {
          r: 0.3 * k,
          turn: [0, 0, 0.11]
        })
      c.as({neon: 0.6}, () => {
        c.pair(() => c.bone(B.HEAD).disc([4 * k, y + 3.6 * k, przod - 0.4 * k], [0.2, 0, 1], 1.7 * k, 0.6 * k, '#ff4b3a', {sides: 8}))
      })
      break
    }
    case 'pierog':
      for (let i = 0; i < 9; i++) {
        const a = ((i - 4) / 4.4) * 1.5
        c.bone(B.HEAD).ball(
          [Math.sin(a) * (crown.r + 1.6 * k), crown.at[1] + Math.cos(a) * 8.6 * k, 0.6 * k],
          [1.9 * k, 1.9 * k, 2.4 * k],
          i % 2 ? kolor : shade(kolor, 0.93),
          {sides: 6, rings: 4}
        )
      }
      break
    case 'kosci':
      c.pair(() => c.bone(B.HEAD).ball([4 * k, y + 3 * k, przod - 0.6 * k], [2.3 * k, 2.6 * k, 0.9 * k], drugi, {sides: 7, rings: 4}))
      c.plate(
        [
          [-1 * k, -1 * k],
          [1 * k, -1 * k],
          [0, 1.2 * k]
        ],
        [0, y + 0.2 * k, przod + 0.2 * k],
        [1, 0, 0],
        [0, 1, 0],
        0.5 * k,
        drugi
      )
      break
    case 'ogorek':
    case 'ziemniak':
      for (let i = 0; i < 9; i++) {
        const a = i * 2.4
        const h = crown.at[1] + (1.5 + (i % 4) * 1.9) * k
        const r = ringAt(c.skull, h)
        c.bone(B.HEAD).ball(
          [Math.sin(a) * (r.x + 1.4 * k), h, Math.cos(a) * (r.b + 1.4 * k)],
          [0.9 * k, 0.7 * k, 0.9 * k],
          shade(kolor, kto === 'ogorek' ? 1.25 : 0.7),
          {sides: 5, rings: 3}
        )
      }
      c.limb(
        [
          {p: [0, scalp + 0.6 * k, 0], r: 1 * k},
          {p: [1 * k, scalp + 3.6 * k, 0.4 * k], r: 0.7 * k}
        ],
        kto === 'ogorek' ? '#3f6b2c' : '#7bb04a',
        {sides: 6, tip: [2.6 * k, scalp + 5 * k, 0.6 * k]}
      )
      break
    case 'parowoz':
      c.bone(B.HEAD).stack(
        [
          {y: scalp - 0.4 * k, x: 2.6 * k, f: 2.6 * k, b: 2.6 * k, pow: 2},
          {y: scalp + 5.4 * k, x: 2.4 * k, f: 2.4 * k, b: 2.4 * k, pow: 2},
          {y: scalp + 6 * k, x: 3.8 * k, f: 3.8 * k, b: 3.8 * k, pow: 2},
          {y: scalp + 7.8 * k, x: 3.8 * k, f: 3.8 * k, b: 3.8 * k, pow: 2}
        ],
        9,
        [kolor, drugi, drugi]
      )
      for (const [dx, dy, r] of [
        [0, 9.6, 2.4],
        [-1.8, 12.2, 2.9],
        [-4.4, 14.6, 2.2]
      ] as const)
        c.ball([dx * k, scalp + dy * k, -Math.abs(dx) * 0.6 * k], [r * k, r * 0.86 * k, r * k], '#eef1f4', {sides: 7, rings: 4})
      c.as({neon: 0.55}, () => c.disc([0, y + 3 * k, przod - 0.2 * k], [0, 0, 1], 2.2 * k, 1 * k, '#ffe9a8', {sides: 9}))
      break
    case 'kaktus':
      c.pair(() => {
        c.bone(B.HEAD).limb(
          [
            {p: [crown.r + 0.4 * k, y - 1 * k, -0.6 * k], r: 1.8 * k},
            {p: [crown.r + 4.4 * k, y + 0.4 * k, -0.6 * k], r: 1.9 * k},
            {p: [crown.r + 5 * k, y + 5.6 * k, -0.6 * k], r: 1.6 * k}
          ],
          shade(kolor, 1.05),
          {sides: 7, tip: [crown.r + 5 * k, y + 7.2 * k, -0.6 * k]}
        )
      })
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2
        c.bone(B.HEAD).ball([Math.sin(a) * 2 * k, scalp + 2.2 * k, Math.cos(a) * 2 * k], [1.4 * k, 0.9 * k, 1.4 * k], trzeci, {
          sides: 5,
          rings: 3
        })
      }
      c.ball([0, scalp + 2.8 * k, 0], [1.1 * k, 0.9 * k, 1.1 * k], '#f5d05a', {sides: 6, rings: 3})
      break
  }
}
