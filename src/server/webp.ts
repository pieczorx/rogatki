/** Sam obraz z pliku WebP: rozmiar i ten sam plik złożony od nowa, bez niczego, co nie jest obrazem */
export interface Picture {
  w: number
  h: number
  data: Buffer
}

/** Kawałki, które bywają obok obrazu i które po prostu gubimy: profil kolorów, dane z aparatu, nagłówek rozszerzony */
const DROPPED = new Set(['VP8X', 'ICCP', 'EXIF', 'XMP '])

/**
 * Czyta bajty, a nie nazwę ani typ z nagłówka. Przyjmuje tylko zwykły, stratny WebP z jedną klatką: to wychodzi z płótna
 * przeglądarki. Bezstratny i przezroczysty odpada, bo to w ich rozpakowywaniu były najgorsze dziury przeglądarek, a tę
 * grafikę dostanie każdy, kto przejdzie obok. Do zapisu idzie plik zbudowany od nowa z samego obrazu.
 */
export function readWebp(file: Buffer): Picture | null {
  if (file.length < 30 || file.toString('latin1', 0, 4) !== 'RIFF' || file.toString('latin1', 8, 12) !== 'WEBP') return null
  if (file.readUInt32LE(4) !== file.length - 8) return null
  let frame: Buffer | null = null
  for (let at = 12; at < file.length;) {
    if (at + 8 > file.length) return null
    const name = file.toString('latin1', at, at + 4)
    const size = file.readUInt32LE(at + 4)
    const end = at + 8 + size
    if (end > file.length) return null
    if (name === 'VP8 ') {
      if (frame) return null
      frame = file.subarray(at + 8, end)
    } else if (!DROPPED.has(name)) return null
    // Kawałek o nieparzystej długości ma na końcu jeden pusty bajt
    at = end + (size & 1)
  }
  // Klatka kluczowa: najmłodszy bit 0, znacznik 9d 01 2a, a po nim szerokość i wysokość po 14 bitów
  if (!frame || frame.length < 10 || frame[0]! & 1 || frame.readUIntBE(3, 3) !== 0x9d012a) return null
  const w = frame.readUInt16LE(6) & 0x3fff
  const h = frame.readUInt16LE(8) & 0x3fff
  const pad = frame.length & 1
  const head = Buffer.alloc(20)
  head.write('RIFF', 0, 'latin1')
  head.writeUInt32LE(12 + frame.length + pad, 4)
  head.write('WEBPVP8 ', 8, 'latin1')
  head.writeUInt32LE(frame.length, 16)
  return {w, h, data: Buffer.concat([head, frame, Buffer.alloc(pad)])}
}
