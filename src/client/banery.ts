import {shallowRef} from 'vue'
import type {BanerInfo, Powod} from '../shared/banery.ts'
import {ozdobaType} from '../shared/catalog/ozdoby.ts'
import {secretKey} from './profile.ts'
import {ui} from './state.ts'
import {pytaj} from './uslugi.ts'
import {world} from './world.ts'

/** Własne banery; null, dopóki serwer nie odpowie */
export const moje = shallowRef<BanerInfo[] | null>(null)
/** Dlaczego nie da się teraz kupić następnego; null = da się */
export const odmowa = shallowRef<string | null>(null)

export async function odswiez(): Promise<void> {
  const stan = await pytaj<{banery: BanerInfo[]; odmowa: string | null}>('/api/banery/moje')
  moje.value = stan.banery
  odmowa.value = stan.odmowa
  for (const b of moje.value) void naSwiecie(b)
}

const post = (path: string, body?: BodyInit): Promise<unknown> => pytaj(`/api/banery/${path}`, {method: 'POST', ...(body && {body})})
/** Bez numeru powstaje nowy szkic, a z numerem baner dostaje nową grafikę */
export const wgraj = async (type: string, plik: Blob, id?: number): Promise<BanerInfo> =>
  ((await post(`wgraj?typ=${type}${id === undefined ? '' : `&baner=${id}`}`, plik)) as {baner: BanerInfo}).baner
export const zdejmij = (id: number): Promise<unknown> => post(`${id}/zdejmij`)
export const odstap = (id: number): Promise<unknown> => post(`${id}/odstap`)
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
