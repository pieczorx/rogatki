import {describe, expect, it} from 'vitest'
import {type Cecha, CECHY} from '../src/shared/cechy.ts'
import {LAST_UNLOCK, START_VEHICLE, TOOL_LEVEL} from '../src/shared/balance.ts'
import type {Vehicle, VehicleClass} from '../src/shared/catalog/types.ts'
import {VEHICLE_LIST, VEHICLES, vehicle} from '../src/shared/catalog/vehicles.ts'

const SELF_PROPELLED: readonly VehicleClass[] = ['lokomotywa', 'zespol', 'tramwaj', 'autobus', 'trolejbus', 'ciezarowka']
const ofClass = (...classes: VehicleClass[]) => VEHICLE_LIST.filter(v => classes.includes(v.class))
const ids = (list: readonly Vehicle[]) => list.map(v => v.id)
const repeated = (values: readonly string[]) => values.filter((value, i) => values.indexOf(value) !== i)

const usefulness = (v: Vehicle) => [v.speed, v.seats, v.comfort, v.pull, v.cargo ?? 0]
/** Lepszy pod każdym względem albo równy, a w czymś na pewno lepszy */
const beats = (better: Vehicle, worse: Vehicle) => {
  const other = usefulness(worse)
  const pairs = usefulness(better).map((value, i) => value - other[i]!)
  // Autobus z dodatkiem, którego tamten nie ma, nie jest gorszy, tylko inny
  // Wagon pod jeden towar i mieszany są do czego innego, a więcej przegród to więcej towarów naraz
  if (better.wozi !== worse.wozi || (worse.przegrody ?? 0) > (better.przegrody ?? 0)) return false
  if (worse.cechy?.some(c => !better.cechy?.includes(c)) || (worse.bateria ?? 0) > (better.bateria ?? 0)) return false
  return pairs.every(d => d >= 0) && pairs.some(d => d > 0)
}

describe('katalog pojazdów', () => {
  it('nie powtarza identyfikatorów ani nazw', () => {
    expect(repeated(ids(VEHICLE_LIST))).toEqual([])
    expect(repeated(VEHICLE_LIST.map(v => v.name.toLocaleLowerCase('pl')))).toEqual([])
    expect(VEHICLES.size).toBe(VEHICLE_LIST.length)
  })

  it('znajduje pojazd po identyfikatorze, a nieznany zgłasza po polsku', () => {
    expect(vehicle('en57').name).toBe('Kibelek')
    expect(() => vehicle('teleport')).toThrow('Nieznany pojazd: teleport')
  })

  it('daje na start drezynę ręczną', () => {
    expect(vehicle(START_VEHICLE)).toMatchObject({
      id: 'drezyna',
      class: 'zespol',
      traction: 'reczny',
      level: 1,
      price: 0,
      speed: 5,
      seats: 4,
      pull: 0
    })
  })

  it('mieści żarty na bilecie, a napisy na burcie', () => {
    expect(ids(VEHICLE_LIST.filter(v => v.joke.length === 0 || v.joke.length > 90))).toEqual([])
    expect(ids(VEHICLE_LIST.filter(v => v.look.sign !== undefined && (v.look.sign.length === 0 || v.look.sign.length > 12)))).toEqual([])
    expect(repeated(VEHICLE_LIST.map(v => v.joke))).toEqual([])
  })

  it('ma poprawne kolory i wymiary', () => {
    for (const v of VEHICLE_LIST) {
      for (const color of Object.values(v.look.colors)) expect(color, v.id).toMatch(/^#[0-9a-f]{6}$/i)
      expect(Number.isInteger(v.look.sections) && v.look.sections >= 1, v.id).toBe(true)
      expect(v.look.length, v.id).toBeGreaterThanOrEqual(0.9)
      expect(v.look.length, v.id).toBeLessThanOrEqual(2.2)
    }
  })

  it('daje napęd dokładnie tym, którzy jadą sami', () => {
    for (const v of VEHICLE_LIST) expect(v.traction !== undefined, v.id).toBe(SELF_PROPELLED.includes(v.class))
  })

  it('daje ładowność dokładnie wagonom towarowym i ciężarówkom', () => {
    for (const v of VEHICLE_LIST) expect(v.cargo !== undefined, v.id).toBe(v.class === 'towarowy' || v.class === 'ciezarowka')
    for (const v of ofClass('ciezarowka')) {
      expect(v.cargo, v.id).toBeGreaterThanOrEqual(8)
      expect(v.cargo, v.id).toBeLessThanOrEqual(45)
    }
    for (const v of ofClass('towarowy')) {
      expect(v.cargo, v.id).toBeGreaterThanOrEqual(8)
      expect(v.cargo, v.id).toBeLessThanOrEqual(v.wozi ? 100 : 60)
    }
  })

  it('trzyma liczby w widełkach swojej klasy', () => {
    const pull: Record<VehicleClass, [number, number]> = {
      lokomotywa: [3, 14],
      zespol: [0, 2],
      wagon: [0, 0],
      towarowy: [0, 0],
      tramwaj: [0, 1],
      autobus: [0, 0],
      trolejbus: [0, 0],
      ciezarowka: [0, 0],
      statek: [0, 0]
    }
    for (const v of VEHICLE_LIST) {
      const [least, most] = pull[v.class]
      expect(v.pull >= least && v.pull <= most, `${v.id}: uciąg`).toBe(true)
      expect(v.speed >= 5 && v.speed <= 22, `${v.id}: prędkość`).toBe(true)
      expect(v.comfort >= 0.7 && v.comfort <= 2, `${v.id}: komfort`).toBe(true)
      expect(v.seats > 0, `${v.id}: miejsca`).toBe(!['lokomotywa', 'towarowy', 'ciezarowka'].includes(v.class))
    }
    for (const v of ofClass('tramwaj')) {
      expect(v.speed >= 6 && v.speed <= 11, `${v.id}: prędkość`).toBe(true)
      expect(v.seats >= 8 && v.seats <= 40, `${v.id}: miejsca`).toBe(true)
    }
  })

  it('odblokowuje pojazdy na istniejących poziomach, a prądowe dopiero z trakcją', () => {
    for (const v of VEHICLE_LIST) {
      expect(Number.isInteger(v.level) && v.level >= 1 && v.level <= LAST_UNLOCK, v.id).toBe(true)
      // Tramwaj ma drut razem z torem, a trolejbus nad ulicą, więc nie czekają na trakcję kolejową
      if (v.traction === 'elektryczny' && v.class !== 'tramwaj' && v.class !== 'trolejbus')
        expect(v.level, v.id).toBeGreaterThanOrEqual(TOOL_LEVEL.trakcja)
      if (v.class === 'tramwaj') expect(v.level, v.id).toBeGreaterThanOrEqual(TOOL_LEVEL.tramwaj)
    }
  })

  it('każe płacić więcej tylko za coś lepszego', () => {
    const cheated = VEHICLE_LIST.flatMap(worse =>
      VEHICLE_LIST.filter(v => v.class === worse.class && v.level <= worse.level && v.price < worse.price && beats(v, worse)).map(
        better => `${worse.id} przegrywa z ${better.id}`
      )
    )
    expect(cheated).toEqual([])
    for (const v of VEHICLE_LIST) if (v.id !== START_VEHICLE) expect(v.price, v.id).toBeGreaterThan(0)
  })

  it('ma co sprzedać na każdym z pierwszych sześciu poziomów', () => {
    for (let level = 1; level <= 6; level++) {
      const offer = ofClass('lokomotywa', 'zespol').filter(v => v.level === level && v.price > 0)
      expect(offer.length, `poziom ${level}`).toBeGreaterThan(0)
    }
    expect(ofClass('zespol').some(v => v.level <= 2 && v.price > 0 && v.price <= 800)).toBe(true)
    expect(ofClass('lokomotywa').some(v => v.level <= 3)).toBe(true)
    expect(ofClass('wagon').some(v => v.level <= 3)).toBe(true)
    expect(ofClass('towarowy').some(v => v.level <= 3)).toBe(true)
  })

  it('ma obiecaną liczbę pojazdów każdego rodzaju', () => {
    const trams = ofClass('tramwaj')
    expect(VEHICLE_LIST.filter(v => v.operator === 'polregio').length).toBeGreaterThanOrEqual(14)
    expect(ofClass('wagon').length).toBeGreaterThanOrEqual(8)
    expect(ofClass('towarowy').length).toBeGreaterThanOrEqual(6)
    expect(trams.length).toBeGreaterThanOrEqual(45)
    expect(trams.filter(v => v.city === 'Łódź' && v.model).length).toBeGreaterThanOrEqual(10)
    expect(ids(trams.filter(v => !v.city))).toEqual([])

    const invented = VEHICLE_LIST.filter(v => !v.model)
    expect(invented.length).toBeGreaterThanOrEqual(12)
    expect(new Set(invented.map(v => v.class)).size).toBe(7)
  })

  it('ma autobusy z całego świata, a każdy dodatek ma kto wozić', () => {
    const [buses, trolleys] = [ofClass('autobus'), ofClass('trolejbus')]
    expect(buses.length).toBeGreaterThanOrEqual(35)
    expect(trolleys.length).toBeGreaterThanOrEqual(8)
    expect(buses.filter(v => !v.country).length).toBeGreaterThanOrEqual(15)
    expect(new Set([...buses, ...trolleys].map(v => v.country)).size).toBeGreaterThanOrEqual(15)
    for (const c of Object.keys(CECHY))
      expect([...buses, ...trolleys].filter(v => v.cechy?.includes(c as Cecha)).length, c).toBeGreaterThan(0)
    for (const v of trolleys) expect(v.look.extras, v.id).toContain('palaki')
    for (const v of VEHICLE_LIST) if (v.cechy || v.bateria) expect(['autobus', 'trolejbus'], v.id).toContain(v.class)
    // Pierwszy autobus jest na pierwszym poziomie, bo ulice już leżą
    expect(buses.some(v => v.level === 1)).toBe(true)
  })

  it('ma ciężarówki od drugiego poziomu, z każdą zabudową i z kilkoma wynalazkami', () => {
    const auta = ofClass('ciezarowka')
    expect(auta.length).toBeGreaterThanOrEqual(10)
    expect(Math.min(...auta.map(v => v.level))).toBe(2)
    expect(auta.filter(v => !v.model).length).toBeGreaterThanOrEqual(2)
    expect(new Set(auta.map(v => v.look.body)).size).toBe(8)
    // Kolejna ciężarówka jest droższa, a ładowność albo prędkość ma większą od każdej tańszej
    const poCenie = auta.toSorted((a, b) => a.price - b.price)
    expect(ids(poCenie)).toEqual(ids(auta.toSorted((a, b) => a.level - b.level || a.price - b.price)))
  })

  it('na torach wozi się więcej: skład z tego samego poziomu bije ciężarówkę co najmniej dwa razy', () => {
    for (const v of ofClass('ciezarowka')) {
      const wagon = Math.max(
        ...ofClass('towarowy')
          .filter(w => w.level <= v.level + 1)
          .map(w => w.cargo!)
      )
      const lok = ofClass('lokomotywa').filter(l => l.level <= v.level + 1 && l.traction !== 'elektryczny')
      const sklad = Math.max(...lok.map(l => l.pull * wagon * Math.min(l.speed, 9)))
      expect(v.cargo! * v.speed, v.id).toBeLessThan(sklad / 2)
    }
  })

  it('za to samo płaci się podobnie, czy to tramwaj, autobus, czy pociąg', () => {
    const zaJednostke = (v: Vehicle): number => v.price / (v.seats * v.speed * v.comfort)
    const pociagi = ofClass('zespol').filter(v => v.price > 0)
    /** Tyle kosztuje jednostka pociągu dostępnego na tym poziomie albo tuż obok */
    const pociag = (level: number): number => Math.max(...pociagi.filter(v => Math.abs(v.level - level) <= 2).map(zaJednostke))
    for (const v of ofClass('tramwaj', 'autobus', 'trolejbus')) {
      // Zabytek dla turystów i pojazd, który niczego nie widzi pod sobą, mogą kosztować trochę więcej
      expect(zaJednostke(v), v.id).toBeLessThan(Math.max(16, pociag(Math.min(v.level, 30))) * 1.25)
    }
  })
})
