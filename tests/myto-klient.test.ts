import {Scene} from 'three'
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import {myto as cecha} from '../src/client/cechy/myto.ts'
import {ileDlaMnie, myto, podDachem, przedSzlabanem, szukajBramek, WIDAC, wypatruj, zapamietajPrzejazd} from '../src/client/myto.ts'
import {sizeOf} from '../src/client/render/auta/flota.ts'
import type {Frame} from '../src/client/render/diorama.ts'
import {modelBramek} from '../src/client/render/myta.ts'
import {Traffic} from '../src/client/render/traffic.ts'
import {phone, ui} from '../src/client/state.ts'
import {szlabany, wolnoZaSzlaban} from '../src/client/szlabany.ts'
import {world} from '../src/client/world.ts'
import {mytaNaDrodze, objazdMyta} from '../src/server/sim/mytoNaDrodze.ts'
import type {Player} from '../src/server/types.ts'
import {autoType} from '../src/shared/catalog/auta.ts'
import {ROADS} from '../src/shared/drogi.ts'
import {CHUNK, chunkAt, tileKey} from '../src/shared/geo.ts'
import {roll} from '../src/shared/jazda.ts'
import {KASA, naPlacu, osPasa, SZLABAN, zPlacu} from '../src/shared/myto.ts'
import {MYTO_NA_DZIEN, MYTO_ODSTEP} from '../src/shared/oplaty.ts'
import {PRZEKROJE} from '../src/shared/pasy.ts'
import {sequence} from '../src/shared/random.ts'
import {placNa, type Wezel} from '../src/shared/wezly.ts'
import {Terrain} from '../src/shared/worldgen.ts'
import {TestGame} from './pomoc.ts'

// Bramki oczami kierowcy: kiedy gra o nich mówi, gdzie auto staje i czy auta z tła umieją przez nie przejechać

const [X, Y] = [100, 90]
const DROGA = 101
const AUTOSTRADA = ROADS.find(r => r.key === 'autostrada')!.id
const SIZE = sizeOf('maluch')

let g: TestGame
let ala: Player
let olek: Player
let w: Wezel

const postaw = (x: number): Wezel => {
  g.put(ala, x, Y)
  return g.world.spis.all.get(g.do(ala, {t: 'myto', x, y: Y}).id!)!
}

beforeEach(() => {
  g = new TestGame()
  const s = g.world
  s.kind = () => Terrain.GRASS
  s.blocked = (x, y) => s.occupied.has(tileKey(x, y))
  s.gen.height = () => 0
  for (let x = 50; x < 250; x++)
    for (let y = 50; y < 140; y++) {
      if (s.road(x, y)) s.setTile('road', x, y, 0)
      s.occupied.delete(tileKey(x, y))
    }
  vi.stubGlobal('window', {setTimeout: () => 0, clearTimeout: () => undefined})
  ala = g.join('ala')
  olek = g.join('olek')
  for (const p of [ala, olek]) Object.assign(p, {money: 1e7, level: 60})
  g.put(ala, X + 50, Y)
  const path = Array.from({length: DROGA}, (_, i): [number, number] => [X + i, Y])
  g.do(ala, {t: 'droga', path, kind: AUTOSTRADA, przekroj: 5})
  w = postaw(X + 50)
  ui.me = {id: olek.id, money: 1000, myta: {}, auto: null} as never
  widac()
})
afterEach(() => {
  // Bilety pamięta cała karta, a w każdym teście bramki mają ten sam numer
  for (const jak of ['zaplacone', 'dosc']) zapamietajPrzejazd(w.id, jak, 0)
  ui.me = null
  phone.state = null
  myto.przed = null
  szlabany.clear()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  world.reset(1)
})

/** Klient, który widzi to samo co serwer */
function widac(): void {
  vi.spyOn(world, 'kind').mockReturnValue(Terrain.GRASS)
  vi.spyOn(world, 'corner').mockReturnValue(0)
  vi.spyOn(world, 'ground').mockReturnValue(0)
  vi.spyOn(world, 'townAt').mockReturnValue(undefined)
  world.reset(g.world.gen.seed)
  for (const one of g.world.spis.all.values()) world.putWezel(one)
  for (let x = X - CHUNK; x <= X + DROGA + CHUNK; x += CHUNK)
    for (const y of [Y - CHUNK, Y, Y + CHUNK]) world.addChunk(g.game.chunkInfo(chunkAt(x, y)))
}

type Jadace = Parameters<typeof roll>[0] & {z: number}
/** Auto jadące pasem na wschód, `przed` pól przed środkiem bramek */
function auto(przed: number, v = 0): Jadace {
  const pl = placNa(w)
  const pas = pl.pasy.find(k => k.way === 1)!
  return {...zPlacu(pl, w, -przed, osPasa(pl, pas, -pl.long / 2)), z: 0, angle: 0, v, side: 0, wheel: 0}
}
let zegar = 0
const gdzie = (rig: Jadace): number => naPlacu(placNa(w), w, rig.x, rig.y).s
/** Gaz do dechy przez tyle sekund. Kierownica trzyma środek pasa, tak jak robi to człowiek. */
function jedz(rig: Jadace, sekund: number, gas = 1): void {
  const pl = placNa(w)
  const pas = pl.pasy.find(k => k.way === 1)!
  for (let t = 0; t < sekund; t += 0.02) {
    wypatruj(rig, (zegar += 20))
    const trzyma = przedSzlabanem(rig, SIZE, 0.02)
    const {s, o} = naPlacu(pl, w, rig.x, rig.y)
    const pedaly = {gas: Math.max(0, gas), brake: Math.max(0, -gas), hand: false}
    const blad = Math.abs(s) < pl.long / 2 ? osPasa(pl, pas, s + 0.4) - o : 0
    const wheel = Math.max(-1, Math.min(1, (blad - rig.angle * 0.8) * 4))
    roll(rig, {...pedaly, wheel, ...(trzyma && {[trzyma]: 0})}, autoType('maluch'), world, 0.02, false, SIZE)
  }
}

describe('co widzi kierowca', () => {
  it('cena pokazuje się z daleka, wzdłuż pasa, i tylko przed maską', () => {
    wypatruj(auto(25), 1)
    expect(myto.przed).toMatchObject({id: w.id, zl: 8, jak: 'pyta', way: 1})
    expect(myto.przed!.daleko).toBeCloseTo(25 + KASA, 0)
    wypatruj(null, 2)
    wypatruj(auto(WIDAC + 8), 3)
    expect(myto.przed).toBeNull()
    // Za szlabanem nie ma już o czym mówić
    wypatruj(null, 4)
    wypatruj(auto(-3), 5)
    expect(myto.przed).toBeNull()
    const {odcinek, s} = world.mapa.pod(auto(20).x, auto(20).y, 0)!
    expect(szukajBramek(world.mapa, odcinek, s, 10)).toBeNull()
  })

  it('mówi to samo, co zrobi serwer', () => {
    const jak = (): string => ileDlaMnie(w, g.now).jak
    expect(jak()).toBe('pyta')
    ui.me!.myta = {[w.id]: 8}
    expect(ileDlaMnie(w, g.now)).toEqual({zl: 8, jak: 'zgoda'})
    w.myto!.zl = 12
    w.myto!.od = g.now - 1e7
    expect(ileDlaMnie(w, g.now)).toEqual({zl: 12, jak: 'pyta', bylo: 8})
    ui.me!.money = 5
    expect(jak()).toBe('reka')
    ui.me!.money = 1000
    phone.state = {friends: [{id: ala.id}]} as never
    expect(jak()).toBe('znajomy')
    w.myto!.znajomi = true
    expect(jak()).toBe('pyta')
    zapamietajPrzejazd(w.id, 'zaplacone', g.now)
    expect(jak()).toBe('bilet')
    expect(ileDlaMnie(w, g.now + 1e7).jak).toBe('pyta')
    zapamietajPrzejazd(w.id, 'dosc', g.now)
    expect(ileDlaMnie(w, g.now + 6 * 60_000).jak).toBe('dosc')
    ui.me!.id = ala.id
    expect(jak()).toBe('moje')
  })
})

describe('hamulec przed szlabanem', () => {
  it('bez zgody auto staje samo przed ramieniem, choćby jechało z gazem do dechy, i da się wycofać', () => {
    for (const v of [3, 9, 15]) {
      myto.przed = null
      wypatruj(null, 0)
      const rig = auto(28, v)
      jedz(rig, 14)
      expect(rig.v, `z ${v}`).toBe(0)
      expect(gdzie(rig) + SIZE.front, `z ${v}`).toBeLessThan(SZLABAN)
      expect(gdzie(rig)).toBeGreaterThan(-1.5)
      const stal = gdzie(rig)
      jedz(rig, 2, -1)
      expect(gdzie(rig)).toBeLessThan(stal - 1)
    }
  })

  it('ze zgodą przejeżdża bez zatrzymania, tylko wolniej', () => {
    ui.me!.myta = {[w.id]: 8}
    const rig = auto(28, 9)
    let najwolniej = 99
    for (let i = 0; i < 300 && gdzie(rig) < 6; i++) {
      jedz(rig, 0.04)
      najwolniej = Math.min(najwolniej, rig.v)
    }
    expect(gdzie(rig)).toBeGreaterThan(6)
    expect(najwolniej).toBeGreaterThan(2.5)
    expect(najwolniej).toBeLessThan(5.5)
  })

  it('kamera schyla się pod dach, a na zwykłej drodze stoi jak zawsze', () => {
    expect(podDachem(auto(0).x, auto(0).y, 0)).toBe(1)
    expect(podDachem(auto(-3).x, auto(-3).y, 0)).toBe(1)
    expect(podDachem(auto(12).x, auto(12).y, 0)).toBe(0)
    expect(podDachem(auto(-9).x, auto(-9).y, 0)).toBe(0)
  })
})

describe('ruch z tła', () => {
  it('bramek, których nikt nie narysował, nikt nie pilnuje', () => {
    expect(wolnoZaSzlaban(12345, {})).toBe(true)
  })

  it('auta stają po bilet, przejeżdżają pojedynczo przy podniesionym ramieniu i nikt w nikogo nie wjeżdża', () => {
    const random = sequence(7)
    vi.spyOn(Math, 'random').mockImplementation(() => random())
    const ruch = new Traffic(new Scene())
    const floats = {add: () => undefined, say: () => undefined}
    const c = cecha({scene: new Scene(), view: {traffic: ruch, floats}, self: {x: 0, y: 0}} as never)
    const frame = {dt: 0.05, now: 0, time: 0, x: X + 50, y: Y, grow: 1, riding: null, stage: {high: true}} as Frame
    const przejechaly = new Set<object>()
    const staly = new Set<object>()
    const zle: string[] = []
    for (let i = 0; i < 20 * 200; i++) {
      frame.now += 50
      frame.time += 50
      ruch.update(frame)
      c.update!(frame as never)
      for (const a of ruch.cars) {
        const s = szlabany.get(a.odc.od)
        const przed = szlabany.get(a.odc.do)
        if (przed && a.v < 0.05) staly.add(a)
        if (s && a.s < 0.4) {
          przejechaly.add(a)
          if (s.otwarty < 0.5) zle.push(`ramię na dachu: ${s.otwarty.toFixed(2)}`)
        }
        for (const b of ruch.cars)
          if (a !== b && Math.hypot(a.px - b.px, a.pz - b.pz) < 0.2) zle.push(`stłuczka ${(a.px - X).toFixed(1)}`)
      }
    }
    expect(szlabany.size).toBeGreaterThanOrEqual(4)
    expect(przejechaly.size).toBeGreaterThan(8)
    expect(staly.size).toBeGreaterThan(4)
    expect(zle).toEqual([])
  }, 60_000)

  it('auto, które zniknęło już po wpuszczeniu, nie zamyka pasa następnym', () => {
    const cars: object[] = []
    const floats = {add: () => undefined, say: () => undefined}
    const c = cecha({scene: new Scene(), view: {traffic: {cars, zawady: []}, floats}, self: {x: 0, y: 0}} as never)
    let now = 0
    const mija = (sekund: number): void => {
      for (let i = 0; i < sekund * 20; i++) c.update!({dt: 0.05, now: (now += 50), time: now, x: X + 50, y: Y} as never)
    }
    mija(1)
    const od = [...szlabany.keys()][0]!
    const przed = world.spis.plyta(w).odcinki.find(o => o.do === od)!
    const czeka = (): object => ({odc: przed, s: przed.linia.long - 0.4, v: 0, variant: 0, px: 0, pz: 0})
    for (let i = 0; i < 3; i++) {
      const a = czeka()
      cars.splice(0, 1, a)
      mija(6)
      expect(wolnoZaSzlaban(od, a), `auto ${i}`).toBe(true)
      cars.length = 0
      mija(2)
    }
  })

  it('model wszystkich szerokości mieści się w budżecie większego budynku', () => {
    for (const q of PRZEKROJE.filter(one => one.roads.includes('autostrada'))) {
      const s = modelBramek({...w, przekroj: q.id})
      expect(s.position.length / 9, q.key).toBeLessThan(14_000)
    }
  })
})

const trasa = (x0: number, x1: number): number[] => [X + x0 + 0.5, Y + 0.5, X + 30.5, Y + 0.5, X + x1 + 0.5, Y + 0.5]
const suma = (p: Player): number => mytaNaDrodze(g.game, p, trasa(5, 98)).reduce((a, b) => a + b.zl, 0)

describe('suma opłat na trasie', () => {
  it('liczy wszystkie bramki po drodze, każdą raz, w kolejności jazdy', () => {
    const druga = postaw(X + 50 + MYTO_ODSTEP + 6)
    druga.myto!.zl = 12
    expect(mytaNaDrodze(g.game, olek, trasa(5, 98)).map(one => [one.id, one.zl])).toEqual([
      [w.id, 8],
      [druga.id, 12]
    ])
    expect(mytaNaDrodze(g.game, olek, [X + 98.5, Y + 0.5, X + 5.5, Y + 0.5]).map(one => one.id)).toEqual([druga.id, w.id])
    const [pierwsza] = mytaNaDrodze(g.game, olek, trasa(5, 98))
    expect(Math.abs(pierwsza!.za - 45)).toBeLessThanOrEqual(1)
    expect(mytaNaDrodze(g.game, olek, trasa(5, 35))).toEqual([])
  })

  it('właściciel, znajomy i ktoś, kto dziś już dużo zapłacił, widzą tyle, ile naprawdę zejdzie im z konta', () => {
    const druga = postaw(X + 50 + MYTO_ODSTEP + 6)
    druga.myto!.zl = 30
    expect(suma(ala)).toBe(0)
    expect(suma(olek)).toBe(38)
    ala.friends.push(olek.id)
    expect(suma(olek)).toBe(0)
    w.myto!.znajomi = druga.myto!.znajomi = true
    expect(suma(olek)).toBe(38)
    expect(suma(olek)).toBeLessThan(MYTO_NA_DZIEN)
  })

  it('„unikaj opłat” dolicza objazd tylko za wjazd na cudze płatne bramki', () => {
    expect(objazdMyta(g.game, ala)).toBeNull()
    const objazd = objazdMyta(g.game, olek)!
    let razem = 0
    for (let x = X + 30; x < X + 70; x++) razem += objazd(tileKey(x, Y), tileKey(x + 1, Y))
    expect(razem).toBe(300)
    w.myto!.zl = 0
    expect(objazdMyta(g.game, olek)).toBeNull()
  })
})
