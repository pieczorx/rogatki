import {czynny, gotowy} from '../../shared/budowy.ts'
import {MISJI_Z_RODZAJU, UCZELNIE} from '../../shared/cele/lista.ts'
import type {Mierzony} from '../../shared/cele/typy.ts'
import {CHUNK, chunkOf, distance} from '../../shared/geo.ts'
import {msg} from '../../shared/i18n/tlumacz.ts'
import {RODZINY, type Rodzina} from '../../shared/misje.ts'
import type {Layer} from '../../shared/rail.ts'
import {TITLE_IDS, titleOf} from '../../shared/titles.ts'
import {awardTitles} from '../do/fun.ts'
import type {Game} from '../game.ts'
import type {Player, Station} from '../types.ts'
import {ileGwiazdek, krainyLinii, type Linia, linieOf, ocena, odLoduDoPalm, odMorzaDoMorza} from './linie.ts'
import {stanOf} from './stan.ts'

/**
 * Liczniki, których nikt nie dodaje po jednym: ile rodzajów, jak daleko, jak dużo naraz. Mierzą się co kilka sekund
 * z tego, co gracz już ma, więc nikt nie zaczyna ich od zera.
 */

/** Pojazdy stające w tylu polach od siebie spotykają się w jednym miejscu */
const WEZEL = 12

/** Kto staje na którym przystanku. Spis jest wspólny dla wszystkich graczy i żyje kilka sekund. */
interface Postoje {
  czas: number
  /** Przystanek -> różne linie, które tu stają */
  linie: Map<number, Set<string>>
}
const spisy = new WeakMap<Game, Postoje>()

function postoje(g: Game): Postoje {
  const old = spisy.get(g)
  if (old && g.time - old.czas < 9000) return old
  const linie = new Map<number, Set<string>>()
  for (const t of g.world.pojazdy()) {
    if (t.driver?.kind !== 'maszynista' || t.stops.length < 2) continue
    const key = `${t.owner} ${t.layer} ${t.linia ?? t.id}`
    for (const id of t.stops) {
      const tu = linie.get(id)
      if (tu) tu.add(key)
      else linie.set(id, new Set([key]))
    }
  }
  const out = {czas: g.time, linie}
  spisy.set(g, out)
  return out
}

/** Ile rodzajów pojazdów staje o parę kroków od tego przystanku */
function wezel(g: Game, p: Postoje, s: Station): number {
  const warstwy = new Set<Layer>()
  for (const id of g.world.stationGrid.near(s.x, s.y, WEZEL)) {
    const o = g.world.stations.get(id)!
    if (p.linie.has(id) && distance(o.x, o.y, s.x, s.y) <= WEZEL) warstwy.add(o.layer)
  }
  return warstwy.size
}

/** Kawałki mapy, których jeszcze nikt nie przejrzał: jaka to kraina i czy stoi tam cud natury */
function obejrzyjMape(g: Game, p: Player): void {
  const {widziane, slady} = stanOf(p)
  const od = slady.mapa ?? 0
  if (od >= p.explored.length) return
  const krainy = new Set(widziane.krainy)
  const cuda = new Set(widziane.cuda)
  for (const key of p.explored.slice(od)) {
    const [x, y] = [chunkOf(key).x * CHUNK, chunkOf(key).y * CHUNK]
    krainy.add(g.world.biome(x + CHUNK / 2, y + CHUNK / 2))
    for (const s of g.world.gen.sightsIn(x, y, x + CHUNK - 1, y + CHUNK - 1)) cuda.add(s.kind)
  }
  widziane.krainy = [...krainy]
  widziane.cuda = [...cuda]
  slady.mapa = p.explored.length
}

const trojki = (p: Player): number =>
  (Object.keys(RODZINY) as Rodzina[]).filter(r => (p.stats[`misje:${r}`] ?? 0) >= MISJI_Z_RODZAJU).length

/** To, co wynika z linii: długość, krainy za oknem, miejscowości i gwiazdki */
function zLinii(p: Player, g: Game, linie: readonly Linia[]): Partial<Record<Mierzony, number>> {
  const znajomi = new Set<number>()
  const out = {'dluga-linia': 0, ekspres: 0, 'miasta-linii': 0, gwiazdki: 0, morza: 0, 'lod-palmy': 0}
  for (const l of linie) {
    const swoj = l.stops.some(s => s.owner === p.id)
    for (const s of l.stops) if (swoj && p.friends.includes(s.owner)) znajomi.add(s.owner)
    const o = ocena(l)
    if (o && ileGwiazdek(o) === 3) out.gwiazdki++
    if (!l.pola) continue
    out['dluga-linia'] = Math.max(out['dluga-linia'], l.pola)
    out['miasta-linii'] = Math.max(out['miasta-linii'], new Set(l.stops.flatMap(s => s.town ?? [])).size)
    out.ekspres = Math.max(out.ekspres, krainyLinii(g, l).size)
    if (odMorzaDoMorza(g, l)) out.morza = 1
    if (odLoduDoPalm(g, l)) out['lod-palmy'] = 1
  }
  return {...out, 'wspolne-linie': znajomi.size}
}

function zmierzone(g: Game, p: Player): Partial<Record<Mierzony, number>> {
  const w = g.world
  const c = stanOf(p)
  obejrzyjMape(g, p)
  const modele = new Set(c.widziane.modele)
  let zarobek = 0
  for (const t of w.taborOf(p.id)) {
    zarobek = Math.max(zarobek, t.earned)
    for (const car of t.cars) modele.add(car.type)
  }
  for (const s of w.promy.values()) if (s.owner === p.id) zarobek = Math.max(zarobek, s.kurs!.earned)
  c.widziane.modele = [...modele]
  const domy = [...(w.estates.get(p.id) ?? [])].map(id => w.buildings.get(id)!).filter(gotowy)
  const rodzaje = new Set(domy.map(b => czynny(b).id))
  const stacje = [...(w.stops.get(p.id) ?? [])].flatMap(id => w.stations.get(id) ?? [])
  const staje = postoje(g)
  let mieszkancy = 0
  for (const t of w.towns.values()) if (t.owner === p.id) mieszkancy = Math.max(mieszkancy, t.population)
  return {
    stemple: p.album.length,
    okazy: Object.keys(p.fish).length,
    krainy: c.widziane.krainy.length,
    'cuda-natury': c.widziane.cuda.length,
    'krainy-stacje': new Set(stacje.map(s => w.biome(s.x, s.y))).size,
    trojki: trojki(p),
    'rodzaje-budynkow': rodzaje.size,
    uczelnie: UCZELNIE.filter(id => rodzaje.has(id)).length,
    modele: modele.size,
    'rodzaje-towarow': c.widziane.towary.length,
    mieszkancy: Math.floor(mieszkancy),
    'zarobek-pojazdu': Math.floor(zarobek),
    wezel: Math.max(0, ...stacje.map(s => (staje.linie.has(s.id) ? wezel(g, staje, s) : 0))),
    'linie-przystanku': Math.max(0, ...stacje.map(s => staje.linie.get(s.id)?.size ?? 0)),
    spokoj: Math.floor((c.slady.spokoj ?? 0) / 60),
    ...zLinii(p, g, linieOf(g, p))
  }
}

/** Przy pierwszym pomiarze tytuły za to, co już było, wpadają razem z jednym napisem, a nie z dziesięcioma */
function tytulyNaraz(g: Game, p: Player): void {
  const nowe = TITLE_IDS.filter(id => !p.titles.includes(id) && (p.stats[titleOf(id).stat] ?? 0) >= titleOf(id).count)
  if (!nowe.length) return
  p.titles = [...p.titles, ...nowe]
  p.title ??= nowe[0]!
  g.tell(p, {titles: p.titles, title: p.title})
  g.toast(p, msg('Nowe tytuły w albumie: {n}', {n: nowe.length}), 'dobrze')
}

/** Mierzy wszystko i oddaje liczniki, które urosły. Żaden nigdy nie spada: zostaje najlepszy wynik. */
export function zmierz(g: Game, p: Player): Mierzony[] {
  const pierwszy = stanOf(p).slady.mapa === undefined
  const rosna: Mierzony[] = []
  for (const [stat, n] of Object.entries(zmierzone(g, p)) as [Mierzony, number][]) {
    if (n <= (p.stats[stat] ?? 0)) continue
    p.stats[stat] = n
    rosna.push(stat)
  }
  if (!rosna.length) return rosna
  g.tell(p, {stats: p.stats as Record<string, number>})
  if (pierwszy) tytulyNaraz(g, p)
  else for (const stat of rosna) awardTitles(g, p, stat)
  g.world.touch('gracz', p)
  return rosna
}
