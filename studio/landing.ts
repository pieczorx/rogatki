// Obrazy strony głównej: plakaty scen, karty, ikony i parada. Woła je scripts/landing-obrazy.mjs, a pojedynczy kadr można obejrzeć
// na dowolnej stronie: (await import('/studio/landing.ts')).podglad({scena: 'hero', p: 0, t: 0})
import {
  Color,
  DirectionalLight,
  HemisphereLight,
  Mesh,
  NeutralToneMapping,
  OrthographicCamera,
  PCFShadowMap,
  type PerspectiveCamera,
  Scene,
  WebGLRenderer
} from 'three'
import {AUTO_LIST} from '../src/shared/catalog/auta.ts'
import {vehicle} from '../src/shared/catalog/vehicles.ts'
import type {AnimalLook, Look} from '../src/shared/characters.ts'
import {sequence} from '../src/shared/random.ts'
import {autoModel} from '../src/client/render/auta/index.ts'
import {Batch} from '../src/client/render/batch.ts'
import {Actor, type Doing} from '../src/client/render/chars/actor.ts'
import {Cast} from '../src/client/render/chars/cast.ts'
import {env} from '../src/client/render/env.ts'
import {Shape, WORLD} from '../src/client/render/kit.ts'
import type {Lamp} from '../src/client/render/lamps.ts'
import {barrierArm, BARRIER_HEIGHT, BARRIERS, buildingShape, crossingShape, propShape, stationShape, treeShape} from '../src/client/render/models/index.ts'
import {floraShape} from '../src/client/render/models/krainy.ts'
import {weeds, WEEDS} from '../src/client/render/models/rails.ts'
import {goodsShape} from '../src/client/render/models/rzeczy.ts'
import {Puffs} from '../src/client/render/puffs.ts'
import {Sky} from '../src/client/render/sky.ts'
import {Fleet} from '../src/client/render/vehicles/fleet.ts'
import {vehicleWhole} from '../src/client/render/vehicles/index.ts'
import {Auto, bryla, chmura, droga, grunt, LAKA, linia, los, Pociag, sklej, tor, trasa} from '../src/strona/klient/landing/klocki.ts'
import {DZIEN, type Nastroj, NOC, Plan, RANEK, type Ujecie, ZLOTA} from '../src/strona/klient/landing/plan.ts'
import {Rezyser} from '../src/strona/klient/landing/rezyser.ts'
import {SCENY} from '../src/strona/klient/landing/sceny.ts'

interface Kadr {
  scena: string
  szer: number
  wys: number
  /** Ile razy gęściej liczyć, zanim obraz się zmniejszy: gładsze krawędzie */
  gestosc?: number
  p?: number
  /** Sekunda sceny */
  t?: number
  wybor?: string
  obrot?: number
  mx?: number
}

const plotno = (szer: number, wys: number): [HTMLCanvasElement, CanvasRenderingContext2D] => {
  const obraz = document.createElement('canvas')
  obraz.width = szer
  obraz.height = wys
  const c = obraz.getContext('2d')!
  c.imageSmoothingQuality = 'high'
  return [obraz, c]
}

export async function kadr({scena, szer, wys, gestosc = 1, p = 0, t = 0, wybor = '', obrot = 0, mx = 0}: Kadr): Promise<HTMLCanvasElement> {
  // Ten sam los w każdym zdjęciu, żeby dym nie zmieniał się przy każdym przebiegu
  Math.random = sequence(7)
  const [obraz, c] = plotno(szer, wys)
  const r = new Rezyser(document.createElement('canvas'), {szer, wys, gestosc}, () => undefined)
  r.dodaj(scena, SCENY[scena]!, {pokaz: z => c.drawImage(z, 0, 0, szer, wys)})
  r.wiesc({id: scena, p, wybor, obrot})
  r.mysz(mx, 0)
  const od = performance.now()
  r.zbuduj(scena)
  const budowa = Math.round(performance.now() - od)
  r.klatka(scena, 0)
  for (let i = 0; i < t * 30; i++) r.klatka(scena, 1 / 30)
  Object.assign(window, {kadr: {budowa}})
  return obraz
}

// --- Karty: małe makiety, które nie potrzebują ruchu ---

interface Makieta {
  scene: Scene
  things: Batch
  fleet: Fleet
  puffs: Puffs
  put: (shape: Shape, x: number, z: number, turn?: number, scale?: number, y?: number) => void
  kto: (look: Look, d: Omit<Doing, 'speed'>, co?: (a: Actor) => void, chwila?: number) => void
}
const l = (animal: AnimalLook['animal'], hat: AnimalLook['hat'], glasses: AnimalLook['glasses'], outfit: AnimalLook['outfit'], fur = 0): Look => ({animal, fur, hat, glasses, outfit})
const plasko = (): number => 0
const TOR = [
  [-30, 0],
  [-9, 0],
  [9, 0],
  [30, 0]
] as const
const lasek = (m: Makieta, od: number, ile = 40): void => {
  for (let i = 0; i < ile; i++) m.put(treeShape((['lipa', 'swierk', 'brzoza', 'dab'] as const)[i % 4]!, i), (los(i, 1) - 0.5) * 26, od - los(i, 2) * 12, i, 0.9 + los(i, 3) * 0.4)
}
const zielsko = (m: Makieta, x: number, z: number, ile = 26): void => {
  for (let i = 0; i < ile; i++) m.put(weeds(i % WEEDS), x + (los(i, 5) - 0.5) * 7, z + (los(i, 6) - 0.5) * 1.6, i, 0.8 + los(i, 7) * 0.7)
}

const KARTY: Record<string, (m: Makieta) => {ujecie: Ujecie; nastroj: Nastroj; lampy?: Lamp[]}> = {
  krowa(m) {
    m.scene.add(bryla(grunt(plasko, [-20, 20], [-22, 6], [0, 0], () => LAKA, 0.8), false))
    tor(m.things, linia(TOR))
    lasek(m, -4)
    zielsko(m, 0.5, 1.4)
    zielsko(m, 0, -1.3)
    m.put(propShape('krowa', 1), 0.98, 0.02, -2.65, 1.12, 0.1)
    new Pociag(['en57'], 3).rysuj(m.fleet, trasa(linia(TOR), 30), 0.05)
    m.kto(l('szop', 'bejsbolowka', 'sloneczne', 'dres'), {x: 1.75, y: 0, z: 0.72, yaw: -0.5}, a => a.gesture('smieje'))
    return {
      ujecie: {oko: [2.7, 0.62, 2.35], cel: [0.62, 0.42, 0], kat: 31, przed: 1.6, za: 6, rozmycie: 0.8, mgla: [9, 34], cien: [0.5, 0, 0, 5]},
      nastroj: {...RANEK, azymut: 74, wysokosc: 32, gora: '#4a9fe8'}
    }
  },
  cudzy(m) {
    m.scene.add(bryla(grunt(plasko, [-20, 20], [-6, 22], [0, 0], () => LAKA, 0.8), false))
    tor(m.things, linia(TOR))
    for (const x of [-1.5, 0, 1.5]) m.things.add(stationShape(2, 'rail', 2), x, 0, 0)
    for (let i = 0; i < 30; i++) m.put(treeShape(i % 2 ? 'lipa' : 'swierk', i), (los(i, 1) - 0.5) * 20, 3 + los(i, 2) * 9, i)
    new Pociag(['lodz-805na'], 3).rysuj(m.fleet, trasa(linia(TOR), 30), 1.95)
    m.kto(l('zaba', 'cylinder', 'monokl', 'muszka'), {x: 0.3, y: 0.17, z: 0.5, yaw: 2.6, carry: 'walizka'}, a => a.gesture('macha'))
    m.kto(l('chomik', 'korona', 'brak', 'peleryna'), {x: -0.62, y: 0.17, z: 0.56, yaw: 2.7, wait: 'zegarek'})
    m.kto(l('jez', 'garnek', 'serca', 'brak'), {x: -0.16, y: 0.17, z: 0.6, yaw: 2.9, wait: 'gazeta'})
    return {
      ujecie: {oko: [-0.7, 0.72, -2.7], cel: [0.28, 0.42, 0.2], kat: 32, przed: 2, za: 6, rozmycie: 0.7, mgla: [9, 34], cien: [0, 0, 0, 4]},
      nastroj: {...DZIEN, azymut: 150, wysokosc: 38}
    }
  },
  handel(m) {
    m.scene.add(bryla(grunt(plasko, [-20, 20], [-22, 6], [0, 0], () => ({trawa: ['#d9b25a', '#e0bb66', '#cfa64f', '#e6c474'], season: 'czysty'}), 0.8), false))
    m.put(buildingShape('kram', 1), 0, 0, 0.1, 1.15)
    const towary = ['kokosy', 'dynie', 'bambus', 'herbata', 'sol', 'obsydian'] as const
    towary.forEach((id, i) => {
      m.put(goodsShape(id), [-1.05, 1.0, 1.42, -1.45, 0.85, -0.8][i]!, [0.25, 0.1, 0.35, 0.1, 0.62, 0.72][i]!, i * 0.7, 0.72)
    })
    for (let i = 0; i < 9; i++) m.put(floraShape(i % 3 ? 'akacja' : 'baobab', i), -9 + i * 2.3, -5 - (i % 3) * 2, i, 1.1)
    m.put(floraShape('palma', 1), -2.2, -1.2, 1, 1.05)
    m.kto(l('lis', 'beret', 'brak', 'szalik'), {x: -0.3, y: 0, z: 0.95, yaw: 1.75, wait: 'gada'})
    m.kto(l('zubr', 'slomkowy', 'brak', 'kamizelka'), {x: 0.34, y: 0, z: 0.98, yaw: -1.7, wait: 'slucha'}, a => a.gesture('placze'))
    return {
      ujecie: {oko: [0.75, 0.66, 3.05], cel: [0.05, 0.4, 0.3], kat: 30, przed: 2, za: 5, rozmycie: 0.8, mgla: [9, 34], cien: [0, 0, 0, 4]},
      nastroj: {...ZLOTA, azymut: -48, wysokosc: 30, dol: '#ffdcae', gora: '#5d9ee0'}
    }
  },
  poscig(m) {
    m.scene.add(bryla(grunt(plasko, [-24, 24], [-22, 6], [0, 0], () => LAKA, 0.8), false))
    const ulica = new Shape()
    droga(ulica, 'x', 0.1, -22, 22, {pol: 0.46, chodnik: 0.3})
    m.scene.add(bryla(ulica, false))
    const domy = ['kamlodzka', 'sklepik', 'kamwarszawska', 'kamienica', 'pizzeria', 'kamzakopianska', 'cukiernia', 'kamienica'] as const
    domy.forEach((id, i) => m.put(buildingShape(id, i + 2), -7.4 + i * 1.5, -1.35 - (i % 2) * 0.1))
    domy.forEach((id, i) => m.put(buildingShape(i % 3 ? 'blok' : 'drapacz', i), -8 + i * 2.3, -5))
    for (const x of [-3, 0, 3]) m.put(propShape('latarnia', 1), x, -0.58)
    new Auto(m.scene, 'lambo', '#f0c21a').ustaw(0.95, 0.035, 0.26, -0.16, 3, 0, 0.05)
    new Auto(m.scene, 'radiowoz', '#e8ecf0').ustaw(-0.35, 0.035, 0.02, 0.07, 2)
    for (let i = 0; i < 9; i++)
      m.puffs.add(0.66 - i * 0.03 - los(i, 1) * 0.1, 0.05, 0.3 + (los(i, 2) - 0.5) * 0.3, {color: '#cfd6ea', size: 0.05, grow: 2.6, life: 1.4, vx: -0.7, vy: 0.25, vz: (los(i, 3) - 0.5) * 0.4})
    m.puffs.update(0.35)
    m.kto(l('bocian', 'brak', 'babcia', 'sweter'), {x: 1.75, y: 0.055, z: -0.52, yaw: 0.5}, a => a.gesture('kibicuje'))
    return {
      ujecie: {oko: [2.35, 0.46, 1.95], cel: [0.38, 0.27, 0.05], kat: 31, przed: 1.7, za: 6, rozmycie: 0.75, mgla: [12, 44], cien: [0, 0, 0, 5]},
      nastroj: {...NOC, azymut: 60, wysokosc: 40, dol: '#4b4fa8'},
      lampy: [
        {x: -0.35, z: 0.3, r: 1.5, color: '#3a6bff', power: 1.3},
        {x: -0.1, z: -0.4, r: 1.1, color: '#ff3a30', power: 1.2},
        {x: 1.4, z: 0.2, r: 3.4, color: '#fff0c8', power: 2.4, angle: 0.16, cone: 0.5},
        ...[-3, 0, 3].map(x => ({x, z: -0.4, r: 2.6, color: '#ffc877', power: 1.7}))
      ]
    }
  },
  sniezki(m) {
    m.scene.add(bryla(grunt((x, z) => Math.max(0, -z - 3) * 0.12, [-20, 20], [-22, 6], [0, 0], () => ({trawa: ['#eef4fb', '#e2ecf7', '#f8fbff', '#d8e6f4'], season: 'czysty'}), 0.8), false))
    for (let i = 0; i < 34; i++) m.put(floraShape('swierkSnieg', i), (los(i, 1) - 0.5) * 20, -2.4 - los(i, 2) * 11, i, 0.9 + los(i, 3) * 0.6, 0)
    m.put(floraShape('balwan', 1), 0.1, -0.75, 0.1, 1.2)
    for (const x of [-1.5, 1.5]) m.put(floraShape('zaspa', 1), x * 0.8, 0.75, x, 0.6)
    m.kto(l('rys', 'uszanka', 'brak', 'szalik'), {x: -0.72, y: 0, z: 0.35, yaw: 1.25}, a => a.toss(), 0.16)
    m.kto(l('borsuk', 'mikolaj', 'brak', 'sweter'), {x: 0.76, y: 0, z: 0.35, yaw: -1.2}, a => a.hit(), 0.12)
    const kula = new Shape().look({season: 'czysty'})
    for (const [x, y, z, r] of [
      [-0.36, 0.5, 0.4, 0.045],
      [0.06, 0.6, 0.42, 0.04],
      [0.48, 0.46, 0.4, 0.045]
    ] as const)
      kula.ico(x, y, z, r, ['#ffffff', '#f0f5fb'])
    m.scene.add(bryla(kula))
    m.puffs.burst(0.68, 0.32, 0.42, 16, 1.1, ['#ffffff', '#e8f0fa'], {size: 0.04, life: 1, vy: 0.6})
    m.puffs.update(0.12)
    return {
      ujecie: {oko: [0.25, 0.56, 2.75], cel: [0, 0.37, 0], kat: 31, przed: 2, za: 5, rozmycie: 0.8, mgla: [8, 28], cien: [0, 0, 0, 4]},
      nastroj: {...RANEK, azymut: 55, wysokosc: 30, gora: '#69aef0', dol: '#e9f2fb', niebo: '#cfe0ff', moc: 2.7, tlo: 1.7}
    }
  },
  telefon(m) {
    m.scene.add(bryla(grunt(plasko, [-20, 20], [-22, 6], [0, 0], () => LAKA, 0.8), false))
    tor(m.things, linia(TOR))
    const ulica = new Shape()
    droga(ulica, 'z', 0, -20, -0.62, {pol: 0.34})
    droga(ulica, 'z', 0, 0.62, 6, {pol: 0.34})
    m.scene.add(bryla(ulica, false))
    m.things.add(crossingShape('A', true), 0, 0, 0)
    for (const b of BARRIERS.A) {
      const ramie = bryla(barrierArm(b.length))
      ramie.position.set(b.x, BARRIER_HEIGHT, b.z)
      ramie.rotation.y = b.turn
      m.scene.add(ramie)
    }
    lasek(m, -4.5)
    for (const [i, id] of (['dom', 'chalupa', 'dom', 'goralski'] as const).entries()) m.put(buildingShape(id, i), (i % 2 ? 1 : -1) * 1.3, -2.4 - i * 0.9, i % 2 ? -Math.PI / 2 : Math.PI / 2)
    new Auto(m.scene, 'maluch', '#d8322a').ustaw(0, 0.08, 0, -Math.PI / 2, 0)
    m.kto(l('bobr', 'kaszkiet', 'babcia', 'sweter'), {x: 0.82, y: 0.02, z: 0.95, yaw: 0.15, wait: 'telefon'})
    return {
      ujecie: {oko: [1.45, 0.52, 2.95], cel: [0.42, 0.38, 0.5], kat: 30, ostrosc: 2.4, przed: 1.4, za: 3.4, rozmycie: 0.85, mgla: [9, 34], cien: [0, 0, 0, 4]},
      nastroj: {...ZLOTA, azymut: 78, wysokosc: 18, gora: '#5f7fd8', noc: 0.3}
    }
  }
}

export async function karta({nazwa, szer, wys, gestosc = 2}: {nazwa: string; szer: number; wys: number; gestosc?: number}): Promise<HTMLCanvasElement> {
  Math.random = sequence(11)
  const [obraz, c] = plotno(szer, wys)
  const gl = document.createElement('canvas')
  const plan = new Plan(gl, 2560)
  plan.rozmiar(szer * gestosc, wys * gestosc)
  const scene = new Scene()
  new Sky(scene)
  const things = new Batch()
  const [fleet, puffs, cast] = [new Fleet(scene), new Puffs(scene), new Cast(scene)]
  const aktorzy: [Actor, Doing][] = []
  fleet.begin()
  const {ujecie, nastroj, lampy = []} = KARTY[nazwa]!({
    scene,
    things,
    fleet,
    puffs,
    put: (shape, x, z, turn = 0, scale = 1, y = 0) => things.add(shape, x, y, z, turn, scale),
    kto(look, d, co, chwila = 0.7) {
      const a = new Actor(look, aktorzy.length * 7 + 3)
      const doing: Doing = {...d, speed: 0}
      a.yaw = d.yaw ?? 0
      a.jump(3)
      co?.(a)
      for (let i = 0; i < chwila * 30; i++) a.update(1 / 30, doing)
      aktorzy.push([a, doing])
    }
  })
  fleet.end()
  for (let i = 0; i < 6; i++) {
    const m = bryla(chmura(i + 30), false)
    m.position.set(-14 + i * 6, 5 + (i % 3), -20)
    scene.add(m)
  }
  sklej(scene, things)
  cast.begin()
  for (const [a, d] of aktorzy) a.draw(cast, d)
  cast.end(0)
  // Karty mają własne proporcje, więc kąt liczy się tak, jakby plakat był tego samego kształtu
  for (let i = 0; i < 3; i++) plan.rysuj(scene, ujecie, nastroj, lampy, 20)
  c.drawImage(gl, 0, 0, szer, wys)
  return obraz
}

// --- Wycinanki bez tła: ikony i parada ---

const PARADA_1 = ['drezyna', 'ty2', 'wagon-ci28', 'en57', 'san-francisco', 'pm36', 'wagon-kolejka', 'tramwaj-barowy', 'st44', 'towarowy-pierogi', 'towarowy-kompot', 'lodz-herbrand', 'sa103', 'wagon-koza', 'luxtorpeda', 'hongkong-ding-ding']
const PARADA_2 = ['maluch', 'ogorek', 'lambo', 'taryfa', 'garbus', 'strazak', 'multipla', 'meleks', 'smieciarka', 'delorean', 'trabant', 'londyn', 'kamper', 'cyberklocek', 'radiowoz', 'zuk', 'bugatka', 'warszawa', 'tirowicz', 'syrena']

function wytnij(szer: number, wys: number, ustaw: (scene: Scene) => {szer: number; dol: number; kat?: number; pochyl?: number}): HTMLCanvasElement {
  const renderer = new WebGLRenderer({alpha: true, antialias: true, preserveDrawingBuffer: true})
  const [w, h] = [Math.min(szer * 2, 8000), Math.round((wys * Math.min(szer * 2, 8000)) / szer)]
  renderer.setSize(w, h, false)
  renderer.toneMapping = NeutralToneMapping
  renderer.toneMappingExposure = 1.02
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFShadowMap
  const scene = new Scene()
  const {szer: pole, dol, kat = 0, pochyl = 0.12} = ustaw(scene)
  const pol = pole / 2
  const wzwyz = (pole * wys) / szer
  const camera = new OrthographicCamera(-pol, pol, wzwyz + dol, dol, -40, 80)
  camera.position.set(Math.sin(kat) * 10, Math.sin(pochyl) * 10, Math.cos(kat) * 10)
  camera.lookAt(0, 0, 0)
  const slonce = new DirectionalLight('#fff0d8', 3.4)
  slonce.position.set(-6, 14, 12)
  slonce.castShadow = true
  slonce.shadow.mapSize.setScalar(4096)
  Object.assign(slonce.shadow.camera, {left: -pol - 1, right: pol + 1, top: 6, bottom: -6, near: 1, far: 60})
  slonce.shadow.normalBias = 0.02
  scene.add(slonce, new HemisphereLight('#e6f0ff', '#b9a98e', 2))
  env.sun.value.set(-0.3, 0.7, 0.6).normalize()
  env.night.value = 0
  env.skyTop.value.set('#6fb4ea')
  env.skyLow.value.set('#fdeed6')
  env.sunColor.value = new Color('#fff0d8')
  renderer.render(scene, camera as unknown as PerspectiveCamera)
  const [obraz, c] = plotno(szer, wys)
  c.drawImage(renderer.domElement, 0, 0, szer, wys)
  return obraz
}

const stoi = (scene: Scene, shape: Shape, x: number, obrot = 0): void => {
  const m = new Mesh(shape.build(), WORLD)
  m.castShadow = m.receiveShadow = true
  m.position.x = x
  m.rotation.y = obrot
  scene.add(m)
}
const zasieg = (s: Shape): [number, number] => {
  let [a, b] = [Infinity, -Infinity]
  for (let i = 0; i < s.position.length; i += 3) [a, b] = [Math.min(a, s.position[i]!), Math.max(b, s.position[i]!)]
  return [a, b]
}

const bryly = (id: string): Shape => autoModel(id, id === 'lambo' ? '#f0c21a' : AUTO_LIST.find(a => a.id === id)!.colors[0]!)

export function parada({nr, szer, wys}: {nr: number; szer: number; wys: number}): HTMLCanvasElement {
  const lista = (nr === 1 ? PARADA_1 : PARADA_2).map(id => {
    const s = nr === 1 ? vehicleWhole(vehicle(id)) : bryly(id)
    return {s, zakres: zasieg(s)}
  })
  const odstep = nr === 1 ? 0.24 : 0.14
  const calosc = lista.reduce((a, {zakres: [x, y]}) => a + y - x + odstep, 0)
  return wytnij(szer, wys, scene => {
    let x = -calosc / 2
    for (const {s, zakres} of lista) {
      stoi(scene, s, x - zakres[0])
      x += zakres[1] - zakres[0] + odstep
    }
    return {szer: calosc, dol: -0.03, pochyl: 0.05}
  })
}

export function ikona({id, szer, wys}: {id: string; szer: number; wys: number}): HTMLCanvasElement {
  const maly = AUTO_LIST.some(a => a.id === id)
  const s = maly ? bryly(id) : vehicleWhole(vehicle(id))
  const [a, b] = zasieg(s)
  return wytnij(szer, wys, scene => {
    stoi(scene, s, -(a + b) / 2)
    // Długi skład z boku byłby kreską, więc pokazuje się go bardziej od czoła
    if (b - a > 3) return {szer: 3.3, dol: -0.75, kat: 1.08, pochyl: 0.3}
    return {szer: Math.max((b - a) * 1.04, 0.95 * (szer / wys) * (maly ? 0.34 : 0.95)), dol: -0.06, kat: 0.5, pochyl: 0.2}
  })
}
// --- Podgląd i pliki ---

const rob = async (o: Record<string, unknown>): Promise<HTMLCanvasElement> => {
  if (o.zrzut) {
    const i = new Image()
    i.src = `/docs/zrzuty/${o.zrzut as string}.jpg`
    await i.decode()
    const [obraz, c] = plotno(i.width, i.height)
    c.drawImage(i, 0, 0)
    return obraz
  }
  if (o.karta) return karta({nazwa: o.karta as string, szer: 960, wys: 720, ...o})
  if (o.parada) return parada({nr: o.parada as number, szer: 3600, wys: 150, ...o})
  if (o.ikona) return ikona({id: o.ikona as string, szer: 320, wys: 192, ...o})
  return kadr(o as unknown as Kadr)
}

/** Kadr na całe okno, do obejrzenia */
export async function podglad(o: Record<string, unknown>): Promise<unknown> {
  const obraz = await rob({...(o.scena ? {szer: innerWidth, wys: innerHeight, gestosc: devicePixelRatio} : {}), ...o})
  Object.assign(obraz.style, {position: 'fixed', inset: '0', width: '100%', height: '100%', zIndex: '9999', objectFit: 'contain', background: '#8b94a8'})
  document.body.append(obraz)
  return (window as unknown as {kadr: unknown}).kadr
}

/** Gotowy WebP; gdy podano `limit` w kilobajtach, jakość schodzi, aż się zmieści */
export async function plik({jakosc = 0.86, limit = Infinity, ...o}: Record<string, unknown> & {jakosc?: number; limit?: number}): Promise<{jakosc: number; dane: string}> {
  const obraz = await rob(o)
  for (let q = jakosc; ; q -= 0.04) {
    const dane = obraz.toDataURL('image/webp', q)
    if (dane.length * 0.75 <= limit * 1000 || q < 0.4) return {jakosc: q, dane: dane.slice(dane.indexOf(',') + 1)}
  }
}
