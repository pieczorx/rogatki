import type {LangId} from '../../../shared/i18n/jezyki.ts'

/** Strona 404 */
export const LOST: Record<LangId, {text: string; picture: string; play: string; wiki: string; home: string}> = {
  en: {
    text: 'There is no platform at this address, no ticket office, not even a cow. All right, there is a cow.',
    picture: 'A raccoon with a suitcase, sitting where the track ends in the middle of a field. A cow is watching.',
    play: 'Play free',
    wiki: 'Ask the wiki',
    home: 'Home page'
  },
  pl: {
    text: 'Pod tym adresem nie ma peronu, kasy ani nawet krowy. No dobrze, krowa jest.',
    picture: 'Szop z walizką siedzi w szczerym polu, tam gdzie kończy się tor. Przygląda mu się krowa.',
    play: 'Graj za darmo',
    wiki: 'Zapytaj wiki',
    home: 'Strona główna'
  }
}
