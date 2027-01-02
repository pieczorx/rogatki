import {Matrix4, type Scene} from 'three'
import type {Goods} from '../../shared/catalog/types.ts'
import {type Dir, dirTo, DX, DY, hasDir, opposite} from '../../shared/geo.ts'
import {czasDrogi, type PrzewozInfo, type Ruszyl, TEMPO_TASMY, UDZWIG} from '../../shared/transport.ts'
import {world} from '../world.ts'
import type {Frame} from './diorama.ts'
import {OSLONA, PAS, W_KANALE, WYSOKO} from './models/tasmy.ts'
import {gruntTasmy, type PoleTasm, poleTasm, przesunGume, zostajeTasmy} from './tasmy.ts'
import {type Baked, bake} from './vehicles/bryla.ts'
import {Fleet, STATE} from './vehicles/fleet.ts'
import {POJEMNIK, pojemnik, POJEMNIK_WYSOKI, towarPojemnika} from './vehicles/wozki.ts'

/** Dalej od kamery pojemnik ma kilka pikseli i nikt go nie policzy */
const WIDAC = 90
/** Pod kratą pojemnik jest tak spłaszczony, żeby nic nie wystawało z chodnika; z góry tego nie widać */
const PLASKI = 0.022 / POJEMNIK_WYSOKI
/** Tak blisko krawędzi pod kapturem i w portalu pojemnik jest schowany cały, więc wolno go zgubić */
const SCHOWANY = 0.5 - OSLONA - POJEMNIK

/** Jedno pole trasy: którędy pojemnik wjeżdża i wyjeżdża i od kiedy do kiedy go widać */
interface Krok {
  x: number
  z: number
  a: Dir
  b: Dir
  /** null = tu nic nie widać: przepust albo pole, którego jeszcze nie ma */
  pole: PoleTasm | null
  od: number
  dokad: number
}
interface Jedzie {
  goods: Goods
  n: number
  t0: number
}
interface Trasa {
  info: PrzewozInfo
  ms: number
  /** null = policzyć od nowa, bo zmieniło się to, przez co jedzie */
  kroki: Krok[] | null
  jada: Jedzie[]
}

function krokiOf({droga}: PrzewozInfo): Krok[] {
  const out: Krok[] = []
  // Pierwsze i ostatnie pole to już ściany
  for (let i = 2; i < droga.length - 2; i += 2) {
    const [x, y] = [droga[i]!, droga[i + 1]!]
    const a = dirTo(droga[i - 2]!, droga[i - 1]!, x, y) ?? 2
    const b = dirTo(x, y, droga[i + 2]!, droga[i + 3]!) ?? a
    const t = world.tasma(x, y)
    const pole = t ? poleTasm(t) : null
    out.push({
      x: x + 0.5,
      z: y + 0.5,
      a,
      b,
      pole: pole?.podloze === 'przepust' ? null : pole,
      od: pole && hasDir(pole.oslony, opposite(a)) ? SCHOWANY : 0,
      dokad: pole && hasDir(pole.oslony, b) ? 1 - SCHOWANY : 1
    })
  }
  return out
}

/** Pojemniki z towarem, które jadą taśmami. Każdy to tylko trasa i chwila startu, a miejsce wynika z zegara serwera. */
export class Pojemniki {
  readonly #flota: Fleet
  readonly #trasy = new Map<number, Trasa>()
  readonly #towary = new Map<Goods, Baked>()
  #pojemnik: Baked | null = null
  readonly #stan = new Float32Array(STATE)
  readonly #m = new Matrix4()

  constructor(scene: Scene) {
    this.#flota = new Fleet(scene)
    // Skrzynka jest mała, więc jej drobiazgi giną wcześniej niż klamki w wagonach
    this.#flota.far = 14
    this.#stan[6] = 1
    world.on('przewoz', info => {
      if (info.rodzaj === 'tasma') this.#trasy.set(info.id, {info, ms: czasDrogi(info), kroki: null, jada: []})
    })
    world.on('przewoz-gone', id => void this.#trasy.delete(id))
    world.on('ruszyly', list => this.#ruszyly(list))
    world.on('reset', () => this.#trasy.clear())
    const odNowa = (): void => {
      for (const t of this.#trasy.values()) t.kroki = null
    }
    world.on('tiles', odNowa)
    world.on('tasmy', odNowa)
    world.on('chunk', odNowa)
  }

  /** Ile pojemników właśnie jedzie; do zdjęć i testów */
  get count(): number {
    let n = 0
    for (const t of this.#trasy.values()) n += t.jada.length
    return n
  }

  #ruszyly(list: readonly Ruszyl[]): void {
    for (const [id, goods, n, t0] of list) this.#trasy.get(id)?.jada.push({goods, n, t0})
  }

  update({time}: Frame): void {
    przesunGume(time)
    this.#flota.begin()
    for (const t of this.#trasy.values()) {
      if (!t.jada.length) continue
      const kroki = (t.kroki ??= krokiOf(t.info))
      for (let i = t.jada.length - 1; i >= 0; i--) {
        const {goods, n, t0} = t.jada[i]!
        const ms = time - t0
        if (ms > t.ms) {
          // Kolejność w liście nic nie znaczy, więc w dziurę wchodzi ostatni
          t.jada[i] = t.jada.at(-1)!
          t.jada.pop()
        } else if (ms >= 0) this.#jeden(kroki, (ms / 1000) * TEMPO_TASMY, goods, n)
      }
    }
    this.#flota.end()
  }

  #jeden(kroki: readonly Krok[], s: number, goods: Goods, n: number): void {
    const i = Math.floor(s)
    const k = kroki[i]
    if (!k?.pole) return
    const u = s - i
    if (u < k.od || u > k.dokad) return
    const {a, b} = k
    // Miejsce względem środka pola i kierunek jazdy; prawy pas leży po prawej, więc na zakręcie w prawo łuk jest ciaśniejszy
    let px = 0
    let pz = 0
    let hx: number = DX[a]
    let hz: number = DY[a]
    if (b === a || b === opposite(a)) {
      px = hx * (u - 0.5) - hz * PAS
      pz = hz * (u - 0.5) + hx * PAS
    } else {
      const bx = DX[b]
      const bz = DY[b]
      const wPrawo = hx * bz - hz * bx > 0
      const r = wPrawo ? 0.5 - PAS : 0.5 + PAS
      const cos = Math.cos((u * Math.PI) / 2)
      const sin = Math.sin((u * Math.PI) / 2)
      px = (bx - hx) / 2 + r * (hx * sin - bx * cos)
      pz = (bz - hz) / 2 + r * (hz * sin - bz * cos)
      hx = hx * cos + bx * sin
      hz = hz * cos + bz * sin
    }
    const krata = k.pole.podloze === 'krata'
    const zostaje = krata ? PLASKI : zostajeTasmy(k.pole, px, pz)
    const y = gruntTasmy(k.pole, px, pz) + (krata ? W_KANALE + 0.001 : WYSOKO * zostaje)
    const x = k.x + px
    const z = k.z + pz
    if (!this.#flota.sees(x, y, z, 0.3)) return
    const away = this.#flota.distance(x, y, z)
    if (away > WIDAC) return
    // prettier-ignore
    this.#m.set(
      hx, 0, -hz, x,
      0, Math.max(PLASKI, zostaje), 0, y,
      hz, 0, hx, z,
      0, 0, 0, 1
    )
    this.#stan[3] = n / UDZWIG
    this.#flota.put((this.#pojemnik ??= bake(pojemnik())), this.#m, this.#stan, away)
    let towar = this.#towary.get(goods)
    if (!towar) this.#towary.set(goods, (towar = bake(towarPojemnika(goods))))
    this.#flota.put(towar, this.#m, this.#stan, away)
  }
}
