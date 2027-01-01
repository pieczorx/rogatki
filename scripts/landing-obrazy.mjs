// Obrazy strony głównej i strony o bilecie z tych samych scen, które ożywają w przeglądarce.
//   node scripts/landing-obrazy.mjs [początek nazwy...]    np. hero karta-krowa
// Potrzebuje strony z `npm run dev` (WYKOLEJKA, domyślnie http://localhost:4700) i scripts/foto-serwer.mjs.
import {mkdirSync, writeFileSync} from 'node:fs'
import {resolve} from 'node:path'

const DOKAD = 'public/obrazy/landing'
const strona = process.env.WYKOLEJKA ?? 'http://localhost:4700'
const tylko = process.argv.slice(2)
mkdirSync(DOKAD, {recursive: true})

// W mieście jest tysiąc okien, więc przy zwykłej wadze zostaje z nich kasza
const miasto = {poziom: 230, pion: 115}
const EKSPONATY = ['drezyna', 'kon', 'pm36', 'tandem', 'maluch', 'lodz-805na', 'motocykl', 'traktorek']
const STATKI = ['tratwa', 'zkw', 'perlowka', 'titanik', 'zakleszczony', 'lodolamacz']
const kadry = {
  hero: {scena: 'hero', p: 0, t: 0, limit: {poziom: 190, pion: 58}},
  ...Object.fromEntries(
    [0.1, 0.3, 0.5, 0.7, 0.95].map((p, i) => [`imperium-${i + 1}`, {scena: 'imperium', p, t: 1, limit: i > 2 ? miasto : undefined}])
  ),
  port: {scena: 'port', p: 0.5, t: 1, limit: miasto},
  ...Object.fromEntries(EKSPONATY.map(id => [`garaz-${id}`, {scena: 'garaz', p: 0.5, wybor: id}])),
  'podroz-1': {scena: 'podroz', p: 0.125},
  'podroz-2': {scena: 'podroz', p: 0.375},
  'podroz-3': {scena: 'podroz', p: 0.625},
  'podroz-4': {scena: 'podroz', p: 0.875},
  peron: {scena: 'peron', p: 0.5},
  'kraksa-1': {scena: 'kraksa', p: 0.3},
  'kraksa-2': {scena: 'kraksa', p: 0.5},
  'kraksa-3': {scena: 'kraksa', p: 0.9},
  final: {scena: 'final', p: 0.85, limit: miasto},
  // Strona o bilecie: powitanie, siedem okazów i podniesiony szlaban, a osobno noc po ostatnim dniu biletu
  ...Object.fromEntries(Array.from({length: 9}, (_, i) => [`sklad-${i + 1}`, {scena: 'sklad', p: i && (i + 0.5) / 9, t: 0}])),
  'bilet-zostaje': {scena: 'zostaje', p: 0, t: 0}
}
const zadania = Object.entries(kadry).flatMap(([nazwa, {limit, ...o}]) => [
  {nazwa: `${nazwa}-poziom`, o: {...o, szer: 1920, wys: 1200, gestosc: 1.5, limit: limit?.poziom ?? 150}},
  {nazwa: `${nazwa}-pion`, o: {...o, szer: 780, wys: 1688, gestosc: 1.5, limit: limit?.pion ?? 80}}
])
for (const id of ['krowa', 'misje', 'granica', 'baner', 'poscig', 'cudzy']) zadania.push({nazwa: `karta-${id}`, o: {karta: id, limit: 70}})
for (const id of EKSPONATY) zadania.push({nazwa: `ikona-${id}`, o: {ikona: id}})
for (const id of STATKI) zadania.push({nazwa: `statek-${id}`, o: {ikona: id, szer: 256, wys: 128}})
for (const id of ['jaskinia', 'szlaban', 'parowoz']) zadania.push({nazwa: `stroj-${id}`, o: {portret: id}})
for (const nr of [1, 2, 3]) zadania.push({nazwa: `parada-${nr}`, o: {parada: nr, limit: 110}})
// Zrzuty z prawdziwej gry, osobne dla każdego języka: docs/zrzuty/<plik>.jpg robi scripts/landing-gra.mjs
const zrzuty = {en: {komputer: 'gra-en', telefon: 'telefon-en'}, pl: {komputer: 'gra-pl', telefon: 'telefon-pl'}}
for (const [jezyk, {komputer, telefon}] of Object.entries(zrzuty))
  zadania.push(
    {nazwa: `gra-komputer-${jezyk}`, o: {zrzut: komputer, limit: 160}},
    {nazwa: `gra-telefon-${jezyk}`, o: {zrzut: telefon, szer: 520, limit: 90}}
  )

for (const {nazwa, o} of zadania) {
  if (tylko.length && !tylko.some(t => nazwa.startsWith(t))) continue
  const odpowiedz = await fetch(`http://127.0.0.1:${process.env.FOTO_PORT ?? 4790}`, {
    method: 'POST',
    body: JSON.stringify({
      url: `${strona}/kontakt`,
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
