import type {Texts} from '../typy.ts'

/** Dopisek pod obietnicą, której serwer jeszcze nie spełni, bo brakuje mu kluczy. Znika sam, gdy klucze się pojawią. */
export const ZAMKNIETE = {
  kasa: {
    en: 'The till isn’t open yet. The person with the keys is on the way, just held up at a level crossing.',
    pl: 'Kasa jest jeszcze zamknięta. Klucze już jadą, tylko utknęły na przejeździe.'
  },
  bilet: {
    en: 'Passes aren’t on sale on this server yet. Until they are, every showpiece is open to everyone.',
    pl: 'Na tym serwerze biletów jeszcze nie ma w kasie. Do tego czasu okazy są otwarte dla wszystkich.'
  },
  konta: {
    en: 'You can’t open an account just yet. Until you can, your browser keeps your character.',
    pl: 'Kont jeszcze nie zakładamy. Do tego czasu postaci pilnuje twoja przeglądarka.'
  }
} satisfies Record<string, Texts>
