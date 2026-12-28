import {reactive} from 'vue'
import {buildingType} from '../../shared/catalog/buildings.ts'
import {tr} from '../../shared/i18n/tlumacz.ts'
import type {PlaceInfo} from '../../shared/protocol.ts'
import {openPanel, toast} from '../state.ts'

/** Dokąd prowadzi strzałka w świecie i pinezka na mapie. Zna to tylko przeglądarka i tylko do końca spaceru. */
export const drogowskaz = reactive({cel: null as PlaceInfo | null})

export function prowadz(cel: PlaceInfo): void {
  drogowskaz.cel = cel
  openPanel(null)
  toast(tr('Strzałka prowadzi: {co}. Na mapie też jest.', {co: tr(buildingType(cel.type).name)}), 'dobrze')
}
