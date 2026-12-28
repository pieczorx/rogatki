/**
 * Bajty jako Buffer nad tą samą pamięcią. Koder Socket.IO tylko Buffer wysyła jako zwykły ciąg bajtów,
 * a Uint8Array pakuje w typ, którego przeglądarka nie rozpakuje.
 */
export const raw = (data: Uint8Array): Buffer => Buffer.from(data.buffer, data.byteOffset, data.byteLength)

const layers = new WeakMap<Uint8Array | Uint16Array, Buffer>()

/** Warstwa kawałka jako Buffer. Żyje tak długo jak świat, a wysyła się ją setki razy na sekundę, więc opis powstaje raz. */
export function rawLayer(data: Uint8Array | Uint16Array | null): Buffer | null {
  if (!data) return null
  let bytes = layers.get(data)
  if (!bytes) layers.set(data, (bytes = Buffer.from(data.buffer, data.byteOffset, data.byteLength)))
  return bytes
}
