import {isLang, type LangId, SOURCE} from '../shared/i18n/jezyki.ts'
import {type Dict, install, setLang} from '../shared/i18n/tlumacz.ts'

const DICTS: Record<LangId, () => Promise<{default: Dict}>> = {
  en: () => import('../shared/i18n/en/index.ts'),
  pl: async () => ({default: {}})
}

/** Język gry to język dokumentu. Słownik pobiera się tylko temu, kto go potrzebuje. */
export async function loadLang(wanted: string): Promise<void> {
  const id = isLang(wanted) ? wanted : SOURCE
  install(id, (await DICTS[id]()).default)
  setLang(id)
}
