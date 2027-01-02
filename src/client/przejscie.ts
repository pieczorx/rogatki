import {reactive, watch} from 'vue'
import {wybierzWiadukt} from './plany/wiadukt.ts'
import {type Nad, ui} from './state.ts'

/**
 * Propozycja „wiadukt zamiast przejazdu” zmienia się z każdym polem pod wskaźnikiem, a żeby w nią kliknąć, trzeba przez te pola
 * przejechać. Dlatego zostaje na chwilę, choćby trasa pod wskaźnikiem była już inna.
 */

/** Tyle przycisk czeka, gdy wskaźnik zszedł z miejsca, którego dotyczył */
const TRZYMA = 6000
/** Inna przeszkoda wchodzi na przycisk dopiero wtedy, gdy wskaźnik się na niej zatrzyma */
const STOI = 400

export const przejscie = reactive({nad: null as Nad | null})

const klucz = (nad: Nad | null | undefined): string => (nad ? `${nad.at.x} ${nad.at.y} ${nad.dir & 3}` : '')
let zegar: ReturnType<typeof setTimeout> | undefined
function ustaw(nad: Nad | null, po: number): void {
  clearTimeout(zegar)
  if (!po) przejscie.nad = nad
  else zegar = setTimeout(() => (przejscie.nad = nad), po)
}

watch(
  () => ui.plan?.nad ?? null,
  nad => {
    const ten = klucz(przejscie.nad)
    if (klucz(nad) === ten) ustaw(nad, 0)
    else if (nad) ustaw(nad, ten ? STOI : 0)
    else if (ten) ustaw(null, TRZYMA)
  },
  {flush: 'sync'}
)
// Z innym narzędziem w ręku propozycja traci sens od razu
watch(
  () => ui.tool,
  () => ustaw(null, 0),
  {flush: 'sync'}
)

/** Menu wiaduktów dla miejsca z przycisku; false, gdy nie ma czego przeskakiwać */
export function wezWiadukt(): boolean {
  const {nad} = przejscie
  if (!nad || !ui.tool) return false
  wybierzWiadukt({at: {...nad.at}, dir: nad.dir})
  return true
}
