import {beforeEach, describe, expect, it} from 'vitest'
import {stationOf} from '../src/server/sim/passengers.ts'
import type {Player, Station, Train} from '../src/server/types.ts'
import {chunkAt, distance, type Dir, tileKey, tileOf} from '../src/shared/geo.ts'
import type {Tryb} from '../src/shared/kursy.ts'
import type {Podroz, Przejazd} from '../src/shared/podroz.ts'
import {Terrain} from '../src/shared/worldgen.ts'
import {linia, statek, zapytaj, zatrudnij} from './promy-pomoc.ts'
import {TestGame} from './pomoc.ts'

// Droga do pineski: czym, skąd i dokąd jechać, kiedy lepiej iść i co się dzieje, gdy linia zniknie w połowie drogi

const O = {x: 100, y: 80}
const [DLUGO, SZEROKO] = [330, 200]
let g: TestGame
let p: Player
let obcy: Player

beforeEach(() => {
  g = new TestGame()
  const w = g.world
  w.kind = () => Terrain.GRASS
  w.blocked = (x, y) => w.occupied.has(tileKey(x, y))
  // Szosy z generatora byłyby tu mostami przez każdą wodę
  w.road = () => 0
  p = g.join('ala')
  obcy = g.join('olek')
  for (const one of [p, obcy]) Object.assign(one, {level: 40, money: 1e9})
  odkryj(p)
})

/** Cała łąka jest już na mapie gracza i nie ma na niej wsi z generatora */
function odkryj(kto: Player): void {
  const {explored} = g.game.sessions.get(kto.id)!
  for (let x = O.x - 40; x < O.x + DLUGO; x += 16)
    for (let y = O.y - 40; y < O.y + SZEROKO; y += 16) {
      explored.add(chunkAt(x, y))
      g.world.kawalek(x, y)
    }
  for (const key of [...g.world.occupied.keys()]) {
    const {x, y} = tileOf(key)
    if (x > O.x - 40 && y > O.y - 40) g.world.occupied.delete(key)
  }
}

function tor(kto: Player, x: number, y: number, ile: number, d: Dir): void {
  const tiles = [{x, y}]
  for (let i = 0; i < ile; i++) {
    const {x: tx, y: ty} = tiles.at(-1)!
    g.world.link('rail', tx, ty, d)
    tiles.push(d === 2 ? {x: tx + 1, y: ty} : {x: tx, y: ty + 1})
  }
  for (const q of tiles) g.world.setTrackOwner(q.x, q.y, kto.id)
  g.game.network.joined('rail', tiles)
}

function stacja(kto: Player, x: number, y: number): Station {
  const [px, py] = [p.x, p.y]
  g.put(kto, x, y - 2)
  const s = g.world.stations.get(g.do(kto, {t: 'stacja', layer: 'rail', x, y}).id!)!
  if (kto === p) Object.assign(p, {x: px, y: py})
  return s
}

function pociag(kto: Player, stops: Station[], tryb: Tryb = 'petla', vehicle = 'sa105'): Train {
  g.put(kto, stops[0]!.x, stops[0]!.y)
  const t = g.world.trains.get(g.do(kto, {t: 'kup-pociag', vehicle, station: stops[0]!.id}).id!)!
  g.do(kto, {t: 'zatrudnij', train: t.id, stops: stops.map(s => s.id), tryb})
  return t
}

/** Zaraz stanie na tym przystanku, więc kto czeka obok, ten zdąży wsiąść */
const przyjedzie = (t: Train, s: Station): void => {
  // Po jednym obiegu rozkład zna już prawdziwe czasy
  g.run(90)
  const blisko = (): boolean => t.stops[t.next] === s.id && distance(g.game.trainSpot(t).x, 0, s.x, 0) < 40
  expect(g.run(300, () => t.status === 'jazda' && blisko())).toBe(true)
}

const droga = (x: number, y: number, unikaj = false): Podroz => zapytaj(g, () => g.do(p, {t: 'podroz', x, y, unikaj})).podroz!
const jazdy = (d: Podroz): Przejazd[] => d.kroki.filter(k => k.t === 'jazda')

/** Pyta co kilka sekund, aż droga będzie prowadzić tyloma pojazdami: gdy kurs właśnie uciekł, bywa, że pieszo jest szybciej */
function zJazda(ile: number, x: number, y: number): Podroz {
  for (let i = 0; i < 40; i++) {
    const d = droga(x, y)
    if (jazdy(d).length === ile) return d
    g.run(3)
  }
  throw new Error(`Przez dwie minuty nie było drogi z tyloma jazdami: ${ile}`)
}

/** Robi po kolei to, co każe plan, i mówi, po ilu sekundach gracz jest na miejscu */
function przejedz(x: number, y: number): number {
  const od = g.now
  for (let i = 0; i < 40; i++) {
    const d = droga(x, y)
    const [krok, dalej] = d.kroki
    if (!krok) return (g.now - od) / 1000
    if (krok.t === 'pieszo') {
      g.run(krok.s)
      Object.assign(p, {x: krok.x, y: krok.y})
      g.game.carry(p, p.x, p.y)
      if (!dalej) return (g.now - od) / 1000
      continue
    }
    const t = g.world.trains.get(krok.pojazd)!
    if (p.riding === null) {
      const z = g.world.stations.get(krok.z.id)!
      expect(g.run(400, () => t.status === 'stacja' && stationOf(g.game, t) === z)).toBe(true)
      g.do(p, {t: 'wsiadz', train: t.id})
    }
    g.do(p, {t: 'wysiade', station: krok.na.id})
    expect(g.run(600, () => p.riding === null)).toBe(true)
    expect(distance(p.x, p.y, krok.na.x, krok.na.y)).toBeLessThan(3)
  }
  throw new Error('Kręci się w kółko')
}

describe('droga do pineski', () => {
  it('blisko idzie się pieszo, choćby pociąg stał obok', () => {
    tor(p, O.x, O.y, 250, 2)
    pociag(p, [stacja(p, O.x + 5, O.y), stacja(p, O.x + 240, O.y)])
    g.put(p, O.x + 5, O.y + 6)
    const d = droga(O.x + 35, O.y + 12)
    expect(d.kroki.map(k => k.t)).toEqual(['pieszo'])
    expect(d.pieszo).toBe(d.s)
    expect(d.kroki[0]).toMatchObject({x: O.x + 35.5, y: O.y + 12.5})
    expect(d.cena).toBe(0)
  })

  it('daleko jedzie się własnym pociągiem za darmo, a plan mówi skąd, dokąd i ile to potrwa', () => {
    tor(p, O.x, O.y, 250, 2)
    const [a, b] = [stacja(p, O.x + 5, O.y), stacja(p, O.x + 240, O.y)]
    const t = pociag(p, [a, b])
    g.put(p, O.x + 10, O.y + 8)
    przyjedzie(t, a)
    const d = zJazda(1, O.x + 245, O.y + 10)
    expect(d.kroki.map(k => k.t)).toEqual(['pieszo', 'jazda', 'pieszo'])
    const [jazda] = jazdy(d)
    expect(jazda).toMatchObject({pojazd: t.id, layer: 'rail', postoj: 1})
    expect([jazda!.z.id, jazda!.na.id]).toEqual([a.id, b.id])
    expect(jazda!.cena).toBeUndefined()
    expect(d.s).toBeLessThan(d.pieszo!)
    expect(Math.abs(d.kroki.reduce((sum, k) => sum + k.s + (k.t === 'jazda' ? k.czeka : 0), 0) - d.s)).toBeLessThan(5)
  })

  it('przesiada się między liniami, a przejazd trwa mniej więcej tyle, ile obiecał plan', () => {
    tor(p, O.x, O.y, 280, 2)
    tor(p, O.x + 284, O.y + 6, 180, 4)
    const [a, b] = [stacja(p, O.x + 5, O.y), stacja(p, O.x + 276, O.y)]
    const [c, d] = [stacja(p, O.x + 284, O.y + 10), stacja(p, O.x + 284, O.y + 180)]
    const [jeden, dwa] = [pociag(p, [a, b]), pociag(p, [c, d])]
    g.put(p, O.x + 5, O.y + 5)
    // Niech rozkład zdąży się nauczyć prawdziwych czasów
    g.run(100)
    const cel = [O.x + 288, O.y + 186] as const
    const plan = zJazda(2, ...cel)
    expect(jazdy(plan).map(k => k.pojazd)).toEqual([jeden.id, dwa.id])
    expect(jazdy(plan).map(k => [k.z.id, k.na.id])).toEqual([
      [a.id, b.id],
      [c.id, d.id]
    ])
    expect(plan.s).toBeLessThan(plan.pieszo!)
    const naprawde = przejedz(...cel)
    expect(naprawde).toBeLessThan(plan.s * 1.35 + 15)
    expect(naprawde).toBeGreaterThan(plan.s * 0.65 - 15)
  })

  it('na wahadle czeka na kurs w swoją stronę, a nie objeżdża całej linii', () => {
    tor(p, O.x, O.y, 285, 2)
    const [a, b, c] = [stacja(p, O.x + 5, O.y), stacja(p, O.x + 255, O.y), stacja(p, O.x + 280, O.y)]
    const t = pociag(p, [a, b, c], 'wahadlo')
    g.put(p, O.x + 255, O.y + 5)
    g.run(90)
    // Jedzie z b do c, więc żeby trafić do a, trzeba poczekać, aż zawróci
    expect(g.run(200, () => t.status === 'jazda' && t.stops[t.next] === c.id)).toBe(true)
    const plan = droga(O.x + 2, O.y + 4)
    const [tam] = jazdy(plan)
    expect(tam).toMatchObject({kierunek: a.id, postoj: 1})
    expect([tam!.z.id, tam!.na.id]).toEqual([b.id, a.id])
    expect(tam!.czeka).toBeGreaterThan(5)
    // A do c zdąży tym samym pociągiem dopiero po powrocie z a
    const [nazad] = jazdy(droga(O.x + 280, O.y + 4))
    if (nazad) expect(nazad).toMatchObject({kierunek: c.id, na: {id: c.id}})
  })

  it('cudzy pociąg kosztuje, a kto unika opłat, idzie pieszo i wie, ile by zapłacił', () => {
    tor(obcy, O.x, O.y, 250, 2)
    const a = stacja(obcy, O.x + 5, O.y)
    const t = pociag(obcy, [a, stacja(obcy, O.x + 240, O.y)])
    g.put(p, O.x + 5, O.y + 6)
    przyjedzie(t, a)
    const cel = [O.x + 243, O.y + 8] as const
    const platna = droga(...cel)
    expect(jazdy(platna).map(k => k.pojazd)).toEqual([t.id])
    // 235 pól po 5 groszy
    expect(platna.cena).toBeGreaterThanOrEqual(11)
    expect(platna.cena).toBeLessThanOrEqual(15)
    expect(platna.platna).toBeUndefined()
    const darmo = droga(...cel, true)
    expect(darmo.kroki.map(k => k.t)).toEqual(['pieszo'])
    expect(darmo.cena).toBe(0)
    expect(darmo.platna?.cena).toBe(platna.cena)
    expect(darmo.platna!.s).toBeLessThan(darmo.s)
  })

  it('z włączonym unikaniem jedzie swoim, choćby cudzy był szybszy', () => {
    tor(obcy, O.x, O.y, 250, 2)
    tor(p, O.x, O.y + 12, 250, 2)
    pociag(obcy, [stacja(obcy, O.x + 5, O.y), stacja(obcy, O.x + 240, O.y)], 'petla', 'sa133')
    const a = stacja(p, O.x + 5, O.y + 12)
    const swoj = pociag(p, [a, stacja(p, O.x + 240, O.y + 12)])
    g.put(p, O.x + 5, O.y + 6)
    przyjedzie(swoj, a)
    const d = droga(O.x + 243, O.y + 6, true)
    expect(jazdy(d).map(k => k.pojazd)).toEqual([swoj.id])
    expect(d.platna).toBeUndefined()
  })

  it('omija towarowe, puste i takie, których nikt nie prowadzi', () => {
    tor(p, O.x, O.y, 250, 2)
    const stops = [stacja(p, O.x + 5, O.y), stacja(p, O.x + 240, O.y)]
    const t = pociag(p, stops)
    g.put(p, O.x + 5, O.y + 6)
    przyjedzie(t, stops[0]!)
    const cel = [O.x + 243, O.y + 8] as const
    expect(jazdy(droga(...cel))).toHaveLength(1)
    g.do(p, {t: 'zwolnij', train: t.id})
    g.run(5)
    expect(droga(...cel).kroki.map(k => k.t)).toEqual(['pieszo'])
  })

  it('gdy linia zniknie w połowie drogi, następny plan jedzie czym innym', () => {
    tor(p, O.x, O.y, 250, 2)
    tor(p, O.x, O.y + 14, 250, 2)
    const a = stacja(p, O.x + 5, O.y + 14)
    const pierwszy = pociag(p, [stacja(p, O.x + 5, O.y), stacja(p, O.x + 240, O.y)])
    g.run(4)
    const drugi = pociag(p, [a, stacja(p, O.x + 240, O.y + 14)])
    g.put(p, O.x + 5, O.y + 3)
    g.run(80)
    const cel = [O.x + 243, O.y + 4] as const
    const [k] = jazdy(zJazda(1, ...cel))
    const inny = k!.pojazd === pierwszy.id ? drugi : pierwszy
    g.do(p, {t: 'zwolnij', train: k!.pojazd})
    g.run(5)
    expect(jazdy(zJazda(1, ...cel)).map(one => one.pojazd)).toEqual([inny.id])
  })

  it('kto już jedzie, dostaje dalszą drogę z tego pojazdu, a nie spacer z pędzącego pociągu', () => {
    tor(p, O.x, O.y, 260, 2)
    const [a, b, c] = [stacja(p, O.x + 5, O.y), stacja(p, O.x + 125, O.y), stacja(p, O.x + 250, O.y)]
    const t = pociag(p, [a, b, c])
    g.put(p, O.x + 5, O.y + 1)
    g.do(p, {t: 'wsiadz', train: t.id})
    expect(g.run(60, () => t.motion.v > 3 && p.x > O.x + 40)).toBe(true)
    const d = droga(O.x + 248, O.y + 6)
    expect(d.kroki[0]).toMatchObject({t: 'jazda', wsiadl: true, pojazd: t.id, na: {id: c.id}, postoj: 2, czeka: 0})
    expect(d.pieszo).toBeNull()
  })

  it('kto prowadzi sam, tego serwer nie prowadzi', () => {
    tor(p, O.x, O.y, 250, 2)
    const t = pociag(p, [stacja(p, O.x + 5, O.y), stacja(p, O.x + 240, O.y)])
    g.do(p, {t: 'zwolnij', train: t.id})
    g.do(p, {t: 'wsiadz', train: t.id})
    expect(droga(O.x + 243, O.y + 8)).toBeNull()
  })
})

describe('droga pieszo', () => {
  /** Ocean od tego pola w prawo aż po horyzont */
  const morze = (od: number, po = Infinity): void => {
    g.world.kind = g.world.gen.kind = x => (x >= od && x < po ? Terrain.OCEAN : Terrain.GRASS)
  }

  it('przez ocean pieszo się nie da, a bez statku nie ma żadnej drogi', () => {
    morze(O.x + 60, O.x + 100)
    g.put(p, O.x + 20, O.y + 20)
    // Wszystko wokół już odkryte, więc wiadomo, że nie da się obejść
    const {explored} = g.game.sessions.get(p.id)!
    for (let x = -14; x < 30; x++) for (let y = -14; y < 30; y++) explored.add(chunkAt(x * 32, y * 32))
    const d = droga(O.x + 140, O.y + 20)
    expect(d).toMatchObject({kroki: [], pieszo: null, cena: 0})
  })

  it('o nieodkrytym morzu nikt nie mówi: na mapie gracza jest tam zwykły ląd', () => {
    morze(O.x + 60, O.x + 100)
    const {explored} = g.game.sessions.get(p.id)!
    explored.clear()
    g.put(p, O.x + 20, O.y + 20)
    const d = droga(O.x + 140, O.y + 20)
    expect(d.kroki.map(k => k.t)).toEqual(['pieszo'])
  })

  it('rzekę obchodzi mostem, jeśli to się opłaca, a krótką przepływa', () => {
    const most = O.y + 60
    g.world.kind = (x, y) => (x >= O.x + 60 && x < O.x + 92 && y !== most ? Terrain.SEA : Terrain.GRASS)
    g.put(p, O.x + 40, O.y + 44)
    const [krok] = droga(O.x + 110, O.y + 44).kroki
    if (krok?.t !== 'pieszo') throw new Error('Miało być pieszo')
    // Najbliższa sucha droga jest przy polach y = 60, więc kreska tam zagląda
    const ys = krok.trasa.filter((_, i) => i % 2)
    expect(Math.max(...ys)).toBeGreaterThan(O.y + 55)
    expect(krok.pola).toBeGreaterThan(75)
  })
})

describe('droga przez wodę', () => {
  it('płynie promem z kapitanem i podaje numer statku', () => {
    const woda = new TestGame()
    const {p: armator, stacje} = linia(woda, 2)
    const s = statek(woda, armator, 'tramwaj-wodny', stacje[0]!)
    const id = zatrudnij(woda, armator, s, stacje)
    g = woda
    p = armator
    woda.run(20)
    const [a, b] = stacje as [Station, Station]
    // Przepłynąć wpław też się da, więc pływa się tu bardzo powoli
    const daleko = distance(a.x, a.y, b.x, b.y)
    g.put(p, a.x + (a.side === 2 ? 2 : a.side === 6 ? -2 : 0), a.y + (a.side === 4 ? 2 : a.side === 0 ? -2 : 0))
    const d = droga(b.x, b.y)
    const [rejs] = jazdy(d)
    if (daleko > 60) expect(rejs).toBeDefined()
    if (rejs) expect(rejs).toMatchObject({pojazd: id, statek: s.id, layer: 'woda', na: {id: b.id}})
  })
})