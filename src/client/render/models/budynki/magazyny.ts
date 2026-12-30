import {Shape} from '../../kit.ts'
import {door, gableRoof, patch, shell, wallOf} from '../miasto/klocki.ts'
import {variants} from '../tools.ts'

/** Szkic: bryła, żeby budynek stał, zanim dostanie własny model */
const szkic = (size: number, mur: string, dach: string): ((seed: number) => Shape) =>
  variants(2, v => {
    const s = new Shape()
    const w = size - 0.2
    patch(s, 0, 0, size - 0.01, size - 0.01, '#a39c90', 0)
    shell(s, 0, 0, -0.05, w, 0.6 + v * 0.05, w - 0.2, mur)
    gableRoof(s, 0, 0.6 + v * 0.05, -0.05, w, 0.3, w - 0.2, dach, {wall: mur, eave: 0.03, verge: 0.03})
    door(s, wallOf(0, -0.05, w, w - 0.2, 0), 0, dach)
    return s
  })

export const MODELE_MAGAZYNY = {
  'plac-skladowy': szkic(2, '#c98f56', '#5a626f'),
  halda: szkic(2, '#4b505b', '#33343c'),
  silos: szkic(1, '#c3cad0', '#8b95a1'),
  chlodnia: szkic(2, '#eef1f2', '#4f9fc4'),
  sejf: szkic(1, '#8d8f98', '#39424e'),
  'hala-magazyn': szkic(3, '#d9d3c4', '#5a626f'),
  'magazyn-port': szkic(3, '#a5563f', '#4b505b'),
  'centrum-log': szkic(4, '#e6e8ea', '#2f6f8a'),
  traczka: szkic(2, '#c98f56', '#4f6a52'),
  cegielnia: szkic(2, '#a5563f', '#7a3b35'),
  maszynownia: szkic(3, '#9c5240', '#5a626f')
}