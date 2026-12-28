import {addressOf} from '../shared/i18n/adresy.ts'
import {isLang, type LangId, SOURCE} from '../shared/i18n/jezyki.ts'
import {type Dict, install, setLang} from '../shared/i18n/tlumacz.ts'
import {COOKIE} from '../strona/pasek.ts'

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

/** Ta sama gra w innym języku. Parametry adresu zostają, bo to nimi steruje się w testach. */
export const gameIn = (id: LangId): string => addressOf('gra', id) + location.search

/** Wybór pamięta to samo cookie co na stronie, więc nikt nie zapyta drugi raz */
export const rememberLang = (id: LangId): void => {
  document.cookie = `${COOKIE}=${id}; max-age=31536000; path=/; samesite=lax`
}
