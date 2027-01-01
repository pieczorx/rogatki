import {BUILD_RANGE, trackLimits} from '../../shared/balance.ts'
import {chunkAt, type Dir, DIRS, dirsOf, opposite, type Point} from '../../shared/geo.ts'
import {say, tr} from '../../shared/i18n/tlumacz.ts'
import type {Layer, Szyny} from '../../shared/rail.ts'
import type {SignalInfo} from '../../shared/protocol.ts'
import {planLoop, SIGNAL_COST, signalKey} from '../../shared/semafory.ts'
import {odcinekZnaku, type PoleZnaku, ZNAK_COST} from '../../shared/strzalki.ts'
import {gruntPodTor, quoteLand} from '../../shared/ziemia.ts'
import {Shape} from '../render/kit.ts'
import {ARM_AT, directionSign, lightSignal, semaphoreArm, semaphoreMast} from '../render/models/signals.ts'
import type {Draft} from '../render/overlay.ts'
import {signalSpot} from '../render/signals.ts'
import {actions, facing, ui} from '../state.ts'
import {zl} from '../ui/slowa.ts'
import {world} from '../world.ts'
import {EMPTY, landTrouble, type Planner} from './plan.ts'

const RED = '#ff4b3e'
const maskAt = (p: Point): number => world.rail(p.x, p.y) || world.tram(p.x, p.y)

/** Najbliższe pole toru: w sam tor trudno trafić, zwłaszcza palcem */
function trackNear(at: Point): Point | null {
  let best: Point | null = null
  let near = 2.5
  for (let dy = -2; dy <= 2; dy++)
    for (let dx = -2; dx <= 2; dx++) {
      const p = {x: at.x + dx, y: at.y + dy}
      const far = Math.hypot(dx, dy)
      if (far >= near || !maskAt(p)) continue
      near = far
      best = p
    }
  return best
}

/** Semafor w całości, z opuszczonym ramieniem: taki stanie po kliknięciu */
export const post = (wire: boolean): Shape => (wire ? lightSignal() : new Shape().add(semaphoreMast()).add(semaphoreArm(), ...ARM_AT))

/** W którą stronę toru patrzy teraz semafor: ta z dwóch, która jest bliżej kierunku wybranego przez gracza */
export function signalDir(mask: number, wanted: Dir): Dir {
  const away = (d: Dir): number => Math.min((d - wanted + 8) % 8, (wanted - d + 8) % 8)
  return dirsOf(mask).toSorted((a, b) => away(a) - away(b))[0]!
}

/** Odwraca semafor pod wskaźnikiem */
export function turnSignal(at: Point | null): void {
  const p = at && trackNear(at)
  facing.dir = opposite(p ? signalDir(maskAt(p), facing.dir) : facing.dir)
}

/** Co ten znak zmieni: cały odcinek, a na nim to, co nie pozwala go postawić */
function odcinekPod(at: Point, dir: Dir): {pola: PoleZnaku[]; zle: string | null} {
  const layer: Szyny = world.rail(at.x, at.y) & (1 << dir) ? 'rail' : 'tram'
  const o = odcinekZnaku((x, y, d) => world.mask(layer, x, y, d), at.x, at.y, dir)
  if (!o) return {pola: [], zle: tr('Znak stoi przy torze, który biegnie dalej w obie strony')}
  // Tor bywa dłuższy niż to, co gracz ma wczytane: wtedy o końcu rozstrzygnie serwer
  if (o.slepy && o.konce.every(p => world.chunks.has(chunkAt(p.x, p.y))))
    return {pola: o.pola, zle: tr('Ten tor kończy się ślepo, więc nikt by z niego nie wrócił')}
  for (const p of o.pola)
    for (const d of DIRS)
      if (world.signals.get(signalKey(p.x, p.y, d))?.strzalka)
        return {pola: o.pola, zle: tr('Ten odcinek ma już swój znak. Żeby go odwrócić, najpierw go zburz.')}
  return {pola: o.pola, zle: null}
}

/** Co które pole odcinka pokazać strzałkę: na każdym zlałyby się w jedną kreskę */
const CO_ILE = 3

function planZnak(at: Point, dir: Dir, c: Parameters<Planner<'semafor'>>[1]): ReturnType<Planner<'semafor'>> {
  const spot = signalSpot(at.x, at.y, dir)
  const ghost: NonNullable<Draft['ghost']> = {
    key: 'znak-kierunku',
    shape: directionSign,
    x: spot.x,
    y: spot.z,
    z: spot.y,
    turn: spot.turn,
    bad: false
  }
  const {pola, zle} = odcinekPod(at, dir)
  const srodek = pola.findIndex(p => p.x === at.x && p.y === at.y)
  const ways = pola.filter((_, i) => (i - srodek) % CO_ILE === 0).map(({x, y, d}) => ({x, y, options: [d], chosen: d}))
  const bad = (error: string): ReturnType<typeof c.fail> => c.fail({ghost: {...ghost, bad: true}, ways}, error)
  if (world.wiadukt(at.x, at.y)) return bad(tr('Na wiadukcie i pod nim znak się nie zmieści'))
  if (dirsOf(maskAt(at)).length > 2) return bad(tr('Na zwrotnicy nie stanie. Postaw go na torze za nią.'))
  if (world.road(at.x, at.y)) return bad(tr('Na przejeździe stoją już rogatki'))
  if (zle) return bad(zle)
  if (world.signals.has(signalKey(at.x, at.y, dir))) return bad(tr('Tu stoi już semafor. Postaw znak pole dalej.'))
  if (!c.near(at, BUILD_RANGE)) return bad(tr('Za daleko, trzeba podejść bliżej'))
  const text = tr('Jeden kierunek na {n} {n|polu|polach|polach} · {cena:zl}', {n: pola.length, cena: ZNAK_COST})
  return {
    draft: {ghost, ways, text: {x: at.x, y: at.y, text, bad: false}},
    plan: {...EMPTY, cost: ZNAK_COST, length: pola.length},
    actions: [{t: 'semafor', x: at.x, y: at.y, dir, strzalka: true}]
  }
}

export const planSignal: Planner<'semafor'> = (tool, c) => {
  const at = trackNear(c.hover)
  if (!at)
    return c.fail(
      {cursor: {x: c.hover.x, y: c.hover.y, size: 1, color: RED}},
      tool.strzalka ? tr('Znak kierunku stoi przy torze') : tr('Semafor stoi przy torze')
    )
  const mask = maskAt(at)
  const dir = signalDir(mask, facing.dir)
  if (tool.strzalka) return planZnak(at, dir, c)
  const spot = signalSpot(at.x, at.y, dir)
  const wire = world.wire(at.x, at.y) !== 0
  const ghost: NonNullable<Draft['ghost']> = {
    key: `semafor${wire}`,
    shape: () => post(wire),
    x: spot.x,
    y: spot.z,
    z: spot.y,
    turn: spot.turn,
    bad: false
  }
  const ways = [{x: at.x, y: at.y, options: [dir], chosen: dir}]
  const bad = (error: string): ReturnType<typeof c.fail> => c.fail({ghost: {...ghost, bad: true}, ways}, error)
  if (world.wiadukt(at.x, at.y)) return bad(tr('Na wiadukcie i pod nim semafor się nie zmieści'))
  if (dirsOf(mask).length > 2) return bad(tr('Na zwrotnicy nie stanie. Postaw go pole wcześniej.'))
  if (world.road(at.x, at.y)) return bad(tr('Na przejeździe stoją już rogatki'))
  if (world.signals.has(signalKey(at.x, at.y, dir))) return bad(tr('W tę stronę już tu stoi. Obróć go.'))
  if (!c.near(at, BUILD_RANGE)) return bad(tr('Za daleko, trzeba podejść bliżej'))
  return {
    draft: {ghost, ways, text: {x: at.x, y: at.y, text: `${tr('Semafor')} · ${zl(SIGNAL_COST)}`, bad: false}},
    plan: {...EMPTY, cost: SIGNAL_COST},
    actions: [{t: 'semafor', x: at.x, y: at.y, dir}]
  }
}

/** Długość najdłuższego składu zna tylko serwer. Pyta się raz na kawałek linii, bo na sąsiednich polach jest taka sama. */
const KRATKA = 16
const znane = new Map<string, {at: number; pol: number}>()
const pytane = new Set<string>()
const sluchacze = new Set<() => void>()
export const onMijanka = (run: () => void): void => void sluchacze.add(run)

function trzebaPol(layer: Layer, {x, y}: Point): number {
  const key = `${layer} ${Math.floor(x / KRATKA)} ${Math.floor(y / KRATKA)}`
  const old = znane.get(key)
  if ((!old || performance.now() - old.at > 20_000) && !pytane.has(key)) {
    pytane.add(key)
    void actions.act({t: 'jaka-mijanka', layer, x, y}).then(wynik => {
      pytane.delete(key)
      znane.set(key, {at: performance.now(), pol: wynik.ok ? (wynik.pol ?? 0) : 0})
      if (wynik.ok && wynik.pol !== old?.pol) for (const run of sluchacze) run()
    })
  }
  return old?.pol ?? 0
}

export const planPassing: Planner<'mijanka'> = (_tool, c) => {
  const at = trackNear(c.hover) ?? c.hover
  const layer: Layer = world.rail(at.x, at.y) || !world.tram(at.x, at.y) ? 'rail' : 'tram'
  const trzeba = maskAt(at) ? trzebaPol(layer, at) : 0
  const loop = planLoop(world, layer, at.x, at.y, trackLimits(ui.me?.level ?? 1), trzeba)
  if (typeof loop === 'string' || !('path' in loop)) return c.fail({cursor: {x: at.x, y: at.y, size: 1, color: RED}}, say(loop))
  const {path, signals} = loop
  const land = quoteLand(world, ui.me?.id ?? 0, gruntPodTor(world, path))
  const bad = (error: string, badAt?: number): ReturnType<typeof c.fail> => c.fail({path: {tiles: path, bad: true, badAt}}, error)
  if (land.blocked !== null) return bad(tr('Nie na sprzedaż: {kto}', {kto: world.parcel(land.blocked)?.ownerName ?? ''}), land.at)
  const ciasno = landTrouble(land)
  if (ciasno) return bad(ciasno)
  if (!c.near(path[0]!) || !c.near(path.at(-1)!)) return bad(tr('Za daleko, trzeba podejść bliżej'))
  const fresh = signals.filter(s => !world.signals.has(signalKey(s.x, s.y, s.dir)))
  const cost = loop.cost - (signals.length - fresh.length) * SIGNAL_COST + land.cost
  const middle = path[Math.floor(path.length / 2)]!
  const wire = world.wire(at.x, at.y) !== 0
  const z = signalSpot(middle.x, middle.y, 0).y
  // Semafory tak samo wyglądają na każdej mijance o tym samym kształcie, więc jeden model starcza na wszystkie podglądy
  const model = (): Shape => {
    const all = new Shape()
    for (const s of signals) {
      const spot = signalSpot(s.x, s.y, s.dir)
      all.add(post(wire), spot.x - middle.x - 0.5, spot.y - z, spot.z - middle.y - 0.5, spot.turn)
    }
    return all
  }
  return {
    draft: {
      path: {tiles: path, bad: false},
      ghost: {
        key: `mijanka${wire}${signals.map(s => [s.x - middle.x, s.y - middle.y, s.dir]).join()}`,
        shape: model,
        x: middle.x + 0.5,
        y: middle.y + 0.5,
        z,
        turn: 0,
        bad: false
      },
      text: {x: middle.x, y: middle.y, text: tr('Mijanka na {n} {n|pole|pola|pól} · {cena:zl}', {n: loop.pol, cena: cost}), bad: false}
    },
    plan: {
      ...EMPTY,
      cost,
      length: path.length - 2,
      land: {cost: land.cost, plots: land.buy.length},
      ...(trzeba && {
        say:
          loop.pol < trzeba
            ? {
                text: tr('Za krótka: ma {a} {a|pole|pola|pól}, a najdłuższy skład tej linii potrzebuje {n}. Wskaż dłuższą prostą.', {
                  a: loop.pol,
                  n: trzeba
                }),
                good: false
              }
            : {text: tr('Zmieści się na niej najdłuższy skład tej linii.'), good: true}
      })
    },
    actions: [{t: 'tor', layer, path: path.map(p => [p.x, p.y])}, ...fresh.map(s => ({t: 'semafor' as const, x: s.x, y: s.y, dir: s.dir}))]
  }
}

/** Semafor na polu, które wskazuje burzący: najpierw znika on, a dopiero potem tor */
export const signalOn = (p: Point): SignalInfo | undefined =>
  DIRS.map(d => world.signals.get(signalKey(p.x, p.y, d))).find(s => s && world.moge(s.owner))
