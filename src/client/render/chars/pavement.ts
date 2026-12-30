import {countDirs, type Dir, dirTo, DX, DY, hasDir, opposite, SIDES, SKOSY, turn, UX, UY} from '../../../shared/geo.ts'
import {ksztaltZalomu, type Przekroj, type Zapis} from '../../../shared/pasy.ts'
import {krokSkosu, punktZalomu, rzedy, skrajSkosu, zaZalomem} from '../../../shared/ukos.ts'
import {brzeg, kliny, type P2, ramie} from '../models/ukos.ts'

/** Róg pola z ulicą, po którym chodzą przechodnie: `cx`, `cy` to -1 albo 1 */
export interface Corner {
  x: number
  y: number
  cx: -1 | 1
  cy: -1 | 1
  /**
   * Na polu ze skosem zamiast rogów są przystanie przy ramionach; to numer jednej z nich. Szeroka droga na skos ma po jednej
   * z każdej strony plastra, a jej załamanie po trzy, i wszystkie trzyma jedno pole.
   */
  przystan?: number
}

/** Chodnik leży tuż przy krawędzi pola */
export const KERB = 0.4

/** Kierunki, w których z pola wychodzi ulica z chodnikiem; 0, gdy nie da się tędy iść */
export type Streets = (x: number, y: number) => number

/** Czym jest pole w szerszej drodze */
export type Zapisy = (x: number, y: number) => Zapis | null
const ZWYKLE: Zapisy = () => null

/** Czy w tym rogu pola leży chodnik: przy szerokiej drodze jest tylko na jej skraju, a na skrzyżowaniu na jego rogach */
export function naChodniku(c: Corner, zapis: Zapisy): boolean {
  const z = zapis(c.x, c.y)
  if (!z) return true
  if (z.rola === 'prosta' && z.przekroj.wide === 1) return z.przekroj.half < 0.3
  if (z.rola === 'prosta') {
    const r = turn(z.dir, 2)
    const side = DX[r] * c.cx + DY[r] * c.cy
    return z.przekroj.srodek !== 'bariera' && (side > 0 ? z.kol === z.przekroj.wide - 1 : z.kol === 0)
  }
  if (naUkos(z)) return c.przystan !== undefined && trzyma(z) && chodnikNa(z.przekroj)
  if (z.rola !== 'skrzyzowanie') return false
  return z.dx === (c.cx > 0 ? z.w - 1 : 0) && z.dy === (c.cy > 0 ? z.h - 1 : 0)
}

const flip = (v: -1 | 1): -1 | 1 => (v > 0 ? -1 : 1)

// --- Szeroka droga na skos ---

type NaUkos = Extract<Zapis, {rola: 'skos' | 'zalom'}>
export const naUkos = (z: Zapis | null): z is NaUkos => z?.rola === 'skos' || z?.rola === 'zalom'
const chodnikNa = (p: Przekroj): boolean => p.srodek !== 'bariera' && skrajSkosu(p.wide) - p.half > 0.1
/** Czy to pole trzyma przystanie całego kawałka: na skosie środkowe, a na załamaniu pierwsze */
const trzyma = (z: NaUkos): boolean => {
  if (z.rola === 'skos') return z.kol === rzedy(z.przekroj.wide)
  const [q] = ksztaltZalomu(z.przekroj, z.dir, z.prawo).pola
  return z.dx === q!.x && z.dy === q!.y
}
/** Przystań numer `nr`: na skosie 0 z lewej i 1 z prawej, a na załamaniu po trzy z każdej strony, licząc od prostej */
const ukosem = (x: number, y: number, nr: number): Corner => ({x, y, cx: 1, cy: 1, przystan: nr})

/** Skąd wychodzi się na spacer na skosie; null, gdy przystanie trzyma inne pole albo chodnika tu nie ma */
export const zUkosu = (x: number, y: number, z: NaUkos, seed: number): Corner | null =>
  trzyma(z) && chodnikNa(z.przekroj) ? ukosem(x, y, seed % (z.rola === 'skos' ? 2 : 6)) : null

/** Przystań załamania od strony, z której się do niego wchodzi */
function naZalom(x: number, y: number, z: Extract<Zapis, {rola: 'zalom'}>, prawa: boolean, odProstej: boolean): Corner {
  const [q] = ksztaltZalomu(z.przekroj, z.dir, z.prawo).pola
  return ukosem(x - z.dx + q!.x, y - z.dy + q!.y, (prawa ? 3 : 0) + (odProstej ? 0 : 2))
}

/** Dokąd z przystani na skosie: wzdłuż, dopóki jest chodnik */
function poUkosie(c: Corner, z: NaUkos, zapis: Zapisy): Corner[] {
  const nr = c.przystan ?? 0
  const {przekroj: p} = z
  const out: Corner[] = []
  if (z.rola === 'skos') {
    for (const by of [1, -1]) {
      const n = krokSkosu(c, z.dir, by)
      const dalej = zapis(n.x, n.y)
      if (dalej?.rola === 'skos' && dalej.przekroj === p && dalej.dir === z.dir && dalej.kol === z.kol) out.push(ukosem(n.x, n.y, nr))
      if (dalej?.rola === 'zalom' && dalej.przekroj === p) {
        // Załamanie patrzy od prostej, więc jego prawa strona bywa tu lewą
        const zgodnie = ksztaltZalomu(p, dalej.dir, dalej.prawo).skos === z.dir
        out.push(naZalom(n.x, n.y, dalej, (nr === 1) === zgodnie, false))
      }
    }
    return out
  }
  const [prawa, i] = [nr >= 3, nr % 3]
  const k = ksztaltZalomu(p, z.dir, z.prawo)
  const [x0, y0] = [c.x - z.dx, c.y - z.dy]
  if (i > 0) out.push(ukosem(c.x, c.y, nr - 1))
  if (i < 2) out.push(ukosem(c.x, c.y, nr + 1))
  else {
    const s = zaZalomem(k, x0, y0)
    const dalej = zapis(s.x, s.y)
    if (dalej?.rola === 'skos' && dalej.przekroj === p) out.push(ukosem(s.x, s.y, (dalej.dir === k.skos) === prawa ? 1 : 0))
  }
  if (i === 0) {
    // Skrajne pole prostej tuż przed załamaniem i jego róg od tej strony
    const r = turn(z.dir, 2)
    const o = (p.wide / 2 - 0.5) * (prawa ? 1 : -1)
    const [x, y] = [Math.floor(x0 + k.a.x + DX[r] * o - DX[z.dir] * 0.5), Math.floor(y0 + k.a.y + DY[r] * o - DY[z.dir] * 0.5)]
    if (zapis(x, y)?.rola === 'prosta')
      out.push({
        x,
        y,
        cx: (DX[z.dir] || DX[r] * (prawa ? 1 : -1)) as -1 | 1,
        cy: (DY[z.dir] || DY[r] * (prawa ? 1 : -1)) as -1 | 1
      })
  }
  return out
}

/** Punkt przystani na szerokiej drodze na skos: środek chodnika */
export function punktUkosu(c: Corner, z: NaUkos): [number, number] {
  const {przekroj: p} = z
  const nr = c.przystan ?? 0
  const prawa = z.rola === 'skos' ? nr === 1 : nr >= 3
  const o = ((p.half + skrajSkosu(p.wide)) / 2 + 0.013) * (prawa ? 1 : -1)
  if (z.rola === 'skos') {
    const r = turn(z.dir, 2)
    return [c.x + 0.5 + UX[r]! * o, c.y + 0.5 + UY[r]! * o]
  }
  const q = punktZalomu(ksztaltZalomu(p, z.dir, z.prawo), o, [0.12, 0.5, 0.88][nr % 3]!)
  return [c.x - z.dx + q.x, c.y - z.dy + q.y]
}

// --- Skosy ---

/** Miejsce na chodniku wzdłuż skosu: dokąd stąd dalej, dokąd przez jezdnię i do którego sąsiada, po której stronie ramienia */
interface Przystan {
  p: P2
  dalej: number[]
  przez: number[]
  obok: {d: Dir; bok: 1 | -1}[]
}

const znane = new Map<number, readonly Przystan[]>()
/** Przystanie pola ze skosem, w odległości `w` od osi drogi */
function przystanie(mask: number, w = KERB): readonly Przystan[] {
  const key = w * 1000 + mask
  let out = znane.get(key) as Przystan[] | undefined
  if (out) return out
  out = []
  const all = kliny(mask)
  const [prawe, lewe] = [new Map<Dir, number>(), new Map<Dir, number>()]
  for (const k of all) {
    const przy = (d: Dir, bok: 1 | -1): P2 => {
      const [o, r] = [ramie(d) - 0.13, turn(d, 2 * bok)]
      return [UX[d]! * o + UX[r]! * w, UY[d]! * o + UY[r]! * w]
    }
    const luk = brzeg(k, w)
    // Na skrzyżowaniu stoi się przy pasach, a na zakręcie idzie łukiem: zewnętrzny jest długi, więc ma więcej punktów
    const punkty = all.length > 2 ? [przy(k.a, 1), przy(k.b, -1)] : k.kat > 4 ? luk.slice(1, -1) : [luk[luk.length >> 1]!]
    const od = out.length
    for (const [i, p] of punkty.entries()) {
      const nr = od + i
      out.push({p, dalej: [...(i ? [nr - 1] : []), ...(i < punkty.length - 1 ? [nr + 1] : [])], przez: [], obok: []})
    }
    out[od]!.obok.push({d: k.a, bok: 1})
    out.at(-1)!.obok.push({d: k.b, bok: -1})
    prawe.set(k.a, od)
    lewe.set(k.b, out.length - 1)
  }
  for (const [d, i] of prawe) {
    const j = lewe.get(d)!
    out[i]!.przez.push(j)
    out[j]!.przez.push(i)
  }
  znane.set(key, out)
  return out
}

const naSkosie = (x: number, y: number, mask: number, nr: number): Corner => {
  const [u, v] = przystanie(mask)[nr]!.p
  return {x, y, cx: u > 0 ? 1 : -1, cy: v > 0 ? 1 : -1, przystan: nr}
}

/** Miejsce na sąsiednim polu, do którego się wchodzi, idąc w stronę `d` prawą (1) albo lewą (-1) stroną ulicy */
function wejscie(x: number, y: number, mask: number, d: Dir, bok: 1 | -1): Corner | null {
  if (mask & SKOSY) {
    const nr = przystanie(mask).findIndex(p => p.obok.some(o => o.d === opposite(d) && o.bok === -bok))
    return nr < 0 ? null : naSkosie(x, y, mask, nr)
  }
  const r = turn(d, 2 * bok)
  // Chodnik na skos dochodzi do samego rogu ulicy
  return {x, y, cx: (d & 1 ? -DX[d] : DX[r] || -DX[d]) as -1 | 1, cy: (d & 1 ? -DY[d] : DY[r] || -DY[d]) as -1 | 1}
}

function zeSkosu(c: Corner, mask: number, streets: Streets, free: boolean, zapis: Zapisy): Corner[] {
  const all = przystanie(mask)
  const at = all[c.przystan ?? 0]
  if (!at) return []
  const out = [...at.dalej, ...(free || kliny(mask).length > 2 ? at.przez : [])].map(nr => naSkosie(c.x, c.y, mask, nr))
  for (const {d, bok} of at.obok) {
    const [x, y] = [c.x + DX[d], c.y + DY[d]]
    const there = streets(x, y)
    if (!there || (!hasDir(there, opposite(d)) && (!(d & 1) || there & SKOSY))) continue
    const next = wejscie(x, y, there, d, bok)
    if (next && naChodniku(next, zapis)) out.push(next)
  }
  return out
}

/** Miejsce na chodniku pola ze skosem; z tego samego ziarna u każdego gracza to samo */
export const przyskosie = (x: number, y: number, mask: number, seed: number): Corner => naSkosie(x, y, mask, seed % przystanie(mask).length)

/** Dokąd można pójść z rogu. Przez jezdnię tylko na skrzyżowaniu, bo tam są pasy, a po polu `free` w każdą stronę. */
export function exits(c: Corner, streets: Streets, free = false, zapis: Zapisy = ZWYKLE): Corner[] {
  const mask = streets(c.x, c.y)
  if (!mask) return []
  const z = zapis(c.x, c.y)
  if (naUkos(z)) return poUkosie(c, z, zapis).filter(n => streets(n.x, n.y) && naChodniku(n, zapis))
  if (mask & SKOSY) return zeSkosu(c, mask, streets, free, zapis)
  if (z && (z.rola !== 'prosta' || z.przekroj.wide > 1)) return szeroko(c, z, mask, streets, zapis)
  const zebra = free || countDirs(mask) > 2
  const out: Corner[] = []
  const across = (d: Dir): boolean => !hasDir(mask, d) || zebra
  if (across(c.cy < 0 ? 0 : 4)) out.push({...c, cx: flip(c.cx)})
  if (across(c.cx < 0 ? 6 : 2)) out.push({...c, cy: flip(c.cy)})
  const go = (d: Dir, next: Corner): void => {
    if (!hasDir(mask, d)) return
    const there = streets(next.x, next.y)
    if (!hasDir(there, opposite(d))) return
    const r = turn(d, 2)
    const to = there & SKOSY ? wejscie(next.x, next.y, there, d, DX[r] * c.cx + DY[r] * c.cy > 0 ? 1 : -1) : next
    if (to && naChodniku(to, zapis)) out.push(to)
  }
  const side: Dir = c.cx > 0 ? 2 : 6
  const along: Dir = c.cy > 0 ? 4 : 0
  go(side, {x: c.x + DX[side], y: c.y + DY[side], cx: flip(c.cx), cy: c.cy})
  go(along, {x: c.x + DX[along], y: c.y + DY[along], cx: c.cx, cy: flip(c.cy)})
  // Do rogu może dochodzić na skos osobny chodnik
  const rog = dirTo(0, 0, c.cx, c.cy)!
  const there = streets(c.x + c.cx, c.y + c.cy)
  const sciezka = hasDir(there, opposite(rog)) ? wejscie(c.x + c.cx, c.y + c.cy, there, rog, 1) : null
  if (sciezka) out.push(sciezka)
  return out
}

/** Szeroka droga i jej skrzyżowania: wzdłuż skrajem, a w poprzek tylko po zebrze przed skrzyżowaniem */
function szeroko(c: Corner, z: Zapis, mask: number, streets: Streets, zapis: Zapisy): Corner[] {
  const out: Corner[] = []
  const add = (next: Corner): void => {
    if (streets(next.x, next.y) && naChodniku(next, zapis)) out.push(next)
  }
  const dalej = (d: Dir): void => {
    if (hasDir(mask, d)) add({x: c.x + DX[d], y: c.y + DY[d], cx: DX[d] ? flip(c.cx) : c.cx, cy: DY[d] ? flip(c.cy) : c.cy})
  }
  if (z.rola === 'prosta') {
    const front: Dir = DX[z.dir] ? (c.cx > 0 ? 2 : 6) : c.cy > 0 ? 4 : 0
    add(DX[z.dir] ? {...c, cx: flip(c.cx)} : {...c, cy: flip(c.cy)})
    dalej(front)
    const [nx, ny] = [c.x + DX[front], c.y + DY[front]]
    const zalom = hasDir(mask, front) ? zapis(nx, ny) : null
    if (zalom?.rola === 'zalom') {
      const s = turn(zalom.dir, 2)
      add(naZalom(nx, ny, zalom, DX[s] * c.cx + DY[s] * c.cy > 0, true))
    }
    const r = turn(z.dir, 2)
    const by = z.kol === 0 ? z.przekroj.wide - 1 : 1 - z.przekroj.wide
    const bok: Dir = z.kol === 0 ? opposite(r) : r
    dalej(bok)
    // Pasy są przed skrzyżowaniem i tam, gdzie z którejś strony dochodzi chodnik
    const chodnik = hasDir(mask, bok) || hasDir(streets(c.x + DX[r] * by, c.y + DY[r] * by), opposite(bok))
    if (chodnik || (hasDir(mask, front) && zapis(c.x + DX[front], c.y + DY[front])?.rola === 'skrzyzowanie')) {
      add({x: c.x + DX[r] * by, y: c.y + DY[r] * by, cx: DX[r] ? flip(c.cx) : c.cx, cy: DY[r] ? flip(c.cy) : c.cy})
    }
    return out
  }
  if (z.rola !== 'skrzyzowanie') return out
  dalej(c.cx > 0 ? 2 : 6)
  dalej(c.cy > 0 ? 4 : 0)
  // Wzdłuż boku, z którego nic nie wychodzi, idzie się prosto do następnego rogu
  const [x0, y0] = [c.x - z.dx, c.y - z.dy]
  for (const d of SIDES) {
    if ((d === 0 && c.cy > 0) || (d === 4 && c.cy < 0) || (d === 2 && c.cx < 0) || (d === 6 && c.cx > 0)) continue
    const n = DX[d] ? z.h : z.w
    const at = (i: number): [number, number] => (DX[d] ? [d === 2 ? x0 + z.w - 1 : x0, y0 + i] : [x0 + i, d === 4 ? y0 + z.h - 1 : y0])
    if (Array.from({length: n}, (_, i) => hasDir(streets(...at(i)), d)).some(Boolean)) continue
    add(
      DX[d]
        ? {x: c.x, y: c.cy > 0 ? y0 : y0 + z.h - 1, cx: c.cx, cy: flip(c.cy)}
        : {x: c.cx > 0 ? x0 : x0 + z.w - 1, y: c.y, cx: flip(c.cx), cy: c.cy}
    )
  }
  return out
}

/** Punkt w świecie, przez który przechodzi się na rogu; `w` to odległość od osi na polu ze skosem */
export function pointOf(c: Corner, mask: number, w = KERB): [number, number] {
  if (mask & SKOSY) {
    const [u, v] = (przystanie(mask, w)[c.przystan ?? 0] ?? przystanie(mask, w)[0]!).p
    return [c.x + 0.5 + u, c.y + 0.5 + v]
  }
  let k = KERB
  // Na łuku zewnętrzny chodnik ścina róg razem z jezdnią
  if (countDirs(mask) === 2 && !hasDir(mask, c.cx > 0 ? 2 : 6) && !hasDir(mask, c.cy > 0 ? 4 : 0)) k = 0.17
  return [c.x + 0.5 + c.cx * k, c.y + 0.5 + c.cy * k]
}

export const same = (a: Corner, b: Corner): boolean =>
  a.x === b.x && a.y === b.y && a.cx === b.cx && a.cy === b.cy && a.przystan === b.przystan
