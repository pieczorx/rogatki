import {czynny} from '../../shared/budowy.ts'
import {buildingType} from '../../shared/catalog/buildings.ts'
import type {Goods} from '../../shared/catalog/types.ts'
import {dirTo, tileKey} from '../../shared/geo.ts'
import {TRADERS} from '../../shared/handel.ts'
import {bierzeTowar, limitOf, PLAC, type Znaki} from '../../shared/surowce.ts'
import {ramiona} from '../../shared/poleTasmy.ts'
import {
  cenaNoszenia,
  czasObrotu,
  maRampe,
  maTransport,
  odstep,
  ODSTEP_POJEMNIKOW_MS,
  PROMIEN_TRAGARZA,
  TEMPO_TASMY,
  UDZWIG
} from '../../shared/transport.ts'
import {moze} from '../../shared/ziemia.ts'
import type {Game} from '../game.ts'
import type {Building, Station, Tragarze} from '../types.ts'
import {wyrobOf} from './industry.ts'
import {
  brakZapasu,
  czyMagazyn,
  doloz,
  naPlac,
  naRampe,
  odloz,
  podziel,
  przezBrame,
  wBramie,
  wolne,
  wolneNaRampie,
  zabierz,
  znakiDla,
  zRampy
} from './magazyny.ts'
import {brakuje, doWziecia, type Klasa, kolejnosc, type Odbiorca, potrzebuje, przesiadkaTowaru, wywoz, type Wywoz} from './odbiorcy.ts'
import {
  idzieDo,
  type Ladunek,
  pokazPrzewoz,
  przewozOf,
  rozeslijRuch,
  schowajPrzewoz,
  wszystkiePrzewozy,
  wyslij,
  zdejmij
} from './przewozy.ts'
import {drogaWolna, niewygodna, pasujeDo, znajdzDroge} from './sciezki.ts'
import {
  dlaTowaru,
  type Koniec,
  koniecOf,
  okolicaOf,
  polaKonca,
  type Polaczenie,
  przepuszcza,
  type Wezel,
  wolnoNosic,
  wskazany
} from './wezel.ts'
import {nadzor} from './ziemia.ts'

/**
 * Tragarze i taśmy. Co sekundę każde miejsce, z którego coś wychodzi, pyta swoje połączenia, kto czego chce, ustawia je od
 * najpilniejszego i wysyła tyle, na ile starcza towaru, ludzi i miejsca na taśmie. Zasady w docs/TRANSPORT.md.
 */

// --- Czego chce drugi koniec ---

export interface Chce {
  ile: number
  /** Im mniej, tym pilniej; pierwsze pięć to klasy z `odbiorcy.ts` */
  ranga: number
  dla: Odbiorca
}
const NIC: Chce = {ile: 0, ranga: 9, dla: 'magazyn'}
/** Rampa, z której nikt towaru nie zabiera: lepsza niż pełny plac, ale gorsza niż każdy prawdziwy odbiorca */
export const BEZ_PLANU = 5
/** Na rampę, na którą ktoś kazał nosić, idzie się przed napełnianiem magazynu */
const WSKAZANA = 2
/** Między magazynami, które noszą do siebie nawzajem, towar płynie, dopóki jeden jest pełniejszy od drugiego o tyle */
const ROZNICA = 0.1

/** Plan, z którego właściciel towaru ma pożytek: obcy zabierze dopiero to, na co nie ma już miejsca u siebie */
const swoje = (g: Game, plany: readonly Wywoz[], owner: number | null): readonly Wywoz[] =>
  owner === null ? plany : plany.filter(p => moze(g.world, p.owner, owner))

/** Połączenia w drugą stronę, które też niosą ten towar */
const zPowrotem = (g: Game, p: Polaczenie, goods: Goods): Polaczenie[] =>
  (okolicaOf(g).stad.get(p.do) ?? []).filter(q => q.do === p.z && przepuszcza(q, goods))

/** Kierowca, który stoi przy rampie i czeka, aż przyniosą mu towar z magazynu */
const WAZNE_MS = 5000
const kierowcy = new WeakMap<Station, Map<Goods, {ile: number; at: number}>>()
export function zamowNaRampe(g: Game, s: Station, goods: Goods, ile: number): void {
  let tu = kierowcy.get(s)
  if (!tu) kierowcy.set(s, (tu = new Map()))
  tu.set(goods, {ile, at: g.time})
}
function czekaKierowca(g: Game, s: Station, goods: Goods): number {
  const one = kierowcy.get(s)?.get(goods)
  return one && g.time - one.at < WAZNE_MS ? one.ile : 0
}

/** Ile tego towaru przyjmie drugi koniec i jak bardzo mu na nim zależy */
export function chce(g: Game, p: Polaczenie, goods: Goods): Chce {
  const {cel, zrodlo} = p
  if (cel.b && potrzebuje(cel.b, goods))
    return {ile: brakuje(g, cel.b, goods), ranga: 0, dla: zrodlo.b && czyMagazyn(zrodlo.b) ? 'sasiad' : 'zaklad'}
  const inne = zPowrotem(g, p, goods)
  let palcem = wskazany(p, goods)
  if (inne.some(q => wskazany(q, goods))) {
    // Ktoś kazał nosić to w drugą stronę: bez własnego wskazania nie ma co odnosić, a z nim zostaje rozsądek gry
    if (!palcem) return NIC
    palcem = false
  }
  return cel.b ? chceMagazyn(g, p, cel.b, goods, palcem, inne.length > 0) : chceRampa(g, p, cel.w, goods, palcem)
}

function chceMagazyn(g: Game, {zrodlo, z}: Polaczenie, b: Building, goods: Goods, palcem: boolean, wraca: boolean): Chce {
  if (!czyMagazyn(b)) return NIC
  const idzie = idzieDo(g, b.id, goods)
  const miejsce = Math.floor(wolne(b, goods) - idzie)
  if (miejsce < 1) return NIC
  const pilne = Math.floor(brakZapasu(b, goods) - idzie)
  const ranga = kolejnosc(pilne >= 1 ? 'zapas' : 'magazyn')
  if (palcem) return {ile: miejsce, ranga, dla: 'magazyn'}
  if (zrodlo.w) {
    const {w} = zrodlo
    if (czekaKierowca(g, w.s, goods)) return NIC
    // Co pojazdy stąd zabiorą, to zostaje na rampie, chyba że magazynowi brakuje na budowy
    if (wywoz(g, w, goods).length || przesiadkaTowaru(g, w, goods)) return {ile: Math.max(0, pilne), ranga, dla: 'zapas'}
    const dlaZakladow = dlaTowaru(w, goods).zaklady.reduce((sum, one) => sum + brakuje(g, one, goods), 0)
    return {ile: Math.min(miejsce, Math.floor((w.s.cargo[goods] ?? 0) - dlaZakladow)), ranga, dla: 'magazyn'}
  }
  const skad = g.world.buildings.get(z)!
  if (wraca && czyMagazyn(skad)) {
    const [tam, tu] = [limitOf(czynny(b), goods, b.ustaw?.[goods]), limitOf(czynny(skad), goods, skad.ustaw?.[goods])]
    const roznica = (skad.stock[goods] ?? 0) / Math.max(1, tu) - ((b.stock[goods] ?? 0) + idzie) / Math.max(1, tam)
    if (roznica < ROZNICA) return NIC
    return {ile: Math.min(miejsce, Math.floor((roznica * tam * tu) / (tam + tu))), ranga, dla: 'magazyn'}
  }
  return {ile: miejsce, ranga, dla: 'magazyn'}
}

function chceRampa(g: Game, p: Polaczenie, w: Wezel, goods: Goods, palcem: boolean): Chce {
  const idzie = idzieDo(g, w.s.id, goods)
  const miejsce = wolneNaRampie(w, goods) - idzie
  if (miejsce < 1) return NIC
  if (palcem) return {ile: miejsce, ranga: WSKAZANA, dla: 'sprzedaz'}
  if (p.zrodlo.w) {
    const dalej = przesiadkaTowaru(g, p.zrodlo.w, goods)
    return dalej?.na === w ? {ile: Math.min(miejsce, dalej.ile), ranga: kolejnosc(dalej.klasa), dla: dalej.klasa} : NIC
  }
  const {b} = p.zrodlo
  const lezy = (w.s.cargo[goods] ?? 0) + idzie
  const doTylu = (cel: number, klasa: Klasa): Chce => ({
    ile: Math.min(miejsce, Math.floor(cel - lezy)),
    ranga: kolejnosc(klasa),
    dla: klasa
  })
  const wprost = okolicaOf(g).stad.get(b.id) ?? []
  const brak = dlaTowaru(w, goods)
    .zaklady.filter(
      z => z !== b && (!czyMagazyn(b) || moze(g.world, z.owner ?? 0, b.owner)) && !wprost.some(q => q.cel.b === z && przepuszcza(q, goods))
    )
    .reduce((sum, z) => sum + brakuje(g, z, goods), 0)
  if (brak >= lezy + 1) return doTylu(brak, 'zaklad')
  let plan: Wywoz | undefined
  for (const one of swoje(g, wywoz(g, w, goods), b.owner))
    if (one.ile >= lezy + 1 && (!plan || kolejnosc(one.klasa) < kolejnosc(plan.klasa))) plan = one
  if (plan) return doTylu(plan.ile, plan.klasa)
  const kierowca = czekaKierowca(g, w.s, goods)
  if (kierowca >= lezy + 1) return doTylu(kierowca, 'sprzedaz')
  const dalej = przesiadkaTowaru(g, w, goods)
  if (dalej && dalej.ile >= lezy + 1) return doTylu(Math.min(dalej.ile, PLAC), dalej.klasa)
  // Magazyn niczego nie wystawia bez potrzeby, a z placu lepiej wynieść niż zatrzymać pracę
  return czyMagazyn(b) ? NIC : {ile: miejsce, ranga: BEZ_PLANU, dla: 'zaklad'}
}

/** Ile wolno stąd zabrać tym połączeniem */
export function doZabrania(g: Game, {zrodlo, wy}: Polaczenie, goods: Goods, dla: Odbiorca): number {
  if (zrodlo.w) return Math.floor((zrodlo.w.s.cargo[goods] ?? 0) - (wy.zostaw ?? 0))
  const {b} = zrodlo
  const type = czynny(b)
  if (wyrobOf(g, b, type) === goods) return Math.floor((b.stock[goods] ?? 0) - Math.max(TRADERS[type.id]?.shelf ?? 0, wy.zostaw ?? 0))
  return czyMagazyn(b) ? doWziecia(b, goods, dla, wy.zostaw) : 0
}

/** Towary, które mogą stąd wyjść tym połączeniem w tej chwili */
function towaryZ(g: Game, p: Polaczenie): Goods[] {
  const {zrodlo} = p
  const lezy = zrodlo.w ? zrodlo.w.s.cargo : zrodlo.b.stock
  return (Object.keys(lezy) as Goods[]).filter(goods => (lezy[goods] ?? 0) >= 1 && przepuszcza(p, goods))
}

// --- Kto może iść ---

interface Zespol {
  /** Kiedy tragarze, którzy są teraz w drodze, staną znowu pod ścianą; rosnąco */
  wraca: number[]
  /** Najwcześniej wtedy wyjdzie następny, żeby nie szli jeden w drugim */
  nastepny: number
  /** Kiedy ostatnio sprawdzono drogę i czy w ogóle jest */
  sprawdzona: number
  brakDrogi: boolean
  /** Czeka w kolejce do szukania, bo w tej sekundzie nie starczyło na niego czasu */
  szuka: boolean
  /** `wezlyVersion`, przy której szukano drogi: po nowej taśmie warto zapytać, czy da się ją obejść */
  wersja: number
}
const zespoly = new WeakMap<Tragarze, Zespol>()
function zespolOf(t: Tragarze): Zespol {
  let z = zespoly.get(t)
  if (!z) zespoly.set(t, (z = {wraca: [], nastepny: 0, sprawdzona: -Infinity, brakDrogi: false, szuka: false, wersja: -1}))
  return z
}
/** Tyle mija między dwoma tragarzami, którzy wychodzą z tej samej ściany */
const ODSTEP_TRAGARZY_MS = 150
/** Co tyle patrzy się, czy nikt niczego na drodze nie postawił, a bez drogi co tyle szuka się nowej */
const SPRAWDZAJ_MS = 5000
const SZUKAJ_CO_MS = 10_000
/** Najwięcej tyle milisekund w sekundzie idzie na szukanie dróg w całym świecie */
const SZUKANIE_MS = 8
interface Szukanie {
  czeka: Map<Tragarze, Polaczenie>
  /** Właściciel -> który z kolei był ostatnio obsłużony */
  ostatnio: Map<number, number>
  nr: number
}
const szukania = new WeakMap<Game, Szukanie>()
function szukanieOf(g: Game): Szukanie {
  let s = szukania.get(g)
  if (!s) szukania.set(g, (s = {czeka: new Map(), ostatnio: new Map(), nr: 0}))
  return s
}

/** Po jednej drodze dla każdego właściciela na zmianę, a u niego od najdawniej sprawdzanej: sto zagrodzonych tras nie zatrzyma cudzych */
function szukajDrog(g: Game): void {
  const s = szukanieOf(g)
  if (!s.czeka.size) return
  const czyje = new Map<number, Tragarze[]>()
  for (const t of s.czeka.keys()) {
    const lista = czyje.get(t.owner)
    if (lista) lista.push(t)
    else czyje.set(t.owner, [t])
  }
  const kiedy = (t: Tragarze): number => Math.max(0, zespolOf(t).sprawdzona)
  for (const lista of czyje.values()) lista.sort((a, b) => kiedy(b) - kiedy(a))
  const kolej = [...czyje.keys()].sort((a, b) => (s.ostatnio.get(a) ?? 0) - (s.ostatnio.get(b) ?? 0))
  const od = performance.now()
  while (kolej.length && performance.now() - od < SZUKANIE_MS) {
    const owner = kolej.shift()!
    const lista = czyje.get(owner)!
    const t = lista.pop()!
    szukaj(g, s.czeka.get(t)!, t)
    s.czeka.delete(t)
    s.ostatnio.set(owner, ++s.nr)
    if (lista.length) kolej.push(owner)
  }
  for (const t of s.czeka.keys()) zespolOf(t).szuka = true
  s.czeka.clear()
}

function szukaj(g: Game, p: Polaczenie, t: Tragarze): void {
  const z = zespolOf(t)
  const droga = znajdzDroge(g, t.owner, polaKonca(p.zrodlo), polaKonca(p.cel))
  Object.assign(z, {brakDrogi: !droga, szuka: false, wersja: g.world.wezlyVersion, sprawdzona: g.time})
  if (droga) t.droga = droga
  else delete t.droga
  g.world.touch('tragarze', t)
}

/** Droga tragarzy; null, gdy jej nie ma albo dopiero trzeba jej poszukać */
function drogaOf(g: Game, p: Polaczenie, t: Tragarze): number[] | null {
  const z = zespolOf(t)
  if (g.time - z.sprawdzona < (z.brakDrogi ? SZUKAJ_CO_MS : SPRAWDZAJ_MS)) return z.brakDrogi ? null : (t.droga ?? null)
  const [od, dokad] = [polaKonca(p.zrodlo), polaKonca(p.cel)]
  const {wezlyVersion} = g.world
  if (
    !t.droga ||
    !pasujeDo(t.droga, od, dokad) ||
    !drogaWolna(g, t.owner, t.droga) ||
    (z.wersja !== wezlyVersion && niewygodna(g, t.droga))
  ) {
    szukanieOf(g).czeka.set(t, p)
    return null
  }
  // Po starcie serwera wszyscy pytają naraz, więc następne sprawdzenie każdy dostaje w innej sekundzie
  z.sprawdzona = z.sprawdzona === -Infinity ? g.time - (t.id % 5) * 1000 : g.time
  z.brakDrogi = z.szuka = false
  return t.droga
}

export type Przestoj = 'bez-drogi' | 'szuka' | 'bez-pieniedzy' | 'nieobecny'

/** Dlaczego ci tragarze w ogóle nie pracują; null, gdy mogą iść */
export function przestojOf(g: Game, t: Tragarze): Przestoj | null {
  const p = g.world.players.get(t.owner)
  if (!p || !g.isActive(t.owner)) return 'nieobecny'
  if (p.money < 1) return 'bez-pieniedzy'
  const z = zespolOf(t)
  return z.brakDrogi ? 'bez-drogi' : z.szuka ? 'szuka' : null
}
const placi = (g: Game, t: Tragarze): boolean => g.isActive(t.owner) && g.world.players.get(t.owner)!.money >= 1

/** Chwila, o której ktoś z tej trasy może wyjść, albo null, gdy w tej sekundzie nikogo już nie ma */
function wyjscie(g: Game, t: Tragarze): number | null {
  const z = zespolOf(t)
  while (z.wraca.length && z.wraca[0]! <= g.time) z.wraca.shift()
  const wolny = z.wraca.length < t.ile ? 0 : z.wraca[z.wraca.length - t.ile]!
  const t0 = Math.max(g.time, z.nastepny, wolny)
  return t0 < g.time + 1000 ? t0 : null
}

// --- Miejsce na taśmie ---

/** Tyle dzieli dwa pojemniki w tym samym miejscu: bliżej wjechałyby w siebie */
const SZCZELINA_MS = 450
const PRZESUN_MS = 150
interface Tasmowe {
  /** Kiedy ostatnio coś wyjechało z tej bramki */
  bramki: Map<number, number>
  /** Pole i pas -> chwile, o których coś tamtędy jedzie, rosnąco */
  szczeliny: Map<number, number[]>
}
const tasmowe = new WeakMap<Game, Tasmowe>()
function tasmoweOf(g: Game): Tasmowe {
  let t = tasmowe.get(g)
  if (!t) tasmowe.set(g, (t = {bramki: new Map(), szczeliny: new Map()}))
  return t
}

const pasy = new WeakMap<Polaczenie, number[]>()
/** Pola taśmy po kolei, każde z pasem, którym się jedzie. Na rozjeździe pasy się krzyżują, więc zajmuje się go cały. */
function pasyOf(g: Game, p: Polaczenie): number[] {
  let out = pasy.get(p)
  if (out) return out
  const {droga} = p.tasma!
  out = []
  for (let i = 2; i < droga.length - 2; i += 2) {
    const [x, y] = [droga[i]!, droga[i + 1]!]
    const t = g.world.tasma(x, y)
    const rozjazd = t && ramiona(t).toString(2).replaceAll('0', '').length > 2
    out.push(tileKey(x, y) * 5 + (rozjazd ? 4 : dirTo(x, y, droga[i + 2]!, droga[i + 3]!)! / 2))
  }
  pasy.set(p, out)
  return out
}

/** Pierwsza chwila na liście, która nie jest wcześniejsza niż `at` */
function odChwili(lista: readonly number[], at: number): number {
  let [a, b] = [0, lista.length]
  while (a < b) {
    const m = (a + b) >> 1
    if (lista[m]! < at) a = m + 1
    else b = m
  }
  return a
}

/** Chwila, o której pojemnik może wjechać na taśmę i nikogo po drodze nie potrąci; od razu zajmuje mu miejsce */
function wjazd(g: Game, p: Polaczenie): number | null {
  const {bramki, szczeliny} = tasmoweOf(g)
  const {wy} = p.tasma!
  const pola = pasyOf(g, p)
  for (let t0 = Math.max(g.time, (bramki.get(wy) ?? 0) + ODSTEP_POJEMNIKOW_MS); t0 < g.time + 1000; t0 += PRZESUN_MS) {
    const kiedy = (i: number): number => t0 + ((i + 0.5) / TEMPO_TASMY) * 1000
    const wolno = pola.every((key, i) => {
      const lista = szczeliny.get(key)
      return !lista || !(lista[odChwili(lista, kiedy(i) - SZCZELINA_MS)]! < kiedy(i) + SZCZELINA_MS)
    })
    if (!wolno) continue
    for (const [i, key] of pola.entries()) {
      const lista = szczeliny.get(key) ?? []
      if (!lista.length) szczeliny.set(key, lista)
      while (lista.length && lista[0]! < g.time - 1000) lista.shift()
      lista.splice(odChwili(lista, kiedy(i)), 0, kiedy(i))
    }
    bramki.set(wy, t0)
    return t0
  }
  return null
}

// --- Liczniki z ostatniej minuty ---

const MINUTA = 60_000
interface Wpis {
  goods: Goods
  n: number
  koszt: number
  at: number
}
const liczniki = new WeakMap<Game, Map<string, Wpis[]>>()
function licznikOf(g: Game, key: string): Wpis[] {
  let all = liczniki.get(g)
  if (!all) liczniki.set(g, (all = new Map()))
  let lista = all.get(key)
  if (!lista) all.set(key, (lista = []))
  while (lista.length && lista[0]!.at < g.time - MINUTA) lista.shift()
  return lista
}

/** Co przeszło w ostatniej minucie: trasą `t…`, bramką na zewnątrz `wy…` albo do środka `we…` */
export function ostatniaMinuta(g: Game, key: string): {ruch: Partial<Record<Goods, number>>; koszt: number} {
  const ruch: Partial<Record<Goods, number>> = {}
  let koszt = 0
  for (const one of licznikOf(g, key)) {
    ruch[one.goods] = (ruch[one.goods] ?? 0) + one.n
    koszt += one.koszt
  }
  return {ruch, koszt: Math.round(koszt)}
}

// --- Zapłata ---

/** Rachunek za noszenie przychodzi co tyle, a nie za każdy wózek osobno */
const RACHUNEK_MS = 5000
interface Rachunki {
  at: number
  komu: Map<number, number>
}
const rachunki = new WeakMap<Game, Rachunki>()
function rachunkiOf(g: Game): Rachunki {
  let r = rachunki.get(g)
  if (!r) rachunki.set(g, (r = {at: g.time, komu: new Map()}))
  return r
}

function pobierz(g: Game): void {
  const r = rachunkiOf(g)
  if (g.time - r.at < RACHUNEK_MS) return
  r.at = g.time
  for (const [id, ile] of r.komu) {
    const p = g.world.players.get(id)
    const cale = Math.floor(ile)
    if (!p) r.komu.delete(id)
    if (!p || cale < 1) continue
    r.komu.set(id, ile - cale)
    g.earn(p, -Math.min(cale, Math.max(0, Math.floor(p.money))), 'tragarze')
  }
}

// --- Co sekundę ---

/** Od kiedy garść towaru czeka, aż uzbiera się pełny wózek. Dłużej niż `POCZEKA_MS` nikt nie czeka i idzie z tym, co jest. */
const garsci = new WeakMap<Game, Map<string, number>>()
const POCZEKA_MS = 8000
function poczekal(g: Game, key: string): boolean {
  let all = garsci.get(g)
  if (!all) garsci.set(g, (all = new Map()))
  const od = all.get(key)
  if (od === undefined) all.set(key, g.time)
  return od !== undefined && g.time - od >= POCZEKA_MS
}

const sprzatane = new WeakMap<Game, number>()

export function stepTransport(g: Game): void {
  for (const l of zdejmij(g, one => one.at <= g.time)) oddaj(g, l)
  posprzataj(g)
  const {stad} = okolicaOf(g)
  for (const lista of stad.values()) rusz(g, lista)
  szukajDrog(g)
  rozeslijRuch(g)
  pobierz(g)
}

/** Przed wyłączeniem serwera wszystko, co jest w drodze, od razu dochodzi na miejsce: w zapisie świata niczego w drodze nie ma */
export function dowiezWszystko(g: Game): void {
  for (const l of zdejmij(g, () => true)) oddaj(g, l)
}

interface Zadanie extends Chce {
  p: Polaczenie
  goods: Goods
}

/** Rozsyła to, co leży w jednym miejscu: najpierw temu, komu najbardziej brakuje, a z dwóch takich samych bliższemu */
function rusz(g: Game, lista: readonly Polaczenie[]): void {
  const zadania: Zadanie[] = []
  for (const p of lista) {
    if (p.trasa && (!placi(g, p.trasa) || !drogaOf(g, p, p.trasa))) continue
    for (const goods of towaryZ(g, p)) {
      const one = chce(g, p, goods)
      if (one.ile >= 1) zadania.push({...one, p, goods})
    }
  }
  if (!zadania.length) return
  zadania.sort((a, b) => a.ranga - b.ranga || a.p.pol - b.p.pol)
  /** Towar, po który ktoś pilniejszy zaraz wróci: mniej pilni go nie ruszą */
  const czeka = new Map<Goods, number>()
  for (const z of zadania) {
    const {p, goods} = z
    const key = `${p.id} ${goods}`
    for (let trzeba = z.ile; ;) {
      const jest = doZabrania(g, p, goods, z.dla) - (czeka.get(goods) ?? 0)
      const n = Math.floor(Math.min(UDZWIG, jest, trzeba))
      if (n < 1 || (n < UDZWIG && !poczekal(g, key))) break
      const poszlo = wyprawa(g, z, n)
      if (!poszlo) {
        czeka.set(goods, (czeka.get(goods) ?? 0) + Math.min(trzeba, jest, UDZWIG * (p.trasa?.ile ?? 2)))
        break
      }
      garsci.get(g)?.delete(key)
      trzeba -= poszlo
    }
  }
}

/** Ile z `n` sztuk przejdzie przez bramę magazynu na tym końcu; zero, gdy warto chwilę poczekać na pełny wózek */
function przejdzie(g: Game, k: Koniec, n: number): number {
  if (!k.b || !czyMagazyn(k.b)) return n
  const brama = Math.floor(wBramie(g, k.b))
  return brama >= Math.min(n, czynny(k.b).magazyn!.tempo) ? Math.min(n, brama) : 0
}

/** Ktoś bierze towar i rusza; oddaje, ile sztuk poszło, a zero, gdy nie ma teraz kto albo którędy */
function wyprawa(g: Game, {p, goods, dla}: Zadanie, chcialby: number): number {
  const n = przejdzie(g, p.cel, przejdzie(g, p.zrodlo, chcialby))
  if (!n) return 0
  const t = p.trasa
  const droga = t ? drogaOf(g, p, t) : p.tasma!.droga
  const t0 = droga && (t ? wyjscie(g, t) : wjazd(g, p))
  if (t0 === null) return 0

  const {b, w} = p.zrodlo
  const przejechal = w?.s.droga?.[goods] ?? 0
  let znaki: Znaki = b && czyMagazyn(b) ? znakiDla(b, goods, n, dla) : {}
  let wzial: number
  if (w) {
    const z = zRampy(g, w.s, goods, n, p.cel.b !== undefined && potrzebuje(p.cel.b, goods))
    wzial = z.ile
    znaki = z.znaki
  } else wzial = zabierz(g, b, goods, n, dla)
  if (wzial < 1) return 0
  for (const k of [p.zrodlo, p.cel]) if (k.b && czyMagazyn(k.b)) przezBrame(g, k.b, wzial)

  pokazPrzewoz(g, {id: p.id, rodzaj: t ? 'tragarze' : 'tasma', droga: droga!})
  wyslij(g, {przewoz: p.id, z: p.z, do: p.do, owner: p.owner, goods, n: wzial, znaki, przejechal, t0})
  if (t) {
    const z = zespolOf(t)
    z.wraca.push(t0 + czasObrotu(droga!))
    z.wraca.sort((a, c) => a - c)
    z.nastepny = t0 + ODSTEP_TRAGARZY_MS
    const koszt = cenaNoszenia(p.pol, wzial) * nadzor(g, g.world.players.get(t.owner)!)
    const r = rachunkiOf(g)
    r.komu.set(t.owner, (r.komu.get(t.owner) ?? 0) + koszt)
    licznikOf(g, `t${t.id}`).push({goods, n: wzial, koszt, at: g.time})
  } else licznikOf(g, `wy${p.tasma!.wy}`).push({goods, n: wzial, koszt: 0, at: g.time})
  return wzial
}

/** Towar doszedł. Gdy w tym czasie zabrakło miejsca albo zniknął cały budynek, wraca tam, skąd wyszedł. */
function oddaj(g: Game, l: Ladunek): void {
  const {goods, n, znaki} = l
  const b = g.world.buildings.get(l.do)
  const s = g.world.stations.get(l.do)
  if (l.przewoz < 0) {
    const p = okolicaOf(g)
      .tu.get(l.do)
      ?.find(one => one.id === l.przewoz)
    if (p) licznikOf(g, `we${p.tasma!.we}`).push({goods, n, koszt: 0, at: g.time})
  }
  if (s && maRampe(s) && bierzeTowar(s, goods)) return naRampe(g, s, goods, n, l.przejechal, znaki)
  if (b && potrzebuje(b, goods)) return naPlac(g, b, goods, n, znaki)
  const weszlo = b && czyMagazyn(b) ? doloz(g, b, goods, n, znaki) : 0
  if (weszlo < n) zwroc(g, l, n - weszlo, podziel(znaki, weszlo)[1])
}

function zwroc(g: Game, l: Ladunek, n: number, znaki: Znaki): void {
  const {goods} = l
  const s = g.world.stations.get(l.z)
  if (s && maRampe(s)) return naRampe(g, s, goods, n, l.przejechal, znaki)
  const b = g.world.buildings.get(l.z)
  let zostalo = n
  if (b && czyMagazyn(b)) zostalo -= doloz(g, b, goods, n, znaki)
  else if (b && wyrobOf(g, b, czynny(b)) === goods) return naPlac(g, b, goods, n)
  const p = g.world.players.get(l.owner)
  const p0 = przewozOf(g, l.przewoz)?.droga
  if (zostalo >= 1 && p) odloz(g, p, goods, zostalo, b ?? s ?? {x: p0?.[0] ?? p.x, y: p0?.[1] ?? p.y}, b, podziel(znaki, n - zostalo)[1])
}

// --- Gdy zmienia się zabudowa ---

const stoi = (g: Game, id: number): Building | Station | undefined => g.world.buildings.get(id) ?? g.world.stations.get(id)
/** Przy przebudowie liczy się też to, co dopiero powstanie, żeby tragarze nie odeszli w połowie */
const maCoNosic = (one: Building | Station): boolean =>
  'stock' in one ? maTransport(czynny(one)) || maTransport(buildingType(one.type)) : maRampe(one)

/** Zwalnia tragarzy, którzy nie mają już dokąd chodzić, i chowa trasy, po których nic więcej nie pojedzie */
function posprzataj(g: Game): void {
  const w = g.world
  if (sprzatane.get(g) === w.wezlyVersion) return
  // Jedna mapa na całe sprzątanie: każde zwolnienie ją unieważnia, a co stoi na końcach, nie zależy od tras
  const {wezly} = okolicaOf(g)
  for (const t of w.tragarze.values()) {
    const [z, cel] = [stoi(g, t.z), stoi(g, t.do)]
    if (!z || !cel || !maCoNosic(z) || !maCoNosic(cel)) {
      w.removeTragarze(t)
      continue
    }
    const [zrodlo, koniec] = [koniecOf(g, wezly, t.z), koniecOf(g, wezly, t.do)]
    if (!zrodlo || !koniec) continue
    // Ktoś cofnął zgodę albo sprzedał budynek komuś, kto ich nie wpuszcza
    if (odstep(polaKonca(zrodlo), polaKonca(koniec)) > PROMIEN_TRAGARZA || !wolnoNosic(g, t.owner, zrodlo, koniec)) w.removeTragarze(t)
  }
  const {polaczenia} = okolicaOf(g)
  const sa = new Map(polaczenia.map(p => [p.id, p]))
  for (const id of wszystkiePrzewozy(g)) {
    const p = sa.get(id)
    const {droga} = przewozOf(g, id)!
    if (p && (!p.tasma || (droga.length === p.tasma.droga.length && droga.every((v, i) => v === p.tasma!.droga[i])))) continue
    for (const l of zdejmij(g, one => one.przewoz === id)) zwroc(g, l, l.n, l.znaki)
    schowajPrzewoz(g, id)
  }
  tasmowe.get(g)?.szczeliny.clear()
  sprzatane.set(g, w.wezlyVersion)
}

export const koniecJako = (g: Game, id: number): Koniec | null => koniecOf(g, okolicaOf(g).wezly, id)

/** Ktoś zmienił trasę: towar, który nią szedł, wraca, a ludzie ustawiają się od nowa */
export function odNowa(g: Game, t: Tragarze): void {
  for (const l of zdejmij(g, one => one.przewoz === t.id)) zwroc(g, l, l.n, l.znaki)
  schowajPrzewoz(g, t.id)
  zespoly.delete(t)
}

/** Czy ktoś stąd zabiera albo tu przynosi ten towar i naprawdę może teraz iść */
export const chodzi = (g: Game, p: Polaczenie, goods: Goods): boolean =>
  przepuszcza(p, goods) && (!p.trasa || przestojOf(g, p.trasa) === null)
