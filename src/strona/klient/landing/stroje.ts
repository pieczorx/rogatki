import {type Garment, garment, GARMENT_LIST} from '../../../shared/catalog/ubrania.ts'
import {ZESTAWY} from '../../../shared/catalog/ubrania/zestawy.ts'
import {type BodyLook, DEFAULT_HUMAN, type HumanLook, putOn, type Slot, type Wear} from '../../../shared/ludzie.ts'
import {sequence} from '../../../shared/random.ts'

export interface Stroj {
  id: string
  /** Marka, której znak jest na przycisku; kostiumy mają zamiast niego swój obrazek */
  marka?: string
  ubrania: readonly string[]
}

/** Wieszaki w porcie: gotowe zestawy z prawdziwych sklepów gry */
export const STROJE: readonly Stroj[] = [
  {id: 'jaskinia', ubrania: ['skora-mamuta']},
  {id: 'abibas', marka: 'abibas', ubrania: ['dasz-abibas', 'ts-abibas2', 'dres-abibas', 'snea-abibas']},
  {id: 'luj', marka: 'luj', ubrania: ['okul-guczi', 'ts-luj', 'szorty-luj', 'klap-luj', 'tore-luj']},
  {id: 'szlaban', ubrania: ['kost-szlaban']},
  {id: 'parowoz', ubrania: ['kost-parowoz']}
]

const rzeczy = (id: string): Garment[] => (STROJE.find(s => s.id === id) ?? STROJE[0]!).ubrania.map(u => garment(`u:${u}`)!)
const ubierz = (lista: readonly Garment[]): Wear => lista.reduce<Wear>((w, g) => putOn(w, g), {})
/** Ktoś z tłumu w gotowym zestawie ze sklepu */
export const przechodzien = (zestaw: string, cialo: Partial<BodyLook>): HumanLook => ({
  ...DEFAULT_HUMAN,
  hair: 'krotkie',
  ...cialo,
  wear: ubierz(ZESTAWY.find(z => z.id === zestaw)!.items.map(u => garment(`u:${u}`)!))
})
/** Ktoś ubrany w rzeczy wybrane po jednej, na przykład 'kasz-bulka jeans-marmurek' */
export const czlowiek = (ubrania: string, cialo: Partial<BodyLook> = {}): HumanLook => ({
  ...DEFAULT_HUMAN,
  hair: 'krotkie',
  ...cialo,
  wear: ubierz(ubrania.split(' ').map(u => garment(`u:${u}`)!))
})

/** Losowy strój: po jednej rzeczy na miejsce, a okulary, torba i czapka nie zawsze */
function wylosuj(numer: number): Garment[] {
  const los = sequence(numer * 977 + 13)
  const miejsca: readonly (readonly [Slot, number])[] = [
    ['tors', 1],
    ['nogi', 1],
    ['stopy', 1],
    ['glowa', 0.75],
    ['oczy', 0.5],
    ['wierzch', 0.35],
    ['plecy', 0.4],
    ['szyja', 0.3]
  ]
  return miejsca.flatMap(([slot, szansa]) => {
    const lista = GARMENT_LIST.filter(g => g.slot === slot)
    const g = lista[Math.floor(los() * lista.length)]
    return g && los() < szansa ? [g] : []
  })
}

export const stroj = (id: string, los: number): Wear => ubierz(id === 'los' ? wylosuj(los) : rzeczy(id))
