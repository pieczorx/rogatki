import {BIOMES, biomeIndex} from '../../shared/biomy.ts'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {Terrain} from '../../shared/worldgen.ts'
import {world} from '../world.ts'
import {atlas} from './mapa.ts'

export interface Kraina {
  nazwa: string
  kolor: string
}

/** Jak nazywa się miejsce na polu. Morze też leży w jakiejś krainie, ale „Pustynia” na środku wody tylko by myliła. */
export function krainaNa(px: number, py: number): Kraina {
  const [x, y] = [Math.floor(px), Math.floor(py)]
  const kind = world.kind(x, y)
  if (kind === Terrain.SEA || kind === Terrain.OCEAN) return {nazwa: tr('Morze'), kolor: atlas.barwa(kind, 0)}
  const id = world.biome(x, y)
  return {nazwa: tr(BIOMES[id]), kolor: atlas.barwa(Terrain.GRASS, biomeIndex(id))}
}
