import {przemianuj} from '../shared/przenosiny.ts'
import type {Wiesc} from '../shared/wiki.ts'
import {loadLang} from './jezyk.ts'

przemianuj()
const ramka = window.frameElement
// Druga gra w oknie wiki w środku gry grałaby tą samą postacią, więc kto tu trafi, wraca do pierwszej
if (ramka?.matches('[data-wiki]')) ramka.dispatchEvent(new CustomEvent<Wiesc>('wiki', {detail: {co: 'zamknij'}}))
// Słownik musi być na miejscu, zanim ruszy reszta, bo część napisów powstaje już przy ładowaniu plików
else void loadLang(document.documentElement.lang).then(() => import('./start.ts'))
