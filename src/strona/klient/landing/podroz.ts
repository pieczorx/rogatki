import {Group, Mesh, Scene, Vector3} from 'three'
import {Batch} from '../../../client/render/batch.ts'
import {Actor, type Doing} from '../../../client/render/chars/actor.ts'
import {Cast} from '../../../client/render/chars/cast.ts'
import {Shape, WORLD} from '../../../client/render/kit.ts'
import type {Lamp} from '../../../client/render/lamps.ts'
import {buildingShape, propShape, treeShape} from '../../../client/render/models/index.ts'
import {type FloraKind, floraShape} from '../../../client/render/models/krainy.ts'
import {write} from '../../../client/render/models/napisy.ts'
import {weeds, WEEDS} from '../../../client/render/models/rails.ts'
import {BODIES, type BodyKind, ZOO} from '../../../client/render/models/zwierzeta.ts'
import {Puffs} from '../../../client/render/puffs.ts'
import {Sky} from '../../../client/render/sky.ts'
import {Fleet} from '../../../client/render/vehicles/fleet.ts'
import {Swarm} from '../../../client/render/weather.ts'
import {bryla, chmura, gladko, grunt, type Kolory, linia, los, max0, mix, Pociag, sklej, szum, tor, trasa} from './klocki.ts'
import {DZIEN, mieszaj, type Nastroj, NOC, RANEK} from './plan.ts'
import type {Budowa, Scena} from './rezyser.ts'

const {sin, cos, abs, max, min, PI, hypot, floor} = Math

/** Cztery krainy jedna za drugą; pociąg stoi na środku każdej, gdy na ekranie jest jej zdanie */
const DLUGOSC = 34
const ILE = 4
const kraina = (x: number, z: number): number => max(0, min(ILE - 1, floor(x / DLUGOSC + 0.5 + szum(x * 0.12, z * 0.12) * 0.12)))

const KOLORY: readonly Kolory[] = [
  {
    trawa: ['#8fbf5a', '#9cc765', '#86b653', '#a5cc72'],
    skala: ['#8d93a8', '#9aa0b4', '#80869c'],
    szczyt: ['#f7f4fb', '#ffffff', '#eee9f6'],
    progi: [7, 11]
  },
  {
    trawa: ['#d9b25a', '#e0bb66', '#cfa64f', '#e6c474'],
    skala: ['#c9713f', '#d58450', '#b96436'],
    szczyt: ['#d98f5c'],
    progi: [1.6, 9],
    season: 'czysty'
  },
  {
    trawa: ['#f0d9a0', '#f5e2b2', '#ebd193'],
    skala: ['#5fa04a', '#6cae54', '#549142'],
    szczyt: ['#7aa860'],
    progi: [0.55, 12],
    season: 'czysty'
  },
  {trawa: ['#eef4fb', '#e2ecf7', '#f8fbff'], skala: ['#c3d6ec', '#d4e3f4', '#b3c9e4'], szczyt: ['#ffffff'], progi: [5, 9], season: 'czysty'}
]
const MORZE: Kolory = {trawa: ['#2fa9b8', '#35b4c0', '#2b9eb0', '#44bfc6'], season: 'czysty'}
const PLYTKO: Kolory = {trawa: ['#7fd8cf', '#8cdfd4', '#74cfc8'], season: 'czysty'}

/** Zatoka zaczyna się za plażą i kończy, zanim zrobi się zimno */
const brzeg = (x: number): number => {
  const k = abs(x - DLUGOSC * 2) / (DLUGOSC * 0.56)
  return k > 1 ? -99 : -3.9 - k ** 4 * 14 + szum(x * 0.2, 3) * 0.7
}
const wysokosc = (x: number, z: number): number => {
  if (z < brzeg(x)) return -0.1
  const plasko = gladko(0.8, 4, abs(z))
  const k = kraina(x, z)
  const pagorek = [0.5, 0.12, 0.2, 0.55][k]! * (0.6 + szum(x * 0.14, z * 0.14))
  const daleko = max0(-z - 13)
  const gory = [0.34, 0, 0.16, 0.5][k]! * daleko * (0.55 + szum(x * 0.075, z * 0.07) * 1.5)
  // Na sawannie zamiast gór stoją stoły ze skały
  const stol = k === 1 && z < -15 && szum(x * 0.11 + 5, z * 0.09) > 0.16 ? 3.6 + floor(los(floor(x / 9), 2) * 3) * 1.3 : 0
  return max(-0.03, plasko * pagorek + max0(gory) + stol)
}

function zwierz(kind: BodyKind, glowa = 0): Shape {
  const b = BODIES[kind]
  const s = new Shape().add(ZOO[kind](), 0, 0, 0).add(ZOO[`${kind}Glowa`](), b.neck[0], b.neck[1], 0, glowa)
  for (const x of [1, -1]) for (const z of [1, -1]) s.add(ZOO[`${kind}Noga`](), b.long * 0.62 * x, b.legs, b.wide * 0.6 * z)
  return s
}

const LAS: readonly (readonly [FloraKind, number][])[] = [
  [
    ['kwitnaca', 1],
    ['kwitnaca', 1.15],
    ['kwitnaca', 0.85],
    ['klon', 0.95],
    ['bambus', 1],
    ['cyprysnik', 1]
  ],
  [
    ['akacja', 1],
    ['akacja', 1.2],
    ['baobab', 1],
    ['termitiera', 1],
    ['ostnica', 1],
    ['sloniowa', 1],
    ['glazCzerwony', 1]
  ],
  [
    ['palma', 1],
    ['palma', 1.25],
    ['bananowiec', 1],
    ['paproc', 1.1],
    ['monstera', 1.1],
    ['palma', 0.9]
  ],
  [
    ['swierkSnieg', 1],
    ['swierkSnieg', 1.25],
    ['swierkSnieg', 0.8],
    ['lodowaBryla', 1],
    ['zaspa', 1],
    ['lodowaIglica', 1]
  ]
]
const PRZOD: readonly (readonly FloraKind[])[] = [
  ['lawenda', 'krzakLawendy'],
  ['ostnica', 'krzakSuchy', 'pampas'],
  ['monstera', 'paproc'],
  ['zaspa', 'zaspa']
]

const PIASKOWA: Nastroj = {
  ...DZIEN,
  azymut: -56,
  wysokosc: 24,
  slonce: '#ffb35c',
  moc: 2.6,
  niebo: '#e9a35a',
  ziemia: '#b0713a',
  tlo: 1.7,
  gora: '#b0672c',
  dol: '#dc9a52',
  tarcza: '#ffd9a0',
  nasycenie: 1.05,
  ekspozycja: 1.02
}
const SNIEZYCA: Nastroj = {
  ...DZIEN,
  azymut: -50,
  wysokosc: 26,
  slonce: '#e8f0ff',
  moc: 1.9,
  niebo: '#dbe7fb',
  ziemia: '#b9c6dc',
  tlo: 2.1,
  gora: '#8fa9c9',
  dol: '#dbe6f2',
  tarcza: '#f4f8ff',
  nasycenie: 0.98,
  ekspozycja: 1.02,
  blask: 0.3
}
const SWITANIE: Nastroj = {...RANEK, azymut: -38, wysokosc: 26, gora: '#6aa6ea', dol: '#ffe4dc'}
const POLUDNIE: Nastroj = {...DZIEN, azymut: -30, wysokosc: 48, gora: '#3f9be6', dol: '#fdebc4', slonce: '#fff0cf'}
/** Nad morzem leje: granatowa chmura i stalowe światło */
const ULEWA: Nastroj = {
  ...DZIEN,
  azymut: -62,
  wysokosc: 34,
  slonce: '#dfe9ff',
  moc: 1.7,
  niebo: '#9fbbe6',
  ziemia: '#6d86a0',
  tlo: 1.8,
  gora: '#2f4778',
  dol: '#8fb0d0',
  nasycenie: 1.12,
  noc: 0.42,
  blask: 0.5
}
const NOCA: Nastroj = {...NOC, azymut: -30, wysokosc: 38, gora: '#0d1b55', dol: '#3a63b4', moc: 2, tlo: 1.9}
const PORY = [SWITANIE, mieszaj(POLUDNIE, PIASKOWA, 0.62), ULEWA, mieszaj(NOCA, SNIEZYCA, 0.16)] as const

/** Łamana od chmury do morza; świeci tyle, ile trwa mrugnięcie */
function piorun(seed: number): Shape {
  const s = new Shape().look({neon: 1, season: 'czysty'})
  const punkty: [number, number, number][] = [[0, 13, 0]]
  for (let i = 1; i <= 7; i++) punkty.push([(los(seed, i) - 0.5) * 2.6 + i * 0.3, 13 - i * 1.86, (los(seed, i, 2) - 0.5) * 1.5])
  s.tube(punkty, 0.075, '#ffffff', {sides: 3, r2: 0.03, caps: false})
  const [x, y, z] = punkty[3]!
  s.tube(
    [
      [x, y, z],
      [x - 1.3, y - 1.4, z],
      [x - 1.7, y - 3, z + 0.3],
      [x - 2.9, y - 4.1, z]
    ],
    0.04,
    '#ffffff',
    {sides: 3, r2: 0.015, caps: false}
  )
  return s
}

export const podroz: Budowa = function* (pion) {
  const scene = new Scene()
  new Sky(scene)
  const fleet = new Fleet(scene)
  const puffs = new Puffs(scene)
  const cast = new Cast(scene)
  const [lewy, prawy] = [-46, DLUGOSC * 3 + 52]

  // Grunt w kawałkach, żeby siatka była gęsta przy torze na całej trasie
  for (let k = 0; k < 7; k++) {
    const od = lewy + ((prawy - lewy) / 7) * k
    scene.add(
      bryla(
        grunt(
          wysokosc,
          [od, od + (prawy - lewy) / 7 + 0.9],
          [-46, 7],
          [od, 0],
          (x, z) => {
            const w = brzeg(x)
            return z < w - 1.6 ? MORZE : z < w ? PLYTKO : KOLORY[kraina(x, z)]!
          },
          0.85
        ),
        false
      )
    )
    yield
  }

  const things = new Batch()
  const line = linia(Array.from({length: 60}, (_, i) => [lewy + ((prawy - lewy) / 59) * i, 0] as const))
  tor(things, line)
  yield
  const put = (shape: Shape, x: number, z: number, turn = 0, scale = 1, y = wysokosc(x, z)): void => things.add(shape, x, y, z, turn, scale)

  for (let i = 0; i < 520; i++) {
    const x = lewy + los(i, 1) * (prawy - lewy)
    const z = -2 - los(i, 2) ** 1.5 * 30
    const k = kraina(x, z)
    if (z < brzeg(x) + 0.5 && brzeg(x) > -40) continue
    if (k === 1 && los(i, 5) < 0.45) continue
    // Miejsce na to, na co się patrzy
    if (z > -6 && abs(x - k * DLUGOSC - 0.5) < 5.5) continue
    const [rodzaj, skala] = LAS[k]![floor(los(i, 3) * LAS[k]!.length)]!
    put(floraShape(rodzaj, i), x, z, i, skala * (0.85 + los(i, 4) * 0.35))
    if (i % 70 === 0) yield
  }
  for (let i = 0; i < 260; i++) {
    const x = lewy + los(i, 11) * (prawy - lewy)
    const z = (i % 3 ? 1 : -1) * (0.85 + los(i, 12) * (i % 3 ? 2.1 : 3))
    const k = kraina(x, z)
    if (k === 3 && i % 2) continue
    if (k === 0 || i % 3 === 0) put(weeds(i % WEEDS), x, z, i, 0.9 + los(i, 13) * 0.7)
    else {
      const lista = PRZOD[k]!
      put(floraShape(lista[i % lista.length]!, i), x, z, i, 0.3 + los(i, 13) * 0.25)
    }
  }
  yield

  // --- Kwitnąca: brama, latarnie i żuraw, który widział już wszystko ---
  put(floraShape('torii', 1), -1.4, -2.7, 0.12, 1.25)
  for (const [x, z] of [
    [-3.6, -1.5],
    [1.0, -1.7]
  ] as const)
    put(floraShape('lampionKamienny', 1), x, z)
  put(floraShape('kwitnaca', 3), 3.4, -2.5, 1, 1.35)
  put(floraShape('kwitnaca', 5), -5.6, -2.9, 2, 1.3)
  put(floraShape('kwitnaca', 8), 6.6, -3.6, 4, 1.45)
  put(buildingShape('pagodowiec', 1), -9.5, -12, 0.3, 0.62)
  put(ZOO.zuraw(), -0.2, 1.25, 0.5)
  put(ZOO.zuraw(), 0.35, 1.6, 2.5)
  put(zwierz('sika', 0.5), 1.35, 1.35, 0.5)

  // --- Sawanna: żyrafa zagląda do wagonów, lew ma wolne ---
  const S = DLUGOSC
  put(zwierz('zyrafa', -0.5), S - 2.4, -1.5, -0.7)
  put(zwierz('slon', 0.3), S + 5, -2.6, 2.7)
  put(zwierz('zebra'), S + 6.4, -1.9, 2.9)
  put(zwierz('zebra', 0.6), S + 7.4, -2.7, 2.5)
  put(zwierz('antylopa'), S - 6.5, -2.4, 0.4)
  put(floraShape('akacja', 2), S + 0.8, -4.1, 0, 1.45)
  put(floraShape('baobab', 2), S - 5.8, -6.2, 0, 1.3)
  put(ZOO.strus(), S - 1.5, 1.5, 0.3)
  put(zwierz('lew'), S + 0.1, 1.5, 0.35, 1.05)
  const znak = new Shape()
  znak.box(0, 0, 0, 0.035, 0.42, 0.035, '#8a5f35').bevel(0, 0.26, 0.02, 0.5, 0.24, 0.03, '#ffc83d', {r: 0.01, bottom: true})
  write(znak, 0, 0, 0.41, 0.037, 'NIE BUDZIĆ', 0.07, '#1b2338', {bold: 1.3, fit: 0.44})
  write(znak, 0, 0, 0.32, 0.037, 'LEW NA L4', 0.05, '#b13425', {bold: 1.2, fit: 0.4})
  put(znak, S + 0.95, 1.35, 0.15, 1.15)

  // --- Tropiki: plaża, parawan i flaming na jednej nodze ---
  const T = DLUGOSC * 2
  put(floraShape('palma', 1), T - 3.6, -2.1, 0, 1.4)
  put(floraShape('palma', 4), T - 4.6, -2.8, 2, 1.15)
  put(floraShape('palma', 2), T + 5.4, -2.3, 1, 1.35)
  put(propShape('parawan', 0), T + 0.7, -2.5, 0.2)
  put(propShape('parawan', 1), T + 2.9, -2.8, -0.3)
  put(floraShape('lezak', 0), T - 0.9, 1.75, 0.35, 1.1)
  for (const [x, z, r] of [
    [-1.9, -4.6, 0.4],
    [-0.9, -5.0, 2.4],
    [0.2, -4.7, 1.2],
    [-2.8, -5.3, 0.1]
  ] as const)
    put(ZOO.flaming(), T + x, z, r, 1.15, -0.1)
  put(ZOO.krab(), T + 0.75, 1.7, 0.5, 1.5)
  put(ZOO.zolw(), T + 1.5, 1.3, 0.4, 1.25)
  for (const [x, z, r] of [
    [7, -21, 3.4],
    [-13, -25, 4.2],
    [18, -30, 5]
  ] as const) {
    const wyspa = new Shape()
      .look({season: 'czysty'})
      .ico(0, -0.5, 0, r, ['#5fa04a', '#6cae54', '#549142', '#87b86a'], {squash: 0.5, jag: 0.24, seed: x})
    put(wyspa, T + x, z, 0, 1, 0)
    for (let i = 0; i < 4; i++) put(floraShape('palma', i), T + x + (los(i, x) - 0.5) * r, z + r * 0.4, i, 1.3, r * 0.36)
  }

  // --- Lód: pingwiny czekają na przystanku na żądanie ---
  const L = DLUGOSC * 3
  put(floraShape('iglo', 1), L - 3.9, -2.5, 0.4, 1.3)
  put(floraShape('balwan', 1), L - 2.6, 1.3, 0.3, 1.1)
  put(zwierz('niedzwiedzPolarny', 0.4), L + 5.6, -2.3, 2.6)
  put(ZOO.foka(), L - 5.8, -1.4, 0.4)
  const przystanek = new Shape().look({season: 'czysty'})
  for (const x of [-0.5, 0.5]) przystanek.box(x, 0, 0, 0.045, 0.62, 0.045, '#1d3560')
  przystanek.bevel(0, 0.42, 0.02, 1.2, 0.25, 0.035, '#ffc83d', {r: 0.012, bottom: true})
  write(przystanek, 0, 0, 0.565, 0.04, 'PRZYSTANEK', 0.085, '#1b2338', {bold: 1.3, fit: 1.05})
  write(przystanek, 0, 0, 0.47, 0.04, 'NA ŻĄDANIE. CHYBA.', 0.05, '#b13425', {bold: 1.2, fit: 1})
  put(przystanek, L - 1.15, 1.28, 0.08)
  yield

  // Ta sama krowa w każdej krainie; nikt nie pytał, jak
  put(propShape('krowa', 1), 2.75, 1.55, 2.7)
  put(propShape('krowa', 1), S + 2.6, 1.5, 0.35)
  put(propShape('krowa', 1), T + 2.65, 1.45, 2.7)
  put(propShape('krowa', 1), L + 2.3, 1.45, 2.8)
  put(treeShape('swierk', 1), -20, -4)
  yield
  sklej(scene, things)
  yield

  const pingwiny = [0, 1, 2, 3, 4].map(i => {
    const m = bryla(ZOO.pingwin())
    m.position.set(L - 0.25 + i * 0.3 + (i > 3 ? 0.4 : 0), 0, 1.3 + (i % 2) * 0.09)
    m.rotation.y = i > 3 ? -0.4 : PI + 0.25 + (i - 2) * 0.12
    m.scale.setScalar(1.2)
    scene.add(m)
    return m
  })
  const ptaki = (
    [
      ['mewa', T + 2],
      ['mewa', T - 3],
      ['ara', T + 6],
      ['sep', S + 1]
    ] as const
  ).map(([kto, x], i) => {
    const g = new Group()
    const lewe = bryla(ZOO[`${kto}Lewe`]())
    const prawe = bryla(ZOO[`${kto}Prawe`]())
    lewe.position.set(0.01, 0.01, -0.03)
    prawe.position.set(0.01, 0.01, 0.03)
    g.add(bryla(ZOO[kto]()), lewe, prawe)
    g.scale.setScalar(kto === 'sep' ? 1.5 : 1.25)
    scene.add(g)
    return {g, lewe, prawe, x, i}
  })
  const chmury = Array.from({length: 22}, (_, i) => {
    const m = new Mesh(chmura(i + 40).build(), WORLD)
    m.position.set(lewy + i * 8.4, 9 + (i % 4) * 2, -30 - (i % 3) * 5)
    m.scale.setScalar(1.4 + (i % 4) * 0.55)
    scene.add(m)
    return m
  })
  yield

  const plazowicz = new Actor({animal: 'dzik', fur: 0, hat: 'slomkowy', glasses: 'sloneczne', outfit: 'brak'}, 5)
  const lezy: Doing = {x: T - 0.35, y: wysokosc(T, 1.6), z: 1.55, yaw: 0.35, speed: 0, wait: 'kawa'}
  const sprzata: Doing = {x: -1.5, y: wysokosc(-1.5, 1.4), z: 1.4, yaw: 0.4, speed: 0, wait: 'zegarek'}
  const sprzatacz = new Actor({animal: 'borsuk', fur: 0, hat: 'brak', glasses: 'brak', outfit: 'peleryna'}, 8)
  const pociag = new Pociag(['pm36', 'wagon-ryflak', 'wagon-ci28', 'wagon-ryflak'], 7)
  yield
  const szlak = trasa(line, -lewy)
  let poprzednio = -1

  const pioruny = [0, 1, 2].map(i => {
    const m = bryla(piorun(i + 3), false)
    m.position.set(T + [5.5, -4.5, 9][i]!, -0.2, [-22, -26, -30][i]!)
    m.visible = false
    scene.add(m)
    return m
  })
  const roje: Partial<Record<'kwiecie' | 'piach' | 'tuman' | 'krople' | 'plusk' | 'platki', Swarm>> = {}
  const srodek = new Vector3()
  /** Pogoda jedzie razem z pociągiem i zmienia się na granicy krainy */
  function pogoda(x: number, dt: number, sila: readonly number[]): void {
    const pada = (
      kind: keyof typeof roje,
      ile: number,
      box: readonly [number, number, number],
      ruch: readonly [number, number, number],
      rozmiar: number,
      dlugo?: number
    ): void => {
      if (ile < 0.01 && !roje[kind]) return
      ;(roje[kind] ??= new Swarm(scene, kind, !pion)).update(dt || 9, ile, srodek, box, ...ruch, rozmiar, dlugo)
    }
    srodek.set(x, 3.2, -1.5)
    pada('kwiecie', sila[0]! * 0.8, [20, 7, 15], [0.9, -0.5, 0.4], 1)
    pada('piach', sila[1]! * 0.75, [24, 8, 16], [-10, -0.4, 1.5], 1.5, 1.1)
    pada('tuman', sila[1]! * 0.4, [26, 8, 18], [-4.4, 0, 0.6], 0.8)
    pada('krople', sila[2]! * 0.9, [22, 8, 16], [-2.6, -14, 0.8], 1, 0.6)
    pada('platki', sila[3]! * 0.95, [22, 8, 16], [-2.8, -1.7, 0.8], 0.95)
    srodek.y = 0.06
    pada('plusk', sila[2]! * 0.8, [20, 1, 12], [0, 0, 0], 1)
  }

  const klatka: Scena['klatka'] = s => {
    const {t, dt, p} = s
    const lampy: Lamp[] = []
    const x = (p * ILE - 0.5) * DLUGOSC
    if (poprzednio < 0) poprzednio = x
    const predkosc = dt ? max(-12, min(12, (x - poprzednio) / dt)) : 0
    poprzednio = x

    fleet.begin()
    pociag.rysuj(fleet, szlak, x + 2.6, {czas: t})
    if (dt) pociag.dymi(puffs, dt, predkosc, abs(predkosc) > 0.6 ? 0.07 : 0.16)
    fleet.end()
    puffs.update(dt)

    pingwiny.forEach((m, i) => {
      m.rotation.z = sin(t * 2.4 + i * 1.7) * 0.05
      m.position.y = wysokosc(L, 1.3) + max(0, sin(t * 3.1 + i * 2.2)) ** 6 * 0.06
    })
    for (const {g, lewe, prawe, x: srodek, i} of ptaki) {
      const a = t * (0.3 + i * 0.05) + i * 2
      g.position.set(srodek + cos(a) * 2.6, 2.3 + i * 0.25 + sin(t * 0.7 + i) * 0.2, -2.6 + sin(a) * 1.3)
      g.rotation.y = -a - PI / 2
      const macha = sin(t * (i === 3 ? 3 : 9) + i) * 0.55
      lewe.rotation.x = macha
      prawe.rotation.x = -macha
    }
    chmury.forEach((m, i) => (m.position.x = lewy + i * 8.4 + sin(t * 0.02 + i) * 3))
    cast.begin()
    for (const [a, d] of [
      [plazowicz, lezy],
      [sprzatacz, sprzata]
    ] as const) {
      a.update(dt, d)
      a.draw(cast, d)
    }
    cast.end(dt)

    const poz = max(0, min(ILE - 1.001, p * ILE - 0.5))
    const nr = floor(poz)
    let nastroj = mieszaj(PORY[nr]!, PORY[nr + 1]!, gladko(0.3, 0.75, poz - nr))
    const sila = PORY.map((_, i) => 1 - gladko(0.32, 0.66, abs(poz - i)))
    pogoda(x, dt, sila)
    // Błyska podwójnie i za każdym razem gdzie indziej
    const f = (t + 1.2) % 5.3
    const blysk = sila[2]! > 0.6 && dt ? max(1 - f / 0.12, f > 0.2 ? 1 - (f - 0.2) / 0.3 : 0, 0) : 0
    pioruny.forEach((m, i) => (m.visible = blysk > 0.05 && floor((t + 1.2) / 5.3) % 3 === i))
    if (blysk) nastroj = {...nastroj, ekspozycja: nastroj.ekspozycja * (1 + blysk * 0.55)}
    if (nastroj.noc > 0.3) {
      lampy.push(
        pociag.reflektor(),
        {x: L - 0.4, z: 1.7, r: 2.2, color: '#ffd590', power: 1.5},
        {x: L - 3.9, z: -1.6, r: 2.2, color: '#ffb760', power: 1.6}
      )
      for (let i = 0; i < 4; i++) lampy.push({x: x + 1.6 - i * 1.7, z: 0.9, r: 1.6, color: '#ffce86', power: 1})
    }
    const [odX, wys, dal, celX, celY] = pion ? [1.2, 1.6, 9.4, 0.4, 2.05] : [2.7, 1.32, 7.4, -0.55, 1.42]
    return {
      ujecie: {
        oko: [x + odX + s.mx * 0.4, wys - s.my * 0.15, dal],
        cel: [x + celX, celY, 0],
        kat: pion ? 40 : 34,
        ostrosc: hypot(odX - celX, dal) - 0.4,
        przed: 4.4,
        za: 17,
        rozmycie: 0.7,
        mgla: [mix(15, 7, max(sila[1]! * 0.8, sila[3]!)), 64 - sila[1]! * 26 - sila[2]! * 14 - sila[3]! * 20],
        cien: [x, 0, -1.5, 11]
      },
      nastroj,
      lampy,
      aura: {
        mokro: sila[2]!,
        snieg: sila[3]! * 0.5,
        wiatr: [-0.9, 0.3, 0.25 + max(sila[1]!, sila[3]!) * 0.6 + sila[2]! * 0.35]
      }
    }
  }
  return {scene, rozbieg: 2.2, klatka}
}
