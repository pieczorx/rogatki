import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import {doCelu, targetOf} from '../src/client/doCelu.ts'
import {sprawy} from '../src/client/misje.ts'
import {krokTeraz} from '../src/client/samouczek.ts'
import {type Prompt, ui} from '../src/client/state.ts'
import {trop} from '../src/client/trop.ts'
import {world} from '../src/client/world.ts'
import {otworz} from '../src/server/sim/budowy.ts'
import type {Player} from '../src/server/types.ts'
import {FIND_IDS} from '../src/shared/finds.ts'
import {CHUNK, chunkAt, distance} from '../src/shared/geo.ts'
import {goalAt} from '../src/shared/goals.ts'
import {homeOf, REGION_GOODS} from '../src/shared/handel.ts'
import {say, tr} from '../src/shared/i18n/tlumacz.ts'
import {raise, rozpocznij, TestGame} from './pomoc.ts'

// Ekran bez przeglądarki: komputer, a nie telefon
vi.hoisted(() => vi.stubGlobal('matchMedia', () => ({matches: false, addEventListener: () => undefined})))

let g: TestGame
let p: Player

/** Klient widzi okolicę gracza tak, jak wysłałby ją serwer */
function pokaz(): void {
  world.reset(g.world.gen.seed)
  world.putTowns([...g.world.towns.values()].map(t => g.game.townInfo(t)))
  for (let dx = -CHUNK * 2; dx <= CHUNK * 2; dx += CHUNK)
    for (let dy = -CHUNK * 2; dy <= CHUNK * 2; dy += CHUNK) world.addChunk(g.game.chunkInfo(chunkAt(p.x + dx, p.y + dy)))
  ui.me = g.game.meOf(p)
  ui.phase = 'gra'
  doCelu.at = targetOf(p, null, null)
  doCelu.far = doCelu.at ? Math.round(distance(doCelu.at.x, doCelu.at.y, p.x, p.y)) : 0
}
const podpowiada = (id: string, text: string): Prompt => ({id, text, icon: 'oko', run: () => undefined})

beforeEach(() => {
  // Dopiero teraz: Vue wczytany przy samym `document` chciałby od razu tworzyć elementy
  vi.stubGlobal('document', {documentElement: {dataset: {}}})
  g = new TestGame()
  p = g.join('ala')
  p.money = 0
  g.run(1)
})
afterEach(() => {
  ui.me = null
  ui.panel = null
  ui.tool = null
  ui.prompts = []
  world.reset(1)
})

describe('samouczek', () => {
  it('mówi, czym się chodzi, a gdy jest co nacisnąć, wskazuje ten przycisk', () => {
    pokaz()
    expect(krokTeraz()!.tekst).toContain('W, A, S, D')
    ui.prompts = [podpowiada('zbierz', 'Podnieś')]
    expect(krokTeraz()).toEqual({tekst: tr('Naciśnij „{co}”.', {co: 'Podnieś'}), pokaz: ['[data-krok="podpowiedz:zbierz"]']})
  })

  it('w pociągu z nawigacji nie każe wysiadać, tylko mówi, że strzałka prowadzi gdzie indziej', () => {
    pokaz()
    ui.me!.riding = 1
    expect(krokTeraz()!.tekst).toContain('Wysiądź')
    trop.nawigacja = {nazwa: null, promien: 3}
    sprawy.cel = 'znacznik'
    try {
      expect(krokTeraz()!.tekst).toContain('gdzie indziej')
    } finally {
      trop.nawigacja = null
      sprawy.cel = null
    }
  })

  it('w widoku z oczu mówi o klawiszu, bo półki i skrótów tam nie ma', () => {
    p.goal = goalAt('trzy')
    p.money = 1e5
    pokaz()
    expect(krokTeraz()!.pokaz).toContain('[data-krok="narzedzie:budynki"]')
    ui.eyes = true
    expect(krokTeraz()).toEqual({tekst: 'Wróć do widoku z góry klawiszem V.', pokaz: []})
    p.goal = goalAt('gest')
    pokaz()
    expect(krokTeraz()!.tekst).toContain('klawiszem G')
    ui.eyes = false
  })

  it('z narzędziem w ręku, którego cel nie potrzebuje, każe je odłożyć', () => {
    pokaz()
    ui.tool = {kind: 'burz'} as typeof ui.tool
    expect(krokTeraz()!.pokaz).toContain('[data-krok="odloz"]')
  })

  it('zostawione okno sklepu każe zamknąć, a tego, w którym robi się cel, nie rusza', () => {
    p.goal = goalAt('gacie')
    p.money = 500
    pokaz()
    ui.panel = {kind: 'kram', id: 1}
    expect(krokTeraz()!.pokaz).toEqual(['[data-krok="zamknij-panel"]'])
    ui.panel = {kind: 'butik', id: 1}
    expect(krokTeraz()!.pokaz).toEqual(['[data-krok="kup-ubranie"]'])
  })

  it('żaden cel nauki nie każe zamknąć okna, które sam kazał otworzyć', () => {
    p.money = 1e5
    for (const [id, panel] of [
      ['szalas', 'budynki'],
      ['trzy', 'budynki'],
      ['kram', 'kram'],
      ['gacie', 'butik']
    ] as const) {
      p.goal = goalAt(id)
      pokaz()
      ui.panel = panel === 'budynki' ? {kind: panel} : {kind: panel, id: 1}
      p.pocket = {[FIND_IDS[0]!]: 2}
      ui.me = g.game.meOf(p)
      expect(krokTeraz()!.pokaz, id).not.toContain('[data-krok="zamknij-panel"]')
    }
  })

  it('komu brakuje pieniędzy na przystanek, ten idzie po nie, a nie stoi przy placu budowy', () => {
    p.goal = goalAt('drugi')
    pokaz()
    expect(doCelu.brak).toBeGreaterThan(0)
    expect(krokTeraz()!.tekst).toMatch(/^Brakuje/)
    p.pocket = {[FIND_IDS[0]!]: 40}
    pokaz()
    const kram = [...world.buildings.values()].filter(b => b.type === 'kram')
    expect(kram.some(b => distance(b.x, b.y, doCelu.at!.x, doCelu.at!.y) < 5)).toBe(true)
    p.money = 1e6
    pokaz()
    expect(doCelu.brak).toBe(0)
    expect(doCelu.at!.stop).toBeDefined()
  })

  it('z wody nie da się budować, więc każe wyjść na brzeg, zamiast wskazywać przycisk, który odmówi', () => {
    p.goal = goalAt('pierwszy-tor')
    p.money = 1e5
    pokaz()
    ui.prompts = [podpowiada('cel', 'Połóż 10 pól toru')]
    expect(krokTeraz()!.pokaz).toEqual(['[data-krok="podpowiedz:cel"]'])
    const plywa = vi.spyOn(world, 'swims').mockReturnValue(true)
    expect(krokTeraz()!.tekst).toContain('na brzeg')
    plywa.mockRestore()
  })

  it('dopóki dom się buduje, mówi, na co się czeka, a nie każe wozić ludzi na plac budowy', () => {
    const co = 'Twój dom jeszcze się buduje.'
    const dom = rozpocznij(g, p, 'szalas', {x: Math.floor(p.x) + 3, y: Math.floor(p.y) + 3})
    p.goal = goalAt('czynsz')
    pokaz()
    expect(krokTeraz()!.tekst).toContain(co)
    otworz(g.game, dom)
    p.goal = goalAt('czynsz')
    pokaz()
    expect(krokTeraz()!.tekst).not.toContain(co)
  })

  it('most i wiadukt są w jednym menu, więc krok prowadzi do niego, a z narzędziem mówi, co kliknąć', () => {
    p.goal = goalAt('most')
    p.money = 1e5
    pokaz()
    expect(krokTeraz()!.pokaz).toContain('[data-krok="narzedzie:most"]')
    ui.tool = {kind: 'wiadukt', type: 'x'}
    expect(krokTeraz()!.tekst).toContain('nad którą')
    ui.tool = {kind: 'most', type: 'x'}
    expect(krokTeraz()!.tekst).toContain('między brzegami')
  })

  it('towar krainy prowadzi najpierw do kramu, a potem tam, gdzie go kupią', () => {
    p.goal = goalAt('handel')
    pokaz()
    expect(krokTeraz()!.tekst).toContain('kup tutejszy towar')
    const towar = REGION_GOODS[g.world.biome(Math.floor(p.x), Math.floor(p.y))]
    p.bag = {[towar]: 3}
    pokaz()
    expect(krokTeraz()!.tekst).toContain('innej krainy')
    expect(world.biome(Math.floor(doCelu.at!.x), Math.floor(doCelu.at!.y))).not.toBe(homeOf(towar))
  })
})

describe('pusty dom', () => {
  const dymki = (): string[] =>
    g
      .events('dymek')
      .map(e => say(e[1].text))
      .filter(s => s.startsWith('Nikt nie mieszka'))

  it('po dłuższej chwili gra mówi, czemu nikt się nie wprowadza, i nie powtarza tego co minutę', () => {
    p.money = 1e6
    const v = [...g.world.towns.values()].toSorted((a, b) => distance(a.x, a.y, p.x, p.y) - distance(b.x, b.y, p.x, p.y))[0]!
    // Bez pieszych nikt się nie wprowadzi, więc dom stoi pusty tak długo, jak trzeba
    v.population = 500
    const b = raise(g, p, 'szalas', {x: Math.floor(v.x) + 6, y: Math.floor(v.y) + 6})
    expect(b.town).toBe(v.id)
    g.run(60, () => void (b.people = 0))
    expect(dymki()).toHaveLength(0)
    g.run(120, () => void (b.people = 0))
    expect(dymki()).toHaveLength(1)
    g.run(120, () => void (b.people = 0))
    expect(dymki()).toHaveLength(1)
  })
})
