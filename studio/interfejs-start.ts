import {loadLang} from '../src/client/jezyk.ts'

/** Stałe napisy panele biorą przy wczytaniu, więc słownik musi być przed nimi: ?jezyk=en */
const jezyk = new URLSearchParams(location.search).get('jezyk')
if (jezyk) await loadLang(jezyk)
await import('./interfejs.ts')
