import {describe, expect, it} from 'vitest'
import {START_MONEY} from '../src/shared/balance.ts'
import {CHATY} from '../src/shared/catalog/budynki/chaty.ts'
import {FIND_MS, findOf, findsIn} from '../src/shared/finds.ts'
import {distance} from '../src/shared/geo.ts'
import {GOALS} from '../src/shared/goals.ts'
import {plotAt, priceOf} from '../src/shared/ziemia.ts'
import {figureOf, lookKey} from '../src/client/render/chars/figure.ts'
import {CLOTHES_CUTS} from '../src/client/render/chars/kroje-ubran.ts'
import {CUTS} from '../src/client/render/chars/ubrania.ts'
import {probki} from '../studio/probki.ts'
import {type Garment, GARMENT_LIST, garment} from '../src/shared/catalog/ubrania.ts'
import {affordableWear} from '../src/shared/catalog/rzeczy.ts'
import {cleanLook, headOnly, isHuman, OUTFITS} from '../src/shared/characters.ts'
import {
  BEARDS,
  BODIES,
  BODY_FREE_LEVEL,
  type BodyId,
  bodyPrice,
  CAVE_WEAR,
  cleanHuman,
  DEFAULT_HUMAN,
  FACES,
  HAIR_COLORS,
  HAIRS,
  type HumanLook,
  putOn,
  SKINS,
  type Wear
} from '../src/shared/ludzie.ts'
import type {Player} from '../src/server/types.ts'
import {TestGame} from './pomoc.ts'

const keys = <T extends string>(o: Record<T, unknown>): T[] => Object.keys(o) as T[]
const human = (over: Partial<HumanLook> = {}): HumanLook => ({...DEFAULT_HUMAN, ...over})
const triangles = (look: HumanLook, light = false): number => {
  const f = figureOf(look)
  return (light ? f.lite : f.model).geometry.getAttribute('position').count / 3
}

describe('wygląd człowieka z sieci', () => {
  it('człowiek zostaje człowiekiem, a zwierzę zwierzęciem', () => {
    expect(isHuman(cleanLook(human({skin: 4})))).toBe(true)
    expect(isHuman(cleanLook({animal: 'lis'}))).toBe(false)
  })

  it('śmieci zamienia na to, co było, zamiast wywracać serwer', () => {
    const now = human({skin: 3, hair: 'krotkie'})
    for (const bad of [
      null,
      7,
      'x',
      [],
      {body: 'kula', skin: -1, face: 1.5, hair: '__proto__', hairColor: 1e9, beard: {}, wear: 'u:tshirt'}
    ])
      expect({...cleanHuman(bad, now), wear: CAVE_WEAR}).toEqual(now)
  })

  it('nie zakłada spodni na głowę ani niczego, czego nie ma', () => {
    expect(cleanHuman({wear: {glowa: 'u:jeansy', nogi: 'u:jeansy', tors: 'u:nie-ma', rece: 5}}).wear).toEqual({nogi: 'u:jeansy'})
  })

  it('skóra zdejmuje koszulkę i spodnie, a koszulka zdejmuje skórę', () => {
    const shirt = putOn(CAVE_WEAR, garment('u:tshirt')!)
    expect(shirt).toEqual({tors: 'u:tshirt'})
    expect(putOn(putOn(shirt, garment('u:jeansy')!), garment('u:skora-mamuta')!)).toEqual(CAVE_WEAR)
  })

  it('skóra mamuta jest za darmo, a reszta tylko z szafy', () => {
    expect(affordableWear({tors: 'u:tshirt'}, [], CAVE_WEAR)).toEqual(CAVE_WEAR)
    expect(affordableWear({tors: 'u:tshirt'}, ['u:tshirt'], CAVE_WEAR)).toEqual({tors: 'u:tshirt'})
  })
})

describe('lustro', () => {
  const fresh = (): {g: TestGame; p: Player} => {
    const g = new TestGame()
    return {g, p: g.game.join('ala', {name: 'ala', look: DEFAULT_HUMAN})}
  }

  it('na początku zmienia ciało za darmo, a potem za drobną opłatą, i nie rusza ubrania', () => {
    const {g, p} = fresh()
    g.do(p, {t: 'cialo', look: {...DEFAULT_HUMAN, hair: 'irokez'}})
    expect(p).toMatchObject({money: 0, look: {hair: 'irokez', wear: CAVE_WEAR}})
    p.level = BODY_FREE_LEVEL + 1
    expect(g.refusal(p, {t: 'cialo', look: {...DEFAULT_HUMAN, hair: 'afro'}})).toMatch(/Brakuje/)
    expect(p.look).toMatchObject({hair: 'irokez'})
    p.money = 100
    g.do(p, {t: 'cialo', look: {...DEFAULT_HUMAN, hair: 'afro', wear: {glowa: 'hat:korona'}} as HumanLook})
    expect(p).toMatchObject({money: 100 - bodyPrice(p.level), look: {hair: 'afro', wear: CAVE_WEAR}})
    expect(g.refusal(p, {t: 'cialo', look: {...DEFAULT_HUMAN, hair: 'afro'}})).toMatch(/ta sama osoba/)
  })

  it('kto już zarabia, nie ominie opłaty, wchodząc do gry od nowa', () => {
    const {g, p} = fresh()
    p.level = BODY_FREE_LEVEL + 1
    g.game.leave(p.id)
    g.game.join('ala', {name: 'Ala', look: {...DEFAULT_HUMAN, skin: 9}, edited: true})
    expect(p).toMatchObject({name: 'Ala', look: {skin: DEFAULT_HUMAN.skin}})
  })
})

describe('pierwsza minuta', () => {
  it('zaczyna się od zera, a o kilkanaście kroków leży dość, żeby kupić działkę i coś na niej postawić', () => {
    for (const seed of [1, 2, 3, 2026]) {
      const g = new TestGame(undefined, seed)
      const p = g.game.join('nowy', {name: 'nowy', look: DEFAULT_HUMAN})
      expect(p.money).toBe(START_MONEY)
      const [x, y] = [Math.floor(p.x), Math.floor(p.y)]
      const plots = [-12, -8, -4, 0, 4, 8, 12].flatMap(dx =>
        [-12, -8, -4, 0, 4, 8, 12].flatMap(dy => priceOf(g.world, plotAt(x + dx, y + dy)) ?? [])
      )
      // Cały rok: zimą też nikt nie może utknąć bez grosza
      for (let k = 0; k < 16; k++) {
        const near = findsIn(g.world, g.world.gen.seed, x - 32, y - 32, x + 32, y + 32, g.now + k * FIND_MS)
          .toSorted((a, b) => distance(x, y, a.x, a.y) - distance(x, y, b.x, b.y))
          .slice(0, GOALS[0]!.count)
        expect(near.length, `ziarno ${seed}, rozdanie ${k}`).toBe(GOALS[0]!.count)
        const purse = near.reduce((sum, f) => sum + findOf(f.find).price, 0) + GOALS[0]!.reward
        const left = purse - Math.min(...plots)
        expect(left, 'po działce').toBeGreaterThanOrEqual(0)
        expect(left + GOALS[1]!.reward, 'na dach').toBeGreaterThan(Math.min(...CHATY.map(b => b.price ?? Infinity)))
      }
    }
  })
})

/** Rzeźbienie setek postaci trwa, a na zajętym komputerze jeszcze dłużej */
const LONG = 60_000

describe('postać człowieka', () => {
  it(
    'każda sylwetka, twarz, fryzura i broda daje się wyrzeźbić w budżecie',
    () => {
      const looks = [
        ...keys(BODIES).map(body => human({body})),
        ...FACES.map((_, face) => human({face})),
        ...keys(HAIRS).map(hair => human({hair})),
        ...keys(BEARDS).map(beard => human({beard})),
        ...SKINS.map((_, skin) => human({skin})),
        ...HAIR_COLORS.map((_, hairColor) => human({hairColor}))
      ]
      for (const look of looks) {
        const count = triangles(look)
        expect(count, lookKey(look)).toBeGreaterThan(1000)
        expect(count, lookKey(look)).toBeLessThan(4600)
        expect(triangles(look, true), lookKey(look)).toBeLessThan(count * 0.75)
      }
    },
    LONG
  )

  it(
    'każdy krój leży na każdej sylwetce i nie ma dziur w liczbach',
    () => {
      expect(probki.map(g => g.cut).filter(cut => !CUTS[cut])).toEqual([])
      expect(Object.keys(CLOTHES_CUTS).filter(cut => !garment(`k:${cut}`))).toEqual([])
      const wearable: Garment[] = [
        ...probki,
        // Jedno ubranie na krój, bo cały katalog z nadrukami sprawdza ubrania.test.ts
        ...new Map(GARMENT_LIST.filter(g => CUTS[g.cut]).map(g => [g.cut, g])).values(),
        ...keys(OUTFITS).flatMap(id => garment(`outfit:${id}`) ?? [])
      ]
      for (const g of wearable)
        for (const body of keys(BODIES)) {
          const look = human({body: body as BodyId, wear: putOn({}, g)})
          const at = figureOf(look).model.geometry.getAttribute('position').array
          expect(at.every(Number.isFinite), `${g.id} ${body}`).toBe(true)
          expect(at.length / 9, `${g.id} ${body}`).toBeLessThan(5400)
        }
    },
    LONG
  )

  it(
    'ubrany na cebulkę też mieści się w budżecie, a z daleka jest dużo lżejszy',
    () => {
      const sets = [
        'kaptur bojowki plaszcz',
        'sweter dres futro',
        'koszula eleganckie marynarka',
        'bluza spodnica puchowka',
        'polo dzwony ramoneska'
      ]
      for (const set of [...sets, 'suknia peleryna', 'ogrodniczki kurtka'])
        for (const body of keys(BODIES)) {
          const wear = set.split(' ').reduce<Wear>((w, cut) => putOn(w, garment(`k:${cut}`)!), {glowa: 'u:czapka', stopy: 'u:trampki'})
          const look = human({body, wear, hair: 'warkocze'})
          expect(triangles(look), `${set} ${body}`).toBeLessThan(5400)
          expect(triangles(look, true), `${set} ${body}`).toBeLessThan(triangles(look) * 0.75)
        }
    },
    LONG
  )

  it('zapięta kurtka chowa to, co pod nią, zamiast rysować dwa razy', () => {
    const alone = triangles(human({wear: {wierzch: 'k:kurtka', nogi: 'k:jeansy'}}))
    const over = triangles(human({wear: {wierzch: 'k:kurtka', nogi: 'k:jeansy', tors: 'k:tshirt'}}))
    expect(over - alone).toBeLessThan(120)
  })

  it('stoi na ziemi, a nie pod nią', () => {
    for (const body of keys(BODIES)) {
      const {geometry} = figureOf(human({body, wear: {}})).model
      geometry.computeBoundingBox()
      const box = geometry.boundingBox!
      expect(box.min.y, body).toBeGreaterThan(-0.004)
      expect(box.min.y, body).toBeLessThan(0.01)
    }
  })

  it('na portrecie samej głowy zmiana spodni niczego nie zmienia', () => {
    const wear: Wear = {glowa: 'u:czapka', nogi: 'u:jeansy'}
    expect(lookKey(headOnly(human({wear})))).toBe(lookKey(headOnly(human({wear: {glowa: 'u:czapka'}}))))
  })
})
