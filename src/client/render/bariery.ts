import {opposite} from '../../shared/geo.ts'
import type {KoniecSzybkiej} from '../../shared/bariery.ts'
import {przerwaWBarierze} from '../../shared/bariery.ts'
import {frontOf} from '../../shared/brzeg.ts'
import type {Dir} from '../../shared/geo.ts'
import {world} from '../world.ts'
import type {Pedzel} from './jezdnie.ts'
import * as A from './models/miasto/autostrada.ts'

// Bariera energochłonna: wytłoczona blacha na słupkach. Na każdym końcu schodzi do ziemi i odgina się od jezdni.

type Miara = number | ((t: number) => number)
const w = (m: Miara, t: number): number => (typeof m === 'number' ? m : m(t))

/** Odległość osi bariery od krawędzi jezdni */
export const OD_JEZDNI = 0.075
/** Blacha od strony jezdni: ile wystaje w jej stronę i na jakiej wysokości */
const FALA = [
  [0.01, 0.062],
  [0.021, 0.076],
  [0.021, 0.086],
  [0.009, 0.097],
  [0.021, 0.108],
  [0.021, 0.118],
  [0.01, 0.132]
] as const
const PROSTA = [
  [0.014, 0.066],
  [0.014, 0.128]
] as const
const BLACHA = ['#b4bdc7', '#cfd6dd', '#a3adb8', '#aeb8c2', '#cfd6dd', '#b9c2cb'] as const
const TYL = '#98a2ae'
const SLUPEK = '#7f8996'
/** Na tylu polach bariera schodzi do ziemi */
const ZEJSCIE = 0.34
const ODGIECIE = 0.05

/** Otwarta krawędź pola: budynki mówią, w którą stronę patrzy ich front */
export const otwarte = (x: number, y: number, d: Dir): boolean =>
  przerwaWBarierze(
    {
      road: (a, b) => world.road(a, b),
      surface: (a, b) => world.surface(a, b),
      pasy: (a, b) => world.pasy(a, b),
      rail: (a, b) => world.rail(a, b),
      tram: (a, b) => world.tram(a, b),
      wiadukt: (a, b) => world.wiadukt(a, b),
      stationOn: (a, b) => world.stationOn(a, b),
      najazd: (a, b) => world.najazd(a, b),
      front: (a, b) => {
        const k = world.buildingsAt(a, b)[0]
        return k ? frontOf(k.b.turn ?? 0) : null
      }
    },
    x,
    y,
    d
  )

const lagodnie = (k: number): number => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k))

/**
 * Kawałek bariery od `t0` do `t1` po stronie `side`. `m` to jej oś, `long` długość całego plastra w polach, a `od` i `po`
 * mówią, czy na tym końcu schodzi do ziemi.
 */
export function bariera(b: Pedzel, m: Miara, side: 1 | -1, t0: number, t1: number, long: number, od: boolean, po: boolean): void {
  const {s, high} = b.k
  const zejscie = Math.min(ZEJSCIE / long, (t1 - t0) / (od && po ? 2 : 1))
  /** 1 = pełna wysokość, 0 = blacha wchodzi w ziemię */
  const ile = (t: number): number => Math.min(od ? lagodnie((t - t0) / zejscie) : 1, po ? lagodnie((t1 - t) / zejscie) : 1)
  const n = Math.max(1, Math.ceil((t1 - t0) * b.n - 0.001))
  const ciecia = Array.from({length: n + 1}, (_, i) => t0 + ((t1 - t0) * i) / n)
  for (const k of [0.33, 0.66, 1]) {
    if (od) ciecia.push(t0 + zejscie * k)
    if (po) ciecia.push(t1 - zejscie * k)
  }
  const kroki = [...new Set(ciecia.map(t => Math.round(t * 1e4) / 1e4))].toSorted((a, c) => a - c)
  const punkt = (t: number, wystaje: number, up: number): [number, number, number] => {
    const k = ile(t)
    const [x, y, z] = b.punkt(w(m, t) + side * (ODGIECIE * (1 - k) - wystaje * (0.3 + 0.7 * k)), t, up * k - 0.02 * (1 - k))
    return [x, y, z]
  }
  s.look({season: 'czysty', gloss: 0.55})
  const profil = high ? FALA : PROSTA
  for (let i = 1; i < kroki.length; i++) {
    const [p, q] = side > 0 ? [kroki[i]!, kroki[i - 1]!] : [kroki[i - 1]!, kroki[i]!]
    for (let f = 1; f < profil.length; f++) {
      const [[w0, h0], [w1, h1]] = [profil[f - 1]!, profil[f]!]
      s.quad(punkt(p, w0, h0), punkt(q, w0, h0), punkt(q, w1, h1), punkt(p, w1, h1), high ? BLACHA[f - 1]! : BLACHA[1])
    }
    const [dol, gora] = [profil[0]![1], profil.at(-1)![1]]
    const tyl = -0.004
    s.quad(punkt(q, tyl, dol), punkt(p, tyl, dol), punkt(p, tyl, gora), punkt(q, tyl, gora), TYL)
    s.quad(punkt(p, profil.at(-1)![0], gora), punkt(q, profil.at(-1)![0], gora), punkt(q, tyl, gora), punkt(p, tyl, gora), '#dfe4e9')
  }
  s.look({season: 'czysty', gloss: 0.3})
  const slupki = Math.max(1, Math.round(long * 2.5 * (t1 - t0)))
  for (let i = 0; i < slupki; i++) {
    const t = t0 + ((t1 - t0) * (i + 0.5)) / slupki
    const k = ile(t)
    if (k < 0.45) continue
    const [x, y, z] = punkt(t, -0.016, 0)
    s.box(x, y - 0.04, z, 0.02, 0.04 + 0.112 * k, 0.02, SLUPEK)
    // Odblask co drugi słupek: po prawej czerwony, po lewej biały
    if (high && k === 1 && i % 2 === 0) {
      const [ox, oy, oz] = punkt(t, 0.017, 0.09)
      s.as({neon: 0.5, season: 'czysty'}, r => r.box(ox, oy, oz, 0.016, 0.014, 0.016, side > 0 ? '#ff6a3a' : '#fff3d6', {bottom: true}))
    }
  }
  s.look({season: 'odsniezany', gloss: 0})
}

/** Pasiasta tabliczka na początku bariery, widoczna dla tych, którzy na nią jadą */
export function koniecBariery(b: Pedzel, m: Miara, side: 1 | -1, t: number, way: 1 | -1): void {
  b.postaw(A.konczyBariere(side * way > 0 ? 0 : 1), w(m, t) + side * 0.03, t, 0, way, 0)
}

const KLASA: Readonly<Record<string, 'autostrada' | 'ekspresowka'>> = {autostrada: 'autostrada', ekspresowka: 'ekspresowka'}

/** Jaka tablica stoi na tym plastrze: witająca tuż za granicą, a żegnająca tam, gdzie pasy zaczynają się schodzić */
export function tabliceNa(
  klasa: string,
  koniec: KoniecSzybkiej | null,
  ile: number,
  zaSzybka: boolean
): {kind: A.Tablica; wjazd: boolean}[] {
  const k = KLASA[klasa]
  if (!k || !koniec) return []
  const out: {kind: A.Tablica; wjazd: boolean}[] = []
  if (koniec.far === 0) out.push({kind: k, wjazd: true})
  // Z autostrady na ekspresówkę i z powrotem wita już tablica następnej drogi
  if (!zaSzybka && koniec.far === Math.min(5, ile - 1)) out.push({kind: `koniec-${k}`, wjazd: false})
  return out
}
export {opposite}