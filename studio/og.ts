// Sceny do obrazków 1200×630, które widać po wklejeniu odnośnika, i ilustracja strony 404. Zapisuje je scripts/og.ts.
//   ?co=rogatki|wiki|baza|ranking|404   &jezyk=en|pl   &napis=0   bez tablicy
//   kamera do szukania kadru: x, y, z, odleglosc, obrot, nachylenie (stopnie), przesun=-1..1
import '@fontsource-variable/sofia-sans'
import '@fontsource-variable/sofia-sans-extra-condensed'
import {Mesh} from 'three'
import {autoModel, seatSpot} from '../src/client/render/auta/index.ts'
import {Batch} from '../src/client/render/batch.ts'
import {Actor, BODY, type Doing} from '../src/client/render/chars/actor.ts'
import {Cast} from '../src/client/render/chars/cast.ts'
import {cases, put as hold} from '../src/client/render/chars/things.ts'
import {Shape, WORLD} from '../src/client/render/kit.ts'
import type {Knot} from '../src/client/render/line.ts'
import {barrierArm, BARRIER_HEIGHT, BARRIERS, buildingShape, CROSSING_LIGHTS, crossingShape, propShape, stationShape, type TreeKind, treeShape} from '../src/client/render/models/index.ts'
import {buffer} from '../src/client/render/models/rails.ts'
import {write} from '../src/client/render/models/napisy.ts'
import {crossingHut, driver, paw} from '../src/client/render/models/track.ts'
import {Stage} from '../src/client/render/stage.ts'
import {drawBed, drawRails, drawSleepers} from '../src/client/render/tracks.ts'
import {vehicleWhole} from '../src/client/render/vehicles/index.ts'
import {vehicle} from '../src/shared/catalog/vehicles.ts'
import {type AnimalLook, DEFAULT_LOOK, type GestureId} from '../src/shared/characters.ts'
import {weatherOf, yearFrom} from '../src/shared/climate.ts'
import {hash, noise2} from '../src/shared/random.ts'
import {Matrix4} from 'three'

const q = new URLSearchParams(location.search)
const what = (q.get('co') ?? 'rogatki') as keyof typeof SCENES
const lang = (q.get('jezyk') ?? 'en') as 'en' | 'pl'
const {PI, sin, cos, abs, max, min, hypot, floor} = Math
const RAIL = 0.115
const ROAD = 0.36

interface Words {
  title: string
  joke: string
  badge: string
}
const WORDS: Partial<Record<string, Record<'en' | 'pl', Words>>> = {
  rogatki: {
    en: {title: 'Rogatki', joke: 'There is a car on the crossing. There is always a car on the crossing.', badge: 'Free in your browser'},
    pl: {title: 'Rogatki', joke: 'Na przejeździe stoi auto.<br>Na przejeździe zawsze stoi auto.', badge: 'Za darmo w przeglądarce'}
  },
  wiki: {
    en: {title: 'The wiki', joke: 'Everything the crossing keeper knows, minus the gossip.', badge: 'For beginners and the derailed'},
    pl: {title: 'Wiki', joke: 'Wszystko, co wie dróżnik,<br>tylko bez plotek.', badge: 'Dla początkujących i wykolejonych'}
  },
  baza: {
    en: {title: 'Item database', joke: 'Trains, houses, landmarks and a jar of gherkins you can wear as a hat.', badge: 'Everything there is in the game'},
    pl: {title: 'Baza przedmiotów', joke: 'Pociągi, domy, cuda świata i słoik ogórków, który nosi się na głowie.', badge: 'Wszystko, co jest w grze'}
  },
  ranking: {
    en: {title: 'Top players', joke: 'Fame, fortune and trains that occasionally turn up.', badge: 'Live from the game'},
    pl: {title: 'Najlepsi gracze', joke: 'Sława, majątek i pociągi, które czasem przyjeżdżają.', badge: 'Na żywo z gry'}
  }
}

const stage = new Stage(document.querySelector<HTMLCanvasElement>('#c')!, true)
const {scene} = stage
stage.labels = false
stage.blur = 0.5
stage.force.weather = weatherOf('slonce')
stage.force.year = yearFrom(1.5)
stage.force.hour = 16.4
const cast = new Cast(scene)
const things = new Batch()

const relief = noise2(11)
/** Płasko tam, gdzie coś stoi, dalej pagórki, a na horyzoncie góry */
let flat = 5
const land = (x: number, z: number): number => {
  const far = min(1, max(0, hypot(x * 0.7, z) - flat) * 0.16)
  const mountain = max(0, -z - 22) * 0.4 * (0.7 + relief(x * 0.09 + 9, z * 0.05) * 1.1)
  return far * (0.35 + relief(x * 0.13, z * 0.13) * 1.6) + max(0, mountain)
}
function ground(): void {
  const s = new Shape()
  const greens = ['#7fb04a', '#86b850', '#78a845', '#8dbd55']
  const size = (v: number): number => (v < 12 ? 0.8 : v < 30 ? 1.7 : 4)
  const line = (from: number, to: number): number[] => {
    const out: number[] = []
    for (let v = from; v < to; v += size(abs(v))) out.push(v)
    return out
  }
  const [cols, rows] = [line(-60, 60), line(-64, 16)]
  const at = (i: number, j: number): [number, number, number] => {
    const jog = hypot(cols[i]!, rows[j]!) < 6 ? 0 : 0.28
    const x = cols[i]! + ((hash(i, j, 1) & 255) / 127 - 1) * jog
    const z = rows[j]! + ((hash(i, j, 2) & 255) / 127 - 1) * jog
    return [x, land(x, z) - 0.012, z]
  }
  for (let j = 1; j < rows.length; j++)
    for (let i = 1; i < cols.length; i++) {
      const [a, b, c, d] = [at(i - 1, j), at(i, j), at(i, j - 1), at(i - 1, j - 1)]
      const high = (a[1] + b[1] + c[1] + d[1]) / 4
      const paint = (k: number): string => {
        const h = hash(i, j, k)
        return high > 9.5 ? ['#f4f8fc', '#e6eef6', '#ffffff'][h % 3]! : high > 4.2 ? ['#8f8a86', '#9b958f', '#837e7c'][h % 3]! : greens[h % 4]!
      }
      s.look({season: high > 4.2 ? 'czysty' : 'trawa', hue: hash(i >> 2, j >> 2) % 32})
      s.tri(a, b, c, paint(3)).tri(a, c, d, paint(4))
    }
  const mesh = new Mesh(s.build(), WORLD)
  mesh.receiveShadow = true
  scene.add(mesh)
}
const put = (shape: Shape, x: number, z: number, turn = 0, y = land(x, z), scale = 1): void => things.add(shape, x, y, z, turn, scale)

function rails(from: number, to: number, z = 0): void {
  const line: Knot[] = [from, to].map(x => ({x, y: 0, z, nx: 0, nz: 1}))
  const s = new Shape()
  drawBed(s, line, 0.2)
  drawSleepers({s, put: (shape, x, y, sz, turn, scale) => things.add(shape, x, y, sz, turn, scale)}, line, true, 5)
  drawRails(s, line)
  things.add(s, 0, 0, 0)
}
/** Skład z czołem w punkcie x; `dir` mówi, w którą stronę jedzie */
function train(ids: readonly string[], x: number, z: number, dir: 1 | -1): void {
  for (const id of ids) {
    const v = vehicle(id)
    const s = vehicleWhole(v)
    let [low, high] = [Infinity, -Infinity]
    for (let i = 0; i < s.position.length; i += 3) {
      low = min(low, s.position[i]!)
      high = max(high, s.position[i]!)
    }
    // Model bywa zaczepiony w środku pierwszego członu, więc liczy się obrys
    put(s, x - dir * high, z, dir > 0 ? 0 : PI, RAIL)
    x -= dir * (high - low + 0.08)
  }
}
function road(z0: number, z1: number, gap = 0.62): void {
  const s = new Shape().look({season: 'odsniezany'})
  const strip = (x0: number, x1: number, a: number, b: number, y: number, color: string): void =>
    void s.quad([x0, y, b], [x1, y, b], [x1, y, a], [x0, y, a], color)
  strip(-ROAD, ROAD, z0, z1, 0.035, '#5d5f6b')
  for (const side of [-1, 1])
    for (const [a, b] of [
      [z0, -gap],
      [gap, z1]
    ] as const)
      s.box(side * (ROAD + 0.06), 0, (a + b) / 2, 0.12, 0.06, b - a, '#c9c3b8')
  for (let z = z1; z > z0; z -= 0.62) if (abs(z) > 0.7) strip(-0.016, 0.016, z - 0.2, z, 0.039, '#f1ede2')
  for (const [z, w] of [
    [0, 0.24],
    [-0.3, 0.2],
    [0.3, 0.2]
  ] as const)
    s.box(0, 0.03, z, ROAD * 2, 0.078, w, '#8d8f98', {top: '#9a9ca5'})
  things.add(s, 0, 0, 0)
}
function trees(count: number, clear: (x: number, z: number) => boolean, seed = 77): void {
  const kinds: TreeKind[] = ['lipa', 'dab', 'brzoza', 'jablon', 'swierk', 'wisnia', 'topola', 'krzak', 'kwitnacy']
  for (let i = 0; i < count; i++) {
    const h = hash(i, seed)
    const x = ((h & 1023) / 1023 - 0.5) * 44
    const z = 3 - (((h >>> 10) & 1023) / 1023) * 32
    if (clear(x, z)) put(treeShape(kinds[h % (z > -12 ? 9 : 2)]!, i), x, z, h % 7, land(x, z), 0.85 + ((h >>> 20) & 255) / 700)
  }
}
/** Kwiaty i krzaczki przy ziemi, żeby pierwszy plan nie był pusty */
function bushes(count: number, clear: (x: number, z: number) => boolean): void {
  for (let i = 0; i < count; i++) {
    const h = hash(i, 31)
    const x = ((h & 1023) / 1023 - 0.5) * 11
    const z = (((h >>> 10) & 1023) / 1023) * 5 - 2
    if (clear(x, z)) put(treeShape(h % 3 ? 'krzak' : 'kwitnacy', i), x, z, h % 6, land(x, z), 0.18 + ((h >>> 20) & 127) / 700)
  }
}
/** Dym nieruchomy, bo zdjęcie i tak go zatrzyma */
function smoke(x: number, y: number, z: number, dir: number): void {
  const s = new Shape().look({season: 'czysty', neon: 0.4})
  for (let i = 0; i < 16; i++) {
    const t = i / 15
    const r = 0.1 + t * 0.3
    s.ico(x + dir * t * 2.4 + sin(i * 2.4) * 0.06 * t, y + t ** 0.5 * 0.72 + cos(i * 1.7) * 0.05, z - t * 0.5 + sin(i * 3.1) * 0.1 * t, r, ['#fdfdfe', '#eef1f6', '#ffffff'], {
      detail: 1,
      jag: 0.16,
      squash: 0.85,
      seed: i,
      flat: 0.2
    })
  }
  things.add(s, 0, 0, 0)
}
function clouds(): void {
  for (let i = 0; i < 9; i++) {
    const s = new Shape().look({season: 'czysty'})
    for (let k = 0; k < 5; k++) {
      const h = hash(i, k, 8)
      s.ico((k - 2) * 0.72 + ((h >>> 6) & 63) / 160, k % 2 ? 0.06 : 0.2, (((h >>> 12) & 63) / 63 - 0.5) * 0.7, (k ? 0.55 : 0.85) + (h & 63) / 260, ['#f4f8fc', '#e4ecf5', '#ffffff'], {
        detail: 1,
        jag: 0.12,
        squash: 0.72,
        seed: i * 9 + k,
        flat: 0.35
      })
    }
    things.add(s, ((i * 7.3) % 44) - 22, 5.4 + (i % 4) * 1.5, -17 - (i % 3) * 6, 0, 0.9 + (i % 4) * 0.35)
  }
}

const actors: {actor: Actor; doing: Doing; gesture?: GestureId}[] = []
const person = (look: Partial<AnimalLook>, x: number, z: number, yaw: number, more: Partial<Doing> & {gesture?: GestureId; seed?: number} = {}): void => {
  const {gesture, seed = actors.length + 3, ...doing} = more
  const actor = new Actor({...DEFAULT_LOOK, hat: 'brak', outfit: 'brak', ...look}, seed)
  actor.yaw = yaw
  actors.push({actor, doing: {x, y: land(x, z), z, speed: 0, yaw, ...doing}, ...(gesture && {gesture})})
}

/** Auto z kierowcą, który wygląda przez dach i macha */
function stuck(id: string, color: string, z: number, who: number): number {
  const s = autoModel(id, color)
  let roof = 0
  for (let i = 0; i < s.position.length; i += 3) if (abs(s.position[i + 2]!) < 0.05 && abs(s.position[i]!) < 0.09) roof = max(roof, s.position[i + 1]!)
  const all = new Shape().add(s)
  const man = new Shape().add(driver(who))
  for (const k of [-1, 1]) man.place(paw(), new Matrix4().makeRotationX(k * 0.75).setPosition(0.01, 0.03, k * 0.062))
  all.add(man, seatSpot(id)[0] * 0.3, roof - 0.02, 0)
  put(all, 0.02, z, -PI / 2 + 0.2, 0.108)
  return roof
}

interface View {
  x?: number
  y?: number
  z?: number
  far: number
  turn: number
  tilt: number
  shift?: number
}

let suitcase: {x: number; z: number; yaw: number} | null = null

const SCENES = {
  rogatki(): View {
    rails(-30, 30)
    road(-22, 14)
    things.add(crossingShape('A', true), 0, 0, 0)
    for (const b of BARRIERS.A) things.add(new Shape().place(barrierArm(b.length), new Matrix4().makeRotationY(b.turn)), b.x, BARRIER_HEIGHT, b.z)
    const lit = new Shape().look({neon: 1, season: 'czysty'})
    CROSSING_LIGHTS.A.forEach(([x, y, z], i) => {
      if (i % 2) lit.barrel(x, y, z + Math.sign(z) * 0.004, 0.05, 0.026, '#ff4030', {along: 'z', sides: 9, cap: '#ff5a48'})
    })
    things.add(lit, 0, 0, 0)
    put(crossingHut(1), -1.75, -1.15, PI)
    stuck('maluch', '#f2b52e', 0, 0)
    train(['ty2', 'wagon-120a', 'wagon-120a', 'wagon-120a'], 0.86, 0, -1)
    smoke(1.23, 0.8, 0, 1)
    ;['dom', 'dom', 'kamienica', 'sklepik', 'dom', 'kamienica', 'dom', 'dom'].forEach((id, i) => {
      const side = i % 2 ? 1 : -1
      put(buildingShape(id, i * 5 + 2), side * 1.04, -2.1 - floor(i / 2) * 1.12, side > 0 ? -PI / 2 : PI / 2)
    })
    put(propShape('krowa', 1), 1.75, 1.2, -0.7)
    put(propShape('latarnia', 1), 0.62, -1.3)
    trees(150, (x, z) => abs(z) > 0.9 && abs(x) > (z < 0 ? 1.8 : 5) && !(z > -1 && z < 3 && abs(x) < 6))
    bushes(60, (x, z) => abs(x) > 0.75 && abs(z) > 0.75 && !(x < -1 && x > -2.6 && z < 0) && hypot(x - 1.75, z - 1.2) > 0.6)
    person({animal: 'lis', hat: 'konduktor', outfit: 'kamizelka'}, 0.72, 1.12, -0.1, {gesture: 'kibicuje'})
    person({animal: 'szop', fur: 2, hat: 'sloik', outfit: 'szalik', glasses: 'sloneczne'}, -0.62, 1.02, 0.5, {wait: 'telefon'})
    return {x: 0.35, y: 0.42, z: 0, far: 4.4, turn: -24, tilt: 14, shift: -0.42}
  },
  wiki(): View {
    rails(-30, 30)
    put(crossingHut(0), 0.75, 0.95, 0)
    train(['en57'], 1.7, 0, -1)
    person({animal: 'borsuk', hat: 'konduktor', outfit: 'mundur'}, 0.42, 1.72, 0.75, {wait: 'gada', seed: 5})
    person({animal: 'zaba', hat: 'slomkowy', outfit: 'plecak'}, 0.9, 1.92, -1.2, {wait: 'slucha', seed: 9})
    person({animal: 'jez', hat: 'kaszkiet', outfit: 'sweter', glasses: 'babcia'}, 1.5, 1.6, -0.3, {wait: 'gazeta', seed: 2})
    put(propShape('latarnia', 1), 2.05, 0.95)
    put(propShape('krowa', 2), -0.75, 1.35, 0.5)
    ;['kamienica', 'dom', 'sklepik', 'dom', 'lodziarnia', 'kamienica', 'dom'].forEach((id, i) => put(buildingShape(id, i * 3 + 1), -2.4 + i * 1.12, -1.7))
    trees(130, (x, z) => (z < -3 && z > -30) || (z > -1 && abs(x) > 6))
    bushes(60, (x, z) => abs(z) > 0.75 && !(x > -0.2 && x < 2.3 && z > 0.4 && z < 2.2) && hypot(x + 0.75, z - 1.35) > 0.6 && z > 0)
    return {x: 1, y: 0.4, z: 1.2, far: 3.7, turn: -8, tilt: 12, shift: -0.47}
  },
  baza(): View {
    flat = 7
    /** Każda rzecz na własnym cokole, jak w muzeum */
    const show = (s: Shape, x: number, z: number, w: number, d: number, turn = 0, scale = 1, lift = 0): void => {
      put(new Shape().look({season: 'czysty'}).bevel(0, 0, 0, w, 0.12, d, '#e9e0cc', {r: 0.03, top: '#fbf6ea'}), x, z, 0, 0)
      put(s, x, z, turn, 0.12 + lift, scale)
    }
    const car = (id: string, color: string, x: number, z: number, turn: number): void => show(autoModel(id, color), x, z, 0.72, 0.62, turn)
    car('maluch', '#d8322a', 0.1, 1.25, -0.7)
    car('wulinek', '#8fd3c4', 2.55, 1.2, -2.3)
    show(propShape('krowa', 1), 1.75, 1.2, 0.62, 0.55, -0.5, 0.8)
    show(new Shape(), 0.95, 1.3, 0.5, 0.5)
    person({animal: 'szop', hat: 'sloik', outfit: 'szalik'}, 0.95, 1.3, 0, {gesture: 'kibicuje', y: 0.12})
    show(vehicleWhole(vehicle('ty2')), 0.35, 0.15, 2.35, 0.7, 0, 1, 0.02)
    show(vehicleWhole(vehicle('drezyna')), 2.45, 0.15, 1.1, 0.7, -0.35, 1, 0.02)
    show(buildingShape('zamekszwagra', 1), -0.45, -1.15, 1.15, 1.15)
    show(buildingShape('lodziarnia', 2), 0.9, -1.15, 1.15, 1.15)
    show(buildingShape('kamienica', 7), 2.25, -1.15, 1.15, 1.15)
    show(buildingShape('ajfel', 1), 0.35, -2.9, 2.2, 2.2, 0, 0.3)
    show(buildingShape('wolnosc', 1), 2.7, -2.8, 1.6, 1.6, 0, 0.36)
    show(buildingShape('piza', 1), -1.7, -2.8, 1.3, 1.3, 0, 0.36)
    trees(120, (_, z) => z < -5.5)
    return {x: 1.05, y: 0.68, z: 0.2, far: 6, turn: -6, tilt: 13, shift: -0.46}
  },
  ranking(): View {
    rails(-30, 30, -1.6)
    train(['ty2', 'wagon-120a', 'wagon-wars', 'wagon-120a'], -1.05, -1.6, -1)
    smoke(-0.68, 0.8, -1.6, 1)
    const podium = new Shape().look({season: 'czysty'})
    const steps = [
      [0, 0.44, '#ffc83d', '1'],
      [-0.62, 0.3, '#c9d2de', '2'],
      [0.62, 0.2, '#d08a4e', '3']
    ] as const
    for (const [x, h, color, n] of steps) {
      podium.bevel(x, 0, 0, 0.6, h, 0.5, '#fbf6ea', {r: 0.03, top: color})
      write(podium, 0, x, h * 0.5, 0.252, n, h * 0.55, '#1d3560', {lift: 0.004, bold: 1.5})
    }
    put(podium, 0.4, 0.4, 0, 0)
    person({animal: 'chomik', hat: 'korona', outfit: 'lancuch', glasses: 'sloneczne'}, 0.4, 0.4, 0, {gesture: 'kibicuje', y: 0.44})
    person({animal: 'dzik', hat: 'cylinder', outfit: 'garnitur', glasses: 'monokl'}, -0.22, 0.4, 0.15, {gesture: 'salutuje', y: 0.3})
    person({animal: 'zaba', hat: 'garnek', outfit: 'szalik'}, 1.02, 0.4, -0.1, {gesture: 'placze', y: 0.2})
    put(propShape('krowa', 1), 1.95, 0.35, 2.7)
    const party = new Shape().look({season: 'czysty', neon: 0.25})
    for (let i = 0; i < 90; i++) {
      const h = hash(i, 5)
      const [x, y, z] = [((h & 255) / 255 - 0.5) * 3.6 + 0.5, 0.75 + ((h >>> 8) & 255) / 230, ((h >>> 16) & 255) / 255 - 0.1]
      const r = 0.022
      party.quad([x - r, y, z], [x, y - r, z + r], [x + r, y, z], [x, y + r, z - r], ['#e2543c', '#ffc83d', '#45a772', '#2f78b7', '#ffffff'][i % 5]!)
    }
    things.add(party, 0, 0, 0)
    ;['kamienica', 'dom', 'kamienica', 'sklepik', 'dom', 'kamienica', 'dom', 'dom'].forEach((id, i) => put(buildingShape(id, i * 4 + 3), -3.3 + i * 1.12, -3.2))
    trees(130, (_, z) => z < -4.4)
    bushes(50, (x, z) => z > -0.9 && z < 2 && !(abs(x - 0.4) < 1.1 && z < 0.9) && hypot(x - 1.95, z - 0.35) > 0.7)
    return {x: 0.5, y: 0.5, z: 0.3, far: 3.8, turn: -7, tilt: 9, shift: -0.52}
  },
  '404'(): View {
    flat = 3.4
    rails(0.2, 30)
    put(buffer(false), 0.24, 0, 0, 0.0)
    person({animal: 'szop', hat: 'konduktor', outfit: 'szalik'}, 0.1, 0.72, 0.1, {wait: 'walizka', seed: 6})
    put(propShape('krowa', 1), 1.12, -0.7, 2.6)
    put(propShape('strach', 0), -0.75, -1.5, 0.2)
    put(propShape('stog', 0), 3.4, -3.4)
    trees(80, (_, z) => z < -7)
    bushes(70, (x, z) => abs(z) > 0.7 && hypot(x - 0.1, z - 0.72) > 0.5 && hypot(x - 1.12, z + 0.7) > 0.7 && z < 1.3)
    suitcase = {x: 0.1, z: 0.72, yaw: 0.1}
    return {x: 0.35, y: 0.5, z: 0.2, far: 3.4, turn: 9, tilt: 7, shift: -0.46}
  }
}

const view = SCENES[what]()
ground()
clouds()
const geometry = things.build()
if (geometry) {
  const mesh = new Mesh(geometry, WORLD)
  mesh.castShadow = mesh.receiveShadow = true
  scene.add(mesh)
}
const number = (name: string, fallback: number): number => (q.has(name) ? Number(q.get(name)) : fallback)
const words = q.get('napis') === '0' ? undefined : WORDS[what]?.[lang]
if (words) {
  const main = what === 'rogatki'
  document.querySelector('#napis')!.innerHTML = `<div class="tablica${main ? ' glowny' : ''}">
    ${main ? '' : '<p class="marka">Rogatki</p>'}<h1>${words.title}</h1><p class="zart">${words.joke}</p><p class="plakietka">${words.badge}</p></div>`
}

const state = {ready: false, stage}
Object.assign(window, {makieta: state})
for (const a of actors) {
  if (a.gesture) a.actor.gesture(a.gesture)
  // Sprężyny uszu i ogona muszą się uspokoić, a gest rozkręcić
  for (let t = 0; t < 0.9; t += 1 / 60) a.actor.update(1 / 60, a.doing)
}
let frame = 0
void document.fonts.load('800 40px "Sofia Sans Extra Condensed Variable"', 'aż').then(() =>
  stage.renderer.setAnimationLoop(() => {
    stage.distance = number('odleglosc', view.far)
    stage.yaw = (number('obrot', view.turn) * PI) / 180
    // Z bliska scena sama kładzie kamerę niżej o te 0.36
    stage.tilt = (number('nachylenie', view.tilt) * PI) / 180 + 0.36
    stage.shift.x = number('przesun', words || what === '404' ? (view.shift ?? 0) : 0)
    stage.follow(number('x', view.x ?? 0), number('y', view.y ?? 0.3), number('z', view.z ?? 0), true)
    cast.begin()
    for (const a of actors) a.actor.draw(cast, a.doing)
    if (suitcase) hold(cast, cases[0]!(), {...suitcase, y: 0, scale: BODY})
    cast.end(1 / 60)
    stage.update(9, 20_000)
    stage.render()
    if (++frame > 12) state.ready = true
  })
)
