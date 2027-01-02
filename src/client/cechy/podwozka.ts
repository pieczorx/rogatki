import type {AutoInfo} from '../../shared/protocol.ts'
import {phone} from '../state.ts'
import {world} from '../world.ts'

/** Czy kierowca tego auta weźmie mnie ze sobą: wozi się tylko znajomych, a własnym autem jedzie się zawsze */
export const zabierze = ({owner, driver}: Pick<AutoInfo, 'owner' | 'driver'>, ja: number): boolean =>
  owner === ja || (driver?.kind === 'gracz' && (phone.state?.friends.some(f => f.id === driver.id) ?? true))

/** Czy ta osoba siedzi właśnie za kierownicą, czyli mogłaby kogoś podwieźć */
export function siedziZa(id: number): boolean {
  for (const {info} of world.autos.values()) if (info.driver?.kind === 'gracz' && info.driver.id === id) return true
  return false
}
