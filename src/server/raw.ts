/**
 * Bajty jako Buffer nad tą samą pamięcią. Koder Socket.IO tylko Buffer wysyła jako zwykły ciąg bajtów,
 * a Uint8Array pakuje w typ, którego przeglądarka nie rozpakuje.
 */
export function raw(data: Uint8Array): Buffer
export function raw(data: Uint8Array | null): Buffer | null
export function raw(data: Uint8Array | null): Buffer | null {
  return data && Buffer.from(data.buffer, data.byteOffset, data.byteLength)
}
