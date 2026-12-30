import type {Shape} from '../kit.ts'
import type {Siatka} from './siatka.ts'

/**
 * Cięcie gotowego modelu na wysokości: stąd bierze się każdy budynek w budowie, bez ani jednego osobnego modelu.
 * Poniżej płaszczyzny stoi to, co już zbudowane, a na niej leży strop, żeby z góry nie było widać pustej skorupy.
 */

/** Model obrócony tak, jak stoi, z trójkątami podzielonymi na mury i ogród */
export interface Bryla {
  p: Float32Array
  n: Float32Array
  c: Float32Array
  fx: Uint8Array
  dol: Float32Array
  gora: Float32Array
  /** 1 = zieleń i chodnik: sadzi się i układa na samym końcu */
  ogrod: Uint8Array
  /** Najwyższy punkt murów */
  top: number
}

/** Pory roku z `kit.ts`, po których poznaje się zieleń: liście, trawa, igły i kwiaty */
const ZIELEN = new Set([1, 2, 3, 5])
/** Niżej niż tyle leżą płyty przed wejściem, a nie ściany */
const PRZY_ZIEMI = 0.07

export function przygotuj(s: Shape, turn: number): Bryla {
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)]
  const n = s.position.length
  const b: Bryla = {
    p: new Float32Array(n),
    n: new Float32Array(n),
    c: Float32Array.from(s.color),
    fx: Uint8Array.from(s.fx),
    dol: new Float32Array(n / 9),
    gora: new Float32Array(n / 9),
    ogrod: new Uint8Array(n / 9),
    top: 0
  }
  for (let i = 0; i < n; i += 3) {
    b.p[i] = s.position[i]! * cos + s.position[i + 2]! * sin
    b.p[i + 1] = s.position[i + 1]!
    b.p[i + 2] = s.position[i + 2]! * cos - s.position[i]! * sin
    b.n[i] = s.normal[i]! * cos + s.normal[i + 2]! * sin
    b.n[i + 1] = s.normal[i + 1]!
    b.n[i + 2] = s.normal[i + 2]! * cos - s.normal[i]! * sin
  }
  for (let t = 0; t < n / 9; t++) {
    const [a, c, d] = [b.p[t * 9 + 1]!, b.p[t * 9 + 4]!, b.p[t * 9 + 7]!]
    b.dol[t] = Math.min(a, c, d)
    b.gora[t] = Math.max(a, c, d)
    const rodzaj = b.fx[t * 12 + 3]! >> 5
    // „Czyste” bez światła i nisko to ludzie i auta przed wejściem: przyjdą, gdy będzie do czego
    if (ZIELEN.has(rodzaj) || b.gora[t]! < PRZY_ZIEMI || (rodzaj === 6 && !b.fx[t * 12] && b.gora[t]! < 0.5)) b.ogrod[t] = 1
  }
  pnie(b)
  for (let t = 0; t < n / 9; t++) if (!b.ogrod[t]) b.top = Math.max(b.top, b.gora[t]!)
  return b
}

const OCZKO = 0.12
const oczko = (x: number, z: number): number => Math.floor(x / OCZKO) * 4096 + Math.floor(z / OCZKO)
/** Pień rośnie razem z koroną, więc to, co cienkie i stoi pod liśćmi, też jest ogrodem */
function pnie(b: Bryla): void {
  const korony = new Set<number>()
  const srodek = (t: number, k: number): number => (b.p[t * 9 + k]! + b.p[t * 9 + 3 + k]! + b.p[t * 9 + 6 + k]!) / 3
  for (let t = 0; t < b.dol.length; t++) {
    const rodzaj = b.fx[t * 12 + 3]! >> 5
    if (ZIELEN.has(rodzaj) && rodzaj !== 2 && b.gora[t]! > 0.2) korony.add(oczko(srodek(t, 0), srodek(t, 2)))
  }
  if (!korony.size) return
  for (let t = 0; t < b.dol.length; t++) {
    if (b.ogrod[t]) continue
    const i = t * 9
    const [x0, x1] = [Math.min(b.p[i]!, b.p[i + 3]!, b.p[i + 6]!), Math.max(b.p[i]!, b.p[i + 3]!, b.p[i + 6]!)]
    const [z0, z1] = [Math.min(b.p[i + 2]!, b.p[i + 5]!, b.p[i + 8]!), Math.max(b.p[i + 2]!, b.p[i + 5]!, b.p[i + 8]!)]
    if (x1 - x0 < 0.1 && z1 - z0 < 0.1 && korony.has(oczko(srodek(t, 0), srodek(t, 2)))) b.ogrod[t] = 1
  }
}

/** Kolor i światło jednego trójkąta; wynik ląduje w `farba` */
export type Maluj = (b: Bryla, t: number) => void
export const farba = {r: 0, g: 0, b: 0, fx: new Uint8Array(4)}

export const jakJest: Maluj = (b, t) => {
  farba.r = b.c[t * 9]!
  farba.g = b.c[t * 9 + 1]!
  farba.b = b.c[t * 9 + 2]!
  for (let k = 0; k < 4; k++) farba.fx[k] = b.fx[t * 12 + k]!
}
/** Tynk już jest, ale nikt tu jeszcze nie zapala światła */
export const ciemno: Maluj = (b, t) => {
  jakJest(b, t)
  farba.fx[0] = 0
}
/** Goły mur: cegła, beton albo deska, a okna to dziury */
export const surowe =
  (kolor: readonly [number, number, number]): Maluj =>
  (b, t) => {
    const okno = b.fx[t * 12]! > 0 || b.fx[t * 12 + 1]! > 150
    const jasno = 0.3 * b.c[t * 9]! + 0.6 * b.c[t * 9 + 1]! + 0.1 * b.c[t * 9 + 2]!
    // Detale dalej widać, tylko w jednym kolorze: gzyms jest trochę jaśniejszy od ściany
    const k = okno ? 0.16 : 0.78 + Math.min(0.4, jasno * 0.45)
    farba.r = kolor[0] * k
    farba.g = kolor[1] * k
    farba.b = kolor[2] * k
    farba.fx.set([0, 0, 0, 0])
  }

const EPS = 1e-5
const bufor = [new Float64Array(24), new Float64Array(24)] as const

/** Ucina wielokąt płaszczyzną y = h, zostawiając to, co nad nią (`znak` 1) albo pod nią (-1) */
function utnij(z: Float64Array, n: number, na: Float64Array, h: number, znak: number): number {
  let out = 0
  for (let i = 0; i < n; i++) {
    const [a, b] = [i * 3, ((i + 1) % n) * 3]
    const [u, v] = [(z[a + 1]! - h) * znak, (z[b + 1]! - h) * znak]
    if (u >= 0) {
      na[out * 3] = z[a]!
      na[out * 3 + 1] = z[a + 1]!
      na[out * 3 + 2] = z[a + 2]!
      out++
    }
    if (u >= 0 !== v >= 0) {
      const t = u / (u - v)
      na[out * 3] = z[a]! + (z[b]! - z[a]!) * t
      na[out * 3 + 1] = h
      na[out * 3 + 2] = z[a + 2]! + (z[b + 2]! - z[a + 2]!) * t
      out++
    }
  }
  return out
}

export type Czesc = 'mury' | 'ogrod' | 'wszystko'

/** Dokłada do siatki warstwę bryły między dwiema wysokościami */
export function warstwa(b: Bryla, od: number, do_: number, out: Siatka, maluj: Maluj, czesc: Czesc = 'mury'): void {
  for (let t = 0; t < b.dol.length; t++) {
    if (czesc !== 'wszystko' && (b.ogrod[t] === 1) !== (czesc === 'ogrod')) continue
    // Leżący dokładnie na granicy należy do warstwy pod nią, żeby nie rysował się dwa razy
    if (b.gora[t]! <= od + EPS && od > EPS) continue
    if (b.dol[t]! >= do_ - EPS && b.gora[t]! > do_ + EPS) continue
    if (b.dol[t]! > do_ + EPS) continue
    maluj(b, t)
    const i = t * 9
    const [nx, ny, nz] = [b.n[i]!, b.n[i + 1]!, b.n[i + 2]!]
    const {r, g, b: bl, fx} = farba
    if (b.dol[t]! >= od && b.gora[t]! <= do_) {
      for (let k = 0; k < 9; k += 3) out.punkt(b.p[i + k]!, b.p[i + k + 1]!, b.p[i + k + 2]!, nx, ny, nz, r, g, bl, fx, 0)
      continue
    }
    const [x, y] = bufor
    for (let k = 0; k < 9; k++) x[k] = b.p[i + k]!
    let n = utnij(x, 3, y, od, 1)
    if (n < 3) continue
    n = utnij(y, n, x, do_, -1)
    for (let k = 2; k < n; k++)
      for (const j of [0, k - 1, k]) out.punkt(x[j * 3]!, x[j * 3 + 1]!, x[j * 3 + 2]!, nx, ny, nz, r, g, bl, fx, 0)
  }
}

/** Kawałek ściany przecięty na danej wysokości; (nx, nz) patrzy na zewnątrz */
export interface Odcinek {
  x0: number
  z0: number
  x1: number
  z1: number
  nx: number
  nz: number
}

export function przekroj(b: Bryla, h: number): Odcinek[] {
  const out: Odcinek[] = []
  for (let t = 0; t < b.dol.length; t++) {
    if (b.ogrod[t] || !(b.dol[t]! < h && b.gora[t]! > h)) continue
    const i = t * 9
    const ends: number[] = []
    for (let k = 0; k < 3 && ends.length < 4; k++) {
      const [a, c] = [i + k * 3, i + ((k + 1) % 3) * 3]
      const [u, v] = [b.p[a + 1]! - h, b.p[c + 1]! - h]
      if (u > 0 === v > 0) continue
      const s = u / (u - v)
      ends.push(b.p[a]! + (b.p[c]! - b.p[a]!) * s, b.p[a + 2]! + (b.p[c + 2]! - b.p[a + 2]!) * s)
    }
    if (ends.length < 4) continue
    const [x0, z0, x1, z1] = ends as [number, number, number, number]
    if (Math.abs(x1 - x0) + Math.abs(z1 - z0) < 0.002) continue
    out.push({x0, z0, x1, z1, nx: b.n[i]!, nz: b.n[i + 2]!})
  }
  return out
}

/** Pas stropu: od `z0` do `z1`, z lewą i prawą krawędzią, które mogą iść na skos */
export interface Pas {
  z0: number
  z1: number
  l0: number
  l1: number
  r0: number
  r1: number
}

const naZ = (o: Odcinek, z: number): number => o.x0 + ((o.x1 - o.x0) * (z - o.z0)) / (o.z1 - o.z0)
const naX = (o: Odcinek, x: number): number => o.z0 + ((o.z1 - o.z0) * (x - o.x0)) / (o.x1 - o.x0)

/**
 * Wnętrze przekroju. Modele to sterty brył wchodzących jedna w drugą, z szybami naklejonymi na ścianę, więc zwykłe liczenie wejść
 * i wyjść się myli. Punkt jest w środku, gdy patrząc w cztery strony, w co najmniej trzech widzi ścianę od tyłu.
 * `krok` to najcieńszy pas: przy wielkim cudzie grubszy, bo kolumn ma setki, a z daleka i tak ich nie widać.
 */
export function wnetrze(ciecia: readonly Odcinek[], krok = 0.012): Pas[] {
  const wys: number[] = []
  for (const z of ciecia.flatMap(o => [o.z0, o.z1]).toSorted((a, b) => a - b)) if (!wys.length || z - wys.at(-1)! > krok) wys.push(z)
  const out: Pas[] = []
  for (let i = 1; i < wys.length; i++) {
    const [z0, z1] = [wys[i - 1]!, wys[i]!]
    const z = (z0 + z1) / 2
    const przez = ciecia
      .filter(o => Math.min(o.z0, o.z1) <= z && Math.max(o.z0, o.z1) > z)
      .map(o => ({o, x: naZ(o, z)}))
      .toSorted((a, b) => a.x - b.x)
    let pas: {pas: Pas; prawy: number} | null = null
    for (let j = 1; j < przez.length; j++) {
      const [a, b] = [przez[j - 1]!, przez[j]!]
      if (b.x - a.x < 0.012) continue
      let glosy = (a.o.nx < 0 ? 1 : 0) + (b.o.nx > 0 ? 1 : 0)
      if (!glosy) continue
      const x = (a.x + b.x) / 2
      let [gora, dol] = [-Infinity, Infinity]
      let [zGory, zDolu] = [false, false]
      for (const o of ciecia) {
        if (Math.min(o.x0, o.x1) > x || Math.max(o.x0, o.x1) <= x) continue
        const at = naX(o, x)
        if (at < z && at > gora) [gora, zGory] = [at, o.nz < 0]
        else if (at >= z && at < dol) [dol, zDolu] = [at, o.nz > 0]
      }
      glosy += (zGory ? 1 : 0) + (zDolu ? 1 : 0)
      if (glosy < 3) continue
      const [r0, r1] = [granica(b.o, z0, z, b.x), granica(b.o, z1, z, b.x)]
      // Ściana działowa nie dzieli stropu na dwa
      if (pas && a.x - pas.prawy < 0.013) Object.assign(pas.pas, {r0, r1})
      else out.push((pas = {pas: {z0, z1, l0: granica(a.o, z0, z, a.x), l1: granica(a.o, z1, z, a.x), r0, r1}, prawy: b.x}).pas)
      pas.prawy = b.x
    }
  }
  return out
}

/** Gdzie ściana przecina brzeg pasa; prawie poziomej nie przedłuża się poza jej koniec */
function granica(o: Odcinek, z: number, mid: number, x: number): number {
  if (Math.abs(o.z1 - o.z0) < 0.004) return x
  const at = naZ(o, z)
  const [lo, hi] = [Math.min(o.x0, o.x1), Math.max(o.x0, o.x1)]
  return Math.abs(z - mid) < 0.2 ? Math.max(lo - 0.02, Math.min(hi + 0.02, at)) : at
}

export interface Obrys {
  x0: number
  x1: number
  z0: number
  z1: number
}
/** Prostokąt, w którym mieści się budynek na tej wysokości, bez słupków i płotków */
export function obrysPasow(pasy: readonly Pas[]): Obrys | null {
  const o = {x0: Infinity, x1: -Infinity, z0: Infinity, z1: -Infinity}
  for (const p of pasy) {
    if (Math.max(p.r0 - p.l0, p.r1 - p.l1) < 0.12) continue
    o.x0 = Math.min(o.x0, p.l0, p.l1)
    o.x1 = Math.max(o.x1, p.r0, p.r1)
    o.z0 = Math.min(o.z0, p.z0)
    o.z1 = Math.max(o.z1, p.z1)
  }
  return o.x1 - o.x0 > 0.15 && o.z1 - o.z0 > 0.1 ? o : null
}
