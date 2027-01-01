import {readFileSync} from 'node:fs'
import {afterEach, describe, expect, it, vi} from 'vitest'
import {addressOf, PATHS} from '../src/shared/i18n/adresy.ts'
import {LANGUAGES} from '../src/shared/i18n/jezyki.ts'
import {adresWiki, dokad} from '../src/shared/wiki.ts'
import {Trasa} from '../src/client/wiki/trasa.ts'
import {openPanel, ui, useTool, wOknie} from '../src/client/state.ts'
import {OBJASNIENIA} from '../src/client/ui/objasnienia.ts'
import {pathOf} from '../src/strona/strona.ts'
import {allPages} from '../src/strona/strony/index.ts'

const TU = 'https://wykolejka.test/wiki/mijanki'

describe('dokąd prowadzi odnośnik w wiki otwartej w grze', () => {
  it('każda strona wiki i bazy zostaje w oknie, a gra tylko je zamyka', () => {
    const strony = [...allPages().values()].filter(p => p.component)
    const wSrodku = (id: string): boolean => /^(wiki|baza)(\/|$)/.test(id)
    expect(strony.filter(p => wSrodku(p.id)).length).toBeGreaterThan(100)
    for (const p of strony)
      for (const l of LANGUAGES) expect(dokad(pathOf(p, l.id), TU), `${p.id} ${l.id}`).toBe(wSrodku(p.id) ? 'tutaj' : 'karta')
    for (const l of LANGUAGES) expect(dokad(`${addressOf('gra', l.id)}?graj`, TU)).toBe('gra')
  })

  it('rozdział, wyniki szukania i ścieżka względna to nadal wiki', () => {
    for (const link of ['#ceny', '/wiki?q=most', 'przejazdy', '/en/wiki/trams#fares']) expect(dokad(link, TU), link).toBe('tutaj')
  })

  it('cudza strona i adres tylko podobny do wiki idą do nowej karty', () => {
    for (const link of ['https://github.com/', 'https://inna.test/wiki/mijanki', '/wikipedia', '/ranking', '/', 'mailto:kto@example.com'])
      expect(dokad(link, TU), link).toBe('karta')
  })
})

describe('strona zapamiętana po odświeżeniu gry', () => {
  it('wraca razem z szukaniem i rozdziałem', () => {
    for (const adres of ['/wiki', '/wiki/mijanki#ceny', '/wiki?q=most', '/en/items/trains']) expect(adresWiki(adres)).toBe(adres)
  })

  it('niczego innego ramka nie otworzy, choćby ktoś dopisał to do pamięci przeglądarki', () => {
    const zle = [null, undefined, '', 'mijanki', '/graj', '/en/play', '/', '//inna.test/wiki', '/\\inna.test/wiki', '/wiki/../graj']
    for (const adres of zle) expect(adresWiki(adres), String(adres)).toBeNull()
  })
})

describe('droga przez wiki', () => {
  it('na początku nie ma dokąd wracać', () => {
    const t = new Trasa()
    expect([t.tu, t.wstecz, t.dalej, t.krok(-1), t.krok(1)]).toEqual([null, false, false, null, null])
    t.popraw({przewin: 5})
    expect(t.tu).toBeNull()
    t.idz('/wiki')
    expect([t.wstecz, t.dalej]).toEqual([false, false])
  })

  it('wstecz i dalej oddają stronę tak, jak ją zostawiono', () => {
    const t = new Trasa()
    t.idz('/wiki')
    t.popraw({przewin: 640, pola: [{wartosc: 'most', wybrane: false}]})
    t.idz('/wiki/mosty')
    t.popraw({przewin: 90})
    expect(t.krok(-1)).toEqual({adres: '/wiki', przewin: 640, pola: [{wartosc: 'most', wybrane: false}]})
    expect(t.krok(-1)).toBeNull()
    expect(t.krok(1)).toEqual({adres: '/wiki/mosty', przewin: 90})
    expect(t.dalej).toBe(false)
  })

  it('nowa strona po cofnięciu ucina dalszą drogę, a sama zaczyna od góry', () => {
    const t = new Trasa()
    for (const adres of ['/wiki', '/wiki/mosty', '/wiki/promy']) t.idz(adres)
    t.krok(-1)
    t.krok(-1)
    expect(t.idz('/wiki/misje')).toEqual({adres: '/wiki/misje'})
    expect([t.wstecz, t.dalej]).toEqual([true, false])
    expect(t.krok(-1)?.adres).toBe('/wiki')
  })

  it('długie czytanie nie rośnie w nieskończoność', () => {
    const t = new Trasa()
    for (let i = 0; i < 500; i++) t.idz(`/wiki/${i}`)
    let kroki = 0
    while (t.krok(-1)) kroki++
    expect(kroki).toBeLessThan(100)
    expect(kroki).toBeGreaterThan(20)
  })
})

describe('wiki a reszta ekranu', () => {
  it('otwarta zajmuje ręce tak samo jak panel, który czeka pod nią', () => {
    openPanel(null)
    expect(wOknie()).toBe(false)
    openPanel({kind: 'cele'})
    ui.wiki = true
    expect(ui.panel).toEqual({kind: 'cele'})
    ui.wiki = false
    expect(wOknie()).toBe(true)
    openPanel(null)
    ui.wiki = true
    expect(wOknie()).toBe(true)
  })

  it('ustępuje panelowi i narzędziu, bo pod nią nikt by ich nie zobaczył, a zamykanie panelu jej nie rusza', () => {
    ui.wiki = true
    openPanel(null)
    expect(ui.wiki).toBe(true)
    openPanel({kind: 'mapa'})
    expect(ui.wiki).toBe(false)
    ui.wiki = true
    useTool({kind: 'dzialka'})
    expect(ui.wiki).toBe(false)
    useTool(null)
  })

  it('„Cały poradnik” prowadzi do strony, którą okno umie otworzyć', () => {
    for (const o of OBJASNIENIA)
      for (const l of LANGUAGES) expect(adresWiki(addressOf(o.wiki, l.id)), `${o.id} ${l.id}`).toBe(l.path + PATHS[o.wiki][l.id])
  })

  it('każdy „Graj” na stronach, które otwiera okno, jest oznaczony, żeby dało się go schować', () => {
    for (const plik of ['Poradnik', 'BazaRzecz', 'Zgubiony', 'Wiki', 'Baza', 'BazaDzial', 'BazaKarta', 'BazaLinki']) {
      const kod = readFileSync(`src/strona/${plik}.vue`, 'utf8')
      const linki = [...kod.matchAll(/<a [^>]*href\('gra'\)[^>]*>/g)]
      for (const {0: link, index} of linki) {
        const blok = kod.slice(0, index).lastIndexOf('data-graj')
        expect(link.includes('data-graj') || (blok > 0 && !kod.slice(blok, index).includes('</article>')), `${plik}: ${link}`).toBe(true)
      }
    }
  })
})

describe('pierwsze otwarcie po wejściu do gry', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.resetModules()
  })
  /** Osobny egzemplarz okna na każdy raz, bo w grze jest jedno i pamięta, że już się otworzyło */
  async function otworz(zapisane: () => string | null, adres?: string): Promise<string | null> {
    vi.resetModules()
    vi.doMock('../src/client/reklamy.ts', () => ({reklama: {trwa: false}}))
    vi.stubGlobal('localStorage', {getItem: zapisane})
    const {otworzWiki, wiki} = await import('../src/client/wiki/okno.ts')
    expect(wiki.start, 'przed otwarciem nic się nie wczytuje').toBeNull()
    otworzWiki(adres)
    return wiki.start
  }

  it('pokazuje stronę, na której skończono, a za pierwszym razem spis poradników', async () => {
    expect(await otworz(() => '/wiki/mijanki')).toBe('/wiki/mijanki')
    expect(await otworz(() => null)).toBe('/wiki')
  })

  it('śmieci w pamięci i przeglądarka bez pamięci też kończą się na spisie', async () => {
    expect(await otworz(() => 'https://inna.test/wiki')).toBe('/wiki')
    expect(
      await otworz(() => {
        throw new Error('pamięć jest wyłączona')
      })
    ).toBe('/wiki')
  })

  it('„Cały poradnik” ma pierwszeństwo przed tym, co było otwarte', async () => {
    expect(await otworz(() => '/wiki/mijanki', '/wiki/semafory')).toBe('/wiki/semafory')
  })
})
