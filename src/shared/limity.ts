/**
 * Ile czego wolno mieć naraz na danym poziomie. Wszystkie limity rosną razem z nim i żaden się nie kończy. Liczbę działek
 * liczy `plotLimit` w ziemia.ts, a drobiazgów `trinketLimit` w ozdoby.ts.
 */
type Limit = (level: number) => number

/**
 * Pociągi, tramwaje, autobusy i ciężarówki razem, także te w garażu. Na 33. poziomie jest ich równo 40, tyle co dawniej u
 * wszystkich: mniej więcej wtedy duża kolej zaczyna prosić o więcej. Każdy następny awans daje ich więcej niż poprzedni.
 */
export const vehicleLimit: Limit = level => Math.floor(12 + 0.4 * (level - 1) + (level - 1) ** 2 / 64)
/** Po dwa przystanki na pojazd: tyle potrzeba, żeby każdy mógł mieć własną linię */
export const stopLimit: Limit = level => 2 * vehicleLimit(level)
/** Tyle aut i osobno tyle statków */
export const garageLimit: Limit = level => 4 + Math.floor(level / 6)
/** Tyle zleceń, osobno tyle misji i osobno tyle paczek od kuriera */
export const taskLimit: Limit = level => 3 + Math.floor(level / 10)
/** Dostawy w drodze do magazynów */
export const deliveryLimit: Limit = level => 39 + level
export const friendLimit: Limit = level => 58 + 2 * level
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
