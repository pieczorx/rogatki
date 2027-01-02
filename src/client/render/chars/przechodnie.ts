import {footAt, footMask, roadType} from '../../../shared/drogi.ts'
import {countDirs, dirsOf, DX, DY, SKOSY, tileKey} from '../../../shared/geo.ts'
import {czytaj, type Zapis} from '../../../shared/pasy.ts'
import {chance, hash, pick, sequence} from '../../../shared/random.ts'
import {polaSkosu, rzedy, srodekSkosu} from '../../../shared/ukos.ts'
import {isWater} from '../../../shared/worldgen.ts'
import {world} from '../../world.ts'
import type {Wait} from './moves.ts'
import {type Corner, exits, naChodniku, naUkos, pointOf, przyskosie, punktUkosu, same, zUkosu} from './pavement.ts'

/**
 * Przechodnie bez nazwisk. Każdy mieszka przy jakimś polu chodnika, wychodzi stamtąd i wraca tą samą drogą, a dokąd i kiedy,
 * wynika z ziarna i zegara serwera. Dzięki temu wszyscy w okolicy widzą tych samych ludzi w tych samych miejscach,
 * także tego jednego, który nie spojrzał na tory.
 */
export interface Dom {
  key: number
  x: number
  y: number
  k: number
  seed: number
  rog: Corner
  /** Ile osób przypada na to pole w pogodny dzień; ten dom liczy się dopiero powyżej `prog` */
  waga: number
  prog: number
  /** Kto pierwszy, gdy na ekranie jest miejsce tylko dla części: gapy przed wszystkimi, bo to o nich się potem opowiada */
  kolej: number
  rower: boolean
  tempo: number
  /** Sekundy drogi w jedną stronę */
  polowa: number
  faza: number
}

/** Kawałek spaceru między dwoma rogami albo postój, gdy oba końce są w tym samym miejscu */
export interface Krok {
  od: number
  do: number
  x0: number
  y0: number
  x1: number
  y1: number
  rower: boolean
  wait?: Wait
  /** Czy idąc w tę stronę, wchodzi się na tory */
  tam: boolean
  nazad: boolean
}

export const CELL = 8
const NAJWIECEJ = 3
export const ROWER = 3.2
const POSTOJE: readonly Wait[] = ['telefon', 'zegarek', 'stoi', 'kawa', 'wyglada']

/** Co dziewiąty patrzy w telefon, a nie na tory i jezdnię */
export const gapa = (seed: number): boolean => seed % 9 === 0
/** Co czternasty ma zamknięte rogatki za bieżnię: przebiega, a po drugiej stronie się z tego cieszy */
export const smialek = (seed: number): boolean => seed % 14 === 5 && !gapa(seed)

/** Przechodnie z tła chodzą po ziemi, więc na wiadukt nie wchodzą: szliby wnętrzem nasypu */
const naRampie = (x: number, y: number): boolean => world.wiadukt(x, y)?.rampa === true

export const streets = (x: number, y: number): number => {
  let mask = world.road(x, y)
  if (!mask || world.naZiemi('tram', x, y) || isWater(world.kind(x, y)) || naRampie(x, y)) return 0
  for (const d of dirsOf(mask)) if (naRampie(x + DX[d], y + DY[d])) mask &= ~(1 << d)
  // Po chodniku ludzie chodzą wszędzie, a wzdłuż jezdni tylko we wsi i w mieście
  if (footAt(world, x, y)) return footMask(world, x, y) & (mask | ~world.road(x, y))
  if (!world.townAt(x, y)) return 0
  // Chodnik, który dochodzi do rogu ulicy na skos, nie robi z niej ulicy na skos
  if (mask & SKOSY) for (const d of dirsOf(mask & SKOSY)) if (footAt(world, x + DX[d], y + DY[d])) mask &= ~(1 << d)
  return mask
}

/** Czym jest pole. Przez tor na szerokim skosie nikt nie przechodzi, bo chodnik mija go tam w innym miejscu niż jezdnia. */
const zapis = (x: number, y: number): Zapis | null => {
  const z = czytaj(world.pasy(x, y))
  if (z?.rola !== 'skos') return z
  const c = srodekSkosu(x, y, z.dir, z.kol - rzedy(z.przekroj.wide))
  const wzdluz = z.przekroj.srodek === 'torowisko'
  const tor = polaSkosu(c, z.dir, z.przekroj.wide).some(q => (wzdluz ? world.naZiemi('rail', q.x, q.y) : world.szyny(q.x, q.y)) !== 0)
  return tor ? {rola: 'wezel'} : z
}

/** Po samym chodniku chodzi się bliżej środka niż przy krawężniku ulicy */
const PATH = 0.17
const spotOf = (c: Corner): [number, number] => {
  const path = footAt(world, c.x, c.y)
  const z = zapis(c.x, c.y)
  if (naUkos(z)) return punktUkosu(c, z)
  if (path && c.przystan === undefined) return [c.x + 0.5 + c.cx * PATH, c.y + 0.5 + c.cy * PATH]
  return pointOf(c, streets(c.x, c.y), path ? PATH : undefined)
}
const bikeway = (x: number, y: number): boolean => footAt(world, x, y) && roadType(world.surface(x, y)).kolka !== undefined
/** Każdy trzyma się trochę innego pasa chodnika, a na samym chodniku jest na to więcej miejsca */
const punkt = (c: Corner, seed: number): [number, number] => {
  const lane = ((seed % 5) - 2) * (footAt(world, c.x, c.y) ? 0.03 : 0.012)
  const [x, y] = spotOf(c)
  return [x + c.cx * lane, y + c.cy * lane]
}

export const kluczDomu = (x: number, y: number, k: number): number => tileKey(x, y) * NAJWIECEJ + k
export const ziarnoDomu = (x: number, y: number, k: number): number => hash(x, y, 40 + k)
const ROGI = [
  [1, 1],
  [-1, 1],
  [-1, -1],
  [1, -1]
] as const

/** Kto mieszka w tym kwadracie o boku `CELL` */
export function domyNa(cx: number, cy: number): Dom[] {
  const out: Dom[] = []
  for (let x = cx * CELL; x < (cx + 1) * CELL; x++) {
    for (let y = cy * CELL; y < (cy + 1) * CELL; y++) {
      const mask = streets(x, y)
      if (!mask) continue
      const people = world.townAt(x, y)?.population
      // Na chodnik wychodzi więcej ludzi niż na pobocze, a za miastem ktoś czasem idzie na spacer
      const waga = (people === undefined ? 0.1 : 0.22 + Math.min(1.3, people / 4000)) * (footAt(world, x, y) ? 1.8 : 1)
      for (let k = 0; k < NAJWIECEJ && k < waga; k++) {
        const seed = ziarnoDomu(x, y, k)
        const z = zapis(x, y)
        const rog = naUkos(z)
          ? zUkosu(x, y, z, seed)
          : mask & SKOSY
            ? przyskosie(x, y, mask, seed)
            : ROGI.map((_, i): Corner => {
                const [a, b] = ROGI[(i + seed) % ROGI.length]!
                return {x, y, cx: a, cy: b}
              }).find(c => naChodniku(c, zapis))
        if (!rog || !naChodniku(rog, zapis)) continue
        const los = chance(seed, 1)
        const rower = bikeway(x, y) && seed % 3 !== 0
        const polowa = rower ? 10 : 26
        out.push({
          key: kluczDomu(x, y, k),
          x,
          y,
          k,
          seed,
          rog,
          waga,
          prog: k + los,
          kolej: gapa(seed) ? los * 0.1 : k + los,
          rower,
          tempo: 0.34 + chance(seed, 2) * 0.28,
          polowa,
          faza: chance(seed, 3) * polowa * 2
        })
      }
    }
  }
  return out
}

/** Droga w jedną stronę podczas tej tury; z powrotem idzie się tak samo, tylko od końca */
export function trasa(dom: Dom, tura: number): Krok[] {
  const random = sequence(hash(dom.seed, tura, 61))
  const out: Krok[] = []
  let [at, from] = [dom.rog, dom.rog]
  let {rower} = dom
  let t = 0
  let [x, y] = punkt(at, dom.seed)
  const stoj = (ile: number): void => {
    out.push({od: t, do: t + ile, x0: x, y0: y, x1: x, y1: y, rower: false, wait: pick(POSTOJE, random), tam: false, nazad: false})
    t += ile
  }
  stoj(0.4 + random() * 1.6)
  for (;;) {
    const all = exits(at, streets, footAt(world, at.x, at.y), zapis)
    if (!all.length) break
    const onward = all.filter(c => !same(c, from))
    // Najchętniej prosto: ten sam kierunek co ostatni krok
    const [bx, by] = spotOf(from)
    const [px, py] = [x - bx, y - by]
    let next = all[0]!
    let score = -Infinity
    for (const c of onward.length ? onward : all) {
      const q = spotOf(c)
      const [dx, dy] = [q[0] - x, q[1] - y]
      const straight = (dx * px + dy * py) / (Math.hypot(dx, dy) * Math.hypot(px, py) + 0.001)
      // Kto ma do wyboru chodnik i pobocze, ten wybiera chodnik, a rowerzysta nie zjeżdża ze swojej ścieżki
      const path = rower ? (bikeway(c.x, c.y) ? 4 : 0) : footAt(world, c.x, c.y) && (c.x !== at.x || c.y !== at.y) ? 1.1 : 0
      const s = straight + path + random() * 1.5
      if (s > score) [next, score] = [c, s]
    }
    rower &&= bikeway(next.x, next.y)
    const [nx, ny] = punkt(next, dom.seed)
    const czas = Math.max(0.05, Math.hypot(nx - x, ny - y) / (dom.tempo * (rower ? ROWER : 1)))
    // Zostaje chwila na zawrócenie, bo nikt nie robi tego w biegu
    if (t + czas > dom.polowa - 1) break
    const [tu, dalej] = [world.naZiemi('rail', at.x, at.y) !== 0, world.naZiemi('rail', next.x, next.y) !== 0]
    out.push({od: t, do: t + czas, x0: x, y0: y, x1: nx, y1: ny, rower, tam: dalej && !tu, nazad: tu && !dalej})
    t += czas
    ;[from, at, x, y] = [at, next, nx, ny]
    // Na rogu ktoś czasem przystaje: sprawdza telefon albo zapomina, dokąd szedł
    if (!rower && random() < 0.07 && t < dom.polowa - 9 && countDirs(streets(at.x, at.y)) <= 2) stoj(2 + random() * 5)
  }
  stoj(dom.polowa - t + 0.001)
  return out
}
