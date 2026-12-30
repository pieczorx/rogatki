import {clamp} from './geo.ts'

/** Co kogoś rozjechało: od tego zależy, co mówi napis na ekranie */
export type Sprawca = 'pociag' | 'drezyna' | 'tramwaj' | 'autobus' | 'ciezarowka' | 'auto' | 'radiowoz'
/** Kto jeździ po szynach. Reszta zostawia ślady na asfalcie, a nie na podsypce. */
export const poSzynach = (s: Sprawca): boolean => s === 'pociag' || s === 'drezyna' || s === 'tramwaj'

/** Ile kosztuje spotkanie z pociągiem i jak długo trzyma woda. Serwer to liczy, a klient pokazuje te same liczby. */

const SHARE = 0.08
const LEAST = 20
const MOST = 5000

/** Rachunek za składanie w całość; kto nie ma nawet najmniejszej kwoty, tego składa gmina */
export const hospitalBill = (money: number): number => (money < LEAST ? 0 : clamp(Math.round(money * SHARE), LEAST, MOST))

/** Tyle ogląda się własny wypadek, zanim obraz ściemnieje */
export const SCENE_MS = 3400
/** A tyle po powrocie nic nie może nikogo rozjechać */
export const SAFE_MS = 5000

/** Czy czoło pociągu właśnie tędy przejechało. Najszybszy w jednej klatce pokonuje więcej, niż sam ma szerokości. */
export function struck(head: {x: number; y: number; angle: number}, v: number, x: number, y: number, reach: number): boolean {
  const [dx, dy] = [x - head.x, y - head.y]
  const [c, s] = [Math.cos(head.angle), Math.sin(head.angle)]
  const along = dx * c + dy * s
  return along < reach && along > -reach - v * 0.05 && Math.abs(dy * c - dx * s) < reach
}

/** Po takim czasie na głębokim oceanie przychodzi fala */
export const WAVE_MS = 14_000
