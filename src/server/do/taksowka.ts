import {autoType} from '../../shared/catalog/auta.ts'
import {chunkAt, distance, type Point} from '../../shared/geo.ts'
import {type Msg, msg} from '../../shared/i18n/tlumacz.ts'
import {TAXI_TYP, WYCENA_MS, WYCENA_POL} from '../../shared/taksowka.ts'
import {type Game, refuse, type Session} from '../game.ts'
import {crewOf} from '../sim/auta.ts'
import {type Kurs, mojaTaxi, samaWycena, stan, taxiOf, wsiadl, wycen, wyslij, zwolnij} from '../sim/taksowka.ts'
import type {Auto, Player} from '../types.ts'
import {type Doer, int, tile} from './wejscie.ts'

/**
 * Zamawianie taksówki: najpierw wycena, potem zgoda na tę samą cenę. Drogę liczy kolejka, jedna dla wszystkich, tak samo jak
 * nawigację (podroz.ts), więc choćby cała gra dzwoniła naraz, świat od tego nie zwolni.
 */
interface Pytanie {
  session: Session
  cel: Point
  praca: Generator<void, Kurs | Msg>
  wynik?: Kurs | Msg
  gotowe: number
}
const NA_TAKT = 3
const SWIEZA_MS = 4000
/** Więcej taksówek naraz zakorkowałoby każdą ulicę */
const NAJWIECEJ = 40

const pytania = new WeakMap<Session, Pytanie>()
const kolejki = new WeakMap<Game, Set<Pytanie>>()

export function stepWyceny(g: Game): void {
  const kolejka = kolejki.get(g)
  if (!kolejka?.size) return
  const until = performance.now() + NA_TAKT
  for (const z of kolejka) {
    if (g.sessions.get(z.session.player.id) !== z.session || pytania.get(z.session) !== z) {
      kolejka.delete(z)
      continue
    }
    do {
      let krok
      try {
        krok = z.praca.next()
      } catch (blad) {
        console.error('[taksowka]', blad)
        krok = {done: true, value: 'Dyspozytorka zgubiła kartkę z adresem. Spróbuj jeszcze raz.'} as const
      }
      if (!krok.done) continue
      z.wynik = krok.value
      z.gotowe = g.time
      kolejka.delete(z)
      break
    } while (performance.now() < until)
    if (performance.now() >= until) return
  }
}

const maTowar = (p: Player): boolean => Object.values(p.bag).some(n => n > 0)

/** Dlaczego nikt teraz po gracza nie przyjedzie; null, gdy przyjedzie */
function czemuNie(g: Game, p: Player): Msg | null {
  if (p.wanted) return 'Na syreny taksówkarze mają uczulenie. Najpierw dogadaj się z policją.'
  if (maTowar(p)) return 'Taksówka nie wozi towaru. W bagażniku mieszka koło zapasowe.'
  if (g.casts.has(p.id)) return 'Najpierw zwiń wędkę'
  return null
}

function wezKurs(g: Game, p: Player, cena: number): Kurs {
  const kurs = pytania.get(g.sessions.get(p.id)!)?.wynik
  if (!kurs || typeof kurs === 'string' || !('linia' in kurs)) return refuse('Najpierw wybierz, dokąd jedziesz')
  if (g.time - kurs.at > WYCENA_MS || distance(kurs.tu.x, kurs.tu.y, p.x, p.y) > WYCENA_POL)
    return refuse('Ta cena już nieaktualna. Sprawdź jeszcze raz.')
  // Cena w telefonie i cena na liczniku to ma być jedna i ta sama liczba
  if (kurs.cena !== cena) refuse('Ta cena już nieaktualna. Sprawdź jeszcze raz.')
  return kurs
}

/** Drzwi taksówki: otwiera je temu, kto zamówił, a potem jego znajomym */
export function wsiadzDoTaxi(g: Game, p: Player, a: Auto): void {
  const taxi = taxiOf(g).get(a.id)
  if (!taxi) return refuse('Ta taksówka zjeżdża już na obiad')
  const moja = taxi.dla === p
  if (!moja && !taxi.dla.friends.includes(p.id)) refuse(msg('Ta taksówka czeka na kogoś innego: {kto}', {kto: taxi.dla.name}))
  if (taxi.stan === 'podjezdza') refuse('Niech najpierw stanie')
  if (taxi.stan === 'wiezie' || taxi.stan === 'staje') refuse('Nie wskakuj w biegu')
  const nie = czemuNie(g, p)
  if (nie) refuse(nie)
  if (!moja && taxi.stan === 'czeka') refuse(msg('Najpierw wsiada ten, kto płaci: {kto}', {kto: taxi.dla.name}))
  if (crewOf(g, a).size >= autoType(a.type).seats - 1) refuse('Komplet. Bagażnik się nie liczy.')
  if (moja && p.money < taxi.kurs.cena) refuse(msg('Kurs kosztuje {ile:zl}. Na kreskę nikt tu nie jeździ.', {ile: taxi.kurs.cena}))
}
export {wsiadl}

export const doTaksowka: Doer = (g, p, a) => {
  switch (a.t) {
    case 'taxi': {
      const session = g.sessions.get(p.id)!
      if (p.riding !== null || p.auto !== null || p.statek !== null) refuse('Najpierw trzeba wysiąść')
      const nie = czemuNie(g, p)
      if (nie) refuse(nie)
      const cel = tile(a.x, a.y)
      if (!session.explored.has(chunkAt(cel.x, cel.y))) refuse('Tam jeszcze nikogo nie było, więc i taksówkarz nie trafi')
      const old = pytania.get(session)
      const tenSam = old && old.cel.x === cel.x && old.cel.y === cel.y
      if (tenSam && old.wynik === undefined) return {ok: true, pending: true}
      if (tenSam && old.wynik !== undefined && g.time - old.gotowe < SWIEZA_MS) {
        const {wynik} = old
        if (typeof wynik === 'string' || !('linia' in wynik)) return refuse(wynik)
        return {ok: true, taxi: samaWycena(wynik)}
      }
      const z: Pytanie = {session, cel, praca: wycen(g, p, cel), gotowe: 0}
      pytania.set(session, z)
      const kolejka = kolejki.get(g)
      if (kolejka) kolejka.add(z)
      else kolejki.set(g, new Set([z]))
      return {ok: true, pending: true}
    }
    case 'taxi-zamow': {
      if (p.riding !== null || p.auto !== null || p.statek !== null) refuse('Najpierw trzeba wysiąść')
      const nie = czemuNie(g, p)
      if (nie) refuse(nie)
      if (mojaTaxi(g, p)) refuse('Jedna taksówka już do ciebie jedzie')
      if (taxiOf(g).size >= NAJWIECEJ) refuse('Wszystkie taksówki są w drodze. Spróbuj za chwilę.')
      const kurs = wezKurs(g, p, int(a.cena))
      if (p.money < kurs.cena) refuse(msg('Kurs kosztuje {ile:zl}. Na kreskę nikt tu nie jeździ.', {ile: kurs.cena}))
      if (!g.ready(p, 'taxi', 5000)) refuse('Dyspozytorka jeszcze zapisuje poprzedni adres')
      return {ok: true, id: wyslij(g, p, kurs).id}
    }
    case 'taxi-odwolaj': {
      const moja = mojaTaxi(g, p)
      if (!moja) return {ok: true}
      if (crewOf(g, moja.a).has(p)) stan(g, moja.a, p)
      else zwolnij(g, moja.a, moja.taxi)
      return {ok: true}
    }
    case 'taxi-rusz': {
      const moja = mojaTaxi(g, p)
      if (moja?.taxi.stan === 'pasy') moja.taxi.do = g.time
      return {ok: true}
    }
    default:
      return undefined
  }
}

/** „Wysiądź” w taksówce to prośba do kierowcy, a nie skok w biegu. False, gdy to nie taksówka. */
export function poprosOPostoj(g: Game, p: Player, a: Auto): boolean {
  if (!taxiOf(g).has(a.id) || TAXI_TYP !== a.type) return false
  stan(g, a, p)
  return true
}
