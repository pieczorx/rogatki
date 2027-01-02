// Arkusz statków i budynków portowych, w świetle gry: studio/statki.html?grupa=mem,motor
//   id=titanik,kuter     tylko te       porty=1  budynki z półki port       odmian=2   ile odmian budynku
//   kat=55 pochyl=40     kamera         blisko=1 jeden na cały kadr         rzad=16 odstep=0.7   rozkład
//   daleko=1  model z daleka   czesci=0  bez ruchomych   ludzie=1  pionki na miejscach   woda=0  widać dno
//   tlum=60   pasażerowie na wolnym pokładzie
//   zaloga=1   prawdziwi ludzie na miejscach, a sternik przy wiosłach albo sterze   faza=0.2  chwila ruchu wiosła 0-1   cialo=krepa  jedna sylwetka   lite=1  ludzie z daleka
//   kolor=2   który kolor z katalogu   godzina=22   podpis=0
import {Mesh, type PerspectiveCamera, Vector3} from 'three'
import {Actor, type Doing} from '../src/client/render/chars/actor.ts'
import {Cast} from '../src/client/render/chars/cast.ts'
import type {Punkt} from '../src/client/render/chars/zaloga.ts'
import {Shape, WORLD} from '../src/client/render/kit.ts'
import {peg} from '../src/client/render/models/bits.ts'
import {buildingShape} from '../src/client/render/models/index.ts'
import {grade} from '../src/client/render/post.ts'
import {Stage} from '../src/client/render/stage.ts'
import {STATKI_3D, statekModel, statekModelFar, statekParts, statekSeats, statekShape} from '../src/client/render/statki/index.ts'
import {crewAt, strokeOf} from '../src/client/render/statki/chwyty.ts'
import {miejscaTlumu} from '../src/client/render/statki/tlum.ts'
import {BUILDING_LIST} from '../src/shared/catalog/buildings.ts'
import {STATEK_LIST, statekType} from '../src/shared/catalog/statki.ts'
import {BEARDS, BODIES, type BodyId, CAVE_WEAR, HAIRS} from '../src/shared/ludzie.ts'
import {weatherOf, yearFrom} from '../src/shared/climate.ts'

const q = new URLSearchParams(location.search)
const num = (name: string, fallback: number): number => Number(q.get(name) ?? fallback)
const ids = q.get('id')?.split(',')
const groups = q.get('grupa')?.split(',')
const water = q.get('woda') !== '0'

interface Rzecz {
  id: string
  s: Shape
  l: number
  w: number
  h: number
  port: boolean
  size: number
}
const box = (s: Shape): {l: number; w: number; h: number} => {
  let [l, w, h] = [0, 0, 0]
  for (let i = 0; i < s.position.length; i += 3) {
    l = Math.max(l, Math.abs(s.position[i]!))
    h = Math.max(h, s.position[i + 1]!)
    w = Math.max(w, Math.abs(s.position[i + 2]!))
  }
  return {l: l * 2, w: w * 2, h}
}
const colorOf = (id: string): string => {
  const {colors} = statekType(id)
  return colors[num('kolor', 0) % colors.length]!
}
const report: Record<string, string> = {}
let list: Rzecz[] = []
if (q.has('porty')) {
  for (const b of BUILDING_LIST) {
    if (ids ? !ids.includes(b.id) : b.shelf !== 'port' && !b.naMorzu) continue
    const seen = new Set<Shape>()
    for (let i = 0; i < 200 && seen.size < num('odmian', 1); i++) seen.add(buildingShape(b.id, i))
    for (const s of seen) list.push({id: b.id, s, ...box(s), port: true, size: b.size})
    report[b.id] = [...seen].map(s => s.vertices / 3).join(' ')
  }
} else {
  for (const t of STATEK_LIST) {
    if (!STATKI_3D[t.id]) continue
    const color = colorOf(t.id)
    const s = new Shape().add(q.has('daleko') ? statekModelFar(t.id, color) : q.get('czesci') === '0' || q.has('zaloga') ? statekModel(t.id, color) : statekShape(t.id, color))
    report[t.id] = `${s.vertices / 3} daleko ${statekModelFar(t.id, color).vertices / 3}`
    if (q.has('ludzie')) for (const [i, m] of statekSeats(t.id).entries()) peg(s, m.x, m.y - (m.sit ? 0.1 : 0), m.z, 0.34, i ? '#5a7f8c' : '#f07a2a')
    if (q.has('tlum'))
      for (const [i, m] of miejscaTlumu(t.id).slice(0, num('tlum', 60)).entries())
        peg(s, m.x, m.y - (m.sit ? 0.06 : 0), m.z, 0.27, ['#e8743b', '#3f9fc7', '#f0bf2a', '#8f5aa8'][i % 4]!)
    list.push({id: t.id, s, ...box(s), port: false, size: 0})
  }
  if (groups) list = list.filter(r => groups.includes(STATEK_LIST.find(t => t.id === r.id)!.group))
}
if (ids) list = list.filter(r => ids.includes(r.id)).sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id))
list = list.slice(num('od', 0), num('od', 0) + num('ile', 999))

const canvas = document.createElement('canvas')
document.body.append(canvas)
const stage = new Stage(canvas, true)
stage.force.hour = num('godzina', 11)
stage.force.year = yearFrom({wiosna: 0.5, lato: 1.5, jesien: 2.5, zima: 3.5}[q.get('pora') ?? 'lato'] ?? 1.5)
stage.force.weather = weatherOf('slonce')
const {scene} = stage
const camera: PerspectiveCamera = stage.camera

const gap = num('odstep', 0.6)
const rowWide = Math.max(q.has('blisko') ? 1 : num('rzad', 12), ...list.map(r => r.l))
const places: (Rzecz & {x: number; z: number})[] = []
{
  let [x, z, deep] = [0, 0, 0]
  for (const r of list) {
    if (x > 0 && x + r.l > rowWide + 0.01) {
      x = 0
      z += deep + gap
      deep = 0
    }
    // Rząd ma głębokość najszerszego, więc środek ustala się po nim
    places.push({...r, x: x + r.l / 2, z: z + r.w / 2})
    x += r.l + gap
    deep = Math.max(deep, r.w)
  }
}
const add = (s: Shape): void => {
  const m = new Mesh(s.build(), WORLD)
  m.castShadow = m.receiveShadow = true
  scene.add(m)
}
const ground = new Shape().look({season: 'czysty'})
const wide = Math.max(...places.map(p => p.x + p.l / 2))
const deep = Math.max(...places.map(p => p.z + p.w / 2))
if (water) ground.as({gloss: 0.6}, g => g.box(wide / 2, -10, deep / 2, 400, q.has('porty') ? 9.78 : 10, 400, '#3f93b8'))
else ground.box(wide / 2, -1.2, deep / 2, 400, 0.2, 400, '#8fa9b0')
for (const p of places) {
  add(new Shape().add(p.s, p.x, 0, p.z))
  // Ląd pod tym, co stoi na ziemi, a przy pomoście tylko od frontu
  if (!p.port) continue
  const b = BUILDING_LIST.find(t => t.id === p.id)!
  // Na otwartym morzu dookoła jest sama woda
  if (b.naMorzu) continue
  if (b.onWater) ground.box(p.x, -0.9, p.z + p.size / 2 + 0.3, p.size + 0.4, 0.9, 0.6, '#e6d3a0')
  else ground.box(p.x, -0.9, p.z + 0.1, p.size + 0.4, 0.9, p.size + 0.3, '#a8b878')
}
add(ground)

const target = new Vector3(wide / 2, 0.2, deep / 2)
const yaw = (num('kat', 25) * Math.PI) / 180
const pitch = (num('pochyl', 40) * Math.PI) / 180
const away = new Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch))
const corners: Vector3[] = []
for (const p of places) for (const x of [-p.l / 2, p.l / 2]) for (const y of [0, p.h]) for (const z of [-p.w / 2, p.w / 2]) corners.push(new Vector3(p.x + x, y, p.z + z))
const fits = (distance: number): boolean => {
  camera.fov = num('szer', 26)
  camera.aspect = innerWidth / innerHeight
  camera.near = 0.1
  camera.far = 900
  camera.clearViewOffset()
  camera.position.copy(target).addScaledVector(away, distance)
  camera.lookAt(target)
  camera.updateMatrixWorld()
  camera.updateProjectionMatrix()
  return corners.every(c => {
    const at = c.clone().project(camera)
    return Math.abs(at.x) < 0.96 && Math.abs(at.y) < 0.94
  })
}
let distance = 10
for (let round = 0; round < 6; round++) {
  let [low, high] = [0.5, 400]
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
  target.copy(camera.position.clone().addScaledVector(ray, (0.2 - camera.position.y) / ray.y))
}
distance /= num('zblizenie', 1)
target.x += num('dx', 0)
target.z += num('dz', 0)
target.y += num('dy', 0)

const phase = num('faza', 0.2)
if (q.has('zaloga'))
  for (const p of places)
    for (const part of p.port ? [] : statekParts(p.id, colorOf(p.id))) {
      if (!part.shape) continue
      const m = new Mesh(part.shape.build(), WORLD)
      const [turn, tilt] = part.kind === 'wioslo' ? strokeOf(part, phase, 1) : [part.turn, 0]
      m.position.set(p.x + part.x, part.y, p.z + part.z)
      m.rotation.set(tilt, turn, 0, 'YXZ')
      m.castShadow = true
      scene.add(m)
    }
const cast = new Cast(scene)
const nth = <T extends string>(o: Record<T, unknown>, i: number): T => (Object.keys(o) as T[])[i % Object.keys(o).length]!
const crew = (q.has('zaloga') ? places : []).flatMap((p, k) =>
  p.port
    ? []
    : statekSeats(p.id).map((m, n) => {
        const i = k * 5 + n
        const look = {body: (q.get('cialo') as BodyId | null) ?? nth(BODIES, i), skin: (i * 5) % 12, face: i % 14, hair: nth(HAIRS, i * 3), hairColor: (i * 3) % 16, beard: nth(BEARDS, i * 7)}
        const actor = new Actor({...look, wear: CAVE_WEAR}, i)
        const {ahead, left, right, ...how} = crewAt(p.id, colorOf(p.id), n, phase, 1)
        const at = (g: Punkt | null): Punkt | null => g && [p.x + g[0], g[1], p.z + g[2]]
        const doing: Doing = {
          x: p.x + m.x + Math.cos(m.angle) * ahead,
          y: m.y - (m.sit ? actor.seat : 0),
          z: p.z + m.z + Math.sin(m.angle) * ahead,
          speed: 0,
          seat: m.sit ? 'siedzi' : null,
          deck: {...how, left: at(left), right: at(right), duck: 0}
        }
        actor.yaw = doing.yaw = Math.PI / 2 - m.angle
        return {actor, doing}
      })
)

let frame = 0
const draw = (now: number): void => {
  stage.follow(target.x, 0, target.z, true)
  stage.update(0.016, now)
  fits(distance)
  stage.sun.shadow.camera.far = distance + 40
  Object.assign(scene.fog!, {near: 700, far: 1200})
  grade.blur = 0
  cast.begin()
  for (const {actor, doing} of crew) {
    actor.update(0.3, doing)
    actor.draw(cast, {...doing, lite: q.has('lite'), far: q.has('lite')})
  }
  cast.end(0.016)
  stage.render()
  if (++frame < 4) requestAnimationFrame(draw)
  else done()
}
function done(): void {
  if (q.get('podpis') !== '0') {
    for (const p of places) {
      const at = new Vector3(p.x, 0, p.z + p.w / 2 + 0.1).project(camera)
      const label = document.createElement('div')
      label.className = 'nazwa'
      label.textContent = p.id
      label.style.left = `${((at.x + 1) / 2) * innerWidth}px`
      label.style.top = `${((1 - at.y) / 2) * innerHeight}px`
      document.body.append(label)
    }
  }
  Object.assign(window, {gotowe: true, trojkaty: report})
}
requestAnimationFrame(draw)
