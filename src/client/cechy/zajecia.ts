import {statekType} from '../../shared/catalog/statki.ts'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {zeSwiata} from '../../shared/poklady.ts'
import {BAR, ktoreNurkowanie, nurkowanie, PRZY_RELINGU, stado, zaBurta} from '../../shared/zajecia.ts'
import {gangway} from '../../shared/zegluga.ts'
import {audio} from '../audio/audio.ts'
import {pad} from '../input/pad.ts'
import {castRod} from '../party.ts'
import type {Frame} from '../render/diorama.ts'
import {WATER_LEVEL} from '../render/water.ts'
import {Cast} from '../render/wildlife.ts'
import {openPanel, type Prompt, toast, ui} from '../state.ts'
import {type Boat, world} from '../world.ts'
import {karm, przestan, rejs} from '../zajecia.ts'
import type {NowaCecha} from './cecha.ts'

const {abs, cos, exp, hypot, max, min, PI, sin} = Math

/** Mewy lecą najwyżej za tyloma promami naraz i widać je z tylu pól */
const PROMOW = 4
const WIDAC = 46
/** Herbatę pije się, a gofra je przez tyle milisekund */
const PRZEKASKA_MS = 40_000
const smooth = (a: number, b: number, x: number): number => {
  const t = max(0, min(1, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

/** Stado za jednym promem: `jest` rośnie po odbiciu i maleje po dobiciu, `razem` to złapane przez załogę */
interface Stado {
  jest: number
  razem: number
}
interface Bulka {
  od: number
  statek: number
  trafiona: boolean
  x: number
  y: number
  z: number
}

/** Czy da się z niego zejść suchą nogą, czyli czy stoi już przy brzegu */
const przyBrzegu = (b: Boat): boolean =>
  b.info.rampa !== undefined ||
  [...gangway(statekType(b.info.type), b)].some(({x, y}) => !world.blocked(Math.floor(x), Math.floor(y)) && world.walkable(x, y))
const wRejsie = (b: Boat): boolean => b.info.sunk === undefined && !b.info.hauled && (abs(b.v) > 0.3 || (!!b.info.kurs && !przyBrzegu(b)))

/** Statek, na którym płynę jako pasażer. Kto stoi za sterem, ten ma zajęte ręce. */
const moj = (): Boat | null => {
  const {me} = ui
  const b = me?.statek == null ? undefined : world.statki.get(me.statek)
  return b && b.info.helm !== me!.id ? b : null
}

/** Rejs promem: łowienie z burty, karmienie mew i bar. Mewy lecą za każdym promem, także wtedy, gdy nikt ich nie karmi. */
export const zajecia: NowaCecha = ({scene, view, self}) => {
  const mewy = new Cast(scene)
  const stada = new Map<number, Stado>()
  const bulki: Bulka[] = []
  let szukane = 0
  let promy: Boat[] = []

  /** Gdzie jest mewa numer `i`. Jedna z nich co chwilę schodzi do relingu, i to po niej poznaje się dobry moment. */
  const mewa = (b: Boat, i: number, ile: number, jest: number, time: number): {x: number; y: number; z: number; yaw: number} => {
    const type = statekType(b.info.type)
    const t = time / 1000
    const faza = i * 2.4 + b.info.id
    const bok = i % 2 ? 1 : -1
    let u = -type.length * 0.22 - 0.35 - (i >> 1) * 0.42 + sin(t * 0.53 + faza) * 0.5
    let v = bok * (type.width / 2 + 0.45 + 0.3 * sin(t * 0.37 + faza * 2))
    let h = 1.35 + (i % 3) * 0.26 + sin(t * 0.8 + faza) * 0.16 + (1 - jest) * 5
    if (ktoreNurkowanie(b.info.id, time) % ile === i) {
      const f = nurkowanie(b.info.id, time)
      const w = (f < PRZY_RELINGU ? smooth(0.12, PRZY_RELINGU, f) : 1 - smooth(PRZY_RELINGU, 0.95, f)) * jest
      // Do mnie, jeśli płynę tym promem, a do kogoś innego gdzieś przy środku burty
      const ja = ui.me?.statek === b.info.id ? zeSwiata(b, self.x, self.y) : {u: 0, v: bok}
      u += (ja.u + 0.25 - u) * w
      v += ((ja.v < 0 ? -1 : 1) * (type.width / 2 + 0.3) - v) * w
      h += (0.62 - h) * w
    }
    const [c, s] = [cos(b.angle), sin(b.angle)]
    return {x: b.x + c * u - s * v, y: WATER_LEVEL + 0.2 + h, z: b.y + s * u + c * v, yaw: -b.angle + sin(t * 0.6 + faza) * 0.25}
  }

  const szukaj = (f: Frame): void => {
    szukane = f.now + 600
    promy = [...world.statki.values()]
      .filter(b => (b.info.kurs || b.info.id === ui.me?.statek) && hypot(b.x - f.x, b.y - f.y) < WIDAC && statekType(b.info.type).ludzi)
      .sort((a, b) => hypot(a.x - f.x, a.y - f.y) - hypot(b.x - f.x, b.y - f.y))
      .slice(0, PROMOW)
    for (const id of stada.keys()) if (!promy.some(b => b.info.id === id)) stada.delete(id)
  }

  const lataja = (f: Frame): void => {
    for (const b of promy) {
      let s = stada.get(b.info.id)
      if (!s) stada.set(b.info.id, (s = {jest: 0, razem: 0}))
      const plynie = wRejsie(b)
      s.jest += ((plynie ? 1 : 0) - s.jest) * (1 - exp(-f.dt * 0.7))
      // Nowy rejs, nowe stado: serwer liczy tak samo
      if (!plynie && s.jest < 0.3) s.razem = 0
      if (s.jest < 0.03) continue
      const ile = stado(s.razem)
      for (let i = 0; i < ile; i++) {
        const m = mewa(b, i, ile, s.jest, f.time)
        const macha = sin((f.time / 1000) * 7.5 + i * 1.7) * (0.25 + 0.35 * max(0, sin((f.time / 1000) * 0.9 + i)))
        mewy.at(m.x, m.y, m.z, m.yaw, 1.15, 0, sin((f.time / 1000) * 0.6 + i) * 0.12)
        mewy.part('mewa').part('mewaLewe', 0.01, 0.01, -0.03, macha).part('mewaPrawe', 0.01, 0.01, 0.03, -macha)
      }
    }
  }

  /** Kawałek bułki leci do mewy albo do wody */
  const rzuty = (f: Frame): void => {
    for (let i = bulki.length - 1; i >= 0; i--) {
      const q = bulki[i]!
      const b = world.statki.get(q.statek)
      const k = (f.now - q.od) / 320
      if (!b) {
        bulki.splice(i, 1)
        continue
      }
      const ile = stado(stada.get(q.statek)?.razem ?? 0)
      const cel = q.trafiona ? mewa(b, ktoreNurkowanie(q.statek, f.time) % ile, ile, 1, f.time) : null
      const w = zaBurta(b, statekType(b.info.type).width, zeSwiata(b, q.x, q.z), 0.8)
      const [x, y, z] = cel ? [cel.x, cel.y, cel.z] : [w.x, WATER_LEVEL, w.y]
      if (k >= 1) {
        bulki.splice(i, 1)
        if (q.trafiona) view.puffs.burst(x, y, z, 6, 0.5, ['#fbfbf8', '#e8c37a'], {size: 0.05, grow: 0.9, vy: 0.7, fall: 2, life: 0.7})
        else {
          view.people.splash(x, z, 0.15)
          audio.at('plusk', x, z, {volume: 0.25, rate: 1.7})
        }
        continue
      }
      view.puffs.add(q.x + (x - q.x) * k, q.y + (y - q.y) * k + sin(k * PI) * 0.35, q.z + (z - q.z) * k, {
        color: '#e8c37a',
        size: 0.055,
        grow: 1,
        life: 0.07,
        vy: 0,
        drift: 0
      })
    }
  }

  return {
    offers(): Prompt[] {
      const b = moj()
      if (!b || ui.me!.riding !== null || ui.me!.auto !== null || ui.tool || !wRejsie(b)) return []
      return [
        {id: 'zaburta', icon: 'wedka', text: tr('Łów z burty'), run: () => void castRod(false)},
        {id: 'nakarm', icon: 'mewa', text: tr('Nakarm mewy'), run: () => karm(b.info.id)},
        {id: 'bar', icon: 'kubek', text: tr('Bar na pokładzie'), run: () => openPanel({kind: 'bar'})}
      ]
    },
    update(f) {
      if (f.now > szukane) szukaj(f)
      mewy.begin()
      if (promy.length) lataja(f)
      mewy.end()
      if (bulki.length) rzuty(f)
      const b = moj()
      const plynie = !!b && wRejsie(b)
      if (rejs.karmi !== null && (!plynie || b.info.id !== rejs.karmi)) {
        przestan()
        toast(tr('Dobijamy do brzegu. Mewy czekają na następny rejs.'))
      }
      if (ui.panel?.kind === 'bar' && !plynie) openPanel(null)
    },
    effect(e) {
      if (e.t === 'mewa') {
        const kto = world.players.get(e.player)
        const s = stada.get(e.statek)
        if (s) s.razem = e.razem
        if (!kto || !world.statki.has(e.statek)) return
        const at = e.player === ui.me?.id ? {x: self.x, y: self.y} : kto
        bulki.push({od: performance.now(), statek: e.statek, trafiona: e.trafiona, x: at.x, y: WATER_LEVEL + 0.75, z: at.y})
        audio.at('rzut', at.x, at.y, {volume: 0.35, rate: 1.4})
        if (e.trafiona) audio.at('kaczka', at.x, at.y, {volume: 0.4, rate: 1.9, delay: 300})
        if (e.player === ui.me?.id && e.trafiona) pad.wzor('moneta')
      } else if (e.t === 'bar') {
        view.people.przekaska.set(e.player, {co: e.co, do: performance.now() + PRZEKASKA_MS})
        const kto = world.players.get(e.player)
        if (!kto) return
        const y = WATER_LEVEL + 1.2
        view.floats.add(kto.x, y, kto.y, tr(BAR[e.co].name), 'krzyk', {size: 0.7, life: 2, rise: 0.4})
        audio.at('zbierz', kto.x, kto.y, {volume: 0.5})
      }
    }
  }
}
