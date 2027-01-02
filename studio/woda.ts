import {statekType} from '../src/shared/catalog/statki.ts'
import type {Action, ActionResult, StatekInfo} from '../src/shared/protocol.ts'

// Flota i mosty kogoś, kto gra od dawna: panele stoczni, statku i mostów w interfejs.html

const FLOTA = ['kuter', 'tramwaj-wodny', 'poduszkowiec', 'holownik'] as const

const most = (type: string, n: number, i: number): NonNullable<Extract<ActionResult, {ok: true}>['mosty']>[number] => ({
  type,
  n,
  dir: 2,
  x: i * 40,
  y: 0
})

export function udawanaWoda(
  ja: number,
  at: {x: number; y: number},
  zero: boolean
): {statki: StatekInfo[]; act: (a: Action) => ActionResult | null} {
  const statki = FLOTA.map(
    (type, i): StatekInfo => ({
      id: 9501 + i,
      type,
      name: statekType(type).name,
      color: statekType(type).colors[0]!,
      owner: ja,
      ownerName: 'Zwrotniczy',
      x: at.x + 6 + i * 3,
      y: at.y + 9,
      angle: 0,
      helm: null,
      fuel: 0.7
    })
  )

  const mosty = [most('drewniany', 3, 0), most('drewniany', 3, 1), most('kamienny', 5, 2), most('zwodzony', 3, 3), most('linowa', 12, 4)]
  return {
    statki,
    act(a) {
      if (a.t === 'moje-mosty') return {ok: true, mosty: zero ? [] : mosty}
      if (a.t === 'statki') return {ok: true, statki: zero ? [] : statki, stops: []}
      return null
    }
  }
}
