// Atelier filmów: scripts/film/film.mjs otwiera tę stronę bez ekranu i prosi o klatki. Zegar stoi, więc klatka może się liczyć dowolnie długo.
// Podgląd jednego kadru: /studio/film.html?ujecie=mina&t=1.5&gra=zamiera
import '@fontsource-variable/sofia-sans-extra-condensed'
import '@fontsource-variable/sofia-sans'
import {sequence} from '../src/shared/random.ts'
import {musicBus, Player} from '../src/client/audio/music.ts'
import {type Mood, TUNES} from '../src/client/audio/tunes.ts'
import {Plan} from '../src/strona/klient/landing/plan.ts'
import {Napisy, type PlanNapisow} from './film/napisy.ts'
import {Plac} from './film/plac.ts'
import {type Opcje, pelny, UJECIA} from './film/ujecia.ts'

const KROK = 1 / 30

let plan: Plan | null = null
let plac: Plac | null = null
const obraz = document.createElement('canvas')

function gotuj(szer: number, wys: number): [Plan, Plac] {
  plan ??= new Plan(obraz, 4096)
  plac ??= new Plac()
  if (obraz.width !== (szer | 1) || obraz.height !== (wys | 1)) plan.rozmiar(szer, wys)
  return [plan, plac]
}

/** Toczy ujęcie od `rozbieg` sekund wcześniej, nie rysując, żeby dym i gesty były takie jak w środku sceny */
function rozpedz(nazwa: string, od: number, o: Opcje): void {
  const u = UJECIA[nazwa]
  if (!u) throw new Error(`Nie ma ujęcia ${nazwa}`)
  Math.random = sequence(7)
  plac!.czysc()
  // Gesty zaczynają się w swojej chwili, więc skok w środek ujęcia musi je odegrać od początku
  const start = Math.min(0, od) - (u.rozbieg ?? 0.4)
  for (let t = start; t < od - KROK / 2; t += KROK) plac!.ustaw(pelny(u.kadr(t, o).stan), t, KROK)
}

function rysuj(nazwa: string, t: number, dt: number, o: Opcje): void {
  const {ujecie, nastroj, stan} = UJECIA[nazwa]!.kadr(t, o)
  const lampy = plac!.ustaw(pelny(stan), t, dt)
  plan!.rysuj(plac!.scene, ujecie, nastroj, lampy, t + 20)
}

interface Zlecenie {
  ujecie: string
  opcje?: Opcje
  /** Chwila ujęcia dla każdej klatki filmu; scenariusz robi z tego zwolnienia i przyspieszenia */
  czasy: readonly number[]
  szer: number
  wys: number
  /** Dokąd posłać piksele */
  adres: string
}

/** Wysyła klatki jedna po drugiej: następna liczy się, gdy poprzednia jest w drodze */
async function wyslij(adres: string, ile: number, klatka: (i: number) => Uint8Array<ArrayBuffer>): Promise<void> {
  let droga: Promise<unknown> = Promise.resolve()
  for (let i = 0; i < ile; i++) {
    const dane = klatka(i)
    await droga
    droga = fetch(adres, {method: 'POST', body: dane}).then(r => {
      if (!r.ok) throw new Error(`Odbiorca klatek: ${r.status}`)
    })
  }
  await droga
}

async function nagraj({ujecie, opcje = {}, czasy, szer, wys, adres}: Zlecenie): Promise<void> {
  const [p] = gotuj(szer, wys)
  rozpedz(ujecie, czasy[0]!, opcje)
  const gl = p.renderer.getContext() as WebGL2RenderingContext
  const bufory = [new Uint8Array(szer * wys * 4), new Uint8Array(szer * wys * 4)]
  await wyslij(adres, czasy.length, i => {
    rysuj(ujecie, czasy[i]!, i ? czasy[i]! - czasy[i - 1]! : 0, opcje)
    const b = bufory[i % 2]!
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    gl.readPixels(0, 0, szer, wys, gl.RGBA, gl.UNSIGNED_BYTE, b)
    return b
  })
}

/** Jeden kadr na podgląd, jako JPG w base64 */
function kadr({ujecie, t, opcje = {}, szer = 540, wys = 960}: {ujecie: string; t: number; opcje?: Opcje; szer?: number; wys?: number}): string {
  gotuj(szer * 2, wys * 2)
  rozpedz(ujecie, t, opcje)
  rysuj(ujecie, t, 0, opcje)
  const c = document.createElement('canvas')
  c.width = szer
  c.height = wys
  const x = c.getContext('2d')!
  x.imageSmoothingQuality = 'high'
  x.drawImage(obraz, 0, 0, szer, wys)
  return c.toDataURL('image/jpeg', 0.9).split(',')[1]!
}

/** Co montaż musi wiedzieć o ujęciach: długość, nazwane chwile i dźwięki przy tych opcjach */
const spis = (ujecie: string, opcje: Opcje = {}): unknown => {
  const u = UJECIA[ujecie]
  if (!u) throw new Error(`Nie ma ujęcia ${ujecie}`)
  // `odcisk` zmienia się razem z ujęciem, więc montaż wie, których nagrań nie trzeba powtarzać
  return {dlugosc: u.dlugosc, chwile: u.chwile ?? {}, dzwieki: u.dzwieki?.(opcje) ?? [], odcisk: u.kadr.toString() + String(u.rozbieg)}
}

async function napisy(o: PlanNapisow & {adres: string; klatki: number; fps: number}): Promise<void> {
  await czcionki()
  const n = new Napisy(o)
  await wyslij(o.adres, o.klatki, i => n.klatka(i / o.fps))
}

/** Podgląd samych napisów na szachownicy */
async function napis(o: PlanNapisow, t: number): Promise<string> {
  await czcionki()
  const n = new Napisy(o)
  n.klatka(t)
  return n.plotno.toDataURL('image/png').split(',')[1]!
}

const czcionki = (): Promise<unknown> =>
  Promise.all([
    document.fonts.load('800 80px "Sofia Sans Extra Condensed Variable"', 'ĄĆĘŁŃÓŚŹŻabc'),
    document.fonts.load('600 40px "Sofia Sans Variable"', 'ĄĆĘŁŃÓŚŹŻabc')
  ])

/** Muzyka gry zagrana bez głośników: stereo 16 bitów, 48 kHz. `cisza` pomija początek utworu. */
async function muzyka(mood: Mood, sekund: number, czesc = 0): Promise<string> {
  const ctx = new OfflineAudioContext(2, Math.ceil(sekund * 48_000), 48_000)
  const player = new Player(ctx, musicBus(ctx, ctx.destination), mood, 0.05, czesc)
  player.plan(sekund)
  const w = await ctx.startRendering()
  const [l, r] = [w.getChannelData(0), w.getChannelData(1)]
  const probki = new Int16Array(l.length * 2)
  for (let i = 0; i < l.length; i++) {
    probki[2 * i] = Math.max(-1, Math.min(1, l[i]!)) * 32_767
    probki[2 * i + 1] = Math.max(-1, Math.min(1, r[i]!)) * 32_767
  }
  const b = new Uint8Array(probki.buffer)
  let tekst = ''
  for (let i = 0; i < b.length; i += 32_768) tekst += String.fromCharCode(...b.subarray(i, i + 32_768))
  return btoa(tekst)
}

const film = {nagraj, kadr, spis, lista: () => Object.keys(UJECIA), napisy, napis, muzyka, tempo: (m: Mood) => ({tempo: TUNES[m].tempo, kroki: TUNES[m].stepsPerBar, naCwiartke: TUNES[m].stepsPerQuarter})}
export type Film = typeof film

const q = new URLSearchParams(location.search)
await czcionki()
if (q.has('ujecie')) {
  const opcje = Object.fromEntries(q) as Opcje
  gotuj(1080, 1920)
  rozpedz(q.get('ujecie')!, Number(q.get('t') ?? 0), opcje)
  rysuj(q.get('ujecie')!, Number(q.get('t') ?? 0), 0, opcje)
  document.body.append(obraz)
}
Object.assign(window, {film})
