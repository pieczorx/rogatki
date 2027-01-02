// Pokazowe miasto bez serwera, rysowane tym samym kodem co gra. Miejsca i parametry: docs/STYL.md
import '@fontsource-variable/sofia-sans-extra-condensed'
import {type WeatherKind, weatherOf, yearFrom} from '../src/shared/climate.ts'
import {BIOME_IDS} from '../src/shared/biomy.ts'
import {CHUNK, chunkKey} from '../src/shared/geo.ts'
import type {Motion} from '../src/shared/motion.ts'
import type {ChunkInfo, TownInfo} from '../src/shared/protocol.ts'
import {zTekstu} from '../src/shared/szlak.ts'
import {Terrain} from '../src/shared/worldgen.ts'
import {Diorama} from '../src/client/render/diorama.ts'
import {settle} from '../src/client/render/klimat.ts'
import {Ozdoby} from '../src/client/render/ozdoby.ts'
import {Stage} from '../src/client/render/stage.ts'
import {Statki} from '../src/client/render/statki.ts'
import {ui} from '../src/client/state.ts'
import {world} from '../src/client/world.ts'
import miasto from './makieta.json'
import {wypuscAutobusy} from './makieta-autobusy.ts'
import {podniesMost} from './makieta-klapa.ts'
import {planNaMakiecie} from './makieta-plan.ts'
import {postawSklady} from './makieta-towary.ts'

const query = new URLSearchParams(location.search)
/** `dane=plik` bierze inny świat z folderu .podglad, zapisany tak samo jak makieta.json */
const data: unknown = query.has('dane') ? await (await fetch(`/.podglad/${query.get('dane')}.json`)).json() : miasto
const number = (name: string, fallback: number): number => (query.has(name) ? Number(query.get(name)) : fallback)

/** Gotowe kadry: x, y, odległość, obrót w stopniach. Oczy: `oczy=x,y,wysokość,obrót,pochylenie`. */
const PLACES: Record<string, [number, number, number, number]> = {
  miasto: [208, 368, 30, 35],
  ulica: [205, 365, 13, 30],
  dworzec: [207, 358, 15, 25],
  przejazd: [201, 357.5, 11, 40],
  rzeka: [187, 366, 20, 50],
  most: [188, 357, 14, 20],
  tunel: [181, 357, 13, 60],
  gory: [170, 350, 46, 60],
  jezioro: [224, 352, 24, 200],
  las: [172, 384, 18, 45],
  pole: [205, 396, 16, 20],
  ludzie: [208.4, 364.6, 6, 20],
  przedmiescie: [232, 380, 20, 40],
  skos: [226, 395, 18, 30],
  wiadukt: [242, 399, 20, 40],
  przystan: [222, 351, 14, 30],
  pociag: [0, 0, 11, 40]
}

const decode = (_key: string, value: unknown): unknown => {
  const b64 = (value as {b64?: string} | null)?.b64
  return typeof b64 === 'string' ? Uint8Array.from(atob(b64), c => c.charCodeAt(0)) : value
}
const scene = JSON.parse(JSON.stringify(data), decode) as {
  seed: number
  center: {x: number; y: number}
  me: number
  towns: TownInfo[]
  chunks: ChunkInfo[]
  motions: [number, Motion][]
  plasko?: true
  /** Prostokąty wody na płaskiej łące: x i y od, x i y do */
  woda?: [number, number, number, number][]
  /** Tak samo las */
  las?: [number, number, number, number][]
}

void document.fonts.load('700 24px "Sofia Sans Extra Condensed Variable"', 'ĄĆĘŁŃÓŚŹŻabc').then(() => {
  const stage = new Stage(document.querySelector<HTMLCanvasElement>('#c')!, query.get('jakosc') !== 'niska')
  const {force} = stage
  if (query.has('godzina')) force.hour = number('godzina', 12)
  if (query.has('pora')) force.year = yearFrom({wiosna: 0.5, lato: 1.5, jesien: 2.5, zima: 3.5}[query.get('pora')!] ?? number('pora', 1.5))
  if (query.has('pogoda')) force.weather = weatherOf(query.get('pogoda') as WeatherKind)
  if (query.has('rozmycie')) stage.blur = number('rozmycie', 0.75)
  force.hour ??= 13
  force.year ??= yearFrom(1.5)
  force.weather ??= weatherOf('slonce')
  const {year, weather} = force

  const view = new Diorama(stage, () => undefined)
  const {people, trains} = view
  const trinkets = new Ozdoby(stage.scene)
  const boats = new Statki(stage.scene, view.puffs)
  view.flota.poklad = statek => boats.matrixOf(statek)

  world.reset(scene.seed)
  // Arkusz styków stoi na łące bez górek, wody i kamieni, żeby było widać samą drogę
  if (scene.plasko) {
    const {gen} = world
    const lezy = (list: typeof scene.woda, px: number, py: number): boolean =>
      (list ?? []).some(([a, b, c, d]) => px >= a && py >= b && px <= c && py <= d)
    const mokro = (px: number, py: number): boolean => lezy(scene.woda, px, py)
    Object.assign(gen, {
      kind: (px: number, py: number) => (mokro(px, py) ? Terrain.RIVER : lezy(scene.las, px, py) ? Terrain.FOREST : Terrain.GRASS),
      height: (px: number, py: number) => (mokro(Math.floor(px), Math.floor(py)) && mokro(Math.ceil(px) - 1, Math.ceil(py) - 1) ? -0.6 : 0),
      biome: () => BIOME_IDS[0],
      blend: () => ({a: 0, b: 0, t: 0}),
      depositsIn: () => [],
      sightsIn: () => [],
      sightAt: () => null,
      sightWall: () => false
    })
    const {chunk} = gen
    gen.chunk = (cx, cy) => ({...chunk.call(gen, cx, cy), biome: new Uint8Array(CHUNK * CHUNK)})
  }
  world.putTowns(scene.towns)
  for (const c of scene.chunks) {
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) world.explored.add(chunkKey(c.cx + dx, c.cy + dy))
  }
  // Makieta jest starsza niż statki i drobiazgi
  for (const c of scene.chunks) world.addChunk({...c, statki: c.statki ?? [], ozdoby: c.ozdoby ?? []})
  for (const [id, motion] of scene.motions) {
    // Droga autobusu jest zapisana tekstem i składa się dopiero z pasów tego świata
    const szlak: unknown = motion.szlak
    world.moving.set(id, {id, motion: typeof szlak === 'string' ? {...motion, szlak: zTekstu(szlak, world.mapa)} : motion, lag: 0})
  }

  const [bx, by] = (query.get('przy') ?? '205,365').split(',').map(Number) as [number, number]
  const autobusy = query.has('autobusy') ? wypuscAutobusy(query.get('autobusy')!, {x: bx, y: by}, scene.me, number('tempo', 2)) : []

  if (query.has('towary'))
    postawSklady({x: bx, y: by}, scene.me, number('towary', 0.7), query.get('ruch') !== '0', query.get('sklady')?.split(',') ?? null)

  const klapa = query.has('klapa') ? podniesMost(number('klapa', 6), query) : null

  const [px, py, far, turn] = PLACES[query.get('miejsce') ?? 'miasto'] ?? PLACES.miasto!
  let x = number('x', px)
  let y = number('y', py)
  const follow = query.has('autobus')
    ? autobusy[number('autobus', 0)]
    : query.has('pociag')
      ? scene.motions[number('pociag', 0)]?.[0]
      : query.get('miejsce') === 'pociag'
        ? scene.motions[0]![0]
        : undefined
  stage.distance = number('odleglosc', far)
  stage.yaw = (number('obrot', turn) * Math.PI) / 180
  if (query.has('nachylenie')) stage.tilt = (number('nachylenie', 46) * Math.PI) / 180
  if (query.has('oczy')) {
    const [ex, ey, up, yaw, pitch] = query.get('oczy')!.split(',').map(Number) as [number, number, number, number, number]
    stage.eyes = {x: ex, z: ey, y: world.ground(ex, ey) + up, yaw: (yaw * Math.PI) / 180, pitch: ((pitch || 0) * Math.PI) / 180}
    x = ex
    y = ey
  }
  if (query.get('napisy') === '0') stage.labels = false
  people.self.x = x
  people.self.y = y

  // Stoi: jazda i ludzie zatrzymani, żeby dwa zdjęcia tego samego kadru dało się porównać
  const frozen = query.get('stoi') === '1'
  const started = performance.now()
  let last = started
  let frames = 0
  let clock = number('czas', 20_000)
  const state = {ready: false, fps: 0, info: stage.renderer.info, stage, view, world, ui}
  Object.assign(window, {makieta: state})

  let plan: ((grow: number, time: number) => void) | null = null
  if (query.has('narzedzie')) void planNaMakiecie(query, stage.scene, scene.me).then(show => (plan = show))

  const frame = (): void => {
    const now = performance.now()
    const dt = Math.min(0.1, (now - last) / 1000)
    last = now
    clock += dt * 1000
    klapa?.()
    if (!frozen) world.step(dt)
    if (follow !== undefined) {
      const spot = trains.spot(follow, 1.5)
      if (spot) ({x, y} = spot)
    }
    stage.follow(x, world.ground(x, y) + 0.3, y, true)
    const grow = Math.max(0.55, Math.min(2.3, stage.distance / 30))
    const f = {dt, now, time: clock, x, y, grow, riding: null, stage}
    const busy = view.update(f, 60)
    trinkets.update(f)
    boats.tick(frozen ? 0 : dt)
    boats.update(f)
    plan?.(grow, now)
    settle(stage, x, y, dt, year, weather)
    stage.update(frames < 3 ? 5 : dt, clock)
    stage.render()
    frames++
    state.fps = frames / ((now - started) / 1000)
    // Zdjęcie po dogonieniu kamery i zbudowaniu okolicy
    if (!busy && frames > 40 && now - started > number('rozgrzewka', 1500)) state.ready = true
  }
  stage.renderer.setAnimationLoop(frame)
  window.addEventListener('resize', () => stage.resize())
})
