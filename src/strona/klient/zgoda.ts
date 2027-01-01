import type {SposobZgody} from '../../shared/analityka.ts'
import {pozwala, zapiszZgode, zgodaZ} from '../reklamy.ts'
import {gpc, statystyki, zapiszDecyzje} from './analityka.ts'

/** Okno zgody na stronach. Wkłada je serwer, schowane, a tutaj jest to, kiedy się pokazuje i co robią przyciski. */

const okno = document.querySelector<HTMLElement>('[data-zgoda]')
const reklamy = okno?.dataset.reklamy
const czesc = <T extends HTMLElement>(what: string): T | null => okno?.querySelector<T>(what) ?? null
const pole = (name: string): HTMLInputElement | null => czesc<HTMLInputElement>(`input[name="${name}"]`)

/** Drugi widok, z osobnym przełącznikiem na każdą rzecz */
function rozwin(): void {
  for (const what of ['[data-wybory]', '[data-odpowiedz="zapisz"]']) czesc(what)!.hidden = false
  czesc('[data-odpowiedz="wybieram"]')!.hidden = true
  czesc('[data-gpc]')!.hidden = !gpc()
  const [s, r] = [pole('statystyki'), pole('reklamy')]
  if (s) s.checked = statystyki() === true
  if (r) r.checked = !gpc() && pozwala(zgodaZ(document.cookie))
  for (const one of [s, r]) if (one) one.disabled = gpc()
}

function zapisz(tak: boolean, oReklamy: boolean | undefined, jak: SposobZgody): void {
  okno!.hidden = true
  const przedtem = zgodaZ(document.cookie)
  const cofa = statystyki() === true && !tak
  zapiszDecyzje({statystyki: tak, ...(oReklamy !== undefined && {reklamy: oReklamy}), jak: cofa ? 'cofniecie' : jak})
  if (oReklamy === undefined || (przedtem !== null && oReklamy === pozwala(przedtem))) return
  // Kto zmienił zdanie na „tak”, ten chce przejrzeć szczegóły, więc Google też pyta od nowa
  zapiszZgode(oReklamy ? (przedtem === null ? 'tak' : 'ponow') : 'nie')
  // Nowe odwiedziny, bo to serwer decyduje, czy na stronie wolno działać skryptom Google
  location.reload()
}

/** Zwraca true, gdy kliknięcie było w okno zgody albo w odnośnik, który je otwiera */
export function klikZgody(at: Element): boolean {
  if (!okno) return false
  if (at.closest('[data-zmien-zgode]')) {
    rozwin()
    okno.hidden = false
    okno.querySelector<HTMLElement>('input:not(:disabled), button')?.focus()
    return true
  }
  const wybor = at.closest<HTMLElement>('[data-odpowiedz]')?.dataset.odpowiedz
  if (!wybor) return false
  if (wybor === 'wybieram') {
    rozwin()
    return true
  }
  if (wybor === 'zapisz') zapisz(!!pole('statystyki')?.checked, pole('reklamy')?.checked, 'wybor')
  else {
    // Kto odpowiedział o reklamach wcześniej, tego pierwsze pytanie już o nich nie wspomina, więc niczego w nich nie zmienia
    const rozwiniete = !czesc('[data-wybory]')!.hidden
    const pytaLO = reklamy === 'pytaj' || (rozwiniete && reklamy !== undefined)
    zapisz(wybor === 'tak', pytaLO ? wybor === 'tak' : undefined, wybor === 'tak' ? 'wszystko' : 'nic')
  }
  return true
}

/** Pokazuje pytanie komuś, kto jeszcze nie odpowiedział. Przeglądarki z sygnałem GPC nikt nie pyta. */
export function zapytaj(): void {
  // Nic nie może leżeć na reklamie, bo kto odpowiada, trafiłby w nią palcem; zapyta następna strona
  if (!okno || gpc() || document.querySelector('[data-ogloszenie]')) return
  if (statystyki() === null || reklamy === 'pytaj') okno.hidden = false
}
