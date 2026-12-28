import {type BufferGeometry, Group, InstancedMesh, Matrix4, Mesh, Quaternion, Scene, Vector3} from 'three'
import {Batch, settle} from '../../../client/render/batch.ts'
import {Actor, type Doing} from '../../../client/render/chars/actor.ts'
import {Cast} from '../../../client/render/chars/cast.ts'
import {Shape, WORLD} from '../../../client/render/kit.ts'
import type {Lamp} from '../../../client/render/lamps.ts'
import {
  buildingShape,
  carShape,
  crossingShape,
  propShape,
  stationShape,
  type TreeKind,
  treeShape
} from '../../../client/render/models/index.ts'
import {cropShape} from '../../../client/render/models/nature.ts'
import {write} from '../../../client/render/models/napisy.ts'
import {weeds, WEEDS} from '../../../client/render/models/rails.ts'
import {Puffs} from '../../../client/render/puffs.ts'
import {Sky} from '../../../client/render/sky.ts'
import {Fleet} from '../../../client/render/vehicles/fleet.ts'
import {bryla, chmura, droga, gladko, grunt, LAKA, linia, los, mix, Pociag, sprezyna, szum, tor, trasa} from './klocki.ts'
import {DZIEN, mieszaj, type Nastroj, NOC, RANEK, ZLOTA} from './plan.ts'
import type {Budowa, Scena} from './rezyser.ts'

const {sin, cos, abs, max, min, PI, hypot, floor} = Math

/** Bohaterka rozdziału: działka, od której wszystko się zaczyna */
const DZIALKA = [2.5, 2.7] as const
const MIASTO = 27

const wysokosc = (x: number, z: number): number => {
  const d = hypot(x, z)
  const pagorki = gladko(MIASTO + 3, 46, d) * (0.9 + szum(x * 0.05, z * 0.05) * 3.4) * gladko(1.4, 9, abs(z))
  const gory = gladko(52, 110, d) * (9 + szum(x * 0.035 + 7, z * 0.035) * 16)
  return max(-0.02, pagorki) + max(0, gory)
}

/** Dom, który rośnie i znika przy podanym przewinięciu */
interface Budynek {
  mesh: Mesh
  od: number
  dokad: number
  stoi: boolean
}

const WIES = ['dom', 'chalupa', 'holenderski', 'dom', 'papowka', 'dom', 'goralski', 'blaszak', 'szopadeski', 'dom'] as const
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

/** Kamera z daleka patrzy na coraz większe miasto: [przewinięcie, azymut, kąt w górę, odległość, cel x, y, z] */
type Klucz = readonly [number, number, number, number, number, number, number]
const POZIOMO: readonly Klucz[] = [
  [0.08, 24, 3.5, 5.8, 1.75, 1.12, 2.4],
  [0.29, 34, 5, 6.6, 1.6, 1.24, 2.2],
  [0.5, 40, 9, 15.5, -1.4, 2.15, 0.8],
  [0.7, 30, 8, 25, -4, 3.7, 0],
  [0.95, 4, 1.5, 31, -5.6, 6.9, 0]
]
const PIONOWO: readonly Klucz[] = [
  [0.08, 20, 5, 6.4, 2.5, 0.78, 2.4],
  [0.29, 30, 7, 7, 2.5, 0.8, 2.4],
  [0.5, 40, 12, 17, 0.9, 0.9, 0.8],
  [0.7, 30, 11, 27, 0, 1.6, 0],
  [0.95, 5, 0.5, 42, 0, 8.6, 0]
]

function kamera(klucze: readonly Klucz[], p: number): Klucz {
  let i = 1
  while (i < klucze.length - 1 && klucze[i]![0] < p) i++
  const [a, b] = [klucze[i - 1]!, klucze[i]!]
  const t = gladko(a[0] + 0.045, b[0] - 0.045, p)
  const out = a.map((v, k) => mix(v, b[k]!, t)) as unknown as [number, number, number, number, number, number, number]
  // Odległość mnoży się, a nie dodaje, więc odjazd ma stałe tempo
  out[3] = a[3] * (b[3] / a[3]) ** t
  return out
}

const POPOLUDNIE: Nastroj = {...mieszaj(DZIEN, ZLOTA, 0.42), azymut: -52, wysokosc: 28, gora: '#4f9ade', dol: '#fbe3c2'}
const ZACHOD: Nastroj = {...ZLOTA, azymut: -60, wysokosc: 17}
/** Niebo jeszcze świeci na dole, a miasto już całe w oknach */
const WIECZOR: Nastroj = {
  ...NOC,
  azymut: -50,
  wysokosc: 34,
  slonce: '#a9a6ff',
  moc: 1.5,
  niebo: '#7d86d6',
  ziemia: '#7a5a8a',
  tlo: 1.55,
  gora: '#12298a',
  dol: '#eba387',
  noc: 0.95,
  ekspozycja: 1.16,
  blask: 0.62
}

function pora(p: number): Nastroj {
  if (p < 0.46) return mieszaj({...RANEK, azymut: -52, gora: '#3f97e8'}, {...DZIEN, azymut: -44}, gladko(0.1, 0.46, p))
  if (p < 0.74) return mieszaj({...DZIEN, azymut: -44}, POPOLUDNIE, gladko(0.5, 0.7, p))
  return p < 0.85 ? mieszaj(POPOLUDNIE, ZACHOD, gladko(0.74, 0.84, p)) : mieszaj(ZACHOD, WIECZOR, gladko(0.85, 0.94, p))
}

export const imperium: Budowa = function* (pion) {
  const scene = new Scene()
  new Sky(scene)
  const fleet = new Fleet(scene)
  const puffs = new Puffs(scene)
  const cast = new Cast(scene)
  const budynki: Budynek[] = []
  const odlozone: (() => void)[] = []

  scene.add(
    bryla(
      grunt(
        wysokosc,
        [-150, 150],
        [-150, 90],
        [2, 2],
        () => ({...LAKA, skala: ['#8f8a86', '#9b958f', '#837e7c'], szczyt: ['#f4f8fc', '#e6eef6'], progi: [8.5, 15]}),
        0.9
      ),
      false
    )
  )
  yield

  const staw = (shape: Shape, x: number, zz: number, turn: number, od: number, dokad = 2, skala = 1): void => {
    odlozone.push(() => {
      const b = new Batch()
      b.add(shape, 0, 0, 0)
      const mesh = settle(new Mesh(b.build()!, WORLD))
      mesh.matrixAutoUpdate = true
      mesh.castShadow = mesh.receiveShadow = true
      mesh.position.set(x, wysokosc(x, zz), zz)
      mesh.rotation.y = turn
      mesh.userData.skala = skala
      mesh.visible = false
      scene.add(mesh)
      budynki.push({mesh, od, dokad, stoi: false})
    })
  }

  // --- Działka od początku do końca ---

  const [dx, dz] = DZIALKA
  const tabliczka = new Shape()
  for (const x of [-0.24, 0.24]) tabliczka.box(x, 0, 0, 0.035, 0.52, 0.035, '#8a5f35')
  tabliczka.bevel(0, 0.3, 0.02, 0.68, 0.32, 0.03, '#ffc83d', {r: 0.012, bottom: true})
  write(tabliczka, 0, 0, 0.51, 0.036, 'NA SPRZEDAŻ', 0.085, '#1b2338', {bold: 1.3, fit: 0.58})
  write(tabliczka, 0, 0, 0.38, 0.036, 'WIDOK GRATIS', 0.05, '#b13425', {bold: 1.2, fit: 0.52})
  staw(tabliczka, dx - 0.1, dz + 0.5, 0.35, -1, 0.17)
  staw(buildingShape('papowka', 1), dx, dz - 0.1, 0.42, 0.185, 0.76, 1.15)
  staw(propShape('krowa', 1), dx - 1.35, dz - 0.35, 0.5, -1, 0.44)
  staw(propShape('krowa', 2), dx + 2.2, dz - 1.6, 2.6, -1, 0.4)
  staw(propShape('stog', 0), dx + 1.7, dz - 0.7, 0, -1, 0.4)
  staw(propShape('bocian', 0), dx - 3.6, dz - 0.5, 0.4, -1, 0.56)
  staw(propShape('strach', 0), dx + 3.4, dz + 0.4, -0.4, -1, 0.38)
  staw(propShape('lawka', 0), dx - 0.72, dz + 0.42, 0.7, 0.2, 0.74)
  staw(propShape('koza', 0), dx + 0.95, dz + 0.45, -0.9, 0.215, 0.6)
  staw(propShape('ule', 0), dx + 1.2, dz - 0.35, 0.2, 0.225, 0.6)
  staw(propShape('kapliczka', 1), dx - 1.7, dz + 1.0, 0.3, 0.23, 0.7)
  for (let i = 0; i < 5; i++) staw(cropShape(i % 2 ? 'rzepak' : 'kapusta', i), 5 + (i % 3), 5.6 + floor(i / 3), 0, 0.35 + i * 0.008, 0.6)

  // --- Miasto: kwartały 5 x 5, ulice pomiędzy ---

  /** Pod wieżą i na osi, z której się ją ogląda, miasto ustępuje ogrodom */
  const wieza = (a: number, b: number): boolean => abs(a) < 4.2 && b > -4.2 && b < 27
  for (let i = -6; i < 6; i++) {
    for (let j = -6; j < 6; j++) {
      const [cx, cz] = [2.5 + i * 5, 2.5 + j * 5]
      const d = hypot(cx, cz)
      if (d > MIASTO + 2) continue
      for (let k = 0; k < 4; k++) {
        const [x, zz] = [cx + (k & 1 ? 1.08 : -1.08), cz + (k & 2 ? 1.08 : -1.08)]
        const r = los(i * 12 + j, k, 5)
        const r2 = los(i * 12 + j, k, 6)
        const srodek = hypot(x, zz)
        if (abs(x + 7.5) < 2 && zz > 0 && zz < 2.4) continue
        const naDzialce = hypot(x - dx, zz - dz) < 1.7
        // Front do najbliższej ulicy
        const front = abs(r - 0.5) < 0.25 ? (k & 2 ? 0 : PI) : k & 1 ? PI / 2 : -PI / 2
        const znika = wieza(x, zz) ? 0.8 : 2
        const wsiOd = 0.36 + srodek * 0.009 + r2 * 0.03
        const miastoOd = 0.56 + srodek * 0.0055 + r2 * 0.03
        const wysokieOd = 0.765 + srodek * 0.004 + r2 * 0.035
        const wysoki = srodek > 6 && (zz < 3 || abs(x) > 9) && r2 < 0.55
        if (srodek < 10.5 && !naDzialce) {
          const pary = r > 0.35 ? [-0.52, 0.52] : [0]
          for (const [n, o] of pary.entries()) {
            const wBok = front === 0 || front === PI ? [o, 0] : [0, o]
            staw(
              buildingShape(z(WIES, los(i * 7 + k, j, n + 1)), i * 5 + j + n),
              x + wBok[0]!,
              zz + wBok[1]!,
              front,
              wsiOd + n * 0.012,
              min(znika, miastoOd + 0.006)
            )
          }
        }
        const ogrod = wieza(x, zz)
        if (srodek < 19 && !naDzialce) {
          const koniec = ogrod ? 0.785 + srodek * 0.001 : wysoki ? wysokieOd + 0.004 : 2
          // Przed działką stoi tylko to, co jej nie zasłoni
          if (x > 0 && x < 9 && zz > 5 && zz < 11) staw(buildingShape(r < 0.5 ? 'park' : 'targ', i + j), x, zz, front, miastoOd, koniec)
          else if (r < 0.3) staw(buildingShape(z(DUZE, r2), i + j), x, zz, front, miastoOd, koniec)
          else
            for (const [n, o] of [-0.5, 0.5].entries()) {
              const wBok = front === 0 || front === PI ? [o, 0.45 * cos(front)] : [0.45 * sin(front), o]
              staw(
                buildingShape(z(RYNEK, los(i * 3 + k, j * 5, n + 9)), i * 3 + j + n * 2),
                x + wBok[0]!,
                zz + wBok[1]!,
                front,
                miastoOd + n * 0.01,
                koniec
              )
            }
        }
        if (!ogrod && (wysoki || (srodek >= 19 && srodek < MIASTO))) {
          const duzy = wysoki && r > 0.34
          if (duzy) staw(buildingShape(z(OLBRZYMY, los(i, j * 3 + k, 8)), i + k), x, zz, front, wysokieOd, 2, 1.0)
          else if (wysoki) staw(buildingShape(z(WYSOKIE, los(i, j * 3 + k, 7)), i + k), x, zz, front, wysokieOd, 2, 1.12)
          else staw(buildingShape(r < 0.6 ? 'blok' : 'plytak', i + k), x, zz, front, wysokieOd, 2)
        }
      }
    }
    yield
  }
  staw(buildingShape('burdz-halina', 1), -34, -38, 0.4, 0.87, 2, 1)
  staw(buildingShape('ajfel', 1), 0, 0, 0, 0.815, 2)
  staw(stationShape(2, 'rail', 1), -7.5, 0, 0, 0.4, 0.6)
  staw(stationShape(4, 'rail', 1), -7.5, 0, 0, 0.6, 2, 1)
  for (const zrob of odlozone) {
    zrob()
    if (budynki.length % 6 === 0) yield
  }
  const ajfel = budynki.find(b => b.od === 0.815)!

  // --- Tor, ulice i zieleń ---

  const things = new Batch()
  const line = linia([
    [-62, 0],
    [-31, 0],
    [0, 0],
    [31, 0],
    [62, 0]
  ])
  tor(things, line)
  const szyny = new Group()
  for (const g of things.pieces()) {
    const m = settle(new Mesh(g, WORLD))
    m.castShadow = m.receiveShadow = true
    szyny.add(m)
  }
  scene.add(szyny)
  yield
  const ulice: {mesh: Mesh; od: number}[] = []
  const ulica = (x: number, zz: number, wzdluz: 'x' | 'z', od: number, polna: boolean): void => {
    const s = new Shape()
    if (polna) droga(s, wzdluz, 0, -2.5, 2.5, {pol: 0.24, chodnik: 0, linie: false, barwa: '#b8a27a'})
    else droga(s, wzdluz, 0, -2.5, 2.5, {pol: 0.34, chodnik: 0.16})
    const mesh = bryla(s, false)
    mesh.position.set(x, -0.2, zz)
    scene.add(mesh)
    ulice.push({mesh, od})
  }
  for (let i = -5; i <= 5; i++)
    for (let j = -5; j <= 5; j++) {
      const [a, b] = [i * 5, j * 5 + 2.5]
      const d = hypot(a, b)
      if (d > MIASTO) continue
      const od = d < 9 ? 0.55 + d * 0.004 : d < 18 ? 0.57 + d * 0.0055 : 0.75 + d * 0.004
      ulica(a, b, 'z', od, false)
      if (i) ulica(b, a, 'x', od, false)
      if (d < 9) {
        ulica(a, b, 'z', 0.33 + d * 0.006, true)
        if (i) ulica(b, a, 'x', 0.33 + d * 0.006, true)
      }
    }
  const przejazdy = [-5, 0, 5].map(x => {
    const s = new Shape().add(crossingShape(x ? 'B' : 'A', false))
    for (const [o, w] of [
      [0, 0.24],
      [-0.3, 0.2],
      [0.3, 0.2]
    ] as const)
      s.box(0, 0.03, o, 0.72, 0.078, w, '#85878f', {top: '#9a9ca5'})
    const m = bryla(s)
    m.position.set(x, 0, 0)
    scene.add(m)
    return m
  })
  yield

  // Drzewa ustępują miastu od środka
  const sadzonki = new Map<
    string,
    {geometry: BufferGeometry; kopie: {x: number; z: number; turn: number; skala: number; dokad: number; od: number}[]}
  >()
  const posadz = (klucz: string, shape: () => Shape, x: number, zz: number, turn: number, skala: number, dokad: number, od = -1): void => {
    let s = sadzonki.get(klucz)
    if (!s) sadzonki.set(klucz, (s = {geometry: shape().build(), kopie: []}))
    s.kopie.push({x, z: zz, turn, skala, dokad, od})
  }
  const gatunki: TreeKind[] = ['lipa', 'dab', 'brzoza', 'swierk', 'topola', 'jablon', 'sosna']
  for (let i = 0; i < 620; i++) {
    const a = los(i, 1) * PI * 2
    const d = 5 + los(i, 2) ** 0.8 * 58
    const [x, zz] = [sin(a) * d, cos(a) * d]
    if (abs(zz) < 1.3) continue
    const wMiescie = d < MIASTO + 1
    if (wMiescie && szum(x * 0.13, zz * 0.13) < -0.04) continue
    // Kilka drzew zostaje między domami, tuż przy krawężniku
    const przyUlicy = abs((((x % 5) + 5) % 5) - 0.75) < 0.2 && abs(zz % 5) > 0.9
    const dokad = !wMiescie || przyUlicy ? 2 : d < 11 ? 0.35 + d * 0.009 : d < 19 ? 0.555 + d * 0.0055 : 0.76 + d * 0.004
    const g = d > 34 ? (i % 3 ? 'swierk' : 'sosna') : gatunki[i % gatunki.length]!
    posadz(`${g}${i % 3}`, () => treeShape(g, i % 3), x, zz, i, przyUlicy ? 0.72 : 0.9 + los(i, 3) * 0.5, dokad)
  }
  for (let i = 0; i < 130; i++) {
    const [x, zz] = [dx + (los(i, 11) - 0.5) * 9, dz + (los(i, 12) - 0.42) * 6]
    if (abs(zz) < 0.9 || hypot(x - dx, zz - dz) < 0.75) continue
    if (i % 6 === 0) posadz('krzak', () => treeShape('krzak', 1), x, zz, i, 0.3, 0.42)
    else posadz(`zielsko${i % WEEDS}`, () => weeds(i % WEEDS), x, zz, i, 0.8 + los(i, 13) * 0.8, 0.5)
  }
  // Aleja do wieży: dwa równe rzędy, bo ogrodnik miał linijkę
  for (let i = 0; i < 18; i++)
    for (const bok of [-1, 1])
      for (const rzad of [1.05, 2.9]) {
        const zz = 4.6 + i * 1.15
        if (abs((zz % 5) - 0) < 0.6 || abs((zz % 5) - 5) < 0.6) continue
        posadz(
          `aleja${i % 2}`,
          () => treeShape(i % 2 ? 'lipa' : 'kwitnacy', i % 2),
          bok * rzad,
          zz,
          i,
          i % 2 ? 0.62 : 0.8,
          2,
          0.83 + i * 0.002
        )
      }
  const las = [...sadzonki.values()].map(({geometry, kopie}) => {
    const m = new InstancedMesh(geometry, WORLD, kopie.length)
    m.castShadow = m.receiveShadow = true
    m.frustumCulled = false
    scene.add(m)
    return {m, kopie}
  })
  yield

  const chmury = Array.from({length: 12}, (_, i) => {
    const m = new Mesh(chmura(i + 20).build(), WORLD)
    m.position.set(0, 20 + (i % 4) * 4, -52 - (i % 3) * 14)
    m.scale.setScalar(3 + (i % 4) * 1.3)
    scene.add(m)
    return m
  })

  // --- Ruch ---

  const auta = Array.from({length: pion ? 16 : 28}, (_, i) => {
    const mesh = bryla(carShape(i))
    scene.add(mesh)
    const pas = (floor(los(i, 41) * 9) - 4) * 5
    return {mesh, wzdluzX: i % 2 === 1 && pas !== 0, pas, tempo: 1.1 + los(i, 42) * 0.7, faza: los(i, 43) * 50, tam: i % 4 < 2 ? 1 : -1}
  })
  const gospodarz = new Actor({animal: 'szop', fur: 0, hat: 'slomkowy', glasses: 'brak', outfit: 'szalik'}, 3)
  const gospodarzStoi: Doing = {x: dx + 0.52, y: 0, z: dz + 0.72, yaw: 0.45, speed: 0}
  gospodarz.yaw = 0.45
  gospodarz.jump(2)
  gospodarz.gesture('macha')
  const pompuja = [0, 1].map(
    i => new Actor({animal: i ? 'zaba' : 'dzik', fur: i, hat: i ? 'beret' : 'kask', glasses: 'brak', outfit: 'brak'}, 9 + i)
  )
  yield
  const drezyna = new Pociag(['drezyna'], 1)
  const parowoz = new Pociag(['ty2', 'wagon-ci28', 'wagon-ryflak', 'wagon-ci28'], 2)
  const nowy = new Pociag(['en76'], 3)
  yield
  const szlak = trasa(line, 62)

  const m4 = new Matrix4()
  const kat = new Quaternion()
  const gora = new Vector3(0, 1, 0)
  const gdzie = new Vector3()
  const ile = new Vector3()
  let posadzone = -9

  const klatka: Scena['klatka'] = s => {
    const {t, dt, p} = s
    const lampy: Lamp[] = []
    for (const b of budynki) {
      const rosnie = b.od < 0 ? 1 : sprezyna((p - b.od) / 0.034)
      const maleje = 1 - gladko(0, 0.018, p - b.dokad)
      const skala = rosnie * maleje
      const stoi = skala > 0.01
      b.mesh.visible = stoi
      if (!stoi) {
        b.stoi = false
        continue
      }
      const k = b.mesh.userData.skala as number
      if (b === ajfel) {
        // Wieża wyjeżdża z ziemi, bo nikt nie wie, jak ją naprawdę postawiono
        const w = gladko(0, 1, (p - b.od) / 0.085)
        b.mesh.position.y = -17 * (1 - w)
        if (dt && w > 0 && w < 1 && Math.random() < 0.7) {
          const a = Math.random() * PI * 2
          puffs.add(cos(a) * 3.4, 0.2, sin(a) * 3.4, {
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
      b.mesh.scale.set(k * (0.55 + 0.45 * skala) * min(1, skala * 4), k * skala, k * (0.55 + 0.45 * skala) * min(1, skala * 4))
      if (!b.stoi && dt && b.od > 0 && p - b.od < 0.05) {
        const {x, z: zz} = b.mesh.position
        for (let i = 0; i < 5; i++)
          puffs.add(x + (Math.random() - 0.5), 0.1, zz + (Math.random() - 0.5), {
            color: '#d9cfbd',
            size: 0.22,
            grow: 2.6,
            life: 0.8,
            vy: 0.7
          })
      }
      b.stoi = true
    }
    for (const u of ulice) u.mesh.position.y = -0.2 * (1 - gladko(0, 0.02, p - u.od))
    for (const m of przejazdy) m.visible = p > 0.585
    if (abs(p - posadzone) > 0.0008) {
      posadzone = p
      for (const {m, kopie} of las) {
        kopie.forEach((k, i) => {
          const skala = k.skala * (1 - gladko(0, 0.02, p - k.dokad)) * (k.od < 0 ? 1 : sprezyna((p - k.od) / 0.03))
          kat.setFromAxisAngle(gora, k.turn)
          m.setMatrixAt(i, m4.compose(gdzie.set(k.x, wysokosc(k.x, k.z), k.z), kat, ile.setScalar(max(0.0001, skala))))
        })
        m.instanceMatrix.needsUpdate = true
      }
    }
    szyny.position.y = -0.4 * (1 - gladko(0.3, 0.345, p))

    fleet.begin()
    cast.begin()
    if (p > 0.34 && p < 0.545) {
      const g = ((t * 2.3 + 12) % 34) - 16
      drezyna.rysuj(fleet, szlak, g, {czas: t})
      pompuja.forEach((a, i) => {
        const d: Doing = {
          x: g - (i ? 0.12 : 0.78),
          y: 0.315,
          z: 0,
          speed: 0,
          yaw: i ? -PI / 2 : PI / 2,
          half: i === 1,
          seat: 'pompuje',
          haul: 3.4
        }
        a.yaw = d.yaw!
        a.update(dt, d)
        a.draw(cast, d)
      })
    } else if (p >= 0.545 && p < 0.79) {
      const g = ((t * 4.2 + 44) % 84) - 38
      parowoz.rysuj(fleet, szlak, g, {czas: t})
      if (dt) parowoz.dymi(puffs, dt, 4.2)
    } else if (p >= 0.79) {
      const g = ((t * 6 + 52) % 96) - 46
      nowy.rysuj(fleet, szlak, g, {czas: t})
      lampy.push(nowy.reflektor())
    }
    fleet.end()

    if (p < 0.6) {
      if (dt && floor(t / 4.2) !== floor((t - dt) / 4.2)) gospodarz.gesture(p > 0.18 ? 'tanczy' : 'macha')
      gospodarz.update(dt, gospodarzStoi)
      gospodarz.draw(cast, gospodarzStoi)
    }
    cast.end(dt)

    const zasieg = p < 0.74 ? 9 : 9 + gladko(0.74, 0.9, p) * 15
    for (const a of auta) {
      const jest = p > 0.6 && abs(a.pas) < zasieg
      a.mesh.visible = jest
      if (!jest) continue
      const g = ((((t * a.tempo + a.faza) * a.tam) % (zasieg * 2)) + zasieg * 2) % (zasieg * 2)
      const v = g - zasieg
      const bok = 0.17 * a.tam
      const k = sprezyna(min(1, (p - 0.6) / 0.03))
      if (a.wzdluzX) a.mesh.position.set(v, 0.033, a.pas + bok)
      else a.mesh.position.set(a.pas - bok, 0.033 + (abs(v) < 0.5 ? 0.09 : 0), v)
      a.mesh.rotation.y = a.wzdluzX ? (a.tam > 0 ? 0 : PI) : a.tam > 0 ? -PI / 2 : PI / 2
      a.mesh.scale.setScalar(k)
      if (p > 0.8 && !pion)
        lampy.push({
          x: a.mesh.position.x,
          z: a.mesh.position.z,
          r: 2.4,
          color: '#ffe9b8',
          power: 1.3,
          angle: a.wzdluzX ? (a.tam > 0 ? 0 : PI) : (a.tam * PI) / 2,
          cone: 0.5
        })
    }
    chmury.forEach((m, i) => (m.position.x = ((((i * 21 + t * 0.35) % 170) + 170) % 170) - 85))
    puffs.update(dt)

    const [, az, wys, dal, cx, cy, cz] = kamera(pion ? PIONOWO : POZIOMO, p)
    if (p > 0.78) {
      for (let i = -4; i <= 4; i++)
        for (let j = -4; j <= 4; j++)
          if (hypot(i, j) < 4.6) lampy.push({x: i * 5 + 0.4, z: j * 5 + 0.4, r: 3.4, color: '#ffc877', power: 1.25})
      for (const a of [-1, 1]) for (const b of [-1, 1]) lampy.push({x: a * 2.6, z: b * 2.6, r: 4, color: '#ffb760', power: 2})
    }
    const a = ((az + s.mx * 4 + sin(t * 0.13) * 1.2) * PI) / 180
    const w = ((wys - s.my * 2) * PI) / 180
    return {
      ujecie: {
        oko: [cx + sin(a) * cos(w) * dal, max(0.35, cy + sin(w) * dal), cz + cos(a) * cos(w) * dal],
        cel: [cx, cy, cz],
        kat: pion ? 40 : 32,
        rozmycie: p < 0.4 ? 0.7 : 0.35,
        przed: dal * 0.55,
        za: dal * 1.4 + 4,
        mgla: [dal + 30, dal + 130],
        cien: [mix(dx, 0, gladko(0.34, 0.6, p)), 0, mix(dz, -2, gladko(0.34, 0.6, p)), max(7, min(34, dal * 0.8))]
      },
      nastroj: pora(p),
      lampy
    }
  }
  return {scene, rozbieg: 0.6, klatka}
}
