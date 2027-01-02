import type {StampId} from '../shared/album.ts'
import {MAX_STOPS, trybOf} from '../shared/kursy.ts'
import type {Action, ActionResult} from '../shared/protocol.ts'
import {poSzynach} from '../shared/rail.ts'
import {photograph} from './do/album.ts'
import {doAutos, listAutos} from './do/auta.ts'
import {doBody} from './do/cialo.ts'
import {doBuildings} from './do/budynki.ts'
import * as build from './do/build.ts'
import {doCele} from './do/cele.ts'
import * as fishing from './do/fishing.ts'
import * as fun from './do/fun.ts'
import * as orders from './do/orders.ts'
import * as race from './do/race.ts'
import {doSekrety} from './do/sekrety.ts'
import {doZywioly} from './do/zywioly.ts'
import {kupKilka, kupno} from './do/kupno.ts'
import * as rail from './do/rail.ts'
import {doRoads} from './do/drogi.ts'
import {doFinanse} from './do/finanse.ts'
import {doPoziom} from './do/poziom.ts'
import {doKompas} from './do/kompas.ts'
import {doMapa} from './do/mapa.ts'
import {doTaksowka} from './do/taksowka.ts'
import {doUtkniecie} from './do/utkniecie.ts'
import {doNowosci} from './do/nowosci.ts'
import {doMam} from './do/mam.ts'
import {doMisje} from './do/misje.ts'
import {doMyto} from './do/myto.ts'
import {doOplaty, widziane} from './do/oplaty.ts'
import {doBridges} from './do/mosty.ts'
import {doOzdoby} from './do/ozdoby.ts'
import {doPodroz} from './do/podroz.ts'
import {doKategorie} from './do/kategorie.ts'
import {doPerony} from './do/perony.ts'
import {doPrzystanki} from './do/przystanki.ts'
import {doSalony} from './do/salony.ts'
import {doSignals} from './do/semafory.ts'
import {doSiec} from './do/siec.ts'
import {survey} from './do/rozeznanie.ts'
import {trzebaTu} from './sim/mijanie.ts'
import {trzebaNowym} from './sim/ostrzezenia.ts'
import {doShops} from './do/sklepy.ts'
import {doStatki} from './do/statki.ts'
import {doDary} from './do/dary.ts'
import {doSurowce} from './do/surowce.ts'
import {doPhone} from './do/telefon.ts'
import {doTransport} from './do/transport.ts'
import {doReklamy} from './do/reklamy.ts'
import * as town from './do/town.ts'
import {doUnions} from './do/unia.ts'
import {type Doer, int, layer, szyny, text, tile, tiles, wiadukty} from './do/wejscie.ts'
import {doWezly} from './do/wezly.ts'
import {doWiadukty} from './do/wiadukty.ts'
import {doZajecia} from './do/zajecia.ts'
import {doLand} from './do/ziemia.ts'
import {type Game, refuse} from './game.ts'
import {shout} from './sim/crossings.ts'
import {przytrzymaj, wysiade} from './sim/podrozni.ts'
import type {Player} from './types.ts'

/** Tego nie zrobi się po szyję w wodzie */
const DRY_HANDS: ReadonlySet<Action['t']> = new Set([
  'tor',
  'zburz-tor',
  'trakcja',
  'siec',
  'zdejmij-siec',
  'droga',
  'zburz-droge',
  'wezel',
  'zburz-wezel',
  'myto',
  'most',
  'zburz-most',
  'wiadukt',
  'zburz-wiadukt',
  'semafor',
  'stacja',
  'tasma',
  'zburz-tasme',
  'budynek',
  'zburz-budynek',
  'krowa'
] satisfies Action['t'][])

/** A tego nie zrobi się, trzymając się krawędzi podniesionego mostu */
const WOLNE_RECE: ReadonlySet<Action['t']> = new Set([
  'wsiadz',
  'wsiadz-auto',
  'wsiadz-statek',
  'ukradnij',
  'pojazd',
  'zarzuc',
  'rzuc'
] satisfies Action['t'][])

/** Przystanki kursu z wiadomości; za długą listę odrzuci samo zatrudnienie */
const stopy = (v: unknown): number[] => (Array.isArray(v) ? v.slice(0, MAX_STOPS + 1).map(int) : refuse('Brak przystanków'))

/**
 * Moduły pytane po kolei; pierwszy, który zna czynność, ją wykonuje. Lista powstaje przy pierwszym użyciu,
 * bo moduły wołają się nawzajem i w chwili wczytywania nie wszystkie są gotowe.
 */
let doers: readonly Doer[] | null = null

export function act(g: Game, p: Player, a: Action): ActionResult {
  // Z pokładu buduje się jak z brzegu, bo inaczej na pełnym morzu nie stanęłoby nic
  if (DRY_HANDS.has(a.t) && p.riding === null && p.statek === null && g.canSwim(p.x, p.y)) refuse('Najpierw na brzeg. Plany już zamokły.')
  if (p.wisi && WOLNE_RECE.has(a.t)) refuse('Obie ręce zajęte: trzymasz się mostu.')
  doers ??= [
    doLand,
    doKategorie,
    doPerony,
    doPrzystanki,
    doBuildings,
    doRoads,
    doSiec,
    doWezly,
    doBridges,
    doWiadukty,
    doSignals,
    doStatki,
    doZajecia,
    doAutos,
    doShops,
    doSurowce,
    doTransport,
    doPhone,
    doDary,
    doOzdoby,
    doMisje,
    doKompas,
    doMapa,
    doUtkniecie,
    doTaksowka,
    doPodroz,
    doMam,
    doNowosci,
    doReklamy,
    doUnions,
    doBody,
    doSalony,
    doFinanse,
    doPoziom,
    doSekrety,
    doCele,
    doZywioly,
    doOplaty,
    doMyto
  ]
  for (const run of doers) {
    const result = run(g, p, a)
    if (result) return result
  }
  const done = (id?: number): ActionResult => (id === undefined ? {ok: true} : {ok: true, id})
  switch (a.t) {
    case 'tor':
      return done(
        build.layTrack(g, p, szyny(a.layer), tiles(a.path), {bed: int(a.bed ?? 0), drut: a.drut === true, wiadukty: wiadukty(a.wiadukty)})
      )
    case 'zburz-tor':
      return done(build.removeTrack(g, p, szyny(a.layer), tiles(a.tiles)))
    case 'trakcja':
      return done(build.wireTrack(g, p, tiles(a.tiles)))
    case 'jaka-mijanka': {
      const at = tile(a.x, a.y)
      const szyna = layer(a.layer)
      return {ok: true, pol: poSzynach(szyna) ? Math.max(trzebaTu(g, szyna, at.x, at.y), trzebaNowym(g, szyna, at.x, at.y)) : 0}
    }
    case 'rozeznanie': {
      const at = tile(a.x, a.y)
      return {ok: true, rozeznanie: survey(g, layer(a.layer), at.x, at.y, text(a.type))}
    }

    case 'tabliczka':
      return done(build.addSign(g, p, tile(a.x, a.y)))
    case 'krowa':
      return done(build.sendCow(g, p, tile(a.x, a.y)))
    case 'krzyknij':
      shout(g, p)
      return done()

    case 'kup-pociag': {
      const depot = a.depot === undefined ? undefined : int(a.depot)
      if (a.ile === undefined && a.linia === undefined) return done(rail.buyTrain(g, p, text(a.vehicle), int(a.station ?? 0), depot))
      const linia = a.linia === undefined ? undefined : int(a.linia)
      return done(kupKilka(g, p, text(a.vehicle), int(a.station ?? 0), depot, int(a.ile ?? 1), linia))
    }
    case 'kupno': {
      const depot = a.depot === undefined ? undefined : int(a.depot)
      const wynik = kupno(g, p, text(a.vehicle), int(a.station ?? 0), depot, a.linia === undefined ? undefined : int(a.linia))
      return wynik ? {ok: true, kupno: wynik} : {ok: true, pending: true}
    }
    case 'przymierz': {
      const uwagi = rail.tryOut(g, p, text(a.vehicle), int(a.station))
      return uwagi ? {ok: true, uwagi} : {ok: true, pending: true}
    }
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
      return done(rail.renameTrain(g, p, int(a.train), a))
    case 'wsiadz':
      return done(rail.board(g, p, int(a.train)))
    case 'wysiadz':
      if (p.riding === null) refuse('Nie siedzisz w żadnym pociągu')
      g.stepOff(p)
      return done()
    case 'przytrzymaj':
      return done(przytrzymaj(g, p, int(a.train)))
    case 'wysiade':
      return done(wysiade(g, p, a.station === null ? null : int(a.station)))
    case 'zawroc':
      return done(rail.turn(g, p))
    case 'przywolaj':
      return done(rail.recall(g, p, int(a.train), int(a.station)))
    case 'nazwij-linie':
      return done(rail.nameLine(g, p, int(a.train), a.linia, a.wszystkie === true))
    case 'do-garazu':
      return done(rail.stash(g, p, int(a.train)))
    case 'zatrudnij':
      return done(
        a.wzor === undefined
          ? rail.hire(g, p, int(a.train), stopy(a.stops), trybOf(a.tryb), a.auto === true, widziane(a.tory))
          : rail.hireLike(
              g,
              p,
              int(a.train),
              stopy(a.stops),
              trybOf(a.tryb),
              a.auto === true,
              {od: int(a.wzor), numer: a.numer !== false},
              widziane(a.tory)
            )
      )
    case 'uloz-kurs': {
      const wynik = rail.arrange(g, p, int(a.train))
      if (!wynik) return {ok: true, pending: true}
      return {ok: true, ...(wynik.uklad ? {uklad: wynik.uklad} : {powod: wynik.powod})}
    }
    case 'kopiuj-kurs':
      return {
        ok: true,
        kopie: rail.copyCourse(g, p, int(a.train), Array.isArray(a.to) ? a.to.slice(0, 40).map(int) : [], a.numer !== false)
      }
    case 'pociag':
      return {ok: true, pociag: rail.describeTrain(g, p, int(a.train))}
    case 'odwolaj-zamowienie':
      return done(rail.cancelOrder(g, p, int(a.train), int(a.index)))
    case 'odeslij':
      return done(rail.sendAway(g, p, int(a.train)))
    case 'zwolnij':
      return done(rail.fire(g, p, int(a.train)))
    case 'zasieg':
      return {ok: true, reach: rail.reach(g, p, int(a.train), stopy(a.stops), trybOf(a.tryb), a.name)}
    case 'trasy':
      return {ok: true, trasy: rail.routes(g, p, Array.isArray(a.trains) ? a.trains.slice(0, 60).map(int) : [])}
    case 'nazwy':
      return {ok: true, places: (Array.isArray(a.ids) ? a.ids.slice(0, 100).map(int) : []).flatMap(id => g.placeOf(id) ?? [])}
    case 'pociagi':
      return a.wszystkie === true
        ? {ok: true, trains: rail.listTrains(g, p, true), autos: listAutos(g, p)}
        : {ok: true, trains: rail.listTrains(g, p)}

    case 'nazwij-miasto':
      return done(town.rename(g, p, int(a.town), a))
    case 'oddaj-urzad':
      return done(town.resign(g, p, int(a.town)))
    case 'miasto':
      return {ok: true, town: town.details(g, int(a.town), p.id)}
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
      const s = g.world.stations.get(int(a.station)) ?? refuse('Nie ma takiego przystanku')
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
