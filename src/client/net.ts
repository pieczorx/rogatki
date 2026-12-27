import {io, type Socket} from 'socket.io-client'
import * as parser from 'socket.io-msgpack-parser'
import {tileKey} from '../shared/geo.ts'
import {distanceToTile, type Motion, poseAt, roomAhead} from '../shared/motion.ts'
import type {ClientEvents, Drive, ServerEvents} from '../shared/protocol.ts'
import {readWire} from '../shared/wire.ts'
import {actions, addChat, toast, ui} from './state.ts'
import {profile, secretKey} from './profile.ts'
import {type RailTrain, world} from './world.ts'

let socket: Socket<ServerEvents, ClientEvents> | null = null

const unknownPlayers = new Set<number>()
const unknownTrains = new Set<number>()
let asking = 0

/** Pyta o wszystkich nieznajomych naraz, żeby tłum na horyzoncie nie zamienił się w setkę pytań */
function askWho(): void {
  if (asking || (!unknownPlayers.size && !unknownTrains.size)) return
  asking = window.setTimeout(() => {
    asking = 0
    socket?.emit('kto', [...unknownPlayers], [...unknownTrains])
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

export function connect(): void {
  if (socket) return
  ui.phase = 'laczenie'
  const s: Socket<ServerEvents, ClientEvents> = io({transports: ['websocket'], parser, reconnectionDelay: 400, reconnectionDelayMax: 4000})
  socket = s

  s.on('connect', () => s.emit('wejdz', secretKey(), {name: profile.name, look: {...profile.look}}))
  s.on('disconnect', reason => {
    if (ui.phase === 'gra') ui.phase = 'rozlaczono'
    // Serwer rozłącza sam tylko wtedy, gdy ta sama osoba weszła z innej karty: ponowne łączenie wyrzuciłoby tamtą
    if (reason === 'io server disconnect') toast('Gra działa w innym oknie. Odśwież, żeby wrócić tutaj.', 'zle')
  })

  s.on('witaj', welcome => {
    world.reset(welcome.seed)
    for (const key of welcome.explored) world.explored.add(key)
    world.putTowns(welcome.towns)
    ui.me = welcome.me
    ui.online = welcome.online
    ui.phase = 'gra'
  })
  s.on('kawalek', chunk => world.addChunk(chunk))
  s.on('pola', tiles => world.setTiles(tiles))
  s.on('dzialki', plots => world.setPlots(plots))
  s.on('budynek', b => world.putBuilding(b))
  s.on('bez-budynku', id => world.removeBuilding(id))
  s.on('stacja', station => world.putStation(station))
  s.on('bez-stacji', id => world.removeStation(id))
  s.on('przejazd', c => world.putCrossing(c))
  s.on('bez-przejazdu', (x, y) => world.removeCrossing(x, y))
  s.on('przeszkoda', o => world.putObstacle(o))
  s.on('bez-przeszkody', (x, y) => world.removeObstacle(x, y))
  s.on('pociagi', trains => world.putTrains(trains))
  s.on('bez-pociagu', id => world.removeTrain(id))
  s.on('gracze', players => world.putPlayers(players))
  s.on('bez-gracza', id => world.removePlayer(id))
  s.on('miasta', towns => world.putTowns(towns))
  s.on('odkryte', chunks => {
    for (const key of chunks) world.explored.add(key)
    world.emit('plots')
  })
  s.on('ja', patch => {
    if (ui.me) Object.assign(ui.me, patch)
  })
  s.on('efekt', effect => world.emit('effect', effect))
  s.on('dymek', t => toast(t.text, t.tone))
  s.on('czat', addChat)
  s.on('online', n => (ui.online = n))
  s.on('ruch', data => {
    const steps = readWire(data)
    for (const p of steps.players) {
      if (p.id === ui.me?.id) continue
      const w = world.players.get(p.id)
      if (!w) {
        unknownPlayers.add(p.id)
        continue
      }
      w.tx = p.x
      w.ty = p.y
      w.run = p.run
      w.moving = true
    }
    for (const t of steps.trains) updateTrain(t.id, t.motion)
    askWho()
  })
}

actions.act = action =>
  new Promise(resolve => {
    if (!socket?.connected) {
      resolve({ok: false, error: 'Brak połączenia z serwerem'})
      return
    }
    socket.timeout(6000).emit('zrob', action, (error, result) => resolve(error ? {ok: false, error: 'Serwer nie odpowiada'} : result))
  })
actions.honk = () => void socket?.emit('trab')
actions.chat = text => void socket?.emit('napisz', text)

export const sendWalk = (x: number, y: number, run: boolean): void => void socket?.volatile.emit('idz', x, y, run)
export const sendDrive = (drive: Drive): void => void socket?.emit('jedz', drive)
export const sendProfile = (): void => void socket?.emit('profil', {name: profile.name, look: {...profile.look}})

/** Tory i drogi w kawałkach poza okolicą, na mapę */
export const askMap = (chunks: number[]): Promise<[number, Uint8Array][]> =>
  new Promise(resolve => {
    if (socket?.connected) socket.emit('mapa', chunks, resolve)
    else resolve([])
  })

/** Ile pól dzieli przejazd od najbliższego pociągu, który do niego jedzie; 0 = pociąg właśnie na nim stoi */
export function trainNear(x: number, y: number): number {
  let best = Infinity
  const key = tileKey(x, y)
  for (const t of world.moving.values()) best = Math.min(best, approach(t, key))
  return best
}

function approach({motion: m}: RailTrain, key: number): number {
  let {x, y} = m
  for (let i = 0; i <= m.dirs.length; i++) {
    if (tileKey(x, y) === key)
      return i <= m.seg ? (m.seg - i < 4 ? 0 : Infinity) : m.v > 0 || m.target > 0 ? Math.max(0, distanceToTile(m, i)) : Infinity
    const d = m.dirs[i]
    if (d === undefined) break
    x += [0, 1, 1, 1, 0, -1, -1, -1][d]!
    y += [-1, -1, 0, 1, 1, 1, 0, -1][d]!
  }
  return Infinity
}

export const pathLeft = (t: RailTrain): number => roomAhead(t.motion)
