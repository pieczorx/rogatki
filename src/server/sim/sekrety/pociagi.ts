import {distance, type Point} from '../../../shared/geo.ts'
import type {SekretId} from '../../../shared/sekrety/index.ts'
import {weatherNow} from '../../../shared/events.ts'
import {zLicznika} from '../../../shared/licznik.ts'
import {poseAt} from '../../../shared/motion.ts'
import {type ScenkaCo, specjalne, type SpecjalneAuto} from '../../../shared/sekrety/scenki.ts'
import {ladunki} from '../../../shared/wagony.ts'
import {sekret, sekretObok} from '../../do/sekrety.ts'
import type {Game} from '../../game.ts'
import type {Auto, Obstacle, Player, Station, Train} from '../../types.ts'
import {honk} from '../crossings.ts'
import {specOf} from '../trains.ts'
import {blisko, type NowaScenka, trwa, trwajace, wPoblizu, wystaw, zwin} from './scenki.ts'

// Easter eggi pociągów i aut. Zderzenia, rachunki i rozkład zostają takie jak zawsze: tu liczy się tylko to, co widać obok.

const S = 1000
const MIN = 60 * S

// --- Zderzenia ---

const PO_ZDERZENIU: Record<SpecjalneAuto, {co: ScenkaCo; ile: number}> = {
  cyberklocek: {co: 'cyberklocek-caly', ile: 60 * S},
  maluch: {co: 'maluch-sam', ile: 12 * S},
  tirowicz: {co: 'deszcz-pierogow', ile: 45 * S},
  bananowoz: {co: 'skorki-banana', ile: 60 * S},
  betoniarka: {co: 'gruszka-pomnik', ile: 5 * MIN}
}

function poStluczce(g: Game, t: Train, type: SpecjalneAuto, at: Point, auto?: number): void {
  const {co, ile} = PO_ZDERZENIU[type]
  // To samo auto odsuwane takt po takcie to dalej jedna stłuczka
  if (blisko(g, co, at.x, at.y, 3)) return
  const kat = poseAt(t.motion).angle
  const n: NowaScenka = {co, x: at.x, y: at.y, kat, do: g.time + ile, pociag: t.id, tor: [[at.x, at.y]], ...(auto !== undefined && {auto})}
  // Cyberklocek stoi, jak stał, a dalej jedzie z pamiątką pociąg
  wystaw(g, co === 'cyberklocek-caly' ? {...n, ref: t.id} : {...n, widac: {po: 1200, zasieg: 13}})
}

/** Pociąg albo tramwaj odsunął auto `a`, które stoi już tam, gdzie wylądowało. Kto był w środku, budzi się u siebie, ale swoje widział. */
export function poZderzeniu(g: Game, t: Train, a: Auto, wSrodku: readonly Player[] = []): void {
  const auto = a.type as SpecjalneAuto
  if (!Object.hasOwn(PO_ZDERZENIU, auto)) return
  poStluczce(g, t, auto, a, a.id)
  for (const p of wSrodku) sekret(g, p, PO_ZDERZENIU[auto].co as SekretId)
}

/** To samo z autem z tła, które utknęło na przejeździe: ląduje obok toru */
export function poZderzeniuNaPrzejezdzie(g: Game, t: Train, o: Obstacle): void {
  const auto = o.kind === 'auto' ? specjalne(o.variant) : undefined
  if (!auto) return
  const {angle} = poseAt(t.motion)
  const [cx, cy] = [o.x + 0.5, o.y + 0.5]
  const obok = [0, 0.6, -0.6].flatMap(skos =>
    [1, -1].map(bok => ({
      x: cx + Math.cos(angle + bok * (Math.PI / 2 + skos)) * 1.3,
      y: cy + Math.sin(angle + bok * (Math.PI / 2 + skos)) * 1.3
    }))
  )
  const wolne = obok.find(q => g.canStand(q.x, q.y) && !g.world.blocked(Math.floor(q.x), Math.floor(q.y)))
  poStluczce(g, t, auto, wolne ?? {x: cx, y: cy})
}

// --- Delorian i skórki ---

/** Tyle, ile pokazuje licznik za kierownicą, z drobnym zapasem na ostatni kilometr */
const OSIEMDZIESIAT_OSIEM = zLicznika(87.5)
const SLIZG_MS = 1600
/** Co tyle sekund jazdy bananowóz gubi skórkę sam z siebie */
const GUBI = 150
const zgubil = new WeakMap<Auto, number>()

function stepAuta(g: Game): void {
  for (const {player: p} of g.sessions.values()) {
    const a = p.auto === null ? undefined : g.world.autos.get(p.auto)
    if (!a || a.driver?.kind !== 'gracz' || a.driver.id !== p.id) continue
    if (a.type === 'delorean' && Math.abs(a.v) >= OSIEMDZIESIAT_OSIEM && g.ready(p, 'delorian', 45 * S))
      wystaw(g, {co: 'delorian-88', x: a.x, y: a.y, kat: a.angle, ref: a.id, do: g.time + 7 * S, widac: {po: 900, zasieg: 20}})
    if (a.type !== 'bananowoz' || Math.abs(a.v) < 2) continue
    const ile = (zgubil.get(a) ?? 0) + 1
    zgubil.set(a, ile % GUBI)
    if (ile >= GUBI) wystaw(g, {co: 'skorki-banana', x: a.x, y: a.y, kat: a.angle, do: g.time + 60 * S})
  }
}

/** Kto wjedzie w skórki, ten robi jeden obrót na ekranie. Kierownicy nikt mu nie zabiera. */
export function stepSlizg(g: Game): void {
  for (const s of trwajace(g, 'skorki-banana')) {
    if (g.time - s.od < 2500) continue
    for (const id of g.world.autoGrid.near(s.x, s.y, 2)) {
      const a = g.world.autos.get(id)!
      if (Math.abs(a.v) < 1 || distance(a.x, a.y, s.x, s.y) > 1.2 || trwa(g, 'slizg', id)) continue
      wystaw(g, {co: 'slizg', x: a.x, y: a.y, ref: id, kat: a.angle, do: g.time + SLIZG_MS + 2500, widac: null})
      sekretObok(g, 'skorki-banana', a.x, a.y)
    }
  }
}

// --- Trąbienie ---

interface Potem {
  at: number
  run: () => void
}
const potem = new WeakMap<Game, Potem[]>()
/** Zrobi to za chwilę, w jednym z następnych taktów */
export function zaChwile(g: Game, ms: number, run: () => void): void {
  let list = potem.get(g)
  if (!list) potem.set(g, (list = []))
  list.push({at: g.time + ms, run})
}
export function stepPotem(g: Game): void {
  const list = potem.get(g)
  if (!list?.length) return
  const teraz = list.filter(p => p.at <= g.time)
  if (!teraz.length) return
  potem.set(
    g,
    list.filter(p => p.at > g.time)
  )
  for (const p of teraz) p.run()
}

const trabil = new WeakMap<Player, number[]>()
/** Tyle razy trzeba zatrąbić w równych odstępach. Kto po prostu wali w przycisk, trąbi szybciej niż `TEMPO`. */
const UDERZEN = 5
const TEMPO = [700, 2000] as const
const KRZYWO = 140
const SLYCHAC = 45
const KAPELA = 5

/** Gracz zatrąbił; równy rytm podchwytują inne pociągi w okolicy */
export function zatrabil(g: Game, t: Train, p: Player): void {
  const czasy = [...(trabil.get(p) ?? []), g.time].slice(-UDERZEN)
  trabil.set(p, czasy)
  if (czasy.length < UDERZEN) return
  const przerwy = czasy.slice(1).map((at, i) => at - czasy[i]!)
  const rytm = przerwy.reduce((a, b) => a + b, 0) / przerwy.length
  if (rytm < TEMPO[0] || rytm > TEMPO[1] || przerwy.some(d => Math.abs(d - rytm) > KRZYWO)) return
  const spot = g.trainSpot(t)
  const kapela = [...g.world.trainGrid.near(spot.x, spot.y, SLYCHAC)]
    .map(id => g.world.trains.get(id))
    .filter(o => o !== undefined && o !== t && o.driver !== null && o.garaz === undefined)
    .map(o => ({o: o!, far: distance(g.trainSpot(o!).x, g.trainSpot(o!).y, spot.x, spot.y)}))
    .filter(({far}) => far <= SLYCHAC)
    .sort((a, b) => a.far - b.far)
    .slice(0, KAPELA)
  if (!kapela.length) return
  trabil.delete(p)
  wystaw(g, {co: 'rytm-trabienia', ...spot, ref: t.id, do: g.time + rytm * 8 + 2000, widac: {po: rytm + 300, zasieg: 14}})
  // Kto zaczął, ten słyszy odpowiedź zawsze, choćby zdążył odjechać
  zaChwile(g, rytm + 300, () => g.isOnline(p.id) && sekret(g, p, 'rytm-trabienia'))
  for (const [i, {o}] of kapela.entries())
    for (const takt of [1, 3, 5]) zaChwile(g, rytm * (takt + (i % 4) * 0.5), () => g.world.trains.has(o.id) && honk(g, o, null))
}

// --- Drezyna i ekspres ---

/** Od takiej prędkości pociąg uważa się za ekspres */
const EKSPRES = 9
const przedtem = new WeakMap<Train, Map<number, number>>()

function wyprzedza(g: Game, d: Train): void {
  const ja = poseAt(d.motion)
  const byly = przedtem.get(d) ?? new Map<number, number>()
  const teraz = new Map<number, number>()
  for (const id of g.world.trainGrid.near(ja.x, ja.y, 8)) {
    const e = g.world.trains.get(id)!
    if (e === d || e.layer !== 'rail' || e.driver === null || e.status === 'stacja' || e.status === 'bocznica') continue
    const spec = specOf(e)
    if (spec.lead.traction === 'reczny' || spec.speed < EKSPRES || e.motion.v >= d.motion.v) continue
    const on = poseAt(e.motion)
    const [dx, dy, c, s] = [ja.x - on.x, ja.y - on.y, Math.cos(on.angle), Math.sin(on.angle)]
    if (Math.cos(on.angle - ja.angle) < 0.6 || Math.abs(dy * c - dx * s) > 4) continue
    const przodem = dx * c + dy * s
    teraz.set(id, przodem)
    const bylo = byly.get(id)
    if (bylo === undefined || bylo > 0 || przodem <= 0 || trwa(g, 'drezyna-ekspres', id)) continue
    wystaw(g, {
      co: 'drezyna-ekspres',
      x: on.x,
      y: on.y,
      kat: on.angle,
      ref: id,
      pociag: d.id,
      do: g.time + 16 * S,
      widac: {po: 900, zasieg: 15}
    })
  }
  przedtem.set(d, teraz)
}

// --- Kursy ---

const ZEGAR_MS = 1000
const przyjazdy = new WeakMap<Train, Map<number, number[]>>()
const kolka = new WeakMap<Train, number>()
const KOLEK = 10

const pusty = (t: Train): boolean => t.groups.length === 0 && t.cars.every(c => !ladunki(c).length)

/** Pociąg stanął przy przystanku i otwiera drzwi */
export function naPrzystanku(g: Game, t: Train, s: Station): void {
  const all = przyjazdy.get(t) ?? new Map<number, number[]>()
  przyjazdy.set(t, all)
  const czasy = [...(all.get(s.id) ?? []), g.time].slice(-4)
  all.set(s.id, czasy)
  if (czasy.length === 4 && t.driver) {
    const d = czasy.slice(1).map((at, i) => at - czasy[i]!)
    const rowno = d[0]! > 20 * S && Math.max(...d) - Math.min(...d) <= ZEGAR_MS
    if (rowno && !trwa(g, 'trzy-co-do-sekundy', s.id) && !wPoblizu(g, s.x + 0.5, s.y + 0.5, 14).next().done) {
      wystaw(g, {co: 'trzy-co-do-sekundy', x: s.x + 0.5, y: s.y + 0.5, ref: s.id, do: g.time + 25 * S})
      all.set(s.id, [])
    }
  }
  if (!specOf(t).seats || t.stops.length < 2 || t.driver?.kind !== 'maszynista') return
  if (!pusty(t)) kolka.set(t, 0)
  else if (s.id === t.stops[0]) kolka.set(t, (kolka.get(t) ?? 0) + 1)
}
/** Rusza dalej; ktoś wsiadł, więc miś nie jest już sam */
export function odPrzystanku(g: Game, t: Train): void {
  if (pusty(t)) return
  kolka.set(t, 0)
  const mis = trwa(g, 'mis-pasazer', t.id)
  if (mis) zwin(g, mis, 500)
}

const CHLUP_V = 2.5

/** Pociąg przelatuje przez przystanek, a pada */
function chlapie(g: Game, t: Train): void {
  if (t.motion.v < CHLUP_V || t.motion.target < CHLUP_V) return
  const head = poseAt(t.motion)
  for (const id of g.world.stationGrid.near(head.x, head.y, 3)) {
    const s = g.world.stations.get(id)!
    if (s.layer !== t.layer || distance(s.x + 0.5, s.y + 0.5, head.x, head.y) > 2.6) continue
    if (Object.values(s.waiting).reduce((a, b) => a + b, 0) < 2 || trwa(g, 'ochlapani', id)) continue
    wystaw(g, {
      co: 'ochlapani',
      x: s.x + 0.5,
      y: s.y + 0.5,
      kat: head.angle,
      ref: id,
      pociag: t.id,
      do: g.time + 20 * S,
      widac: {po: 700, zasieg: 12}
    })
  }
}

/** Pociągi, na które ktoś właśnie patrzy */
function obok(g: Game, far: number): Set<Train> {
  const out = new Set<Train>()
  for (const {player: p} of g.sessions.values())
    for (const id of g.world.trainGrid.near(p.x, p.y, far)) {
      const t = g.world.trains.get(id)
      if (t) out.add(t)
    }
  return out
}

/** Pół sekundy to przy szybkim pociągu kilka pól, więc przystanki sprawdza się częściej niż resztę */
export function stepMokro(g: Game): void {
  if (!g.sessions.size || weatherNow(g.time).rain < 0.3) return
  for (const t of obok(g, 14)) chlapie(g, t)
}

/** Raz na sekundę */
export function stepPociagi(g: Game): void {
  stepAuta(g)
  for (const t of obok(g, 16)) {
    if (t.motion.v > 1 && specOf(t).lead.traction === 'reczny') wyprzedza(g, t)
    if ((kolka.get(t) ?? 0) < KOLEK || trwa(g, 'mis-pasazer', t.id)) continue
    wystaw(g, {co: 'mis-pasazer', ...g.trainSpot(t), ref: t.id, do: g.time + 10 * MIN, widac: {po: 1500, zasieg: 9}})
  }
}
