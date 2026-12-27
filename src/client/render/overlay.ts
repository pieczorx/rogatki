import {DoubleSide, Mesh, MeshBasicMaterial, type Scene, type Sprite} from 'three'
import {PLOT} from '../../shared/balance.ts'
import {type Dir, DX, DY, type Point} from '../../shared/geo.ts'
import {isRock, isWater} from '../../shared/worldgen.ts'
import {world} from '../world.ts'
import {Shape, type Vec, worldMaterial} from './kit.ts'
import {label, setLabel, sizeLabel} from './labels.ts'
import {levelOf} from './tracks.ts'

/** Co narysować nad światem, gdy ktoś trzyma narzędzie albo zbliża się do zwrotnicy */
export interface Draft {
  path?: {tiles: readonly Point[]; bad: boolean; badAt?: number}
  tiles?: {at: readonly Point[]; color: string}
  /** Kwadrat pod wskaźnikiem */
  cursor?: {x: number; y: number; size: number; color: string}
  plots?: {free: readonly Point[]; own: readonly Point[]; hover: Point | null; bad: boolean}
  ghost?: {key: string; shape: () => Shape; x: number; y: number; z?: number; turn: number; bad: boolean}
  text?: {x: number; y: number; text: string; bad: boolean}
  ways?: {x: number; y: number; options: readonly Dir[]; chosen: Dir | null}[]
}

const OK = '#ffe14a'
const BAD = '#ff4b3e'
const BRIDGE = '#5ad1ff'
const TUNNEL = '#c79bff'
const CROSSING = '#ff9a3c'

const FLAT = new MeshBasicMaterial({vertexColors: true, transparent: true, opacity: 0.82, depthTest: false, fog: false, side: DoubleSide})
const GHOST_OK = worldMaterial({transparent: true, opacity: 0.72})
const GHOST_BAD = worldMaterial({transparent: true, opacity: 0.72})
GHOST_BAD.color.set('#ff8a80')

const height = (x: number, y: number): number => Math.max(levelOf(x, y), -0.05) + 0.16

export class Overlay {
  readonly #scene: Scene
  readonly #mesh = new Mesh(undefined, FLAT)
  #ghost: Mesh | null = null
  #ghostKey = ''
  #key = ''
  #label: Sprite | null = null

  constructor(scene: Scene) {
    this.#scene = scene
    this.#mesh.renderOrder = 4
    this.#mesh.frustumCulled = false
    this.#mesh.visible = false
    scene.add(this.#mesh)
  }

  show(d: Draft | null, grow: number, time: number): void {
    this.#text(d?.text, grow)
    this.#put(d?.ghost, time)
    const key = d ? JSON.stringify([d.path, d.tiles, d.cursor, d.plots, d.ways]) : ''
    if (key === this.#key) return
    this.#key = key
    const s = new Shape()
    if (d) this.#draw(s, d)
    this.#mesh.geometry.dispose()
    this.#mesh.visible = s.vertices > 0
    if (s.vertices) this.#mesh.geometry = s.build()
  }

  #text(t: Draft['text'], grow: number): void {
    if (!t) {
      if (this.#label) this.#label.visible = false
      return
    }
    if (!this.#label) {
      this.#label = label(t.text, 'krzyk')
      this.#label.material.depthTest = false
      this.#label.renderOrder = 9
      this.#scene.add(this.#label)
    }
    this.#label.visible = true
    setLabel(this.#label, t.text, t.bad ? 'strata' : 'krzyk')
    sizeLabel(this.#label, grow)
    this.#label.position.set(t.x + 0.5, height(t.x, t.y) + 0.9 + grow * 0.5, t.y + 0.5)
  }

  #put(g: Draft['ghost'], time: number): void {
    if (!g) {
      if (this.#ghost) this.#ghost.visible = false
      return
    }
    if (!this.#ghost || this.#ghostKey !== g.key) {
      if (this.#ghost) {
        this.#scene.remove(this.#ghost)
        this.#ghost.geometry.dispose()
      }
      this.#ghost = new Mesh(g.shape().build(), GHOST_OK)
      this.#ghost.renderOrder = 4
      this.#ghostKey = g.key
      this.#scene.add(this.#ghost)
    }
    this.#ghost.visible = true
    this.#ghost.material = g.bad ? GHOST_BAD : GHOST_OK
    this.#ghost.position.set(g.x, (g.z ?? world.ground(g.x, g.y)) + 0.05 + Math.abs(Math.sin(time / 260)) * 0.07, g.y)
    this.#ghost.rotation.y = g.turn
  }

  #draw(s: Shape, d: Draft): void {
    if (d.plots) {
      const plot = (p: Point, color: string, inset: number): void => this.#frame(s, p.x * PLOT, p.y * PLOT, PLOT, color, inset)
      for (const p of d.plots.free) plot(p, '#ffffff', 0.35)
      for (const p of d.plots.own) plot(p, '#6ee08a', 0.12)
      if (d.plots.hover) plot(d.plots.hover, d.plots.bad ? BAD : OK, 0.05)
    }
    if (d.cursor) this.#frame(s, d.cursor.x, d.cursor.y, d.cursor.size, d.cursor.color, 0.03)
    if (d.tiles) for (const p of d.tiles.at) this.#frame(s, p.x, p.y, 1, d.tiles.color, 0.1)
    if (d.path) this.#path(s, d.path)
    for (const w of d.ways ?? []) {
      for (const o of w.options) if (o !== w.chosen) this.#arrow(s, w.x, w.y, o, '#ffffff', 0.62)
      if (w.chosen !== null) this.#arrow(s, w.x, w.y, w.chosen, OK, 1)
    }
  }

  /** Ramka z czterech listew, bo pełny kwadrat zasłaniałby to, co pod spodem */
  #frame(s: Shape, x: number, y: number, size: number, color: string, inset: number): void {
    const a = inset
    const b = size - inset
    const w = size > 2 ? 0.13 : 0.08
    const at = (px: number, py: number): Vec => [x + px, Math.max(-0.1, world.ground(x + px, y + py)) + 0.12, y + py]
    const bar = (x0: number, y0: number, x1: number, y1: number): void => void s.quad(at(x0, y0), at(x0, y1), at(x1, y1), at(x1, y0), color)
    bar(a, a, b, a + w)
    bar(a, b - w, b, b)
    bar(a, a + w, a + w, b - w)
    bar(b - w, a + w, b, b - w)
  }

  #path(s: Shape, {tiles, bad, badAt}: NonNullable<Draft['path']>): void {
    const wide = 0.17
    tiles.forEach((p, i) => {
      const kind = world.kind(p.x, p.y)
      const color =
        bad && (badAt === undefined || i >= badAt)
          ? BAD
          : world.road(p.x, p.y)
            ? CROSSING
            : isWater(kind)
              ? BRIDGE
              : isRock(kind)
                ? TUNNEL
                : OK
      const h = height(p.x, p.y)
      const cx = p.x + 0.5
      const cy = p.y + 0.5
      const next = tiles[i + 1]
      if (next) {
        const dx = next.x - p.x
        const dy = next.y - p.y
        const l = Math.hypot(dx, dy)
        const nx = (-dy / l) * wide
        const ny = (dx / l) * wide
        const h2 = height(next.x, next.y)
        const ax = cx + (dx / l) * 0.1
        const ay = cy + (dy / l) * 0.1
        const bx = cx + dx * 0.93
        const by = cy + dy * 0.93
        s.quad([ax - nx, h, ay - ny], [ax + nx, h, ay + ny], [bx + nx, h2, by + ny], [bx - nx, h2, by - ny], color)
      }
      if (i && next) return
      // Krążki na obu końcach mówią, skąd i dokąd
      for (let k = 0; k < 10; k++) {
        const a0 = (k / 10) * Math.PI * 2
        const a1 = ((k + 1) / 10) * Math.PI * 2
        s.tri(
          [cx, h + 0.01, cy],
          [cx + Math.sin(a0) * 0.36, h + 0.01, cy + Math.cos(a0) * 0.36],
          [cx + Math.sin(a1) * 0.36, h + 0.01, cy + Math.cos(a1) * 0.36],
          color
        )
      }
    })
  }

  #arrow(s: Shape, x: number, y: number, d: Dir, color: string, size: number): void {
    const l = Math.hypot(DX[d], DY[d])
    const ux = DX[d] / l
    const uy = DY[d] / l
    const h = height(x, y) + 0.22
    const at = (f: number, r: number): Vec => [x + 0.5 + ux * f - uy * r, h, y + 0.5 + uy * f + ux * r]
    const w = 0.13 * size
    s.quad(at(0.3, -w), at(0.3, w), at(1, w), at(1, -w), color)
    s.tri(at(1, -w * 2.6), at(1, w * 2.6), at(1.55, 0), color)
  }
}
