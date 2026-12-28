import type {Texts} from '../typy.ts'

export type Board = 'majatek' | 'poziom' | 'ludzie' | 'dochod' | 'miasta'
export type Live = 'gracze' | 'pociagi' | 'dzialki' | 'pasazerowie'

/** Serwer nie ma słowników, więc te napisy zna w każdym języku od razu. `{n}` odmienia się jak w grze. */
export const BOARDS: Record<Board, {name: Texts; what: Texts; row: Texts}> = {
  majatek: {
    name: {en: 'Deepest pockets', pl: 'Najgłębsze kieszenie'},
    what: {en: 'Cash in hand. Debts to friends do not count.', pl: 'Gotówka przy sobie. Długi u znajomych się nie liczą.'},
    row: {en: '{n:zl}', pl: '{n:zl}'}
  },
  poziom: {
    name: {en: 'Most experienced', pl: 'Najwięcej doświadczenia'},
    what: {en: 'Highest level. Grey hair included.', pl: 'Najwyższy poziom. Siwe włosy w cenie.'},
    row: {en: 'Level {n}', pl: 'Poziom {n}'}
  },
  ludzie: {
    name: {en: 'Best carriers', pl: 'Najlepsi przewoźnicy'},
    what: {en: 'Passengers delivered. Mostly to the right station.', pl: 'Dowiezieni pasażerowie. Zwykle na właściwą stację.'},
    row: {en: '{n} {n|passenger|passengers}', pl: '{n} {n|pasażer|pasażerów|pasażerów}'}
  },
  dochod: {
    name: {en: 'Biggest landlords', pl: 'Najwięksi kamienicznicy'},
    what: {en: 'Income from buildings, every minute, even asleep.', pl: 'Dochód z budynków, co minutę, także przez sen.'},
    row: {en: '{n:zl}/min', pl: '{n:zl}/min'}
  },
  miasta: {
    name: {en: 'Mayors', pl: 'Burmistrzowie'},
    what: {en: 'People who live in their towns and know whom to blame.', pl: 'Tylu mieszkańców wie, do kogo mieć pretensje.'},
    row: {en: '{n} {n|resident|residents}', pl: '{n} {n|mieszkaniec|mieszkańców|mieszkańców}'}
  }
}

export const LIVE: Record<Live, Texts> = {
  gracze: {en: '{n|person playing now|people playing now}', pl: '{n|osoba gra teraz|osoby grają teraz|osób gra teraz}'},
  pociagi: {en: '{n|train on the move|trains on the move}', pl: '{n|pociąg w drodze|pociągi w drodze|pociągów w drodze}'},
  dzialki: {
    en: '{n|plot with an owner|plots with an owner}',
    pl: '{n|działka ma właściciela|działki mają właściciela|działek ma właściciela}'
  },
  pasazerowie: {
    en: '{n|passenger delivered|passengers delivered}',
    pl: '{n|dowieziony pasażer|dowiezieni pasażerowie|dowiezionych pasażerów}'
  }
}

export const RANKING = {
  heading: {en: 'Top players', pl: 'Najlepsi gracze'},
  title: {en: 'Top players: the live ranking', pl: 'Najlepsi gracze: ranking na żywo'},
  description: {
    en: 'The live ranking straight from the server: who has the most money, the highest level, the most passengers, the best rent and the biggest towns.',
    pl: 'Ranking na żywo prosto z serwera: kto ma najwięcej pieniędzy, najwyższy poziom, najwięcej pasażerów, najlepszy czynsz i największe miasta.'
  },
  lead: {
    en: 'Straight from the server, refreshed every 20 seconds. Nobody can be bribed.',
    pl: 'Prosto z serwera, co 20 sekund od nowa. Nie da się nikogo przekupić.'
  },
  now: {en: 'playing now', pl: 'gra teraz'},
  free: {en: 'This spot is free', pl: 'To miejsce jest wolne'},
  emptyTitle: {en: 'The podium is empty', pl: 'Podium jest puste'},
  empty: {
    en: 'Nobody has earned a single złoty yet. Whoever sells the first ticket today goes down in history as number one. And as number two and three.',
    pl: 'Nikt nie zarobił jeszcze ani złotówki. Kto dziś sprzeda pierwszy bilet, przejdzie do historii jako numer jeden. I jako numer dwa i trzy.'
  },
  joinTitle: {en: 'Your name would look good here', pl: 'Twój nick by tu pasował'},
  join: {
    en: 'No account, no download. You get a handcar and 800 zł, the rest is up to you.',
    pl: 'Bez konta i bez instalowania. Dostajesz drezynę i 800 zł, a dalej to już twoja sprawa.'
  },
  guides: {en: 'How to climb', pl: 'Jak się tu dostać'}
} as const satisfies Record<string, Texts>
