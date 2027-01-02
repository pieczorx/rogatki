import {REFUND} from './balance.ts'
import {carAt, footAt, scina} from './drogi.ts'
import {bit, type Dir, dirTo, DX, DY, inWorld, opposite, type Point, SIDES, tileKey} from './geo.ts'
import {type Msg, msg} from './i18n/tlumacz.ts'
import {naWprost, type PoleTasmy, ramiona} from './poleTasmy.ts'
import type {TileView} from './rail.ts'
import {MAX_TASMY, type TasmaInfo} from './transport.ts'
import {isBuildable, isWater} from './worldgen.ts'
import {type LandView, moze, plotAt} from './ziemia.ts'

/**
 * Gdzie wolno położyć taśmę i ile to kosztuje. Na trawie leży na wierzchu, pod ulicą i torem przechodzi przepustem, a w chodniku
 * jedzie pod kratą, więc chodnik zostaje cały i dalej widać, co wiezie.
 */

/** Złotych za pole na trawie i pod kratą, a potem za pole przepustu i za bramkę w ścianie */
export const CENA_TASMY = 40
export const CENA_PRZEPUSTU = 120
export const CENA_BRAMKI = 150
/** Tyle pól z rzędu najdłużej jedzie pod ulicami i torami */
export const MAX_PRZEPUST = 8

export interface TasmaView extends TileView, LandView {
  kind: TileView['kind']
  road: TileView['road']
  surface(x: number, y: number): number
  tasma(x: number, y: number): PoleTasmy | undefined
  /** Numer budynku albo przystanku z rampą, którego ściana stoi na tym polu; null, gdy nie ma tu czego podłączać */
  koniecNa(x: number, y: number): number | null
  /** Budynek, który stoi łukiem nad tym polem */
  under?(x: number, y: number): object | undefined
  trackOwner?(x: number, y: number): number
}

export type Podloze = 'ziemia' | 'krata' | 'przepust'

/** Na czym leży taśma w tym miejscu. Zmienia się samo, gdy ktoś położy nad nią drogę albo ją zerwie. */
export const podlozeTasmy = (view: Pick<TasmaView, 'road' | 'surface' | 'rail' | 'tram'>, x: number, y: number): Podloze =>
  carAt(view, x, y) || view.rail(x, y) || view.tram(x, y) || (!view.road(x, y) && scina(view, x, y))
    ? 'przepust'
    : footAt(view, x, y)
      ? 'krata'
      : 'ziemia'

/** Dlaczego na tym polu taśmy nie będzie; null, gdy może być */
export function zleMiejsce(view: TasmaView, me: number, x: number, y: number): Msg | null {
  if (!inWorld(x, y)) return 'Tam kończy się świat'
  if (view.bridge(x, y)) return 'Po moście taśma nie przejdzie'
  const kind = view.kind(x, y)
  if (isWater(kind)) return 'Taśma nie pływa. Poprowadź ją lądem.'
  if (!isBuildable(kind)) return 'Dla taśmy jest tu za stromo'
  if (view.wiadukt?.(x, y) || view.podEstakada?.(x, y)) return 'Pod wiaduktem i na rampie taśma się nie zmieści'
  if (view.blocked(x, y) || view.przodDomu?.(x, y) || view.under?.(x, y)) return 'Coś tu stoi'
  const czyja = view.tasma(x, y)
  if (czyja && !moze(view, me, czyja.owner)) return 'To cudza taśma'
  // Ulica gminy jest dla wszystkich, a na cudzej ziemi i pod cudzym torem potrzebna jest zgoda
  const ziemia = view.parcel(plotAt(x, y))?.owner
  if (view.road(x, y) && ziemia && !moze(view, me, ziemia)) return 'To droga na cudzej ziemi'
  const tor = view.rail(x, y) || view.tram(x, y) ? (view.trackOwner?.(x, y) ?? 0) : 0
  return tor && !moze(view, me, tor) ? 'To cudzy tor' : null
}

/**
 * Ile wraca za jedno pole razem z bramkami. Przepust oddaje tyle co zwykłe pole: inaczej polna droga położona na taśmie
 * podnosiłaby jej wartość i dałoby się na tym zarabiać.
 */
export const zwrotTasmy = (t: Pick<TasmaInfo, 'bramki'>): number => (CENA_TASMY + (t.bramki?.length ?? 0) * CENA_BRAMKI) * REFUND

/** Tyle bramek ma najwyżej jedna taśma ze wszystkimi odnogami: każda wysyła towar do każdej, więc setka zajęłaby cały serwer */
export const MAX_BRAMEK = 30
type Zmieniane = Point & {m: number; bramki?: readonly unknown[]}

/** Czy po tej zmianie taśma, do której należą te pola, miałaby za dużo bramek */
export function zaDuzoBramek(view: TasmaView, zmienione: readonly Zmieniane[]): boolean {
  const byly = new Set(zmienione.map(t => tileKey(t.x, t.y)))
  const kolejka = [...zmienione]
  let n = 0
  for (const t of kolejka) {
    n += t.bramki?.length ?? 0
    if (n > MAX_BRAMEK) return true
    for (const d of SIDES) {
      const [x, y] = [t.x + DX[d], t.y + DY[d]]
      const key = tileKey(x, y)
      if (!(t.m & bit(d)) || byly.has(key)) continue
      byly.add(key)
      const obok = view.tasma(x, y)
      if (obok) kolejka.push({...obok, x, y})
    }
  }
  return false
}
export const ZA_DUZO_BRAMEK = msg('Jedna taśma ma najwyżej {n} {n|bramkę|bramki|bramek}. Połóż obok drugą.', {n: MAX_BRAMEK})

/** Bramka, która powstanie na końcu taśmy */
export interface NowaBramka extends Point {
  dir: Dir
  /** `wy` zabiera z budynku, a `we` do niego wkłada */
  rola: 'wy' | 'we'
  /** Budynek albo przystanek po drugiej stronie ściany */
  koniec: number
}

export interface PlanTasmy {
  error: Msg | null
  /** Pole, o którym mówi błąd */
  at?: Point
  /** Pola, które się zmienią, z nowymi połączeniami */
  pola: (Point & {m: number; nowe: boolean})[]
  bramki: NowaBramka[]
  /** Bez ceny ziemi */
  cost: number
  /** Długość w polach */
  dlugosc: number
}

/** Ściana, do której ma się dopiąć koniec taśmy: najlepiej ta na wprost, a potem pierwsza z brzegu */
function sciana(view: TasmaView, p: Point, obok: Point | undefined, koniec: number): Dir | null {
  const wprost = obok && dirTo(obok.x, obok.y, p.x, p.y)
  const strony = wprost == null ? SIDES : [wprost, ...SIDES.filter(d => d !== wprost)]
  return strony.find(d => view.koniecNa(p.x + DX[d], p.y + DY[d]) === koniec) ?? null
}

/**
 * Sprawdza taśmę położoną po kolei przez te pola. `z` i `dokad` to numery budynków albo przystanków na końcach: tam same powstają
 * bramki. Koniec bez budynku musi dotykać taśmy, która już leży.
 */
export function planujTasme(view: TasmaView, me: number, path: readonly Point[], z: number | null, dokad: number | null): PlanTasmy {
  const plan: PlanTasmy = {error: null, pola: [], bramki: [], cost: 0, dlugosc: path.length}
  const zle = (error: Msg, at?: Point): PlanTasmy => ({...plan, error, ...(at && {at: {x: at.x, y: at.y}})})
  if (!path.length) return zle('Wskaż, skąd i dokąd ma jechać taśma')
  if (path.length > MAX_TASMY) return zle(msg('Taśma sięga najdalej na {n} {n|pole|pola|pól}. Dalej wożą pociągi.', {n: MAX_TASMY}))
  if (z !== null && z === dokad) return zle('Taśma musi prowadzić do innego budynku')
  const pola = new Map<number, {x: number; y: number; m: number; nowe: boolean}>()
  for (const [i, p] of path.entries()) {
    const powod = zleMiejsce(view, me, p.x, p.y)
    if (powod) return zle(powod, p)
    const key = tileKey(p.x, p.y)
    let pole = pola.get(key)
    if (!pole) {
      const stara = view.tasma(p.x, p.y)
      pola.set(key, (pole = {x: p.x, y: p.y, m: stara?.m ?? 0, nowe: !stara}))
    }
    const przed = path[i - 1]
    if (!przed) continue
    const d = dirTo(przed.x, przed.y, p.x, p.y)
    if (d === null || !SIDES.includes(d)) return zle('Taśma skręca tylko pod kątem prostym', p)
    pola.get(tileKey(przed.x, przed.y))!.m |= bit(d)
    pole.m |= bit(opposite(d))
  }

  const [first, last] = [path[0]!, path.at(-1)!]
  for (const [p, obok, koniec, rola] of [
    [first, path[1], z, 'wy'],
    [last, path.at(-2), dokad, 'we']
  ] as const) {
    if (koniec === null) {
      if (!view.tasma(p.x, p.y)) return zle('Oba końce muszą dotykać budynku, rampy albo taśmy, która już leży', p)
      continue
    }
    const dir = sciana(view, p, obok, koniec)
    if (dir === null) return zle('Koniec taśmy musi dotykać ściany', p)
    plan.bramki.push({x: p.x, y: p.y, dir, rola, koniec})
  }

  let pod = 0
  for (const p of path) {
    const przepust = podlozeTasmy(view, p.x, p.y) === 'przepust'
    pod = przepust ? pod + 1 : 0
    if (pod > MAX_PRZEPUST)
      return zle(msg('Przepust ma najwyżej {n} {n|pole|pola|pól}. Wyjdź z taśmą na wierzch między ulicami.', {n: MAX_PRZEPUST}), p)
  }
  const zBramkami: Zmieniane[] = []
  for (const pole of pola.values()) {
    const stara = view.tasma(pole.x, pole.y)
    const nowe = plan.bramki.filter(b => b.x === pole.x && b.y === pole.y && !stara?.bramki?.some(o => o.dir === b.dir))
    const bramki = [...(stara?.bramki ?? []), ...nowe]
    zBramkami.push({x: pole.x, y: pole.y, m: pole.m, bramki})
    const przepust = podlozeTasmy(view, pole.x, pole.y) === 'przepust'
    if (przepust && !naWprost(ramiona({m: pole.m, bramki}))) return zle('Pod ulicą i torem taśma biegnie tylko prosto', pole)
    if (pole.nowe) plan.cost += przepust ? CENA_PRZEPUSTU : CENA_TASMY
    if (pole.nowe || pole.m !== stara?.m) plan.pola.push(pole)
  }
  if (zaDuzoBramek(view, zBramkami)) return zle(ZA_DUZO_BRAMEK)
  for (const b of plan.bramki) {
    const jest = view.tasma(b.x, b.y)?.bramki?.find(o => o.dir === b.dir)
    if (!jest) plan.cost += CENA_BRAMKI
  }
  if (!plan.pola.length && !plan.bramki.length) return zle('Ta taśma już tu leży')
  return plan
}

/** Ile dopłaca się w głowie za pole, żeby trasa wyszła taka, jaką ułożyłby człowiek: prosto, a po cudzych rzeczach jak najmniej */
const KROK: Record<Podloze, number> = {ziemia: 1, krata: 1.1, przepust: 1.3}
const ZAKRET = 0.4
/** Wejście na leżącą już taśmę robi z niej rozjazd, więc tylko wtedy, gdy obejść się nie da */
const PRZEZ_TASME = 4
/** Tyle pól szukania wystarczy na najdłuższą taśmę z objazdami */
const SZUKAJ = 12_000

/**
 * Układa taśmę między polami `od` i `dokad`, najlepiej prosto. Zwraca null, gdy nie ma jak przejść. Podpowiada tylko narzędziu na
 * ekranie: serwer sprawdza gotową ścieżkę przez `planujTasme`.
 */
export function ulozTasme(view: TasmaView, me: number, od: readonly Point[], dokad: readonly Point[]): Point[] | null {
  const cele = new Set(dokad.map(p => tileKey(p.x, p.y)))
  if (!cele.size) return null
  const daleko = (x: number, y: number): number =>
    dokad.reduce((best, p) => Math.min(best, Math.abs(p.x - x) + Math.abs(p.y - y)), Infinity)
  interface Wezel {
    x: number
    y: number
    /** Kierunek, z którym tu weszła; null na początku */
    d: Dir | null
    g: number
    f: number
    z: Wezel | null
  }
  const koszt = new Map<number, number>()
  const miejsca = new Map<number, Podloze | null>()
  const miejsce = (x: number, y: number): Podloze | null => {
    const key = tileKey(x, y)
    let p = miejsca.get(key)
    if (p === undefined) miejsca.set(key, (p = zleMiejsce(view, me, x, y) ? null : podlozeTasmy(view, x, y)))
    return p
  }
  // Kubełki co dziesiątą pola: kolejka priorytetowa bez sortowania
  const kolejka: Wezel[][] = []
  const wrzuc = (w: Wezel): void => void (kolejka[Math.round(w.f * 10)] ??= []).push(w)
  for (const p of od) {
    const tu = miejsce(p.x, p.y)
    if (tu) wrzuc({x: p.x, y: p.y, d: null, g: KROK[tu], f: KROK[tu] + daleko(p.x, p.y), z: null})
  }
  let kroki = 0
  for (let i = 0; i < kolejka.length; i++) {
    const kubel = kolejka[i]
    if (!kubel) continue
    for (let w = kubel.pop(); w; w = kubel.pop()) {
      const key = tileKey(w.x, w.y) * 5 + (w.d === null ? 4 : w.d / 2)
      if ((koszt.get(key) ?? Infinity) <= w.g) continue
      koszt.set(key, w.g)
      if (cele.has(tileKey(w.x, w.y))) {
        const out: Point[] = []
        for (let at: Wezel | null = w; at; at = at.z) out.push({x: at.x, y: at.y})
        return out.reverse()
      }
      if (++kroki > SZUKAJ) return null
      const tu = miejsce(w.x, w.y)
      for (const d of SIDES) {
        if (w.d !== null && (d === opposite(w.d) || (tu === 'przepust' && d !== w.d))) continue
        const [x, y] = [w.x + DX[d], w.y + DY[d]]
        const tam = miejsce(x, y)
        if (!tam) continue
        const g = w.g + KROK[tam] + (w.d !== null && d !== w.d ? ZAKRET : 0) + (view.tasma(x, y) ? PRZEZ_TASME : 0)
        wrzuc({x, y, d, g, f: g + daleko(x, y), z: w})
      }
    }
  }
  return null
}

/** Pola przy ścianach tego miejsca, na których może się zacząć albo skończyć taśma */
export function przySciane(view: TasmaView, me: number, sciany: readonly Point[]): Point[] {
  const mury = new Set(sciany.map(p => tileKey(p.x, p.y)))
  const out = new Map<number, Point>()
  for (const p of sciany)
    for (const d of SIDES) {
      const q = {x: p.x + DX[d], y: p.y + DY[d]}
      const key = tileKey(q.x, q.y)
      if (!mury.has(key) && !out.has(key) && !zleMiejsce(view, me, q.x, q.y)) out.set(key, q)
    }
  return [...out.values()]
}
