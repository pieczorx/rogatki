import {shallowRef} from 'vue'
import type {BanerInfo, Powod} from '../shared/banery.ts'
import {ozdobaType} from '../shared/catalog/ozdoby.ts'
import {GRAFIKA_MAX} from '../shared/catalog/tablice.ts'
import {tr} from '../shared/i18n/tlumacz.ts'
import {secretKey} from './profile.ts'
import {ui} from './state.ts'
import {pytaj} from './uslugi.ts'
import {world} from './world.ts'

/** Własne banery; null, dopóki serwer nie odpowie */
export const moje = shallowRef<BanerInfo[] | null>(null)

export async function odswiez(): Promise<void> {
  moje.value = (await pytaj<{banery: BanerInfo[]}>('/api/banery/moje')).banery
  for (const b of moje.value) void naSwiecie(b)
}

const post = (path: string, body?: BodyInit): Promise<unknown> => pytaj(`/api/banery/${path}`, {method: 'POST', ...(body && {body})})
/** Bez numeru powstaje nowy szkic, a z numerem baner dostaje nową grafikę */
export const wgraj = async (type: string, plik: Blob, id?: number): Promise<BanerInfo> =>
  ((await post(`wgraj?typ=${type}${id === undefined ? '' : `&baner=${id}`}`, plik)) as {baner: BanerInfo}).baner
export const zdejmij = (id: number): Promise<unknown> => post(`${id}/zdejmij`)
export const wyrzuc = (id: number): Promise<unknown> => pytaj(`/api/banery/${id}`, {method: 'DELETE'})
export const zglos = (ozdoba: number, why: Powod): Promise<unknown> => post('zglos', JSON.stringify({ozdoba, why}))

// --- Podgląd własnej grafiki ---

const podglady = new Map<string, Promise<string>>()

/** Adres własnej grafiki, także takiej, której nikt jeszcze nie zatwierdził: serwer daje ją tylko za okazaniem klucza */
export function mojaGrafika({id, picture}: BanerInfo): Promise<string> {
  if (!picture) return Promise.reject(new Error('pusty'))
  let adres = podglady.get(picture)
  if (!adres) {
    adres = fetch(`/api/banery/${id}/podglad`, {headers: {authorization: `Bearer ${secretKey()}`}}).then(async r => {
      if (!r.ok) throw new Error(String(r.status))
      return URL.createObjectURL(await r.blob())
    })
    podglady.set(picture, adres)
    adres.catch(() => podglady.delete(picture))
  }
  return adres
}

/** Właściciel widzi czekającą grafikę od razu na swoim miejscu, a wszyscy inni dopiero po akceptacji */
async function naSwiecie(b: BanerInfo): Promise<void> {
  if (b.ozdoba === null || (b.state !== 'czeka' && b.state !== 'zmiana')) return
  const image = await mojaGrafika(b).catch(() => null)
  const o = world.ozdoby.get(b.ozdoba)
  if (image && o && o.image !== image) world.putOzdoby([{...o, image}])
}

let budzik = 0
function zaChwile(): void {
  clearTimeout(budzik)
  budzik = window.setTimeout(() => void odswiez().catch(() => undefined), 300)
}
// Serwer przysyła baner od nowa po postawieniu, po decyzji i po powrocie w okolicę
world.on('ozdoba', o => {
  if (o.owner !== ui.me?.id || !ozdobaType(o.type).image || o.image?.startsWith('blob:')) return
  const b = moje.value?.find(m => m.ozdoba === o.id)
  if (b) void naSwiecie(b)
  zaChwile()
})
world.on('ozdoba-gone', o => {
  if (moje.value?.some(b => b.ozdoba === o.id)) zaChwile()
})

// --- Zapis do WebP ---

const JAKOSC = [0.9, 0.8, 0.68, 0.5, 0.3]

/** Rysowanie na płótnie i zapis od nowa gubi po drodze wszystko, co nie jest obrazem, także miejsce zrobienia zdjęcia */
export async function zakoduj(plotno: HTMLCanvasElement): Promise<Blob> {
  for (const q of JAKOSC) {
    const plik = await new Promise<Blob | null>(done => plotno.toBlob(done, 'image/webp', q))
    // Safari nie zapisuje WebP i bez słowa oddaje PNG
    if (plik?.type !== 'image/webp') return klatkaVp8(plotno)
    if (plik.size <= GRAFIKA_MAX) return plik
  }
  throw new Error('Ta grafika nie pasuje. Wgraj ją jeszcze raz.')
}

/** Stratny WebP to jedna klatka filmu VP8 w pudełku RIFF, a taką klatkę Safari zrobić już umie */
export async function klatkaVp8(plotno: HTMLCanvasElement): Promise<Blob> {
  const {width, height} = plotno
  let klatka: Uint8Array<ArrayBuffer> | null = null
  try {
    const koder = new VideoEncoder({
      output: k => {
        if (k.type === 'key') k.copyTo((klatka = new Uint8Array(k.byteLength)))
      },
      error: () => undefined
    })
    koder.configure({codec: 'vp8', width, height, bitrate: 6_000_000, framerate: 5})
    const obraz = new VideoFrame(plotno, {timestamp: 0})
    koder.encode(obraz, {keyFrame: true})
    obraz.close()
    await koder.flush()
    koder.close()
  } catch {
    klatka = null
  }
  const dane = klatka as Uint8Array<ArrayBuffer> | null
  if (!dane) throw new Error(tr('Ta przeglądarka nie umie zapisać grafiki. Spróbuj w innej.'))
  const reszta = dane.length & 1
  const glowa = new DataView(new ArrayBuffer(20))
  const napis = (at: number, s: string): void => [...s].forEach((c, i) => glowa.setUint8(at + i, c.charCodeAt(0)))
  napis(0, 'RIFF')
  glowa.setUint32(4, 12 + dane.length + reszta, true)
  napis(8, 'WEBPVP8 ')
  glowa.setUint32(16, dane.length, true)
  return new Blob([glowa.buffer, dane, new Uint8Array(reszta)], {type: 'image/webp'})
}
