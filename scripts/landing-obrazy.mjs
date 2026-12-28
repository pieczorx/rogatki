// Obrazy strony głównej z tych samych scen, które ożywają w przeglądarce.
//   node scripts/landing-obrazy.mjs [początek nazwy...]    np. hero karta-krowa
// Potrzebuje strony z `npm run dev` (ROGATKI, domyślnie http://localhost:4700) i scripts/foto-serwer.mjs.
import {mkdirSync, writeFileSync} from 'node:fs'
import {resolve} from 'node:path'

const DOKAD = 'public/obrazy/landing'
const strona = process.env.ROGATKI ?? 'http://localhost:4700'
const tylko = process.argv.slice(2)
mkdirSync(DOKAD, {recursive: true})

// W mieście jest tysiąc okien, więc przy zwykłej wadze zostaje z nich kasza
const miasto = {poziom: 230, pion: 115}
const kadry = {
  hero: {scena: 'hero', limit: {poziom: 158, pion: 59}},
  'imperium-1': {scena: 'imperium', p: 0.08},
  'imperium-2': {scena: 'imperium', p: 0.29},
  'imperium-3': {scena: 'imperium', p: 0.5, limit: miasto},
  'imperium-4': {scena: 'imperium', p: 0.7, limit: miasto},
  'imperium-5': {scena: 'imperium', p: 0.95, limit: miasto},
  ...Object.fromEntries(
    ['drezyna', 'pm36', 'en57', 'lodz-805na', 'maluch', 'lambo'].map(id => [`garaz-${id}`, {scena: 'garaz', p: 0.5, wybor: id}])
  ),
  'podroz-1': {scena: 'podroz', p: 0.125},
  'podroz-2': {scena: 'podroz', p: 0.375},
  'podroz-3': {scena: 'podroz', p: 0.625},
  'podroz-4': {scena: 'podroz', p: 0.875},
  peron: {scena: 'peron', p: 0.5},
  'kraksa-1': {scena: 'kraksa', p: 0.3},
  'kraksa-2': {scena: 'kraksa', p: 0.5},
  'kraksa-3': {scena: 'kraksa', p: 0.9},
  final: {scena: 'final', p: 0.85}
}
const zadania = Object.entries(kadry).flatMap(([nazwa, {limit, ...o}]) => [
  {nazwa: `${nazwa}-poziom`, o: {...o, szer: 1920, wys: 1200, gestosc: 1.5, limit: limit?.poziom ?? 150}},
  {nazwa: `${nazwa}-pion`, o: {...o, szer: 780, wys: 1688, gestosc: 1.5, limit: limit?.pion ?? 80}}
])
for (const id of ['krowa', 'cudzy', 'handel', 'poscig', 'sniezki', 'telefon'])
  zadania.push({nazwa: `karta-${id}`, o: {karta: id, limit: 70}})
for (const id of ['drezyna', 'pm36', 'en57', 'lodz-805na', 'maluch', 'lambo']) zadania.push({nazwa: `ikona-${id}`, o: {ikona: id}})
for (const nr of [1, 2]) zadania.push({nazwa: `parada-${nr}`, o: {parada: nr, limit: 110}})
// Zrzuty z prawdziwej gry, osobne dla każdego języka: docs/zrzuty/<plik>.jpg, 1280×800 i 520×1125
const zrzuty = {en: {komputer: 'gra-en', telefon: 'telefon-en'}, pl: {komputer: 'gra-pl', telefon: 'telefon-pl'}}
for (const [jezyk, {komputer, telefon}] of Object.entries(zrzuty))
  zadania.push(
    {nazwa: `gra-komputer-${jezyk}`, o: {zrzut: komputer, limit: 160}},
    {nazwa: `gra-telefon-${jezyk}`, o: {zrzut: telefon, limit: 70}}
  )

for (const {nazwa, o} of zadania) {
  if (tylko.length && !tylko.some(t => nazwa.startsWith(t))) continue
  const odpowiedz = await fetch(`http://127.0.0.1:${process.env.FOTO_PORT ?? 4790}`, {
    method: 'POST',
    body: JSON.stringify({
      url: `${strona}/pl/kontakt`,
      file: resolve('.podglad/landing-obrazy.png'),
      wait: '',
      js: `import('/studio/landing.ts').then(m => m.plik(${JSON.stringify(o)}))`
    })
  })
  const {ok, result, error} = await odpowiedz.json()
  if (!ok) {
    console.log(nazwa, 'NIE WYSZŁO:', error)
    process.exitCode = 1
    continue
  }
  const dane = Buffer.from(result.dane, 'base64')
  writeFileSync(`${DOKAD}/${nazwa}.webp`, dane)
  console.log(`${nazwa}.webp`, `${Math.round(dane.length / 1000)} KB`, `jakość ${result.jakosc.toFixed(2)}`)
}
