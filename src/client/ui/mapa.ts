import {CHUNK, chunkKey, chunkOf, type Dir, DX, DY, hasDir, tileIndex, toChunk} from '../../shared/geo.ts'
import type {TownInfo} from '../../shared/protocol.ts'
import {Terrain, type WorldGen} from '../../shared/worldgen.ts'
import {askMap} from '../net.ts'
import {ui} from '../state.ts'
import {type ClientChunk, world} from '../world.ts'
import {miejscePociagu, mojeMiejsce} from './pamiec.ts'

/**
 * Mapa jak drukowany arkusz sztabowy: nieodkryte to pusty papier z siatką, a odkryte kawałki są zadrukowane.
 * Teren leży w dużych płótnach po 8×8 kawałków, bo tysiąc małych obrazków rysuje się dłużej niż szesnaście dużych.
 */
const BOK = 8
const BOK_PX = BOK * CHUNK
/** Tyle nowych kawałków liczy się na klatkę; jeden to 1024 próbki terenu */
const NA_KLATKE = 3
const PACZKA = 48

const PAPIER = '#efece2'
const SIATKA = '#d8d3c3'
const FARBY: Record<Terrain, readonly [number, number, number]> = {
  [Terrain.OCEAN]: [141, 188, 210],
  [Terrain.SEA]: [166, 207, 224],
  [Terrain.LAKE]: [166, 207, 224],
  [Terrain.RIVER]: [150, 198, 220],
  [Terrain.BEACH]: [243, 226, 172],
  [Terrain.GRASS]: [212, 227, 168],
  [Terrain.FIELD]: [240, 222, 130],
  [Terrain.FOREST]: [158, 197, 126],
  [Terrain.HILL]: [217, 201, 154],
  [Terrain.MOUNTAIN]: [186, 173, 154],
  [Terrain.PEAK]: [246, 246, 248]
}

type Warstwa = 'rail' | 'tram' | 'road'
const WARSTWY: readonly Warstwa[] = ['road', 'tram', 'rail']
/** Bit w skróconej mapie z serwera */
const BIT: Record<Warstwa, number> = {rail: 1, tram: 2, road: 4}

interface Szlaki {
  /** Pełne maski kierunków z okolicy albo same bity obecności z dalszych stron */
  maski: Pick<ClientChunk, Warstwa> | null
  bity: Uint8Array | null
  linie: Partial<Record<Warstwa, Path2D>> | null
}

class Atlas {
  #gen: WorldGen | null = null
  readonly #plotna = new Map<number, CanvasRenderingContext2D>()
  readonly #narysowane = new Set<number>()
  readonly #szlaki = new Map<number, Szlaki>()
  readonly #zapytane = new Map<number, number>()
  #klatka = 0
  #zostalo = 0

  constructor() {
    world.on('chunk', c => this.#zapamietaj(c))
    world.on('tiles', pola => {
      const zmienione = new Set(pola.map(p => chunkKey(toChunk(p.x), toChunk(p.y))))
      for (const key of zmienione) {
        const c = world.chunks.get(key)
        if (c) this.#zapamietaj(c)
      }
    })
  }

  #zapamietaj(c: ClientChunk): void {
    // Kopia, bo kawałek zniknie z pamięci świata, gdy gracz odejdzie
    this.#szlaki.set(c.key, {maski: {rail: c.rail.slice(), tram: c.tram.slice(), road: c.road.slice()}, bity: null, linie: null})
    this.#odswiezSasiadow(c.cx, c.cy)
  }

  /** Linie na styku kawałków rysuje ten z lewej albo z góry, więc po nowych danych musi policzyć je od nowa */
  #odswiezSasiadow(cx: number, cy: number): void {
    for (const [dx, dy] of [
      [-1, 0],
      [0, -1],
      [-1, -1],
      [1, -1]
    ] as const) {
      const s = this.#szlaki.get(chunkKey(cx + dx, cy + dy))
      if (s) s.linie = null
    }
  }

  #sprawdzSwiat(): void {
    if (this.#gen === world.gen) return
    this.#gen = world.gen
    this.#plotna.clear()
    this.#narysowane.clear()
    this.#szlaki.clear()
    this.#zapytane.clear()
    for (const c of world.chunks.values()) this.#zapamietaj(c)
  }

  #plotno(cx: number, cy: number): CanvasRenderingContext2D {
    const key = chunkKey(Math.floor(cx / BOK), Math.floor(cy / BOK))
    let ctx = this.#plotna.get(key)
    if (!ctx) {
      const c = document.createElement('canvas')
      c.width = c.height = BOK_PX
      ctx = c.getContext('2d')!
      this.#plotna.set(key, ctx)
    }
    return ctx
  }

  #teren(key: number, cx: number, cy: number): void {
    const obraz = new ImageData(CHUNK, CHUNK)
    const gotowe = world.chunks.get(key)?.kind
    for (let y = 0; y < CHUNK; y++) {
      for (let x = 0; x < CHUNK; x++) {
        const i = y * CHUNK + x
        const kind = (gotowe ? gotowe[i]! : world.gen.kind(cx * CHUNK + x, cy * CHUNK + y)) as Terrain
        const [r, g, b] = FARBY[kind]
        // Kreskowanie jak w druku: las i skały mają fakturę, więc odróżnia je nie tylko kolor
        const kropka = (kind === Terrain.FOREST && (x + y * 2) % 5 === 0) || (kind >= Terrain.HILL && (x + y) % 4 === 0) ? -20 : 0
        obraz.data.set([r + kropka, g + kropka, b + kropka, 255], i * 4)
      }
    }
    this.#plotno(cx, cy).putImageData(obraz, (((cx % BOK) + BOK) % BOK) * CHUNK, (((cy % BOK) + BOK) % BOK) * CHUNK)
    this.#narysowane.add(key)
  }

  /** Czy na polu leży ta warstwa */
  #jest(w: Warstwa, x: number, y: number): boolean {
    const s = this.#szlaki.get(chunkKey(toChunk(x), toChunk(y)))
    if (!s) return false
    const i = tileIndex(x, y)
    return s.maski ? s.maski[w][i] !== 0 : (s.bity![i]! & BIT[w]) !== 0
  }

  #linie(cx: number, cy: number, s: Szlaki): Partial<Record<Warstwa, Path2D>> {
    const wynik: Partial<Record<Warstwa, Path2D>> = {}
    for (const w of WARSTWY) {
      let path: Path2D | undefined
      for (let i = 0; i < CHUNK * CHUNK; i++) {
        const maska = s.maski?.[w][i]
        if (s.maski ? !maska : !(s.bity![i]! & BIT[w])) continue
        const x = cx * CHUNK + (i % CHUNK)
        const y = cy * CHUNK + Math.floor(i / CHUNK)
        path ??= new Path2D()
        for (const d of [2, 4, 3, 5] as const satisfies readonly Dir[]) {
          const nx = x + DX[d]
          const ny = y + DY[d]
          const laczy =
            maska === undefined
              ? this.#jest(w, nx, ny) && (d === 2 || d === 4 || (!this.#jest(w, nx, y) && !this.#jest(w, x, ny)))
              : hasDir(maska, d)
          if (!laczy) continue
          path.moveTo(x + 0.5, y + 0.5)
          path.lineTo(nx + 0.5, ny + 0.5)
        }
      }
      if (path) wynik[w] = path
    }
    return wynik
  }

  /** Dopytuje o tory w odkrytych kawałkach, których gracz nie ma teraz w okolicy */
  #dopytaj(widoczne: readonly number[]): void {
    const teraz = performance.now()
    const brak = widoczne.filter(k => !world.chunks.has(k) && teraz - (this.#zapytane.get(k) ?? -Infinity) > 45_000).slice(0, PACZKA)
    if (!brak.length) return
    for (const k of brak) this.#zapytane.set(k, teraz)
    void askMap(brak).then(wynik => {
      for (const [key, bity] of wynik) {
        if (world.chunks.has(key)) continue
        this.#szlaki.set(key, {maski: null, bity: new Uint8Array(bity), linie: null})
        const {x, y} = chunkOf(key)
        this.#odswiezSasiadow(x, y)
      }
    })
  }

  /** Rysuje arkusz. Zwraca true, gdy część terenu czeka jeszcze na następną klatkę. */
  rysuj(ctx: CanvasRenderingContext2D, k: Kadr): boolean {
    this.#sprawdzSwiat()
    const {w, h, x: sx, y: sy, skala, px} = k
    const x0 = sx - w / 2 / skala
    const y0 = sy - h / 2 / skala
    ctx.setTransform(px, 0, 0, px, 0, 0)
    ctx.fillStyle = PAPIER
    ctx.fillRect(0, 0, w, h)
    const cx0 = toChunk(x0)
    const cy0 = toChunk(y0)
    const cx1 = toChunk(x0 + w / skala)
    const cy1 = toChunk(y0 + h / skala)

    // Jeden licznik na klatkę dla obu map, żeby razem nie policzyły dwa razy więcej
    const teraz = Math.floor(performance.now() / 16)
    if (teraz !== this.#klatka) {
      this.#klatka = teraz
      this.#zostalo = NA_KLATKE
    }
    let czeka = false
    const widoczne: {key: number; cx: number; cy: number}[] = []
    for (let cy = cy0; cy <= cy1; cy++) {
      for (let cx = cx0; cx <= cx1; cx++) {
        const key = chunkKey(cx, cy)
        if (!world.explored.has(key)) continue
        widoczne.push({key, cx, cy})
      }
    }
    // Najpierw to, co najbliżej środka
    const srodekX = toChunk(sx)
    const srodekY = toChunk(sy)
    const nowe = widoczne.filter(v => !this.#narysowane.has(v.key))
    if (nowe.length) {
      nowe.sort((a, b) => Math.hypot(a.cx - srodekX, a.cy - srodekY) - Math.hypot(b.cx - srodekX, b.cy - srodekY))
      for (const n of nowe) {
        if (this.#zostalo-- <= 0) {
          czeka = true
          break
        }
        this.#teren(n.key, n.cx, n.cy)
      }
    }

    const swiat = (): void => ctx.setTransform(px * skala, 0, 0, px * skala, -x0 * skala * px, -y0 * skala * px)
    const bok = CHUNK * skala
    if (bok > 12) {
      ctx.strokeStyle = SIATKA
      ctx.lineWidth = 1
      ctx.beginPath()
      for (let cx = cx0; cx <= cx1 + 1; cx++) {
        const x = Math.round((cx * CHUNK - x0) * skala) + 0.5
        ctx.moveTo(x, 0)
        ctx.lineTo(x, h)
      }
      for (let cy = cy0; cy <= cy1 + 1; cy++) {
        const y = Math.round((cy * CHUNK - y0) * skala) + 0.5
        ctx.moveTo(0, y)
        ctx.lineTo(w, y)
      }
      ctx.stroke()
    }

    swiat()
    ctx.imageSmoothingEnabled = skala < 1.2
    for (let ry = Math.floor(cy0 / BOK); ry <= Math.floor(cy1 / BOK); ry++) {
      for (let rx = Math.floor(cx0 / BOK); rx <= Math.floor(cx1 / BOK); rx++) {
        const p = this.#plotna.get(chunkKey(rx, ry))
        if (p) ctx.drawImage(p.canvas, rx * BOK_PX, ry * BOK_PX)
      }
    }

    // Brzeg zadrukowanego arkusza
    ctx.beginPath()
    for (const {cx, cy} of widoczne) {
      const l = cx * CHUNK
      const t = cy * CHUNK
      const pusty = (dx: number, dy: number): boolean => !world.explored.has(chunkKey(cx + dx, cy + dy))
      const kreska = (x1: number, y1: number, x2: number, y2: number): void => {
        ctx.moveTo(x1, y1)
        ctx.lineTo(x2, y2)
      }
      if (pusty(0, -1)) kreska(l, t, l + CHUNK, t)
      if (pusty(0, 1)) kreska(l, t + CHUNK, l + CHUNK, t + CHUNK)
      if (pusty(-1, 0)) kreska(l, t, l, t + CHUNK)
      if (pusty(1, 0)) kreska(l + CHUNK, t, l + CHUNK, t + CHUNK)
    }
    ctx.strokeStyle = '#8d8878'
    ctx.lineWidth = 1.2 / skala
    ctx.stroke()

    this.#dopytaj(widoczne.map(v => v.key))
    ctx.lineCap = 'round'
    const kreska = (warstwa: Warstwa, kolor: string, gruba: number, przerywana?: number[]): void => {
      ctx.strokeStyle = kolor
      ctx.lineWidth = gruba / skala
      ctx.setLineDash(przerywana?.map(v => v / skala) ?? [])
      for (const {key, cx, cy} of widoczne) {
        const s = this.#szlaki.get(key)
        if (!s) continue
        const path = (s.linie ??= this.#linie(cx, cy, s))[warstwa]
        if (path) ctx.stroke(path)
      }
      ctx.setLineDash([])
    }
    if (skala > 0.7) kreska('road', '#a8814c', Math.min(4, 0.9 + skala * 0.35))
    kreska('tram', '#c02a22', Math.min(4, 1.2 + skala * 0.3))
    kreska('rail', '#16161b', Math.min(5, 1.8 + skala * 0.4))
    // Kolej na polskich mapach to czarna kreska z białymi okienkami
    if (skala > 1.4) {
      ctx.lineCap = 'butt'
      kreska('rail', '#ffffff', Math.min(2.6, 0.6 + skala * 0.25), [4, 5])
    }
    ctx.setTransform(px, 0, 0, px, 0, 0)
    return czeka
  }
}

export interface Kadr {
  /** Środek w polach */
  x: number
  y: number
  /** Pikseli na pole */
  skala: number
  w: number
  h: number
  /** Gęstość ekranu */
  px: number
}

export const atlas = new Atlas()

export const naEkran = (k: Kadr, x: number, y: number): [number, number] => [(x - k.x) * k.skala + k.w / 2, (y - k.y) * k.skala + k.h / 2]
export const naSwiat = (k: Kadr, px: number, py: number): [number, number] => [
  k.x + (px - k.w / 2) / k.skala,
  k.y + (py - k.h / 2) / k.skala
]

const odkryte = (x: number, y: number): boolean => world.explored.has(chunkKey(toChunk(x), toChunk(y)))

/** Miasta, pociągi i ludzie: to, co się rusza albo ma nazwę */
export function rysujZnaki(
  ctx: CanvasRenderingContext2D,
  k: Kadr,
  o: {nazwy: boolean; pociagi?: readonly {id: number; x: number; y: number}[]; wskazane?: {x: number; y: number} | null}
): void {
  const {w, h} = k
  const blisko = (x: number, y: number, luz: number): boolean => x > -luz && y > -luz && x < w + luz && y < h + luz
  const kolo = (x: number, y: number, r: number, farba: string, obwodka: string, gruba = 2): void => {
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fillStyle = farba
    ctx.fill()
    ctx.strokeStyle = obwodka
    ctx.lineWidth = gruba
    ctx.stroke()
  }

  const napisy: {t: TownInfo; x: number; y: number; r: number; znane: boolean}[] = []
  for (const t of world.towns.values()) {
    const [x, y] = naEkran(k, t.x + 0.5, t.y + 0.5)
    if (!blisko(x, y, 60)) continue
    const znane = odkryte(t.x, t.y)
    const r = Math.min(9, 3.4 + Math.sqrt(t.population) / 9)
    const moje = t.owner !== null && t.owner === ui.me?.id
    if (znane) kolo(x, y, r, moje ? '#1f8f5f' : '#ffffff', '#1a1a1f', 2)
    else {
      ctx.setLineDash([2, 2])
      kolo(x, y, r, PAPIER, '#8d8878', 1.5)
      ctx.setLineDash([])
    }
    napisy.push({t, x, y, r, znane})
  }

  if (o.nazwy) {
    // Najpierw największe, a reszta tylko tam, gdzie się zmieści
    napisy.sort((a, b) => Number(b.znane) - Number(a.znane) || b.t.population - a.t.population)
    const zajete: [number, number, number, number][] = []
    ctx.textAlign = 'center'
    ctx.textBaseline = 'alphabetic'
    ctx.lineJoin = 'round'
    for (const n of napisy) {
      const size = n.znane ? Math.min(25, 16 + Math.sqrt(n.t.population) / 5) : 16
      ctx.font = `${n.znane ? 750 : 600} ${size}px 'Sofia Sans Extra Condensed Variable', sans-serif`
      const szer = ctx.measureText(n.t.name).width
      const y = n.y - n.r - 5
      const pole: [number, number, number, number] = [n.x - szer / 2 - 3, y - size, n.x + szer / 2 + 3, y + 4]
      if (zajete.some(z => pole[0] < z[2] && pole[2] > z[0] && pole[1] < z[3] && pole[3] > z[1])) continue
      zajete.push(pole)
      ctx.strokeStyle = n.znane ? 'rgb(255 255 255 / 0.92)' : PAPIER
      ctx.lineWidth = 4
      ctx.strokeText(n.t.name, n.x, y)
      ctx.fillStyle = n.znane ? '#14284b' : '#6b675b'
      ctx.fillText(n.t.name, n.x, y)
    }
  }

  const ja = ui.me?.id
  const pociag = (x: number, y: number, moj: boolean): void => {
    const [px, py] = naEkran(k, x, y)
    if (!blisko(px, py, 10)) return
    ctx.fillStyle = moj ? '#d8322a' : '#7b7a80'
    ctx.strokeStyle = '#fff'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.roundRect(px - 6, py - 4.5, 12, 9, 2.5)
    ctx.fill()
    ctx.stroke()
  }
  const blizej = new Set<number>()
  for (const id of world.moving.keys()) {
    const m = miejscePociagu(id)
    if (!m) continue
    blizej.add(id)
    pociag(m.x, m.y, world.trains.get(id)?.owner === ja)
  }
  // Dalekie pociągi zna tylko lista z serwera
  for (const p of o.pociagi ?? []) if (!blizej.has(p.id)) pociag(p.x, p.y, true)

  // W tłumie duże kropki zakryłyby całą mapkę
  const tlum = world.players.size > 25
  for (const p of world.players.values()) {
    if (p.info.id === ja || p.info.riding !== null) continue
    const [px, py] = naEkran(k, p.x, p.y)
    if (blisko(px, py, 8)) kolo(px, py, tlum ? 1.6 : 4, '#14284b', '#fff', tlum ? 0.6 : 1.8)
  }

  if (o.wskazane) {
    const [x, y] = naEkran(k, o.wskazane.x, o.wskazane.y)
    ctx.beginPath()
    ctx.arc(x, y, 13, 0, Math.PI * 2)
    ctx.moveTo(x - 19, y)
    ctx.lineTo(x + 19, y)
    ctx.moveTo(x, y - 19)
    ctx.lineTo(x, y + 19)
    ctx.strokeStyle = '#d8322a'
    ctx.lineWidth = 2.5
    ctx.stroke()
  }

  if (!ui.me) return
  const {x, y} = mojeMiejsce()
  const [mx, my] = naEkran(k, x, y)
  if (!blisko(mx, my, 60)) return
  ctx.save()
  ctx.translate(mx, my)
  // Kamera przy 0 patrzy na północ, a kąt rośnie w lewo
  ctx.rotate(-ui.heading)
  const promien = Math.min(52, w * 0.3)
  const snop = ctx.createRadialGradient(0, 0, 4, 0, 0, promien)
  snop.addColorStop(0, 'rgb(20 40 75 / 0.5)')
  snop.addColorStop(1, 'rgb(20 40 75 / 0)')
  ctx.fillStyle = snop
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.arc(0, 0, promien, -Math.PI / 2 - 0.5, -Math.PI / 2 + 0.5)
  ctx.fill()
  ctx.beginPath()
  ctx.moveTo(0, -9.5)
  ctx.lineTo(7.5, 8)
  ctx.lineTo(0, 4.5)
  ctx.lineTo(-7.5, 8)
  ctx.closePath()
  ctx.fillStyle = '#f6c915'
  ctx.strokeStyle = '#14284b'
  ctx.lineWidth = 2.6
  ctx.lineJoin = 'round'
  ctx.stroke()
  ctx.fill()
  ctx.restore()
}
