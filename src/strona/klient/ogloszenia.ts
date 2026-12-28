import {pozwala, zapiszZgode, zgodaZ} from '../reklamy.ts'
import {pilnujZgody, wczytajGoogle, wykupione, zamow} from './google.ts'

/** Reklamy na stronach z treścią. Ten plik wczytuje się dopiero, gdy strona ma na nie miejsce, czyli po zgodzie. */
const miejsca = [...document.querySelectorAll<HTMLElement>('[data-ogloszenie]')]
const zgoda = zgodaZ(document.cookie)

const klucz = (): string | null => {
  try {
    return localStorage.getItem('rogatki-klucz')
  } catch {
    return null
  }
}
const sprzatnij = (z: 'nie' | 'brak'): void => {
  zapiszZgode(z)
  for (const m of miejsca) m.remove()
}

export async function pokaz(): Promise<void> {
  if (!pozwala(zgoda) || !miejsca.length) return
  if (await wykupione(klucz())) return sprzatnij('brak')
  const ins = miejsca[0]!.querySelector('ins')!
  pilnujZgody(zgoda === 'ponow', () => sprzatnij('nie'))
  await wczytajGoogle({client: ins.dataset.adClient!, proba: ins.dataset.adtest === 'on'})
  zamow(miejsca.length)
}
