import {DAY_MS, type Season, SEASON_MS, SEASONS} from '../climate.ts'
import type {Stat} from '../goals.ts'
import {okraglaOd} from './lista.ts'

/** Cele z zegarem: pora roku, tydzień całego serwera, zamówienie gminy i wyzwania */

const MINUTA = 60_000

// --- Pora roku ---

interface NaPore {
  id: string
  /** `{n}` to ile trzeba w tej porze */
  text: string
  hint: string
  stat: Stat
  ile: number
}

export const PORY: Record<Season, readonly NaPore[]> = {
  wiosna: [
    {
      id: 'wiosna-porzadki',
      text: 'Znajdź {n} {n|rzecz|rzeczy|rzeczy}, zanim przyjdzie lato',
      hint: 'Śnieg stopniał i widać, co kto zgubił.',
      stat: 'znaleziska',
      ile: 15
    },
    {
      id: 'wiosna-spacer',
      text: 'Odkryj wiosną {n} {n|kawałek|kawałki|kawałków} mapy',
      hint: 'Ciepło, sucho, a za lasem jeszcze nikogo nie było.',
      stat: 'odkryte',
      ile: 20
    },
    {
      id: 'wiosna-sprawy',
      text: 'Zrób wiosną {n} {n|misję|misje|misji}',
      hint: 'Ludzie wyszli z domów i od razu mają sprawy.',
      stat: 'misje',
      ile: 2
    }
  ],
  lato: [
    {id: 'lato-ryby', text: 'Złów latem {n} {n|rybę|ryby|ryb}', hint: 'Latem biorą także te, które zimą śpią.', stat: 'ryby', ile: 5},
    {
      id: 'lato-plywanie',
      text: 'Przepłyń latem {n} {n|pole|pola|pól}',
      hint: 'Wejdź do wody i płyń. Nie trzeba czekać po obiedzie.',
      stat: 'plywanie',
      ile: 150
    },
    {
      id: 'lato-rzeczy',
      text: 'Znajdź latem {n} {n|rzecz|rzeczy|rzeczy}',
      hint: 'Owoce w trawie same się nie zjedzą.',
      stat: 'znaleziska',
      ile: 15
    }
  ],
  jesien: [
    {
      id: 'jesien-grzyby',
      text: 'Zbierz jesienią {n} {n|grzyb|grzyby|grzybów}',
      hint: 'Teraz rośnie ich najwięcej, szczególnie w lesie.',
      stat: 'grzyby',
      ile: 6
    },
    {
      id: 'jesien-zlecenia',
      text: 'Wykonaj jesienią {n} {n|zlecenie|zlecenia|zleceń}',
      hint: 'Przed zimą każdy chce coś załatwić. Tablice pękają.',
      stat: 'zlecenia',
      ile: 2
    },
    {
      id: 'jesien-rzeczy',
      text: 'Znajdź jesienią {n} {n|rzecz|rzeczy|rzeczy}',
      hint: 'Pod liśćmi leży więcej, niż się wydaje.',
      stat: 'znaleziska',
      ile: 15
    }
  ],
  zima: [
    {
      id: 'zima-ryby',
      text: 'Złów zimą {n} {n|rybę|ryby|ryb}',
      hint: 'Na zamarzniętym jeziorze wykujesz przerębel. Ryby otwierają od środka.',
      stat: 'ryby',
      ile: 3
    },
    {
      id: 'zima-sprawy',
      text: 'Zrób zimą {n} {n|misję|misje|misji}',
      hint: 'Zimą ludzie potrzebują pomocy bardziej, a herbata jest w cenie.',
      stat: 'misje',
      ile: 2
    },
    {
      id: 'zima-rzeczy',
      text: 'Znajdź zimą {n} {n|rzecz|rzeczy|rzeczy}',
      hint: 'Na śniegu widać wszystko, oprócz białych skarpet.',
      stat: 'znaleziska',
      ile: 12
    }
  ]
}

/** Numer pory od początku czasu: ta sama pora za rok ma już inny */
export const numerPory = (time: number): number => Math.floor(time / SEASON_MS)
export const koniecPory = (nr: number): number => (nr + 1) * SEASON_MS
export const celePory = (nr: number): readonly NaPore[] => PORY[SEASONS[nr % SEASONS.length]!]
const WSZYSTKIE = new Map(Object.values(PORY).flatMap(lista => lista.map(c => [c.id, c] as const)))
export const celPory = (id: string): NaPore | undefined => WSZYSTKIE.get(id)

// --- Tydzień całego serwera ---

interface NaTydzien {
  stat: Stat
  text: string
  hint: string
  /** Od tylu zaczyna się poprzeczka; potem idzie za tym, ile naprawdę się udało */
  baza: number
}

export const TYGODNIE: readonly NaTydzien[] = [
  {
    stat: 'pasazerowie',
    text: 'Cały serwer razem wiezie {n} {n|pasażera|pasażerów|pasażerów}',
    hint: 'Liczy się każdy, kto wysiądzie na właściwym przystanku.',
    baza: 250_000
  },
  {stat: 'znaleziska', text: 'Cały serwer razem znajduje {n} {n|rzecz|rzeczy|rzeczy}', hint: 'Kto się schyli, ten pomaga.', baza: 600},
  {
    stat: 'towary',
    text: 'Cały serwer razem wiezie {n} {n|sztukę|sztuki|sztuk} towaru',
    hint: 'Liczy się każda sztuka dowieziona do odbiorcy.',
    baza: 20_000
  },
  {
    stat: 'misje',
    text: 'Cały serwer razem robi {n} {n|misję|misje|misji}',
    hint: 'Każda rozwiązana sprawa to mniej wykrzykników w okolicy.',
    baza: 60
  },
  {stat: 'ryby', text: 'Cały serwer razem łowi {n} {n|rybę|ryby|ryb}', hint: 'Ryby przyjęły to spokojnie.', baza: 120},
  {
    stat: 'odkryte',
    text: 'Cały serwer razem odkrywa {n} {n|kawałek|kawałki|kawałków} mapy',
    hint: 'Idź tam, gdzie mapa jest jeszcze pusta.',
    baza: 800
  },
  {
    stat: 'zlecenia',
    text: 'Cały serwer razem wykonuje {n} {n|zlecenie|zlecenia|zleceń}',
    hint: 'Tablice wiszą na każdym przystanku.',
    baza: 40
  }
]
const TYDZIEN_MS = 7 * 24 * 60 * MINUTA
/** Pierwszy poniedziałek po początku czasu uniksowego: tydzień zaczyna się w poniedziałek o północy czasu Greenwich */
const PONIEDZIALEK = 4 * 24 * 60 * MINUTA
export const numerTygodnia = (time: number): number => Math.floor((time - PONIEDZIALEK) / TYDZIEN_MS)
export const koniecTygodnia = (nr: number): number => PONIEDZIALEK + (nr + 1) * TYDZIEN_MS
export const naTydzien = (nr: number): NaTydzien => TYGODNIE[((nr % TYGODNIE.length) + TYGODNIE.length) % TYGODNIE.length]!
export const tydzienZ = (stat: Stat): NaTydzien | undefined => TYGODNIE.find(t => t.stat === stat)
/** Tyle trzeba dołożyć samemu, żeby dostać nagrodę: jedna tysięczna wspólnego celu */
export const progTygodnia = (cel: number): number => Math.max(1, Math.round(cel / 1000))

// --- Zamówienie gminy ---

/** Trzy dni w grze */
export const ZAMOWIENIE_MS = 3 * DAY_MS
/** Tyle gmina namyśla się przed następnym zamówieniem */
export const GMINA_PAUZA_MS = DAY_MS

// --- Wyzwania na czas ---

interface NaCzas {
  /** `{n}` ile i `{m}` w ile minut */
  text: string
  hint: string
  stat: Stat
  minuty: number
  /** Poprzeczka na początek, z tego, co gracz już umie */
  baza: (stats: Partial<Record<Stat, number>>) => number
}

/** O tyle rośnie poprzeczka po każdej wygranej */
const PODNOSI = 1.4
export const WYZWANIE_PAUZA_MS = DAY_MS

export const WYZWANIA: Record<string, NaCzas> = {
  tlok: {
    text: 'Przewieź {n} osób w {m} minut',
    hint: 'Wszystkie twoje pojazdy liczą się razem. Ruszaj, gdy perony są pełne.',
    stat: 'pasazerowie',
    minuty: 10,
    baza: s => Math.max(100, (s.pasazerowie ?? 0) / 760)
  },
  zbieracz: {
    text: 'Znajdź {n} {n|rzecz|rzeczy|rzeczy} w {m} minut',
    hint: 'Biegiem od błysku do błysku. Rower nie jest oszustwem.',
    stat: 'znaleziska',
    minuty: 8,
    baza: () => 8
  },
  ladunek: {
    text: 'Dowieź {n} {n|sztukę|sztuki|sztuk} towaru w {m} minut',
    hint: 'Pełne wagony blisko odbiorcy, a potem start.',
    stat: 'towary',
    minuty: 10,
    baza: s => Math.max(50, (s.towary ?? 0) / 150)
  },
  odkrywca: {
    text: 'Odkryj {n} {n|kawałek|kawałki|kawałków} mapy w {m} minut',
    hint: 'Autem na granicy znanego świata idzie najszybciej.',
    stat: 'odkryte',
    minuty: 10,
    baza: () => 15
  },
  kasa: {
    text: 'Zarób na przewozach {n:zl} w {m} minut',
    hint: 'Bilety i towary razem. Długie trasy płacą na końcu, więc nie zaczynaj w połowie.',
    stat: 'zarobek',
    minuty: 10,
    baza: s => Math.max(5000, (s.zarobek ?? 0) / 75)
  },
  wedkarz: {
    text: 'Złów {n} {n|rybę|ryby|ryb} w {m} minut',
    hint: 'Stań nad wodą, zanim ruszy zegar.',
    stat: 'ryby',
    minuty: 10,
    baza: () => 3
  }
}
export const WYZWANIE_IDS = Object.keys(WYZWANIA)
export const iloscWyzwania = (id: string, stats: Partial<Record<Stat, number>>, stopien: number): number =>
  okraglaOd(WYZWANIA[id]!.baza(stats) * PODNOSI ** stopien)
export const czasWyzwania = (id: string): number => (WYZWANIA[id]?.minuty ?? 10) * MINUTA

// --- Trzy cele naraz ---

export const NARAZ = 3
/** Jeden z trzech celów wymienia się raz na dobę w grze, czyli co 16 minut */
export const WYMIANA_MS = DAY_MS
