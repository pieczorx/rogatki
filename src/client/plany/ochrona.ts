import {buildingType} from '../../shared/catalog/buildings.ts'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {farFrom} from '../../shared/jazda.ts'
import {ochronaOd} from '../../shared/zywioly.ts'
import type {Draft} from '../render/overlay.ts'
import type {BuildPlan} from '../state.ts'
import {world} from '../world.ts'

/** Więcej obrysów i tak zlałoby się w jedną plamę */
const NAJWYZEJ = 80

/** Koło zasięgu rzeczy, która chroni przed żywiołem, i wszystko, co się w nim zmieści; null, gdy ta rzecz nie chroni */
export function zasiegOchrony(
  type: string,
  x: number,
  y: number,
  good: boolean
): {reach: NonNullable<Draft['reach']>; say: BuildPlan['say']} | null {
  const o = ochronaOd(type)
  if (!o) return null
  // Budynek liczy zasięg od ściany, a koło rysuje się od środka
  const r = o.r + (o.co === 'budynek' ? buildingType(type).size / 2 : 0)
  const homes = []
  // Płotki trzymają śnieg nad torem, więc domy nie mają tu nic do rzeczy
  if (o.przed !== 'lawina')
    for (const b of world.buildings.values()) {
      if (Math.abs(b.x - x) > r + 6 || Math.abs(b.y - y) > r + 6) continue
      const {size} = buildingType(b.type)
      const far = o.co === 'budynek' ? farFrom(buildingType(b.type), b, x, y) : Math.hypot(b.x + size / 2 - x, b.y + size / 2 - y)
      if (far <= r) homes.push({x: b.x, y: b.y, size})
    }
  return {
    reach: {x, y, r, good, homes: homes.slice(0, NAJWYZEJ)},
    say: {
      text:
        o.przed === 'lawina'
          ? tr('Zatrzyma śnieg nad każdym torem w kole.')
          : tr('W kole stoi {n} {n|budynek|budynki|budynków}. Twoje i sąsiadów, bo pogoda nie pyta.', {n: homes.length}),
      good: o.przed === 'lawina' || homes.length > 0
    }
  }
}
