import {shallowReactive} from 'vue'
import {chunkAt} from '../../shared/geo.ts'
import {poseAt} from '../../shared/motion.ts'
import type {StationInfo, TrainInfo, TrainSummary} from '../../shared/protocol.ts'
import {REACH, stationReach} from '../../shared/balance.ts'
import {consistOf} from '../../shared/consist.ts'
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

/** Stacje spoza okolicy noszą nazwę miejscowości, a serwer o nich nie przypomni */
world.on('renamed', (t, old) => {
  wczytaj()
  for (const s of stacje.values())
    if (s.town === t.id && s.name.startsWith(old)) stacje.set(s.id, {...s, name: t.name + s.name.slice(old.length)})
  zapisz()
})

export function znaneStacje(): ReadonlyMap<number, ZnanaStacja> {
  wczytaj()
  for (const s of world.stations.values()) if (!stacje.has(s.id)) stacje.set(s.id, s)
  return stacje
}

/** Dokąd ktoś chce jechać: przystanek, przy numerze ujemnym ten koło cudu, czyli cel turystów, a w zleceniach miejscowość */
export function dokad(id: number): {name: string; x: number; y: number} | undefined {
  return znaneStacje().get(Math.abs(id)) ?? world.towns.get(id)
}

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
    const d = Math.max(Math.abs(at.x - s.x - 0.5), Math.abs(at.y - s.y - 0.5))
    if (d <= stationReach(s.level) + 1 && d < ile) {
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
