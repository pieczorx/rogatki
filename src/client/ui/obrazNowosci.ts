import {BUILDINGS} from '../../shared/catalog/buildings.ts'
import {STOPS} from '../../shared/catalog/przystanki.ts'
import {STATEK_LIST} from '../../shared/catalog/statki.ts'
import {VEHICLE_LIST} from '../../shared/catalog/vehicles.ts'
import type {Shape} from '../render/kit.ts'
import {buildingShape} from '../render/models/index.ts'
import {zTowarem} from '../render/models/zapas.ts'
import {statekShape} from '../render/statki/index.ts'
import {pojazdZTowarem} from '../render/vehicles/index.ts'
import {bryla} from './bryly.ts'
import {przystanek} from './sceny.ts'

const MODELE: Record<string, (id: string) => Shape | null> = {
  pojazd: id => {
    const v = VEHICLE_LIST.find(one => one.id === id)
    return v ? pojazdZTowarem(v) : null
  },
  budynek: id => (BUILDINGS.has(id) ? zTowarem(buildingShape(id, 7), id) : null),
  statek: id => {
    const s = STATEK_LIST.find(one => one.id === id)
    return s ? statekShape(id, s.colors[0]!) : null
  },
  przystanek: id => {
    const s = STOPS.get(id)
    return s ? przystanek(s, 1) : null
  }
}

/** Kształt do obrazka nowości: figurka z `bryly.ts` albo rzecz z katalogu. Null, gdy czegoś takiego nie ma. */
export function ksztaltNowosci(obraz: string): Shape | null {
  const [rodzaj, id] = obraz.split(':')
  return id === undefined ? bryla(obraz) : (MODELE[rodzaj!]?.(id) ?? null)
}
