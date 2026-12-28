// Arkusz mostów i nawierzchni, poza grą. ?drogi=1 pokazuje nawierzchnie: prosta, zakręt, skrzyżowania i ślepy koniec.
// Mosty: ?tylko=golden,taler&dlugosc=min|max|5&co=goly|droga|tor|oba&droga=polna&skos=1&noc=1&kamera=20&nachylenie=30&zblizenie=1.2&rzad=2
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
import {BRIDGE_LIST, type BridgeType, deckAt, deckLevel} from '../src/shared/catalog/mosty.ts'
import {night, Shape, WORLD} from '../src/client/render/kit.ts'
import {carShape} from '../src/client/render/models/index.ts'
import {bridgeModel, type Load} from '../src/client/render/models/mosty/index.ts'
import {pave} from '../src/client/render/models/nawierzchnie.ts'
import {roadType, ROADS} from '../src/shared/drogi.ts'

const query = new URLSearchParams(location.search)
const number = (name: string, fallback: number): number => Number(query.get(name) ?? fallback)
const only = query.get('tylko')?.split(',')
const diagonal = query.has('skos')

const scene = new Scene()
scene.background = new Color('#c4e6f3')
const labels: {at: Vector3; text: string}[] = []

const loadOf = (t: BridgeType, i: number): Load => {
  const wanted = query.get('co') as Load | null
  const [road, rail] = [t.carries.includes('auto'), t.carries.includes('pociag')]
  const best: Load = road && rail ? (i % 2 ? 'oba' : 'tor') : road ? 'droga' : rail ? 'tor' : 'goly'
  if (!wanted) return best
  return wanted === 'goly' || (wanted === 'droga' && road) || (wanted === 'tor' && rail) || (wanted === 'oba' && road && rail) ? wanted : best
}

/** Rzeka, brzegi, most i ktoś, kto po nim jedzie, żeby było widać skalę */
function sample(t: BridgeType, n: number, load: Load): {shape: Shape; long: number; tris: number} {
  const step = diagonal ? Math.SQRT2 : 1
  const long = n * step
  const {shape} = bridgeModel(t.id, n, diagonal, load)
  const s = new Shape()
  const deck = (x: number): number => deckAt(t, n, (x + long / 2) / step - 0.5)
  for (const m of [-1, 1]) {
    s.box(m * (long / 2 + 0.75), -0.9, 0, 1.5, 0.9, 3, '#93c24f')
    s.quad(...((m < 0
      ? [[-long / 2, 0, 1.5], [-long / 2 + 0.22, -0.4, 1.5], [-long / 2 + 0.22, -0.4, -1.5], [-long / 2, 0, -1.5]]
      : [[long / 2 - 0.22, -0.4, 1.5], [long / 2, 0, 1.5], [long / 2, 0, -1.5], [long / 2 - 0.22, -0.4, -1.5]]) as [[number, number, number], [number, number, number], [number, number, number], [number, number, number]]), '#e3cf98')
  }
  s.as({gloss: 0.8, season: 'czysty'}, q => q.box(0, -0.9, 0, long, 0.68, 3, '#3f9fc7'))
  s.add(shape)
  const strip = (half: number, y: number, z: number, color: string): void => {
    const xs = [-long / 2 - 1.4, -long / 2 - 0.5 * step]
    for (let i = 0; i < n; i++) xs.push((i + 0.5) * step - long / 2)
    xs.push(long / 2 + 0.5 * step, long / 2 + 1.4)
    for (let i = 1; i < xs.length; i++) {
      const [a, b] = [xs[i - 1]!, xs[i]!]
      s.quad([a, deck(a) + y, z + half], [b, deck(b) + y, z + half], [b, deck(b) + y, z - half], [a, deck(a) + y, z - half], color)
    }
  }
  if (load === 'droga' && !diagonal) {
    // Prawdziwa jezdnia, taka sama jak w grze
    const road = new Shape()
    const type = ROADS.find(r => r.key === (query.get('droga') ?? 'asfalt'))!
    const level = (i: number): number => (i < 0 || i >= n ? 0 : deckLevel(t, i, n))
    for (let i = -2; i <= n + 1; i++) {
      const rise = [0, 0, (level(i + 1) - level(i)) / 2, 0, 0, 0, (level(i - 1) - level(i)) / 2, 0]
      pave({s: road, x: i, y: 0, mask: 0b01000100, level: level(i), rise}, type, {high: !query.has('niska'), deck: i >= 0 && i < n})
    }
    s.add(road, -n / 2, 0, -0.5)
  } else if (load === 'droga' || load === 'oba') strip(0.29, 0.03, 0, '#6a6c78')
  if (load === 'tor') for (let x = -long / 2 - 1.3; x < long / 2 + 1.35; x += 0.2) s.box(x, deck(x) + 0.05, 0, 0.09, 0.03, 0.5, '#7d5b3c')
  if (load === 'tor' || load === 'oba') for (const z of [-0.155, 0.155]) strip(0.016, 0.115, z, '#dfe4ea')
  const tilt = (x: number): number => Math.atan2(deck(x + 0.2) - deck(x - 0.2), 0.4)
  const ride = (what: Shape, x: number, y: number): void => {
    const a = tilt(x)
    const p = what.position
    for (let i = 0; i < p.length; i += 9) {
      const v = [0, 3, 6].map(k => [x + p[i + k]! * Math.cos(a) - p[i + k + 1]! * Math.sin(a), deck(x) + y + p[i + k]! * Math.sin(a) + p[i + k + 1]! * Math.cos(a), p[i + k + 2]!] as const)
      const c = new Color(what.color[i]!, what.color[i + 1]!, what.color[i + 2]!)
      s.tri(v[0]!, v[1]!, v[2]!, `#${c.getHexString()}`)
    }
  }
  if (load === 'tor') {
    const wagon = new Shape().box(0, 0.06, 0, 1.25, 0.52, 0.48, '#c9403a', {top: '#6a7482'}).box(0, 0.3, 0, 1.1, 0.16, 0.49, '#54707f')
    ride(wagon, long * 0.12, 0.115)
  } else if (load !== 'goly') {
    ride(carShape(3), long * 0.16, 0.035)
    if (n > 3) ride(carShape(6), -long * 0.22, 0.035)
  }
  if (load === 'goly' || load === 'droga') ride(new Shape().box(0, 0, 0, 0.12, 0.3, 0.1, '#2f78b7').box(0, 0.3, 0, 0.13, 0.13, 0.12, '#f0c9a4'), -long * 0.05, 0.03)
  return {shape: s, long: long + 3, tris: shape.vertices / 3}
}

/** Pętla z odnogami: jest na niej każdy rodzaj pola */
function roadSheet(kind: number): {shape: Shape; long: number; tris: number} {
  const s = new Shape().box(0, -0.3, 0, 6, 0.3, 4, '#93c24f')
  const cells: [number, number, number][] = [
    [0, 1, 0b01000100], [1, 1, 0b01010100], [2, 1, 0b01000100], [3, 1, 0b01010101], [4, 1, 0b01000100], [5, 1, 0b01000000],
    [3, 0, 0b00010001], [1, 2, 0b00010001], [1, 3, 0b00000101], [2, 3, 0b01000100], [3, 3, 0b01000001], [3, 2, 0b00010001]
  ]
  const road = new Shape()
  for (const [x, y, mask] of cells) pave({s: road, x: x + 8, y: y + 8, mask, level: 0, rise: [0, 0, 0, 0, 0, 0, 0, 0]}, roadType(kind), {high: !query.has('niska')})
  s.add(road, -11, 0, -10)
  const go = (what: Shape, x: number, z: number): void => void s.add(what, x, 0.035, z)
  go(carShape(3), -0.4, -0.355)
  return {shape: s, long: 6, tris: Math.round(road.vertices / 3 / cells.length)}
}

const items = query.has('drogi') ? ROADS.filter(r => !only || only.includes(r.key)).map(r => ({name: r.name, n: r.id, ...roadSheet(r.id)})) : BRIDGE_LIST.filter(t => !only || only.includes(t.id)).flatMap((t, i) => {
  const ask = query.get('dlugosc')
  const sizes = ask === 'min' ? [t.min] : ask === 'max' ? [t.max] : ask ? [Math.min(t.max, Math.max(t.min, Number(ask)))] : [...new Set([t.min, t.max])]
  return sizes.map(n => ({name: t.name, n, ...sample(t, n, loadOf(t, i))}))
})
const cols = number('rzad', items.length > 6 ? 4 : items.length > 1 ? 2 : 1)
const cellX = Math.max(...items.map(i => i.long)) + 0.6
const cellZ = number('odstep', query.has('drogi') ? 4.8 : 3.8)
const rows = Math.ceil(items.length / cols)
const width = cols * cellX
const depth = rows * cellZ
items.forEach((it, i) => {
  const x = ((i % cols) - (cols - 1) / 2) * cellX
  const z = (Math.floor(i / cols) - (rows - 1) / 2) * cellZ
  const mesh = new Mesh(it.shape.build(), WORLD)
  mesh.castShadow = mesh.receiveShadow = true
  mesh.position.set(x, 0, z)
  scene.add(mesh)
  labels.push({at: new Vector3(x, -0.6, z + (query.has('drogi') ? 2.05 : 1.55)), text: `${it.name} · ${it.n} · ${it.tris}`})
})

const dark = number('noc', 0)
night.value = dark
const sun = new DirectionalLight(dark ? '#8fa8e8' : '#fff3dc', 2.7 - dark * 1.75)
const sky = new HemisphereLight(dark ? '#4a5c9c' : '#dff0ff', dark ? '#2a2f52' : '#a8a37c', 1.55 - dark * 0.5)
if (dark) scene.background = new Color('#232c55')
const from = 0.7 + number('slonce', 0)
sun.position.set(Math.sin(from) * 50, 66, Math.cos(from) * 50)
sun.castShadow = true
sun.shadow.mapSize.setScalar(4096)
sun.shadow.bias = -0.0006
sun.shadow.normalBias = 0.03
const span = Math.max(width, depth) * 0.75 + 2
Object.assign(sun.shadow.camera, {left: -span, right: span, top: span, bottom: -span, near: 1, far: 220})
scene.add(sun, sky)

const renderer = new WebGLRenderer({antialias: true, preserveDrawingBuffer: true})
renderer.toneMapping = ACESFilmicToneMapping
renderer.toneMappingExposure = 1.08
renderer.shadowMap.enabled = true
renderer.shadowMap.type = PCFSoftShadowMap
document.body.append(renderer.domElement)
const LENS = 14
const camera = new PerspectiveCamera(LENS, 1, 0.5, 900)

function draw(): void {
  const {innerWidth: w, innerHeight: h} = window
  renderer.setPixelRatio(window.devicePixelRatio)
  renderer.setSize(w, h)
  camera.aspect = w / h
  const tilt = (number('nachylenie', 32) * Math.PI) / 180
  const yaw = (number('kamera', 18) * Math.PI) / 180
  const tall = depth * Math.sin(tilt) + 2.6
  const fit = Math.max(tall / 2, width / camera.aspect / 2) / Math.tan((LENS * Math.PI) / 360)
  const distance = (fit * 1.04 + 1) / number('zblizenie', 1)
  const look = new Vector3(number('x', 0), number('y', 0.35), number('z', 0))
  camera.position.set(look.x + Math.sin(yaw) * Math.cos(tilt) * distance, look.y + Math.sin(tilt) * distance, look.z + Math.cos(yaw) * Math.cos(tilt) * distance)
  camera.lookAt(look)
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
;(window as unknown as {gotowe: boolean}).gotowe = true
