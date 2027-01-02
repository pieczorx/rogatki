// Arkusz aut w świetle gry: studio/auta.html?id=maluch,syrena
//   id, paliwo, nadwozie   filtry         kolor=2   numer koloru z katalogu     detal=0..2  z bliska, w ruchu, z daleka
//   blisko=1   auta na cały kadr          kat=35 pochyl=30 szer=26             obrót kamery, kąt w dół, obiektyw
//   drzwi=0    drzwi do góry zamknięte, jak w jeździe
//   rzad=9     ile aut w rzędzie          godzina=22 pora=zima pogoda=deszcz   jak w makiecie       podpis=0
//   scena=skala | benzyna | prad | wodor  zamiast aut: porównanie wielkości albo stacja złożona z kawałków
import {Mesh, type PerspectiveCamera, Vector3} from 'three'
import {PROJEKTY, autoModel, autoModelFar, autoModelMid} from '../src/client/render/auta/index.ts'
import {Shape, WORLD} from '../src/client/render/kit.ts'
import {grade} from '../src/client/render/post.ts'
import {Stage} from '../src/client/render/stage.ts'
import {AUTOS} from '../src/shared/catalog/auta.ts'
import {type WeatherKind, weatherOf, yearFrom} from '../src/shared/climate.ts'
import {type Rzecz, SCENY} from './auta-sceny.ts'

const q = new URLSearchParams(location.search)
const num = (name: string, fallback: number): number => Number(q.get(name) ?? fallback)

const canvas = document.createElement('canvas')
document.body.append(canvas)
const stage = new Stage(canvas, true)
stage.force.hour = num('godzina', 11)
stage.force.year = yearFrom({wiosna: 0.5, lato: 1.5, jesien: 2.5, zima: 3.5}[q.get('pora') ?? 'lato'] ?? 1.5)
stage.force.weather = weatherOf((q.get('pogoda') ?? 'slonce') as WeatherKind)
const {scene} = stage
const camera: PerspectiveCamera = stage.camera

const report: Record<string, number> = {}
const things: Rzecz[] = []
const scena = q.get('scena')
if (scena) things.push(...SCENY[scena]!())
else {
  const ids = q.get('id')?.split(',')
  const list = (ids ?? [...new Set([...AUTOS.keys(), ...Object.keys(PROJEKTY)])]).filter(id => {
    const t = AUTOS.get(id)
    return PROJEKTY[id] && (!q.has('paliwo') || t?.fuel === q.get('paliwo')) && (!q.has('nadwozie') || t?.body === q.get('nadwozie'))
  })
  const cols = Math.min(list.length, num('rzad', Math.ceil(Math.sqrt(list.length * 1.1))))
  list.forEach((id, i) => {
    const colors = AUTOS.get(id)?.colors ?? ['#c4392c']
    const color = q.get('barwa') ?? colors[num('kolor', i) % colors.length]!
    const zBliska = (one: string, c: string): Shape => autoModel(one, c, true, q.get('drzwi') !== '0')
    const shape = [zBliska, autoModelMid, autoModelFar][num('detal', 0)]!(id, color)
    report[id] = shape.vertices / 3
    things.push({
      shape,
      x: (i % cols) * num('odstepx', 1.15),
      z: Math.floor(i / cols) * num('odstepz', 0.72),
      name: q.has('trojkaty') ? `${id} ${shape.vertices / 3}` : (AUTOS.get(id)?.name ?? id)
    })
  })
}

const ground = new Shape()
const corners: Vector3[] = []
for (const t of things) {
  let [x0, x1, z0, z1, top] = [0, 0, 0, 0, 0]
  const {position: p} = t.shape
  for (let i = 0; i < p.length; i += 3) {
    ;[x0, x1] = [Math.min(x0, p[i]!), Math.max(x1, p[i]!)]
    ;[z0, z1] = [Math.min(z0, p[i + 2]!), Math.max(z1, p[i + 2]!)]
    top = Math.max(top, p[i + 1]!)
  }
  const [c, s] = [Math.cos(t.turn ?? 0), Math.sin(t.turn ?? 0)]
  if (!t.tlo) for (const x of [x0, x1]) for (const y of [0, top]) for (const z of [z0, z1]) corners.push(new Vector3(t.x + x * c + z * s, y, t.z - x * s + z * c))
  const all = new Shape().add(t.shape, 0, 0, 0, t.turn ?? 0)
  const mesh = new Mesh(all.build(), WORLD)
  mesh.position.set(t.x, t.y ?? 0, t.z)
  mesh.castShadow = mesh.receiveShadow = true
  scene.add(mesh)
}
ground.box(0, -0.3, 0, 300, 0.299, 300, scena ? '#7fae45' : '#8b8d95')
{
  const mesh = new Mesh(ground.build(), WORLD)
  mesh.receiveShadow = true
  scene.add(mesh)
}

const target = new Vector3()
for (const c of corners) target.add(c)
target.divideScalar(corners.length)
const yaw = (num('kat', 28) * Math.PI) / 180
const pitch = (num('pochyl', 34) * Math.PI) / 180
const away = new Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch))
let distance = 10
const fits = (d: number): boolean => {
  camera.position.copy(target).addScaledVector(away, d)
  camera.lookAt(target)
  camera.updateMatrixWorld()
  camera.updateProjectionMatrix()
  return corners.every(c => {
    const at = c.clone().project(camera)
    return Math.abs(at.x) < 0.95 && Math.abs(at.y) < 0.93
  })
}
const lens = (): void => {
  camera.fov = num('szer', 24)
  camera.near = 0.05
  camera.far = 600
  camera.aspect = innerWidth / innerHeight
  camera.clearViewOffset()
}
lens()
for (let round = 0; round < 5; round++) {
  let [low, high] = [0.3, 200]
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
  target.copy(camera.position).addScaledVector(ray, (target.y - camera.position.y) / ray.y)
}
distance /= num('zblizenie', 1.25)

let frame = 0
const draw = (now: number): void => {
  stage.follow(target.x, 0, target.z, true)
  stage.update(0.016, now)
  lens()
  fits(distance)
  stage.sun.shadow.camera.far = distance + 30
  Object.assign(scene.fog!, {near: 500, far: 900})
  grade.blur = 0
  stage.render()
  if (++frame < 5) requestAnimationFrame(draw)
  else done()
}
function done(): void {
  if (q.get('podpis') !== '0') {
    for (const {x, z, name, high} of things) {
      if (!name) continue
      const at = new Vector3(x, high ?? 0, z + (high ? 0 : 0.2)).project(camera)
      const label = document.createElement('div')
      label.className = 'nazwa'
      label.textContent = name
      label.style.left = `${((at.x + 1) / 2) * innerWidth}px`
      label.style.top = `${((1 - at.y) / 2) * innerHeight}px`
      document.body.append(label)
    }
  }
  Object.assign(window, {gotowe: true, trojkaty: report})
}
requestAnimationFrame(draw)
