// Arkusz postaci. Parametry adresu:
//   co=gatunki|futra|czapki|okulary|stroje|miny|pojazdy|klatki|pasuje|obrot
//   zwierze=lis, futro=0..5, czapka=, okulary=, stroj=   wygląd bazowy (domyślnie zmienia się po kolei)
//   Ludzie: co=sylwetki|karnacje|twarze|fryzury|kolory|zarosty|zestawy albo czlowiek=1 przy każdym innym; cialo=, skora=, twarz=, wlosy=, kolor=, broda=,
//   ubior=u:tshirt,u:jeansy (dowolne id ubrań, a k:koszula to próbka kroju), wszyscy=ubior pokazuje zestaw na każdej sylwetce
//   ruch=idzie|biegnie|siedzi|macha|...   co robią; klatki=8 rozkłada ruch na osie czasu; od=, do= w sekundach
//   srodek=0.42 na jakiej wysokości patrzy kamera, wysokosc=0.3 odstęp rzędów (małe wartości pokazują same głowy)
//   obrot=stopnie, kolumny=, noc=1, stoi=1 (zatrzymany czas), blisko=1.3
import {
  AmbientLight,
  Color,
  DirectionalLight,
  HemisphereLight,
  Mesh,
  MeshStandardMaterial,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  Vector3,
  WebGLRenderer
} from 'three'
import {
  type Activity,
  ANIMAL_IDS,
  ANIMALS,
  type AnimalId,
  type AnimalLook,
  GEARS,
  type GearId,
  GESTURES,
  type GestureId,
  GLASSES,
  type GlassesId,
  HATS,
  type HatId,
  type Look,
  OUTFITS,
  type OutfitId
} from '../src/shared/characters.ts'
import './probki.ts'
import {garment} from '../src/shared/catalog/ubrania.ts'
import {
  BEARDS,
  type BeardId,
  BODIES,
  type BodyId,
  CAVE_WEAR,
  FACES,
  HAIR_COLORS,
  type HairId,
  HAIRS,
  type HumanLook,
  putOn,
  SKINS,
  type Wear
} from '../src/shared/ludzie.ts'
import {Actor, BODY, type Doing} from '../src/client/render/chars/actor.ts'
import {Cast} from '../src/client/render/chars/cast.ts'
import {type Mood, mood, type Trick, type Wait} from '../src/client/render/chars/moves.ts'
import {env} from '../src/client/render/env.ts'
import {grade, Post} from '../src/client/render/post.ts'

const query = new URLSearchParams(location.search)
const text = (name: string, fallback: string): string => query.get(name) ?? fallback
const number = (name: string, fallback: number): number => (query.has(name) ? Number(query.get(name)) : fallback)
const what = text('co', 'gatunki')
const night = query.get('noc') === '1'

const canvas = document.querySelector<HTMLCanvasElement>('#c')!
const renderer = new WebGLRenderer({canvas, powerPreference: 'high-performance'})
renderer.setPixelRatio(devicePixelRatio)
renderer.setSize(innerWidth, innerHeight, false)
renderer.shadowMap.enabled = true
renderer.shadowMap.type = PCFShadowMap
renderer.info.autoReset = false
const scene = new Scene()
scene.background = new Color(night ? '#1b2a58' : '#9fc3dc')
env.night.value = night ? 1 : 0
const sun = new DirectionalLight(night ? '#86a6ff' : '#fff1d8', night ? 1.4 : 3.1)
sun.castShadow = true
sun.shadow.mapSize.setScalar(4096)
sun.shadow.normalBias = 0.006
sun.shadow.bias = -0.0003
scene.add(
  sun,
  sun.target,
  new HemisphereLight(night ? '#3f74e8' : '#d6e8ff', night ? '#2c3f8f' : '#a8a088', night ? 2 : 1.7),
  new AmbientLight('#fff', 0)
)

interface Cell {
  actor: Actor
  doing: Doing
  name: string
  /** Przesunięcie w czasie dla rozkładu na klatki */
  at?: number
  start?: () => void
}
const wear = (list: string): Wear => list.split(',').reduce<Wear>((w, id) => (garment(id) ? putOn(w, garment(id)!) : w), {})
const person = (over: Partial<HumanLook> = {}, i = 0): HumanLook => ({
  body: text('cialo', Object.keys(BODIES)[i % 5]!) as BodyId,
  skin: number('skora', [2, 6, 0, 10, 4, 8, 1, 11, 3, 7][i % 10]!),
  face: number('twarz', i % FACES.length),
  hair: text('wlosy', Object.keys(HAIRS)[i % Object.keys(HAIRS).length]!) as HairId,
  hairColor: number('kolor', (i * 5 + 2) % HAIR_COLORS.length),
  beard: text('broda', 'brak') as BeardId,
  wear: query.has('ubior') ? wear(text('ubior', '')) : CAVE_WEAR,
  ...over
})
const base = (over: Partial<AnimalLook> = {}, i = 0): Look =>
  query.has('czlowiek')
    ? person({}, i)
    : {
        animal: text('zwierze', ANIMAL_IDS[i % ANIMAL_IDS.length]!) as AnimalId,
        fur: number('futro', 0),
        hat: text('czapka', 'brak') as HatId,
        glasses: text('okulary', 'brak') as GlassesId,
        outfit: text('stroj', 'brak') as OutfitId,
        ...over
      }

const motion = text('ruch', '')
/** Zamienia nazwę ruchu z adresu na to, co robi postać */
function act(actor: Actor, name: string): Partial<Doing> {
  if (name in GESTURES) actor.gesture(name as GestureId)
  else if (name === 'krzyk') actor.shout()
  else if (name === 'rzut') actor.toss()
  else if (name === 'trafienie') actor.hit()
  else if (name.startsWith('sztuczka-')) actor.trick(name.slice(9) as Trick)
  if (name === 'idzie') return {speed: number('szybkosc', 4.2)}
  if (name === 'spacer') return {speed: 0.7}
  if (name === 'plywa' || name === 'unosi') return {swims: true, y: 0.3, speed: name === 'plywa' ? 2 : 0}
  if (name === 'biegnie') return {speed: 7.5, run: true}
  if (name === 'siedzi') return {seat: 'siedzi'}
  if (name in GEARS) return {gear: name as GearId, speed: 6}
  if (['lowi', 'zdjecie', 'zbiera'].includes(name)) return {activity: name as Activity}
  if (name.startsWith('czeka-')) return {wait: name.slice(6) as Wait, track: 0.8}
  if (name.startsWith('niesie-')) return {speed: 0.7, carry: name.slice(7) as 'parasol'}
  return {}
}

const cells: Cell[] = []
const add = (look: Look, name: string, move = motion, seed = cells.length + 1, at?: number): void => {
  const actor = new Actor(look, seed)
  const doing: Doing = {x: 0, y: 0, z: 0, speed: 0, scale: 1 / BODY, lite: query.get('lekkie') === '1', ...act(actor, move)}
  cells.push({actor, doing, name, ...(at === undefined ? {} : {at})})
}
const keys = <T extends string>(o: Record<T, unknown>): T[] => Object.keys(o) as T[]
const MOODS: Mood[] = ['zwykla', 'radosc', 'smiech', 'smutek', 'placz', 'szok', 'zlosc', 'sen', 'wysilek', 'luz']

switch (what) {
  case 'futra':
    for (const id of query.has('zwierze') ? [text('zwierze', 'lis') as AnimalId] : ANIMAL_IDS)
      for (let fur = 0; fur < 6; fur++) add(base({animal: id, fur}), `${ANIMALS[id].name} ${fur + 1}`)
    break
  case 'sylwetki':
    keys(BODIES).forEach((body, i) => add(person({body}, i), BODIES[body]))
    break
  case 'karnacje':
    SKINS.forEach((s, skin) => add(person({skin}, skin), s.name))
    break
  case 'twarze':
    FACES.forEach((name, face) => add(person({face, body: 'zwykla'}, face), name))
    break
  case 'fryzury':
    keys(HAIRS)
      .slice(number('od', 0), number('do', 99))
      .forEach((hair, i) => add(person({hair, body: 'zwykla'}, i), HAIRS[hair]))
    break
  case 'kolory':
    HAIR_COLORS.forEach((s, hairColor) => add(person({hairColor, body: 'zwykla'}, hairColor), s.name))
    break
  case 'zarosty':
    keys(BEARDS).forEach((beard, i) => add(person({beard, body: 'zwykla'}, i), BEARDS[beard]))
    break
  case 'zestawy':
    // ubiory rozdzielone średnikiem, po jednym na osobę; nazwa po dwukropku nie jest potrzebna
    text('ubiory', '')
      .split(';')
      .forEach((list, i) => add(person({wear: wear(list)}, i), list.replaceAll('u:', '')))
    break
  case 'czapki':
    keys(HATS).forEach((hat, i) => add(base({hat}, i), HATS[hat]))
    break
  case 'okulary':
    keys(GLASSES).forEach((glasses, i) => add(base({glasses}, i), GLASSES[glasses]))
    break
  case 'stroje':
    keys(OUTFITS).forEach((outfit, i) => add(base({outfit}, i), OUTFITS[outfit]))
    break
  case 'pasuje':
    // Jedna rzecz na każdym gatunku
    for (const animal of ANIMAL_IDS) add(base({animal}), ANIMALS[animal].name)
    break
  case 'miny':
    for (const m of MOODS) {
      add(base(), m)
      cells.at(-1)!.start = () => cells.find(c => c.name === m)!.actor.freeze(p => mood(p, m))
    }
    break
  case 'pojazdy':
    keys(GEARS).forEach((g, i) => add(base({}, i), GEARS[g].name, g))
    break
  case 'klatki': {
    const n = number('klatki', 8)
    for (let i = 0; i < n; i++) {
      const at = number('od', 0.4) + ((number('do', 1.2) - number('od', 0.4)) * i) / n
      add(base(), `${at.toFixed(2)} s`, motion || 'idzie', 7, at)
    }
    break
  }
  case 'ruchy':
    for (const m of text('ruchy', 'idzie,biegnie,siedzi,krzyk').split(',')) add(base({}, cells.length), m, m)
    break
  case 'obrot':
    for (const a of [0, 45, 90, 135, 180, 270]) {
      add(base(), `${a}°`)
      cells.at(-1)!.doing.yaw = (a * Math.PI) / 180
    }
    break
  default:
    ANIMAL_IDS.forEach((id, i) => add(base({animal: id}, i), ANIMALS[id].name))
}

const tall = number('wysokosc', cells.some(c => c.actor.figure.top > 0.62) ? 0.92 : 0.74)
const wide = number('szerokosc', what === 'pojazdy' || motion in GEARS ? 0.8 : 0.62)
const columns = number('kolumny', Math.max(1, Math.round(Math.sqrt((cells.length * innerWidth * tall) / (innerHeight * wide)))))
const rows = Math.ceil(cells.length / columns)
const turn = (number('obrot', 24) * Math.PI) / 180
const shelf = new MeshStandardMaterial({color: night ? '#7f93b8' : '#c4d8e4', roughness: 1})
cells.forEach((c, i) => {
  c.doing.x = ((i % columns) - (columns - 1) / 2) * wide
  c.doing.y = -Math.floor(i / columns) * tall
  c.doing.yaw = what === 'obrot' ? c.doing.yaw! : turn
  c.actor.yaw = c.doing.yaw!
})
for (let r = 0; r < rows; r++) {
  const board = new Mesh(new PlaneGeometry(columns * wide + 4, 1.1).rotateX(-Math.PI / 2), shelf)
  board.position.set(0, -r * tall, -0.1)
  board.receiveShadow = true
  scene.add(board)
}
const middle = -((rows - 1) * tall) / 2 + number('srodek', tall * 0.42)
const camera = new PerspectiveCamera(14, innerWidth / innerHeight, 1, 60)
const fit = Math.max((rows * tall) / 2, (columns * wide) / 2 / camera.aspect) / Math.tan((7 * Math.PI) / 180) / number('blisko', 1)
const pitch = (number('nachylenie', 9) * Math.PI) / 180
camera.position.set(0, middle + Math.sin(pitch) * fit, Math.cos(pitch) * fit)
camera.lookAt(0, middle, 0)
camera.near = fit * 0.6
camera.far = fit * 1.6
camera.updateProjectionMatrix()
sun.position.set(-3, middle + 4.6, 5)
sun.target.position.set(0, middle, 0)
const reach = Math.max(rows * tall, columns * wide) / 2 + 0.6
Object.assign(sun.shadow.camera, {left: -reach, right: reach, top: reach, bottom: -reach, near: 0.1, far: 20})
Object.assign(grade, {bloom: night ? 0.6 : 0.25, blur: 0, exposure: night ? 1.2 : 1, saturation: 0.98, contrast: 0.1, vignette: 0.1})

const cast = new Cast(scene)
const post = new Post(renderer)
const labels = cells.map(c => {
  const el = document.createElement('div')
  el.className = 'podpis'
  el.textContent = c.name
  if (night) el.style.color = '#fff'
  if (query.get('napisy') !== '0') document.body.append(el)
  return el
})
const state = {
  ready: false,
  fps: 0,
  info: renderer.info,
  cells,
  cast,
  triangles: () => cells.map(c => [c.name, c.actor.figure.model.triangles])
}
Object.assign(window, {makieta: state})

const still = query.get('stoi') === '1'
for (const c of cells) {
  c.actor.jump(number('wiek', 1 + (cells.indexOf(c) % 7) * 0.4))
  if (c.at === undefined) continue
  // Rozkład na klatki: każdą postać przewijamy krokami do jej chwili, żeby sprężyny zdążyły zadziałać
  c.actor.jump(3)
  for (let t = 0; t < c.at; t += 1 / 60) c.actor.update(1 / 60, c.doing)
}
let last = performance.now()
let frames = 0
renderer.setAnimationLoop(() => {
  const now = performance.now()
  const dt = Math.min(0.05, (now - last) / 1000)
  last = now
  env.time.value = (now / 1000) % 1000
  cast.begin()
  for (const c of cells) {
    if (c.start) {
      c.start()
      delete c.start
    } else if (what !== 'miny' && c.at === undefined && !(still && frames > 30)) c.actor.update(dt, c.doing)
    c.actor.draw(cast, c.doing)
  }
  cast.end(dt)
  renderer.info.reset()
  post.render(scene, camera)
  if (frames === 1) {
    cells.forEach((c, i) => {
      const p = new Vector3(c.doing.x, c.doing.y - 0.015, 0.4).project(camera)
      labels[i]!.style.left = `${((p.x + 1) / 2) * innerWidth}px`
      labels[i]!.style.top = `${((1 - p.y) / 2) * innerHeight}px`
    })
  }
  frames++
  state.fps = 1 / Math.max(0.001, dt)
  if (frames > number('rozgrzewka', 45)) state.ready = true
})
