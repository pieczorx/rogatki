import type {Mesh, Scene, Sprite} from 'three'
import {drogaPod} from '../../shared/drogi.ts'
import {farFrom, footing, HOSE} from '../../shared/jazda.ts'
import {bateriaGoscia, widoczni, type Wizyta} from '../../shared/ladowanie.ts'
import {lagodnie, type Miejsce, naLinii, rzut} from '../../shared/pasy.ts'
import {buildingType} from '../../shared/catalog/buildings.ts'
import type {BuildingInfo, Effect} from '../../shared/protocol.ts'
import {toLadowarka} from '../ladowanie.ts'
import {serverNow, ui} from '../state.ts'
import {zl} from '../ui/slowa.ts'
import {world} from '../world.ts'
import {KABEL, kabel, podKolem} from './auta/flota.ts'
import type {Frame} from './diorama.ts'
import type {Floats} from './floats.ts'
import {label, setLabel, sizeLabel} from './labels.ts'
import {CITY, EV, sizeOf, V} from './traffic.ts'

/**
 * Obcy, którzy czasem ładują się przy gminnych ładowarkach. Kto i kiedy, mówi wspólny zegar (shared/ladowanie.ts), więc każdy
 * gracz i serwer widzą to samo. Tutaj jest tylko to, jak podjeżdża, gdzie staje i jak odjeżdża. Rysuje ich ruch uliczny.
 * Tak samo podjeżdżają mieszkańcy na stację benzynową, tylko że o każdym z nich mówi serwer, w chwili gdy zapłacił.
 */
export interface Gosc {
  variant: number
  px: number
  py: number
  pz: number
  angle: number
  pitch: number
  /** Rośnie od zera przy pojawianiu się, maleje przy znikaniu */
  show: number
  v: number
  braking: boolean
  /** Kierunkowskaz: 1 w prawo, -1 w lewo */
  miga: -1 | 0 | 1
}

/** Dalej nikt nie zobaczy, że ktoś podjechał */
const BLISKO = 44
const LICZNIK = 34
/** Gumowy wąż, taki sam jak przy aucie gracza */
const WAZ = '#23262e'
/** Co tyle sekund sprawdza się rozkład; ruch liczy się co klatkę */
const CO = 0.5
/** Tyle trwa podjazd z ulicy i odjazd */
const DOJAZD_MS = 4500
/** Tak daleko od osi pasa stoi auto: jednym bokiem na chodniku, więc ruch je mija */
const BOK = 0.3
/** Tyle miejsca przed sobą zostawia ten, kto czeka na swoją kolej */
const ZA = 1.05
/** Skąd najdalej podjeżdża */
const DROGA = 4
/** Tyle mieszkaniec stoi przy dystrybutorze */
const TANKUJE_MS = 7000
/** Na tylu polach zjeżdża na bok */
const ZJAZD = 1.4

interface Stoisko {
  /** Punkt na osi pasa naprzeciw ładowarki i kierunek jazdy */
  x: number
  y: number
  angle: number
  /** Po której stronie pasa jest ładowarka */
  strona: 1 | -1
  /** Ile prostej ulicy jest za tym miejscem i przed nim */
  tyl: number
  przod: number
}

interface Postoj {
  w: Wizyta
  b: BuildingInfo
  s: Stoisko
  g: Gosc
  /** Gracz go uprzedził: od tej chwili odjeżdża, choć według rozkładu miał zostać */
  zly: {at: number; along: number; side: number} | null
  waz: Mesh | null
  licznik: Sprite | null
  /** Mieszkaniec przy dystrybutorze: tyle zobaczy właściciel, gdy auto odjedzie od kasy */
  zaplata?: {ile: number; czeka: boolean}
}

const at: Miejsce = {x: 0, y: 0, z: 0, angle: 0}

/** Ile prostej ulicy biegnie od tego miejsca w stronę `k` */
function prosta(x: number, y: number, angle: number, k: 1 | -1): number {
  const [c, s] = [Math.cos(angle) * k, Math.sin(angle) * k]
  let far = 0
  for (let d = 0.25; d <= DROGA; d += 0.25) {
    const [px, py] = [x + c * d, y + s * d]
    const [tx, ty] = [Math.floor(px), Math.floor(py)]
    if (!drogaPod(world, px, py) || world.rail(tx, ty) || world.mapa.ziemia(tx, ty)?.rodzaj === 'skrzyzowanie') break
    far = d
  }
  return far
}

/** Miejsce przy krawężniku, do którego sięga kabel i na którym nie stoi auto żadnego gracza */
function stoisko(b: BuildingInfo): Stoisko | null {
  const type = buildingType(b.type)
  const [cx, cy] = [b.x + type.size / 2, b.y + type.size / 2]
  let best: Stoisko | null = null
  let koszt = Infinity
  for (let dx = -1; dx <= type.size; dx++)
    for (let dy = -1; dy <= type.size; dy++)
      for (const o of world.mapa.ziemia(b.x + dx, b.y + dy)?.odcinki ?? []) {
        if (o.rodzaj !== 'auto' || o.skret || o.krzyz) continue
        const hit = rzut(o.linia, cx, cy)
        if (!hit) continue
        for (const d of [0, 0.6, -0.6, 1, -1]) {
          naLinii(o.linia, hit.s + d, at)
          const strona = hit.bok > 0 ? 1 : -1
          const [c, s] = [Math.cos(at.angle), Math.sin(at.angle)]
          const [x, y] = [at.x - s * strona * BOK, at.y + c * strona * BOK]
          if (farFrom(type, b, x, y) > HOSE) continue
          // Prawy krawężnik, na wprost słupka i na wolnym miejscu; gdy nic takiego nie ma, wystarczy cokolwiek
          let ile = Math.abs(d) + Math.abs(hit.bok) + (strona < 0 ? 3 : 0)
          for (const l of [-0.17, 0, 0.17]) if (footing(world, x + c * l, y + s * l) !== 'jedzie') ile += 2
          for (const a of world.autos.values()) if (Math.hypot(a.x - x, a.y - y) < 0.55) ile += 5
          if (ile >= koszt) continue
          koszt = ile
          best = {x: at.x, y: at.y, angle: at.angle, strona, tyl: 0, przod: 0}
        }
      }
  if (best) {
    best.tyl = prosta(best.x, best.y, best.angle, -1)
    best.przod = prosta(best.x, best.y, best.angle, 1)
  }
  return best
}

export class Goscie {
  readonly #scene: Scene
  readonly #napisy: Floats
  readonly #postoje = new Map<number, Postoj>()
  /** Kogo teraz widać; czyta to ruch uliczny */
  readonly lista: Gosc[] = []
  #nastepny = 0

  constructor(scene: Scene, napisy: Floats) {
    this.#scene = scene
    this.#napisy = napisy
    world.on('effect', e => e.t === 'tankuje' && this.#zajezdza(e))
  }

  /** Mieszkaniec zajechał na stację. Gdy nie ma gdzie stanąć albo ktoś już tu tankuje, widać same pieniądze. */
  #zajezdza({id, amount, player, los}: Extract<Effect, {t: 'tankuje'}>): void {
    const b = world.buildings.get(id)
    if (!b) return
    const zaplata = player === ui.me?.id ? amount : 0
    const zajete = [...this.#postoje.values()].some(p => p.b.id === id)
    const s = zajete ? null : stoisko(b)
    if (!s) return this.#kasa(b, zaplata)
    const przyjazd = serverNow() + DOJAZD_MS
    const w: Wizyta = {id: -1 - los - id * 1e6, przyjazd, od: przyjazd, do: przyjazd + TANKUJE_MS}
    const variant = CITY[los % CITY.length]!
    // Autobus i śmieciarka tankują na swojej zajezdni
    const auto = variant === V.bus || variant === V.garbage || EV.includes(variant as never) ? 0 : variant
    const g: Gosc = {variant: auto, px: 0, py: 0, pz: 0, angle: 0, pitch: 0, show: 0, v: 0, braking: false, miga: 0}
    this.#postoje.set(w.id, {w, b, s, g, zly: null, waz: null, licznik: null, zaplata: {ile: zaplata, czeka: true}})
  }

  /** Cudzy utarg nikogo nie obchodzi, a swój miło zobaczyć */
  #kasa(b: BuildingInfo, ile: number): void {
    if (!ile) return
    const {size} = buildingType(b.type)
    const [x, z] = [b.x + size / 2, b.y + size / 2]
    this.#napisy.add(x, world.ground(x, z) + 1.2, z, `+${zl(ile)}`, 'zarobek', {size: 0.9, life: 2, rise: 1.4})
  }

  update(f: Frame): void {
    const now = serverNow()
    this.#nastepny -= f.dt
    if (this.#nastepny <= 0) {
      this.#nastepny = CO
      this.#rozklad(f.x, f.y, now)
    }
    this.lista.length = 0
    for (const [id, p] of this.#postoje) {
      if (!this.#ustaw(p, now)) this.#skresl(id, p)
      else {
        this.lista.push(p.g)
        this.#podlacz(p, now, f)
      }
    }
  }

  #rozklad(x: number, y: number, now: number): void {
    const sa = new Set<number>()
    for (const id of world.ladowarki) {
      const b = world.buildings.get(id)
      if (!b || b.owner !== null || Math.hypot(b.x - x, b.y - y) > BLISKO || !toLadowarka(b)) continue
      for (const w of widoczni(id, now, b.ladowarka?.przerwy ?? [], DOJAZD_MS)) {
        sa.add(w.id)
        if (this.#postoje.has(w.id)) continue
        const s = stoisko(b)
        if (!s) continue
        const g: Gosc = {variant: EV[w.id % EV.length]!, px: 0, py: 0, pz: 0, angle: 0, pitch: 0, show: 0, v: 0, braking: false, miga: 0}
        this.#postoje.set(w.id, {w, b, s, g, zly: null, waz: null, licznik: null})
      }
    }
    for (const [id, p] of this.#postoje) {
      if (p.zaplata ? world.buildings.has(p.b.id) && Math.hypot(p.b.x - x, p.b.y - y) <= BLISKO : sa.has(id) || p.zly || now >= p.w.do)
        continue
      // Zniknęła ładowarka albo kamera odjechała: nie ma na co patrzeć
      if (!world.buildings.has(p.b.id) || Math.hypot(p.b.x - x, p.b.y - y) > BLISKO) this.#skresl(id, p)
      else {
        const {along, side} = this.#gdzie(p, now)
        p.zly = {at: now, along, side}
      }
    }
  }

  /** Miejsce względem słupka: `along` pól do przodu i `side` od osi pasa, a także czy jeszcze go widać */
  #gdzie({w, s, zly}: Postoj, now: number): {along: number; side: number; show: number} {
    const czeka = w.od > w.przyjazd
    const cel = czeka ? -ZA : 0
    const odjazd = zly?.at ?? w.do
    if (now >= odjazd) {
      const t = Math.min(1, (now - odjazd) / DOJAZD_MS)
      const far = Math.max(0.6, s.przod) * t * t
      return {
        along: (zly?.along ?? 0) + far,
        side: (zly?.side ?? BOK) * (1 - lagodnie(Math.min(1, far / ZJAZD))),
        show: Math.min(1, (1 - t) * 6)
      }
    }
    if (now < w.przyjazd) {
      const t = 1 - (w.przyjazd - now) / DOJAZD_MS
      const left = Math.max(0.6, s.tyl + cel) * (1 - t) ** 2
      return {along: cel - left, side: BOK * lagodnie(Math.max(0, 1 - left / ZJAZD)), show: Math.min(1, t * 6)}
    }
    // Drugi podjeżdża pod słupek dopiero wtedy, gdy pierwszy odjedzie
    const podjazd = (now - (w.od - DOJAZD_MS / 2)) / (DOJAZD_MS / 2)
    return {along: czeka && podjazd < 1 ? cel * (1 - lagodnie(Math.max(0, podjazd))) : 0, side: BOK, show: 1}
  }

  #ustaw(p: Postoj, now: number): boolean {
    const {s, w, g} = p
    if (now >= (p.zly?.at ?? w.do) + DOJAZD_MS || now < w.przyjazd - DOJAZD_MS - 1000) return false
    const {along, side, show} = this.#gdzie(p, now)
    const dalej = this.#gdzie(p, now + 60)
    const [c, n] = [Math.cos(s.angle), Math.sin(s.angle)]
    const [bok, ruch] = [side * s.strona, dalej.along - along]
    const v = Math.max(0, ruch / 0.06)
    g.px = s.x + c * along - n * bok
    g.pz = s.y + n * along + c * bok
    // Kto zjeżdża na bok, ten jest lekko skręcony
    g.angle = s.angle + (ruch > 1e-4 ? Math.atan2((dalej.side - side) * s.strona, ruch) : 0)
    const [front, back] = [0.17, -0.17].map(l => podKolem(g.px + Math.cos(g.angle) * l, g.pz + Math.sin(g.angle) * l, g.angle, 0)) as [
      number,
      number
    ]
    g.py = (front + back) / 2
    g.pitch = Math.atan2(front - back, 0.34)
    g.show = Math.max(0.01, show)
    g.braking = v < g.v - 0.001 && v > 0
    g.v = v
    const odjezdza = p.zly !== null || now >= w.do - 1500
    g.miga = odjezdza ? (-s.strona as 1 | -1) : now < w.przyjazd + 800 ? s.strona : 0
    return true
  }

  /** Kabel i licznik widać tak samo jak przy aucie gracza */
  #podlacz(p: Postoj, now: number, f: Frame): void {
    const {b, w, g} = p
    if (p.zaplata?.czeka && now >= w.do - 1500) {
      p.zaplata.czeka = false
      this.#kasa(b, p.zaplata.ile)
    }
    const wisi = !p.zly && now >= w.od + 1500 && now < w.do - 1500 && Math.hypot(g.px - f.x, g.pz - f.y) < LICZNIK
    if (!wisi) return this.#odlacz(p)
    const {size} = buildingType(b.type)
    const [x, z] = [b.x + size / 2, b.y + size / 2]
    const h = world.ground(x, z)
    if (p.zaplata) {
      if (p.waz) return
      p.waz = kabel({x, y: h + 0.36, z}, {x: g.px, y: g.pz, angle: g.angle}, g.py, sizeOf(g.variant), WAZ)
      this.#scene.add(p.waz)
      return
    }
    const text = `${Math.round(bateriaGoscia(w, now) * 100)}%`
    if (!p.waz) {
      p.waz = kabel({x, y: h + 0.36, z}, {x: g.px, y: g.pz, angle: g.angle}, g.py, sizeOf(g.variant), KABEL.prad)
      p.licznik = label(text, 'cena')
      this.#scene.add(p.waz, p.licznik)
    }
    const licznik = p.licznik!
    setLabel(licznik, text, 'cena')
    sizeLabel(licznik, f.grow * 0.62)
    licznik.position.set(x, h + 1.05 + 0.3 * f.grow, z)
  }

  #odlacz(p: Postoj): void {
    if (p.waz) {
      this.#scene.remove(p.waz)
      p.waz.geometry.dispose()
    }
    if (p.licznik) {
      this.#scene.remove(p.licznik)
      p.licznik.material.dispose()
    }
    p.waz = p.licznik = null
  }

  #skresl(id: number, p: Postoj): void {
    this.#odlacz(p)
    this.#postoje.delete(id)
  }
}
