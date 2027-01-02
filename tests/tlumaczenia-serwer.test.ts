import {TOOL_LEVEL} from '../src/shared/balance.ts'
import {readdirSync, readFileSync, statSync} from 'node:fs'
import {join} from 'node:path'
import ts from 'typescript'
import {describe, expect, it} from 'vitest'
import {ordersAt} from '../src/server/do/orders.ts'
import {unfill} from '../src/server/migracja.ts'
import {TOWN_RANKS} from '../src/shared/balance.ts'
import en from '../src/shared/i18n/en/index.ts'
import {install, type Msg, msg, type Said, translate} from '../src/shared/i18n/tlumacz.ts'
import {FUELS} from '../src/shared/jazda.ts'
import {TRACK_ERRORS} from '../src/shared/rail.ts'
import {buyFirst, firstLine, TestGame} from './pomoc.ts'

const ROOT = join(import.meta.dirname, '../src')
const files = (path: string): string[] => (statSync(path).isDirectory() ? readdirSync(path).flatMap(f => files(join(path, f))) : [path])

/**
 * Baza, HTTP, strony, statystyki i panel /admin nie mówią do gracza, migracja składa klucze ze starych zdań, a list
 * i przesiadka ze starego adresu mają oba języki u siebie. Spis złych haseł w ogóle nie wychodzi z serwera.
 */
const SILENT =
  /(?:store|porzadki|www|strona|raw|index|migracja|admin|listy|popularne-hasla|dostawcy|przenosiny|analityka|analityka-watek)\.ts$|[\\/](?:admin|analityka)[\\/]/
const RULES = ['rail', 'semafory', 'ziemia', 'obrys', 'balance', 'wypadek', 'czynsz', 'handel', 'ozdoby'].map(f => `shared/${f}.ts`)
/** Funkcje, przez które zdanie wychodzi do gracza: żadna nie dostaje napisu sklejonego na miejscu */
const SAYS = new Set(['refuse', 'toast', 'msg', 'tellLater', 'cutLine', 'lose', 'sendBack', 'bringBack', 'tell', 'onFoot'])
/** Nazwy własne zostają polskie: maszyniści, dopiski w nazwach stacji, domyślne imię i tablice rejestracyjne */
const NAMES = /^(?:Wschodnia|Zachodnia|Południowa|Północna|Gapowicz|HPA 112|KU RIER|TA XI 1|PR OBA|N\. N\.)$/
/** Przeglądarki i systemy na liście urządzeń nazywają się wszędzie tak samo */
const DEVICES = /^(?:Edge|Opera|Samsung Internet|Firefox|Chrome|Safari|Android|Windows|Mac|Linux)$/

const looksSpoken = (s: string): boolean => /[ąćęłńóśźż]/i.test(s) || /^[A-ZŁŚŻ][a-z]+/.test(s) || /[a-z.!?}] [a-z{]/i.test(s)
const nameOf = (call: ts.CallExpression | ts.NewExpression): string => call.expression.getText().split('.').at(-1)!

interface Found {
  where: string
  text: string
}
/** Napisy, które wyglądają na zdania do gracza, i te, które ktoś skleił szablonem zamiast wstawki */
function spoken(list: string[]): {texts: Found[]; glued: Found[]} {
  const texts: Found[] = []
  const glued: Found[] = []
  for (const file of list) {
    const source = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true)
    const at = (node: ts.Node, text: string): Found => ({
      where: `${file.slice(ROOT.length + 1)}:${source.getLineAndCharacterOfPosition(node.pos).line + 1}`,
      text
    })
    const walk = (node: ts.Node, says: boolean): void => {
      if (ts.isImportDeclaration(node) || ts.isTypeNode(node)) return
      if (ts.isCallExpression(node) || ts.isNewExpression(node)) {
        if (node.expression.getText().startsWith('console.') || nameOf(node) === 'Error') return
        if (SAYS.has(nameOf(node))) says = true
        // Pierwszy argument msg() to zawsze klucz, choćby nie wyglądał na zdanie: '{co}, {miasto}'
        const [key] = node.arguments ?? []
        if (nameOf(node) === 'msg' && key && ts.isStringLiteral(key) && !looksSpoken(key.text)) texts.push(at(node, key.text))
      }
      if (ts.isVariableDeclaration(node) && ['DRIVERS', 'PANIE', 'PANOWIE'].includes(node.name.getText())) return
      if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
        if (looksSpoken(node.text) && !NAMES.test(node.text) && !DEVICES.test(node.text)) texts.push(at(node, node.text))
      } else if (says && ts.isTemplateExpression(node)) glued.push(at(node, node.getText()))
      ts.forEachChild(node, child => walk(child, says))
    }
    walk(source, false)
  }
  return {texts, glued}
}

const known = (text: string): boolean => text in en
/** Jeden napis, bo listę vitest skraca do trzech kropek */
const lines = (list: Found[]): string => list.map(f => `${f.where}  ${f.text}`).join('\n')
const missing = (list: Found[]): string => lines(list.filter(f => !known(f.text)))

describe('to, co mówi serwer, ma angielski odpowiednik', () => {
  const server = spoken(files(join(ROOT, 'server')).filter(f => !SILENT.test(f)))
  const rules = spoken(RULES.map(f => join(ROOT, f)))

  it('odmowy, dymki i megafon', () => {
    expect(server.texts.length).toBeGreaterThan(200)
    expect(missing(server.texts)).toBe('')
  })

  it('wspólne reguły', () => {
    expect(missing(rules.texts)).toBe('')
    expect(Object.values(TRACK_ERRORS).filter(text => !known(text))).toEqual([])
    expect(TOWN_RANKS.map(([, name]) => name).filter(text => !known(text))).toEqual([])
    // W zdaniu o złym dystrybutorze paliwo stoi w środku, więc małą literą
    expect(Object.values(FUELS).flatMap(f => (known(f.name.toLowerCase()) ? [] : [f.name]))).toEqual([])
    const roads = readFileSync(join(ROOT, 'shared/drogi.ts'), 'utf8').split('export function razeError')[1]!.split('\n}')[0]!
    for (const [, text] of roads.matchAll(/'([^']+)'/g)) expect(known(text!), text).toBe(true)
  })

  it('zdania ze wstawkami idą jako klucz, a nie jako sklejony napis', () => {
    expect(lines([...server.glued, ...rules.glued])).toBe('')
  })
})

describe('zdanie z serwera w obu językach', () => {
  install('en', en)
  const both = (m: Msg): string[] => {
    const {t, p}: Said = typeof m === 'string' ? msg(m) : m
    return [translate('pl', t, p), translate('en', t, p)]
  }

  it('odmowa niesie klucz i same wstawki', () => {
    const g = new TestGame()
    const p = g.join('ala')
    p.money = 5
    const line = g.game.act(p.id, {t: 'stacja', layer: 'rail', x: 5000, y: 5000})
    expect(line.ok).toBe(false)
    p.level = 1
    const result = g.game.act(p.id, {t: 'stacja', layer: 'tram', x: Math.floor(p.x), y: Math.floor(p.y)})
    if (result.ok) throw new Error('miało się nie udać')
    expect(result.error).toEqual({t: '{co} od poziomu {poziom}', p: {co: {t: 'Tramwaje'}, poziom: TOOL_LEVEL.tramwaj}})
    expect(both(result.error)).toEqual([`Tramwaje od poziomu ${TOOL_LEVEL.tramwaj}`, `Trams from level ${TOOL_LEVEL.tramwaj}`])
  })

  it('zlecenie wozi wzór i miasto, a stary zapis z gotowym zdaniem do niego wraca', () => {
    const g = new TestGame()
    const p = g.join('ala')
    p.money = 50_000
    const line = firstLine(g, p)
    const {a} = line
    buyFirst(g, p, line)
    const orders = Array.from({length: 40}, (_, i) => ((g.game.time = g.now + i * 8 * 60_000), ordersAt(g.game, p, a))).flat()
    const guests = orders.find(o => o.kind === 'goscie')!
    expect(guests.task).toEqual({t: expect.stringContaining('{n}'), p: {n: guests.need}})
    const old = structuredClone(guests)
    old.title = translate('pl', (guests.title as Said).t, (guests.title as Said).p)
    old.task = translate('pl', (guests.task as Said).t, (guests.task as Said).p)
    p.orders = [old]
    p.news = ['Zenon kupuje twoją ziemię za 1\u00a0234 zł', 'Tego zdania nikt nie zna']
    unfill(p)
    expect(p.orders).toEqual([guests])
    expect(p.news).toEqual([{t: '{imie} kupuje twoją ziemię za {cena:zl}', p: {imie: 'Zenon', cena: 1234}}, 'Tego zdania nikt nie zna'])
  })
})
