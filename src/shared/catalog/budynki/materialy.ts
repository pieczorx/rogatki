import type {BuildingType} from '../buildings.ts'
import {GOODS, type Goods} from '../types.ts'

/**
 * Z czego buduje się to, co nie ma w katalogu własnej listy. Zapłata się nie zmienia, dzieli się tylko na dwie części:
 * materiały są warte tyle, o ile spadła cena, a `wartosc` pamięta całość.
 */

/** Od tego poziomu budynek chce materiałów: wcześniej gracz nie ma jeszcze ani pociągu towarowego, ani gdzie ich trzymać */
export const Z_MATERIALOW_OD = 4
/** Tyle ceny idzie w materiały */
const CZESC = 0.12
/**
 * Dopiero od tego poziomu wolno chcieć stali, bo wtedy otwiera się huta. Kopalnia rudy ze stalą w przepisie zamykała koło:
 * bez niej nie ma rudy, bez rudy stali, a bez stali kopalni.
 */
const STAL_OD = 6

type Przepis = Partial<Record<Goods, number>>

const DREWNIANY: Przepis = {deski: 0.5, cegly: 0.5}
const MUROWANY: Przepis = {cegly: 1}
const ZELBETOWY: Przepis = {cegly: 0.55, stal: 0.45}
const WYSOKI: Przepis = {cegly: 0.4, stal: 0.6}
const Z_WINDA: Przepis = {cegly: 0.3, stal: 0.4, maszyny: 0.3}
const BLASZANY: Przepis = {stal: 1}

/** Od takiej ceny w środku jest już coś, co buczy i trzeba to oliwić */
const DROGI = 30_000

function przepisNa(b: BuildingType): Przepis {
  const cena = b.price!
  if (b.onWater) return {deski: 1}
  // Na pełnym morzu wszystko stoi na stalowych nogach
  if (b.naMorzu) return cena >= DROGI ? {stal: 0.6, deski: 0.2, maszyny: 0.2} : {stal: 0.6, deski: 0.4}
  if (cena >= DROGI) return Z_WINDA
  switch (b.group) {
    case 'dom':
      return cena < 1500 || (b.size > 1 && cena < 7000) ? DREWNIANY : MUROWANY
    case 'wiezowiec':
      return WYSOKI
    case 'paliwo':
      return BLASZANY
    case 'wydobycie':
      return {deski: 0.5, stal: 0.5}
    case 'sklep':
      return cena < 15_000 ? DREWNIANY : ZELBETOWY
    case 'uslugi':
      return cena < 5000 ? DREWNIANY : ZELBETOWY
    case 'kurort':
      return cena < 10_000 ? DREWNIANY : ZELBETOWY
    default:
      return ZELBETOWY
  }
}

/** Zakład nie może wymagać tego, co dopiero sam zrobi */
function bezSwojego(p: Przepis, b: BuildingType): [Goods, number][] {
  const lista = (Object.entries(p) as [Goods, number][]).filter(([co]) => co !== b.makes)
  const razem = lista.reduce((sum, [, ile]) => sum + ile, 0)
  return lista.map(([co, ile]) => [co, ile / razem])
}

const co = (n: number, krok: number): number => Math.round(n / krok) * krok
/** Na budowę nikt nie zamawia 37 cegieł */
const sztuk = (n: number): number => (n < 10 ? Math.max(2, Math.round(n)) : co(n, n < 60 ? 5 : n < 200 ? 10 : n < 1000 ? 50 : 100))
const okragla = (cena: number): number => co(cena, cena < 2000 ? 10 : cena < 20_000 ? 50 : cena < 100_000 ? 100 : 1000)

export const wartoscMaterialow = (m: Partial<Record<Goods, number>> | undefined): number =>
  (Object.entries(m ?? {}) as [Goods, number][]).reduce((sum, [goods, n]) => sum + GOODS[goods].price * n, 0)

/** Czy to stoi, zanim gracz ma skąd wziąć stal. Magazyn ma o poziom więcej czasu: dopiero w nim jest ją gdzie trzymać. */
const przedStala = ({group, level}: BuildingType): boolean => level < STAL_OD || (group === 'magazyn' && level === STAL_OD)

/** Zamiast stali tyle cegieł, ile są warte, więc cena budynku się nie zmienia */
function bezStali({stal = 0, ...reszta}: Przepis): Przepis {
  return stal ? {...reszta, cegly: sztuk((reszta.cegly ?? 0) + (stal * GOODS.stal.price) / GOODS.cegly.price)} : reszta
}

export function zMaterialami(b: BuildingType): BuildingType {
  if (b.level < Z_MATERIALOW_OD || b.price === null || b.materials) return b
  const materials: Partial<Record<Goods, number>> = {}
  for (const [goods, ile] of bezSwojego(przepisNa(b), b)) materials[goods] = sztuk((b.price * CZESC * ile) / GOODS[goods].price)
  const price = okragla(b.price - wartoscMaterialow(materials))
  return {...b, materials: przedStala(b) ? bezStali(materials) : materials, wartosc: b.price, price}
}
