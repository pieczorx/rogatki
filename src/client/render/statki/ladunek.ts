import {Shape, shade, type Vec} from '../kit.ts'

// Kontenery: na statkach, na terminalu i w poprzek kanału

export const KONTENERY = ['#c4392c', '#2f78b7', '#e07a2a', '#2f8a5c', '#d8d2c4', '#5a6a80', '#8a3f5a', '#e0a92e'] as const

/**
 * Blok kontenerów długości `l` (oś X) i szerokości w `heights.length` rzędach.
 * Rysuje tylko ściany, które widać, więc cały statek mieści się w budżecie.
 */
export function stos(
  s: Shape,
  x: number,
  y: number,
  z: number,
  l: number,
  w: number,
  h: number,
  heights: readonly number[],
  seed = 0,
  colors: readonly string[] = KONTENERY,
  far = false
): void {
  if (far && heights.length > 3) {
    // Z daleka blok to trzy kolumny po dwa kolory
    const third = heights.length / 3
    const low = [0, 1, 2].map(i => Math.max(...heights.slice(Math.floor(i * third), Math.ceil((i + 1) * third))))
    stos(s, x, y, z, l, w * third, h, low, seed, colors, true)
    return
  }
  const n = heights.length
  const [x0, x1] = [x - l / 2, x + l / 2]
  const pick = (c: number, t: number): string => colors[(c * 5 + t * 3 + seed * 7 + ((c * t + seed) % 3)) % colors.length]!
  for (let c = 0; c < n; c++) {
    const [z0, z1] = [z + (c - n / 2) * w + 0.006, z + (c + 1 - n / 2) * w - 0.006]
    const tiers = heights[c]!
    if (!tiers) continue
    const top = y + tiers * h
    s.quad([x0, top, z1], [x1, top, z1], [x1, top, z0], [x0, top, z0], shade(pick(c, tiers - 1), 1.08))
    const step = far ? 3 : 1
    for (let t = 0; t < tiers; t += step) {
      const [a, b] = [y + t * h + 0.004, y + Math.min(tiers, t + step) * h - 0.004]
      const color = pick(c, Math.min(tiers - 1, t + step - 1))
      s.quad([x1, a, z1], [x1, a, z0], [x1, b, z0], [x1, b, z1], shade(color, 0.95)).quad(
        [x0, a, z0],
        [x0, a, z1],
        [x0, b, z1],
        [x0, b, z0],
        shade(color, 0.88)
      )
      if (t + step > (heights[c + 1] ?? 0)) s.quad([x0, a, z1], [x1, a, z1], [x1, b, z1], [x0, b, z1], color)
      if (t + step > (heights[c - 1] ?? 0)) s.quad([x1, a, z0], [x0, a, z0], [x0, b, z0], [x1, b, z0], shade(color, 0.9))
    }
  }
}

/** Jeden kontener z żebrami i drzwiami, do oglądania z bliska */
export function kontener(s: Shape, x: number, y: number, z: number, l: number, color: string, turn = 0, w = l * 0.42, h = l * 0.42): Shape {
  const one = new Shape().look({season: 'czysty', gloss: 0.3})
  one.box(0, 0, 0, l, h, w, color, {bottom: true})
  const n = Math.max(3, Math.round(l / 0.09))
  for (let i = 0; i < n; i++) one.box(-l / 2 + ((i + 0.5) * l) / n, h * 0.1, 0, (l / n) * 0.4, h * 0.8, w + 0.012, shade(color, 0.88))
  for (const m of [-0.25, 0.25]) one.box(l / 2 + 0.004, h * 0.08, m * w, 0.008, h * 0.84, 0.012, '#c8d0d8')
  one.box(l / 2 + 0.002, h * 0.05, 0, 0.006, h * 0.9, 0.006, shade(color, 0.6))
  return s.add(one, x, y, z, turn)
}

/** Kupka sypkiego towaru: węgiel, piasek, żwir */
export function kopiec(s: Shape, x: number, y: number, l: number, w: number, h: number, color: string, z = 0): void {
  const n = 5
  const line = (m: number): Vec[] => Array.from({length: n + 1}, (_, i): Vec => [x - l / 2 + (l * i) / n, y, z + (w / 2) * m])
  const top: Vec[] = Array.from({length: n + 1}, (_, i): Vec => [
    x - (l / 2) * 0.86 + (l * 0.86 * i) / n,
    y + h * (0.7 + ((i * 7) % 4) * 0.12) * (i === 0 || i === n ? 0.6 : 1),
    z + (((i * 5) % 3) - 1) * w * 0.07
  ])
  const [r, q] = [line(1), line(-1)]
  for (let i = 0; i < n; i++) {
    const c = shade(color, 0.92 + (i % 3) * 0.08)
    s.quad(r[i]!, r[i + 1]!, top[i + 1]!, top[i]!, c).quad(q[i + 1]!, q[i]!, top[i]!, top[i + 1]!, shade(c, 0.85))
  }
  s.tri(q[0]!, r[0]!, top[0]!, shade(color, 0.9)).tri(r[n]!, q[n]!, top[n]!, shade(color, 1.05))
}
