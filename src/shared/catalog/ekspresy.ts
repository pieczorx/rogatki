import type {Vehicle} from './types.ts'

/**
 * Górna półka taboru, od poziomu 20. Wcześniej wagony kończyły się na poziomie 13, a towarowe na 14, więc szybka lokomotywa
 * nie miała czego ciągnąć. Co z tego jest na bilet miesięczny, mówi `shared/bilet.ts`; na każdej półce jest też coś dla wszystkich.
 */
export const EKSPRESY: readonly Vehicle[] = [
  // --- Pociągi ---
  {
    class: 'lokomotywa',
    id: 'mallard',
    name: 'Kaczka Rekordzistka',
    model: 'LNER A4 Mallard',
    country: 'GB',
    operator: 'muzeum',
    traction: 'para',
    level: 21,
    price: 175_000,
    speed: 18,
    pull: 11,
    seats: 0,
    comfort: 1,
    joke: 'Najszybsza kaczka świata. Kwacze tylko na zamknięte semafory.',
    look: {
      body: 'parowoz',
      nose: 'szpic',
      length: 1.8,
      sections: 1,
      colors: {body: '#2f86c4', accent: '#f1ead6', front: '#2f86c4', roof: '#23262d'},
      pattern: 'pas',
      extras: ['komin', 'latarnia', 'zderzaki']
    }
  },
  {
    class: 'zespol',
    id: 'shinkansen',
    name: 'Przepraszam za Minutę',
    model: 'Shinkansen N700S',
    country: 'JP',
    traction: 'elektryczny',
    level: 24,
    price: 330_000,
    speed: 22,
    seats: 70,
    pull: 0,
    comfort: 1.9,
    joke: 'Odjechał kiedyś dwadzieścia sekund za wcześnie i do dziś się kłania.',
    look: {
      body: 'szybki',
      nose: 'szpic',
      length: 1.8,
      sections: 7,
      colors: {body: '#f4f6f8', accent: '#1d4fa3', front: '#f4f6f8', roof: '#d3d9df'},
      pattern: 'pas',
      extras: ['pantograf', 'klimatyzator'],
      sign: 'Tokio'
    }
  },

  // --- Wagony ---
  {
    class: 'wagon',
    id: 'wagon-viaggio',
    name: 'Wiedeński Porządek',
    model: 'Siemens Viaggio Comfort',
    country: 'AT',
    level: 20,
    price: 13_400,
    speed: 20.5,
    seats: 16,
    pull: 0,
    comfort: 1.8,
    joke: 'Odjeżdża tak punktualnie, że podróżni pytają, co się stało.',
    look: {
      body: 'wagon',
      nose: 'plaski',
      length: 1.9,
      sections: 1,
      colors: {body: '#8c1d24', accent: '#e8542a', front: '#2b2c31', roof: '#565a62'},
      pattern: 'okna',
      extras: ['klimatyzator'],
      sign: 'Wiedeń'
    }
  },
  {
    class: 'wagon',
    id: 'wagon-orient',
    name: 'Morderstwo w Przedziale',
    model: 'Wagon sypialny CIWL Lx',
    country: 'FR',
    operator: 'muzeum',
    level: 21,
    price: 14_500,
    speed: 18,
    seats: 12,
    pull: 0,
    comfort: 2,
    joke: 'Wszyscy są podejrzani, a konduktor pyta tylko o bilet.',
    look: {
      body: 'wagon',
      nose: 'plaski',
      length: 1.9,
      sections: 1,
      colors: {body: '#1b2f66', accent: '#dcb55c', front: '#1b2f66', roof: '#ece7d8'},
      pattern: 'dwa-pasy',
      sign: 'ORIENT'
    }
  },
  {
    class: 'wagon',
    id: 'wagon-balowy',
    name: 'Bal na Rozjazdach',
    level: 24,
    price: 21_000,
    speed: 20.5,
    seats: 14,
    pull: 0,
    comfort: 2,
    joke: 'Orkiestra gra walca, a na każdym łuku wszyscy tańczą w lewo.',
    look: {
      body: 'wagon',
      nose: 'plaski',
      length: 1.9,
      sections: 1,
      colors: {body: '#7a1738', accent: '#e6b93e', front: '#e6b93e', roof: '#3a1420'},
      pattern: 'okna',
      sign: 'WALC'
    }
  },
  {
    class: 'wagon',
    id: 'wagon-antresola',
    name: 'Apartament z Antresolą',
    level: 26,
    price: 30_000,
    speed: 22,
    seats: 20,
    pull: 0,
    comfort: 1.8,
    joke: 'Na dole salon, na górze sypialnia, a czynsz liczą od kilometra.',
    look: {
      body: 'wagon-pietrowy',
      nose: 'plaski',
      length: 1.9,
      sections: 1,
      colors: {body: '#f3ecd9', accent: '#1f736c', front: '#1f736c', roof: '#a8553a'},
      pattern: 'dol',
      sign: 'M3 + WIDOK'
    }
  },

  // --- Wagony towarowe ---
  {
    class: 'towarowy',
    id: 'towarowy-kurier',
    name: 'Kurier Nie Zastał',
    operator: 'towarowe',
    level: 20,
    price: 11_500,
    speed: 12.5,
    seats: 0,
    pull: 0,
    cargo: 60,
    przegrody: 5,
    comfort: 1,
    joke: 'Paczka była u ciebie dwa razy, tylko pociąg się nie zatrzymał.',
    look: {
      body: 'kryty',
      nose: 'plaski',
      length: 1.7,
      sections: 1,
      colors: {body: '#f2bf1a', accent: '#23262d', front: '#f2bf1a', roof: '#dfe3e7'},
      pattern: 'pas',
      extras: ['zderzaki'],
      sign: 'AWIZO'
    }
  },
  {
    class: 'towarowy',
    id: 'towarowy-sejf',
    name: 'Sejf na Bocznicy',
    operator: 'towarowe',
    level: 23,
    price: 14_500,
    speed: 14,
    seats: 0,
    pull: 0,
    cargo: 54,
    przegrody: 4,
    comfort: 1,
    joke: 'Szyfr zna tylko dyrektor, a dyrektor jest na urlopie.',
    look: {
      body: 'kryty',
      nose: 'plaski',
      length: 1.6,
      sections: 1,
      colors: {body: '#7f8996', accent: '#e0b23a', front: '#7f8996', roof: '#5a626d'},
      pattern: 'pas',
      extras: ['zderzaki'],
      sign: 'SKARBIEC'
    }
  },
  {
    class: 'towarowy',
    id: 'towarowy-rakieta',
    name: 'Paliwo na Księżyc',
    operator: 'towarowe',
    level: 27,
    price: 19_800,
    speed: 14,
    seats: 0,
    pull: 0,
    cargo: 60,
    przegrody: 5,
    comfort: 1,
    joke: 'Zakaz palenia obowiązuje stąd aż do następnego województwa.',
    look: {
      body: 'cysterna',
      nose: 'plaski',
      length: 1.7,
      sections: 1,
      colors: {body: '#f2f4f6', accent: '#e0301e', front: '#f2f4f6', roof: '#aab1ba'},
      pattern: 'pas',
      extras: ['zderzaki']
    }
  },

  // --- Tramwaje ---
  {
    class: 'tramwaj',
    id: 'reims-citadis',
    name: 'Kieliszek na Szynach',
    model: 'Alstom Citadis 302',
    city: 'Reims',
    country: 'FR',
    traction: 'elektryczny',
    level: 21,
    price: 62_000,
    speed: 10,
    seats: 34,
    pull: 0,
    comfort: 1.7,
    joke: 'Jeździ przez stolicę szampana, więc hamuje bardzo łagodnie.',
    look: {
      body: 'tramwaj-niski',
      nose: 'oply',
      length: 1.3,
      sections: 5,
      colors: {body: '#dc3a86', accent: '#f7dfe9', front: '#dc3a86', roof: '#6a6f77'},
      pattern: 'okna',
      extras: ['pantograf', 'harmonia', 'klimatyzator'],
      sign: 'A'
    }
  },
  {
    class: 'tramwaj',
    id: 'marsylia-flexity',
    name: 'Kuter z Marsylii',
    model: 'Bombardier Flexity Outlook',
    city: 'Marsylia',
    country: 'FR',
    traction: 'elektryczny',
    level: 23,
    price: 70_000,
    speed: 10,
    seats: 36,
    pull: 0,
    comfort: 1.75,
    joke: 'Dziób ma jak statek, a motorniczy na łuku woła: przechył!',
    look: {
      body: 'tramwaj-niski',
      nose: 'szpic',
      length: 1.3,
      sections: 5,
      colors: {body: '#f4f2ec', accent: '#1f78b4', front: '#f4f2ec', roof: '#8b9198'},
      pattern: 'fala',
      extras: ['pantograf', 'harmonia', 'klimatyzator'],
      sign: 'T2'
    }
  },
  {
    class: 'tramwaj',
    id: 'tramwaj-kareta',
    name: 'Kareta na Dwa Piętra',
    city: 'Wykolejka',
    traction: 'elektryczny',
    level: 28,
    price: 124_000,
    speed: 11,
    seats: 32,
    pull: 0,
    comfort: 2,
    joke: 'Na górze jedzie król, a na dole poddani i jeden kontroler.',
    look: {
      body: 'tramwaj-pietrowy',
      nose: 'oply',
      length: 1.5,
      sections: 2,
      colors: {body: '#7d1733', accent: '#e8b93a', front: '#7d1733', roof: '#d9a83a'},
      pattern: 'dwa-pasy',
      extras: ['pantograf', 'dzwonek', 'latarnia'],
      sign: 'KORONACJA'
    }
  }
]
