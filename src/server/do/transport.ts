import {REFUND} from '../../shared/balance.ts'
import type {Goods} from '../../shared/catalog/types.ts'
import {bit, chunkAt, type Dir, DX, DY, opposite, type Point, SIDES, tileKey} from '../../shared/geo.ts'
import {msg} from '../../shared/i18n/tlumacz.ts'
import {beltLimit, levelForMore, transportLimit} from '../../shared/limity.ts'
import {naWprost, ramiona} from '../../shared/poleTasmy.ts'
import {CENA_BRAMKI, CENA_TASMY, planujTasme, podlozeTasmy, ZA_DUZO_BRAMEK, zaDuzoBramek, zwrotTasmy} from '../../shared/tasmy.ts'
import {type Bramka, MAX_TRAGARZY, odstep, PROMIEN_TRAGARZA, type Przeplyw, type TasmaInfo} from '../../shared/transport.ts'
import {moze, plotAt} from '../../shared/ziemia.ts'
import {type Game, refuse} from '../game.ts'
import {tasmaInfo} from '../sim/przewozy.ts'
import {odprawiony, zapamietaj, zapomnij} from '../sim/odprawieni.ts'
import {koniecJako, odNowa} from '../sim/transport.ts'
import {stanTransportu} from '../sim/transport-panel.ts'
import {miedzy, numerOf, przyMiejscu, radyDla, wchodzi, wychodzi, zatrudnij} from '../sim/trasy.ts'
import {czyjKoniec, type Koniec, polaKonca, wolnoNosic, wskazany, zasiegMiedzy} from '../sim/wezel.ts'
import type {Player, Tasma} from '../types.ts'
import type {World} from '../world.ts'
import {zwroc} from '../zgody.ts'
import {sweepOzdoby} from './ozdoby.ts'
import {amount, type Doer, dir, int, needNear, tile, tiles} from './wejscie.ts'
import {theGoods} from './sklepy.ts'
import {needLand, takeLand} from './ziemia.ts'

/** Zatrudnianie tragarzy, taśmy i ich bramki. Zasady w docs/TRANSPORT.md. */

const NAJWIECEJ_ZOSTAJE = 20_000

/** Każda zmiana każe policzyć mapę połączeń od nowa, więc po serii kliknięć trzeba chwilę odsapnąć */
const ZMIAN_NARAZ = 30
const ZMIAN_NA_SEKUNDE = 5
const zmiany = new WeakMap<Player, {ile: number; at: number}>()
function bezPospiechu(g: Game, p: Player): void {
  const z = zmiany.get(p) ?? {ile: ZMIAN_NARAZ, at: g.time}
  const ile = Math.min(ZMIAN_NARAZ, z.ile + ((g.time - z.at) / 1000) * ZMIAN_NA_SEKUNDE)
  if (ile < 1) refuse('Nie tak szybko. Spróbuj za chwilę.')
  zmiany.set(p, {ile: ile - 1, at: g.time})
}

function needTrasy(g: Game, p: Player, nowych: number): void {
  let ma = 0
  for (const t of g.world.tragarze.values()) if (t.owner === p.id) ma++
  const poziom = levelForMore(transportLimit, p.level, ma + nowych - 1)
  if (poziom) refuse(msg('Masz już {n} {n|trasę|trasy|tras} tragarzy. Na więcej trzeba {poziom}. poziomu.', {n: ma, poziom}))
}
function needTasmy(g: Game, p: Player, pol: number, bramek: number): void {
  let [maPol, maBramek] = [0, 0]
  for (const t of g.world.tasmy.values()) {
    if (t.owner !== p.id) continue
    maPol++
    maBramek += t.bramki?.length ?? 0
  }
  const zaPola = pol > 0 && levelForMore(beltLimit, p.level, maPol + pol - 1)
  if (zaPola) refuse(msg('Masz już {n} {n|pole|pola|pól} taśm. Na więcej trzeba {poziom}. poziomu.', {n: maPol, poziom: zaPola}))
  const zaBramki = bramek > 0 && levelForMore(transportLimit, p.level, maBramek + bramek - 1)
  if (zaBramki)
    refuse(msg('Masz już {n} {n|bramkę|bramki|bramek} na taśmach. Na więcej trzeba {poziom}. poziomu.', {n: maBramek, poziom: zaBramki}))
}

const koniecOr = (g: Game, id: number): Koniec => koniecJako(g, id) ?? refuse('Tego budynku już nie ma albo jeszcze nie działa')
const wolnoTu = (g: Game, p: Player, k: Koniec): boolean => {
  const czyj = czyjKoniec(k)
  return czyj === null || moze(g.world, p.id, czyj)
}

/** Filtr z sieci: null znaczy „sami wiedzą”, a pusta lista niczego by nie przepuściła */
function czytajTowary(v: unknown, mozliwe: readonly Goods[]): Goods[] | undefined {
  if (v === null || v === undefined) return undefined
  if (!Array.isArray(v)) return refuse('Zły wybór towarów')
  const wybrane = new Set(v.slice(0, 100).map(theGoods))
  if (!wybrane.size) refuse('Wybierz choć jeden towar')
  const towary = mozliwe.filter(goods => wybrane.has(goods))
  return towary.length ? towary : refuse('Tych towarów nie da się tu nosić')
}
const czytajZostaw = (v: unknown): number | undefined => {
  if (v === null || v === undefined) return undefined
  const n = int(v)
  return n >= 0 && n <= NAJWIECEJ_ZOSTAJE ? n : refuse('Zła liczba')
}

// --- Tragarze ---

const takieSame = (a: readonly Goods[] | undefined, b: readonly Goods[] | undefined): boolean =>
  a === b || (a !== undefined && b !== undefined && a.length === b.length && a.every(goods => b.includes(goods)))

interface Nowi {
  id?: number | undefined
  z: number
  do: number
  ile: number
  towary: unknown
  zostaw: unknown
}

function ustawTragarzy(g: Game, p: Player, a: Nowi): void {
  const w = g.world
  const stara = a.id === undefined ? undefined : (w.tragarze.get(a.id) ?? refuse('Tych tragarzy już tu nie ma'))
  if (stara && !moze(w, p.id, stara.owner)) refuse('To cudzy tragarze')
  if (a.z === a.do) refuse('Wybierz dwa różne miejsca')
  const [z, cel] = [koniecOr(g, a.z), koniecOr(g, a.do)]
  const pol = odstep(polaKonca(z), polaKonca(cel))
  if (pol > zasiegMiedzy(z, cel) && pol <= PROMIEN_TRAGARZA)
    refuse('Tragarze nie chodzą po wodzie. Z budynku na morzu noszą tylko na jego pirs, a dalej wozi statek.')
  if (pol > PROMIEN_TRAGARZA)
    refuse(msg('Tragarze chodzą najdalej {n} {n|pole|pola|pól}. Dalej wozi taśma albo pociąg.', {n: PROMIEN_TRAGARZA}))
  const owner = stara?.owner ?? p.id
  if (!wolnoNosic(g, owner, z, cel)) refuse('To cudze miejsce. Poproś właściciela o zgodę.')
  const mozliwe = miedzy(g, z, cel)
  if (!mozliwe.length) refuse('W tę stronę nie ma czego nosić')
  const towary = czytajTowary(a.towary, mozliwe)
  const zostaw = czytajZostaw(a.zostaw)
  const ile = amount(a.ile, MAX_TRAGARZY)
  const przeciwne = przyMiejscu(g, a.do).stad.filter(q => q.do === a.z && q.id !== stara?.id)
  if (towary?.some(goods => przeciwne.some(q => wskazany(q, goods)))) refuse('Ktoś nosi już ten towar w drugą stronę')
  for (const t of w.tragarze.values())
    if (t !== stara && t.owner === owner && t.z === a.z && t.do === a.do && takieSame(t.towary, towary))
      refuse('Taka trasa już tu jest. Zmień na niej liczbę tragarzy.')
  const przeplyw: Przeplyw = {...(towary && {towary}), ...(zostaw !== undefined && {zostaw})}
  if (!stara) {
    needTrasy(g, p, 1)
    zatrudnij(g, p.id, a.z, a.do, ile, przeplyw)
    zapomnij(g, p, a.z, a.do)
    return
  }
  if (stara.z !== a.z || stara.do !== a.do) {
    odNowa(g, stara)
    delete stara.droga
  }
  Object.assign(stara, {z: a.z, do: a.do, ile})
  delete stara.towary
  delete stara.zostaw
  Object.assign(stara, przeplyw)
  w.wezlyVersion++
  w.touch('tragarze', stara)
}

/** Zwolnić może ten, kto płaci, i właściciel każdego z dwóch końców: nikt nie musi znosić cudzych ludzi u siebie */
function zwolnijTragarzy(g: Game, p: Player, id: number): void {
  const t = g.world.tragarze.get(id) ?? refuse('Tych tragarzy już tu nie ma')
  const konce = [t.z, t.do].flatMap(one => koniecJako(g, one) ?? [])
  if (!moze(g.world, p.id, t.owner) && !konce.some(k => czyjKoniec(k) !== null && wolnoTu(g, p, k))) refuse('To cudzy tragarze')
  odNowa(g, t)
  g.world.removeTragarze(t)
  zapamietaj(g, p, [t])
}

/** Tylko swoich: znajomy, który dał zgodę, sam zdecyduje o swoich ludziach */
function zwolnijWszystkich(g: Game, p: Player, id: number, trasy: unknown, cofam: boolean): void {
  const tylko = Array.isArray(trasy) ? new Set(trasy.slice(0, 200).map(int)) : null
  const moi = [...g.world.tragarze.values()].filter(t => t.owner === p.id && (t.z === id || t.do === id) && (!tylko || tylko.has(t.id)))
  if (!moi.length) refuse('Nie masz tu już żadnych tragarzy')
  for (const t of moi) {
    odNowa(g, t)
    g.world.removeTragarze(t)
  }
  if (!cofam) zapamietaj(g, p, moi)
}

function podlacz(g: Game, p: Player, id: number, zwolnieni: boolean): number[] {
  const k = koniecOr(g, id)
  if (!wolnoTu(g, p, k)) refuse('To cudze miejsce. Poproś właściciela o zgodę.')
  const rady = radyDla(g, p.id, k).filter(r => odprawiony(p, numerOf(r.z), numerOf(r.cel)) === zwolnieni)
  if (!rady.length) refuse('W pobliżu nie ma już czego podłączyć')
  needTrasy(g, p, rady.length)
  return rady.map(({z, cel, ile}) => {
    zapomnij(g, p, numerOf(z), numerOf(cel))
    return zatrudnij(g, p.id, numerOf(z), numerOf(cel), ile).id
  })
}

// --- Taśmy ---

/** Rozsyła okolicy pola taśm po zmianie */
function pokazTasmy(g: Game, pola: Iterable<Tasma>): void {
  const kawalki = new Map<number, TasmaInfo[]>()
  for (const t of pola) {
    const key = chunkAt(t.x, t.y)
    const lista = kawalki.get(key)
    if (lista) lista.push(tasmaInfo(t))
    else kawalki.set(key, [tasmaInfo(t)])
  }
  for (const [key, lista] of kawalki) g.out.chunk(key, 'tasmy', lista)
}

/** Czy ta osoba może zrobić w tej ścianie otwór na taśmę */
function needSciana(g: Game, p: Player, k: Koniec, rola: 'wy' | 'we'): void {
  const karmi = rola === 'we' && (k.w !== undefined || g.world.industry.has(k.b.id))
  if (!karmi && !wolnoTu(g, p, k)) refuse('To cudze miejsce. Poproś właściciela o zgodę.')
}

function polozTasme(g: Game, p: Player, path: Point[], z: number | null, dokad: number | null): void {
  const w = g.world
  for (const end of [path[0]!, path.at(-1)!]) needNear(p, end.x, end.y)
  const plan = planujTasme(w, p.id, path, z, dokad)
  if (plan.error) refuse(plan.error)
  for (const b of plan.bramki) needSciana(g, p, koniecOr(g, b.koniec), b.rola)
  const nowe = plan.pola.filter(q => q.nowe)
  needTasmy(g, p, nowe.length, plan.bramki.filter(b => !w.tasma(b.x, b.y)?.bramki?.some(o => o.dir === b.dir)).length)
  const land = needLand(
    g,
    p,
    nowe.filter(q => !w.road(q.x, q.y))
  )
  g.charge(p, plan.cost + land.cost, 'tory')
  takeLand(g, p, land)
  const zmienione = new Map<number, Tasma>()
  const pole = (x: number, y: number): Tasma => {
    const id = tileKey(x, y)
    let t = zmienione.get(id)
    if (!t) zmienione.set(id, (t = {...(w.tasma(x, y) ?? {id, x, y, m: 0, owner: p.id})}))
    return t
  }
  for (const q of plan.pola) pole(q.x, q.y).m = q.m
  for (const b of plan.bramki) {
    const t = pole(b.x, b.y)
    const stara = t.bramki?.find(one => one.dir === b.dir)
    const inne = t.bramki?.filter(one => one.dir !== b.dir) ?? []
    t.bramki = [...inne, {...(stara ?? {dir: b.dir}), [b.rola]: stara?.[b.rola] ?? {}}]
  }
  for (const t of zmienione.values()) w.putTasma(t)
  sweepOzdoby(g, nowe)
  pokazTasmy(g, zmienione.values())
}

function zdejmijTasme(g: Game, p: Player, lista: Point[]): void {
  const w = g.world
  const moje = [...new Map(lista.map(q => [tileKey(q.x, q.y), w.tasma(q.x, q.y)])).values()].filter(t => t !== undefined)
  if (!moje.length) refuse('Tu nie ma taśmy')
  needNear(p, moje[0]!.x, moje[0]!.y)
  if (moje.some(t => !moze(w, p.id, t.owner))) refuse('To cudza taśma')
  const zwroty = new Map<number, number>()
  for (const t of moje) zwroty.set(t.owner, (zwroty.get(t.owner) ?? 0) + zwrotTasmy(t))
  const sasiedzi = new Map<number, Tasma>()
  const znika = new Map<number, number[]>()
  for (const t of moje) {
    w.removeTasma(t)
    sasiedzi.delete(t.id)
    const key = chunkAt(t.x, t.y)
    znika.set(key, [...(znika.get(key) ?? []), t.x, t.y])
    for (const d of SIDES) {
      const o = w.tasma(t.x + DX[d], t.y + DY[d])
      if (!o || !(o.m & bit(opposite(d)))) continue
      const bez = {...o, m: o.m & ~bit(opposite(d))}
      w.putTasma(bez)
      sasiedzi.set(bez.id, bez)
    }
  }
  for (const [key, pola] of znika) g.out.chunk(key, 'bez-tasm', pola)
  pokazTasmy(g, sasiedzi.values())
  for (const [czyje, ile] of zwroty) zwroc(g, p, czyje, ile, 'tory')
}

function ustawBramke(g: Game, p: Player, at: Point, d: Dir, ustaw: {wy?: unknown; we?: unknown} | null): void {
  const w = g.world
  const t = w.tasma(at.x, at.y) ?? refuse('Tu nie ma taśmy')
  if (!moze(w, p.id, t.owner)) refuse('To cudza taśma')
  if (!SIDES.includes(d)) refuse('Zły kierunek')
  const stara = t.bramki?.find(b => b.dir === d)
  const inne = t.bramki?.filter(b => b.dir !== d) ?? []
  const nowa = {...t}
  if (ustaw === null) {
    if (!stara) refuse('Tu nie ma bramki')
    nowa.bramki = inne
    zwroc(g, p, t.owner, CENA_BRAMKI * REFUND, 'tory')
  } else {
    const koniec = w.koniecNa(at.x + DX[d], at.y + DY[d]) ?? refuse('Bramka musi być w ścianie budynku albo rampy')
    const k = koniecOr(g, koniec)
    const czytaj = (v: unknown, mozliwe: readonly Goods[]): Przeplyw | undefined => {
      if (v === null || typeof v !== 'object') return undefined
      const {towary: lista, zostaw: ile} = v as {towary?: unknown; zostaw?: unknown}
      const [towary, zostaw] = [czytajTowary(lista, mozliwe), czytajZostaw(ile)]
      return {...(towary && {towary}), ...(zostaw !== undefined && {zostaw})}
    }
    const [wy, we] = [czytaj(ustaw.wy, wychodzi(g, k)), czytaj(ustaw.we, wchodzi(k))]
    if (!wy && !we) refuse('Bramka musi coś wydawać albo przyjmować')
    if (wy && !stara?.wy) needSciana(g, p, k, 'wy')
    if (we && !stara?.we) needSciana(g, p, k, 'we')
    const bramka: Bramka = {dir: d, ...(wy && {wy}), ...(we && {we})}
    nowa.bramki = [...inne, bramka]
    if (!stara) {
      needNear(p, at.x, at.y)
      needTasmy(g, p, 0, 1)
      if (zaDuzoBramek(w, [nowa])) refuse(ZA_DUZO_BRAMEK)
      if (podlozeTasmy(w, at.x, at.y) === 'przepust' && !naWprost(ramiona(nowa))) refuse('Pod ulicą i torem taśma biegnie tylko prosto')
      g.charge(p, CENA_BRAMKI, 'tory')
    }
  }
  if (!nowa.bramki.length) delete nowa.bramki
  w.putTasma(nowa)
  pokazTasmy(g, [nowa])
}

/** Taśmy, które przechodzą z tą działką. Pod ulicą gminy taśma zostaje przy tym, kto ją położył. */
const tasmyNa = (w: World, plot: number, owner: number): Tasma[] =>
  [...w.tasmaGrid.in(w.chunkOfPlot(plot))]
    .map(id => w.tasmy.get(id)!)
    .filter(t => t.owner === owner && plotAt(t.x, t.y) === plot && !w.road(t.x, t.y))

/** Ile kosztowałoby położenie ich od nowa. Wchodzi w cenę wygasłej działki, bo inaczej opłacałoby się ją kupić i rozebrać. */
export const wartoscTasm = (w: World, plot: number, owner: number): number =>
  tasmyNa(w, plot, owner).reduce((sum, t) => sum + CENA_TASMY + (t.bramki?.length ?? 0) * CENA_BRAMKI, 0)

/** Kto kupuje ziemię, dostaje ją z taśmami poprzedniego właściciela, tak jak z jego domami */
export function giveTasmy(g: Game, dawni: ReadonlyMap<number, number>, to: number): void {
  const zmienione = [...dawni].flatMap(([plot, owner]) => (owner === to ? [] : tasmyNa(g.world, plot, owner).map(t => ({...t, owner: to}))))
  for (const t of zmienione) g.world.putTasma(t)
  if (zmienione.length) pokazTasmy(g, zmienione)
}

/**
 * Tragarze idą razem z budynkami i przystankami. `dawne` to numer i poprzedni właściciel. Gdy nowemu nie wolno chodzić na drugi
 * koniec, zostają przy starym, a jeśli i jemu już nie wolno, zwolni ich `posprzataj`.
 */
export function giveTragarzy(g: Game, dawne: ReadonlyMap<number, number>, to: number): void {
  if (!dawne.size) return
  let zmiana = false
  for (const t of g.world.tragarze.values()) {
    if (t.owner !== dawne.get(t.z) && t.owner !== dawne.get(t.do)) continue
    const [z, cel] = [koniecJako(g, t.z), koniecJako(g, t.do)]
    if (!z || !cel || !wolnoNosic(g, to, z, cel)) continue
    t.owner = to
    g.world.touch('tragarze', t)
    zmiana = true
  }
  if (zmiana) g.world.wezlyVersion++
}

const koncowka = (v: unknown): number | null => (v === null || v === undefined ? null : int(v))

const ZMIENIA: ReadonlySet<string> = new Set([
  'tragarze',
  'zwolnij-tragarzy',
  'zwolnij-wszystkich',
  'podlacz',
  'tasma',
  'zburz-tasme',
  'bramka'
])

export const doTransport: Doer = (g, p, a) => {
  if (ZMIENIA.has(a.t)) bezPospiechu(g, p)
  switch (a.t) {
    case 'transport': {
      const transport = stanTransportu(g, p, int(a.id))
      return transport ? {ok: true, transport} : refuse('Tego budynku już nie ma albo jeszcze nie działa')
    }
    case 'tragarze':
      ustawTragarzy(g, p, {...a, id: a.id === undefined ? undefined : int(a.id), z: int(a.z), do: int(a.do)})
      return {ok: true}
    case 'zwolnij-tragarzy':
      zwolnijTragarzy(g, p, int(a.id))
      return {ok: true}
    case 'zwolnij-wszystkich':
      zwolnijWszystkich(g, p, int(a.id), a.trasy, a.cofam === true)
      return {ok: true}
    case 'podlacz':
      return {ok: true, podlaczeni: podlacz(g, p, int(a.id), a.zwolnieni === true)}
    case 'tasma':
      polozTasme(g, p, tiles(a.path), koncowka(a.z), koncowka(a.do))
      return {ok: true}
    case 'zburz-tasme':
      zdejmijTasme(g, p, tiles(a.tiles))
      return {ok: true}
    case 'bramka':
      if (a.ustaw !== null && typeof a.ustaw !== 'object') return refuse('Zła bramka')
      ustawBramke(g, p, tile(a.x, a.y), dir(a.dir), a.ustaw)
      return {ok: true}
    default:
      return undefined
  }
}
