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
const krok = (u, limit, gosc) => ({scena: 'opowiesc', u, t: 2, limit, ...(gosc && {gosc})})
const EKSPONATY = ['drezyna', 'kon', 'pm36', 'tandem', 'maluch', 'lodz-805na', 'motocykl', 'traktorek']
const STATKI = ['tratwa', 'zkw', 'perlowka', 'titanik', 'zakleszczony', 'lotniskowiec']
const kadry = {
  'opowiesc-laka': krok(0.3, {poziom: 150, pion: 58}),
  'opowiesc-przymierzalnia': krok(1.5),
  'opowiesc-rogatki': krok(2.5),
  // Tablica stoi w obrazie, więc każdy język ma swoją wieś; te same nazwy są w `tresc/landing.ts`
  'opowiesc-wies-pl': krok(3.5, undefined, {nazwa: 'Gdzieś Dolne'}),
  'opowiesc-wies-en': krok(3.5, undefined, {nazwa: 'Little Faffing'}),
  'opowiesc-miasto': krok(4.5, miasto),
  'opowiesc-wezel': krok(5.5, miasto),
  'opowiesc-pogoda': krok(6.5, miasto),
  'opowiesc-port': krok(7.5, miasto),
  'opowiesc-noc': krok(8.6, miasto),
  ...Object.fromEntries(EKSPONATY.map(id => [`garaz-${id}`, {scena: 'garaz', p: 0.5, wybor: id}])),
  'podroz-1': {scena: 'podroz', p: 0.125},
  'podroz-2': {scena: 'podroz', p: 0.375},
  'podroz-3': {scena: 'podroz', p: 0.625},
  'podroz-4': {scena: 'podroz', p: 0.875},
  peron: {scena: 'peron', p: 0.5},
  'kraksa-1': {scena: 'kraksa', p: 0.3},
  'kraksa-2': {scena: 'kraksa', p: 0.5},
  'kraksa-3': {scena: 'kraksa', p: 0.9},
  final: {scena: 'final', p: 0.85, limit: miasto}
}
const zadania = Object.entries(kadry).flatMap(([nazwa, {limit, ...o}]) => [
  {nazwa: `${nazwa}-poziom`, o: {...o, szer: 1920, wys: 1200, gestosc: 1.5, limit: limit?.poziom ?? 150}},
  {nazwa: `${nazwa}-pion`, o: {...o, szer: 780, wys: 1688, gestosc: 1.5, limit: limit?.pion ?? 80}}
])
for (const id of ['krowa', 'misje', 'granica', 'baner', 'poscig', 'cudzy']) zadania.push({nazwa: `karta-${id}`, o: {karta: id, limit: 70}})
for (const id of EKSPONATY) zadania.push({nazwa: `ikona-${id}`, o: {ikona: id}})
for (const id of STATKI) zadania.push({nazwa: `statek-${id}`, o: {ikona: id, szer: 256, wys: 128}})
for (const id of ['jaskinia', 'szlaban', 'parowoz', 'pierog']) zadania.push({nazwa: `stroj-${id}`, o: {portret: id}})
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
