// Arkusz drobiazgów: /studio/drobiazgi.html?grupa=latarnie&tylko=toro,andon&noc=1&kamera=20&rzad=8&kolor=%23ff00aa&podpisy=0
// Chodniki, każdy z zakrętem, placem i skrzyżowaniem: /studio/drobiazgi.html?grupa=chodniki&rzad=3&nachylenie=50
import {
  ACESFilmicToneMapping,
  Color,
  DirectionalLight,
  HemisphereLight,
  Mesh,
  MeshStandardMaterial,
  PCFSoftShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  Vector3,
  WebGLRenderer
} from 'three'
import {OZDOBA_LIST} from '../src/shared/catalog/ozdoby.ts'
import {footMask, plazaAt, type RoadType, WALKWAYS} from '../src/shared/drogi.ts'
import {type Dir, DX, DY, SIDES} from '../src/shared/geo.ts'
import {pave} from '../src/client/render/models/nawierzchnie.ts'
import {night, Shape, WORLD} from '../src/client/render/kit.ts'
import {tourist} from '../src/client/render/models/budynki/cuda/czesci.ts'
import {ozdobaModel} from '../src/client/render/models/ozdoby/index.ts'
import {powierzchnia} from '../src/client/render/tablice.ts'

const query = new URLSearchParams(location.search)
const number = (name: string, fallback: number): number => Number(query.get(name) ?? fallback)
const only = query.get('tylko')?.split(',')
const paint = query.get('kolor') ?? undefined
const list = OZDOBA_LIST.filter(o => (only ? only.includes(o.id) : o.group === (query.get('grupa') ?? 'latarnie')))

const scene = new Scene()
const dark = number('noc', 0)
night.value = dark
scene.background = new Color(dark ? '#1b2450' : '#c4e6f3')
const place = (s: Shape): void => {
  const mesh = new Mesh(s.build(), WORLD)
  mesh.castShadow = mesh.receiveShadow = true
  scene.add(mesh)
}
const PLAN = ['.#....', '####..', '.#####', '..##.#', '.....#']
/** Kawałek chodnika ze wszystkim, co może się z nim stać */
function patch(type: RoadType): Shape {
  const on = (x: number, y: number): boolean => PLAN[y]?.[x] === '#'
  const view = {
    road: (x: number, y: number) => (on(x, y) ? 256 | SIDES.reduce((m, d) => m | (on(x + DX[d], y + DY[d]) ? 1 << d : 0), 0) : 0),
    surface: () => type.id
  }
  const s = new Shape()
  for (let y = 0; y < PLAN.length; y++)
    for (let x = 0; x < 6; x++) {
      if (!on(x, y)) continue
      const field = {s, x, y, mask: footMask(view, x, y), level: 0, rise: [0, 0, 0, 0, 0, 0, 0, 0]}
      pave(field, type, {high: true, around: {plaza: (d: Dir) => plazaAt(view, x, y, d)}})
    }
  return new Shape().add(s, -3, 0, -2.5)
}
const walks = query.get('grupa') === 'chodniki' ? WALKWAYS.filter(w => !only || only.includes(w.key)) : []
const count = walks.length || list.length
const cols = Math.min(count, number('rzad', Math.ceil(Math.sqrt(count * 1.5))))
const rows = Math.ceil(count / cols)
const cell = walks.length ? 6.6 : number('odstep', 1.15)
const width = cols * cell
const depth = rows * cell
const tall = number('wysokosc', 0)
place(new Shape().box(0, -0.6, 0, width + 160, 0.594, depth + 160, '#86b84a'))
const labels: {at: Vector3; text: string}[] = []
list.forEach((o, i) => {
  const x = ((i % cols) - (cols - 1) / 2) * cell
  const z = (Math.floor(i / cols) - (rows - 1) / 2) * cell
  const {shape, screens} = ozdobaModel(o.id, paint)
  const all = new Shape()
  // Ściana za tym, co wisi, i człowiek dla skali
  const up = o.mount ? 0.45 : 0
  if (o.mount) all.box(0, 0, -0.05, 1, 0.9, 0.1, '#d9cdb6')
  if (query.get('ludzie') !== '0') tourist(all, 0.42, 0.3, i)
  all.add(shape, 0, up, 0)
  place(new Shape().add(all, x, 0, z))
  for (const e of screens) {
    const map = powierzchnia(
      {id: 0, type: o.id, x: 0, y: 0, turn: 0, owner: 0, color: paint} as unknown as Parameters<typeof powierzchnia>[0],
      e
    )
    const board = new Mesh(new PlaneGeometry(e.w, e.h), new MeshStandardMaterial({map, transparent: !e.paper}))
    board.rotation.order = 'YXZ'
    board.rotation.set(-(e.lean ?? 0), e.turn ?? 0, 0)
    board.position.set(x + e.x, up + e.y, z + e.z)
    scene.add(board)
  }
  labels.push({at: new Vector3(x, 0, z + 0.36), text: `${o.id} ${shape.vertices / 3}`})
})

walks.forEach((w, i) => {
  const x = ((i % cols) - (cols - 1) / 2) * cell
  const z = (Math.floor(i / cols) - (rows - 1) / 2) * cell
  const s = patch(w)
  if (query.get('ludzie') !== '0') tourist(s, -0.5, 0.5, i)
  place(new Shape().add(s, x, 0, z))
  labels.push({at: new Vector3(x, 0, z + 2.6), text: `${w.key} ${s.vertices / 3}`})
})

const sun = new DirectionalLight('#fff3dc', 2.7 - dark * 2)
const sky = new HemisphereLight('#dff0ff', '#a8a37c', 1.55 - dark * 0.75)
if (dark) {
  sun.color.set('#8fa8e8')
  sky.color.set('#4a5c9c')
  sky.groundColor.set('#2a2f52')
}
const from = 0.7 + number('slonce', 0)
sun.position.set(Math.sin(from) * 60, 76, Math.cos(from) * 60)
sun.castShadow = true
sun.shadow.mapSize.setScalar(4096)
sun.shadow.bias = -0.0006
sun.shadow.normalBias = 0.01
const span = Math.max(width, depth) * 0.75 + 5
Object.assign(sun.shadow.camera, {left: -span, right: span, top: span, bottom: -span, near: 1, far: 260})
scene.add(sun, sky)

const renderer = new WebGLRenderer({antialias: true, preserveDrawingBuffer: true})
renderer.toneMapping = ACESFilmicToneMapping
renderer.toneMappingExposure = 1.08
renderer.shadowMap.enabled = true
renderer.shadowMap.type = PCFSoftShadowMap
document.body.append(renderer.domElement)
const LENS = number('fov', 16)
const camera = new PerspectiveCamera(LENS, 1, 0.5, 1500)

function draw(): void {
  const {innerWidth: w, innerHeight: h} = window
  renderer.setPixelRatio(window.devicePixelRatio)
  renderer.setSize(w, h)
  camera.aspect = w / h
  const tilt = (number('nachylenie', 34) * Math.PI) / 180
  const up = tall || 1
  const high = depth * Math.sin(tilt) + up * Math.cos(tilt)
  const fit = Math.max(high / 2, width / camera.aspect / 2) / Math.tan((LENS * Math.PI) / 360)
  const distance = (fit * 1.1 + depth / 2) / number('zblizenie', 1)
  const yaw = (number('kamera', 25) * Math.PI) / 180
  const goal = new Vector3(number('cx', 0), number('cel', up * 0.42), number('cz', 0))
  camera.position
    .set(Math.sin(yaw) * Math.cos(tilt), Math.sin(tilt), Math.cos(yaw) * Math.cos(tilt))
    .multiplyScalar(distance)
    .add(goal)
  camera.lookAt(goal)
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
    if (dark) Object.assign(tag.style, {color: '#fff', textShadow: 'none'})
    document.body.append(tag)
  }
}
draw()
addEventListener('resize', draw)
