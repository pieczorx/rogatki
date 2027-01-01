import type {LangId} from '../../shared/i18n/jezyki.ts'
import type {GroupId} from '../wiki/naglowek.ts'

export interface WikiTexts {
  /** Do karty przeglądarki i wyszukiwarek */
  title: string
  name: string
  description: string
  h1: string
  lead: string
  groups: Record<GroupId, {name: string; about: string}>
  items: {title: string; text: string; link: string; alt: string}
  contents: string
  updated: string
  next: string
  related: string
  play: {title: string; text: string}
  search: SearchTexts
}

/** Napisy wyszukiwarki trafiają też do przeglądarki, więc `{q}` i `{n}` podstawia dopiero ona */
export interface SearchTexts {
  label: string
  hint: string
  submit: string
  /** Lista podpowiedzi dla czytnika ekranu */
  list: string
  count: string
  none: string
  broken: string
  results: string
  all: string
}

export const WIKI: Record<LangId, WikiTexts> = {
  en: {
    title: 'Wykolejka wiki: guides, tips and real numbers',
    name: 'Wiki',
    description:
      'How to play Wykolejka: first money, first railway, signals, level crossings, cars, shops and friends. Short guides with real numbers from the game.',
    h1: 'Wykolejka wiki',
    lead: 'Everything we learnt the hard way, so that you can learn it sitting down.',
    groups: {
      start: {name: 'Getting started', about: 'From 0 zł and a mammoth skin to someone who owns a chimney.'},
      kolej: {name: 'Railway', about: 'Track, trains and the art of not having two of them in one place.'},
      ziemia: {name: 'Land and towns', about: 'Buy a square, put a shack on it, call yourself a developer.'},
      auta: {name: 'Cars, roads and boats', about: 'More convenient than a train. Thirstier, too.'},
      handel: {name: 'Shops and trade', about: 'Buy it where it grows, sell it where nobody has seen one.'},
      ludzie: {name: 'People and pranks', about: 'The world is shared. So are the tomatoes.'},
      swiat: {name: 'The world', about: 'Twenty regions, four seasons and a pigeon strike.'}
    },
    items: {
      title: 'Looking for one particular thing?',
      text: 'Every train, tram, car, building and bridge in the game has its own page with the price, the level and one joke. The jokes are free.',
      link: 'Open the item database',
      alt: 'A line of trains and trams from the game, from a handcar to an express'
    },
    contents: 'In this guide',
    updated: 'Updated',
    next: 'Next guide',
    related: 'Read on',
    play: {title: 'Enough theory', text: 'It is free, it runs in this very browser and you can start without an account.'},
    search: {
      label: 'Search the wiki and the item database',
      hint: 'signals, bridge, EN57…',
      submit: 'Search',
      list: 'Search suggestions',
      count: 'Results: {n}',
      none: 'Nothing for “{q}”. Check the spelling, or it is something we have not derailed yet.',
      broken: 'The search did not load. All the guides are listed below.',
      results: 'Results for “{q}”',
      all: 'Show all results'
    }
  },
  pl: {
    title: 'Wiki gry Wykolejka: poradniki i prawdziwe liczby',
    name: 'Wiki',
    description:
      'Jak grać w Wykolejkę: pierwsze pieniądze, pierwszy tor, semafory, przejazdy, auta, sklepy i znajomi. Krótkie poradniki z liczbami prosto z gry.',
    h1: 'Wiki gry Wykolejka',
    lead: 'Wszystko, czego nauczyły nas własne kraksy. Tobie wystarczy przeczytać.',
    groups: {
      start: {name: 'Na początek', about: 'Od 0 zł i skóry mamuta do kogoś, kto ma własny komin.'},
      kolej: {name: 'Kolej', about: 'Tory, pociągi i sztuka, żeby dwa nie były naraz w jednym miejscu.'},
      ziemia: {name: 'Ziemia i miasta', about: 'Kup kwadrat, postaw chatę z papy, mów o sobie „deweloper”.'},
      auta: {name: 'Auta, drogi i statki', about: 'Wygodniejsze niż pociąg. Za to więcej piją.'},
      handel: {name: 'Sklepy i handel', about: 'Kup tam, gdzie rośnie, sprzedaj tam, gdzie nikt tego nie widział.'},
      ludzie: {name: 'Ludzie i psikusy', about: 'Świat jest wspólny. Pomidory też.'},
      swiat: {name: 'Świat', about: 'Dwadzieścia krain, cztery pory roku i strajk gołębi.'}
    },
    items: {
      title: 'Szukasz jednej konkretnej rzeczy?',
      text: 'Każdy pociąg, tramwaj, auto, budynek i most z gry ma swoją stronę z ceną, poziomem i jednym żartem. Żarty są gratis.',
      link: 'Otwórz bazę przedmiotów',
      alt: 'Rząd pociągów i tramwajów z gry, od drezyny do ekspresu'
    },
    contents: 'W tym poradniku',
    updated: 'Zmiana',
    next: 'Następny poradnik',
    related: 'Czytaj dalej',
    play: {title: 'Dość teorii', text: 'Gra jest za darmo, działa w tej samej przeglądarce i zaczyna się bez zakładania konta.'},
    search: {
      label: 'Szukaj w wiki i w bazie przedmiotów',
      hint: 'semafory, most, EN57…',
      submit: 'Szukaj',
      list: 'Podpowiedzi wyszukiwarki',
      count: 'Wyniki: {n}',
      none: 'Nic dla „{q}”. Sprawdź pisownię, a może po prostu jeszcze tego nie wykoleiliśmy.',
      broken: 'Wyszukiwarka się nie wczytała. Wszystkie poradniki są niżej.',
      results: 'Wyniki dla „{q}”',
      all: 'Pokaż wszystkie wyniki'
    }
  }
}
