import {describe, expect, it, vi} from 'vitest'
import {celeNa, ruchOf, skad, zasiegBezDrutu} from '../src/server/sim/autobusy.ts'
import {closedTo} from '../src/server/sim/kraksy.ts'
import {nawroty} from '../src/server/sim/nawrot.ts'
import {trips} from '../src/server/sim/objazd.ts'
import {armadaOf} from '../src/server/sim/statki.ts'
import {specOf} from '../src/server/sim/trains.ts'
import {peronyAt} from '../src/server/sim/tramwaje.ts'
import {zKabin} from '../src/server/sim/zasieg.ts'
import {Store} from '../src/server/store.ts'
import type {Player, Station, Train} from '../src/server/types.ts'
import {vehicle} from '../src/shared/catalog/vehicles.ts'
import type {Dir} from '../src/shared/geo.ts'
import {say} from '../src/shared/i18n/tlumacz.ts'
import type {Dojazdy} from '../src/shared/protocol.ts'
import {sequence} from '../src/shared/random.ts'
import {Plac} from './plac.ts'
import {TestGame} from './pomoc.ts'
import {linia, statek} from './promy-pomoc.ts'
import {losoweMiasto, ulice} from './ulice.ts'

type Opcje = {ile?: number; szukaj?: string; typy?: string[]; moje?: boolean}

/** Pyta tak jak panel: co chwilę, dopóki serwer liczy */
function pytaj(g: TestGame, p: Player, s: Station, opcje: Opcje = {}): Dojazdy {
  for (let i = 0; i < 3000; i++) {
    const wynik = g.do(p, {t: 'dojada', station: s.id, ...opcje})
    if (!wynik.pending) return wynik.dojazdy!
    // Każdy takt ma swój przydział czasu na liczenie. Sieci przystani poznają się w taktach, a poza tym świat ma stać, żeby było co porównać.
    if (s.layer === 'woda') g.run(0.1)
    else g.game.tick++
  }
  throw new Error('Serwer liczy bez końca')
}
const nazwy = (d: Dojazdy): string[] => d.lista.map(w => w.name)
const czemu = ({brak}: Dojazdy): string => (brak ? say(brak.text) : '')

const DIESEL = 'sa133'
const PRAD = 'en57'

describe('kto dojedzie na przystanek po torach', () => {
  it('jest ten, kto przy nim stoi, i ten, kto ma do niego tor, z odległością po torach', () => {
    const g = new Plac()
    g.tor([
      [0, 0],
      [60, 0],
      [60, 40]
    ])
    const a = g.stop('A', 10)
    const b = g.stop('B', 60, 30, {axis: 4})
    g.pociag(DIESEL, 11, 0, {name: 'Stoi'})
    g.pociag(DIESEL, 40, 0, {name: 'Daleko'})
    const d = pytaj(g, g.p, a)
    expect(nazwy(d)).toEqual(['Stoi', 'Daleko'])
    expect(d).toMatchObject({razem: 2, moich: 2, pasuje: 2})
    expect(d.brak).toBeUndefined()
    expect(d.lista[0]).toMatchObject({stoi: true, far: 0})
    // Cofa się o całą swoją długość, a potem jedzie do środka peronu
    expect(d.lista[1]!.stoi).toBeUndefined()
    expect(d.lista[1]!.far).toBe(30)
    expect(pytaj(g, g.p, b).lista.map(w => w.far)).toEqual([20 + 30, 49 + 30])
  })

  it('kto ma ten przystanek w kursie, jest przed bliższymi, a nikt niczego nie udaje', () => {
    const g = new Plac()
    g.tor([
      [0, 0],
      [200, 0]
    ])
    const [a, b] = [g.stop('A', 10), g.stop('B', 190)]
    g.pociag(DIESEL, 40, 0, {name: 'Bliski'})
    const kursowy = g.pociag('maluch', 170, 0, {name: 'Kursowy'})
    g.zatrudnij(kursowy, [a, b])
    const [pierwszy, drugi] = pytaj(g, g.p, a).lista
    expect(pierwszy).toMatchObject({name: 'Kursowy', kurs: true, jedzie: true})
    expect(pierwszy!.status).toBeDefined()
    expect(drugi!.name).toBe('Bliski')
    // Bez maszynisty nie ma stanu, bo nic nie robi
    expect(drugi!.status).toBeUndefined()
    expect(drugi!.kurs).toBeUndefined()
  })

  it('po rozebraniu toru znika od razu, a pusta lista mówi, co jest przerwane', () => {
    const g = new Plac()
    g.tor([
      [0, 0],
      [100, 0]
    ])
    const a = g.stop('A', 10)
    g.pociag(DIESEL, 60, 0, {name: 'Sam'})
    expect(nazwy(pytaj(g, g.p, a))).toEqual(['Sam'])
    g.put(g.p, 3030, 3002)
    g.do(g.p, {t: 'zburz-tor', layer: 'rail', tiles: [[3030, 3000]]})
    const d = pytaj(g, g.p, a)
    expect(d).toMatchObject({lista: [], razem: 0, moich: 0, brak: {rada: 'tor', kto: 'Sam'}})
    expect(czemu(d)).toBe('Tor do przystanku A jest przerwany: brakuje 1 pola.')
    // Pokazuje pole bez szyn, a nie przystanek dwadzieścia pól dalej
    expect(d).toMatchObject({brak: {x: 3030, y: 3000}})
  })

  it('elektryczny potrzebuje drutu na całej drodze, także nad samym przystankiem', () => {
    const g = new Plac()
    const tor = g.tor(
      [
        [0, 0],
        [100, 0]
      ],
      {drut: true}
    )
    const a = g.stop('A', 10)
    g.pociag(PRAD, 60, 0, {name: 'Elektryczny'})
    g.pociag(DIESEL, 90, 0, {name: 'Spalinowy'})
    const drut = (i: number, jest: boolean): void => {
      g.world.setTile('wire', tor[i]!.x, tor[i]!.y, jest ? 1 : 0)
      g.game.network.wired([{...tor[i]!, bit: 1}])
    }
    expect(nazwy(pytaj(g, g.p, a))).toEqual(['Elektryczny', 'Spalinowy'])
    for (const i of [10, 30]) {
      drut(i, false)
      expect(nazwy(pytaj(g, g.p, a)), `bez drutu na polu ${i}`).toEqual(['Spalinowy'])
      drut(i, true)
    }
    expect(nazwy(pytaj(g, g.p, a))).toEqual(['Elektryczny', 'Spalinowy'])
    // Gdy jeździ tu tylko elektryczny, pusta lista mówi, ile drutu brakuje
    for (const t of g.world.trains.values()) if (t.name === 'Spalinowy') g.world.removeTrain(t)
    drut(30, false)
    g.run(9)
    const d = pytaj(g, g.p, a)
    expect(d.brak).toMatchObject({rada: 'drut', kto: 'Elektryczny'})
    expect(czemu(d)).toBe('Do przystanku A brakuje drutu na 1 polu')
  })

  it('znak kierunku nie puszcza pod prąd, a zgodnie z nim się jedzie', () => {
    const g = new Plac()
    // Dwa przystanki na linii z jednym odcinkiem w środku, na który da się wjechać tylko w jedną stronę
    const tor = g.tor([
      [0, 0],
      [120, 0]
    ])
    for (const x of [20, 40, 80, 100])
      g.tor([
        [x, 0],
        [x + 1, 1],
        [x + 8, 1]
      ])
    const [a, b] = [g.stop('A', 10), g.stop('B', 110)]
    g.pociag(DIESEL, 114, 0, {name: 'Wschodni'})
    g.pociag(DIESEL, 14, 0, {name: 'Zachodni'})
    const znak = (dir: Dir): void => {
      g.put(g.p, tor[60]!.x, tor[60]!.y + 2)
      g.do(g.p, {t: 'semafor', x: tor[60]!.x, y: tor[60]!.y, dir, strzalka: true})
    }
    expect(nazwy(pytaj(g, g.p, a)).toSorted()).toEqual(['Wschodni', 'Zachodni'])
    znak(2)
    expect(nazwy(pytaj(g, g.p, a))).toEqual(['Zachodni'])
    expect(nazwy(pytaj(g, g.p, b)).toSorted()).toEqual(['Wschodni', 'Zachodni'])
  })

  it('cudzy tor zamknięty dla innych odcina obcych, ale nie gospodarza ani znajomego ze zgodą', () => {
    const g = new Plac()
    const [host, gosc] = [g.join('gospodarz'), g.join('gosc')]
    g.tor([
      [0, 0],
      [40, 0]
    ])
    g.tor(
      [
        [40, 0],
        [80, 0]
      ],
      {owner: host}
    )
    g.tor([
      [80, 0],
      [120, 0]
    ])
    const a = g.stop('A', 10)
    for (const [name, owner] of [
      ['Mój', g.p],
      ['Gospodarza', host],
      ['Gościa', gosc]
    ] as const)
      g.pociag(DIESEL, name === 'Mój' ? 110 : name === 'Gościa' ? 100 : 90, 0, {name, owner})
    g.put(g.p, 3100, 3002)
    expect(nazwy(pytaj(g, g.p, a))).toEqual(['Mój', 'Gospodarza', 'Gościa'])
    g.do(host, {t: 'tylko-moje', on: true})
    expect(nazwy(pytaj(g, g.p, a))).toEqual(['Gospodarza'])
    expect(czemu(pytaj(g, g.p, a))).toContain('prywatny tor')
    host.zgody.push(gosc.id)
    g.run(9)
    expect(nazwy(pytaj(g, g.p, a))).toEqual(['Gospodarza', 'Gościa'])
  })

  it('na losowych sieciach odpowiada tak samo jak szukanie trasy z każdego pociągu osobno', () => {
    let tak = 0
    let nie = 0
    for (let seed = 1; seed <= 12; seed++) {
      const g = new Plac(seed)
      const obcy = g.join('obcy')
      const r = sequence(seed * 31 + 7)
      const los = (n: number): number => Math.floor(r() * n)
      // Kilka długich torów w poziomie, połączonych tu i tam na skos, z kawałkami bez drutu i cudzymi
      const rzedy = [0, 6, 12, 18]
      for (const y of rzedy)
        g.tor(
          [
            [0, y],
            [90, y]
          ],
          {drut: r() < 0.7, owner: r() < 0.3 ? obcy : g.p}
        )
      for (let i = 0; i < 7; i++) {
        const [y, x, wprawo] = [rzedy[los(3)]!, 12 + los(60), r() < 0.5]
        g.tor(
          [
            [wprawo ? x : x + 6, y],
            [wprawo ? x + 6 : x, y + 6]
          ],
          {drut: r() < 0.8}
        )
      }
      const stacje = rzedy.flatMap((y, i) => [g.stop(`Z${i}`, 4, y), g.stop(`W${i}`, 86, y)])
      for (let i = 0; i < 4; i++) {
        const [x, y] = [3000 + 8 + los(74), 3000 + rzedy[los(4)]!]
        g.put(g.p, x, y + 2)
        g.game.act(g.p.id, {t: 'semafor', x, y, dir: r() < 0.5 ? 2 : 6, strzalka: true})
      }
      for (let i = 0; i < 14; i++)
        g.pociag(r() < 0.5 ? PRAD : DIESEL, 8 + los(74), rzedy[los(4)]!, {name: `P${i}`, owner: r() < 0.25 ? obcy : g.p})
      if (seed % 3 === 0) g.do(obcy, {t: 'tylko-moje', on: true})
      g.put(g.p, 3045, 3009)

      const {network} = g.game
      const wprost = (t: Train, od: Station, to: Station): boolean =>
        peronyAt(g.game, od).some(a =>
          peronyAt(g.game, to).some(b => network.route('rail', a, null, b, specOf(t).electric, {closed: closedTo(g.game, t)}))
        )
      const osobno = (t: Train, to: Station): boolean => {
        const {electric} = specOf(t)
        const closed = closedTo(g.game, t)
        const starty = [...zKabin(g.game, t, t.motion), ...nawroty(g.game, t, t.motion, closed).map(one => one.start)]
        const dojedzie = (s: Station): boolean =>
          peronyAt(g.game, s).some(q => starty.some(z => network.route('rail', z, z.heading, q, electric, {closed})))
        const znane = new Set(stacje.filter(dojedzie))
        for (const s of znane) for (const o of stacje) if (!znane.has(o) && wprost(t, s, o)) znane.add(o)
        return znane.has(to)
      }
      for (const s of stacje) {
        const jest = new Map(pytaj(g, g.p, s, {ile: 400}).lista.map(w => [w.id, w.far]))
        for (const t of g.world.trains.values()) {
          // Kto już stoi przy peronie, nie musi mieć do niego drogi
          if (jest.get(t.id) === 0) continue
          const ma = osobno(t, s)
          expect(jest.has(t.id), `ziarno ${seed}, ${t.name} do ${s.name}`).toBe(ma)
          if (ma) tak++
          else nie++
        }
      }
    }
    expect(tak).toBeGreaterThan(300)
    expect(nie).toBeGreaterThan(100)
  })

  it('odległość zgadza się z trasą, którą pociąg naprawdę pojedzie', () => {
    const g = new Plac()
    g.tor([
      [0, 0],
      [120, 0]
    ])
    g.tor([
      [30, 0],
      [36, 6],
      [80, 6],
      [86, 0]
    ])
    const a = g.stop('A', 10)
    for (const x of [40, 60, 100]) {
      const t = g.pociag(DIESEL, x, 0, {name: `Z ${x}`})
      const [trasa] = trips(g.game, t, t.motion, a, {})
      const w = pytaj(g, g.p, a).lista.find(one => one.id === t.id)!
      expect(w.far).toBe(Math.round(g.game.network.costOf(trasa!.route) + (trasa!.turned ? g.game.network.costOf(trasa!.way.dirs) : 0)))
      g.world.removeTrain(t)
      g.run(9)
    }
  })
})

describe('kto dojedzie na przystanek ulicami', () => {
  it('na losowych miastach autobusy i trolejbusy trafiają tak samo jak przy szukaniu trasy', () => {
    let tak = 0
    let nie = 0
    for (const seed of [2, 6]) {
      const m = losoweMiasto(seed, 5)
      const {g, p} = m
      // Druty wiszą nad co drugą ulicą, więc jedne trolejbusy dojadą, a inne nie
      for (let x = 0; x < 62; x++) for (let y = 0; y < 62; y++) if (g.world.road(x, y) && y % 24 < 14) g.world.setSiec(x, y, p.id)
      ruchOf(g.game).nawi.drut++
      const typy = ['solaris-12', 'maz-203t', 'hess-25', 'skoda-9tr', 'gimbus']
      m.przystanki.slice(0, 20).forEach((s, i) => {
        g.put(p, s.x, s.y)
        g.game.act(p.id, {t: 'kup-pociag', vehicle: typy[i % typy.length]!, station: s.id})
      })
      const autobusy = [...g.world.trains.values()].filter(t => t.layer === 'bus')
      expect(autobusy.length).toBeGreaterThan(10)
      const {nawi} = ruchOf(g.game)
      for (const s of m.przystanki.slice(0, 12)) {
        const lista = new Map(pytaj(g, p, s, {ile: 400}).lista.map(w => [w.id, w]))
        for (const t of autobusy) {
          const w = lista.get(t.id)
          if (w?.stoi) continue
          const {o, s: od} = skad(g.game, t.motion)
          const trasa = nawi.trasa(o, od, celeNa(g.game, s), zasiegBezDrutu(t))
          expect(!!w, `miasto ${seed}, ${t.name} do ${s.name}`).toBe(!!trasa)
          if (trasa) {
            tak++
            // Nawigacja omija skręty i drugą stronę ulicy, więc jej droga bywa dłuższa, ale nigdy krótsza
            expect(w!.far).toBeLessThanOrEqual(Math.round(trasa.long) + 1)
          } else nie++
        }
      }
    }
    expect(tak).toBeGreaterThan(100)
    expect(nie).toBeGreaterThan(20)
  })

  it('ciężarówka jest tylko przy rampie, a autobus tylko przy przystanku dla ludzi', () => {
    const m = ulice(60)
    m.ulica({x: 2, y: 20}, {x: 50, y: 20})
    const [a, rampa] = [m.przystanek(6, 20, 2, 4), m.przystanek(40, 20, 2, 4, 'bus-rampa')]
    const bus = m.autobus('solaris-12', a)
    expect(nazwy(pytaj(m.g, m.p, a))).toEqual([bus.name])
    const d = pytaj(m.g, m.p, rampa)
    expect(d.lista).toEqual([])
    expect(czemu(d)).toBe('Nie masz na ulicach żadnej ciężarówki, a na tę rampę wjeżdżają tylko one.')
    const woz = m.autobus('zuk-a11', rampa)
    m.g.run(9)
    expect(nazwy(pytaj(m.g, m.p, rampa))).toEqual([woz.name])
    expect(nazwy(pytaj(m.g, m.p, a))).toEqual([bus.name])
  })

  it('przy terminalu na torach nie każe szukać pociągu komuś, kto przyjechał ciężarówką, tylko mówi, gdzie ona staje', () => {
    const g = new Plac()
    g.tor([
      [0, 0],
      [60, 0]
    ])
    const terminal = Object.assign(g.stop('Terminal', 20), {type: 'rail-terminal'})
    const powod = czemu(pytaj(g, g.p, terminal))
    expect(powod).toContain('To stacja na torach')
    expect(powod).toContain('Ciężarówki stają przy rampie na ulicy')
    // Zwykły peron nie udaje rampy, więc zostaje przy krótkim zdaniu
    expect(czemu(pytaj(g, g.p, g.stop('Peron', 40)))).toBe('Nie masz na torach żadnego pociągu.')
    g.pociag(DIESEL, 50, 0, {name: 'Swój'})
    expect(nazwy(pytaj(g, g.p, terminal))).toEqual(['Swój'])
  })

  it('przerwana ulica i brak sieci mają swoje powody', () => {
    const m = ulice(60)
    m.ulica({x: 2, y: 20}, {x: 24, y: 20})
    m.ulica({x: 28, y: 20}, {x: 50, y: 20})
    const [a, b] = [m.przystanek(6, 20, 2, 4), m.przystanek(40, 20, 2, 4)]
    const bus = m.autobus('solaris-12', a)
    const d = pytaj(m.g, m.p, b)
    expect(d.brak?.kto).toBe(bus.name)
    expect(czemu(d)).toContain('nie da się stąd dojechać ulicami')
    m.g.world.removeTrain(bus)
    for (let x = 2; x <= 24; x++) m.g.world.setSiec(x, 20, m.p.id)
    m.ulica({x: 24, y: 20}, {x: 28, y: 20})
    ruchOf(m.g.game).nawi.drut++
    const tro = m.autobus('skoda-9tr', a)
    m.g.run(9)
    const e = pytaj(m.g, m.p, b)
    expect(e.brak).toMatchObject({rada: 'siec', kto: tro.name})
    expect(czemu(e)).toContain('kończą się druty')
    for (let x = 24; x <= 50; x++) m.g.world.setSiec(x, 20, m.p.id)
    ruchOf(m.g.game).nawi.drut++
    expect(nazwy(pytaj(m.g, m.p, b))).toEqual([tro.name])
  })
})

describe('kto dopłynie do przystani', () => {
  it('statek z tej samej wody jest na liście, a wrak nie', () => {
    const {g, p, stacje} = linia(new TestGame(new Store(':memory:'), 5), 2, {seed: 5})
    const [a, b] = stacje as [Station, Station]
    const s = statek(g, p, 'tramwaj-wodny', a)
    expect(pytaj(g, p, a).lista).toMatchObject([{id: s.id, statek: s.color, stoi: true, far: 0}])
    const [w] = pytaj(g, p, b).lista
    expect(w).toMatchObject({id: s.id, name: 'Próba'})
    expect(w!.far).toBeGreaterThan(5)
    s.sunk = g.game.time
    g.run(9)
    const d = pytaj(g, p, b)
    expect(d.lista).toEqual([])
    expect(czemu(d)).toBe('Nie masz na wodzie żadnego statku.')
  })

  it('cudzy statek z odkrytej okolicy da się obejrzeć z daleka, a z nieodkrytej nie', () => {
    const {g, p, stacje} = linia(new TestGame(new Store(':memory:'), 5), 2, {seed: 5})
    const obcy = g.join('obcy')
    const s = statek(g, p, 'tramwaj-wodny', stacje[0]!)
    expect(armadaOf(g.game).owned.get(p.id)?.has(s)).toBe(true)
    expect(g.do(obcy, {t: 'statki', statek: s.id}).statki).toEqual([])
    g.put(obcy, s.x, s.y)
    expect(g.do(obcy, {t: 'statki', statek: s.id}).statki).toMatchObject([{id: s.id}])
    expect(g.do(obcy, {t: 'statki'}).statki).toEqual([])
  })
})

describe('co z listy widzi gracz', () => {
  function dwoje(): {g: Plac; obcy: Player; a: Station} {
    const g = new Plac()
    const obcy = g.join('obcy')
    g.tor([
      [0, 0],
      [400, 0]
    ])
    const a = g.stop('A', 10)
    g.stop('B', 390)
    return {g, obcy, a}
  }

  it('najpierw własne, potem cudze, a o cudzym nie ma nic prywatnego', () => {
    const {g, obcy, a} = dwoje()
    const t = g.pociag(DIESEL, 20, 0, {name: 'Cudzy', owner: obcy})
    Object.assign(t, {earned: 12_345, zamowienia: [{ulepszenie: 'silnik', zaplacone: 900}]})
    g.pociag(DIESEL, 60, 0, {name: 'Własny'})
    g.put(g.p, 3020, 3002)
    const d = pytaj(g, g.p, a)
    expect(nazwy(d)).toEqual(['Własny', 'Cudzy'])
    expect(d).toMatchObject({razem: 2, moich: 1})
    expect(Object.keys(d.lista[1]!).toSorted()).toEqual(['far', 'id', 'name', 'owner', 'ownerName', 'type'])
    expect(JSON.stringify(d)).not.toMatch(/12345|900|zamowienia/)
  })

  it('o cudzym pojeździe w nieodkrytej okolicy nie ma ani słowa, a własny widać zawsze', () => {
    const {g, obcy, a} = dwoje()
    g.pociag(DIESEL, 380, 0, {name: 'Ukryty', owner: obcy})
    const moj = g.pociag(DIESEL, 300, 0, {name: 'Własny'})
    g.put(g.p, 3010, 3002)
    const d = pytaj(g, g.p, a)
    expect(d).toMatchObject({razem: 1, moich: 1, pasuje: 1})
    expect(nazwy(d)).toEqual(['Własny'])
    expect(nazwy(pytaj(g, g.p, a, {szukaj: 'ukryty'}))).toEqual([])
    // Ten sam wynik w pamięci serwera, a drugi gracz widzi swoje
    g.put(obcy, 3010, 3002)
    expect(nazwy(pytaj(g, obcy, a))).toEqual(['Ukryty'])
    g.put(obcy, moj.motion.x, moj.motion.y)
    expect(nazwy(pytaj(g, obcy, a))).toEqual(['Ukryty', 'Własny'])
  })

  it('przystanku z nieodkrytej okolicy nie da się podejrzeć po numerze', () => {
    const {g, obcy, a} = dwoje()
    expect(g.refusal(obcy, {t: 'dojada', station: a.id})).toBe('Nie ma takiego przystanku')
    expect(g.refusal(obcy, {t: 'dojada', station: 999_999})).toBe('Nie ma takiego przystanku')
  })

  it('kto nie ma nic na torach, dowiaduje się tego, a kto trzyma pociąg w garażu, że ma go wyprowadzić', () => {
    const {g, a} = dwoje()
    expect(czemu(pytaj(g, g.p, a))).toBe('Nie masz na torach żadnego pociągu.')
    const t = g.pociag(DIESEL, 60, 0, {name: 'Garażowany'})
    g.do(g.p, {t: 'do-garazu', train: t.id})
    g.run(9)
    expect(czemu(pytaj(g, g.p, a))).toContain('Garażowany stoi w garażu')
  })

  it('szuka po nazwie i po rodzaju, zwęża do własnych i oddaje tyle wierszy, ile trzeba', () => {
    const {g, obcy, a} = dwoje()
    for (let i = 0; i < 60; i++) g.pociag(DIESEL, 20 + i * 5, 0, {name: `Skład ${i}`, owner: i % 3 ? g.p : obcy})
    const domyslny = g.pociag('maluch', 350, 0, {name: 'x'})
    for (let x = 0; x < 400; x += 20) g.put(g.p, 3000 + x, 3002)
    const d = pytaj(g, g.p, a)
    expect(d).toMatchObject({razem: 61, moich: 41, pasuje: 61})
    expect(d.lista).toHaveLength(40)
    expect(pytaj(g, g.p, a, {ile: 80}).lista).toHaveLength(61)
    expect(pytaj(g, g.p, a, {ile: 80, moje: true})).toMatchObject({pasuje: 41, razem: 61})
    expect(nazwy(pytaj(g, g.p, a, {szukaj: 'SKLAD 17'}))).toEqual(['Skład 17'])
    // Nazwa z katalogu jest u każdego w jego języku, więc klient dosyła rodzaje, które pasują
    expect(pytaj(g, g.p, a, {szukaj: 'little one', typy: ['maluch']}).lista).toEqual([])
    domyslny.name = vehicle('maluch').name
    expect(pytaj(g, g.p, a, {szukaj: 'little one', typy: ['maluch']}).lista).toMatchObject([{id: domyslny.id}])
  })
})

describe('setki pojazdów', () => {
  it('tory przegląda się raz dla wszystkich, a kolejne pytania biorą gotowy wynik', () => {
    const g = new Plac()
    for (const y of [0, 4, 8, 12])
      g.tor([
        [0, y],
        [2000, y]
      ])
    for (let x = 100; x < 2000; x += 200)
      for (const y of [0, 4, 8])
        g.tor([
          [x, y],
          [x + 4, y + 4]
        ])
    const a = g.stop('A', 20)
    for (let i = 0; i < 600; i++) g.pociag(i % 2 ? DIESEL : 'maluch', 10 + Math.floor(i / 4) * 13, (i % 4) * 4, {name: `N${i}`})
    const przeglad = vi.spyOn(g.game.network, 'przeglad')
    let najdluzej = 0
    let pytan = 0
    for (let gotowe = false; !gotowe; pytan++) {
      g.game.tick++
      const began = performance.now()
      const wynik = g.do(g.p, {t: 'dojada', station: a.id})
      najdluzej = Math.max(najdluzej, performance.now() - began)
      gotowe = !wynik.pending
      if (gotowe) expect(wynik.dojazdy!.razem).toBeGreaterThan(500)
    }
    // Jeden przegląd na spalinowe i ani jednego więcej, choć pociągów jest sześćset
    expect(przeglad.mock.calls.length).toBeLessThanOrEqual(2)
    expect(pytan).toBeGreaterThan(1)
    // Rata ma cztery milisekundy; zapas jest na zajęty komputer
    expect(najdluzej).toBeLessThan(60)
    const {length} = przeglad.mock.calls
    pytaj(g, g.p, a, {szukaj: 'N7'})
    pytaj(g, g.p, a, {ile: 200})
    expect(przeglad.mock.calls).toHaveLength(length)
  })

  it('jedno pytanie na raz nie zabiera całego taktu, choćby pytało wielu', () => {
    const m = losoweMiasto(4, 6)
    m.przystanki.slice(0, 24).forEach(s => {
      m.g.put(m.p, s.x, s.y)
      m.g.game.act(m.p.id, {t: 'kup-pociag', vehicle: 'solaris-12', station: s.id})
    })
    m.g.game.tick++
    const began = performance.now()
    let czekaja = 0
    for (const s of m.przystanki) if (m.g.do(m.p, {t: 'dojada', station: s.id}).pending) czekaja++
    expect(performance.now() - began).toBeLessThan(120)
    expect(czekaja).toBeGreaterThan(0)
  })
})
