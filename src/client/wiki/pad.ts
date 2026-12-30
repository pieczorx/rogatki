import {KIERUNKOWE, najblizszy, type ZPada} from '../input/menu.ts'

const CELE = 'a[href], button, input, select, summary'
/** Ile wysokości okna przewija jedno naciśnięcie, gdy w tę stronę nie widać żadnego odnośnika */
const KROK = 0.4

/**
 * Pad w treści wiki. Krzyżak przechodzi po odnośnikach, które widać, a gdy dalej jest sam tekst, przewija go,
 * więc niczego nie przeskoczy się nieprzeczytanego. Zwraca false, gdy ma się tym zająć zwykłe menu.
 */
export function padem({przycisk, repeat}: ZPada, ramka: HTMLIFrameElement, doPaska: () => void): boolean {
  const kierunek = KIERUNKOWE[przycisk]
  if (document.activeElement !== ramka) {
    if (kierunek !== 'dol') return false
    ramka.focus()
    return true
  }
  const {contentWindow: okno, contentDocument: dom} = ramka
  if (!okno || !dom) return false
  const wybrany = dom.activeElement === dom.body ? null : (dom.activeElement as HTMLElement | null)
  if (przycisk === 'krzyzyk') {
    if (wybrany?.matches('select')) {
      const lista = wybrany as HTMLSelectElement
      lista.selectedIndex = (lista.selectedIndex + 1) % lista.length
      lista.dispatchEvent(new Event('input', {bubbles: true}))
    } else wybrany?.click()
    return true
  }
  if (!kierunek) return false

  const {innerHeight: wys, innerWidth: szer} = okno
  const widac = (r: DOMRect): boolean => r.bottom > 0 && r.top < wys && r.width > 0
  const cele = [...dom.querySelectorAll<HTMLElement>(CELE)]
    .filter(el => el !== wybrany && el.checkVisibility({visibilityProperty: true}))
    .map(el => ({el, r: el.getBoundingClientRect()}))
    .filter(({r}) => widac(r))
  const stad = wybrany?.getBoundingClientRect()
  // Bez wybranego odnośnika zaczyna się od krawędzi, od której się idzie
  const brzeg = kierunek === 'gora' ? wys : 0
  const skad = stad && widac(stad) ? stad : {left: 0, right: szer, top: brzeg, bottom: brzeg}
  const numer = najblizszy(
    skad,
    cele.map(c => c.r),
    kierunek
  )
  const cel = cele[numer]?.el
  if (cel) {
    cel.focus({preventScroll: true, focusVisible: true})
    cel.scrollIntoView({block: 'nearest', behavior: 'instant'})
  } else if (kierunek === 'gora' && okno.scrollY <= 0) doPaska()
  else if (kierunek === 'gora' || kierunek === 'dol')
    okno.scrollBy({top: (kierunek === 'dol' ? KROK : -KROK) * wys, behavior: repeat ? 'instant' : 'auto'})
  return true
}
