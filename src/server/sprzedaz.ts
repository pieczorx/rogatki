import {type Opis, zdarzenie} from './analityka.ts'
import {KLUCZE} from './klucze.ts'

/** Kasa ma klucze próbne: nikt naprawdę nie płaci */
export const kasaProbna = (): boolean => /^[rs]k_test_/.test(KLUCZE.stripe ?? '')

/**
 * Jeden krok sprzedaży w statystykach, od otwarcia kasy po rezygnację z biletu. Próbny ma osobną nazwę, więc nigdy nie
 * zawyży przychodu, a zakładka „Sprzedaż” pokazuje próby tylko wtedy, gdy kasa jest próbna.
 */
export const krokSprzedazy = (nazwa: string, opis: Opis, proba = kasaProbna()): void => zdarzenie(proba ? `${nazwa}-probny` : nazwa, opis)
