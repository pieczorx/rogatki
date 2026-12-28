// Arkusz cudów świata, poza grą. ?tylko=tadz,luk&noc=1&kamera=30&nachylenie=30&rzad=30&odmiana=1&podpisy=0&pola=1&tor=1&zblizenie=1.2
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
import {CUDA_SWIATA} from '../src/shared/catalog/budynki/cuda-swiata.ts'
import {night, Shape, WORLD} from '../src/client/render/kit.ts'
import * as M from '../src/client/render/models/index.ts'
import {MODELE_CUDASWIATA} from '../src/client/render/models/budynki/cudaswiata.ts'
import {figure} from '../src/client/render/models/miasto/klocki.ts'

const query = new URLSearchParams(location.search)
const number = (name: string, fallback: number): number => Number(query.get(name) ?? fallback)
const only = query.get('tylko')?.split(',')
const items = CUDA_SWIATA.filter(b => b.id in MODELE_CUDASWIATA && (!only || only.includes(b.id)))

/** Ziarno, które daje odmianę o tym numerze */
function seedOf(id: string, want: number): number {
  const found: Shape[] = []
  for (let seed = 0; seed < 200; seed++) {
    const s = M.buildingModel(id, seed)
    if (!found.includes(s)) found.push(s)
    if (found.length > want) return seed
  }
  return 0
}
const topOf = (s: Shape): number => {
  let top = 0
  for (let i = 1; i < s.position.length; i += 3) top = Math.max(top, s.position[i]!)
  return top
}

const scene = new Scene()
const dark = number('noc', 0)
const place = (s: Shape): void => {
  const mesh = new Mesh(s.build(), WORLD)
  mesh.castShadow = mesh.receiveShadow = true
  scene.add(mesh)
}

const gap = number('odstep', 1.4)
const wide = number('rzad', items.length > 6 ? 46 : 40)
const rows: {list: typeof items; w: number; d: number}[] = []
for (const b of items) {
  const row = rows.at(-1)
  if (row && row.w + b.size + gap <= wide) {
    row.list.push(b)
    row.w += b.size + gap
    row.d = Math.max(row.d, b.size)
  } else rows.push({list: [b], w: b.size + gap, d: b.size})
}
const width = Math.max(...rows.map(r => r.w))
const deep = rows.reduce((n, r) => n + r.d + gap, 0)
place(new Shape().box(0, -0.5, 0, width + 90, 0.5, deep + 90, '#86b04c'))

const labels: {at: Vector3; text: string}[] = []
const corners: Vector3[] = []
let z = -deep / 2
for (const row of rows) {
  let x = -row.w / 2
  for (const b of row.list) {
    const s = M.buildingShape(b.id, seedOf(b.id, number('odmiana', 0)))
    const [cx, cz] = [x + gap / 2 + b.size / 2, z + row.d - b.size / 2]
    const all = new Shape().add(s, 0, 0, 0)
    if (query.has('pola')) {
      for (let i = 0; i < b.size; i++)
        for (let j = 0; j < b.size; j++) {
          const mark = b.plan?.[j]?.[i] ?? '#'
          if (mark !== ' ') all.box(i - b.size / 2 + 0.5, 0.012, j - b.size / 2 + 0.5, 0.86, 0.01, 0.86, mark === '.' ? '#30c0ff' : '#ff7a50')
        }
    }
    if (query.has('tor') && b.plan) {
      const n = b.size
      const lane = [...Array(n).keys()].find(i => b.plan!.every(r => r[i] === '.' || r[i] === ' ') && b.plan!.some(r => r[i] === '.'))
      const line = [...Array(n).keys()].find(j => [...b.plan![j]!].every(c => c === '.' || c === ' ') && b.plan![j]!.includes('.'))
      const track = new Shape().box(0, 0, 0, n + 1, 0.05, 0.6, '#a69a8c', {taperZ: 0.85})
      for (let t = -n / 2 - 0.4; t < n / 2 + 0.5; t += 0.19) track.box(t, 0.05, 0, 0.07, 0.028, 0.47, '#6b4a33')
      for (const m of [-0.155, 0.155]) track.box(0, 0.05, m, n + 1, 0.065, 0.035, '#c3c9d2')
      track.box(0.3, 0.13, 0, 1.6, 0.6, 0.5, '#d8452f', {taper: 0.94}).box(-1.5, 0.13, 0, 1.6, 0.6, 0.5, '#2f78b0', {taper: 0.94})
      if (lane !== undefined) all.add(track, lane - n / 2 + 0.5, 0, 0, Math.PI / 2)
      else if (line !== undefined) all.add(track, 0, 0, line - n / 2 + 0.5)
    }
    place(new Shape().add(all, cx, 0, cz, (number('obrot', 0) * Math.PI) / 180))
    // Dorosły i dom: bez nich nie widać skali
    const scale = new Shape()
    figure(scale, cx + b.size / 2 + 0.25, cz + b.size / 2 - 0.2, 0.34, '#d2563f')
    if (gap > 1.2) scale.add(M.buildingShape('dom', 3), cx + b.size / 2 + 0.7, 0, cz + b.size / 2 - 1)
    place(scale)
    const top = topOf(s)
    labels.push({at: new Vector3(cx, 0, cz + b.size / 2 + 0.12), text: `${b.name} · ${s.vertices / 3} · ${top.toFixed(1)}`})
    for (const px of [-1, 1]) for (const pz of [-1, 1]) for (const py of [0, top]) corners.push(new Vector3(cx + (px * b.size) / 2, py, cz + (pz * b.size) / 2))
    x += b.size + gap
  }
  z += row.d + gap
}

night.value = dark
scene.background = new Color(dark ? '#1c2447' : '#bfe0ee')
const sun = new DirectionalLight(dark ? '#8fa8e8' : '#fff1d8', 2.8 - dark * 2)
const sky = new HemisphereLight(dark ? '#42538f' : '#dcecff', dark ? '#252a4a' : '#a8a37c', 1.5 - dark * 0.6)
const from = 0.75 + number('slonce', 0)
sun.position.set(Math.sin(from) * 60, 62, Math.cos(from) * 60)
sun.castShadow = true
sun.shadow.mapSize.setScalar(4096)
sun.shadow.bias = -0.0006
sun.shadow.normalBias = 0.03
const span = Math.max(width, deep) * 0.75 + 6
Object.assign(sun.shadow.camera, {left: -span, right: span, top: span, bottom: -span, near: 1, far: 220})
scene.add(sun, sky)

const renderer = new WebGLRenderer({antialias: true, preserveDrawingBuffer: true})
renderer.toneMapping = ACESFilmicToneMapping
renderer.toneMappingExposure = 1.05
renderer.shadowMap.enabled = true
renderer.shadowMap.type = PCFSoftShadowMap
document.body.append(renderer.domElement)
const camera = new PerspectiveCamera(number('fov', 16), 1, 0.5, 1200)

function draw(): void {
  const {innerWidth: w, innerHeight: h} = window
  renderer.setPixelRatio(window.devicePixelRatio)
  renderer.setSize(w, h)
  camera.aspect = w / h
  const tilt = (number('nachylenie', 34) * Math.PI) / 180
  const yaw = (number('kamera', 0) * Math.PI) / 180
  const aim = new Vector3(number('x', 0), number('y', 0), number('z', 0))
  const look = (distance: number): void => {
    camera.position.set(Math.sin(yaw) * Math.cos(tilt), Math.sin(tilt), Math.cos(yaw) * Math.cos(tilt)).multiplyScalar(distance).add(aim)
    camera.lookAt(aim)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
  }
  // Odległość i środek dobieramy tak, żeby wszystkie rogi zmieściły się w kadrze
  let distance = 20
  for (let i = 0; i < 40; i++) {
    look(distance)
    const seen = corners.map(c => c.clone().project(camera))
    const box = [Math.min(...seen.map(p => p.x)), Math.max(...seen.map(p => p.x)), Math.min(...seen.map(p => p.y)), Math.max(...seen.map(p => p.y))]
    const size = Math.max(box[1]! - box[0]!, box[3]! - box[2]!) / 1.8
    const [mx, my] = [(box[0]! + box[1]!) / 2, (box[2]! + box[3]!) / 2]
    const reach = distance * Math.tan((camera.fov * Math.PI) / 360)
    if (!query.has('x')) aim.addScaledVector(new Vector3(1, 0, 0).applyQuaternion(camera.quaternion), mx * reach * camera.aspect)
    if (!query.has('y')) aim.addScaledVector(new Vector3(0, 1, 0).applyQuaternion(camera.quaternion), my * reach)
    distance *= size ** 0.8
  }
  look(distance / number('zblizenie', 1))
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
Object.assign(window, {gotowe: true})
