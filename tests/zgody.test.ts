import {describe, expect, it} from 'vitest'
import {merge} from '../src/server/laczenie.ts'
import {Store} from '../src/server/store.ts'
import type {Player} from '../src/server/types.ts'
import {eraseEverything} from '../src/server/usuwanie.ts'
import {wolno} from '../src/server/zgody.ts'
import {BUILDINGS} from '../src/shared/catalog/buildings.ts'
import {REFUND} from '../src/shared/balance.ts'
import type {Point} from '../src/shared/geo.ts'
import {type Msg, say} from '../src/shared/i18n/tlumacz.ts'
import {estateOf, needsDeed, plotAt, plotCorner} from '../src/shared/ziemia.ts'
import {closedTo} from '../src/server/sim/kraksy.ts'
import {dokoncz, layLine, TestGame} from './pomoc.ts'

/** Dwoje znajomych: gospodarz z ziemią i gość, który chciałby na niej budować */
function dwoje(store?: Store): {g: TestGame; host: Player; guest: Player} {
  const g = new TestGame(store)
  const [host, guest] = [g.join('Basia'), g.join('Kuba')]
  for (const p of [host, guest]) Object.assign(p, {money: 1e6, level: 30, items: {telefon: 1}})
  Object.assign(host, {friends: [guest.id]})
  Object.assign(guest, {friends: [host.id]})
  return {g, host, guest}
}

const zgoda = (g: TestGame, kto: Player, komu: Player, on = true): void => void g.do(kto, {t: 'zgoda', player: komu.id, on})
const kawalki = (g: TestGame, p: Player): string[] =>
  g.sent.filter(s => s.to === `gracz:${p.id}` && s.event[0] === 'dymek').map(s => say((s.event[1] as {text: Msg}).text))

/** Kwadrat gołej łąki z kilku działek; każda jest potem gospodarza */
function laka(g: TestGame, host: Player, n = 3): Point {
  const home = g.world.towns.get(g.world.spawnTown!)!
  for (let r = 6; r < 60; r++)
    for (let a = 0; a < 40; a++) {
      const o = plotCorner(plotAt(home.x + Math.round(Math.cos(a) * r), home.y + Math.round(Math.sin(a) * r)))
      const tiles = Array.from({length: (n * 4) ** 2}, (_, i) => ({x: o.x + (i % (n * 4)), y: o.y + Math.floor(i / (n * 4))}))
      if (!tiles.every(q => needsDeed(g.world, q.x, q.y) && !g.world.blocked(q.x, q.y) && !g.world.parcel(plotAt(q.x, q.y)))) continue
      g.put(host, o.x, o.y)
      for (const plot of new Set(tiles.map(q => plotAt(q.x, q.y)))) g.do(host, {t: 'kup-dzialke', plot, price: 1e6})
      return o
    }
  throw new Error('Nie ma łąki')
}

const rzad = (o: Point, y: number, n = 6): [number, number][] => Array.from({length: n}, (_, i) => [o.x + i, o.y + y])

describe('zgoda na wspólne budowanie', () => {
  it('daje ją i cofa jeden przełącznik, a druga strona od razu o tym wie', () => {
    const {g, host, guest} = dwoje()
    expect(wolno(g.game, guest, host.id)).toBe(false)
    zgoda(g, host, guest)
    expect(wolno(g.game, guest, host.id)).toBe(true)
    // Zgoda działa w jedną stronę
    expect(wolno(g.game, host, guest.id)).toBe(false)
    expect(kawalki(g, guest).at(-1)).toContain('Basia pozwala ci budować u siebie')
    g.run(1)
    expect(g.sent.filter(s => s.to === `gracz:${guest.id}` && s.event[0] === 'ja').some(s => 'pozwalaja' in (s.event[1] as object))).toBe(
      true
    )
    expect(g.game.meOf(guest).pozwalaja).toEqual([host.id])
    expect(g.do(host, {t: 'telefon'}).phone!.friends[0]).toMatchObject({moze: true})
    expect(g.do(guest, {t: 'telefon'}).phone!.friends[0]).toMatchObject({pozwala: true})

    zgoda(g, host, guest, false)
    expect(wolno(g.game, guest, host.id)).toBe(false)
    expect(g.game.meOf(guest).pozwalaja).toEqual([])
  })

  it('dostaje ją tylko znajomy, a koniec znajomości ją zabiera', () => {
    const {g, host, guest} = dwoje()
    const obcy = g.join('Obcy')
    expect(g.refusal(host, {t: 'zgoda', player: obcy.id, on: true})).toBe('Nie masz tego numeru')
    zgoda(g, host, guest)
    zgoda(g, guest, host)
    g.do(guest, {t: 'usun-znajomego', player: host.id})
    expect([host.zgody, guest.zgody]).toEqual([[], []])
    expect(g.game.meOf(guest).pozwalaja).toEqual([])
  })

  it('gość kładzie u gospodarza drogę bez kupowania ziemi, a bez zgody nie położy nic', () => {
    const {g, host, guest} = dwoje()
    const o = laka(g, host)
    g.put(guest, o.x, o.y)
    const droga = {t: 'droga', path: rzad(o, 1)} as const
    expect(g.refusal(guest, droga)).toContain('może pozwolić ci tu budować')
    zgoda(g, host, guest)
    const przed = {host: host.money, guest: guest.money}
    g.do(guest, droga)
    expect(g.world.road(o.x + 2, o.y + 1)).not.toBe(0)
    expect(g.world.parcel(plotAt(o.x, o.y))!.owner).toBe(host.id)
    expect(host.money).toBe(przed.host)
    expect(guest.money).toBeLessThan(przed.guest)
    expect(kawalki(g, host).at(-1)).toBe('Kuba buduje na twojej ziemi')

    // Zwrot za rozbiórkę bierze gospodarz: gość nie zarabia na cudzych rzeczach
    const kasa = guest.money
    g.do(guest, {t: 'zburz-droge', tiles: rzad(o, 1)})
    expect(guest.money).toBe(kasa)
    expect(host.money).toBeGreaterThan(przed.host)
    // Kto burzył, ten płaci za cofnięcie, więc nikt nie drukuje pieniędzy
    const razem = host.money + guest.money
    const zwrot = host.money - przed.host
    g.do(guest, {t: 'cofnij-droge'})
    expect(host.money + guest.money).toBe(razem - zwrot)
  })

  it('po cofnięciu zgody nie da się już cofnąć roboty na cudzej ziemi', () => {
    const {g, host, guest} = dwoje()
    const o = laka(g, host)
    g.put(guest, o.x, o.y)
    zgoda(g, host, guest)
    g.do(guest, {t: 'droga', path: rzad(o, 1)})
    zgoda(g, host, guest, false)
    expect(g.refusal(guest, {t: 'cofnij-droge'})).toBe('To droga na cudzej ziemi')
    expect(g.world.road(o.x + 2, o.y + 1)).not.toBe(0)
  })

  it('dom gościa jest jego, a ziemia zostaje gospodarza, także po cofnięciu zgody', () => {
    const {g, host, guest} = dwoje()
    const o = laka(g, host)
    zgoda(g, host, guest)
    g.put(guest, o.x, o.y)
    const id = g.do(guest, {t: 'budynek', type: 'dom', x: o.x + 1, y: o.y + 1, name: 'Wspólna'}).id!
    dokoncz(g)
    const plot = plotAt(o.x + 1, o.y + 1)
    expect(g.world.buildings.get(id)!.owner).toBe(guest.id)
    expect(g.world.parcel(plot)!.owner).toBe(host.id)
    // Ziemia z domem gościa nie jest droższa, bo kupiec tego domu nie dostanie
    expect(estateOf(g.world, plot).value).toBeLessThan(BUILDINGS.get('dom')!.price!)

    zgoda(g, host, guest, false)
    expect(g.world.buildings.get(id)!.owner).toBe(guest.id)
    expect(g.refusal(guest, {t: 'budynek', type: 'dom', x: o.x + 5, y: o.y + 1})).toContain('nie sprzedaje')

    // Gospodarz sprzedaje ziemię: dom dalej należy do gościa
    const trzeci = g.join('Trzeci')
    Object.assign(trzeci, {money: 1e6, level: 30})
    g.do(host, {t: 'wystaw', plot, price: 500})
    g.put(trzeci, o.x, o.y)
    g.do(trzeci, {t: 'kup-dzialke', plot, price: 500})
    expect(g.world.parcel(plot)!.owner).toBe(trzeci.id)
    expect(g.world.buildings.get(id)!.owner).toBe(guest.id)

    // Nowy właściciel ziemi może ją uprzątnąć, a połowa ceny wraca do gościa
    const kasa = guest.money
    g.do(trzeci, {t: 'zburz-budynek', id})
    expect(guest.money - kasa).toBe(Math.round(BUILDINGS.get('dom')!.price! * REFUND))
    expect(g.world.buildings.has(id)).toBe(false)
  })

  it('gość nie zburzy domu gospodarza, nie sprzeda jego ziemi i nie da zgody dalej', () => {
    const {g, host, guest} = dwoje()
    const o = laka(g, host)
    zgoda(g, host, guest)
    const id = g.do(host, {t: 'budynek', type: 'dom', x: o.x + 1, y: o.y + 1, name: 'Moja'}).id!
    g.put(guest, o.x, o.y)
    expect(g.refusal(guest, {t: 'zburz-budynek', id})).toBe('To nie twój budynek')
    expect(g.refusal(guest, {t: 'wystaw', plot: plotAt(o.x, o.y), price: 1})).toBe('To nie twoja działka')
    const trzeci = g.join('Trzeci')
    expect(wolno(g.game, trzeci, host.id)).toBe(false)
    guest.friends.push(trzeci.id)
    trzeci.friends.push(guest.id)
    zgoda(g, guest, trzeci)
    expect(wolno(g.game, trzeci, host.id)).toBe(false)
  })

  it('gość może kupić od gospodarza działkę, na której i tak wolno mu budować', () => {
    const {g, host, guest} = dwoje()
    const o = laka(g, host)
    const plot = plotAt(o.x, o.y)
    zgoda(g, host, guest)
    g.do(host, {t: 'wystaw', plot, price: 700})
    g.put(guest, o.x, o.y)
    const kasa = host.money
    g.do(guest, {t: 'kup-dzialke', plot, price: 700})
    expect(g.world.parcel(plot)!.owner).toBe(guest.id)
    expect(host.money - kasa).toBe(700)
  })

  it('budynek nie stanie w połowie na cudzej ziemi', () => {
    const {g, host, guest} = dwoje()
    const o = laka(g, host)
    zgoda(g, host, guest)
    const plot = plotAt(o.x, o.y)
    g.do(host, {t: 'wystaw', plot, price: 100})
    g.put(guest, o.x, o.y)
    g.do(guest, {t: 'kup-dzialke', plot, price: 100})
    const duzy = [...BUILDINGS.values()].find(
      b => b.size === 2 && b.price && !b.plan && !b.nearWater && !b.deposit && !b.materials && !b.onWater
    )!
    expect(g.refusal(guest, {t: 'budynek', type: duzy.id, x: o.x + 3, y: o.y + 1})).toContain('Pół domu stałoby u kogoś innego')
  })

  it('semafor i drobiazgi: gość stawia i zdejmuje, a banera nie rusza', () => {
    const {g, host, guest} = dwoje()
    const o = laka(g, host)
    g.do(host, {t: 'tor', layer: 'rail', path: rzad(o, 2, 8)})
    g.put(guest, o.x, o.y)
    const semafor = {x: o.x + 3, y: o.y + 2, dir: 2} as const
    expect(g.refusal(guest, {t: 'semafor', ...semafor})).toBe('Semafor stawia się przy własnym torze')
    zgoda(g, host, guest)
    g.do(guest, {t: 'semafor', ...semafor})
    // Gospodarz zdejmie ze swojego toru także semafor gościa, a zwrot trafi do gościa
    const kasa = guest.money
    g.do(host, {t: 'zburz-semafor', ...semafor})
    expect(guest.money).toBeGreaterThan(kasa)

    const lampa = g.do(host, {t: 'postaw', type: 'latarnia', x: o.x + 1.5, y: o.y + 5.5, turn: 0}).id!
    g.do(guest, {t: 'zabierz-ozdobe', id: lampa})
    expect(g.world.ozdoby.has(lampa)).toBe(false)
  })

  it('tory zamknięte dla świata są otwarte dla kogoś ze zgodą', () => {
    const {g, host, guest} = dwoje()
    const home = g.world.towns.get(g.world.spawnTown!)!
    layLine(g, host.id, home.id, home.x + 40, home.y, [])
    layLine(g, guest.id, home.id, home.x + 40, home.y + 30, ['sa134'])
    const train = [...g.world.trains.values()].find(t => t.owner === guest.id && t.name === 'Pomiar')!
    g.do(host, {t: 'tylko-moje', on: true})
    expect(closedTo(g.game, train)!(home.x + 45, home.y, null)).toBe(true)
    zgoda(g, host, guest)
    expect(closedTo(g.game, train)!(home.x + 45, home.y, null)).toBe(false)
  })

  it('stary zapis wczytuje się bez zgód, a nowy je pamięta', () => {
    const store = new Store(':memory:')
    const {g, host, guest} = dwoje(store)
    zgoda(g, host, guest)
    g.world.save()
    const dalej = new TestGame(store)
    expect(dalej.world.zgoda(host.id, guest.id)).toBe(true)

    // Tak wyglądał zapis przed wersją 0.4
    delete (host as Partial<Player>).zgody
    g.world.touch('gracz', host)
    g.world.save()
    const stary = new TestGame(store)
    expect(stary.world.players.get(host.id)!.zgody).toEqual([])
    expect(stary.world.zgoda(host.id, guest.id)).toBe(false)
  })

  it('łączenie postaci przenosi zgody, a usunięcie konta je kasuje', () => {
    const {g, host, guest} = dwoje()
    zgoda(g, host, guest)
    zgoda(g, guest, host)
    const druga = g.join('Kuba 2')
    for (const p of [guest, druga]) Object.assign(p, {level: 5, grane: 9999})
    merge(g.game, druga, guest, druga)
    expect(host.zgody).toEqual([druga.id])
    expect(druga.zgody).toEqual([host.id])
    expect(g.world.zgoda(host.id, druga.id)).toBe(true)
    eraseEverything(g.game, druga)
    expect(host.zgody).toEqual([])
  })
})
