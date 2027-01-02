import {Matrix4, type Scene} from 'three'
import type {Goods} from '../../shared/catalog/types.ts'
import type {AnimalLook} from '../../shared/characters.ts'
import {drogaPod, footAt} from '../../shared/drogi.ts'
import {smooth} from '../../shared/geo.ts'
import {hash} from '../../shared/random.ts'
import {czasDrogi, czasObrotu, dlugoscDrogi, type PrzewozInfo, type Ruszyl, TEMPO_TRAGARZA, UDZWIG} from '../../shared/transport.ts'
import {world} from '../world.ts'
import {Actor, type Doing} from './chars/actor.ts'
import type {Cast} from './chars/cast.ts'
import type {Crowd} from './chars/crowd.ts'
import {gotowa} from './chars/warsztat.ts'
import type {Zaloga} from './chars/zaloga.ts'
import {depthIn, HALF} from './models/nawierzchnie.ts'
import {footing} from './streets.ts'
import {type Baked, bake} from './vehicles/bryla.ts'
import {Fleet, STATE} from './vehicles/fleet.ts'
import {towarWozka, UCHWYT, wozek} from './vehicles/wozki.ts'

const {PI, atan2, exp, floor, hypot, min} = Math

/**
 * Brygada: zwierzaki w kamizelkach, każdy w innej czapce. Jest ich tylko tyle, bo każdy wygląd to osobna bryła w pamięci, a tu
 * ma być widać robotę, a nie modę. Nie ma żaby, która skacze, więc wysypałaby wózek, i bociana, który by się nie schylił.
 */
const BRYGADA: readonly AnimalLook[] = (
  [
    ['bobr', 0, 'kask', 'kamizelka'],
    ['borsuk', 1, 'kaszkiet', 'maszynista'],
    ['dzik', 2, 'bejsbolowka', 'kamizelka'],
    ['szop', 0, 'kask', 'maszynista'],
    ['zubr', 1, 'kask', 'kamizelka'],
    ['lis', 0, 'bejsbolowka', 'kamizelka'],
    ['rys', 2, 'kaszkiet', 'kamizelka'],
    ['kret', 0, 'kask', 'maszynista']
  ] as const
).map(([animal, fur, hat, outfit]) => ({animal, fur, hat, glasses: 'brak', outfit}))

/** Idzie prawą stroną, a każdy trochę inaczej, więc kilku na jednej trasie nie zlewa się w jednego */
const PRAWO = 0.17
const ROZRZUT = 0.08
/** Z takiego kawałka drogi przed sobą i za sobą liczy się średnia: kanciasta trasa robi się łagodna */
const LUK = 0.36
/** Od środka wózka do tego, kto go pcha, i o tyle każde z nich jest od środka trasy */
const ZA_WOZKIEM = 0.33
const POL = ZA_WOZKIEM / 2
/** Tyle pól za ścianą jeszcze idzie: wózek wjeżdża pierwszy, a człowiek dopiero za nim */
const W_SCIANE = POL + 0.04
/** Dalej od kamery człowiek z wózkiem ma parę pikseli */
const WIDAC = 90
/** O tyle później niż wózek znika w ścianie ten, kto go pcha */
const ZA_NIM_MS = (W_SCIANE / TEMPO_TRAGARZA) * 1000

interface Trasa {
  info: PrzewozInfo
  /** Środki pól i droga do każdego z nich od środka pierwszego */
  xs: Float32Array
  ys: Float32Array
  skad: Float32Array
  /** Od ściany do ściany, w polach i w milisekundach */
  long: number
  tam: number
  /** Po tylu milisekundach od wyjścia rusza z powrotem */
  powrot: number
}
interface Idzie {
  trasa: Trasa
  goods: Goods
  n: number
  t0: number
  /** O tyle w prawo od osi trasy */
  bok: number
  kto: number
  aktor: Aktor | null
  /** Ostatnio widać go było w drodze tam, z powrotem albo wcale */
  droga: 'tam' | 'zpowrotem' | null
  /** Wysokość człowieka i wózka; dochodzi płynnie, bo krawężnik to nie skocznia */
  y: number
  yw: number
}
interface Aktor {
  kto: number
  actor: Actor
  doing: Doing
  rece: Zaloga & {left: [number, number, number]; right: [number, number, number]}
}

function trasaOf(info: PrzewozInfo): Trasa {
  const {droga} = info
  const n = droga.length / 2
  const [xs, ys, skad] = [new Float32Array(n), new Float32Array(n), new Float32Array(n)]
  for (let i = 0; i < n; i++) {
    xs[i] = droga[i * 2]! + 0.5
    ys[i] = droga[i * 2 + 1]! + 0.5
    if (i) skad[i] = skad[i - 1]! + hypot(xs[i]! - xs[i - 1]!, ys[i]! - ys[i - 1]!)
  }
  return {info, xs, ys, skad, long: dlugoscDrogi(droga), tam: czasDrogi(info), powrot: czasObrotu(droga) / 2}
}

/** Miejsce po przejściu `s` pól od ściany. To samo co `naDrodze`, ale sięga też za obie ściany i niczego nie tworzy. */
const at = {x: 0, y: 0}
function miejsce({xs, ys, skad}: Trasa, s: number): typeof at {
  const g = s + 0.5
  let i = 1
  while (i < skad.length - 1 && skad[i]! < g) i++
  const t = (g - skad[i - 1]!) / (skad[i]! - skad[i - 1]!)
  at.x = xs[i - 1]! + (xs[i]! - xs[i - 1]!) * t
  at.y = ys[i - 1]! + (ys[i]! - ys[i - 1]!) * t
  return at
}
/** To samo, ale ze ściętymi zakrętami */
const gladko = {x: 0, y: 0}
function naLuku(t: Trasa, s: number): typeof gladko {
  const {x, y} = miejsce(t, s - LUK)
  miejsce(t, s + LUK)
  gladko.x = (x + at.x) / 2
  gladko.y = (y + at.y) / 2
  return gladko
}

/** Na czym stoją stopy i kółka: na trawie, na jezdni albo na chodniku */
function podloga(px: number, py: number): number {
  const grunt = world.ground(px, py)
  const q = drogaPod(world, px, py)
  if (!q || world.bridgeInfo(q.x, q.y)) return grunt
  const [u, v] = [px - q.x - 0.5, py - q.y - 0.5]
  const mask = world.road(q.x, q.y)
  if (footAt(world, q.x, q.y)) return grunt + (depthIn(mask, HALF, u, v) > 0 ? footing(q.x, q.y) : 0)
  return grunt + (depthIn(mask, HALF, u, v) > 0 ? 0.03 : footing(q.x, q.y))
}

/** Tragarze z wózkami. Rysują się w tej samej obsadzie co przechodnie, a wózki osobno, bo toczą się jak auta. */
export class Tragarze {
  readonly #cast: Cast
  readonly #crowd: Crowd
  readonly #flota: Fleet
  readonly #trasy = new Map<number, Trasa>()
  #ida: Idzie[] = []
  /** Kto wrócił, czeka na następnego o takim samym wyglądzie */
  readonly #wolni: Aktor[][] = BRYGADA.map(() => [])
  readonly #towary = new Map<Goods, Baked>()
  #wozek: Baked | null = null
  readonly #stan = new Float32Array(STATE)
  readonly #m = new Matrix4()

  constructor(scene: Scene, cast: Cast, crowd: Crowd) {
    this.#cast = cast
    this.#crowd = crowd
    this.#flota = new Fleet(scene)
    this.#flota.far = 16
    this.#stan[6] = 1
    world.on('przewoz', info => {
      this.#zapomnij(info.id)
      if (info.rodzaj === 'tragarze') this.#trasy.set(info.id, trasaOf(info))
    })
    world.on('przewoz-gone', id => this.#zapomnij(id))
    world.on('ruszyly', list => this.#ruszyly(list))
    world.on('reset', () => {
      for (const i of this.#ida) this.#zwolnij(i)
      this.#ida = []
      this.#trasy.clear()
    })
  }

  /** Ilu jest teraz w drodze; do zdjęć i testów */
  get count(): number {
    return this.#ida.length
  }

  #zapomnij(id: number): void {
    const t = this.#trasy.get(id)
    if (!t) return
    this.#trasy.delete(id)
    for (const i of this.#ida) if (i.trasa === t) this.#zwolnij(i)
    this.#ida = this.#ida.filter(i => i.trasa !== t)
  }

  #zwolnij(i: Idzie): void {
    if (i.aktor) this.#wolni[i.aktor.kto]!.push(i.aktor)
    i.aktor = null
    i.droga = null
  }

  #ruszyly(list: readonly Ruszyl[]): void {
    for (const [id, goods, n, t0] of list) {
      const trasa = this.#trasy.get(id)
      if (!trasa) continue
      const h = hash(floor(t0 / 10), id, 71)
      const bok = PRAWO + ((h & 255) / 255 - 0.5) * ROZRZUT
      this.#ida.push({trasa, goods, n, t0, bok, kto: (h >>> 8) % BRYGADA.length, aktor: null, droga: null, y: 0, yw: 0})
    }
  }

  #aktor(kto: number, seed: number): Aktor | null {
    const wolny = this.#wolni[kto]!.pop()
    if (wolny) return wolny
    const look = BRYGADA[kto]!
    if (!gotowa(look, 'tlum')) return null
    const rece: Aktor['rece'] = {how: 'pcha', left: [0, 0, 0], right: [0, 0, 0], twist: 0, duck: 0}
    return {kto, actor: new Actor(look, seed), doing: {x: 0, y: 0, z: 0, speed: TEMPO_TRAGARZA}, rece}
  }

  /** `big` powiększa ludzi na widoku z daleka, więc wózki rosną razem z nimi */
  update(dt: number, time: number, big: number): void {
    this.#flota.begin()
    for (let k = this.#ida.length - 1; k >= 0; k--) {
      const i = this.#ida[k]!
      const {trasa} = i
      const ms = time - i.t0
      if (ms >= trasa.powrot + trasa.tam + ZA_NIM_MS) {
        this.#zwolnij(i)
        this.#ida[k] = this.#ida.at(-1)!
        this.#ida.pop()
        continue
      }
      const droga = ms >= 0 && ms < trasa.tam + ZA_NIM_MS ? 'tam' : ms >= trasa.powrot ? 'zpowrotem' : null
      if (droga === null) {
        if (i.droga) this.#zwolnij(i)
        continue
      }
      this.#idzie(i, droga, ((ms - (droga === 'tam' ? 0 : trasa.powrot)) / 1000) * TEMPO_TRAGARZA, dt, big)
    }
    this.#flota.end()
  }

  #idzie(i: Idzie, droga: 'tam' | 'zpowrotem', s: number, dt: number, big: number): void {
    const {trasa} = i
    const way = droga === 'tam' ? 1 : -1
    const na = way > 0 ? s : trasa.long - s
    const tyl = naLuku(trasa, na - way * POL)
    let x = tyl.x
    let z = tyl.y
    const przod = naLuku(trasa, na + way * POL)
    let hx = przod.x - x
    let hz = przod.y - z
    const l = hypot(hx, hz) || 1
    hx /= l
    hz /= l
    x -= hz * i.bok
    z += hx * i.bok
    const swiezy = i.droga !== droga
    i.droga = droga
    // Ze ściany wychodzi się, rosnąc w progu, bo wyskakiwanie znikąd wyglądałoby na błąd
    const k = big * (0.45 + 0.55 * min(smooth(-0.1, 0.16, s), 1 - smooth(-0.02, W_SCIANE, s - trasa.long)))
    const wx = x + hx * ZA_WOZKIEM * k
    const wz = z + hz * ZA_WOZKIEM * k
    const crowd = this.#crowd
    if (!crowd.sees(x, i.y, z)) {
      // Poza kadrem nie liczy się nic, a po powrocie w kadr wysokość ma być od razu dobra
      i.droga = null
      if (i.aktor) this.#zwolnij(i)
      return
    }
    const ile = swiezy ? 1 : 1 - exp(-dt * 16)
    i.y += (podloga(x, z) - i.y) * ile
    i.yw += (podloga(wx, wz) - i.yw) * ile
    const far = crowd.far(x, i.y, z)
    if (far > WIDAC) return
    if (!i.aktor) {
      i.aktor = this.#aktor(i.kto, hash(i.t0 % 9973, i.kto))
      if (!i.aktor) return
      i.aktor.actor.yaw = atan2(hx, hz)
    }

    // Wózek: przód wyżej albo niżej niż tył, tak jak grunt pod nim
    const stromo = (i.yw - i.y) / ZA_WOZKIEM
    const c = 1 / hypot(1, stromo)
    const fx = hx * c
    const fy = stromo * c
    const fz = hz * c
    const ux = -hx * fy
    const uz = -hz * fy
    // prettier-ignore
    this.#m.set(
      fx * k, ux * k, -hz * k, wx,
      fy * k, c * k, 0, i.yw,
      fz * k, uz * k, hx * k, wz,
      0, 0, 0, 1
    )
    this.#stan[0] = s / k
    const away = this.#flota.distance(wx, i.yw, wz)
    this.#stan[3] = 0
    this.#flota.put((this.#wozek ??= bake(wozek())), this.#m, this.#stan, away)
    if (droga === 'tam') {
      this.#stan[3] = i.n / UDZWIG
      let towar = this.#towary.get(i.goods)
      if (!towar) this.#towary.set(i.goods, (towar = bake(towarWozka(i.goods))))
      this.#flota.put(towar, this.#m, this.#stan, away)
    }

    const {actor, doing: d, rece} = i.aktor
    d.x = x
    d.y = i.y
    d.z = z
    d.yaw = PI / 2 - atan2(hz, hx)
    d.scale = k
    d.far = far > 40
    d.lite = far > crowd.detail * 1.3
    d.plain = far > crowd.plain
    // Z daleka nie widać, czy dłoń leży na uchwycie, a szukanie jej miejsca kosztuje najwięcej
    d.deck = far < crowd.detail * 2 ? rece : null
    // Środek pałąka, a dłonie po obu jego stronach
    const gx = wx + (fx * UCHWYT.x + ux * UCHWYT.y) * k
    const gy = i.yw + (fy * UCHWYT.x + c * UCHWYT.y) * k
    const gz = wz + (fz * UCHWYT.x + uz * UCHWYT.y) * k
    const pol = UCHWYT.z * k
    rece.left[0] = gx + hz * pol
    rece.right[0] = gx - hz * pol
    rece.left[1] = rece.right[1] = gy
    rece.left[2] = gz - hx * pol
    rece.right[2] = gz + hx * pol
    actor.update(dt, d)
    this.#cast.dim = far > crowd.shade
    actor.draw(this.#cast, d)
  }
}
