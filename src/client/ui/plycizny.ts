import type {StatekType} from '../../shared/catalog/statki.ts'
import {CHUNK, chunkKey, inWorld, tileIndex, toChunk} from '../../shared/geo.ts'
import {type Dno, nieSzoruje} from '../../shared/glebokosc.ts'
import {przeplyniePod} from '../../shared/przejscie.ts'
import {isWater, Terrain} from '../../shared/worldgen.ts'
import {world} from '../world.ts'
import type {Kadr} from './mapa.ts'

/**
 * Mapa oczami sternika: czerwone kreski leżą na wodzie za płytkiej dla tego statku, a znak zakazu na mostach, pod którymi się
 * nie zmieści. Dzięki temu widać to przed rejsem, a nie na mieliźnie.
 */

const D = 4
/** Poniżej tylu punktów ekranu na pole rzeka jest cieńsza od kreski */
const Z_DALEKA = 0.55
const BUDZET_MS = 4

/** Rodzaje pól dla całej mapy, także daleko poza tym, co przysłał serwer. Zero znaczy: jeszcze nie sprawdzone. */
const rodzaje = new Map<number, Uint8Array>()
let teren: typeof world.gen | null = null
const dno: Dno = {
  kind(x, y) {
    if (!inWorld(x, y)) return Terrain.OCEAN
    const key = chunkKey(toChunk(x), toChunk(y))
    let tu = rodzaje.get(key)
    if (!tu) rodzaje.set(key, (tu = new Uint8Array(CHUNK * CHUNK)))
    const i = tileIndex(x, y)
    return ((tu[i] ||= world.kind(x, y) + 1) - 1) as Terrain
  }
}

/** Gotowe kawałki dla ostatnio oglądanego zanurzenia; `null` = wszędzie dość głęboko */
const kawalki = new Map<number, HTMLCanvasElement | null>()
let zanurzenie = -1

function kawalek(cx: number, cy: number, type: StatekType): HTMLCanvasElement | null {
  let obraz: ImageData | null = null
  for (let y = 0; y < CHUNK; y++)
    for (let x = 0; x < CHUNK; x++) {
      const [px, py] = [cx * CHUNK + x, cy * CHUNK + y]
      if (!isWater(dno.kind(px, py)) || nieSzoruje(dno, type, px, py)) continue
      obraz ??= new ImageData(CHUNK * D, CHUNK * D)
      for (let v = 0; v < D; v++)
        for (let u = 0; u < D; u++) {
          const kreska = (x * D + u + y * D + v) % 8 < 4
          obraz.data.set(kreska ? [214, 58, 42, 235] : [255, 232, 214, 150], ((y * D + v) * CHUNK * D + x * D + u) * 4)
        }
    }
  if (!obraz) return null
  const c = Object.assign(document.createElement('canvas'), {width: CHUNK * D, height: CHUNK * D})
  c.getContext('2d')!.putImageData(obraz, 0, 0)
  return c
}

function mosty(ctx: CanvasRenderingContext2D, k: Kadr, type: StatekType): void {
  for (const b of world.bridges.values()) {
    if (przeplyniePod(type, b)) continue
    const x = (b.x + 0.5 - k.x) * k.skala + k.w / 2
    const y = (b.y + 0.5 - k.y) * k.skala + k.h / 2
    if (x < -20 || y < -20 || x > k.w + 20 || y > k.h + 20) continue
    ctx.beginPath()
    ctx.arc(x, y, 8, 0, Math.PI * 2)
    ctx.fillStyle = '#cf3f2b'
    ctx.fill()
    ctx.strokeStyle = '#fff'
    ctx.lineWidth = 2
    ctx.stroke()
    ctx.fillStyle = '#fff'
    ctx.fillRect(x - 4.5, y - 1.5, 9, 3)
  }
}

/** Zwraca true, gdy część wody czeka jeszcze na następną klatkę */
export function rysujPlycizny(ctx: CanvasRenderingContext2D, k: Kadr, type: StatekType): boolean {
  if (teren !== world.gen) {
    teren = world.gen
    rodzaje.clear()
    kawalki.clear()
  }
  if (zanurzenie !== type.zanurzenie) {
    zanurzenie = type.zanurzenie
    kawalki.clear()
  }
  if (k.skala < Z_DALEKA) return false
  const koniec = performance.now() + BUDZET_MS
  let czeka = false
  const [x0, y0] = [k.x - k.w / 2 / k.skala, k.y - k.h / 2 / k.skala]
  const bok = CHUNK * k.skala
  ctx.save()
  ctx.imageSmoothingEnabled = k.skala * k.px < D
  for (let cy = toChunk(y0); cy <= toChunk(y0 + k.h / k.skala); cy++)
    for (let cx = toChunk(x0); cx <= toChunk(x0 + k.w / k.skala); cx++) {
      const key = chunkKey(cx, cy)
      if (!world.explored.has(key)) continue
      let c = kawalki.get(key)
      if (c === undefined) {
        if (performance.now() > koniec) {
          czeka = true
          continue
        }
        kawalki.set(key, (c = kawalek(cx, cy, type)))
      }
      if (c) ctx.drawImage(c, (cx * CHUNK - x0) * k.skala, (cy * CHUNK - y0) * k.skala, bok, bok)
    }
  if (k.skala > 1) mosty(ctx, k, type)
  ctx.restore()
  return czeka
}
