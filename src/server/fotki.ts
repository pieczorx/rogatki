import {FOTKA, FOTKA_BAJTOW} from '../shared/dary.ts'

/**
 * Zdjęcie z rozmowy przychodzi od gracza, więc może w nim być cokolwiek. Zostaje sam obrazek JPEG w małym rozmiarze:
 * bez dopisków, w których aparaty i programy chowają miejsce, datę i nazwisko, i bez niczego doklejonego za końcem.
 */
export function oczysc(dane: unknown): Uint8Array | null {
  // Zależnie od kodera po drugiej stronie bajty przychodzą w jednej albo w drugiej postaci
  const raw = dane instanceof ArrayBuffer ? new Uint8Array(dane) : dane
  if (!(raw instanceof Uint8Array) || raw.length < 200 || raw.length > FOTKA_BAJTOW) return null
  if (raw[0] !== 0xff || raw[1] !== 0xd8) return null
  const parts: Uint8Array[] = [raw.subarray(0, 2)]
  let size: {w: number; h: number} | null = null
  let i = 2
  while (i + 4 <= raw.length) {
    if (raw[i] !== 0xff) return null
    const marker = raw[i + 1]!
    const long = (raw[i + 2]! << 8) | raw[i + 3]!
    const end = i + 2 + long
    if (long < 2 || end > raw.length) return null
    // SOF0 i SOF2: zwykły i stopniowy JPEG. Innych przeglądarki nie robią.
    if (marker === 0xc0 || marker === 0xc2) size = {h: (raw[i + 5]! << 8) | raw[i + 6]!, w: (raw[i + 7]! << 8) | raw[i + 8]!}
    // Tablice, rozmiar i początek obrazu są potrzebne; dopiski (APP i COM) nie
    if (marker === 0xda) {
      const stop = koniec(raw, end)
      if (!size || stop < 0 || size.w < 16 || size.h < 16 || size.w > FOTKA.w || size.h > FOTKA.h) return null
      parts.push(raw.subarray(i, stop))
      return sklej(parts)
    }
    if (marker === 0xdb || marker === 0xc0 || marker === 0xc2 || marker === 0xc4 || marker === 0xdd) parts.push(raw.subarray(i, end))
    else if (!((marker >= 0xe0 && marker <= 0xef) || marker === 0xfe)) return null
    i = end
  }
  return null
}

/** Gdzie kończy się obraz: pierwszy znacznik końca za danymi */
function koniec(raw: Uint8Array, from: number): number {
  for (let i = from; i + 1 < raw.length; i++) if (raw[i] === 0xff && raw[i + 1] === 0xd9) return i + 2
  return -1
}

function sklej(parts: readonly Uint8Array[]): Uint8Array {
  const out = new Uint8Array(parts.reduce((sum, p) => sum + p.length, 0))
  let at = 0
  for (const p of parts) {
    out.set(p, at)
    at += p.length
  }
  return out
}
