import type {Szkic} from '../../shared/protocol.ts'
import type {Kadr} from './mapa.ts'

/**
 * Linie na mapach: prawdziwą drogą po torach, ulicach i wodzie, którą podaje serwer (`sim/szkic.ts`). Dwie linie na tym samym torze
 * leżą obok siebie, grot pokazuje kierunek tam, gdzie jeździ się tylko w jedną stronę, a brak drogi to przerywana prosta.
 */

const BARWY = ['#d8432f', '#2463c9', '#1d7a4a', '#8c4fb0', '#c9690a', '#0d8790', '#c23b7a', '#6b4a2f', '#39408f', '#74720f'] as const
/** Kreska w kolorze kursu z listy przystanków pod mapą */
const KURS = '#cf3f2b'
const OBWODKA = 'rgb(255 247 226 / 0.92)'
const NAPIS = "'Sofia Sans Extra Condensed Variable', sans-serif"

export interface LiniaNaMapie {
  numer: string
  barwa: string
  /** O ile miejsc w bok leży od środka toru: 0, 1, -1, 2, -2… */
  bok: number
  trasy: readonly Szkic[]
}

// --- Kolory i miejsca obok siebie ---

/** Tory obok siebie i dwie strony alei mieszczą się w jednym kwadracie */
const KWADRAT = 4
/** Linie, które się tylko przecinają, mają ze dwa wspólne kwadraty i nie muszą się sobie usuwać */
const WSPOLNE = 4
const DALEJ = 1 << 20

function kwadraty(trasy: readonly Szkic[]): Set<number> {
  const out = new Set<number>()
  for (const {xy, brak} of trasy) {
    if (brak) continue
    for (let i = 0; i + 3 < xy.length; i += 2) {
      const [x, y, dx, dy] = [xy[i]!, xy[i + 1]!, xy[i + 2]! - xy[i]!, xy[i + 3]! - xy[i + 1]!]
      const n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 2))
      for (let k = 0; k <= n; k++)
        out.add(Math.floor((x + (dx * k) / n) / KWADRAT) * DALEJ + Math.floor((y + (dy * k) / n) / KWADRAT))
    }
  }
  return out
}

const skrot = (s: string): number => [...s].reduce((h, z) => (h * 31 + z.codePointAt(0)!) % 9973, 7)

/** Każda linia dostaje kolor i miejsce. Ten sam numer ma ten sam kolor, dopóki nie spotka go linia, która wygląda tak samo. */
export function ulozLinie(linie: readonly {numer: string; trasy: readonly Szkic[]}[]): LiniaNaMapie[] {
  const kolej = linie.toSorted((a, b) => a.numer.localeCompare(b.numer, 'pl', {numeric: true}))
  const pola = kolej.map(l => kwadraty(l.trasy))
  const na = new Map<number, number[]>()
  const ile = new Map<string, number>()
  const out: LiniaNaMapie[] = []
  for (const [i, {numer, trasy}] of kolej.entries()) {
    const wspolne = new Map<number, number>()
    for (const p of pola[i]!) {
      const tu = na.get(p)
      for (const j of tu ?? []) wspolne.set(j, (wspolne.get(j) ?? 0) + 1)
      if (tu) tu.push(i)
      else na.set(p, [i])
    }
    const obok = [...wspolne].filter(([, n]) => n >= WSPOLNE).map(([j]) => out[j]!)
    let miejsce = 0
    while (obok.some(o => o.bok === wBok(miejsce))) miejsce++
    const ulubiony = skrot(numer) % BARWY.length
    const koszt = (b: number): number =>
      (obok.some(o => o.barwa === BARWY[b]) ? 1e6 : 0) + (ile.get(BARWY[b]!) ?? 0) * 100 + ((b - ulubiony + BARWY.length) % BARWY.length)
    const barwa = BARWY[BARWY.map((_, b) => b).toSorted((a, b) => koszt(a) - koszt(b))[0]!]!
    ile.set(barwa, (ile.get(barwa) ?? 0) + 1)
    out.push({numer, barwa, bok: wBok(miejsce), trasy})
  }
  return out
}

/** Kolejne miejsca: środek, prawo, lewo, dalej w prawo… */
const wBok = (n: number): number => (n % 2 ? (n + 1) / 2 : -n / 2) || 0

// --- Kreska ---

/** Ostry zakręt odsunięty w bok wystrzeliłby daleko poza drogę */
const ROG = 2.6
/** Kierunek, po którym poznaje się stronę. Na torach i ulicach nikt nie jedzie w poprzek niego, więc strona nigdy nie skacze. */
const [WZOR_X, WZOR_Y] = [Math.cos(Math.PI / 8), Math.sin(Math.PI / 8)]

/** W bok zawsze w tę samą stronę świata, czy jedzie się tam, czy z powrotem: inaczej dwie linie naprzeciwko zamieniłyby się miejscami */
function bokiem(dx: number, dy: number): readonly [number, number] {
  const l = (Math.hypot(dx, dy) || 1) * (dx * WZOR_X + dy * WZOR_Y < 0 ? -1 : 1)
  return [-dy / l, dx / l]
}

/** Łamana w pikselach odsunięta o `bok` pikseli od drogi */
export function odsunieta(xy: readonly number[], k: Kadr, bok: number): number[] {
  const p: number[] = []
  for (let i = 0; i < xy.length; i += 2) {
    const x = (xy[i]! + 0.5 - k.x) * k.skala + k.w / 2
    const y = (xy[i + 1]! + 0.5 - k.y) * k.skala + k.h / 2
    // Z daleka kilka zakrętów mieści się w jednym pikselu
    const ostatni = i === xy.length - 2
    if (p.length && Math.hypot(x - p.at(-2)!, y - p.at(-1)!) < 1.5) {
      if (!ostatni) continue
      if (p.length > 2) p.length -= 2
    }
    p.push(x, y)
  }
  if (!bok || p.length < 4) return p
  const out: number[] = []
  let [ax, ay] = bokiem(p[2]! - p[0]!, p[3]! - p[1]!)
  for (let i = 0; i < p.length; i += 2) {
    const [bx, by] = i + 3 < p.length ? bokiem(p[i + 2]! - p[i]!, p[i + 3]! - p[i + 1]!) : [ax, ay]
    const [vx, vy] = [ax + bx, ay + by]
    // Punkt, w którym przecinają się obie odsunięte proste
    const razy = Math.min(1 / Math.max(1 + ax * bx + ay * by, 0.01), ROG / (Math.hypot(vx, vy) || 1))
    out.push(p[i]! + vx * razy * bok, p[i + 1]! + vy * razy * bok)
    ;[ax, ay] = [bx, by]
  }
  return out
}

/** Z lekko zaokrąglonymi zakrętami, jak na planie miasta */
function sciezka(ctx: CanvasRenderingContext2D, p: readonly number[], r: number): void {
  ctx.moveTo(p[0]!, p[1]!)
  for (let i = 2; i + 3 < p.length; i += 2) {
    const [x, y] = [p[i]!, p[i + 1]!]
    const [ax, ay, bx, by] = [p[i - 2]! - x, p[i - 1]! - y, p[i + 2]! - x, p[i + 3]! - y]
    const [a, b] = [Math.hypot(ax, ay) || 1, Math.hypot(bx, by) || 1]
    const ile = Math.min(r, a / 2, b / 2)
    ctx.lineTo(x + (ax / a) * ile, y + (ay / a) * ile)
    ctx.quadraticCurveTo(x, y, x + (bx / b) * ile, y + (by / b) * ile)
  }
  ctx.lineTo(p.at(-2)!, p.at(-1)!)
}

/** Miejsca co `co` pikseli wzdłuż łamanej, razem z kierunkiem; krótka ma jedno, w połowie */
function coIle(p: readonly number[], co: number, najkrotsza: number): {x: number; y: number; kat: number}[] {
  let razem = 0
  for (let i = 0; i + 3 < p.length; i += 2) razem += Math.hypot(p[i + 2]! - p[i]!, p[i + 3]! - p[i + 1]!)
  if (razem < najkrotsza) return []
  const out: {x: number; y: number; kat: number}[] = []
  let nastepne = (razem / 2) % co
  let za = 0
  for (let i = 0; i + 3 < p.length; i += 2) {
    const [dx, dy] = [p[i + 2]! - p[i]!, p[i + 3]! - p[i + 1]!]
    const l = Math.hypot(dx, dy)
    if (!l) continue
    for (; nastepne <= za + l; nastepne += co) {
      const t = (nastepne - za) / l
      out.push({x: p[i]! + dx * t, y: p[i + 1]! + dy * t, kat: Math.atan2(dy, dx)})
    }
    za += l
  }
  return out
}

function widac(p: readonly number[], k: Kadr): boolean {
  let [x0, x1, y0, y1] = [Infinity, -Infinity, Infinity, -Infinity]
  for (let i = 0; i < p.length; i += 2) {
    x0 = Math.min(x0, p[i]!)
    x1 = Math.max(x1, p[i]!)
    y0 = Math.min(y0, p[i + 1]!)
    y1 = Math.max(y1, p[i + 1]!)
  }
  return x1 > -20 && y1 > -20 && x0 < k.w + 20 && y0 < k.h + 20
}

/** Jedna linia: jasna obwódka, kolor i groty tam, gdzie nie wraca się tą samą drogą */
function jedna(ctx: CanvasRenderingContext2D, k: Kadr, trasy: readonly Szkic[], barwa: string, gruba: number, bok: number): number[][] {
  const drogi: number[][] = []
  const proste: number[][] = []
  const groty: number[][] = []
  for (const t of trasy) {
    const p = odsunieta(t.xy, k, t.brak ? 0 : bok)
    if (p.length < 4 || !widac(p, k)) continue
    ;(t.brak ? proste : drogi).push(p)
    if (!t.brak && !t.wraca) groty.push(p)
  }
  const promien = Math.min(12, Math.max(3, k.skala * 1.2))
  const kresl = (ktore: readonly number[][], kolor: string, w: number, kreska: readonly number[]): void => {
    if (!ktore.length) return
    ctx.beginPath()
    for (const p of ktore) sciezka(ctx, p, promien)
    ctx.setLineDash(kreska as number[])
    ctx.strokeStyle = kolor
    ctx.lineWidth = w
    ctx.stroke()
  }
  const przerwa = [gruba * 1.6, gruba * 2.6]
  kresl(proste, OBWODKA, gruba + 3, przerwa)
  kresl(proste, barwa, gruba, przerwa)
  kresl(drogi, OBWODKA, gruba + 3, [])
  kresl(drogi, barwa, gruba, [])
  ctx.setLineDash([])
  const s = gruba * 1.05 + 1.6
  for (const p of groty)
    for (const {x, y, kat} of coIle(p, 110, 34)) {
      if (x < -9 || y < -9 || x > k.w + 9 || y > k.h + 9) continue
      const [c, d] = [Math.cos(kat), Math.sin(kat)]
      ctx.beginPath()
      for (const [a, b] of [
        [s * 1.25, 0],
        [-s, -s],
        [-s * 0.45, 0],
        [-s, s]
      ] as const)
        ctx.lineTo(x + a * c - b * d, y + a * d + b * c)
      ctx.closePath()
      ctx.strokeStyle = OBWODKA
      ctx.lineWidth = 2.6
      ctx.stroke()
      ctx.fillStyle = barwa
      ctx.fill()
    }
  return drogi
}

/** Kurs na swojej mapie, jeden i gruby */
export function rysujKurs(ctx: CanvasRenderingContext2D, k: Kadr, trasy: readonly Szkic[]): void {
  ctx.save()
  ctx.lineCap = ctx.lineJoin = 'round'
  jedna(ctx, k, trasy, KURS, 4.5, 0)
  ctx.restore()
}

/** Wszystkie moje linie na dużej mapie, każda z numerem */
export function rysujLinie(ctx: CanvasRenderingContext2D, k: Kadr, linie: readonly LiniaNaMapie[]): void {
  if (!linie.length) return
  ctx.save()
  ctx.lineCap = ctx.lineJoin = 'round'
  const gruba = Math.min(4, 2.2 + k.skala * 0.35)
  const rysowane = linie.map(l => ({l, drogi: jedna(ctx, k, l.trasy, l.barwa, gruba, l.bok * (gruba + 2))}))
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = `800 16px ${NAPIS}`
  const zajete: [number, number][] = []
  for (const {l, drogi} of rysowane) {
    if (!l.numer) continue
    const pol = Math.max(10, ctx.measureText(l.numer).width / 2 + 5)
    for (const p of drogi)
      for (const {x, y} of coIle(p, 380, 46)) {
        if (x < -pol || y < -9 || x > k.w + pol || y > k.h + 9) continue
        // Numer na numerze nie mówi nic, a na wspólnym torze drugi i tak pokaże się kawałek dalej
        const wolne = [0, 30, -30].map(w => x + w).find(nx => !zajete.some(([zx, zy]) => Math.abs(zx - nx) < 30 && Math.abs(zy - y) < 19))
        if (wolne === undefined) continue
        zajete.push([wolne, y])
        ctx.beginPath()
        ctx.roundRect(wolne - pol, y - 9, pol * 2, 18, 5)
        ctx.fillStyle = l.barwa
        ctx.fill()
        ctx.strokeStyle = '#fff7e2'
        ctx.lineWidth = 2
        ctx.stroke()
        ctx.fillStyle = '#fff'
        ctx.fillText(l.numer, wolne, y + 1)
      }
  }
  ctx.restore()
}
