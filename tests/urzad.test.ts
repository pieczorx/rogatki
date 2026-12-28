import {describe, expect, it} from 'vitest'
import {VILLAGE_HOMES} from '../src/shared/catalog/budynki/chaty.ts'
import {say} from '../src/shared/i18n/tlumacz.ts'
import {FOUNDER_MS, LEAD_MS, OFFICE_MS} from '../src/shared/miasta.ts'
import {details, keepsFounder} from '../src/server/do/town.ts'
import {unite} from '../src/server/do/unia.ts'
import {merge} from '../src/server/laczenie.ts'
import {Store} from '../src/server/store.ts'
import type {Player, Town} from '../src/server/types.ts'
import {eraseEverything} from '../src/server/usuwanie.ts'
import {raise, TestGame} from './pomoc.ts'

/** Kto rządzi miejscowością, jak długo trzeba prowadzić i czego nie da się zabrać jednym zakupem */

const HOUR = 60 * 60_000

/** Mija tyle czasu, a serwer zdąży zajrzeć do urzędów */
const wait = (g: TestGame, ms: number): void => {
  g.now += ms
  g.run(10)
}
const said = (g: TestGame, p: Player): string[] =>
  g.sent.flatMap(({to, event: [name, body]}) => (to === `gracz:${p.id}` && name === 'dymek' ? [say(body.text)] : []))

/** Wieś z generatora, w której liczą się tylko domy graczy: gminne sklepy przechodziłyby razem z działką */
function village(): {g: TestGame; t: Town; ola: Player; olek: Player} {
  const g = new TestGame()
  const [ola, olek] = [g.join('ola'), g.join('olek')]
  const t = g.world.towns.get(g.world.spawnTown!)!
  for (const id of g.world.townBuildings.get(t.id)!) {
    const b = g.world.buildings.get(id)!
    if (!VILLAGE_HOMES.includes(b.type)) g.world.removeBuilding(b)
  }
  return {g, t, ola, olek}
}

/** Osada założona na pustkowiu; każda następna stoi dalej */
function settlement(g: TestGame, p: Player, name: string, far = 0): Town {
  const home = g.world.towns.get(g.world.spawnTown!)!
  const [money, level] = [p.money, p.level]
  Object.assign(p, {money: 1e9, level: 30})
  for (let r = 60 + far; r < 400; r += 4)
    for (let i = 0; i < 16; i++) {
      const [x, y] = [Math.round(home.x + Math.cos(i / 2.5) * r), Math.round(home.y + Math.sin(i / 2.5) * r)]
      g.put(p, x, y - 1)
      const made = g.game.act(p.id, {t: 'budynek', type: 'papowka', x, y, name})
      const t = made.ok && g.world.towns.get(g.world.buildings.get(made.id!)!.town!)
      // Dalej od startu stoją inne wsie, a dom przy takiej tylko by ją powiększył
      if (!t || !t.homegrown || t.owner !== p.id) continue
      Object.assign(p, {money, level})
      return t
    }
  throw new Error('Nie ma gdzie założyć osady')
}

describe('osada założona przez gracza', () => {
  it('pokazuje wszystkim nowe imię burmistrza, a nie to sprzed miesiąca', () => {
    const {g, ola} = village()
    const t = settlement(g, ola, 'Olowo')
    g.run(4)
    g.sent.length = 0
    g.game.setProfile(ola.id, {name: 'Aleksandra', look: ola.look})
    g.run(4)
    const told = g.sent.flatMap(({to, event: [name, body]}) => (to === 'wszyscy' && name === 'miasta' ? body : []))
    expect(told.find(i => i.id === t.id)?.ownerName).toBe('Aleksandra')
    g.sent.length = 0
    g.run(4)
    expect(g.sent.some(({to, event}) => to === 'wszyscy' && event[0] === 'miasta')).toBe(false)
  })

  it('zostaje przy założycielu, choćby ktoś kupił w niej pół ulicy', () => {
    const {g, ola, olek} = village()
    const t = settlement(g, ola, 'Olowo')
    raise(g, olek, 'blok', t)
    expect(t.owner).toBe(ola.id)
    expect(t.rival).toMatchObject({id: olek.id, until: null})
    expect(details(g.game, t.id).safe).toBe(true)
    expect(said(g, ola).filter(text => text.includes('stracisz'))).toEqual([])
    wait(g, 5 * LEAD_MS)
    raise(g, olek, 'blok', t)
    expect(t.owner).toBe(ola.id)
    expect(g.refusal(olek, {t: 'nazwij-miasto', town: t.id, name: 'Olkowo', price: 1e6})).toMatch(/burmistrz/)
    expect(t.name).toBe('Olowo')
  })

  it('po tygodniu bez założyciela rusza zwykła doba, a jego powrót ją zatrzymuje', () => {
    const {g, ola, olek} = village()
    const t = settlement(g, ola, 'Olowo')
    raise(g, olek, 'blok', t)
    g.game.leave(ola.id)
    wait(g, FOUNDER_MS - HOUR)
    expect(t.rival!.until).toBeNull()
    wait(g, HOUR)
    expect(t.rival!.until).toBeGreaterThan(g.now + LEAD_MS - 60_000)
    // Nieobecnej osobie wiadomość czeka na powrót
    expect(ola.news.map(say).join()).toMatch(/Olowo: olek ma tu więcej o .* zł/)
    wait(g, LEAD_MS / 2)
    g.join('ola')
    wait(g, 0)
    expect(t.rival!.until).toBeNull()
    wait(g, LEAD_MS)
    expect(t.owner).toBe(ola.id)

    g.game.leave(ola.id)
    wait(g, FOUNDER_MS)
    wait(g, LEAD_MS)
    expect(t).toMatchObject({owner: olek.id, took: expect.any(Number)})
    expect(t.homegrown).toBeUndefined()
    expect(details(g.game, t.id).safe).toBe(false)
  })

  it('założyciel może oddać urząd sam, ale tylko temu, kto ma więcej', () => {
    const {g, ola, olek} = village()
    const t = settlement(g, ola, 'Olowo')
    expect(g.refusal(ola, {t: 'oddaj-urzad', town: t.id})).toMatch(/nie ma komu/)
    raise(g, olek, 'blok', t)
    expect(g.refusal(olek, {t: 'oddaj-urzad', town: t.id})).toMatch(/tylko burmistrz/)
    g.do(ola, {t: 'oddaj-urzad', town: t.id})
    expect(t.owner).toBe(olek.id)
    wait(g, HOUR)
    expect(t.owner).toBe(olek.id)
  })
})

describe('wieś z generatora', () => {
  it('wolny urząd bierze się od razu, a zajęty dopiero po całej dobie prowadzenia', () => {
    const {g, t, ola, olek} = village()
    raise(g, ola, 'kamienica', t)
    expect(t.owner).toBe(ola.id)
    expect(t.took).toBeUndefined()
    g.sent.length = 0
    raise(g, olek, 'blok', t)
    expect(t.owner).toBe(ola.id)

    // Burmistrz od razu wie, o ile i do kiedy, a mapa mówi to samo
    const {gap, until} = t.rival!
    expect(until).toBe(g.game.time + LEAD_MS)
    const [mine, his] = [ola, olek].map(p => details(g.game, t.id).shares.find(s => s.id === p.id)!.value)
    expect(gap).toBe(Math.ceil(his! - mine!))
    const news = said(g, ola).filter(text => text.includes('stracisz urząd'))
    expect(news).toHaveLength(1)
    expect(news[0]!.replace(/\D/g, '')).toBe(`${gap}24`)
    expect(g.game.townInfo(t).rival).toEqual({id: olek.id, name: 'olek', gap, until})

    wait(g, LEAD_MS - HOUR)
    expect(t.owner).toBe(ola.id)
    wait(g, HOUR)
    expect(t.owner).toBe(olek.id)
    expect(t.rival).toBeUndefined()
    expect(said(g, ola)).toContain(`${t.name}: urząd przejmuje olek`)
    expect(said(g, olek)).toContain(`${t.name}: urząd burmistrza jest twój`)
  })

  it('prowadzić trzeba bez przerwy, a każdy następny zaczyna od nowa', () => {
    const {g, t, ola, olek} = village()
    const ela = g.join('ela')
    raise(g, ola, 'kamienica', t)
    raise(g, olek, 'blok', t)
    wait(g, LEAD_MS - HOUR)
    raise(g, ola, 'blok', t)
    expect(t.rival).toBeUndefined()
    expect(g.world.contested.size).toBe(0)
    wait(g, 2 * HOUR)
    expect(t.owner).toBe(ola.id)

    for (let i = 0; i < 3; i++) raise(g, olek, 'blok', t)
    expect(t.rival).toMatchObject({id: olek.id, until: g.game.time + LEAD_MS})
    wait(g, LEAD_MS - HOUR)
    const {until} = t.rival!
    // Dokładanie do pieca nie przesuwa terminu, a ktoś trzeci na czele zaczyna swój
    raise(g, olek, 'papowka', t)
    expect(t.rival).toMatchObject({id: olek.id, until})
    for (let i = 0; i < 6; i++) raise(g, ela, 'blok', t)
    expect(t.rival).toMatchObject({id: ela.id, until: g.game.time + LEAD_MS})
    wait(g, 2 * HOUR)
    expect(t.owner).toBe(ola.id)
  })

  it('kto przejął urząd, zmienia nazwę dopiero po trzech dniach', () => {
    const {g, t, ola, olek} = village()
    raise(g, ola, 'kamienica', t)
    raise(g, olek, 'blok', t)
    wait(g, LEAD_MS)
    olek.money = 1e6
    const rename = {t: 'nazwij-miasto', town: t.id, name: 'Olkowo', price: 1e6} as const
    expect(g.refusal(olek, rename)).toMatch(/za 3 dni/)
    expect(olek.money).toBe(1e6)
    wait(g, OFFICE_MS - 2 * HOUR)
    expect(g.refusal(olek, rename)).toMatch(/za 2 godziny|za \d+ minut/)
    wait(g, 2 * HOUR)
    g.do(olek, rename)
    expect(t.name).toBe('Olkowo')
  })
})

describe('łączenie miejscowości', () => {
  it('rządzi ktoś z dwojga, którzy się zgodzili, a najbogatszy z boku czeka swoją dobę', () => {
    const {g, ola, olek} = village()
    const ela = g.join('ela')
    const [a, b] = [settlement(g, ola, 'Olowo'), settlement(g, olek, 'Olkowo', 60)]
    raise(g, olek, 'papowka', b)
    for (const t of [a, b]) raise(g, ela, 'blok', t)
    const t = unite(g.game, a, b, 'Razem', ola)
    expect(t.owner).toBe(olek.id)
    // Obie założyli gracze, więc i razem są nie do przejęcia
    expect(t).toMatchObject({homegrown: true, rival: {id: ela.id, until: null}})
    expect(g.world.contested).toEqual(new Set([t]))
  })

  it('szałas założony przy mieście nie chroni całego miasta, a odliczanie nie zaczyna się od nowa', () => {
    const {g, t: city, ola, olek} = village()
    raise(g, ola, 'kamienica', city)
    raise(g, olek, 'blok', city)
    const {until} = city.rival!
    const hamlet = settlement(g, ola, 'Olowo')
    wait(g, HOUR)
    expect(hamlet.homegrown).toBe(true)
    expect(city.population).toBeGreaterThan(hamlet.population)
    expect(keepsFounder(city, hamlet, ola.id)).toBe(false)
    expect(keepsFounder(hamlet, city, ola.id)).toBe(false)
    const t = unite(g.game, city, hamlet, 'Razem', ola)
    expect(t).toMatchObject({owner: ola.id, rival: {id: olek.id, until}})
    expect(t.homegrown).toBeUndefined()
  })

  it('świeży burmistrz nie obejdzie trzech dni, łącząc miasto z własnym szałasem', () => {
    const {g, t, ola, olek} = village()
    raise(g, ola, 'kamienica', t)
    raise(g, olek, 'blok', t)
    wait(g, LEAD_MS)
    const edge = [...g.world.plots].find(([plot, town]) => town === t.id && !g.world.plots.has(plot + 1))![0]
    const other = settlement(g, olek, 'Olkowo')
    // Granica dociągnięta na skróty: sprawdzamy odmowę, a nie budowę osady
    g.world.addPlot(other, edge + 1)
    const act = {t: 'polacz-miasta', town: t.id, with: other.id, name: 'Olkowo', cost: 1e6} as const
    olek.money = 1e7
    expect(g.refusal(olek, act)).toMatch(/nowego burmistrza/)
    wait(g, OFFICE_MS)
    g.do(olek, act)
  })
})

describe('usunięte i połączone postacie', () => {
  it('po usuniętym koncie urząd się zwalnia i dostaje go następny z listy', () => {
    const {g, t, ola, olek} = village()
    const own = settlement(g, ola, 'Olowo')
    raise(g, ola, 'blok', t)
    raise(g, olek, 'kamienica', t)
    eraseEverything(g.game, ola)
    expect(own).toMatchObject({owner: null})
    expect(own.homegrown).toBeUndefined()
    expect(t.owner).toBe(olek.id)
    // Nikomu niczego nie zabrano, więc i na nazwę nie trzeba czekać
    expect(t.took).toBeUndefined()
    expect(details(g.game, t.id).shares.map(s => s.id)).toEqual([olek.id])
  })

  it('usunięty rywal przestaje odliczać', () => {
    const {g, t, ola, olek} = village()
    raise(g, ola, 'kamienica', t)
    raise(g, olek, 'blok', t)
    eraseEverything(g.game, olek)
    expect(t.rival).toBeUndefined()
    wait(g, 2 * LEAD_MS)
    expect(t.owner).toBe(ola.id)
  })

  it('po połączeniu postaci rywal nie walczy sam ze sobą, a cudzy termin zostaje', () => {
    const {g, t, ola, olek} = village()
    const ela = g.join('ela')
    raise(g, ola, 'kamienica', t)
    raise(g, olek, 'blok', t)
    const {until} = t.rival!
    for (const p of [ela, olek, ola]) Object.assign(p, {level: 9, grane: 9999})
    wait(g, HOUR)
    merge(g.game, ela, olek, ela)
    expect(t.rival).toMatchObject({id: ela.id, until})
    wait(g, 2 * LEAD_MS)
    expect(t.owner).toBe(ela.id)

    const other = village()
    raise(other.g, other.ola, 'kamienica', other.t)
    raise(other.g, other.olek, 'blok', other.t)
    for (const p of [other.olek, other.ola]) Object.assign(p, {level: 9, grane: 9999})
    merge(other.g.game, other.ola, other.olek, other.ola)
    expect(other.t.owner).toBe(other.ola.id)
    expect(other.t.rival).toBeUndefined()
  })
})

describe('stare zapisy', () => {
  /** Zapis sprzed tej zasady: bez śladu po założycielu i bez notatki, że już go szukano */
  const old = (change: (g: TestGame, t: Town, ola: Player, olek: Player) => void): {g: TestGame; t: Town; ola: number; olek: number} => {
    const store = new Store(':memory:')
    const g = new TestGame(store)
    const [ola, olek] = [g.join('ola'), g.join('olek')]
    const t = settlement(g, ola, 'Olowo')
    delete t.homegrown
    g.world.note('zalozyciele', false)
    change(g, t, ola, olek)
    g.world.touch('miasto', t)
    g.world.save()
    const next = new TestGame(store)
    next.now = g.now
    return {g: next, t: next.world.towns.get(t.id)!, ola: ola.id, olek: olek.id}
  }

  it('burmistrz, do którego należy pierwszy dom, zostaje założycielem', () => {
    const {t, ola} = old(() => undefined)
    expect(t).toMatchObject({owner: ola, homegrown: true})
  })

  it('kto przejął wieś przed tą zasadą, nie dostaje jej na zawsze, a urząd po duchu jest wolny', () => {
    const taken = old((_, t, __, olek) => void (t.owner = olek.id))
    expect(taken.t.owner).toBe(taken.olek)
    expect(taken.t.homegrown).toBeUndefined()
    const ghost = old((g, _, ola) => void (g.world.players.get(ola.id)!.key = 'usunieta-1'))
    expect(ghost.t.owner).toBeNull()
  })

  it('termin przeżywa restart, a założycieli szuka się tylko raz', () => {
    const store = new Store(':memory:')
    const g = new TestGame(store)
    const [ola, olek] = [g.join('ola'), g.join('olek')]
    const t = g.world.towns.get(g.world.spawnTown!)!
    const own = settlement(g, ola, 'Olowo')
    raise(g, ola, 'kamienica', t)
    for (let i = 0; i < 4; i++) raise(g, olek, 'blok', t)
    delete own.homegrown
    g.world.touch('miasto', own)
    g.world.save()
    const {until} = t.rival!
    const next = new TestGame(store)
    next.now = until!
    next.run(10)
    expect(next.world.towns.get(t.id)!.owner).toBe(olek.id)
    expect(next.world.towns.get(own.id)!.homegrown).toBeUndefined()
  })
})
