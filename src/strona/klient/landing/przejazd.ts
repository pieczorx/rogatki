import {Group, Mesh, Scene} from 'three'
import type {Look} from '../../../shared/characters.ts'
import {Batch} from '../../../client/render/batch.ts'
import {Actor, type Doing} from '../../../client/render/chars/actor.ts'
import {Cast} from '../../../client/render/chars/cast.ts'
import {Shape, WORLD} from '../../../client/render/kit.ts'
import type {Lamp} from '../../../client/render/lamps.ts'
import {
  barrierArm,
  BARRIER_HEIGHT,
  BARRIERS,
  buildingShape,
  CROSSING_LIGHTS,
  crossingShape,
  fieldShape,
  propShape,
  type TreeKind,
  treeShape
} from '../../../client/render/models/index.ts'
import {cropShape} from '../../../client/render/models/nature.ts'
import {weeds, WEEDS} from '../../../client/render/models/rails.ts'
import {bell, BELLS, crossingHut, debris, driver, paw} from '../../../client/render/models/track.ts'
import {Puffs} from '../../../client/render/puffs.ts'
import {Sky} from '../../../client/render/sky.ts'
import {Fleet} from '../../../client/render/vehicles/fleet.ts'
import {
  Auto,
  bryla,
  chmura,
  droga,
  gladko,
  grunt,
  krzywa,
  LAKA,
  linia,
  los,
  mix,
  mixV,
  Pociag,
  sklej,
  szum,
  tor,
  type Trasa,
  trasa
} from './klocki.ts'
import {mieszaj, type Nastroj, NOC, RANEK, type Ujecie, ZLOTA} from './plan.ts'
import type {Budowa, Klatka, Scena, Stan} from './rezyser.ts'

const {sin, abs, max, min, PI, hypot, floor} = Math

/** Tor schodzi łukiem ze wzgórz i dopiero przed przejazdem jedzie prosto, więc widać cały pociąg z dymem */
const TOR = krzywa([
  [23, -33],
  [17, -24],
  [11.6, -15.4],
  [8.5, -9.4],
  [6.4, -4.4],
  [4.3, -1.2],
  [2.3, -0.06],
  [0.9, 0],
  [-1, 0],
  [-3, 0.02],
  [-7, 0.6],
  [-12, 2.6],
  [-20, 7.5]
])
/** Miejsce na linii, w którym tor przecina drogę */
const ZERO = (() => {
  let s = 0
  for (let i = 1; i < TOR.length; i++) {
    const [a, b] = [TOR[i - 1]!, TOR[i]!]
    if (b[0] <= 0) return s + a[0]
    s += hypot(b[0] - a[0], b[1] - a[1])
  }
  return s
})()
const odToru = (x: number, z: number): number => {
  let d = Infinity
  for (let i = 0; i < TOR.length; i += 2) d = min(d, hypot(TOR[i]![0] - x, TOR[i]![1] - z))
  return d
}

const wysokosc = (x: number, z: number): number => {
  const plasko = min(gladko(0.7, 5, abs(x)), gladko(0.9, 5, odToru(x, z)))
  const pagorek = plasko * (0.35 + szum(x * 0.11, z * 0.11) * 1.1)
  const gory = max(0, -z - 30) * 0.3 * (0.75 + szum(x * 0.06 + 4, z * 0.05) * 1.2) * gladko(4, 26, abs(x + 6))
  return max(-0.03, pagorek) + max(0, gory)
}

/** Jeden obrót opowieści: auto utyka, pociąg dojeżdża, auto wyłamuje szlaban, pociąg mija */
const CYKL = 18
/** Od tej chwili zaczyna się plakat i pierwsza klatka; na wąskim ekranie pociąg musi być dalej, żeby zmieścił się w kadrze */
const START = {poziom: 4.6, pion: 5.4}
const WJAZD = 1.7
const UCIECZKA = 7.1
const CZOLO = 8.5
const TEMPO = 3

const SKLADY = [
  ['pm36', 'wagon-ryflak', 'wagon-ryflak', 'wagon-ci28'],
  ['en57'],
  ['ty2', 'towarowy-eaos', 'towarowy-pierogi', 'towarowy-kompot']
] as const
const AUTA = [
  ['maluch', '#d8322a'],
  ['garbus', '#5fb0c4'],
  ['kaczka', '#e9d08a']
] as const

const GAPIE: readonly {look: Look; x: number; z: number; yaw: number; wait?: Doing['wait']; gest?: 'macha' | 'smieje' | 'kibicuje'}[] = [
  // Dróżnik wie, że trzeba wyłamać, i krzyczy o tym całym sobą
  {look: {animal: 'zubr', fur: 0, hat: 'konduktor', glasses: 'brak', outfit: 'mundur'}, x: -0.92, z: -0.82, yaw: 0.7},
  {look: {animal: 'lis', fur: 0, hat: 'beret', glasses: 'brak', outfit: 'szalik'}, x: 1.02, z: -0.86, yaw: -0.75, wait: 'telefon'},
  {look: {animal: 'zaba', fur: 0, hat: 'slomkowy', glasses: 'sloneczne', outfit: 'kapok'}, x: 1.42, z: -0.98, yaw: -0.8, gest: 'smieje'},
  {look: {animal: 'bobr', fur: 0, hat: 'kask', glasses: 'brak', outfit: 'kamizelka'}, x: -1.18, z: 1.02, yaw: 2.1, wait: 'zegarek'}
]

interface Dekoracja {
  scene: Scene
  ustaw(s: Stan, tryb: 'utkniety' | 'otwarty'): readonly Lamp[]
}
let gotowa: Dekoracja | null = null

function* zbuduj(): Generator<void, Dekoracja> {
  if (gotowa) return gotowa
  const scene = new Scene()
  new Sky(scene)
  const fleet = new Fleet(scene)
  const puffs = new Puffs(scene)
  const cast = new Cast(scene)

  scene.add(
    bryla(
      grunt(wysokosc, [-60, 60], [-74, 9], [0, 0], (_x, _z, h) => ({
        ...LAKA,
        skala: ['#8f8a86', '#9b958f', '#837e7c'],
        szczyt: ['#f4f8fc', '#e6eef6', '#ffffff'],
        progi: [5.2 + (h % 1), 10.5]
      })),
      false
    )
  )
  yield

  const things = new Batch()
  const line = linia(TOR)
  tor(things, line)
  yield
  const ulica = new Shape()
  droga(ulica, 'z', 0, -46, -0.62, {pol: 0.34})
  droga(ulica, 'z', 0, 0.62, 9, {pol: 0.34})
  // Płyty między szynami
  for (const [z, w] of [
    [0, 0.24],
    [-0.3, 0.22],
    [0.3, 0.22]
  ] as const)
    ulica.box(0, 0.03, z, 0.72, 0.078, w, '#85878f', {top: '#9a9ca5'})
  ulica.quad([-0.34, 0.033, -0.4], [-0.34, 0.033, -0.64], [0.34, 0.033, -0.64], [0.34, 0.033, -0.4], '#5f616d')
  ulica.quad([-0.34, 0.033, 0.64], [-0.34, 0.033, 0.4], [0.34, 0.033, 0.4], [0.34, 0.033, 0.64], '#5f616d')
  scene.add(bryla(ulica, false))

  things.add(crossingShape('A', true), 0, 0, 0)
  things.add(crossingHut(1), -1.72, 0, -1.15)
  const put = (shape: Shape, x: number, z: number, turn = 0, scale = 1): void => things.add(shape, x, wysokosc(x, z), z, turn, scale)

  // Wieś za torem: po obu stronach drogi, im dalej, tym luźniej
  const domy = [
    'dom',
    'dom',
    'sklepik',
    'dom',
    'dom',
    'lodziarnia',
    'dom',
    'dom',
    'dom',
    'sklepik',
    'dom',
    'dom',
    'dom',
    'dom',
    'lodziarnia'
  ] as const
  domy.forEach((id, i) => {
    const strona = i % 2 ? 1 : -1
    const z = -2.7 - floor(i / 2) * 1.32 - (i % 2) * 0.3
    put(buildingShape(id, i * 7 + 2), strona * (1.12 + los(i, 4) * 0.25), z, strona > 0 ? -PI / 2 : PI / 2)
  })
  put(buildingShape('kosciol', 3), 2.7, -9.6, -0.5)
  put(buildingShape('wiatrak', 1), 13.4, -8.6, -0.7, 1.5)
  put(buildingShape('goralski', 2), 4.9, -12.6, -0.3)
  put(buildingShape('chalupa', 1), 2.35, -4.6, -0.3)
  put(buildingShape('dom', 9), 11.2, -4.2, -0.9)
  yield

  // Pola w pasy
  for (let i = 0; i < 6; i++)
    for (let j = 0; j < 5; j++) {
      const [x, z] = [2.9 + i, 1.4 + j]
      if (odToru(x, z) < 1.25) continue
      put(cropShape('rzepak', i * 5 + j), x, z)
    }
  for (let i = 0; i < 7; i++)
    for (let j = 0; j < 5; j++) {
      const [x, z] = [7.5 + i, -20 + j]
      if (odToru(x, z) > 1.3) put(fieldShape(j * 3), x, z)
    }
  yield

  const drzewa: TreeKind[] = ['lipa', 'dab', 'brzoza', 'jablon', 'topola', 'wierzba', 'swierk', 'wisnia']
  const lasy: TreeKind[] = ['swierk', 'sosna', 'swierk', 'dab']
  for (let i = 0; i < 330; i++) {
    const strona = i % 2 ? 1 : -1
    const x = strona * (1.9 + los(i, 71) ** 1.35 * 34)
    const z = 1 - los(i, 72) * 40
    if (
      odToru(x, z) < 1.5 ||
      (abs(x) < 2 && z > -12) ||
      (z > -1.6 && x > -4 && x < 9) ||
      (x > 1.5 && x - 1.5 > (4 - z) * 0.5 && x + 2 < (4.6 - z) * 0.8)
    )
      continue
    // Łąka przed lasem ma oddychać, więc bliżej drzewa rosną kępami
    if (z > -16 && szum(x * 0.21, z * 0.21) < 0.02) continue
    const rodzaje = z > -17 ? drzewa : lasy
    put(treeShape(rodzaje[floor(los(i, 73) * rodzaje.length)]!, i), x, z, los(i, 74) * 6, 0.85 + los(i, 75) * 0.4)
    if (i % 60 === 0) yield
  }
  put(treeShape('lipa', 4), 7.9, -4.6, 1, 1.15)
  put(treeShape('dab', 3), 3.1, -6.6, 1, 0.9)
  put(treeShape('brzoza', 2), -2.75, -2.2, 0, 1)
  put(propShape('latarnia', 1), 0.62, -1.75)
  put(propShape('latarnia', 1), -0.62, -4.6)
  put(propShape('bocian', 0), 9.4, -6.4, 2.6)
  put(propShape('krowa', 1), 9.4, -2.6, 2.4)
  put(propShape('krowa', 2), 8.3, -1.9, 0.7)
  put(propShape('stog', 0), 7.6, -0.9)
  put(propShape('stog', 1), 9.9, -1.4)
  for (let i = 0; i < 90; i++) {
    const x = (i % 2 ? 1 : -1) * (0.72 + los(i, 31) * 5)
    const z = 0.75 + los(i, 32) * 3.4
    if (odToru(x, z) < 0.7 || (abs(x) < 1.6 && z < 1.5)) continue
    const rodzaj = i % 7 === 0 ? 'krzak' : i % 5 === 0 ? 'kwitnacy' : null
    if (rodzaj) put(treeShape(rodzaj, i), x, z, i, 0.28 + los(i, 33) * 0.3)
    else put(weeds(i % WEEDS), x, z, i, 1.1 + los(i, 34) * 0.9)
  }
  yield
  sklej(scene, things)
  yield

  // --- To, co się rusza ---

  const ramiona = BARRIERS.A.map(b => {
    const os = new Group()
    os.position.set(b.x, BARRIER_HEIGHT, b.z)
    const cale = bryla(barrierArm(b.length))
    const zlamane = bryla(barrierArm(b.length, true))
    os.add(cale, zlamane)
    scene.add(os)
    return {os, cale, zlamane, kat: b.turn}
  })
  const lampy = [0, 1].map(faza => {
    const s = new Shape().look({neon: 1, season: 'czysty'})
    CROSSING_LIGHTS.A.forEach(([x, y, z], i) => {
      if (i % 2 === faza) s.barrel(x, y, z + Math.sign(z) * 0.004, 0.05, 0.026, '#ff4030', {along: 'z', sides: 9, cap: '#ff5a48'})
    })
    const m = bryla(s, false)
    scene.add(m)
    return m
  })
  const dzwony = BELLS.A.map(([x, y, z]) => {
    const m = bryla(bell())
    m.position.set(x, y, z)
    scene.add(m)
    return m
  })
  const odlamek = bryla(debris('rogatka'))
  scene.add(odlamek)
  yield

  const auta = AUTA.map(([id, kolor], i) => {
    const auto = new Auto(scene, id, kolor)
    const glowa = bryla(driver(i))
    glowa.position.set(-0.02, id === 'maluch' ? 0.2 : 0.22, 0)
    glowa.scale.setScalar(0.92)
    const lapy = [-1, 1].map(k => {
      const l = bryla(paw())
      l.position.set(0.02, 0.05, k * 0.05)
      glowa.add(l)
      return l
    })
    auto.mesh.add(glowa)
    return {auto, glowa, lapy}
  })
  yield
  const pociagi = SKLADY.map((s, i) => new Pociag(s, i + 3))
  yield

  const chmury = Array.from({length: 11}, (_, i) => {
    const m = new Mesh(chmura(i).build(), WORLD)
    m.position.set(((i * 11.7) % 78) - 39, 9.5 + (i % 4) * 2.4, -34 - (i % 3) * 9)
    m.scale.setScalar(1.5 + (i % 4) * 0.6)
    scene.add(m)
    return m
  })
  const ludzie = GAPIE.map((g, i) => {
    const actor = new Actor(g.look, i * 13 + 5)
    actor.yaw = g.yaw
    actor.jump(3 + i * 1.7)
    const doing: Doing = {x: g.x, y: 0.02, z: g.z, yaw: g.yaw, speed: 0, ...(g.wait && {wait: g.wait, track: 0.6})}
    return {actor, doing, gest: g.gest}
  })

  const droga1: Trasa = trasa(line, ZERO)
  let ostatniaFaza = -1
  let zlamany = false

  function ustaw(s: Stan, tryb: 'utkniety' | 'otwarty'): readonly Lamp[] {
    const {dt, t} = s
    const swiatla: Lamp[] = []
    const czas = max(0, t + (s.pion ? START.pion : START.poziom) + CYKL * 3)
    const runda = floor(czas / CYKL)
    const f = tryb === 'otwarty' ? CYKL - 0.5 : czas % CYKL
    if (f < ostatniaFaza) zlamany = false
    ostatniaFaza = f

    fleet.begin()
    const pociag = pociagi[runda % pociagi.length]!
    // Rozpędza się dopiero na przejeździe, żeby napięcie trwało, a ogon nie
    const przed = CZOLO - f
    const glowa = przed > 0 ? -przed * TEMPO : -przed * TEMPO * 1.25
    if (tryb === 'utkniety' && glowa < pociag.dlugosc + 14) {
      pociag.rysuj(fleet, droga1, glowa, {czas})
      if (dt) pociag.dymi(puffs, dt, TEMPO)
      swiatla.push(pociag.reflektor())
    }
    fleet.end()

    const mija = CZOLO + (pociag.dlugosc + 0.6) / (TEMPO * 1.25)
    const otwarte =
      tryb === 'otwarty' ? gladko(0.4, 0.75, s.p) : f < 1.1 ? 1 : f < 2.2 ? 1 - gladko(1.1, 2.2, f) : gladko(mija + 0.3, mija + 1.7, f)
    const zamkniete = otwarte < 0.55
    if (!dt || (f > mija + 1.9 && zlamany)) zlamany = zlamany && f < mija + 1.9

    auta.forEach(({auto, glowa: kto, lapy}, i) => {
      const moje = tryb === 'otwarty' ? i === 0 : i === runda % auta.length
      auto.mesh.visible = moje
      if (!moje) return
      let z: number
      let trzesie = 0
      if (tryb === 'otwarty') {
        z = 1.12 + sin(t * 0.8) * 0.004
      } else if (f < WJAZD) z = -9.6 * (1 - f / WJAZD) ** 1.8
      else if (f < UCIECZKA) {
        // Do przodu, do tyłu, i tak w kółko: kierowca sprawdza, czy szlaban nadal tam jest
        const k = f - WJAZD
        z = sin(k * 2.1) * 0.075 * gladko(0, 0.8, k)
        trzesie = 1
      } else z = 0.02 + 4.2 * (f - UCIECZKA) ** 2.1
      const kat = -PI / 2 + (z > 1.4 && tryb === 'utkniety' ? min(0.5, (z - 1.4) * 0.12) : 0)
      const x = tryb === 'otwarty' ? 0 : -0.02 + max(0, z - 1.4) ** 1.5 * 0.12
      auto.ustaw(x, 0.035 + (z > -0.42 && z < 0.42 ? 0.045 * (1 - (z / 0.42) ** 4) : 0), z, kat, z, trzesie * sin(t * 47) * 0.006)
      const panika = trzesie || f >= UCIECZKA ? 1 : 0.15
      kto.rotation.y = sin(t * 5.2) * 0.8 * panika
      lapy.forEach((l, n) => (l.rotation.x = (n ? 1 : -1) * (0.35 + abs(sin(t * 9 + n)) * 0.7 * panika)))
      if (z > 0.2 && f >= UCIECZKA && !zlamany && tryb === 'utkniety') {
        zlamany = true
        puffs.burst(0, 0.32, 0.45, 10, 1.6, ['#d8322a', '#f7f5ee', '#d5a765'], {
          kind: 'lisc',
          size: 0.07,
          vy: 2,
          vz: 1.6,
          fall: 3.4,
          life: 0.9
        })
      }
      if (f >= UCIECZKA && f < UCIECZKA + 1.4 && dt && tryb === 'utkniety')
        puffs.add(x + (los(floor(t * 60), 1) - 0.5) * 0.2, 0.08, z - 0.25, {
          color: '#d9d0c2',
          size: 0.09,
          grow: 3,
          life: 0.8,
          vy: 0.3,
          vz: -0.4
        })
    })

    // Kawałek szlabanu leci w stronę widza
    const lot = f - UCIECZKA - 0.32
    odlamek.visible = tryb === 'utkniety' && lot > 0 && lot < 6
    if (odlamek.visible) {
      const y = 0.34 + lot * 2.3 - lot * lot * 3.1
      const lezy = 0.99
      const k = min(lot, lezy)
      odlamek.position.set(-0.1 - k * 1.1, max(0.05, y), 0.5 + k * 1.7)
      odlamek.rotation.set(k * 3, k * 5, k * 9)
    }

    ramiona.forEach((r, i) => {
      const pekl = zlamany && i === 0
      r.cale.visible = !pekl
      r.zlamane.visible = pekl
      const drzy = zamkniete && otwarte < 0.02 ? sin(t * 11 + i) * 0.004 : 0
      r.os.rotation.set(0, r.kat, otwarte * 1.42 + drzy, 'YZX')
    })
    const miga = floor(t * 2.1) & 1
    lampy.forEach((m, i) => (m.visible = zamkniete && miga === i))
    dzwony.forEach((m, i) => (m.rotation.z = zamkniete ? sin(t * 19 + i) * 0.32 : 0))

    chmury.forEach((m, i) => (m.position.x = ((((i * 11.7 + t * (0.1 + (i % 3) * 0.05)) % 78) + 78) % 78) - 39))

    cast.begin()
    ludzie.forEach(({actor, doing, gest}, i) => {
      // Krzyk i śmiech wracają w kółko, bo jednorazowy gest nikomu by nie wystarczył
      if (dt && floor((t + i * 1.3) / 3.1) !== floor((t - dt + i * 1.3) / 3.1)) {
        if (i === 0 && zamkniete) actor.shout()
        else if (gest) actor.gesture(gest)
        else if (tryb === 'otwarty') actor.gesture('macha')
      }
      actor.update(dt, doing)
      actor.draw(cast, doing)
    })
    cast.end(dt)
    puffs.update(dt)

    for (const [x, z] of [
      [0.62, -1.75],
      [-0.62, -4.6],
      [0.62, -7.2],
      [-0.62, -9.8]
    ] as const)
      swiatla.push({x, z, r: 3.2, color: '#ffd590', power: 1.7})
    if (zamkniete) swiatla.push({x: miga ? 0.6 : 0.45, z: 0.6, r: 1.1, color: '#ff3a28', power: 1.2})
    return swiatla
  }
  gotowa = {scene, ustaw}
  return gotowa
}

const mysz = (oko: Ujecie['oko'], s: Stan, sila: number): Ujecie['oko'] => [
  oko[0] + s.mx * sila,
  oko[1] - s.my * sila * 0.35,
  oko[2] - s.mx * sila * 0.6
]

const HERO: Nastroj = {...RANEK, azymut: -78, wysokosc: 26, gora: '#2a9aea', dol: '#fdf1de', nasycenie: 1.12, ekspozycja: 1.1}

/** Pierwszy ekran: auto stoi na torach, szlabany z obu stron, a pociąg już widać */
export const hero: Budowa = function* (pion) {
  const d = yield* zbuduj()
  const klatka = (s: Stan): Klatka => {
    const lampy = d.ustaw(s, 'utkniety')
    const p = gladko(0, 1, s.p)
    const [od, dokad, cel, cel2, kat] = pion
      ? ([[-3.3, 1.45, 2.9], [-3.6, 4.6, 4.6], [0.47, 1.46, -0.38], [0.5, 0.3, -1], 46] as const)
      : ([[-2.95, 1.05, 4.15], [-3.2, 4.8, 6], [0.34, 1.62, -0.4], [0.9, 0.3, -1.6], 35] as const)
    return {
      ujecie: {
        oko: mysz(mixV(od, dokad, p), s, 0.22),
        cel: mixV(cel, cel2, p),
        kat: mix(kat, kat + 3, p),
        ostrosc: hypot(...mixV(od, dokad, p)),
        przed: 2.6,
        za: 13,
        rozmycie: 0.75,
        mgla: [20, 78],
        cien: [-1.5, 0, -1.5, 13]
      },
      nastroj: HERO,
      lampy
    }
  }
  return {scene: d.scene, rozbieg: 2.4, klatka} satisfies Scena
}

/** Ostatni ekran: noc, wieś świeci oknami, a szlaban idzie w górę razem z przewijaniem */
export const final: Budowa = function* (pion) {
  const d = yield* zbuduj()
  const swit: Nastroj = {
    ...mieszaj(NOC, ZLOTA, 0.4),
    azymut: 118,
    wysokosc: 16,
    slonce: '#ffb58e',
    moc: 2.6,
    niebo: '#a9b4ee',
    ziemia: '#9a86a8',
    tlo: 1.75,
    gora: '#3a5fc8',
    dol: '#ffc7a0',
    noc: 0.72,
    ekspozycja: 1.14
  }
  const klatka = (s: Stan): Klatka => {
    const lampy = d.ustaw(s, 'otwarty')
    const k = gladko(0.1, 0.8, s.p)
    return {
      ujecie: {
        oko: mysz(mixV(pion ? [0, 1.5, 6.2] : [0, 1.6, 7.2], pion ? [0, 1.25, 5.2] : [0, 1.42, 6.4], k), s, 0.16),
        cel: pion ? [0, 1.75, -2] : [0, 1.72, -2],
        kat: pion ? 44 : 34,
        ostrosc: 4.2,
        przed: 2,
        za: 16,
        rozmycie: 0.6,
        mgla: [18, 70],
        cien: [0, 0, -3, 12]
      },
      nastroj: swit,
      lampy
    }
  }
  return {scene: d.scene, rozbieg: 0.5, klatka} satisfies Scena
}
