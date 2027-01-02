import {readdirSync, readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {stepCzasowe} from '../src/server/cele/czasowe.ts'
import {stepCele, tekstCelu, wejdzDoCelow} from '../src/server/cele/index.ts'
import {ileGwiazdek, stanal, wysiedli} from '../src/server/cele/linie.ts'
import {zmierz} from '../src/server/cele/mierz.ts'
import {polaczCele, stanOf} from '../src/server/cele/stan.ts'
import {dolozDoTygodnia, przepiszTydzien, tydzienDla} from '../src/server/cele/tydzien.ts'
import {pomachal, ukryty, ukryteZMajatku, zWody} from '../src/server/cele/ukryte.ts'
import {findGoal} from '../src/server/migracja.ts'
import type {Player} from '../src/server/types.ts'
import {stanStalych} from './pomoc-cele.ts'
import {STAMP_IDS} from '../src/shared/album.ts'
import {xpForLevel} from '../src/shared/balance.ts'
import {naBilet} from '../src/shared/bilet.ts'
import {BIOME_IDS} from '../src/shared/biomy.ts'
import {BUILDING_LIST} from '../src/shared/catalog/buildings.ts'
import {GOODS} from '../src/shared/catalog/types.ts'
import {VEHICLE_LIST} from '../src/shared/catalog/vehicles.ts'
import {
  celePory,
  celPory,
  GMINA_PAUZA_MS,
  koniecTygodnia,
  numerPory,
  numerTygodnia,
  PORY,
  progTygodnia,
  TYGODNIE,
  WYMIANA_MS,
  WYZWANIA,
  ZAMOWIENIE_MS
} from '../src/shared/cele/czasowe.ts'
import {KAMIENIE_STAT, ktoryProg, prog} from '../src/shared/cele/kamienie.ts'
import {CELE, celDalej, DOKLADKI, dokladkaZ, iloscDokladki, okraglaOd} from '../src/shared/cele/lista.ts'
import {droga, nagroda} from '../src/shared/cele/nagrody.ts'
import {poRozdziale, ROZDZIALY, W_ROZDZIALE} from '../src/shared/cele/rozdzialy.ts'
import {MIERZONE} from '../src/shared/cele/typy.ts'
import {UKRYTE, UKRYTE_IDS} from '../src/shared/cele/ukryte.ts'
import {DAY_MS, SEASON_MS, YEAR_MS} from '../src/shared/climate.ts'
import {SIGHT_KINDS} from '../src/shared/cudanatury.ts'
import {FISH_IDS} from '../src/shared/fish.ts'
import {chunkAt} from '../src/shared/geo.ts'
import {goalAt, goalId, GOALS, type Stat} from '../src/shared/goals.ts'
import {say} from '../src/shared/i18n/tlumacz.ts'
import {RODZINY} from '../src/shared/misje.ts'
import {TITLES} from '../src/shared/titles.ts'
import {plotAt, plotCorner} from '../src/shared/ziemia.ts'
import {layLine, LINE, TestGame} from './pomoc.ts'

/** Gracz, który skończył główną listę dawno temu i ma liczniki kogoś, kto gra od miesięcy */
function weteran(stats: Partial<Record<Stat, number>> = {}, level = 33, key = 'ala'): {g: TestGame; p: Player} {
  const g = new TestGame()
  return {g, p: dodaj(g, stats, level, key)}
}

function dodaj(g: TestGame, stats: Partial<Record<Stat, number>> = {}, level = 33, key = 'ola'): Player {
  const p = g.join(key)
  Object.assign(p, {goal: GOALS.length, cel: goalId(GOALS.length), level, xp: xpForLevel(level) + 10, money: 1e6})
  Object.assign(p.stats, stanStalych(), stats)
  wejdzDoCelow(g.game, p)
  return p
}

const dymki = (g: TestGame, p: Player): string[] =>
  g.sent
    .filter(s => s.to === `gracz:${p.id}` && s.event[0] === 'dymek')
    .map(s => say((s.event[1] as {text: Parameters<typeof say>[0]}).text))

/** Dobija licznik do celu, tak jak zrobiłaby to gra */
function zrob(g: TestGame, p: Player, id: string): void {
  const cel = stanOf(p).teraz.find(c => c.id === id)!
  g.game.bump(p, cel.stat, cel.ile - (p.stats[cel.stat] ?? 0))
}

describe('listy', () => {
  it('każdy cel ma własny numer, licznik z gry i krótki tekst', () => {
    expect(new Set(CELE.map(c => c.id)).size).toBe(CELE.length)
    expect(new Set([...CELE, ...GOALS].map(c => c.text)).size).toBe(CELE.length + GOALS.length)
    for (const c of CELE) {
      expect(c.text.length, c.text).toBeLessThanOrEqual(44)
      expect(c.hint.length, c.hint).toBeLessThanOrEqual(120)
      expect(c.hint, c.id).toMatch(/[.?!]$/)
      if (c.po) expect(celDalej(c.po)?.stat, c.id).toBe(c.stat)
    }
  })

  it('nic nie nagradza zderzeń, mandatów, potrąceń ani cudzej szkody', () => {
    const zle: readonly Stat[] = ['zderzenia', 'mandaty', 'rozjechany', 'szamba', 'trafienia']
    const wszystkie = [
      ...CELE.map(c => c.stat),
      ...(Object.keys(DOKLADKI) as Stat[]),
      ...KAMIENIE_STAT,
      ...Object.values(PORY).flatMap(l => l.map(c => c.stat)),
      ...TYGODNIE.map(t => t.stat),
      ...Object.values(WYZWANIA).map(w => w.stat)
    ]
    expect(wszystkie.filter(s => zle.includes(s))).toEqual([])
  })

  it('wszystkie zbiory mają tyle, ile jest w grze, a tytuły idą za nimi', () => {
    const ile = (stat: Stat): number => CELE.findLast(c => c.stat === stat)!.count
    expect(ile('stemple')).toBe(STAMP_IDS.length)
    expect(ile('okazy')).toBe(FISH_IDS.length)
    expect(ile('krainy')).toBe(BIOME_IDS.length)
    expect(ile('cuda-natury')).toBe(SIGHT_KINDS.length)
    expect(ile('trojki')).toBe(Object.keys(RODZINY).length)
    expect(ile('rodzaje-towarow')).toBe(Object.keys(GOODS).length)
    for (const t of Object.values(TITLES)) {
      if (['stemple', 'okazy', 'krainy', 'cuda-natury', 'trojki', 'rodzaje-towarow'].includes(t.stat))
        expect(t.count, t.name).toBe(ile(t.stat))
    }
  })

  it('do żadnego celu nie trzeba biletu miesięcznego', () => {
    const wolne = <T extends {id: string; price: number | null; level?: number}>(
      list: readonly T[],
      polka: 'pojazd' | 'budynek',
      level: number
    ): number => list.filter(x => (x.price ?? 0) > 0 && (x.level ?? 1) <= level && !naBilet(polka, x.id)).length
    const cel = (id: string): {count: number; level: number} => ({count: celDalej(id)!.count, level: celDalej(id)!.level ?? 1})
    expect(wolne(VEHICLE_LIST, 'pojazd', cel('modele-50').level)).toBeGreaterThan(cel('modele-50').count * 2)
    expect(wolne(BUILDING_LIST, 'budynek', cel('rodzaje-100').level)).toBeGreaterThan(cel('rodzaje-100').count * 2)
    const cuda = BUILDING_LIST.filter(b => b.group === 'cud')
    expect(wolne(cuda, 'budynek', cel('cuda-5').level)).toBeGreaterThan(5)
  })

  it('okrągłe liczby są okrągłe i nigdy nie mniejsze', () => {
    expect([999, 1000, 1001, 948_000, 7, 0].map(okraglaOd)).toEqual([1000, 1000, 1200, 1_000_000, 8, 1])
    for (let n = 1; n < 1e7; n *= 1.37) expect(okraglaOd(n)).toBeGreaterThanOrEqual(n - 1)
  })

  it('kamienie milowe idą bez końca: milion, dwa, pięć, dziesięć', () => {
    const od = ktoryProg('pasazerowie', 999_999)
    expect([0, 1, 2, 3].map(i => prog('pasazerowie', od + i))).toEqual([1e6, 2e6, 5e6, 1e7])
    expect(ktoryProg('pasazerowie', 1e6)).toBe(od + 1)
    expect(KAMIENIE_STAT.length).toBeGreaterThanOrEqual(12)
  })

  it('zwykły cel to jedna dwudziesta awansu, a wielki trzy razy tyle', () => {
    for (const level of [10, 20, 33, 60]) {
      expect(nagroda('zwykly', level).xp / droga(level)).toBeCloseTo(0.05, 2)
      expect(nagroda('duzy', level).xp / droga(level)).toBeCloseTo(0.15, 2)
    }
  })
})

describe('kto skończył listę, ten gra dalej', () => {
  it('zapis „koniec” sprzed tej wersji prowadzi za ostatni cel, a nowy zapis pamięta, po którym', () => {
    expect(goalAt('koniec')).toBe(goalAt('cud') + 1)
    expect(goalId(GOALS.length)).toBe(`po:${GOALS.at(-1)!.id}`)
    expect(goalAt(goalId(GOALS.length))).toBe(GOALS.length)
    // Gdy za ostatnim ktoś dopisze następny, to ten sam zapis wskaże właśnie na niego
    expect(goalAt(`po:${GOALS.at(-3)!.id}`)).toBe(GOALS.length - 2)
    const {p} = weteran()
    Object.assign(p, {cel: 'koniec', goal: 7})
    findGoal(p)
    expect(p.goal).toBe(GOALS.length)
  })

  it('wchodzi i ma trzy cele, których jeszcze nie spełnia, a nic nie zalicza się samo', () => {
    const {g, p} = weteran()
    const {xp, money} = p
    expect(stanOf(p).teraz).toHaveLength(3)
    for (const c of stanOf(p).teraz) expect(p.stats[c.stat] ?? 0, c.id).toBeLessThan(c.ile)
    expect(new Set(stanOf(p).teraz.map(c => c.stat)).size).toBe(3)
    expect([p.xp, p.money]).toEqual([xp, money])
    expect(stanOf(p).ile).toBe(0)
    g.run(25)
    expect(stanOf(p).ile).toBe(0)
    expect(dymki(g, p).filter(t => /Zrobione|Kamień|Rozdział/.test(t))).toEqual([])
    // Wyjście i powrót niczego nie zmieniają
    const teraz = structuredClone(stanOf(p).teraz)
    g.game.leave(p.id)
    g.join('ala')
    expect(stanOf(p).teraz).toEqual(teraz)
    expect(g.game.meOf(p).cele).toMatchObject({teraz, ile: 0, ukryte: []})
  })

  it('zanim skończy, nie ma jeszcze trzech celów, a zaraz potem już tak', () => {
    const g = new TestGame()
    const p = g.join('ala')
    expect(g.game.meOf(p).cele.teraz).toEqual([])
    p.goal = GOALS.length - 1
    const ostatni = GOALS.at(-1)!
    g.game.bump(p, ostatni.stat, ostatni.count)
    expect(p.goal).toBe(GOALS.length)
    expect(p.cel).toBe('po:cud')
    g.run(11)
    expect(stanOf(p).teraz).toHaveLength(3)
  })

  it('zaliczony cel płaci według poziomu, a na jego miejsce przychodzi nowy, jeszcze niezrobiony', () => {
    const {g, p} = weteran()
    const cel = stanOf(p).teraz[0]!
    const {xp, money} = p
    const level = p.level
    const duzy = celDalej(cel.id)?.duzy ?? false
    zrob(g, p, cel.id)
    const ile = nagroda(duzy ? 'duzy' : 'zwykly', level)
    expect(p.xp - xp).toBeGreaterThanOrEqual(ile.xp)
    expect(p.money - money).toBeGreaterThanOrEqual(ile.money)
    expect(p.punkty?.cele).toBeGreaterThanOrEqual(ile.xp)
    expect(stanOf(p)).toMatchObject({ile: 1})
    expect(stanOf(p).teraz).toHaveLength(3)
    expect(stanOf(p).teraz.map(c => c.id)).not.toContain(cel.id)
  })

  it('cele nie kończą się nigdy i żaden z listy nie wraca', () => {
    const {g, p} = weteran()
    const zrobione: string[] = []
    const dokladki = new Map<string, number>()
    for (let i = 0; i < 260; i++) {
      const stan = stanOf(p)
      expect(stan.teraz, `po ${i}`).toHaveLength(3)
      for (const c of stan.teraz) expect(p.stats[c.stat] ?? 0, `${c.id} po ${i}`).toBeLessThan(c.ile)
      const cel = stan.teraz[i % 3]!
      if (celDalej(cel.id)) {
        expect(zrobione).not.toContain(cel.id)
        zrobione.push(cel.id)
      } else {
        // Ten sam licznik za każdym razem chce dużo więcej, więc nie da się go robić w kółko
        const przedtem = dokladki.get(cel.id)
        if (przedtem) expect(cel.ile).toBeGreaterThanOrEqual(przedtem * 1.2)
        dokladki.set(cel.id, cel.ile)
      }
      zrob(g, p, cel.id)
    }
    expect(zrobione.length).toBeGreaterThan(40)
    expect(dokladki.size).toBeGreaterThan(5)
    expect(stanOf(p).ile).toBeGreaterThanOrEqual(260)
  })

  it('jeden wielki skok licznika zalicza najwyżej te cele, które były w ręku', () => {
    const {g, p} = weteran()
    const stan = stanOf(p)
    stan.teraz = [
      {id: 'milion-ludzi', stat: 'pasazerowie', ile: 1_000_000},
      {id: 'ryby-50', stat: 'ryby', ile: 50},
      {id: 'misje-50', stat: 'misje', ile: 50}
    ]
    g.game.bump(p, 'pasazerowie', 90_000_000)
    expect(stanOf(p).ile).toBe(1)
  })
})

describe('co wypada, a co nie', () => {
  const pule = (g: TestGame, p: Player): Set<string> => {
    const out = new Set<string>()
    for (let i = 0; i < 400; i++) {
      Object.assign(stanOf(p), {teraz: [], odlozone: []})
      wejdzDoCelow(g.game, p)
      for (const c of stanOf(p).teraz) out.add(c.id)
    }
    return out
  }

  it('nie prosi o nic, czego na tym poziomie, z tym majątkiem i z tymi ludźmi nie da się zrobić', () => {
    const {g, p} = weteran({cuda: 0, miasta: 0, stacje: 20, mieszkancy: 0}, 9)
    const wypada = pule(g, p)
    for (const id of [
      'turysci-1000',
      'znajomi-10',
      'wspolna-linia',
      'podwozka-500',
      'stacje-100',
      'unie-5',
      'miasto-2000',
      'uczelnia',
      'wiezowce-20'
    ])
      expect(wypada, id).not.toContain(id)
    // Dłuższa linia czeka na krótszą
    expect(wypada).not.toContain('linia-1000')
    expect(wypada).toContain('linia-200')
  })

  it('a gdy już się da, to wypada', () => {
    const {g, p} = weteran({'dluga-linia': 300}, 45)
    const znajomy = g.join('ola')
    p.friends.push(znajomy.id)
    const wypada = pule(g, p)
    for (const id of ['wspolna-linia', 'podwozka-500', 'linia-1000', 'uczelnia', 'stacje-100', 'miasto-2000'])
      expect(wypada, id).toContain(id)
  })

  it('zawsze ma coś, co da się skończyć dziś', () => {
    const {g, p} = weteran()
    for (let i = 0; i < 200; i++) {
      Object.assign(stanOf(p), {teraz: [], odlozone: []})
      wejdzDoCelow(g.game, p)
      expect(stanOf(p).teraz.filter(c => celDalej(c.id)?.duzy).length).toBeLessThan(3)
    }
  })
})

describe('wymiana', () => {
  it('jeden cel na dobę w grze, a oddany nie wraca od razu', () => {
    const {g, p} = weteran()
    const [a, b] = stanOf(p).teraz
    g.do(p, {t: 'wymien-cel', id: a!.id})
    expect(stanOf(p).teraz).toHaveLength(3)
    expect(stanOf(p).teraz.map(c => c.id)).not.toContain(a!.id)
    expect(g.refusal(p, {t: 'wymien-cel', id: b!.id})).toMatch(/^Następna wymiana za \d+ min$/)
    g.now += WYMIANA_MS
    g.run(0.2)
    g.do(p, {t: 'wymien-cel', id: b!.id})
    expect(stanOf(p).teraz.map(c => c.id)).not.toContain(a!.id)
    expect(g.refusal(p, {t: 'wymien-cel', id: 'ziemniak'})).toBe('Nie masz teraz takiego celu')
  })
})

describe('kamienie milowe', () => {
  it('te, które już są za graczem, nie płacą, a następny tak, i to raz', () => {
    const {g, p} = weteran({pasazerowie: 759_000})
    stanOf(p).teraz = []
    expect(prog('pasazerowie', stanOf(p).kamienie.pasazerowie!)).toBe(1_000_000)
    const {xp} = p
    g.game.bump(p, 'pasazerowie', 200_000)
    expect(p.xp).toBe(xp)
    g.game.bump(p, 'pasazerowie', 41_000)
    expect(p.xp - xp).toBe(nagroda('kamien', 33).xp)
    g.game.bump(p, 'pasazerowie', 1)
    expect(p.xp - xp).toBe(nagroda('kamien', 33).xp)
    expect(dymki(g, p).at(-1)).toMatch(/^Kamień milowy: Pasażerowie, 1.000.000\./)
  })

  it('kto przeskoczył kilka progów naraz, dostaje jedną nagrodę', () => {
    const {g, p} = weteran({ryby: 0})
    stanOf(p).teraz = []
    const {xp} = p
    g.game.bump(p, 'ryby', 5000)
    expect(p.xp - xp).toBe(nagroda('kamien', 33).xp)
  })
})

describe('rozdziały', () => {
  it('pięć celów zamyka rozdział i dopiero wtedy wolno postawić pomnik', () => {
    const {g, p} = weteran()
    const pierwszy = ROZDZIALY[0]!.pomnik
    const staw = (): string => {
      const home = g.world.towns.get(g.world.spawnTown!)!
      for (let i = 0; i < 400; i++) {
        const at = plotCorner(plotAt(home.x + (i % 20) * 4 - 40, home.y + Math.floor(i / 20) * 4 - 40))
        g.put(p, at.x + 1, at.y + 1)
        p.money = 1e7
        g.game.act(p.id, {t: 'kup-dzialke', plot: plotAt(at.x, at.y), price: 1e7})
        const wynik = g.game.act(p.id, {t: 'postaw', type: pierwszy, x: at.x + 1.5, y: at.y + 1.5, turn: 0})
        if (wynik.ok) return 'stoi'
        const powod = say(wynik.error)
        if (powod.includes('rozdziale')) return powod
      }
      return 'nigdzie'
    }
    expect(staw()).toBe('Złota Łopata: po 1. rozdziale celów')
    for (let i = 0; i < W_ROZDZIALE; i++) zrob(g, p, stanOf(p).teraz[0]!.id)
    expect(stanOf(p).ile).toBe(W_ROZDZIALE)
    expect(dymki(g, p).join('\n')).toContain('Rozdział zamknięty: Łopata w ziemię.')
    expect(staw()).toBe('stoi')
  })

  it('pomniki idą po kolei, a zwykłe drobiazgi są wolne od początku', () => {
    expect(ROZDZIALY.map(r => poRozdziale(r.pomnik))).toEqual(ROZDZIALY.map((_, i) => i + 1))
    expect(poRozdziale('donica')).toBe(0)
  })
})

describe('pora roku', () => {
  it('jeden cel na porę, liczony od nowa, i płaci raz', () => {
    const {g, p} = weteran()
    g.run(11)
    const pora = stanOf(p).pora!
    expect(pora.nr).toBe(numerPory(g.game.time))
    const cel = celPory(pora.id)!
    expect(celePory(pora.nr)).toContain(cel)
    stanOf(p).teraz = []
    const {xp} = p
    g.game.bump(p, cel.stat, cel.ile - 1)
    expect(stanOf(p).pora!.gotowe).toBeUndefined()
    g.game.bump(p, cel.stat, 1)
    expect(stanOf(p).pora!.gotowe).toBe(true)
    expect(p.stats.pory).toBe(1)
    expect(p.xp - xp).toBeGreaterThanOrEqual(nagroda('pora', 33).xp)
    g.game.bump(p, cel.stat, cel.ile * 3)
    expect(p.stats.pory).toBe(1)
    g.now += SEASON_MS
    g.run(11)
    expect(stanOf(p).pora).toMatchObject({nr: pora.nr + 1})
    expect(stanOf(p).pora!.gotowe).toBeUndefined()
  })

  it('każda pora ma z czego wybierać', () => {
    for (const lista of Object.values(PORY)) expect(lista.length).toBeGreaterThanOrEqual(3)
  })
})

describe('zamówienie gminy', () => {
  function zamowienie(): {g: TestGame; p: Player; a: number; b: number} {
    const {g, p} = weteran()
    const [a, b] = [...g.world.towns.values()]
    Object.assign(stanOf(p), {gmina: {a: {...a!}, b: {...b!}}})
    return {g, p, a: a!.id, b: b!.id}
  }
  /** Kurs z maszynistą między przystankami w obu miejscowościach */
  function kurs(g: TestGame, p: Player, a: number, b: number): void {
    const home = g.world.towns.get(a)!
    layLine(g, p.id, a, home.x + 40, home.y + 60, ['sm42'])
    const t = [...g.world.taborOf(p.id)].at(-1)!
    g.world.stations.get(t.stops[1]!)!.town = b
  }

  it('bez zgody gracza zegar nie rusza, a kurs między miejscowościami wykonuje zamówienie', () => {
    const {g, p, a, b} = zamowienie()
    expect(stanOf(p).gmina!.do).toBeUndefined()
    g.do(p, {t: 'zamowienie-gminy', biore: true})
    expect(stanOf(p).gmina!.do).toBe(g.game.time + ZAMOWIENIE_MS)
    stepCzasowe(g.game, p)
    expect(p.stats.gminy).toBeUndefined()
    const {xp} = p
    kurs(g, p, a, b)
    stepCzasowe(g.game, p)
    expect(p.stats.gminy).toBe(1)
    expect(p.xp - xp).toBeGreaterThanOrEqual(nagroda('gmina', 33).xp)
    expect(stanOf(p).gmina).toBeUndefined()
    // Ta sama para nie wraca nigdy, a następne zamówienie dopiero po dobie
    expect(stanOf(p).gminy).toHaveLength(1)
    expect(stanOf(p).gminaPo).toBe(g.game.time + GMINA_PAUZA_MS)
  })

  it('po trzech dniach gmina rezygnuje, a odmówić można od razu', () => {
    const {g, p} = zamowienie()
    g.do(p, {t: 'zamowienie-gminy', biore: true})
    g.now += ZAMOWIENIE_MS + 1000
    g.run(0.1)
    stepCzasowe(g.game, p)
    expect(stanOf(p).gmina).toBeUndefined()
    expect(dymki(g, p).join('\n')).toContain('Trzy dni minęły')
    expect(g.refusal(p, {t: 'zamowienie-gminy', biore: false})).toBe('Gmina niczego teraz nie zamawia')
  })

  it('prosi tylko o miejscowość, którą gracz już widział i do której jeszcze nie jeździ', () => {
    const {g, p} = weteran()
    const [a] = [...g.world.towns.values()]
    layLine(g, p.id, a!.id, a!.x + 40, a!.y + 60, ['sm42'])
    const s = g.game.sessions.get(p.id)!
    for (let i = 0; i < 40; i++) stepCzasowe(g.game, p)
    const zna = [...g.world.towns.values()].filter(t => s.explored.has(chunkAt(t.x, t.y)))
    if (stanOf(p).gmina) expect(zna.map(t => t.id)).toContain(stanOf(p).gmina!.b.id)
    for (const t of g.world.towns.values()) s.explored.add(chunkAt(t.x, t.y))
    for (let i = 0; i < 40 && !stanOf(p).gmina; i++) stepCzasowe(g.game, p)
    const {gmina} = stanOf(p)
    expect(gmina).toBeDefined()
    expect(gmina!.a.id).toBe(a!.id)
    expect(gmina!.b.id).not.toBe(a!.id)
  })
})

describe('wyzwanie na czas', () => {
  it('ktoś z 759 tysiącami pasażerów dostaje tysiąc w 10 minut, a wygrana podnosi poprzeczkę', () => {
    const {g, p} = weteran({pasazerowie: 759_000})
    Object.assign(stanOf(p), {teraz: [], kolej: 0, wyzwanie: undefined})
    delete stanOf(p).wyzwanie
    stepCzasowe(g.game, p)
    expect(stanOf(p).wyzwanie).toEqual({id: 'tlok', ile: 1000})
    // Przed startem nic się nie liczy
    g.game.bump(p, 'pasazerowie', 5000)
    expect(p.stats.wyzwania).toBeUndefined()
    g.do(p, {t: 'wyzwanie'})
    expect(g.refusal(p, {t: 'wyzwanie'})).toBe('Zegar już ruszył')
    g.game.bump(p, 'pasazerowie', 999)
    expect(p.stats.wyzwania).toBeUndefined()
    g.game.bump(p, 'pasazerowie', 1)
    expect(p.stats.wyzwania).toBe(1)
    expect(stanOf(p)).toMatchObject({stopnie: {tlok: 1}, kolej: 1})
    expect(stanOf(p).wyzwanie).toBeUndefined()
    stepCzasowe(g.game, p)
    expect(stanOf(p).wyzwanie).toBeUndefined()
  })

  it('po czasie nie ma nagrody, a następne jest łatwiejsze', () => {
    const {g, p} = weteran()
    Object.assign(stanOf(p), {teraz: [], kolej: 0, stopnie: {tlok: 2}})
    delete stanOf(p).wyzwanie
    stepCzasowe(g.game, p)
    g.do(p, {t: 'wyzwanie'})
    g.now += 10 * 60_000 + 1000
    g.run(0.1)
    g.game.bump(p, 'pasazerowie', 1e6)
    expect(p.stats.wyzwania).toBeUndefined()
    Object.assign(stanOf(p).wyzwanie!, {od: p.stats.pasazerowie})
    stepCzasowe(g.game, p)
    expect(stanOf(p).stopnie.tlok).toBe(1)
    expect(dymki(g, p).join('\n')).toContain('Koniec czasu')
  })
})

describe('cel tygodnia', () => {
  const tydzien = (g: TestGame, p: Player): ReturnType<typeof tydzienDla> => tydzienDla(g.game, p)

  it('dokładają się wszyscy, a nagrodę dostaje tylko ten, kto dołożył coś od siebie', () => {
    const g = new TestGame()
    const [ala, ola, leo] = [dodaj(g, {}, 33, 'ala'), dodaj(g, {}, 12, 'ola'), dodaj(g, {}, 5, 'leo')]
    const {stat, cel} = tydzien(g, ala)
    for (const p of [ala, ola, leo]) stanOf(p).teraz = []
    dolozDoTygodnia(g.game, ala, stat, cel - progTygodnia(cel))
    expect(ala.stats.tygodnie).toBeUndefined()
    dolozDoTygodnia(g.game, ola, stat, progTygodnia(cel))
    expect([ala, ola, leo].map(p => p.stats.tygodnie)).toEqual([1, 1, undefined])
    // Spóźnialski też zdąży, a nikt nie dostanie drugi raz
    dolozDoTygodnia(g.game, leo, stat, progTygodnia(cel))
    dolozDoTygodnia(g.game, ala, stat, cel)
    expect([ala, ola, leo].map(p => p.stats.tygodnie)).toEqual([1, 1, 1])
    expect(tydzien(g, leo)).toMatchObject({suma: cel * 2 + progTygodnia(cel), moje: progTygodnia(cel)})
  })

  it('kogo nie było, ten dostaje nagrodę po powrocie, także w następnym tygodniu', () => {
    const g = new TestGame()
    const [ala, ola] = [dodaj(g, {}, 33, 'ala'), dodaj(g, {}, 12, 'ola')]
    const {stat, cel, nr} = tydzien(g, ala)
    dolozDoTygodnia(g.game, ola, stat, progTygodnia(cel))
    g.game.leave(ola.id)
    dolozDoTygodnia(g.game, ala, stat, cel)
    expect(ola.stats.tygodnie).toBeUndefined()
    g.now = koniecTygodnia(nr) + 60_000
    g.run(0.1)
    expect(tydzien(g, ala)).toMatchObject({nr: nr + 1, suma: 0, moje: 0})
    expect(tydzien(g, ala).stat).not.toBe(stat)
    g.join('ola')
    expect(ola.stats.tygodnie).toBe(1)
    g.game.leave(ola.id)
    g.join('ola')
    expect(ola.stats.tygodnie).toBe(1)
  })

  it('poprzeczka idzie za tym, ile się udało, a pasek przeżywa restart', () => {
    const g = new TestGame()
    const p = dodaj(g)
    const {stat, cel, nr} = tydzien(g, p)
    dolozDoTygodnia(g.game, p, stat, cel * 3)
    g.now = koniecTygodnia(nr + TYGODNIE.length - 1) + 1000
    g.run(0.1)
    expect(tydzien(g, p)).toMatchObject({nr: nr + TYGODNIE.length, stat})
    expect(tydzien(g, p).cel).toBeGreaterThan(cel * 3)
    g.game.bump(p, stat, 2)
    for (let i = 0; i < 110; i++) g.run(0.1)
    expect(g.world.noted<{suma: number} | null>('cel-tygodnia', null)).toMatchObject({suma: 2, kto: {[p.id]: 2}})
  })

  it('tydzień zaczyna się w poniedziałek', () => {
    const poniedzialek = Date.UTC(2027, 0, 4)
    expect(numerTygodnia(poniedzialek)).toBe(numerTygodnia(poniedzialek - 1) + 1)
    expect(koniecTygodnia(numerTygodnia(poniedzialek))).toBe(poniedzialek + 7 * 86_400_000)
  })

  it('po połączeniu postaci wkład jest wspólny, a po usunięciu nie ma po nim śladu', () => {
    const g = new TestGame()
    const [ala, ola] = [dodaj(g, {}, 33, 'ala'), dodaj(g, {}, 12, 'ola')]
    const {stat} = tydzien(g, ala)
    dolozDoTygodnia(g.game, ala, stat, 2)
    dolozDoTygodnia(g.game, ola, stat, 3)
    przepiszTydzien(g.world, ola.id, ala.id, g.game.time)
    expect(tydzien(g, ala).moje).toBe(5)
    przepiszTydzien(g.world, ala.id, null, g.game.time)
    expect(JSON.stringify(g.world.noted('cel-tygodnia', null))).not.toContain(`"${ala.id}"`)
    expect(tydzien(g, ala)).toMatchObject({suma: 5, moje: 0})
  })
})

describe('ukryte cele', () => {
  it('jest ich co najmniej dwadzieścia, każdy ma nazwę i żart, a serwer umie każdy zaliczyć', () => {
    expect(UKRYTE_IDS.length).toBeGreaterThanOrEqual(20)
    const kod = readdirSync('src/server/cele')
      .map(f => readFileSync(`src/server/cele/${f}`, 'utf8'))
      .join('\n')
    for (const id of UKRYTE_IDS) {
      expect(UKRYTE[id]!.nazwa.length, id).toBeLessThanOrEqual(34)
      expect(UKRYTE[id]!.zart, id).toMatch(/[.!?]$/)
      if (!id.startsWith('sekrety-')) expect(kod, id).toContain(`'${id}'`)
    }
  })

  it('but, rower i opona w jedną dobę', () => {
    const g = new TestGame()
    const p = g.join('ala')
    zWody(g.game, p, 'but')
    g.now += DAY_MS + 1000
    g.run(0.1)
    zWody(g.game, p, 'opona')
    zWody(g.game, p, 'skladak')
    expect(stanOf(p).ukryte).toEqual([])
    const {xp} = p
    zWody(g.game, p, 'but')
    expect(stanOf(p).ukryte).toEqual(['zestaw-z-dna'])
    expect(p.xp - xp).toBe(nagroda('ukryty', 1).xp)
    zWody(g.game, p, 'but')
    ukryty(g.game, p, 'zestaw-z-dna')
    expect(stanOf(p).ukryte).toHaveLength(1)
    expect(g.game.meOf(p).cele.ukryte).toEqual(['zestaw-z-dna'])
    // Gra nie zdradza, jak blisko jest do następnego
    expect(JSON.stringify(g.game.meOf(p).cele)).not.toContain('slady')
  })

  it('tysiąc pól drezyną liczy się z jazdy, a stanie na peronie ze stania', () => {
    const g = new TestGame()
    const p = g.join('ala')
    const [a] = [...g.world.towns.values()]
    layLine(g, p.id, a!.id, a!.x + 40, a!.y + 60, ['drezyna'])
    const t = [...g.world.taborOf(p.id)].at(-1)!
    p.riding = t.id
    t.motion.v = 5
    stepCele(g.game)
    expect(stanOf(p).slady.drezyna).toBe(5)
    stanOf(p).slady.drezyna = 1000
    ukryteZMajatku(g.game, p)
    expect(stanOf(p).ukryte).toContain('tysiac-drezyna')

    p.riding = null
    const s = g.world.stations.get(t.stops[0]!)!
    Object.assign(p, {x: s.x + 1.5, y: s.y + 0.5})
    for (let i = 0; i < 6; i++) {
      stepCele(g.game)
      g.game.time += 60_000
    }
    stepCele(g.game)
    expect(stanOf(p).ukryte).toContain('honorowy-pasazer')
  })

  it('majątek: trojaczki, pociąg imienia właściciela, linia 13 i puste kieszenie', () => {
    const g = new TestGame()
    const p = g.join('ala')
    const [a] = [...g.world.towns.values()]
    layLine(g, p.id, a!.id, a!.x + 40, a!.y + 60, ['sm42', 'sm42'])
    layLine(g, p.id, a!.id, a!.x + 40, a!.y + 70, ['sm42'])
    const tabor = [...g.world.taborOf(p.id)].filter(t => t.cars[0]!.type === 'sm42')
    ukryteZMajatku(g.game, p)
    // Fabryczna nazwa to jeszcze nie pomysł
    expect(stanOf(p).ukryte).toEqual([])
    for (const t of tabor) Object.assign(t, {name: p.name, renamed: 1, linia: '13'})
    tabor[0]!.motion.v = 3
    Object.assign(p, {money: 0, level: 5})
    ukryteZMajatku(g.game, p)
    expect(stanOf(p).ukryte.toSorted()).toEqual(['imie-wlasne', 'puste-kieszenie', 'trojaczki', 'trzynastka'])
  })

  it('puste kieszenie dają same punkty, więc zero zostaje zerem', () => {
    const g = new TestGame()
    const p = g.join('ala')
    Object.assign(p, {money: 0, level: 20})
    const {xp} = p
    ukryteZMajatku(g.game, p)
    expect(stanOf(p).ukryte).toContain('puste-kieszenie')
    expect(p.money).toBe(0)
    expect(p.xp - xp).toBe(nagroda('ukryty', 20).xp)
  })

  it('przystanek, na którym przez dobę nikt nie wysiadł', () => {
    const g = new TestGame()
    const p = g.join('ala')
    const [a] = [...g.world.towns.values()]
    layLine(g, p.id, a!.id, a!.x + 40, a!.y + 60, ['sa109'])
    const t = [...g.world.taborOf(p.id)].at(-1)!
    const s = g.world.stations.get(t.stops[0]!)!
    const mam = (): boolean => {
      ukryteZMajatku(g.game, p)
      return stanOf(p).ukryte.includes('nikt-nie-wysiada')
    }
    const staje = (razy: number): void => {
      for (let i = 0; i < razy; i++) stanal(g.game, t, s)
    }
    staje(5)
    expect(mam()).toBe(false)
    // Ktoś wysiadł tuż przed końcem doby, więc doba liczy się od nowa
    g.game.time += DAY_MS - 1000
    wysiedli(s)
    g.game.time += 2000
    staje(4)
    g.game.time += DAY_MS + 1000
    // Cztery postoje na dobę to za mało, żeby mówić o pustym przystanku
    expect(mam()).toBe(false)
    staje(1)
    expect(mam()).toBe(true)
  })
  it('machanie do burzy', () => {
    const g = new TestGame()
    const p = g.join('ala')
    for (let i = 0; i < 4000 && !stanOf(p).ukryte.includes('machanie-w-burzy'); i++) {
      g.game.time += 60_000
      pomachal(g.game, p)
      if (g.game.time > g.now + YEAR_MS * 6) break
    }
    expect(stanOf(p).ukryte).toContain('machanie-w-burzy')
  })
})

describe('liczniki z majątku', () => {
  it('mapa, album i misje liczą się z tego, co gracz już ma', () => {
    const {g, p} = weteran()
    const far = [chunkAt(3000, 3000), chunkAt(-3000, 2500), chunkAt(100, -4000)]
    p.explored.push(...far)
    p.album.push(...STAMP_IDS.slice(0, 51))
    Object.assign(p.fish, {karp: 40, but: 41})
    for (const r of Object.keys(RODZINY).slice(0, 4)) p.stats[`misje:${r as keyof typeof RODZINY}`] = 3
    zmierz(g.game, p)
    expect(p.stats).toMatchObject({stemple: 51, okazy: 2, trojki: 4})
    expect(p.stats.krainy).toBeGreaterThanOrEqual(2)
    // Żaden licznik nie spada
    p.album.length = 3
    zmierz(g.game, p)
    expect(p.stats.stemple).toBe(51)
  })

  it('linia: długość, gwiazdki i pełny kurs mierzą się w czasie jazdy', () => {
    const {g, p} = weteran()
    const [a] = [...g.world.towns.values()]
    layLine(g, p.id, a!.id, a!.x + 40, a!.y + 60, ['sa109'])
    const t = [...g.world.taborOf(p.id)].at(-1)!
    g.run(320)
    zmierz(g.game, p)
    expect(p.stats['dluga-linia']).toBeGreaterThan(LINE * 0.8)
    expect(p.stats['dluga-linia']).toBeLessThan(LINE * 1.2)
    const linie = g.do(p, {t: 'gwiazdki'}).linie!
    expect(linie).toHaveLength(1)
    const [o] = linie
    expect(o!.pojazdy).toBe(1)
    expect(o!.punktualnosc).toBeGreaterThan(0.5)
    expect(ileGwiazdek({...o!, tlok: 1, zarobek: 9999, punktualnosc: 1})).toBe(3)
    expect(ileGwiazdek({...o!, tlok: 0, zarobek: 0, punktualnosc: 0})).toBe(0)
    expect(t.driver).not.toBeNull()
  })

  it('kto się rozbił, liczy spokojną godzinę od nowa', () => {
    const {g, p} = weteran()
    stanOf(p).slady.spokoj = 1800
    zmierz(g.game, p)
    expect(p.stats.spokoj).toBe(30)
    g.game.bump(p, 'zderzenia')
    expect(stanOf(p).slady.spokoj).toBe(0)
    expect(p.stats.spokoj).toBe(30)
  })
})

describe('łączenie postaci', () => {
  it('zrobione się dodaje, kamieni nikt nie płaci drugi raz', () => {
    const g = new TestGame()
    const [a, b] = [dodaj(g, {}, 33, 'ala'), dodaj(g, {}, 12, 'ola')]
    Object.assign(stanOf(a), {ile: 7, zrobione: ['ryby-50'], ukryte: ['foka']})
    Object.assign(stanOf(b), {ile: 2, zrobione: ['ryby-50', 'misje-50'], ukryte: ['muzeum']})
    const c = polaczCele(a.cele, b.cele)!
    expect(c).toMatchObject({ile: 7, kamienie: {}, teraz: stanOf(a).teraz})
    expect(c.zrobione).toEqual(['ryby-50', 'misje-50'])
    expect(c.ukryte.toSorted()).toEqual(['foka', 'muzeum'])
    expect(polaczCele(undefined, b.cele)).toMatchObject({ile: 2, kamienie: {}})
    expect(polaczCele()).toBeUndefined()
  })
})

describe('napisy', () => {
  it('gra nie mówi już, że cele się skończyły', () => {
    const pliki = (dir: string): string[] =>
      readdirSync(dir, {withFileTypes: true}).flatMap(f => (f.isDirectory() ? pliki(`${dir}/${f.name}`) : [`${dir}/${f.name}`]))
    const winne = pliki('src').filter(
      f => /\.(ts|vue|md)$/.test(f) && /Wszystkie cele zaliczone|jedziesz po swojemu/.test(readFileSync(f, 'utf8'))
    )
    expect(winne).toEqual([])
  })

  it('dokładka mówi, do ilu trzeba dojść', () => {
    expect(say(tekstCelu({id: 'dokladka:ryby', stat: 'ryby', ile: 60}))).toBe('Złów w sumie 60 ryb')
    expect(dokladkaZ('ryby-50')).toBeUndefined()
    expect(iloscDokladki('ryby', 50)).toBe(80)
    expect(MIERZONE.filter(s => Object.hasOwn(DOKLADKI, s))).toEqual([])
  })
})
