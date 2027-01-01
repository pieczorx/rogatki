import {reactive, watch} from 'vue'
import type {MojBilet} from '../shared/moj-bilet.ts'
import {kup, policzChec, powod} from './kasa.ts'
import {openPanel, ui} from './state.ts'
import {pytaj, uslugi} from './uslugi.ts'

// --- Zakup: najpierw konto, potem kasa ---

type Miesiac = 'bilet' | 'bilet-raz'

/** Logowanie przez Google albo Facebooka przeładowuje stronę, a po nim ma się otworzyć kasa, do której ktoś szedł */
const PO_DRODZE = 'wykolejka-po-konto'
const PAMIETA_MS = 30 * 60_000

function zapamietaj(co: Miesiac | null): void {
  try {
    if (co) sessionStorage.setItem(PO_DRODZE, `${co} ${Date.now()}`)
    else sessionStorage.removeItem(PO_DRODZE)
  } catch {
    // Tryb prywatny: po zalogowaniu trzeba kliknąć jeszcze raz
  }
}
function poDrodze(): Miesiac | null {
  try {
    const [co, kiedy] = (sessionStorage.getItem(PO_DRODZE) ?? '').split(' ')
    return (co === 'bilet' || co === 'bilet-raz') && Date.now() - Number(kiedy) < PAMIETA_MS ? co : null
  } catch {
    return null
  }
}
export const idziePoBilet = (): boolean => uslugi.bilet && !ui.me?.konto && poDrodze() !== null

export function kupBilet(co: Miesiac): void {
  if (ui.me?.konto) return kup(co)
  zapamietaj(co)
  policzChec(co, false)
  openPanel({kind: 'konto'})
}

watch(
  () => ui.phase === 'gra' && !!ui.me?.konto,
  maKonto => {
    const co = maKonto ? poDrodze() : null
    if (!maKonto) return
    zapamietaj(null)
    if (co) kup(co)
  }
)
watch(
  () => ui.panel?.kind,
  (teraz, przedtem) => {
    // Zamknięty panel konta to rezygnacja z kasy: następne logowanie ma już o niej nie pamiętać
    if (przedtem === 'konto' && teraz !== 'kasa' && ui.phase === 'gra' && !ui.me?.konto) zapamietaj(null)
  }
)

// --- To, co robi się z biletem ---

export const robi = reactive({czeka: false, blad: ''})

/** Odmowa zostaje w panelu, obok przycisku. Oddaje liczbę miesięcy z kodu, a przy reszcie czynności 0. */
async function zmien(co: 'rezygnuj' | 'wznow' | 'odstap' | 'kod', said: object = {}): Promise<number | null> {
  if (robi.czeka) return null
  Object.assign(robi, {czeka: true, blad: ''})
  try {
    const wynik = await pytaj<{bilet: MojBilet | null; months?: number}>(`/api/bilet/${co}`, {method: 'POST', body: JSON.stringify(said)})
    if (ui.me) ui.me.bilet = wynik.bilet
    return wynik.months ?? 0
  } catch (error) {
    robi.blad = powod(error)
    return null
  } finally {
    robi.czeka = false
  }
}
export const zrezygnuj = (): Promise<number | null> => zmien('rezygnuj')
export const wznow = (): Promise<number | null> => zmien('wznow')
export const odstap = (): Promise<number | null> => zmien('odstap')
export const uzyjKodu = (code: string): Promise<number | null> => zmien('kod', {code})
