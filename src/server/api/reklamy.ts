import type {Trasa} from './index.ts'
import {json} from './index.ts'

/**
 * /api/reklamy: czy ten gracz wyłączył reklamy. Przeglądarka pyta, zanim wczyta cokolwiek od Google, więc zakup zrobiony
 * na telefonie działa też na komputerze, i to od pierwszej strony.
 */
export const reklamy: Trasa = ({res, url, player}) => {
  if (url.pathname !== '/api/reklamy') return false
  json(res, 200, {bezReklam: player?.bezReklam === true})
  return true
}
