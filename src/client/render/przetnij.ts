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
