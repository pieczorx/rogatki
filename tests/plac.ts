import type {Player, Station, Train} from '../src/server/types.ts'
import type {Store} from '../src/server/store.ts'
import {signalId} from '../src/server/world.ts'
import {type Dir, dirTo, type Point} from '../src/shared/geo.ts'
import {say} from '../src/shared/i18n/tlumacz.ts'
import type {Tryb} from '../src/shared/kursy.ts'
import type {Uklad} from '../src/shared/protocol.ts'
import type {Szyny} from '../src/shared/rail.ts'
import {TestGame} from './pomoc.ts'

/** Daleko od wsi, żeby nic nie wpływało na kursy */
const X = 3000
const Y = 3000

/** Tory i przystanki położone wprost na mapie, bez pytania o teren i pieniądze. Współrzędne liczą się od rogu placu. */
export class Plac extends TestGame {
  readonly p: Player

  constructor(seed = 1, store?: Store) {
    super(store, seed)
    this.p = this.join('ala')
    this.p.level = 30
    this.p.money = 1e8
  }

  /** Łamana przez podane punkty, także na skos */
  tor(punkty: readonly (readonly [number, number])[], {owner = this.p, layer = 'rail' as Szyny, drut = false} = {}): Point[] {
    const pola: Point[] = []
    for (const [i, [x, y]] of punkty.entries()) {
      const to = {x: X + x, y: Y + y}
      if (!i) pola.push(to)
      for (let at = pola.at(-1)!; at.x !== to.x || at.y !== to.y; at = pola.at(-1)!)
        pola.push({x: at.x + Math.sign(to.x - at.x), y: at.y + Math.sign(to.y - at.y)})
    }
    for (let i = 1; i < pola.length; i++) {
      const [a, b] = [pola[i - 1]!, pola[i]!]
      this.world.link(layer, a.x, a.y, dirTo(a.x, a.y, b.x, b.y)!)
    }
    for (const q of pola) {
      this.world.setTrackOwner(q.x, q.y, owner.id)
      if (drut) this.world.setTile('wire', q.x, q.y, 1)
    }
    this.game.network.joined(layer, pola)
    return pola
  }

  stop(name: string, x: number, y = 0, {owner = this.p, layer = 'rail' as Szyny, axis = 2 as Dir} = {}): Station {
    const s: Station = {
      id: this.world.newId(),
      name,
      layer,
      x: X + x,
      y: Y + y,
      axis,
      side: ((axis + 6) % 8) as Dir,
      level: 1,
      owner: owner.id,
      town: null,
      waiting: {},
      cargo: {}
    }
    this.world.addStation(s)
    return s
  }

  semafor(x: number, y: number, dir: Dir, owner = this.p): void {
    this.world.addSignal({id: signalId(X + x, Y + y, dir), x: X + x, y: Y + y, dir, owner: owner.id, red: false})
  }

  /** Pociąg z czołem na polu (x, y), ogonem na zachód */
  pociag(type: string, x: number, y = 0, {owner = this.p, layer = 'rail' as Szyny, name = 'Próbny'} = {}): Train {
    const t: Train = {
      id: this.world.newId(),
      name,
      owner: owner.id,
      layer,
      cars: [{type}],
      motion: {x: X + x - 4, y: Y + y, dirs: Array<Dir>(4).fill(2), seg: 4, d: 0.5, v: 0, target: 0, acc: 1, brake: 3},
      groups: [],
      driver: null,
      throttle: 0,
      steer: 0,
      stops: [],
      next: 0,
      route: [],
      status: 'stacja',
      waitUntil: 0,
      earned: 0
    }
    this.world.addTrain(t)
    return t
  }

  /** Kurs, który ułożyła gra; pyta tyle razy, ile trzeba */
  uloz(t: Train, p = this.p): Uklad | string {
    for (let i = 0; i < 2000; i++) {
      const wynik = this.do(p, {t: 'uloz-kurs', train: t.id})
      if (!wynik.pending) return wynik.uklad ?? say(wynik.powod!.text)
    }
    throw new Error('Układanie kursu nie ma końca')
  }

  /** Nazwy przystanków ułożonego kursu i jego tryb */
  nazwy(t: Train, p = this.p): string {
    const u = this.uloz(t, p)
    return typeof u === 'string' ? u : `${u.tryb}: ${u.stops.map(s => s.name).join(' ')}`
  }

  /** Jeden klik: gra układa kurs, a maszynista nim jeździ */
  sam(t: Train, p = this.p): void {
    const u = this.uloz(t, p)
    if (typeof u === 'string') throw new Error(u)
    this.do(p, {t: 'zatrudnij', train: t.id, stops: u.stops.map(s => s.id), tryb: u.tryb, auto: true})
  }

  zatrudnij(t: Train, stops: readonly Station[], tryb: Tryb = 'petla', p = this.p): void {
    this.do(p, {t: 'zatrudnij', train: t.id, stops: stops.map(s => s.id), tryb})
  }
}
