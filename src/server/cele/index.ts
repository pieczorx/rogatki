import {czynny, gotowy} from '../../shared/budowy.ts'
import {NARAZ, WYMIANA_MS} from '../../shared/cele/czasowe.ts'
import {KAMIENIE, KAMIENIE_STAT, ktoryProg, prog} from '../../shared/cele/kamienie.ts'
import {CELE, celDalej, DOKLADKI, DOKLADKI_STAT, dokladkaZ, idDokladki, iloscDokladki} from '../../shared/cele/lista.ts'
import {W_ROZDZIALE, rozdzial} from '../../shared/cele/rozdzialy.ts'
import type {CelDalej, CelWReku, Dziedzina} from '../../shared/cele/typy.ts'
import {ozdobaType} from '../../shared/catalog/ozdoby.ts'
import {chunkAt} from '../../shared/geo.ts'
import type {Stat} from '../../shared/goals.ts'
import {type Msg, msg} from '../../shared/i18n/tlumacz.ts'
import {friendLimit, stopLimit, vehicleLimit} from '../../shared/limity.ts'
import {zdarzenie} from '../analityka.ts'
import {type Game, refuse} from '../game.ts'
import type {Player} from '../types.ts'
import {czasowePoLiczniku, stepCzasowe} from './czasowe.ts'
import {zmierz} from './mierz.ts'
import {pokazCele, poLiscie, stanOf, zaplac} from './stan.ts'
import {dolozDoTygodnia, oddajZalegle, stepTydzien} from './tydzien.ts'
import {coSekunde, ukrytePoLiczniku, ukryteZMajatku} from './ukryte.ts'

/**
 * Cele po głównej liście: trzy naraz, rozdziały i kamienie milowe. Liczniki są te same co zawsze, a każda ich zmiana
 * przechodzi przez `celePoLiczniku`.
 */

// --- Losowanie ---

const jest = (p: Player, stat: Stat): number => p.stats[stat] ?? 0

/** Od tylu dni ktoś, kto nie gra, nie jest już kandydatem na znajomego */
const OBECNI_MS = 30 * 86_400_000

function ileLudzi(g: Game, p: Player): number {
  let n = 0
  for (const o of g.world.players.values()) if (o !== p && g.time - o.seen < OBECNI_MS && o.level > 1) n++
  return n
}

function maCud(g: Game, p: Player): boolean {
  for (const id of g.world.estates.get(p.id) ?? []) {
    const b = g.world.buildings.get(id)!
    if (gotowy(b) && czynny(b).group === 'cud') return true
  }
  return false
}

/** Czy da się to w ogóle zrobić: na tym poziomie, z tym majątkiem i z tymi ludźmi na serwerze */
function mozliwe(g: Game, p: Player, stat: Stat, count: number): boolean {
  switch (stat) {
    case 'turysci':
      return maCud(g, p)
    case 'znajomi':
      return friendLimit(p.level) >= count && ileLudzi(g, p) >= count
    case 'wspolne-linie':
      return p.friends.length >= count
    case 'podwozka':
      return p.friends.length > 0
    case 'stacje':
      return stopLimit(p.level) >= count
    case 'tramwaje':
    case 'wagony':
      return vehicleLimit(p.level) >= 25
    case 'unie':
      return jest(p, 'miasta') >= 2
    case 'mieszkancy':
      return jest(p, 'miasta') >= 1
    default:
      return true
  }
}

function pasuje(g: Game, p: Player, c: CelDalej): boolean {
  const stan = stanOf(p)
  if (jest(p, c.stat) >= c.count || stan.zrobione.includes(c.id) || stan.odlozone.includes(c.id) || (c.level ?? 1) > p.level) return false
  const przed = c.po ? celDalej(c.po) : undefined
  if (przed && jest(p, przed.stat) < przed.count) return false
  return mozliwe(g, p, c.stat, c.count)
}

interface Kandydat {
  cel: CelWReku
  dziedzina: Dziedzina
  duzy: boolean
}

const wReku = (c: CelWReku): Omit<Kandydat, 'cel'> | null => {
  const z = celDalej(c.id)
  if (z) return {dziedzina: z.dziedzina, duzy: z.duzy ?? false}
  const d = dokladkaZ(c.id)
  return d ? {dziedzina: d.dziedzina, duzy: false} : null
}

/** Jeden nowy cel: najchętniej z innej dziedziny niż pozostałe, i tak, żeby nie wszystkie były na wiele godzin */
function wylosuj(g: Game, p: Player): CelWReku | null {
  const stan = stanOf(p)
  const mam = stan.teraz.flatMap(c => wReku(c) ?? [])
  const zajete = new Set(stan.teraz.map(c => c.stat))
  const dziedziny = new Set(mam.map(m => m.dziedzina))
  const duzych = mam.filter(m => m.duzy).length
  const z: Kandydat[] = CELE.filter(c => !zajete.has(c.stat) && pasuje(g, p, c)).map(c => ({
    cel: {id: c.id, stat: c.stat, ile: c.count},
    dziedzina: c.dziedzina,
    duzy: c.duzy ?? false
  }))
  const dokladki = (): Kandydat[] =>
    DOKLADKI_STAT.filter(stat => !zajete.has(stat) && !stan.odlozone.includes(idDokladki(stat)) && mozliwe(g, p, stat, 1)).map(stat => ({
      cel: {id: idDokladki(stat), stat, ile: iloscDokladki(stat, jest(p, stat))},
      dziedzina: DOKLADKI[stat]!.dziedzina,
      duzy: false
    }))
  // Zawsze ma być w ręku coś, co da się skończyć dziś: gdy na liście zostały same wielkie cele, wchodzą dokładki
  const lekkie = z.filter(k => !k.duzy)
  const pula = duzych < 2 && z.length ? z : lekkie.length ? lekkie : dokladki()
  const waga = (k: Kandydat): number =>
    (dziedziny.has(k.dziedzina) ? 1 : 5) * (k.duzy && duzych ? 0.3 : 1) * (0.4 + Math.min(1, jest(p, k.cel.stat) / k.cel.ile))
  let los = g.random() * pula.reduce((sum, k) => sum + waga(k), 0)
  for (const k of pula) if ((los -= waga(k)) <= 0) return k.cel
  return pula.at(-1)?.cel ?? null
}

function dobierz(g: Game, p: Player): void {
  const stan = stanOf(p)
  while (stan.teraz.length < NARAZ) {
    const cel = wylosuj(g, p)
    if (!cel) break
    stan.teraz = [...stan.teraz, cel]
  }
}

// --- Zaliczanie ---

export const tekstCelu = (c: CelWReku): Msg => {
  const z = celDalej(c.id)
  return z ? z.text : msg(dokladkaZ(c.id)?.text ?? c.id, {n: c.ile})
}

function zalicz(g: Game, p: Player, cel: CelWReku): void {
  const stan = stanOf(p)
  const z = celDalej(cel.id)
  stan.teraz = stan.teraz.filter(c => c !== cel)
  if (z) stan.zrobione = [...stan.zrobione, z.id]
  stan.ile++
  zdarzenie('cel', {gracz: p.id, co: cel.id, ile: p.grane ?? 0})
  zaplac(
    g,
    p,
    z?.duzy ? 'duzy' : 'zwykly',
    'Zrobione: {co}. +{xp} pkt i {kasa:zl}.',
    tekstCelu(cel),
    z?.duzy ? 'Wielki cel zrobiony!' : undefined
  )
  if (stan.ile % W_ROZDZIALE === 0) zamknijRozdzial(g, p, stan.ile / W_ROZDZIALE)
  dobierz(g, p)
  pokazCele(g, p)
}

/** Pięć celów to rozdział, a rozdział to pomnik */
function zamknijRozdzial(g: Game, p: Player, nr: number): void {
  const r = rozdzial(nr - 1)
  zaplac(g, p, 'rozdzial', 'Rozdział zamknięty: {co}. +{xp} pkt i {kasa:zl}.', r?.nazwa ?? msg('Rozdział {n}', {n: nr}))
  if (r) g.toast(p, msg('Nowy pomnik do postawienia: {co}. Szukaj w Drobiazgach.', {co: msg(ozdobaType(r.pomnik).name)}), 'dobrze')
  g.out.chunk(chunkAt(p.x, p.y), 'efekt', {t: 'brawo', player: p.id, text: msg('Rozdział {n} zamknięty!', {n: nr})})
}

function kamien(g: Game, p: Player, stat: Stat): void {
  const k = KAMIENIE[stat]
  const {kamienie} = stanOf(p)
  const nr = kamienie[stat]
  if (!k || nr === undefined || jest(p, stat) < prog(stat, nr)) return
  // Kto przeskoczył kilka progów naraz, dostaje jedną nagrodę, za ten najdalszy
  const teraz = ktoryProg(stat, jest(p, stat))
  stanOf(p).kamienie = {...kamienie, [stat]: teraz}
  const n = prog(stat, teraz - 1)
  zdarzenie('cel', {gracz: p.id, co: `kamien:${stat}`, ile: n})
  zaplac(
    g,
    p,
    'kamien',
    'Kamień milowy: {co}. +{xp} pkt i {kasa:zl}.',
    k.zl ? msg('{nazwa}, {n:zl}', {nazwa: msg(k.nazwa), n}) : msg('{nazwa}, {n}', {nazwa: msg(k.nazwa), n})
  )
  pokazCele(g, p)
}

/** Po każdej zmianie licznika, kilkadziesiąt razy na sekundę w dużym świecie, więc bez przeglądania majątku */
export function celePoLiczniku(g: Game, p: Player, stat: Stat, ile: number): void {
  dolozDoTygodnia(g, p, stat, ile)
  ukrytePoLiczniku(g, p, stat)
  if (stat === 'zderzenia' && p.cele) p.cele.slady.spokoj = 0
  if (!p.cele || !poLiscie(p)) return
  kamien(g, p, stat)
  // Nowy cel nigdy nie jest od razu zrobiony, więc zalicza się najwyżej tyle, ile było w ręku
  for (const cel of stanOf(p).teraz) if (cel.stat === stat && jest(p, stat) >= cel.ile) zalicz(g, p, cel)
  czasowePoLiczniku(g, p, stat)
}

// --- Co jakiś czas ---

/** Kto właśnie skończył główną listę albo wrócił do gry: najpierw pomiar, a dopiero potem losowanie */
function zacznij(g: Game, p: Player): void {
  const stan = stanOf(p)
  const rosna = zmierz(g, p)
  for (const stat of KAMIENIE_STAT) {
    if (stan.kamienie[stat] === undefined) stan.kamienie = {...stan.kamienie, [stat]: ktoryProg(stat, jest(p, stat))}
  }
  // Lista celów się zmienia, a w ręku ma zostać tylko to, co gra jeszcze zna
  stan.teraz = stan.teraz.filter(wReku)
  for (const stat of rosna) celePoLiczniku(g, p, stat, 0)
  dobierz(g, p)
  stepCzasowe(g, p)
}

/** Po wejściu do gry */
export function wejdzDoCelow(g: Game, p: Player): void {
  oddajZalegle(g, p)
  if (poLiscie(p)) zacznij(g, p)
  pokazCele(g, p)
}

/** Każdy gracz ma swoją kolej co tyle sekund */
const KOLEJKA_S = 10
/** Tyle własnych pojazdów musi być w trasie, żeby godzina bez zderzenia coś znaczyła */
const W_TRASIE = 3

function spokoj(g: Game, p: Player): void {
  let n = 0
  for (const t of g.world.trains.values()) if (t.owner === p.id && t.driver?.kind === 'maszynista' && t.stops.length > 1) n++
  if (n < W_TRASIE) return
  const {slady} = stanOf(p)
  slady.spokoj = (slady.spokoj ?? 0) + KOLEJKA_S
}

/** Co sekundę */
export function stepCele(g: Game): void {
  coSekunde(g)
  const sekunda = Math.floor(g.tick / 10)
  if (sekunda % KOLEJKA_S === 0) stepTydzien(g)
  for (const {player: p} of g.sessions.values()) {
    if ((sekunda + p.id) % KOLEJKA_S) continue
    ukryteZMajatku(g, p)
    if (!poLiscie(p)) continue
    spokoj(g, p)
    zacznij(g, p)
    g.world.touch('gracz', p)
  }
}

// --- Na życzenie ---

/** Tyle ostatnio oddanych celów nie wraca od razu */
const ODLOZONE = 6

export function wymienCel(g: Game, p: Player, id: string): void {
  const stan = stanOf(p)
  const cel = stan.teraz.find(c => c.id === id) ?? refuse('Nie masz teraz takiego celu')
  if (g.time < stan.wymiana) refuse(msg('Następna wymiana za {n} min', {n: Math.ceil((stan.wymiana - g.time) / 60_000)}))
  stan.odlozone = [...stan.odlozone, cel.id].slice(-ODLOZONE)
  stan.teraz = stan.teraz.filter(c => c !== cel)
  stan.wymiana = g.time + WYMIANA_MS
  dobierz(g, p)
  pokazCele(g, p)
}
