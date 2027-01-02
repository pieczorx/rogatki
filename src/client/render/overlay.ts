import {BufferAttribute, BufferGeometry, DoubleSide, Mesh, type MeshStandardMaterial, type Scene, ShaderMaterial, type Sprite} from 'three'
import {PLOT} from '../../shared/balance.ts'
import {type Dir, DX, DY, isDiagonal, opposite, type Point, UX, UY} from '../../shared/geo.ts'
import {SpisWiaduktow, type Wiadukt} from '../../shared/wiadukty.ts'
import {isRock, isWater} from '../../shared/worldgen.ts'
import {type BuildTool, ui} from '../state.ts'
import {world} from '../world.ts'
import {rgb, type Shape, type Vec, worldMaterial} from './kit.ts'
import {label, setLabel, sizeLabel} from './labels.ts'
import {beside, centreLine, cut, evenly, type Knot, knotAt, lengthOf} from './line.ts'
import {TUBE, VAULT} from './models/portals.ts'
import {CARRIER, GAUGE} from './models/rails.ts'
import {type Duchy, Rzedy} from './rzad.ts'
import {zapowiedz} from './shadery.ts'
import {levelOf} from './tracks.ts'
import {osWiaduktu} from './wiadukty.ts'

/** Co narysować nad światem, gdy ktoś trzyma narzędzie albo zbliża się do zwrotnicy */
export interface Draft {
  /** `wiadukty`: te, które dopiero staną na tej trasie, `drut`: razem z torem powstanie trakcja */
  path?: {tiles: readonly Point[]; bad: boolean; badAt?: number; wiadukty?: readonly Wiadukt[]; drut?: boolean}
  /** Drugi tor, który powstanie razem z tym pierwszym */
  obok?: {tiles: readonly Point[]; bad: boolean; drut?: boolean}
  tiles?: {at: readonly Point[]; color: string}
  /** Pola, o których trzeba uprzedzić: zbuduje się, ale coś tu będzie inaczej, niż się wydaje */
  uwagi?: readonly Point[]
  /** Pola, na których nowy tor zrośnie się z leżącym */
  zlacza?: readonly Point[]
  /** Kwadrat pod wskaźnikiem */
  cursor?: {x: number; y: number; size: number; color: string}
  plots?: {free: readonly Point[]; own: readonly Point[]; hover: Point | null; bad: boolean}
  /** Obrys budynku; `solid: false` to przejazd pod spodem */
  area?: {
    cells: readonly {x: number; y: number; solid: boolean}[]
    color: string
    /** `water`: tył idzie do wody, więc fale pokazują, z której strony ma być */
    front?: {x: number; y: number; size: number; dir: Dir; water?: boolean}
  }
  /** Rogi pól, które zabiera droga na skos; `d` mówi, który róg */
  rogi?: readonly {x: number; y: number; d: Dir}[]
  /** Małe metki z ceną */
  tags?: readonly {x: number; y: number; text: string}[]
  ghost?: {key: string; shape: () => Shape; x: number; y: number; z?: number; turn: number; bad: boolean; ring?: number; still?: boolean}
  /** Cały ciąg takich samych rzeczy, na przykład płot z furtką */
  rzad?: Duchy[]
  text?: {x: number; y: number; text: string; bad: boolean}
  ways?: {x: number; y: number; options: readonly Dir[]; chosen: Dir | null}[]
  /** Z tylu pól ludzie przyjdą na przystanek */
  reach?: {x: number; y: number; r: number; good: boolean; homes: readonly {x: number; y: number; size: number}[]}
  /** Działki, o które powiększy się miejscowość albo od których zacznie się nowa */
  gains?: readonly Point[]
}

const OK = '#ffd92e'
const BAD = '#ff4433'
const BRIDGE = '#3fc6ff'
const TUNNEL = '#b88cff'
const CROSSING = '#ff9328'
const PALE = '#fffbe8'
const LINK = '#4fe07a'

/** Jak miga dana ścianka: nic, płynące strzałki, mrówki na ramce, rozchodzące się kręgi, podskok */
const STILL = 0
const ARROWS = 1
const ANTS = 2
const RINGS = 3
const HOP = 4

/** Rysunek technika na świecie: świeci, płynie i nie chowa się za górą, bo tunel też trzeba umieć zaplanować */
const INK = new ShaderMaterial({
  transparent: true,
  depthTest: false,
  depthWrite: false,
  side: DoubleSide,
  uniforms: {uTime: {value: 0}},
  vertexShader: /* glsl */ `
    attribute vec4 paint;
    attribute vec3 flow;
    uniform float uTime;
    varying vec4 vPaint;
    varying vec3 vFlow;
    void main() {
      vPaint = paint;
      vFlow = flow;
      vec3 p = position;
      if (flow.z > ${HOP - 0.5}) p.y += abs(sin(uTime * 3.4)) * 0.16;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
    }`,
  fragmentShader: /* glsl */ `
    uniform float uTime;
    varying vec4 vPaint;
    varying vec3 vFlow;
    void main() {
      vec4 c = vPaint;
      if (vFlow.z > 0.5 && vFlow.z < 1.5) {
        // Szewrony płyną od początku do końca trasy
        float at = fract((vFlow.x + abs(vFlow.y) * 0.24) * 1.25 - uTime * 1.5);
        float mark = smoothstep(0.0, 0.05, at) * smoothstep(0.42, 0.37, at) * smoothstep(1.0, 0.9, abs(vFlow.y));
        c = mix(c, vec4(mix(c.rgb, vec3(1.0), 0.55), 0.85), mark);
      } else if (vFlow.z > 1.5 && vFlow.z < 2.5) {
        float at = fract(vFlow.x * 2.2 - uTime * 0.9);
        c.a *= mix(0.25, 1.0, smoothstep(0.0, 0.06, at) * smoothstep(0.66, 0.6, at));
      } else if (vFlow.z > 2.5 && vFlow.z < 3.5) {
        float at = fract(vFlow.x * 1.5 - uTime * 0.8);
        c.a *= smoothstep(0.0, 0.1, at) * smoothstep(0.5, 0.35, at) * (1.0 - vFlow.x);
      }
      gl_FragColor = vec4(c.rgb * 1.25, c.a);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
})

/** Zbiera trójkąty; kolejność dopisywania to kolejność malowania, bo głębi tu nie ma */
class Ink {
  readonly position: number[] = []
  readonly paint: number[] = []
  readonly flow: number[] = []

  #put(p: Vec, c: readonly [number, number, number], alpha: number, f: Vec): void {
    this.position.push(p[0], p[1], p[2])
    this.paint.push(c[0], c[1], c[2], alpha)
    this.flow.push(f[0], f[1], f[2])
  }

  tri(a: Vec, b: Vec, c: Vec, color: string, alpha = 1, mode = STILL, fa: Vec = [0, 0, mode], fb = fa, fc = fa): void {
    const paint = rgb(color)
    this.#put(a, paint, alpha, fa)
    this.#put(b, paint, alpha, fb)
    this.#put(c, paint, alpha, fc)
  }

  quad(a: Vec, b: Vec, c: Vec, d: Vec, color: string, alpha = 1, mode = STILL, f?: readonly [Vec, Vec, Vec, Vec]): void {
    this.tri(a, b, c, color, alpha, mode, f?.[0], f?.[1], f?.[2])
    this.tri(a, c, d, color, alpha, mode, f?.[0], f?.[2], f?.[3])
  }

  /** Pręt o przekroju krzyża: z każdej strony wygląda na belkę, a to tylko dwa paski */
  rod(a: Vec, b: Vec, r: number, color: string, alpha = 1): void {
    for (const [dx, dz] of [
      [r, 0],
      [0, r]
    ] as const)
      this.quad(
        [a[0] - dx, a[1], a[2] - dz],
        [a[0] + dx, a[1], a[2] + dz],
        [b[0] + dx, b[1], b[2] + dz],
        [b[0] - dx, b[1], b[2] - dz],
        color,
        alpha
      )
    if (Math.hypot(a[0] - b[0], a[2] - b[2]) > 0.02)
      this.quad([a[0], a[1] - r, a[2]], [a[0], a[1] + r, a[2]], [b[0], b[1] + r, b[2]], [b[0], b[1] - r, b[2]], color, alpha)
  }

  build(): BufferGeometry {
    return new BufferGeometry()
      .setAttribute('position', new BufferAttribute(new Float32Array(this.position), 3))
      .setAttribute('paint', new BufferAttribute(new Float32Array(this.paint), 4))
      .setAttribute('flow', new BufferAttribute(new Float32Array(this.flow), 3))
  }
}

const sweepTime = {value: 0}
/** Duch budynku: przez model przesuwa się jasna linia, jak światło kserokopiarki */
function ghostly(tint: string): MeshStandardMaterial {
  const material = worldMaterial({transparent: true, opacity: 0.84})
  material.color.set(tint)
  const before = material.onBeforeCompile
  material.onBeforeCompile = (shader, renderer) => {
    before.call(material, shader, renderer)
    shader.uniforms.uSweep = sweepTime
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uSweep;').replace(
      '#include <opaque_fragment>',
      `float scan = fract(vSpot.y * 0.55 - uSweep * 0.45);
        outgoingLight += diffuseColor.rgb * 0.12 + vec3(0.9, 0.95, 1.0) * smoothstep(0.93, 1.0, scan) * 0.7;
        #include <opaque_fragment>`
    )
  }
  material.customProgramCacheKey = () => 'swiat3d-duch'
  return material
}
export const GHOST_OK = ghostly('#ffffff')
zapowiedz('duchy', GHOST_OK, 'kopie')
const GHOST_BAD = ghostly('#ff8577')

const height = (x: number, y: number): number => Math.max(levelOf(x, y), -0.05) + 0.16
const directionTo = (a: Point, b: Point): Dir | null => {
  for (let d = 0; d < 8; d++) if (b.x === a.x + DX[d]! && b.y === a.y + DY[d]!) return d as Dir
  return null
}

export class Overlay {
  readonly #scene: Scene
  readonly #mesh = new Mesh(new BufferGeometry(), INK)
  #ghost: Mesh | null = null
  #ghostKey = ''
  #key = ''
  #label: Sprite | null = null
  readonly #tags: Sprite[] = []
  readonly #rzedy: Rzedy

  constructor(scene: Scene) {
    this.#scene = scene
    this.#rzedy = new Rzedy(scene, GHOST_OK, GHOST_BAD)
    this.#mesh.renderOrder = 4
    this.#mesh.frustumCulled = false
    this.#mesh.visible = false
    scene.add(this.#mesh)
  }

  show(d: Draft | null, grow: number, time: number): void {
    INK.uniforms.uTime!.value = sweepTime.value = (time / 1000) % 1000
    this.#text(d?.text, grow)
    this.#price(d?.tags ?? [], grow)
    this.#put(d?.ghost, time)
    this.#rzedy.show(d?.rzad ?? [], time)
    const tool = ui.tool?.kind ?? 'tor'
    const key = d
      ? JSON.stringify([
          d.path,
          d.obok,
          d.tiles,
          d.zlacza,
          d.uwagi,
          d.rogi,
          d.cursor,
          d.plots,
          d.area,
          d.ways,
          d.reach,
          d.gains,
          d.path && tool,
          d.ghost && [d.ghost.x, d.ghost.y, d.ghost.bad]
        ])
      : ''
    if (key === this.#key) return
    this.#key = key
    const ink = new Ink()
    if (d) this.#draw(ink, d, tool)
    this.#mesh.geometry.dispose()
    this.#mesh.visible = ink.position.length > 0
    this.#mesh.geometry = ink.build()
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
    this.#label.position.set(t.x + 0.5, height(Math.floor(t.x), Math.floor(t.y)) + 1.1 + grow * 0.5, t.y + 0.5)
  }

  #price(tags: NonNullable<Draft['tags']>, grow: number): void {
    while (this.#tags.length < tags.length) {
      const made = label('', 'cena')
      this.#tags.push(made)
      this.#scene.add(made)
    }
    for (const [i, sprite] of this.#tags.entries()) {
      const t = tags[i]
      sprite.visible = t !== undefined
      if (!t) continue
      setLabel(sprite, t.text, 'cena')
      sizeLabel(sprite, grow)
      sprite.position.set(t.x, Math.max(0, world.ground(t.x, t.y)) + 0.25, t.y)
    }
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
      this.#ghost.userData.since = time
      this.#ghostKey = g.key
      this.#scene.add(this.#ghost)
    }
    const mesh = this.#ghost
    mesh.visible = true
    mesh.material = g.bad ? GHOST_BAD : GHOST_OK
    mesh.position.set(g.x, (g.z ?? world.ground(g.x, g.y)) + 0.05 + (g.still ? 0 : Math.abs(Math.sin(time / 300)) * 0.06), g.y)
    // Nowy model wyskakuje z ziemi, a ten, którego nie wolno postawić, kręci głową
    const t = g.still ? 1 : Math.min(1, Math.max(0, (time - (mesh.userData.since as number)) / 320))
    const pop = t < 1 ? 1 + Math.sin(t * Math.PI * 1.5) * (1 - t) * 0.6 - (1 - t) ** 2 : 1
    mesh.scale.set(pop, Math.max(0.01, pop), pop)
    mesh.rotation.y = g.turn + (g.bad && !g.still ? Math.sin(time / 70) * 0.025 : 0)
  }

  #draw(s: Ink, d: Draft, tool: BuildTool['kind']): void {
    if (d.reach) this.#reach(s, d.reach)
    if (d.gains) this.#gains(s, d.gains)
    if (d.plots) {
      for (const p of d.plots.free) this.#frame(s, p.x * PLOT, p.y * PLOT, PLOT, PALE, 0.12, 0.07, STILL, 0.05)
      for (const p of d.plots.own) this.#frame(s, p.x * PLOT, p.y * PLOT, PLOT, '#4fe07a', 0.12, 0.16, STILL, 0.08)
      if (d.plots.hover) this.#frame(s, d.plots.hover.x * PLOT, d.plots.hover.y * PLOT, PLOT, d.plots.bad ? BAD : OK, 0.03, 0.3, ANTS)
    }
    if (d.cursor) this.#frame(s, d.cursor.x, d.cursor.y, d.cursor.size, d.cursor.color, 0.03, 0.18, ANTS)
    if (d.tiles) for (const p of d.tiles.at) this.#frame(s, p.x, p.y, 1, d.tiles.color, 0.08, 0.28, ANTS)
    if (d.rogi) this.#rogi(s, d.rogi)
    if (d.area) {
      this.#area(s, d.area)
      // Mały dom zasłania własny obrys, więc znajduje się go po kręgach
      if (d.ghost && !d.ghost.still && d.area.cells.length < 5)
        this.#rings(s, d.ghost.x, world.ground(d.ghost.x, d.ghost.y) + 0.1, d.ghost.y, 1.7, d.area.color)
    } else if (d.ghost && d.ghost.ring !== 0)
      this.#rings(s, d.ghost.x, world.ground(d.ghost.x, d.ghost.y) + 0.1, d.ghost.y, d.ghost.ring ?? 1.5, d.ghost.bad ? BAD : OK)
    if (d.obok) this.#path(s, d.obok, tool, false)
    if (d.path) this.#path(s, d.path, tool)
    for (const p of d.zlacza ?? []) {
      this.#frame(s, p.x, p.y, 1, LINK, 0.14, 0.4)
      this.#rings(s, p.x + 0.5, height(p.x, p.y), p.y + 0.5, 1.15, LINK)
    }
    for (const p of d.uwagi ?? []) {
      this.#frame(s, p.x, p.y, 1, CROSSING, 0.05, 0.45, ANTS, 0.12)
      this.#rings(s, p.x + 0.5, height(p.x, p.y), p.y + 0.5, 1.15, CROSSING)
      warning(s, p)
    }
    for (const w of d.ways ?? []) {
      for (const o of w.options) if (o !== w.chosen) this.#arrow(s, w.x, w.y, o, '#ffffff', 0.72)
      if (w.chosen !== null) this.#arrow(s, w.x, w.y, w.chosen, OK, 1)
    }
  }

  /** Pola ścięte przez drogę na skos: zamalowany róg, który do niej należy, i blada reszta */
  #rogi(s: Ink, rogi: NonNullable<Draft['rogi']>): void {
    for (const {x, y, d} of rogi) {
      // Od środka pola w stronę rogu: w poziomie `u`, w pionie `v`
      const at = (u: number, v: number): Vec => {
        const [px, py] = [x + 0.5 + DX[d] * (0.5 - u), y + 0.5 + DY[d] * (0.5 - v)]
        return [px, Math.max(-0.12, world.ground(px, py)) + 0.1, py]
      }
      const [n, w] = [Math.SQRT1_2, 0.07]
      s.quad(at(1, 1), at(1, 0), at(0, 0), at(0, 1), CROSSING, 0.1)
      s.tri(at(0, 0), at(n, 0), at(0, n), CROSSING, 0.5)
      const biegnie: [Vec, Vec, Vec, Vec] = [
        [0, 0, ANTS],
        [1, 0, ANTS],
        [1, 0, ANTS],
        [0, 0, ANTS]
      ]
      s.quad(at(n, 0), at(0, n), at(0, n + w), at(n + w, 0), CROSSING, 1, ANTS, biegnie)
    }
  }

  /** Ramka po ziemi, która układa się na wybojach, i lekko zabarwiony środek */
  #frame(
    s: Ink,
    x: number,
    y: number,
    size: number,
    color: string,
    inset: number,
    fill: number,
    mode = STILL,
    w = size > 2 ? 0.14 : 0.085
  ): void {
    const [a, b] = [inset, size - inset]
    const at = (px: number, py: number): Vec => [x + px, Math.max(-0.12, world.ground(x + px, y + py)) + 0.1, y + py]
    const cells = Math.max(1, Math.round(size))
    const step = (b - a) / cells
    for (let i = 0; i < cells; i++)
      for (let k = 0; k < cells; k++) {
        const [x0, y0] = [a + i * step, a + k * step]
        s.quad(at(x0, y0), at(x0 + step, y0), at(x0 + step, y0 + step), at(x0, y0 + step), color, fill)
      }
    const corners: readonly (readonly [number, number])[] = [
      [a, a],
      [b, a],
      [b, b],
      [a, b]
    ]
    let run = 0
    for (let i = 0; i < 4; i++) {
      const [p, q] = [corners[i]!, corners[(i + 1) % 4]!]
      const [ux, uy] = [Math.sign(q[0] - p[0]), Math.sign(q[1] - p[1])]
      for (let k = 0; k < cells; k++) {
        const [px, py] = [p[0] + ux * step * k, p[1] + uy * step * k]
        const [qx, qy] = [px + ux * step, py + uy * step]
        // Do środka kwadratu jest zawsze w prawo od kierunku obchodzenia
        const [nx, ny] = [-uy * w, ux * w]
        const [f0, f1]: Vec[] = [
          [run, 0, mode],
          [run + step, 0, mode]
        ]
        s.quad(at(px, py), at(qx, qy), at(qx + nx, qy + ny), at(px + nx, py + ny), color, 0.95, mode, [f0!, f1!, f1!, f0!])
        run += step
      }
    }
  }

  /** Rzut budynku: wypełnione ściany, blade przejazdy, płynąca obwódka i strzałka od strony wejścia */
  #area(s: Ink, {cells, color, front}: NonNullable<Draft['area']>): void {
    const at = (x: number, y: number): Vec => [x, Math.max(-0.12, world.ground(x, y)) + 0.11, y]
    const inside = new Set(cells.map(c => `${c.x},${c.y}`))
    const naSkos = front !== undefined && isDiagonal(front.dir)
    let run = 0
    for (const c of naSkos ? [] : cells) {
      s.quad(at(c.x, c.y), at(c.x + 1, c.y), at(c.x + 1, c.y + 1), at(c.x, c.y + 1), color, c.solid ? 0.34 : 0.1)
      for (const [dx, dy, ax, ay, bx, by] of [
        [0, -1, 0, 0, 1, 0],
        [1, 0, 1, 0, 1, 1],
        [0, 1, 1, 1, 0, 1],
        [-1, 0, 0, 1, 0, 0]
      ] as const) {
        if (inside.has(`${c.x + dx},${c.y + dy}`)) continue
        const w = 0.1
        const [px, py, qx, qy] = [c.x + ax, c.y + ay, c.x + bx, c.y + by]
        const [f0, f1]: Vec[] = [
          [run, 0, ANTS],
          [run + 1, 0, ANTS]
        ]
        s.quad(at(px, py), at(qx, qy), at(qx - dx * w, qy - dy * w), at(px - dx * w, py - dy * w), color, 1, ANTS, [f0!, f1!, f1!, f0!])
        run++
      }
    }
    if (!front) return
    // Strzałka przed progiem: po niej widać, dokąd patrzy front, zanim jeszcze rozpozna się model
    const [ux, uy] = [UX[front.dir]!, UY[front.dir]!]
    if (naSkos) {
      const pol = front.size / 2 - 0.01
      const rog = (f: number, r: number): Vec =>
        at(front.x + front.size / 2 + ux * f - uy * r, front.y + front.size / 2 + uy * f + ux * r)
      const rogi = (b: number): readonly [Vec, Vec, Vec, Vec] => [rog(b, -b), rog(b, b), rog(-b, b), rog(-b, -b)]
      const [za, w] = [rogi(pol), rogi(pol - 0.1)]
      s.quad(...za, color, 0.34)
      for (let i = 0; i < 4; i++) {
        const k = (i + 1) % 4
        const [f0, f1]: Vec[] = [
          [i, 0, ANTS],
          [i + 1, 0, ANTS]
        ]
        s.quad(za[i]!, za[k]!, w[k]!, w[i]!, color, 1, ANTS, [f0!, f1!, f1!, f0!])
      }
    }
    const [mx, my] = [front.x + front.size / 2 + (ux * front.size) / 2, front.y + front.size / 2 + (uy * front.size) / 2]
    const tip = (f: number, r: number): Vec => at(mx + ux * f - uy * r, my + uy * f + ux * r)
    s.tri(tip(0.16, -0.3), tip(0.16, 0.3), tip(0.62, 0), color, 0.95)
    if (!front.water) return
    const wave = (f: number, r: number): Vec => tip(-front.size - f, r)
    for (let row = 0; row < 3; row++) {
      const half = Math.max(0.75, (front.size - row * 0.6) / 2)
      const n = Math.round(half * 8)
      const bend = (r: number): number => 0.35 + row * 0.36 + Math.cos(r * Math.PI * 2) * 0.07
      for (const [grow, c, alpha] of [
        [0.035, '#1a2c4d', 0.55],
        [0, BRIDGE, 0.95 - row * 0.2]
      ] as const) {
        for (let i = 0; i < n; i++) {
          const [a, b] = [-half + (i * 2 * half) / n, -half + ((i + 1) * 2 * half) / n]
          const [p, q, w] = [bend(a), bend(b), 0.09 + grow]
          s.quad(wave(p - grow, a), wave(q - grow, b), wave(q + w, b), wave(p + w, a), c, alpha)
        }
      }
    }
  }

  /** Koło po ziemi, z którego ludzie przyjdą na przystanek, i obrys każdego domu, który na nim skorzysta */
  #reach(s: Ink, {x, y, r, good, homes}: NonNullable<Draft['reach']>): void {
    const color = good ? '#4fe07a' : BAD
    const at = (a: number, far: number): Vec => {
      const [px, py] = [x + Math.cos(a) * far, y + Math.sin(a) * far]
      return [px, Math.max(-0.12, world.ground(px, py)) + 0.1, py]
    }
    const n = Math.round(r * 7)
    const step = (Math.PI * 2) / n
    const rings = Math.round(r / 2)
    for (let i = 0; i < n; i++) {
      const [a, b] = [i * step, (i + 1) * step]
      // Pasami, żeby koło kładło się na pagórkach, zamiast je przecinać
      for (let k = 0; k < rings; k++) {
        const [near, far] = [(k / rings) * r, ((k + 1) / rings) * r]
        // Brzeg jest mocniejszy: z bliska koło nie mieści się na ekranie i poznaje się je po samym zabarwieniu
        s.quad(at(a, near), at(b, near), at(b, far), at(a, far), color, 0.13 + 0.2 * (k / rings) ** 2)
      }
      const [f0, f1]: Vec[] = [
        [a * r, 0, ANTS],
        [b * r, 0, ANTS]
      ]
      s.quad(at(a, r - 0.3), at(b, r - 0.3), at(b, r), at(a, r), color, 1, ANTS, [f0!, f1!, f1!, f0!])
    }
    for (const h of homes) this.#frame(s, h.x, h.y, h.size, color, -0.08, 0.3, STILL, 0.16)
  }

  /** Obwódka wokół działek, które dojdą do miejscowości */
  #gains(s: Ink, plots: readonly Point[]): void {
    const inside = new Set(plots.map(p => `${p.x},${p.y}`))
    const at = (x: number, y: number): Vec => [x, Math.max(-0.12, world.ground(x, y)) + 0.1, y]
    for (const p of plots) {
      const [x, y] = [p.x * PLOT, p.y * PLOT]
      for (let i = 0; i < PLOT * PLOT; i++) {
        const [px, py] = [x + (i % PLOT), y + Math.floor(i / PLOT)]
        s.quad(at(px, py), at(px + 1, py), at(px + 1, py + 1), at(px, py + 1), '#7de3ff', 0.16)
      }
      for (const [dx, dy, ax, ay, bx, by] of [
        [0, -1, 0, 0, 1, 0],
        [1, 0, 1, 0, 1, 1],
        [0, 1, 1, 1, 0, 1],
        [-1, 0, 0, 1, 0, 0]
      ] as const) {
        if (inside.has(`${p.x + dx},${p.y + dy}`)) continue
        for (let i = 0; i < PLOT; i++) {
          const [ux, uy] = [bx - ax, by - ay]
          const [qx, qy] = [x + ax * PLOT + ux * i, y + ay * PLOT + uy * i]
          const w = 0.12
          const [f0, f1]: Vec[] = [
            [i, 0, ANTS],
            [i + 1, 0, ANTS]
          ]
          s.quad(
            at(qx, qy),
            at(qx + ux, qy + uy),
            at(qx + ux - dx * w, qy + uy - dy * w),
            at(qx - dx * w, qy - dy * w),
            '#7de3ff',
            0.95,
            ANTS,
            [f0!, f1!, f1!, f0!]
          )
        }
      }
    }
  }

  /** Kręgi rozchodzące się po ziemi */
  #rings(s: Ink, x: number, h: number, y: number, r: number, color: string): void {
    const n = 20
    for (let i = 0; i < n; i++) {
      const [a, b] = [(i / n) * Math.PI * 2, ((i + 1) / n) * Math.PI * 2]
      s.tri(
        [x, h, y],
        [x + Math.cos(a) * r, h, y + Math.sin(a) * r],
        [x + Math.cos(b) * r, h, y + Math.sin(b) * r],
        color,
        0.95,
        RINGS,
        [0, 0, RINGS],
        [1, 0, RINGS],
        [1, 0, RINGS]
      )
    }
  }

  /** Podskakująca pinezka na końcu trasy */
  #pin(s: Ink, x: number, h: number, y: number, color: string): void {
    const n = 6
    const at = (i: number, r: number, up: number): Vec => [
      x + Math.cos((i / n) * Math.PI * 2) * r,
      h + up,
      y + Math.sin((i / n) * Math.PI * 2) * r
    ]
    for (let i = 0; i < n; i++) {
      const dark = i % 2 ? color : PALE
      s.tri(at(i, 0.17, 0.62), at(i + 1, 0.17, 0.62), [x, h + 0.22, y], color, 0.95, HOP)
      s.tri(at(i, 0.17, 0.62), at(i + 1, 0.17, 0.62), [x, h + 0.72, y], dark, 0.95, HOP)
    }
  }

  /** `konce`: czy zaznaczyć, gdzie ta trasa się zaczyna i dokąd prowadzi */
  #path(s: Ink, {tiles, bad, badAt, wiadukty = [], drut}: NonNullable<Draft['path']>, tool: BuildTool['kind'], konce = true): void {
    const road = tool === 'droga'
    const siec = tool === 'siec'
    const wire = tool === 'trakcja' || siec || drut
    const nowe = new SpisWiaduktow()
    for (const [i, w] of wiadukty.entries()) nowe.add({...w, id: i + 1})
    /** Oś toru albo drogi na wiadukcie, nowym albo już stojącym, jeśli ta trasa biegnie nim górą */
    const naGorze = (p: Point, d: Dir): Knot[] | null => {
      const at = nowe.na(p.x, p.y) ?? world.wiadukt(p.x, p.y)
      if (siec || !at || ((at.w.dir ^ d) & 3) !== 0) return null
      const line = osWiaduktu(at.w, at.i, at.i + 1)
      return at.w.dir === d ? line : line.reverse().map(turnBack)
    }
    const half = road ? 0.44 : 0.29
    let run = 0
    // Najpierw podpory i pasy, potem szczegóły: szyny mają leżeć na wierzchu
    const lines = tiles.map((p, i) => {
      const [before, after] = [tiles[i - 1], tiles[i + 1]]
      const from = before ? directionTo(p, before) : null
      const to = after ? directionTo(p, after) : null
      if (from === null && to === null) return null
      const wGorze = naGorze(p, to ?? opposite(from!))
      const line =
        wGorze ??
        (to === null ? centreLine(p.x, p.y, null, from!, levelOf).reverse().map(turnBack) : centreLine(p.x, p.y, from, to, levelOf))
      const kind = world.kind(p.x, p.y)
      const color =
        bad && (badAt === undefined || i >= badAt)
          ? BAD
          : wGorze
            ? BRIDGE
            : (road || siec ? world.naZiemi('rail', p.x, p.y) : world.road(p.x, p.y))
              ? CROSSING
              : isWater(kind)
                ? BRIDGE
                : isRock(kind)
                  ? TUNNEL
                  : OK
      return {p, line: line.length < 3 ? cut(line, 2) : line, color, water: !wGorze && isWater(kind), rock: isRock(kind)}
    })
    for (const l of lines) if (l?.water) piers(s, l.line, l.color)
    for (const l of lines) {
      if (!l) continue
      for (let i = 1; i < l.line.length; i++) {
        const [a, b] = [l.line[i - 1]!, l.line[i]!]
        const next = run + Math.hypot(b.x - a.x, b.z - a.z)
        const f = (at: number, side: number): Vec => [at, side, ARROWS]
        s.quad(beside(a, -half, 0.13), beside(a, half, 0.13), beside(b, half, 0.13), beside(b, -half, 0.13), l.color, 0.42, ARROWS, [
          f(run, -1),
          f(run, 1),
          f(next, 1),
          f(next, -1)
        ])
        run = next
      }
    }
    for (const l of lines) {
      if (!l) continue
      if (road) edges(s, l.line, half - 0.03, 0.05, l.color)
      else {
        if (!wire)
          for (const k of evenly(l.line, 0.25))
            s.quad(
              beside(k, -0.25, 0.15, -0.035),
              beside(k, 0.25, 0.15, -0.035),
              beside(k, 0.25, 0.15, 0.035),
              beside(k, -0.25, 0.15, 0.035),
              PALE,
              0.6
            )
        edges(s, l.line, GAUGE, 0.034, l.color)
      }
      if (l.rock) hoops(s, l.line, l.color)
      if (wire) {
        const k = knotAt(l.line, lengthOf(l.line) / 2)
        s.rod(beside(k, 0.43, 0), beside(k, 0.43, CARRIER.high), 0.022, l.color, 0.9)
        s.rod(beside(k, 0.43, CARRIER.high - 0.08), beside(k, 0, CARRIER.high - 0.08), 0.014, l.color, 0.9)
        for (let i = 1; i < l.line.length; i++)
          s.rod(beside(l.line[i - 1]!, 0, CARRIER.high - 0.1), beside(l.line[i]!, 0, CARRIER.high - 0.1), 0.016, PALE, 0.95)
      }
      if (l.color === CROSSING) warning(s, l.p)
    }
    const [first, last] = [tiles[0], tiles.at(-1)]
    if (!first || !last || !konce) return
    const color = bad ? BAD : OK
    this.#rings(s, first.x + 0.5, height(first.x, first.y), first.y + 0.5, 0.75, color)
    if (last !== first) this.#rings(s, last.x + 0.5, height(last.x, last.y), last.y + 0.5, 0.75, color)
    this.#pin(s, last.x + 0.5, height(last.x, last.y), last.y + 0.5, color)
  }

  /** Strzałka na rozjeździe: wygięta do góry, żeby było ją widać też zza pociągu */
  #arrow(s: Ink, x: number, y: number, d: Dir, color: string, size: number): void {
    const l = Math.hypot(DX[d], DY[d])
    const [ux, uy] = [DX[d] / l, DY[d] / l]
    const h = height(x, y) + 0.16
    const lift = (f: number): number => h + Math.sin(Math.min(1, f / 1.6) * Math.PI) * 0.16
    const at = (f: number, r: number, down = 0): Vec => [x + 0.5 + ux * f - uy * r, lift(f) - down, y + 0.5 + uy * f + ux * r]
    const w = 0.14 * size
    const cells = 5
    for (const [grow, down, c, alpha] of [
      [0.05, 0.02, '#1a2c4d', 0.75],
      [0, 0, color, 0.95]
    ] as const) {
      for (let i = 0; i < cells; i++) {
        const [a, b] = [0.28 + (i / cells) * 0.76, 0.28 + ((i + 1) / cells) * 0.76]
        const mode = grow || size < 1 ? STILL : ARROWS
        s.quad(
          at(a - (i ? 0 : grow), -w - grow, down),
          at(a - (i ? 0 : grow), w + grow, down),
          at(b, w + grow, down),
          at(b, -w - grow, down),
          c,
          alpha,
          mode,
          [
            [a, -1, mode],
            [a, 1, mode],
            [b, 1, mode],
            [b, -1, mode]
          ]
        )
      }
      s.tri(
        at(1.04 - grow * 0.6, -w * 2.5 - grow * 1.6, down),
        at(1.04 - grow * 0.6, w * 2.5 + grow * 1.6, down),
        at(1.6 + grow * 1.8, 0, down),
        c,
        alpha
      )
    }
  }
}

const turnBack = (k: Knot): Knot => ({...k, nx: -k.nx, nz: -k.nz})

/** Dwie równoległe kreski: szyny albo krawężniki, z ciemną obwódką dla czytelności na śniegu */
function edges(s: Ink, line: readonly Knot[], side: number, wide: number, color: string): void {
  for (const [grow, up, c, alpha] of [
    [0.018, 0.165, '#1a2c4d', 0.55],
    [0, 0.175, color, 1]
  ] as const)
    for (const k of [-side, side])
      for (let i = 1; i < line.length; i++) {
        const [a, b] = [line[i - 1]!, line[i]!]
        const w = wide / 2 + grow
        s.quad(beside(a, k - w, up), beside(a, k + w, up), beside(b, k + w, up), beside(b, k - w, up), c, alpha)
      }
}

/** Filary i łuk pod przyszłym mostem */
function piers(s: Ink, line: readonly Knot[], color: string): void {
  const l = lengthOf(line)
  for (const at of [0, l]) {
    const k = knotAt(line, at)
    for (const side of [-0.3, 0.3]) s.rod(beside(k, side, 0.1), beside(k, side, -0.75), 0.05, color, 0.5)
    s.quad(beside(k, -0.3, 0.1), beside(k, 0.3, 0.1), beside(k, 0.3, -0.75), beside(k, -0.3, -0.75), color, 0.22)
  }
  for (const side of [-0.34, 0.34])
    for (let i = 0; i < 8; i++) {
      const arc = (n: number): Vec => beside(knotAt(line, (n / 8) * l), side, -0.42 + Math.sin((n / 8) * Math.PI) * 0.4)
      const deck = (n: number): Vec => beside(knotAt(line, (n / 8) * l), side, 0.12)
      s.quad(arc(i), arc(i + 1), deck(i + 1), deck(i), color, 0.34)
    }
}

/** Obręcze przyszłego tunelu */
function hoops(s: Ink, line: readonly Knot[], color: string): void {
  const ring: readonly (readonly [number, number])[] = [[TUBE.half, 0.05], ...VAULT, [-TUBE.half, 0.05]]
  for (const k of evenly(line, 0.5))
    for (let i = 1; i < ring.length; i++) {
      const [a, b] = [ring[i - 1]!, ring[i]!]
      s.quad(
        beside(k, a[0], a[1], -0.035),
        beside(k, b[0], b[1], -0.035),
        beside(k, b[0], b[1], 0.035),
        beside(k, a[0], a[1], 0.035),
        color,
        0.85
      )
      s.quad(
        beside(k, a[0], a[1]),
        beside(k, b[0], b[1]),
        beside(k, b[0] * 1.12, b[1] + (b[1] > 0.5 ? 0.05 : 0)),
        beside(k, a[0] * 1.12, a[1] + (a[1] > 0.5 ? 0.05 : 0)),
        PALE,
        0.55
      )
    }
}

/** Krzyż św. Andrzeja nad miejscem, w którym powstanie przejazd */
function warning(s: Ink, p: Point): void {
  const [x, h, y] = [p.x + 0.5, height(p.x, p.y) + 0.75, p.y + 0.5]
  // Ustawiony ukosem do siatki, więc widać go z każdej strony świata
  const at = (a: number, b: number): Vec => [x + a * Math.SQRT1_2, h + b, y - a * Math.SQRT1_2]
  for (const m of [-1, 1])
    for (const [from, to, c] of [
      [-1, 1, '#ffffff'],
      [-1, -0.45, BAD],
      [0.45, 1, BAD]
    ] as const) {
      const point = (t: number, w: number): Vec => at(t * 0.24 + w * 0.5 * m, t * 0.17 * m - w * 0.85)
      s.quad(point(from, -0.04), point(to, -0.04), point(to, 0.04), point(from, 0.04), c, 1, HOP)
    }
}
