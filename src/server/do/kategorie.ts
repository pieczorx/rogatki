import {CATEGORIES, cenaKategorii, REFUND, upgradeCost} from '../../shared/balance.ts'
import {type Dir, dirsOf, DX, DY, type Point, tileKey} from '../../shared/geo.ts'
import {type Msg, msg} from '../../shared/i18n/tlumacz.ts'
import type {CrossingCategory, PrzejazdLinii, StanPrzejazdu} from '../../shared/protocol.ts'
import {coPrzecina, polaPrzejazdu} from '../../shared/przejazdy.ts'
import {exits} from '../../shared/rail.ts'
import {type Game, refuse} from '../game.ts'
import type {Crossing, Player} from '../types.ts'
import {wolno, zwroc} from '../zgody.ts'
import {calyPrzejazd, closeCrossing, crossingAt, postawRogatki, updateCrossing} from './build.ts'
import {type Doer, int, needNear, needTool, text, tile, tiles} from './wejscie.ts'
import {naTorach} from './wiadukty.ts'

/**
 * Przebudowa przejazdu na dowolną kategorię. W górę płaci ten, kto chce, bo na bezpieczeństwie zyskują wszyscy. W dół schodzi
 * właściciel i każdy dostaje z powrotem połowę tego, co sam za to zapłacił, więc na zmianach w kółko nie da się zarobić.
 */

const ktora = (k: CrossingCategory): number => CATEGORIES.indexOf(k)
/** Za ten sam stopień na tym samym przejeździe punkty należą się raz na godzinę */
const PUNKTY_MS = 3_600_000

/** Całość, choćby tor przecinał szeroką drogę na kilku polach. Przy tramwaju bez rogatek nie ma jeszcze żadnego wpisu. */
function przejazdAt(g: Game, at: Point): {tram: boolean; pola: Point[]; wpisy: Crossing[]; category: CrossingCategory} {
  const tram = coPrzecina(g.world, at.x, at.y)?.layer === 'tram'
  if (!tram) crossingAt(g, at)
  const wpisy = calyPrzejazd(g, at)
  const category = wpisy.reduce<CrossingCategory>((best, c) => (ktora(c.category) > ktora(best) ? c.category : best), 'D')
  return {tram, pola: polaPrzejazdu(g.world, at.x, at.y), wpisy, category}
}

/** Kto ile zapłacił za to, co tu stoi. Dawny przejazd liczy się raz, choćby miał kilka pól. */
function wklady(wpisy: readonly Crossing[]): Map<number, number> {
  const out = new Map<number, number>()
  const dodaj = (kto: number, ile: number): void => void out.set(kto, (out.get(kto) ?? 0) + ile)
  const dawny = wpisy.filter(c => !c.wklad).sort((a, b) => ktora(b.category) - ktora(a.category))[0]
  if (dawny) dodaj(dawny.owner, cenaKategorii('D', dawny.category))
  for (const c of wpisy) for (const [kto, ile] of Object.entries(c.wklad ?? {})) dodaj(Number(kto), ile)
  return out
}

function zapiszWklady(wpisy: readonly Crossing[], ile: ReadonlyMap<number, number>): void {
  for (const [i, c] of wpisy.entries()) c.wklad = i ? {} : Object.fromEntries([...ile].filter(([, n]) => n > 0))
}

/** Jaka część zapłaconego wraca za zejście z `from` na `to` */
const oddane = (from: CrossingCategory, to: CrossingCategory): number => cenaKategorii(to, from) / (cenaKategorii('D', from) || 1)

function czemuNieNizej(g: Game, p: Player, wpisy: readonly Crossing[]): Msg | null {
  for (const {owner} of wpisy) if (!wolno(g, p, owner)) return msg('Ten przejazd należy do: {kto}', {kto: g.nameOf(owner)})
  for (const [kto, ile] of wklady(wpisy))
    if (ile > 0 && g.world.players.has(kto) && !wolno(g, p, kto))
      return msg('Za ten przejazd płaci też {kto}. Bez zgody tej osoby go nie obniżysz.', {kto: g.nameOf(kto)})
  return null
}

function wyzej(g: Game, p: Player, at: Point, to: CrossingCategory): number {
  const {tram, pola, wpisy, category} = przejazdAt(g, at)
  if (to === 'W' && tram) refuse('Lepszego przejazdu już się nie da')
  if (to === 'W' && pola.length > 1) refuse('Nad szeroką drogę tor albo jezdnię przenosi wiadukt. Postaw go osobno.')
  const cost = cenaKategorii(category, to)
  const ile = wklady(wpisy)
  ile.set(p.id, (ile.get(p.id) ?? 0) + cost)
  for (const q of pola) {
    const o = g.world.crossings.get(tileKey(q.x, q.y))
    if (o) o.category = to
    else if (tram) postawRogatki(g, {...q, category: to, sign: false, owner: p.id, accidents: 0, wklad: {}})
  }
  const teraz = calyPrzejazd(g, at)
  zapiszWklady(teraz, ile)
  for (const c of teraz) updateCrossing(g, c)
  const key = Math.min(...pola.map(q => tileKey(q.x, q.y)))
  for (const k of CATEGORIES.slice(ktora(category) + 1, ktora(to) + 1))
    if (g.ready(p, `kategoria:${key}:${k}`, PUNKTY_MS)) g.experience(p, 15, 'budowa')
  return cost
}

function nizej(g: Game, p: Player, at: Point, to: CrossingCategory): void {
  const {tram, pola, wpisy, category} = przejazdAt(g, at)
  const nie = czemuNieNizej(g, p, wpisy)
  if (nie) refuse(nie)
  // Auta zjeżdżają z wiaduktu na tory dopiero, gdy nic po nich nie jedzie
  if (category === 'W' && naTorach(g, 'rail', new Set(pola.map(q => tileKey(q.x, q.y)))).length) refuse('Stoi tu pociąg')
  const ile = wklady(wpisy)
  const czesc = oddane(category, to)
  for (const [kto, suma] of ile) {
    ile.set(kto, suma * (1 - czesc))
    const zwrot = Math.floor(suma * czesc * REFUND)
    if (zwrot && g.world.players.has(kto)) zwroc(g, p, kto, zwrot, 'tory')
  }
  if (tram && to === 'D') {
    for (const c of wpisy) closeCrossing(g, c.x, c.y)
    return
  }
  for (const c of wpisy) c.category = to
  zapiszWklady(wpisy, ile)
  for (const c of wpisy) updateCrossing(g, c)
}

function przebuduj(g: Game, p: Player, at: Point, chce: CrossingCategory | undefined): void {
  needTool(p, 'przejazd')
  needNear(p, at.x, at.y)
  const {category} = przejazdAt(g, at)
  const to = chce ?? upgradeCost(category)?.next ?? refuse('Lepszego przejazdu już się nie da')
  if (to === category) refuse('Taki przejazd już tu stoi')
  if (ktora(to) < ktora(category)) return nizej(g, p, at, to)
  sprawdzWyzej(g, at, to)
  g.charge(p, cenaKategorii(category, to), 'tory')
  wyzej(g, p, at, to)
}

/** Odmowa musi paść, zanim ktoś zapłaci */
function sprawdzWyzej(g: Game, at: Point, to: CrossingCategory): void {
  if (to !== 'W') return
  const {tram, pola} = przejazdAt(g, at)
  if (tram) refuse('Lepszego przejazdu już się nie da')
  if (pola.length > 1) refuse('Nad szeroką drogę tor albo jezdnię przenosi wiadukt. Postaw go osobno.')
}

// --- Cała linia ---

/** Tyle pól toru w każdą stronę przegląda się w poszukiwaniu przejazdów */
const DALEKO = 1500
const NAJWYZEJ = 40

/** Przejazdy tego gracza na tych samych torach, po kolei od jednego końca do drugiego */
function naLinii(g: Game, p: Player, at: Point): PrzejazdLinii[] {
  const w = g.world
  const out: {c: Crossing; gdzie: number}[] = []
  const byly = new Set<number>()
  const wziete = new Set<number>()
  const wez = (x: number, y: number, gdzie: number): void => {
    const c = w.crossings.get(tileKey(x, y))
    if (!c || wziete.has(tileKey(x, y)) || !w.naZiemi('rail', x, y)) return
    for (const q of polaPrzejazdu(w, x, y)) wziete.add(tileKey(q.x, q.y))
    if (wolno(g, p, c.owner)) out.push({c, gdzie})
  }
  wez(at.x, at.y, 0)
  for (const [i, start] of dirsOf(w.naZiemi('rail', at.x, at.y)).entries()) {
    const znak = i ? 1 : -1
    let fala: {x: number; y: number; d: Dir}[] = [{...at, d: start}]
    for (let n = 1; fala.length && n <= DALEKO && byly.size < DALEKO * 4; n++) {
      const dalej: typeof fala = []
      for (const {x, y, d} of fala) {
        const [nx, ny] = [x + DX[d], y + DY[d]]
        const key = tileKey(nx, ny) * 8 + d
        if (byly.has(key)) continue
        byly.add(key)
        if (!w.gora('rail', nx, ny, d)) wez(nx, ny, znak * n)
        for (const next of exits(w.mask('rail', nx, ny, d), d)) dalej.push({x: nx, y: ny, d: next})
      }
      fala = dalej
    }
  }
  return out
    .sort((a, b) => Math.abs(a.gdzie) - Math.abs(b.gdzie))
    .slice(0, NAJWYZEJ)
    .sort((a, b) => a.gdzie - b.gdzie)
    .map(({c: {x, y, category}}): PrzejazdLinii =>
      polaPrzejazdu(w, x, y).length > 1 ? {x, y, category, szeroki: true} : {x, y, category}
    )
}

function razem(g: Game, p: Player, at: Point, to: CrossingCategory, gdzie: readonly Point[], cena: number): void {
  needTool(p, 'przejazd')
  needNear(p, at.x, at.y)
  const chce = new Set(gdzie.map(q => tileKey(q.x, q.y)))
  const te = naLinii(g, p, at).filter(c => chce.has(tileKey(c.x, c.y)) && ktora(c.category) < ktora(to) && !(c.szeroki && to === 'W'))
  const suma = te.reduce((sum, c) => sum + cenaKategorii(c.category, to), 0)
  if (!te.length) refuse('Nie ma tu już czego przebudować')
  // Ktoś mógł w tej chwili zmienić jeden z nich, a gracz ma zapłacić tyle, ile widział
  if (suma !== cena) refuse('Na linii coś się zmieniło. Sprawdź cenę jeszcze raz.')
  g.charge(p, suma, 'tory')
  for (const c of te) wyzej(g, p, c, to)
}

function stan(g: Game, p: Player, at: Point): StanPrzejazdu {
  const {tram, wpisy, category} = przejazdAt(g, at)
  const nie = wpisy.length ? czemuNieNizej(g, p, wpisy) : null
  const moje = wklady(wpisy).get(p.id) ?? 0
  return {
    zwrot: Object.fromEntries(
      CATEGORIES.slice(0, ktora(category)).map(k => [k, Math.floor(moje * oddane(category, k) * REFUND)])
    ) as StanPrzejazdu['zwrot'],
    ...(nie && {nizejNie: nie}),
    linia: tram ? [] : naLinii(g, p, at)
  }
}

const kategoria = (v: unknown): CrossingCategory => {
  const k = text(v)
  return CATEGORIES.find(one => one === k) ?? refuse('Nie ma takiego przejazdu')
}

export const doKategorie: Doer = (g, p, a) => {
  switch (a.t) {
    case 'przejazd':
      return {ok: true, przejazd: stan(g, p, tile(a.x, a.y))}
    case 'ulepsz-przejazd':
      przebuduj(g, p, tile(a.x, a.y), a.category === undefined ? undefined : kategoria(a.category))
      return {ok: true}
    case 'ulepsz-przejazdy':
      razem(g, p, tile(a.x, a.y), kategoria(a.category), tiles(a.gdzie), int(a.cena))
      return {ok: true}
    default:
      return undefined
  }
}
