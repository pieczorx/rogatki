// Lektor z ElevenLabs. Każda kwestia czyta się raz, trafia na dysk razem z czasem każdego słowa i drugi raz nic nie kosztuje.
//   node scripts/film/lektor.mjs policz              ile znaków zużyje komplet filmów i ile z tego jest już opłacone
//   node scripts/film/lektor.mjs glosy               głosy na koncie i polskie z biblioteki, z adresami próbek
//   node scripts/film/lektor.mjs proba ID ID ID      jedno zdanie każdym z głosów, do wyboru
//   node scripts/film/lektor.mjs czytaj [nazwa]      nagrywa brakujące kwestie jednego filmu albo wszystkich
// Klucz: zmienna ELEVENLABS_API_KEY albo wiersz ELEVENLABS_API_KEY=... w pliku .env folderu filmów. Skrypt nigdy go nie wypisuje.
// Tam samo można wpisać ELEVENLABS_VOICE_ID i ELEVENLABS_MODEL.
import {createHash} from 'node:crypto'
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {bezZnacznikow, scenariusze} from './scenariusze.mjs'
import {FFPROBE, ffmpeg, FOLDER} from './studio.mjs'

const API = process.env.ELEVENLABS_URL ?? 'https://api.elevenlabs.io'
const SKLAD = join(FOLDER, 'lektor')
/** Dolarów za tysiąc znaków w modelach v4, v3 i multilingual v2 (cennik API, grudzień 2026) */
const CENA = 0.08

function zPliku(nazwa) {
  const plik = join(FOLDER, '.env')
  if (!existsSync(plik)) return ''
  const wiersz = readFileSync(plik, 'utf8')
    .split(/\r?\n/)
    .find(w => w.trim().startsWith(`${nazwa}=`))
  return (
    wiersz
      ?.slice(wiersz.indexOf('=') + 1)
      .trim()
      .replace(/^["']|["']$/g, '') ?? ''
  )
}
const ustawienie = nazwa => process.env[nazwa] || zPliku(nazwa)
const klucz = () => ustawienie('ELEVENLABS_API_KEY')
export const maKlucz = () => klucz() !== ''
export const GLOS = () => ustawienie('ELEVENLABS_VOICE_ID')
const MODEL = () => ustawienie('ELEVENLABS_MODEL') || 'eleven_v4'

async function zapytaj(droga, cialo) {
  const k = klucz()
  if (!k) throw new Error('Brakuje klucza: wpisz ELEVENLABS_API_KEY=... w pliku .env folderu filmów')
  for (let proba = 0; ; proba++) {
    const r = await fetch(API + droga, {
      method: cialo ? 'POST' : 'GET',
      headers: {'xi-api-key': k, ...(cialo && {'content-type': 'application/json'})},
      ...(cialo && {body: JSON.stringify(cialo)})
    })
    if (r.ok) return r.json()
    const tekst = (await r.text()).replaceAll(k, '***').slice(0, 600)
    if ((r.status === 429 || r.status >= 500) && proba < 4) {
      await new Promise(ok => setTimeout(ok, 1500 * 2 ** proba))
      continue
    }
    throw Object.assign(new Error(`ElevenLabs ${r.status}: ${tekst}`), {status: r.status})
  }
}

/** Czasy znaków zamienione na czasy słów, z pominięciem znaczników i interpunkcji bez dźwięku */
export function slowaZeZnakow({characters, character_start_times_seconds: od, character_end_times_seconds: dokad}) {
  const slowa = []
  let nowe = null
  let wZnaczniku = false
  characters.forEach((z, i) => {
    if (z === '[') wZnaczniku = true
    if (wZnaczniku) {
      if (z === ']') wZnaczniku = false
      return
    }
    if (/\s/.test(z)) {
      nowe = null
      return
    }
    if (!nowe) slowa.push((nowe = {s: '', od: od[i], do: dokad[i]}))
    nowe.s += z
    // Kropka i przecinek trwają tyle co pauza po nich, a słowo ma zgasnąć razem z głosem
    if (/[\p{L}\p{N}]/u.test(z)) nowe.do = dokad[i]
  })
  return slowa.filter(w => /[\p{L}\p{N}]/u.test(w.s))
}

const dlugosc = async plik =>
  Number(
    (await ffmpeg(['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', plik], {program: FFPROBE, wyjscie: true}).koniec)
      .dane
  )

/** Ustawienia głosu, które brzmią jak człowiek, a nie jak spot: mniej stabilności to więcej życia */
const USTAWIENIA = {stability: 0.45, similarity_boost: 0.8, style: 0.35, use_speaker_boost: true, speed: 1.06}

const miejsce = (tekst, o) => {
  const opis = JSON.stringify([MODEL(), o.glos ?? GLOS(), {...USTAWIENIA, ...o.ustawienia}, tekst])
  return join(SKLAD, createHash('sha256').update(opis).digest('hex').slice(0, 20))
}

/** Gotowa kwestia z dysku albo null */
export function gotowa(tekst, o = {}) {
  const m = miejsce(tekst, o)
  return existsSync(`${m}.json`) && existsSync(`${m}.mp3`) ? {plik: `${m}.mp3`, ...JSON.parse(readFileSync(`${m}.json`, 'utf8'))} : null
}

/** Jedna kwestia: `przed` i `po` to sąsiednie zdania, dzięki którym intonacja się nie urywa */
export async function czytaj(tekst, o = {}) {
  const juz = gotowa(tekst, o)
  if (juz) return juz
  const glos = o.glos ?? GLOS()
  if (!glos) throw new Error('Wybierz głos: ELEVENLABS_VOICE_ID=... w .env (lista: node scripts/film/lektor.mjs glosy)')
  const model = MODEL()
  const cialo = {
    text: tekst,
    model_id: model,
    voice_settings: {...USTAWIENIA, ...o.ustawienia},
    seed: 7,
    ...(model !== 'eleven_multilingual_v2' && {language_code: 'pl'}),
    ...(o.przed && {previous_text: o.przed}),
    ...(o.po && {next_text: o.po})
  }
  // Lepszy dźwięk i zdania sąsiednie nie działają na każdym planie i w każdym modelu, więc w razie odmowy schodzimy o stopień
  const proby = [
    ['mp3_44100_192', cialo],
    ['mp3_44100_128', cialo],
    ['mp3_44100_128', {...cialo, previous_text: undefined, next_text: undefined}]
  ]
  let odp
  for (const [i, [format, c]] of proby.entries()) {
    try {
      odp = await zapytaj(`/v1/text-to-speech/${encodeURIComponent(glos)}/with-timestamps?output_format=${format}`, c)
      break
    } catch (blad) {
      if (i === proby.length - 1 || ![400, 403, 422].includes(blad.status)) throw blad
    }
  }
  mkdirSync(SKLAD, {recursive: true})
  const m = miejsce(tekst, o)
  // Dźwięk zapisuje się pierwszy: jest już zapłacony, nawet gdyby coś dalej się nie udało
  writeFileSync(`${m}.mp3`, Buffer.from(odp.audio_base64, 'base64'))
  const znaki = odp.alignment ?? odp.normalized_alignment
  if (!znaki) throw new Error('Odpowiedź bez czasów znaków: ten model ich nie podaje, ustaw ELEVENLABS_MODEL=eleven_multilingual_v2')
  writeFileSync(
    `${m}.json`,
    JSON.stringify({tekst, model, glos, znakow: tekst.length, slowa: slowaZeZnakow(znaki), dlugosc: await dlugosc(`${m}.mp3`)}, null, 1)
  )
  return gotowa(tekst, o)
}

// --- Bez klucza: cisza o długości, jaką zająłby głos ---

/** Żywo mówi się mniej więcej 15 znaków na sekundę, a przecinek i kropka to oddech */
export function naOko(tekst) {
  const slowa = []
  let t = 0.05
  for (const s of bezZnacznikow(tekst).split(' ')) {
    if (!/[\p{L}\p{N}]/u.test(s)) {
      t += 0.2
      continue
    }
    const same = s.replace(/[^\p{L}\p{N}]/gu, '')
    // „AI” czyta się „ej aj”
    const liter = same === 'AI' ? 5 : same.length
    const trwa = 0.075 + liter * 0.049
    slowa.push({s, od: t, do: t + trwa})
    t += trwa + 0.03 + (/[.!?…]["”»]?$/.test(s) ? 0.25 : /[,:;–]["”»]?$/.test(s) ? 0.12 : 0)
  }
  return {plik: null, slowa, dlugosc: slowa.at(-1).do + 0.06}
}

const kwestie = s => s.kwestie.filter(k => k.tekst)

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const [co, ...reszta] = process.argv.slice(2)
  if (co === 'policz') {
    // Ta sama kwestia w kilku filmach (choćby zakończenie) nagrywa się i kosztuje raz
    const osobne = new Map()
    let razem = 0
    for (const s of scenariusze()) {
      const n = kwestie(s).reduce((a, k) => a + k.tekst.length, 0)
      const o = {glos: s.glos, ustawienia: s.ustawieniaGlosu}
      for (const k of kwestie(s)) if (!gotowa(k.tekst, o)) osobne.set(miejsce(k.tekst, o), k.tekst.length)
      razem += n
      console.log(`${s.id}: ${n} znaków`)
    }
    const nowych = [...osobne.values()].reduce((a, n) => a + n, 0)
    console.log(`Razem ${razem} znaków, do nagrania ${nowych} (około ${((nowych / 1000) * CENA).toFixed(2)} USD według cennika API)`)
  } else if (co === 'glosy') {
    const {voices} = await zapytaj('/v2/voices?page_size=100')
    console.log('Na koncie:')
    for (const v of voices) {
      const pl = v.labels?.language === 'pl' || v.verified_languages?.some(j => j.language === 'pl')
      console.log(`  ${v.voice_id}  ${v.name}${pl ? '  [polski]' : ''}  ${v.category}  ${v.preview_url ?? ''}`)
    }
    // Biblioteka działa przez API dopiero na płatnym planie
    const {voices: polskie} = await zapytaj('/v1/shared-voices?language=pl&page_size=30&sort=usage_character_count_1y').catch(() => ({
      voices: []
    }))
    console.log('Polskie z biblioteki (przez API od planu Starter; najpierw „Add to my voices” na stronie):')
    for (const v of polskie)
      console.log(
        `  ${v.voice_id}  ${v.name}  ${[v.gender, v.age, v.descriptive, v.use_case].filter(Boolean).join(', ')}  ${v.preview_url ?? ''}`
      )
  } else if (co === 'proba') {
    if (!reszta.length) throw new Error('Podaj identyfikatory głosów')
    const zdanie = 'Szlaban opadł z przodu, szlaban opadł z tyłu. Pan Zenek postanowił poczekać.'
    for (const glos of reszta) console.log((await czytaj(zdanie, {glos})).plik)
  } else if (co === 'czytaj') {
    for (const s of scenariusze(reszta[0])) {
      const lista = kwestie(s)
      for (const [i, k] of lista.entries()) {
        const o = {glos: s.glos, ustawienia: s.ustawieniaGlosu, przed: lista[i - 1]?.tekst, po: lista[i + 1]?.tekst}
        const byla = gotowa(k.tekst, o)
        await czytaj(k.tekst, o)
        console.log(`${s.id} ${i + 1}/${lista.length} ${byla ? 'było' : 'nagrane'}`)
      }
    }
  } else throw new Error('Użycie: node scripts/film/lektor.mjs policz | glosy | proba <id...> | czytaj [nazwa]')
}
