import {readFileSync, readdirSync} from 'node:fs'
import {afterEach, beforeEach, describe, expect, it} from 'vitest'
import {podaruj} from '../src/server/bilet.ts'
import {KLUCZE} from '../src/server/klucze.ts'
import {needBilet} from '../src/server/do/wejscie.ts'
import {otworz} from '../src/server/sim/budowy.ts'
import {own, fleetOf} from '../src/server/sim/auta.ts'
import {armadaOf, ownStatek} from '../src/server/sim/statki.ts'
import type {Auto, Building, Player, Station, Statek, Train} from '../src/server/types.ts'
import {naBilet, type Polka, Z_BILETEM} from '../src/shared/bilet.ts'
import {AUTO_LIST} from '../src/shared/catalog/auta.ts'
import {BUILDING_LIST, BUILDINGS, buildingType} from '../src/shared/catalog/buildings.ts'
import {NA_PRZYSTANI, STATEK_LIST, statkiIn} from '../src/shared/catalog/statki.ts'
import {jakoPojazd, VEHICLE_LIST, vehicle} from '../src/shared/catalog/vehicles.ts'
import {GOALS, type Stat} from '../src/shared/goals.ts'
import {say} from '../src/shared/i18n/tlumacz.ts'
import {trinketLimit} from '../src/shared/ozdoby.ts'
import type {Action} from '../src/shared/protocol.ts'
import {carsAt} from '../src/shared/jazda.ts'
import {plotAt, plotCorner} from '../src/shared/ziemia.ts'
import {layLine, raise, rozpocznij, TestGame} from './pomoc.ts'

const ODMOWA = /z biletem miesięcznym/
const LAMPA = 'latarnia'
const keys = KLUCZE as {stripe: string | null; stripeWebhook: string | null; resend: string | null; mail: string | null}
/** Serwer, na którym bilet da się kupić: jest kasa i jest na co się zalogować */
function otworzKase(open = true): void {
  const on = {stripe: 'sk_test_x', stripeWebhook: 'whsec_x', resend: 're_x', mail: 'a@b.pl'}
  Object.assign(keys, open ? on : {stripe: null, stripeWebhook: null, resend: null, mail: null})
}

let g: TestGame
let p: Player
beforeEach(() => {
  otworzKase()
  g = new TestGame()
  p = g.join('gracz')
  Object.assign(p, {level: 30, money: 1e9})
})
afterEach(() => otworzKase(false))

const daj = (who = p): void => podaruj(g.game, who.id, 'dar', 'dar-1', 1)
/** Odmowa albo pusty napis, gdy się udało */
const proba = (action: Action): string => {
  const r = g.game.act(p.id, action)
  return r.ok ? '' : say(r.error)
}
const pierwsza = (polka: Polka, fits: (id: string) => boolean = () => true): string => [...Z_BILETEM[polka]].find(fits)!

const spawn = (): {x: number; y: number} => g.world.towns.get(g.world.spawnTown!)!
function dom(type: string, owner: number | null = p.id): Building {
  const b: Building = {id: g.world.newId(), type, ...spot(buildingType(type).size), town: null, owner, stock: {}, staff: 1}
  g.world.addBuilding(b)
  g.put(p, b.x, b.y - 1)
  return b
}
function spot(size: number): {x: number; y: number} {
  const {x, y} = spawn()
  for (let r = 20; r < 200; r += 7) if (!g.world.blocked(x + r, y) && !g.world.occupied.has(x + r + size)) return {x: x + r, y}
  throw new Error('Nie ma gdzie')
}

describe('bez biletu serwer odmawia, a z biletem już nie', () => {
  /** Ta sama czynność trzy razy: bez biletu, z biletem i na serwerze bez kasy */
  function sprawdz(action: () => Action): void {
    expect(proba(action())).toMatch(ODMOWA)
    otworzKase(false)
    expect(proba(action())).not.toMatch(ODMOWA)
    otworzKase()
    expect(proba(action())).toMatch(ODMOWA)
    daj()
    expect(proba(action())).not.toMatch(ODMOWA)
  }

  it('budowa', () => {
    const {x, y} = spawn()
    sprawdz(() => ({t: 'budynek', type: pierwsza('budynek'), x: x + 12, y: y + 12}))
  })

  it('przebudowa w coś z listy', () => {
    const dokad = pierwsza('budynek', id => buildingType(id).size === 3 && !buildingType(id).plan)
    const from = BUILDING_LIST.find(b => b.size === 3 && !naBilet('budynek', b.id) && !b.plan && b.price)!
    const before = from.into
    ;(from as {into?: string[]}).into = [dokad]
    try {
      const b = dom(from.id)
      sprawdz(() => ({t: 'ulepsz-budynek', id: b.id, to: dokad}))
    } finally {
      ;(from as {into?: string[]}).into = before as string[]
    }
  })

  it('auto w salonie, także z oddaniem starego', () => {
    const type = pierwsza('auto', id => BUILDING_LIST.some(b => carsAt(b.id, 0).some(a => a.id === id)))
    const shop = BUILDING_LIST.find(b => carsAt(b.id, 0).some(a => a.id === type))!
    const b = dom(shop.id, null)
    sprawdz(() => ({t: 'kup-auto', shop: b.id, type, color: ''}))
  })

  it('statek w stoczni', () => {
    const type = pierwsza('statek', id => BUILDING_LIST.some(b => statkiIn(b.id).some(s => s.id === id)))
    const yard = BUILDING_LIST.find(b => statkiIn(b.id).some(s => s.id === type))!
    const b = dom(yard.id, null)
    sprawdz(() => ({t: 'kup-statek', shop: b.id, type, color: '', name: ''}))
  })

  it('pojazd w kasie przystanku', () => {
    layLine(g, p.id, g.world.spawnTown!, 200, 200, [])
    const s = [...g.world.stations.values()].find(one => one.owner === p.id)!
    g.put(p, s.x, s.y)
    sprawdz(() => ({t: 'kup-pociag', vehicle: pierwsza('pojazd'), station: s.id}))
  })

  it('statek na linii w kasie przystani', () => {
    const {x, y} = spawn()
    const s: Station = {
      id: g.world.newId(),
      name: 'Próba',
      layer: 'woda',
      x: x + 30,
      y,
      axis: 2,
      side: 0,
      level: 1,
      owner: p.id,
      town: null,
      waiting: {},
      cargo: {}
    }
    g.world.addStation(s)
    g.put(p, s.x, s.y)
    const type = pierwsza('statek', id => NA_PRZYSTANI.some(one => one.id === id))
    sprawdz(() => ({t: 'kup-statek', station: s.id, type, color: '', name: ''}))
    // Pod numerem z rozkładu nikt go nie kupi bokiem
    expect(proba({t: 'kup-pociag', vehicle: jakoPojazd(type), station: s.id})).toMatch(/Nie ma takiego pojazdu/)
  })

  it('wagon i drugi taki sam zespół', () => {
    const type = pierwsza('pojazd', id => vehicle(id).pull > 0 && vehicle(id).class !== 'lokomotywa')
    layLine(g, p.id, g.world.spawnTown!, 200, 200, [type])
    const t = [...g.world.trains.values()].find(one => one.owner === p.id) as Train
    sprawdz(() => {
      t.cars = [{type}]
      delete t.zamowienia
      return {t: 'kup-wagon', train: t.id, vehicle: type}
    })
  })

  it.each(['wagon', 'towarowy'] as const)('%s doczepiany do lokomotywy', klasa => {
    const type = pierwsza('pojazd', id => vehicle(id).class === klasa)
    layLine(g, p.id, g.world.spawnTown!, 200, 200, ['traktor'])
    const t = [...g.world.trains.values()].find(one => one.owner === p.id) as Train
    sprawdz(() => {
      t.cars = [{type: 'traktor'}]
      delete t.zamowienia
      return {t: 'kup-wagon', train: t.id, vehicle: type}
    })
  })

  it('każda rzecz z listy, na każdej półce', () => {
    const nazwy: Record<Polka, readonly {id: string; name: string}[]> = {
      budynek: BUILDING_LIST,
      pojazd: VEHICLE_LIST,
      auto: AUTO_LIST,
      statek: STATEK_LIST,
      most: []
    }
    let n = 0
    for (const [polka, rzeczy] of Object.entries(nazwy) as [Polka, {id: string; name: string}[]][])
      for (const r of rzeczy) {
        const pytaj = (): void => needBilet(g.game, p, polka, r)
        if (!naBilet(polka, r.id)) expect(pytaj, r.id).not.toThrow()
        else {
          expect(pytaj, r.id).toThrow()
          n++
        }
      }
    // Statki stoją i w stoczni, i w kasie przystani
    expect(n).toBeGreaterThanOrEqual(Object.values(Z_BILETEM).reduce((sum, ids) => sum + ids.size, 0))
  })
})

describe('co ktoś już ma, zostaje jego', () => {
  const duzy = (): string => pierwsza('budynek', id => buildingType(id).group === 'wiezowiec')

  it('budowa zaczęta z biletem kończy się i działa bez niego', () => {
    daj()
    const b = rozpocznij(g, p, duzy(), spawn())
    g.world.bilety.clear()
    expect(b.budowa).toBeDefined()
    otworz(g.game, b)
    expect(g.world.buildings.get(b.id)).toMatchObject({type: b.type, owner: p.id})
    expect(b.budowa).toBeUndefined()
    g.put(p, b.x, b.y - 1)
    expect(proba({t: 'zburz-budynek', id: b.id})).not.toMatch(ODMOWA)
  })

  it('auto i statek da się odholować, naprawić i sprzedać', () => {
    const {x, y} = spawn()
    const common = {owner: p.id, x, y, angle: 0, v: 0, fuel: 1, color: ''}
    const auto: Auto = {...common, id: g.world.newId(), type: pierwsza('auto'), plate: 'RO 1', driver: null, siren: false}
    g.world.addAuto(auto)
    own(fleetOf(g.game), auto)
    const statek: Statek = {...common, id: g.world.newId(), type: pierwsza('statek'), name: 'S', sail: 0, helm: null}
    g.world.addStatek(statek)
    ownStatek(armadaOf(g.game), statek)
    g.put(p, x, y)
    const actions: Action[] = [
      {t: 'laweta', auto: auto.id},
      {t: 'sprzedaj-auto', auto: auto.id},
      {t: 'napraw-statek', statek: statek.id, shop: 1},
      {t: 'sprzedaj-statek', statek: statek.id}
    ]
    for (const a of actions) expect(proba(a), a.t).not.toMatch(ODMOWA)
  })

  it('drobiazgów wolno mieć półtora raza więcej, a te ponad limit stoją dalej', () => {
    expect(trinketLimit(20, true)).toBe(trinketLimit(20) * 1.5)
    Object.assign(p, {level: 30, money: 1e9})
    const dzialka = raise(g, p, 'dom', spawn())
    const at = plotCorner(plotAt(dzialka.x, dzialka.y))
    for (let i = 0; i < trinketLimit(30); i++)
      g.world.addOzdoba({id: g.world.newId(), type: LAMPA, x: 400 + i, y: 400, turn: 0, owner: p.id})
    const postaw = (): string => {
      g.put(p, at.x + 1, at.y + 1)
      for (let i = 0; i < 16; i++) {
        const said = proba({t: 'postaw', type: LAMPA, x: at.x + (i % 4) + 0.5, y: at.y + Math.floor(i / 4) + 0.5, turn: 0})
        if (!said || /drobiazgów/.test(said)) return said
      }
      return 'nie ma gdzie'
    }
    expect(postaw()).toMatch(/drobiazgów/)
    daj()
    expect(postaw()).toBe('')
    const had = g.world.trinkets.get(p.id)!.size
    g.world.bilety.clear()
    g.run(1)
    expect(g.world.trinkets.get(p.id)!.size).toBe(had)
    expect(postaw()).toMatch(/drobiazgów/)
  })
})

describe('nic w grze nie wymaga rzeczy na bilet', () => {
  it('każdy cel da się zrobić czymś, co jest dla wszystkich', () => {
    const dlaWszystkich = BUILDING_LIST.filter(b => b.price !== null && !naBilet('budynek', b.id))
    const wolne = (group: string): number => dlaWszystkich.filter(b => b.group === group).length
    const czym: Partial<Record<Stat, () => number>> = {
      cuda: () => wolne('cud'),
      wiezowce: () => wolne('wiezowiec'),
      kurorty: () => wolne('kurort'),
      auta: () => AUTO_LIST.filter(a => !naBilet('auto', a.id)).length,
      tramwaje: () => VEHICLE_LIST.filter(v => v.class === 'tramwaj' && !naBilet('pojazd', v.id)).length,
      pojazdy: () => VEHICLE_LIST.filter(v => v.price > 0 && !naBilet('pojazd', v.id)).length
    }
    for (const [stat, count] of Object.entries(czym)) {
      expect(
        GOALS.some(goal => goal.stat === stat),
        stat
      ).toBe(true)
      expect(count(), stat).toBeGreaterThan(0)
    }
  })

  it('cele, misje i zlecenia nie wymieniają z nazwy niczego z listy', () => {
    const files = [
      'src/shared/goals.ts',
      'src/shared/misje.ts',
      'src/shared/orders.ts',
      'src/server/do/orders.ts',
      ...readdirSync('src/server/misje').map(f => `src/server/misje/${f}`)
    ]
    const ids = Object.values(Z_BILETEM).flatMap(list => [...list])
    for (const file of files) {
      const text = readFileSync(file, 'utf8')
      // W cudzysłowie, bo nazwy bywają zwykłymi słowami
      for (const id of ids) expect(text.includes(`'${id}'`), `${file}: ${id}`).toBe(false)
    }
  })

  it('na listach nie ma infrastruktury ani produkcji', () => {
    for (const id of Z_BILETEM.budynek) {
      const b = BUILDINGS.get(id)!
      expect([b.makes, b.deposit, b.magazyn, b.fuel].filter(Boolean), id).toEqual([])
    }
  })
})

it('prezentów i zgód bilet nie dotyczy, bo pyta się o niego w jednym miejscu', () => {
  const files = readdirSync('src/server', {recursive: true, encoding: 'utf8'}).filter(f => f.endsWith('.ts'))
  const pyta = files.filter(f => /needBilet\(/.test(readFileSync(`src/server/${f}`, 'utf8'))).map(f => f.replaceAll('\\', '/'))
  expect(pyta.sort()).toEqual(['do/auta.ts', 'do/budynki.ts', 'do/mosty.ts', 'do/rail.ts', 'do/statki.ts'])
})
