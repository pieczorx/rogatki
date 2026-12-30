import {stanowiska} from '../../../../shared/zajezdnie.ts'
import {Shape, shade, type Vec} from '../../kit.ts'
import {SIEC} from '../../vehicles/autobusy.ts'
import {
  bench,
  bin,
  clockFace,
  door,
  flatRoof,
  globe,
  nth,
  panes,
  patch,
  plate,
  shell,
  shine,
  sign,
  slab,
  spread,
  T,
  wall,
  wallOf
} from '../miasto/klocki.ts'
import {beam, stick, variants} from '../tools.ts'
import {ktos} from './publiczne-czesci.ts'

// Zajezdnie autobusowe i trolejbusowe: front na +Z, z przodu plac ze stanowiskami, z tyłu hala z bramami warsztatu.

interface Plan {
  type: string
  size: number
  /** Głębokość hali */
  hala: number
  druty: boolean
}

const ASFALT = '#5a5e69'
const STAL = '#39424e'
const BRAMY = ['#d8862c', '#2f6f8a', '#8a2f2a'] as const
const MURY = ['#e6dcc6', '#c9d2d6', '#d9c3a0'] as const

/** Dach hali: łukowy nad trolejbusami, z naświetlami nad autobusami */
function dach(s: Shape, w: number, h: number, z: number, d: number, druty: boolean): void {
  if (!druty) {
    flatRoof(s, 0, h, z, w, d, '#d8cbb2', {floor: '#7d8188', h: 0.09})
    s.as({gloss: 0.9, season: 'czysty'}, q => {
      for (const x of spread(Math.round(w), w * 0.94)) {
        s.box(x, h, z, 0.5, 0.13, d * 0.62, '#8d8a84', {taper: 0.86})
        q.box(x, h + 0.12, z, 0.4, 0.03, d * 0.52, '#a9cfdd')
      }
    })
    return
  }
  const n = 7
  const r = 0.34
  const at = (i: number, side: number): Vec => {
    const t = i / n
    return [side * (w / 2 + 0.04), h + Math.sin(t * Math.PI) * r, z + d / 2 + 0.04 - (d + 0.08) * t]
  }
  for (let i = 0; i < n; i++) {
    s.quad(at(i, -1), at(i, 1), at(i + 1, 1), at(i + 1, -1), i % 2 ? '#7f8b9c' : '#8b98a9')
    for (const k of [-1, 1]) {
      const [a, b, c] = [at(i, k), at(i + 1, k), [k * (w / 2 + 0.04), h, z] as Vec]
      if (k > 0) s.tri(a, c, b, '#c9b08a')
      else s.tri(b, c, a, '#c9b08a')
    }
  }
  for (const x of spread(Math.round(w), w * 0.9))
    s.cylinder(x, h + r - 0.02, z, 0.07, 0.13, '#c9ced4', {sides: 7, r2: 0.05, top: '#4a4e57'})
}

function brama(s: Shape, x: number, z: number, h: number, wide: number, color: string, uchylona: boolean): void {
  const w = wall(x, z, 0)
  plate(s, w, 0, 0.01, wide + 0.08, h + 0.05, '#d8cbb2', 0.008)
  plate(s, w, 0, 0.012, wide, h, uchylona ? '#23262e' : color, 0.014)
  if (uchylona) {
    // Zza uchylonej bramy widać tył autobusu, przy którym ktoś dłubie od rana
    slab(s, w, 0, 0.09, wide * 0.6, h * 0.62, 0.012, '#c9302a', {from: 0.014})
    s.as({gloss: 0.8, season: 'czysty'}, () => plate(s, w, 0, h * 0.42, wide * 0.5, h * 0.2, '#9ec4d6', 0.03, 1))
    plate(s, w, 0, h * 0.86, wide, h * 0.14, color, 0.03)
  } else for (let i = 1; i < 6; i++) plate(s, w, 0, (h * i) / 6, wide * 0.96, 0.012, shade(color, 0.78), 0.02)
  if (!uchylona) s.as({gloss: 0.8, season: 'czysty'}, () => plate(s, w, 0, h * 0.62, wide * 0.7, h * 0.13, '#a9cfdd', 0.021, 1))
}

/** Numerowane stanowiska: żółte linie na asfalcie i krawężnik, do którego się cofa */
function plac(s: Shape, p: Plan, gleb: number): void {
  const h = p.size / 2
  const miejsca = stanowiska({type: p.type, x: 0, y: 0, turn: 0}, p.size).map(m => m.x - h)
  const co = miejsca.length > 1 ? miejsca[1]! - miejsca[0]! : 1
  patch(s, 0, h - gleb / 2, p.size - 0.02, gleb, ASFALT, 1)
  const line = (x: number, z0: number, z1: number, w: number, color: string): void => {
    patch(s, x, (z0 + z1) / 2, w, z1 - z0, color, 2)
  }
  for (const [i, x] of miejsca.entries()) {
    for (const k of i ? [1] : [-1, 1]) line(x + (k * Math.min(co, 0.62)) / 2, h - gleb + 0.24, h - 0.3, 0.022, '#e9c53a')
    s.box(x, 0.012, h - gleb + 0.16, Math.min(co, 0.62) * 0.7, 0.05, 0.05, '#e8e4d8')
    // Numer stanowiska na niskim słupku z tyłu, żeby kierowca trafił o czwartej rano
    s.box(x + 0.2, 0.01, h - gleb + 0.13, 0.014, 0.24, 0.014, STAL)
    sign(s, wall(x + 0.2, h - gleb + 0.14, 0), String(i + 1), 0, 0.27, 0.075, '#23262e', '#f6c915', {wide: 0.13, deep: 0.02, pad: 0.02})
  }
  if (!p.druty) return
  // Nad placem ta sama sieć co nad ulicą, rozpięta na dwóch bramkach
  s.look({season: 'czysty'})
  for (const z of [h - 0.35, h - gleb + 0.35]) {
    for (const k of [-1, 1]) s.cylinder(k * (h - 0.09), 0, z, 0.03, SIEC + 0.24, '#4c5a66', {r2: 0.02, sides: 6})
    beam(s, [-h + 0.09, SIEC + 0.16, z], [h - 0.09, SIEC + 0.16, z], 0.02, 0.03, '#4c5a66', {caps: true})
    for (const x of miejsca) stick(s, [x, SIEC + 0.15, z], [x, SIEC + 0.02, z], 0.004, '#2e3138')
  }
  for (const x of miejsca)
    for (const k of [-0.029, 0.029]) stick(s, [x + k, SIEC + 0.02, h - gleb + 0.1], [x + k, SIEC + 0.02, h], 0.0038, '#2e3138')
  s.look({season: 'odsniezany'})
}

/** Budka dyspozytora przy wyjeździe: stamtąd widać wszystko, a najlepiej zegar */
function dyspozytor(s: Shape, x: number, z: number, color: string, random: () => number): void {
  shell(s, x, 0, z, 0.36, 0.5, 0.36, T.krem)
  flatRoof(s, x, 0.5, z, 0.36, 0.36, color, {h: 0.05})
  for (const k of [0, 1, 3] as const) panes(s, wallOf(x, z, 0.36, 0.36, k), [0], [0.2], 0.24, 0.2, random, {frame: T.biel, lit: 1})
  clockFace(s, wallOf(x, z, 0.36, 0.36, 0, 0.42), 0, 0.12, 0.075)
}

const buduj = (p: Plan) =>
  variants(3, (v, random) => {
    const s = new Shape()
    const {size, hala, druty} = p
    const h = size / 2
    const [gleb, tyl] = [size - hala, -h + hala / 2]
    const kolor = nth(BRAMY, v + (druty ? 1 : 0))
    const mur = nth(MURY, v)
    const wys = size > 4 ? 1.12 : 0.92
    const w = size - 0.14
    patch(s, 0, 0, size - 0.02, size - 0.02, '#8f8a82', 0)
    s.look({season: 'odsniezany'})
    plac(s, p, gleb)
    shell(s, 0, 0, tyl, w, wys, hala - 0.1, mur)
    s.box(0, 0, tyl, w + 0.03, 0.09, hala - 0.07, '#8d8278')
    dach(s, w, wys, tyl, hala - 0.1, druty)
    const przod = tyl + (hala - 0.1) / 2
    // Bramy warsztatu; jedna zawsze jest uchylona
    const bram = size > 4 ? 4 : 2
    const pole = w - 1.05
    for (const [i, x] of spread(bram, pole, -0.5).entries())
      brama(s, x, przod, 0.66, Math.min(0.72, pole / bram - 0.12), kolor, i === v % bram)
    const biuro = wall(w / 2 - 0.5, przod, 0)
    door(s, biuro, -0.22, kolor, {wide: 0.2, h: 0.4, frame: T.biel})
    panes(s, biuro, [0.12, 0.34], [0.2], 0.17, 0.22, random, {frame: T.biel, lit: 0.9})
    panes(s, biuro, spread(3, 0.84), size > 4 ? [0.68] : [0.62], 0.19, 0.18, random, {frame: T.biel, lit: 0.6})
    sign(s, wall(-0.5, przod, 0), druty ? 'TROLEJBUSY' : 'AUTOBUSY', 0, wys - 0.13, 0.15, kolor, '#fff3d0', {neon: 0.8, deep: 0.035})
    for (const k of [1, 3] as const)
      panes(s, wallOf(0, tyl, w, hala - 0.1, k), spread(Math.round(hala * 2), hala - 0.4), [0.42], 0.3, 0.3, random, {
        frame: '#d8cbb2',
        bars: [2, 1],
        lit: 0.5
      })
    panes(s, wallOf(0, tyl, w, hala - 0.1, 2), spread(size + 2, w - 0.3), [0.42], 0.36, 0.3, random, {
      frame: '#d8cbb2',
      bars: [2, 1],
      lit: 0.4
    })
    dyspozytor(s, h - 0.22, h - gleb + 0.32, kolor, random)
    for (const x of [-h + 0.08, h - 0.08]) {
      globe(s, x, h - 0.12, 0.62)
      shine(s, x, h - 0.12, 1.1)
    }
    shine(s, 0, przod + 0.5, 1.6, '#ffd9a0', 0.6)
    // Opony, które przydadzą się na pewno
    for (let i = 0; i < 3; i++)
      s.barrel(-w / 2 + 0.12, 0.05 + i * 0.06, przod + 0.12, 0.09, 0.055, i % 2 ? '#2b2b30' : '#36363c', {along: 'x', sides: 9})
    if (v === 0) bench(s, w / 2 - 0.2, przod + 0.14, 0)
    else if (v === 1) bin(s, w / 2 - 0.86, przod + 0.1)
    ktos(s, w / 2 - 0.72, przod + 0.2, v + 2, {h: 0.25, color: '#f08a2c', turn: 0.4})
    s.look()
    return s
  })

export const MODELE_ZAJEZDNIE = {
  'zajezdnia-autobusowa': buduj({type: 'zajezdnia-autobusowa', size: 4, hala: 1, druty: false}),
  'zajezdnia-trolejbusowa': buduj({type: 'zajezdnia-trolejbusowa', size: 4, hala: 1, druty: true}),
  'zajezdnia-autobusowa-duza': buduj({type: 'zajezdnia-autobusowa-duza', size: 6, hala: 2, druty: false}),
  'zajezdnia-trolejbusowa-duza': buduj({type: 'zajezdnia-trolejbusowa-duza', size: 6, hala: 2, druty: true})
}
