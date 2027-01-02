// Składy i rampy na makiecie: ?towary=1&przy=205,365&miejsce=... stawia w rzędzie wszystkie magazyny, zakłady i rampy,
// a zapas na nich rośnie i maleje, więc widać sterty, hałdy, światła bram i pracujące suwnice. Ładują się też wagony w pociągach.
import {world} from '../src/client/world.ts'
import {NA_ZDJECIU} from '../src/client/render/models/zapas.ts'
import {SKLADY} from '../src/client/render/models/sklady.ts'
import {buildingType, BUILDINGS} from '../src/shared/catalog/buildings.ts'
import {STOPS} from '../src/shared/catalog/przystanki.ts'
import type {Goods} from '../src/shared/catalog/types.ts'
import {vehicle} from '../src/shared/catalog/vehicles.ts'
import {miejscePrzegrody} from '../src/shared/wagony.ts'
import type {BuildingInfo, StationInfo} from '../src/shared/protocol.ts'
import {miejsceNa, PLAC, rampaOf} from '../src/shared/surowce.ts'

const TAKT_MS = 900
const NA_WAGONY: readonly Goods[] = ['wegiel', 'ruda', 'zboze', 'deski', 'cegly']

/** `ruch` 0 = zapas stoi w miejscu, 1 = zmienia się co takt; `ile` to początkowe zapełnienie */
export function postawSklady(przy: {x: number; y: number}, me: number, ile: number, ruch: boolean, tylko: readonly string[] | null): void {
  const budynki: BuildingInfo[] = []
  const stacje: StationInfo[] = []
  let [bx, sx] = [przy.x, przy.x]
  let id = 900_000
  for (const typ of Object.keys(SKLADY)) {
    if (tylko && !tylko.includes(typ)) continue
    const stop = STOPS.get(typ)
    if (BUILDINGS.has(typ)) {
      const {size} = buildingType(typ)
      budynki.push({id: id++, type: typ, x: bx, y: przy.y - size, turn: 0, town: null, owner: me, stock: {}})
      bx += size + 1
    } else if (stop) {
      const half = stop.long >> 1
      sx += half
      const layer = stop.layers[0]!
      stacje.push({
        id: id++,
        name: stop.name,
        layer,
        x: sx,
        y: przy.y + 4,
        axis: 2,
        side: 4,
        type: typ,
        level: 1,
        owner: me,
        town: null,
        waiting: [],
        cargo: {}
      })
      sx += half + 2
    }
  }
  let takt = 0
  const zapas = (typ: string, i: number, miejsce: (g: Goods) => number): Partial<Record<Goods, number>> =>
    Object.fromEntries(
      NA_ZDJECIU[typ]!.map((g, k) => {
        const fala = ruch ? 0.5 + 0.5 * Math.sin(takt * 0.35 + i * 1.3 + k * 2.1) : 1
        return [g, Math.round(miejsce(g) * ile * fala)]
      })
    )
  const rozglos = (): void => {
    for (const [i, b] of budynki.entries())
      world.putBuilding({...b, stock: zapas(b.type, i, g => miejsceNa(buildingType(b.type), g) || PLAC)})
    for (const [i, s] of stacje.entries())
      world.putStation({...s, cargo: zapas(s.type!, i, () => rampaOf(STOPS.get(s.type!)!)?.miejsce ?? PLAC)})
    const sklady = [...world.trains.values()].filter(t => t.cars.some(c => vehicle(c.type).cargo))
    world.putTrains(
      sklady.map((t, n) => ({
        ...t,
        cars: t.cars.map((c, i) => {
          const v = vehicle(c.type)
          const {cargo = 0} = v
          const fala = ruch ? 0.5 + 0.5 * Math.sin(takt * 0.35 + i * 0.4) : 1
          if (!cargo) return c
          const towar = (k: number): Goods => NA_WAGONY[(n + (i >> 1) + k) % NA_WAGONY.length]!
          if (!v.przegrody) return {...c, load: {goods: v.wozi ?? towar(0), amount: Math.round(cargo * ile * fala)}}
          const przegrody = Array.from({length: v.przegrody}, (_, k) => ({
            load: {goods: towar(k), amount: Math.round(miejscePrzegrody(v, k) * ile * fala)}
          }))
          return {...c, przegrody}
        })
      }))
    )
    takt++
  }
  rozglos()
  if (ruch) setInterval(rozglos, TAKT_MS)
}
