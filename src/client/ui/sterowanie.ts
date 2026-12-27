/**
 * Ściąga ze sterowania do panelu ustawień. Same klawisze obsługuje input/, a to jest ich jedyny opis dla gracza,
 * więc po zmianie tam trzeba poprawić też tutaj.
 */
export const STEROWANIE: Record<'klawiatura' | 'dotyk' | 'pad', readonly (readonly [readonly string[], string])[]> = {
  klawiatura: [
    [['W', 'A', 'S', 'D'], 'Chodzenie i jazda'],
    [['Shift'], 'Bieg'],
    [['Q', 'R'], 'Obrót widoku'],
    [['+', '−'], 'Zbliżenie'],
    [['E'], 'To, co podpowiada żółty przycisk'],
    [['Spacja'], 'Trąbienie albo krzyk'],
    [['T'], 'Zawracanie'],
    [['1', '…', '9'], 'Narzędzia z paska'],
    [['M'], 'Mapa'],
    [['Enter'], 'Czat'],
    [['Esc'], 'Cofnij, odłóż, zamknij']
  ],
  dotyk: [
    [['lewy dół ekranu'], 'Gałka do chodzenia'],
    [['stuknięcie'], 'Wybór i budowa'],
    [['jeden palec'], 'Obrót widoku'],
    [['dwa palce'], 'Zbliżenie']
  ],
  pad: [
    [['lewa gałka'], 'Chodzenie i celownik'],
    [['prawa gałka'], 'Widok'],
    [['L2', 'R2'], 'Hamulec i gaz'],
    [['←', '→'], 'Kierunek na rozjeździe'],
    [['×'], 'To, co podpowiada żółty przycisk'],
    [['□'], 'Trąbienie albo krzyk'],
    [['△', 'L1', 'R1'], 'Narzędzia'],
    [['R3'], 'Zawracanie'],
    [['○'], 'Cofnij, odłóż, zamknij']
  ]
}
