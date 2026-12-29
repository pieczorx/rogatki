import {dopisz, SPRZED} from '../../shared/nowosci/index.ts'
import {type Doer, text} from './wejscie.ts'

/** Więcej naraz nie ma w żadnej wersji, a lista przychodzi z sieci */
const MOST = 300

/** Co gracz już obejrzał. Zostaje przy postaci, więc drugi komputer nie pokazuje tego samego od nowa. */
export const doNowosci: Doer = (g, p, a) => {
  if (a.t !== 'obejrzane') return undefined
  const ids: unknown = a.ids
  p.nowosci = dopisz(p.nowosci ?? SPRZED, Array.isArray(ids) ? ids.slice(0, MOST).map(text) : [])
  g.world.touch('gracz', p)
  return {ok: true}
}
