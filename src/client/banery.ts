import {computed, reactive, shallowRef, watch} from 'vue'
import type {BanerInfo, Powod} from '../shared/banery.ts'
import {ozdobaType} from '../shared/catalog/ozdoby.ts'
import {secretKey} from './profile.ts'
import {openPanel, ui, useTool} from './state.ts'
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

// --- Zapłacony, ale bez miejsca w świecie ---

const DO_POSTAWIENIA: ReadonlySet<BanerInfo['state']> = new Set(['pusty', 'czeka', 'wisi', 'zmiana'])
export const czekaNaMiejsce = (b: BanerInfo): boolean => b.ozdoba === null && DO_POSTAWIENIA.has(b.state)
/** Nikt ich nie zobaczy, dopóki właściciel ich nie postawi */
export const bezMiejsca = computed(() => (moje.value ?? []).filter(czekaNaMiejsce))

/** „Nie teraz” działa do końca tego wejścia do gry; nigdzie się nie zapisuje, bo baner jest zapłacony i nie może się zgubić */
export const magazyn = reactive({
  odlozone: new Set<number>(),
  /** Kartka mówi jeszcze, gdzie szukać odłożonego banera */
  gdzie: false
})
export const doPokazania = computed(() => bezMiejsca.value.filter(b => !magazyn.odlozone.has(b.id)))
export function odloz(): void {
  for (const b of bezMiejsca.value) magazyn.odlozone.add(b.id)
  magazyn.gdzie = true
}
watch(moje, lista => {
  // Baner, który już stał i wrócił do magazynu, ma się odezwać od nowa
  for (const b of lista ?? []) if (b.ozdoba !== null) magazyn.odlozone.delete(b.id)
  if (!bezMiejsca.value.length) magazyn.gdzie = false
})

export const postaw = (b: BanerInfo): void => useTool({kind: 'ozdoba', type: b.type, baner: b.id})
/** Ten, który czeka na miejsce, a gdy jest ich więcej albo żaden nie czeka, cała lista */
export const otworzMoje = (): void => openPanel({kind: 'baner', id: bezMiejsca.value.length === 1 ? bezMiejsca.value[0]!.id : 0})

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

let budzik: ReturnType<typeof setTimeout> | undefined
export function banerySieZmienily(): void {
  clearTimeout(budzik)
  budzik = setTimeout(() => void odswiez().catch(() => undefined), 300)
}
// Serwer przysyła baner od nowa po postawieniu, po decyzji i po powrocie w okolicę
world.on('ozdoba', o => {
  if (o.owner !== ui.me?.id || !ozdobaType(o.type).image || o.image?.startsWith('blob:')) return
  const b = moje.value?.find(m => m.ozdoba === o.id)
  if (b) void naSwiecie(b)
  banerySieZmienily()
})
world.on('ozdoba-gone', o => {
  if (moje.value?.some(b => b.ozdoba === o.id)) banerySieZmienily()
})
// Po wejściu do gry, także po zerwanym połączeniu: o banerze bez miejsca trzeba powiedzieć, zanim ktoś o niego zapyta
watch(
  () => (ui.phase === 'gra' ? ui.me?.id : undefined),
  id => id !== undefined && banerySieZmienily(),
  {immediate: true}
)
