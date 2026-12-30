import {distance, type Point, tileKey} from '../../shared/geo.ts'
import type {Trasa} from '../../shared/miasta.ts'
import {plotCorner} from '../../shared/ziemia.ts'
import type {Game} from '../game.ts'
import type {Player, Start} from '../types.ts'

/** Kto gdzie buduje i kto gdzie dopiero zacznie. Z tego wynika, czy w danej wsi jest jeszcze miejsce dla kogoś nowego. */

/** Tyle wolnego miejsca zostaje między liniami dwóch osób */
const ODSTEP = 40
/** Tak wielkimi kratkami liczy się, gdzie ktoś już coś postawił, i tyle kratek dookoła wsi ma być pustych */
const KRATKA = 16
const PUSTO = 2
/** W takich kwadratach leżą zajęte linie, żeby przy tysiącu osób nie przeglądać wszystkich */
const KWADRAT = 128

/** Kto niczego nie postawił, temu miejsce trzyma się dobę, a kto coś ma, temu tydzień */
const DOBA = 86_400_000
const TYDZIEN = 7 * DOBA
/** Spis liczy się od nowa raz na tyle; kto wejdzie w międzyczasie, ten jest do niego dopisywany */
const SPIS_MS = 3000

/** Prosta między dwiema wsiami */
type Odcinek = readonly [ax: number, ay: number, bx: number, by: number]
interface Zajety {
  kto: number
  o: Odcinek
}
interface Spis {
  at: number
  /** Kratka -> czyje rzeczy tu stoją; -1, gdy kilku osób */
  budowle: Map<number, number>
  linie: Map<number, Zajety[]>
}

const kratka = (x: number, y: number): number => tileKey(Math.floor(x / KRATKA), Math.floor(y / KRATKA))

/** Kwadraty, do których sięga linia razem z odstępem */
function kwadraty([ax, ay, bx, by]: Odcinek): number[] {
  const out: number[] = []
  const na = (v: number): number => Math.floor(v / KWADRAT)
  for (let x = na(Math.min(ax, bx) - ODSTEP); x <= na(Math.max(ax, bx) + ODSTEP); x++)
    for (let y = na(Math.min(ay, by) - ODSTEP); y <= na(Math.max(ay, by) + ODSTEP); y++) out.push(tileKey(x, y))
  return out
}

function dodaj(s: Spis, kto: number, o: Odcinek): void {
  for (const k of kwadraty(o)) {
    const list = s.linie.get(k)
    if (list) list.push({kto, o})
    else s.linie.set(k, [{kto, o}])
  }
}

const liniaPlanu = ({a, b}: Trasa): Odcinek => [a.x, a.y, b.x, b.y]
const liniaStartu = ({a, b}: Start): Odcinek => [...a, ...b]

const cosMa = (g: Game, p: Player): boolean =>
  [g.world.stops, g.world.estates, g.world.land].some(own => (own.get(p.id)?.size ?? 0) > 0)

const spisy = new WeakMap<Game, Spis>()
function spis(g: Game): Spis {
  const known = spisy.get(g)
  if (known && Math.abs(g.time - known.at) < SPIS_MS) return known
  const w = g.world
  const s: Spis = {at: g.time, budowle: new Map(), linie: new Map()}
  const add = ({x, y}: Point, owner: number): void => {
    const k = kratka(x, y)
    const old = s.budowle.get(k)
    if (old !== owner) s.budowle.set(k, old === undefined ? owner : -1)
  }
  for (const one of w.stations.values()) add(one, one.owner)
  for (const [owner, ids] of w.estates) for (const id of ids) add(w.buildings.get(id)!, owner)
  for (const [owner, plots] of w.land) for (const plot of plots) add(plotCorner(plot), owner)
  // Miejsca, w których ktoś dopiero zacznie: tam jeszcze nic nie stoi
  for (const p of w.players.values()) {
    if (!p.trasa && !p.start) continue
    if (!g.sessions.has(p.id) && g.time - p.seen > (cosMa(g, p) ? TYDZIEN : DOBA)) continue
    if (p.trasa) dodaj(s, p.id, liniaPlanu(p.trasa))
    if (p.start) dodaj(s, p.id, liniaStartu(p.start))
  }
  spisy.set(g, s)
  return s
}

/** Ktoś właśnie dostał swoje miejsce, a następna osoba może wejść w tej samej chwili */
export function zajmij(g: Game, kto: number, start: Start, trasa: Trasa): void {
  const s = spis(g)
  dodaj(s, kto, liniaPlanu(trasa))
  dodaj(s, kto, liniaStartu(start))
}

/** Jak daleko od punktu do odcinka */
function dokad(x: number, y: number, [ax, ay, bx, by]: Odcinek): number {
  const [dx, dy] = [bx - ax, by - ay]
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)))
  return distance(x, y, ax + dx * t, ay + dy * t)
}

/** Najmniejsza odległość między dwiema liniami; zero, gdy się krzyżują */
function miedzy(p: Odcinek, q: Odcinek): number {
  const strona = (o: Odcinek, x: number, y: number): number => Math.sign((o[2] - o[0]) * (y - o[1]) - (o[3] - o[1]) * (x - o[0]))
  if (strona(p, q[0], q[1]) !== strona(p, q[2], q[3]) && strona(q, p[0], p[1]) !== strona(q, p[2], p[3])) return 0
  return Math.min(dokad(p[0], p[1], q), dokad(p[2], p[3], q), dokad(q[0], q[1], p), dokad(q[2], q[3], p))
}

/** Czy w tym miejscu ktoś inny już buduje albo zaraz zacznie. `me` nie przeszkadza sam sobie. */
export function zajeteDla(g: Game, me: Player | null): (at: Point) => boolean {
  const {budowle, linie} = spis(g)
  const id = me?.id ?? null
  return ({x, y}) => {
    const [cx, cy] = [Math.floor(x / KRATKA), Math.floor(y / KRATKA)]
    for (let dx = -PUSTO; dx <= PUSTO; dx++)
      for (let dy = -PUSTO; dy <= PUSTO; dy++) {
        const owner = budowle.get(tileKey(cx + dx, cy + dy))
        if (owner !== undefined && owner !== id) return true
      }
    const near = linie.get(tileKey(Math.floor(x / KWADRAT), Math.floor(y / KWADRAT))) ?? []
    return near.some(({kto, o}) => kto !== id && dokad(x, y, o) < ODSTEP)
  }
}

/** Czy prosta między tymi miejscami omija z daleka linie wszystkich innych */
export function omijaInnych(g: Game, a: Point, b: Point): boolean {
  const {linie} = spis(g)
  const moja: Odcinek = [a.x, a.y, b.x, b.y]
  return kwadraty(moja).every(k => (linie.get(k) ?? []).every(({o}) => miedzy(o, moja) >= ODSTEP))
}
