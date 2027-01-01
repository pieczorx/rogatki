// Zrzuty z prawdziwej gry do działu „Komputer, telefon, pad”: docs/zrzuty/{gra,telefon}-{pl,en}.jpg.
//   node scripts/landing-gra.mjs [nazwa...]
// Sam stawia pokazowe miasto w osobnej bazie i sam je gasi; potrzebuje tylko scripts/foto-serwer.mjs.
// Potem `node scripts/landing-obrazy.mjs gra` robi z nich obrazki strony.
import {spawn, spawnSync} from 'node:child_process'
import {rmSync} from 'node:fs'
import {resolve} from 'node:path'
import {hourAt, weatherAt, yearAt} from '../src/shared/climate.ts'

const BAZA = 'dane/pokaz.db'
const {VITE_PORT = '4764', SERVER_PORT = '4765', FOTO_PORT = '4790'} = process.env
const strona = `http://localhost:${VITE_PORT}`
const tylko = process.argv.slice(2)
const zdjecia = [
  {nazwa: 'gra-pl', adres: '/graj?graj', width: 1280, height: 800},
  {nazwa: 'gra-en', adres: '/en/play?graj', width: 1280, height: 800},
  {nazwa: 'telefon-pl', adres: '/graj?graj', width: 390, height: 844, phone: true},
  {nazwa: 'telefon-en', adres: '/en/play?graj', width: 390, height: 844, phone: true}
].filter(z => !tylko.length || tylko.includes(z.nazwa))

/** Pogodny poranek w porze kwitnienia, i to taki, który potrwa do ostatniego zdjęcia */
function poranek() {
  const ladnie = t => {
    const h = hourAt(t)
    return h > 8 && h < 13 && yearAt(t).bloom > 0.9 && weatherAt(t).kind === 'slonce' && weatherAt(t).clouds < 0.2
  }
  for (let t = Date.now(); ; t += 10_000) if ([0, 45, 90, 135, 180].every(s => ladnie(t + s * 1000))) return t
}
const przesun = `const t=Date.now.bind(Date);Date.now=()=>t()+${poranek() - Date.now()}`
const env = {
  ...process.env,
  VITE_PORT,
  SERVER_PORT,
  HOST: '127.0.0.1',
  DANE: BAZA,
  BEZ_HMR: '1',
  NODE_OPTIONS: `--import=data:text/javascript,${encodeURIComponent(przesun)}`
}

/** Działa w przeglądarce: gra otwiera się w ramce, bo dopiero wtedy da się najpierw wpisać klucz, a potem ustawić kamerę */
async function wejdz({adres, telefon}) {
  // Tym kluczem scripts/makieta.ts wpuszcza do gry jako właściciela miasta
  localStorage.setItem('wykolejka-klucz', 'makieta-postac-0')
  localStorage.setItem('wykolejka-profil', JSON.stringify({name: 'Kanapka', country: '', sound: 0, music: 0, quality: 'wysoka'}))
  document.body.innerHTML = '<iframe style="position:fixed;inset:0;z-index:999;width:100%;height:100%;border:0"></iframe>'
  const ramka = document.querySelector('iframe')
  ramka.src = adres
  const gra = () => ramka.contentWindow.wykolejka
  for (let i = 0; i < 80 && gra()?.ui.phase !== 'gra'; i++) await new Promise(r => setTimeout(r, 250))
  Object.assign(gra().stage, {distance: telefon ? 44 : 40, yaw: 0.72})
  return gra().ui.phase
}

for (const koniec of ['', '-shm', '-wal']) rmSync(BAZA + koniec, {force: true})
spawnSync(process.execPath, ['scripts/makieta.ts'], {env: {...env, BAZA}, stdio: ['ignore', 'ignore', 'inherit']})
const dzieci = [['src/server/index.ts'], ['node_modules/vite/bin/vite.js']].map(args =>
  spawn(process.execPath, args, {env, stdio: 'ignore'})
)
try {
  for (let i = 0; i < 60; i++) {
    if (
      await fetch(`${strona}/kontakt`)
        .then(r => r.ok)
        .catch(() => false)
    )
      break
    await new Promise(r => setTimeout(r, 1000))
  }
  for (const {nazwa, adres, ...okno} of zdjecia) {
    const odpowiedz = await fetch(`http://127.0.0.1:${FOTO_PORT}`, {
      method: 'POST',
      body: JSON.stringify({
        url: `${strona}/kontakt`,
        file: resolve(`docs/zrzuty/${nazwa}.jpg`),
        ...okno,
        wait: '',
        delay: 9000,
        js: `(${wejdz})(${JSON.stringify({adres, telefon: okno.phone})})`
      })
    })
    const {ok, result, error, logs} = await odpowiedz.json()
    console.log(nazwa, ok ? result : `NIE WYSZŁO: ${error}`, (logs ?? []).join('\n'))
    if (!ok) process.exitCode = 1
  }
} finally {
  for (const d of dzieci) d.kill()
}
