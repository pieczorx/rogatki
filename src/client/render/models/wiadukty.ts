import {bridgeType} from '../../../shared/catalog/mosty.ts'
import {type WiaduktType, wiaduktType} from '../../../shared/catalog/wiadukty.ts'
import {SPOD, wysokosc} from '../../../shared/wiadukty.ts'
import {type Shape, shade, type Vec} from '../kit.ts'
import {BOTTOM, flag, OVERHEAD, Span} from './mosty/klocki.ts'
import {trestle, WOOD} from './mosty/proste.ts'
import {beam, decal, stick} from './tools.ts'

// Wiadukty pod tor. Oś X biegnie wzdłuż toru, zero leży w środku, a wysokości liczą się od ziemi.
// Szyny, podkłady i drut kładzie render/wiadukty.ts, tak samo jak na ziemi.

/** Klocki mostów na wiadukcie: z całego mostu potrzebna jest im tylko wysokość pomostu, a tę wiadukt liczy sam */
class Przeslo extends Span {
  readonly rampa: number
  /** Miejsca, w których wolno postawić podporę pod przęsłem */
  readonly filary: readonly number[]
  readonly #w: {type: string; n: number}

  constructor(type: WiaduktType, n: number, filary: readonly number[]) {
    super(bridgeType('kozlowy'), n, false, 'tor')
    this.#w = {type: type.id, n}
    this.rampa = type.rampa
    this.filary = filary.map(s => s - n / 2)
  }

  override deck(x: number): number {
    return wysokosc(this.#w, x + this.n / 2)
  }

  /** Początek i koniec przęsła */
  get gora(): readonly [number, number] {
    return [-this.end + this.rampa, this.end - this.rampa]
  }

  /** Podpory rampy w odstępach co `gap`, od wysokości, na której przestaje być pełnym nasypem */
  podpory(from: number, gap: number): number[] {
    const n = Math.max(1, Math.round((this.rampa - from) / gap))
    const one = Array.from({length: n}, (_, i) => -this.end + from + ((this.rampa - from) * i) / n)
    return [...one, ...one.map(x => -x)]
  }

  /** Pełna ściana od ziemi po pomost na obu końcach, długa na `long` pól */
  nasyp(long: number, half: number, color: string, top: string): this {
    for (const side of [-1, 1]) {
      const [from, to] = side < 0 ? [-this.end - 0.1, -this.end + long] : [this.end - long, this.end + 0.1]
      const xs = this.knots(from, to, 0.5)
      for (let i = 1; i < xs.length; i++) {
        const [a, b] = [xs[i - 1]!, xs[i]!]
        const [ya, yb] = [this.deck(a) + 0.01, this.deck(b) + 0.01]
        const c = shade(color, 0.96 + ((i * 5) % 4) * 0.025)
        this.s.quad([a, BOTTOM / 3, half], [b, BOTTOM / 3, half], [b, yb, half], [a, ya, half], c)
        this.s.quad([b, BOTTOM / 3, -half], [a, BOTTOM / 3, -half], [a, ya, -half], [b, yb, -half], c)
        this.s.quad([a, ya, half], [b, yb, half], [b, yb, -half], [a, ya, -half], top)
      }
      // Czoło nasypu widać tylko od strony przęsła
      const x = side < 0 ? to : from
      const y = this.deck(x) + 0.01
      const [p, q] = [half * -side, half * side]
      this.s.quad([x, BOTTOM / 3, p], [x, BOTTOM / 3, q], [x, y, q], [x, y, p], shade(color, 0.86))
    }
    return this
  }
}

function bale(b: Przeslo): void {
  const {s, end} = b
  const log = '#8a6440'
  const [from, to] = b.gora
  b.nasyp(1.6, 0.4, '#77563a', '#6f5b41')
  // Skrzynia z bali na początku rampy: czoła wystają na zmianę
  b.both(side => {
    for (const m of [-1, 1])
      for (let i = 0; i < 6; i++) {
        const x = m * (end - 0.15 - i * 0.29)
        const high = b.deck(x)
        for (let y = 0.05; y < high; y += 0.09) s.barrel(x, y, side * 0.41, 0.036, 0.06, '#c9a06a', {along: 'z', sides: 6, cap: '#dcb988'})
      }
  })
  for (const x of b.podpory(1.9, 0.75)) trestle(b, x, 0.36, log, {spread: 0.05 + b.deck(x) * 0.12, r: 0.038, low: 0.02})
  for (const x of b.filary) {
    trestle(b, x, 0.36, log, {spread: 0.12, r: 0.044, low: 0.02})
    // Zastrzały, na których trzyma się długie przęsło
    for (const m of [-1, 1])
      if (x + m * 0.4 > from - 0.3 && x + m * 0.4 < to + 0.3)
        b.twin([x, 0.74, 0.3], [x + m * 0.3, SPOD - 0.01, 0.3], 0.045, 0.045, '#7a5636')
  }
  for (const z of [-0.2, 0.2]) b.bar(z, -0.12, 0.1, 0.13, '#6f4f33', {max: 0.5})
  b.both(side => {
    b.bar(side * 0.36, 0.045, 0.045, 0.04, '#9d7244', {max: 0.5})
    b.fence(side * 0.41, '#b98a56', {h: 0.24, gap: 0.5, bars: 2, r: 0.015, y: 0.03})
    b.bar(side * 0.34, -0.11, 0.07, 0.1, '#805c3a', {from: from - 0.2, to: to + 0.2})
  })
  for (const x of b.every(0.2)) s.box(x, b.deck(x) + 0.004, 0, 0.1, 0.034, 0.8, WOOD[Math.floor(b.random() * 4)]!)
  // Siekiera zostawiona „na chwilę”
  const x = to + 0.7
  stick(s, [x, b.deck(x) + 0.04, 0.43], [x + 0.03, b.deck(x) + 0.22, 0.46], 0.01, '#c39763')
  s.box(x - 0.015, b.deck(x) + 0.03, 0.43, 0.07, 0.045, 0.016, '#8d97a5')
}

function krata(b: Przeslo): void {
  const {s, end} = b
  const paint = '#3d6f8e'
  const light = '#5a93b3'
  const dark = shade(paint, 0.78)
  const stone = '#b0a698'
  const [from, to] = b.gora
  const [z, high] = [0.44, OVERHEAD]
  b.nasyp(2.2, 0.42, stone, '#9b9288')
  // Gzyms na murze oporowym
  b.both(side => {
    for (const m of [-1, 1]) {
      const [p, q] = m < 0 ? [-end - 0.1, -end + 2.24] : [end - 2.24, end + 0.1]
      b.bar(side * 0.43, -0.03, 0.07, 0.055, '#cdc4b6', {from: p, to: q, max: 0.5})
    }
    // Blachownice na rampach, z żebrami co kawałek
    for (const [p, q] of [
      [-end + 2.2, from + 0.02],
      [to - 0.02, end - 2.2]
    ] as const) {
      b.bar(side * 0.37, -0.2, 0.035, 0.2, paint, {from: p, to: q, max: 0.5})
      b.bar(side * 0.37, -0.215, 0.09, 0.022, light, {from: p, to: q, max: 0.5})
      b.bar(side * 0.37, -0.015, 0.09, 0.022, light, {from: p, to: q, max: 0.5})
      for (const x of b.every(0.33, p, q)) s.box(x, b.deck(x) - 0.195, side * 0.395, 0.018, 0.18, 0.03, dark)
    }
  })
  // Stalowe wieże pod rampami
  for (const x of b.podpory(3.2, 1.5)) {
    const top = b.deck(x) - 0.2
    if (top < 0.15) continue
    s.box(x, BOTTOM / 2, 0, 0.3, 0.06 - BOTTOM / 2, 0.98, stone, {top: '#cdc4b6'})
    b.both(side => {
      beam(s, [x, 0.05, side * 0.42], [x, top, side * 0.33], 0.055, 0.055, paint)
      stick(s, [x + 0.03, 0.1, side * 0.4], [x + 0.03, top - 0.03, -side * 0.33], 0.014, light)
    })
    beam(s, [x, top, -0.4], [x, top, 0.4], 0.07, 0.05, dark)
  }
  for (const x of rzadziej(b.filary, from, to, 1.9)) {
    s.box(x, BOTTOM, 0, 0.17, SPOD - 0.04 - BOTTOM, 0.8, stone, {taper: 0.92, taperZ: 0.96})
    s.box(x, SPOD - 0.07, 0, 0.22, 0.07, 0.96, '#cdc4b6', {bottom: true})
    for (let i = 1; i < 6; i++) s.box(x, i * 0.18, 0, 0.176, 0.012, 0.806, shade(stone, 0.8))
  }
  // Przęsło: kratownica nad głową, przez którą pociąg przejeżdża. Zaczyna się jeszcze nad rampą, żeby i krótka była kratownicą.
  const [k0, k1] = [from - 1.3, to + 1.3]
  const panels = Math.max(4, Math.round((k1 - k0) / 0.9))
  const wide = (k1 - k0) / panels
  const x = (i: number): number => k0 + i * wide
  const y = (i: number): number => b.deck(x(i))
  const roof = b.deck((from + to) / 2) + high
  b.both(side => {
    b.bar(side * 0.42, -0.13, 0.09, 0.15, paint, {from: k0, to: k1, max: 0.5})
    beam(s, [x(1) - 0.04, roof + 0.04, side * z], [x(panels - 1) + 0.04, roof + 0.04, side * z], 0.09, 0.08, light, {caps: true})
  })
  for (const zz of [-0.17, 0.17]) b.bar(zz, -0.08, 0.06, 0.08, dark, {from: k0, to: k1, max: 0.5})
  for (let i = 0; i <= panels; i++) {
    beam(s, [x(i), y(i) - 0.08, -0.42], [x(i), y(i) - 0.08, 0.42], 0.06, 0.08, dark)
    if (i === 0 || i === panels) continue
    b.twin([x(i), y(i), z], [x(i), roof, z], 0.042, 0.046, paint)
    beam(s, [x(i), roof + 0.045, -z], [x(i), roof + 0.045, z], 0.05, 0.055, paint)
    b.both(side => {
      for (const up of [y(i) + 0.03, roof]) {
        decal(s, side > 0 ? 0 : 2, x(i), up + 0.03, side * (z + 0.047), 0.18, 0.14, light, 0, 0.004)
        for (const m of [-1, 1])
          decal(s, side > 0 ? 0 : 2, x(i) + m * 0.055, up + 0.03, side * (z + 0.047), 0.02, 0.02, '#cfdde4', 0, 0.008)
      }
    })
  }
  for (let i = 0; i < panels; i++) {
    if (i === 0) b.twin([x(0), y(0), z], [x(1), roof + 0.03, z], 0.075, 0.085, light)
    else if (i === panels - 1) b.twin([x(i + 1), y(i + 1), z], [x(i), roof + 0.03, z], 0.075, 0.085, light)
    else {
      const down = i < panels / 2
      b.twin([x(down ? i : i + 1), roof, z], [x(down ? i + 1 : i), y(down ? i + 1 : i), z], 0.034, 0.046, light)
      stick(s, [x(i), roof + 0.05, z], [x(i + 1), roof + 0.05, -z], 0.013, paint)
      stick(s, [x(i), roof + 0.05, -z], [x(i + 1), roof + 0.05, z], 0.013, paint)
    }
  }
  b.both(side => {
    for (const [p, q] of [
      [-end - 0.05, k0],
      [k1, end + 0.05]
    ] as const)
      b.fence(side * 0.42, '#c9d3da', {h: 0.18, gap: 0.45, bars: 2, r: 0.014, from: p, to: q, post: light})
  })
  // Tablica z imieniem mostowniczego, który zapomniał o emeryturze
  for (const side of [0, 2] as const)
    decal(s, side, x(1) + wide * 0.5, roof + 0.04, (side ? -1 : 1) * (z + 0.047), 0.3, 0.07, '#f0d9a0', 0, 0.006)
  for (const xx of b.every(0.2, -end + 2.2, end - 2.2))
    s.box(xx, b.deck(xx) + 0.006, 0, 0.09, 0.034, 0.66, WOOD[Math.floor(b.random() * 4)]!)
}

/** Najmniejsza wysokość pomostu, pod którą zmieści się łuk; niżej jest pełny mur */
const LUK_OD = 0.55

function ceglany(b: Przeslo): void {
  const {s, end} = b
  const brick = '#b4674c'
  const pale = '#d9b58e'
  const half = 0.42
  const pier = 0.17
  const [from, to] = b.gora
  let solid = 0.5
  while (b.deck(-end + solid) < LUK_OD) solid += 0.25
  b.nasyp(solid, half, brick, '#97806d')
  // Filary: na rampach co pole, a pod przęsłem tylko tam, gdzie nikomu nie wejdą w drogę
  const ramp = b.podpory(solid, 0.86)
  const xs = [
    ...ramp.filter(x => x < 0),
    from - 0.1,
    ...b.filary.filter(x => x > from + 0.3 && x < to - 0.3),
    to + 0.1,
    ...ramp.filter(x => x > 0)
  ]
    .toSorted((p, q) => p - q)
    .filter((x, i, all) => i === 0 || x - all[i - 1]! > 0.3)
  for (let i = 1; i < xs.length; i++) {
    const [x0, x1] = [xs[i - 1]! + pier / 2, xs[i]! - pier / 2]
    const low = Math.min(b.deck(x0), b.deck(x1))
    b.arcade([[x0, x1]], half, brick, {
      ring: pale,
      cover: 0.12,
      spring: Math.max(0.06, low * 0.36),
      seg: x1 - x0 > 1.4 ? 14 : 8,
      under: '#8f523d'
    })
  }
  for (const x of xs) {
    const top = Math.min(b.deck(x - pier / 2), b.deck(x + pier / 2))
    s.box(x, BOTTOM, 0, pier, top - 0.02 - BOTTOM, half * 2, brick)
    s.box(x, BOTTOM, 0, pier + 0.07, 0.12 - BOTTOM, half * 2 + 0.07, '#a39a8f', {top: '#c2b9ad'})
    // Lizeny: płaskie pasy muru nad filarami
    b.both(side => s.box(x, 0.12, side * (half + 0.012), pier * 0.72, top - 0.16, 0.026, shade(brick, 1.1)))
    if (top > 0.8)
      b.both(side => {
        for (const [r, c, lift] of [
          [0.075, pale, 0.03],
          [0.045, '#8f523d', 0.034]
        ] as const)
          decal(s, side > 0 ? 0 : 2, x, top - 0.2, side * half, r * 2, r * 2, c, Math.PI / 4, lift)
      })
  }
  b.strip(half, 0.012, (i, f) => shade('#a9917c', 0.95 + ((i + f) % 3) * 0.04), {max: 0.5})
  b.floor(brick, {bed: '#a49b92'})
  b.both(side => {
    b.bar(side * (half + 0.012), -0.07, 0.07, 0.05, pale, {max: 0.5})
    // Parapet wchodzi za gzyms, bo inaczej widać między nimi szparę na wylot
    b.wall(side * (half - 0.005), 0.18, brick, {w: 0.06, cap: '#e2c6a4', from: -end - 0.1, to: end + 0.1, y: -0.03})
    // Ząbki pod gzymsem
    for (const x of b.every(0.16, -end + solid, end - solid))
      s.box(x, b.deck(x) - 0.105, side * (half + 0.018), 0.06, 0.036, 0.03, shade(brick, 0.85))
  })
  // Bluszcz, który był tu przed remontem i będzie po nim
  s.as({season: 'trawa'}, q => {
    for (const x of xs)
      if (b.random() < 0.4) {
        const side = b.random() < 0.5 ? 1 : -1
        for (let i = 0; i < 5; i++)
          q.ico(
            x + (b.random() - 0.5) * 0.14,
            0.06 + i * 0.09 * b.deck(x),
            side * (half + 0.03),
            0.05 - i * 0.005,
            i % 2 ? '#5f8f3c' : '#6fa045',
            {
              squash: 0.8,
              seed: i
            }
          )
      }
  })
}

function beton(b: Przeslo): void {
  const {s, end} = b
  const grey = '#c4c1ba'
  const pale = '#d8d5cd'
  const [from, to] = b.gora
  const half = 0.44
  b.nasyp(3, half, grey, '#a8a59e')
  // Panele ściany oporowej: krzyże jak na prawdziwej autostradzie
  b.both(side => {
    for (const m of [-1, 1])
      for (let i = 0; i < 9; i++) {
        const x = m * (end - 0.2 - i * 0.33)
        const high = b.deck(x)
        if (high < 0.12) continue
        s.box(x, 0, side * (half + 0.004), 0.012, high - 0.04, 0.012, shade(grey, 0.78))
        if (high > 0.3 && i % 2) decal(s, side > 0 ? 0 : 2, x - m * 0.16, high * 0.5, side * half, 0.13, 0.13, pale, Math.PI / 4, 0.006)
      }
  })
  // Dźwigar skrzynkowy: szeroka płyta i węższy spód
  const ring: [number, number][] = [
    [0.27, -0.14],
    [half, -0.055],
    [half, 0.012],
    [-half, 0.012],
    [-half, -0.055],
    [-0.27, -0.14]
  ]
  b.run(ring, (_, f) => (f === 5 ? shade(grey, 0.62) : f === 0 || f === 4 ? shade(grey, 0.76) : f === 2 ? '#aeaba4' : pale), {
    from: -end + 2.95,
    to: end - 2.95,
    max: 0.5,
    loop: true
  })
  const pillar = (x: number): void => {
    const top = b.deck(x) - 0.13
    if (top < 0.25) return
    s.cylinder(x, BOTTOM, 0, 0.105, top - 0.1 - BOTTOM, grey, {sides: 10})
    s.box(x, BOTTOM / 2, 0, 0.36, 0.05 - BOTTOM / 2, 0.36, shade(grey, 0.86), {top: pale})
    // Głowica, która rozchodzi się na boki
    b.both(side => beam(s, [x, top - 0.13, 0], [x, top + 0.015, side * 0.26], 0.13, 0.1, pale))
  }
  for (const x of b.podpory(3.4, 1.8)) pillar(x)
  // Beton niesie daleko, więc podpory stoją rzadko
  for (const x of [from - 0.12, ...rzadziej(b.filary, from, to, 1.9), to + 0.12]) pillar(x)
  b.floor(grey, {bed: '#a49b92'})
  b.both(side => {
    b.wall(side * (half - 0.03), 0.09, grey, {w: 0.05, cap: pale, from: -end - 0.05, to: end + 0.05})
    // Ekrany akustyczne z naklejonymi ptakami: działają na ptaki i na wyborców
    const panes = ['#7fc4c9', '#8fd0c0', '#7ab8d6']
    b.every(0.5, from - 1.5, to + 1.5).forEach((x, i) => {
      const [p, q] = [x - 0.235, x + 0.235]
      const zz = side * (half - 0.03)
      s.as({gloss: 0.7}, g => {
        const c = panes[(i + (side > 0 ? 0 : 1)) % 3]!
        const [yp, yq] = [b.deck(p) + 0.12, b.deck(q) + 0.12]
        g.quad([p, yp, zz], [q, yq, zz], [q, yq + 0.17, zz], [p, yp + 0.17, zz], c)
        g.quad([q, yq, zz], [p, yp, zz], [p, yp + 0.17, zz], [q, yq + 0.17, zz], shade(c, 0.86))
      })
      s.box(q + 0.015, b.deck(q) + 0.1, zz, 0.022, 0.2, 0.03, '#7d8794')
      if (i % 3 === 1) {
        const y = b.deck(x) + 0.21
        const bird = (k: number): Vec[] => [
          [x - 0.06, y + 0.03, zz + k],
          [x, y - 0.012, zz + k],
          [x + 0.06, y + 0.035, zz + k],
          [x, y + 0.012, zz + k]
        ]
        for (const k of [0.004, -0.004]) {
          const [l, m, r, t] = bird(k) as [Vec, Vec, Vec, Vec]
          if (k > 0) s.tri(l, m, t, '#2b3550').tri(m, r, t, '#2b3550')
          else s.tri(m, l, t, '#2b3550').tri(r, m, t, '#2b3550')
        }
      }
    })
  })
  // Chorągiewka z uroczystego otwarcia. Nikt nie wie, kto ma drabinę.
  flag(s, from - 1.7, b.deck(from - 1.7) + 0.1, half - 0.03, 0.4, ['#f7f5ee', '#d8322a'], 0.2)
}

/** Podpory co najmniej co `gap`, licząc także od obu przyczółków */
function rzadziej(filary: readonly number[], from: number, to: number, gap: number): number[] {
  let last = from
  return filary.filter(x => {
    if (x - last < gap || to - x < gap) return false
    last = x
    return true
  })
}

const DRAW: Readonly<Record<string, (b: Przeslo) => void>> = {bale, krata, ceglany, beton}

const made = new Map<string, Shape>()

/** Cały wiadukt z rampami. `filary` to miejsca pod przęsłem, liczone od jego początku, w których wolno postawić podporę. */
export function wiaduktModel(id: string, n: number, filary: readonly number[]): Shape {
  const key = `${id} ${n} ${filary.join()}`
  let shape = made.get(key)
  if (!shape) {
    const b = new Przeslo(wiaduktType(id), n, filary)
    DRAW[id]!(b)
    made.set(key, (shape = b.s))
  }
  return shape
}
