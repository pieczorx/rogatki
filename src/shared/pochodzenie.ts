import {BIOME, BIOME_IDS, BIOMES, type BiomeId} from './biomy.ts'
import {BUILDING_LIST, type BuildingType} from './catalog/buildings.ts'
import {GOODS, type Goods} from './catalog/types.ts'
import {homeOf, isRegional} from './handel.ts'
import {msg, type Said} from './i18n/tlumacz.ts'
import {NIE_Z_HURTOWNI} from './surowce.ts'
import type {Resource} from './worldgen.ts'

/**
 * Skąd bierze się towar i po czym poznać miejsce, w którym go szukać. Gra nie prowadzi za rękę do krainy, bo od tego jest zwiedzanie,
 * ale mówi, czego wypatrywać. Opisy trzymają się tego, co naprawdę rośnie i leży w `render/flora.ts` i `worldgen.ts`.
 */

/** Po czym poznać krainę, gdy się w niej stoi albo widzi ją z pociągu */
export const POZNASZ: Readonly<Record<BiomeId, Said>> = {
  laki: msg('Zielona trawa, pola i krowy przy płotach.'),
  puszcza: msg('Stary, ciemny las: dęby, paprocie i wielkie muchomory.'),
  bor: msg('Wysokie sosny na piasku, a między nimi mrowiska.'),
  bagna: msg('Płasko i mokro: oczka wody, wierzby i mgła.'),
  wrzosowiska: msg('Fioletowo aż po horyzont, a z wrzosów sterczą menhiry.'),
  lawenda: msg('Fioletowe rzędy na polach, oliwki i smukłe cyprysy.'),
  step: msg('Płasko, żółta trawa po kolana i prawie żadnego drzewa.'),
  sawanna: msg('Złota trawa, akacje jak parasole i grube baobaby.'),
  pustynia: msg('Piasek, wydmy i kaktusy.'),
  kanion: msg('Czerwona ziemia i skały w paski, ułożone jak schody.'),
  tundra: msg('Brunatna ziemia, porosty i drzewka po kolana.'),
  tajga: msg('Ciemne świerki w śniegowych czapach, jeden za drugim.'),
  lodowiec: msg('Biało przez cały rok, a skały są z lodu.'),
  dzungla: msg('Gęsto, zielono i ciągle leje. Liście większe od ciebie.'),
  bambus: msg('Jasnozielone tyczki wyższe od domu i kamienne lampiony.'),
  sakura: msg('Różowe drzewa kwitną tu przez cały rok.'),
  wulkan: msg('Czarna ziemia, zwęglone pnie i dymiące dziury.'),
  solnisko: msg('Biała, płaska ziemia popękana w kratkę i wieże z soli.'),
  tropiki: msg('Palmy, jasny piasek i mnóstwo morza.'),
  jesienny: msg('Pomarańczowe klony przez cały rok.')
}

/** Gdzie wypatrywać złoża */
const ZLOZE: Readonly<Record<Resource, Said>> = {
  drewno: msg('Złoża leżą w lasach. Najwięcej lasu mają: {krainy}.', {krainy: krainy(id => BIOME[id].relief.wood < -0.1)}),
  zboze: msg('Złoża leżą na polach uprawnych, a te mają tylko: {krainy}.', {krainy: krainy(id => BIOME[id].relief.field < 1)}),
  wegiel: msg('Złoża leżą na wzgórzach, tam gdzie ziemia zaczyna iść pod górę. Na płaskim ich nie ma.'),
  ruda: msg('Złoża leżą na wzgórzach, często obok węgla. Na płaskim ich nie ma.'),
  bursztyn: msg('Złoża leżą na plażach nad morzem. Nad jeziorem ich nie ma.'),
  ropa: msg('Pola ropy leżą na pełnym morzu, daleko od brzegu. Poznasz je po tłustej plamie i boi.')
}

/** Nazwy krain po przecinku; każda jest osobnym zdaniem do przetłumaczenia, więc składa je odbiorca */
function krainy(ok: (id: BiomeId) => boolean): Said {
  const [first, ...rest] = BIOME_IDS.filter(ok).map(id => msg(BIOMES[id]))
  return rest.reduce((a, b) => msg('{a}, {b}', {a, b}), first!)
}

const wKatalogu = BUILDING_LIST.filter(b => b.price !== null).toSorted((a, b) => a.level - b.level || a.price! - b.price!)
/** Hurtownia wozi tylko to, co zużywa jakiś zakład */
const DLA_ZAKLADOW: ReadonlySet<Goods> = new Set(BUILDING_LIST.flatMap(b => b.needs ?? []))

export interface Pochodzenie {
  goods: Goods
  /** Jedyna kraina, w której to jest; zwykłe towary jej nie mają */
  kraina?: BiomeId
  zloze?: Resource
  /** Kto to wydobywa albo robi: to, co da się postawić najwcześniej */
  budynek?: BuildingType
  /** Z czego powstaje */
  potrzeba: readonly Goods[]
  /** Skąd się bierze */
  skad: Said
  /** Czego wypatrywać; null, gdy robi się to w zakładzie, a ten stoi, gdzie chcesz */
  poznasz: Said | null
  kupisz: Said
  zamowisz: Said
}

const ZLOZA: ReadonlySet<string> = new Set(Object.keys(ZLOZE))

function opisz(goods: Goods): Pochodzenie {
  const wKramie = msg('W kramach tego nie sprzedają.')
  if (isRegional(goods)) {
    const kraina = homeOf(goods)
    return {
      goods,
      kraina,
      potrzeba: [],
      skad: msg('Jest tylko w jednej krainie: {kraina}.', {kraina: msg(BIOMES[kraina])}),
      poznasz: POZNASZ[kraina],
      kupisz: msg('Kupisz w kramie, a kram stoi w co drugiej tamtejszej wsi.'),
      zamowisz: msg('Zamówić się nie da. Kto chce to mieć, musi tam dojechać.')
    }
  }
  const budynek = wKatalogu.find(b => b.makes === goods)
  const potrzeba = budynek?.needs ?? []
  const zloze = ZLOZA.has(goods) ? (goods as Resource) : undefined
  const kto = {kto: msg(budynek?.name ?? GOODS[goods].name)}
  return {
    goods,
    ...(zloze && {zloze}),
    ...(budynek && {budynek}),
    potrzeba,
    skad: zloze
      ? msg('Daje to {kto}. Taki budynek stawia się na złożu.', kto)
      : budynek?.naMorzu
        ? msg('Robi to {kto}. Stoi na pełnym morzu i niczego nie potrzebuje.', kto)
        : msg('Robi to {kto} z tego, co dowieziesz.', kto),
    poznasz: zloze ? ZLOZE[zloze] : null,
    kupisz: wKramie,
    zamowisz: NIE_Z_HURTOWNI.has(goods)
      ? msg('Zamówić się nie da: wożą to tylko własne kursy.')
      : DLA_ZAKLADOW.has(goods)
        ? msg('Da się zamówić do magazynu, o ile obok stoi zakład, który to zużywa.')
        : msg('Zamówić się nie da: trzeba to zrobić u siebie.')
  }
}

const znane = new Map<Goods, Pochodzenie>()
export function pochodzenie(goods: Goods): Pochodzenie {
  let p = znane.get(goods)
  if (!p) znane.set(goods, (p = opisz(goods)))
  return p
}
