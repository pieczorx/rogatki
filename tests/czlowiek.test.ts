import {describe, expect, it} from 'vitest'
import {figureOf, lookKey} from '../src/client/render/chars/figure.ts'
import {CUTS} from '../src/client/render/chars/ubrania.ts'
import {type Garment, GARMENT_LIST, garment} from '../src/shared/catalog/ubrania.ts'
import {affordableWear} from '../src/shared/catalog/rzeczy.ts'
import {cleanLook, headOnly, isHuman, OUTFITS} from '../src/shared/characters.ts'
import {
  BEARDS,
  BODIES,
  type BodyId,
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

describe('postać człowieka', () => {
  it('każda sylwetka, twarz, fryzura i broda daje się wyrzeźbić w budżecie', () => {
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
  })

  it('każdy krój, który już jest, leży na każdej sylwetce i nie ma dziur w liczbach', () => {
    const wearable: Garment[] = [...GARMENT_LIST.filter(g => CUTS[g.cut]), ...keys(OUTFITS).flatMap(id => garment(`outfit:${id}`) ?? [])]
    for (const g of wearable)
      for (const body of keys(BODIES)) {
        const look = human({body: body as BodyId, wear: putOn({}, g)})
        const at = figureOf(look).model.geometry.getAttribute('position').array
        expect(at.every(Number.isFinite), `${g.id} ${body}`).toBe(true)
        expect(at.length / 9, `${g.id} ${body}`).toBeLessThan(5400)
      }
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
