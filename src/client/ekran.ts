import {reactive} from 'vue'
import {tr} from '../shared/i18n/tlumacz.ts'
import {toast} from './state.ts'

/**
 * Pełny ekran z przycisku, bo F11 nie ma tablet ani gra otwarta wewnątrz innej aplikacji. Stan bierze się z przeglądarki,
 * a nie z kliknięć: z pełnego ekranu wychodzi się też klawiszem Esc i gestem systemu.
 */
export const ekran = reactive({
  /** iPhone nie pozwala na to żadnej stronie, a ramka na obcej stronie tylko wtedy, gdy ktoś jej pozwolił */
  mozna: false,
  pelny: false
})

if (typeof document !== 'undefined') {
  ekran.mozna = document.fullscreenEnabled === true
  document.addEventListener('fullscreenchange', () => (ekran.pelny = document.fullscreenElement !== null))
}

/** Chrome i Edge oddają stronie Esc na pełnym ekranie; TypeScript jeszcze o tym nie wie */
type ZKlawiatura = Navigator & {keyboard?: {lock?: (keys: string[]) => Promise<void>}}

export async function przelaczEkran(): Promise<void> {
  try {
    if (document.fullscreenElement) {
      await document.exitFullscreen()
      return
    }
    await document.documentElement.requestFullscreen({navigationUI: 'hide'})
  } catch {
    toast(tr('Przeglądarka nie zgodziła się na pełny ekran'), 'zle')
    return
  }
  // Krótki Esc ma zamykać panel, a nie pełny ekran. Przytrzymany wychodzi z niego zawsze, pilnuje tego przeglądarka.
  await (navigator as ZKlawiatura).keyboard?.lock?.(['Escape']).catch(() => undefined)
}
