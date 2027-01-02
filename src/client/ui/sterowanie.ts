import {tr} from '../../shared/i18n/tlumacz.ts'
/**
 * Ściąga ze sterowania do panelu ustawień. Same klawisze obsługuje input/, a to jest ich jedyny opis dla gracza,
 * więc po zmianie tam trzeba poprawić też tutaj.
 */
export const STEROWANIE: Record<'klawiatura' | 'dotyk' | 'pad', readonly (readonly [readonly string[], string])[]> = {
  klawiatura: [
    [['W', 'A', 'S', 'D'], tr('Chodzenie i jazda')],
    [['Shift'], tr('Bieg')],
    [['Q', 'R'], tr('Obrót widoku')],
    [[tr('prawy przycisk myszy')], tr('Obrót widoku, a stuknięcie odkłada narzędzie')],
    [['R'], tr('Obrót semafora, mostu, wiaduktu albo budynku w ręku')],
    [['R'], tr('Przy torach: jeden albo dwa naraz')],
    [['N'], tr('Przy torach: czy łączyć z tymi, które już leżą')],
    [['G'], tr('Przy torach i drogach: wiadukt zamiast przejazdu')],
    [['Z'], tr('Cofnięcie ostatniej roboty drogowej')],
    [['+', '−'], tr('Zbliżenie')],
    [['V'], tr('Widok zza pleców, z oczu i z góry')],
    [['E'], tr('To, co podpowiada żółty przycisk')],
    [['X'], tr('Wysiadanie: z pociągu także w biegu, z auta i statku na postoju')],
    [['Tab'], tr('Następna podpowiedź')],
    [[tr('Spacja')], tr('Trąbienie albo krzyk')],
    [['T'], tr('Zawracanie, a w aucie klakson')],
    [[tr('Spacja'), 'Shift'], tr('W aucie: hamulec ręczny')],
    [['1', '…', '9'], tr('Narzędzia z paska')],
    [['G'], tr('Gesty')],
    [['F'], tr('Rzut śnieżką albo pomidorem')],
    [['P'], tr('Zdjęcie do albumu')],
    [['H', 'J', 'K', 'L'], tr('Pojazdy, zlecenia, kalendarz, album')],
    [['I', 'O'], tr('Surowce i zarobki')],
    [['M'], tr('Mapa')],
    [['C'], tr('Kompas, kto go ma')],
    [['U'], tr('Wiki, drugi raz zamyka')],
    [['Enter'], tr('Czat')],
    [['Esc'], tr('Cofnij, odłóż, zamknij')]
  ],
  dotyk: [
    [[tr('lewy dół ekranu')], tr('Gałka do chodzenia; w aucie pokazuje, dokąd jechać')],
    [[tr('stuknięcie')], tr('Wybór i budowa')],
    [[tr('przycisk „Wysiądź”')], tr('Wysiadanie: z pociągu także w biegu, z auta i statku na postoju')],
    [[tr('jeden palec')], tr('Obrót widoku')],
    [[tr('dwa palce')], tr('Zbliżenie, a na końcu widok zza pleców i z oczu')]
  ],
  pad: [
    [[tr('lewa gałka')], tr('Chodzenie i celownik')],
    [[tr('prawa gałka')], tr('Widok')],
    [['Create'], tr('Widok zza pleców, z oczu i z góry')],
    [['L2', 'R2'], tr('Hamulec i gaz')],
    [['L1', 'R1'], tr('W aucie: hamulec ręczny')],
    [['←', '→'], tr('Kierunek na rozjeździe')],
    [['×'], tr('To, co podpowiada żółty przycisk')],
    [['↓'], tr('Następna podpowiedź')],
    [['□'], tr('Trąbienie albo krzyk')],
    [['↑'], tr('Gesty')],
    [['Options'], tr('Wszystkie przyciski ekranu')],
    [[tr('touchpad')], tr('Mapa')],
    [['△'], tr('W pojeździe: wysiadanie')],
    [['△', 'L1', 'R1'], tr('Narzędzia')],
    [['R3'], tr('Zawracanie albo obrót tego, co w ręku')],
    [['○'], tr('Cofnij, odłóż, zamknij')]
  ]
}
