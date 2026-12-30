// Atelier: własny Vite i jedna przeglądarka bez ekranu, wspólne dla nagrań, napisów i muzyki
import {spawn} from 'node:child_process'
import {createServer} from 'node:http'
import {join, resolve} from 'node:path'
import {przegladarka} from '../przegladarka.mjs'

export const REPO = resolve(import.meta.dirname, '../..')
/** Wszystko, co robi się samo i waży megabajty, leży poza repozytorium */
export const FOLDER = resolve(process.env.FILMY ?? join(REPO, '../../filmiki'))
const BIN = process.env.FFMPEG_BIN ?? join(REPO, '../../bin')
export const FFMPEG = join(BIN, 'ffmpeg')
export const FFPROBE = join(BIN, 'ffprobe')

const PORT = Number(process.env.VITE_PORT ?? 4840)
const STRONA = `http://localhost:${PORT}/studio/film.html`

const zyje = () =>
  fetch(STRONA).then(
    r => r.ok,
    () => false
  )

/** Uruchamia ffmpeg; `wejscie` to strumień klatek, a wynik to jego standardowe wyjście albo null */
export function ffmpeg(args, {wejscie = false, wyjscie = false, program = FFMPEG} = {}) {
  const p = spawn(program, program === FFMPEG ? ['-hide_banner', '-loglevel', 'error', '-y', ...args] : args, {
    stdio: [wejscie ? 'pipe' : 'ignore', wyjscie ? 'pipe' : 'ignore', 'pipe']
  })
  const czesci = []
  let bledy = ''
  p.stdout?.on('data', d => czesci.push(d))
  p.stderr.on('data', d => (bledy += d))
  const koniec = new Promise((ok, zle) => {
    p.on('error', zle)
    p.on('exit', kod => (kod ? zle(new Error(`ffmpeg ${kod}: ${bledy.slice(-1500)}`)) : ok({dane: Buffer.concat(czesci), log: bledy})))
  })
  return {p, koniec}
}

export async function otworz() {
  let vite = null
  if (!(await zyje())) {
    vite = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--clearScreen', 'false'], {
      cwd: REPO,
      env: {...process.env, VITE_PORT: String(PORT), VITE_CACHE: 'node_modules/.vite-film', BEZ_HMR: '1'},
      stdio: 'ignore'
    })
    for (let i = 0; i < 150 && !(await zyje()); i++) await new Promise(r => setTimeout(r, 200))
  }
  const browser = await przegladarka({
    channel: 'chrome',
    args: [
      '--use-angle=d3d11',
      '--enable-gpu',
      '--ignore-gpu-blocklist',
      '--mute-audio',
      '--disable-background-timer-throttling',
      '--disable-renderer-backgrounding'
    ]
  })
  const page = await browser.newPage({viewport: {width: 540, height: 960}})
  page.on('pageerror', e => console.log('[błąd strony]', e.stack ?? e.message))
  page.on('console', m => m.type() === 'error' && !m.text().includes('favicon') && console.log('[strona]', m.text().slice(0, 400)))
  // Pierwsze wejście każe Vite spakować zależności, a potem strona wczytuje się od nowa
  for (let proba = 0; ; proba++) {
    await page.goto(STRONA, {waitUntil: 'load', timeout: 60_000})
    try {
      await page.waitForFunction('window.film', null, {timeout: 25_000})
      break
    } catch (blad) {
      if (proba > 2) throw blad
    }
  }

  // Klatki idą zwykłym HTTP prosto na wejście ffmpeg: base64 przez protokół przeglądarki byłby kilka razy wolniejszy
  let odbiorca = null
  const serwer = createServer((req, res) => {
    res.setHeader('access-control-allow-origin', '*')
    if (req.method !== 'POST' || !odbiorca) return void res.writeHead(204, {'access-control-allow-headers': '*'}).end()
    const czesci = []
    req.on('data', d => czesci.push(d))
    req.on('end', () => {
      const dalej = () => res.end()
      if (odbiorca.write(Buffer.concat(czesci))) dalej()
      else odbiorca.once('drain', dalej)
    })
  })
  await new Promise(r => serwer.listen(0, '127.0.0.1', r))
  const adres = `http://127.0.0.1:${serwer.address().port}/`

  return {
    page,
    browser,
    adres,
    /** Podłącza wejście ffmpeg na czas `praca`, a potem je zamyka i czeka na plik */
    async tasma(args, praca) {
      const {p, koniec} = ffmpeg(args, {wejscie: true})
      p.stdin.on('error', () => undefined)
      odbiorca = p.stdin
      try {
        await Promise.race([praca(), koniec])
      } finally {
        odbiorca = null
        p.stdin.end()
      }
      await koniec
    },
    async zamknij() {
      serwer.close()
      await browser.close()
      vite?.kill()
    }
  }
}
