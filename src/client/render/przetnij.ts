import {Shape} from './kit.ts'

/**
 * Kawałek bryły między dwiema pionowymi płaszczyznami. `along` mówi, jak daleko leży punkt, i musi rosnąć liniowo,
 * bo ścianki tnie się dokładnie na płaszczyźnie, a nie po całych trójkątach.
 */
export function slice(s: Shape, along: (x: number, z: number) => number, from: number, to: number): Shape {
  const out = new Shape()
  const {position: p, normal: n, color: c, fx} = s
  for (let i = 0; i < p.length; i += 9) {
    let face = [0, 3, 6].map(k => [p[i + k]!, p[i + k + 1]!, p[i + k + 2]!] as const)
    for (const inside of [(q: readonly number[]) => along(q[0]!, q[2]!) - from, (q: readonly number[]) => to - along(q[0]!, q[2]!)])
      face = face.flatMap((a, j) => {
        const b = face[(j + 1) % face.length]!
        const [u, v] = [inside(a), inside(b)]
        const kept = u >= 0 ? [a] : []
        if (u >= 0 === v >= 0) return kept
        const t = u / (u - v)
        return [...kept, [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t] as const]
      })
    for (let j = 2; j < face.length; j++)
      for (const q of [face[0]!, face[j - 1]!, face[j]!]) {
        out.position.push(...q)
        out.normal.push(n[i]!, n[i + 1]!, n[i + 2]!)
        out.color.push(c[i]!, c[i + 1]!, c[i + 2]!)
        const f = (i / 3) * 4
        out.fx.push(fx[f]!, fx[f + 1]!, fx[f + 2]!, fx[f + 3]!)
      }
  }
  return out
}

export type Punkt = readonly [number, number, number]

/** Część wielokąta po jednej stronie prostej przez `a` i `b`: `znak` 1 zostawia lewą, -1 prawą */
function polowa(list: readonly Punkt[], a: readonly [number, number], b: readonly [number, number], znak: 1 | -1): Punkt[] {
  const strona = (q: Punkt): number => znak * ((b[0] - a[0]) * (q[2] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]))
  return list.flatMap((p, i) => {
    const q = list[(i + 1) % list.length]!
    const [u, v] = [strona(p), strona(q)]
    const kept = u >= 0 ? [p] : []
    if (u >= 0 === v >= 0) return kept
    const t = u / (u - v)
    return [...kept, [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t] as const]
  })
}

/** Wycięty kawałek ścianki: normalna, kolor i cechy powierzchni takie jak w bryle */
export interface Wyciete {
  f: readonly Punkt[]
  wyglad: readonly number[]
}

/**
 * Wycina z bryły dziurę na wylot, widzianą z góry jako wypukły wielokąt w punktach świata [x, z]. Rusza tylko trójkąty od
 * wierzchołka `od`, więc sąsiednie pola na tej samej kartce zostają całe. Z `bierz` tnie tylko te trójkąty (liczba to
 * miejsce pierwszej współrzędnej), a oddaje wszystko, co wycięło.
 */
export function wytnij(s: Shape, od: number, dziura: readonly (readonly [number, number])[], bierz?: (i: number) => boolean): Wyciete[] {
  const {position: p, normal: n, color: c, fx} = s
  let pole = 0
  for (const [i, [x, z]] of dziura.entries()) {
    const [q, r] = dziura[(i + 1) % dziura.length]!
    pole += x * r - q * z
  }
  const znak = pole > 0 ? 1 : -1
  const [xs, zs] = [dziura.map(q => q[0]), dziura.map(q => q[1])]
  const [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)]
  /** To, co zostało z przeciętych trójkątów, razem z normalną, kolorem i cechami powierzchni */
  const reszta: {f: Punkt[]; wyglad: number[]}[] = []
  const wyciete: Wyciete[] = []
  // Od razu na miejscu: to, co zostaje całe, przesuwa się do przodu
  let at = od * 3
  for (let i = at; i < p.length; i += 9) {
    const poza =
      Math.max(p[i]!, p[i + 3]!, p[i + 6]!) <= x0 ||
      Math.min(p[i]!, p[i + 3]!, p[i + 6]!) >= x1 ||
      Math.max(p[i + 2]!, p[i + 5]!, p[i + 8]!) <= z0 ||
      Math.min(p[i + 2]!, p[i + 5]!, p[i + 8]!) >= z1
    if (!poza && (!bierz || bierz(i))) {
      const g = (i / 3) * 4
      const wyglad = [n[i]!, n[i + 1]!, n[i + 2]!, c[i]!, c[i + 1]!, c[i + 2]!, fx[g]!, fx[g + 1]!, fx[g + 2]!, fx[g + 3]!]
      let srodek: Punkt[] = [0, 3, 6].map(k => [p[i + k]!, p[i + k + 1]!, p[i + k + 2]!] as const)
      for (let k = 0; k < dziura.length && srodek.length > 2; k++) {
        const [a, b] = [dziura[k]!, dziura[(k + 1) % dziura.length]!]
        const f = polowa(srodek, a, b, znak === 1 ? -1 : 1)
        if (f.length > 2) reszta.push({f, wyglad})
        srodek = polowa(srodek, a, b, znak)
      }
      if (srodek.length > 2) wyciete.push({f: srodek, wyglad})
      continue
    }
    if (at !== i) {
      for (let k = 0; k < 9; k++) {
        p[at + k] = p[i + k]!
        n[at + k] = n[i + k]!
        c[at + k] = c[i + k]!
      }
      const [f, g] = [(at / 3) * 4, (i / 3) * 4]
      for (let k = 0; k < 12; k++) fx[f + k] = fx[g + k]!
    }
    at += 9
  }
  p.length = n.length = c.length = at
  fx.length = (at / 3) * 4
  for (const {f, wyglad: w} of reszta)
    for (let j = 2; j < f.length; j++)
      for (const q of [f[0]!, f[j - 1]!, f[j]!]) {
        p.push(...q)
        n.push(w[0]!, w[1]!, w[2]!)
        c.push(w[3]!, w[4]!, w[5]!)
        fx.push(w[6]!, w[7]!, w[8]!, w[9]!)
      }
  return wyciete
}
