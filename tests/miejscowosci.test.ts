import {expect, it} from 'vitest'
import {properName} from '../src/server/do/nazwy.ts'
import {nameForNew} from '../src/server/do/town.ts'
import {Store} from '../src/server/store.ts'
import {CHUNK, toChunk} from '../src/shared/geo.ts'
import {jednymSlowem, NAJDLUZSZA, odmien, villageName, wolnaNazwa} from '../src/shared/names.ts'
import {NAME_LIMIT} from '../src/shared/nazwy.ts'
import {sequence} from '../src/shared/random.ts'
import {fold, vulgar} from '../src/shared/slownictwo.ts'
import {TestGame} from './pomoc.ts'

const wylosuj = (ile: number, ziarno: number): string[] => {
  const random = sequence(ziarno)
  return Array.from({length: ile}, () => villageName(random))
}
/** Nazwa jak z tablicy: polskie litery, a między słowami odstęp albo łącznik */
const NAZWA = /^\p{Lu}[a-ząćęłńóśźż]+(?:[ -][A-ZŁŚŻŹĆ]?[a-ząćęłńóśźż]+)*$/u

it('na dziesięć tysięcy nazw powtarza się najwyżej półtorej setki', () => {
  for (const ziarno of [1, 2, 3, 2026]) {
    const powtorki = 10_000 - new Set(wylosuj(10_000, ziarno)).size
    expect(powtorki, `ziarno ${ziarno}`).toBeLessThan(150)
  }
})

it('każda nazwa mieści się na tablicy, także z dopiskiem stacji, i przeszłaby jako wpisana przez gracza', () => {
  expect(NAJDLUZSZA + ' Główna'.length).toBeLessThanOrEqual(NAME_LIMIT.stacja)
  expect(NAJDLUZSZA).toBeLessThanOrEqual(NAME_LIMIT.miasto - ' II'.length)
  const nazwy = wylosuj(12_000, 7)
  expect(nazwy.filter(n => n.length > NAJDLUZSZA || !NAZWA.test(n))).toEqual([])
  expect(nazwy.filter(n => properName(n, NAME_LIMIT.miasto) !== n)).toEqual([])
})

it('nazw z jednego słowa jest blisko sto tysięcy i żadna nie jest wulgarna', {timeout: 40_000}, () => {
  const nazwy = [...new Set([...jednymSlowem()].map(([napis]) => napis))]
  expect(nazwy.length).toBeGreaterThan(90_000)
  expect(nazwy.filter(vulgar)).toEqual([])
  // Trzy takie same litery albo dwa „ow” pod rząd to źle sklejony rdzeń
  expect(nazwy.filter(n => /(.)\1\1|ow[oó]w|ii|yy|yi/i.test(n))).toEqual([])
})

it('rdzeń mięknie przed końcówką tak, jak w prawdziwych nazwach', () => {
  const sa = new Set([...jednymSlowem()].map(([napis]) => napis))
  for (const n of ['Pierogowo', 'Pierożyce', 'Bigosin', 'Kociec', 'Maślice', 'Mościska', 'Wilczyn', 'Kałużewo', 'Koniów', 'Semafornica'])
    expect(sa.has(n), n).toBe(true)
  for (const n of ['Pierogice', 'Kotice', 'Masłice', 'Kałużowo', 'Krowowo', 'Lenin', 'Porno', 'Cukrzyce']) expect(sa.has(n), n).toBe(false)
})

const formy = (meski: string): string[] => ([0, 1, 2, 3] as const).map(r => odmien(meski, r))
it('przymiotnik zgadza się z rodzajem nazwy', () => {
  expect(formy('nowy')).toEqual(['Nowy', 'Nowa', 'Nowe', 'Nowe'])
  expect(formy('wielki')).toEqual(['Wielki', 'Wielka', 'Wielkie', 'Wielkie'])
  expect(formy('drogi')).toEqual(['Drogi', 'Droga', 'Drogie', 'Drogie'])
  expect(formy('kozi')).toEqual(['Kozi', 'Kozia', 'Kozie', 'Kozie'])
  expect(formy('orli')).toEqual(['Orli', 'Orla', 'Orle', 'Orle'])
  expect(formy('ostatni')).toEqual(['Ostatni', 'Ostatnia', 'Ostatnie', 'Ostatnie'])
})

it('losowanie omija zajęte, a poddaje się dopiero, gdy zajęte jest wszystko', () => {
  const zajete = new Set(wylosuj(20, 5))
  expect(zajete.has(wolnaNazwa(sequence(5), n => zajete.has(n))!)).toBe(false)
  expect(wolnaNazwa(sequence(5), () => true)).toBeNull()
})

/** Świat, w którym ktoś obszedł wszystko w promieniu `r` pól od środka */
function obejdz(g: TestGame, r: number): void {
  for (const v of g.world.gen.villagesIn(-r, -r, r, r)) g.world.chunk(toChunk(v.x), toChunk(v.y))
}

it('wsie odkrywane po kolei nazywają się różnie, a „Osada 7” się nie zdarza', () => {
  const g = new TestGame(new Store(':memory:'), 42)
  obejdz(g, CHUNK * 24)
  const nazwy = [...g.world.towns.values()].map(t => t.name)
  expect(nazwy.length).toBeGreaterThan(250)
  expect(new Set(nazwy).size).toBe(nazwy.length)
  expect(nazwy.filter(n => /^Osada \d|\bII$/.test(n))).toEqual([])
  for (let i = 0; i < 300; i++) expect(nameForNew(g.game, '')).not.toMatch(/^Osada \d/)
  // Ta sama wieś w drugim takim samym świecie nazywa się tak samo, więc zależy tylko od ziarna i miejsca
  const drugi = new TestGame(new Store(':memory:'), 42)
  obejdz(drugi, CHUNK * 4)
  const nowe = new Map([...g.world.towns.values()].map(t => [t.site, t.name]))
  for (const t of drugi.world.towns.values()) expect(t.name).toBe(nowe.get(t.site))
})

/** Miejscowości i domy tak, jak je widać na mapie */
const opis = (w: TestGame['world']): unknown => [
  [...w.towns.values()].map(t => [t.id, t.site, t.name, t.x, t.y, t.population]),
  [...w.buildings.values()].map(b => [b.id, b.type, b.x, b.y, b.town])
]

it('odkryte wsie zostają przy starych nazwach i domach, choć generator zna już nowe', () => {
  const store = new Store(':memory:')
  const g = new TestGame(store, 7)
  obejdz(g, CHUNK * 8)
  // Tak wygląda świat z poprzedniej wersji: nazwy ze starej, krótkiej listy, z powtórkami i dopiskiem
  const stare = ['Szopiec', 'Pierogowo Stare', 'Szopiec II', 'Kozia Wólka pod Górą', 'Wólka za Lasem']
  for (const [i, t] of [...g.world.towns.values()].entries()) {
    t.name = stare[i % stare.length]!
    g.world.touch('miasto', t)
  }
  g.world.save()
  const przed = opis(g.world)
  const potem = new TestGame(store, 7)
  obejdz(potem, CHUNK * 8)
  expect(opis(potem.world)).toEqual(przed)
  // Dalej zaczyna się nieznane i tam nazwy są już nowe
  const znane = potem.world.towns.size
  obejdz(potem, CHUNK * 12)
  const dalsze = [...potem.world.towns.values()].slice(znane)
  expect(dalsze.length).toBeGreaterThan(20)
  expect(dalsze.filter(t => stare.some(s => fold(s) === fold(t.name)))).toEqual([])
})
