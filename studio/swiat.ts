// Arkusz modeli, poza grą. ?grupa=domy&noc=1&obrot=45&zblizenie=1.3&podpisy=0&nachylenie=50&rzad=6&tylko=park
import {
  ACESFilmicToneMapping,
  Color,
  DirectionalLight,
  HemisphereLight,
  Mesh,
  PCFSoftShadowMap,
  PerspectiveCamera,
  Scene,
  Vector3,
  WebGLRenderer
} from 'three'
import {BUILDING_LIST} from '../src/shared/catalog/buildings.ts'
import {STOPS} from '../src/shared/catalog/przystanki.ts'
import type {Layer} from '../src/shared/rail.ts'
import {hash} from '../src/shared/random.ts'
import {night, Shape, WORLD} from '../src/client/render/kit.ts'
import * as M from '../src/client/render/models/index.ts'
import {BILLBOARD_IDS, billboardShape} from '../src/client/render/models/billboardy.ts'
import {NA_ZDJECIU, zapasNaZdjeciu} from '../src/client/render/models/zapas.ts'
import {NABRZEZE} from '../src/client/render/models/stations-woda.ts'
import {PERON, TOP} from '../src/client/render/models/stations-czesci.ts'
import type {Goods} from '../src/shared/catalog/types.ts'

interface Item {
  name: string
  size: number
  ground: string
  shape: Shape
}

const query = new URLSearchParams(location.search)
const group = query.get('grupa') ?? 'domy'
const number = (name: string, fallback: number): number => Number(query.get(name) ?? fallback)

const GRASS = '#93c24f'
const SAND = '#f1dc9f'
const SOIL = '#b99a55'
const triangles = (s: Shape): number => s.vertices / 3

const item = (name: string, size: number, shape: Shape, ground = GRASS): Item => ({
  name: `${name} ${triangles(shape)}`,
  size,
  ground,
  shape
})

/** Różne kształty, jakie daje funkcja: ziarna są mieszane, więc szukamy ich po kolei */
function distinct(make: (seed: number) => Shape, limit = 40): Shape[] {
  const found = new Set<Shape>()
  for (let i = 0; i < 400 && found.size < limit; i++) found.add(make(i))
  return [...found]
}

/** ?zapas=0.6 kładzie na składzie towar, a ?towary=wegiel,ruda mówi jaki */
function zZapasem(s: Shape, id: string, wierzch = 0): Shape {
  const co = (query.get('towary')?.split(',') as Goods[] | undefined) ?? NA_ZDJECIU[id]
  return NA_ZDJECIU[id] && query.has('zapas') ? new Shape().add(s).add(zapasNaZdjeciu(id, co!, number('zapas', 0.7), wierzch)) : s
}

const homes = (id: string): Item[] => distinct(seed => M.buildingShape(id, seed)).map(s => item(id, 1, s))
const buildings = (kind: string): Item[] =>
  BUILDING_LIST.filter(b => b.group === kind && b.id !== 'dom' && b.id !== 'kamienica').flatMap(b =>
    distinct(seed => M.buildingShape(b.id, seed), number('ile', 2)).map(s =>
      item(b.id, b.size, zZapasem(s, b.id), b.id === 'polawiacz' ? SAND : GRASS)
    )
  )

const TREES: M.TreeKind[] = ['lisciaste', 'swierk', 'brzoza', 'wierzba', 'krzak', 'owocowe']
const PROPS: M.PropKind[] = [
  'bocian',
  'kapliczka',
  'stog',
  'balot',
  'strach',
  'slup',
  'latarnia',
  'lawka',
  'kiosk',
  'parawan',
  'koza',
  'krowa',
  'traktor',
  'znak',
  'ule',
  'plot'
]

function track(length: number, layer: 'rail' | 'tram' = 'rail'): Shape {
  const s = new Shape()
  if (layer === 'rail') s.box(0, 0, 0, length, 0.05, 0.6, '#a69a8c', {taperZ: 0.85})
  else s.box(0, 0, 0, length, 0.03, 0.6, '#7fae45')
  for (let x = -length / 2 + 0.1; x < length / 2; x += 0.19) s.box(x, 0.05, 0, 0.07, 0.028, 0.47, '#6b4a33')
  for (const z of [-0.155, 0.155]) s.box(0, 0.05, z, length, 0.065, 0.035, '#c3c9d2')
  return s
}
const road = (length: number): Shape => new Shape().box(0, 0, 0, 0.72, 0.035, length, '#5d5f6b')

const GROUPS: Record<string, () => Item[]> = {
  domy: () => homes('dom'),
  kamienice: () => homes('kamienica'),
  bloki: () => buildings('dom'),
  uslugi: () => buildings('uslugi'),
  sklepy: () => buildings('sklep'),
  fabryki: () => buildings('fabryka'),
  kurorty: () => buildings('kurort'),
  wydobycie: () => buildings('wydobycie'),
  magazyny: () => buildings('magazyn'),
  drzewa: () => TREES.flatMap(kind => distinct(seed => M.treeShape(kind, seed)).map(s => item(kind, 1, s))),
  pola: () =>
    distinct(M.fieldShape).map(s => {
      const nine = new Shape()
      for (const x of [-1, 0, 1]) for (const z of [-1, 0, 1]) nine.add(s, x, 0, z)
      return {...item('pole', 3, nine, SOIL), name: `pole ${triangles(s)}`}
    }),
  skaly: () => distinct(M.rockShape).map(s => item('skala', 1, s, '#a3b85a')),
  rekwizyty: () =>
    PROPS.flatMap(kind =>
      distinct(seed => M.propShape(kind, seed), number('ile', 3)).map(s => item(kind, 1, s, kind === 'parawan' ? SAND : GRASS))
    ),
  zloza: () =>
    (['drewno', 'wegiel', 'ruda', 'zboze', 'bursztyn', 'ropa'] as const).map(r =>
      item(r, 2, M.depositShape(r), r === 'bursztyn' ? SAND : r === 'ropa' ? '#3f86b5' : GRASS)
    ),
  stacje: () => stations('rail'),
  tramwaje: () => stations('tram'),
  autobusy: () => stations('bus'),
  przystanie: () => stations('woda'),
  przejazdy: () => crossings(),
  billboardy: () => BILLBOARD_IDS.map(id => item(id, 2, billboardShape(id))),
  auta: () => Array.from({length: M.CAR_VARIANTS}, (_, i) => item(M.carName(i), 1, M.carShape(i), '#777480')),
  tory: () => {
    const hill = new Shape().box(0.55, 0, 0, 1, 1.1, 0.78, '#8a8093', {taper: 0.92}).add(M.portalShape()).add(track(1), -0.5, -0.05, 0)
    return [item('portal', 3, new Shape().add(hill, 0, 0, 0, Math.PI / 2))]
  }
}
GROUPS.wszystko = () => ['bloki', 'uslugi', 'fabryki', 'kurorty', 'wydobycie'].flatMap(g => GROUPS[g]!())

/** Przystanki z katalogu; ?obrys=1 rysuje pola, które zajmują, a ?dawne=1 dokłada te sprzed katalogu */
function stations(layer: Layer): Item[] {
  return [...STOPS.values()]
    .filter(k => k.layers.includes(layer) && (query.get('dawne') ? k.dawny : !k.dawny))
    .flatMap(k => {
      const waski = layer === 'tram' && !k.deep ? 'jeden' : undefined
      return distinct(seed => M.stationShape(k.id, seed, waski), number('ile', 1)).map(s => {
        const all = new Shape()
        const long = k.long + 1
        if (layer === 'bus') {
          all.box(0, 0, 0, long, 0.03, 0.58, '#5d5f6b')
          for (const side of [-1, 1]) all.box(0, 0, side * 0.395, long, 0.055, 0.21, '#d0c9bc')
        } else if (waski) {
          all.box(0, 0, 0, long, 0.03, 0.96, '#5d5f6b')
          for (const z of [-0.155, 0.155]) all.box(0, 0.03, z, long, 0.007, 0.035, '#c3c9d2')
        } else if (layer === 'woda') all.box(0, -0.6, -0.5, long, 0.38, 2, '#3f93b8')
        else all.add(track(long, layer))
        if (k.uklad) all.add(track(long), 0, 0, k.uklad === 'dwa' ? -1 : 2)
        all.add(zZapasem(s, k.id, layer === 'bus' ? PERON : layer === 'woda' ? NABRZEZE : TOP))
        if (layer === 'bus' || k.uklad === 'wyspa') all.add(M.stationShape(k.id, 0, 'naprzeciw'), 0, 0, 0, k.uklad ? 0 : Math.PI)
        if (query.get('obrys'))
          for (let x = 0; x < k.long; x++) for (let z = 1; z <= k.deep; z++) all.box(x - (k.long >> 1), 0, z, 0.98, 0.012, 0.98, '#e8c23a')
        // Środek arkusza wypada w połowie głębokości
        const middle = new Shape().add(all, 0, 0, k.uklad === 'dwa' ? 0.5 : -k.deep / 2)
        return {...item('', long, middle), name: `${k.id} ${triangles(s)}`}
      })
    })
}

/** Ramię uniesione tak, jak robi to gra: obrót wokół osi w punkcie zerowym */
function lifted(arm: Shape, a: number): Shape {
  const s = new Shape()
  const spin = (from: readonly number[], to: number[]): void => {
    for (let i = 0; i < from.length; i += 3) {
      const [x, y] = [from[i]!, from[i + 1]!]
      to.push(x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a), from[i + 2]!)
    }
  }
  spin(arm.position, s.position)
  spin(arm.normal, s.normal)
  for (const v of arm.color) s.color.push(v)
  for (const v of arm.fx) s.fx.push(v)
  return s
}

function crossings(): Item[] {
  return (['D', 'C', 'B', 'A', 'W'] as const).flatMap(category =>
    (category === 'W' ? [false] : [false, true]).map(sign => {
      const s = M.crossingShape(category, sign)
      const all = new Shape().add(road(3)).add(track(3)).add(s)
      M.BARRIERS[category].forEach((b, i) => {
        all.add(lifted(M.barrierArm(b.length, sign && i === 1), sign && i === 0 ? 1.2 : 0), b.x, M.BARRIER_HEIGHT, b.z, b.turn)
      })
      // Jaskrawe kostki pokazują, czy lampy z CROSSING_LIGHTS trafiają w lampy na modelu
      if (query.get('lampy')) for (const [x, y, z] of M.CROSSING_LIGHTS[category]) all.box(x, y - 0.02, z, 0.04, 0.04, 0.04, '#00ffff')
      if (category === 'D' || category === 'B') all.add(M.carShape(sign ? 3 : 0), 0.2, 0.035, 1.05, Math.PI / 2)
      return {...item('', 3, all), name: `${category} ${triangles(s)}`}
    })
  )
}

const scene = new Scene()
scene.background = new Color('#c4e6f3')
const place = (s: Shape): void => {
  const mesh = new Mesh(s.build(), WORLD)
  mesh.castShadow = mesh.receiveShadow = true
  scene.add(mesh)
}

const labels: {at: Vector3; text: string}[] = []
let width = 1
let depth = 1
const isCrowd = group === 'osiedle' || group === 'las'

/** Kawałek wsi albo lasu ustawiony jak w decor.ts: modele oceniam w tłumie, nie pojedynczo */
function crowd(): void {
  const s = new Shape().box(0, -0.5, 0, 60, 0.5, 60, GRASS)
  const n = 9
  for (let x = -n; x <= n; x++) {
    for (let z = -n; z <= n; z++) {
      const h = hash(x, z, 77)
      const roll = (h >>> 16) / 65536
      const jx = x + ((h & 255) / 255 - 0.5) * 0.56
      const jz = z + (((h >> 8) & 255) / 255 - 0.5) * 0.56
      const turn = ((h >> 4) & 255) / 40
      const size = 0.86 + ((h >> 12) & 63) / 180
      if (group === 'las') {
        if (z > 4) {
          if (x < 0) {
            s.box(x, 0, z, 1, 0.004, 1, SOIL)
            s.add(M.fieldShape(hash(x >> 3, 1, 5)), x, 0, z)
          } else if (roll < 0.3) s.add(M.treeShape(roll < 0.12 ? 'wierzba' : 'krzak', h), jx, 0, jz, turn, size)
        } else if (roll < 0.86) s.add(M.treeShape(roll < 0.3 ? 'swierk' : roll < 0.42 ? 'brzoza' : 'lisciaste', h), jx, 0, jz, turn, size)
        else s.add(M.treeShape('krzak', h), jx, 0, jz, turn, size)
        continue
      }
      const row = ((z % 4) + 4) % 4
      if (row === 0 || x === 0) {
        s.box(x, 0, z, 1, 0.035, 1, '#777480')
        continue
      }
      if (row === 2) {
        if (roll < 0.3) s.add(M.treeShape('owocowe', h), jx, 0, jz, turn, size)
        continue
      }
      const front = row === 1 ? Math.PI : 0
      if (x > 0 && z > 0 && z < 4) s.add(M.buildingShape('kamienica', h), x, 0, z, front)
      else if (roll < 0.85) s.add(M.buildingShape('dom', h), x, 0, z, front)
      else s.add(M.treeShape('lisciaste', h), jx, 0, jz, turn, size)
    }
  }
  place(s)
  width = depth = 12
}

if (isCrowd) crowd()
else {
  const only = query.get('tylko')?.split(',')
  const items = GROUPS[group]!().filter(i => !only || only.some(o => i.name.startsWith(o)))
  const cell = Math.max(...items.map(i => i.size)) + number('odstep', 0.4)
  const cols = Math.min(items.length, number('rzad', Math.ceil(Math.sqrt(items.length * 1.35))))
  const rows = Math.ceil(items.length / cols)
  width = cols * cell
  depth = rows * cell
  place(new Shape().box(0, -0.6, 0, width + 60, 0.5, depth + 60, '#86b84a'))
  const turn = (number('obrot', 0) * Math.PI) / 180
  items.forEach((it, i) => {
    const x = ((i % cols) - (cols - 1) / 2) * cell
    const z = (Math.floor(i / cols) - (rows - 1) / 2) * cell
    const all = new Shape().box(0, -0.1, 0, it.size, 0.1, it.size, it.ground).add(it.shape)
    place(new Shape().add(all, x, 0, z, turn))
    labels.push({at: new Vector3(x, 0, z + it.size / 2 + 0.05), text: it.name})
  })
}

const dark = number('noc', 0)
night.value = dark
const sun = new DirectionalLight('#fff3dc', 2.7 - dark * 1.75)
const sky = new HemisphereLight('#dff0ff', '#a8a37c', 1.55 - dark * 0.5)
if (dark) {
  sun.color.set('#8fa8e8')
  sky.color.set('#4a5c9c')
  sky.groundColor.set('#2a2f52')
  scene.background = new Color('#232c55')
}
const from = 0.7 + number('slonce', 0)
sun.position.set(Math.sin(from) * 50, 66, Math.cos(from) * 50)
sun.castShadow = true
sun.shadow.mapSize.setScalar(4096)
sun.shadow.bias = -0.0006
sun.shadow.normalBias = 0.03
const span = Math.max(width, depth) * 0.8 + 2
Object.assign(sun.shadow.camera, {left: -span, right: span, top: span, bottom: -span, near: 1, far: 170})
scene.add(sun, sky)

const renderer = new WebGLRenderer({antialias: true, preserveDrawingBuffer: true})
renderer.toneMapping = ACESFilmicToneMapping
renderer.toneMappingExposure = 1.08
renderer.shadowMap.enabled = true
renderer.shadowMap.type = PCFSoftShadowMap
document.body.append(renderer.domElement)
// W grze pojedynczy dom jest daleko, więc perspektywa na nim prawie znika
const LENS = number('fov', isCrowd ? 30 : 12)
const camera = new PerspectiveCamera(LENS, 1, 0.5, 900)

function draw(): void {
  const {innerWidth: w, innerHeight: h} = window
  renderer.setPixelRatio(window.devicePixelRatio)
  renderer.setSize(w, h)
  camera.aspect = w / h
  const tilt = (number('nachylenie', 50) * Math.PI) / 180
  const fit = Math.max((depth * Math.sin(tilt) + 1.6) / 2, width / camera.aspect / 2) / Math.tan((LENS * Math.PI) / 360)
  const distance = (fit * 1.12 + 0.6) / number('zblizenie', 1)
  const yaw = (number('kamera', isCrowd ? 45 : 0) * Math.PI) / 180
  camera.position.set(Math.sin(yaw) * Math.cos(tilt) * distance, Math.sin(tilt) * distance, Math.cos(yaw) * Math.cos(tilt) * distance)
  // Bliższe rzędy są na ekranie większe, więc środek obrazu wypada przed środkiem arkusza
  const ahead = isCrowd ? 0 : depth * 0.02
  camera.position.z += ahead
  camera.lookAt(0, 0.3, ahead)
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
  renderer.render(scene, camera)
  for (const old of document.querySelectorAll('.podpis')) old.remove()
  if (query.get('podpisy') === '0') return
  for (const {at, text} of labels) {
    const p = at.clone().project(camera)
    const tag = document.createElement('div')
    tag.className = 'podpis'
    tag.textContent = text
    tag.style.left = `${((p.x + 1) / 2) * w}px`
    tag.style.top = `${((1 - p.y) / 2) * h}px`
    if (dark) tag.style.color = '#fff'
    document.body.append(tag)
  }
}
draw()
addEventListener('resize', draw)
