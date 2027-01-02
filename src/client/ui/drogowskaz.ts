import {reactive} from 'vue'
import {buildingType} from '../../shared/catalog/buildings.ts'
import {tr} from '../../shared/i18n/tlumacz.ts'
import type {PlaceInfo} from '../../shared/protocol.ts'
import {sprawy} from '../misje.ts'
import {actions, openPanel, toast, ui} from '../state.ts'
import {trop, zdejmijZnacznik} from '../trop.ts'

/** Budynek albo miejsce na niego; `nazwa` zastępuje nazwę budynku, którego jeszcze tam nie ma */
export type Cel = PlaceInfo & {nazwa?: string}

/** Dokąd prowadzi strzałka w świecie i pinezka na mapie. Zna to tylko przeglądarka i tylko do końca spaceru. */
export const drogowskaz = reactive({cel: null as Cel | null})
/** Klucz w `sprawy.cel`, gdy strzałka prowadzi właśnie tam */
export const DROGOWSKAZ = 'drogowskaz'

/** Zwykłe miejsce bez budynku, na przykład przystanek zajęty przez gołębie */
const MIEJSCE = 'miejsce'
export const rozmiarCelu = (cel: Cel): number => (cel.type === MIEJSCE ? 2 : buildingType(cel.type).size)
export const nazwaCelu = (cel: Cel): string => cel.nazwa ?? tr(buildingType(cel.type).name)
export const prowadziDo = (cel: Cel | null): boolean => cel !== null && drogowskaz.cel?.x === cel.x && drogowskaz.cel.y === cel.y

export function prowadz(cel: Cel): void {
  drogowskaz.cel = cel
  sprawy.wybrana = DROGOWSKAZ
  if (trop.znacznik) zdejmijZnacznik()
  openPanel(null)
  // Mapa pokazywała cel z góry, a teraz trzeba widzieć własne nogi i strzałkę. Cel bywa w miejscu, którego jeszcze nie odkryto.
  if (ui.me) actions.lookAt(ui.me.x, ui.me.y, 0)
  const co = {co: nazwaCelu(cel)}
  // Pasażerowi strzałka nie leży przy nogach, więc obietnica, że już prowadzi, byłaby nieprawdą
  toast(ui.me?.riding != null ? tr('{co}: wysiądź, a strzałka poprowadzi.', co) : tr('Strzałka prowadzi: {co}. Na mapie też jest.', co), 'dobrze')
}

export const doMiejsca = (x: number, y: number, nazwa: string): void => prowadz({id: 0, type: MIEJSCE, x, y, nazwa})
