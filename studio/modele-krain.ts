// Arkusz modeli z krain. ?grupa=flora|zwierzeta|cuda|skarby&od=0&ile=24&rzad=8&zblizenie=1&nachylenie=28&obrot=30&tylko=palma,klon
import {ACESFilmicToneMapping, Color, DirectionalLight, HemisphereLight, Mesh, PCFSoftShadowMap, PerspectiveCamera, Scene, Vector3, WebGLRenderer} from 'three'
import {SIGHT_KINDS} from '../src/shared/cudanatury.ts'
import {FIND_IDS} from '../src/shared/finds.ts'
import {Shape, WORLD} from '../src/client/render/kit.ts'
import {sightShape} from '../src/client/render/models/cudanatury.ts'
import {FLORA_KINDS, floraShape} from '../src/client/render/models/krainy.ts'
import {BODIES, type Body, type BodyKind, ZOO} from '../src/client/render/models/zwierzeta.ts'
import {findShape} from '../src/client/render/models/skarby.ts'

const query = new URLSearchParams(location.search)
const number = (name: string, fallback: number): number => Number(query.get(name) ?? fallback)

interface Item {
  name: string
  shape: Shape
}
const distinct = (make: (seed: number) => Shape, limit: number): Shape[] => {
  const found = new Set<Shape>()
  for (let i = 0; i < 300 && found.size < limit; i++) found.add(make(i))
  return [...found]
}
const each = number('odmian', 1)
const GROUPS: Record<string, () => Item[] | Promise<Item[]>> = {
  flora: () => FLORA_KINDS.flatMap(k => distinct(seed => floraShape(k, seed), each).map(shape => ({name: k, shape}))),
  skarby: () => FIND_IDS.map(id => ({name: id, shape: findShape(id)})),
  zwierzeta: () => [
    ...(Object.keys(BODIES) as BodyKind[]).map(kind => {
      const b: Body = BODIES[kind]
      const shape = new Shape().add(ZOO[kind](), 0, 0, 0).add(ZOO[`${kind}Glowa`](), b.neck[0], b.neck[1], 0)
      for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const) shape.add(ZOO[`${kind}Noga`](), b.long * 0.62 * x, b.legs, b.wide * 0.6 * z)
      return {name: kind, shape}
    }),
    ...(['pingwin', 'foka', 'zuraw', 'flaming', 'czapla', 'strus', 'krab', 'zolw', 'zaba', 'malpa', 'paw'] as const).map(k => ({name: k, shape: ZOO[k]()})),
    ...(['sep', 'papuga', 'ara', 'mewa'] as const).map(k => ({
      name: k,
      shape: new Shape().add(ZOO[k](), 0, 0.4, 0).add(ZOO[`${k}Lewe`](), 0.01, 0.41, -0.03).add(ZOO[`${k}Prawe`](), 0.01, 0.41, 0.03)
    }))
  ],
  cuda: () => SIGHT_KINDS.map(k => ({name: k, shape: sightShape(k, number('ziarno', 1))}))
}

const only = query.get('tylko')?.split(',')
let items = await GROUPS[query.get('grupa') ?? 'flora']!()
if (only) items = items.filter(i => only.includes(i.name))
items = items.slice(number('od', 0), number('od', 0) + number('ile', 40))

const scene = new Scene()
scene.background = new Color('#c4e6f3')
const reach = (s: Shape): number => {
  let r = 0.3
  for (let i = 0; i < s.position.length; i += 3) r = Math.max(r, Math.abs(s.position[i]!), Math.abs(s.position[i + 2]!))
  return r
}
const cell = Math.max(...items.map(i => reach(i.shape))) * 2 + number('odstep', 0.2)
const nudge = number('z', 0)
const cols = Math.min(items.length, number('rzad', Math.ceil(Math.sqrt(items.length * 1.6))))
const rows = Math.ceil(items.length / cols)
const [width, depth] = [cols * cell, rows * cell]
const place = (s: Shape): void => {
  const mesh = new Mesh(s.build(), WORLD)
  mesh.castShadow = mesh.receiveShadow = true
  scene.add(mesh)
}
place(new Shape().look({season: 'czysty'}).box(0, -0.5, 0, width + 200, 0.5, depth + 200, query.get('tlo') ? `#${query.get('tlo')}` : '#a8b27c'))
const turn = (number('obrot', 25) * Math.PI) / 180
const labels: {at: Vector3; text: string}[] = []
items.forEach((it, i) => {
  const x = ((i % cols) - (cols - 1) / 2) * cell
  const z = (Math.floor(i / cols) - (rows - 1) / 2) * cell
  place(new Shape().add(it.shape, x, 0, z, turn))
  labels.push({at: new Vector3(x, 0, z + cell * 0.4), text: `${it.name} ${it.shape.vertices / 3}`})
})
const sun = new DirectionalLight('#fff3dc', 2.9)
sun.position.set(40, 60, 50)
sun.castShadow = true
sun.shadow.mapSize.setScalar(4096)
sun.shadow.bias = -0.0005
sun.shadow.normalBias = 0.02
const span = Math.max(width, depth) * 0.75 + 1
Object.assign(sun.shadow.camera, {left: -span, right: span, top: span, bottom: -span, near: 1, far: 200})
scene.add(sun, new HemisphereLight('#dff0ff', '#a8a37c', 1.6))

const renderer = new WebGLRenderer({antialias: true, preserveDrawingBuffer: true})
renderer.toneMapping = ACESFilmicToneMapping
renderer.toneMappingExposure = 1.05
renderer.shadowMap.enabled = true
renderer.shadowMap.type = PCFSoftShadowMap
renderer.setSize(innerWidth, innerHeight)
document.body.append(renderer.domElement)
const camera = new PerspectiveCamera(16, innerWidth / innerHeight, 0.5, 900)
const tilt = (number('nachylenie', 30) * Math.PI) / 180
const fit = Math.max((depth * Math.sin(tilt) + cell) / 2, width / camera.aspect / 2) / Math.tan((8 * Math.PI) / 180)
const distance = (fit * 1.06 + 0.5) / number('zblizenie', 1)
camera.position.set(0, Math.sin(tilt) * distance, Math.cos(tilt) * distance)
camera.lookAt(0, cell * 0.18, nudge)
camera.updateMatrixWorld()
renderer.render(scene, camera)
for (const {at, text} of labels) {
  const p = at.clone().project(camera)
  const tag = document.createElement('div')
  tag.className = 'podpis'
  tag.textContent = text
  tag.style.left = `${((p.x + 1) / 2) * innerWidth}px`
  tag.style.top = `${((1 - p.y) / 2) * innerHeight}px`
  document.body.append(tag)
}
Object.assign(window, {gotowe: true})
