import type {StampId} from '../shared/album.ts'
import {distance, inWorld, type Point} from '../shared/geo.ts'
import {BUILD_RANGE, canUse, REACH, type Tool, TOOL_LEVEL} from '../shared/balance.ts'
import type {Action, ActionResult} from '../shared/protocol.ts'
import {MAX_TILES} from '../shared/rail.ts'
import {photograph} from './do/album.ts'
import * as build from './do/build.ts'
import * as fishing from './do/fishing.ts'
import * as fun from './do/fun.ts'
import * as orders from './do/orders.ts'
import * as race from './do/race.ts'
import * as rail from './do/rail.ts'
import * as town from './do/town.ts'
import {type Game, refuse} from './game.ts'
import {shout} from './sim/crossings.ts'
import type {Player} from './types.ts'

const TOOL_NAMES: Record<Tool, string> = {
  most: 'Mosty',
  tunel: 'Tunele',
  trakcja: 'Trakcja',
  tramwaj: 'Tramwaje',
  maszynista: 'Maszyniści',
  miasto: 'Miasta',
  przejazd: 'Lepsze przejazdy',
  droga: 'Drogi'
}

export const needTool = (p: Player, tool: Tool): void => {
  if (!canUse(tool, p.level)) refuse(`${TOOL_NAMES[tool]} od poziomu ${TOOL_LEVEL[tool]}`)
}

export const needNear = (p: Player, x: number, y: number, range = BUILD_RANGE): void => {
  if (distance(p.x, p.y, x + 0.5, y + 0.5) > range) refuse('Za daleko, trzeba podejść bliżej')
}

export const needReach = (p: Player, x: number, y: number): void => needNear(p, x, y, REACH + 4)

/** Wiadomość z sieci może zawierać cokolwiek, więc pola sprawdzamy, zanim trafią do reguł gry */
const int = (v: unknown): number => (typeof v === 'number' && Number.isInteger(v) && Math.abs(v) < 2 ** 31 ? v : refuse('Zła liczba'))
const tile = (x: unknown, y: unknown): Point => {
  const p = {x: int(x), y: int(y)}
  return inWorld(p.x, p.y) ? p : refuse('Tam kończy się świat')
}
const tiles = (v: unknown): Point[] => {
  if (!Array.isArray(v) || !v.length || v.length > MAX_TILES) return refuse(`Naraz najwyżej ${MAX_TILES} pól`)
  return v.map((p: unknown) => (Array.isArray(p) ? tile(p[0], p[1]) : refuse('Złe pole')))
}
const layer = (v: unknown): 'rail' | 'tram' => (v === 'tram' ? 'tram' : 'rail')
const text = (v: unknown): string => (typeof v === 'string' ? v : '')

export function act(g: Game, p: Player, a: Action): ActionResult {
  const done = (id?: number): ActionResult => (id === undefined ? {ok: true} : {ok: true, id})
  switch (a.t) {
    case 'tor':
      return done(build.layTrack(g, p, layer(a.layer), tiles(a.path)))
    case 'zburz-tor':
      return done(build.removeTrack(g, p, layer(a.layer), tiles(a.tiles)))
    case 'trakcja':
      return done(build.wireTrack(g, p, tiles(a.tiles)))
    case 'droga':
      return done(build.layRoad(g, p, tiles(a.path)))
    case 'stacja': {
      const at = tile(a.x, a.y)
      return done(build.buildStation(g, p, layer(a.layer), at.x, at.y))
    }
    case 'ulepsz-stacje':
      return done(build.upgradeStation(g, p, int(a.id)))
    case 'zburz-stacje':
      return done(build.removeStation(g, p, int(a.id)))
    case 'nazwij-stacje':
      return done(build.renameStation(g, p, int(a.id), text(a.name)))
    case 'ulepsz-przejazd':
      return done(build.upgradeCrossing(g, p, tile(a.x, a.y)))
    case 'tabliczka':
      return done(build.addSign(g, p, tile(a.x, a.y)))
    case 'krowa':
      return done(build.sendCow(g, p, tile(a.x, a.y)))
    case 'krzyknij':
      shout(g, p)
      return done()

    case 'kup-pociag':
      return done(rail.buyTrain(g, p, text(a.vehicle), int(a.station)))
    case 'kup-wagon':
      return done(rail.buyCar(g, p, int(a.train), text(a.vehicle)))
    case 'odczep-wagon':
      return done(rail.sellCar(g, p, int(a.train), int(a.index)))
    case 'sprzedaj-pociag':
      return done(rail.sellTrain(g, p, int(a.train)))
    case 'ulepsz-pociag':
      return done(rail.upgradeTrain(g, p, int(a.train), a.upgrade))
    case 'maluj':
      return done(rail.paint(g, p, int(a.train), int(a.index), a.paint))
    case 'nazwij-pociag':
      return done(rail.renameTrain(g, p, int(a.train), text(a.name)))
    case 'wsiadz':
      return done(rail.board(g, p, int(a.train)))
    case 'wysiadz':
      if (p.riding === null) refuse('Nie siedzisz w żadnym pociągu')
      g.stepOff(p)
      return done()
    case 'zawroc':
      return done(rail.turn(g, p))
    case 'przywolaj':
      return done(rail.recall(g, p, int(a.train), int(a.station)))
    case 'zatrudnij':
      return done(rail.hire(g, p, int(a.train), Array.isArray(a.stops) ? a.stops.map(int) : refuse('Brak stacji')))
    case 'zwolnij':
      return done(rail.fire(g, p, int(a.train)))
    case 'pociagi':
      return {ok: true, trains: rail.listTrains(g, p)}

    case 'zaloz-miasto': {
      const at = tile(a.x, a.y)
      return done(town.found(g, p, at.x, at.y, text(a.name)))
    }
    case 'nazwij-miasto':
      return done(town.rename(g, p, int(a.town), text(a.name)))
    case 'kup-miasto':
      return done(town.buy(g, p, int(a.town), int(a.price)))
    case 'cena-miasta':
      return done(town.setPrice(g, p, int(a.town), Number(a.factor)))
    case 'dzialka':
      return done(town.togglePlot(g, p, int(a.town), int(a.plot)))
    case 'budynek': {
      const at = tile(a.x, a.y)
      return done(town.construct(g, p, text(a.type), at.x, at.y))
    }
    case 'zburz-budynek':
      return done(town.demolish(g, p, int(a.id)))
    case 'miasto':
      return {ok: true, town: town.details(g, int(a.town))}
    case 'ranking':
      return {ok: true, ranking: town.ranking(g)}

    case 'zbierz': {
      const at = tile(a.x, a.y)
      return {ok: true, find: fun.collect(g, p, at.x, at.y)}
    }
    case 'gest':
      fun.gesture(g, p, a.gesture)
      return done()
    case 'rzuc':
      fun.throwAt(g, p, Number(a.x), Number(a.y))
      return done()
    case 'daj':
      fun.give(g, p, int(a.player), a.money, a.find)
      return done()
    case 'kup-pojazd':
      fun.buyGear(g, p, a.gear)
      return done()
    case 'pojazd':
      fun.mount(g, p, a.gear)
      return done()
    case 'tytul':
      fun.wearTitle(g, p, a.title)
      return done()

    case 'wyscig':
      return done(race.startRace(g, p, int(a.to)))
    case 'dolacz':
      race.joinRace(g, p, int(a.race))
      return done()
    case 'poddaj':
      race.quitRace(g, p)
      return done()

    case 'zlecenia': {
      const s = g.world.stations.get(int(a.station)) ?? refuse('Nie ma takiej stacji')
      return {ok: true, orders: orders.ordersAt(g, p, s)}
    }
    case 'wez-zlecenie':
      orders.takeOrder(g, p, int(a.station), text(a.id))
      return done()
    case 'porzuc-zlecenie':
      orders.dropOrder(g, p, text(a.id))
      return done()

    case 'zarzuc':
      return {ok: true, float: fishing.cast(g, p)}
    case 'zatnij':
      return {ok: true, pull: fishing.strike(g, p)}
    case 'holuj':
      return {ok: true, catch: fishing.land(g, p, a.taps)}
    case 'zwin':
      fishing.reel(g, p)
      return done()

    case 'zdjecie': {
      const page = photograph(g, p, text(a.stamp) as StampId)
      return {ok: true, ...(page && {page})}
    }
    default:
      return refuse('Tego jeszcze nie ma w grze')
  }
}
