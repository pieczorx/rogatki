import {Shape, type Vec} from '../kit.ts'
import {write} from './napisy.ts'
import {beam, C, stick} from './tools.ts'

/** Gminne billboardy z żartami. To nie są reklamy Google: nic nie zarabiają i zostają, gdy ktoś wyłączy tamte. */

const SZER = 1.7
const DOL = 0.62
const WYS = 0.9
/** Lico planszy; wszystko, co na niej wisi, zaczyna się tuż przed nim */
const LICO = 0.036

interface Billboard {
  /** Stoi najchętniej przy przejeździe */
  kolej?: true
  tlo: string
  maluj: (s: Shape) => void
}

const pisz = (s: Shape, tekst: string, y: number, h: number, kolor: string, x = 0, fit = 1.5): Shape =>
  write(s, 0, x, DOL + y, LICO, tekst, h, kolor, {fit, bold: 1.35})

const okrag = (x: number, y: number, z: number, r: number, n = 14): Vec[] =>
  Array.from({length: n + 1}, (_, i) => {
    const a = (i / n) * Math.PI * 2
    return [x + Math.cos(a) * r, y + Math.sin(a) * r, z] as const
  })

const plansza = (s: Shape, z: number, kolor: string): Shape => {
  const [l, r, d, g] = [-SZER / 2 + 0.045, SZER / 2 - 0.045, DOL + 0.045, DOL + WYS - 0.045]
  return z > 0 ? s.quad([l, d, z], [r, d, z], [r, g, z], [l, g, z], kolor) : s.quad([r, d, z], [l, d, z], [l, g, z], [r, g, z], kolor)
}

export const BILLBOARDY: Readonly<Record<string, Billboard>> = {
  bialy: {
    tlo: '#2b6cab',
    maluj(s) {
      s.bevel(-0.5, 0.56, 0.14, 0.36, 0.56, 0.17, C.white, {r: 0.02})
      s.box(-0.5, 0.7, 0.14, 0.366, 0.2, 0.176, C.red)
      write(s, 0, -0.5, 0.8, 0.23, 'BIAŁY', 0.09, C.white, {fit: 0.3, bold: 1.4})
      // Piana uciekła z pudełka i nikt jej nie goni
      for (const [x, y, r] of [
        [-0.6, 1.16, 0.1],
        [-0.46, 1.2, 0.13],
        [-0.34, 1.12, 0.08],
        [-0.72, 0.6, 0.09],
        [-0.24, 0.57, 0.1],
        [-0.12, 0.55, 0.06]
      ] as const)
        s.ico(x, y, 0.15, r, ['#ffffff', '#eaf4fb', '#dcebf6'], {seed: x * 100, jag: 0.12})
      pisz(s, 'PROSZEK', 0.73, 0.1, '#cfe4f6', 0.27, 0.95)
      pisz(s, 'BIAŁY', 0.5, 0.25, C.white, 0.27, 0.98)
      pisz(s, 'PIERZE WSZYSTKO', 0.27, 0.085, C.white, 0.27, 0.98)
      pisz(s, 'OPRÓCZ PIENIĘDZY', 0.13, 0.085, C.yellow, 0.27, 0.98)
    }
  },
  lichwiarz: {
    tlo: '#1c7f55',
    maluj(s) {
      s.look({season: 'odsniezany', gloss: 0.6})
      for (const [x, z, n] of [
        [0.5, 0.12, 9],
        [0.68, 0.16, 5],
        [0.34, 0.16, 3]
      ] as const)
        for (let i = 0; i < n; i++)
          s.cylinder(x + ((i * 7) % 3) * 0.008, 0.52 + i * 0.05, z, 0.085, 0.042, i % 2 ? C.gold : '#f2c53a', {sides: 9, top: '#ffe08a'})
      s.look({season: 'odsniezany'})
      pisz(s, 'KREDYT', 0.68, 0.2, C.white, -0.2, 1.1)
      pisz(s, 'U LICHWIARZA', 0.44, 0.12, C.white, -0.2, 1.1)
      pisz(s, 'RATA MAŁA', 0.25, 0.09, C.yellow, -0.25, 0.9)
      pisz(s, 'LICHO DUŻE', 0.11, 0.09, C.yellow, -0.25, 0.9)
    }
  },
  szlabany: {
    kolej: true,
    tlo: '#f3c21b',
    maluj(s) {
      // Prawdziwe ramię, zatrzymane w połowie drogi, czyli jak zwykle
      const [a, b]: [Vec, Vec] = [
        [-0.74, 1.2, 0.12],
        [0.5, 1.98, 0.12]
      ]
      const at = (t: number): Vec => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2]]
      for (let i = 0; i < 9; i++) beam(s, at(i / 9), at((i + 1) / 9), 0.05, 0.075, i % 2 ? C.white : C.red, {caps: i === 8})
      s.bevel(-0.74, 1.08, 0.12, 0.17, 0.24, 0.14, C.steelDark, {r: 0.02})
      s.as({neon: 0.6}, q => q.ico(0.5, 2.02, 0.12, 0.035, C.red))
      pisz(s, 'SZLABANY', 0.62, 0.17, C.navy, 0.14, 1.2)
      pisz(s, 'PLUS', 0.36, 0.24, '#b3261c', 0.05)
      pisz(s, 'PODNOSZĄ SIĘ DWA RAZY', 0.13, 0.085, C.navy)
    }
  },
  pierogi: {
    tlo: '#b8392b',
    maluj(s) {
      for (let i = 0; i < 16; i++) s.box(-0.75 + i * 0.1, DOL + 0.05 + (i % 2) * 0.05, LICO - 0.002, 0.1, 0.05, 0.004, C.white)
      s.barrel(-0.47, DOL + 0.5, 0.07, 0.33, 0.05, '#dfe6ee', {along: 'z', sides: 16, cap: C.white})
      s.barrel(-0.47, DOL + 0.5, 0.1, 0.24, 0.02, '#c8d6e6', {along: 'z', sides: 16, cap: '#eef3f8'})
      for (const [x, y, k] of [
        [-0.56, 0.6, 0],
        [-0.36, 0.56, 1],
        [-0.55, 0.42, 2],
        [-0.37, 0.38, 3]
      ] as const) {
        s.ico(x, DOL + y, 0.13, 0.085, ['#f4dfae', '#efd498', '#f8e9c4'], {seed: k, squash: 0.62})
        for (let i = 0; i < 5; i++)
          s.ico(x - 0.07 + i * 0.035, DOL + y - 0.045 + Math.abs(i - 2) * 0.012, 0.15, 0.016, '#e4c27c', {seed: i})
      }
      pisz(s, 'PIEROGI', 0.68, 0.17, C.white, 0.33, 0.86)
      pisz(s, 'U HALINY', 0.48, 0.12, C.yellow, 0.33, 0.86)
      pisz(s, 'JAK U MAMY', 0.31, 0.075, C.white, 0.33, 0.86)
      pisz(s, 'TYLKO PŁATNE', 0.2, 0.075, C.white, 0.33, 0.86)
    }
  },
  laweta: {
    kolej: true,
    tlo: '#dd6b20',
    maluj(s) {
      // Hak trzyma całą planszę w górze, i słusznie
      beam(s, [0.62, 1.5, -0.06], [0.62, 2.1, 0.16], 0.06, 0.08, C.steelDark, {caps: true})
      s.tube(
        [
          [0.62, 2.08, 0.15],
          [0.62, 1.42, 0.15]
        ],
        0.012,
        C.black,
        {sides: 4}
      )
      s.bevel(0.62, 1.3, 0.15, 0.1, 0.13, 0.08, C.yellow, {r: 0.02, bottom: true})
      s.tube(
        [
          [0.62, 1.3, 0.15],
          [0.62, 1.2, 0.15],
          [0.69, 1.13, 0.15],
          [0.66, 1.04, 0.15],
          [0.57, 1.04, 0.15],
          [0.54, 1.11, 0.15]
        ],
        0.024,
        C.steel,
        {sides: 6, r2: 0.012, caps: true}
      )
      pisz(s, 'LAWETA', 0.66, 0.2, C.white, -0.18, 1.15)
      pisz(s, '24H', 0.4, 0.22, C.navy, -0.18, 1.15)
      pisz(s, 'WRÓCIMY PO CIEBIE', 0.22, 0.085, C.white, -0.18, 1.2)
      pisz(s, 'KIEDYŚ', 0.1, 0.085, C.white, -0.18, 1.2)
    }
  },
  internet: {
    tlo: '#5a3f8f',
    maluj(s) {
      // Antena widzi stąd dokładnie jeden płot
      s.cylinder(-0.5, 1.5, 0, 0.02, 0.34, C.steel, {sides: 5})
      for (const [w, y] of [
        [0.4, 1.62],
        [0.3, 1.7],
        [0.2, 1.78]
      ] as const)
        s.box(-0.5, y, 0, w, 0.016, 0.016, C.steel, {bottom: true})
      s.as({neon: 0.7}, q => {
        for (const r of [0.12, 0.2, 0.28]) q.tube(okrag(-0.5, 1.8, 0, r, 14).slice(1, 7), 0.013, '#9be3ff', {sides: 4})
      })
      for (let i = 0; i < 9; i++) {
        const x = -0.72 + i * 0.18
        s.box(x, 0.52, 0.13, 0.1, 0.2, 0.025, i === 5 ? C.woodDark : C.woodLight, {bottom: true})
        s.gable(x, 0.72, 0.13, 0.025, 0.05, 0.1, C.woodLight, {along: 'z'})
      }
      s.box(0, 0.58, 0.112, 1.6, 0.03, 0.02, C.wood)
      pisz(s, 'ŚWIATŁOWÓD', 0.68, 0.16, C.white)
      pisz(s, 'ZASIĘG DO PŁOTU', 0.45, 0.115, '#9be3ff')
      pisz(s, 'DALEJ NA ROWERZE', 0.28, 0.08, C.white)
    }
  },
  spioch: {
    tlo: '#17305c',
    maluj(s) {
      s.as({neon: 0.4}, q => {
        for (const [x, y] of [
          [-0.7, 0.75],
          [-0.35, 0.8],
          [0.2, 0.78],
          [0.72, 0.52]
        ] as const)
          q.quad([x - 0.02, DOL + y, LICO], [x, DOL + y - 0.03, LICO], [x + 0.02, DOL + y, LICO], [x, DOL + y + 0.03, LICO], C.lamp)
        q.ico(0.74, 1.6, 0.04, 0.17, ['#ffe9a8', '#fbdc84'], {squash: 1, detail: 1})
      })
      s.bevel(-0.42, 0.53, 0.17, 0.72, 0.15, 0.24, C.white, {r: 0.04, edge: '#d9e4f2'})
      s.box(-0.42, 0.59, 0.17, 0.725, 0.03, 0.245, '#8fb4dc')
      s.bevel(-0.67, 0.68, 0.17, 0.19, 0.07, 0.18, '#f0b4c0', {r: 0.03})
      s.bevel(-0.3, 0.67, 0.17, 0.46, 0.08, 0.25, '#4f86c6', {r: 0.03})
      s.ico(-0.62, 0.79, 0.17, 0.07, ['#e9c9a4', '#dfb98f'], {})
      write(s, 0, -0.5, 1.0, 0.1, 'Z', 0.1, C.lamp, {bold: 1.5})
      write(s, 0, -0.38, 1.13, 0.1, 'Z', 0.14, C.lamp, {bold: 1.5})
      pisz(s, 'MATERACE', 0.71, 0.09, '#bcd2ee', 0.24, 1)
      pisz(s, 'ŚPIOCH', 0.5, 0.23, C.white, 0.27, 1)
      pisz(s, 'WSTANIESZ JUTRO', 0.27, 0.085, C.yellow, 0.35, 0.8)
    }
  },
  sokol: {
    kolej: true,
    tlo: '#8fc3ab',
    maluj(s) {
      s.look({season: 'odsniezany', gloss: 0.7})
      for (const x of [-0.36, 0.36]) {
        s.tube(okrag(x, 1.42, 0.13, 0.27, 16), 0.036, C.navy, {sides: 6})
        s.barrel(x, 1.42, 0.13, 0.25, 0.012, '#d5ecf5', {along: 'z', sides: 16})
        s.quad([x - 0.15, 1.36, 0.142], [x - 0.08, 1.32, 0.142], [x + 0.06, 1.6, 0.142], [x - 0.01, 1.62, 0.142], C.white)
      }
      s.tube(
        [
          [-0.1, 1.46, 0.13],
          [0, 1.51, 0.13],
          [0.1, 1.46, 0.13]
        ],
        0.03,
        C.navy,
        {sides: 6}
      )
      s.look({season: 'odsniezany'})
      pisz(s, 'OKULARY SOKÓŁ', 0.37, 0.16, C.navy)
      pisz(s, 'WIDAĆ NAWET POCIĄG', 0.16, 0.1, '#b3261c')
    }
  },
  wolne: {
    tlo: '#fbf4e0',
    maluj(s) {
      const [l, g] = [SZER / 2 - 0.1, WYS - 0.1]
      for (let i = 0; i < 11; i++)
        for (const y of [0.1, g]) s.box(-l + 0.05 + i * 0.14, DOL + y - 0.01, LICO - 0.002, 0.08, 0.02, 0.004, C.red)
      for (let i = 0; i < 5; i++) for (const x of [-l, l]) s.box(x, DOL + 0.15 + i * 0.13, LICO - 0.002, 0.02, 0.08, 0.004, C.red)
      // Drabina już stoi, wiadro też: brakuje tylko kogoś z pomysłem
      for (const x of [0.52, 0.72]) stick(s, [x, 0, 0.42], [x, 1.62, 0.07], 0.018, C.wood)
      for (let i = 1; i < 9; i++) {
        const t = i / 9
        stick(s, [0.52, 1.62 * t, 0.42 - 0.35 * t], [0.72, 1.62 * t, 0.42 - 0.35 * t], 0.013, C.woodLight)
      }
      s.cylinder(-0.6, 0.52, 0.13, 0.05, 0.1, C.steel, {r2: 0.065, sides: 8, top: C.red})
      beam(s, [-0.6, 0.6, 0.13], [-0.52, 0.76, 0.13], 0.02, 0.02, C.wood, {caps: true})
      pisz(s, 'TU MOŻE BYĆ', 0.67, 0.13, C.navy, -0.12, 1.2)
      pisz(s, 'TWÓJ BANER', 0.45, 0.19, '#b3261c', -0.12, 1.22)
      pisz(s, 'TANIEJ NIŻ PIEROGI', 0.23, 0.085, C.navy, -0.12, 1.1)
    }
  }
}

export type BillboardId = keyof typeof BILLBOARDY
export const BILLBOARD_IDS = Object.keys(BILLBOARDY)

/** Gdzie świecą trzy lampki nad planszą */
export const BILLBOARD_LAMPS = [-0.55, 0, 0.55].map(x => ({x, z: 0.42}))

const gotowe = new Map<string, Shape>()

/** Billboard stoi środkiem w zerze i patrzy w stronę +Z; na plecach ma zaproszenie, jeśli jest gdzie kupić baner */
export function billboardShape(id: string, sklep = true): Shape {
  const old = gotowe.get(`${id} ${sklep}`)
  if (old) return old
  const {tlo, maluj} = BILLBOARDY[id]!
  const s = new Shape().look({season: 'odsniezany'})
  for (const x of [-0.58, 0.58]) {
    s.box(x, -0.12, 0, 0.17, 0.16, 0.17, C.concrete)
    s.box(x, 0.04, 0, 0.075, DOL, 0.075, C.steelDark)
    beam(s, [x, 0.02, -0.42], [x, DOL + 0.03, -0.05], 0.04, 0.05, C.steelDark)
    s.box(x, -0.12, -0.42, 0.12, 0.15, 0.12, C.concrete)
  }
  s.bevel(0, DOL, 0, SZER, WYS, 0.064, '#e9e4d6', {r: 0.018, bottom: true})
  plansza(s, LICO - 0.003, tlo)
  plansza(s, -(LICO - 0.003), C.yellow)
  write(s, 2, 0, DOL + 0.6, -LICO, sklep ? 'TU MOŻE BYĆ' : 'TO JEST', 0.16, C.navy, {fit: 1.45, bold: 1.35})
  write(s, 2, 0, DOL + 0.3, -LICO, sklep ? 'TWÓJ BANER' : 'TYŁ PLANSZY', 0.2, '#b3261c', {fit: 1.45, bold: 1.35})
  // Pomost dla tego, kto wiesza plakaty i co miesiąc zapomina drabiny
  s.box(0, 0.5, 0.15, SZER - 0.1, 0.022, 0.22, C.steel, {bottom: true})
  for (const x of [-0.58, 0.58]) beam(s, [x, 0.36, 0.03], [x, 0.5, 0.22], 0.03, 0.03, C.steelDark)
  for (const {x} of BILLBOARD_LAMPS) {
    stick(s, [x, DOL + WYS - 0.02, 0], [x, DOL + WYS + 0.13, 0.22], 0.011, C.steelDark)
    s.box(x, DOL + WYS + 0.1, 0.24, 0.12, 0.035, 0.07, C.steelDark, {bottom: true})
    s.as({neon: 0.5}, q => q.box(x, DOL + WYS + 0.085, 0.24, 0.1, 0.016, 0.05, C.lamp, {bottom: true}))
  }
  maluj(s)
  gotowe.set(`${id} ${sklep}`, s.look())
  return s
}
