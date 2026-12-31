import '../style/wgrze.css'
import {dokad, type Wiesc} from '../../shared/wiki.ts'

/**
 * Ta sama strona otwarta w oknie wiki w trakcie grania. Zostaje sama treść, a o tym, co dalej, decyduje gra
 * (`src/client/wiki/okno.ts`): stąd wychodzą do niej tylko krótkie wieści.
 */
export function wGrze(ramka: Element): void {
  const powiedz = (detail: Wiesc): void => void ramka.dispatchEvent(new CustomEvent('wiki', {detail}))
  const idz = ({pathname, search, hash}: URL | HTMLAnchorElement): void => powiedz({co: 'idz', adres: pathname + search + hash})
  document.documentElement.classList.add('w-grze')

  document.addEventListener('click', e => {
    const link = (e.target as Element).closest('a')
    // Ctrl, Shift i środkowy przycisk otwierają kartę tak samo jak wszędzie
    if (!link?.href || e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return
    if (!link.protocol.startsWith('http')) return
    const cel = dokad(link.href, location.href)
    if (cel === 'karta') {
      link.target = '_blank'
      link.rel = 'noopener'
      return
    }
    e.preventDefault()
    if (cel === 'tutaj') idz(link)
    else powiedz({co: 'zamknij'})
  })

  document.addEventListener('submit', e => {
    if (e.defaultPrevented) return
    const form = e.target as HTMLFormElement
    const cel = new URL(form.action)
    for (const [nazwa, wartosc] of new FormData(form)) cel.searchParams.set(nazwa, String(wartosc))
    if (dokad(cel.href, location.href) !== 'tutaj') return
    e.preventDefault()
    idz(cel)
  })

  const pisze = (): boolean => !!document.activeElement?.closest('input, textarea, select')
  addEventListener(
    'keydown',
    e => {
      const zwykly = !e.ctrlKey && !e.metaKey && !e.altKey
      if (e.code === 'Escape') {
        // Rozwinięte podpowiedzi zwija wyszukiwarka, a dopiero następny Esc zamyka okno. Wpisane słowo zostaje.
        if (document.activeElement?.getAttribute('aria-expanded') === 'true') return
        powiedz({co: 'zamknij'})
      } else if (e.code === 'KeyU' && zwykly && !e.repeat && !pisze()) powiedz({co: 'zamknij'})
      else if (e.altKey && (e.code === 'ArrowLeft' || e.code === 'ArrowRight')) powiedz({co: 'krok', ile: e.code === 'ArrowLeft' ? -1 : 1})
      else return
      e.preventDefault()
      e.stopImmediatePropagation()
    },
    {capture: true}
  )
  // Boczne przyciski myszy cofałyby całą grę
  for (const ruch of ['mousedown', 'mouseup'] as const)
    addEventListener(ruch, e => {
      if (e.button !== 3 && e.button !== 4) return
      e.preventDefault()
      if (ruch === 'mouseup') powiedz({co: 'krok', ile: e.button === 3 ? -1 : 1})
    })

  addEventListener('pagehide', () => powiedz({co: 'znika'}))
  powiedz({co: 'gotowa'})
}
