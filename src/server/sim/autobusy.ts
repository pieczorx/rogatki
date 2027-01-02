import {autoType} from '../../shared/catalog/auta.ts'
import {stajeDo, stopTypeOf} from '../../shared/catalog/przystanki.ts'
import {BRAKE, COAST} from '../../shared/consist.ts'
import {type Dir, DX, DY, isDiagonal, opposite, type Point, tileKey, tileOf, turnBetween, UX, UY} from '../../shared/geo.ts'
import {type Msg, msg} from '../../shared/i18n/tlumacz.ts'
import {dalej, obieg, type Odcinek as Sasiedztwo, przesiej, type Tryb} from '../../shared/kursy.ts'
import {poWertepach, postojMs, WERTEPY} from '../../shared/cechy.ts'
import {stajePrzy} from '../../shared/surowce.ts'
import {drogaPod, poleDrogi, roadType} from '../../shared/drogi.ts'
import {paceAt, placeFor} from '../../shared/jazda.ts'
import {
  advance,
  brakingDistance,
  headTile,
  type Motion,
  type Pose,
  poseAt,
  posesBehind,
  reaches,
  roomAhead,
  segmentLength,
  trimTail
} from '../../shared/motion.ts'
import {type Cel, miejscaPrzystanku, Nawigacja, poleOdcinka, type Trasa, W_ZATOCE} from '../../shared/nawigacja.ts'
import {naLinii, type Odcinek, type Plyta, type Slad, zaBrama} from '../../shared/pasy.ts'
import {swiatlo} from '../../shared/pierwszenstwo.ts'
import {coPrzecina, polaPrzejazdu, zaPierwszymTorem} from '../../shared/przejazdy.ts'
import type {Powod} from '../../shared/protocol.ts'
import {przerzedz} from '../../shared/rejs.ts'
import {pastGate} from '../../shared/zwodzone.ts'
import {bokOf, type Kawalek, lacznik, obok, pasOf, poSzlaku, prosty, tempoLuku, wlot, wylot} from '../../shared/szlak.ts'
import type {Game} from '../game.ts'
import type {Auto, Bridge, Player, Station, Train} from '../types.ts'
import {honk} from './crossings.ts'
import {doGarazu} from './garaz.ts'
import {dopilnuj} from './kurs.ts'
import {tankuj} from './ladunki.ts'
import {CHWILA_MS, ktoZagradza, naBocznicy, tlumacz} from './postoj.ts'
import {stationOf} from './passengers.ts'
import {trzymaOdstep, utknalZa} from './odstepy.ts'
import {omija} from './perony.ts'
import {przesla} from './przesla.ts'
import {zajetePrzezScenke} from './sekrety/scenki.ts'
import type {Noga} from './szkic.ts'
import {arrive, halted, specOf, stand, wozLudzi} from './trains.ts'
import {przestaw, wezwaniaOf} from './tramwaje.ts'
import {naUlice} from './zajezdnie.ts'

/**
 * Autobusy i trolejbusy w ruchu ulicznym. Jadą pasami z `shared/pasy.ts`, a drogę mają zapisaną jako kolejne odcinki
 * (`shared/szlak.ts`), więc klient dolicza ich ruch tym samym kodem co ruch pociągów. Tu jest wszystko, co kierowca musi
 * wiedzieć: którędy, przed czym stanąć i kogo wyminąć. Opis: docs/AUTOBUSY.md
 */

// --- Stan ---

/** To, co kierowca pamięta o swojej jeździe. Po restarcie serwera szuka drogi od nowa. */
interface Stan {
  /** Pasy do następnego przystanku i numer pierwszego, którego nie ma jeszcze w szlaku */
  plan: Odcinek[]
  i: number
  cel: Pick<Cel, 's' | 'zatoka'> | null
  /** Numery odcinków planu, na których mija kogoś, kto stoi */
  omija: {od: number; do: number; side: number} | null
  /** Tramwaj tuż-tuż: na jezdni z szynami jedzie się przy krawężniku */
  tramwaj: number
  zajete: Map<number, Odcinek>
  keys: number[]
  /** Od kiedy stoi przed kimś, kto nie rusza; 0 = nie stoi */
  stoi: number
  /** Do kiedy przeciska się między innymi, bo nic nie może stać wiecznie */
  mimo: number
  /** Drogi, na których leży szlak: gdy ktoś je przebuduje, trzeba sprawdzić, co z niego zostało */
  slad: Slad | null
  /** Od kiedy trzeba sprawdzić, czy ulica pod kołami jeszcze jest tą samą ulicą; 0 = nikt jej nie ruszał */
  sprawdz: number
  /** Kierunek sprzed ronda, żeby gracz jadący prosto zjechał po drugiej stronie */
  kurs: Dir | null
  /** To samo dla ostatniego ronda, gdyby gracz rozmyślił się w połowie */
  rondo: Dir | null
  /** Ile pól trolejbus może jeszcze przejechać bez drutu */
  bateria: number
  /** Ile zostało z prędkości przy tej pogodzie i do kiedy to aktualne */
  niebo: {razy: number; do: number}
  /** Od kiedy stoi w ruchu, wszystko jedno przed kim i przed czym */
  stanal: number
  /** Dla jakiego celu i jakich dróg szukał już przyczyny, że nie dojedzie */
  zbadane: {key: string; slad: Slad} | null
  /** Położenie, które zna mapa; inne znaczy, że ktoś autobus przestawił */
  motion: Motion | null
}

/** Co wynika z samego kształtu drogi. Liczy się raz na odcinek i służy wszystkim autobusom. */
interface Pas {
  pola: readonly number[]
  /** Pola, na których ktoś może zawadzać. Po ukosie pas ścina rogi pól, więc jest ich więcej niż tych, którymi biegnie. */
  przy: readonly number[]
  tempo: number
  /** Łuk i znak osobno: mały autobus na wertepach słucha tylko łuku */
  luk: number
  limit: number
  /** Gdzie staje przód przed tym, co jest za odcinkiem */
  stop: number
  /** Płyta za odcinkiem, a na niej światła */
  przed: Plyta | null
  swiatla: boolean
  /** Pole za odcinkiem, na którym może być przejazd kolejowy */
  rogatka: number | null
  /** Kierunek, w którym się na nie wjeżdża */
  wyjazd: Dir
}

/** Droga policzona wcześniej albo to, że jej nie ma */
interface Znana {
  t: Trasa | 'brak-trasy' | 'brak-pradu'
  /** Wszystko, co przejrzano, szukając jej: dopóki się nie zmieni, wyszłaby ta sama */
  slad: Slad
  /** Same drogi, którymi prowadzi */
  cala: Slad | null
  drut: number
  od: number
}

interface Ruch {
  nawi: Nawigacja
  /** Pole -> autobusy, które na nim stoją choć kawałkiem */
  na: Map<number, Train[]>
  auta: Map<number, Auto[]>
  autaTick: number
  /** Kto idzie po jezdni; wypełnia `wypadki.ts` */
  piesi: Map<number, Player>
  /** Skrzyżowanie -> kto ma na nim wolną drogę i którędy */
  wjazdy: Map<number, {t: Train; o: Odcinek}[]>
  /** Pole przeciwnego pasa -> autobus, który właśnie kogoś na nim wymija */
  mijanki: Map<number, Train>
  /** Wymijany autobus -> kto go właśnie objeżdża; dopóki to trwa, tamten nie rusza */
  mijani: Map<Train, Train>
  /** Przejazd -> do kiedy rogatki są zamknięte */
  rogatki: Map<number, number>
  pasy: WeakMap<Odcinek, Pas>
  trasy: Map<string, Znana>
  stany: WeakMap<Train, Stan>
  /** Ile milisekund w tym takcie poszło już na szukanie dróg */
  szukal: {tick: number; ms: number}
}

const ruchy = new WeakMap<Game, Ruch>()
export function ruchOf(g: Game): Ruch {
  let r = ruchy.get(g)
  if (r) return r
  r = {
    nawi: new Nawigacja(g.world),
    na: new Map(),
    auta: new Map(),
    autaTick: -10,
    piesi: new Map(),
    wjazdy: new Map(),
    mijanki: new Map(),
    mijani: new Map(),
    rogatki: new Map(),
    pasy: new WeakMap(),
    trasy: new Map(),
    stany: new WeakMap(),
    szukal: {tick: -1, ms: 0}
  }
  ruchy.set(g, r)
  return r
}

function stanOf(r: Ruch, t: Train): Stan {
  let st = r.stany.get(t)
  if (!st) {
    st = {
      plan: [],
      i: 0,
      cel: null,
      omija: null,
      tramwaj: 0,
      zajete: new Map(),
      keys: [],
      stoi: 0,
      mimo: 0,
      slad: null,
      sprawdz: 0,
      kurs: null,
      rondo: null,
      bateria: Infinity,
      niebo: {razy: 1, do: 0},
      stanal: 0,
      zbadane: null,
      motion: null
    }
    r.stany.set(t, st)
  }
  return st
}

/** Ile pól przejedzie bez sieci: autobus ile chce, trolejbus tyle, ile ma baterii */
export const zasiegBezDrutu = (t: Train): number => {
  const {lead} = specOf(t)
  return lead.class === 'trolejbus' ? (lead.bateria ?? 0) : Infinity
}

/** Pole drogi pod punktem: na skos róg jezdni wystaje na cudze pola, a liczy się to, z którego wystaje */
const poleNr = (g: Game, x: number, y: number): number => {
  const p = poleDrogi(g.world, x, y)
  return tileKey(p.x, p.y)
}

function pasW(g: Game, r: Ruch, o: Odcinek): Pas {
  let p = r.pasy.get(o)
  if (p) return p
  const w = g.world
  const pola: number[] = []
  const {long} = o.linia
  for (let s = 0.05; ; s = Math.min(s + 0.4, long - 0.05)) {
    const q = naLinii(o.linia, Math.max(0, s), {x: 0, y: 0, z: 0, angle: 0})
    const key = poleNr(g, q.x, q.y)
    if (!pola.includes(key)) pola.push(key)
    if (s >= long - 0.05) break
  }
  const przy = isDiagonal(o.wjazd) || isDiagonal(o.wyjazd) ? [...pola] : pola
  if (przy !== pola)
    for (let s = 0; s < long; s += 0.15) {
      const q = naLinii(o.linia, s, {x: 0, y: 0, z: 0, angle: 0})
      for (const bok of [-0.4, -0.2, 0, 0.2]) {
        const key = poleNr(g, q.x - Math.sin(q.angle) * bok, q.y + Math.cos(q.angle) * bok)
        if (!przy.includes(key)) przy.push(key)
      }
    }
  const przed = w.mapa.przed(o)
  const end = wylot(o)
  const {x, y} = zaBrama(end.x, end.y, o.wyjazd)
  const rogatka = o.tor ? tileKey(o.tor.x, o.tor.y) : end.z < 0.05 && !pola.includes(tileKey(x, y)) ? tileKey(x, y) : null
  p = {
    pola,
    przy,
    tempo: r.nawi.tempo(o),
    luk: tempoLuku(o),
    limit: roadType(w.surface(tileOf(pola[0]!).x, tileOf(pola[0]!).y)).limit,
    stop: o.stop ?? long - 0.04,
    przed: przed?.rodzaj === 'skrzyzowanie' || przed?.rodzaj === 'wezel' ? przed : null,
    swiatla: przed?.rodzaj === 'skrzyzowanie' && przed.ramiona?.some(a => a.znak === 'swiatla') === true,
    rogatka,
    wyjazd: o.wyjazd
  }
  r.pasy.set(o, p)
  return p
}

/**
 * Czy pas kończy się przed szlabanem albo przed krową. Kierowca zna ulicę na pamięć, a tor w poprzek mógł przybyć później,
 * więc patrzy za każdym razem. Na wiadukcie nie ma ani szlabanu, ani krowy: jedno i drugie zostało na dole.
 */
const zaRogatka = (g: Game, {rogatka, wyjazd}: Pas): boolean => {
  if (rogatka === null || g.world.crossings.get(rogatka)?.category === 'W') return false
  if (g.world.obstacles.has(rogatka)) return true
  const {x, y} = tileOf(rogatka)
  return g.world.crossings.has(rogatka) && !zaPierwszymTorem(g.world, x, y, wyjazd)
}
/** To samo z szynami tramwaju pod kołami */
const maSzyny = (g: Game, {pola}: Pas): boolean =>
  pola.some(key => {
    const q = tileOf(key)
    return g.world.tram(q.x, q.y) !== 0
  })

// --- Kto gdzie stoi ---

/** Oś autobusu co ćwierć pola, liczona raz na położenie */
const osie = new WeakMap<Train, {motion: Motion; seg: number; d: number; line: Pose[]}>()
export function osPojazdu(t: Train): Pose[] {
  const m = t.motion
  const old = osie.get(t)
  if (old && old.motion === m && old.seg === m.seg && old.d === m.d) return old.line
  const line = posesBehind(m, specOf(t).length, 0.25)
  osie.set(t, {motion: m, seg: m.seg, d: m.d, line})
  return line
}

/** Zapisuje na mapie, na których polach stoi autobus */
export function zajmij(g: Game, t: Train): void {
  const r = ruchOf(g)
  const st = stanOf(r, t)
  if (st.motion !== t.motion) {
    oddajWjazdy(r, t, st)
    skonczMijac(r, t, st)
    Object.assign(st, {plan: [], i: 0, cel: null, stoi: 0, mimo: 0, bateria: zasiegBezDrutu(t), motion: t.motion, slad: null})
  }
  const keys: number[] = []
  for (const p of osPojazdu(t)) {
    const key = poleNr(g, p.x, p.y)
    if (!keys.includes(key)) keys.push(key)
  }
  for (const key of st.keys) if (!keys.includes(key)) zdejmij(r, t, key)
  for (const key of keys) {
    if (st.keys.includes(key)) continue
    const here = r.na.get(key)
    if (here) here.push(t)
    else r.na.set(key, [t])
  }
  st.keys = keys
}

function zdejmij(r: Ruch, t: Train, key: number): void {
  const here = r.na.get(key)
  const at = here?.indexOf(t) ?? -1
  if (at >= 0) here!.splice(at, 1)
  if (here && !here.length) r.na.delete(key)
}

/** Autobus znika z drogi: sprzedany, skasowany albo zabrany lawetą */
export function zwolnij(g: Game, t: Train): void {
  const r = ruchOf(g)
  const st = stanOf(r, t)
  for (const key of st.keys) zdejmij(r, t, key)
  oddajWjazdy(r, t, st)
  skonczMijac(r, t, st)
  r.mijani.delete(t)
  r.stany.delete(t)
}

export const polaPod = (t: Train): Point[] => {
  const out: Point[] = []
  for (const p of osPojazdu(t)) {
    const q = {x: Math.floor(p.x), y: Math.floor(p.y)}
    if (!out.some(o => o.x === q.x && o.y === q.y)) out.push(q)
  }
  return out
}

/** Autobusy, które stoją albo jadą przez to pole */
export const autobusyNa = (g: Game, x: number, y: number): readonly Train[] => ruchOf(g).na.get(tileKey(x, y)) ?? []

/** Najbliższy punkt jadącego autobusu, jeśli ktoś w tym miejscu właśnie nim oberwał */
export function autobusW(g: Game, x: number, y: number, z: number, reach: number, slowest: number): {t: Train; angle: number} | null {
  const {na} = ruchOf(g)
  if (!na.size) return null
  for (const t of na.get(poleNr(g, x, y)) ?? []) {
    if (t.motion.v <= slowest) continue
    for (const p of osPojazdu(t)) if (Math.abs((p.z ?? 0) - z) < 0.4 && Math.hypot(p.x - x, p.y - y) < reach) return {t, angle: p.angle}
  }
  return null
}

/** Autobus przed czołem tramwaju, który jedzie tą samą jezdnią */
export function autobusPrzed(g: Game, t: Train, reach: number): {kto: Train; room: number; v: number} | null {
  const {na} = ruchOf(g)
  if (!na.size) return null
  for (let z = 0; z <= reach; z += 0.25) {
    const p = poseAt(t.motion, -z)
    const [c, s] = [Math.cos(p.angle), Math.sin(p.angle)]
    for (const o of na.get(poleNr(g, p.x, p.y)) ?? [])
      for (const q of osPojazdu(o)) {
        const [dx, dy] = [q.x - p.x, q.y - p.y]
        const along = dx * c + dy * s
        if (along < -0.05 || along > 0.27 || Math.abs(dy * c - dx * s) > W_BOK.tramwaj) continue
        return {kto: o, room: Math.max(0, z + along - 0.3), v: o.motion.v * Math.cos(q.angle - p.angle)}
      }
  }
  return null
}

/** Pociąg dojeżdża do przejazdu: rogatki idą w dół także dla autobusów */
export const zamknijRogatki = (g: Game, key: number): void => void ruchOf(g).rogatki.set(key, g.time + 900)
export const rogatkiZamkniete = (g: Game, key: number): boolean => (ruchOf(g).rogatki.get(key) ?? 0) > g.time

function zamkniete(g: Game, r: Ruch, key: number): boolean {
  if ((r.rogatki.get(key) ?? 0) > g.time || g.world.obstacles.has(key)) return true
  const {x, y} = tileOf(key)
  // Tramwaj, który już tu jest, trzyma rogatki przy obu torach, także tym drugim
  if (coPrzecina(g.world, x, y)?.layer === 'tram')
    return polaPrzejazdu(g.world, x, y).some(q => g.track.on.get(tileKey(q.x, q.y))?.some(o => o.layer === 'tram'))
  return g.track.on.get(key)?.some(o => o.layer === 'rail') ?? false
}

// --- Szlak ---

/** Kawałek placu zajezdni: zaczyna się tam, gdzie nie ma jezdni */
function zPlacu(g: Game, o: Odcinek | undefined): boolean {
  if (!o || o.nr >= 0) return false
  const {x, y} = poleOdcinka(o)
  return !g.world.mapa.na(x, y).length
}

/** Skąd szuka się drogi: z pasa pod czołem, a na placu zajezdni z tego za bramą */
export function skad(g: Game, m: Motion): {o: Odcinek; s: number} {
  const {odc} = m.szlak!
  return zPlacu(g, odc[m.seg]) ? {o: pasOf(odc.at(-1)!), s: 0} : {o: pasOf(odc[m.seg]!), s: m.d}
}

/** Pole ulicy, na której stoi autobus, a z placu zajezdni ta za bramą: po nim poznaje się, do których przystanków są drogi */
export function naJezdni(g: Game, t: Train): Point {
  const {o, s} = skad(g, t.motion)
  return poleOdcinka(o, Math.min(Math.max(0.05, s), o.linia.long - 0.05))
}

/** Zostawia w szlaku tylko to, co pod autobusem, a na placu zajezdni także wyjazd, bo jest jeden */
function utnijPrzed(g: Game, st: Stan, m: Motion): void {
  const {odc} = m.szlak!
  const n = Math.min(odc.length, m.seg + (zPlacu(g, odc[m.seg]) ? 2 : 1))
  st.i = Math.max(0, st.i - (odc.length - n))
  odc.length = n
}

/** O ile w bok od osi pasa ma się skończyć odcinek planu nr `i` */
function odsuniecie(g: Game, r: Ruch, st: Stan, i: number): number {
  const o = st.plan[i]!
  if (!prosty(o)) return 0
  const next = st.plan[i + 1]
  if (next && !prosty(next)) return 0
  if (st.omija && i >= st.omija.od && i < st.omija.do) return st.omija.side
  if (st.cel?.zatoka && i >= st.plan.length - st.cel.zatoka) return W_ZATOCE
  return st.tramwaj > g.time && maSzyny(g, pasW(g, r, o)) && !(st.cel && i === st.plan.length - 1) ? doKraweznika(o) : 0
}

/** Dwoma kołami na krawężniku: obok zmieści się tramwaj albo ktoś, kto chce wyminąć */
const NA_KRAWEZNIKU = 0.27
/** Ile w prawo od osi pasa da się zjechać, żeby zostać na polu drogi, a nie na cudzym podwórku */
function doKraweznika(o: Odcinek): number {
  const a = wlot(o)
  const mid = {...a, x: a.x + (UX[a.d]! * o.linia.long) / 2, y: a.y + (UY[a.d]! * o.linia.long) / 2}
  let side = NA_KRAWEZNIKU
  for (; side > 0.03; side -= 0.03) {
    const q = obok(mid, side + 0.03)
    if (Math.floor(q.x) === Math.floor(mid.x) && Math.floor(q.y) === Math.floor(mid.y)) return side
  }
  return 0
}

/** Dokłada do szlaku następny odcinek planu. False, gdy planu już nie ma albo ktoś rozkopał drogę. */
function doloz(g: Game, r: Ruch, t: Train, st: Stan): boolean {
  const o = st.plan[st.i]
  if (!o) return false
  if (!g.world.mapa.sledz(() => r.nawi.istnieje(o), st.slad ?? undefined).wynik) {
    st.plan.length = st.i
    st.cel = null
    return false
  }
  const {odc} = t.motion.szlak!
  const before = bokOf(odc.at(-1))
  const after = odsuniecie(g, r, st, st.i)
  odc.push(before || after ? ({...lacznik(obok(wlot(o), before), obok(wylot(o), after)), pas: o, bok: after} as Kawalek) : o)
  st.i++
  g.motionChanged.add(t)
  return true
}

/** Tyle pól dokłada się na zapas, żeby nie wysyłać drogi po jednym */
const HURTEM = 6

function przedluz(g: Game, r: Ruch, t: Train, st: Stan, need: number): void {
  const m = t.motion
  if (reaches(m, need)) return
  const more = t.driver?.kind === 'maszynista' ? need + HURTEM : need
  while (!reaches(m, more)) {
    if (t.driver?.kind === 'gracz' && !dobierz(g, r, t, st, st.i + 2) && st.i >= st.plan.length) return
    if (!doloz(g, r, t, st)) return
  }
}

/** Gracz prowadzi: plan rośnie po odcinku, tak jak on skręca. True, gdy udało się dobrać do `n`. */
function dobierz(g: Game, r: Ruch, t: Train, st: Stan, n: number): boolean {
  while (st.plan.length < n) {
    const last = st.plan.at(-1) ?? pasOf(t.motion.szlak!.odc.at(-1)!)
    const next = r.nawi.wybierz(last, t.steer, st.kurs)
    if (!next) return false
    st.kurs = next.kurs
    if (next.kurs !== null) st.rondo = next.kurs
    if (st.i > 200) {
      st.plan.splice(0, st.i - 8)
      st.i = 8
      skonczMijac(r, t, st)
    }
    st.plan.push(next.o)
  }
  return true
}

/** Ktoś przebudował drogę: szlak zostaje do pierwszego odcinka, którego już nie ma */
function odswiez(g: Game, r: Ruch, t: Train, st: Stan): void {
  const {odc} = t.motion.szlak!
  const {wynik, slad} = g.world.mapa.sledz(() => {
    // Ulica pod kołami też się liczy: gdy to ona się zmieni, trzeba przesiąść się na jej nowy pas
    r.nawi.istnieje(pasOf(odc[t.motion.seg]!))
    return odc.findIndex((o, k) => k > t.motion.seg && !r.nawi.istnieje(pasOf(o)))
  })
  st.slad = slad
  st.sprawdz = g.time
  if (wynik < 0) return
  odc.length = wynik
  st.plan = []
  st.i = 0
  st.cel = null
  g.motionChanged.add(t)
}

// --- Skrzyżowania ---

const kluczPlyty = (p: Plyta): number => tileKey(p.x, p.y) * 2 + (p.rodzaj === 'wezel' ? 1 : 0)

/** Bliżej niż tyle dwa autobusy na skrzyżowaniu już się dotykają */
const BLISKO = 0.3
const kolizje = new WeakMap<Odcinek, WeakMap<Odcinek, boolean>>()

/** Czy dwie drogi przez skrzyżowanie się przecinają. Z tego samego pasa jedzie się jeden za drugim, więc wtedy nie. */
export function przecina(a: Odcinek, b: Odcinek): boolean {
  if (a.od === b.od) return false
  if (a.do === b.do) return true
  let known = kolizje.get(a)
  if (!known) kolizje.set(a, (known = new WeakMap()))
  let hit = known.get(b)
  if (hit !== undefined) return hit
  hit = false
  const [p, q] = [a.linia.p, b.linia.p]
  // Proste mają po dwa punkty, więc porównuje się miejsca co ćwierć pola, a nie same punkty linii
  const gesto = (o: Odcinek): Point[] => {
    const out: Point[] = []
    const n = Math.max(2, Math.ceil(o.linia.long / 0.15))
    const l = o.linia
    let i = 1
    for (let k = 0; k <= n; k++) {
      const s = (l.long * k) / n
      while (i < l.s.length - 1 && l.s[i]! < s) i++
      const f = (s - l.s[i - 1]!) / (l.s[i]! - l.s[i - 1]! || 1)
      const [u, w] = [(i - 1) * 4, i * 4]
      out.push({x: l.p[u]! + (l.p[w]! - l.p[u]!) * f, y: l.p[u + 1]! + (l.p[w + 1]! - l.p[u + 1]!) * f})
    }
    return out
  }
  if (Math.abs(p[2]! - q[2]!) < 0.4) {
    const [one, two] = [gesto(a), gesto(b)]
    hit = one.some(c => two.some(e => Math.hypot(c.x - e.x, c.y - e.y) < BLISKO * 0.85))
  }
  known.set(b, hit)
  return hit
}

function skonczMijac(r: Ruch, t: Train, st: Stan): void {
  if (!st.omija) return
  st.omija = null
  for (const [key, who] of r.mijanki) if (who === t) r.mijanki.delete(key)
  for (const [o, who] of r.mijani) if (who === t) r.mijani.delete(o)
}

function oddajWjazd(r: Ruch, t: Train, key: number): void {
  const list = r.wjazdy.get(key)
  const at = list?.findIndex(w => w.t === t) ?? -1
  if (at >= 0) list!.splice(at, 1)
  if (list && !list.length) r.wjazdy.delete(key)
}

function oddajWjazdy(r: Ruch, t: Train, st: Stan): void {
  for (const key of st.zajete.keys()) oddajWjazd(r, t, key)
  st.zajete.clear()
}

/** Zwalnia skrzyżowania, z których zjechał ostatni przegub, i te, przez które już nie zamierza jechać */
function posprzatajWjazdy(r: Ruch, t: Train, st: Stan): void {
  if (!st.zajete.size) return
  const {odc} = t.motion.szlak!
  for (const [key, o] of st.zajete) {
    if (odc.some(k => pasOf(k) === o)) continue
    oddajWjazd(r, t, key)
    st.zajete.delete(key)
  }
}

/** Czy przez skrzyżowanie właśnie przejeżdża tramwaj albo zaraz na nie wjedzie */
function tramwajNa(g: Game, p: Plyta, o: Odcinek): boolean {
  const w = g.world
  for (let i = 0; i < p.w * p.h; i++) {
    const [x, y] = [p.x + (i % p.w), p.y + Math.floor(i / p.w)]
    const mask = w.tram(x, y)
    if (!mask) continue
    for (let d = 0; d < 8; d++) {
      if (!(mask & (1 << d))) continue
      for (let far = 0; far <= 3; far++) {
        const on = g.track.on.get(tileKey(x + DX[d]! * far, y + DY[d]! * far))
        // Kto jedzie tą samą ulicą w tę samą stronę, ten jest z tyłu albo z przodu, a nie w poprzek
        if (on?.some(t => t.layer === 'tram' && t.motion.v > 0.3 && Math.cos(poseAt(t.motion).angle - o.linia.p[3]!) < 0.8)) return true
      }
    }
  }
  return false
}

/** Rondo i włączanie się na węźle: czy ktoś nadjeżdża do miejsca, w którym pasy się schodzą */
function ktosNadjezdza(r: Ruch, t: Train, o: Odcinek): Train | null {
  if (!o.ustap?.length) return null
  const end = wylot(o)
  const [cx, cy] = [Math.floor(end.x), Math.floor(end.y)]
  const seen = new Set<Train>()
  for (let dx = -2; dx <= 2; dx++)
    for (let dy = -2; dy <= 2; dy++)
      for (const b of r.na.get(tileKey(cx + dx, cy + dy)) ?? []) {
        if (b === t || seen.has(b)) continue
        seen.add(b)
        const m = b.motion
        let far = -m.d
        for (let k = m.seg; k < m.szlak!.odc.length && far < 1.2 + m.v * 0.8; k++) {
          const q = m.szlak!.odc[k]!
          far += q.linia.long
          if (o.ustap.includes(pasOf(q).do) && pasOf(q) !== o) return b
        }
      }
  return null
}

// --- Przeszkody ---

interface Zawada {
  /** Ile może jeszcze przejechać, żeby stanąć tuż za nią */
  room: number
  /** Z jaką prędkością odjeżdża w tę samą stronę; 0, gdy jedzie bokiem i zaraz pokaże cały swój bok */
  v: number
  long: number
  autobus?: Train
  tramwaj?: Train
  auto?: Auto
  pieszy?: Player
}

const ODSTEP = 0.24
/** Tyle w bok od osi własnej drogi ktoś jeszcze zawadza; sąsiedni pas jest dalej */
const W_BOK = {autobus: 0.21, tramwaj: 0.29, auto: 0.24, pieszy: 0.24} as const

function autaNa(g: Game, r: Ruch): Map<number, Auto[]> {
  if (g.tick - r.autaTick < 3) return r.auta
  r.autaTick = g.tick
  r.auta.clear()
  for (const a of g.world.autos.values()) {
    const pole = drogaPod(g.world, a.x, a.y)
    if (!pole) continue
    const key = tileKey(pole.x, pole.y)
    const here = r.auta.get(key)
    if (here) here.push(a)
    else r.auta.set(key, [a])
  }
  return r.auta
}

const PUSTO: ReadonlyMap<number, Auto[]> = new Map()
const nadAutami = (t: Train): boolean => specOf(t).lead.cechy?.includes('szczudla') ?? false

/** Rusza z zatoki albo od krawężnika i zaraz będzie na pasie */
function wraca(t: Train): boolean {
  const {szlak, seg, v} = t.motion
  return (
    v > 0 && szlak !== undefined && [seg, seg + 1].some(k => k < szlak.odc.length && bokOf(szlak.odc[k - 1]) - bokOf(szlak.odc[k]) > 0.1)
  )
}

/** Najbliższy, kto stoi na drodze przed autobusem, nie dalej niż `reach` */
function przeszkoda(g: Game, r: Ruch, t: Train, reach: number, mimo: boolean): Zawada | null {
  const m = t.motion
  const {odc} = m.szlak!
  const auta = g.world.autos.size && !nadAutami(t) ? autaNa(g, r) : PUSTO
  const buses: Train[] = []
  const cars: Auto[] = []
  const people: Player[] = []
  let from = -m.d
  for (let i = m.seg; i < odc.length && from < reach + 0.4; i++) {
    const own = odc[i]!
    const p = pasW(g, r, pasOf(own))
    // Zatoka leży już na polu obok pasa
    for (const key of own === pasOf(own) ? p.przy : new Set([...p.przy, ...pasW(g, r, own).przy])) {
      for (const o of r.na.get(key) ?? []) if (o !== t && !mimo && !buses.includes(o)) buses.push(o)
      if (!mimo) for (const o of g.track.on.get(key) ?? []) if (o.layer === 'tram' && !buses.includes(o)) buses.push(o)
      if (auta.size && !mimo) for (const a of auta.get(key) ?? []) if (!cars.includes(a)) cars.push(a)
      if (r.piesi.size) {
        const who = r.piesi.get(key)
        if (who && !people.includes(who)) people.push(who)
      }
    }
    from += segmentLength(m, i)
  }
  if (!buses.length && !cars.length && !people.length) return null
  const head = poseAt(m)
  const [hc, hs] = [Math.cos(head.angle), Math.sin(head.angle)]
  const bodies = buses.flatMap(o => {
    const line = osPojazdu(o)
    const front = line[0]!
    // Kto jedzie obok w tę samą stronę i jest z tyłu, ten czeka, a nie ja
    const ahead = (front.x - head.x) * hc + (front.y - head.y) * hs
    if (ahead < 0 && Math.cos(front.angle - head.angle) > 0.5) return []
    // Kto wyjeżdża z zatoki, ten ma pierwszeństwo, zanim jeszcze znajdzie się na pasie
    return [{o, line, bok: o.layer === 'tram' ? W_BOK.tramwaj : wraca(o) ? W_ZATOCE + 0.05 : W_BOK.autobus}]
  })
  for (let z = 0; z <= reach + 0.3; z += 0.25) {
    const p = poseAt(m, -z)
    const [c, s, h] = [Math.cos(p.angle), Math.sin(p.angle), p.z ?? 0]
    const hit = (x: number, y: number, bok: number): number | null => {
      const [dx, dy] = [x - p.x, y - p.y]
      const along = dx * c + dy * s
      return along > -0.06 && along < 0.27 && Math.abs(dy * c - dx * s) < bok ? z + along : null
    }
    for (const {o, line, bok} of bodies)
      for (const q of line) {
        if (Math.abs((q.z ?? 0) - h) > 0.4) continue
        const at = hit(q.x, q.y, bok)
        if (at === null) continue
        const cos = Math.cos(q.angle - p.angle)
        const out = {room: at - ODSTEP, v: cos > 0 && cos < 0.85 ? 0 : o.motion.v * cos, long: specOf(o).length}
        return o.layer === 'tram' ? {...out, tramwaj: o} : {...out, autobus: o}
      }
    for (const a of cars) {
      if (Math.abs((a.z ?? 0) - h) > 0.4) continue
      const at = hit(a.x, a.y, W_BOK.auto)
      const long = placeFor(autoType(a.type))
      if (at !== null) return {room: at - long / 2 - 0.16, v: Math.cos(a.angle - p.angle) * a.v, long, auto: a}
    }
    for (const w of people) {
      const at = hit(w.x, w.y, W_BOK.pieszy)
      if (at !== null) return {room: at - 0.3, v: 0, long: 0.3, pieszy: w}
    }
  }
  return null
}

// --- Zmiana pasa ---

/**
 * Czy na pasie o `bok` w prawo od własnego ktoś jest obok albo zaraz będzie. `twardo` pyta tylko o miejsce na sam autobus:
 * reszta zdąży przyhamować. `tyl` to ile pól za czołem jeszcze się liczy.
 */
function ktosObok(g: Game, r: Ruch, t: Train, bok: number, twardo: boolean, tyl = specOf(t).length): boolean {
  const p = poseAt(t.motion)
  const [c, s] = [Math.cos(p.angle), Math.sin(p.angle)]
  const {length} = specOf(t)
  const [x, y] = [p.x - s * bok, p.y + c * bok]
  const seen = new Set<Train>()
  for (let z = -3; z < length + 5; z++)
    for (const o of r.na.get(poleNr(g, x - c * z, y - s * z)) ?? []) {
      if (o === t || seen.has(o)) continue
      seen.add(o)
      const front = osPojazdu(o)[0]!
      const [dx, dy] = [front.x - x, front.y - y]
      if (Math.cos(front.angle - p.angle) < 0.3 || Math.abs(dy * c - dx * s) > Math.min(0.2, Math.abs(bok) * 0.6)) continue
      const along = dx * c + dy * s
      const behind = twardo ? 0 : brakingDistance(o.motion.v, BRAKE) + o.motion.v * 0.2
      if (along > -tyl - 0.3 - behind && along < specOf(o).length + 0.3) return true
    }
  return false
}

/** Zmiana pasa to dosztukowany kawałek, który kończy się na innym pasie, niż się zaczął */
function bokZmiany(o: Odcinek): number {
  if (o.nr >= 0 || o.krzyz || o.krag || o.wjazd !== o.wyjazd) return 0
  const [a, b] = [wlot(o), wylot(o)]
  const angle = o.linia.p[3]!
  const bok = (b.y - a.y) * Math.cos(angle) - (b.x - a.x) * Math.sin(angle)
  return Math.abs(bok) > 0.15 ? bok : 0
}

/** Na pas obok nie da się teraz wjechać: jedzie się dalej swoim i szuka drogi stamtąd */
function zostanNaPasie(g: Game, r: Ruch, t: Train, st: Stan, k: number): boolean {
  const {odc} = t.motion.szlak!
  const own = r.nawi.dalej(pasOf(odc[k]!)).find(o => prosty(o) && o.od === pasOf(odc[k + 1]!).od)
  if (!own) return false
  const goal = g.world.stations.get(t.stops[t.next] ?? -1)
  let rest: readonly Odcinek[] = []
  let cel: Stan['cel'] = null
  if (t.driver?.kind === 'maszynista') {
    const way = goal ? trasaDo(g, r, own, 0, goal, zasiegBezDrutu(t)) : 'brak-trasy'
    if (typeof way === 'string') return false
    rest = way.odc
    cel = way.cel
  }
  odc.length = k + 1
  skonczMijac(r, t, st)
  const {seg} = t.motion
  Object.assign(st, {plan: [...odc.slice(seg + 1).map(pasOf), own, ...rest], i: k - seg, cel})
  g.motionChanged.add(t)
  return true
}

// --- Wymijanie ---

/** Obok zostaje jeszcze lusterko */
const W_LEWO = -0.3
/** Tyle pól za wymijanym sprawdza się, czy nikt nie nadjeżdża */
const DALEKO_WIDAC = 9

/** Czy z tym kimś nie ma na co czekać: zaparkował albo właśnie wymienia pasażerów na cudzym przystanku */
function doOminiecia(g: Game, t: Train, z: Zawada, st: Stan): boolean {
  if (Math.abs(z.v) > 0.1 || z.pieszy || z.tramwaj) return false
  if (z.auto) return z.auto.driver === null || g.time - st.stoi > 4000
  const o = z.autobus!
  if (o.motion.v > 0) return false
  if (o.driver === null) return true
  // Na wspólnym przystanku czeka się w kolejce, a nie wyprzedza
  const goal = t.stops[t.next]
  if (o.status === 'stacja') return goal === undefined || stationOf(g, o)?.id !== goal
  return o.status !== 'czerwone' && st.stoi > 0 && g.time - st.stoi > 6000
}

/**
 * Zjazd na sąsiedni pas i powrót za tym, kto stoi. Zwraca, dokąd wolno dojechać, zanim zrobi się miejsce: nie pod sam zderzak,
 * bo stamtąd już się nie skręci. Null, gdy wyminąć się tu nie da.
 */
function omin(g: Game, r: Ruch, t: Train, st: Stan, z: Zawada): number | null {
  const m = t.motion
  const {odc} = m.szlak!
  const first = st.i - (odc.length - m.seg - 1)
  // Resztka drogi sprzed postoju albo brama zajezdni nie należy do planu
  if (first < 0) return null
  const [rear, front] = [z.room + (z.auto ? 0.16 : ODSTEP), z.room + (z.auto ? 0.16 : ODSTEP) + z.long]
  let far = segmentLength(m, m.seg) - m.d
  let start = far
  let [a, b] = [-1, -1]
  let stop = 0
  if (t.driver?.kind === 'gracz') dobierz(g, r, t, st, first + 12)
  for (let i = first; i < st.plan.length; i++) {
    const o = st.plan[i]!
    start = far
    far += o.linia.long
    if (a < 0 || far <= rear - 0.08) {
      if (far > rear - 0.08) break
      if (!prosty(o)) continue
      a = i
      stop = start
      continue
    }
    if (start >= front + 0.12) {
      b = i
      break
    }
  }
  if (a < 0 || b < 0) return null
  for (let i = a; i <= b; i++) {
    const p = pasW(g, r, st.plan[i]!)
    if (!prosty(st.plan[i]!) || (i < b && (p.przed || zaRogatka(g, p)))) return null
  }
  if (st.plan[b + 1] && !prosty(st.plan[b + 1]!) && b === a) return null
  const strefa = new Set<number>()
  for (let i = a; i <= b; i++) for (const key of pasW(g, r, st.plan[i]!).pola) strefa.add(key)
  for (const key of strefa) if ((r.mijanki.get(key) ?? t) !== t) return stop
  for (let i = a; i < Math.min(st.plan.length, b + DALEKO_WIDAC); i++) {
    const o = st.plan[i]!
    if (!prosty(o)) {
      if (i - b < 4) return stop
      break
    }
    const {pola, przy} = pasW(g, r, o)
    const [p, q] = [obok(wlot(o), W_LEWO), obok(wylot(o), W_LEWO)]
    const wDrodze = (e: Point): boolean => {
      const k = Math.max(0, Math.min(1, ((e.x - p.x) * (q.x - p.x) + (e.y - p.y) * (q.y - p.y)) / (o.linia.long * o.linia.long)))
      return Math.hypot(p.x + (q.x - p.x) * k - e.x, p.y + (q.y - p.y) * k - e.y) < 0.25
    }
    for (const key of przy) {
      if (pola.includes(key) && g.track.on.get(key)?.some(k => k.layer === 'tram')) return stop
      if (i <= b && r.auta.get(key)?.some(c => c !== z.auto && wDrodze(c))) return stop
      for (const k of r.na.get(key) ?? []) {
        if (k === t || k === z.autobus) continue
        if (i <= b && osPojazdu(k).some(wDrodze)) return stop
        // Ten z naprzeciwka musi jeszcze zdążyć wyhamować przed miejscem mijania
        const zNaprzeciwka = Math.cos(poseAt(k.motion).angle - o.linia.p[3]!) < -0.3
        if (zNaprzeciwka && k.motion.v > 0 && i - b < brakingDistance(k.motion.v, BRAKE) + 2) return stop
      }
    }
  }
  for (const key of strefa) r.mijanki.set(key, t)
  if (z.autobus) r.mijani.set(z.autobus, t)
  st.omija = {od: a, do: b, side: W_LEWO}
  utnijPrzed(g, st, m)
  g.motionChanged.add(t)
  return Infinity
}

// --- Jazda ---

interface Droga {
  speed: number
  room: number
  red: boolean
  /** To nie światło, tylko opuszczone rogatki */
  szlaban: boolean
  /** To rogatki mostu zwodzonego: przęsło idzie w górę albo już tam jest */
  most: boolean
  /** Czeka na kogoś, a nie na światło ani na koniec trasy */
  czeka: boolean
}

/** Ile od czoła do miejsca `s` na odcinku szlaku nr `k` */
function doMiejsca(m: Motion, k: number, s: number): number {
  let far = s - m.d
  for (let i = m.seg; i < k; i++) far += segmentLength(m, i)
  return far
}

/** Czy wolno wjechać za koniec odcinka `k`; pyta się o to dopiero z drogi hamowania */
function wolnoWjechac(g: Game, r: Ruch, t: Train, st: Stan, k: number, far: number): boolean {
  const m = t.motion
  const {odc} = m.szlak!
  const own = pasW(g, r, pasOf(odc[k]!))
  const next = odc[k + 1] && pasOf(odc[k + 1]!)
  if (!next) return true
  const crossing = next.krzyz && own.przed ? own.przed : null
  if (!crossing && !zaRogatka(g, own) && !next.ustap) return true
  const key = crossing ? kluczPlyty(crossing) : -1
  if (crossing && st.zajete.get(key) === next) return true
  const mimo = st.mimo > g.time
  if (!mimo) {
    if (next.ustap && ktosNadjezdza(r, t, next)) return false
    if (crossing) {
      if (r.wjazdy.get(key)?.some(w => w.t !== t && przecina(w.o, next))) return false
      if (tramwajNa(g, crossing, next)) return false
    }
    // Za skrzyżowaniem i za torami musi się zmieścić cały autobus
    let end = far + next.linia.long
    for (let i = k + 2; i < odc.length && (pasOf(odc[i]!).krzyz || zaRogatka(g, pasW(g, r, pasOf(odc[i]!)))); i++) end += odc[i]!.linia.long
    const {length} = specOf(t)
    const z = przeszkoda(g, r, t, end + length, false)
    if (z && z.v < 0.8 && z.room < end + length - 0.1 && !z.pieszy) return false
  }
  if (crossing) {
    const was = st.zajete.get(key)
    if (was) oddajWjazd(r, t, key)
    st.zajete.set(key, next)
    const list = r.wjazdy.get(key)
    if (list) list.push({t, o: next})
    else r.wjazdy.set(key, [{t, o: next}])
  }
  return true
}

/** Śliska jezdnia zwalnia każdego oprócz autobusów górskich */
function niebo(g: Game, t: Train, st: Stan): number {
  if (st.niebo.do > g.time) return st.niebo.razy
  const p = poseAt(t.motion)
  const razy = specOf(t).lead.cechy?.includes('gorski') ? 1 : (paceAt(g.world, p.x, p.y, p.z).sky?.predkosc ?? 1)
  st.niebo = {razy, do: g.time + 3000}
  return razy
}

/** Ktoś wymija tu zawalidrogę moim pasem */
function naCzolowe(r: Ruch, t: Train, key: number, o: Odcinek): boolean {
  const who = r.mijanki.get(key)
  return who !== undefined && who !== t && Math.cos(poseAt(who.motion).angle - o.linia.p[3]!) < 0
}

/** Tyle przed rogatką mostu zwodzonego staje zderzak */
const PRZED_MOSTEM = 0.12
/**
 * Ile zostało do rogatki podnoszonego mostu, gdy na ten most wjeżdża się tym odcinkiem. Null, gdy nie ma na co czekać: most
 * leży, autobus jest już za rogatką albo dzwonek zaskoczył go tak blisko, że nie zdąży wyhamować. Wtedy jedzie i zjeżdża.
 */
function doMostu(mosty: ReadonlyMap<number, Bridge>, o: Odcinek, pola: readonly number[], from: number, stopping: number): number | null {
  for (const key of pola) {
    const b = mosty.get(key)
    if (!b?.lift) continue
    const q = {x: 0, y: 0, z: 0, angle: 0}
    let s = 0
    while (s < o.linia.long && pastGate(b, naLinii(o.linia, s, q).x, q.y) <= 0) s += 0.1
    const left = from + (s || -pastGate(b, naLinii(o.linia, 0, q).x, q.y)) - PRZED_MOSTEM
    return left < -0.1 || (b.lift.to === 'dzwoni' && left < stopping * 0.85 - PRZED_MOSTEM) ? null : left
  }
  return null
}

function przejrzyj(g: Game, r: Ruch, t: Train, st: Stan, dt: number): Droga {
  const m = t.motion
  const {odc} = m.szlak!
  const spec = specOf(t)
  const stopping = brakingDistance(m.v, BRAKE)
  const step = m.v * dt
  const out: Droga = {speed: spec.speed * niebo(g, t, st), room: Infinity, red: false, szlaban: false, most: false, czeka: false}
  const maly = spec.lead.cechy?.includes('maly') ?? false
  const tempo = (p: Pas): number => (maly && p.limit <= WERTEPY ? Math.min(p.luk, poWertepach(spec.lead.cechy, p.limit)) : p.tempo)
  const reach = stopping + step + 1
  // Na łuku zwalnia się, dopóki nie wyjedzie z niego tył
  for (let i = m.seg - 1, back = m.d; i >= 0 && back < spec.length * 0.6; i--) {
    out.speed = Math.min(out.speed, tempo(pasW(g, r, pasOf(odc[i]!))))
    back += segmentLength(m, i)
  }
  const calls = wezwaniaOf(g)
  const mosty = przesla(g)
  for (let i = m.seg, from = -m.d; i < odc.length && from < reach; i++) {
    const pas = pasOf(odc[i]!)
    const p = pasW(g, r, pas)
    const most = mosty.size ? doMostu(mosty, pas, p.pola, from, stopping) : null
    if (most !== null && most < out.room) Object.assign(out, {room: Math.max(0, most), red: true, szlaban: false, most: true, czeka: false})
    if (from > 0 && r.mijanki.size && from < out.room && p.pola.some(key => naCzolowe(r, t, key, pas))) {
      out.room = Math.max(0, from - 0.15)
      out.red = false
      out.czeka = true
    }
    if (from > 0 && from < out.room && p.pola.some(key => zajetePrzezScenke(g, key))) {
      out.room = Math.max(0, from - 0.15)
      out.red = false
      out.czeka = true
    }
    const slow = tempo(p)
    if (slow < out.speed && from <= Math.max(0, stopping - brakingDistance(slow, BRAKE)) + step + 0.25) out.speed = slow
    const size = segmentLength(m, i)
    const w = odc[i + 1] ? bokZmiany(pasOf(odc[i + 1]!)) : 0
    if (
      w &&
      from + size > 0 &&
      from + size < stopping + step + 0.3 &&
      st.mimo <= g.time &&
      ktosObok(g, r, t, w, m.v === 0) &&
      !zostanNaPasie(g, r, t, st, i)
    ) {
      out.room = Math.min(out.room, Math.max(0, from + size - 0.05))
      out.czeka = true
    }
    const szlaban = zaRogatka(g, p)
    const gate = p.swiatla || szlaban || pasOf(odc[i + 1] ?? odc[i]!).krzyz || pasOf(odc[i + 1] ?? odc[i]!).ustap
    if (gate && i + 1 < odc.length) {
      // Tory tramwaju skręcają nieraz na samej jezdni, więc szlaban leży tam trochę przed polem z torem
      const zapas = szlaban && coPrzecina(g.world, tileOf(p.rogatka!).x, tileOf(p.rogatka!).y)?.layer === 'tram' ? 0.27 : 0.02
      const left = from + Math.min(p.stop, size) - zapas
      // Kto minął linię, ten zjeżdża ze skrzyżowania, a nie na nim staje
      const mine = p.przed !== null && st.zajete.get(kluczPlyty(p.przed)) === pasOf(odc[i + 1]!)
      if (left > -0.12 && left < out.room) {
        const shut = szlaban && zamkniete(g, r, p.rogatka!)
        const light = p.swiatla ? swiatlo(p.przed!.x, p.przed!.y, pas.wyjazd, g.time, calls.at(p.przed!.x, p.przed!.y, g.time)) : 'zielone'
        if (shut || light === 'czerwone' || (light === 'zolte' && left > stopping * 0.8)) {
          out.room = Math.max(0, left)
          out.red = true
          out.szlaban = shut
          if (mine) {
            oddajWjazd(r, t, kluczPlyty(p.przed!))
            st.zajete.delete(kluczPlyty(p.przed!))
          }
        } else if (left < stopping + step + 0.5 && !wolnoWjechac(g, r, t, st, i, from + size)) {
          out.room = Math.max(0, left)
          out.red = false
          out.czeka = true
        }
      }
    }
    from += size
  }
  return out
}

/** Tyle stoi się za kimś, zanim zacznie się przeciskać, i tyle to potem trwa */
const CIERPLIWOSC = 14_000
const PRZECISKANIE = 5000
/** Na puste auto nie ma co tyle czekać: kierowca liczy do dziesięciu i pasażerowie biorą sprawę w swoje ręce */
const PUSTE_AUTO = 10_000
const PIESZY_MS = 9000

export function stepBus(g: Game, t: Train, dt: number): void {
  const m = t.motion
  if (!m.szlak) return
  const r = ruchOf(g)
  const st = stanOf(r, t)
  if (st.motion !== m) stand(g, t)
  // Przebudować można też ulicę pod kimś, kto stoi bez kierowcy
  if (!st.slad?.aktualny) odswiez(g, r, t, st)
  if (m.v === 0 && st.sprawdz && st.sprawdz <= g.time && naNowyPas(g, r, t, st)) return
  if ((t.driver === null && m.v === 0) || t.waitUntil > g.time) return
  const auto = t.driver?.kind === 'maszynista'
  if (auto && m.v === 0 && !odjazd(g, r, t, st)) return

  const spec = specOf(t)
  const wants = t.driver !== null && t.throttle > 0
  if (wants) {
    m.acc = spec.acc
    if (maSzyny(g, pasW(g, r, pasOf(m.szlak.odc[m.seg]!)))) wypatrujTramwaju(g, r, t, st)
    przedluz(g, r, t, st, brakingDistance(spec.speed, BRAKE) + 3)
  }
  const d = przejrzyj(g, r, t, st, dt)
  let {speed, room, red, czeka} = d
  let brake = BRAKE
  const end = st.cel && st.i >= st.plan.length ? doMiejsca(m, m.szlak.odc.length - 1, st.cel.s) : roomAhead(m)
  if (wants && end < room) {
    room = Math.max(0, end)
    red = czeka = false
  }
  if (wants && st.bateria < Infinity) {
    const zapas = zapasPradu(g, r, t, st)
    room = Math.min(room, zapas)
    if (zapas < 0.05 && m.v === 0) powiedz(g, t, msg('Nad tą ulicą nie ma sieci, a bez niej trolejbus stoi.'), headTile(m), 'siec')
  }

  const z = przeszkoda(g, r, t, Math.min(room, brakingDistance(m.v, BRAKE) + m.v * 0.5 + 2.2), st.mimo > g.time)
  if (z && (auto || !z.pieszy)) {
    const around = wants && !st.omija && doOminiecia(g, t, z, st) ? omin(g, r, t, st, z) : null
    if (around === Infinity) return stepBus(g, t, dt)
    if (z.v > 0.8 && !z.pieszy) {
      const safe = z.room < 0.05 ? z.v * 0.6 : Math.sqrt(z.v ** 2 / 1.5 + 2 * BRAKE * Math.max(0, z.room - m.v * dt))
      if (safe < speed) {
        // Co pół pola na sekundę, żeby jazda gęsiego nie zasypywała sieci
        speed = Math.max(0.5, Math.floor(safe * 2) / 2)
        if (m.v > speed) brake = Math.min(BRAKE * 2, Math.max(BRAKE, (m.v ** 2 - z.v ** 2) / (2 * Math.max(0.05, z.room))))
      }
    } else {
      const stop = Math.max(0, around === null ? z.room : Math.min(z.room, around))
      if (stop < room) {
        room = stop
        red = false
        czeka = true
      }
      if (z.pieszy && z.room < 2.5) ustap(g, t, z.pieszy)
    }
  }
  const stojacy = czeka ? (z?.autobus ?? z?.tramwaj) : undefined
  if (stojacy && stojacy.motion.v === 0) utknalZa(g, stojacy)
  cierpliwosc(g, t, st, czeka && m.v === 0, z)
  const podZnakiem = d.most ? 'most' : d.szlaban ? 'rogatki' : 'swiatlo'
  if (auto) naCoCzeka(g, t, st, m.v > 0 || !(czeka || red) ? null : red ? podZnakiem : (z ?? 'wjazd'))

  speed = Math.floor(speed * 10) / 10
  if (room <= brakingDistance(m.v, BRAKE) + m.v * dt + (czeka && m.v === 0 ? 0.3 : 0.05)) {
    const hard = Math.min(BRAKE * 2.2, Math.max(0.5, (m.v * m.v) / (2 * Math.max(0.05, room))))
    if (m.v === 0) cel(g, t, 0, BRAKE)
    else if (m.target > 0 || hard > m.brake + 0.4) cel(g, t, 0, hard)
  } else if (wants) cel(g, t, speed, brake)
  else cel(g, t, 0, t.throttle < 0 || t.driver === null ? BRAKE : COAST)

  if (m.v === 0 && m.target === 0) {
    // W kolejce na własnym przystanku otwiera się drzwi, zamiast czekać na czoło wiaty
    const wKolejce = czeka && auto && t.status !== 'stacja' && z?.autobus?.status === 'stacja' && stationOf(g, t)?.id === t.stops[t.next]
    if ((czeka || red) && !wKolejce) halted(g, t, red)
    else if (t.status === 'jazda' || wKolejce) naMiejscu(g, t, st)
    return
  }
  if (t.status !== 'jazda') {
    t.status = 'jazda'
    tlumacz(g, t, null)
    g.trainsChanged.add(t)
  }
  const before = m.seg
  const was = m.d
  const moved = advance(m, dt)
  if (st.bateria < Infinity) zuzyj(g, r, t, st, before, was)
  if (moved || m.d !== was) {
    if (moved) {
      const n = m.szlak.odc.length
      trimTail(m, spec.length)
      if (n !== m.szlak.odc.length) posprzatajWjazdy(r, t, st)
      if (st.omija && st.i - (m.szlak.odc.length - m.seg) > st.omija.do) skonczMijac(r, t, st)
    }
    stand(g, t)
  }
  if ((g.tick + t.id) % RESYNC === 0) {
    g.motionChanged.add(t)
    g.world.moved('pociag', t)
  }
  if (m.v === 0 && !czeka && !red) naMiejscu(g, t, st)
  if (moved) tankuj(g, t, moved)
  wozLudzi(g, t, moved)
}

const RESYNC = 30

function naMiejscu(g: Game, t: Train, st: Stan): void {
  st.plan = []
  st.i = 0
  st.cel = null
  skonczMijac(ruchOf(g), t, st)
  arrive(g, t)
  if (t.driver?.kind === 'maszynista') t.waitUntil = g.time + postojMs(specOf(t).lead.cechy)
}

function cel(g: Game, t: Train, target: number, brake: number): void {
  const m = t.motion
  if (m.target === target && Math.abs(m.brake - brake) < 0.02) return
  m.target = target
  m.brake = brake
  g.motionChanged.add(t)
}

/** Kierowca trąbi na pieszego, a gdy ten naprawdę nie zamierza zejść, objeżdża go o włos */
const stojacy = new WeakMap<Player, {od: number; at: number}>()
function ustap(g: Game, t: Train, p: Player): void {
  const seen = stojacy.get(p)
  if (!seen || g.time - seen.at > 1500) stojacy.set(p, {od: g.time, at: g.time})
  else {
    seen.at = g.time
    if (g.time - seen.od > PIESZY_MS) {
      const {angle} = poseAt(t.motion)
      for (const side of [1, -1]) {
        const [x, y] = [p.x - Math.sin(angle) * 0.5 * side, p.y + Math.cos(angle) * 0.5 * side]
        if (!g.canStand(x, y) || g.world.blocked(Math.floor(x), Math.floor(y))) continue
        g.teleport(p, x, y)
        g.toast(p, 'Kierowca przestawił cię na chodnik i pokazał palcem rozkład jazdy.')
        break
      }
      stojacy.delete(p)
      return
    }
  }
  if (g.ready(p, 'trabienie', 1500)) honk(g, t, null)
}

function cierpliwosc(g: Game, t: Train, st: Stan, stuck: boolean, z: Zawada | null): void {
  if (!stuck) {
    if (t.motion.v > 0.5) st.stoi = 0
    return
  }
  st.stoi ||= g.time
  const car = z?.auto && !z.auto.driver ? z.auto : null
  // Każdy ma inną cierpliwość, żeby z korka nie ruszyli wszyscy naraz
  if (g.time - st.stoi < (car ? PUSTE_AUTO : CIERPLIWOSC + (t.id % 7) * 900)) return
  st.stoi = 0
  const [x, y] = car ? [car.x, car.y] : [0, 0]
  if (car && przestaw(g, car)) {
    const owner = g.world.players.get(car.owner)
    const n = Math.round(Math.hypot(car.x - x, car.y - y))
    if (owner)
      g.toast(
        owner,
        // W ciężarówce nie ma pasażerów, więc pchać musi szofer
        specOf(t).lead.class === 'ciezarowka'
          ? 'Ciężarówka nie mogła przejechać, więc szofer przepchnął twoje auto na bok.'
          : n < 2
            ? 'Autobus nie mógł przejechać, więc pasażerowie przestawili twoje auto na chodnik.'
            : msg('Autobus nie mógł przejechać, więc pasażerowie przepchnęli twoje auto na bok, {n} {n|pole|pola|pól} dalej.', {n}),
        'zle'
      )
    return
  }
  st.mimo = g.time + PRZECISKANIE
}

/** Krótkiego postoju nikt nie musi tłumaczyć, a przy dłuższym panel mówi, na co kierowca czeka */
function naCoCzeka(g: Game, t: Train, st: Stan, co: Zawada | 'most' | 'rogatki' | 'swiatlo' | 'wjazd' | null): void {
  if (!co) {
    st.stanal = 0
    return
  }
  st.stanal ||= g.time
  if (g.time - st.stanal < CHWILA_MS || (g.tick + t.id) % 10) return
  powiedz(
    g,
    t,
    co === 'swiatlo'
      ? msg('Czeka na zielone światło.')
      : co === 'rogatki'
        ? msg('Czeka, aż podniosą się rogatki.')
        : co === 'most'
          ? msg('Most zwodzony przepuszcza statek. Ruszy, gdy przęsło opadnie.')
          : co === 'wjazd'
            ? msg('Czeka, aż zrobi się miejsce na skrzyżowaniu.')
            : co.tramwaj
              ? msg('Przepuszcza tramwaj.')
              : co.autobus
                ? msg('Czeka, aż {drugi} z przodu odjedzie kawałek dalej.', {drugi: co.autobus.name})
                : co.auto
                  ? msg('Drogę zagradza auto. Kierowca trąbi i liczy do dziesięciu.')
                  : msg('Ktoś stoi na jezdni i ani myśli zejść.'),
    headTile(t.motion),
    undefined,
    typeof co === 'string' ? null : co.autobus
  )
}

/** Zanim tramwaj dojedzie, autobus zjeżdża do krawężnika, a potem wraca na środek pasa */
function wypatrujTramwaju(g: Game, r: Ruch, t: Train, st: Stan): void {
  if ((g.tick + t.id) % 3) return
  const m = t.motion
  const {odc} = m.szlak!
  const near = (key: number): boolean => g.track.on.get(key)?.some(o => o.layer === 'tram' && o.motion.v > 0.2) ?? false
  let seen = st.keys.some(near)
  for (let i = m.seg, far = -m.d; !seen && i < odc.length && far < 7; i++) {
    seen = pasW(g, r, pasOf(odc[i]!)).pola.some(near)
    far += segmentLength(m, i)
  }
  if (!seen) {
    const p = poseAt(m, specOf(t).length)
    for (let k = 1; !seen && k <= 3; k++)
      seen = near(tileKey(Math.floor(p.x - Math.cos(p.angle) * k), Math.floor(p.y - Math.sin(p.angle) * k)))
  }
  const was = st.tramwaj > g.time
  if (seen) st.tramwaj = g.time + 1500
  if (was !== seen && !st.omija) utnijPrzed(g, st, m)
}

// --- Trolejbus ---

/** Ktoś powiesił albo zdjął druty: trolejbusy szukają drogi od nowa */
export const drutyZmienione = (g: Game): void => void ruchOf(g).nawi.drut++
export const wersjaDrutow = (g: Game): number => ruchOf(g).nawi.drut

/** Ile jeszcze pojedzie gracz w trolejbusie, który zjechał spod sieci */
function zapasPradu(g: Game, r: Ruch, t: Train, st: Stan): number {
  const m = t.motion
  const {odc} = m.szlak!
  let far = -m.d
  for (let i = m.seg; i < odc.length; i++) {
    // Po placu zajezdni trolejbus toczy się na linie za ciągnikiem
    if (zPlacu(g, odc[i]) || r.nawi.podDrutem(pasOf(odc[i]!))) return Infinity
    far += segmentLength(m, i)
    if (far > st.bateria) return Math.max(0, st.bateria)
  }
  return Infinity
}

function zuzyj(g: Game, r: Ruch, t: Train, st: Stan, seg: number, d: number): void {
  const m = t.motion
  const o = m.szlak!.odc[m.seg]!
  const full = zasiegBezDrutu(t)
  if (zPlacu(g, o) || r.nawi.podDrutem(pasOf(o))) {
    st.bateria = full
    return
  }
  let gone = m.d - d
  for (let i = seg; i < m.seg; i++) gone += segmentLength(m, i)
  st.bateria = Math.max(0, st.bateria - gone)
}

// --- Kurs ---

/** Tyle milisekund na takt wolno szukać dróg; reszta autobusów poczeka na przystanku chwilę dłużej */
const NA_TRASY = 4
/** Po takim czasie warto sprawdzić, czy przez nową ulicę nie jest bliżej */
const SWIEZA = 4 * 60_000

type Brak = 'brak-trasy' | 'brak-pradu' | 'czekaj'

/** Droga z miejsca, w którym autobus stoi, na przystanek. Ta sama para przystanków drugi raz nic nie kosztuje. */
function trasaDo(g: Game, r: Ruch, o: Odcinek, s: number, to: Station, zasieg: number, pilne = false): Trasa | Brak {
  const {mapa} = g.world
  const key = `${o.od}:${o.do}:${to.id}${to.type}:${zasieg}`
  const known = r.trasy.get(key)
  if (known) {
    const {t} = known
    if (known.drut === r.nawi.drut && (typeof t === 'string' || t.odc.length || t.cel.s >= s - 0.05)) {
      if (known.slad.aktualny) return t
      if (typeof t !== 'string' && g.time - known.od < SWIEZA) {
        if (known.cala?.aktualny) return t
        const {wynik, slad} = mapa.sledz(() => [...t.odc, t.cel.o].every(k => r.nawi.istnieje(k)))
        known.cala = slad
        if (wynik) return t
      }
    }
    r.trasy.delete(key)
  }
  if (r.szukal.tick !== g.tick) r.szukal = {tick: g.tick, ms: 0}
  if (!pilne && r.szukal.ms > NA_TRASY) return 'czekaj'
  const began = performance.now()
  const {wynik, slad} = mapa.sledz(() => {
    const cele = celeNa(g, to)
    return r.nawi.trasa(o, s, cele, zasieg) ?? (zasieg < Infinity && r.nawi.trasa(o, s, cele) ? 'brak-pradu' : 'brak-trasy')
  })
  r.szukal.ms += performance.now() - began
  if (r.trasy.size > 20_000) r.trasy.clear()
  r.trasy.set(key, {t: wynik, slad, cala: null, drut: r.nawi.drut, od: g.time})
  return wynik
}

/** Z placu wyjeżdża się, gdy na pasie za bramą nikt nie stoi i nikt zaraz nie nadjedzie */
function ktosZaBrama(g: Game, r: Ruch, t: Train, st: Stan): boolean {
  st.stoi ||= g.time
  const twardo = g.time - st.stoi > WYPUSZCZA
  const o = pasOf(t.motion.szlak!.odc.at(-1)!)
  const [a, b] = [wlot(o), wylot(o)]
  const [c, s] = [Math.cos(o.linia.p[3]!), Math.sin(o.linia.p[3]!)]
  for (let far = -4; far <= 2; far++)
    for (const k of r.na.get(poleNr(g, a.x + c * (far + 0.5), a.y + s * (far + 0.5))) ?? []) {
      if (k === t) continue
      for (const q of osPojazdu(k)) {
        const [dx, dy] = [q.x - b.x, q.y - b.y]
        const along = dx * c + dy * s
        const przed = twardo ? 1.2 : 1.2 + brakingDistance(k.motion.v, BRAKE) + k.motion.v * 0.4
        if (Math.abs(dy * c - dx * s) < 0.24 && along > -przed && along < 0.4) return true
      }
    }
  return false
}

/** Od krawężnika rusza się, gdy obok nikt nie jedzie. Po chwili inni i tak muszą autobus wypuścić. */
const WYPUSZCZA = 8000
function nieWyjedzie(g: Game, r: Ruch, t: Train, st: Stan): boolean {
  const {odc} = t.motion.szlak!
  if (zPlacu(g, odc[t.motion.seg])) return ktosZaBrama(g, r, t, st)
  const bok = bokOf(odc.at(-1))
  if (bok < 0.1) return false
  st.stoi ||= g.time
  // Tył wyjeżdża śladem przodu, więc kto stoi za czołem, temu nic nie grozi
  return ktosObok(g, r, t, -bok, g.time - st.stoi > WYPUSZCZA, 0)
}

/** Czy pod autobusem jest jeszcze kawałek skrzyżowania */
function naPlycie(t: Train): boolean {
  const m = t.motion
  // Zaczyna od czoła i cofa się o długość autobusu
  for (let i = m.seg, zostalo = specOf(t).length - m.d; i >= 0; i--) {
    if (pasOf(m.szlak!.odc[i]!).krzyz) return true
    if (zostalo <= 0 || i === 0) return false
    zostalo -= segmentLength(m, i - 1)
  }
  return false
}

/** Kierowca rusza z przystanku. False, gdy nie ma dokąd jechać. */
function odjazd(g: Game, r: Ruch, t: Train, st: Stan): boolean {
  if (st.cel) return true
  const idle = (status: Train['status'], ms = 4000): false => {
    if (t.status !== status) {
      t.status = status
      g.trainsChanged.add(t)
    }
    t.waitUntil = g.time + ms
    // Kto nie ma dokąd jechać, nie stoi innym na pasie
    if (ms > 1000) odstaw(g, t)
    return false
  }
  if (!g.isActive(t.owner)) {
    naBocznicy(g, t)
    return idle('bocznica')
  }
  przesiej(t, id => g.world.stations.has(id))
  let goal = g.world.stations.get(t.stops[(t.next %= Math.max(1, t.stops.length))] ?? -1)
  if (!goal || t.stops.length < 2) {
    dopilnuj(g, t, true)
    powiedz(g, t, msg('W kursie zostało za mało przystanków. Ułóż go jeszcze raz.'))
    return idle('brak-trasy')
  }
  for (let left = t.stops.length - 2; left > 0 && omija(g, t, goal); left--) {
    dalej(t)
    goal = g.world.stations.get(t.stops[t.next]!)!
  }
  if (przystanekAutobusu(g, t) === goal) {
    dalej(t)
    return false
  }
  if (g.track.trip(t).postoj && !naPlycie(t) && trzymaOdstep(g, t)) return false
  utnijPrzed(g, st, t.motion)
  const o = pasOf(t.motion.szlak!.odc.at(-1)!)
  if (!r.nawi.istnieje(o) && !osadz(g, t)) {
    doGarazu(g, t, 'Ulica zniknęła mu spod kół, a obok nie było innej.', true)
    return false
  }
  const from = skad(g, t.motion)
  const way = trasaDo(g, r, from.o, from.s, goal, zasiegBezDrutu(t))
  if (way === 'czekaj') return idle(t.status, 200)
  if (typeof way === 'string') {
    dopilnuj(g, t, true)
    const key = `${way} ${goal.id} ${from.o.do} ${r.nawi.drut}`
    if (st.zbadane?.key !== key || !st.zbadane.slad.aktualny) {
      const {wynik, slad} = g.world.mapa.sledz(() => czemuNie(g, t, from.o, from.s, goal, way))
      tlumacz(g, t, wynik)
      st.zbadane = {key, slad}
    }
    return idle(way)
  }
  st.zbadane = null
  // Stoi już tam, gdzie miał dojechać, choćby przystanek go nie poznał: inaczej czekałby w nieskończoność
  if (!way.odc.length && way.cel.s - from.s < 0.1) {
    dalej(t)
    return false
  }
  if (r.mijani.has(t) || nieWyjedzie(g, r, t, st)) return idle(t.status, 300)
  Object.assign(st, {plan: [...way.odc], i: 0, cel: way.cel, stoi: 0})
  t.throttle = 1
  g.motionChanged.add(t)
  return true
}

const powiedz = (g: Game, t: Train, text: Msg, at: Point = headTile(t.motion), rada?: Powod['rada'], foe?: Train | null): void =>
  tlumacz(g, t, {text, x: at.x, y: at.y, ...(rada && {rada}), ...(foe && {drugi: ktoZagradza(g, t, foe)})})

/** Dlaczego autobus nie dojedzie do przystanku i gdzie to widać: brak drutu pokazuje pierwsze miejsce, na którym by stanął */
export function czemuNie(g: Game, t: Train, o: Odcinek, s: number, to: Station, brak: Brak): Powod {
  const {nawi} = ruchOf(g)
  const stacja = {stacja: to.name}
  if (brak !== 'brak-pradu') return {text: msg('Do przystanku {stacja} nie da się stąd dojechać ulicami', stacja), x: to.x, y: to.y}
  const n = zasiegBezDrutu(t)
  const text = n
    ? msg('W drodze do przystanku {stacja} zabraknie drutów: bateria starcza na {n} {n|pole|pola|pól}.', {...stacja, n})
    : msg('W drodze do przystanku {stacja} kończą się druty, a bez nich trolejbus stoi.', stacja)
  let prad = n
  let at: Point = to
  for (const k of nawi.trasa(o, s, celeNa(g, to))?.odc ?? []) {
    prad = nawi.podDrutem(k) ? n : prad - k.linia.long
    if (prad >= 0) continue
    at = poleOdcinka(k)
    break
  }
  return {text, x: at.x, y: at.y, rada: 'siec'}
}

/** Ulice, którymi dojedzie na przystanek, do którego właśnie ruszył */
export const ulicePrzed = (g: Game, t: Train): Point[] => stanOf(ruchOf(g), t).plan.map(o => poleOdcinka(o))

/** Od którego przystanku zacznie: ten, przy którym stoi, jest już za nim */
export function pierwszyPrzystanek(g: Game, t: Train, stops: readonly Station[]): number {
  const tu = przystanekAutobusu(g, t)
  const r = ruchOf(g)
  const {o, s} = skad(g, t.motion)
  const away = stops.flatMap((q, i) => (q === tu ? [] : [i]))
  return away.find(i => typeof trasaDo(g, r, o, s, stops[i]!, zasiegBezDrutu(t), true) !== 'string') ?? away[0] ?? 0
}

/**
 * Dlaczego nie da się dojechać z przystanku na przystanek przez cały obieg; null, gdy wszystko gra, a 'liczy', gdy minęła
 * chwila `until`. Znalezione drogi zostają w pamięci, więc następne pytanie rusza dalej.
 */
export function probaKursu(
  g: Game,
  t: Train,
  stops: readonly Station[],
  tryb: Tryb,
  first: number,
  until = Infinity
): {powod: Powod; closing: boolean; do: Station} | 'liczy' | null {
  const r = ruchOf(g)
  const kolej = obieg(stops.length, tryb)
  const zasieg = zasiegBezDrutu(t)
  let {o, s} = skad(g, t.motion)
  for (let i = first; i <= kolej.length + first; i++) {
    if (i > first + 1 && performance.now() > until) return 'liczy'
    const to = stops[kolej[i % kolej.length]!]!
    const way = trasaDo(g, r, o, s, to, zasieg, true)
    if (typeof way === 'string') return {powod: czemuNie(g, t, o, s, to, way), closing: i >= kolej.length, do: to}
    ;({o, s} = way.cel)
  }
  return null
}

/** Ulice, którymi naprawdę pojedzie kurs, na mapę. Null, gdy minęła chwila `until`: znalezione drogi zostają w pamięci. */
export function szkicUlic(g: Game, t: Train, kolej: readonly Station[], until: number): Noga[] | null {
  const r = ruchOf(g)
  const zasieg = zasiegBezDrutu(t)
  const out: Noga[] = []
  let policzone = 0
  for (const [i, z] of kolej.entries()) {
    const na = kolej[(i + 1) % kolej.length]!
    if (z === na) continue
    // Bez miejsca, w którym stanął, rusza spod głównej strony przystanku
    const byl = out.at(-1)
    const od = (byl?.na === z && staje.get(byl)) || celeNa(g, z)[0]
    const way = od && trasaDo(g, r, od.o, od.s, na, zasieg, true)
    const noga: Noga = {z, na, xy: null}
    if (way && typeof way !== 'string') {
      const pola = [...way.odc.map(o => poleOdcinka(o)).slice(0, -1), {x: na.x, y: na.y}]
      noga.xy = przerzedz([{x: z.x, y: z.y}, ...pola], 0.7).flatMap(p => [p.x, p.y])
      staje.set(noga, way.cel)
    }
    out.push(noga)
    if (++policzone > 1 && i < kolej.length - 1 && performance.now() > until) return null
  }
  return out
}
const staje = new WeakMap<Noga, Cel>()

/** Jak daleko pasami jest do przystanków; bez tych, do których nie da się dojechać. Liczy na raty. */
export function dalekoDo(g: Game, t: Train, from: Station | null, stops: readonly Station[]): Generator<void, Map<number, number>> {
  const r = ruchOf(g)
  const start = (from && celeNa(g, from)[0]?.o) ?? skad(g, t.motion).o
  const cele = new Map(stops.map(s => [s.id, celeNa(g, s)]))
  return r.nawi.przeglad(start, cele, zasiegBezDrutu(t))
}

const strona = (s: Station, d: Dir): 0 | 1 => (Math.abs(turnBetween(s.axis, d)) < 2 ? 0 : 1)

/** Które przystanki sąsiadują ze sobą po ulicach: z tego `linie` układa kursy, tak samo jak z torów */
export function* mapaUlic(g: Game, t: Train, stacje: readonly Station[]): Generator<void, Sasiedztwo[]> {
  const {nawi} = ruchOf(g)
  const cele = new Map<number, {nr: number; s: number}>()
  /** Miejsca przy krawężniku: numer przystanku razy dwa, plus 1, gdy jedzie się pod prąd jego osi */
  const krawezniki = new Map<number, Cel>()
  for (const [i, q] of stacje.entries())
    for (const cel of celeNa(g, q)) {
      const nr = i * 2 + strona(q, cel.o.wjazd)
      cele.set(cel.o.od, {nr, s: cel.s})
      const old = krawezniki.get(nr)
      if (!old || cel.kara < old.kara) krawezniki.set(nr, cel)
    }
  const out = new Map<string, Sasiedztwo>()
  for (const [nr, {o, s}] of krawezniki) {
    // Wyjeżdża się stroną, w którą się patrzy, a wjeżdża tą, od której się nadjeżdża
    for (const [na, far] of yield* nawi.sasiedzi(o, s, cele, zasiegBezDrutu(t))) {
      const [i, j] = [nr >> 1, na >> 1]
      if (i === j) continue
      const [z, w] = [(nr & 1) as 0 | 1, (1 - (na & 1)) as 0 | 1]
      const [a, b, zA, zB] = i < j ? ([i, j, z, w] as const) : ([j, i, w, z] as const)
      const key = `${a} ${b} ${zA} ${zB}`
      const old = out.get(key) ?? {a, b, zA, zB, tam: Infinity, nazad: Infinity}
      const kier = i < j ? 'tam' : 'nazad'
      out.set(key, {...old, [kier]: Math.min(old[kier], far)})
    }
    yield
  }
  return [...out.values()]
}

/** Miejsca, w których staje się na przystanku; zmieniają się tylko z drogą */
const miejsca = new WeakMap<Station, {slad: Slad; type: string | undefined; cele: Cel[]}>()
export function celeNa(g: Game, s: Station): Cel[] {
  const {mapa} = g.world
  const old = miejsca.get(s)
  if (old?.type === s.type && old?.slad.aktualny) {
    mapa.dolicz(old.slad)
    return old.cele
  }
  const {wynik, slad} = mapa.sledz(() => miejscaPrzystanku(mapa, s))
  miejsca.set(s, {slad, type: s.type, cele: wynik})
  return wynik
}

/** Przystanek, przy którym stoi autobus: czołem przy wiacie albo w kolejce za innym */
export function przystanekAutobusu(g: Game, t: Train): Station | null {
  const p = poseAt(t.motion)
  const [c, s] = [Math.cos(p.angle), Math.sin(p.angle)]
  const {length, lead} = specOf(t)
  let best: Station | null = null
  let near = Infinity
  for (const id of g.world.stationGrid.near(p.x, p.y, length + 8)) {
    const o = g.world.stations.get(id)!
    if (o.layer !== 'bus' || !stajePrzy(lead, stopTypeOf(o))) continue
    for (const cel of celeNa(g, o)) {
      const q = naLinii(cel.o.linia, cel.s, {x: 0, y: 0, z: 0, angle: 0})
      const [dx, dy] = [q.x - p.x, q.y - p.y]
      const along = dx * c + dy * s
      if (Math.cos(q.angle - p.angle) < 0.8 || Math.abs(dy * c - dx * s) > 0.45 || Math.abs(q.z - (p.z ?? 0)) > 0.4) continue
      if (along < -length * 0.7 || along > stajeDo(stopTypeOf(o)) + 0.5 || Math.abs(along) >= near) continue
      best = o
      near = Math.abs(along)
    }
  }
  return best
}

// --- Stawianie na drodze ---

/** Pas, którym dojeżdża się do początku odcinka: najchętniej prosty */
function wstecz(g: Game, o: Odcinek): Odcinek | null {
  const a = wlot(o)
  const {x, y} = zaBrama(a.x, a.y, opposite(a.d))
  const list = g.world.mapa.na(x, y).flatMap(p => p.odcinki.filter(k => k.do === o.od && k.rodzaj !== 'tramwaj' && k !== o))
  return list.toSorted((p, q) => Math.abs(p.skret) - Math.abs(q.skret))[0] ?? null
}

/**
 * Autobus o tej długości z czołem w miejscu `s` pasa `o`; bez kierowcy stoi przy krawężniku, żeby reszta mogła przejechać.
 * `zatoka` to liczba ostatnich pól, na których jest już w zatoce.
 */
export function postaw(g: Game, o: Odcinek, s: number, length: number, naBoku: boolean, zatoka = 0): Motion {
  const odc: Odcinek[] = [o]
  let covered = s
  while (covered < length + 0.1 && odc.length < 12) {
    const back = wstecz(g, odc[0]!)
    if (!back) break
    odc.unshift(back)
    covered += back.linia.long
  }
  if (covered < length + 0.1) {
    // Droga jest krótsza niż autobus, więc tył zostaje na poboczu
    const a = wlot(odc[0]!)
    const long = Math.ceil(length + 0.1 - covered)
    odc.unshift({...lacznik({...a, x: a.x - UX[a.d]! * long, y: a.y - UY[a.d]! * long}, a), pas: odc[0]!} as Kawalek)
  }
  const side = !zatoka && naBoku && odc.every(prosty) ? doKraweznika(o) : 0
  const bok = (i: number): number => (i >= odc.length - zatoka ? W_ZATOCE : side)
  const path = odc.map((k, i) =>
    bok(i) ? ({...lacznik(obok(wlot(k), i ? bok(i - 1) : side), obok(wylot(k), bok(i))), pas: pasOf(k), bok: bok(i)} as Kawalek) : k
  )
  const m = poSzlaku(path, path.length - 1, s)
  trimTail(m, length)
  return m
}

/** Czy na tym miejscu nikt nie stoi */
export function wolne(g: Game, m: Motion, length: number, t: Train | null): boolean {
  const r = ruchOf(g)
  const auta = autaNa(g, r)
  for (const p of posesBehind(m, length, 0.25)) {
    const key = poleNr(g, p.x, p.y)
    const near = (q: {x: number; y: number}, far: number): boolean => Math.hypot(q.x - p.x, q.y - p.y) < far
    for (const o of r.na.get(key) ?? []) if (o !== t && osPojazdu(o).some(q => near(q, 0.34))) return false
    if (auta.get(key)?.some(a => near(a, 0.4))) return false
  }
  return true
}

/** Wolne miejsce przy przystanku, najbliżej wiaty, a z `kto` najpierw po jego stronie ulicy. Null, gdy stoją tam już inni. */
export function miejscePrzy(g: Game, s: Station, length: number, t: Train | null, kto?: Point): Motion | null {
  const daleko = [0, 1].map(nr =>
    Math.min(
      ...celeNa(g, s).flatMap(c => {
        const q = naLinii(c.o.linia, c.s, {x: 0, y: 0, z: 0, angle: 0})
        return kto && strona(s, c.o.wjazd) === nr ? [Math.hypot(q.x - kto.x, q.y - kto.y)] : []
      })
    )
  )
  const bliska = daleko[1]! < daleko[0]! ? 1 : 0
  const nieTa = (c: Cel): number => (kto && strona(s, c.o.wjazd) !== bliska ? 1 : 0)
  const cele = celeNa(g, s).toSorted((a, b) => nieTa(a) - nieTa(b) || a.kara - b.kara)
  for (let back = 0; back <= stajeDo(stopTypeOf(s)) + 1; back += 0.5)
    for (const c of cele) {
      const at = cofnij(g, c, back)
      if (!at) continue
      const m = postaw(g, at.o, at.s, length, !t?.driver, Math.max(0, (c.zatoka ?? 0) - at.pol))
      if (wolne(g, m, length, t)) return m
    }
  return null
}

function cofnij(g: Game, {o, s}: Pick<Cel, 'o' | 's'>, back: number): {o: Odcinek; s: number; pol: number} | null {
  let left = s - back
  let pol = 0
  while (left < 0.1) {
    const prev = wstecz(g, o)
    if (!prev || prev.krzyz) return null
    o = prev
    left += prev.linia.long
    pol++
  }
  return {o, s: left, pol}
}

/** Najbliższe wolne miejsce na jezdni w okolicy pola: gdy droga zniknęła spod kół albo autobus wyjeżdża z zajezdni */
export function miejsceNaDrodze(
  g: Game,
  at: Point,
  length: number,
  t: Train | null,
  reach = 6,
  {bezTorow = false, nieTu}: {bezTorow?: boolean; nieTu?: (q: Point) => boolean} = {}
): Motion | null {
  for (let far = 0; far <= reach; far++)
    for (let dx = -far; dx <= far; dx++)
      for (let dy = -far; dy <= far; dy++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== far) continue
        const p = g.world.mapa.ziemia(at.x + dx, at.y + dy)
        if (!p || p.rodzaj === 'skrzyzowanie' || p.rodzaj === 'luk') continue
        for (const o of p.odcinki.toReversed()) {
          if (!prosty(o) || o.rodzaj === 'tramwaj') continue
          const m = postaw(g, o, Math.min(0.9, o.linia.long), length, !t?.driver)
          if (bezTorow && m.szlak!.odc.some(k => maSzyny(g, pasW(g, ruchOf(g), pasOf(k))))) continue
          if (nieTu && posesBehind(m, length, 0.25).some(nieTu)) continue
          if (wolne(g, m, length, t)) return m
        }
      }
  return null
}

/** Ten sam kierunek po przebudowie: wolne miejsce na pasie, który biegnie teraz najbliżej czoła */
function pasPodKolami(g: Game, t: Train): Motion | null {
  const p = poseAt(t.motion)
  const {length} = specOf(t)
  const {x, y} = headTile(t.motion)
  const wZatoce = t.motion.szlak!.odc.slice(0, t.motion.seg + 1).filter(o => bokOf(o) > NA_KRAWEZNIKU).length
  const miejsca: {o: Odcinek; s: number; far: number}[] = []
  for (const o of g.world.mapa.na(x, y).flatMap(k => k.odcinki)) {
    if (o.rodzaj === 'tramwaj') continue
    let best: (typeof miejsca)[number] | null = null
    for (let s = 0.05; s < o.linia.long; s += 0.1) {
      const q = naLinii(o.linia, s, {x: 0, y: 0, z: 0, angle: 0})
      const far = Math.hypot(q.x - p.x, q.y - p.y)
      if (Math.cos(q.angle - p.angle) < 0.7 || Math.abs(q.z - (p.z ?? 0)) > 0.4 || far >= (best?.far ?? 1)) continue
      best = {o, s, far}
    }
    if (best) miejsca.push(best)
  }
  for (const {o, s} of miejsca.toSorted((a, b) => a.far - b.far)) {
    const m = postaw(g, o, s, length, !t.driver, wZatoce)
    if (wolne(g, m, length, t)) return m
  }
  return null
}

/** Tyle czeka się na wolne miejsce, gdy nowy pas ktoś akurat zajmuje */
const PRZESIADKA = 2000

/** Ktoś przebudował ulicę pod stojącym autobusem. True, gdy trzeba było go przestawić. */
function naNowyPas(g: Game, r: Ruch, t: Train, st: Stan): boolean {
  st.sprawdz = 0
  const {odc} = t.motion.szlak!
  const own = odc[t.motion.seg]!
  if (zPlacu(g, own)) {
    // Plac zajezdni został ten sam, a nowy jest tylko wyjazd na ulicę
    if (odc[t.motion.seg + 1]) return false
    const {wynik} = g.world.mapa.sledz(() => naUlice(g, wylot(own)), st.slad ?? undefined)
    if (!wynik) return false
    odc.push(wynik)
    st.slad = null
    g.motionChanged.add(t)
    return true
  }
  if (r.nawi.istnieje(pasOf(own))) return false
  if (osadz(g, t)) return true
  st.sprawdz = g.time + PRZESIADKA
  return false
}

/** Droga zniknęła spod kół: autobus staje na najbliższej, jaka została */
function osadz(g: Game, t: Train): boolean {
  const m = pasPodKolami(g, t) ?? miejsceNaDrodze(g, headTile(t.motion), specOf(t).length, t)
  if (!m) return false
  przestawAutobus(g, t, m)
  return true
}

function przestawAutobus(g: Game, t: Train, m: Motion): void {
  t.motion = m
  stand(g, t)
  g.motionChanged.add(t)
  g.world.touch('pociag', t)
}

/** Stawia autobus na wolnej jezdni przy pierwszym z tych miejsc, przy którym się zmieści. False, gdy wszędzie tłok. */
export function sprowadz(g: Game, t: Train, miejsca: readonly Point[], nieTu: (q: Point) => boolean): boolean {
  for (const q of miejsca) {
    const m = miejsceNaDrodze(g, {x: Math.floor(q.x), y: Math.floor(q.y)}, specOf(t).length, t, 9, {nieTu})
    if (!m) continue
    przestawAutobus(g, t, m)
    return true
  }
  return false
}

/** Po zatrudnieniu, zwolnieniu albo zmianie kursu plan robi się od nowa */
export function nowyKurs(g: Game, t: Train): void {
  const r = ruchOf(g)
  const st = stanOf(r, t)
  if (t.motion.v === 0) utnijPrzed(g, st, t.motion)
  // Kto jedzie, ten dojeżdża do końca znanego kawałka i dopiero tam szuka nowej drogi
  skonczMijac(r, t, st)
  Object.assign(st, {plan: [], i: 0, cel: null, bateria: zasiegBezDrutu(t)})
}

/** Kierownica gracza: to, co za najbliższym odcinkiem, wybiera się od nowa */
export function skrec(g: Game, t: Train): void {
  const r = ruchOf(g)
  const st = stanOf(r, t)
  const {odc} = t.motion.szlak!
  // Z placu zajezdni jest jeden wyjazd i kierownica go nie zmieni
  const keep = Math.min(odc.length, t.motion.seg + (zPlacu(g, odc[t.motion.seg]) ? 2 : 1))
  st.i -= odc.length - keep
  odc.length = keep
  st.i = Math.max(0, st.i)
  st.plan.length = Math.min(st.plan.length, st.i)
  st.kurs = pasOf(odc[keep - 1]!).krag ? st.rondo : null
  skonczMijac(r, t, st)
  posprzatajWjazdy(r, t, st)
  g.motionChanged.add(t)
}

/** Nawrót w miejscu, na zwykłej ulicy. False, gdy jezdnia na to nie pozwala. */
export function zawroc(g: Game, t: Train): boolean {
  const r = ruchOf(g)
  const st = stanOf(r, t)
  const m = t.motion
  const own = pasOf(m.szlak!.odc[m.seg]!)
  if (!prosty(own) || own.nr >= 0) return false
  const {x, y} = headTile(m)
  const back = g.world.mapa.ziemia(x, y)?.odcinki.find(k => k.wjazd === opposite(own.wyjazd) && k.wyjazd === opposite(own.wjazd))
  if (!back) return false
  const here = {...poseAt(m), d: own.wjazd}
  const end = wylot(back)
  const [bx, by] = [DX[back.wyjazd], DY[back.wyjazd]]
  const long = bx * bx + by * by
  const far = ((end.x - here.x) * bx + (end.y - here.y) * by) / long
  const there = {x: end.x - bx * far, y: end.y - by * far, d: back.wyjazd}
  utnijPrzed(g, st, m)
  const {odc} = m.szlak!
  odc[m.seg] = {...lacznik(wlot(odc[m.seg]!), here), pas: own} as Kawalek
  m.d = odc[m.seg]!.linia.long
  odc.push(lacznik(here, there))
  if (far > 0.05) odc.push({...lacznik(there, end), pas: back} as Kawalek)
  skonczMijac(r, t, st)
  Object.assign(st, {plan: [], i: 0, cel: null})
  t.throttle = 1
  g.motionChanged.add(t)
  return true
}

/** Miejsce na chodniku po prawej stronie drzwi */
export function wysiadka(g: Game, t: Train): Point | null {
  for (const behind of [0.3, 0.8, 0.05])
    for (const side of [0.42, 0.7, -0.42]) {
      const p = poseAt(t.motion, behind)
      if (p.z) return null
      const q = {x: p.x - Math.sin(p.angle) * side, y: p.y + Math.cos(p.angle) * side}
      const [x, y] = [Math.floor(q.x), Math.floor(q.y)]
      // Peron też jest zajęty, ale właśnie po to, żeby na nim stać
      if (g.canStand(q.x, q.y) && (!g.world.blocked(x, y) || g.world.stations.has(g.world.occupied.get(tileKey(x, y)) ?? -1))) return q
    }
  return null
}

/** Kto wysiada z kierowcą, ten zostawia autobus przy krawężniku, a nie na środku pasa */
export function odstaw(g: Game, t: Train): void {
  const m = t.motion
  if (m.v > 0 || !m.szlak) return
  const {odc} = m.szlak
  if (bokOf(odc[m.seg])) return
  const own = pasOf(odc[m.seg]!)
  const parked = postaw(g, own, m.d, specOf(t).length, true)
  if (bokOf(parked.szlak!.odc[parked.seg]) && wolne(g, parked, specOf(t).length, t)) przestawAutobus(g, t, parked)
}

/** Zderzenie autobusu z autem to stłuczka, a nie wypadek kolejowy */
export function stluczkaAutobusu(g: Game, t: Train, a: Auto): void {
  honk(g, t, null)
  const driver = a.driver?.kind === 'gracz' ? g.world.players.get(a.driver.id) : undefined
  przestaw(g, a)
  if (driver && g.ready(driver, 'stluczka', 4000))
    g.toast(
      driver,
      specOf(t).lead.class === 'ciezarowka'
        ? 'Stłuczka z ciężarówką. Wina ustalona po gabarytach.'
        : msg('Stłuczka z autobusem linii {nazwa}. Wina ustalona po gabarytach.', {nazwa: t.name}),
      'zle'
    )
}
