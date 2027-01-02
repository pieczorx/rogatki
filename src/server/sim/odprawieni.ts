import type {Game} from '../game.ts'
import type {Player, Tragarze} from '../types.ts'

/**
 * Kogo gracz sam zwolnił. „Podłącz, co trzeba” zatrudnia wszystkich naraz, więc bez tej pamięci wracaliby także ci, których
 * dopiero co odprawił. Liczy się para miejsc, a nie trasa, bo trasy po zwolnieniu już nie ma.
 */

/** Więcej nikt nie pamięta; najstarsze przepadają pierwsze */
const PAMIETA = 200

const para = (z: number, cel: number): string => `${z} ${cel}`

export const odprawiony = (p: Player, z: number, cel: number): boolean => p.odprawieni?.includes(para(z, cel)) ?? false

/** Przy okazji zapomina o tym, czego już nie ma na mapie */
function zapisz(g: Game, p: Player, lista: readonly string[]): void {
  const {buildings, stations} = g.world
  const stoi = (id: number): boolean => buildings.has(id) || stations.has(id)
  const zostaja = lista.filter(one => one.split(' ').map(Number).every(stoi)).slice(-PAMIETA)
  if (zostaja.length) p.odprawieni = zostaja
  else delete p.odprawieni
  g.world.touch('gracz', p)
}

export function zapamietaj(g: Game, p: Player, trasy: readonly Tragarze[]): void {
  const moje = trasy.filter(t => t.owner === p.id).map(t => para(t.z, t.do))
  if (moje.length) zapisz(g, p, [...new Set([...(p.odprawieni ?? []), ...moje])])
}

/** Kto zatrudnia ich od nowa, ten zmienił zdanie */
export function zapomnij(g: Game, p: Player, z: number, cel: number): void {
  const inni = p.odprawieni?.filter(one => one !== para(z, cel)) ?? []
  if (odprawiony(p, z, cel)) zapisz(g, p, inni)
}
