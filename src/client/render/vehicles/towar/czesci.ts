import {ShapeUtils, Vector2} from 'three'
import {shade, type Vec} from '../../kit.ts'
import {Bryla} from '../bryla.ts'
import {chassis, FLOOR} from '../freight.ts'
import {paintLook, type Part} from '../livery.ts'
import {beam, blacha, both, circle, drum, fan, type Frame, frame, place} from '../parts.ts'

// Klocki, z których składa się wagony pod jeden towar. Każdy z nich powtarza się w kilku wagonach, więc to, co jest tylko
// w jednym, zostaje w pliku jego towaru.

/** Podwozie z pokładem na wysokości FLOOR + 0.015: od tego zaczyna się prawie każdy wagon. `l` to połowa długości pokładu. */
export function podwozie(p: Part, rama: string, poklad = shade(rama, 1.25)): {s: Bryla; l: number; y: number} {
  const s = new Bryla()
  paintLook(s)
  chassis(s, p, rama)
  const l = p.h - 0.065
  s.box(0, FLOOR - 0.03, 0, 2 * l, 0.045, 0.47, rama, {top: poklad, bottom: true})
  return {s, l, y: FLOOR + 0.015}
}

/** Przekrój naczynia: promień wzdłuż wagonu, promień w poprzek, wysokość */
export type Pierscien = readonly [x: number, z: number, y: number]

interface Obwod {
  /** Gdzie stoi środek */
  x?: number
  z?: number
  /** Ile boków ma owal; przy `kanty` nie działa */
  n?: number
  /** Prostokąt zamiast owalu */
  kanty?: boolean
  /** Obrót owalu, żeby bok albo róg wypadł z przodu */
  obrot?: number
}
const obwod = ({x = 0, z = 0, n = 14, kanty, obrot = 0}: Obwod, [rx, rz, y]: Pierscien): Vec[] =>
  kanty
    ? [
        [x + rx, y, z + rz],
        [x + rx, y, z - rz],
        [x - rx, y, z - rz],
        [x - rx, y, z + rz]
      ]
    : Array.from({length: n}, (_, i) => {
        const a = (i / n) * Math.PI * 2 + obrot
        return [x + Math.cos(a) * rx, y, z - Math.sin(a) * rz]
      })

/** Owalna bryła z pierścieni od dołu do góry: bochenek, czajnik, dynia. Promień 0 zamyka ją w szpic. */
export function owal(s: Bryla, pierscienie: readonly Pierscien[], barwy: string | readonly string[], o: Obwod = {}): void {
  const rzedy = pierscienie.map(r => obwod(o, r))
  for (let k = 0; k < rzedy.length - 1; k++) {
    const c = typeof barwy === 'string' ? barwy : barwy[Math.min(k, barwy.length - 1)]!
    const [a, b] = [rzedy[k]!, rzedy[k + 1]!]
    for (let i = 0; i < a.length; i++) {
      const j = (i + 1) % a.length
      s.tri(a[i]!, a[j]!, b[j]!, c).tri(a[i]!, b[j]!, b[i]!, c)
    }
  }
}

/**
 * Otwarte naczynie z grubą ścianką, brzegiem i dnem w środku: wiadro, garnek, wanna, skrzynia. Towar leży w nim od wysokości
 * pierwszego pierścienia do ostatniego.
 */
export function naczynie(
  s: Bryla,
  pierscienie: readonly Pierscien[],
  barwy: string | readonly string[],
  o: Obwod & {srodek?: string; brzeg?: string; dno?: string; gruba?: number} = {}
): void {
  const g = o.gruba ?? 0.018
  const pierwsza = typeof barwy === 'string' ? barwy : barwy[0]!
  const srodek = o.srodek ?? shade(pierwsza, 0.5)
  owal(s, pierscienie, barwy, o)
  const wewn = pierscienie.map(([x, z, y], k) => obwod(o, [x - g, z - g, k ? y : y + 0.01]))
  for (let k = 0; k < wewn.length - 1; k++) {
    const [a, b] = [wewn[k]!, wewn[k + 1]!]
    for (let i = 0; i < a.length; i++) {
      const j = (i + 1) % a.length
      s.quad(a[j]!, a[i]!, b[i]!, b[j]!, srodek)
    }
  }
  fan(s, wewn[0]!, o.dno ?? shade(srodek, 0.75))
  const gora = obwod(o, pierscienie.at(-1)!)
  const w = wewn.at(-1)!
  for (let i = 0; i < gora.length; i++) {
    const j = (i + 1) % gora.length
    s.quad(gora[i]!, gora[j]!, w[j]!, w[i]!, o.brzeg ?? shade(pierwsza, 1.35))
  }
}

/** Obręcz dookoła naczynia na wysokości `y`: o tyle wystaje i tyle jest wysoka */
export function obrecz(s: Bryla, [x, z, y]: Pierscien, wysoka: number, wystaje: number, kolor: string, o: Obwod = {}): void {
  owal(
    s,
    [
      [x, z, y],
      [x + wystaje, z + wystaje, y + wysoka * 0.25],
      [x + wystaje, z + wystaje, y + wysoka * 0.75],
      [x, z, y + wysoka]
    ],
    [shade(kolor, 0.8), kolor, shade(kolor, 1.25)],
    o
  )
}

/** Sylwetka widziana z boku, gruba na całą szerokość ±z; punkty [x, y] przeciwnie do zegara. Zwierzęta, bochenki, domki. */
export const sylwetka = (
  s: Bryla,
  punkty: readonly (readonly [number, number])[],
  z: number,
  kolor: string,
  brzeg = shade(kolor, 1.15)
): void => blacha(s, punkty, z, z, kolor, brzeg)

/** Łuk z rury od `a` do `b`, wygięty w górę o `wys`: pałąk wiadra, ucho kosza */
export function palak(s: Bryla, a: Vec, b: Vec, wys: number, r: number, kolor: string, o: {n?: number; sides?: number} = {}): void {
  const n = o.n ?? 9
  s.tube(
    Array.from({length: n + 1}, (_, i): Vec => {
      const t = i / n
      // Pół elipsy: końce schodzą pionowo, jak w prawdziwym pałąku
      const k = (1 - Math.cos(Math.PI * t)) / 2
      return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k + wys * Math.sin(Math.PI * t), a[2] + (b[2] - a[2]) * k]
    }),
    r,
    kolor,
    {sides: o.sides ?? 5}
  )
}

/** Koło zębate na powierzchni `f`; `r` to promień bez zębów */
export function zebatka(
  s: Bryla,
  f: Frame,
  r: number,
  zeby: number,
  gruba: number,
  kolor: string,
  o: {zab?: number; piasta?: string; obrot?: number} = {}
): void {
  const zab = o.zab ?? r * 0.18
  const jasny = shade(kolor, 1.2)
  drum(s, f, r, gruba, Math.max(10, zeby), shade(kolor, 0.8), kolor)
  for (let i = 0; i < zeby; i++) {
    const a = (i / zeby) * Math.PI * 2 + (o.obrot ?? 0)
    const w = ((Math.PI * r) / zeby) * 0.52
    const p = (q: number, k: number, up: number): Vec => place(f, Math.cos(a) * q - Math.sin(a) * k, Math.sin(a) * q + Math.cos(a) * k, up)
    const [in0, in1, out1, out0] = [
      [r * 0.96, -w],
      [r * 0.96, w],
      [r + zab, w * 0.7],
      [r + zab, -w * 0.7]
    ] as const
    s.quad(p(...in0, gruba), p(...out0, gruba), p(...out1, gruba), p(...in1, gruba), jasny)
    s.quad(p(...out0, 0), p(...out1, 0), p(...out1, gruba), p(...out0, gruba), kolor)
    s.quad(p(...in0, 0), p(...out0, 0), p(...out0, gruba), p(...in0, gruba), shade(kolor, 0.85))
    s.quad(p(...out1, 0), p(...in1, 0), p(...in1, gruba), p(...out1, gruba), shade(kolor, 0.85))
  }
  drum(s, {...f, o: place(f, 0, 0, gruba)}, r * 0.3, gruba * 0.5, 8, shade(kolor, 0.7), o.piasta ?? jasny)
}

/** Oko na powierzchni: białko, źrenica i błysk; `patrzy` przesuwa źrenicę */
export function oko(s: Bryla, f: Frame, r: number, patrzy: readonly [number, number] = [0, 0]): void {
  s.as({gloss: 0.9}, () => {
    drum(s, f, r, r * 0.35, 9, '#d9dde2', '#ffffff')
    const g = {...f, o: place(f, patrzy[0] * r * 0.4, patrzy[1] * r * 0.4, r * 0.36)}
    drum(s, g, r * 0.5, r * 0.06, 8, '#16181d')
    drum(s, {...g, o: place(g, r * 0.16, r * 0.2, r * 0.07)}, r * 0.16, r * 0.02, 5, '#ffffff')
  })
}

/** Deski w rzędzie na obu burtach, od `x0` do `x1`: każda w trochę innym odcieniu, więc ściana żyje */
export function odeskowanie(s: Bryla, x0: number, x1: number, y0: number, y1: number, z: number, ile: number, kolor: string): void {
  const w = (x1 - x0) / ile
  both(side => {
    for (let i = 0; i < ile; i++) {
      const c = shade(kolor, 0.9 + ((i * 7) % 5) * 0.06)
      s.box(x0 + w * (i + 0.5), y0, side * z, w * 0.92, y1 - y0, 0.022, c, {top: shade(c, 1.2), bottom: true})
    }
  })
}

/** Nity albo guziki wzdłuż odcinka na powierzchni */
export function nity(
  s: Bryla,
  f: Frame,
  a: readonly [number, number],
  b: readonly [number, number],
  ile: number,
  r: number,
  kolor: string
): void {
  for (let i = 0; i < ile; i++) {
    const t = ile < 2 ? 0.5 : i / (ile - 1)
    drum(s, {...f, o: place(f, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)}, r, r * 0.7, 5, shade(kolor, 0.75), shade(kolor, 1.2))
  }
}

/** Zwisająca lina, łańcuch albo sznur z `a` do `b`; w połowie jest niżej o `zwis` */
export function lina(s: Bryla, a: Vec, b: Vec, zwis: number, t: number, kolor: string, n = 6): void {
  const at = (i: number): Vec => {
    const k = i / n
    return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - zwis * 4 * k * (1 - k), a[2] + (b[2] - a[2]) * k]
  }
  for (let i = 0; i < n; i++) beam(s, at(i), at(i + 1), t, kolor, 4)
}

/** Koło o osi w poprzek wagonu, z denkami po obu stronach: krążek wieży, ostrze, tarcza zegara */
export function tarcza(s: Bryla, x: number, y: number, z: number, r: number, gruba: number, n: number, kolor: string, denko = kolor): void {
  both(side => {
    const f = frame([x, y, z], [0, 0, side])
    drum(s, f, r, gruba / 2, n, kolor, denko)
  })
}

/** Płaski kształt widoczny z obu stron: liść, żagiel, chorągiewka */
export function listek(s: Bryla, punkty: readonly Vec[], kolor: string, spod = shade(kolor, 0.85)): void {
  fan(s, punkty, kolor)
  fan(s, [...punkty].reverse(), spod)
}

/** Gwiazdka, kwiatek albo płatki: `n` ramion na powierzchni */
export function gwiazdka(
  s: Bryla,
  f: Frame,
  r: number,
  n: number,
  kolor: string,
  o: {wglebienie?: number; lift?: number; obrot?: number} = {}
): void {
  const q = r * (o.wglebienie ?? 0.45)
  const at = (i: number): Vec => {
    const [a, b] = circle(i % 2 ? q : r, 2 * n, 0, 0, o.obrot ?? Math.PI / 2)[i % (2 * n)]!
    return place(f, a, b, o.lift ?? 0.002)
  }
  const srodek = place(f, 0, 0, o.lift ?? 0.002)
  for (let i = 0; i < 2 * n; i++) s.tri(srodek, at(i), at(i + 1), kolor)
}

// --- Kształty ---

export type Punkt = readonly [number, number]

/** Płyta dowolnego kształtu, także wklęsłego: leży na powierzchni `f` i wystaje z niej o `gruba`. Kolejność punktów nie ma znaczenia. */
export function plyta(
  s: Bryla,
  f: Frame,
  ksztalt: readonly Punkt[],
  gruba: number,
  kolor: string,
  o: {brzeg?: string; tyl?: string | null; od?: number} = {}
): void {
  const pole = ksztalt.reduce((a, [x, y], i) => {
    const [u, v] = ksztalt[(i + 1) % ksztalt.length]!
    return a + x * v - u * y
  }, 0)
  const punkty = pole < 0 ? ksztalt.toReversed() : ksztalt
  const od = o.od ?? 0
  const at = (i: number, up: number): Vec => place(f, punkty[i]![0], punkty[i]![1], up)
  for (const [a, b, c] of ShapeUtils.triangulateShape(
    punkty.map(([x, y]) => new Vector2(x, y)),
    []
  )) {
    s.tri(at(a!, od + gruba), at(b!, od + gruba), at(c!, od + gruba), kolor)
    if (o.tyl !== null) s.tri(at(c!, od), at(b!, od), at(a!, od), o.tyl ?? kolor)
  }
  for (let i = 0; i < punkty.length; i++) {
    const j = (i + 1) % punkty.length
    s.quad(at(i, od), at(j, od), at(j, od + gruba), at(i, od + gruba), o.brzeg ?? shade(kolor, 1.15))
  }
}

/** Deska od `a` do `b`, szeroka na `szer` w poziomie i gruba na `grub`; `gora` mówi, gdzie ma wierzch */
export function belka(
  s: Bryla,
  a: Vec,
  b: Vec,
  szer: number,
  grub: number,
  kolor: string,
  o: {gora?: Vec; wierzch?: string; konce?: string} = {}
): void {
  const d: Vec = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
  const f = frame(a, d, o.gora ?? (Math.abs(d[1]) > 0.95 * Math.hypot(...d) ? [1, 0, 0] : [0, 1, 0]))
  const l = Math.hypot(...d)
  const [w, h] = [szer / 2, grub / 2]
  const p = (x: number, y: number, up: number): Vec => place(f, x, y, up)
  s.quad(p(w, h, 0), p(-w, h, 0), p(-w, h, l), p(w, h, l), o.wierzch ?? shade(kolor, 1.18))
  s.quad(p(-w, -h, 0), p(w, -h, 0), p(w, -h, l), p(-w, -h, l), shade(kolor, 0.85))
  s.quad(p(w, -h, 0), p(w, h, 0), p(w, h, l), p(w, -h, l), kolor)
  s.quad(p(-w, h, 0), p(-w, -h, 0), p(-w, -h, l), p(-w, h, l), kolor)
  s.quad(p(-w, -h, l), p(w, -h, l), p(w, h, l), p(-w, h, l), o.konce ?? kolor)
  s.quad(p(w, -h, 0), p(-w, -h, 0), p(-w, h, 0), p(w, h, 0), o.konce ?? kolor)
}

/** Przekrój tułowia: gdzie wzdłuż wagonu, wysokość środka, promień w pionie i w poprzek */
export type Przekroj = readonly [x: number, y: number, ry: number, rz: number]

/** Tułów z owalnych przekrojów wzdłuż wagonu. `plask` ucina go na tej wysokości, żeby towar miał na czym leżeć. */
export function tulow(
  s: Bryla,
  przekroje: readonly Przekroj[],
  kolor: (k: number, i: number) => string,
  o: {n?: number; z?: number; plask?: number} = {}
): void {
  const n = o.n ?? 12
  const at = (k: number, i: number): Vec => {
    const [x, y, ry, rz] = przekroje[k]!
    const a = ((i + 0.5) / n) * Math.PI * 2
    return [x, Math.min(o.plask ?? 9, y + Math.sin(a) * ry), (o.z ?? 0) + Math.cos(a) * rz]
  }
  for (let k = 0; k < przekroje.length - 1; k++)
    for (let i = 0; i < n; i++) s.quad(at(k, i), at(k + 1, i), at(k + 1, i + 1), at(k, i + 1), kolor(k, i))
}

/** Układ na pochyłej burcie od (y0, z0) do (y1, z1): `a` biegnie wzdłuż wagonu, `b` w górę burty od jej środka */
export const pochyla = (x: number, [y0, z0]: Punkt, [y1, z1]: Punkt, side: number): Frame =>
  frame([x, (y0 + y1) / 2, (side * (z0 + z1)) / 2], [0, z0 - z1, side * (y1 - y0)])

/** Łamana o grubości `t` jako zamknięty kształt: płoza, sierp, rączka */
export function wstega(punkty: readonly Punkt[], t: number, t2 = t): Punkt[] {
  const bok = (e: number): Punkt[] =>
    punkty.map(([x, y], i) => {
      const [ax, ay] = punkty[Math.max(0, i - 1)]!
      const [bx, by] = punkty[Math.min(punkty.length - 1, i + 1)]!
      const l = Math.hypot(bx - ax, by - ay) || 1
      const g = (e * (t + ((t2 - t) * i) / (punkty.length - 1))) / 2
      return [x - ((by - ay) / l) * g, y + ((bx - ax) / l) * g]
    })
  return [...bok(-1), ...bok(1).reverse()]
}

/** To samo miejsce widziane od tyłu */
export const odwrotnie = (f: Frame): Frame => ({...f, r: [-f.r[0], -f.r[1], -f.r[2]], n: [-f.n[0], -f.n[1], -f.n[2]]})

/** Rura o zmiennej grubości przez kolejne punkty: róg, szyja, ogon. Przekrój to `[wszerz, w pionie]`, a barwa zmienia się co odcinek. */
export function waz(
  s: Bryla,
  punkty: readonly (readonly [at: Vec, wszerz: number, wPionie: number])[],
  barwy: readonly string[],
  sides = 6,
  obrot = 0
): void {
  const n = punkty.length
  const rings = punkty.map(([p, a, b], k) => {
    const [q, r] = [punkty[Math.max(0, k - 1)]![0], punkty[Math.min(n - 1, k + 1)]![0]]
    const l = Math.hypot(r[0] - q[0], r[1] - q[1], r[2] - q[2]) || 1
    const d = [(r[0] - q[0]) / l, (r[1] - q[1]) / l, (r[2] - q[2]) / l] as const
    const m = Math.hypot(d[0], d[1]) || 1
    // Oś „wszerz” to Z odchylone tak, żeby było prostopadłe do rury
    const u: Vec = [(-d[2] * d[0]) / m, (-d[2] * d[1]) / m, m]
    const v: Vec = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]]
    return Array.from({length: sides}, (_, i): Vec => {
      const t = (i / sides) * Math.PI * 2 + obrot
      const [c, e] = [Math.cos(t) * a, Math.sin(t) * b]
      return [p[0] + u[0] * c + v[0] * e, p[1] + u[1] * c + v[1] * e, p[2] + u[2] * c + v[2] * e]
    })
  })
  for (let k = 0; k < n - 1; k++) {
    const barwa = barwy[k % barwy.length]!
    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides
      s.tri(rings[k]![i]!, rings[k]![j]!, rings[k + 1]![j]!, barwa).tri(rings[k]![i]!, rings[k + 1]![j]!, rings[k + 1]![i]!, barwa)
    }
  }
  fan(s, [...rings[0]!].reverse(), barwy[0]!)
  fan(s, rings[n - 1]!, barwy[(n - 2) % barwy.length]!)
}

/** Płyta w poprzek wagonu o kształcie [z, y]; punkty przeciwnie do zegara dla patrzącego od przodu, wypukłe */
export function przegroda(
  s: Bryla,
  x: number,
  gruba: number,
  punkty: readonly (readonly [number, number])[],
  kolor: string,
  brzeg: string
): void {
  const at = (i: number, e: number): Vec => [x + (e * gruba) / 2, punkty[i]![1], punkty[i]![0]]
  const n = punkty.length
  fan(
    s,
    punkty.map((_, i) => at(i, 1)),
    kolor
  )
  fan(
    s,
    punkty.map((_, i) => at(n - 1 - i, -1)),
    kolor
  )
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n
    s.quad(at(i, -1), at(j, -1), at(j, 1), at(i, 1), brzeg)
  }
}

/** Żebro bryły leżącej wzdłuż wagonu: gdzie stoi, promień w górę i w poprzek, wysokość środka */
export type Zebro = readonly [x: number, wgore: number, wpoprzek: number, y: number]

/**
 * Owalna bryła leżąca wzdłuż wagonu, z żeber od tyłu do przodu: tułów zwierzaka, kapelusz grzyba, słój. `od` i `do` (z `n` części
 * obwodu, licząc od prawej burty w górę) zostawiają otwór, a `wnetrze` rysuje ją od środka.
 */
export function cialo(
  s: Bryla,
  zebra: readonly Zebro[],
  barwy: string | readonly string[] | ((k: number, i: number) => string),
  o: {z?: number; n?: number; od?: number; do?: number; wnetrze?: boolean} = {}
): void {
  const n = o.n ?? 12
  const at = (k: number, i: number): Vec => {
    const [x, wgore, wpoprzek, y] = zebra[k]!
    const a = (i / n) * Math.PI * 2
    return [x, y + Math.sin(a) * wgore, (o.z ?? 0) + Math.cos(a) * wpoprzek]
  }
  for (let k = 0; k < zebra.length - 1; k++)
    for (let i = o.od ?? 0; i < (o.do ?? n); i++) {
      const c = typeof barwy === 'string' ? barwy : typeof barwy === 'function' ? barwy(k, i) : barwy[Math.min(k, barwy.length - 1)]!
      const [a, b, d, e] = [at(k, i), at(k + 1, i), at(k + 1, i + 1), at(k, i + 1)]
      if (o.wnetrze) s.tri(b, a, e, c).tri(b, e, d, c)
      else s.tri(a, b, d, c).tri(a, d, e, c)
    }
}
