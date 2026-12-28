import {type AnimalId, isHuman, type Look} from '../../../shared/characters.ts'
import {type HumanLook, SLOTS, takeOff} from '../../../shared/ludzie.ts'
import type {Gait, Rig} from './anatomy.ts'
import {ANIMAL_KIT} from './animals.ts'
import {B, BONES, HUMAN_PARENT, PARENT} from './bones.ts'
import type {Model} from './cast.ts'
import {Clay, type P3, ringAt} from './clay.ts'
import {movesOf, sculptHuman} from './ubrania.ts'
import {putGlasses} from './glasses.ts'
import {hatOf, type HatMove, putHat} from './hats.ts'
import {outfitOf, putOutfit} from './outfits.ts'

/** Gotowa postać: jedna bryła, stawy i miary potrzebne do ruchu. Wszystko w polach, nie w jednostkach modelu. */
export interface Figure {
  model: Model
  /** To samo bez guzików, wąsów i pazurów, gdy postać ma na ekranie kilkanaście pikseli */
  lite: Model
  /** Same łapy, do widoku z oczu */
  paws: () => Model
  pivot: Float32Array
  gait: Gait
  /** Ile ręka musi odstawać, żeby nie wchodziła w brzuch */
  rest: number
  /** Czubek razem z uszami i czapką */
  top: number
  /** Najniższy punkt tułowia: tyle trzeba zjechać, żeby usiąść na ziemi */
  seat: number
  /** Wysokość oczu i miejsce w łapie, gdzie trzyma się rzeczy */
  eye: number
  hold: readonly [number, number, number]
  hatMove: HatMove | null
  /** Skrzydła pszczoły bzyczą, a peleryna faluje */
  flaps: 'peleryna' | 'skrzydla' | null
  species: AnimalId | 'czlowiek'
  /** Która kość na której wisi */
  parents: readonly number[]
}

export const modelOf = (c: Clay): Model => ({geometry: c.build(), triangles: c.count})

/** Wszystkie wyglądy, które ktoś jeszcze ma na sobie: aktor trzyma swój, więc tu wystarczy słaby odnośnik */
const living = new Map<string, WeakRef<Figure>>()
/** Ostatnio używane, żeby kto wychodzi za róg i wraca, nie był lepiony od nowa */
const recent = new Map<string, Figure>()
let weight = 0
/** Ile trójkątów wolno trzymać na zapas, razem około 60 MB: suknia waży tyle, co pięć podkoszulków, więc liczba osób nic nie mówi */
const HEAVIEST = 800_000
const weightOf = (f: Figure): number => f.model.triangles + f.lite.triangles

const bodyKey = (l: HumanLook): string => `${l.body}|${l.skin}|${l.face}|${l.hair}|${l.hairColor}|${l.beard}`
export const lookKey = (l: Look): string =>
  isHuman(l) ? `${bodyKey(l)}|${SLOTS.map(s => l.wear[s] ?? '').join('|')}` : `${l.animal}|${l.fur}|${l.hat}|${l.glasses}|${l.outfit}`

/** Czy bryła już jest gotowa; zbudowanie nowej trwa kilka milisekund, więc tłum wchodzi na scenę po kilka osób */
export const known = (look: Look): boolean => living.get(lookKey(look))?.deref() !== undefined

export function figureOf(look: Look): Figure {
  const key = lookKey(look)
  let made = living.get(key)?.deref()
  if (!made) {
    made = build(look)
    living.set(key, new WeakRef(made))
    if (living.size > recent.size * 2 + 64) for (const [k, ref] of living) if (!ref.deref()) living.delete(k)
  }
  // Ostatnio używane na koniec: wypada najdawniejsze
  if (!recent.delete(key)) weight += weightOf(made)
  recent.set(key, made)
  for (const [k, f] of recent) {
    if (weight <= HEAVIEST || f === made) break
    recent.delete(k)
    weight -= weightOf(f)
  }
  return made
}

/** Ile wyglądów i trójkątów leży na zapas; do testów i pomiarów */
export const stored = (): {looks: number; triangles: number; living: number} => ({
  looks: recent.size,
  triangles: weight,
  living: living.size
})

/** Bok kostki, do której z daleka zbiegają się sąsiednie wierzchołki, w setnych pola */
const CELL = 2.6

/**
 * Postać na daleki plan: znikają drobne bryłki (osobna bryłka to ścianki połączone wierzchołkami),
 * a w dużych sąsiednie wierzchołki zlewają się w jeden.
 */
export function lighten(c: Clay): Clay {
  const {facets} = c
  const parent = Int32Array.from(facets, (_, i) => i)
  const root = (i: number): number => {
    while (parent[i] !== i) i = parent[i] = parent[parent[i]!]!
    return i
  }
  const seen = new Map<number, number>()
  facets.forEach((f, i) => {
    for (const [x, y, z] of f.p) {
      const key = (Math.round((x + 120) * 24) * 8192 + Math.round((y + 120) * 24)) * 8192 + Math.round((z + 120) * 24)
      const other = seen.get(key)
      if (other === undefined) seen.set(key, i)
      else parent[root(i)] = root(other)
    }
  })
  const area = new Float64Array(facets.length)
  const box = new Map<number, [number, number, number, number, number, number]>()
  const eyes = new Uint8Array(facets.length)
  facets.forEach((f, i) => {
    const [a, b, d] = f.p
    const [ux, uy, uz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
    const [vx, vy, vz] = [d[0] - a[0], d[1] - a[1], d[2] - a[2]]
    const r = root(i)
    area[r]! += Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2
    let q = box.get(r)
    if (!q) box.set(r, (q = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]))
    for (const p of f.p) {
      for (let k = 0; k < 3; k++) {
        q[k] = Math.min(q[k]!, p[k]!)
        q[k + 3] = Math.max(q[k + 3]!, p[k]!)
      }
    }
    const [bone] = f.skin(a)
    if (bone === B.EYES || bone === B.PUPILS) eyes[r] = 1
  })
  const out = new Clay()
  // Cienkie rzeczy, np. nogi bociana, dostają drobniejszą kostkę, bo inaczej skleiłyby się w kreskę
  const cellOf = (r: number): number => {
    const q = box.get(r)!
    return Math.max(0.4, Math.min(CELL, Math.min(q[3] - q[0], q[4] - q[1], q[5] - q[2]) * 0.42))
  }
  const cells = new Map<string, {sum: P3; n: number; at: P3}>()
  const big: {f: (typeof facets)[number]; skins: (readonly [number, number, number])[]; to: {at: P3}[]}[] = []
  facets.forEach((f, i) => {
    const r = root(i)
    if (eyes[r] && area[r]! > 5) out.facets.push(f)
    if (eyes[r] || area[r]! < 26) return
    const skins = f.p.map(p => f.skin(p))
    const size = cellOf(r)
    const to = f.p.map((p, k) => {
      const cell = (v: number): number => Math.round((v + 150) / size)
      const key = `${r}|${skins[k]![0]}|${cell(p[0])}|${cell(p[1])}|${cell(p[2])}`
      let c = cells.get(key)
      if (!c) cells.set(key, (c = {sum: [0, 0, 0], n: 0, at: [0, 0, 0]}))
      c.n++
      for (let q = 0; q < 3; q++) c.sum[q]! += p[q]!
      return c
    })
    if (to[0] !== to[1] && to[1] !== to[2] && to[0] !== to[2]) big.push({f, skins, to})
  })
  for (const c of cells.values()) c.at = [c.sum[0] / c.n, c.sum[1] / c.n, c.sum[2] / c.n]
  for (const {f, skins, to} of big) {
    const p = to.map(c => c.at) as [P3, P3, P3]
    out.facets.push({...f, p, skin: q => skins[p.indexOf(q as P3)]!})
  }
  return out
}

/** Bryła postaci w ściankach, przed zamianą na siatkę */
export function sculpt(look: Look): Rig {
  if (isHuman(look)) return sculptHuman(look)
  const {furs, make} = ANIMAL_KIT[look.animal]
  const hat = hatOf(look.hat)
  const rig = make(furs[look.fur] ?? furs[0], {ears: hat?.ears ?? 0, ...outfitOf(look.outfit)?.dress})
  putOutfit(rig, look.outfit)
  putGlasses(rig, look.glasses)
  putHat(rig, look.hat)
  return rig
}

const lenses = new Map<string, Model>()
/** Ta sama postać bez okularów i same okulary, bo przy wypadku lecą osobno; null, gdy nikt ich nie nosi */
export function glassesOf(look: Look): {bare: Look; model: Model} | null {
  const human = isHuman(look)
  const id = human ? look.wear.oczy : look.glasses === 'brak' ? undefined : look.glasses
  if (!id) return null
  const bare: Look = human ? {...look, wear: takeOff(look.wear, 'oczy')} : {...look, glasses: 'brak'}
  const key = human ? `${look.body}|${look.face}|${id}` : `${look.animal}|${id}`
  let model = lenses.get(key)
  if (!model) {
    // Okulary rysują się po ciele, a przed czapką, więc bez czapki i ubrania są na samym końcu
    const naked: Look = human ? {...look, wear: {}} : {...look, glasses: 'brak', hat: 'brak', outfit: 'brak'}
    const worn: Look = human ? {...look, wear: {oczy: id}} : {...look, hat: 'brak', outfit: 'brak'}
    const only = new Clay()
    only.facets.push(...sculpt(worn).c.facets.slice(sculpt(naked).c.facets.length))
    lenses.set(key, (model = modelOf(only)))
    if (lenses.size > 60) lenses.delete(lenses.keys().next().value!)
  }
  return {bare, model}
}

/** Stawy w polach i kąt, pod którym ręka mija brzuch */
export function jointsOf({pivot, torso, shoulder, arm}: Rig): {pivot: Float32Array; rest: number} {
  // Ręka zwisa z barku, a brzuch bywa szerszy niż bark
  let rest = 0.1
  for (let y = shoulder[1] - arm.length; y < shoulder[1] - arm.length * 0.3; y += 1) {
    rest = Math.max(rest, Math.atan2(ringAt(torso, y).x + arm.r * 0.8 - shoulder[0], shoulder[1] - y))
  }
  const flat = new Float32Array(BONES * 3)
  pivot.forEach((p, i) => flat.set([p[0] / 100, p[1] / 100, p[2] / 100], i * 3))
  return {pivot: flat, rest}
}

/** Co się rusza samo: czapka i to, co wisi na plecach */
function trimmings(look: Look): Pick<Figure, 'hatMove' | 'flaps' | 'species'> {
  if (isHuman(look)) {
    const {hat, flaps} = movesOf(look)
    const bee = look.wear.calosc === 'outfit:pszczola'
    return {hatMove: hat, flaps: bee ? 'skrzydla' : flaps ? 'peleryna' : null, species: 'czlowiek'}
  }
  const flaps = look.outfit === 'pszczola' ? 'skrzydla' : outfitOf(look.outfit)?.flaps ? 'peleryna' : null
  return {hatMove: hatOf(look.hat)?.move ?? null, flaps, species: look.animal}
}

function build(look: Look): Figure {
  const rig = sculpt(look)
  const {c, torso, gait} = rig
  let paws: Model | null = null
  return {
    model: modelOf(c),
    lite: modelOf(lighten(c)),
    paws: () => {
      // Rzeźbimy jeszcze raz, bo trzymanie ścianek każdej postaci zajęłoby setki megabajtów
      if (!paws) {
        const only = new Clay()
        for (const f of sculpt(look).c.facets) {
          const [bone] = f.skin(f.p[0])
          if (bone >= B.ARM_L && bone <= B.HAND_R) only.facets.push(f)
        }
        paws = modelOf(only)
      }
      return paws
    },
    ...jointsOf(rig),
    gait,
    top: c.top,
    seat: torso[0]!.y / 100,
    eye: rig.eye.y / 100,
    hold: [rig.hold[0] / 100, rig.hold[1] / 100, rig.hold[2] / 100],
    ...trimmings(look),
    parents: isHuman(look) ? HUMAN_PARENT : PARENT
  }
}
