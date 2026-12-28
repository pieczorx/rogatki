import {beam, stick, variants} from '../tools.ts'
import {ktos} from './publiczne-czesci.ts'
import {Shape, shade, type Vec} from '../../kit.ts'
import {bench, bin, clockFace, door, flatRoof, nth, panes, patch, plate, shell, sign, spread, T, wall, wallOf} from '../miasto/klocki.ts'

// Zajezdnia: front na +Z, trzy tory wjeżdżają pod dach przez x = -1, 0 i 1. Dach leży wyżej niż drut.

const CEGLA = ['#b5583c', '#a8503a', '#bd6a45'] as const
const BRAMY = ['#2f6f5a', '#8a2f2a', '#2f5f8a'] as const
const STAL = '#39424e'
/** Spód dachu; niżej wiszą wysięgniki trakcji */
const DACH = 1.42
const [PRZOD, TYL] = [2.42, -1.5]

/** Szedy: pochyła połać na południe i pionowa szyba na północ, jak w każdej łódzkiej tkalni */
function szedy(s: Shape, dach: string): void {
  const n = 5
  const step = (PRZOD - TYL) / n
  const w = 1.62
  s.look({season: 'zwykly'})
  s.box(0, DACH, (PRZOD + TYL) / 2, w * 2, 0.07, PRZOD - TYL, '#8d8a84', {bottom: true})
  for (let i = 0; i < n; i++) {
    const [a, b] = [TYL + step * i, TYL + step * (i + 1)]
    const [low, high] = [DACH + 0.07, DACH + 0.42]
    s.quad([-w, low, b], [w, low, b], [w, high, a], [-w, high, a], shade(dach, i % 2 ? 1.05 : 0.97))
    s.quad([w, low, a], [-w, low, a], [-w, high, a], [w, high, a], '#5f6a78')
    for (const k of [-1, 1]) {
      const x = k * w
      const side: [Vec, Vec, Vec] = [
        [x, low, a],
        [x, low, b],
        [x, high, a]
      ]
      if (k > 0) s.tri(side[0], side[2], side[1], CEGLA[1])
      else s.tri(side[0], side[1], side[2], CEGLA[1])
    }
    s.as({gloss: 0.9, season: 'czysty'}, q => {
      for (const x of spread(6, w * 2))
        q.quad(
          [x + 0.22, low + 0.04, a - 0.006],
          [x - 0.22, low + 0.04, a - 0.006],
          [x - 0.22, high - 0.04, a - 0.006],
          [x + 0.22, high - 0.04, a - 0.006],
          '#a9cfdd',
          0.75
        )
    })
  }
  s.look()
}

/** Słupy między torami, nadproże z numerami bram i skrzydła otwarte na oścież */
function bramy(s: Shape, brama: string): void {
  for (const x of [-1.5, -0.5, 0.5, 1.5]) {
    for (const z of [PRZOD - 0.05, 0.5, TYL + 0.06]) s.box(x, 0, z, 0.07, DACH, 0.1, STAL)
    beam(s, [x, DACH - 0.04, TYL], [x, DACH - 0.04, PRZOD], 0.05, 0.06, STAL)
  }
  s.box(0, DACH - 0.13, PRZOD - 0.02, 3.2, 0.62, 0.12, CEGLA[0], {bottom: true})
  s.box(0, DACH + 0.49, PRZOD - 0.02, 3.3, 0.05, 0.18, '#d8cbb2', {bottom: true})
  const f = wall(0, PRZOD + 0.04, 0)
  sign(s, f, 'ZAJEZDNIA', 0, DACH + 0.28, 0.24, '#fff3d0', brama, {neon: 0.8, wide: 1.9, deep: 0.04})
  for (const [i, x] of [-1, 0, 1].entries()) {
    sign(s, f, String(i + 1), x, DACH - 0.035, 0.13, '#23262e', '#f6c915', {wide: 0.2, deep: 0.03})
    for (const k of [-1, 1]) {
      const at = x + k * 0.44
      s.box(at, 0.02, PRZOD + 0.05, 0.03, DACH - 0.18, 0.06, brama)
      s.as({gloss: 0.8, season: 'czysty'}, q => q.box(at, 0.8, PRZOD + 0.05, 0.034, 0.3, 0.035, '#a9cfdd'))
    }
    // Światło pod dachem widać z ulicy, bo ktoś zawsze jeszcze coś dokręca
    s.as({neon: 0.9, season: 'czysty'}, q => {
      for (const z of [-0.8, 0.4, 1.6]) q.box(x + 0.32, DACH - 0.05, z, 0.05, 0.02, 0.5, '#fff0cc', {bottom: true})
    })
  }
}

/** Boczne skrzydło: mur z cegły, okna i gzyms */
function skrzydlo(s: Shape, x: number, h: number, okna: readonly number[], random: () => number, lit: number): void {
  shell(s, x, 0, 0, 0.94, h, 4.86, CEGLA[0])
  flatRoof(s, x, h, 0, 0.94, 4.86, '#d8cbb2', {floor: '#7d8188'})
  s.box(x, 0, 0, 0.98, 0.1, 4.9, '#8d8278')
  const out = wallOf(x, 0, 0.94, 4.86, x > 0 ? 1 : 3)
  panes(s, out, spread(9, 4.5), okna, 0.28, 0.3, random, {frame: '#e6dcc6', bars: [1, 2], lit})
  for (const a of spread(10, 4.86)) plate(s, out, a, 0.1, 0.07, h - 0.14, CEGLA[2], 0.012)
}

export const zajezdnia = variants(3, (v, random) => {
  const s = new Shape()
  const brama = nth(BRAMY, v)
  patch(s, 0, 0, 4.98, 4.98, '#9d988f', 0)
  s.look({season: 'odsniezany'})
  szedy(s, nth(['#6f7884', '#7a6a60', '#5f7468'], v))
  bramy(s, brama)
  // Tył hali i ściana z kluczami, młotkami i kalendarzem
  shell(s, 0, 0, -2, 4.9, 1.56, 0.96, CEGLA[1])
  flatRoof(s, 0, 1.56, -2, 4.9, 0.96, '#d8cbb2', {floor: '#7d8188'})
  panes(s, wallOf(0, -2, 4.9, 0.96, 2), spread(8, 4.4), [0.3, 0.95], 0.32, 0.36, random, {frame: '#e6dcc6', bars: [2, 2], lit: 0.6})
  const end = wallOf(0, -2, 4.9, 0.96, 0)
  for (const x of [-1, 0, 1]) {
    plate(s, end, x, 0.12, 0.62, 0.5, '#4a4e59', 0.01)
    for (let i = 0; i < 4; i++)
      plate(s, end, x - 0.21 + i * 0.14, 0.2 + (i % 2) * 0.1, 0.05, 0.2, nth(['#e0b04a', '#c9d0d9', '#cf2f28'], i + v), 0.016)
    s.box(x, 0, -1.4, 0.5, 0.16, 0.1, '#f6c915')
  }

  // Lewe skrzydło: dyspozytornia z zegarem, pod którym nikt się nie spóźnia
  skrzydlo(s, -2.02, 1.5, [0.28, 0.92], random, 0.8)
  const biuro = wallOf(-2.02, 0, 0.94, 4.86, 0)
  door(s, biuro, 0.12, brama, {wide: 0.26, h: 0.5, frame: T.biel})
  panes(s, biuro, [-0.24], [0.24], 0.26, 0.3, random, {frame: '#e6dcc6', bars: [1, 1], lit: 1})
  panes(s, biuro, [-0.22, 0.22], [0.92], 0.26, 0.3, random, {frame: '#e6dcc6', bars: [1, 1], lit: 1})
  sign(s, biuro, 'DYSPOZYTOR', 0, 0.72, 0.085, null, '#f6f3ea', {neon: 0.5, wide: 0.8})
  s.box(-2.02, 1.5, 1.95, 0.5, 0.62, 0.5, CEGLA[2]).box(-2.02, 2.12, 1.95, 0.6, 0.05, 0.6, '#d8cbb2', {bottom: true})
  for (const k of [0, 1, 3] as const) clockFace(s, wallOf(-2.02, 1.95, 0.5, 0.5, k, 1.5), 0, 0.32, 0.17)

  // Prawe skrzydło: warsztat, silos z piaskiem i koła, które czekają na tokarza
  skrzydlo(s, 2.02, 1.1, [0.4], random, 0.5)
  const warsztat = wallOf(2.02, 0, 0.94, 4.86, 0)
  plate(s, warsztat, 0, 0.02, 0.6, 0.74, '#565e69', 0.02)
  for (let i = 0; i < 7; i++) plate(s, warsztat, 0, 0.06 + i * 0.1, 0.56, 0.05, '#79828e', 0.026)
  sign(s, warsztat, 'KLOCKI', 0, 0.92, 0.1, null, '#f6f3ea', {neon: 0.5, wide: 0.6})
  s.cylinder(2.02, 1.1, -1.7, 0.3, 0.75, '#d8cbb2', {sides: 10}).cylinder(2.02, 1.85, -1.7, 0.31, 0.2, brama, {r2: 0.05, sides: 10})
  stick(s, [2.02, 1.3, -1.42], [1.72, 1.12, -1.2], 0.05, '#c9c5bc')
  if (v === 0) {
    bench(s, -2.3, 2.46, 0)
    ktos(s, -1.9, 2.5, 1, {h: 0.26, color: '#2f5f8a', turn: 0.4})
  } else if (v === 1) {
    for (let i = 0; i < 3; i++) s.barrel(1.72 + i * 0.13, 0.11, 2.46, 0.11, 0.04, '#79828e', {along: 'x', sides: 10})
    bin(s, -2.4, 2.46)
  } else {
    ktos(s, 1.76, 2.5, 4, {h: 0.26, color: '#f08a2c', turn: -0.6})
    bin(s, 2.36, 2.46)
  }
  s.look()
  return s
})

export const MODELE_TRAMWAJE = {zajezdnia}
