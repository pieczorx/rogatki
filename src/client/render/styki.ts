import {type RoadType, roadType, footAt, plazaAt} from '../../shared/drogi.ts'
import {countDirs, type Dir, dirsOf, DX, DY} from '../../shared/geo.ts'
import type {Nabrzeze} from '../../shared/konce.ts'
import {czytaj} from '../../shared/pasy.ts'
import {isRock, isWater} from '../../shared/worldgen.ts'
import {world} from '../world.ts'
import {HALF, lookOf} from './models/nawierzchnie.ts'
import type {Styk, Styki} from './models/styk.ts'
import {prostoNaSkos, ramie} from './models/ukos.ts'

// Co leży za krawędziami pola i jak się z tym zejść. Oba pola liczą to osobno z tych samych danych, więc zawsze wychodzi im
// to samo miejsce spotkania.

/** Co jedno pole mówi drugiemu o swoim brzegu */
interface Wymiar {
  half: number
  skraj: number
  material: string
  /** Co wystaje przy brzegu: takie samo biegnie dalej, a inne schodzi do ziemi */
  bok: 'chodnik' | 'bariera' | 'ekran' | 'obrzeze' | null
  /** Dopasowuje się to, co mniej sztywne: prosta do skrzyżowania, a wszystko do mostu */
  sztywny: 0 | 1 | 2
}

const POBOCZE_MOSTU = 0.33
const prosta = (mask: number): boolean => countDirs(mask) === 1 || mask === 0b00010001 || mask === 0b01000100 || prostoNaSkos(mask)
const naMoscie = (x: number, y: number): boolean => isWater(world.kind(x, y)) || isRock(world.kind(x, y))
/** Miejski asfalt ma inny odcień niż szosa */
const material = (t: RoadType, street: boolean): string => (street && t.key === 'asfalt' ? 'ulica' : t.key)
export const materialNa = (x: number, y: number, street: boolean): string => material(roadType(world.surface(x, y)), street)

const BOKI: Readonly<Record<string, Wymiar['bok']>> = {ekspresowka: 'bariera', autostrada: 'ekran'}
const BEZ_OBRZEZA: ReadonlySet<string> = new Set(['zwirek', 'kamyki', 'deski'])

export const ASPHALTS: ReadonlySet<string> = new Set(['asfalt', 'ekspresowka', 'autostrada'])

/** Wymiary pola, które rysuje zwykła droga albo chodnik */
export function wymiar(x: number, y: number, mask: number, street: boolean): Wymiar {
  const type = roadType(world.surface(x, y))
  if (naMoscie(x, y)) return {half: HALF, skraj: POBOCZE_MOSTU, material: type.key, bok: null, sztywny: 2}
  const {half, skraj = half} = lookOf(type.id)
  if (type.foot) {
    const plac = dirsOf(mask).some(d => !(d & 1) && [1, 7].some(k => plazaAt(world, x, y, ((d + k) % 8) as Dir)))
    const goly = BEZ_OBRZEZA.has(type.key)
    const sztywny = plac || !prosta(mask) ? 1 : 0
    return {half, skraj: goly ? half : half + 0.035, material: type.key, bok: goly ? null : 'obrzeze', sztywny}
  }
  const sztywny = prosta(mask) ? 0 : 1
  if (street) return {half: HALF, skraj: 0.5, material: material(type, true), bok: 'chodnik', sztywny}
  return {half, skraj, material: type.key, bok: BOKI[type.key] ?? null, sztywny}
}

/** Sąsiad po stronie `d`. Szeroka droga sama schodzi się do wąskiej, więc oddaje jej własne wymiary. */
function sasiad(ja: Wymiar, x: number, y: number, d: Dir, maska: (x: number, y: number) => number, ulica: Ulica): Wymiar | null {
  const [nx, ny] = [x + DX[d], y + DY[d]]
  if (world.naZiemi('rail', nx, ny)) return null
  const type = roadType(world.surface(nx, ny))
  const z = czytaj(world.pasy(nx, ny))
  const street = ulica(nx, ny) && !naMoscie(nx, ny)
  if (!z || (z.rola === 'prosta' && z.przekroj.wide === 1 && (!ASPHALTS.has(type.key) || naMoscie(nx, ny))))
    return wymiar(nx, ny, maska(nx, ny), street)
  const bok = street ? 'chodnik' : type.key === 'asfalt' ? null : 'bariera'
  const on: Wymiar = {...ja, material: material(type, street), bok, sztywny: 1}
  // Do drogi z jednym pasem to zwykła musi się zwęzić
  if (z.rola === 'prosta' && z.przekroj.pasy.length < 2)
    return {...on, half: z.przekroj.half, skraj: street ? 0.5 : z.przekroj.half + 0.08, sztywny: 2}
  return {...on, sztywny: ja.sztywny}
}
type Ulica = (x: number, y: number) => boolean

/** Czym chodnik kończy się przy jezdni: `siega` mówi, jak daleko za krawędź pola do niej dochodzi */
function przyJezdni(ja: Wymiar, x: number, y: number, d: Dir, ulica: Ulica, siega: number): Styk | undefined {
  const [nx, ny] = [x + DX[d], y + DY[d]]
  if (naMoscie(nx, ny) || world.naZiemi('rail', nx, ny)) return undefined
  // Chodnik ulicy leży wyżej, więc ścieżka na niego wchodzi
  if (ulica(nx, ny)) return {half: ja.half, skraj: ja.skraj, up: 0.021, tu: ja.material, tam: 'chodnik', long: 0.3, dalej: siega}
  const type = roadType(world.surface(nx, ny))
  const miekka = lookOf(type.id).soft === true && !world.pasy(nx, ny)
  return {
    half: ja.half + 0.05,
    skraj: ja.skraj + 0.05,
    nizej: ja.bok !== null,
    ...(miekka && {tu: ja.material, tam: type.key}),
    long: 0.22,
    dalej: siega
  }
}

/** Środkowy pas nabrzeża ma całe pole szerokości i leży prawie na ziemi, więc jezdnia rozchyla się do niego i zjeżdża */
const naNabrzeze = (ja: Wymiar, co: Nabrzeze, d: Dir, prosto: boolean): Styk => ({
  half: co === 'rampa' ? 0.5 : ja.half,
  skraj: co === 'rampa' ? 0.5 : ja.skraj,
  ...(ja.bok ? {nizej: true} : {up: -0.014}),
  tu: ja.material,
  tam: co,
  long: prosto ? 0.5 : ramie(d) - ja.half,
  bok: !prosto
})

export function stykiPola(
  x: number,
  y: number,
  mask: number,
  street: boolean,
  o: {maska(x: number, y: number): number; ulica: Ulica; siega?: (d: Dir) => number; nabrzeze?: (d: Dir) => Nabrzeze | null}
): {half: number; skraj: number; styki: Styki} | null {
  const ja = wymiar(x, y, mask, street)
  const pieszy = roadType(world.surface(x, y)).foot
  const styki: (Styk | undefined)[] = []
  for (const d of dirsOf(mask)) {
    const [nx, ny] = [x + DX[d], y + DY[d]]
    if (pieszy && !footAt(world, nx, ny)) {
      if (ja.sztywny < 2) styki[d] = przyJezdni(ja, x, y, d, o.ulica, o.siega?.(d) ?? 0)
      continue
    }
    const nabrzeze = o.nabrzeze?.(d)
    if (nabrzeze) {
      styki[d] = naNabrzeze(ja, nabrzeze, d, prosta(mask))
      continue
    }
    const on = sasiad(ja, x, y, d, o.maska, o.ulica)
    if (!on) continue
    const inny = ja.material !== on.material
    const nizej = ja.bok !== null && ja.bok !== on.bok
    let {half, skraj} = ja
    if (ja.sztywny < on.sztywny) half = on.half
    else if (ja.sztywny === on.sztywny && ja.sztywny < 2) half = (ja.half + on.half) / 2
    if (half !== ja.half || (ja.sztywny <= on.sztywny && on.skraj !== ja.skraj)) {
      const cel = ja.sztywny < on.sztywny ? on.skraj : Math.min(ja.skraj, on.skraj)
      skraj = ja.skraj - ja.half < 0.01 ? half : Math.max(half + 0.012, cel)
    }
    if (!inny && !nizej && half === ja.half && skraj === ja.skraj) continue
    const prosto = prosta(mask)
    styki[d] = {
      half,
      skraj,
      nizej,
      ...(inny && {tu: ja.material, tam: on.material}),
      long: prosto ? 0.5 : ramie(d) - ja.half,
      bok: !prosto
    }
  }
  return styki.length ? {half: ja.half, skraj: ja.skraj, styki} : null
}
