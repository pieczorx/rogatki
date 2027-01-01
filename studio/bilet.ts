// Obrazek do udostępniania strony o bilecie: scena składu i ten sam papier, co na stronie. Zapisuje go scripts/og.ts.
//   ?jezyk=en|pl
import '@fontsource-variable/sofia-sans'
import '@fontsource-variable/sofia-sans-extra-condensed'
import '../src/strona/style/karton.css'
import {KROKOW} from '../src/strona/klient/bilet/okazy.ts'
import {CENA, TRESC_BILETU} from '../src/strona/tresc/bilet.ts'
import {kadr} from './landing.ts'

const lang = new URLSearchParams(location.search).get('jezyk') === 'pl' ? 'pl' : 'en'
const {hero} = TRESC_BILETU[lang]
document.querySelector('.karton')!.innerHTML =
  `<p class="marka">Wykolejka</p><h1>${hero.tytul}</h1><p class="zdanie">${hero.tekst}</p><p class="kwota"><b>${CENA[lang]}</b> ${hero.za}</p>`

// Ostatni wagon: wieża, rakieta i podnoszący się w tle szlaban mieszczą się obok biletu
const obraz = await kadr({scena: 'sklad', p: (KROKOW - 1.5) / KROKOW, szer: innerWidth, wys: innerHeight, gestosc: 1})
document.body.prepend(obraz)
await document.fonts.load('800 40px "Sofia Sans Extra Condensed Variable"', 'aż')
await document.fonts.ready
Object.assign(window, {makieta: {ready: true}})
