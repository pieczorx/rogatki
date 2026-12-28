import {shade} from '../../kit.ts'
import type {Forma, Model} from './forma.ts'

const WOOD = '#a8753f'

const tabliczka: Model = f => {
  f.s.box(0, 0, 0, 0.03, 0.36, 0.022, shade(WOOD, 0.8))
  f.s.box(0, 0.24, 0.018, 0.4, 0.19, 0.018, WOOD, {bottom: true, top: shade(WOOD, 1.15)})
  f.screen({x: 0, y: 0.335, z: 0.0285, w: 0.375, h: 0.165, paper: '#e6c58c', ink: '#43291a', empty: 'UWAGA PIES'})
}

/** Rama na grafikę, gdy tablica nie ma własnego modelu: dwa słupy i płyta w proporcjach z katalogu */
export function rama(f: Forma): void {
  const ratio = f.type.image ?? 2
  const w = f.type.wide ? f.type.wide * 2 : Math.min(1.8, 0.62 * Math.sqrt(ratio) * 1.3)
  const h = w / ratio
  const low = h > 0.9 ? 0.12 : 0.3
  for (const m of [-1, 1]) f.s.box(m * w * 0.36, 0, -0.022, 0.035, low + h * 0.9, 0.03, '#5a626f')
  f.s.box(0, low - 0.025, 0.012, w + 0.05, h + 0.05, 0.036, '#38414f', {bottom: true})
  f.screen({x: 0, y: low + h / 2, z: 0.0315, w, h, paper: '#f4f1e8', ink: '#8d8778', empty: 'TU MOŻE BYĆ TWÓJ PIES'})
}

export const MODELE_TABLICE: Record<string, Model> = {tabliczka}
