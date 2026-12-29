import {type Dir, dirsOf, opposite, turn, UX, UY} from '../../../shared/geo.ts'

// Kształt drogi, która choć jednym ramieniem idzie na skos. Każde pole rysuje ją aż do rogu, więc razem z trójkątami, które
// ścina sąsiadom, a jezdnia, krawężnik i chodnik to ten sam brzeg narysowany w różnej odległości od osi.

export type P2 = readonly [number, number]

/** Od środka pola do jego krawędzi, a na skos do rogu */
export const ramie = (d: Dir): number => (d & 1 ? Math.SQRT1_2 : 0.5)

/** Miejsce między dwoma sąsiednimi ramionami, licząc od `a` zgodnie z zegarem; `kat` w ósmych częściach obrotu */
export interface Klin {
  a: Dir
  b: Dir
  kat: number
}

const znane = new Map<number, readonly Klin[]>()
export function kliny(mask: number): readonly Klin[] {
  let out = znane.get(mask)
  if (!out) {
    const dirs = dirsOf(mask)
    out = dirs.map((a, i) => {
      const b = dirs[(i + 1) % dirs.length]!
      return {a, b, kat: (b - a) & 7 || 8}
    })
    znane.set(mask, out)
  }
  return out
}

/** Tangens połowy kąta między ramionami */
const TAN = [0, Math.SQRT2 - 1, 1, Math.SQRT2 + 1] as const
/** Wektor kierunku także między ósemkami: 2 to wschód, 2.5 wypada między wschodem a południowym wschodem */
const wektor = (d: number): P2 => [Math.cos(((d - 2) * Math.PI) / 4), Math.sin(((d - 2) * Math.PI) / 4)]

/** Wspólny środek łuków w klinie, promień osi i to, po której stronie osi leży klin */
function srodek({a, kat, b}: Klin): {x: number; y: number; r: number; znak: 1 | -1} {
  const t = Math.min(ramie(a), ramie(b))
  const r = t * TAN[Math.min(kat, 8 - kat)]!
  const znak = kat < 4 ? -1 : 1
  const bok = turn(a, 2)
  return {x: UX[a]! * t - znak * UX[bok]! * r, y: UY[a]! * t - znak * UY[bok]! * r, r, znak}
}

/**
 * Brzeg w klinie w odległości `w` od osi: od końca pierwszego ramienia łukiem do końca drugiego. Wszystkie odległości mają
 * tyle samo punktów i wspólny środek łuku, więc między dwoma brzegami rozpina się równy pas.
 */
export function brzeg(k: Klin, w: number, dlugosc: (d: Dir) => number = ramie): P2[] {
  const {a, b, kat} = k
  const [pa, lb] = [turn(a, 2), turn(b, -2)]
  const [da, db] = [dlugosc(a), dlugosc(b)]
  const od: P2 = [UX[a]! * da + UX[pa]! * w, UY[a]! * da + UY[pa]! * w]
  const to: P2 = [UX[b]! * db + UX[lb]! * w, UY[b]! * db + UY[lb]! * w]
  if (kat === 4) return [od, [UX[pa]! * w, UY[pa]! * w], to]
  const out: P2[] = []
  if (kat === 8) {
    out.push(od)
    for (let i = 0; i <= 6; i++) {
      const [x, y] = wektor(a + 2 + (i / 6) * 4)
      out.push([x * w, y * w])
    }
    out.push(to)
    return out
  }
  const t = Math.min(ramie(a), ramie(b))
  const c = srodek(k)
  const r = c.r + c.znak * w
  const n = Math.abs(kat - 4) === 1 ? 3 : 4
  if (da - t > 1e-6) out.push(od)
  for (let i = 0; i <= n; i++) {
    const [x, y] = wektor(a + 2 + (i / n) * (kat - 4))
    out.push([c.x + c.znak * x * r, c.y + c.znak * y * r])
  }
  if (db - t > 1e-6) out.push(to)
  return out
}

/** Oś zakrętu ze skosem, od końca pierwszego ramienia do końca drugiego */
export const os = (mask: number): P2[] =>
  brzeg(
    kliny(mask).find(k => k.kat < 4)!,
    0
  )

/** Droga pocięta na wypukłe kawałki, w których da się przyciąć kostkę i płytę */
export function kawalki(mask: number, half: number, dlugosc: (d: Dir) => number = ramie): P2[][] {
  const all = kliny(mask)
  const koniec = (d: Dir, w: number): P2 => {
    const p = turn(d, 2)
    return [UX[d]! * dlugosc(d) + UX[p]! * w, UY[d]! * dlugosc(d) + UY[p]! * w]
  }
  if (all.length === 1) {
    const {a} = all[0]!
    const pol = brzeg(all[0]!, half).slice(1, -1)
    return [pol, [koniec(a, -half), koniec(a, half), pol[0]!, pol.at(-1)!]]
  }
  if (all.length === 2) {
    const [k, l] = all as [Klin, Klin]
    if (k.kat === 4) return [[koniec(k.a, -half), koniec(k.a, half), koniec(k.b, -half), koniec(k.b, half)]]
    const [p, q] = [brzeg(k, half, dlugosc), brzeg(l, half, dlugosc).toReversed()]
    return p.slice(1).map((c, i) => [p[i]!, c, q[i + 1]!, q[i]!])
  }
  return all.flatMap(k => {
    const list = brzeg(k, half, dlugosc)
    return [[koniec(k.a, -half), koniec(k.a, half)], ...list.slice(1).map((c, i) => [list[i]!, c])].map(([p, q]): P2[] => [[0, 0], p!, q!])
  })
}

const pole = (p: readonly P2[]): number => {
  let sum = 0
  for (let i = 0; i < p.length; i++) {
    const [a, b] = [p[i]!, p[(i + 1) % p.length]!]
    sum += a[0] * b[1] - b[0] * a[1]
  }
  return sum / 2
}

/** Część wspólna dwóch wypukłych wielokątów; null, gdy nie zostaje nic, co byłoby widać */
export function przytnij(co: readonly P2[], do_: readonly P2[]): P2[] | null {
  const znak = Math.sign(pole(do_))
  let out: P2[] = [...co]
  for (let i = 0; i < do_.length; i++) {
    const [a, b] = [do_[i]!, do_[(i + 1) % do_.length]!]
    const w = ([x, y]: P2): number => znak * ((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]))
    const next: P2[] = []
    for (let j = 0; j < out.length; j++) {
      const [p, q] = [out[j]!, out[(j + 1) % out.length]!]
      const [m, n] = [w(p), w(q)]
      if (m >= -1e-9) next.push(p)
      if ((m > 1e-9 && n < -1e-9) || (m < -1e-9 && n > 1e-9))
        next.push([p[0] + ((q[0] - p[0]) * m) / (m - n), p[1] + ((q[1] - p[1]) * m) / (m - n)])
    }
    out = next
    if (out.length < 3) return null
  }
  return Math.abs(pole(out)) > 2e-5 ? out : null
}

/** Jak głęboko punkt siedzi w jezdni o połówce `half`; ujemne = poza nią */
export function glebokosc(mask: number, half: number, u: number, v: number): number {
  const all = kliny(mask)
  const wzdluz = (d: Dir): number => u * UX[d]! + v * UY[d]!
  const wRamieniu = (d: Dir): number => (wzdluz(d) > 0 ? half - Math.abs(u * UY[d]! - v * UX[d]!) : -Infinity)
  if (all.length === 2 && all[0]!.kat !== 4) {
    const k = all.find(q => q.kat < 4)!
    const t = Math.min(ramie(k.a), ramie(k.b))
    if (wzdluz(k.a) > t) return wRamieniu(k.a)
    if (wzdluz(k.b) > t) return wRamieniu(k.b)
    const c = srodek(k)
    return half - Math.abs(Math.hypot(u - c.x, v - c.y) - c.r)
  }
  let best = all.length < 3 ? half - Math.hypot(u, v) : -Infinity
  for (const {a} of all) best = Math.max(best, wRamieniu(a))
  if (best >= 0 || all.length < 3) return best
  // Zaokrąglony róg skrzyżowania
  for (const k of all) {
    if (k.kat > 3) continue
    const t = Math.min(ramie(k.a), ramie(k.b))
    if (wzdluz(k.a) > t || wzdluz(k.b) > t || wzdluz(turn(k.a, 2)) < 0 || wzdluz(turn(k.b, -2)) < 0) continue
    const c = srodek(k)
    return Math.hypot(u - c.x, v - c.y) - (c.r - half)
  }
  return best
}

/** Czy punkt leżący poza polem należy do niego, bo skos z tego pola ścina tam sąsiadowi róg. Szew między polami ma jedno z nich. */
export const wSkosie = (mask: number, u: number, v: number): boolean =>
  dirsOf(mask).some(d => (d & 1) === 1 && u * UX[d]! > 0 && v * UY[d]! > 0 && Math.abs(u) + Math.abs(v) < (d < 4 ? 1 + 1e-6 : 1 - 1e-6))

/** Prosta na skos: oba ramiona naprzeciw siebie */
export const prostoNaSkos = (mask: number): boolean => mask === 0b00100010 || mask === 0b10001000
export const naprzeciw = (mask: number): Dir | undefined => dirsOf(mask).find(d => d < 4 && (mask & (1 << opposite(d))) !== 0)
