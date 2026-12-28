// Drezyny z załogą z bliska: studio/drezyna.html?kto=zwykla,dzik;wysoka,chomik&faza=0,0.25,0.5,0.75
//   co=drezyna|kosiarka|drezyna-rowerowa   kto=para;para (sylwetka człowieka albo zwierzę, po przecinku kolejne miejsca)
//   faza=   ułamki obrotu wahacza, każdy to osobny wóz    jedzie=2.5   prędkość zamiast faz
//   kat=, pochyl=, dal=, szer=   kamera    na=0.35,0.32,0   punkt członu, na który patrzy    oczy=1   widok prowadzącego
//   czapka=, ubior=   dla wszystkich    luk=, wznios=   przechył i pochylenie wozu w radianach
import {Euler, Matrix4, Mesh, Vector3} from 'three'
import {garment} from '../src/shared/catalog/ubrania.ts'
import {vehicle} from '../src/shared/catalog/vehicles.ts'
import {type AnimalId, ANIMALS, type HatId, type Look} from '../src/shared/characters.ts'
import {type BodyId, CAVE_WEAR, DEFAULT_HUMAN, putOn, type Wear} from '../src/shared/ludzie.ts'
import {Actor, type Doing} from '../src/client/render/chars/actor.ts'
import {Cast} from '../src/client/render/chars/cast.ts'
import {seatOf} from '../src/client/render/chars/seating.ts'
import {Shape, WORLD} from '../src/client/render/kit.ts'
import {grade} from '../src/client/render/post.ts'
import {Stage} from '../src/client/render/stage.ts'
import {bake} from '../src/client/render/vehicles/bryla.ts'
import {cabOf} from '../src/client/render/vehicles/cabs.ts'
import {Fleet, STATE} from '../src/client/render/vehicles/fleet.ts'
import {vehicleSection} from '../src/client/render/vehicles/index.ts'
import {TURNS} from '../src/client/render/vehicles/wahacz.ts'
import {weatherOf, yearFrom} from '../src/shared/climate.ts'

const q = new URLSearchParams(location.search)
const num = (name: string, fallback: number): number => Number(q.get(name) ?? fallback)
const type = vehicle(q.get('co') ?? 'drezyna')
const pairs = (q.get('kto') ?? 'zwykla,dzik').split(';').map(p => p.split(','))
const speed = num('jedzie', 0)
const phases = speed ? [0] : (q.get('faza') ?? '0.25').split(',').map(Number)

const wear = (q.get('ubior') ?? '').split(',').reduce<Wear>((w, id) => (garment(id) ? putOn(w, garment(id)!) : w), CAVE_WEAR)
const lookOf = (who: string): Look =>
  who in ANIMALS
    ? {animal: who as AnimalId, fur: 0, hat: (q.get('czapka') ?? 'brak') as HatId, glasses: 'brak', outfit: 'brak'}
    : {...DEFAULT_HUMAN, body: who as BodyId, wear}

const canvas = document.createElement('canvas')
document.body.append(canvas)
const stage = new Stage(canvas, true)
stage.force.hour = num('godzina', 11)
stage.force.year = yearFrom(1.5)
stage.force.weather = weatherOf('slonce')
const {scene, camera} = stage
const fleet = new Fleet(scene)
fleet.far = 1e6
const cast = new Cast(scene)
const model = bake(vehicleSection(type, 0))
const long = type.look.length

const tilt = new Euler(num('luk', 0), 0, num('wznios', 0), 'YZX')
const carts = pairs.flatMap((who, row) =>
  phases.map((phase, column) => ({
    phase,
    matrix: new Matrix4().makeRotationFromEuler(tilt).setPosition(column * (long + 0.35), 0, row * num('odstep', 0.9)),
    state: new Float32Array(STATE),
    // Puste miejsce na liście to wolne miejsce na wozie
    crew: who.flatMap((name, i) =>
      name
        ? [{actor: new Actor(lookOf(name), 3 + i), doing: {x: 0, y: 0, z: 0, speed: 0} as Doing, place: seatOf([{type: type.id}], i)}]
        : []
    )
  }))
)
const ground = new Shape()
for (const {matrix} of carts) {
  const [x, z] = [matrix.elements[12]!, matrix.elements[14]!]
  for (let t = -long / 2; t < long / 2 + 0.1; t += 0.19) ground.box(x + t, -0.105, z, 0.07, 0.02, 0.47, '#6b4a33')
  for (const side of [-0.155, 0.155]) ground.box(x, -0.09, z + side, long + 0.36, 0.09, 0.034, '#6f6a70', {top: '#c3c9d2'})
}
ground.box(0, -0.32, 0, 300, 0.2, 300, '#7fae4c')
const floor = new Mesh(ground.build(), WORLD)
floor.receiveShadow = floor.castShadow = true
scene.add(floor)

const [ax, ay, az] = (q.get('na') ?? '0,0.32,0').split(',').map(Number) as [number, number, number]
const middle = new Vector3(((phases.length - 1) * (long + 0.35)) / 2 + ax, ay, ((pairs.length - 1) * num('odstep', 0.9)) / 2 + az)
const [yaw, pitch] = [(num('kat', 0) * Math.PI) / 180, (num('pochyl', 8) * Math.PI) / 180]
const away = new Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch))
const first = q.has('oczy')

let travel = 0
let frame = 0
let last = 0
const draw = (now: number): void => {
  const dt = Math.min(0.05, (now - last) / 1000)
  last = now
  travel += speed * dt
  stage.follow(middle.x, 0, middle.z, true)
  stage.update(0.016, now)
  camera.clearViewOffset()
  Object.assign(camera, {fov: num('szer', first ? 66 : 26), near: 0.02, far: 600})
  if (first) {
    const plan = cabOf(type)
    camera.position.set(...plan.eye)
    camera.rotation.set(num('broda', -0.06 + (plan.tilt ?? 0)), -Math.PI / 2 - (num('glowa', 0) * Math.PI) / 180, 0, 'YXZ')
  } else {
    camera.position.copy(middle).addScaledVector(away, num('dal', 2.6))
    camera.lookAt(middle)
  }
  camera.updateMatrixWorld()
  camera.updateProjectionMatrix()
  Object.assign(scene.fog!, {near: 500, far: 900})
  grade.blur = 0
  fleet.begin()
  cast.begin()
  for (const c of carts) {
    const road = travel + c.phase / TURNS
    c.state.set([road, 17, 0, 0, 0, 0, 1, 0])
    fleet.put(model, c.matrix, c.state, 1)
    c.crew.forEach(({actor, doing, place}, i) => {
      actor.board(doing, place, c.matrix, road, speed)
      if (!frame) actor.yaw = doing.yaw!
      actor.update(speed ? dt : 0.016, doing)
      doing.ghost = first && !i
      actor.draw(cast, doing)
      if (doing.ghost) actor.paws(cast, doing)
    })
  }
  fleet.end()
  cast.end(0.016)
  stage.render()
  if (++frame === 30) Object.assign(window, {gotowe: true})
  requestAnimationFrame(draw)
}
requestAnimationFrame(draw)
