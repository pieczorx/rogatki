import type {BiomeId} from './biomy.ts'
import {perkOf} from './catalog/rzeczy.ts'
import {GOODS, type Goods, type RegionGoods} from './catalog/types.ts'
import {clamp, distance, type Point} from './geo.ts'
import {skutek} from './skutki.ts'

/** Z czego słynie kraina. Tylko tutejszy targ to sprzedaje. */
export const REGION_GOODS: Readonly<Record<BiomeId, RegionGoods>> = {
  laki: 'miod',
  puszcza: 'borowiki',
  bor: 'jagody',
  bagna: 'zurawina',
  wrzosowiska: 'wrzos',
  lawenda: 'lawenda',
  step: 'slonecznik',
  sawanna: 'kawa',
  pustynia: 'szklo',
  kanion: 'marmur',
  tundra: 'futra',
  tajga: 'bale',
  lodowiec: 'lod',
  dzungla: 'kakao',
  bambus: 'bambus',
  sakura: 'herbata',
  wulkan: 'obsydian',
  solnisko: 'sol',
  tropiki: 'kokosy',
  jesienny: 'dynie'
}

const HOME = new Map<Goods, BiomeId>(Object.entries(REGION_GOODS).map(([biome, goods]) => [goods, biome as BiomeId]))
export const REGION_LIST = [...HOME.keys()] as RegionGoods[]
export const isRegional = (goods: Goods): goods is RegionGoods => HOME.has(goods)
export const homeOf = (goods: RegionGoods): BiomeId => HOME.get(goods)!

/**
 * Ile płacą za sztukę towaru przywiezionego z tak daleka. Na miejscu grosze, a na drugim końcu świata majątek:
 * dlatego opłaca się budować kolej dalej niż do sąsiedniej wsi.
 */
export const tradePrice = (goods: Goods, far: number): number => GOODS[goods].price * clamp(0.5 + far / 220, 0.5, 9)

// --- Skąd to jest ---

/** Dalej już nie szukamy: cena i tak doszła do sufitu */
export const FAR_AWAY = 1870

/**
 * Ile pól dzieli to miejsce od najbliższego kawałka każdej krainy. Odległość liczymy od krainy, a nie od miejsca zakupu:
 * towar w plecaku, wagonie i składzie nie musi wtedy pamiętać, skąd jest, a cena zależy tylko od miejsca, więc da się
 * ją pokazać na mapie przed wyprawą. Próbki gęstnieją blisko, bo tam różnica stu pól ma znaczenie.
 */
export function nearestLands(biomeAt: (x: number, y: number) => BiomeId, x: number, y: number): Partial<Record<BiomeId, number>> {
  const out: Partial<Record<BiomeId, number>> = {[biomeAt(x, y)]: 0}
  for (let r = 16; r < FAR_AWAY; r *= 1.14) {
    const n = Math.min(44, Math.ceil(r / 3))
    for (let i = 0; i < n; i++) {
      const a = ((i + (Math.round(r) % 2) / 2) / n) * Math.PI * 2
      out[biomeAt(Math.floor(x + Math.cos(a) * r), Math.floor(y + Math.sin(a) * r))] ??= Math.round(r)
    }
  }
  return out
}

export const farFrom = (lands: Partial<Record<BiomeId, number>>, goods: RegionGoods): number => lands[homeOf(goods)] ?? FAR_AWAY

// --- Popyt ---

/** Tyle sztuk jednego towaru wchłonie miejscowość, zanim cena spadnie do dna */
export const appetite = (population: number): number => 80 + Math.floor(population * 0.4)
export const POOR = 0.2
/** Po tylu ms połowa kupionego towaru jest zjedzona i cena wraca w górę */
export const HUNGER_MS = 5 * 60_000
/** Jaką część pełnej ceny płacą za następną sztukę, gdy tyle już kupiono */
export const demand = (sold: number, room: number): number => clamp(1 - (1 - POOR) * (sold / room), POOR, 1)

/** Czym wieś pali w piecu i co sypie kurom. Weźmie to każda, ale szybko ma dość: na dłuższą metę lepiej płaci zakład. */
export const VILLAGE_GOODS: ReadonlySet<Goods> = new Set<Goods>(['drewno', 'wegiel', 'zboze'])

// --- Targi ---

/** Kto handluje towarem krainy: ile sztuk trzyma na ladzie i ile na minutę dowożą okoliczni */
export const TRADERS: Readonly<Record<string, {shelf: number; rate: number}>> = {
  kram: {shelf: 20, rate: 10},
  'targ-krainy': {shelf: 80, rate: 45}
}
/** Za tyle kupuje się towar tam, skąd pochodzi, bez prowizji */
export const localPrice = (goods: Goods): number => GOODS[goods].price

// --- Plecak i skład ---

export const BAG = 10
export type Load = Partial<Record<Goods, number>>
export const loadOf = (bag: Load): number => Object.values(bag).reduce((a, b) => a + b, 0)
/** Ile sztuk się zmieści: plecak, wózek i bagażnik auta, które stoi obok */
export const bagRoom = (items: Readonly<Record<string, number>>, trunk = 0): number => BAG + perkOf(items, 'worek') + trunk
/** Z tylu pól sięga się do bagażnika własnego auta */
export const TRUNK_REACH = 6

export const STORE = 'magazyn'
/** Tyle sztuk jednego towaru mieści skład. Najdroższy cud chce naraz 2000 stali, więc mniej nie może. */
export const DEPOT_ROOM = 2500

// --- Dostawa ---

export const MAX_ORDERS = 3
export const deliveryFee = (far: number): number => Math.round(clamp(18 + far * 0.22, 18, 450))
export const deliveryMs = (far: number, sky = 1): number => Math.round(clamp(40 + far * 0.32, 40, 360) / sky) * 1000

/** Dokąd jedzie kurier; `post` to skrót z poczty głównej w okolicy, 0.4 = o 40% krócej */
export interface Address extends Point {
  post: number
}
/** Czas dostawy, ten sam w telefonie i na serwerze: pogoda zatrzymuje kuriera w drodze, a poczta go pogania */
export const courierMs = (shop: Point, home: Address, land: BiomeId, at: number): number =>
  Math.round(deliveryMs(distance(shop.x, shop.y, home.x, home.y), skutek('kurier', land, at)) * (1 - home.post))
/** Tak długo paczka czeka pod drzwiami, zanim wróci do sklepu */
export const PARCEL_MS = 24 * 60 * 60_000

// --- Telefon ---

/** Numerami wymieniają się tylko ci, którzy stoją obok siebie */
export const MEET_REACH = 4
export const SMS_LENGTH = 200
/** Ostatnie wiadomości: tyle na rozmowę i tyle w całym telefonie */
export const SMS_KEPT = 40
export const SMS_ALL = 300
export const SMS_A_MINUTE = 12
export const MAX_FRIENDS = 60
