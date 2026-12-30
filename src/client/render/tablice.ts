import {CanvasTexture, LinearFilter, LinearMipmapLinearFilter, SRGBColorSpace} from 'three'
import type {OzdobaInfo} from '../../shared/protocol.ts'
import {colorOf, ozdobaType} from '../../shared/catalog/ozdoby.ts'
import {tr} from '../../shared/i18n/tlumacz.ts'

/** Miejsce na napis albo grafikę na modelu: środek, licem w stronę +Z obróconą o `turn` */
export interface Ekran {
  x: number
  y: number
  z: number
  w: number
  h: number
  /** Obrót lica w radianach, np. π dla drugiej strony tabliczki */
  turn?: number
  /** Odchylenie do tyłu, jak w potykaczu */
  lean?: number
  /** Kolor tła; bez niego widać to, co jest pod spodem */
  paper?: string
  /** Kolor pisma; `kolor` bierze ten, który wybrał właściciel */
  ink?: string
  /** Świeci sam: 0 to zwykła deska, 1 to neon */
  neon?: number
  /** Krój: zwykły druk, kreda na tablicy, rurka neonu, świetlna matryca */
  font?: 'druk' | 'kreda' | 'neon' | 'led'
  /** Co napisać, dopóki właściciel nic nie wymyślił */
  empty?: string
}

const DRUK = '"Sofia Sans Extra Condensed Variable", "Arial Narrow", sans-serif'
const KREDA = '"Segoe Print", "Bradley Hand", "Comic Sans MS", cursive'
/** Tyle pikseli ma pole wzdłuż boku; ponad to dłuższy bok się nie rozrasta */
const DENSITY = 560
const LONGEST = 768
/** Obrazek razem z pomniejszeniami to o trzecią część więcej niż same piksele */
const MEMORY = 40 * 1024 * 1024

interface Kept {
  texture: CanvasTexture
  bytes: number
  used: number
}
const kept = new Map<string, Kept>()
let bytes = 0
let clock = 0

function forget(key: string, k: Kept): void {
  k.texture.dispose()
  kept.delete(key)
  bytes -= k.bytes
}

/** Najdawniej oglądane wypadają pierwsze; to, co widać teraz, było użyte przed chwilą */
function squeeze(): void {
  if (bytes <= MEMORY) return
  for (const [key, k] of [...kept].toSorted((a, b) => a[1].used - b[1].used)) {
    if (bytes <= MEMORY) return
    forget(key, k)
  }
}

function sheet(w: number, h: number): {canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D} {
  const k = Math.min(DENSITY, LONGEST / Math.max(w, h))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(8, Math.round(w * k))
  canvas.height = Math.max(8, Math.round(h * k))
  return {canvas, ctx: canvas.getContext('2d')!}
}

/** Dzieli napis na wiersze, które mieszczą się na szerokość; za długie słowo łamie w środku */
function wrap(ctx: CanvasRenderingContext2D, text: string, wide: number): string[] {
  const lines: string[] = []
  let line = ''
  for (const word of text.split(' ')) {
    const longer = line ? `${line} ${word}` : word
    if (ctx.measureText(longer).width <= wide) {
      line = longer
      continue
    }
    if (line) lines.push(line)
    line = word
    while (ctx.measureText(line).width > wide && line.length > 1) {
      let n = line.length - 1
      while (n > 1 && ctx.measureText(line.slice(0, n)).width > wide) n--
      lines.push(line.slice(0, n))
      line = line.slice(n)
    }
  }
  if (line) lines.push(line)
  return lines
}

function write(ctx: CanvasRenderingContext2D, text: string, e: Ekran, ink: string): void {
  const {width: w, height: h} = ctx.canvas
  const font = e.font ?? 'druk'
  const pad = Math.min(w, h) * (font === 'neon' ? 0.13 : 0.08)
  const face = (size: number): string => (font === 'kreda' ? `600 ${size}px ${KREDA}` : `${font === 'neon' ? 620 : 780} ${size}px ${DRUK}`)
  const tall = font === 'kreda' ? 1.18 : 0.96
  let size = (h - pad * 2) / tall
  let lines = [text]
  // Największe pismo, przy którym cały napis jeszcze wchodzi
  for (; size > 6; size *= 0.93) {
    ctx.font = face(size)
    lines = wrap(ctx, text, w - pad * 2)
    // Słowo złamane w połowie czyta się gorzej niż mniejsze pismo
    const broken = size > 13 && text.split(' ').some(word => ctx.measureText(word).width > w - pad * 2)
    if (lines.length * size * tall <= h - pad * 2 && !broken) break
  }
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  const top = h / 2 - ((lines.length - 1) * size * tall) / 2
  const each = (run: (line: string, y: number) => void): void => lines.forEach((l, i) => run(l, top + i * size * tall + size * 0.03))
  if (font === 'neon') {
    // Rurka: szeroka poświata, potem kolor, a w środku prawie biały gaz
    ctx.lineJoin = ctx.lineCap = 'round'
    ctx.shadowColor = ink
    ctx.shadowBlur = size * 0.3
    ctx.strokeStyle = ink
    ctx.lineWidth = size * 0.085
    each((l, y) => ctx.strokeText(l, w / 2, y))
    ctx.shadowBlur = size * 0.1
    each((l, y) => ctx.strokeText(l, w / 2, y))
    ctx.shadowBlur = 0
    ctx.globalAlpha = 0.75
    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = size * 0.022
    each((l, y) => ctx.strokeText(l, w / 2, y))
    ctx.globalAlpha = 1
    return
  }
  ctx.fillStyle = ink
  if (font === 'led') {
    ctx.shadowColor = ink
    ctx.shadowBlur = size * 0.12
  }
  each((l, y) => ctx.fillText(l, w / 2, y))
  if (font !== 'led') return
  // Siatka diod: ciemne linie dzielą litery na punkty
  ctx.shadowBlur = 0
  ctx.fillStyle = 'rgb(8 8 12 / 0.55)'
  const step = Math.max(3, Math.round(h / 34))
  for (let x = 0; x < w; x += step) ctx.fillRect(x, 0, 1, h)
  for (let y = 0; y < h; y += step) ctx.fillRect(0, y, w, 1)
}

/** Grafika gracza rysuje się przyciętą do ramki, a gdy adres nie odpowiada, zostaje czysta tablica */
async function load(texture: CanvasTexture, ctx: CanvasRenderingContext2D, image: string): Promise<void> {
  const {width: w, height: h} = ctx.canvas
  try {
    const picture = new Image()
    // Własną grafikę, która dopiero czeka na akceptację, client/banery.ts podaje jako adres blob:
    picture.src = image.startsWith('blob:') ? image : `/banery/${encodeURIComponent(image)}`
    await picture.decode()
    const k = Math.max(w / picture.naturalWidth, h / picture.naturalHeight)
    const [dw, dh] = [picture.naturalWidth * k, picture.naturalHeight * k]
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(picture, (w - dw) / 2, (h - dh) / 2, dw, dh)
    texture.needsUpdate = true
  } catch {
    // Bez grafiki tablica zostaje pusta, a gra idzie dalej
  }
}

/** Napis, kolory i wymiary, od których zależy wygląd jednego ekranu */
function tresc(
  o: Pick<OzdobaInfo, 'type' | 'text' | 'image' | 'color'>,
  e: Ekran
): {key: string; text: string; ink: string; chosen: string} {
  const chosen = o.color ?? colorOf(ozdobaType(o.type))
  const ink = e.ink === 'kolor' ? chosen : (e.ink ?? '#23283a')
  const text = o.text || (e.empty ? tr(e.empty) : '')
  return {key: o.image ? `g|${o.image}|${e.w}x${e.h}` : `t|${text}|${ink}|${e.paper}|${e.font}|${e.w}x${e.h}`, text, ink, chosen}
}

/** Czy tablica jest już namalowana, bo nowa to parę milisekund */
export const namalowana = (o: Pick<OzdobaInfo, 'type' | 'text' | 'image' | 'color'>, e: Ekran): boolean => kept.has(tresc(o, e).key)

/**
 * Tekstura napisu albo grafiki na jednym ekranie rzeczy. Takie same napisy dzielą teksturę, a o tym, które tablice
 * są dość blisko, żeby w ogóle pytać, decyduje wołający: pytanie samo zaczyna wczytywanie.
 */
export function powierzchnia(o: Pick<OzdobaInfo, 'type' | 'text' | 'image' | 'color'>, e: Ekran): CanvasTexture {
  const {key, text, ink, chosen} = tresc(o, e)
  const known = kept.get(key)
  if (known) {
    known.used = ++clock
    return known.texture
  }
  const {canvas, ctx} = sheet(e.w, e.h)
  const paper = e.paper === 'kolor' ? chosen : e.paper
  if (paper) {
    ctx.fillStyle = paper
    ctx.fillRect(0, 0, canvas.width, canvas.height)
  }
  if (text && !o.image) write(ctx, text, e, ink)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.minFilter = LinearMipmapLinearFilter
  texture.magFilter = LinearFilter
  texture.anisotropy = 8
  if (o.image) void load(texture, ctx, o.image)
  const size = Math.round(canvas.width * canvas.height * 4 * 1.34)
  bytes += size
  kept.set(key, {texture, bytes: size, used: ++clock})
  squeeze()
  return texture
}
