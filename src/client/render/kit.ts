import {BufferAttribute, BufferGeometry, Color, DoubleSide, type Matrix4, MeshStandardMaterial, ShapeUtils, Vector2} from 'three'
import {hash} from '../../shared/random.ts'
import {env} from './env.ts'

/** Jak powierzchnia reaguje na porę roku */
const SEASONAL = {
  /** Martwa rzecz: zimą dostaje śnieg od góry */
  zwykly: 0,
  /** Liście: wiosną świeże, jesienią żółte i czerwone, zimą rzadkie i brązowe */
  lisc: 1,
  trawa: 2,
  /** Igły są zielone cały rok, zimą pod śniegiem */
  igly: 3,
  /** Wiosną zielone, latem złote, jesienią ściernisko */
  zboze: 4,
  /** Drzewo owocowe: wiosną całe w kwiatach */
  kwiat: 5,
  /** Nigdy nie ma na nim śniegu: wnętrza, ludzie, jadące pojazdy */
  czysty: 6,
  /** Odśnieżane: ulice, perony, tory */
  odsniezany: 7
} as const
export type Seasonal = keyof typeof SEASONAL

/** Cechy powierzchni poza kolorem. Wszystko 0-1. */
export interface Look3D {
  /** Okno: ciepłe światło po zmroku, część okien gaśnie nad ranem */
  glow: number
  /** Neon, sygnalizator, żarówka: świeci własnym kolorem, w dzień słabiej */
  neon: number
  /** Połysk: lakier, szkło, metal */
  gloss: number
  /** Ugina się na wietrze; dla liści i trawy dawaj więcej u góry */
  sway: number
  season: Seasonal
  /** Odmiana 0-31: drzewa z różną odmianą żółkną w innym czasie i na inny kolor */
  hue: number
}

const PLAIN: Look3D = {glow: 0, neon: 0, gloss: 0, sway: 0, season: 'zwykly', hue: 0}

/**
 * Klocki, z których zbudowany jest cały świat: trójkąty z kolorem w wierzchołkach i jednym wspólnym materiałem.
 * Dzięki temu setki domów i drzew z jednego kawałka mapy sklejają się w jedną siatkę i jedno rysowanie.
 */
export class Shape {
  readonly position: number[] = []
  readonly normal: number[] = []
  readonly color: number[] = []
  /** Cztery bajty na wierzchołek: światło, połysk, wiatr, pora roku */
  readonly fx: number[] = []
  #look: Look3D = PLAIN
  #windows = 0

  get vertices(): number {
    return this.position.length / 3
  }

  /** Ustawia cechy dla wszystkiego, co narysujesz potem. Bez argumentu wraca do zwykłej powierzchni. */
  look(o: Partial<Look3D> = PLAIN): this {
    this.#look = o === PLAIN ? PLAIN : {...this.#look, ...o}
    return this
  }

  /** Cechy tylko na czas jednej funkcji */
  as(o: Partial<Look3D>, draw: (s: this) => void): this {
    const before = this.#look
    this.#look = {...before, ...o}
    draw(this)
    this.#look = before
    return this
  }

  #fx(glow: number, sway: number): [number, number, number, number] {
    const {neon, gloss, season, hue} = this.#look
    const warm = Math.max(glow, this.#look.glow)
    // Każde okno dostaje własny numer, po którym shader wybiera, kto jeszcze nie śpi
    const kind = warm ? hash(this.#windows >> 1, 7) & 31 : hue
    if (warm) this.#windows++
    return [
      neon ? 128 + Math.round(neon * 127) : Math.round(warm * 127),
      Math.round(gloss * 255),
      Math.round(sway * 255),
      SEASONAL[season] * 32 + (kind & 31)
    ]
  }

  /** Trójkąt; wierzchołki przeciwnie do ruchu wskazówek zegara, patrząc z zewnątrz */
  tri(a: Vec, b: Vec, c: Vec, color: string, glow = 0): this {
    const ux = b[0] - a[0]
    const uy = b[1] - a[1]
    const uz = b[2] - a[2]
    const vx = c[0] - a[0]
    const vy = c[1] - a[1]
    const vz = c[2] - a[2]
    let nx = uy * vz - uz * vy
    let ny = uz * vx - ux * vz
    let nz = ux * vy - uy * vx
    const l = Math.hypot(nx, ny, nz) || 1
    nx /= l
    ny /= l
    nz /= l
    const [r, g, bl] = rgb(color)
    const fx = this.#fx(glow, this.#look.sway)
    for (const p of [a, b, c]) {
      this.position.push(p[0], p[1], p[2])
      this.normal.push(nx, ny, nz)
      this.color.push(r, g, bl)
      this.fx.push(...fx)
    }
    return this
  }

  quad(a: Vec, b: Vec, c: Vec, d: Vec, color: string, glow = 0): this {
    return this.tri(a, b, c, color, glow).tri(a, c, d, color, glow)
  }

  /**
   * Prostopadłościan stojący na wysokości y: środek podstawy w (x, z), wymiary w (oś X), h, d (oś Z).
   * taper < 1 zwęża górę. `bottom` rysuje też spód, zwykle niewidoczny.
   */
  box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: string,
    o: {top?: string; taper?: number; taperZ?: number; glow?: number; bottom?: boolean} = {}
  ): this {
    const tx = (w / 2) * (o.taper ?? 1)
    const tz = (d / 2) * (o.taperZ ?? o.taper ?? 1)
    const bx = w / 2
    const bz = d / 2
    const t = y + h
    const g = o.glow ?? 0
    const a: Vec = [x - bx, y, z + bz]
    const b: Vec = [x + bx, y, z + bz]
    const c: Vec = [x + bx, y, z - bz]
    const e: Vec = [x - bx, y, z - bz]
    const A: Vec = [x - tx, t, z + tz]
    const B: Vec = [x + tx, t, z + tz]
    const C: Vec = [x + tx, t, z - tz]
    const E: Vec = [x - tx, t, z - tz]
    this.quad(a, b, B, A, color, g)
      .quad(b, c, C, B, color, g)
      .quad(c, e, E, C, color, g)
      .quad(e, a, A, E, color, g)
      .quad(A, B, C, E, o.top ?? color, g)
    return o.bottom ? this.quad(e, c, b, a, color, g) : this
  }

  /**
   * Prostopadłościan ze ściętymi krawędziami: łapie światło na fazie i wygląda na solidną rzecz, a nie karton.
   * 44 trójkąty ze spodem, 26 bez, więc do pojazdów i rzeczy oglądanych z bliska.
   */
  bevel(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: string,
    o: {r?: number; top?: string; edge?: string; bottom?: boolean} = {}
  ): this {
    const r = Math.min(o.r ?? 0.03, w / 2, h / 2, d / 2)
    const X = w / 2
    const Z = d / 2
    const edge = o.edge ?? color
    const top = o.top ?? color
    const low = o.bottom ? r : 0
    const p = (sx: number, sz: number, axis: 'x' | 'z' | 'y', up: boolean): Vec => {
      const ix = axis === 'x' ? X : X - r
      const iz = axis === 'z' ? Z : Z - r
      const py = axis === 'y' ? (up ? h : 0) : up ? h - r : low
      return [x + sx * ix, y + py, z + sz * iz]
    }
    // Ściany
    this.quad(p(-1, 1, 'z', false), p(1, 1, 'z', false), p(1, 1, 'z', true), p(-1, 1, 'z', true), color)
    this.quad(p(1, -1, 'z', false), p(-1, -1, 'z', false), p(-1, -1, 'z', true), p(1, -1, 'z', true), color)
    this.quad(p(1, 1, 'x', false), p(1, -1, 'x', false), p(1, -1, 'x', true), p(1, 1, 'x', true), color)
    this.quad(p(-1, -1, 'x', false), p(-1, 1, 'x', false), p(-1, 1, 'x', true), p(-1, -1, 'x', true), color)
    this.quad(p(-1, 1, 'y', true), p(1, 1, 'y', true), p(1, -1, 'y', true), p(-1, -1, 'y', true), top)
    // Pionowe fazy
    this.quad(p(1, 1, 'z', false), p(1, 1, 'x', false), p(1, 1, 'x', true), p(1, 1, 'z', true), edge)
    this.quad(p(1, -1, 'x', false), p(1, -1, 'z', false), p(1, -1, 'z', true), p(1, -1, 'x', true), edge)
    this.quad(p(-1, -1, 'z', false), p(-1, -1, 'x', false), p(-1, -1, 'x', true), p(-1, -1, 'z', true), edge)
    this.quad(p(-1, 1, 'x', false), p(-1, 1, 'z', false), p(-1, 1, 'z', true), p(-1, 1, 'x', true), edge)
    // Fazy u góry
    this.quad(p(-1, 1, 'z', true), p(1, 1, 'z', true), p(1, 1, 'y', true), p(-1, 1, 'y', true), edge)
    this.quad(p(1, -1, 'z', true), p(-1, -1, 'z', true), p(-1, -1, 'y', true), p(1, -1, 'y', true), edge)
    this.quad(p(1, 1, 'x', true), p(1, -1, 'x', true), p(1, -1, 'y', true), p(1, 1, 'y', true), edge)
    this.quad(p(-1, -1, 'x', true), p(-1, 1, 'x', true), p(-1, 1, 'y', true), p(-1, -1, 'y', true), edge)
    this.tri(p(1, 1, 'z', true), p(1, 1, 'x', true), p(1, 1, 'y', true), edge)
    this.tri(p(1, -1, 'x', true), p(1, -1, 'z', true), p(1, -1, 'y', true), edge)
    this.tri(p(-1, -1, 'z', true), p(-1, -1, 'x', true), p(-1, -1, 'y', true), edge)
    this.tri(p(-1, 1, 'x', true), p(-1, 1, 'z', true), p(-1, 1, 'y', true), edge)
    if (!o.bottom) return this
    this.quad(p(-1, -1, 'y', false), p(1, -1, 'y', false), p(1, 1, 'y', false), p(-1, 1, 'y', false), color)
    this.quad(p(-1, 1, 'y', false), p(1, 1, 'y', false), p(1, 1, 'z', false), p(-1, 1, 'z', false), edge)
    this.quad(p(1, -1, 'y', false), p(-1, -1, 'y', false), p(-1, -1, 'z', false), p(1, -1, 'z', false), edge)
    this.quad(p(1, 1, 'y', false), p(1, -1, 'y', false), p(1, -1, 'x', false), p(1, 1, 'x', false), edge)
    this.quad(p(-1, -1, 'y', false), p(-1, 1, 'y', false), p(-1, 1, 'x', false), p(-1, -1, 'x', false), edge)
    this.tri(p(1, 1, 'x', false), p(1, 1, 'z', false), p(1, 1, 'y', false), edge)
    this.tri(p(1, -1, 'z', false), p(1, -1, 'x', false), p(1, -1, 'y', false), edge)
    this.tri(p(-1, -1, 'x', false), p(-1, -1, 'z', false), p(-1, -1, 'y', false), edge)
    return this.tri(p(-1, 1, 'z', false), p(-1, 1, 'x', false), p(-1, 1, 'y', false), edge)
  }

  /** Dach dwuspadowy z kalenicą wzdłuż osi X albo Z */
  gable(x: number, y: number, z: number, w: number, h: number, d: number, color: string, o: {along?: 'x' | 'z'; wall?: string} = {}): this {
    const l = x - w / 2
    const r = x + w / 2
    const f = z + d / 2
    const n = z - d / 2
    const t = y + h
    const wall = o.wall ?? color
    if ((o.along ?? 'x') === 'x') {
      this.quad([l, y, f], [r, y, f], [r, t, z], [l, t, z], color).quad([r, y, n], [l, y, n], [l, t, z], [r, t, z], color)
      return this.tri([r, y, f], [r, y, n], [r, t, z], wall).tri([l, y, n], [l, y, f], [l, t, z], wall)
    }
    this.quad([r, y, f], [r, y, n], [x, t, n], [x, t, f], color).quad([l, y, n], [l, y, f], [x, t, f], [x, t, n], color)
    return this.tri([l, y, f], [r, y, f], [x, t, f], wall).tri([r, y, n], [l, y, n], [x, t, n], wall)
  }

  /** Walec albo stożek pionowy; r2 to promień u góry */
  cylinder(
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
    color: string,
    o: {r2?: number; sides?: number; top?: string; glow?: number; turn?: number} = {}
  ): this {
    const n = o.sides ?? 8
    const r2 = o.r2 ?? r
    const g = o.glow ?? 0
    const at = (i: number, radius: number, py: number): Vec => {
      const a = (i / n) * Math.PI * 2 + (o.turn ?? 0)
      return [x + Math.cos(a) * radius, py, z - Math.sin(a) * radius]
    }
    for (let i = 0; i < n; i++) {
      if (r2 > 0) this.quad(at(i, r, y), at(i + 1, r, y), at(i + 1, r2, y + h), at(i, r2, y + h), color, g)
      else this.tri(at(i, r, y), at(i + 1, r, y), [x, y + h, z], color, g)
      if (r2 > 0) this.tri(at(i, r2, y + h), at(i + 1, r2, y + h), [x, y + h, z], o.top ?? color, g)
    }
    return this
  }

  /** Walec leżący wzdłuż osi X albo Z, np. kocioł, koło, rura */
  barrel(
    x: number,
    y: number,
    z: number,
    r: number,
    length: number,
    color: string,
    o: {along?: 'x' | 'z'; sides?: number; cap?: string; glow?: number} = {}
  ): this {
    const n = o.sides ?? 10
    const g = o.glow ?? 0
    const cap = o.cap ?? color
    const along = o.along ?? 'x'
    const at = (i: number, side: number): Vec => {
      const a = (i / n) * Math.PI * 2
      const u = Math.cos(a) * r
      const v = Math.sin(a) * r
      return along === 'x' ? [x + (side * length) / 2, y + v, z + u] : [x - u, y + v, z + (side * length) / 2]
    }
    const end = (side: number): Vec => (along === 'x' ? [x + (side * length) / 2, y, z] : [x, y, z + (side * length) / 2])
    for (let i = 0; i < n; i++) {
      this.quad(at(i, -1), at(i, 1), at(i + 1, 1), at(i + 1, -1), color, g)
      this.tri(at(i, 1), end(1), at(i + 1, 1), cap, g).tri(at(i, -1), at(i + 1, -1), end(-1), cap, g)
    }
    return this
  }

  /** Bryła obrotowa z kilku pierścieni [promień, wysokość]: korona drzewa, kopuła, stóg */
  lathe(
    x: number,
    y: number,
    z: number,
    rings: readonly (readonly [number, number])[],
    color: string | readonly string[],
    sides = 7,
    turn = 0
  ): this {
    const at = (i: number, k: number): Vec => {
      const a = (i / sides) * Math.PI * 2 + turn
      return [x + Math.cos(a) * rings[k]![0], y + rings[k]![1], z - Math.sin(a) * rings[k]![0]]
    }
    for (let k = 0; k < rings.length - 1; k++) {
      const c = typeof color === 'string' ? color : color[Math.min(k, color.length - 1)]!
      for (let i = 0; i < sides; i++) {
        if (rings[k]![0] > 0) this.tri(at(i, k), at(i + 1, k), at(i + 1, k + 1), c)
        if (rings[k + 1]![0] > 0) this.tri(at(i, k), at(i + 1, k + 1), at(i, k + 1), c)
      }
    }
    return this
  }

  /**
   * Kanciasta kula: korona drzewa, chmura, głaz, dym. Środek w (x, y, z).
   * detail 0 = 20 ścianek, 1 = 80. `jag` rozrzuca wierzchołki, `squash` spłaszcza w pionie, `flat` ucina spód.
   */
  ico(
    x: number,
    y: number,
    z: number,
    r: number,
    color: string | readonly string[],
    o: {detail?: 0 | 1; jag?: number; squash?: number; seed?: number; flat?: number} = {}
  ): this {
    const squash = o.squash ?? 1
    const jag = o.jag ?? 0
    const seed = o.seed ?? 0
    const floor = o.flat === undefined ? -Infinity : -r * squash * o.flat
    const place = ([px, py, pz]: Vec): Vec => {
      // Ten sam narożnik w sąsiednich ściankach musi trafić w to samo miejsce, stąd skrót z położenia
      const h = jag ? hash(Math.round(px * 97) + seed * 131, Math.round(py * 97), Math.round(pz * 97)) : 0
      const k = r * (1 + (((h & 1023) / 1023) * 2 - 1) * jag)
      return [x + px * k, y + Math.max(floor, py * k * squash), z + pz * k]
    }
    const faces = o.detail ? ICO1 : ICO0
    faces.forEach((f, i) => {
      const [a, b, c] = [place(f[0]), place(f[1]), place(f[2])]
      this.tri(a, b, c, typeof color === 'string' ? color : color[hash(i, seed, 3) % color.length]!)
    })
    return this
  }

  /** Wielokąt z planu (x, z) wyciągnięty w górę, punkty przeciwnie do ruchu wskazówek patrząc z góry. Może być wklęsły. */
  prism(
    points: readonly (readonly [number, number])[],
    y: number,
    h: number,
    color: string,
    o: {top?: string; bottom?: boolean} = {}
  ): this {
    const n = points.length
    for (let i = 0; i < n; i++) {
      const [ax, az] = points[i]!
      const [bx, bz] = points[(i + 1) % n]!
      this.quad([ax, y, az], [bx, y, bz], [bx, y + h, bz], [ax, y + h, az], color)
    }
    const flat = points.map(([px, pz]) => new Vector2(px, -pz))
    for (const f of ShapeUtils.triangulateShape(flat, [])) {
      const [a, b, c] = f.map(i => points[i]!) as [[number, number], [number, number], [number, number]]
      this.tri([a[0], y + h, a[1]], [b[0], y + h, b[1]], [c[0], y + h, c[1]], o.top ?? color)
      if (o.bottom) this.tri([a[0], y, a[1]], [c[0], y, c[1]], [b[0], y, b[1]], color)
    }
    return this
  }

  /** Rura przez kolejne punkty: poręcz, kabel, rama, gałąź. r2 to promień na końcu. */
  tube(points: readonly Vec[], r: number, color: string, o: {sides?: number; r2?: number; caps?: boolean} = {}): this {
    const sides = o.sides ?? 5
    const n = points.length
    const rings = points.map((p, k) => {
      const a = points[Math.max(0, k - 1)]!
      const b = points[Math.min(n - 1, k + 1)]!
      let dx = b[0] - a[0]
      let dy = b[1] - a[1]
      let dz = b[2] - a[2]
      const l = Math.hypot(dx, dy, dz) || 1
      dx /= l
      dy /= l
      dz /= l
      // Dowolny wektor nierównoległy do rury wyznacza jej przekrój
      const [hx, hy, hz] = Math.abs(dy) > 0.9 ? [1, 0, 0] : [0, 1, 0]
      let ux = hy! * dz - hz! * dy
      let uy = hz! * dx - hx! * dz
      let uz = hx! * dy - hy! * dx
      const ul = Math.hypot(ux, uy, uz) || 1
      ux /= ul
      uy /= ul
      uz /= ul
      const vx = dy * uz - dz * uy
      const vy = dz * ux - dx * uz
      const vz = dx * uy - dy * ux
      const radius = r + ((o.r2 ?? r) - r) * (k / Math.max(1, n - 1))
      return Array.from({length: sides}, (_, i): Vec => {
        const t = (i / sides) * Math.PI * 2
        const c = Math.cos(t) * radius
        const s = Math.sin(t) * radius
        return [p[0] + ux * c + vx * s, p[1] + uy * c + vy * s, p[2] + uz * c + vz * s]
      })
    })
    for (let k = 0; k < n - 1; k++) {
      for (let i = 0; i < sides; i++) {
        const j = (i + 1) % sides
        this.quad(rings[k]![i]!, rings[k]![j]!, rings[k + 1]![j]!, rings[k + 1]![i]!, color)
      }
    }
    if (o.caps !== false) {
      for (let i = 0; i < sides; i++) {
        const j = (i + 1) % sides
        this.tri(rings[0]![j]!, rings[0]![i]!, points[0]!, color)
        this.tri(rings[n - 1]![i]!, rings[n - 1]![j]!, points[n - 1]!, color)
      }
    }
    return this
  }

  /** Dokłada kopię innego kształtu, obróconą wokół pionu, przeskalowaną i przesuniętą */
  add(s: Shape, x = 0, y = 0, z = 0, turn = 0, scale = 1, tint?: number): this {
    const cos = Math.cos(turn) * scale
    const sin = Math.sin(turn) * scale
    const nc = Math.cos(turn)
    const ns = Math.sin(turn)
    const {position: p, normal: n, color: c} = s
    for (let i = 0; i < p.length; i += 3) {
      this.position.push(x + p[i]! * cos + p[i + 2]! * sin, y + p[i + 1]! * scale, z - p[i]! * sin + p[i + 2]! * cos)
      this.normal.push(n[i]! * nc + n[i + 2]! * ns, n[i + 1]!, -n[i]! * ns + n[i + 2]! * nc)
      const k = tint ?? 1
      this.color.push(c[i]! * k, c[i + 1]! * k, c[i + 2]! * k)
    }
    for (const v of s.fx) this.fx.push(v)
    return this
  }

  /** Kopia innego kształtu w dowolnym położeniu, także pochylona. Lustro (ujemna skala) też działa. */
  place(s: Shape, m: Matrix4): this {
    const e = m.elements
    const flip = m.determinant() < 0
    const {position: p} = s
    const at = (i: number): Vec => {
      const px = p[i]!
      const py = p[i + 1]!
      const pz = p[i + 2]!
      return [
        e[0]! * px + e[4]! * py + e[8]! * pz + e[12]!,
        e[1]! * px + e[5]! * py + e[9]! * pz + e[13]!,
        e[2]! * px + e[6]! * py + e[10]! * pz + e[14]!
      ]
    }
    for (let i = 0; i < p.length; i += 9) {
      const a = at(i)
      const b = at(flip ? i + 6 : i + 3)
      const c = at(flip ? i + 3 : i + 6)
      const ux = b[0] - a[0]
      const uy = b[1] - a[1]
      const uz = b[2] - a[2]
      const vx = c[0] - a[0]
      const vy = c[1] - a[1]
      const vz = c[2] - a[2]
      const nx = uy * vz - uz * vy
      const ny = uz * vx - ux * vz
      const nz = ux * vy - uy * vx
      const l = Math.hypot(nx, ny, nz) || 1
      this.position.push(...a, ...b, ...c)
      for (let k = 0; k < 3; k++) {
        this.normal.push(nx / l, ny / l, nz / l)
        this.color.push(s.color[i]!, s.color[i + 1]!, s.color[i + 2]!)
      }
      const f = (i / 3) * 4
      for (let k = 0; k < 12; k++) this.fx.push(s.fx[f + k]!)
    }
    return this
  }

  /** Ugina się tym mocniej, im wyżej: `power` na wysokości `top` i zero przy ziemi */
  bend(power: number, top: number, from = 0): this {
    for (let i = 0; i < this.vertices; i++) {
      const k = Math.max(0, Math.min(1, (this.position[i * 3 + 1]! - from) / (top - from)))
      this.fx[i * 4 + 2] = Math.round(k * k * power * 255)
    }
    return this
  }

  build(): BufferGeometry {
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new BufferAttribute(new Float32Array(this.position), 3))
    const normal = new Int8Array(this.normal.length)
    for (let i = 0; i < normal.length; i++) normal[i] = Math.round(this.normal[i]! * 127)
    geometry.setAttribute('normal', new BufferAttribute(normal, 3, true))
    const color = new Uint8Array(this.color.length)
    for (let i = 0; i < color.length; i++) color[i] = Math.max(0, Math.min(255, Math.round(this.color[i]! * 255)))
    geometry.setAttribute('color', new BufferAttribute(color, 3, true))
    geometry.setAttribute('fx', new BufferAttribute(new Uint8Array(this.fx), 4, true))
    geometry.computeBoundingSphere()
    return geometry
  }
}

/** Kopia kształtu obrócona wokół pionu i przesunięta */
export type Czesc = readonly [shape: Shape, x: number, y: number, z: number, turn?: number]

/** To samo co `add` i `build`, ale prosto do gotowej siatki: dworzec ma dziesiątki tysięcy wierzchołków i nie warto składać ich dwa razy */
export function zlacz(czesci: readonly Czesc[]): BufferGeometry {
  const n = czesci.reduce((sum, [s]) => sum + s.vertices, 0)
  const position = new Float32Array(n * 3)
  const normal = new Int8Array(n * 3)
  const color = new Uint8Array(n * 3)
  const fx = new Uint8Array(n * 4)
  let at = 0
  for (const [s, x, y, z, turn = 0] of czesci) {
    const [cos, sin] = [Math.cos(turn), Math.sin(turn)]
    const {position: p, normal: m, color: c} = s
    fx.set(s.fx, (at / 3) * 4)
    for (let i = 0; i < p.length; i += 3, at += 3) {
      position[at] = x + p[i]! * cos + p[i + 2]! * sin
      position[at + 1] = y + p[i + 1]!
      position[at + 2] = z - p[i]! * sin + p[i + 2]! * cos
      normal[at] = Math.round((m[i]! * cos + m[i + 2]! * sin) * 127)
      normal[at + 1] = Math.round(m[i + 1]! * 127)
      normal[at + 2] = Math.round((-m[i]! * sin + m[i + 2]! * cos) * 127)
      for (let k = 0; k < 3; k++) color[at + k] = Math.max(0, Math.min(255, Math.round(c[i + k]! * 255)))
    }
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(position, 3))
  g.setAttribute('normal', new BufferAttribute(normal, 3, true))
  g.setAttribute('color', new BufferAttribute(color, 3, true))
  g.setAttribute('fx', new BufferAttribute(fx, 4, true))
  g.computeBoundingSphere()
  return g
}

export type Vec = readonly [number, number, number]

const cache = new Map<string, readonly [number, number, number]>()
const probe = new Color()
/** Kolor w liniowej przestrzeni, bo wierzchołki trafiają wprost do obliczeń światła */
export function rgb(color: string): readonly [number, number, number] {
  let c = cache.get(color)
  if (!c) {
    probe.set(color)
    cache.set(color, (c = [probe.r, probe.g, probe.b]))
  }
  return c
}

/** Kolor jaśniejszy (k > 1) albo ciemniejszy (k < 1) */
export const shade = (color: string, k: number): string => {
  const n = Number.parseInt(color.slice(1), 16)
  const part = (v: number): string =>
    Math.max(0, Math.min(255, Math.round(v * k)))
      .toString(16)
      .padStart(2, '0')
  return `#${part(n >> 16)}${part((n >> 8) & 255)}${part(n & 255)}`
}

type Face = readonly [Vec, Vec, Vec]
const ICO0: readonly Face[] = (() => {
  const t = (1 + Math.sqrt(5)) / 2
  const l = Math.hypot(1, t)
  const p = (
    [
      [-1, t, 0],
      [1, t, 0],
      [-1, -t, 0],
      [1, -t, 0],
      [0, -1, t],
      [0, 1, t],
      [0, -1, -t],
      [0, 1, -t],
      [t, 0, -1],
      [t, 0, 1],
      [-t, 0, -1],
      [-t, 0, 1]
    ] as const
  ).map(([a, b, c]): Vec => [a / l, b / l, c / l])
  return [
    [0, 11, 5],
    [0, 5, 1],
    [0, 1, 7],
    [0, 7, 10],
    [0, 10, 11],
    [1, 5, 9],
    [5, 11, 4],
    [11, 10, 2],
    [10, 7, 6],
    [7, 1, 8],
    [3, 9, 4],
    [3, 4, 2],
    [3, 2, 6],
    [3, 6, 8],
    [3, 8, 9],
    [4, 9, 5],
    [2, 4, 11],
    [6, 2, 10],
    [8, 6, 7],
    [9, 8, 1]
  ].map(([a, b, c]): Face => [p[a!]!, p[b!]!, p[c!]!])
})()
const ICO1: readonly Face[] = ICO0.flatMap(([a, b, c]): Face[] => {
  const mid = (u: Vec, v: Vec): Vec => {
    const x = u[0] + v[0]
    const y = u[1] + v[1]
    const z = u[2] + v[2]
    const l = Math.hypot(x, y, z)
    return [x / l, y / l, z / l]
  }
  const ab = mid(a, b)
  const bc = mid(b, c)
  const ca = mid(c, a)
  return [
    [a, ab, ca],
    [b, bc, ab],
    [c, ca, bc],
    [ab, bc, ca]
  ]
})

/** 0 = dzień, 1 = noc. Wspólne dla wszystkich materiałów świata. */
export const {night} = env

const VERTEX_HEAD = /* glsl */ `
attribute vec4 fx;
uniform float uTime, uBloom, uAutumn, uBare, uSnow, uDusk;
uniform vec3 uWind;
varying vec4 vFx;
varying vec3 vSpot;
varying float vHue;
varying float vUp;
`

/** Kolor pory roku liczymy w wierzchołkach: trójkąt ma jeden kolor, więc śnieg i jesień przychodzą ścianka po ściance */
const VERTEX_BODY = /* glsl */ `
mat4 toWorld = modelMatrix;
#ifdef USE_INSTANCING
  toWorld = modelMatrix * instanceMatrix;
#endif
vec4 spot = toWorld * vec4(transformed, 1.0);
vec3 upNormal = normalize(mat3(toWorld) * objectNormal);
float code = floor(fx.w * 255.0 + 0.5);
float kind = floor(code / 32.0);
vHue = (code - kind * 32.0) / 31.0;
vUp = upNormal.y;
float place = fract(sin(dot(floor(spot.xz * 0.7) + kind, vec2(12.9898, 78.233))) * 43758.5453);
if (kind == 1.0 || kind == 5.0) {
  float turn = smoothstep(vHue * 0.45, vHue * 0.45 + 0.5, uAutumn);
  vec3 fall = vHue < 0.34 ? mix(vec3(0.93, 0.6, 0.06), vec3(0.95, 0.42, 0.04), vHue * 2.9)
    : vHue < 0.72 ? mix(vec3(0.9, 0.3, 0.03), vec3(0.72, 0.1, 0.03), (vHue - 0.34) * 2.6)
    : mix(vec3(0.5, 0.16, 0.05), vec3(0.78, 0.5, 0.1), (vHue - 0.72) * 3.5);
  float light = dot(vColor.rgb, vec3(0.3, 0.6, 0.1)) / 0.22;
  vColor.rgb = mix(vColor.rgb, vColor.rgb * vec3(1.25, 1.3, 0.75), uBloom * 0.55);
  if (kind == 5.0) vColor.rgb = mix(vColor.rgb, mix(vec3(0.98, 0.62, 0.72), vec3(1.0, 0.9, 0.9), vHue) * clamp(light, 0.8, 1.15) * mix(1.0, 0.42, uDusk), smoothstep(0.2, 0.75, uBloom));
  vColor.rgb = mix(vColor.rgb, fall * clamp(light, 0.6, 1.35), turn);
  vColor.rgb = mix(vColor.rgb, vec3(0.2, 0.14, 0.1) * clamp(light, 0.7, 1.3), uBare * 0.85);
  transformed -= objectNormal * uBare * 0.07;
} else if (kind == 2.0) {
  vColor.rgb = mix(vColor.rgb, vColor.rgb * vec3(1.05, 1.18, 0.75), uBloom * 0.4);
  vColor.rgb = mix(vColor.rgb, vec3(0.5, 0.36, 0.1) * (0.7 + place * 0.3), uAutumn * 0.5);
  vColor.rgb = mix(vColor.rgb, vec3(0.32, 0.27, 0.14), uBare * 0.5);
} else if (kind == 4.0) {
  vColor.rgb = mix(vColor.rgb, vec3(0.3, 0.52, 0.12), max(uBloom, uBare * 0.4));
  vColor.rgb = mix(vColor.rgb, vec3(0.46, 0.33, 0.15), uAutumn * 0.75);
}
if (kind != 6.0) {
  float most = kind == 7.0 ? 0.22 : kind == 1.0 || kind == 5.0 ? 0.92 : 1.0;
  float slope = kind == 3.0 ? smoothstep(0.05, 0.5, upNormal.y) * 0.9 : smoothstep(0.3, 0.62, upNormal.y);
  float cover = smoothstep(place * 0.55, place * 0.55 + 0.45, uSnow) * slope * most;
  if (kind == 2.0 && fx.z > 0.0) cover = max(cover, uSnow * 0.75);
  vColor.rgb = mix(vColor.rgb, vec3(0.83, 0.89, 0.98), cover);
}
if (fx.z > 0.0) {
  float gust = sin(uTime * 1.7 + spot.x * 0.35 + spot.z * 0.28) * 0.6 + sin(uTime * 4.3 + spot.x * 1.9 - spot.z * 1.3) * 0.4;
  float push = fx.z * (0.25 + uWind.y) * (0.35 + 0.65 * gust) * 0.16;
  vec3 shove = vec3(uWind.x, -0.25, uWind.z) * push;
  // Wiatr wieje w świecie, a model bywa obrócony
  transformed += (vec4(shove, 0.0) * toWorld).xyz / max(0.0001, dot(toWorld[0].xyz, toWorld[0].xyz));
}
vFx = fx;
vSpot = spot.xyz;
`

const FRAGMENT_HEAD = /* glsl */ `
uniform float uNight, uLate, uWet;
#ifdef SIEC
  uniform float uBrak, uTime;
#endif
uniform vec3 uSkyTop, uSkyLow;
uniform sampler2D uGlowMap;
uniform vec4 uGlowRect;
varying vec4 vFx;
varying vec3 vSpot;
varying float vHue;
varying float vUp;
`

const FRAGMENT_GLOW = /* glsl */ `
float lamp = vFx.x * 255.0;
#ifdef SIEC
  if (uBrak > 0.5 && (lamp < 127.5 || vHue < 0.98)) {
    // W co piątym oknie ktoś znalazł świeczkę; neon nie znalazł niczego
    float candle = lamp < 127.5 ? step(0.8, fract(vHue * 5.7)) * lamp / 127.0 : 0.0;
    totalEmissiveRadiance += vec3(1.0, 0.45, 0.04) * candle * uNight * (0.85 + 0.2 * sin(uTime * 9.0 + vHue * 60.0));
    lamp = 0.0;
  }
#endif
if (lamp > 127.5) {
  totalEmissiveRadiance += diffuseColor.rgb * ((lamp - 128.0) / 127.0) * mix(0.55, 3.2, uNight);
} else if (lamp > 0.5) {
  // Kto wcześnie wstaje, a kto nie śpi: okna gasną po kolei
  float awake = smoothstep(uLate * 0.72 - 0.02, uLate * 0.72 + 0.02, vHue);
  vec3 bulb = mix(vec3(1.0, 0.55, 0.17), vec3(1.0, 0.74, 0.38), fract(vHue * 7.3));
  totalEmissiveRadiance += bulb * (lamp / 127.0) * uNight * mix(0.1, 1.9, awake);
}
vec2 pool = (vSpot.xz - uGlowRect.xy) / uGlowRect.z;
if (uGlowRect.w > 0.001 && pool.x > 0.0 && pool.y > 0.0 && pool.x < 1.0 && pool.y < 1.0) {
  // Ściana patrzy przed siebie: ta od strony lampy bierze światło spod niej, a odwrócona zostaje w cieniu
  vec3 out_ = inverseTransformDirection(normal, viewMatrix);
  vec4 lit = texture2D(uGlowMap, pool + out_.xz * 0.42 / uGlowRect.z);
  float bulb = lit.a / max(0.0001, dot(lit.rgb, vec3(0.3334)));
  float rise = exp(-max(0.0, vSpot.y - bulb - 0.25) * 1.15 - max(0.0, bulb - vSpot.y - 1.3) * 0.7);
  // Sto lampek na jednej działce ma dać jasny ogród, a nie białą plamę
  vec3 pour = lit.rgb / (1.0 + 0.5 * max(lit.r, max(lit.g, lit.b)));
  totalEmissiveRadiance += diffuseColor.rgb * pour * 1.25 * uGlowRect.w * rise * (0.6 + 0.4 * max(0.0, vUp));
}
float shine = vFx.y;
float puddle = uWet * smoothstep(0.7, 0.95, vUp);
vec3 toEye = normalize(vViewPosition);
vec3 mirror = reflect(-toEye, normal);
float high = clamp((inverseTransformDirection(mirror, viewMatrix)).y * 0.5 + 0.5, 0.0, 1.0);
float edge = pow(1.0 - clamp(dot(normal, toEye), 0.0, 1.0), 4.0);
totalEmissiveRadiance += mix(uSkyLow * 0.4, uSkyTop, high) * max(shine * (0.08 + 0.5 * edge), puddle * (0.05 + 0.35 * edge));
`

/** Dokłada do materiału pory roku, wiatr, okna nocą, plamy latarń i połysk. Działa też z kościami i kopiami. */
export function dress(material: MeshStandardMaterial): MeshStandardMaterial {
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, {
      uTime: env.time,
      uBloom: env.bloom,
      // Jasne płatki nocą nie mogą świecić jak neon
      uDusk: env.night,
      uAutumn: env.autumn,
      uBare: env.bare,
      uSnow: env.snow,
      uWind: env.wind,
      uNight: env.night,
      uLate: env.late,
      uBrak: env.brak,
      uWet: env.wet,
      uSkyTop: env.skyTop,
      uSkyLow: env.skyLow,
      uGlowMap: env.glowMap,
      uGlowRect: env.glowRect
    })
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${VERTEX_HEAD}`)
      .replace('#include <project_vertex>', `${VERTEX_BODY}\n#include <project_vertex>`)
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${FRAGMENT_HEAD}`)
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>\ndiffuseColor.rgb *= 1.0 - 0.28 * uWet * smoothstep(0.2, 0.9, vUp) * (1.0 - vFx.y);`
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.22, max(vFx.y, uWet * 0.55 * smoothstep(0.7, 0.95, vUp)));`
      )
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${FRAGMENT_GLOW}`)
  }
  material.customProgramCacheKey = () => 'swiat3d'
  return material
}

/** Materiał świata. Prawie zawsze wystarczy gotowy `WORLD`; własny jest potrzebny tylko, gdy ma zanikać. */
export function worldMaterial(options: {doubleSide?: boolean; transparent?: boolean; opacity?: number} = {}): MeshStandardMaterial {
  return dress(
    new MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.92,
      metalness: 0,
      transparent: options.transparent ?? false,
      opacity: options.opacity ?? 1,
      ...(options.doubleSide ? {side: DoubleSide} : {})
    })
  )
}

export const WORLD = worldMaterial()

/**
 * To samo dla rzeczy podłączonych do gniazdka: ulic, domów i stacji. Gdy burza zabierze prąd, ich okna i neony gasną.
 * Świeci dalej to, co ma `hue: 31`, na przykład ognisko, oraz wszystko z `WORLD`: auta, sygnalizatory i ludzie.
 */
export const SIEC = worldMaterial()
SIEC.defines = {...SIEC.defines, SIEC: ''}
