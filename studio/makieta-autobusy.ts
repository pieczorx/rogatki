import {vehicle} from '../src/shared/catalog/vehicles.ts'
import {chunkAt, CHUNK, chunkOf, type Point} from '../src/shared/geo.ts'
import {Nawigacja} from '../src/shared/nawigacja.ts'
import type {Odcinek} from '../src/shared/pasy.ts'
import type {TrainInfo} from '../src/shared/protocol.ts'
import {DRUT_ULICY} from '../src/shared/rail.ts'
import {planujSiec} from '../src/shared/siec.ts'
import {poSzlaku, prosty} from '../src/shared/szlak.ts'
import {world} from '../src/client/world.ts'

// Autobusy na ulicach makiety: `autobusy=ikarus-280,trollino-18` albo `autobusy=1` z domyślnym zestawem, `przy=x,y`

const ZESTAW = ['ikarus-280', 'trollino-18', 'ogorek', 'routemaster', 'solaris-12']

const najblizej = (at: Point, zajete: ReadonlySet<Odcinek>): Odcinek | null => {
  for (let far = 0; far < 14; far++)
    for (let dx = -far; dx <= far; dx++)
      for (let dy = -far; dy <= far; dy++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== far) continue
        for (const o of world.mapa.ziemia(at.x + dx, at.y + dy)?.odcinki ?? []) if (o.rodzaj !== 'tramwaj' && prosty(o) && !zajete.has(o)) return o
      }
  return null
}

export function wypuscAutobusy(lista: string, at: Point, owner: number, v: number): number[] {
  const nawi = new Nawigacja(world)
  const zajete = new Set<Odcinek>()
  const ids = lista === '1' ? ZESTAW : lista.split(',')
  return ids.flatMap((type, i) => {
    const typ = vehicle(type)
    const first = najblizej(at, zajete)
    if (!first) return []
    const odc = [first]
    for (let n = 0; n < 160; n++) {
      const next = nawi.wybierz(odc.at(-1)!, 0, null)
      if (!next) break
      odc.push(next.o)
    }
    const long = typ.look.length * typ.look.sections
    let n = 0
    for (let far = 0; far < long + 0.3; far += odc[n++]!.linia.long) zajete.add(odc[n]!)
    for (const o of odc.slice(0, n + 1)) zajete.add(o)
    const m = {...poSzlaku(odc, n, 0.5), v, target: v}
    const id = 900_000 + i
    if (typ.class === 'trolejbus') {
      const pola = odc.map(o => ({x: Math.floor(o.linia.p[0]! + 0.001), y: Math.floor(o.linia.p[1]! + 0.001)}))
      for (const q of planujSiec(world, pola).pola) {
        const c = world.chunks.get(chunkAt(q.x, q.y))
        const k = chunkOf(chunkAt(q.x, q.y))
        if (c) c.wire[(q.y - k.y * CHUNK) * CHUNK + q.x - k.x * CHUNK]! |= DRUT_ULICY
      }
    }
    const info = {
      id,
      name: typ.name,
      owner,
      ownerName: '',
      layer: 'bus',
      cars: [{type}],
      driver: {kind: 'maszynista', name: 'Zdzisław'},
      stops: [],
      next: 0,
      status: v ? 'jazda' : 'stacja',
      seats: typ.seats,
      passengers: [[1, Math.round(typ.seats * 0.7)]]
    } as unknown as TrainInfo
    world.putTrains([info])
    world.moving.set(id, {id, motion: m, lag: 0})
    return [id]
  })
}
