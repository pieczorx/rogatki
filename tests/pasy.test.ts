import {describe, expect, it} from 'vitest'
import {Store} from '../src/server/store.ts'
import {World} from '../src/server/world.ts'
import {bit, CHUNK_TILES, type Dir, DX, DY, opposite, tileKey, turn} from '../src/shared/geo.ts'
import {
  BOK,
  czytaj,
  LINIA,
  MapaPasow,
  naLinii,
  type Odcinek,
  type PasyView,
  type Przekroj,
  PRZEKROJE,
  przydziel,
  swiatloDla,
  zapisz
} from '../src/shared/pasy.ts'

/** Czysta kartka: same warstwy drogi, bez terenu i serwera */
class Kartka implements PasyView {
  readonly #road = new Map<number, number>()
  readonly #pasy = new Map<number, number>()
  readonly mapa = new MapaPasow(this)
  ludzie = 0
  road = (x: number, y: number): number => this.#road.get(tileKey(x, y)) ?? 0
  pasy = (x: number, y: number): number => this.#pasy.get(tileKey(x, y)) ?? 0
  rail = (): number => 0
  tram = (): number => 0
  surface = (): number => 4
  people = (): number => this.ludzie

  lacz(x: number, y: number, d: Dir): void {
    const [nx, ny] = [x + DX[d], y + DY[d]]
    this.#road.set(tileKey(x, y), this.road(x, y) | bit(d))
    this.#road.set(tileKey(nx, ny), this.road(nx, ny) | bit(opposite(d)))
    this.mapa.zapomnij()
  }

  linia(x: number, y: number, d: Dir, n: number): void {
    for (let i = 0; i < n; i++) this.lacz(x + DX[d] * i, y + DY[d] * i, d)
  }

  /** Szeroka droga: `x, y` to pole najbardziej z lewej */
  prosta(p: Przekroj, x: number, y: number, dir: Dir, n: number): void {
    const r = turn(dir, 2)
    for (let kol = 0; kol < p.wide; kol++) {
      this.linia(x + DX[r] * kol, y + DY[r] * kol, dir, n - 1)
      for (let i = 0; i < n; i++)
        this.#pasy.set(
          tileKey(x + DX[r] * kol + DX[dir] * i, y + DY[r] * kol + DY[dir] * i),
          zapisz({rola: 'prosta', przekroj: p, dir, kol})
        )
    }
  }

  blok(x: number, y: number, w: number, h: number): void {
    for (let dx = 0; dx < w; dx++)
      for (let dy = 0; dy < h; dy++) this.#pasy.set(tileKey(x + dx, y + dy), zapisz({rola: 'skrzyzowanie', dx, dy, w, h}))
    this.mapa.zapomnij()
  }

  /** Wszystkie odcinki w prostokącie, każda płyta raz */
  odcinki(x0: number, y0: number, x1: number, y1: number): Odcinek[] {
    const seen = new Set<object>()
    const out: Odcinek[] = []
    for (let x = x0; x <= x1; x++)
      for (let y = y0; y <= y1; y++)
        for (const p of this.mapa.na(x, y)) {
          if (seen.has(p)) continue
          seen.add(p)
          out.push(...p.odcinki)
        }
    return out
  }
}

const at = (o: Odcinek, s: number): {x: number; y: number; z: number; angle: number} => naLinii(o.linia, s, {x: 0, y: 0, z: 0, angle: 0})
const po = (key: string): Przekroj => PRZEKROJE.find(p => p.key === key)!

describe('zapis przekroju na polu', () => {
  it('numer przekroju jest miejscem na liście, a kod wraca tym samym opisem', () => {
    PRZEKROJE.forEach((p, i) => expect(p.id).toBe(i + 1))
    expect(PRZEKROJE.length).toBeLessThan(32)
    expect(czytaj(0)).toBeNull()
    for (const p of PRZEKROJE)
      for (const dir of [0, 2, 4, 6] as const) {
        for (let kol = 0; kol < p.wide; kol++) {
          const z = {rola: 'prosta', przekroj: p, dir, kol} as const
          expect(czytaj(zapisz(z))).toEqual(z)
        }
        const n = p.wide + p.luk
        expect(n).toBeLessThanOrEqual(8)
        for (const prawo of [true, false]) {
          const z = {rola: 'luk', przekroj: p, dir, prawo, dx: n - 1, dy: 0} as const
          expect(czytaj(zapisz(z))).toEqual(z)
        }
      }
    const z = {rola: 'skrzyzowanie', dx: 3, dy: 1, w: 5, h: 2} as const
    expect(czytaj(zapisz(z))).toEqual(z)
    expect(zapisz(z)).toBeLessThan(65_536)
  })

  it('pasy mieszczą się w drodze, nie nachodzą na siebie i jeżdżą prawą stroną', () => {
    for (const p of PRZEKROJE) {
      expect(p.half * 2).toBeLessThanOrEqual(p.wide)
      p.pasy.forEach((q, i) => {
        const next = p.pasy[i + 1]
        if (next) expect(next.at - q.at).toBeGreaterThan(0.27)
        expect(q.at).toBeGreaterThan(p.wide / 2 - p.half + 0.1)
        expect(q.at).toBeLessThan(p.wide / 2 + p.half - 0.1)
      })
      const [lewe, prawe] = [p.pasy.filter(q => q.way < 0), p.pasy.filter(q => q.way > 0)]
      if (lewe.length) expect(Math.max(...lewe.map(q => q.at))).toBeLessThan(Math.min(...prawe.map(q => q.at)))
      // Torowisko zajmuje całe środkowe pole
      if (p.srodek === 'torowisko') expect(p.przerwa).toBeGreaterThan(0.5)
    }
  })

  it('stary kawałek mapy wczytuje się bez warstwy pasów, a nowy ją oddaje', () => {
    const store = new Store(':memory:')
    const w = new World(store, 5)
    w.setTile('road', 40, 40, bit(2))
    w.setTrackOwner(41, 40, 77)
    w.save()
    const key = w.chunk(1, 1).key
    // Tak wyglądał zapis, zanim powstała warstwa pasów: znaczniki, warstwy i właściciele torów
    const old = store.chunk(key)!
    expect(old[0]! & 64).toBe(0)
    const again = new World(store, 5)
    expect(again.road(40, 40)).toBe(bit(2))
    expect(again.trackOwner(41, 40)).toBe(77)
    expect(again.pasy(40, 40)).toBe(0)
    again.setPasy(40, 40, 0xc000)
    again.save()
    expect(store.chunk(key)!.length).toBe(old.length + CHUNK_TILES * 2)
    const third = new World(store, 5)
    expect(third.pasy(40, 40)).toBe(0xc000)
    expect(third.trackOwner(41, 40)).toBe(77)
  })
})

describe('zwykła droga', () => {
  it('auto jedzie prawą stroną, a zakręt jest łukiem wokół rogu pola', () => {
    const k = new Kartka()
    k.linia(0, 0, 2, 3)
    k.linia(3, 0, 4, 3)
    const prosta = k.mapa.ziemia(1, 0)!.odcinki
    expect(prosta).toHaveLength(2)
    const east = prosta.find(o => o.wjazd === 2)!
    expect(at(east, 0.5)).toMatchObject({x: 1.5, y: 0.5 + BOK})
    expect(prosta.find(o => o.wjazd === 6)!.linia.p[1]).toBeCloseTo(0.5 - BOK)
    const bend = k.mapa.ziemia(3, 0)!.odcinki
    const right = bend.find(o => o.skret === 1)!
    const left = bend.find(o => o.skret === -1)!
    expect(right.linia.long).toBeCloseTo(((0.5 - BOK) * Math.PI) / 2, 1)
    expect(left.linia.long).toBeCloseTo(((0.5 + BOK) * Math.PI) / 2, 1)
    for (const s of [0, 0.2, 0.5]) {
      const p = at(right, s)
      expect(Math.hypot(p.x - 3, p.y - 1)).toBeCloseTo(0.5 - BOK, 2)
    }
  })

  it('na ślepym końcu zawraca się na środku pola', () => {
    const k = new Kartka()
    k.linia(0, 0, 2, 3)
    const [o] = k.mapa.ziemia(3, 0)!.odcinki
    expect(o!.skret).toBe(2)
    expect(at(o!, 0).angle).toBeCloseTo(0)
    expect(at(o!, o!.linia.long).x).toBeCloseTo(3)
    expect(k.mapa.dalej(o!)).toHaveLength(1)
  })

  it('z każdego wlotu skrzyżowania jest dokąd jechać, a przed nim stoi linia', () => {
    const k = new Kartka()
    k.linia(0, 3, 2, 6)
    k.linia(3, 0, 4, 6)
    const cross = k.mapa.ziemia(3, 3)!
    expect(cross.rodzaj).toBe('skrzyzowanie')
    expect(cross.odcinki).toHaveLength(12)
    const near = k.mapa.ziemia(2, 3)!.odcinki.find(o => o.wjazd === 2)!
    expect(near.stop).toBeCloseTo(1 - LINIA)
    expect(new Set(k.mapa.dalej(near).map(o => o.skret))).toEqual(new Set([-1, 0, 1]))
    expect(cross.ramiona!.filter(a => a.znak === 'glowna').map(a => a.d)).toEqual([0, 4])
    // Światła dopiero w mieście, w którym jest komu na nich stać
    k.ludzie = 900
    k.mapa.zapomnij()
    expect(k.mapa.ziemia(3, 3)!.ramiona!.every(a => a.znak === 'swiatla')).toBe(true)
  })

  it('z jednokierunkowej da się tylko wyjechać tam, gdzie prowadzi', () => {
    const k = new Kartka()
    k.linia(0, 3, 2, 6)
    k.linia(3, 0, 4, 3)
    k.prosta(po('jedno'), 3, 3, 4, 4)
    k.blok(3, 3, 1, 1)
    const cross = k.mapa.ziemia(3, 3)!
    const south = cross.odcinki.filter(o => o.wyjazd === 4)
    expect(south.length).toBeGreaterThan(0)
    expect(cross.odcinki.some(o => o.wjazd === 0)).toBe(false)
    for (const o of south) expect(k.mapa.dalej(o)).toHaveLength(1)
  })
})

describe('szeroka droga', () => {
  it.each(PRZEKROJE.filter(p => p.wide > 1).map(p => [p.key, p] as const))('%s: pasy ciągną się bez przerwy przez plastry', (_, p) => {
    for (const dir of [0, 2, 4, 6] as const) {
      const k = new Kartka()
      k.prosta(p, 0, 0, dir, 12)
      const [x, y] = [DX[dir] * 5, DY[dir] * 5]
      const mid = k.mapa.ziemia(x, y)!
      expect(mid.odcinki).toHaveLength(p.pasy.length)
      for (const o of mid.odcinki) {
        const next = k.mapa.dalej(o)
        expect(next).toHaveLength(1)
        expect(next[0]!.nr).toBe(o.nr)
        // Pas leży po prawej stronie osi, patrząc w jego kierunku
        const c = at(o, 0.5)
        const r = turn(o.wjazd, 2)
        const ax = 0.5 + DX[turn(dir, 2)] * ((p.wide - 1) / 2)
        const ay = 0.5 + DY[turn(dir, 2)] * ((p.wide - 1) / 2)
        expect((c.x - ax) * Math.abs(DX[r]) * DX[r] + (c.y - ay) * Math.abs(DY[r]) * DY[r]).toBeGreaterThan(0)
      }
    }
  })

  it('na zwężeniu lewy pas zanika i wjeżdża na prawy, a oba są gładkie', () => {
    const k = new Kartka()
    const p = po('2+2')
    k.prosta(p, 0, 0, 2, 10)
    k.linia(9, 1, 2, 5)
    const last = k.mapa.ziemia(9, 0)!.odcinki.filter(o => o.wjazd === 2)
    expect(last).toHaveLength(2)
    expect(last[0]!.do).toBe(last[1]!.do)
    expect(k.mapa.dalej(last[0]!)).toHaveLength(1)
    // Z powrotem droga się rozszerza: z jednego pasa można wybrać dwa
    const back = k.mapa.ziemia(10, 1)!.odcinki.find(o => o.wjazd === 6)!
    expect(k.mapa.dalej(back)).toHaveLength(2)
    // Trzy pola to dość, żeby pas odszedł w bok bez szarpnięcia
    for (const x of [6, 7, 8, 9])
      for (const o of k.mapa.ziemia(x, 0)!.odcinki)
        for (let s = 0; s < o.linia.long; s += 0.1) {
          const turned = Math.atan2(Math.sin(at(o, s).angle), Math.cos(at(o, s).angle))
          expect(Math.min(Math.abs(turned), Math.PI - Math.abs(turned))).toBeLessThan(0.5)
        }
    expect(k.mapa.ziemia(5, 0)!.odcinki.every(o => o.linia.s.length === 2 || at(o, 0).angle === at(o, 0.5).angle)).toBe(true)
  })

  it('dwie szerokie drogi dają skrzyżowanie ze światłami i pasami do skrętu', () => {
    const k = new Kartka()
    const [a, b] = [po('3+3'), po('2+2')]
    k.prosta(a, 0, 10, 2, 24)
    k.prosta(b, 11, 0, 4, 24)
    // Droga na południe ma lewą stronę od wschodu: pola 11 i 10
    k.blok(10, 10, 2, 3)
    for (const x of [10, 11]) for (const y of [10, 11, 12]) for (const d of [0, 2, 4, 6] as const) k.lacz(x, y, d)
    const cross = k.mapa.ziemia(10, 11)!
    expect(cross.ramiona).toHaveLength(4)
    expect(cross.ramiona!.every(r => r.znak === 'swiatla')).toBe(true)
    // Każdy pas dojazdowy prowadzi dalej, a za skrzyżowaniem czeka następny
    for (const r of cross.ramiona!)
      for (const w of r.wloty) {
        const mine = cross.odcinki.filter(o => o.linia.p[0] === w.x && o.linia.p[1] === w.y && o.wjazd === w.d)
        expect(mine.length, `wlot ${r.d}`).toBeGreaterThan(0)
        for (const o of mine) expect(k.mapa.dalej(o).length, `${r.d} ${o.skret}`).toBe(1)
      }
    // Z lewego pasa trzypasmówki tylko w lewo, ze środkowego prosto
    const z = cross.odcinki.filter(o => o.wjazd === 2)
    expect(z.filter(o => o.skret === -1)).toHaveLength(1)
    expect(z.filter(o => o.skret === 0)).toHaveLength(2)
    expect(z.filter(o => o.skret === 1)).toHaveLength(1)
  })

  it('zza bariery z bocznej wyjeżdża się tylko w prawo', () => {
    const k = new Kartka()
    k.prosta(po('2+2-bariera'), 0, 10, 2, 12)
    k.linia(6, 11, 4, 5)
    k.blok(6, 10, 1, 2)
    k.lacz(6, 10, 4)
    const cross = k.mapa.ziemia(6, 10)!
    expect(cross.bariera).toBe(true)
    const side = cross.odcinki.filter(o => o.wjazd === 0)
    expect(side.map(o => o.skret)).toEqual([1])
    expect(cross.odcinki.some(o => o.skret === -1)).toBe(false)
    expect(cross.ramiona!.find(r => r.d === 4)!.znak).toBe('ustap')
  })
})

describe('kto, dokąd i kiedy', () => {
  it('skrajne pasy skręcają, a środkowe jadą prosto', () => {
    const all = {prosto: true, prawo: true, lewo: true}
    expect(przydziel(1, all, 1)).toEqual([all])
    const two = przydziel(2, all, 2)
    expect(two[0]).toEqual({prosto: true, prawo: true, lewo: false})
    expect(two[1]).toEqual({prosto: true, prawo: false, lewo: true})
    const three = przydziel(3, all, 3)
    expect(three.map(r => r.lewo)).toEqual([false, false, true])
    expect(three[2]!.prosto).toBe(false)
    // Gdy na wprost jest jeden pas, prosto jedzie tylko jeden
    expect(przydziel(4, all, 1).filter(r => r.prosto).length).toBeLessThanOrEqual(2)
    for (const n of [1, 2, 3, 4])
      for (const r of przydziel(n, {prosto: false, prawo: true, lewo: true}, 0)) expect(r.prawo || r.lewo).toBe(true)
  })

  it('zielone dla jednych to czerwone dla drugich', () => {
    for (let t = 0; t < 30_000; t += 250) {
      const [ns, we] = [swiatloDla(5, 5, 0, t), swiatloDla(5, 5, 2, t)]
      expect(ns === 'czerwone' || we === 'czerwone').toBe(true)
      expect(swiatloDla(5, 5, 4, t)).toBe(ns)
    }
  })

  it('pas pod kołami wie, w którą stronę się nim jeździ', () => {
    const k = new Kartka()
    k.prosta(po('2+2'), 0, 0, 2, 12)
    const south = k.mapa.pod(5.5, 1.3)!
    expect(south.odcinek.wjazd).toBe(2)
    expect(Math.abs(south.bok)).toBeLessThan(0.15)
    expect(k.mapa.pod(5.5, 0.7)!.odcinek.wjazd).toBe(6)
    expect(k.mapa.pod(5.5, 3.4)).toBeNull()
  })
})
