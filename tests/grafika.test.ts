import {afterEach, beforeEach, expect, it, vi} from 'vitest'
import {otworz, yuv, zakoduj} from '../src/client/grafika.ts'
import {readWebp} from '../src/server/webp.ts'
import {GRAFIKA_MAX, rozmiarGrafiki, TABLICE} from '../src/shared/catalog/tablice.ts'

/** Safari na iPhone: `toBlob` nie zna WebP, a `VideoEncoder` umie VP8. W Node nie ma ani jednego, ani drugiego. */

// --- Udawany koder ---

let encoded: {w: number; h: number; bitrate: number; frame: Uint8Array}[] = []
/** Ile waży klatka przy danym przepływie */
let weigh: (bitrate: number) => number = () => 30_000

class FakeFrame {
  readonly data: Uint8Array
  readonly init: {format: string; codedWidth: number; codedHeight: number}
  constructor(data: Uint8Array, init: FakeFrame['init']) {
    if (data.length !== (init.codedWidth * init.codedHeight * 3) / 2 || init.format !== 'I420') throw new TypeError('zła klatka')
    this.data = data
    this.init = init
  }
  close(): void {}
}
class FakeEncoder {
  readonly #out: (chunk: object) => void
  #config = {width: 0, height: 0, bitrate: 0}
  constructor({output}: {output: (chunk: object) => void}) {
    this.#out = output
  }
  configure(config: {codec: string; width: number; height: number; bitrate: number}): void {
    if (config.codec !== 'vp8') throw new TypeError('nie ten koder')
    this.#config = config
  }
  encode(frame: FakeFrame): void {
    const {width: w, height: h, bitrate} = this.#config
    encoded.push({w, h, bitrate, frame: frame.data})
    const key = new Uint8Array(weigh(bitrate))
    key.set([0x10, 0, 0, 0x9d, 0x01, 0x2a, w & 255, w >> 8, h & 255, h >> 8])
    this.#out({type: 'key', byteLength: key.length, copyTo: (to: Uint8Array) => to.set(key)})
  }
  async flush(): Promise<void> {}
  close(): void {}
}

const pixels = (w: number, h: number, [r, g, b]: number[]): ImageData => {
  const data = new Uint8ClampedArray(w * h * 4)
  for (let i = 0; i < data.length; i += 4) data.set([r!, g!, b!, 255], i)
  return {data, width: w, height: h} as ImageData
}
/** Płótno z Safari: o cokolwiek się poprosi, oddaje PNG */
const canvas = (w: number, h: number, type = 'image/png'): HTMLCanvasElement =>
  ({
    width: w,
    height: h,
    toBlob: (done: (b: Blob) => void) => done(new Blob([new Uint8Array(100)], {type})),
    getContext: () => ({getImageData: () => pixels(w, h, [51, 102, 204])})
  }) as unknown as HTMLCanvasElement

beforeEach(() => {
  encoded = []
  weigh = () => 30_000
  vi.stubGlobal('VideoEncoder', FakeEncoder)
  vi.stubGlobal('VideoFrame', FakeFrame)
})
afterEach(() => void vi.unstubAllGlobals())

const onServer = async (file: Blob): Promise<ReturnType<typeof readWebp>> => readWebp(Buffer.from(await file.arrayBuffer()))

it('bez WebP w toBlob grafika na każdy nośnik i tak przechodzi przez serwer', async () => {
  for (const t of TABLICE) {
    const {w, h} = rozmiarGrafiki(t.id)
    const file = await zakoduj(canvas(w, h))
    expect(file.type).toBe('image/webp')
    expect(await onServer(file), t.id).toMatchObject({w, h})
  }
  // Nieparzysta klatka dostaje w pudełku bajt dopełnienia
  weigh = () => 30_001
  expect(await onServer(await zakoduj(canvas(864, 576)))).toMatchObject({w: 864, h: 576})
})

it('gdy przeglądarka umie WebP, koder filmowy śpi', async () => {
  expect((await zakoduj(canvas(864, 576, 'image/webp'))).size).toBe(100)
  expect(encoded).toHaveLength(0)
})

it('za ciężka klatka koduje się jeszcze raz, słabiej, zamiast odbić się od serwera', async () => {
  weigh = bitrate => (bitrate > 100_000 ? GRAFIKA_MAX + 1 : 90_000)
  const file = await zakoduj(canvas(864, 576))
  expect(file.size).toBeLessThanOrEqual(GRAFIKA_MAX)
  expect(encoded).toHaveLength(4)
  weigh = () => GRAFIKA_MAX + 1
  await expect(zakoduj(canvas(864, 576))).rejects.toThrow('za dużo szczegółów')
})

it('bez kodera mówi, co zrobić, i nie wysyła niczego popsutego', async () => {
  vi.stubGlobal('VideoEncoder', undefined)
  await expect(zakoduj(canvas(864, 576))).rejects.toThrow('Zaktualizuj ją')
})

it('kolory liczy tak, jak czyta je WebP', () => {
  const flat = (rgb: number[]): number[] => {
    const out = yuv(pixels(4, 2, rgb))
    expect(out).toHaveLength(12)
    return [out[0]!, out[8]!, out[10]!]
  }
  // Wartości z normy BT.601 w wąskim zakresie
  expect(flat([0, 0, 0])).toEqual([16, 128, 128])
  expect(flat([255, 255, 255])).toEqual([235, 128, 128])
  expect(flat([255, 0, 0])).toEqual([81, 90, 240])
  expect(flat([0, 0, 255])).toEqual([41, 240, 110])
})

// --- Otwieranie ---

/** Co przeglądarka zrobi z plikiem: rozmiar po obróceniu, czy da się rozpakować i czy na płótnie coś widać */
function browser({w = 0, h = 0, decodes = true, drawn = 255}: {w?: number; h?: number; decodes?: boolean; drawn?: number | null}): void {
  vi.stubGlobal('URL', {createObjectURL: () => 'blob:x', revokeObjectURL: () => undefined})
  vi.stubGlobal(
    'Image',
    class {
      src = ''
      naturalWidth = w
      naturalHeight = h
      decode = (): Promise<void> => (decodes ? Promise.resolve() : Promise.reject(new Error('EncodingError')))
    }
  )
  vi.stubGlobal('document', {
    createElement: () => {
      const c = {width: 0, height: 0}
      return Object.assign(c, {
        getContext: () => ({
          drawImage: () => {
            if (drawn === null) throw new Error('InvalidStateError')
          },
          getImageData: () => ({data: new Uint8ClampedArray(c.width * c.height * 4).fill(drawn ?? 0)})
        })
      })
    }
  })
}
const jpg = new Blob([new Uint8Array([0xff, 0xd8, 0xff])])
const heic = new Blob([new Uint8Array([0, 0, 0, 36]), 'ftypheic', new Uint8Array(4), 'mif1MiHEheic'])

it('ogromne zdjęcie zmniejsza, a pionowe zostaje pionowe', async () => {
  browser({w: 6048, h: 8064})
  expect(await otworz(jpg)).toMatchObject({width: 1536, height: 2048})
  // 48 Mpx, których nie da się rozpakować w całości, ale pomniejszone rysują się dobrze
  browser({w: 8064, h: 6048, decodes: false})
  expect(await otworz(jpg)).toMatchObject({width: 2048, height: 1536})
  browser({w: 9000, h: 1})
  expect(await otworz(jpg)).toMatchObject({width: 2048, height: 1})
})

it('HEIC otwiera, gdzie się da, a gdzie się nie da, prosi o JPG', async () => {
  browser({w: 4032, h: 3024})
  expect(await otworz(heic)).toMatchObject({width: 2048, height: 1536})
  browser({decodes: false})
  await expect(otworz(heic)).rejects.toThrow('HEIC')
})

it('puste płótno po zbyt wielkim obrazie to nie jest biały baner, tylko zrozumiałe zdanie', async () => {
  browser({w: 20_000, h: 20_000, drawn: 0})
  await expect(otworz(jpg)).rejects.toThrow('za duża')
  browser({w: 20_000, h: 20_000, decodes: false, drawn: null})
  await expect(otworz(jpg)).rejects.toThrow('za duża')
  browser({decodes: false})
  await expect(otworz(jpg)).rejects.toThrow('Najpewniejszy jest JPG')
})
