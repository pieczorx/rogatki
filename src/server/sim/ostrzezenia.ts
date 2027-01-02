import {DIRS, type Dir, DX, DY, hasDir, opposite, type Point, stepLength, tileKey, turnBetween} from '../../shared/geo.ts'
import {msg} from '../../shared/i18n/tlumacz.ts'
import {obieg, type Tryb} from '../../shared/kursy.ts'
import type {Powod} from '../../shared/protocol.ts'
import {poSzynach, type Szyny} from '../../shared/rail.ts'
import {planLoop} from '../../shared/semafory.ts'
import type {Game} from '../game.ts'
import type {Station, Train} from '../types.ts'
import {closedTo} from './kraksy.ts'
import {ileNaMijanke} from './mijanie.ts'
import {specOf} from './trains.ts'
import {peronyAt} from './tramwaje.ts'
import {way} from './zasieg.ts'

/**
 * Co pójdzie źle, zanim pociąg ruszy. Kurs, który sam w sobie się zgadza, potrafi utknąć o cudzy: na jednym torze dwa składy
 * staną nos w nos, gdy nie mają gdzie się minąć albo mijanka jest dla obu za krótka. Liczy się to z dróg obu kursów, więc
 * zdanie w panelu i to, co naprawdę się stanie, biorą się z tych samych torów.
 */

/** Skład mieści się na boku z takim zapasem jak u maszynisty w `mijanie.ts` */
const ZAPAS = 0.9
/** Tyle pól obok trasy to już mijanka, tylko że za krótka */
const JUZ_MIJANKA = 3
/** Tyle pól bocznego toru ogląda się z jednej zwrotnicy */
const ROZGLAD = 160

/** Co tyle pól szuka się miejsca, w którym mijanka się zmieści */
const CO = 3

interface Krok extends Point {
  /** Kierunek, w którym wjeżdża się na to pole; null na pierwszym */
  d: Dir | null
}
interface Slad {
  /** Odcinki kursu od przystanku do przystanku, każdy z polem, z którego rusza */
  odcinki: Krok[][]
  /** Klucz pola → kierunki, w których kurs przez nie jedzie, jako maska */
  kierunki: Map<number, number>
}

const slady = new WeakMap<Train, {klucz: string; slad: Slad | null}>()

/** Wszystkie pola, przez które przejedzie ten kurs; null, gdy któryś odcinek nie ma drogi */
function sladOf(g: Game, t: Train, stops: readonly Station[], tryb: Tryb): Slad | null {
  const pod = peronyAt(g, stops[0]!)[0] ?? stops[0]!
  const tory = g.network.stamp(t.layer, pod.x, pod.y, null)
  const klucz = `${tryb} ${stops.map(s => s.id).join()} ${tory} ${specOf(t).electric} ${g.track.closed.size}`
  const znany = slady.get(t)
  if (znany?.klucz === klucz) return znany.slad
  const slad = policz(g, t, stops, tryb)
  slady.set(t, {klucz, slad})
  return slad
}

function policz(g: Game, t: Train, stops: readonly Station[], tryb: Tryb): Slad | null {
  const {electric} = specOf(t)
  const rules = {closed: closedTo(g, t)}
  const kolej = obieg(stops.length, tryb).map(i => stops[i]!)
  const odcinki: Krok[][] = []
  const kierunki = new Map<number, number>()
  let skad = peronyAt(g, kolej[0]!)
  for (let i = 1; i <= kolej.length; i++) {
    const starty = skad.map(({x, y}) => ({x, y, heading: null, far: 0}))
    const to = kolej[i % kolej.length]!
    for (const start of starty) {
      const droga = way(g, t, [start], to, electric, rules)
      if (!droga) continue
      odcinki.push([{x: start.x, y: start.y, d: null}, ...droga])
      for (const {x, y, d} of droga) {
        const key = tileKey(x, y)
        kierunki.set(key, (kierunki.get(key) ?? 0) | (1 << d))
      }
      // Następny odcinek zaczyna się na torze, na którym skończył się ten
      skad = [droga.at(-1) ?? start]
      break
    }
    if (odcinki.length < i) return null
  }
  return {odcinki, kierunki}
}

/** Czy po tym polu drugi kurs jedzie naprzeciw komuś, kto wjeżdża na nie w kierunku `d` */
const naprzeciw = (inny: Slad, {x, y, d}: Krok): boolean => {
  const mask = d === null ? 0 : (inny.kierunki.get(tileKey(x, y)) ?? 0)
  return mask !== 0 && DIRS.some(k => hasDir(mask, k) && Math.abs(turnBetween(k, d!)) > 1)
}

/** Najdłuższy kawałek własnej drogi, na którym tamten nikomu nie zawadza: tam można go przepuścić */
function naSwoim(moj: Slad, inny: Slad): number {
  let most = 0
  let teraz = 0
  for (const odcinek of moj.odcinki)
    for (const krok of odcinek) {
      if (krok.d === null) continue
      teraz = naprzeciw(inny, krok) ? 0 : teraz + stepLength(krok.d)
      most = Math.max(most, teraz)
    }
  return most
}

interface Bok {
  at: Point
  /** Ile miejsca ma skład, który tam zjedzie, i ile to pól */
  miejsca: number
  pol: number
}

/** Najdłuższy tor w bok z tej trasy, także sama trasa między zwrotnicami, gdy bok jest krótszy od niej */
function najdluzszyBok(g: Game, layer: Szyny, {odcinki}: Slad, dosc: number): Bok | null {
  const mask = (x: number, y: number): number => g.world.mask(layer, x, y)
  let best: Bok | null = null
  const byly = new Set<number>()
  for (const odcinek of odcinki) {
    const numer = new Map(odcinek.map(({x, y}, i) => [tileKey(x, y), i]))
    for (const [i, {x, y, d}] of odcinek.entries()) {
      const tu = mask(x, y)
      if (byly.has(tileKey(x, y)) || DIRS.filter(k => hasDir(tu, k)).length < 3) continue
      byly.add(tileKey(x, y))
      const dalej = odcinek[i + 1]?.d ?? null
      // Na bok zjeżdża się i jadąc tam, i wracając
      const wjazdy = [d, dalej === null ? null : opposite(dalej)].filter(k => k !== null)
      for (const w of wjazdy)
        for (const k of DIRS) {
          if (!hasDir(tu, k) || Math.abs(turnBetween(w, k)) > 1 || numer.has(tileKey(x + DX[k], y + DY[k]))) continue
          const bok = wBok(mask, numer, odcinek, i, k)
          if (bok && bok.miejsca > (best?.miejsca ?? 0)) best = bok
          if (best && best.miejsca >= dosc) return best
        }
    }
  }
  return best
}

/** Idzie bokiem od zwrotnicy nr `i`, aż tor się skończy albo wróci na trasę */
function wBok(
  mask: (x: number, y: number) => number,
  numer: ReadonlyMap<number, number>,
  trasa: readonly Krok[],
  i: number,
  d: Dir
): Bok | null {
  const stos = [{x: trasa[i]!.x + DX[d], y: trasa[i]!.y + DY[d], d, pola: [] as Point[], miejsca: 0}]
  const byly = new Set<number>()
  let best: Bok | null = null
  const zapisz = (pola: readonly Point[], miejsca: number): void => {
    if (pola.length && miejsca > (best?.miejsca ?? 0)) best = {at: pola[pola.length >> 1]!, miejsca, pol: pola.length}
  }
  while (stos.length && byly.size < ROZGLAD) {
    const {x, y, d: w, pola, miejsca} = stos.pop()!
    const key = tileKey(x, y)
    const j = numer.get(key)
    if (j !== undefined) {
      zapisz(pola, miejsca)
      // Kto czeka, może stać i na trasie, a wtedy bokiem przejeżdża ten drugi
      const srodek = trasa.slice(Math.min(i, j) + 1, Math.max(i, j))
      zapisz(
        srodek,
        srodek.reduce((s, q) => s + stepLength(q.d!), 0)
      )
      continue
    }
    if (byly.has(key)) continue
    byly.add(key)
    const razem = [...pola, {x, y}]
    const dlugo = miejsca + stepLength(w)
    const dalej = DIRS.filter(k => k !== opposite(w) && hasDir(mask(x, y), k) && Math.abs(turnBetween(w, k)) <= 1)
    if (!dalej.length) zapisz(razem, dlugo)
    for (const k of dalej) stos.push({x: x + DX[k], y: y + DY[k], d: k, pola: razem, miejsca: dlugo})
  }
  return best
}

/** Środek wspólnego kawałka, możliwie tam, gdzie mijanka naprawdę się zmieści */
function gdzieMijanka(g: Game, layer: Szyny, moj: Slad, inny: Slad, n: number): Point {
  let wspolne: Krok[] = []
  let teraz: Krok[] = []
  for (const krok of moj.odcinki.flat()) {
    if (naprzeciw(inny, krok)) teraz.push(krok)
    else teraz = []
    if (teraz.length > wspolne.length) wspolne = teraz
  }
  const s = wspolne.length >> 1
  for (const skladu of [n, 0])
    for (let i = 0; i <= s; i += CO)
      for (const p of [wspolne[s + i], wspolne[s - i]]) {
        const loop = p && planLoop(g.world, layer, p.x, p.y, {tunnels: false}, skladu)
        if (loop && typeof loop !== 'string' && 'path' in loop && loop.pol >= skladu) return {x: p.x, y: p.y}
      }
  const {x, y} = wspolne[s] ?? moj.odcinki[0]![0]!
  return {x, y}
}

/** Ostatnie ostrzeżenie o mijance: na jaki skład i na jakiej trasie */
const brakuje = new WeakMap<Train, {n: number; slad: Slad}>()

/** Ile pól ma mieć mijanka w tym miejscu dla kogoś, kto jeszcze nie jeździ, ale właśnie układa kurs */
export function trzebaNowym(g: Game, layer: Szyny, x: number, y: number): number {
  let most = 0
  for (const t of g.world.trains.values()) {
    const b = t.layer === layer ? brakuje.get(t) : undefined
    if (b && b.n > most && b.slad.kierunki.has(tileKey(x, y))) most = b.n
  }
  return most
}

/**
 * Z kim ten kurs stanie nos w nos i gdzie temu zaradzić; null, gdy wszyscy się miną. Po chwili `until` oddaje 'liczy',
 * a policzone drogi zostają w pamięci, więc następne pytanie rusza dalej.
 */
export function ostrzez(g: Game, t: Train, stops: readonly Station[], tryb: Tryb, until = Infinity): Powod | null | 'liczy' {
  const {layer} = t
  if (!poSzynach(layer) || stops.length < 2) return null
  const moj = sladOf(g, t, stops, tryb)
  if (!moj) return null
  brakuje.delete(t)
  const moja = specOf(t).length + ZAPAS
  const siec = (s: Station): number => g.network.component(layer, s.x, s.y)
  const dom = siec(stops[0]!)
  for (const o of g.world.trains.values()) {
    if (o === t || o.layer !== layer || o.garaz || o.driver?.kind !== 'maszynista' || o.stops.length < 2) continue
    const jego = o.stops.flatMap(id => g.world.stations.get(id) ?? [])
    if (jego.length < 2 || siec(jego[0]!) !== dom) continue
    if (performance.now() > until) return 'liczy'
    const inny = sladOf(g, o, jego, o.tryb ?? 'petla')
    if (!inny || !moj.odcinki.some(k => k.some(krok => naprzeciw(inny, krok)))) continue
    const jej = specOf(o).length + ZAPAS
    if (naSwoim(moj, inny) >= moja || naSwoim(inny, moj) >= jej) continue
    const dosc = Math.min(moja, jej)
    const bok = najdluzszyBok(g, layer, moj, dosc)
    if (bok && bok.miejsca >= dosc) continue
    const n = ileNaMijanke(Math.max(specOf(t).length, specOf(o).length))
    brakuje.set(t, {n, slad: moj})
    const drugi = {id: o.id, name: o.name, ...(o.owner !== t.owner && {kto: g.nameOf(o.owner)})}
    if (bok && bok.pol >= JUZ_MIJANKA)
      return {
        text: msg('{drugi} jedzie tędy z przeciwka, a mijanka jest za krótka: ma {a} {a|pole|pola|pól}, trzeba {n}. Wydłuż ją.', {
          drugi: o.name,
          a: bok.pol,
          n
        }),
        ...bok.at,
        rada: 'tor',
        drugi
      }
    return {
      text: msg('{drugi} jedzie tędy z przeciwka i nie miną się na jednym torze. Zbuduj tu mijankę na {n} {n|pole|pola|pól}.', {
        drugi: o.name,
        n
      }),
      ...gdzieMijanka(g, layer, moj, inny, n),
      rada: 'mijanka',
      drugi
    }
  }
  return null
}
