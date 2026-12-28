// Arkusz chat, domów i wieżowców z człowiekiem i autem dla skali.
// ?grupa=chaty|domy|wiezowce|stare  &tylko=papowka,blaszak  &ile=2  &noc=1  &zima=1  &rzad=6  &nachylenie=30  &obrot=25  &zblizenie=1.2  &podpisy=0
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
import {env} from '../src/client/render/env.ts'
import {Shape, WORLD} from '../src/client/render/kit.ts'
import * as M from '../src/client/render/models/index.ts'
import {figure} from '../src/client/render/models/miasto/klocki.ts'
import {CHATY} from '../src/shared/catalog/budynki/chaty.ts'
import {DOMY} from '../src/shared/catalog/budynki/domy.ts'
import {WIEZOWCE} from '../src/shared/catalog/budynki/wiezowce.ts'
import {BUILDINGS} from '../src/shared/catalog/buildings.ts'
import {AUTO_LONG, PERSON_TALL} from '../src/shared/skala.ts'

const query = new URLSearchParams(location.search)
const number = (name: string, fallback: number): number => Number(query.get(name) ?? fallback)
const group = query.get('grupa') ?? 'chaty'
const only = query.get('tylko')?.split(',')

const LISTS: Record<string, readonly {id: string; size: number}[]> = {
  chaty: CHATY,
  domy: DOMY,
  wiezowce: WIEZOWCE,
  stare: ['dom', 'kamienica', 'blok', 'akademik', 'wiezowiec', 'biurowiec', 'hotel'].map(id => BUILDINGS.get(id)!)
}
const list = only ? only.map(id => BUILDINGS.get(id)!) : LISTS[group]!

function distinct(make: (seed: number) => Shape, limit: number): Shape[] {
  const found = new Set<Shape>()
  for (let i = 0; i < 400 && found.size < limit; i++) found.add(make(i))
  return [...found]
}
const items = list.flatMap(b =>
  distinct(seed => M.buildingShape(b.id, seed), number('ile', 1)).map(shape => ({name: `${b.id} ${shape.vertices / 3}`, size: b.size, shape}))
)

const scene = new Scene()
const place = (s: Shape): void => {
  const mesh = new Mesh(s.build(), WORLD)
  mesh.castShadow = mesh.receiveShadow = true
  scene.add(mesh)
}

// Rzędy układamy po szerokości, bo falowiec nie mieści się w kratce chaty
const gap = number('odstep', 0.55)
const limit = number('rzad', 0) || Math.ceil(Math.sqrt(items.length * 1.6))
const rows: (typeof items)[] = []
for (let i = 0; i < items.length; i += limit) rows.push(items.slice(i, i + limit))
const wide = (row: typeof items): number => row.reduce((n, it) => n + it.size + gap, 0)
const width = Math.max(...rows.map(wide))
const depth = rows.reduce((n, row) => n + Math.max(...row.map(it => it.size)) + gap, 0)
place(new Shape().box(0, -0.6, 0, width + 80, 0.5, depth + 80, '#86b84a'))
const turn = (number('obrot', 0) * Math.PI) / 180
const labels: {at: Vector3; text: string}[] = []
const tilt = (number('nachylenie', 40) * Math.PI) / 180
let z = -depth / 2
// Zasięg w pionie obrazu: wysoki dom z tyłu sięga dalej niż wysoki dom z przodu
let low = -(depth / 2) * Math.sin(tilt)
let high = low
let top = 0
for (const row of rows) {
  const deep = Math.max(...row.map(it => it.size)) + gap
  let x = -wide(row) / 2
  for (const it of row) {
    const all = new Shape().look({season: 'odsniezany'}).box(0, -0.1, 0, it.size, 0.1, it.size, '#a9b98a').look().add(it.shape)
    x += (it.size + gap) / 2
    place(new Shape().add(all, x, 0, z + deep / 2, turn))
    // Człowiek i auto w prawdziwej skali
    const p = figure(new Shape(), 0, 0, PERSON_TALL / 1.05, '#d8453a', {y: 0})
    place(new Shape().add(p, x + it.size / 2 + gap * 0.3, 0, z + deep / 2 + it.size / 2 + 0.06))
    if (query.get('auto')) place(new Shape().box(x, 0, z + deep / 2 + it.size / 2 + 0.28, AUTO_LONG, 0.2, 0.26, '#3f6fa8'))
    labels.push({at: new Vector3(x, 0, z + deep / 2 + it.size / 2 + 0.05), text: it.name})
    x += (it.size + gap) / 2
    let tall = 0
    for (let i = 1; i < it.shape.position.length; i += 3) tall = Math.max(tall, it.shape.position[i]!)
    top = Math.max(top, tall)
    high = Math.max(high, tall * Math.cos(tilt) - (z + deep / 2 - it.size / 2) * Math.sin(tilt))
  }
  z += deep
}

const dark = number('noc', 0)
env.night.value = dark
env.snow.value = number('zima', 0)
env.bare.value = number('zima', 0)
scene.background = new Color(dark ? '#232c55' : '#c4e6f3')
const sun = new DirectionalLight(dark ? '#8fa8e8' : '#fff3dc', 2.7 - dark * 1.75)
const sky = new HemisphereLight(dark ? '#4a5c9c' : '#dff0ff', dark ? '#2a2f52' : '#a8a37c', 1.55 - dark * 0.5)
const span = Math.max(width, depth) * 0.8 + 3 + top * 0.5
sun.position.set(Math.sin(0.7) * 50, 66, Math.cos(0.7) * 50)
sun.castShadow = true
sun.shadow.mapSize.setScalar(4096)
sun.shadow.bias = -0.0006
sun.shadow.normalBias = 0.03
Object.assign(sun.shadow.camera, {left: -span, right: span, top: span, bottom: -span, near: 1, far: 190})
scene.add(sun, sky)

const renderer = new WebGLRenderer({antialias: true, preserveDrawingBuffer: true})
renderer.toneMapping = ACESFilmicToneMapping
renderer.toneMappingExposure = 1.08
renderer.shadowMap.enabled = true
renderer.shadowMap.type = PCFSoftShadowMap
document.body.append(renderer.domElement)
const LENS = number('fov', 14)
const camera = new PerspectiveCamera(LENS, 1, 0.5, 2000)

function draw(): void {
  const {innerWidth: w, innerHeight: h} = window
  renderer.setSize(w, h)
  camera.aspect = w / h
  const mid = (low + high) / 2 / Math.cos(tilt)
  const distance = (Math.max((high - low) / 2, width / camera.aspect / 2) * 1.08) / Math.tan((LENS * Math.PI) / 360) / number('zblizenie', 1)
  camera.position.set(0, Math.sin(tilt) * distance + mid, Math.cos(tilt) * distance)
  camera.lookAt(0, mid, 0)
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
