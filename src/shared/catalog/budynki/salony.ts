import type {BuildingType} from '../buildings.ts'

/** Co tu stoi na sprzedaż i po ile, mówią `DEALERS` w jazda.ts i `SHELVES` w rzeczy.ts, a co robią usługi, serwis.ts */
const salon = (type: Omit<BuildingType, 'group' | 'shelf'>): BuildingType => ({group: 'sklep', shelf: 'motoryzacja', ...type})
const usluga = (type: Omit<BuildingType, 'group' | 'shelf'>): BuildingType => ({group: 'uslugi', shelf: 'motoryzacja', ...type})

export const SALONY: readonly BuildingType[] = [
  salon({
    id: 'szopa',
    name: 'Szopa Dwa Kółka',
    size: 1,
    price: 650,
    level: 1,
    jobs: 2,
    joke: 'Hulajnogi z dobrego domu. Z którego, nie pytamy.'
  }),
  salon({
    id: 'komis-mietka',
    name: 'Komis u Mietka',
    size: 2,
    price: 9400,
    level: 5,
    jobs: 3,
    joke: 'Taniej, bo bak pusty i Mietek nic nie wie.'
  }),
  salon({
    id: 'gielda',
    name: 'Giełda na polu',
    size: 3,
    price: 14_000,
    level: 6,
    jobs: 8,
    visitors: 8,
    joke: 'Codziennie inne auta. Kto wstanie o czwartej, ten ma radio.'
  }),
  salon({
    id: 'salon-zimowy',
    name: 'Zaspa i Synowie',
    size: 1,
    price: 19_000,
    level: 6,
    jobs: 4,
    joke: 'Śnieg klient zapewnia we własnym zakresie.'
  }),
  salon({
    id: 'jednoslady',
    name: 'Salon Dwa Koła Wystarczą',
    size: 2,
    price: 21_000,
    level: 7,
    jobs: 7,
    visitors: 5,
    joke: 'Od rolek po Harleja. Kolana w rozliczeniu.'
  }),
  salon({
    id: 'salon-rolniczy',
    name: 'Dżon Dir i Szwagier',
    size: 2,
    price: 26_000,
    level: 7,
    jobs: 9,
    materials: {stal: 10},
    joke: 'Raty po żniwach, żniwa po ratach.'
  }),
  salon({
    id: 'salon-dziwny',
    name: 'Wynalazki na Kołach',
    size: 2,
    price: 78_000,
    level: 9,
    jobs: 9,
    mood: 0.03,
    visitors: 14,
    materials: {stal: 20, drewno: 30},
    joke: 'Homologacja w drodze. Od 2004.'
  }),
  salon({
    id: 'salon-klasyk',
    name: 'Klasyki z Duszą',
    size: 2,
    price: 110_000,
    level: 10,
    jobs: 9,
    mood: 0.04,
    visitors: 12,
    materials: {drewno: 40, szklo: 20},
    joke: 'Rdza oryginalna, z epoki. Certyfikat też zardzewiał.'
  }),
  salon({
    id: 'salon-popularny',
    name: 'Folkswagon i Spółka',
    size: 3,
    price: 165_000,
    level: 11,
    jobs: 18,
    materials: {stal: 30, szklo: 30},
    joke: 'Auto dla ludu. Lud dopłaca za dywaniki.'
  }),
  salon({
    id: 'salon-dostawczy',
    name: 'Skanija Wielkie Auta',
    size: 3,
    price: 190_000,
    level: 11,
    jobs: 20,
    materials: {stal: 50, szklo: 20},
    joke: 'Tu wszystko pika przy cofaniu, sprzedawca też.'
  }),
  salon({
    id: 'salon-teren',
    name: 'Lend Błoto',
    size: 3,
    price: 210_000,
    level: 12,
    jobs: 16,
    visitors: 10,
    materials: {stal: 40, bale: 30},
    joke: 'Czyste sztuki idą taniej, bo nikt im nie wierzy.'
  }),
  salon({
    id: 'salon-teslunia',
    name: 'Teslunia',
    size: 2,
    price: 480_000,
    level: 15,
    jobs: 8,
    visitors: 14,
    materials: {szklo: 60, stal: 30},
    joke: 'Sprzedawcą jest ekran. Ekran nie negocjuje.'
  }),
  salon({
    id: 'salon-sport',
    name: 'Skuderia Zakręt',
    size: 2,
    price: 900_000,
    level: 17,
    jobs: 10,
    visitors: 18,
    materials: {stal: 80, szklo: 60},
    joke: 'Jazda próbna trwa minutę i jeden fotoradar.'
  }),
  salon({
    id: 'salon-premium',
    name: 'Bentliej i Reszta',
    size: 3,
    price: 1_900_000,
    level: 20,
    jobs: 14,
    mood: 0.05,
    visitors: 20,
    materials: {marmur: 60, szklo: 80, stal: 60},
    joke: 'O cenę pyta się szeptem. Odpowiada notariusz.'
  }),

  usluga({
    id: 'warsztat',
    name: 'Warsztat u Heńka',
    size: 2,
    price: 6800,
    level: 4,
    jobs: 6,
    mood: 0.03,
    joke: 'Będzie na jutro. Nie mówi, którego.'
  }),
  usluga({
    id: 'skp',
    name: 'Stacja kontroli pojazdów',
    size: 2,
    price: 16_000,
    level: 6,
    jobs: 7,
    mood: 0.04,
    joke: 'Światła są. Hamulce były.'
  }),
  usluga({
    id: 'tuning',
    name: 'Tuning pod Blokiem',
    size: 1,
    price: 24_000,
    level: 7,
    jobs: 5,
    mood: 0.03,
    joke: 'Naklejka dodaje pięć koni, dwie naklejki dziesięć.'
  })
]
