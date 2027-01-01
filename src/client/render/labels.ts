import {
  type Camera,
  CanvasTexture,
  LinearFilter,
  type PerspectiveCamera,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  Vector3,
  type WebGLRenderer
} from 'three'
import {flagOf} from '../../shared/kraje.ts'
import {isRock} from '../../shared/worldgen.ts'
import {fillOf} from '../../shared/zapelnienie.ts'
import {BILET} from '../ui/ikony.ts'
import {OSOBA, SKRZYNIA, STOPNIE} from '../ui/zapelnienie.ts'
import {odKrawedzi, odsun, STRONY, zaslony, zPostacia} from '../ui/zaslony.ts'
import {world} from '../world.ts'

export type LabelStyle =
  | 'tablica'
  | 'gracz'
  | 'miasto'
  | 'zarobek'
  | 'krzyk'
  | 'strata'
  | 'dzialka'
  | 'oferta'
  | 'cena'
  | 'pociag'
  | 'pojazd'

const FONT = '"Sofia Sans Extra Condensed Variable", "Arial Narrow", sans-serif'
const SCALE = 3
/** Miejsce na miękki cień dookoła tabliczki */
const HALO = 5 * SCALE
const TAIL = 8 * SCALE

interface Look {
  size: number
  weight: number
  color: string
  back: string | null
  frame?: string
  outline?: string
  /** Wysokość napisu w polach */
  tall: number
  /** Największa część wysokości ekranu, jaką wolno zająć */
  most: number
  /** Z oczu: od ilu pól napis maleje i znika. Z góry widać wszystkie. */
  far: number
}

const LOOKS: Record<LabelStyle, Look> = {
  tablica: {size: 25, weight: 700, color: '#fbf8ee', back: '#1d3a66', frame: '#fbf8ee', tall: 0.5, most: 0.038, far: 22},
  miasto: {size: 32, weight: 800, color: '#fbf8ee', back: '#1c7f55', frame: '#fbf8ee', tall: 0.8, most: 0.056, far: 80},
  gracz: {size: 24, weight: 700, color: '#fbf8ee', back: null, outline: '#1a2c4d', tall: 0.34, most: 0.03, far: 15},

  /** Imię łodzi albo właściciel auta: wygląda jak imię gracza, ale schodzi z drogi temu, kto stoi obok */
  pojazd: {size: 24, weight: 700, color: '#fbf8ee', back: null, outline: '#1a2c4d', tall: 0.34, most: 0.03, far: 15},
  zarobek: {size: 34, weight: 800, color: '#ffd23f', back: null, outline: '#1a2c4d', tall: 0.66, most: 0.052, far: 40},
  /** Tabliczka na kołku: czyja ziemia, a żółta, gdy jest do kupienia */
  dzialka: {size: 21, weight: 720, color: '#2a2118', back: '#ead7ae', frame: '#8a6a43', tall: 0.46, most: 0.034, far: 18},
  oferta: {size: 23, weight: 800, color: '#2a2118', back: '#ffc83d', frame: '#8a5a10', tall: 0.56, most: 0.04, far: 26},
  cena: {size: 22, weight: 760, color: '#1b2338', back: '#f0d49c', frame: '#c1965a', tall: 0.66, most: 0.038, far: 24},
  strata: {size: 34, weight: 800, color: '#ff7a6b', back: null, outline: '#3a0f14', tall: 0.66, most: 0.052, far: 60},
  pociag: {size: 25, weight: 700, color: '#fbf8ee', back: '#1d3a66', frame: '#fbf8ee', tall: 0.42, most: 0.036, far: 22},
  krzyk: {size: 28, weight: 800, color: '#23304a', back: '#fffdf6', tall: 0.72, most: 0.07, far: 30}
}

interface Drawn {
  texture: CanvasTexture
  ratio: number
  used: number
  /** Ile razy cały napis jest wyższy od pierwszego wiersza */
  rows?: number
}
const textures = new Map<string, Drawn>()

/** Tarcza herbowa w kolorze właściciela, wysoka na `h` */
function crest(ctx: CanvasRenderingContext2D, x: number, y: number, h: number, color: string): void {
  const w = h * 0.8
  const path = (k: number): void => {
    const [a, b] = [w * k, h * k]
    ctx.beginPath()
    ctx.moveTo(x - a / 2, y - b / 2)
    ctx.lineTo(x + a / 2, y - b / 2)
    ctx.lineTo(x + a / 2, y + b * 0.08)
    ctx.lineTo(x, y + b / 2)
    ctx.lineTo(x - a / 2, y + b * 0.08)
    ctx.closePath()
  }
  path(1)
  ctx.fillStyle = '#fbf8ee'
  ctx.fill()
  path(0.8)
  ctx.fillStyle = color
  ctx.fill()
  // Druga połowa tarczy ciemniejsza, jak ścianka
  ctx.save()
  ctx.clip()
  ctx.fillStyle = 'rgba(0, 0, 0, 0.2)'
  ctx.fillRect(x, y - h / 2, w, h)
  ctx.restore()
}

/** Narysowane flagi; null = jeszcze się wczytuje. Pobiera się tylko te, których właściciele naprawdę stoją w okolicy. */
const flags = new Map<string, HTMLCanvasElement | null>()
const FLAG = {w: 96, h: 64}

/** Kod flagi, którą da się już narysować, albo pusty napis */
function flagReady(country: string | undefined): string {
  if (!country) return ''
  const known = flags.get(country)
  if (known === undefined) void loadFlag(country)
  return known ? country : ''
}

async function loadFlag(country: string): Promise<void> {
  flags.set(country, null)
  try {
    const svg = await (await fetch(flagOf(country))).text()
    const image = new Image(FLAG.w, FLAG.h)
    // Bez wymiarów w pliku Firefox nie rysuje SVG na płótnie
    image.src = `data:image/svg+xml,${encodeURIComponent(svg.replace('<svg', `<svg width="${FLAG.w}" height="${FLAG.h}"`))}`
    await image.decode()
    const canvas = document.createElement('canvas')
    canvas.width = FLAG.w
    canvas.height = FLAG.h
    canvas.getContext('2d')!.drawImage(image, 0, 0, FLAG.w, FLAG.h)
    flags.set(country, canvas)
  } catch {
    // Bez flagi zostaje samo imię
  }
}

/** Flaga w ramce koloru obwódki liter: bez niej białe flagi zlewałyby się ze śniegiem i z tabliczką */
function drawFlag(ctx: CanvasRenderingContext2D, flag: string, x: number, top: number, tall: number, rim: number, color: string): void {
  const wide = tall * (FLAG.w / FLAG.h)
  ctx.fillStyle = color
  ctx.fillRect(x - rim, top - rim, wide + rim * 2, tall + rim * 2)
  ctx.drawImage(flags.get(flag)!, x, top, wide, tall)
}

function kept(key: string, canvas: HTMLCanvasElement, rows?: number): Drawn {
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.minFilter = LinearFilter
  texture.generateMipmaps = false
  const made = {texture, ratio: canvas.width / canvas.height, used: performance.now(), rows}
  textures.set(key, made)
  if (textures.size > 260) forget()
  return made
}

function draw(text: string, style: LabelStyle, accent: string, flag = ''): Drawn {
  const key = `${style}|${accent}|${flag}|${text}`
  const known = textures.get(key)
  if (known) {
    known.used = performance.now()
    return known
  }
  const look = LOOKS[style]
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')!
  // To, co po dwóch spacjach, jest dopiskiem: liczba mieszkańców pod nazwą miasta
  const [main = '', note = ''] = text.split('  ')
  const font = `${look.weight} ${look.size * SCALE}px ${FONT}`
  const small = `700 ${look.size * 0.62 * SCALE}px ${FONT}`
  ctx.font = font
  const wide = ctx.measureText(main).width
  ctx.font = small
  const extra = note ? ctx.measureText(note).width + 8 * SCALE : 0
  const mark = style === 'miasto' ? look.size * 0.95 * SCALE : 0
  const flagTall = flag ? Math.round(look.size * 0.68 * SCALE) : 0
  const flagWide = flagTall * (FLAG.w / FLAG.h)
  const pad = (look.back ? 10 : 5) * SCALE
  const w = Math.ceil(wide + extra + (mark ? mark + 3 * SCALE : 0) + (flag ? flagWide + 6 * SCALE : 0)) + pad * 2
  const h = Math.ceil(look.size * 1.02 * SCALE) + pad * (look.back ? 0.9 : 1.4)
  const around = look.back ? HALO : 0
  const tail = style === 'krzyk' ? TAIL : 0
  canvas.width = w + around * 2
  canvas.height = h + around * 2 + tail
  ctx.translate(around, around)
  ctx.textBaseline = 'middle'
  ctx.textAlign = 'left'
  if (look.back) {
    const round = (style === 'krzyk' ? 9 : 4) * SCALE
    const plate = (): void => {
      ctx.beginPath()
      ctx.roundRect(0, 0, w, h, round)
      if (tail) {
        ctx.moveTo(w / 2 - TAIL * 0.8, h - 1)
        ctx.lineTo(w / 2 + TAIL * 0.15, h + TAIL)
        ctx.lineTo(w / 2 + TAIL * 0.8, h - 1)
      }
    }
    ctx.save()
    ctx.shadowColor = 'rgba(15, 22, 40, 0.5)'
    ctx.shadowBlur = 4 * SCALE
    ctx.shadowOffsetY = 1.4 * SCALE
    ctx.fillStyle = look.back
    plate()
    ctx.fill()
    ctx.restore()
    if (style !== 'krzyk') {
      // Górna połowa odrobinę jaśniejsza: tabliczka wygląda na wytłoczoną, a nie wyciętą z papieru
      ctx.save()
      plate()
      ctx.clip()
      ctx.fillStyle = 'rgba(255, 255, 255, 0.09)'
      ctx.fillRect(0, 0, w, h / 2)
      if (style === 'miasto') {
        ctx.fillStyle = accent
        ctx.fillRect(0, h - 4.4 * SCALE, w, 4.4 * SCALE)
      }
      if (style === 'dzialka') {
        ctx.fillStyle = accent
        ctx.fillRect(0, 0, 8 * SCALE, h)
      }
      ctx.restore()
      ctx.strokeStyle = look.frame!
      ctx.lineWidth = 1.3 * SCALE
      ctx.beginPath()
      ctx.roundRect(2.4 * SCALE, 2.4 * SCALE, w - 4.8 * SCALE, h - 4.8 * SCALE, 2.2 * SCALE)
      ctx.stroke()
    }
  }
  let x = pad + (style === 'dzialka' ? 2 * SCALE : 0)
  const y = h / 2 + SCALE
  if (mark) {
    crest(ctx, x + mark * 0.4, h / 2, mark, accent)
    x += mark + 3 * SCALE
  }
  if (flag) {
    const rim = (look.outline ? 1.6 : 0.8) * SCALE
    drawFlag(ctx, flag, x, Math.round((h - flagTall) / 2), flagTall, rim, look.outline ?? look.frame ?? look.color)
    x += flagWide + 6 * SCALE
  }
  const print = (what: string, size: string, at: number, color: string): void => {
    ctx.font = size
    if (look.outline) {
      ctx.strokeStyle = look.outline
      ctx.lineWidth = 6 * SCALE
      ctx.lineJoin = 'round'
      ctx.strokeText(what, at, y)
    }
    ctx.fillStyle = color
    ctx.fillText(what, at, y)
  }
  print(main, font, x, look.color)
  if (note) print(note, small, x + wide + 8 * SCALE, look.outline ? look.color : '#cfe9d8')
  return kept(key, canvas)
}

/** To, co widać nad głową gracza: z daleka samo imię, z bliska reszta */
export interface PlayerTag {
  name: string
  country?: string
  level?: number
  /** Kolor znajomego z telefonu; nim świeci się plakietka z poziomem */
  friend?: string
  title?: string
  /** Z czego słynie */
  fame?: string
  /** Ma bilet miesięczny: za imieniem stoi mały bilet */
  bilet?: boolean | undefined
}

/** Plakietka z poziomem: ten sam ośmiokąt, co obok pieniędzy w rogu ekranu */
function badge(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, level: number, friend?: string): void {
  const osmiokat = (k: number): void => {
    ctx.beginPath()
    for (let i = 0; i < 8; i++) {
      const a = ((i + 0.5) / 8) * Math.PI * 2
      ctx.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k)
    }
    ctx.closePath()
    ctx.fill()
  }
  ctx.fillStyle = '#1a2c4d'
  osmiokat(r * 1.16)
  ctx.fillStyle = friend ?? '#ffc83d'
  osmiokat(r)
  ctx.fillStyle = friend ? '#ffffff' : '#1a2c4d'
  ctx.font = `800 ${r * (level > 99 ? 1.02 : 1.34)}px ${FONT}`
  ctx.textAlign = 'center'
  ctx.fillText(String(level), x, y + r * 0.08)
  ctx.textAlign = 'left'
}

/** Ten sam bilet, co przy imieniu na czacie. `h` to jego wysokość. */
function ticket(ctx: CanvasRenderingContext2D, x: number, y: number, h: number, outline: string): void {
  const shape = new Path2D(BILET)
  ctx.save()
  ctx.translate(x, y - h / 2)
  ctx.scale(h / 24, h / 24)
  ctx.strokeStyle = outline
  ctx.lineWidth = 3
  ctx.stroke(shape)
  ctx.fillStyle = outline
  ctx.fillRect(6, 6.5, 12, 11)
  ctx.fillStyle = '#ffc83d'
  ctx.fill(shape, 'evenodd')
  ctx.restore()
}

/** Imię z flagą i poziomem, a pod nim tytuł i sława. Wszystko na jednym obrazku, więc tłum to jeden napis na osobę. */
function drawPlayer({name, level, friend, title, fame, bilet}: PlayerTag, flag: string, key: string): Drawn {
  const known = textures.get(key)
  if (known) {
    known.used = performance.now()
    return known
  }
  const look = LOOKS.gracz
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')!
  const size = look.size * SCALE
  const under = [
    {text: title, size: size * 0.76, color: '#ffe08a'},
    {text: fame, size: size * 0.72, color: '#d5e6ff'}
  ].flatMap(({text, ...how}) => (text ? [{text, ...how, font: `720 ${how.size}px ${FONT}`}] : []))
  const font = `${look.weight} ${size}px ${FONT}`
  const wideOf = (text: string, how: string): number => {
    ctx.font = how
    return ctx.measureText(text).width
  }
  const gap = 6 * SCALE
  const pad = 5 * SCALE
  const r = size * 0.46
  const flagTall = Math.round(size * 0.68)
  const badgeWide = level === undefined ? 0 : r * 2.2 + gap
  const flagWide = flag ? flagTall * (FLAG.w / FLAG.h) + gap : 0
  const nameWide = wideOf(name, font)
  const ticketTall = size * 1.02
  const first = badgeWide + flagWide + nameWide + (bilet ? gap + ticketTall : 0)
  const row = Math.ceil(size * 1.02) + pad * 1.4
  const w = Math.ceil(Math.max(first, ...under.map(u => wideOf(u.text, u.font)))) + pad * 2
  canvas.width = w
  canvas.height = Math.ceil(row + under.reduce((sum, u) => sum + u.size * 1.12, 0))
  ctx.textBaseline = 'middle'
  ctx.lineJoin = 'round'
  ctx.strokeStyle = look.outline!
  const print = (text: string, how: string, x: number, y: number, color: string, rim: number): void => {
    ctx.font = how
    ctx.lineWidth = rim
    ctx.strokeText(text, x, y)
    ctx.fillStyle = color
    ctx.fillText(text, x, y)
  }
  let x = (w - first) / 2
  const mid = row / 2 + SCALE
  if (level !== undefined) badge(ctx, x + r * 1.1, mid - SCALE, r, level, friend)
  x += badgeWide
  if (flag) drawFlag(ctx, flag, x, Math.round((row - flagTall) / 2), flagTall, 1.6 * SCALE, look.outline!)
  print(name, font, x + flagWide, mid, look.color, 6 * SCALE)
  if (bilet) ticket(ctx, x + flagWide + nameWide + gap, mid - SCALE, ticketTall, look.outline!)
  let y = row - pad * 0.7
  ctx.textAlign = 'center'
  for (const u of under) {
    print(u.text, u.font, w / 2, y + u.size * 0.5, u.color, 5 * SCALE)
    y += u.size * 1.12
  }
  return kept(key, canvas, canvas.height / row)
}

export function setPlayerLabel(sprite: Sprite, tag: PlayerTag): void {
  const flag = flagReady(tag.country)
  const text = ['gracz', flag, tag.name, tag.level, tag.friend, tag.title, tag.fame, tag.bilet].join('|')
  const {texture, ratio, rows} = drawPlayer(tag, flag, text)
  if (sprite.userData.text === text) return
  sprite.material.map = texture
  sprite.material.needsUpdate = true
  sprite.userData = {text, style: 'gracz', ratio, rows}
}

export interface LoadedGoods {
  nazwa: string
  barwa: string
  n: number
  room: number
}
export interface TrainLoad {
  n: number
  room: number
  cargo: boolean
  /** Najwyżej dwa towary, od tego, czego jest najwięcej */
  towary: readonly LoadedGoods[]
}

/** Tabliczka nad pociągiem: nazwa, gdy ktoś stoi blisko, a obok trzy ludziki i liczba albo nazwa towaru i ile go jest */
function drawTrain(name: string, load: TrainLoad | null, key: string): Drawn {
  const known = textures.get(key)
  if (known) {
    known.used = performance.now()
    return known
  }
  const look = LOOKS.pociag
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')!
  const font = `${look.weight} ${look.size * SCALE}px ${FONT}`
  const bold = `800 ${look.size * SCALE}px ${FONT}`
  const small = `700 ${look.size * 0.72 * SCALE}px ${FONT}`
  const pad = 9 * SCALE
  ctx.font = font
  const nameWide = name ? ctx.measureText(name).width + pad * 2 : 0
  const [count, of] = load ? [String(load.n), `/${load.room}`] : ['', '']
  ctx.font = bold
  const countWide = ctx.measureText(count).width
  ctx.font = small
  const ofWide = ctx.measureText(of).width
  const figure = 1.02 * SCALE
  const figures = 3 * 16.5 * figure
  const towary = load?.towary ?? []
  // Sam towar mówi więcej niż trzy skrzynie, więc skrzynie zostają tylko pustym wagonom
  const licznik = load !== null && !(load.cargo && towary.length > 0)
  const loadWide = licznik ? pad + figures + 4 * SCALE + countWide + ofWide + pad : 0
  const kostka = 11 * SCALE
  const odstep = 5 * SCALE
  const pola = towary.map(t => {
    ctx.font = font
    const nazwa = ctx.measureText(t.nazwa).width
    ctx.font = bold
    const ile = ctx.measureText(String(t.n)).width
    ctx.font = small
    return {t, nazwa, ile, wide: pad + kostka + odstep + nazwa + odstep + ile + ctx.measureText(`/${t.room}`).width + pad}
  })
  const w = Math.ceil(nameWide + loadWide + pola.reduce((sum, p) => sum + p.wide, 0))
  const h = Math.ceil(look.size * 1.02 * SCALE + pad * 0.9)
  canvas.width = w + HALO * 2
  canvas.height = h + HALO * 2
  ctx.translate(HALO, HALO)
  const plate = (): void => {
    ctx.beginPath()
    ctx.roundRect(0, 0, w, h, 4 * SCALE)
  }
  ctx.save()
  ctx.shadowColor = 'rgba(15, 22, 40, 0.5)'
  ctx.shadowBlur = 4 * SCALE
  ctx.shadowOffsetY = 1.4 * SCALE
  ctx.fillStyle = look.back!
  plate()
  ctx.fill()
  ctx.restore()
  ctx.save()
  plate()
  ctx.clip()
  ctx.textBaseline = 'middle'
  const y = h / 2 + SCALE
  if (load && licznik) {
    const fill = fillOf(load.n, load.room)
    const {ile, barwa} = STOPNIE[fill]
    // Komplet odwraca kolory: widać go z daleka także bez rozróżniania barw
    ctx.fillStyle = fill === 'pelno' ? '#c9402b' : '#132849'
    ctx.fillRect(nameWide, 0, loadWide, h)
    ctx.fillStyle = fill === 'pelno' ? '#7d1f12' : barwa
    ctx.fillRect(nameWide, h - 4 * SCALE, loadWide, 4 * SCALE)
    const shape = new Path2D(load.cargo ? SKRZYNIA : OSOBA)
    for (let i = 0; i < 3; i++) {
      ctx.save()
      ctx.translate(nameWide + pad + i * 16.5 * figure, (h - 4 * SCALE - 18 * figure) / 2 + SCALE)
      ctx.scale(figure, figure)
      if (i < ile) {
        ctx.fillStyle = fill === 'pelno' ? '#ffffff' : barwa
        ctx.fill(shape)
      } else {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)'
        ctx.lineWidth = 1.5
        ctx.stroke(shape)
      }
      ctx.restore()
    }
    const at = nameWide + pad + figures + 4 * SCALE
    ctx.fillStyle = '#ffffff'
    ctx.font = bold
    ctx.fillText(count, at, y - SCALE)
    ctx.font = small
    ctx.globalAlpha = 0.8
    ctx.fillText(of, at + countWide, y)
    ctx.globalAlpha = 1
  }
  let from = nameWide + loadWide
  for (const {t, nazwa, ile, wide} of pola) {
    const pelny = fillOf(t.n, t.room) === 'pelno'
    ctx.fillStyle = pelny ? '#c9402b' : '#132849'
    ctx.fillRect(from, 0, wide, h)
    // Pasek pod spodem rośnie razem z ładunkiem
    ctx.fillStyle = pelny ? '#7d1f12' : '#2b4470'
    ctx.fillRect(from, h - 4 * SCALE, wide, 4 * SCALE)
    if (!pelny) {
      ctx.fillStyle = t.barwa
      ctx.fillRect(from, h - 4 * SCALE, wide * Math.min(1, t.n / Math.max(1, t.room)), 4 * SCALE)
    }
    let x = from + pad
    // Kostka w barwie towaru, z białą krawędzią, bo węgiel na granacie by zniknął
    ctx.fillStyle = t.barwa
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)'
    ctx.lineWidth = 1.2 * SCALE
    ctx.beginPath()
    ctx.roundRect(x, (h - 4 * SCALE - kostka) / 2, kostka, kostka, 2.2 * SCALE)
    ctx.fill()
    ctx.stroke()
    x += kostka + odstep
    ctx.fillStyle = '#ffffff'
    ctx.font = font
    ctx.fillText(t.nazwa, x, y - SCALE)
    x += nazwa + odstep
    ctx.font = bold
    ctx.fillText(String(t.n), x, y - SCALE)
    ctx.font = small
    ctx.globalAlpha = 0.8
    ctx.fillText(`/${t.room}`, x + ile, y)
    ctx.globalAlpha = 1
    from += wide
  }
  if (name) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.09)'
    ctx.fillRect(0, 0, nameWide, h / 2)
    ctx.fillStyle = look.color
    ctx.font = font
    ctx.fillText(name, pad, y)
  }
  ctx.restore()
  ctx.strokeStyle = look.frame!
  ctx.lineWidth = 1.4 * SCALE
  ctx.beginPath()
  ctx.roundRect(0.7 * SCALE, 0.7 * SCALE, w - 1.4 * SCALE, h - 1.4 * SCALE, 3.4 * SCALE)
  ctx.stroke()
  return kept(key, canvas)
}

/** Ta sama tabliczka z dopiskiem pod spodem: cudzy pojazd mówi, czyj jest, tak samo jak imię nad głową gracza */
function podpisz(tabliczka: () => Drawn, kto: string, key: string): Drawn {
  const known = textures.get(key)
  if (known) {
    known.used = performance.now()
    return known
  }
  const plate = tabliczka().texture.image as HTMLCanvasElement
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')!
  const size = LOOKS.pociag.size * 0.94 * SCALE
  const font = `720 ${size}px ${FONT}`
  ctx.font = font
  const row = Math.ceil(size * 1.1)
  // Cień tabliczki zostawia pod nią puste miejsce, więc dopisek podchodzi wyżej
  const pod = plate.height - HALO * 0.8
  canvas.width = Math.ceil(Math.max(plate.width, ctx.measureText(kto).width + 12 * SCALE))
  canvas.height = pod + row
  ctx.drawImage(plate, (canvas.width - plate.width) / 2, 0)
  ctx.font = font
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.lineJoin = 'round'
  ctx.lineWidth = 5 * SCALE
  ctx.strokeStyle = '#1a2c4d'
  ctx.strokeText(kto, canvas.width / 2, pod + row / 2)
  ctx.fillStyle = '#d5e6ff'
  ctx.fillText(kto, canvas.width / 2, pod + row / 2)
  return kept(key, canvas, canvas.height / plate.height)
}

/** `kto`: właściciel, gdy pojazd jest cudzy */
export function setTrainLabel(sprite: Sprite, name: string, load: TrainLoad | null, kto = ''): void {
  const towary = load?.towary.map(t => `${t.nazwa} ${t.n}/${t.room}`).join()
  const sama = `pociag|${name}|${load ? `${load.n}/${load.room}|${load.cargo}|${towary}` : ''}`
  const text = kto ? `${sama}|${kto}` : sama
  const {texture, ratio, rows} = kto ? podpisz(() => drawTrain(name, load, sama), kto, text) : drawTrain(name, load, sama)
  if (sprite.userData.text === text) return
  sprite.material.map = texture
  sprite.material.needsUpdate = true
  sprite.userData = {text, style: 'pociag', ratio, rows}
}

/** Najdawniej używane napisy znikają, bo kwoty zarobku nie powtarzają się w nieskończoność */
function forget(): void {
  const old = [...textures].sort((a, b) => a[1].used - b[1].used).slice(0, 90)
  const now = performance.now()
  for (const [key, t] of old) {
    if (now - t.used < 20_000) continue
    t.texture.dispose()
    textures.delete(key)
  }
}

let [caveX, caveY, caveZ, inCave] = [NaN, NaN, NaN, false]
/** Czy kamera jest pod ziemią; napisy rysują się na wierzchu, więc bez tego nazwy miast prześwitywałyby przez skałę */
function underground(x: number, y: number, z: number): boolean {
  if (x === caveX && y === caveY && z === caveZ) return inCave
  caveX = x
  caveY = y
  caveZ = z
  return (inCave = isRock(world.kind(Math.floor(x), Math.floor(z))) && y < world.gen.height(x, z) - 0.4)
}

// --- Tłok: z nakładających się nazw zostaje najważniejsza, a reszta zwija się do zera ---

interface Spot {
  sprite: Sprite
  x: number
  y: number
  w: number
  h: number
  weight: number
}
const WEIGHT: Partial<Record<LabelStyle, number>> = {
  miasto: 2000,
  tablica: 1000,
  pociag: 700,
  gracz: 500,
  pojazd: 400,
  oferta: 300,
  dzialka: 200
}
interface Place {
  shown: number
  /** Ustąpił ważniejszej nazwie */
  hidden: boolean
  /** Leży pod przyciskami i nie ma dokąd się odsunąć */
  covered: boolean
  /** Kiedy ostatnio brakowało miejsca */
  blocked: number
  /** Przesunięcie w pikselach i strona, w którą uciekł */
  dx: number
  dy: number
  side: number
  seen: number
}
const crowd = new WeakMap<Sprite, Place>()
let spots: Spot[] = []
let frame = -1
let clock = 0
let step = 0
const at = new Vector3()

/** O ile własnych wysokości napis może odejść od swojego miejsca. Imię ma zostać przy głowie, a cena musi być widoczna. */
const DRIFT: Partial<Record<LabelStyle, number>> = {
  miasto: 5,
  tablica: 3,
  cena: 5,
  pociag: 2.5,
  oferta: 2,
  dzialka: 2,
  gracz: 1.6,
  pojazd: 4,
  krzyk: 1.2
}
/** Najszybszy zwykły ruch napisu w pikselach na sekundę. Za krawędzią przycisku idzie dokładnie, a dalszą drogę płynie. */
const GLIDE = 420

/**
 * Odsuwa napis spod stałych elementów ekranu, najkrótszą drogą. `tall` i `wide` to jego wielkość w świecie.
 * Gdy za daleko, napis gaśnie. Zmienia tylko macierz do rysowania, prawdziwe miejsce zostaje.
 */
function dodge(place: Place, sprite: Sprite, style: LabelStyle, camera: PerspectiveCamera, wide: number, tall: number): void {
  const drift = DRIFT[style]
  const {szer, wys} = zaslony
  if (!drift || !tall || !szer) {
    place.covered = false
    return
  }
  at.setFromMatrixPosition(sprite.matrixWorld).applyMatrix4(camera.matrixWorldInverse)
  const deep = -at.z
  if (deep <= camera.near) return
  /** Ile świata mieści się w jednym pikselu na tej głębokości */
  const pixel = (2 * deep * Math.tan((camera.fov * Math.PI) / 360)) / wys
  at.applyMatrix4(camera.projectionMatrix)
  let x = ((at.x + 1) / 2) * szer
  let y = ((1 - at.y) / 2) * wys
  const w = wide / 2 / pixel
  const h = tall / 2 / pixel
  // Szerokie tablice z nazwami zostają na ekranie w całości, dopóki widać miejsce, o którym mówią
  const edge = style === 'miasto' || style === 'tablica'
  const ex = edge ? odKrawedzi(x, w, szer) : 0
  const ey = edge ? odKrawedzi(y, h, wys) : 0
  x += ex
  y += ey
  let long = Infinity
  let best = Infinity
  let side = 0
  for (let i = 0; i < STRONY.length; i++) {
    const ile = odsun(x, y, w, h, STRONY[i]!, style === 'pociag' || style === 'pojazd' ? zPostacia : zaslony)
    // Raz wybrana strona zostaje, dopóki inna nie jest wyraźnie bliżej
    const cost = ile * (i === place.side ? 0.7 : 1)
    if (cost < best) {
      long = ile
      best = cost
      side = i
    }
    if (!ile) break
  }
  const away = long > h * 2 * drift
  if (away) place.blocked = clock
  // Po zgaśnięciu wraca dopiero, gdy miejsce jest od chwili, żeby nie migał na granicy
  place.covered = away || (place.covered && clock - place.blocked < 500)
  // Nowy albo niewidoczny napis pojawia się od razu na swoim miejscu, a nie w drodze do niego
  const fresh = clock - place.seen > 300 || place.shown < 0.05
  if (!place.covered) {
    const tx = STRONY[side]![0] * long
    const ty = STRONY[side]![1] * long
    const gx = tx - place.dx
    const gy = ty - place.dy
    const gap = Math.hypot(gx, gy)
    const move = fresh ? gap : Math.min(gap, Math.max(GLIDE * step, gap * (1 - Math.exp(-9 * step))))
    if (gap > 0.01) {
      place.dx += (gx / gap) * move
      place.dy += (gy / gap) * move
    } else {
      place.dx = tx
      place.dy = ty
    }
    place.side = long ? side : -1
  } else if (fresh) place.shown = 0
  if (!place.dx && !place.dy && !ex && !ey) return
  const m = sprite.matrixWorld.elements
  const c = camera.matrixWorld.elements
  const right = (place.dx + ex) * pixel
  const up = -(place.dy + ey) * pixel
  for (let i = 0; i < 3; i++) m[12 + i]! += c[i]! * right + c[4 + i]! * up
}

function settle(): void {
  const taken: Spot[] = []
  for (const s of spots.sort((a, b) => b.weight - a.weight)) {
    const clash = taken.some(t => Math.abs(t.x - s.x) < (t.w + s.w) * 0.9 && Math.abs(t.y - s.y) < (t.h + s.h) * 0.8)
    crowd.get(s.sprite)!.hidden = clash
    if (!clash) taken.push(s)
  }
  spots = []
}

/** Ile z napisu widać, 0-1. O tym, kto ustępuje, decyduje poprzednia klatka, bo w trakcie rysowania nie znamy jeszcze reszty. */
function room(sprite: Sprite, style: LabelStyle, camera: PerspectiveCamera, now: number, far: number, wide: number, tall: number): number {
  const weight = WEIGHT[style]
  if (!weight && !DRIFT[style]) return 1
  if (now !== frame) {
    settle()
    frame = now
    const time = performance.now()
    step = Math.min(0.05, (time - clock) / 1000)
    clock = time
  }
  let state = crowd.get(sprite)
  if (!state) crowd.set(sprite, (state = {shown: 1, hidden: false, covered: false, blocked: 0, dx: 0, dy: 0, side: -1, seen: 0}))
  dodge(state, sprite, style, camera, wide, tall)
  state.seen = clock
  if (!weight || state.covered) {
    state.shown += ((state.covered ? 0 : 1) - state.shown) * 0.2
    return state.shown < 0.02 ? 0 : state.shown
  }
  at.setFromMatrixPosition(sprite.matrixWorld).project(camera)
  const unit = far * Math.tan((camera.fov * Math.PI) / 360)
  // Nazwa, która już jest na ekranie, ma pierwszeństwo, inaczej dwie równe migałyby na zmianę
  spots.push({
    sprite,
    x: at.x,
    y: at.y,
    w: wide / 2 / unit / camera.aspect,
    h: tall / 2 / unit,
    weight: weight - far + (state.hidden ? 0 : 3)
  })
  state.shown += ((state.hidden ? 0 : 1) - state.shown) * 0.2
  return state.shown < 0.02 ? 0 : state.shown
}

/**
 * Ostateczny rozmiar ustala się przy samym rysowaniu, bo dopiero wtedy wiadomo, jak daleko jest kamera.
 * Dzięki temu tabliczka przed nosem nie zasłania świata, a z oczu nie widać napisów z drugiego końca miasta.
 */
function fit(this: Sprite, renderer: WebGLRenderer, _s: unknown, camera: Camera): void {
  const {style, rows = 1} = this.userData as {style: LabelStyle; rows?: number}
  const look = LOOKS[style]
  const m = this.matrixWorld.elements
  const c = camera.matrixWorld.elements
  const far = Math.hypot(m[12]! - c[12]!, m[13]! - c[13]!, m[14]! - c[14]!)
  const {fov} = camera as PerspectiveCamera
  const tall = Math.hypot(m[4]!, m[5]!, m[6]!)
  if (!tall || !fov) return
  const screen = 2 * far * Math.tan((fov * Math.PI) / 360)
  let k = Math.min(1, (look.most * rows * screen) / tall)
  // Szeroki kąt ma tylko widok z oczu
  if (fov > 52) {
    const seen = underground(c[12]!, c[13]!, c[14]!) ? 5 : look.far
    k *= Math.min(1, Math.max(0, (seen * 1.25 - far) / (seen * 0.25)))
  }
  k *= room(this, style, camera as PerspectiveCamera, renderer.info.render.frame, far, Math.hypot(m[0]!, m[1]!, m[2]!) * k, tall * k)
  for (let i = 0; i < 8; i++) m[i]! *= k
}

/** Napis zawsze przodem do kamery */
export function label(text: string, style: LabelStyle, accent = '#8a8a86', country?: string): Sprite {
  const over = style === 'krzyk' || style === 'zarobek' || style === 'strata'
  const sprite = new Sprite(new SpriteMaterial({transparent: true, depthTest: !over, depthWrite: false, fog: false}))
  // Warstwa napisów rysuje się po obróbce obrazu, więc litery są zawsze ostre
  sprite.layers.set(1)
  sprite.renderOrder = over ? 7 : 5
  sprite.onBeforeRender = fit as Sprite['onBeforeRender']
  setLabel(sprite, text, style, accent, country)
  return sprite
}

/** `country`: flaga przed imieniem. Dorysowuje się sama, gdy tylko się wczyta. */
export function setLabel(sprite: Sprite, text: string, style: LabelStyle, accent = '#8a8a86', country?: string): void {
  const flag = flagReady(country)
  const {userData: old} = sprite
  if (old.text === text && old.style === style && old.accent === accent && old.flag === flag) {
    draw(text, style, accent, flag)
    return
  }
  const {texture, ratio} = draw(text, style, accent, flag)
  sprite.material.map = texture
  sprite.material.needsUpdate = true
  sprite.userData = {text, style, accent, flag, ratio}
  const {tall} = LOOKS[style]
  sprite.scale.set(tall * ratio, tall, 1)
}

/** Napisy rosną, gdy kamera się oddala, żeby nazwy miast dało się czytać także z góry */
export function sizeLabel(sprite: Sprite, grow: number): void {
  const {style, ratio, rows = 1} = sprite.userData as {style: LabelStyle; ratio: number; rows?: number}
  const tall = LOOKS[style].tall * grow * rows
  sprite.scale.set(tall * ratio, tall, 1)
}
