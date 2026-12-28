import type {Action, Me} from '../shared/protocol.ts'
import {act, ui} from './state.ts'

/** Czym się właśnie jedzie, z tego się wysiada: pociąg, auto i statek mają osobne czynności, a gracz jeden klawisz */
export function exitOf(me: Pick<Me, 'riding' | 'auto' | 'statek'> | null): Action | null {
  if (!me) return null
  if (me.riding !== null) return {t: 'wysiadz'}
  if (me.auto !== null) return {t: 'wysiadz-auto'}
  return me.statek !== null ? {t: 'wysiadz-statek'} : null
}

let leaving = false

/** Wysiada ze wszystkiego, także w ruchu; o tym, czy wolno, decyduje serwer */
export async function getOff(): Promise<void> {
  const action = exitOf(ui.me)
  // Drugie wciśnięcie, zanim serwer odpowie, skończyłoby się dymkiem „nigdzie nie siedzisz”
  if (!action || leaving) return
  leaving = true
  try {
    await act(action)
  } finally {
    leaving = false
  }
}
