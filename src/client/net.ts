import {io, type Socket} from 'socket.io-client'
import * as parser from 'socket.io-msgpack-parser'
import {consistOf} from '../shared/consist.ts'
import type {Dir} from '../shared/geo.ts'
import {lang, msg, tr} from '../shared/i18n/tlumacz.ts'
import {doPola, type Motion, poseAt, roomAhead} from '../shared/motion.ts'
import type {ClientEvents, Drive, Profile, ServerEvents, SocketEvents, TrainInfo} from '../shared/protocol.ts'
import {gora} from '../shared/wiadukty.ts'
import {bytes, openChunk, readWire} from '../shared/wire.ts'
import {banerySieZmienily} from './banery.ts'
import {koniecMisji} from './misje.ts'
import {announce, bite, endRace, lostRod, party, setRace} from './party.ts'
import {act, actions, addChat, openPanel, phone, tabor, toast, ui} from './state.ts'
import {trop} from './trop.ts'
import {poznaj, profile, przebrana, secretKey} from './profile.ts'
import {fazaPo, WERSJA, zapowiedzNowa} from './wersja.ts'
import {type RailTrain, world} from './world.ts'
import {odKogo} from './zaproszenie.ts'
import {niebo} from './zywioly.ts'

let socket: Socket<SocketEvents, ClientEvents> | null = null

/** Trwa logowanie: serwer może rozłączyć tę kartę, bo za chwilę wejdzie z niej inna postać */
export const swap = {on: false}

const unknownPlayers = new Set<number>()
const unknownTrains = new Set<number>()
const unknownAutos = new Set<number>()
const unknownStatki = new Set<number>()
let asking = 0

/** Pyta o wszystkich nieznajomych naraz, żeby tłum na horyzoncie nie zamienił się w setkę pytań */
function askWho(): void {
  if (asking || (!unknownPlayers.size && !unknownTrains.size && !unknownAutos.size && !unknownStatki.size)) return
  asking = window.setTimeout(() => {
    asking = 0
    // Część przyszła tymczasem razem z kawałkiem mapy, na którym stoi
    const obcy = (ids: Set<number>, znani: ReadonlyMap<number, unknown>): number[] => [...ids].filter(id => !znani.has(id))
    socket?.emit(
      'kto',
      obcy(unknownPlayers, world.players),
      obcy(unknownTrains, world.trains),
      obcy(unknownAutos, world.autos),
      obcy(unknownStatki, world.statki)
    )
    unknownStatki.clear()
    unknownAutos.clear()
    unknownPlayers.clear()
    unknownTrains.clear()
  }, 60)
}

/** Nowy ruch z serwera. Różnica między tym, co widać, a tym, co przyszło, rozchodzi się płynnie. */
function updateTrain(id: number, motion: Motion): void {
  const known = world.moving.get(id)
  if (!world.trains.has(id)) unknownTrains.add(id)
  if (!known) {
    world.moving.set(id, {id, motion, lag: 0})
    return
  }
  const shown = poseAt(known.motion, known.lag)
  const now = poseAt(motion)
  const dx = now.x - shown.x
  const dy = now.y - shown.y
  const apart = Math.hypot(dx, dy)
  const sameWay = Math.cos(now.angle - shown.angle) > 0
  known.motion = motion
  // Zmiana kabiny albo laweta to nowe miejsce, a nie poprawka
  known.lag = apart > 3 || !sameWay ? 0 : apart * Math.sign(dx * Math.cos(now.angle) + dy * Math.sin(now.angle))
}

const TEXT = new TextDecoder()
const handlers = new Map<string, (...args: never[]) => void>()
const on = <K extends keyof ServerEvents>(name: K, run: ServerEvents[K]): void => void handlers.set(name, run)

on('pola', tiles => world.setTiles(tiles))
on('dzialki', plots => world.setPlots(plots))
on('budynek', b => world.putBuilding(b))
on('bez-budynku', id => world.removeBuilding(id))
on('szambo', ({dom, szambo}) => world.putSzambo(dom, szambo))
on('ladowarka', ({id, stan}) => world.putLadowarka(id, stan))
on('zbiornik', (id, sztuk) => world.putZbiornik(id, sztuk))
on('stacja', station => world.putStation(station))
on('bez-stacji', id => world.removeStation(id))
on('przejazd', c => world.putCrossing(c))
on('bez-przejazdu', (x, y) => world.removeCrossing(x, y))
on('przeszkoda', o => world.putObstacle(o))
on('bez-przeszkody', (x, y) => world.removeObstacle(x, y))
on('pociagi', trains => world.putTrains(trains))
on('bez-pociagu', id => world.removeTrain(id))
on('tabor', id => {
  tabor.id = id
  tabor.zmiana++
})
on('gracze', players => world.putPlayers(players))
on('bez-gracza', id => world.removePlayer(id))
on('miasta', towns => world.putTowns(towns))
on('nazwy', places => world.emit('places', places))
on('bez-miasta', (id, into) => world.removeTown(id, into))
on('odkryte', chunks => {
  for (const key of chunks) world.explored.add(key)
  world.emit('plots')
})
on('ja', patch => {
  if (ui.me) Object.assign(ui.me, patch)
  if (patch.x !== undefined && patch.y !== undefined) world.emit('moved', patch.x, patch.y, patch.z)
})
on('efekt', effect => world.emit('effect', effect))
on('dymek', ({text, tone, baner, szambo: dom, szkody, kurs}) =>
  toast(
    text,
    tone,
    baner !== undefined
      ? {napis: tr('Pokaż'), run: () => openPanel({kind: 'baner', id: baner})}
      : dom !== undefined
        ? {napis: tr('Posprzątaj'), run: () => void act({t: 'sprzataj-szambo', dom})}
        : szkody
          ? {napis: tr('Do naprawy'), run: () => openPanel({kind: 'szkody'})}
          : kurs !== undefined
            ? {napis: tr('Kurs'), run: () => openPanel({kind: 'pociag', id: kurs, karta: 'kurs'})}
            : undefined
  )
)
on('banery', banerySieZmienily)
on('czat', addChat)
on('online', n => (ui.online = n))
on('megafon', announce)
on('nazwij', town => (trop.nazwij = {town, until: null}))
on('kompas', at => (trop.znajomy = at))
on('znak', (id, at) => {
  const f = phone.state?.friends.find(z => z.id === id)
  if (f) f.znak = at ?? undefined
})
on('powrot', co => (ui.powrot = co))
on('wydarzenie', event => (party.event = event))
on('zywiol', stan => (niebo.stan = stan))
on('wyscig', setRace)
on('koniec-wyscigu', endRace)
on('misja', koniecMisji)
on('branie', bite)
on('bez-wedki', lostRod)
on('ziemia', parcels => world.putParcels(parcels))
on('most', b => world.putBridge(b))
on('bez-mostu', id => world.removeBridge(id))
on('wezel', w => world.putWezel(w))
on('bez-wezla', id => world.removeWezel(id))
on('wiadukt', w => world.putWiadukt(w))
on('bez-wiaduktu', id => world.removeWiadukt(id))
on('semafor', s => world.putSignal(s))
on('bez-semafora', (x, y, dir) => world.removeSignal(x, y, dir))
on('tasmy', tasmy => world.putTasmy(tasmy))
on('bez-tasm', tiles => world.removeTasmy(tiles))
on('przewoz', p => world.putPrzewoz(p))
on('bez-przewozu', id => world.removePrzewoz(id))
on('ruszyly', ladunki => world.ruszyly(ladunki))
on('auta', autos => world.putAutos(autos))
on('bez-auta', id => world.removeAuto(id))
on('odsniezone', tiles => world.plow(tiles))
on('statki', statki => world.putStatki(statki))
on('bez-statku', id => world.removeStatek(id))
on('ozdoby', ozdoby => world.putOzdoby(ozdoby))
on('bez-ozdoby', id => world.removeOzdoba(id))
on('sms', (sms, from) => {
  phone.state?.sms.push(sms)
  phone.ring?.(sms, from)
})
on('telefon', state => (phone.state = state))
on('wylogowano', () => swap.on || enterAgain())

function move(data: Uint8Array): void {
  const steps = readWire(data, world.mapa)
  for (const p of steps.players) {
    const w = world.players.get(p.id)
    if (!w) {
      unknownPlayers.add(p.id)
      continue
    }
    // Własną postać prowadzi klawiatura
    if (p.id === ui.me?.id) continue
    // Na pokładzie w rejsie kroki liczą się od środka statku
    if (w.info.na) {
      w.info.na = {u: p.x, v: p.y}
      w.run = p.run
      continue
    }
    w.tx = p.x
    w.ty = p.y
    w.run = p.run
    w.moving = true
  }
  for (const a of steps.autos) {
    const known = world.autos.get(a.id)
    if (known) Object.assign(known, {tx: a.x, ty: a.y, tangle: a.angle, v: a.v})
    else unknownAutos.add(a.id)
  }
  for (const s of steps.statki) {
    const known = world.statki.get(s.id)
    if (known) Object.assign(known, {tx: s.x, ty: s.y, tangle: s.angle, v: s.v})
    else unknownStatki.add(s.id)
  }
  for (const t of steps.trains) updateTrain(t.id, t.motion)
  askWho()
}

/** Kawałki mapy i zdarzenia, które przyszły za nimi, w kolejności z serwera */
const kolejka: (() => void)[] = []
/** Tyle milisekund z klatki wolno na nie wydać: cała kolumna miasta naraz to ponad sto */
const NA_KLATKE = 4

function rozladuj(until: number): void {
  while (kolejka.length) {
    kolejka.shift()!()
    if (performance.now() > until) break
  }
}

let wczesniej = 0

function wpusc(): void {
  const teraz = performance.now()
  // Wolny komputer rysuje rzadko, a zdarzeń przychodzi tyle samo, więc bez tego kolejka rosłaby bez końca
  const klatka = Math.min(300, teraz - wczesniej)
  wczesniej = teraz
  try {
    rozladuj(teraz + Math.max(NA_KLATKE, klatka * 0.2) * (1 + kolejka.length / 50))
  } finally {
    // Jedno zepsute zdarzenie nie może zatrzymać następnych
    if (kolejka.length) requestAnimationFrame(wpusc)
  }
}

function ustaw(...zadania: (() => void)[]): void {
  // Karta w tle nie rysuje klatek, więc nie miałby kto wpuszczać
  if (document.hidden) {
    rozladuj(Infinity)
    for (const zadanie of zadania) zadanie()
    return
  }
  if (!kolejka.length) {
    wczesniej = performance.now()
    requestAnimationFrame(wpusc)
  }
  kolejka.push(...zadania)
}

function zdarzenia(pack: Uint8Array): void {
  for (const [name, ...args] of JSON.parse(TEXT.decode(bytes(pack))) as [string, ...never[]][]) handlers.get(name)?.(...args)
}

const said = (): Profile => ({name: profile.name, look: {...profile.look}, country: profile.country})

export function connect(): void {
  if (socket) return
  ui.phase = 'laczenie'
  const s: Socket<SocketEvents, ClientEvents> = io({
    transports: ['websocket'],
    parser,
    auth: {wersja: WERSJA, jezyk: lang()},
    reconnectionDelay: 400,
    reconnectionDelayMax: 4000
  })
  socket = s

  s.on('connect', () => s.emit('wejdz', secretKey(), {...said(), edited: przebrana(), od: odKogo()}))
  s.on('disconnect', reason => {
    rozladuj(Infinity)
    if (swap.on || reason === 'io client disconnect') return
    ui.phase = fazaPo(ui.phase, 'zerwane')
    // Serwer rozłącza sam tylko wtedy, gdy ta sama osoba weszła z innej karty: ponowne łączenie wyrzuciłoby tamtą
    if (reason === 'io server disconnect') toast(msg('Gra działa w innym oknie. Odśwież, żeby wrócić tutaj.'), 'zle')
  })

  s.on('aktualizacja', () => (ui.phase = fazaPo(ui.phase, 'zapowiedz')))
  s.on('nowa-wersja', zajawka => {
    // Dalsze dobijanie się nic by nie dało: serwer przyjmie tę kartę dopiero po odświeżeniu
    s.disconnect()
    zapowiedzNowa(zajawka)
    ui.phase = fazaPo(ui.phase, 'inna-wersja')
  })
  s.on('witaj', welcome => {
    kolejka.length = 0
    world.reset(welcome.seed)
    for (const key of welcome.explored) world.explored.add(key)
    world.putTowns(welcome.towns)
    ui.clockShift = welcome.time - Date.now()
    ui.me = welcome.me
    // Serwer pamięta, co się naprawdę ma w szafie
    poznaj(welcome.profile, welcome.me.level)
    ui.online = welcome.online
    party.event = welcome.event
    niebo.stan = welcome.zywioly
    party.race = party.rod = null
    ui.phase = fazaPo(ui.phase, 'witaj')
    world.emit('moved', welcome.me.x, welcome.me.y, welcome.me.z)
  })
  s.on('kawalki', (chunks, center) => {
    world.center = center
    ustaw(...chunks.map(chunk => () => world.addChunk(openChunk(chunk))))
  })
  s.on('takt', (motion, packs) => {
    // Zdarzenie może dotyczyć kawałka, który jeszcze czeka. Ruch czekać nie może, bo szarpnąłby pociągiem.
    if (kolejka.length) ustaw(...packs.map(pack => () => zdarzenia(pack)))
    else packs.forEach(zdarzenia)
    if (motion) move(motion)
  })
}

/** Wchodzi do gry jeszcze raz tym samym kluczem. Bez `always` tylko wtedy, gdy po drodze zerwało połączenie. */
export function enterAgain(always = true): void {
  if (!socket || ui.phase === 'nowa-wersja' || (!always && socket.connected)) return
  if (always) {
    // Ubranie z tej karty należało do poprzedniej postaci, a poziom i cel nowej to nie jest awans
    profile.edited = false
    ui.me = null
  }
  socket.disconnect().connect()
}

actions.act = action =>
  new Promise(resolve => {
    if (!socket?.connected) {
      resolve({ok: false, error: msg('Brak połączenia z serwerem')})
      return
    }
    socket.timeout(6000).emit('zrob', action, (error, result) => resolve(error ? {ok: false, error: msg('Serwer nie odpowiada')} : result))
  })
actions.honk = () => void socket?.emit('trab')
actions.chat = text => void socket?.emit('napisz', text)

export const sendWalk = (x: number, y: number, run: boolean): void => void socket?.volatile.emit('idz', x, y, run)
export const sendAuto = (x: number, y: number, angle: number, v: number): void => void socket?.volatile.emit('kieruj', x, y, angle, v)
export const sendDrive = (drive: Drive): void => void socket?.emit('jedz', drive)
export const sendProfile = (): void => void socket?.emit('profil', said())

/** Tory i drogi w kawałkach poza okolicą, na mapę */
export const askMap = (chunks: number[]): Promise<[number, Uint8Array][]> =>
  new Promise(resolve => {
    if (socket?.connected) socket.emit('mapa', chunks, list => resolve(list.map(([key, flags]) => [key, bytes(flags)])))
    else resolve([])
  })

/** Długość składu zmienia się tylko razem z opisem pociągu, a pyta o nią każdy przejazd */
const dlugosci = new WeakMap<TrainInfo, number>()
function dlugosc(id: number): number {
  const info = world.trains.get(id)
  // O nieznajomym nie wiadomo nic, ale serwer przysyła za czołem niewiele więcej drogi, niż zajmują wagony
  if (!info) return Infinity
  let n = dlugosci.get(info)
  if (n === undefined) dlugosci.set(info, (n = consistOf(info.cars, info.layer).length))
  return n
}

/** Ile pól dzieli przejazd od najbliższego pociągu, który do niego jedzie; 0 = na przejeździe jest jeszcze choć jeden wagon */
export function trainNear(x: number, y: number): number {
  let best = Infinity
  const nad = world.wiadukt(x, y)
  for (const {id, motion} of world.moving.values()) {
    // Autobus sam czeka przed rogatkami, więc nikt ich dla niego nie zamyka
    if (motion.szlak) continue
    // Kto jedzie wiaduktem nad drogą, temu przejazd pod spodem nie wadzi
    const gorna = nad && ((d: Dir | undefined) => d !== undefined && gora(nad, world.trains.get(id)?.layer ?? 'rail', d))
    best = Math.min(best, doPola(motion, dlugosc(id), x, y, gorna))
  }
  return best
}
export const pathLeft = (t: RailTrain): number => roomAhead(t.motion)
