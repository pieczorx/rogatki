import {buildingType} from './catalog/buildings.ts'
import {cenaWiaduktu, WIADUKTY, type WiaduktType} from './catalog/wiadukty.ts'
import {footAt, wlasciciel} from './drogi.ts'
import {type Dir, DX, DY, hasDir, inWorld, opposite, type Point} from './geo.ts'
import {type Msg, msg, type Said} from './i18n/tlumacz.ts'
import {cellsOf} from './obrys.ts'
import {obrys, polaToru, type Stojacy} from './przystanki.ts'
import {kierunekSciezki, TRACK_ERRORS, type TileView, type TrackError} from './rail.ts'
import {Arkusz, type UkladView, type Urwany, type Zmiana} from './ukladanie.ts'
import {dol, naGruncie, os, poleError, polaWiaduktu, type Rzut, type Wiadukt, zajeteNaRampe} from './wiadukty.ts'
import type {Wezel} from './wezly.ts'
import {isWater} from './worldgen.ts'
import {moze} from './ziemia.ts'

// Wiadukt kupuje się pusty, jak most, a dopiero potem prowadzi po nim tor, jezdnię albo chodnik. Tu jest wszystko, co
// klient pokazuje przed kliknięciem, a serwer sprawdza po nim.

export type WidokWiaduktu = UkladView & TileView

export interface Klopot {
  error: Msg
  /** Pola, o których mowa w błędzie */
  zle: Point[]
}

// --- Droga, która przez niego przechodzi ---

const OD_KONCA = 'Na wiadukt wchodzi się tylko od końca rampy'
const CALY = 'Po wiadukcie droga biegnie od końca do końca'

/** Trasa drogi podzielona na kawałki na ziemi i wiadukty, które przechodzi górą. Kawałek zachodzi na pierwsze pole rampy. */
export function podzielTrase(
  v: Pick<UkladView, 'wiadukt' | 'zgoda'>,
  path: readonly Point[],
  me: number
): {ziemia: Point[][]; gora: Wiadukt[]} | Klopot {
  const ziemia: Point[][] = []
  const gora: Wiadukt[] = []
  let from = 0
  let to = path.length
  for (let i = 0; i < path.length; i++) {
    const q = path[i]!
    const p = v.wiadukt?.(q.x, q.y)
    const d = p && kierunekSciezki(path, i)
    if (!p || d === null || d === undefined) continue
    const {w} = p
    if ((w.dir ^ d) & 3) {
      if (p.rampa) return {error: OD_KONCA, zle: [q]}
      continue
    }
    const pola = polaWiaduktu(w)
    if (d !== w.dir) pola.reverse()
    if (pola.every((k, j) => path[i + j]?.x === k.x && path[i + j]?.y === k.y)) {
      if (w.layer === 'rail' || w.layer === 'tram')
        return {error: 'Po tym wiadukcie biegnie już tor. Droga potrzebuje własnego.', zle: polaWiaduktu(w)}
      if (!moze(v, me, w.owner)) return {error: 'To cudzy wiadukt', zle: polaWiaduktu(w)}
      ziemia.push(path.slice(from, i + 1))
      gora.push(w)
      i += w.n - 1
      from = i
      continue
    }
    const koniec = (p.i === 0 && d === (i ? w.dir : opposite(w.dir))) || (p.i === w.n - 1 && d === (i ? opposite(w.dir) : w.dir))
    if (!koniec || (i && i < path.length - 1)) return {error: CALY, zle: pola.filter(k => !path.some(t => t.x === k.x && t.y === k.y))}
    // Droga dochodzi tylko do rampy: z jezdnią się połączy, a przed pustym wiaduktem po prostu się kończy
    if (w.layer === 'droga') continue
    if (i) to = i
    else from = 1
  }
  ziemia.push(path.slice(from, to))
  const kawalki = ziemia.filter(k => k.length > 1)
  return kawalki.length || gora.length ? {ziemia: kawalki, gora} : {error: CALY, zle: [path[0]!]}
}

// --- Budowa ---

export interface PlanBudowy extends Omit<Klopot, 'error'> {
  error: Msg | null
  /** Wiadukt gotowy do postawienia: z tym, co się na niego podniesie, i z poziomem gruntu */
  w: Rzut
  /** Pola drogi, która podnosi się na wiadukt */
  zmiany: Zmiana[]
  /** Jezdnia na górze, gdy podnosi się droga */
  poklad: Wezel | null
  /** Końce, które mimo drogi tuż obok się z nią nie połączą */
  urwane: Urwany[]
  cost: number
}

export type Co = (q: Point) => Said | null

/** Budynek albo przystanek na tym polu, z imienia. Obie strony mają swoje spisy, więc podają tylko to, co stoi w pobliżu. */
export function nazwaZawady(
  buildings: Iterable<{type: string; x: number; y: number; turn?: number}>,
  stations: Iterable<Stojacy & {name: string}>,
  {x, y}: Point
): Said | null {
  for (const b of buildings) {
    const type = buildingType(b.type)
    if (cellsOf(type, b.turn).some(c => b.x + c.x === x && b.y + c.y === y)) return msg(type.name)
  }
  const tu = (s: Stojacy): boolean => [...obrys(s), ...polaToru(s)].some(q => q.x === x && q.y === y)
  for (const s of stations) if (tu(s)) return msg('przystanek {nazwa}', {nazwa: s.name})
  return null
}

/** Co leży na tym polu, jednym słowem */
function coTuJest(v: WidokWiaduktu, q: Point, nazwij?: Co): Said {
  const {x, y} = q
  const nazwa = nazwij?.(q)
  if (nazwa) return nazwa
  if (v.wiadukt?.(x, y)) return msg('inny wiadukt')
  if (v.bridge(x, y)) return msg('most')
  if (v.spis.na(x, y).length) return msg('węzeł drogowy')
  if (v.road(x, y)) return footAt(v, x, y) ? msg('chodnik') : msg('droga')
  if (v.rail(x, y)) return msg('tor')
  if (v.tram(x, y)) return msg('tor tramwajowy')
  return v.przytorze?.(x, y) ? msg('semafor') : msg('coś, czego nie da się ruszyć')
}

/** Odmowa, z której wiadomo, co i na ilu polach przeszkadza */
function opis(v: WidokWiaduktu, type: WiaduktType, error: TrackError, zle: Point[], nazwij?: Co): Msg {
  const n = zle.length
  switch (error) {
    case 'rampa':
      return msg('Rampa ma {r} pól, a na {n} z nich jest już: {co}', {r: type.rampa, n, co: coTuJest(v, zle[0]!, nazwij)})
    case 'rampa-teren':
      return msg('Rampa stoi tylko na suchym lądzie, a {n} {n|jej pole wypada|jej pola wypadają|jej pól wypada} w wodzie albo w skale', {n})
    case 'stromo':
      return msg('Za stromo na rampę na {n} {n|polu|polach|polach}. Przesuń wiadukt albo obróć go w drugą stronę.', {n})
    case 'za-nisko':
      return msg('Na {n} {n|polu|polach|polach} grunt podchodzi pod samo przęsło. Przesuń wiadukt niżej albo wyżej na zboczu.', {n})
    case 'przeslo':
      return msg('Pod przęsłem stoi: {co}', {co: coTuJest(v, zle[0]!, nazwij)})
    case 'nad-glowa':
      return msg('Tędy górą biegnie już coś innego: {co}', {co: coTuJest(v, zle[0]!, nazwij)})
    default:
      return TRACK_ERRORS[error]
  }
}

const WARSTWY = ['rail', 'tram', 'droga'] as const

/** To, co biegnie wzdłuż całego wiaduktu, wejdzie na niego razem ze swoimi przejazdami pod spodem */
function podnosi(v: WidokWiaduktu, w: Rzut): Wiadukt['layer'] | Klopot {
  const pola = polaWiaduktu(w)
  const tu = opposite(w.dir)
  for (const l of WARSTWY) {
    const maski = pola.map(({x, y}) => (l === 'droga' ? v.road(x, y) : dol(v.wiadukt?.(x, y), l, v[l](x, y))) & os(w.dir))
    if (!maski.some(Boolean)) continue
    if (maski.every((m, i) => (i === w.n - 1 || hasDir(m, w.dir)) && (i === 0 || hasDir(m, tu)))) return l
    return {
      error:
        l === 'droga'
          ? 'Wzdłuż wiaduktu leży kawałek drogi. Dociągnij ją do obu końców albo zburz.'
          : 'Wzdłuż wiaduktu leży kawałek toru. Dociągnij go do obu końców albo zburz.',
      zle: pola.filter((_, i) => maski[i])
    }
  }
  return null
}

/** Co stanie się po postawieniu wiaduktu: czy się zmieści, co się na niego podniesie i ile to kosztuje */
export function planujWiadukt(v: WidokWiaduktu, rzut: Omit<Rzut, 'layer'>, me: number, nazwij?: Co): PlanBudowy {
  const base: PlanBudowy = {error: null, zle: [], w: {...rzut, layer: null}, zmiany: [], poklad: null, urwane: [], cost: 0}
  const zly = (error: Msg, zle: Point[]): PlanBudowy => ({...base, error, zle})
  const type = WIADUKTY.get(rzut.type)
  if (!type || rzut.dir & 1) return zly('Nie ma takiego wiaduktu', [])
  const pola = polaWiaduktu(rzut)
  const min = 2 * type.rampa + 1
  if (rzut.n < min)
    return zly(
      msg('Za krótko: brakuje {n} {n|pola|pól|pól}. Ten wiadukt zajmuje co najmniej {min}, bo ma dwie rampy.', {n: min - rzut.n, min}),
      pola
    )
  const za = rzut.n - 2 * type.rampa - type.max
  if (za > 0)
    return zly(msg('Za daleko o {n} {n|pole|pola|pól}: przęsło tego wiaduktu sięga {max}.', {n: za, max: type.max}), pola.slice(-za))
  if (!pola.every(q => inWorld(q.x, q.y))) return zly(TRACK_ERRORS['za-swiatem'], [])
  const layer = podnosi(v, base.w)
  if (layer && typeof layer === 'object') return zly(layer.error, layer.zle)
  const w = naGruncie(v, {...base.w, layer})
  const bledy = pola.map((_, i) => poleError(v, w, i))
  const pierwszy = bledy.find(Boolean)
  if (pierwszy) {
    const zle = pola.filter((_, i) => bledy[i] === pierwszy)
    return zly(
      layer === 'droga' && pierwszy === 'zwrotnica'
        ? 'Pod przęsłem odchodzi boczna droga i zostałaby bez połączenia'
        : opis(v, type, pierwszy, zle, nazwij),
      zle
    )
  }
  const out = {...base, w, cost: cenaWiaduktu(type, w.n)}
  if (layer !== 'droga') return out
  if (pola.some(q => v.pasy(q.x, q.y))) return zly('Na wiadukt wejdzie zwykła droga. Szerszą podniesie estakada z menu dróg.', pola)
  const cudze = pola.filter(q => !moze(v, me, wlasciciel(v, q.x, q.y)))
  if (cudze.length) return zly('To droga na cudzej ziemi', cudze)
  const a = new Arkusz(v)
  const kind = v.surface(w.x, w.y)
  for (const {x, y} of pola) {
    const road = v.road(x, y) & ~os(w.dir)
    a.set(x, y, road ? {road} : {road: 0, pasy: 0, surface: 0})
  }
  a.naWiadukt({...w, id: 0, owner: me}, kind)
  return {...out, zmiany: a.zmiany(), poklad: a.poklady[0]!, urwane: a.urwane()}
}

// --- Dopasowanie ---

/** W poprzek tego, co leży na polu: tak najczęściej ma stanąć wiadukt */
export function wPoprzek(v: WidokWiaduktu, {x, y}: Point): Dir {
  if (isWater(v.kind(x, y))) {
    const szeroko = (d: Dir): number => {
      let n = 0
      for (const k of [d, opposite(d)]) for (let i = 1; i < 24 && isWater(v.kind(x + DX[k] * i, y + DY[k] * i)); i++) n++
      return n
    }
    return szeroko(0) < szeroko(2) ? 0 : 2
  }
  const mask = v.rail(x, y) | v.tram(x, y) | v.road(x, y)
  return mask & os(2) && !(mask & os(0)) ? 0 : 2
}

/** Wiadukt w osi `dir`, którego przęsło zaczyna się tuż przed przeszkodą pod wskaźnikiem i kończy tuż za nią */
export function dopasujWiadukt(v: WidokWiaduktu, type: WiaduktType, at: Point, dir: Dir): Omit<Rzut, 'layer'> {
  const pole = (k: number): [number, number] => [at.x + DX[dir] * k, at.y + DY[dir] * k]
  const wzdluz = WARSTWY.find(l => (l === 'droga' ? v.road(at.x, at.y) : v[l](at.x, at.y)) & os(dir)) ?? null
  const zajete = (k: number): boolean => zajeteNaRampe(v, wzdluz, ...pole(k), dir)
  /** O ile pól od wskaźnika kończy się przęsło w tę stronę: tak, żeby zaraz za nim zmieściła się cała rampa */
  const kres = (s: 1 | -1, most: number): number => {
    let k = 0
    while (k < most && zajete(s * (k + 1))) k++
    const tuz = k
    for (let i = 1; i <= type.rampa; i++) {
      if (!zajete(s * (k + i))) continue
      k += i
      i = 0
      if (k > most) return tuz
    }
    return k
  }
  const wPrzod = kres(1, type.max - 1)
  const wTyl = kres(-1, type.max - 1 - wPrzod)
  const [x, y] = pole(-wTyl - type.rampa)
  return {type: type.id, x, y, dir, n: wTyl + 1 + wPrzod + 2 * type.rampa}
}
