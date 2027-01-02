import {BoxGeometry, InstancedMesh, Matrix4, Mesh, MeshLambertMaterial, Quaternion, type Scene, type Sprite, Vector3} from 'three'
import {PLOT} from '../../shared/balance.ts'
import {stopTypeOf} from '../../shared/catalog/przystanki.ts'
import {roadType} from '../../shared/drogi.ts'
import {
  countDirs,
  type Dir,
  dirsOf,
  DX,
  DY,
  hasDir,
  isDiagonal,
  opposite,
  type Point,
  SIDES,
  SKOSY,
  tileKey,
  tileOf,
  turn,
  UX,
  UY
} from '../../shared/geo.ts'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {hash} from '../../shared/random.ts'
import type {StationInfo, TownInfo} from '../../shared/protocol.ts'
import {zegarStacji} from '../../shared/sekrety/scenki.ts'
import {isBuildable} from '../../shared/worldgen.ts'
import {ui} from '../state.ts'
import {world} from '../world.ts'
import {env} from './env.ts'
import {type Czesc, Shape, SIEC, WORLD, zlacz} from './kit.ts'
import {label, setLabel, sizeLabel} from './labels.ts'
import {lamps} from './lamps.ts'
import {townSign} from './models/miasto/ulica.ts'
import {write} from './models/napisy.ts'
import {type Dial, nameBoards, stationModel, stationShape} from './models/stations.ts'
import './podlogi.ts'
import {C, stick} from './models/tools.ts'
import {modelNa, perony} from './torowisko.ts'
import {ownerColor} from './town.ts'
import {stoi} from './tracks.ts'

interface Station {
  body: Mesh
  name: Sprite
  /** Ilu czeka po jednej i po drugiej stronie */
  queues: readonly [Sprite, Sprite]
  info: StationInfo
  key: string
  /** Wysokość dachu, nad którym wisi nazwa */
  top: number
  /** Jak daleko w stronę peronu leży drugi tor albo krawężnik */
  far: number | null
  /** Gdzie na świecie są tarcze zegarów i w którą stronę patrzą */
  dials: {x: number; y: number; z: number; r: number; turn: number}[]
}

interface Town {
  sprite: Sprite
  /** Tablice przy każdej drodze, która przecina granicę; te przy drogach mają jedną geometrię, a te z klombem drugą */
  gates: Mesh[]
  key: string
  checked: number
}

export interface Entry {
  x: number
  y: number
  /** Kierunek na zewnątrz miejscowości */
  d: Dir
  /** Stoi po prawej ręce wjeżdżających (1) albo wyjeżdżających (-1) */
  strona: 1 | -1
  /** Przy drodze biała, przy torze i ścieżce zKlombem */
  droga: boolean
}

/** Tylu wjazdów wystarczy nawet metropolii */
const MOST_GATES = 14

const MOST_HANDS = 128
/** Tyle pól w bok może leżeć drugi tor albo drugi krawężnik najszerszej alei */
const OBOK = [-4, -3, -2, -1, 0, 1, 2] as const
/** Pola, od których zależy, jak przystanek stoi. Na skos drugi tor leży pół pola w bok od tych na wprost. */
function naOkolo({x, y, side}: StationInfo): Point[] {
  const wPoprzek = OBOK.map(i => ({x: x + DX[side] * i, y: y + DY[side] * i}))
  return isDiagonal(side) ? wPoprzek.flatMap(p => [p, {x: p.x + DX[turn(side, 1)], y: p.y + DY[turn(side, 1)]}]) : wPoprzek
}
/** Nazwa wisi nad dachem, ale nie w chmurach */
const NAJWYZEJ = 3.1
/** Zegary dalej niż tyle pól i tak są kropką */
const DIALS_SEEN = 46
const FACING: Record<Dial['side'], number> = {0: 0, 1: Math.PI / 2, 2: Math.PI, 3: -Math.PI / 2}

/** Godzina odczytana ze słońca, więc zegar na peronie zgadza się z cieniem, który rzuca */
function hourNow(): number {
  const {sun, night} = env
  const way = Math.min(1, Math.max(0, (Math.atan2(sun.value.x, sun.value.z) + 1.9) / 3.4))
  return night.value > 0.5 ? (21 + way * 8) % 24 : 5 + way * 16
}

/** Tablica z klombem dla tych, którzy wchodzą do miejscowości ścieżką albo wjeżdżają pociągiem */
function gateShape(name: string, color: string): Shape {
  const s = new Shape().look({season: 'odsniezany'})
  for (const x of [-0.2, 0.2]) stick(s, [x, 0, 0], [x, 0.6, 0], 0.013, C.steel)
  s.bevel(0, 0.34, 0, 0.62, 0.25, 0.024, '#fbf8ee', {r: 0.01, bottom: true})
  for (const side of [0, 2] as const) {
    const z = side ? -0.012 : 0.012
    const k = side ? -1 : 1
    s.quad([-0.295 * k, 0.4, z * 1.2], [0.295 * k, 0.4, z * 1.2], [0.295 * k, 0.578, z * 1.2], [-0.295 * k, 0.578, z * 1.2], '#1c7f55')
    s.quad([-0.295 * k, 0.352, z * 1.2], [0.295 * k, 0.352, z * 1.2], [0.295 * k, 0.392, z * 1.2], [-0.295 * k, 0.392, z * 1.2], color)
    s.as({neon: 0.25}, q => write(q, side, 0, 0.489, z * 1.2, name.toUpperCase(), 0.095, '#fbf8ee', {fit: 0.52, bold: 1.2}))
  }
  // Klomb z kamieni, który co roku obiecują pomalować
  for (let i = 0; i < 7; i++) s.ico(-0.27 + i * 0.09, 0.015, 0.1, 0.035, i % 2 ? '#f7f5ee' : '#d8d2c4', {seed: i, squash: 0.8})
  for (let i = 0; i < 6; i++) {
    const x = -0.225 + i * 0.09
    s.look({season: 'trawa', sway: 0.15}).ico(x, 0.04, 0.045, 0.045, '#5f8f42', {seed: i, squash: 0.9})
    s.look({season: 'czysty', sway: 0.15}).ico(x, 0.085, 0.05, 0.022, ['#e8508a', '#f6c915', '#fbf8ee'][i % 3]!, {seed: i})
    s.look({season: 'odsniezany', sway: 0})
  }
  return s.look()
}

/** Perony i nazwy: stacji oraz miast */
export class Signs {
  readonly #scene: Scene
  readonly #stations = new Map<number, Station>()
  /** Przystanki, które już są na mapie, a jeszcze nie stoją: w centrum miasta przychodzi ich kilkadziesiąt naraz */
  readonly #todo = new Map<number, StationInfo>()
  readonly #towns = new Map<number, Town>()
  readonly #hands: InstancedMesh
  #handsAt = -1
  #frame = 0

  constructor(scene: Scene) {
    this.#scene = scene
    const hand = new BoxGeometry(1, 1, 0.006).translate(0, 0.42, 0)
    this.#hands = new InstancedMesh(hand, new MeshLambertMaterial({color: '#2a2d36'}), MOST_HANDS)
    this.#hands.frustumCulled = false
    this.#hands.count = 0
    scene.add(this.#hands)
    world.on('station', s => void (this.#stations.has(s.id) ? this.#put(s) : this.#todo.set(s.id, s)))
    world.on('station-gone', s => {
      this.#todo.delete(s.id)
      this.#remove(s.id)
    })
    // Tor pod peronem mógł dojść później niż sama stacja, a z nim zmienia się wysokość
    world.on('tiles', tiles => {
      const keys = new Set(tiles.map(t => tileKey(t.x, t.y)))
      for (const {info: s} of this.#stations.values()) if (naOkolo(s).some(p => keys.has(tileKey(p.x, p.y)))) this.#put(s)
      this.#recheck()
    })
    world.on('renamed', ({id}) => {
      const made = this.#towns.get(id)
      if (made) made.checked = 0
    })
    world.on('plots', () => this.#recheck())
  }

  /** Stawia czekające przystanki, od najbliższego; zwraca, czy jakiś jeszcze czeka */
  work(focusX: number, focusY: number, budgetMs: number): boolean {
    const until = performance.now() + budgetMs
    while (this.#todo.size && performance.now() < until) {
      let next: StationInfo | null = null
      let near = Infinity
      for (const s of this.#todo.values()) {
        const far = Math.hypot(s.x - focusX, s.y - focusY)
        if (far < near) [near, next] = [far, s]
      }
      this.#todo.delete(next!.id)
      this.#put(next!)
    }
    return this.#todo.size > 0
  }

  #recheck(): void {
    for (const t of this.#towns.values()) t.checked = 0
  }

  #remove(id: number): void {
    const s = this.#stations.get(id)
    if (!s) return
    this.#scene.remove(s.body, s.name, ...s.queues)
    s.body.geometry.dispose()
    s.name.material.dispose()
    for (const q of s.queues) q.material.dispose()
    lamps.drop(`stacja${id}`)
    this.#stations.delete(id)
    this.#handsAt = -1
  }

  #put(info: StationInfo): void {
    const type = stopTypeOf(info).id
    const place = modelNa(info)
    const {part, up, bok, drugi} = place
    const key = `${type}${info.side}${info.axis}${info.name}${part}${up.toFixed(2)}${bok.toFixed(2)}${drugi?.part}${drugi?.bok.toFixed(2)}${drugi?.up}`
    const old = this.#stations.get(info.id)
    if (old?.key === key) {
      old.info = info
      return
    }
    this.#remove(info.id)
    const seed = hash(info.x, info.y, 3)
    const model = stationModel(type, seed, part)
    const turn = Math.atan2(DX[info.side], DY[info.side])
    const [cos, sin] = [Math.cos(turn), Math.sin(turn)]
    const [ox, oz] = [info.x + 0.5, info.y + 0.5]
    const at = (x: number, z: number): {x: number; z: number} => ({x: ox + x * cos + (z + bok) * sin, z: oz - x * sin + (z + bok) * cos})
    const all: Czesc[] = [
      [model.shape, 0, 0, bok],
      [nameBoards(type, seed, info.name, part), 0, 0, bok]
    ]
    if (drugi)
      for (const s of [stationShape(type, seed, drugi.part), nameBoards(type, seed, info.name, drugi.part)])
        all.push([s, 0, drugi.up, drugi.bok, drugi.obrot ? Math.PI : 0])
    const body = new Mesh(zlacz(all), SIEC)
    body.castShadow = body.receiveShadow = true
    body.position.set(ox, up, oz)
    body.rotation.y = turn
    const name = label(info.name, 'tablica')
    const queues = [label('0', 'gracz'), label('0', 'gracz')] as const
    this.#scene.add(body, name, ...queues)
    lamps.put(
      `stacja${info.id}`,
      model.lamps.map(l => ({...at(l.x, l.z), r: l.r, color: l.color, power: l.power}))
    )
    const dials = model.dials.map(d => ({...at(d.x, d.z), y: up + d.y, r: d.r, turn: turn + FACING[d.side]}))
    this.#stations.set(info.id, {
      body,
      name,
      queues,
      info,
      key,
      top: up + Math.min(NAJWYZEJ, model.high),
      far: perony(info).drugi?.far ?? null,
      dials
    })
    this.#handsAt = -1
  }

  /** Wskazówki wszystkich zegarów w okolicy to jedna siatka */
  #tick(focusX: number, focusY: number): void {
    const hour = zegarStacji(hourNow())
    // Minutowa rusza się co minutę gry, jak w prawdziwym zegarze dworcowym
    const minute = Math.floor(hour * 60)
    if (minute === this.#handsAt && this.#frame % 40) return
    this.#handsAt = minute
    const matrix = new Matrix4()
    const spin = new Quaternion()
    const lean = new Quaternion()
    const [up, out] = [new Vector3(0, 1, 0), new Vector3(0, 0, 1)]
    const at = new Vector3()
    const size = new Vector3()
    let n = 0
    for (const s of this.#stations.values()) {
      if (!s.dials.length || Math.hypot(s.info.x - focusX, s.info.y - focusY) > DIALS_SEEN) continue
      for (const d of s.dials) {
        if (n + 2 > MOST_HANDS) break
        for (const [a, long, wide] of [
          [((minute % 720) / 720) * Math.PI * 2, 0.62, 0.13],
          [((minute % 60) / 60) * Math.PI * 2, 0.9, 0.085]
        ] as const) {
          // Tarcza patrzy na widza, więc zgodnie z ruchem wskazówek to obrót ujemny
          spin.setFromAxisAngle(up, d.turn).multiply(lean.setFromAxisAngle(out, -a))
          this.#hands.setMatrixAt(n++, matrix.compose(at.set(d.x, d.y, d.z), spin, size.set(d.r * wide, d.r * long, 1)))
        }
      }
    }
    this.#hands.count = n
    this.#hands.instanceMatrix.needsUpdate = true
  }

  update(focusX: number, focusY: number, grow: number): void {
    this.#frame++
    this.#tick(focusX, focusY)
    for (const s of this.#stations.values()) {
      const {info} = s
      const near = Math.hypot(info.x - focusX, info.y - focusY) < 90
      s.name.visible = near
      for (const q of s.queues) q.visible = false
      if (!near) continue
      setLabel(s.name, info.name, 'tablica')
      sizeLabel(s.name, grow)
      const {deep} = stopTypeOf(info)
      const [bx, by] = [DX[info.side], DY[info.side]]
      const off = info.waski ? 0.4 : (deep + 1) / 2
      s.name.position.set(info.x + 0.5 + bx * off, s.top + 0.12 + 0.34 * grow, info.y + 0.5 + by * off)
      const many = [0, 0]
      for (const [to, n] of info.waiting) many[s.far !== null && info.naprzeciw?.includes(to) ? 1 : 0]! += n
      for (const [i, q] of s.queues.entries()) {
        if (!many[i]) continue
        q.visible = true
        setLabel(q, tr('czeka {n}', {n: many[i]}), 'gracz')
        sizeLabel(q, grow)
        // Druga kolejka stoi nad swoim torem, a na zwykłej ulicy nad swoim chodnikiem
        const z = i ? s.far! - (s.far! > 0 ? 0.3 : 0.45) : off
        q.position.set(info.x + 0.5 + bx * z, (i ? Math.min(s.top, 1) + 0.34 * grow : s.top + 0.8 * grow) + 0.12, info.y + 0.5 + by * z)
      }
    }
    for (const t of world.towns.values()) {
      if (Math.hypot(t.x - focusX, t.y - focusY) > 95) continue
      const color = ownerColor(t.owner)
      // Sama liczba obok nazwy wyglądała na numer, więc tabliczka mówi, kogo liczy
      const text = `${t.name}  ${tr('{n} mieszk.', {n: t.population})}`
      let made = this.#towns.get(t.id)
      if (!made) {
        made = {sprite: label(text, 'miasto', color), gates: [], key: '', checked: 0}
        this.#scene.add(made.sprite)
        this.#towns.set(t.id, made)
      }
      setLabel(made.sprite, text, 'miasto', color)
      sizeLabel(made.sprite, grow * 1.05)
      // Przy wybieraniu działki wielka tablica zasłaniałaby akurat rynek
      made.sprite.visible = ui.tool?.kind !== 'budynek' && ui.tool?.kind !== 'dzialka'
      made.sprite.position.set(t.x + 0.5, world.ground(t.x + 0.5, t.y + 0.5) + 3.4 + grow * 1.6, t.y + 0.5)
      if (this.#frame >= made.checked) {
        made.checked = this.#frame + 240
        this.#putGates(made, t, color)
      }
    }
    if (this.#frame % 60) return
    for (const [id, t] of this.#towns) {
      const info = world.towns.get(id)
      if (info && Math.hypot(info.x - focusX, info.y - focusY) <= 95) continue
      this.#scene.remove(t.sprite)
      t.sprite.material.dispose()
      this.#dropGates(t)
      stoi.delete(`tablice${id}`)
      this.#towns.delete(id)
    }
  }

  #dropGates(t: Town): void {
    for (const mesh of t.gates) this.#scene.remove(mesh)
    for (const geometry of new Set(t.gates.map(m => m.geometry))) geometry.dispose()
    t.gates = []
    t.key = ''
  }

  /** Stawia tablice z nazwą dokładnie tam, gdzie biegnie granica: jedną na każdy wjazd */
  #putGates(made: Town, t: TownInfo, color: string): void {
    const found = tablice(t)
    // Wieś, której droga kończy się przed granicą, dostaje tablicę na jej końcu
    const lone = found.length ? null : entry(t)
    const spots = lone ? [lone] : found
    const key = `${spots.map(s => `${s.x},${s.y},${s.d},${s.strona},${s.droga}`).join(' ')}|${t.name}|${color}`
    if (made.key === key) return
    this.#dropGates(made)
    stoi.delete(`tablice${t.id}`)
    made.key = key
    if (!spots.length) return
    const drogowa = spots.some(s => s.droga) ? townSign(t.name).build() : null
    const zKlombem = spots.every(s => s.droga) ? null : gateShape(t.name, color).build()
    const boards: number[] = []
    stoi.set(`tablice${t.id}`, boards)
    for (const spot of spots) {
      const mesh = new Mesh((spot.droga ? drogowa : zKlombem)!, WORLD)
      mesh.castShadow = mesh.receiveShadow = true
      // Zawsze licem do wjeżdżających, a wyjeżdżający widzą tył, na którym nazwa jest przekreślona
      const [ux, uy] = [UX[spot.d]!, UY[spot.d]!]
      const bok = (spot.droga ? 0.66 : 0.86) * spot.strona
      const [x, z] = [spot.x + 0.5 + uy * bok, spot.y + 0.5 - ux * bok]
      mesh.position.set(x, world.ground(x, z) - 0.01, z)
      mesh.rotation.y = Math.atan2(ux, uy)
      this.#scene.add(mesh)
      made.gates.push(mesh)
      boards.push(x, z, spot.droga ? 0.25 : 0.32)
    }
  }
}

/** Czy w pobliżu stoi coś, co zasłoniłoby tablicę */
function built(x: number, y: number): boolean {
  for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) if (world.blocked(x + i, y + j)) return true
  return false
}

/** Tor i ścieżka dostają własną tablicę tylko tam, gdzie z daleka nie widać tej przy drodze */
const DALEKO_OD_DROGI = 5

/** Każde miejsce, w którym coś przecina granicę. Na styku dwóch miejscowości swoją tablicę stawia i jedna, i druga. */
export function tablice(t: TownInfo): Entry[] {
  const drogi: Entry[] = []
  const inne: Entry[] = []
  const wolne = (x: number, y: number): boolean =>
    isBuildable(world.kind(x, y)) && !world.road(x, y) && !world.rail(x, y) && !world.tram(x, y) && !world.blocked(x, y)
  for (const [plot, town] of world.plots) {
    if (town !== t.id) continue
    const p = tileOf(plot)
    for (const d of SIDES) {
      if (world.plots.get(tileKey(p.x + DX[d], p.y + DY[d])) === town) continue
      for (let i = 0; i < PLOT; i++) {
        const x = p.x * PLOT + (DX[d] ? (DX[d] > 0 ? PLOT - 1 : 0) : i)
        const y = p.y * PLOT + (DY[d] ? (DY[d] > 0 ? PLOT - 1 : 0) : i)
        const road = world.road(x, y)
        // Skosem przez granicę: róg działki leży na dwóch bokach, a tablica ma być jedna
        if (road & SKOSY)
          for (const s of [turn(d, -1), turn(d, 1)]) {
            const za = tileKey(Math.floor((x + DX[s]) / PLOT), Math.floor((y + DY[s]) / PLOT))
            if (!hasDir(road, s) || world.plots.get(za) === town || drogi.some(o => o.x === x && o.y === y && o.d === s)) continue
            const strona = wolne(x + DY[s], y - DX[s]) ? 1 : wolne(x - DY[s], y + DX[s]) ? -1 : 0
            if (strona) drogi.push({x, y, d: s, strona, droga: !roadType(world.surface(x, y)).foot})
          }
        const jezdnia = hasDir(road, d)
        if (!jezdnia && !hasDir(world.rail(x, y), d) && !hasDir(world.tram(x, y), d)) continue
        const droga = jezdnia && !roadType(world.surface(x, y)).foot
        const [prawa, lewa] = [wolne(x + DY[d], y - DX[d]), wolne(x - DY[d], y + DX[d])]
        const list = droga ? drogi : inne
        if (prawa) list.push({x, y, d, strona: 1, droga})
        // Po lewej staje dopiero, gdy po prawej coś przeszkadza, a nie gdy biegnie tam druga jezdnia tej samej alei
        else if (lewa && !world.road(x + DY[d], y - DX[d])) list.push({x, y, d, strona: -1, droga})
      }
    }
  }
  const osobne = inne.filter(
    (q, i) =>
      ![...drogi, ...inne.slice(0, i)].some(o => o.d === q.d && Math.max(Math.abs(o.x - q.x), Math.abs(o.y - q.y)) < DALEKO_OD_DROGI)
  )
  return [...drogi, ...osobne].sort((a, b) => Math.hypot(a.x - t.x, a.y - t.y) - Math.hypot(b.x - t.x, b.y - t.y)).slice(0, MOST_GATES)
}

/** Najbliższe centrum miejsce, w którym droga wychodzi z miasta w pole; `d` prowadzi na zewnątrz */
function entry(t: TownInfo): Entry | null {
  let best: Entry | null = null
  let near = 34
  for (let y = t.y - 26; y <= t.y + 26; y++)
    for (let x = t.x - 26; x <= t.x + 26; x++) {
      const mask = world.road(x, y)
      if (countDirs(mask) !== 2) continue
      const far = Math.hypot(x - t.x, y - t.y)
      if (far >= near || far < 4) continue
      const d = dirsOf(mask).find(o => (DX[o] * (x - t.x) + DY[o] * (y - t.y)) / far > 0.6)
      if (d === undefined || !hasDir(mask, opposite(d))) continue
      if (world.rail(x, y) || world.tram(x, y) || built(x, y) || built(x + DX[d] * 3, y + DY[d] * 3)) continue
      const [sx, sy] = [x + DY[d], y - DX[d]]
      if (!isBuildable(world.kind(sx, sy)) || world.road(sx, sy) || world.rail(sx, sy)) continue
      near = far
      best = {x, y, d, strona: 1, droga: !roadType(world.surface(x, y)).foot}
    }
  return best
}
