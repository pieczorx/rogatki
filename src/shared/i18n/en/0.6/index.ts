import panel from './panel.ts'
import wiki from './wiki.ts'
import type {Dict} from '../../tlumacz.ts'

/** Teksty wersji 0.6, każda część w swoim pliku */
export default {
  ...panel,
  ...wiki
} satisfies Dict
