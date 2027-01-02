import {tr} from '../../shared/i18n/tlumacz.ts'
import {marginFor} from '../../shared/jazda.ts'
import type {BuildingInfo} from '../../shared/protocol.ts'
import {openPanel, ui} from '../state.ts'
import {naleje, zbiornikU} from '../tankowanie.ts'
import {zl} from '../ui/slowa.ts'

type Dodaj = (id: string, icon: string, text: string, run: () => void) => void

/**
 * Podpowiedź przy dystrybutorze, ta sama z auta i ze steru: ile to będzie kosztować, a na suchej stacji, że nie ma czego lać.
 * Zamiast martwego przycisku otwiera się wtedy panel stacji, bo tam widać, skąd wziąć paliwo.
 */
export function tankowanie(
  add: Dodaj,
  stand: BuildingInfo,
  bak: number,
  koszt: (part: number) => number,
  slowo: string,
  lej: () => void
): void {
  const part = naleje(stand, bak, koszt)
  if (part < 0.01) return add('tankuj', 'dystrybutor', tr('Brak paliwa'), () => openPanel({kind: 'budynek', id: stand.id}))
  const {id} = ui.me!
  // Ze swojego zbiornika za darmo: to paliwo jest już zapłacone
  const cena = stand.owner === id && zbiornikU(stand) ? 0 : koszt(part) * (1 + marginFor(stand, id))
  add('tankuj', 'dystrybutor', `${tr(slowo)}: ${zl(Math.ceil(cena))}`, lej)
}
