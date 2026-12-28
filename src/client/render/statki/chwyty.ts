import type {Punkt, Zaloga} from '../chars/zaloga.ts'
import type {Shape} from '../kit.ts'
import {type StatekPart, statekModel, statekParts, type StatekSeat, statekSeats} from './index.ts'

const {abs, cos, hypot, PI, sin} = Math

/** Część ruchu wiosła, w której pióro ciągnie wodę */
export const PULL = 0.42

/** Jedyny wzór na ruch wiosła, i dla obrazka, i dla dłoni: obrót wokół pionu i przechył. `pull` 0 = odłożone, 1 = pełny zamach. */
export function strokeOf(part: StatekPart, phase: number, pull: number): readonly [turn: number, tilt: number] {
  const {side, swing = 0, rate = 0.5} = part
  // Pagaj: raz jedno pióro w wodzie, raz drugie, zawsze od dziobu do rufy
  if (!side) return [swing * cos(phase * PI * 2) * pull, rate * sin(phase * PI * 2) * pull]
  const pulls = phase < PULL
  const back = (phase - PULL) / (1 - PULL)
  const reach = pulls ? cos((phase / PULL) * PI) : -cos(back * PI)
  const lift = pulls ? -0.05 : sin(back * PI) * 0.26
  return [part.turn + side * swing * (reach * pull - 0.3 * (1 - pull)), -side * (lift * pull + 0.2 * (1 - pull))]
}

/** Czego trzyma się człowiek na tym miejscu; punkty są w układzie części, a bez części w układzie statku */
interface Chwyt {
  how: Zaloga['how']
  left: Punkt | null
  right: Punkt | null
  /** Wiosło, za którym idzie lewa i prawa ręka */
  oars: readonly [StatekPart | null, StatekPart | null]
  /** O ile podejść bliżej koła sterowego */
  ahead: number
}

const FREE: Chwyt = {how: 'pasazer', left: null, right: null, oars: [null, null], ahead: 0}
const chwyty = new Map<string, Chwyt>()

function chwytOf(type: string, color: string, n: number): Chwyt {
  const key = `${type}|${n}`
  let c = chwyty.get(key)
  if (!c) chwyty.set(key, (c = findChwyt(type, color, n)))
  return c
}

function findChwyt(type: string, color: string, n: number): Chwyt {
  const seat = statekSeats(type)[n]
  if (!seat) return FREE
  const [c, s] = [cos(seat.angle), sin(seat.angle)]
  /** Punkt statku w układzie siedzącego: w lewo i w przód */
  const seen = (x: number, z: number): [number, number] => [(x - seat.x) * s - (z - seat.z) * c, (x - seat.x) * c + (z - seat.z) * s]
  const oars = statekParts(type, color).filter(p => {
    const [aside, ahead] = seen(p.x, p.z)
    return p.kind === 'wioslo' && ahead > 0.02 && ahead < 0.16 && abs(aside) < 0.5
  })
  const paddle = oars.find(p => !p.side)
  if (paddle) {
    const m = c > 0 ? -1 : 1
    return {how: 'wiosluje', left: [0, 0, 0.075 * m], right: [0, 0, -0.075 * m], oars: [paddle, paddle], ahead: 0}
  }
  /** Miejsce na rękojeści, licząc od jej końca */
  const on = ({grip, side}: StatekPart, far: number): Punkt => {
    const [up, inside] = grip!
    const k = 1 - far / inside
    return [0, up * k, -inside * side! * k]
  }
  const own = abs(seat.z) > 0.1 || oars.length === 1 ? oars.find(p => oars.length === 1 || p.side! * seat.z > 0) : undefined
  if (own) {
    const pair = [on(own, 0.012), on(own, 0.055)].sort((a, b) => seen(own.x, own.z + b[2])[0] - seen(own.x, own.z + a[2])[0])
    return {how: 'wiosluje', left: pair[0]!, right: pair[1]!, oars: [own, own], ahead: 0}
  }
  if (oars.length === 2) {
    const [left, right] = oars.sort((a, b) => seen(b.x, b.z)[0] - seen(a.x, a.z)[0]) as [StatekPart, StatekPart]
    return {how: 'wiosluje', left: on(left, 0.012), right: on(right, 0.012), oars: [left, right], ahead: 0}
  }
  return n ? FREE : wheelOf(statekModel(type, color), seat, seen)
}

/** Koło sterowe, rumpel albo pulpit: pierwsza rzecz przed sternikiem, której może się złapać obiema rękami */
function wheelOf({position: p}: Shape, seat: StatekSeat, seen: (x: number, z: number) => [number, number]): Chwyt {
  const [one, two] = seat.trzyma ?? []
  if (one) {
    const left = two !== undefined || seen(one[0], one[2])[0] > 0
    return {...FREE, how: 'steruje', left: left ? one : null, right: two ?? (left ? null : one)}
  }
  const chest = seat.y + (seat.sit ? 0.05 : 0.115)
  for (let ahead = 0; ahead < (seat.sit ? 0.05 : 0.13); ahead += 0.02) {
    const hands = [1, -1].map(side => {
      let best: Punkt | null = null
      let near = 0.045
      for (let i = 0; i < p.length; i += 3) {
        const [aside, front] = seen(p[i]!, p[i + 2]!)
        const d = hypot(aside - side * 0.045, front - ahead - 0.075, p[i + 1]! - chest)
        if (d < near) [near, best] = [d, [p[i]!, p[i + 1]!, p[i + 2]!]]
      }
      return best
    })
    if (hands[0] && hands[1]) return {...FREE, how: 'steruje', left: hands[0], right: hands[1], ahead}
  }
  return seat.sit ? FREE : {...FREE, how: 'kapitan'}
}

/** Co robi człowiek na miejscu `n`, w układzie statku, gdy wiosła są w fazie `phase` */
export function crewAt(type: string, color: string, n: number, phase: number, pull: number): Omit<Zaloga, 'duck'> & {ahead: number} {
  const {how, left, right, oars, ahead} = chwytOf(type, color, n)
  const hand = (at: Punkt | null, oar: StatekPart | null): Punkt | null => {
    if (!at || !oar) return at
    const [turn, tilt] = strokeOf(oar, phase, pull)
    const out = at[1] * sin(tilt) + at[2] * cos(tilt)
    return [oar.x + out * sin(turn), oar.y + at[1] * cos(tilt) - at[2] * sin(tilt), oar.z + out * cos(turn)]
  }
  const twist = oars[0] && !oars[0].side ? strokeOf(oars[0], phase, pull)[0] * 0.6 : 0
  return {how, left: hand(left, oars[0]), right: hand(right, oars[1]), twist, ahead}
}
