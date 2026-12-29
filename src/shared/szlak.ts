import {type Dir, DX, DY, isDiagonal, LIMIT, turn, turnBetween} from './geo.ts'
import type {Motion} from './motion.ts'
import {type Brama, kat, type Linia, type MapaPasow, type Odcinek, polacz, Rysik, styk} from './pasy.ts'

/**
 * Droga autobusu: kolejne odcinki pasów z `pasy.ts`, każdy zaczyna się tam, gdzie kończy poprzedni. Większość to prawdziwe
 * pasy, a reszta to dosztukowane kawałki: zmiana pasa, zjazd do krawężnika, nawrót. W bazie i w sieci zostają z tego same
 * punkty styku, bo kształt między nimi obie strony liczą tak samo.
 */
export class Szlak {
  readonly odc: Odcinek[]

  constructor(odc: Odcinek[]) {
    this.odc = odc
  }

  toJSON(): string {
    return btoa(String.fromCharCode(...zwin(this.odc)))
  }
}

/** Styk rozłożony na części: punkt w 1/64 pola, kierunek i poziom w 1/4 */
interface Wezel {
  x: number
  y: number
  d: Dir
  z: number
}

const SKALA = 64
const siatka = (v: number): number => Math.round((v + LIMIT) * SKALA)
const zSiatki = (n: number): number => n / SKALA - LIMIT

const poczatek = (o: Odcinek): Wezel => ({x: siatka(o.linia.p[0]!), y: siatka(o.linia.p[1]!), d: o.wjazd, z: Math.round(o.linia.p[2]! * 4)})
const koniec = (o: Odcinek): Wezel => {
  const {p} = o.linia
  const n = p.length - 4
  return {x: siatka(p[n]!), y: siatka(p[n + 1]!), d: o.wyjazd, z: Math.round(p[n + 2]! * 4)}
}

/** Bajt z tym bitem to kilka zwykłych pól prosto przed siebie; prawie cała droga autobusu składa się z takich */
const PROSTO = 0x80

/** Start: x, y po trzy bajty i bajt kierunku z poziomem. Dalej bajt na serię prostych pól albo pięć bajtów na inny odcinek. */
export function zwin(odc: readonly Odcinek[]): number[] {
  if (!odc.length) return []
  let at = poczatek(odc[0]!)
  const znak = (w: Wezel): number => w.d | (Math.min(15, w.z) << 3)
  const out = [at.x >> 16, (at.x >> 8) & 255, at.x & 255, at.y >> 16, (at.y >> 8) & 255, at.y & 255, znak(at)]
  let seria = 0
  const domknij = (): void => {
    if (seria) out.push(PROSTO | seria)
    seria = 0
  }
  for (const o of odc) {
    const to = koniec(o)
    const [dx, dy] = [to.x - at.x, to.y - at.y]
    if (to.d === at.d && to.z === at.z && dx === DX[at.d] * SKALA && dy === DY[at.d] * SKALA) {
      if (++seria === 127) domknij()
    } else {
      domknij()
      out.push(znak(to), (dx >> 8) & 255, dx & 255, (dy >> 8) & 255, dy & 255)
    }
    at = to
  }
  domknij()
  return out
}

const int16 = (a: number, b: number): number => (((a << 8) | b) << 16) >> 16

/** Z powrotem na odcinki. Bez mapy albo za krawędzią wczytanego świata kształt wychodzi z samych styków. */
export function rozwin(b: ArrayLike<number>, mapa: Pick<MapaPasow, 'na'> | null): Odcinek[] {
  if (b.length < 8) return []
  const out: Odcinek[] = []
  let at: Wezel = {x: (b[0]! << 16) | (b[1]! << 8) | b[2]!, y: (b[3]! << 16) | (b[4]! << 8) | b[5]!, d: (b[6]! & 7) as Dir, z: b[6]! >> 3}
  const dodaj = (to: Wezel): void => {
    out.push(szukaj(at, to, mapa) ?? zszyj(at, to))
    at = to
  }
  for (let i = 7; i < b.length;) {
    const znak = b[i]!
    if (znak & PROSTO) {
      for (let n = znak & 127; n > 0; n--) dodaj({...at, x: at.x + DX[at.d] * SKALA, y: at.y + DY[at.d] * SKALA})
      i++
      continue
    }
    if (i + 4 >= b.length) break
    dodaj({x: at.x + int16(b[i + 1]!, b[i + 2]!), y: at.y + int16(b[i + 3]!, b[i + 4]!), d: (znak & 7) as Dir, z: znak >> 3})
    i += 5
  }
  return out
}

/** Kawałek dosztukowany pamięta, wzdłuż którego pasa biegnie i o ile w prawo od jego osi się kończy */
export type Kawalek = Odcinek & {pas?: Odcinek; bok?: number}
export const pasOf = (o: Odcinek): Odcinek => (o as Kawalek).pas ?? o
export const bokOf = (o: Odcinek | undefined): number => (o as Kawalek | undefined)?.bok ?? 0

/** Zapis z bazy: tekst z `toJSON`. Komu przez ten czas przebudowano drogę, ten stoi dalej tam, gdzie stał. */
export function zTekstu(text: string, mapa: Pick<MapaPasow, 'na' | 'pod'>): Szlak {
  const odc = rozwin(
    Array.from(atob(text), c => c.charCodeAt(0)),
    mapa
  )
  return new Szlak(
    odc.map((o): Kawalek => {
      if (o.nr >= 0) return o
      if (!prosty(o)) {
        // Wyjazd z placu zajezdni zaczyna się tam, gdzie żaden pas, a kończy na zwykłym
        const [z, na] = [wlot(o), wylot(o)]
        const tu = mapa.na(Math.floor(na.x - DX[na.d] * 0.02), Math.floor(na.y - DY[na.d] * 0.02)).flatMap(p => p.odcinki)
        const pas = tu.find(k => k.do === o.do && prosty(k))
        return pas &&
          !mapa.na(Math.floor(z.x + DX[z.d] * 0.02), Math.floor(z.y + DY[z.d] * 0.02)).some(p => p.odcinki.some(k => k.od === o.od))
          ? {...o, pas, bok: 0}
          : o
      }
      const [a, b] = [wlot(o), wylot(o)]
      const [x, y, c, s] = [(a.x + b.x) / 2, (a.y + b.y) / 2, Math.cos(kat(o.wjazd)), Math.sin(kat(o.wjazd))]
      // W zatoce stoi się już poza polem drogi, więc pasa szuka się po lewej
      const pas = (mapa.pod(x, y, a.z) ?? mapa.pod(x + s * 0.3, y - c * 0.3, a.z))?.odcinek
      if (pas?.wjazd !== o.wjazd) return o
      const wPrawo = (p: Brama, q: Brama): number => (p.y - q.y) * c - (p.x - q.x) * s
      const [from, bok] = [wPrawo(a, wlot(pas)), wPrawo(b, wylot(pas))]
      return Math.max(Math.abs(from), Math.abs(bok)) > 0.02 ? {...o, pas, bok} : o
    })
  )
}

const stykW = (w: Wezel): number => styk(zSiatki(w.x), zSiatki(w.y), w.d, w.z / 4)

function szukaj(a: Wezel, b: Wezel, mapa: Pick<MapaPasow, 'na'> | null): Odcinek | null {
  if (!mapa) return null
  const ten = (w: Wezel, q: Wezel): boolean => w.x === q.x && w.y === q.y && w.d === q.d && w.z === q.z
  for (const p of mapa.na(Math.floor(zSiatki(a.x) + DX[a.d] * 0.02), Math.floor(zSiatki(a.y) + DY[a.d] * 0.02)))
    // Styki w środku węzła mają własne numery, więc porównuje się miejsca
    for (const o of p.odcinki) if (ten(poczatek(o), a) && ten(koniec(o), b)) return o
  return null
}

const brama = (w: Wezel): Brama => ({x: zSiatki(w.x), y: zSiatki(w.y), d: w.d})

/** Ciaśniej autobus nie zawróci, więc na wąskiej drodze najpierw bierze zamach w prawo */
const NAWROT = 0.32

/** Odcinek, którego nie ma na mapie pasów */
function zszyj(a: Wezel, b: Wezel): Odcinek {
  const [from, to] = [brama(a), brama(b)]
  return {
    rodzaj: 'auto',
    od: stykW(a),
    do: stykW(b),
    linia: ksztalt(from, to, a.z / 4, b.z / 4),
    wjazd: a.d,
    wyjazd: b.d,
    skret: Math.abs(turnBetween(a.d, b.d)) === 4 ? 2 : (Math.sign(turnBetween(a.d, b.d)) as -1 | 0 | 1),
    nr: -1
  }
}

function ksztalt(a: Brama, b: Brama, z0: number, z1: number): Linia {
  const by = turnBetween(a.d, b.d)
  if (Math.abs(by) === 4) return nawrot(a, b)
  if (by === 0 && isDiagonal(a.d)) {
    // `polacz` liczy w polach, a krok po skosie jest dłuższy
    const [c, s] = [Math.cos(kat(a.d)), Math.sin(kat(a.d))]
    const [dx, dy] = [b.x - a.x, b.y - a.y]
    return new Rysik(a.x, a.y, kat(a.d), z0).esy(dx * c + dy * s, dy * c - dx * s, z1).linia()
  }
  const l = polacz(a, b)
  if (!z0 && !z1) return l
  const n = l.s.length - 1
  return {...l, p: l.p.map((v, i) => (i % 4 === 2 ? z0 + ((z1 - z0) * l.s[i >> 2]!) / (l.s[n]! || 1) : v))}
}

function nawrot(a: Brama, b: Brama): Linia {
  const r = turn(a.d, 2)
  const [dx, dy] = [b.x - a.x, b.y - a.y]
  const [ahead, side] = [dx * DX[a.d] + dy * DY[a.d], dx * DX[r] + dy * DY[r]]
  const lewo = side <= 0 ? -1 : 1
  const radius = Math.max(NAWROT, Math.abs(side) / 2)
  const zamach = radius - Math.abs(side) / 2
  const [tam, zpowrotem] = [0.55 + Math.max(0, ahead), 0.55 + Math.max(0, -ahead)]
  return new Rysik(a.x, a.y, kat(a.d))
    .esy(tam, -lewo * zamach)
    .luk(radius, lewo * Math.PI)
    .esy(zpowrotem, lewo * zamach)
    .linia()
}

/** Dosztukowany odcinek między dwoma stykami drogi. Punkty idą przez siatkę zapisu, żeby u klienta wyszedł ten sam kształt. */
export const lacznik = (a: Brama & {z?: number}, b: Brama & {z?: number}): Odcinek =>
  zszyj(
    {x: siatka(a.x), y: siatka(a.y), d: a.d, z: Math.round((a.z ?? 0) * 4)},
    {x: siatka(b.x), y: siatka(b.y), d: b.d, z: Math.round((b.z ?? 0) * 4)}
  )

export const wlot = (o: Odcinek): Brama & {z: number} => ({x: o.linia.p[0]!, y: o.linia.p[1]!, z: o.linia.p[2]!, d: o.wjazd})
export const wylot = (o: Odcinek): Brama & {z: number} => {
  const {p} = o.linia
  const n = p.length - 4
  return {x: p[n]!, y: p[n + 1]!, z: p[n + 2]!, d: o.wyjazd}
}

/** Prosty kawałek jezdni na ziemi, na którym wolno zjechać w bok */
export const prosty = (o: Odcinek): boolean =>
  o.wjazd === o.wyjazd && !o.krzyz && !o.krag && o.linia.long < 1.6 && o.linia.p[2]! < 0.05 && wylot(o).z < 0.05

/** Ten sam styk, tylko przesunięty o `side` w prawo */
export const obok = <T extends Brama>(b: T, side: number): T => {
  const a = kat(b.d)
  return {...b, x: b.x - Math.sin(a) * side, y: b.y + Math.cos(a) * side}
}

/** Najszybciej, jak da się przejechać odcinek bez wyrzucania ludzi z siedzeń */
const tempa = new WeakMap<Linia, number>()
const PRZECHYL = 5.5
export function tempoLuku(o: Odcinek): number {
  let v = tempa.get(o.linia)
  if (v !== undefined) return v
  const {p, s, long} = o.linia
  let sum = 0
  for (let i = 1; i < s.length; i++) sum += Math.abs(p[i * 4 + 3]! - p[i * 4 - 1]!)
  v = sum < 0.05 ? Infinity : Math.max(1.6, Math.sqrt((PRZECHYL * long) / sum))
  tempa.set(o.linia, v)
  return v
}

export const poSzlaku = (odc: Odcinek[], seg: number, d: number): Motion => {
  const m: Motion = {x: 0, y: 0, dirs: [], seg, d, v: 0, target: 0, acc: 1, brake: 4.5, szlak: new Szlak(odc)}
  const p = odc[0]!.linia.p
  m.x = Math.floor(p[0]! + DX[odc[0]!.wjazd] * 0.02)
  m.y = Math.floor(p[1]! + DY[odc[0]!.wjazd] * 0.02)
  return m
}
