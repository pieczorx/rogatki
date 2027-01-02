import {readdirSync, readFileSync, statSync} from 'node:fs'
import {join} from 'node:path'
import {describe, expect, it} from 'vitest'
import {xpForLevel} from '../src/shared/balance.ts'
import {czynny} from '../src/shared/budowy.ts'
import {ITEMS} from '../src/shared/catalog/rzeczy.ts'
import {chunkAt} from '../src/shared/geo.ts'
import {wejdzDoCelow} from '../src/server/cele/index.ts'
import {GOALS} from '../src/shared/goals.ts'
import {vehicleLimit} from '../src/shared/limity.ts'
import {ZRODLA_PUNKTOW} from '../src/shared/punkty.ts'
import {MINUTY_NA_TEMPO, NAJWYZEJ_RAD, type PoziomInfo, type Rada, sumaPunktow, tempoOf} from '../src/shared/rady.ts'
import type {Player} from '../src/server/types.ts'
import {stepPraca} from '../src/server/sim/punkty.ts'
import {schooling} from '../src/server/sim/skutki.ts'
import {totalIncome, usualIncome} from '../src/server/sim/ziemia.ts'
import {buyFirst, firstLine, raise, TestGame} from './pomoc.ts'

const pliki = (folder: string): string[] =>
  readdirSync(folder).flatMap(f => {
    const plik = join(folder, f)
    return statSync(plik).isDirectory() ? pliki(plik) : [plik]
  })

/** Ekran pyta serwer; chwila przerwy, bo tę samą odpowiedź serwer trzyma kilka sekund */
function ekran(g: TestGame, p: Player): PoziomInfo {
  g.now += 4000
  g.game.time = g.now
  return g.do(p, {t: 'poziom'}).poziom!
}
const rada = <K extends Rada['co']>(info: PoziomInfo, co: K): Extract<Rada, {co: K}> | undefined =>
  info.rady.find((r): r is Extract<Rada, {co: K}> => r.co === co)

/** Gracz na tym poziomie, z pustymi kieszeniami i celem, do którego mu daleko */
function gracz(g: TestGame, level: number, money = 0): Player {
  const p = g.join('ala')
  p.xp = xpForLevel(level)
  p.level = level
  p.money = money
  p.goal = GOALS.findIndex(c => c.count >= 50)
  p.stats = {}
  return p
}

/** Udaje, że tyle minut gry właśnie minęło, bez liczenia całego świata */
function graj(g: TestGame, p: Player, minut: number): void {
  p.grane = (p.grane ?? 0) + minut * 60
  g.now += minut * 60_000
  g.game.time = g.now
}

describe('skąd są punkty', () => {
  it('każde wywołanie mówi, za co daje punkty', () => {
    const bez: string[] = []
    let ile = 0
    for (const plik of pliki('src/server').filter(f => f.endsWith('.ts')))
      for (const linia of readFileSync(plik, 'utf8').split('\n')) {
        if (!/\b(g|this)\.experience\(/.test(linia)) continue
        ile++
        const za = /, '([a-z]+)'\)/.exec(linia)?.[1]
        if (!za || !Object.hasOwn(ZRODLA_PUNKTOW, za)) bez.push(`${plik}: ${linia.trim()}`)
      }
    expect(ile).toBeGreaterThan(40)
    expect(bez).toEqual([])
  })

  it('zbiera ostatnią godzinę przy grze, a starsze minuty wypadają', () => {
    const g = new TestGame()
    const p = gracz(g, 10)
    expect(ekran(g, p)).toMatchObject({godzina: {}, minuty: 0, tempo: null})
    graj(g, p, 10)
    g.game.experience(p, 300, 'czynsz')
    graj(g, p, 20)
    g.game.experience(p, 100, 'pasazerowie')
    g.game.experience(p, 50, 'pasazerowie')
    let info = ekran(g, p)
    expect(info.godzina).toEqual({czynsz: 300, pasazerowie: 150})
    expect(info.minuty).toBe(30)
    expect(info.tempo).toBeCloseTo(900)
    graj(g, p, 45)
    info = ekran(g, p)
    expect(info.godzina).toEqual({pasazerowie: 150})
    expect(info.minuty).toBe(60)
    expect(info.tempo).toBeCloseTo(150)
    // Od początku liczenia zostaje wszystko
    expect(info.razem).toMatchObject({czynsz: 300, pasazerowie: 150})
  })

  it('punkty pod nieobecność nie zawyżają tempa, a po powrocie godzina idzie dalej', () => {
    const g = new TestGame()
    const p = gracz(g, 10)
    graj(g, p, 30)
    g.game.experience(p, 60, 'towary')
    g.game.leave(p.id)
    g.game.experience(p, 5000, 'pasazerowie')
    g.now += 7 * 3_600_000
    g.game.time = g.now
    const znowu = g.join('ala')
    graj(g, znowu, 1)
    const info = ekran(g, znowu)
    expect(info.godzina).toEqual({towary: 60})
    expect(info.minuty).toBe(31)
    expect(info.razem.pasazerowie).toBe(5000)
  })

  it('jednorazowa nagroda nie mnoży się przez godzinę', () => {
    expect(tempoOf({czynsz: 100, cele: 3000}, 10)).toBe(600 + 3000)
    expect(tempoOf({czynsz: 100}, MINUTY_NA_TEMPO - 1)).toBeNull()
    expect(tempoOf({}, 30)).toBe(0)
    expect(sumaPunktow({czynsz: 1, cele: 2.5})).toBe(3.5)
  })
})

describe('co mnoży punkty', () => {
  it('jedzenie, najlepsza z książek i kometa', () => {
    const g = new TestGame()
    const p = gracz(g, 15)
    p.items = {notes: 1, dyplom: 1}
    g.game.sessions.get(p.id)!.buffs.nauka = {k: 2, until: g.game.time + 60_000}
    const {mnozniki} = ekran(g, p)
    expect(mnozniki).toEqual([
      {co: 'jedzenie', k: 2, until: expect.any(Number)},
      {co: 'rzecz', id: 'dyplom', k: ITEMS.get('dyplom')!.perk!.k}
    ])
    g.now += 120_000
    expect(ekran(g, p).mnozniki.map(m => m.co)).toEqual(['rzecz'])
  })
})

describe('rady', () => {
  it('na początku są trzy proste, bez rachunków', () => {
    const g = new TestGame()
    const p = g.join('nowy')
    const {rady} = ekran(g, p)
    expect(rady.map(r => r.co)).toEqual(['cel', 'linia', 'dom'])
    expect(rada(ekran(g, p), 'cel')!.ile).toBe(100)
  })

  it('kto ma linię, słyszy o maszyniście, a potem już nie', () => {
    const g = new TestGame()
    const p = g.join('nowy')
    const t = buyFirst(g, p, firstLine(g, p))
    p.level = 2
    expect(rada(ekran(g, p), 'maszynista')).toBeDefined()
    expect(rada(ekran(g, p), 'linia')).toBeUndefined()
    t.driver = {kind: 'maszynista', name: 'Zdzisław'}
    expect(rada(ekran(g, p), 'maszynista')).toBeUndefined()
  })

  it('mówi o dyplomie, a o sklepie dopiero wtedy, gdy gracz go widział', () => {
    const g = new TestGame()
    const p = gracz(g, 15, 1e6)
    const sklep = raise(g, p, 'ksiegarnia', {x: p.x | 0, y: p.y | 0})
    graj(g, p, 60)
    g.game.experience(p, 10_000, 'pasazerowie')
    const r = rada(ekran(g, p), 'rzecz')!
    expect(r.id).toBe('dyplom')
    expect(r.sklep?.id).toBe(sklep.id)
    expect(r.ile).toBeCloseTo(10_000 * (ITEMS.get('dyplom')!.perk!.k - 1))
    g.game.sessions.get(p.id)!.explored.delete(chunkAt(sklep.x, sklep.y))
    expect(rada(ekran(g, p), 'rzecz')!.sklep?.id).not.toBe(sklep.id)
    p.items = {dyplom: 1}
    expect(rada(ekran(g, p), 'rzecz')).toBeUndefined()
  })

  it('kogo nie stać na dyplom, ten słyszy o notesie, a nikt nie słyszy o winie', () => {
    const g = new TestGame()
    const p = gracz(g, 15, 800)
    graj(g, p, 60)
    g.game.experience(p, 10_000, 'pasazerowie')
    expect(rada(ekran(g, p), 'rzecz')!.id).toBe('notes')
    for (const money of [800, 5000, 50_000, 1e7]) {
      p.money = money
      const danie = rada(ekran(g, p), 'jedzenie')!
      expect(danie.cena).toBeLessThanOrEqual(money / 20)
      expect(['wino', 'nalewka', 'szampan', 'szampan-butelka']).not.toContain(danie.id)
    }
    // Kto właśnie coś zjadł, nie musi jeść znowu
    g.game.sessions.get(p.id)!.buffs.nauka = {k: 1.2, until: g.now + 600_000}
    expect(rada(ekran(g, p), 'jedzenie')).toBeUndefined()
  })

  it('szkoła daje tyle, ile gra obiecała', () => {
    const g = new TestGame()
    const p = gracz(g, 8)
    const at = {x: p.x | 0, y: p.y | 0}
    for (let i = 0; i < 3; i++) raise(g, p, 'kamienica', at).people = 10
    p.money = 1e5
    const r = rada(ekran(g, p), 'szkola')!
    expect(r.typ).toBe('liceum')
    expect(r.domy).toBe(3)
    const szkola = raise(g, p, r.typ, {x: Math.floor(r.x), y: Math.floor(r.y)})
    szkola.staff = 1
    const mieszkania = [...g.world.estates.get(p.id)!].map(id => g.world.buildings.get(id)!).filter(b => czynny(b).housing)
    const czynsz = mieszkania.reduce((sum, b) => sum + usualIncome(g.game, b), 0)
    const wiecej = (totalIncome(g.game, p.id, usualIncome) * (schooling(g.game, p, usualIncome) - 1) * 60) / 25
    expect(wiecej).toBeCloseTo((czynsz * czynny(szkola).effect!.power * 60) / 25)
    // Nowa szkoła podnosi jeszcze nastrój okolicy, więc prawdziwy zysk bywa trochę wyższy
    expect(wiecej).toBeGreaterThanOrEqual(r.ile * 0.99)
    expect(wiecej).toBeLessThan(r.ile * 1.6)
    expect(rada(ekran(g, p), 'szkola')).toBeUndefined()
  })

  it('wytyka pojazdy, które stoją, a gdy wszystkie pracują, podpowiada następny', () => {
    const g = new TestGame()
    const p = gracz(g, 12, 1000)
    const line = firstLine(g, p)
    const t = buyFirst(g, p, line)
    p.level = 12
    p.goal = GOALS.length
    t.driver = null
    expect(rada(ekran(g, p), 'pojazdy')).toMatchObject({garaz: 0, bezMaszynisty: 1, bezPunktow: 0})
    t.driver = {kind: 'maszynista', name: 'Zdzisław'}
    stepPraca(g.game)
    expect(rada(ekran(g, p), 'pojazdy')).toBeUndefined()
    graj(g, p, 61)
    expect(rada(ekran(g, p), 'pojazdy')).toMatchObject({bezMaszynisty: 0, bezPunktow: 1})
  })

  it('pasażer, który wysiadł, liczy się jako praca pojazdu', () => {
    const g = new TestGame()
    const p = gracz(g, 12, 1000)
    const line = firstLine(g, p)
    const t = buyFirst(g, p, line)
    p.level = 12
    p.grane = 3600
    t.driver = {kind: 'maszynista', name: 'Zdzisław'}
    t.stops = [line.b.id, line.a.id]
    t.next = 0
    line.a.waiting[line.b.id] = 12
    expect(g.run(400, () => (p.punkty?.pasazerowie ?? 0) > 0)).toBe(true)
    const miejsce = rada(ekran(g, p), 'miejsce')!
    expect(miejsce.wolne).toBe(vehicleLimit(12) - 1)
    expect(miejsce.ile).toBeGreaterThan(0)
  })

  it('wolne pieniądze liczy według domów, które już zarabiają, i nie obiecuje więcej, niż zmieści się na działkach', () => {
    const g = new TestGame()
    const p = gracz(g, 12)
    raise(g, p, 'kamienica', {x: p.x | 0, y: p.y | 0}).people = 10
    p.money = 200
    expect(rada(ekran(g, p), 'kasa')).toBeUndefined()
    p.money = 1e9
    const r = rada(ekran(g, p), 'kasa')!
    expect(r.kwota).toBeLessThan(1e9)
    expect(r.zaraz).toBeCloseTo(r.kwota / 150)
    expect(r.ile).toBeGreaterThan(0)
  })

  it('przypomina o celu, gdy została mu końcówka', () => {
    const g = new TestGame()
    const p = gracz(g, 12)
    const cel = GOALS[p.goal]!
    p.stats[cel.stat] = Math.floor(cel.count / 2)
    // Bez domów i pociągów zostaje abecadło, a w nim cel jest zawsze
    raise(g, p, 'kamienica', {x: p.x | 0, y: p.y | 0}).people = 10
    p.money = 5000
    p.goal = GOALS.indexOf(cel)
    p.stats[cel.stat] = Math.floor(cel.count / 2)
    expect(rada(ekran(g, p), 'cel')).toBeUndefined()
    p.stats[cel.stat] = Math.ceil(cel.count * 0.9)
    expect(rada(ekran(g, p), 'cel')).toMatchObject({brakuje: cel.count - Math.ceil(cel.count * 0.9), ile: (p.goal + 1) * 100, na: 'raz'})
  })

  it('po głównej liście przypomina o tym z trzech celów, któremu brakuje najmniej', () => {
    const g = new TestGame()
    const p = gracz(g, 20)
    p.goal = GOALS.length
    raise(g, p, 'kamienica', {x: p.x | 0, y: p.y | 0}).people = 10
    wejdzDoCelow(g.game, p)
    p.cele!.teraz = [
      {id: 'mosty', stat: 'mosty', ile: 60},
      {id: 'ryby', stat: 'ryby', ile: 50}
    ]
    Object.assign(p.stats, {mosty: 10, ryby: 48})
    expect(rada(ekran(g, p), 'cel')).toMatchObject({brakuje: 2, na: 'raz'})
  })

  it('największy zysk stoi na górze, a lista jest krótka', () => {
    const g = new TestGame()
    const p = gracz(g, 20)
    for (let i = 0; i < 3; i++) raise(g, p, 'kamienica', {x: p.x | 0, y: p.y | 0}).people = 10
    p.money = 2e6
    graj(g, p, 60)
    g.game.experience(p, 5000, 'pasazerowie')
    const {rady} = ekran(g, p)
    expect(rady.length).toBeGreaterThanOrEqual(3)
    expect(rady.length).toBeLessThanOrEqual(NAJWYZEJ_RAD)
    const ile = rady.map(r => r.ile)
    expect(ile).toEqual(ile.toSorted((a, b) => b - a))
  })
})
