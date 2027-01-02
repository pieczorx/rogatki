import {type BuildingType, buildingType} from '../shared/catalog/buildings.ts'
import {stopTypeOf} from '../shared/catalog/przystanki.ts'
import {GOODS, type Goods} from '../shared/catalog/types.ts'
import {DX, DY, type Point} from '../shared/geo.ts'
import {TRADERS} from '../shared/handel.ts'
import {tr} from '../shared/i18n/tlumacz.ts'
import type {BuildingInfo, StationInfo} from '../shared/protocol.ts'
import {miejsceNa} from '../shared/surowce.ts'
import {
  type MiejsceTransportu,
  maRampe,
  maTransport,
  odstep,
  polaBudynku,
  polaRampy,
  PROMIEN_TRAGARZA,
  type StanTransportu,
  zasiegTragarzy
} from '../shared/transport.ts'
import type {Brama, Panel} from './state.ts'
import {world} from './world.ts'

/** Co klient wie o tragarzach i taśmach bez pytania serwera: kto stoi dość blisko i co z czym jest już połączone */

/** Ściany budynku albo peron z rampą, po numerze; puste, gdy to miejsce jest za daleko, żeby je widzieć */
export function polaMiejsca(id: number): Point[] {
  const b = world.buildings.get(id)
  if (b) return polaBudynku(b)
  const s = world.stations.get(id)
  return s ? polaRampy(s) : []
}

/** Nazwa do zdania: budynek po rodzaju, a przystanek po imieniu */
export function nazwaMiejsca(id: number): string {
  const b = world.buildings.get(id)
  return b ? tr(buildingType(b.type).name) : (world.stations.get(id)?.name ?? '')
}
export const nazwaKonca = (m: Pick<MiejsceTransportu, 'co' | 'type' | 'nazwa'>): string =>
  m.co === 'budynek' ? tr(buildingType(m.type).name) : m.nazwa

/** Panel miejsca po drugiej stronie ściany */
export const panelMiejsca = (id: number, bramka?: Brama): Panel => ({
  kind: world.buildings.has(id) ? 'budynek' : 'stacja',
  id,
  ...(bramka && {bramka})
})
/** Panel, w którym ustawia się tę bramkę; null, gdy za nią nic już nie stoi */
export function panelBramki(b: Brama): Panel | null {
  const id = world.koniecNa(b.x + DX[b.dir], b.y + DY[b.dir])
  return id === null ? null : panelMiejsca(id, b)
}

export interface Obok {
  id: number
  nazwa: string
  /** Od ściany do ściany */
  pol: number
  b?: BuildingInfo
  s?: StationInfo
}

/** Budynki gminy handlują z każdym, a cudze tylko za zgodą właściciela */
export const wolno = (owner: number | null): boolean => owner === null || world.moge(owner)

/** Dokąd tragarze dojdą z tych pól, od najbliższego. 
aPalach: pola należą do budynku na morzu. */
export function wPromieniu(pola: readonly Point[], bez?: number, naPalach = false): Obok[] {
  const [first] = pola
  if (!first) return []
  // Najpierw odległość od rogu, bo mierzenie od ściany do ściany całej krainy trwałoby za długo na każdy ruch myszy
  const daleko = (p: Point): boolean => Math.hypot(p.x - first.x, p.y - first.y) > PROMIEN_TRAGARZA + 24
  const out: Obok[] = []
  const add = (pol: number, morze: boolean | undefined, one: Omit<Obok, 'pol'>): void =>
    void (pol <= zasiegTragarzy(naPalach, !!morze) && out.push({...one, pol}))
  for (const b of world.buildings.values())
    if (b.id !== bez && wolno(b.owner) && !daleko(b) && maTransport(buildingType(b.type)))
      add(odstep(pola, polaBudynku(b)), buildingType(b.type).naMorzu, {id: b.id, nazwa: nazwaMiejsca(b.id), b})
  for (const s of world.stations.values())
    if (s.id !== bez && wolno(s.owner) && !daleko(s) && maRampe(s))
      add(odstep(pola, polaRampy(s)), stopTypeOf(s).morski, {id: s.id, nazwa: s.name, s})
  return out.sort((a, b) => a.pol - b.pol)
}

/** Ostatnia odpowiedź serwera o każdym miejscu, którego panel był otwarty */
export const stany = new Map<number, StanTransportu>()

/**
 * Z czym to miejsce łączą tragarze albo taśma: `z` przynoszą tu towar, a `do` stąd wychodzi. W świecie trasa pojawia się dopiero
 * z pierwszym wózkiem, więc świeżo zatrudnionych zna tylko panel.
 */
export function polaczenia(id: number): {z: Set<number>; do: Set<number>} {
  const out = {z: new Set<number>(), do: new Set<number>()}
  const {trasy = [], bramki = []} = stany.get(id) ?? {}
  for (const t of trasy) out[t.kierunek === 'stad' ? 'do' : 'z'].add(t.drugi.id)
  for (const b of bramki) {
    for (const m of b.dokad) out.do.add(m.id)
    for (const m of b.skad) out.z.add(m.id)
  }
  for (const {droga} of world.przewozy.values()) {
    // Oba końce drogi leżą już w ścianie, więc mówią, czyja to trasa
    const skad = world.koniecNa(droga[0]!, droga[1]!)
    const dokad = world.koniecNa(droga.at(-2)!, droga.at(-1)!)
    if (skad === null || dokad === null) continue
    if (skad === id) out.do.add(dokad)
    if (dokad === id) out.z.add(skad)
  }
  return out
}

/** Przystanki z rampą, do których tragarze stąd dojdą */
export const rampyBlisko = (b: Parameters<typeof polaBudynku>[0], bez?: number): StationInfo[] =>
  wPromieniu(polaBudynku(b), bez, buildingType(b.type).naMorzu).flatMap(o => o.s ?? [])

const wydaje = (t: BuildingType, g: Goods): boolean => t.makes === g || miejsceNa(t, g) > 0
const przyjmuje = (t: BuildingType, g: Goods): boolean => !!t.needs?.includes(g) || miejsceNa(t, g) > 0 || Object.hasOwn(TRADERS, t.id)
/** Czy między tymi budynkami jest co nosić, w którąkolwiek stronę; z przystankiem jest zawsze */
export const handluja = (a: BuildingType, b: BuildingType): boolean =>
  (Object.keys(GOODS) as Goods[]).some(g => (wydaje(a, g) && przyjmuje(b, g)) || (wydaje(b, g) && przyjmuje(a, g)))
