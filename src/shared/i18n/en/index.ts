import type {Dict} from '../tlumacz.ts'
import budynki from './budynki.ts'
import ekran from './ekran.ts'
import panele from './panele.ts'
import pojazdy from './pojazdy.ts'
import rzeczy from './rzeczy.ts'
import serwer from './serwer.ts'
import start from './start.ts'
import swiat from './swiat.ts'

/** Angielski słownik gry. Żarty są przerobione, a nie przełożone słowo w słowo. */
export default {...ekran, ...panele, ...serwer, ...pojazdy, ...budynki, ...rzeczy, ...swiat, ...start} satisfies Dict
