import {onBeforeUnmount, shallowRef} from 'vue'
import {actions, rzut} from '../state.ts'

const CZERWONY = '#ff4b3e'

/**
 * „Pokaż miejsce”: kamera podchodzi, a pole świeci na czerwono, bo na długiej linii jednego brakującego pola nikt by nie
 * wypatrzył. Wołać w `setup`: ramka gaśnie razem z panelem.
 */
export function pokazywanie(): (at: {x: number; y: number}) => void {
  const kratka = shallowRef<typeof rzut.value>(null)
  onBeforeUnmount(() => {
    if (rzut.value === kratka.value) rzut.value = null
  })
  return ({x, y}) => {
    rzut.value = kratka.value = {tiles: {at: [{x, y}], color: CZERWONY}, cursor: {x, y, size: 1, color: CZERWONY}}
    actions.lookAt(x + 0.5, y + 0.5)
  }
}
