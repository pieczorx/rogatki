/**
 * Ile czego wolno mieć naraz na danym poziomie. Wszystkie limity rosną razem z nim i żaden się nie kończy. Liczbę działek
 * liczy `plotLimit` w ziemia.ts, a drobiazgów `trinketLimit` w ozdoby.ts.
 */
type Limit = (level: number) => number

/** Tyle razy więcej wolno, niż mówią same wzory: bez tego największa kolej w grze miała komplet i nie mogła rosnąć */
const ZAPAS = 1.25
const zZapasem =
  (limit: Limit): Limit =>
  level =>
    Math.floor(ZAPAS * limit(level))

/**
 * Pociągi, tramwaje, autobusy i ciężarówki razem, także te w garażu. Na początek 15, na 33. poziomie 50, a każde następne
 * dziesięć poziomów daje ich więcej niż poprzednie.
 */
export const vehicleLimit = zZapasem(level => Math.floor(12 + 0.4 * (level - 1) + (level - 1) ** 2 / 64))
/** Po dwa przystanki na pojazd: tyle potrzeba, żeby każdy mógł mieć własną linię */
export const stopLimit: Limit = level => 2 * vehicleLimit(level)
/** Tyle aut i osobno tyle statków */
export const garageLimit = zZapasem(level => 4 + Math.floor(level / 6))
/** Tyle zleceń, osobno tyle misji i osobno tyle paczek od kuriera */
export const taskLimit = zZapasem(level => 3 + Math.floor(level / 10))
/** Dostawy w drodze do magazynów */
export const deliveryLimit = zZapasem(level => 39 + level)
export const friendLimit = zZapasem(level => 58 + 2 * level)
/** Tyle tras tragarzy i osobno tyle bramek na taśmach. Ma starczyć każdemu, ale serwer musi je wszystkie obejść co sekundę. */
export const transportLimit: Limit = level => 100 + 10 * level
/** Pola taśm, czyli po dwadzieścia na każdą taśmę z dwiema bramkami */
export const beltLimit: Limit = level => 10 * transportLimit(level)

/** Poziom, od którego wolno mieć jeszcze jedną sztukę. Null, gdy wolno już teraz. */
export function levelForMore(limit: Limit, level: number, owned: number): number | null {
  if (owned < limit(level)) return null
  let next = level + 1
  while (limit(next) <= owned) next++
  return next
}
