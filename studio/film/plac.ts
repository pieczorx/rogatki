// Plan zdjęciowy filmów: przejazd, na którym ktoś zawsze stoi. Wszystko jest funkcją stanu, więc każdą klatkę da się powtórzyć.
import {CanvasTexture, Group, LinearFilter, Mesh, Scene, Sprite, SpriteMaterial, SRGBColorSpace} from 'three'
import type {Look} from '../../src/shared/characters.ts'
import {Batch} from '../../src/client/render/batch.ts'
import {Actor, type Doing} from '../../src/client/render/chars/actor.ts'
import {B} from '../../src/client/render/chars/bones.ts'
import {Cast} from '../../src/client/render/chars/cast.ts'
import {mood, type Mood, talk} from '../../src/client/render/chars/moves.ts'
import {Shape, WORLD} from '../../src/client/render/kit.ts'
import type {Lamp} from '../../src/client/render/lamps.ts'
import {autoModel} from '../../src/client/render/auta/index.ts'
import {
  barrierArm,
  BARRIER_HEIGHT,
  BARRIERS,
  buildingShape,
  CROSSING_LIGHTS,
  crossingShape,
  propShape,
  type TreeKind,
  treeShape
} from '../../src/client/render/models/index.ts'
import {cropShape} from '../../src/client/render/models/nature.ts'
import {weeds, WEEDS} from '../../src/client/render/models/rails.ts'
import {bell, BELLS, crossingHut, debris} from '../../src/client/render/models/track.ts'
import {Puffs} from '../../src/client/render/puffs.ts'
import {Sky} from '../../src/client/render/sky.ts'
import {Fleet} from '../../src/client/render/vehicles/fleet.ts'
import {
  Auto,
  bryla,
  chmura,
  droga,
  gladko,
  grunt,
  krzywa,
  LAKA,
  linia,
  los,
  Pociag,
  sklej,
  sprezyna,
  szum,
  tor,
  type Trasa,
  trasa
} from '../../src/strona/klient/landing/klocki.ts'

const {sin, cos, abs, max, min, PI, hypot, floor} = Math

/** Tor schodzi łukiem ze wzgórz i dopiero przed przejazdem jedzie prosto, więc długo widać, co nadjeżdża */
const TOR = krzywa([
  [23, -33],
  [17, -24],
  [11.6, -15.4],
  [8.5, -9.4],
  [6.4, -4.4],
  [4.3, -1.2],
  [2.3, -0.06],
  [0.9, 0],
  [-1, 0],
  [-3, 0.02],
  [-7, 0.6],
  [-12, 2.6],
  [-20, 7.5]
])
const ZERO = (() => {
  let s = 0
  for (let i = 1; i < TOR.length; i++) {
    const [a, b] = [TOR[i - 1]!, TOR[i]!]
    if (b[0] <= 0) return s + a[0]
    s += hypot(b[0] - a[0], b[1] - a[1])
  }
  return s
})()
const odToru = (x: number, z: number): number => {
  let d = Infinity
  for (let i = 0; i < TOR.length; i += 2) d = min(d, hypot(TOR[i]![0] - x, TOR[i]![1] - z))
  return d
}
export const wysokosc = (x: number, z: number): number => {
  const plasko = min(gladko(0.7, 5, abs(x)), gladko(0.9, 5, odToru(x, z)))
  const pagorek = plasko * (0.35 + szum(x * 0.11, z * 0.11) * 1.1)
  const gory = max(0, -z - 30) * 0.3 * (0.75 + szum(x * 0.06 + 4, z * 0.05) * 1.2) * gladko(4, 26, abs(x + 6))
  return max(-0.03, pagorek) + max(0, gory)
}

export const SKLADY = {
  parowoz: ['pm36', 'wagon-ryflak', 'wagon-ryflak', 'wagon-ci28'],
  kibel: ['en57'],
  towarowy: ['ty2', 'towarowy-eaos', 'towarowy-pierogi', 'towarowy-kompot']
} as const
export type Sklad = keyof typeof SKLADY

const l = (animal: Look['animal'], hat: Look['hat'], glasses: Look['glasses'], outfit: Look['outfit'], fur = 0): Look => ({animal, fur, hat, glasses, outfit})

/** Bohater: ten sam w każdym filmie, żeby po trzecim widz mówił „o, znowu on” */
export const ZENEK = l('bobr', 'kaszkiet', 'brak', 'sweter')
const MALUCH = '#d8322a'

export interface Widz {
  look: Look
  x: number
  z: number
  yaw: number
  wait?: Doing['wait']
}
/** Widownia; pierwszy zawsze jest dróżnik, a drugi ten, kim się gra */
export const WIDZOWIE: readonly Widz[] = [
  {look: l('zubr', 'konduktor', 'brak', 'mundur'), x: -0.92, z: -0.82, yaw: 0.7},
  {look: l('szop', 'konduktor', 'brak', 'szalik'), x: 0.98, z: 0.95, yaw: -2.3},
  {look: l('lis', 'beret', 'brak', 'szalik'), x: 1.02, z: -0.86, yaw: -0.75, wait: 'telefon'},
  {look: l('zaba', 'slomkowy', 'sloneczne', 'kapok'), x: 1.42, z: -0.98, yaw: -0.8},
  {look: l('jez', 'garnek', 'serca', 'brak'), x: -1.24, z: -0.74, yaw: 0.9},
  {look: l('chomik', 'korona', 'brak', 'peleryna'), x: -1.05, z: 0.98, yaw: 2.2},
  {look: l('borsuk', 'kask', 'brak', 'kamizelka'), x: -1.38, z: 0.86, yaw: 2.0, wait: 'zegarek'},
  {look: l('rys', 'bejsbolowka', 'kino', 'dres'), x: 1.36, z: 1.06, yaw: -2.1},
  {look: l('bocian', 'brak', 'babcia', 'sweter'), x: -0.86, z: 1.3, yaw: 2.5},
  {look: l('dzik', 'kucharz', 'brak', 'muszka'), x: 1.74, z: -0.82, yaw: -1.1}
]

/** Auta za Zenkiem, od pierwszego w kolejce */
export const KOREK: readonly (readonly [id: string, kolor: string, kto: Look])[] = [
  ['kurier', '#f0a020', l('lis', 'bejsbolowka', 'brak', 'kamizelka')],
  ['taryfa', '#f0b82a', l('borsuk', 'kaszkiet', 'babcia', 'sweter')],
  ['ogorek', '#a63d3a', l('zubr', 'konduktor', 'brak', 'mundur')],
  ['garbus', '#7fb7c9', l('zaba', 'wianek', 'serca', 'brak')],
  ['zuk', '#7f9ab0', l('dzik', 'slomkowy', 'brak', 'kamizelka')],
  ['multipla', '#5fa0b0', l('chomik', 'brak', 'sloneczne', 'dres')],
  ['syrena', '#8fb9ae', l('jez', 'beret', 'monokl', 'muszka')],
  ['trabant', '#b9c7e0', l('kret', 'uszanka', 'brak', 'szalik')],
  ['kaczka', '#e9d08a', l('rys', 'cylinder', 'brak', 'garnitur')]
]
/** Długie auta potrzebują więcej miejsca */
const ODSTEP: Record<string, number> = {ogorek: 1.28, kurier: 0.92, zuk: 0.84}
export const MIEJSCA: readonly number[] = (() => {
  let z = -0.78
  return KOREK.map(([id]) => {
    const d = ODSTEP[id] ?? 0.7
    z -= d / 2
    const srodek = z
    z -= d / 2
    return srodek
  })
})()

export interface Mina {
  mina: Mood
  sila?: number
  /** Głowa: w dół, w lewo, na bok */
  glowa?: readonly [number, number, number?]
  /** Źrenice: w bok i w górę, -1..1 */
  oczy?: readonly [number, number]
  /** 0 = ręce na kierownicy, 1 = macha obiema */
  macha?: number
  telefon?: boolean
  gada?: number
  /** 1 = zamknięte oczy */
  mruga?: number
}

export interface Dymek {
  tekst: string
  x: number
  y: number
  z: number
  /** 0..1, wyskakuje sam przez `sprezyna` */
  k: number
  /** Wysokość napisu w polach */
  tall?: number
}

/** Wszystko, co widać w jednej klatce */
export interface Stan {
  auto: {x?: number; y?: number; z: number; kat?: number; trzesie?: number; nurek?: number; przechyl?: number; awaryjne?: boolean; skala?: number} | null
  zenek: Mina
  /** Opuszczenie szlabanu przed autem i za nim: 0 = w górze, 1 = leży */
  szlaban: readonly [number, number]
  /** Sekundy od wyłamania; ujemne = jeszcze cały */
  trzask: number
  pociag: {sklad: Sklad; s: number; tempo: number} | null
  /** Ile aut stoi z tyłu, które akurat trąbi i jak bardzo podskakuje */
  korek: number
  trabi: Readonly<Record<number, number>>
  krowa: {x: number; z: number; kat: number; krok?: number; glowa?: number} | null
  /** Ilu widzów stoi; gest zaczyna się w podanej chwili */
  widzow: number
  gesty: readonly {kto: number; od: number; co: 'krzyk' | 'macha' | 'smieje' | 'kibicuje' | 'placze' | 'tanczy'}[]
  dymki: readonly Dymek[]
  /** 0 = łąka, 1 = metropolia; `null` = zwykła wieś */
  miasto: number | null
  /** Kawałki, które się dopiero stawiają: 0 = nie ma, 1 = stoi */
  tor: number
  ulica: number
  przejazd: number
  wies: number
  /** Odłamki lecą w tę stronę mocniej, bo tam stoi kamera */
  odlamki: readonly [number, number]
}
export const ZWYKLY: Stan = {
  auto: {z: 0},
  zenek: {mina: 'zwykla'},
  szlaban: [1, 1],
  trzask: -1,
  pociag: null,
  korek: 0,
  trabi: {},
  krowa: null,
  widzow: 0,
  gesty: [],
  dymki: [],
  miasto: null,
  tor: 1,
  ulica: 1,
  przejazd: 1,
  wies: 1,
  odlamki: [-0.4, 1]
}

/** Dymek w stylu gry: kremowa płytka z ogonkiem. Pisze głębię, bo inaczej głębia ostrości rozmywa go razem z tłem. */
function dymek(tekst: string): Sprite {
  const S = 6
  const c = document.createElement('canvas')
  const x = c.getContext('2d')!
  const font = `800 ${30 * S}px "Sofia Sans Extra Condensed Variable"`
  x.font = font
  const [w, h, m, ogon] = [x.measureText(tekst).width + 24 * S, 40 * S, 5 * S, 9 * S]
  c.width = w + m * 2
  c.height = h + m * 2 + ogon
  x.translate(m, m)
  x.shadowColor = 'rgba(15, 22, 40, 0.45)'
  x.shadowBlur = 4 * S
  x.shadowOffsetY = 1.5 * S
  x.fillStyle = '#fffdf6'
  x.beginPath()
  x.roundRect(0, 0, w, h, 10 * S)
  x.moveTo(w / 2 - ogon, h - 1)
  x.lineTo(w / 2, h + ogon)
  x.lineTo(w / 2 + ogon, h - 1)
  x.fill()
  x.shadowColor = 'transparent'
  x.font = font
  x.textBaseline = 'middle'
  x.textAlign = 'center'
  x.fillStyle = '#23304a'
  x.fillText(tekst, w / 2, h / 2 + 1.5 * S)
  const map = new CanvasTexture(c)
  map.colorSpace = SRGBColorSpace
  map.minFilter = LinearFilter
  map.generateMipmaps = false
  const s = new Sprite(new SpriteMaterial({map, transparent: true, alphaTest: 0.5, fog: false}))
  s.center.set(0.5, 0)
  s.renderOrder = 100
  s.userData.ratio = c.width / c.height
  return s
}

const rozjasnij = (m: Mesh, k: number): void => {
  m.visible = k > 0.01
}

/** Budynek, który wyrasta i ustępuje następnemu */
interface Rosnie {
  mesh: Mesh
  od: number
  dokad: number
  skala: number
}

export class Plac {
  readonly scene = new Scene()
  readonly puffs: Puffs
  readonly #fleet: Fleet
  readonly #cast: Cast
  readonly #trasa: Trasa
  readonly #pociagi = new Map<Sklad, Pociag>()
  readonly #tor = new Group()
  readonly #ulica = new Group()
  readonly #przejazd = new Group()
  readonly #wies = new Group()
  readonly #ramiona: {os: Group; cale: Mesh; zlamane: Mesh; kat: number}[]
  readonly #lampy: Mesh[]
  readonly #dzwony: Mesh[]
  readonly #odlamki: {m: Mesh; vx: number; vy: number; vz: number; spin: number}[]
  readonly #auto: Auto
  readonly #awaryjne: Mesh
  readonly #zenek = new Actor(ZENEK, 3)
  #korek: {auto: Auto; kto: Actor}[] = []
  readonly #widzowie: {actor: Actor; doing: Doing}[]
  readonly #krowa: Mesh
  readonly #dymki = new Map<string, Sprite>()
  #miasto: Rosnie[] | null = null
  readonly #chmury: Mesh[]
  #dach = 0.2
  #dawniej = -1

  constructor() {
    const {scene} = this
    new Sky(scene)
    this.#fleet = new Fleet(scene)
    this.puffs = new Puffs(scene)
    this.#cast = new Cast(scene)
    // Źrenice błyszczą jak szkło, więc z bliska słońce wybiela całe oko
    const fx = this.#zenek.figure.model.geometry.getAttribute('fx').array
    for (let i = 1; i < fx.length; i += 4) if (fx[i]! > 220) fx[i] = 60

    scene.add(
      bryla(
        grunt(wysokosc, [-60, 60], [-74, 12], [0, 0], (_x, _z, h) => ({
          ...LAKA,
          skala: ['#8f8a86', '#9b958f', '#837e7c'],
          szczyt: ['#f4f8fc', '#e6eef6', '#ffffff'],
          progi: [5.2 + (h % 1), 10.5]
        })),
        false
      )
    )

    const line = linia(TOR)
    this.#trasa = trasa(line, ZERO)
    this.#zloz(this.#tor, b => tor(b, line))
    this.#zloz(this.#ulica, b => {
      const s = new Shape()
      droga(s, 'z', 0, -46, -0.62, {pol: 0.34})
      droga(s, 'z', 0, 0.62, 12, {pol: 0.34})
      b.add(s, 0, 0, 0)
    }, false)
    this.#zloz(this.#przejazd, b => {
      const s = new Shape()
      // Płyty między szynami
      for (const [z, w] of [
        [0, 0.24],
        [-0.3, 0.22],
        [0.3, 0.22]
      ] as const)
        s.box(0, 0.03, z, 0.72, 0.078, w, '#85878f', {top: '#9a9ca5'})
      s.quad([-0.34, 0.033, -0.4], [-0.34, 0.033, -0.64], [0.34, 0.033, -0.64], [0.34, 0.033, -0.4], '#5f616d')
      s.quad([-0.34, 0.033, 0.64], [-0.34, 0.033, 0.4], [0.34, 0.033, 0.4], [0.34, 0.033, 0.64], '#5f616d')
      b.add(s, 0, 0, 0)
      b.add(crossingShape('A', true), 0, 0, 0)
    })
    this.#zloz(this.#wies, b => this.#wioska(b))
    this.#zloz(scene, b => this.#okolica(b))

    // --- To, co się rusza ---

    this.#ramiona = BARRIERS.A.map(b => {
      const os = new Group()
      os.position.set(b.x, BARRIER_HEIGHT, b.z)
      const cale = bryla(barrierArm(b.length))
      const zlamane = bryla(barrierArm(b.length, true))
      os.add(cale, zlamane)
      this.#przejazd.add(os)
      return {os, cale, zlamane, kat: b.turn}
    })
    this.#lampy = [0, 1].map(faza => {
      const s = new Shape().look({neon: 1, season: 'czysty'})
      CROSSING_LIGHTS.A.forEach(([x, y, z], i) => {
        if (i % 2 === faza) s.barrel(x, y, z + Math.sign(z) * 0.004, 0.05, 0.026, '#ff4030', {along: 'z', sides: 9, cap: '#ff5a48'})
      })
      const m = bryla(s, false)
      this.#przejazd.add(m)
      return m
    })
    this.#dzwony = BELLS.A.map(([x, y, z]) => {
      const m = bryla(bell())
      m.position.set(x, y, z)
      this.#przejazd.add(m)
      return m
    })
    this.#odlamki = Array.from({length: 5}, (_, i) => {
      const m = bryla(debris('rogatka'))
      scene.add(m)
      return {m, vx: (i % 2 ? 1 : -1) * (0.55 + los(i, 1) * 0.8), vy: 1.5 + los(i, 2) * 1.5, vz: 0.5 + los(i, 3) * 1.1, spin: 5 + los(i, 4) * 8}
    })

    this.#auto = new Auto(scene, 'maluch', MALUCH)
    const {lights, roof} = pomierz(autoModel('maluch', MALUCH, false))
    this.#dach = roof
    this.#awaryjne = bryla(lights, false)
    this.#auto.mesh.add(this.#awaryjne)

    this.#widzowie = WIDZOWIE.map((w, i) => {
      const actor = new Actor(w.look, i * 13 + 5)
      actor.yaw = w.yaw
      actor.jump(3 + i * 1.7)
      return {actor, doing: {x: w.x, y: 0.02, z: w.z, yaw: w.yaw, speed: 0, ...(w.wait && {wait: w.wait, track: 0.6})}}
    })
    this.#krowa = bryla(propShape('krowa', 1))
    scene.add(this.#krowa)

    this.#chmury = Array.from({length: 13}, (_, i) => {
      const m = new Mesh(chmura(i).build(), WORLD)
      m.position.set(((i * 11.7) % 78) - 39, 9.5 + (i % 5) * 3.2, -34 - (i % 3) * 9)
      m.scale.setScalar(1.5 + (i % 4) * 0.7)
      scene.add(m)
      return m
    })
  }

  #zloz(gdzie: Scene | Group, co: (b: Batch) => void, cien = true): void {
    const b = new Batch()
    co(b)
    sklej(gdzie as Scene, b, cien)
    if (gdzie !== this.scene) this.scene.add(gdzie)
  }

  #wioska(b: Batch): void {
    const put = (shape: Shape, x: number, z: number, turn = 0, scale = 1): void => b.add(shape, x, wysokosc(x, z), z, turn, scale)
    const domy = ['dom', 'dom', 'sklepik', 'dom', 'dom', 'lodziarnia', 'dom', 'dom', 'dom', 'sklepik', 'dom', 'dom', 'dom', 'dom', 'lodziarnia'] as const
    domy.forEach((id, i) => {
      const strona = i % 2 ? 1 : -1
      const z = -2.7 - floor(i / 2) * 1.32 - (i % 2) * 0.3
      put(buildingShape(id, i * 7 + 2), strona * (1.12 + los(i, 4) * 0.25), z, strona > 0 ? -PI / 2 : PI / 2)
    })
    put(crossingHut(1), -1.72, -1.15)
    put(buildingShape('kosciol', 3), 2.7, -9.6, -0.5)
    put(buildingShape('wiatrak', 1), 13.4, -8.6, -0.7, 1.5)
    put(buildingShape('goralski', 2), 4.9, -12.6, -0.3)
    put(buildingShape('chalupa', 1), 2.35, -4.6, -0.3)
    put(buildingShape('dom', 9), 11.2, -4.2, -0.9)
    put(propShape('latarnia', 1), 0.62, -1.75)
    put(propShape('latarnia', 1), -0.62, -4.6)
    put(propShape('bocian', 0), 9.4, -6.4, 2.6)
    put(propShape('krowa', 1), 9.4, -2.6, 2.4)
    put(propShape('krowa', 2), 8.3, -1.9, 0.7)
    put(propShape('stog', 0), 7.6, -0.9)
    put(propShape('stog', 1), 9.9, -1.4)
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 5; j++) {
        const [x, z] = [2.9 + i, 1.8 + j]
        if (odToru(x, z) >= 1.25) put(cropShape('rzepak', i * 5 + j), x, z)
      }
    const drzewa: TreeKind[] = ['lipa', 'dab', 'brzoza', 'jablon', 'topola', 'wierzba', 'swierk', 'wisnia']
    for (let i = 0; i < 200; i++) {
      const [x, z] = [(i % 2 ? 1 : -1) * (1.9 + los(i, 71) ** 1.35 * 34), 1 - los(i, 72) * 17]
      if (odToru(x, z) < 1.5 || (abs(x) < 2 && z > -12) || (z > -1.6 && x > -4 && x < 9)) continue
      if (szum(x * 0.21, z * 0.21) < 0.02) continue
      put(treeShape(drzewa[floor(los(i, 73) * drzewa.length)]!, i), x, z, los(i, 74) * 6, 0.85 + los(i, 75) * 0.4)
    }
    put(treeShape('lipa', 4), 7.9, -4.6, 1, 1.15)
    put(treeShape('dab', 3), 3.1, -6.6, 1, 0.9)
    put(treeShape('brzoza', 2), -2.75, -2.2, 0, 1)
  }

  /** To, co jest zawsze, nawet zanim ktokolwiek coś zbuduje */
  #okolica(b: Batch): void {
    const put = (shape: Shape, x: number, z: number, turn = 0, scale = 1): void => b.add(shape, x, wysokosc(x, z), z, turn, scale)
    const lasy: TreeKind[] = ['swierk', 'sosna', 'swierk', 'dab']
    for (let i = 0; i < 260; i++) {
      const [x, z] = [(i % 2 ? 1 : -1) * (2.4 + los(i, 81) ** 1.2 * 40), -19 - los(i, 82) * 26]
      if (odToru(x, z) < 1.6) continue
      put(treeShape(lasy[i % 4]!, i), x, z, los(i, 84) * 6, 0.9 + los(i, 85) * 0.5)
    }
    // Trawa i zielsko przy samej kamerze: z niska robią pierwszy plan
    for (let i = 0; i < 150; i++) {
      const x = (i % 2 ? 1 : -1) * (0.74 + los(i, 31) * 4.2)
      const z = 0.75 + los(i, 32) * 4.6
      if (odToru(x, z) < 0.7 || (abs(x) < 1.7 && z < 1.6)) continue
      const rodzaj = i % 9 === 0 ? 'krzak' : i % 7 === 0 ? 'kwitnacy' : null
      if (rodzaj) put(treeShape(rodzaj, i), x, z, i, 0.24 + los(i, 33) * 0.2)
      else put(weeds(i % WEEDS), x, z, i, 1.1 + los(i, 34) * 0.9)
    }
  }

  // --- Miasto, które wyrasta za plecami ---

  #zbudujMiasto(): Rosnie[] {
    const out: Rosnie[] = []
    const staw = (id: string, seed: number, x: number, z: number, turn: number, od: number, dokad = 2, skala = 1): void => {
      const mesh = bryla(buildingShape(id, seed))
      mesh.position.set(x, max(0, wysokosc(x, z)) * 0.6, z)
      mesh.rotation.y = turn
      mesh.visible = false
      this.scene.add(mesh)
      out.push({mesh, od, dokad, skala})
    }
    const z = <T>(lista: readonly T[], n: number): T => lista[floor(n * lista.length) % lista.length]!
    const WIES = ['dom', 'chalupa', 'holenderski', 'papowka', 'dom', 'goralski', 'blaszak', 'szopadeski'] as const
    const RYNEK = ['kamienica', 'kamlodzka', 'kamwarszawska', 'kamzakopianska', 'plomba', 'cukiernia', 'poczta', 'pizzeria', 'fryzjer', 'familok'] as const
    const DUZE = ['drapacz', 'szklanka', 'neonowiec', 'olowek', 'kapsulowiec', 'talerzowiec', 'ksiazkowiec', 'punktowiec', 'loftowiec'] as const
    const OLBRZYMY = ['schodkowy', 'krzywypion', 'klin', 'dziurawiec', 'pionowylas', 'korkociag', 'ladowisko', 'zagiel', 'krysztal', 'rakieta', 'falujacy', 'serowiec', 'pagodowiec'] as const
    for (const strona of [-1, 1]) {
      const front = strona > 0 ? -PI / 2 : PI / 2
      for (let i = 0; i < 13; i++) {
        const n = i * 2 + (strona > 0 ? 1 : 0)
        const x = strona * 1.12
        const gl = -2 - i * 1.02
        const miastoOd = 0.4 + i * 0.014 + los(n, 2) * 0.02
        if (i < 8) staw(z(WIES, los(n, 1)), n * 7 + 2, x, gl, front, 0.1 + i * 0.028 + los(n, 3) * 0.015, miastoOd)
        staw(z(RYNEK, los(n, 4)), n + 3, x, gl, front, miastoOd + 0.006)
        // Drugi szereg wystaje ponad pierwszy, a za nim już tylko szkło
        if (i % 2 === 0) {
          staw(z(['blok', 'kino', 'blok', 'ratusz', 'blok'], los(n, 5)), n, strona * 2.9, gl - 0.5, front, 0.52 + i * 0.012, 0.7 + i * 0.008)
          staw(z(DUZE, los(n, 6)), n, strona * 2.9, gl - 0.5, front, 0.706 + i * 0.008, 2, 1.05)
          staw(z(OLBRZYMY, los(n, 7)), n + 1, strona * (5 + los(n, 8) * 1.2), gl - 1.5, front, 0.74 + i * 0.01)
        }
      }
      for (let i = 0; i < 6; i++) staw(z(OLBRZYMY, los(i, strona + 9)), i, strona * (2.6 + i * 2.4), -17 - (i % 3) * 2.4, 0, 0.8 + i * 0.012, 2, 1.15)
    }
    staw('ajfel', 1, 0, -21, 0, 0.86, 2, 1.1)
    return out
  }

  // --- Jedna klatka ---

  ustaw(st: Stan, t: number, dt: number): readonly Lamp[] {
    const {puffs} = this
    const swiatla: Lamp[] = []
    const stawia = (g: Group, k: number, dol: number): void => {
      g.visible = k > 0
      g.position.y = (1 - sprezyna(k)) * dol
    }
    stawia(this.#tor, st.tor, -0.45)
    stawia(this.#ulica, st.ulica, -0.12)
    stawia(this.#przejazd, st.przejazd, 2.6)
    this.#wies.visible = st.wies > 0 && st.miasto === null
    this.#wies.scale.setScalar(max(0.001, sprezyna(st.wies)))

    if (st.miasto !== null) {
      this.#miasto ??= this.#zbudujMiasto()
      for (const b of this.#miasto) {
        const k = sprezyna((st.miasto - b.od) / 0.045) * (1 - gladko(0, 0.02, st.miasto - b.dokad))
        b.mesh.visible = k > 0.01
        b.mesh.scale.set(b.skala * (0.55 + 0.45 * k), b.skala * k, b.skala * (0.55 + 0.45 * k))
        if (dt && k > 0.02 && st.miasto - b.od < 0.02 && Math.random() < 0.5) {
          const {x, z} = b.mesh.position
          puffs.add(x + (Math.random() - 0.5), 0.1, z + (Math.random() - 0.5), {color: '#d9cfbd', size: 0.2, grow: 2.6, life: 0.7, vy: 0.7})
        }
      }
      if (st.miasto > 0.4)
        for (let i = 0; i < 8; i++) swiatla.push({x: i % 2 ? 0.6 : -0.6, z: -1.6 - i * 1.6, r: 3.4, color: '#ffc877', power: 1.6})
    } else if (this.#miasto) for (const b of this.#miasto) b.mesh.visible = false

    // Pociąg
    this.#fleet.begin()
    if (st.pociag) {
      const {sklad, s, tempo} = st.pociag
      let p = this.#pociagi.get(sklad)
      if (!p) this.#pociagi.set(sklad, (p = new Pociag(SKLADY[sklad], this.#pociagi.size + 3)))
      p.rysuj(this.#fleet, this.#trasa, s, {czas: t})
      if (dt) p.dymi(puffs, dt, tempo)
      swiatla.push(p.reflektor())
    }
    this.#fleet.end()

    // Szlabany, światła, dzwony
    const zlamany = st.trzask >= 0
    if (dt && zlamany && this.#dawniej < 0) this.#wybuch(st.odlamki)
    this.#dawniej = st.trzask
    this.#ramiona.forEach((r, i) => {
      const lezy = st.szlaban[i]!
      const pekl = zlamany && i === 0
      r.cale.visible = !pekl
      r.zlamane.visible = pekl
      const drzy = lezy > 0.98 ? sin(t * 11 + i) * 0.004 : 0
      const kiwa = pekl ? sin(st.trzask * 16) * 0.22 * Math.exp(-st.trzask * 2.6) : 0
      r.os.rotation.set(0, r.kat, (1 - lezy) * 1.42 + drzy + kiwa, 'YZX')
    })
    const zamkniete = max(...st.szlaban) > 0.02
    const miga = floor(t * 2.1) & 1
    this.#lampy.forEach((m, i) => (m.visible = zamkniete && miga === i))
    this.#dzwony.forEach((m, i) => (m.rotation.z = zamkniete ? sin(t * 19 + i) * 0.32 : 0))
    if (zamkniete && st.przejazd > 0.5) swiatla.push({x: miga ? 0.6 : 0.45, z: 0.6, r: 1.1, color: '#ff3a28', power: 1.2})
    this.#odlamki.forEach(({m, vx, vy, vz, spin}, i) => {
      const c = st.trzask - 0.01
      m.visible = c > 0 && c < 7
      if (!m.visible) return
      const [ox, oz] = st.odlamki
      const doZiemi = (vy + Math.sqrt(vy * vy + 2 * 6.2 * 0.26)) / 6.2
      const k = min(c, doZiemi)
      m.position.set((vx > 0 ? 0.12 : -0.3) + i * 0.03 + (vx + ox) * k, max(0.045, 0.3 + vy * k - 3.1 * k * k), 0.46 + vz * oz * k)
      m.rotation.set(k * spin * 0.6, k * spin, k * spin * 1.3)
    })

    this.#cast.begin()
    this.#jedzie(st, t, dt, swiatla)
    this.#stoiKorek(st, t)

    // Krowa kołysze się, gdy idzie, bo nóg nie ma osobno
    rozjasnij(this.#krowa, st.krowa ? 1 : 0)
    if (st.krowa) {
      const {x, z, kat, krok = 0, glowa = 0} = st.krowa
      const f = t * 7.5
      this.#krowa.position.set(x, max(0, wysokosc(x, z)) + 0.03 + abs(sin(f)) * 0.022 * krok + (abs(z) < 0.36 ? 0.07 : 0), z)
      this.#krowa.rotation.set(sin(f) * 0.05 * krok, kat + sin(t * 0.9) * 0.03, cos(f) * 0.04 * krok + glowa, 'YXZ')
    }

    // Widownia
    this.#widzowie.forEach(({actor, doing}, i) => {
      if (i >= st.widzow) return
      for (const g of st.gesty)
        if (g.kto === i && t >= g.od && t - dt < g.od) {
          if (g.co === 'krzyk') actor.shout()
          else actor.gesture(g.co)
        }
      actor.update(dt, doing)
      actor.draw(this.#cast, doing)
    })
    this.#cast.end(dt)

    // Dymki
    for (const s of this.#dymki.values()) s.visible = false
    for (const d of st.dymki) {
      if (d.k <= 0) continue
      let s = this.#dymki.get(d.tekst)
      if (!s) {
        this.#dymki.set(d.tekst, (s = dymek(d.tekst)))
        this.scene.add(s)
      }
      const h = (d.tall ?? 0.17) * max(0.01, sprezyna(d.k))
      s.visible = true
      s.position.set(d.x, d.y, d.z)
      s.scale.set(h * (s.userData.ratio as number), h, 1)
    }

    for (const [x, z] of [
      [0.62, -1.75],
      [-0.62, -4.6],
      [0.62, -7.2]
    ] as const)
      swiatla.push({x, z, r: 3.2, color: '#ffd590', power: 1.7})
    this.#chmury.forEach((m, i) => (m.position.x = ((((i * 11.7 + t * (0.1 + (i % 3) * 0.05)) % 78) + 78) % 78) - 39))
    puffs.update(dt)
    return swiatla
  }

  #wybuch([ox, oz]: Stan['odlamki']): void {
    const {puffs} = this
    puffs.burst(0, 0.32, 0.45, 46, 1.9, [MALUCH, '#f7f5ee', '#d5a765', '#e6c48c'], {kind: 'lisc', size: 0.05, vy: 1.9, vx: ox, vz: 1.2 * oz, fall: 3.6, life: 1.3})
    for (const x of [-0.42, 0.36]) puffs.burst(x, 0.07, 0.5, 5, 0.5, ['#e9dfd0', '#d9cbb4'], {size: 0.028, grow: 2, life: 0.55, vy: 0.35, vx: Math.sign(x) * 0.5, vz: 0.3 * oz})
  }

  #jedzie(st: Stan, t: number, dt: number, swiatla: Lamp[]): void {
    const a = st.auto
    this.#auto.mesh.visible = a !== null && (a.skala ?? 1) > 0.01
    if (!a) return
    const {x = -0.02, z, y = 0, kat = -PI / 2, trzesie = 0, nurek = 0, przechyl = 0, awaryjne = false, skala = 1} = a
    const plyta = z > -0.42 && z < 0.42 ? 0.045 * (1 - (z / 0.42) ** 4) : 0
    const drga = trzesie * sin(t * 47) * 0.005
    const gora = 0.035 + plyta + y
    this.#auto.ustaw(x, gora, z, kat, z, nurek, drga + przechyl)
    this.#auto.mesh.scale.setScalar(skala)
    const blysk = awaryjne && (t * 1.5) % 1 < 0.5
    this.#awaryjne.visible = blysk
    if (blysk) swiatla.push({x, z, r: 0.9, color: '#ffa22e', power: 0.9})

    if (st.trzask >= 0 && st.trzask < 1.3 && dt)
      puffs2(this.puffs, x, z)

    const m = st.zenek
    const doing: Doing = {x, y: gora + (this.#dach - 0.175) * skala, z, speed: 0, scale: 0.98 * skala, ...(m.telefon && {wait: 'telefon' as const})}
    this.#zenek.yaw = kat + PI / 2
    this.#zenek.freeze(p => {
      const {mina, sila = 1, glowa = [0, 0, 0], oczy = [0, 0], macha = 0, telefon = false, gada = 0, mruga = 0} = m
      const oddech = sin(t * 2.4)
      p.size(B.CHEST, 1 + oddech * 0.012, 1 + oddech * 0.02, 1 + oddech * 0.02)
      p.turn(B.HEAD, glowa[0] + sin(t * 1.7) * 0.015 + drga * 6, glowa[1], glowa[2] ?? 0)
      p.turn(B.CHEST, 0, glowa[1] * 0.2, 0)
      for (const s of [1, -1] as const) {
        const f = t * 9 + (s > 0 ? 0 : 1.4)
        // Machanie idzie do góry, a w spoczynku łapy leżą na krawędzi dachu
        p.arm(s, 0.9 * (1 - macha) + 0.35 * macha, 0.35 + macha * (1.9 + sin(f) * 0.45), 0.5 * (1 - macha), macha * 0.4, 0.25 * (1 - macha))
      }
      if (telefon) p.arm(-1, 0.55, 1.05, 0, 2.05).add(B.HEAD, 0, 0, -0.14)
      // Białko jest pochylone na bok głowy, więc źrenica, która jedzie w bok, musi się też wysunąć, bo inaczej w nim tonie
      p.shift(B.PUPILS, oczy[0] * 0.62, oczy[1] * 0.8, abs(oczy[0]) * 0.45)
      mood(p, mina, sila)
      // Mina szoku zmniejsza źrenice razem z ich rozstawem i z bliska robi zeza
      if (mina === 'szok') p.size(B.PUPILS, 1 - 0.06 * sila, 1 - 0.3 * sila, 1)
      if (gada) talk(p, t, gada)
      if (mruga > 0) {
        const i = B.EYES * 9 + 7
        p.v[i]! *= 1 - min(1, mruga) * 0.95
      }
    })
    if (skala > 0.3) this.#zenek.draw(this.#cast, doing)
  }

  #stoiKorek(st: Stan, t: number): void {
    if (st.korek && !this.#korek.length)
      this.#korek = KOREK.map(([id, kolor, look], i) => ({auto: new Auto(this.scene, id, kolor), kto: new Actor(look, i * 7 + 2)}))
    this.#korek.forEach(({auto, kto}, i) => {
      const jest = i < st.korek
      auto.mesh.visible = jest
      if (!jest) return
      const [id] = KOREK[i]!
      const skacze = st.trabi[i] ?? 0
      const x = -0.15 + (los(i, 6) - 0.5) * 0.05
      const z = MIEJSCA[i]!
      const hop = abs(sin(t * 21)) * 0.035 * skacze
      auto.ustaw(x, 0.035 + hop, z, -PI / 2, 0, sin(t * 21) * 0.04 * skacze, sin(t * 43 + i) * 0.004)
      const dach = DACHY.get(id) ?? wymierzDach(id, KOREK[i]![1])
      kto.yaw = 0
      const zly = skacze > 0.1
      kto.freeze(p => {
        p.turn(B.HEAD, sin(t * 1.3 + i) * 0.05, sin(t * 0.8 + i * 2) * 0.5 * (zly ? 0.2 : 1), zly ? sin(t * 14) * 0.08 : 0)
        for (const s of [1, -1] as const) p.arm(s, zly ? 0.4 : 0.9, zly ? 1.9 + sin(t * 13 + s) * 0.5 : 0.35, 0.4, zly ? 0.5 : 0)
        mood(p, zly ? 'zlosc' : i % 3 ? 'luz' : 'smutek', 1)
        if (zly) talk(p, t + i, 1)
      })
      kto.draw(this.#cast, {x, y: 0.035 + hop + dach - 0.175, z: z + (id === 'ogorek' ? 0.32 : 0), speed: 0, scale: 0.94})
    })
  }

  /** Od nowa, zanim ruszy następne ujęcie */
  czysc(): void {
    for (let i = 0; i < 200; i++) this.puffs.update(1)
    this.#dawniej = -1
    this.#widzowie.forEach(({actor}, i) => {
      actor.calm()
      actor.yaw = WIDZOWIE[i]!.yaw
      actor.jump(3 + i * 1.7)
    })
  }
}

const puffs2 = (puffs: Puffs, x: number, z: number): void => {
  if (Math.random() < 0.55)
    puffs.add(x + (Math.random() - 0.5) * 0.24, 0.07, z - 0.24, {color: '#d9d0c2', size: 0.04, grow: 2.2, life: 0.5, vy: 0.22, vz: -0.4})
}

const DACHY = new Map<string, number>()
function wymierzDach(id: string, kolor: string): number {
  const {roof} = pomierz(autoModel(id, kolor, false))
  DACHY.set(id, roof)
  return roof
}

/** Światła awaryjne w rogach auta i wysokość dachu tam, gdzie wystaje kierowca */
function pomierz(car: Shape): {lights: Shape; roof: number} {
  const g = car.build()
  g.computeBoundingBox()
  const {min: a, max: b} = g.boundingBox!
  let roof = 0.15
  for (let i = 0; i < car.position.length; i += 3)
    if (abs(car.position[i]!) < 0.08 && abs(car.position[i + 2]!) < 0.08) roof = max(roof, car.position[i + 1]!)
  const lights = new Shape().look({neon: 1, season: 'czysty'})
  for (const x of [a.x + 0.012, b.x - 0.012]) for (const z of [a.z * 0.8, b.z * 0.8]) lights.box(x, 0.1, z, 0.03, 0.026, 0.034, '#ffa22e', {bottom: true})
  return {lights, roof}
}
