import {BIOMES} from '../../shared/biomy.ts'
import {BUILDING_LIST, type BuildingType} from '../../shared/catalog/buildings.ts'
import {isWear, ITEM_LIST, type ItemKind, type ItemType, SHELVES, traitName, whatFor} from '../../shared/catalog/rzeczy.ts'
import {GOODS, type Goods} from '../../shared/catalog/types.ts'
import {brandOf, type Garment, garment, GARMENT_LIST} from '../../shared/catalog/ubrania.ts'
import {ANIMAL_IDS, ANIMALS, FUR_COUNT} from '../../shared/characters.ts'
import {FIND_IDS, type FindGroup, findOf} from '../../shared/finds.ts'
import {FISH_IDS, fishOf} from '../../shared/fish.ts'
import {homeOf, isRegional, tradePrice} from '../../shared/handel.ts'
import type {Slot} from '../../shared/ludzie.ts'
import {NA_METCE, ochrona} from '../../shared/skutki.ts'
import {CITIZENS, WILD} from './opisy-zwierzat.ts'
import type {Texts} from '../typy.ts'
import {sectionOfBuilding} from './budynki.ts'
import type {Say} from './slowa.ts'
import type {Fact, Group, Item, Ref, Section} from './typy.ts'
import {homesOf, SPECIES} from './zwierzeta.ts'

/** Numer rzeczy ze sklepu bez dwukropka, bo trafia do nazwy pliku i kotwicy */
export const plainId = (id: string): string => id.replace(':', '-')
export const itemRef = (id: string): Ref => `${isWear(id) ? 'stroje' : 'przedmioty'}/${plainId(id)}`

const shopRef = (b: BuildingType): Ref => `${sectionOfBuilding(b)}/${b.id}`
/** W ilu sklepach i w których leży dana rzecz */
const soldIn = (id: string): Ref[] => BUILDING_LIST.filter(b => SHELVES[b.id]?.includes(id)).map(shopRef)
const where = (say: Say, id: string): Fact[] => {
  const refs = soldIn(id)
  return refs.length ? [{name: say({en: 'Sold in', pl: 'Kupisz w'}), refs}] : []
}

// --- Przedmioty ---

const ITEM_GROUPS: Record<Exclude<ItemKind, 'ubranie'>, Group & {kind: Texts}> = {
  sprzet: {id: 'sprzet', name: {en: 'Gear', pl: 'Sprzęt'}, kind: {en: 'gear', pl: 'sprzęt'}},
  jedzenie: {id: 'jedzenie', name: {en: 'Food', pl: 'Jedzenie'}, kind: {en: 'food', pl: 'jedzenie'}},
  pojazd: {id: 'pojazd', name: {en: 'Things to ride', pl: 'Do jeżdżenia'}, kind: {en: 'something to ride', pl: 'coś do jeżdżenia'}},
  zabawka: {id: 'zabawka', name: {en: 'Toys', pl: 'Zabawki'}, kind: {en: 'toy', pl: 'zabawka'}},
  pamiatka: {id: 'pamiatka', name: {en: 'Souvenirs', pl: 'Pamiątki'}, kind: {en: 'souvenir', pl: 'pamiątka'}},
  luksus: {id: 'luksus', name: {en: 'Luxury', pl: 'Luksus'}, kind: {en: 'luxury', pl: 'luksus'}}
}

/** Opis działania z gry; czas i cecha tłumaczą się osobno, bo w katalogu są sklejone */
function whatIt(say: Say, i: ItemType): string | null {
  if (i.what || !i.buff) {
    const text = whatFor(i)
    return text && say.game(text)
  }
  const {trait, s} = i.buff
  const [m, rest] = [Math.floor(s / 60), s % 60]
  const time = [m && `${m} min`, rest && `${rest} s`].filter(Boolean).join(' ')
  return say({en: '{what} for {time}', pl: '{what} przez {time}'}, {what: say.game(traitName(trait)), time})
}

function item(i: ItemType): Item {
  return {
    id: plainId(i.id),
    name: i.name,
    group: i.kind,
    joke: i.joke,
    measures: {cena: i.price, ...(i.level && {poziom: i.level})},
    kind: say => say(ITEM_GROUPS[i.kind as Exclude<ItemKind, 'ubranie'>].kind),
    facts: say => {
      const what = whatIt(say, i)
      return [
        ...(what ? [{name: what}] : []),
        ...(i.biome ? [{name: say({en: 'Only in', pl: 'Tylko tu:'}), refs: [`krainy/${i.biome}` as const]}] : []),
        ...where(say, i.id)
      ]
    }
  }
}

export const things = (): Section => ({
  id: 'przedmioty',
  slug: {en: 'gear', pl: 'rzeczy-ze-sklepow'},
  groups: Object.values(ITEM_GROUPS),
  measures: ['cena'],
  card: [],
  pages: false,
  items: ITEM_LIST.filter(i => !isWear(i.id)).map(item),
  guides: ['sklepy', 'telefon-i-kurier']
})

// --- Stroje ---

const WEAR: Record<string, Group & {slots: Partial<Record<Slot, Texts>>}> = {
  glowa: {
    id: 'glowa',
    name: {en: 'Head', pl: 'Głowa'},
    slots: {glowa: {en: 'headwear', pl: 'nakrycie głowy'}, oczy: {en: 'glasses', pl: 'okulary'}}
  },
  gora: {
    id: 'gora',
    name: {en: 'Tops', pl: 'Góra'},
    slots: {tors: {en: 'top', pl: 'góra'}, wierzch: {en: 'coat or jacket', pl: 'okrycie'}}
  },
  dol: {id: 'dol', name: {en: 'Bottoms', pl: 'Dół'}, slots: {nogi: {en: 'bottoms', pl: 'dół'}}},
  calosc: {id: 'calosc', name: {en: 'Whole outfits', pl: 'Całość'}, slots: {calosc: {en: 'whole outfit', pl: 'cały strój'}}},
  buty: {id: 'buty', name: {en: 'Footwear', pl: 'Buty'}, slots: {stopy: {en: 'footwear', pl: 'buty'}}},
  dodatki: {
    id: 'dodatki',
    name: {en: 'Accessories', pl: 'Dodatki'},
    slots: {
      szyja: {en: 'something for the neck', pl: 'coś na szyję'},
      rece: {en: 'something for the hands', pl: 'coś na ręce'},
      plecy: {en: 'something for the back', pl: 'coś na plecy'}
    }
  }
}

function clothing(g: Garment, price: number, joke: string, biome = g.biome): Item {
  const group = Object.values(WEAR).find(w => w.slots[g.slot])!
  const brand = brandOf(g)
  const {warm, wet} = ochrona([g])
  return {
    id: plainId(g.id),
    name: g.name,
    group: group.id,
    joke,
    measures: {cena: price, ...(g.level && {poziom: g.level})},
    kind: say => say(group.slots[g.slot]!),
    ...(brand && {real: brand.name, flag: brand.country}),
    facts: say => [
      ...(price ? [] : [{name: say({en: 'You start the game in it', pl: 'W tym zaczyna się grę'})}]),
      ...(biome ? [{name: say({en: 'Only in', pl: 'Tylko tu:'}), refs: [`krainy/${biome}` as const]}] : []),
      ...where(say, g.id)
    ],
    marks: say => [
      ...(warm >= NA_METCE.warm ? [{text: say({en: 'Warm', pl: 'Ciepłe'}), ok: true}] : []),
      ...(wet >= NA_METCE.wet ? [{text: say({en: 'For rain', pl: 'Na deszcz'}), ok: true}] : [])
    ]
  }
}

export const outfits = (): Section => ({
  id: 'stroje',
  slug: {en: 'outfits', pl: 'stroje'},
  groups: Object.values(WEAR),
  measures: ['cena'],
  card: [],
  pages: false,
  items: [
    ...GARMENT_LIST.map(g => clothing(g, g.price, g.joke)),
    // Czapki i stroje z pierwszej wersji gry; tych, których żaden sklep już nie ma, nikt nowy nie zdobędzie
    ...ITEM_LIST.filter(i => isWear(i.id)).map(i => clothing(garment(i.id)!, i.price, i.joke, i.biome))
  ],
  guides: ['postac-i-stroje', 'sklepy']
})

// --- Towary ---

const RAW: readonly Goods[] = ['drewno', 'wegiel', 'ruda', 'zboze', 'bursztyn']
/** To jest z morza, więc ani się tego nie kopie, ani nie robi w fabryce */
const Z_MORZA: Partial<Record<Goods, {kind: Texts; about: Texts}>> = {
  ropa: {
    kind: {en: 'raw material from under the sea', pl: 'surowiec spod dna morza'},
    about: {en: 'Only a refinery will take it, and it turns oil into fuel.', pl: 'Weźmie ją tylko rafineria i zrobi z niej paliwo.'}
  },
  ryby: {
    kind: {en: 'fresh from a farm at sea', pl: 'prosto z hodowli na morzu'},
    about: {
      en: 'Chippies and taverns earn more with them, and a cannery makes paprikash.',
      pl: 'Smażalnia i tawerna zarabiają z nimi więcej, a fabryka robi paprykarz.'
    }
  }
}

function cargo(id: Goods): Item {
  const {name, price} = GOODS[id]
  const home = isRegional(id) ? homeOf(id) : null
  const makers = BUILDING_LIST.filter(b => b.makes === id).map(shopRef)
  const eaters = BUILDING_LIST.filter(b => b.needs?.includes(id)).map(shopRef)
  const morze = Z_MORZA[id]
  const group = home ? 'krainy' : morze ? 'morze' : RAW.includes(id) ? 'zloza' : 'fabryki'
  return {
    id,
    name,
    group,
    measures: {cena: price},
    kind: say =>
      say(
        home
          ? {en: 'speciality of one region', pl: 'specjał jednej krainy'}
          : morze
            ? morze.kind
            : group === 'zloza'
              ? {en: 'raw material', pl: 'surowiec ze złoża'}
              : {en: 'factory goods', pl: 'wyrób z fabryki'}
      ),
    about: home
      ? {en: 'The further you take it from home, the more they pay.', pl: 'Im dalej od domu, tym więcej za to płacą.'}
      : morze
        ? morze.about
        : group === 'zloza'
          ? {en: 'Dig it up, put it on a train, sell it far away.', pl: 'Wykop, załaduj na pociąg, sprzedaj daleko stąd.'}
          : {
              en: 'Any other town will take it. The one that made it has plenty.',
              pl: 'Weźmie to każde inne miasto. To, które zrobiło, ma już dość.'
            },
    facts: say => [
      ...(home
        ? [
            {name: say({en: 'Comes from', pl: 'Pochodzi z krainy'}), refs: [`krainy/${home}` as const]},
            {name: say({en: 'At the far end of the world', pl: 'Na drugim końcu świata'}), value: say.zl(tradePrice(id, Infinity))}
          ]
        : []),
      ...(makers.length ? [{name: say({en: 'Made by', pl: 'Robi to'}), refs: makers}] : []),
      ...(eaters.length ? [{name: say({en: 'Needed by', pl: 'Potrzebuje tego'}), refs: eaters}] : [])
    ]
  }
}

export const goods = (): Section => ({
  id: 'towary',
  slug: {en: 'goods', pl: 'towary'},
  groups: [
    {id: 'krainy', name: {en: 'From the regions', pl: 'Z krain'}},
    {id: 'zloza', name: {en: 'From the ground', pl: 'Ze złóż'}},
    {id: 'morze', name: {en: 'From the sea', pl: 'Z morza'}},
    {id: 'fabryki', name: {en: 'From factories', pl: 'Z fabryk'}}
  ],
  measures: ['cena'],
  card: [],
  pages: false,
  items: (Object.keys(GOODS) as Goods[]).map(cargo),
  guides: ['handel-miedzy-krainami', 'pociagi-i-wagony']
})

// --- Zwierzęta ---

export const animals = (): Section => ({
  id: 'zwierzeta',
  slug: {en: 'animals', pl: 'zwierzeta'},
  groups: [
    {id: 'postacie', name: {en: 'Townsfolk', pl: 'Mieszkańcy'}},
    {id: 'dzikie', name: {en: 'Out in the wild', pl: 'Na wolności'}}
  ],
  measures: [],
  card: [],
  pages: false,
  items: [
    ...ANIMAL_IDS.map((id): Item => ({
      id,
      name: ANIMALS[id].name,
      group: 'postacie',
      measures: {},
      kind: say => say({en: 'one of the townsfolk', pl: 'zwierzę z miasta'}),
      about: CITIZENS[id],
      facts: say => [{name: say({en: 'Colours', pl: 'Umaszczenia'}), value: say.number(FUR_COUNT)}]
    })),
    ...SPECIES.map((s): Item => ({
      id: `dzikie-${s.kind}`,
      name: s.kind,
      named: WILD[s.kind].name,
      group: 'dzikie',
      measures: {},
      kind: say => say({en: 'wild animal', pl: 'dzikie zwierzę'}),
      about: WILD[s.kind].about,
      facts: say => [
        {
          name: say({en: 'Lives in', pl: 'Mieszka w krainie'}),
          ...(homesOf(s).length === Object.keys(BIOMES).length
            ? {value: say({en: 'every region', pl: 'każdej'})}
            : {refs: homesOf(s).map(b => `krainy/${b}` as const)})
        },
        {
          name: say({en: 'Seen', pl: 'Chodzi'}),
          value:
            s.herd[1] === 1
              ? say({en: 'alone', pl: 'w pojedynkę'})
              : say({en: 'in groups of up to {n}', pl: 'w grupie do {n}'}, {n: s.herd[1]})
        }
      ],
      marks: say => [{text: say({en: 'Lets you come close', pl: 'Da do siebie podejść'}), ok: s.shy === 0}]
    }))
  ],
  guides: ['album', 'krainy']
})

// --- Ryby ---

const WATER: Record<string, Texts> = {
  rzeka: {en: 'river', pl: 'rzeka'},
  jezioro: {en: 'lake', pl: 'jezioro'},
  morze: {en: 'sea', pl: 'morze'}
}
const DAY: Record<string, Texts> = {
  dzien: {en: 'by day', pl: 'w dzień'},
  noc: {en: 'by night', pl: 'w nocy'},
  zmierzch: {en: 'at dusk', pl: 'o zmierzchu'}
}
const SEASON: Record<string, Texts> = {
  wiosna: {en: 'spring', pl: 'wiosna'},
  lato: {en: 'summer', pl: 'lato'},
  jesien: {en: 'autumn', pl: 'jesień'},
  zima: {en: 'winter', pl: 'zima'}
}
const listOf = (say: Say, names: Record<string, Texts>, ids: readonly string[]): string => ids.map(id => say(names[id]!)).join(', ')

export const fish = (): Section => ({
  id: 'ryby',
  slug: {en: 'fish', pl: 'ryby'},
  groups: [
    {id: 'ryby', name: {en: 'Fish', pl: 'Ryby'}},
    {id: 'smieci', name: {en: 'Not really fish', pl: 'Nie całkiem ryby'}}
  ],
  measures: ['cena', 'dlugosc_cm', 'walka'],
  card: ['dlugosc_cm', 'walka'],
  pages: false,
  items: FISH_IDS.map(id => {
    const f = fishOf(id)
    return {
      id,
      name: f.name,
      group: f.junk ? 'smieci' : 'ryby',
      joke: f.joke,
      measures: {cena: f.price, dlugosc_cm: f.size[1], walka: Math.round(f.fight * 100)},
      kind: say => say(f.junk ? {en: 'something on the hook', pl: 'coś na haczyku'} : {en: 'fish', pl: 'ryba'}),
      facts: say => [
        {name: say({en: 'Water', pl: 'Woda'}), value: listOf(say, WATER, f.water)},
        ...(f.seasons ? [{name: say({en: 'Season', pl: 'Pora roku'}), value: listOf(say, SEASON, f.seasons)}] : []),
        ...(f.day ? [{name: say({en: 'Bites', pl: 'Bierze'}), value: listOf(say, DAY, f.day)}] : [])
      ]
    }
  }),
  guides: ['wedkowanie']
})

// --- Znaleziska ---

const FIND_GROUPS: Record<FindGroup, {name: Texts; kind: Texts}> = {
  grzyby: {name: {en: 'Mushrooms', pl: 'Grzyby'}, kind: {en: 'mushroom', pl: 'grzyb'}},
  owoce: {name: {en: 'Fruit', pl: 'Owoce'}, kind: {en: 'fruit', pl: 'owoc'}},
  kwiaty: {name: {en: 'Flowers', pl: 'Kwiaty'}, kind: {en: 'flower', pl: 'kwiat'}},
  las: {name: {en: 'From the woods', pl: 'Z lasu'}, kind: {en: 'forest find', pl: 'skarb z lasu'}},
  plaza: {name: {en: 'From the beach', pl: 'Z plaży'}, kind: {en: 'beach find', pl: 'skarb z plaży'}},
  swieta: {name: {en: 'Holidays', pl: 'Świąteczne'}, kind: {en: 'holiday find', pl: 'skarb od święta'}},
  zguby: {name: {en: 'Lost property', pl: 'Zguby'}, kind: {en: 'lost property', pl: 'zguba'}}
}

export const finds = (): Section => ({
  id: 'znaleziska',
  slug: {en: 'finds', pl: 'znaleziska'},
  groups: Object.entries(FIND_GROUPS).map(([id, g]) => ({id, name: g.name})),
  measures: ['cena'],
  card: [],
  pages: false,
  items: FIND_IDS.map(id => {
    const f = findOf(id)
    return {id, name: f.name, group: f.group, joke: f.joke, measures: {cena: f.price}, kind: say => say(FIND_GROUPS[f.group].kind)}
  }),
  guides: ['krainy', 'jak-zarobic']
})
