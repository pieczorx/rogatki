import type {OzdobaType} from './ozdoby.ts'

type Tablica = OzdobaType & {image: number}

/**
 * Nośniki na własną grafikę. Stoją jak każda ozdoba, ale kupuje się je za prawdziwe pieniądze (`shared/ceny.ts`),
 * więc w grze nic nie kosztują i nikt za nie nic nie oddaje.
 */
export const TABLICE: readonly Tablica[] = [
  {
    id: 'baner-plot',
    name: 'Baner na płocie',
    group: 'tablice',
    price: 0,
    image: 3,
    solid: 0.1,
    wide: 0.55,
    joke: 'Sąsiad przeczyta, nawet jeśli nie chce.'
  },
  {
    id: 'baner-stojak',
    name: 'Stojak przed sklep',
    group: 'tablice',
    price: 0,
    image: 2 / 3,
    solid: 0.12,
    joke: 'Każdy taki przewraca wiatr. Ten jeszcze o tym nie wie.'
  },
  {
    id: 'baner-tablica',
    name: 'Tablica przydrożna',
    group: 'tablice',
    price: 0,
    image: 3 / 2,
    solid: 0.1,
    wide: 0.5,
    joke: 'Druga rzecz przy drodze, której kierowcy nie czytają.'
  },
  {
    id: 'baner-billboard',
    name: 'Wielki billboard',
    group: 'tablice',
    price: 0,
    image: 2,
    light: {color: '#fff0cf', r: 4, power: 1},
    solid: 0.2,
    wide: 0.9,
    joke: 'Widać go z pociągu, z auta i z sąsiedniej gminy.'
  },
  {
    id: 'baner-flaga',
    name: 'Flaga na maszcie',
    group: 'tablice',
    price: 0,
    image: 3 / 2,
    solid: 0.1,
    joke: 'Własne państwo. Na razie bez hymnu.'
  },
  {
    id: 'baner-sciana',
    name: 'Baner na ścianie',
    group: 'tablice',
    price: 0,
    image: 3 / 2,
    mount: 'sciana',
    up: 0.7,
    joke: 'Zasłania okno, ale za to jaki widok z ulicy.'
  },
  {
    id: 'baner-ekran',
    name: 'Ekran LED',
    group: 'tablice',
    price: 0,
    image: 16 / 9,
    light: {color: '#cfe4ff', r: 5, power: 1.3},
    solid: 0.2,
    wide: 0.7,
    joke: 'Świeci tak, że cała ulica oszczędza na lampach.'
  },
  {
    id: 'baner-balon',
    name: 'Balon z banerem',
    group: 'tablice',
    price: 0,
    image: 2,
    solid: 0.15,
    wide: 0.5,
    joke: 'Na uwięzi, bo poprzedni jest już nad Bałtykiem.'
  },
  {
    id: 'baner-slup',
    name: 'Słup ogłoszeniowy',
    group: 'tablice',
    price: 0,
    image: 1,
    solid: 0.25,
    joke: 'Cztery strony, żeby nie dało się go obejść wzrokiem.'
  },
  {
    id: 'baner-most',
    name: 'Baner na mostku',
    group: 'tablice',
    price: 0,
    image: 4,
    wide: 0.9,
    joke: 'Mostek zbudowano tylko po to, żeby było na czym go powiesić.'
  },
  {
    id: 'baner-gablota',
    name: 'Podświetlana gablota',
    group: 'tablice',
    price: 0,
    image: 2 / 3,
    light: {color: '#eaf4ff', r: 3, power: 0.9},
    solid: 0.12,
    joke: 'Jak na przystanku, tylko szyba jest jeszcze cała.'
  },
  {
    id: 'baner-zagiel',
    name: 'Żagiel reklamowy',
    group: 'tablice',
    price: 0,
    image: 1 / 3,
    solid: 0.1,
    joke: 'Żeglować się nie da, ale z daleka wygląda na regaty.'
  },
  {
    id: 'baner-przyczepka',
    name: 'Przyczepka z reklamą',
    group: 'tablice',
    price: 0,
    image: 2,
    solid: 0.3,
    wide: 0.6,
    joke: 'Stoi tu tylko na chwilę. Od dziewięciu lat.'
  }
]

export const NOSNIKI: ReadonlyMap<string, Tablica> = new Map(TABLICE.map(t => [t.id, t]))

/** Tyle pikseli ma każda grafika, choć nośniki mają różne proporcje: przy drodze stoi ich naraz kilkadziesiąt */
const AREA = 768 * 384
/** Najcięższy plik, jaki przyjmie serwer */
export const GRAFIKA_MAX = 200 * 1024

/** Dokładny rozmiar grafiki na ten nośnik. Liczby są parzyste, bo tego chcą kodery obrazu. */
export function rozmiarGrafiki(type: string): {w: number; h: number} {
  const ratio = NOSNIKI.get(type)?.image ?? 1
  const w = Math.round(Math.sqrt(AREA * ratio) / 16) * 16
  return {w, h: Math.round(w / ratio / 2) * 2}
}
