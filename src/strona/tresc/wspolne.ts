import type {LangId} from '../../shared/i18n/jezyki.ts'

/** Napisy, które widać na każdej stronie */
export interface Shared {
  play: string
  menu: string
  language: string
  skip: string
  home: string
  crumbs: string
  links: {
    wiki: string
    items: string
    ranking: string
    pass: string
    news: string
    privacy: string
    terms: string
    cookies: string
    contact: string
    code: string
  }
  groups: {game: string; learn: string; legal: string}
  free: string
  joke: string
  cookies: {text: string; more: string; ok: string}
}

export const SHARED: Record<LangId, Shared> = {
  en: {
    play: 'Play free',
    menu: 'Menu',
    language: 'Language',
    skip: 'Skip to content',
    home: 'Rogatki home page',
    crumbs: 'You are here',
    links: {
      wiki: 'Wiki',
      items: 'Item database',
      ranking: 'Top players',
      pass: 'Monthly Pass',
      news: 'What’s new',
      privacy: 'Privacy',
      terms: 'Terms',
      cookies: 'Cookies',
      contact: 'Contact',
      code: 'Source code on GitHub'
    },
    groups: {game: 'Game', learn: 'Learn', legal: 'Small print'},
    free: 'Free, in your browser, no account.',
    joke: 'Stuck between the barriers? Drive through. A barrier is cheaper than you are.',
    cookies: {
      text: 'Our cookies remember your language and your character. That is their whole career.',
      more: 'About our cookies',
      ok: 'Let them live'
    }
  },
  pl: {
    play: 'Graj za darmo',
    menu: 'Menu',
    language: 'Język',
    skip: 'Przejdź do treści',
    home: 'Strona główna gry Rogatki',
    crumbs: 'Jesteś tutaj',
    links: {
      wiki: 'Wiki',
      items: 'Baza przedmiotów',
      ranking: 'Najlepsi gracze',
      pass: 'Bilet miesięczny',
      news: 'Co nowego',
      privacy: 'Prywatność',
      terms: 'Regulamin',
      cookies: 'Pliki cookie',
      contact: 'Kontakt',
      code: 'Kod źródłowy na GitHubie'
    },
    groups: {game: 'Gra', learn: 'Jak grać', legal: 'Drobny druk'},
    free: 'Za darmo, w przeglądarce, bez zakładania konta.',
    joke: 'Szlaban zamknął się z obu stron? Wyłam go. Jest tańszy od ciebie.',
    cookies: {
      text: 'Nasze ciasteczka pamiętają twój język i twoją postać. To cała ich kariera.',
      more: 'O ciasteczkach',
      ok: 'Niech żyją'
    }
  }
}
