import {describe, expect, it} from 'vitest'
import type {Shape} from '../src/client/render/kit.ts'
import {bake, RUCH} from '../src/client/render/vehicles/bryla.ts'
import {zastygly} from '../src/client/render/vehicles/ladunki.ts'
import {cabinFor, cabOf} from '../src/client/render/vehicles/cabs.ts'
import {KROJE} from '../src/client/render/vehicles/kroje.ts'
import {sectionSeats} from '../src/shared/zapelnienie.ts'
import {cargoLoad, vehicleLoad, vehicleSections, vehicleWhole} from '../src/client/render/vehicles/index.ts'
import {PROJEKTY} from '../src/client/render/vehicles/towar/index.ts'
import {GOODS, type Goods, type Vehicle} from '../src/shared/catalog/types.ts'
import {VEHICLE_LIST, vehicle} from '../src/shared/catalog/vehicles.ts'
import {WAGONY_NA_TOWAR} from '../src/shared/catalog/wagony-na-towar.ts'
import {miejscePrzegrody, przegrodyNaCzlonie} from '../src/shared/wagony.ts'

const EPS = 0.006
/** Harmonia i lusterka sięgają poza obrys, a wspólny wózek członów wchodzi pod sąsiada */
const JOINT = 0.175
const MIRROR = 0.29
/** Do autobusu nikt niczego nie doczepia, więc zderzak, pałąki i puszki młodej pary mogą wystawać */
const naDrodze = (v: Vehicle): boolean => v.class === 'autobus' || v.class === 'trolejbus' || v.class === 'ciezarowka'
/** Naczepa leży na siodle ciągnika, więc sięga daleko nad niego */
const NACZEPA = 0.58
const naSiodle = (v: Vehicle, i: number): boolean => i === 1 && (v.look.extras?.includes('naczepa') ?? false)
const BUDGET = {full: 6500, lite: 4500, middle: 2800}

function range(s: Shape, axis: 0 | 1 | 2): [number, number] {
  let low = Infinity
  let high = -Infinity
  for (let i = axis; i < s.position.length; i += 3) {
    low = Math.min(low, s.position[i]!)
    high = Math.max(high, s.position[i]!)
  }
  return [low, high]
}
const built = VEHICLE_LIST.map(v => ({v, sections: vehicleSections(v)}))
/** Porównanie liczba po liczbie: 	oEqual na tablicach po kilkadziesiąt tysięcy trwa sekundy */
const same = (a: readonly number[], b: readonly number[]): boolean => a.length === b.length && a.every((n, i) => n === b[i])
const triangles = (s: Shape): number => s.vertices / 3
const kinds = (id: string): Set<number> => new Set(vehicleSections(vehicle(id)).flatMap(s => s.moves.map(m => m.kind)))

// Ponad sto pojazdów budowanych od nowa: na zajętym komputerze domyślne pięć sekund to za mało
const SLOW = {timeout: 40_000}

describe('modele pojazdów', SLOW, () => {
  it('buduje każdy pojazd z tylu członów, ile ma w katalogu', () => {
    for (const {v, sections} of built) {
      expect(sections.length, v.id).toBe(v.look.sections)
      for (const s of sections) expect(triangles(s), v.id).toBeGreaterThan(600)
    }
  })

  it('mieści każdy człon w jego długości, szerokości i wysokości', () => {
    for (const {v, sections} of built) {
      const half = v.look.length / 2
      for (const [i, s] of sections.entries()) {
        const where = `${v.id}, człon ${i}`
        const [x0, x1] = range(s, 0)
        const [z0, z1] = range(s, 2)
        const [y0, y1] = range(s, 1)
        const [tyl, przod] = naDrodze(v) ? [0.1, 0.03] : [0.01, 0.013]
        // Za czołem i za końcem składu nie może nic wystawać, bo tam stoi następny wagon
        expect(x0, `${where}: tył`).toBeGreaterThanOrEqual(-half - (i === sections.length - 1 ? tyl : JOINT))
        expect(x1, `${where}: przód`).toBeLessThanOrEqual(half + (i === 0 ? przod : naSiodle(v, i) ? NACZEPA : JOINT))
        expect(x1 - x0, `${where}: długość`).toBeGreaterThan(v.look.length - 0.06)
        // Autobus na szczudłach stoi okrakiem nad całą jezdnią
        expect(Math.max(-z0, z1), `${where}: szerokość`).toBeLessThanOrEqual(v.look.body === 'szczudla' ? 0.56 : MIRROR)
        expect(y0, `${where}: pod szynami`).toBeGreaterThanOrEqual(-0.01)
        expect(y1, `${where}: wysokość`).toBeGreaterThan(0.2)
        expect(y1, `${where}: wysokość`).toBeLessThan(1)
      }
    }
  })

  it('trzyma budżet trójkątów, a z daleka rysuje najwyżej dwie trzecie', () => {
    let full = 0
    let lite = 0
    const over: string[] = []
    for (const {v, sections} of built)
      for (const [i, s] of sections.entries()) {
        const b = bake(s)
        const n = triangles(s)
        const far = b.lite.drawRange.count / 3
        full += n
        lite += far
        if (n > BUDGET.full || far > BUDGET.lite) over.push(`${v.id}/${i}: ${n}/${far}`)
      }
    expect(over).toEqual([])
    // Średnia liczy się bardziej niż rekord: parowóz jest jeden w składzie, a wagonów dziesięć
    expect(full / built.reduce((n, b) => n + b.sections.length, 0)).toBeLessThan(BUDGET.middle)
    expect(lite / full).toBeLessThan(0.67)
  })

  it('nie zostawia dziur w liczbach ani pustych normalnych', () => {
    for (const {v, sections} of built) {
      for (const s of sections) {
        for (const list of [s.position, s.normal, s.color, s.fx]) expect(list.every(Number.isFinite), v.id).toBe(true)
        expect(s.normal.length, v.id).toBe(s.position.length)
        expect(s.color.length, v.id).toBe(s.position.length)
        expect(s.fx.length, v.id).toBe(s.vertices * 4)
        let empty = 0
        for (let i = 0; i < s.normal.length; i += 9) if (Math.hypot(s.normal[i]!, s.normal[i + 1]!, s.normal[i + 2]!) < 0.5) empty++
        expect(empty, `${v.id}: trójkąty bez pola`).toBe(0)
      }
    }
  })

  it('ma osobny krój tylko dla lokomotyw z pudłem, które są w sprzedaży', () => {
    for (const id of Object.keys(KROJE)) expect(vehicle(id).look.body, id).toBe('skrzynia')
  })

  it('daje ten sam kształt dla tych samych danych', () => {
    for (const {v, sections} of built) {
      const again = vehicleSections(v)
      for (const [i, s] of sections.entries()) {
        expect(same(again[i]!.position, s.position), v.id).toBe(true)
        expect(same(again[i]!.color, s.color), v.id).toBe(true)
      }
    }
  })

  it('maluje pojazd na kolory gracza, a kształtu nie rusza', () => {
    const paint = {body: '#123456', accent: '#fedcba'}
    for (const {v, sections} of built) {
      const painted = vehicleSections(v, paint)
      for (const [i, s] of sections.entries()) {
        expect(painted[i]!.position.length, v.id).toBe(s.position.length)
        expect(painted[i]!.color, `${v.id}, człon ${i}`).not.toEqual(s.color)
      }
    }
  })

  it('zapala okna albo lampy w każdym pojeździe, który wozi ludzi', () => {
    for (const {v, sections} of built) {
      if (v.class === 'towarowy' || v.traction === 'reczny') continue
      for (const [i, s] of sections.entries())
        expect(s.fx.some((n, k) => k % 4 === 0 && n > 0) || s.moves.some(m => m.kind === RUCH.biala), `${v.id}, człon ${i}`).toBe(true)
    }
  })

  it('stawia odbierak najwyżej na dwóch członach, dokładnie na wysokości drutu', () => {
    for (const {v, sections} of built) {
      if (!v.look.extras?.includes('pantograf')) continue
      const raised = sections.filter(s => s.marks.some(m => m.kind === 'drut'))
      expect(raised.length, v.id).toBeGreaterThanOrEqual(1)
      expect(raised.length, v.id).toBeLessThanOrEqual(2)
      for (const m of raised.flatMap(s => s.marks.filter(o => o.kind === 'drut'))) expect(m.at[1], v.id).toBeCloseTo(0.9, 1)
    }
  })
})

describe('ruch', () => {
  it('toczy koła każdego pojazdu poza tramwajem na linie', () => {
    for (const {v, sections} of built) {
      if (v.look.body === 'tramwaj-linowy') continue
      const wheels = sections.flatMap(s => s.moves.filter(m => m.kind === RUCH.kolo))
      expect(wheels.length, v.id).toBeGreaterThan(0)
      // Promień koła to dzielnik w shaderze, więc zero zrobiłoby z pociągu nieskończoność
      for (const w of wheels) expect(w.b, v.id).toBeGreaterThan(0.01)
    }
  })

  it('porusza wiązarami i korbowodami parowozów', () => {
    for (const {v} of built) if (v.look.body === 'parowoz') expect(kinds(v.id).has(RUCH.drag), v.id).toBe(true)
  })

  it('sadza maszynistę za sterami każdej lokomotywy', () => {
    for (const {v, sections} of built) {
      const seats = sections.flatMap(s => s.moves.filter(m => m.kind === RUCH.pasazer).map(m => m.c as number))
      if (v.class === 'lokomotywa') expect(seats, v.id).toContain(2)
      for (const c of seats) expect(c, v.id).toBe(2)
    }
  })

  it('każdy pojazd ma tyle miejsc na głowy, ile sprzedaje biletów, i nikt nie siedzi w dachu ani pod kołami', () => {
    for (const {v, sections} of built) {
      const room = sectionSeats([{type: v.id}])
      sections.forEach((s, i) => {
        expect(s.seats.length, `${v.id} ${i}`).toBe(room[i])
        const top = Math.max(...s.position.filter((_, k) => k % 3 === 1))
        for (const {right, left, pose} of s.seats) {
          expect(right.y + right.r * 2.5, v.id).toBeLessThan(top + 0.02)
          // Parter piętrusa jest tuż nad asfaltem
          expect(right.y, v.id).toBeGreaterThan(naDrodze(v) ? 0.07 : 0.12)
          expect(Math.abs(right.x), v.id).toBeLessThanOrEqual(v.look.length / 2)
          expect(right.r, v.id).toBeGreaterThanOrEqual(0.028)
          // W oknie widać go z obu stron, a na wierzchu zewsząd
          expect(left === undefined, v.id).toBe(pose !== undefined)
        }
      })
    }
  })

  it('prowadzi po łuku wózki, a nie pudło', () => {
    for (const id of ['en57', 'wagon-154a', 'eu07', 'lodz-805na']) expect(kinds(id).has(RUCH.wozek), id).toBe(true)
  })

  it('zapala lampki na świątecznym, a widmo świeci całe', () => {
    expect(kinds('swiateczny').has(RUCH.lampka)).toBe(true)
    expect(kinds('widmo').has(RUCH.duch)).toBe(true)
    const [ghost] = vehicleSections(vehicle('widmo'))
    expect(ghost!.fx.every((n, k) => k % 4 !== 0 || n > 0)).toBe(true)
  })
})

describe('zdjęcie do sklepu', SLOW, () => {
  it('składa cały pojazd w linii, środkiem w zerze', () => {
    for (const {v} of built) {
      const whole = vehicleWhole(v)
      const [x0, x1] = range(whole, 0)
      expect(Math.abs(x0 + x1), v.id).toBeLessThan(naDrodze(v) ? 0.075 : 0.06)
      expect(x1 - x0, v.id).toBeLessThanOrEqual(v.look.length * v.look.sections + (naDrodze(v) ? 0.13 : 0.03))
    }
  })

  it('pokazuje otwarte oczy, a nie powieki na nich', () => {
    const [s] = vehicleSections(vehicle('en57'))
    const count = (kind: number): number => s!.moves.filter(m => m.kind === kind).reduce((n, m) => n + m.to - m.from, 0)
    expect(count(RUCH.oko)).toBeGreaterThan(0)
    expect(count(RUCH.powieka)).toBeGreaterThan(0)
    const all = vehicleSections(vehicle('en57')).reduce((n, o) => n + o.vertices, 0)
    // Do obrazka dosiadają się ludzie, a z pary oko i powieka zostaje jedno
    const people = vehicleWhole(vehicle('en57')).fx.filter((n, k) => k % 4 === 0 && n === 140).length
    expect(people).toBeGreaterThan(1000)
    expect(vehicleWhole(vehicle('en57')).vertices - people).toBeLessThan(all)
  })
})

describe('kabiny', SLOW, () => {
  it('sadza oczy maszynisty w każdym pojeździe, który jedzie sam, wewnątrz pierwszego członu', () => {
    for (const {v} of built) {
      if (!v.traction) continue
      const {eye, kind} = cabOf(v)
      // Na drezynie ręcznej patrzy się zza własnej głowy, bo inaczej dłonie na drążku wypadłyby pod kadrem
      expect(Math.abs(eye[0]), v.id).toBeLessThan(v.look.length / 2 + (v.id === 'drezyna' ? 0.3 : 0))
      // Kierowca autobusu siedzi niżej niż maszynista
      expect(eye[1], v.id).toBeGreaterThan(naDrodze(v) ? 0.22 : 0.3)
      expect(eye[1], v.id).toBeLessThan(0.75)
      const room = cabinFor(v, eye, kind)
      if (kind === 'otwarty') expect(room, v.id).toBeNull()
      else
        expect(
          room!.moves.map(m => m.kind),
          v.id
        ).toEqual(expect.arrayContaining(['predkosc', 'choinka', ...(naDrodze(v) ? ['kierownica'] : ['nastawnik', 'hamulec'])]))
    }
  })
})

describe('wagony na jeden towar', () => {
  it('każdy ma własny projekt i żaden nie wygląda jak inny', () => {
    const ksztalty = new Map<string, string>()
    for (const v of WAGONY_NA_TOWAR) {
      expect(PROJEKTY[v.id], `${v.id}: nie ma modelu w render/vehicles/towar`).toBeDefined()
      const {vertices, position} = built.find(b => b.v.id === v.id)!.sections[0]!
      const odcisk = `${vertices}:${position.reduce((a, n) => a + Math.abs(n), 0).toFixed(3)}`
      expect(ksztalty.get(odcisk), v.id).toBeUndefined()
      ksztalty.set(odcisk, v.id)
    }
    // I odwrotnie: projekt bez wagonu to literówka w numerze
    expect(Object.keys(PROJEKTY).filter(id => !WAGONY_NA_TOWAR.some(v => v.id === id))).toEqual([])
  })
})

describe('ładunek', SLOW, () => {
  /** Człony, które coś wiozą: sam ciągnik nie wozi nic */
  const freight = VEHICLE_LIST.filter(v => v.class === 'towarowy' || v.class === 'ciezarowka').flatMap(v =>
    Array.from({length: v.look.sections}, (_, i) => ({v, i})).filter(({i}) => !(i === 0 && (v.look.extras?.includes('naczepa') ?? false)))
  )
  const goods = Object.keys(GOODS) as Goods[]
  /** Wagon na jeden towar innego nigdy nie zobaczy */
  const wozi = (v: Vehicle, lista: readonly Goods[] = goods): readonly Goods[] => (v.wozi ? [v.wozi] : lista)

  it('pustego wagonu nie widać, a pełny mieści się w obrysie', () => {
    for (const {v, i} of freight) {
      expect(cargoLoad(v, v.wozi ?? 'wegiel', 0, i).vertices, v.id).toBe(0)
      for (const g of wozi(v)) {
        const load = cargoLoad(v, g, 1, i)
        const where = `${v.id}/${i}: ${g}`
        expect(load.vertices, where).toBeGreaterThan(0)
        expect(load.position.every(Number.isFinite), where).toBe(true)
        expect(range(load, 0)[1], where).toBeLessThanOrEqual(v.look.length / 2 + (naSiodle(v, i) ? NACZEPA : EPS))
        expect(range(load, 0)[0], where).toBeGreaterThanOrEqual(-v.look.length / 2 - EPS)
        expect(range(load, 2)[1], where).toBeLessThanOrEqual(MIRROR)
        expect(range(load, 1)[0], where).toBeGreaterThan(0.05)
        expect(triangles(load), where).toBeLessThanOrEqual(v.przegrody ? 1600 : 1200)
      }
    }
  })

  it('rośnie razem z zapełnieniem', () => {
    for (const id of ['towarowy-eaos', 'towarowy-falns', 'towarowy-es']) {
      const top = (fill: number): number => range(cargoLoad(vehicle(id), 'wegiel', fill), 1)[1]
      expect(top(0.25), id).toBeLessThan(top(0.75))
      expect(top(0.75), id).toBeLessThan(top(1))
    }
  })

  it('widać go od pierwszej sztuki i przybywa go co kilka procent, a nie skokami', () => {
    const wygladow = (id: string, g: Goods): number => {
      const v = vehicle(id)
      const widok = (fill: number): string => {
        const s = cargoLoad(v, g, fill)
        return `${s.vertices}:${range(s, 1)[1].toFixed(4)}`
      }
      expect(cargoLoad(v, g, 0.01).vertices, `${id} ${g}`).toBeGreaterThan(0)
      return new Set(Array.from({length: 20}, (_, k) => widok((k + 1) / 20))).size
    }
    for (const id of ['towarowy-eaos', 'towarowy-falns', 'kamaz', 'towarowy-gags', 'star-cysterna'])
      expect(wygladow(id, 'wegiel'), id).toBe(20)
    // Skrzynki przybywają sztukami, a w grze przegrody zapełniają się jedna po drugiej
    expect(wygladow('towarowy-eaos', 'cegly') * vehicle('towarowy-eaos').przegrody!).toBeGreaterThan(8)
  })

  it('jedna siatka starcza na każde zapełnienie', () => {
    // Ruch bez wpisu w spisie zostałby cały nawet w pustym wagonie
    for (const {v, i} of freight)
      for (const g of wozi(v, ['wegiel', 'drewno', 'cegly']))
        for (const k of przegrodyNaCzlonie(v, i)) {
          const s = vehicleLoad(v, g, i, k)
          const objete = new Set<number>()
          for (const m of s.moves) for (let n = m.from; n < m.to; n++) objete.add(n)
          expect(objete.size, `${v.id}/${i} ${g}`).toBe(s.vertices)
          expect(bake(s).ladunek, `${v.id}/${i} ${g}`).toBe(true)
        }
  })

  it('w wagonie mieszanym każda przegroda ma swoje miejsce: towary nie wchodzą jeden w drugi', () => {
    for (const {v, i} of freight) {
      if (!v.przegrody) continue
      const miejsca = przegrodyNaCzlonie(v, i).map(k => {
        const {position, vertices} = zastygly(vehicleLoad(v, 'cegly', i, k), 1)
        // Wskaźniki w krytym wagonie są po obu burtach na krzyż, więc o miejscu mówi dopiero długość razem z burtą
        const suma = [0, 0, 0]
        for (let n = 0; n < position.length; n += 3) {
          suma[0]! += position[n]!
          suma[1]! += position[n + 1]!
          suma[2]! += position[n]! * Math.sign(position[n + 2]!)
        }
        return suma.map(s => (s / vertices).toFixed(2)).join()
      })
      expect(new Set(miejsca).size, `${v.id}/${i}: ${miejsca.join(' ')}`).toBe(miejsca.length)
    }
    // Wszystkie przegrody razem są gdzieś na wagonie, żadna nie ginie
    for (const v of VEHICLE_LIST) {
      if (!v.przegrody) continue
      const wszystkie = Array.from({length: v.look.sections}, (_, i) => przegrodyNaCzlonie(v, i)).flat()
      expect(
        wszystkie.toSorted((a, b) => a - b),
        v.id
      ).toEqual(Array.from({length: v.przegrody}, (_, k) => k))
      expect(miejscePrzegrody(v, 0), v.id).toBeGreaterThan(0)
    }
  })

  it('osobowym nic nie dokłada', () => {
    expect(cargoLoad(vehicle('en57'), 'wegiel', 1).vertices).toBe(0)
  })
})
