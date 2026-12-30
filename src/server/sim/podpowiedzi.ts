import {buildingType} from '../../shared/catalog/buildings.ts'
import {msg} from '../../shared/i18n/tlumacz.ts'
import {czemuPusto} from '../../shared/lokatorzy.ts'
import type {Game} from '../game.ts'

/** Tyle dom stoi pusty, zanim gra powie dlaczego: zwykle ktoś zdąży się wprowadzić */
const PUSTY_MS = 100_000
/** I tyle potem milczy: kto już wie, ten właśnie buduje przystanek */
const PRZERWA_MS = 15 * 60_000
/** Kto ma całe miasto, ten wie, skąd się biorą lokatorzy */
const NAJWYZEJ_DOMOW = 6

/** Numer domu -> od kiedy nikt w nim nie mieszka. Po restarcie liczy się od nowa. */
const puste = new WeakMap<Game, Map<number, number>>()

/** Co dziesięć sekund: kto postawił dom i czeka na lokatora, dowiaduje się, czego brakuje */
export function stepPodpowiedzi(g: Game): void {
  let od = puste.get(g)
  if (!od) puste.set(g, (od = new Map()))
  const nadal = new Set<number>()
  for (const {player: p} of g.sessions.values()) {
    const domy = [...(g.world.estates.get(p.id) ?? [])].map(id => g.world.buildings.get(id)!).filter(b => buildingType(b.type).housing)
    if (domy.length > NAJWYZEJ_DOMOW) continue
    for (const b of domy) {
      if (b.people || b.budowa || b.town === null) continue
      nadal.add(b.id)
      const start = od.get(b.id) ?? g.time
      od.set(b.id, start)
      if (g.time - start < PUSTY_MS || !g.ready(p, 'pusty-dom', PRZERWA_MS)) continue
      const przystanek = [...g.world.stations.values()].some(s => s.town === b.town)
      g.toast(
        p,
        msg('Nikt nie mieszka: {dom}. {czemu}', {
          dom: msg(buildingType(b.type).name),
          czemu: czemuPusto(g.world.towns.get(b.town)?.population ?? 0, przystanek)
        })
      )
    }
  }
  for (const id of od.keys()) if (!nadal.has(id)) od.delete(id)
}
