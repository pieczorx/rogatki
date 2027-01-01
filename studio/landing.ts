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
import {STATEK_LIST, statekType} from '../src/shared/catalog/statki.ts'
import {vehicle} from '../src/shared/catalog/vehicles.ts'
import {type AnimalLook, type GearId, GEARS, type Look} from '../src/shared/characters.ts'
import {DEFAULT_HUMAN} from '../src/shared/ludzie.ts'
import {sequence} from '../src/shared/random.ts'
import {autoModel} from '../src/client/render/auta/index.ts'
import {Batch} from '../src/client/render/batch.ts'
import {Actor, type Doing} from '../src/client/render/chars/actor.ts'
import {Cast} from '../src/client/render/chars/cast.ts'
import {gearShape} from '../src/client/render/chars/jednoslady.ts'
import {env} from '../src/client/render/env.ts'
import {Shape, WORLD} from '../src/client/render/kit.ts'
import type {Lamp} from '../src/client/render/lamps.ts'
import {buildingShape, propShape, stationShape, treeShape} from '../src/client/render/models/index.ts'
import {wykrzyknik, ZWIERZETA} from '../src/client/render/models/misje.ts'
import {write} from '../src/client/render/models/napisy.ts'
import {ozdobaModel} from '../src/client/render/models/ozdoby/index.ts'
import {weeds, WEEDS} from '../src/client/render/models/rails.ts'
import {Puffs} from '../src/client/render/puffs.ts'
import {Sky} from '../src/client/render/sky.ts'
import {statekShape} from '../src/client/render/statki/index.ts'
import {Fleet} from '../src/client/render/vehicles/fleet.ts'
import {vehicleWhole} from '../src/client/render/vehicles/index.ts'
import {Auto, bryla, chmura, droga, grunt, LAKA, linia, los, Pociag, sklej, tor, trasa} from '../src/strona/klient/landing/klocki.ts'
import {DZIEN, type Nastroj, NOC, Plan, RANEK, type Ujecie, ZLOTA} from '../src/strona/klient/landing/plan.ts'
import type {Gosc} from '../src/strona/klient/landing/gosc.ts'
import {Rezyser} from '../src/strona/klient/landing/rezyser.ts'
import {SCENY_BILETU} from '../src/strona/klient/bilet/sceny.ts'
import {zostaje} from '../src/strona/klient/bilet/zostaje.ts'
import {SCENY} from '../src/strona/klient/landing/sceny.ts'
import {przechodzien, stroj} from '../src/strona/klient/landing/stroje.ts'
import {tablica} from '../src/strona/klient/landing/swiat.ts'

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
  gosc?: Partial<Gosc>
}

const plotno = (szer: number, wys: number): [HTMLCanvasElement, CanvasRenderingContext2D] => {
  const obraz = document.createElement('canvas')
  obraz.width = szer
  obraz.height = wys
  const c = obraz.getContext('2d')!
  c.imageSmoothingQuality = 'high'
  return [obraz, c]
}

export async function kadr({
  scena,
  szer,
  wys,
  gestosc = 1,
  p = 0,
  t = 0,
  wybor = '',
  obrot = 0,
  mx = 0,
  gosc = {}
}: Kadr): Promise<HTMLCanvasElement> {
  // Ten sam los w każdym zdjęciu, żeby dym nie zmieniał się przy każdym przebiegu
  Math.random = sequence(7)
  const [obraz, c] = plotno(szer, wys)
  const r = new Rezyser(document.createElement('canvas'), {szer, wys, gestosc}, () => undefined)
  r.dodaj(scena, {...SCENY, ...SCENY_BILETU, zostaje}[scena]!, {pokaz: z => c.drawImage(z, 0, 0, szer, wys)})
  r.gosc(gosc)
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
const l = (
  animal: AnimalLook['animal'],
  hat: AnimalLook['hat'],
  glasses: AnimalLook['glasses'],
  outfit: AnimalLook['outfit'],
  fur = 0
): Look => ({animal, fur, hat, glasses, outfit})
const plasko = (): number => 0
const TOR = [
  [-30, 0],
  [-9, 0],
  [9, 0],
  [30, 0]
] as const
const lasek = (m: Makieta, od: number, ile = 40): void => {
  for (let i = 0; i < ile; i++)
    m.put(
      treeShape((['lipa', 'swierk', 'brzoza', 'dab'] as const)[i % 4]!, i),
      (los(i, 1) - 0.5) * 26,
      od - los(i, 2) * 12,
      i,
      0.9 + los(i, 3) * 0.4
    )
}
const zielsko = (m: Makieta, x: number, z: number, ile = 26): void => {
  for (let i = 0; i < ile; i++) m.put(weeds(i % WEEDS), x + (los(i, 5) - 0.5) * 7, z + (los(i, 6) - 0.5) * 1.6, i, 0.8 + los(i, 7) * 0.7)
}

const KARTY: Record<string, (m: Makieta) => {ujecie: Ujecie; nastroj: Nastroj; lampy?: Lamp[]}> = {
  krowa(m) {
    m.scene.add(
      bryla(
        grunt(plasko, [-20, 20], [-22, 6], [0, 0], () => LAKA, 0.8),
        false
      )
    )
    tor(m.things, linia(TOR))
    lasek(m, -4)
    zielsko(m, 0.5, 1.4)
    zielsko(m, 0, -1.3)
    m.put(propShape('krowa', 1), 0.98, 0.02, -2.65, 1.12, 0.1)
    new Pociag(['en57'], 3).rysuj(m.fleet, trasa(linia(TOR), 30), 0.05)
    m.kto(
      przechodzien('parking', {face: 12, skin: 4, hair: 'krotkie', hairColor: 5, beard: 'wasik'}),
      {x: 1.75, y: 0, z: 0.72, yaw: -0.5},
      a => a.gesture('smieje')
    )
    return {
      ujecie: {
        oko: [2.7, 0.62, 2.35],
        cel: [0.62, 0.42, 0],
        kat: 31,
        przed: 1.6,
        za: 6,
        rozmycie: 0.8,
        mgla: [9, 34],
        cien: [0.5, 0, 0, 5]
      },
      nastroj: {...RANEK, azymut: 74, wysokosc: 32, gora: '#4a9fe8'}
    }
  },
  cudzy(m) {
    m.scene.add(
      bryla(
        grunt(plasko, [-20, 20], [-6, 22], [0, 0], () => LAKA, 0.8),
        false
      )
    )
    tor(m.things, linia(TOR))
    m.things.add(stationShape('rail-wiata', 2), 0, 0, 0)
    for (let i = 0; i < 30; i++) m.put(treeShape(i % 2 ? 'lipa' : 'swierk', i), (los(i, 1) - 0.5) * 20, 3 + los(i, 2) * 9, i)
    new Pociag(['lodz-805na'], 3).rysuj(m.fleet, trasa(linia(TOR), 30), 1.95)
    m.kto(l('zaba', 'cylinder', 'monokl', 'muszka'), {x: 0.3, y: 0.17, z: 0.5, yaw: 2.6, carry: 'walizka'}, a => a.gesture('macha'))
    m.kto(przechodzien('skarpeta', {face: 1, skin: 6, hair: 'afro', hairColor: 0, body: 'krepa'}), {
      x: -0.62,
      y: 0.17,
      z: 0.56,
      yaw: 2.7,
      wait: 'zegarek'
    })
    m.kto(przechodzien('konduktor', {face: 9, skin: 1, hair: 'mullet', hairColor: 6, beard: 'sumiaste'}), {
      x: -0.16,
      y: 0.17,
      z: 0.6,
      yaw: 2.9,
      wait: 'gazeta'
    })
    return {
      ujecie: {oko: [-0.7, 0.72, -2.7], cel: [0.28, 0.42, 0.2], kat: 32, przed: 2, za: 6, rozmycie: 0.7, mgla: [9, 34], cien: [0, 0, 0, 4]},
      nastroj: {...DZIEN, azymut: 150, wysokosc: 38}
    }
  },
  misje(m) {
    m.scene.add(
      bryla(
        grunt(plasko, [-20, 20], [-22, 6], [0, 0], () => LAKA, 0.8),
        false
      )
    )
    lasek(m, -3.6)
    zielsko(m, 0, 1.5)
    zielsko(m, 0.4, -1)
    m.put(buildingShape('chalupa', 2), -1.15, -1.5, 0.35, 1.25)
    m.put(propShape('lawka', 0), -0.5, -0.35, 0.3, 1)
    for (const [x, z, s] of [
      [1.0, -0.02, 0.42],
      [1.3, -0.1, 0.5],
      [0.62, -0.05, 0.34]
    ] as const)
      m.put(treeShape('krzak', 1), x, z, x * 9, s)
    m.put(ZWIERZETA.koza(), 0.92, -0.35, 2.6, 0.95)
    m.scene.add(
      Object.assign(bryla(wykrzyknik(false), false), {name: 'znak'})
        .translateX(-0.36)
        .translateY(0.52)
        .translateZ(0.42)
    )
    m.kto(przechodzien('przychodnia', {face: 6, hair: 'trwala', hairColor: 10, skin: 1, body: 'okragla'}), {
      x: -0.36,
      y: 0,
      z: 0.42,
      yaw: 1.05,
      wait: 'gada'
    })
    m.kto(przechodzien('parking', {face: 3, skin: 8, hair: 'jez', hairColor: 0}), {x: 0.24, y: 0, z: 0.46, yaw: -1.1, wait: 'slucha'})
    return {
      ujecie: {oko: [0.42, 0.52, 2.35], cel: [0.18, 0.36, 0], kat: 30, przed: 1.6, za: 5, rozmycie: 0.8, mgla: [9, 34], cien: [0, 0, 0, 4]},
      nastroj: {...RANEK, azymut: 52, wysokosc: 34, gora: '#4a9fe8'}
    }
  },
  granica(m) {
    m.scene.add(
      bryla(
        grunt(plasko, [-20, 20], [-24, 6], [0, 0], () => LAKA, 0.8),
        false
      )
    )
    const ulica = new Shape()
    droga(ulica, 'z', 0, -20, 6, {pol: 0.34})
    m.scene.add(bryla(ulica, false))
    lasek(m, -8)
    zielsko(m, 1.6, 0.7)
    zielsko(m, -1.6, 0.6)
    for (const [i, id] of (['dom', 'chalupa', 'goralski', 'dom', 'holenderski', 'dom'] as const).entries())
      m.put(buildingShape(id, i + 3), (i % 2 ? 1 : -1) * (1.35 + (i % 3) * 0.2), -1.7 - i * 0.75, i % 2 ? -Math.PI / 2 : Math.PI / 2, 1.1)
    m.put(tablica('Górki Małe'), -0.64, -0.5, 0.16, 0.54)
    m.put(tablica('Górki Większe'), 0.64, -0.5, -0.16, 0.54)
    m.kto(
      przechodzien('dzialka', {face: 2, beard: 'wasy', hair: 'wianuszek', hairColor: 4, body: 'krepa'}),
      {x: -0.24, y: 0.035, z: 0.72, yaw: 1.35, wait: 'gada'},
      a => a.shout()
    )
    m.kto(
      przechodzien('krolowa', {face: 7, skin: 5, hair: 'kok', hairColor: 8}),
      {x: 0.26, y: 0.035, z: 0.72, yaw: -1.35, wait: 'gada'},
      a => a.shout()
    )
    return {
      ujecie: {oko: [0.1, 0.56, 3.1], cel: [0, 0.46, 0], kat: 31, przed: 2, za: 6, rozmycie: 0.7, mgla: [9, 34], cien: [0, 0, 0, 5]},
      nastroj: {...DZIEN, azymut: 40, wysokosc: 42, gora: '#4a9fe8'}
    }
  },
  baner(m) {
    m.scene.add(
      bryla(
        grunt(plasko, [-20, 20], [-22, 6], [0, 0], () => LAKA, 0.8),
        false
      )
    )
    const ulica = new Shape()
    droga(ulica, 'x', 0.75, -22, 22, {pol: 0.34, chodnik: 0.12})
    m.scene.add(bryla(ulica, false))
    lasek(m, -3)
    zielsko(m, 0, -0.4)
    const {shape, screens} = ozdobaModel('baner-billboard')
    const s = new Shape().add(shape)
    const {x, y, z, w, h} = screens[0]!
    obrazek(s, x, y, z + 0.004, w, h)
    m.put(s, 0.12, -0.62, -0.1, 1.18)
    new Auto(m.scene, 'multipla', '#5fb0c4').ustaw(-0.95, 0.035, 0.6, 0, 2)
    m.kto(przechodzien('urlop', {face: 13, skin: 3, hair: 'czupryna', hairColor: 6}), {x: 0.98, y: 0.055, z: 0.34, yaw: -2.6}, a =>
      a.gesture('kibicuje')
    )
    return {
      ujecie: {oko: [0.7, 0.5, 4.1], cel: [0.2, 0.86, -0.4], kat: 32, przed: 2.4, za: 6, rozmycie: 0.7, mgla: [10, 36], cien: [0, 0, 0, 4]},
      nastroj: {...ZLOTA, azymut: 48, wysokosc: 24, gora: '#4f8fd8', dol: '#ffdcae'}
    }
  },
  poscig(m) {
    m.scene.add(
      bryla(
        grunt(plasko, [-24, 24], [-22, 6], [0, 0], () => LAKA, 0.8),
        false
      )
    )
    const ulica = new Shape()
    droga(ulica, 'x', 0.1, -22, 22, {pol: 0.46, chodnik: 0.3})
    m.scene.add(bryla(ulica, false))
    const domy = ['kamlodzka', 'sklepik', 'kamwarszawska', 'kamienica', 'pizzeria', 'kamzakopianska', 'cukiernia', 'kamienica'] as const
    domy.forEach((id, i) => m.put(buildingShape(id, i + 2), -7.4 + i * 1.5, -1.35 - (i % 2) * 0.1))
    domy.forEach((id, i) => m.put(buildingShape(i % 3 ? 'blok' : 'drapacz', i), -8 + i * 2.3, -5))
    for (const x of [-3, 0, 3]) m.put(propShape('latarnia', 1), x, -0.58)
    new Auto(m.scene, 'ferrarka', '#f0c21a').ustaw(0.95, 0.035, 0.26, -0.16, 3, 0, 0.05)
    new Auto(m.scene, 'radiowoz', '#e8ecf0').ustaw(-0.35, 0.035, 0.02, 0.07, 2)
    for (let i = 0; i < 9; i++)
      m.puffs.add(0.66 - i * 0.03 - los(i, 1) * 0.1, 0.05, 0.3 + (los(i, 2) - 0.5) * 0.3, {
        color: '#cfd6ea',
        size: 0.05,
        grow: 2.6,
        life: 1.4,
        vx: -0.7,
        vy: 0.25,
        vz: (los(i, 3) - 0.5) * 0.4
      })
    m.puffs.update(0.35)
    m.kto(l('bocian', 'brak', 'babcia', 'sweter'), {x: 1.75, y: 0.055, z: -0.52, yaw: 0.5}, a => a.gesture('kibicuje'))
    return {
      ujecie: {
        oko: [2.35, 0.46, 1.95],
        cel: [0.38, 0.27, 0.05],
        kat: 31,
        przed: 1.7,
        za: 6,
        rozmycie: 0.75,
        mgla: [12, 44],
        cien: [0, 0, 0, 5]
      },
      nastroj: {...NOC, azymut: 60, wysokosc: 40, dol: '#4b4fa8'},
      lampy: [
        {x: -0.35, z: 0.3, r: 1.5, color: '#3a6bff', power: 1.3},
        {x: -0.1, z: -0.4, r: 1.1, color: '#ff3a30', power: 1.2},
        {x: 1.4, z: 0.2, r: 3.4, color: '#fff0c8', power: 2.4, angle: 0.16, cone: 0.5},
        ...[-3, 0, 3].map(x => ({x, z: -0.4, r: 2.6, color: '#ffc877', power: 1.7}))
      ]
    }
  }
}

/** To, co ktoś mógłby narysować sam: kot, który wyszedł na chwilę */
function obrazek(s: Shape, x: number, y: number, z: number, w: number, h: number): void {
  s.look({season: 'czysty'})
  const [l, d] = [x - w / 2, y - h / 2]
  const u = h / 100
  const p = (a: number, b: number, up = 0): [number, number, number] => [l + a * u, d + b * u, z + up * 0.0015]
  const wielokat = (kolor: string, warstwa: number, punkty: readonly (readonly [number, number])[]): void => {
    for (let i = 1; i < punkty.length - 1; i++)
      s.tri(p(...punkty[0]!, warstwa), p(...punkty[i]!, warstwa), p(...punkty[i + 1]!, warstwa), kolor)
  }
  const szer = (w / h) * 100
  wielokat('#ffcf4d', 0, [
    [0, 0],
    [szer, 0],
    [szer, 100],
    [0, 100]
  ])
  wielokat('#ff9f43', 1, [
    [0, 0],
    [szer, 0],
    [szer, 14],
    [0, 22]
  ])
  // Kot: uszy, głowa, obrażona mina
  wielokat('#2b3350', 2, [
    [18, 0],
    [82, 0],
    [78, 22],
    [22, 22]
  ])
  wielokat('#2b3350', 2, [
    [20, 28],
    [32, 16],
    [68, 16],
    [80, 28],
    [80, 58],
    [68, 70],
    [32, 70],
    [20, 58]
  ])
  wielokat('#2b3350', 2, [
    [20, 54],
    [44, 69],
    [24, 92]
  ])
  wielokat('#2b3350', 2, [
    [80, 54],
    [76, 92],
    [56, 69]
  ])
  wielokat('#e98f9c', 3, [
    [25, 64],
    [36, 69],
    [27, 82]
  ])
  wielokat('#e98f9c', 3, [
    [75, 64],
    [73, 82],
    [64, 69]
  ])
  for (const k of [36, 64]) {
    wielokat('#d8f06a', 3, [
      [k - 9, 46],
      [k, 38],
      [k + 9, 46],
      [k + 6, 52],
      [k - 6, 52]
    ])
    wielokat('#1b2338', 4, [
      [k - 2, 40],
      [k + 2, 40],
      [k + 2, 52],
      [k - 2, 52]
    ])
  }
  wielokat('#e98f9c', 3, [
    [46, 36],
    [50, 31],
    [54, 36]
  ])
  wielokat('#f7f5ee', 3, [
    [42, 25],
    [50, 28],
    [58, 25],
    [50, 30]
  ])
  const srodek = l + ((szer + 84) / 2) * u
  write(s, 0, srodek, d + 62 * u, z + 0.004, 'WRÓĆ,', 24 * u, '#1b2338', {bold: 1.4, fit: (szer - 96) * u})
  write(s, 0, srodek, d + 26 * u, z + 0.004, 'KOCIE', 26 * u, '#b13425', {bold: 1.4, fit: (szer - 96) * u})
  s.look()
}

export async function karta({
  nazwa,
  szer,
  wys,
  gestosc = 2
}: {
  nazwa: string
  szer: number
  wys: number
  gestosc?: number
}): Promise<HTMLCanvasElement> {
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
  const {
    ujecie,
    nastroj,
    lampy = []
  } = KARTY[nazwa]!({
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

// Parada jedzie pod paragonem z zerami, więc nie ma w niej nic na bilet
const PARADA_1 = [
  'drezyna',
  'ty2',
  'wagon-ci28',
  'en57',
  'san-francisco',
  'pm36',
  'wagon-kolejka',
  'tramwaj-barowy',
  'st44',
  'towarowy-pierogi',
  'towarowy-kompot',
  'lodz-herbrand',
  'sa103',
  'wagon-koza',
  'luxtorpeda',
  'hongkong-ding-ding'
]
const PARADA_3 = [
  'tratwa',
  'kaczka-xxl',
  'zkw',
  'omega',
  'perlowka',
  'arka',
  'lodolamacz',
  'titanik',
  'nalesnik',
  'dar',
  'balia',
  'kontenerowiec',
  'wanna',
  'zakleszczony'
]
const PARADA_2 = [
  'maluch',
  'ogorek',
  'ferrarka',
  'taryfa',
  'garbus',
  'strazak',
  'multipla',
  'meleks',
  'smieciarka',
  'delorean',
  'trabant',
  'londyn',
  'kamper',
  'cyberklocek',
  'radiowoz',
  'zuk',
  'porszak',
  'warszawa',
  'tirowicz',
  'syrena'
]

function wytnij(
  szer: number,
  wys: number,
  ustaw: (scene: Scene) => {szer: number; dol: number; kat?: number; pochyl?: number}
): HTMLCanvasElement {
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

const bryly = (id: string): Shape => autoModel(id, id === 'ferrarka' ? '#f0c21a' : AUTO_LIST.find(a => a.id === id)!.colors[0]!)

export function parada({nr, szer, wys}: {nr: number; szer: number; wys: number}): HTMLCanvasElement {
  const statki = nr === 3
  const lista = (statki ? PARADA_3.filter(id => STATEK_LIST.some(s => s.id === id)) : nr === 1 ? PARADA_1 : PARADA_2).map(id => {
    const s = statki ? statekShape(id, statekType(id).colors[0]!) : nr === 1 ? vehicleWhole(vehicle(id)) : bryly(id)
    return {s, zakres: zasieg(s)}
  })
  const odstep = nr === 2 ? 0.14 : 0.24
  const calosc = lista.reduce((a, {zakres: [x, y]}) => a + y - x + odstep, 0)
  return wytnij(szer, wys, scene => {
    let x = -calosc / 2
    for (const {s, zakres} of lista) {
      // Pod linią wody statek pokazuje tylko tyle, ile zmieści się na wstążce
      stoi(scene, s, x - zakres[0])
      x += zakres[1] - zakres[0] + odstep
    }
    return {szer: calosc, dol: statki ? -0.1 : -0.03, pochyl: 0.05}
  })
}

/** Popiersie w stroju z portu */
export function portret({id, szer, wys}: {id: string; szer: number; wys: number}): HTMLCanvasElement {
  return wytnij(szer, wys, scene => {
    const cast = new Cast(scene)
    const a = new Actor({...DEFAULT_HUMAN, wear: stroj(id, 0)}, 3)
    a.yaw = 0.35
    a.jump(3)
    const d: Doing = {x: 0, y: 0, z: 0, yaw: 0.35, speed: 0}
    for (let i = 0; i < 20; i++) a.update(1 / 30, d)
    cast.begin()
    a.draw(cast, d)
    cast.end(0)
    return {szer: 0.34, dol: a.top - 0.27, pochyl: 0.12}
  })
}

export function ikona({id, szer, wys}: {id: string; szer: number; wys: number}): HTMLCanvasElement {
  const maly = AUTO_LIST.some(a => a.id === id) || id in GEARS
  const statek = STATEK_LIST.find(s => s.id === id)
  const s =
    id in GEARS ? gearShape(id as GearId) : statek ? statekShape(id, statek.colors[0]!) : maly ? bryly(id) : vehicleWhole(vehicle(id))
  const [a, b] = zasieg(s)
  return wytnij(szer, wys, scene => {
    stoi(scene, s, -(a + b) / 2)
    if (statek)
      return {
        szer: (b - a) * (b - a > 3 ? 0.86 : 1.04),
        dol: b - a > 3 ? -(b - a) * 0.06 : -0.12,
        kat: b - a > 3 ? 0.62 : 0.5,
        pochyl: 0.16
      }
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
    // Zdjęcie z telefonu ma dwa razy więcej punktów, niż zajmuje ramka na stronie
    const szer = (o.szer as number | undefined) ?? i.width
    const [obraz, c] = plotno(szer, Math.round((i.height * szer) / i.width))
    c.imageSmoothingQuality = 'high'
    c.drawImage(i, 0, 0, obraz.width, obraz.height)
    return obraz
  }
  if (o.karta) return karta({nazwa: o.karta as string, szer: 960, wys: 720, ...o})
  if (o.parada) return parada({nr: o.parada as number, szer: 3600, wys: 150, ...o})
  if (o.portret) return portret({id: o.portret as string, szer: 160, wys: 160, ...o})
  if (o.ikona) return ikona({id: o.ikona as string, szer: 320, wys: 192, ...o})
  return kadr(o as unknown as Kadr)
}

/** Kadr na całe okno, do obejrzenia */
export async function podglad(o: Record<string, unknown>): Promise<unknown> {
  const obraz = await rob({...(o.scena ? {szer: innerWidth, wys: innerHeight, gestosc: devicePixelRatio} : {}), ...o})
  Object.assign(obraz.style, {
    position: 'fixed',
    inset: '0',
    width: '100%',
    height: '100%',
    zIndex: '9999',
    objectFit: 'contain',
    background: '#8b94a8'
  })
  document.body.append(obraz)
  return (window as unknown as {kadr: unknown}).kadr
}

/** Gotowy WebP; gdy podano `limit` w kilobajtach, jakość schodzi, aż się zmieści */
export async function plik({
  jakosc = 0.86,
  limit = Infinity,
  ...o
}: Record<string, unknown> & {jakosc?: number; limit?: number}): Promise<{jakosc: number; dane: string}> {
  const obraz = await rob(o)
  for (let q = jakosc; ; q -= 0.04) {
    const dane = obraz.toDataURL('image/webp', q)
    if (dane.length * 0.75 <= limit * 1000 || q < 0.4) return {jakosc: q, dane: dane.slice(dane.indexOf(',') + 1)}
  }
}
