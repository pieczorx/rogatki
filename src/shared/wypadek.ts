import {clamp} from './geo.ts'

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

/** Po takim czasie na głębokim oceanie przychodzi fala */
export const WAVE_MS = 14_000
