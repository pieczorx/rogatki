import {Matrix4, type Scene} from 'three'
import {buildingType} from '../../shared/catalog/buildings.ts'
import {stopTypeOf} from '../../shared/catalog/przystanki.ts'
import type {Goods} from '../../shared/catalog/types.ts'
import {clamp, DX, DY} from '../../shared/geo.ts'
import type {BuildingInfo, StationInfo} from '../../shared/protocol.ts'
import {hash} from '../../shared/random.ts'
import {limitOf, miejsceNa, PLAC, rampaOf} from '../../shared/surowce.ts'
import {world} from '../world.ts'
import type {Frame} from './diorama.ts'
import {type Maszyna, SKLADY} from './models/sklady.ts'
import {PERON, TOP} from './models/stations-czesci.ts'
import {NABRZEZE} from './models/stations-woda.ts'
import {chwytak, lina, most, naHaku, naWidlach, obrotnica, widlowy, wozekMostu} from './models/suwnice.ts'
import {type Kupka, kupki, type Partia, partie} from './models/zapas.ts'
import {modelNa} from './torowisko.ts'
import {poseOf} from './town.ts'
import {type Baked, bake, type Bryla} from './vehicles/bryla.ts'
import {Fleet, STATE} from './vehicles/fleet.ts'

/** Dalej niż tyle pól od kamery sterta jest kropką */
const WIDAC = 80
/** Tyle zapełnienia na sekundę przybywa na oczach */
const TEMPO = 0.45
/** Po ostatnim załadunku maszyna kończy to, co zaczęła, i jeszcze tyle ms czeka na następny */
const PRACA_MS = 5000
/** Jeden obrót: po ładunek, z ładunkiem i z powrotem */
const OBROT_S = 8
const ZAPOMNIJ_MS = 60_000

/** Miejsce kupki w układzie składu i to, ile jej teraz widać */
interface Lezy extends Kupka {
  matrix: Matrix4
  widac: number
}
interface Pracuje {
  opis: Maszyna
  /** Faza obrotu 0-1; w spoczynku zero */
  faza: number
  /** Który to obrót: od niego zależy, gdzie maszyna podjedzie */
  obrot: number
  /** 1 = z wagonu na skład, -1 = odwrotnie */
  kierunek: 1 | -1
  goods: Goods
  kontener: boolean
}
interface Miejsce {
  id: string
  /** Aktualny opis; budynek i przystanek przychodzą zawsze całe */
  co: {budynek: BuildingInfo} | {przystanek: StationInfo}
  /** Czego ile leżało, gdy ostatnio liczyliśmy kupki */
  bylo: string
  towary: readonly Partia[]
  leza: Lezy[]
  maszyny: Pracuje[]
  /** Dopóty maszyny zaczynają kolejne obroty */
  pracaDo: number
  /** Gdzie stoi; null = policzyć od nowa, bo zmienił się teren, ulica albo tor */
  gdzie: {matrix: Matrix4; x: number; y: number; z: number; zasieg: number; wierzch: number} | null
}

/** Gdzie i jak obrócone stoi: przestawiony magazyn zabiera towar ze sobą */
const pozycja = (co: Miejsce['co']): string => {
  if ('budynek' in co) return `${co.budynek.x},${co.budynek.y},${co.budynek.turn}`
  const s = co.przystanek
  return `${s.x},${s.y},${s.axis},${s.side}`
}

const lagodnie = (t: number): number => {
  const k = clamp(t, 0, 1)
  return k * k * (3 - 2 * k)
}
/** Od 0 do 1 między chwilami a i b */
const miedzy = (t: number, a: number, b: number): number => lagodnie((t - a) / (b - a))

/** Gdzie jest hak w danej fazie: `droga` 0 nad miejscem załadunku i 1 nad wyładunkiem, `dol` 1 na samym dole */
function ruch(faza: number): {droga: number; dol: number; wiezie: boolean} {
  const dol = miedzy(faza, 0.06, 0.16) - miedzy(faza, 0.2, 0.32) + miedzy(faza, 0.5, 0.6) - miedzy(faza, 0.66, 0.76)
  const droga = miedzy(faza, 0.3, 0.52) - miedzy(faza, 0.76, 1)
  return {droga, dol, wiezie: faza > 0.18 && faza < 0.63}
}

/** Towar na placach, w halach i na rampach, razem z maszynami, które go przekładają */
export class Zapasy {
  readonly #flota: Fleet
  readonly #miejsca = new Map<string, Miejsce>()
  readonly #modele = new Map<string, Baked>()
  readonly #stan = new Float32Array(STATE)
  readonly #m = new Matrix4()
  readonly #k = new Matrix4()
  #sprzatnij = 0

  constructor(scene: Scene) {
    this.#flota = new Fleet(scene)
    // Zasilanie jest zawsze, a reszta stanu pojazdu na składzie nic nie znaczy
    this.#stan[6] = 1
    world.on('building', b => this.#budynek(b))
    world.on('building-gone', b => void this.#miejsca.delete(`b${b.id}`))
    world.on('station', s => this.#przystanek(s))
    world.on('station-gone', s => void this.#miejsca.delete(`s${s.id}`))
    world.on('chunk', () => {
      for (const b of world.buildings.values()) if (SKLADY[b.type]) this.#budynek(b)
      // Sąsiedni kawałek przynosi ulicę, do której budynek stoi frontem, i tor z drugiej strony peronu
      for (const m of this.#miejsca.values()) m.gdzie = null
    })
    world.on('chunk-gone', () => {
      for (const [id, m] of this.#miejsca) if ('budynek' in m.co && !world.buildings.has(m.co.budynek.id)) this.#miejsca.delete(id)
    })
    world.on('tiles', () => {
      for (const m of this.#miejsca.values()) m.gdzie = null
    })
    world.on('reset', () => this.#miejsca.clear())
  }

  /** Od tej odległości znikają drobiazgi, jak u pociągów */
  set far(n: number) {
    this.#flota.far = n
  }

  #budynek(b: BuildingInfo): void {
    // Na budowie nic jeszcze nie leży, a przebudowa zmienia miejsca
    if (!SKLADY[b.type] || b.budowa) return void this.#miejsca.delete(`b${b.id}`)
    const type = buildingType(b.type)
    const miejsce = (g: Goods): number => limitOf(type, g, b.ustaw?.[g]) || miejsceNa(type, g) || PLAC
    this.#policz(`b${b.id}`, {budynek: b}, b.type, partie(b.stock ?? {}, miejsce))
  }

  #przystanek(s: StationInfo): void {
    const type = stopTypeOf(s)
    if (!SKLADY[type.id]) return void this.#miejsca.delete(`s${s.id}`)
    const miejsce = rampaOf(type)?.miejsce ?? PLAC
    this.#policz(
      `s${s.id}`,
      {przystanek: s},
      type.id,
      partie(s.cargo, () => miejsce)
    )
  }

  #policz(klucz: string, co: Miejsce['co'], id: string, towary: readonly Partia[]): void {
    const bylo = towary.map(p => `${p.goods}${Math.floor(p.n)}/${p.fill.toFixed(3)}`).join()
    const stare = this.#miejsca.get(klucz)
    if (stare?.id === id) {
      if (pozycja(stare.co) !== pozycja(co)) stare.gdzie = null
      stare.co = co
      if (stare.bylo === bylo) return
      this.#praca(stare, towary)
      stare.bylo = bylo
      stare.towary = towary
      if (stare.gdzie) this.#uloz(stare)
      return
    }
    const maszyny = (SKLADY[id]!.maszyny ?? []).map((opis, i) => ({
      opis,
      faza: 0,
      obrot: hash(i, klucz.length, 7) % 97,
      kierunek: 1 as const,
      goods: towary[0]?.goods ?? 'wegiel',
      kontener: opis.typ === 'suwnica' && opis.kontener === true
    }))
    this.#miejsca.set(klucz, {id, co, bylo, towary, leza: [], maszyny, pracaDo: 0, gdzie: null})
  }

  /** Coś przybyło albo ubyło: maszyny biorą się do roboty z tym towarem, którego zmieniło się najwięcej */
  #praca(m: Miejsce, nowe: readonly Partia[]): void {
    if (!m.maszyny.length) return
    let [najwiecej, goods]: [number, Goods | null] = [0, null]
    for (const g of new Set([...m.towary, ...nowe].map(p => p.goods))) {
      const zmiana = (nowe.find(p => p.goods === g)?.n ?? 0) - (m.towary.find(p => p.goods === g)?.n ?? 0)
      if (Math.abs(zmiana) > Math.abs(najwiecej)) [najwiecej, goods] = [zmiana, g]
    }
    if (!goods) return
    m.pracaDo = performance.now() + PRACA_MS
    for (const p of m.maszyny) if (p.faza === 0) [p.goods, p.kierunek] = [goods, najwiecej > 0 ? 1 : -1]
  }

  /** Ustawia kupki tam, gdzie leżą; te same rosną dalej od miejsca, w którym były */
  #uloz(m: Miejsce): void {
    const {matrix, wierzch} = m.gdzie!
    const stare = new Map(m.leza.map(l => [l.klucz, l]))
    const nowe = kupki(m.id, m.towary, wierzch).map((k): Lezy => {
      const old = stare.get(k.klucz)
      stare.delete(k.klucz)
      const at = old?.matrix ?? new Matrix4()
      at.makeTranslation(k.x, k.y, k.z).premultiply(matrix)
      return {...k, matrix: at, widac: old?.widac ?? 0}
    })
    // Czego już nie ma, to najpierw znika, a dopiero potem coś staje na jego miejscu
    for (const l of stare.values()) if (l.widac > 0.004) nowe.push({...l, pelno: 0})
    m.leza = nowe
  }

  #postaw(m: Miejsce): void {
    let [x, y, z, turn, zasieg, wierzch, bok] = [0, 0, 0, 0, 2, 0, 0]
    if ('budynek' in m.co) {
      const b = m.co.budynek
      ;({x, y, z, turn} = poseOf(b))
      zasieg = buildingType(b.type).size * 0.75 + 0.8
    } else {
      const s = m.co.przystanek
      const type = stopTypeOf(s)
      const place = modelNa(s)
      ;[x, y, z] = [s.x + 0.5, place.up, s.y + 0.5]
      turn = Math.atan2(DX[s.side], DY[s.side])
      bok = place.bok
      zasieg = Math.hypot(type.long / 2, type.deep + 0.5) + 1.2
      wierzch = s.layer === 'woda' ? NABRZEZE : s.layer === 'bus' ? PERON : TOP
    }
    const matrix = new Matrix4().makeRotationY(turn).setPosition(x + bok * Math.sin(turn), y, z + bok * Math.cos(turn))
    const pierwszy = !m.gdzie && !m.leza.length
    m.gdzie = {matrix, x, y, z, zasieg, wierzch}
    this.#uloz(m)
    // Zanim ktokolwiek tu spojrzał, towar już leżał
    if (pierwszy) for (const l of m.leza) l.widac = l.pelno
  }

  #model(klucz: string, make: () => Bryla): Baked {
    let b = this.#modele.get(klucz)
    if (!b) this.#modele.set(klucz, (b = bake(make())))
    return b
  }

  #rysuj(klucz: string, make: () => Bryla, matrix: Matrix4, away: number, fill = 1): void {
    this.#stan[3] = fill
    this.#flota.put(this.#model(klucz, make), matrix, this.#stan, away)
  }

  update({dt, x, y}: Frame): void {
    const now = performance.now()
    this.#flota.begin()
    for (const m of this.#miejsca.values()) {
      if (!m.leza.length && !m.towary.length && !m.maszyny.length) continue
      const p = 'budynek' in m.co ? m.co.budynek : m.co.przystanek
      if (Math.abs(p.x - x) > WIDAC || Math.abs(p.y - y) > WIDAC) continue
      if (!m.gdzie) this.#postaw(m)
      const g = m.gdzie!
      const widac = this.#flota.sees(g.x, g.y + 0.6, g.z, g.zasieg)
      const away = widac ? this.#flota.distance(g.x, g.y, g.z) : 0
      const krok = widac ? dt * TEMPO : 1
      const znika = m.leza.some(l => l.pelno === 0)
      for (const l of m.leza) {
        if (!(znika && l.widac === 0)) l.widac += clamp(l.pelno - l.widac, -krok * (l.pelno ? 1 : 3), krok)
        if (widac && l.widac > 0.001) this.#rysuj(l.model, l.make, l.matrix, away, l.widac)
      }
      if (znika) m.leza = m.leza.filter(l => l.pelno > 0 || l.widac > 0.001)
      for (const w of m.maszyny) {
        this.#pracuj(m, w, dt, now)
        if (widac) this.#maszyna(m, w, away)
      }
    }
    this.#flota.end()
    if (now < this.#sprzatnij) return
    this.#sprzatnij = now + ZAPOMNIJ_MS / 4
    for (const [klucz, b] of this.#modele) {
      if (now - b.used < ZAPOMNIJ_MS) continue
      this.#flota.drop(b)
      this.#modele.delete(klucz)
    }
  }

  #pracuj(m: Miejsce, w: Pracuje, dt: number, now: number): void {
    if (w.faza === 0 && now > m.pracaDo) return
    w.faza += dt / (w.opis.typ === 'wozek' ? OBROT_S * 0.75 : OBROT_S)
    if (w.faza < 1) return
    w.obrot++
    w.faza = now > m.pracaDo ? 0 : w.faza % 1
  }

  /** Ustawia część maszyny w układzie składu i rysuje ją */
  #czesc(klucz: string, make: () => Bryla, baza: Matrix4, x: number, y: number, z: number, away: number, turn = 0, dlugosc = 1): void {
    this.#k.makeRotationY(turn).setPosition(x, y, z)
    if (dlugosc !== 1) {
      // Rozciąga się tylko w pionie: tak rośnie lina
      const e = this.#k.elements
      e[5] *= dlugosc
    }
    this.#rysuj(klucz, make, this.#m.multiplyMatrices(baza, this.#k), away)
  }

  #maszyna(m: Miejsce, w: Pracuje, away: number): void {
    const {matrix, wierzch} = m.gdzie!
    const o = w.opis
    const {droga, dol, wiezie} = ruch(w.faza)
    // W drugą stronę hak jeździ tak samo, tylko od składu do wagonu
    const t = w.kierunek > 0 ? droga : 1 - droga
    const id = `${m.id}${o.kolor}`
    if (o.typ === 'wozek') return this.#wozek(m, w, o, away)
    const klucz = `h${w.kontener ? 'k' : 'p'}${w.goods}`
    const ladunek = (): Bryla => naHaku(w.goods, w.kontener)
    if (o.typ === 'zuraw') {
      const kat = o.kat[0] + (o.kat[1] - o.kat[0]) * t
      const [hx, hz] = [o.x + Math.cos(kat) * o.zasieg, o.z - Math.sin(kat) * o.zasieg]
      const up = o.y + o.h
      const nisko = t < 0.5 ? 0.34 : wierzch + 0.34
      const y = up - 0.22 - (up - 0.22 - nisko) * dol
      this.#czesc(`o${id}`, () => obrotnica(o), matrix, o.x, o.y, o.z, away, kat)
      this.#czesc('l0', () => lina(0), matrix, hx, up, hz, away, kat, up - y - 0.1)
      this.#czesc('c0', () => chwytak(false), matrix, hx, y, hz, away, kat)
      if (wiezie) this.#czesc(klucz, ladunek, matrix, hx, y, hz, away, kat)
      return
    }
    // Most podjeżdża w inne miejsce przy każdym obrocie, zawsze z hakiem u góry
    const gdzie = (n: number): number => o.x[0] + ((hash(n, 3, 11) & 255) / 255) * (o.x[1] - o.x[0])
    const x = gdzie(w.obrot) + (gdzie(w.obrot + 1) - gdzie(w.obrot)) * miedzy(w.faza, 0.78, 1)
    const z = o.wozek[0] + (o.wozek[1] - o.wozek[0]) * t
    const szyny = o.h + 0.085
    const gora = o.h - 0.16
    const nisko = t < 0.5 ? (o.wysiegnik ? 0.55 : 0.62) : wierzch + (w.kontener ? 0.32 : 0.34)
    const y = gora - (gora - nisko) * dol
    const rozstaw = w.kontener ? 0.12 : 0
    this.#czesc(`m${id}`, () => most(o, wierzch), matrix, x, 0, 0, away)
    this.#czesc(`w${id}`, () => wozekMostu(o), matrix, x, szyny, z, away)
    this.#czesc(`l${rozstaw}`, () => lina(rozstaw), matrix, x, szyny, z, away, 0, szyny - y - 0.05)
    this.#czesc(`c${rozstaw}`, () => chwytak(w.kontener), matrix, x, y, z, away)
    if (wiezie) this.#czesc(klucz, ladunek, matrix, x, y, z, away)
  }

  /** Wózek widłowy jedzie z paletą przodem, a wraca po następną obrócony */
  #wozek(m: Miejsce, w: Pracuje, o: Extract<Maszyna, {typ: 'wozek'}>, away: number): void {
    const {matrix, wierzch} = m.gdzie!
    const [a, b] = w.kierunek > 0 ? [o.x[1], o.x[0]] : o.x
    const tam = miedzy(w.faza, 0.08, 0.42)
    const wraca = miedzy(w.faza, 0.58, 0.92)
    const x = a + (b - a) * (tam - wraca)
    const przod = b > a ? 0 : Math.PI
    const turn = przod + Math.PI * (miedzy(w.faza, 0.46, 0.58) + miedzy(w.faza, 0.92, 1))
    this.#czesc(`v${o.kolor}`, () => widlowy(o.kolor) as Bryla, matrix, x, wierzch + 0.004, o.z, away, turn)
    if (w.faza < 0.02 || w.faza > 0.45) return
    const podniesie = 0.03 * (miedzy(w.faza, 0.02, 0.07) - miedzy(w.faza, 0.42, 0.45))
    const [cos, sin] = [Math.cos(turn), Math.sin(turn)]
    this.#czesc(`d${w.goods}`, () => naWidlach(w.goods), matrix, x + cos * 0.2, wierzch + 0.012 + podniesie, o.z - sin * 0.2, away, turn)
  }
}
