import type {BiomeId} from '../../shared/biomy.ts'
import {biomeIndex} from '../../shared/biomy.ts'
import {hash} from '../../shared/random.ts'
import {type Resource, Terrain} from '../../shared/worldgen.ts'
import {FLORA_OF, type Growth, growthShape, LINED, pickFrom} from '../render/flora.ts'
import {Shape, shade} from '../render/kit.ts'
import {depositShape, propShape} from '../render/models/index.ts'
import {PAINTS, type Tone} from '../render/paleta.ts'
import {nowy} from './sceny.ts'

/**
 * Kawałek krainy na podstawce: ta sama ziemia i te same rośliny co w świecie, więc kto zobaczy obrazek, ten pozna ją z okna pociągu.
 * Układ jest stały, żeby zdjęcie powstało raz.
 */

const hex = ([r, g, b]: Tone): string => {
  // Barwy świata są liniowe, a klocki chcą zwykłego zapisu
  const k = (v: number): string =>
    Math.round(255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055))
      .toString(16)
      .padStart(2, '0')
  return `#${k(r)}${k(g)}${k(b)}`
}

const W = 4.6
const D = 2.5

function ziemia(s: Shape, id: BiomeId, teren: Terrain): void {
  const p = PAINTS[biomeIndex(id)]!
  const [a, b, c] = p.land[teren].map(hex) as [string, string, string]
  s.box(0, -0.42, 0, W, 0.34, D, shade(hex(p.dirt), 0.9), {bottom: true})
  s.box(0, -0.1, 0, W, 0.1, D, shade(a, 0.86), {top: a})
  // Plamy jak w świecie, bo żadna kraina nie ma jednego koloru
  for (let i = 0; i < 9; i++) {
    const h = hash(i, biomeIndex(id), 31) >>> 0
    const r = 0.28 + (h % 5) * 0.08
    const x = ((h >>> 3) % 100) / 100 - 0.5
    const z = ((h >>> 10) % 100) / 100 - 0.5
    s.box(x * (W - r * 2), 0, z * (D - r * 2), r * 2, 0.008, r * 1.5, i % 2 ? b : c)
  }
}

/** Na łąkach rośnie to, co wszędzie, więc wystarczą dwa drzewa i krowa */
const NA_LACE: readonly Growth[] = ['drzewo:lisciaste', 'drzewo:krzak', 'drzewo:brzoza', 'drzewo:krzak', 'drzewo:lisciaste']

/** Miejsca od tyłu do przodu: wysokie z tyłu i po bokach, a środek zostaje pusty dla złoża */
const MIEJSCA: readonly (readonly [number, number, 'las' | 'pole' | 'dziw'])[] = [
  [-1.75, -0.7, 'las'],
  [1.7, -0.75, 'las'],
  [-0.75, -0.85, 'las'],
  [0.75, -0.8, 'las'],
  [-1.3, 0.15, 'pole'],
  [1.35, 0.2, 'pole'],
  [-0.35, 0.05, 'dziw'],
  [0.55, 0.55, 'pole'],
  [-1.85, 0.8, 'pole'],
  [1.9, 0.85, 'pole'],
  [-0.7, 0.9, 'pole']
]

export function krainaObraz(id: BiomeId, zloze?: Resource): Shape {
  const s = nowy()
  ziemia(s, id, zloze === 'zboze' ? Terrain.FIELD : zloze === 'bursztyn' ? Terrain.BEACH : Terrain.GRASS)
  const flora = FLORA_OF[biomeIndex(id)]
  MIEJSCA.forEach(([x, z, co], i) => {
    if (zloze && co === 'dziw') return
    const roll = ((hash(i, biomeIndex(id), 7) >>> 0) % 1000) / 1000
    const what = flora
      ? pickFrom(co === 'las' ? flora.trees : co === 'dziw' ? (flora.odd ?? flora.open) : flora.open, co === 'las' && i === 0 ? 0 : roll)
      : NA_LACE[i % NA_LACE.length]!
    s.add(growthShape(what, i + 3), x, 0, z, LINED.has(what) ? 0 : roll * 6, co === 'las' ? 0.82 : 0.8)
  })
  if (zloze) s.add(depositShape(zloze), 0, 0, 0.25, 0.4, 0.95)
  else if (id === 'laki') s.add(propShape('krowa', 0), -0.1, 0, 0.5, 2.4, 1)
  return s
}

/** W jakiej krainie pokazać złoże: tam, gdzie jest go najwięcej */
export const PRZY_ZLOZU: Readonly<Record<Exclude<Resource, 'ropa'>, BiomeId>> = {
  drewno: 'puszcza',
  wegiel: 'laki',
  ruda: 'laki',
  zboze: 'laki',
  bursztyn: 'tropiki'
}

/** Pole ropy leży na wodzie, a dokoła nie ma niczego */
export function morzeObraz(): Shape {
  const s = nowy()
  s.box(0, -0.42, 0, W, 0.32, D, '#1f5f80', {bottom: true})
  s.box(0, -0.1, 0, W, 0.1, D, '#2f7f9f', {top: '#3f93b8'})
  for (let i = 0; i < 14; i++) {
    const h = hash(i, 5, 17) >>> 0
    s.box(((h % 100) / 100 - 0.5) * (W - 0.5), 0.002, (((h >>> 8) % 100) / 100 - 0.5) * (D - 0.2), 0.3, 0.008, 0.035, '#a9dcec')
  }
  return s.add(depositShape('ropa'), 0, 0, 0.1, 0.5, 1.1)
}
