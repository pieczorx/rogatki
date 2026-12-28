// Obrazek 1200×630 strony głównej: jej pierwszy plakat i hasło, więc najpierw scripts/landing-obrazy.mjs, potem scripts/og.ts.
//   ?jezyk=en|pl
import '@fontsource-variable/sofia-sans-extra-condensed'
import {TRESC} from '../src/strona/tresc/landing.ts'

const jezyk = new URLSearchParams(location.search).get('jezyk') === 'en' ? 'en' : 'pl'
const slowa = [...TRESC[jezyk].hero.tytul, {en: 'Free in your browser', pl: 'Za darmo w przeglądarce'}[jezyk]]
document.querySelectorAll('.slowa > *, .plakietka').forEach((el, i) => (el.textContent = slowa[i]!))
await document.fonts.load('870 40px "Sofia Sans Extra Condensed Variable"', 'aż')
await Promise.all([...document.images].map(i => i.decode()))
Object.assign(window, {makieta: {ready: true}})
