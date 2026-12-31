import type {Dict} from '../../tlumacz.ts'

/** Jakie towary przyjmuje przystanek */
export default {
  'Przystanek bierze tylko, co chcesz': 'A stop takes only what you let it',
  'Kliknij swój przystanek z rampą i odkliknij towary, których tu nie chcesz. Pojazdy powiozą je dalej.':
    'Click your stop with a loading bay and switch off the goods you don’t want there. Vehicles will carry them on.',

  // --- Panel przystanku ---
  'Przyjmowane towary': 'Accepted goods',
  'wszystkie##towary': 'all',
  'Odkliknij towar, a nikt go tu nie zostawi. To, co już leży, normalnie odjedzie.':
    'Switch off any goods and nobody will leave them here. Whatever is already here will leave as usual.',
  'Przyjmuj wszystko': 'Accept everything',
  'Ten przystanek nie przyjmuje żadnych towarów.': 'This stop doesn’t accept any goods.',
  'Przyjmuje tylko: {towary}.': 'Accepts only: {towary}.',
  'Nie przyjmuje: {towary}.': 'Doesn’t accept: {towary}.',
  'Otwórz przystanek': 'Open the stop',

  // --- Powody. Gra tnie je po pierwszym zdaniu, więc podział na zdania zostaje ten sam ---
  'Przystanek {stacja} nie przyjmuje: {towar}. Zmienisz to w panelu przystanku.':
    'The {stacja} stop doesn’t accept: {towar}. You can change that in the stop’s panel.',
  'Przystanek {stacja} nie przyjmuje: {towar}. Może to zmienić tylko {kto}.':
    'The {stacja} stop doesn’t accept: {towar}. Only {kto} can change that.',
  '{towar}: przystanek {stacja} nie przyjmuje tego towaru. Zmienisz to w panelu przystanku.':
    '{towar}: the {stacja} stop doesn’t accept these goods. You can change that in the stop’s panel.',
  '{towar}: przystanek {stacja} nie przyjmuje tego towaru. Może to zmienić tylko {kto}.':
    '{towar}: the {stacja} stop doesn’t accept these goods. Only {kto} can change that.',
  'Brakuje: {towar}. {odmowa}': 'Missing: {towar}. {odmowa}',
  'Plac jest pełny. {odmowa}': 'The yard is full. {odmowa}',
  '{towar}: magazyn więcej nie przyjmie i nic stąd nie wyjedzie. {odmowa}':
    '{towar}: the warehouse can’t take any more and nothing can leave. {odmowa}',
  '{opis} Na razie nie ma tu czego wozić. {odmowa}': '{opis} There’s nothing to carry here for now. {odmowa}',

  // --- Odmowy ---
  'Ten przystanek nie ma rampy, więc towaru i tak nie przyjmuje': 'This stop has no loading bay, so it doesn’t accept goods anyway',
  'Ten przystanek nie przyjmuje: {towar}': 'This stop doesn’t accept: {towar}',
  'Żaden przystanek na tej trasie nie przyjmuje: {towar}': 'No stop on this route accepts: {towar}'
} satisfies Dict
