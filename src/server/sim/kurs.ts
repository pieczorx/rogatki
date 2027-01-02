import {TRAVEL_RATE} from '../../shared/balance.ts'
import {czynny} from '../../shared/budowy.ts'
import {type Dir, DIRS, dirsOf, distance, DX, DY, opposite, type Point, stepLength, tileKey, turnBetween} from '../../shared/geo.ts'
import {GOODS, type Goods} from '../../shared/catalog/types.ts'
import {MinHeap} from '../../shared/heap.ts'
import {type Msg, msg, type Said} from '../../shared/i18n/tlumacz.ts'
import {type Linia, linie, type Odcinek, type Tryb, type Wezel, zmienKurs} from '../../shared/kursy.ts'
import {headingAt, headTile} from '../../shared/motion.ts'
import type {Powod, Uklad} from '../../shared/protocol.ts'
import {exits, type Layer} from '../../shared/rail.ts'
import {cargoOf} from '../../shared/zapelnienie.ts'
import type {Game} from '../game.ts'
import {stopTypeOf} from '../../shared/catalog/przystanki.ts'
import {bierzeTowar, stajePrzy} from '../../shared/surowce.ts'
import {wozi} from '../../shared/wagony.ts'
import type {Building, Station, Train} from '../types.ts'
import {semaforNa} from '../znaki.ts'
import {tempoOf, wyrobOf} from './industry.ts'
import {bannedFrom, closedTo} from './kraksy.ts'
import {magazynyGracza} from './magazyny.ts'
import {doWziecia, kupilby, przesiadki, willBuy} from './odbiorcy.ts'
import {odmowa} from './odmowy.ts'
import {areaOf, pullOf, sourceOf} from './okolica.ts'
import {dalekoDo, mapaUlic, wersjaDrutow, zasiegBezDrutu} from './autobusy.ts'
import {stationOf} from './passengers.ts'
import {mapaWody, przystanieDla, stampWody} from './promy.ts'
import {firstStop, nearest, opisStacji, peronyW, powodZ, reachOf, rehearse, startsOf, wSieci} from './zasieg.ts'
import {specOf} from './trains.ts'
import {peronyAt, trzymajPrawego} from './tramwaje.ts'
import {rampyZ, towarowy} from './wezel.ts'

/**
 * Kurs, który układa się sam. Najpierw przystanki rozlewają się po torach, aż spotkają sąsiadów, i tak powstaje mapa linii
 * (`zalej`). Z niej `linie` z shared/kursy.ts robi wszystkie sensowne kursy, a najlepszy, który pociąg naprawdę
 * przejedzie, wygrywa. Wszystko liczy się na raty, bo jedna sieć potrafi mieć dziesiątki tysięcy pól.
 */

/** Tyle przystanków bierze pod uwagę jedno układanie: najpierw własne, potem najbliższe */
const MAX_WEZLOW = 60
/** Dalej niż tyle pól nikt nie szuka sąsiada */
const MAX_ODCINEK = 1600
const MAX_STANOW = 160_000
/** Tyle przystanków naraz może iść tym samym torem w tę samą stronę, na przykład z głowicy dużej stacji */
const NAJWYZEJ = 8
const POD_PRAD = 25
/** Tyle pól wzdłuż toru przeszukuje się między przerwami */
const PORCJA = 200
/** Tyle najlepszych linii sprawdza się na prawdziwych torach, zanim gra się podda */
const PROB = 8
/** Tyle milisekund wolno liczyć w jednej odpowiedzi i w jednym takcie */
const NA_PYTANIE = 3
const NA_TAKT = 0.8
/** Tyle, gdy ktoś stoi, bo nie ma dokąd jechać, albo liczy się długi kurs, a takt ma jeszcze luz */
const NA_PILNE = 3
const LUZ_MS = 40
/** Kto liczył już tyle, ten schodzi innym z drogi i liczy się dalej na zmianę z nimi */
const DLUGO_MS = 40
/** Wynik jest dobry przez tyle, o ile nie zmieniły się tory, przystanki ani kursy innych pojazdów */
const SWIEZY_MS = 20_000

// --- Mapa linii ---

/** Czoło fali, która wyszła z przystanku */
interface Fala {
  x: number
  y: number
  d: Dir
  wezel: number
  /** Którą stroną peronu wyszła */
  strona: 0 | 1
  far: number
  /** Koszt jazdy od przystanku i do przystanku, razem z jazdą pod prąd */
  tam: number
  nazad: number
}

const strona = (s: Station, d: Dir): 0 | 1 => (Math.abs(turnBetween(s.axis, d)) < 2 ? 0 : 1)

/** Które przystanki sąsiadują ze sobą po torach i jak daleko mają do siebie */
function* zalej(
  g: Game,
  layer: Layer,
  stacje: readonly Station[],
  electric: boolean,
  closed: ((x: number, y: number, d: Dir | null) => boolean) | null
): Generator<void, Odcinek[]> {
  const w = g.world
  const lewo = layer === 'tram' ? trzymajPrawego(g) : null
  const perony = new Map(stacje.flatMap((s, i) => peronyAt(g, s).map(p => [tileKey(p.x, p.y), i] as const)))
  const byly = new Map<number, Fala[]>()
  const odcinki = new Map<string, Odcinek>()
  const heap = new MinHeap()
  const fale: Fala[] = []

  const krok = ({x, y, wezel, strona: z, far, tam, nazad}: Omit<Fala, 'd'>, d: Dir): void => {
    const [nx, ny] = [x + DX[d], y + DY[d]]
    const dalej = far + stepLength(d)
    if (dalej > MAX_ODCINEK || (electric && !w.drut(layer, nx, ny, d))) return
    if (closed && closed(nx, ny, d) !== closed(x, y, d)) return
    const [przod, tyl] = [w.znaki.at(x, y) & semaforNa(d), w.znaki.at(nx, ny) & semaforNa(opposite(d))]
    const doplata = lewo ? [lewo(nx, ny, d), lewo(x, y, opposite(d))] : [0, 0]
    if (przod && !tyl) doplata[1]! += POD_PRAD
    if (tyl && !przod) doplata[0]! += POD_PRAD
    // Przez znak kierunku jedzie się w jedną stronę, więc w drugą potrzebny jest inny tor
    if (w.zakaz(layer, x, y, d) !== null) doplata[0] = Infinity
    if (w.zakaz(layer, nx, ny, opposite(d)) !== null) doplata[1] = Infinity
    heap.push(fale.length, dalej)
    fale.push({
      x: nx,
      y: ny,
      d,
      wezel,
      strona: z,
      far: dalej,
      tam: tam + stepLength(d) + doplata[0]!,
      nazad: nazad + stepLength(d) + doplata[1]!
    })
  }
  const spotkanie = (f: Fala, wezel: number, zB: 0 | 1, tam: number, nazad: number): void => {
    const odwrotnie = wezel < f.wezel
    const o: Odcinek = odwrotnie
      ? {a: wezel, b: f.wezel, zA: zB, zB: f.strona, tam: nazad, nazad: tam}
      : {a: f.wezel, b: wezel, zA: f.strona, zB, tam, nazad}
    const key = `${o.a} ${o.b} ${o.zA} ${o.zB}`
    const old = odcinki.get(key)
    // Dwa tory obok siebie to jedna linia: każdym jedzie się w swoją stronę
    if (old) Object.assign(old, {tam: Math.min(old.tam, o.tam), nazad: Math.min(old.nazad, o.nazad)})
    else odcinki.set(key, o)
  }

  for (const [i, s] of stacje.entries()) {
    for (const p of peronyAt(g, s)) {
      for (const d of dirsOf(w.mask(layer, p.x, p.y))) krok({...p, wezel: i, strona: strona(s, d), far: 0, tam: 0, nazad: 0}, d)
    }
  }
  for (let n = 1; heap.size && n < MAX_STANOW; n++) {
    if (n % PORCJA === 0) yield
    const f = fale[heap.pop()]!
    const tile = tileKey(f.x, f.y)
    const tu = byly.get(tile * 8 + f.d)
    if (tu && (tu.length >= NAJWYZEJ || tu.some(o => o.wezel === f.wezel))) continue
    if (tu) tu.push(f)
    else byly.set(tile * 8 + f.d, [f])
    const tor = w.klucz(layer, f.x, f.y, f.d)
    const peron = perony.get(tor)
    if (peron !== undefined) {
      if (peron !== f.wezel) spotkanie(f, peron, strona(stacje[peron]!, opposite(f.d)), f.tam, f.nazad)
      continue
    }
    // Kto jechał stąd w przeciwną stronę, szedł z sąsiedniego przystanku: tamtym torem nie ma już czego szukać
    let zajete = 0
    for (const d of DIRS) {
      // Kto przejechał tędy wiaduktem, nie spotkał tego, kto przejechał pod nim
      if (Math.abs(turnBetween(f.d, opposite(d))) > 2 || w.klucz(layer, f.x, f.y, d) !== tor) continue
      for (const o of byly.get(tile * 8 + d) ?? []) {
        zajete |= 1 << opposite(d)
        if (o.wezel !== f.wezel) spotkanie(f, o.wezel, o.strona, f.tam + o.nazad, f.nazad + o.tam)
      }
    }
    for (const d of exits(w.mask(layer, f.x, f.y, f.d), f.d)) if (!(zajete & (1 << d))) krok(f, d)
  }
  return [...odcinki.values()]
}

/** Mapy linii policzone niedawno: kilka pociągów na tej samej sieci pyta o to samo */
interface Mapa {
  robota: Generator<void, Odcinek[]>
  odcinki: Odcinek[] | null
}
const mapy = new WeakMap<Game, Map<string, Mapa>>()
const NAJWIECEJ_MAP = 40

/** Drut nad torem; trolejbus pilnuje swojej sieci sam */
const naPrad = (t: Train): boolean => t.layer !== 'bus' && specOf(t).electric
/** Zmienia się razem z siecią, na której stoi pojazd; trolejbus patrzy też na druty nad ulicami */
function stampSieci(g: Game, t: Train): string {
  if (t.layer === 'woda') return stampWody(g, t)
  const {x, y} = wSieci(g, t)
  const stamp = g.network.stamp(t.layer, x, y, headingAt(t.motion, t.motion.seg))
  const n = t.layer === 'bus' ? zasiegBezDrutu(t) : Infinity
  return n < Infinity ? `${stamp} ${n} ${wersjaDrutow(g)}` : stamp
}

/** Kto nie wpuszcza tego pojazdu na swoje tory */
const cudze = (g: Game, t: Train): string => (closedTo(g, t) ? `${t.owner} ${bannedFrom(g, t.owner)} ${[...g.track.closed].join()}` : '')

function* mapaLinii(g: Game, t: Train, stacje: readonly Station[]): Generator<void, Odcinek[]> {
  const electric = naPrad(t)
  let znane = mapy.get(g)
  if (!znane) mapy.set(g, (znane = new Map()))
  const key = `${t.layer} ${stampSieci(g, t)} ${electric} ${cudze(g, t)} ${stacje.map(s => s.id).join()}`
  let mapa = znane.get(key)
  if (!mapa) {
    mapa = {robota: t.layer === 'bus' ? mapaUlic(g, t, stacje) : zalej(g, t.layer, stacje, electric, closedTo(g, t)), odcinki: null}
    znane.set(key, mapa)
    for (const old of znane.keys()) if (znane.size > NAJWIECEJ_MAP) znane.delete(old)
  }
  while (!mapa.odcinki) {
    let step
    try {
      step = mapa.robota.next()
    } catch (blad) {
      // Przerwany generator nie ruszy już dalej, więc następny pytający ma zacząć mapę od nowa
      znane.delete(key)
      throw blad
    }
    // Drugi pytający mógł w przerwie doliczyć ją do końca, a pusta zostaje po tym, komu liczenie się urwało
    if (step.done) mapa.odcinki ??= step.value ?? []
    else yield
  }
  return mapa.odcinki
}

// --- Wybór ---

/** Przystanki tej sieci, na których może stanąć ten pojazd: własne najpierw, potem najbliższe */
function* wezlyDla(g: Game, t: Train): Generator<void, Station[]> {
  if (t.layer === 'woda') {
    let all = przystanieDla(g, t)
    while (!all) {
      yield
      all = przystanieDla(g, t)
    }
    return all.sort((a, b) => Number(b.owner === t.owner) - Number(a.owner === t.owner)).slice(0, MAX_WEZLOW)
  }
  if (t.layer === 'bus') {
    for (const s of g.world.stations.values()) if (s.layer === 'bus') g.network.component('bus', s.x, s.y)
    // Z połowy przystanków wyszedłby kurs krótszy od tego, którym autobus jeździł przed restartem
    while (g.network.poznajUlice()) yield
  }
  const electric = naPrad(t)
  const suchy = t.layer === 'bus' && zasiegBezDrutu(t) === 0
  const closed = closedTo(g, t)
  const head = wSieci(g, t)
  const home = g.network.component(t.layer, head.x, head.y, headingAt(t.motion, t.motion.seg))
  const far = (s: Station): number => distance(s.x, s.y, head.x, head.y) + (s.owner === t.owner ? 0 : 1e6)
  return [...g.world.stations.values()]
    .filter(
      s =>
        s.layer === t.layer &&
        stajePrzy(specOf(t).lead, stopTypeOf(s)) &&
        (!electric || g.world.drut(t.layer, s.x, s.y, null)) &&
        (!suchy || g.world.siec(s.x, s.y)) &&
        !closed?.(s.x, s.y, null) &&
        peronyW(g, s, home).length
    )
    .sort((a, b) => far(a) - far(b))
    .slice(0, MAX_WEZLOW)
}

/** Ile innych pojazdów właściciela staje już na każdym przystanku */
function obsluga(g: Game, t: Train): Map<number, number> {
  const out = new Map<number, number>()
  for (const o of g.world.pojazdy()) {
    if (o === t || o.owner !== t.owner || o.layer !== t.layer || o.driver?.kind !== 'maszynista') continue
    for (const id of new Set(o.stops)) out.set(id, (out.get(id) ?? 0) + 1)
  }
  return out
}

const ludzieNa = (g: Game, s: Station): number => {
  const area = areaOf(g, s)
  const czeka = Object.values(s.waiting).reduce((a, b) => a + b, 0)
  return sourceOf(area) * TRAVEL_RATE + pullOf(area) / 10 + czeka / 5
}

interface Potoki {
  lista: {skad: number; dokad: number; ile: number}[]
  /** Przystanek, przez który jakiś towar nie ma dokąd jechać, bo go tam odkliknięto */
  odmowa: {s: Station; goods: Goods} | null
}

/** Co i dokąd może wozić pociąg towarowy: towar z peronów i z zakładów przy nich, i kto go kupi */
function* potoki(g: Game, t: Train, stacje: readonly Station[]): Generator<void, Potoki> {
  const daje = stacje.map(s => new Map(Object.entries(s.cargo).filter(([, n]) => n >= 1) as [Goods, number][]))
  const dodaj = (b: Building, goods: Goods, ile: number): void => {
    if (ile <= 0) return
    const w = rampyZ(g, b, goods).find(one => stacje.includes(one.s))
    if (!w) return
    const towary = daje[stacje.indexOf(w.s)]!
    towary.set(goods, (towary.get(goods) ?? 0) + ile)
  }
  for (const id of g.world.industry) {
    const b = g.world.buildings.get(id)!
    const type = czynny(b)
    const makes = wyrobOf(g, b, type)
    if (makes) dodaj(b, makes, tempoOf(g, b, type) * 60)
  }
  // Magazyn też jest źródłem, ale tylko z tym, co ma ponad zapas
  for (const b of magazynyGracza(g, t.owner))
    for (const goods of Object.keys(b.stock) as Goods[]) dodaj(b, goods, doWziecia(b, goods, 'sprzedaz') / 10)
  const dalej = przesiadki(g, t)
  const lista: Potoki['lista'] = []
  let odmowaTu: Potoki['odmowa'] = null
  for (const [skad, towary] of daje.entries()) {
    for (const [goods, ile] of towary) {
      if (!wozi(t.cars, goods)) continue
      for (const [dokad, s] of stacje.entries()) {
        if (dokad === skad) continue
        if (willBuy(g, s, goods, stacje[skad]!, t.owner) || dalej(s, goods, stacje[skad]!))
          lista.push({skad, dokad, ile: ile * GOODS[goods].price})
        else if (!odmowaTu && !bierzeTowar(s, goods) && kupilby(g, s, goods, stacje[skad]!, t.owner)) odmowaTu = {s, goods}
      }
      yield
    }
  }
  return {lista, odmowa: odmowaTu}
}

/** Co wyszło: kurs gotowy do zatwierdzenia albo powód, dla którego go nie ma */
export type Ulozony = {uklad: Uklad; powod: null} | {uklad: null; powod: Powod}

function* uloz(g: Game, t: Train): Generator<void, Ulozony> {
  const head = headTile(t.motion)
  const brak = (text: Msg, at: Point = head): Ulozony => ({uklad: null, powod: {text, x: at.x, y: at.y}})
  /** Dlaczego nie ma dokąd jechać: tak samo tłumaczy to ręczne układanie */
  const czemu = (): Ulozony => {
    const {why} = reachOf(g, t, [], 'petla')
    if (why) return {uklad: null, powod: why}
    return brak(
      specOf(t).lead.class === 'ciezarowka'
        ? 'W zasięgu tej ciężarówki nie ma dwóch ramp przy ulicy.'
        : 'W zasięgu tego pojazdu nie ma dwóch przystanków.'
    )
  }
  const wszystkie = yield* wezlyDla(g, t)
  if (wszystkie.length < 2) return czemu()
  const swoje = wszystkie.filter(s => s.owner === t.owner || (t.auto && t.stops.includes(s.id)))
  const zeSwoich = swoje.length > 1 && swoje.length < wszystkie.length ? yield* ulozZ(g, t, swoje, czemu) : null
  if (zeSwoich?.uklad && !zeSwoich.pusty) return zeSwoich
  const zCudzymi = yield* ulozZ(g, t, wszystkie, czemu)
  // Skoro cudze przystanki nic nie dają, to pojazd zostaje na swoich
  return zeSwoich?.uklad && (!zCudzymi.uklad || zCudzymi.pusty) ? zeSwoich : zCudzymi
}

/** `pusty` znaczy, że na tym kursie nie ma czego wozić */
type Proba = Ulozony & {pusty?: boolean}

/**
 * Najlepszy kurs po podanych przystankach. Cudze dochodzą dopiero, gdy ze swoich nic nie wyjdzie: kto nie prosił o jazdę do
 * sąsiada, ten szukał potem swojego pociągu na cudzej stacji.
 */
function* ulozZ(g: Game, t: Train, wszystkie: readonly Station[], czemu: () => Ulozony): Generator<void, Proba> {
  const head = headTile(t.motion)
  const wodny = t.layer === 'woda'
  const pasami = t.layer === 'bus' ? yield* dalekoDo(g, t, null, wszystkie) : null
  const near = wodny
    ? new Set(wszystkie)
    : pasami
      ? new Set(wszystkie.filter(s => pasami.has(s.id) || s === stationOf(g, t)))
      : nearest(g, t, startsOf(g, t, t.motion), undefined, wszystkie).near
  yield
  const mapa = wodny ? mapaWody(wszystkie) : yield* mapaLinii(g, t, wszystkie)

  // Z miejsca, w którym stoi, nie do każdego przystanku da się dojechać: liczy się ten kawałek mapy, na który trafi
  const osiagalne = new Set(
    wszystkie.flatMap((s, i) => (near.has(s) || peronyAt(g, s).some(p => p.x === head.x && p.y === head.y) ? [i] : []))
  )
  for (let n = -1; n < osiagalne.size;) {
    n = osiagalne.size
    for (const {a, b} of mapa) if (osiagalne.has(a) || osiagalne.has(b)) osiagalne.add(a).add(b)
  }
  const numery = [...osiagalne].sort((a, b) => a - b)
  if (numery.length < 2) return czemu()
  const nowe = new Map(numery.map((old, i) => [old, i]))
  const stacje = numery.map(i => wszystkie[i]!)
  const odcinki = mapa.flatMap(o => (nowe.has(o.a) ? [{...o, a: nowe.get(o.a)!, b: nowe.get(o.b)!}] : []))

  const {seats, speed} = specOf(t)
  const inne = obsluga(g, t)
  const wezly = stacje.map((s): Wezel => ({
    id: s.id,
    x: s.x,
    y: s.y,
    ludzie: ludzieNa(g, s),
    inne: inne.get(s.id) ?? 0,
    ...(s.owner !== t.owner && {obcy: true})
  }))
  yield
  const {room} = cargoOf(t.cars)
  const wozi = !seats && room > 0 ? yield* potoki(g, t, stacje) : undefined
  const pomysly = yield* linie(wezly, odcinki, {miejsc: seats || room || 40, tempo: speed * 0.7, ...(wozi && {potoki: wozi.lista})})
  yield

  // Kurs, który już sam się pilnuje, ma rosnąć, a nie przeskakiwać na inną gałąź
  const stary = new Set(t.auto ? t.stops : [])
  const wspolne = (l: Linia): number => l.wezly.reduce((sum, i) => sum + Number(stary.has(stacje[i]!.id)), 0)
  if (stary.size) pomysly.sort((a, b) => wspolne(b) - wspolne(a))

  let klopot: Powod | null = null
  for (const linia of pomysly.slice(0, PROB)) {
    const lista = odNajblizszego(linia, stacje, head)
    let proba = rehearse(g, t, lista, linia.tryb, firstStop(g, t, lista), performance.now() + 1)
    while (!proba.done) {
      yield
      proba = rehearse(g, t, lista, linia.tryb, firstStop(g, t, lista), performance.now() + 1)
    }
    if (proba.fault) {
      klopot ??= powodZ(proba.fault)
      continue
    }
    const jest = wozi?.lista.some(p => lista.includes(stacje[p.skad]!) && lista.includes(stacje[p.dokad]!))
    const czyje = gospodarze(g, t, lista)
    const sam = opisz(g, t, linia, lista, pomysly, stacje, inne)
    const zwykly = czyje ? msg('{opis} Staje też u kogoś: {kto}.', {opis: sam, kto: czyje}) : sam
    // Pusty kurs wyglądałby na pomyłkę gry, a to właściciel przystanku tak chciał
    const opis =
      wozi?.odmowa && !jest
        ? msg('{opis} Na razie nie ma tu czego wozić. {odmowa}', {
            opis: zwykly,
            odmowa: odmowa(g, t.owner, wozi.odmowa.s, wozi.odmowa.goods).zdanie
          })
        : zwykly
    const stops = lista.map((s, i) => opisStacji(g, t, s, lista[i - 1] ?? s, 0))
    return {uklad: {stops, tryb: linia.tryb, opis}, powod: null, ...(wozi && !jest && {pusty: true})}
  }
  return klopot ? {uklad: null, powod: klopot} : czemu()
}

/** Do kogo należą cudze przystanki z tej listy; pusty napis = wszystkie są właściciela pojazdu */
const gospodarze = (g: Game, t: Train, lista: readonly Station[]): string =>
  [...new Set(lista.flatMap(s => (s.owner === t.owner ? [] : (g.world.players.get(s.owner)?.name ?? []))))].join(', ')

/** Kurs zaczyna się blisko pojazdu: wahadło od bliższego końca, a pętla od najbliższego przystanku */
function odNajblizszego({wezly, tryb}: Linia, stacje: readonly Station[], at: Point): Station[] {
  const lista = wezly.map(i => stacje[i]!)
  const far = (s: Station): number => distance(s.x, s.y, at.x, at.y)
  if (tryb === 'wahadlo') return far(lista[0]!) <= far(lista.at(-1)!) ? lista : lista.reverse()
  const od = lista.reduce((best, s, i) => (far(s) < far(lista[best]!) ? i : best), 0)
  return [...lista.slice(od), ...lista.slice(0, od)]
}

/** Jedno zdanie o tym, co z tego wyszło i dlaczego akurat to */
function opisz(
  g: Game,
  t: Train,
  linia: Linia,
  lista: readonly Station[],
  pomysly: readonly Linia[],
  stacje: readonly Station[],
  inne: ReadonlyMap<number, number>
): Said {
  const params = {
    skad: lista[0]!.name,
    dokad: lista.at(-1)!.name,
    n: lista.length,
    pol: Math.round(linia.dlugosc),
    linii: pomysly.length
  }
  if (linia.tryb === 'petla')
    return pomysly.length > 1
      ? msg(
          'W kółko przez {n} {n|przystanek|przystanki|przystanków}, {pol} {pol|pole|pola|pól} na okrążenie. To najlepsza z {linii} możliwych linii.',
          params
        )
      : msg('W kółko przez {n} {n|przystanek|przystanki|przystanków}, {pol} {pol|pole|pola|pól} na okrążenie.', params)
  if (pomysly.length < 2) return msg('Tam i z powrotem całą linią: {skad} – {dokad}, {pol} {pol|pole|pola|pól}.', params)
  // Gdy na innej gałęzi jeździ już ktoś swój, lepiej powiedzieć to wprost niż mówić o liczbach
  const nowy = lista.some(s => !inne.has(s.id))
  const tamten =
    nowy &&
    [...g.world.pojazdy()].find(o => {
      if (o === t || o.owner !== t.owner || o.layer !== t.layer || o.driver?.kind !== 'maszynista') return false
      return o.stops.some(id => stacje.some(s => s.id === id) && !lista.some(s => s.id === id))
    })
  return tamten
    ? msg('{skad} – {dokad}, tam i z powrotem. Drugą gałąź obsługuje już {pociag}.', {...params, pociag: tamten.name})
    : msg('{skad} – {dokad}, tam i z powrotem. To najlepsza z {linii} możliwych linii.', params)
}

// --- Pytania z panelu ---

interface Robota {
  stamp: string
  /** Sieć z chwili, w której zaczęto liczyć */
  siec: string
  /** Do kiedy wynik jest świeży; liczy się od końca liczenia, bo długi kurs zająłby więcej niż to */
  until: number
  /** Ile milisekund już na to poszło */
  ms: number
  kroki: Generator<void, Ulozony>
  wynik: Ulozony | null
}
const roboty = new WeakMap<Train, Robota>()
/** Liczenie się urwało. Pojazd zostaje przy swoim kursie, a za chwilę można zapytać jeszcze raz. */
const nieWyszlo = (t: Train): Ulozony => {
  const {x, y} = headTile(t.motion)
  return {uklad: null, powod: {text: 'Nie udało się ułożyć kursu. Spróbuj za chwilę.', x, y}}
}

/** Towarowy patrzy też na to, które przystanki przyjmują jego towar */
const stampTowaru = (g: Game, t: Train): string => (towarowy(t) ? ` ${g.world.odmowyVersion}` : '')

/** Po tym poznaje się, że ułożony kurs może być już nieaktualny */
function stampOf(g: Game, t: Train): string {
  const inne = [...obsluga(g, t)].map(([id, n]) => `${id}x${n}`).join()
  return `${stampSieci(g, t)} ${g.world.stationsVersion} ${cudze(g, t)} ${t.cars.length} ${t.auto ? t.stops.join() : ''} ${inne}${stampTowaru(g, t)}`
}

/**
 * Liczy dalej najwyżej do chwili `until`; `wynik` zostaje pusty, gdy to jeszcze nie koniec. Zaczęte liczenie trwa, choćby
 * zajęło kilka minut, i od nowa rusza tylko po zmianie sieci. Z `dokoncz` długie liczenie kończy się nawet wtedy: gdy ktoś
 * ciągle coś buduje, inaczej nie skończyłoby się nigdy.
 */
function licz(g: Game, t: Train, until: number, dokoncz = false): Robota {
  const stamp = stampOf(g, t)
  let r = roboty.get(t)
  const stare = r && (r.wynik ? r.stamp !== stamp || r.until < g.time : r.stamp !== stamp && !(dokoncz && r.ms > DLUGO_MS))
  if (!r || stare) roboty.set(t, (r = {stamp, siec: siecOf(g, t), until: 0, ms: 0, kroki: uloz(g, t), wynik: null}))
  let teraz = performance.now()
  const od = teraz
  while (!r.wynik) {
    let step
    try {
      step = r.kroki.next()
    } catch (blad) {
      // Bez wyniku pętla kręciłaby się w miejscu i stanąłby cały serwer, a nie jeden pojazd
      console.error('[kurs]', t.id, blad)
      step = {done: true, value: nieWyszlo(t)} as const
    }
    teraz = performance.now()
    if (step.done) Object.assign(r, {wynik: step.value ?? nieWyszlo(t), until: g.time + SWIEZY_MS})
    else if (teraz > until) break
  }
  r.ms += teraz - od
  return r
}

/** Najlepszy kurs dla pojazdu; null = liczy się na raty i trzeba zapytać jeszcze raz */
export const ulozKurs = (g: Game, t: Train): Ulozony | null => licz(g, t, performance.now() + NA_PYTANIE).wynik

// --- Kursy, które pilnują się same ---

/** Kto czeka na ułożenie kursu. Trzy kolejki, żeby jeden długi kurs nie zatrzymał wszystkich innych. */
interface Kolejki {
  /** Stoją, bo nie mają dokąd jechać */
  stoja: Set<Train>
  /** Jadą dalej, a gra tylko sprawdza, czy linia nie urosła */
  jada: Set<Train>
  /** Liczą się długo, na przykład autobus w wielkim mieście albo prom */
  dlugie: Set<Train>
}
const kolejki = new WeakMap<Game, Kolejki>()
const siecOf = (g: Game, t: Train): string => `${stampSieci(g, t)} ${g.world.stationsVersion}${stampTowaru(g, t)}`

/**
 * Pojazd stanął: jeśli od ostatniego razu zmieniła się sieć, kurs ułoży się jeszcze raz, gdy przyjdzie jego kolej.
 * Kto `stoi`, bo nie ma dokąd jechać, wchodzi przed tych, którzy i tak jeżdżą.
 */
export function dopilnuj(g: Game, t: Train, stoi = false): void {
  if (!t.auto || t.driver?.kind !== 'maszynista' || g.track.trip(t).uklad === siecOf(g, t)) return
  let k = kolejki.get(g)
  if (!k) kolejki.set(g, (k = {stoja: new Set(), jada: new Set(), dlugie: new Set()}))
  if (k.dlugie.has(t) || k.stoja.has(t)) return
  if (stoi) k.jada.delete(t)
  k[stoi ? 'stoja' : 'jada'].add(t)
}

/**
 * Co takt: najwyżej kilka milisekund na układanie, choćby w kolejce stały setki pociągów. Długie kursy liczą się po jednym
 * i na zmianę z krótkimi: co drugi takt zaczyna się od nich, więc ani jedne, ani drugie nie czekają w nieskończoność.
 * `began` to początek taktu.
 */
export function stepKursy(g: Game, began = performance.now()): void {
  const k = kolejki.get(g)
  if (!k || !(k.stoja.size + k.jada.size + k.dlugie.size)) return
  const teraz = performance.now()
  const until = teraz + ((k.stoja.size || k.dlugie.size) && teraz - began < LUZ_MS ? NA_PILNE : NA_TAKT)
  for (const kolejka of g.tick % 2 ? [k.dlugie, k.stoja, k.jada] : [k.stoja, k.jada, k.dlugie]) {
    for (const t of kolejka) {
      if (t.auto && t.driver?.kind === 'maszynista' && g.world.pojazd(t.id) === t) {
        const r = licz(g, t, until, true)
        if (!r.wynik) {
          if (kolejka === k.dlugie || r.ms < DLUGO_MS) return
          kolejka.delete(t)
          k.dlugie.add(t)
          return
        }
        // Sieć z początku liczenia: co zbudowano w trakcie, sprawdzi się na następnym przystanku
        g.track.trip(t).uklad = r.siec
        if (r.wynik.uklad) wdroz(g, t, r.wynik.uklad)
      }
      kolejka.delete(t)
      if (performance.now() > until) return
    }
  }
}

/** Czy to ten sam kurs, choćby zaczęty z innego miejsca albo czytany od końca */
function takiSam(t: Train, stops: readonly number[], tryb: Tryb): boolean {
  if ((t.tryb ?? 'petla') !== tryb || t.stops.length !== stops.length) return false
  const od = stops.indexOf(t.stops[0]!)
  if (od < 0) return false
  const n = stops.length
  const rowne = (at: (i: number) => number): boolean => t.stops.every((id, i) => id === stops[at(i)])
  return tryb === 'petla' ? rowne(i => (od + i) % n) || rowne(i => (od - i + n) % n) : rowne(i => i) || rowne(i => n - 1 - i)
}

function wdroz(g: Game, t: Train, {stops, tryb}: Uklad): void {
  const ids = stops.map(s => s.id)
  // Przystanek zburzony w trakcie liczenia: kurs ułoży się jeszcze raz na następnym postoju
  if (takiSam(t, ids, tryb) || ids.some(id => !g.world.stations.has(id))) return
  const doszly = stops.filter(s => !t.stops.includes(s.id))
  zmienKurs(
    t,
    ids,
    tryb,
    firstStop(
      g,
      t,
      ids.flatMap(id => g.world.stations.get(id) ?? [])
    )
  )
  g.trainsChanged.add(t)
  g.world.touch('pociag', t)
  const owner = g.world.players.get(t.owner)
  if (!owner || !doszly.length || !g.ready(owner, 'kurs-auto', 4000)) return
  const opis =
    doszly.length > 1
      ? msg('{pociag} sam dopisuje do kursu {n} {n|przystanek|przystanki|przystanków}.', {pociag: t.name, n: doszly.length})
      : msg('{pociag} sam dopisuje do kursu przystanek {stacja}.', {pociag: t.name, stacja: doszly[0]!.name})
  const kto = gospodarze(
    g,
    t,
    doszly.flatMap(s => g.world.stations.get(s.id) ?? [])
  )
  g.toast(owner, kto ? msg('{opis} Staje też u kogoś: {kto}.', {opis, kto}) : opis, 'dobrze')
}
