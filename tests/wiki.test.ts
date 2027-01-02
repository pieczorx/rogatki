import {existsSync, globSync, readFileSync, statSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {BRIDGE_LIST} from '../src/shared/catalog/mosty.ts'
import {WIADUKT_LIST} from '../src/shared/catalog/wiadukty.ts'
import {VEHICLE_LIST} from '../src/shared/catalog/vehicles.ts'
import {statekType} from '../src/shared/catalog/statki.ts'
import {LANGUAGES} from '../src/shared/i18n/jezyki.ts'
import {money} from '../src/shared/i18n/tlumacz.ts'
import {SECTIONS} from '../src/strona/baza/dzialy.ts'
import {searchIndex, staticFiles} from '../src/strona/pliki.ts'
import {pathOf} from '../src/strona/strona.ts'
import {allPages} from '../src/strona/strony/index.ts'
import {fill} from '../src/strona/wiki/liczby.ts'
import {NUMBERS, PARAMS} from '../src/strona/wiki/stale.ts'
import {linksIn, toArticle} from '../src/strona/wiki/markdown.ts'
import {readSource} from '../src/strona/wiki/naglowek.ts'
import {collect, GUIDES, nextOf, relatedTo} from '../src/strona/wiki/poradniki.ts'
import {type Entry, match, prepare, search} from '../src/strona/wiki/szukanie.ts'

const LANGS = LANGUAGES.map(l => l.id)

const header = (over: Record<string, string> = {}): string =>
  `---\n${Object.entries({
    adres: 'signals',
    tytul: 'How signals work',
    nazwa: 'Signals',
    opis: 'A description that is long enough to be shown under the link in a search engine, but not longer.',
    grupa: 'kolej',
    kolejnosc: '6',
    obrazek: '/obrazy/wiki/semafory.webp',
    zmiana: '2026-12-28',
    ...over
  })
    .filter(([, value]) => value)
    .map(([key, value]) => `${key}: ${value}`)
    .join('\n')}\n---\n\nText.\n`

describe('nagłówek poradnika', () => {
  it('czyta poprawny plik', () => {
    const {header: h, body, errors} = readSource(header())
    expect(errors).toEqual([])
    expect(h).toMatchObject({adres: 'signals', grupa: 'kolej', kolejnosc: 6})
    expect(body).toBe('Text.')
  })

  it.each([
    [{adres: ''}, 'brak pola adres'],
    [{adres: 'Sygnały'}, 'adres tylko'],
    [{tytul: 'x'.repeat(61)}, '61 znaków'],
    [{opis: 'Za krótki.'}, 'od 70 do 160'],
    [{grupa: 'inne'}, 'nie ma grupy inne'],
    [{obrazek: '/x.png'}, 'WebP'],
    [{zmiana: 'wczoraj'}, 'RRRR-MM-DD'],
    [{autor: 'ktoś'}, 'nieznane pole autor']
  ])('zgłasza błąd: %o', (over, message) => {
    expect(readSource(header(over as Record<string, string>)).errors.join('\n')).toContain(message)
  })

  it('zatrzymuje budowanie, gdy brakuje języka albo adres się powtarza', () => {
    expect(() => collect({'a/a/en.md': header()})).toThrow('a: brakuje pl.md')
    const both = (id: string): Record<string, string> => ({[`x/${id}/en.md`]: header(), [`x/${id}/pl.md`]: header()})
    expect(() => collect({...both('a'), ...both('b')})).toThrow('ten sam adres')
    expect(collect(both('a'))).toHaveLength(1)
  })
})

describe('liczby w poradnikach', () => {
  it('bierze je z gry, w języku strony', () => {
    const text = '{nazwa:statki/titanik} kosztuje {cena:statki/titanik}, a kawa w mróz to {skutek:mroz/kawa}.'
    const price = statekType('titanik').price
    expect(fill(text, 'pl').text).toBe(`Titanik kosztuje ${money('pl', price)}, a kawa w mróz to +35%.`)
    expect(fill(text, 'en').text).toContain(`Titanick kosztuje ${money('en', price)}`)
  })

  it('zgłasza liczbę, której gra nie zna', () => {
    expect(fill('{cena:statki/lotnia} i {bez-sensu}', 'pl').errors).toHaveLength(2)
    expect(fill('{bilet-za:daleko}, {nagroda:lenistwo} i {na-pasku:lopata}', 'pl').errors).toHaveLength(3)
    expect(() => collect({'a/a/pl.md': header({tytul: '{bez-sensu}'})})).toThrow('nie ma liczby {bez-sensu}')
  })

  it('nie trzyma stałych, których nikt nie wstawia', () => {
    const all = globSync('src/strona/tresc/wiki/*/*.md')
      .map(path => readFileSync(path, 'utf8'))
      .join('\n')
    expect(Object.keys(NUMBERS).filter(key => !all.includes(`{${key}}`))).toEqual([])
    expect(Object.keys(PARAMS).filter(key => !all.includes(`{${key}:`))).toEqual([])
  })

  // Te liczby siedzą w środku serwera i nie da się ich wstawić klamrą. Gdy test padnie, popraw liczbę i poradnik.
  it.each([
    ['przejazdy', 'sim/crossings.ts', 'D: 0.2, C: 0.13, B: 0.1, A: 0.035, W: 0'],
    ['przejazdy', 'sim/crossings.ts', 'const REPAIR = 60'],
    ['przejazdy', 'sim/crossings.ts', '1 + 0.15 * payLevel(owner?.level ?? 1)'],
    ['przejazdy', 'sim/crossings.ts', 'const STUN_MS = 6000'],
    ['przejazdy', 'sim/crossings.ts', 'const WAKE_MS = 25_000'],
    ['przejazdy', 'sim/crossings.ts', 'c.sign ? 0.55 : 1'],
    ['przejazdy', 'sim/crossings.ts', "g.experience(who, 6, 'przygody')"],
    ['przejazdy, poziomy-i-cele', 'do/kategorie.ts', "g.experience(p, 15, 'budowa')"],
    ['poziomy-i-cele', 'do/build.ts', "g.experience(p, check.added * 0.3, 'budowa')"],
    ['poziomy-i-cele', 'do/przystanki.ts', "g.experience(p, 5, 'budowa')"],
    ['poziomy-i-cele', 'do/przystanki.ts', "g.experience(p, kind.ranga * 10, 'budowa')"],
    ['poziomy-i-cele', 'game.ts', 'p.goal * GOAL_XP'],
    ['poziomy-i-cele', 'sim/ziemia.ts', 'paid / 25'],
    ['semafory', 'do/semafory.ts', "g.experience(p, 3, 'budowa')"],
    ['mijanki', 'sim/semafory.ts', 'const PATIENCE_MS = 5000'],
    ['kraksy', 'sim/kraksy.ts', 'const OFFENCES = 3'],
    ['kraksy', 'sim/kraksy.ts', 'const OFFENCE_MS = 10 * 60_000'],
    ['kraksy', 'sim/kraksy.ts', 'const BAN_MS = 15 * 60_000'],
    ['kraksy', 'sim/kraksy.ts', 'const CAREFUL_MS = 4 * 60_000'],
    ['kraksy', 'sim/trains.ts', 'const CAREFUL = 6'],
    ['mosty', 'do/mosty.ts', "g.experience(p, 5 + n * 2, 'budowa')"],
    ['turysci-i-bilety', 'sim/turysci.ts', 'const STROLL = 14'],
    ['turysci-i-bilety', 'sim/turysci.ts', 'const NATURE = 18'],
    ['policja', 'sim/policja.ts', 'const HIDDEN = 11'],
    ['policja', 'sim/policja.ts', 'const HIDDEN_MOST = 22'],
    ['policja', 'sim/policja.ts', 'const LONGEST = 180'],
    ['budowanie', 'sim/ziemia.ts', 'const LONELY = 0.3'],
    ['cuda-swiata', 'sim/ziemia.ts', 'const STRAY = 0.15'],
    ['auta', 'sim/auta.ts', '80 + Math.round((autoType(a.type).price ?? 0) * 0.01)'],
    ['auta', 'sim/auta.ts', 'const STREET_MS = 8 * 60_000'],
    ['kradzieze', 'do/auta.ts', "g.ready(p, 'wytrych', 3 * 60_000)"],
    ['kradzieze', 'sim/policja.ts', 'const RUNNING = 20'],
    ['kradzieze', 'sim/policja.ts', "g.experience(p, 60, 'przygody')"],
    ['kradzieze', 'sim/policja.ts', 'Math.min(Math.round(amount / 2), 100 + Math.round((autoType(a.type).price ?? 0) * 0.05))'],
    ['potracenia', 'do/rzeczy.ts', 'return Math.round(bill / 2)'],
    ['telefon-i-kurier', 'do/sklepy.ts', 'const KNOWN_SHOPS = 40'],
    [
      'sterowanie',
      '../client/ui/Zabawa.vue',
      "KeyJ: {kind: 'zlecenia'},\n  KeyK: {kind: 'kalendarz'},\n  KeyL: {kind: 'album'},\n  KeyH: {kind: 'garaz'}"
    ],
    ['postac-i-stroje', '../shared/skutki.ts', '1 - 0.2 * marznie'],
    ['postac-i-stroje', '../client/ui/moda.ts', 'const ILE_STROJOW = 12'],
    ['psikusy', 'do/fun.ts', 'const HITS_A_MINUTE = 3'],
    ['psikusy', '../shared/szambo.ts', 'const SZAMBO_CENA = 350'],
    ['psikusy', '../shared/szambo.ts', 'const SZAMBO_MS = 4 * 60_000'],
    ['psikusy', '../shared/szambo.ts', 'const SZAMBO_NAJDLUZEJ = 20 * 60_000'],
    ['psikusy', 'do/fun.ts', 'nearest(g, p, p.x, p.y, 12)'],
    ['psikusy', 'do/wejscie.ts', 'needNear(p, x, y, REACH + 4)'],
    ['psikusy', 'sim/crossings.ts', "kind: 'krowa', variant: Math.floor(g.random() * 1000), nerve: 3, until: g.time + WAKE_MS"],
    ['psikusy', 'sim/crossings.ts', 'STUN_MS * (shield ? 0.4 : 1)'],
    ['sterowanie', '../client/ui/guzikiPada.ts', "krzyzyk: 'A',\n  kolko: 'B'"],
    ['wedkowanie', 'do/fishing.ts', 'const PATIENCE = 4'],
    ['wedkowanie', 'do/fishing.ts', '(2500 + g.random() * 5500) * c.wait'],
    ['wedkowanie', '../shared/fish.ts', 'p.slack > 1400'],
    ['wedkowanie', '../shared/fish.ts', 'hour >= 21.5 || hour < 4.5'],
    ['album', '../shared/album.ts', "add('wbiegu', t.v > 4.5)\n    add('dlugi', t.cars.length >= 5)"],
    ['album', '../shared/album.ts', "add('dworzec', s.station >= 3)"],
    ['krainy', '../shared/worldgen.ts', 'const SIGHT_CELL = 250'],
    ['krainy', '../shared/worldgen.ts', 'const HOME = 160'],
    ['pory-roku-i-wydarzenia', '../shared/seasons.ts', 'hour > 11.5 && hour < 15.5'],
    ['pory-roku-i-wydarzenia', 'sim/events.ts', 'g.earn(helper, 200, '],
    ['misje', 'sim/misje.ts', 'const PROPOZYCJE = 3'],
    ['miasta-i-burmistrz', '../shared/miasta.ts', 'const LEAD_MS = DAY'],
    ['miasta-i-burmistrz', '../shared/miasta.ts', 'const FOUNDER_MS = 7 * DAY'],
    ['miasta-i-burmistrz', '../shared/miasta.ts', 'const OFFICE_MS = 3 * DAY'],
    ['policja', 'sim/policja.ts', 'const HELD = 4'],
    ['policja', 'sim/policja.ts', 'const RUNNING = 20\nconst MOST_CARS = 4'],
    ['policja', 'sim/policja.ts', 'const POD_PRAD = 4'],
    ['policja, jak-zbierac-punkty', 'sim/policja.ts', "g.experience(p, 60, 'przygody')"],
    ['jak-zbierac-punkty', '../shared/balance.ts', 'XP_PER_PASSENGER = 1\n'],
    ['jak-zbierac-punkty', 'sim/ladunki.ts', "g.experience(owner, delivered, 'towary')"],
    ['jak-zbierac-punkty', 'sim/budowy.ts', '10 + Math.max(0, wartoscOf(type) - (from ? wartoscOf(from) : 0)) / 150'],
    ['jak-zbierac-punkty', 'do/ziemia.ts', "g.experience(p, 5 + quote.cost / 150, 'ziemia')"],
    ['jak-zbierac-punkty', 'do/orders.ts', "g.experience(p, 12 + Math.round(reward / 60), 'misje')"],
    ['jak-zbierac-punkty', 'do/rail.ts', "g.experience(p, (v.price ? 10 : 2) * ile, 'tabor')"],
    ['jak-zbierac-punkty', 'do/album.ts', "g.experience(p, 40, 'przygody')"],
    ['jak-zbierac-punkty', 'do/fishing.ts', "g.experience(p, junk ? 2 : 4 + Math.round(fight * 10), 'przygody')"],
    ['jak-zbierac-punkty', 'sim/ziemia.ts', "g.experience(p, (czynsz / 25) * (schooling(g, p, usualIncome) - 1), 'czynsz')"]
  ])('%s: %s ma dalej „%s”', (_, file, code) => expect(readFileSync(`src/server/${file}`, 'utf8')).toContain(code))
})

/** Wszystkie poradniki z planu wiki */
const PLANNED = (
  'pierwsze-kroki sterowanie jak-zarobic jak-zbierac-punkty poziomy-i-cele pierwszy-tor stacje pociagi-i-wagony maszynisci przejazdy semafory mijanki kraksy ' +
  'tramwaje mosty tunele-i-trakcja turysci-i-bilety dzialki budowanie miasta-i-burmistrz czynsz cuda-swiata drogi auta tankowanie policja ' +
  'kradzieze sklepy telefon-i-kurier handel-miedzy-krainami postac-i-stroje znajomi-i-czat psikusy wedkowanie album krainy ' +
  'pory-roku-i-wydarzenia potracenia przeniesienie-postaci slowniczek ' +
  'cele-bez-konca statki porty misje pogoda swiatlo tabliczki kompas wezly konto gory wiadukty autobusy surowce transport'
).split(' ')

describe('poradniki', () => {
  const ids = new Set(allPages().map(p => p.id))

  it.each(GUIDES.flatMap(g => LANGS.map(lang => [g.id, lang, g] as const)))('%s (%s) ma dość treści i nagłówków', (_, lang, g) => {
    const {html, sections} = toArticle(g.body[lang], () => '/x')
    const words = html
      .replace(/<[^>]+>/g, ' ')
      .split(/\s+/)
      .filter(w => /[\p{L}\p{N}]/u.test(w)).length
    expect(words).toBeGreaterThanOrEqual(300)
    expect(words).toBeLessThanOrEqual(900)
    expect(sections.length).toBeGreaterThanOrEqual(2)
    expect(new Set(sections.map(s => s.id)).size).toBe(sections.length)
  })

  it('odnośniki prowadzą do poradników i rzeczy, które są w grze', () => {
    // Czy strona pod tym numerem naprawdę powstała, sprawdza budowanie
    const things = [
      ...VEHICLE_LIST.flatMap(v => ['pociagi', 'tramwaje', 'autobusy', 'trolejbusy', 'ciezarowki'].map(dzial => `baza/${dzial}/${v.id}`)),
      ...BRIDGE_LIST.map(b => `baza/mosty/${b.id}`),
      ...WIADUKT_LIST.map(w => `baza/wiadukty/${w.id}`)
    ]
    const known = new Set([...ids, ...things, ...PLANNED.map(id => `wiki/${id}`)])
    const lost = GUIDES.flatMap(g =>
      LANGS.flatMap(lang =>
        linksIn(g.body[lang])
          .filter(id => /^(wiki|baza\/(pociagi|tramwaje|autobusy|trolejbusy|ciezarowki|mosty|wiadukty))\//.test(id) && !known.has(id))
          .map(id => `${g.id}/${lang}: ${id}`)
      )
    )
    expect(lost).toEqual([])
  })

  it('obie wersje poradnika odsyłają w te same miejsca', () => {
    // Słowniczek w każdym języku tłumaczy co innego: po polsku słowa kolejowe, po angielsku polskie
    for (const g of GUIDES.filter(o => o.id !== 'slowniczek')) {
      const [first, ...rest] = LANGS.map(lang => [...new Set(linksIn(g.body[lang]))].sort())
      for (const other of rest) expect(other, g.id).toEqual(first)
    }
  })

  it('obrazki są i są lekkie', () => {
    for (const g of GUIDES) {
      const file = `public${g.image}`
      expect(existsSync(file), file).toBe(true)
      expect(statSync(file).size, file).toBeLessThanOrEqual(90 * 1024)
    }
  })

  it('proponuje inne poradniki, a nie ten sam', () => {
    for (const g of GUIDES) {
      const related = relatedTo(g, 'pl')
      expect(related).toHaveLength(3)
      expect(new Set([g, nextOf(g), ...related]).size).toBe(5)
    }
  })
})

describe('wyszukiwarka', () => {
  const page = (title: string, url: string, text = '', words = ''): Entry => ({title, url, text, section: 'Wiki', words})
  const index = prepare([
    page('Semafory', '/wiki/semafory', 'Gdzie stawiać i czemu czerwone.'),
    page('Mijanki', '/wiki/mijanki', 'Dwa pociągi na jednym torze, cztery semafory.'),
    page('Żółta Strzała', '/baza/pociagi/zolta', 'Szybki pociąg.', 'EN57'),
    page('Łódzki tramwaj', '/baza/tramwaje/lodz', 'Tramwaj z Łodzi.'),
    page('Mosty', '/wiki/mosty', 'Który most utrzyma pociąg.')
  ])
  const first = (query: string): string | undefined => search(index, query)[0]?.title

  it.each([
    ['semafory', 'Semafory'],
    ['zolta strzala', 'Żółta Strzała'],
    ['ŁÓDZKI', 'Łódzki tramwaj'],
    ['mijankę', 'Mijanki'],
    ['mijanek', 'Mijanki'],
    ['semfaor', 'Semafory'],
    ['semafr', 'Semafory'],
    ['en57', 'Żółta Strzała'],
    ['jak postawić most', 'Mosty'],
    ['mos', 'Mosty']
  ])('%s → %s', (query, title) => expect(first(query)).toBe(title))

  it('nie zgaduje na siłę', () => {
    expect(search(index, 'hipopotam')).toEqual([])
    expect(search(index, '   ')).toEqual([])
    expect(match('tor', 'kot')).toBe(0)
  })

  it('stawia poradnik przed pojedynczą rzeczą', () => {
    const both = prepare([page('Tramwaj Bis', '/baza/tramwaje/bis'), page('Tramwaje', '/wiki/tramwaje')])
    expect(search(both, 'tramwaj')[0]!.title).toBe('Tramwaje')
  })

  it('ma w spisie każdą stronę, której nie ukryto, i każdą rzecz, która ma tylko kartę', () => {
    const pages = allPages()
    const shown = pages.filter(p => !p.hidden)
    const cards = SECTIONS.filter(s => !s.pages).flatMap(s => s.items.map(i => ({page: `baza/${s.id}`, card: i.id})))
    expect(cards.length).toBeGreaterThan(1000)
    for (const lang of LANGS) {
      const urls = searchIndex(pages, lang).map(e => e.url)
      const paths = new Map(shown.map(p => [p.id, pathOf(p, lang)]))
      expect(new Set(urls).size).toBe(urls.length)
      expect(urls.toSorted()).toEqual([...paths.values(), ...cards.map(c => `${paths.get(c.page)}#${c.card}`)].toSorted())
    }
    expect(
      staticFiles()
        .map(f => f.path)
        .filter(path => path.startsWith('/szukaj/'))
    ).toEqual(LANGS.map(l => `/szukaj/${l}.json`))
  })

  it('na prawdziwym spisie znajduje poradniki w obu językach', () => {
    const ask = (lang: 'en' | 'pl', query: string): string | undefined => search(prepare(searchIndex(allPages(), lang)), query)[0]?.url
    expect(ask('pl', 'jak zarobić')).toBe('/wiki/jak-zarobic')
    expect(ask('pl', 'maszynista')).toBe('/wiki/maszynisci')
    expect(ask('en', 'how to make money')).toBe('/en/wiki/how-to-make-money')
    expect(ask('en', 'passing loop')).toBe('/en/wiki/passing-loops')
  })

  it.each([
    ['pl', 'burger w złocie', '/przedmioty/rzeczy-ze-sklepow#zloty-burger'],
    ['pl', 'złoty burger', '/przedmioty/rzeczy-ze-sklepow#zloty-burger'],
    ['en', 'gold burger', '/en/items/gear#zloty-burger'],
    ['pl', 'czapka dróżnika', '/przedmioty/stroje#'],
    ['pl', 'węgiel', '/przedmioty/towary#wegiel'],
    ['pl', 'lis polarny', '/przedmioty/zwierzeta#'],
    ['pl', 'karp', '/przedmioty/ryby#karp'],
    ['pl', 'borowik', '/przedmioty/znaleziska#borowik']
  ] as const)('znajduje kartę rzeczy bez własnej strony: %s %s', (lang, query, url) => {
    const [first] = search(prepare(searchIndex(allPages(), lang)), query)
    expect(first!.url.startsWith(url), first!.url).toBe(true)
    expect(existsSync(`public${first!.image}`), first!.image).toBe(true)
  })
})
