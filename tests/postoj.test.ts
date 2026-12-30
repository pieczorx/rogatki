import {describe, expect, it} from 'vitest'
import {specOf} from '../src/server/sim/trains.ts'
import type {Player, Station, Train} from '../src/server/types.ts'
import {VEHICLE_LIST} from '../src/shared/catalog/vehicles.ts'
import {say} from '../src/shared/i18n/tlumacz.ts'
import {headTile} from '../src/shared/motion.ts'
import {sequence} from '../src/shared/random.ts'
import {Plac} from './plac.ts'

const DIESEL = 'sa133'
const EMU = 'en57'

const powod = (g: Plac, t: Train): string => say(g.game.trainInfo(t).powod?.text ?? '')
const dymki = (g: Plac, p: Player): string[] =>
  g.sent.flatMap(s => (s.to === `gracz:${p.id}` && s.event[0] === 'dymek' ? [say(s.event[1].text)] : []))

describe('dlaczego stoi', () => {
  it('nos w nos bez mijanki: mówi o tym i pokazuje miejsce, w którym się zmieści', () => {
    const g = new Plac()
    g.tor([
      [0, 0],
      [150, 0]
    ])
    const [a, b] = [g.stop('A', 5), g.stop('B', 145)]
    const [t, o] = [g.pociag(DIESEL, 12), g.pociag(DIESEL, 135, 0, {name: 'Drugi'})]
    g.zatrudnij(t, [b, a])
    g.zatrudnij(o, [a, b])
    expect(g.run(60, () => powod(g, t).includes('nos w nos'))).toBe(true)
    const info = g.game.trainInfo(t).powod!
    expect(info.rada).toBe('mijanka')
    expect(powod(g, t)).toBe('Stoi nos w nos z pojazdem Drugi i nie ma go gdzie ominąć. Pomoże mijanka.')
  })

  it('kto przepuszcza drugiego, mówi, że ustępuje, a po odjeździe powód znika', () => {
    const g = new Plac()
    g.tor([
      [0, 0],
      [150, 0]
    ])
    // Ślepa bocznica: przodem mija się tylko na mijance, a tu ktoś musi się cofnąć
    g.tor([
      [60, 0],
      [61, 1],
      [84, 1]
    ])
    const [a, b] = [g.stop('A', 5), g.stop('B', 145)]
    const [t, o] = [g.pociag(DIESEL, 12), g.pociag(DIESEL, 135, 0, {name: 'Drugi'})]
    g.zatrudnij(t, [b, a])
    g.zatrudnij(o, [a, b])
    const slowa = new Set<string>()
    g.run(180, () => {
      for (const one of [t, o]) slowa.add(powod(g, one))
    })
    expect([...slowa].some(s => s.startsWith('Ustępuje:'))).toBe(true)
    expect(g.run(120, () => !powod(g, t) && !powod(g, o) && t.motion.v > 1)).toBe(true)
  })

  it('elektryczny bez drutu mówi, ilu pól drutu brakuje i gdzie, także gdy prowadzi gracz', () => {
    const g = new Plac()
    g.tor(
      [
        [0, 0],
        [60, 0]
      ],
      {drut: true}
    )
    const [a, b] = [g.stop('A', 5), g.stop('B', 55)]
    const t = g.pociag(EMU, 12)
    g.zatrudnij(t, [a, b])
    g.run(5)
    // Ktoś zdjął drut w środku linii
    const bez = [28, 29, 30, 31].map(x => ({x: a.x - 5 + x, y: a.y, bit: 1}))
    for (const {x, y} of bez) g.world.setTile('wire', x, y, 0)
    g.game.network.wired(bez)
    expect(g.run(60, () => t.status === 'brak-pradu')).toBe(true)
    expect(g.game.trainInfo(t).powod).toMatchObject({rada: 'drut'})
    expect(powod(g, t)).toMatch(/brakuje drutu na 4 polach/)

    const sam = new Plac()
    sam.tor([
      [0, 0],
      [60, 0]
    ])
    const mine = sam.pociag(EMU, 12)
    Object.assign(mine, {driver: {kind: 'gracz', id: sam.p.id}, throttle: 1})
    sam.run(2)
    expect(powod(sam, mine)).toBe('Nad dalszym torem nie ma drutu, a ten pojazd jeździ na prąd.')
    expect(mine.motion.v).toBe(0)
  })

  it('przerwany tor ma swoje miejsce na mapie', () => {
    const g = new Plac()
    g.tor([
      [0, 0],
      [100, 0]
    ])
    const [a, b] = [g.stop('A', 5), g.stop('B', 95)]
    const t = g.pociag(DIESEL, 12)
    g.zatrudnij(t, [a, b])
    expect(g.run(60, () => t.status === 'jazda' && t.next === 1)).toBe(true)
    g.put(g.p, a.x + 45, a.y + 2)
    g.do(g.p, {t: 'zburz-tor', layer: 'rail', tiles: [[a.x + 45, a.y]]})
    expect(g.run(90, () => t.status === 'brak-trasy')).toBe(true)
    expect(powod(g, t)).toBe('W tym miejscu brakuje toru na trasie do przystanku B. Połóż go albo ułóż kurs od nowa.')
    expect(g.game.trainInfo(t).powod).toMatchObject({x: a.x + 45, y: a.y, rada: 'tor'})
  })

  it('burzenie toru zatrzymuje tylko tych, którzy mieli tędy jechać', () => {
    const g = new Plac()
    g.tor([
      [0, 0],
      [200, 0]
    ])
    g.tor([
      [80, 0],
      [84, 4],
      [84, 20]
    ])
    const [a, b] = [g.stop('A', 5), g.stop('B', 195)]
    const t = g.pociag(DIESEL, 12)
    g.zatrudnij(t, [b, a])
    g.run(4)
    expect(t.motion.v).toBeGreaterThan(0)
    const zburz = (x: number, y: number): void => {
      g.put(g.p, a.x - 5 + x, a.y + y + 2)
      g.do(g.p, {t: 'zburz-tor', layer: 'rail', tiles: [[a.x - 5 + x, a.y + y]]})
    }
    const {length} = t.route
    zburz(84, 12)
    expect(t.route).toHaveLength(length)
    // Boczny tor odchodzi od głównego, ale nikt nim nie jedzie
    zburz(82, 2)
    expect(g.run(60, () => t.motion.v === 0)).toBe(true)
    expect(headTile(t.motion).x).toBeGreaterThan(b.x - 5)
    zburz(100, 0)
    expect(g.run(60, () => t.status === 'brak-trasy')).toBe(true)
  })

  it('przed zajętym torem staje przed przejazdem, a nie na nim', () => {
    const g = new Plac()
    g.tor([
      [0, 0],
      [150, 0]
    ])
    const [a, b] = [g.stop('A', 5), g.stop('B', 145)]
    g.world.addCrossing({x: a.x + 93, y: a.y, category: 'W', sign: true, owner: g.p.id, accidents: 0})
    const [t, stoi] = [g.pociag(DIESEL, 12), g.pociag(DIESEL, 104)]
    g.zatrudnij(t, [b, a])
    expect(g.run(40, () => t.motion.v === 0 && t.status !== 'stacja')).toBe(true)
    expect(headTile(t.motion).x).toBeLessThan(a.x + 93)
    // Bez przejazdu podjechałby pod sam zderzak
    expect(headTile(stoi.motion).x - headTile(t.motion).x).toBeGreaterThan(specOf(stoi).length + 1)
    g.run(3)
    const x = headTile(t.motion).x
    g.run(6)
    expect(headTile(t.motion).x).toBe(x)
  })
})

describe('laweta', () => {
  const cudzy = (): {g: Plac; olek: Player; jego: Station; t: Train} => {
    const g = new Plac()
    const olek = g.join('olek')
    olek.level = 30
    olek.money = 1e7
    g.tor([
      [0, 0],
      [100, 0]
    ])
    g.tor(
      [
        [0, 40],
        [60, 40]
      ],
      {owner: olek}
    )
    g.stop('Moja', 50)
    const jego = g.stop('Olkowa', 30, 40, {owner: olek})
    return {g, olek, jego, t: g.pociag(DIESEL, 40, 0, {owner: olek, name: 'Zawalidroga'})}
  }

  it('gospodarz odsyła obcy pociąg na przystanek jego właściciela, a tamten się o tym dowiaduje', () => {
    const {g, olek, jego, t} = cudzy()
    g.run(1)
    // Po tym panel wie, komu pokazać guzik „Odeślij”
    expect(g.game.trainInfo(t).gosc).toBe(g.p.id)
    g.do(g.p, {t: 'odeslij', train: t.id})
    expect(Math.abs(headTile(t.motion).y - jego.y)).toBe(0)
    expect(dymki(g, olek)).toContain('ala odsyła pojazd Zawalidroga na przystanek Olkowa, bo zagradzał tor.')
    // U siebie już nikomu nie przeszkadza
    expect(g.game.trainInfo(t).gosc).toBeUndefined()
    expect(g.refusal(g.p, {t: 'odeslij', train: t.id})).toBe('Odesłać można tylko pojazd, który stoi na twoim torze')
  })

  it('nie odeśle pociągu, który jedzie albo dopiero stanął na przystanku', () => {
    const {g, olek, t} = cudzy()
    const [a, b] = [g.stop('Pierwsza', 10), g.stop('Druga', 90)]
    g.zatrudnij(t, [a, b], 'petla', olek)
    g.run(3)
    expect(g.refusal(g.p, {t: 'odeslij', train: t.id})).toContain('właśnie jedzie')
    expect(g.run(60, () => t.motion.v === 0)).toBe(true)
    expect(g.refusal(g.p, {t: 'odeslij', train: t.id})).toContain('pół minuty')
  })

  it('burzenie toru pod obcym pociągiem proponuje odesłanie zamiast samej odmowy', () => {
    const {g, t} = cudzy()
    const {x, y} = headTile(t.motion)
    g.put(g.p, x, y + 2)
    const wynik = g.game.act(g.p.id, {t: 'zburz-tor', layer: 'rail', tiles: [[x, y]]})
    expect(wynik).toMatchObject({ok: false, zawadza: [t.id]})
    g.do(g.p, {t: 'odeslij', train: t.id})
    g.do(g.p, {t: 'zburz-tor', layer: 'rail', tiles: [[x, y]]})
  })

  it('porzucony na cudzym torze po dziesięciu minutach odjeżdża sam', () => {
    const {g, jego, t} = cudzy()
    g.run(9 * 60)
    expect(headTile(t.motion).y).not.toBe(jego.y)
    g.run(2 * 60)
    expect(headTile(t.motion).y).toBe(jego.y)
  })

  it('własny pociąg bez maszynisty odstawia na przystanek, na którym nikt nie staje, i mówi o tym raz', () => {
    const g = new Plac()
    g.tor([
      [0, 0],
      [100, 0]
    ])
    g.tor([
      [0, 40],
      [60, 40]
    ])
    const [a, srodek, b] = [g.stop('Pierwsza', 10), g.stop('Środkowa', 50), g.stop('Druga', 90)]
    const boczna = g.stop('Boczna', 30, 40)
    const stoi = g.pociag(DIESEL, 60, 0, {name: 'Zawalidroga'})
    const tam = structuredClone(stoi.motion)
    const t = g.pociag(DIESEL, 12)
    g.zatrudnij(t, [a, srodek, b])
    expect(g.run(180, () => headTile(stoi.motion).y === boczna.y)).toBe(true)
    // Stawia go tam jeszcze raz
    stoi.motion = tam
    g.game.network.wired([{...headTile(tam), bit: 1}])
    expect(headTile(stoi.motion).y).not.toBe(boczna.y)
    expect(g.run(180, () => headTile(stoi.motion).y === boczna.y)).toBe(true)
    expect(dymki(g, g.p).filter(s => s.startsWith('Pojazd Zawalidroga zagradza tor'))).toHaveLength(1)
  })

  it('laweta i kupno działają u gospodarza, dopóki nie zamknie torów', () => {
    const {g, olek} = cudzy()
    const otwarty = [...g.world.stations.values()].find(s => s.name === 'Moja')!
    g.put(olek, otwarty.x, otwarty.y + 2)
    const t = g.world.trains.get(g.do(olek, {t: 'kup-pociag', vehicle: DIESEL, station: otwarty.id}).id!)!
    g.do(g.p, {t: 'tylko-moje', on: true})
    expect(g.refusal(olek, {t: 'kup-pociag', vehicle: DIESEL, station: otwarty.id})).toContain('To prywatny tor')
    expect(g.refusal(olek, {t: 'przywolaj', train: t.id, station: otwarty.id})).toContain('To prywatny tor')
  })
})

describe('zamówienia w biegu', () => {
  it('wagon kupiony w biegu doczepia się na najbliższym postoju, a pieniądze schodzą od razu', () => {
    const g = new Plac()
    g.tor(
      [
        [-20, 0],
        [150, 0]
      ],
      {drut: true}
    )
    const [a, b] = [g.stop('A', 5), g.stop('B', 125)]
    const lok = VEHICLE_LIST.find(v => v.class === 'lokomotywa' && v.traction === 'elektryczny' && v.pull > 2)!.id
    const t = g.pociag(lok, 30)
    g.zatrudnij(t, [b, a])
    g.run(4)
    expect(t.motion.v).toBeGreaterThan(1)
    const kasa = g.p.money
    g.do(g.p, {t: 'kup-wagon', train: t.id, vehicle: 'wagon-120a'})
    g.do(g.p, {t: 'kup-wagon', train: t.id, vehicle: 'wagon-120a'})
    g.do(g.p, {t: 'ulepsz-pociag', train: t.id, upgrade: 'trabka'})
    const [wagon, , trabka] = t.zamowienia!
    expect(kasa - g.p.money).toBe(2 * wagon!.zaplacone + trabka!.zaplacone)
    expect([t.cars.length, t.zamowienia?.length]).toEqual([1, 3])
    // Odwołane wraca co do złotówki
    g.do(g.p, {t: 'odwolaj-zamowienie', train: t.id, index: 1})
    expect(kasa - g.p.money).toBe(wagon!.zaplacone + trabka!.zaplacone)
    expect(g.run(60, () => !t.zamowienia)).toBe(true)
    expect(t.status).toBe('stacja')
    expect(t.cars.map(c => c.type)).toEqual([lok, 'wagon-120a'])
    expect(t.cars[0]!.upgrades).toEqual(['trabka'])
    expect(g.run(90, () => t.next === 0)).toBe(true)
  })

  it('sprzedany pociąg oddaje pieniądze za to, co jeszcze nie przyjechało', () => {
    const g = new Plac()
    g.tor([
      [0, 0],
      [60, 0]
    ])
    const t = g.pociag(DIESEL, 30)
    t.zamowienia = [{wagon: 'wagon-120a', zaplacone: 1234}]
    const kasa = g.p.money
    g.do(g.p, {t: 'sprzedaj-pociag', train: t.id})
    expect(g.p.money - kasa).toBeGreaterThanOrEqual(1234)
  })
})

describe('ruch wielu pociągów', () => {
  /** Losowa linia z mijankami, dwutorowymi końcami i przejazdami. Bez semaforów, bo wtedy maszyniści radzą sobie sami. */
  function linia(seed: number, semafory: boolean): {g: Plac; pociagi: Train[]} {
    const r = sequence(seed)
    const int = (a: number, b: number): number => a + Math.floor(r() * (b - a + 1))
    const g = new Plac()
    const n = int(160, 300)
    g.tor([
      [-12, 0],
      [n + 12, 0]
    ])
    for (const [a, b] of [
      [-8, 12],
      [n - 12, n + 8]
    ] as const)
      g.tor([
        [a, 0],
        [a + 2, 2],
        [b - 2, 2],
        [b, 0]
      ])
    const stops = [g.stop('Początek', 2)]
    for (let x = int(40, 80); x < n - 40; x += int(40, 90)) stops.push(g.stop(`S${x}`, x))
    stops.push(g.stop('Koniec', n - 2))
    let mijanek = 0
    for (let x = int(30, 60); x < n - 40; x += int(50, 90)) {
      const l = int(18, 26)
      if (stops.some(s => [x, x + l].some(q => Math.abs(s.x - 3000 - q) < 4))) continue
      g.tor([
        [x, 0],
        [x + 1, 1],
        [x + l - 1, 1],
        [x + l, 0]
      ])
      mijanek++
      if (!semafory) continue
      g.semafor(x - 1, 0, 2)
      g.semafor(x + l + 1, 0, 6)
      g.semafor(x + l - 1, 1, 1)
      g.semafor(x + 1, 0, 6)
    }
    for (let i = 0; i < 5; i++) {
      const x = 3000 + int(16, n - 16)
      if (!stops.some(s => s.x === x)) g.world.addCrossing({x, y: 3000, category: 'W', sign: true, owner: g.p.id, accidents: 0})
    }
    const pociagi = Array.from({length: Math.min(4, mijanek + 2)}, (_, i) => {
      const t = g.pociag(DIESEL, i % 2 ? n - 3 : 4, i > 1 ? 2 : 0, {name: `Nr ${i}`})
      g.zatrudnij(t, i % 2 ? stops.toReversed() : stops, 'wahadlo')
      return t
    })
    return {g, pociagi}
  }

  it.each([
    [3, false],
    [17, false],
    [31, false],
    [45, false],
    [10, true],
    [38, true]
  ])('losowa linia nr %i, semafory: %s: przez kwadrans nikt nie utyka na dobre', (seed, semafory) => {
    const {g, pociagi} = linia(seed, semafory)
    const stan = pociagi.map(t => ({t, next: t.next, od: g.now, zastoj: 0, postojow: 0}))
    g.run(15 * 60, () => {
      for (const o of stan) {
        if (o.t.next !== o.next) Object.assign(o, {next: o.t.next, od: g.now, postojow: o.postojow + 1})
        o.zastoj = Math.max(o.zastoj, g.now - o.od)
      }
    })
    for (const {zastoj, postojow} of stan) {
      expect(zastoj).toBeLessThan(5 * 60_000)
      expect(postojow).toBeGreaterThan(8)
    }
    const kraksy = g.events('efekt').filter(([, e]) => e.t === 'czolowka' && e.v >= 1.5)
    expect(kraksy.length).toBeLessThanOrEqual(1)
  })
})
