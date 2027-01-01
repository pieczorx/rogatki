import {Group, type Mesh, Scene} from 'three'
import {autoModel, wheelModel, wheelSpots} from '../../../client/render/auta/index.ts'
import {Batch} from '../../../client/render/batch.ts'
import {Actor, type Doing} from '../../../client/render/chars/actor.ts'
import {Cast} from '../../../client/render/chars/cast.ts'
import {Shape} from '../../../client/render/kit.ts'
import type {Lamp} from '../../../client/render/lamps.ts'
import {tadz} from '../../../client/render/models/budynki/cudaswiata/azja.ts'
import {burdzHalina} from '../../../client/render/models/budynki/cudaswiata/bliskiwschod.ts'
import {empir} from '../../../client/render/models/budynki/cudaswiata/wieze.ts'
import {kosmodrom} from '../../../client/render/models/budynki/uslugi/technika.ts'
import {dom, sklepik} from '../../../client/render/models/homes.ts'
import {partsOf} from '../../../client/render/models/miasto/klocki.ts'
import {kosciol} from '../../../client/render/models/miasto/urzedy.ts'
import {write} from '../../../client/render/models/napisy.ts'
import {type TreeKind, treeShape} from '../../../client/render/models/nature.ts'
import {propShape} from '../../../client/render/models/props.ts'
import {weeds, WEEDS} from '../../../client/render/models/rails.ts'
import {
  barrierArm,
  BARRIER_HEIGHT,
  BARRIERS,
  bell,
  BELLS,
  CROSSING_LIGHTS,
  crossingHut,
  crossingShape
} from '../../../client/render/models/track.ts'
import {Sky} from '../../../client/render/sky.ts'
import {czysc, Lodz} from '../../../client/render/statki/lodz.ts'
import {WOJENNE} from '../../../client/render/statki/wojenny.ts'
import {RAIL_LEVEL} from '../../../client/render/tracks.ts'
import {Fleet} from '../../../client/render/vehicles/fleet.ts'
import {BABCIA, Kierowca, KONDUKTOR, WUJEK, ZENEK} from '../landing/kierowca.ts'
import {bryla, chmura, droga, gladko, grunt, LAKA, linia, los, mix, Pociag, sklej, szum, tor, type Trasa} from '../landing/klocki.ts'
import {type Nastroj, NOC} from '../landing/plan.ts'
import type {Budowa, Klatka, Stan} from '../landing/rezyser.ts'
import {KROKOW, type Okaz, OKAZY} from './okazy.ts'

const {sin, cos, abs, max, min, PI, floor, round} = Math

// --- Skład ---

/** Wysokość podłogi wagonu i przerwa między wagonami */
const PODLOGA = RAIL_LEVEL + 0.25
const SPRZEG = 0.16
/** Za ostatnim wagonem jest pusty tor: wtedy szlaban idzie w górę */
const PRZERWA = 11

/** Środek każdego okazu, licząc od czoła lokomotywy */
const SRODKI = (() => {
  let s = 0
  return OKAZY.map(o => {
    const srodek = s + o.wagon / 2
    s += o.wagon + SPRZEG
    return srodek
  })
})()
const DLUGOSC = SRODKI.at(-1)! + OKAZY.at(-1)!.wagon / 2
const PETLA = DLUGOSC + PRZERWA
/** Okaz staje trochę przed przejazdem, żeby słupek sygnalizacji go nie zasłaniał */
const OBOK = 1.7
/** Gdzie ma stać skład w każdym kroku od pierwszego okazu po podniesiony szlaban */
const POSTOJE = [...SRODKI.map(s => s + OBOK), DLUGOSC + PRZERWA * 0.42]
/** Od tego miejsca rusza powitanie: z tyłu jedzie najwyższe, co jest w grze */
const NA_START = SRODKI[5]! - 0.85
const TEMPO = 0.22

const NAPISY: Partial<Record<(typeof OKAZY)[number]['id'], string>> = {
  bugatka: 'NIE RYSOWAĆ',
  tadz: 'OSTROŻNIE, MARMUR',
  lotniskowiec: 'POŁAWIACZ PODKŁADÓW',
  empir: 'MAŁPY NIE KARMIĆ',
  kosmodrom: 'GÓRĄ DO GÓRY',
  'burdz-halina': 'ŁADUNEK PONAD NORMĘ'
}

/** Platforma: deski, czarno-żółte krawędzie i napis po tej stronie, której nie zasłania ładunek */
function platforma(dlugosc: number, napis: string, gdzie: -1 | 1): Shape {
  const s = new Shape().look({season: 'czysty', gloss: 0.25})
  const [d, w] = [dlugosc, 0.66]
  s.bevel(0, -0.085, 0, d, 0.085, w, '#2f5190', {r: 0.014, top: '#253f72', bottom: true})
  s.look({season: 'czysty', gloss: 0})
  const desek = round(d / 0.13)
  for (let i = 0; i < desek; i++) {
    const x = -d / 2 + 0.05 + ((d - 0.1) * (i + 0.5)) / desek
    s.box(x, 0, 0, (d - 0.1) / desek - 0.012, 0.016, w - 0.06, ['#b98a58', '#ad7f50', '#c39463'][i % 3]!)
  }
  for (const k of [-1, 1]) {
    // Skos w żółte i czarne pasy po obu bokach
    const n = round(d / 0.16)
    const z = k * (w / 2 + 0.002)
    for (let i = 0; i < n; i++) {
      const [a, b] = [-d / 2 + (d * i) / n, -d / 2 + (d * (i + 1)) / n]
      const kolor = i % 2 ? '#22252f' : '#ffc83d'
      const [p, q] = k > 0 ? [a, b] : [b, a]
      s.quad([p, -0.082, z], [q, -0.082, z], [q, -0.05, z], [p, -0.05, z], kolor)
    }
    s.box((k * d) / 2, -0.06, 0, 0.05, 0.05, w * 0.8, '#1b2338')
    for (const b of [-0.2, 0.2]) s.barrel(k * (d / 2 + 0.05), -0.035, b, 0.03, 0.06, '#8d949f', {along: 'x', sides: 7})
  }
  s.as({season: 'czysty', neon: 0.15}, q =>
    write(q, 0, gdzie * d * 0.26, -0.022, w / 2 + 0.003, napis, 0.042, '#fbf8ee', {fit: d * 0.44, bold: 1.3})
  )
  // Rama i wózki
  s.box(0, -0.13, 0, d * 0.5, 0.05, 0.16, '#1b2338')
  for (const k of [-1, 1]) s.box(k * (d / 2 - 0.42), -0.15, 0, 0.46, 0.07, 0.36, '#22283a')
  return s.look()
}
function kola(): Shape {
  const s = new Shape().look({season: 'czysty', gloss: 0.5})
  s.barrel(0, 0, 0, 0.018, 0.4, '#5a5f6c', {along: 'z', sides: 6})
  for (const k of [-1, 1]) {
    s.barrel(0, 0, k * 0.17, 0.082, 0.04, '#4a4f5c', {along: 'z', sides: 10, cap: '#7b8190'})
    s.box(0, -0.06, k * 0.193, 0.022, 0.12, 0.004, '#c9ced6')
  }
  return s.look()
}
/** Obrotnica pod okazem, z krawędzią w szlabany */
function obrotnica(r: number): Shape {
  const s = new Shape().look({season: 'czysty'})
  s.cylinder(0, 0.016, 0, r, 0.045, '#f7f5ee', {sides: 36, top: '#fbf6ea'})
  for (let i = 0; i < 36; i += 2) {
    const [a, b] = [(i / 36) * PI * 2, ((i + 1) / 36) * PI * 2]
    const p = (k: number, y: number): [number, number, number] => [cos(k) * r * 1.003, y, -sin(k) * r * 1.003]
    s.quad(p(a, 0.016), p(b, 0.016), p(b, 0.061), p(a, 0.061), '#d8322a')
  }
  return s.look()
}

/** Jak nisko sięga bryła: statek ma linię wody na zerze, więc musi stanąć na kilu */
const spod = (s: Shape): number => {
  let y = 0
  for (let i = 1; i < s.position.length; i += 3) y = min(y, s.position[i]!)
  return y
}
const zCzesciami = (still: Shape): Shape => {
  const s = new Shape().add(still)
  for (const p of partsOf(still)) s.add(p.shape, p.x, p.y, p.z, p.turn)
  return s
}
function lotniskowiec(kolor: string): Shape {
  const projekt = WOJENNE.lotniskowiec!
  const a = new Lodz(projekt.k, kolor, false)
  projekt.rys(a)
  czysc(a.s)
  const s = new Shape().add(a.s)
  for (const p of a.parts) if (p.shape) s.add(p.shape, p.x, p.y, p.z, p.turn)
  return s
}
function auto(id: string, kolor: string): Shape {
  const s = new Shape().add(autoModel(id, kolor, false))
  for (const w of wheelSpots(id)) s.add(wheelModel(id), w.x, w.y, w.z, w.z < 0 ? PI : 0)
  return s
}
const BRYLY: Record<Exclude<(typeof OKAZY)[number]['id'], 'halny'>, (o: Okaz) => Shape> = {
  bugatka: o => auto(o.id, o.kolor!),
  tadz: () => zCzesciami(tadz(1)),
  lotniskowiec: o => lotniskowiec(o.kolor!),
  empir: () => zCzesciami(empir(1)),
  kosmodrom: () => zCzesciami(kosmodrom(1)),
  'burdz-halina': () => zCzesciami(burdzHalina(1))
}

// --- Okolica ---

const ULICA = 0.5
const POSTOJ_AUTA = 1.95
/** Rogatki dla ładunku ponad normę: o ile większe i o ile dalej od toru */
const WIEKSZE = 1.5
const ODSUNIETE = 0.62

const wysokosc = (x: number, z: number): number => {
  const plasko = min(gladko(0.9, 6, abs(z)), gladko(0.7, 5, abs(x)))
  const pagorek = plasko * (0.3 + szum(x * 0.1, z * 0.1) * 0.9) * (z > 0 ? 0.4 : 1)
  const gory = max(0, -z - 24) * 0.32 * (0.7 + szum(x * 0.05 + 2, z * 0.05) * 1.3)
  return max(-0.03, pagorek) + max(0, gory)
}

/** Słońce już zaszło, a nikt jeszcze nie poszedł spać: widać i kolory, i światła w oknach */
const ZMIERZCH: Nastroj = {
  ...NOC,
  azymut: 34,
  wysokosc: 38,
  slonce: '#b9b4ff',
  moc: 1.9,
  niebo: '#8d96ea',
  ziemia: '#8a6590',
  tlo: 1.75,
  gora: '#1b3aa6',
  dol: '#ffab86',
  noc: 0.9,
  ekspozycja: 1.16,
  nasycenie: 1.1,
  winieta: 0.2,
  blask: 0.6
}

const GAPIE = [
  {look: KONDUKTOR, x: -0.95, z: 2.05, yaw: PI + 0.35, gest: 'salutuje'},
  {look: BABCIA, x: 1.25, z: 1.75, yaw: PI + 0.4, gest: 'kibicuje'},
  {look: WUJEK, x: 1.6, z: 1.55, yaw: PI + 0.5, gest: 'macha'}
] as const

/** Specjalny skład z okazami przejeżdża za zamkniętym szlabanem. Przewijanie zatrzymuje go przy każdym wagonie. */
export const sklad: Budowa = function* (pion) {
  const scene = new Scene()
  new Sky(scene)
  const fleet = new Fleet(scene)
  const cast = new Cast(scene)

  scene.add(
    bryla(
      grunt(wysokosc, [-60, 60], [-66, 9], [0, 0], () => ({
        ...LAKA,
        skala: ['#5d5794', '#675f9e', '#544f8a'],
        szczyt: ['#8f7fb8', '#9a88c0'],
        progi: [2.6, 9]
      })),
      false
    )
  )
  yield

  const things = new Batch()
  tor(
    things,
    linia([
      [-60, 0],
      [-8, 0],
      [8, 0],
      [60, 0]
    ])
  )
  yield
  const ulica = new Shape()
  droga(ulica, 'z', 0, -40, -0.44, {pol: ULICA})
  droga(ulica, 'z', 0, 0.44, 9, {pol: ULICA})
  for (const [z, w] of [
    [0, 0.24],
    [-0.3, 0.22],
    [0.3, 0.22]
  ] as const)
    ulica.box(0, 0.03, z, ULICA * 2 + 0.06, 0.078, w, '#85878f', {top: '#9a9ca5'})
  scene.add(bryla(ulica, false))
  // Okazy wystają poza wagon, więc rogatki stoją dalej od toru niż zwykle i są większe
  for (const [z, obrot] of [
    [ODSUNIETE, 0],
    [-ODSUNIETE, PI]
  ] as const)
    things.add(crossingShape('A', false, false, true, 1), 0, 0, z, obrot, WIEKSZE)
  things.add(crossingHut(1), -2.3, 0, -1.9)

  const put = (shape: Shape, x: number, z: number, turn = 0, scale = 1): void => things.add(shape, x, wysokosc(x, z), z, turn, scale)
  for (let i = 0; i < 20; i++) {
    const strona = i % 2 ? 1 : -1
    const z = -3.4 - floor(i / 2) * 1.35 - (i % 2) * 0.3
    put(i % 7 === 3 ? sklepik(i) : dom(i * 7 + 2), strona * (1.32 + los(i, 4) * 0.3), z, strona > 0 ? -PI / 2 : PI / 2)
  }
  put(kosciol(3), 4.1, -11.5, -0.5)
  for (let i = 0; i < 9; i++) put(dom(i * 5 + 1), -12 + i * 3 + los(i, 8) * 1.4, -7.5 - los(i, 9) * 6, los(i, 10) * 6)
  yield
  const drzewa: TreeKind[] = ['lipa', 'dab', 'brzoza', 'jablon', 'topola', 'swierk']
  for (let i = 0; i < (pion ? 170 : 260); i++) {
    const x = (los(i, 71) - 0.5) * 56
    const z = -3.2 - los(i, 72) ** 0.8 * 34
    if (abs(x) < 2.3 && z > -17) continue
    if (z > -13 && szum(x * 0.2, z * 0.2) < 0.04) continue
    put(treeShape(z > -20 ? drzewa[floor(los(i, 73) * drzewa.length)]! : 'swierk', i), x, z, los(i, 74) * 6, 0.8 + los(i, 75) * 0.45)
    if (i % 60 === 0) yield
  }
  for (const x of [-9, -5.5, -2.4, 2.4, 5.5, 9]) put(propShape('latarnia', 1), x, -0.95)
  for (let i = 0; i < 70; i++) {
    const x = (i % 2 ? 1 : -1) * (0.75 + los(i, 31) * 7)
    const z = (i % 3 ? 0.75 : -1.1) + (i % 3 ? los(i, 32) * 1.6 : -los(i, 32) * 1.2)
    put(weeds(i % WEEDS), x, z, i, 1 + los(i, 34) * 0.9)
  }
  yield
  sklej(scene, things)
  yield

  // --- Przejazd ---

  const ramiona = BARRIERS.A.map(b => {
    const ramie = bryla(barrierArm(b.length))
    ramie.position.set(b.x * WIEKSZE, BARRIER_HEIGHT * WIEKSZE, b.z * WIEKSZE + Math.sign(b.z) * ODSUNIETE)
    ramie.scale.setScalar(WIEKSZE)
    scene.add(ramie)
    return {ramie, kat: b.turn}
  })
  const odsun = (x: number, y: number, z: number): [number, number, number] => [
    x * WIEKSZE,
    y * WIEKSZE,
    z * WIEKSZE + Math.sign(z) * ODSUNIETE
  ]
  const lampy = [0, 1].map(faza => {
    const s = new Shape().look({neon: 1, season: 'czysty'})
    CROSSING_LIGHTS.A.forEach((l, i) => {
      const [x, y, z] = odsun(...l)
      if (i % 2 === faza) s.barrel(x, y, z + Math.sign(z) * 0.004, 0.075, 0.03, '#ff4030', {along: 'z', sides: 9, cap: '#ff5a48'})
    })
    const m = bryla(s, false)
    scene.add(m)
    return m
  })
  const dzwony = BELLS.A.map(b => {
    const m = bryla(bell())
    m.position.set(...odsun(...b))
    m.scale.setScalar(WIEKSZE)
    scene.add(m)
    return m
  })
  const maluch = new Kierowca(scene, 'maluch', '#d8322a', ZENEK)
  yield

  // --- Wagony ---

  const lokomotywa = new Pociag([OKAZY[0].id], 7)
  const ksztaltKola = kola().build()
  interface Wagon {
    grupa: Group
    okaz: Group | null
    kola: Mesh[]
    obrot: number
  }
  const wagony: Wagon[] = []
  for (const o of OKAZY) {
    const grupa = new Group()
    scene.add(grupa)
    const wagon: Wagon = {grupa, okaz: null, kola: [], obrot: 0}
    wagony.push(wagon)
    if (o.id === 'halny') continue
    grupa.add(bryla(platforma(o.wagon, NAPISY[o.id]!, o.id === 'lotniskowiec' ? 1 : -1)))
    for (const k of [-1, 1])
      for (const a of [-0.14, 0.14]) {
        const m = bryla(new Shape())
        m.geometry = ksztaltKola
        m.position.set(k * (o.wagon / 2 - 0.42) + a, 0.082 - 0.25, 0)
        grupa.add(m)
        wagon.kola.push(m)
      }
    wagon.okaz = new Group()
    const ksztalt = BRYLY[o.id](o)
    const model = bryla(ksztalt)
    model.scale.setScalar(o.skala)
    model.position.y = 0.061 - spod(ksztalt) * o.skala
    wagon.okaz.add(bryla(obrotnica(0.33)), model)
    grupa.add(wagon.okaz)
    yield
  }

  const chmury = Array.from({length: 9}, (_, i) => {
    const m = bryla(chmura(i + 3, 0.02, ['#c99ab8', '#d9a8b8', '#b98fc0']), false)
    m.position.set(i * 9 - 38, 9 + (i % 4) * 2.3, -36 - (i % 3) * 6)
    m.scale.set(2.4 + (i % 4) * 0.7, 0.9, 1.4)
    scene.add(m)
    return m
  })
  const ludzie = GAPIE.map((g, i) => {
    const actor = new Actor(g.look, i * 13 + 5)
    actor.yaw = g.yaw
    actor.jump(3 + i * 1.7)
    const doing: Doing = {x: g.x, y: 0.02, z: g.z, yaw: g.yaw, speed: 0}
    return {actor, doing, gest: g.gest}
  })
  let jechal = NA_START
  let droga1 = NA_START
  let otwarte = 0
  let autoZ = POSTOJ_AUTA

  /** Miejsce składu dla tego przewinięcia: na powitaniu sam się toczy, a potem staje przy kolejnych wagonach */
  function miejsce(u: number, dt: number): number {
    if (u < 0.72) jechal += TEMPO * dt * (1 - gladko(0.35, 0.72, u))
    const runda = Math.ceil((jechal - POSTOJE[0]!) / PETLA) * PETLA
    let cel = jechal
    POSTOJE.forEach((postoj, i) => (cel = mix(cel, runda + postoj, gladko(i + 0.72, i + 1.28, u))))
    return cel
  }

  function ustaw(s: Stan): {swiatla: Lamp[]; u: number} {
    const {t, dt} = s
    const swiatla: Lamp[] = []
    const u = s.p * KROKOW
    const cel = miejsce(u, dt)
    const przed = droga1
    droga1 = dt ? droga1 + (cel - droga1) * (1 - Math.exp(-dt * 7)) : cel
    const predkosc = dt ? (droga1 - przed) / dt : TEMPO

    // Każdy wagon krąży po tej samej pętli, więc skład nigdy się nie kończy
    const gdzie = (c: number): number => ((((c - droga1 + PETLA / 2) % PETLA) + PETLA) % PETLA) - PETLA / 2
    const nr = max(0, min(OKAZY.length, round(u - 0.5)))
    let najblizej = Infinity
    fleet.begin()
    wagony.forEach((w, i) => {
      const o: Okaz = OKAZY[i]!
      const x = gdzie(SRODKI[i]!)
      najblizej = min(najblizej, max(0, abs(x) - o.wagon / 2))
      w.grupa.visible = abs(x) < 19
      w.grupa.position.set(x, PODLOGA + sin(droga1 * 5 + i * 2) * 0.004 * min(1, abs(predkosc) * 2), 0)
      if (!w.okaz) {
        const szlak: Trasa = d => ({x: -d, y: 0, z: 0, kat: PI})
        lokomotywa.rysuj(fleet, szlak, -(x - o.wagon / 2), {czas: t, pelny: 0.7})
      } else {
        const mojObrot = i + 1 === nr ? s.obrot : 0
        w.obrot += (mojObrot - w.obrot) * (dt ? 1 - Math.exp(-dt * 8) : 1)
        w.okaz.rotation.y = ((((pion && o.katPion) || o.kat) + w.obrot * -1.4 + sin(t * 0.32 + i * 1.7) * 7) * PI) / 180
        for (const k of w.kola) k.rotation.z = droga1 / 0.082
      }
      if (abs(x) < 9) {
        swiatla.push({x: x - o.wagon * 0.32, z: 0.95, y: 0.7, r: 2.5, color: '#ffd9a0', power: 1.25})
        swiatla.push({x: x + o.wagon * 0.32, z: 0.95, y: 0.7, r: 2.5, color: '#ffd9a0', power: 1.25})
      }
    })
    fleet.end()

    // --- Szlaban: w górę idzie dopiero za ostatnim wagonem ---
    const wolne = najblizej > 2.2 && abs(predkosc) < 9
    otwarte += ((wolne ? 1 : 0) - otwarte) * (dt ? 1 - Math.exp(-dt * (wolne ? 2.2 : 5)) : 1)
    ramiona.forEach(({ramie, kat}, i) => ramie.rotation.set(0, kat, otwarte * 1.42 + (otwarte < 0.02 ? sin(t * 11 + i) * 0.004 : 0), 'YZX'))
    const miga = floor(t * 2.1) & 1
    lampy.forEach((m, i) => (m.visible = !wolne && miga === i))
    dzwony.forEach((m, i) => (m.rotation.z = wolne ? 0 : sin(t * 19 + i) * 0.32))
    if (!wolne) swiatla.push({x: miga ? 0.9 : 0.65, z: 1.5, r: 1.6, color: '#ff3a28', power: 1.4})

    // Pan Zenek czeka grzecznie, rusza, gdy wolno, i wraca po następne oglądanie
    if (otwarte > 0.8) autoZ -= dt * mix(0.5, 2.6, gladko(POSTOJ_AUTA, -1, autoZ))
    else if (autoZ < -1.2) autoZ = max(autoZ, 7)
    else if (autoZ > POSTOJ_AUTA) autoZ = max(POSTOJ_AUTA, autoZ - dt * 2.2)
    const naTorze = abs(autoZ) < 0.42 ? 0.045 * (1 - (autoZ / 0.42) ** 4) : 0
    maluch.auto.ustaw(0.25, 0.035 + naTorze, autoZ, PI / 2, -autoZ, sin(t * 47) * 0.003)
    maluch.auto.mesh.visible = autoZ > -14
    if (autoZ > -14) {
      swiatla.push({x: 0.25, z: autoZ - 0.2, y: 0.2, r: 2.2, color: '#ffe9b8', power: 1.1, angle: -PI / 2, cone: 0.5})
      swiatla.push({x: 0.25, z: autoZ + 0.3, y: 0.15, r: 0.7, color: '#ff3a28', power: 0.9})
    }

    cast.begin()
    if (maluch.auto.mesh.visible) maluch.rysuj(cast, t, 0)
    ludzie.forEach(({actor, doing, gest}, i) => {
      if (dt && floor((t + i * 1.7) / 5.2) !== floor((t - dt + i * 1.7) / 5.2)) actor.gesture(gest)
      actor.update(dt, doing)
      actor.draw(cast, doing)
    })
    cast.end(dt)

    for (const x of [-9, -5.5, -2.4, 2.4, 5.5, 9]) swiatla.push({x, z: -0.95, r: 2.6, color: '#ffc877', power: 1.5})
    for (let i = 0; i < 6; i++) swiatla.push({x: (i % 2 ? 1 : -1) * 0.5, z: -4 - i * 2.2, r: 3, color: '#ffc877', power: 1.5})
    chmury.forEach((m, i) => (m.position.x = ((((i * 9 + t * 0.09) % 80) + 80) % 80) - 40))
    return {swiatla, u}
  }

  // --- Kamera ---

  interface Kadr {
    daleko: number
    cel: number
    wzwyz: number
    /** Na co patrzy: 0 to środek przejazdu */
    x: number
    /** O ile w bok od środka toru patrzy kamera, w częściach odległości: po lewej stronie ekranu są słowa */
    bok: number
    kat: number
  }
  const powitanie: Kadr = pion
    ? {daleko: 11, cel: 2.5, wzwyz: 4, x: 0, bok: 0, kat: 4}
    : {daleko: 7.4, cel: 1.62, wzwyz: 4, x: 0, bok: 0.25, kat: 5}
  const koniec: Kadr = pion
    ? {daleko: 8.5, cel: 1.5, wzwyz: 6, x: 0, bok: 0, kat: 4}
    : {daleko: 6.4, cel: 1.15, wzwyz: 7, x: 0, bok: 0.16, kat: 9}
  const kadry: readonly Kadr[] = [
    powitanie,
    ...OKAZY.map((o): Kadr => ({
      daleko: o.daleko * (pion ? 1.75 : 1),
      cel: o.cel + (pion ? o.daleko * 0.12 : 0),
      wzwyz: o.wzwyz,
      x: -OBOK,
      bok: pion ? 0 : 0.2,
      kat: o.id === 'halny' ? 26 : 6
    })),
    koniec
  ]

  const klatka = (s: Stan): Klatka => {
    const {swiatla, u} = ustaw(s)
    let k = kadry[0]!
    for (let i = 1; i < kadry.length; i++) {
      const m = gladko(i - 0.32, i + 0.28, u)
      if (!m) break
      const b = kadry[i]!
      k = {
        daleko: mix(k.daleko, b.daleko, m),
        cel: mix(k.cel, b.cel, m),
        wzwyz: mix(k.wzwyz, b.wzwyz, m),
        x: mix(k.x, b.x, m),
        bok: mix(k.bok, b.bok, m),
        kat: mix(k.kat, b.kat, m)
      }
    }
    // Lokomotywy nie da się postawić na obrotnicy, więc to widz chodzi dookoła niej
    const dookola = gladko(0.8, 1.1, u) * gladko(2.1, 1.8, u) * max(-62, min(40, s.obrot))
    const a = ((k.kat + dookola + s.mx * 4) * PI) / 180
    const w = ((k.wzwyz - s.my * 2) * PI) / 180
    const x = k.x - k.bok * k.daleko
    return {
      ujecie: {
        oko: [x + sin(a) * cos(w) * k.daleko, max(0.3, k.cel + sin(w) * k.daleko), cos(a) * cos(w) * k.daleko],
        cel: [x, k.cel, 0],
        kat: 34,
        ostrosc: k.daleko,
        przed: k.daleko * 0.45,
        za: k.daleko * 0.9,
        rozmycie: 0.7,
        mgla: [k.daleko + 18, k.daleko + 105],
        cien: [x * 0.5, 0, -1, max(5, k.daleko * 1.1)]
      },
      nastroj: ZMIERZCH,
      lampy: swiatla
    }
  }
  return {scene, rozbieg: 1, klatka}
}
