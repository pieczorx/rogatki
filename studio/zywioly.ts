// Makieta z groźną pogodą, bez serwera. Parametry makiety plus:
//   ?zywiol=pozar|tornado|piorun|grad|powodz|lawina|meteoryt  &zx=207&zy=358 (środek)  &sekunda=20 (od której chwili)
//   ?ochrona=wentylator&ox=210&oy=360  rzecz, która chroni, z kołem zasięgu jak w grze
//   ?szkody=1     uszkodzone domy i tory zaraz po zjawisku      ?krater=1   krater z kamieniem
//   ?teslunia=1   płonące auto gracza i auto mieszkańca, a z &pomoc=1 ze strażą
//   ?modele=1     rzeczy na złą pogodę w jednym rzędzie         ?rzecz=dom|blok|wiezowiec  co stoi w środku
// Na prawdziwym serwerze zjawisk nie da się wywołać: ta strona tylko udaje jego wiadomości
import './makieta.ts'
import {Mesh} from 'three'
import {buildingType} from '../src/shared/catalog/buildings.ts'
import {ozdobaType} from '../src/shared/catalog/ozdoby.ts'
import {DAY_MS} from '../src/shared/climate.ts'
import type {Me} from '../src/shared/protocol.ts'
import {isRock, isWater} from '../src/shared/worldgen.ts'
import {OCHRONA, type Oslona, type StanZywiolow, type ZywiolId, type ZywiolTeraz, zywiolOf} from '../src/shared/zywioly.ts'
import {zywioly} from '../src/client/cechy/zywioly.ts'
import type {Diorama} from '../src/client/render/diorama.ts'
import {Shape, WORLD} from '../src/client/render/kit.ts'
import {obrazOzdoby} from '../src/client/render/models/ozdoby/index.ts'
import type {Stage} from '../src/client/render/stage.ts'
import {serverNow, ui} from '../src/client/state.ts'
import {world} from '../src/client/world.ts'
import {niebo} from '../src/client/zywioly.ts'

const q = new URLSearchParams(location.search)
const num = (name: string, fallback: number): number => (q.has(name) ? Number(q.get(name)) : fallback)
interface Makieta {
  view: Diorama
  stage: Stage
  ready: boolean
}
const host = window as unknown as {makieta?: Makieta; zywioly?: object}

/** Najbliższy odkryty tor, nad którym stoi skała: tam, gdzie serwer puściłby lawinę */
function podSkala(x: number, y: number): {x: number; y: number; kat: number} | null {
  let best = null
  let near = Infinity
  for (let i = -60; i <= 60; i++)
    for (let k = -60; k <= 60; k++) {
      const [tx, ty] = [Math.floor(x) + i, Math.floor(y) + k]
      if (!world.rail(tx, ty) || isRock(world.kind(tx, ty)) || isWater(world.kind(tx, ty))) continue
      for (const [dx, dy] of [
        [3, 0],
        [-3, 0],
        [0, 3],
        [0, -3]
      ] as const) {
        if (!isRock(world.kind(tx + dx, ty + dy)) || Math.hypot(i, k) >= near) continue
        near = Math.hypot(i, k)
        best = {x: tx + 0.5, y: ty + 0.5, kat: Math.atan2(-dy, -dx)}
      }
    }
  return best
}

function start({view, stage}: Makieta): void {
  const {self} = view.people
  ui.phase = 'gra'
  // Prawdziwy zegar mógłby trafić na noc albo zamieć, a każde zdjęcie ma mieć tę samą pogodę
  ui.clockShift = DAY_MS * 8 * 1e4 + DAY_MS * 2.5 - Date.now()
  ui.me = {
    id: 1,
    name: 'Ja',
    x: self.x,
    y: self.y,
    riding: null,
    auto: null,
    szkody: [],
    stats: {},
    items: {},
    pocket: {},
    orders: [],
    misje: []
  } as unknown as Me
  const now = serverNow()
  const co = q.get('zywiol') as ZywiolId | null
  const stok = co === 'lawina' && !q.has('zx') ? podSkala(self.x, self.y) : null
  const [x, y] = stok ? [stok.x, stok.y] : [num('zx', self.x), num('zy', self.y)]
  if (stok) Object.assign(self, {x, y})
  const stan: StanZywiolow = {teraz: null, pola: [], kratery: [], plonace: []}

  const postaw = (type: string, bx: number, by: number, owner: number | null = 1): number => {
    const id = 900_000 + world.buildings.size
    world.putBuilding({id, type, x: bx, y: by, town: null, owner})
    return id
  }
  if (q.has('rzecz')) {
    const {size} = buildingType(q.get('rzecz')!)
    postaw(q.get('rzecz')!, Math.round(x - size / 2), Math.round(y - size / 2))
  }
  const oslony: Oslona[] = []
  if (q.has('ochrona')) {
    const type = q.get('ochrona')!
    const [ox, oy] = [num('ox', x + 3), num('oy', y + 2)]
    const {r, co: rodzaj} = OCHRONA[type]!
    if (rodzaj === 'ozdoba') world.putOzdoby([{id: 800_001, type, x: ox, y: oy, turn: num('kierunek', 0), owner: 1}])
    else postaw(type, Math.floor(ox), Math.floor(oy))
    oslony.push({id: 800_001, type, x: ox, y: oy, r})
  }
  if (co) {
    const {ms} = zywiolOf(co)
    const poczatek = now - num('sekunda', 12) * 1000
    const z: ZywiolTeraz = {
      id: 7,
      co,
      miejsce: 'Kozia Wólka',
      x,
      y,
      od: poczatek - 120_000,
      start: poczatek,
      koniec: poczatek + ms,
      kat: stok?.kat ?? (num('kat', 30) * Math.PI) / 180,
      ziarno: num('ziarno', 3),
      oslony
    }
    if (co === 'meteoryt') z.pole = {x: num('kx', x + 4), y: num('ky', y + 2)}
    stan.teraz = z
  }
  if (q.get('krater')) stan.kratery.push({id: 5, x: num('kx', x + 2), y: num('ky', y + 1), do: now + 9e9, kamien: true})
  if (q.get('szkody')) {
    const przez = (['pozar', 'tornado', 'grad', 'piorun'] as const)[num('przez', 0)]!
    const blisko = [...world.buildings.values()]
      .toSorted((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))
      .slice(0, num('szkody', 1))
    for (const b of blisko) world.putBuilding({...b, szkoda: {przez, at: now, do: now + 9e6, koszt: 400}})
    const tory: [number, number][] = []
    for (let i = -9; i <= 9; i++)
      for (let k = -9; k <= 9; k++) {
        const [tx, ty] = [Math.floor(x) + i, Math.floor(y) + k]
        if (world.rail(tx, ty) && !isWater(world.kind(tx, ty)) && !isRock(world.kind(tx, ty))) tory.push([tx, ty])
      }
    const RODZAJE = [
      ['tor', 'powodz'],
      ['tor', 'lawina'],
      ['siec', 'piorun']
    ] as const
    for (let i = 0; i < 3 && tory.length > 6; i++) {
      const [tx, ty] = tory[Math.floor(((i + 0.5) / 3) * tory.length)]!
      stan.pola.push({id: i, x: tx, y: ty, co: RODZAJE[i]![0], przez: RODZAJE[i]![1], do: now + 9e6})
    }
  }
  if (q.get('teslunia')) {
    const pali = {od: now - num('sekunda', 12) * 1000, ...(q.get('pomoc') && {pomoc: now - 2000})}
    world.putAutos([
      {
        id: 77,
        type: 'teslunia-3',
        color: '#d8322a',
        plate: 'PRĄD 1',
        owner: 1,
        ownerName: 'Ja',
        x: x + 0.4,
        y: y + 0.4,
        angle: 0.6,
        v: 0,
        fuel: 1,
        driver: null,
        siren: false,
        plonie: pali
      } as never
    ])
    stan.plonace.push({id: 3, x: x + 2.4, y: y - 1, kat: 2.2, variant: 28, ...pali})
  }
  if (q.get('modele')) {
    const all = new Shape()
    const h = world.ground(x, y)
    const nazwy = ['wal', 'plotki', 'piorunochron', 'armatka', 'wentylator', 'hydrant'].filter(id => ozdobaType(id))
    nazwy.forEach((id, i) => all.add(obrazOzdoby(id), x - 2.9 + i * 1.15, h, y))
    const mesh = new Mesh(all.build(), WORLD)
    mesh.castShadow = mesh.receiveShadow = true
    stage.scene.add(mesh)
  }
  niebo.stan = stan

  const cecha = zywioly({scene: stage.scene, view, self})
  let last = performance.now()
  let ciosy = 0
  const tick = (): void => {
    const t = performance.now()
    const dt = Math.min(0.1, (t - last) / 1000)
    last = t
    cecha.update!({
      dt,
      now: t,
      time: serverNow(),
      x: self.x,
      y: self.y,
      grow: Math.max(0.55, Math.min(2.3, stage.distance / 30)),
      riding: null,
      stage
    })
    // Piorun bez trafienia byłby tylko wiatrem
    if (co === 'piorun' && t > ciosy) {
      ciosy = t + 400
      const b = [...world.buildings.values()].find(one => Math.hypot(one.x - x, one.y - y) < 3)
      if (b) cecha.effect!({t: 'cios', co, w: 'budynek', id: b.id, x: b.x + 1, y: b.y + 1, ...(oslony[0] && {tarcza: oslony[0]})})
    }
    requestAnimationFrame(tick)
  }
  tick()
  Object.assign(host, {zywioly: {niebo, cecha, ui}})
}

const wait = (): void => {
  if (host.makieta) start(host.makieta)
  else requestAnimationFrame(wait)
}
wait()
