import {beforeEach, describe, expect, it} from 'vitest'
import {type Chwila, Odliczanie, odwolanie, WYBOR_MS, wsiadanie} from '../src/client/wsiadanie.ts'
import {world} from '../src/client/world.ts'
import type {StationInfo, TrainInfo} from '../src/shared/protocol.ts'
import {CZEKA_MS, ODLICZANIE_MS} from '../src/shared/wsiadanie.ts'

// Samo wsiadanie nie może wciągnąć nikogo, kto przechodzi, buduje albo właśnie powiedział „zostaję”

const S = {id: 7, layer: 'rail', type: 'rail-1', x: 0, y: 0, axis: 2, side: 0, level: 1} as unknown as StationInfo
const pociag = (id: number, patch: Partial<TrainInfo> = {}): TrainInfo =>
  ({
    id,
    layer: 'rail',
    status: 'stacja',
    seats: 40,
    stops: [7],
    driver: {kind: 'maszynista', name: 'Zdzisław'},
    ...patch
  }) as unknown as TrainInfo

let o: Odliczanie
let now: number
let obok: number | null
const klatka = (patch: Partial<Chwila> = {}): ReturnType<Odliczanie['krok']> =>
  o.krok({now, peron: S, x: 0.5, y: 0, idzie: false, zajety: false, przy: () => obok, ...patch})
/** Przyszedł na peron i stoi od podanego czasu */
function przyszedl(ms = CZEKA_MS): void {
  klatka({idzie: true})
  now += ms
}

beforeEach(() => {
  o = new Odliczanie()
  now = 1_000_000
  obok = 1
  wsiadanie.teraz = null
  world.trains.clear()
  world.trains.set(1, pociag(1))
})

describe('samo wsiadanie z peronu', () => {
  it('kto stoi i czeka, ten po odliczaniu jedzie', () => {
    przyszedl()
    expect(klatka()).toMatchObject({co: 'trzymaj', pojazd: {id: 1}})
    expect(wsiadanie.teraz?.do).toBe(now + ODLICZANIE_MS)
    now += ODLICZANIE_MS - 1
    expect(klatka()).toBeNull()
    now += 1
    expect(klatka()).toMatchObject({co: 'wsiadaj', pojazd: {id: 1}})
    expect(wsiadanie.teraz).toBeNull()
    // Polecenie jeszcze leci do serwera, a gra nie zaczyna od nowa
    now += 5000
    expect(klatka()).toBeNull()
  })

  it('gdy stoją dwa pojazdy, widać oba i można pokazać ten drugi', () => {
    world.trains.set(2, pociag(2, {linia: '12'}))
    world.trains.set(3, pociag(3, {status: 'jazda'} as Partial<TrainInfo>))
    const obaj = {obok: () => [1, 2, 3]}
    przyszedl()
    expect(klatka(obaj)).toMatchObject({co: 'trzymaj', pojazd: {id: 1}})
    expect(wsiadanie.teraz?.inne.map(p => p.id)).toEqual([2])
    // Na przeczytanie dwóch numerów jest więcej czasu niż na jeden
    expect(wsiadanie.teraz?.do).toBe(now + ODLICZANIE_MS + WYBOR_MS)
    expect(o.wybierz(3, now)).toBeNull()
    expect(o.wybierz(2, now)?.id).toBe(2)
    now += ODLICZANIE_MS - 1
    expect(klatka(obaj)).toBeNull()
    now += 1
    expect(klatka(obaj)).toMatchObject({co: 'wsiadaj', pojazd: {id: 2}})
  })

  it('przechodzący, zajęty i stojący poza peronem nie jadą nigdzie', () => {
    przyszedl(CZEKA_MS - 100)
    expect(klatka()).toBeNull()
    for (const patch of [{idzie: true}, {zajety: true}, {peron: null}, {peron: {...S, type: 'rail-ladownia'}}] as Partial<Chwila>[]) {
      now += 60_000
      expect(klatka(patch)).toBeNull()
      expect(wsiadanie.teraz).toBeNull()
    }
  })

  it('kto wszedł do gry na peronie i nie zrobił kroku, tego nic nie wywiezie', () => {
    now += 60_000
    expect(klatka()).toBeNull()
    // Tak samo ktoś, kto odszedł od komputera
    przyszedl(5 * 60_000)
    expect(klatka()).toBeNull()
  })

  it('ruch odwołuje jeden pojazd, a „zostaję” cały pobyt na peronie', () => {
    przyszedl()
    klatka()
    expect(klatka({idzie: true})).toBeNull()
    now += 20_000
    expect(klatka()).toBeNull()
    // Następny pociąg to już nowe pytanie
    world.trains.set(2, pociag(2))
    obok = 2
    expect(klatka()).toMatchObject({co: 'trzymaj', pojazd: {id: 2}})
    o.odwolaj('peron', S)
    world.trains.set(3, pociag(3))
    obok = 3
    przyszedl()
    expect(klatka()).toBeNull()
    klatka({peron: null})
    przyszedl()
    expect(klatka()).toMatchObject({co: 'trzymaj', pojazd: {id: 3}})
  })

  it('ten sam pociąg wraca do rozmowy dopiero, gdy raz odjedzie', () => {
    przyszedl()
    klatka()
    klatka({idzie: true})
    world.trains.set(1, pociag(1, {status: 'jazda'}))
    klatka()
    // Opis pociągu, który mrugnął, to nie odjazd: tak wygląda chwila po wysiadce
    world.trains.set(1, pociag(1))
    now += CZEKA_MS
    expect(klatka()).toBeNull()
    world.trains.set(1, pociag(1, {status: 'jazda'}))
    klatka()
    now += 3000
    klatka()
    world.trains.set(1, pociag(1))
    now += CZEKA_MS
    expect(klatka()).toMatchObject({co: 'trzymaj'})
  })

  it('nikt nie wsiada sam do towarowego, do porzuconego ani do jadącego', () => {
    for (const patch of [{seats: 0}, {driver: null}, {status: 'jazda'}, {layer: 'tram'}] as Partial<TrainInfo>[]) {
      world.trains.set(1, pociag(1, patch))
      przyszedl()
      expect(klatka(), JSON.stringify(patch)).toBeNull()
    }
  })

  it('pociąg, który odjechał w trakcie, kończy odliczanie', () => {
    przyszedl()
    klatka()
    obok = null
    expect(klatka()).toBeNull()
    expect(wsiadanie.teraz).toBeNull()
    expect(odwolanie.odwolaj()).toBe(false)
  })
})
