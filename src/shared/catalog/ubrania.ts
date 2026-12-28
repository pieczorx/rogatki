import type {BiomeId} from '../biomy.ts'
import type {Slot} from '../ludzie.ts'
import {BRANDS} from './marki.ts'
import {CALOSC} from './ubrania/calosc.ts'
import {DODATKI} from './ubrania/dodatki.ts'
import {GLOWA} from './ubrania/glowa.ts'
import {NOGI} from './ubrania/nogi.ts'
import {STOPY} from './ubrania/stopy.ts'
import {TORS} from './ubrania/tors.ts'
import {WIERZCH} from './ubrania/wierzch.ts'
import {FARBY, type Farba, LITERY, type Wiersz} from './ubrania/wiersz.ts'
import {ZESTAWY} from './ubrania/zestawy.ts'

export type {Brand} from './marki.ts'

/** Krój to bryła, którą umie narysować render/chars/ubrania.ts. Marka dokłada kolory, nadruk, cenę i żart. */
export type CutId =
  // całość
  | 'skora'
  | 'sukienka'
  | 'suknia'
  | 'kombinezon'
  | 'ogrodniczki'
  | 'pizama'
  | 'szlafrok'
  | 'kostium'
  // tors
  | 'podkoszulek'
  | 'tshirt'
  | 'polo'
  | 'koszula'
  | 'bluza'
  | 'kaptur'
  | 'sweter'
  | 'golf'
  | 'top'
  // wierzch
  | 'kurtka'
  | 'puchowka'
  | 'ramoneska'
  | 'marynarka'
  | 'plaszcz'
  | 'futro'
  | 'kamizelka'
  | 'peleryna'
  // nogi
  | 'jeansy'
  | 'dres'
  | 'bojowki'
  | 'eleganckie'
  | 'dzwony'
  | 'szorty'
  | 'spodniczka'
  | 'spodnica'
  | 'leginsy'
  | 'gacie'
  // stopy
  | 'sneakersy'
  | 'trampki'
  | 'klapki'
  | 'klapki-skarpety'
  | 'polbuty'
  | 'szpilki'
  | 'kozaki'
  | 'trapery'
  | 'kalosze'
  | 'japonki'
  | 'skarpety'
  | 'kapcie'
  | 'kroksy'
  | 'sandaly'
  // głowa
  | 'czapka'
  | 'daszek'
  | 'kapelusz'
  | 'beret'
  | 'opaska'
  | 'kaszkiet'
  | 'kubelek'
  | 'uszanka'
  | 'zaba'
  | 'szlafmyca'
  | 'cylinder'
  | 'sombrero'
  | 'kask'
  | 'korona'
  | 'walki'
  | 'nauszniki'
  | 'leb'
  // oczy
  | 'okulary'
  | 'okulary-okragle'
  | 'okulary-kocie'
  | 'okulary-sport'
  | 'gogle'
  // szyja
  | 'szalik'
  | 'krawat'
  | 'lancuch'
  | 'apaszka'
  | 'komin'
  | 'muszka'
  | 'korale'
  | 'boa'
  // ręce
  | 'rekawiczki'
  | 'zegarek'
  | 'boks'
  | 'bransoleta'
  // plecy
  | 'torebka'
  | 'nerka'
  | 'plecak'
  | 'reklamowka'
  | 'walizka'
  | 'kosz'
  | 'skrzydla'
  | 'gitara'
  /** Czapki, okulary i stroje z pierwszej wersji: `old` mówi które */
  | 'dawne'

/**
 * Nadruk albo wzór, po przecinku: `krata`, `paski,znak`, `napis:NIE MOJA|ROGATKA`. Rysuje je render/chars/nadruki.ts.
 * Samo `napis` to napis marki, a `znak` to jej znak.
 */
export type PrintId = string

export interface Garment {
  /** Zawsze z przedrostkiem `u:`, bo tym samym id kupuje się je w sklepie i wiesza w szafie */
  id: string
  name: string
  slot: Slot
  cut: CutId
  brand?: string
  /** Główny, drugi i ozdobny */
  colors: readonly string[]
  print?: PrintId
  /** Dla kroju `dawne`: `hat:korona`, `glasses:kino`, `outfit:dres` */
  old?: string
  /** 0 = ma je każdy od początku */
  price: number
  level?: number
  /** Kupisz tylko w tej krainie */
  biome?: BiomeId
  /** Jak dobrze grzeje i jak dobrze trzyma suchość, 0-1; czyta to shared/skutki.ts */
  warm?: number
  wet?: number
  joke: string
}

/** Gdzie się nosi każdy krój */
const MIEJSCA: Partial<Record<Slot, string>> = {
  calosc: 'skora sukienka suknia kombinezon ogrodniczki pizama szlafrok kostium',
  tors: 'podkoszulek tshirt polo koszula bluza kaptur sweter golf top',
  wierzch: 'kurtka puchowka ramoneska marynarka plaszcz futro kamizelka peleryna',
  nogi: 'jeansy dres bojowki eleganckie dzwony szorty spodniczka spodnica leginsy gacie',
  stopy: 'sneakersy trampki klapki klapki-skarpety polbuty szpilki kozaki trapery kalosze japonki skarpety kapcie kroksy sandaly',
  glowa: 'czapka daszek kapelusz beret opaska kaszkiet kubelek uszanka zaba szlafmyca cylinder sombrero kask korona walki nauszniki leb',
  oczy: 'okulary okulary-okragle okulary-kocie okulary-sport gogle',
  szyja: 'szalik krawat lancuch apaszka komin muszka korale boa',
  rece: 'rekawiczki zegarek boks bransoleta',
  plecy: 'torebka nerka plecak reklamowka walizka kosz skrzydla gitara'
}
export const SLOT_OF: Readonly<Partial<Record<CutId, Slot>>> = Object.fromEntries(
  Object.entries(MIEJSCA).flatMap(([slot, cuts]) => cuts.split(' ').map(cut => [cut, slot as Slot]))
)

const WIERSZE: readonly Wiersz[] = [...TORS, ...WIERZCH, ...NOGI, ...CALOSC, ...STOPY, ...GLOWA, ...DODATKI]

const uszyj = ([id, name, cut, brand, colors, price, , joke, o]: Wiersz): Garment => ({
  id: `u:${id}`,
  name,
  slot: SLOT_OF[cut]!,
  cut,
  ...(brand && {brand}),
  colors: colors.split(' ').map(c => FARBY[c as Farba]),
  price,
  joke,
  ...o
})

export const GARMENT_LIST: readonly Garment[] = [
  {
    id: 'u:skora-mamuta',
    name: 'Skóra mamuta',
    slot: 'calosc',
    cut: 'skora',
    colors: ['#8a5a33', '#5d3a22', '#d9c39a'],
    price: 0,
    warm: 0.4,
    joke: 'Jedyny krój w epoce. Mamut prosi o zwrot.'
  },
  ...WIERSZE.map(uszyj)
]
export const GARMENTS: ReadonlyMap<string, Garment> = new Map(GARMENT_LIST.map(g => [g.id, g]))
export const garment = (id: string | undefined): Garment | undefined => (id === undefined ? undefined : GARMENTS.get(id))

/** Co wisi w którym sklepie z ubraniami: sklep -> id ubrań. Dokłada się do półek w rzeczy.ts. */
export const WIESZAKI: Readonly<Record<string, readonly string[]>> = wieszaki()

function wieszaki(): Record<string, string[]> {
  const out: Record<string, Set<string>> = {}
  const wiesz = (sklep: string, id: string): void => void (out[sklep] ??= new Set()).add(`u:${id}`)
  for (const [i, w] of WIERSZE.entries()) {
    const [id, , , brand, , price, gdzie, , o] = w
    for (const litera of gdzie) wiesz(LITERY[litera as keyof typeof LITERY], id)
    // Towar krainy zostaje w krainie, a w wielkich sklepach jest po trochu wszystkiego, co ma metkę
    if (!brand || o?.biome) continue
    if (price >= 60 && price <= 3500 && i % 5 < 2) wiesz('outlet', id)
    if (price >= 40 && price <= 30_000 && i % 5 > 1) wiesz('centrum-handlowe', id)
    if (price >= 80 && price <= 900 && i % 5 === 3) wiesz('galeria', id)
  }
  for (const z of ZESTAWY) for (const id of z.items) wiesz(z.sklep, id)
  const cena = (id: string): number => GARMENTS.get(id)!.price
  return Object.fromEntries(Object.entries(out).map(([sklep, ids]) => [sklep, [...ids].sort((a, b) => cena(a) - cena(b))]))
}

/** Gotowe zestawy wiszące w tym sklepie, z pełnymi id */
export const zestawyW = (sklep: string): {id: string; name: string; joke: string; items: readonly string[]}[] =>
  ZESTAWY.filter(z => z.sklep === sklep).map(({id, name, joke, items}) => ({id, name, joke, items: items.map(i => `u:${i}`)}))

export const brandOf = (g: Garment): (typeof BRANDS extends ReadonlyMap<string, infer B> ? B : never) | undefined =>
  g.brand ? BRANDS.get(g.brand) : undefined
