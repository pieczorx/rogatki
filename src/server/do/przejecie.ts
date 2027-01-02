import {PLOT} from '../../shared/balance.ts'
import {bridgeCost, bridgeType} from '../../shared/catalog/mosty.ts'
import {stopTypeOf, wartosc} from '../../shared/catalog/przystanki.ts'
import {cenaWiaduktu, wiaduktType} from '../../shared/catalog/wiadukty.ts'
import {chunkAt, DIRS, DX, DY, type Point, tileKey} from '../../shared/geo.ts'
import {srodekPlacu, toMyto} from '../../shared/myto.ts'
import {polaPrzystanku} from '../../shared/przystanki.ts'
import {tileCost, WIRE_COST} from '../../shared/rail.ts'
import {SIGNAL_COST} from '../../shared/semafory.ts'
import {ZNAK_COST} from '../../shared/strzalki.ts'
import {cenaWezla, placNa, type Wezel} from '../../shared/wezly.ts'
import {polaWiaduktu, type Wiadukt} from '../../shared/wiadukty.ts'
import {Terrain} from '../../shared/worldgen.ts'
import {plotAt, plotCorner} from '../../shared/ziemia.ts'
import type {Game} from '../game.ts'
import {signalInfo} from '../sim/semafory.ts'
import type {Bridge, Crossing, Player, Signal, Station} from '../types.ts'
import {bridgeTiles, signalId, type World} from '../world.ts'
import {calyPrzejazd} from './build.ts'
import {showBridge} from './mosty.ts'
import {stopsOf} from './przystanki.ts'
import {pokazWiadukt} from './wiadukty.ts'

/**
 * Kolej na działce, której akt wygasł, idzie razem z ziemią: kto kupi działkę, dostaje tory, przystanki, semafory, mosty i wiadukty
 * dotychczasowego właściciela. Inaczej linia kogoś, kto przestał grać, na zawsze dzieliłaby świat na pół. To, co ma tu ktoś trzeci,
 * zostaje przy nim, tak samo jak dom gościa. Pociągi też zostają przy swoich właścicielach.
 */
export interface Kolej {
  tory: Point[]
  semafory: Signal[]
  przejazdy: Crossing[]
  stacje: Station[]
  mosty: Bridge[]
  wiadukty: Wiadukt[]
  /** Bramki należą do tego, kto ma ziemię pod środkiem ich placu, więc przechodzą na kupca same, ale w cenie być muszą */
  bramki: Wezel[]
}

/** Najdłuższy peron sięga kilka pól od środka przystanku */
const ZASIEG_PERONU = 16

/** Most razem z obydwoma brzegami: wody nikt nie kupuje, więc ziemię ma się tylko pod nimi */
const polaMostu = (b: Bridge): Point[] =>
  Array.from({length: b.n + 2}, (_, i) => ({x: b.x + DX[b.dir] * (i - 1), y: b.y + DY[b.dir] * (i - 1)}))

/** Najpierw środek przystanku, a dopiero potem peron */
const polaStacji = (s: Station): Point[] => [{x: s.x, y: s.y}, ...polaPrzystanku(s)]

/** Peron albo most stoi nieraz na kilku działkach, a przechodzi z jedną: pierwszą, którą ma pod nim jego właściciel */
function glowna(w: World, owner: number, pola: readonly Point[]): number | undefined {
  const pole = pola.find(q => w.parcel(plotAt(q.x, q.y))?.owner === owner)
  return pole && plotAt(pole.x, pole.y)
}

const naZiemi = (w: World, {x, y}: Point): boolean => w.naZiemi('rail', x, y) !== 0 || w.naZiemi('tram', x, y) !== 0

/** Wszystko, co przechodzi z tą działką, póki jej właściciel jest ten sam */
export function kolejNa(w: World, plot: number, owner: number): Kolej {
  const o = plotCorner(plot)
  const moje = <T extends {owner: number}>(ids: Iterable<number>, all: ReadonlyMap<number, T>, pola: (one: T) => readonly Point[]): T[] =>
    [...new Set(ids)].map(id => all.get(id)!).filter(one => one.owner === owner && glowna(w, owner, pola(one)) === plot)
  const srodek = {x: o.x + PLOT / 2, y: o.y + PLOT / 2}
  const stacje = moje(w.stationGrid.near(srodek.x, srodek.y, ZASIEG_PERONU), w.stations, polaStacji)
  const mosty = moje(w.bridgeGrid.near(srodek.x, srodek.y, PLOT), w.bridges, polaMostu)
  const wiadukty = moje(w.wiaduktGrid.near(srodek.x, srodek.y, PLOT), w.wiadukty.all, polaWiaduktu)

  const naDzialce = Array.from({length: PLOT * PLOT}, (_, i) => ({x: o.x + (i % PLOT), y: o.y + Math.floor(i / PLOT)}))
  // Tor na własnym moście idzie z całym mostem, a nie po kawałku
  const pola = [...naDzialce.filter(q => w.bridgeInfo(q.x, q.y)?.owner !== owner), ...mosty.flatMap(bridgeTiles)]
  const tory = pola.filter(q => w.trackOwner(q.x, q.y) === owner && naZiemi(w, q))
  return {
    tory,
    stacje,
    mosty,
    wiadukty,
    bramki: [...new Set(naDzialce.flatMap(q => w.spis.na(q.x, q.y)))].filter(one => {
      if (!toMyto(one)) return false
      const {x, y} = srodekPlacu(placNa(one), one)
      return plotAt(Math.floor(x), Math.floor(y)) === plot
    }),
    semafory: tory.flatMap(q => DIRS.flatMap(d => w.signals.get(signalId(q.x, q.y, d)) ?? [])).filter(s => s.owner === owner),
    przejazdy: tory.flatMap(q => w.crossings.get(tileKey(q.x, q.y)) ?? []).filter(c => c.owner === owner)
  }
}

export const pusta = (k: Kolej): boolean => !(k.tory.length || k.stacje.length || k.mosty.length || k.wiadukty.length)

const suma = <T>(list: readonly T[], ile: (one: T) => number): number => list.reduce((sum, one) => sum + ile(one), 0)

const wartoscWiaduktu = ({type, n, layer}: Wiadukt): number =>
  cenaWiaduktu(wiaduktType(type), n) + (layer === 'rail' || layer === 'tram' ? tileCost(Terrain.GRASS, layer) * n : 0)

/** Ile kosztowałoby zbudowanie tego od nowa. Wchodzi w cenę działki, bo inaczej rozbiórka oddawałaby więcej, niż kosztował zakup. */
export function wartoscKolei(w: World, k: Kolej): number {
  const tor = ({x, y}: Point): number => {
    const [rail, tram] = [w.naZiemi('rail', x, y), w.naZiemi('tram', x, y)]
    const drut = rail && w.wire(x, y) & 1 ? WIRE_COST : 0
    return (rail ? tileCost(w.kind(x, y), 'rail') : 0) + (tram ? tileCost(w.kind(x, y), 'tram') : 0) + drut
  }
  return (
    suma(k.tory, tor) +
    suma(k.stacje, s => wartosc(stopTypeOf(s))) +
    suma(k.semafory, s => (s.strzalka ? ZNAK_COST : SIGNAL_COST)) +
    suma(k.mosty, b => bridgeCost(bridgeType(b.type), b.n)) +
    suma(k.wiadukty, wartoscWiaduktu) +
    suma(k.bramki, cenaWezla)
  )
}

/** Kolej z kupionej działki dostaje nowego właściciela, a okolica dowiaduje się o tym od razu */
export function oddajKolej(g: Game, p: Player, k: Kolej): void {
  const w = g.world
  for (const q of k.tory) w.setTrackOwner(q.x, q.y, p.id)
  for (const s of k.semafory) {
    s.owner = p.id
    w.touch('semafor', s)
    g.out.chunk(chunkAt(s.x, s.y), 'semafor', signalInfo(s))
  }
  for (const c of k.przejazdy) {
    // Dotychczasowy właściciel stracił to razem z ziemią. Inaczej kupiec nie obniżyłby przejazdu bez zgody kogoś, kto dawno nie gra.
    for (const o of calyPrzejazd(g, c)) {
      const {[c.owner]: _, ...reszta} = o.wklad ?? {}
      o.wklad = reszta
      w.touchCrossing(o)
    }
    c.owner = p.id
    w.touchCrossing(c)
    g.out.chunk(chunkAt(c.x, c.y), 'przejazd', g.crossingInfo(c))
  }
  for (const b of k.mosty) {
    b.owner = p.id
    w.touch('most', b)
    showBridge(g, b)
  }
  for (const one of k.wiadukty) {
    one.owner = p.id
    w.touch('wiadukt', one)
    for (const q of polaWiaduktu(one)) if (!naZiemi(w, q)) w.setTrackOwner(q.x, q.y, p.id)
    pokazWiadukt(g, one)
  }
  for (const s of k.stacje) {
    const old = w.players.get(s.owner)
    w.giveStation(s, p.id)
    if (old) g.tell(old, stopsOf(g, old.id))
    g.out.chunk(chunkAt(s.x, s.y), 'stacja', g.stationInfo(s))
  }
  if (k.stacje.length) g.tell(p, stopsOf(g, p.id))
}

const wygasla = (g: Game, plot: number | undefined): boolean => {
  const akt = plot === undefined ? undefined : g.world.parcel(plot)
  return akt !== undefined && akt.until <= g.time
}

/** Czy ten tor da się przejąć, kupując działkę, na której leży */
export function torDoPrzejecia(g: Game, owner: number, at: Point): boolean {
  const w = g.world
  const [most, nad] = [w.bridgeInfo(at.x, at.y), w.wiadukt(at.x, at.y)?.w]
  const pola = most?.owner === owner ? polaMostu(most) : nad?.owner === owner && !naZiemi(w, at) ? polaWiaduktu(nad) : [at]
  const plot = plotAt(at.x, at.y)
  return glowna(w, owner, pola) === plot && wygasla(g, plot)
}

/** To samo dla przystanku */
export const stacjaDoPrzejecia = (g: Game, s: Station): boolean => wygasla(g, glowna(g.world, s.owner, polaStacji(s)))
