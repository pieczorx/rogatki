import {reactive} from 'vue'
import type {Point} from '../shared/geo.ts'
import {NAJDALEJ, UTKNIECIE_MS} from '../shared/utkniecie.ts'
import {act, ui} from './state.ts'
import {stepBy} from './walk.ts'
import {world} from './world.ts'

/** Do kiedy (performance.now) trwa odliczanie do wyciągnięcia z zaułka; 0 = nie trwa */
export const utkniecie = reactive({do: 0, x: 0, y: 0})

/** Ile z ośmiu stron świata daje stąd przejść półtora pola */
function stron(p: Point): number {
  let ile = 0
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4
    const at = {x: p.x, y: p.y, z: 0}
    for (let k = 0; k < 12; k++) stepBy(at, Math.cos(a) * 0.14, Math.sin(a) * 0.14)
    if (Math.hypot(at.x - p.x, at.y - p.y) > 1.4) ile++
  }
  return ile
}

/**
 * Najbliższe pole, z którego naprawdę da się pójść. Serwer zna domy i wodę, ale kontenery, ławki i płotki stoją tylko
 * w przeglądarce, więc ona podpowiada miejsce, a serwer sprawdza, czy wolno.
 */
export function wolnePole(od: Point): Point | null {
  for (let r = 2; r < NAJDALEJ; r += 1)
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6
      const [x, y] = [Math.floor(od.x + Math.cos(a) * r), Math.floor(od.y + Math.sin(a) * r)]
      const p = {x: x + 0.5, y: y + 0.5}
      if (world.walkable(p.x, p.y) && !world.occupied(x, y) && stron(p) >= 6) return {x, y}
    }
  return null
}

export async function wyciagnij(): Promise<void> {
  const {me} = ui
  if (!me || utkniecie.do) return
  const [x, y] = [me.x, me.y]
  const pole = wolnePole(me)
  if (await act({t: 'utkniecie', ...pole})) Object.assign(utkniecie, {do: performance.now() + UTKNIECIE_MS, x, y})
}

export function zostaw(): void {
  utkniecie.do = 0
  void act({t: 'utkniecie', nie: true})
}
