import {toMyto} from '../../shared/myto.ts'
import {tileKey} from '../../shared/geo.ts'
import type {MytoNaDrodze} from '../../shared/podroz.ts'
import {placNa, zasieg} from '../../shared/wezly.ts'
import type {Game} from '../game.ts'
import type {Player} from '../types.ts'
import {ileZaplaci} from './myto.ts'

/** Bramki na trasie z nawigacji: ile razem kosztują i którędy je objechać */

/** Tyle pól objazdu jest wart przejazd bez opłat. Dalej nikt nie pojedzie, żeby oszczędzić kilka złotych. */
const OBJAZD = 300
/** Z takim tempem (pola na sekundę) sprawdza się, czy bilet dożyje do bramek; kto jedzie szybciej, ten najwyżej miło się zdziwi */
const TEMPO = 3

/** Opłaty po kolei, tak jak spotka je kierowca. `trasa` to na przemian x i y kolejnych punktów. */
export function mytaNaDrodze(g: Game, p: Player, trasa: readonly number[]): MytoNaDrodze[] {
  const out: MytoNaDrodze[] = []
  const juz = new Map<number, number>()
  let za = 0
  let ostatnie: number | null = null
  for (let i = 2; i + 1 < trasa.length; i += 2) {
    const [ax, ay, bx, by] = trasa.slice(i - 2, i + 2) as [number, number, number, number]
    const long = Math.hypot(bx - ax, by - ay)
    const n = Math.max(1, Math.ceil(long))
    for (let k = 0; k <= n; k++) {
      const w = g.world.spis.na(Math.floor(ax + ((bx - ax) * k) / n), Math.floor(ay + ((by - ay) * k) / n)).find(toMyto)
      if (w && w.id !== ostatnie) {
        const at = za + (long * k) / n
        const zl = ileZaplaci(g, p, w, g.time + (at / TEMPO) * 1000, juz.get(w.owner))
        // Liczy się środek placu: kto stoi jeszcze przed szlabanem, ten ma tę opłatę przed sobą
        if (zl) out.push({id: w.id, zl, za: Math.round(at + placNa(w).long / 2)})
        juz.set(w.owner, (juz.get(w.owner) ?? 0) + zl)
      }
      ostatnie = w?.id ?? null
    }
    za += long
  }
  return out
}

/** Dopłata za wjazd z pola na pole dla kogoś, kto woli nadłożyć drogi; null = nie ma czego objeżdżać */
export function objazdMyta(g: Game, p: Player): ((z: number, na: number) => number) | null {
  const kafle = new Map<number, number>()
  for (const w of g.world.spis.all.values())
    if (toMyto(w) && ileZaplaci(g, p, w)) for (const q of zasieg(w)) kafle.set(tileKey(q.x, q.y), w.id)
  if (!kafle.size) return null
  return (z, na) => {
    const id = kafle.get(na)
    return id !== undefined && kafle.get(z) !== id ? OBJAZD : 0
  }
}
