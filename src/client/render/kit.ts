import {BufferAttribute, BufferGeometry, Color, DoubleSide, MeshLambertMaterial} from 'three'

/**
 * Klocki, z których zbudowany jest cały świat: trójkąty z kolorem w wierzchołkach i jednym wspólnym materiałem.
 * Dzięki temu setki domów i drzew z jednego kawałka mapy sklejają się w jedną siatkę i jedno rysowanie.
 */
export class Shape {
  readonly position: number[] = []
  readonly normal: number[] = []
  readonly color: number[] = []
  /** 1 = okno albo lampa, które świecą po zmroku */
  readonly glow: number[] = []

  get vertices(): number {
    return this.position.length / 3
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
    for (const p of [a, b, c]) {
      this.position.push(p[0], p[1], p[2])
      this.normal.push(nx, ny, nz)
      this.color.push(r, g, bl)
      this.glow.push(glow)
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

  /** Dokłada kopię innego kształtu, obróconą wokół pionu, przeskalowaną i przesuniętą */
  add(s: Shape, x = 0, y = 0, z = 0, turn = 0, scale = 1, tint?: number): this {
    const cos = Math.cos(turn) * scale
    const sin = Math.sin(turn) * scale
    const nc = Math.cos(turn)
    const ns = Math.sin(turn)
    const {position: p, normal: n, color: c, glow: g} = s
    for (let i = 0; i < p.length; i += 3) {
      this.position.push(x + p[i]! * cos + p[i + 2]! * sin, y + p[i + 1]! * scale, z - p[i]! * sin + p[i + 2]! * cos)
      this.normal.push(n[i]! * nc + n[i + 2]! * ns, n[i + 1]!, -n[i]! * ns + n[i + 2]! * nc)
      const k = tint ?? 1
      this.color.push(c[i]! * k, c[i + 1]! * k, c[i + 2]! * k)
    }
    for (const v of g) this.glow.push(v)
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
    geometry.setAttribute('glow', new BufferAttribute(new Uint8Array(this.glow), 1))
    geometry.computeBoundingSphere()
    return geometry
  }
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

/** 0 = dzień, 1 = noc. Wspólne dla wszystkich materiałów świata. */
export const night = {value: 0}

/** Jeden materiał na cały świat; `glow` zapala okna po zmroku */
export function worldMaterial(options: {doubleSide?: boolean; transparent?: boolean; opacity?: number} = {}): MeshLambertMaterial {
  const material = new MeshLambertMaterial({
    vertexColors: true,
    transparent: options.transparent ?? false,
    opacity: options.opacity ?? 1,
    ...(options.doubleSide ? {side: DoubleSide} : {})
  })
  material.onBeforeCompile = shader => {
    shader.uniforms.night = night
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float glow;\nvarying float vGlow;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = glow;')
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float night;\nvarying float vGlow;')
      .replace(
        '#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(1.0, 0.72, 0.3) * vGlow * night * 1.15;'
      )
  }
  material.customProgramCacheKey = () => 'swiat'
  return material
}

export const WORLD = worldMaterial()
