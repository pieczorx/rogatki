import {gotowy} from '../../shared/budowy.ts'
import {buildingType} from '../../shared/catalog/buildings.ts'
import {stopTypeOf} from '../../shared/catalog/przystanki.ts'
import type {Vehicle, VehicleClass} from '../../shared/catalog/types.ts'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {farFrom} from '../../shared/jazda.ts'
import type {BuildingInfo, StationInfo} from '../../shared/protocol.ts'
import type {Layer} from '../../shared/rail.ts'
import {rampaOf} from '../../shared/surowce.ts'
import {zajezdnia} from '../../shared/zajezdnie.ts'
import {type Panel, ui} from '../state.ts'
import {world} from '../world.ts'

/** Gdzie się kupuje pojazdy: na przystanku albo w zajezdni */

export const NA_WARSTWIE: Record<Layer, readonly VehicleClass[]> = {
  rail: ['zespol', 'lokomotywa', 'wagon', 'towarowy'],
  tram: ['tramwaj'],
  bus: ['autobus', 'trolejbus'],
  woda: ['statek']
}

/**
 * Co stoi na sprzedaż przy tym przystanku. Pod samą rampą leżą tylko rzeczy do wożenia towaru: przy ulicy ciężarówki,
 * a przy torach wagony i to, co je pociągnie. Autobus kupuje się tam, gdzie ktoś na niego czeka.
 */
export function klasyNa(s: Pick<StationInfo, 'layer' | 'type' | 'level'>): readonly VehicleClass[] {
  const zwykle = NA_WARSTWIE[s.layer]
  const rampa = rampaOf(stopTypeOf(s))
  if (s.layer === 'rail') return rampa?.tylko ? ['towarowy', 'lokomotywa'] : zwykle
  if (s.layer !== 'bus' || !rampa) return zwykle
  return rampa.tylko ? ['ciezarowka'] : [...zwykle, 'ciezarowka']
}

/** Pociągi, tramwaje i autobusy mają wspólny sklep, a promy stoją na wodzie, więc ogląda się je tam, gdzie statki */
export const naSprzedaz = (s: Pick<StationInfo, 'id' | 'layer'>): Panel =>
  s.layer === 'woda' ? {kind: 'stocznia', station: s.id} : {kind: 'sklep', station: s.id}

export interface Lada {
  station?: number
  depot?: number
  nazwa: string
  klasy: readonly VehicleClass[]
}

export function lada(station: number | undefined, depot: number | undefined): Lada | null {
  const b = depot === undefined ? undefined : world.buildings.get(depot)
  const z = b && gotowy(b) && zajezdnia(b.type)
  if (b && z) return {depot, nazwa: tr(buildingType(b.type).name), klasy: z.klasy}
  const s = station === undefined ? undefined : world.stations.get(station)
  return s ? {station, nazwa: s.name, klasy: klasyNa(s)} : null
}

export interface Bliska {
  b: BuildingInfo
  /** Ile pól do ściany */
  far: number
}

/** Moja najbliższa zajezdnia, w której sprzedają takie pojazdy; tylko z tej części mapy, którą właśnie widać */
export function najblizszaZajezdnia(v: Pick<Vehicle, 'class'>, x: number, y: number): Bliska | null {
  let best: Bliska | null = null
  for (const b of world.buildings.values()) {
    if (b.owner !== ui.me?.id || !gotowy(b) || !zajezdnia(b.type)?.klasy.includes(v.class)) continue
    const far = farFrom(buildingType(b.type), b, x, y)
    if (!best || far < best.far) best = {b, far}
  }
  return best
}

/** Nazwa guzika, który prowadzi do sklepu z pojazdami */
export const kupCo = (klasy: readonly VehicleClass[]): string =>
  klasy.includes('statek')
    ? tr('Kup prom')
    : klasy.includes('tramwaj')
      ? tr('Kup tramwaj')
      : klasy[0] === 'trolejbus'
        ? tr('Kup trolejbus')
        : klasy.includes('autobus')
          ? tr('Kup autobus')
          : klasy.includes('ciezarowka')
            ? tr('Kup ciężarówkę')
            : klasy[0] === 'towarowy'
              ? tr('Kup wagony albo lokomotywę')
              : tr('Kup pociąg')
