// Arkusz cudów Europy: /studio/cuda.html?tylko=ajfel,luzu&noc=1&kamera=30&nachylenie=30&zblizenie=1.2&rzad=4&tor=1&podpisy=0&cel=3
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
import {CUDA} from '../src/shared/catalog/budynki/cuda.ts'
import {night, Shape, WORLD} from '../src/client/render/kit.ts'
import {tourist} from '../src/client/render/models/budynki/cuda/czesci.ts'
import {MODELE_CUDA} from '../src/client/render/models/budynki/cuda.ts'
import {buildingShape, stationShape} from '../src/client/render/models/index.ts'

const query = new URLSearchParams(location.search)
const number = (name: string, fallback: number): number => Number(query.get(name) ?? fallback)
const only = query.get('tylko')?.split(',')
const list = CUDA.filter(b => MODELE_CUDA[b.id] && (!only || only.includes(b.id)))

/** Tor z peronem i wagonem pod spodem: widać, czy naprawdę się mieści */
function line(size: number): Shape {
  const s = new Shape()
  const l = size + 2
  s.box(0, 0, 0, l, 0.05, 0.6, '#a69a8c', {taperZ: 0.85})
  for (let x = -l / 2 + 0.1; x < l / 2; x += 0.19) s.box(x, 0.05, 0, 0.07, 0.028, 0.47, '#6b4a33')
  for (const z of [-0.155, 0.155]) s.box(0, 0.05, z, l, 0.065, 0.035, '#c3c9d2')
  for (const x of [-1.6, 0, 1.6]) s.bevel(x, 0.2, 0, 1.5, 0.56, 0.5, x ? '#d8453a' : '#f0bf2a', {r: 0.06, bottom: true, top: '#e8e2d4'})
  if (number('tor', 0) > 1) s.add(stationShape(number('tor', 0), 'rail', 5))
  return s
}

const scene = new Scene()
const dark = number('noc', 0)
night.value = dark
scene.background = new Color(dark ? '#1b2450' : '#c4e6f3')
const place = (s: Shape): void => {
  const mesh = new Mesh(s.build(), WORLD)
  mesh.castShadow = mesh.receiveShadow = true
  scene.add(mesh)
}
const cols = Math.min(list.length, number('rzad', Math.ceil(Math.sqrt(list.length * 1.5))))
const rows = Math.ceil(list.length / cols)
const cell = Math.max(...list.map(b => b.size)) + number('odstep', 1)
const width = cols * cell
const depth = rows * cell
const tall = number('wysokosc', 0)
place(new Shape().box(0, -0.6, 0, width + 160, 0.594, depth + 160, '#86b84a'))
const labels: {at: Vector3; text: string}[] = []
list.forEach((b, i) => {
  const x = ((i % cols) - (cols - 1) / 2) * cell
  const z = (Math.floor(i / cols) - (rows - 1) / 2) * cell
  const shape = buildingShape(b.id, 1)
  const all = new Shape().add(shape)
  if (query.has('tor')) all.add(line(b.size), 0, 0, 0, query.get('os') === 'z' ? Math.PI / 2 : 0)
  // Ludzie przed frontem dla skali
  for (let k = 0; k < 3; k++) tourist(all, -0.4 + k * 0.35, b.size / 2 + 0.25, k + i)
  place(new Shape().add(all, x, 0, z, (number('obrot', 0) * Math.PI) / 180))
  labels.push({at: new Vector3(x, 0, z + b.size / 2 + 0.4), text: `${b.name} ${shape.vertices / 3}`})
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
sun.shadow.normalBias = 0.03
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
  const up = tall || Math.max(...list.map(b => new Mesh(buildingShape(b.id, 1).build()).geometry.boundingSphere!.center.y * 2))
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
