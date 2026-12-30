import {describe, expect, it} from 'vitest'
import {eraseEverything} from '../src/server/usuwanie.ts'
import {merge} from '../src/server/laczenie.ts'
import {doGarazu} from '../src/server/sim/garaz.ts'
import {World} from '../src/server/world.ts'
import type {Player, Station, Train} from '../src/server/types.ts'
import {cenaLawety} from '../src/shared/garaz.ts'
import {say} from '../src/shared/i18n/tlumacz.ts'
import {headTile} from '../src/shared/motion.ts'
import {Plac} from './plac.ts'
import {ulice} from './ulice.ts'

const DIESEL = 'sa133'

const dymki = (g: Plac, p: Player): string[] =>
  g.sent.flatMap(s => (s.to === `gracz:${p.id}` && s.event[0] === 'dymek' ? [say(s.event[1].text)] : []))
const naLiscie = (g: Plac, t: Train, p = g.p) => g.do(p, {t: 'pociagi'}).trains!.find(one => one.id === t.id)
const linia = (g: Plac): {a: Station; b: Station} => {
  g.tor([
    [0, 0],
    [100, 0]
  ])
  return {a: g.stop('Pierwsza', 10), b: g.stop('Druga', 90)}
}
const LAWETA_S = 70

describe('garaż', () => {
  it('pojazd z cudzego toru, który nie ma dokąd wrócić, czeka w garażu z powodem, a dowóz jest za darmo', () => {
    const g = new Plac()
    const olek = g.join('olek')
    Object.assign(olek, {level: 30, money: 1e6})
    const {a, b} = linia(g)
    const t = g.pociag(DIESEL, 40, 0, {owner: olek, name: 'Zawalidroga'})
    g.run(1)
    g.do(g.p, {t: 'odeslij', train: t.id})
    // Nie stoi na niczyim torze i nikomu nie zawadza, ale właściciel wie, gdzie jest i dlaczego
    expect(g.world.trains.has(t.id)).toBe(false)
    expect([...g.game.track.on.values()].flat()).toEqual([])
    const wiersz = naLiscie(g, t, olek)!
    expect(wiersz).toMatchObject({status: 'garaz', garaz: {cena: 0}})
    expect(say(wiersz.garaz!.powod)).toContain('ala')
    expect(dymki(g, olek).at(-1)).toContain('garaż')
    // Obcy tego pojazdu już nie widzi, a jego nikt nie zaczepi
    expect(g.refusal(g.p, {t: 'odeslij', train: t.id})).toBe('Nie ma takiego pojazdu')

    const kasa = olek.money
    g.do(olek, {t: 'przywolaj', train: t.id, station: b.id})
    expect(naLiscie(g, t, olek)!.garaz).toMatchObject({dokad: b.id})
    expect(g.run(LAWETA_S, () => g.world.trains.has(t.id))).toBe(true)
    expect(Math.abs(headTile(t.motion).x - b.x)).toBeLessThan(8)
    expect(olek.money).toBe(kasa)
    expect(t.garaz).toBeUndefined()
    expect(naLiscie(g, t, olek)).toMatchObject({status: 'stacja'})
    void a
  })

  it('wraca z tym samym maszynistą, kursem, wagonami, malowaniem i zamówieniami i sam rusza do pracy', () => {
    const g = new Plac()
    const {a, b} = linia(g)
    const t = g.pociag('sm42', 12)
    g.do(g.p, {t: 'kup-wagon', train: t.id, vehicle: 'wagon-120a'})
    g.do(g.p, {t: 'maluj', train: t.id, index: 0, paint: {body: '#112233', accent: '#445566'}})
    g.zatrudnij(t, [b, a])
    expect(g.run(90, () => t.motion.v > 1)).toBe(true)
    g.do(g.p, {t: 'ulepsz-pociag', train: t.id, upgrade: 'trabka'})
    expect(g.refusal(g.p, {t: 'do-garazu', train: t.id})).toContain('jedzie')
    expect(g.run(90, () => t.motion.v === 0)).toBe(true)
    const przed = structuredClone({cars: t.cars, stops: t.stops, driver: t.driver, earned: t.earned})
    t.zamowienia = [{ulepszenie: 'klima', zaplacone: 7}]
    g.do(g.p, {t: 'do-garazu', train: t.id})
    expect(t).toMatchObject({...przed, zamowienia: [{ulepszenie: 'klima', zaplacone: 7}], status: 'garaz'})
    expect(say(naLiscie(g, t)!.garaz!.powod)).toBe('Stoi tu na twoje życzenie.')
    // Schowany na życzenie: za lawetę płaci się jeden procent ceny składu
    const cena = cenaLawety(t.cars)
    expect(cena).toBeGreaterThan(0)
    const kasa = g.p.money
    g.do(g.p, {t: 'przywolaj', train: t.id, station: a.id})
    expect(kasa - g.p.money).toBe(cena)
    // Zmiana zdania w drodze nic już nie kosztuje
    g.do(g.p, {t: 'przywolaj', train: t.id, station: b.id})
    expect(kasa - g.p.money).toBe(cena)
    expect(g.run(LAWETA_S, () => g.world.trains.has(t.id))).toBe(true)
    expect(t).toMatchObject({driver: przed.driver, stops: przed.stops})
    // Zamówienie montuje się od razu po dowozie
    expect(t.zamowienia).toBeUndefined()
    expect(g.run(60, () => t.motion.v > 2)).toBe(true)
  })

  it('pasażerowie wracają na przystanek, na którym wsiedli, a towar zostaje w wagonach', () => {
    const g = new Plac()
    const {a, b} = linia(g)
    const t = g.pociag(DIESEL, 50)
    t.groups = [{from: a.id, to: b.id, count: 9}]
    t.cars.push({type: 'wegiarka', load: {goods: 'wegiel', amount: 12}})
    a.waiting[b.id] = 1
    g.do(g.p, {t: 'do-garazu', train: t.id})
    expect(a.waiting[b.id]).toBe(10)
    expect(t.groups).toEqual([])
    expect(t.cars[1]!.load).toEqual({goods: 'wegiel', amount: 12})
  })

  it('przeżywa restart, sprzedaż, malowanie i zmianę nazwy, a kursu z garażu nie da się ułożyć', () => {
    const g = new Plac()
    const {a, b} = linia(g)
    const t = g.pociag(DIESEL, 50)
    g.do(g.p, {t: 'do-garazu', train: t.id})
    g.do(g.p, {t: 'maluj', train: t.id, index: 0, paint: {body: '#112233', accent: '#445566'}})
    g.do(g.p, {t: 'nazwij-pociag', train: t.id, name: 'Garażowy', price: 1e6})
    g.do(g.p, {t: 'przywolaj', train: t.id, station: a.id})
    expect(g.refusal(g.p, {t: 'zatrudnij', train: t.id, stops: [a.id, b.id]})).toContain('garaż')
    expect(g.do(g.p, {t: 'pociag', train: t.id}).pociag).toMatchObject({station: null, info: {garaz: {dokad: a.id}, name: 'Garażowy'}})
    expect([...g.game.track.on.values()].flat()).toEqual([])
    g.world.save()

    const po = new World(g.world.store, 1)
    expect(po.trains.has(t.id)).toBe(false)
    expect(po.garaz.get(t.id)).toMatchObject({name: 'Garażowy', garaz: {dokad: a.id}, cars: [{paint: {body: '#112233'}}]})

    const kasa = g.p.money
    g.do(g.p, {t: 'sprzedaj-pociag', train: t.id})
    expect(g.p.money).toBeGreaterThan(kasa)
    expect(naLiscie(g, t)).toBeUndefined()
    g.world.save()
    expect(new World(g.world.store, 1).garaz.size).toBe(0)
  })

  it('pierwszeństwo ma wolny tor przy własnym przystanku, a cudzego toru laweta nie tyka', () => {
    const g = new Plac()
    const olek = g.join('olek')
    linia(g)
    g.tor(
      [
        [0, 40],
        [60, 40]
      ],
      {owner: olek}
    )
    // Ten przystanek należy do Olka, ale tor pod nim jest cudzy
    g.stop('Gościnna', 70, 0, {owner: olek})
    const dom = g.stop('Domowa', 30, 40, {owner: olek})
    const [t, drugi] = [g.pociag(DIESEL, 40, 0, {owner: olek}), g.pociag(DIESEL, 60, 0, {owner: olek, name: 'Drugi'})]
    g.run(1)
    g.do(g.p, {t: 'odeslij', train: t.id})
    expect(headTile(t.motion).y).toBe(dom.y)
    // Przy przystanku zajmuje cały tor, więc drugi ma już miejsce tylko w garażu
    const zastawia = g.pociag(DIESEL, 40, 40, {owner: olek, name: 'Trzeci'})
    g.world.placeTrain(zastawia)
    for (let x = 10; x < 60; x += 5) g.pociag(DIESEL, x, 40, {owner: olek, name: 'Tłok'})
    g.run(1)
    g.do(g.p, {t: 'odeslij', train: drugi.id})
    expect(drugi.status).toBe('garaz')
  })

  it('laweta czeka, aż zwolni się tor, a gdy przystanek zniknie, pojazd wraca do garażu bez drugiej opłaty', () => {
    const g = new Plac()
    g.tor([
      [0, 0],
      [8, 0]
    ])
    g.tor([
      [0, 20],
      [60, 20]
    ])
    const ciasna = g.stop('Ciasna', 4)
    const stoi = g.pociag(DIESEL, 6, 0, {name: 'Stoi'})
    const t = g.pociag(DIESEL, 40, 20)
    g.do(g.p, {t: 'do-garazu', train: t.id})
    g.do(g.p, {t: 'przywolaj', train: t.id, station: ciasna.id})
    expect(g.run(LAWETA_S, () => t.garaz?.czeka === true)).toBe(true)
    expect(dymki(g, g.p).filter(s => s.includes('aż zwolni się tor'))).toHaveLength(1)
    g.run(20)
    expect(dymki(g, g.p).filter(s => s.includes('aż zwolni się tor'))).toHaveLength(1)
    g.do(g.p, {t: 'sprzedaj-pociag', train: stoi.id})
    expect(g.run(10, () => g.world.trains.has(t.id))).toBe(true)

    g.do(g.p, {t: 'do-garazu', train: t.id})
    g.do(g.p, {t: 'przywolaj', train: t.id, station: ciasna.id})
    g.world.removeStation(ciasna)
    expect(g.run(LAWETA_S, () => t.garaz?.dokad === undefined)).toBe(true)
    expect(naLiscie(g, t)!.garaz).toMatchObject({cena: 0})
  })

  it('liczy się do limitu i do darmowego egzemplarza, a przy łączeniu i usuwaniu postaci idzie za właścicielem', () => {
    const g = new Plac()
    const olek = g.join('olek')
    const {a} = linia(g)
    const t = g.pociag('drezyna', 50)
    g.do(g.p, {t: 'do-garazu', train: t.id})
    g.put(g.p, a.x, a.y + 2)
    expect(g.refusal(g.p, {t: 'kup-pociag', vehicle: 'drezyna', station: a.id})).toContain('jeden na osobę')

    const jego = g.pociag(DIESEL, 60, 0, {owner: olek})
    Object.assign(olek, {level: 30, grane: 1e6})
    doGarazu(g.game, jego, 'Próba.', true)
    merge(g.game, g.p, olek, g.p)
    expect(jego.owner).toBe(g.p.id)
    expect([...g.world.taborOf(g.p.id)].map(one => one.status)).toEqual(['garaz', 'garaz'])

    eraseEverything(g.game, g.p)
    expect(g.world.garaz.size).toBe(0)
  })

  it('po kraksie, gdy nie ma gdzie postawić pociągu, dźwig odstawia go do garażu, a nie próbuje w kółko', () => {
    const g = new Plac()
    const olek = g.join('olek')
    // Cudza linia, na którą już go nie wpuszczą, a własnego przystanku brak
    linia(g)
    const t = g.pociag(DIESEL, 50, 0, {owner: olek})
    g.do(g.p, {t: 'tylko-moje', on: true})
    Object.assign(t, {status: 'wykolejony', waitUntil: g.now + 1000})
    g.run(3)
    expect(t.status).toBe('garaz')
    expect(say(t.garaz!.powod)).toContain('kraksie')
  })

  it('autobus chowa się i wraca tak samo jak pociąg', () => {
    const m = ulice()
    m.ulica({x: 0, y: 10}, {x: 40, y: 10})
    const [a, b] = [m.przystanek(8, 10, 2, 4), m.przystanek(30, 10, 2, 4)]
    const t = m.autobus('autosan-h9', a)
    m.kurs(t, a, b)
    m.g.run(3)
    m.g.run(60, () => t.motion.v === 0)
    m.g.do(m.p, {t: 'do-garazu', train: t.id})
    expect(m.g.world.trains.has(t.id)).toBe(false)
    m.g.run(5)
    m.g.do(m.p, {t: 'przywolaj', train: t.id, station: b.id})
    expect(m.g.run(LAWETA_S, () => m.g.world.trains.has(t.id))).toBe(true)
    expect(m.g.run(60, () => t.motion.v > 2)).toBe(true)
  })
})

describe('sprzedany pojazd', () => {
  it('nie wraca z zaświatów, choć ktoś jeszcze na niego czekał', () => {
    const g = new Plac()
    const {a, b} = linia(g)
    g.stop('Boczna', 50)
    const stoi = g.pociag(DIESEL, 60, 0, {name: 'Zawalidroga'})
    const t = g.pociag(DIESEL, 12)
    g.zatrudnij(t, [b, a])
    expect(g.run(60, () => g.game.track.trip(t).wait?.by === stoi)).toBe(true)
    // Tyle czeka, że przy następnym zaglądnięciu wezwie lawetę
    g.game.track.trip(t).wait!.since = g.now - 60_000
    t.waitUntil = g.now + 60_000
    g.do(g.p, {t: 'sprzedaj-pociag', train: stoi.id})
    g.world.touch('pociag', stoi)
    g.world.moved('pociag', stoi)
    g.run(3)
    expect([...g.game.track.on.values()].flat()).not.toContain(stoi)
    expect(naLiscie(g, stoi)).toBeUndefined()
    g.world.save()
    expect(new World(g.world.store, 1).trains.has(stoi.id)).toBe(false)
  })

  it('właściciel dowiaduje się o tym na każdej karcie, choćby stał na drugim końcu świata', () => {
    const g = new Plac()
    linia(g)
    const t = g.pociag(DIESEL, 60)
    g.put(g.p, 200, 200)
    g.sent.length = 0
    g.do(g.p, {t: 'sprzedaj-pociag', train: t.id})
    expect(g.sent.some(s => s.to === `gracz:${g.p.id}` && s.event[0] === 'tabor' && s.event[1] === t.id)).toBe(true)
  })
})
