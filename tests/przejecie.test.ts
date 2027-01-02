import {describe, expect, it} from 'vitest'
import {kolejNa, wartoscKolei} from '../src/server/do/przejecie.ts'
import {landOf} from '../src/server/do/ziemia.ts'
import {Store} from '../src/server/store.ts'
import type {Player, Station} from '../src/server/types.ts'
import {BRIDGES} from '../src/shared/catalog/mosty.ts'
import {WIADUKT_LIST} from '../src/shared/catalog/wiadukty.ts'
import {type Dir, DX, DY, type Point} from '../src/shared/geo.ts'
import {say} from '../src/shared/i18n/tlumacz.ts'
import {polaPrzystanku} from '../src/shared/przystanki.ts'
import {tileCost} from '../src/shared/rail.ts'
import {SIGNAL_COST} from '../src/shared/semafory.ts'
import {polaWiaduktu} from '../src/shared/wiadukty.ts'
import {isBuildable, Terrain} from '../src/shared/worldgen.ts'
import {DEED_MS, landPrice, plotAt, plotCorner, priceOf, RENEW_MS} from '../src/shared/ziemia.ts'
import {TestGame} from './pomoc.ts'

/** Płaska łąka, która zaczyna się równo z działką */
function laka(g: TestGame, w: number, h: number): Point {
  const home = g.world.towns.get(g.world.spawnTown!)!
  const ok = (x: number, y: number): boolean =>
    g.world.kind(x, y) === Terrain.GRASS &&
    isBuildable(g.world.kind(x, y)) &&
    !g.world.stok(x, y) &&
    !g.world.blocked(x, y) &&
    !g.world.road(x, y)
  for (let r = 4; r < 160; r++)
    for (let i = 0; i < 32; i++) {
      const {x, y} = plotCorner(
        plotAt(Math.round(home.x + Math.cos((i / 32) * 6.283) * r * 5), Math.round(home.y + Math.sin((i / 32) * 6.283) * r * 5))
      )
      let good = true
      for (let dx = 0; dx < w && good; dx++) for (let dy = 0; dy < h && good; dy++) good = ok(x + dx, y + dy)
      if (good) return {x, y}
    }
  throw new Error('Nigdzie nie ma tak dużej łąki')
}

interface Plac {
  g: TestGame
  /** Właściciel linii, który przestał grać */
  stary: Player
  nowy: Player
  x: number
  y: number
}

const odcinek = (x: number, y: number, d: Dir, n: number): [number, number][] =>
  Array.from({length: n}, (_, i) => [x + DX[d] * i, y + DY[d] * i])

/** Linia z zachodu na wschód przez pięć działek, drugim rzędem pól każdej z nich */
function plac(): Plac {
  const g = new TestGame(new Store(':memory:'))
  const [stary, nowy] = ['stary', 'nowy'].map(imie => Object.assign(g.join(imie), {level: 30, money: 1e6, goal: 999})) as [Player, Player]
  for (const t of g.world.trains.values()) g.do(t.owner === stary.id ? stary : nowy, {t: 'sprzedaj-pociag', train: t.id})
  const {x, y} = laka(g, 20, 12)
  g.put(stary, x + 10, y + 6)
  g.put(nowy, x + 10, y + 6)
  g.do(stary, {t: 'tor', layer: 'rail', path: odcinek(x, y + 5, 2, 20)})
  return {g, stary, nowy, x, y}
}

const wygas = (g: TestGame): void => {
  g.now += DEED_MS + 1000
  g.run(1)
}
const kup = (g: TestGame, p: Player, plot: number): number => {
  const price = priceOf(g.world, plot)!
  g.do(p, {t: 'kup-dzialke', plot, price})
  return price
}
const stacja = ({g, stary}: Plac, x: number, y: number): Station =>
  g.world.stations.get(g.do(stary, {t: 'stacja', layer: 'rail', x, y}).id!)!

describe('kolej na wygasłej działce', () => {
  it('przechodzi na kupca razem z ziemią, a na sąsiednich działkach zostaje, czyja była', () => {
    const q = plac()
    const {g, stary, nowy, x, y} = q
    g.do(stary, {t: 'semafor', x: x + 9, y: y + 5, dir: 2})
    const plot = plotAt(x + 9, y + 5)
    const goly = landPrice(g.world.gen, plot)
    wygas(g)
    expect(g.world.parcel(plot)).toMatchObject({owner: stary.id, price: goly + 4 * tileCost(Terrain.GRASS, 'rail') + SIGNAL_COST})
    expect(g.refusal(nowy, {t: 'zburz-tor', layer: 'rail', tiles: [[x + 9, y + 5]]})).toMatch(/akt tej działki wygasł/)

    const przed = stary.money
    g.sent.length = 0
    const price = kup(g, nowy, plot)
    expect(stary.money).toBe(przed + price)
    for (let i = 0; i < 20; i++) expect(g.world.trackOwner(x + i, y + 5)).toBe(i >= 8 && i < 12 ? nowy.id : stary.id)
    expect([...g.world.signals.values()].map(s => s.owner)).toEqual([nowy.id])
    expect(g.events('semafor').map(([, s]) => s.owner)).toEqual([nowy.id])
    const dymki = g.events('dymek').map(([, d]) => say(d.text))
    expect(dymki.some(t => /przechodzą na ciebie/.test(t))).toBe(true)
    expect(dymki.some(t => /razem z torami i przystankami/.test(t))).toBe(true)

    g.do(nowy, {t: 'zburz-tor', layer: 'rail', tiles: [[x + 9, y + 5]]})
    expect(g.world.rail(x + 9, y + 5)).toBe(0)
  })

  it('pozwala przeciąć dawną linię zaraz po kupnie', () => {
    const {g, nowy, x, y} = plac()
    wygas(g)
    const wPoprzek = {t: 'tor', layer: 'rail', path: odcinek(x + 9, y + 1, 4, 10)} as const
    expect(g.refusal(nowy, {...wPoprzek, path: [...wPoprzek.path]})).toMatch(/Kup ją, a tor przejdzie na ciebie/)
    kup(g, nowy, plotAt(x + 9, y + 5))
    g.do(nowy, {...wPoprzek, path: [...wPoprzek.path]})
    expect(g.world.rail(x + 9, y + 8)).not.toBe(0)
  })

  it('sprzedana przed terminem nie oddaje torów', () => {
    const {g, stary, nowy, x, y} = plac()
    const plot = plotAt(x + 9, y + 5)
    g.do(stary, {t: 'wystaw', plot, price: 500})
    kup(g, nowy, plot)
    expect(g.world.parcel(plot)!.owner).toBe(nowy.id)
    expect(g.world.trackOwner(x + 9, y + 5)).toBe(stary.id)
    expect(g.refusal(nowy, {t: 'zburz-tor', layer: 'rail', tiles: [[x + 9, y + 5]]})).toMatch(/cudzy tor/)
  })

  it('tor trzeciej osoby zostaje przy niej i nie podnosi ceny', () => {
    const {g, stary, nowy, x, y} = plac()
    const gosc = g.join('gosc')
    const plot = plotAt(x + 9, y + 5)
    g.world.setTrackOwner(x + 9, y + 5, gosc.id)
    wygas(g)
    expect(g.world.parcel(plot)!.price).toBe(landPrice(g.world.gen, plot) + 3 * tileCost(Terrain.GRASS, 'rail'))
    kup(g, nowy, plot)
    expect([8, 9, 10, 11].map(i => g.world.trackOwner(x + i, y + 5))).toEqual([nowy.id, gosc.id, nowy.id, nowy.id])
    expect(stary.id).not.toBe(gosc.id)
  })

  it('przystanek idzie z działką, na której ma środek, i tak samo po wczytaniu świata', () => {
    const q = plac()
    const {g, stary, nowy, x, y} = q
    const s = stacja(q, x + 9, y + 5)
    const glowna = plotAt(s.x, s.y)
    wygas(g)
    expect(g.refusal(nowy, {t: 'zburz-stacje', id: s.id})).toMatch(/Kup ziemię pod nim/)
    for (const plot of new Set(polaPrzystanku(s).map(p => plotAt(p.x, p.y)))) if (plot !== glowna) kup(g, nowy, plot)
    expect(s.owner).toBe(stary.id)
    kup(g, nowy, glowna)
    expect(s.owner).toBe(nowy.id)
    expect([stary, nowy].map(p => g.world.stops.get(p.id)?.has(s.id) ?? false)).toEqual([false, true])
    // Licznik do limitu przystanków zmienia się od razu, a nie dopiero po wejściu do gry od nowa
    g.run(1)
    expect(g.game.meOf(nowy).przystanki).toBe(1)
    expect(g.events('ja').some(([, zmiana]) => zmiana.przystanki === 1)).toBe(true)
    g.world.save()
    expect(g.world.store.all<Station>('stacja').find(one => one.id === s.id)!.owner).toBe(nowy.id)
  })

  it('na kupnie i rozbiórce nie da się zarobić', () => {
    const q = plac()
    const {g, nowy, x, y} = q
    const s = stacja(q, x + 9, y + 5)
    wygas(g)
    const przed = nowy.money
    for (let i = 0; i < 20; i += 4) kup(g, nowy, plotAt(x + i, y + 5))
    for (const plot of new Set(polaPrzystanku(s).map(p => plotAt(p.x, p.y))))
      if (g.world.parcel(plot)?.owner !== nowy.id) kup(g, nowy, plot)
    g.do(nowy, {t: 'zburz-stacje', id: s.id})
    g.do(nowy, {t: 'zburz-tor', layer: 'rail', tiles: odcinek(x, y + 5, 2, 20)})
    expect(nowy.money).toBeLessThan(przed)
  })

  it('cena nadąża za tym, co właściciel dobudował po terminie', () => {
    const q = plac()
    const {g, nowy, x, y} = q
    wygas(g)
    const plot = plotAt(x + 9, y + 5)
    const stara = priceOf(g.world, plot)!
    const s = stacja(q, x + 9, y + 5)
    expect(plotAt(s.x, s.y)).toBe(plot)
    expect(g.refusal(nowy, {t: 'kup-dzialke', plot, price: stara})).toMatch(/Cena wzrosła/)
    expect(priceOf(g.world, plot)!).toBeGreaterThan(stara)
    kup(g, nowy, plot)
    expect(s.owner).toBe(nowy.id)
  })

  it('pociąg zostaje przy swoim właścicielu', () => {
    const q = plac()
    const {g, stary, nowy, x, y} = q
    const s = stacja(q, x + 9, y + 5)
    const t = g.world.trains.get(g.do(stary, {t: 'kup-pociag', vehicle: 'drezyna', station: s.id}).id!)!
    wygas(g)
    for (let i = 0; i < 20; i += 4) kup(g, nowy, plotAt(x + i, y + 5))
    expect(t.owner).toBe(stary.id)
    expect(s.owner).toBe(nowy.id)
  })

  it('most i wiadukt idą w całości z działką pod pierwszym końcem, razem z torem na nich', () => {
    const {g, stary, x, y} = plac()
    const w = g.world
    const akt = (px: number): number => {
      const plot = plotAt(px, y + 9)
      w.setParcel({id: plot, owner: stary.id, until: g.now + DEED_MS, price: null})
      return plot
    }
    const [a, b] = [akt(x), akt(x + 8)]
    const [type] = BRIDGES.keys()
    // Brzegi na pierwszej i trzeciej działce, a środkowa to woda, której nikt nie ma
    const most = {id: w.newId(), type: type!, owner: stary.id, x: x + 4, y: y + 9, dir: 2 as Dir, n: 4}
    w.addBridge(most)
    for (let i = 3; i < 8; i++) w.link('rail', x + i, y + 9, 2)
    for (let i = 3; i < 9; i++) w.setTrackOwner(x + i, y + 9, stary.id)
    const k = kolejNa(w, a, stary.id)
    expect(k.mosty).toEqual([most])
    expect(k.tory.map(q => q.x - x).sort((p, q) => p - q)).toEqual([3, 4, 5, 6, 7])
    expect(kolejNa(w, b, stary.id).mosty).toEqual([])

    const wiadukt = {id: w.newId(), type: WIADUKT_LIST[0]!.id, layer: null, x, y: y + 10, dir: 2 as Dir, n: 12, owner: stary.id}
    w.addWiadukt(wiadukt)
    expect(polaWiaduktu(wiadukt).some(q => plotAt(q.x, q.y) === b)).toBe(true)
    expect(kolejNa(w, a, stary.id).wiadukty).toEqual([wiadukt])
    expect(kolejNa(w, b, stary.id).wiadukty).toEqual([])
    expect(wartoscKolei(w, kolejNa(w, a, stary.id))).toBeGreaterThan(wartoscKolei(w, k))

    w.setParcel({...w.parcel(a)!, until: g.now})
    g.run(1)
    const nowy = [...w.players.values()].find(p => p.name === 'nowy')!
    kup(g, nowy, a)
    expect([most.owner, wiadukt.owner, w.trackOwner(x + 5, y + 9)]).toEqual([nowy.id, nowy.id, nowy.id])
    expect(w.trackOwner(x + 8, y + 9)).toBe(stary.id)
  })
})

describe('przedłużanie wszystkich aktów naraz', () => {
  it('gracz widzi, ile aktów się kończy i za ile, a płaci najwyżej tyle, ile widział', () => {
    const {g, stary, x, y} = plac()
    const moje = (): {n: number; cena: number} => landOf(g.game, stary).konczace
    expect(moje()).toEqual({n: 0, cena: 0})
    g.now += DEED_MS - RENEW_MS + 60_000
    g.run(0.1)
    const {n, cena} = moje()
    expect(n).toBe(g.world.land.get(stary.id)!.size)
    expect(cena).toBeGreaterThan(0)
    expect(g.refusal(stary, {t: 'przedluz', plot: null, price: cena - 1})).toMatch(/Cena wzrosła/)
    const money = stary.money
    g.do(stary, {t: 'przedluz', plot: null, price: cena})
    expect(stary.money).toBe(money - cena)
    expect(moje()).toEqual({n: 0, cena: 0})
    expect(g.world.parcel(plotAt(x, y + 5))!.until).toBeGreaterThan(g.now + DEED_MS)
  })
})
