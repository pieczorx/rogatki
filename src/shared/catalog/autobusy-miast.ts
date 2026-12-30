import {autobus, kolory, look} from './autobusy.ts'
import type {Vehicle} from './types.ts'

// Autobusy, które ktoś zna sprzed własnego bloku: Łódź, Warszawa, Kraków, Śląsk, Gdańsk i dworzec PKS. Od rocznika 1948 do baterii
// na dachu, każdy w barwach swojego miasta. Bryły są te same co w autobusy.ts, bo różni je malowanie i proporcje.

export const AUTOBUSY_MIAST: readonly Vehicle[] = [
  // --- PKS i inne dalekie drogi ---
  autobus({
    id: 'san-h01',
    name: 'San spod Połoniny',
    model: 'San H01B',
    city: 'Sanok',
    level: 1,
    speed: 5.5,
    seats: 8,
    comfort: 0.7,
    cechy: ['maly'],
    joke: 'Na wybojach podskakuje razem z kurami i nikt nie dopłaca.',
    look: look('ogorek', 1, 1, kolory('#3f7fae', '#f2ede0', '#f2ede0', '#f2ede0'), 'dol', {extras: ['bagaznik'], sign: 'KOMAŃCZA'})
  }),
  autobus({
    id: 'jelcz-pr110d',
    name: 'Kto na Hel?',
    model: 'Jelcz PR110D',
    level: 3,
    speed: 7,
    seats: 12,
    comfort: 0.8,
    cechy: ['daleki'],
    joke: 'Kierowca pyta raz, a pół autobusu udaje, że śpi.',
    look: look('autobus-kanciasty', 1.2, 1, kolory('#f3ecd8', '#2f6db0', '#f3ecd8', '#d9d2bf'), 'dwa-pasy', {sign: 'HEL'})
  }),
  autobus({
    id: 'sanos',
    name: 'Bałkański Temperament',
    model: 'Sanos S415',
    level: 4,
    speed: 7.5,
    seats: 11,
    comfort: 0.95,
    cechy: ['gorski', 'daleki'],
    joke: 'Pod górę śpiewa, z górki trąbi, a na płaskim się nudzi.',
    look: look('autokar', 1.15, 1, kolory('#efe6cf', '#d8722a', '#efe6cf', '#e2d8bf'), 'dol', {sign: 'USTROŃ'})
  }),
  autobus({
    id: 'busik-tatry',
    name: 'Busik spod Samiuśkich Tater',
    model: 'Mercedes-Benz Sprinter',
    city: 'Zakopane',
    level: 5,
    speed: 8,
    seats: 6,
    comfort: 1.1,
    cechy: ['maly', 'gorski'],
    joke: 'Odjeżdża zaraz, jak się zapełni. Zaraz trwa od rana.',
    look: look('busik', 1, 1, kolory('#f4f4f0', '#2e8b57', '#f4f4f0', '#e4e6e2'), 'skos', {sign: 'ZAKOPANE'})
  }),
  autobus({
    id: 'ikarus-256',
    name: 'Zasłonki i Popielniczka',
    model: 'Ikarus 256',
    level: 6,
    speed: 8,
    seats: 12,
    comfort: 1.2,
    cechy: ['daleki'],
    joke: 'Film na wideo kończy się zawsze dwa przystanki za późno.',
    look: look('autokar', 1.2, 1, kolory('#f6f2e6', '#c8372b', '#c8372b', '#efe8d6'), 'pas', {sign: 'SOPOT'})
  }),

  // --- Łódź ---
  autobus({
    id: 'jelcz-mex',
    name: 'Ogórek z Piotrkowskiej',
    model: 'Jelcz 272 MEX',
    city: 'Łódź',
    level: 2,
    speed: 5.5,
    seats: 12,
    comfort: 0.7,
    joke: 'Riksze go wyprzedzają, ale żadna nie ma tylu miejsc stojących.',
    look: look('ogorek', 1.2, 1, kolory('#f3e6c4', '#b8262c', '#b8262c', '#f3e6c4'), 'dol', {sign: 'BAŁUTY'})
  }),
  autobus({
    id: 'ikarus-lodz',
    name: 'Harmonia z Retkini',
    model: 'Ikarus 280.70',
    city: 'Łódź',
    level: 5,
    speed: 5.5,
    seats: 23,
    comfort: 0.78,
    cechy: ['tlok'],
    joke: 'Gra na osiedlu od piątej rano i nikt nie dzwoni na straż miejską.',
    look: look('autobus-kanciasty', 0.95, 2, kolory('#f6c21a', '#c8202d', '#f6c21a', '#e6dcb8'), 'dol', {
      extras: ['harmonia'],
      sign: 'RETKINIA'
    })
  }),
  autobus({
    id: 'jelcz-m121',
    name: 'Kaloryfer z Teofilowa',
    model: 'Jelcz M121MB',
    city: 'Łódź',
    level: 6,
    speed: 6.5,
    seats: 16,
    comfort: 1,
    joke: 'Grzeje wtedy, kiedy chce, zupełnie jak w bloku.',
    look: look('autobus-kanciasty', 1.25, 1, kolory('#c8202d', '#f6c21a', '#f6c21a', '#e6dcb8'), 'pas', {sign: 'TEOFILÓW'})
  }),
  autobus({
    id: 'volvo-7000',
    name: 'Wiking z Widzewa',
    model: 'Volvo 7000A',
    city: 'Łódź',
    level: 9,
    speed: 6.5,
    seats: 26,
    comfort: 1.05,
    cechy: ['tlok', 'niska'],
    joke: 'Szwed z paszportu, a w dniu derbów jeździ naokoło.',
    look: look('autobus-niski', 1, 2, kolory('#f6c21a', '#c8202d', '#c8202d', '#e9e2c8'), 'skos', {extras: ['harmonia'], sign: 'WIDZEW'})
  }),
  autobus({
    id: 'conecto-lodz',
    name: 'Gwiazda z Janowa',
    model: 'Mercedes-Benz Conecto G',
    city: 'Łódź',
    level: 11,
    speed: 7,
    seats: 26,
    comfort: 1.15,
    cechy: ['tlok', 'niska'],
    joke: 'Gwiazdę nosi na masce, a gwiazdorzy dopiero na rondzie.',
    look: look('autobus-niski', 1, 2, kolory('#c8202d', '#f6c21a', '#23282c', '#f6c21a'), 'dol', {
      extras: ['harmonia', 'klimatyzator'],
      sign: 'JANÓW'
    })
  }),
  autobus({
    id: 'volvo-7900e',
    name: 'Włókniarka na Prąd',
    model: 'Volvo 7900 Electric',
    city: 'Łódź',
    traction: 'elektryczny',
    level: 15,
    speed: 7.5,
    seats: 18,
    comfort: 1.6,
    cechy: ['niska'],
    joke: 'Szumi ciszej niż krosno, a ładuje się na przerwie między zmianami.',
    look: look('autobus-niski', 1.25, 1, kolory('#f6c21a', '#c8202d', '#1c2226', '#f6c21a'), 'fala', {extras: ['baterie'], sign: 'STOKI'})
  }),

  // --- Warszawa ---
  autobus({
    id: 'chausson',
    name: 'Francuz z Nosem',
    model: 'Chausson AH 48',
    city: 'Warszawa',
    level: 2,
    speed: 5.5,
    seats: 11,
    comfort: 0.8,
    joke: 'Przyjechał na odbudowę stolicy i do dziś pyta o bagietki.',
    look: look('ogorek', 1.15, 1, kolory('#b5232b', '#f3e3bd', '#b5232b', '#e6dcc0'), 'pas', {sign: 'WOLA'})
  }),
  autobus({
    id: 'berliet',
    name: 'Paryżanin z Ursynowa',
    model: 'Berliet PR100',
    city: 'Warszawa',
    level: 3,
    speed: 6,
    seats: 14,
    comfort: 0.8,
    joke: 'Licencja przyszła od razu, a części zamienne idą do dziś.',
    look: look('autobus-kanciasty', 1.2, 1, kolory('#c8202d', '#f3e3bd', '#f3e3bd', '#d8d2c4'), 'pas', {sign: 'URSYNÓW'})
  }),
  autobus({
    id: 'jelcz-tukan',
    name: 'Tukan z Bemowa',
    model: 'Jelcz M181MB',
    city: 'Warszawa',
    level: 8,
    speed: 6.5,
    seats: 25,
    comfort: 1,
    cechy: ['tlok', 'niska'],
    joke: 'Dziób ma już na rondzie, a ogon dopiero zamyka drzwi.',
    look: look('autobus-niski', 1, 2, kolory('#c8202d', '#f6d24a', '#c8202d', '#e7e3da'), 'dwa-pasy', {
      extras: ['harmonia'],
      sign: 'BEMOWO'
    })
  }),
  autobus({
    id: 'solbus-lng',
    name: 'Zimna Krew',
    model: 'Solbus SM18 LNG',
    city: 'Warszawa',
    level: 13,
    speed: 7,
    seats: 28,
    comfort: 1.25,
    cechy: ['tlok', 'niska'],
    joke: 'Gaz w zbiorniku ma minus sto sześćdziesiąt, więc w korku się nie gotuje.',
    look: look('autobus-niski', 1, 2, kolory('#c8202d', '#f6d24a', '#23282c', '#c8202d'), 'skos', {
      extras: ['harmonia', 'klimatyzator'],
      sign: 'WILANÓW'
    })
  }),

  // --- Kraków ---
  autobus({
    id: 'scania-krakow',
    name: 'Smok z Niską Podłogą',
    model: 'Scania CN113CLL',
    city: 'Kraków',
    level: 7,
    speed: 6.5,
    seats: 16,
    comfort: 1.1,
    cechy: ['niska'],
    joke: 'Zieje dopiero w maju, za to wózek wjeżdża bez noszenia.',
    look: look('autobus-niski', 1.25, 1, kolory('#f2f4f6', '#1c5fa8', '#1c5fa8', '#dfe4e8'), 'dol', {sign: 'NOWA HUTA'})
  }),
  autobus({
    id: 'jelcz-vero',
    name: 'Obwarzanek na Kółkach',
    model: 'Jelcz M081MB Vero',
    city: 'Kraków',
    level: 8,
    speed: 7,
    seats: 12,
    comfort: 1.2,
    cechy: ['maly', 'niska'],
    joke: 'Krąży wokół Rynku i nikt nie wie, gdzie ma początek.',
    look: look('autobus-niski', 0.95, 1, kolory('#1c5fa8', '#f2f4f6', '#1c5fa8', '#f2f4f6'), 'pas', {sign: 'KAZIMIERZ'})
  }),
  autobus({
    id: 'volvo-hybryda',
    name: 'Centuś Hybrydowy',
    model: 'Volvo 7900A Hybrid',
    city: 'Kraków',
    level: 14,
    speed: 7,
    seats: 28,
    comfort: 1.35,
    cechy: ['tlok', 'niska'],
    joke: 'Prąd z hamowania odkłada na gorsze czasy.',
    look: look('autobus-niski', 1, 2, kolory('#f2f4f6', '#1c5fa8', '#1c2226', '#1c5fa8'), 'fala', {
      extras: ['harmonia', 'baterie'],
      sign: 'RUCZAJ'
    })
  }),

  // --- Śląsk ---
  autobus({
    id: 'jelcz-m11',
    name: 'Bana bez Szyn',
    model: 'Jelcz M11',
    city: 'Katowice',
    level: 4,
    speed: 6,
    seats: 16,
    comfort: 0.78,
    cechy: ['tlok'],
    joke: 'Wiezie na szychtę i z szychty, a na nocnej sam przysypia.',
    look: look('autobus-kanciasty', 1.2, 1, kolory('#f3c51c', '#2457a6', '#f3c51c', '#d8d2c4'), 'pas', {sign: 'SZYCHTA'})
  }),
  autobus({
    id: 'man-tychy',
    name: 'Lew na Gazie',
    model: 'MAN Lion’s City CNG',
    city: 'Tychy',
    level: 12,
    speed: 7,
    seats: 19,
    comfort: 1.3,
    cechy: ['niska'],
    joke: 'Ryczy tylko na pusty zbiornik, a pod górkę mruczy.',
    look: look('autobus-niski', 1.25, 1, kolory('#f3c51c', '#26345c', '#23282c', '#f3c51c'), 'dol', {
      extras: ['klimatyzator'],
      sign: 'PAPROCANY'
    })
  }),

  // --- Gdańsk ---
  autobus({
    id: 'citaro-gdansk',
    name: 'Neptun na Klimie',
    model: 'Mercedes-Benz O530 Citaro',
    city: 'Gdańsk',
    level: 10,
    speed: 7,
    seats: 17,
    comfort: 1.35,
    cechy: ['niska'],
    joke: 'Trójząb wozi w bagażniku, a korek na Grunwaldzkiej bierze falą.',
    look: look('autobus-niski', 1.25, 1, kolory('#f3ead6', '#c4242b', '#c4242b', '#f3ead6'), 'dol', {
      extras: ['klimatyzator'],
      sign: 'WRZESZCZ'
    })
  })
]
