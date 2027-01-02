import {chunkAt, distance, inWorld, type Point, tileKey, tileOf} from '../../shared/geo.ts'
import {type Msg, msg} from '../../shared/i18n/tlumacz.ts'
import {NAJDALEJ, PRZERWA_MS, UTKNIECIE_MS} from '../../shared/utkniecie.ts'
import {type Game, refuse} from '../game.ts'
import type {Player} from '../types.ts'
import {type Doer, tile} from './wejscie.ts'

/**
 * Postać wcisnęła się między ściany i nie ma jak wyjść. Serwer stawia ją w najbliższym miejscu, z którego da się dokądś
 * pójść. Odliczanie i długa przerwa pilnują, żeby nikt nie uciekał tak przed policją i nie skakał tak przez rzekę.
 */
interface Prosba {
  /** Gdzie stał, gdy poprosił: kto od tamtej pory poszedł, ten nie utknął */
  x: number
  y: number
  at: number
  /** Miejsce znalezione przez grę gracza, która zna też kontenery i ławki. Serwer i tak je sprawdza. */
  tam: Point | null
}
const wszystkie = new WeakMap<Game, Map<number, Prosba>>()
const prosby = (g: Game): Map<number, Prosba> => {
  let all = wszystkie.get(g)
  if (!all) wszystkie.set(g, (all = new Map()))
  return all
}

/** Tyle pól musi być wokół do obejścia, żeby to było wyjście, a nie następny zaułek */
const SWOBODA = 90
/** Krok dalej niż tyle od miejsca prośby odwołuje ją */
const RUSZYL = 0.6

/**
 * Jedno miejsce na powody, dla których postać stoi, choć wcale nie utknęła. Kto trzyma się krawędzi podnoszonego mostu
 * (`wisi`), ten czeka, aż most opadnie.
 */
function trzymaCos(p: Player & {wisi?: unknown}): Msg | null {
  if (p.wisi) return msg('Most odda cię, kiedy opadnie. Na razie podziwiaj widok.')
  if (p.wanted) return msg('Policja słyszała już tę wymówkę. Najpierw mandat.')
  if (p.riding !== null || p.auto !== null || p.statek !== null) return 'Najpierw trzeba wysiąść.'
  return null
}

/** Czy da się tam stanąć i pójść dalej; pola raz obejrzane nie liczą się od nowa dla sąsiada */
function wolne(g: Game, x: number, y: number, znane: Map<number, boolean>): boolean {
  const stanie = (px: number, py: number): boolean => g.canStand(px + 0.5, py + 0.5) && !g.world.blocked(px, py)
  if (!inWorld(x, y) || !stanie(x, y)) return false
  const juz = znane.get(tileKey(x, y))
  if (juz !== undefined) return juz
  const start = tileKey(x, y)
  const pola = new Set([start])
  for (const key of pola) {
    if (pola.size >= SWOBODA) break
    const p = tileOf(key)
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const)
      if (inWorld(p.x + dx, p.y + dy) && stanie(p.x + dx, p.y + dy)) pola.add(tileKey(p.x + dx, p.y + dy))
  }
  const ok = pola.size >= SWOBODA
  for (const key of pola) znane.set(key, ok)
  return ok
}

/** Najbliższe pole, z którego da się dokądś pójść; null, gdy w zasięgu takiego nie ma */
export function wyjscie(g: Game, p: Player, tam: Point | null): Point | null {
  const znane = new Map<number, boolean>()
  const {explored} = g.sessions.get(p.id)!
  const dobre = (x: number, y: number): boolean => explored.has(chunkAt(x, y)) && wolne(g, x, y, znane)
  if (tam && distance(tam.x + 0.5, tam.y + 0.5, p.x, p.y) <= NAJDALEJ && dobre(tam.x, tam.y)) return tam
  const pola: {x: number; y: number; far: number}[] = []
  const [cx, cy] = [Math.floor(p.x), Math.floor(p.y)]
  for (let x = cx - NAJDALEJ; x <= cx + NAJDALEJ; x++)
    for (let y = cy - NAJDALEJ; y <= cy + NAJDALEJ; y++) {
      const far = distance(x + 0.5, y + 0.5, p.x, p.y)
      // Bliżej niż dwa pola to ten sam zaułek
      if (far <= NAJDALEJ && far >= 1.5) pola.push({x, y, far})
    }
  return pola.sort((a, b) => a.far - b.far).find(q => dobre(q.x, q.y)) ?? null
}

export const doUtkniecie: Doer = (g, p, a) => {
  if (a.t !== 'utkniecie') return undefined
  if (a.nie === true) {
    prosby(g).delete(p.id)
    return {ok: true}
  }
  const powod = trzymaCos(p)
  if (powod) return refuse(powod)
  const wolno = g.sessions.get(p.id)!.ready.get('utkniecie') ?? 0
  if (wolno > g.time) return refuse(msg('Ta pomoc wraca za {n} min.', {n: Math.ceil((wolno - g.time) / 60_000)}))
  prosby(g).set(p.id, {x: p.x, y: p.y, at: g.time + UTKNIECIE_MS, tam: a.x === undefined ? null : tile(a.x, a.y)})
  return {ok: true}
}

/** Raz na sekundę: komu minęło odliczanie, ten wychodzi z zaułka */
export function stepUtkniecia(g: Game): void {
  for (const [id, prosba] of prosby(g)) {
    const p = g.sessions.get(id)?.player
    if (!p || trzymaCos(p) || distance(p.x, p.y, prosba.x, prosba.y) > RUSZYL) {
      prosby(g).delete(id)
      if (p) g.toast(p, 'Ruch wrócił, więc pomoc wraca do pudełka.')
      continue
    }
    if (prosba.at > g.time) continue
    prosby(g).delete(id)
    const tam = wyjscie(g, p, prosba.tam)
    if (!tam) {
      g.toast(p, 'W pobliżu nie ma ani kawałka wolnej ziemi. Spróbuj podejść choć trochę.', 'zle')
      continue
    }
    g.ready(p, 'utkniecie', PRZERWA_MS)
    g.teleport(p, tam.x + 0.5, tam.y + 0.5)
    g.toast(p, 'Hop! Stoisz na wolnym miejscu.', 'dobrze')
  }
}
