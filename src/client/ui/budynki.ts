import {BIOMES, type BiomeId} from '../../shared/biomy.ts'
import type {BuildingGroup, BuildingType, Shelf} from '../../shared/catalog/buildings.ts'
import {CUDA} from '../../shared/catalog/budynki/cuda.ts'
import {PIRS, STOPS} from '../../shared/catalog/przystanki.ts'
import {GOODS, type Goods} from '../../shared/catalog/types.ts'
import {fullIncome} from '../../shared/czynsz.ts'
import {REGION_GOODS} from '../../shared/handel.ts'
import {lang, locale, msg, number, tr} from '../../shared/i18n/tlumacz.ts'
import {czasDo, ladowarka, trwa} from '../../shared/ladowanie.ts'
import {liczba} from './slowa.ts'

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
    {nazwa: tr('Chaty'), ma: b => b.level < 3},
    {nazwa: tr('Domki'), ma: b => b.level > 2 && b.housing! < 20},
    {nazwa: tr('Kamienice i bloki'), ma: b => b.level > 2 && b.housing! >= 20}
  ],
  wiezowiec: [
    {nazwa: tr('Na jedno pole'), ma: b => b.size === 1},
    {nazwa: tr('Dwa na dwa'), ma: b => b.size === 2},
    {nazwa: tr('Olbrzymy'), ma: b => b.size > 2}
  ],
  sklep: [
    {nazwa: tr('Sklepy'), ma: b => b.shelf !== 'motoryzacja'},
    {nazwa: tr('Salony'), ma: b => b.shelf === 'motoryzacja'}
  ],
  uslugi: [
    usluga(tr('Handel'), 'handel'),
    usluga(tr('Urzędy'), 'urzedy'),
    usluga(tr('Nauka'), 'nauka'),
    usluga(tr('Zdrowie'), 'zdrowie'),
    usluga(tr('Kultura i wiara'), 'kultura'),
    usluga(tr('Sport'), 'sport'),
    usluga(tr('Rozrywka'), 'rozrywka'),
    usluga(tr('Technika'), 'technika'),
    usluga(tr('Moda'), 'moda'),
    usluga(tr('Motoryzacja'), 'motoryzacja'),
    usluga(tr('Port'), 'port')
  ],
  cud: [
    {nazwa: tr('Polska'), ma: b => polska.has(b.id)},
    {nazwa: tr('Europa'), ma: b => europa.has(b.id) && !polska.has(b.id)},
    {nazwa: tr('Świat'), ma: b => !europa.has(b.id)}
  ],
  paliwo: [
    {nazwa: tr('Dystrybutory'), ma: b => !!b.fuel},
    {nazwa: tr('Daszki'), ma: b => !!b.plan},
    {nazwa: tr('Dodatki'), ma: b => !b.fuel && !b.plan}
  ]
}

const KRAINA = new Map(Object.entries(REGION_GOODS).map(([kraina, towar]) => [towar as Goods, BIOMES[kraina as BiomeId]]))
/** Nazwa krainy, z której pochodzi towar; zwykłe towary jej nie mają */
export const krainaTowaru = (g: Goods): string | undefined => KRAINA.get(g)
const Z_FABRYKI: Partial<Record<Goods, string>> = {
  meble: tr('z fabryki mebli'),
  stal: tr('z huty'),
  pierogi: tr('z pierogarni'),
  bizuteria: tr('od jubilera'),
  deski: tr('z traczki'),
  cegly: tr('z cegielni'),
  maszyny: tr('z fabryki maszyn'),
  ropa: tr('z platformy na morzu'),
  paliwo: tr('z rafinerii'),
  ryby: tr('z hodowli na morzu'),
  paprykarz: tr('z fabryki paprykarzu')
}

/** Skąd wziąć towar: z krainy, z fabryki albo ze złoża. `krotko` zostawia z krainy samą nazwę. */
export function skad(g: Goods, krotko = false): string {
  const kraina = KRAINA.get(g)
  if (!kraina) return Z_FABRYKI[g] ?? tr('ze złoża')
  return krotko ? tr(kraina) : tr('kraina: {kraina}', {kraina: msg(kraina)})
}
/** Nazwa towaru w środku zdania */
export const towarMalymi = (g: Goods): string => tr(GOODS[g].name).toLowerCase()

/** Ile się płaci za budynek; na morzu razem z pirsem, bo bez niego nikt by tam nie dopłynął */
export const cenaBudynku = (b: BuildingType): number => (b.price ?? 0) + (b.pirs ? STOPS.get(PIRS)!.price : 0)

/** Drobny zarobek z ułamkiem, większy w pełnych złotych */
export const zarobekZl = (n: number): string => `${number(lang(), n < 10 ? n : Math.round(n))} zł`
export const zlNaMinute = (n: number): string => `${zarobekZl(n)}/min`

/** Najważniejsze skutki budynku, najwyżej trzy, od pieniędzy */
export function daje(b: BuildingType): string[] {
  const out: string[] = []
  const zarobek = fullIncome(b)
  if (zarobek) out.push(tr('do {ile}', {ile: zlNaMinute(zarobek)}))
  if (b.makes) {
    const zCzego = b.needs ? `${new Intl.ListFormat(locale()).format(b.needs.map(towarMalymi))} → ` : ''
    out.push(zCzego + towarMalymi(b.makes))
  }
  // Wybredny magazyn pokazuje swoje towary obrazkami, więc słowa ma tylko ten, który bierze wszystko
  if (b.magazyn) out.push(tr('po {n} sztuk', {n: liczba(b.magazyn.miejsce)}), ...(b.magazyn.towary ? [] : [tr('każdy towar')]))
  if (b.zbiornik) out.push(tr('zbiornik na {n}', {n: liczba(b.zbiornik)}))
  if (b.swiatlo) out.push(tr('świeci na {n} pól', {n: b.swiatlo}))
  if (b.wiatr) out.push(tr('ile zawieje'))
  if (b.fuel === 'prad') out.push(tr('do pełna {czas}', {czas: trwa(czasDo(ladowarka(b.id), 0))}))
  else if (b.fast) out.push(tr('Leje {n}× szybciej', {n: b.fast}))
  if (b.housing) out.push(tr('{n} {n|lokator|lokatorów|lokatorów}', {n: b.housing}))
  if (b.visitors) out.push(tr('{n} gości/min', {n: b.visitors}))
  if (b.mood) out.push(tr('okolica +{n}%', {n: Math.round(b.mood * 100)}))
  if (b.jobs && !b.housing && !b.visitors) out.push(tr('{n} {n|etat|etaty|etatów}', {n: b.jobs}))
  return out.slice(0, 3)
}
