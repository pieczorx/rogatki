import {beforeEach, expect, test} from 'vitest'
import type {Player, Station, Town} from '../src/server/types.ts'
import {nameCost, NAME_FREE_MS, NAME_PAUSE} from '../src/shared/nazwy.ts'
import {buildingType} from '../src/shared/catalog/buildings.ts'
import {vulgar} from '../src/shared/slownictwo.ts'
import {coords, splitCoords} from '../src/shared/wspolrzedne.ts'
import {odKrawedzi, odsun, STRONY} from '../src/client/ui/zaslony.ts'
import {firstLine, raise, TestGame} from './pomoc.ts'

let g: TestGame
let ania: Player
let zenek: Player

beforeEach(() => {
  g = new TestGame()
  ania = g.join('ania')
  zenek = g.join('zenek')
})

const home = (): Town => g.world.towns.get(g.world.spawnTown!)!

// --- Nazwy ---

const mayor = (t: Town, p: Player): number => {
  t.owner = p.id
  p.money = 1e7
  return nameCost({co: 'miasto', population: Math.floor(t.population)})
}

test('burmistrz płaci za nową nazwę i widać ją na przystankach, w zleceniach i w megafonie', () => {
  const t = home()
  const line = firstLine(g, ania)
  const price = mayor(t, ania)
  const old = t.name
  expect(line.a.name.startsWith(old)).toBe(true)
  zenek.orders = [
    {
      id: 'x',
      kind: 'kurier',
      title: {t: 'List: {miasto}', p: {miasto: old}},
      task: '',
      joke: '',
      need: 1,
      done: 0,
      reward: 1,
      time: 1,
      until: 1,
      place: {x: 0, y: 0, name: old}
    }
  ]
  expect(price).toBeGreaterThanOrEqual(1200)
  const before = ania.money
  g.do(ania, {t: 'nazwij-miasto', town: t.id, name: '  Nowa   Wykolejka ', price})
  expect(t.name).toBe('Nowa Wykolejka')
  expect(before - ania.money).toBe(price)
  expect(line.a.name.startsWith('Nowa Wykolejka')).toBe(true)
  expect(zenek.orders[0]!.place!.name).toBe('Nowa Wykolejka')
  expect(zenek.orders[0]!.title).toEqual({t: 'List: {miasto}', p: {miasto: 'Nowa Wykolejka'}})
  expect(g.events('megafon').at(-1)![1]).toMatchObject({p: {stara: old, nowa: 'Nowa Wykolejka'}})
})

test('nazwy nie zmieni nikt obcy, za tanio, za często ani na brzydką', () => {
  const t = home()
  const price = mayor(t, ania)
  const old = t.name
  const rename = (name: unknown, cena: unknown = price) => g.refusal(ania, {t: 'nazwij-miasto', town: t.id, name, price: cena} as never)
  expect(g.refusal(zenek, {t: 'nazwij-miasto', town: t.id, name: 'Zenkowo', price})).toContain('burmistrz')
  expect(rename('Aniowo', price - 1)).toContain('Cena wzrosła')
  expect(rename('Aniowo', 'za darmo')).toContain('Cena wzrosła')
  expect(rename('   ')).toContain('Pusta')
  expect(rename('?!…')).toContain('Pusta')
  expect(rename({x: 1})).toContain('Pusta')
  expect(rename('Kurwid0łek')).toContain('Dzieci')
  expect(rename(old)).toContain('Tak już')
  const other = [...g.world.towns.values()].find(o => o !== t)!
  expect(rename(other.name.toUpperCase())).toContain('zajęta')
  ania.money = price - 1
  expect(rename('Aniowo')).toContain('Brakuje')
  expect(t.name).toBe(old)

  ania.money = 1e7
  g.do(ania, {t: 'nazwij-miasto', town: t.id, name: 'Aniowo', price})
  expect(rename('Nowe Aniowo')).toContain('schnie')
  g.now += NAME_PAUSE.miasto
  g.game.step()
  g.do(ania, {t: 'nazwij-miasto', town: t.id, name: 'Nowe Aniowo', price: 1e9})
})

test('własna osada ma jedną poprawkę w cenie, a potem płaci jak każda', () => {
  ania.money = 1e7
  ania.level = 30
  const h = home()
  let id = 0
  for (let d = 26; d < 60 && !id; d++) {
    for (const [dx, dy] of [
      [d, 0],
      [0, d],
      [-d, 0],
      [0, -d]
    ] as const) {
      g.put(ania, h.x + dx, h.y + dy)
      const r = g.game.act(ania.id, {t: 'budynek', type: 'papowka', x: h.x + dx, y: h.y + dy, name: 'Aniowo'})
      const made = r.ok ? g.world.towns.get(g.world.buildings.get(r.id!)!.town!) : undefined
      if (made?.name === 'Aniowo') id = made.id
      if (id) break
    }
  }
  const t = g.world.towns.get(id)!
  const money = ania.money
  g.do(ania, {t: 'nazwij-miasto', town: id, name: 'Aniów', price: 0})
  expect(ania.money).toBe(money)
  g.now += NAME_PAUSE.miasto
  g.game.step()
  expect(g.refusal(ania, {t: 'nazwij-miasto', town: id, name: 'Aniowice', price: 0})).toContain('Cena wzrosła')
  expect(t.name).toBe('Aniów')
  expect(g.game.townInfo(t)).toMatchObject({built: t.founded, renamed: t.renamed})
})

test('przystanek ma pierwszą nazwę w cenie, a potem płaci się za poziom i ruch', () => {
  const {a, b} = firstLine(g, ania)
  ania.money = 1e6
  const rename = (s: Station, name: string, price: number): void => void g.do(ania, {t: 'nazwij-stacje', id: s.id, name, price})
  rename(a, 'Pod Bocianem', 0)
  expect(ania.money).toBe(1e6)
  expect(g.refusal(zenek, {t: 'nazwij-stacje', id: a.id, name: 'Moja', price: 1e6})).toContain('nie twój')
  g.now += NAME_FREE_MS
  g.game.step()
  expect(g.refusal(ania, {t: 'nazwij-stacje', id: b.id, name: 'Za darmo', price: 0})).toContain('Cena wzrosła')
  a.served = 2500
  rename(a, 'Pod Dwoma Bocianami', 500)
  expect(1e6 - ania.money).toBe(500)
  if (Math.hypot(a.x - b.x, a.y - b.y) < 80)
    expect(g.refusal(ania, {t: 'nazwij-stacje', id: b.id, name: 'pod dwoma bocianami', price: 1e6})).toContain('zajęta')
})

test('pierwszy urząd w życiu przynosi propozycję nazwania wsi, a drugi już nie', () => {
  const t = home()
  raise(g, ania, 'sklepik', t)
  raise(g, ania, 'dyskont', t)
  expect(t.owner).toBe(ania.id)
  expect(g.events('nazwij')).toEqual([['nazwij', t.id]])
})

test('nikt nie przedstawi się wulgarnie', () => {
  const p = g.game.join('x', {name: 'kurw1szon', look: null})
  expect(p.name).toBe('Gapowicz')
  g.game.setProfile(ania.id, {name: 'Ch.u.j', look: null})
  expect(ania.name).toBe('ania')
})

test('żadna wieś z generatora nie ma nazwy, której sami byśmy zabronili', () => {
  for (const seed of [1, 2, 3]) {
    const world = new TestGame(undefined, seed).world
    for (let x = -4; x < 4; x++) for (let y = -4; y < 4; y++) world.chunk(x, y)
    expect([...world.towns.values()].map(t => t.name).filter(vulgar)).toEqual([])
  }
})

// --- Współrzędne ---

test('współrzędne w rozmowie da się kliknąć, a ułamki, ceny i listy zostają tekstem', () => {
  const found = (text: string) => splitCoords(text).flatMap(k => (k.at ? [[k.at.x, k.at.y]] : []))
  expect(found('120, -45')).toEqual([[120, -45]])
  expect(found('Spotkajmy się na 120,-45.')).toEqual([[120, -45]])
  expect(found('Od -8, 12 do 300; −17')).toEqual([
    [-8, 12],
    [300, -17]
  ])
  expect(found(coords(-24.5, 16.9))).toEqual([[-25, 16]])
  expect(found('3, 5')).toEqual([[3, 5]])
  for (const text of ['kawa za 2,50 zł', '1,5 raza', 'mam 2, 3 koty', 'tory 1, 2, 3, 4', 'o 12:30, 15 osób', '9000, 1', '12, 50 zł', 'nic'])
    expect(found(text), text).toEqual([])
  const text = 'A 60, -20 B'
  expect(
    splitCoords(text)
      .map(k => k.text)
      .join('')
  ).toBe(text)
})

// --- Napisy świata a przyciski ---

test('napis odsuwa się spod przycisków najkrótszą drogą i nie wychodzi za ekran', () => {
  const [dol, gora, lewo, prawo] = STRONY
  // Mapka w rogu, a pod nią dwa przyciski, jak na telefonie
  const ekran = {
    szer: 390,
    wys: 844,
    lista: [
      {lewo: 282, gora: 12, prawo: 378, dol: 185},
      {lewo: 282, gora: 194, prawo: 378, dol: 240}
    ]
  }
  // Wolny napis nie rusza się wcale
  for (const strona of STRONY) expect(odsun(100, 100, 60, 20, strona, ekran)).toBe(0)
  // W dół aż pod oba przyciski, bo szpara między nimi jest za wąska
  expect(odsun(300, 170, 60, 20, dol, ekran)).toBe(240 + 20 - 170)
  expect(odsun(300, 170, 60, 20, lewo, ekran)).toBe(300 + 60 - 282)
  expect(odsun(300, 170, 60, 20, gora, ekran)).toBe(Infinity)
  expect(odsun(300, 170, 60, 20, prawo, ekran)).toBe(Infinity)
  // Przy krawędzi przycisku droga rośnie od zera, więc napis nie skacze, gdy ktoś idzie
  expect(odsun(300, 259, 60, 20, dol, ekran)).toBe(1)
  expect(odsun(300, 260, 60, 20, dol, ekran)).toBe(0)
})

test('tablica z nazwą cofa się od krawędzi, a wychodzi z ekranu płynnie, za swoim miejscem', () => {
  expect(odKrawedzi(200, 100, 390)).toBe(0)
  expect(odKrawedzi(350, 100, 390)).toBe(-60)
  expect(odKrawedzi(30, 100, 390)).toBe(70)
  // Miejsce już za ekranem: napis goni je i dochodzi do niego dokładnie wtedy, gdy oboje znikają
  expect(odKrawedzi(440, 100, 390)).toBe(-50)
  expect(odKrawedzi(490, 100, 390) + 0).toBe(0)
  // Szerszy od ekranu nie ma dokąd się cofnąć
  expect(odKrawedzi(10, 250, 390)).toBe(0)
})

// --- Kompas ---

const befriend = (): void => {
  ania.friends = [zenek.id]
  zenek.friends = [ania.id]
  ania.items.kompas = 1
}
const seen = () => g.events('kompas').map(e => e[1])

test('kompas pokazuje znajomego tylko temu, kto patrzy, i milczy, gdy nikt się nie rusza', () => {
  befriend()
  g.put(zenek, home().x + 3, home().y)
  g.do(ania, {t: 'kompas', player: zenek.id})
  expect(ania.kompas).toBe(zenek.id)
  expect(g.sent.filter(s => s.event[0] === 'kompas').map(s => s.to)).toEqual([`gracz:${ania.id}`])
  expect(seen()).toEqual([{x: zenek.x, y: zenek.y}])
  g.run(6)
  expect(seen()).toHaveLength(1)
  zenek.x += 1
  g.run(3)
  expect(seen()).toHaveLength(2)
  g.game.leave(zenek.id)
  g.run(3)
  expect(seen().at(-1)).toBeNull()
  g.do(ania, {t: 'kompas', player: null})
  g.game.join('zenek', {name: 'zenek', look: null})
  const count = seen().length
  g.run(3)
  expect(seen()).toHaveLength(count)
})

test('po ponownym wejściu kompas od razu wie, gdzie jest stojący znajomy', () => {
  befriend()
  g.do(ania, {t: 'kompas', player: zenek.id})
  g.game.leave(ania.id)
  ania = g.join('ania')
  const count = seen().length
  g.run(3)
  expect(ania.kompas).toBe(zenek.id)
  expect(seen()).toHaveLength(count + 1)
  expect(seen().at(-1)!.x).toBeCloseTo(zenek.x, 0)
})

test('nikogo obcego nie da się namierzyć', () => {
  ania.items.kompas = 1
  const track = (player: unknown): string => g.refusal(ania, {t: 'kompas', player} as never)
  expect(track(zenek.id)).toContain('tylko znajomych')
  ania.friends = [zenek.id]
  expect(track(zenek.id)).toContain('tylko znajomych')
  zenek.friends = [ania.id]
  zenek.blocked = [ania.id]
  expect(track(zenek.id)).toContain('tylko znajomych')
  expect(track(ania.id)).toContain('tylko znajomych')
  expect(track('ktoś')).toBeTruthy()
  zenek.blocked = []
  ania.items = {}
  expect(track(zenek.id)).toContain('Najpierw kompas')
  expect(seen()).toEqual([])
})

test('koniec znajomości to koniec tropu', () => {
  befriend()
  g.do(ania, {t: 'kompas', player: zenek.id})
  g.do(zenek, {t: 'zablokuj', player: ania.id, on: true})
  const count = seen().length
  zenek.x += 5
  g.run(3)
  expect(ania.kompas).toBeNull()
  expect(seen()).toHaveLength(count)
})

test('kompas zna drogę do własnego domu', () => {
  expect(g.do(ania, {t: 'gdzie-dom'}).spot).toBeNull()
  const far = {x: home().x + 26, y: home().y}
  const shop = raise(g, ania, 'sklepik', far)
  expect(g.do(ania, {t: 'gdzie-dom'}).spot).toEqual({x: shop.x, y: shop.y})
  // Dom z łóżkiem wygrywa ze sklepem, choćby stał dalej
  raise(g, ania, 'papowka', home())
  g.put(ania, shop.x, shop.y - 1)
  const {spot} = g.do(ania, {t: 'gdzie-dom'})
  const house = [...g.world.buildings.values()].find(b => b.x === spot!.x && b.y === spot!.y)!
  expect(house.owner).toBe(ania.id)
  expect(buildingType(house.type).housing).toBeGreaterThan(0)
})
