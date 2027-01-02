// Dowolne miejsce świata bez serwera, rysowane tym samym kodem co gra.
// ?domy=namiot,karton,blok stawia te budynki dokoła środka
// ?ziarno=2026&kraina=sawanna albo &cud=gejzer albo &szczyt=0 albo &x=..&y=.., do tego odleglosc, obrot, nachylenie, godzina, pora, pogoda, oczy=wysokość,obrót,pochylenie
import '@fontsource-variable/sofia-sans-extra-condensed'
import {gory} from '../src/client/cechy/gory.ts'
import {Diorama} from '../src/client/render/diorama.ts'
import {settle} from '../src/client/render/klimat.ts'
import {Stage} from '../src/client/render/stage.ts'
import {world} from '../src/client/world.ts'
import {type WeatherKind, weatherOf, yearFrom} from '../src/shared/climate.ts'
import {chunkKey, toChunk} from '../src/shared/geo.ts'
import {buildingType} from '../src/shared/catalog/buildings.ts'
import type {BuildingInfo, ChunkInfo} from '../src/shared/protocol.ts'
import {szczytyIn} from '../src/shared/szczyty.ts'
import {isBuildable} from '../src/shared/worldgen.ts'

const query = new URLSearchParams(location.search)
const number = (name: string, fallback: number): number => (query.has(name) ? Number(query.get(name)) : fallback)

const stage = new Stage(document.querySelector<HTMLCanvasElement>('#c')!, query.get('jakosc') !== 'niska')
stage.force.hour = number('godzina', 13)
stage.labels = false
stage.blur = number('rozmycie', 0.4)
const year = yearFrom({wiosna: 0.5, lato: 1.5, jesien: 2.5, zima: 3.5}[query.get('pora') ?? 'lato'] ?? number('pora', 1.5))
const weather = weatherOf((query.get('pogoda') ?? 'slonce') as WeatherKind)
const view = new Diorama(stage, () => undefined)
world.reset(number('ziarno', 2026))
const {gen} = world

/** Najbliższe startu miejsce w głębi krainy; `ktore` przeskakuje do następnych */
function find(): [number, number] {
  if (query.has('x')) return [number('x', 0), number('y', 0)]
  let skip = number('ktore', 0)
  if (query.has('cud')) {
    for (let r = 1; r < 14; r++) {
      const all = gen.sightsIn(-r * 250, -r * 250, r * 250, r * 250).filter(s => s.kind === query.get('cud'))
      if (all.length > skip) return [all[skip]!.x, all[skip]!.y]
    }
  }
  if (query.has('szczyt')) {
    const all = szczytyIn(gen, -700, -700, 700, 700).toSorted((a, b) => Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y))
    const s = all[number('szczyt', 0)]!
    return [s.x + number('dx', 0), s.y + number('dy', 0)]
  }
  const id = query.get('kraina') ?? 'laki'
  const deep = (x: number, y: number): boolean => {
    const m = gen.blend(x, y)
    return gen.biome(x, y) === id && m.t === 0 && isBuildable(gen.kind(x, y))
  }
  for (let r = 0; r < 4000; r += 20) {
    for (let a = 0; a < 6.28; a += 20 / Math.max(20, r)) {
      const [x, y] = [Math.round(Math.cos(a) * r), Math.round(Math.sin(a) * r)]
      if (deep(x, y) && deep(x + 14, y) && deep(x - 14, y) && deep(x, y + 14) && deep(x, y - 14) && skip-- <= 0) return [x, y]
    }
  }
  return [0, 0]
}
const [x, y] = find()
const wide = number('kawalki', 3)
const domy = (query.get('domy')?.split(',') ?? []).map(id => buildingType(id))
/** Co ile pól stoi następny budynek */
const krok = Math.max(1, ...domy.map(d => d.size)) + number('odstep', 1)
const kolumn = Math.ceil(Math.sqrt(domy.length * 1.5))
const budynki = domy.map(
  (d, i): BuildingInfo => ({
    id: 900_000 + i,
    type: d.id,
    x: x + Math.round(((i % kolumn) - (kolumn - 1) / 2) * krok),
    y: y + Math.round((Math.floor(i / kolumn) - (Math.ceil(domy.length / kolumn) - 1) / 2) * krok),
    turn: 0,
    town: null,
    owner: 1
  })
)
const wKawalku = (cx: number, cy: number): BuildingInfo[] => budynki.filter(b => toChunk(b.x) === cx && toChunk(b.y) === cy)
const empty = {rail: null, tram: null, road: null, wire: null, surface: null, plots: [], parcels: [], bridges: [], signals: [], autos: []}
const more = {buildings: [], stations: [], crossings: [], obstacles: [], trains: [], players: [], statki: [], ozdoby: []}
const started = performance.now()
for (let dy = -wide - 6; dy <= wide + 6; dy++)
  for (let dx = -wide - 6; dx <= wide + 6; dx++) world.explored.add(chunkKey(toChunk(x) + dx, toChunk(y) + dy))
for (let dy = -wide; dy <= wide; dy++)
  for (let dx = -wide; dx <= wide; dx++) {
    const [cx, cy] = [toChunk(x) + dx, toChunk(y) + dy]
    world.addChunk({cx, cy, ...empty, ...more, buildings: wKawalku(cx, cy)} as ChunkInfo)
  }
const made = performance.now() - started

stage.distance = number('odleglosc', 30)
stage.yaw = (number('obrot', 30) * Math.PI) / 180
if (query.has('nachylenie')) stage.tilt = (number('nachylenie', 46) * Math.PI) / 180
if (query.has('oczy')) {
  const [up, yaw, pitch] = query.get('oczy')!.split(',').map(Number) as [number, number, number]
  stage.eyes = {x, z: y, y: world.ground(x, y) + up, yaw: (yaw * Math.PI) / 180, pitch: ((pitch || 0) * Math.PI) / 180}
}
const peaks = gory({scene: stage.scene, view, self: view.people.self})
const state = {ready: false, x, y, biome: gen.biome(x, y), made: Math.round(made), triangles: 0, calls: 0, worst: 0, stage, view, world}
Object.assign(window, {krainy: state})

let last = performance.now()
let frames = 0
let clock = number('czas', 120_000)
stage.renderer.setAnimationLoop(() => {
  const now = performance.now()
  const dt = Math.min(0.1, (now - last) / 1000)
  last = now
  clock += dt * 1000
  stage.follow(x, world.ground(x, y) + 0.3, y, true)
  const from = performance.now()
  const frame = {dt, now, time: clock, x, y, grow: 1, riding: null, stage}
  const busy = view.update(frame, 60)
  peaks.update?.(frame)
  if (busy) state.worst = Math.max(state.worst, Math.round(performance.now() - from))
  settle(stage, x, y, frames < 5 ? 9 : dt, year, weather)
  stage.update(frames < 3 ? 5 : dt, clock)
  stage.render()
  frames++
  const {render} = stage.renderer.info
  state.triangles = render.triangles
  state.calls = render.calls
  if (!busy && frames > 40 && now - started > number('rozgrzewka', 2500)) state.ready = true
})
window.addEventListener('resize', () => stage.resize())
