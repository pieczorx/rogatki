import type {VehicleLook} from '../../shared/catalog/types.ts'
import {poleDrogi} from '../../shared/drogi.ts'
import {type Motion, type Pose, segmentLength} from '../../shared/motion.ts'
import {kat, type Miejsce, naLinii, type Odcinek, type Plyta, rzut, zaBrama} from '../../shared/pasy.ts'
import {pasOf, prosty, wlot, wylot} from '../../shared/szlak.ts'
import type {RailTrain} from '../world.ts'
import {world} from '../world.ts'
import {poziom} from './jezdnie.ts'
import {levelAt} from './line.ts'
import {drutyPlyty} from './siec.ts'
import {ASPHALT} from './streets.ts'
import {W_PRAWO} from './vehicles/autobusy.ts'

/** Autobusy na ekranie: jak stoją na jezdni, co mówią światłami, dokąd sięgają pałąki i czego spodziewa się po nich ruch uliczny */

/** O ile jezdnia jest wyżej niż grunt drogi: wiadukt nad torami. Podstawia to diorama. */
export const jezdnia = {rise: (_x: number, _z: number): number => 0}

/** Wysokość kół w tym miejscu szlaku */
export function podKolami(p: Pose): number {
  if (p.z) return p.z + ASPHALT
  const pole = poleDrogi(world, p.x, p.y)
  const wide = world.pasy(pole.x, pole.y) !== 0
  return (wide ? poziom(p.x, p.y) : levelAt(p.x, p.y, p.angle)) + jezdnia.rise(p.x, p.y) + ASPHALT
}

/** Autobus trzyma się bliżej krawężnika niż środka pasa, bo z lewej ma lusterko */
export const wBok = (p: Pose): {x: number; y: number} => ({x: p.x - Math.sin(p.angle) * W_PRAWO, y: p.y + Math.cos(p.angle) * W_PRAWO})

const STOP = 1
const LEWY = 2
const PRAWY = 4
/** Tyle pól przed skrętem włącza się kierunkowskaz */
const MIGA = 2.2

/** Kierunek, w którym zjeżdża prosty kawałek: 1 w prawo, -1 w lewo */
function naBok(o: Odcinek): number {
  if (o.nr >= 0 || !prosty(o)) return 0
  const [a, b, k] = [wlot(o), wylot(o), kat(o.wjazd)]
  const bok = (b.y - a.y) * Math.cos(k) - (b.x - a.x) * Math.sin(k)
  return Math.abs(bok) > 0.08 ? Math.sign(bok) : 0
}

/** Wyjeżdża z zatoki albo wraca na pas: auta wpuszczają go, zanim jeszcze przed nimi będzie */
export const wLewo = ({szlak, seg, v}: Motion): boolean =>
  v > 0 && szlak !== undefined && [seg, seg + 1].some(i => i < szlak.odc.length && naBok(szlak.odc[i]!) < 0)

/** Światła z tyłu i po bokach jako bity dla shadera */
export function swiatla(m: Motion, slows: boolean, przystanek: boolean): number {
  const {odc} = m.szlak!
  let out = slows || m.v < 0.05 ? STOP : 0
  let far = -m.d
  for (let i = m.seg; i < odc.length && far < MIGA; i++) {
    const o = odc[i]!
    const zRonda = !o.krag && !!odc[i - 1]?.krag
    const side = zRonda ? 1 : o.krag ? 0 : o.krzyz || o.skret === 2 ? (o.skret === 2 ? -1 : o.skret) : naBok(o)
    if (side) return out | (side < 0 ? LEWY : PRAWY)
    far += segmentLength(m, i)
  }
  if (przystanek) out |= PRAWY
  return out
}

/** Wyżej niż to shader czyta jako opuszczone pałąki */
const OPUSZCZONE = 5
/** Dalej w bok pałąk nie sięgnie */
const SIEGA = 0.62
const AT: Miejsce = {x: 0, y: 0, z: 0, angle: 0}

/** Pałąki jednego trolejbusu: jak daleko w prawo jest drut i na ile są opuszczone */
export interface Palaki {
  bok: number
  dol: number
}

/** Druty nad końcem pałąków: o ile w prawo od osi pojazdu. Null, gdy nic tu nie wisi. */
function drutNad(x: number, y: number, z: number, angle: number): number | null {
  const {x: tx, y: ty} = poleDrogi(world, x, y)
  if (!world.siec(tx, ty)) return null
  let best: number | null = null
  for (const p of world.mapa.na(tx, ty))
    for (const linia of drutyPlyty(p)) {
      const hit = rzut(linia, x, y, z, 0.7)
      if (!hit || Math.abs(hit.bok) > SIEGA || (best !== null && Math.abs(hit.bok) >= Math.abs(best))) continue
      if (Math.cos(naLinii(linia, hit.s, AT).angle - angle) > 0.6) best = -hit.bok
    }
  return best
}

export function ustawPalaki(p: Palaki, tip: {x: number; y: number; z: number}, angle: number, prad: boolean, dt: number): void {
  const bok = prad ? drutNad(tip.x, tip.y, tip.z, angle) : null
  p.dol += Math.max(-dt * 1.4, Math.min(dt * 0.9, (bok === null ? 1 : 0) - p.dol))
  if (bok !== null) p.bok += (bok - p.bok) * Math.min(1, dt * 9)
}

export const stanPalakow = (p: Palaki): number => (p.dol > 0.02 ? OPUSZCZONE + Math.min(1, p.dol) : p.bok)

export const maPalaki = (look: VehicleLook): boolean => look.extras?.includes('palaki') ?? false

// --- To, co widzi ruch uliczny ---

/** Człon autobusu jako coś, co stoi albo jedzie po jezdni */
export interface Zawada {
  x: number
  y: number
  z: number
  angle: number
  v: number
  size: {front: number; back: number; half: number}
  /** Nie ruszy się za chwilę sam, więc warto go objechać */
  stoi: boolean
  autobus: boolean
  /** To nie auto, tylko ktoś z pachołkiem na głowie: gdy nie da się go objechać, czeka się jak przed każdym pieszym */
  remont?: boolean
}

export interface Droga {
  t: RailTrain
  /** Odcinki, którymi zaraz pojedzie, i ile pól ma do początku każdego */
  odc: {o: Odcinek; far: number}[]
  v: number
}

const drogi: Droga[] = []
/** Dokąd jadą autobusy w pobliżu; liczone raz na klatkę dla całego ruchu */
export function drogiAutobusow(fx: number, fy: number, reach: number): readonly Droga[] {
  drogi.length = 0
  for (const t of world.moving.values()) {
    const m = t.motion
    if (!m.szlak || Math.abs(m.x - fx) > reach * 2 || Math.abs(m.y - fy) > reach * 2) continue
    const p = naLinii(m.szlak.odc[m.seg]!.linia, m.d, AT)
    if (Math.hypot(p.x - fx, p.y - fy) > reach) continue
    const odc: Droga['odc'] = []
    let far = -m.d
    for (let i = m.seg; i < m.szlak.odc.length && far < 1.8 + m.v * 1.6; i++) {
      const o = m.szlak.odc[i]!
      odc.push({o: pasOf(o), far})
      far += o.linia.long
    }
    drogi.push({t, odc, v: m.v})
  }
  return drogi
}

/** Płyta, przez którą prowadzi odcinek */
export const plytaOdcinka = (o: Odcinek): Plyta | null => {
  const a = wlot(o)
  const {x, y} = zaBrama(a.x, a.y, a.d)
  return world.mapa.ziemia(x, y)
}
