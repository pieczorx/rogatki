import {kierunek} from '../../shared/kursy.ts'
import type {TrainInfo} from '../../shared/protocol.ts'
import {dokad} from '../ui/pamiec.ts'
import {type Kierunek, naWyswietlacz} from './vehicles/napis.ts'

/** Numer linii i cel na wyświetlacz pojazdu z kursem. Nazwę, której przeglądarka nie zna, sama dopytuje serwer. */
export function naTablice(t: TrainInfo): Kierunek | null {
  const id = t.driver?.kind === 'maszynista' && t.stops.length > 1 ? kierunek(t) : undefined
  const nazwa = id === undefined ? undefined : dokad(id)?.name
  return nazwa || t.linia ? {linia: t.linia ?? '', cel: nazwa ? naWyswietlacz(nazwa) : ''} : null
}
