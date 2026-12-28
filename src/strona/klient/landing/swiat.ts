import {BufferAttribute, type BufferGeometry, Group, InstancedMesh, Matrix4, Mesh, type Object3D, Quaternion, Scene, Vector3} from 'three'
import {statekType} from '../../../shared/catalog/statki.ts'
import {sequence} from '../../../shared/random.ts'
import {typWezla} from '../../../shared/wezly.ts'
import {DEFAULT_HUMAN, type HumanLook} from '../../../shared/ludzie.ts'
import {Batch} from '../../../client/render/batch.ts'
import {Actor, type Doing} from '../../../client/render/chars/actor.ts'
import {Cast} from '../../../client/render/chars/cast.ts'
import {Shape, WORLD} from '../../../client/render/kit.ts'
import type {Lamp} from '../../../client/render/lamps.ts'
import {
  barrierArm,
  BARRIER_HEIGHT,
  BARRIERS,
  buildingShape,
  carShape,
  CROSSING_LIGHTS,
  crossingShape,
  propShape,
  stationShape,
  type TreeKind,
  treeShape
} from '../../../client/render/models/index.ts'
import {write} from '../../../client/render/models/napisy.ts'
import {weeds, WEEDS} from '../../../client/render/models/rails.ts'
import {stick} from '../../../client/render/models/tools.ts'
import {bell, BELLS, debris, driver, paw} from '../../../client/render/models/track.ts'
import {Puffs} from '../../../client/render/puffs.ts'
import {sledge, SZNUREK} from '../../../client/render/sanki.ts'
import {Sky} from '../../../client/render/sky.ts'
import {statekParts, statekSeats, statekShape} from '../../../client/render/statki/index.ts'
import {ZANURZENIE} from '../../../client/render/torowisko.ts'
import {Fleet} from '../../../client/render/vehicles/fleet.ts'
import {WATER_LEVEL, WATER_MATERIAL} from '../../../client/render/water.ts'
import {Swarm} from '../../../client/render/weather.ts'
import {OBIEG, rondo, type Trasa, wezel} from './drogi.ts'
import {Auto, bryla, chmura, droga, gladko, grunt, LAKA, linia, los, mix, Pociag, sprezyna, szum, tor, trasa} from './klocki.ts'
import type {Pogoda, Swiatlo} from './opowiesc.ts'
import type {Stan} from './rezyser.ts'
import {stroj} from './stroje.ts'

const {sin, cos, abs, max, min, PI, hypot, floor} = Math

/** Tu stoi bohater opowieści, tu jego dach nad głową, a tu rondo wujka */
export const POSTAC = {x: 1.25, z: 1.55} as const
const DOM = {x: 2.6, z: 1.15} as const
/** Od wsi stoi już przy tablicy ze swoją nazwą */
const PRZY_TABLICY = {x: 1.82, z: 2.36} as const
const RONDO = {x: 0, z: 5, tor: typWezla('rondo')!.rondo!.r[0]} as const
/** Do tego miejsca od środka ronda ulicę rysuje warstwa ulic z gry */
const PRZY_RONDZIE = 2.5
/** Chwila po końcu opowieści, w której stoi ostatnia scena */
export const FINAL = 8.6
const RODZAJE_AUT = 8
/** Węzeł leży na północ od miasta, a ulica z przejazdu dochodzi do niego jako jego południowy wylot */
export const WEZEL = {z: -46, naPoludnie: 21, reszta: 22} as const
/** Wieża staje okrakiem nad torem, bo na dole było już zajęte */
const WIEZA = {x: 10, z: 0} as const
const MIASTO = 27
/** Nabrzeże jest proste, a dalej na boki zaczyna się plaża */
const BRZEG = 13.8
const NABRZEZE = 17

const brzeg = (x: number): number => BRZEG + gladko(NABRZEZE + 1, 44, abs(x)) * (4 + szum(x * 0.05, 3) * 9)
const wysokosc = (x: number, z: number): number => {
  const d = hypot(x, z)
  const wGlab = gladko(12, -6, z)
  const pagorki = gladko(MIASTO + 3, 46, d) * (0.9 + szum(x * 0.05, z * 0.05) * 3.4) * gladko(1.4, 9, abs(z)) * wGlab
  const gory = gladko(50, 108, d) * (9 + szum(x * 0.035 + 7, z * 0.035) * 16) * wGlab
  const odWezla = z - WEZEL.z
  const zaWezlem = hypot(x, odWezla)
  const podDrogami = min(gladko(15, 25, zaWezlem), gladko(1.6, 8, abs(odWezla)), gladko(1.6, 8, abs(x)))
  const rowno = z < -24 ? max(podDrogami, gladko(33, 44, zaWezlem)) : 1
  const lad = max(-0.02, pagorki * rowno) + max(0, gory * rowno)
  const morze = gladko(0, mix(0.5, 7, gladko(NABRZEZE, 26, abs(x))), z - brzeg(x))
  return mix(lad, -1.7, morze)
}

const WIES = ['dom', 'chalupa', 'holenderski', 'dom', 'goralski', 'dom', 'blaszak', 'szopadeski', 'dom', 'przyczepa'] as const
const RYNEK = [
  'kamienica',
  'kamlodzka',
  'kamwarszawska',
  'kamienica',
  'kamzakopianska',
  'plomba',
  'sklepik',
  'cukiernia',
  'poczta',
  'pizzeria',
  'fryzjer',
  'familok'
] as const
const DUZE = ['blok', 'ratusz', 'kosciol', 'kino', 'park', 'blok', 'targ', 'teatr', 'domkultury', 'blok'] as const
const NISKIE = ['park', 'targ', 'park'] as const
const WYSOKIE = [
  'drapacz',
  'szklanka',
  'neonowiec',
  'olowek',
  'kapsulowiec',
  'talerzowiec',
  'ksiazkowiec',
  'punktowiec',
  'loftowiec'
] as const
const OLBRZYMY = [
  'schodkowy',
  'krzywypion',
  'klin',
  'dziurawiec',
  'pionowylas',
  'korkociag',
  'ladowisko',
  'zagiel',
  'krysztal',
  'artdeco',
  'rakieta',
  'falujacy',
  'serowiec',
  'pagodowiec'
] as const
const AUTA = [
  ['maluch', '#d8322a'],
  ['kaczka', '#e9d08a'],
  ['garbus', '#5fb0c4'],
  ['ogorek', '#c8452f'],
  ['radiowoz', '#e8ecf0']
] as const

const z = <T>(lista: readonly T[], los: number): T => lista[floor(los * lista.length) % lista.length]!

/** Coś, co rośnie i znika w podanym miejscu opowieści */
interface Rzecz {
  mesh: Mesh
  od: number
  dokad: number
  skala: number
  stoi: boolean
}
/** Tyle opowieści trwa wyrastanie jednego domu */
const ROSNIE = 0.16

export interface Swiat {
  readonly scene: Scene
  readonly dalej: Iterator<void, void>
  doKad(): number
  /** Ustawia cały świat na miejsce `u` opowieści i zwraca lampy */
  ustaw(s: Stan, u: number, miejsce: number): readonly Lamp[]
  /** Jak bardzo działa teraz każda pogoda, 0-1 */
  readonly pogoda: Readonly<Record<Pogoda, number>>
  /** Długość wybranego statku, wygładzona: od niej zależy, jak daleko stoi kamera */
  readonly statek: {dlugosc: number}
  /** Bok wybranego węzła w polach i jego środek na osi x, wygładzone tak samo */
  readonly wezel: {bok: number; srodek: number; noc: number}
}

/** Zielona tablica przy wjeździe: nazwę wpisuje gość */
export function tablica(nazwa: string): Shape {
  const s = new Shape().look({season: 'odsniezany'})
  for (const x of [-0.42, 0.42]) stick(s, [x, 0, 0], [x, 0.9, 0], 0.018, '#8d949f')
  s.bevel(0, 0.46, 0, 1.2, 0.46, 0.03, '#fbf8ee', {r: 0.014, bottom: true})
  const f = 0.0162
  s.quad([-0.575, 0.58, f], [0.575, 0.58, f], [0.575, 0.895, f], [-0.575, 0.895, f], '#1c7f55')
  s.quad([-0.575, 0.485, f], [0.575, 0.485, f], [0.575, 0.565, f], [-0.575, 0.565, f], '#ffc83d')
  s.as({neon: 0.25}, q => write(q, 0, 0, 0.737, f, nazwa.toUpperCase(), 0.17, '#fbf8ee', {fit: 1.06, bold: 1.2}))
  s.as({neon: 0.2}, q => write(q, 0, 0, 0.525, f, 'SZLABAN CZYNNY CAŁĄ DOBĘ', 0.05, '#1b2338', {fit: 1, bold: 1.2}))
  for (let i = 0; i < 11; i++) s.ico(-0.5 + i * 0.1, 0.02, 0.12, 0.045, i % 2 ? '#f7f5ee' : '#d8d2c4', {seed: i, squash: 0.8})
  for (let i = 0; i < 10; i++) {
    const x = -0.45 + i * 0.1
    s.look({season: 'trawa', sway: 0.15}).ico(x, 0.05, 0.05, 0.055, '#5f8f42', {seed: i, squash: 0.9})
    s.look({season: 'czysty', sway: 0.15}).ico(x, 0.105, 0.055, 0.027, ['#e8508a', '#f6c915', '#fbf8ee'][i % 3]!, {seed: i})
    s.look({season: 'odsniezany', sway: 0})
  }
  return s.look()
}

/** Tabliczka z pierwszej sceny */
function zapowiedz(): Shape {
  const s = new Shape()
  for (const x of [-0.2, 0.2]) s.box(x, 0, 0, 0.035, 0.42, 0.035, '#8a5f35')
  s.bevel(0, 0.24, 0.02, 0.6, 0.3, 0.03, '#ffc83d', {r: 0.012, bottom: true})
  write(s, 0, 0, 0.45, 0.036, 'TOR BĘDZIE', 0.075, '#1b2338', {bold: 1.3, fit: 0.52})
  write(s, 0, 0, 0.33, 0.036, 'WE WTOREK', 0.075, '#b13425', {bold: 1.3, fit: 0.52})
  return s
}

function gora(): Shape {
  const s = new Shape().look({season: 'czysty', gloss: 0.7})
  const lod = ['#e4f5fb', '#c6e6f3', '#f4fcff', '#a9d6e9']
  s.ico(0, 0.1, 0, 0.8, lod, {jag: 0.3, seed: 21, detail: 1})
  s.ico(0.28, 0.45, -0.16, 0.52, lod, {jag: 0.34, seed: 25, detail: 1})
  s.ico(-0.42, 0.2, 0.3, 0.4, lod, {jag: 0.3, seed: 29})
  return s.ico(0.34, 0.95, -0.14, 0.3, lod, {jag: 0.4, seed: 33})
}

/** Tafla morza aż po horyzont: ta sama woda, co w grze */
function morze(): Mesh {
  const os = (od: number, dokad: number, srodek: number, oczko: number, rozrzut: number): number[] => {
    const out = [srodek]
    for (let v = srodek, k = oczko; v < dokad; k = oczko * (1 + (v - srodek) * rozrzut)) out.push((v += k))
    for (let v = srodek, k = oczko; v > od; k = oczko * (1 + (srodek - v) * rozrzut)) out.push((v -= k))
    return out.sort((a, b) => a - b)
  }
  const [xs, zs] = [os(-190, 190, 0, 0.55, 0.045), os(BRZEG + 0.3, 190, BRZEG + 0.4, 0.42, 0.045)]
  const [miejsce, glebia]: [number[], number[]] = [[], []]
  const punkt = (i: number, j: number): void => {
    const [x, zz] = [xs[i]!, zs[j]!]
    miejsce.push(x, 0, zz)
    glebia.push(WATER_LEVEL - wysokosc(x, zz))
  }
  for (let j = 1; j < zs.length; j++)
    for (let i = 1; i < xs.length; i++) {
      if (max(wysokosc(xs[i]!, zs[j]!), wysokosc(xs[i - 1]!, zs[j - 1]!)) > 1) continue
      for (const [a, b] of (i + j) % 2
        ? [
            [i - 1, j - 1],
            [i - 1, j],
            [i, j],
            [i - 1, j - 1],
            [i, j],
            [i, j - 1]
          ]
        : [
            [i - 1, j - 1],
            [i - 1, j],
            [i, j - 1],
            [i, j - 1],
            [i - 1, j],
            [i, j]
          ])
        punkt(a!, b!)
    }
  const n = glebia.length
  const g = new Mesh().geometry as BufferGeometry
  g.setAttribute('position', new BufferAttribute(new Float32Array(miejsce), 3))
  g.setAttribute('depth', new BufferAttribute(new Float32Array(glebia), 1))
  g.setAttribute('flow', new BufferAttribute(new Float32Array(n * 3), 3))
  g.setAttribute('chill', new BufferAttribute(new Float32Array(n).fill(-1), 1))
  const mesh = new Mesh(g, WATER_MATERIAL)
  mesh.position.y = WATER_LEVEL
  mesh.renderOrder = 1
  mesh.frustumCulled = false
  return mesh
}

let gotowy: Swiat | null = null

/** Świat opowieści i finału jest jeden, więc ostatnia scena niczego nie buduje drugi raz */
export function* swiat(pion: boolean): Generator<void, Swiat> {
  if (gotowy) return gotowy
  const scene = new Scene()
  new Sky(scene)
  const fleet = new Fleet(scene)
  const puffs = new Puffs(scene)
  const cast = new Cast(scene)

  scene.add(
    bryla(
      grunt(
        wysokosc,
        [-150, 150],
        [-150, 44],
        [1, 1],
        (_x, zz, h) =>
          zz > BRZEG - 3 && h < -0.035
            ? {trawa: h < -0.7 ? ['#a98f62', '#b59a6b'] : ['#ecd9a8', '#e3ce98', '#f1dfb2'], season: 'czysty'}
            : {...LAKA, skala: ['#8f8a86', '#9b958f', '#837e7c'], szczyt: ['#f4f8fc', '#e6eef6'], progi: [8.5, 15]},
        0.85
      ),
      false
    )
  )
  yield

  const rzeczy: Rzecz[] = []
  const zlecenia: {od: number; zrob: () => void}[] = []
  const geometrie = new Map<Shape, BufferGeometry>()
  const zbuduj = (s: Shape): BufferGeometry => {
    let g = geometrie.get(s)
    if (!g) geometrie.set(s, (g = s.build()))
    return g
  }
  const staw = (shape: () => Shape, x: number, zz: number, turn: number, od: number, dokad = 99, skala = 1): void => {
    const zrob = (): void => {
      const mesh = new Mesh(zbuduj(shape()), WORLD)
      mesh.castShadow = mesh.receiveShadow = true
      mesh.position.set(x, zz > BRZEG ? 0 : wysokosc(x, zz), zz)
      mesh.rotation.y = turn
      mesh.visible = false
      scene.add(mesh)
      rzeczy.push({mesh, od, dokad, skala, stoi: false})
    }
    zlecenia.push({od, zrob})
  }
  const dom = (
    id: string,
    seed: number,
    ...reszta: [x: number, z: number, turn: number, od: number, dokad?: number, skala?: number]
  ): void => staw(() => buildingShape(id, seed), ...reszta)

  // --- Łąka: szlaban już stoi ---

  staw(zapowiedz, 1.12, -0.42, 0.42, -1, 0.74, 1.05)
  dom('jaskinia', 1, DOM.x, DOM.z, -0.5, -1, 2.86, 1.35)
  dom('papowka', 1, DOM.x, DOM.z, -0.42, 2.9, 99, 1.15)
  staw(() => propShape('krowa', 1), -2.6, -1.7, 0.5, -1, 3.05)
  staw(() => propShape('krowa', 2), 5.4, -2.6, 2.6, -1, 3.1)
  staw(() => propShape('bocian', 0), -4.4, -3.4, 0.4, -1, 3.2)
  staw(() => propShape('stog', 0), 6.8, -4.6, 0, -1, 3.1)
  staw(() => propShape('stog', 1), -6.2, -5.4, 0, -1, 3.1)
  staw(() => propShape('koza', 0), 3.3, 2.75, -0.9, 3.02)
  staw(() => propShape('ule', 0), 3.7, 1.2, 0.2, 3.05)
  staw(() => propShape('lawka', 0), 2.75, 2.05, 0.3, 3.0)
  staw(() => propShape('kapliczka', 1), -1.5, 1.7, 0.5, 3.1)

  // --- Przymierzalnia: sklepy wyskakują za plecami ---

  dom('ciucholand', 1, 1.12, -1.32, 0.16, 0.8, 99, 1.1)
  dom('luj-wita', 1, 2.95, -1.85, 0, 0.92, 99, 1)
  dom('sklepik', 3, -1.5, -1.25, 0.2, 0.98, 3.8, 1)

  // --- Wieś, miasto i metropolia na kwartałach 5 x 5 ---

  const zajete = (x: number, zz: number): boolean =>
    (x > -3 && x < 5 && zz > -3 && zz < 5) ||
    // Park przy rondzie zasłaniałby tramwaj i kulig
    (x > 2 && x < 5 && zz > 5) ||
    hypot(x - RONDO.x, zz - RONDO.z) < 2.6 ||
    zz > 7.6 ||
    (x < -8.8 && zz > 5) ||
    (abs(x + 7.5) < 2 && zz > 0 && zz < 2.4)
  const podWieza = (x: number, zz: number): boolean => abs(x - WIEZA.x) < 4.6 && abs(zz - WIEZA.z) < 4.6
  for (let i = -6; i < 6; i++)
    for (let j = -6; j < 3; j++) {
      const [cx, cz] = [2.5 + i * 5, 2.5 + j * 5]
      if (hypot(cx, cz) > MIASTO + 2) continue
      for (let k = 0; k < 4; k++) {
        const [x, zz] = [cx + (k & 1 ? 1.08 : -1.08), cz + (k & 2 ? 1.08 : -1.08)]
        if (zajete(x, zz)) continue
        const r = los(i * 12 + j, k, 5)
        const r2 = los(i * 12 + j, k, 6)
        const d = hypot(x, zz)
        // Front do najbliższej ulicy
        const front = abs(r - 0.5) < 0.25 ? (k & 2 ? 0 : PI) : k & 1 ? PI / 2 : -PI / 2
        const wBok = (o: number, wGlab = 0): [number, number] =>
          front === 0 || front === PI ? [x + o, zz + wGlab * cos(front)] : [x + wGlab * sin(front), zz + o]
        const wies = 2.74 + d * 0.034 + r2 * 0.12
        const miasto = 3.72 + d * 0.026 + r2 * 0.12
        const metropolia = 6.62 + d * 0.012 + r2 * 0.14
        const wieza = podWieza(x, zz)
        const wysoki = d > 6 && (zz < 3 || abs(x) > 9) && r2 < 0.55
        if (d < 10.5)
          for (const [n, o] of (r > 0.35 ? [-0.52, 0.52] : [0]).entries())
            dom(z(WIES, los(i * 7 + k, j, n + 1)), i * 5 + j + n, ...wBok(o), front, wies + n * 0.05, miasto + 0.02)
        if (d < 19) {
          const koniec = wieza ? 6.6 : wysoki ? metropolia + 0.02 : 99
          // Od strony morza domy są niskie, bo inaczej zasłoniłyby resztę
          if (zz > 5 && abs(x) < 9) dom(z(NISKIE, r), i + j + 9, x, zz, front, miasto, koniec)
          else if (r < 0.3) dom(z(DUZE, r2), i + j + 12, x, zz, front, miasto, koniec)
          else
            for (const [n, o] of [-0.5, 0.5].entries())
              dom(z(RYNEK, los(i * 3 + k, j * 5, n + 9)), i * 3 + j + n * 2 + 30, ...wBok(o, 0.45), front, miasto + n * 0.04, koniec)
        }
        if (wieza || !(wysoki || (d >= 19 && d < MIASTO))) continue
        if (wysoki && r > 0.34) dom(z(OLBRZYMY, los(i, j * 3 + k, 8)), i + k + 9, x, zz, front, metropolia)
        else if (wysoki) dom(z(WYSOKIE, los(i, j * 3 + k, 7)), i + k + 9, x, zz, front, metropolia, 99, 1.12)
        else dom(r < 0.6 ? 'blok' : 'plytak', i + k + 9, x, zz, front, metropolia)
      }
    }
  staw(() => stationShape(2, 'rail', 1), -7.5, 0, 0, 3.1, 3.95)
  staw(() => stationShape(4, 'rail', 1), -7.5, 0, 0, 3.97)

  // --- Port ---

  for (const [id, x, zz, turn, od] of [
    ['stocznia', -6.7, 10.5, 0, 5.68],
    ['kapitanat', -2.6, 11.95, 0, 5.74],
    ['smazalnia-ryb', 2.2, 11.95, 0, 5.72],
    ['tawerna', 4.6, 11.95, 0, 5.76],
    ['dworzec-promowy', 8.4, 10.5, 0, 5.7],
    ['terminal-kontenerowy', -13.1, 9.5, 0, 5.8],
    ['latarnia-rozewie', 13, 11.95, 0, 5.82],
    ['molo', 4.4, 16.7, PI, 5.74],
    ['marina-jachtowa', 12, 17.2, PI, 5.84],
    ['falochron', -12.5, 16.7, PI, 5.86]
  ] as const)
    dom(id, 1, x, zz, turn, od)
  dom('ajfel', 1, WIEZA.x, WIEZA.z, 0, 6.68)
  dom('burdz-halina', 1, -31, -34, 0.4, 6.9)

  /** Do tego miejsca opowieści wszystko już stoi */
  let doKad = 0.6
  let ajfel: Rzecz | null = null
  zlecenia.sort((a, b) => a.od - b.od)
  let nast = 0
  for (; nast < zlecenia.length && zlecenia[nast]!.od < 0.7; nast++) {
    zlecenia[nast]!.zrob()
    yield
  }

  // --- Drzewa ustępują miastu od środka ---

  interface Kopia {
    x: number
    z: number
    turn: number
    skala: number
    dokad: number
  }
  const sadzonki = new Map<string, {geometry: BufferGeometry; kopie: Kopia[]}>()
  const posadz = (klucz: string, shape: () => Shape, x: number, zz: number, turn: number, skala: number, dokad: number): void => {
    let s = sadzonki.get(klucz)
    if (!s) sadzonki.set(klucz, (s = {geometry: shape().build(), kopie: []}))
    s.kopie.push({x, z: zz, turn, skala, dokad})
  }
  const gatunki: TreeKind[] = ['lipa', 'dab', 'brzoza', 'swierk', 'topola', 'jablon', 'sosna']
  for (let i = 0; i < 640; i++) {
    const a = los(i, 1) * PI * 2
    const d = 5.4 + los(i, 2) ** 0.8 * 58
    const [x, zz] = [sin(a) * d, cos(a) * d]
    if (abs(zz) < 1.3 || abs(x) < 0.9 || zz > brzeg(x) - 0.8) continue
    const przyWezle = zz < -24 && (hypot(x, zz - WEZEL.z) < 15 || abs(zz - WEZEL.z) < 1.9 || abs(x) < 1.9)
    if (przyWezle) continue
    const wMiescie = d < MIASTO + 1
    if (wMiescie && szum(x * 0.13, zz * 0.13) < -0.04) continue
    // Przed kamerą z pierwszych scen ma być pusto
    if (zz > 2 && x > -5 && x < 8.5 && zz < (x > 2 ? 13 : 9)) continue
    const przyUlicy = abs((((x % 5) + 5) % 5) - 0.75) < 0.2 && abs(zz % 5) > 0.9 && zz < 4
    const port = zz > 7 && abs(x) < NABRZEZE + 1
    const dokad = port ? 5.55 : !wMiescie || przyUlicy ? 99 : d < 11 ? 2.7 + d * 0.035 : d < 19 ? 3.7 + d * 0.026 : 6.6 + d * 0.012
    const g = d > 34 ? (i % 3 ? 'swierk' : 'sosna') : gatunki[i % gatunki.length]!
    posadz(`${g}${i % 3}`, () => treeShape(g, i % 3), x, zz, i, przyUlicy ? 0.72 : 0.9 + los(i, 3) * 0.5, dokad)
  }
  for (let i = 0; i < 230; i++) {
    const [x, zz] = [(los(i, 11) - 0.5) * 11 + 0.6, -3.4 + los(i, 12) * 7.6]
    if (hypot(x - POSTAC.x, zz - POSTAC.z) < 0.34 || hypot(x - DOM.x, zz - DOM.z) < 0.85) continue
    const naTorze = abs(zz) < 0.75 || abs(x) < 0.55
    if (naTorze && abs(x) < 1 && abs(zz) < 0.8) continue
    if (i % 7 === 0 && !naTorze) posadz('krzak', () => treeShape('krzak', 1), x, zz, i, 0.3, 2.75)
    else posadz(`zielsko${i % WEEDS}`, () => weeds(i % WEEDS), x, zz, i, 0.45 + los(i, 13) * 0.5, naTorze ? 1.62 : 3.7)
  }
  const las = [...sadzonki.values()].map(({geometry, kopie}) => {
    const m = new InstancedMesh(geometry, WORLD, kopie.length)
    m.castShadow = m.receiveShadow = true
    m.frustumCulled = false
    scene.add(m)
    return {m, kopie}
  })
  yield

  const chmury = Array.from({length: 13}, (_, i) => {
    const m = new Mesh(chmura(i + 20).build(), WORLD)
    m.position.set(0, 20 + (i % 4) * 4, -52 - (i % 3) * 14)
    m.scale.setScalar(3 + (i % 4) * 1.3)
    scene.add(m)
    return m
  })

  // --- Przejazd ---

  scene.add(bryla(crossingShape('A', false)))
  const ramiona = BARRIERS.A.map(b => {
    const os = new Group()
    os.position.set(b.x, BARRIER_HEIGHT, b.z)
    const cale = bryla(barrierArm(b.length))
    const zlamane = bryla(barrierArm(b.length, true))
    os.add(cale, zlamane)
    scene.add(os)
    return {os, cale, zlamane, kat: b.turn, z: b.z, pekl: false}
  })
  const lampyPrzejazdu = [0, 1].map(faza => {
    const s = new Shape().look({neon: 1, season: 'czysty'})
    CROSSING_LIGHTS.A.forEach(([x, y, zz], i) => {
      if (i % 2 === faza) s.barrel(x, y, zz + Math.sign(zz) * 0.004, 0.05, 0.026, '#ff4030', {along: 'z', sides: 9, cap: '#ff5a48'})
    })
    const m = bryla(s, false)
    scene.add(m)
    return m
  })
  const dzwony = BELLS.A.map(([x, y, zz]) => {
    const m = bryla(bell())
    m.position.set(x, y, zz)
    scene.add(m)
    return m
  })
  yield

  const postac = new Actor(DEFAULT_HUMAN, 5)
  postac.yaw = 0.1
  postac.jump(2)

  // --- Reszta świata dochodzi już w trakcie oglądania ---

  let szyny: {mesh: Mesh; od: number}[] = []
  let ulice: {mesh: Object3D; od: number; dokad: number}[] = []
  let odlamki: Mesh[] = []
  let auta: {auto: Auto; glowa: Mesh; lapy: Mesh[]}[] = []
  let pociagi: Pociag[] = []
  let wujek: Auto | null = null
  let traktor: Auto | null = null
  let sanki: Mesh[] = []
  let ruch: {mesh: Mesh; wzdluzX: boolean; pas: number; tempo: number; faza: number; tam: number}[] = []
  let tramwaj: Pociag | null = null
  let miejski: Pociag | null = null
  let lod: Mesh | null = null
  let swiatelka: Lampka[] = []
  let latarnieRonda: Lamp[] = []
  const wezelek = {
    id: '',
    grupa: null as Group | null,
    trasy: [] as Trasa[],
    od: -99,
    cel: [26, 0] as readonly [number, number],
    bok: 26,
    srodek: 0,
    noc: 0,
    lampy: [] as Lamp[],
    moce: [] as number[]
  }
  /** Węzeł zamówiony przez gościa: dochodzi po kawałku na klatkę, żeby auta na starym nie stanęły */
  let nowyWezel: {id: string; budowa: Generator<void, void>} | null = null
  let autka: InstancedMesh[] = []

  /** Inny węzeł staje w tym samym miejscu, a stary znika razem ze swoimi trasami */
  function* postawWezel(id: string): Generator<void, void> {
    const {grupa, trasy, bok, srodek, lampy, wolne} = yield* wezel(
      id,
      RODZAJE_AUT * (pion ? 5 : 9),
      WEZEL.naPoludnie,
      WEZEL.reszta,
      sequence(11)
    )
    if (wezelek.grupa) {
      scene.remove(wezelek.grupa)
      for (const m of wezelek.grupa.children) (m as Mesh).geometry.dispose()
    }
    for (const l of lampy) l.z += WEZEL.z
    yield
    const las: [number, number][] = []
    for (let i = 0; i < (pion ? 460 : 940); i++) {
      const a = los(i, 81) * PI * 2
      const d = 2 + los(i, 82) ** 0.6 * 25
      const [x, z] = [sin(a) * d, cos(a) * d]
      // Dalej na południe stoi już miasto
      if (z < 20 && wolne(x, z)) las.push([x, z])
    }
    for (const [k, gatunek] of (['swierk', 'swierk', 'sosna', 'brzoza'] as const).entries()) {
      const moje = las.filter((_, i) => (i % 9 < 7 ? (i % 9) % 2 : (i % 9) - 5) === k)
      const m = new InstancedMesh(treeShape(gatunek, k).build(), WORLD, moje.length)
      m.castShadow = m.receiveShadow = true
      m.frustumCulled = false
      moje.forEach(([x, z], i) => {
        obrot.setFromAxisAngle(pionowo, i * 2.4)
        m.setMatrixAt(i, m4.compose(gdzie.set(x, 0, z), obrot, ile.setScalar(0.7 + los(i, 83) * 0.7)))
      })
      grupa.add(m)
    }
    grupa.position.z = WEZEL.z
    grupa.visible = false
    scene.add(grupa)
    Object.assign(wezelek, {id, grupa, trasy, cel: [bok, srodek], od: czas, lampy, moce: lampy.map(l => l.power)})
  }
  const roje: Partial<Record<'platki' | 'piach' | 'tuman', Swarm>> = {}

  const szlak = trasa(
    linia([
      [-62, 0],
      [62, 0]
    ]),
    62
  )
  const tramwajowa = linia(
    [
      [-MIASTO, 5],
      [MIASTO, 5]
    ],
    -ZANURZENIE
  )

  function* reszta(): Generator<void, void> {
    // Tor układa się kawałkami od przejazdu na boki
    for (let i = -20; i < 20; i++) {
      const [a, b] = [i * 3, i * 3 + 3]
      const kawalek = new Batch()
      tor(
        kawalek,
        linia([
          [a, 0],
          [a + 1.5, 0],
          [b, 0]
        ])
      )
      for (const piece of kawalek.pieces()) {
        const mesh = new Mesh(piece, WORLD)
        mesh.castShadow = mesh.receiveShadow = true
        mesh.visible = false
        scene.add(mesh)
        szyny.push({mesh, od: 1.66 + (abs(a + 1.5) / 60) * 0.42})
      }
      if (i % 5 === 0) yield
    }

    const ulica = (
      x: number,
      zz: number,
      wzdluz: 'x' | 'z',
      od: number,
      zakres: readonly [number, number],
      dokad = 99,
      polna = false
    ): void => {
      const s = new Shape()
      if (polna) droga(s, wzdluz, 0, ...zakres, {pol: 0.24, chodnik: 0, linie: false, barwa: '#b8a27a'})
      else droga(s, wzdluz, 0, ...zakres, {pol: 0.34, chodnik: 0.16})
      const mesh = bryla(s, false)
      mesh.position.set(x, -0.2, zz)
      mesh.visible = false
      scene.add(mesh)
      ulice.push({mesh, od, dokad})
    }
    // Przy rondzie i przejeździe ulica kończy się wcześniej
    ulica(0, 0, 'z', 1.7, [0.62, RONDO.z - PRZY_RONDZIE])
    ulica(0, 0, 'z', 1.7, [-5, -0.62])
    ulica(0, 0, 'z', 1.7, [RONDO.z - PRZY_RONDZIE, RONDO.z + PRZY_RONDZIE], 3.9)
    // W finale kamera stoi na rondzie, a jego latarnie zasłaniałyby wszystko
    ulica(0, 0, 'z', FINAL - 0.3, [RONDO.z - PRZY_RONDZIE, RONDO.z + PRZY_RONDZIE])
    ulica(0, 0, 'z', 1.72, [RONDO.z + PRZY_RONDZIE, 13.1])
    for (let j = -5; j < -1; j++) ulica(0, 0, 'z', 1.74 - j * 0.03, [j * 5, j * 5 + 5])
    for (let i = -5; i <= 5; i++)
      for (let j = -5; j <= 1; j++) {
        const [a, b] = [i * 5, j * 5 + 2.5]
        const d = hypot(a, b)
        if (d > MIASTO) continue
        const od = d < 9 ? 3.68 + d * 0.02 : d < 18 ? 3.74 + d * 0.026 : 6.55 + d * 0.012
        if (i && b < 6) {
          ulica(a, b, 'z', od, [-2.5, 2.5])
          if (d < 9) ulica(a, b, 'z', 2.7 + d * 0.03, [-2.5, 2.5], od + 0.1, true)
        }
      }
    for (let i = -5; i < 5; i++)
      for (let j = -5; j <= 1; j++) {
        if (!j) continue
        const [a, b] = [i * 5 + 2.5, j * 5]
        const d = hypot(a, b)
        if (d > MIASTO) continue
        const od = d < 9 ? 3.68 + d * 0.02 : d < 18 ? 3.74 + d * 0.026 : 6.55 + d * 0.012
        const przyRondzie = j === 1 && (i === 0 || i === -1)
        if (!przyRondzie) ulica(a, b, 'x', od, [-2.5, 2.5])
      }
    yield
    const plyty = new Shape()
    for (const [o, w] of [
      [0, 0.24],
      [-0.3, 0.2],
      [0.3, 0.2]
    ] as const)
      plyty.box(0, 0.03, o, 0.72, 0.078, w, '#85878f', {top: '#9a9ca5'})
    for (const k of [-1, 1])
      plyty.quad(
        [-0.34, 0.033, k * 0.52 + 0.12],
        [0.34, 0.033, k * 0.52 + 0.12],
        [0.34, 0.033, k * 0.52 - 0.12],
        [-0.34, 0.033, k * 0.52 - 0.12],
        '#5f616d'
      )
    const naTorze = bryla(plyty)
    naTorze.position.y = -0.2
    naTorze.visible = false
    scene.add(naTorze)
    ulice.push({mesh: naTorze, od: 1.72, dokad: 99})
    for (const x of [-5, 5]) {
      const s = new Shape().add(crossingShape('B', false)).add(plyty)
      const m = bryla(s)
      m.position.set(x, -0.2, 0)
      m.visible = false
      scene.add(m)
      ulice.push({mesh: m, od: 3.8, dokad: 99})
    }
    const {grupa, tory, lampy} = yield* rondo(MIASTO, 5)
    latarnieRonda = lampy.map(l => ({...l, x: l.x + RONDO.x, z: l.z + RONDO.z}))
    // Asfalt miasta leży o włos wyżej niż w grze
    for (const m of tory.children) {
      m.position.y = 0.004
      m.updateMatrix()
    }
    for (const [mesh, od] of [
      [grupa, 3.86],
      [tory, 3.95]
    ] as const) {
      mesh.position.set(RONDO.x, -0.2, RONDO.z)
      mesh.visible = false
      scene.add(mesh)
      ulice.push({mesh, od, dokad: FINAL - 0.3})
    }
    yield

    odlamki = [0, 1].map(() => {
      const m = bryla(debris('rogatka'))
      m.visible = false
      scene.add(m)
      return m
    })
    for (const [i, [id, kolor]] of AUTA.entries()) {
      const auto = new Auto(scene, id, kolor)
      const glowa = bryla(driver(i % 5))
      glowa.position.set(-0.02, id === 'ogorek' ? 0.3 : 0.21, 0)
      glowa.scale.setScalar(0.92)
      const lapy = [-1, 1].map(k => {
        const l = bryla(paw())
        l.position.set(0.02, 0.05, k * 0.05)
        glowa.add(l)
        return l
      })
      auto.mesh.add(glowa)
      auto.mesh.visible = false
      auta.push({auto, glowa, lapy})
      yield
    }
    pociagi = [new Pociag(['pm36', 'wagon-ryflak', 'wagon-ryflak', 'wagon-ci28'], 3), new Pociag(['en57'], 4)]
    yield
    doKad = 1.9

    // Budynki po kolei, więc im dłużej strona stoi, tym dalej można przewinąć
    for (; nast < zlecenia.length; nast++) {
      const {od, zrob} = zlecenia[nast]!
      zrob()
      if (od === 6.68) ajfel = rzeczy.at(-1)!
      if (od > 3.6 && !wujek) {
        wujek = new Auto(scene, 'polonez', '#7a8f4a')
        wujek.mesh.visible = false
        traktor = new Auto(scene, 'ciagnik', '#c4392c')
        traktor.mesh.visible = false
        sanki = [0, 1, 2, 3, 4].map(i => {
          const m = bryla(sledge(i))
          m.visible = false
          scene.add(m)
          return m
        })
        yield
        tramwaj = new Pociag(['lodz-805na', 'lodz-805na'], 5)
        miejski = new Pociag(['en76'], 3)
        yield
        ruch = Array.from({length: pion ? 14 : 26}, (_, i) => {
          const mesh = bryla(carShape(i))
          mesh.visible = false
          scene.add(mesh)
          const wzdluzX = i % 3 === 1
          const pas = wzdluzX ? -5 * (1 + (i % 3) + (i % 2)) : (i % 2 ? 5 : -5) * (1 + (floor(i / 2) % 3))
          return {mesh, wzdluzX, pas, tempo: 1.1 + los(i, 42) * 0.7, faza: los(i, 43) * 50, tam: i % 4 < 2 ? 1 : -1}
        })
        yield
      }
      if (od > 4.4 && !wezelek.grupa) {
        yield* postawWezel('platanina')
        autka = Array.from({length: RODZAJE_AUT}, (_, i) => {
          const m = new InstancedMesh(carShape(i * 3 + 1).build(), WORLD, pion ? 5 : 9)
          m.castShadow = m.receiveShadow = true
          m.frustumCulled = false
          m.visible = false
          scene.add(m)
          return m
        })
        yield
      }
      if (od > 5.6 && !lod) {
        scene.add(morze())
        const beton = new Shape().look({season: 'odsniezany'})
        beton.box(0, -1.5, 13.75, NABRZEZE * 2, 1.535, 1.3, '#a7a49c', {top: '#cbc5b8'})
        for (let x = -NABRZEZE + 0.5; x < NABRZEZE; x += 1.15) {
          beton.cylinder(x, 0.035, 14.24, 0.035, 0.09, '#2a2f3d', {sides: 6})
          beton.box(x + 0.5, 0.036, 14.33, 0.56, 0.003, 0.09, '#f0bf2a')
        }
        scene.add(bryla(beton))
        lod = bryla(gora())
        lod.visible = false
        scene.add(lod)
        yield
      }
      doKad = max(doKad, od - ROSNIE)
      yield
    }
    swiatelka = rozwies(ajfel!.mesh.geometry, pion)
  }

  // --- Osoba, wybory gościa, statek ---

  let ubrana = 'jaskinia0'
  let napis = '\0'
  const tabliczka = new Mesh(new Shape().box(0, 0, 0, 0.01, 0.01, 0.01, '#fff').build(), WORLD)
  tabliczka.castShadow = tabliczka.receiveShadow = true
  tabliczka.position.set(1.06, 0, 2.3)
  tabliczka.rotation.y = 0.14
  scene.add(tabliczka)

  const port = {id: '', od: -99, mesh: null as Mesh | null, dziob: [0, 0, 0] as readonly [number, number, number]}
  const statek = {dlugosc: 14}
  const pogoda: Record<Pogoda, number> = {slonce: 1, snieg: 0, piasek: 0, prad: 0}

  const przejazd = {od: -99, ile: 0, klik: -1, czeka: false, sam: false, odjazd: -99, peklo: 0}
  let czas = 0
  let posadzone = -9
  const m4 = new Matrix4()
  const obrot = new Quaternion()
  const pionowo = new Vector3(0, 1, 0)
  const gdzie = new Vector3()
  const ile = new Vector3()

  /** Auto na rondzie: `a` rośnie przeciwnie do zegara, czyli zgodnie z przepisami */
  const naRondzie = (auto: Auto, a: number, r: number): void =>
    auto.ustaw(RONDO.x + cos(a) * r, 0.036, RONDO.z - sin(a) * r, a + PI / 2, a * r, 0)

  function przebierz(s: Stan, u: number): void {
    const klucz = `${s.gosc.stroj}${s.gosc.stroj === 'los' ? s.gosc.los : 0}`
    if (klucz === ubrana) return
    ubrana = klucz
    const {wear, cena} = stroj(s.gosc.stroj, s.gosc.los)
    const look: HumanLook = {...DEFAULT_HUMAN, wear}
    postac.dress(look)
    s.powiedz({co: 'stroj', cena})
    if (!s.dt || u > 2) return
    postac.trick('podskok')
    puffs.burst(POSTAC.x, 0.3, POSTAC.z, 14, 1.1, ['#fff7dd', '#ffc83d', '#f3efe4'], {size: 0.06, life: 0.6, vy: 0.9})
  }

  /** Szlaban opada, auto i tak jedzie, kawałki lecą, a za chwilę wisi nowy */
  function rogatki(s: Stan, u: number, lampy: Lamp[]): void {
    const {dt, gosc} = s
    const {t} = s
    if (przejazd.klik < 0) przejazd.klik = gosc.szlaban
    if (gosc.szlaban > przejazd.klik) {
      przejazd.klik = gosc.szlaban
      przejazd.czeka = true
      przejazd.sam = false
    }
    const jezdza = u > 1.95 && u < 4.55 && auta.length > 0
    const zPociagiem = przejazd.ile % 2 === 1
    const cykl = zPociagiem ? 3.5 : 2.1
    let f = czas - przejazd.od
    if (jezdza && !przejazd.czeka && f > cykl + (przejazd.ile ? 4.6 : 0) + (u > 3 ? 3 : 0) && czas - przejazd.odjazd > 1.3) {
      przejazd.czeka = true
      przejazd.sam = true
    }
    if (jezdza && przejazd.czeka && f > cykl && czas - przejazd.odjazd > 0.7) {
      przejazd.czeka = false
      przejazd.od = czas
      przejazd.peklo = 0
      f = 0
    }
    const wAkcji = f < cykl && przejazd.od > 0
    // Dopóki nie ma toru, szlaban jest zamknięty: pilnuje łąki
    const otwarte = u < 1.95 ? gladko(1.8, 1.93, u) : !wAkcji ? 1 : f < 0.4 ? 1 - gladko(0, 0.4, f) : gladko(cykl - 0.6, cykl - 0.1, f)

    const start = -5.6
    auta.forEach(({auto, glowa, lapy}, i) => {
      const teraz = wAkcji && i === przejazd.ile % auta.length
      const nastepny = i === (przejazd.ile + (wAkcji ? 1 : 0)) % auta.length
      auto.mesh.visible = jezdza && (teraz || nastepny)
      if (!auto.mesh.visible) return
      let [x, zz, kat, przechyl] = [-0.02, start, -PI / 2, 0]
      if (teraz) {
        const g = max(0, f - 0.3)
        zz = g < 1 ? start + 5.17 * g * g : -0.43 + (g - 1) * 8.6
        // W mieście za przejazdem jest rondo, a w pustym polu kamera
        if (u > 3.6 && zz > 2.6) {
          auto.mesh.visible = zz < 3.4
          auto.mesh.scale.setScalar(max(0.01, 1 - (zz - 2.6) / 0.8))
        } else {
          auto.mesh.scale.setScalar(1)
          const skret = max(0, zz - 1.4)
          x -= skret ** 1.4 * 0.1
          kat -= min(0.4, skret * 0.12)
        }
        przechyl = zz > -0.6 && zz < 0.8 ? sin((zz + 0.6) * 2.24) * 0.12 : 0
        const plot = ramiona[przejazd.peklo === 0 ? 1 : 0]!
        if (przejazd.peklo < 2 && zz > plot.z - 0.1 && dt) {
          const n = przejazd.peklo++
          plot.pekl = true
          odlamki[n]!.userData.od = czas
          odlamki[n]!.userData.z = plot.z
          puffs.burst(0, 0.32, plot.z, 12, 1.8, ['#d8322a', '#f7f5ee', '#d5a765'], {
            kind: 'lisc',
            size: 0.075,
            vy: 2.1,
            vz: 2,
            fall: 3.6,
            life: 1
          })
          if (n) {
            s.powiedz({co: 'rogatka', ile: przejazd.ile + 1, auto: i, sam: przejazd.sam})
            if (u < 3) postac.gesture((['smieje', 'kibicuje', 'placze'] as const)[przejazd.ile % 3]!)
          }
        }
        if (dt && g > 0.05 && zz < 3)
          puffs.add(x + (Math.random() - 0.5) * 0.2, 0.08, zz - 0.35, {
            color: '#d9d0c2',
            size: 0.06,
            grow: 2.4,
            life: 0.6,
            vy: 0.25,
            vz: -0.5
          })
      } else {
        // Następny już czeka, aż szlaban zacznie opadać
        const od = czas - przejazd.odjazd
        zz = start - 9 * (1 - gladko(0, 0.7, od)) + sin(t * 41) * 0.004
        auto.mesh.scale.setScalar(1)
        if (dt && Math.random() < 0.25)
          puffs.add(x, 0.07, zz - 0.36, {color: '#cfd0d6', size: 0.05, grow: 3, life: 0.7, vy: 0.25, vz: -0.5})
      }
      auto.ustaw(x, 0.035 + (abs(zz) < 0.42 ? 0.045 * (1 - (zz / 0.42) ** 4) : 0), zz, kat, zz, przechyl, sin(t * 47) * 0.006)
      glowa.rotation.y = sin(t * 5.2 + i) * 0.7
      lapy.forEach((l, n) => (l.rotation.x = (n ? 1 : -1) * (0.4 + abs(sin(t * 9 + n)) * 0.7)))
    })
    if (wAkcji && f + dt >= cykl) {
      przejazd.ile++
      przejazd.odjazd = czas
      for (const r of ramiona) r.pekl = false
    }

    fleet.begin()
    if (wAkcji && zPociagiem && u < 4.6) {
      const p = pociagi[floor(przejazd.ile / 2) % pociagi.length]!
      const g = (f - 1.62) * 9
      if (g > -26) {
        p.rysuj(fleet, szlak, g, {czas: t})
        if (dt) p.dymi(puffs, dt, 9, 0.05)
      }
    } else if (u >= 3.2 && u < 6.62 && miejski) {
      // W mieście pociągi jeżdżą według rozkładu, czyli kiedy chcą
      const g = ((t * 4.2 + 30) % 96) - 42
      if (!wAkcji || g < -9 || g - pociagi[0]!.dlugosc > 6) {
        pociagi[0]!.rysuj(fleet, szlak, g, {czas: t})
        if (dt) pociagi[0]!.dymi(puffs, dt, 4.2)
      }
    } else if (u >= 6.62 && miejski) {
      miejski.rysuj(fleet, szlak, ((t * 6 + 30) % 110) - 50, {czas: t})
      lampy.push({...miejski.reflektor(), y: 0.4, floor: 0})
    }

    const zamkniete = otwarte < 0.55 && u > 1.7
    ramiona.forEach((r, i) => {
      r.cale.visible = !r.pekl
      r.zlamane.visible = r.pekl
      r.os.rotation.set(0, r.kat, otwarte * 1.42 + (otwarte < 0.02 ? sin(t * 11 + i) * 0.004 : 0), 'YZX')
    })
    const miga = floor(t * 2.1) & 1
    lampyPrzejazdu.forEach((m, i) => (m.visible = zamkniete && miga === i))
    dzwony.forEach((m, i) => (m.rotation.z = zamkniete ? sin(t * 19 + i) * 0.32 : 0))
    for (const [n, m] of odlamki.entries()) {
      const lot = czas - ((m.userData.od as number | undefined) ?? -99)
      m.visible = jezdza && lot < 2.6
      if (!m.visible) continue
      const k = min(lot, 0.92)
      const bok = n ? 1 : -1
      m.position.set(bok * (0.2 + k * 1.2), max(0.05, 0.34 + k * 2.6 - k * k * 3.2), (m.userData.z as number) + 0.1 + k * 1.9)
      m.rotation.set(0, k * 5, (k / 0.92) * PI * 3 * bok)
      m.scale.setScalar(1 - gladko(2.2, 2.6, lot))
    }
  }

  function namiescie(s: Stan, u: number, lampy: Lamp[]): void {
    const {t} = s
    // W finale tramwaj jechałby między kamerą a szlabanem
    const jest = u > 3.95 && u < 8 && tramwaj !== null
    // Okrążenie wujka i kurs tramwaju mają wspólny rytm, więc tramwaj zawsze ma wolny przejazd
    const okrazenie = (2 * PI * RONDO.tor) / 1.5
    const a = (t / okrazenie) * 2 * PI
    const kulig = pogoda.snieg > 0.5
    if (wujek && traktor) {
      wujek.mesh.visible = jest && !kulig && u < 6
      if (wujek.mesh.visible) {
        naRondzie(wujek, a, RONDO.tor)
        wujek.mesh.scale.setScalar(sprezyna((u - 3.95) / 0.12))
      }
      traktor.mesh.visible = jest && kulig
      if (traktor.mesh.visible) naRondzie(traktor, a, RONDO.tor - 0.08)
      sanki.forEach((m, i) => {
        m.visible = jest && kulig
        const r = RONDO.tor - 0.02 + i * 0.045 + sin(t * 2.4 + i) * 0.03 * i
        const b = a - (0.42 + i * SZNUREK) / RONDO.tor
        m.position.set(RONDO.x + cos(b) * r, 0.045, RONDO.z - sin(b) * r)
        m.rotation.set(0, b + PI / 2 + sin(t * 2.4 + i) * 0.07 * i, sin(t * 9 + i * 2) * 0.05)
        if (m.visible && s.dt && Math.random() < 0.3)
          puffs.add(m.position.x, 0.05, m.position.z, {kind: 'platek', color: '#ffffff', size: 0.05, grow: 1.6, life: 0.6, vy: 0.4})
      })
    }
    if (jest && tramwaj) {
      const dlugo = okrazenie * 2
      const g = ((((t + okrazenie * 0.13) / dlugo) % 1) - 0.5) * dlugo * 4.6
      tramwaj.rysuj(fleet, trasa(tramwajowa, MIASTO), g, {czas: t})
      if (u > 6.8 || pogoda.prad > 0.5) lampy.push({...tramwaj.reflektor(), y: 0.4, floor: 0})
    }
    fleet.end()

    const zasieg = u < 6.6 ? 14 : 14 + gladko(6.6, 7.1, u) * 10
    for (const c of ruch) {
      const widac = u > 4 && abs(c.pas) < zasieg
      c.mesh.visible = widac
      if (!widac) continue
      // Od południa ulice kończą się przed portem
      const [od, dokad] = c.wzdluzX ? [-zasieg, zasieg] : [-zasieg, 4.2]
      const g = ((((t * c.tempo + c.faza) * c.tam) % (dokad - od)) + dokad - od) % (dokad - od)
      const v = g + od
      const bok = 0.17 * c.tam
      const przyBrzegu = min(1, (dokad - v) / 0.6, (v - od) / 0.6)
      if (c.wzdluzX) c.mesh.position.set(v, 0.033, c.pas + bok)
      else c.mesh.position.set(c.pas - bok, 0.033 + (abs(v) < 0.5 ? 0.075 : 0), v)
      c.mesh.rotation.y = c.wzdluzX ? (c.tam > 0 ? 0 : PI) : c.tam > 0 ? -PI / 2 : PI / 2
      c.mesh.scale.setScalar(max(0.01, sprezyna(min(1, (u - 4) / 0.12)) * przyBrzegu))
      if ((u > 6.8 || pogoda.prad > 0.5) && !pion)
        lampy.push({
          x: c.mesh.position.x,
          z: c.mesh.position.z,
          y: 0.3,
          floor: 0,
          r: 2.4,
          color: '#ffe9b8',
          power: 1.3,
          own: true,
          angle: c.wzdluzX ? (c.tam > 0 ? 0 : PI) : (c.tam * PI) / 2,
          cone: 0.5
        })
    }
  }

  const naPasie = {x: 0, y: 0, z: 0, angle: 0}
  const reflektory: Lamp[] = []
  /** Węzeł za miastem: każde auto jedzie pasami prawdziwej trasy z gry, od jednego wylotu do drugiego */
  function naWezle(s: Stan, miejsce: number, lampy: Lamp[]): void {
    const noc = gladko(4.74, 5.06, miejsce) * (1 - gladko(5.82, 6.08, miejsce))
    wezelek.noc = noc
    const jest = miejsce > 4.5 && miejsce < 6.45 && wezelek.grupa !== null
    if (jest && s.gosc.wezel !== (nowyWezel ?? wezelek).id) nowyWezel = {id: s.gosc.wezel, budowa: postawWezel(s.gosc.wezel)}
    if (jest && nowyWezel) {
      let gotowy = nowyWezel.budowa.next().done
      // Nieruchomy kadr nie ma następnej klatki, więc czeka na całość
      while (!gotowy && !s.dt) gotowy = nowyWezel.budowa.next().done
      if (gotowy) nowyWezel = null
    }
    const {grupa, trasy, od, cel} = wezelek
    const podejscie = s.dt ? 1 - Math.exp(-s.dt * 3) : 1
    wezelek.bok += (cel[0] - wezelek.bok) * podejscie
    wezelek.srodek += (cel[1] - wezelek.srodek) * podejscie
    if (grupa) {
      grupa.visible = jest
      if (s.dt || miejsce < 5) grupa.scale.y = max(0.01, min(sprezyna((miejsce - 4.52) / 0.2), s.dt ? sprezyna((czas - od) / 0.6) : 1))
    }
    autka.forEach((m, rodzaj) => {
      m.visible = jest && trasy.length > 0
      if (!m.visible) return
      m.count = max(0, Math.ceil((trasy.length - rodzaj) / autka.length))
      for (let i = 0; i < m.count; i++) {
        const trasa = trasy[rodzaj + i * autka.length]!
        const g = min((s.t * 2.1 + trasa.start) % OBIEG, trasa.dlugosc)
        trasa.w(g, naPasie)
        gdzie.set(naPasie.x, naPasie.z * grupa!.scale.y, naPasie.y + WEZEL.z)
        obrot.setFromAxisAngle(pionowo, -naPasie.angle)
        ile.setScalar(max(0.01, min(1, g / 1.2, (trasa.dlugosc - g) / 1.2) * grupa!.scale.y))
        m.setMatrixAt(i, m4.compose(gdzie, obrot, ile))
        if (noc < 0.1) continue
        const l = (reflektory[rodzaj + i * autka.length] ??= {
          x: 0,
          z: 0,
          r: 2.3,
          color: '#ffe9b8',
          power: 0,
          own: true,
          cone: 0.5,
          halo: 0.2
        })
        Object.assign(l, {x: gdzie.x, z: gdzie.z, y: gdzie.y + 0.2, floor: gdzie.y, angle: naPasie.angle, power: 1.3 * noc * ile.x})
        lampy.push(l)
      }
      m.instanceMatrix.needsUpdate = true
    })
    if (!jest || noc < 0.1) return
    wezelek.lampy.forEach((l, i) => {
      l.power = wezelek.moce[i]! * noc
      lampy.push(l)
    })
  }

  function naMorzu(s: Stan, u: number): void {
    const {t, dt, gosc} = s
    const widac = u > 5.6 && lod !== null
    if (widac && port.id !== gosc.statek) {
      const typ = statekType(gosc.statek)
      if (port.mesh) scene.remove(port.mesh)
      port.mesh = new Mesh(zbuduj(statekShape(typ.id, typ.colors[0]!)), WORLD)
      port.mesh.castShadow = port.mesh.receiveShadow = true
      scene.add(port.mesh)
      port.od = port.id && dt ? czas : -99
      port.id = typ.id
      const miejsca = statekSeats(typ.id)
      const m = miejsca[miejsca.length > 2 ? 1 : 0]!
      port.dziob = typ.id === 'titanik' ? [6.46, 1.2, 0] : [m.x, m.y - (m.sit ? 0.05 : 0), m.z]
    }
    if (!port.mesh || !lod) return
    const typ = statekType(port.id)
    statek.dlugosc += (typ.length - statek.dlugosc) * (dt ? 1 - Math.exp(-dt * 3) : 1)
    port.mesh.visible = widac
    lod.visible = widac && port.id === 'titanik'
    if (!widac) return
    const w = czas - port.od
    const wpada = sprezyna(min(1, w / 0.55))
    const wedlug = port.id === 'zakleszczony' ? -0.62 : 0
    const kolysze = min(1, 3 / typ.length)
    port.mesh.position.set(
      STATEK.x + (typ.length > 8 ? 0 : 1.5),
      WATER_LEVEL + sin(t * 0.9) * 0.018 + (1 - wpada) * 2.4,
      STATEK.z - (typ.length > 8 ? 0 : 1.2) - (wedlug ? 1.2 : 0)
    )
    port.mesh.rotation.set(sin(t * 0.8) * 0.03 * kolysze, wedlug, sin(t * 1.1) * 0.025 * kolysze)
    port.mesh.scale.setScalar(max(0.01, 0.6 + 0.4 * wpada))
    if (dt && w > 0.3 && w - dt <= 0.3)
      for (let i = 0; i < 26; i++) {
        const a = (i / 26) * PI * 2
        puffs.add(port.mesh.position.x + (cos(a) * typ.length) / 2, -0.15, port.mesh.position.z + sin(a) * (0.4 + typ.width / 2), {
          color: '#eef8fc',
          size: 0.14,
          grow: 1.8,
          life: 0.9,
          vy: 1.6,
          vx: cos(a) * 1.2,
          vz: sin(a) * 1.2,
          fall: 3
        })
      }
    // Góra lodowa podpływa, sprawdza nazwę na burcie i grzecznie czeka
    const g = min(1, (t % 40) / 26)
    lod.position.set(STATEK.x + 13.5 - gladko(0, 1, g) * 4.6, WATER_LEVEL - 0.1 + sin(t * 0.7) * 0.03, STATEK.z + 0.5)
    lod.rotation.y = t * 0.03
    lod.scale.setScalar(1.15)
    if (dt && Math.random() < 0.28)
      for (const c of statekParts(typ.id, typ.colors[0]!)) {
        if (c.kind !== 'dym' || Math.random() < 0.4) continue
        const p = gdzie.set(c.x, c.y, c.z).applyMatrix4(port.mesh.matrixWorld)
        puffs.add(p.x, p.y, p.z, {color: '#e9e4de', size: 0.2, grow: 3.4, life: 3, vy: 0.8, vx: -0.5})
      }
  }

  function osoba(s: Stan, u: number): void {
    const {t, dt, gosc} = s
    if (gosc.nazwa !== napis) {
      napis = gosc.nazwa
      tabliczka.geometry.dispose()
      tabliczka.geometry = tablica(gosc.nazwa || 'GDZIEŚ DOLNE').build()
      if (dt && u > 2.6 && u < 4) postac.gesture('macha')
    }
    const tab = sprezyna(min(1, (u - 2.72) / 0.14))
    tabliczka.visible = tab > 0.01
    tabliczka.scale.set(0.86, max(0.01, tab * 0.86), 0.86)

    const naStatku = u > 5.62 && u < 7.9 && port.mesh !== null
    const idzie = gladko(2.7, 2.98, u)
    const d: Doing = {
      x: mix(POSTAC.x, PRZY_TABLICY.x, idzie),
      y: 0,
      z: mix(POSTAC.z, PRZY_TABLICY.z, idzie),
      yaw: 0.1,
      speed: 0
    }
    if (naStatku) {
      const p = gdzie.set(...port.dziob).applyMatrix4(port.mesh!.matrixWorld)
      Object.assign(d, {x: p.x, y: p.y, z: p.z, yaw: PI / 2 + port.mesh!.rotation.y - (port.id === 'titanik' ? 0.5 : 0.9)})
    } else if (u > 0.7 && u < 1.95) d.yaw = 0.1 + (s.obrot * PI) / 180
    else if (u >= 1.95 && u < 2.7) d.yaw = -0.75
    else if (idzie > 0 && idzie < 1 && dt) Object.assign(d, {yaw: 0.75, speed: 0.9})
    if (u > 4.6 && u < 5.62) {
      if (pogoda.snieg > 0.5) d.wait = 'marznie'
      else if (pogoda.piasek > 0.5) d.carry = 'parasol'
      else if (pogoda.prad > 0.5) d.wait = 'telefon'
    }
    // Co kilka sekund coś zrobi, żeby nikt nie pomyślał, że to manekin
    if (dt && floor(t / 4.6) !== floor((t - dt) / 4.6)) {
      if (u < 0.75 || u > 7.9) postac.gesture('macha')
      else if (u < 1.95 && !s.obrot) postac.trick((['obrot', 'salut', 'taniec'] as const)[floor(t / 4.6) % 3]!)
      else if (u > 2.9 && u < 3.8) postac.gesture('salutuje')
      else if (naStatku && port.id !== 'titanik') postac.gesture('macha')
    }
    postac.update(dt, d)
    if (naStatku && port.id === 'titanik') {
      const wieje = sin(t * 2.2) * 0.05
      postac.freeze(p => p.arm(1, 0.16, 1.52 + wieje, 0.08).arm(-1, 0.16, 1.52 - wieje, 0.08))
    }
    cast.begin()
    postac.draw(cast, d)
    cast.end(dt)
  }

  function niebo(s: Stan, u: number, lampy: Lamp[]): void {
    const {t, dt, gosc} = s
    const okno = u > 4.72 && u < 5.62
    for (const k of ['snieg', 'piasek', 'prad'] as const) {
      const cel = okno && gosc.pogoda === k ? 1 : 0
      pogoda[k] = dt ? pogoda[k] + (cel - pogoda[k]) * (1 - Math.exp(-dt * 3.4)) : cel
      if (abs(cel - pogoda[k]) < 0.004) pogoda[k] = cel
    }
    pogoda.slonce = 1 - max(pogoda.snieg, pogoda.piasek, pogoda.prad)
    const srodek = gdzie.set(0.6, 3.6, 5.5)
    const pada = (
      kind: 'platki' | 'piach' | 'tuman',
      sila: number,
      ruchu: readonly [number, number, number],
      rozmiar: number,
      dlugo?: number
    ): void => {
      if (sila < 0.01 && !roje[kind]) return
      const roj = (roje[kind] ??= new Swarm(scene, kind, !pion))
      roj.update(dt || 9, sila, srodek, [26, 9, 24], ...ruchu, rozmiar, dlugo)
    }
    pada('platki', pogoda.snieg, [3.2, -2.1, 1.1], 0.85)
    pada('piach', pogoda.piasek * 0.9, [11, -0.4, 3], 1.5, 1.1)
    pada('tuman', pogoda.piasek * 0.55, [4.6, 0, 1.4], 0.9)
    if (pogoda.prad > 0.4) {
      // Telefon i świeczka w oknie: jedyne światła w mieście
      lampy.push({
        x: PRZY_TABLICY.x + 0.1,
        y: 0.4,
        z: PRZY_TABLICY.z + 0.3,
        floor: 0,
        r: 1.5,
        color: '#bcd8ff',
        power: 1.5,
        own: true,
        halo: 0.22
      })
      const drga = 1 + sin(t * 9) * 0.1 + sin(t * 23) * 0.06
      lampy.push({x: DOM.x - 0.5, y: 0.45, z: DOM.z + 0.62, floor: 0, r: 2, color: '#ffa94d', power: 1.7 * drga, own: true, halo: 0.3})
    }
    if (u < 6.55) return
    const wlaczone = gladko(6.6, 7.05, u)
    if (u < FINAL) lampy.push(...latarnieRonda)
    for (const [i, l] of swiatelka.entries()) {
      const zapal = max(0, min(1, wlaczone * 1.6 - l.kolejka * 0.6))
      if (!zapal) continue
      l.lampa.color = barwa(gosc.swiatlo, i, t, l.rodzaj)
      l.lampa.power = l.moc * zapal
      if (l.przy && port.mesh) {
        const p = gdzie.set(...l.przy).applyMatrix4(port.mesh.matrixWorld)
        Object.assign(l.lampa, {x: p.x, y: p.y, z: p.z})
        if (port.id !== 'titanik') continue
      }
      lampy.push(l.lampa)
    }
  }

  function ustaw(s: Stan, u: number, miejsce: number): readonly Lamp[] {
    const {t, dt} = s
    czas += dt
    const lampy: Lamp[] = []
    przebierz(s, u)
    for (const b of rzeczy) {
      const rosnie = b.od < 0 ? 1 : sprezyna((u - b.od) / ROSNIE)
      const skala = rosnie * (1 - gladko(0, 0.09, u - b.dokad))
      const widac = skala > 0.01
      b.mesh.visible = widac
      if (!widac) {
        b.stoi = false
        continue
      }
      const {x, z: zz} = b.mesh.position
      if (b === ajfel) {
        // Wieża wyjeżdża z ziemi, bo nikt nie wie, jak ją naprawdę postawiono
        const w = gladko(0, 1, (u - b.od) / 0.4)
        b.mesh.position.y = -17 * (1 - w)
        if (dt && w > 0 && w < 1 && Math.random() < 0.7) {
          const a = Math.random() * PI * 2
          puffs.add(x + cos(a) * 3.4, 0.2, zz + sin(a) * 3.4, {
            color: '#cfc4b2',
            size: 0.5,
            grow: 3,
            life: 1.3,
            vx: cos(a) * 1.6,
            vz: sin(a) * 1.6,
            vy: 0.9
          })
        }
        continue
      }
      const bok = b.skala * (0.55 + 0.45 * skala) * min(1, skala * 4)
      b.mesh.scale.set(bok, b.skala * skala, bok)
      if (!b.stoi && dt && b.od > 0 && u - b.od < 0.25)
        for (let i = 0; i < 4; i++)
          puffs.add(x + Math.random() - 0.5, 0.1, zz + Math.random() - 0.5, {color: '#d9cfbd', size: 0.22, grow: 2.6, life: 0.8, vy: 0.7})
      b.stoi = true
    }
    for (const k of szyny) {
      const w = sprezyna((u - k.od) / 0.07)
      k.mesh.visible = w > 0.01
      k.mesh.position.y = (1 - w) * 0.9
    }
    for (const k of ulice) {
      const w = gladko(0, 0.1, u - k.od) * (1 - gladko(0, 0.1, u - k.dokad))
      k.mesh.visible = w > 0
      k.mesh.position.y = -0.2 * (1 - w)
    }
    if (abs(u - posadzone) > 0.004) {
      posadzone = u
      for (const {m, kopie} of las) {
        kopie.forEach((k, i) => {
          const skala = k.skala * (1 - gladko(0, 0.1, u - k.dokad))
          obrot.setFromAxisAngle(pionowo, k.turn)
          m.setMatrixAt(i, m4.compose(gdzie.set(k.x, wysokosc(k.x, k.z), k.z), obrot, ile.setScalar(max(0.0001, skala))))
        })
        m.instanceMatrix.needsUpdate = true
      }
    }
    niebo(s, u, lampy)
    rogatki(s, u, lampy)
    namiescie(s, u, lampy)
    naWezle(s, miejsce, lampy)
    naMorzu(s, u)
    port.mesh?.updateMatrixWorld()
    osoba(s, u)
    chmury.forEach((m, i) => (m.position.x = ((((i * 21 + t * 0.35) % 190) + 190) % 190) - 95))
    puffs.update(dt)
    return lampy
  }

  gotowy = {scene, dalej: reszta(), doKad: () => doKad, ustaw, pogoda, statek, wezel: wezelek}
  return gotowy
}

/** Tu cumuje to, co gość wybrał w porcie */
const STATEK = {x: 0.4, z: 21} as const

// --- Światełka ---

interface Lampka {
  lampa: Lamp
  /** Gałąź na wieży, słup na ulicy, girlanda na wodzie */
  rodzaj: 'ulica' | 'wieza' | 'girlanda'
  moc: number
  /** Zapalają się od środka miasta na zewnątrz, 0-1 */
  kolejka: number
  /** Wisi na statku, w jego układzie */
  przy?: readonly [number, number, number]
}

/** Kolory wybrane przez gościa: jeden klik przemalowuje wszystko, co świeci */
function barwa(co: Swiatlo, i: number, t: number, rodzaj: Lampka['rodzaj']): string {
  const zmiana = floor(t * 1.4)
  switch (co) {
    case 'roz':
      return rodzaj === 'ulica' ? '#ff4fa0' : i % 3 ? '#ff7ac0' : '#ffd0ea'
    case 'zorza':
      return (['#3dffb0', '#35d0ff', '#8f7bff', '#3dffb0'] as const)[(floor(i / 7) + zmiana) % 4]!
    case 'szlaban':
      return (floor(i / (rodzaj === 'girlanda' ? 2 : 1)) + (rodzaj === 'wieza' ? 0 : zmiana)) % 2 ? '#ff2f22' : '#fff4e2'
    case 'impreza':
      return (['#ff3b6b', '#ffb52e', '#45e07a', '#3aa8ff', '#b45cff', '#ff6ad0'] as const)[(i * 5 + zmiana) % 6]!
    default:
      return rodzaj === 'ulica' ? '#ffc877' : i % 5 ? '#ffd690' : '#fff3d6'
  }
}

function rozwies(wieza: BufferGeometry, pion: boolean): Lampka[] {
  const out: Lampka[] = []
  const dodaj = (rodzaj: Lampka['rodzaj'], x: number, y: number, zz: number, o: Partial<Lamp> & {przy?: Lampka['przy']} = {}): void => {
    const {przy, ...lampa} = o
    out.push({
      lampa: {x, y, z: zz, floor: 0, r: 0, halo: 0.42, color: '#fff', power: 1, ...lampa},
      rodzaj,
      moc: lampa.power ?? 1,
      kolejka: min(1, hypot(x, zz) / 34),
      ...(przy && {przy})
    })
  }
  for (let i = -5; i <= 5; i++)
    for (let j = -5; j <= 1; j++)
      if (hypot(i, j) < 5.3 && (i || j)) dodaj('ulica', i * 5 + 0.4, 0.55, j * 5 + 0.4, {r: 3.8, power: 1.5, halo: 0.9})
  for (const [x, zz] of [
    [0.75, -0.8],
    [-0.75, 0.8],
    [1.6, 3.6],
    [-1.7, 6.6]
  ] as const)
    dodaj('ulica', x, 0.6, zz, {r: 2.6, power: 1.4, halo: 0.4})
  // Nabrzeże: słupy, a między nimi girlandy
  const krok = 2.1
  for (let x = -NABRZEZE + 0.6; x < NABRZEZE - 0.5; x += krok) {
    dodaj('ulica', x, 0.8, 14.05, {r: 4.6, power: 0.85, halo: 1.1})
    const n = pion ? 4 : 7
    for (let i = 1; i < n; i++) {
      const k = i / n
      dodaj('girlanda', x + k * krok, 0.8 - sin(k * PI) * 0.24, 14.05, {halo: 0.4})
    }
  }
  for (let i = 0; i < 9; i++)
    for (const b of [-0.45, 0.45]) dodaj('girlanda', 4.4 + b, 0.72, 14.6 + i * 0.5, {halo: 0.26, r: i % 3 ? 0 : 2.2, power: 1.1})
  // Światełka siedzą dokładnie na kratownicy, bo miejsca bierze się z jej własnych rogów
  const p = wieza.getAttribute('position')
  const rogi = p.count
  const ileNaWiezy = pion ? 150 : 320
  for (let i = 0; i < ileNaWiezy; i++) {
    const k = floor(los(i, 91) * rogi)
    const y = p.getY(k)
    if (y < 0.4) continue
    dodaj('wieza', WIEZA.x + p.getX(k), y, WIEZA.z + p.getZ(k), {halo: 0.6 + los(i, 92) * 0.4})
  }
  for (const a of [-1, 1]) for (const b of [-1, 1]) dodaj('wieza', WIEZA.x + a * 2.6, 1.2, WIEZA.z + b * 2.6, {r: 5, power: 2.4, halo: 0})
  // Od dziobu przez maszty po rufę
  const lina: readonly (readonly [number, number])[] = [
    [6.9, 1.4],
    [5.42, 3.25],
    [2.1, 2.75],
    [-1, 2.75],
    [-4.4, 3],
    [-6.9, 1.75]
  ]
  for (let i = 1; i < lina.length; i++) {
    const [[a, b], [c, d]] = [lina[i - 1]!, lina[i]!]
    const n = Math.round(hypot(c - a, d - b) / (pion ? 0.5 : 0.3))
    for (let k = 0; k < n; k++) {
      const v = k / n
      dodaj('girlanda', 0, 0, 0, {halo: 0.42, przy: [mix(a, c, v), mix(b, d, v) - sin(v * PI) * 0.16, 0]})
    }
  }
  for (let i = 0; i < 9; i++) dodaj('girlanda', 0, 0, 0, {r: 2.6, power: 1.2, halo: 0, przy: [-6 + i * 1.5, 0.5, 1.2]})
  return out
}
