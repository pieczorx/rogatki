import type {SightKind} from '../../shared/cudanatury.ts'
import type {Texts} from '../typy.ts'

/** Cuda natury mają w grze tylko nazwy, więc strona dopowiada resztę */
export const NATURE: Record<SightKind, Texts> = {
  gejzer: {
    en: 'The planet’s kettle. It boils on time, unlike trains.',
    pl: 'Czajnik planety. Gotuje się punktualnie, w przeciwieństwie do kolei.'
  },
  wodospad: {en: 'A river that forgot to use the stairs.', pl: 'Rzeka, która nie skorzystała ze schodów.'},
  wulkan: {
    en: 'It smokes in a no-smoking area and nobody dares to say a word.',
    pl: 'Dymi w miejscu publicznym i nikt nie ma odwagi zwrócić uwagi.'
  },
  luk: {en: 'A stone gate to nowhere in particular.', pl: 'Kamienna brama donikąd. Za to z widokiem.'},
  kanion: {en: 'The biggest hole on the map that is not a road repair.', pl: 'Największa dziura na mapie, której nie zrobili drogowcy.'},
  tecza: {en: 'Mountains painted by somebody who could not pick a colour.', pl: 'Góry malował ktoś, kto nie umiał wybrać koloru.'},
  jaskinia: {
    en: 'Blue, cold and echoing. Like a waiting room, only pretty.',
    pl: 'Niebiesko, zimno i echo. Jak w poczekalni, tylko ładnie.'
  },
  gora: {en: 'One mountain, no neighbours, plenty of character.', pl: 'Jedna góra, zero sąsiadów i trudny charakter.'},
  drzewo: {en: 'So tall that squirrels ask about a lift.', pl: 'Tak wysokie, że wiewiórki pytają o windę.'},
  rafa: {en: 'A housing estate for fish, every flat a different colour.', pl: 'Osiedle dla ryb, każde mieszkanie w innym kolorze.'},
  szkielet: {en: 'It was waiting for a connecting train.', pl: 'Czekał na przesiadkę.'},
  oaza: {en: 'Water, shade and three palms. Not a mirage, we checked.', pl: 'Woda, cień i trzy palmy. To nie fatamorgana, sprawdziliśmy.'},
  krag: {
    en: 'Nobody knows what it is for. The guide knows three versions.',
    pl: 'Nikt nie wie, do czego służy. Przewodnik zna trzy wersje.'
  },
  meteoryt: {en: 'A parcel from space. No return address.', pl: 'Przesyłka z kosmosu. Bez adresu nadawcy.'},
  zrodla: {en: 'A bath run by the Earth itself. Bring a towel.', pl: 'Kąpiel przygotowana przez samą Ziemię. Ręcznik we własnym zakresie.'},
  bursztyn: {
    en: 'A mosquito has been stuck in here since before timetables.',
    pl: 'W środku komar, który utknął, zanim wymyślono rozkład jazdy.'
  }
}
