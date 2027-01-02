import {buildingType, type BuildingType, type EffectKind} from './catalog/buildings.ts'
import {SHELVES} from './catalog/rzeczy.ts'
import {GOODS} from './catalog/types.ts'
import {APPEAL_REACH, appealOf, customersOf, tradeOf, wOkolicy} from './czynsz.ts'
import {TRADERS} from './handel.ts'
import {msg, type Said} from './i18n/tlumacz.ts'
import {hasMargin, isDealer} from './jazda.ts'
import {SERVICES} from './serwis.ts'
import {effectText} from './skutki-budynkow.ts'
import {zajezdnia} from './zajezdnie.ts'
import {isQuay, isYard} from './zegluga.ts'
import {ochronaOd, opisOchrony, STACJA_METEO} from './zywioly.ts'

/**
 * Co budynek daje i kto za niego płaci. Jedno źródło dla półki, podglądu przy stawianiu i panelu budynku, a test pilnuje, żeby każdy
 * budynek z katalogu miał tu coś do powiedzenia. Zdania opisują to, co serwer naprawdę liczy, więc nowe działanie budynku zaczyna się
 * od kodu, a kończy dopisaniem pozycji w `skutkiOf`.
 */

/** `towar`: pieniędzy sam nie przynosi, ale robi to, za co ktoś zapłaci */
export type Plakietka = 'zarabia' | 'towar' | 'nie'

/** Na kogo działa koło zasięgu; po tym podgląd wie, co w nim zaznaczyć i policzyć */
export type NaKogo = 'domy' | 'twoje-domy' | 'wszystko' | 'przystanki' | 'tory' | 'auta' | 'statki' | 'ludzie'

export interface Zasieg {
  /** Ile pól od ściany */
  r: number
  na: NaKogo
}

export interface Skutek {
  id: string
  text: Said
  zasieg?: Zasieg
}

export interface CoDaje {
  plakietka: Plakietka
  /** Kto za to płaci, a gdy nikt, to po co to stoi */
  placi: Said
  /** Co jeszcze z niego jest, od najważniejszego */
  skutki: readonly Skutek[]
  /** Nie zarabia i na nic nie działa */
  ozdoba: boolean
}

export const NAPIS_PLAKIETKI: Readonly<Record<Plakietka, Said>> = {
  zarabia: msg('zarabia'),
  towar: msg('robi towar'),
  nie: msg('nie zarabia')
}

const KOGO: Partial<Record<EffectKind, NaKogo>> = {
  leczenie: 'ludzie',
  nauka: 'twoje-domy',
  sprzatanie: 'tory',
  ochrona: 'auta',
  maszynisci: 'przystanki',
  kurier: 'domy'
}

/** O ile procent podniesie czynsz domowi tuż obok, w którym do tej pory nie było niczego */
export function podnosiCzynsz(type: BuildingType): number {
  const o = {mood: 0, park: false, sklep: false, stacja: false, cud: false}
  wOkolicy(o, type, 0)
  return Math.round((appealOf(o) - 1) * 100)
}

function skutkiOf(type: BuildingType): Skutek[] {
  const out: Skutek[] = []
  const {effect, id} = type
  if (effect) {
    const na = KOGO[effect.kind]
    out.push({id: effect.kind, text: effectText(effect), ...(na && {zasieg: {r: effect.reach, na}})})
  }
  const chroni = opisOchrony(id)
  if (chroni) out.push({id: 'pogoda', text: chroni, zasieg: {r: ochronaOd(id)?.r ?? STACJA_METEO.r, na: 'wszystko'}})
  if (type.swiatlo)
    out.push({
      id: 'swiatlo',
      text: msg('W promieniu {n} pól żadna pogoda nie spowalnia statków.', {n: type.swiatlo}),
      zasieg: {r: type.swiatlo, na: 'statki'}
    })
  if (TRADERS[id]) out.push({id: 'kraina', text: msg('Sprzedaje to, z czego słynie ta kraina.')})
  if (zajezdnia(id)) out.push({id: 'zajezdnia', text: msg('Tu kupisz pojazdy bez dopłaty za dowóz.')})
  if (SERVICES[id]) out.push({id: 'serwis', text: msg('{usluga}: to zrobisz tu swojemu autu.', {usluga: msg(SERVICES[id].name)})})
  if (isYard(id)) out.push({id: 'stocznia', text: msg('Tu kupisz i naprawisz statki.')})
  else if (isQuay(id)) out.push({id: 'nabrzeze', text: msg('Zacumujesz tu i zatankujesz statek.')})
  else if (isDealer(id) || SHELVES[id]?.length)
    out.push({
      id: 'zakupy',
      text: hasMargin(type) ? msg('Gracze robią tu zakupy, a ty ustalasz swoją prowizję.') : msg('Można tu wejść na zakupy.')
    })
  const n = podnosiCzynsz(type)
  if (n)
    out.push({
      id: 'czynsz',
      text: msg('Domy do {r} pól stąd płacą do {n}% wyższy czynsz.', {r: APPEAL_REACH, n}),
      zasieg: {r: APPEAL_REACH, na: 'domy'}
    })
  if (type.visitors && tradeOf(type) !== 'turysci')
    out.push({
      id: 'goscie',
      text: msg('Przyciąga {n} {n|gościa|gości|gości} na minutę, więc przystanek obok ma kogo wozić.', {n: type.visitors})
    })
  if (type.premia && type.needs)
    out.push({
      id: 'premia',
      text: msg('Gdy masz na składzie {co}, zarabia o {n}% więcej.', {co: msg(GOODS[type.needs[0]!].name), n: type.premia * 100})
    })
  return out
}

function placiOf(type: BuildingType, skutki: readonly Skutek[]): Pick<CoDaje, 'plakietka' | 'placi'> {
  switch (tradeOf(type)) {
    case 'mieszkania':
      return {plakietka: 'zarabia', placi: msg('Czynsz płacą lokatorzy. Park, sklep i przystanek obok go podnoszą.')}
    case 'uslugi':
      return {
        plakietka: 'zarabia',
        placi: msg('Płacą klienci z miejscowości. Do kompletu trzeba {n} {n|osoby|osób|osób} i pełnej obsady.', {
          n: Math.max(1, Math.round(customersOf(type)))
        })
      }
    case 'turysci':
      return {plakietka: 'zarabia', placi: msg('Płacą goście, których przywiozą pojazdy. Bez nich trafi tu co siódmy.')}
    case 'wiatr':
      return {plakietka: 'zarabia', placi: msg('Płaci sieć za prąd: im mocniej wieje, tym więcej.')}
    case null:
  }
  if (type.fuel)
    return {
      plakietka: 'zarabia',
      placi:
        type.fuel === 'benzyna'
          ? msg('Płacą kierowcy, także ci z miasteczka. Paliwo trzeba tu dowozić.')
          : msg('Płacą inni gracze: z każdego tankowania masz prowizję.')
    }
  if (type.makes) {
    const co = {co: msg(GOODS[type.makes].name)}
    return {
      plakietka: 'towar',
      placi: type.needs
        ? msg('Czynszu nie ma. Z dowiezionych towarów robi nowy: {co}. Płaci ten, kto go kupi.', co)
        : msg('Czynszu nie ma. Wydobywa: {co}. Płaci ten, kto to kupi.', co)
    }
  }
  if (type.magazyn) return {plakietka: 'nie', placi: msg('Czynszu nie ma. Trzyma towar, z którego budujesz i handlujesz.')}
  if (!skutki.length) return {plakietka: 'nie', placi: msg('Stoi dla ozdoby. Nie zarabia, za to ładnie wygląda.')}
  return {plakietka: 'nie', placi: msg('Nikt za to nie płaci, ale korzysta okolica.')}
}

const znane = new Map<string, CoDaje>()
export function coDaje(id: string): CoDaje {
  let c = znane.get(id)
  if (!c) {
    const type = buildingType(id)
    const skutki = skutkiOf(type)
    const placi = placiOf(type, skutki)
    c = {...placi, skutki, ozdoba: placi.plakietka === 'nie' && !skutki.length && !type.magazyn}
    znane.set(id, c)
  }
  return c
}
/** To koło rysuje się przy stawianiu: pierwsze, bo skutki idą od najważniejszego */
export const zasiegOf = (id: string): Zasieg | undefined => coDaje(id).skutki.find(s => s.zasieg)?.zasieg
