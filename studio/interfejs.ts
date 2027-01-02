/**
 * Podgląd interfejsu na zmyślonych danych, bez serwera i bez obrazu 3D. Nie wchodzi do gry.
 *   ?panel=sklep            otwarty panel (także: sklep-tramwaje, sklep-wagony, miasto-moje, pociag-daleki…)
 *   ?tool=tor|stacja|budynek…  narzędzie w ręku, z &plan=ok|start|blad|drogo|dostawa
 *   ?panel=budowa|przebudowa  plac budowy i dom w przebudowie
 *   ?typ=rail-wyspa         rodzaj przystanku w panelu stacja, a ?linia=tram|bus w panelu przystanki
 *   ?jazda=1|rozjazd        pulpit maszynisty
 *   ?klapa=zejdz|zjedz|wisi most zwodzony pod nogami
 *   ?prom=1                 pasażer na promie, który stoi w przystani
 *   ?faza=start|laczenie|rozlaczono|aktualizacja|nowa-wersja   z &nowa=0.11 plansza mówi, co przyszło, a z &wdrodze=1, że odświeżenie nic nie dało
 *   ?dane=zero|duzo         puste albo przepełnione dane; bez tego zwykły środek gry
 *   ?jezyk=en               po angielsku
 *   ?nowosci=0.2            ktoś, kto grał ostatnio w wersji 0.2: kartka po aktualizacji i tabliczki „Nowe”; &widzi=wersja:0.4 bez kartki
 *   ?panel=poziom&dane=duzo&poziom=33&xp=5108860  ekran poziomu kogoś, kto gra od dawna; z &mnozniki=1 wszystko, co mnoży punkty
 *   ?panel=pociagi&flota=60 tyle pojazdów na liście, a wśród nich kłopoty, garaż i zamówienia
 *   ?panel=pociag-kurs&zly=1  kurs z przystankiem, do którego nie ma drogi; ?panel=mapa&linie=8 linie na mapie (studio/kursy.ts)
 *   ?bilet=brak|raz|trwa|konczy|zalega  serwer z biletem miesięcznym: bez biletu albo z nim; &gosc=1 bez konta, panele salon i stocznia
 *   ?objasnienia=1          wszystkie karty „Jak to działa?” naraz
 *   ?skad=1                 metryczki wszystkich towarów: skąd są i po czym poznać krainę
 *   ?cel=43                 po głównej liście: trzy cele naraz; z &nowy=1 na samym początku, z &zegar=1 z wyzwaniem w toku, z &rozdzial=7 dalej
 *   ?cel=5 ?zaliczone=1 ?dymki=1 ?czat=1 ?wejscie=pad|dotyk|klawiatura|mysz
 */
import {createApp, h} from 'vue'
import {DEFAULT_LOOK} from '../src/shared/characters.ts'
import {ITEMS, SHELVES} from '../src/shared/catalog/rzeczy.ts'
import {jakoPojazd} from '../src/shared/catalog/vehicles.ts'
import {CHUNK, CHUNK_TILES, chunkKey, type Dir, tileKey} from '../src/shared/geo.ts'
import {naBiezaco, najwieksze, SPRZED, WERSJE} from '../src/shared/nowosci/index.ts'
import type {
  ActionResult,
  BuildingDetails,
  RankingRow,
  ShopDetails,
  StationInfo,
  TownDetails,
  TownInfo,
  TrainInfo,
  TrainSummary
} from '../src/shared/protocol.ts'
import type {Layer} from '../src/shared/rail.ts'
import type {WycenaBudowy} from '../src/shared/surowce.ts'
import {tr} from '../src/shared/i18n/tlumacz.ts'
import {villageName} from '../src/shared/names.ts'
import {sequence} from '../src/shared/random.ts'
import {SEKRET_IDS, type SekretId} from '../src/shared/sekrety/index.ts'
import {Terrain} from '../src/shared/worldgen.ts'
import {plotAt} from '../src/shared/ziemia.ts'
import {type MojaSzkoda, OSTRZEZENIE_MS, SPOKOJ, type ZywiolId, zywiolOf} from '../src/shared/zywioly.ts'
import Skad from '../src/client/ui/Skad.vue'
import {TOWARY} from '../src/client/ui/surowce.ts'
import {actions, addChat, type BuildPlan, type BuildTool, type Panel, ster, toast, ui} from '../src/client/state.ts'
import {uslugi} from '../src/client/uslugi.ts'
import {world} from '../src/client/world.ts'
import {niebo} from '../src/client/zywioly.ts'
import {nowa} from '../src/client/wersja.ts'
import Aktualizacja from '../src/client/ui/Aktualizacja.vue'
import Interfejs from '../src/client/ui/Interfejs.vue'
import JakKarta from '../src/client/ui/JakKarta.vue'
import {klapa} from '../src/client/ui/klapa.ts'
import {OBJASNIENIA} from '../src/client/ui/objasnienia.ts'
import Start from '../src/client/ui/Start.vue'
import {licznikiPoLiscie, poLiscie, poZrobieniu, udawaneCele, udawaneGwiazdki, udawanyTydzien} from './cele.ts'
import {udawanaFlota} from './flota.ts'
import {udawanyKurs} from './kursy.ts'
import {udawanyPoziom} from './poziom.ts'
import {udawaneSurowce} from './surowce.ts'
import {BRAMKA, udawanyTransport} from './transport.ts'
import {udawanaWoda} from './woda.ts'
import '@fontsource-variable/sofia-sans'
import '@fontsource-variable/sofia-sans-extra-condensed'
import '../src/client/style.css'

const q = new URLSearchParams(location.search)
const dane = q.get('dane') ?? 'srodek'
const zero = dane === 'zero'
const duzo = dane === 'duzo'
document.documentElement.dataset.wejscie = q.get('wejscie') ?? (matchMedia('(pointer: coarse)').matches ? 'dotyk' : 'mysz')

// --- Świat ---

world.reset(Number(q.get('ziarno') ?? 1))
const promien = zero ? 2 : duzo ? 26 : 6
for (let cx = -promien; cx <= promien; cx++) {
  for (let cy = -promien; cy <= promien; cy++) {
    if (Math.hypot(cx * 1.1, cy * 1.4) + Math.sin(cx * 1.7 + cy) * 1.4 < promien * 0.95) world.explored.add(chunkKey(cx, cy))
  }
}

const JA = 1
const DLUGIE = [
  'Pędzichrosty Zaspane Osiedle',
  'Zakręcie Przystanek na Żądanie',
  'Kozia Wólka za Lasem Drugim',
  'Bylejaków Centralna Towarowa'
]
const wsie = world.gen.villagesIn(-520, -520, 520, 520)
/** Nazwy nadaje serwer, więc makieta losuje własne, za każdym razem te same */
const losy = sequence(1)
const LUDNOSC = [420, 96, 58, 214, 33, 41, 1240, 77]
const towns: TownInfo[] = wsie.map((v, i) => ({
  id: 100 + i,
  name: duzo && i < 4 ? DLUGIE[i]!.slice(0, 24) : villageName(losy),
  x: v.x,
  y: v.y,
  population: duzo ? (LUDNOSC[i % 8]! * 7.3) | 0 : LUDNOSC[i % 8]!,
  owner: zero ? null : i === 0 || i === 3 ? JA : i % 5 === 2 ? 7 : null,
  ownerName: zero ? null : i === 0 || i === 3 ? 'Zwrotniczy' : i % 5 === 2 ? 'Pani Halina z Kasy' : null
}))
world.putTowns(towns)
const tu = towns.toSorted((a, b) => Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y))
const [A, B, C] = [tu[0]!, tu[1]!, tu[2]!]

const stacja = (id: number, name: string, t: TownInfo, layer: 'rail' | 'tram', dy: number, waiting: [number, number][]): StationInfo => ({
  id,
  name,
  layer,
  x: t.x + (layer === 'tram' ? 2 : -3),
  y: t.y + dy,
  axis: 2,
  side: 0,
  level: duzo ? 4 : id === 201 ? 2 : 1,
  ...(id === 201 && q.has('typ') && {type: q.get('typ')!}),
  owner: id === 203 ? 7 : JA,
  town: id === 206 ? null : t.id,
  waiting: zero ? [] : waiting,
  cargo: zero ? {} : id === 201 ? {wegiel: 96, drewno: 14} : id === 206 ? {wegiel: 30} : {}
})
const czeka: [number, number][] = duzo
  ? tu.slice(1, 13).map((t, i) => [t.id, 148 - i * 11])
  : [
      [B.id, 11],
      [C.id, 6],
      [tu[4]!.id, 2]
    ]
const stations = [
  stacja(201, duzo ? 'Pędzichrosty Zaspane Główna' : A.name, A, 'rail', 5, czeka),
  stacja(202, B.name, B, 'rail', 5, [[A.id, 7]]),
  stacja(203, `${C.name} Rogatki`, C, 'rail', 5, []),
  stacja(204, `${A.name} Pętla`, A, 'tram', -4, [[A.id, 5]]),
  stacja(206, 'Przystanek 6', A, 'rail', 12, [])
]

const towarowo = udawaneSurowce(JA, [A, B, C], dane, [201, 202])
const transport = udawanyTransport(JA, towarowo.budynki, stations, dane)

/** Prosty tor z zachodu na wschód przez stację i droga przez niego, żeby mapa miała co pokazać */
const warstwa = (f: (x: number, y: number) => number, cx: number, cy: number): Uint8Array => {
  const out = new Uint8Array(CHUNK_TILES)
  for (let i = 0; i < CHUNK_TILES; i++) out[i] = f(cx * CHUNK + (i % CHUNK), cy * CHUNK + Math.floor(i / CHUNK))
  return out
}
const wzdluz = (1 << 2) | (1 << 6)
const wPoprzek = 1 | (1 << 4)
for (let cx = -2; cx <= 2; cx++) {
  for (let cy = -2; cy <= 2; cy++) {
    world.addChunk({
      cx,
      cy,
      rail: zero
        ? null
        : warstwa(
            (x, y) => (y === A.y + 5 || (y === A.y + 12 && x < A.x + 30) ? wzdluz : x === A.x + 20 && y > A.y + 5 ? wPoprzek : 0),
            cx,
            cy
          ),
      tram: zero ? null : warstwa((x, y) => (y === A.y - 4 && Math.abs(x - A.x) < 14 ? wzdluz : 0), cx, cy),
      road: world.gen.roads(cx, cy),
      wire: null,
      surface: null,
      parcels: [],
      bridges: [],
      signals: [],
      autos: [],
      statki: [],
      ozdoby: [],
      plots: [],
      buildings: towarowo.budynki.filter(b => Math.floor(b.x / CHUNK) === cx && Math.floor(b.y / CHUNK) === cy),
      stations: stations.filter(s => Math.floor(s.x / CHUNK) === cx && Math.floor(s.y / CHUNK) === cy),
      crossings: [],
      obstacles: [],
      trains: [],
      players: []
    })
  }
}
for (const s of stations) if (!world.stations.has(s.id)) world.putStation(s)
for (const b of towarowo.budynki) if (!world.buildings.has(b.id)) world.putBuilding(b)
world.putCrossing({x: 10, y: 10, category: zero ? 'D' : duzo ? 'W' : 'C', sign: duzo, owner: JA, accidents: zero ? 0 : 3})

const pociag = (id: number, name: string, cars: TrainInfo['cars'], reszta: Partial<TrainInfo> = {}): TrainInfo => ({
  id,
  name,
  layer: 'rail',
  owner: JA,
  ownerName: 'Zwrotniczy',
  cars,
  driver: null,
  passengers: [],
  seats: 12,
  stops: [],
  next: 0,
  status: 'stacja',
  ...reszta
})
const sklad = duzo
  ? [
      {type: 'eu07', paint: {body: '#1c5fa8', accent: '#f6c915'}},
      {type: 'wagon-111a'},
      {type: 'wagon-wars'},
      {type: 'wagon-112a'},
      {type: 'wagon-kuszetka'},
      {type: 'wagon-sypialny'}
    ]
  : [{type: 'px48'}, {type: 'wagon-ci28'}]
const trains: TrainInfo[] = [
  pociag(301, duzo ? 'Ekspres Zaspany do Morza' : 'Ciuchcia', sklad, {
    seats: duzo ? 180 : 12,
    passengers: zero
      ? []
      : duzo
        ? czeka.slice(0, 6).map(([t], i) => [t, 40 - i * 5])
        : [
            [B.id, 7],
            [C.id, 2]
          ]
  }),
  pociag(302, 'Kibelek', [{type: 'en57', upgrades: ['fotele', 'trabka']}], {
    driver: {kind: 'maszynista', name: 'Zdzisław'},
    stops: [201, 202, 203],
    next: 1,
    tryb: q.has('petla') ? 'petla' : 'wahadlo',
    linia: 'R1',
    status: 'jazda',
    seats: 36,
    passengers: [[A.id, 21]]
  }),
  pociag(
    304,
    'Węglarz',
    [
      {type: 'sm42'},
      {type: 'towarowy-wiadro', load: {goods: 'wegiel', amount: 24}, from: 201},
      {type: 'towarowy-kopciuch', load: {goods: 'wegiel', amount: 31}, from: 201},
      {
        type: 'towarowy-eaos',
        przegrody: [{load: {goods: 'wegiel', amount: 10}, from: 201}, {load: {goods: 'ruda', amount: 6}, from: 206}, {}]
      },
      {type: 'towarowy-sztygar'}
    ],
    {
      driver: {kind: 'maszynista', name: 'Bożena'},
      seats: 0,
      stops: [201, 202],
      next: 1,
      postoje: {201: {laduj: ['wegiel'], pelny: true}}
    }
  ),
  pociag(303, 'Obcy Szynobus', [{type: 'sa134'}], {owner: 7, ownerName: 'Pani Halina z Kasy', seats: 26})
]
for (const [i, t] of trains.entries()) {
  const s = stations[i === 1 ? 1 : i === 2 ? 4 : 0]!
  world.moving.set(t.id, {
    id: t.id,
    lag: 0,
    motion: {
      x: s.x - 6,
      y: s.y,
      dirs: Array<Dir>(12).fill(2),
      seg: 6 + (i === 3 ? 2 : 0),
      d: 0.5,
      v: i === 1 ? 5 : 0,
      target: 0,
      acc: 1,
      brake: 3
    }
  })
}
if (!zero) world.putTrains(trains)

// --- Gracz ---

ui.me = {
  id: JA,
  money: zero ? 0 : duzo ? 1_284_350 : 1240,
  xp: zero ? 0 : duzo ? 9_300 : 255,
  level: Number(q.get('poziom') ?? (zero ? 1 : duzo ? 18 : 3)),
  x: A.x + 0.5,
  y: A.y + 3,
  riding: q.has('jazda') ? 301 : null,
  goal: Number(q.get('cel') ?? (zero ? 0 : duzo ? 40 : 13)),
  stats: zero ? {} : poLiscie(q) ? licznikiPoLiscie() : {tory: 12, stacje: duzo ? 40 : 2, pasazerowie: duzo ? 312 : 5, odkryte: 41, statki: 4},
  gear: null,
  gears: [],
  pocket: {},
  taken: {epoch: 0, keys: []},
  album: [],
  pages: [],
  fish: {},
  orders: [],
  title: null,
  titles: [],
  auto: null,
  items: {},
  bag: {},
  depot: zero ? {} : {drewno: 140, marmur: 60, szklo: 25},
  phone: !zero,
  unread: 0,
  pozwalaja: [],
  wardrobe: [],
  wanted: null,
  income: zero ? 0 : duzo ? 1840 : 22,
  naMinute: zero ? 0 : duzo ? 1860 : 61,
  zapasy: towarowo.zapasy(),
  land: [],
  plots: zero ? 0 : duzo ? 38 : 4,
  przystanki: zero ? 0 : duzo ? 40 : 2,
  sekrety: (q.get('sekrety') === 'wszystkie'
    ? SEKRET_IDS
    : q.has('sekrety')
      ? q.get('sekrety')!.split(',')
      : duzo
        ? SEKRET_IDS.filter((_, i) => i % 5 < 2)
        : []) as SekretId[],
  konczace: {n: duzo ? 214 : 0, cena: duzo ? 3480 : 0},
  cele: udawaneCele(q, A),
  tydzien: udawanyTydzien(zero ? 0 : duzo ? 41_870 : 120),
  szkody: [],
  show: null,
  buffs: {},
  trasa: null,
  statek: null,
  misje: [],
  kompas: null,
  konto: null,
  grane: 5000,
  bezReklam: false,
  bilet: null,
  closed: false,
  nowosci: q.has('nowosci') ? {od: q.get('nowosci') || SPRZED.od, ids: q.get('widzi')?.split(',') ?? []} : naBiezaco()
}
/** ?zywiol=tornado&za=95 (sekundy do uderzenia, ujemne w trakcie) &gdzie=20 (pól stąd) &ochrona=wentylator  ?szkody=3 */
const zywiol = q.get('zywiol') as ZywiolId | null
if (zywiol) {
  const start = Date.now() + Number(q.get('za') ?? 95) * 1000
  const gdzie = Number(q.get('gdzie') ?? 24)
  const ochrona = q.get('ochrona')
  niebo.stan = {
    ...SPOKOJ,
    kratery: [{id: 1, x: A.x - 9, y: A.y - 6, do: Infinity, kamien: true}],
    teraz: {
      id: 1,
      co: zywiol,
      miejsce: A.name,
      x: ui.me.x + gdzie,
      y: ui.me.y - gdzie / 2,
      od: start - OSTRZEZENIE_MS,
      start,
      koniec: start + zywiolOf(zywiol).ms,
      kat: 1,
      ziarno: 3,
      oslony: ochrona ? [{id: 2, type: ochrona, x: A.x, y: A.y, r: 14}] : []
    }
  }
}
const zepsute: MojaSzkoda[] = [
  {co: 'budynek', id: 9103, type: 'kamienica', x: A.x - 6, y: A.y + 7, przez: 'pozar', do: Date.now() + 71_000_000, koszt: 640},
  {co: 'auto', id: 2, type: 'teslunia-3', x: A.x + 30, y: A.y, przez: 'teslunia', do: Date.now() + 1_500_000, koszt: 2250},
  {co: 'tor', id: 3, x: A.x + 90, y: A.y + 5, przez: 'powodz', do: Date.now() + 800_000, koszt: 10},
  {co: 'siec', id: 4, x: A.x - 200, y: A.y + 5, przez: 'piorun', do: Date.now() + 900_000, koszt: 6},
  {co: 'budynek', id: 5, type: 'wiezowiec', x: A.x + 12, y: A.y, przez: 'tornado', do: Date.now() + 80_000_000, koszt: 3600}
]
ui.me.szkody = zepsute.slice(0, Number(q.get('szkody') ?? 0))
const bilet = q.get('bilet')
if (bilet) {
  Object.assign(uslugi, {kasa: true, mail: true, google: true, bilet: true})
  if (!q.has('gosc')) ui.me.konto = {mail: 'ktos@example.com', ways: ['mail']}
  const DZIEN = 86_400_000
  const next = Date.now() + 19 * DZIEN
  const undo = {until: Date.now() + 3 * DZIEN, back: 916, currency: 'pln', abonament: bilet !== 'raz'} as const
  const umowa = {next, amount: 1499, currency: 'pln', ...(bilet === 'zalega' && {pay: '#'})} as const
  if (bilet === 'raz') ui.me.bilet = {until: next, abonament: null, undo}
  else if (bilet !== 'brak')
    ui.me.bilet = {until: next, abonament: {stan: bilet as 'trwa', ...umowa}, potem: 92 * DZIEN, ...(bilet !== 'zalega' && {undo})}
}
if (q.has('xp')) ui.me.xp = Number(q.get('xp'))
ui.online = zero ? 1 : 24
ui.heading = 0.6
ui.hour = 14.55
ui.phase = (q.get('faza') as typeof ui.phase) ?? 'gra'
const pelna = WERSJE.find(w => w.nowosci.length > 2)!
if (q.has('nowa')) Object.assign(nowa, {wersja: q.get('nowa'), tytuly: najwieksze(pelna, 3).map(n => tr(n.tytul))})
nowa.wDrodze = q.has('wdrodze')

const details = (t: TownInfo): TownDetails => ({
  ...t,
  shares: zero
    ? []
    : [
        {id: 7, name: 'Pani Halina z Kasy', value: 28_400},
        {id: JA, name: 'Zwrotniczy', value: 19_250}
      ],
  pace: zero ? 0 : 3.2,
  housing: zero ? t.population : Math.round(t.population * 1.2),
  jobs: zero ? 0 : 64,
  staff: zero ? 0 : 21,
  mood: zero ? 0 : 0.32,
  plots: 14,
  stock: zero ? {} : {meble: 12, drewno: 40}
})
const spis: TrainSummary[] = zero
  ? []
  : [
      ...trains
        .filter(t => t.owner === JA)
        .map((t, i): TrainSummary => ({
          id: t.id,
          name: t.name,
          type: t.cars[0]!.type,
          layer: t.layer,
          cars: t.cars.length,
          status: t.status,
          driver: t.driver?.kind === 'maszynista' ? t.driver.name : null,
          earned: 2310 + i * 5400,
          x: A.x + i * 90,
          y: A.y + 5,
          people: 0,
          seats: t.seats,
          ...(t.id === 304 && {cargo: {amount: 35, room: 56, towary: ['wegiel', 'ruda']}}),
          stops: t.stops,
          next: 0,
          siec: 1
        })),
      {
        id: 310,
        name: 'Stonka',
        type: 'sm42',
        layer: 'rail',
        cars: 3,
        status: 'zderzenie',
        driver: 'Bożena',
        earned: 860,
        x: B.x + 40,
        y: B.y,
        people: 0,
        seats: 0,
        stops: stations.slice(0, 2).map(st => st.id),
        next: 0,
        siec: 1
      },
      ...(duzo
        ? Array.from({length: 22}, (_, i): TrainSummary => ({
            id: 400 + i,
            name: ['Tygrys Bengalski z Koluszek', 'Elf', 'Pięć Enek', 'Dart'][i % 4]!,
            type: ['en57al', 'en96', 'lodz-5n', 'ed161'][i % 4]!,
            layer: i % 4 === 2 ? 'tram' : 'rail',
            cars: 1 + (i % 3),
            status: (['jazda', 'stacja', 'brak-pradu', 'bocznica', 'brak-trasy', 'postoj'] as const)[i % 6]!,
            driver: i % 2 ? 'Halina' : null,
            earned: 184_200 - i * 7300,
            x: i * 55 - 500,
            y: i * 30 - 300,
            people: 0,
            seats: 80,
            stops: [],
            next: 0,
            siec: 2
          }))
        : [])
    ]
const flota = q.has('flota')
  ? udawanaFlota(Number(q.get('flota')) || 60, [201, 202, 203, 204, 206], A.x, A.y, jakoPojazd('przeprawa'))
  : null
const udawany = udawanyKurs(q, stations, JA, A)
spis.push(...udawany.linie)
const ranking: Omit<RankingRow, 'look'>[] = zero
  ? []
  : [
      {id: 7, name: 'Pani Halina z Kasy', country: 'pl', level: 14, money: 88_400, passengers: 18_240, towns: 4, income: 410, bilet: true},
      {id: 8, name: 'Semafor', country: 'jp', level: 11, money: 121_000, passengers: 9_120, towns: 2, income: 655},
      {id: JA, name: 'Zwrotniczy', country: 'pl', level: 3, money: 1240, passengers: 312, towns: 1, income: 22},
      ...Array.from({length: duzo ? 17 : 3}, (_, i) => ({
        id: 20 + i,
        name: `Gapowicz ${i + 1}`,
        level: 2,
        money: 900 - i * 40,
        passengers: 260 - i * 14,
        towns: 0,
        income: 6
      }))
    ]

/** ?panel=butik&sklep=ciucholand&kasa=900&ma=u:beret,u:szalik */
const TYP_SKLEPU = q.get('sklep') ?? 'ciucholand'
const butik: ShopDetails = {
  id: 1,
  type: TYP_SKLEPU,
  owner: null,
  ownerName: '',
  margin: 0,
  items: (SHELVES[TYP_SKLEPU] ?? []).map(id => ({id, price: ITEMS.get(id)!.price}))
}
if (q.has('kasa')) ui.me.money = Number(q.get('kasa'))
ui.me.wardrobe = q.get('ma')?.split(',') ?? []

/** Z dwóch własnych magazynów: tak wygląda prawie każda większa budowa */
const wycena: WycenaBudowy = {
  pozycje: [
    {goods: 'cegly', n: 80, skad: {magazyn: 9101}, dostawa: 96, czas: 24_000, nazwa: A.name, typ: 'plac-skladowy'},
    {goods: 'stal', n: 60, skad: {magazyn: 9104}, dostawa: 260, czas: 62_000, nazwa: B.name, typ: 'hala-magazyn'}
  ],
  koszt: 356,
  czas: 118_000
}
/** ?brak=1 pokazuje sklepy i panele u kogoś, kto dopiero zbiera materiały, a ?plan=brak plan w ręku */
if (q.has('brak')) Object.assign(ui.me, {depot: {}, zapasy: {cegly: 45}})
const zaMalo: WycenaBudowy = {
  pozycje: [],
  koszt: 0,
  czas: 0,
  brak: [
    {goods: 'cegly', trzeba: 80, ma: 45},
    {goods: 'stal', trzeba: 60, ma: 0},
    {goods: 'maszyny', trzeba: 20, ma: 0}
  ]
}
const TERAZ = Date.now()
const dom = {x: A.x + 4, y: A.y + 6, owner: JA, ownerName: 'Zwrotniczy'}
world.putBuilding({
  ...dom,
  id: 9101,
  type: 'wiezowiec',
  budowa: {
    od: TERAZ - 48_000,
    do: TERAZ + 70_000,
    dostawy: [
      {goods: 'cegly', n: 80, skad: {magazyn: 9101}, x: A.x + 40, y: A.y, wyjazd: TERAZ - 48_000, przyjazd: TERAZ - 9000, koszt: 96},
      {goods: 'stal', n: 60, skad: {magazyn: 9104}, x: A.x + 240, y: A.y, wyjazd: TERAZ - 48_000, przyjazd: TERAZ + 14_000, koszt: 260}
    ]
  }
})
world.putBuilding({
  ...dom,
  x: A.x - 4,
  id: 9102,
  type: 'kamienica',
  budowa: {od: TERAZ - 12_000, do: TERAZ + 21_000, dostawy: [], z: 'dom'}
})
world.putBuilding({
  ...dom,
  x: A.x - 7,
  id: 9103,
  type: 'kamienica',
  ...(q.has('szkody') && {szkoda: {przez: 'pozar', at: Date.now(), do: Date.now() + 71_000_000, koszt: 640}})
})
for (const [i, type] of ['salon-lux', 'stocznia-duza', 'salon'].entries())
  world.putBuilding({x: A.x - 20 - i * 8, y: A.y - 20, owner: null, ownerName: '', id: 9110 + i, type})
const budynek = (id: number): BuildingDetails => {
  const {type, budowa} = world.buildings.get(id)!
  return {
    id,
    type: budowa?.z ?? type,
    owner: JA,
    ownerName: 'Zwrotniczy',
    people: budowa && !budowa.z ? 0 : 5,
    room: budowa && !budowa.z ? 0 : 8,
    income: 34,
    margin: null,
    upgrades: budowa ? [] : [{to: 'blok', price: 5150, wycena: q.has('brak') ? zaMalo : wycena}],
    around: {park: true, sklep: false, stacja: true, cud: false},
    appeal: 1.2
  } as BuildingDetails
}

const woda = udawanaWoda(JA, A, zero)
world.putStatki(woda.statki)

actions.act = async (a): Promise<ActionResult> => {
  if (a.t === 'budynek-info') return {ok: true, building: budynek(a.id)}
  if (a.t === 'wycena-budowy') return {ok: true, wycena}
  if (a.t === 'sklep') return {ok: true, shop: butik}
  if (a.t === 'gwiazdki') return {ok: true, linie: zero ? [] : udawaneGwiazdki()}
  if (a.t === 'kup') {
    ui.me!.money -= butik.items.find(i => i.id === a.item)!.price
    ui.me!.wardrobe = [...ui.me!.wardrobe, a.item]
    return {ok: true}
  }
  if (!['pociagi', 'miasto', 'surowce', 'finanse', 'budynek-info', 'transport'].includes(a.t)) console.info('[czynność]', JSON.stringify(a))
  const zKursu = udawany.act(a)
  if (zKursu) return zKursu
  const zWody = woda.act(a)
  if (zWody) return zWody
  const zTransportu = transport.act(a)
  if (zTransportu) return zTransportu
  if (a.t === 'poziom') return {ok: true, poziom: udawanyPoziom(dane, ui.me!)}
  const zFloty = flota?.act(a)
  if (zFloty) return zFloty
  const zTowarem = towarowo.act(a, ui.me!)
  if (zTowarem) return zTowarem
  if (a.t === 'ustaw-postoj') {
    const t = world.trains.get(a.train)!
    const {[a.station]: _, ...reszta} = t.postoje ?? {}
    world.putTrains([{...t, postoje: a.postoj ? {...reszta, [a.station]: a.postoj} : reszta}])
    return {ok: true}
  }
  if (a.t === 'pociagi') return {ok: true, trains: spis}
  if (a.t === 'sklepy-obok')
    return {
      ok: true,
      sklepy: [
        {co: 'kram', znane: [{id: 9001, type: 'kram', x: ui.me!.x + 14, y: ui.me!.y - 9}]},
        {co: 'ubrania', znane: [{id: 9002, type: 'ciucholand', x: ui.me!.x - 21, y: ui.me!.y + 12}]},
        {co: 'telefon', znane: [{id: 9003, type: 'elektronika', x: ui.me!.x + 63, y: ui.me!.y + 40}], wiatr: 6},
        {co: 'komis', znane: [{id: 9004, type: 'komis', x: ui.me!.x - 34, y: ui.me!.y - 25}]},
        {co: 'salon', znane: [], wiatr: 1},
        {co: 'stocznia', znane: []}
      ]
    }
  if (a.t === 'przyjmuj-towar' || a.t === 'przyjmuj-wszystko') {
    const {nieBierze = [], ...s} = world.stations.get(a.id)!
    const inne = a.t === 'przyjmuj-towar' ? nieBierze.filter(g => g !== a.goods) : []
    const nowe = a.t === 'przyjmuj-towar' && !a.tak ? [...inne, a.goods] : inne
    world.putStation({...s, ...(nowe.length && {nieBierze: nowe})})
    return {ok: true}
  }
  if (a.t === 'ranking') return {ok: true, ranking: ranking.map(r => ({...r, look: DEFAULT_LOOK}))}
  if (a.t === 'miasto') return {ok: true, town: details(world.towns.get(a.town)!)}
  if (a.t === 'przejazd') {
    const c = world.crossings.get(tileKey(a.x, a.y))!
    const linia = (['D', 'C', c.category, 'D', 'D', 'B'] as const).map((category, i) => ({x: a.x, y: a.y + i * 12 - 24, category}))
    const zwrot = {D: 6350, C: 6200, B: 5750, A: 4500}
    return {ok: true, przejazd: {zwrot, linia: [...linia, {x: a.x, y: 90, category: 'D', szeroki: true}]}}
  }
  if (a.t === 'ulepsz-przejazd') return {ok: false, error: 'Za daleko, trzeba podejść bliżej'}
  return {ok: true}
}
actions.lookAt = (x, y) => console.info('[widok]', Math.round(x), Math.round(y))

// --- Co pokazać ---

const PANELE: Record<string, Panel> = {
  stacja: {kind: 'stacja', id: 201},
  'stacja-obca': {kind: 'stacja', id: 203},
  'stacja-pole': {kind: 'stacja', id: 206},
  sklep: {kind: 'sklep', station: 201},
  'sklep-tramwaje': {kind: 'sklep', station: 204},
  pociag: {kind: 'pociag', id: 301},
  'pociag-kurs': {kind: 'pociag', id: 302},
  'pociag-obcy': {kind: 'pociag', id: 303},
  'pociag-towarowy': {kind: 'pociag', id: 304},
  'pociag-daleki': {kind: 'pociag', id: 310},
  pociagi: {kind: 'pociagi'},
  miasto: {kind: 'miasto', id: C.id},
  'miasto-moje': {kind: 'miasto', id: (towns.find(t => t.owner === JA) ?? A).id},
  przejazd: {kind: 'przejazd', x: 10, y: 10},
  budynki: {kind: 'budynki'},
  budynek: {kind: 'budynek', id: 9103},
  budowa: {kind: 'budynek', id: 9101},
  przebudowa: {kind: 'budynek', id: 9102},
  zaloz: {kind: 'zaloz', x: 5, y: 5},
  przystanki: {kind: 'przystanki', layer: (q.get('linia') ?? 'rail') as Layer},
  mapa: {kind: 'mapa'},
  mosty: {kind: 'mosty'},
  'mosty-jezioro': {kind: 'mosty', span: {x: 3, y: 3, dir: 2, n: 24}},
  postac: {kind: 'postac'},
  ranking: {kind: 'ranking'},
  cele: {kind: 'cele'},
  ustawienia: {kind: 'ustawienia'},
  butik: {kind: 'butik', id: 1},
  salon: {kind: 'salon', id: 9110},
  stocznia: {kind: 'stocznia', id: 9111},
  prom: {kind: 'stocznia', station: 201},
  statek: {kind: 'statek', id: q.has('prom') ? 9502 : 9501},
  'kasa-bilet': {kind: 'kasa', product: 'bilet'},
  'kasa-raz': {kind: 'kasa', product: 'bilet-raz'},
  magazyn: {kind: 'budynek', id: 502},
  halda: {kind: 'budynek', id: 501},
  bramka: {kind: 'budynek', id: 501, bramka: BRAMKA},
  huta: {kind: 'budynek', id: 512},
  kopalnia: {kind: 'budynek', id: 511},
  magazyny: {kind: 'budynki', grupa: 'magazyn'},
  sklad: {kind: 'budynki', grupa: 'sklad'}
}
/** Działka z torem po terminie: cudza (`dzialka-wygasla`) i własna (`dzialka-moja`) */
const zTorem = plotAt(A.x + 8, A.y + 5)
for (const [nazwa, owner, ownerName] of [
  ['dzialka-wygasla', 9, 'Peron 4a'],
  ['dzialka-moja', JA, 'ja']
] as const) {
  PANELE[nazwa] = {kind: 'dzialka', plot: zTorem}
  if (q.get('panel') === nazwa) world.putParcels([{plot: zTorem, owner, ownerName, until: Date.now() - 1000, price: 128}])
}
const panel = q.get('panel')
// Powrót idzie przez kolejkę, więc z ?nowosci=0.3 widać, co jest pierwsze
if (panel === 'powrot')
  ui.powrot = {
    away: 9 * 3_600_000,
    czynsz: 640,
    pociagi: 1320,
    reszta: 90,
    ludzie: 212,
    cele: 1,
    poziom: null,
    wiesci: ['Ktoś kupił od ciebie działkę']
  }
else ui.panel = panel ? (PANELE[panel] ?? ({kind: panel} as Panel)) : null

const NARZEDZIA: Record<string, BuildTool> = {
  tor: {kind: 'tor', layer: 'rail'},
  tramwaj: {kind: 'tor', layer: 'tram'},
  stacja: {kind: 'stacja', layer: 'rail'},
  wyspa: {kind: 'stacja', layer: 'rail', type: 'rail-wyspa'},
  autobus: {kind: 'stacja', layer: 'bus', type: 'bus-helena'},
  trakcja: {kind: 'trakcja'},
  droga: {kind: 'droga', road: 1},
  burz: {kind: 'burz'},
  tasma: {kind: 'tasma'},
  budynek: {kind: 'budynek', type: 'hotel'},
  wiezowiec: {kind: 'budynek', type: 'wiezowiec'},
  kopalnia: {kind: 'budynek', type: 'kopalnia'},
  semafor: {kind: 'semafor'},
  znak: {kind: 'semafor', strzalka: true},
  mijanka: {kind: 'mijanka'},
  rondo: {kind: 'wezel', type: 'rondo', road: 1},
  dzialka: {kind: 'dzialka'},
  miasto: {kind: 'miasto'},
  krowa: {kind: 'krowa'}
}
ui.tool = NARZEDZIA[q.get('tool') ?? ''] ?? null
const PLANY: Record<string, BuildPlan> = {
  start: {cost: null, length: 0, bridges: 0, tunnels: 0, crossings: 0, error: null, started: true},
  ok: {cost: 640, length: 27, bridges: 4, tunnels: 0, crossings: 2, error: null, started: true},
  drogo: {cost: 4280, length: 61, bridges: 12, tunnels: 9, crossings: 1, error: null, started: true},
  dostawa: {cost: 53_526, length: 0, bridges: 0, tunnels: 0, crossings: 0, error: null, started: true, materialy: {wycena, liczy: false}},
  brak: {
    cost: 52_800,
    length: 0,
    bridges: 0,
    tunnels: 0,
    crossings: 0,
    error: 'Brakuje materiałów',
    started: true,
    materialy: {wycena: zaMalo, liczy: false}
  },
  blad: {cost: null, length: 14, bridges: 0, tunnels: 0, crossings: 0, error: 'wzdluz-drogi', started: true}
}
ui.plan = PLANY[q.get('plan') ?? ''] ?? null

if (q.has('jazda'))
  ui.drive = {
    train: 301,
    speed: q.get('jazda') === 'stoi' ? 0 : 0.72,
    throttle: q.get('jazda') === 'stoi' ? 0 : 1,
    steer: 0,
    junction: q.get('jazda') === 'rozjazd'
  }

if (q.has('prom')) {
  ui.me!.statek = 9502
  ster.statek = {id: 9502, helm: false} as typeof ster.statek
}
// Most zwodzony pod nogami: ?klapa=zejdz|zjedz|wisi
if (q.has('klapa')) Object.assign(klapa, {stan: q.get('klapa'), sekund: Number(q.get('sekund') ?? 3), czesc: 0.4})

const nic = (): void => console.info('[podpowiedź]')
if (ui.drive)
  ui.prompts =
    q.get('jazda') === 'stoi'
      ? [
          {id: 'jedz', text: 'Jedź!', icon: 'jedz', run: nic},
          {id: 'zawroc', text: 'Zmień kierunek', icon: 'zawroc', run: nic},
          {id: 'wysiadz', text: 'Wysiądź', icon: 'wysiadz', run: nic}
        ]
      : [{id: 'stan', text: duzo ? 'Stań: Pędzichrosty Zaspane Główna' : `Stań: ${B.name}`, icon: 'stacja', run: nic}]
else if (ui.tool) {
  if (q.get('plan') === 'ok' && document.documentElement.dataset.wejscie !== 'mysz')
    ui.prompts = [{id: 'buduj', text: 'Buduj', icon: 'buduj', run: nic}]
} else if (!q.has('bez')) {
  ui.prompts = zero
    ? [{id: 'a', text: 'Wsiądź: Drezyna Ręczna', icon: 'wsiadz', run: nic}]
    : [
        {id: 'a', text: duzo ? 'Wsiądź: Ekspres Zaspany do Morza' : 'Wsiądź: Ciuchcia', icon: 'wsiadz', run: nic},
        {id: 'b', text: duzo ? 'Stacja Pędzichrosty Zaspane Główna' : `Stacja ${A.name}`, icon: 'stacja', run: nic},
        {id: 'c', text: 'Krzyknij: wyłam szlaban!', icon: 'krzyk', run: nic}
      ]
}

const app = createApp({
  render: () =>
    q.has('objasnienia')
      ? h(
          'div',
          {style: 'display: grid; grid-template-columns: repeat(auto-fill, 316px); gap: 14px; padding: 14px'},
          OBJASNIENIA.map(o => h(JakKarta, {o}))
        )
      : q.has('skad')
      ? h(
          'div',
          {
            style:
              'position: relative; z-index: 1; display: grid; grid-template-columns: repeat(auto-fill, 384px); gap: 12px; padding: 12px; background: #e9dfc8'
          },
          TOWARY.map(towar => h(Skad, {towar}))
        )
      : ui.phase === 'start' || ui.phase === 'laczenie'
        ? h(Start, {onGraj: () => (ui.phase = 'laczenie')})
        : [h(Interfejs), h(Aktualizacja)]
})
app.mount('#app')
Object.assign(window, {ui, world, toast})

if (q.has('dymki')) {
  toast('Stacja gotowa', 'dobrze')
  toast('Tor może drogę tylko przeciąć, i to na wprost', 'zle')
  toast('Pani Halina z Kasy kupuje Bylejaków Drugi za 12 400 zł', 'info')
}
if (q.has('czat')) {
  addChat(7, 'Pani Halina z Kasy', 'Kto postawił krowę na moim torze pod Kozią Wólką?', 'pl', true)
  addChat(8, 'Semafor', 'jaką krowę', 'jp')
  addChat(1, 'Zwrotniczy', 'Ona tam stała od początku, to jest jej tor.', 'pl')
  ui.chatOpen = q.get('czat') === 'otwarty'
}
if (q.has('zaliczone'))
  setTimeout(
    () => {
      if (!ui.me) return
      if (poLiscie(q)) ui.me.cele = poZrobieniu(ui.me.cele)
      else Object.assign(ui.me, {goal: ui.me.goal + 1, money: ui.me.money + 300})
    },
    Number(q.get('zaliczone')) || 400
  )

// --- Nieruchome tło udające grę: teren z ziarna, obrócony jak kamera ---

const FARBY: Record<number, string> = {
  [Terrain.OCEAN]: '#1f6a9c',
  [Terrain.SEA]: '#3f9fc7',
  [Terrain.LAKE]: '#3f9fc7',
  [Terrain.RIVER]: '#3f9fc7',
  [Terrain.BEACH]: '#ecd9a8',
  [Terrain.GRASS]: '#8fbf4d',
  [Terrain.FIELD]: '#f2cf2e',
  [Terrain.FOREST]: '#5a9a45',
  [Terrain.HILL]: '#a9b45c',
  [Terrain.MOUNTAIN]: '#8d8690',
  [Terrain.PEAK]: '#f4f5fa'
}
const tlo = document.querySelector<HTMLCanvasElement>('#tlo')!
tlo.width = innerWidth
tlo.height = innerHeight
const ctx = tlo.getContext('2d')!
ctx.translate(innerWidth / 2, innerHeight / 2)
ctx.scale(1, 0.62)
ctx.rotate(-0.6)
const pole = 34
for (let y = -40; y < 40; y++) {
  for (let x = -40; x < 40; x++) {
    const wx = A.x + x
    const wy = A.y + y
    const pasek = (kolor: string, dy: number, wys: number): void => {
      ctx.fillStyle = kolor
      ctx.fillRect(x * pole, y * pole + dy, pole + 1, wys)
    }
    pasek(FARBY[world.kind(wx, wy)]!, 0, pole + 1)
    if (world.road(wx, wy)) pasek('#5d6674', 0, pole + 1)
    if (world.rail(wx, wy)) pasek('#4a3a2c', pole * 0.3, pole * 0.4)
  }
}
