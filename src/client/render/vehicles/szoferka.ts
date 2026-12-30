import type {Body, Vehicle} from '../../../shared/catalog/types.ts'
import {hash} from '../../../shared/random.ts'
import {Shape, shade, type Vec} from '../kit.ts'
import {addWipers, bar, DIAL, freshener, gauge, icon, lying, type Move, needle, type Room, sandwich, sitter, thermos, wall} from './cabs.ts'
import {textWidth, write} from './letters.ts'
import {beam, circle, DARK, donut, drum, flat, frame, IRON, luminance, pane, RED, rim, STEEL, wire} from './parts.ts'

/**
 * Autobus od środka: szoferka z kierownicą, która kręci się razem z kołami, a za nią prawdziwy salon z siedzeniami.
 * Ten sam salon widzi pasażer ze swojego miejsca. Oko jest w zerze, +X patrzy do przodu, +Z w prawo.
 */
interface Wnetrze {
  styl: 'stary' | 'nowy' | 'barwny'
  /** Od końca członu do przedniej szyby */
  przod: number
  podloga: number
  sufit: number
  /** Oczy kierowcy i pasażera nad jezdnią */
  oczy: number
  pasazer: number
  bok: number
  /** Środek pudła w bok od osi członu */
  os?: number
  /** Maska silnika przed szybą i jej wysokość nad jezdnią */
  maska?: {long: number; high: number}
  /** Za plecami ściana, bo pasażerowie jadą w naczepie */
  budka?: true
  /** Na górze siada pasażer, bo po to się jeździ piętrusem */
  pietro?: {podloga: number; sufit: number}
}

const MIEJSKIE = {podloga: 0.088, sufit: 0.402, oczy: 0.288, pasazer: 0.3, bok: 0.143} as const
const WNETRZA: Partial<Record<Body, Wnetrze>> = {
  'autobus-kanciasty': {...MIEJSKIE, styl: 'stary', przod: 0.03},
  'autobus-niski': {...MIEJSKIE, styl: 'nowy', przod: 0.05, podloga: 0.078},
  autokar: {...MIEJSKIE, styl: 'nowy', przod: 0.05, podloga: 0.135, sufit: 0.448, oczy: 0.335, pasazer: 0.345},
  ogorek: {...MIEJSKIE, styl: 'stary', przod: 0.06},
  szkolny: {...MIEJSKIE, styl: 'stary', przod: 0.3, maska: {long: 0.25, high: 0.215}},
  busik: {...MIEJSKIE, styl: 'stary', przod: 0.05, podloga: 0.07, sufit: 0.33, oczy: 0.238, pasazer: 0.24, bok: 0.127},
  jeepney: {
    ...MIEJSKIE,
    styl: 'barwny',
    przod: 0.29,
    podloga: 0.07,
    sufit: 0.352,
    oczy: 0.262,
    pasazer: 0.25,
    maska: {long: 0.24, high: 0.19}
  },
  malowany: {...MIEJSKIE, styl: 'barwny', przod: 0.05},
  akwarium: {...MIEJSKIE, styl: 'stary', przod: 0.07},
  camello: {...MIEJSKIE, styl: 'stary', przod: 0.09, budka: true},
  pietrus: {...MIEJSKIE, styl: 'stary', przod: 0.03, sufit: 0.292, oczy: 0.225, pasazer: 0.5, pietro: {podloga: 0.315, sufit: 0.582}},
  lodowiec: {...MIEJSKIE, styl: 'nowy', przod: 0.05, podloga: 0.23, sufit: 0.543, oczy: 0.43, pasazer: 0.44},
  // Ciężarówka to sama kabina, więc za fotelem jest ściana
  skrzyniowa: {...MIEJSKIE, styl: 'stary', przod: 0.04, podloga: 0.09, sufit: 0.345, oczy: 0.262, budka: true},
  wywrotka: {...MIEJSKIE, styl: 'stary', przod: 0.04, podloga: 0.09, sufit: 0.342, oczy: 0.262, budka: true},
  plandeka: {...MIEJSKIE, styl: 'nowy', przod: 0.05, podloga: 0.1, sufit: 0.394, oczy: 0.295, budka: true},
  'cysterna-drogowa': {...MIEJSKIE, styl: 'stary', przod: 0.04, podloga: 0.09, sufit: 0.352, oczy: 0.265, budka: true},
  klonicowa: {...MIEJSKIE, styl: 'nowy', przod: 0.05, podloga: 0.1, sufit: 0.404, oczy: 0.295, budka: true},
  kontenerowa: {...MIEJSKIE, styl: 'nowy', przod: 0.05, podloga: 0.1, sufit: 0.394, oczy: 0.295, budka: true},
  betoniarka: {...MIEJSKIE, styl: 'barwny', przod: 0.04, podloga: 0.09, sufit: 0.352, oczy: 0.265, budka: true},
  szczudla: {styl: 'nowy', przod: 0.05, podloga: 0.55, sufit: 0.84, oczy: 0.745, pasazer: 0.76, bok: 0.38, os: -0.151}
}

/** Buda ta sama co w innych, ale z silnikiem przed szybą albo niższa */
const INNE: Readonly<Record<string, Partial<Wnetrze>>> = {
  'paryski-balkon': {przod: 0.255, maska: {long: 0.21, high: 0.215}},
  'zuk-a11': {przod: 0.06, podloga: 0.07, sufit: 0.298, oczy: 0.225, bok: 0.126},
  'zil-130': {przod: 0.24, sufit: 0.35, oczy: 0.275, maska: {long: 0.2, high: 0.225}},
  'pociag-drogowy': {styl: 'nowy', przod: 0.275, podloga: 0.1, sufit: 0.392, oczy: 0.308, maska: {long: 0.23, high: 0.252}}
}

export function wnetrzeOf(v: Vehicle): Wnetrze | null {
  const w = WNETRZA[v.look.body]
  return w ? {...w, ...INNE[v.id]} : null
}

/** Od szyby do oczu kierowcy */
const ODLEGLOSC = 0.205
const FOTEL = -0.068
/** Tyle od ściany siedzi pasażer */
const PRZY_OKNIE = 0.055

export const okoKierowcy = (v: Vehicle, w: Wnetrze): Vec => [v.look.length / 2 - w.przod - ODLEGLOSC, w.oczy, w.os ?? FOTEL]
export const okoPasazera = (v: Vehicle, w: Wnetrze, side: 1 | -1): Vec => [
  // Przy drugich drzwiach nie ma ławki
  drzwiOf(v).length > 1 && !w.pietro ? 0.2 : 0,
  w.pasazer,
  (w.os ?? 0) + side * (w.bok - PRZY_OKNIE)
]

interface Barwy {
  sciana: string
  sufit: string
  podloga: string
  fotel: string
  rurki: string
  uszczelka: string
}

function barwyOf(v: Vehicle, styl: Wnetrze['styl']): Barwy {
  const {body, accent} = v.look.colors
  const zywy = luminance(accent) > 0.78 || luminance(accent) < 0.08 ? body : accent
  const fotel = luminance(zywy) > 0.78 ? '#2f62a8' : shade(zywy, 0.85)
  if (styl === 'nowy') return {sciana: '#d9dde0', sufit: '#f3f5f5', podloga: '#5b626c', fotel, rurki: '#f2c230', uszczelka: '#2b2e35'}
  if (styl === 'barwny')
    return {sciana: '#e6b93c', sufit: '#c8322e', podloga: '#6b4a30', fotel: '#8e2230', rurki: '#d5dae0', uszczelka: '#1f6f5c'}
  return {
    sciana: '#d6cba6',
    sufit: '#efe9d6',
    podloga: '#5d5348',
    fotel: luminance(fotel) > 0.6 ? '#8a3a2c' : fotel,
    rurki: STEEL,
    uszczelka: '#2f3138'
  }
}

/** Co tyle stoją ławki */
const RZAD = 0.142

/** Ławka na dwie osoby, przodem do jazdy */
function lawka(s: Shape, x: number, y: number, z: number, side: number, b: Barwy): void {
  s.bevel(x + 0.012, y + 0.05, z, 0.078, 0.026, 0.098, b.fotel, {r: 0.008, top: shade(b.fotel, 1.2)})
  s.bevel(x - 0.034, y + 0.06, z, 0.022, 0.128, 0.098, b.fotel, {r: 0.008, top: shade(b.fotel, 1.3), edge: shade(b.fotel, 1.1)})
  s.box(x, y, z + side * 0.02, 0.014, 0.05, 0.05, IRON)
  // Uchwyt na rogu oparcia, żeby było się czego złapać
  beam(s, [x - 0.034, y + 0.17, z - side * 0.05], [x - 0.034, y + 0.2, z - side * 0.044], 0.007, b.rurki)
}

interface Salon {
  /** Od tyłu do przodu, w układzie oka */
  od: number
  do: number
  podloga: number
  sufit: number
  lewy: number
  prawy: number
  /** Środki drzwi po prawej */
  drzwi: readonly number[]
  /** Pierwsza i ostatnia ławka stoją najdalej tutaj */
  lawki: readonly [number, number]
  ludzi: number
  /** Ławka przy oknie, na której siedzi patrzący */
  moje: number | null
  seed: number
}

function salon(s: Shape, o: Salon, b: Barwy): void {
  const {od, do: to, podloga, sufit, lewy, prawy} = o
  const mid = (lewy + prawy) / 2
  s.quad([od, podloga, prawy], [to, podloga, prawy], [to, podloga, lewy], [od, podloga, lewy], b.podloga)
  s.quad([od, sufit, lewy], [to, sufit, lewy], [to, sufit, prawy], [od, sufit, prawy], b.sufit)
  const parapet = podloga + 0.128
  const gora = sufit - 0.05
  const okna = (from: number, dokad: number): [number, number][] => {
    const n = Math.max(1, Math.round((dokad - from) / 0.155))
    const wide = (dokad - from) / n
    return Array.from({length: n}, (_, i) => [from + i * wide + 0.008, from + (i + 1) * wide - 0.008])
  }
  wall(s, frame([0, 0, lewy], [0, 0, 1]), [od, to], [podloga, sufit], okna(od + 0.01, to - 0.01), [parapet, gora], b.sciana, {
    trim: b.uszczelka
  })
  // Po prawej ściana dzieli się na kawałki między drzwiami
  const f = frame([0, 0, prawy], [0, 0, -1])
  let at = od
  for (const x of [...o.drzwi.toSorted((p, q) => p - q), Infinity]) {
    const end = Math.min(to, x - 0.062)
    if (end - at > 0.05)
      wall(
        s,
        f,
        [-end, -at],
        [podloga, sufit],
        okna(at + 0.006, end - 0.006)
          .map(([p, q]): [number, number] => [-q, -p])
          .reverse(),
        [parapet, gora],
        b.sciana,
        {trim: b.uszczelka}
      )
    if (x === Infinity) break
    // Dwuskrzydłowe drzwi prawie całe ze szkła
    bar(s, f, -x - 0.062, -x + 0.062, gora + 0.012, sufit, 0.014, b.sciana)
    for (const k of [-1, 1]) rim(s, f, -x + k * 0.03, (podloga + gora + 0.012) / 2, 0.056, gora + 0.01 - podloga, 0.007, 0.01, b.uszczelka)
    for (const k of [-0.066, 0.066]) beam(s, [x + k, podloga, prawy - 0.016], [x + k, sufit, prawy - 0.016], 0.008, b.rurki, 5)
    at = x + 0.062
  }
  s.as({neon: 0.6}, () => s.box((od + to) / 2, sufit - 0.006, mid, to - od - 0.08, 0.005, 0.03, '#fffaf0', {bottom: true}))
  // Rurki pod sufitem, a na nich paski do trzymania
  const koniec = Math.min(to, o.lawki[1] + 0.1)
  for (const side of koniec > od ? [1, -1] : []) {
    const z = mid + side * 0.052
    beam(s, [od, sufit - 0.028, z], [koniec, sufit - 0.028, z], 0.006, b.rurki, 5)
    for (let x = od + 0.09; x < koniec - 0.04; x += 0.13) {
      beam(s, [x, sufit - 0.028, z], [x, sufit - 0.054, z], 0.004, '#2b2d33')
      rim(s, frame([x, sufit - 0.062, z], [1, 0, 0]), 0, 0, 0.018, 0.016, 0.004, 0.003, '#2b2d33')
    }
  }
  let zostalo = o.ludzi
  const [pierwsza, ostatnia] = o.lawki
  // Rzędy liczą się od zera, bo tam siedzi ten, kto patrzy
  for (let i = Math.ceil(pierwsza / RZAD); i * RZAD <= ostatnia; i++) {
    const x = i * RZAD - 0.012
    for (const side of [1, -1]) {
      if (side > 0 && o.drzwi.some(d => Math.abs(d - x) < 0.115)) continue
      const z = (side > 0 ? prawy : lewy) - side * 0.056
      lawka(s, x, podloga, z, side, b)
      const zajete = o.moje !== null && Math.sign(o.moje - mid) === side && i === 0
      if (zostalo > 0 && !zajete && hash(o.seed, i + 9, side + 2) % 10 < 7) {
        sitter(s, x + 0.006, podloga + 0.076, z, 1, o.seed + i * 3 + side)
        zostalo--
      }
      if (i % 2 === 0) beam(s, [x - 0.036, podloga + 0.19, z - side * 0.046], [x - 0.036, sufit, z - side * 0.046], 0.007, b.rurki, 5)
    }
  }
}

/** Frędzle, lampki i kwiaty: kierowca mieszka tu od rana do nocy */
function ozdoby(s: Shape, x: number, y: number, lewy: number, prawy: number, seed: number): void {
  const n = 15
  for (let i = 0; i < n; i++) {
    const z = lewy + ((i + 0.5) / n) * (prawy - lewy)
    const kolor = ['#ff4a6a', '#ffd23a', '#37c08a', '#4a8aff'][(i + seed) % 4]!
    s.box(x, y - 0.02, z, 0.004, 0.02, 0.009, kolor, {taper: 0.4, bottom: true})
    if (i % 2) s.as({neon: 0.8}, () => s.ico(x, y - 0.026, z, 0.004, kolor))
  }
  for (const z of [lewy + 0.035, prawy - 0.05])
    for (let i = 0; i < 3; i++) s.ico(x - 0.012, y - 0.075 - i * 0.013, z + (i % 2) * 0.012, 0.009, ['#ff7aa8', '#ffd23a', '#f4f1e8'][i]!)
}

export function szoferka(v: Vehicle, w: Wnetrze): Room {
  const s = new Shape().look({season: 'czysty', gloss: 0.3, neon: 0.045})
  const moves: Move[] = []
  const b = barwyOf(v, w.styl)
  const [, ey, ez] = okoKierowcy(v, w)
  const [lewy, prawy] = [(w.os ?? 0) - w.bok - ez, (w.os ?? 0) + w.bok - ez]
  const [podloga, sufit] = [w.podloga - ey, w.sufit - ey]
  const mid = (lewy + prawy) / 2
  const front = ODLEGLOSC
  const nowy = w.styl === 'nowy'
  const tyl = w.budka ? -0.1 : -(v.look.length - w.przod - ODLEGLOSC - 0.03)
  const plecy = -0.075
  const deska = nowy ? '#3a3f48' : w.styl === 'barwny' ? '#1f6f5c' : '#4a4640'

  // Szyba: w nowym jedna, w starym ze słupkiem pośrodku
  const [o0, o1] = [-0.072, sufit - 0.028]
  const szyby: [number, number][] = nowy
    ? [[lewy + 0.01, prawy - 0.01]]
    : [
        [lewy + 0.01, mid - 0.005],
        [mid + 0.005, prawy - 0.01]
      ]
  const czolo = frame([front, 0, 0], [-1, 0, 0])
  wall(s, czolo, [lewy, prawy], [podloga, sufit], szyby, [o0, o1], b.sciana, {trim: b.uszczelka, t: 0.008})
  // Deska rozdzielcza przez całą szerokość, wyższa przed kierowcą
  s.bevel(front - 0.028, podloga, mid, 0.056, o0 - podloga, prawy - lewy - 0.004, deska, {r: 0.012, top: shade(deska, 1.25)})
  s.bevel(front - 0.044, o0 - 0.034, 0, 0.05, 0.03, 0.118, shade(deska, 1.1), {r: 0.01, top: shade(deska, 1.35)})
  const zegary = frame([front - 0.071, o0 - 0.019, 0], [-1, 0.75, 0])
  if (nowy) {
    s.as({neon: 0.5}, () => {
      pane(s, zegary, 0.006, 0, 0.03, 0.02, '#0f2a38', 0.003)
      for (const [k, kolor] of ['#5fe0a0', '#ffd23a', '#5ab8ff'].entries())
        pane(s, zegary, -0.002 + k * 0.008, 0.002, 0.005, 0.009, kolor, 0.004)
    })
    // Rząd przycisków na każde drzwi
    for (let i = 0; i < 5; i++)
      s.as({neon: 0.4}, () =>
        s.box(front - 0.05, o0 - 0.003, 0.072 + i * 0.011, 0.008, 0.004, 0.007, ['#5fe0a0', '#5fe0a0', '#ffd23a', '#e2543c', '#c9ced4'][i]!)
      )
  }
  for (const [z, r, kind] of nowy
    ? ([
        [-0.033, 0.0165, 'predkosc'],
        [0.036, 0.012, 'cisnienie']
      ] as const)
    : ([
        [-0.026, 0.0185, 'predkosc'],
        [0.016, 0.015, 'cisnienie'],
        [0.045, 0.01, 'drzaca']
      ] as const)) {
    const f = frame([front - 0.071, o0 - 0.017, z], [-1, 0.75, 0])
    gauge(s, f, r, {rim: nowy ? '#15181d' : '#c9a23a', face: nowy ? '#1c2027' : undefined, red: kind !== 'predkosc'})
    moves.push({kind, f, shape: needle(r, nowy ? '#ff6a4a' : '#d8322a'), ...DIAL})
  }

  // Kierownica: wielka, prawie leżąca, bo to autobus, a nie wyścigówka
  const kolo: Vec = [front - 0.092, -0.079, 0]
  beam(s, [front - 0.05, podloga, 0], kolo, 0.012, '#2b2d34', 6)
  const ster = new Shape().look({season: 'czysty', gloss: 0.5})
  donut(ster, 0, 0, 0, 0.044, 0.0042, w.styl === 'barwny' ? ['#e2543c', '#ffd23a'] : ['#1d1f24', '#2c2f36'], 18)
  for (let i = 0; i < 3; i++) {
    const a = i * 2.094 + Math.PI
    beam(ster, [0, 0, 0], [Math.cos(a) * 0.043, 0, Math.sin(a) * 0.043], 0.006, nowy ? '#2c2f36' : '#8d949e', 4)
  }
  ster.cylinder(0, -0.003, 0, 0.012, 0.008, nowy ? '#2c2f36' : '#23252b', {sides: 9, top: v.look.colors.body})
  moves.push({kind: 'kierownica', f: frame(kolo, [-0.72, 1, 0], [1, 0, 0]), shape: lying(ster), from: 1.9, to: -1.9})

  // Bok kierowcy i drzwi po drugiej stronie
  const drzwi = front - 0.075
  salon(
    s,
    {
      od: w.budka ? plecy : tyl,
      do: front,
      podloga,
      sufit,
      lewy,
      prawy,
      drzwi: w.budka ? [] : drzwiOf(v).map(x => (x === null ? drzwi : x - okoKierowcy(v, w)[0])),
      lawki: w.budka ? [1, 0] : [tyl + 0.05, plecy - 0.06],
      ludzi: 0,
      moje: null,
      seed: 1
    },
    b
  )
  // Ścianka za plecami, a w ciągniku cała tylna ściana
  if (w.budka) pane(s, frame([plecy, 0, 0], [1, 0, 0]), -mid, (podloga + sufit) / 2, prawy - lewy, sufit - podloga, b.sciana)
  else {
    s.box(plecy, podloga, lewy + 0.062, 0.008, 0.15, 0.12, shade(b.sciana, 0.86))
    beam(s, [plecy, podloga, lewy + 0.122], [plecy, sufit, lewy + 0.122], 0.008, b.rurki, 5)
    const tylna = frame([tyl, 0, 0], [1, 0, 0])
    if (v.look.sections > 1) harmonia(s, tyl, podloga, sufit, lewy, prawy)
    else
      wall(s, tylna, [-prawy, -lewy], [podloga, sufit], [[-prawy + 0.03, -lewy - 0.03]], [podloga + 0.15, sufit - 0.06], b.sciana, {
        trim: b.uszczelka
      })
  }
  s.bevel(-0.012, podloga + 0.03, 0, 0.07, 0.035, 0.08, b.fotel, {r: 0.01})

  // Kasa z biletami, śniadanie i to, bez czego żaden autobus nie rusza
  s.bevel(front - 0.05, o0 - 0.004, 0.135 > prawy - 0.03 ? prawy - 0.05 : 0.135, 0.034, 0.03, 0.034, nowy ? '#e2543c' : '#5f6b58', {
    r: 0.005,
    top: '#c9ced4'
  })
  if (w.styl === 'barwny') ozdoby(s, front - 0.016, o1 + 0.004, lewy, prawy, hash(v.price, 3) % 4)
  else thermos(s, front - 0.02, o0, prawy - 0.022, 0.75)
  if (w.styl === 'stary') {
    sandwich(s, front - 0.022, o0 + 0.001, mid + 0.03, 0.6)
    const f = frame([front - 0.0095, o1 + 0.014, 0], [-1, 0, 0])
    pane(s, f, 0, 0, 0.078, 0.012, '#f4ead0', 0.001)
    write(s, f, 'NIE ROZMAWIAĆ', 0.0062, '#7a2a22', {lift: 0.002, bold: 1})
  }
  if (w.styl !== 'nowy') icon(s, czolo, mid - 0.022, o1 + 0.006, 0.55)
  // Lusterko wsteczne, w którym widać, kto nie skasował
  s.as({gloss: 0.95}, () => s.box(front - 0.02, o1 - 0.012, mid, 0.006, 0.014, 0.05, '#9fc0d2', {bottom: true}))
  flat(s, frame([front - 0.044, o0 - 0.002, -0.07], [0, 1, 0], [1, 0, 0]), circle(0.006, 8), RED, 0.002)
  moves.push({kind: 'choinka', f: frame([front - 0.018, o1 - 0.012, mid + 0.03], [-1, 0, 0]), shape: freshener(), from: -1, to: 1})
  addWipers(moves, front + 0.004, o0, [0, prawy - 0.09], 0.085)
  if (w.maska) maska(s, v, w.maska, front, ey, mid)
  return {shape: s, moves}
}

/** Drzwi w układzie członu; null to te przy kierowcy */
const drzwiOf = (v: Vehicle): (number | null)[] => {
  const long = v.look.length
  if (v.look.body === 'jeepney' || v.look.body === 'szczudla') return []
  return long < 1 || v.look.body === 'autokar' || v.look.body === 'szkolny' || v.look.body === 'lodowiec' ? [null] : [null, -0.05]
}

function harmonia(s: Shape, x: number, podloga: number, sufit: number, lewy: number, prawy: number): void {
  const mid = (lewy + prawy) / 2
  pane(s, frame([x, 0, 0], [1, 0, 0]), -mid, (podloga + sufit) / 2, prawy - lewy, sufit - podloga, '#2b2d33')
  for (let i = 0; i < 4; i++)
    rim(
      s,
      frame([x, 0, 0], [1, 0, 0]),
      -mid,
      (podloga + sufit) / 2,
      prawy - lewy - 0.02 - i * 0.03,
      sufit - podloga - 0.02 - i * 0.03,
      0.008,
      0.012 - i * 0.002,
      i % 2 ? '#3a3d45' : '#23252b'
    )
}

function maska(s: Shape, v: Vehicle, {long, high}: {long: number; high: number}, front: number, ey: number, mid: number): void {
  const {accent} = v.look.colors
  // Ciężarówka ma maskę w kolorze kabiny, bo burta to u niej skrzynia
  const body = v.class === 'ciezarowka' ? v.look.colors.front : v.look.colors.body
  s.look({season: 'czysty', gloss: 0.8, neon: 0})
  const y = high - ey
  s.bevel(front + 0.015 + long / 2, y - 0.12, mid, long, 0.12, 0.19, body, {r: 0.028, top: shade(body, 1.08)})
  s.box(front + 0.015 + long / 2, y - 0.001, mid, long - 0.04, 0.005, 0.012, accent)
  for (const side of [1, -1])
    s.bevel(front + 0.05 + long / 2, y - 0.13, mid + side * 0.115, long * 0.7, 0.06, 0.05, shade(body, 0.92), {r: 0.02})
  // Figurka na masce
  s.as({gloss: 0.95}, () => {
    s.cylinder(front + long - 0.01, y + 0.002, mid, 0.007, 0.01, '#d5dae0', {sides: 7})
    s.ico(front + long - 0.01, y + 0.018, mid, 0.009, '#e8edf2')
  })
}

/** Salon z miejsca pasażera; oko jest przy oknie po stronie `side` */
export function zMiejsca(v: Vehicle, w: Wnetrze, side: 1 | -1, folk: number, seed: number, tablica: string): Shape {
  const s = new Shape().look({season: 'czysty', gloss: 0.15, neon: 0.065})
  const b = barwyOf(v, w.styl)
  const oko = okoPasazera(v, w, side)
  const {podloga: dol, sufit: gora} = w.pietro ?? w
  const [podloga, sufit] = [dol - oko[1], gora - oko[1]]
  const [lewy, prawy] = [(w.os ?? 0) - w.bok - oko[2], (w.os ?? 0) + w.bok - oko[2]]
  const mid = (lewy + prawy) / 2
  const h = v.look.length / 2
  const [od, to] = [-h + 0.03 - oko[0], h - w.przod - oko[0]]
  const kierowca = to - 0.2
  salon(
    s,
    {
      od,
      do: to,
      podloga,
      sufit,
      lewy,
      prawy,
      moje: 0,
      seed,
      ludzi: folk,
      lawki: [od + 0.05, w.pietro ? to - 0.1 : kierowca - 0.13],
      drzwi: w.pietro ? [] : drzwiOf(v).map(x => (x === null ? to - 0.075 : x - oko[0]))
    },
    b
  )
  const przod = frame([to, 0, 0], [-1, 0, 0])
  wall(s, przod, [lewy, prawy], [podloga, sufit], [[lewy + 0.012, prawy - 0.012]], [podloga + 0.12, sufit - 0.045], b.sciana, {
    trim: b.uszczelka
  })
  const tylna = frame([od, 0, 0], [1, 0, 0])
  if (v.look.sections > 1) harmonia(s, od, podloga, sufit, lewy, prawy)
  else
    wall(s, tylna, [-prawy, -lewy], [podloga, sufit], [[-prawy + 0.03, -lewy - 0.03]], [podloga + 0.15, sufit - 0.06], b.sciana, {
      trim: b.uszczelka
    })
  if (!w.pietro && !w.budka) {
    // Plecy kierowcy, deska i kierownica
    const z = (w.os ?? FOTEL) - oko[2]
    s.bevel(to - 0.03, podloga, mid, 0.06, 0.12, prawy - lewy - 0.004, '#3a3f48', {r: 0.012})
    sitter(s, kierowca, podloga + 0.07, z, 1, seed + 91)
    s.box(kierowca, podloga + 0.243, z, 0.066, 0.022, 0.07, '#22304a', {taper: 0.85})
    drum(s, frame([kierowca + 0.1, podloga + 0.15, z], [-0.72, 1, 0], [1, 0, 0]), 0.042, 0.004, 14, DARK)
    s.box(kierowca - 0.055, podloga, z, 0.008, 0.16, 0.11, shade(b.sciana, 0.86))
  }
  // Tablica nad przejściem i czerwony przycisk STOP przy ręce
  s.as({neon: 0.4}, () => pane(s, przod, mid, sufit - 0.022, 0.13, 0.024, '#14161a', 0.012))
  s.as({neon: 0.45}, () =>
    write(
      s,
      frame([to - 0.012, sufit - 0.022, mid], [-1, 0, 0]),
      tablica,
      Math.min(0.013, 0.118 / textWidth(tablica)),
      '#ffb52e',
      {lift: 0.004}
    )
  )
  const slupek = side * -0.045
  wire(
    s,
    [
      [0.1, podloga, slupek],
      [0.1, sufit, slupek]
    ],
    0.008,
    b.rurki,
    5
  )
  s.as({neon: 0.25}, () => s.box(0.094, -0.035, slupek, 0.014, 0.018, 0.014, RED, {bottom: true, top: '#ff6a5a'}))
  if (w.styl === 'barwny') ozdoby(s, to - 0.02, sufit - 0.04, lewy, prawy, seed)
  return s
}
