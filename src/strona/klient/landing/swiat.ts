import {BufferAttribute, type BufferGeometry, InstancedMesh, Matrix4, Mesh, type Object3D, Quaternion, Scene, Vector3} from 'three'
import {statekType} from '../../../shared/catalog/statki.ts'
import {DEFAULT_HUMAN} from '../../../shared/ludzie.ts'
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
  crossingShape,
  propShape,
  stationShape,
  type TreeKind,
  treeShape
} from '../../../client/render/models/index.ts'
import {write} from '../../../client/render/models/napisy.ts'
import {stick} from '../../../client/render/models/tools.ts'
import {bell, BELLS} from '../../../client/render/models/track.ts'
import {Puffs} from '../../../client/render/puffs.ts'
import {Sky} from '../../../client/render/sky.ts'
import {statekParts, statekSeats, statekShape} from '../../../client/render/statki/index.ts'
import {ZANURZENIE} from '../../../client/render/torowisko.ts'
import {Fleet} from '../../../client/render/vehicles/fleet.ts'
import {WATER_LEVEL, WATER_MATERIAL} from '../../../client/render/water.ts'
import {rondo} from './drogi.ts'
import {bryla, chmura, droga, gladko, grunt, LAKA, linia, los, mix, Pociag, sklej, sprezyna, szum, tor, trasa} from './klocki.ts'
import type {Stan} from './rezyser.ts'
import {stroj} from './stroje.ts'

const {sin, cos, abs, max, min, PI, hypot, floor} = Math

/** Miejsce z papówką, od której zaczęło się to miasto, i tablica z jego nazwą */
const DOM = {x: 2.6, z: 1.15} as const
const TABLICA = {x: 1.06, z: 2.3} as const
/** Przy tablicy stoi ktoś, kto macha na pożegnanie */
const PRZY_TABLICY = {x: 1.82, z: 2.36} as const
const RONDO = {x: 0, z: 5} as const
/** Do tego miejsca od środka ronda ulicę rysuje warstwa ulic z gry */
const PRZY_RONDZIE = 2.5
/** Wieża staje okrakiem nad torem, bo na dole było już zajęte */
const WIEZA = {x: 10, z: 0} as const
const MIASTO = 27
/** Nabrzeże jest proste, a dalej na boki zaczyna się plaża */
const BRZEG = 13.8
const NABRZEZE = 17
/** Tu cumuje to, co gość wybrał w porcie */
const STATEK = {x: 0.4, z: 21} as const

const brzeg = (x: number): number => BRZEG + gladko(NABRZEZE + 1, 44, abs(x)) * (4 + szum(x * 0.05, 3) * 9)
const wysokosc = (x: number, z: number): number => {
  const d = hypot(x, z)
  const wGlab = gladko(12, -6, z)
  const pagorki = gladko(MIASTO + 3, 46, d) * (0.9 + szum(x * 0.05, z * 0.05) * 3.4) * gladko(1.4, 9, abs(z)) * wGlab
  const gory = gladko(50, 108, d) * (9 + szum(x * 0.035 + 7, z * 0.035) * 16) * wGlab
  const morze = gladko(0, mix(0.5, 7, gladko(NABRZEZE, 26, abs(x))), z - brzeg(x))
  return mix(max(-0.02, pagorki) + max(0, gory), -1.7, morze)
}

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
const z = <T>(lista: readonly T[], los: number): T => lista[floor(los * lista.length) % lista.length]!

export interface Swiat {
  readonly scene: Scene
  /** Ustawia świat na daną chwilę i zwraca lampy. Za dnia widać niższe miasto z portem, a przed świtem całą metropolię. */
  ustaw(s: Stan, noc: boolean): readonly Lamp[]
  /** Gdzie stoi postać gościa */
  readonly postac: {x: number; y: number; z: number}
  /** Długość wybranego statku, wygładzona: od niej zależy, jak daleko stoi kamera */
  readonly statek: {dlugosc: number}
}

/** Zielona tablica przy wjeździe do miejscowości */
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

let robota: Generator<void, Swiat> | null = null
let gotowy: Swiat | null = null

/** Port i finał stoją w jednym mieście, więc druga scena nie buduje go od nowa, nawet gdy pierwsza jest dopiero w połowie */
export function* swiat(pion: boolean): Generator<void, Swiat> {
  robota ??= zbuduj(pion)
  while (!gotowy) {
    const krok = robota.next()
    if (krok.done) gotowy = krok.value
    else yield
  }
  return gotowy
}

function* zbuduj(pion: boolean): Generator<void, Swiat> {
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

  /** To, co widać tylko za dnia albo tylko przed świtem */
  const naDzien: Object3D[] = []
  const naNoc: Object3D[] = []
  type Kiedy = 'dzien' | 'noc' | undefined
  const wstaw = <T extends Object3D>(o: T, kiedy?: Kiedy): T => {
    scene.add(o)
    if (kiedy) (kiedy === 'noc' ? naNoc : naDzien).push(o)
    return o
  }

  const zlecenia: (() => void)[] = []
  const geometrie = new Map<Shape, BufferGeometry>()
  const wbuduj = (s: Shape): BufferGeometry => {
    let g = geometrie.get(s)
    if (!g) geometrie.set(s, (g = s.build()))
    return g
  }
  const staw = (shape: () => Shape, x: number, zz: number, turn: number, kiedy?: Kiedy, skala = 1): void => {
    zlecenia.push(() => {
      const mesh = new Mesh(wbuduj(shape()), WORLD)
      mesh.castShadow = mesh.receiveShadow = true
      mesh.position.set(x, zz > BRZEG ? 0 : wysokosc(x, zz), zz)
      mesh.rotation.y = turn
      mesh.scale.setScalar(skala)
      wstaw(mesh, kiedy)
    })
  }
  const dom = (id: string, seed: number, ...reszta: [x: number, z: number, turn: number, kiedy?: Kiedy, skala?: number]): void =>
    staw(() => buildingShape(id, seed), ...reszta)

  // --- Podwórko przy przejeździe ---

  dom('papowka', 1, DOM.x, DOM.z, -0.42, undefined, 1.15)
  staw(() => propShape('koza', 0), 3.3, 2.75, -0.9)
  staw(() => propShape('ule', 0), 3.7, 1.2, 0.2)
  staw(() => propShape('lawka', 0), 2.75, 2.05, 0.3)
  staw(() => propShape('kapliczka', 1), -2.75, 2.3, 0.5)
  dom('ciucholand', 1, 1.12, -1.32, 0.16, undefined, 1.1)
  dom('luj-wita', 1, 2.95, -1.85, 0)
  staw(() => stationShape('rail-stacyjka', 1), -7.5, 0, 0)

  // --- Miasto na kwartałach 5 x 5; w metropolii niższe domy ustępują wieżowcom ---

  const zajete = (x: number, zz: number): boolean =>
    (x > -3 && x < 5 && zz > -3 && zz < 5) ||
    // Park przy rondzie zasłaniałby tramwaj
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
        const wieza = podWieza(x, zz)
        const wysoki = d > 6 && (zz < 3 || abs(x) > 9) && r2 < 0.55
        if (d < 19) {
          const kiedy = wieza || wysoki ? 'dzien' : undefined
          // Od strony morza domy są niskie, bo inaczej zasłoniłyby resztę
          if (zz > 5 && abs(x) < 9) dom(z(NISKIE, r), i + j + 9, x, zz, front, kiedy)
          else if (r < 0.3) dom(z(DUZE, r2), i + j + 12, x, zz, front, kiedy)
          else
            for (const [n, o] of [-0.5, 0.5].entries())
              dom(z(RYNEK, los(i * 3 + k, j * 5, n + 9)), i * 3 + j + n * 2 + 30, ...wBok(o, 0.45), front, kiedy)
        }
        if (wieza || !(wysoki || (d >= 19 && d < MIASTO))) continue
        if (wysoki && r > 0.34) dom(z(OLBRZYMY, los(i, j * 3 + k, 8)), i + k + 9, x, zz, front, 'noc')
        else if (wysoki) dom(z(WYSOKIE, los(i, j * 3 + k, 7)), i + k + 9, x, zz, front, 'noc', 1.12)
        else dom(r < 0.6 ? 'blok' : 'plytak', i + k + 9, x, zz, front, 'noc')
      }
    }
  dom('burdz-halina', 1, -31, -34, 0.4, 'noc')

  // --- Port ---

  for (const [id, x, zz, turn] of [
    ['stocznia', -6.7, 10.5, 0],
    ['kapitanat', -2.6, 11.95, 0],
    ['smazalnia-ryb', 2.2, 11.95, 0],
    ['tawerna', 4.6, 11.95, 0],
    ['dworzec-promowy', 8.4, 10.5, 0],
    ['terminal-kontenerowy', -13.1, 9.5, 0],
    ['latarnia-rozewie', 13, 11.95, 0],
    ['molo', 4.4, 16.7, PI],
    ['marina-jachtowa', 12, 17.2, PI],
    ['falochron', -12.5, 16.7, PI]
  ] as const)
    dom(id, 1, x, zz, turn)
  for (const zrob of zlecenia) {
    zrob()
    yield
  }
  const wieza = new Mesh(wbuduj(buildingShape('ajfel', 1)), WORLD)
  wieza.castShadow = wieza.receiveShadow = true
  wieza.position.set(WIEZA.x, 0, WIEZA.z)
  wstaw(wieza, 'noc')
  yield

  // --- Drzewa: te na obrzeżach ustępują potem wieżowcom ---

  interface Kopia {
    x: number
    z: number
    turn: number
    skala: number
  }
  const sadzonki = new Map<string, {geometry: BufferGeometry; kiedy: Kiedy; kopie: Kopia[]}>()
  const gatunki: TreeKind[] = ['lipa', 'dab', 'brzoza', 'swierk', 'topola', 'jablon', 'sosna']
  for (let i = 0; i < 640; i++) {
    const a = los(i, 1) * PI * 2
    const d = 5.4 + los(i, 2) ** 0.8 * 58
    const [x, zz] = [sin(a) * d, cos(a) * d]
    if (abs(zz) < 1.3 || abs(x) < 0.9 || zz > brzeg(x) - 0.8) continue
    const wMiescie = d < MIASTO + 1
    if (wMiescie && szum(x * 0.13, zz * 0.13) < -0.04) continue
    // Przed kamerą ma być pusto
    if (zz > 2 && x > -5 && x < 8.5 && zz < (x > 2 ? 13 : 9)) continue
    if (zz > 7 && abs(x) < NABRZEZE + 1) continue
    const przyUlicy = abs((((x % 5) + 5) % 5) - 0.75) < 0.2 && abs(zz % 5) > 0.9 && zz < 4
    const naStale = !wMiescie || przyUlicy
    if (!naStale && d < 19) continue
    const kiedy = naStale ? undefined : 'dzien'
    const g = d > 34 ? (i % 3 ? 'swierk' : 'sosna') : gatunki[i % gatunki.length]!
    const klucz = `${g}${i % 3}${kiedy}`
    let s = sadzonki.get(klucz)
    if (!s) sadzonki.set(klucz, (s = {geometry: treeShape(g, i % 3).build(), kiedy, kopie: []}))
    s.kopie.push({x, z: zz, turn: i, skala: przyUlicy ? 0.72 : 0.9 + los(i, 3) * 0.5})
  }
  const m4 = new Matrix4()
  const obrot = new Quaternion()
  const pionowo = new Vector3(0, 1, 0)
  const gdzie = new Vector3()
  const ile = new Vector3()
  for (const {geometry, kiedy, kopie} of sadzonki.values()) {
    const m = new InstancedMesh(geometry, WORLD, kopie.length)
    m.castShadow = m.receiveShadow = true
    m.frustumCulled = false
    kopie.forEach((k, i) => {
      obrot.setFromAxisAngle(pionowo, k.turn)
      m.setMatrixAt(i, m4.compose(gdzie.set(k.x, wysokosc(k.x, k.z), k.z), obrot, ile.setScalar(k.skala)))
    })
    wstaw(m, kiedy)
  }
  yield

  const chmury = Array.from({length: 13}, (_, i) => {
    const m = new Mesh(chmura(i + 20).build(), WORLD)
    m.position.set(0, 20 + (i % 4) * 4, -52 - (i % 3) * 14)
    m.scale.setScalar(3 + (i % 4) * 1.3)
    scene.add(m)
    return m
  })

  // --- Przejazd z otwartym szlabanem ---

  scene.add(bryla(crossingShape('A', false)))
  for (const b of BARRIERS.A) {
    const ramie = bryla(barrierArm(b.length))
    ramie.position.set(b.x, BARRIER_HEIGHT, b.z)
    ramie.rotation.set(0, b.turn, 1.42, 'YZX')
    scene.add(ramie)
  }
  for (const [x, y, zz] of BELLS.A) {
    const m = bryla(bell())
    m.position.set(x, y, zz)
    scene.add(m)
  }
  const szlak = linia(Array.from({length: 85}, (_, i): [number, number] => [i * 1.5 - 63, 0]))
  const szyny = new Batch()
  tor(szyny, szlak)
  sklej(scene, szyny)
  yield

  // --- Ulice ---

  const ulica = (x: number, zz: number, wzdluz: 'x' | 'z', zakres: readonly [number, number], kiedy?: Kiedy): void => {
    const s = new Shape()
    droga(s, wzdluz, 0, ...zakres, {pol: 0.34, chodnik: 0.16})
    const mesh = bryla(s, false)
    mesh.position.set(x, 0, zz)
    wstaw(mesh, kiedy)
  }
  // Przy rondzie i przejeździe ulica kończy się wcześniej
  ulica(0, 0, 'z', [0.62, RONDO.z - PRZY_RONDZIE])
  ulica(0, 0, 'z', [-5, -0.62])
  // W finale kamera stoi na rondzie, a jego latarnie zasłaniałyby wszystko
  ulica(0, 0, 'z', [RONDO.z - PRZY_RONDZIE, RONDO.z + PRZY_RONDZIE], 'noc')
  ulica(0, 0, 'z', [RONDO.z + PRZY_RONDZIE, 13.1])
  for (let j = -5; j < -1; j++) ulica(0, 0, 'z', [j * 5, j * 5 + 5])
  const kiedyUlica = (d: number): Kiedy => (d < 18 ? undefined : 'noc')
  for (let i = -5; i <= 5; i++)
    for (let j = -5; j <= 1; j++) {
      const d = hypot(i * 5, j * 5 + 2.5)
      if (i && d <= MIASTO) ulica(i * 5, j * 5 + 2.5, 'z', [-2.5, 2.5], kiedyUlica(d))
    }
  for (let i = -5; i < 5; i++)
    for (let j = -5; j <= 1; j++) {
      const d = hypot(i * 5 + 2.5, j * 5)
      const przyRondzie = j === 1 && (i === 0 || i === -1)
      if (j && d <= MIASTO && !przyRondzie) ulica(i * 5 + 2.5, j * 5, 'x', [-2.5, 2.5], kiedyUlica(d))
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
  scene.add(bryla(plyty))
  for (const x of [-5, 5]) {
    const m = bryla(new Shape().add(crossingShape('B', false)).add(plyty))
    m.position.x = x
    scene.add(m)
  }
  const {grupa, tory} = yield* rondo(MIASTO, 5)
  // Asfalt miasta leży o włos wyżej niż w grze
  for (const m of tory.children) {
    m.position.y = 0.004
    m.updateMatrix()
  }
  for (const m of [grupa, tory]) {
    m.position.set(RONDO.x, 0, RONDO.z)
    wstaw(m, 'dzien')
  }
  yield

  // --- Pociągi, tramwaj i auta ---

  const parowy = new Pociag(['pm36', 'wagon-ryflak', 'wagon-ryflak', 'wagon-ci28'], 3)
  const elektryczny = new Pociag(['en76'], 3)
  yield
  const tramwaj = new Pociag(['lodz-805na', 'lodz-805na'], 5)
  const ruch = Array.from({length: pion ? 14 : 26}, (_, i) => {
    const wzdluzX = i % 3 === 1
    const pas = wzdluzX ? -5 * (1 + (i % 3) + (i % 2)) : (i % 2 ? 5 : -5) * (1 + (floor(i / 2) % 3))
    const mesh = wstaw(bryla(carShape(i)))
    return {mesh, wzdluzX, pas, tempo: 1.1 + los(i, 42) * 0.7, faza: los(i, 43) * 50, tam: i % 4 < 2 ? 1 : -1}
  })
  yield
  const naSzlaku = trasa(szlak, 63)
  const poMiescie = trasa(
    linia(
      [
        [-MIASTO, RONDO.z],
        [MIASTO, RONDO.z]
      ],
      -ZANURZENIE
    ),
    MIASTO
  )

  // --- Morze i nabrzeże ---

  scene.add(morze())
  const beton = new Shape().look({season: 'odsniezany'})
  beton.box(0, -1.5, 13.75, NABRZEZE * 2, 1.535, 1.3, '#a7a49c', {top: '#cbc5b8'})
  for (let x = -NABRZEZE + 0.5; x < NABRZEZE; x += 1.15) {
    beton.cylinder(x, 0.035, 14.24, 0.035, 0.09, '#2a2f3d', {sides: 6})
    beton.box(x + 0.5, 0.036, 14.33, 0.56, 0.003, 0.09, '#f0bf2a')
  }
  scene.add(bryla(beton))
  const lod = wstaw(bryla(gora()))
  lod.scale.setScalar(1.15)
  const swiatelka = rozwies(wieza.geometry, pion)
  yield

  // --- Osoba, wybory gościa, statek ---

  const postac = new Actor(DEFAULT_HUMAN, 5)
  postac.yaw = 0.1
  postac.jump(2)
  let ubrana = 'jaskinia0'
  const tabliczka = bryla(tablica('GDZIEŚ DOLNE'))
  tabliczka.position.set(TABLICA.x, 0, TABLICA.z)
  tabliczka.rotation.y = 0.14
  tabliczka.scale.setScalar(0.86)
  scene.add(tabliczka)

  const port = {id: '', od: -99, mesh: null as Mesh | null, dziob: [0, 0, 0] as readonly [number, number, number]}
  const statek = {dlugosc: 14}
  const miejscePostaci = {x: 0, y: 0, z: 0}
  let czas = 0

  function przebierz({gosc}: Stan): void {
    const klucz = `${gosc.stroj}${gosc.stroj === 'los' ? gosc.los : 0}`
    if (klucz === ubrana) return
    ubrana = klucz
    postac.dress({...DEFAULT_HUMAN, wear: stroj(gosc.stroj, gosc.los)})
  }

  function jezdza({t, dt}: Stan, noc: boolean, lampy: Lamp[]): void {
    fleet.begin()
    if (noc) {
      elektryczny.rysuj(fleet, naSzlaku, ((t * 6 + 30) % 110) - 50, {czas: t})
      lampy.push({...elektryczny.reflektor(), y: 0.4, floor: 0})
    } else {
      parowy.rysuj(fleet, naSzlaku, ((t * 4.2 + 30) % 96) - 42, {czas: t})
      if (dt) parowy.dymi(puffs, dt, 4.2)
      // W finale tramwaj jechałby między kamerą a szlabanem
      tramwaj.rysuj(fleet, poMiescie, ((t * 4.6 + 8) % 60) - 30, {czas: t})
    }
    fleet.end()

    const zasieg = noc ? 24 : 14
    for (const c of ruch) {
      const widac = abs(c.pas) < zasieg
      c.mesh.visible = widac
      if (!widac) continue
      // Od południa ulice kończą się przed portem
      const [od, dokad] = c.wzdluzX ? [-zasieg, zasieg] : [-zasieg, 4.2]
      const g = ((((t * c.tempo + c.faza) * c.tam) % (dokad - od)) + dokad - od) % (dokad - od)
      const v = g + od
      const bok = 0.17 * c.tam
      if (c.wzdluzX) c.mesh.position.set(v, 0.033, c.pas + bok)
      else c.mesh.position.set(c.pas - bok, 0.033 + (abs(v) < 0.5 ? 0.075 : 0), v)
      c.mesh.rotation.y = c.wzdluzX ? (c.tam > 0 ? 0 : PI) : c.tam > 0 ? -PI / 2 : PI / 2
      c.mesh.scale.setScalar(max(0.01, min(1, (dokad - v) / 0.6, (v - od) / 0.6)))
      if (noc && !pion)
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

  function naMorzu({t, dt, gosc}: Stan): Mesh {
    if (port.id !== gosc.statek) {
      const typ = statekType(gosc.statek)
      if (port.mesh) scene.remove(port.mesh)
      port.mesh = new Mesh(wbuduj(statekShape(typ.id, typ.colors[0]!)), WORLD)
      port.mesh.castShadow = port.mesh.receiveShadow = true
      scene.add(port.mesh)
      port.od = port.id && dt ? czas : -99
      port.id = typ.id
      const miejsca = statekSeats(typ.id)
      const m = miejsca[miejsca.length > 2 ? 1 : 0]!
      port.dziob = typ.id === 'titanik' ? [6.46, 1.2, 0] : [m.x, m.y - (m.sit ? 0.05 : 0), m.z]
    }
    const mesh = port.mesh!
    const typ = statekType(port.id)
    statek.dlugosc += (typ.length - statek.dlugosc) * (dt ? 1 - Math.exp(-dt * 3) : 1)
    lod.visible = port.id === 'titanik'
    const w = czas - port.od
    const wpada = sprezyna(min(1, w / 0.55))
    const wedlug = port.id === 'zakleszczony' ? -0.62 : 0
    const kolysze = min(1, 3 / typ.length)
    mesh.position.set(
      STATEK.x + (typ.length > 8 ? 0 : 1.5),
      WATER_LEVEL + sin(t * 0.9) * 0.018 + (1 - wpada) * 2.4,
      STATEK.z - (typ.length > 8 ? 0 : 1.2) - (wedlug ? 1.2 : 0)
    )
    mesh.rotation.set(sin(t * 0.8) * 0.03 * kolysze, wedlug, sin(t * 1.1) * 0.025 * kolysze)
    mesh.scale.setScalar(max(0.01, 0.6 + 0.4 * wpada))
    if (dt && w > 0.3 && w - dt <= 0.3)
      for (let i = 0; i < 26; i++) {
        const a = (i / 26) * PI * 2
        puffs.add(mesh.position.x + (cos(a) * typ.length) / 2, -0.15, mesh.position.z + sin(a) * (0.4 + typ.width / 2), {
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
    mesh.updateMatrixWorld()
    if (dt && Math.random() < 0.28)
      for (const c of statekParts(typ.id, typ.colors[0]!)) {
        if (c.kind !== 'dym' || Math.random() < 0.4) continue
        const p = gdzie.set(c.x, c.y, c.z).applyMatrix4(mesh.matrixWorld)
        puffs.add(p.x, p.y, p.z, {color: '#e9e4de', size: 0.2, grow: 3.4, life: 3, vy: 0.8, vx: -0.5})
      }
    return mesh
  }

  function osoba({t, dt}: Stan, noc: boolean, mesh: Mesh): void {
    const p = gdzie.set(...port.dziob).applyMatrix4(mesh.matrixWorld)
    const d: Doing = noc
      ? {...PRZY_TABLICY, y: 0, yaw: 0.1, speed: 0}
      : {x: p.x, y: p.y, z: p.z, yaw: PI / 2 + mesh.rotation.y - (port.id === 'titanik' ? 0.5 : 0.9), speed: 0}
    const naDziobie = !noc && port.id === 'titanik'
    // Co kilka sekund pomacha, żeby nikt nie pomyślał, że to manekin
    if (!naDziobie && dt && floor(t / 4.6) !== floor((t - dt) / 4.6)) postac.gesture('macha')
    postac.update(dt, d)
    if (naDziobie) {
      const wieje = sin(t * 2.2) * 0.05
      postac.freeze(q => q.arm(1, 0.16, 1.52 + wieje, 0.08).arm(-1, 0.16, 1.52 - wieje, 0.08))
    }
    Object.assign(miejscePostaci, {x: d.x, y: d.y, z: d.z})
    cast.begin()
    postac.draw(cast, d)
    cast.end(dt)
  }

  function ustaw(s: Stan, noc: boolean): readonly Lamp[] {
    czas += s.dt
    const lampy: Lamp[] = []
    for (const o of naDzien) o.visible = !noc
    for (const o of naNoc) o.visible = noc
    przebierz(s)
    jezdza(s, noc, lampy)
    const mesh = naMorzu(s)
    if (noc)
      for (const {lampa, przy} of swiatelka) {
        if (przy) {
          if (port.id !== 'titanik') continue
          const p = gdzie.set(...przy).applyMatrix4(mesh.matrixWorld)
          Object.assign(lampa, {x: p.x, y: p.y, z: p.z})
        }
        lampy.push(lampa)
      }
    osoba(s, noc, mesh)
    chmury.forEach((m, i) => (m.position.x = ((((i * 21 + s.t * 0.35) % 190) + 190) % 190) - 95))
    puffs.update(s.dt)
    return lampy
  }

  return {scene, ustaw, statek, postac: miejscePostaci}
}

// --- Światełka ---

interface Lampka {
  lampa: Lamp
  /** Wisi na statku, w jego układzie */
  przy?: readonly [number, number, number]
}

function rozwies(wieza: BufferGeometry, pion: boolean): Lampka[] {
  const out: Lampka[] = []
  const dodaj = (rodzaj: 'ulica' | 'inne', x: number, y: number, zz: number, o: Partial<Lamp> & {przy?: Lampka['przy']} = {}): void => {
    const {przy, ...lampa} = o
    const color = rodzaj === 'ulica' ? '#ffc877' : out.length % 5 ? '#ffd690' : '#fff3d6'
    out.push({lampa: {x, y, z: zz, floor: 0, r: 0, halo: 0.42, color, power: 1, ...lampa}, ...(przy && {przy})})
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
      dodaj('inne', x + k * krok, 0.8 - sin(k * PI) * 0.24, 14.05, {halo: 0.4})
    }
  }
  for (let i = 0; i < 9; i++)
    for (const b of [-0.45, 0.45]) dodaj('inne', 4.4 + b, 0.72, 14.6 + i * 0.5, {halo: 0.26, r: i % 3 ? 0 : 2.2, power: 1.1})
  // Światełka siedzą dokładnie na kratownicy, bo miejsca bierze się z jej własnych rogów
  const p = wieza.getAttribute('position')
  const rogi = p.count
  const ileNaWiezy = pion ? 150 : 320
  for (let i = 0; i < ileNaWiezy; i++) {
    const k = floor(los(i, 91) * rogi)
    const y = p.getY(k)
    if (y < 0.4) continue
    dodaj('inne', WIEZA.x + p.getX(k), y, WIEZA.z + p.getZ(k), {halo: 0.6 + los(i, 92) * 0.4})
  }
  for (const a of [-1, 1]) for (const b of [-1, 1]) dodaj('inne', WIEZA.x + a * 2.6, 1.2, WIEZA.z + b * 2.6, {r: 5, power: 2.4, halo: 0})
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
      dodaj('inne', 0, 0, 0, {halo: 0.42, przy: [mix(a, c, v), mix(b, d, v) - sin(v * PI) * 0.16, 0]})
    }
  }
  for (let i = 0; i < 9; i++) dodaj('inne', 0, 0, 0, {r: 2.6, power: 1.2, halo: 0, przy: [-6 + i * 1.5, 0.5, 1.2]})
  return out
}
