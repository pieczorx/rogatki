import {describe, expect, it} from 'vitest'
import {figureOf} from '../src/client/render/chars/figure.ts'
import {CUTS, loneGarment} from '../src/client/render/chars/ubrania.ts'
import {MODA} from '../src/shared/catalog/budynki/moda.ts'
import {BUILDING_LIST} from '../src/shared/catalog/buildings.ts'
import {BRAND_LIST, BRANDS, STYLE_MAREK, znakMarki} from '../src/shared/catalog/marki.ts'
import {isBoutique, ITEMS, SHELVES} from '../src/shared/catalog/rzeczy.ts'
import {type Garment, GARMENT_LIST, garment, SLOT_OF, WIESZAKI, zestawyW} from '../src/shared/catalog/ubrania.ts'
import {ZESTAWY} from '../src/shared/catalog/ubrania/zestawy.ts'
import en from '../src/shared/i18n/en/index.ts'
import {COUNTRIES} from '../src/shared/kraje.ts'
import {BODIES, type BodyId, DEFAULT_HUMAN, type HumanLook, putOn, SLOTS} from '../src/shared/ludzie.ts'
import {ochrona} from '../src/shared/skutki.ts'
import {TestGame} from './pomoc.ts'
import {steps} from './sklepy-pomoc.ts'

const twice = (list: readonly string[]): string[] => list.filter((x, i) => list.indexOf(x) !== i)
const human = (over: Partial<HumanLook> = {}): HumanLook => ({...DEFAULT_HUMAN, ...over})
/** Pierwsze ubranie z każdej odmiany, bo pięćset razy pięć sylwetek to już minuty */
const firstOf = (key: (g: Garment) => string | undefined): Garment[] => {
  const seen = new Set<string | undefined>([undefined])
  return GARMENT_LIST.filter(g => !seen.has(key(g)) && seen.add(key(g)))
}

describe('marki', () => {
  it('jest ich dość z Polski i z kilkudziesięciu krajów', () => {
    expect(BRAND_LIST.length).toBeGreaterThanOrEqual(80)
    expect(BRAND_LIST.filter(b => b.country === 'pl').length).toBeGreaterThanOrEqual(25)
    expect(new Set(BRAND_LIST.map(b => b.country)).size).toBeGreaterThanOrEqual(36)
  })

  it('każda ma flagę, styl, znak w kwadracie i własny żart', () => {
    expect(twice(BRAND_LIST.map(b => b.id))).toEqual([])
    expect(twice(BRAND_LIST.map(b => b.joke))).toEqual([])
    for (const b of BRAND_LIST) {
      expect(COUNTRIES, b.id).toContain(b.country)
      expect(STYLE_MAREK, b.id).toHaveProperty(b.styl)
      const parts = znakMarki(b.znak)
      expect(parts.length, b.id).toBeGreaterThan(0)
      for (const {p} of parts) for (const [x, y] of p) expect(Math.max(Math.abs(x), Math.abs(y)), b.id).toBeLessThan(12)
    }
  })
})

describe('ubrania', () => {
  it('jest ich co najmniej pięćset, na każde miejsce, a trzecia część kosztuje grosze', () => {
    expect(GARMENT_LIST.length).toBeGreaterThanOrEqual(500)
    for (const slot of SLOTS) expect(GARMENT_LIST.filter(g => g.slot === slot).length, slot).toBeGreaterThanOrEqual(12)
    expect(GARMENT_LIST.filter(g => g.price <= 50).length).toBeGreaterThan(GARMENT_LIST.length * 0.3)
    expect(Math.max(...GARMENT_LIST.map(g => g.price))).toBeGreaterThan(100_000)
  })

  it('żadna nazwa ani żart się nie powtarza, a marka i krój istnieją', () => {
    expect(twice(GARMENT_LIST.map(g => g.id))).toEqual([])
    expect(twice(GARMENT_LIST.map(g => g.name))).toEqual([])
    expect(twice(GARMENT_LIST.map(g => g.joke))).toEqual([])
    for (const g of GARMENT_LIST) {
      expect(g.slot, g.id).toBe(SLOT_OF[g.cut])
      expect(
        g.colors.every(c => /^#[0-9a-f]{6}$/i.test(c)),
        g.id
      ).toBe(true)
      if (g.brand) expect(BRANDS.has(g.brand), `${g.id}: ${g.brand}`).toBe(true)
    }
  })

  it('wszystko po angielsku', () => {
    const texts = [...BRAND_LIST, ...GARMENT_LIST, ...ZESTAWY, ...MODA].flatMap(x => [x.name, x.joke ?? ''])
    expect([...texts, ...Object.values(STYLE_MAREK)].filter(t => t && !Object.hasOwn(en, t))).toEqual([])
  })

  it('na jednej półce po angielsku nic nie nazywa się tak samo', () => {
    const dict: Record<string, string> = en
    for (const list of [BRAND_LIST, GARMENT_LIST, BUILDING_LIST])
      expect(twice(list.map(x => (dict[x.name] ?? x.name).toLowerCase()))).toEqual([])
  })

  it('puchówka grzeje, a kalosze nie przemakają', () => {
    const of = (id: string): {warm: number; wet: number} => ochrona([garment(`u:${id}`)!])
    expect(of('puch-pepko').warm).toBeGreaterThan(0.5)
    expect(of('kalo-ogrod').wet).toBeGreaterThan(0.3)
    expect(of('kska-janusz').warm).toBeGreaterThan(of('klap-kupota').warm)
    for (const g of GARMENT_LIST) for (const n of [g.warm ?? 0, g.wet ?? 0]) expect(n >= 0 && n <= 1, g.id).toBe(true)
  })
})

describe('sklepy z ubraniami', () => {
  it('jest ich co najmniej czternaście i w każdym wisi co najmniej tuzin rzeczy', () => {
    expect(MODA.length).toBeGreaterThanOrEqual(14)
    for (const {id} of MODA) {
      expect(WIESZAKI[id]?.length ?? 0, id).toBeGreaterThanOrEqual(12)
      expect(isBoutique(id), id).toBe(true)
    }
  })

  it('każde płatne ubranie gdzieś wisi, a w ciucholandzie ubiera się za drobne', () => {
    const sold = new Set(Object.values(WIESZAKI).flat())
    expect(GARMENT_LIST.filter(g => g.price > 0 && !sold.has(g.id)).map(g => g.id)).toEqual([])
    for (const slot of ['tors', 'nogi', 'stopy'])
      expect(
        Math.min(
          ...SHELVES.ciucholand!.map(id => garment(id)!)
            .filter(g => g.slot === slot)
            .map(g => g.price)
        ),
        slot
      ).toBeLessThan(10)
  })

  it('zestaw wisi cały w swoim sklepie i nie zakłada dwóch rzeczy w jedno miejsce', () => {
    expect(ZESTAWY.length).toBeGreaterThanOrEqual(20)
    for (const {sklep} of ZESTAWY)
      for (const z of zestawyW(sklep)) {
        for (const id of z.items) expect(SHELVES[sklep], `${z.id}: ${id}`).toContain(id)
        const wear = z.items.reduce((w, id) => putOn(w, garment(id)!), {})
        expect(Object.keys(wear).length, z.id).toBe(z.items.length)
      }
  })

  it('kupione ubranie trafia do szafy i na grzbiet, a drugi raz się go nie kupi', () => {
    const g = new TestGame()
    const ala = g.join('ala')
    const place = steps.addShop(g, 'ciucholand', null)
    const shop = place.id
    g.put(ala, place.x - 1, place.y)
    const cheap = ITEMS.get('u:kska-janusz')!
    ala.money = cheap.price
    g.do(ala, {t: 'kup', shop, item: cheap.id, count: 1})
    expect(ala.money).toBe(0)
    expect(ala.wardrobe).toContain(cheap.id)
    g.game.setProfile(ala.id, {name: 'ala', look: {...DEFAULT_HUMAN, wear: {stopy: cheap.id}}})
    expect(ala.look).toMatchObject({wear: {stopy: cheap.id}})
    ala.money = 1000
    expect(g.refusal(ala, {t: 'kup', shop, item: cheap.id, count: 1})).toMatch(/już masz/)
    expect(g.refusal(ala, {t: 'kup', shop, item: 'u:skora-mamuta', count: 1})).toBeTruthy()
  })
})

describe('szycie', () => {
  it('każdy krój ma swoją bryłę', () => {
    expect(
      firstOf(g => g.cut)
        .filter(g => !CUTS[g.cut])
        .map(g => g.cut)
    ).toEqual([])
  })

  it('każdy krój leży na każdej sylwetce', () => {
    for (const g of firstOf(k => k.cut).filter(k => CUTS[k.cut]))
      for (const body of Object.keys(BODIES) as BodyId[]) {
        const at = figureOf(human({body, wear: putOn({}, g)})).model.geometry.getAttribute('position').array
        expect(at.every(Number.isFinite), `${g.id} ${body}`).toBe(true)
        expect(at.length / 9, `${g.id} ${body}`).toBeLessThan(5400)
      }
  })

  it('każdy nadruk coś rysuje i nie psuje liczb', () => {
    const kind = (g: Garment): string | undefined => g.print?.replace(/^postac:.*|:.*/, '') || undefined
    for (const g of firstOf(k => (CUTS[k.cut] ? kind(k) : undefined))) {
      const {print: _, ...plain} = g
      const shape = loneGarment(human(), g)
      expect(shape.position.every(Number.isFinite), g.id).toBe(true)
      const bare = loneGarment(human(), plain)
      const same = [shape, bare].map(s => JSON.stringify([s.position.length, s.color, s.fx]))
      expect(same[0] === same[1], `${g.id} ${g.print}`).toBe(false)
    }
  })

  it('całe ubranie od stóp do głów mieści się w budżecie tłumu', () => {
    for (const z of ZESTAWY) {
      const wear = z.items.reduce((w, id) => putOn(w, garment(`u:${id}`)!), {})
      const f = figureOf(human({wear}))
      const count = (m: typeof f.model): number => m.geometry.getAttribute('position').count / 3
      expect(count(f.model), z.id).toBeLessThan(7500)
      expect(count(f.lite), z.id).toBeLessThan(2800)
    }
  })
})
