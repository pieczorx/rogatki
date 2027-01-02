import type {Cecha, NowaCecha} from './cecha.ts'
import {budynki} from './sekrety/budynki.ts'
import {daty} from './sekrety/daty.ts'
import {drogi} from './sekrety/drogi.ts'
import {ekran} from './sekrety/ekran.ts'
import {nazwy} from './sekrety/nazwy.ts'
import {type Dzial, type NowyDzial, Scena} from './sekrety/pomoc.ts'
import {razem} from './sekrety/razem.ts'
import {rzadkie} from './sekrety/rzadkie.ts'
import {rzeczy} from './sekrety/rzeczy.ts'
import {woda} from './sekrety/woda.ts'

/**
 * Easter eggi z listy `shared/sekrety/swiat.ts` na obrazie. Serwer mówi, co i gdzie się stało (efekt `dziw`), a każdy dział
 * ma swój plik w `sekrety/`. Zjawę serwer przypomina co kilka sekund, więc drugi raz ta sama już nie rusza.
 */
const DZIALY: readonly NowyDzial[] = [budynki, drogi, woda, rzeczy, nazwy, ekran, daty, razem, rzadkie]

export const sekretySwiat: NowaCecha = m => {
  const s = new Scena(m)
  const dzialy: Dzial[] = DZIALY.map(zrob => zrob(s))
  const cecha: Cecha = {
    offers: () => dzialy.flatMap(d => d.offers?.() ?? []),
    select: at => dzialy.some(d => d.select?.(at) ?? false),
    effect(e) {
      if (e.t !== 'dziw') {
        for (const d of dzialy) d.effect?.(e)
        return
      }
      const klucz = e.zjawa ? `zjawa${e.id}` : `${e.co}:${e.kto ?? ''}:${e.id ?? ''}`
      if (e.zjawa && s.trwa(klucz)) return
      for (const d of dzialy) {
        const pokaz = d.pokazy?.[e.co]?.(e)
        if (pokaz) s.graj(klucz, pokaz)
      }
    },
    update(f) {
      s.zacznij()
      for (const d of dzialy) d.update?.(f)
      s.skoncz(f)
    }
  }
  return cecha
}
