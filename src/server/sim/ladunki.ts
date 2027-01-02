import {GOODS, type Goods} from '../../shared/catalog/types.ts'
import {vehicle} from '../../shared/catalog/vehicles.ts'
import {distance} from '../../shared/geo.ts'
import {isRegional, VILLAGE_GOODS} from '../../shared/handel.ts'
import {msg} from '../../shared/i18n/tlumacz.ts'
import {bierzeTowar, CZEKA_NA_PELNY_MS, paliwoNaPole, type Przewiezione, type Zastoj} from '../../shared/surowce.ts'
import {UDZWIG} from '../../shared/transport.ts'
import {moze} from '../../shared/ziemia.ts'
import {dowieziono} from '../cele/linie.ts'
import {advanceOrders} from '../do/orders.ts'
import {type Game, refuse} from '../game.ts'
import type {Car, Player, Station, Train} from '../types.ts'
import {czemuStoi} from './klopoty.ts'
import {czyMagazyn, gdziePoszlo, naRampe, odloz, przewiezione, wolneNaRampie, zeSterty, zRampy} from './magazyny.ts'
import {
  doWziecia,
  kolejnosc,
  type Klasa,
  maMagazyn,
  maTuCos,
  type Plan,
  planWyladunku,
  planZaladunku,
  przyjmie,
  skladDla,
  willBuy,
  type Wyladunek,
  WYROBY,
  wywoz
} from './odbiorcy.ts'
import {payOut, stationOf} from './passengers.ts'
import {przedNim} from './perony.ts'
import {CHWILA_MS, tlumacz} from './postoj.ts'
import {wDrodze} from './przewozy.ts'
import {dalPunkty} from './punkty.ts'
import {sellAt, sellFor} from './rynek.ts'
import {boost} from './towns.ts'
import {specOf} from './trains.ts'
import {chodzi, doZabrania, zamowNaRampe} from './transport.ts'
import {
  dlaTowaru,
  type Kurs,
  laduje,
  podwiezie,
  rzad,
  type Siec,
  siecOf,
  towarowy,
  type Wezel,
  wezelOf,
  wyladowuje,
  zapomnijSieci
} from './wezel.ts'

/** Załadunek i wyładunek: pociąg towarowy, ciężarówka i statek z ładownią robią to tak samo. */

/** Sztuk na sekundę na wagon przy zwykłej rampie */
const LOAD_RATE = 9
/** Tak długo pojazd czeka, aż przyniosą mu z magazynu resztę wagonu */
const DOSYPIE_MS = 60_000
/** I tak długo, aż z pełnej rampy wyniosą tyle, żeby dało się wyładować resztę */
const WYNOSZA_MS = 120_000
/** Dla garści wyrobu, którą dopiero robi kopalnia, pojazd nie stoi; tyle sztuk na placu to już wózek albo dwa */
const NA_PLACU = 2 * UDZWIG
/** Mniej niż taka część wagonu to garść: nie otwiera się dla niej wagonu, na który dalej czeka coś ważniejszego */
const GARSC = 0.5
/** Kto prowadzi sam, temu wystarczy odbiorca gdziekolwiek przy tych torach, ale szuka się tylko wśród najbliższych */
const NA_TORACH = 60

/** Jeden postój: co tu załadował, co wyładował i od kiedy stoi */
interface Pobyt {
  s: Station
  od: number
  wzial: Set<Goods>
  oddal: Set<Goods>
  /** Czego chce ktoś przy tych torach: liczy się raz na postój */
  chca: Map<Goods, boolean>
  /** Co czeka na wagony na dalszych przystankach; liczy się raz na postój i tylko, gdy ktoś o to pyta */
  dalej?: Czeka[]
  /** Rampa wie już, czego ten pojazd nie miał gdzie zabrać */
  rozliczony?: true
}
/** Towar na rampie, który ten pojazd by wziął; `krok` to numer postoju licząc od następnego */
interface Czeka {
  goods: Goods
  plan: Plan
  lezy: number
  krok: number
}
const pobyty = new WeakMap<Train, Pobyt>()

/** Pojazd właśnie stanął: towar, z którym odjechał stąd poprzednio, można mu teraz zostawić z powrotem */
export function nowyPobyt(g: Game, t: Train, s: Station): Pobyt {
  const p: Pobyt = {s, od: g.time, wzial: new Set(), oddal: new Set(), chca: new Map()}
  pobyty.set(t, p)
  return p
}

export interface Wymiana {
  earned: number
  moved: number
  /** Jest po co jeszcze postać: ktoś niesie towar, ktoś opróżnia pełną rampę albo kurs każe czekać na pełny skład */
  czeka: 'dosypuje' | 'wynosza' | 'pelny' | null
}

interface Sytuacja {
  g: Game
  t: Train
  w: Wezel
  owner: Player | undefined
  pobyt: Pobyt
  S: Siec | undefined
  z: number | undefined
  /** Kurs maszynisty; kto prowadzi sam, ten go nie ma */
  kurs: Kurs | undefined
  /** Towar miał tu zostać, ale rampa jest pełna, a stąd do środka ktoś go nosi */
  wynosza?: true
}

const szukal = new WeakMap<Train, number>()

function sytuacja(g: Game, t: Train, w: Wezel): Sytuacja {
  const {s} = w
  let pobyt = pobyty.get(t)
  if (pobyt?.s !== s) pobyt = nowyPobyt(g, t, s)
  const maszynista = t.driver?.kind === 'maszynista'
  let S = siecOf(g, t.owner)
  let kurs = maszynista ? S?.kursy.find(k => k.t === t) : undefined
  // Kurs ułożony przed chwilą: mapa jeszcze o nim nie wie albo zna go bez tego przystanku
  const nieznany = !kurs || (!S!.nr.has(s.id) && t.stops.includes(s.id))
  if (maszynista && nieznany && t.stops.length > 1 && !(g.time - (szukal.get(t) ?? -Infinity) < 1000)) {
    szukal.set(t, g.time)
    zapomnijSieci(g)
    S = siecOf(g, t.owner)
    kurs = S?.kursy.find(k => k.t === t)
  }
  return {g, t, w, owner: g.world.players.get(t.owner), pobyt, S, z: S?.nr.get(s.id), kurs}
}

export function exchangeCargo(g: Game, t: Train, s: Station, dt: number): Wymiana {
  const out: Wymiana = {earned: 0, moved: 0, czeka: null}
  if (!towarowy(t)) return out
  const w = wezelOf(g, s)
  if (!w) return out
  const y = sytuacja(g, t, w)
  // Maszynista bywa zatrzymany przy cudzej albo swojej stacji, której nie ma w kursie: nie ma tam nic do roboty
  if (y.kurs && y.z === undefined) return out
  const {owner, pobyt} = y
  const pace = Math.max(1, Math.ceil(LOAD_RATE * w.rampa.tempo * dt))
  let delivered = 0
  const utknelo = new Map<Goods, number>()
  for (const car of t.cars) {
    const capacity = vehicle(car.type).cargo
    if (!capacity) continue
    if (car.load && !(car.from === s.id && pobyt.wzial.has(car.load.goods))) {
      const {goods} = car.load
      const ile = Math.min(pace, car.load.amount)
      const {n, zysk, dostarczone, utknelo: stoi} = wyladuj(y, car, goods, ile)
      const byly = zWagonu(car, n)
      if (stoi) utknelo.set(goods, (utknelo.get(goods) ?? 0) + car.load.amount)
      if (n > 0) {
        pobyt.oddal.add(goods)
        ubierz(car, n, byly)
        out.moved += n
        out.earned += zysk
        delivered += dostarczone
        if (dostarczone && owner) dowieziono(g, owner, goods)
        continue
      }
      if (car.from !== s.id) continue
    }
    out.moved += zaladuj(y, car, capacity, pace)
  }
  if (t.zrzut && t.cars.every(c => !c.load || nigdzieNieZostawi(g, t, c.load.goods))) {
    delete t.zrzut
    g.trainsChanged.add(t)
  }
  if (delivered && owner) {
    g.bump(owner, 'towary', delivered)
    g.experience(owner, delivered, 'towary')
    dalPunkty(g, t)
    advanceOrders(g, owner, o => o.kind === 'towar', delivered)
  }
  if (y.kurs) zglosZastoj(y, utknelo)
  out.czeka = czekaj(y)
  if (out.czeka) wytlumacz(y, out.czeka)
  else if (!out.moved && y.kurs && !pobyt.rozliczony) rozlicz(y)
  return out
}

// --- Wyładunek ---

/** Jakie znaki ma pierwsze `n` sztuk, które zejdą z wagonu: najpierw schodzą te, za które dopiero ktoś zapłaci */
const zWagonu = (car: Car, n: number): Przewiezione => zeSterty(car, car.load?.amount ?? 0, n)
function oznacz(car: Car, {zaplacone, zaliczone}: Przewiezione): void {
  delete car.zaplacone
  delete car.zaliczone
  Object.assign(car, {...(zaplacone && {zaplacone}), ...(zaliczone && {zaliczone})})
}

/** Zdejmuje towar z wagonu razem z jego znakami */
function ubierz(car: Car, n: number, znaki: Przewiezione): void {
  car.load!.amount -= n
  const pusty = car.load!.amount <= 0
  oznacz(car, pusty ? {} : przewiezione(car, (ile, co) => ile - (znaki[co] ?? 0)))
  if (!pusty) return
  delete car.load
  delete car.droga
}

/** Czy żaden przystanek tego kursu nie przyjmuje takiego towaru: wtedy nie ma na co czekać z wyładunkiem na siłę */
export function nigdzieNieZostawi(g: Game, t: Train, goods: Goods): boolean {
  const rampy = t.stops.flatMap(id => {
    const s = g.world.stations.get(id)
    return s && wezelOf(g, s) ? [s] : []
  })
  return rampy.length > 0 && rampy.every(s => !bierzeTowar(s, goods))
}

const NIC: Wyladowane = {n: 0, zysk: 0, dostarczone: 0}

/** Gdzie zostawić towar. Kto prowadzi sam, zostawia go, gdy tylko ktoś tu go weźmie: następny przystanek zna tylko on. */
function dokad({g, t, w, S, z, kurs}: Sytuacja, goods: Goods, skad: Station | undefined): Wyladunek | 'wiez' | null {
  if (kurs && S && z !== undefined) return planWyladunku(g, S, kurs, z, goods, skad)
  // Surowce z własnego kursu zwozi się do składu, a dopiero nadmiar kupuje wieś na opał
  const doSkladu = VILLAGE_GOODS.has(goods) && t.driver?.kind !== 'maszynista' && przyjmie(g, t.owner, w, goods, 'podreczny').ile > 0
  for (const klasa of ['zaklad', 'zapas', 'sprzedaz', 'magazyn', 'podreczny'] as const) {
    if (przyjmie(g, t.owner, w, goods, klasa, skad).ile <= 0) continue
    return {klasa: klasa === 'sprzedaz' && doSkladu ? 'podreczny' : klasa, far: 0}
  }
  return S && z !== undefined ? planWyladunku(g, S, {t: null, stops: []}, z, goods, skad) : null
}

interface Wyladowane {
  n: number
  zysk: number
  /** Tyle sztuk się liczy: z nich są punkty, cele i zlecenia */
  dostarczone: number
  /** Nikt na trasie tego teraz nie chce */
  utknelo?: true
}

function wyladuj(y: Sytuacja, car: Car, goods: Goods, ile: number): Wyladowane {
  const {g, t, w} = y
  const {s} = w
  const from = g.world.stations.get(car.from ?? -1)
  const plan = dokad(y, goods, from)
  const far = (car.droga ?? 0) + (from ? distance(from.x, from.y, s.x, s.y) : 10)
  const naBok = (n: number): number => {
    const k = Math.min(n, wolneNaRampie(w, goods))
    naRampe(g, s, goods, k, far, zWagonu(car, k))
    return k
  }
  if (plan === 'wiez') return NIC
  if (!plan) {
    // Zakład obok ma pełny plac i rampę: resztę wagonu dostaje mimo to, bo inaczej stałaby w nim aż do następnej zmiany kursu
    const nadmiar = wyladowuje(t, s, goods) ? w.rampa.miejsce * 2 - (s.cargo[goods] ?? 0) : 0
    if (nadmiar >= 1 && car.from !== s.id && dlaTowaru(w, goods).zaklady.length && (y.kurs || !t.driver)) {
      const n = Math.min(ile, Math.floor(nadmiar))
      const nowe = nowych(car, n, 'zaklad')
      naRampe(g, s, goods, n, 0, znakiPo(car, n, 'zaklad', far))
      return {n, zysk: zaplac(y, goods, nowe, far, 'zaklad'), dostarczone: nowe}
    }
    const n = t.zrzut ? naBok(ile) : 0
    return n ? {...NIC, n} : {...NIC, utknelo: true}
  }
  if (plan.far > 0) return {...NIC, n: naBok(ile)}
  const n = oddaj(y, car, goods, ile, plan.klasa, from, far)
  if (!n && w.stad.some(p => p.cel.b && chodzi(g, p, goods))) y.wynosza = true
  if (!n) return NIC
  const nowe = nowych(car, n, plan.klasa)
  return {n, zysk: zaplac(y, goods, nowe, far, plan.klasa), dostarczone: far >= 1 ? nowe : 0}
}

/** Ile z tych sztuk jeszcze się liczy. Zakład płaci za sztukę raz, a miejscowość towar zużywa, więc ten sam do niej nie wróci. */
function nowych(car: Car, n: number, klasa: Klasa): number {
  const {zaplacone = 0, zaliczone = 0} = zWagonu(car, n)
  return klasa === 'sprzedaz' ? n : n - (klasa === 'zaklad' ? zaplacone : zaliczone)
}
/** Z jakimi znakami towar zostaje na rampie, gdy ktoś go już przyjął */
const znakiPo = (car: Car, n: number, klasa: Klasa, far: number): Przewiezione =>
  far < 1 ? zWagonu(car, n) : {...zWagonu(car, n), zaliczone: n, ...(klasa === 'zaklad' && {zaplacone: n})}

/**
 * Przekazuje towar odbiorcy i mówi, ile przyjął. Do zakładu i do magazynu nic nie wpada prosto z wagonu: towar zostaje na
 * rampie, a do środka zanoszą go tragarze albo taśma.
 */
function oddaj(
  {g, t, w, owner}: Sytuacja,
  car: Car,
  goods: Goods,
  ile: number,
  klasa: Klasa,
  skad: Station | undefined,
  far: number
): number {
  if (klasa === 'sprzedaz') return ile
  if (klasa === 'podreczny') return owner ? doReki(g, owner, goods, ile) : 0
  const n = Math.min(ile, Math.ceil(przyjmie(g, t.owner, w, goods, klasa, skad).ile), wolneNaRampie(w, goods))
  naRampe(g, w.s, goods, n, 0, znakiPo(car, n, klasa, far))
  return Math.max(0, n)
}

/** Zapłata za dowóz: zakład i miejscowość płacą za odległość, a przewóz do własnego magazynu jest pracą dla siebie */
function zaplac({g, t, w: {s}, owner}: Sytuacja, goods: Goods, n: number, far: number, klasa: Klasa): number {
  // Kto przywiózł towar z powrotem tam, skąd go wziął, ten nikomu się nie przysłużył
  if ((klasa !== 'zaklad' && klasa !== 'sprzedaz') || far < 1) return 0
  if (n <= 0) return 0
  const price = GOODS[goods].price * (0.5 + far / 80)
  if (klasa === 'zaklad') return payOut(g, t, s, price * n, 'towary')
  if (isRegional(goods)) {
    if (owner) g.bump(owner, 'handel', n)
    return payOut(g, t, s, sellAt(g, s, goods, n), 'towary')
  }
  if (!WYROBY.has(goods)) return payOut(g, t, s, sellFor(g, s, goods, n, price), 'towary')
  boost(g, g.world.towns.get(s.town!)!, goods, n)
  return payOut(g, t, s, price * n, 'towary')
}

function doReki(g: Game, owner: Player, goods: Goods, n: number): number {
  owner.depot[goods] = (owner.depot[goods] ?? 0) + n
  g.tell(owner, {depot: owner.depot})
  g.world.touch('gracz', owner)
  if (g.ready(owner, 'sklad', 4000))
    g.toast(owner, msg('Do składu: {towar}, razem {n}', {towar: msg(GOODS[goods].name), n: owner.depot[goods]!}), 'dobrze')
  return n
}

// --- Gdy nikt tego nie chce ---

/** `wersja` to stan ustawień przystanków, przy którym powstał powód: po ich zmianie bywa inny */
const zastoje = new WeakMap<Train, {z: Zastoj; wersja: number}>()
/** Towar, który ten pojazd wozi bez celu */
export const zastojOf = (t: Train): Zastoj | undefined => zastoje.get(t)?.z

/** Powód liczy się raz, gdy towar utknie, a nie przy każdym spojrzeniu na rampę */
function zglosZastoj({g, t, w}: Sytuacja, utknelo: ReadonlyMap<Goods, number>): void {
  const old = zastoje.get(t)
  const [first] = utknelo
  if (!first) {
    if (zastoje.delete(t)) g.trainsChanged.add(t)
    return
  }
  const [goods, n] = first
  const wersja = g.world.odmowyVersion
  if (old?.z.goods === goods && old.z.n === n && old.wersja === wersja) return
  const trasa = t.stops.flatMap(id => g.world.stations.get(id) ?? [])
  const skad = g.world.stations.get(t.cars.find(c => c.load?.goods === goods)?.from ?? -1)
  zastoje.set(t, {z: {id: t.id, co: 'pojazd', goods, n, ...czemuStoi(g, t.owner, w.s, goods, trasa, skad)}, wersja})
  g.trainsChanged.add(t)
}

/** Rampa -> towar, po który właściciel przyjechał z wagonami zajętymi czymś innym */
const zajete = new WeakMap<Station, Map<Goods, {t: Train; co: Goods; at: number}>>()
/** Pojazd, który od tylu milisekund tu nie zajrzał, niczego już nie tłumaczy */
const PAMIETA_ZAJETE = 10 * 60_000

/** Kto był tu ostatnio po ten towar i co miał w wagonach, że go nie wziął */
export function zajeteWagony(g: Game, s: Station, goods: Goods): {t: Train; co: Goods} | undefined {
  const one = zajete.get(s)?.get(goods)
  return one &&
    g.time - one.at < PAMIETA_ZAJETE &&
    one.t.stops.includes(s.id) &&
    (g.world.trains.has(one.t.id) || g.world.promy.has(one.t.id))
    ? one
    : undefined
}

/** Pojazd zaraz odjedzie: rampa zapamiętuje, czego nie zabrał, bo wszystkie wagony były już zajęte */
function rozlicz({g, t, w, S, z, kurs, pobyt}: Sytuacja): void {
  pobyt.rozliczony = true
  const {s} = w
  if (t.owner !== s.owner) return
  const pelne = t.cars.every(c => c.load || !vehicle(c.type).cargo)
  for (const goods of Object.keys(s.cargo) as Goods[]) {
    const co = t.cars.find(c => c.load && c.load.goods !== goods)?.load?.goods
    const chce = pelne && co && !pobyt.wzial.has(goods) && s.cargo[goods]! >= 1 && planZaladunku(g, S!, kurs!, z!, goods)
    if (!chce) {
      zajete.get(s)?.delete(goods)
      continue
    }
    let tu = zajete.get(s)
    if (!tu) zajete.set(s, (tu = new Map()))
    tu.set(goods, {t, co, at: g.time})
  }
}

/** Kto prowadzi sam albo nie ma jeszcze maszynisty, wyładowuje na rampę od razu */
export function wyladujTeraz(g: Game, t: Train): void {
  const s = t.motion.v === 0 ? stationOf(g, t) : null
  const w = s ? wezelOf(g, s) : undefined
  if (!w) return refuse('Stań najpierw na przystanku z rampą')
  let razem = 0
  for (const car of t.cars) {
    if (!car.load) continue
    const {goods, amount} = car.load
    const n = Math.min(amount, wolneNaRampie(w, goods))
    const from = g.world.stations.get(car.from ?? -1)
    const byly = zWagonu(car, n)
    naRampe(g, w.s, goods, n, (car.droga ?? 0) + (from ? distance(from.x, from.y, w.s.x, w.s.y) : 0), byly)
    pobyty.get(t)?.oddal.add(goods)
    ubierz(car, n, byly)
    razem += n
  }
  if (razem) return
  const nieChce = t.cars.find(c => c.load && !bierzeTowar(w.s, c.load.goods))?.load
  refuse(
    nieChce ? msg('Ten przystanek nie przyjmuje: {towar}', {towar: msg(GOODS[nieChce.goods].name)}) : 'Na tej rampie nie ma już miejsca'
  )
}

// --- Załadunek ---
/** Obcy zabiera z rampy tylko to, czego nie wożą stąd pojazdy jej właściciela */
const wolnoBrac = (g: Game, w: Wezel, kto: number, goods: Goods): boolean =>
  moze(g.world, kto, w.s.owner) || !wywoz(g, w, goods).some(p => p.owner === w.s.owner)

function zaladuj(y: Sytuacja, car: Car, capacity: number, pace: number): number {
  const {g, t, w, pobyt} = y
  const {s} = w
  const held = car.load?.amount ?? 0
  if (held >= capacity || t.zrzut) return 0
  const wybor = y.kurs ? wybierz(y, car.load?.goods, capacity) : wybierzSam(y, car.load?.goods)
  if (!wybor) return 0
  const {goods, ile} = wybor
  const chce = Math.min(pace, capacity - held, Math.floor(ile))
  const droga = s.droga?.[goods]
  const {ile: n, znaki} = zRampy(g, s, goods, chce)
  if (n <= 0) return 0
  pobyt.wzial.add(goods)
  zajete.get(s)?.delete(goods)
  car.load = {goods, amount: held + n}
  car.from = s.id
  if (droga) car.droga = droga
  else if (!held) delete car.droga
  oznacz(
    car,
    przewiezione(held ? car : {}, (ile, co) => ile + (znaki[co] ?? 0))
  )
  return n
}

interface Wybor {
  goods: Goods
  ile: number
}

/** Ile z tego towaru zmieści się jeszcze w wagonach, które już go tu biorą. Wagon wozi jeden towar, więc garść nie może otworzyć trzech. */
const miejsceObok = ({t, w}: Sytuacja, goods: Goods): number =>
  t.cars.reduce(
    (sum, c) => sum + (c.load?.goods === goods && c.from === w.s.id ? Math.max(0, vehicle(c.type).cargo! - c.load.amount) : 0),
    0
  )

/** Ile z tego wejdzie do jednego wagonu */
const naWagon = ({plan, lezy}: Czeka, capacity: number): number => Math.min(capacity, lezy, plan.ile)
/** Powyżej zera, gdy pierwszy towar jest ważniejszy: decyduje, kto na niego czeka, a potem ile braku zaspokoi jeden wagon */
const wazniejszy = (a: Czeka, b: Czeka, capacity: number): number =>
  kolejnosc(b.plan.klasa) - kolejnosc(a.plan.klasa) ||
  a.plan.pilnosc * naWagon(a, capacity) - b.plan.pilnosc * naWagon(b, capacity) ||
  a.lezy - b.lezy

/** Co ten pojazd wziąłby na przystankach, które ma przed sobą, zanim znowu stanie na tym */
function poDrodze({g, t, w, S, kurs}: Sytuacja): Czeka[] {
  return przedNim(t, w.s).flatMap((id, krok) => {
    const z = S!.nr.get(id)
    if (z === undefined) return []
    const tam = S!.wezly[z]!
    return (Object.entries(tam.s.cargo) as [Goods, number][]).flatMap(([goods, lezy]) => {
      if (lezy < 1 || !wolnoBrac(g, tam, t.owner, goods)) return []
      const plan = planZaladunku(g, S!, kurs!, z, goods)
      return plan ? [{goods, plan, lezy, krok}] : []
    })
  })
}

/** Garść towaru poczeka na następny raz, gdy przed jego odbiorcą leży coś ważniejszego, a pustych wagonów starczy tylko na to */
function lepiejPoczekac(y: Sytuacja, one: Czeka, capacity: number): boolean {
  if (naWagon(one, capacity) >= capacity * GARSC) return false
  const {t, w, S, z, kurs, pobyt} = y
  pobyt.dalej ??= poDrodze(y)
  if (!pobyt.dalej.length) return false
  const {goods, plan} = one
  const far = podwiezie(S!, kurs!, goods, plan.cel, z!)
  const cel = przedNim(t, w.s).findIndex(id => {
    const n = S!.nr.get(id)
    return n !== undefined && wyladowuje(t, S!.wezly[n]!.s, goods) && rzad(S!, goods, n)[plan.cel] === far
  })
  const puste = t.cars.filter(c => vehicle(c.type).cargo && !c.load).length
  let trzeba = 0
  for (const o of pobyt.dalej)
    if ((cel < 0 || o.krok < cel) && wazniejszy(o, one, capacity) > 0) trzeba += Math.ceil(Math.min(o.lezy, o.plan.ile) / capacity)
  return trzeba >= puste
}

/** Co maszynista włoży do tego wagonu: najpierw to, na co czeka ktoś ważniejszy, potem to, czego brakuje mu najbardziej */
function wybierz(y: Sytuacja, juz: Goods | undefined, capacity: number): Wybor | null {
  const {g, t, w, S, z, kurs, pobyt} = y
  let best: Czeka | null = null
  for (const goods of juz ? [juz] : (Object.keys(w.s.cargo) as Goods[])) {
    const lezy = w.s.cargo[goods] ?? 0
    if (lezy < 1 || pobyt.oddal.has(goods) || !wolnoBrac(g, w, t.owner, goods)) continue
    if (!juz && lezy <= miejsceObok(y, goods)) continue
    const plan = planZaladunku(g, S!, kurs!, z!, goods)
    if (!plan) continue
    const one = {goods, plan, lezy, krok: -1}
    if ((best && wazniejszy(one, best, capacity) <= 0) || (!juz && lepiejPoczekac(y, one, capacity))) continue
    best = one
  }
  return best && {goods: best.goods, ile: best.plan.ile}
}

/**
 * Kto prowadzi sam, dostaje do wagonu to, co kupi ktoś przy tych torach. Gdy na rampie tego nie ma, a leży w magazynie, prosi o to
 * tragarzy i czeka. Gdy nikt niczego nie chce, bierze najwyższą stertę.
 */
function wybierzSam(y: Sytuacja, juz: Goods | undefined): Wybor | null {
  const {g, t, w, pobyt} = y
  const chca = (goods: Goods): boolean => {
    let known = pobyt.chca.get(goods)
    if (known === undefined) pobyt.chca.set(goods, (known = chcaPrzyTorach(g, t, w.s, goods)))
    return known
  }
  let best: {goods: Goods; ile: number; chca: boolean} | null = null
  for (const goods of juz ? [juz] : (Object.keys(w.s.cargo) as Goods[])) {
    const ile = w.s.cargo[goods] ?? 0
    if (ile < 1 || pobyt.oddal.has(goods) || !wolnoBrac(g, w, t.owner, goods)) continue
    if (!juz && ile <= miejsceObok(y, goods)) continue
    const one = {goods, ile, chca: juz !== undefined || chca(goods)}
    if (!best || (one.chca && !best.chca) || (one.chca === best.chca && ile > best.ile)) best = one
  }
  if (best?.chca) return best
  let zMagazynu: Wybor | null = null
  for (const p of w.tu) {
    const {b} = p.zrodlo
    if (!b || !czyMagazyn(b)) continue
    for (const goods of juz ? [juz] : (Object.keys(b.stock) as Goods[])) {
      if (!bierzeTowar(w.s, goods) || pobyt.oddal.has(goods) || !skladDla(g, t.owner, b, goods) || !chodzi(g, p, goods)) continue
      const ile = doWziecia(b, goods, 'sprzedaz', p.wy.zostaw)
      if (ile >= 1 && ile > (zMagazynu?.ile ?? 0) && (juz || ile > miejsceObok(y, goods)) && chca(goods)) zMagazynu = {goods, ile}
    }
  }
  if (!zMagazynu) return best
  const {goods, ile} = zMagazynu
  const miejsce = t.cars.reduce(
    (sum, c) => sum + (!c.load || c.load.goods === goods ? (vehicle(c.type).cargo ?? 0) - (c.load?.amount ?? 0) : 0),
    0
  )
  zamowNaRampe(g, w.s, goods, Math.min(ile, miejsce))
  return null
}

function chcaPrzyTorach(g: Game, t: Train, s: Station, goods: Goods): boolean {
  const home = g.network.component(s.layer, s.x, s.y)
  const far = (o: Station): number => distance(o.x, o.y, s.x, s.y)
  return [...g.world.stations.values()]
    .filter(o => o !== s && o.layer === s.layer && g.network.component(o.layer, o.x, o.y) === home)
    .sort((a, b) => far(a) - far(b))
    .slice(0, NA_TORACH)
    .some(o => bierzeTowar(o, goods) && (willBuy(g, o, goods, s, t.owner) || (!maMagazyn(g, t.owner) && maTuCos(g, t.owner, o))))
}

// --- Czekanie ---

function wytlumacz({g, t, w: {s}, pobyt}: Sytuacja, czeka: NonNullable<Wymiana['czeka']>): void {
  const stoi = g.time - pobyt.od
  if (stoi < CHWILA_MS) return
  const n = Math.max(1, Math.ceil((CZEKA_NA_PELNY_MS - stoi) / 60_000))
  const text =
    czeka === 'pelny'
      ? msg('Czeka na pełny skład, najdłużej jeszcze {n} {n|minutę|minuty|minut}.', {n})
      : czeka === 'wynosza'
        ? msg('Czeka, aż zrobi się miejsce na rampie.')
        : msg('Czeka, aż przyniosą resztę ładunku.')
  tlumacz(g, t, {text, x: s.x, y: s.y})
}
/** Czy ktoś stoi na szlaku właśnie dlatego, że ten pojazd nie odjeżdża */
function blokuje(g: Game, t: Train): boolean {
  for (const o of g.track.waiting) if (o !== t && g.track.trip(o).wait?.by === t) return true
  return false
}

function czekaj({g, t, w, kurs, pobyt, wynosza}: Sytuacja): Wymiana['czeka'] {
  if (!kurs) return null
  const stoi = g.time - pobyt.od
  if (wynosza && stoi < WYNOSZA_MS && !blokuje(g, t)) return 'wynosza'
  const wolny = t.cars.filter(c => (vehicle(c.type).cargo ?? 0) > (c.load?.amount ?? 0))
  if (!wolny.length || t.zrzut) return null
  if (t.postoje?.[w.s.id]?.pelny && stoi < CZEKA_NA_PELNY_MS && !blokuje(g, t)) return 'pelny'
  if (stoi >= DOSYPIE_MS || !w.tu.length) return null
  // Towar przychodzi po trochu, a pojazd nie odjedzie sprzed nosa tylko dlatego, że rampa jest chwilowo pusta
  const pusty = wolny.some(c => !c.load)
  const moje = new Set(wolny.flatMap(c => (c.load && c.from === w.s.id ? [c.load.goods] : [])))
  const wezmie = (goods: Goods): boolean =>
    (pusty || moje.has(goods)) &&
    !pobyt.oddal.has(goods) &&
    laduje(t, w.s.id, goods) &&
    bierzeTowar(w.s, goods) &&
    wywoz(g, w, goods).some(p => p.owner === t.owner && p.ile >= 1)
  for (const l of wDrodze(g)) if (l.do === w.s.id && g.world.sklady.has(l.z) && wezmie(l.goods)) return 'dosypuje'
  for (const p of w.tu) {
    const {b} = p.zrodlo
    if (!b) continue
    const zMagazynu = czyMagazyn(b)
    for (const goods of Object.keys(b.stock) as Goods[]) {
      if (!chodzi(g, p, goods) || (zMagazynu && !skladDla(g, t.owner, b, goods)) || !wezmie(goods)) continue
      const plan = wywoz(g, w, goods).find(one => one.owner === t.owner)!
      if (doZabrania(g, p, goods, plan.klasa) >= (zMagazynu ? 1 : NA_PLACU)) return 'dosypuje'
    }
  }
  return null
}

// --- Towar, który stracił wagon, i paliwo ---

/** Wagon idzie na sprzedaż, a towar z niego zostaje u gracza: na rampie, przy której stoi, w magazynie albo w składzie */
export function ocal(g: Game, p: Player, t: Train, cars: readonly Car[]): void {
  const s = t.motion.v === 0 && t.layer !== 'woda' ? stationOf(g, t) : null
  const w = s ? wezelOf(g, s) : undefined
  for (const car of cars) {
    if (!car.load) continue
    const {goods, amount} = car.load
    const naRampie = w ? Math.min(amount, wolneNaRampie(w, goods)) : 0
    if (naRampie) naRampe(g, w!.s, goods, naRampie, car.droga, zWagonu(car, naRampie))
    if (amount > naRampie) g.toast(p, gdziePoszlo(msg(GOODS[goods].name), odloz(g, p, goods, amount - naRampie, g.trainSpot(t))))
    delete car.load
    delete car.droga
    oznacz(car, {})
  }
}

/** Rachunek za paliwo przychodzi co tyle złotych, a nie co pole */
const RACHUNEK = 20
const spalone = new WeakMap<Train, number>()

export function tankuj(g: Game, t: Train, pola: number): void {
  const stawka = paliwoNaPole(specOf(t).lead)
  if (!stawka) return
  const razem = (spalone.get(t) ?? 0) + stawka * pola
  if (razem < RACHUNEK) return void spalone.set(t, razem)
  spalone.set(t, 0)
  const owner = g.world.players.get(t.owner)
  if (!owner) return
  t.earned -= Math.round(razem)
  // Bez grosza ciężarówka jedzie na oparach: długu nikt za to nie dostaje
  g.earn(owner, -Math.min(Math.round(razem), Math.max(0, owner.money)), 'pojazdy')
}
