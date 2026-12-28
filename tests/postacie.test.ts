import {BufferAttribute, BufferGeometry, Scene} from 'three'
import {describe, expect, it} from 'vitest'
import {Actor, type Doing} from '../src/client/render/chars/actor.ts'
import {Cast, type Model, STRIDE} from '../src/client/render/chars/cast.ts'
import {figureOf, jointsOf, sculpt, stored} from '../src/client/render/chars/figure.ts'
import {TRICK_TIME, type Trick, type Wait} from '../src/client/render/chars/moves.ts'
import {type Corner, exits, KERB, pointOf, same} from '../src/client/render/chars/pavement.ts'
import {Paczka} from '../src/client/render/chars/paczka.ts'
import {portrait} from '../src/client/render/chars/portrait.ts'
import {seatOf} from '../src/client/render/chars/seating.ts'
import {VEHICLE_LIST} from '../src/shared/catalog/vehicles.ts'
import {
  type Activity,
  ANIMAL_IDS,
  type AnimalLook,
  ANIMALS,
  cleanLook,
  FUR_COUNT,
  GEARS,
  type GearId,
  GESTURES,
  type GestureId,
  GLASSES,
  type GlassesId,
  HATS,
  type HatId,
  type Look,
  OUTFITS,
  type OutfitId
} from '../src/shared/characters.ts'
import {CAVE_WEAR, DEFAULT_HUMAN, HAIR_COLORS, SKINS} from '../src/shared/ludzie.ts'

const ids = <T extends string>(o: Record<T, unknown>): T[] => Object.keys(o) as T[]
const bare = (animal: AnimalLook['animal']): AnimalLook => ({animal, fur: 0, hat: 'brak', glasses: 'brak', outfit: 'brak'})
const finite = (list: ArrayLike<number>): boolean => {
  for (let i = 0; i < list.length; i++) if (!Number.isFinite(list[i]!)) return false
  return true
}
/** Obrys w setnych pola: [min, max] na każdej osi */
function box(look: Look): [number, number][] {
  const out: [number, number][] = [
    [Infinity, -Infinity],
    [Infinity, -Infinity],
    [Infinity, -Infinity]
  ]
  for (const f of sculpt(look).c.facets) {
    for (const p of f.p) {
      for (const [k, v] of p.entries()) {
        if (!Number.isFinite(v)) throw new Error(`Ścianka bez współrzędnych: ${JSON.stringify(look)}`)
        out[k]![0] = Math.min(out[k]![0], v)
        out[k]![1] = Math.max(out[k]![1], v)
      }
    }
  }
  return out
}

// Kilkaset postaci rzeźbionych od nowa: na zajętym komputerze domyślne pięć sekund to za mało
const SLOW = {timeout: 40_000}

describe('postacie', SLOW, () => {
  it('nie gubi wyglądu zapisanego przez graczy', () => {
    const old = {
      animal: ['szop', 'kret', 'bobr', 'chomik', 'lis', 'dzik'],
      hat: `brak konduktor beret kask uszanka czako goralski wianek cylinder korona garnek pacholek kucharz kaszkiet smiglo
        bejsbolowka mikolaj pierog semafor`.split(/\s+/),
      glasses: ['brak', 'lotnik', 'sloneczne', 'serca', 'monokl', 'babcia', 'opaska', 'kino', 'gwiazdy'],
      outfit: 'brak maszynista kamizelka szalik dres garnitur goralski muszka sweter peleryna ponczo lancuch mundur'.split(' ')
    }
    for (const [key, list] of Object.entries(old)) {
      for (const id of list) expect(cleanLook({[key]: id})[key as keyof Look], id).toBe(id)
    }
  })

  it('stawia każdy gatunek na ziemi, w tym samym wzroście', () => {
    for (const animal of ANIMAL_IDS) {
      const [x, y, z] = box(bare(animal)) as [[number, number], [number, number], [number, number]]
      expect(y[0], animal).toBeGreaterThan(-1)
      expect(y[0], animal).toBeLessThan(1.5)
      expect(y[1], animal).toBeGreaterThan(46)
      expect(y[1], animal).toBeLessThan(66)
      expect(Math.max(-x[0], x[1]), animal).toBeLessThan(32)
      expect(z[1] - z[0], animal).toBeLessThan(62)
    }
  })

  it('daje gatunkom różne sylwetki, a nie jednego misia w różnych kolorach', () => {
    const shapes = ANIMAL_IDS.map(a => box(bare(a)).flat())
    for (let i = 0; i < shapes.length; i++) {
      for (let j = i + 1; j < shapes.length; j++) {
        const apart = shapes[i]!.reduce((sum, v, k) => sum + Math.abs(v - shapes[j]![k]!), 0)
        expect(apart, `${ANIMAL_IDS[i]} i ${ANIMAL_IDS[j]}`).toBeGreaterThan(4)
      }
    }
  })

  it('ma sześć różnych futer dla każdego gatunku', () => {
    for (const animal of ANIMAL_IDS) {
      const looks = Array.from({length: FUR_COUNT}, (_, fur) =>
        sculpt({...bare(animal), fur})
          .c.facets.map(f => f.color)
          .join()
      )
      expect(new Set(looks).size, animal).toBe(FUR_COUNT)
    }
  })

  it('zakłada każdą czapkę, okulary i ubranie na każde zwierzę', () => {
    for (const animal of ANIMAL_IDS) {
      const plain = sculpt(bare(animal)).c.count
      const top = box(bare(animal))[1]![1]
      for (const hat of ids<HatId>(HATS)) {
        const b = box({...bare(animal), hat})
        if (hat !== 'brak') expect(b[1]![1], `${animal}, ${hat}`).toBeGreaterThan(top - 14)
        expect(b[1]![1], `${animal}, ${hat}`).toBeLessThan(108)
      }
      for (const glasses of ids<GlassesId>(GLASSES)) {
        box({...bare(animal), glasses})
        if (glasses !== 'brak') expect(sculpt({...bare(animal), glasses}).c.count, `${animal}, ${glasses}`).toBeGreaterThan(plain)
      }
      for (const outfit of ids<OutfitId>(OUTFITS)) {
        const b = box({...bare(animal), outfit})
        expect(b[1]![0], `${animal}, ${outfit}`).toBeGreaterThan(-1)
      }
    }
  })

  it('mieści się w budżecie, a z daleka rysuje wyraźnie mniej', () => {
    ANIMAL_IDS.forEach((animal, i) => {
      const f = figureOf({
        animal,
        fur: i % FUR_COUNT,
        hat: ids<HatId>(HATS)[1 + i * 2]!,
        glasses: ids<GlassesId>(GLASSES)[1 + (i % 10)]!,
        outfit: ids<OutfitId>(OUTFITS)[1 + i]!
      })
      expect(f.model.triangles, animal).toBeLessThan(4600)
      expect(f.lite.triangles, animal).toBeLessThan(f.model.triangles * 0.75)
      expect(f.lite.triangles, animal).toBeGreaterThan(400)
      expect(f.eye, animal).toBeLessThan(f.top)
    })
    // Najcięższe, co da się wybrać; reszta świata to miliony trójkątów, więc sto takich osób dalej przejdzie
    const worst = figureOf({animal: 'jez', fur: 0, hat: 'rondo', glasses: 'babcia', outfit: 'pizama'})
    expect(worst.model.triangles).toBeLessThan(5400)
    expect(worst.lite.triangles).toBeLessThan(2700)
  })

  it('robi miniatury całej postaci i samej głowy', () => {
    for (const animal of ANIMAL_IDS) {
      const look: Look = {...bare(animal), hat: 'semafor', outfit: 'dres'}
      const [whole, head] = [portrait(look, false), portrait(look, true)]
      expect(finite(whole.position) && finite(head.position), animal).toBe(true)
      expect(head.vertices, animal).toBeGreaterThan(300)
      expect(head.vertices, animal).toBeLessThan(whole.vertices)
    }
  })

  it('trzyma stawy w środku ciała', () => {
    for (const animal of ANIMAL_IDS) {
      const {pivot, rest} = jointsOf(sculpt(bare(animal)))
      expect(finite(pivot), animal).toBe(true)
      for (let i = 1; i < pivot.length; i += 3) expect(pivot[i], animal).toBeLessThan(1)
      expect(rest, animal).toBeLessThan(1.1)
    }
  })
})

describe('ruch postaci', SLOW, () => {
  /** Gra kilka sekund i sprawdza, że żadna kość nie odleciała */
  function play(actor: Actor, doing: Partial<Doing>, seconds: number, name: string): void {
    const cast = new Cast(new Scene())
    const d: Doing = {x: 10, y: 1, z: 20, speed: 0, ...doing}
    for (let t = 0; t < seconds; t += 1 / 30) {
      actor.update(1 / 30, d)
      cast.begin()
      actor.draw(cast, d)
      cast.end(1 / 30)
      expect(cast.size, name).toBeGreaterThan(0)
      const used = cast.data.subarray(0, STRIDE)
      if (!finite(used)) throw new Error(`Kość bez położenia: ${name} po ${t.toFixed(2)} s`)
      // Czwarta kolumna wiersza to przesunięcie; żadna kość nie ma prawa być dalej niż półtora pola od postaci
      for (let i = 0; i < STRIDE; i += 12) {
        // Schowane powieki i otwarta buzia mają zerową macierz
        if (used.subarray(i, i + 12).every(v => v === 0)) continue
        const far = Math.hypot(used[i + 3]! - d.x, used[i + 7]! - d.y, used[i + 11]! - d.z)
        if (far > 1.5) throw new Error(`Kość odleciała: ${name} po ${t.toFixed(2)} s, ${far.toFixed(2)} pola`)
      }
    }
    cast.dispose()
  }

  it('chodzi, biega i jeździ na wszystkim, każdym zwierzęciem', () => {
    for (const animal of ANIMAL_IDS) {
      const look = {...bare(animal), hat: 'smiglo', outfit: 'peleryna'} as const
      play(new Actor(look), {speed: 4.2}, 1, `${animal} idzie`)
      play(new Actor(look), {speed: 7.5, run: true}, 1, `${animal} biegnie`)
      for (const gear of ids<GearId>(GEARS)) play(new Actor(look), {speed: 7, gear}, 0.5, `${animal}, ${gear}`)
    }
  })

  it('odgrywa gesty, czynności, reakcje i czekanie', () => {
    const look = {...bare('bocian'), hat: 'semafor', outfit: 'pszczola'} as const
    for (const kind of ids<GestureId>(GESTURES)) {
      const a = new Actor(look)
      a.gesture(kind)
      play(a, {}, 4, kind)
    }
    for (const activity of ['lowi', 'zdjecie', 'zbiera', 'rzuca'] satisfies Activity[]) play(new Actor(look), {activity}, 3, activity)
    for (const kind of ids<Trick>(TRICK_TIME)) {
      const a = new Actor(look)
      a.trick(kind)
      play(a, {}, TRICK_TIME[kind] + 0.5, kind)
    }
    for (const wait of ['stoi', 'zegarek', 'telefon', 'gazeta', 'walizka', 'gada', 'slucha', 'wyglada', 'marznie', 'kawa'] satisfies Wait[])
      play(new Actor(look), {wait}, 2, wait)
    for (const seat of ['siedzi', 'pompuje', 'pedaluje'] as const) play(new Actor(look), {seat, haul: 5}, 2, seat)
    for (const act of ['shout', 'toss', 'hit'] as const) {
      const a = new Actor(look)
      a[act]()
      play(a, {}, 2, act)
    }
  })

  it('w wodzie macha rękami, a gdy tylko się unosi, nie chlupie', () => {
    const strokes = (speed: number): number => {
      const a = new Actor(bare('lis'))
      let n = 0
      for (let t = 0; t < 4; t += 1 / 60) {
        a.update(1 / 60, {x: 0, y: 0, z: 0, speed, swims: true})
        if (a.step) n++
      }
      return n / 4
    }
    expect(strokes(1.3)).toBeGreaterThan(1.2)
    expect(strokes(1.3)).toBeLessThan(3)
    expect(strokes(0)).toBe(0)
  })

  it('obraca się krótszą drogą i płynnie', () => {
    const a = new Actor(bare('lis'))
    a.yaw = 3
    a.update(1 / 60, {x: 0, y: 0, z: 0, speed: 4, yaw: -3})
    // Z 3 do -3 jest bliżej przez π, więc kąt rośnie, ale jeszcze nie dochodzi do celu
    expect(Math.cos(a.yaw - 3)).toBeLessThan(1)
    expect(Math.abs(Math.atan2(Math.sin(a.yaw), Math.cos(a.yaw)))).toBeGreaterThan(2.9)
  })
})

/** Bryła o podanej liczbie wierzchołków, w całości wypełniona jedną liczbą */
function blok(count: number, mark: number): Model {
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(count * 3).fill(mark), 3))
  return {geometry, triangles: count / 3}
}

describe('teatr postaci', () => {
  const packs = (scene: Scene): Paczka[] => scene.children.filter(o => o instanceof Paczka)
  /** Wiersze kości, z których korzysta przebieg; każdy to jedna postać */
  const rows = (scene: Scene, pass: 'obraz' | 'cien'): number[] =>
    packs(scene)
      .flatMap(p => [...(p[pass].rows.image.data as Uint32Array).subarray(0, p[pass].size)])
      .toSorted((x, y) => x - y)

  it('na słabej karcie daje cień najwyżej tylu osobom, ile wolno', () => {
    const scene = new Scene()
    const cast = new Cast(scene)
    const models = (['lis', 'kret'] as const).map(a => figureOf(bare(a)).model)
    const play = (): void => {
      cast.begin()
      for (let i = 0; i < 100; i++) {
        cast.dim = i % 5 === 4
        cast.put(models[i % 2]!)
      }
      cast.end(0.02)
    }
    play()
    expect(rows(scene, 'cien')).toHaveLength(80)
    cast.shades = 40
    play()
    expect(rows(scene, 'cien')).toHaveLength(40)
    expect(rows(scene, 'obraz')).toEqual(Array.from({length: 100}, (_, i) => i))
    cast.dispose()
    expect(scene.children).toHaveLength(0)
  })

  it('przed cieniem podstawia listę cieni, a po nim oddaje listę obrazu', () => {
    const scene = new Scene()
    const cast = new Cast(scene)
    cast.shades = 1
    cast.begin()
    for (let i = 0; i < 3; i++) cast.put(figureOf(bare('lis')).model)
    cast.end(0.02)
    const pack = packs(scene)[0]!
    const none = [] as unknown as Parameters<typeof pack.onBeforeShadow>
    expect(pack._multiDrawCount).toBe(3)
    pack.onBeforeShadow(...none)
    expect(pack._multiDrawCount).toBe(1)
    pack.onAfterShadow(...none)
    expect(pack._multiDrawCount).toBe(3)
    cast.dispose()
  })

  it('sto osób w stu strojach mieści się w kilku siatkach, a po rozejściu nie zostaje po nich nic', () => {
    const scene = new Scene()
    const cast = new Cast(scene)
    // Bryły różnej wielkości; na końcu każdego wierzchołka w paczce musi stać to, co było w bryle
    const models = Array.from({length: 100}, (_, i) => blok(300 + ((i * 977) % 9000), i + 1))
    cast.begin()
    for (const m of models) cast.put(m)
    cast.end(0.02)
    expect(cast.held.models).toBe(100)
    expect(cast.held.packs).toBeLessThan(8)
    const seen = packs(scene).flatMap(p => {
      const at = p.geometry.getAttribute('position').array
      return Array.from({length: p.obraz.size}, (_, i) => {
        const [start, count] = [p.obraz.starts[i]!, p.obraz.counts[i]!]
        const marks = new Set(at.slice(start * 3, (start + count) * 3))
        expect(marks.size).toBe(1)
        return [...marks][0]!
      })
    })
    expect(seen.toSorted((x, y) => x - y)).toEqual(models.map((_, i) => i + 1))
    for (let t = 0; t < 40; t++) {
      cast.begin()
      cast.end(1)
    }
    expect(cast.held).toEqual({packs: 0, models: 0})
    cast.dispose()
  })

  it('przebieranie się w kółko nie zajmuje coraz więcej miejsca', () => {
    const cast = new Cast(new Scene())
    let most = 0
    for (let i = 0; i < 600; i++) {
      cast.begin()
      cast.put(blok(3000 + ((i * 311) % 5000), i))
      cast.end(1)
      most = Math.max(most, cast.held.packs)
    }
    expect(cast.held.models).toBeLessThan(20)
    expect(most).toBeLessThan(6)
    cast.dispose()
  })

  it('po tłumie w setkach strojów zostaje tyle siatek, ile trzeba tym, którzy nie odeszli', () => {
    const scene = new Scene()
    const cast = new Cast(scene)
    const crowd = Array.from({length: 200}, (_, i) => blok(6000 + ((i * 977) % 9000), i + 1))
    // Co dwudziesta osoba zostaje, więc w każdej siatce ktoś trzyma miejsce
    const stay = crowd.filter((_, i) => i % 20 === 0)
    const play = (models: readonly Model[]): void => {
      cast.begin()
      for (const m of models) cast.put(m)
      cast.end(1)
    }
    play(crowd)
    expect(cast.held.packs).toBeGreaterThan(5)
    for (let t = 0; t < 60; t++) play(stay)
    expect(cast.held.models).toBe(stay.length)
    expect(cast.held.packs).toBeLessThan(3)
    const marks = packs(scene).flatMap(p => {
      const at = p.geometry.getAttribute('position').array
      return Array.from({length: p.obraz.size}, (_, i) => at[p.obraz.starts[i]! * 3]!)
    })
    expect(marks.toSorted((x, y) => x - y)).toEqual(stay.map(m => m.geometry.getAttribute('position').getX(0)))
    cast.dispose()
  })
})

describe('pamięć wyglądów', SLOW, () => {
  it('nie rośnie bez końca i nie zapomina nikogo, kto stoi na scenie', () => {
    const me = figureOf({...DEFAULT_HUMAN, face: 1})
    let heaviest = 0
    let n = 0
    for (const skin of SKINS.keys())
      for (const hairColor of HAIR_COLORS.keys()) {
        figureOf({...DEFAULT_HUMAN, skin, hairColor, wear: {...CAVE_WEAR, glowa: 'u:czap-pompon'}})
        figureOf({...DEFAULT_HUMAN, skin, hairColor})
        n += 2
        heaviest = Math.max(heaviest, stored().triangles)
      }
    expect(n).toBeGreaterThan(100)
    expect(heaviest).toBeLessThanOrEqual(800_000)
    expect(stored().looks).toBeLessThan(n)
    expect(figureOf({...DEFAULT_HUMAN, face: 1})).toBe(me)
  })
})

describe('chodniki', () => {
  // Kierunki co 45°: 0 = północ, 2 = wschód, 4 = południe, 6 = zachód
  const [N, E, S, W] = [1, 4, 16, 64] as const
  const map = new Map<string, number>([
    ['0,0', E],
    ['1,0', E | W],
    ['2,0', E | W | S],
    ['3,0', W],
    ['2,1', N]
  ])
  const streets = (x: number, y: number): number => map.get(`${x},${y}`) ?? 0

  it('przechodzi przez jezdnię tylko na skrzyżowaniu', () => {
    const walk = (c: Corner): Corner[] => exits(c, streets).filter(n => n.x === c.x && n.y === c.y)
    // Prosta ulica wschód–zachód: z północnej strony na południową nie ma przejścia
    expect(walk({x: 1, y: 0, cx: 1, cy: -1}).some(n => n.cy === 1)).toBe(false)
    expect(walk({x: 2, y: 0, cx: 1, cy: -1}).some(n => n.cy === 1)).toBe(true)
  })

  it('łączy sąsiednie pola w obie strony', () => {
    const all: Corner[] = [...map.keys()].flatMap(k => {
      const [x, y] = k.split(',').map(Number) as [number, number]
      return ([-1, 1] as const).flatMap(cx => ([-1, 1] as const).map((cy): Corner => ({x, y, cx, cy})))
    })
    for (const c of all) {
      const out = exits(c, streets)
      expect(out.length, JSON.stringify(c)).toBeGreaterThan(0)
      for (const n of out)
        expect(
          exits(n, streets).some(b => same(b, c)),
          JSON.stringify([c, n])
        ).toBe(true)
    }
  })

  it('prowadzi przy krawędzi pola, poza jezdnią', () => {
    const [x, y] = pointOf({x: 1, y: 0, cx: 1, cy: -1}, E | W)
    expect(x).toBeCloseTo(1.5 + KERB)
    expect(y).toBeCloseTo(0.5 - KERB)
    expect(KERB).toBeGreaterThan(0.36)
    expect(KERB).toBeLessThan(0.5)
  })
})

describe('miejsca w pociągu', () => {
  it('mieści sześć osób na każdym pojeździe silnikowym i drezynie', () => {
    for (const v of VEHICLE_LIST) {
      if (v.class === 'wagon') continue
      const long = v.look.length * v.look.sections
      for (let n = 0; n < 6; n++) {
        const s = seatOf([{type: v.id}], n)
        expect(s.behind, `${v.id}, osoba ${n}`).toBeGreaterThan(0)
        expect(s.behind, `${v.id}, osoba ${n}`).toBeLessThan(long)
        expect(s.floor, v.id).toBeGreaterThan(0.1)
      }
    }
  })
})

it('każde zwierzę ma nazwę po polsku', () => {
  for (const a of ANIMAL_IDS) expect(ANIMALS[a].name.length).toBeGreaterThan(2)
})
