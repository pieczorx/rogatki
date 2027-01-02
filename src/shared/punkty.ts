/** Skąd biorą się punkty doświadczenia. Kto je daje, podaje źródło w `g.experience(p, ile, za)`. */
export const ZRODLA_PUNKTOW = {
  pasazerowie: 'Pasażerowie',
  czynsz: 'Czynsz',
  towary: 'Towary',
  budowa: 'Budowanie',
  ziemia: 'Ziemia',
  tabor: 'Zakupy pojazdów',
  cele: 'Cele',
  misje: 'Misje i zlecenia',
  przygody: 'Przygody',
  sekrety: 'Sekrety',
  inne: 'Cała reszta'
} as const
export type ZrodloPunktow = keyof typeof ZRODLA_PUNKTOW
export type Punkty = Partial<Record<ZrodloPunktow, number>>
