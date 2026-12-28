import {Euler, type Mesh, Quaternion, Scene, Vector3} from 'three'
import {Batch} from '../../../client/render/batch.ts'
import {Actor, type Doing} from '../../../client/render/chars/actor.ts'
import {Cast} from '../../../client/render/chars/cast.ts'
import {Shape} from '../../../client/render/kit.ts'
import type {Lamp} from '../../../client/render/lamps.ts'
import {buildingShape, propShape, type TreeKind, treeShape} from '../../../client/render/models/index.ts'
import {cropShape} from '../../../client/render/models/nature.ts'
import {weeds, WEEDS} from '../../../client/render/models/rails.ts'
import {debris} from '../../../client/render/models/track.ts'
import {Sky} from '../../../client/render/sky.ts'
import {RAIL_LEVEL} from '../../../client/render/tracks.ts'
import {Fleet} from '../../../client/render/vehicles/fleet.ts'
import {bryla, chmura, gladko, grunt, LAKA, linia, los, mix, Pociag, sklej, sprezyna, szum, tor, trasa} from './klocki.ts'
import {mieszaj, type Nastroj, NOC, ZLOTA} from './plan.ts'
import type {Budowa, Scena} from './rezyser.ts'

const {sin, cos, abs, max, min, PI, hypot} = Math

/** Przewinięcie, przy którym lokomotywy się spotykają. Dalej wszystko jest funkcją przewinięcia, więc film da się cofnąć. */
const BUM = 0.4
const KONIEC = 0.72

const wysokosc = (x: number, z: number): number =>
  max(-0.03, gladko(0.9, 6, abs(z)) * (0.3 + szum(x * 0.12, z * 0.12) * 1.1)) +
  max(0, -z - 20) * 0.26 * (0.6 + szum(x * 0.06, z * 0.07) * 1.2)

const ZMIERZCH: Nastroj = {
  ...mieszaj(ZLOTA, NOC, 0.52),
  azymut: -46,
  wysokosc: 22,
  slonce: '#ffb08a',
  moc: 2.1,
  gora: '#23379c',
  dol: '#fbb488',
  noc: 0.8,
  blask: 0.7,
  tlo: 1.8,
  ekspozycja: 1.18
}

/** Gdzie ląduje człon: przesunięcie w przód, w bok, obrót, przechył i jak wysoko podskoczy */
type Lot = readonly [przod: number, bok: number, obrot: number, przechyl: number, zadarcie: number, skok: number]
const LEWY: readonly Lot[] = [
  [0.34, 0.5, 0.42, 0.16, 0.34, 0.55],
  [0.9, -0.62, -0.72, -0.3, 0.05, 0.7],
  [0.95, 0.42, 0.66, 0.12, 0, 0.35],
  [0.7, -0.2, -0.24, 0, 0, 0.12],
  [0.5, 0.03, 0.05, 0, 0, 0.03]
]
const PRAWY: readonly Lot[] = [
  [0.3, 0.46, 0.36, -0.2, 0.44, 0.75],
  [0.85, -0.66, -0.8, 0.95, 0, 0.9],
  [0.8, 0.5, 0.6, -0.1, 0, 0.4],
  [0.6, -0.12, -0.16, 0, 0, 0.1],
  [0.45, 0.02, 0.03, 0, 0, 0.02]
]

const RUPIECIE = [
  'kolo',
  'zderzak',
  'kolpak',
  'lusterko',
  'kapelusz',
  'parasol',
  'kolo',
  'kapelusz',
  'zderzak',
  'parasol',
  'kolpak',
  'kolo'
] as const

export const kraksa: Budowa = function* (pion) {
  const scene = new Scene()
  new Sky(scene)
  const fleet = new Fleet(scene)
  const cast = new Cast(scene)
  scene.add(
    bryla(
      grunt(
        wysokosc,
        [-50, 50],
        [-52, 9],
        [0, 0],
        () => ({...LAKA, skala: ['#8f8a86', '#9b958f'], szczyt: ['#f4f8fc'], progi: [5, 9]}),
        0.8
      ),
      false
    )
  )
  yield
  const things = new Batch()
  const line = linia([
    [-48, 0],
    [-16, 0],
    [16, 0],
    [48, 0]
  ])
  tor(things, line)
  const put = (shape: Shape, x: number, z: number, turn = 0, scale = 1): void => things.add(shape, x, wysokosc(x, z), z, turn, scale)
  const drzewa: TreeKind[] = ['swierk', 'lipa', 'brzoza', 'sosna', 'dab', 'topola']
  for (let i = 0; i < 190; i++) {
    const x = (los(i, 1) - 0.5) * 76
    const z = -3.4 - los(i, 2) * 34
    if (z > -9 && szum(x * 0.2, z * 0.2) < 0.1) continue
    put(treeShape(drzewa[i % drzewa.length]!, i), x, z, i, 0.9 + los(i, 3) * 0.5)
  }
  yield
  for (let i = 0; i < 24; i++) put(cropShape('rzepak', i), -9 + (i % 8), -3 - Math.floor(i / 8))
  for (let i = 0; i < 70; i++) {
    const x = (los(i, 11) - 0.5) * 18
    const z = (i % 2 ? 1 : -1) * (0.95 + los(i, 12) * 2.6)
    put(weeds(i % WEEDS), x, z, i, 0.9 + los(i, 13) * 0.8)
  }
  put(buildingShape('chalupa', 2), -5.6, -6.6, 0.4)
  put(buildingShape('dom', 5), 6.6, -5.6, -0.4)
  put(buildingShape('wiatrak', 1), 10.5, -10, -0.5, 1.5)
  put(propShape('stog', 0), 4.2, -2.8)
  put(propShape('stog', 1), -3.4, -3.4)
  // Widownia
  put(propShape('krowa', 1), -2.55, 1.75, -0.55)
  put(propShape('krowa', 2), -3.35, 1.45, -0.75)
  put(propShape('koza', 0), 3.4, 1.6, 2.6)
  sklej(scene, things)
  yield

  const a = new Pociag(['ty2', 'wagon-ryflak', 'wagon-ci28', 'wagon-ryflak'], 3)
  yield
  const b = new Pociag(['ep07p', 'wagon-ryflak', 'wagon-ryflak', 'wagon-ci28'], 8)
  yield
  const wPrawo = trasa(line, 48)
  const wLewo = trasa(linia([...line].reverse().map(k => [k.x, k.z] as const)), 48)

  const rupiecie = RUPIECIE.map((kind, i) => {
    const m = bryla(debris(kind))
    scene.add(m)
    const kat = (i / RUPIECIE.length) * PI * 2 + los(i, 7)
    return {m, vx: cos(kat) * (1 + los(i, 8) * 1.9), vz: 0.7 + abs(sin(kat)) * 1.5, vy: 3 + los(i, 9) * 2.2, spin: 4 + los(i, 10) * 9}
  })
  const kleby: {m: Mesh; kat: number; r: number; nr: number}[] = Array.from({length: 15}, (_, i) => {
    const m = bryla(chmura(i + 90, 0, ['#cfc3bd', '#bfb2b0', '#e0d4ca']), false)
    scene.add(m)
    return {m, kat: los(i, 21) * PI * 2, r: 0.4 + los(i, 22) * 1.15, nr: i}
  })
  const winni = [
    new Actor({animal: 'dzik', fur: 0, hat: 'konduktor', glasses: 'brak', outfit: 'maszynista'}, 3),
    new Actor({animal: 'lis', fur: 0, hat: 'konduktor', glasses: 'brak', outfit: 'mundur'}, 4)
  ]
  yield

  const [q, e, v] = [new Quaternion(), new Euler(), new Vector3()]
  const jeden = new Vector3(1, 1, 1)

  const klatka: Scena['klatka'] = s => {
    const {t, dt, p} = s
    /** Sekundy od zderzenia: szarpnięcie, a potem zwolnione tempo */
    const po = max(0, p - BUM) / (KONIEC - BUM)
    const lot = min(1, po)
    const hamuje = 1 - (1 - lot) ** 3

    fleet.begin()
    const daleko = max(0, BUM - p) / BUM
    const nos = -0.12 - daleko * 6
    const ustaw = (skladu: Pociag, wPrzod: 1 | -1, loty: readonly Lot[]): void => {
      if (!po) {
        skladu.rysuj(fleet, wPrzod > 0 ? wPrawo : wLewo, nos, {czas: t})
        return
      }
      skladu.luzem(fleet, nos, (i, za, _d, m) => {
        const [przod, bok, obrot, przechyl, zadarcie, skok] = loty[min(i, loty.length - 1)]!
        const x = -0.12 - za + przod * hamuje
        const y = RAIL_LEVEL + skok * 4 * lot * (1 - lot) + zadarcie * 0.5 * hamuje - abs(bok) * 0.12 * hamuje * (zadarcie ? 0 : 1)
        // Skład z prawej to ten sam ruch obrócony o pół obrotu
        e.set(przechyl * hamuje, (wPrzod > 0 ? 0 : PI) + obrot * hamuje, zadarcie * hamuje, 'YZX')
        v.set(x * wPrzod, max(RAIL_LEVEL * 0.6, y), bok * hamuje)
        m.compose(v, q.setFromEuler(e), jeden)
        return 0
      })
    }
    ustaw(a, 1, LEWY)
    ustaw(b, -1, PRAWY)
    fleet.end()

    // Rupiecie lecą łukiem i lądują w trawie przed widownią
    const sek = po * 1.5
    rupiecie.forEach(({m, vx, vz, vy, spin}) => {
      m.visible = po > 0
      const doZiemi = (vy + Math.sqrt(vy * vy + 2 * 6.5 * 0.4)) / 6.5
      const c = min(sek, doZiemi)
      m.position.set(vx * c, max(0.06, 0.4 + vy * c - 3.25 * c * c), 0.2 + vz * c)
      m.rotation.set(c * spin, c * spin * 0.7, c * spin * 0.4)
      m.scale.setScalar(1.35)
    })
    kleby.forEach(({m, kat, r, nr}) => {
      const rosnie = gladko(0, 0.12, po - nr * 0.006)
      const znika = 1 - gladko(0.45 + nr * 0.03, 0.95 + nr * 0.02, po)
      const k = rosnie * znika
      m.visible = k > 0.01
      const d = r * (0.5 + po * 1.5)
      m.position.set(cos(kat) * d * 1.5, 0.35 + abs(sin(kat * 2)) * 0.7 + po * 1.3, sin(kat) * d * 0.7 - 0.1)
      m.rotation.set(kat, po * 1.4 + nr, 0)
      m.scale.setScalar(max(0.001, k * (0.33 + (nr % 3) * 0.1)))
    })

    cast.begin()
    const wchodza = gladko(0.62, 0.74, p)
    if (wchodza > 0)
      winni.forEach((kto, i) => {
        const strona = i ? 1 : -1
        const d: Doing = {
          x: strona * mix(0.95, 0.27, wchodza),
          y: wysokosc(0, 1.75) + 0.02,
          z: 1.78,
          yaw: (strona * -PI) / 2 + strona * 0.55,
          speed: wchodza < 1 ? 0.7 : 0,
          scale: sprezyna(min(1, wchodza * 3))
        }
        if (dt && wchodza >= 1 && Math.floor((t + i * 0.9) / 1.8) !== Math.floor((t - dt + i * 0.9) / 1.8)) kto.shout()
        kto.update(dt, d)
        kto.draw(cast, d)
      })
    cast.end(dt)

    const lampy: Lamp[] = []
    if (po < 0.05) lampy.push(a.reflektor(), b.reflektor())
    const blysk = po > 0 ? max(0, 1 - po * 2.4) : 0
    if (blysk) lampy.push({x: 0, z: 0.6, r: 6, color: '#ffb35c', power: 2.6 * blysk})
    lampy.push({x: 0, z: 2, r: 2.6, color: '#ffd9a0', power: 1.3 * wchodza})

    const wstrzas = po > 0 && po < 0.25 ? (0.25 - po) * 0.24 : 0
    const k = gladko(0, 1, p)
    const daleki = pion ? 1.55 : 1
    const oko: [number, number, number] = [
      mix(-2.6, 2.5, k) * (pion ? 0.6 : 1) + s.mx * 0.3 + sin(p * 900) * wstrzas,
      mix(0.95, 1.6, k) + cos(p * 700) * wstrzas,
      mix(6.6, 5.4, gladko(0.2, 0.75, p)) * daleki
    ]
    const cel: [number, number, number] = [pion ? 0 : -0.55, pion ? 2 : 0.95, 0]
    return {
      ujecie: {
        oko,
        cel,
        kat: pion ? 40 : 35,
        ostrosc: hypot(oko[0], oko[2]),
        przed: 4.5,
        za: 12,
        rozmycie: 0.6,
        mgla: [17, 70],
        cien: [0, 0, 0, 8]
      },
      nastroj: ZMIERZCH,
      lampy
    }
  }
  return {scene, rozbieg: 0.4, klatka}
}
