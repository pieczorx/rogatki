import {footAt} from '../../shared/drogi.ts'
import {DIRS, DX, DY, inWorld, isDiagonal, type Point, SIDES, tileKey, tileOf, turn} from '../../shared/geo.ts'
import {isWater} from '../../shared/worldgen.ts'
import {moze} from '../../shared/ziemia.ts'
import type {Game} from '../game.ts'

/**
 * Którędy idą tragarze: od ściany do ściany, najchętniej chodnikiem, a gdy go nie ma, po trawie i przez ulicę. Idą zwykle parę
 * kroków, więc szuka się po pojedynczych polach, a nie po grubej siatce z `pieszo.ts`.
 */

/** Tyle pól w bok od obu miejsc wolno obejść przeszkodę */
const OBEJSCIE = 12
/** Dłużej nikt z wózkiem nie chodzi: to już robota dla taśmy albo pociągu */
const NAJDALEJ = 48
/** Przez budynek idzie się niechętnie, więc tylko tyle, ile trzeba */
const PRZEZ_BUDYNEK = 8

/** Ile razy chętniej idzie się chodnikiem niż tędy; Infinity = nie da się przejść */
function koszt(g: Game, x: number, y: number): number {
  const w = g.world
  if (!inWorld(x, y) || w.blocked(x, y) || !g.canStand(x + 0.5, y + 0.5)) return Infinity
  const droga = w.road(x, y)
  // Zamarznięte jezioro na wiosnę puści, więc po wodzie chodzi się tylko mostem z drogą
  if (isWater(w.kind(x, y)) && !droga) return Infinity
  if (droga) return footAt(w, x, y) ? 1 : 2
  if (w.rail(x, y) || w.tram(x, y)) return 4
  return w.tasma(x, y) ? 3 : 1.6
}

const przejdzie = (g: Game, x: number, y: number): boolean => koszt(g, x, y) < Infinity

/** Budynek albo peron, przez który ci tragarze mogą przejść, gdy nie ma innej drogi: swojego szefa albo kogoś, kto go wpuszcza */
function przezSwoje(g: Game, kto: number, x: number, y: number): boolean {
  const id = g.world.occupied.get(tileKey(x, y))
  if (id === undefined) return false
  // Przystanki zapisują się tam z minusem
  return moze(g.world, kto, (id < 0 ? g.world.stations.get(-id) : g.world.buildings.get(id))?.owner)
}

/** Pola tuż przy tych ścianach, po których da się chodzić, razem ze ścianą, z której się na nie wychodzi */
function progi(sciany: readonly Point[], wolno: (x: number, y: number) => boolean): Map<number, Point> {
  const out = new Map<number, Point>()
  const mury = new Set(sciany.map(p => tileKey(p.x, p.y)))
  for (const p of sciany)
    for (const d of SIDES) {
      const [x, y] = [p.x + DX[d], p.y + DY[d]]
      const key = tileKey(x, y)
      if (!mury.has(key) && !out.has(key) && wolno(x, y)) out.set(key, p)
    }
  // Wąski przystanek nie ma własnych pól: stoi się na chodniku, przy którym stoi
  for (const p of sciany) if (!out.size && wolno(p.x, p.y)) out.set(tileKey(p.x, p.y), p)
  return out
}

/** Dwa budynki ściana w ścianę, bez ani jednego wolnego pola dookoła: towar przechodzi przez wspólne drzwi */
function wspolnaSciana(od: readonly Point[], dokad: readonly Point[]): number[] | null {
  for (const a of od) for (const b of dokad) if (Math.abs(a.x - b.x) + Math.abs(a.y - b.y) === 1) return [a.x, a.y, b.x, b.y]
  return null
}

/**
 * Droga od ściany do ściany, zapisana jak w `PrzewozInfo`; null, gdy nie ma jak przejść. Najpierw szuka się wolnych pól. Gdy ktoś
 * zabudował się dookoła, jego tragarze przechodzą przez jego własne budynki: dawniej towar szedł tamtędy sam.
 */
export const znajdzDroge = (g: Game, kto: number, od: readonly Point[], dokad: readonly Point[]): number[] | null =>
  szukaj(od, dokad, (x, y) => koszt(g, x, y)) ??
  szukaj(od, dokad, (x, y) => {
    const k = koszt(g, x, y)
    return k === Infinity && przezSwoje(g, kto, x, y) ? PRZEZ_BUDYNEK : k
  })

function szukaj(od: readonly Point[], dokad: readonly Point[], kosztPola: (x: number, y: number) => number): number[] | null {
  const wszystkie = [...od, ...dokad]
  const [x0, x1] = [Math.min(...wszystkie.map(p => p.x)) - OBEJSCIE, Math.max(...wszystkie.map(p => p.x)) + OBEJSCIE]
  const [y0, y1] = [Math.min(...wszystkie.map(p => p.y)) - OBEJSCIE, Math.max(...wszystkie.map(p => p.y)) + OBEJSCIE]
  const daleko = new Map<number, number>()
  const skad = new Map<number, number>()
  const koszty = new Map<number, number>()
  const ile = (x: number, y: number): number => {
    const key = tileKey(x, y)
    let k = koszty.get(key)
    if (k === undefined) koszty.set(key, (k = kosztPola(x, y)))
    return k
  }
  const wolno = (x: number, y: number): boolean => ile(x, y) < Infinity
  const [start, meta] = [progi(od, wolno), progi(dokad, wolno)]
  if (!start.size || !meta.size) return wspolnaSciana(od, dokad)
  // Kubełki co dziesiątą część pola zamiast kolejki priorytetowej
  const kolejka: number[][] = []
  const dojdz = (key: number, d: number, z: number | null): void => {
    if (d >= (daleko.get(key) ?? Infinity)) return
    daleko.set(key, d)
    if (z !== null) skad.set(key, z)
    ;(kolejka[Math.round(d * 10)] ??= []).push(key)
  }
  for (const key of start.keys()) {
    const {x, y} = tileOf(key)
    dojdz(key, ile(x, y), null)
  }
  const gotowe = new Set<number>()
  for (let i = 0; i < kolejka.length; i++) {
    const kubel = kolejka[i]
    for (let n = 0; kubel && n < kubel.length; n++) {
      const key = kubel[n]!
      if (gotowe.has(key)) continue
      gotowe.add(key)
      if (meta.has(key)) return zapisz(key, skad, start, meta)
      const {x, y} = tileOf(key)
      const d = daleko.get(key)!
      for (const dir of DIRS) {
        const [nx, ny] = [x + DX[dir], y + DY[dir]]
        if (nx < x0 || nx > x1 || ny < y0 || ny > y1) continue
        const k = ile(nx, ny)
        if (k === Infinity) continue
        // Na skos tylko wtedy, gdy oba pola obok są wolne: wózek nie przeciśnie się przez róg domu
        if (isDiagonal(dir) && [turn(dir, -1), turn(dir, 1)].some(b => ile(x + DX[b], y + DY[b]) === Infinity)) continue
        dojdz(tileKey(nx, ny), d + k * (isDiagonal(dir) ? Math.SQRT2 : 1), key)
      }
    }
  }
  return wspolnaSciana(od, dokad)
}

function zapisz(
  koniec: number,
  skad: ReadonlyMap<number, number>,
  start: ReadonlyMap<number, Point>,
  meta: ReadonlyMap<number, Point>
): number[] | null {
  const pola: Point[] = []
  let key: number | undefined = koniec
  let pierwsze = koniec
  for (; key !== undefined; key = skad.get(key)) pola.unshift(tileOf((pierwsze = key)))
  if (pola.length > NAJDALEJ) return null
  const [a, b] = [start.get(pierwsze)!, meta.get(koniec)!]
  return [a, ...pola, b].flatMap(p => [p.x, p.y])
}

/** Czy tą drogą dalej da się przejść. Pierwsze i ostatnie pole to ściany, więc o nie się nie pyta. */
export function drogaWolna(g: Game, kto: number, droga: readonly number[]): boolean {
  for (let i = 2; i < droga.length - 2; i += 2) {
    const [x, y] = [droga[i]!, droga[i + 1]!]
    if (!przejdzie(g, x, y) && !przezSwoje(g, kto, x, y)) return false
  }
  return true
}

/** Czy ta droga prowadzi po taśmie albo przez budynek: przejść się da, ale lepiej obok */
export function niewygodna(g: Game, droga: readonly number[]): boolean {
  for (let i = 2; i < droga.length - 2; i += 2) {
    const [x, y] = [droga[i]!, droga[i + 1]!]
    if (g.world.tasma(x, y) || g.world.occupied.has(tileKey(x, y))) return true
  }
  return false
}

/** Czy droga nadal zaczyna się i kończy w tych ścianach: po przebudowie przystanek bywa gdzie indziej */
export function pasujeDo(droga: readonly number[], od: readonly Point[], dokad: readonly Point[]): boolean {
  const w = (pola: readonly Point[], x: number, y: number): boolean => pola.some(p => p.x === x && p.y === y)
  return droga.length >= 4 && w(od, droga[0]!, droga[1]!) && w(dokad, droga.at(-2)!, droga.at(-1)!)
}
