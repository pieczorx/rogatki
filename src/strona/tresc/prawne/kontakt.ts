import type {LangId} from '../../../shared/i18n/jezyki.ts'
import {REPO} from '../../adres.ts'
import {ISSUES} from './kto.ts'

interface Matter {
  title: string
  text: string
  button: string
  /** Pełny adres albo `@numer strony#miejsce` */
  to: string
}
interface Contact {
  lead: string
  matters: readonly Matter[]
  note: {title: string; text: readonly string[]}
}

/** Nowe zgłoszenie z początkiem tytułu, żeby od razu było wiadomo, o co chodzi */
const issue = (title: string): string => `${ISSUES}/new?title=${encodeURIComponent(title)}`

export const CONTACT: Record<LangId, Contact> = {
  en: {
    lead: 'There is no helpline and no hold music. There is GitHub, and behind it the person who built all this.',
    matters: [
      {
        title: 'Something is broken',
        text: 'Tell us what happened, what should have happened and what you are playing on. A screenshot beats a thousand words, especially the words “it doesn’t work”.',
        button: 'Report a bug',
        to: issue('Bug: ')
      },
      {
        title: 'You have an idea',
        text: 'A train, a wonder of the world, a stupid hat. The more ridiculous, the better its chances.',
        button: 'Suggest something',
        to: issue('Idea: ')
      },
      {
        title: 'Someone has crossed the line',
        text: 'Threats, scams, somebody’s address in the chat. Say who, where in the world and when. The chat is not recorded, so take a screenshot.',
        button: 'Report a player',
        to: issue('Report: ')
      },
      {
        title: 'Your data',
        text: 'Here is how to see what the server remembers about you, and how to delete your character for good.',
        button: 'How to do it',
        to: '@prywatnosc#usun'
      },
      {
        title: 'You want to see inside',
        text: 'The whole game is out in the open: tracks, trains and the code that makes a cow stand on the line.',
        button: 'Open the source code',
        to: REPO
      }
    ],
    note: {
      title: 'Before you write',
      text: [
        'You need a free GitHub account, and everyone can read what you post. Never paste your character code, an address or anything private.',
        'Is it a delicate matter? Open an issue saying only that you need to talk privately, and we will agree how to do that without an audience.',
        'You can write in English or Polish. This is also the contact point for users and authorities under the Digital Services Act.'
      ]
    }
  },
  pl: {
    lead: 'Nie ma infolinii ani muzyczki na czekanie. Jest GitHub, a za nim człowiek, który to wszystko zbudował.',
    matters: [
      {
        title: 'Coś nie działa',
        text: 'Napisz, co się stało, co miało się stać i na czym grasz. Zrzut ekranu mówi więcej niż tysiąc słów, zwłaszcza słów „nie działa”.',
        button: 'Zgłoś błąd',
        to: issue('Błąd: ')
      },
      {
        title: 'Masz pomysł',
        text: 'Pociąg, cud świata, głupia czapka. Im głupsza, tym większe ma szanse.',
        button: 'Podsuń pomysł',
        to: issue('Pomysł: ')
      },
      {
        title: 'Ktoś przesadza',
        text: 'Groźby, oszustwo, czyjś adres na czacie. Napisz kto, gdzie w świecie i kiedy. Czat się nie zapisuje, więc zrób zrzut ekranu.',
        button: 'Zgłoś gracza',
        to: issue('Zgłoszenie: ')
      },
      {
        title: 'Twoje dane',
        text: 'Jak sprawdzić, co pamięta o tobie serwer, i jak na dobre usunąć postać.',
        button: 'Zobacz, jak to zrobić',
        to: '@prywatnosc#usun'
      },
      {
        title: 'Chcesz zajrzeć do środka',
        text: 'Cała gra leży na widoku: tory, pociągi i kod, przez który krowa staje na torach.',
        button: 'Otwórz kod źródłowy',
        to: REPO
      }
    ],
    note: {
      title: 'Zanim napiszesz',
      text: [
        'Potrzebne jest darmowe konto na GitHubie, a zgłoszenia może czytać każdy. Nigdy nie wklejaj tam kodu postaci, adresu ani niczego prywatnego.',
        'Sprawa jest delikatna? Napisz w zgłoszeniu tylko tyle, że chcesz porozmawiać prywatnie, a umówimy się, jak to zrobić bez publiczności.',
        'Można pisać po polsku i po angielsku. To także punkt kontaktowy dla graczy i urzędów według aktu o usługach cyfrowych (DSA).'
      ]
    }
  }
}
