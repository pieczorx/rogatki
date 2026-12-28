import {BIOMES, type BiomeId} from '../../shared/biomy.ts'
import type {BuildingGroup, BuildingType, Shelf} from '../../shared/catalog/buildings.ts'
import {CUDA} from '../../shared/catalog/budynki/cuda.ts'
import {GOODS, type Goods} from '../../shared/catalog/types.ts'
import {fullIncome} from '../../shared/czynsz.ts'
import {REGION_GOODS} from '../../shared/handel.ts'
import {liczba, odmien} from './slowa.ts'

export interface Polka {
  nazwa: string
  ma: (b: BuildingType) => boolean
}
const europa = new Set(CUDA.map(b => b.id))
const polska = new Set(
  'zygmunt kopiec zuraw manufaktura swiebodzin spodek mariacki giewont wafel krzyzowkowy basennarodowy pekin'.split(' ')
)
const usluga = (nazwa: string, shelf: Shelf): Polka => ({nazwa, ma: b => b.shelf === shelf})

/** Budynków jest prawie trzysta: w dużych grupach leżą na półkach, żeby na telefonie nie przewijać ich bez końca */
export const POLKI: Partial<Record<BuildingGroup, readonly Polka[]>> = {
  dom: [
    {nazwa: 'Chaty', ma: b => b.level < 3},
    {nazwa: 'Domki', ma: b => b.level > 2 && b.housing! < 20},
    {nazwa: 'Kamienice i bloki', ma: b => b.level > 2 && b.housing! >= 20}
  ],
  wiezowiec: [
    {nazwa: 'Na jedno pole', ma: b => b.size === 1},
    {nazwa: 'Dwa na dwa', ma: b => b.size === 2},
    {nazwa: 'Olbrzymy', ma: b => b.size > 2}
  ],
  uslugi: [usluga('Handel', 'handel'), usluga('Urzędy', 'urzedy'), usluga('Rozrywka', 'rozrywka'), usluga('Technika', 'technika')],
  cud: [
    {nazwa: 'Polska', ma: b => polska.has(b.id)},
    {nazwa: 'Europa', ma: b => europa.has(b.id) && !polska.has(b.id)},
    {nazwa: 'Świat', ma: b => !europa.has(b.id)}
  ],
  paliwo: [
    {nazwa: 'Dystrybutory', ma: b => !!b.fuel},
    {nazwa: 'Daszki', ma: b => !!b.plan},
    {nazwa: 'Dodatki', ma: b => !b.fuel && !b.plan}
  ]
}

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
