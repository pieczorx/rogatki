import {chunkKey, distance, type Point, toChunk} from '../../shared/geo.ts'
import type {Trasa} from '../../shared/miasta.ts'
import {isBuildable, type Village} from '../../shared/worldgen.ts'
import type {Game} from '../game.ts'
import type {Player, Start, Town} from '../types.ts'
import {omijaInnych, zajeteDla} from './okolice.ts'
import {lineBetween} from './pierwsza.ts'
import {openShops} from './town.ts'

/**
 * Każdy zaczyna u siebie: dostaje dwie sąsiednie wsie na pierwszą linię i pas ziemi między nimi, w który nikt inny nie wchodzi.
 * Miejsce jest zajęte od pierwszej sekundy, więc dziesięć osób wchodzących naraz staje w dziesięciu różnych okolicach.
 * Następni zaczynają tuż obok poprzednich: do sąsiada idzie się minutę, a nie wchodzi się mu w tory.
 */

/** Tyle pól dzieli dwie wsie z jednej pary: bliżej bilet jest za grosze, dalej na tor nie wystarczy dopłata gminy */
const BLISKO = 48
const DALEKO = 92
/** Kolejne pierścienie, w których szuka się wolnej pary */
const PIERSCIENIE = [160, 320, 520, 800, 1200, 1800, 2600, 4000] as const
/** W mniejszej wsi nie ma kto jeździć */
const CHATY = 3
/** Taka część pól wokół wsi musi nadawać się pod budowę */
const PRZESTRZEN = 0.6
/** Co tyle pól i tak daleko od rynku sprawdza się teren */
const CO = 4
const WOKOL = 16

/** Tylu parom układa się tor. Droższy niż tyle zostaje na wypadek, gdyby nie było tańszego: na taki zbiera się z kwadrans. */
const PROBY = 5
const DROGO = 1800
/** Gdy z tylu par żadnej nie da się połączyć, okolica się do tego nie nadaje i nie ma po co przeglądać całego świata */
const NAJWYZEJ = 12

/** Kto zaczął w ostatnich godzinach i nie dalej niż tyle pól stąd, przy tym zaczynają następni */
const RAZEM_MS = 3 * 3_600_000
const RAZEM = 700
/** Tyle pamięta się ułożone tory; przed użyciem i tak sprawdza się, czy dalej da się je położyć */
const PAMIEC_MS = 10 * 60_000

/** Po obu stronach prostej między wsiami też wolno jechać, więc staw po drodze nie skreśla pary */
const BOKI = [0, 7, -7] as const

/** Idzie prostą między wsiami, przesuniętą w bok, i pyta o każde pole */
function wzdluz(a: Point, b: Point, bok: number, dobre: (x: number, y: number) => boolean, brzeg: number): boolean {
  const far = distance(a.x, a.y, b.x, b.y)
  const [ux, uy] = [(b.x - a.x) / far, (b.y - a.y) / far]
  for (let i = brzeg; i <= far - brzeg; i++)
    if (!dobre(Math.round(a.x + ux * i - uy * bok), Math.round(a.y + uy * i + ux * bok))) return false
  return true
}

interface Pamiec {
  /** Wieś -> czy ma dość chat i miejsca dookoła. To się nigdy nie zmienia. */
  dobre: Map<number, boolean>
  /** Para wsi -> czy po drodze nie ma wody ani skał */
  suche: Map<string, boolean>
  /** Para wsi -> najlepszy tor między nimi. Kto wchodzi po kimś, przegląda te same pary, więc bez tego sto osób liczyłoby to samo. */
  tory: Map<string, Trasa | null>
  at: number
}
const pamieci = new WeakMap<Game, Pamiec>()
function pamiecOf(g: Game): Pamiec {
  let p = pamieci.get(g)
  if (!p) pamieci.set(g, (p = {dobre: new Map(), suche: new Map(), tory: new Map(), at: g.time}))
  // Ktoś mógł w tym czasie coś zburzyć albo dobudować
  if (g.time - p.at > PAMIEC_MS) {
    p.tory.clear()
    p.at = g.time
  }
  return p
}
const raz = <K, V>(known: Map<K, V>, key: K, make: () => V): V => {
  if (!known.has(key)) known.set(key, make())
  return known.get(key)!
}

/** Wsie z tego prostokąta od najbliższej, z odległością od punktu */
const wsieOd = (g: Game, {x, y}: Point, r: number): {v: Village; far: number}[] =>
  g.world.gen
    .villagesIn(x - r, y - r, x + r, y + r)
    .map(v => ({v, far: distance(v.x, v.y, x, y)}))
    .sort((p, q) => p.far - q.far)

const paraKey = (a: Point, b: Point): string => `${a.x},${a.y},${b.x},${b.y}`

/** Wolne pary sąsiednich wsi, od najbliższej */
export function* wolnePary(g: Game, od: Point): Generator<{a: Village; b: Village}> {
  const w = g.world
  const {gen} = w
  const zajete = zajeteDla(g, null)
  const przestronna = ({x, y}: Point): boolean => {
    let [dobre, razem] = [0, 0]
    for (let dx = -WOKOL; dx <= WOKOL; dx += CO)
      for (let dy = -WOKOL; dy <= WOKOL; dy += CO) {
        razem++
        if (isBuildable(gen.kind(x + dx, y + dy))) dobre++
      }
    return dobre >= razem * PRZESTRZEN
  }
  const {dobre, suche} = pamiecOf(g)
  const wolne = new Map<number, boolean>()
  const wolna = (v: Village): boolean =>
    raz(wolne, v.site, () => !zajete(v)) && raz(dobre, v.site, () => przestronna(v) && gen.houses(v).length >= CHATY)
  // Tam, gdzie nikt jeszcze nie był, nikt nie położył toru, więc nie ma po co tworzyć tego kawałka świata
  const znane = new Map<number, boolean>()
  const tor = (x: number, y: number): boolean => {
    const key = chunkKey(toChunk(x), toChunk(y))
    let jest = znane.get(key)
    if (jest === undefined) znane.set(key, (jest = w.znany(key)))
    return jest && w.rail(x, y) !== 0
  }
  const przejezdna = (a: Village, b: Village): boolean =>
    omijaInnych(g, a, b) &&
    raz(suche, paraKey(a, b), () => BOKI.some(bok => wzdluz(a, b, bok, (x, y) => isBuildable(gen.kind(x, y)), 8))) &&
    BOKI.every(bok => wzdluz(a, b, bok, (x, y) => !tor(x, y), 0))

  let przedtem = -1
  for (const r of PIERSCIENIE) {
    for (const {v: a, far} of wsieOd(g, od, r)) {
      if (far > r || far <= przedtem || !wolna(a)) continue
      for (const {v: b, far: dalej} of wsieOd(g, a, DALEKO))
        if (dalej >= BLISKO && dalej <= DALEKO && wolna(b) && przejezdna(a, b)) yield {a, b}
    }
    przedtem = r
  }
}

/** Gdzie ta osoba naprawdę mieszka: przy tym, co ma najbliżej siebie, a bez niczego tam, gdzie zaczęła */
function dom(g: Game, p: Player): Point {
  const w = g.world
  const rzeczy: Point[] = [
    ...[...(w.stops.get(p.id) ?? [])].map(id => w.stations.get(id)!),
    ...[...(w.estates.get(p.id) ?? [])].map(id => w.buildings.get(id)!)
  ]
  const [best] = rzeczy.toSorted((a, b) => distance(a.x, a.y, p.x, p.y) - distance(b.x, b.y, p.x, p.y))
  return best ?? (p.start ? {x: p.start.a[0], y: p.start.a[1]} : p)
}

/**
 * Wokół czego szuka się miejsca: znajomego, a bez niego środka tych, którzy dopiero co zaczęli. Kolejne osoby układają się
 * wtedy w zwartą okolicę, a nie w długi sznurek. Kto zaczął u znajomego na drugim końcu świata, ten tego środka nie przesuwa.
 */
function okolica(g: Game, znajomy: Player | null): Point {
  if (znajomy) return dom(g, znajomy)
  const home = g.world.towns.get(g.world.spawnTown ?? -1)!
  let [x, y, n] = [0, 0, 0]
  for (const {start} of g.world.players.values()) {
    if (!start || g.time - start.at > RAZEM_MS || distance(...start.a, home.x, home.y) > RAZEM) continue
    x += start.a[0]
    y += start.a[1]
    n++
  }
  return n ? {x: x / n, y: y / n} : home
}

const wiesNa = (g: Game, {x, y}: Point): Town | null => {
  g.world.chunk(toChunk(x), toChunk(y))
  return g.world.townAt(x, y)
}

/**
 * Rezerwuje nowej osobie jej dwie wsie razem z gotowym planem toru: prosta między nimi bywa czysta, a peron i tak się nie mieści.
 * Null na świecie zapełnionym co do pola: wtedy zaczyna się tam, gdzie wszyscy.
 */
export function nowyStart(g: Game, znajomy: Player | null): {start: Start; trasa: Trasa} | null {
  let best: {a: Town; b: Town; trasa: Trasa} | null = null
  let proby = 0
  const {tory} = pamiecOf(g)
  for (const para of wolnePary(g, okolica(g, znajomy))) {
    const [a, b] = [wiesNa(g, para.a), wiesNa(g, para.b)]
    const trasa =
      a &&
      b &&
      lineBetween(
        g,
        a,
        b,
        raz(tory, paraKey(a, b), () => lineBetween(g, a, b))
      )
    if (trasa && trasa.track < (best?.trasa.track ?? Infinity)) best = {a, b, trasa}
    if ((best && best.trasa.track <= DROGO) || ++proby >= (best ? PROBY : NAJWYZEJ)) break
  }
  if (!best) return null
  // Bez kramu, szopy i ciucholandu nie da się zrobić pierwszych celów
  openShops(g, best.a)
  // Następni zaczynają obok ostatniej osoby, ale nie obok kogoś, kto przyszedł do znajomego na odludzie
  if (!znajomy) g.world.setSpawn(best.a)
  return {start: {a: [best.a.x, best.a.y], b: [best.b.x, best.b.y], at: g.time}, trasa: best.trasa}
}
