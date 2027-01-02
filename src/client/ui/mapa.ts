import {PLOT} from '../../shared/balance.ts'
import {BIOME_IDS} from '../../shared/biomy.ts'
import {darkAt, type Year, yearAt} from '../../shared/climate.ts'
import {wiaduktType} from '../../shared/catalog/wiadukty.ts'
import {CHUNK, chunkKey, chunkOf, clamp, type Dir, DX, DY, hasDir, tileIndex, tileKey, toChunk} from '../../shared/geo.ts'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {townTint, type Trasa} from '../../shared/miasta.ts'
import {poseAt} from '../../shared/motion.ts'
import type {TownInfo} from '../../shared/protocol.ts'
import type {Sight} from '../../shared/cudanatury.ts'
import {hash} from '../../shared/random.ts'
import {type Szczyt, szukajSzczytow} from '../../shared/szczyty.ts'
import {czytaj} from '../../shared/pasy.ts'
import {szkicNaMapie} from '../../shared/wezly.ts'
import {isWater, Terrain, type WorldGen} from '../../shared/worldgen.ts'
import {plotCorner} from '../../shared/ziemia.ts'
import {askMap} from '../net.ts'
import {PAINTS} from '../render/paleta.ts'
import {serverNow, ui} from '../state.ts'
import {type ClientChunk, world} from '../world.ts'
import {drogowskaz} from './drogowskaz.ts'
import {mojeMiejsce, znaneStacje} from './pamiec.ts'

/**
 * Mapa to ta sama makieta widziana z bardzo wysoka: kanciaste łąki, góry z cieniem i pora roku jak za oknem.
 * Nieodkryte jest granatową pustką, a odkryte kawałki leżą na niej jak grube płytki, więc widać, ile zostało do ułożenia.
 * Teren leży w dużych płótnach po 8×8 kawałków, bo tysiąc małych obrazków rysuje się dłużej niż szesnaście dużych.
 */
const BOK = 8
/** Punktów na pole z bliska i z daleka. Z bliska płótno waży 4 MB, z daleka 64 kB, więc cały świat mieści się w pamięci. */
const D = 4
const D_MALE = 0.5
const KAWALEK = CHUNK * D
/** Poniżej tylu punktów ekranu na pole szczegółów i tak nie widać */
const Z_DALEKA = 1.1
/** Tyle czasu w klatce wolno liczyć nowe kawałki */
const BUDZET_MS = 5
const PACZKA = 48
/** Płócien w pamięci; dalsze od środka wypadają i narysują się od nowa, gdy gracz tam wróci */
const PLOCIEN = matchMedia('(pointer: coarse)').matches ? 12 : 24

type Barwa = readonly [number, number, number]
const mieszaj = (a: Barwa, b: Barwa, t: number): Barwa => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]

/** Lato, a obok to, czym kolor staje się wiosną, jesienią i bez liści */
const LAD: Partial<Record<Terrain, {lato: Barwa; wiosna: Barwa; jesien: Barwa; gola: Barwa}>> = {
  [Terrain.BEACH]: {lato: [236, 214, 158], wiosna: [236, 214, 158], jesien: [226, 202, 150], gola: [214, 196, 156]},
  [Terrain.GRASS]: {lato: [142, 174, 84], wiosna: [152, 196, 92], jesien: [178, 166, 86], gola: [160, 150, 104]},
  [Terrain.FIELD]: {lato: [228, 192, 88], wiosna: [168, 190, 88], jesien: [186, 150, 96], gola: [150, 124, 92]},
  [Terrain.FOREST]: {lato: [92, 132, 66], wiosna: [108, 152, 74], jesien: [150, 122, 62], gola: [122, 108, 82]},
  [Terrain.HILL]: {lato: [166, 172, 96], wiosna: [168, 186, 100], jesien: [184, 160, 94], gola: [158, 146, 110]},
  [Terrain.MOUNTAIN]: {lato: [158, 148, 138], wiosna: [158, 148, 138], jesien: [160, 146, 132], gola: [150, 144, 140]},
  [Terrain.PEAK]: {lato: [206, 204, 206], wiosna: [206, 204, 206], jesien: [196, 192, 192], gola: [206, 206, 212]}
}
/** Krainy poza łąkami: ziemia jednego koloru, a las, wzgórza i skały to jej odcienie */
const KRAINY: readonly Barwa[] = BIOME_IDS.map((_, i) => {
  const n = Number.parseInt(PAINTS[i]!.map.slice(1), 16)
  return [n >> 16, (n >> 8) & 255, n & 255]
})
const ODCIEN: Partial<Record<Terrain, number>> = {
  [Terrain.FOREST]: 0.84,
  [Terrain.HILL]: 0.92,
  [Terrain.MOUNTAIN]: 0.74,
  [Terrain.PEAK]: 0.86,
  [Terrain.BEACH]: 1.12
}
/** Korony drzew w lesie danej krainy */
const KORONY: readonly Barwa[] = PAINTS.map(p => {
  const s = (v: number): number => Math.round(255 * Math.min(1, v) ** 0.4545)
  return [s(p.trees[0][0]), s(p.trees[0][1]), s(p.trees[0][2])]
})
const SNIEG: Barwa = [236, 241, 247]
const LOD: Barwa = [196, 220, 234]
const WODA: Record<number, readonly [Barwa, Barwa]> = {
  [Terrain.OCEAN]: [
    [72, 148, 184],
    [30, 86, 130]
  ],
  [Terrain.SEA]: [
    [112, 186, 204],
    [48, 118, 160]
  ],
  [Terrain.LAKE]: [
    [116, 184, 200],
    [52, 122, 158]
  ],
  [Terrain.RIVER]: [
    [120, 190, 208],
    [82, 158, 188]
  ]
}
/** Korony drzew: każde drzewo jesienią wybiera inną */
const JESIEN: readonly Barwa[] = [
  [214, 126, 48],
  [226, 172, 58],
  [186, 78, 46],
  [168, 132, 60]
]

const PUSTKA = '#17294d'
const KLIF = ['#8a6a48', '#6e5238'] as const

type Warstwa = 'rail' | 'tram' | 'road'
const WARSTWY: readonly Warstwa[] = ['road', 'tram', 'rail']
/** Bit w skróconej mapie z serwera */
const BIT: Record<Warstwa, number> = {rail: 1, tram: 2, road: 4}

interface Szlaki {
  /** Pełne maski kierunków z okolicy albo same bity obecności z dalszych stron */
  maski: Pick<ClientChunk, Warstwa> | null
  /** Ulice razem z węzłami, po których prowadzi się linie autobusów */
  ulice?: Uint8Array
  bity: Uint8Array | null
  /** Numer miejscowości (townTint) na każdej działce, 0 = niczyje */
  czyje: Uint8Array
  linie: Partial<Record<Warstwa | 'granica' | 'gmina', Path2D>>
  /** Linie trzeba policzyć od nowa, a do tego czasu widać poprzednie */
  stare: boolean
}

/** Działek na bok kawałka */
const DZIALEK = CHUNK / PLOT

/** Zestaw płócien w jednej skali */
interface Zestaw {
  d: number
  limit: number
  plotna: Map<number, CanvasRenderingContext2D>
  narysowane: Set<number>
}
const zestaw = (d: number, limit: number): Zestaw => ({d, limit, plotna: new Map(), narysowane: new Set()})

/** Kafelek pustki: ciemne ścianki, które przesuwają się razem z mapą */
function kafelek(): HTMLCanvasElement {
  const bok = 192
  const oczko = 48
  const c = document.createElement('canvas')
  c.width = c.height = bok
  const ctx = c.getContext('2d')!
  ctx.fillStyle = PUSTKA
  ctx.fillRect(0, 0, bok, bok)
  const n = bok / oczko
  const punkt = (x: number, y: number): [number, number] => {
    const h = hash(((x % n) + n) % n, ((y % n) + n) % n, 5)
    return [(x + ((h & 255) / 255 - 0.5) * 0.7) * oczko, (y + (((h >> 8) & 255) / 255 - 0.5) * 0.7) * oczko]
  }
  for (let y = -1; y <= n; y++) {
    for (let x = -1; x <= n; x++) {
      const rog = [punkt(x, y), punkt(x + 1, y), punkt(x + 1, y + 1), punkt(x, y + 1)] as const
      for (const [i, trojkat] of [[rog[0], rog[1], rog[3]] as const, [rog[1], rog[2], rog[3]] as const].entries()) {
        const jasno = (hash(((x % n) + n) % n, ((y % n) + n) % n, 9 + i) & 255) / 255
        ctx.fillStyle = jasno > 0.5 ? `rgb(255 255 255 / ${(jasno - 0.5) * 0.11})` : `rgb(0 0 0 / ${(0.5 - jasno) * 0.26})`
        ctx.beginPath()
        for (const [px, py] of trojkat) ctx.lineTo(px, py)
        ctx.fill()
      }
    }
  }
  return c
}

class Atlas {
  #gen: WorldGen | null = null
  readonly #duze = zestaw(D, PLOCIEN)
  readonly #male = zestaw(D_MALE, 600)
  readonly #szlaki = new Map<number, Szlaki>()
  readonly #wezly = new Map<number, {key: number; path: Path2D}>()
  readonly #zapytane = new Map<number, number>()
  readonly #wysokosci = new Float32Array((CHUNK + 1) * (CHUNK + 1))
  #klatka = 0
  #koniec = 0
  /** Skrót pory roku: gdy się zmieni, wszystko maluje się od nowa, po kawałku */
  #pora = ''
  #rok: Year = yearAt(serverNow())
  #tlo: CanvasPattern | null = null

  constructor() {
    world.on('chunk', c => this.#zapamietaj(c))
    world.on('tiles', pola => {
      const zmienione = new Set(pola.map(p => chunkKey(toChunk(p.x), toChunk(p.y))))
      for (const key of zmienione) {
        const c = world.chunks.get(key)
        if (c) this.#zapamietaj(c)
      }
    })
    world.on('plots', () => {
      for (const [key, s] of this.#szlaki) {
        const c = world.chunks.get(key)
        if (c) s.czyje = this.#czyje(c.cx, c.cy)
        s.stare = true
      }
    })
  }

  #czyje(cx: number, cy: number): Uint8Array {
    return Uint8Array.from({length: DZIALEK * DZIALEK}, (_, i) => {
      const town = world.plots.get(tileKey(cx * DZIALEK + (i % DZIALEK), cy * DZIALEK + Math.floor(i / DZIALEK)))
      return town === undefined ? 0 : townTint(town)
    })
  }

  /** Miejscowość na działce, także w kawałku, którego gracz dawno nie widział */
  #gmina(px: number, py: number): number {
    const [cx, cy] = [Math.floor(px / DZIALEK), Math.floor(py / DZIALEK)]
    return this.#szlaki.get(chunkKey(cx, cy))?.czyje[(py - cy * DZIALEK) * DZIALEK + px - cx * DZIALEK] ?? 0
  }

  /** Granice miejscowości: obrys do przerywanej kreski i cała powierzchnia do bladego tła */
  #obrys(cx: number, cy: number): {granica?: Path2D; gmina?: Path2D} {
    let granica: Path2D | undefined
    let gmina: Path2D | undefined
    for (let i = 0; i < DZIALEK * DZIALEK; i++) {
      const [px, py] = [cx * DZIALEK + (i % DZIALEK), cy * DZIALEK + Math.floor(i / DZIALEK)]
      const tu = this.#gmina(px, py)
      const [x, y] = [px * PLOT, py * PLOT]
      if (tu) (gmina ??= new Path2D()).rect(x, y, PLOT, PLOT)
      for (const [dx, dy] of [
        [-1, 0],
        [0, -1]
      ] as const) {
        if (this.#gmina(px + dx, py + dy) === tu) continue
        granica ??= new Path2D()
        granica.moveTo(x, y)
        granica.lineTo(x + (dy ? PLOT : 0), y + (dx ? PLOT : 0))
      }
    }
    return {...(granica && {granica}), ...(gmina && {gmina})}
  }

  #zapamietaj(c: ClientChunk): void {
    // Kopia, bo kawałek zniknie z pamięci świata, gdy gracz odejdzie
    this.#szlaki.set(c.key, {
      // Węzeł rysuje się z własnych pasów, a z masek pól wyszłaby z niego krata
      maski: {rail: c.rail.slice(), tram: c.tram.slice(), road: c.road.map((m, i) => (czytaj(c.pasy[i]!)?.rola === 'wezel' ? 0 : m))},
      ulice: c.road.slice(),
      bity: null,
      czyje: this.#czyje(c.cx, c.cy),
      linie: this.#szlaki.get(c.key)?.linie ?? {},
      stare: true
    })
    this.#odswiezSasiadow(c.cx, c.cy)
  }

  /** Dokąd prowadzi ulica z tego pola; zero, gdy jej nie ma albo nikt jej jeszcze nie widział */
  ulica(x: number, y: number): number {
    return this.#szlaki.get(chunkKey(toChunk(x), toChunk(y)))?.ulice?.[tileIndex(x, y)] ?? 0
  }

  /** Linie na styku kawałków rysuje ten z lewej albo z góry, więc po nowych danych musi policzyć je od nowa */
  #odswiezSasiadow(cx: number, cy: number): void {
    for (const [dx, dy] of [
      [-1, 0],
      [0, -1],
      [-1, -1],
      [1, -1],
      // Granicę na styku rysuje za to ten z prawej albo z dołu
      [1, 0],
      [0, 1]
    ] as const) {
      const s = this.#szlaki.get(chunkKey(cx + dx, cy + dy))
      if (s) s.stare = true
    }
  }

  /** Łącznic i estakad nie ma w maskach pól, bo pod nimi bywa trawa */
  #dorysujWezly(): void {
    for (const w of world.spis.all.values()) {
      if (this.#wezly.has(w.id)) continue
      const path = new Path2D()
      for (const {linia, zmiana} of szkicNaMapie(w).pasy) {
        if (zmiana) continue
        const {p} = linia
        path.moveTo(w.x + p[0]!, w.y + p[1]!)
        for (let i = 4; i < p.length; i += 4) path.lineTo(w.x + p[i]!, w.y + p[i + 1]!)
      }
      this.#wezly.set(w.id, {key: chunkKey(toChunk(w.x), toChunk(w.y)), path})
    }
    for (const [id, {key}] of this.#wezly) if (world.chunks.has(key) && !world.spis.all.has(id)) this.#wezly.delete(id)
  }

  #sprawdzSwiat(): void {
    const rok = yearAt(serverNow())
    const pora = [rok.bloom * 3, rok.autumn * 4, rok.bare * 2, rok.snow * 4, rok.ice * 2].map(Math.round).join()
    if (pora !== this.#pora) {
      this.#pora = pora
      this.#rok = rok
      this.#duze.narysowane.clear()
      this.#male.narysowane.clear()
    }
    if (this.#gen === world.gen) return
    this.#gen = world.gen
    for (const z of [this.#duze, this.#male]) {
      z.plotna.clear()
      z.narysowane.clear()
    }
    this.#szlaki.clear()
    this.#wezly.clear()
    this.#zapytane.clear()
    for (const c of world.chunks.values()) this.#zapamietaj(c)
  }

  #plotno(z: Zestaw, cx: number, cy: number): CanvasRenderingContext2D {
    const rx = Math.floor(cx / BOK)
    const ry = Math.floor(cy / BOK)
    const key = chunkKey(rx, ry)
    let ctx = z.plotna.get(key)
    if (ctx) return ctx
    if (z.plotna.size >= z.limit) {
      const daleko = (k: number): number => Math.hypot(chunkOf(k).x - rx, chunkOf(k).y - ry)
      const stare = [...z.plotna.keys()].reduce((a, b) => (daleko(a) > daleko(b) ? a : b))
      z.plotna.delete(stare)
      const {x, y} = chunkOf(stare)
      for (let i = 0; i < BOK * BOK; i++) z.narysowane.delete(chunkKey(x * BOK + (i % BOK), y * BOK + Math.floor(i / BOK)))
    }
    const c = document.createElement('canvas')
    c.width = c.height = BOK * CHUNK * z.d
    ctx = c.getContext('2d')!
    z.plotna.set(key, ctx)
    return ctx
  }

  /** Kolor pola bez światła: gatunek, pora roku i głębokość wody */
  #farba(kind: Terrain, h: number, glebia: number, kraina: number): Barwa {
    const {bloom, autumn, bare, snow, ice} = this.#rok
    if (isWater(kind)) {
      const [plytko, gleboko] = WODA[kind]!
      return mieszaj(
        mieszaj(plytko, gleboko, clamp(glebia / 1.9, 0, 1)),
        LOD,
        kind === Terrain.RIVER || kind === Terrain.LAKE ? ice * 0.85 : ice * 0.15
      )
    }
    // Wiosna, jesień i zima nie przychodzą na wszystkie pola tego samego dnia
    const inaczej = ((h >> 9) & 7) / 7
    if (kraina) {
      const [r, g, b] = KRAINY[kraina]!
      const k = (ODCIEN[kind] ?? 1) * (kind === Terrain.FIELD ? 0.94 : 1)
      const ziemia: Barwa = [Math.min(255, r * k), Math.min(255, g * k), Math.min(255, b * k)]
      return PAINTS[kraina]!.seasonal ? mieszaj(ziemia, SNIEG, clamp(snow * 1.15 - inaczej * 0.15, 0, 1) * 0.8) : ziemia
    }
    const f = LAD[kind]!
    let c = mieszaj(f.lato, f.wiosna, bloom)
    c = mieszaj(c, f.jesien, clamp(autumn * 1.25 - inaczej * 0.25, 0, 1))
    c = mieszaj(c, f.gola, bare * 0.8)
    return mieszaj(c, SNIEG, clamp(snow * 1.15 - inaczej * 0.15, 0, 1) * (kind === Terrain.FOREST ? 0.62 : 0.93))
  }

  /** Jakim kolorem mapa maluje dziś tę krainę albo wodę: znaczek przy nazwie ma pasować do tego, co obok */
  barwa(kind: Terrain, kraina: number): string {
    return `rgb(${this.#farba(kind, 0, 1, kraina).map(Math.round).join(' ')})`
  }

  #teren(key: number, cx: number, cy: number): void {
    const gotowe = world.chunks.get(key)
    const {kind: rodzaj, height: wys, biome: krainy} = gotowe ?? world.gen.chunk(cx, cy)
    const obraz = new ImageData(KAWALEK, KAWALEK)
    const {data} = obraz
    const {autumn, bare, snow} = this.#rok
    const W = CHUNK + 1
    const x0 = cx * CHUNK
    const y0 = cy * CHUNK
    const H = this.#wysokosci
    // Pod wodą cień robiłoby dno, a z góry widać taflę
    for (let i = 0; i < H.length; i++) H[i] = Math.max(-0.22, wys[i]!)

    for (let y = 0; y < CHUNK; y++) {
      for (let x = 0; x < CHUNK; x++) {
        const kind = rodzaj[y * CHUNK + x] as Terrain
        const h = hash(x0 + x, y0 + y, 77)
        const woda = isWater(kind)
        const [a, b, d, e] = [H[y * W + x]!, H[y * W + x + 1]!, H[(y + 1) * W + x]!, H[(y + 1) * W + x + 1]!]
        const glebia = woda ? -(wys[y * W + x]! + wys[(y + 1) * W + x + 1]!) / 2 : 0
        const kraina = krainy[y * CHUNK + x]!
        const baza = this.#farba(kind, h, glebia, kraina)
        const ukos = (h & 1) === 1
        // Światło pada z lewej od góry, tak jak na wszystkich mapach z cieniowaniem
        const swiatlo = (gx: number, gy: number, i: number): number =>
          1 + clamp((gx + gy) * (woda ? 0 : 0.17), -0.36, 0.3) + (((h >> (3 + i * 4)) & 15) / 15 - 0.5) * (woda ? 0.05 : 0.075)
        const s1 = ukos ? swiatlo(b - a, e - b, 0) : swiatlo(b - a, d - a, 0)
        const s2 = ukos ? swiatlo(e - d, d - a, 1) : swiatlo(e - d, e - b, 1)
        const rzad = kind === Terrain.FIELD && hash((x0 + x) >> 2, (y0 + y) >> 2, 3) & 1

        const drzewo = kind === Terrain.FOREST && (h >> 12) % 4 !== 0
        let korona: Barwa = [74, 118, 58]
        if (drzewo) {
          const iglak = (h >> 16) % 3 === 0
          if (kraina) korona = mieszaj(KORONY[kraina]!, SNIEG, PAINTS[kraina]!.seasonal ? snow * 0.55 : 0)
          else if (iglak) korona = mieszaj([54, 96, 74], SNIEG, snow * 0.55)
          else {
            korona = mieszaj(korona, JESIEN[(h >> 18) & 3]!, autumn)
            korona = mieszaj(korona, [128, 108, 84], bare * 0.8)
            korona = mieszaj(korona, SNIEG, snow * 0.6)
          }
        }

        for (let py = 0; py < D; py++) {
          for (let px = 0; px < D; px++) {
            const gora = ukos ? px >= py : px + py < D
            let k = gora ? s1 : s2
            let c = baza
            if (rzad ? px === 1 || px === 3 : kind === Terrain.FIELD && py % 2 === 1) k *= 0.93
            if (drzewo) {
              if (px >= 1 && py < 3) {
                c = korona
                k = px === 3 || py === 2 ? 0.8 : 1.14
              } else if (py === 3) k *= 0.86
            }
            const at = ((y * D + py) * KAWALEK + x * D + px) * 4
            data[at] = c[0] * k
            data[at + 1] = c[1] * k
            data[at + 2] = c[2] * k
            data[at + 3] = 255
          }
        }
      }
    }
    this.#wstaw(this.#duze, key, cx, cy, obraz)
  }

  #wstaw(z: Zestaw, key: number, cx: number, cy: number, obraz: ImageData): void {
    const krok = CHUNK * z.d
    this.#plotno(z, cx, cy).putImageData(obraz, (((cx % BOK) + BOK) % BOK) * krok, (((cy % BOK) + BOK) % BOK) * krok)
    z.narysowane.add(key)
  }

  /** To samo z bardzo daleka: jeden punkt na cztery pola, bez drzew i ukosów */
  #zDaleka(key: number, cx: number, cy: number): void {
    const {kind: rodzaj, height: wys, biome: krainy} = world.chunks.get(key) ?? world.gen.chunk(cx, cy)
    const bok = CHUNK * D_MALE
    const obraz = new ImageData(bok, bok)
    const W = CHUNK + 1
    for (let i = 0; i < bok * bok; i++) {
      const x = (i % bok) * 2
      const y = Math.floor(i / bok) * 2
      const kind = rodzaj[y * CHUNK + x] as Terrain
      const h = wys[y * W + x]!
      const woda = isWater(kind)
      const c = this.#farba(kind, hash(cx * CHUNK + x, cy * CHUNK + y, 77), -h, krainy[y * CHUNK + x]!)
      const stok = woda ? 0 : (Math.max(0, wys[y * W + x + 2]!) + Math.max(0, wys[(y + 2) * W + x]!) - 2 * Math.max(0, h)) * 0.1
      const k = (kind === Terrain.FOREST ? 0.86 : 1) * (1 + clamp(stok, -0.36, 0.3))
      obraz.data.set([c[0] * k, c[1] * k, c[2] * k, 255], i * 4)
    }
    this.#wstaw(this.#male, key, cx, cy, obraz)
  }

  /** Czy na polu leży ta warstwa */
  #jest(w: Warstwa, x: number, y: number): boolean {
    const s = this.#szlaki.get(chunkKey(toChunk(x), toChunk(y)))
    if (!s) return false
    const i = tileIndex(x, y)
    return s.maski ? s.maski[w][i] !== 0 : (s.bity![i]! & BIT[w]) !== 0
  }

  #linie(cx: number, cy: number, s: Szlaki): Szlaki['linie'] {
    const wynik: Szlaki['linie'] = this.#obrys(cx, cy)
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
        const pola = new Uint8Array(bity)
        const czyje = Uint8Array.from(
          {length: DZIALEK * DZIALEK},
          (_, i) => pola[tileIndex((i % DZIALEK) * PLOT, Math.floor(i / DZIALEK) * PLOT)]! >> 3
        )
        this.#szlaki.set(key, {maski: null, bity: pola, czyje, linie: this.#szlaki.get(key)?.linie ?? {}, stare: true})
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
    this.#tlo ??= ctx.createPattern(kafelek(), 'repeat')
    this.#tlo!.setTransform(new DOMMatrix().translate(-x0 * skala, -y0 * skala))
    ctx.fillStyle = this.#tlo!
    ctx.fillRect(0, 0, w, h)
    const cx0 = toChunk(x0)
    const cy0 = toChunk(y0)
    const cx1 = toChunk(x0 + w / skala)
    const cy1 = toChunk(y0 + h / skala)

    // Jeden licznik na klatkę dla obu map, żeby razem nie policzyły dwa razy więcej
    const teraz = performance.now()
    const nr = Math.floor(teraz / 16)
    if (nr !== this.#klatka) {
      this.#klatka = nr
      this.#koniec = teraz + BUDZET_MS
    }
    let czeka = false
    const z = skala * px < Z_DALEKA ? this.#male : this.#duze
    const widoczne: {key: number; cx: number; cy: number}[] = []
    for (let cy = cy0 - 1; cy <= cy1; cy++) {
      for (let cx = cx0; cx <= cx1; cx++) {
        const key = chunkKey(cx, cy)
        if (!world.explored.has(key)) continue
        widoczne.push({key, cx, cy})
      }
    }
    // Najpierw to, co najbliżej środka
    const srodekX = toChunk(sx)
    const srodekY = toChunk(sy)
    const daleko = ({cx, cy}: {cx: number; cy: number}): number => Math.hypot(cx - srodekX, cy - srodekY)
    const licz = (co: typeof widoczne, zrob: (key: number, cx: number, cy: number) => void): void => {
      for (const {key, cx, cy} of co.sort((a, b) => daleko(a) - daleko(b))) {
        if (performance.now() > this.#koniec) {
          czeka = true
          return
        }
        zrob(key, cx, cy)
      }
    }
    licz(
      widoczne.filter(v => !z.narysowane.has(v.key)),
      (key, cx, cy) => (z === this.#male ? this.#zDaleka(key, cx, cy) : this.#teren(key, cx, cy))
    )
    licz(
      widoczne.filter(v => this.#szlaki.get(v.key)?.stare),
      (key, cx, cy) => {
        const s = this.#szlaki.get(key)!
        s.linie = this.#linie(cx, cy, s)
        s.stare = false
      }
    )

    // Płytki mają grubość: cień na pustce i ścianka ziemi od południa
    const pusty = (cx: number, cy: number): boolean => !world.explored.has(chunkKey(cx, cy))
    const klif = clamp(CHUNK * skala * 0.13, 3, 13) / skala
    ctx.setTransform(px * skala, 0, 0, px * skala, -x0 * skala * px, -y0 * skala * px)
    ctx.fillStyle = 'rgb(6 14 32 / 0.34)'
    for (const {cx, cy} of widoczne) {
      if (pusty(cx, cy + 1) || pusty(cx + 1, cy + 1)) ctx.fillRect(cx * CHUNK + klif, cy * CHUNK + CHUNK - klif, CHUNK, klif * 2.7)
    }
    for (const {cx, cy} of widoczne) {
      if (!pusty(cx, cy + 1)) continue
      const l = cx * CHUNK
      const t = cy * CHUNK + CHUNK
      ctx.fillStyle = KLIF[0]
      ctx.fillRect(l, t - 0.2, CHUNK + 0.05, klif)
      ctx.fillStyle = KLIF[1]
      ctx.fillRect(l, t + klif * 0.5, CHUNK + 0.05, klif * 0.5)
    }

    ctx.imageSmoothingEnabled = skala * px < z.d
    ctx.imageSmoothingQuality = 'high'
    // Włos zakładki, żeby między płótnami nie prześwitywała pustka
    const bok = BOK * CHUNK + 0.6 / skala
    for (let ry = Math.floor(cy0 / BOK); ry <= Math.floor(cy1 / BOK); ry++) {
      for (let rx = Math.floor(cx0 / BOK); rx <= Math.floor(cx1 / BOK); rx++) {
        const p = z.plotna.get(chunkKey(rx, ry))
        if (p) ctx.drawImage(p.canvas, rx * BOK * CHUNK, ry * BOK * CHUNK, bok, bok)
      }
    }
    // Jasna krawędź od północy, na której płytka łapie światło
    ctx.fillStyle = 'rgb(255 255 255 / 0.4)'
    for (const {cx, cy} of widoczne) if (pusty(cx, cy - 1)) ctx.fillRect(cx * CHUNK, cy * CHUNK, CHUNK, 1.4 / skala)

    this.#dopytaj(widoczne.map(v => v.key))
    ctx.lineCap = 'round'
    if (skala > 0.35) {
      ctx.fillStyle = 'rgb(255 255 255 / 0.13)'
      for (const {key} of widoczne) {
        const gmina = this.#szlaki.get(key)?.linie.gmina
        if (gmina) ctx.fill(gmina)
      }
    }
    const kreska = (warstwa: Warstwa | 'granica', kolor: string, gruba: number, przerywana?: number[]): void => {
      ctx.strokeStyle = kolor
      ctx.lineWidth = gruba / skala
      ctx.setLineDash(przerywana?.map(v => v / skala) ?? [])
      for (const {key} of widoczne) {
        const path = this.#szlaki.get(key)?.linie[warstwa]
        if (path) ctx.stroke(path)
      }
      ctx.setLineDash([])
    }
    if (skala > 0.35) {
      kreska('granica', 'rgb(16 48 32 / 0.5)', Math.min(4.5, 1.6 + skala * 0.6))
      kreska('granica', '#d9ffe6', Math.min(2.6, 0.9 + skala * 0.35), [6, 5])
    }
    if (skala > 0.7) {
      const g = Math.min(6, 0.8 + skala * 0.5)
      this.#dorysujWezly()
      for (const [kolor, gruba] of [
        ['rgb(70 74 92 / 0.55)', skala > 1.2 ? g + 1.4 : 0],
        ['#e8dcc4', g]
      ] as const) {
        if (!gruba) continue
        kreska('road', kolor, gruba)
        // Pas jest węższy od drogi, a pętle mają zostać pętlami
        ctx.lineWidth = (gruba * 0.5) / skala
        for (const w of this.#wezly.values()) ctx.stroke(w.path)
      }
    }
    kreska('tram', '#fff3dc', Math.min(6, 2.4 + skala * 0.35))
    kreska('tram', '#cf3f2b', Math.min(4, 1.1 + skala * 0.28))
    const tor = Math.min(6, 1.9 + skala * 0.45)
    kreska('rail', 'rgb(255 247 226 / 0.85)', tor + 1.8)
    kreska('rail', '#28304a', tor)
    // Kolej na polskich mapach to czarna kreska z białymi okienkami
    if (skala > 1.4) {
      ctx.lineCap = 'butt'
      kreska('rail', '#fff7e2', Math.min(3, 0.6 + skala * 0.24), [4, 5])
      this.#wiadukty(ctx, skala, tor)
    }
    ctx.setTransform(px, 0, 0, px, 0, 0)
    this.#noc(ctx, k)
    return czeka
  }

  /** Wiadukt to tor między dwiema barierkami, a to, co biegnie pod nim, chowa się pod spód */
  #wiadukty(ctx: CanvasRenderingContext2D, skala: number, tor: number): void {
    for (const w of world.wiadukty.all.values()) {
      const [ux, uy] = [DX[w.dir], DY[w.dir]]
      const at = (s: number): [number, number] => [w.x + 0.5 + ux * (s - 0.5), w.y + 0.5 + uy * (s - 0.5)]
      const {rampa} = wiaduktType(w.type)
      const path = new Path2D()
      path.moveTo(...at(rampa - 1))
      path.lineTo(...at(w.n - rampa + 1))
      // Pusty wiadukt to same barierki, a jezdnia ma kolor drogi, a nie toru
      const srodek = w.layer === 'tram' ? '#cf3f2b' : w.layer === 'rail' ? '#28304a' : w.layer === 'droga' ? '#f0c75e' : '#fff7e2'
      for (const [kolor, gruba] of [
        ['#28304a', tor + 6.4],
        ['#fff7e2', tor + 3.6],
        [srodek, tor]
      ] as const) {
        ctx.strokeStyle = kolor
        ctx.lineWidth = gruba / skala
        ctx.stroke(path)
      }
    }
  }

  /** Po zmroku mapa granatowieje tak jak świat, ale dużo słabiej, bo ma zostać czytelna */
  #noc(ctx: CanvasRenderingContext2D, {w, h}: Kadr): void {
    const ciemno = darkAt(ui.hour)
    if (ciemno < 0.02) return
    ctx.globalCompositeOperation = 'multiply'
    ctx.fillStyle = `rgb(${255 - ciemno * 120} ${255 - ciemno * 96} ${255 - ciemno * 30})`
    ctx.fillRect(0, 0, w, h)
    ctx.globalCompositeOperation = 'source-over'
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

/** Punkty po kolei: x, y, x, y… */
const wielokat = (ctx: CanvasRenderingContext2D, farba: string, ...punkty: number[]): void => {
  ctx.beginPath()
  for (let i = 0; i < punkty.length; i += 2) ctx.lineTo(punkty[i]!, punkty[i + 1]!)
  ctx.closePath()
  ctx.fillStyle = farba
  ctx.fill()
}

/** Domek w trzech ściankach, stoi na (x, y) */
function domek(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, dach: readonly [string, string], okno: string | null): void {
  const sc = s * 0.62
  wielokat(ctx, '#fff4d9', x - s, y - sc, x, y, x, y - s, x - s, y - s * 1.55)
  wielokat(ctx, '#d9c49c', x, y, x + s, y - sc, x + s, y - s * 1.55, x, y - s)
  wielokat(ctx, dach[0], x - s * 1.2, y - s * 1.45, x, y - s * 0.85, x, y - s * 2, x - s * 0.6, y - s * 2.3)
  wielokat(ctx, dach[1], x, y - s * 0.85, x + s * 1.2, y - s * 1.45, x, y - s * 2)
  if (okno) wielokat(ctx, okno, x + s * 0.3, y - s * 0.5, x + s * 0.7, y - s * 0.75, x + s * 0.7, y - s * 1.15, x + s * 0.3, y - s * 0.9)
}

/** Wieżowiec z płaskim dachem */
function blok(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, h: number, okno: string): void {
  const sc = s * 0.55
  wielokat(ctx, '#a9c6d6', x - s, y - sc, x, y, x, y - h, x - s, y - h - sc)
  wielokat(ctx, '#6f94ab', x, y, x + s, y - sc, x + s, y - h - sc, x, y - h)
  wielokat(ctx, '#dfeaf0', x - s, y - h - sc, x, y - h, x + s, y - h - sc, x, y - h - sc * 2)
  ctx.fillStyle = okno
  for (let i = 1; i * s * 0.8 < h - s * 0.4; i++) ctx.fillRect(x - s * 0.72, y - i * s * 0.8 - s * 0.5, s * 0.42, s * 0.34)
}

/** Cud natury: kanciasta gwiazda, jak na mapach turystycznych */
function gwiazda(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  const obrys = (d: number): number[] =>
    Array.from({length: 10}, (_, i) => {
      const a = (i / 10) * Math.PI * 2 - Math.PI / 2
      const p = d * (i % 2 ? 0.48 : 1)
      return [x + Math.cos(a) * p, y + Math.sin(a) * p]
    }).flat()
  wielokat(ctx, '#3a224a', ...obrys(r * 1.42))
  wielokat(ctx, '#ffc93d', ...obrys(r))
  wielokat(ctx, '#ffe48a', x, y - r, x, y, x - r * 0.28, y - r * 0.39)
}

/** Odkryte cuda natury w kadrze. Pamiętane, bo minimapa pyta o nie co klatkę. Szczyty szukają się na raty, a do tego czasu widać poprzednie. */
let cudaPamiec: {klucz: string; lista: Sight[]; szczyty: Szczyt[]; szuka: ReturnType<typeof szukajSzczytow> | null} = {
  klucz: '',
  lista: [],
  szczyty: [],
  szuka: null
}
function cudaW({x, y, w, h, skala}: Kadr): typeof cudaPamiec {
  const krok = 24
  const [px, py] = [w / 2 / skala + krok, h / 2 / skala + krok]
  const [sx, sy] = [Math.round(x / krok) * krok, Math.round(y / krok) * krok]
  const klucz = `${world.gen.seed},${sx},${sy},${Math.round(px)},${Math.round(py)},${world.explored.size},${skala > 0.5}`
  if (cudaPamiec.klucz !== klucz)
    cudaPamiec = {
      klucz,
      lista: world.gen.sightsIn(sx - px, sy - py, sx + px, sy + py).filter(s => odkryte(s.x, s.y)),
      szczyty: skala > 0.5 ? cudaPamiec.szczyty : [],
      szuka: skala > 0.5 ? szukajSzczytow(world.gen, sx - px, sy - py, sx + px, sy + py) : null
    }
  const until = performance.now() + BUDZET_MS
  while (cudaPamiec.szuka && performance.now() < until) {
    const krok = cudaPamiec.szuka.next()
    if (!krok.done) continue
    cudaPamiec.szczyty = krok.value.filter(s => odkryte(s.x, s.y))
    cudaPamiec.szuka = null
  }
  return cudaPamiec
}

/** Zdobyty szczyt ma na mapie chorągiewkę, a reszta kusi samym trójkątem */
function szczyt(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, zdobyty: boolean): void {
  wielokat(ctx, '#3a224a', x, y - r * 1.4, x + r * 1.5, y + r, x - r * 1.5, y + r)
  wielokat(ctx, '#8d8378', x, y - r * 0.9, x + r * 1.05, y + r * 0.72, x - r * 1.05, y + r * 0.72)
  wielokat(ctx, '#f7f5ee', x, y - r * 0.9, x + r * 0.42, y - r * 0.25, x, y - r * 0.05, x - r * 0.42, y - r * 0.25)
  if (!zdobyty) return
  wielokat(ctx, '#d8322a', x, y - r * 2.3, x + r * 1.1, y - r * 1.9, x, y - r * 1.5)
  wielokat(ctx, '#3a224a', x - 0.7, y - r * 2.3, x + 0.7, y - r * 2.3, x + 0.7, y - r * 0.9, x - 0.7, y - r * 0.9)
}

const DACHY = {
  moje: ['#ffd668', '#e2a11f'],
  cudze: ['#6fa3d6', '#3d6fa6'],
  niczyje: ['#ea6a50', '#b8412c']
} as const

/** Im większe miejscowość, tym więcej domków na znaczku */
function osada(ctx: CanvasRenderingContext2D, t: TownInfo, x: number, y: number, s: number, noc: number): void {
  const dach = t.owner === null ? DACHY.niczyje : t.owner === ui.me?.id ? DACHY.moje : DACHY.cudze
  const okno = noc > 0.4 ? '#ffd76a' : '#5b7f9b'
  if (noc > 0.05) {
    const lsni = ctx.createRadialGradient(x, y - s, 0, x, y - s, s * 5)
    lsni.addColorStop(0, `rgb(255 190 90 / ${0.55 * noc})`)
    lsni.addColorStop(1, 'rgb(255 190 90 / 0)')
    ctx.fillStyle = lsni
    ctx.fillRect(x - s * 5, y - s * 6, s * 10, s * 10)
  }
  ctx.save()
  ctx.shadowColor = 'rgb(10 20 44 / 0.55)'
  ctx.shadowBlur = 3
  ctx.shadowOffsetY = 1.5
  const p = t.population
  if (p >= 500) {
    blok(ctx, x - s * 0.7, y - s * 0.4, s * 0.85, s * (p >= 2000 ? 3.7 : 2.6), okno)
    if (p >= 2000) blok(ctx, x + s * 1.25, y - s * 0.6, s * 0.8, s * 2.7, okno)
  }
  if (p >= 40 && p < 2000) domek(ctx, x + s * 1.35, y - s * 0.3, s * 0.8, dach, okno)
  if (p >= 150) domek(ctx, x - s * 1.5, y + s * 0.15, s * 0.78, dach, okno)
  domek(ctx, x, y + s * 0.7, s, dach, okno)
  ctx.restore()
}

/** Plan pierwszej linii: przerywana żółta kreska i dwa numerki, tak samo jak w świecie */
function pierwszaLinia(ctx: CanvasRenderingContext2D, k: Kadr, {a, b, path}: Trasa): void {
  ctx.beginPath()
  for (const [x, y] of path) ctx.lineTo(...naEkran(k, x + 0.5, y + 0.5))
  ctx.lineJoin = ctx.lineCap = 'round'
  ctx.strokeStyle = 'rgb(16 31 60 / 0.75)'
  ctx.lineWidth = 6
  ctx.stroke()
  ctx.strokeStyle = '#ffd92e'
  ctx.lineWidth = 3
  ctx.setLineDash([7, 6])
  ctx.stroke()
  ctx.setLineDash([])
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = "820 17px 'Sofia Sans Extra Condensed Variable', sans-serif"
  for (const [i, m] of [a, b].entries()) {
    const [x, y] = naEkran(k, m.x + 0.5, m.y + 0.5)
    wielokat(ctx, '#1a2c4d', x, y - 12, x + 12, y, x, y + 12, x - 12, y)
    wielokat(ctx, m.stop === undefined ? '#ffd92e' : '#4fe07a', x, y - 9.5, x + 9.5, y, x, y + 9.5, x - 9.5, y)
    ctx.fillStyle = '#1a2c4d'
    ctx.fillText(String(i + 1), x, y + 1)
  }
  ctx.textBaseline = 'alphabetic'
}

/** Tabliczka ze ściętymi rogami */
export function tabliczka(ctx: CanvasRenderingContext2D, l: number, t: number, w: number, h: number, f: number): void {
  ctx.beginPath()
  ctx.moveTo(l + f, t)
  ctx.lineTo(l + w - f, t)
  ctx.lineTo(l + w, t + f)
  ctx.lineTo(l + w, t + h - f)
  ctx.lineTo(l + w - f, t + h)
  ctx.lineTo(l + f, t + h)
  ctx.lineTo(l, t + h - f)
  ctx.lineTo(l, t + f)
  ctx.closePath()
}

/** Wbita ostrzem w miejsce; kolor lewej i prawej ścianki */
function pinezka(ctx: CanvasRenderingContext2D, x: number, y: number, jasny: string, ciemny: string): void {
  ctx.fillStyle = 'rgb(10 20 44 / 0.35)'
  ctx.beginPath()
  ctx.ellipse(x + 3, y + 1, 9, 4, 0, 0, Math.PI * 2)
  ctx.fill()
  wielokat(ctx, jasny, x, y, x - 6, y - 14, x - 11, y - 24, x - 6, y - 34, x, y - 37)
  wielokat(ctx, ciemny, x, y, x + 6, y - 14, x + 11, y - 24, x + 6, y - 34, x, y - 37)
  wielokat(ctx, '#fff7e2', x, y - 30, x + 5, y - 25, x, y - 20, x - 5, y - 25)
}

/** Miasta, stacje, pociągi i ludzie: to, co się rusza albo ma nazwę */
export function rysujZnaki(
  ctx: CanvasRenderingContext2D,
  k: Kadr,
  o: {nazwy: boolean; pociagi?: readonly {id: number; x: number; y: number}[]; wskazane?: {x: number; y: number} | null; linie?: () => void}
): void {
  const {w, h, skala} = k
  const blisko = (x: number, y: number, luz: number): boolean => x > -luz && y > -luz && x < w + luz && y < h + luz
  const noc = darkAt(ui.hour)
  const ja = ui.me?.id

  // Własna ziemia: żółte kwadraty, z daleka nie mniejsze niż kropka
  const dzialka = Math.max(PLOT * skala, 3)
  for (const plot of ui.me?.land ?? []) {
    const o = plotCorner(plot)
    const [x, y] = naEkran(k, o.x + PLOT / 2, o.y + PLOT / 2)
    if (!blisko(x, y, dzialka)) continue
    ctx.fillStyle = 'rgb(255 200 61 / 0.62)'
    ctx.fillRect(x - dzialka / 2, y - dzialka / 2, dzialka, dzialka)
    if (dzialka < 7) continue
    ctx.strokeStyle = '#a86a08'
    ctx.lineWidth = 1.2
    ctx.strokeRect(x - dzialka / 2, y - dzialka / 2, dzialka, dzialka)
  }
  // Na własnej ziemi, a pod przystankami i nazwami
  o.linie?.()

  if (skala > 1.1) {
    const bok = clamp(skala * 1.7, 3.6, 9)
    for (const s of znaneStacje().values()) {
      const [x, y] = naEkran(k, s.x + 0.5, s.y + 0.5)
      if (!blisko(x, y, 10)) continue
      tabliczka(ctx, x - bok, y - bok * 0.7, bok * 2, bok * 1.4, bok * 0.45)
      ctx.fillStyle = s.layer === 'tram' ? '#cf3f2b' : s.layer === 'woda' ? '#1786a8' : '#1d3560'
      ctx.fill()
      ctx.strokeStyle = '#fff7e2'
      ctx.lineWidth = 1.6
      ctx.stroke()
    }
  }

  const {lista: cuda, szczyty} = skala > 0.12 ? cudaW(k) : {lista: [], szczyty: []}
  for (const s of szczyty) {
    const [x, y] = naEkran(k, s.x, s.y)
    if (blisko(x, y, 10)) szczyt(ctx, x, y, clamp(2 + skala * 0.8, 3, 7), ui.me?.szczyty?.includes(s.id) ?? false)
  }
  for (const c of cuda) {
    const [x, y] = naEkran(k, c.x + 0.5, c.y + 0.5)
    gwiazda(ctx, x, y, clamp(4.5 + skala * 1.1, 5, 10))
  }

  const napisy: {t: TownInfo; x: number; y: number; gora: number; znane: boolean}[] = []
  for (const t of [...world.towns.values()].sort((a, b) => a.y - b.y)) {
    const [x, y] = naEkran(k, t.x + 0.5, t.y + 0.5)
    if (!blisko(x, y, 60)) continue
    const znane = odkryte(t.x, t.y)
    const s = clamp(3.2 + skala * 0.75 + Math.log2(1 + t.population / 40) * 0.5, 3.6, 10)
    if (znane) osada(ctx, t, x, y, s, noc)
    else wielokat(ctx, 'rgb(150 178 218 / 0.6)', x, y - 5, x + 5, y, x, y + 5, x - 5, y)
    napisy.push({t, x, y, gora: znane ? s * 2.7 : 6, znane})
  }

  if (o.nazwy) {
    // Najpierw największe, a reszta tylko tam, gdzie się zmieści
    napisy.sort((a, b) => Number(b.znane) - Number(a.znane) || b.t.population - a.t.population)
    const zajete: [number, number, number, number][] = []
    ctx.textAlign = 'center'
    ctx.textBaseline = 'alphabetic'
    ctx.lineJoin = 'round'
    for (const n of napisy) {
      const size = n.znane ? Math.min(25, 17 + Math.sqrt(n.t.population) / 5) : 16
      ctx.font = `${n.znane ? 780 : 620} ${size}px 'Sofia Sans Extra Condensed Variable', sans-serif`
      const szer = ctx.measureText(n.t.name).width
      const y = n.y - n.gora - 5
      const pole: [number, number, number, number] = [n.x - szer / 2 - 8, y - size, n.x + szer / 2 + 8, y + 7]
      if (zajete.some(z => pole[0] < z[2] && pole[2] > z[0] && pole[1] < z[3] && pole[3] > z[1])) continue
      zajete.push(pole)
      if (n.znane) {
        // Zielona tablica miejscowości, ta sama co przy drodze
        const wys = size * 1.12
        tabliczka(ctx, pole[0], y - size * 0.86, pole[2] - pole[0], wys + 3, 5)
        ctx.fillStyle = '#134a30'
        ctx.fill()
        tabliczka(ctx, pole[0], y - size * 0.86, pole[2] - pole[0], wys, 5)
        ctx.fillStyle = '#2b8056'
        ctx.fill()
        ctx.fillStyle = '#fff'
      } else {
        ctx.strokeStyle = 'rgb(16 31 60 / 0.8)'
        ctx.lineWidth = 4
        ctx.strokeText(n.t.name, n.x, y)
        ctx.fillStyle = '#b9cbe6'
      }
      ctx.fillText(n.t.name, n.x, y)
    }
    if (skala > 0.5) {
      ctx.font = "italic 680 16px 'Sofia Sans Extra Condensed Variable', sans-serif"
      for (const c of skala > 1.6 ? [...cuda, ...szczyty] : cuda) {
        const [x, y] = naEkran(k, c.x + 0.5, c.y + 0.5)
        const nazwa = tr(c.name)
        const pol = ctx.measureText(nazwa).width / 2 + 4
        const dol = y + clamp(4.5 + skala * 1.1, 5, 10) + 17
        if (zajete.some(z => x - pol < z[2] && x + pol > z[0] && dol - 15 < z[3] && dol + 4 > z[1])) continue
        zajete.push([x - pol, dol - 15, x + pol, dol + 4])
        ctx.strokeStyle = 'rgb(58 34 74 / 0.85)'
        ctx.lineWidth = 4
        ctx.strokeText(nazwa, x, dol)
        ctx.fillStyle = '#ffe9b0'
        ctx.fillText(nazwa, x, dol)
      }
    }
  }

  const {trasa} = ui.me ?? {}
  if (trasa) pierwszaLinia(ctx, k, trasa)

  /** Lokomotywka z góry: dziób pokazuje, dokąd jedzie */
  const pociag = (x: number, y: number, kat: number, moj: boolean): void => {
    const [px, py] = naEkran(k, x, y)
    if (!blisko(px, py, 12)) return
    const s = clamp(1.7 + skala * 0.75, 2.8, 7)
    ctx.save()
    ctx.translate(px, py)
    ctx.rotate(kat)
    ctx.lineJoin = 'round'
    ctx.strokeStyle = '#fff7e2'
    ctx.lineWidth = clamp(skala * 1.4, 2, 3)
    wielokat(ctx, moj ? '#e2543c' : '#7a89a6', -s * 1.7, -s * 0.8, s, -s * 0.8, s * 1.8, 0, s, s * 0.8, -s * 1.7, s * 0.8)
    ctx.stroke()
    ctx.fill()
    wielokat(ctx, moj ? '#b13425' : '#55627d', -s * 1.7, 0, s * 1.8, 0, s, s * 0.8, -s * 1.7, s * 0.8)
    ctx.restore()
  }
  const blizej = new Set<number>()
  for (const t of world.moving.values()) {
    const {x, y, angle} = poseAt(t.motion, t.lag)
    blizej.add(t.id)
    pociag(x, y, angle, world.trains.get(t.id)?.owner === ja)
  }
  // Dalekie pociągi zna tylko lista z serwera, bez kierunku
  for (const p of o.pociagi ?? []) if (!blizej.has(p.id)) pociag(p.x, p.y, 0, true)

  // W tłumie duże kropki zakryłyby całą mapkę
  const tlum = world.players.size > 25
  for (const p of world.players.values()) {
    if (p.info.id === ja || p.info.riding !== null) continue
    const [px, py] = naEkran(k, p.x, p.y)
    if (!blisko(px, py, 8)) continue
    const r = tlum ? 2.2 : 4.6
    wielokat(ctx, '#fff7e2', px, py - r - 1.6, px + r + 1.6, py, px, py + r + 1.6, px - r - 1.6, py)
    wielokat(ctx, '#2f5190', px, py - r, px + r, py, px, py + r, px - r, py)
  }

  if (o.wskazane) pinezka(ctx, ...naEkran(k, o.wskazane.x, o.wskazane.y), '#ee6a52', '#b13425')
  if (drogowskaz.cel) {
    const [px, py] = naEkran(k, drogowskaz.cel.x, drogowskaz.cel.y)
    if (px > 8 && py > 34 && px < w - 8 && py < h) pinezka(ctx, px, py, '#46c8c6', '#1c8f96')
    else {
      // Poza kadrem zostaje grot przy brzegu, od środka w stronę celu
      const brzeg = 24
      ctx.save()
      ctx.translate(clamp(px, brzeg, w - brzeg), clamp(py, brzeg, h - brzeg))
      ctx.rotate(Math.atan2(py - h / 2, px - w / 2))
      wielokat(ctx, '#fff7e2', 16, 0, -11, -14, -5, 0, -11, 14)
      wielokat(ctx, '#46c8c6', 11, 0, -7, -9, -2, 0)
      wielokat(ctx, '#1c8f96', 11, 0, -7, 9, -2, 0)
      ctx.restore()
    }
  }

  if (!ui.me) return
  const {x, y} = mojeMiejsce()
  const [mx, my] = naEkran(k, x, y)
  if (!blisko(mx, my, 60)) return
  ctx.save()
  ctx.translate(mx, my)
  // Kamera przy 0 patrzy na północ, a kąt rośnie w lewo
  ctx.rotate(-ui.heading)
  const promien = Math.min(56, w * 0.32)
  const snop = ctx.createRadialGradient(0, 0, 4, 0, 0, promien)
  snop.addColorStop(0, 'rgb(255 236 170 / 0.75)')
  snop.addColorStop(1, 'rgb(255 236 170 / 0)')
  ctx.fillStyle = snop
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.arc(0, 0, promien, -Math.PI / 2 - 0.5, -Math.PI / 2 + 0.5)
  ctx.fill()
  ctx.lineJoin = 'round'
  ctx.strokeStyle = '#1b2338'
  ctx.lineWidth = 4
  ctx.beginPath()
  ctx.moveTo(0, -11)
  ctx.lineTo(8.5, 9)
  ctx.lineTo(0, 5)
  ctx.lineTo(-8.5, 9)
  ctx.closePath()
  ctx.stroke()
  // Dwie ścianki strzałki, jak dach
  wielokat(ctx, '#ffe08a', 0, -11, -8.5, 9, 0, 5)
  wielokat(ctx, '#f0a820', 0, -11, 8.5, 9, 0, 5)
  ctx.restore()
}
