import type {Texts} from '../typy.ts'
import type {Say} from './slowa.ts'

interface Measure {
  name: Texts
  /** Obok nazwy miary */
  show: (say: Say, n: number) => string
  /** Sama, bez nazwy obok, gdy z liczby nie widać, o co chodzi */
  full?: (say: Say, n: number) => string
  /** Lepiej mieć mniej: cena albo czas, po którym coś się zwróci */
  less?: true
  /** Więcej ani mniej nie znaczy lepiej */
  equal?: true
  /** Pasek od zera do najlepszego w dziale; przy cenie i poziomie nic by nie znaczył */
  bar?: true
}

const tiles: Texts = {en: '{n} {n|tile|tiles}', pl: '{n} {n|pole|pola|pól}'}
const count = (say: Say, n: number): string => say.number(n)
const percent = (say: Say, n: number): string => `${say.number(n)}%`

/** Wszystko, co da się w grze zmierzyć. Z tego powstają sortowanie, paski i tabele porównań. */
export const MEASURES = {
  cena: {
    name: {en: 'Price', pl: 'Cena'},
    show: (say, n) => (n ? say.zl(n) : say({en: 'Free', pl: 'Za darmo'})),
    less: true
  },
  'cena-pola': {name: {en: 'Price per tile', pl: 'Cena za pole'}, show: (say, n) => say.zl(n), less: true},
  poziom: {name: {en: 'Level', pl: 'Poziom'}, show: (say, n) => say.number(n), less: true},
  predkosc: {name: {en: 'Top speed', pl: 'Prędkość'}, show: (say, n) => `${say.number(n)} km/h`, bar: true},
  limit: {name: {en: 'Speed limit', pl: 'Ograniczenie'}, show: (say, n) => `${say.number(n)} km/h`, bar: true},
  przyczepnosc: {
    name: {en: 'Speed your car keeps', pl: 'Ile prędkości zostaje'},
    show: percent,
    full: (say, n) => say({en: 'cars keep {n}% of their speed', pl: 'autu zostaje {n}% prędkości'}, {n}),
    bar: true
  },
  miejsca: {
    name: {en: 'Seats', pl: 'Miejsca'},
    show: count,
    full: (say, n) => say({en: '{n} {n|seat|seats}', pl: '{n} {n|miejsce|miejsca|miejsc}'}, {n}),
    bar: true
  },
  pojemnosc: {
    name: {en: 'Platform holds', pl: 'Mieści osób'},
    show: count,
    full: (say, n) => say({en: 'holds {n} {n|person|people}', pl: 'mieści {n} {n|osobę|osoby|osób}'}, {n}),
    bar: true
  },
  auta: {
    name: {en: 'Cars', pl: 'Auta'},
    show: count,
    full: (say, n) => say({en: '{n} {n|car|cars}', pl: '{n} {n|auto|auta|aut}'}, {n}),
    bar: true
  },
  dojscie: {
    name: {en: 'People come from', pl: 'Ludzie przyjdą z'},
    show: (say, n) => say({en: '{n} tiles away', pl: '{n} pól'}, {n}),
    full: (say, n) => say({en: 'people come from {n} tiles away', pl: 'ludzie przyjdą z {n} pól'}, {n}),
    bar: true
  },
  peron: {name: {en: 'Platform length', pl: 'Długość peronu'}, show: (say, n) => say(tiles, {n}), bar: true},
  wsiadanie: {
    name: {en: 'Faster boarding', pl: 'Szybsze wsiadanie'},
    show: (say, n) => `+${say.number(n)}%`,
    full: (say, n) => say({en: 'boarding {n}% faster', pl: 'wsiadanie o {n}% szybsze'}, {n}),
    bar: true
  },
  bilet: {name: {en: 'Fare', pl: 'Bilet'}, show: (say, n) => `× ${say.number(n)}`, bar: true},
  uciag: {
    name: {en: 'Pulls', pl: 'Uciągnie'},
    show: (say, n) => say({en: '{n} {n|carriage|carriages}', pl: '{n} {n|wagon|wagony|wagonów}'}, {n}),
    full: (say, n) => say({en: 'pulls {n} {n|carriage|carriages}', pl: 'uciągnie {n} {n|wagon|wagony|wagonów}'}, {n}),
    bar: true
  },
  ladunek: {
    name: {en: 'Load', pl: 'Ładowność'},
    show: (say, n) => say({en: '{n} {n|unit|units}', pl: '{n} {n|sztuka|sztuki|sztuk}'}, {n}),
    bar: true
  },
  // Po polsku ułamek ma swoją formę: 1,6 pola
  dlugosc: {
    name: {en: 'Length', pl: 'Długość'},
    show: (say, n) => (Number.isInteger(n) ? say(tiles, {n}) : say({en: '{n} tiles', pl: '{n} pola'}, {n})),
    equal: true
  },
  zryw: {
    name: {en: 'Acceleration', pl: 'Zryw'},
    show: (say, n) => say({en: '+{n} km/h a second', pl: '+{n} km/h na sekundę'}, {n}),
    bar: true
  },
  zasieg: {name: {en: 'Range', pl: 'Zasięg'}, show: (say, n) => `${say.number(n)} km`, bar: true},
  bagaznik: {
    name: {en: 'Boot', pl: 'Bagażnik'},
    show: (say, n) => say({en: '{n} {n|unit|units}', pl: '{n} {n|sztuka|sztuki|sztuk}'}, {n}),
    bar: true
  },
  czynsz: {
    name: {en: 'Income', pl: 'Dochód'},
    show: (say, n) => say({en: '{n:zl}/min', pl: '{n:zl}/min'}, {n}),
    bar: true
  },
  zwrot: {name: {en: 'Pays for itself in', pl: 'Zwraca się w'}, show: (say, n) => `${say.number(Math.round(n))} min`, less: true},
  lokatorzy: {
    name: {en: 'Residents', pl: 'Lokatorzy'},
    show: count,
    full: (say, n) => say({en: '{n} {n|resident|residents}', pl: '{n} {n|lokator|lokatorów|lokatorów}'}, {n}),
    bar: true
  },
  goscie: {name: {en: 'Visitors', pl: 'Goście'}, show: (say, n) => say({en: '{n}/min', pl: '{n}/min'}, {n}), bar: true},
  okolica: {name: {en: 'Nicer neighbourhood', pl: 'Lepsza okolica'}, show: (say, n) => `+${say.number(n)}%`, bar: true},
  etaty: {
    name: {en: 'Jobs', pl: 'Etaty'},
    show: count,
    full: (say, n) => say({en: '{n} {n|job|jobs}', pl: '{n} {n|etat|etaty|etatów}'}, {n}),
    bar: true
  },
  rozmiar: {name: {en: 'Footprint', pl: 'Rozmiar'}, show: (_, n) => `${n}×${n}`, less: true},
  przeslo: {name: {en: 'Longest span', pl: 'Najdłuższe przęsło'}, show: (say, n) => say(tiles, {n}), bar: true},
  cieplo: {name: {en: 'Warmth', pl: 'Ciepło'}, show: percent, bar: true, equal: true},
  deszcz: {name: {en: 'Damp', pl: 'Wilgoć'}, show: percent, bar: true, equal: true},
  dlugosc_cm: {name: {en: 'Record', pl: 'Rekord'}, show: (say, n) => `${say.number(n)} cm`, bar: true},
  walka: {name: {en: 'Fight', pl: 'Walka'}, show: percent, bar: true}
} as const satisfies Record<string, Measure>

export type MeasureId = keyof typeof MEASURES
export const measureOf = (id: MeasureId): Measure => MEASURES[id]
