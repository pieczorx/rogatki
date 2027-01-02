import {statekType} from '../../../shared/catalog/statki.ts'
import {hash} from '../../../shared/random.ts'
import {statekModel, type StatekSeat, statekSeats} from './index.ts'

// Pasażerowie, dla których model nie ma wyznaczonego miejsca. Stoją tam, gdzie na modelu naprawdę jest wolny pokład: miejsca
// wychodzą z samej bryły, więc nowy statek dostaje swój tłum bez żadnej pracy.

export type MiejsceWTlumie = Pick<StatekSeat, 'x' | 'y' | 'z' | 'angle' | 'sit'>

/** Tyle figurek najwyżej widać na jednym statku, razem z tymi na ławkach */
export const NAJWIECEJ = 60
/** Ilu z nich stoi najwyżej pod dachem, gdzie widać ich tylko z boku */
const POD_DACHEM = 24
/** Oczko siatki, po której szuka się wolnego pokładu */
const OCZKO = 0.05
/** Tyle miejsca nad głową i tyle oczek od ściany potrzebuje figurka */
const GLOWA = 0.29
const OBOK = 2
/** Ludzie nie stoją jeden na drugim */
const ODSTEP = 0.15
/** Podłoga w modelu bywa z desek, każda trochę inna */
const PROG = 0.022
/** O tyle stopy na modelu mogą się różnić od desek pod nimi */
const POD = 0.06
/** Na ławce siada się w jednym rzędzie z tymi, którzy już siedzą */
const RZAD = 0.04

const gotowe = new Map<string, readonly MiejsceWTlumie[]>()

/** Wolne miejsca na pokładach, przemieszane: pierwsze kilka jest już rozrzuconych po całym statku */
export function miejscaTlumu(id: string): readonly MiejsceWTlumie[] {
  let out = gotowe.get(id)
  if (!out) gotowe.set(id, (out = szukaj(id)))
  return out
}

/** Siatka widziana z góry: nad każdym oczkiem podłogi i wszystko, co zajmuje miejsce, jako pary [od, do] */
class Siatka {
  readonly nx: number
  readonly nz: number
  readonly #l: number
  readonly #w: number
  readonly #podlogi: number[][]
  readonly #rzeczy: number[][]

  constructor(l: number, w: number) {
    this.#l = l
    this.#w = w
    this.nx = Math.ceil((l * 2) / OCZKO)
    this.nz = Math.ceil((w * 2) / OCZKO)
    this.#podlogi = Array.from({length: this.nx * this.nz}, () => [])
    this.#rzeczy = Array.from({length: this.nx * this.nz}, () => [])
  }

  srodek(i: number, k: number): [x: number, z: number] {
    return [(i + 0.5) * OCZKO - this.#l, (k + 0.5) * OCZKO - this.#w]
  }

  #dodaj(i: number, k: number, lo: number, hi: number, plaska: boolean): void {
    if (i < 0 || k < 0 || i >= this.nx || k >= this.nz) return
    const lista = (plaska ? this.#podlogi : this.#rzeczy)[i * this.nz + k]!
    const n = lista.length
    // Kolejne punkty tej samej krawędzi zwykle trafiają w to samo oczko
    if (n && lista[n - 2]! <= hi + PROG && lista[n - 1]! >= lo - PROG) {
      lista[n - 2] = Math.min(lista[n - 2]!, lo)
      lista[n - 1] = Math.max(lista[n - 1]!, hi)
    } else lista.push(lo, hi)
  }

  /** Trójkąt: krawędzie krok po kroku, a to, co nie stoi pionowo, także w środku */
  trojkat(v: readonly number[], t: number, ny: number): void {
    const plaska = ny > 0.97
    const o = (i: number): [number, number] => [(v[t + i]! + this.#l) / OCZKO, (v[t + i + 2]! + this.#w) / OCZKO]
    const [[ax, az], [bx, bz], [cx, cz]] = [o(0), o(3), o(6)]
    const [ay, by, cy] = [v[t + 1]!, v[t + 4]!, v[t + 7]!]
    for (const [x0, y0, z0, x1, y1, z1] of [
      [ax, ay, az, bx, by, bz],
      [bx, by, bz, cx, cy, cz],
      [cx, cy, cz, ax, ay, az]
    ] as const) {
      const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) * 1.3))
      for (let i = 0; i < n; i++) {
        const [a, b] = [i / n, (i + 1) / n]
        const [ya, yb] = [y0 + (y1 - y0) * a, y0 + (y1 - y0) * b]
        const m = (a + b) / 2
        this.#dodaj(Math.floor(x0 + (x1 - x0) * m), Math.floor(z0 + (z1 - z0) * m), Math.min(ya, yb), Math.max(ya, yb), plaska)
      }
    }
    const pole = (bx - ax) * (cz - az) - (cx - ax) * (bz - az)
    if (Math.abs(ny) < 0.3 || Math.abs(pole) < 1e-6) return
    for (let i = Math.floor(Math.min(ax, bx, cx)); i <= Math.max(ax, bx, cx); i++)
      for (let k = Math.floor(Math.min(az, bz, cz)); k <= Math.max(az, bz, cz); k++) {
        const [x, z] = [i + 0.5 - ax, k + 0.5 - az]
        const [q, r] = [(x * (cz - az) - z * (cx - ax)) / pole, (z * (bx - ax) - x * (bz - az)) / pole]
        if (q < 0 || r < 0 || q + r > 1) continue
        const y = ay + (by - ay) * q + (cy - ay) * r
        this.#dodaj(i, k, y, y, plaska)
      }
  }

  /** Podłoga pod kimś, kto stoi mniej więcej na tej wysokości: miejsca w modelach bywają odrobinę nad deskami */
  podloga(x: number, y: number, z: number): number {
    const lista = this.#podlogi[Math.floor((x + this.#l) / OCZKO) * this.nz + Math.floor((z + this.#w) / OCZKO)] ?? []
    const blisko = lista.filter((h, i) => i % 2 && Math.abs(h - y) < POD)
    return blisko.length ? blisko.reduce((a, b) => (Math.abs(b - y) < Math.abs(a - y) ? b : a)) : y
  }

  /** Czy nad oczkiem jest dach, więc z góry nikogo tam nie widać */
  podDachem(i: number, k: number, y: number): boolean {
    return [this.#podlogi, this.#rzeczy].some(co => co[i * this.nz + k]!.some(h => h >= y + GLOWA))
  }

  /** Oczka, na których da się stanąć na tej wysokości */
  wolne(y: number): Uint8Array {
    const out = new Uint8Array(this.nx * this.nz)
    const nad = (lista: readonly number[]): boolean => {
      for (let i = 0; i < lista.length; i += 2) if (lista[i]! < y + GLOWA && lista[i + 1]! > y + PROG) return true
      return false
    }
    for (let at = 0; at < out.length; at++) {
      const lista = this.#podlogi[at]!
      for (let i = 0; i < lista.length; i += 2) if (lista[i]! < y + PROG && lista[i + 1]! > y - PROG) out[at] = 1
      if (out[at] && (nad(lista) || nad(this.#rzeczy[at]!))) out[at] = 0
    }
    return out
  }
}

/** Różne wysokości, po kolei */
function wysokosci(ys: readonly number[]): number[] {
  const out: number[] = []
  for (const y of ys) if (!out.some(o => Math.abs(o - y) < PROG)) out.push(y)
  return out
}

function szukaj(id: string): MiejsceWTlumie[] {
  const type = statekType(id)
  const miejsca = statekSeats(id)
  // Tylko pokłady, na których ktoś już stoi: dach kabiny też jest płaski, ale nikogo tam nie wpuszczają
  const siedzace = miejsca.filter(m => m.sit)
  // Sternik stoi na mostku, a jego podłoga to pokład dla pasażerów dopiero wtedy, gdy są na niej ławki
  const stojace = miejsca.filter((m, i) => !m.sit && (i || siedzace.some(o => o.y > m.y && o.y < m.y + 0.12)))
  // Jedna osoba na dachu to jeszcze nie ławka
  const lawki = wysokosci(siedzace.map(m => m.y)).filter(y => siedzace.filter(m => Math.abs(m.y - y) < PROG).length > 1)
  const dno = Math.min(...miejsca.map(m => m.y)) - POD

  const {position: p, normal: n} = statekModel(id, type.colors[0]!)
  const siatka = new Siatka(type.length / 2 + 0.3, type.width / 2 + 0.2)
  for (let t = 0; t < p.length; t += 9) {
    // Co leży niżej niż najniższy pokład, to dno i burty, a tam nikt nie stoi
    if (Math.max(p[t + 1]!, p[t + 4]!, p[t + 7]!) > dno) siatka.trojkat(p, t, n[t + 1]!)
  }
  const poklady = wysokosci(stojace.map(m => siatka.podloga(m.x, m.y, m.z)))
  const poziomy = [...poklady, ...lawki]

  const kandydaci: (MiejsceWTlumie & {los: number; dach: boolean})[] = []
  const {nx, nz} = siatka
  // Na pokładzie dla aut stoją auta i chodzą gracze
  const dlaAut = type.auta ? type.poklad : undefined
  for (const [nr, y] of poziomy.entries()) {
    const sit = nr >= poklady.length
    const wolne = siatka.wolne(y)
    // Ławka jest wąska, więc wystarczy, że jest pod samą figurką
    const r = sit ? 0 : OBOK
    for (let i = OBOK; i < nx - OBOK; i++)
      for (let k = OBOK; k < nz - OBOK; k++) {
        if (!wolne[i * nz + k]) continue
        const [x, z] = siatka.srodek(i, k)
        if (dlaAut && Math.abs(y - dlaAut.h) < GLOWA && x > dlaAut.od - 0.07 && x < dlaAut.do + 0.07 && Math.abs(z) < dlaAut.pol + 0.02) continue
        let miesci = true
        for (let a = -r; miesci && a <= r; a++) for (let b = -r; miesci && b <= r; b++) miesci = a * a + b * b > r * r || !!wolne[(i + a) * nz + k + b]
        if (!miesci) continue
        if (sit && !siedzace.some(m => Math.abs(m.y - y) < PROG && (Math.abs(m.x - x) < RZAD || Math.abs(m.z - z) < RZAD))) continue
        if (miejsca.some(m => Math.abs(m.y - y) < GLOWA && Math.hypot(m.x - x, m.z - z) < ODSTEP)) continue
        kandydaci.push({x, y, z, sit, angle: 0, los: hash(i, k, Math.round(y * 100)), dach: siatka.podDachem(i, k, y)})
      }
  }
  // Najpierw ci pod gołym niebem, bo ich widać
  kandydaci.sort((a, b) => Number(a.dach) - Number(b.dach) || a.los - b.los)
  const out: MiejsceWTlumie[] = []
  let schowani = 0
  for (const {x, y, z, sit, los, dach} of kandydaci) {
    if (out.length >= NAJWIECEJ || schowani >= POD_DACHEM) break
    if (out.some(o => Math.abs(o.y - y) < GLOWA && Math.hypot(o.x - x, o.z - z) < ODSTEP)) continue
    if (dach) schowani++
    out.push({x, y, z, sit, angle: sit ? sasiad(siedzace, x, z).angle : patrzy(type.length, x, z, los)})
  }
  return out
}

/** Oparcie jest po tej samej stronie co u sąsiada z ławki */
const sasiad = (siedzace: readonly StatekSeat[], x: number, z: number): StatekSeat =>
  siedzace.reduce((a, b) => (Math.hypot(b.x - x, (b.z - z) * 2) < Math.hypot(a.x - x, (a.z - z) * 2) ? b : a))

/** Większość ogląda wodę za swoją burtą albo przed dziobem, a reszta rozgląda się gdzie popadnie */
function patrzy(length: number, x: number, z: number, los: number): number {
  if (los % 10 > 5) return ((los % 97) / 97) * Math.PI * 2
  return Math.atan2(z || 0.01, Math.abs(x) > length * 0.35 ? x : 0)
}
