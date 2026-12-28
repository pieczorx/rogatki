import {onBeforeUnmount, onMounted, ref, type Ref} from 'vue'
import type {AutoInfo} from '../../shared/protocol.ts'
import {PICK_MS} from '../../shared/jazda.ts'
import {act, ui, wheel} from '../state.ts'
import {world} from '../world.ts'
import {kat, liczba} from './slowa.ts'

/**
 * Moje auta stoją po całym kraju, a przeglądarka zna tylko te z okolicy.
 * O resztę pyta się serwer, co parę sekund, bo ktoś może właśnie jednym odjeżdżać.
 */
export function mojeAuta(): {auta: Ref<AutoInfo[] | null>; odswiez: () => Promise<void>} {
  const auta = ref<AutoInfo[] | null>(null)
  const odswiez = async (): Promise<void> => {
    const wynik = await act({t: 'auta'})
    if (wynik) auta.value = wynik.autos ?? []
  }
  let zegar = 0
  onMounted(() => {
    void odswiez()
    zegar = window.setInterval(odswiez, 3000)
  })
  onBeforeUnmount(() => clearInterval(zegar))
  return {auta, odswiez}
}

/** Zaczyna majstrować przy zamku i pokazuje, ile jeszcze trzeba wytrzymać */
export async function ukradnij(id: number): Promise<boolean> {
  if (!(await act({t: 'ukradnij', auto: id}))) return false
  const until = performance.now() + PICK_MS
  wheel.pick = until
  setTimeout(() => {
    if (wheel.pick === until) wheel.pick = null
  }, PICK_MS + 700)
  return true
}

/** Gdzie jest auto względem mnie; pole ma na oko dziesięć metrów */
export function gdzieAuto(a: AutoInfo): {napis: string; kat: number; far: number} {
  const {x, y} = world.autos.get(a.id) ?? a
  const me = ui.me ?? {x, y}
  const [dx, dy] = [x - me.x, y - me.y]
  const far = Math.hypot(dx, dy)
  return {far, kat: kat(dx, dy), napis: far < 2 ? 'tuż obok' : far >= 100 ? `${liczba(far / 100)} km stąd` : `${liczba(far) + '0'} m stąd`}
}

export function kierowca(a: AutoInfo): string | null {
  if (a.driver?.kind !== 'gracz') return null
  return a.driver.id === ui.me?.id ? 'Siedzisz w nim' : `Jedzie nim ${world.players.get(a.driver.id)?.info.name ?? 'ktoś obcy'}`
}
