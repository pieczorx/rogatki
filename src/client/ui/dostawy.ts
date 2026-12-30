import {BUILDING_LIST, type BuildingType, buildingType} from '../../shared/catalog/buildings.ts'
import type {Goods} from '../../shared/catalog/types.ts'
import {locale, msg, tr} from '../../shared/i18n/tlumacz.ts'
import {type Dostawa, miejsceNa, type PozycjaWyceny, type WycenaBudowy, type Zrodlo} from '../../shared/surowce.ts'
import {ui} from '../state.ts'
import {zl} from './slowa.ts'

/** Zdania o materiałach: ile czego, skąd, za ile i na kiedy. Jedno zdanie na miejsce, z którego coś jedzie. */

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
  'centrum-log': tr('z centrum paczek')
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

const kluczZrodla = (z: Zrodlo): string => ('magazyn' in z ? `m${z.magazyn}` : 'podreczny' in z ? 'reka' : 'hurt')

export interface Kurs {
  klucz: string
  skad: Zrodlo
  towary: {goods: Goods; n: number}[]
  zdanie: string
  hurt: boolean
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
    const cena = zl(z.reduce((sum, p) => sum + p.towar + p.dostawa, 0)).replaceAll(' ', '\u00a0')
    const czas = zegarem(Math.max(...z.map(p => p.czas)))
    const zdanie =
      klucz === 'reka'
        ? tr('{co} z podręcznego składu, od ręki', {co})
        : klucz === 'hurt'
          ? tr('{co} z hurtowni, {cena}, {czas}', {co, cena, czas})
          : tr('{co} {skad}, {cena}, {czas}', {co, skad: miejsce(Z_MAGAZYNU[typ ?? ''] ?? tr('z magazynu'), nazwa), cena, czas})
    return {klucz, skad, towary: z, zdanie, hurt: klucz === 'hurt'}
  })
}

const MAGAZYNY = BUILDING_LIST.filter(b => b.magazyn && b.price !== null && b.group === 'magazyn').toSorted((a, b) => a.price! - b.price!)
const najtanszy = (towary: readonly Goods[]): BuildingType | undefined => MAGAZYNY.find(m => towary.every(g => miejsceNa(m, g) > 0))

/** Co zrobić, żeby następnym razem nie płacić hurtowni */
export function rada(w: WycenaBudowy): string | null {
  const zHurtowni = [...new Set(w.pozycje.filter(p => 'hurtownia' in p.skad).map(p => p.goods))]
  if (!zHurtowni.length) return null
  // Wystarczy miejsce na najdroższą część; reszta i tak zmieści się w tym samym albo następnym magazynie
  const drogie = w.pozycje.filter(p => 'hurtownia' in p.skad).toSorted((a, b) => b.towar - a.towar)[0]!.goods
  const m = najtanszy(zHurtowni) ?? najtanszy([drogie])
  if (!m) return null
  const co = {co: msg(m.name)}
  return m.level > (ui.me?.level ?? 1)
    ? tr('Hurtownia liczy sobie ponad dwa razy tyle. Od poziomu {n} postawisz własny magazyn: {co}.', {...co, n: m.level})
    : tr('Hurtownia liczy sobie ponad dwa razy tyle. Taniej wyjdzie z własnego magazynu: {co}.', co)
}

/** Dostawa, która już jedzie na plac budowy */
export function stanDostawy(d: Dostawa, teraz: number): string {
  const co = sztuk(d.goods, d.n)
  if ('podreczny' in d.skad || teraz >= d.przyjazd) return tr('{co}: na miejscu', {co})
  return tr('{co}: jedzie, jeszcze {czas}', {co, czas: zegarem(d.przyjazd - teraz)})
}

export const nazwaBudynku = (id: string): string => tr(buildingType(id).name)
