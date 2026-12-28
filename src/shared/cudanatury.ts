import {BIOME_IDS, type BiomeId} from './biomy.ts'

/** Cud natury na mapie: `x, y` to środkowe pole, a `size` to nieparzysty bok zajętego kwadratu */
export interface Sight {
  id: string
  kind: SightKind
  name: string
  x: number
  y: number
  size: number
}

interface SightType {
  /** Rodzaj po polsku, do napisów i mapy */
  what: string
  size: number
  /** Gdzie może stać. Puste = na płytkim morzu, niezależnie od krainy. */
  biomes: readonly BiomeId[]
  /** Da się wejść do środka: krąg z kamieni, oaza */
  open?: boolean
  names: readonly string[]
}

export const SIGHTS = {
  gejzer: {
    what: 'Gejzer',
    size: 5,
    biomes: ['tundra', 'wulkan', 'lodowiec', 'step', 'wrzosowiska'],
    names: ['Punktualny Bulgot', 'Ciotka Para', 'Gwizdek Ziemi', 'Stary Bulgotnik', 'Czajnik Olbrzyma', 'Wielkie Psik']
  },
  wodospad: {
    what: 'Wodospad',
    size: 9,
    biomes: ['puszcza', 'dzungla', 'tropiki', 'sakura', 'jesienny', 'laki', 'tajga'],
    names: ['Prysznic Bogów', 'Siedem Wiader', 'Cichy Huk', 'Kran Bez Kurka', 'Siwy Warkocz', 'Ostatni Skok Karpia']
  },
  wulkan: {
    what: 'Wulkan',
    size: 13,
    biomes: ['wulkan', 'tropiki', 'pustynia'],
    names: ['Wezuwiusz Mniejszy', 'Góra Zgaga', 'Dymiący Stefan', 'Wielki Grill', 'Kaszlak', 'Ognista Barbara']
  },
  luk: {
    what: 'Skalny łuk',
    size: 9,
    biomes: ['kanion', 'pustynia', 'solnisko', 'sawanna'],
    names: ['Brama Bez Biletu', 'Kamienny Precel', 'Ucho Igielne', 'Wiatrowe Wrota', 'Obwarzanek', 'Okno na Jutro']
  },
  kanion: {
    what: 'Wielki kanion',
    size: 13,
    biomes: ['kanion', 'step', 'sawanna'],
    names: ['Wielka Szpara', 'Kanion Echo-cho-cho', 'Przepaść Halina', 'Rów Rowów', 'Głębia Zdumienia', 'Ziemia na Oścież']
  },
  tecza: {
    what: 'Tęczowe góry',
    size: 13,
    biomes: ['step', 'solnisko', 'kanion', 'tundra', 'bambus'],
    names: ['Tęczowe Góry', 'Góry w Paski', 'Rozlane Farby', 'Skarpeta Olbrzyma', 'Leguminowe Szczyty', 'Kredkowe Wzgórza']
  },
  jaskinia: {
    what: 'Lodowa jaskinia',
    size: 9,
    biomes: ['lodowiec', 'tundra', 'tajga'],
    names: ['Lodówka Świata', 'Błękitna Paszcza', 'Kryształowy Przedsionek', 'Zimna Sala Tronowa', 'Zamrażarka Dolna', 'Szklane Gardło']
  },
  gora: {
    what: 'Samotna góra',
    size: 15,
    biomes: ['laki', 'tundra', 'tajga', 'step', 'wrzosowiska', 'sakura'],
    names: ['Samotna Góra', 'Fudżi-Buła', 'Matterklops', 'Kilimandżem', 'Dach Okolicy', 'Góra Która Się Obraziła']
  },
  drzewo: {
    what: 'Olbrzymie drzewo',
    size: 7,
    biomes: ['puszcza', 'dzungla', 'jesienny', 'sakura', 'bor', 'laki', 'bagna'],
    names: [
      'Dąb Bardzo Stary',
      'Prababcia Lasu',
      'Drzewo Wszystkich Ptaków',
      'Ostatnie Piętro Wiewiórek',
      'Zielony Wieżowiec',
      'Pniak w Stanie Rozwoju'
    ]
  },
  rafa: {
    what: 'Rafa koralowa',
    size: 9,
    biomes: [],
    names: ['Wielka Rafa Koralowa', 'Rafa Bez Rafała', 'Podwodny Bazar', 'Ogród Syrenki', 'Kolorowe Dno', 'Osiedle Błazenków']
  },
  szkielet: {
    what: 'Szkielet dinozaura',
    size: 9,
    biomes: ['pustynia', 'kanion', 'step', 'sawanna', 'solnisko'],
    open: true,
    names: ['Chudy Rex', 'Kostek', 'Diplodok po Diecie', 'Pradziadek Jaszczurki', 'Gnatozaur', 'Pan Żeberko']
  },
  oaza: {
    what: 'Oaza',
    size: 9,
    biomes: ['pustynia', 'sawanna', 'solnisko'],
    open: true,
    names: ['Oaza Święty Spokój', 'Trzy Palmy', 'Oaza Bez Zasięgu', 'Kałuża Nadziei', 'Ostatnia Lemoniada', 'To Nie Fatamorgana']
  },
  krag: {
    what: 'Kamienny krąg',
    size: 9,
    biomes: ['wrzosowiska', 'laki', 'lawenda', 'step', 'jesienny'],
    open: true,
    names: ['Stołhedż', 'Krąg Dziadów', 'Kamienna Rada', 'Domino Druidów', 'Zegar Bez Baterii', 'Tańczące Głazy']
  },
  meteoryt: {
    what: 'Meteoryt',
    size: 9,
    biomes: ['tajga', 'tundra', 'pustynia', 'bor', 'laki'],
    names: ['Paczka z Kosmosu', 'Spadło Samo', 'Gwiezdny Kamyk', 'Dziura po Gościu', 'Kosmiczny Pączek', 'Przesyłka Niezamówiona']
  },
  zrodla: {
    what: 'Gorące źródła',
    size: 9,
    biomes: ['sakura', 'bambus', 'lodowiec', 'wulkan', 'bagna'],
    open: true,
    names: ['Ciepłe Kapcie', 'Zupa Mnicha', 'Małpia Łaźnia', 'Siedem Wanien', 'Bulgocząca Dolina', 'Źródła Błogiego Westchnienia']
  },
  bursztyn: {
    what: 'Bursztynowa skała',
    size: 7,
    biomes: ['bor', 'lawenda', 'bagna', 'jesienny', 'wrzosowiska', 'dzungla'],
    names: ['Bursztynowa Skała', 'Złota Kropla', 'Komar w Wieczności', 'Miodowy Głaz', 'Łza Prasosny', 'Zachód Słońca w Kawałku']
  }
} as const satisfies Record<string, SightType>

export type SightKind = keyof typeof SIGHTS
export const SIGHT_KINDS = Object.keys(SIGHTS) as SightKind[]
export const sightType = (kind: SightKind): SightType => SIGHTS[kind]

/** Co może stać w krainie o tym numerze */
export const SIGHTS_OF: readonly (readonly SightKind[])[] = BIOME_IDS.map(b => SIGHT_KINDS.filter(k => sightType(k).biomes.includes(b)))
/** Połowa boku największego cudu, z zapasem */
export const SIGHT_REACH = 8
