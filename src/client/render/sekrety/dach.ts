import type {BufferGeometry} from 'three'

/** Gdzie na dachu da się usiąść: odległość od środka wozu w przód i wysokość nad szyną */
export interface Siodelko {
  x: number
  h: number
}

const znane = new WeakMap<BufferGeometry, Siodelko>()
const PROB = 15
/** Patrzy trochę obok osi, bo na samej osi bywa rura, syrena albo pantograf */
const BOK = 0.035

/**
 * Najwyższy punkt wozu to zwykle pantograf albo komin, więc wysokość dachu mierzy się z góry w kilkunastu miejscach,
 * a wygrywa środkowa. Liczy się raz na model, i to dopiero wtedy, gdy ktoś chce na nim usiąść.
 */
export function siodelko(g: BufferGeometry, long: number): Siodelko {
  const known = znane.get(g)
  if (known) return known
  const p = g.getAttribute('position')
  const index = g.getIndex()
  const n = index ? index.count : p.count
  const at = (i: number): number => (index ? index.getX(i) : i)
  const miejsca = Array.from({length: PROB}, (_, i) => ({x: ((i + 0.5) / PROB - 0.5) * long * 0.8, h: 0}))
  for (let i = 0; i + 2 < n; i += 3) {
    const [a, b, c] = [at(i), at(i + 1), at(i + 2)]
    const [ax, az, bx, bz, cx, cz] = [p.getX(a), p.getZ(a), p.getX(b), p.getZ(b), p.getX(c), p.getZ(c)]
    if (Math.min(az, bz, cz) > BOK || Math.max(az, bz, cz) < BOK) continue
    const d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz)
    if (Math.abs(d) < 1e-9) continue
    for (const m of miejsca) {
      const u = ((bz - cz) * (m.x - cx) + (cx - bx) * (BOK - cz)) / d
      const v = ((cz - az) * (m.x - cx) + (ax - cx) * (BOK - cz)) / d
      if (u >= 0 && v >= 0 && u + v <= 1) m.h = Math.max(m.h, u * p.getY(a) + v * p.getY(b) + (1 - u - v) * p.getY(c))
    }
  }
  const srodek = miejsca.map(m => m.h).sort((a, b) => a - b)[Math.floor(PROB / 2)]!
  // Z miejsc na tej wysokości to, które jest najbliżej środka wozu
  const best = miejsca.filter(m => Math.abs(m.h - srodek) < 0.02).sort((a, b) => Math.abs(a.x) - Math.abs(b.x))[0]!
  znane.set(g, best)
  return best
}

const czola = new WeakMap<BufferGeometry, {x: number; h: number; pochyl: number}>()
const KROK = 0.05
/** Najpierw na wysokości maski auta; parowóz ma tam tylko koła, więc dostaje wyżej, w dymnicę */
const WYSOKOSCI = [0.27, 0.32, 0.37, 0.42, 0.22] as const

/** Gdzie na czole wozu zostaje ślad po zderzeniu: promień puszczony od przodu */
export function czolo(g: BufferGeometry): {x: number; h: number; pochyl: number} {
  const known = czola.get(g)
  if (known) return known
  const p = g.getAttribute('position')
  const index = g.getIndex()
  const n = index ? index.count : p.count
  const at = (i: number): number => (index ? index.getX(i) : i)
  const proby = [0.17, 0.22, 0.27, 0.32, 0.37, 0.42, 0.47].map(h => ({h, x: -Infinity}))
  let przod = 0
  for (let i = 0; i + 2 < n; i += 3) {
    const [a, b, c] = [at(i), at(i + 1), at(i + 2)]
    const [ay, az, by, bz, cy, cz] = [p.getY(a), p.getZ(a), p.getY(b), p.getZ(b), p.getY(c), p.getZ(c)]
    przod = Math.max(przod, p.getX(a), p.getX(b), p.getX(c))
    if (Math.min(az, bz, cz) > BOK || Math.max(az, bz, cz) < BOK) continue
    const d = (bz - cz) * (ay - cy) + (cy - by) * (az - cz)
    if (Math.abs(d) < 1e-9) continue
    for (const q of proby) {
      const u = ((bz - cz) * (q.h - cy) + (cy - by) * (BOK - cz)) / d
      const v = ((cz - az) * (q.h - cy) + (ay - cy) * (BOK - cz)) / d
      if (u >= 0 && v >= 0 && u + v <= 1) q.x = Math.max(q.x, u * p.getX(a) + v * p.getX(b) + (1 - u - v) * p.getX(c))
    }
  }
  const x = (h: number): number => proby.find(q => Math.abs(q.h - h) < 0.01)?.x ?? -Infinity
  const h = WYSOKOSCI.find(v => x(v) > przod * 0.6) ?? WYSOKOSCI[0]
  const [dol, gora] = [x(h - KROK), x(h + KROK)]
  const pochyl = Math.min(dol, gora) > przod * 0.3 ? Math.max(0, Math.min(1.2, Math.atan2(dol - gora, 2 * KROK))) : 0
  const out = {x: Math.max(x(h), przod * 0.6), h, pochyl}
  czola.set(g, out)
  return out
}
