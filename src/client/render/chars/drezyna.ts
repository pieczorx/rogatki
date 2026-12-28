import type {Matrix4} from 'three'
import {barAt, phaseAt, ROWER, STER, WAHACZ} from '../vehicles/wahacz.ts'
import type {Doing} from './actor.ts'
import {B} from './bones.ts'
import type {Figure} from './figure.ts'
import {mood} from './moves.ts'
import {CHANNELS, type Pose, type Side} from './pose.ts'
import type {Seating} from './seating.ts'

// Załoga drezyn. Tu nie ma kątów na oko: dłoń leży na drążku, a stopa na desce, i dopiero z tego wychodzi, jak zgina się
// reszta ciała. Dlatego pasuje każdemu, od kreta po strzelistego człowieka. Miary w setnych pola rzeźby, oś Z do przodu.

const {sin, cos, asin, acos, atan2, hypot, abs, max, min, sign, PI} = Math
type V3 = readonly [number, number, number]
/** Macierz obrotu wierszami */
type M3 = readonly [number, number, number, number, number, number, number, number, number]

const unit = ([x, y, z]: V3): V3 => {
  const l = hypot(x, y, z) || 1
  return [x / l, y / l, z / l]
}
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const apply = (m: M3, [x, y, z]: V3): V3 => [m[0] * x + m[1] * y + m[2] * z, m[3] * x + m[4] * y + m[5] * z, m[6] * x + m[7] * y + m[8] * z]
const columns = (a: V3, b: V3, c: V3): M3 => [a[0], b[0], c[0], a[1], b[1], c[1], a[2], b[2], c[2]]
const column = (m: M3, k: 0 | 1 | 2): V3 => [m[k], m[k + 3]!, m[k + 6]!]
const times = (a: M3, b: M3): M3 => columns(apply(a, column(b, 0)), apply(a, column(b, 1)), apply(a, column(b, 2)))
/** Odwrotność obrotu to zamiana wierszy z kolumnami */
const back = (m: M3): M3 => [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]]
const pitch = (a: number): M3 => [1, 0, 0, 0, cos(a), -sin(a), 0, sin(a), cos(a)]
/** Najkrótszy obrót z kierunku `a` na `b` */
function swing(a: V3, b: V3): M3 {
  const [p, q] = [unit(a), unit(b)]
  const [x, y, z] = cross(p, q)
  const c = p[0] * q[0] + p[1] * q[1] + p[2] * q[2]
  const k = 1 / max(1e-6, 1 + c)
  return [
    x * x * k + c,
    x * y * k - z,
    x * z * k + y,
    x * y * k + z,
    y * y * k + c,
    y * z * k - x,
    x * z * k - y,
    y * z * k + x,
    z * z * k + c
  ]
}
/** Kąty kości z macierzy, w kolejności, w której składa je `matrix` z pose.ts */
const angles = (m: M3): V3 => [asin(max(-1, min(1, -m[5]))), atan2(m[2], m[8]), atan2(m[3], m[4])]
const sum = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]

const jointOf = (fig: Figure, bone: number): V3 => {
  const i = bone * 3
  return [fig.pivot[i]! * 100, fig.pivot[i + 1]! * 100, fig.pivot[i + 2]! * 100]
}
const both = (draw: (s: Side) => void): void => {
  draw(1)
  draw(-1)
}

// --- Miary postaci ---

interface Limbs {
  /** Od barku do łokcia, od łokcia do środka drążka i najdalszy sięg */
  upper: V3
  fore: V3
  reach: number
  /** Jak szeroko trzyma: łokcie muszą minąć brzuch */
  wide: number
  hips: V3
  chest: V3
  shoulder: V3
  /** Od biodra do kostki */
  leg: number
}
const known = new WeakMap<Figure, Limbs>()
function limbsOf(fig: Figure): Limbs {
  let made = known.get(fig)
  if (!made) {
    const [shoulder, elbow] = [jointOf(fig, B.ARM_L), jointOf(fig, B.HAND_L)]
    const upper = sum(elbow, shoulder, -1)
    const fore = sum([fig.grip[0] * 100, fig.grip[1] * 100, fig.grip[2] * 100], elbow, -1)
    const long = hypot(...upper)
    const out = long * sin(min(0.5, fig.rest * 0.45))
    made = {
      upper,
      fore,
      reach: Math.sqrt(long * long - out * out) + hypot(fore[0], fore[1]),
      wide: shoulder[0] + out,
      hips: jointOf(fig, B.ROOT),
      chest: jointOf(fig, B.CHEST),
      shoulder,
      leg: jointOf(fig, B.LEG_L)[1] - jointOf(fig, B.FOOT_L)[1]
    }
    known.set(fig, made)
  }
  return made
}

// --- Ręce i nogi do celu ---

/** Punkt i obrót tułowia w tej pozie; liczy się tylko pochylenie, bo przy drążku nikt się nie skręca */
function trunk(p: Pose, l: Limbs): {hips: V3; low: M3; chest: V3; high: M3} {
  const {v} = p
  const at = (bone: number, k: number): number => v[bone * CHANNELS + k]!
  const hips = sum(l.hips, [at(B.ROOT, 3), at(B.ROOT, 4), at(B.ROOT, 5)])
  const low = pitch(at(B.ROOT, 0))
  const chest = sum(hips, apply(low, sum(l.chest, l.hips, -1)))
  return {hips, low, chest, high: pitch(at(B.ROOT, 0) + at(B.CHEST, 0))}
}

/** O ile palce zawijają się wokół drewna */
const CURL = 1.65

/**
 * Obie dłonie na poprzecznym drążku na wysokości `y` i `z` przed stopami. Dłoń kładzie się na nim z góry, a łokieć wypada
 * tam, gdzie musi. Wołać, gdy tułów stoi już w swojej pozie. `x` zwęża albo rozszerza chwyt.
 */
function grasp(p: Pose, fig: Figure, y: number, z: number, x?: number): void {
  const l = limbsOf(fig)
  const {chest, high} = trunk(p, l)
  const [gx, gy, gz] = l.fore
  // Nadgarstek jest nad drążkiem, a nie w jego środku, więc przedramię działa jak trochę dłuższa, przekręcona kość
  const fore = hypot(gx, gy)
  const skew = atan2(-gx, -gy)
  both(s => {
    const grip: V3 = [s * (x ?? l.wide), y, z]
    const shoulder = sum(chest, apply(high, sum([s * l.shoulder[0], l.shoulder[1], l.shoulder[2]], l.chest, -1)))
    const aside = grip[0] + s * gz - shoulder[0]
    const upper = Math.sqrt(max(0.5, hypot(...l.upper) ** 2 - aside * aside))
    const [wy, wz] = [shoulder[1] - grip[1], shoulder[2] - grip[2]]
    const far = hypot(wy, wz)
    const open = acos(max(-1, min(1, (fore * fore + far * far - upper * upper) / (2 * fore * max(0.01, far)))))
    // Z dwóch rozwiązań bierzemy łokieć pod linią bark–drążek
    const lean = atan2(-wz, wy) + open + skew
    // Osie dłoni: kciuk do środka, grzbiet do góry, palce od siebie
    const down: V3 = [0, -cos(lean), sin(lean)]
    const thumb: V3 = [-s, 0, 0]
    const hand = columns(cross(sum([0, 0, 0], down, -1), thumb), sum([0, 0, 0], down, -1), thumb)
    const elbow = sum(grip, apply(hand, [s * gx, gy, gz]), -1)
    const bone: V3 = [s * l.upper[0], l.upper[1], l.upper[2]]
    const arm = times(swing(apply(hand, bone), sum(elbow, shoulder, -1)), hand)
    const [a, h] = s > 0 ? [B.ARM_L, B.HAND_L] : [B.ARM_R, B.HAND_R]
    p.turn(a, ...angles(times(back(high), arm))).turn(h, ...angles(times(back(arm), hand)))
    p.turn(s > 0 ? B.FINGERS_L : B.FINGERS_R, 0, 0, -s * CURL)
  })
}

/**
 * Stopy w podanych miejscach, podeszwą płasko. Postacie nie mają kolan, więc noga ugina się, skracając: część chowa się
 * w biodrach, a reszta robi się krótsza i grubsza.
 */
function plant(p: Pose, fig: Figure, left: V3, right: V3): void {
  const l = limbsOf(fig)
  const {hips, low} = trunk(p, l)
  const ankle = jointOf(fig, B.FOOT_L)[1]
  both(s => {
    const [thigh, foot] = s > 0 ? [B.LEG_L, B.FOOT_L] : [B.LEG_R, B.FOOT_R]
    const joint = sum(hips, apply(low, sum(jointOf(fig, thigh), l.hips, -1)))
    let target = sum(s > 0 ? left : right, [0, ankle, 0])
    // Kolejne podejścia poprawiają miejsce kostki o to, o ile pochylona noga przesunęła podeszwę
    for (let i = 0; i < 3; i++) {
      let way = apply(back(low), sum(target, joint, -1))
      // Do biodra wsuwa się najwyżej tyle, ile zakryje tułów
      const hide = max(0, min(l.leg * 0.4, l.leg + way[1]))
      way = [way[0], way[1] - hide, way[2]]
      const k = hypot(...way) / l.leg
      const w = 1 + max(0, 1 - k) * 0.35
      const turn = swing([0, -1, 0], way)
      const leg = times(low, turn)
      // Stopa cofa to, co stało się z nogą: podeszwa zostaje płaska i w swoim rozmiarze, a skos zbiera się w kostce
      const undo = (v: V3): V3 => {
        const [x, y, z] = apply(back(leg), v)
        return [x / w, y / k, z / w]
      }
      const [side, ahead] = [undo([1, 0, 0]), undo([0, 0, 1])]
      const nose = unit(ahead)
      const wide = unit(sum(side, nose, -(side[0] * nose[0] + side[1] * nose[1] + side[2] * nose[2])))
      const up = cross(nose, wide)
      const slant = apply(leg, [up[0] * w, up[1] * k, up[2] * w])
      p.v[thigh * CHANNELS + 4] = hide
      p.turn(thigh, ...angles(turn)).size(thigh, w, k, w)
      p.turn(foot, ...angles(columns(wide, up, nose))).size(foot, hypot(...side), 1 / slant[1], hypot(...ahead))
      target = sum(target, [slant[0] / slant[1], 0, slant[2] / slant[1]], ankle)
    }
  })
}

// --- Tułów ---

/** Najbardziej, jak wolno się odchylić i pochylić, w radianach */
const BEND = [-0.2, 1.05] as const

/** Jak daleko od drążka (y, z) wypada bark przy biodrach w `hips` i pochyleniu `a` */
function farAt(l: Limbs, hips: V3, a: number, y: number, z: number): number {
  const at = sum(sum(hips, apply(pitch(a * 0.45), sum(l.chest, l.hips, -1))), apply(pitch(a), sum(l.shoulder, l.chest, -1)))
  return hypot(at[1] - y, at[2] - z)
}

/** Pochyla tułów tylko tyle, żeby bark znalazł się `want` od drążka, a twarz zostawia zwróconą przed siebie */
function lean(p: Pose, fig: Figure, y: number, z: number, want: number): void {
  const l = limbsOf(fig)
  const {hips} = trunk(p, l)
  const far = (a: number): number => farAt(l, hips, a, y, z)
  let to: number = BEND[0]
  if (far(to) > want) {
    // Pierwsze pochylenie, przy którym ręce sięgają; dalej już tylko by się składał
    const step = 0.05
    to += step
    while (to < BEND[1] && far(to) > want && far(to) < far(to - step)) to += step
    let from = to - step
    for (let i = 0; i < 12; i++) {
      const mid = (from + to) / 2
      if (far(mid) > want) from = mid
      else to = mid
    }
  }
  p.turn(B.ROOT, to * 0.45)
    .turn(B.CHEST, to * 0.55)
    .turn(B.HEAD, 0.03 - to * 0.82)
}

/** Cofa brodę, gdy drążek przechodzi tuż przed twarzą */
function duck(p: Pose, fig: Figure, y: number, z: number): void {
  const l = limbsOf(fig)
  const {chest, high} = trunk(p, l)
  const head = jointOf(fig, B.HEAD)
  const nod = pitch(p.v[B.HEAD * CHANNELS]!)
  const at = sum(chest, apply(high, sum(head, l.chest, -1)))
  const [, by, bz] = sum(apply(back(times(high, nod)), sum([0, y, z], at, -1)), head)
  // Im dalej od belki w pionie, tym mniej dany punkt się liczy, więc głowa rusza wcześniej i bez szarpnięcia
  let out = -99
  fig.front.head.forEach((far, level) => (out = max(out, far - max(0, abs(by - level) - 2.2) * 1.3)))
  const near = max(0, out + 1.9 - bz)
  const [, up, ahead] = apply(nod, [0, 0, -near])
  p.shift(B.HEAD, 0, up, ahead)
}

/** Kto stoi, ten oddycha i się rozgląda, ale rąk z drążka nie zdejmuje */
const rest = (p: Pose, calm: number, t: number, seed: number): void =>
  void p.add(B.HEAD, sin(t * 2 + seed) * 0.02 * calm, sin(t * 0.7 + seed) * 0.3 * calm, sin(t * 0.43 + seed) * 0.05 * calm)

// --- Pompowanie ---

/** Kto ma krótsze ręce, ten staje bliżej drążka, ale nie bliżej, niż pozwala brzuch; od stóp do drążka, w setnych pola rzeźby */
const gapOf = (fig: Figure): number => max(limbsOf(fig).reach * 0.72, max(...fig.front.body.subarray(9, 25)) + 3)

/** O ile cofają się biodra, gdy drążek jest na dole: ułamek nogi */
const BACK = 0.14
/** Jak głęboko trzeba przysiąść, żeby sięgnąć dołu bez składania się wpół; też ułamek nogi */
function crouchOf(fig: Figure, size: number): number {
  const l = limbsOf(fig)
  const y = ((WAHACZ.pivot - WAHACZ.arm * sin(WAHACZ.swing) - WAHACZ.deck) / size) * 100
  let deep = 0.28
  while (deep < 0.6 && farAt(l, sum(l.hips, [0, -l.leg * deep, -l.leg * BACK]), 0.72, y, gapOf(fig)) > l.reach * 0.96) deep += 0.02
  return deep
}

/** Poza przy wahaczu. `size` to skala postaci w świecie, `calm` = 1, gdy wóz stoi. */
export function pump(p: Pose, fig: Figure, road: number, half: boolean, size: number, calm: number, t: number, seed: number): void {
  const l = limbsOf(fig)
  const end = half ? 1 : -1
  const [bx, by] = barAt(road, end)
  const y = ((by - WAHACZ.deck) / size) * 100
  const z = gapOf(fig) - ((abs(bx) - WAHACZ.arm) / size) * 100
  // 1 = drążek na samej górze, 0 = na dole
  const high = (1 + end * sin(phaseAt(road))) / 2
  const low = 1 - high
  // Na dole siada na nogach i cofa biodra, a na górze staje prosto. Drążek jest wtedy nad brzuchem, więc można podejść bliżej.
  const closer = min(2.6, gapOf(fig) - l.reach * 0.72)
  const down = l.leg * (0.02 + crouchOf(fig, size) * low * low)
  p.shift(B.ROOT, 0, sin(t * 2 + seed) * calm * 0.06 - down, closer * high * high - l.leg * BACK * low)
  // Ręce są prawie proste, gdy pchają i gdy ciągną, a w połowie drogi luźniejsze
  lean(p, fig, y, z, l.reach * (0.9 + 0.075 * (high - low) ** 2))
  const step = l.leg * 0.2
  const foot = jointOf(fig, B.LEG_L)[0] + 0.35
  plant(p, fig, [foot, 0, step], [-foot, 0, -step])
  grasp(p, fig, y, z)
  rest(p, calm, t, seed)
  duck(p, fig, y, z)
  mood(p, low > 0.55 ? 'wysilek' : 'radosc', 0.8 * (1 - calm * 0.6))
}

// --- Rower i kosiarka ---

/** Punkt pojazdu (x, y) widziany przez kogoś, kto siedzi przodem na `from`: [w górę od stóp, w przód od bioder] */
const seen = (fig: Figure, [x, y]: readonly [number, number], from: readonly [number, number], size: number): [number, number] => [
  ((y - from[1]) / size + fig.seat) * 100,
  ((x - from[0]) / size) * 100
]

/** Na siodełku: dłonie na kierownicy, a stopy na pedałach, które kręcą się od tej samej drogi co w modelu */
export function pedalCar(p: Pose, fig: Figure, road: number, size: number, calm: number, t: number, seed: number): void {
  const {saddle, bar, crank, long, pedal} = ROWER
  const [y, z] = seen(fig, bar, saddle, size)
  lean(p, fig, y, z, limbsOf(fig).reach * 0.92)
  const foot = (turn: number): V3 => {
    const a = turn - phaseAt(road)
    const [up, ahead] = seen(fig, [crank[0] + cos(a) * long, crank[1] + sin(a) * long + 0.006], saddle, size)
    return [(pedal / size) * 100, up, ahead - 0.8]
  }
  const [left, right] = [foot(PI), foot(0)]
  plant(p, fig, left, [-right[0], right[1], right[2]])
  grasp(p, fig, y, z)
  rest(p, calm, t, seed)
  mood(p, 'radosc', 0.7)
}

/** Na ławce kosiarki: stopy na deskach, dłonie na drążku */
export function mow(p: Pose, fig: Figure, size: number, calm: number, t: number, seed: number): void {
  const {bench, bar} = STER
  const [y, z] = seen(fig, bar, bench, size)
  lean(p, fig, y, z, limbsOf(fig).reach * 0.88)
  const [floor, ahead] = seen(fig, [bench[0] + 0.05, WAHACZ.deck], bench, size)
  const foot = jointOf(fig, B.LEG_L)[0] + 0.5
  plant(p, fig, [foot, floor, ahead], [-foot, floor, ahead])
  grasp(p, fig, y, z)
  rest(p, calm, t, seed)
  mood(p, 'luz', 0.8)
}

// --- Miejsce na wozie ---

/**
 * Sadza kogoś na odkrytej drezynie i mówi mu, co ma robić. `car` to macierz członu, a `road` i `v` jego droga i prędkość;
 * droga musi być tą samą liczbą, którą dostaje shader pojazdu, bo od niej zależy kąt wahacza.
 */
export function board(d: Doing, fig: Figure, place: Seating, car: Matrix4, road: number, v: number, size: number): void {
  const {deck, how} = place
  if (!deck || how === 'dach') return
  const pumps = how === 'pompuje'
  const x = pumps ? deck.x + (sign(deck.x) * gapOf(fig) * size) / 100 : deck.x
  const y = deck.y - (pumps ? 0 : fig.seat * size)
  const e = car.elements
  d.x = e[0]! * x + e[4]! * y + e[8]! * deck.z + e[12]!
  d.y = e[1]! * x + e[5]! * y + e[9]! * deck.z + e[13]!
  d.z = e[2]! * x + e[6]! * y + e[10]! * deck.z + e[14]!
  const [ahead, right] = [cos(deck.turn), sin(deck.turn)]
  const cart = columns(unit([e[0]!, e[1]!, e[2]!]), unit([e[4]!, e[5]!, e[6]!]), unit([e[8]!, e[9]!, e[10]!]))
  ;[d.pitch, d.yaw, d.roll] = angles(times(cart, [right, 0, ahead, 0, 1, 0, -ahead, 0, right]))
  d.speed = 0
  d.seat = how
  d.half = deck.x > 0
  d.road = road
  d.haul = v
}
