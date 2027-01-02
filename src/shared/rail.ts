import {
  countDirs,
  type Dir,
  DIRS,
  dirsOf,
  dirTo,
  DX,
  DY,
  hasDir,
  inWorld,
  isDiagonal,
  opposite,
  type Point,
  SKOSY,
  turn,
  turnBetween,
  tileKey
} from './geo.ts'
import {type BridgeType, type Carry, isShared, type Placed} from './catalog/mosty.ts'
import {cenaWiaduktu, type WiaduktType, wiaduktType} from './catalog/wiadukty.ts'
import {MinHeap} from './heap.ts'
import {type Msg, msg} from './i18n/tlumacz.ts'
import {
  ciasnoPod,
  dol,
  gora,
  type Grunt,
  naGruncie,
  naMape,
  os,
  type PlanWiaduktu,
  podPrzeslem,
  polaWiaduktu,
  type PoleWiaduktu,
  poziomu,
  przecina,
  przyjmie,
  skoki,
  SpisWiaduktow,
  stopa,
  type Wiadukt,
  wiaduktError
} from './wiadukty.ts'
import {type PoleTasmy, tasmaZawadza} from './poleTasmy.ts'
import {isRock, isWater, Terrain} from './worldgen.ts'

/** Po czym jeździ linia. Autobus i trolejbus mają warstwę `bus`, czyli zwykłe drogi, a nie własne tory. */
export type Layer = 'rail' | 'tram' | 'bus' | 'woda'
/** Warstwy, które naprawdę mają szyny */
export type Szyny = Exclude<Layer, 'bus' | 'woda'>
export const poSzynach = (layer: Layer): layer is Szyny => layer === 'rail' || layer === 'tram'

/** Wszystko, co reguły torów muszą wiedzieć o świecie. Serwer i klient podają to ze swoich danych. */
export interface TileView {
  kind(x: number, y: number): Terrain
  /** Maski kierunków */
  rail(x: number, y: number): number
  tram(x: number, y: number): number
  road(x: number, y: number): number
  /** Dom, fabryka, złoże albo inna rzecz, przez którą nie przejedzie pociąg */
  blocked(x: number, y: number): boolean
  /** Most nad tym polem wody */
  bridge(x: number, y: number): {type: BridgeType; dir: Dir} | undefined
  /** Dlaczego tor nie przejdzie tędy w stronę `d`: węzeł, za niska estakada albo pasy szerokiej drogi */
  bezToru?(x: number, y: number, kolej: boolean, d: Dir | null): TrackError | null
  /** Pasy dla aut na szerokiej drodze: tramwaj na skos może je tylko przeciąć */
  naPasach?(x: number, y: number): boolean
  /** Nad polem wisi jezdnia: nic wysokiego tu nie stanie */
  podEstakada?(x: number, y: number): boolean
  /** Wiadukt, który stoi na tym polu albo nad nim */
  wiadukt?(x: number, y: number): PoleWiaduktu | undefined
  /** Przy torze na tym polu stoi przystanek albo semafor, więc nic nad nim nie zawiśnie */
  przytorze?(x: number, y: number): boolean
  /** Najwyższy róg pola: zero na płaskim, do 0,7 na wzgórzu */
  stok?(x: number, y: number): number
  /** Drut: 1 nad torem na ziemi, 2 nad torem na wiadukcie */
  wire?(x: number, y: number): number
  /** Taśma z towarem na tym polu; reguły są w tasmy.ts */
  tasma?(x: number, y: number): PoleTasmy | undefined
  /** Na to pole wchodzi przodem dom, który stoi frontem do drogi na skos */
  przodDomu?(x: number, y: number): boolean
}

/** Czy most na tym polu wpuści kogoś jadącego w kierunku `d`. Po moście jeździ się tylko wzdłuż. */
export const bridgeTakes = (view: Pick<TileView, 'bridge'>, x: number, y: number, d: Dir, who: Carry): boolean => {
  const b = view.bridge(x, y)
  return b !== undefined && b.type.carries.includes(who) && (b.dir & 3) === (d & 3)
}

export type Structure = 'ziemia' | 'most' | 'tunel'

export const structureAt = (kind: Terrain): Structure => (isWater(kind) ? 'most' : isRock(kind) ? 'tunel' : 'ziemia')

/** Na moście płaci się tylko za szyny, bo sam most stoi już i swoje kosztował */
export const RAIL_COST: Record<Structure, number> = {ziemia: 10, most: 10, tunel: 110}
export const TRAM_COST: Record<Structure, number> = {ziemia: 14, most: 14, tunel: 130}
/**
 * Bity warstwy `wire`: drut kolejowy na ziemi (1) i na wiadukcie (2) oraz sieć trolejbusowa. Zapisy sprzed trolejbusów mają w niej
 * najwyżej dwa pierwsze, więc znaczą to samo co dotąd.
 */
export const DRUT_KOLEI = 1 | 2
export const DRUT_ULICY = 4
export const WIRE_COST = 12
/** Dopłata do jezdni za każde pole przebite przez skałę: rura jest szersza niż kolejowa i trzeba ją wybrukować */
export const ROAD_TUNNEL = 150
export const drillCost = (kind: Terrain): number => (kind === Terrain.PEAK ? ROAD_TUNNEL * 2 : isRock(kind) ? ROAD_TUNNEL : 0)
/** Ocean jest za głęboki na filary */
export const isBridgeable = (kind: Terrain): boolean => isWater(kind) && kind !== Terrain.OCEAN

export function tileCost(kind: Terrain, layer: Layer): number {
  const costs = layer === 'rail' ? RAIL_COST : TRAM_COST
  const base = costs[structureAt(kind)]
  if (kind === Terrain.FOREST) return base + 4
  if (kind === Terrain.HILL) return base + 12
  if (kind === Terrain.PEAK) return base * 2
  return base
}

/** Dlaczego most tu nie stanie, albo null, gdy stanie */
export function bridgeError(
  view: Pick<TileView, 'kind' | 'bridge' | 'blocked' | 'podEstakada' | 'wiadukt'>,
  type: BridgeType,
  b: Omit<Placed, 'type'>
): Msg | null {
  if (b.n > type.max) return msg('Za szeroko: ten most sięga na {n} {n|pole|pola|pól}', {n: type.max})
  if (b.n < type.min) return msg('Za wąsko: ten most chce rzeki na {n} {n|pole|pola|pól}', {n: type.min})
  const at = (i: number, d: Dir = b.dir, k = 0): [number, number] => [b.x + DX[b.dir] * i + DX[d] * k, b.y + DY[b.dir] * i + DY[d] * k]
  for (let i = 0; i < b.n; i++) {
    const kind = view.kind(...at(i))
    if (!isWater(kind)) return 'Most stawia się nad wodą, od brzegu do brzegu'
    if (!isBridgeable(kind)) return TRACK_ERRORS['za-gleboko']
    if (view.bridge(...at(i))) return 'Tu już stoi most'
    if (view.podEstakada?.(...at(i))) return 'Nad tą wodą wisi już estakada'
    if (view.wiadukt?.(...at(i))) return 'Nad tą wodą biegnie już wiadukt'
  }
  for (const end of [-1, b.n]) {
    if (structureAt(view.kind(...at(end))) !== 'ziemia') return 'Most musi dojść do brzegu'
    if (view.blocked(...at(end))) return 'Na brzegu coś stoi i nie da się zejść'
  }
  // Dwa skosy krzyżują się między polami, więc żadne pole tego nie zauważy
  if (isDiagonal(b.dir))
    for (let i = 0; i <= b.n; i++) {
      const [p, q] = [view.bridge(...at(i, turn(b.dir, 3), 1)), view.bridge(...at(i, turn(b.dir, -3), 1))]
      for (const other of [p, q])
        if (other && isDiagonal(other.dir) && (other.dir & 3) !== (b.dir & 3)) return 'Dwa mosty nie mogą się przeciąć'
    }
  return null
}

export type TrackError =
  | 'za-krotki'
  | 'nie-sasiad'
  | 'za-swiatem'
  | 'zajete'
  | 'za-gleboko'
  | 'wzdluz-drogi'
  | 'zakret-drogi'
  | 'koniec-na-drodze'
  | 'skos-na-skos'
  | 'skrzyzowanie'
  | 'zla-stacja'
  | 'potrzebny-most'
  | 'brak-tuneli'
  | 'w-skale'
  | 'wezel'
  | 'pasy'
  | 'rampa'
  | 'rampa-teren'
  | 'stromo'
  | 'skala'
  | 'za-nisko'
  | 'przeslo'
  | 'nad-glowa'
  | 'rog-drogi'
  | 'skos-przez-skos'
  | 'wzdluz-wiaduktu'
  | 'pol-wiaduktu'
  | 'zwrotnica'
  | 'za-dlugie'

export const TRACK_ERRORS: Record<TrackError, string> = {
  'za-krotki': 'Tor potrzebuje co najmniej dwóch pól',
  'nie-sasiad': 'Tor nie może przeskakiwać pól',
  'za-swiatem': 'Tam kończy się świat',
  zajete: 'Coś tu stoi',
  'za-gleboko': 'Za głęboko na filary mostu',
  'wzdluz-drogi': 'Tor może drogę tylko przeciąć, prosto albo na ukos. Nie skręcaj na przejeździe.',
  'zakret-drogi': 'Droga tu skręca albo się rozwidla, a przejazd musi być prosty. Przesuń tor o kilka pól.',
  'koniec-na-drodze': 'Tor nie może się skończyć na drodze. Pociągnij go pole dalej.',
  'skos-na-skos': 'Dwa skosy minęłyby się tu rogami pól. Przesuń jeden o pole, a przetną się pośrodku.',
  'skos-przez-skos': 'Szerokiej drogi na skos tor na ukos nie przetnie. Poprowadź go tędy prosto.',
  'zla-stacja': 'Przy peronie tor musi biec prosto. Skręcić może dopiero za nim.',
  'potrzebny-most': 'Najpierw most: ten musi utrzymać pociąg',
  'brak-tuneli': 'Tunel zrobi się sam od poziomu 4, a na razie objedź tę górę',
  'w-skale': 'W skale jest już droga, a dwa tunele się nie skrzyżują',
  wezel: 'Tor zahaczy tu o węzeł drogowy',
  skrzyzowanie: 'Tor nie przejdzie przez skrzyżowanie ani zakręt szerokiej drogi. Przetnij ją tam, gdzie biegnie prosto.',
  pasy: 'Wzdłuż pasów szerokiej drogi tor się nie zmieści. Aleja z torowiskiem ma na niego miejsce.',
  rampa: 'Rampa wiaduktu potrzebuje prostego, pustego kawałka',
  'rampa-teren': 'Rampa wiaduktu stoi tylko na suchym lądzie',
  stromo: 'Za stromo na rampę wiaduktu',
  skala: 'Tędy się nie da: skała',
  'za-nisko': 'Pod wiaduktem jest tu za mało miejsca, bo grunt idzie w górę',
  przeslo: 'Pod przęsłem coś stoi',
  'nad-glowa': 'Tu już coś wisi nad głową',
  'rog-drogi': 'Droga na skos ścina róg tego pola',
  'wzdluz-wiaduktu': 'Pod wiaduktem przechodzi się tylko w poprzek',
  'pol-wiaduktu': 'Po wiadukcie tor biegnie od końca do końca',
  zwrotnica: 'Pod wiaduktem rozjazd się nie zmieści. Przesuń go o pole, a sam tor przejdzie prosto, łukiem albo na skos.',
  'za-dlugie': 'Za daleko na jedno przęsło'
}

export interface TrackLimits {
  tunnels: boolean
}

/** Szyny na polu; z `d` tylko te na poziomie, po którym jedzie się w tę stronę */
export function maskOf(view: TileView, layer: Layer, x: number, y: number, d?: Dir | null): number {
  const mask = layer === 'rail' ? view.rail(x, y) : view.tram(x, y)
  return d == null ? mask : poziomu(view.wiadukt?.(x, y), layer, mask, d)
}

/** Coś stoi na polu. Rampa też zajmuje pole, ale tor, który na nią prowadzi, ma po co na nie wejść. */
const zastawione = (view: TileView, layer: Layer, x: number, y: number): boolean =>
  (view.blocked(x, y) && !doWjazdu(view.wiadukt?.(x, y), layer)) || view.przodDomu?.(x, y) === true || tasmaZawadza(view, x, y)
const doWjazdu = (p: PoleWiaduktu | undefined, layer: Layer): boolean => p !== undefined && przyjmie(p.w, layer)

/** Czy z pola da się wyjechać prosto w obie strony: tylko tam mieści się peron */
export const straightAxis = (mask: number): Dir | null => {
  const dirs = dirsOf(mask)
  if (!dirs.length || dirs.length > 2) return null
  if (dirs.length === 2 && opposite(dirs[0]!) !== dirs[1]) return null
  return dirs[0]!
}

const isStraight = (mask: number): boolean => countDirs(mask) === 2 && hasDir(mask, opposite(dirsOf(mask)[0]!))

/** Dwie drogi przecinają się czysto: obie biegną prosto i żadna nie idzie wzdłuż drugiej */
export const crossesCleanly = (mask: number, other: number): boolean =>
  !mask || !other || (isStraight(mask) && isStraight(other) && !(mask & other))

/**
 * Czy tor i droga o takich maskach zmieszczą się na jednym polu. Na lądzie tylko na krzyż, na moście dla wszystkich
 * biegną razem, a na jego przyczółku rozchodzą się: jedno prosto, drugie w bok.
 */
export function roadMeetsRail(view: Pick<TileView, 'bridge'>, x: number, y: number, rail: number, road: number): boolean {
  if (crossesCleanly(rail, road)) return true
  const here = view.bridge(x, y)
  if (here) return isShared(here.type)
  const common = rail & road
  if (countDirs(common) !== 1 || countDirs(rail) > 2 || countDirs(road) > 2) return false
  const d = dirsOf(common)[0]!
  const next = view.bridge(x + DX[d], y + DY[d])
  return next !== undefined && isShared(next.type) && (next.dir & 3) === (d & 3)
}

/** Przejazd ze szlabanem jest tylko tam, gdzie tor i droga się krzyżują, a nie tam, gdzie razem idą przez most */
export const isCrossing = (rail: number, road: number): boolean => rail !== 0 && road !== 0 && crossesCleanly(rail, road)

/** Kolej może ulicę i tramwaj tylko przeciąć. Tramwaj jeździ ulicą, jak chce, ale kolej też tylko przecina. */
function fits(view: TileView, layer: Layer, x: number, y: number, mask: number): boolean {
  // To, co biegnie wiaduktem, nikomu na dole nie przeszkadza
  const w = view.wiadukt?.(x, y)
  const down = dol(w, layer, mask)
  if (w && !podPrzeslem(down)) return false
  if (layer === 'rail') return roadMeetsRail(view, x, y, down, view.road(x, y)) && crossesCleanly(down, dol(w, 'tram', view.tram(x, y)))
  if ((down & SKOSY) !== 0 && view.naPasach?.(x, y) && !crossesCleanly(down, view.road(x, y))) return false
  return crossesCleanly(down, dol(w, 'rail', view.rail(x, y)))
}

/** Dlaczego tor o takiej masce nie zmieści się na tym polu, chociaż `linkError` go tu wpuścił */
function czemuSieNieMiesci(view: TileView, layer: Layer, {x, y}: Point, mask: number): TrackError {
  const w = view.wiadukt?.(x, y)
  if (w && !podPrzeslem(dol(w, layer, mask))) return 'zwrotnica'
  const droga = view.road(x, y)
  if (layer !== 'rail' || !droga) return 'wzdluz-drogi'
  const tor = dol(w, layer, mask)
  if (countDirs(tor) < 2 && !(tor & droga)) return 'koniec-na-drodze'
  return isStraight(tor) && !isStraight(droga) ? 'zakret-drogi' : 'wzdluz-drogi'
}

/** Dlaczego tor z pola na sąsiednie zahaczy o wiadukt: na rampę wjeżdża się tylko od jej końca, a pod przęsłem w poprzek */
function przyWiadukcie(view: TileView, layer: Layer, x: number, y: number, d: Dir): TrackError | null {
  const [tu, tam] = [view.wiadukt?.(x, y), view.wiadukt?.(x + DX[d], y + DY[d])]
  if (!tu && !tam) return null
  if ((!tu || stopa(tu, layer, d)) && (!tam || stopa(tam, layer, opposite(d)))) return null
  if (tu?.rampa || tam?.rampa) return 'rampa'
  if ([tu, tam].some(p => p && ((p.w.dir ^ d) & 3) === 0)) return 'wzdluz-wiaduktu'
  return tam && ciasnoPod(view, tam, x + DX[d], y + DY[d]) ? 'za-nisko' : null
}

/** Czy krok w stronę `d` prowadzi z jednego pola wiaduktu na drugie, górą */
function poWiadukcie(view: TileView, layer: Layer, x: number, y: number, d: Dir): boolean {
  const [tu, tam] = [view.wiadukt?.(x, y), view.wiadukt?.(x + DX[d], y + DY[d])]
  return tu !== undefined && tu.w === tam?.w && gora(tu, layer, d)
}

/** Dlaczego nie da się połączyć pola z sąsiadem, albo null, gdy się da */
export function linkError(view: TileView, layer: Layer, x: number, y: number, d: Dir, limits: TrackLimits): TrackError | null {
  const nx = x + DX[d]
  const ny = y + DY[d]
  if (!inWorld(nx, ny)) return 'za-swiatem'
  // Co leży pod przęsłem, tego na górze nikt nie zobaczy
  if (poWiadukcie(view, layer, x, y, d)) return null
  const nad = przyWiadukcie(view, layer, x, y, d)
  if (nad) return nad
  if (zastawione(view, layer, nx, ny)) return 'zajete'
  const wall = view.bezToru?.(nx, ny, layer === 'rail', d) ?? view.bezToru?.(x, y, layer === 'rail', d)
  if (wall) return wall
  const kind = view.kind(nx, ny)
  if (isWater(kind) && !bridgeTakes(view, nx, ny, d, 'pociag')) return isBridgeable(kind) ? 'potrzebny-most' : 'za-gleboko'
  if (isWater(view.kind(x, y)) && !bridgeTakes(view, x, y, d, 'pociag')) return 'potrzebny-most'
  if (isRock(kind) && !limits.tunnels) return 'brak-tuneli'
  if (isRock(kind) && view.road(nx, ny)) return 'w-skale'
  if (isDiagonal(d)) {
    // Drugi skos łączyłby te same cztery pola na krzyż, a tam nie ma pola, na którym mogłaby stanąć zwrotnica
    const side = turn(d, 2)
    const ax = x + DX[turn(d, -1)]
    const ay = y + DY[turn(d, -1)]
    if (hasDir(view.rail(ax, ay) | view.tram(ax, ay) | view.road(ax, ay), side)) return 'skos-na-skos'
  }
  return null
}

export interface TrackCheck {
  error: TrackError | null
  /** Numer pola, na którym plan się wykłada */
  at: number
  cost: number
  /** Ile nowych pól toru powstanie */
  added: number
  bridges: number
  tunnels: number
  crossings: Point[]
  /** Nowe wiadukty ułożone już na mapie */
  wiadukty: Wiadukt[]
}

/** Kierunek, w którym ścieżka przebiega przez pole nr `i`: od niego zależy, na którym poziomie tam jest */
export const kierunekSciezki = (path: readonly Point[], i: number): Dir | null => {
  const [a, b] = i ? [path[i - 1]!, path[i]!] : [path[0]!, path[1]]
  return b ? dirTo(a.x, a.y, b.x, b.y) : null
}

/**
 * Sprawdza i wycenia tor biegnący przez kolejne pola, razem z wiaduktami, które mają na nim stanąć.
 * Pola, na których tor już leży, są za darmo.
 */
export function checkTrack(
  view: TileView,
  layer: Layer,
  path: readonly Point[],
  limits: TrackLimits,
  wiadukty: readonly PlanWiaduktu[] = []
): TrackCheck {
  const out: TrackCheck = {error: null, at: 0, cost: 0, added: 0, bridges: 0, tunnels: 0, crossings: [], wiadukty: []}
  const fail = (error: TrackError, at: number): TrackCheck => ({...out, error, at})
  if (path.length < 2) return fail('za-krotki', 0)
  const first = path[0]!
  if (!inWorld(first.x, first.y)) return fail('za-swiatem', 0)
  if (zastawione(view, layer, first.x, first.y)) return fail('zajete', 0)
  const wall = view.bezToru?.(first.x, first.y, layer === 'rail', null)
  if (wall) return fail(wall, 0)
  const firstKind = view.kind(first.x, first.y)
  if (isWater(firstKind) && !view.bridge(first.x, first.y)) return fail(isBridgeable(firstKind) ? 'potrzebny-most' : 'za-gleboko', 0)
  if (isRock(firstKind) && !limits.tunnels) return fail('brak-tuneli', 0)
  if (isRock(firstKind) && view.road(first.x, first.y)) return fail('w-skale', 0)

  const masks = new Map<string, number>()
  const key = (p: Point): string => `${p.x},${p.y}`
  const maskAt = (p: Point): number => masks.get(key(p)) ?? maskOf(view, layer, p.x, p.y)
  /** Pola, które podnoszą się na nowym wiadukcie, i numer pola ścieżki, na którym to się dzieje */
  const wGorze = new Map<string, number>()
  for (const plan of wiadukty) {
    const raw = poSzynach(layer) ? naMape(path, layer, plan) : null
    if (!raw) return fail('rampa', plan.at)
    const w = naGruncie(view, raw)
    const bad = wiaduktError(view, w)
    if (bad) return fail(bad.error, plan.at + bad.i)
    for (const [i, q] of polaWiaduktu(w).entries()) {
      if (wGorze.has(key(q))) return fail('nad-glowa', plan.at + i)
      wGorze.set(key(q), plan.at + i)
    }
    out.wiadukty.push(w)
    out.cost += cenaWiaduktu(wiaduktType(w.type), w.n)
  }
  const wzdluz = (i: number): boolean => wGorze.get(key(path[i]!)) === i
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1]!
    const b = path[i]!
    const d = dirTo(a.x, a.y, b.x, b.y)
    if (d === null) return fail('nie-sasiad', i)
    // Ta sama ścieżka nie przejdzie jeszcze raz pod wiaduktem, który dopiero stawia
    if (wGorze.has(key(b)) && !wzdluz(i)) return fail('nad-glowa', i)
    const w = view.wiadukt?.(a.x, a.y)
    const into = i > 1 ? kierunekSciezki(path, i - 1) : null
    if (into !== null && gora(w, layer, into) !== gora(w, layer, d)) return fail('wzdluz-wiaduktu', i)
    const had = hasDir(maskAt(a), d) || (wzdluz(i - 1) && wzdluz(i))
    const error = had ? null : linkError(view, layer, a.x, a.y, d, limits)
    if (error) return fail(error, i)
    masks.set(key(a), maskAt(a) | (1 << d))
    masks.set(key(b), maskAt(b) | (1 << opposite(d)))
  }
  const seen = new Set<string>()
  for (let i = 0; i < path.length; i++) {
    const p = path[i]!
    if (seen.has(key(p))) continue
    seen.add(key(p))
    if (wzdluz(i)) {
      if (!maskOf(view, layer, p.x, p.y, kierunekSciezki(path, i))) out.added++
      continue
    }
    if (!fits(view, layer, p.x, p.y, maskAt(p))) return fail(czemuSieNieMiesci(view, layer, p, maskAt(p)), i)
    const d = kierunekSciezki(path, i)
    if (maskOf(view, layer, p.x, p.y, d)) continue
    // Wiadukt już stoi, więc płaci się za same szyny
    if (d !== null && gora(view.wiadukt?.(p.x, p.y), layer, d)) {
      out.cost += tileCost(Terrain.GRASS, layer)
      out.added++
      continue
    }
    const kind = view.kind(p.x, p.y)
    out.cost += tileCost(kind, layer)
    out.added++
    if (isWater(kind)) out.bridges++
    if (isRock(kind)) out.tunnels++
    if (layer === 'rail' && isCrossing(maskAt(p), view.road(p.x, p.y))) out.crossings.push(p)
  }
  const pol = urwany(view, layer, path)
  return pol === null ? out : fail('pol-wiaduktu', pol)
}

/** Numer pola, na którym tor wchodzi na pusty wiadukt i nie dochodzi do drugiego końca: z góry nie ma zjazdu w bok */
function urwany(view: TileView, layer: Layer, path: readonly Point[]): number | null {
  const ile = new Map<Wiadukt, {at: number; i: Set<number>}>()
  for (const [at, q] of path.entries()) {
    const [p, d] = [view.wiadukt?.(q.x, q.y), kierunekSciezki(path, at)]
    if (!p || p.w.layer !== null || d === null || !gora(p, layer, d)) continue
    const seen = ile.get(p.w) ?? {at, i: new Set<number>()}
    seen.i.add(p.i)
    ile.set(p.w, seen)
  }
  for (const [w, {at, i}] of ile) if (i.size < w.n) return at
  return null
}

/**
 * Kto zaczyna albo kończy trasę na pustym wiadukcie, ten chce przejść nim cały: przesuwa oba jej końce na końce wiaduktu.
 * Kto idzie w poprzek, pod przęsłem, tego nie rusza.
 */
export function doKoncow(view: Pick<TileView, 'wiadukt'>, layer: Szyny | 'droga', from: Point, to: Point): [Point, Point] {
  const koniec = (q: Point, od: Point): Point => {
    const p = view.wiadukt?.(q.x, q.y)
    if (!p || (p.w.layer !== null && !(layer === 'droga' && p.w.layer === 'droga'))) return q
    const [dx, dy] = [Math.abs(q.x - od.x), Math.abs(q.y - od.y)]
    // Równo na skos też idzie się pod spodem: kto chce górą, ciągnie wzdłuż
    if (!p.rampa && (DX[p.w.dir] ? dy >= dx : dx >= dy)) return q
    const [a, b] = [polaWiaduktu(p.w)[0]!, polaWiaduktu(p.w).at(-1)!]
    const far = (k: Point): number => Math.hypot(k.x - od.x, k.y - od.y)
    return far(a) > far(b) ? a : b
  }
  const tam = koniec(to, from)
  return [koniec(from, tam), tam]
}

/** Pola ścieżki, nad którymi zabraknie drutu, i znacznik, którym warstwa drutu zapisuje ich poziom */
export function bezDrutu(view: TileView, path: readonly Point[], nowe: readonly Wiadukt[] = []): (Point & {bit: 1 | 2})[] {
  const wNowym = (x: number, y: number): Wiadukt | undefined => nowe.find(w => polaWiaduktu(w).some(q => q.x === x && q.y === y))
  return path.flatMap(({x, y}, i) => {
    const wire = view.wire?.(x, y) ?? 0
    const d = kierunekSciezki(path, i)
    // Podniesiony tor zabiera na górę także swój drut
    const nowy = wNowym(x, y)
    if (nowy) return wire & 1 && view.rail(x, y) & os(nowy.dir) ? [] : [{x, y, bit: 2 as const}]
    const bit = d !== null && gora(view.wiadukt?.(x, y), 'rail', d) ? 2 : 1
    return wire & bit ? [] : [{x, y, bit}]
  })
}

/** Najdłuższy odcinek, jaki da się położyć za jednym razem */
export const MAX_TILES = 400

const MAX_STATES = 60_000

/** Upodobania planisty ponad zwykłą cenę; tramwaj trzyma się dzięki nim ulicy */
export interface TrackTaste {
  /** Dopłata za wjazd na pole w kierunku `d`; Infinity = tędy nie */
  cost(x: number, y: number, d: Dir): number
  /** Czy na tym polu wolno skręcić pod kątem prostym */
  sharp?(x: number, y: number): boolean
  /** Czy na tym polu tor omija ten, który już leży: najwyżej przetnie go na krzyż. Początek i koniec trasy to wyjątek. */
  osobno?(x: number, y: number): boolean
}

/** Najtańszy tor między dwoma polami. Woli proste i łagodne łuki, chętnie korzysta z tego, co już leży. */
export function planTrack(view: TileView, layer: Layer, from: Point, to: Point, limits: TrackLimits, taste?: TrackTaste): Point[] | null {
  return szukaj(trackSteps(view, layer, from, to, limits, taste))
}

/** Czy tor przechodzi tu przez stary na krzyż, bez rozjazdu */
const naKrzyz = (stary: number, into: Dir, out: Dir): boolean => into === out && isStraight(stary) && ((dirsOf(stary)[0]! ^ out) & 3) === 2

/** Kierunki z pola `i`, które ta ścieżka dokłada do leżącego toru, i sam ten tor, oba na jej poziomie */
function nowePrzy(view: TileView, layer: Layer, path: readonly Point[], i: number): {stary: number; nowe: Dir[]} {
  const p = path[i]!
  const stary = maskOf(view, layer, p.x, p.y, kierunekSciezki(path, i))
  const [into, out] = [i ? kierunekSciezki(path, i) : null, i < path.length - 1 ? kierunekSciezki(path, i + 1) : null]
  return {stary, nowe: [into === null ? null : opposite(into), out].filter((d): d is Dir => d !== null && !hasDir(stary, d))}
}

/**
 * Pola, na których ten tor zrośnie się z leżącym: przedłuży jego koniec albo odgałęzi się od niego. Przecięcie na krzyż to nie
 * połączenie.
 */
export function polaczenia(view: TileView, layer: Layer, path: readonly Point[]): Point[] {
  return path.filter((_, i) => {
    const {stary, nowe} = nowePrzy(view, layer, path, i)
    return stary !== 0 && nowe.length > 0 && !(nowe.length === 2 && naKrzyz(stary, opposite(nowe[0]!), nowe[1]!))
  })
}

/**
 * Czy ścieżka jedzie po torze, który już leży, chociaż gracz go nie wskazał. Wolno dojechać po nim od wskazanego pola do jego ślepego
 * końca, bo wtedy przedłuża się linię.
 */
export function poStarym(
  view: TileView,
  layer: Layer,
  path: readonly Point[],
  gdzie: (x: number, y: number) => boolean = () => true
): boolean {
  const stoi = (i: number): boolean =>
    i > 0 && i < path.length && nowePrzy(view, layer, path, i - 1).nowe.every(d => d !== kierunekSciezki(path, i))
  const koniec = (i: number): boolean => countDirs(nowePrzy(view, layer, path, i).stary) === 1
  let [a, b] = [0, path.length - 1]
  while (a < b && stoi(a + 1)) a++
  while (b > a && stoi(b)) b--
  // Cała trasa już leży
  if (a === path.length - 1) return gdzie(path[0]!.x, path[0]!.y)
  if (a && !koniec(a) && gdzie(path[0]!.x, path[0]!.y)) return true
  if (b < path.length - 1 && !koniec(b) && gdzie(path.at(-1)!.x, path.at(-1)!.y)) return true
  return path.slice(a + 1, b).some((p, k) => {
    const {stary, nowe} = nowePrzy(view, layer, path, a + 1 + k)
    return stary !== 0 && gdzie(p.x, p.y) && !(nowe.length === 2 && naKrzyz(stary, opposite(nowe[0]!), nowe[1]!))
  })
}

/**
 * Tor, który łączy się z leżącym tylko tam, gdzie wskazał gracz. Bez tego planista zjeżdża na szyny obok, bo tak jest taniej,
 * i zamiast drugiej linii wychodzą dwa rozjazdy.
 */
export function planOsobno(
  view: TileView,
  layer: Layer,
  from: Point,
  to: Point,
  limits: TrackLimits,
  taste?: TrackTaste,
  gdzie: (x: number, y: number) => boolean = () => true
): Point[] | null {
  const zwykla = planTrack(view, layer, from, to, limits, taste)
  if (!zwykla || !poStarym(view, layer, zwykla, gdzie)) return zwykla
  // Wskazano dwa tory, więc połączyć je można choćby kawałkiem jednego z nich
  if (maskOf(view, layer, from.x, from.y) && maskOf(view, layer, to.x, to.y)) return zwykla
  const osobna = (cel: Point): Point[] | null => planTrack(view, layer, from, cel, limits, {cost: () => 0, ...taste, osobno: gdzie})
  const out = osobna(to)
  // Do dalszego toru z pary dochodzi się przez bliższy, a dwa pola to za mało na łuk. Bliższy tor też tam prowadzi.
  const [przed, d] = out && out.length > 2 ? [out.at(-2)!, kierunekSciezki(out, out.length - 1)!] : [null, null]
  if (przed && kanciaste(maskOf(view, layer, to.x, to.y), d) && maskOf(view, layer, przed.x, przed.y)) return osobna(przed) ?? out
  return out ?? zwykla
}

/** Czy tor jadący w stronę `d` wszedłby w leżący pod kątem prostym */
const kanciaste = (stary: number, d: Dir): boolean =>
  stary !== 0 && !dirsOf(stary).some(s => s === opposite(d) || Math.abs(turnBetween(d, s)) <= 1)

function szukaj<T>(steps: Generator<undefined, T, undefined>): T {
  let step = steps.next()
  while (!step.done) step = steps.next()
  return step.value
}

export interface TorGora {
  path: Point[]
  wiadukty: PlanWiaduktu[]
}

/**
 * To samo co `planTrack`, tylko drogi, tory i wodę omija górą, wiaduktami podanego rodzaju. W poziomie przecina je
 * dopiero tam, gdzie rampy się nie mieszczą.
 */
export function planujGora(
  view: TileView,
  layer: Szyny,
  from: Point,
  to: Point,
  limits: TrackLimits,
  type: WiaduktType,
  {taste, grunt}: {taste?: TrackTaste; grunt?: Grunt} = {}
): TorGora | null {
  const wiadukty: PlanWiaduktu[] = []
  const path = szukaj(trackSteps(view, layer, from, to, limits, taste, {type, layer, wiadukty, grunt}))
  return path && {path, wiadukty}
}

/** Ile razy ta trasa przecina coś w poziomie: inny tor, tramwaj albo ulicę */
export function przeciecia(view: TileView, layer: Szyny, {path, wiadukty}: TorGora): number {
  let sum = 0
  for (let i = 1; i < path.length - 1; i++) {
    const [{x, y}, into, out] = [path[i]!, kierunekSciezki(path, i), kierunekSciezki(path, i + 1)]
    if (into === null || out === null || gora(view.wiadukt?.(x, y), layer, out)) continue
    if (!wiadukty.some(w => i >= w.at && i < w.at + w.n)) sum += przecina(view, layer, x, y, into, out)
  }
  return sum
}

/** Ten sam świat z torem, który dopiero powstanie: na nim sprawdza się następne kawałki tego samego planu */
export function zTorem(view: TileView, layer: Szyny, {path, wiadukty}: TorGora): TileView {
  const bity = new Map<number, number>()
  const dodaj = (p: Point, d: Dir): void => void bity.set(tileKey(p.x, p.y), (bity.get(tileKey(p.x, p.y)) ?? 0) | (1 << d))
  for (let i = 1; i < path.length; i++) {
    const d = kierunekSciezki(path, i)
    if (d === null) continue
    dodaj(path[i - 1]!, d)
    dodaj(path[i]!, opposite(d))
  }
  const nowe = new SpisWiaduktow()
  for (const [i, plan] of wiadukty.entries()) {
    const w = naMape(path, layer, plan)
    if (w) nowe.add({...w, id: i + 1})
  }
  const maska = (l: Szyny, x: number, y: number): number => view[l](x, y) | (l === layer ? (bity.get(tileKey(x, y)) ?? 0) : 0)
  return {
    kind: (x, y) => view.kind(x, y),
    rail: (x, y) => maska('rail', x, y),
    tram: (x, y) => maska('tram', x, y),
    road: (x, y) => view.road(x, y),
    blocked: (x, y) => view.blocked(x, y) || nowe.na(x, y)?.rampa === true,
    bridge: (x, y) => view.bridge(x, y),
    bezToru: (x, y, kolej, d) => view.bezToru?.(x, y, kolej, d) ?? null,
    naPasach: (x, y) => view.naPasach?.(x, y) ?? false,
    podEstakada: (x, y) => view.podEstakada?.(x, y) ?? false,
    wiadukt: (x, y) => nowe.na(x, y) ?? view.wiadukt?.(x, y),
    przytorze: (x, y) => view.przytorze?.(x, y) ?? false,
    stok: (x, y) => view.stok?.(x, y) ?? 0,
    wire: (x, y) => view.wire?.(x, y) ?? 0
  }
}

/** Tyle „kosztuje” w planie z wiaduktami każde przecięcie w poziomie */
const POZIOM = 600
/** A tyle postawienie wiaduktu, oprócz długości: jeden długi jest lepszy niż dwa krótkie */
const PRZESKOK = 60

/** Tyle „kosztuje” wejście w stary tor pod kątem prostym: lepiej nadłożyć kilka pól */
const KANT = 60

/** Co tyle sprawdzonych pól szukanie toru daje się przerwać: to około milisekundy, więc nie wydłuża taktu serwera */
const PAUSE = 500

/** To samo co `planTrack`, ale po kawałku */
export function* trackSteps(
  view: TileView,
  layer: Layer,
  from: Point,
  to: Point,
  limits: TrackLimits,
  taste?: TrackTaste,
  nad?: {type: WiaduktType; layer: Szyny; wiadukty: PlanWiaduktu[]; grunt?: Grunt}
): Generator<undefined, Point[] | null, undefined> {
  if (from.x === to.x && from.y === to.y) return null
  const pad = 10 + (nad?.type.rampa ?? 0)
  const x0 = Math.min(from.x, to.x) - pad
  const y0 = Math.min(from.y, to.y) - pad
  const w = Math.max(from.x, to.x) + pad - x0 + 1
  const h = Math.max(from.y, to.y) + pad - y0 + 1
  if (w * h > 40_000) return null
  const best = new Float32Array(w * h * 8).fill(Infinity)
  const back = new Int32Array(w * h * 8).fill(-1)
  const heap = new MinHeap()
  const start = (from.y - y0) * w + from.x - x0
  const goal = (to.y - y0) * w + to.x - x0
  if (zastawione(view, layer, from.x, from.y) || zastawione(view, layer, to.x, to.y)) return null
  const [startMask, goalMask] = [maskOf(view, layer, from.x, from.y), maskOf(view, layer, to.x, to.y)]
  /** W tor na końcu trasy wchodzi się łagodnie, bo rozjazdu pod kątem prostym nikt by nie chciał */
  const kanciasto = (d: Dir): boolean => !taste?.sharp?.(to.x, to.y) && kanciaste(goalMask, d)
  const straight = RAIL_COST.ziemia
  /** Stan, do którego się przeskoczyło -> na ile pól w tył zaczyna się wiadukt */
  const przeskoki = new Map<number, number>()
  /** Koszt, z którym stan był już rozwinięty: w kolejce bywa kilka razy, a drugi raz nic nie wnosi */
  const gotowe = new Float32Array(w * h * 8).fill(-1)
  // Na jedno pole wjeżdża się z kilku stron, a pytanie o krok i o wiadukt jest za każdym razem to samo
  const kroki = new Uint8Array(w * h * 8)
  const przejdzie = (tile: number, x: number, y: number, d: Dir): boolean =>
    (kroki[tile * 8 + d] ||= linkError(view, layer, x, y, d, limits) ? 2 : 1) === 1
  const wiadukty = new Map<number, readonly number[]>()
  const skokiZ = ({layer, type, grunt}: NonNullable<typeof nad>, tile: number, x: number, y: number, d: Dir): readonly number[] => {
    let out = wiadukty.get(tile * 8 + d)
    if (!out) wiadukty.set(tile * 8 + d, (out = skoki(view, layer, x, y, d, type, grunt)))
    return out
  }

  for (const d of DIRS) {
    // Z istniejącego toru trzeba umieć wyjechać, a nie tylko go dotknąć
    if (
      startMask &&
      !hasDir(startMask, d) &&
      !dirsOf(startMask).some(s => Math.abs(turnBetween(opposite(s), d)) <= (taste?.sharp?.(from.x, from.y) ? 2 : 1))
    )
      continue
    best[start * 8 + d] = 0
    heap.push(start * 8 + d, 0)
  }
  let visited = 0
  while (heap.size && visited++ < MAX_STATES) {
    if (visited % PAUSE === 0) yield
    const state = heap.pop()
    const tile = state >> 3
    const heading = (state & 7) as Dir
    const g = best[state]!
    if (gotowe[state] === g) continue
    gotowe[state] = g
    if (tile === goal) {
      const out: Point[] = []
      const ends: {n: number; left: number}[] = []
      for (let s = state; s >= 0; s = back[s]!) {
        const p = {x: x0 + ((s >> 3) % w), y: y0 + Math.floor((s >> 3) / w)}
        const [n, d] = [przeskoki.get(s) ?? 0, (s & 7) as Dir]
        for (let i = 0; i <= n; i++) out.push({x: p.x - DX[d] * i, y: p.y - DY[d] * i})
        if (n) ends.push({n, left: out.length})
      }
      if (nad && new Set(out.map(q => tileKey(q.x, q.y))).size < out.length) return null
      for (const {n, left} of ends.reverse()) nad!.wiadukty.push({type: nad!.type.id, at: out.length - left, n})
      return out.reverse()
    }
    const x = x0 + (tile % w)
    const y = y0 + Math.floor(tile / w)
    const crossing = layer === 'rail' ? view.road(x, y) || view.tram(x, y) : view.rail(x, y)
    const bend = tile === start ? 0 : taste?.sharp?.(x, y) ? 2 : 1
    const here = view.wiadukt?.(x, y)
    const osobno = taste?.osobno?.(x, y) ? maskOf(view, layer, x, y, heading) : 0
    for (let by = -bend; by <= bend; by++) {
      const d = turn(heading, by)
      if (osobno && (tile === start ? hasDir(osobno, d) : !naKrzyz(osobno, heading, d))) continue
      const nx = x + DX[d]
      const ny = y + DY[d]
      if (nx < x0 || ny < y0 || nx >= x0 + w || ny >= y0 + h) continue
      if (here && tile !== start && gora(here, layer, d) !== gora(here, layer, heading)) continue
      const mask = maskOf(view, layer, x, y)
      const exists = hasDir(mask, d)
      const step = isDiagonal(d) ? Math.SQRT2 : 1
      // Już wiadomo, jak dojechać tam taniej, więc nie ma po co pytać, czy się da
      const least = g + Math.abs(by) * 7 + (exists ? 1 : straight * 0.6) * step
      if (least >= best[((ny - y0) * w + nx - x0) * 8 + d]! && (!nad || isDiagonal(d))) continue
      // Na przejeździe tor idzie prosto, a skręcić może tylko tam, gdzie wjeżdża na most obok drogi
      if (crossing && tile !== start && !fits(view, layer, x, y, mask | (1 << opposite(heading)) | (1 << d))) continue
      if (!exists && !przejdzie(tile, x, y, d)) continue
      const there = maskOf(view, layer, nx, ny) | (1 << opposite(d))
      if (!fits(view, layer, nx, ny, there | (1 << d)) && !fits(view, layer, nx, ny, there)) continue
      const road = layer === 'rail' && view.road(nx, ny)
      const lezy = maskOf(view, layer, nx, ny) || gora(view.wiadukt?.(nx, ny), layer, d)
      const price = exists ? 1 : lezy ? straight * 0.6 : tileCost(view.kind(nx, ny), layer)
      const fee = nad && tile !== start && !gora(here, layer, d) ? POZIOM * przecina(view, nad.layer, x, y, heading, d) : 0
      const turned = g + fee + Math.abs(by) * 7
      reach(nx, ny, d, turned + price * step + (road ? 8 : 0) + (taste?.cost(nx, ny, d) ?? 0), state, 0)
      if (!nad || isDiagonal(d)) continue
      for (const n of skokiZ(nad, tile, x, y, d)) {
        const [lx, ly] = [x + DX[d] * n, y + DY[d] * n]
        if (linkError(view, layer, lx, ly, d, limits)) continue
        const land = maskOf(view, layer, lx + DX[d], ly + DY[d]) | (1 << opposite(d))
        if (!fits(view, layer, lx + DX[d], ly + DY[d], land | (1 << d)) && !fits(view, layer, lx + DX[d], ly + DY[d], land)) continue
        if (petla(state, d, n)) continue
        const extra = taste?.cost(lx + DX[d], ly + DY[d], d) ?? 0
        reach(lx + DX[d], ly + DY[d], d, turned + PRZESKOK + n * straight + extra, state, n)
      }
    }
  }
  return null

  /** Czy ścieżka zakręciła przed skokiem kółko, żeby wziąć dłuższy rozbieg: sprawdza ostatnie pola i te pod skokiem */
  function petla(state: number, d: Dir, n: number): boolean {
    const seen = new Set<number>()
    const add = (tile: number, d: Dir, n: number): boolean => {
      for (let i = 0; i <= n; i++) {
        const at = tile - (DX[d] + DY[d] * w) * i
        if (seen.has(at)) return true
        seen.add(at)
      }
      return false
    }
    if (add((state >> 3) + (DX[d] + DY[d] * w) * (n + 1), d, n)) return true
    for (let s = state, k = 0; s >= 0 && k < 48; s = back[s]!, k++) if (add(s >> 3, (s & 7) as Dir, przeskoki.get(s) ?? 0)) return true
    return false
  }

  function reach(nx: number, ny: number, d: Dir, cost: number, state: number, jump: number): void {
    if (nx < x0 || ny < y0 || nx >= x0 + w || ny >= y0 + h) return
    const n = ((ny - y0) * w + nx - x0) * 8 + d
    if (n >> 3 === goal && kanciasto(d)) cost += KANT
    if (cost >= best[n]!) return
    best[n] = cost
    back[n] = state
    if (jump) przeskoki.set(n, jump)
    else przeskoki.delete(n)
    const rx = Math.abs(nx - to.x)
    const ry = Math.abs(ny - to.y)
    heap.push(n, cost + (Math.max(rx, ry) + 0.414 * Math.min(rx, ry)) * straight * 0.98)
  }
}

/** Dokąd można pojechać z pola, wjeżdżając w kierunku `heading`. Od najprostszego, skręt najwyżej 90°. */
export function exits(mask: number, heading: Dir): Dir[] {
  const out: Dir[] = []
  for (const by of [0, 1, -1, 2, -2]) if (hasDir(mask, turn(heading, by))) out.push(turn(heading, by))
  return out
}

/** Wybór na zwrotnicy: -1 w lewo, 0 prosto, 1 w prawo */
export type Steer = -1 | 0 | 1

export function chooseExit(options: readonly Dir[], heading: Dir, steer: Steer): Dir | null {
  if (!options.length) return null
  if (steer === 0) return options[0]!
  // Najbardziej skrajny tor po wybranej stronie; gdy takiego nie ma, ten najbliższy
  return options.reduce((best, d) => (turnBetween(heading, d) * steer > turnBetween(heading, best) * steer ? d : best))
}
