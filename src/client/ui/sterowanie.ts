/**
 * Ściąga ze sterowania do panelu ustawień. Same klawisze obsługuje input/, a to jest ich jedyny opis dla gracza,
 * więc po zmianie tam trzeba poprawić też tutaj.
 */
export const STEROWANIE: Record<'klawiatura' | 'dotyk' | 'pad', readonly (readonly [readonly string[], string])[]> = {
  klawiatura: [
    [['W', 'A', 'S', 'D'], 'Chodzenie i jazda'],
    [['Shift'], 'Bieg'],
    [['Q', 'R'], 'Obrót widoku'],
    [['R'], 'Obrót semafora, mostu albo budynku w ręku'],
    [['+', '−'], 'Zbliżenie'],
    [['V'], 'Widok zza pleców, z oczu i z góry'],
    [['E'], 'To, co podpowiada żółty przycisk'],
    [['Tab'], 'Następna podpowiedź'],
    [['Spacja'], 'Trąbienie albo krzyk'],
    [['T'], 'Zawracanie, a w aucie klakson'],
    [['Spacja', 'Shift'], 'W aucie: hamulec ręczny'],
    [['1', '…', '9'], 'Narzędzia z paska'],
    [['G'], 'Gesty'],
    [['F'], 'Rzut śnieżką albo pomidorem'],
    [['P'], 'Zdjęcie do albumu'],
    [['H', 'J', 'K', 'L'], 'Pojazdy, zlecenia, kalendarz, album'],
    [['M'], 'Mapa'],
    [['Enter'], 'Czat'],
    [['Esc'], 'Cofnij, odłóż, zamknij']
  ],
  dotyk: [
    [['lewy dół ekranu'], 'Gałka do chodzenia; w aucie pokazuje, dokąd jechać'],
    [['stuknięcie'], 'Wybór i budowa'],
    [['jeden palec'], 'Obrót widoku'],
    [['dwa palce'], 'Zbliżenie, a na końcu widok zza pleców i z oczu']
  ],
  pad: [
    [['lewa gałka'], 'Chodzenie i celownik'],
    [['prawa gałka'], 'Widok'],
    [['Create'], 'Widok zza pleców, z oczu i z góry'],
    [['L2', 'R2'], 'Hamulec i gaz'],
    [['L1', 'R1'], 'W aucie: hamulec ręczny'],
    [['←', '→'], 'Kierunek na rozjeździe'],
    [['×'], 'To, co podpowiada żółty przycisk'],
    [['↓'], 'Następna podpowiedź'],
    [['□'], 'Trąbienie albo krzyk'],
    [['↑'], 'Gesty'],
    [['Options'], 'Wszystkie przyciski ekranu'],
    [['touchpad'], 'Mapa'],
    [['△', 'L1', 'R1'], 'Narzędzia'],
    [['R3'], 'Zawracanie albo obrót tego, co w ręku'],
    [['○'], 'Cofnij, odłóż, zamknij']
  ]
}
