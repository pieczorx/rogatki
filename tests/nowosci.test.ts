import {existsSync, readdirSync, readFileSync} from 'node:fs'
import {afterEach, describe, expect, it, vi} from 'vitest'
import {czekaja, dopisz, kartka, naBiezaco, nieznane, type Nowosc, polacz, SPRZED, WERSJE} from '../src/shared/nowosci/index.ts'
import {PAGE_IDS} from '../src/shared/album.ts'
import {OZDOBA_LIST} from '../src/shared/catalog/ozdoby.ts'
import {Store} from '../src/server/store.ts'
import type {Me, TrainSummary} from '../src/shared/protocol.ts'
import {actions, openPanel, ui} from '../src/client/state.ts'
import {prowadz} from '../src/client/ui/drogowskaz.ts'
import {NARZEDZIA} from '../src/client/ui/narzedzia.ts'
import {nowosciDlaMnie, obejrzane, pokazywana, poraNaPowrot, premiera, swieze} from '../src/client/ui/nowosci.ts'
import {ksztaltNowosci} from '../src/client/ui/obrazNowosci.ts'
import {uslugi} from '../src/client/uslugi.ts'
import {obrazekNowosci} from '../src/strona/nowosci.ts'
import en from '../src/shared/i18n/en/index.ts'
import {wierszeMenu} from './menu.ts'
import {TestGame} from './pomoc.ts'

const wszystkie = WERSJE.flatMap(w => w.nowosci as readonly Nowosc[])
/** Powrót otwiera tylko serwer, z danymi w środku, więc żadna tabliczka do niego nie doprowadzi */
const panele = [...readFileSync('src/client/state.ts', 'utf8').matchAll(/\{kind: '([a-z-]+)'/g)].map(m => m[1]!).filter(p => p !== 'powrot')
const ikony = wierszeMenu().map(w => w.id)
const przyciski = [...NARZEDZIA.map(n => n.id), ...ikony]

/** Plik panelu z tablic w Interfejs.vue, nowe.ts i zabawy.ts, razem z częściami, które leżą obok niego */
function plikPanelu(kind: string): string {
  const zrodla = ['Interfejs.vue', 'panele/nowe.ts', 'panele/zabawy.ts'].map(f => readFileSync(`src/client/ui/${f}`, 'utf8')).join('\n')
  const komponent = new RegExp(`\\b${kind}: ([A-Z]\\w+)`).exec(zrodla)?.[1]
  const plik = komponent && new RegExp(`import ${komponent} from '\\./(?:panele/)?(\\w+)\\.vue'`).exec(zrodla)?.[1]
  if (!plik) return ''
  const panel = readFileSync(`src/client/ui/panele/${plik}.vue`, 'utf8')
  const czesci = [...panel.matchAll(/ from '\.\/(\w+\.vue)'/g)].map(m => readFileSync(`src/client/ui/panele/${m[1]}`, 'utf8'))
  return [panel, ...czesci].join('\n')
}

describe('każda wersja przedstawia się sama', () => {
  it('wersja z package.json ma wpis na samej górze, a w nim nowości', () => {
    const {version} = JSON.parse(readFileSync('package.json', 'utf8')) as {version: string}
    const [w] = WERSJE
    // Poprawka 0.4.1 to osobna wersja: kto obejrzał całe 0.4, nie zobaczyłby niczego dopisanego do niego później
    expect(w!.id, 'docs/NOWOSCI.md mówi, jak dodać wersję').toBe(version.replace(/\.0$/, ''))
    expect(w!.nowosci.length).toBeGreaterThan(0)
  })

  it('wersje idą od najnowszej i mają prawdziwe daty', () => {
    for (const [i, w] of WERSJE.entries()) {
      expect(w.dzien).toMatch(/^\d{4}-\d\d-\d\d$/)
      expect(Number.isNaN(Date.parse(w.dzien))).toBe(false)
      const starsza = WERSJE[i + 1]
      if (!starsza) continue
      expect(w.dzien >= starsza.dzien, `${w.id} po ${starsza.id}`).toBe(true)
      expect(w.id.localeCompare(starsza.id, 'en', {numeric: true})).toBe(1)
    }
  })

  it('numery się nie powtarzają, a teksty mieszczą się na kartkach', () => {
    const ids = wszystkie.map(n => n.id)
    expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([])
    for (const n of wszystkie) {
      expect(n.tytul.length, n.tytul).toBeLessThanOrEqual(40)
      expect(n.opis.length, n.opis).toBeLessThanOrEqual(140)
      expect(n.opis, 'opis to całe zdania').toMatch(/[.!?]$/)
      expect(n.tytul, 'tytuł bez kropki').not.toMatch(/\.$/)
    }
  })

  it('każde miejsce naprawdę istnieje', () => {
    const {length} = wszystkie
    expect(length).toBeGreaterThan(10)
    for (const n of wszystkie)
      for (const g of n.gdzie) {
        if ('przycisk' in g) expect(przyciski, `${n.id}: przycisk`).toContain(g.przycisk)
        else if ('rzecz' in g) {
          expect(g.rzecz, `${n.id}: rzecz`).toMatch(/^(pojazd|przystanek|budynek|statek):/)
          expect(ksztaltNowosci(g.rzecz), `${n.id}: nie ma ${g.rzecz}`).not.toBeNull()
        } else {
          expect(panele, `${n.id}: panel`).toContain(g.panel)
          const plik = plikPanelu(g.panel)
          expect(plik, `${n.id}: panel „${g.panel}” nie ma gdzie pokazać kartki`).toMatch(/<(Arkusz|NowosciTu)/)
          if (g.karta === undefined) continue
          expect(plik.includes('data-karta'), `${n.id}: zakładki w panelu „${g.panel}” muszą mieć data-karta, patrz docs/NOWOSCI.md`).toBe(
            true
          )
          // Strony albumu i półki drobiazgów mają własne katalogi, a zakładki innych paneli stoją w nich samych
          const jest =
            (g.panel === 'album' && PAGE_IDS.some(p => p === g.karta)) ||
            (g.panel === 'ozdoby' && OZDOBA_LIST.some(o => o.group === g.karta)) ||
            new RegExp(`['"\`]${g.karta}['"\`]|\\b${g.karta}:`).test(plik)
          expect(jest, `${n.id}: zakładka „${g.karta}”`).toBe(true)
        }
      }
  })

  it('każdy obrazek da się narysować w grze i leży gotowy na stronie', () => {
    for (const obraz of new Set(wszystkie.map(n => n.obraz))) {
      expect(ksztaltNowosci(obraz)?.position.length ?? 0, obraz).toBeGreaterThan(30)
      const plik = `public${obrazekNowosci(obraz)}`
      expect(existsSync(plik), `${plik}: uruchom node scripts/obrazki-bazy.mjs`).toBe(true)
    }
  })

  it('wszystko jest też po angielsku', () => {
    const slowa = en as Record<string, string>
    const teksty = WERSJE.flatMap(w => [w.nazwa, w.opis, ...w.nowosci.flatMap(n => [n.tytul, n.opis])])
    expect(teksty.filter(t => !slowa[t])).toEqual([])
  })

  it('każdy plik części trafił do swojej wersji', () => {
    for (const w of WERSJE) {
      const folder = `src/shared/nowosci/${w.id}`
      if (!existsSync(folder)) continue
      const index = readFileSync(`${folder}/index.ts`, 'utf8')
      for (const f of readdirSync(folder).filter(f => f !== 'index.ts')) expect(index, `${folder}/${f}`).toContain(`...${f.slice(0, -3)}`)
    }
  })
})

describe('kartki po wejściu do gry', () => {
  const powrot = {away: 9 * 3_600_000, czynsz: 640, pociagi: 0, reszta: 0, ludzie: 0, cele: 0, poziom: null, wiesci: []}
  const wchodzi = (nowosci: Me['nowosci'], level = 30): void => {
    uslugi.bilet = true
    ui.me = {x: 5, y: 7, level, riding: null, auto: null, statek: null, nowosci} as Me
    ui.powrot = powrot
  }
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.useRealTimers()
    vi.restoreAllMocks()
    uslugi.bilet = false
    ui.me = null
    ui.powrot = null
    openPanel(null)
  })

  it('najpierw nowa wersja, a powrót dopiero po niej i po panelu, który z niej otwarto', () => {
    vi.useFakeTimers()
    vi.stubGlobal('window', globalThis)
    wchodzi(SPRZED)
    expect(premiera.value).toBe(true)
    expect(poraNaPowrot.value).toBeNull()
    obejrzane([kartka(WERSJE[0]!)])
    openPanel({kind: 'nowosci'})
    expect(premiera.value).toBe(false)
    expect(poraNaPowrot.value).toBeNull()
    openPanel(null)
    expect(poraNaPowrot.value).toEqual(powrot)
  })

  it('o bilecie nie słyszy nikt na serwerze bez kasy ani nikt na początku gry', () => {
    const slyszy = (): boolean => swieze.value.some(n => n.oBilecie) || WERSJE.some(w => nowosciDlaMnie(w).some(n => n.oBilecie))
    wchodzi(SPRZED)
    expect(slyszy()).toBe(true)
    wchodzi(SPRZED, 14)
    expect(slyszy()).toBe(false)
    wchodzi(SPRZED)
    uslugi.bilet = false
    expect(slyszy()).toBe(false)
    expect(swieze.value.length).toBeGreaterThan(0)
  })

  it('kto zna już tę wersję, od razu widzi, co się działo', () => {
    wchodzi(naBiezaco())
    expect(premiera.value).toBe(false)
    expect(poraNaPowrot.value).toEqual(powrot)
  })

  it('„Pokaż” przy kursach otwiera własny pojazd, nawet daleki, a bez pojazdu listę', async () => {
    // Skróty ciągną za sobą wszystkie panele, a te bez przeglądarki się nie wczytają
    vi.doMock('../src/client/ui/skroty.ts', () => ({skroty: () => [], uzyj: () => undefined}))
    const {pokazNowosc} = await import('../src/client/ui/pokaz.ts')
    const kurs = wszystkie.find(n => n.id === 'kurs-tam-i-z-powrotem')!
    const act = vi.spyOn(actions, 'act')
    for (const [trains, panel] of [
      [[{id: 7}, {id: 9}], {kind: 'pociag', id: 7}],
      [[], {kind: 'pociagi'}]
    ] as const) {
      act.mockResolvedValue({ok: true, trains: trains as unknown as TrainSummary[]})
      wchodzi(SPRZED)
      openPanel({kind: 'nowosci'})
      pokazNowosc(kurs)!()
      expect(pokazywana.value).toBe(kurs)
      await vi.waitFor(() => expect(ui.panel).toEqual(panel))
    }
    pokazywana.value = null
  })

  it('„Prowadź” oddaje kamerę graczowi, a nie sklepowi z nieodkrytej okolicy', () => {
    vi.stubGlobal('window', globalThis)
    vi.useFakeTimers()
    const lookAt = vi.spyOn(actions, 'lookAt')
    wchodzi(naBiezaco())
    prowadz({id: 1, type: 'komis', x: 900, y: 900} as Parameters<typeof prowadz>[0])
    expect(lookAt).toHaveBeenCalledWith(5, 7, 0)
  })
})

describe('co już widziano', () => {
  const [nowa] = WERSJE
  const jej = nowa!.nowosci.map(n => n.id)

  it('nowa osoba nie dostaje żadnych nowości, a stara dostaje te z ostatniej wersji', () => {
    expect(czekaja(naBiezaco())).toEqual([])
    expect(czekaja(SPRZED).map(n => n.id)).toEqual(WERSJE.slice(0, -3).flatMap(w => w.nowosci.map(n => n.id)))
  })

  it('obejrzane znika, śmieci odpadają, a obejrzana wersja kurczy się do numeru', () => {
    const jedna = dopisz(SPRZED, [jej[0]!, 'nie-ma', kartka(nowa!)])
    expect(jedna.ids).toEqual(expect.arrayContaining([jej[0], kartka(nowa!)]))
    // Wersja z jedną nowością też się tu nie skurczy, bo starszych nikt jeszcze nie widział
    expect(jedna.ids).toHaveLength(2)
    const wszystko = dopisz(
      jedna,
      WERSJE.flatMap(w => w.nowosci.map(n => n.id))
    )
    expect(wszystko).toEqual({od: nowa!.id, ids: []})
    expect(nieznane(wszystko)).toEqual([])
  })

  it('dwie postacie razem widziały to, co każda z osobna', () => {
    expect(polacz(SPRZED, naBiezaco())).toEqual(naBiezaco())
    expect(polacz(dopisz(SPRZED, [jej[0]!]), dopisz(SPRZED, [jej.at(-1)!])).ids.length).toBe(new Set([jej[0], jej.at(-1)]).size)
  })

  it('serwer pamięta to przy postaci, a sieć nie wciśnie mu śmieci', () => {
    const store = new Store(':memory:')
    const g = new TestGame(store, 5)
    const p = g.join('ala')
    expect(g.game.meOf(p).nowosci).toEqual(naBiezaco())
    // Postać sprzed wersji 0.4 nie ma tego pola
    delete p.nowosci
    expect(g.game.meOf(p).nowosci).toEqual(SPRZED)
    for (const ids of [null, 7, 'x', [{}, 1, null], Array.from({length: 5000}, (_, i) => `n${i}`)])
      g.do(p, {t: 'obejrzane', ids: ids as unknown as string[]})
    expect(p.nowosci).toEqual(SPRZED)
    g.do(p, {t: 'obejrzane', ids: [jej[0]!]})
    g.world.save()
    expect(new TestGame(store, 5).join('ala').nowosci).toEqual(dopisz(SPRZED, [jej[0]!]))
  })
})
