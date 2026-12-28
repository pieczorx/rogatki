import {readdirSync} from 'node:fs'
import {expect, it} from 'vitest'
import {spisKrajow, szukajKraju} from '../src/client/ui/kraje.ts'
import {Store} from '../src/server/store.ts'
import type {Player} from '../src/server/types.ts'
import {addressOf, PATHS} from '../src/shared/i18n/adresy.ts'
import {LANGUAGES} from '../src/shared/i18n/jezyki.ts'
import {cleanCountry, COUNTRIES, countryName, guessCountry} from '../src/shared/kraje.ts'
import {pathOf} from '../src/strona/strona.ts'
import {allPages} from '../src/strona/strony/index.ts'
import {TestGame} from './pomoc.ts'

const KEY = 'klucz-gracza-z-przeszłości'

it('lista krajów zgadza się z plikami flag, a każdy ma nazwę w każdym języku', () => {
  // Unia, Wyspy Kanaryjskie i umowne kody bez nazwy to nie kraje; regiony mają kody dłuższe niż dwie litery
  const not = new Set(['eu', 'ic', 'xa', 'xc', 'xo'])
  const files = readdirSync('public/flagi').flatMap(f => /^([a-z]{2})\.svg$/.exec(f)?.[1] ?? [])
  expect([...COUNTRIES].sort()).toEqual(files.filter(c => !not.has(c)).sort())
  for (const {locale, flag} of LANGUAGES) {
    expect(COUNTRIES).toContain(flag)
    for (const c of COUNTRIES) expect(countryName(c, locale), c).not.toMatch(/^([A-Z]{2})?$/)
  }
})

it('czyści to, co przychodzi z sieci', () => {
  expect(cleanCountry('pl')).toBe('pl')
  expect(cleanCountry('JP')).toBe('jp')
  for (const bad of ['', 'eu', 'xx', 'gb-sct', '../pl', '<b>', 7, null, undefined, {}, ['pl']]) expect(cleanCountry(bad)).toBe('')
})

it('podpowiada kraj z języków przeglądarki', () => {
  expect(guessCountry(['pl-PL', 'pl', 'en-US'])).toBe('pl')
  expect(guessCountry(['pl'])).toBe('pl')
  expect(guessCountry(['de-AT', 'en'])).toBe('at')
  expect(guessCountry(['en-US', 'en', 'cs'])).toBe('cz')
  expect(guessCountry(['en-US'])).toBe('us')
  expect(guessCountry(['zepsuty tag', 'x'])).toBe('')
  expect(guessCountry([])).toBe('')
})

it('szuka po polsku i po angielsku, bez ogonków', () => {
  const spis = spisKrajow('pl-PL')
  const kody = (q: string): string[] => szukajKraju(spis, q).map(k => k.kod)
  expect(kody('pol').slice(0, 2)).toEqual(['pl', 'pf'])
  expect(kody('lotwa')[0]).toBe('lv')
  expect(kody('Niem')).toEqual(['de'])
  expect(kody('germany')).toEqual(['de'])
  expect(kody('curacao')).toEqual(['cw'])
  expect(kody('usa')[0]).toBe('us')
  expect(kody('uk')).toContain('gb')
  expect(kody('salwador')[0]).toBe('sv')
  expect(kody('atlantyda')).toEqual([])
  expect(kody(' ')).toHaveLength(COUNTRIES.length)
})

it('gra zna te same adresy co spis stron', () => {
  const pages = new Map(allPages().map(p => [p.id, p]))
  for (const id of Object.keys(PATHS) as (keyof typeof PATHS)[])
    for (const l of LANGUAGES) expect(addressOf(id, l.id), id).toBe(pathOf(pages.get(id)!, l.id))
})

it('kraj zapisuje się z graczem i widać go wszędzie, gdzie jest imię', () => {
  const store = new Store(':memory:')
  const g = new TestGame(store, 5)
  const p = g.game.join(KEY, {name: 'Ala', look: null, country: 'PL'})
  g.game.enter(p)
  expect(g.game.welcome(p).profile.country).toBe('pl')
  expect(g.game.playerInfo(p).country).toBe('pl')
  g.game.say(p.id, 'hej')
  expect(g.events('czat').at(-1)).toEqual(['czat', p.id, 'Ala', 'hej', 'pl'])
  expect(g.do(p, {t: 'ranking'}).ranking).toMatchObject([{id: p.id, country: 'pl'}])
  g.world.save()

  const again = new TestGame(store, 5)
  // Znana postać nie przebiera się tylko dlatego, że inne urządzenie zgaduje co innego
  const back = again.game.join(KEY, {name: 'Ktoś', look: null, country: 'de'})
  expect(back).toMatchObject({name: 'Ala', country: 'pl'})
  again.game.join(KEY, {name: 'Ola', look: back.look, country: 'cz', edited: true})
  expect(back).toMatchObject({name: 'Ola', country: 'cz'})
})

it('obcy napis nie przechodzi, „nie powiem” zostaje, a stara karta niczego nie kasuje', () => {
  const g = new TestGame()
  const p = g.game.join(KEY, {name: 'Ala', look: null, country: '<script>'})
  expect(p.country).toBe('')
  g.game.setProfile(p.id, {name: 'Ala', look: p.look, country: 'fr'})
  expect(p.country).toBe('fr')
  g.game.setProfile(p.id, {name: 'Ala', look: p.look})
  expect(p.country).toBe('fr')
  g.game.setProfile(p.id, {name: 'Ala', look: p.look, country: ''})
  expect(g.game.join(KEY, {name: 'Ala', look: null, country: 'de'}).country).toBe('')
})

it('stary gracz bez kraju ma pusty, dopóki sam czegoś nie wybierze', () => {
  const store = new Store(':memory:')
  const g = new TestGame(store, 5)
  const p = g.join(KEY)
  expect(p).not.toHaveProperty('country')
  g.world.save()
  expect(store.all<Player>('gracz')[0]).not.toHaveProperty('country')

  const again = new TestGame(store, 5)
  const old = again.world.players.get(p.id)!
  expect(again.game.playerInfo(old).country).toBe('')
  expect(again.game.join(KEY, {name: KEY, look: null})).toBe(old)
  expect(old.country).toBeUndefined()
  again.game.join(KEY, {name: KEY, look: null, country: 'pl'})
  expect(again.game.playerInfo(old).country).toBe('pl')
})
