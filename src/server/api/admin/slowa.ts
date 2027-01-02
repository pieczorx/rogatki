import {AUTOS} from '../../../shared/catalog/auta.ts'
import {BUILDINGS} from '../../../shared/catalog/buildings.ts'
import {BRIDGES} from '../../../shared/catalog/mosty.ts'
import {OZDOBY} from '../../../shared/catalog/ozdoby.ts'
import {STOPS} from '../../../shared/catalog/przystanki.ts'
import {ITEMS} from '../../../shared/catalog/rzeczy.ts'
import {STATKI} from '../../../shared/catalog/statki.ts'
import {UPGRADES} from '../../../shared/catalog/upgrades.ts'
import {VEHICLES} from '../../../shared/catalog/vehicles.ts'
import {WIADUKTY} from '../../../shared/catalog/wiadukty.ts'
import {PORY, WYZWANIA} from '../../../shared/cele/czasowe.ts'
import {KAMIENIE} from '../../../shared/cele/kamienie.ts'
import {CELE as DALSZE, DOKLADKI} from '../../../shared/cele/lista.ts'
import {UKRYTE} from '../../../shared/cele/ukryte.ts'
import {GOALS, type Stat} from '../../../shared/goals.ts'
import {typWezla} from '../../../shared/wezly.ts'
import {KANALY} from '../../analityka/gosc.ts'
import type {Powod} from '../../analityka/wpisy.ts'
import type {Game} from '../../game.ts'
import {type Html, html} from './html.ts'

/** Ludzkie nazwy tego, co w bazie statystyk leży jako krótki klucz. Nieznany klucz pokazuje się taki, jaki jest. */

const ZDARZENIA: Record<string, string> = {
  postac: 'nowa postać',
  cel: 'cel',
  poziom: 'poziom',
  pierwszy: 'pierwszy raz',
  zbudowano: 'budowa',
  kupiono: 'zakup w grze',
  ulepszono: 'ulepszenie',
  zatrudniono: 'praca dla kogoś',
  zburzono: 'rozbiórka',
  misja: 'misja',
  kraksa: 'kraksa',
  odmowa: 'odmowa',
  czat: 'czat',
  sms: 'SMS',
  konto: 'nowe konto',
  logowanie: 'logowanie',
  'bez-konta': 'chęć zakupu bez konta',
  kasa: 'otwarta kasa',
  zamowienie: 'zamówienie',
  zakup: 'wpłata',
  zwrot: 'zwrot',
  spor: 'spór',
  porzucone: 'porzucona płatność',
  bilet: 'bilet miesięczny',
  usunieta: 'usunięta postać'
}
export const zdarzenieTekstem = (nazwa: string): string => {
  const zwykla = nazwa.replace(/-probny$/, '')
  return `${ZDARZENIA[zwykla] ?? zwykla}${zwykla === nazwa ? '' : ' (próba)'}`
}

const SLOWA: Record<string, string> = {
  droga: 'droga',
  dzialka: 'działka',
  semafor: 'semafor',
  trakcja: 'trakcja',
  siec: 'sieć nad jezdnią',
  tor: 'tor',
  stacja: 'przystanek',
  pojazd: 'pojazd',
  linia: 'linia, którą da się jechać',
  pasazer: 'pasażer',
  budynek: 'budynek',
  auto: 'auto',
  statek: 'statek',
  maszynista: 'maszynista',
  most: 'most',
  wiadukt: 'wiadukt',
  wezel: 'węzeł',
  zderzenie: 'zderzenie pociągów',
  rozjechany: 'ktoś wpadł pod pojazd',
  'tor:rail': 'tor kolejowy',
  'tor:tram': 'tor tramwajowy',
  'stacja:rail': 'przystanek kolejowy',
  'stacja:tram': 'przystanek tramwajowy',
  'stacja:bus': 'przystanek autobusowy',
  'stacja:woda': 'przystań',
  baner: 'baner',
  'baner-dalej': 'przedłużenie banera',
  'bez-reklam': 'gra bez reklam',
  bilet: 'bilet co miesiąc',
  'bilet-raz': 'bilet na jeden miesiąc',
  'bilet-dalej': 'odnowienie biletu',
  mail: 'kod na e-mail',
  haslo: 'e-mail i hasło',
  google: 'Google',
  facebook: 'Facebook'
}
const KATALOGI: Record<string, {get(id: string): {name: string} | undefined}> = {
  most: BRIDGES,
  wiadukt: WIADUKTY,
  ozdoba: OZDOBY,
  wagon: VEHICLES,
  // Pod tym samym kluczem leżą kupione pojazdy i ulepszenia do nich
  pojazd: {get: id => VEHICLES.get(id) ?? UPGRADES.find(u => u.id === id)},
  auto: AUTOS,
  statek: STATKI,
  rzecz: ITEMS,
  stacja: STOPS,
  wezel: {get: typWezla}
}
const CELE = new Map<string, string>([
  ...[...GOALS, ...DALSZE].map(c => [c.id, c.text] as const),
  ...Object.entries(WYZWANIA).map(([id, w]) => [`wyzwanie:${id}`, `wyzwanie: ${w.text}`] as const),
  ...Object.entries(UKRYTE).map(([id, u]) => [`ukryty:${id}`, `ukryty cel: ${u.nazwa}`] as const),
  ...Object.values(PORY).flatMap(lista => lista.map(c => [`pora:${c.id}`, c.text] as const)),
  ['tydzien', 'nagroda za cel tygodnia'],
  ['gmina', 'zamówienie gminy'],
  ['koniec', 'po głównej liście']
])
export function celTekstem(id: string): string {
  if (id.startsWith('po:')) return 'po głównej liście'
  const stat = id.slice(id.indexOf(':') + 1) as Stat
  const reszta = id.startsWith('kamien:') ? KAMIENIE[stat]?.nazwa : id.startsWith('dokladka:') ? DOKLADKI[stat]?.text : undefined
  return CELE.get(id) ?? (reszta ? `${id.slice(0, id.indexOf(':'))}: ${reszta}` : id)
}

/** Typ rzeczy zapisany przez analityka/czynnosci.ts, na przykład „auto:maluch” */
export function rzeczTekstem(co: string): string {
  if (SLOWA[co]) return SLOWA[co]
  const i = co.indexOf(':')
  const nazwa = i < 0 ? BUILDINGS.get(co)?.name : KATALOGI[co.slice(0, i)]?.get(co.slice(i + 1))?.name
  return nazwa ?? co
}

/** Co się stało z biletem; `koniec:…` to powody z abonament.ts */
const BILET: Record<string, string> = {
  kod: 'użyty kod',
  dar: 'prezent od nas',
  rezygnacja: 'rezygnacja z odnawiania',
  powrot: 'odnawianie włączone z powrotem',
  odstapienie: 'odstąpienie od umowy',
  'odmowa-banku': 'bank odmówił opłaty',
  wygasl: 'bilet się skończył',
  'koniec:zalega': 'koniec, bo bank dalej odmawiał',
  'koniec:stripe': 'koniec z panelu Stripe',
  'koniec:zwrot': 'koniec po zwrocie pieniędzy',
  'koniec:spor': 'koniec przez spór w banku',
  'koniec:konto': 'koniec z usuniętym kontem',
  'koniec:drugi': 'drugi abonament tej samej osoby',
  'koniec:bez-gracza': 'koniec, bo nie ma już gracza'
}
export const biletTekstem = (co: string): string => BILET[co] ?? co

/** Jednym zdaniem, czego dotyczyło zdarzenie */
export function opisZdarzenia(nazwa: string, co: string): string {
  if (nazwa === 'cel') return celTekstem(co)
  if (nazwa === 'odmowa') return odmowaTekstem(co).powod
  if (nazwa.replace(/-probny$/, '') === 'bilet') return biletTekstem(co)
  if (nazwa === 'misja') return co.replace(':', ', ')
  return co && rzeczTekstem(co)
}

/** W bazie leży „czynność|zdanie, które zobaczył gracz”, z pustym miejscem tam, gdzie gra wstawia liczbę albo imię */
export function odmowaTekstem(co: string): {czynnosc: string; powod: string} {
  const i = co.indexOf('|')
  return {czynnosc: co.slice(0, Math.max(0, i)), powod: co.slice(i + 1).replaceAll(/\{[^{}]*\}/g, '…')}
}

export const kanalTekstem = (kanal: string): string => (Object.hasOwn(KANALY, kanal) ? KANALY[kanal as keyof typeof KANALY] : kanal)

const POWODY: Record<Powod, string> = {
  zamknieta: 'zamknięta karta',
  cisza: 'zniknął internet',
  sama: 'wyjście z gry',
  blad: 'błąd połączenia',
  'druga-karta': 'gra otwarta w drugiej karcie',
  wylogowana: 'wylogowanie',
  restart: 'nowa wersja gry',
  awaria: 'awaria serwera',
  inny: 'inny powód'
}
export const powodTekstem = (powod: string | null): string => POWODY[powod as Powod] ?? powod ?? ''

const PANELE: Record<string, string> = {
  stacja: 'Przystanek',
  sklep: 'Sklep z pojazdami',
  pociag: 'Pojazd',
  pociagi: 'Moje pojazdy',
  miasto: 'Miasto',
  przejazd: 'Przejazd',
  budynki: 'Budynki do postawienia',
  surowce: 'Surowce',
  finanse: 'Zarobki',
  mapa: 'Mapa',
  mam: 'Gdzie stoją moje rzeczy',
  postac: 'Postać',
  ranking: 'Ranking',
  cele: 'Cele',
  poziom: 'Poziom',
  ustawienia: 'Ustawienia',
  zlecenia: 'Zlecenia',
  album: 'Album',
  sekrety: 'Dziennik sekretów',
  garaz: 'Garaż',
  bar: 'Bar na promie',
  kalendarz: 'Kalendarz',
  prezent: 'Prezent',
  dzialka: 'Działka',
  budynek: 'Budynek',
  kram: 'Sklep',
  auto: 'Auto',
  auta: 'Moje auta',
  salon: 'Salon aut',
  serwis: 'Warsztat',
  telefon: 'Telefon',
  plecak: 'Plecak',
  kompas: 'Kompas',
  ozdoby: 'Ozdoby',
  ozdoba: 'Jedna ozdoba',
  baner: 'Baner',
  bilet: 'Bilet miesięczny',
  stocznia: 'Stocznia',
  statek: 'Statek',
  statki: 'Moje statki',
  misje: 'Misje',
  sklepy: 'Lista sklepów',
  nowosci: 'Co nowego',
  konto: 'Konto',
  powrot: 'Co się działo pod nieobecność',
  reklamy: 'Reklamy',
  prywatnosc: 'Prywatność',
  kasa: 'Kasa',
  butik: 'Butik',
  drogi: 'Drogi',
  mosty: 'Mosty',
  przystanki: 'Katalog przystanków',
  wiki: 'Wiki w grze'
}
export const panelTekstem = (panel: string): string => PANELE[panel] ?? panel

/** Imię postaci z odnośnikiem do wszystkiego, co o niej wiadomo; statystyki znają sam numer */
export const graczHtml = (g: Game, id: number | null): Html =>
  id === null ? html`–` : html`<a href="/admin/gracze?id=${id}">${g.world.players.get(id)?.name ?? `nr ${id}`}</a>`
export const graczTekstem = (g: Game, id: number | null): string =>
  id === null ? '' : `${g.world.players.get(id)?.name ?? 'nie ma już tego gracza'} (nr ${id})`
