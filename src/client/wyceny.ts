import {ref} from 'vue'
import {czasBudowy, materialyNa} from '../shared/budowy.ts'
import type {BuildingType} from '../shared/catalog/buildings.ts'
import type {Goods} from '../shared/catalog/types.ts'
import type {BrakTowaru, WycenaBudowy} from '../shared/surowce.ts'
import {actions, ui} from './state.ts'

/**
 * Skąd przyjadą materiały, za ile i na kiedy. Stanów poszczególnych magazynów przeglądarka nie zna, więc pyta serwer:
 * dopiero gdy wskaźnik stanie, i tylko wtedy, gdy coś trzeba dowieźć. O tym, czego brakuje, wie sama, bo zna sumę.
 */
export interface Wycena {
  /** Null, dopóki nic nie wiadomo; gdy `pewna` to fałsz, są to liczby sprzed chwili albo z miejsca obok */
  w: WycenaBudowy | null
  pewna: boolean
}

const STOI_MS = 160
/** Magazyny napełniają się i pustoszeją same, więc stara wycena przestaje być prawdą */
const STARA_MS = 5000

const znane = new Map<string, {w: WycenaBudowy; at: number}>()
const ostatnie = new Map<string, WycenaBudowy>()
const sluchacze = new Set<() => void>()
/** Dla paneli: rośnie z każdą odpowiedzią serwera */
export const nowaWycena = ref(0)
let zegar: ReturnType<typeof setTimeout> | undefined
let czeka = ''

export const naWycene = (run: () => void): void => void sluchacze.add(run)

function powiedz(): void {
  nowaWycena.value++
  for (const run of sluchacze) run()
}

const kluczOf = (type: BuildingType, x: number, y: number): string => `${type.id} ${x} ${y}`

/** Z czego gracz może budować: spod ręki i ze wszystkich magazynów razem */
export const mam = (g: Goods): number => Math.floor(ui.me?.depot[g] ?? 0) + Math.floor(ui.me?.zapasy?.[g] ?? 0)

/** Czego nie starczy na taką listę materiałów */
export const brakiNa = (trzeba: readonly (readonly [Goods, number])[]): BrakTowaru[] =>
  trzeba.flatMap(([goods, n]) => (mam(goods) < n ? [{goods, trzeba: n, ma: mam(goods)}] : []))
/** To samo prosto z katalogu */
export const brakiZ = (materials: Partial<Record<Goods, number>> | undefined): BrakTowaru[] =>
  brakiNa(Object.entries(materials ?? {}) as [Goods, number][])

/** Wszystko leży w podręcznym składzie, więc nic nie jedzie i nie ma o co pytać */
function zReki(type: BuildingType): WycenaBudowy | null {
  const trzeba = materialyNa(type)
  if (trzeba.some(([goods, n]) => (ui.me?.depot[goods] ?? 0) < n)) return null
  return {
    pozycje: trzeba.map(([goods, n]) => ({goods, n, dostawa: 0, czas: 0, skad: {podreczny: true}})),
    koszt: 0,
    czas: czasBudowy(type.price ?? 0, [])
  }
}

async function zapytaj(type: BuildingType, x: number, y: number): Promise<void> {
  const klucz = kluczOf(type, x, y)
  const wynik = await actions.act({t: 'wycena-budowy', type: type.id, x, y})
  if (czeka === klucz) czeka = ''
  if (!wynik.ok || !wynik.wycena) return
  if (znane.size > 40) znane.clear()
  znane.set(klucz, {w: wynik.wycena, at: performance.now()})
  ostatnie.set(type.id, wynik.wycena)
  powiedz()
}

export function wycenaTu(type: BuildingType, x: number, y: number): Wycena {
  const reka = zReki(type)
  if (reka) return {w: reka, pewna: true}
  const brak = brakiNa(materialyNa(type))
  if (brak.length) return {w: {pozycje: [], koszt: 0, czas: 0, brak}, pewna: true}
  const klucz = kluczOf(type, x, y)
  const mam = znane.get(klucz)
  const pewna = mam !== undefined && performance.now() - mam.at < STARA_MS
  if (!pewna && czeka !== klucz) {
    czeka = klucz
    clearTimeout(zegar)
    zegar = setTimeout(() => void zapytaj(type, x, y), STOI_MS)
  }
  return {w: mam?.w ?? ostatnie.get(type.id) ?? null, pewna}
}

/** Kliknięcie nie czeka, aż wskaźnik postoi */
export async function dopytaj(type: BuildingType, x: number, y: number): Promise<void> {
  clearTimeout(zegar)
  czeka = kluczOf(type, x, y)
  await zapytaj(type, x, y)
}

/** Po każdej budowie magazyny wyglądają inaczej */
export function zapomnijWyceny(): void {
  znane.clear()
  czeka = ''
  powiedz()
}
