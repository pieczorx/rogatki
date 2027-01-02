/**
 * Jeden przelicznik prędkości aut: na liczniku 7 pól na sekundę to 110 km/h. Tak samo liczą znaki przy drodze, pulpit,
 * salon, panel auta i strona. Pociągi i statki mają własne skale, bo jeżdżą po innych liczbach.
 */
const LICZNIK = 110 / 7

export const zLicznika = (kmh: number): number => kmh / LICZNIK
/** Prędkość auta do pokazania: pełne kilometry na godzinę */
export const naLiczniku = (speed: number): number => Math.round(speed * LICZNIK)

/** Sekundy do setki na gładkim asfalcie, wprost z tego, jak rozpędza się auto; null, gdy tyle nie pojedzie */
export function doSetki(speed: number, acc: number): number | null {
  const sto = zLicznika(100)
  if (speed <= sto * 1.02) return null
  // Całka z przyspieszenia, które słabnie przy większej prędkości; patrz `roll` w jazda.ts
  return (speed / (acc * 0.85)) * Math.log(1.25 / (1.25 - (sto / speed) * 0.85))
}
