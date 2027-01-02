import {
  BufferAttribute,
  BufferGeometry,
  type Camera,
  DynamicDrawUsage,
  Mesh,
  type MeshStandardMaterial,
  type PerspectiveCamera,
  type Scene,
  Vector3
} from 'three'
import {poseAt} from '../../shared/motion.ts'
import {isRock} from '../../shared/worldgen.ts'
import {tunelPod} from '../../shared/gory.ts'
import {szerokaRura} from '../../shared/tunele.ts'
import {ui} from '../state.ts'
import {world} from '../world.ts'
import {rgb, SIEC, WORLD, worldMaterial} from './kit.ts'
import {przygaszaj} from './liscie.ts'
import {RUCHOME} from './ruchome.ts'
import type {Puffs} from './puffs.ts'
import {cutAway, cuts, CUTS, FUNNEL, LINKS, sites} from './tunnel.ts'

// Szyb nad pociągiem wycina się też z drzew i skałek rosnących na górze, inaczej wisiałyby w powietrzu
cutAway(WORLD)
cutAway(SIEC)
cutAway(RUCHOME)
// Drzewo na ulicy i krzak w ogródku są w tych samych materiałach co domy
przygaszaj(WORLD)
przygaszaj(SIEC)

/** Ile punktów ma obrys szybu i ile warstw skały widać na jego ścianie */
const AROUND = 44
const LAYERS = 9
/** Pociągi dalej niż tyle pól od środka uwagi jadą po ciemku */
const SEEN = 30
const STRATA = ['#8f8579', '#a3937c', '#7f766d', '#b39f82', '#94897e', '#c2ab87', '#857b72', '#a99a86', '#9b8f82'].map(rgb)
const EDGE = rgb('#f0d49c')

/** Zamiast numeru pociągu: szyb nad samym graczem, który idzie albo jedzie autem przez tunel */
const ME = -1
/** Dwa bardzo bliskie końce dają okrągły szyb, który nie kręci się na zakrętach */
const ROUND = 0.12

interface Cut {
  train: number | null
  force: number
  mesh: Mesh
  position: Float32Array
  points: {x: number; z: number}[]
  grid: Float32Array
  /** Gdzie szyb wychodził na zbocze klatkę temu */
  tops: Float32Array
}

const columns = AROUND + 1
const quads = AROUND * (LAYERS + 1)

/** Co ile w górę szukamy powierzchni zbocza i gdzie na pewno jest już niebo */
const STEP = 0.55
const CEILING = 13
/** Obrys szybu, po cztery liczby na punkt: miejsce i kierunek na zewnątrz */
const OUTLINE = new Float32Array(AROUND * 4)

/** Obrys kapsuły wokół pociągu: wzdłuż jednego boku, półkole, drugi bok, półkole */
function trace(points: Cut['points']): void {
  const side = AROUND / 2 - 8
  let n = 0
  for (const way of [1, -1]) {
    let [x, z, ux, uz] = [0, 0, 1, 0]
    for (let k = 0; k < side; k++) {
      const t = way > 0 ? k / (side - 1) : 1 - k / (side - 1)
      const f = Math.min(LINKS - 0.0001, t * LINKS)
      const i = Math.floor(f)
      const [a, b] = [points[i]!, points[i + 1]!]
      const l = Math.hypot(b.x - a.x, b.z - a.z) || 1
      ux = (b.x - a.x) / l
      uz = (b.z - a.z) / l
      x = a.x + (b.x - a.x) * (f - i)
      z = a.z + (b.z - a.z) * (f - i)
      OUTLINE[n++] = x
      OUTLINE[n++] = z
      OUTLINE[n++] = -uz * way
      OUTLINE[n++] = ux * way
    }
    const start = Math.atan2(ux * way, -uz * way)
    for (let k = 1; k <= 8; k++) {
      const a = start - (k / 9) * Math.PI
      OUTLINE[n++] = x
      OUTLINE[n++] = z
      OUTLINE[n++] = Math.cos(a)
      OUTLINE[n++] = Math.sin(a)
    }
  }
}

/**
 * Wnętrze góry oglądane z góry: gdy pociąg wjeżdża do tunelu, skała nad nim rozchyla się w stronę kamery,
 * więc widać, dokąd jedzie. Do tego para z kominów i krople ze sklepienia.
 */
export class Cutaway {
  readonly #puffs: Puffs
  readonly #scene: Scene
  readonly #cuts: Cut[] = []
  readonly #eye = new Vector3()
  #inside = true
  #steam = 0
  #frame = 0
  #plants = false
  #drip = 0

  constructor(scene: Scene, puffs: Puffs) {
    this.#puffs = puffs
    this.#scene = scene
    for (let i = 0; i < CUTS; i++) {
      const g = new BufferGeometry()
      const position = new Float32Array(quads * 6 * 3)
      const color = new Float32Array(quads * 6 * 3)
      const normal = new Int8Array(quads * 6 * 3)
      const fx = new Uint8Array(quads * 6 * 4)
      for (let l = 0; l <= LAYERS; l++)
        for (let k = 0; k < AROUND; k++)
          for (let v = 0; v < 6; v++) {
            const at = (l * AROUND + k) * 6 + v
            const c = l === LAYERS ? EDGE : STRATA[(l * 5) % STRATA.length]!
            const tone = 0.92 + ((k * 7 + l * 3) % 5) * 0.035
            color.set([c[0] * tone, c[1] * tone, c[2] * tone], at * 3)
            normal[at * 3 + 1] = 127
            // Skała w przekroju nie łapie śniegu
            fx[at * 4 + 3] = 6 * 32
            if (l === LAYERS) fx[at * 4] = 150
          }
      g.setAttribute('position', new BufferAttribute(position, 3).setUsage(DynamicDrawUsage))
      g.setAttribute('normal', new BufferAttribute(normal, 3, true))
      g.setAttribute('color', new BufferAttribute(color, 3))
      g.setAttribute('fx', new BufferAttribute(fx, 4, true))
      // Własny materiał, bo ten wspólny ma w tym miejscu dziurę
      const mesh = new Mesh(g, worldMaterial({doubleSide: true}))
      mesh.frustumCulled = false
      mesh.visible = false
      mesh.matrixAutoUpdate = false
      scene.add(mesh)
      this.#cuts.push({
        train: null,
        force: 0,
        mesh,
        position,
        points: Array.from({length: LINKS + 1}, () => ({x: 0, z: 0})),
        grid: new Float32Array(columns * (LAYERS + 2) * 3),
        tops: new Float32Array(columns)
      })
    }
    // Położenie kamery zna dopiero rysowanie; pusta siatka podgląda je co klatkę
    const spy = new Mesh(new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(9), 3)), WORLD)
    spy.frustumCulled = false
    spy.onBeforeRender = (_r, _s, camera: Camera) => {
      this.#eye.setFromMatrixPosition(camera.matrixWorld)
      this.#inside = (camera as PerspectiveCamera).fov > 52
    }
    scene.add(spy)
  }

  update(dt: number, focusX: number, focusY: number, self: {x: number; y: number; z: number}): void {
    this.#choose(focusX, focusY, self)
    for (const [i, c] of this.#cuts.entries()) this.#open(c, i, dt, self)
    this.#steam -= dt
    this.#drip -= dt
    if (this.#steam > 0 && this.#drip > 0) return
    for (const site of sites.values()) {
      if (this.#steam <= 0)
        for (const v of site.vents) {
          if (Math.hypot(v.x - focusX, v.z - focusY) > 45) continue
          this.#puffs.add(v.x, v.y, v.z, {
            color: '#eef0f2',
            size: 0.16,
            grow: 3.4,
            life: 2.6,
            vy: 0.55,
            vx: 0.12 + Math.random() * 0.1,
            vz: (Math.random() - 0.5) * 0.12
          })
        }
      if (this.#drip <= 0)
        for (const d of site.drips) {
          if (Math.random() < 0.6 || Math.hypot(d.x - focusX, d.z - focusY) > 7) continue
          this.#puffs.add(d.x, d.y, d.z, {
            color: '#9fd4e6',
            size: 0.022,
            grow: 1.4,
            life: Math.sqrt((2 * (d.y - d.floor)) / 7),
            vy: 0,
            fall: 7
          })
        }
    }
    if (this.#steam <= 0) this.#steam = 0.42
    if (this.#drip <= 0) this.#drip = 0.5
  }

  /** Gracz pod ziemią i najbliższe pociągi, których jakakolwiek część tam jest */
  #choose(focusX: number, focusY: number, self: {x: number; y: number; z: number}): void {
    const wanted: {id: number; far: number}[] = []
    const [tx, ty] = [Math.floor(self.x), Math.floor(self.y)]
    const pod = self.z <= 0.03 && (tunelPod(world, tx, ty) || szerokaRura(world, tx, ty) !== null)
    if (!this.#inside && ui.me?.riding === null && pod)
      wanted.push({id: ME, far: 0})
    if (!this.#inside)
      for (const t of world.moving.values()) {
        const p = poseAt(t.motion, t.lag)
        const far = Math.hypot(p.x - focusX, p.y - focusY)
        if (far > SEEN) continue
        const long = this.#length(t.id)
        let under = false
        for (let i = 0; i <= 4 && !under; i++) {
          const q = poseAt(t.motion, t.lag + (long * i) / 4)
          under = isRock(world.kind(Math.floor(q.x), Math.floor(q.y)))
        }
        if (under) wanted.push({id: t.id, far})
      }
    wanted.sort((a, b) => a.far - b.far)
    const chosen = new Set(wanted.slice(0, CUTS).map(w => w.id))
    for (const c of this.#cuts) if (c.train !== null && !chosen.has(c.train) && c.force <= 0) c.train = null
    for (const id of chosen) {
      if (this.#cuts.some(c => c.train === id)) continue
      const free = this.#cuts.find(c => c.train === null)
      if (!free) continue
      free.train = id
      if (!this.#plants) this.#plants = this.#teachPlants()
      free.tops.fill(CEILING)
    }
    for (const c of this.#cuts) c.mesh.userData.open = c.train !== null && chosen.has(c.train)
  }

  /** Drzewa mają własny materiał, schowany w swoim module; bez tej lekcji wisiałyby nad otwartym szybem */
  #teachPlants(): boolean {
    let found: MeshStandardMaterial | null = null
    this.#scene.traverse(o => {
      const m = (o as Mesh).material as MeshStandardMaterial | undefined
      if (!found && m?.customProgramCacheKey?.() === 'rosliny3d') found = m
    })
    if (!found) return false
    cutAway(found)
    ;(found as MeshStandardMaterial).needsUpdate = true
    return true
  }

  #length(id: number): number {
    const cars = world.trains.get(id)?.cars.length ?? 3
    return Math.min(9, 1.4 + cars * 1.35)
  }

  #open(c: Cut, index: number, dt: number, self: {x: number; y: number}): void {
    const target = c.mesh.userData.open ? 1 : 0
    // Zmiana widoku na oczy ma schować przekrój od razu
    c.force = this.#inside
      ? 0
      : Math.max(0, Math.min(1, c.force + Math.sign(target - c.force) * Math.min(Math.abs(target - c.force), dt * 2.2)))
    cuts.force.value[index] = c.force
    c.mesh.visible = c.force > 0.02
    const t = c.train === null ? undefined : world.moving.get(c.train)
    if (!(t || c.train === ME) || !c.mesh.visible) return
    const long = t ? this.#length(t.id) : 0
    let [mx, mz] = [0, 0]
    for (let i = 0; i <= LINKS; i++) {
      const p = t ? poseAt(t.motion, t.lag - 0.5 + ((long + 1) * i) / LINKS) : {x: self.x + ROUND * (i / LINKS - 0.5), y: self.y}
      c.points[i]!.x = p.x
      c.points[i]!.z = p.y
      mx += p.x / (LINKS + 1)
      mz += p.y / (LINKS + 1)
    }
    for (let i = 0; i < LINKS; i++) {
      const [a, b] = [c.points[i]!, c.points[i + 1]!]
      cuts.links.value[index * LINKS + i]!.set(a.x, a.z, b.x, b.z)
    }
    const up = Math.max(1, this.#eye.y - FUNNEL.low)
    const lean = cuts.lean.value[index]!
    lean.set((this.#eye.x - mx) / up, (this.#eye.z - mz) / up)
    if (lean.length() > 1.7) lean.setLength(1.7)
    this.#wall(c, lean.x, lean.y)
  }

  /** Ściana szybu: warstwy skały od sklepienia tunelu do miejsca, w którym szyb wychodzi na zbocze */
  #wall(c: Cut, leanX: number, leanZ: number): void {
    const {points, position, force, grid: g, tops} = c
    this.#frame++
    trace(points)
    const {gen} = world
    for (let k = 0; k < AROUND; k++) {
      const [ox, oz, nx, nz] = [OUTLINE[k * 4]!, OUTLINE[k * 4 + 1]!, OUTLINE[k * 4 + 2]!, OUTLINE[k * 4 + 3]!]
      const xAt = (y: number): number => ox + nx * (FUNNEL.base + (y - FUNNEL.low) * FUNNEL.slope) * force + leanX * (y - FUNNEL.low)
      const zAt = (y: number): number => oz + nz * (FUNNEL.base + (y - FUNNEL.low) * FUNNEL.slope) * force + leanZ * (y - FUNNEL.low)
      const buried = (y: number): boolean => gen.height(xAt(y), zAt(y)) > y
      // Szukamy, gdzie szyb wychodzi na powierzchnię. Od poprzedniej klatki zbocze prawie się nie przesunęło,
      // więc zaczynamy tam, gdzie było; połowienie wystarcza, bo błąd zasłania jasny brzeg. Co kilka klatek patrzymy
      // od góry, bo pochyły szyb potrafi wyjść ze zbocza i wejść w nie jeszcze raz.
      let top = Math.max(FUNNEL.low, (this.#frame + k) % 8 && tops[k]! < CEILING ? tops[k]! : Math.min(CEILING, this.#eye.y + 1))
      if (buried(top)) while (top < CEILING && buried(top)) top += STEP
      else while (top - STEP > FUNNEL.low && !buried(top - STEP)) top -= STEP
      let [lo, hi] = [Math.max(FUNNEL.low, top - STEP), top]
      for (let i = 0; i < 4 && hi > FUNNEL.low; i++) {
        const y = (lo + hi) / 2
        if (buried(y)) lo = y
        else hi = y
      }
      tops[k] = hi
      // Najniższy pierścień schodzi pod sklepienie, żeby nie było szpary między rurą a skałą
      const under = 0.36 * force
      g[k * 3] = ox + nx * under
      g[k * 3 + 1] = FUNNEL.low - 0.45
      g[k * 3 + 2] = oz + nz * under
      for (let l = 0; l <= LAYERS; l++) {
        const y = l === LAYERS ? hi + 0.36 : Math.min(hi, FUNNEL.low + ((hi - FUNNEL.low) * l) / (LAYERS - 0.35))
        const jag = l && l < LAYERS - 1 ? Math.sin(k * 12.9 + l * 78.2) * 0.05 : 0
        const i = ((l + 1) * columns + k) * 3
        g[i] = xAt(y) + nx * jag
        g[i + 1] = y
        g[i + 2] = zAt(y) + nz * jag
      }
    }
    // Ostatnia kolumna to znowu pierwsza, inaczej na szwie zostaje szpara
    for (let row = 0; row < LAYERS + 2; row++) g.copyWithin((row * columns + AROUND) * 3, row * columns * 3, row * columns * 3 + 3)
    let n = 0
    const corner = (col: number, row: number): void => {
      const i = (row * columns + col) * 3
      position[n++] = g[i]!
      position[n++] = g[i + 1]!
      position[n++] = g[i + 2]!
    }
    for (let l = 0; l <= LAYERS; l++)
      for (let k = 0; k < AROUND; k++) {
        corner(k, l)
        corner(k, l + 1)
        corner(k + 1, l + 1)
        corner(k, l)
        corner(k + 1, l + 1)
        corner(k + 1, l)
      }
    const geometry = c.mesh.geometry
    geometry.attributes.position!.needsUpdate = true
    normals(position, geometry.attributes.normal!.array as Int8Array)
    geometry.attributes.normal!.needsUpdate = true
  }
}

/** Dwustronny materiał sam odwraca normalną, więc tu wystarczy, że jest prostopadła do ścianki */
function normals(p: Float32Array, out: Int8Array): void {
  for (let i = 0; i < p.length; i += 9) {
    const ux = p[i + 3]! - p[i]!
    const uy = p[i + 4]! - p[i + 1]!
    const uz = p[i + 5]! - p[i + 2]!
    const vx = p[i + 6]! - p[i]!
    const vy = p[i + 7]! - p[i + 1]!
    const vz = p[i + 8]! - p[i + 2]!
    const nx = uy * vz - uz * vy
    const ny = uz * vx - ux * vz
    const nz = ux * vy - uy * vx
    const l = 127 / (Math.hypot(nx, ny, nz) || 1)
    for (let k = 0; k < 9; k += 3) {
      out[i + k] = nx * l
      out[i + k + 1] = ny * l
      out[i + k + 2] = nz * l
    }
  }
}
