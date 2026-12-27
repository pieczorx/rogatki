// Stykówka modeli, poza grą: studio/pojazdy.html?klasa=zespol&operator=polregio
//   klasa, operator, pudlo, miasto, id=en57,sm42   filtry
//   blisko=1   jeden pojazd na cały kadr      kat=35   obrót kamery w stopniach      pochyl=50   kąt w dół
//   kolumny=3  szerokość rzędu w polach: rzad=14        od=0&ile=20   wycinek listy
//   noc=1      świecące okna    luk=1   człony na łuku   ladunek=0.7   zapełnienie wagonów   kolor=%23ff0000,%23ffffff
//   podpis=0   bez nazw          czlony=1   tylko pierwsze człony, do oglądania twarzy
import {
  ACESFilmicToneMapping,
  Color,
  DirectionalLight,
  HemisphereLight,
  Mesh,
  PCFShadowMap,
  PerspectiveCamera,
  Scene,
  Vector3,
  WebGLRenderer
} from 'three'
import {night, Shape, WORLD} from '../src/client/render/kit.ts'
import {cargoLoad, vehicleSections} from '../src/client/render/vehicles/index.ts'
import type {Vehicle} from '../src/shared/catalog/types.ts'
import {GOODS} from '../src/shared/catalog/types.ts'
import {VEHICLE_LIST} from '../src/shared/catalog/vehicles.ts'

const q = new URLSearchParams(location.search)
const num = (name: string, fallback: number): number => Number(q.get(name) ?? fallback)
const among = (name: string, value: string | undefined): boolean => !q.has(name) || (q.get(name) ?? '').split(',').includes(value ?? '')

const ids = q.get('id')?.split(',')
let list = VEHICLE_LIST.filter(
  v =>
    among('klasa', v.class) &&
    among('operator', v.operator) &&
    among('pudlo', v.look.body) &&
    among('miasto', v.city) &&
    among('czolo', v.look.nose) &&
    among('malowanie', v.look.pattern) &&
    (!ids || ids.includes(v.id))
)
if (ids) list = [...list].sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id))
list = list.slice(num('od', 0), num('od', 0) + num('ile', 999))
const shown = num('czlony', 99)
const count = (v: Vehicle): number => Math.min(shown, v.look.sections)
const lengthOf = (v: Vehicle): number => v.look.length * count(v)

const paints = q.get('kolor')?.split(',')
const paint = paints ? {body: paints[0]!, accent: paints[1] ?? paints[0]!} : undefined
const fill = num('ladunek', 0)
const close = q.has('blisko')

const scene = new Scene()
night.value = num('noc', 0)
const dark = night.value > 0
scene.background = new Color(dark ? '#1c2a44' : '#8fbf4d')
const sun = new DirectionalLight(dark ? '#8ea6d8' : '#fff3dc', dark ? 0.5 : 2.6)
scene.add(new HemisphereLight(dark ? '#5a6da0' : '#dff0ff', dark ? '#2a3040' : '#a9b56b', dark ? 0.6 : 1.2), sun, sun.target)

/** Rozkład w rzędach: długie pojazdy zajmują cały rząd */
const longest = Math.max(...list.map(lengthOf))
const rowWide = Math.max(num('rzad', close ? 1 : 13), longest)
const rowHigh = num('odstep', 1.25)
const places: {v: Vehicle; x: number; z: number}[] = []
{
  let x = 0
  let z = 0
  for (const v of list) {
    const l = lengthOf(v)
    if (x > 0 && x + l > rowWide + 0.01) {
      x = 0
      z += rowHigh
    }
    places.push({v, x: x + l / 2, z})
    x += l + 0.45
  }
}
const deep = Math.max(...places.map(p => p.z))
const wide = Math.max(...places.map(p => p.x + lengthOf(p.v) / 2))

const report: Record<string, number[]> = {}
const mesh = (s: Shape): Mesh => {
  const m = new Mesh(s.build(), WORLD)
  m.castShadow = true
  m.receiveShadow = true
  return m
}
for (const {v, x, z} of places) {
  const sections = vehicleSections(v, paint).slice(0, shown)
  report[v.id] = sections.map(s => s.vertices / 3)
  const l = v.look.length
  const n = sections.length
  const ground = new Shape()
  for (const [i, s] of sections.entries()) {
    const m = mesh(s)
    const along = ((n - 1) / 2 - i) * l
    if (q.has('luk')) {
      // Ten sam łuk, po którym pojedzie pociąg: promień zakrętu to około 2 pól
      const r = num('luk', 1) > 1 ? num('luk', 1) : 3
      const a = along / r
      m.position.set(x + Math.sin(a) * r, 0, z + r - Math.cos(a) * r)
      m.rotation.y = -a
    } else m.position.set(x + along, 0, z)
    scene.add(m)
    if (fill > 0 && v.class === 'towarowy') {
      const goods = Object.values(GOODS)[(v.id.length + i) % 9]!
      const load = mesh(cargoLoad(v, q.has('towar') ? GOODS[q.get('towar') as keyof typeof GOODS].color : goods.color, fill))
      load.position.copy(m.position)
      load.rotation.copy(m.rotation)
      scene.add(load)
    }
  }
  if (!q.has('luk')) {
    const half = (l * n) / 2 + 0.12
    for (let t = -half + 0.05; t < half; t += 0.19) ground.box(x + t, -0.105, z, 0.07, 0.02, 0.47, '#6b4a33')
    for (const side of [-0.155, 0.155]) ground.box(x, -0.09, z + side, half * 2, 0.09, 0.034, '#6f6a70', {top: '#c3c9d2'})
    ground.box(x, -0.13, z, half * 2, 0.035, 0.72, '#a69a8c', {taperZ: 0.86, taper: 1})
  }
  scene.add(mesh(ground))
}
const floor = new Shape().quad([-30, -0.13, 60], [60, -0.13, 60], [60, -0.13, -40], [-30, -0.13, -40], '#8fbf4d')
scene.add(mesh(floor))

const renderer = new WebGLRenderer({antialias: true, preserveDrawingBuffer: true})
renderer.setPixelRatio(devicePixelRatio)
renderer.setSize(innerWidth, innerHeight)
renderer.toneMapping = ACESFilmicToneMapping
renderer.toneMappingExposure = 1.08
renderer.shadowMap.enabled = true
renderer.shadowMap.type = PCFShadowMap
document.body.append(renderer.domElement)

const camera = new PerspectiveCamera(num('szer', 30), innerWidth / innerHeight, 0.5, 400)
const target = new Vector3(wide / 2, 0.25, deep / 2)
const yaw = (num('kat', 55) * Math.PI) / 180
const pitch = (num('pochyl', 50) * Math.PI) / 180
const away = new Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch))

/** Najmniejsza odległość, z której widać wszystkie narożniki */
const corners: Vector3[] = []
for (const p of places) {
  const half = lengthOf(p.v) / 2
  for (const x of [-half, half]) for (const y of [0, 0.7]) for (const z of [-0.3, 0.3]) corners.push(new Vector3(p.x + x, y, p.z + z))
}
const fits = (distance: number): boolean => {
  camera.position.copy(target).addScaledVector(away, distance)
  camera.lookAt(target)
  camera.updateMatrixWorld()
  camera.updateProjectionMatrix()
  const limit = close ? 0.9 : 0.96
  return corners.every(c => {
    const at = c.clone().project(camera)
    return Math.abs(at.x) < limit && Math.abs(at.y) < limit
  })
}
let distance = num('dal', 0)
if (!distance) {
  // Środek siatki po rzucie perspektywicznym nie wypada w środku kadru, więc cel trzeba dociągnąć
  for (let round = 0; round < 6; round++) {
    let low = 1
    let high = 200
    for (let i = 0; i < 24; i++) {
      const mid = (low + high) / 2
      if (fits(mid)) high = mid
      else low = mid
    }
    distance = high
    fits(distance)
    const seen = corners.map(c => c.clone().project(camera))
    const cx = (Math.max(...seen.map(c => c.x)) + Math.min(...seen.map(c => c.x))) / 2
    const cy = (Math.max(...seen.map(c => c.y)) + Math.min(...seen.map(c => c.y))) / 2
    const ray = new Vector3(cx, cy, 0.5).unproject(camera).sub(camera.position).normalize()
    const hit = camera.position.clone().addScaledVector(ray, (0.25 - camera.position.y) / ray.y)
    target.copy(hit)
  }
}
fits(distance)

sun.position.copy(target).add(new Vector3(-6, 11, 7).normalize().multiplyScalar(40))
sun.target.position.copy(target)
sun.castShadow = true
sun.shadow.mapSize.setScalar(4096)
sun.shadow.bias = -0.0006
sun.shadow.normalBias = 0.02
{
  const span = Math.max(wide, deep) / 2 + 3
  const cam = sun.shadow.camera
  cam.left = cam.bottom = -span
  cam.right = cam.top = span
  cam.near = 1
  cam.far = 100
}

renderer.render(scene, camera)
if (q.get('podpis') !== '0') {
  for (const {v, x, z} of places) {
    const at = new Vector3(x, 0, z + 0.42).project(camera)
    const label = document.createElement('div')
    label.className = 'nazwa'
    label.textContent = `${v.id}: ${v.name}`
    label.style.left = `${((at.x + 1) / 2) * innerWidth}px`
    label.style.top = `${((1 - at.y) / 2) * innerHeight}px`
    document.body.append(label)
  }
}
Object.assign(window, {gotowe: true, trojkaty: report})
