import {onBeforeUnmount, onMounted, ref, type Ref} from 'vue'
import type {Point} from '../../shared/geo.ts'
import {tr} from '../../shared/i18n/tlumacz.ts'
import type {AutoInfo} from '../../shared/protocol.ts'
import {PICK_MS} from '../../shared/jazda.ts'
import {act, ui, wheel} from '../state.ts'
import {world} from '../world.ts'
import {kat} from './slowa.ts'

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

/** Gdzie coś jest względem mnie; pole ma na oko dziesięć metrów */
export function gdzie({x, y}: Point): {napis: string; kat: number; far: number} {
  const me = ui.me ?? {x, y}
  const [dx, dy] = [x - me.x, y - me.y]
  const far = Math.hypot(dx, dy)
  const napis =
    far < 2 ? tr('tuż obok') : far >= 100 ? tr('{n} km stąd', {n: Math.round(far / 100)}) : tr('{n} m stąd', {n: Math.round(far) * 10})
  return {far, kat: kat(dx, dy), napis}
}
export const gdzieAuto = (a: AutoInfo): ReturnType<typeof gdzie> => gdzie(world.autos.get(a.id) ?? a)

export function kierowca(a: AutoInfo): string | null {
  if (a.driver?.kind !== 'gracz') return null
  if (a.driver.id === ui.me?.id) return tr('Siedzisz w nim')
  const kto = world.players.get(a.driver.id)?.info.name
  return kto ? tr('Jedzie nim {kto}', {kto}) : tr('Jedzie nim ktoś obcy')
}
