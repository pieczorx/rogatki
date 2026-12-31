import {stopTypeOf} from './catalog/przystanki.ts'
import {roadType} from './drogi.ts'
import {type Dir, DX, DY, isDiagonal, opposite, type Point, turn, turnBetween, UX, UY} from './geo.ts'
import {MinHeap} from './heap.ts'
import {ograniczenie} from './jazda.ts'
import {type Brama, type MapaPasow, type Miejsce, naLinii, type Odcinek, type PasyView, type Plyta, type Slad, zaBrama} from './pasy.ts'
import type {Stojacy} from './przystanki.ts'
import {lacznik, prosty, tempoLuku, wlot, wylot} from './szlak.ts'
import type {Steer} from './rail.ts'
import type {SpisWezlow} from './wezly.ts'

/**
 * Nawigacja autobusu: najlepsza droga pasami, z włączaniem się na inny pas, zawracaniem i drutem dla trolejbusu.
 * Szuka się po rozwidleniach, a nie po polach, i zapamiętuje drogę między nimi, więc wielkie miasto nie boli.
 */

export interface NaviView extends PasyView {
  readonly mapa: MapaPasow
  readonly spis?: SpisWezlow
  townAt?(x: number, y: number): object | null | undefined
  /** Czy nad polem wisi sieć trolejbusowa */
  siec?(x: number, y: number): boolean
}

/** Miejsce, w którym autobus ma stanąć: `s` od początku odcinka */
export interface Cel {
  o: Odcinek
  s: number
  /** O tyle pól dłuższą drogę warto wybrać, żeby stanąć gdzie indziej */
  kara: number
  /** Na tylu ostatnich polach przed celem zjeżdża się z pasa do zatoki */
  zatoka?: number
}

export interface Trasa {
  /** Odcinki za tym, na którym autobus stoi, aż do celu włącznie; pusto, gdy cel jest na tym samym */
  odc: Odcinek[]
  cel: Cel
  long: number
}

/** Kawałek drogi bez rozwidleń */
interface Bieg {
  odc: Odcinek[]
  long: number
  koszt: number
  /** Ile pól bez drutu jest na początku, na końcu i najwięcej z rzędu; null, dopóki nikt nie zapytał */
  gole: {przod: number; tyl: number; most: number} | null
}

const AT: Miejsce = {x: 0, y: 0, z: 0, angle: 0}
/** Na skos odcinek zaczyna się i kończy w rogu, więc tyle od niego liczy się jeszcze pole, po którym biegnie */
const ROG = 0.3
/** Pole drogi pod tym miejscem odcinka */
export function poleOdcinka(o: Odcinek, s = o.linia.long / 2): Point {
  if (isDiagonal(o.wjazd) && s < ROG) return zaBrama(o.linia.p[0]!, o.linia.p[1]!, o.wjazd)
  if (isDiagonal(o.wyjazd) && o.linia.long - s < ROG) return zaBrama(o.linia.p.at(-4)!, o.linia.p.at(-3)!, opposite(o.wyjazd))
  naLinii(o.linia, s, AT)
  return {x: Math.floor(AT.x), y: Math.floor(AT.y)}
}

/** Tyle pól liczy się za jeden skręt w lewo, w prawo, przejazd przez skrzyżowanie i zmianę pasa */
const KOSZT = {lewo: 2.5, prawo: 1, krzyz: 0.6, pas: 1.2, nawrot: 14} as const
/** Buspas jest po to, żeby nim jechać */
const BUSPAS = 0.85
const MAX_BIEG = 48
const MAX_STANOW = 60_000
const NAJWIECEJ_BIEGOW = 60_000
/** Tyle rozwidleń sprawdza się między przerwami, gdy szuka się sąsiednich przystanków */
const NA_RATE = 60
/** Po ilu polach na sekundę koszt pola to jeden */
const WZOR = 6

export class Nawigacja {
  readonly #view: NaviView
  readonly #biegi = new Map<number, {biegi: Bieg[]; slad: Slad}>()
  readonly #tempa = new WeakMap<Odcinek, {v: number; x: number; y: number; kiedy: number}>()
  #siec = 0
  /** Rośnie, gdy ktoś powiesi albo zdejmie drut nad jezdnią */
  drut = 0

  constructor(view: NaviView) {
    this.#view = view
  }

  #swiezo(): void {
    if (this.#siec === this.drut) return
    this.#siec = this.drut
    for (const {biegi} of this.#biegi.values()) for (const b of biegi) b.gole = null
  }

  /** Najszybciej, jak wolno na tym odcinku: znak, miejscowość i łuk */
  tempo(o: Odcinek): number {
    const w = this.#view
    const known = this.#tempa.get(o)
    if (known && known.kiedy === w.mapa.kiedy(known.x, known.y)) return known.v
    naLinii(o.linia, o.linia.long / 2, AT)
    const [x, y] = [Math.floor(AT.x), Math.floor(AT.y)]
    const wezel = w.spis?.na(x, y)[0]
    const lacznica = wezel ? (w.spis?.lacznica(AT.x, AT.y, AT.z) ?? null) : null
    const v = Math.min(tempoLuku(o), ograniczenie(w, x, y, wezel ? wezel.kind : w.surface(x, y), lacznica))
    this.#tempa.set(o, {v, x, y, kiedy: w.mapa.kiedy(x, y)})
    return v
  }

  #koszt(o: Odcinek): number {
    const {x, y} = poleOdcinka(o)
    const limit = Math.min(WZOR, Math.max(2, this.#view.spis?.na(x, y).length ? WZOR : roadType(this.#view.surface(x, y)).limit))
    const pole = (o.linia.long * WZOR) / limit
    if (o.krzyz) return pole + KOSZT.krzyz + (o.skret < 0 ? KOSZT.lewo : o.skret === 1 ? KOSZT.prawo : o.skret === 2 ? KOSZT.nawrot : 0)
    return pole * (o.rodzaj === 'bus' ? BUSPAS : 1) + (o.skret === 2 ? 4 : 0)
  }

  /** Dokąd wolno autobusowi z końca odcinka: na torowisko nie, na buspas owszem */
  dalej(o: Odcinek): Odcinek[] {
    return this.#view.mapa.dalej(o).filter(k => k.rodzaj !== 'tramwaj')
  }

  /** Pas obok w tę samą stronę: `side` 1 to prawy, -1 lewy. Null, gdy go nie ma albo jezdnia właśnie skręca. */
  sasiad(o: Odcinek, side: 1 | -1): Odcinek | null {
    if (!prosty(o) || o.nr < 0) return null
    const {x, y} = poleOdcinka(o)
    const own = wlot(o)
    let best: Odcinek | null = null
    let near = 0.45
    const r = turn(o.wjazd, 2)
    for (const k of this.#view.mapa.ziemia(x, y)?.odcinki ?? []) {
      if (k === o || k.rodzaj === 'tramwaj' || k.wjazd !== o.wjazd || !prosty(k)) continue
      const b = wlot(k)
      const bok = ((b.x - own.x) * UX[r]! + (b.y - own.y) * UY[r]!) * side
      if (bok > 0.1 && bok < near) [best, near] = [k, bok]
    }
    return best
  }

  /** Zmiana pasa zaczęta na początku `o`: przez dwa pola, a na krótkim odcinku przez jedno */
  zmiana(o: Odcinek, side: 1 | -1): Odcinek | null {
    const obok = this.sasiad(o, side)
    if (!obok) return null
    const [o2, k2] = [this.dalej(o), this.dalej(obok)]
    const dlugo = o2.length === 1 && k2.length === 1 && prosty(o2[0]!) && prosty(k2[0]!) && !o2[0]!.krzyz && obok.stop === undefined
    return lacznik(wlot(o), wylot(dlugo ? k2[0]! : obok))
  }

  /** Nawrót w poprzek skrzyżowania, z lewego pasa ulicy na jej lewy pas z powrotem */
  nawrot(o: Odcinek): Odcinek | null {
    const p = this.#view.mapa.przed(o)
    if (p?.rodzaj !== 'skrzyzowanie' || !p.ramiona || p.bariera) return null
    const ramie = p.ramiona.find(a => a.d === opposite(o.wyjazd) && a.wloty.some(b => blisko(b, wylot(o))))
    const na = ramie?.wyloty.findLast(b => b.rodzaj !== 'tramwaj')
    if (!ramie || !na || !blisko(ramie.wloty.findLast(b => b.rodzaj !== 'tramwaj') ?? na, wylot(o))) return null
    return {...lacznik(wylot(o), na), krzyz: true}
  }

  /**
   * Dokąd pojedzie ten, kto prowadzi sam: `steer` to kierownica, a `kurs` kierunek sprzed ronda, żeby jadący prosto zjechał
   * z niego po drugiej stronie. Serwer tak jedzie, a pulpit tak zapowiada.
   */
  wybierz(last: Odcinek, steer: Steer, kurs: Dir | null): {o: Odcinek; kurs: Dir | null} | null {
    const options = this.dalej(last)
    if (!options.length) {
      const back = this.nawrot(last)
      return back && {o: back, kurs: null}
    }
    const circle = options.find(o => o.krag)
    if (circle || last.krag) {
      const from = kurs ?? last.wjazd
      const out = options.find(o => !o.krag)
      const by = out ? (out.wyjazd - from + 8) & 7 : -1
      const want = steer > 0 ? 2 : steer < 0 ? 6 : 0
      return {o: out && (by === want || !circle) ? out : (circle ?? out!), kurs: from}
    }
    if (options.length === 1) {
      const only = options[0]!
      return {o: (steer && !only.krzyz && this.zmiana(only, steer)) || only, kurs: null}
    }
    // Bez skręcania jedzie się prosto, a gdy prosto się nie da, tam, gdzie prowadzi pas
    const wrong = (o: Odcinek): number => (o.skret === steer ? 0 : o.skret === 2 ? 3 : o.skret === 0 ? 1 : 2)
    return {o: options.reduce((a, b) => (wrong(b) < wrong(a) ? b : a)), kurs: null}
  }

  /** Rozwidlenie na końcu odcinka. Zapamiętane, dopóki nikt nie przebuduje drogi gdzieś przy którymś z biegów. */
  #od(o: Odcinek): {biegi: Bieg[]; slad: Slad} {
    const {mapa} = this.#view
    const known = this.#biegi.get(o.do)
    if (known?.slad.aktualny) {
      mapa.dolicz(known.slad)
      return known
    }
    if (this.#biegi.size > NAJWIECEJ_BIEGOW) this.#biegi.clear()
    const {wynik, slad} = mapa.sledz(() => this.#policz(o))
    const nowe = {biegi: wynik, slad}
    this.#biegi.set(o.do, nowe)
    return nowe
  }

  #policz(o: Odcinek): Bieg[] {
    const list: Bieg[] = []
    for (const k of this.dalej(o)) {
      list.push(this.#bieg(k))
      if (k.nr < 0 || k.krzyz) continue
      for (const side of [1, -1] as const) {
        const z = this.zmiana(k, side)
        if (z) list.push({odc: [z], long: z.linia.long, koszt: z.linia.long + KOSZT.pas, gole: null})
      }
    }
    const back = this.nawrot(o)
    if (back) list.push({odc: [back], long: back.linia.long, koszt: back.linia.long + KOSZT.nawrot, gole: null})
    return list
  }

  #bieg(first: Odcinek): Bieg {
    const odc = [first]
    let long = first.linia.long
    let koszt = this.#koszt(first)
    for (let last = first; odc.length < MAX_BIEG;) {
      const next = this.dalej(last)
      const k = next[0]
      if (next.length !== 1 || !k || k === first) break
      // Na początku szerokiej jezdni wybiera się pas, więc to też rozwidlenie
      if (k.nr >= 0 && !k.krzyz && (last.krzyz || last.nr < 0) && (this.sasiad(k, 1) || this.sasiad(k, -1))) break
      if (this.#view.mapa.przed(last)?.rodzaj === 'skrzyzowanie') break
      odc.push(k)
      long += k.linia.long
      koszt += this.#koszt(k)
      last = k
    }
    return {odc, long, koszt, gole: null}
  }

  #gole(b: Bieg): NonNullable<Bieg['gole']> {
    if (b.gole) return b.gole
    let [przod, tyl, most] = [0, 0, 0]
    let caly = true
    for (const o of b.odc) {
      if (this.podDrutem(o)) {
        if (caly) przod = tyl
        caly = false
        tyl = 0
      } else {
        tyl += o.linia.long
        most = Math.max(most, tyl)
      }
    }
    if (caly) przod = tyl
    return (b.gole = {przod, tyl, most})
  }

  /** Drut nad całym odcinkiem: na skrzyżowaniu liczy się każde pole po drodze */
  podDrutem(o: Odcinek): boolean {
    const {siec} = this.#view
    if (!siec) return false
    const {long} = o.linia
    for (let s = Math.min(0.1, long / 2); s < long; s += 0.8) {
      const p = poleOdcinka(o, s)
      if (!siec.call(this.#view, p.x, p.y)) return false
    }
    return true
  }

  /**
   * Najlepsza droga z odcinka `o` (z miejsca `s` na nim) do któregoś z celów. `zasieg` to pola, które pojazd przejedzie bez
   * drutu: Infinity dla autobusu; `zapas` to ile mu jeszcze zostało. Dróg droższych niż `most` nie szuka.
   */
  trasa(o: Odcinek, s: number, cele: readonly Cel[], zasieg = Infinity, zapas = zasieg, most = Infinity): Trasa | null {
    this.#swiezo()
    if (!cele.length) return null
    const tu = cele.find(c => c.o.od === o.od && c.o.do === o.do && c.s >= s - 0.05 && c.kara < 1)
    if (tu) return {odc: [], cel: tu, long: tu.s - s}
    const punkty = cele.map(c => wlot(c.o))
    const zgadnij = (x: number, y: number): number => {
      let best = Infinity
      for (const p of punkty) {
        const [dx, dy] = [Math.abs(p.x - x), Math.abs(p.y - y)]
        best = Math.min(best, Math.max(dx, dy) + 0.414 * Math.min(dx, dy))
      }
      return best * BUSPAS
    }
    interface Stan {
      b: Bieg
      z: number
      koszt: number
      prad: number
      /** Koniec w celu, który leży na odcinku `n` tego biegu */
      cel?: Cel
      n?: number
    }
    const stany: Stan[] = []
    /** Najtańsze dojazdy do rozwidlenia; droższy zostaje tylko wtedy, gdy trolejbus dojeżdża nim z pełniejszą baterią */
    const best = new Map<number, [koszt: number, prad: number][]>()
    const heap = new MinHeap()
    const dodaj = (from: Odcinek, z: number, koszt: number, prad: number): void => {
      for (const b of this.#od(from).biegi) {
        let left = prad
        if (zasieg < Infinity) {
          const g = this.#gole(b)
          if (g.przod > prad || g.most > zasieg) continue
          left = g.przod >= b.long - 1e-6 ? prad - g.przod : zasieg - g.tyl
        }
        for (const cel of cele) {
          const n = b.odc.findIndex(k => k.od === cel.o.od && k.do === cel.o.do)
          if (n < 0) continue
          let far = cel.s + cel.kara
          for (let i = 0; i < n; i++) far += this.#koszt(b.odc[i]!)
          heap.push(stany.push({b, z, koszt: koszt + far, prad: left, cel, n}) - 1, koszt + far)
        }
        const sum = koszt + b.koszt
        const last = b.odc.at(-1)!
        const known = best.get(last.do)
        if (known?.some(([k, p]) => k <= sum && p >= left)) continue
        best.set(last.do, [...(known ?? []).filter(([k, p]) => k < sum || p > left), [sum, left]])
        const {x, y} = wylot(last)
        heap.push(stany.push({b, z, koszt: sum, prad: left}) - 1, sum + zgadnij(x, y))
      }
    }
    dodaj(o, -1, 0, zapas)
    for (let n = 0; heap.size && n < MAX_STANOW; n++) {
      const i = heap.pop()
      const st = stany[i]!
      if (st.koszt > most) return null
      if (!st.cel) {
        const last = st.b.odc.at(-1)!
        if (best.get(last.do)!.some(([k, p]) => k < st.koszt && p >= st.prad)) continue
        dodaj(last, i, st.koszt, st.prad)
        continue
      }
      const parts: Odcinek[][] = [st.b.odc.slice(0, st.n! + 1)]
      for (let k = st.z; k >= 0; k = stany[k]!.z) parts.push(stany[k]!.b.odc)
      const odc = parts.reverse().flat()
      let long = o.linia.long - s + st.cel.s
      for (let k = 0; k < odc.length - 1; k++) long += odc[k]!.linia.long
      return {odc, cel: st.cel, long}
    }
    return null
  }

  /**
   * Czy z któregoś z pasów `od` da się dojechać do któregoś z celów drogą nie droższą niż `most`. Odpowiada tak samo jak `trasa`,
   * tylko nie mówi którędy. Liczy na raty, bo żeby powiedzieć „nie”, trzeba zajrzeć w każdą ulicę dookoła.
   */
  *dojedzie(od: readonly Odcinek[], cele: readonly Cel[], most: number): Generator<void, boolean> {
    this.#swiezo()
    if (!cele.length || !od.length) return false
    if (od.some(o => cele.some(c => c.o.od === o.od && c.o.do === o.do && c.kara < 1))) return true
    const szukane = new Map<number, Cel[]>()
    for (const c of cele) szukane.set(c.o.od, [...(szukane.get(c.o.od) ?? []), c])
    const punkty = cele.map(c => wlot(c.o))
    const best = new Map<number, number>()
    const kolejka: {o: Odcinek; koszt: number}[] = od.map(o => ({o, koszt: 0}))
    const heap = new MinHeap()
    for (const i of kolejka.keys()) heap.push(i, 0)
    for (let n = 1; heap.size; n++) {
      if (n % NA_RATE === 0) {
        yield
        this.#swiezo()
      }
      const {o, koszt} = kolejka[heap.pop()]!
      if (koszt > (best.get(o.do) ?? Infinity)) continue
      for (const b of this.#od(o).biegi) {
        for (const [i, k] of b.odc.entries())
          for (const c of szukane.get(k.od) ?? []) {
            if (c.o.do !== k.do) continue
            if (b.odc.slice(0, i).reduce((sum, e) => sum + this.#koszt(e), koszt + c.s + c.kara) <= most) return true
          }
        const last = b.odc.at(-1)!
        const sum = koszt + b.koszt
        if ((best.get(last.do) ?? Infinity) <= sum) continue
        best.set(last.do, sum)
        const {x, y} = wylot(last)
        let zostalo = Infinity
        for (const p of punkty) {
          const [dx, dy] = [Math.abs(p.x - x), Math.abs(p.y - y)]
          zostalo = Math.min(zostalo, Math.max(dx, dy) + 0.414 * Math.min(dx, dy))
        }
        // W linii prostej liczy się tu ciut za dużo, stąd zapas
        const razem = sum + zostalo * BUSPAS
        if (razem <= most * 1.1) heap.push(kolejka.push({o: last, koszt: sum}) - 1, razem)
      }
    }
    return false
  }

  /** Jak daleko pasami jest do każdego z celów, od najbliższego; cele, do których nie da się dojechać, odpadają. Liczy na raty. */
  *przeglad(o: Odcinek, cele: ReadonlyMap<number, readonly Cel[]>, zasieg = Infinity, most = 6000): Generator<void, Map<number, number>> {
    this.#swiezo()
    const out = new Map<number, number>()
    const szukane = new Map<number, number>()
    for (const [id, list] of cele) for (const c of list) szukane.set(c.o.od, id)
    const best = new Map<number, number>()
    const kolejka: {o: Odcinek; far: number; prad: number}[] = [{o, far: 0, prad: zasieg}]
    const heap = new MinHeap()
    heap.push(0, 0)
    for (let n = 0; heap.size && n < most && out.size < cele.size; n++) {
      if (n % NA_RATE === NA_RATE - 1) {
        yield
        this.#swiezo()
      }
      const {o: from, far, prad} = kolejka[heap.pop()]!
      for (const b of this.#od(from).biegi) {
        let left = prad
        if (zasieg < Infinity) {
          const g = this.#gole(b)
          if (g.przod > prad || g.most > zasieg) continue
          left = g.przod >= b.long - 1e-6 ? prad - g.przod : zasieg - g.tyl
        }
        let sum = far
        for (const k of b.odc) {
          const id = szukane.get(k.od)
          if (id !== undefined && !(out.get(id)! <= sum)) out.set(id, sum)
          sum += k.linia.long
        }
        const last = b.odc.at(-1)!
        if ((best.get(last.do) ?? Infinity) <= sum) continue
        best.set(last.do, sum)
        heap.push(kolejka.push({o: last, far: sum, prad: left}) - 1, sum)
      }
    }
    return out
  }

  /**
   * Z których miejsc da się dojechać do któregoś z celów i ile to pól; te, z których się nie da, odpadają. Ulice ogląda się raz
   * dla wszystkich, a dopiero potem szuka wstecz, od celów, więc trzysta autobusów kosztuje niewiele więcej niż jeden.
   * `zasieg` to pola, które pojazd przejedzie bez drutu, tak jak w `trasa`. Liczy na raty.
   */
  *zbiega(
    skad: readonly {id: number; o: Odcinek; s: number; zasieg: number}[],
    cele: readonly Cel[]
  ): Generator<void, Map<number, number>> {
    this.#swiezo()
    const out = new Map<number, number>()
    const szukane = new Map<number, Cel[]>()
    for (const c of cele) szukane.set(c.o.od, [...(szukane.get(c.o.od) ?? []), c])
    /** Rozwidlenie -> skąd i którędy się na nie wjeżdża */
    const wstecz = new Map<number, {z: number; b: Bieg}[]>()
    /** Biegi, na których leży cel, i ile do niego od ich początku */
    const przyCelu: {z: number; b: Bieg; far: number}[] = []
    const grupy = new Map<number, (typeof skad)[number][]>()
    const byly = new Set<number>()
    const stos: Odcinek[] = []
    const obejrzyj = (o: Odcinek): void => {
      if (byly.has(o.do)) return
      byly.add(o.do)
      stos.push(o)
    }
    for (const one of cele.length ? skad : []) {
      const {id, o, s, zasieg} = one
      const tu = szukane.get(o.od)?.find(c => c.o.do === o.do && c.s >= s - 0.05 && c.kara < 1)
      if (tu) {
        out.set(id, Math.max(0, tu.s - s))
        continue
      }
      grupy.set(zasieg, [...(grupy.get(zasieg) ?? []), one])
      obejrzyj(o)
    }
    for (let n = 1; stos.length; n++) {
      // Za pierwszym razem każde rozwidlenie trzeba dopiero policzyć, więc rata jest krótka
      if (n % (NA_RATE / 3) === 0) {
        yield
        this.#swiezo()
      }
      const o = stos.pop()!
      biegi: for (const b of this.#od(o).biegi) {
        let far = 0
        for (const k of b.odc) {
          const cel = szukane.get(k.od)?.find(c => c.o.do === k.do)
          if (cel) {
            przyCelu.push({z: o.do, b, far: far + cel.s})
            continue biegi
          }
          far += k.linia.long
        }
        const last = b.odc.at(-1)!
        const lista = wstecz.get(last.do)
        if (lista) lista.push({z: o.do, b})
        else wstecz.set(last.do, [{z: o.do, b}])
        obejrzyj(last)
      }
    }

    for (const [zasieg, lista] of grupy) {
      const czekaja = new Set(lista.map(one => one.o.do))
      /** Drogi z rozwidlenia do celu, od najkrótszej: dłuższa liczy się tylko wtedy, gdy wystarcza na nią słabsza bateria */
      const znane = new Map<number, {far: number; prad: number}[]>()
      const stany: {nr: number; far: number; prad: number}[] = []
      const heap = new MinHeap()
      const gorsza = (nr: number, far: number, prad: number): boolean => znane.get(nr)?.some(q => q.far <= far && q.prad <= prad) ?? false
      /** `potem` to bateria potrzebna na końcu tego biegu */
      const dodaj = (nr: number, b: Bieg, far: number, potem: number): void => {
        let prad = 0
        if (zasieg < Infinity) {
          const g = this.#gole(b)
          const goly = g.przod >= b.long - 1e-6
          prad = goly ? g.przod + potem : g.przod
          if (g.most > zasieg || prad > zasieg || (!goly && zasieg - g.tyl < potem)) return
        }
        if (!gorsza(nr, far, prad)) heap.push(stany.push({nr, far, prad}) - 1, far)
      }
      for (const {z, b, far} of przyCelu) dodaj(z, b, far, 0)
      for (let n = 1; heap.size && czekaja.size; n++) {
        if (n % (NA_RATE * 3) === 0) {
          yield
          this.#swiezo()
        }
        const {nr, far, prad} = stany[heap.pop()]!
        if (gorsza(nr, far, prad)) continue
        znane.set(nr, [...(znane.get(nr) ?? []), {far, prad}])
        czekaja.delete(nr)
        for (const {z, b} of wstecz.get(nr) ?? []) dodaj(z, b, far + b.long, prad)
      }
      for (const {id, o, s} of lista) {
        const [droga] = znane.get(o.do) ?? []
        if (droga) out.set(id, o.linia.long - s + droga.far)
      }
    }
    return out
  }
  /**
   * Na które z miejsc trafi się pasami, zanim minie się inne: za spotkanym nie szuka się już dalej, bo to sprawa tamtego.
   * `cele` to początek pasa -> miejsce, a wynik to miejsce -> ile pól. Liczy na raty, bo miasta bywają ogromne.
   */
  *sasiedzi(
    o: Odcinek,
    s: number,
    cele: ReadonlyMap<number, {nr: number; s: number}>,
    zasieg = Infinity,
    daleko = 1600
  ): Generator<void, Map<number, number>> {
    this.#swiezo()
    const czytane: Slad[] = []
    const out = new Map<number, number>()
    const best = new Map<number, number>()
    const kolejka: {o: Odcinek; far: number; prad: number}[] = [{o, far: o.linia.long - s, prad: zasieg}]
    const heap = new MinHeap()
    heap.push(0, 0)
    for (let n = 1; heap.size; n++) {
      if (n % NA_RATE === 0) {
        yield
        this.#swiezo()
        // Ktoś w przerwie przebudował drogę: to, co już wiadomo, wystarczy, bo i tak trzeba będzie policzyć od nowa
        if (czytane.some(slad => !slad.aktualny)) return out
      }
      const {o: from, far, prad} = kolejka[heap.pop()]!
      const {biegi, slad} = this.#od(from)
      czytane.push(slad)
      biegi: for (const b of biegi) {
        let left = prad
        if (zasieg < Infinity) {
          const g = this.#gole(b)
          if (g.przod > prad || g.most > zasieg) continue
          left = g.przod >= b.long - 1e-6 ? prad - g.przod : zasieg - g.tyl
        }
        let sum = far
        for (const k of b.odc) {
          const cel = cele.get(k.od)
          if (cel) {
            if (!(out.get(cel.nr)! <= sum + cel.s)) out.set(cel.nr, sum + cel.s)
            continue biegi
          }
          sum += k.linia.long
        }
        const last = b.odc.at(-1)!
        if (sum > daleko || (best.get(last.do) ?? Infinity) <= sum) continue
        best.set(last.do, sum)
        heap.push(kolejka.push({o: last, far: sum, prad: left}) - 1, sum)
      }
    }
    return out
  }

  /** Czy odcinek wciąż leży na mapie; dosztukowany żyje tak długo, jak pasy na jego końcach */
  istnieje(o: Odcinek): boolean {
    const {x, y} = poleOdcinka(o, Math.min(0.05, o.linia.long / 2))
    const na = this.#view.mapa.na(x, y)
    if (na.some(p => p.odcinki.some(k => k.od === o.od && k.do === o.do))) return true
    if (o.nr >= 0) return false
    // Pas, z którego wolno tylko zawrócić, nie ma na skrzyżowaniu żadnego dalszego ciągu, więc patrzy się po obu stronach styku
    const styk = (b: Brama, numer: number): boolean =>
      [b.d, opposite(b.d)].some(d => {
        const {x, y} = zaBrama(b.x, b.y, d)
        return this.#view.mapa.na(x, y).some(p => p.odcinki.some(k => k.od === numer || k.do === numer))
      })
    return styk(wlot(o), o.od) && styk(wylot(o), o.do)
  }
}

const blisko = (a: Point, b: Point): boolean => Math.abs(a.x - b.x) < 0.03 && Math.abs(a.y - b.y) < 0.03

/** Tyle przed końcem pola przystanku staje czoło */
const CZOLO = 0.05
/** Drugi kierunek wymaga przejścia przez jezdnię, a drugi pas zatrzymuje cały ruch */
const NA_DRUGA_STRONE = 12
const ZE_SRODKA = 18
/** Tyle w prawo od pasa stoi się w zatoce: drzwiami przy peronie, a reszta przejeżdża obok */
export const W_ZATOCE = 0.36

/**
 * Gdzie na przystanku staje autobus: przy krawężniku od strony wiaty, a z naprzeciwka po drugiej stronie jezdni.
 * Jeden przystanek obsługuje oba kierunki, tak samo jak tramwajowy. Zatoka jest tylko po stronie wiaty: na pierwszym jej polu
 * się zjeżdża, a na ostatnim wraca na pas. Na skrzyżowaniu się nie staje, tylko tuż przed nim.
 */
export function miejscaPrzystanku(mapa: MapaPasow, s: Stojacy): Cel[] {
  const kind = stopTypeOf(s)
  const out: Cel[] = []
  for (const d of [s.axis, opposite(s.axis)]) {
    const prosto = d === s.axis
    const cala = prosto && kind.zatoka ? kind.long - 1 : 0
    const pod = (k: number): Plyta | null => mapa.ziemia(s.x + DX[d] * k, s.y + DY[d] * k)
    let czolo = Math.max(0, cala - 1) >> 1
    while (czolo >= 0 && pod(czolo)?.rodzaj === 'skrzyzowanie') czolo--
    const plyta = pod(czolo)
    if (!plyta || plyta.rodzaj === 'skrzyzowanie') continue
    let zatoka = 0
    while (zatoka < cala && pod(czolo - zatoka)?.odcinki.some(o => o.wjazd === d && prosty(o))) zatoka++
    // Na jednym polu autobus nie zdąży się wyprostować, więc staje na pasie
    if (zatoka < 2) zatoka = 0
    const r = turn(d, 2)
    const pasy = plyta.odcinki
      .filter(o => o.rodzaj !== 'tramwaj' && Math.abs(turnBetween(o.wjazd, d)) <= 1 && (o.skret !== 2 || o.wjazd === d))
      // Od krawężnika do środka jezdni
      .toSorted((a, b) => prawo(b, r) - prawo(a, r))
    pasy.forEach((o, i) => {
      // Na końcu ślepej ulicy wysiada się przed nawrotem
      const konc = o.skret === 2 ? 0.45 : Math.min(o.linia.long - CZOLO, o.stop === undefined ? Infinity : o.stop - 0.02)
      out.push({
        o,
        s: Math.max(0.1, konc),
        kara: (prosto ? 0 : NA_DRUGA_STRONE) + (i ? ZE_SRODKA + i : 0),
        ...(zatoka && !i && {zatoka})
      })
    })
  }
  return out
}

const prawo = (o: Odcinek, r: Dir): number => wlot(o).x * DX[r] + wlot(o).y * DY[r]
