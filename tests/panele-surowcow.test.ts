import {beforeEach, describe, expect, it} from 'vitest'
import {ui} from '../src/client/state.ts'
import {kosze, okragla, slupki} from '../src/client/ui/finanse.ts'
import {SKRZYNIE} from '../src/client/ui/skrzynie.ts'
import {
  czemuUtknal,
  dokadTowar,
  klopotSlownie,
  mojeTowary,
  obokRampy,
  oferty,
  odbiorcaObok,
  surowce,
  wolneNa
} from '../src/client/ui/surowce.ts'
import {stany} from '../src/client/transport.ts'
import {world} from '../src/client/world.ts'
import {buildingType} from '../src/shared/catalog/buildings.ts'
import {msg} from '../src/shared/i18n/tlumacz.ts'
import type {BuildingInfo, Me, StationInfo} from '../src/shared/protocol.ts'
import type {Minuta, StanMagazynu, StanZakladu} from '../src/shared/surowce.ts'
import type {StanTransportu} from '../src/shared/transport.ts'
import {zHurtowni, zMagazynu} from '../src/shared/zamawianie.ts'
import {Kraina} from './surowce-pomoc.ts'

const minuta = (t: number, plus: Minuta['plus'], minus: Minuta['minus'] = {}): Minuta => ({t, plus, minus})

describe('wykres zarobków', () => {
  it('ostatni słupek jest pełny, a niepełny zostaje na początku', () => {
    const m = [1, 2, 3, 4, 5].map(t => minuta(t, {bilety: t}))
    expect(kosze(m, 2).map(k => [k.od, k.do, k.plus])).toEqual([
      [1, 1, 1],
      [2, 3, 5],
      [4, 5, 9]
    ])
  })

  it('słupek mówi, na czym najwięcej wpadło i na co najwięcej wyszło', () => {
    const [k] = kosze([minuta(1, {bilety: 5, czynsz: 9}, {tory: 3}), minuta(2, {bilety: 6}, {kary: 2})], 5)
    expect(k!.naj).toEqual({plus: 'bilety', minus: 'tory'})
    expect(k!.plus - k!.minus).toBe(15)
  })

  it('bez minut nie ma słupków, a kategorie idą od największej', () => {
    expect(kosze([], 5)).toEqual([])
    expect(slupki({bilety: 10, towary: 40, inne: 0.4}).map(s => [s.co, s.czesc])).toEqual([
      ['towary', 1],
      ['bilety', 0.25]
    ])
  })

  it('skala jest okrągła i nigdy nie obcina największego słupka', () => {
    for (const n of [0, 1, 9, 11, 99, 101, 480, 1234, 9999, 123_456]) {
      expect(okragla(n)).toBeGreaterThanOrEqual(n)
      expect(okragla(n)).toBeLessThanOrEqual(Math.max(10, n * 2))
    }
  })
})

const magazyn = (id: number, type: string, x: number, stan: StanMagazynu['stan'], reszta: Partial<StanMagazynu> = {}): StanMagazynu => ({
  id,
  type,
  x,
  y: 0,
  nazwa: `M${id}`,
  stan,
  ustaw: {},
  przystanki: [],
  ...reszta
})
const zaklad = (type: string, x: number, reszta: Partial<StanZakladu> = {}): StanZakladu => ({
  id: 90,
  type,
  x,
  y: 0,
  nazwa: 'Z',
  stan: {},
  obsada: 1,
  tempo: 0,
  ...reszta
})
const stacja = (id: number, x: number): StationInfo => ({
  id,
  name: `S${id}`,
  layer: 'rail',
  x,
  y: 0,
  axis: 2,
  side: 0,
  level: 1,
  owner: 1,
  town: null,
  waiting: [],
  cargo: {}
})
const budynek = (id: number, type: string, x: number, owner = 1): BuildingInfo => ({id, type, x, y: 2, town: null, owner})

describe('panel surowców', () => {
  beforeEach(() => {
    world.reset(1)
    ui.me = {id: 1, x: 0, y: 0, depot: {drewno: 12}, zapasy: {wegiel: 500, drewno: 30}, bag: {}, items: {}} as unknown as Me
    surowce.value = null
  })

  it('kasa liczy magazyny razem ze składem podręcznym, a budulec stoi pierwszy', () => {
    expect(mojeTowary()).toEqual([
      {g: 'drewno', n: 42},
      {g: 'wegiel', n: 500}
    ])
  })

  it('oferta ma tę samą cenę co wspólny wzór, a magazyn nie odda więcej, niż ma', () => {
    const cel = magazyn(1, 'plac-skladowy', 0, {}, {hurt: ['drewno']})
    surowce.value = {magazyny: [cel, magazyn(2, 'plac-skladowy', 60, {deski: 25, drewno: 25})], zaklady: [], dostawy: []}
    const lista = oferty(cel, 'drewno', 40)
    expect(lista.find(o => o.z === 2)).toMatchObject({n: 25, koszt: zMagazynu(25, 60).koszt})
    expect(lista.find(o => o.z === null)).toMatchObject({n: 40, koszt: zHurtowni('drewno', 40).koszt})
    expect(lista[0]!.z).toBe(2)
    // Desek nikt obok nie przerabia, więc hurtownia ich tu nie wozi
    expect(oferty(cel, 'deski', 40).map(o => o.z)).toEqual([2])
    expect(oferty(cel, 'cegly', 40)).toEqual([])
  })

  it('zamówić da się tylko tyle, ile zmieści się po przyjeździe tego, co już jedzie', () => {
    const cel = magazyn(1, 'plac-skladowy', 0, {deski: 100}, {ustaw: {deski: {limit: 200}}})
    const skad = {hurtownia: true} as const
    const jedzie = {id: 5, player: 1, do: 1, goods: 'deski', n: 60, skad, x: 0, y: 0, wyjazd: 0, przyjazd: 1, koszt: 0} as const
    surowce.value = {magazyny: [cel], zaklady: [], dostawy: [jedzie]}
    expect(wolneNa(cel, 'deski')).toBe(40)
  })

  it('rampa zna tylko moje zakłady, i to te, z którymi coś ją łączy', () => {
    for (const b of [budynek(11, 'kopalnia', 3), budynek(12, 'huta', 3, 7), budynek(13, 'papowka', 3)]) world.putBuilding(b)
    expect(obokRampy(stacja(1, 0))).toEqual([])
    const trasa = (id: number): unknown => ({kierunek: 'tu', drugi: {id}})
    stany.set(1, {trasy: [trasa(11), trasa(12)], bramki: []} as unknown as StanTransportu)
    const obok = obokRampy(stacja(1, 0))
    stany.clear()
    expect(obok.map(b => b.type)).toEqual(['kopalnia'])
    expect(odbiorcaObok(obok, 'wegiel')).toBeUndefined()
  })

  it('wagon jedzie do pierwszego przystanku kursu, przy którym ktoś ten towar bierze', () => {
    for (const s of [stacja(1, 0), stacja(2, 100), stacja(3, 200)]) world.putStation(s)
    surowce.value = {magazyny: [magazyn(1, 'halda', 101, {})], zaklady: [zaklad('huta', 201)], dostawy: []}
    expect(dokadTowar({stops: [1, 2, 3], next: 2}, 'wegiel')).toBe(3)
    expect(dokadTowar({stops: [1, 2, 3], next: 0}, 'wegiel')).toBe(2)
    expect(dokadTowar({stops: [1, 2, 3], next: 0}, 'pierogi')).toBeNull()
  })

  it('wagon nie obiecuje przystanku, który towaru nie przyjmuje, także dalekiego', () => {
    for (const s of [stacja(1, 0), {...stacja(2, 100), nieBierze: ['wegiel' as const]}, stacja(3, 200)]) world.putStation(s)
    const wszedzie = {magazyny: [magazyn(1, 'halda', 101, {}, {przystanki: [2]})], zaklady: [zaklad('huta', 201)], dostawy: []}
    surowce.value = wszedzie
    expect(dokadTowar({stops: [1, 2, 3], next: 0}, 'wegiel')).toBe(3)
    expect(dokadTowar({stops: [1, 2, 3], next: 0}, 'ruda')).toBe(2)
    // Dalekiego przystanku klient nie ma w świecie, więc o odmowach mówi mu serwer razem ze spisem surowców
    world.removeStation(2)
    expect(dokadTowar({stops: [1, 2, 3], next: 0}, 'wegiel')).toBe(2)
    surowce.value = {...wszedzie, odmowy: {2: ['wegiel']}}
    expect(dokadTowar({stops: [1, 2, 3], next: 0}, 'wegiel')).toBe(3)
  })

  it('gdy winne jest ustawienie przystanku, przycisk otwiera jego panel, a nie budowę magazynu', () => {
    const powod = msg('Brakuje: {towar}. {odmowa}', {
      towar: msg('Ruda'),
      odmowa: msg('Przystanek {stacja} nie przyjmuje: {towar}. Zmienisz to w panelu przystanku.', {stacja: 'S2', towar: msg('Ruda')})
    })
    const z = zaklad('huta', 0, {klopot: {rodzaj: 'brak-surowca', goods: 'ruda', powod, stacja: 2}})
    // Przystanku spoza okolicy panel by nie pokazał, więc przycisk się nie pojawia
    expect(klopotSlownie(z)!.guzik?.napis).not.toBe('Otwórz przystanek')
    world.putStation(stacja(2, 0))
    const k = klopotSlownie(z)!
    expect(k.tekst).toBe('Brakuje rudy')
    expect(k.rada).toBe('Przystanek S2 nie przyjmuje: Ruda. Zmienisz to w panelu przystanku.')
    expect(k.guzik!.napis).toBe('Otwórz przystanek')
    k.guzik!.run()
    expect(ui.panel).toEqual({kind: 'stacja', id: 2})
    ui.panel = null
  })

  it('kłopot zakładu mówi, czego brakuje, i prowadzi do magazynu obok', () => {
    const z = zaklad('huta', 0, {klopot: {rodzaj: 'brak-surowca', goods: 'ruda'}})
    expect(klopotSlownie(z)!.tekst).toBe('Brakuje rudy')
    expect(klopotSlownie(z)!.guzik!.napis).toBe('Postaw magazyn')
    surowce.value = {magazyny: [magazyn(1, 'halda', 4, {}, {hurt: ['ruda']})], zaklady: [z], dostawy: []}
    expect(klopotSlownie(z)!.guzik!.napis).toBe('Zamów')
    expect(klopotSlownie(zaklad('huta', 0))).toBeNull()
  })

  it('rada przychodzi z serwera, a tytuł zostaje krótki', () => {
    const powod = msg('Brakuje: {towar}. Najbliżej ma to {kto}, {n} {n|pole|pola|pól} stąd. Połącz oba miejsca kursem.', {
      towar: msg('Ruda'),
      kto: 'Kopalnia rudy',
      n: 22
    })
    const k = klopotSlownie(zaklad('huta', 0, {klopot: {rodzaj: 'brak-surowca', goods: 'ruda', powod}}))!
    expect(k.tekst).toBe('Brakuje rudy')
    expect(k.rada).toBe('Najbliżej ma to Kopalnia rudy, 22 pola stąd. Połącz oba miejsca kursem.')
    const rampa = {id: 1, co: 'przystanek', goods: 'drewno', n: 14} as const
    expect(czemuUtknal({...rampa, powod: msg('{towar}: nikt tego nie chce.', {towar: msg('Drewno')})})).toBe('Nikt tego nie chce.')
  })

  it('serwer przyjmuje każdą ofertę z ekranu, a czego ekran nie proponuje, tego hurtownia nie przywiezie', () => {
    const g = new Kraina()
    g.budynek('hala-magazyn', 0, 0, {stock: {stal: 100}})
    g.budynek('hala-magazyn', 60, 0)
    g.budynek('maszynownia', 66, 0).staff = 0
    g.p.money = 1e6
    surowce.value = g.do(g.p, {t: 'surowce'}).surowce!
    const cel = surowce.value.magazyny[1]!
    expect(oferty(cel, 'kawa', 20)).toEqual([])
    expect(g.refusal(g.p, {t: 'zamow-towar', do: cel.id, z: null, goods: 'kawa', n: 20, price: 1e6})).toMatch(
      /zakład połączony z tym magazynem/
    )
    for (const [goods, ile] of [
      ['stal', 2],
      ['deski', 1]
    ] as const) {
      const lista = oferty(cel, goods, 20)
      expect(lista).toHaveLength(ile)
      for (const o of lista) {
        const kasa = g.p.money
        g.do(g.p, {t: 'zamow-towar', do: cel.id, z: o.z, goods, n: o.n, price: o.koszt})
        expect(kasa - g.p.money).toBe(o.koszt)
      }
    }
    surowce.value = g.do(g.p, {t: 'surowce'}).surowce!
    expect(wolneNa(surowce.value.magazyny[1]!, 'stal')).toBe(wolneNa(surowce.value.magazyny[1]!, 'kawa') - 40)
  })

  it('każdy zwykły towar ma własny obrazek', () => {
    const ksztalty = Object.values(SKRZYNIE).map(f => f())
    for (const s of ksztalty) expect(s.vertices).toBeGreaterThan(30)
    expect(new Set(ksztalty.map(s => s.position.join())).size).toBeGreaterThanOrEqual(ksztalty.length - 1)
    expect(buildingType('huta').makes).toBe('stal')
  })
})
