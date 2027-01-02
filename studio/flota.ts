/**
 * Kilkadziesiąt albo kilkaset udawanych pojazdów do panelu „Moje pojazdy”: ?panel=pociagi&flota=60
 * Za każdym pytaniem coś się w nich zmienia, tak jak w grze: ktoś rusza, ktoś staje, ktoś zarabia.
 */
import {statekType} from '../src/shared/catalog/statki.ts'
import {jakoPojazd} from '../src/shared/catalog/vehicles.ts'
import {msg} from '../src/shared/i18n/tlumacz.ts'
import type {Action, ActionResult, AutoInfo, TrainStatus, TrainSummary} from '../src/shared/protocol.ts'
import type {Layer} from '../src/shared/rail.ts'

type Wzor = [name: string, type: string, layer: Layer, reszta?: Partial<TrainSummary>]

const WZORY: readonly Wzor[] = [
  ['Tygrys Bengalski z Koluszek przez Skierniewice', 'en57al', 'rail', {seats: 180, linia: 'R1'}],
  ['Elf', 'en96', 'rail', {seats: 120}],
  ['Węglarz', 'et22', 'rail', {cargo: {amount: 41, room: 96, towary: ['wegiel', 'drewno']}}],
  ['Pięć Enek', 'lodz-5n', 'tram', {seats: 60, linia: '12'}],
  ['Dart', 'ed161', 'rail', {seats: 354, linia: 'IC'}],
  ['Ogórek', 'ogorek', 'bus', {seats: 45, linia: '86'}],
  ['Żuk po bułki', 'zuk-a11', 'bus', {cargo: {amount: 3, room: 8, towary: ['drewno']}}],
  ['Solaris', 'solaris-18', 'bus', {seats: 150, linia: '125'}],
  ['Swing', 'warszawa-swing', 'tram', {seats: 210, linia: '4'}],
  ['Drezyna Ręczna', 'drezyna', 'rail', {seats: 2}],
  ['Trolejbus', 'trollino-12', 'bus', {seats: 86, linia: 'T1'}],
  ['Tir z klocami', 'tir', 'bus', {cargo: {amount: 24, room: 24, towary: ['drewno']}}],
  ['Prom Bielik', 'statek:prom', 'woda', {seats: 40, kolor: '#2f78b0', statek: 0}]
]

/** Statki, które nigdy nie miały kapitana: serwer dokłada je tylko tej liście */
const LUZEM: readonly Wzor[] = [
  ['Wodolot „Kometka”', 'wodolot', 'woda', {status: 'stacja', kolor: '#f4f1e8'}],
  ['Tratwa Ratunkowa', 'tratwa', 'woda', {status: 'postoj'}],
  ['Leżący Kamień', 'mazurski', 'woda', {status: 'postoj', wrak: true}],
  ['Flisak w Podróży', 'flisak', 'woda', {status: 'postoj', laweta: Date.now() + 130_000}]
]

const MIN = 60_000
/** Blisko, na końcu świata, na kablu i w cudzych rękach */
const auta = (x: number, y: number): AutoInfo[] =>
  (
    [
      ['multipla', '#3f8f5f', 'ZG RZYT 22', 691, -294, 0.55],
      ['maluch', '#e2543c', 'ZG RZYT 71', x + 30, y + 12, 0.08],
      ['cyberklocek', '#b9c0c8', 'SZ ROT 74', x - 64, y - 90, 0.94],
      ['mini', '#2f78b7', 'EL EGANT 11', x - 9, y + 3, 0.29]
    ] as const
  ).map(([type, color, plate, ax, ay, fuel], i) => ({
    id: 950_000 + i,
    type,
    color,
    plate,
    owner: 1,
    ownerName: 'Ja',
    x: ax,
    y: ay,
    angle: 0,
    driver: i === 3 ? {kind: 'gracz', id: 999} : null,
    fuel
  }))
const stan = (t: TrainSummary, status: TrainStatus, reszta: Partial<TrainSummary> = {}): void => void Object.assign(t, {status}, reszta)
const tu = (t: TrainSummary): {x: number; y: number} => ({x: Math.floor(t.x), y: Math.floor(t.y)})

export function udawanaFlota(ile: number, stops: readonly number[], x: number, y: number, prom: string) {
  const start = Date.now()
  const lista = Array.from({length: ile}, (_, i): TrainSummary => {
    const [name, type, layer, reszta] = WZORY[i % WZORY.length]!
    const id = 1000 + i * 7
    return {
      id,
      name: i < WZORY.length ? name : `${name} ${Math.floor(i / WZORY.length) + 1}`,
      type: layer === 'woda' ? prom : type,
      layer,
      cars: 1,
      status: 'jazda',
      driver: ['Halina', 'Zdzisław', 'Bożena', 'Pan Mietek'][i % 4]!,
      earned: (i * 7919) % 184_000,
      x: x + ((i * 37) % 400) - 200,
      y: y + ((i * 53) % 300) - 150,
      people: 0,
      seats: 0,
      stops: [stops[i % stops.length]!, stops[(i + 1) % stops.length]!, ...(i % 5 === 0 ? [stops[(i + 2) % stops.length]!] : [])],
      next: i % 2,
      siec: 1,
      najem: 100,
      ...reszta,
      ...(layer === 'woda' && {statek: id - 3})
    }
  })
  /** Jak w grze: co kilka pojazdów ktoś komuś stoi na drodze, a naprawdę zepsute są pojedyncze */
  for (const [i, t] of lista.entries()) {
    const auto = msg('Drogę zagradza auto. Kierowca trąbi i liczy do dziesięciu.')
    if (i % 23 === 1)
      stan(t, 'brak-pradu', {
        powod: {text: msg('Nad dalszym torem nie ma drutu, a ten pojazd jeździ na prąd.'), ...tu(t), rada: 'drut'},
        stoi: start - 9 * MIN
      })
    else if (i % 23 === 9)
      stan(t, 'postoj', {
        powod: {
          text: msg('Tor zajmuje pojazd {drugi}, który tu zaparkował. Należy do: {kto}.', {
            drugi: 'Obcy Szynobus',
            kto: 'Pani Halina z Kasy'
          }),
          ...tu(t),
          zawadza: 303,
          drugi: {id: 303, name: 'Obcy Szynobus', kto: 'Pani Halina z Kasy'}
        },
        stoi: start - 4 * MIN
      })
    else if (i % 23 === 14) stan(t, 'garaz', {garaz: {powod: msg('Nie było dla niego wolnego toru.'), cena: 0}, driver: null})
    else if (i % 23 === 17) stan(t, 'garaz', {garaz: {powod: '', cena: 340, dokad: stops[0]!, bedzie: start + 40_000}})
    else if (i % 23 === 20) stan(t, 'jazda', {zamowien: 2})
    else if (i % 23 === 21) stan(t, 'wykolejony')
    else if (i % 23 === 22)
      stan(t, 'brak-trasy', {
        powod: {text: msg('W kursie zostało za mało przystanków. Ułóż go jeszcze raz.'), ...tu(t)},
        stoi: start - 2 * MIN,
        stops: [stops[0]!],
        zamowien: 1
      })
    else if (i % 7 === 5) stan(t, 'postoj', {powod: {text: auto, ...tu(t)}, stoi: start - 2 * MIN})
    else if (i % 4 === 3) stan(t, 'czerwone', {powod: {text: auto, ...tu(t)}, stoi: start - 5000})
    else if (i % 11 === 8) stan(t, 'stacja', {driver: null, stops: []})
    else if (i % 6 === 2) stan(t, 'stacja')
  }

  const luzem = LUZEM.map(
    ([name, type, layer, reszta], i): TrainSummary => ({
      ...lista[0]!,
      id: 900_000 + i,
      name,
      type: jakoPojazd(type),
      layer,
      driver: null,
      earned: 0,
      people: 0,
      seats: 0,
      stops: [],
      next: 0,
      linia: undefined,
      kolor: statekType(type).colors[0]!,
      ...reszta,
      statek: 900_000 + i
    })
  )

  let raz = 0
  /** Między jednym pytaniem a drugim */
  function zyj(): void {
    raz++
    for (const [i, t] of lista.entries()) {
      if (t.seats) t.people = (i * 31 + raz * 7) % (t.seats + 1)
      if (t.status === 'jazda') {
        t.earned += ((i * 13 + raz) % 9) * 420
        t.x += (i % 3) - 1
      }
      // Krótkie postoje: raz stoi, raz jedzie
      if (i % 4 === 3 && i % 7 !== 5 && (t.status === 'czerwone' || t.status === 'jazda') && (i + raz) % 3 === 0) {
        const stoi = t.status === 'jazda'
        t.status = stoi ? 'czerwone' : 'jazda'
        if (!stoi) {
          delete t.powod
          delete t.stoi
        } else Object.assign(t, {powod: {text: msg('Czeka na zielone światło.'), ...tu(t)}, stoi: Date.now()})
      }
    }
  }

  return {
    lista,
    /** Ten sam kształt co z serwera: za każdym razem nowe obiekty */
    act(a: Action): ActionResult | null {
      if (a.t === 'pociagi') {
        zyj()
        return {ok: true, trains: structuredClone(a.wszystkie ? [...lista, ...luzem] : lista), ...(a.wszystkie && {autos: auta(x, y)})}
      }
      if (a.t === 'odeslij') {
        for (const t of lista) {
          if (t.powod?.zawadza !== a.train) continue
          t.status = 'jazda'
          delete t.powod
          delete t.stoi
        }
        return {ok: true}
      }
      if (a.t === 'przywolaj') {
        const t = lista.find(one => one.id === a.train)
        if (t?.garaz) t.garaz = {...t.garaz, dokad: a.station, bedzie: Date.now() + 30_000}
        return {ok: true}
      }
      return null
    }
  }
}
