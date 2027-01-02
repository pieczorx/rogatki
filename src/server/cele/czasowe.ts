import {
  celePory,
  celPory,
  czasWyzwania,
  GMINA_PAUZA_MS,
  iloscWyzwania,
  numerPory,
  WYZWANIA,
  WYZWANIE_IDS,
  WYZWANIE_PAUZA_MS,
  ZAMOWIENIE_MS
} from '../../shared/cele/czasowe.ts'
import type {Gmina} from '../../shared/cele/typy.ts'
import {chunkAt, distance} from '../../shared/geo.ts'
import type {Stat} from '../../shared/goals.ts'
import {msg} from '../../shared/i18n/tlumacz.ts'
import {pick} from '../../shared/random.ts'
import {zdarzenie} from '../analityka.ts'
import {type Game, refuse} from '../game.ts'
import type {Player, Town} from '../types.ts'
import {pokazCele, poLiscie, stanOf, zaplac} from './stan.ts'

/** Cele z zegarem jednego gracza: pora roku, zamówienie gminy i wyzwanie na czas */

// --- Pora roku ---

function nowaPora(g: Game, p: Player): void {
  const c = stanOf(p)
  const nr = numerPory(g.time)
  if (c.pora?.nr === nr) return
  const lista = celePory(nr)
  const cel = lista[(nr + p.id) % lista.length]!
  c.pora = {nr, id: cel.id, od: p.stats[cel.stat] ?? 0}
  pokazCele(g, p)
}

function pora(g: Game, p: Player, stat: Stat): void {
  const {pora: teraz} = stanOf(p)
  const cel = teraz && !teraz.gotowe ? celPory(teraz.id) : undefined
  if (!teraz || cel?.stat !== stat || teraz.nr !== numerPory(g.time) || (p.stats[stat] ?? 0) - teraz.od < cel.ile) return
  teraz.gotowe = true
  zdarzenie('cel', {gracz: p.id, co: `pora:${cel.id}`, ile: p.grane ?? 0})
  zaplac(g, p, 'pora', 'Na tę porę roku zrobione: {co}. +{xp} pkt i {kasa:zl}.', msg(cel.text, {n: cel.ile}))
  pokazCele(g, p)
  g.bump(p, 'pory')
}

// --- Zamówienie gminy ---

/** Tak daleko od siebie leżą miejscowości z zamówienia */
const NAJBLIZEJ = 45
const NAJDALEJ = 240

const opis = ({id, name, x, y}: Town): Gmina => ({id, name, x, y})
const para = (a: number, b: number): string => (a < b ? `${a}-${b}` : `${b}-${a}`)

/** Miejscowości, w których ten gracz ma przystanek */
function obslugiwane(g: Game, p: Player): Set<number> {
  const out = new Set<number>()
  for (const id of g.world.stops.get(p.id) ?? []) {
    const town = g.world.stations.get(id)?.town
    if (town != null) out.add(town)
  }
  return out
}

/** Skądś, gdzie gracz już jeździ, dokądś, gdzie jeszcze nie ma przystanku */
function nowaGmina(g: Game, p: Player): void {
  const c = stanOf(p)
  if (c.gmina || g.time < c.gminaPo) return
  const moje = obslugiwane(g, p)
  if (!moje.size) return
  const a = g.world.towns.get(pick([...moje], g.random))
  const widzi = g.sessions.get(p.id)?.explored
  if (!a || !widzi) return
  const obok: Town[] = []
  for (const id of g.world.townGrid.near(a.x, a.y, NAJDALEJ)) {
    const t = g.world.towns.get(id)!
    const far = distance(a.x, a.y, t.x, t.y)
    if (far < NAJBLIZEJ || far > NAJDALEJ || moje.has(id) || c.gminy.includes(para(a.id, id))) continue
    // O wsi, której gracz jeszcze nie widział, gmina nie mówi
    if (widzi.has(chunkAt(t.x, t.y))) obok.push(t)
  }
  if (!obok.length) return
  c.gmina = {a: opis(a), b: opis(pick(obok, g.random))}
  pokazCele(g, p)
}

/** Kurs z maszynistą, który staje w obu miejscowościach: pociąg, tramwaj, autobus albo prom */
function jezdzi(g: Game, p: Player, a: number, b: number): boolean {
  for (const t of g.world.pojazdy()) {
    if (t.owner !== p.id || t.driver?.kind !== 'maszynista') continue
    const miasta = t.stops.map(id => g.world.stations.get(id)?.town)
    if (miasta.includes(a) && miasta.includes(b)) return true
  }
  return false
}

function zamknijGmine(g: Game, p: Player): void {
  const c = stanOf(p)
  if (!c.gmina) return
  c.gminy = [...c.gminy, para(c.gmina.a.id, c.gmina.b.id)].slice(-200)
  delete c.gmina
  c.gminaPo = g.time + GMINA_PAUZA_MS
  pokazCele(g, p)
}

function gmina(g: Game, p: Player): void {
  const c = stanOf(p)
  const z = c.gmina
  if (!z) return nowaGmina(g, p)
  if (z.do === undefined) {
    // Miejscowość mogła się połączyć z inną albo zniknąć, zanim ktoś się zgodził
    if (g.world.towns.has(z.a.id) && g.world.towns.has(z.b.id)) return
    delete c.gmina
    pokazCele(g, p)
    return
  }
  const miejsca = {a: z.a.name, b: z.b.name}
  if (jezdzi(g, p, z.a.id, z.b.id)) {
    zamknijGmine(g, p)
    zdarzenie('cel', {gracz: p.id, co: 'gmina', ile: p.grane ?? 0})
    zaplac(g, p, 'gmina', 'Gmina dziękuje za kurs: {co}. +{xp} pkt i {kasa:zl}.', msg('{a} – {b}', miejsca), 'Zamówienie gminy zrobione!')
    g.bump(p, 'gminy')
  } else if (g.time > z.do) {
    zamknijGmine(g, p)
    g.toast(p, msg('Trzy dni minęły, a kursu {a} – {b} nie ma. Gmina poczeka na następną okazję.', miejsca), 'zle')
  }
}

export function wezGmine(g: Game, p: Player): void {
  const z = stanOf(p).gmina
  if (!z || z.do !== undefined) return refuse('Gmina niczego teraz nie zamawia')
  z.do = g.time + ZAMOWIENIE_MS
  pokazCele(g, p)
}

export function odmowGminie(g: Game, p: Player): void {
  if (!stanOf(p).gmina) refuse('Gmina niczego teraz nie zamawia')
  zamknijGmine(g, p)
}

// --- Wyzwanie na czas ---

function noweWyzwanie(g: Game, p: Player): void {
  const c = stanOf(p)
  if (c.wyzwanie || g.time < c.wyzwaniePo) return
  const id = WYZWANIE_IDS[c.kolej % WYZWANIE_IDS.length]!
  c.wyzwanie = {id, ile: iloscWyzwania(id, p.stats, c.stopnie[id] ?? 0)}
  pokazCele(g, p)
}

function zamknijWyzwanie(g: Game, p: Player, id: string, wygrane: boolean): void {
  const c = stanOf(p)
  // Po przegranej poprzeczka spada, więc nikt nie utknie na liczbie nie do zrobienia
  c.stopnie = {...c.stopnie, [id]: Math.max(0, (c.stopnie[id] ?? 0) + (wygrane ? 1 : -1))}
  c.kolej++
  delete c.wyzwanie
  c.wyzwaniePo = g.time + WYZWANIE_PAUZA_MS
  pokazCele(g, p)
}

function wyzwanie(g: Game, p: Player): void {
  const w = stanOf(p).wyzwanie
  if (!w) return noweWyzwanie(g, p)
  if (w.do === undefined || w.od === undefined) return
  const co = WYZWANIA[w.id]
  if (!co) return zamknijWyzwanie(g, p, w.id, false)
  const jest = (p.stats[co.stat] ?? 0) - w.od
  if (jest >= w.ile) {
    zamknijWyzwanie(g, p, w.id, true)
    zdarzenie('cel', {gracz: p.id, co: `wyzwanie:${w.id}`, ile: p.grane ?? 0})
    zaplac(
      g,
      p,
      'wyzwanie',
      'Zdążone: {co}. +{xp} pkt i {kasa:zl}. Następnym razem poprzeczka będzie wyżej.',
      msg(co.text, {n: w.ile, m: co.minuty}),
      'Wyzwanie wygrane!'
    )
    g.bump(p, 'wyzwania')
  } else if (g.time > w.do) {
    zamknijWyzwanie(g, p, w.id, false)
    g.toast(p, msg('Koniec czasu: {n} z {z}. Następne wyzwanie będzie trochę łatwiejsze.', {n: Math.floor(jest), z: w.ile}), 'zle')
  }
}

export function zacznijWyzwanie(g: Game, p: Player): void {
  const w = stanOf(p).wyzwanie ?? refuse('Nie ma teraz żadnego wyzwania')
  if (w.do !== undefined) refuse('Zegar już ruszył')
  w.od = p.stats[WYZWANIA[w.id]!.stat] ?? 0
  w.do = g.time + czasWyzwania(w.id)
  pokazCele(g, p)
}

/** Po zmianie licznika */
export function czasowePoLiczniku(g: Game, p: Player, stat: Stat): void {
  const c = stanOf(p)
  if (c.pora) pora(g, p, stat)
  const w = c.wyzwanie
  // Kto skończył po czasie, ten już tylko czeka na najbliższe podsumowanie
  if (w?.do !== undefined && g.time <= w.do && WYZWANIA[w.id]?.stat === stat) wyzwanie(g, p)
}

/** Co kilka sekund */
export function stepCzasowe(g: Game, p: Player): void {
  if (!poLiscie(p)) return
  nowaPora(g, p)
  gmina(g, p)
  wyzwanie(g, p)
}
