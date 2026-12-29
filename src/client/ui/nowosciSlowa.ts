import {tr} from '../../shared/i18n/tlumacz.ts'
import type {Nowosc} from '../../shared/nowosci/index.ts'

export const RODZAJE: Record<Nowosc['rodzaj'], string> = {nowe: tr('Nowe'), lepsze: tr('Lepsze'), naprawione: tr('Naprawione')}
