import przyjmowanie from './przyjmowanie.ts'
import type {Dict} from '../../tlumacz.ts'

/** Teksty wersji 0.9, każda część w swoim pliku */
export default {
  'Tego tu nie przyjmujemy': 'Not at this stop',
  'Każdy przystanek z rampą ma listę towarów, a ty odklikujesz te, których nie chcesz tam widzieć.':
    'Every stop that handles goods now has a list of them, and you switch off the ones you don’t want there.',
  ...przyjmowanie
} satisfies Dict
