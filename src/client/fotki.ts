import {shallowReactive} from 'vue'
import {FOTKA, FOTKA_BAJTOW} from '../shared/dary.ts'
import {actions} from './state.ts'

/** Zdjęcia w rozmowach: zmniejszanie przed wysłaniem i pamięć tego, co już przyszło */

/** Od najładniejszego: gęsty las waży dwa razy tyle co pusta plaża */
const JAKOSC = [0.74, 0.62, 0.5, 0.38, 0.26]

/**
 * Obrazek z aparatu albo z albumu w rozmiarze, który przyjmie serwer; null, gdy się nie da. Musi to być ArrayBuffer:
 * koder w przeglądarce rozpisałby Uint8Array na liczby, a za długa wiadomość zrywa połączenie.
 */
export async function naWyslanie(data: string): Promise<ArrayBuffer | null> {
  const img = new Image()
  img.src = data
  try {
    await img.decode()
  } catch {
    return null
  }
  const canvas = document.createElement('canvas')
  canvas.width = FOTKA.w
  canvas.height = FOTKA.h
  const k = Math.max(FOTKA.w / img.width, FOTKA.h / img.height)
  const [w, h] = [img.width * k, img.height * k]
  canvas.getContext('2d')!.drawImage(img, (FOTKA.w - w) / 2, (FOTKA.h - h) / 2, w, h)
  for (const q of JAKOSC) {
    const blob = await new Promise<Blob | null>(done => canvas.toBlob(done, 'image/jpeg', q))
    if (blob?.type === 'image/jpeg' && blob.size <= FOTKA_BAJTOW) return blob.arrayBuffer()
  }
  return null
}

/** Adres obrazka; null = wyblakł, a brak wpisu = jeszcze jedzie */
const obrazki = shallowReactive(new Map<number, string | null>())
const jada = new Set<number>()
/** Tyle obrazków trzyma karta przeglądarki; starsze przyjdą jeszcze raz, gdy ktoś do nich przewinie */
const PAMIEC = 60

export function obrazek(id: number): string | null | undefined {
  const jest = obrazki.get(id)
  if (jest === undefined && !jada.has(id)) {
    jada.add(id)
    void actions.act({t: 'fotka', id}).then(wynik => {
      jada.delete(id)
      // Zerwane połączenie to nie wyblakłe zdjęcie
      if (wynik.ok) zapamietaj(id, wynik.fotka ?? null)
    })
  }
  return jest
}

function zapamietaj(id: number, dane: Uint8Array | null): void {
  obrazki.set(id, dane && URL.createObjectURL(new Blob([new Uint8Array(dane)], {type: 'image/jpeg'})))
  for (const [stary, adres] of obrazki) {
    if (obrazki.size <= PAMIEC) break
    if (adres) URL.revokeObjectURL(adres)
    obrazki.delete(stary)
  }
}
