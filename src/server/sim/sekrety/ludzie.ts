import type {GestureId} from '../../../shared/characters.ts'
import {distance} from '../../../shared/geo.ts'
import {poseAt} from '../../../shared/motion.ts'
import {sekret, sekretObok} from '../../do/sekrety.ts'
import type {Game, Session} from '../../game.ts'
import type {Player, Station, Train} from '../../types.ts'
import {honk} from '../crossings.ts'
import {zaChwile} from './pociagi.ts'
import {type NowaScenka, scenaOf, trwa, type Trwa, trwajace, wPoblizu, wystaw, zmien, zwin} from './scenki.ts'

// Easter eggi ludzi: na peronach, na ławkach i wokół gracza, który akurat nic nie robi.

const S = 1000
const MIN = 60 * S

export const czeka = (s: Station): number => Object.values(s.waiting).reduce((a, b) => a + b, 0)
/** Przystanki z peronem w pobliżu; przystań ma pomost, a nie peron */
export function* peronyObok(g: Game, x: number, y: number, far: number): Generator<Station> {
  for (const id of g.world.stationGrid.near(x, y, far)) {
    const s = g.world.stations.get(id)
    if (s && s.layer !== 'woda' && distance(s.x + 0.5, s.y + 0.5, x, y) <= far) yield s
  }
}
export const naPeronie = (s: Station): Pick<NowaScenka, 'x' | 'y' | 'ref'> => ({x: s.x + 0.5, y: s.y + 0.5, ref: s.id})
const ktosPatrzy = (g: Game, s: Station): boolean => !wPoblizu(g, s.x + 0.5, s.y + 0.5, 15).next().done

// --- Peron, na który długo nic nie przyjeżdża ---

const LEZAKI = 5 * MIN
const GRILL = 10 * MIN
/** Od kiedy na tym peronie ktoś czeka, a nic nie przyjechało */
const bezPociagu = new WeakMap<Station, number>()

function lezaki(g: Game, s: Station): void {
  const scenka = trwa(g, 'lezaki-na-peronie', s.id)
  if (czeka(s) < 3) {
    bezPociagu.delete(s)
    if (scenka) zwin(g, scenka)
    return
  }
  const od = bezPociagu.get(s)
  if (od === undefined) return void bezPociagu.set(s, g.time)
  if (!scenka && g.time - od >= LEZAKI)
    wystaw(g, {co: 'lezaki-na-peronie', ...naPeronie(s), etap: 1, zmiana: g.time, do: g.time + 60 * MIN, widac: {po: 2500, zasieg: 12}})
  else if (scenka?.etap === 1 && g.time - od >= GRILL) zmien(g, scenka, {etap: 2})
}

// --- Fala ---

const TLOK = 30
const FALA_MS = 9 * S
const falowal = new WeakMap<Station, number>()

function fala(g: Game, s: Station): void {
  if (czeka(s) < TLOK || (falowal.get(s) ?? 0) > g.time) return
  falowal.set(s, g.time + 80 * S + g.random() * 60 * S)
  wystaw(g, {co: 'fala-na-peronie', ...naPeronie(s), do: g.time + FALA_MS, widac: {po: 2000, zasieg: 13}})
}

// --- Ten, kto zawsze goni ---

const RAZ_NA = 100
const gonil = new WeakMap<Station, number>()

/** Pociąg właśnie ruszył ze stacji, a ktoś jak zwykle wbiega na peron */
export function rusza(g: Game, t: Train, s: Station): void {
  bezPociagu.set(s, g.time)
  if (s.layer === 'woda' || (gonil.get(s) ?? 0) > g.time || !ktosPatrzy(g, s)) return
  gonil.set(s, g.time + 25 * S)
  const zdazyl = g.random() * RAZ_NA < 1
  wystaw(g, {
    co: zdazyl ? 'jednak-zdazyl' : 'goni-pociag',
    ...naPeronie(s),
    pociag: t.id,
    kat: poseAt(t.motion).angle,
    do: g.time + (zdazyl ? 12 * S : 8 * S),
    widac: zdazyl ? {po: 3200, zasieg: 14} : null
  })
}

/** Ktoś się doczekał: pociąg stanął przy peronie */
export function podjechal(g: Game, t: Train, s: Station): void {
  bezPociagu.set(s, g.time)
  const scenka = trwa(g, 'lezaki-na-peronie', s.id)
  if (scenka) zwin(g, scenka)
  const babcia = trwa(g, 'babcia-z-lodowka', s.id)
  if (babcia && !babcia.etap && specjalnieZaczeka(g, t)) {
    zmien(g, babcia, {etap: 1, pociag: t.id, do: g.time + 7 * S})
    zaChwile(g, 1800, () => sekretObok(g, 'babcia-z-lodowka', babcia.x, babcia.y, 13))
  }
}

/** Maszynista zaczeka najwyżej tyle, ile trwa wniesienie lodówki. Zbyt krótko, żeby ktokolwiek to zauważył w rozkładzie. */
const WSIADA_MS = 4200
export function specjalnieZaczeka(g: Game, t: Train): boolean {
  if (t.layer === 'woda' || t.driver?.kind !== 'maszynista' || t.motion.v > 0) return false
  t.waitUntil = Math.max(t.waitUntil, g.time + WSIADA_MS)
  return true
}

// --- Gracz, który się nie rusza ---

const GOLAB = 5 * MIN
const POMNIK = 10 * MIN
interface Bezruch {
  x: number
  y: number
  od: number
}
const bezruch = new WeakMap<Session, Bezruch>()
const NA_GRACZU = ['golab-na-glowie', 'zywy-pomnik', 'gazeta-na-drzemke'] as const

const pieszo = (p: Player): boolean => p.riding === null && p.auto === null && p.statek === null

function stoi(g: Game, s: Session): void {
  const {player: p} = s
  const b = bezruch.get(s)
  if (!b || !pieszo(p) || distance(b.x, b.y, p.x, p.y) > 0.05) {
    bezruch.set(s, {x: p.x, y: p.y, od: g.time})
    if (b) spakuj(g, p)
    return
  }
  const ile = g.time - b.od
  if (ile >= GOLAB && !trwa(g, 'golab-na-glowie', p.id))
    wystaw(g, {co: 'golab-na-glowie', x: p.x, y: p.y, ref: p.id, do: g.time + 120 * MIN, widac: {po: 2600, zasieg: 10}})
  if (ile >= POMNIK && !trwa(g, 'zywy-pomnik', p.id))
    wystaw(g, {co: 'zywy-pomnik', x: p.x, y: p.y, ref: p.id, do: g.time + 120 * MIN, widac: {po: 3500, zasieg: 11}})
}
/** Pomnik zszedł z cokołu: gołąb odlatuje, a turyści udają, że oglądali coś innego */
function spakuj(g: Game, p: Player): void {
  for (const co of NA_GRACZU) {
    const scenka = trwa(g, co, p.id)
    if (scenka && !(scenka.etap === 9)) zmien(g, scenka, {etap: 9, do: g.time + 2500})
  }
}

// --- Gesty ---

const LAWKI: ReadonlySet<string> = new Set(['lawka-park', 'lawka-beton', 'lawka-zeliwna'])
/** Przy peronie ławka stoi zawsze, a poza nim musiał ją ktoś postawić */
function przyLawce(g: Game, p: Player): boolean {
  if (!peronyObok(g, p.x, p.y, 2.8).next().done) return true
  for (const id of g.world.ozdobaGrid.near(p.x, p.y, 1.6)) {
    const o = g.world.ozdoby.get(id)!
    if (LAWKI.has(o.type) && distance(o.x, o.y, p.x, p.y) <= 1.6) return true
  }
  return false
}

const ZUBR_WIDZI = 7
/** Tyle tańczy żubr, zanim się ukłoni i zejdzie z torów */
export const TANIEC_ZUBRA = 5 * S

export function gest(g: Game, p: Player, id: GestureId): void {
  const s = g.sessions.get(p.id)
  // Kto macha, ten nie jest pomnikiem
  if (s) bezruch.set(s, {x: p.x, y: p.y, od: g.time})
  spakuj(g, p)
  if (id === 'tanczy') {
    for (const z of trwajace(g, 'zubr-na-torach')) {
      if (z.etap || distance(z.x, z.y, p.x, p.y) > ZUBR_WIDZI) continue
      zmien(g, z, {etap: 1, do: g.time + TANIEC_ZUBRA + 9 * S})
      zaChwile(g, 1500, () => sekretObok(g, 'zubr-na-torach', z.x, z.y, 12))
    }
    for (const q of peronyObok(g, p.x, p.y, 5.5)) {
      if (czeka(q) < 3 || trwa(g, 'potancowka', q.id)) continue
      wystaw(g, {co: 'potancowka', x: p.x, y: p.y, ref: q.id, do: g.time + 12 * S, widac: {po: 1500, zasieg: 11}})
      break
    }
  } else if (id === 'salutuje') salut(g, p)
  else if (id === 'spi' && pieszo(p) && przyLawce(g, p))
    wystaw(g, {
      co: 'gazeta-na-drzemke',
      x: p.x,
      y: p.y,
      ref: p.id,
      kat: g.random() * Math.PI * 2,
      od: g.time + 3 * S,
      do: g.time + 30 * MIN,
      widac: {po: 5200, zasieg: 9}
    })
}

function salut(g: Game, p: Player): void {
  let best: Train | null = null
  let near = 7
  for (const id of g.world.trainGrid.near(p.x, p.y, 8)) {
    const t = g.world.trains.get(id)
    if (!t?.driver || (t.driver.kind === 'gracz' && t.driver.id === p.id)) continue
    const at = g.trainSpot(t)
    const far = distance(at.x, at.y, p.x, p.y)
    if (far < near) [near, best] = [far, t]
  }
  if (!best || trwa(g, 'salut', best.id)) return
  const t = best
  wystaw(g, {co: 'salut', ...g.trainSpot(t), ref: t.id, do: g.time + 5 * S, widac: null})
  for (const ms of [800, 1350]) zaChwile(g, ms, () => g.world.trains.has(t.id) && honk(g, t, null))
  zaChwile(g, 1000, () => g.isOnline(p.id) && sekret(g, p, 'salut'))
}

// --- Raz na sekundę ---

export function stepLudzie(g: Game): void {
  const perony = new Set<Station>()
  for (const s of g.sessions.values()) {
    stoi(g, s)
    for (const q of peronyObok(g, s.player.x, s.player.y, 14)) perony.add(q)
  }
  for (const s of perony) {
    lezaki(g, s)
    fala(g, s)
  }
  // Kto wyszedł z gry, po tym nie ma na kim siedzieć
  for (const scenka of scenaOf(g).lista.values())
    if ((NA_GRACZU as readonly string[]).includes(scenka.co) && !g.isOnline(scenka.ref!)) zwin(g, scenka, 0)
}

// --- Dla reżysera: kto jeszcze kręci się po peronach ---

const wolnyPeron = (g: Game, p: Player, warunek: (s: Station) => boolean): Station | null => {
  for (const s of peronyObok(g, p.x, p.y, 11)) if (warunek(s) && !zajety(g, s)) return s
  return null
}
/** Na jednym peronie naraz wystarczy jedno dziwowisko */
export const zajety = (g: Game, s: Station): boolean => {
  for (const scenka of scenaOf(g).lista.values()) if (scenka.ref === s.id && scenka.do > g.time && scenka.co !== 'goni-pociag') return true
  return false
}

export const babcia = (g: Game, p: Player): Trwa | null => {
  const s = wolnyPeron(g, p, q => q.layer === 'rail' && kursuje(g, q))
  return s && wystaw(g, {co: 'babcia-z-lodowka', ...naPeronie(s), do: g.time + 4 * MIN, widac: null})
}
export const pytaOKoluszki = (g: Game, p: Player): Trwa | null => {
  const s = wolnyPeron(g, p, q => q.layer === 'rail' && czeka(q) >= 2)
  return s && wystaw(g, {co: 'do-koluszek', ...naPeronie(s), do: g.time + 60 * S, widac: {po: 5000, zasieg: 9}})
}
export const czekaNaTramwaj = (g: Game, p: Player): Trwa | null => {
  const s = wolnyPeron(g, p, q => q.layer === 'rail')
  return s && wystaw(g, {co: 'czeka-na-tramwaj', ...naPeronie(s), do: g.time + 90 * S, widac: {po: 4000, zasieg: 9}})
}
export const laptop = (g: Game, p: Player): Trwa | null => {
  const s = wolnyPeron(g, p, () => true)
  return s && wystaw(g, {co: 'pan-z-laptopem', ...naPeronie(s), do: g.time + 90 * S, widac: {po: 4000, zasieg: 9}})
}

/** Czy staje tu w ogóle jakiś pociąg z maszynistą */
export function kursuje(g: Game, s: Station): boolean {
  for (const t of g.world.trains.values()) if (t.driver?.kind === 'maszynista' && t.stops.includes(s.id)) return true
  return false
}
