import {buildingType} from '../../shared/catalog/buildings.ts'
import {garment} from '../../shared/catalog/ubrania.ts'
import {czynny, gotowy} from '../../shared/budowy.ts'
import {weatherIn} from '../../shared/biomy.ts'
import {type GestureId, isHuman} from '../../shared/characters.ts'
import {darkAt, DAY_MS, hourAt} from '../../shared/climate.ts'
import {roadType} from '../../shared/drogi.ts'
import {weatherNow} from '../../shared/events.ts'
import {chunkAt, distance, type Point, tileKey} from '../../shared/geo.ts'
import {type Msg, msg} from '../../shared/i18n/tlumacz.ts'
import {headTile, poseAt} from '../../shared/motion.ts'
import {frozenIn} from '../../shared/seasons.ts'
import {jest, rzadkieTeraz} from '../../shared/sekrety/daty.ts'
import {ESCAPE_SLYCHAC, filarNa, grupaBarow, odSciany, TYPY_Z_SEKRETEM, wolaZOkna, Z_DYWANEM} from '../../shared/sekrety/miejsca.ts'
import {dziwnaNazwa} from '../../shared/sekrety/nazwy.ts'
import type {Effect} from '../../shared/protocol.ts'
import type {SekretId} from '../../shared/sekrety/index.ts'
import {Terrain} from '../../shared/worldgen.ts'
import {sekret, sekretObok} from '../do/sekrety.ts'
import type {Game} from '../game.ts'
import type {Auto, Building, Player, Station, Train} from '../types.ts'
import {fleetOf} from './auta.ts'
import {zwolnij} from './hamulec.ts'
import {stationOf} from './passengers.ts'
import {chasesOf} from './policja.ts'
import {jedzieObok, najblizej, pieszo, poTorach, poWodzie, pusc, stepZjawy, zPowrotem} from './sekrety-zjawy.ts'

/**
 * Easter eggi z listy `shared/sekrety/swiat.ts`, które dzieją się w świecie. Serwer patrzy raz na sekundę i tylko tam, gdzie
 * ktoś jest: sprawdza warunek, wpisuje odkrycie i mówi wszystkim obok, co mają zobaczyć. Obraz robi `client/cechy/sekrety-swiat.ts`.
 *
 * Niczego tu nie wolno zablokować ani opłacić: pociąg co najwyżej zwalnia na dwie i pół sekundy, a jedyne pieniądze to
 * złotówka od złotej rybki.
 */

interface Stan {
  /** Kiedy znowu wolno: nazwa rzeczy -> chwila */
  gotowe: Map<string, number>
  /** Ile sekund z rzędu trwa coś, na co trzeba poczekać */
  trwa: Map<string, number>
  /** Gdzie kto był przed sekundą i w jakim aucie siedział */
  byl: Map<number, {x: number; y: number; auto: number | null}>
  /** Okrążenia pałacu: suma kątów */
  kolka: Map<number, {kat: number; suma: number}>
  /** Czy pociąg stał przy ostatnim spojrzeniu: 'stacja', 'stoi' albo 'jedzie' */
  pociagi: Map<number, 'stacja' | 'stoi' | 'jedzie'>
  /** Kto ostatnio machał i tańczył */
  macha: Map<number, number>
  tanczy: Map<number, number>
  /** Kto stoi przy filarze i gdzie był takt temu */
  przyFilarze: {p: Player; filar: Point; x: number; y: number}[]
  /** Komu w tym oknie przejechało już coś rzadkiego */
  widzieli: Map<string, Set<number>>
}
const stany = new WeakMap<Game, Stan>()
const stanOf = (g: Game): Stan => {
  let s = stany.get(g)
  if (!s)
    stany.set(
      g,
      (s = {
        gotowe: new Map(),
        trwa: new Map(),
        byl: new Map(),
        kolka: new Map(),
        pociagi: new Map(),
        macha: new Map(),
        tanczy: new Map(),
        przyFilarze: [],
        widzieli: new Map()
      })
    )
  return s
}

/** True najwyżej raz na `ms`; przy okazji zajmuje kolejkę */
function wolno(g: Game, co: string, ms: number): boolean {
  const {gotowe} = stanOf(g)
  if ((gotowe.get(co) ?? 0) > g.time) return false
  gotowe.set(co, g.time + ms)
  return true
}

/** True dokładnie raz, gdy warunek trwa `sekund` z rzędu */
function trwa(g: Game, co: string, warunek: boolean, sekund: number): boolean {
  const map = stanOf(g).trwa
  if (!warunek) {
    map.delete(co)
    return false
  }
  const n = (map.get(co) ?? 0) + 1
  map.set(co, n)
  return n === sekund
}

type Dziw = Omit<Extract<Effect, {t: 'dziw'}>, 't' | 'co' | 'x' | 'y'>
export const dziw = (g: Game, co: SekretId, x: number, y: number, o: Dziw = {}): void =>
  g.out.chunk(chunkAt(Math.floor(x), Math.floor(y)), 'efekt', {t: 'dziw', co, x, y, ...o})

/** Zapowiedź tylko dla tych, którzy stoją w pobliżu */
function megafonObok(g: Game, text: Msg, x: number, y: number, far: number): void {
  for (const {player} of g.sessions.values()) if (distance(player.x, player.y, x, y) <= far) g.out.player(player.id, 'megafon', text)
}

function* obok(g: Game, x: number, y: number, far: number): Generator<Player> {
  for (const p of g.playersNear(x, y, far)) if (distance(p.x, p.y, x, y) <= far) yield p
}

const srodek = (b: Building): Point => {
  const {size} = buildingType(b.type)
  return {x: b.x + size / 2, y: b.y + size / 2}
}
const pieszy = (p: Player): boolean => p.riding === null && p.auto === null && p.statek === null
const naGlowie = (p: Player): string | undefined => (isHuman(p.look) ? p.look.wear.glowa : undefined)
const pada = (g: Game, x: number, y: number): boolean =>
  weatherIn(g.world.biome(Math.floor(x), Math.floor(y)), weatherNow(g.time)).rain > 0.25
const noc = (g: Game): boolean => darkAt(hourAt(g.time)) > 0.5

/** Auto, które ten gracz prowadzi */
function prowadzi(g: Game, p: Player): Auto | null {
  const a = p.auto === null ? undefined : g.world.autos.get(p.auto)
  return a?.driver?.kind === 'gracz' && a.driver.id === p.id ? a : null
}

// --- Budynki ---

const TRZY_KOLKA = Math.PI * 6
/** Dalej od pałacu to już nie jazda w kółko, tylko wycieczka */
const PLAC_MANEWROWY = 11

function budynek(g: Game, p: Player, b: Building, stoi: boolean, auto: Auto | null): void {
  const {x, y} = srodek(b)
  const far = odSciany(b, p.x, p.y)
  const na = pieszy(p)
  switch (b.type) {
    case 'piza':
      if (trwa(g, `wieza${p.id}`, na && stoi && far < 0.75, 2) && wolno(g, `wieza-b${b.id}`, 12_000)) {
        dziw(g, 'wieza', x, y, {id: b.id, kto: p.id})
        sekretObok(g, 'wieza', x, y)
      }
      return
    case 'pierog':
      if (na && far < 4 && naGlowie(p) === 'hat:pierog' && wolno(g, `poklon${b.id}`, 9000)) {
        dziw(g, 'poklon', x, y, {id: b.id, kto: p.id})
        sekretObok(g, 'poklon', x, y)
      }
      return
    case 'pekin': {
      const {kolka} = stanOf(g)
      if (!auto || far > PLAC_MANEWROWY) {
        kolka.delete(p.id)
        return
      }
      const kat = Math.atan2(p.y - y, p.x - x)
      const k = kolka.get(p.id) ?? {kat, suma: 0}
      // Najkrótsza różnica kątów: przez sekundę nikt nie objedzie połowy pałacu
      k.suma += ((kat - k.kat + Math.PI * 3) % (Math.PI * 2)) - Math.PI
      k.kat = kat
      kolka.set(p.id, k)
      if (Math.abs(k.suma) < TRZY_KOLKA) return
      kolka.delete(p.id)
      dziw(g, 'prawko', p.x, p.y, {kto: p.id, id: auto.id})
      sekretObok(g, 'prawko', p.x, p.y)
      return
    }
    case 'muzeumdinozaurow':
      wypuscSzkielet(g, b)
      return
    case 'atomowka':
      if (noc(g) && far < 5) sekret(g, p, 'grzyby')
      return
    case 'escape':
      if (far < ESCAPE_SLYCHAC && wolaZOkna(b, g.time) !== null) sekret(g, p, 'escape')
      return
    case 'barmleczny':
    case 'pub':
      if (far < 7 && grupaBarow(b, wokolBary(g, b)).length > 1) sekret(g, p, 'szyldy')
      return
    case 'syrenka':
      for (const id of g.world.statekGrid.near(x, y, 9)) {
        const s = g.world.statki.get(id)!
        if (s.sunk || s.hauled || distance(s.x, s.y, x, y) > 9) continue
        sekretObok(g, 'syrenka', x, y)
        return
      }
      return
    default:
      if (Z_DYWANEM.has(b.type) && p.gear === 'traktorek' && na && far < 1.3 && wolno(g, `dywan${p.id}`, 25_000)) {
        dziw(g, 'dywan', p.x, p.y, {kto: p.id, id: b.id})
        sekretObok(g, 'dywan', p.x, p.y)
      }
  }
}

function* wokolBary(g: Game, b: Building): Generator<Building> {
  for (const id of g.world.buildingGrid.near(b.x, b.y, 4)) {
    const o = g.world.buildings.get(id)!
    if (gotowy(o)) yield o
  }
}

/** Raz na noc z każdego muzeum. Wychodzi po zmroku, a drogi ma tyle, żeby zdążyć przed świtem. */
function wypuscSzkielet(g: Game, b: Building): void {
  const hour = hourAt(g.time)
  if (hour < 22 && hour > 1.5) return
  // Noc zaczyna się przed północą, a kończy po niej, więc liczy się doba od południa
  if (!wolno(g, `szkielet${b.id}`, DAY_MS * 0.6)) return
  szkielet(g, b)
}

const KOSCI = 0.9
function szkielet(g: Game, b: Building): boolean {
  const {size} = buildingType(b.type)
  const s = srodek(b)
  const drzwi = najblizej(s.x, s.y, size, (x, y) => odSciany(b, x + 0.5, y + 0.5) > 0 && g.canStand(x + 0.5, y + 0.5))
  const droga = drzwi && pieszo(g, drzwi, 12, 44)
  if (!droga) return false
  pusc(g, 'szkielet', zPowrotem(droga), KOSCI)
  return true
}

// --- Auta ---

const MOKRO = 'wanna'
function autem(g: Game, p: Player, a: Auto): void {
  const w = g.world
  const [x, y] = [Math.floor(a.x), Math.floor(a.y)]
  if (a.type === MOKRO && pada(g, a.x, a.y)) sekretObok(g, 'kapiel', a.x, a.y)
  if (a.type === 'strazak' && trwa(g, `salut${p.id}`, a.siren && w.road(x, y) !== 0 && Math.abs(a.v) > 0.5, 3))
    sekretObok(g, 'salut-strazy', a.x, a.y)
  const szybko = w.road(x, y) !== 0 && roadType(w.surface(x, y)).limit >= 9
  if (a.type === 'meleks' && trwa(g, `meleks${p.id}`, (szybko || (a.z ?? 0) > 0.3) && Math.abs(a.v) > 0.8, 4))
    sekretObok(g, 'meleks', a.x, a.y)
  if (a.type === 'smieciarka') {
    const hour = hourAt(g.time)
    if (hour > 5.8 && hour < 6.7 && domyObok(g, a.x, a.y, 7) && wolno(g, `pobudka${a.id}`, 20_000)) {
      dziw(g, 'pobudka', a.x, a.y, {id: a.id})
      sekretObok(g, 'pobudka', a.x, a.y)
    }
  }
}

function domyObok(g: Game, x: number, y: number, far: number): Building | null {
  for (const id of g.world.buildingGrid.near(x, y, far)) {
    const b = g.world.buildings.get(id)!
    if ((b.people ?? 0) > 0 && gotowy(b) && odSciany(b, x, y) < far) return b
  }
  return null
}

/** Radiowóz mija cukiernię: pięć sekund przerwy, raz na pościg i na jedno auto */
const PRZERWA_MS = 5000
const poPaczku = new WeakMap<object, Set<number>>()
function cukiernie(g: Game): void {
  for (const c of chasesOf(g).values()) {
    const byli = poPaczku.get(c) ?? new Set<number>()
    poPaczku.set(c, byli)
    for (const a of c.cars) {
      if (byli.has(a.id)) continue
      const patrol = fleetOf(g).trips.get(a.id)?.patrol
      if (!patrol) continue
      for (const id of g.world.buildingGrid.near(a.x, a.y, 5)) {
        const b = g.world.buildings.get(id)!
        if (b.type !== 'cukiernia' || !gotowy(b) || odSciany(b, a.x, a.y) > 3.5) continue
        byli.add(a.id)
        patrol.ogluszony = Math.max(patrol.ogluszony, g.time + PRZERWA_MS)
        dziw(g, 'cukiernia', a.x, a.y, {id: a.id})
        sekretObok(g, 'cukiernia', a.x, a.y)
        break
      }
    }
  }
}

// --- Ubrania i rzeczy ---

/** Tak daleko przed pociągiem widać z kabiny czapkę */
const WIDAC_CZAPKE = 11
function semaforNaGlowie(g: Game, p: Player): void {
  for (const id of g.world.trainGrid.near(p.x, p.y, WIDAC_CZAPKE)) {
    const t = g.world.trains.get(id)
    if (!t || t.driver?.kind !== 'maszynista' || t.motion.v < 2.4 || t.layer === 'bus') continue
    const at = poseAt(t.motion)
    const [dx, dy] = [p.x - at.x, p.y - at.y]
    const przed = dx * Math.cos(at.angle) + dy * Math.sin(at.angle)
    const bok = Math.abs(dy * Math.cos(at.angle) - dx * Math.sin(at.angle))
    if (przed < 1 || przed > WIDAC_CZAPKE || bok > 2.2 || !wolno(g, `semafor${t.id}`, 180_000)) continue
    zwolnij(g, t)
    dziw(g, 'semafor', at.x, at.y, {id: t.id, kto: p.id})
    sekretObok(g, 'semafor', p.x, p.y)
    return
  }
}

const LAKA: ReadonlySet<number> = new Set([Terrain.GRASS, Terrain.FIELD, Terrain.HILL])
/** Tyle sekund krowa idzie, zanim stanie przy wianku */
const DOCHODZI = 9
/** Gniazdo na głowie: średnio raz na tyle sekund coś się w nim rusza */
const WYKLUWA = 420

function wCzapce(g: Game, p: Player, czapka: string): void {
  const w = g.world
  const [x, y] = [Math.floor(p.x), Math.floor(p.y)]
  switch (czapka) {
    case 'hat:semafor':
      semaforNaGlowie(g, p)
      return
    case 'hat:wianek':
      // Krowy muszą mieć skąd przyjść i nie chodzą po mieście
      if (!LAKA.has(w.kind(x, y)) || w.townAt(x, y)) return
      if (wolno(g, `krowy${p.id}`, 8000)) dziw(g, 'krowy', p.x, p.y, {kto: p.id})
      if (trwa(g, `krowy${p.id}`, true, DOCHODZI)) sekretObok(g, 'krowy', p.x, p.y)
      return
    case 'hat:konduktor':
      for (const id of w.stationGrid.near(p.x, p.y, 5)) {
        const s = w.stations.get(id)!
        if (distance(s.x + 0.5, s.y + 0.5, p.x, p.y) > 4.5 || !Object.values(s.waiting).some(n => n >= 1)) continue
        if (wolno(g, `bileciki${p.id}`, 7000)) dziw(g, 'bileciki', p.x, p.y, {kto: p.id, id: s.id})
        sekretObok(g, 'bileciki', p.x, p.y)
        return
      }
      return
    case 'hat:garnek':
      if (pada(g, p.x, p.y)) sekretObok(g, 'garnek', p.x, p.y, 8)
      return
    case 'hat:gniazdo':
      if (g.random() < 1 / WYKLUWA && wolno(g, `piskle${p.id}`, 180_000)) piskle(g, p)
      return
  }
}

function piskle(g: Game, p: Player): void {
  dziw(g, 'piskle', p.x, p.y, {kto: p.id})
  sekretObok(g, 'piskle', p.x, p.y)
}

/** Kto ma w kieszeni sztuczną szczękę i stanie pod domem, do tego wychodzi właścicielka */
function szczeka(g: Game, p: Player, stoi: boolean): void {
  if (!p.pocket.szczeka) return
  const dom = stoi && pieszy(p) ? domyObok(g, p.x, p.y, 3) : null
  if (!trwa(g, `szczeka${p.id}`, dom !== null, 2) || !wolno(g, `szczeka-e${p.id}`, 120_000)) return
  const s = srodek(dom!)
  dziw(g, 'szczeka', s.x, s.y, {kto: p.id, id: dom!.id})
  sekretObok(g, 'szczeka', p.x, p.y)
}

// --- Woda ---

/** Średnio co tyle sekund ktoś nad rzeką widzi lodówkę, a nad jeziorem potwora; w nocy i we mgle potwór wychodzi chętniej */
const LODOWKA = 200
const POTWOR = 300
function nadWoda(g: Game, p: Player): void {
  const w = g.world
  const obok = najblizej(p.x, p.y, 5, (x, y) => w.kind(x, y) === Terrain.RIVER || w.kind(x, y) === Terrain.LAKE)
  if (!obok || frozenIn(w.biome(obok.x, obok.y), g.time)) return
  if (w.kind(obok.x, obok.y) === Terrain.RIVER) {
    if (g.random() < 1 / LODOWKA) lodowka(g, p)
  } else {
    const mgla = weatherNow(g.time).fog > 0.4 || noc(g)
    if (g.random() < (mgla ? 3 : 1) / POTWOR) potwor(g, p)
  }
}

function lodowka(g: Game, p: Player): boolean {
  if (jedzieObok(g, 'lodowka', p.x, p.y, 50)) return false
  const droga = poWodzie(g, p.x, p.y, Terrain.RIVER, 12)
  if (!droga) return false
  pusc(g, 'lodowka', droga, 0.75, 9)
  return true
}

function potwor(g: Game, p: Player): boolean {
  if (jedzieObok(g, 'potwor', p.x, p.y, 60)) return false
  const droga = poWodzie(g, p.x, p.y, Terrain.LAKE, 5)
  if (!droga) return false
  // Popłynie tam i z powrotem, żeby dało się zdążyć z aparatem
  const petla = zPowrotem(droga)
  while (petla.dirs.length < 40) petla.dirs = [...petla.dirs, ...petla.dirs]
  pusc(g, 'potwor', petla, 0.55, 0)
  return true
}

const BILET_BUBBLE_MS = 240_000
/** Jedzie jako pasażer i ma przy sobie bilet wyłowiony z wody */
function kontrola(g: Game, p: Player): void {
  const t = p.riding === null ? undefined : g.world.trains.get(p.riding)
  const jedzie = !!t && t.driver?.kind === 'maszynista' && t.motion.v > 0.5 && p.fish.bilet !== undefined
  if (!trwa(g, `bilet${p.id}`, jedzie, 4) || !wolno(g, `bilet-e${p.id}`, BILET_BUBBLE_MS)) return
  dziw(g, 'bilet87', p.x, p.y, {kto: p.id, id: t!.id})
  sekret(g, p, 'bilet87')
}

// --- Nazwy i przystanki ---

const SPIKER_MS = 150_000

function przystanek(g: Game, p: Player, s: Station): void {
  const far = distance(s.x + 0.5, s.y + 0.5, p.x, p.y)
  const nazwa = dziwnaNazwa(s.name)
  if (nazwa === 'koluszki' && far < 7) {
    if (wolno(g, `koluszki${p.id}`, SPIKER_MS)) przesiadka(g, s, p)
    sekret(g, p, 'koluszki')
  }
  if (nazwa === 'filar' && far < 9) {
    const filar = filarNa(s)
    stanOf(g).przyFilarze.push({p, filar, x: p.x, y: p.y})
  }
  if (jest('trzynasty', g.time) && far < 6) sekret(g, p, 'trzynasty')
}

const przesiadka = (g: Game, s: Station, p: Player): void =>
  g.out.player(p.id, 'megafon', msg('Stacja {nazwa}. Proszę się przesiąść. Dokądkolwiek.', {nazwa: s.name}))

/** Przejście przez filar sprawdza się co takt, bo trwa krócej niż sekundę */
function filary(g: Game): void {
  for (const f of stanOf(g).przyFilarze) {
    const {p, filar} = f
    const [dx, dy] = [p.x - f.x, p.y - f.y]
    const long = Math.hypot(dx, dy)
    if (long > 0.01 && long < 3 && pieszy(p)) {
      const t = Math.max(0, Math.min(1, ((filar.x - f.x) * dx + (filar.y - f.y) * dy) / (long * long)))
      if (distance(f.x + dx * t, f.y + dy * t, filar.x, filar.y) < 0.24 && wolno(g, `filar${p.id}`, 2500)) {
        dziw(g, 'filar', filar.x, filar.y, {kto: p.id})
        sekretObok(g, 'filar', filar.x, filar.y)
      }
    }
    f.x = p.x
    f.y = p.y
  }
}

const SZOK: readonly Msg[] = [
  msg('Już? Przecież miał być opóźniony!'),
  msg('Przed czasem? Sprawdź zegar na wieży.'),
  msg('Nie zdążyłem się spóźnić!')
]

function pociag(g: Game, t: Train): void {
  const {pociagi} = stanOf(g)
  const teraz = t.status === 'stacja' ? 'stacja' : t.motion.v > 0.15 ? 'jedzie' : 'stoi'
  const przed = pociagi.get(t.id)
  pociagi.set(t.id, teraz)
  const nazwa = dziwnaNazwa(t.name)
  const {x, y} = headTile(t.motion)
  if (nazwa === 'ciuchcia') sekretObok(g, 'ciuchcia', x, y, 9)
  if (t.layer === 'rail') {
    if (jest('urodziny', g.time)) sekretObok(g, 'urodziny', x, y, 9)
    if (jest('paczki', g.time)) sekretObok(g, 'paczki', x, y, 9)
  }
  if (przed === undefined || przed === teraz) return
  if (teraz === 'jedzie' && nazwa === 'maluch') rozrusznik(g, x, y, t.id)
  if (teraz !== 'stacja') return
  if (nazwa === 'opozniony') {
    const s = stationOf(g, t)
    const at = s ?? {x, y}
    dziw(g, 'opozniony', at.x + 0.5, at.y + 0.5, {id: t.id, text: SZOK[Math.floor(g.random() * SZOK.length)]!})
    if (wolno(g, `opozniony${t.id}`, 60_000))
      megafonObok(g, msg('Pociąg „{nazwa}” przyjechał przed czasem. Przepraszamy za zaskoczenie.', {nazwa: t.name}), at.x, at.y, 14)
    sekretObok(g, 'opozniony', at.x, at.y)
  }
  if (jest('punktualny', g.time)) dziw(g, 'punktualny', x + 0.5, y + 0.5, {id: t.id})
}

function rozrusznik(g: Game, x: number, y: number, id: number): void {
  dziw(g, 'maluch', x + 0.5, y + 0.5, {id})
  sekretObok(g, 'maluch', x, y)
}

// --- Razem z innymi ---

function czapki(g: Game, p: Player, czapka: string): void {
  const tacy: Player[] = []
  for (const o of obok(g, p.x, p.y, 4)) if (pieszy(o) && naGlowie(o) === czapka) tacy.push(o)
  if (tacy.length < 3) return
  for (const o of tacy) sekret(g, o, 'czapki')
  const g0 = garment(czapka)
  // Zlot tej samej czapki ogłasza się raz na kwadrans, a dwóch różnych nie od razu po sobie
  if (!g0 || (stanOf(g).gotowe.get('zlot') ?? 0) > g.time || !wolno(g, `zlot${czapka}`, 900_000)) return
  wolno(g, 'zlot', 120_000)
  g.out.all('megafon', msg('Zlot czapek: {co}. Wstęp tylko w takiej samej.', {co: msg(g0.name)}))
  dziw(g, 'czapki', p.x, p.y, {kto: p.id})
}

function ognisko(g: Game, p: Player): void {
  for (const id of g.world.ozdobaGrid.near(p.x, p.y, 4)) {
    const o = g.world.ozdoby.get(id)!
    if (o.type !== 'ognisko' || o.off || distance(o.x, o.y, p.x, p.y) > 3.6) continue
    const przy = [...obok(g, o.x, o.y, 3.6)].filter(pieszy)
    if (przy.length < 4 || !wolno(g, `gitara${o.id}`, 8000)) return
    dziw(g, 'gitara', o.x, o.y, {id: o.id})
    sekretObok(g, 'gitara', o.x, o.y, 6)
    return
  }
}

const RAZEM_MS = 9000
/** Gracz pokazał gest: machanie z pociągu do pociągu i taniec w piątkę */
export function gestSekretu(g: Game, p: Player, id: GestureId): void {
  const {macha, tanczy} = stanOf(g)
  if (id === 'macha') {
    macha.set(p.id, g.time)
    const mine = p.riding === null ? undefined : g.world.pojazd(p.riding)
    if (!mine || mine.motion.v < 0.5) return
    for (const o of obok(g, p.x, p.y, 9)) {
      if (o === p || o.riding === null || o.riding === p.riding || g.time - (macha.get(o.id) ?? 0) > RAZEM_MS) continue
      const his = g.world.pojazd(o.riding)
      if (!his || his.motion.v < 0.5 || !wolno(g, `serduszka${Math.min(p.id, o.id)}:${Math.max(p.id, o.id)}`, 6000)) continue
      dziw(g, 'serduszka', (p.x + o.x) / 2, (p.y + o.y) / 2, {kto: p.id, kto2: o.id})
      sekret(g, p, 'serduszka')
      sekret(g, o, 'serduszka')
    }
  }
  if (id !== 'tanczy') return
  tanczy.set(p.id, g.time)
  const razem = [...obok(g, p.x, p.y, 6)].filter(o => pieszy(o) && g.time - (tanczy.get(o.id) ?? 0) < RAZEM_MS)
  if (razem.length < 5 || !wolno(g, `dyskoteka${tileKey(Math.floor(p.x / 12), Math.floor(p.y / 12))}`, 26_000)) return
  const x = razem.reduce((s, o) => s + o.x, 0) / razem.length
  const y = razem.reduce((s, o) => s + o.y, 0) / razem.length
  dziw(g, 'dyskoteka', x, y)
  for (const o of razem) sekret(g, o, 'dyskoteka')
  sekretObok(g, 'dyskoteka', x, y)
}

// --- Rzeczy, które robi gracz ---

/** Śnieżka albo woda spadła tutaj; jeśli pod walec, to już jest naleśnik */
export function spadlo(g: Game, what: 'sniezka' | 'pomidor' | 'woda', x: number, y: number): void {
  if (what !== 'sniezka') return
  for (const id of g.world.autoGrid.near(x, y, 2)) {
    const a = g.world.autos.get(id)!
    if (a.type !== 'walec' || distance(a.x, a.y, x, y) > 1.3) continue
    dziw(g, 'nalesnik', a.x, a.y, {id: a.id})
    sekretObok(g, 'nalesnik', a.x, a.y)
    return
  }
}

/** Złota rybka: bogactwo w walucie, jaką miała przy sobie */
export function rybkaSpelnia(g: Game, p: Player): void {
  g.earn(p, 1)
  dziw(g, 'zyczenie', p.x, p.y, {kto: p.id})
  g.toast(p, 'Życzenie: bogactwo. Spełnione: 1 zł.', 'dobrze')
  sekret(g, p, 'zyczenie')
}

const LISTY: readonly Msg[] = [
  msg('„Będę na obiad. Mam drobne opóźnienie. Zdzisław, maszynista, 1994”'),
  msg('„Kochanie, to już ostatni przystanek. Piszę tak od 1988. Zdzisław”'),
  msg('„Proszę nie czekać z kolacją. Ani z emeryturą. Maszynista Zdzisław”'),
  msg('„Stoję pod semaforem od jedenastu lat. Jest czerwony. Pozdrawiam, Zdzisław”')
]
export function listWButelce(g: Game, p: Player): void {
  dziw(g, 'list', p.x, p.y, {kto: p.id, text: LISTY[Math.floor(g.random() * LISTY.length)]!})
  sekret(g, p, 'list')
}

const POZUJE = 9
const POTWOR_WIDAC = 16
/** Ktoś zrobił zdjęcie. Dwóm modelom to nie w smak: jeden pluje, a drugi zawsze wychodzi rozmazany. */
export function zdjecieSekretu(g: Game, p: Player): void {
  for (const id of g.world.buildingGrid.near(p.x, p.y, POZUJE)) {
    const b = g.world.buildings.get(id)!
    if (b.type !== 'merlion' || !gotowy(b) || odSciany(b, p.x, p.y) > POZUJE) continue
    const {x, y} = srodek(b)
    dziw(g, 'lwiorybka', x, y, {id: b.id, kto: p.id})
    sekret(g, p, 'lwiorybka')
    break
  }
  const z = jedzieObok(g, 'potwor', p.x, p.y, POTWOR_WIDAC)
  if (z) sekret(g, p, 'potwor')
}

/** Sekrety, które zgłasza ekran, ale tylko w jeden dzień w roku */
export const naEkranieTeraz = (g: Game, id: SekretId): boolean => id !== 'wigilia' || jest('wigilia', g.time)

// --- Daty i rzadkie ---

const SANIE = 90
function swietoPrzy(g: Game, p: Player): void {
  const w = g.world
  if (jest('prima', g.time))
    for (const id of w.signalGrid.near(p.x, p.y, 7)) {
      const s = w.signals.get(id)
      if (!s || s.strzalka || distance(s.x, s.y, p.x, p.y) > 7) continue
      sekret(g, p, 'prima')
      break
    }
  if (jest('mikolajki', g.time) && g.random() < 1 / SANIE) sanie(g, p)
  if (jest('dyngus', g.time) && pieszy(p) && w.townAt(Math.floor(p.x), Math.floor(p.y)) && g.random() < 1 / 45)
    if (wolno(g, `dyngus${p.id}`, 30_000)) wiadro(g, p)
}

function sanie(g: Game, p: Player): boolean {
  const droga = jedzieObok(g, 'mikolajki', p.x, p.y, 45) ? null : poTorach(g, p.x, p.y)
  if (droga) pusc(g, 'mikolajki', droga, 4.2, 11)
  return droga !== null
}

/** Ktoś z wiadrem podbiega i chlusta */
function wiadro(g: Game, p: Player): void {
  dziw(g, 'dyngus', p.x, p.y, {kto: p.id})
  sekret(g, p, 'dyngus')
}

function pociagZjawa(g: Game, co: 'zloty' | 'przyszlosc', p: Player): boolean {
  const droga = poTorach(g, p.x, p.y, 16, 44)
  if (!droga) return false
  pusc(g, co, droga, co === 'zloty' ? 5 : 8, 13)
  return true
}

function ufo(g: Game, p: Player): boolean {
  const w = g.world
  const laka = (x: number, y: number): boolean =>
    LAKA.has(w.kind(x, y)) && !w.blocked(x, y) && !w.road(x, y) && !w.rail(x, y) && !w.tram(x, y) && distance(x, y, p.x, p.y) > 2.5
  const at = najblizej(p.x, p.y, 9, laka)
  if (!at) return false
  dziw(g, 'ufo', at.x + 0.5, at.y + 0.5)
  sekretObok(g, 'ufo', at.x, at.y)
  return true
}

/** W oknie rzadkiego zdarzenia każdy, kto gra i ma je gdzie zobaczyć, widzi je raz */
function rzadkie(g: Game, p: Player): void {
  const {widzieli} = stanOf(g)
  for (const co of ['ufo', 'zloty', 'przyszlosc'] as const) {
    const okno = rzadkieTeraz(co, g.time)
    if (okno === null || (co === 'ufo' && !noc(g))) continue
    const key = `${co}${okno}`
    const byli = widzieli.get(key) ?? new Set<number>()
    widzieli.set(key, byli)
    if (byli.has(p.id) || !wolno(g, `szuka-${co}${p.id}`, 5000)) continue
    if (co === 'ufo' ? !ufo(g, p) : !pociagZjawa(g, co, p)) continue
    for (const o of obok(g, p.x, p.y, 20)) byli.add(o.id)
  }
}

const PLACZ: readonly Msg[] = [
  msg('Wszystkie pociągi są punktualnie. Przepraszam, coś mi wpadło do głośnika.'),
  msg('Zero minut opóźnienia. Chwileczkę, muszę wytrzeć mikrofon.'),
  msg('Dziś wszystko jedzie o czasie. Nie płaczę, to rosa na przewodach.')
]
function wzruszenie(g: Game): void {
  if (!jest('punktualny', g.time) || !g.sessions.size || !wolno(g, 'wzruszenie', 1_200_000)) return
  g.out.all('megafon', PLACZ[Math.floor(g.random() * PLACZ.length)]!)
  for (const {player} of g.sessions.values()) sekret(g, player, 'punktualny')
}

// --- Zegar ---

const PIENIADZE: readonly (readonly [number, SekretId])[] = [
  [1_234_567, 'liczby'],
  [7_777_777, 'siodemki']
]

/** Co takt: to, co trwa krócej niż sekundę. Raz na sekundę: cała reszta. */
export function stepSekretySwiat(g: Game): void {
  const s = stanOf(g)
  if (s.przyFilarze.length) filary(g)
  for (const {player: p} of g.sessions.values())
    for (const [ile, co] of PIENIADZE) {
      if (Math.round(p.money) !== ile || !wolno(g, `${co}${p.id}`, 30_000)) continue
      g.out.player(p.id, 'efekt', {t: 'dziw', co, x: p.x, y: p.y, kto: p.id})
      sekret(g, p, co)
    }
  // Radiowóz w pościgu mija cukiernię szybciej niż w sekundę
  if (g.tick % 3 === 0) cukiernie(g)
  if (g.tick % 10 !== 8) return

  s.przyFilarze.length = 0
  const pociagi = new Set<number>()
  const w = g.world
  for (const {player: p} of g.sessions.values()) {
    const byl = s.byl.get(p.id)
    const stoi = !!byl && distance(byl.x, byl.y, p.x, p.y) < 0.05
    const auto = prowadzi(g, p)
    for (const id of w.buildingGrid.near(p.x, p.y, 14)) {
      const b = w.buildings.get(id)!
      if (TYPY_Z_SEKRETEM.has(b.type) && gotowy(b) && czynny(b).id === b.type) budynek(g, p, b, stoi, auto)
    }
    if (auto) autem(g, p, auto)
    wysiadl(g, p, byl?.auto ?? null)
    if (byl && byl.auto === null && auto?.type === 'maluch') rozrusznik(g, auto.x - 0.5, auto.y - 0.5, auto.id)
    const czapka = naGlowie(p)
    if (czapka && pieszy(p)) {
      wCzapce(g, p, czapka)
      czapki(g, p, czapka)
    }
    szczeka(g, p, stoi)
    kontrola(g, p)
    nadWoda(g, p)
    ognisko(g, p)
    swietoPrzy(g, p)
    rzadkie(g, p)
    for (const id of w.stationGrid.near(p.x, p.y, 9)) przystanek(g, p, w.stations.get(id)!)
    for (const id of w.trainGrid.near(p.x, p.y, 14)) pociagi.add(id)
    for (const id of w.statekGrid.near(p.x, p.y, 12)) {
      const o = w.statki.get(id)!
      if (!o.sunk && !o.hauled && dziwnaNazwa(o.name) === 'titanic' && distance(o.x, o.y, p.x, p.y) < 12) sekret(g, p, 'titanic')
    }
    s.byl.set(p.id, {x: p.x, y: p.y, auto: p.auto})
  }
  for (const id of pociagi) {
    const t = w.trains.get(id)
    if (t) pociag(g, t)
  }
  if (s.pociagi.size > pociagi.size * 2 + 200) for (const id of s.pociagi.keys()) if (!pociagi.has(id)) s.pociagi.delete(id)
  stepZjawy(g)
  wzruszenie(g)
  if (g.tick % 3000 === 8) posprzataj(g, s)
}

/** Z malucha pod cyrkiem wysiada więcej osób, niż wsiadło */
function wysiadl(g: Game, p: Player, skad: number | null): void {
  if (skad === null || p.auto !== null) return
  const a = g.world.autos.get(skad)
  if (a?.type !== 'maluch') return
  for (const id of g.world.buildingGrid.near(a.x, a.y, 7)) {
    const b = g.world.buildings.get(id)!
    if (b.type !== 'cyrk' || !gotowy(b) || odSciany(b, a.x, a.y) > 6 || !wolno(g, `klauni${a.id}`, 40_000)) continue
    dziw(g, 'klauni', a.x, a.y, {id: a.id, kto: p.id})
    sekretObok(g, 'klauni', a.x, a.y)
    return
  }
}

/** Kto wyszedł z gry, po tym nic tu nie zostaje */
function posprzataj(g: Game, s: Stan): void {
  for (const [co, until] of s.gotowe) if (until < g.time) s.gotowe.delete(co)
  for (const map of [s.byl, s.kolka, s.macha, s.tanczy]) for (const id of map.keys()) if (!g.sessions.has(id)) map.delete(id)
  if (s.widzieli.size > 12) s.widzieli.clear()
  if (s.trwa.size > 2000) s.trwa.clear()
}

// --- Studio i testy ---

/** Robi podany easter egg od razu, bez czekania na los i kalendarz. Wołają to tylko testy i serwer ze studia. */
export function wymusSekret(g: Game, co: SekretId, p: Player): boolean {
  const najblizszy = (type: string): Building | undefined =>
    [...g.world.buildings.values()].filter(b => b.type === type).toSorted((a, b) => odSciany(a, p.x, p.y) - odSciany(b, p.x, p.y))[0]
  switch (co) {
    case 'szkielet': {
      const b = najblizszy('muzeumdinozaurow')
      return !!b && szkielet(g, b)
    }
    case 'lodowka':
      return lodowka(g, p)
    case 'potwor':
      return potwor(g, p)
    case 'mikolajki':
      return sanie(g, p)
    case 'zloty':
    case 'przyszlosc':
      return pociagZjawa(g, co, p)
    case 'ufo':
      return ufo(g, p)
    case 'piskle':
      piskle(g, p)
      return true
    case 'dyngus':
      wiadro(g, p)
      return true
    default:
      return false
  }
}
