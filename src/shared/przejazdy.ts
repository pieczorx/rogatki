import {countDirs, type Dir, dirsOf, DX, DY, hasDir, isDiagonal, opposite, type Point, tileKey, turn, UX, UY} from './geo.ts'
import {czytaj, jezdnia, type PasyView, type Przekroj} from './pasy.ts'
import {ukladAt} from './pierwszenstwo.ts'
import {isCrossing, type Szyny} from './rail.ts'
import {rzad, rzedy} from './ukos.ts'
import {dol} from './wiadukty.ts'

// Szeroka droga zajmuje kilka pól obok siebie, więc tor przecina ją na kilku polach naraz. Dla gracza to jeden przejazd:
// jedne rogatki przy krawędziach jezdni, jedna przebudowa i jeden kierowca, który nie zdążył.

type View = Pick<PasyView, 'pasy' | 'road' | 'rail' | 'tram' | 'surface' | 'wiadukt'>

/** Miejsce pola w poprzek szerokiej drogi; null, gdy droga ma jedno pole */
export interface WPoprzek {
  przekroj: Przekroj
  dir: Dir
  /** O ile środek pola leży w prawo od osi drogi, patrząc w jej kierunku */
  os: number
  /** Skrajne pole: -1 z lewej, 1 z prawej, 0 w środku */
  skraj: -1 | 0 | 1
}

export function wPoprzek(v: Pick<PasyView, 'pasy'>, x: number, y: number): WPoprzek | null {
  const z = czytaj(v.pasy(x, y))
  if (z?.rola === 'skos') {
    const {przekroj, dir, kol} = z
    return {przekroj, dir, os: rzad(przekroj.wide, kol), skraj: kol === 0 ? -1 : kol === rzedy(przekroj.wide) * 2 ? 1 : 0}
  }
  if (z?.rola !== 'prosta' || z.przekroj.wide < 2) return null
  const n = z.przekroj.wide
  return {przekroj: z.przekroj, dir: z.dir, os: z.kol + 0.5 - n / 2, skraj: z.kol === 0 ? -1 : z.kol === n - 1 ? 1 : 0}
}

const tor = (v: View, x: number, y: number): number => dol(v.wiadukt?.(x, y), 'rail', v.rail(x, y))

/** Co na tym polu przecina jezdnię na wprost: kolej albo tramwaj, który ma własne torowisko. Null, gdy to nie przejazd. */
export function coPrzecina(v: View, x: number, y: number): {layer: Szyny; mask: number} | null {
  const road = v.road(x, y)
  if (!road) return null
  const rail = tor(v, x, y)
  if (rail) return isCrossing(rail, road) ? {layer: 'rail', mask: rail} : null
  const tram = dol(v.wiadukt?.(x, y), 'tram', v.tram(x, y))
  // Tramwaj może na jezdni skręcić, byle nie jechał nią wzdłuż: drogę poszerza się też nad torami, które już tu były
  const wPoprzekDrogi = countDirs(tram) > 1 && !(tram & road) && countDirs(road) === 2 && hasDir(road, opposite(dirsOf(road)[0]!))
  return wPoprzekDrogi && jezdnia(v, x, y) && ukladAt(v, x, y) !== 'wydzielone' ? {layer: 'tram', mask: tram} : null
}

/** Tory tramwaju tak blisko siebie nie zmieszczą między sobą szlabanu ani auta */
const OBOK = 2

/**
 * Tory tramwaju idą parami, a między nimi nie ma miejsca na szlaban, więc rogatki stoją z zewnątrz wszystkich torów, które
 * biegną obok siebie, i razem to jeden przejazd.
 */
function przejazdTramwaju(v: View, x: number, y: number): Point[] {
  const out: Point[] = [{x, y}]
  const byly = new Set([tileKey(x, y)])
  const road = v.road(x, y)
  for (const q of out) {
    const tu = wPoprzek(v, q.x, q.y)
    const obok = dirsOf(road).flatMap(d => Array.from({length: OBOK}, (_, i) => [DX[d] * (i + 1), DY[d] * (i + 1)] as const))
    // Na wąskiej ulicy tor schodzi z jezdni, a następna ulica to już następny przejazd
    const wzdluzToru = tu ? dirsOf(coPrzecina(v, q.x, q.y)!.mask).map(d => [DX[d], DY[d]] as const) : []
    for (const [dx, dy] of [...wzdluzToru, ...obok]) {
      const [nx, ny] = [q.x + dx, q.y + dy]
      if (out.length >= 64 || byly.has(tileKey(nx, ny)) || v.road(nx, ny) !== road) continue
      const tam = coPrzecina(v, nx, ny)
      const bok = wPoprzek(v, nx, ny)
      if (tam?.layer !== 'tram' || bok?.przekroj !== tu?.przekroj || bok?.dir !== tu?.dir) continue
      byly.add(tileKey(nx, ny))
      out.push({x: nx, y: ny})
    }
  }
  return out
}

/** Czy w stronę `d` leży na tej drodze jeszcze jeden tor tego samego przejazdu */
export const dalejTor = (pola: readonly Point[], x: number, y: number, d: Dir): boolean =>
  [1, 2, 3].some(i => pola.some(q => q.x === x + DX[d] * i && q.y === y + DY[d] * i))

/** Czy to pole leży za pierwszym torem przejazdu, patrząc w kierunku jazdy: kto już tu jest, ten zjeżdża, a nie staje */
export const zaPierwszymTorem = (v: View, x: number, y: number, d: Dir): boolean =>
  coPrzecina(v, x, y)?.layer === 'tram' && dalejTor(polaPrzejazdu(v, x, y), x, y, opposite(d))
/** Pola, na których ten sam tor przecina tę samą szeroką drogę. Na zwykłej drodze to samo pole, a tramwaj liczy tory obok siebie. */
export function polaPrzejazdu(v: View, x: number, y: number): Point[] {
  const tram = coPrzecina(v, x, y)
  if (tram?.layer === 'tram') return przejazdTramwaju(v, x, y)
  const out: Point[] = [{x, y}]
  const tu = wPoprzek(v, x, y)
  if (!tu) return out
  for (const d of dirsOf(tor(v, x, y)))
    for (let i = 1; i < 16; i++) {
      const [nx, ny] = [x + DX[d] * i, y + DY[d] * i]
      const tam = wPoprzek(v, nx, ny)
      if (tam?.przekroj !== tu.przekroj || tam.dir !== tu.dir || !isCrossing(tor(v, nx, ny), v.road(nx, ny))) break
      out.push({x: nx, y: ny})
    }
  return out
}

/** Tor przez szeroką drogę w jej układzie: na osi leży w `t` pól od środka pytanego pola, a `skos` pól dalej na każde pole w prawo */
export interface TorPrzezDroge {
  t: number
  skos: number
}

/** Tory, które przecinają szeroką drogę w pobliżu pola (x, y). To, co biegnie wzdłuż niej, się nie liczy. */
export function toryPrzez(v: View, x: number, y: number, layer: Szyny = 'rail', daleko = 3): TorPrzezDroge[] {
  const out: TorPrzezDroge[] = []
  const tu = wPoprzek(v, x, y)
  if (!tu) return out
  const r = turn(tu.dir, 2)
  const n = Math.ceil((tu.przekroj.wide - 1) * (isDiagonal(tu.dir) ? 1 : 0.5) + daleko)
  for (let dx = -n; dx <= n; dx++)
    for (let dy = -n; dy <= n; dy++) {
      const wzdluz = dx * UX[tu.dir]! + dy * UY[tu.dir]!
      if (Math.abs(wzdluz) > daleko + 0.01) continue
      const tam = wPoprzek(v, x + dx, y + dy)
      if (tam?.przekroj !== tu.przekroj || tam.dir !== tu.dir) continue
      const mask = layer === 'rail' ? tor(v, x + dx, y + dy) : dol(v.wiadukt?.(x + dx, y + dy), 'tram', v.tram(x + dx, y + dy))
      if (!mask || !isCrossing(mask, v.road(x + dx, y + dy))) continue
      const d = dirsOf(mask)[0]!
      const wbok = DX[d] * UX[r]! + DY[d] * UY[r]!
      if (Math.abs(wbok) < 0.01) continue
      const skos = (DX[d] * UX[tu.dir]! + DY[d] * UY[tu.dir]!) / wbok
      const t = wzdluz - skos * tam.os
      if (!out.some(q => Math.abs(q.t - t) < 0.01)) out.push({t, skos})
    }
  return out
}
