import {GRAFIKA_MAX} from '../shared/catalog/tablice.ts'
import {tr} from '../shared/i18n/tlumacz.ts'

/** Cudzy plik zamieniony na obraz i z powrotem. Serwer przyjmuje tylko WebP, a przeglądarki różnie to znoszą. */

// --- Otwieranie ---

/** Więcej, niż ma największy nośnik, a mniej, niż Safari wpuszcza na jedno płótno */
const NAJWIEKSZY = 2048
/** Tyle punktów Safari jeszcze rysuje; powyżej potrafi oddać puste płótno i nic nie powiedzieć */
const DUZO = 4096 * 4096

/** Otwiera plik i od razu go zmniejsza. Obrót zdjęcia z telefonu robi po drodze sama przeglądarka. */
export async function otworz(plik: Blob): Promise<HTMLCanvasElement> {
  const adres = URL.createObjectURL(plik)
  try {
    const img = new Image()
    img.src = adres
    // Ogromnych zdjęć przeglądarka nie rozpakuje w całości, ale pomniejszone często i tak narysuje
    await img.decode().catch(() => undefined)
    const {naturalWidth: w, naturalHeight: h} = img
    const c = w && h ? narysuj(img, w, h) : null
    if (c) return c
    if (await heic(plik)) throw new Error(tr('Ta przeglądarka nie otwiera zdjęć HEIC. Zapisz je jako JPG i spróbuj jeszcze raz.'))
    if (w * h > DUZO) throw new Error(tr('Ta grafika jest za duża nawet na billboard. Zmniejsz ją i spróbuj jeszcze raz.'))
    throw new Error(tr('Tego pliku nie da się otworzyć. Najpewniejszy jest JPG albo PNG.'))
  } finally {
    URL.revokeObjectURL(adres)
  }
}

/** Null, gdy przeglądarka nie narysowała ani jednego punktu */
function narysuj(img: HTMLImageElement, w: number, h: number): HTMLCanvasElement | null {
  const k = Math.min(1, NAJWIEKSZY / Math.max(w, h))
  const c = document.createElement('canvas')
  c.width = Math.max(1, Math.round(w * k))
  c.height = Math.max(1, Math.round(h * k))
  const ctx = c.getContext('2d', {willReadFrequently: true})!
  ctx.imageSmoothingQuality = 'high'
  try {
    ctx.drawImage(img, 0, 0, c.width, c.height)
  } catch {
    return null
  }
  const {data} = ctx.getImageData(0, 0, c.width, c.height)
  for (let i = 3; i < data.length; i += 4) if (data[i]) return c
  return null
}

/** Po treści, bo nazwa i typ bywają puste albo zmyślone */
async function heic(plik: Blob): Promise<boolean> {
  const poczatek = String.fromCharCode(...new Uint8Array(await plik.slice(4, 32).arrayBuffer()))
  return /^ftyp.*(?:hei[cfmsx]|hev[cmsx])/s.test(poczatek)
}

// --- Zapis do WebP ---

const JAKOSC = [0.9, 0.8, 0.68, 0.5, 0.3]

/** Rysowanie na płótnie i zapis od nowa gubi po drodze wszystko, co nie jest obrazem, także miejsce zrobienia zdjęcia */
export async function zakoduj(plotno: HTMLCanvasElement): Promise<Blob> {
  for (const q of JAKOSC) {
    const plik = await new Promise<Blob | null>(done => plotno.toBlob(done, 'image/webp', q))
    // Safari nie zapisuje WebP i bez słowa oddaje PNG
    if (plik?.type !== 'image/webp') return klatkaVp8(plotno)
    if (plik.size <= GRAFIKA_MAX) return plik
  }
  throw new Error(tr(ZA_GESTA))
}
const ZA_GESTA = 'Ta grafika ma za dużo szczegółów. Wybierz spokojniejszą.'

/** W bitach na sekundę. Koder tylko celuje w tę wagę i powyżej pierwszej już nic nie poprawia, więc następne są dużo niższe. */
const PRZEPLYW = [6_000_000, 600_000, 200_000, 50_000]

/** Stratny WebP to jedna klatka filmu VP8 w pudełku RIFF, a taką klatkę Safari zrobić już umie */
async function klatkaVp8(plotno: HTMLCanvasElement): Promise<Blob> {
  const {width, height} = plotno
  const punkty = yuv(plotno.getContext('2d')!.getImageData(0, 0, width, height))
  for (const bitrate of PRZEPLYW) {
    const klatka = await koduj(punkty, width, height, bitrate).catch(() => null)
    if (!klatka) throw new Error(tr('Ta przeglądarka nie umie zapisać grafiki. Zaktualizuj ją albo spróbuj na innym urządzeniu.'))
    const plik = pudelko(klatka)
    if (plik.size <= GRAFIKA_MAX) return plik
  }
  throw new Error(tr(ZA_GESTA))
}

/** Przeglądarka przeliczyłaby kolory po filmowemu (BT.709), a WebP czyta się zawsze jako BT.601 i logo zmieniałoby odcień */
export function yuv({data, width: w, height: h}: ImageData): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array((w * h * 3) / 2)
  const u = w * h
  const v = u + u / 4
  for (let y = 0; y < h; y += 2)
    for (let x = 0; x < w; x += 2) {
      let [r, g, b] = [0, 0, 0]
      for (const at of [y * w + x, y * w + x + 1, (y + 1) * w + x, (y + 1) * w + x + 1]) {
        const [R, G, B] = [data[at * 4]!, data[at * 4 + 1]!, data[at * 4 + 2]!]
        out[at] = Math.round(16 + (65.738 * R + 129.057 * G + 25.064 * B) / 256)
        r += R
        g += G
        b += B
      }
      const at = ((y / 2) * w) / 2 + x / 2
      out[u + at] = Math.round(128 + (-37.945 * r - 74.494 * g + 112.439 * b) / 1024)
      out[v + at] = Math.round(128 + (112.439 * r - 94.154 * g - 18.285 * b) / 1024)
    }
  return out
}

async function koduj(punkty: Uint8Array<ArrayBuffer>, width: number, height: number, bitrate: number): Promise<Uint8Array<ArrayBuffer>> {
  let klatka: Uint8Array<ArrayBuffer> | null = null
  const koder = new VideoEncoder({
    output: k => {
      if (k.type === 'key') k.copyTo((klatka = new Uint8Array(k.byteLength)))
    },
    error: () => undefined
  })
  koder.configure({codec: 'vp8', width, height, bitrate, framerate: 5})
  const obraz = new VideoFrame(punkty, {format: 'I420', codedWidth: width, codedHeight: height, timestamp: 0})
  koder.encode(obraz, {keyFrame: true})
  obraz.close()
  await koder.flush()
  koder.close()
  if (!klatka) throw new Error('bez klatki')
  return klatka
}

function pudelko(dane: Uint8Array<ArrayBuffer>): Blob {
  const reszta = dane.length & 1
  const glowa = new DataView(new ArrayBuffer(20))
  const napis = (at: number, s: string): void => [...s].forEach((c, i) => glowa.setUint8(at + i, c.charCodeAt(0)))
  napis(0, 'RIFF')
  glowa.setUint32(4, 12 + dane.length + reszta, true)
  napis(8, 'WEBPVP8 ')
  glowa.setUint32(16, dane.length, true)
  return new Blob([glowa.buffer, dane, new Uint8Array(reszta)], {type: 'image/webp'})
}
