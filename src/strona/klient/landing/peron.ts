import {Scene} from 'three'
import type {Look} from '../../../shared/characters.ts'
import {Batch} from '../../../client/render/batch.ts'
import {Actor, type Doing} from '../../../client/render/chars/actor.ts'
import {Cast} from '../../../client/render/chars/cast.ts'
import {Shape} from '../../../client/render/kit.ts'
import type {Lamp} from '../../../client/render/lamps.ts'
import {buildingShape, propShape, stationShape, type TreeKind, treeShape} from '../../../client/render/models/index.ts'
import {weeds, WEEDS} from '../../../client/render/models/rails.ts'
import {nameBoards} from '../../../client/render/models/stations.ts'
import {Puffs} from '../../../client/render/puffs.ts'
import {Sky} from '../../../client/render/sky.ts'
import {Fleet} from '../../../client/render/vehicles/fleet.ts'
import {Auto, bryla, chmura, droga, gladko, grunt, LAKA, linia, los, Pociag, sklej, szum, tor, trasa} from './klocki.ts'
import {DZIEN, mieszaj, type Nastroj, RANEK} from './plan.ts'
import type {Budowa, Scena} from './rezyser.ts'
import {przechodzien} from './stroje.ts'

const {sin, abs, max, PI, hypot, floor} = Math

/** Peron leży za torem, a kamera stoi przed nim, więc wszyscy czekający patrzą w obiektyw */
const wysokosc = (x: number, z: number): number =>
  max(-0.03, gladko(-2.6, -9, z) * (0.3 + szum(x * 0.13, z * 0.13) * 0.8)) + max(0, z - 16) * 0.32 * (0.6 + szum(x * 0.06, z * 0.07) * 1.1)

const PERON = 0.17

interface Podrozny {
  look: Look
  x: number
  z: number
  yaw?: number
  wait?: Doing['wait']
  carry?: Doing['carry']
  gest?: 'macha' | 'smieje' | 'kibicuje' | 'tanczy' | 'salutuje'
}
const TLUM: readonly Podrozny[] = [
  {
    look: przechodzien('konduktor', {face: 13, hair: 'jez', hairColor: 10, beard: 'sumiaste', body: 'okragla'}),
    x: -2.75,
    z: 0.66,
    yaw: 2.7,
    gest: 'salutuje'
  },
  {look: przechodzien('dzialka', {face: 1, hair: 'wianuszek', hairColor: 11, body: 'krepa'}), x: -2.2, z: 0.72, wait: 'gazeta'},
  {look: przechodzien('krolowa', {face: 7, skin: 5, hair: 'kok', hairColor: 8}), x: -1.78, z: 0.58, gest: 'macha'},
  {look: przechodzien('zdalne', {face: 1, skin: 9, hair: 'afro', hairColor: 0}), x: -1.36, z: 0.86, wait: 'kawa'},
  {
    look: przechodzien('ambasador', {face: 7, skin: 1, hair: 'pompadur', hairColor: 10, beard: 'podkrecone', body: 'wysoka'}),
    x: -0.98,
    z: 0.62,
    wait: 'zegarek'
  },
  {look: {animal: 'jez', fur: 0, hat: 'smiglo', glasses: 'serca', outfit: 'brak'}, x: -0.62, z: 0.56, gest: 'kibicuje'},
  {look: przechodzien('blok', {face: 12, skin: 4, hair: 'jez', hairColor: 5}), x: -0.24, z: 0.7, wait: 'telefon'},
  {look: {animal: 'zaba', fur: 0, hat: 'cylinder', glasses: 'brak', outfit: 'muszka'}, x: 0.16, z: 0.58, wait: 'wyglada'},
  {look: przechodzien('komunia', {face: 9, skin: 2, hair: 'mullet', hairColor: 6}), x: 0.56, z: 0.72, gest: 'tanczy'},
  {look: przechodzien('przychodnia', {face: 6, skin: 1, hair: 'trwala', hairColor: 10, body: 'okragla'}), x: 0.98, z: 0.6, wait: 'gada'},
  {look: przechodzien('poeta', {face: 3, skin: 7, hair: 'loki', hairColor: 1}), x: 1.32, z: 0.64, yaw: -1.9, wait: 'slucha'},
  {look: przechodzien('urlop', {face: 13, skin: 12, hair: 'zaczeska', hairColor: 7, body: 'krepa'}), x: 1.76, z: 0.8, wait: 'walizka'},
  {look: przechodzien('skarpeta', {face: 11, skin: 10, hair: 'dredy', hairColor: 0}), x: 2.2, z: 0.6, gest: 'smieje'},
  {look: przechodzien('powitanie', {face: 8, skin: 3, hair: 'fale', hairColor: 12}), x: 2.6, z: 0.76, gest: 'macha'}
]

const SLONCE: Nastroj = {...mieszaj(RANEK, DZIEN, 0.5), azymut: 142, wysokosc: 38, gora: '#4a9fe8', dol: '#fdf0dc'}

export const peron: Budowa = function* (pion) {
  const scene = new Scene()
  new Sky(scene)
  const fleet = new Fleet(scene)
  const puffs = new Puffs(scene)
  const cast = new Cast(scene)
  scene.add(
    bryla(
      grunt(
        wysokosc,
        [-46, 46],
        [-10, 48],
        [0, 0],
        () => ({...LAKA, skala: ['#8f8a86', '#9b958f'], szczyt: ['#f4f8fc'], progi: [6, 9]}),
        0.8
      ),
      false
    )
  )
  yield

  const things = new Batch()
  const line = linia([
    [-44, 0],
    [-15, 0],
    [15, 0],
    [44, 0]
  ])
  tor(things, line)
  const ulica = new Shape()
  droga(ulica, 'x', -1.75, -44, 44, {pol: 0.34})
  droga(ulica, 'x', 2.35, -44, 44, {pol: 0.34})
  scene.add(bryla(ulica, false))
  things.add(stationShape('rail-stacyjka', 3), 0, 0, 0)
  things.add(nameBoards('rail-stacyjka', 3, 'SPÓŹNIONA WLKP.'), 0, 0, 0)
  for (const x of [-3, 3]) things.add(stationShape('rail-wiata', x > 0 ? 1 : 2), x, 0, 0)
  yield
  const domy = [
    'kamienica',
    'kamzakopianska',
    'kamwarszawska',
    'ratusz',
    'kamlodzka',
    'cukiernia',
    'dom',
    'pizzeria',
    'dom',
    'lodziarnia',
    'dom',
    'chalupa'
  ] as const
  domy.forEach((id, i) => {
    const x = -9.6 + i * 1.75 + (id === 'ratusz' ? 0.2 : 0)
    things.add(buildingShape(id, i * 3 + 1), x, 0, 3.7 + (i % 3) * 0.35, PI)
    if (i < 5) things.add(buildingShape(domy[(i * 3 + 1) % 5]!, i), x + 0.7, 0, 6.4 + (i % 2) * 0.6, PI)
    else things.add(treeShape(i % 2 ? 'lipa' : 'brzoza', i), x + 0.6, 0, 5.6 + (i % 3), i)
  })
  yield
  const drzewa: TreeKind[] = ['lipa', 'brzoza', 'dab', 'swierk', 'topola']
  for (let i = 0; i < 170; i++) {
    const x = (los(i, 1) - 0.5) * 70
    const z = 8.5 + los(i, 2) * 26
    things.add(treeShape(drzewa[i % drzewa.length]!, i), x, wysokosc(x, z), z, i, 0.9 + los(i, 3) * 0.5)
  }
  for (const x of [-6.2, -4.7, 4.6, 6.1]) things.add(treeShape('lipa', x > 0 ? 1 : 2), x, 0, 1.4, x, 0.85)
  for (let i = 0; i < 70; i++) {
    const x = (los(i, 11) - 0.5) * 15
    const z = i % 2 ? -0.8 - los(i, 12) * 0.35 : -2.6 - los(i, 12) * 1.6
    things.add(i % 9 ? weeds(i % WEEDS) : treeShape('krzak', i), x, wysokosc(x, z), z, i, i % 9 ? 0.9 + los(i, 13) * 0.7 : 0.3)
  }
  yield
  sklej(scene, things)
  const krowa = bryla(propShape('krowa', 1))
  scene.add(krowa)
  yield

  const tlum = TLUM.map((o, i) => {
    const a = new Actor(o.look, i * 7 + 3)
    const yaw = o.yaw ?? PI + (los(i, 5) - 0.5) * 0.6
    a.yaw = yaw
    a.jump(2 + i * 0.9)
    const d: Doing = {x: o.x, y: PERON, z: o.z, yaw, speed: 0, track: 0, ...(o.wait && {wait: o.wait}), ...(o.carry && {carry: o.carry})}
    return {a, d, gest: o.gest}
  })
  // Ten, który przyprowadził krowę, i bardzo mu z tym dobrze
  const zartownis = new Actor(przechodzien('parking', {face: 13, skin: 6, hair: 'krotkie', hairColor: 0}), 77)
  const stoi: Doing = {x: 0.25, y: 0.02, z: -0.86, yaw: PI + 0.5, speed: 0}
  zartownis.yaw = PI + 0.5
  yield
  const ucieka = new Auto(scene, 'ferrarka', '#f0c21a')
  const goni = new Auto(scene, 'radiowoz', '#e8ecf0')
  const pociag = new Pociag(['en76'], 4)
  yield
  const chmury = Array.from({length: 8}, (_, i) => {
    const m = bryla(chmura(i + 70), false)
    m.position.set(-34 + i * 9.5, 9 + (i % 3) * 2, 40)
    m.scale.setScalar(1.7 + (i % 3) * 0.6)
    scene.add(m)
    return m
  })
  const szlak = trasa(line, 44)

  const klatka: Scena['klatka'] = s => {
    const {t, dt, p} = s
    const lampy: Lamp[] = []
    fleet.begin()
    cast.begin()
    // Pociąg dojeżdża, staje przed krową i trąbi, a potem cofa się po rozum
    const c = (t + 3.1) % 26
    const nos = -0.72 - 13 * (1 - gladko(-1.5, 3.4, c)) - 14 * gladko(21, 26, c)
    pociag.rysuj(fleet, szlak, nos, {czas: t, trzesie: c > 3 && c < 21 ? 0.2 : 0})
    fleet.end()

    krowa.position.set(0.02, 0.09, 0)
    krowa.rotation.set(0, PI / 2 + 0.25 + sin(t * 0.5) * 0.05, 0)

    tlum.forEach(({a, d, gest}, i) => {
      if (gest && dt && floor((t + i * 1.7) / 5.2) !== floor((t - dt + i * 1.7) / 5.2)) a.gesture(gest)
      if (!gest && dt && c > 4 && floor((t + i * 2.3) / 11) !== floor((t - dt + i * 2.3) / 11)) a.shout()
      a.update(dt, d)
      a.draw(cast, d)
    })
    if (dt && floor(t / 4) !== floor((t - dt) / 4)) zartownis.gesture(floor(t / 4) % 2 ? 'smieje' : 'macha')
    zartownis.update(dt, stoi)
    zartownis.draw(cast, stoi)
    cast.end(dt)

    // Pościg przed kamerą: raz w lewo i znika
    const g = ((t + 6.6) % 12) * 4.6 - 20
    ucieka.ustaw(g, 0.035, -1.92, 0, g, 0, sin(t * 31) * 0.01)
    goni.ustaw(g - 1.15 - sin(t * 0.9) * 0.15, 0.035, -1.9, 0, g, 0, sin(t * 27) * 0.01)
    if (abs(g) < 12) {
      const kogut = floor(t * 7) & 1
      lampy.push({x: g - 1.15, z: -1.9, r: 1.5, color: kogut ? '#3a6bff' : '#ff3a30', power: 2.4})
      if (dt && Math.random() < 0.5) puffs.add(g - 0.3, 0.06, -1.9, {color: '#e6ddd0', size: 0.06, grow: 3.2, life: 0.7, vx: -0.6, vy: 0.3})
    }
    puffs.update(dt)
    chmury.forEach((m, i) => (m.position.x = ((((i * 9.5 + t * 0.12) % 76) + 76) % 76) - 38))

    const k = gladko(0, 1, p) - 0.5
    const oko: [number, number, number] = pion
      ? [0.1 - k * 0.8 + s.mx * 0.2, 1.5, -7]
      : [0.9 - k * 1.8 + s.mx * 0.3, 1.36 - s.my * 0.12, -5.5]
    const cel: [number, number, number] = pion ? [-0.1, 1.7, 0.4] : [0.55, 1.34, 0.4]
    return {
      ujecie: {
        oko,
        cel,
        kat: pion ? 38 : 31,
        ostrosc: hypot(oko[0], oko[2] - 0.4),
        przed: 3.6,
        za: 9,
        rozmycie: 0.65,
        mgla: [18, 74],
        cien: [0, 0, 1, 8]
      },
      nastroj: SLONCE,
      lampy
    }
  }
  return {scene, rozbieg: 3.6, klatka}
}
