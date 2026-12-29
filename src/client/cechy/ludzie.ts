import {tr} from '../../shared/i18n/tlumacz.ts'
import type {Effect} from '../../shared/protocol.ts'
import {Terrain} from '../../shared/worldgen.ts'
import {SCENE_MS} from '../../shared/wypadek.ts'
import {audio} from '../audio/audio.ts'
import {pad} from '../input/pad.ts'
import {profile} from '../profile.ts'
import {BODY} from '../render/chars/actor.ts'
import {Krew} from '../render/krew.ts'
import {actions, ui} from '../state.ts'
import {world} from '../world.ts'
import {crash} from '../wypadek.ts'
import type {NowaCecha} from './cecha.ts'

const RAIL_LINES = [
  tr('Pociąg był szybszy'),
  tr('Pociąg nie skręca'),
  tr('Rozkład jazdy wygrał'),
  tr('Tory były zajęte'),
  tr('Pociąg miał pierwszeństwo')
]
const ROAD_LINES = [tr('Auto było szybsze'), tr('Pasy były obok'), tr('Kierowca patrzył w telefon'), tr('Chodnik był po drugiej stronie')]
const CONFETTI = ['#d8322a', '#f7f5ee', '#f6c915', '#1f8f5f', '#3f9fc7', '#e86fa8']
const FEATHERS = ['#ffffff', '#f4efe2', '#e6ddcb']

const pick = <T>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)]!

/** Kierunek kamery najbliższy obecnemu, z którego domy i drzewa nie zasłaniają miejsca. Im bliżej miejsca coś stoi, tym bardziej przeszkadza. */
function clearest(x: number, y: number, now: number): number {
  let [best, least] = [now, Infinity]
  for (const k of [0, 1, -1, 2, -2, 3, -3, 4]) {
    const yaw = now + (k * Math.PI) / 4
    let much = Math.abs(k) * 0.05
    for (let r = 1; r < 8; r++) {
      const [px, py] = [Math.floor(x + Math.sin(yaw) * r), Math.floor(y + Math.cos(yaw) * r)]
      if (world.occupied(px, py)) much += 1 / r
      else if (world.kind(px, py) === Terrain.FOREST) much += 0.6 / r
    }
    if (much < least) [best, least] = [yaw, much]
  }
  return best
}

/** Pływanie, rozjechanie i wszystko, co robi sama postać */
export const ludzie: NowaCecha = ({scene, view, self}) => {
  const {flota, people, puffs, stage, trains, wildlife} = view
  const krew = new Krew(scene, trains)
  /** Własny wypadek: od kiedy trwa i jak stała przedtem kamera */
  let mine: {from: number; distance: number; yaw: number; tilt: number} | null = null

  people.splashed = (x, y, force) => audio.at('plusk', x, y, {volume: 0.3 + force * 0.6})
  people.stroked = (x, y, mine) => audio.at('plywanie', x, y, {volume: mine ? 0.7 : 0.4})

  /** Kto nie chce krwi, ten widzi rozprutą poduszkę */
  const party = (x: number, h: number, y: number, angle: number, v: number, much: number): void => {
    const force = Math.min(v, 12) * 0.22
    const o = {vx: Math.cos(angle) * force, vz: Math.sin(angle) * force}
    puffs.burst(x, h + 0.2, y, Math.round(34 * much), 1.7, CONFETTI, {...o, kind: 'lisc', size: 0.09, vy: 3, fall: 2.4, life: 2.4})
    puffs.burst(x, h + 0.2, y, Math.round(26 * much), 1.2, FEATHERS, {...o, kind: 'lisc', size: 0.13, vy: 2.4, fall: 1.2, life: 3.4})
  }

  const run = (e: Extract<Effect, {t: 'rozjechany'}>): void => {
    const own = e.player === ui.me?.id
    const at = {x: e.x, y: e.y, h: world.ground(e.x, e.y), yaw: people.yawOf(e.player), size: BODY}
    krew.crash(e.look, at, e.angle, e.v, profile.blood)
    if (!profile.blood) party(e.x, at.h, e.y, e.angle, e.v, 1)
    const train = trains.near(e.x, e.y, 2)[0]
    if (train !== undefined && profile.blood && e.v > 1) krew.smear(train, 1)
    audio.at('rozjechany', e.x, e.y)
    if (!own) return
    mine = {from: performance.now(), distance: stage.distance, yaw: stage.yaw, tilt: stage.tilt}
    people.gone = e.player
    Object.assign(crash, {
      on: true,
      dark: false,
      line: pick(train === undefined ? ROAD_LINES : RAIL_LINES),
      bill: e.bill,
      dropped: e.dropped
    })
    // Tam, dokąd lecą kawałki
    const ahead = Math.min(e.v, 12) * 0.11
    const [x, y] = [e.x + Math.cos(e.angle) * ahead, e.y + Math.sin(e.angle) * ahead]
    actions.lookAt(x, y)
    stage.distance = Math.min(stage.distance, 7.5)
    stage.yaw = clearest(x, y, stage.yaw)
    stage.tilt = 1.15
    stage.shake(1.1)
    pad.wzor('eksplozja')
  }

  people.crowd.struck = (dom, d) => void actions.act({t: 'potracilem', dom: [...dom], x: d.x, y: d.z})

  wildlife.hit = (x, y, angle, v, train) => {
    const h = world.ground(x, y)
    if (profile.blood) {
      krew.spray(x, h + 0.12, y, angle, v, 0.45)
      if (train !== null) krew.smear(train, 0.4)
    } else party(x, h, y, angle, v, 0.5)
    audio.at('rozjechany', x, y, {volume: 0.5})
  }
  people.crowd.hit = (look, d, yaw, angle, v, train) => {
    krew.crash(look, {x: d.x, y: d.z, h: d.y, yaw, size: BODY * (d.scale ?? 1)}, angle, v, profile.blood)
    if (!profile.blood) party(d.x, d.y, d.z, angle, v, 0.8)
    else if (train !== null) krew.smear(train, 0.7)
    audio.at('rozjechany', d.x, d.z, {volume: 0.7})
  }

  /** Zwolnienie, podpis, ciemność i pobudka u siebie */
  const play = (now: number): void => {
    if (!mine) return
    const t = now - mine.from
    krew.pace = t < 550 ? 0.32 : Math.min(1, 0.32 + (t - 550) / 800)
    if (t > SCENE_MS - 420) crash.dark = true
    if (t < SCENE_MS) return
    if (people.gone !== null) {
      people.gone = null
      const {distance, yaw, tilt} = mine
      Object.assign(stage, {distance, yaw, tilt})
      actions.lookAt(self.x, self.y, 0)
    }
    // Dom bywa na drugim końcu mapy, więc ciemność trwa, aż teren się zbuduje, ale nie w nieskończoność
    if (t < SCENE_MS + 450 || (view.ground.busy && t < SCENE_MS + 2500)) return
    mine = null
    krew.pace = 1
    crash.on = crash.dark = false
  }

  return {
    update: f => {
      wildlife.gore = profile.blood
      people.crowd.mine = flota.mine
      play(f.now)
      krew.update(f.dt)
    },
    effect: e => {
      if (e.t === 'rozjechany') run(e)
      else if (e.t === 'chlup') people.splash(e.x, e.y, 1)
      else if (e.t === 'potracony' && e.player !== ui.me?.id) people.crowd.padl(e.dom, e, e.angle, e.v)
    },
    move: () => mine !== null
  }
}
