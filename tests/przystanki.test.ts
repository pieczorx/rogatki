import {describe, expect, it, vi} from 'vitest'
import {pilnujPrzystankow} from '../src/server/do/przystanki.ts'
import {listTrains} from '../src/server/do/rail.ts'
import {peronyOf, stronaKolejki, uczStrony} from '../src/server/sim/perony.ts'
import {stationOf} from '../src/server/sim/passengers.ts'
import {tilesUnder} from '../src/server/sim/trains.ts'
import {wonders} from '../src/server/sim/turysci.ts'
import type {Player, Station, Train} from '../src/server/types.ts'
import {HIRE_COST, REFUND} from '../src/shared/balance.ts'
import {
  cenaPrzebudowy,
  pierwszy,
  stajeDo,
  STOPS,
  type StopPerk,
  type StopType,
  stopsFor,
  stopTypeOf,
  wartosc
} from '../src/shared/catalog/przystanki.ts'
import {porownaj, wymiary} from '../src/shared/cechy-przystanku.ts'
import {type Dir, DX, DY, type Point, tileKey} from '../src/shared/geo.ts'
import {zapisz, PRZEKROJE} from '../src/shared/pasy.ts'
import {naPrzeciw, obrys, polaToru, postoje} from '../src/shared/przystanki.ts'
import {say} from '../src/shared/i18n/tlumacz.ts'
import type {Layer} from '../src/shared/rail.ts'
import {rampaOf} from '../src/shared/surowce.ts'
import {isBuildable, Terrain} from '../src/shared/worldgen.ts'
import {plotAt} from '../src/shared/ziemia.ts'
import {TestGame} from './pomoc.ts'

const WARSTWY = ['rail', 'tram', 'bus'] as const
const NOWE = [...STOPS.values()].filter(s => !s.dawny)
/** Sama rampa jest osobną drogą rozwoju: ludzie tu nie czekają, więc zaczyna się od najtańszej na danej warstwie */
const pierwszaRampa = (s: StopType): boolean => stopsFor(s.layers[0]!).find(o => o.rampa?.tylko) === s

interface Laka {
  g: TestGame
  p: Player
  x: number
  y: number
}

/** Równe pole bez jednego krzaka, z graczem, który ma wszystko */
function laka(size = 40): Laka {
  const g = new TestGame()
  const p = g.join('ala')
  p.level = 40
  p.money = 1e9
  const w = g.world
  const empty = (x0: number, y0: number): boolean => {
    for (let x = x0; x < x0 + size; x++)
      for (let y = y0; y < y0 + size; y++) if (!isBuildable(w.kind(x, y)) || w.blocked(x, y) || w.road(x, y) || w.townAt(x, y)) return false
    return true
  }
  for (let r = 0; r < 70; r++)
    for (let i = -r; i <= r; i++)
      for (const [a, b] of [
        [i, -r],
        [i, r],
        [-r, i],
        [r, i]
      ] as const)
        if (empty(a * 12, b * 12)) {
          g.put(p, a * 12 + size / 2, b * 12 + size / 2)
          return {g, p, x: a * 12, y: b * 12}
        }
  throw new Error('Nie ma łąki')
}

const at = (m: Laka, x: number, y: number): Point => ({x: m.x + x, y: m.y + y})

/** Droga albo tor prosto po mapie, bez pytania o pieniądze */
function pas(m: Laka, layer: Exclude<Layer, 'woda'>, y: number, x0 = 1, x1 = 38): void {
  const w = m.g.world
  for (let x = x0; x < x1; x++) {
    w.link(layer === 'bus' ? 'road' : layer, m.x + x, m.y + y, 2)
    if (layer !== 'bus') continue
    w.setTile('surface', m.x + x, m.y + y, 4)
    w.setTile('surface', m.x + x + 1, m.y + y, 4)
  }
  const tiles = Array.from({length: x1 - x0 + 1}, (_, i) => at(m, x0 + i, y))
  if (layer !== 'bus') for (const q of tiles) w.setTrackOwner(q.x, q.y, m.p.id)
  m.g.game.network.joined(layer, tiles)
}

function stawia(m: Laka, layer: Layer, x: number, y: number, type?: string, axis?: Dir): Station {
  const a = {t: 'stacja', layer, ...at(m, x, y), ...(type && {type}), ...(axis !== undefined && {axis})} as const
  return m.g.world.stations.get(m.g.do(m.p, a).id!)!
}

describe('katalog przystanków', () => {
  it('ma z czego wybierać, a każdy rodzaj jest inny', () => {
    expect(NOWE.length).toBeGreaterThanOrEqual(30)
    for (const layer of WARSTWY) {
      const list = stopsFor(layer)
      expect(list[0]).toBe(pierwszy(layer))
      expect(list.length).toBeGreaterThanOrEqual(12)
      const looks = list.map(s => JSON.stringify([s.long, s.deep, s.room, s.reach, s.doors, s.uklad, s.zatoka, s.perk, s.rampa]))
      expect(new Set(looks).size).toBe(list.length)
    }
    // Album i poradnik mówią, że przystanek z ambicjami kosztuje co najmniej tysiąc
    for (const s of NOWE) expect(s.ranga >= 3, s.id).toBe(s.price >= 1000)
    for (const field of ['name', 'joke', 'po'] as const) expect(new Set(NOWE.map(s => s[field])).size).toBe(NOWE.length)
  })

  it('każdy ma do wyboru kilka przebudów na ten sam rodzaj drogi, a do każdego da się dojść', () => {
    const goals = new Set<string>()
    for (const s of STOPS.values()) {
      expect(s.long % 2, s.id).toBe(1)
      expect(new Set(s.into).size).toBe(s.into.length)
      for (const id of s.into) {
        const to = STOPS.get(id)
        expect(to?.layers, `${s.id} -> ${id}`).toEqual(s.layers)
        expect(to?.dawny).toBeUndefined()
        // Kto czeka na pociąg, nie może nagle stać na placu z węglem
        expect(to?.rampa?.tylko, ` -> `).toBe(s.rampa?.tylko)
        goals.add(id)
      }
    }
    // Od zwykłego pomostu każda przystań się zaczyna, więc nikt na niego nie przebudowuje
    // Pirs przychodzi z budynkiem na morzu i przebudowy też nie ma, bo tam nic innego by nie stanęło
    expect(NOWE.filter(s => !goals.has(s.id) && s !== pierwszy('woda') && !pierwszaRampa(s) && !s.morski).map(s => s.id)).toEqual([])
    // Nie każda droga prowadzi w górę: da się też zamienić drogi na tańszy, ale inny
    expect(NOWE.some(s => s.into.some(id => STOPS.get(id)!.price < s.price))).toBe(true)
  })

  it('żaden nie jest gorszy od tańszego pod każdym względem', () => {
    const score = (s: StopType): number[] => [
      s.room,
      s.reach,
      s.doors,
      s.long,
      stajeDo(s),
      -s.deep,
      s.zatoka ? 1 : 0,
      s.uklad ? 1 : 0,
      rampaOf(s)?.miejsce ?? 0,
      rampaOf(s)?.tempo ?? 0,
      ...(['bilet', 'handel', 'przyciaga', 'dach', 'zaplecze', 'rampa', 'widok', 'przesiadka', 'zadanie'] satisfies StopPerk[]).map(
        k => s.perk?.[k] ?? 0
      )
    ]
    for (const layer of WARSTWY)
      for (const a of stopsFor(layer))
        for (const b of stopsFor(layer)) {
          if (b.price >= a.price) continue
          const [mine, cheap] = [score(a), score(b)]
          expect(
            mine.some((v, i) => v > cheap[i]!),
            `${a.id} za ${a.price} nie ma nic, czego nie ma ${b.id} za ${b.price}`
          ).toBe(true)
        }
  })

  it('rampy przy ulicy idą po drabince: każda następna jest droższa, później dostępna, większa i szybsza', () => {
    const rampy = stopsFor('bus').filter(s => s.rampa?.tylko)
    expect(rampy.map(s => s.id)).toEqual(['bus-rampa', 'bus-arbuz', 'bus-baza', 'bus-karton'])
    for (const [i, s] of rampy.entries()) {
      const nizej = rampy[i - 1]
      if (!nizej) continue
      expect(s.price, s.id).toBeGreaterThan(nizej.price)
      expect(s.level ?? 1, s.id).toBeGreaterThan(nizej.level ?? 1)
      expect(s.rampa!.miejsce, s.id).toBeGreaterThan(nizej.rampa!.miejsce)
      expect(s.rampa!.tempo, s.id).toBeGreaterThan(nizej.rampa!.tempo)
      // Kto zbudował mniejszą, przebudowuje ją zamiast burzyć
      expect(nizej.into, nizej.id).toContain(s.id)
    }
  })

  it('mówi, ile towaru zmieści rampa, a porównanie przebudowy liczy te same cechy', () => {
    const towar = (s: StopType): number | undefined => wymiary(s).find(c => c.id === 'towar')?.ile
    for (const s of STOPS.values()) expect(towar(s), s.id).toBe(rampaOf(s)?.miejsce)
    expect(towar(STOPS.get('bus-rampa')!)).toBe(200)
    expect(towar(STOPS.get('bus-pks')!)).toBeUndefined()
    const liczby = (from: string, to: string): Record<string, string> =>
      Object.fromEntries(porownaj(STOPS.get(from)!, STOPS.get(to)!).map(c => [c.id, say(c.krotko)]))
    expect(liczby('bus-rampa', 'bus-baza')).toMatchObject({towar: 'towar +600 szt.', tempo: 'ładunek ×4'})
    // Przystań nie ma peronu, więc ładowność stoi na jej liście w innym miejscu niż na kolei
    expect(liczby('woda-wiata', 'woda-rampa').towar).toBe('towar −10 szt.')
    for (const s of STOPS.values())
      for (const id of s.into) for (const c of porownaj(s, STOPS.get(id)!)) expect(say(c.krotko), `${s.id} -> ${id}`).not.toMatch(/NaN|undefined/)
  })

  it('dawne przystanki mają te same liczby co przed katalogiem', () => {
    for (const layer of ['rail', 'tram'] as const)
      for (let level = 1; level <= 5; level++) {
        const s = stopTypeOf({layer, level})
        expect([s.room, s.reach, stajeDo(s), s.long, s.deep]).toEqual([
          [24, 70, 180, 450, 1200][level - 1],
          10 + 2 * level,
          1 + level,
          1,
          1
        ])
        expect(wartosc(s)).toBe([90, 540, 2340, 9340, 33_340][level - 1])
      }
    expect(stopTypeOf({layer: 'rail', level: 3, type: 'nie-ma-takiego'}).id).toBe('rail-3')
  })

  it('na przebudowach i burzeniu nie da się zarobić', () => {
    for (const s of STOPS.values()) {
      expect(wartosc(s) * REFUND).toBeLessThan(wartosc(s))
      for (const id of s.into) {
        const to = STOPS.get(id)!
        const paid = wartosc(s) + cenaPrzebudowy(s, to)
        expect(wartosc(to) * REFUND, `${s.id} -> ${id}`).toBeLessThanOrEqual(paid)
        expect(cenaPrzebudowy(s, to)).toBeGreaterThan(0)
      }
    }
  })
})

describe('obrys', () => {
  it('każdy rodzaj staje, zajmuje dokładnie swoje pola i oddaje je po zburzeniu', () => {
    const m = laka()
    const w = m.g.world
    for (const y of [10, 25]) pas(m, 'rail', y)
    // Bez tych torów peron dwustronny przyniósłby drugi tor ze sobą
    for (const y of [8, 26]) pas(m, 'rail', y)
    pas(m, 'tram', 30)
    pas(m, 'bus', 35)
    const before = [...w.occupied.keys()].length
    for (const layer of WARSTWY)
      for (const kind of stopsFor(layer)) {
        const y = layer === 'tram' ? 30 : layer === 'bus' ? 35 : kind.uklad === 'dwa' ? 25 : 10
        const s = stawia(m, layer, 20, y, kind.id)
        const pola = obrys(s)
        const sides = kind.uklad === 'dwa' ? 2 : 1
        expect(pola.length, kind.id).toBe(s.waski ? 0 : kind.long * Math.max(1, kind.deep) * sides)
        expect(Boolean(s.waski), kind.id).toBe(kind.deep === 0)
        for (const q of pola) {
          expect(w.occupied.get(tileKey(q.x, q.y))).toBe(-s.id)
          expect(w.rail(q.x, q.y) | w.tram(q.x, q.y) | w.road(q.x, q.y)).toBe(0)
        }
        for (const q of polaToru(s)) expect(w.stationAt.get(tileKey(q.x, q.y))).toBe(s.id)
        expect(stopTypeOf(s)).toBe(kind)
        m.g.do(m.p, {t: 'zburz-stacje', id: s.id})
        expect(w.occupied.size, kind.id).toBe(before)
        expect(w.stationAt.size).toBe(0)
      }
  })

  it('odmawia i mówi, co stoi na drodze, a pieniędzy nie bierze', () => {
    const m = laka()
    pas(m, 'rail', 20)
    const s = stawia(m, 'rail', 20, 20)
    const [peron] = obrys(s)
    // Z drugiej strony toru stoi stodoła, a z tej kiosk za rogiem
    const w = m.g.world
    for (const [dx, dy] of [
      [2, peron!.y - s.y],
      [2, s.y - peron!.y]
    ] as const)
      w.addBuilding({id: w.newId(), type: 'sklepik', x: s.x + dx, y: s.y + dy, turn: 0, town: null, owner: m.p.id, stock: {}, staff: 0})
    const money = m.p.money
    expect(m.g.refusal(m.p, {t: 'ulepsz-stacje', id: s.id, to: 'rail-dlugi'})).toContain('Stoi tu: ')
    expect(m.p.money).toBe(money)
    expect(stopTypeOf(s).id).toBe('rail-1')
    // Krótszy mieści się przed kioskiem
    m.g.do(m.p, {t: 'ulepsz-stacje', id: s.id, to: 'rail-wiata'})
    expect(obrys(s)).toHaveLength(3)
  })

  it('peron, tor na jego długości i cudza ziemia', () => {
    const m = laka()
    pas(m, 'rail', 20, 14, 26)
    const other = m.g.join('sasiad')
    const s = stawia(m, 'rail', 20, 20)
    expect(m.g.refusal(m.p, {t: 'ulepsz-stacje', id: s.id, to: 'rail-glowny'})).toContain('nie da się tak przebudować')
    expect(m.g.refusal(other, {t: 'ulepsz-stacje', id: s.id, to: 'rail-wiata'})).toContain('nie twój')
    expect(m.g.refusal(m.p, {t: 'stacja', layer: 'rail', ...at(m, 15, 20), type: 'rail-dlugi'})).toContain('prostego toru')
    // Tor pod długim peronem zostaje, dopóki stoi peron
    m.g.do(m.p, {t: 'ulepsz-stacje', id: s.id, to: 'rail-dlugi'})
    expect(m.g.game.act(m.p.id, {t: 'zburz-tor', layer: 'rail', tiles: [[m.x + 16, m.y + 20]]}).ok).toBe(false)
  })

  it('znajomy ze zgodą przebuduje za swoje i zburzy, ale zwrot i nazwa należą do właściciela', () => {
    const m = laka()
    pas(m, 'rail', 20)
    pas(m, 'bus', 30)
    const gosc = m.g.join('gosc')
    Object.assign(gosc, {level: 40, money: 1e6})
    m.g.put(gosc, m.x + 20, m.y + 22)
    gosc.friends.push(m.p.id)
    m.p.friends.push(gosc.id)
    const s = stawia(m, 'rail', 20, 20)
    const plot = plotAt(m.x + 20, m.y + 30)
    m.g.world.setParcel({id: plot, owner: m.p.id, until: m.g.game.time + 1e9, price: null})
    const slupek = {t: 'stacja', layer: 'bus', ...at(m, 20, 30), type: 'bus-szklana'} as const
    expect(m.g.refusal(gosc, slupek)).toBe('To droga na cudzej ziemi')
    m.g.do(m.p, {t: 'zgoda', player: gosc.id, on: true})
    const [moje, jego] = [m.p.money, gosc.money]
    m.g.do(gosc, {t: 'ulepsz-stacje', id: s.id, to: 'rail-wiata'})
    expect(m.p.money).toBe(moje)
    expect(gosc.money).toBeLessThan(jego)
    expect(s.owner).toBe(m.p.id)
    expect(m.g.refusal(gosc, {t: 'nazwij-stacje', id: s.id, name: 'Moja', price: 0})).toContain('nie twój')
    const przed = gosc.money
    m.g.do(gosc, {t: 'zburz-stacje', id: s.id})
    expect(gosc.money).toBe(przed)
    expect(m.p.money).toBeCloseTo(moje + wartosc(STOPS.get('rail-wiata')!) * REFUND)
    expect(m.g.do(gosc, slupek).ok).toBe(true)
  })

  it('przebudowa sama bierze drugą stronę toru, gdy na swojej się nie mieści', () => {
    const m = laka()
    pas(m, 'rail', 20)
    const s = stawia(m, 'rail', 20, 20)
    const {side} = s
    const w = m.g.world
    w.addBuilding({id: w.newId(), type: 'sklepik', x: s.x + 3, y: s.y + DY[side], turn: 0, town: null, owner: m.p.id, stock: {}, staff: 0})
    m.g.do(m.p, {t: 'ulepsz-stacje', id: s.id, to: 'rail-dlugi'})
    expect(s.side).toBe((side + 4) % 8)
    expect(w.occupied.get(tileKey(s.x, s.y + DY[side]))).toBeUndefined()
  })

  it('po przebudowie na drugą stronę ulicy ludzie dalej czekają tam, skąd odjeżdża ich autobus', () => {
    const m = laka()
    pas(m, 'bus', 20)
    const w = m.g.world
    const [s, wschod, zachod] = [stawia(m, 'bus', 20, 20, 'bus-zatoka'), stawia(m, 'bus', 32, 20), stawia(m, 'bus', 6, 20)]
    const strona = (to: Station): number | null => postoje(w, s)[stronaKolejki(s, to.id, peronyOf(m.g.game, s))]!.dokad
    s.waiting = {[wschod.id]: 5, [zachod.id]: 7}
    // Do obu jeździ się dziś w tę samą stronę: tak nauczył ludzi kurs
    const [wprost] = postoje(w, s)
    delete s.naprzeciw
    expect([strona(wschod), strona(zachod)]).toEqual([wprost!.dokad, wprost!.dokad])
    const {axis} = s
    const bok = {x: s.x + 2, y: s.y + DY[s.side]}
    w.addBuilding({id: w.newId(), type: 'sklepik', ...bok, turn: 0, town: null, owner: m.p.id, stock: {}, staff: 0})
    m.g.do(m.p, {t: 'ulepsz-stacje', id: s.id, to: 'bus-wezel'})
    expect(s.axis).toBe((axis + 4) % 8)
    expect([strona(wschod), strona(zachod)]).toEqual([axis, axis])
  })

  it('kładka i wyspa obsługują oba tory, także te, które leżały wcześniej', () => {
    const m = laka()
    pas(m, 'rail', 10)
    pas(m, 'rail', 12)
    const wyspa = stawia(m, 'rail', 20, 10, 'rail-wyspa')
    expect(wyspa.side).toBe(4)
    expect(naPrzeciw(m.g.world, wyspa)).toEqual(at(m, 20, 12))
    pas(m, 'rail', 25)
    pas(m, 'rail', 26)
    const kladka = stawia(m, 'rail', 20, 25, 'rail-kladka')
    const [a, b] = postoje(m.g.world, kladka)
    expect(new Set([a!.y, b!.y])).toEqual(new Set([m.y + 25, m.y + 26]))
    // Ruch prawostronny: na wschód jedzie się dolnym torem
    expect((a!.y > b!.y ? a! : b!).dokad).toBe(2)
  })

  it('stary zapis bez rodzaju wczytuje się i zajmuje to samo pole', () => {
    const m = laka()
    pas(m, 'rail', 20)
    const w = m.g.world
    const cel = stawia(m, 'rail', 34, 20)
    const s: Station = {
      id: w.newId(),
      name: 'Stara',
      layer: 'rail',
      ...at(m, 20, 20),
      axis: 2,
      side: 4,
      level: 4,
      owner: m.p.id,
      town: null,
      waiting: {[-cel.id]: 3},
      cargo: {}
    }
    w.addStation(s)
    w.save()
    const again = new TestGame(w.store).world
    const old = again.stations.get(s.id)!
    expect(old).toEqual(s)
    expect(again.occupied.get(tileKey(s.x, s.y + 1))).toBe(-s.id)
    expect(stopTypeOf(old)).toMatchObject({room: 450, long: 1, deep: 1})
  })
})

function pociag(m: Laka, s: Station, cars: readonly string[], stops: readonly Station[]): Train {
  m.g.put(m.p, s.x, s.y + 2)
  const t = m.g.world.trains.get(m.g.do(m.p, {t: 'kup-pociag', vehicle: cars[0]!, station: s.id}).id!)!
  for (const vehicle of cars.slice(1)) m.g.do(m.p, {t: 'kup-wagon', train: t.id, vehicle})
  if (stops.length) m.g.do(m.p, {t: 'zatrudnij', train: t.id, stops: stops.map(o => o.id)})
  return t
}

describe('długi peron', () => {
  it('skład z pięcioma wagonami staje cały przy peronie', () => {
    const m = laka(64)
    pas(m, 'rail', 20, 1, 62)
    const [a, b] = [stawia(m, 'rail', 10, 20, 'rail-dlugi'), stawia(m, 'rail', 48, 20, 'rail-dlugi')]
    const t = pociag(m, a, ['su160', ...Array<string>(5).fill('wagon-111a')], [a, b])
    const przy = (s: Station): number => {
      const pola = new Set(polaToru(s).map(q => tileKey(q.x, q.y)))
      return tilesUnder(t).filter(q => !pola.has(tileKey(q.x, q.y))).length
    }
    expect(m.g.run(120, () => t.status === 'stacja' && stationOf(m.g.game, t) === b)).toBe(true)
    // Skład ma ponad jedenaście pól, więc z peronu wystaje co najwyżej zderzak
    expect(przy(b)).toBeLessThanOrEqual(1)
    expect(m.g.run(120, () => t.status === 'stacja' && stationOf(m.g.game, t) === a)).toBe(true)
    expect(przy(a)).toBeLessThanOrEqual(1)
  })
})

describe('dwie strony', () => {
  /** Dwa tory, trzy kładki po kolei i pociąg w stronę wschodu */
  function dwutorowa(): Laka & {a: Station; b: Station; c: Station} {
    const m = laka(64)
    pas(m, 'rail', 20, 1, 62)
    pas(m, 'rail', 21, 1, 62)
    const [a, b, c] = [8, 30, 52].map(x => stawia(m, 'rail', x, 20, 'rail-kladka')) as [Station, Station, Station]
    const w = m.g.world
    for (const s of [a, b, c])
      for (let i = 0; i < 4; i++)
        w.addBuilding({
          id: w.newId(),
          type: 'blok',
          x: s.x - 6 + i * 4,
          y: s.y + 8,
          turn: 0,
          town: null,
          owner: m.p.id,
          stock: {},
          staff: 1,
          people: 300
        })
    return {...m, a, b, c}
  }

  it('ludzie stają po stronie, z której odjeżdża ich pociąg, a miejsce liczy się osobno', () => {
    const m = dwutorowa()
    const perony = peronyOf(m.g.game, m.b)
    m.g.run(400)
    const wschod = stronaKolejki(m.b, m.c.id, perony)
    expect(stronaKolejki(m.b, m.a.id, perony)).toBe(1 - wschod)
    expect(perony[wschod]!.dokad).toBe(2)
    const strony = [0, 0]
    for (const [to, n] of Object.entries(m.b.waiting)) strony[stronaKolejki(m.b, Number(to), perony)]! += n
    const {room} = stopTypeOf(m.b)
    expect(Math.min(...strony)).toBeGreaterThan(room / 2)
    for (const n of strony) expect(n).toBeLessThanOrEqual(room)
    // Klient dostaje obie kolejki
    expect(m.g.game.stationInfo(m.b).naprzeciw).toEqual(m.b.naprzeciw)
  })

  it('kto czeka po drugiej stronie peronu, przechodzi do pociągu, który wiezie go prosto na miejsce', () => {
    const m = laka(64)
    // Peron między dwoma torami, spiętymi na obu końcach: pociąg staje raz przy jednym, raz przy drugim
    pas(m, 'rail', 20, 1, 62)
    pas(m, 'rail', 22, 1, 62)
    const w = m.g.world
    for (const x of [1, 62]) {
      for (const y of [20, 21]) w.link('rail', m.x + x, m.y + y, 4)
      m.g.game.network.joined(
        'rail',
        [20, 21, 22].map(y => at(m, x, y))
      )
    }
    const [a, b] = [stawia(m, 'rail', 10, 20, 'rail-wyspa'), stawia(m, 'rail', 50, 20, 'rail-wyspa')]
    const perony = peronyOf(m.g.game, b)
    expect(perony).toHaveLength(2)
    const t = pociag(m, a, ['sa105'], [a, b])
    expect(m.g.run(180, () => t.status === 'stacja' && stationOf(m.g.game, t) === b)).toBe(true)
    // Wszyscy stoją akurat przy tamtym torze
    const strona = m.g.game.trainInfo(t) && tilesUnder(t).some(q => q.y === b.y) ? 0 : 1
    b.waiting = {[a.id]: 30}
    if (strona === 0) b.naprzeciw = [a.id]
    else delete b.naprzeciw
    expect(stronaKolejki(b, a.id, perony)).toBe(1 - strona)
    m.g.run(20, () => t.status === 'jazda')
    expect(t.groups.find(q => q.from === b.id && q.to === a.id)?.count ?? 0).toBeGreaterThan(5)
  })

  it('tłum uczy się, z której strony naprawdę odjeżdża jego pociąg', () => {
    const m = dwutorowa()
    const t = pociag(m, m.a, ['sa105'], [m.a, m.b])
    m.b.waiting = {[m.a.id]: 5, [m.c.id]: 5}
    m.b.naprzeciw = [m.a.id]
    t.stops = [m.a.id, m.b.id, m.c.id]
    t.next = 2
    uczStrony(m.g.game, t, m.b, 1)
    const perony = peronyOf(m.g.game, m.b)
    expect(stronaKolejki(m.b, m.c.id, perony)).toBe(1)
    // Drugi kurs dowozi do C od razu, więc wygrywa ze stroną, z której jedzie się naokoło
    t.stops = [m.b.id, m.a.id, m.c.id]
    t.next = 1
    uczStrony(m.g.game, t, m.b, 0)
    expect(stronaKolejki(m.b, m.c.id, perony)).toBe(1)
    expect(stronaKolejki(m.b, m.a.id, perony)).toBe(0)
  })

  it('w kursie tam i z powrotem strona zależy od tego, w którą stronę pociąg teraz jedzie', () => {
    const m = laka()
    pas(m, 'tram', 20)
    pas(m, 'tram', 21)
    const [a, b, c] = [6, 20, 34].map(x => stawia(m, 'tram', x, 20)) as [Station, Station, Station]
    const perony = peronyOf(m.g.game, b)
    expect(perony).toHaveLength(2)
    b.waiting = {[a.id]: 3, [c.id]: 4}
    const jedzie = (next: number, wstecz: boolean): Train =>
      ({stops: [a.id, b.id, c.id], next, tryb: 'wahadlo', ...(wstecz && {wstecz: true})}) as unknown as Train
    uczStrony(m.g.game, jedzie(2, false), b, 0)
    uczStrony(m.g.game, jedzie(0, true), b, 1)
    expect([stronaKolejki(b, c.id, perony), stronaKolejki(b, a.id, perony)]).toEqual([0, 1])
  })

  it('pojedynczy tor ma jedną kolejkę jak dawniej', () => {
    const m = laka()
    pas(m, 'rail', 20)
    const s = stawia(m, 'rail', 20, 20)
    s.waiting = {5: 3}
    s.naprzeciw = [5]
    expect(stronaKolejki(s, 5, peronyOf(m.g.game, s))).toBe(0)
  })
})

describe('dodatki', () => {
  const dwa = (kind?: string): Laka & {a: Station; b: Station} => {
    const m = laka()
    pas(m, 'rail', 20)
    return {...m, a: stawia(m, 'rail', 7, 20), b: stawia(m, 'rail', 31, 20, kind)}
  }

  it('w stacyjce maszynista kosztuje połowę', () => {
    const m = dwa('rail-stacyjka')
    const t = pociag(m, m.b, ['sa105'], [])
    const before = m.p.money
    m.g.do(m.p, {t: 'zatrudnij', train: t.id, stops: [m.a.id, m.b.id]})
    expect(before - m.p.money).toBe(HIRE_COST / 2)
  })

  it('lista pociągów podaje cenę maszynisty z przystanku, na którym pociąg stoi', () => {
    const m = dwa('rail-stacyjka')
    const [tani, drogi] = [pociag(m, m.b, ['sa105'], []), pociag(m, m.a, ['sa105'], [])]
    const najem = new Map(listTrains(m.g.game, m.p).map(t => [t.id, t.najem]))
    expect([najem.get(tani.id), najem.get(drogi.id)]).toEqual([HIRE_COST / 2, HIRE_COST])
  })

  it('bilet z dworca zdrojowego jest droższy, a kiosk zarabia tylko na ruchu', () => {
    const paid = (kind: string): {bilety: number; razem: number} => {
      const m = dwa(kind)
      const t = pociag(m, m.b, ['sa105'], [m.b, m.a])
      m.a.waiting = {}
      const from = m.p.money
      t.groups = [{from: m.b.id, to: m.a.id, count: 20}]
      m.g.run(60, () => !t.groups.some(q => q.to === m.a.id))
      return {bilety: t.earned, razem: m.p.money - from}
    }
    expect(paid('rail-kurort').bilety).toBeGreaterThan(paid('rail-1').bilety * 1.1)
    const m = dwa('rail-zegar')
    const quiet = m.p.money
    m.g.run(30)
    expect(m.p.money).toBe(quiet)
  })

  it('pusty przystanek na żądanie pociąg mija, a machającego zabiera', () => {
    const m = laka(64)
    pas(m, 'rail', 20, 1, 62)
    const [a, z, b] = [stawia(m, 'rail', 6, 20), stawia(m, 'rail', 30, 20, 'rail-zadanie'), stawia(m, 'rail', 54, 20)]
    const t = pociag(m, a, ['sa105'], [a, z, b])
    const stal = (): boolean => m.g.run(60, () => t.status === 'stacja' && stationOf(m.g.game, t) !== a) && stationOf(m.g.game, t) === b
    expect(stal()).toBe(true)
    const again = laka(64)
    pas(again, 'rail', 20, 1, 62)
    const [a2, z2, b2] = [stawia(again, 'rail', 6, 20), stawia(again, 'rail', 30, 20, 'rail-zadanie'), stawia(again, 'rail', 54, 20)]
    z2.waiting = {[b2.id]: 2}
    const t2 = pociag(again, a2, ['sa105'], [a2, z2, b2])
    expect(again.g.run(60, () => t2.status === 'stacja' && stationOf(again.g.game, t2) === z2)).toBe(true)
  })

  it('węzeł przesadza część wysiadających na sąsiedni przystanek innej linii', () => {
    const m = laka()
    pas(m, 'tram', 20)
    pas(m, 'rail', 26)
    const w = m.g.world
    const [a, b] = [stawia(m, 'tram', 6, 20), stawia(m, 'tram', 28, 20, 'tram-wezel')]
    const [c, d] = [stawia(m, 'rail', 28, 26), stawia(m, 'rail', 5, 26)]
    // Przy kolei nikt nie mieszka: jest tylko pomnik, więc każdy czekający przyszedł z tramwaju
    w.addBuilding({id: w.newId(), type: 'blok', x: d.x, y: d.y + 6, turn: 0, town: null, owner: m.p.id, stock: {}, staff: 1, people: 200})
    m.g.put(m.p, a.x, a.y + 2)
    const t = w.trains.get(m.g.do(m.p, {t: 'kup-pociag', vehicle: 'lodz-5n', station: a.id}).id!)!
    m.g.do(m.p, {t: 'zatrudnij', train: t.id, stops: [a.id, b.id]})
    t.groups = [{from: a.id, to: b.id, count: 30}]
    m.g.run(40)
    expect(Object.values(c.waiting).reduce((sum, n) => sum + n, 0)).toBeGreaterThan(3)
  })

  it('ładny dworzec sam przyciąga turystów', () => {
    const m = dwa('rail-skrzydla')
    expect(wonders(m.g.game, m.b) - wonders(m.g.game, {x: m.b.x, y: m.b.y})).toBe(24)
  })
})

describe('przystanek autobusowy', () => {
  it('staje przy prawym krawężniku i obsługuje obie strony ulicy', () => {
    const m = laka()
    pas(m, 'bus', 20)
    const s = stawia(m, 'bus', 12, 20)
    expect(s.side).toBe((s.axis + 2) % 8)
    const [tu, tam] = postoje(m.g.world, s)
    expect([tu!.dokad, tam!.dokad].toSorted()).toEqual([2, 6])
    expect([tam!.x, tam!.y]).toEqual([s.x, s.y])
    // Kto pokaże kierunek, dostaje przystanek po tamtej stronie
    expect(stawia(m, 'bus', 28, 20, 'bus-pks', 6)).toMatchObject({axis: 6, side: 0})
  })

  it('przy szerokiej alei trafia pod krawężnik, choćby kliknięto w środek, a przy jednokierunkowej ma jedną stronę', () => {
    const m = laka()
    for (const y of [20, 21]) pas(m, 'bus', y)
    const aleja = PRZEKROJE.find(q => q.key === '2+2')!
    for (let x = 1; x <= 38; x++)
      for (const kol of [0, 1]) m.g.world.setPasy(m.x + x, m.y + 20 + kol, zapisz({rola: 'prosta', przekroj: aleja, dir: 2, kol}))
    const s = stawia(m, 'bus', 15, 20, 'bus-zatoka', 2)
    expect(s).toMatchObject({...at(m, 15, 21), side: 4})
    expect(naPrzeciw(m.g.world, s)).toEqual(at(m, 15, 20))
    pas(m, 'bus', 30)
    const jedna = PRZEKROJE.find(q => q.key === 'jedno')!
    for (let x = 1; x <= 38; x++) m.g.world.setPasy(m.x + x, m.y + 30, zapisz({rola: 'prosta', przekroj: jedna, dir: 6, kol: 0}))
    const one = stawia(m, 'bus', 15, 30)
    expect(one).toMatchObject({axis: 6, side: 0})
    expect(postoje(m.g.world, one)).toHaveLength(1)
  })

  it('na drodze o trzech pasach nie ma chodnika, więc nie ma i przystanku', () => {
    const m = laka()
    const [trzy, jedna] = ['2+1', 'jedno'].map(k => PRZEKROJE.find(q => q.key === k)!)
    const droga = (y: number, przekroj: (typeof PRZEKROJE)[number], dir: 2 | 6) =>
      Array.from({length: 38}, (_, x) => ({
        x: m.x + 1 + x,
        y: m.y + y,
        road: 0b01000100,
        surface: 4,
        pasy: zapisz({rola: 'prosta', przekroj, dir, kol: 0})
      }))
    pas(m, 'bus', 20)
    pas(m, 'bus', 30)
    for (const z of droga(20, trzy!, 2)) m.g.world.setPasy(z.x, z.y, z.pasy)
    expect(m.g.refusal(m.p, {t: 'stacja', layer: 'bus', ...at(m, 15, 20)})).toMatch(/chodnik/)
    const s = stawia(m, 'bus', 15, 30, undefined, 2)
    // Nikt nie zabierze chodnika spod stojącego przystanku ani nie puści ulicy pod prąd
    expect(() => pilnujPrzystankow(m.g.game, droga(30, trzy!, 2))).toThrow()
    expect(() => pilnujPrzystankow(m.g.game, droga(30, jedna!, 6))).toThrow()
    expect(() => pilnujPrzystankow(m.g.game, droga(30, jedna!, 2))).not.toThrow()
    expect(s.axis).toBe(2)
  })

  it('nie staje na skrzyżowaniu, przejeździe ani w polu', () => {
    const m = laka()
    pas(m, 'bus', 20)
    const w = m.g.world
    for (let y = 12; y < 28; y++) {
      w.link('road', m.x + 20, m.y + y, 4)
      w.setTile('surface', m.x + 20, m.y + y, 4)
    }
    for (let y = 12; y < 28; y++) w.link('rail', m.x + 30, m.y + y, 4)
    const nie = (x: number, y: number, type?: string): string =>
      m.g.refusal(m.p, {t: 'stacja', layer: 'bus', ...at(m, x, y), ...(type && {type})})
    expect(nie(20, 20)).toContain('skrzyżowaniu')
    expect(nie(30, 20)).toContain('przejeździe')
    expect(nie(10, 5)).toContain('przy drodze')
    // Długi nie zmieści się tuż obok skrzyżowania, a słupek już tak
    expect(nie(21, 20, 'bus-zatoka')).toContain('skrzyżowaniu')
    stawia(m, 'bus', 22, 20)
  })

  it('w tunelu nie staje żaden przystanek', () => {
    const m = laka()
    for (const [i, layer] of WARSTWY.entries()) pas(m, layer, 10 + i * 8)
    const {kind} = m.g.world
    vi.spyOn(m.g.world, 'kind').mockImplementation((x, y) => (x === m.x + 20 ? Terrain.MOUNTAIN : kind.call(m.g.world, x, y)))
    for (const [i, layer] of WARSTWY.entries()) {
      expect(m.g.refusal(m.p, {t: 'stacja', layer, ...at(m, 20, 10 + i * 8)}), layer).toBe('W tunelu nikt nie czeka')
      expect(stawia(m, layer, 24, 10 + i * 8).layer).toBe(layer)
    }
  })

  it('drogi spod przystanku nikt nie zerwie ani nie przetnie', () => {
    const m = laka()
    const droga = Array.from({length: 30}, (_, i): [number, number] => [m.x + 4 + i, m.y + 20])
    m.g.do(m.p, {t: 'droga', path: droga, kind: 4})
    const s = stawia(m, 'bus', 18, 20)
    expect(m.g.refusal(m.p, {t: 'zburz-droge', tiles: [[s.x, s.y]]})).toContain(s.name)
    const cross = Array.from({length: 7}, (_, i): [number, number] => [s.x, m.y + 17 + i])
    expect(m.g.refusal(m.p, {t: 'droga', path: cross, kind: 4})).toBeTruthy()
    // Lepsza nawierzchnia nikomu nie przeszkadza
    m.g.do(m.p, {t: 'droga', path: droga, kind: 5})
    m.g.do(m.p, {t: 'zburz-stacje', id: s.id})
    m.g.do(m.p, {t: 'zburz-droge', tiles: [[s.x, s.y]]})
  })

  it('zna przystanki, do których prowadzi droga, i zapomina o nich, gdy ktoś ją zerwie', () => {
    const m = laka()
    const {network} = m.g.game
    const droga = Array.from({length: 34}, (_, i): [number, number] => [m.x + 2 + i, m.y + 20])
    m.g.do(m.p, {t: 'droga', path: droga, kind: 4})
    const [a, b] = [stawia(m, 'bus', 5, 20), stawia(m, 'bus', 31, 20)]
    const net = (s: Station): number => network.component('bus', s.x, s.y)
    const razem = (): boolean => net(a) === net(b)
    expect(m.g.run(5, razem)).toBe(true)
    m.g.do(m.p, {t: 'zburz-droge', tiles: [[m.x + 18, m.y + 20]]})
    expect(m.g.run(5, () => !razem())).toBe(true)
    m.g.do(m.p, {t: 'droga', path: droga.slice(14, 19), kind: 4})
    expect(m.g.run(5, razem)).toBe(true)
  })
})

describe('przystanek, który ktoś przestawia', () => {
  /** Trzy przystanki na jednym torze i pociąg z kursem przez wszystkie */
  function linia(): Laka & {a: Station; b: Station; c: Station; t: Train} {
    const m = laka(64)
    pas(m, 'rail', 20, 1, 62)
    const [a, b, c] = [8, 30, 52].map(x => stawia(m, 'rail', x, 20)) as [Station, Station, Station]
    b.name = 'Środek'
    return {...m, a, b, c, t: pociag(m, a, ['sa105'], [a, b, c])}
  }
  const dymki = (m: Laka): string[] => m.g.sent.flatMap(s => (s.event[0] === 'dymek' ? [say(s.event[1].text)] : []))

  it('przebudowa zostawia numer, nazwę, kolejkę i miejsce w kursach, także gdy peron robi się dłuższy i znowu krótszy', () => {
    const m = linia()
    const {b, t} = m
    b.waiting = {[m.c.id]: 7}
    b.cargo = {wegiel: 3}
    const przed = [...t.stops]
    const rodzaje = new Set([stopTypeOf(b).id])
    const dlugosci = new Set([stopTypeOf(b).long])
    // Po kolei przez wszystkie przebudowy, do których stąd się dojdzie i które się tu zmieszczą
    for (let i = 0; i < 12; i++) {
      const to = stopTypeOf(b).into.find(id => !rodzaje.has(id) && !STOPS.get(id)!.uklad)
      if (!to) break
      m.g.put(m.p, b.x, b.y + 3)
      m.g.do(m.p, {t: 'ulepsz-stacje', id: b.id, to})
      rodzaje.add(to)
      dlugosci.add(stopTypeOf(b).long)
      expect(m.g.world.stations.get(b.id)).toBe(b)
      expect(b).toMatchObject({name: 'Środek', waiting: {[m.c.id]: 7}, cargo: {wegiel: 3}})
      expect(t.stops).toEqual(przed)
    }
    expect(rodzaje.size).toBeGreaterThan(2)
    expect(dlugosci.size).toBeGreaterThan(1)
    // A pociąg dalej na nim staje i zabiera ludzi
    expect(m.g.run(180, () => t.status === 'stacja' && stationOf(m.g.game, t) === b)).toBe(true)
    expect(m.g.run(60, () => t.groups.some(q => q.from === b.id && q.to === m.c.id))).toBe(true)
  })

  it('zwykłe zburzenie wyjmuje go z kursu i mówi, z czyjego', () => {
    const m = linia()
    m.g.put(m.p, m.b.x, m.b.y + 2)
    m.g.do(m.p, {t: 'zburz-stacje', id: m.b.id})
    expect(m.t.stops).toEqual([m.a.id, m.c.id])
    expect(dymki(m)).toContain(`Przystanek Środek wypada z kursu: ${m.t.name}.`)
    expect(m.g.run(180, () => m.t.status === 'stacja' && stationOf(m.g.game, m.t) === m.c)).toBe(true)
  })

  it('nowy postawiony zaraz obok przejmuje nazwę, kolejkę i miejsce w kursie', () => {
    const m = linia()
    m.b.waiting = {[m.a.id]: 4}
    m.g.put(m.p, m.b.x, m.b.y + 2)
    m.g.do(m.p, {t: 'zburz-stacje', id: m.b.id})
    m.g.run(20)
    const nowy = stawia(m, 'rail', 34, 20)
    expect(nowy.id).not.toBe(m.b.id)
    expect(nowy.name).toBe('Środek')
    expect(nowy.waiting[m.a.id]).toBe(4)
    expect(m.t.stops).toEqual([m.a.id, nowy.id, m.c.id])
    expect(m.g.run(180, () => m.t.status === 'stacja' && stationOf(m.g.game, m.t) === nowy)).toBe(true)
  })

  it('kurs w kółko, który mija ten sam przystanek dwa razy, wraca dokładnie taki sam', () => {
    const m = linia()
    m.g.do(m.p, {t: 'zatrudnij', train: m.t.id, stops: [m.a, m.b, m.c, m.b].map(s => s.id)})
    m.g.put(m.p, m.c.x, m.c.y + 2)
    m.g.do(m.p, {t: 'zburz-stacje', id: m.c.id})
    const nowy = stawia(m, 'rail', 49, 20)
    expect(m.t.stops).toEqual([m.a, m.b, nowy, m.b].map(s => s.id))
  })

  it('dwa przestawione naraz wracają w tej samej kolejności, a po czasie, daleko albo po ułożeniu kursu od nowa już nie', () => {
    const m = linia()
    const zburz = (s: Station): void => {
      m.g.put(m.p, s.x, s.y + 2)
      m.g.do(m.p, {t: 'zburz-stacje', id: s.id})
    }
    zburz(m.a)
    zburz(m.b)
    const b = stawia(m, 'rail', 33, 20)
    const a = stawia(m, 'rail', 12, 20)
    expect(m.t.stops).toEqual([a.id, b.id, m.c.id])

    // Za daleko
    zburz(b)
    const daleko = stawia(m, 'rail', 60, 20)
    expect(daleko.name).not.toBe('Środek')
    expect(m.t.stops).toEqual([a.id, m.c.id])
    // Gracz sam ułożył kurs, więc nowy przystanek dostaje tylko nazwę
    m.g.run(30, () => m.t.status === 'stacja')
    m.g.do(m.p, {t: 'zatrudnij', train: m.t.id, stops: [m.c.id, a.id]})
    const nazwa = stawia(m, 'rail', 31, 20)
    expect(nazwa.name).toBe('Środek')
    expect(m.t.stops).toEqual([m.c.id, a.id])
    // Po pięciu minutach nikt już nie pamięta
    zburz(nazwa)
    m.g.run(310)
    expect(stawia(m, 'rail', 31, 20).name).not.toBe('Środek')
  })
})

/** Czego `DX` nie sprawdzi: peron leży po stronie `side` */
it('peron leży tam, gdzie pokazuje strona', () => {
  const s = {layer: 'rail' as const, x: 0, y: 0, axis: 2 as Dir, side: 4 as Dir, level: 1, type: 'rail-zegar'}
  const ys = new Set(obrys(s).map(q => q.y))
  expect(ys).toEqual(new Set([DY[4], 2 * DY[4]]))
  expect(DX[4]).toBe(0)
})
