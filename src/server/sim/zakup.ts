import type {Vehicle} from '../../shared/catalog/types.ts'
import {vehicleLength} from '../../shared/catalog/types.ts'
import {consistOf, layerOf} from '../../shared/consist.ts'
import {DX, DY} from '../../shared/geo.ts'
import {type Msg, msg} from '../../shared/i18n/tlumacz.ts'
import {headTile, type Motion, reverse, segmentLength, tilesIn} from '../../shared/motion.ts'
import type {Powod} from '../../shared/protocol.ts'
import {defaultExit} from '../../shared/semafory.ts'
import type {Game} from '../game.ts'
import type {Player, Station, Train} from '../types.ts'
import {zasiegBezDrutu} from './autobusy.ts'
import {tlumacz} from './postoj.ts'
import {viewOf} from './semafory.ts'
import {placeAt, specOf} from './trains.ts'
import {reachOf} from './zasieg.ts'

/** Czy pojazd z wystawy naprawdę pojedzie z tego przystanku. Gra liczy to na niby, zanim ktoś zapłaci. */

/** Pytanie o ulice liczy się na raty, a raty pamięta pojazd, więc ten na niby musi przetrwać między pytaniami */
const przymiarki = new WeakMap<Player, {klucz: string; t: Train}>()

const naNiby = (p: Player, v: Vehicle, motion: Motion): Train => ({
  id: 0,
  name: v.name,
  owner: p.id,
  layer: layerOf(v),
  cars: [{type: v.id}],
  motion,
  groups: [],
  driver: null,
  throttle: 0,
  steer: 0,
  stops: [],
  next: 0,
  route: [],
  status: 'stacja',
  waitUntil: 0,
  earned: 0
})

/** Ten sam pojazd na niby w następnym pytaniu, dopóki stoi w tym samym miejscu tej samej sieci */
export function przymiarka(g: Game, p: Player, v: Vehicle, motion: Motion, gdzie: string): Train {
  const {x, y} = headTile(motion)
  const siec = g.network.stamp(layerOf(v), x, y, motion.dirs[motion.seg - 1] ?? null)
  const klucz = `${v.id} ${gdzie} ${x} ${y} ${motion.dirs.join('')} ${siec}`
  const old = przymiarki.get(p)
  if (old?.klucz === klucz) return old.t
  const t = naNiby(p, v, motion)
  przymiarki.set(p, {klucz, t})
  return t
}

/** Ile pól toru jest pod składem. Przy krótkim torze pojazd wciska się czołem pod peron, a reszta wystaje. */
function dlugoscToru(m: Motion): number {
  let sum = m.d
  for (let i = 0; i < m.seg; i++) sum += segmentLength(m, i)
  return sum
}

/**
 * Wszystko, co przeszkodzi nowemu pojazdowi, od najważniejszego. Pusta lista = pojedzie. Null = trzeba zapytać jeszcze raz.
 * `ciasno` to odmowa, którą usłyszałby przy kasie.
 */
export function uwagiZakupu(g: Game, p: Player, v: Vehicle, s: Station, ciasno: Msg): Powod[] | null {
  const layer = layerOf(v)
  const length = vehicleLength(v)
  const motion = placeAt(g, s, length, null)
  if (!motion) return [{text: ciasno, x: s.x, y: s.y}]
  const t = przymiarka(g, p, v, motion, String(s.id))
  const out: Powod[] = []
  if (layer !== 'bus' && dlugoscToru(motion) < length)
    out.push({
      text: msg('Tor przy tym przystanku jest krótszy niż ten pojazd. Najpierw go przedłuż.'),
      x: s.x,
      y: s.y,
      rada: 'tor'
    })
  const {why, pending} = reachOf(g, t, [], 'petla')
  if (pending) return null
  if (why) out.push(why)
  return out
}

/** Nad następnym polem w obie strony nie ma drutu, więc na własnych kołach stąd nie odjedzie */
function utknalBezDrutu(g: Game, t: Train): boolean {
  const view = viewOf(g, t.layer)
  const dalej = (m: Motion): boolean | null => {
    const at = headTile(m)
    const heading = m.dirs[m.seg - 1] ?? null
    const d = heading === null ? null : defaultExit(view, at.x, at.y, heading, 0)
    return d === null ? null : g.world.drut(t.layer, at.x + DX[d], at.y + DY[d], d)
  }
  const przod = dalej(t.motion)
  if (przod) return false
  const m = {...t.motion, dirs: [...t.motion.dirs]}
  reverse(m, consistOf(t.cars, t.layer).length)
  const tyl = tilesIn(m) ? dalej(m) : null
  return !tyl && (przod === false || tyl === false)
}

/**
 * Pojazd na prąd, który stoi bez drutu i bez nikogo za sterem, sam mówi, czego mu brakuje. Inaczej kto go tu kupił,
 * nie dowie się, czemu nic z niego nie ma, dopóki sam nie spróbuje nim ruszyć.
 */
export function stepBezPradu(g: Game): void {
  for (const t of g.world.trains.values()) {
    if (t.driver || t.motion.v || t.status === 'wykolejony') continue
    const trolejbus = t.layer === 'bus' && zasiegBezDrutu(t) === 0
    if (!trolejbus && !specOf(t).electric) continue
    const {x, y} = headTile(t.motion)
    const {powod} = g.track.trip(t)
    if (trolejbus ? !g.world.siec(x, y) : utknalBezDrutu(g, t)) {
      if (powod) continue
      const text = trolejbus
        ? msg('Nad tą ulicą nie ma drutów, a ten trolejbus bez nich nie ruszy.')
        : msg('Nad tym torem nie ma drutu, a ten pojazd jeździ tylko na prąd.')
      tlumacz(g, t, {text, x, y, rada: trolejbus ? 'siec' : 'drut'})
    } else if (powod?.rada === 'drut' || powod?.rada === 'siec') tlumacz(g, t, null)
  }
}
