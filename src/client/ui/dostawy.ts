import {BUILDING_LIST, type BuildingType, buildingType} from '../../shared/catalog/buildings.ts'
import type {Goods} from '../../shared/catalog/types.ts'
import {locale, msg, tr} from '../../shared/i18n/tlumacz.ts'
import {type BrakTowaru, type Dostawa, miejsceNa, type PozycjaWyceny, type WycenaBudowy, type Zrodlo} from '../../shared/surowce.ts'
import {ui} from '../state.ts'
import {krainaTowaru} from './budynki.ts'
import {zl} from './slowa.ts'

/**
 * Zdania o materiałach: ile czego, skąd, za ile i na kiedy, a gdy czegoś brakuje, to kto to zrobi. Jedno zdanie na miejsce,
 * z którego coś jedzie, i jedno na towar, którego nie ma.
 */

/** „40 cegieł”: nazwy z katalogu są w mianowniku, a przy liczbie trzeba je odmienić */
const SZTUKI: Record<Goods, string> = {
  drewno: '{n} {n|kłoda|kłody|kłód}',
  wegiel: '{n} {n|worek|worki|worków} węgla',
  ruda: '{n} {n|wózek|wózki|wózków} rudy',
  zboze: '{n} {n|worek|worki|worków} zboża',
  bursztyn: '{n} {n|bursztyn|bursztyny|bursztynów}',
  meble: '{n} {n|mebel|meble|mebli}',
  stal: '{n} {n|belka|belki|belek} stali',
  pierogi: '{n} {n|garnek|garnki|garnków} pierogów',
  bizuteria: '{n} {n|klejnot|klejnoty|klejnotów}',
  deski: '{n} {n|deska|deski|desek}',
  cegly: '{n} {n|cegła|cegły|cegieł}',
  maszyny: '{n} {n|maszyna|maszyny|maszyn}',
  ropa: '{n} {n|baryłka|baryłki|baryłek} ropy',
  paliwo: '{n} {n|beczka|beczki|beczek} paliwa',
  ryby: '{n} {n|skrzynka|skrzynki|skrzynek} ryb',
  paprykarz: '{n} {n|puszka|puszki|puszek} paprykarzu',
  miod: '{n} {n|słoik|słoiki|słoików} miodu',
  borowiki: '{n} {n|borowik|borowiki|borowików}',
  jagody: '{n} {n|koszyk|koszyki|koszyków} jagód',
  zurawina: '{n} {n|koszyk|koszyki|koszyków} żurawiny',
  wrzos: '{n} {n|bukiet|bukiety|bukietów} wrzosu',
  lawenda: '{n} {n|bukiet|bukiety|bukietów} lawendy',
  slonecznik: '{n} {n|słonecznik|słoneczniki|słoneczników}',
  kawa: '{n} {n|worek|worki|worków} kawy',
  szklo: '{n} {n|szyba|szyby|szyb}',
  marmur: '{n} {n|blok|bloki|bloków} marmuru',
  futra: '{n} {n|kożuch|kożuchy|kożuchów}',
  bale: '{n} {n|bal|bale|bali}',
  lod: '{n} {n|bryła|bryły|brył} lodu',
  kakao: '{n} {n|worek|worki|worków} kakao',
  bambus: '{n} {n|tyczka|tyczki|tyczek} bambusa',
  herbata: '{n} {n|skrzynka|skrzynki|skrzynek} herbaty',
  obsydian: '{n} {n|obsydian|obsydiany|obsydianów}',
  sol: '{n} {n|worek|worki|worków} soli',
  kokosy: '{n} {n|kokos|kokosy|kokosów}',
  dynie: '{n} {n|dynia|dynie|dyń}'
}
export const sztuk = (goods: Goods, n: number): string => tr(SZTUKI[goods], {n: Math.round(n)})

const Z_MAGAZYNU: Record<string, string> = {
  'plac-skladowy': tr('z placu za płotem'),
  halda: tr('z hałdy'),
  silos: tr('z silosu'),
  chlodnia: tr('z chłodni'),
  sejf: tr('z sejfu'),
  'hala-magazyn': tr('z hali'),
  'magazyn-port': tr('ze spichlerza'),
  'centrum-log': tr('z centrum paczek'),
  'zbiorniki-paliw': tr('ze zbiorników')
}

export const lista = (slowa: readonly string[]): string => new Intl.ListFormat(locale()).format(slowa)

/** 25 s, 1 min 10 s, 4 min; twarde spacje, żeby liczba nie zostawała sama na końcu wiersza */
export function zegarem(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000))
  const [min, reszta] = [Math.floor(s / 60), s % 60]
  const napis = !min ? tr('{n} s', {n: s}) : reszta ? tr('{m} min {s} s', {m: min, s: reszta}) : tr('{n} min', {n: min})
  return napis.replaceAll(' ', '\u00a0')
}

/** Dwa place w dwóch miastach różnią się tylko miastem */
const miejsce = (skad: string, nazwa: string | undefined): string => (nazwa ? `${skad} (${nazwa})` : skad)

const kluczZrodla = (z: Zrodlo): string => ('magazyn' in z ? `m${z.magazyn}` : 'reka')

export interface Kurs {
  klucz: string
  skad: Zrodlo
  towary: {goods: Goods; n: number}[]
  zdanie: string
}

/** Pozycje z jednego miejsca jadą razem, więc są jednym zdaniem */
export function kursy(w: WycenaBudowy): Kurs[] {
  const razem = new Map<string, PozycjaWyceny[]>()
  for (const p of w.pozycje) {
    const klucz = kluczZrodla(p.skad)
    razem.set(klucz, [...(razem.get(klucz) ?? []), p])
  }
  return [...razem].map(([klucz, z]) => {
    const {skad, typ, nazwa} = z[0]!
    const co = lista(z.map(p => sztuk(p.goods, p.n)))
    const cena = zl(z.reduce((sum, p) => sum + p.dostawa, 0)).replaceAll(' ', '\u00a0')
    const czas = zegarem(Math.max(...z.map(p => p.czas)))
    const zdanie =
      klucz === 'reka'
        ? tr('{co} z podręcznego składu, od ręki', {co})
        : tr('{co} {skad}, {cena}, {czas}', {co, skad: miejsce(Z_MAGAZYNU[typ ?? ''] ?? tr('z magazynu'), nazwa), cena, czas})
    return {klucz, skad, towary: z, zdanie}
  })
}

// --- Czego brakuje ---

const wKatalogu = BUILDING_LIST.filter(b => b.price !== null).toSorted((a, b) => a.level - b.level || a.price! - b.price!)
/** Zakład i magazyn na ten towar, które da się postawić najwcześniej */
const zakladNa = (g: Goods): BuildingType | undefined => wKatalogu.find(b => b.makes === g)
const magazynNa = (g: Goods): BuildingType | undefined => wKatalogu.find(b => b.group === 'magazyn' && miejsceNa(b, g) > 0)

export const brakSlownie = ({goods, trzeba, ma}: BrakTowaru): string =>
  tr('Brakuje: {ile}. Masz {ma} z {trzeba}.', {ile: sztuk(goods, trzeba - ma), ma, trzeba})

/** Nazwa budynku, a przy takim, którego gracz jeszcze nie postawi, także poziom */
const nazwaOd = (b: BuildingType) =>
  b.level > (ui.me?.level ?? 1) ? msg('{nazwa} (od poziomu {n})', {nazwa: msg(b.name), n: b.level}) : msg(b.name)

/** Skąd wziąć brakujący towar i gdzie go trzymać; `krotko` mówi tylko, skąd */
export function skadWziac(g: Goods, krotko = false): string {
  const [kraina, zaklad, magazyn] = [krainaTowaru(g), zakladNa(g), krotko ? undefined : magazynNa(g)]
  if (kraina)
    return magazyn
      ? tr('Kupisz to na targu (kraina: {kraina}), a przechowa {magazyn}.', {kraina: msg(kraina), magazyn: nazwaOd(magazyn)})
      : tr('Kupisz to na targu (kraina: {kraina}).', {kraina: msg(kraina)})
  if (!zaklad) return ''
  return magazyn
    ? tr('Da ci to {zaklad}, a przechowa {magazyn}.', {zaklad: nazwaOd(zaklad), magazyn: nazwaOd(magazyn)})
    : tr('Da ci to {zaklad}.', {zaklad: nazwaOd(zaklad)})
}

/** Dostawa, która już jedzie na plac budowy */
export function stanDostawy(d: Dostawa, teraz: number): string {
  const co = sztuk(d.goods, d.n)
  if ('podreczny' in d.skad || teraz >= d.przyjazd) return tr('{co}: na miejscu', {co})
  return tr('{co}: jedzie, jeszcze {czas}', {co, czas: zegarem(d.przyjazd - teraz)})
}

export const nazwaBudynku = (id: string): string => tr(buildingType(id).name)
