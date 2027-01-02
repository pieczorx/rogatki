import {type BuildingType, buildingType} from '../../shared/catalog/buildings.ts'
import {coDaje, type NaKogo} from '../../shared/co-daje.ts'
import {APPEAL_REACH, appealOf, type Around, wOkolicy} from '../../shared/czynsz.ts'
import {msg, type Said} from '../../shared/i18n/tlumacz.ts'
import {farFrom} from '../../shared/jazda.ts'
import type {BuildingInfo} from '../../shared/protocol.ts'
import type {Draft} from '../render/overlay.ts'
import {ui} from '../state.ts'
import {world} from '../world.ts'
import {zasiegOchrony} from './ochrona.ts'

type Kwadrat = NonNullable<Draft['reach']>['homes'][number]
export interface Kolo {
  reach: NonNullable<Draft['reach']>
  text: Said
  good: boolean
}

/** Więcej obrysów i tak zlałoby się w jedną plamę */
const NAJWYZEJ = 80
const WIDAC_TYLE: Partial<Record<NaKogo, (n: number) => Said>> = {
  domy: n => msg('W kole {n|jest|są|jest} {n} {n|dom|domy|domów}.', {n}),
  'twoje-domy': n => msg('W kole {n|jest|są|jest} {n} {n|twój dom|twoje domy|twoich domów}.', {n}),
  przystanki: n => msg('W kole {n|jest|są|jest} {n} {n|twój przystanek|twoje przystanki|twoich przystanków}.', {n})
}

const srodek = (b: BuildingInfo): {x: number; y: number; size: number} => {
  const {size} = buildingType(b.type)
  return {x: b.x + size / 2, y: b.y + size / 2, size}
}

/** Co w tym kole dokłada się do czynszu nowego domu; liczy tak samo jak serwer */
function okolicaDomu(x: number, y: number, ja?: number): {around: Around; skad: Kwadrat[]} {
  const around: Around = {mood: 0, park: false, sklep: false, stacja: false, cud: false}
  const skad: Kwadrat[] = []
  for (const b of world.buildings.values()) {
    if (b.id === ja || b.budowa || Math.abs(b.x - x) > APPEAL_REACH + 12 || Math.abs(b.y - y) > APPEAL_REACH + 12) continue
    const s = srodek(b)
    const przed = appealOf(around)
    wOkolicy(around, buildingType(b.type), Math.hypot(s.x - x, s.y - y) - s.size / 2)
    if (appealOf(around) > przed) skad.push({x: b.x, y: b.y, size: s.size})
  }
  for (const s of world.stations.values())
    if (Math.hypot(s.x - x, s.y - y) <= APPEAL_REACH) {
      around.stacja = true
      skad.push({x: s.x, y: s.y, size: 1})
    }
  return {around, skad}
}

/** Kogo obejmie koło budynku, który dopiero stanie */
function wKole(type: BuildingType, at: {x: number; y: number; turn: number}, r: number, na: NaKogo): Kwadrat[] {
  const out: Kwadrat[] = []
  const blisko = (x: number, y: number): boolean => Math.abs(x - at.x) <= r + 14 && Math.abs(y - at.y) <= r + 14
  if (na === 'przystanki') {
    for (const s of world.stations.values())
      if (s.owner === ui.me?.id && blisko(s.x, s.y) && farFrom(type, at, s.x + 0.5, s.y + 0.5) <= r) out.push({x: s.x, y: s.y, size: 1})
    return out
  }
  if (na !== 'domy' && na !== 'twoje-domy') return out
  const half = type.size / 2
  for (const b of world.buildings.values()) {
    if (!blisko(b.x, b.y) || !buildingType(b.type).housing || (na === 'twoje-domy' && b.owner !== ui.me?.id)) continue
    const s = srodek(b)
    // Czynsz mierzy się od środka do środka, a szkołę i pocztę od ściany: tak samo jak na serwerze
    const far = na === 'domy' ? Math.hypot(s.x - at.x - half, s.y - at.y - half) - half : farFrom(type, at, s.x, s.y)
    if (far <= r) out.push({x: b.x, y: b.y, size: s.size})
  }
  return out
}

/** Koło do narysowania i zdanie o tym, co w nim jest; null, gdy budynek na nic dookoła nie działa. `id` ma ten, który już stoi. */
export function zasiegBudynku(type: BuildingType, at: {id?: number; x: number; y: number; turn: number}, good: boolean): Kolo | null {
  const half = type.size / 2
  const [x, y] = [at.x + half, at.y + half]
  const chroni = zasiegOchrony(type.id, x, y, good)
  if (chroni) return {reach: chroni.reach, text: chroni.say, good: chroni.good}
  if (type.housing) {
    const {around, skad} = okolicaDomu(x, y, at.id)
    const n = Math.round((appealOf(around) - 1) * 100)
    return {
      reach: {x, y, r: APPEAL_REACH, good, homes: skad.slice(0, NAJWYZEJ)},
      text: n
        ? msg('To, co stoi w kole, podniesie tu czynsz o {n}%.', {n})
        : msg('W kole nie ma parku, sklepu ani przystanku, a one podnoszą czynsz.'),
      good: n > 0
    }
  }
  const s = coDaje(type.id).skutki.find(o => o.zasieg)
  if (!s?.zasieg) return null
  const {r, na} = s.zasieg
  const homes = wKole(type, at, r, na)
  const ile = WIDAC_TYLE[na]?.(homes.length)
  return {
    reach: {x, y, r: r + half, good, homes: homes.slice(0, NAJWYZEJ)},
    text: ile ? msg('{co} {ile}', {co: s.text, ile}) : s.text,
    good: !ile || homes.length > 0
  }
}
