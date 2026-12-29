import {shallowReactive} from 'vue'
import {chunkAt} from '../../shared/geo.ts'
import {poseAt} from '../../shared/motion.ts'
import type {Place, StationInfo, TrainInfo, TrainSummary} from '../../shared/protocol.ts'
import {REACH} from '../../shared/balance.ts'
import {stajeDo, stopTypeOf} from '../../shared/catalog/przystanki.ts'
import {naPrzeciw} from '../../shared/przystanki.ts'
import {consistOf} from '../../shared/consist.ts'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {actions, ui} from '../state.ts'
import {world} from '../world.ts'

/**
 * Serwer opisuje tylko stacje z okolicy, a kurs maszynisty prowadzi zwykle dalej.
 * Dlatego interfejs pamięta każdą stację, którą gracz kiedyś widział, osobno dla każdego świata.
 */
export type ZnanaStacja = Pick<StationInfo, 'id' | 'name' | 'layer' | 'x' | 'y' | 'town' | 'owner' | 'level'>

export const stacje = shallowReactive(new Map<number, ZnanaStacja>())
let swiat = Number.NaN
let zapis = 0

const klucz = (): string => `rogatki-stacje-${swiat}`

function wczytaj(): void {
  if (swiat === world.gen.seed) return
  swiat = world.gen.seed
  stacje.clear()
  try {
    for (const s of JSON.parse(localStorage.getItem(klucz()) ?? '[]') as ZnanaStacja[]) stacje.set(s.id, s)
  } catch {
    // Uszkodzona albo zablokowana pamięć: stacje wrócą, gdy gracz koło nich przejdzie
  }
}

function zapisz(): void {
  clearTimeout(zapis)
  zapis = window.setTimeout(() => {
    try {
      localStorage.setItem(klucz(), JSON.stringify([...stacje.values()]))
    } catch {
      // Tryb prywatny: pamiętamy do zamknięcia karty
    }
  }, 1500)
}

world.on('station', ({id, name, layer, x, y, town, owner, level}) => {
  wczytaj()
  stacje.set(id, {id, name, layer, x, y, town, owner, level})
  zapisz()
})
world.on('station-gone', s => {
  // Kawałek mapy zniknął z okolicy razem ze stacją. Zburzona jest tylko ta, której kawałek nadal widać.
  if (!world.chunks.has(chunkAt(s.x, s.y))) return
  wczytaj()
  stacje.delete(s.id)
  zapisz()
})

// --- Nazwy celów ---

/** Miejsca, o których wiadomo tylko tyle, że ktoś tam jedzie; null = serwer mówi, że już ich nie ma */
const miejsca = shallowReactive(new Map<number, Place | null>())
/** O co już zapytano od wejścia do gry: zapamiętana stacja mogła dostać nową nazwę pod nieobecność gracza */
const pytane = new Set<number>()
let kolejka: number[] = []

function zapamietaj(places: readonly Place[]): void {
  wczytaj()
  for (const p of places) {
    const stara = stacje.get(p.id)
    if (stara) stacje.set(p.id, {...stara, name: p.name})
    else if (pytane.has(p.id)) miejsca.set(p.id, p)
  }
  zapisz()
}

world.on('places', zapamietaj)
world.on('reset', () => {
  pytane.clear()
  kolejka = []
})

async function zapytaj(): Promise<void> {
  const ids = kolejka.splice(0, 100)
  if (kolejka.length) setTimeout(() => void zapytaj())
  const wynik = await actions.act({t: 'nazwy', ids})
  if (!wynik.ok) {
    // Bez odpowiedzi nic nie wiadomo, więc następny, kto spojrzy, zapyta znowu
    for (const id of ids) pytane.delete(id)
    return
  }
  const places = wynik.places ?? []
  zapamietaj(places)
  const sa = new Set(places.map(p => p.id))
  for (const id of ids) {
    if (sa.has(id)) continue
    stacje.delete(id)
    miejsca.set(id, null)
  }
}

function sprawdz(id: number): void {
  if (pytane.has(id)) return
  pytane.add(id)
  // Pulpit i panel pytają o wszystkie cele naraz, więc jedzie jedna wiadomość, a nie dziesięć
  if (kolejka.push(id) === 1) setTimeout(() => void zapytaj())
}

export function znaneStacje(): ReadonlyMap<number, ZnanaStacja> {
  wczytaj()
  for (const s of world.stations.values()) if (!stacje.has(s.id)) stacje.set(s.id, s)
  return stacje
}

/** Dokąd ktoś chce jechać: przystanek, przy numerze ujemnym ten koło cudu, czyli cel turystów, a w zleceniach miejscowość */
export function dokad(id: number): {name: string; x: number; y: number} | undefined {
  const nr = Math.abs(id)
  const tutaj = world.stations.get(nr) ?? world.towns.get(nr)
  if (tutaj) return tutaj
  sprawdz(nr)
  return znaneStacje().get(nr) ?? miejsca.get(nr) ?? undefined
}

/** Zawsze jakaś nazwa: „Daleka stacja” tylko do czasu, aż serwer odpowie */
export const nazwaCelu = (id: number): string =>
  dokad(id)?.name ?? (miejsca.get(Math.abs(id)) === null ? tr('Zburzony przystanek') : tr('Daleki przystanek'))

// --- Gdzie co jest ---

export const miejscePociagu = (id: number): {x: number; y: number} | null => {
  const t = world.moving.get(id)
  if (!t) return null
  const {x, y} = poseAt(t.motion, t.lag)
  return {x, y}
}

export function mojeMiejsce(): {x: number; y: number} {
  const me = ui.me
  if (!me) return {x: 0, y: 0}
  return (me.riding === null ? null : miejscePociagu(me.riding)) ?? {x: me.x, y: me.y}
}

/** Czy stoję dość blisko, żeby wsiąść: liczy się cały skład, tak samo jak na serwerze */
export function przyPociagu(t: TrainInfo): boolean {
  const m = world.moving.get(t.id)
  const {x, y} = mojeMiejsce()
  if (!m) return false
  for (let z = 0; z <= consistOf(t.cars, t.layer).length; z++) {
    const at = poseAt(m.motion, z)
    if (Math.hypot(at.x - x, at.y - y) <= REACH) return true
  }
  return false
}

/** Stacja, przy której stoi pociąg. Tylko tam działa warsztat. Serwer sprawdza to dokładniej, tu chodzi o podpowiedź. */
export function stacjaPociagu(t: TrainInfo): StationInfo | null {
  const m = world.moving.get(t.id)
  if (!m || m.motion.v > 0) return null
  const at = poseAt(m.motion)
  let najblizsza: StationInfo | null = null
  let ile = Infinity
  for (const s of world.stations.values()) {
    if (s.layer !== t.layer) continue
    const twin = naPrzeciw(world, s)
    const d = Math.min(...(twin ? [s, twin] : [s]).map(p => Math.max(Math.abs(at.x - p.x - 0.5), Math.abs(at.y - p.y - 0.5))))
    if (d <= stajeDo(stopTypeOf(s)) + 1 && d < ile) {
      najblizsza = s
      ile = d
    }
  }
  return najblizsza
}

/** Moje pociągi z całego świata. Cicho: odświeżanie w tle nie może sypać komunikatami o odmowie. */
export async function mojePociagi(): Promise<TrainSummary[] | null> {
  const wynik = await actions.act({t: 'pociagi'})
  return wynik.ok ? (wynik.trains ?? []) : null
}
