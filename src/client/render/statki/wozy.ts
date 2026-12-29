import {Matrix4, Quaternion, type Scene, Vector3} from 'three'
import type {StatekType} from '../../../shared/catalog/statki.ts'
import {consistOf} from '../../../shared/consist.ts'
import {type Dir, DX, DY, opposite, type Point, SIDES} from '../../../shared/geo.ts'
import {posesBehind} from '../../../shared/motion.ts'
import {miejscaAut, type NaPokladzie} from '../../../shared/poklady.ts'
import type {StationInfo} from '../../../shared/protocol.ts'
import {dojazdDo, przejscie} from '../../../shared/przystanki.ts'
import {hash} from '../../../shared/random.ts'
import {world} from '../../world.ts'
import {podKolem} from '../auta/flota.ts'
import {Kopie} from '../kopie.ts'
import {CAR_VARIANTS, yardShape} from '../models/cars.ts'

const {atan2, cos, exp, hypot, max, min, PI, sin} = Math

/** Co tyle pól stoi auto w kolejce, tak daleko od osi drogi i najwyżej tyle widać */
const ODSTEP = 0.62
const BOK = 0.21
const NAJWIECEJ = 14
/** Tyle miejsca wokół siebie potrzebuje auto gracza i każdy kawałek autobusu */
const SWOJE = 0.6
const GORA = new Vector3(0, 1, 0)
const JEDEN = new Vector3(1, 1, 1)

interface Kolejka {
  /** Środek drogi od pomostu w głąb lądu, co pole */
  droga: Point[]
  kiedy: number
  ile: number
  /** Ile aut już wjechało na prom: pierwsze w kolejce to zawsze to samo auto, dopóki nie odjedzie */
  odjechalo: number
  /** O ile kolejka stoi jeszcze za swoim miejscem */
  luka: number
}

/** Auta mieszkańców na pokładach i w kolejkach do ramp. Serwer zna tylko ich liczbę, a resztę wymyśla ekran. */
export class Wozy {
  readonly #scene: Scene
  readonly #kopie: (Kopie | undefined)[] = []
  readonly #kolejki = new Map<number, Kolejka>()
  readonly #m = new Matrix4()
  readonly #at = new Vector3()
  readonly #q = new Quaternion()

  constructor(scene: Scene) {
    this.#scene = scene
    world.on('station-gone', s => this.#kolejki.delete(s.id))
  }

  #postaw(co: number, x: number, y: number, z: number, kat: number, na?: Matrix4): void {
    const i = co % CAR_VARIANTS
    const kopie = (this.#kopie[i] ??= new Kopie(this.#scene, yardShape(i).build(), 8))
    this.#m.compose(this.#at.set(x, y, z), this.#q.setFromAxisAngle(GORA, -kat), JEDEN)
    kopie.add(na ? this.#m.premultiply(na) : this.#m)
  }

  /** `przod` to koniec promu, w którego stronę patrzą maski */
  naPokladzie(id: number, type: StatekType, ile: number, przod: 1 | -1, statek: Matrix4, gracze: readonly NaPokladzie[]): void {
    let n = 0
    for (const [i, m] of miejscaAut(type).entries()) {
      if (n >= ile) return
      if (gracze.some(o => Math.abs(o.u - m.u) < SWOJE && Math.abs(o.v - m.v) < SWOJE * 0.55)) continue
      n++
      const los = hash(id, i, 5)
      this.#postaw(hash(id, i, 9), m.u + ((los % 7) - 3) * 0.012, type.poklad!.h + 0.004, m.v, przod > 0 ? 0 : PI, statek)
    }
  }

  kolejka(s: StationInfo, ile: number, dt: number, now: number): void {
    let k = this.#kolejki.get(s.id)
    if (!k) this.#kolejki.set(s.id, (k = {droga: [], kiedy: -Infinity, ile, odjechalo: 0, luka: 0}))
    if (now - k.kiedy > 3000) Object.assign(k, {droga: drogaDo(s), kiedy: now})
    if (ile < k.ile) {
      k.odjechalo += k.ile - ile
      k.luka = min(5, k.luka + k.ile - ile)
    }
    k.ile = ile
    k.luka *= exp(-dt * 1.4)
    const zajete = obce(s)
    for (let i = 0; i < min(ile, NAJWIECEJ); i++) {
      const at = (i + k.luka) * ODSTEP
      const j = Math.floor(at)
      const [a, b] = [k.droga[j], k.droga[j + 1]]
      if (!a || !b) return
      const kat = atan2(a.y - b.y, a.x - b.x)
      const x = a.x + (b.x - a.x) * (at - j) - sin(kat) * BOK
      const y = a.y + (b.y - a.y) * (at - j) + cos(kat) * BOK
      if (zajete.some(o => hypot(o.x - x, o.y - y) < SWOJE)) continue
      this.#postaw(hash(s.id, i + k.odjechalo, 3), x, podKolem(x, y, kat, 0), y, kat)
    }
  }

  flush(): void {
    for (const k of this.#kopie) k?.flush()
  }
}

/** Auta graczy i autobusy w okolicy przystani. Kolejka zostawia im miejsce, bo sama jest tylko na ekranie. */
function obce(s: StationInfo): Point[] {
  const blisko = (o: Point, dalej = 0): boolean => hypot(o.x - s.x, o.y - s.y) < NAJWIECEJ * ODSTEP + 4 + dalej
  const out: Point[] = [...world.autos.values()].filter(a => blisko(a))
  for (const {id, motion} of world.moving.values()) {
    const t = world.trains.get(id)
    if (t?.layer !== 'bus') continue
    const {length} = consistOf(t.cars, 'bus')
    const [przod] = posesBehind(motion, 0, 1)
    if (przod && blisko(przod, length)) out.push(...posesBehind(motion, length, 0.4))
  }
  return out
}

/** Od rampy przez plac przystani i dalej ulicą, dopóki się nie rozwidli */
function drogaDo(s: StationInfo): Point[] {
  const srodek = ({x, y}: Point): Point => ({x: x + 0.5, y: y + 0.5})
  const out = przejscie(s).slice(1).map(srodek)
  let at = dojazdDo(s)
  let dir: Dir = s.side
  while (out.length < max(4, NAJWIECEJ * ODSTEP + 2)) {
    const mask = world.road(at.x, at.y)
    if (!mask) break
    out.push(srodek(at))
    const dalej: Dir[] = mask & (1 << dir) ? [dir] : SIDES.filter(d => mask & (1 << d) && d !== opposite(dir))
    if (dalej.length !== 1) break
    dir = dalej[0]!
    at = {x: at.x + DX[dir], y: at.y + DY[dir]}
  }
  return out
}
