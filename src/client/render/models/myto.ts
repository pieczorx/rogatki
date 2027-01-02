import {CZUBEK, osPasa, type PlacMyta, polWyspy, skrajPlacu, SZLABAN, WYSPA_DO, type WyspaMyta} from '../../../shared/myto.ts'
import {lagodnie, PAS} from '../../../shared/pasy.ts'
import {Shape, shade, type Vec} from '../kit.ts'
import {figure} from './miasto/klocki.ts'
import {write} from './napisy.ts'
import {ASPHALT} from './nawierzchnie.ts'
import {beam, C, decal, type Side, stick} from './tools.ts'

// Bramki na autostradzie w układzie placu: X biegnie wzdłuż drogi, Z w prawo od jej osi, środek w (0, 0), grunt na zerze.
// Wszystkie miary wysp i pasów są w shared/myto.ts, więc obraz zgadza się z tym, o co ociera się auto.

const FARBA = '#f6f3ea'
const BETON = '#8d8e95'
const SPOINA = '#74767e'
const KRAWEZNIK = '#e2dccf'
const PLYTA = '#cfc8ba'
const MALUJ = ASPHALT + 0.005
/** Wierzch wyspy */
const NA_WYSPIE = 0.078
/** Spód dachu w najniższym miejscu: pod nim mieści się tir */
const DACH = 0.98
/** Pół długości dachu wzdłuż drogi i to, o ile jego brzegi są zadarte */
const OKAP = 0.8
const SKRZYDLO = 0.09
const GRUBY = 0.13

/** Droga przed placem: pół jezdni, jej asfalt i to, czy ma pas awaryjny, bo on przesuwa białą linię */
export interface DrogaDoMyta {
  half: number
  asfalt: string
  awaryjny: boolean
}

type Fn = (s: number) => number

/** Stacje od `a` do `b`; gęściej tam, gdzie plac się rozszerza */
const co = (a: number, b: number, krok = 0.25): number[] => {
  const n = Math.max(1, Math.ceil((b - a) / krok))
  return Array.from({length: n + 1}, (_, i) => a + ((b - a) * i) / n)
}

/** Pozioma wstęga wzdłuż drogi między `a` i `b` */
function pas(s: Shape, at: readonly number[], a: Fn, b: Fn, upA: number, upB: number, color: string): void {
  for (let i = 1; i < at.length; i++) {
    const [p, q] = [at[i - 1]!, at[i]!]
    s.quad([p, upB, b(p)], [q, upB, b(q)], [q, upA, a(q)], [p, upA, a(p)], color)
  }
}
/** Pionowa ścianka wzdłuż drogi, licem w prawo (1) albo w lewo (-1) */
function sciana(s: Shape, at: readonly number[], o: Fn, low: number, high: number, color: string, side: 1 | -1): void {
  for (let i = 1; i < at.length; i++) {
    const [p, q] = side > 0 ? [at[i - 1]!, at[i]!] : [at[i]!, at[i - 1]!]
    s.quad([p, low, o(p)], [q, low, o(q)], [q, high, o(q)], [p, high, o(p)], color)
  }
}
const prostokat = (s: Shape, x0: number, x1: number, z0: number, z1: number, up: number, color: string): void =>
  void s.quad([x0, up, z1], [x1, up, z1], [x1, up, z0], [x0, up, z0], color)

/** Ile drogi do wysp już za nami: 0 na brzegu placu, 1 przy czubkach */
const dojazd = (pl: PlacMyta, s: number): number =>
  lagodnie(Math.min(1, Math.max(0, (pl.long / 2 - Math.abs(s)) / (pl.long / 2 - CZUBEK))))
/** Od skraju drogi przed placem, który zależy od jej nawierzchni, do krawężnika przy kasach */
const skrajOd =
  (pl: PlacMyta, {half}: DrogaDoMyta): Fn =>
  s =>
    Math.max(half + (pl.skraj - half) * dojazd(pl, s), skrajPlacu(pl, s))

function nawierzchnia(s: Shape, pl: PlacMyta, droga: DrogaDoMyta): void {
  const L = pl.long / 2
  const skraj = skrajOd(pl, droga)
  const {asfalt} = droga
  const skrajny = Math.max(...pl.pasy.map(k => Math.abs(osPasa(pl, k, L))))
  const luz = droga.awaryjny ? droga.half - skrajny - PAS / 2 : 0.024
  const odSkraju: Fn = x => luz + (0.05 - luz) * dojazd(pl, x)
  const all = [...co(-L, -CZUBEK), ...co(CZUBEK, L)]
  s.look({season: 'odsniezany'})
  for (const side of [1, -1] as const) {
    const o: Fn = x => side * skraj(x)
    const out: Fn = x => side * (skraj(x) + 0.13)
    if (side > 0) pas(s, all, o, out, 0.024, 0.012, '#a99c84')
    else pas(s, all, out, o, 0.012, 0.024, '#a99c84')
    sciana(s, all, out, -0.3, 0.012, '#8f8a62', side)
  }
  pas(s, all, x => -skraj(x), skraj, ASPHALT, ASPHALT, asfalt)
  // Przy kasach leży jasny beton w płytach, bo asfalt pod hamującymi tirami robi się jak plastelina
  const K = 1.45
  prostokat(s, -K, K, -pl.skraj, pl.skraj, ASPHALT + 0.002, BETON)
  for (const x of [-K, -0.72, 0.72, K]) prostokat(s, x - 0.008, x + 0.008, -pl.skraj, pl.skraj, ASPHALT + 0.004, SPOINA)

  // --- Farba ---
  for (const way of [-1, 1] as const) {
    const at = way > 0 ? co(CZUBEK, L) : co(-L, -CZUBEK)
    for (const side of [-1, 1] as const) {
      const o: Fn = x => side * (skraj(x) - odSkraju(x))
      pas(s, at, x => o(x) - 0.008, x => o(x) + 0.008, MALUJ, MALUJ, FARBA)
    }
    for (const [i, k] of pl.pasy.entries()) {
      const next = pl.pasy[i + 1]
      if (!next) continue
      const mid: Fn = x => (osPasa(pl, k, x) + osPasa(pl, next, x)) / 2
      if (k.way === next.way) {
        pas(s, at, x => mid(x) - 0.009, x => mid(x) + 0.009, MALUJ, MALUJ, FARBA)
        continue
      }
      // Między kierunkami jest dość miejsca, żeby zawrócić: same linie, bez bariery
      const pol: Fn = x => Math.max(0.03, (osPasa(pl, next, x) - osPasa(pl, k, x)) / 2 - 0.19)
      for (const side of [-1, 1] as const)
        pas(s, at, x => mid(x) + side * pol(x) - 0.009, x => mid(x) + side * pol(x) + 0.009, MALUJ, MALUJ, '#e9b93c')
      for (const x of at.filter((_, j) => j % 2 === 1)) {
        const w = pol(x) - 0.03
        if (w < 0.05) continue
        s.quad([x - 0.05, MALUJ, mid(x)], [x, MALUJ, mid(x) + w], [x + 0.05, MALUJ, mid(x) + w], [x, MALUJ, mid(x)], '#e9b93c')
        s.quad([x, MALUJ, mid(x)], [x + 0.05, MALUJ, mid(x) - w], [x, MALUJ, mid(x) - w], [x - 0.05, MALUJ, mid(x)], '#e9b93c')
      }
    }
  }
  for (const k of pl.pasy) {
    const half = pl.rozstaw / 2 - 0.15
    const wPoprzek = (x: number, w: number, color = FARBA): void => {
      const o = osPasa(pl, k, x)
      prostokat(s, x - w, x + w, o - Math.min(half, 0.13), o + Math.min(half, 0.13), MALUJ, color)
    }
    // Paski, które czuć w kierownicy, i linia, przed którą staje zderzak
    for (const x of [2.15, 2.27, 2.39, 2.75, 2.87]) wPoprzek(-k.way * x, 0.014)
    prostokat(s, SZLABAN * k.way - k.way * 0.06 - 0.016, SZLABAN * k.way - k.way * 0.06 + 0.016, k.o - half, k.o + half, MALUJ, FARBA)
    // Strzałka za szlabanem: jedź, nic więcej nie chcemy
    const [x, o] = [k.way * 1.05, k.o]
    prostokat(s, Math.min(x, x + k.way * 0.2), Math.max(x, x + k.way * 0.2), o - 0.016, o + 0.016, MALUJ, FARBA)
    const [a, b] = [o - 0.05 * k.way, o + 0.05 * k.way]
    s.tri([x + k.way * 0.2, MALUJ, b], [x + k.way * 0.34, MALUJ, o], [x + k.way * 0.2, MALUJ, a], FARBA)
  }
}

/** Blaszana bariera od drogi do pierwszej budki */
function bariery(s: Shape, pl: PlacMyta, droga: DrogaDoMyta): void {
  const L = pl.long / 2
  const skraj = skrajOd(pl, droga)
  s.look({season: 'czysty', gloss: 0.5})
  for (const at of [co(-L, -1.3), co(1.3, L)])
    for (const side of [-1, 1] as const) {
      const m = (by: number): Fn => x => side * (skraj(x) + 0.075) + by
      sciana(s, at, m(0.012), 0.075, 0.125, side > 0 ? '#aab3bd' : '#c3cad2', 1)
      sciana(s, at, m(-0.012), 0.075, 0.125, side > 0 ? '#c3cad2' : '#aab3bd', -1)
      pas(s, at, m(-0.012), m(0.012), 0.125, 0.125, '#d3d9df')
      for (let i = 0; i < at.length - 1; i++) {
        const x = (at[i]! + at[i + 1]!) / 2
        s.box(x, 0, m(side * 0.02)(x), 0.022, 0.12, 0.022, '#8d97a5')
      }
    }
  s.look()
}

// --- Wyspa ---

/** Żółto-czarne skosy na krawężniku czubka */
function wyspa(s: Shape, w: WyspaMyta, wjazdy: readonly (1 | -1)[]): void {
  const at = [-CZUBEK, -1.7, -1.6, -1.42, -WYSPA_DO, WYSPA_DO, 1.42, 1.6, 1.7, CZUBEK]
  const o = (side: 1 | -1, by = 0): Fn => x => w.o + side * Math.max(0, polWyspy(w, x) - by)
  s.look({season: 'odsniezany'})
  for (const side of [1, -1] as const) {
    sciana(s, at, o(side), 0, NA_WYSPIE - 0.014, KRAWEZNIK, side)
    // Ścięta krawędź łapie światło
    const [a, b] = side > 0 ? [o(side, 0.016), o(side)] : [o(side), o(side, 0.016)]
    pas(s, at, a, b, side > 0 ? NA_WYSPIE : NA_WYSPIE - 0.014, side > 0 ? NA_WYSPIE - 0.014 : NA_WYSPIE, shade(KRAWEZNIK, 1.03))
  }
  pas(s, at, o(-1, 0.016), o(1, 0.016), NA_WYSPIE, NA_WYSPIE, PLYTA)
  for (const way of [-1, 1] as const) {
    const pola = co(WYSPA_DO - 0.06, CZUBEK - 0.02, 0.075)
    for (let i = 1; i < pola.length; i++) {
      const c = i % 2 ? C.yellow : C.black
      const [p, q] = [way * pola[i - 1]!, way * pola[i]!].toSorted((m, n) => m - n) as [number, number]
      for (const side of [1, -1] as const) sciana(s, [p, q], x => o(side)(x) + side * 0.003, 0.004, NA_WYSPIE - 0.01, c, side)
      pas(s, [p, q], o(-1, 0.012), o(1, 0.012), NA_WYSPIE + 0.003, NA_WYSPIE + 0.003, c)
    }
  }
  // Beczka z wodą przed każdą wyspą: taniej trafić w nią niż w budkę
  for (const way of wjazdy) {
    const x = -way * 1.36
    s.look({season: 'zwykly', gloss: 0.35})
    for (const [i, h] of [0.05, 0.045, 0.045, 0.04].entries())
      s.cylinder(x, NA_WYSPIE + [0, 0.05, 0.095, 0.14][i]!, w.o, 0.072 - i * 0.003, h, i % 2 ? C.black : C.yellow, {sides: 9})
    s.look({neon: 0.9})
    s.cylinder(x, NA_WYSPIE + 0.18, w.o, 0.026, 0.035, '#ffb02e', {sides: 7, r2: 0.016})
    s.look()
  }
}

// --- Budka ---

const SCIANA = '#f3ead6'
const SZYBA = '#54809f'

/** Budka z kasjerką: okienko otwarte w stronę pasa, reszta w szkle. `way` to kierunek jazdy tych, których obsługuje. */
function budka(s: Shape, w: WyspaMyta, nr: number): void {
  const gleboka = 2 * w.half - 0.07
  const [long, cokol, okno, gora] = [0.5, NA_WYSPIE, 0.29, 0.55]
  const {o} = w
  const half = gleboka / 2
  s.look()
  s.box(0, cokol, o, long + 0.03, 0.03, gleboka + 0.03, '#3b4254')
  s.bevel(0, cokol + 0.03, o, long, okno - cokol - 0.03, gleboka, SCIANA, {r: 0.014})
  for (const side of [0, 2] as const) decal(s, side, 0, cokol + 0.085, o + (side ? -half : half), long - 0.03, 0.035, C.navy)
  for (const side of [1, 3] as const) decal(s, side, side === 1 ? long / 2 : -long / 2, cokol + 0.085, o, gleboka - 0.03, 0.035, C.navy)
  for (const x of [-1, 1])
    for (const z of [-1, 1]) s.box(x * (long / 2 - 0.016), okno, o + z * (half - 0.014), 0.03, gora - okno, 0.028, C.navy)
  // Szkło na czole i z tyłu
  s.look({gloss: 0.9, season: 'czysty'})
  for (const side of [1, 3] as const)
    decal(s, side, side === 1 ? long / 2 - 0.016 : -long / 2 + 0.016, (okno + gora) / 2, o, gleboka - 0.03, gora - okno, SZYBA, 1)
  for (const way of [1, -1] as const) {
    const strona: Side = way > 0 ? 0 : 2
    const lico = o + way * (half - 0.012)
    if (!w.budki.includes(way)) {
      s.look({gloss: 0.9, season: 'czysty'})
      decal(s, strona, 0, (okno + gora) / 2, lico, long - 0.05, gora - okno, SZYBA, 1)
      continue
    }
    // Wnętrze widać przez otwarte okienko: ciepła ściana, kalendarz i ktoś, kto liczy drobne
    const glab = w.budki.length > 1 ? o : o - way * (half - 0.02)
    s.look({season: 'czysty'})
    decal(s, strona, 0, (okno + gora) / 2, glab, long - 0.05, gora - okno, '#f1d9a4', 0.9)
    decal(s, strona, -way * 0.15, 0.45, glab, 0.07, 0.09, '#f7f5ee', 0, 0.009)
    decal(s, strona, -way * 0.15, 0.478, glab, 0.07, 0.025, C.red, 0, 0.011)
    const kto = new Shape()
    const wlosy = ['#c9688c', '#8f86c9', '#e0a92e', '#b5533a'][nr % 4]!
    figure(kto, 0, 0, 0.44, nr % 2 ? '#2f78b7' : '#1f8f5f', {y: 0.075, hair: wlosy})
    s.add(kto, way * 0.07, 0, (glab + lico) / 2 - way * 0.01, way > 0 ? 0 : Math.PI)
    s.look()
    // Parapet z szufladką na drobne i z pelargonią
    s.box(way * 0.05, okno - 0.012, lico + way * 0.02, long * 0.66, 0.016, 0.05, '#c3c9d2')
    s.box(-way * 0.19, okno + 0.004, lico + way * 0.012, 0.055, 0.03, 0.04, '#b5533a', {taper: 1.15})
    s.as({season: 'lisc'}, q => q.ico(-way * 0.19, okno + 0.05, lico + way * 0.012, 0.03, ['#5a9a45', '#4c8a3c'], {jag: 0.2, seed: nr}))
    for (const [dx, dy] of [
      [-0.014, 0.066],
      [0.016, 0.062],
      [0, 0.08]
    ] as const)
      s.box(-way * 0.19 + dx, okno + dy, lico + way * 0.02, 0.014, 0.014, 0.014, '#e8455a')
    // Markiza w paski
    for (let i = 0; i < 5; i++) {
      const x = -0.2 + i * 0.1
      const [a, b] = [x - 0.05, x + 0.05]
      const c = i % 2 ? C.white : C.red
      const [z0, z1] = [lico, lico + way * 0.085]
      const gorny: [Vec, Vec, Vec, Vec] = [
        [a, 0.515, z1],
        [b, 0.515, z1],
        [b, 0.555, z0],
        [a, 0.555, z0]
      ]
      if (way > 0) s.quad(...gorny, c).quad(gorny[3], gorny[2], gorny[1], gorny[0], shade(c, 0.8))
      else s.quad(gorny[1], gorny[0], gorny[3], gorny[2], c).quad(gorny[2], gorny[3], gorny[0], gorny[1], shade(c, 0.8))
    }
  }
  s.look()
  s.bevel(0, gora, o, long + 0.09, 0.045, gleboka + 0.07, C.navy, {r: 0.014, bottom: true})
  // Klimatyzator, który nigdy nie działa
  s.bevel(0.13, gora + 0.045, o, 0.13, 0.06, Math.min(0.12, gleboka - 0.05), '#d3d7dc', {r: 0.01})
  decal(s, 1, 0.195, gora + 0.075, o, 0.07, 0.035, '#8d97a5')
}

/** Kierownik: śpi na dachu budki i jako jedyny ma tu umowę na stałe */
function kierownik(s: Shape, x: number, y: number, z: number): void {
  const futro = '#e0913c'
  s.look({season: 'czysty'})
  s.ico(x, y + 0.032, z, 0.062, [futro, '#d98530'], {squash: 0.62, jag: 0.06, seed: 3, flat: 0.8})
  s.ico(x - 0.062, y + 0.05, z + 0.012, 0.036, [futro, '#e89c48'], {squash: 0.9, seed: 5})
  for (const k of [-1, 1]) s.box(x - 0.066, y + 0.075, z + 0.012 + k * 0.018, 0.012, 0.022, 0.014, futro, {taper: 0.3})
  s.tube(
    [
      [x + 0.055, y + 0.018, z],
      [x + 0.085, y + 0.014, z + 0.03],
      [x + 0.06, y + 0.012, z + 0.06]
    ],
    0.012,
    '#c97724',
    {sides: 4, r2: 0.007}
  )
  s.look()
}

/** Skrzynka szlabanu; samo ramię rusza się osobno */
function skrzynka(s: Shape, x: number, z: number): void {
  s.look({season: 'zwykly'})
  s.box(x, NA_WYSPIE, z, 0.1, 0.015, 0.1, '#3b4254')
  s.bevel(x, NA_WYSPIE + 0.015, z, 0.085, 0.16, 0.085, C.yellow, {r: 0.012})
  for (const side of [0, 1, 2, 3] as const) {
    const [dx, dz] = [side === 1 ? 0.0425 : side === 3 ? -0.0425 : 0, side === 0 ? 0.0425 : side === 2 ? -0.0425 : 0]
    decal(s, side, x + dx, NA_WYSPIE + 0.06, z + dz, 0.085, 0.022, C.black)
  }
  s.look()
}

// --- Dach ---

/** Spód dachu w odległości `x` od środka: brzegi unoszą się jak skrzydła */
const spodDachu = (x: number): number => DACH + SKRZYDLO * Math.max(0, (Math.abs(x) - 0.2) / (OKAP - 0.2))

/** Środkiem biegnie płytka rynna */
const wierzch = (x: number): number => spodDachu(x) + GRUBY - (Math.abs(x) < 0.3 ? 0.02 : 0)
const podDachem = (x: number): number => spodDachu(x) - 0.006

function dach(s: Shape, pl: PlacMyta): void {
  const W = pl.skraj + 0.1
  const os = [-OKAP, -0.2, 0.2, OKAP]
  s.look({season: 'zwykly'})
  for (let i = 1; i < os.length; i++) {
    const [a, b] = [os[i - 1]!, os[i]!]
    s.quad([a, wierzch(a), W], [b, wierzch(b), W], [b, wierzch(b), -W], [a, wierzch(a), -W], '#e9e6dd')
    s.quad([a, spodDachu(a), -W], [b, spodDachu(b), -W], [b, spodDachu(b), W], [a, spodDachu(a), W], '#dcd8cd')
    // Czoła po bokach placu
    s.quad([a, spodDachu(a), W], [b, spodDachu(b), W], [b, wierzch(b), W], [a, wierzch(a), W], C.navy)
    s.quad([b, spodDachu(b), -W], [a, spodDachu(a), -W], [a, wierzch(a), -W], [b, wierzch(b), -W], C.navy)
  }
  // Attyka: granatowa z żółtym pasem, widać ją z drugiego końca prostej
  for (const side of [1, 3] as const) {
    const x = side === 1 ? OKAP : -OKAP
    const [y, h] = [spodDachu(x), GRUBY]
    s.box(x + Math.sign(x) * 0.015, y - 0.015, 0, 0.03, h + 0.04, 2 * W + 0.03, C.navy, {bottom: true})
    s.look({season: 'czysty', neon: 0.35})
    decal(s, side, x + Math.sign(x) * 0.03, y + 0.028, 0, 2 * W + 0.03, 0.035, C.yellow)
    s.look({season: 'zwykly'})
  }
  // Świetliki i rynna
  for (let z = -W + 0.35; z < W - 0.3; z += 0.5)
    for (const x of [-0.5, 0.5]) s.as({gloss: 0.8, glow: 0.5}, q => q.box(x, wierzch(x) - 0.004, z, 0.24, 0.022, 0.26, '#8fb3c9'))
  // Lampy pod dachem, po jednej nad każdym pasem
  s.look({season: 'czysty', neon: 0.75})
  const pod = podDachem
  for (const k of pl.pasy)
    for (const x of [-0.42, 0.42]) {
      const [a, b, c, d] = [x - 0.05, x + 0.05, k.o - 0.2, k.o + 0.2]
      s.quad([a, pod(a), c], [b, pod(b), c], [b, pod(b), d], [a, pod(a), d], '#fff1c8')
    }
  s.look()
}

/** Słupy z rozchylonymi ramionami: na skrajnych wyspach i na co drugiej w środku */
function slupy(s: Shape, pl: PlacMyta): void {
  const ile = pl.wyspy.length
  for (const [i, w] of pl.wyspy.entries()) {
    if (i > 0 && i < ile - 1 && w.half < 0.15 && ile > 4 && i % 2 === 0) continue
    for (const x of [-0.56, 0.56]) {
      const skos = Math.sign(x) * 0.1
      s.look({season: 'zwykly'})
      s.box(x, NA_WYSPIE, w.o, 0.11, 0.05, 0.11, '#3b4254', {taper: 0.85})
      beam(s, [x, NA_WYSPIE + 0.04, w.o], [x, 0.62, w.o], 0.062, 0.062, '#dfe2e6')
      for (const k of [-1, 1]) {
        const gora: Vec = [x + k * 0.13 + skos * 0.3, spodDachu(x + k * 0.13) + 0.01, w.o]
        beam(s, [x, 0.6, w.o], gora, 0.05, 0.045, '#dfe2e6')
      }
      s.box(x, 0.58, w.o, 0.078, 0.05, 0.078, C.yellow)
    }
  }
  s.look()
}

/** Obudowa świateł nad każdym pasem; zielona strzałka i czerwony krzyżyk zapalają się osobno */
function nadPasami(s: Shape, pl: PlacMyta): void {
  for (const way of [-1, 1] as const) {
    const moje = pl.pasy.filter(k => k.way === way)
    const x = -way * (OKAP + 0.03)
    const side: Side = way > 0 ? 3 : 1
    const y = spodDachu(OKAP) - 0.1
    for (const k of moje) {
      s.look({season: 'zwykly'})
      stick(s, [x, y + 0.06, k.o - 0.07], [x, y + 0.1, k.o - 0.07], 0.008, '#3b4254')
      stick(s, [x, y + 0.06, k.o + 0.07], [x, y + 0.1, k.o + 0.07], 0.008, '#3b4254')
      s.bevel(x, y - 0.085, k.o, 0.05, 0.16, 0.22, '#1c2130', {r: 0.012, bottom: true})
    }
    // Skrajny prawy pas jest też dla autobusów i ciężarówek, a one mają go za darmo
    const prawy = way > 0 ? moje.at(-1)! : moje[0]!
    if (moje.length < 2) continue
    const z = prawy.o + way * 0.235
    s.bevel(x, y - 0.07, z, 0.035, 0.13, 0.17, '#2f6fc4', {r: 0.01, bottom: true})
    s.look({season: 'czysty'})
    const lico = x - way * 0.0175
    decal(s, side, lico, y - 0.005, z, 0.115, 0.062, C.white)
    decal(s, side, lico, y + 0.006, z, 0.095, 0.022, '#2f6fc4', 0, 0.008)
    for (const k of [-1, 1]) decal(s, side, lico, y - 0.042, z + k * 0.035, 0.022, 0.018, C.white)
    s.look()
  }
}

// --- Tablica z ceną ---

const TABLICA = {h: 0.6, dol: 1.24} as const

/** Wielka tablica na dachu: cenę widać, zanim jeszcze widać szlaban */
function tablica(s: Shape, pl: PlacMyta, zl: number, darmo: string): void {
  const W = Math.min(2 * pl.skraj - 0.1, 2.7)
  const {h, dol} = TABLICA
  for (const way of [-1, 1] as const) {
    if (!pl.pasy.some(k => k.way === way)) continue
    const x = -way * 0.34
    const side: Side = way > 0 ? 3 : 1
    const lico = x - way * 0.045
    s.look({season: 'zwykly'})
    for (const z of [-W * 0.34, 0, W * 0.34]) {
      beam(s, [x + way * 0.02, DACH + 0.08, z], [x + way * 0.02, dol + 0.05, z], 0.04, 0.04, '#8d97a5')
      beam(s, [x + way * 0.3, DACH + 0.1, z], [x + way * 0.03, dol + h * 0.7, z], 0.028, 0.028, '#8d97a5')
    }
    s.bevel(x, dol, 0, 0.09, h, W, C.navy, {r: 0.02, bottom: true})
    // Żółta rama i daszek, który chroni żarówki przed gołębiami
    s.look({season: 'czysty', neon: 0.3})
    const rama = 0.022
    for (const y of [dol + 0.035, dol + h - 0.035]) decal(s, side, lico, y, 0, W - 0.05, rama, C.yellow)
    for (const z of [-1, 1]) decal(s, side, lico, dol + h / 2, z * (W / 2 - 0.036), rama, h - 0.05, C.yellow)
    s.look({season: 'zwykly'})
    s.box(x - way * 0.03, dol + h, 0, 0.17, 0.02, W + 0.05, '#dfe2e6', {bottom: true})
    s.look({season: 'czysty', neon: 1})
    const napis = zl ? `${zl} ZŁ` : darmo
    write(s, side, lico, dol + h / 2, 0, napis, zl ? 0.4 : 0.34, '#ffd23f', {fit: W - 0.24, bold: 1.5, lift: 0.008})
    s.look()
  }
  // Gołębie i tak tu siedzą
  s.look({season: 'czysty'})
  for (const [x, z] of [
    [-0.34, W * 0.31],
    [0.34, -W * 0.36],
    [0.34, -W * 0.28]
  ] as const) {
    if (!pl.pasy.some(k => k.way === (x < 0 ? 1 : -1))) continue
    const y = dol + h + 0.02
    s.ico(x, y + 0.03, z, 0.032, ['#8f97a5', '#7f8796'], {squash: 0.85, jag: 0.05, seed: 2})
    s.ico(x - 0.02, y + 0.062, z + 0.012, 0.017, '#6f7f8f', {seed: 4})
    s.box(x - 0.04, y + 0.058, z + 0.014, 0.012, 0.007, 0.007, '#e0a92e')
  }
  s.look()
}

const modele = new Map<string, Shape>()

/** Cały plac bez ramion szlabanów. `darmo` to napis przy cenie zero. */
export function modelMyta(pl: PlacMyta, droga: DrogaDoMyta, zl: number, darmo: string): Shape {
  const key = [pl.wide, pl.pasy.map(k => k.way).join(), droga.half.toFixed(3), droga.asfalt, zl].join(' ')
  let s = modele.get(key)
  if (s) return s
  s = new Shape()
  nawierzchnia(s, pl, droga)
  bariery(s, pl, droga)
  let nr = 0
  for (const [i, w] of pl.wyspy.entries()) {
    const obok = new Set(pl.pasy.slice(Math.max(0, i - 1), i + 1).map(k => k.way))
    wyspa(s, w, ([1, -1] as const).filter(way => obok.has(way)))
    if (w.budki.length) {
      budka(s, w, nr)
      if (!nr) kierownik(s, -0.1, 0.595, w.o)
      nr++
    }
  }
  for (const k of pl.pasy) skrzynka(s, SZLABAN * k.way, zawias(pl, k.o, k.way))
  slupy(s, pl)
  dach(s, pl)
  nadPasami(s, pl)
  tablica(s, pl, zl, darmo)
  // Cena zmienia się co kilka minut, a nie co klatkę, więc kilka modeli w pamięci wystarczy
  if (modele.size > 24) modele.delete(modele.keys().next().value!)
  modele.set(key, s)
  return s
}

// --- To, co się rusza ---

/** Oś ramienia stoi na wyspie z okienkiem, czyli z lewej strony kierowcy */
export const zawias = (pl: PlacMyta, o: number, way: 1 | -1): number => o - way * (pl.rozstaw / 2 - 0.065)
export const RAMIE = {dlugie: 0.52, y: NA_WYSPIE + 0.14, gora: 1.4} as const
/** Światła nad pasem: od środka placu w stronę nadjeżdżających i na jakiej wysokości */
export const SWIATLA = {x: OKAP + 0.03 + 0.026, y: spodDachu(OKAP) - 0.105} as const

let arm: Shape | null = null
/** Ramię od osi wzdłuż +X */
export function ramieMyta(): Shape {
  if (arm) return arm
  const s = new Shape().look({season: 'czysty'})
  s.barrel(0, 0, 0, 0.03, 0.1, '#3b4254', {along: 'z', sides: 8, cap: '#8d97a5'})
  const n = 6
  const krok = RAMIE.dlugie / n
  for (let i = 0; i < n; i++)
    s.box(krok * (i + 0.5), -0.018, 0, krok, 0.036 - i * 0.002, 0.022, i % 2 ? C.white : C.red, {bottom: true})
  s.look({season: 'czysty', neon: 0.8})
  s.box(RAMIE.dlugie - 0.02, 0.014, 0, 0.026, 0.02, 0.028, '#ff4a35')
  return (arm = s)
}

/** Zielona strzałka w dół albo czerwony krzyżyk, licem w -X */
export const swiatloMyta = (zielone: boolean): Shape => (zielone ? (strzalka ??= narysuj(true)) : (krzyzyk ??= narysuj(false)))
let strzalka: Shape | null = null
let krzyzyk: Shape | null = null
/** Patrząc z -X w stronę +X, prawo to +Z */
const naSzybie = (a: number, b: number): Vec => [0, b, a]
function narysuj(zielone: boolean): Shape {
  const s = new Shape().look({season: 'czysty', neon: 1})
  const at = naSzybie
  const kreska = (a: [number, number], b: [number, number], w: number, c: string): void => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1])
    const [nx, ny] = [(-(b[1] - a[1]) / l) * w, ((b[0] - a[0]) / l) * w]
    s.quad(at(a[0] - nx, a[1] - ny), at(b[0] - nx, b[1] - ny), at(b[0] + nx, b[1] + ny), at(a[0] + nx, a[1] + ny), c)
  }
  if (zielone) {
    const c = '#3dff8f'
    kreska([0, 0.055], [0, -0.03], 0.011, c)
    kreska([-0.042, -0.006], [0.004, -0.055], 0.011, c)
    kreska([-0.004, -0.055], [0.042, -0.006], 0.011, c)
  } else {
    const c = '#ff3b30'
    kreska([-0.045, 0.045], [0.045, -0.045], 0.011, c)
    kreska([-0.045, -0.045], [0.045, 0.045], 0.011, c)
  }
  return s
}

let reka: Shape | null = null
/** Ręka, którą kasjerka puszcza auto: od barku w górę */
export function rekaMyta(): Shape {
  if (reka) return reka
  const s = new Shape().look({season: 'czysty'})
  beam(s, [0, 0, 0], [0, 0.11, 0], 0.03, 0.03, '#2f78b7', {caps: true})
  s.box(0, 0.11, 0, 0.034, 0.036, 0.034, '#eadfc6', {bottom: true})
  // Chusteczka w kratkę
  s.box(0.03, 0.125, 0, 0.05, 0.035, 0.006, C.white, {bottom: true}).box(0.042, 0.13, 0, 0.018, 0.018, 0.008, C.red, {bottom: true})
  return (reka = s)
}

const ikony = new Map<string, Shape>()
/** Bramki na kawałku trawy, do panelu */
export function obrazMyta(pl: PlacMyta, droga: DrogaDoMyta, zl: number, darmo: string): Shape {
  const key = `${pl.wide} ${zl}`
  let s = ikony.get(key)
  if (s) return s
  s = new Shape()
  s.as({season: 'trawa'}, q => q.box(0, -0.14, 0, pl.long, 0.14, pl.wide + 0.4, '#8fbd4c', {top: '#97c552'}))
  s.add(modelMyta(pl, droga, zl, darmo))
  for (const k of pl.pasy) {
    // Obrazek pokazuje chwilę, na którą wszyscy czekają: pierwszy szlaban już w górze
    const up = k === pl.pasy.at(-1)
    const ramie = new Shape()
    const a = up ? RAMIE.gora : 0
    const gotowe = ramieMyta()
    ramie.add(up ? wGore(gotowe, a) : gotowe)
    s.add(ramie, SZLABAN * k.way, RAMIE.y, zawias(pl, k.o, k.way), k.way > 0 ? -Math.PI / 2 : Math.PI / 2)
    s.add(swiatloMyta(up), -k.way * SWIATLA.x, SWIATLA.y, k.o, k.way > 0 ? 0 : Math.PI)
  }
  ikony.set(key, s)
  return s
}
/** Ramię podniesione o kąt `a` wokół swojej osi */
function wGore(src: Shape, a: number): Shape {
  const s = new Shape()
  const [c, n] = [Math.cos(a), Math.sin(a)]
  const {position: p, normal: m} = src
  for (let i = 0; i < p.length; i += 3) {
    s.position.push(p[i]! * c - p[i + 1]! * n, p[i]! * n + p[i + 1]! * c, p[i + 2]!)
    s.normal.push(m[i]! * c - m[i + 1]! * n, m[i]! * n + m[i + 1]! * c, m[i + 2]!)
  }
  for (const v of src.color) s.color.push(v)
  for (const v of src.fx) s.fx.push(v)
  return s
}
