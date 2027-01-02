import {goalAt} from '../../shared/goals.ts'
import {TOOL_LEVEL} from '../../shared/balance.ts'
import {WIADUKT_LIST} from '../../shared/catalog/wiadukty.ts'
import type {PATHS} from '../../shared/i18n/adresy.ts'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {RAZEM_S} from '../../shared/misje.ts'
import type {TrackError} from '../../shared/rail.ts'
import {type Panel, ui} from '../state.ts'
import {MAKIETKI} from './makietki.ts'

/**
 * „Jak to działa?”: rzeczy, których nikt nie zgadnie bez pytania. Jedna ruchoma makietka i najwyżej dwa zdania.
 * Nowe objaśnienie to wpis tutaj, makietka w `makietki.ts` i angielski tekst. Zasady są w docs/KLIENT.md.
 * Gdy wystarczy lepszy napis na przycisku albo podpowiedź przy odmowie, popraw napis i nie dodawaj wpisu.
 */
export interface Objasnienie {
  id: string
  /** Do 40 znaków */
  tytul: string
  /** Najwyżej dwa zdania i 170 znaków: po co to jest i co zrobić */
  opis: string
  makietka: keyof typeof MAKIETKI
  /** Gdzie stoi znak zapytania. Narzędzie to przycisk z półki, grupa węzła, `wiadukt`, `dwa-tory`, `zajezdnia`, `zloze`, `materialy` albo `budynek:<rodzaj>`. */
  gdzie: readonly (
    | `narzedzie:${string}`
    | `panel:${Panel['kind']}`
    | `blad:${TrackError}`
    | 'panel:przejazd-tramwaju'
    | 'misja:gest-razem'
    | 'wedka'
  )[]
  /** Pokazuje się też samo, raz w życiu, gdy ktoś pierwszy raz tu trafi. Funkcja mówi, czy to już dobra chwila. */
  samo?: () => boolean
  /** Poradnik dla ciekawych */
  wiki: Extract<keyof typeof PATHS, `wiki/${string}`>
}

const zawsze = (): boolean => true
const odCelu = (cel: string) => (): boolean => (ui.me?.goal ?? 0) >= goalAt(cel)

export const OBJASNIENIA: readonly Objasnienie[] = [
  {
    id: 'mijanka',
    tytul: tr('Dwa pociągi na jednym torze'),
    opis: tr('Jeden zjeżdża na bok i czeka, aż drugi przejedzie. Postaw mijankę w połowie drogi między przystankami.'),
    makietka: 'mijanka',
    gdzie: ['narzedzie:mijanka'],
    samo: zawsze,
    wiki: 'wiki/mijanki'
  },
  {
    id: 'semafor',
    tytul: tr('Za semafor wjeżdża jeden pociąg'),
    opis: tr('Następny czeka na zielone, aż odcinek będzie pusty. Semafor widzą tylko pociągi jadące zgodnie ze strzałką.'),
    makietka: 'semafor',
    gdzie: ['narzedzie:semafor'],
    samo: zawsze,
    wiki: 'wiki/semafory'
  },
  {
    id: 'znak',
    tytul: tr('Tym torem tylko w jedną stronę'),
    opis: tr(
      'Strzałka działa na całym odcinku od zwrotnicy do zwrotnicy. Postaw ją na pętli albo na jednym z dwóch torów, a w ręku obróć.'
    ),
    makietka: 'znakKierunku',
    gdzie: ['narzedzie:znak'],
    samo: zawsze,
    wiki: 'wiki/semafory'
  },
  {
    id: 'tunel',
    tytul: tr('Tunel robi się sam'),
    opis: tr('Od poziomu {n} prowadź zwykły tor prosto przez górę. Wcześniej trzeba ją objechać.', {n: TOOL_LEVEL.tunel}),
    makietka: 'tunel',
    gdzie: ['blad:brak-tuneli', 'narzedzie:tory'],
    wiki: 'wiki/tunele-i-trakcja'
  },
  {
    id: 'wiadukt',
    tytul: tr('Wiadukt stoi obok mostów'),
    opis: tr(
      'Postaw go nad drogą, torem albo rzeką, a potem poprowadź po nim tor, drogę albo chodnik. Każda rampa zajmuje co najmniej {n} pól.',
      {n: Math.min(...WIADUKT_LIST.map(w => w.rampa))}
    ),
    makietka: 'wiadukt',
    gdzie: ['narzedzie:wiadukt'],
    wiki: 'wiki/wiadukty'
  },
  {
    id: 'dwa-tory',
    tytul: tr('Dwa tory, czyli koniec czekania'),
    opis: tr('Każdy kierunek ma swój tor, a przejazdy między nimi robią się same. Z semaforami pociągi trzymają się prawej strony.'),
    makietka: 'dwaTory',
    gdzie: ['narzedzie:dwa-tory'],
    wiki: 'wiki/mijanki'
  },
  {
    id: 'maszynista',
    tytul: tr('Maszynista jeździ za ciebie'),
    opis: tr('Zakładka Kurs sama układa trasę po twoich torach. Zatrudnij kogoś, a pociąg zarobi też wtedy, gdy ty budujesz.'),
    makietka: 'maszynista',
    gdzie: ['panel:pociag', 'panel:pociagi'],
    samo: odCelu('maszynista'),
    wiki: 'wiki/maszynisci'
  },
  {
    id: 'przystanki',
    tytul: tr('Gdzie postawić drugi przystanek'),
    opis: tr('Przy domach w następnej wsi, na tym samym torze. Im dalej jadą ludzie, tym więcej płacą za bilet.'),
    makietka: 'dwaPrzystanki',
    gdzie: ['narzedzie:stacja', 'panel:stacja'],
    wiki: 'wiki/stacje'
  },
  {
    id: 'rodzaje-przystankow',
    tytul: tr('Który przystanek wybrać'),
    opis: tr(
      'Nie ma najlepszego: jeden mieści długi skład, inny ściąga turystów albo zarabia w kiosku. Potem przebudujesz go w jego panelu.'
    ),
    makietka: 'rodzajePrzystankow',
    gdzie: ['panel:przystanki'],
    wiki: 'wiki/stacje'
  },
  {
    id: 'przejazd',
    tytul: tr('Po co lepszy przejazd'),
    opis: tr('Auta utykają na torach, a rachunek za stłuczkę dostajesz ty. Każdy stopień zmniejsza ryzyko, wiadukt aż do zera.'),
    makietka: 'przejazd',
    gdzie: ['panel:przejazd'],
    samo: zawsze,
    wiki: 'wiki/przejazdy'
  },
  {
    id: 'przejazd-tramwaju',
    tytul: tr('Po co rogatki przy tramwaju'),
    opis: tr('Auta stają wcześniej, więc tramwaj nie musi tu zwalniać. Jeden zakup obejmuje oba tory i wszystkie pasy.'),
    makietka: 'rogatkiTramwaju',
    gdzie: ['panel:przejazd-tramwaju'],
    samo: zawsze,
    wiki: 'wiki/przejazdy'
  },
  {
    id: 'rondo',
    tytul: tr('Rondo potrzebuje dróg'),
    opis: tr('Na skrzyżowaniu podłączy się samo. Na pustym polu dociągnij potem drogę do każdego wjazdu.'),
    makietka: 'rondo',
    gdzie: ['narzedzie:rondo'],
    samo: zawsze,
    wiki: 'wiki/wezly'
  },
  {
    id: 'zajezdnia',
    tytul: tr('Zajezdnia chce dużo miejsca'),
    opis: tr('Za ślepym końcem toru musi być wolny plac 5 na 5 pól. Doprowadź tor za miasto i wskaż jego koniec.'),
    makietka: 'zajezdnia',
    gdzie: ['narzedzie:zajezdnia'],
    samo: zawsze,
    wiki: 'wiki/tramwaje'
  },
  {
    id: 'autobus',
    tytul: tr('Autobus nie potrzebuje torów'),
    opis: tr(
      'Postaw dwa przystanki przy ulicach, które się łączą, i kup autobus. Drogę znajdzie sam, a zawróci na rondzie albo dookoła kwartału.'
    ),
    makietka: 'autobus',
    gdzie: ['narzedzie:autobus'],
    samo: zawsze,
    wiki: 'wiki/autobusy'
  },
  {
    id: 'siec',
    tytul: tr('Trolejbus jedzie za drutem'),
    opis: tr('Powieś druty nad całą trasą, od pierwszego do ostatniego przystanku. Modele z baterią przejadą też kawałek bez nich.'),
    makietka: 'siec',
    gdzie: ['narzedzie:siec'],
    samo: zawsze,
    wiki: 'wiki/autobusy'
  },
  {
    id: 'prom',
    tytul: tr('Prom potrzebuje dwóch brzegów'),
    opis: tr('Postaw po jednej przystani na każdym i kup statek. Autem wjedziesz tylko tam, gdzie jest rampa i droga pod samą wodę.'),
    makietka: 'prom',
    gdzie: ['narzedzie:prom', 'panel:stocznia'],
    samo: zawsze,
    wiki: 'wiki/promy'
  },
  {
    id: 'zloze',
    tytul: tr('Kopalnia stoi dokładnie na złożu'),
    opis: tr('Złoże widać na ziemi jako kupkę towaru, a ropę jako ciemną plamę na morzu. Wskaż je, a potem zadbaj o przystanek obok.'),
    makietka: 'zloze',
    gdzie: ['narzedzie:zloze'],
    samo: zawsze,
    wiki: 'wiki/budowanie'
  },
  {
    id: 'materialy',
    tytul: tr('Skąd się biorą materiały'),
    opis: tr(
      'Tylko z twojego składu i magazynów, skąd przyjadą same. Czego brakuje, to zrobi twój zakład, a towary krain kupisz na targu.'
    ),
    makietka: 'materialy',
    gdzie: ['narzedzie:materialy'],
    samo: zawsze,
    wiki: 'wiki/budowanie'
  },
  {
    id: 'nazwa',
    tytul: tr('Nazwę wsi zmienia burmistrz'),
    opis: tr('Zostaje nim ten, czyja ziemia i domy są tu najwięcej warte. Wtedy na tablicy pojawia się ołówek.'),
    makietka: 'nazwa',
    gdzie: ['panel:miasto'],
    wiki: 'wiki/miasta-i-burmistrz'
  },
  {
    id: 'ryby',
    tytul: tr('Zatnij, a potem pilnuj zielonego'),
    opis: tr('Gdy spławik zniknie, od razu zacinaj. Potem stukaj tak, żeby napięcie żyłki zostało na zielonym.'),
    makietka: 'ryba',
    gdzie: ['wedka'],
    samo: zawsze,
    wiki: 'wiki/wedkowanie'
  },
  {
    id: 'razem',
    tytul: tr('To misja dla dwóch osób'),
    opis: tr('Stańcie obok siebie i zróbcie ten sam gest prawie naraz. Druga osoba ma na to {n} sekund.', {n: RAZEM_S}),
    makietka: 'taniec',
    gdzie: ['misja:gest-razem'],
    samo: zawsze,
    wiki: 'wiki/misje'
  }
]
