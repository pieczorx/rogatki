import {loadLang} from './jezyk.ts'

// Słownik musi być na miejscu, zanim ruszy reszta, bo część napisów powstaje już przy ładowaniu plików
void loadLang(document.documentElement.lang).then(() => import('./start.ts'))
