import type {BuildingType} from '../buildings.ts'

/**
 * Morze: to, co stoi na palach z dala od brzegu, i zakłady, które z morza żyją. Zasady stawiania są w `shared/brzeg.ts`, a paliwa
 * w docs/PALIWO.md. Budynki z `pirs` dostają od frontu własną przystań, więc zaraz po budowie da się do nich dopłynąć.
 */
export const MORZE: readonly BuildingType[] = [
  // --- Ropa i paliwo ---
  {
    id: 'platforma',
    name: 'Platforma „Kołysanka”',
    real: 'Platforma wiertnicza na Bałtyku',
    group: 'wydobycie',
    size: 4,
    price: 23_000,
    level: 8,
    makes: 'ropa',
    rate: 12,
    deposit: 'ropa',
    naMorzu: true,
    pirs: true,
    materials: {stal: 50, maszyny: 12},
    joke: 'Ropa płynie do góry, a załoga śpi na boki.'
  },
  {
    id: 'rafineria',
    name: 'Rafineria „Wróblen”',
    real: 'Rafineria w Płocku',
    group: 'fabryka',
    size: 4,
    price: 32_000,
    level: 8,
    jobs: 50,
    needs: ['ropa'],
    makes: 'paliwo',
    rate: 12,
    joke: 'Wchodzi czarne, wychodzi drogie.'
  },
  {
    id: 'zbiorniki-paliw',
    name: 'Zbiorniki Bez Dna',
    real: 'Baza paliw',
    group: 'magazyn',
    size: 2,
    price: 12_500,
    level: 7,
    magazyn: {miejsce: 1500, towary: ['ropa', 'paliwo'], tempo: 12},
    joke: 'Dno jest. Tylko nikt go jeszcze nie widział.'
  },
  {
    id: 'stacja-plywajaca',
    name: 'Stacja „Na Fali”',
    real: 'Pływająca stacja paliw',
    group: 'paliwo',
    size: 3,
    fuel: 'benzyna',
    fast: 2,
    needs: ['paliwo'],
    zbiornik: 300,
    price: 18_000,
    level: 9,
    naMorzu: true,
    pirs: true,
    joke: 'Ceny też tu falują. Głównie w górę.'
  },
  // --- Ryby ---
  {
    id: 'hodowla-ryb',
    name: 'Hodowla „Łosoś i Synowie”',
    real: 'Morska hodowla łososi',
    group: 'wydobycie',
    size: 3,
    price: 9000,
    level: 6,
    makes: 'ryby',
    rate: 10,
    naMorzu: true,
    pirs: true,
    joke: 'Synów jest czterdzieści tysięcy.'
  },
  {
    id: 'paprykarnia',
    name: 'Fabryka paprykarzu',
    real: 'Paprykarz szczeciński',
    group: 'fabryka',
    size: 2,
    price: 12_500,
    level: 7,
    jobs: 30,
    needs: ['ryby', 'zboze'],
    makes: 'paprykarz',
    rate: 9,
    joke: 'Skład: ryba, ziarno i tajemnica państwowa.'
  },
  // --- Światło i wiatr ---
  {
    id: 'latarnia-skala',
    name: 'Latarnia na Ostatnim Kamieniu',
    real: 'Latarnia morska Bell Rock',
    group: 'uslugi',
    shelf: 'port',
    size: 2,
    price: 9500,
    level: 7,
    naMorzu: true,
    swiatlo: 90,
    effect: {kind: 'mapa', power: 1, reach: 180},
    joke: 'Listonosz zagląda raz w roku. Zwykle z rachunkiem za światło.'
  },
  {
    id: 'farma-wiatrowa',
    name: 'Wiatraki w Gumiakach',
    real: 'Morska farma wiatrowa',
    group: 'uslugi',
    shelf: 'technika',
    size: 5,
    plan: ['#   #', '     ', '  #  ', '     ', '#   #'],
    price: 42_000,
    level: 11,
    naMorzu: true,
    wiatr: true,
    joke: 'Największy wentylator nad morzem. Mewy omijają go w kasku.'
  },
  // --- Goście i mieszkańcy ---
  {
    id: 'hotel-pale',
    name: 'Hotel „Mokre Kapcie”',
    real: 'Domki na palach z Malediwów',
    group: 'kurort',
    size: 5,
    plan: ['##.##', '##.##', '.....', '##.##', '##.##'],
    price: 46_000,
    level: 12,
    jobs: 30,
    visitors: 90,
    mood: 0.1,
    naMorzu: true,
    deck: true,
    pirs: true,
    joke: 'Pokój z widokiem na morze. Przez podłogę.'
  },
  {
    id: 'akwarium-morskie',
    name: 'Akwarium „Kto Kogo Ogląda”',
    real: 'Podwodne obserwatorium w Ejlacie',
    group: 'kurort',
    size: 5,
    plan: ['.....', '.###.', '.###.', '.###.', '.....'],
    price: 78_000,
    level: 14,
    jobs: 45,
    visitors: 130,
    mood: 0.12,
    naMorzu: true,
    deck: true,
    pirs: true,
    joke: 'Ryby wchodzą za darmo i robią zdjęcia ludziom.'
  },
  {
    id: 'fort-morski',
    name: 'Księstwo na Palach',
    real: 'Sealand, dawny fort na Morzu Północnym',
    group: 'dom',
    size: 4,
    plan: ['####', '####', '####', '....'],
    price: 95_000,
    level: 15,
    housing: 120,
    jobs: 30,
    visitors: 40,
    mood: 0.08,
    naMorzu: true,
    deck: true,
    pirs: true,
    joke: 'Własny hymn, własna flaga i jeden czajnik na cały naród.'
  }
]
