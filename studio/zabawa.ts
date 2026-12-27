// Makieta z wydarzeniami i zabawami. Parametry makiety plus:
//   ?wydarzenie=festyn|widmo|zlot|golebie|kometa   &ex=207&ey=358 (środek)
//   ?wedka=czeka|bierze|hol  ?wyscig=1  ?rzut=1  ?arkusz=1 (wszystkie modele w rzędach)
import './makieta.ts'
import {DAY_MS} from '../src/shared/climate.ts'
import {type EventKind, PIGEONS} from '../src/shared/events.ts'
import {FIND_IDS} from '../src/shared/finds.ts'
import type {Me} from '../src/shared/protocol.ts'
import {Fun} from '../src/client/fun.ts'
import {party} from '../src/client/party.ts'
import type {Diorama} from '../src/client/render/diorama.ts'
import {findShape} from '../src/client/render/models/skarby.ts'
import * as M from '../src/client/render/models/zabawy.ts'
import {Shape, WORLD} from '../src/client/render/kit.ts'
import type {Stage} from '../src/client/render/stage.ts'
import {ui} from '../src/client/state.ts'
import {world} from '../src/client/world.ts'
import {Mesh} from 'three'

const q = new URLSearchParams(location.search)
const num = (name: string, fallback: number): number => (q.has(name) ? Number(q.get(name)) : fallback)
type Makieta = {view: Diorama; stage: Stage; ready: boolean}
const host = window as unknown as {makieta?: Makieta; zabawa?: object}

function start({view, stage}: Makieta): void {
  const self = view.people.self
  ui.phase = 'gra'
  // Prawdziwy zegar mógłby trafić na zamieć stulecia i zasypać każde zdjęcie
  if (!q.get('zamiec')) ui.clockShift = DAY_MS * 8 * 1e4 + DAY_MS * 2.5 - Date.now()
  ui.me = {id: 1, name: 'Ja', x: self.x, y: self.y, riding: null, orders: [], pocket: {}, album: [], gears: [], stats: {}} as unknown as Me
  const fun = new Fun(view, self)
  const now = performance.now()
  const kind = q.get('wydarzenie') as EventKind | null
  if (kind) {
    const x = num('ex', Math.round(self.x))
    const y = num('ey', Math.round(self.y))
    party.event = {
      id: 3,
      kind,
      from: -1e6,
      until: 1e12,
      x,
      y,
      town: null,
      place: 'Zakręcie',
      left: kind === 'golebie' ? PIGEONS : undefined
    }
  }
  const rod = q.get('wedka') as 'czeka' | 'bierze' | 'hol' | null
  if (rod) {
    party.rod = {
      state: rod,
      x: num('wx', self.x + 2),
      y: num('wy', self.y),
      ice: q.get('pora') === 'zima',
      since: now,
      pull: null,
      catch: null,
      lost: null
    }
  }
  if (q.get('wyscig')) {
    party.race = {
      id: 1,
      from: {id: 1, name: 'A', x: Math.round(self.x), y: Math.round(self.y)},
      to: {id: 2, name: 'B', x: Math.round(self.x) + 6, y: Math.round(self.y) - 3},
      start: 0,
      until: 1e12,
      runners: [{id: 1, name: 'Ja', time: null}],
      record: null
    }
  }
  if (q.get('arkusz')) {
    const all = new Shape()
    const y = world.ground(self.x, self.y)
    FIND_IDS.forEach((id, i) => all.add(findShape(id), self.x - 3 + (i % 7), y, self.y - 1 + Math.floor(i / 7)))
    const props = [M.snowball(), M.tomato(), M.splat(), M.iceHole(), M.alarm(), M.pin(), M.arrow(), M.pigeon(), M.placard()]
    props.forEach((s, i) => all.add(s, self.x - 4 + i, y, self.y + 2.4, i === 7 ? -0.8 : -Math.PI / 2))
    for (let i = 0; i < 4; i++) all.add(M.stall(i), self.x - 3 + i * 1.5, y, self.y + 4)
    all.add(M.carouselBase(), self.x + 4.5, y, self.y + 4).add(M.carouselTop(), self.x + 4.5, y, self.y + 4)
    const mesh = new Mesh(all.build(), WORLD)
    mesh.castShadow = mesh.receiveShadow = true
    stage.scene.add(mesh)
  }
  let last = now
  let clock = num('czas', 20_000)
  const tick = (): void => {
    const t = performance.now()
    const dt = Math.min(0.1, (t - last) / 1000)
    last = t
    if (q.get('stoi') !== '1') clock += dt * 1000
    if (party.rod && t - party.rod.since > 1000) party.rod.since = t - 200
    ui.me!.x = self.x
    ui.me!.y = self.y
    if (q.get('rzut') && Math.random() < dt * 3) {
      const a = Math.random() * 6
      fun.effect({
        t: 'rzut',
        player: 1,
        what: q.get('pora') === 'zima' ? 'sniezka' : 'pomidor',
        x: self.x,
        y: self.y,
        tx: self.x + Math.cos(a) * 5,
        ty: self.y + Math.sin(a) * 5,
        hit: null
      })
    }
    fun.update({
      dt,
      now: t,
      time: clock,
      x: self.x,
      y: self.y,
      grow: Math.max(0.55, Math.min(2.3, stage.distance / 30)),
      riding: null,
      stage
    })
    requestAnimationFrame(tick)
  }
  tick()
  Object.assign(host, {zabawa: {fun, party, ui}})
}

const wait = (): void => {
  if (host.makieta) start(host.makieta)
  else requestAnimationFrame(wait)
}
wait()
