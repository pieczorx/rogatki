import {BUILD_RANGE, REFUND} from '../../shared/balance.ts'
import {OZDOBY, type OzdobaType, ozdobaType} from '../../shared/catalog/ozdoby.ts'
import {CIAG_MAX, isKsztalt, naCiag, ulozCiag} from '../../shared/ciagi.ts'
import {chunkAt, distance, inWorld, type Point, tileKey} from '../../shared/geo.ts'
import {msg} from '../../shared/i18n/tlumacz.ts'
import {
  clash,
  cleanText,
  krzywaBrama,
  mayTake,
  onLane,
  onTram,
  placeError,
  PLOT_TRINKETS,
  SCENE_REACH,
  SNAP,
  trinketLimit,
  wallOn
} from '../../shared/ozdoby.ts'
import type {Action, OzdobaInfo} from '../../shared/protocol.ts'
import {vulgar} from '../../shared/slownictwo.ts'
import {cleanColor, isEfekt, isScena, SCENY} from '../../shared/swiatlo.ts'
import {isWater} from '../../shared/worldgen.ts'
import {plotAt} from '../../shared/ziemia.ts'
import {hang, toHang} from '../banery.ts'
import {maBilet} from '../bilet-stan.ts'
import {type Game, refuse} from '../game.ts'
import type {Ozdoba, Player} from '../types.ts'
import {needRozdzial} from './cele.ts'
import {amount, type Doer, int, needLevel, text} from './wejscie.ts'

/** Ósme części pola; wszystko poza siatką to popsuta wiadomość */
const eighth = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) && Number.isInteger(v * SNAP) ? v : refuse('Złe pole'))

const nearEnough = (p: Player, x: number, y: number): void => {
  if (distance(p.x, p.y, x, y) > BUILD_RANGE) refuse('Za daleko, trzeba podejść bliżej')
}

const own = (g: Game, p: Player, id: number): Ozdoba => {
  const o = g.world.ozdoby.get(id) ?? refuse('Tego już tu nie ma')
  return o.owner === p.id ? o : refuse('To nie twoje')
}

function* around(g: Game, x: number, y: number, reach: number): Generator<Ozdoba> {
  for (const id of g.world.ozdobaGrid.near(x, y, reach)) {
    const o = g.world.ozdoby.get(id)!
    if (distance(x, y, o.x, o.y) <= reach) yield o
  }
}

/** Mówi okolicy, jak rzeczy wyglądają teraz, i pamięta o zapisie */
function show(g: Game, list: readonly Ozdoba[]): void {
  const byChunk = new Map<number, OzdobaInfo[]>()
  for (const o of list) {
    g.world.touch('ozdoba', o)
    const key = chunkAt(o.x, o.y)
    const there = byChunk.get(key)
    if (there) there.push(o)
    else byChunk.set(key, [o])
  }
  for (const [key, some] of byChunk) g.out.chunk(key, 'ozdoby', some)
}

/** Co właściciel wolno zmienić bez płacenia */
interface Zmiana {
  color?: unknown
  text?: unknown
  effect?: unknown
  off?: unknown
}

/** Jedyna droga na tabliczkę, neon i każdą inną rzecz z napisem; undefined, gdy nikt nic nie pisze */
function said(z: Zmiana, type: OzdobaType): string | undefined {
  if (!type.text || z.text === undefined) return undefined
  const words = cleanText(z.text, type)
  return vulgar(words) ? refuse('Tego na tablicy nie napiszemy. Dzieci czytają.') : words
}

/** Bierze tylko to, na co rodzaj rzeczy pozwala; reszta wiadomości przepada */
function dress(o: Ozdoba, type: OzdobaType, z: Zmiana): void {
  // Odmowa musi paść, zanim cokolwiek się zmieni
  const words = said(z, type)
  const color = type.tint && z.color !== undefined ? cleanColor(z.color) : null
  if (color) o.color = color
  if (words) o.text = words
  else if (words === '') delete o.text
  if (!type.light) return
  if (isEfekt(z.effect)) {
    if (z.effect === (type.light.effect ?? 'brak')) delete o.effect
    else o.effect = z.effect
  }
  if (z.off === true) o.off = true
  else if (z.off === false) delete o.off
}

type Nowa = Zmiana & {type: string; x: number; y: number; turn: number}

export function placeOzdoba(g: Game, p: Player, a: Nowa): Ozdoba {
  nearEnough(p, a.x, a.y)
  return putOzdoba(g, p, a)
}

/** Stawia z dowolnej odległości: przedłużony baner wraca na miejsce, choć jego właściciel stoi przy kasie */
export function putOzdoba(g: Game, p: Player, a: Nowa): Ozdoba {
  const w = g.world
  const type = OZDOBY.get(a.type) ?? refuse('Nie ma takiej rzeczy')
  const {x, y, turn} = a
  needLevel(p, type)
  needRozdzial(p, type)
  if (!inWorld(Math.floor(x), Math.floor(y))) refuse('Tam kończy się świat')
  if (!(turn >= 0 && turn < 8)) refuse('Źle obrócone')
  const error = placeError(w, p.id, type, x, y)
  if (error) refuse(error)
  if (type.nad && krzywaBrama(w, type, x, y, turn)) refuse('Źle obrócone')
  for (const o of around(g, x, y, 1.2)) if (clash(type, a, ozdobaType(o.type), o)) refuse('Tu już coś stoi. Kawałek dalej wejdzie.')
  const plot = plotAt(Math.floor(x), Math.floor(y))
  let here = 0
  for (const id of w.ozdobaGrid.in(chunkAt(x, y))) {
    const o = w.ozdoby.get(id)!
    if (plotAt(Math.floor(o.x), Math.floor(o.y)) === plot) here++
  }
  if (here >= PLOT_TRINKETS) refuse('Na tej działce nie zmieści się już nawet krasnal')
  const limit = trinketLimit(p.level, maBilet(g, p.id))
  if ((w.trinkets.get(p.id)?.size ?? 0) >= limit) refuse(msg('Masz już {n} drobiazgów. Więcej z wyższym poziomem.', {n: limit}))
  // Ubrana przed kasą: za odrzucony napis nikt nie płaci
  const o: Ozdoba = {id: 0, type: type.id, x, y, turn, owner: p.id}
  dress(o, type, a)
  g.charge(p, type.price, 'budowa')
  o.id = w.newId()
  w.addOzdoba(o)
  show(g, [o])
  // Baner jest już zapłacony, więc stawia się go za darmo; bez tego jeden baner uczyłby w kółko
  if (type.price) g.experience(p, 1 + type.price / 200, 'budowa')
  return o
}

/** Cały płot za jednym razem: układa go serwer, więc podgląd nie przemyci niczego, czego nie wolno postawić po sztuce */
function postawCiag(g: Game, p: Player, a: Extract<Action, {t: 'postaw-ciag'}>): void {
  const w = g.world
  const type = OZDOBY.get(text(a.type)) ?? refuse('Nie ma takiej rzeczy')
  if (!naCiag(type) || !isKsztalt(a.ksztalt)) refuse('Nie ma takiej rzeczy')
  needLevel(p, type)
  needRozdzial(p, type)
  const od = {x: eighth(a.x1), y: eighth(a.y1)}
  const kres = {x: eighth(a.x2), y: eighth(a.y2)}
  for (const k of [od, kres]) {
    if (!inWorld(Math.floor(k.x), Math.floor(k.y))) refuse('Tam kończy się świat')
    nearEnough(p, k.x, k.y)
  }
  const wOkolicy = (x: number, y: number, r: number): Ozdoba[] => Array.from(w.ozdobaGrid.near(x, y, r), id => w.ozdoby.get(id)!)
  const ciag = ulozCiag(w, p, type, a.ksztalt, od, kres, wOkolicy) ?? refuse('Przeciągnij trochę dalej')
  const {kawalki, cena} = ciag
  if (!kawalki.length) refuse(ciag.powod ?? 'Tu już stoi płot')
  if (kawalki.length > CIAG_MAX) refuse(msg('Za długi płot naraz. Najwyżej {n} kawałków.', {n: CIAG_MAX}))
  for (const k of kawalki) nearEnough(p, k.x, k.y)
  if (ciag.ciasno) refuse('Na tej działce nie zmieści się już nawet krasnal')
  const wolne = trinketLimit(p.level, maBilet(g, p.id)) - (w.trinkets.get(p.id)?.size ?? 0)
  if (kawalki.length > wolne)
    refuse(
      msg('Ten płot to {n} {n|kawałek|kawałki|kawałków}, a masz miejsce na {ile}. Więcej z wyższym poziomem.', {
        n: kawalki.length,
        ile: Math.max(0, wolne)
      })
    )
  if (cena > amount(a.cena, 1e6)) refuse('Coś się tu przed chwilą zmieniło. Spójrz na cenę jeszcze raz.')
  g.charge(p, cena, 'budowa')
  const nowe = kawalki.map(k => {
    const o: Ozdoba = {id: w.newId(), type: k.type, x: k.x, y: k.y, turn: k.turn, owner: p.id}
    dress(o, ozdobaType(k.type), {color: a.color})
    w.addOzdoba(o)
    return o
  })
  show(g, nowe)
  // Jedna robota to jedna nagroda, inaczej długi płot uczyłby więcej niż most
  g.experience(p, 1 + cena / 200, 'budowa')
}

/** Zmiana wyglądu; `image` podaje tylko serwer, po zapłaceniu za grafikę */
export function changeOzdoba(g: Game, o: Ozdoba, z: Zmiana & {image?: string | null}): void {
  dress(o, ozdobaType(o.type), z)
  if (z.image === null) delete o.image
  else if (z.image) o.image = z.image
  show(g, [o])
}

/** Zdejmuje rzecz ze świata. Połowa ceny wraca do tego, kto ją postawił, także gdy zrobił to za niego budowlaniec. */
export function dropOzdoba(g: Game, o: Ozdoba): void {
  g.world.removeOzdoba(o)
  g.out.chunk(chunkAt(o.x, o.y), 'bez-ozdoby', o.id)
  const owner = g.world.players.get(o.owner)
  // Baner wraca do magazynu, a zdjąć go mógł też gospodarz działki albo budowa, gdy właściciel był daleko
  if (ozdobaType(o.type).image) g.out.player(o.owner, 'banery')
  if (owner) g.earn(owner, ozdobaType(o.type).price * REFUND, 'budowa')
}

function take(g: Game, p: Player, id: number): void {
  const o = g.world.ozdoby.get(id) ?? refuse('Tego już tu nie ma')
  // Na własnej ziemi wolno posprzątać też po kimś, kto miał ją wcześniej
  if (!mayTake(g.world, p.id, o, ozdobaType(o.type))) refuse('To nie twoje')
  nearEnough(p, o.x, o.y)
  dropOzdoba(g, o)
}

function zabierzCiag(g: Game, p: Player, ids: unknown): void {
  if (!Array.isArray(ids) || ids.length > CIAG_MAX) return refuse('Złe pole')
  const ploty = [...new Set(ids)].map(id => g.world.ozdoby.get(int(id))).filter(o => o !== undefined)
  // Najpierw całość do sprawdzenia, żeby odmowa w połowie nie zostawiła połowy płotu
  for (const o of ploty) {
    if (!mayTake(g.world, p.id, o, ozdobaType(o.type))) refuse('To nie twoje')
    nearEnough(p, o.x, o.y)
  }
  if (!ploty.length) refuse('Tego już tu nie ma')
  for (const o of ploty) dropOzdoba(g, o)
}

/** Ustawia naraz wszystkie własne lampki wokół tej jednej: sceną albo tym samym kolorem */
function mood(g: Game, p: Player, id: number, a: Zmiana & {scene?: unknown}): void {
  const middle = own(g, p, id)
  const lit = [...around(g, middle.x, middle.y, SCENE_REACH)].filter(o => o.owner === p.id && ozdobaType(o.type).light)
  const scene = isScena(a.scene) ? SCENY[a.scene] : null
  for (const [i, o] of lit.toSorted((a, b) => a.id - b.id).entries())
    dress(
      o,
      ozdobaType(o.type),
      scene
        ? {color: scene.colors[i % scene.colors.length], effect: scene.effect, off: false}
        : {color: a.color, effect: a.effect, off: a.off}
    )
  show(g, lit)
}

/**
 * Sprząta drobiazgi z pól, na których właśnie coś się zmieniło: stanął dom, przeszedł tor albo jezdnia,
 * a kinkiet został bez ściany. Właściciele dostają połowę ceny.
 */
export function sweepOzdoby(g: Game, tiles: Iterable<Point>): void {
  const w = g.world
  const asked = new Set<number>()
  const chunks = new Set<number>()
  for (const {x, y} of tiles) {
    asked.add(tileKey(x, y))
    chunks.add(chunkAt(x, y))
  }
  for (const key of chunks) {
    for (const id of w.ozdobaGrid.in(key)) {
      const o = w.ozdoby.get(id)!
      const [x, y] = [Math.floor(o.x), Math.floor(o.y)]
      if (!asked.has(tileKey(x, y))) continue
      const type = ozdobaType(o.type)
      const jezdzi = w.rail(x, y) | w.tram(x, y) | w.road(x, y)
      // Brama zostaje po rozebranym torze, bo nikomu nie przeszkadza, ale zakręt albo rozjazd pod nią już ją zabiera
      const bad = type.nad
        ? (jezdzi ? krzywaBrama(w, type, o.x, o.y, o.turn) : w.blocked(x, y)) || w.stationAt.has(tileKey(x, y))
        : type.mount
          ? !wallOn(w, x, y)
          : w.rail(x, y) !== 0 ||
            w.przody.sciana(o.x, o.y) ||
            (w.road(x, y)
              ? onLane(w, o.x, o.y) || onTram(w, o.x, o.y) || w.stationAt.has(tileKey(x, y))
              : w.blocked(x, y) || w.tram(x, y) !== 0 || onLane(w, o.x, o.y)) ||
            (isWater(w.kind(x, y)) && !w.bridge(x, y))
      if (bad) dropOzdoba(g, o)
    }
  }
}

/** Kto kupuje ziemię, dostaje ją z krasnalami. Zapłacona grafika zostaje przy tym, kto za nią zapłacił. */
export function giveOzdoby(g: Game, plots: readonly number[], to: number): void {
  const w = g.world
  const sold = new Set(plots)
  const changed: Ozdoba[] = []
  for (const key of new Set(plots.map(w.chunkOfPlot))) {
    for (const id of w.ozdobaGrid.in(key)) {
      const o = w.ozdoby.get(id)!
      if (o.owner === to || ozdobaType(o.type).image || !sold.has(plotAt(Math.floor(o.x), Math.floor(o.y)))) continue
      w.giveOzdoba(o, to)
      changed.push(o)
    }
  }
  if (changed.length) show(g, changed)
}

export const doOzdoby: Doer = (g, p, a) => {
  switch (a.t) {
    case 'postaw': {
      const what = {...a, type: text(a.type), x: eighth(a.x), y: eighth(a.y), turn: int(a.turn)}
      const baner = OZDOBY.get(what.type)?.image ? toHang(g, p, a.baner, what.type) : null
      if (typeof baner === 'string') return refuse(baner)
      const o = placeOzdoba(g, p, what)
      if (baner) hang(g, baner, o)
      return {ok: true, id: o.id}
    }
    case 'postaw-ciag':
      postawCiag(g, p, a)
      return {ok: true}
    case 'zmien-ozdobe':
      changeOzdoba(g, own(g, p, int(a.id)), {color: a.color, text: a.text, effect: a.effect, off: a.off})
      return {ok: true}
    case 'zmien-ozdoby':
      mood(g, p, int(a.id), a)
      return {ok: true}
    case 'zabierz-ozdobe':
      take(g, p, int(a.id))
      return {ok: true}
    case 'zabierz-ciag':
      zabierzCiag(g, p, a.ids)
      return {ok: true}
    default:
      return undefined
  }
}
