import type {Polka} from '../../../shared/bilet.ts'

/** Okaz na wagonie. Czyta to też strona, więc bez Three.js. */
export interface Okaz {
  id: string
  polka: Polka
  /** Ile razy mniejszy albo większy niż w grze, żeby zmieścił się na wagonie */
  skala: number
  /** Długość wagonu */
  wagon: number
  kolor?: string
  /** Kąt, pod którym wygląda najlepiej, w stopniach */
  kat: number
  /** Kąt na telefonie, gdy coś jest za długie na wąski ekran */
  katPion?: number
  /** Kamera: odległość, wysokość celu i jak wysoko stoi */
  daleko: number
  cel: number
  wzwyz: number
}

/** Skład specjalny: lokomotywa i sześć wagonów, od przodu do końca. Wszystko stąd jest na liście `Z_BILETEM`. */
export const OKAZY = [
  {id: 'halny', polka: 'pojazd', skala: 1, wagon: 1.7, kat: 0, daleko: 3.9, cel: 0.66, wzwyz: 9},
  {id: 'bugatka', polka: 'auto', skala: 3.3, wagon: 2.5, kolor: '#3f8fd0', kat: -26, daleko: 4.6, cel: 0.8, wzwyz: 12},
  {id: 'tadz', polka: 'budynek', skala: 0.29, wagon: 2.6, kat: 20, daleko: 5.4, cel: 1, wzwyz: 12},
  {id: 'lotniskowiec', polka: 'statek', skala: 0.27, wagon: 3.9, kolor: '#6f7a82', kat: 20, katPion: 52, daleko: 6.1, cel: 0.9, wzwyz: 14},
  {id: 'empir', polka: 'budynek', skala: 0.2, wagon: 2.1, kat: 28, daleko: 7.3, cel: 1.6, wzwyz: 4},
  {id: 'kosmodrom', polka: 'budynek', skala: 0.62, wagon: 2.5, kat: 24, daleko: 6.4, cel: 1.35, wzwyz: 6},
  {id: 'burdz-halina', polka: 'budynek', skala: 0.165, wagon: 2.4, kat: 20, daleko: 9.2, cel: 2.05, wzwyz: 3}
] as const satisfies readonly Okaz[]

/** Kroki opowieści: powitanie, każdy okaz po kolei i podniesiony szlaban na koniec */
export const KROKOW = OKAZY.length + 2
