import {reactive} from 'vue'
import {buildingType} from '../../shared/catalog/buildings.ts'
import {tr} from '../../shared/i18n/tlumacz.ts'
import type {PlaceInfo} from '../../shared/protocol.ts'
import {sprawy} from '../misje.ts'
import {openPanel, toast} from '../state.ts'
import {trop, zdejmijZnacznik} from '../trop.ts'

/** Dokąd prowadzi strzałka w świecie i pinezka na mapie. Zna to tylko przeglądarka i tylko do końca spaceru. */
export const drogowskaz = reactive({cel: null as PlaceInfo | null})
/** Klucz w `sprawy.cel`, gdy strzałka prowadzi właśnie tam */
export const DROGOWSKAZ = 'drogowskaz'

export function prowadz(cel: PlaceInfo): void {
  drogowskaz.cel = cel
  sprawy.wybrana = DROGOWSKAZ
  if (trop.znacznik) zdejmijZnacznik()
  openPanel(null)
  toast(tr('Strzałka prowadzi: {co}. Na mapie też jest.', {co: tr(buildingType(cel.type).name)}), 'dobrze')
}
