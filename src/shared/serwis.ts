import type {AutoType} from './catalog/auta.ts'
import {towPrice} from './jazda.ts'

/** Co robi się z autem, które już się ma */
export interface Service {
  name: string
  what: string
  verb: string
  price: (type: AutoType) => number
  /** Auto przyjeżdża samo, więc nie musi stać pod drzwiami */
  brings?: true
  /** Wybiera się kolor */
  paints?: true
}

/** Klucz to id budynku */
export const SERVICES: Readonly<Record<string, Service>> = {
  warsztat: {
    name: 'Sprowadzenie auta',
    what: 'Heniek przyciąga auto pod warsztat za pół ceny lawety i dolewa trochę paliwa.',
    verb: 'Ściągnij',
    price: type => Math.round(towPrice(type) / 2),
    brings: true
  },
  tuning: {
    name: 'Nowy lakier',
    what: 'Dowolny kolor, także taki, którego fabryka by nie podpisała.',
    verb: 'Maluj',
    price: type => Math.round(Math.min(12_000, 80 + (type.price ?? 0) * 0.04)),
    paints: true
  },
  skp: {
    name: 'Przegląd',
    what: 'Diagnosta obejdzie auto dookoła i powie, co myśli.',
    verb: 'Na kanał',
    price: () => 98
  },
  myjnia: {
    name: 'Mycie',
    what: 'Piana, szczotki i dziesięć minut dumy.',
    verb: 'Myj',
    price: type => (type.body === 'ciezarowka' || type.body === 'limuzyna' ? 45 : 25)
  }
}

/** Farby z tuningu: obok zwykłych te, od których bolą oczy */
export const PAINTS: readonly string[] = [
  '#f4f4ef',
  '#8b94a1',
  '#23252c',
  '#a8202a',
  '#e8701f',
  '#f0c21a',
  '#a9d12a',
  '#2f8a5c',
  '#2f9aa0',
  '#3f8fd0',
  '#23407f',
  '#8f3fa0',
  '#f27ab0',
  '#8a5a34',
  '#d9b24a',
  '#4fe0c0'
]

/** Co diagnosta wpisuje do zeszytu */
export const VERDICTS: readonly string[] = [
  'Przegląd ważny rok. Zderzak ważny do jutra.',
  'Hamulce działają. Obu kierowców przeszło na emeryturę.',
  'Coś stuka. Diagnosta też słyszał i podgłośnił radio.',
  'Światła świecą, choć nie tam, gdzie droga.',
  'Spaliny w normie. Norma z 1978.',
  'Pieczątka jest. Pytań nie było.',
  'Geometria kół dobra, geometria kierowcy do poprawki.',
  'W bagażniku znaleziono zimę. Zeszłoroczną.'
]
