import type {BodyLook} from '../../shared/ludzie.ts'

type Gotowa = readonly [
  nazwa: string,
  body: BodyLook['body'],
  skin: number,
  face: number,
  hair: BodyLook['hair'],
  hairColor: number,
  beard: BodyLook['beard']
]

/** Gotowe postacie na start: nazwa, sylwetka, karnacja, twarz, fryzura, kolor włosów, zarost */
const LISTA: readonly Gotowa[] = [
  ['Prosto z jaskini', 'krepa', 3, 3, 'jaskinia', 2, 'brak'],
  ['Rude i piegi', 'drobna', 0, 4, 'warkocze', 8, 'brak'],
  ['Wąs z tradycją', 'okragla', 2, 0, 'wianuszek', 10, 'sumiaste'],
  ['Królewski spokój', 'wysoka', 9, 7, 'afro', 0, 'brak'],
  ['Disco w remizie', 'zwykla', 1, 13, 'mullet', 5, 'wasy'],
  ['Północny wiatr', 'krepa', 1, 2, 'warkocz', 6, 'wiking'],
  ['Artystyczna dusza', 'wysoka', 4, 8, 'fale', 12, 'brak'],
  ['Niedziela rano', 'zwykla', 2, 1, 'czupryna', 3, 'zarost'],
  ['Trwała sprawa', 'okragla', 1, 6, 'trwala', 11, 'brak'],
  ['Dobre wibracje', 'wysoka', 8, 13, 'dredy', 1, 'kozia'],
  ['Bunt na etacie', 'drobna', 3, 2, 'irokez', 14, 'brak'],
  ['Resztki nadziei', 'okragla', 3, 10, 'zaczeska', 1, 'bokobrody'],
  ['Cicha woda', 'drobna', 5, 12, 'bob', 0, 'brak'],
  ['Prawdziwa legenda', 'krepa', 10, 5, 'zero', 0, 'krotka'],
  ['Kucyk z charakterem', 'zwykla', 6, 9, 'kucyk', 2, 'brak'],
  ['Szkoła miecza', 'wysoka', 3, 12, 'koczek', 0, 'latka'],
  ['Po weselu', 'krepa', 12, 11, 'krotkie', 4, 'zarost'],
  ['Koraliki', 'zwykla', 9, 4, 'warkoczyki', 1, 'brak'],
  ['Ostatni mędrzec', 'wysoka', 2, 6, 'dlugie', 11, 'prorok'],
  ['Bagno wciąga', 'okragla', 14, 9, 'garnek', 8, 'brak'],
  ['Zgubny peron', 'drobna', 17, 3, 'kitki', 13, 'brak']
]

export const GOTOWI: readonly {nazwa: string; cialo: BodyLook}[] = LISTA.map(([nazwa, body, skin, face, hair, hairColor, beard]) => ({
  nazwa,
  cialo: {body, skin, face, hair, hairColor, beard}
}))
