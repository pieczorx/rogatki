import {Euler, Matrix4, Scene, Vector3} from 'three'
import {describe, expect, it} from 'vitest'
import {Actor, BODY, type Doing} from '../src/client/render/chars/actor.ts'
import {B} from '../src/client/render/chars/bones.ts'
import {Cast} from '../src/client/render/chars/cast.ts'
import {figureOf, sculpt} from '../src/client/render/chars/figure.ts'
import {joint} from '../src/client/render/chars/pose.ts'
import {seatOf} from '../src/client/render/chars/seating.ts'
import {type Baked, bake, RUCH, RUCH_SCALE} from '../src/client/render/vehicles/bryla.ts'
import {cabOf} from '../src/client/render/vehicles/cabs.ts'
import {vehicleSection} from '../src/client/render/vehicles/index.ts'
import {VEHICLE} from '../src/client/render/vehicles/material.ts'
import {barAt, LOOP, phaseAt, ROWER, STER, swingAt, TURNS, WAHACZ} from '../src/client/render/vehicles/wahacz.ts'
import {garment} from '../src/shared/catalog/ubrania.ts'
import {vehicle} from '../src/shared/catalog/vehicles.ts'
import {ANIMAL_IDS, type AnimalId, type HatId, type Look} from '../src/shared/characters.ts'
import {type BeardId, BODIES, type BodyId, CAVE_WEAR, DEFAULT_HUMAN, type HairId, putOn} from '../src/shared/ludzie.ts'

type P = [number, number, number]
const {hypot, abs, atan2, max, min, PI} = Math

const human = (body: string, more: object = {}): Look => ({...DEFAULT_HUMAN, body: body as BodyId, ...more})
const animal = (id: string, hat = 'brak'): Look => ({animal: id as AnimalId, fur: 0, hat: hat as HatId, glasses: 'brak', outfit: 'brak'})
const EVERYONE: [string, Look][] = [
  ...Object.keys(BODIES).map((b): [string, Look] => [b, human(b)]),
  ...ANIMAL_IDS.map((a): [string, Look] => [a, animal(a)])
]
const dressed = (body: string, id: string): [string, Look] => [`${body}, ${id}`, human(body, {wear: putOn(CAVE_WEAR, garment(id)!)})]
/** Grube rękawice, szerokie rękawy i to, co wisi pod szyją komuś z najkrótszymi łapami */
const CLOTHED: [string, Look][] = [
  ...['u:reka-robocze', 'u:reka-bokser', 'u:sukn-studniowka', 'u:futro-prl', 'u:szla-frotte', 'u:puch-bazar'].flatMap(id => [
    dressed('drobna', id),
    dressed('okragla', id)
  ]),
  ...(['chomik', 'kret', 'bocian'] as const).flatMap(a =>
    (['muszka', 'szalik', 'garnitur'] as const).map((outfit): [string, Look] => [`${a}, ${outfit}`, {...animal(a), outfit} as Look])
  )
]
/** Setna pola rzeźby w polach świata: w takich jednostkach mierzy się dłonie */
const UNIT = BODY / 100
/** Promień drewna i połowa grubości gołej ludzkiej dłoni */
const HAND = 1.2
const STEPS = 72

const cast = new Cast(new Scene())
/** Wóz na łuku i pod górkę, w dowolnym miejscu świata: tam najłatwiej zgubić drążek */
const CART = new Matrix4().makeRotationFromEuler(new Euler(0.03, -0.7, 0.09, 'YZX')).setPosition(31.4, 1.2, -17.3)
const HOME = CART.clone().invert()

/** Ścianki postaci z wagami kości, w spoczynku */
interface Skin {
  bone: number
  points: {at: P; bones: readonly [number, number, number]}[]
}
const skins = new Map<Look, Skin[]>()
const skinOf = (look: Look): Skin[] => {
  let made = skins.get(look)
  if (!made)
    skins.set(
      look,
      (made = sculpt(look).c.facets.map(f => {
        const points = f.p.map(p => ({at: [...p] as P, bones: f.skin(p)}))
        return {bone: points[0]!.bones[0], points}
      }))
    )
  return made
}

/** Punkt skóry tam, gdzie narysuje go karta graficzna, w układzie wozu */
const seen = new Vector3()
function placed(look: Look, {at, bones: [a, b, mix]}: Skin['points'][number]): P {
  const {pivot} = figureOf(look)
  const on = (bone: number): P => {
    const [x, y, z] = at.map((v, k) => v / 100 - pivot[bone * 3 + k]!) as P
    return [0, 4, 8].map(r => {
      const o = bone * 12 + r
      return joint[o]! * x + joint[o + 1]! * y + joint[o + 2]! * z + joint[o + 3]!
    }) as P
  }
  const [p, q] = [on(a), mix ? on(b) : null]
  seen.set(...(q ? (p.map((v, k) => v * (1 - mix) + q[k]! * mix) as P) : p)).applyMatrix4(HOME)
  return [seen.x, seen.y, seen.z]
}

/** Sadza kogoś na wozie i zostawia w `joint` jego prawdziwe kości w tej chwili */
function pose(actor: Actor, d: Doing, type: string, n: number, road: number, v = 3): void {
  actor.board(d, seatOf([{type}], n), CART, road, v)
  actor.update(1 / 60, d)
  cast.begin()
  actor.draw(cast, d)
}
const fresh = (): Doing => ({x: 0, y: 0, z: 0, speed: 0})

const HANDS = [
  [B.HAND_L, B.FINGERS_L],
  [B.HAND_R, B.FINGERS_R]
] as const
const FEET = [B.FOOT_L, B.FOOT_R] as const
const ARMS = new Set<number>([B.ARM_L, B.ARM_R, ...HANDS.flat()])

/** Punkty samej dłoni, bez przedramienia i bez pazurów: to, co w spoczynku wisi najniżej */
const CLAWS: Partial<Record<AnimalId, number>> = {kret: 3.4, borsuk: 2.5}
const palms = new Map<Look, Skin['points'][]>()
function palmOf(look: Look): Skin['points'][] {
  let made = palms.get(look)
  if (!made) {
    made = HANDS.map(bones => {
      const all = skinOf(look).filter(f => f.points.every(p => (bones as readonly number[]).includes(p.bones[0])))
      const claws = 'animal' in look ? (CLAWS[look.animal] ?? 0) : 0
      const low = min(...all.flatMap(f => f.points.map(p => p.at[1]))) + claws
      return all.flatMap(f => f.points).filter(p => p.at[1] > low - 0.01 && p.at[1] < low + 5)
    })
    palms.set(look, made)
  }
  return made
}

/** Jak daleko od osi drążka jest środek dłoni i jak dużą część obwodu drewna ona obejmuje */
function grip(look: Look, [x, y]: readonly [number, number]): {off: number; thick: number; around: number; aside: number}[] {
  return palmOf(look).map(points => {
    const at = points.map(p => placed(look, p))
    const [cx, cy, cz] = [0, 1, 2].map(k => at.reduce((sum, p) => sum + p[k]!, 0) / at.length) as P
    const turns = at.map(p => atan2(p[1] - y, p[0] - x)).sort((a, b) => a - b)
    const gap = max(...turns.map((t, i) => (turns[i + 1] ?? turns[0]! + PI * 2) - t))
    // Rękawica bokserska jest grubsza od dłoni, więc jej środek może leżeć dalej
    const wide = points.map(p => p.at[0])
    const thick = max(HAND, (max(...wide) - min(...wide)) / 2)
    return {off: hypot(cx - x, cy - y) / UNIT, thick, around: PI * 2 - gap, aside: cz}
  })
}

describe('drezyna ręczna', {timeout: 60_000}, () => {
  it('trzyma dłonie na drążku przez cały cykl, u każdego i po obu stronach', () => {
    for (const [name, look] of [...EVERYONE, ...CLOTHED])
      for (const n of [0, 1]) {
        const [actor, d] = [new Actor(look), fresh()]
        for (let i = 0; i < STEPS; i++) {
          const road = i / STEPS / TURNS
          pose(actor, d, 'drezyna', n, road)
          for (const {off, thick, around, aside} of grip(look, barAt(road, n ? 1 : -1))) {
            const where = `${name}, miejsce ${n}, klatka ${i}`
            expect(off, where).toBeLessThan(HAND + thick)
            // Dłoń jest wokół drewna, a nie obok niego
            expect(around, where).toBeGreaterThan(PI * 0.7)
            expect(abs(aside) + UNIT * 1.5, where).toBeLessThan(WAHACZ.half)
          }
        }
      }
  })

  it('stoi na deskach i nie ślizga się po nich', () => {
    for (const [name, look] of EVERYONE) {
      const [actor, d] = [new Actor(look), fresh()]
      const soles = FEET.map(bone => skinOf(look).flatMap(f => f.points.filter(p => p.bones[0] === bone && !p.bones[2])))
      const start: P[][] = []
      for (let i = 0; i < STEPS; i++) {
        pose(actor, d, 'drezyna', i % 2, i / STEPS / TURNS)
        soles.forEach((points, foot) => {
          const at = points.map(p => placed(look, p))
          const low = min(...at.map(p => p[1]))
          expect(abs(low - WAHACZ.deck) / UNIT, `${name}, klatka ${i}`).toBeLessThan(0.75)
          const sole = at.filter((_, k) => points[k]!.at[1] < min(...points.map(p => p.at[1])) + 0.3)
          const first = (start[foot + (i % 2) * 2] ??= sole)
          const slip = (k: number): number => hypot(sole[k]![0] - first[k]![0], sole[k]![2] - first[k]![2]) / UNIT
          const middle = [0, 2].map(axis => sole.reduce((sum, p, k) => sum + p[axis]! - first[k]![axis]!, 0) / sole.length / UNIT)
          expect(hypot(...middle), `${name}, klatka ${i}`).toBeLessThan(0.3)
          // Podeszwa pod mocno ugiętą nogą trochę się rozłazi, ale z miejsca nie rusza
          expect(max(...sole.map((_, k) => slip(k))), `${name}, klatka ${i}`).toBeLessThan(0.6)
        })
      }
    }
  })

  it('nie wkłada głowy, brody, czapki ani brzucha w drążek i belkę', () => {
    const looks: [string, Look][] = [
      ...EVERYONE,
      ...(['cylinder', 'kask', 'uszanka', 'slomkowy'] as const).flatMap(h =>
        ['chomik', 'zubr'].map((a): [string, Look] => [`${a}, ${h}`, animal(a, h)])
      ),
      ...(['wiking', 'prorok', 'drwal'] satisfies BeardId[]).map((beard): [string, Look] => [beard, human('okragla', {beard})]),
      ...(['warkocze', 'irokez'] satisfies HairId[]).map((hair): [string, Look] => [hair, human('drobna', {hair})])
    ]
    for (const [name, look] of looks) {
      const crew = [0, 1].map(() => ({actor: new Actor(look), d: fresh()}))
      const body = skinOf(look).filter(f => !ARMS.has(f.bone))
      // Ogon i czapka potrzebują chwili, żeby uspokoić się po wsiadaniu
      for (const [n, {actor, d}] of crew.entries()) for (let i = 0; i < 40; i++) pose(actor, d, 'drezyna', n, 0)
      for (let i = 0; i < 16; i++) {
        const road = i / 16 / TURNS
        const n = i % 2
        pose(crew[n]!.actor, crew[n]!.d, 'drezyna', n, road)
        const [bx, by] = barAt(road, n ? 1 : -1)
        const [s, c] = [Math.sin(swingAt(road)), Math.cos(swingAt(road))]
        for (const f of body) {
          const [p, q, r] = f.points.map(v => placed(look, v)) as [P, P, P]
          const middle = p.map((v, k) => (v + q[k]! + r[k]!) / 3) as P
          for (const [x, y, z] of [p, q, r, middle]) {
            const bar = hypot(x - bx, y - by, max(0, abs(z) - WAHACZ.half)) - WAHACZ.wood
            // Belka w jej własnym, przechylonym układzie
            const along = max(0, abs(x * c + (y - WAHACZ.pivot) * s) - WAHACZ.arm)
            const beam = hypot(along, max(0, abs((y - WAHACZ.pivot) * c - x * s) - 0.014), max(0, abs(z) - 0.015))
            if (min(bar, beam) <= 0) throw new Error(`${name}, klatka ${i}: kość ${f.bone} w drewnie`)
          }
        }
      }
    }
  })

  it('rusza się płynnie, także gdy droga się zawija, a wóz hamuje i cofa', () => {
    const point = (bone: number): P => [joint[bone * 12 + 3]!, joint[bone * 12 + 7]!, joint[bone * 12 + 11]!]
    const watched = [B.ROOT, B.CHEST, B.HEAD, B.HAND_L, B.HAND_R, B.FOOT_L, B.FINGERS_L]
    for (const [name, look] of EVERYONE) {
      const [actor, d] = [new Actor(look), fresh()]
      let last: P[] | null = null
      const check = (road: number, v: number): void => {
        pose(actor, d, 'drezyna', 0, ((road % LOOP) + LOOP) % LOOP, v)
        const now = watched.map(point)
        // Przy tym kroku sam drążek przesuwa się najwyżej o 0,16 setnej pola
        if (last)
          for (const [k, p] of now.entries())
            expect(hypot(...p.map((x, j) => x - last![k]![j]!)) / UNIT, `${name}, droga ${road}`).toBeLessThan(0.5)
        last = now
      }
      for (let i = -60; i < 60; i++) check(LOOP + i * 0.01, 3)
      for (let i = 60; i > -60; i--) check(i * 0.01, 1)
    }
  })

  it('w tym samym miejscu drogi trzyma tak samo, bez względu na to, co było wcześniej', () => {
    const look = human('zwykla')
    const hands = (warm: (a: Actor, d: Doing) => void): number[] => {
      const [actor, d] = [new Actor(look), fresh()]
      warm(actor, d)
      pose(actor, d, 'drezyna', 0, 1.234)
      return [...joint.subarray(B.HAND_L * 12, B.HAND_L * 12 + 12)]
    }
    const calm = hands(() => {})
    expect(hands((a, d) => Array.from({length: 90}, (_, i) => pose(a, d, 'drezyna', 0, i * 0.07, 5)))).toEqual(calm)
    // Ktoś, kto dopiero wsiadł prosto z biegu, też łapie drążek od pierwszej klatki
    expect(hands((a, d) => Array.from({length: 30}, () => a.update(1 / 60, Object.assign(d, {speed: 7, run: true, seat: null}))))).toEqual(
      calm
    )
  })

  it('krzycząc i rzucając, puszcza drążek tylko jedną ręką', () => {
    for (const act of ['shout', 'toss', 'hit'] as const) {
      const look = human('zwykla')
      const [actor, d] = [new Actor(look), fresh()]
      actor[act]()
      let free = 0
      for (let i = 0; i < 100; i++) {
        const road = i * 0.02
        pose(actor, d, 'drezyna', 0, road)
        const [left, right] = grip(look, barAt(road, -1))
        expect(left!.off, act).toBeLessThan(HAND + left!.thick)
        free = max(free, right!.off)
        if (i > 85) expect(right!.off, act).toBeLessThan(HAND + right!.thick)
      }
      expect(free, act).toBeGreaterThan(5)
    }
  })

  it('rozsadza sześć osób tak, że nikt na nikim nie siedzi', () => {
    for (const type of ['drezyna', 'drezyna-rowerowa', 'kosiarka']) {
      const spots = Array.from({length: 6}, (_, n) => {
        pose(new Actor(human('zwykla')), fresh(), type, n, 0)
        seen.set(joint[B.CHEST * 12 + 3]!, joint[B.CHEST * 12 + 7]!, joint[B.CHEST * 12 + 11]!).applyMatrix4(HOME)
        return seen.clone()
      })
      for (const [i, a] of spots.entries())
        for (const b of spots.slice(i + 1)) expect(a.distanceTo(b), `${type}, miejsce ${i}`).toBeGreaterThan(0.14)
    }
  })

  it('w widoku z oczu ma dłonie na drążku i w kadrze, a ramiona pod jego krawędzią', () => {
    for (const type of ['drezyna', 'drezyna-rowerowa', 'kosiarka'] as const) {
      const {eye, tilt = 0} = cabOf(vehicle(type))
      // Tyle stopni pod środkiem obrazu; na dole obrazu, 33 stopnie niżej, jest jeszcze pasek z prędkością
      const under = (x: number, y: number): number => ((atan2(y - eye[1], x - eye[0]) - tilt + 0.06) * -180) / PI
      for (const [name, look] of EVERYONE) {
        const [actor, d] = [new Actor(look), fresh()]
        for (let i = 0; i < 12; i++) {
          const road = i / 12 / TURNS
          const where = `${type}, ${name}, klatka ${i}`
          pose(actor, d, type, 0, road)
          actor.paws(cast, d)
          const bar: readonly [number, number] = type === 'drezyna' ? barAt(road, -1) : type === 'kosiarka' ? STER.bar : ROWER.bar
          for (const {off, thick} of grip(look, bar)) expect(off, where).toBeLessThan(HAND + thick)
          expect(under(...bar), where).toBeLessThan(27)
          expect(under(...bar), where).toBeGreaterThan(8)
          const [elbow, shoulder] = [B.HAND_L, B.ARM_L].map(b =>
            seen
              .set(joint[b * 12 + 3]!, joint[b * 12 + 7]!, joint[b * 12 + 11]!)
              .applyMatrix4(HOME)
              .toArray()
          )
          // Wysoki ekran telefonu pokazuje dużo więcej podłogi niż monitor
          expect(under(shoulder![0], shoulder![1]), where).toBeGreaterThan(65)
          if (type === 'drezyna') expect(min(elbow![1], shoulder![1]), where).toBeGreaterThan(WAHACZ.deck + 0.02)
        }
      }
    }
  })
})

describe('rower szynowy i kosiarka', {timeout: 60_000}, () => {
  it('na rowerze trzyma kierownicę i nie gubi pedałów', () => {
    for (const [name, look] of EVERYONE)
      for (const n of [0, 1]) {
        const [actor, d] = [new Actor(look), fresh()]
        const z = n ? -ROWER.z : ROWER.z
        for (let i = 0; i < 24; i++) {
          const road = i / 24 / TURNS
          const where = `${name}, miejsce ${n}, klatka ${i}`
          pose(actor, d, 'drezyna-rowerowa', n, road)
          for (const {off, thick, aside} of grip(look, ROWER.bar)) {
            expect(off, where).toBeLessThan(HAND + thick)
            expect(abs(aside - z), where).toBeLessThan(0.1)
          }
          // Prawa noga na pedale od strony +z, który zaczyna obrót z przodu
          FEET.forEach((bone, left) => {
            const a = (left ? 0 : PI) - phaseAt(road)
            const sole = skinOf(look).flatMap(f => f.points.filter(p => p.bones[0] === bone && !p.bones[2] && p.at[1] < 1.2))
            const at = sole.map(p => placed(look, p))
            const [px, py, pz] = [
              ROWER.crank[0] + Math.cos(a) * ROWER.long,
              ROWER.crank[1] + Math.sin(a) * ROWER.long,
              z + (left ? 1 : -1) * ROWER.pedal
            ]
            expect(min(...at.map(p => abs(p[1] - py))), where).toBeLessThan(0.012)
            expect(min(...at.map(p => p[0])), where).toBeLessThan(px)
            expect(max(...at.map(p => p[0])), where).toBeGreaterThan(px)
            expect(abs(at.reduce((sum, p) => sum + p[2], 0) / at.length - pz), where).toBeLessThan(0.02)
          })
        }
      }
  })

  it('na kosiarce trzyma drążek, a stopy ma na deskach', () => {
    for (const [name, look] of EVERYONE) {
      pose(new Actor(look), fresh(), 'kosiarka', 0, 0)
      for (const {off, thick, aside} of grip(look, STER.bar)) {
        expect(off, name).toBeLessThan(HAND + thick)
        expect(abs(aside), name).toBeLessThan(0.114)
      }
      for (const bone of FEET) {
        const at = skinOf(look).flatMap(f => f.points.filter(p => p.bones[0] === bone && !p.bones[2]).map(p => placed(look, p)[1]))
        expect(abs(min(...at) - WAHACZ.deck) / UNIT, name).toBeLessThan(0.75)
      }
    }
  })
})

describe('shader i postacie mają jedną fazę', () => {
  const shader = {
    uniforms: {},
    vertexShader: '#include <common>\n#include <beginnormal_vertex>\n#include <begin_vertex>\n#include <project_vertex>',
    fragmentShader: ''
  }
  VEHICLE.onBeforeCompile(shader as never, null as never)
  const glsl = shader.vertexShader

  /** Wzór wyjęty z tekstu shadera i policzony tutaj, żeby zmiana po jednej stronie nie przeszła niezauważona */
  const formula = (pattern: RegExp): ((run: number, rp: number, faza: number) => number) => {
    const found = pattern.exec(glsl)?.[1]
    if (!found) throw new Error(`Nie ma w shaderze: ${pattern}`)
    const js = found.replaceAll('run.x', 'run').replaceAll('rp.z', 'rp').replaceAll('sin(', 'Math.sin(').replaceAll('fract(', 'fract(')
    return new Function('run', 'rp', 'faza', `const fract = x => x - Math.floor(x); return ${js}`) as never
  }
  const phase = formula(/float faza = ([^;]+);/)
  const angle = formula(new RegExp(`rk == ${RUCH.wahacz}\\.0\\) \\{ float a = ([^;]+);`))

  const parts = (model: Baked, kind: number): {at: P; a: number; b: number; c: number}[] => {
    const {position, ruch} = model.full.attributes
    return Array.from({length: position!.count}, (_, i) => i)
      .filter(i => ruch!.getW(i) === kind)
      .map(i => ({
        at: [position!.getX(i), position!.getY(i), position!.getZ(i)],
        a: ruch!.getX(i) / RUCH_SCALE,
        b: ruch!.getY(i) / RUCH_SCALE,
        c: ruch!.getZ(i) / RUCH_SCALE
      }))
  }

  it('drewno z modelu, obrócone wzorem z shadera, leży tam, gdzie szukają go dłonie', () => {
    const wood = parts(bake(vehicleSection(vehicle('drezyna'), 0)), RUCH.wahacz).filter(
      p => abs(p.at[2]) > 0.04 && abs(p.at[2]) < WAHACZ.half
    )
    expect(wood.length).toBeGreaterThan(40)
    for (const road of [0, 0.31, 1.7, 2.9, 77.123, 4999.9]) {
      const f = phase(road, 0, 0)
      expect(f).toBeCloseTo(phaseAt(road), 3)
      for (const {at, a, b, c} of wood) {
        const turn = angle(road, c, f)
        const [x, y] = [at[0] - a, at[1] - b]
        const [bx, by] = barAt(road, at[0] > 0 ? 1 : -1)
        const off = hypot(a + x * Math.cos(turn) - y * Math.sin(turn) - bx, b + x * Math.sin(turn) + y * Math.cos(turn) - by)
        expect(off).toBeLessThan(WAHACZ.wood * 1.3)
      }
    }
  })

  it('korbowód jednym końcem trzyma się belki, a drugim korby', () => {
    const rods = parts(bake(vehicleSection(vehicle('drezyna'), 0)), RUCH.korbowod)
    expect(glsl).toContain(`mix(rp.y * vec2(cos(faza) - 1.0, sin(faza)), rp.x * vec2(cos(a) - 1.0, sin(a)), rp.z)`)
    expect(glsl).toContain(`float a = ${WAHACZ.swing} * sin(faza);`)
    // Zaczep na belce i czop korby muszą chodzić w górę i w dół tyle samo, inaczej pręt by się rozciągał
    for (const {a, b} of rods) expect(a * Math.sin(WAHACZ.swing)).toBeCloseTo(b, 3)
    expect(min(...rods.map(r => r.c))).toBeLessThan(0.1)
    expect(max(...rods.map(r => r.c))).toBeGreaterThan(0.9)
  })

  it('model roweru i kosiarki ma uchwyty tam, gdzie szukają ich dłonie', () => {
    const near = (id: string, [x, y]: readonly [number, number], z: number): number => {
      const {position} = bake(vehicleSection(vehicle(id), 0)).full.attributes
      let n = 0
      for (let i = 0; i < position!.count; i++)
        if (abs(hypot(position!.getX(i) - x, position!.getY(i) - y) - 0.0083) < 0.0004 && abs(abs(position!.getZ(i) - z) - 0.065) < 0.05)
          n++
      return n
    }
    for (const side of [1, -1]) expect(near('drezyna-rowerowa', ROWER.bar, side * ROWER.z)).toBeGreaterThan(40)
    expect(near('kosiarka', STER.bar, 0)).toBeGreaterThan(40)
  })

  it('zawinięcie drogi nie szarpie belką', () => {
    expect(Number.isInteger(Math.round(LOOP * TURNS * 1e6) / 1e6)).toBe(true)
    expect(swingAt(LOOP - 1e-4)).toBeCloseTo(swingAt(0), 3)
  })
})
