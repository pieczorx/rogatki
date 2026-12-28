import type {Matrix4} from 'three'
import {barAt, phaseAt, ROWER, STER, WAHACZ} from '../vehicles/wahacz.ts'
import type {Doing} from './actor.ts'
import {B} from './bones.ts'
import type {Figure} from './figure.ts'
import {both, mood} from './moves.ts'
import {CHANNELS, type Pose} from './pose.ts'
import {
  angles,
  apply,
  back,
  columns,
  cross,
  euler,
  grasp,
  jointOf,
  type Limbs,
  type M3,
  limbsOf,
  pitch,
  sum,
  swing,
  times,
  trunk,
  unit,
  type V3
} from './rece.ts'
import type {Seating} from './seating.ts'

// Załoga drezyn. Tu nie ma kątów na oko: dłoń leży na drążku, a stopa na desce, i dopiero z tego wychodzi, jak zgina się
// reszta ciała. Dlatego pasuje każdemu, od kreta po strzelistego człowieka. Miary w setnych pola rzeźby, oś Z do przodu.

const {sin, cos, hypot, abs, max, min, sign, PI} = Math

/** Obie dłonie na poprzecznym drążku na wysokości `y` i `z` przed stopami, tak szeroko, żeby łokcie minęły brzuch */
function hold(p: Pose, fig: Figure, y: number, z: number): void {
  const body = trunk(p, fig)
  both(s => void grasp(p, fig, body, s, [s * limbsOf(fig).wide, y, z]))
}

/**
 * Stopy w podanych miejscach, podeszwą płasko. Postacie nie mają kolan, więc noga ugina się, skracając: część chowa się
 * w biodrach, a reszta robi się krótsza i grubsza.
 */
function plant(p: Pose, fig: Figure, left: V3, right: V3): void {
  const l = limbsOf(fig)
  const {hips, low} = trunk(p, fig)
  const ankle = jointOf(fig, B.FOOT_L)[1]
  both(s => {
    const [thigh, foot] = s > 0 ? [B.LEG_L, B.FOOT_L] : [B.LEG_R, B.FOOT_R]
    const joint = sum(hips, apply(low, sum(jointOf(fig, thigh), l.hips, -1)))
    const over = sum(s > 0 ? left : right, [0, ankle, 0])
    let target = over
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
      target = sum(over, [slant[0] / slant[1], 0, slant[2] / slant[1]], ankle)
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

/** Pochyla tułów tylko tyle, żeby bark znalazł się `want` od drążka, a twarz zostawia zwróconą przed siebie. Oddaje, ile zabrakło. */
function lean(p: Pose, fig: Figure, y: number, z: number, want: number): number {
  const l = limbsOf(fig)
  const {hips} = trunk(p, fig)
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
  return max(0, far(to) - want)
}

/** O ile drążek na (y, z) wchodzi w przód kości `bone`, która stoi w `at` obrócona o `turn`; `line` to zarys przodu od `from` do `to` */
function inside(fig: Figure, bone: number, at: V3, turn: M3, line: Float32Array, y: number, z: number, from = 0, to = line.length): number {
  const [, by, bz] = sum(apply(back(turn), sum([0, y, z], at, -1)), jointOf(fig, bone))
  // Im dalej od drążka w pionie, tym mniej dany punkt się liczy, więc ciało ustępuje wcześniej i bez szarpnięcia
  let out = -99
  for (let level = from; level < to; level++) out = max(out, line[level]! - max(0, abs(by - level) - 2.2) * 1.3)
  return max(0, out + 1.9 - bz)
}

/** Cofa biodra, gdy muszka, szalik albo brzuch zaczepiłyby o drążek */
function shy(p: Pose, fig: Figure, y: number, z: number): void {
  const {hips, low, chest, high} = trunk(p, fig)
  const {body} = fig.front
  const waist = Math.round(limbsOf(fig).chest[1])
  p.shift(B.ROOT, 0, 0, -max(inside(fig, B.ROOT, hips, low, body, y, z, 0, waist), inside(fig, B.CHEST, chest, high, body, y, z, waist)))
}

/** Cofa brodę, gdy drążek przechodzi tuż przed twarzą */
function duck(p: Pose, fig: Figure, y: number, z: number): void {
  const {chest, high} = trunk(p, fig)
  const nod = pitch(p.v[B.HEAD * CHANNELS]!)
  const at = sum(chest, apply(high, sum(jointOf(fig, B.HEAD), limbsOf(fig).chest, -1)))
  const [, up, ahead] = apply(nod, [0, 0, -inside(fig, B.HEAD, at, times(high, nod), fig.front.head, y, z)])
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

/** Gdzie jest drążek dla kogoś, kto stoi przy swoim końcu: [w górę od stóp, w przód od bioder] */
function endOf(fig: Figure, road: number, half: boolean, size: number): [number, number] {
  const [x, y] = barAt(road, half ? 1 : -1)
  return [((y - WAHACZ.deck) / size) * 100, gapOf(fig) - ((abs(x) - WAHACZ.arm) / size) * 100]
}

/** Poza przy wahaczu. `size` to skala postaci w świecie, `calm` = 1, gdy wóz stoi. */
export function pump(p: Pose, fig: Figure, road: number, half: boolean, size: number, calm: number, t: number, seed: number): void {
  const l = limbsOf(fig)
  const end = half ? 1 : -1
  const [y, z] = endOf(fig, road, half, size)
  // 1 = drążek na samej górze, 0 = na dole
  const high = (1 + end * sin(phaseAt(road))) / 2
  const low = 1 - high
  // Na dole siada na nogach i cofa biodra, a na górze staje prosto. Drążek jest wtedy nad brzuchem, więc można podejść bliżej.
  const closer = min(2.6, gapOf(fig) - l.reach * 0.72)
  const down = l.leg * (0.02 + crouchOf(fig, size) * low * low)
  p.shift(B.ROOT, 0, sin(t * 2 + seed) * calm * 0.06 - down, closer * high * high - l.leg * BACK * low)
  // Ręce są prawie proste, gdy pchają i gdy ciągną, a w połowie drogi luźniejsze
  const arms = l.reach * (0.9 + 0.075 * (high - low) ** 2)
  lean(p, fig, y, z, arms)
  // Cofnięty musi się bardziej pochylić, żeby sięgnąć, więc jedno i drugie dociera się po trochu; dłoń na drążku jest ważniejsza
  for (let i = 0; i < 3; i++) {
    shy(p, fig, y, z)
    p.shift(B.ROOT, 0, 0, lean(p, fig, y, z, arms))
  }
  const step = l.leg * 0.2
  const foot = jointOf(fig, B.LEG_L)[0] + 0.35
  plant(p, fig, [foot, 0, step], [-foot, 0, -step])
  hold(p, fig, y, z)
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
  hold(p, fig, y, z)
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
  hold(p, fig, y, z)
  rest(p, calm, t, seed)
  mood(p, 'luz', 0.8)
}

// --- Widok z oczu ---

/** O ile setnych pola cofa się bark w widoku z oczu, żeby jego koniec nie wszedł w kadr nawet na wysokim ekranie telefonu */
const FAR = 80
/**
 * Same ręce przed kamerą. Prawdziwe barki leżą na tej samej linii wzroku co dłonie i by je zasłoniły, więc tu ręce wychodzą
 * spod dolnej krawędzi obrazu, a dłonie zostają na swoim drążku. Idą prawie poziomo, bo niżej przebiłyby deski.
 */
export function arms(p: Pose, fig: Figure, d: Doing, size: number): void {
  const [y, z] =
    d.seat === 'pompuje'
      ? endOf(fig, d.road ?? 0, d.half ?? false, size)
      : d.seat === 'pedaluje'
        ? seen(fig, ROWER.bar, ROWER.saddle, size)
        : seen(fig, STER.bar, STER.bench, size)
  const {reach, shoulder} = limbsOf(fig)
  p.shift(B.ROOT, 0, y - reach * 0.05 - shoulder[1], z - reach * 0.98 - shoulder[2])
  hold(p, fig, y, z)
  both(s => {
    const [arm, hand] = s > 0 ? [B.ARM_L, B.HAND_L] : [B.ARM_R, B.HAND_R]
    const at = arm * CHANNELS
    // Rozciąga się tylko skóra w łokciu, a przedramię i dłoń zostają tam, gdzie były
    p.shift(arm, 0, 0, -FAR).shift(hand, ...apply(back(euler(p.v[at]!, p.v[at + 1]!, p.v[at + 2]!)), [0, 0, FAR]))
  })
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
