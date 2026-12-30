import type {Building, Player, Station, Train} from '../src/server/types.ts'
import {buildingType} from '../src/shared/catalog/buildings.ts'
import type {Goods} from '../src/shared/catalog/types.ts'
import {VEHICLES} from '../src/shared/catalog/vehicles.ts'
import type {Vehicle} from '../src/shared/catalog/types.ts'
import {Plac} from './plac.ts'

export const X = 3000
export const Y = 3000

/** Lokomotywa i wagony na dowolny towar, które mieszczą się na krótkim peronie */
export const LOK = 'sm42'
export const WAGON = 'towarowy-eaos'

/** Ciężarówka tylko do testów: prawdziwe są w catalog/ciezarowki.ts */
export const PROBNA: Vehicle = {
  id: 'ciezarowka-probna',
  name: 'Ciężarówka próbna',
  class: 'ciezarowka',
  traction: 'spalinowy',
  level: 1,
  price: 5000,
  speed: 6.5,
  pull: 0,
  seats: 0,
  cargo: 22,
  comfort: 1,
  joke: '',
  look: {
    body: 'skrzynia',
    nose: 'plaski',
    length: 1.8,
    sections: 1,
    colors: {body: '#888888', accent: '#888888', front: '#888888', roof: '#888888'},
    pattern: 'gladki'
  }
}
export const dodajProbna = (): void => void (VEHICLES as Map<string, Vehicle>).set(PROBNA.id, PROBNA)

/** Plac, na którym stoją też kopalnie, huty i magazyny, postawione wprost, bez pytania o złoże i materiały */
export class Kraina extends Plac {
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
    for (const t of this.world.pojazdy()) for (const c of t.cars) if (c.load?.goods === goods) sum += c.load.amount
    for (const d of this.world.transporty.values()) if (d.goods === goods) sum += d.n
    for (const p of this.world.players.values()) sum += p.depot[goods] ?? 0
    return sum
  }

  typ(s: Station, type: string): Station {
    s.type = type
    this.world.wezlyVersion++
    return s
  }
}
