import {hourAt, yearAt} from '../../../shared/climate.ts'
import {distance} from '../../../shared/geo.ts'
import type {ScenkaCo} from '../../../shared/sekrety/scenki.ts'
import type {SekretId} from '../../../shared/sekrety/index.ts'
import type {Game, Session} from '../../game.ts'
import type {Player} from '../../types.ts'
import {babcia, czekaNaTramwaj, laptop, pytaOKoluszki} from './ludzie.ts'
import * as pogoda from './pogoda.ts'
import type {Trwa} from './scenki.ts'
import {scenaOf} from './scenki.ts'
import {bobr, bocian, dzik, jez, kaczki, kot, kret, krowa, lis, zubr} from './zwierzeta.ts'

const MIN = 60_000

interface Plan {
  co: ScenkaCo & SekretId
  /** Szuka miejsca w okolicy gracza i zaczyna; null, gdy się nie da */
  graj: (g: Game, p: Player) => Trwa | null
  gdy?: (g: Game, p: Player) => boolean
  /** Warunek zdarza się rzadko i krótko, więc dla kogoś, kto jeszcze tego nie widział, nie czeka się na kolejkę */
  okazja?: true
}

const noc = (g: Game): boolean => {
  const h = hourAt(g.time)
  return h > 21 || h < 4.5
}
const dzien = (g: Game): boolean => {
  const h = hourAt(g.time)
  return h > 6 && h < 20
}
const cieplo = (g: Game): boolean => yearAt(g.time).snow < 0.2

/** Wszystko, co zdarza się samo, gdy ktoś jest w pobliżu. Reszta wynika z tego, co robią gracze i pociągi. */
const ulozPlany = (): readonly Plan[] => [
  {co: 'babcia-z-lodowka', graj: babcia},
  {co: 'do-koluszek', graj: pytaOKoluszki},
  {co: 'czeka-na-tramwaj', graj: czekaNaTramwaj},
  {co: 'pan-z-laptopem', graj: laptop, gdy: dzien},
  {co: 'krowa-pasazerka', graj: krowa, gdy: dzien},
  {co: 'bocian-listonosz', graj: bocian, gdy: g => dzien(g) && cieplo(g)},
  {co: 'kaczki-gesiego', graj: kaczki, gdy: g => dzien(g) && cieplo(g)},
  {co: 'kot-na-dachu', graj: kot},
  {co: 'dzik-z-walizka', graj: dzik},
  {co: 'kret-w-kasku', graj: kret},
  {co: 'zubr-na-torach', graj: zubr},
  {co: 'lis-detektyw', graj: lis, gdy: noc},
  {co: 'jez-ze-stopem', graj: jez, gdy: cieplo},
  {co: 'bobr-rzeczoznawca', graj: bobr, gdy: dzien},
  {co: 'semafor-dyskoteka', graj: pogoda.semafor, gdy: pogoda.burza, okazja: true},
  {co: 'balwan-konduktor', graj: pogoda.balwan, gdy: pogoda.sniezno, okazja: true},
  {co: 'koniec-teczy', graj: pogoda.tecza, gdy: pogoda.poDeszczu, okazja: true},
  {co: 'jajko-na-szynie', graj: pogoda.jajko, gdy: pogoda.upal, okazja: true},
  {co: 'latarnik-we-mgle', graj: pogoda.latarnik, gdy: pogoda.mglisto, okazja: true},
  {co: 'wilk-czy-york', graj: pogoda.wilk, gdy: pogoda.wyje, okazja: true},
  {co: 'odlot-z-parasolem', graj: pogoda.parasol, gdy: pogoda.wieje, okazja: true}
]

let plany: readonly Plan[] | undefined
/** Lista powstaje przy pierwszym użyciu: moduły serwera wczytują się w kółko i przy starcie część tych funkcji może jeszcze nie istnieć */
export const wszystkiePlany = (): readonly Plan[] => (plany ??= ulozPlany())

/** Pierwsza rzecz zdarza się po kilkunastu minutach, a następne mniej więcej co dwadzieścia pięć: sekrety mają starczyć na tydzień, a nie na wieczór */
const PIERWSZA = [8 * MIN, 15 * MIN] as const
const PRZERWA = [18 * MIN, 32 * MIN] as const
/** Kto zna już wszystko, co zdarza się samo, ten widuje to rzadziej */
const ZNUDZONY = 2
const PROBUJ = 25_000
const OKAZJA = [25_000, 90_000] as const
/** Po jednej scence rzadka pogoda też czeka, żeby dwie nie przyszły naraz */
const PO_SCENCE = 10 * MIN
/** Kto tak długo stoi w miejscu, tego pewnie nie ma przy komputerze, a przed pustym krzesłem nikt nie gra */
const NIEOBECNY = 3 * MIN
/** Jedna scenka jest dla wszystkich, którzy stoją w pobliżu */
const RAZEM = 26
const NAJWIECEJ_PROB = 5

interface Kolejka {
  nastepna: number
  okazja: number
  /** Gdzie stał i od kiedy */
  x: number
  y: number
  od: number
}
const kolejki = new WeakMap<Session, Kolejka>()
const miedzy = (g: Game, [od, po]: readonly [number, number]): number => od + g.random() * (po - od)
const zna = (p: Player, co: SekretId): boolean => p.sekrety?.includes(co) ?? false

/** Losowa kolejność, ale najpierw to, czego ten gracz jeszcze nie widział */
function tasuj(g: Game, p: Player, wybrane: readonly Plan[]): Plan[] {
  return wybrane
    .map(plan => ({plan, los: g.random() + (zna(p, plan.co) ? 1 : 0)}))
    .sort((a, b) => a.los - b.los)
    .map(({plan}) => plan)
}

function zagraj(g: Game, s: Session, wybrane: readonly Plan[]): boolean {
  for (const plan of tasuj(g, s.player, wybrane).slice(0, NAJWIECEJ_PROB)) {
    const scenka = plan.graj(g, s.player)
    if (!scenka) continue
    for (const q of g.sessions.values()) {
      if (distance(q.player.x, q.player.y, scenka.x, scenka.y) > RAZEM) continue
      const razy = wszystkiePlany().every(({co}) => zna(q.player, co)) ? ZNUDZONY : 1
      const {x, y} = q.player
      kolejki.set(q, {nastepna: g.time + miedzy(g, PRZERWA) * razy, okazja: g.time + PO_SCENCE, x, y, od: kolejki.get(q)?.od ?? g.time})
    }
    return true
  }
  return false
}

/** Raz na sekundę: komu dawno nic dziwnego się nie przydarzyło, temu coś się przydarza */
export function stepRezyser(g: Game): void {
  // Na pełnej scenie nikt nowy już nie wchodzi
  if (scenaOf(g).lista.size > 120) return
  let prob = 2
  for (const s of g.sessions.values()) {
    let k = kolejki.get(s)
    const {x, y} = s.player
    if (!k) kolejki.set(s, (k = {nastepna: g.time + miedzy(g, PIERWSZA), okazja: g.time + miedzy(g, OKAZJA), x, y, od: g.time}))
    if (k.x !== x || k.y !== y) Object.assign(k, {x, y, od: g.time})
    if ((k.nastepna > g.time && k.okazja > g.time) || g.time - k.od > NIEOBECNY) continue
    // Szukanie miejsca to kilkaset pól, więc w jednej sekundzie szuka się najwyżej dla dwóch osób
    if (prob-- <= 0) return
    const teraz = wszystkiePlany().filter(plan => plan.gdy?.(g, s.player) ?? true)
    if (k.nastepna <= g.time) {
      if (!zagraj(g, s, teraz)) k.nastepna = g.time + PROBUJ
      continue
    }
    k.okazja = g.time + PROBUJ
    zagraj(
      g,
      s,
      teraz.filter(plan => plan.okazja && !zna(s.player, plan.co))
    )
  }
}
