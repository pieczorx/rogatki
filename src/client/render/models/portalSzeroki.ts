import {hash, sequence} from '../../../shared/random.ts'
import {Shape, shade, type Vec} from '../kit.ts'
import {write} from './napisy.ts'
import {crest, NAMES, wings} from './portals.ts'
import {beam, decal, stick} from './tools.ts'

// Wjazd do tunelu szerokiej drogi. Tak jak zwykły portal: X wchodzi w głąb góry, lico patrzy w -X, +Z jest po prawej wjeżdżającego.

/** Strop szerokiego tunelu, jego ścięte rogi i dach nad nim */
export const STROP = 1.13
export const SKOS = 0.13
export const DACH = 1.34

const BETON = '#c1bcb2'
const JASNY = '#d8d3c9'
export const AKCENTY = ['#e0a92e', '#3f8f9a', '#d0563f'] as const

export interface Wjazd {
  wide: number
  /** Pasy od lewej do prawej wjeżdżającego i to, czy się nimi wjeżdża */
  pasy: readonly {z: number; wjazd: boolean}[]
  /** Filar między kierunkami; bez niego jest jedna wspólna jezdnia */
  srodek: number | null
  /** Kolor murawy na dachu, taki jak w tej krainie */
  trawa: string
  v: number
}
/** Murawa na łące; w innej krainie barwi ją murawa() */
export const TRAWA = '#8b9a55'

const LICO = -0.24
const DASZEK = -0.52

/** Sygnalizator nad pasem: zielona strzałka w dół albo czerwony krzyżyk */
function sygnal(s: Shape, z: number, wjazd: boolean): void {
  const [x, y, r] = [DASZEK - 0.02, 1.3, 0.085]
  s.box(x + 0.02, y - r, z, 0.05, r * 2, r * 2, '#23252c', {bottom: true})
  stick(s, [x + 0.03, y + r, z], [x + 0.03, y + r + 0.06, z], 0.009, '#5b636e')
  s.as({neon: 1, season: 'czysty'}, q => {
    const kreska = (a: readonly [number, number], b: readonly [number, number], c: string): Shape =>
      stick(q, [x - 0.012, y + a[1], z + a[0]], [x - 0.012, y + b[1], z + b[0]], 0.011, c)
    if (wjazd) {
      kreska([0, 0.052], [0, -0.048], '#5ff08f')
      kreska([0, -0.052], [-0.04, -0.008], '#5ff08f')
      kreska([0, -0.052], [0.04, -0.008], '#5ff08f')
    } else {
      kreska([-0.045, 0.045], [0.045, -0.045], '#ff4f3a')
      kreska([-0.045, -0.045], [0.045, 0.045], '#ff4f3a')
    }
  })
}

/** Owca, od której tunel ma nazwę. Trawa na dachu jest jej. */
function owca(s: Shape, x: number, y: number, z: number, turn: number): void {
  const o = new Shape()
  for (const [a, b] of [
    [-0.05, -0.03],
    [-0.05, 0.03],
    [0.05, -0.03],
    [0.05, 0.03]
  ] as const)
    o.box(a, 0, b, 0.016, 0.07, 0.016, '#3a3336')
  o.ico(0, 0.11, 0, 0.085, ['#f5f1e6', '#eae4d5', '#fffaf0'], {jag: 0.14, seed: 4, squash: 0.85})
  o.ico(-0.03, 0.135, 0, 0.06, ['#f5f1e6', '#fffaf0'], {jag: 0.16, seed: 9})
  o.bevel(-0.105, 0.11, 0, 0.065, 0.055, 0.048, '#3a3336', {r: 0.014, bottom: true})
  for (const k of [-1, 1]) {
    o.box(-0.085, 0.145, k * 0.036, 0.02, 0.014, 0.034, '#4a4145', {bottom: true})
    o.box(-0.139, 0.142, k * 0.014, 0.004, 0.01, 0.01, '#fdfbf4', {bottom: true})
  }
  s.add(o, x, y, z, turn)
}

const znane = new Map<string, Shape>()
/** Betonowy portal z sygnalizatorami nad każdym pasem */
export function szerokiPortal({wide, pasy, srodek, trawa, v: seed}: Wjazd): Shape {
  const v = seed % 6
  const key = `${wide}${v}${srodek}${trawa}${pasy.map(p => `${p.z.toFixed(2)}${p.wjazd}`).join()}`
  const known = znane.get(key)
  if (known) return known
  const s = new Shape()
  const half = wide / 2
  const akcent = AKCENTY[v % 3]!
  const random = sequence(hash(v, wide, 83))
  const high = 1.68

  // Belka nad całą drogą, pod nią daszek z pasem światła
  s.box(LICO / 2 + 0.05, STROP, 0, 0.34, high - STROP, wide + 0.34, BETON, {bottom: true})
  s.box(LICO / 2 + 0.05, high, 0, 0.44, 0.055, wide + 0.44, JASNY, {bottom: true})
  beam(s, [LICO + 0.02, STROP + 0.06, 0], [DASZEK, STROP + 0.1, 0], wide + 0.06, 0.05, shade(BETON, 0.94), {caps: true})
  s.box(DASZEK, STROP + 0.06, 0, 0.03, 0.09, wide + 0.1, akcent, {bottom: true})
  s.as({neon: 0.9, season: 'czysty'}, q => {
    for (const {z} of pasy) q.box(DASZEK + 0.13, STROP + 0.046, z, 0.05, 0.012, 0.2, '#fff1cf', {bottom: true})
  })
  for (const p of pasy) sygnal(s, p.z, p.wjazd)

  // Tablica z nazwą, między sygnalizatorami a gzymsem
  const long = Math.min(1.5, wide * 0.72)
  s.box(LICO - 0.045, 1.435, 0, 0.03, 0.2, long, '#f4f1e8', {bottom: true})
  s.box(LICO - 0.056, 1.447, 0, 0.02, 0.176, long - 0.024, '#2f6d4a', {bottom: true})
  write(s, 3, LICO - 0.068, 1.535, 0, `TUNEL ${NAMES[(v + 2) % 8]!}`, 0.1, '#fbf9f0', {fit: long * 0.88, bold: 1.2})

  for (const k of [-1, 1]) {
    // Przyczółki: cokół w paski, ścięty słup i czapa
    const z = k * (half + 0.085)
    s.box(-0.06, -0.8, z, 0.44, 0.84, 0.25, shade(BETON, 0.88))
    s.box(-0.06, 0.04, z, 0.38, high + 0.12, 0.2, '#cec9bf', {taper: 0.92})
    s.box(-0.06, high + 0.16, z, 0.42, 0.06, 0.25, JASNY, {bottom: true, taper: 0.9})
    for (let i = 0; i < 5; i++)
      s.box(-0.245, 0.06 + i * 0.1, z, 0.022, 0.1, 0.19, i % 2 ? '#2b2c33' : '#f0c52a', {bottom: true})
    // Szalunek odcisnął się w betonie
    for (let i = 0; i < 4; i++) decal(s, 3, -0.246, 0.72 + i * 0.22, z, 0.15, 0.01, shade(BETON, 0.74), 0, 0.006)
    s.as({neon: 0.9, season: 'czysty'}, q => q.box(-0.25, high - 0.08, z, 0.03, 0.05, 0.09, '#ffcf6a', {bottom: true}))
  }

  // Skrajnia: kto się nie mieści, ten wie, co zrobić
  const znakZ = half + 0.085
  s.box(-0.262, 0.68, znakZ, 0.014, 0.23, 0.185, '#2b2c33', {bottom: true})
  s.box(-0.268, 0.69, znakZ, 0.014, 0.21, 0.165, '#f6c933', {bottom: true})
  for (const [i, text] of ['ŻYRAFY', 'SCHYLIĆ', 'GŁOWĘ'].entries())
    write(s, 3, -0.277, 0.855 - i * 0.06, znakZ, text, 0.042, '#26262e', {fit: 0.145, lift: 0.002})

  if (srodek !== null) {
    // Filar między kierunkami, z poduszką dla tych, którzy się zagapili
    s.box(-0.04, 0, srodek, 0.34, STROP + 0.02, 0.1, '#cec9bf')
    for (let i = 0; i < 6; i++)
      s.box(-0.222, 0.04 + i * 0.085, srodek, 0.03, 0.085, 0.11, i % 2 ? '#2b2c33' : '#f0c52a', {bottom: true})
    s.as({neon: 0.9, season: 'czysty'}, q => q.cylinder(-0.22, 0.58, srodek, 0.022, 0.05, '#ffb02e', {sides: 6}))
  }

  // Na dachu łąka, barierka i jej właścicielka
  s.look({season: 'trawa'})
  s.box(0.06, high + 0.05, 0, 0.24, 0.05, wide + 0.3, trawa, {taper: 0.92})
  s.look()
  // Tam, gdzie nie ma łąki, nie ma też jej źdźbeł
  if (trawa === TRAWA) crest(s, 0.05, high + 0.09, half, random)
  const slupki = Math.max(3, Math.round(wide * 2.5))
  for (let i = 0; i <= slupki; i++) {
    const z = -half - 0.1 + (i * (wide + 0.2)) / slupki
    stick(s, [-0.2, high + 0.05, z], [-0.2, high + 0.25, z], 0.008, '#6d7684')
  }
  for (const y of [0.16, 0.25]) stick(s, [-0.2, high + y, -half - 0.1], [-0.2, high + y, half + 0.1], 0.009, '#6d7684')
  owca(s, 0.04, high + 0.095, (random() - 0.5) * wide * 0.7, (random() - 0.5) * 1.2)
  if (wide > 2) owca(s, 0.07, high + 0.095, (random() - 0.5) * wide * 0.9, 2.4 + random())

  wings(s, half + 0.13, '#b3aea4', JASNY, 5, 1.05)
  znane.set(key, s)
  return s
}

/** Wentylator pod stropem, wzdłuż osi X */
let smiglo: Shape | null = null
export function wentylator(): Shape {
  if (smiglo) return smiglo
  const s = new Shape()
  s.barrel(0, 0, 0, 0.075, 0.34, '#d5d9dd', {along: 'x', sides: 9, cap: '#2b2f36'})
  for (const k of [-1, 1]) {
    s.barrel(k * 0.15, 0, 0, 0.084, 0.03, '#e0a92e', {along: 'x', sides: 9, cap: '#2b2f36'})
    s.barrel(k * 0.168, 0, 0, 0.018, 0.012, '#c3c9d2', {along: 'x', sides: 6})
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4
      stick(s, [k * 0.17, 0, 0], [k * 0.17, Math.sin(a) * 0.062, Math.cos(a) * 0.062], 0.009, '#9aa2ad')
    }
    stick(s, [k * 0.1, 0.06, 0], [k * 0.1, 0.14, 0], 0.01, '#5b636e')
  }
  return (smiglo = s)
}

let drzwi: Shape | null = null
/** Wyjście ewakuacyjne; ściana jest w stronę -Z, a drzwi patrzą w +Z */
export function wyjscie(): Shape {
  if (drzwi) return drzwi
  const s = new Shape()
  s.box(0, 0.05, 0.004, 0.34, 0.6, 0.016, '#dfe3e0', {bottom: true})
  s.box(0, 0.05, 0.012, 0.28, 0.55, 0.016, '#2f8f62', {bottom: true})
  s.box(0.09, 0.3, 0.03, 0.06, 0.018, 0.02, '#e6e9ec', {bottom: true})
  s.box(0, 0.37, 0.022, 0.12, 0.13, 0.004, '#bfe6ea', {bottom: true})
  s.as({neon: 0.75}, q => q.box(0, 0.7, 0.02, 0.36, 0.11, 0.03, '#35b57a', {bottom: true}))
  s.as({neon: 1}, q => {
    write(q, 0, 0.045, 0.755, 0.036, 'WYJŚCIE', 0.05, '#f4fff8', {lift: 0.002, fit: 0.2})
    // Biegnący ludzik, który zawsze zdąży
    q.box(-0.118, 0.783, 0.037, 0.016, 0.016, 0.003, '#f4fff8', {bottom: true})
    const noga = (a: Vec, b: Vec): Shape => stick(q, a, b, 0.0045, '#f4fff8')
    noga([-0.118, 0.778, 0.038], [-0.125, 0.75, 0.038])
    noga([-0.125, 0.75, 0.038], [-0.108, 0.728, 0.038])
    noga([-0.125, 0.75, 0.038], [-0.147, 0.735, 0.038])
    noga([-0.119, 0.77, 0.038], [-0.1, 0.762, 0.038])
    noga([-0.119, 0.77, 0.038], [-0.14, 0.768, 0.038])
  })
  // Gaśnica obok, z plombą z zeszłego wieku
  s.cylinder(0.25, 0.3, 0.03, 0.026, 0.13, '#d8322a', {sides: 7})
  s.cylinder(0.25, 0.43, 0.03, 0.012, 0.03, '#2b2c33', {sides: 5})
  return (drzwi = s)
}

let napisSprayem: Shape | null = null
/** Ktoś musiał to napisać */
export function grafiti(): Shape {
  if (napisSprayem) return napisSprayem
  const s = new Shape()
  write(s, 0, 0, 0.52, 0, 'TU BYŁA', 0.15, '#3f6fb5', {lift: 0.006, bold: 1.5})
  write(s, 0, 0.03, 0.35, 0, 'GÓRA', 0.17, '#d0563f', {lift: 0.006, bold: 1.5})
  for (const [x, h] of [
    [-0.2, 0.07],
    [0.06, 0.05],
    [0.2, 0.09]
  ] as const)
    s.box(x, 0.27 - h, 0.004, 0.009, h, 0.004, '#d0563f', {bottom: true})
  return (napisSprayem = s)
}
