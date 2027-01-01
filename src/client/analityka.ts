import {watch} from 'vue'
import {zacznij, zbiera, zglos} from '../strona/klient/analityka.ts'
import {profile} from './profile.ts'
import {ui} from './state.ts'
import {jak} from './ui/jak.ts'

/**
 * Co w samej grze trafia do statystyk. Bez zgody `zglos` nic nie robi, więc warunków tu nie ma. Nowe miejsce w grze może
 * zgłosić swoje zdarzenie tak samo: `zglos('rodzaj', {co: '…'})`, a przyciski liczą się tylko w pudełkach z `data-licz`.
 */

zacznij('gra')

/** Ile sekund stał otwarty panel, wiki albo karta z objaśnieniem */
function stoper(rodzaj: 'panel' | 'objasnienie', co: () => string | null): void {
  let otwarty: {co: string; od: number} | null = null
  watch(co, teraz => {
    if (otwarty) zglos(rodzaj, {co: otwarty.co, ile: Math.round((performance.now() - otwarty.od) / 1000)})
    otwarty = teraz ? {co: teraz, od: performance.now()} : null
  })
}
stoper('panel', () => (ui.wiki ? 'wiki' : (ui.panel?.kind ?? null)))
stoper('objasnienie', () => jak.otwarte)

const CO_ILE_MS = 60_000
const PROBKA_MS = 5000
/** Raz na minutę przez pięć sekund liczy klatki, które przeglądarka naprawdę pokazała */
setInterval(() => {
  if (!zbiera() || ui.phase !== 'gra' || document.hidden) return
  const od = performance.now()
  let ile = 0
  const klatka = (teraz: number): void => {
    ile++
    if (teraz - od < PROBKA_MS) requestAnimationFrame(klatka)
    else if (!document.hidden) zglos('klatki', {co: profile.quality ?? 'sama', ile: Math.round((ile * 1000) / (teraz - od))})
  }
  requestAnimationFrame(klatka)
}, CO_ILE_MS)
