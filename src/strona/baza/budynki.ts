import {OD_BRZEGU} from '../../shared/brzeg.ts'
import {czasBudowy} from '../../shared/budowy.ts'
import {BUILDING_LIST, type BuildingGroup, type BuildingType, type Shelf} from '../../shared/catalog/buildings.ts'
import {CUDA} from '../../shared/catalog/budynki/cuda.ts'
import {PIRS, STOPS} from '../../shared/catalog/przystanki.ts'
import {SHELVES} from '../../shared/catalog/rzeczy.ts'
import {type Goods, GOODS} from '../../shared/catalog/types.ts'
import {brandOf, type Garment, GARMENTS} from '../../shared/catalog/ubrania.ts'
import {customersOf, fullIncome, paybackMinutes, tradeOf} from '../../shared/czynsz.ts'
import {TRADERS} from '../../shared/handel.ts'
import {carsAt, FUELS} from '../../shared/jazda.ts'
import {czasDo, ladowarka, trwa} from '../../shared/ladowanie.ts'
import {maZbiornik} from '../../shared/paliwo.ts'
import {effectText} from '../../shared/skutki-budynkow.ts'
import type {Texts} from '../typy.ts'
import {itemRef} from './drobne.ts'
import type {MeasureId} from './miary.ts'
import type {Say} from './slowa.ts'
import type {Fact, Group, Item, Ref, Section, SectionId} from './typy.ts'

const FLATS: readonly BuildingGroup[] = ['dom', 'wiezowiec']
export const sectionOfBuilding = (b: BuildingType): SectionId => (FLATS.includes(b.group) ? 'domy' : b.group === 'cud' ? 'cuda' : 'sklepy')
const refTo = (b: BuildingType): Ref => `${sectionOfBuilding(b)}/${b.id}`

const byId = new Map(BUILDING_LIST.map(b => [b.id, b]))
/** Z czego da się przebudować na ten budynek */
const FROM = new Map<string, BuildingType[]>()
for (const b of BUILDING_LIST) for (const to of b.into ?? []) FROM.set(to, [...(FROM.get(to) ?? []), b])

const POLISH = new Set(
  'zygmunt kopiec zuraw manufaktura swiebodzin spodek mariacki giewont wafel krzyzowkowy basennarodowy pekin'.split(' ')
)
const EUROPE = new Set(CUDA.map(b => b.id))

const SHELF: Record<Shelf, Group> = {
  handel: {id: 'handel', name: {en: 'Trade', pl: 'Handel'}},
  urzedy: {id: 'urzedy', name: {en: 'Offices', pl: 'Urzędy'}},
  kultura: {id: 'kultura', name: {en: 'Culture and faith', pl: 'Kultura i wiara'}},
  sport: {id: 'sport', name: {en: 'Sport', pl: 'Sport'}},
  rozrywka: {id: 'rozrywka', name: {en: 'Fun', pl: 'Rozrywka'}},
  technika: {id: 'technika', name: {en: 'Machinery', pl: 'Technika'}},
  nauka: {id: 'nauka', name: {en: 'Education', pl: 'Nauka'}},
  zdrowie: {id: 'zdrowie', name: {en: 'Health', pl: 'Zdrowie'}},
  moda: {id: 'moda', name: {en: 'Fashion', pl: 'Moda'}},
  motoryzacja: {id: 'motoryzacja', name: {en: 'Motoring', pl: 'Motoryzacja'}},
  port: {id: 'port', name: {en: 'Harbour', pl: 'Port'}}
}

function groupOf(b: BuildingType): string {
  switch (b.group) {
    case 'dom':
      return b.level < 3 ? 'chaty' : b.housing! < 20 ? 'domki' : 'bloki'
    case 'cud':
      return POLISH.has(b.id) ? 'polska' : EUROPE.has(b.id) ? 'europa' : 'swiat'
    case 'uslugi':
      return b.shelf ?? 'handel'
    case 'wydobycie':
      return 'fabryka'
    default:
      return b.group
  }
}

const KINDS: Record<string, Texts> = {
  chaty: {en: 'hut', pl: 'chata'},
  domki: {en: 'house', pl: 'domek'},
  bloki: {en: 'block of flats', pl: 'kamienica albo blok'},
  wiezowiec: {en: 'tower block', pl: 'wieżowiec'},
  polska: {en: 'landmark from Poland', pl: 'cud z Polski'},
  europa: {en: 'landmark from Europe', pl: 'cud z Europy'},
  swiat: {en: 'landmark from far away', pl: 'cud ze świata'},
  handel: {en: 'local business', pl: 'punkt handlowy'},
  urzedy: {en: 'public service', pl: 'instytucja'},
  kultura: {en: 'culture and faith', pl: 'kultura i wiara'},
  sport: {en: 'sport', pl: 'sport'},
  rozrywka: {en: 'fun for the locals', pl: 'rozrywka dla mieszkańców'},
  technika: {en: 'machinery', pl: 'zaplecze techniczne'},
  nauka: {en: 'education', pl: 'nauka'},
  zdrowie: {en: 'health', pl: 'zdrowie'},
  moda: {en: 'fashion', pl: 'moda'},
  motoryzacja: {en: 'motoring', pl: 'motoryzacja'},
  port: {en: 'harbour', pl: 'port'},
  sklep: {en: 'shop', pl: 'sklep'},
  paliwo: {en: 'part of a filling station', pl: 'część stacji paliw'},
  kurort: {en: 'holiday resort', pl: 'kurort'},
  fabryka: {en: 'industry', pl: 'przemysł'},
  magazyn: {en: 'warehouse', pl: 'magazyn'}
}

const amounts = (say: Say, all: Partial<Record<Goods, number>>): string =>
  (Object.entries(all) as [Goods, number][]).map(([id, n]) => `${say.number(n)} × ${say.low(GOODS[id].name)}`).join(', ')

const MATERIALS = {
  en: 'Bring the materials to your depot or warehouses, because you build only with your own',
  pl: 'Zwieź materiały do składu albo magazynów, bo buduje się tylko ze swoich'
}

/** Ile trwa ładowanie i ile kosztuje zostawienie auta na potem */
function ladowanie(id: string, say: Say): Fact[] {
  const l = ladowarka(id)
  const free = say.game(trwa(l.zapas * 60_000))
  return [
    {name: say({en: '10 to 80%', pl: 'Od 10 do 80%'}), value: say.game(trwa(l.do80 * 60_000))},
    {name: say({en: 'Empty to full', pl: 'Od zera do pełna'}), value: say.game(trwa(czasDo(l, 0)))},
    {name: say({en: 'Free parking once charged', pl: 'Po naładowaniu za darmo'}), value: free},
    {
      name: say({en: 'Then per minute', pl: 'Potem za minutę'}),
      value: say({en: '{a:zl}, {b:zl} at most', pl: '{a:zl}, najwyżej {b:zl}'}, {a: l.stawka, b: l.limit})
    }
  ]
}

/** Sama robota, gdy materiały są pod ręką */
function robota(price: number): string {
  const s = czasBudowy(price, []) / 1000
  return [s >= 60 && `${Math.floor(s / 60)} min`, s % 60 && `${s % 60} s`].filter(Boolean).join(' ')
}

/** Towar po mieście: komu to się opłaci */
function trade(b: BuildingType, say: Say): Fact[] {
  const customers = Math.round(customersOf(b))
  switch (tradeOf(b)) {
    case 'mieszkania':
      return [{name: say({en: 'Earns from', pl: 'Żyje z'}), value: say({en: 'rent', pl: 'czynszu'})}]
    case 'turysci':
      return [{name: say({en: 'Earns from', pl: 'Żyje z'}), value: say({en: 'tourists', pl: 'turystów'})}]
    case 'uslugi':
      return [
        {name: say({en: 'Earns from', pl: 'Żyje z'}), value: say({en: 'customers', pl: 'klientów'})},
        {
          name: say({en: 'Busy all day in a town of', pl: 'Pełny ruch w mieście, które ma'}),
          value: say({en: '{n} {n|resident|residents}', pl: '{n} {n|mieszkańca|mieszkańców|mieszkańców}'}, {n: customers})
        }
      ]
    case 'wiatr':
      return [{name: say({en: 'Earns from', pl: 'Żyje z'}), value: say({en: 'the wind', pl: 'wiatru'})}]
    default:
      return []
  }
}

const WATER = {en: 'Has to stand by a lake or the sea', pl: 'Musi stać nad jeziorem albo morzem'}
const RIVER = {en: 'Has to stand by the water, and a river counts', pl: 'Musi stać nad wodą, rzeka też się liczy'}
const AFLOAT = {en: 'Stands in the water and starts at the shore', pl: 'Stoi na wodzie i zaczyna się od brzegu'}
const AT_SEA = {en: 'Stands on stilts out on the open sea', pl: 'Stoi na palach na otwartym morzu'}
const JETTY = {en: 'Comes with a jetty of its own', pl: 'Przychodzi z własnym pirsem'}

function rack(clothes: readonly Garment[], say: Say): Fact {
  const prices = clothes.map(g => g.price)
  const brands = new Set(clothes.flatMap(g => brandOf(g)?.id ?? [])).size
  return {
    name: say({en: 'On the hangers', pl: 'Na wieszakach'}),
    value: say(
      {
        en: '{n} {n|garment|garments} by {m} {m|brand|brands}, {od} to {do}',
        pl: '{n} {n|ubranie|ubrania|ubrań}, {m} {m|marka|marki|marek}, od {od} do {do}'
      },
      {n: clothes.length, m: brands, od: say.zl(Math.min(...prices)), do: say.zl(Math.max(...prices))}
    )
  }
}

const PIRS_CENA = STOPS.get(PIRS)!.price
/** Po tych towarach poznaje się budynki z poradnika o paliwie */
const NA_PALIWO: readonly Goods[] = ['ropa', 'paliwo']

function building(b: BuildingType): Item {
  // W grze cena na kaflu też jest już z pirsem
  const pirs = b.pirs ? PIRS_CENA : 0
  const income = fullIncome(b)
  const group = groupOf(b)
  // Ubrania z metkami liczymy na sztuki, bo na stronie sklepu nikt nie przeczyta dwustu nazw
  const shelf = SHELVES[b.id] ?? []
  const clothes = shelf.flatMap(id => GARMENTS.get(id) ?? [])
  const sells: Ref[] = shelf.filter(id => !GARMENTS.has(id)).map(itemRef)
  const cars = carsAt(b.id)
  return {
    id: b.id,
    name: b.name,
    group,
    joke: b.joke,
    ...(b.real && {real: b.real}),
    measures: {
      ...(b.price !== null && {cena: b.price + pirs}),
      poziom: b.level,
      ...(income && {czynsz: Math.round(income * 10) / 10, zwrot: paybackMinutes(b)}),
      ...(b.housing && {lokatorzy: b.housing}),
      ...(b.visitors && {goscie: b.visitors}),
      ...(b.mood && {okolica: Math.round(b.mood * 100)}),
      ...(b.jobs && {etaty: b.jobs}),
      rozmiar: b.size
    },
    kind: say => say(KINDS[group]!),
    facts: say => [
      ...trade(b, say),
      ...(b.price !== null ? [{name: say({en: 'Building it takes', pl: 'Buduje się'}), value: robota(b.price)}] : []),
      ...(b.effect ? [{name: say({en: 'For the neighbourhood', pl: 'Dla okolicy'}), value: say.game(effectText(b.effect))}] : []),
      ...(b.fuel ? [{name: say({en: 'Pumps', pl: 'Leje'}), value: say.low(FUELS[b.fuel].name)}] : []),
      ...(b.fuel === 'prad'
        ? ladowanie(b.id, say)
        : b.fast
          ? [{name: say({en: 'Fills up', pl: 'Leje szybciej'}), value: say({en: '{n}× faster', pl: '{n}×'}, {n: b.fast})}]
          : []),
      ...(maZbiornik(b)
        ? [{name: say({en: 'Tank holds', pl: 'Mieści w zbiorniku'}), value: say({en: '{n} units', pl: '{n} sztuk'}, {n: b.zbiornik!})}]
        : []),
      ...(b.swiatlo
        ? [
            {
              name: say({en: 'Weather does not slow ships', pl: 'Pogoda nie spowalnia statków'}),
              value: say({en: 'up to {n} tiles away', pl: 'do {n} pól stąd'}, {n: b.swiatlo})
            }
          ]
        : []),
      ...(b.needs
        ? [
            {
              name: b.premia
                ? say({en: 'Earns {n}% more with', pl: 'Zarabia o {n}% więcej, gdy ma'}, {n: b.premia * 100})
                : say({en: 'Needs delivered', pl: 'Trzeba dowieźć'}),
              refs: b.needs.map(g => `towary/${g}` as const)
            }
          ]
        : []),
      ...(b.makes
        ? [
            {
              name: b.rate ? say({en: 'Makes {n} a minute', pl: 'Robi {n} na minutę'}, {n: b.rate}) : say({en: 'Makes', pl: 'Robi'}),
              refs: [`towary/${b.makes}` as const]
            }
          ]
        : []),
      ...(TRADERS[b.id]
        ? [
            {
              name: say({en: 'Region goods', pl: 'Towar krainy'}),
              value: say({en: 'up to {n} on the counter', pl: 'do {n} sztuk na ladzie'}, {n: TRADERS[b.id]!.shelf})
            }
          ]
        : []),
      ...(cars.length ? [{name: say({en: 'Cars on the lot', pl: 'Auta na placu'}), refs: cars.map(a => `auta/${a.id}` as const)}] : []),
      ...(clothes.length ? [rack(clothes, say)] : []),
      ...(sells.length ? [{name: say({en: 'On the shelves', pl: 'Na półkach'}), refs: sells}] : []),
      ...(b.into?.length
        ? [
            {
              name: say({en: 'Can be rebuilt into', pl: 'Można przebudować na'}),
              refs: b.into.flatMap(id => (byId.has(id) ? [refTo(byId.get(id)!)] : []))
            }
          ]
        : [])
    ],
    marks: say => [
      ...(b.plan && !b.naMorzu
        ? [{text: say({en: 'Track and road fit underneath', pl: 'Pod spodem przejdzie tor i droga'}), ok: true}]
        : []),
      ...(b.nearWater ? [{text: say(b.river ? RIVER : WATER), ok: true}] : []),
      ...(b.onWater ? [{text: say(AFLOAT), ok: true}] : []),
      ...(b.naMorzu ? [{text: say(AT_SEA), ok: true}] : []),
      ...(b.pirs ? [{text: say(JETTY), ok: true}] : []),
      ...(b.deposit ? [{text: say({en: 'Stands on a deposit', pl: 'Stoi na złożu'}), ok: true}] : []),
      ...(b.mood ? [{text: say({en: 'Neighbours pay more rent', pl: 'Sąsiedzi płacą wyższy czynsz'}), ok: true}] : []),
      ...(b.materials ? [{text: say({en: 'Needs materials', pl: 'Wymaga materiałów'}), ok: true}] : [])
    ],
    how: say => {
      const from = FROM.get(b.id) ?? []
      return [
        ...(b.level > 1 ? [{name: say({en: 'Reach level {n}.', pl: 'Dojdź do poziomu {n}.'}, {n: b.level})}] : []),
        ...(b.nearWater
          ? [
              {
                name: say(
                  b.river
                    ? {en: 'Find a spot by any water, a river will do.', pl: 'Znajdź miejsce nad wodą, może być rzeka.'}
                    : {
                        en: 'Find a spot by a lake or the sea. A river is not enough.',
                        pl: 'Znajdź miejsce nad jeziorem albo morzem. Rzeka nie wystarczy.'
                      }
                )
              }
            ]
          : []),
        ...(b.onWater
          ? [{name: say({en: 'Put it on the water with its front touching the shore.', pl: 'Postaw na wodzie, frontem do brzegu.'})}]
          : []),
        ...(b.naMorzu
          ? [
              {
                name: say(
                  {
                    en: 'Sail out to the open sea, at least {n} tiles from the shore.',
                    pl: 'Wypłyń na otwarte morze, przynajmniej {n} pola od brzegu.'
                  },
                  {n: OD_BRZEGU}
                )
              }
            ]
          : []),
        ...(b.deposit
          ? [
              {
                name: say({en: 'Find a deposit and put it exactly there:', pl: 'Znajdź złoże i postaw dokładnie na nim:'}),
                refs: [`towary/${b.deposit}` as const]
              }
            ]
          : []),
        ...(b.materials
          ? [
              {
                name: `${say(MATERIALS)}: ${amounts(say, b.materials)}.`,
                refs: Object.keys(b.materials).map(id => `towary/${id}` as const)
              }
            ]
          : []),
        b.price === null
          ? {name: say({en: 'Not for sale.', pl: 'Nie da się kupić.'})}
          : {
              name: say(
                b.materials
                  ? {
                      en: 'Pick a plot {n}×{n} tiles big and pay {price:zl} plus materials.',
                      pl: 'Wybierz miejsce {n}×{n} pól i zapłać {price:zl} plus materiały.'
                    }
                  : {en: 'Pick a plot {n}×{n} tiles big and pay {price:zl}.', pl: 'Wybierz miejsce {n}×{n} pól i zapłać {price:zl}.'},
                {n: b.size, price: b.price + pirs}
              )
            },
        ...(b.pirs
          ? [
              {
                name: say({en: 'That includes the jetty that comes with it:', pl: 'W tej cenie jest pirs, który stanie razem z nim:'}),
                refs: [`przystanki/${PIRS}` as const]
              }
            ]
          : []),
        ...(from.length
          ? [
              {
                name: say({en: 'Or rebuild one of these and pay the difference:', pl: 'Albo przebuduj któryś z tych i dopłać różnicę:'}),
                refs: from.map(refTo)
              }
            ]
          : [])
      ]
    },
    guides:
      b.group === 'cud'
        ? ['cuda-swiata', 'turysci-i-bilety', 'handel-miedzy-krainami']
        : b.group === 'paliwo'
          ? [...(maZbiornik(b) ? ['paliwo'] : []), 'tankowanie', b.naMorzu ? 'morze' : 'budowanie']
          : b.group === 'sklep'
            ? ['sklepy', 'budowanie']
            : NA_PALIWO.some(g => g === b.makes || b.magazyn?.towary?.includes(g))
              ? ['paliwo', b.naMorzu ? 'morze' : 'budowanie', 'surowce']
              : b.naMorzu || b.needs?.includes('ryby')
                ? ['morze', 'budowanie', b.makes ? 'surowce' : 'czynsz']
                : ['budowanie', 'czynsz', 'miasta-i-burmistrz']
  }
}

const HOUSE: readonly MeasureId[] = ['cena', 'poziom', 'czynsz', 'lokatorzy', 'okolica', 'goscie', 'etaty', 'zwrot', 'rozmiar']
const SHOP: readonly MeasureId[] = ['cena', 'poziom', 'czynsz', 'goscie', 'okolica', 'etaty', 'zwrot', 'rozmiar']
const listed = (id: SectionId): Item[] => BUILDING_LIST.filter(b => sectionOfBuilding(b) === id).map(building)

export const houses = (): Section => ({
  id: 'domy',
  slug: {en: 'houses', pl: 'domy'},
  groups: [
    {id: 'chaty', name: {en: 'Huts', pl: 'Chaty'}},
    {id: 'domki', name: {en: 'Houses', pl: 'Domki'}},
    {id: 'bloki', name: {en: 'Blocks of flats', pl: 'Kamienice i bloki'}},
    {id: 'wiezowiec', name: {en: 'Towers', pl: 'Wieżowce'}}
  ],
  measures: HOUSE,
  card: ['czynsz', 'lokatorzy'],
  pages: true,
  items: listed('domy'),
  guides: ['dzialki', 'budowanie', 'czynsz']
})

export const landmarks = (): Section => ({
  id: 'cuda',
  slug: {en: 'landmarks', pl: 'cuda-swiata'},
  groups: [
    {id: 'polska', name: {en: 'Poland', pl: 'Polska'}},
    {id: 'europa', name: {en: 'Europe', pl: 'Europa'}},
    {id: 'swiat', name: {en: 'The big world', pl: 'Świat'}}
  ],
  measures: SHOP,
  card: ['czynsz', 'goscie'],
  pages: true,
  items: listed('cuda'),
  guides: ['cuda-swiata', 'turysci-i-bilety']
})

export const shops = (): Section => ({
  id: 'sklepy',
  slug: {en: 'shops', pl: 'sklepy'},
  groups: [
    {id: 'sklep', name: {en: 'Shops', pl: 'Sklepy'}},
    ...Object.values(SHELF),
    {id: 'paliwo', name: {en: 'Fuel', pl: 'Paliwo'}},
    {id: 'kurort', name: {en: 'Resorts', pl: 'Kurorty'}},
    {id: 'fabryka', name: {en: 'Industry', pl: 'Przemysł'}},
    {id: 'magazyn', name: {en: 'Warehouses', pl: 'Magazyny'}}
  ],
  measures: SHOP,
  card: ['czynsz', 'okolica', 'goscie'],
  pages: true,
  items: listed('sklepy'),
  guides: ['sklepy', 'budowanie', 'czynsz']
})
