import {BIOMES, type BiomeId} from '../../shared/biomy.ts'
import type {BuildingType} from '../../shared/catalog/buildings.ts'
import {GOODS, type Goods} from '../../shared/catalog/types.ts'
import {fullIncome} from '../../shared/czynsz.ts'
import {REGION_GOODS} from '../../shared/handel.ts'
import {liczba, odmien} from './slowa.ts'

const KRAINA = new Map(Object.entries(REGION_GOODS).map(([kraina, towar]) => [towar as Goods, BIOMES[kraina as BiomeId]]))
const Z_FABRYKI: Partial<Record<Goods, string>> = {
  meble: 'z fabryki mebli',
  stal: 'z huty',
  pierogi: 'z pierogarni',
  bizuteria: 'od jubilera'
}

/** Skąd wziąć towar: z krainy, z fabryki albo ze złoża */
export function skad(g: Goods): string {
  const kraina = KRAINA.get(g)
  return kraina ? `kraina: ${kraina}` : (Z_FABRYKI[g] ?? 'ze złoża')
}

export const brakiSlownie = (lack: readonly {goods: Goods; n: number}[]): string =>
  `brakuje: ${lack.map(l => `${GOODS[l.goods].name.toLowerCase()} ${liczba(l.n)}`).join(', ')}`

export const zlNaMinute = (n: number): string => `${n.toLocaleString('pl-PL', {maximumFractionDigits: n < 10 ? 1 : 0})} zł/min`

/** Najważniejsze skutki budynku, najwyżej trzy, od pieniędzy */
export function daje(b: BuildingType): string[] {
  const out: string[] = []
  const zarobek = fullIncome(b)
  if (zarobek) out.push(`do ${zlNaMinute(zarobek)}`)
  if (b.makes) {
    const zCzego = b.needs ? `${b.needs.map(g => GOODS[g].name.toLowerCase()).join(' i ')} → ` : ''
    out.push(`${zCzego}${GOODS[b.makes].name.toLowerCase()}`)
  }
  if (b.housing) out.push(`${liczba(b.housing)} ${odmien(b.housing, 'lokator', 'lokatorów', 'lokatorów')}`)
  if (b.visitors) out.push(`${b.visitors} gości na minutę`)
  if (b.mood) out.push(`okolica +${Math.round(b.mood * 100)}%`)
  if (b.jobs && !b.housing && !b.visitors) out.push(`${b.jobs} ${odmien(b.jobs, 'etat', 'etaty', 'etatów')}`)
  return out.slice(0, 3)
}
