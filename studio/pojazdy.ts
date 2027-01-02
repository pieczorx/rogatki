// Stykówka modeli, poza grą, w tym samym świetle co gra: studio/pojazdy.html?klasa=zespol&operator=polregio
//   klasa, operator, pudlo, miasto, id=en57,sm42   filtry
//   blisko=1   jeden pojazd na cały kadr      kat=35   obrót kamery w stopniach      pochyl=50   kąt w dół
//   rzad=14    szerokość rzędu w polach        od=0&ile=20   wycinek listy
//   godzina=22 pora=zima pogoda=deszcz         jak w makiecie
//   luk=3      człony na łuku o tym promieniu  ladunek=0.7   zapełnienie wagonów, a przy stany=0.1,0.5,1 z listy
//   towar=wegiel   co wiozą            kolor=%23ff0000,%23ffffff   malowanie gracza
//   cel=Kutno&linia=R1  cel kursu i numer linii na wyświetlaczach zamiast fabrycznego napisu
//   zaloga=4   tylu graczy na swoich miejscach: we włazach w dachu albo na drezynie
//   podpis=0   bez nazw     czlony=1   tylko pierwsze człony      tyl=1   światła końca pociągu z przodu
//   ludzie=0.7 zapełnienie pasażerami   stany=0,0.25,0.6,1   każdy pojazd kilka razy, coraz pełniejszy   drzwi=1   otwarte drzwi   kopec=1   po kraksie   droga=0.3   obrót kół   zgrubnie=1   bez drobiazgów
//   pomiar=60 tyle klatek pod rząd, a w window.pomiar czas jednej w ms, wywołania i trójkąty; z stany da się postawić dwieście wagonów
//   kabina=en57  wnętrze kabiny z oczu maszynisty: gaz=-1..1, predkosc=0..1, glowa=obrót głowy, broda=pochylenie w stopniach,
//                skret=-1..1 obrót kierownicy autobusu; miejsce=1 albo -1 sadza na miejscu pasażera, a pelno=5 dosadza sąsiadów
import {Mesh, Matrix4, type PerspectiveCamera, Vector3} from 'three'
import {Actor, BODY, type Doing} from '../src/client/render/chars/actor.ts'
import {Cast} from '../src/client/render/chars/cast.ts'
import {seatOf} from '../src/client/render/chars/seating.ts'
import {hatch, put as putThing} from '../src/client/render/chars/things.ts'
import {Shape, WORLD} from '../src/client/render/kit.ts'
import {grade} from '../src/client/render/post.ts'
import {Stage} from '../src/client/render/stage.ts'
import {type Baked, bake} from '../src/client/render/vehicles/bryla.ts'
import {Cabin, cabOf, seatEye, seatRoom} from '../src/client/render/vehicles/cabs.ts'
import {Fleet, STATE} from '../src/client/render/vehicles/fleet.ts'
import {podparcie, vehicleLoad, vehicleSections} from '../src/client/render/vehicles/index.ts'
import {napis, naWyswietlacz} from '../src/client/render/vehicles/napis.ts'
import {Podrozni} from '../src/client/render/vehicles/podrozni.ts'
import {BEARDS, BODIES, CAVE_WEAR, HAIRS} from '../src/shared/ludzie.ts'
import {pelnoWCzlonie, sectionSeats, spread} from '../src/shared/zapelnienie.ts'
import type {Goods, Vehicle} from '../src/shared/catalog/types.ts'
import {GOODS} from '../src/shared/catalog/types.ts'
import {layerOf} from '../src/shared/consist.ts'
import {VEHICLE_LIST} from '../src/shared/catalog/vehicles.ts'
import {przegrodyNaCzlonie} from '../src/shared/wagony.ts'
import {type WeatherKind, weatherOf, yearFrom} from '../src/shared/climate.ts'

const q = new URLSearchParams(location.search)
const num = (name: string, fallback: number): number => Number(q.get(name) ?? fallback)
const among = (name: string, value: string | undefined): boolean => !q.has(name) || (q.get(name) ?? '').split(',').includes(value ?? '')

const cab = q.get('kabina')
const ids = (cab ?? q.get('id'))?.split(',')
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

const canvas = document.createElement('canvas')
document.body.append(canvas)
const stage = new Stage(canvas, true)
stage.force.hour = num('godzina', 11)
stage.force.year = yearFrom({wiosna: 0.5, lato: 1.5, jesien: 2.5, zima: 3.5}[q.get('pora') ?? 'lato'] ?? 1.5)
stage.force.weather = weatherOf((q.get('pogoda') ?? 'slonce') as WeatherKind)
const {scene} = stage
const camera: PerspectiveCamera = stage.camera
const fleet = new Fleet(scene)
const folk = new Podrozni(scene)
folk.grow = num('glowy', 1)
fleet.far = q.has('zgrubnie') ? 0 : 1e6

/** Rozkład w rzędach: długie pojazdy zajmują cały rząd */
const longest = Math.max(...list.map(lengthOf))
const rowWide = Math.max(num('rzad', close ? 1 : 13), longest)
const rowHigh = num('odstep', 1.35)
const crowds = q.get('stany')?.split(',').map(Number) ?? [num('ludzie', 0.65)]
const places: {v: Vehicle; x: number; z: number; crowd: number}[] = []
{
  let x = 0
  let z = 0
  for (const v of list)
    for (const crowd of crowds) {
      const l = lengthOf(v)
      if (x > 0 && x + l > rowWide + 0.01) {
        x = 0
        z += rowHigh
      }
      places.push({v, x: x + l / 2, z, crowd})
      x += l + 0.45
    }
}
const deep = Math.max(...places.map(p => p.z))
const wide = Math.max(...places.map(p => p.x + lengthOf(p.v) / 2))

const report: Record<string, string[]> = {}
const mesh = (s: Shape): Mesh => {
  const m = new Mesh(s.build(), WORLD)
  m.castShadow = true
  m.receiveShadow = true
  return m
}
interface Put {
  model: Baked
  napis: Baked | null
  matrix: Matrix4
  state: Float32Array
  people: number
  room: number
  seed: number
}
const puts: Put[] = []
// Jedna siatka na typ, człon i towar, jak w grze: inaczej dwieście wagonów to dwieście osobnych rysowań i pomiar kłamie
const siatki = new Map<string, Baked>()
const wspolna = (klucz: string, s: () => Parameters<typeof bake>[0]): Baked => {
  let model = siatki.get(klucz)
  if (!model) siatki.set(klucz, (model = bake(s())))
  return model
}
const kurs = q.has('cel') || q.has('linia') ? {linia: q.get('linia') ?? '', cel: naWyswietlacz(q.get('cel') ?? '')} : null
for (const {v, x, z, crowd} of places) {
  const all = vehicleSections(v, paint)
  const room = sectionSeats([{type: v.id}])
  const people = spread(v.id.length, room, Math.round(v.seats * crowd))
  const sections = all.slice(0, shown)
  const l = v.look.length
  const n = sections.length
  const ground = new Shape()
  report[v.id] = []
  const r = q.has('luk') ? Math.max(1.5, num('luk', 3)) : 0
  for (const [i, s] of sections.entries()) {
    const model = wspolna(`${v.id}|${i}`, () => s)
    report[v.id]!.push(`${s.vertices / 3}/${model.lite.drawRange.count / 3}`)
    const along = ((n - 1) / 2 - i) * l
    const matrix = new Matrix4()
    const state = new Float32Array(STATE)
    const tail = q.has('tyl')
    const front = i === 0 ? (tail ? 2 : 1) : 0
    const rear = i === all.length - 1 ? (tail ? 1 : 2) : 0
    state.set([num('droga', 0), front + rear * 4 + 16 * (v.id.length + 2), 0, i === 0 ? 2 : 0], 0)
    state.set([num('kopec', 0), num('drzwi', 0), 1, 0], 4)
    if (r) {
      // Tak samo jak w grze: dwa punkty trzymają się łuku, a środek leży między nimi
      const [p, k] = podparcie(v, i)
      const at = (o: number): [number, number] => [x + Math.sin((along + o) / r) * r, z + r - Math.cos((along + o) / r) * r]
      const [[ax, az], [bx, bz]] = [at(p), at(k)]
      const t = -k / (p - k)
      matrix.makeRotationY(-Math.atan2(az - bz, ax - bx)).setPosition(bx + (ax - bx) * t, 0, bz + (az - bz) * t)
      state[8] = p === -k ? 1 / r : 0
      state[9] = (0.31 * l) ** 2
    } else matrix.setPosition(x + along, 0, z)
    const tekst = kurs && model.tabliczki.length ? napis(model.tabliczki, kurs) : null
    puts.push({model, napis: tekst, matrix, state, people: people[i]!, room: room[i]!, seed: v.price + i})
    const pelno = pelnoWCzlonie(v, fill * (q.has('stany') ? crowd : 1), i)
    if (pelno > 0 && (v.class === 'towarowy' || v.class === 'ciezarowka')) {
      const towary = (q.get('towar') ?? v.wozi ?? Object.keys(GOODS)[v.id.length % 12]!).split(',')
      const ktory = places.findIndex(p => p.x === x && p.z === z)
      // Wagon mieszany bierze towary z listy po kolei, po jednym na przegrodę
      for (const k of przegrodyNaCzlonie(v, i)) {
        const goods = v.wozi ?? (towary[(v.przegrody ? k : ktory) % towary.length] as Goods)
        const load = vehicleLoad(v, goods, i, k)
        report[v.id]!.push(`+${load.vertices / 3}`)
        const inside = state.slice()
        inside[3] = pelno
        const model = wspolna(`${v.id}|${i}|${goods}|${k}`, () => load)
        puts.push({model, napis: null, matrix, state: inside, people: 0, room: 0, seed: 0})
      }
    }
  }
  if (!r) {
    const half = (l * n) / 2 + 0.12
    if (layerOf(v) === 'bus') {
      // Kawałek ulicy: jezdnia, linia i krawężnik po stronie drzwi
      ground.box(x, -0.06, z, half * 2, 0.06, 0.6, '#4a4d55')
      ground.box(x, -0.06, z + 0.36, half * 2, 0.085, 0.14, '#b9b4aa', {top: '#d0cbc0'})
      for (let t = -half + 0.1; t < half - 0.1; t += 0.3) ground.box(x + t, -0.001, z - 0.24, 0.16, 0.004, 0.016, '#f1efe6')
    } else {
      for (let t = -half + 0.05; t < half; t += 0.19) ground.box(x + t, -0.105, z, 0.07, 0.02, 0.47, '#6b4a33')
      for (const side of [-0.155, 0.155]) ground.box(x, -0.09, z + side, half * 2, 0.09, 0.034, '#6f6a70', {top: '#c3c9d2'})
      ground.box(x, -0.13, z, half * 2, 0.035, 0.72, '#a69a8c', {taperZ: 0.86, taper: 1})
    }
  }
  scene.add(mesh(ground))
}
{
  const ground = new Shape()
  ground.box(wide / 2, -0.33, deep / 2, 400, 0.2, 400, '#7fae4c')
  scene.add(mesh(ground))
}

const cast = new Cast(scene)
const nth = <T extends string>(o: Record<T, unknown>, i: number): T => (Object.keys(o) as T[])[i % Object.keys(o).length]!
const crew = places.flatMap(({v, x, z}, k) =>
  Array.from({length: num('zaloga', 0)}, (_, n) => {
    const i = k * 5 + n
    const look = {
      body: nth(BODIES, i),
      skin: (i * 5) % 12,
      face: i % 14,
      hair: nth(HAIRS, i * 3),
      hairColor: (i * 3) % 16,
      beard: nth(BEARDS, i * 7)
    }
    const actor = new Actor({...look, wear: CAVE_WEAR}, i)
    const seat = seatOf([{type: v.id}], n)
    const roof = seat.how === 'dach'
    const y = seat.floor - (seat.how === 'pompuje' ? 0 : actor.seat) - (roof ? 0.13 * BODY : 0)
    const doing: Doing = {
      x: x + lengthOf(v) / 2 - seat.behind,
      y,
      z,
      speed: 0,
      seat: seat.how === 'dach' ? 'siedzi' : seat.how,
      half: seat.back
    }
    actor.yaw = doing.yaw = Math.PI / 2 + (seat.back ? Math.PI : 0)
    if (seat.deck) actor.board(doing, seat, new Matrix4().makeTranslation(x, 0, z), num('droga', 0), 0)
    return {actor, doing, roof: roof ? seat.floor : null}
  })
)

const target = new Vector3(wide / 2, 0.25, deep / 2)
const yaw = (num('kat', 55) * Math.PI) / 180
const pitch = (num('pochyl', 40) * Math.PI) / 180
const away = new Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch))
camera.fov = num('szer', 30)
camera.aspect = innerWidth / innerHeight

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
if (distance) target.x += num('dx', 0)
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

const miejsce = q.has('miejsce') ? (num('miejsce', 1) < 0 ? -1 : 1) : null
const cabin = cab ? new Cabin(places[0]!.v) : null
const wagon = cabin && miejsce ? seatRoom(places[0]!.v, miejsce, num('pelno', 5), num('ziarno', 2)) : null
const seated = (): void => {
  const {v, x, z} = places[0]!
  const eye = miejsce ? seatEye(v, miejsce) : cabOf(v).eye
  const root = wagon ?? cabin!.root
  const front = x + (v.look.length * (count(v) - 1)) / 2
  root.position.set(front + eye[0], eye[1], z + eye[2])
  if (!root.parent) scene.add(root)
  cabin!.update(0.05, num('predkosc', 0.5), num('gaz', 0.6), 0, num('skret', 0))
  puts[0]!.state[2] = 1
  puts[0]!.state[3]! %= 2
  camera.fov = num('szer', 66)
  camera.near = 0.04
  camera.position.copy(root.position)
  camera.rotation.set((num('broda', -7) * Math.PI) / 180, -Math.PI / 2 - (num('glowa', 0) * Math.PI) / 180, 0, 'YXZ')
  camera.updateMatrixWorld()
  camera.updateProjectionMatrix()
}

const klatek = num('pomiar', 0)
let [frame, praca] = [0, 0]
const draw = (now: number): void => {
  const start = performance.now()
  stage.follow(target.x, 0, target.z, true)
  stage.update(0.016, now)
  // Scena ustawia światło i pory roku, a kamera jest nasza
  camera.fov = num('szer', 30)
  camera.near = 0.2
  camera.far = 600
  camera.clearViewOffset()
  fits(distance)
  if (cabin) seated()
  stage.sun.shadow.camera.far = distance + 30
  Object.assign(scene.fog!, {near: 500, far: 900})
  grade.blur = 0
  fleet.begin()
  folk.begin()
  const hidden = cabin && (miejsce || !cabOf(places[0]!.v).self) ? puts[0] : null
  for (const p of puts) {
    if (p === hidden) continue
    fleet.put(p.model, p.matrix, p.state, 1, p.napis)
    const at = new Vector3().setFromMatrixPosition(p.matrix)
    const side = camera.position
      .clone()
      .sub(at)
      .applyAxisAngle(new Vector3(0, 1, 0), Math.atan2(p.matrix.elements[2]!, p.matrix.elements[0]!)).z
    folk.put(
      {
        matrix: p.matrix,
        seats: p.model.seats,
        people: p.people,
        seed: p.seed,
        press: p.people >= p.room ? 1 : 0,
        cheer: 0,
        power: 1,
        away: q.has('daleko') ? num('daleko', 20) : camera.position.distanceTo(at) * (q.has('blisko') ? 0.5 : 1)
      },
      side >= 0 ? 1 : -1
    )
  }
  fleet.end()
  folk.end()
  cast.begin()
  for (const {actor, doing, roof} of crew) {
    actor.update(0.3, doing)
    actor.draw(cast, doing)
    if (roof !== null) putThing(cast, hatch(), {x: doing.x, y: roof, z: doing.z, yaw: actor.yaw, scale: BODY})
  }
  cast.end(0.016)
  stage.render()
  // Sama praca, bez czekania na monitor; pierwsze klatki wgrywają siatki na kartę, więc się nie liczą
  if (klatek) stage.renderer.getContext().finish()
  if (frame >= 20) praca += performance.now() - start
  if (++frame < (klatek ? klatek + 20 : cabin ? 24 : 4)) requestAnimationFrame(draw)
  else done()
}

function done(): void {
  if (q.get('podpis') !== '0' && !cabin) {
    for (const {v, x, z} of places) {
      const at = new Vector3(x, 0, z + 0.45).project(camera)
      const label = document.createElement('div')
      label.className = 'nazwa'
      label.textContent = v.id
      label.style.left = `${((at.x + 1) / 2) * innerWidth}px`
      label.style.top = `${((1 - at.y) / 2) * innerHeight}px`
      document.body.append(label)
    }
  }
  const {calls, triangles} = stage.renderer.info.render
  const pomiar = klatek ? {ms: praca / klatek, calls, triangles} : null
  Object.assign(window, {gotowe: true, trojkaty: report, pomiar})
}
requestAnimationFrame(draw)
