import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import type {Action, ActionResult, Me} from '../src/shared/protocol.ts'
import type {Dojscie, Podroz, Przejazd} from '../src/shared/podroz.ts'
import {autemZostalo, krokTeraz, moznaWsiasc, nawiguj, nawigujDo, pilnuj, podroz, przelaczOplaty, skret, strzalka, zakoncz, zawrocic} from '../src/client/podroz.ts'
import {profile} from '../src/client/profile.ts'
import {actions, phone, ster, ui, wheel} from '../src/client/state.ts'
import {postawZnacznik, trop} from '../src/client/trop.ts'
import {dlugosc, naTrasie, odMiejsca, przedSoba} from '../src/client/ui/trasa.ts'
import {world} from '../src/client/world.ts'
import {wsiadanie} from '../src/client/wsiadanie.ts'

// Prowadzenie krok po kroku po stronie przeglądarki: co jest teraz, kiedy pytać o nową drogę i kiedy to już koniec

vi.stubGlobal('window', globalThis)

const NA = {id: 7, name: 'Lipowa', x: 40.5, y: 0.5}
const WYSIADKA = {id: 8, name: 'Dworcowa', x: 300.5, y: 0.5}
const idz = (x: number, y: number, odX: number, na?: Dojscie['na']): Dojscie => ({
  t: 'pieszo',
  x,
  y,
  s: Math.abs(x - odX) / 3.6,
  pola: Math.abs(x - odX),
  trasa: [odX, 0.5, x, y],
  ...(na && {na})
})
const JAZDA: Przejazd = {
  t: 'jazda',
  pojazd: 55,
  name: 'Strzała',
  layer: 'rail',
  z: NA,
  na: WYSIADKA,
  czeka: 20,
  s: 40,
  postoj: 1,
  cena: 9,
  trasa: [40.5, 0.5, 300.5, 0.5]
}
const PLAN: Podroz = {kroki: [idz(40.5, 0.5, 0.5, NA), JAZDA, idz(320.5, 0.5, 300.5)], s: 80, cena: 9, pieszo: 95}

let wyslane: Action[]
let odpowiedz: (a: Action) => ActionResult
let me: Me
/** Zegar przeglądarki i kilka obrotów pętli, żeby odpowiedź serwera zdążyła dojść */
async function minie(ms: number): Promise<void> {
  for (let i = 0; i < ms; i += 150) {
    vi.advanceTimersByTime(150)
    pilnuj(performance.now())
    await Promise.resolve()
    await Promise.resolve()
  }
}
const pytania = (): Action[] => wyslane.filter(a => a.t === 'podroz')

beforeEach(async () => {
  vi.useFakeTimers()
  wyslane = []
  odpowiedz = a => (a.t === 'podroz' ? {ok: true, podroz: PLAN} : {ok: true})
  actions.act = a => {
    wyslane.push(a)
    return Promise.resolve(odpowiedz(a))
  }
  me = {x: 0.5, y: 0.5, riding: null, statek: null, auto: null} as unknown as Me
  ui.me = me
  ui.drive = null
  ster.statek = null
  wsiadanie.cel = null
  profile.bezOplat = false
  nawiguj(320, 0)
  await minie(150)
})
afterEach(() => {
  zakoncz()
  ui.me = null
  vi.useRealTimers()
})
const ja = (patch: Partial<Me>): void => void Object.assign(ui.me!, patch)

describe('nawigacja do znajomego', () => {
  const gdzie = (x: number | null): void => {
    phone.state = {friends: [{id: 4, name: 'Rymasz', online: x !== null, ...(x !== null && {at: {x, y: 0.5}})}]} as never
  }
  afterEach(() => (phone.state = null))

  it('cel idzie za osobą, a o nową drogę pyta dopiero, gdy stara prowadzi gdzie indziej', async () => {
    gdzie(320.5)
    nawigujDo(4)
    expect(trop.nawigacja).toMatchObject({nazwa: 'Rymasz', znajomy: 4})
    await minie(300)
    const przedtem = pytania().length
    gdzie(325.5)
    await minie(4000)
    expect(trop.znacznik).toEqual({x: 325, y: 0})
    expect(pytania()).toHaveLength(przedtem)
    gdzie(420.5)
    await minie(4000)
    expect(pytania().at(-1)).toMatchObject({x: 420})
    expect(pytania().length).toBeGreaterThan(przedtem)
  })

  it('kto wyszedł z gry, ten zostawia ślad, a bez niego nie ma dokąd prowadzić', async () => {
    gdzie(320.5)
    nawigujDo(4)
    gdzie(null)
    await minie(1000)
    expect(trop.znacznik).toEqual({x: 320, y: 0})
    zakoncz()
    nawigujDo(4)
    expect(trop.nawigacja).toBeNull()
  })

  it('miejsca znajomego nie dostaje nikt inny, choć znacznik zwykle widać', async () => {
    gdzie(320.5)
    nawigujDo(4)
    await minie(3000)
    expect(wyslane.filter(a => a.t === 'znak').at(-1)).toEqual({t: 'znak', at: null})
  })
})

describe('nawigacja za kierownicą', () => {
  // Trzydzieści pól prosto, skręt w prawo i dwadzieścia w dół
  const AUTEM = {kroki: [], s: 0, cena: 0, pieszo: null, autem: {trasa: [0.5, 0.5, 30.5, 0.5, 30.5, 20.5], pola: 50, reszta: 0}}
  afterEach(() => (wheel.auto = null))

  it('prowadzi ulicami i mówi, gdzie skręcić, a nie pokazuje palcem przez domy', async () => {
    odpowiedz = a => (a.t === 'podroz' ? {ok: true, podroz: AUTEM} : {ok: true})
    ui.me = {...ui.me!, auto: 5, x: 0.5, y: 0.5}
    wheel.auto = {driver: true} as never
    nawiguj(30, 20, 'Dom')
    await minie(600)
    expect(podroz.stan).toBe('sam')
    expect(strzalka()).toEqual({x: 9.5, y: 0.5})
    expect(skret()).toEqual({w: 'prawo', za: 30})
    expect(autemZostalo()).toBe(50)
    // Auto stoi tyłem do drogi, więc zanim pierwszy skręt, trzeba zawrócić
    const auto = {x: 0.5, y: 0.5, angle: Math.PI}
    world.autos.set(5, auto as never)
    expect(zawrocic()).toBe(true)
    auto.angle = 0
    expect(zawrocic()).toBe(false)
    world.autos.delete(5)
    // Skręcił w inną ulicę: pytanie o nową drogę idzie od razu, a nie po chwili czekania
    const przedtem = pytania().length
    ui.me = {...ui.me, x: 14.5, y: -8}
    await minie(4000)
    expect(pytania().length).toBeGreaterThan(przedtem)
  })

  it('pasażer o drogę nie pyta, a po wyjściu z auta plan autem znika', async () => {
    odpowiedz = a => (a.t === 'podroz' ? {ok: true, podroz: AUTEM} : {ok: true})
    ui.me = {...ui.me!, auto: 5, x: 0.5, y: 0.5}
    wheel.auto = {driver: false} as never
    wyslane = []
    nawiguj(30, 20, 'Dom')
    await minie(2000)
    expect(pytania()).toHaveLength(0)
    wheel.auto = {driver: true} as never
    await minie(600)
    expect(podroz.plan?.autem).toBeDefined()
    wheel.auto = null
    ui.me = {...ui.me, auto: null}
    odpowiedz = a => (a.t === 'podroz' ? {ok: true, podroz: PLAN} : {ok: true})
    await minie(4000)
    expect(podroz.stan).toBe('prowadzi')
    expect(podroz.plan?.autem).toBeUndefined()
  })
})

describe('nawigacja w przeglądarce', () => {
  it('prowadzi po kolei: na przystanek, do pojazdu, z pojazdu i do celu', async () => {
    expect(podroz.stan).toBe('prowadzi')
    expect(krokTeraz()).toMatchObject({t: 'pieszo', na: {id: 7}})
    // Strzałka patrzy kawałek przed siebie, a nie na metę za górami
    expect(strzalka()).toEqual({x: 12.5, y: 0.5})
    ja({x: 40.1})
    await minie(150)
    expect(krokTeraz()).toMatchObject({t: 'jazda', pojazd: 55})
    expect(strzalka()).toBeNull()
    odpowiedz = a =>
      a.t === 'podroz' ? {ok: true, podroz: {...PLAN, kroki: [{...JAZDA, wsiadl: true, czeka: 0}, PLAN.kroki[2]!]}} : {ok: true}
    ja({riding: 55})
    await minie(300)
    // Pojazd sam wysadzi gracza tam, gdzie trzeba
    expect(wyslane).toContainEqual({t: 'wysiade', station: 8})
    expect(wsiadanie.cel).toBe(8)
    // Po wyjściu na właściwym przystanku zostaje dojście, zanim serwer policzy nową drogę
    odpowiedz = () => ({ok: true, pending: true})
    ja({riding: null, x: 300.5})
    await minie(150)
    expect(krokTeraz()).toMatchObject({t: 'pieszo', x: 320.5})
  })

  it('na miejscu kończy się sama i mówi o tym', async () => {
    ja({x: 318.5})
    await minie(150)
    expect(trop.znacznik).toBeNull()
    expect(trop.nawigacja).toBeNull()
    expect(podroz.dotarl).toEqual({nazwa: null})
    vi.advanceTimersByTime(7000)
    expect(podroz.dotarl).toBeNull()
  })

  it('przy dużym budynku wystarczy podejść pod ścianę', async () => {
    nawiguj(200, 0, 'Huta', 8)
    ja({x: 194.5})
    await minie(150)
    expect(podroz.dotarl).toEqual({nazwa: 'Huta'})
  })

  it('nie pyta co chwilę, a po zejściu z drogi pyta od razu', async () => {
    await minie(9000)
    expect(pytania()).toHaveLength(1)
    ja({y: 30.5})
    await minie(600)
    expect(pytania()).toHaveLength(2)
    // Dalej jest daleko od kreski z tej samej odpowiedzi, ale serwer nie dostaje pytania za pytaniem
    await minie(1500)
    expect(pytania()).toHaveLength(2)
    await minie(3000)
    expect(pytania().length).toBeLessThan(5)
  })

  it('w trakcie liczenia dopytuje, aż droga będzie gotowa', async () => {
    let ile = 0
    odpowiedz = a => (a.t !== 'podroz' ? {ok: true} : ++ile < 4 ? {ok: true, pending: true} : {ok: true, podroz: PLAN})
    nawiguj(320, 0)
    await minie(150)
    expect(podroz.stan).toBe('liczy')
    await minie(1500)
    expect(podroz.stan).toBe('prowadzi')
    expect(ile).toBe(4)
  })

  it('z peronu zabiera tylko pojazd z drogi, a o inny pyta serwer', async () => {
    ja({x: 40.5})
    await minie(4500)
    const przedtem = pytania().length
    expect(moznaWsiasc(55)).toBe(true)
    expect(moznaWsiasc(56)).toBe(false)
    await minie(300)
    expect(pytania()).toHaveLength(przedtem + 1)
    zakoncz()
    expect(moznaWsiasc(56)).toBe(true)
  })

  it('zły pojazd albo zniknięcie linii to nowa droga', async () => {
    await minie(4500)
    ja({riding: 99})
    await minie(300)
    expect(pytania()).toHaveLength(2)
    odpowiedz = a => (a.t === 'podroz' ? {ok: true, podroz: {kroki: [idz(320.5, 0.5, 0.5)], s: 90, cena: 0, pieszo: 90}} : {ok: true})
    ja({riding: null})
    await minie(300)
    expect(krokTeraz()).toMatchObject({t: 'pieszo', x: 320.5})
  })

  it('za kierownicą zostaje strzałka prosto do celu, a po wyjściu droga liczy się od nowa', async () => {
    ja({auto: 3})
    await minie(300)
    expect(podroz.stan).toBe('sam')
    expect(strzalka()).toEqual({x: 320.5, y: 0.5})
    const przedtem = pytania().length
    await minie(30_000)
    expect(pytania()).toHaveLength(przedtem)
    ja({auto: null})
    await minie(300)
    expect(pytania()).toHaveLength(przedtem + 1)
    expect(podroz.stan).toBe('prowadzi')
  })

  it('„Unikaj opłat” pyta od nowa i zostaje zapamiętane', async () => {
    przelaczOplaty()
    expect(profile.bezOplat).toBe(true)
    await minie(150)
    expect(pytania().at(-1)).toMatchObject({unikaj: true})
    nawiguj(100, 100)
    await minie(150)
    expect(pytania().at(-1)).toMatchObject({x: 100, unikaj: true})
  })

  it('wyłączona w pociągu odwołuje swój postój, ale nie ten wybrany ręcznie', async () => {
    ja({riding: 55, x: 60.5})
    podroz.nr = 1
    await minie(300)
    expect(wsiadanie.cel).toBe(8)
    zakoncz()
    expect(wyslane.at(-1)).toEqual({t: 'wysiade', station: null})
    await vi.advanceTimersByTimeAsync(1)
    expect(wsiadanie.cel).toBeNull()
    nawiguj(320, 0)
    await minie(150)
    podroz.nr = 1
    await minie(300)
    wsiadanie.cel = 12
    const przedtem = wyslane.length
    zakoncz()
    expect(wyslane).toHaveLength(przedtem)
  })

  it('zwykły znacznik nikogo nie prowadzi krok po kroku', async () => {
    postawZnacznik(50, 50)
    const przedtem = pytania().length
    await minie(5000)
    expect(trop.znacznik).toEqual({x: 50, y: 50})
    expect(pytania()).toHaveLength(przedtem)
    expect(moznaWsiasc(1)).toBe(true)
  })
})

describe('kreska trasy', () => {
  const K = [0, 0, 10, 0, 10, 10]
  it('mierzy, ile się przeszło i jak daleko się zboczyło', () => {
    expect(dlugosc(K)).toBe(20)
    expect(naTrasie(K, {x: 4, y: 3})).toEqual({obok: 3, ile: 4})
    expect(naTrasie(K, {x: 12, y: 5})).toEqual({obok: 2, ile: 15})
    expect(odMiejsca(K, 12)).toEqual([10, 2, 10, 10])
    expect(odMiejsca(K, 99)).toEqual([10, 10])
  })
  it('na zakręcie prowadzi po kresce, a na końcu do samego końca', () => {
    expect(przedSoba(K, {x: 8, y: 0}, 6)).toEqual({x: 10, y: 4})
    expect(przedSoba(K, {x: 10, y: 9}, 6)).toEqual({x: 10, y: 10})
  })
})
