import {stopTypeOf} from '../../shared/catalog/przystanki.ts'
import type {Point} from '../../shared/geo.ts'
import {miejsce, obieg, type Tryb} from '../../shared/kursy.ts'
import type {Motion} from '../../shared/motion.ts'
import type {Szkic} from '../../shared/protocol.ts'
import type {Game} from '../game.ts'
import type {Station, Train} from '../types.ts'
import {szkicUlic} from './autobusy.ts'
import {closedTo} from './kraksy.ts'
import {drive, sladJazdy, zakrety} from './objazd.ts'
import {szkicWody} from './promy.ts'
import {specOf} from './trains.ts'
import {peronyAt} from './tramwaje.ts'
import {firstStop} from './zasieg.ts'

/**
 * Którędy naprawdę biegnie kurs, odcinek po odcinku: po torach, ulicach albo wodzie. Same załamania, bo na mapę więcej nie
 * trzeba, a wynik jest pamiętany, bo panel i mapa pytają o to samo co kilka sekund.
 */

const SWIEZY_MS = 20_000
/** Drugi tor obok albo druga strona alei to na mapie ta sama kreska */
const OBOK = 2.6

const szkice = new WeakMap<Train, {klucz: string; until: number; trasy: Szkic[]}>()

/** Null = liczy się na raty i trzeba zapytać jeszcze raz. `until` to chwila, po której trzeba oddać światu czas. */
export function szkicKursu(g: Game, t: Train, stops: readonly Station[], tryb: Tryb, until: number): Szkic[] | null {
  if (stops.length < 2) return []
  const klucz = `${tryb} ${g.world.stationsVersion} ${stops.map(s => `${s.id}${stopTypeOf(s).id}`).join()} ${t.cars.length}`
  const old = szkice.get(t)
  if (old?.klucz === klucz && old.until > g.time) return old.trasy
  const kolej = obieg(stops.length, tryb).map(i => stops[i]!)
  const odcinki =
    t.layer === 'woda'
      ? szkicWody(g, t, kolej)
      : t.layer === 'bus'
        ? szkicUlic(g, t, kolej, until)
        : poTorach(g, t, stops, kolej, tryb, until)
  if (!odcinki) return null
  const trasy = scal(odcinki)
  szkice.set(t, {klucz, until: g.time + SWIEZY_MS, trasy})
  return trasy
}

/** Odcinek kursu: z przystanku na przystanek; bez `xy` nie ma tam drogi */
export interface Noga {
  z: Station
  na: Station
  xy: number[] | null
}

/** Każdy odcinek tak, jak przejedzie go ten skład: z peronu, na którym naprawdę stanie, i w tę stronę, w którą patrzy */
function poTorach(g: Game, t: Train, stops: readonly Station[], kolej: readonly Station[], tryb: Tryb, until: number): Noga[] | null {
  const jezdzi = t.stops.length === stops.length && stops.every((s, i) => s.id === t.stops[i]) && (t.tryb ?? 'petla') === tryb
  const first = jezdzi ? miejsce(t) : firstStop(g, t, stops)
  const n = kolej.length
  let policzone = 0
  let m: Motion | null = t.garaz ? null : drive(g, t, t.motion, kolej[first % n]!)
  const out: Noga[] = []
  for (let i = first; i < first + n; i++) {
    if (policzone > 1 && performance.now() > until) return null
    const [z, na] = [kolej[i % n]!, kolej[(i + 1) % n]!]
    if (z === na) continue
    const next = m && drive(g, t, m, na, () => policzone++)
    if (next && next === m) continue
    out.push({z, na, xy: next ? sladJazdy(next) : wprost(g, t, z, na)})
    m = next
  }
  return out
}

/** Bez składu, który stoi na peronie w jakąś stronę, zostaje najkrótsza droga po torach */
function wprost(g: Game, t: Train, z: Station, na: Station): number[] | null {
  const rules = {closed: closedTo(g, t)}
  for (const a of peronyAt(g, z))
    for (const b of peronyAt(g, na)) {
      const dirs = g.network.route(t.layer, a, null, b, specOf(t).electric, rules)
      if (dirs?.length) return zakrety(a, dirs)
    }
  return null
}

/** Powrót tą samą drogą to jedna kreska bez strzałek, a brak drogi prosta od przystanku do przystanku */
function scal(nogi: readonly Noga[]): Szkic[] {
  const out: (Szkic & {z: Station; na: Station})[] = []
  for (const {z, na, xy} of nogi) {
    const ta = out.find(o => (o.z === na && o.na === z) || (o.z === z && o.na === na))
    if (!xy) {
      if (!ta) out.push({z, na, xy: [z.x, z.y, na.x, na.y], brak: true})
      continue
    }
    const taSama = (o: (typeof out)[number]): boolean => (o.z === na && o.na === z) || (o.z === z && o.na === na)
    const druga = out.find(o => !o.brak && taSama(o) && blisko(o.xy, xy) && blisko(xy, o.xy))
    if (!druga) out.push({z, na, xy})
    else if (druga.z === na) druga.wraca = true
  }
  return out.map(({xy, wraca, brak}): Szkic => {
    const s: Szkic = {xy}
    if (wraca) s.wraca = true
    if (brak) s.brak = true
    return s
  })
}

const punkt = (xy: readonly number[], i: number): Point => ({x: xy[i]!, y: xy[i + 1]!})

/** Czy każde załamanie pierwszej łamanej leży przy drugiej */
function blisko(a: readonly number[], b: readonly number[]): boolean {
  for (let i = 0; i < a.length; i += 2) {
    const p = punkt(a, i)
    let near = Infinity
    for (let j = 0; j + 3 < b.length && near > OBOK; j += 2) near = Math.min(near, odOdcinka(p, punkt(b, j), punkt(b, j + 2)))
    // Końce bywają przesunięte o pół składu, bo pociąg rusza raz czołem, a raz ogonem
    if (near > (i === 0 || i === a.length - 2 ? OBOK * 4 : OBOK)) return false
  }
  return true
}

function odOdcinka(p: Point, a: Point, b: Point): number {
  const [dx, dy] = [b.x - a.x, b.y - a.y]
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1)))
  return Math.hypot(p.x - a.x - dx * t, p.y - a.y - dy * t)
}
