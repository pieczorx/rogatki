import {wDrodze} from '../src/server/sim/przewozy.ts'
import {zasiegNaTragarzy} from '../src/server/sim/trasy.ts'
import type {Building, Player, Station, Train} from '../src/server/types.ts'
import {buildingType} from '../src/shared/catalog/buildings.ts'
import type {Goods} from '../src/shared/catalog/types.ts'
import {vehicle} from '../src/shared/catalog/vehicles.ts'
import type {Action, ActionResult} from '../src/shared/protocol.ts'
import {ladunki} from '../src/shared/wagony.ts'
import {Plac} from './plac.ts'

export const X = 3000
export const Y = 3000

/** Lokomotywa i wagony na dowolny towar, które mieszczą się na krótkim peronie */
export const LOK = 'sm42'
export const WAGON = 'towarowy-eaos'

/** Co wiozą wagony, po jednym wpisie na wagon i towar, na przykład „ruda 30”: przegrody jednego wagonu liczą się razem */
export const ladunek = (t: Pick<Train, 'cars'>): string[] =>
  t.cars.flatMap(c => {
    const razem = new Map<Goods, number>()
    for (const {goods, amount} of ladunki(c)) razem.set(goods, (razem.get(goods) ?? 0) + amount)
    return [...razem].map(([goods, n]) => `${goods} ${n}`)
  })
export const sztuk = (t: Pick<Train, 'cars'>): number => t.cars.flatMap(ladunki).reduce((sum, l) => sum + l.amount, 0)

/** Średnia ciężarówka: 22 sztuki, prawie tyle co wagon */
export const CIEZAROWKA = vehicle('jelcz-315')

/** Plac, na którym stoją też kopalnie, huty i magazyny, postawione wprost, bez pytania o złoże i materiały */
export class Kraina extends Plac {
  /** Zatrudnia tragarzy na wszystkim, co stoi blisko siebie, tak jak robi to przeniesienie starego świata */
  dopinaj = true

  dopnij(): void {
    if (this.dopinaj) zasiegNaTragarzy(this.game)
  }

  override do(p: Player, action: Action): Extract<ActionResult, {ok: true}> {
    this.dopnij()
    return super.do(p, action)
  }

  override refusal(p: Player, action: Action): string {
    this.dopnij()
    return super.refusal(p, action)
  }

  override run(seconds: number, each?: () => boolean | void): boolean {
    this.dopnij()
    return super.run(seconds, each)
  }

  budynek(type: string, x: number, y: number, {owner = this.p as Player | null, stock = {} as Building['stock']} = {}): Building {
    buildingType(type)
    const b: Building = {
      id: this.world.newId(),
      type,
      x: X + x,
      y: Y + y,
      town: null,
      owner: owner?.id ?? null,
      stock,
      staff: 1
    }
    this.world.addBuilding(b)
    return b
  }

  /** Skład towarowy z czołem na polu (x, y) */
  towarowy(x: number, y = 0, wagonow = 2, wagon = WAGON, lok = LOK, owner = this.p): Train {
    const t = this.pociag(lok, x, y, {owner})
    for (let i = 0; i < wagonow; i++) t.cars.push({type: wagon})
    return t
  }

  /** Wagony z towarem i to, co leży na rampach i w budynkach, razem: nic nie ma prawa zginąć */
  razem(goods: Goods): number {
    let sum = 0
    for (const b of this.world.buildings.values()) sum += b.stock[goods] ?? 0
    for (const s of this.world.stations.values()) sum += s.cargo[goods] ?? 0
    for (const t of this.world.pojazdy()) for (const l of t.cars.flatMap(ladunki)) if (l.goods === goods) sum += l.amount
    for (const d of this.world.transporty.values()) if (d.goods === goods) sum += d.n
    for (const l of wDrodze(this.game)) if (l.goods === goods) sum += l.n
    for (const p of this.world.players.values()) sum += p.depot[goods] ?? 0
    return sum
  }

  typ(s: Station, type: string): Station {
    s.type = type
    this.world.wezlyVersion++
    return s
  }
}
