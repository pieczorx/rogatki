import {type Shape, shade, type Vec} from '../kit.ts'

export type Wzor = 'dekiel' | 'kolpak' | 'szprychy' | 'gwiazda' | 'aero' | 'dziury'

export interface Felga {
  wzor: Wzor
  color?: string
  /** Biały pas na oponie: tak się kiedyś jeździło do kościoła */
  bialy?: boolean
  /** Kolor opony, gdy to nie guma, tylko stalowy bęben */
  opona?: string
  /** Zacisk hamulca widoczny między szprychami */
  zacisk?: string
}

const TYRE = '#24252c'
const DIP = '#2f323b'

/** Koło o osi Z i środku w (0, 0, 0); lico patrzy w +Z, a opona chowa się za nim na `wide` */
export function kolo(s: Shape, r: number, wide: number, f: Felga, detal: 0 | 1 | 2): void {
  const n = [12, 8, 6][detal]!
  const hub = f.color ?? '#c9ced6'
  const tyre = f.opona ?? TYRE
  const at = (i: number, k: number, z: number, of = n): Vec => {
    const a = (i / of) * Math.PI * 2 + Math.PI / of
    return [Math.cos(a) * r * k, Math.sin(a) * r * k, z]
  }
  const fan = (k: number, z: number, of: number, paint: (i: number) => string): void => {
    for (let i = 0; i < of; i++) s.tri(at(i, k, z, of), at(i + 1, k, z, of), [0, 0, z], paint(i))
  }
  if (detal === 2) {
    for (let i = 1; i < n - 1; i++) s.tri(at(0, 1, 0), at(i, 1, 0), at(i + 1, 1, 0), tyre)
    s.quad(at(0, 0.55, 0.002, 4), at(1, 0.55, 0.002, 4), at(2, 0.55, 0.002, 4), at(3, 0.55, 0.002, 4), hub)
    return
  }
  const ring = (k0: number, z0: number, k1: number, z1: number, color: string): void => {
    for (let i = 0; i < n; i++) s.quad(at(i, k0, z0), at(i + 1, k0, z0), at(i + 1, k1, z1), at(i, k1, z1), color)
  }
  const bevel = wide * 0.22
  ring(1, -wide, 1, -bevel, shade(tyre, 1.25))
  ring(1, -bevel, 0.7, 0, tyre)
  if (f.bialy) ring(0.86, -bevel * 0.4, 0.72, 0.002, '#efece2')
  s.as({gloss: 0.6}, () => {
    if (f.wzor === 'dekiel') {
      // Zwykła blacha z chromowanym kapslem na środku
      fan(0.7, -0.001, n, () => shade(hub, 0.9))
      const top = r * 0.12
      for (let i = 0; i < 6; i++) s.tri(at(i, 0.38, 0, 6), at(i + 1, 0.38, 0, 6), [0, 0, top], i % 2 ? '#e4e8ec' : '#c6ccd4')
      return
    }
    if (f.wzor === 'kolpak') {
      fan(0.7, 0, n, i => (i % 2 ? shade(hub, 0.72) : hub))
      if (!detal) for (let i = 0; i < 5; i++) s.tri(at(i, 0.18, 0.003, 5), at(i + 1, 0.18, 0.003, 5), [0, 0, 0.005], shade(hub, 1.1))
      return
    }
    if (f.wzor === 'aero') {
      // Zaślepki, które dają trzy kilometry zasięgu więcej
      fan(0.7, -0.001, n, i => (i % 3 === 0 ? hub : shade(hub, 0.45)))
      for (let i = 0; i < 5; i++) s.tri(at(i, 0.24, 0.003, 5), at(i + 1, 0.24, 0.003, 5), [0, 0, 0.004], hub)
      return
    }
    if (f.wzor === 'dziury') {
      fan(0.7, -0.001, n, () => hub)
      const holes = detal ? 4 : 6
      for (let i = 0; i < holes; i++) {
        const [a, d] = [(i / holes) * Math.PI * 2, 0.1]
        const p = (k: number, t: number): Vec => [Math.cos(a + t) * r * k, Math.sin(a + t) * r * k, 0.003]
        s.quad(p(0.4, -d * 1.6), p(0.6, -d), p(0.6, d), p(0.4, d * 1.6), DIP)
      }
      for (let i = 0; i < 5; i++) s.tri(at(i, 0.24, 0.004, 5), at(i + 1, 0.24, 0.004, 5), [0, 0, 0.012], shade(hub, 0.8))
      return
    }
    if (detal) {
      fan(0.7, -0.001, 10, i => (i % 2 ? DIP : hub))
      return
    }
    // Szprychy na ciemnym tle
    fan(0.7, -wide * 0.3, n, () => DIP)
    ring(0.7, -0.001, 0.7, -wide * 0.3, shade(hub, 0.6))
    if (f.zacisk) {
      const p = (a: number, k: number): Vec => [Math.cos(a) * r * k, Math.sin(a) * r * k, -wide * 0.22]
      s.quad(p(2.4, 0.3), p(2.2, 0.64), p(3, 0.64), p(2.8, 0.3), f.zacisk)
    }
    const many = f.wzor === 'gwiazda' ? 10 : 5
    const w = f.wzor === 'gwiazda' ? 0.075 : 0.13
    for (let i = 0; i < many; i++) {
      const a = (i / many) * Math.PI * 2 + 0.3
      const [c, n0] = [Math.cos(a), Math.sin(a)]
      const p = (k: number, side: number, z: number): Vec => [(c * k - n0 * side) * r, (n0 * k + c * side) * r, z]
      s.quad(p(0.1, -w, 0.002), p(0.71, -w * 0.7, -0.001), p(0.71, w * 0.7, -0.001), p(0.1, w, 0.002), i % 2 ? hub : shade(hub, 0.92))
    }
    for (let i = 0; i < 5; i++) s.tri(at(i, 0.19, 0.003, 5), at(i + 1, 0.19, 0.003, 5), [0, 0, 0.005], shade(hub, 0.85))
  })
}
