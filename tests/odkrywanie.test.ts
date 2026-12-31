import {readFileSync} from 'node:fs'
import {beforeEach, describe, expect, it} from 'vitest'
import {OD_KIEDY, odkryte, type Postep} from '../src/client/odkrywanie.ts'
import {ui} from '../src/client/state.ts'
import {NARZEDZIA, polka, zamkniete} from '../src/client/ui/narzedzia.ts'
import {goalAt, GOALS, type Stat} from '../src/shared/goals.ts'
import type {Me} from '../src/shared/protocol.ts'

const ktos = (o: Partial<Postep> = {}): Postep => ({goal: 0, level: 1, stats: {}, phone: false, orders: [], misje: [], gears: [], ...o})
const naPolce = (me: Postep): string[] => NARZEDZIA.filter(n => odkryte(n.id, me)).map(n => n.id)
const wszystkie = Object.keys(OD_KIEDY)
/** Ikony czytamy z tekstu, bo ich pliki ciągną za sobą wszystkie panele razem z przeglądarką */
const ikony = ['skroty', 'panele/nowe', 'panele/zabawy'].flatMap(plik =>
  [...readFileSync(`src/client/ui/${plik}.ts`, 'utf8').matchAll(/\{id: '([a-z]+)', nazwa: .*/g)].map(m => ({
    id: m[1]!,
    tylkoTelefon: m[0].includes('tylkoTelefon'),
    wlasny: m[0].includes('gdy:')
  }))
)

/** Czym robi się to, co liczy cel */
const CZYM: Partial<Record<Stat, string>> = {
  budynki: 'budynki',
  stacje: 'stacja',
  pary: 'stacja',
  tory: 'tory',
  linia: 'tory',
  mosty: 'most',
  semafory: 'semafor',
  tramwaje: 'tramwaj',
  trakcja: 'trakcja',
  tunele: 'tory',
  gesty: 'gesty',
  zdjecia: 'album',
  zlecenia: 'zlecenia',
  osobiste: 'garaz',
  znajomi: 'telefon'
}

beforeEach(() => (ui.me = null))

describe('półka rośnie razem z graczem', () => {
  it('na początku stoją trzy narzędzia i pięć ikon, bez kłódek', () => {
    expect(naPolce(ktos())).toEqual(['budynki', 'dzialka', 'mapa'])
    ui.me = ktos() as Me
    expect(polka().map(zamkniete)).toEqual([null, null, null])
    const widac = ikony.filter(i => !i.tylkoTelefon && !i.wlasny && odkryte(i.id, ktos()))
    expect(widac.map(i => i.id).sort()).toEqual(['czat', 'misje', 'ustawienia', 'widok', 'wiki'])
  })

  it('każdy przycisk ma swój wiersz, więc nowe narzędzie nie wejdzie na półkę bez zastanowienia', () => {
    // Drugi tor to opcja na karcie torów, a nie osobny przycisk
    const przyciski = [...[...NARZEDZIA, ...ikony].map(n => n.id), 'drugi-tor']
    expect(ikony.length).toBeGreaterThan(15)
    expect(przyciski.filter(id => !Object.hasOwn(OD_KIEDY, id))).toEqual([])
    expect(wszystkie.filter(id => !przyciski.includes(id))).toEqual([])
  })

  it('przy pierwszej linii karta torów nie pyta o nic poza trasą', () => {
    for (const goal of [goalAt('pierwszy-tor'), goalAt('szyny'), goalAt('tor')])
      expect(odkryte('drugi-tor', ktos({goal, level: 2, stats: {tory: 30, stacje: 2}}))).toBe(false)
    expect(odkryte('drugi-tor', ktos({goal: goalAt('tor') + 1, level: 2}))).toBe(true)
  })

  it('cel nigdy nie prosi o coś, czego nie ma na ekranie', () => {
    for (const [goal, {id, stat}] of GOALS.entries()) {
      const czym = CZYM[stat]
      if (czym) expect(odkryte(czym, ktos({goal})), `${id} bez ${czym}`).toBe(true)
    }
  })

  it('w miarę celów i poziomów przybywa wszystkiego i nic już nie znika', () => {
    for (const krok of [
      (i: number) => ktos({goal: i}),
      (i: number) => ktos({level: i + 1}),
      (i: number) => ktos({goal: i, level: 1 + (i >> 1)})
    ]) {
      let znane: string[] = []
      for (let i = 0; i < GOALS.length; i++) {
        const teraz = wszystkie.filter(id => odkryte(id, krok(i)))
        expect(znane.filter(id => !teraz.includes(id))).toEqual([])
        znane = teraz
      }
    }
    // Każda z dwóch dróg osobno prowadzi do kompletu
    expect(wszystkie.filter(id => !odkryte(id, ktos({level: 12})))).toEqual([])
    expect(wszystkie.filter(id => !odkryte(id, ktos({goal: GOALS.length})))).toEqual([])
  })

  it('kto coś już robił na własną rękę, ma to pod ręką bez względu na cel i poziom', () => {
    expect(naPolce(ktos({stats: {tory: 40, stacje: 2, semafory: 1}}))).toEqual(expect.arrayContaining(['tory', 'stacja', 'semafor']))
    expect(odkryte('telefon', ktos({phone: true}))).toBe(true)
    // Od tego poziomu da się kupić pociąg na prąd, więc drut musi być pod ręką
    expect(odkryte('trakcja', ktos({level: 5, stats: {tory: 40}}))).toBe(true)
    expect(odkryte('trakcja', ktos({level: 5}))).toBe(false)
  })
})
