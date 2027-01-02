// Easter eggi z dziennika bez serwera: makieta, a na niej jedna scenka w wybranej chwili. Parametry makiety plus:
//   ?scenka=kaczki-gesiego   &chwila=4 (sekundy od początku, od tej chwili czas płynie)   &etap=1
//   ?czeka=12 (tylu podróżnych na peronie)   ?stacja=najblizsza|numer   ?sx=&sy= (miejsce)
import './makieta.ts'
import {DEFAULT_HUMAN} from '../src/shared/ludzie.ts'
import type {Me, PlayerInfo} from '../src/shared/protocol.ts'
import {pelnia, type Scenka, type ScenkaCo} from '../src/shared/sekrety/scenki.ts'
import {signalKey} from '../src/shared/semafory.ts'
import {sekretyRuchu} from '../src/client/cechy/sekrety-ruch.ts'
import type {Diorama, Frame} from '../src/client/render/diorama.ts'
import type {Stage} from '../src/client/render/stage.ts'
import {ui} from '../src/client/state.ts'
import {world} from '../src/client/world.ts'

const q = new URLSearchParams(location.search)
const num = (name: string, fallback: number): number => (q.has(name) ? Number(q.get(name)) : fallback)
type Makieta = {view: Diorama; stage: Stage; ready: boolean}
const host = window as unknown as {makieta?: Makieta; sekrety?: object}

const NA_PERONIE: ReadonlySet<string> = new Set([
  ...(['lezaki-na-peronie', 'fala-na-peronie', 'jednak-zdazyl', 'goni-pociag', 'babcia-z-lodowka', 'do-koluszek'] as const),
  ...(['czeka-na-tramwaj', 'pan-z-laptopem', 'krowa-pasazerka', 'krowa-wysiada', 'dzik-z-walizka'] as const),
  ...(['trzy-co-do-sekundy', 'ochlapani', 'potancowka'] as const)
])
const Z_POCIAGIEM: ReadonlySet<string> = new Set([
  'cyberklocek-caly',
  'kot-na-dachu',
  'mis-pasazer',
  'drezyna-ekspres',
  'rytm-trabienia',
  'salut'
])
const Z_GRACZEM: ReadonlySet<string> = new Set(['golab-na-glowie', 'zywy-pomnik', 'gazeta-na-drzemke'])

function start({view, stage}: Makieta): void {
  const {self} = view.people
  const co = (q.get('scenka') ?? 'kaczki-gesiego') as ScenkaCo
  ui.phase = 'gra'
  ui.me = {
    id: 1,
    name: 'Ja',
    x: self.x,
    y: self.y,
    riding: null,
    auto: null,
    statek: null,
    orders: [],
    pocket: {},
    album: [],
    gears: [],
    items: {},
    stats: {}
  } as unknown as Me
  const [x, y] = [num('sx', self.x), num('sy', self.y)]
  // Gracz stoi tam, gdzie patrzy kamera, ale tylko przy scenkach, które go potrzebują
  if (Z_GRACZEM.has(co)) world.putPlayers([{id: 1, name: 'Ja', look: DEFAULT_HUMAN, level: 3, x, y, riding: null} as unknown as PlayerInfo])
  const blisko = <T extends {x: number; y: number}>(list: Iterable<T>): T | undefined =>
    [...list].sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0]
  const stacja = blisko([...world.stations.values()].filter(s => s.layer === (q.get('warstwa') ?? 'rail')))
  const czeka = num('czeka', NA_PERONIE.has(co) ? 8 : 0)
  if (stacja && czeka) stacja.waiting = [[stacja.id, czeka]]
  const pociagi = [...world.trains.keys()].flatMap(id => {
    const s = view.trains.spot(id)
    return s ? [{id, x: s.x, y: s.y}] : []
  })
  const pociag = blisko(pociagi)
  const semafor = blisko([...world.signals.values()])
  const kat = (num('kat', 20) * Math.PI) / 180
  const pod = {ref: undefined as number | undefined, x, y}
  if (NA_PERONIE.has(co) && stacja) Object.assign(pod, {ref: stacja.id, x: stacja.x + 0.5, y: stacja.y + 0.5})
  else if (Z_POCIAGIEM.has(co) && pociag) Object.assign(pod, {ref: pociag.id, x: pociag.x, y: pociag.y})
  else if (Z_GRACZEM.has(co)) Object.assign(pod, {ref: 1})
  else if (co === 'semafor-dyskoteka' && semafor)
    Object.assign(pod, {ref: signalKey(semafor.x, semafor.y, semafor.dir), x: semafor.x + 0.5, y: semafor.y + 0.5})
  const dlugo = num('dlugo', 90) * 1000
  const chwila = num('chwila', 3) * 1000
  const tor: Scenka['tor'] =
    co === 'kaczki-gesiego' || co === 'jez-ze-stopem'
      ? [
          [x - Math.cos(kat) * 0.95, y - Math.sin(kat) * 0.95],
          [x + Math.cos(kat) * 0.95, y + Math.sin(kat) * 0.95]
        ]
      : co === 'lis-detektyw'
        ? Array.from({length: 11}, (_, i) => [x + Math.cos(kat) * (i - 2), y + Math.sin(kat) * (i - 2)] as const)
        : co === 'latarnik-we-mgle'
          ? [
              [x - Math.cos(kat) * 4, y - Math.sin(kat) * 4],
              [x, y]
            ]
          : co === 'odlot-z-parasolem'
            ? [
                [x, y],
                [x + Math.cos(kat) * 6.5, y + Math.sin(kat) * 6.5]
              ]
            : [[pod.x + Math.cos(kat) * 1.6, pod.y + Math.sin(kat) * 1.6]]
  const cecha = sekretyRuchu({scene: stage.scene, view, self})
  let time = 1e9
  // Wilk wyje tylko w pełnię, a wtedy księżyc jest większy
  if (co === 'wilk-czy-york') while (!pelnia(time)) time += 60_000
  const od = time - chwila
  const s = {
    nr: 1,
    co,
    los: num('los', 4242),
    kat,
    tor,
    ...pod,
    ...(pociag && {pociag: pociag.id}),
    od,
    do: od + dlugo,
    ...(q.has('etap') && {etap: num('etap', 1), zmiana: time - num('odetapu', 1) * 1000})
  } as Scenka
  let last = performance.now()
  const wystaw = (zmiana: Partial<Scenka> = {}): void => cecha.effect!({t: 'scenka', s: Object.assign(s, zmiana)})
  /** Od tej sekundy, na świeżo: nowy numer, więc dźwięki i dymki też zaczynają od nowa */
  const przewin = (sek: number): void => {
    time = od + sek * 1000
    wystaw({nr: s.nr + 1, do: od + dlugo})
    cecha.effect!({t: 'scenka', s: {...s, nr: s.nr - 1, do: 0}})
  }
  wystaw()
  if (co === 'gazeta-na-drzemke') setTimeout(() => world.emit('effect', {t: 'gest', player: 1, gesture: 'spi'}), 400)
  const tick = (): void => {
    const now = performance.now()
    const dt = Math.min(0.1, (now - last) / 1000)
    last = now
    if (q.get('zamroz') !== '1') time += dt * 1000
    const f: Frame = {dt, now, time, x: self.x, y: self.y, grow: Math.max(0.55, Math.min(2.3, stage.distance / 30)), riding: null, stage}
    cecha.update!(f)
    requestAnimationFrame(tick)
  }
  tick()
  Object.assign(host, {sekrety: {cecha, s, wystaw, przewin, pod, stacja, pociag, semafor}})
}

const wait = (): void => {
  if (host.makieta?.ready) start(host.makieta)
  else requestAnimationFrame(wait)
}
wait()
