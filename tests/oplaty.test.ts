import {describe, expect, it} from 'vitest'
import {merge} from '../src/server/laczenie.ts'
import {stawkaPociagu} from '../src/server/sim/oplaty.ts'
import {specOf} from '../src/server/sim/trains.ts'
import {Store} from '../src/server/store.ts'
import type {Player, Train} from '../src/server/types.ts'
import {TRACK_FEE} from '../src/shared/balance.ts'
import {say} from '../src/shared/i18n/tlumacz.ts'
import {MAX_STAWKA, obowiazuje, PODWYZKA_MS, stawkaZ, ZMIANA_MS} from '../src/shared/oplaty.ts'
import type {OplatyKursu, Toast} from '../src/shared/protocol.ts'
import {layLine, LINE, TestGame} from './pomoc.ts'

const GODZINA = 3_600_000

interface Swiat {
  g: TestGame
  /** Właściciel torów */
  ala: Player
  /** Właściciel pociągu, który po nich jeździ */
  olek: Player
  t: Train
  stops: number[]
}

/** Linia Ali, po której jeździ szynobus Olka */
function cudzaLinia(store?: Store): Swiat {
  const g = new TestGame(store)
  const [ala, olek] = [g.join('ala'), g.join('olek')]
  for (const p of [ala, olek]) Object.assign(p, {money: 1e6, level: 30})
  const home = g.world.towns.get(g.world.spawnTown!)!
  layLine(g, ala.id, home.id, home.x + 40, home.y + 60, [])
  const stops = [...g.world.stations.values()].filter(s => s.name === 'Linia').map(s => s.id)
  layLine(g, olek.id, home.id, home.x + 40, home.y + 90, ['sa134'])
  const t = [...g.world.trains.values()].find(one => one.name === 'Pomiar')!
  g.world.removeTrain(t)
  Object.assign(t, {stops: [], driver: null, throttle: 0})
  t.motion = {...t.motion, y: home.y + 60}
  g.world.addTrain(t)
  return {g, ala, olek, t, stops}
}

const zasieg = ({g, olek, t, stops}: Swiat): OplatyKursu | undefined => {
  for (let i = 0; i < 50; i++) {
    const {reach} = g.do(olek, {t: 'zasieg', train: t.id, stops, tryb: 'wahadlo'})
    if (!reach!.pending) return reach!.oplaty
  }
  throw new Error('Liczy się bez końca')
}
/** Zapisuje kurs tak, jak robi to panel: razem z opłatami, które właśnie pokazał */
const zapisz = (s: Swiat, oplaty = zasieg(s)): void =>
  void s.g.do(s.olek, {
    t: 'zatrudnij',
    train: s.t.id,
    stops: s.stops,
    tryb: 'wahadlo',
    tory: (oplaty?.komu ?? []).map((o): [number, number] => [o.id, o.razy])
  })
const stawka = (g: TestGame, p: Player, razy: number, zgodaPlaci = false): void =>
  void g.do(p, {t: 'stawka-torow', razy, zgodaPlaci})
const dymki = (g: TestGame, p: Player): Toast[] =>
  g.sent.flatMap(({to, event}) => (to === `gracz:${p.id}` && event[0] === 'dymek' ? [event[1]] : []))

describe('własna opłata za tory', () => {
  it('kto jej nie zmienił, bierze tyle, co zawsze, i tyle samo płaci pociąg ze starego zapisu', () => {
    const {g, ala, t} = cudzaLinia()
    expect(ala.stawka).toBeUndefined()
    expect(t.tory).toBeUndefined()
    expect(stawkaPociagu(g.game, t, ala.id)).toBe(1)
  })

  it('prognoza kursu zgadza się z tym, co zejdzie z konta', () => {
    const s = cudzaLinia()
    const o = zasieg(s)!
    expect(o.komu).toHaveLength(1)
    expect(o.komu[0]).toMatchObject({id: s.ala.id, kto: 'ala', razy: 1})
    expect(o.komplet).toBeGreaterThan(o.komu[0]!.zl)
    zapisz(s)
    // Dojazd na pierwszy przystanek nie należy do okrążenia
    const {t, g, olek} = s
    const naKoncu = (): boolean => t.status === 'stacja' && t.motion.v === 0
    const postoj = (): void => {
      g.run(60, () => t.status === 'jazda')
      g.run(200, naKoncu)
    }
    postoj()
    const przed = olek.ksiega!.razem.minus.oplaty ?? 0
    postoj()
    postoj()
    const zaplacil = olek.ksiega!.razem.minus.oplaty! - przed
    expect(zaplacil).toBeGreaterThan(0)
    expect(zaplacil).toBeLessThanOrEqual(o.komu[0]!.zl + 1)
    expect(zaplacil).toBeGreaterThanOrEqual(o.komu[0]!.zl - 2)
    // Obie strony widzą w księdze, z kim się rozliczyły
    expect(olek.ksiega!.zKim![s.ala.id]!.minus.oplaty).toBe(olek.ksiega!.razem.minus.oplaty)
    expect(s.ala.ksiega!.zKim![olek.id]!.plus.oplaty).toBe(s.ala.ksiega!.razem.plus.oplaty)
    expect(g.do(olek, {t: 'finanse'}).finanse!.zKim![s.ala.id]!.kto).toBe('ala')
  })

  it('opłata za godzinę nigdy nie wychodzi wyższa, niż zapowiada kurs', () => {
    const s = cudzaLinia()
    const o = zasieg(s)!
    zapisz(s)
    s.g.run(60)
    const suma = (): number => s.olek.ksiega!.razem.minus.oplaty ?? 0
    const przed = suma()
    s.g.run(600)
    const naprawde = (suma() - przed) * 6
    const zapowiedz = (o.komu[0]!.zl * 3600) / o.obieg
    expect(naprawde).toBeLessThanOrEqual(zapowiedz * 1.03)
    // Puste perony to najszybsza jazda, więc obie liczby są wtedy prawie takie same
    expect(naprawde).toBeGreaterThan(zapowiedz * 0.9)
  })

  it('zarobek na odcinku odejmuje opłaty i mówi, ile ich było', () => {
    const s = cudzaLinia()
    const odcinek = () => s.g.do(s.olek, {t: 'zasieg', train: s.t.id, stops: [s.stops[0]!], tryb: 'wahadlo'}).reach!.stops.find(o => o.id === s.stops[1])!
    const zwykly = odcinek()
    // Pociąg stoi przy peronie, a nie na jego środku, więc do pokonania ma o kilka pól mniej niż cała linia
    expect(Math.abs(zwykly.tory! - LINE * TRACK_FEE * specOf(s.t).length)).toBeLessThan(3)
    stawka(s.g, s.ala, 0)
    const darmo = odcinek()
    expect(darmo.tory).toBeUndefined()
    expect(darmo.pay - zwykly.pay).toBe(zwykly.tory)
    expect(zasieg(s)).toBeUndefined()
  })

  it('wyższą od zwykłej płaci tylko ten, kto ją widział, zanim zapisał kurs', () => {
    const s = cudzaLinia()
    const stara = zasieg(s)!
    stawka(s.g, s.ala, 3)
    // Podwyżka weszła, gdy panel był już otwarty
    expect(() => zapisz(s, stara)).toThrow('Właśnie zmieniła się cena za cudze tory')
    expect(s.t.driver).toBeNull()
    const nowa = zasieg(s)!
    expect(nowa.komu[0]!.zl).toBeGreaterThan(stara.komu[0]!.zl * 2.9)
    zapisz(s, nowa)
    expect(stawkaPociagu(s.g.game, s.t, s.ala.id)).toBe(3)
    // Kto zapisuje kurs, nie pokazując cen, płaci na razie po staremu
    const drugi = cudzaLinia()
    stawka(drugi.g, drugi.ala, 3)
    drugi.g.do(drugi.olek, {t: 'zatrudnij', train: drugi.t.id, stops: drugi.stops, tryb: 'wahadlo'})
    expect(stawkaPociagu(drugi.g.game, drugi.t, drugi.ala.id)).toBe(1)
  })

  it('kurs wzięty z innego pojazdu razem z numerem linii też pilnuje ceny', () => {
    const s = cudzaLinia()
    const stara = zasieg(s)!
    zapisz(s, stara)
    // Drugi taki sam pociąg Olka na tych samych torach Ali
    const home = s.g.world.towns.get(s.g.world.spawnTown!)!
    layLine(s.g, s.olek.id, home.id, home.x + 40, home.y + 120, ['sa134'])
    const drugi = [...s.g.world.trains.values()].find(one => one.name === 'Pomiar' && one !== s.t)!
    s.g.world.removeTrain(drugi)
    Object.assign(drugi, {stops: [], driver: null, throttle: 0})
    drugi.motion = {...drugi.motion, y: home.y + 60}
    s.g.world.addTrain(drugi)
    const ceny = (o: OplatyKursu): [number, number][] => o.komu.map(k => [k.id, k.razy])
    const wez = (o: OplatyKursu): void =>
      void s.g.do(s.olek, {t: 'zatrudnij', train: drugi.id, stops: s.stops, tryb: 'wahadlo', wzor: s.t.id, tory: ceny(o)})
    stawka(s.g, s.ala, 3)
    expect(() => wez(stara)).toThrow('Właśnie zmieniła się cena za cudze tory')
    expect(drugi.driver).toBeNull()
    wez({...stara, komu: stara.komu.map(k => ({...k, razy: 3}))})
    expect(stawkaPociagu(s.g.game, drugi, s.ala.id)).toBe(3)
    expect(drugi.linia).toBe(s.t.linia)
  })
  it('podwyżka czeka dobę, a właściciel pociągu od razu dostaje kwotę przed i po', () => {
    const s = cudzaLinia()
    const {g, ala, olek, t} = s
    const zwykla = zasieg(s)!.komu[0]!.zl
    zapisz(s)
    g.run(20)
    expect(t.tory![ala.id]).toEqual({razy: 1})
    stawka(g, ala, 2)
    const dymek = dymki(g, olek).find(d => say(d.text).startsWith('Drożeją tory'))
    expect(dymek!.kurs).toBe(t.id)
    expect(say(dymek!.text)).toContain(`za kurs ${zwykla}`)
    expect(say(dymek!.text)).toMatch(new RegExp(`za dobę ${2 * zwykla - 1}|za dobę ${2 * zwykla}`))
    expect(stawkaPociagu(g.game, t, ala.id)).toBe(1)
    // Panel kursu pokazuje obie kwoty, a ponowne zapisanie tego samego kursu doby nie skraca
    expect(zasieg(s)!.komu[0]).toMatchObject({razy: 1, zl: zwykla, potem: {od: g.now + PODWYZKA_MS}})
    zapisz(s)
    expect(stawkaPociagu(g.game, t, ala.id)).toBe(1)
    g.now += PODWYZKA_MS - 60_000
    g.run(0.1)
    expect(stawkaPociagu(g.game, t, ala.id)).toBe(1)
    g.now += 60_000
    g.run(0.1)
    expect(stawkaPociagu(g.game, t, ala.id)).toBe(2)
    expect(dymki(g, olek).filter(d => say(d.text).startsWith('Drożeją tory'))).toHaveLength(1)
    // Obniżka działa od razu
    stawka(g, ala, 0.5)
    expect(stawkaPociagu(g.game, t, ala.id)).toBe(0.5)
  })

  it('nieobecny właściciel pociągu przeczyta o podwyżce po powrocie', () => {
    const s = cudzaLinia()
    zapisz(s)
    s.g.run(20)
    s.g.game.leave(s.olek.id)
    stawka(s.g, s.ala, 2)
    expect(s.olek.news.map(say).some(n => n.startsWith('Drożeją tory, właściciel: ala'))).toBe(true)
  })

  it('ludzie ze zgodą jadą za darmo, a gdy mają zapłacić, też dostają dobę', () => {
    const s = cudzaLinia()
    const {g, ala, olek, t} = s
    zapisz(s)
    g.run(10)
    Object.assign(ala, {friends: [olek.id], zgody: [olek.id]})
    expect(stawkaPociagu(g.game, t, ala.id)).toBe(0)
    expect(zasieg(s)).toBeUndefined()
    const przed = olek.ksiega!.razem.minus.oplaty
    g.run(20)
    expect(olek.ksiega!.razem.minus.oplaty).toBe(przed)
    stawka(g, ala, 1, true)
    expect(stawkaPociagu(g.game, t, ala.id)).toBe(0)
    g.now += PODWYZKA_MS
    expect((g.run(0.1), stawkaPociagu(g.game, t, ala.id))).toBe(1)
  })

  it('odrzuca ceny spoza zakresu i zbyt częste zmiany', () => {
    const {g, ala} = cudzaLinia()
    for (const razy of [-1, -0.01, 3.01, 1e6, NaN, Infinity, '2', null])
      expect(g.refusal(ala, {t: 'stawka-torow', razy: razy as number, zgodaPlaci: false})).toContain('najwyżej 3 razy')
    expect(ala.stawka).toBeUndefined()
    stawka(g, ala, 2)
    expect(g.refusal(ala, {t: 'stawka-torow', razy: 3, zgodaPlaci: false})).toContain('raz na kilka minut')
    // To samo jeszcze raz to nie zmiana
    stawka(g, ala, 2)
    g.now += ZMIANA_MS
    g.run(0.1)
    stawka(g, ala, 3)
    expect(ala.stawka!.razy).toBe(3)
  })

  it('bez pieniędzy jedzie się na gapę, a konto nie schodzi pod zero', () => {
    const s = cudzaLinia()
    zapisz(s)
    s.olek.money = 2
    s.g.run(40)
    expect(s.olek.money).toBeGreaterThanOrEqual(0)
    expect(s.t.status).not.toBe('brak-trasy')
  })

  it('cena i zapowiedź przeżywają zapis świata', () => {
    const store = new Store(':memory:')
    const s = cudzaLinia(store)
    zapisz(s)
    s.g.run(20)
    stawka(s.g, s.ala, 3)
    s.g.world.save()
    const dalej = new TestGame(store)
    expect(dalej.world.players.get(s.ala.id)!.stawka!.razy).toBe(3)
    expect(dalej.world.trains.get(s.t.id)!.tory![s.ala.id]).toMatchObject({razy: 1, nowa: 3})
  })

  it('po połączeniu postaci stawki i rozliczenia przechodzą na nowy numer', () => {
    const s = cudzaLinia()
    const {g, ala, olek, t} = s
    zapisz(s)
    g.run(40)
    const nowa = g.join('druga')
    Object.assign(nowa, {level: 30, grane: 1e5})
    Object.assign(ala, {grane: 1e5})
    const wzial = ala.ksiega!.zKim![olek.id]!.plus.oplaty
    merge(g.game, nowa, ala, nowa)
    expect(Object.keys(t.tory!)).toEqual([String(nowa.id)])
    expect(Object.keys(olek.ksiega!.zKim!)).toEqual([String(nowa.id)])
    expect(nowa.ksiega!.zKim![olek.id]!.plus.oplaty).toBe(wzial)
    // Dwie postacie, które płaciły sobie nawzajem, stają się jedną i nie mają już czego rozliczać
    Object.assign(olek, {grane: 1e5})
    g.now += 25 * GODZINA
    g.run(0.1)
    merge(g.game, nowa, olek, nowa)
    expect(Object.keys(nowa.ksiega!.zKim ?? {})).toEqual([])
  })
})

describe('reguły stawki', () => {
  it('zaokrąglają do ćwiartek i nie przyjmują byle czego', () => {
    expect([0, 0.3, 1.13, MAX_STAWKA].map(stawkaZ)).toEqual([0, 0.25, 1.25, 3])
    expect([-0.1, 3.1, NaN, undefined, '1', {}].map(stawkaZ)).toEqual([null, null, null, null, null, null])
  })

  it('obniżka od razu, podwyżka po dobie, a druga podwyżka liczy dobę od nowa', () => {
    expect(obowiazuje(undefined, 0.5, 0)).toEqual({razy: 0.5})
    expect(obowiazuje(undefined, 2, 0)).toEqual({razy: 1, nowa: 2, od: PODWYZKA_MS})
    const czeka = {razy: 1, nowa: 2, od: PODWYZKA_MS}
    expect(obowiazuje(czeka, 2, 5)).toBe(czeka)
    expect(obowiazuje(czeka, 3, 5)).toEqual({razy: 1, nowa: 3, od: 5 + PODWYZKA_MS})
    expect(obowiazuje(czeka, 1.5, 5)).toEqual({razy: 1, nowa: 1.5, od: PODWYZKA_MS})
    expect(obowiazuje(czeka, 1, 5)).toEqual({razy: 1})
    expect(obowiazuje(czeka, 2, PODWYZKA_MS)).toEqual({razy: 2})
    // Zmiana w tę i z powrotem nie skraca ani jednej doby
    expect(obowiazuje(obowiazuje(czeka, 0, 5), 3, 6)).toEqual({razy: 0, nowa: 3, od: 6 + PODWYZKA_MS})
  })
})
