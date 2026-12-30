import {stajeDo, stopTypeOf} from '../shared/catalog/przystanki.ts'
import {carMask} from '../shared/drogi.ts'
import {type Dir, DX, DY, stepLength, tileKey} from '../shared/geo.ts'
import {headingAt, type Motion, poseAt, reverse, segmentLength, tileAt} from '../shared/motion.ts'
import {type Cel, miejscaPrzystanku, Nawigacja, poleOdcinka} from '../shared/nawigacja.ts'
import type {StationInfo, TrainInfo} from '../shared/protocol.ts'
import {naPrzeciw} from '../shared/przystanki.ts'
import {exits, type Layer, type Steer} from '../shared/rail.ts'
import {defaultExit, signalKey, type SignalView} from '../shared/semafory.ts'
import type {Odcinek} from '../shared/pasy.ts'
import {pasOf, zPasem} from '../shared/szlak.ts'
import {world} from './world.ts'
export interface Ahead {
  /** Najbliższa zwrotnica: dokąd można z niej pojechać i dokąd pojedzie pociąg; `za` mówi, kiedy już ją minął, patrz `minione` */
  junction: {x: number; y: number; far: number; options: Dir[]; chosen: Dir | null; za: number} | null
  /** Najbliższa stacja na trasie, licząc do środka jej toru */
  station: {info: StationInfo; far: number} | null
  /** Ile pól do końca toru; null = nie widać końca */
  end: number | null
}

const signal = (x: number, y: number, d: Dir): boolean => {
  const s = world.signals.get(signalKey(x, y, d))
  return s !== undefined && !s.strzalka
}
const strzalka = (x: number, y: number, d: Dir): boolean => world.signals.get(signalKey(x, y, d))?.strzalka === true

/** Te same tory, semafory i znaki, z których trasę wybiera serwer */
const VIEWS: Record<Layer, SignalView> = {
  rail: {mask: (x, y, d) => world.mask('rail', x, y, d), signal, strzalka},
  tram: {mask: (x, y, d) => world.mask('tram', x, y, d), signal, strzalka},
  bus: {mask: (x, y) => carMask(world, x, y), signal: () => false},
  woda: {mask: () => 0, signal: () => false}
}

const LOOK = 30

const FAR = 160

/** Stacja, przy której stoi pociąg. Tylko tam działa warsztat. Serwer sprawdza to dokładniej, tu chodzi o podpowiedź. */
export function stacjaPociagu(t: TrainInfo): StationInfo | null {
  const m = world.moving.get(t.id)
  if (!m || m.motion.v > 0) return null
  const at = poseAt(m.motion)
  let najblizsza: StationInfo | null = null
  let ile = Infinity
  for (const s of world.stations.values()) {
    if (s.layer !== t.layer) continue
    const twin = naPrzeciw(world, s)
    const d = Math.min(...(twin ? [s, twin] : [s]).map(p => Math.max(Math.abs(at.x - p.x - 0.5), Math.abs(at.y - p.y - 0.5))))
    if (d <= stajeDo(stopTypeOf(s)) + 1 && d < ile) {
      najblizsza = s
      ile = d
    }
  }
  return najblizsza
}

/** Przystanek, na którym pociąg naprawdę stoi. Kto zatrzymał się kawałek przed peronem, ten dopiero do niego jedzie. */
export const naStacji = (t: TrainInfo | null): StationInfo | null => (t?.status === 'stacja' ? stacjaPociagu(t) : null)

/** Czy stoimy czołem do ślepego toru, podczas gdy za plecami jest dokąd jechać */
export function facesDeadEnd(m: Motion, layer: Layer, length: number, here: number | null): boolean {
  // Autobus zawraca na końcu ulicy sam, a tyłem i tak nie jeździ
  if (m.szlak) return false
  const goal = (a: Ahead): boolean => (a.station !== null && a.station.info.id !== here) || a.end === null
  if (goal(lookAhead(m, layer, 0, FAR, here))) return false
  const back: Motion = {...m, dirs: [...m.dirs]}
  reverse(back, length)
  return goal(lookAhead(back, layer, 0, FAR, here))
}

/** Co czeka pociąg przed czołem, jeśli maszynista nie zmieni zwrotnic */
export function lookAhead(m: Motion, layer: Layer, steer: Steer, reach = LOOK, skip: number | null = null): Ahead {
  if (m.szlak) return przedAutobusem(m, steer, reach, skip)
  const out: Ahead = {junction: null, station: null, end: null}
  const stations = new Map<number, StationInfo>()
  let {x, y} = tileAt(m, m.seg)
  for (const s of world.stations.values()) {
    if (s.layer !== layer || s.id === skip || Math.abs(s.x - x) > reach + 9 || Math.abs(s.y - y) > reach + 9) continue
    stations.set(tileKey(s.x, s.y), s)
    // Przy drugim torze albo krawężniku też się staje
    const twin = naPrzeciw(world, s)
    if (twin) stations.set(tileKey(twin.x, twin.y), s)
  }
  let heading = headingAt(m, m.seg)
  if (heading === null) return out
  let far = m.seg === 0 ? -m.d : segmentLength(m, m.seg) / 2 - m.d
  for (let i = m.seg; far < reach; i++) {
    const view = VIEWS[layer]
    const options = exits(view.mask(x, y, heading), heading)
    // Na polu, na którym jest czoło, zwrotnica jest już przełożona
    const next: Dir | null =
      i === m.seg && m.dirs[i] !== undefined ? m.dirs[i]! : defaultExit(view, x, y, heading, out.junction ? 0 : steer)
    if (i > m.seg && options.length > 1 && !out.junction) out.junction = {x, y, far, options, chosen: next, za: tileKey(x, y)}
    const station = stations.get(tileKey(x, y))
    if (station && far > -0.3 && !out.station) out.station = {info: station, far}
    if (next === null) {
      out.end = far
      break
    }
    x += DX[next]
    y += DY[next]
    far += stepLength(next)
    heading = next
    if (out.junction && out.station) break
  }
  return out
}

// --- Autobus ---

/** Tą samą nawigacją jedzie serwer, więc pulpit zapowiada to, co naprawdę będzie */
export const nawigacja = new Nawigacja(world)

const miejsca = new Map<number, {wersja: number; info: StationInfo; cele: readonly Cel[]}>()
function celeNa(s: StationInfo): readonly Cel[] {
  const old = miejsca.get(s.id)
  if (old && old.wersja === world.mapa.wersja && old.info.x === s.x && old.info.y === s.y && old.info.side === s.side) return old.cele
  const cele = miejscaPrzystanku(world.mapa, s)
  miejsca.set(s.id, {wersja: world.mapa.wersja, info: s, cele})
  return cele
}

/** Przy krawężniku autobus stoi obok pasa, a dalej i tak jedzie tak, jak prowadzi pas */
const pasPod = (o: Odcinek): Odcinek => pasOf(zPasem(o, world.mapa))

/** Kierunek, z którego wjechano na rondo; pamięta się go, dopóki się po nim krąży */
let przedRondem: Dir | null = null

function przedAutobusem(m: Motion, steer: Steer, reach: number, skip: number | null): Ahead {
  const out: Ahead = {junction: null, station: null, end: null}
  const {odc} = m.szlak!
  const cele = new Map<number, {info: StationInfo; s: number}[]>()
  for (const s of world.stations.values()) {
    if (s.layer !== 'bus' || s.id === skip || Math.abs(s.x - m.x) > reach + 8 || Math.abs(s.y - m.y) > reach + 8) continue
    for (const c of celeNa(s)) cele.set(c.o.od, [...(cele.get(c.o.od) ?? []), {info: s, s: c.s}])
  }
  let last = pasPod(odc[m.seg]!)
  if (!last.krag) przedRondem = null
  let kurs = przedRondem
  let reka = steer
  let naRondzie = last.krag === true
  let far = -m.d
  for (let i = m.seg; far < reach; i++) {
    let o = last
    if (i > m.seg) {
      const next =
        i < odc.length ? {o: pasPod(odc[i]!), kurs: odc[i]!.krag ? (kurs ?? last.wjazd) : null} : nawigacja.wybierz(last, reka, kurs)
      if (!next) {
        out.end = far
        break
      }
      ;({o, kurs} = next)
      const options = nawigacja.dalej(last)
      const rondo = o.krag || last.krag
      if (rondo && !naRondzie) {
        naRondzie = true
        przedRondem ??= kurs
        // Z ronda zjeżdża się w prawo, prosto albo w lewo względem wjazdu, a nie na najbliższym rozwidleniu
        const dirs = ([-2, 0, 2] as const).map(by => ((last.wyjazd + by + 8) & 7) as Dir)
        out.junction ??= {
          ...poleOdcinka(last, last.linia.long - 0.02),
          far,
          options: dirs,
          chosen: ((last.wyjazd + reka * 2 + 8) & 7) as Dir,
          za: -1
        }
      } else if (naRondzie && !o.krag) {
        naRondzie = false
        out.junction ??= {...poleOdcinka(last, last.linia.long - 0.02), far, options: [o.wyjazd], chosen: o.wyjazd, za: o.do}
        if (out.junction.za < 0) out.junction.za = o.do
        reka = 0
      } else if (!rondo && options.length > 1) {
        out.junction ??= {
          ...poleOdcinka(last, last.linia.long - 0.02),
          far,
          options: [...new Set(options.map(k => k.wyjazd))],
          chosen: o.wyjazd,
          za: o.do
        }
        reka = 0
      }
    }
    for (const c of cele.get(o.od) ?? []) if (!out.station && far + c.s > -0.3) out.station = {info: c.info, far: far + c.s}
    if (out.junction && out.junction.za >= 0 && out.station) break
    far += i < odc.length ? segmentLength(m, i) : o.linia.long
    last = o
  }
  return out
}

/** To, co musi być pod czołem, żeby rozjazd uznać za miniony */
export const minione = (m: Motion): number => {
  if (m.szlak) return pasPod(m.szlak.odc[m.seg]!).do
  const {x, y} = tileAt(m, m.seg)
  return tileKey(x, y)
}
