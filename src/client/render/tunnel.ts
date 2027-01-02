import {
  BufferAttribute,
  DataTexture,
  type IUniform,
  Mesh,
  MeshBasicMaterial,
  type MeshStandardMaterial,
  NearestFilter,
  type Object3D,
  RGBAFormat,
  UnsignedByteType,
  Vector2,
  Vector4
} from 'three'
import {CHUNK, type Dir, dirsOf, DX, DY, hasDir, isDiagonal, opposite, tileKey} from '../../shared/geo.ts'
import {roadType} from '../../shared/drogi.ts'
import {hash} from '../../shared/random.ts'
import {DRUT_KOLEI} from '../../shared/rail.ts'
import {szerokaRura} from '../../shared/tunele.ts'
import {isRock, type Terrain} from '../../shared/worldgen.ts'
import {type ClientChunk, world} from '../world.ts'
import {env} from './env.ts'
import {Shape, shade, type Vec, worldMaterial} from './kit.ts'
import type {Lamp} from './lamps.ts'
import {beside, centreLine, cut, type Knot, knotAt, lengthOf, levelOf, sweep, turnOf, ways} from './line.ts'
import {HALF, pave} from './models/nawierzchnie.ts'
import {write} from './models/napisy.ts'
import {flank, mound, portal, PORTAL_STYLES, type PortalStyle, TUBE, VAULT, vent} from './models/portals.ts'
import {WIRE_LEVEL} from './models/rails.ts'
import {C, stick} from './models/tools.ts'
import {zapowiedz} from './shadery.ts'
import {GROUND_MATERIAL} from './terrain.ts'
import {drawTrack, type Pen} from './tracks.ts'
import {rysujSzeroki, type Swiatla} from './tunelSzeroki.ts'

/** Tor i droga nigdy nie dzielą rury, a na polu przed górą bywają obok siebie, więc liczą się razem */
const maskAt = (x: number, y: number): number => world.rail(x, y) | world.tram(x, y) | world.road(x, y)
const inRock = (x: number, y: number): boolean => isRock(world.kind(x, y)) && maskAt(x, y) !== 0
/** Pole pod dachem: w skale albo w szerokim tunelu, który zaczyna się trochę przed nią */
const podDachem = (x: number, y: number): boolean => inRock(x, y) || szerokaRura(world, x, y) !== null

// --- Dziura w górze ---

/** Mapa pól z tunelem powtarza się co tyle pól; w pamięci jest naraz najwyżej 160 × 160 */
const SPAN = 256
const LEVEL_SCALE = 100
const bytes = new Uint8Array(SPAN * SPAN * 4)
const holes = new DataTexture(bytes, SPAN, SPAN, RGBAFormat, UnsignedByteType)
holes.minFilter = holes.magFilter = NearestFilter
holes.needsUpdate = true

/** Ile pociągów naraz może rozchylić górę i z ilu odcinków składa się ich ślad */
export const CUTS = 3
export const LINKS = 6
/** Odcinki śladu pociągów pod ziemią (x0, z0, x1, z1), jak mocno góra się nad nimi rozchyla i w którą stronę: ku kamerze */
export const cuts: {links: IUniform<Vector4[]>; force: IUniform<number[]>; lean: IUniform<Vector2[]>} = {
  links: {value: Array.from({length: CUTS * LINKS}, () => new Vector4(0, 0, 0, 0))},
  force: {value: Array.from({length: CUTS}, () => 0)},
  lean: {value: Array.from({length: CUTS}, () => new Vector2())}
}
/** Lej nad pociągiem: wąski przy sklepieniu, coraz szerszy ku górze */
export const FUNNEL = {base: 0.52, slope: 0.3, low: 0.7 + TUBE.top - 0.12} as const

const FUNNEL_GLSL = /* glsl */ `
/** Jak daleko od ściany szybu leży punkt; ujemne w środku */
float uShaft(vec3 spot) {
  float best = 99.0;
  for (int t = 0; t < ${CUTS}; t++) {
    if (uCutForce[t] <= 0.0 || spot.y < ${FUNNEL.low.toFixed(2)}) continue;
    float rise = spot.y - ${FUNNEL.low.toFixed(2)};
    vec2 at = spot.xz - uCutLean[t] * rise;
    float near = 99.0;
    for (int k = 0; k < ${LINKS}; k++) {
      vec4 l = uCutLinks[t * ${LINKS} + k];
      vec2 e = l.zw - l.xy;
      vec2 p = at - l.xy;
      near = min(near, length(p - e * clamp(dot(p, e) / max(0.0001, dot(e, e)), 0.0, 1.0)));
    }
    best = min(best, near - (${FUNNEL.base.toFixed(2)} + rise * ${FUNNEL.slope.toFixed(2)}) * uCutForce[t]);
  }
  return best;
}
`
const SHAFT_HEAD = `uniform vec4 uCutLinks[${CUTS * LINKS}];\nuniform float uCutForce[${CUTS}];\nuniform vec2 uCutLean[${CUTS}];\n${FUNNEL_GLSL}`
const DIG = /* glsl */ `
{
  vec4 dig = texelFetch(uHoles, ivec2(mod(floor(vSpot.xz), ${SPAN}.0)), 0);
  if (dig.g > 0.5) {
    float up = vSpot.y - dig.b * 255.0 / ${LEVEL_SCALE}.0;
    if (up > (dig.g > 0.8 ? -0.3 : 0.04) && up < ${TUBE.top.toFixed(2)}) {
      vec2 at = fract(vSpot.xz) - 0.5;
      int mask = int(dig.r * 255.0 + 0.5);
      float near = 9.0;
      // Szeroki tunel zajmuje całe pola, więc liczy się tylko, czy to już za jego wylotem
      bool wide = dig.a < 0.5;
      for (int d = 0; d < 8; d++) {
        if (((mask >> d) & 1) == 0) continue;
        float a = float(d) * 0.785398;
        vec2 e = vec2(sin(a), -cos(a)) * ((d & 1) == 1 ? 0.7072 : 0.5);
        if (wide) {
          if (dig.g > 0.8 || dot(at, e) > 0.0) near = 0.0;
          continue;
        }
        near = min(near, length(at - e * clamp(dot(at, e) / dot(e, e), 0.0, 1.0)));
      }
      float room = wide || up < ${TUBE.wall.toFixed(2)} ? 1.0 : sqrt(max(0.0, 1.0 - pow((up - ${TUBE.wall.toFixed(2)}) / ${(TUBE.top - TUBE.wall).toFixed(2)}, 2.0)));
      if (near < ${(TUBE.half + 0.02).toFixed(2)} * room) discard;
    }
  }
  float shaft = uShaft(vSpot);
  if (shaft < 0.0) discard;
  // Jasny brzeg przekroju, jak na szkolnej tablicy z geologii
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.95, 0.83, 0.6), smoothstep(0.1, 0.05, shaft) * 0.85);
}
`

function teach(material: MeshStandardMaterial, name: string, head: string, body: string): void {
  const before = material.onBeforeCompile
  const key = material.customProgramCacheKey
  material.onBeforeCompile = (shader, renderer) => {
    before.call(material, shader, renderer)
    Object.assign(shader.uniforms, {uHoles: {value: holes}, uCutLinks: cuts.links, uCutForce: cuts.force, uCutLean: cuts.lean})
    // vSpot jest zadeklarowany dalej, przez sam materiał świata
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${head}${SHAFT_HEAD}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${body}`)
  }
  material.customProgramCacheKey = () => `${key.call(material)}-${name}`
}

/** Uczy materiał gruntu, że tam, gdzie biegnie rura tunelu, nie ma skały */
export const digThrough = (material: MeshStandardMaterial): void => teach(material, 'tunele', 'uniform sampler2D uHoles;\n', DIG)
/** Rzeczy rosnące na górze znikają tam, gdzie góra rozchyla się nad pociągiem. Portal zostaje, bo stoi niżej. */
export const cutAway = (material: MeshStandardMaterial): void =>
  teach(material, 'przekroj', '', 'if (vSpot.y > 2.3 && uShaft(vSpot) < 0.0) discard;')
digThrough(GROUND_MATERIAL)
zapowiedz('grunt', GROUND_MATERIAL)

function markHoles(c: ClientChunk): void {
  const x0 = c.cx * CHUNK
  const y0 = c.cy * CHUNK
  for (let i = 0; i < CHUNK * CHUNK; i++) {
    const x = x0 + (i % CHUNK)
    const y = y0 + (i >> 5)
    const at = ((y & (SPAN - 1)) * SPAN + (x & (SPAN - 1))) * 4
    let mask = c.rail[i]! | c.tram[i]! | c.road[i]!
    const dug = mask !== 0 && podDachem(x, y)
    let level = levelOf(x, y)
    let szeroki = dug && szerokaRura(world, x, y) !== null
    if (mask && !dug) {
      // Skała bywa krzywa i zachodzi na pole przed portalem; tam znika tylko to, co wystaje nad tor
      const into = dirsOf(mask).filter(d => podDachem(x + DX[d], y + DY[d]))
      szeroki = into.some(d => szerokaRura(world, x + DX[d], y + DY[d]))
      mask = into.reduce<number>((all, d) => all | (1 << d), 0)
      if (into.length) level = (level + levelOf(x + DX[into[0]!], y + DY[into[0]!])) / 2
    }
    bytes[at] = mask
    bytes[at + 1] = dug ? 255 : mask ? 160 : 0
    bytes[at + 2] = mask ? Math.round(level * LEVEL_SCALE) : 0
    bytes[at + 3] = szeroki ? 0 : 255
  }
  holes.needsUpdate = true
}

// --- Przebieg tunelu ---

type Lining = 'cegla' | 'skala' | 'beton'

interface Bore {
  /** Które to pole od umownego początku i ile ich jest */
  i: number
  n: number
  seed: number
  style: PortalStyle
  lining: Lining
}

const LININGS: Record<PortalStyle, Lining> = {kamienny: 'cegla', ceglany: 'cegla', betonowy: 'beton', antyczny: 'skala'}

/** Idzie rurą w jedną stronę, aż do wylotu, rozjazdu albo ślepej ściany */
function walk(x: number, y: number, d: Dir): {n: number; x: number; y: number} {
  let [px, py] = [x, y]
  let heading = d
  let n = 0
  for (; n < 90; n++) {
    const [nx, ny] = [px + DX[heading], py + DY[heading]]
    if (!inRock(nx, ny)) break
    px = nx
    py = ny
    const next = dirsOf(maskAt(nx, ny)).filter(o => o !== opposite(heading))
    if (next.length !== 1) {
      n++
      break
    }
    heading = next[0]!
  }
  return {n, x: px, y: py}
}

const bores = new Map<number, Bore>()
function boreAt(x: number, y: number): Bore {
  const key = tileKey(x, y)
  const known = bores.get(key)
  if (known) return known
  const dirs = dirsOf(maskAt(x, y))
  const one = dirs.length <= 2 && dirs[0] !== undefined ? walk(x, y, dirs[0]) : {n: 0, x, y}
  const two = dirs.length === 2 ? walk(x, y, dirs[1]!) : {n: 0, x, y}
  // Umowny początek to zawsze ten sam koniec, z której strony by nie liczyć
  const flip = tileKey(one.x, one.y) > tileKey(two.x, two.y)
  const start = flip ? two : one
  const seed = hash(start.x, start.y, 67)
  const style = PORTAL_STYLES[seed % PORTAL_STYLES.length]!
  const bore = {i: start.n, n: one.n + two.n + 1, seed, style, lining: LININGS[style]}
  bores.set(key, bore)
  return bore
}

const lineOf = (x: number, y: number): Knot[] => {
  const [a, b] = ways(maskAt(x, y))[0]!
  return centreLine(x, y, a, b, levelOf)
}

/** Lampa stoi co trzecie pole i zawsze na tej samej ścianie świata */
function lampAt(x: number, y: number): Vec | null {
  const mask = maskAt(x, y)
  const dirs = dirsOf(mask)
  if (dirs.length !== 2) return [x + 0.5, levelOf(x, y) + 1.02, y + 0.5]
  const {i, n} = boreAt(x, y)
  if (n > 2 ? i % 3 !== 1 : i !== 0) return null
  const line = lineOf(x, y)
  return beside(knotAt(line, lengthOf(line) / 2), lampSide(line) * (TUBE.half - 0.05), 0.83)
}
const lampSide = (line: readonly Knot[]): number => {
  const k = line[Math.floor(line.length / 2)]!
  return k.nx * 0.383 + k.nz * 0.924 > 0 ? -1 : 1
}

interface Mouth {
  at: Vec
}
/** Lampy i wyloty w zasięgu trzech pól rury: tyle światła dociera do pola */
function lightsNear(x: number, y: number): {bulbs: Vec[]; mouths: Mouth[]} {
  const bulbs: Vec[] = []
  const mouths: Mouth[] = []
  const seen = new Set<number>([tileKey(x, y)])
  let edge = [{x, y}]
  for (let step = 0; step <= 3; step++) {
    const next: {x: number; y: number}[] = []
    for (const p of edge) {
      const bulb = lampAt(p.x, p.y)
      if (bulb) bulbs.push(bulb)
      for (const d of dirsOf(maskAt(p.x, p.y))) {
        const q = {x: p.x + DX[d], y: p.y + DY[d]}
        if (!inRock(q.x, q.y)) {
          mouths.push({at: [p.x + 0.5 + DX[d] / 2, (levelOf(p.x, p.y) + levelOf(q.x, q.y)) / 2 + 0.6, p.y + 0.5 + DY[d] / 2]})
          continue
        }
        const key = tileKey(q.x, q.y)
        if (seen.has(key)) continue
        seen.add(key)
        next.push(q)
      }
    }
    edge = next
  }
  return {bulbs, mouths}
}

// --- Wnętrze ---

/**
 * Pod ziemią nie ma ani słońca, ani nieba, więc światło lamp jest wypieczone w ściankach, a materiał niczego nie liczy.
 * `lit` to ciepłe światło lamp i dzienne z wylotu.
 */
const INSIDE = new MeshBasicMaterial({vertexColors: true})
INSIDE.onBeforeCompile = shader => {
  Object.assign(shader.uniforms, {uNight: env.night, uSkyLow: env.skyLow, uCutForce: cuts.force})
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nattribute vec4 fx;\nattribute vec2 lit;\nvarying vec2 vLit;\nvarying float vNeon;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLit = lit * 2.0;\nvNeon = max(0.0, fx.x * 255.0 - 128.0) / 127.0;')
  shader.fragmentShader = shader.fragmentShader
    .replace(
      '#include <common>',
      '#include <common>\nuniform float uNight, uCutForce[' + CUTS + '];\nuniform vec3 uSkyLow;\nvarying vec2 vLit;\nvarying float vNeon;'
    )
    .replace(
      '#include <color_fragment>',
      `#include <color_fragment>
      vec3 day = mix(vec3(1.25, 1.2, 1.1), uSkyLow * 0.8, uNight);
      // Gdy góra jest otwarta, do środka wpada niebo
      float open = max(uCutForce[0], max(uCutForce[1], uCutForce[2]));
      diffuseColor.rgb *= mix(vec3(0.06, 0.062, 0.085), mix(vec3(0.42), uSkyLow * 0.5 + 0.1, uNight), open) + vec3(1.0, 0.7, 0.4) * vLit.x + day * vLit.y + vec3(2.8) * vNeon;`
    )
}

/** Liczy, ile światła pada na środek każdej ścianki */
function bake(s: Shape, {bulbs, mouths}: Swiatla): Float32Array {
  const {position: p, normal: n} = s
  const out = new Float32Array((p.length / 3) * 2)
  for (let i = 0; i < p.length; i += 9) {
    const cx = (p[i]! + p[i + 3]! + p[i + 6]!) / 3
    const cy = (p[i + 1]! + p[i + 4]! + p[i + 7]!) / 3
    const cz = (p[i + 2]! + p[i + 5]! + p[i + 8]!) / 3
    let lamp = 0
    for (const [bx, by, bz] of bulbs) {
      const [dx, dy, dz] = [bx - cx, by - cy, bz - cz]
      const far = Math.hypot(dx, dy, dz) + 0.001
      if (far > 3.4) continue
      const facing = Math.max(0, (dx * n[i]! + dy * n[i + 1]! + dz * n[i + 2]!) / far)
      lamp += ((0.18 + 0.82 * facing) * (1 - far / 3.4) ** 2 * 1.5) / (0.55 + far * far * 0.9)
    }
    let day = 0
    for (const {at} of mouths) {
      const [dx, dy, dz] = [at[0] - cx, at[1] - cy, at[2] - cz]
      const far = Math.hypot(dx, dy, dz) + 0.001
      if (far > 3) continue
      const facing = Math.max(0, (dx * n[i]! + dy * n[i + 1]! + dz * n[i + 2]!) / far)
      day = Math.max(day, (0.4 + 0.6 * facing) * Math.exp(-far * 1.15))
    }
    for (let k = 0; k < 3; k++) {
      out[(i / 3 + k) * 2] = Math.min(1, lamp / 2)
      out[(i / 3 + k) * 2 + 1] = Math.min(1, day / 2)
    }
  }
  return out
}

/** Ścianka obrócona licem w stronę punktu, żeby nie trzeba było pilnować kolejności */
function facing(s: Shape, points: readonly Vec[], toward: Vec, color: string): void {
  const [a, b, c] = points as [Vec, Vec, Vec]
  const ux = b[0] - a[0]
  const uy = b[1] - a[1]
  const uz = b[2] - a[2]
  const vx = c[0] - a[0]
  const vy = c[1] - a[1]
  const vz = c[2] - a[2]
  const look =
    (uy * vz - uz * vy) * (toward[0] - a[0]) + (uz * vx - ux * vz) * (toward[1] - a[1]) + (ux * vy - uy * vx) * (toward[2] - a[2])
  const list = look >= 0 ? points : [...points].reverse()
  for (let i = 1; i < list.length - 1; i++) s.tri(list[0]!, list[i]!, list[i + 1]!, color)
}

const BRICKS = ['#a5604a', '#b26a51', '#985541', '#bb775c'] as const
const ROCKS = ['#8f8579', '#9c917f', '#857c73', '#a39683', '#8c8178'] as const
const PLATES = ['#b3b0a8', '#aaa79f', '#bab7af'] as const

const FLOOR: readonly (readonly [number, number])[] = [
  [-TUBE.half, 0.0],
  [-0.3, 0.0],
  [-0.285, 0.048],
  [0.285, 0.048],
  [0.3, 0.0],
  [TUBE.half, 0.0]
]
/** Krawężniki po bokach jezdni; sama jezdnia jest taka jak na moście */
const KERBS: readonly (readonly [number, number])[] = [
  [-TUBE.half, 0.05],
  [-HALF, 0.05],
  [-HALF, 0.012],
  [HALF, 0.012],
  [HALF, 0.05],
  [TUBE.half, 0.05]
]
/** Ściany i sklepienie, licem do środka */
const LINER: readonly (readonly [number, number])[] = [[TUBE.half, 0.0], [TUBE.half, 0.26], ...VAULT, [-TUBE.half, 0.26], [-TUBE.half, 0.0]]

const rough = (p: Vec, salt: number): number =>
  (hash(Math.round(p[0] * 40), Math.round(p[1] * 40), hash(Math.round(p[2] * 40), salt)) & 255) / 255

function liner(s: Shape, line: readonly Knot[], lining: Lining, wet: number, seed: number, niche: number): void {
  const last = LINER.length - 1
  const at = (k: Knot, f: number): Vec => {
    const [z, y] = LINER[f]!
    const p = beside(k, z, y)
    if (lining !== 'skala' || y < 0.1) return p
    // Kuta skała: każdy punkt cofnięty w głąb o tyle, ile odłupał kilof
    const j = rough(p, 9) * 0.075
    return beside(k, z * (1 + j / TUBE.half), y + (y > TUBE.wall ? j * 0.9 : 0))
  }
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1]!, line[i]!]
    for (let f = 1; f <= last; f++) {
      const wall = f <= 2 || f >= last - 1
      const h = hash(Math.round((a.x + b.x) * 24), Math.round((a.z + b.z) * 24), f + seed)
      // Wnęka zastępuje kawałek ściany
      if (niche && (i === 2 || i === 3) && (niche > 0 ? f <= 2 : f >= last - 1)) continue
      let c: string
      if (lining === 'cegla') c = f === 1 || f === last ? shade('#a79c8d', 0.92 + (h & 3) * 0.04) : BRICKS[h & 3]!
      else if (lining === 'skala') c = ROCKS[h % 5]!
      else c = f === 2 || f === last - 1 ? shade('#c9a13c', 0.95 + (h & 1) * 0.06) : PLATES[h % 3]!
      // Przy wylocie ściany porasta mech
      if (wall && lining !== 'beton' && (h >>> 6) % 10 < wet * 9) c = ['#5f6b42', '#6b7549', '#525f3a'][(h >>> 10) % 3]!
      s.quad(at(a, f - 1), at(a, f), at(b, f), at(b, f - 1), c)
    }
  }
}

/** Żebro obudowy: pierścień wystający do środka */
function rib(s: Shape, k: Knot, wide: number, deep: number, color: string): void {
  const ring = LINER.map(([z, y]): [number, number] => {
    if (y <= TUBE.wall) return [z - Math.sign(z) * deep, y]
    return [z * (1 - deep / TUBE.half), TUBE.wall + (y - TUBE.wall) * (1 - deep / (TUBE.top - TUBE.wall))]
  })
  for (let f = 1; f < ring.length; f++) {
    const [a, b, A, B] = [ring[f - 1]!, ring[f]!, LINER[f - 1]!, LINER[f]!]
    const at = ([z, y]: readonly [number, number], x: number): Vec => beside(k, z, y, x)
    const c = shade(color, f % 2 ? 1 : 0.92)
    s.quad(at(a, -wide), at(b, -wide), at(b, wide), at(a, wide), c)
    s.quad(at(A, -wide), at(B, -wide), at(b, -wide), at(a, -wide), shade(c, 0.85))
    s.quad(at(a, wide), at(b, wide), at(B, wide), at(A, wide), shade(c, 0.85))
  }
}

const put = (s: Shape, model: Shape, k: Knot, side: number, up: number, turn = 0): void => {
  const [x, y, z] = beside(k, side, up)
  s.add(model, x, y, z, turnOf(k) + turn)
}

let bulb: Shape | null = null
/** Lampa ścienna w koszyku; ściana jest w stronę +Z */
function wallLamp(): Shape {
  if (bulb) return bulb
  const s = new Shape()
  s.box(0, -0.05, 0.035, 0.1, 0.1, 0.02, '#4d5566')
  s.box(0, 0.05, 0, 0.12, 0.018, 0.09, '#3f4650', {bottom: true})
  s.as({neon: 1}, q => q.bevel(0, -0.045, 0.004, 0.07, 0.09, 0.05, '#ffe3a6', {r: 0.018, bottom: true}))
  for (const x of [-0.045, 0, 0.045]) stick(s, [x, -0.055, -0.03], [x, 0.05, -0.034], 0.004, '#2e333b')
  return (bulb = s)
}

const jokes: (Shape | undefined)[] = []
const JOKES = 6
/** Co stoi we wnęce. Wejście jest w stronę -Z, podłoga na y = 0. */
function niceThing(v: number): Shape {
  const known = jokes[v]
  if (known) return known
  const s = new Shape()
  if (v === 0) {
    // Zapomniany rower
    for (const x of [-0.12, 0.12]) {
      for (let i = 0; i < 9; i++) {
        const [a, b] = [(i / 9) * Math.PI * 2, ((i + 1) / 9) * Math.PI * 2]
        stick(
          s,
          [x + Math.cos(a) * 0.08, 0.085 + Math.sin(a) * 0.08, 0],
          [x + Math.cos(b) * 0.08, 0.085 + Math.sin(b) * 0.08, 0],
          0.009,
          '#2b2c33'
        )
      }
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI + 0.3
        stick(
          s,
          [x - Math.cos(a) * 0.075, 0.085 - Math.sin(a) * 0.075, 0],
          [x + Math.cos(a) * 0.075, 0.085 + Math.sin(a) * 0.075, 0],
          0.003,
          '#c3c9d2'
        )
      }
    }
    const red = '#d8322a'
    for (const [a, b] of [
      [
        [-0.12, 0.085, 0],
        [-0.05, 0.21, 0]
      ],
      [
        [-0.05, 0.21, 0],
        [0.09, 0.2, 0]
      ],
      [
        [0.09, 0.2, 0],
        [-0.01, 0.075, 0]
      ],
      [
        [-0.01, 0.075, 0],
        [-0.05, 0.21, 0]
      ],
      [
        [-0.12, 0.085, 0],
        [-0.01, 0.075, 0]
      ],
      [
        [0.12, 0.085, 0],
        [0.085, 0.24, 0]
      ]
    ] as const)
      stick(s, a, b, 0.009, red)
    s.box(-0.055, 0.225, 0, 0.07, 0.018, 0.035, '#4a2f22', {bottom: true})
    stick(s, [0.075, 0.25, -0.05], [0.075, 0.25, 0.05], 0.008, '#8d97a5')
    s.box(0.13, 0.2, 0, 0.07, 0.05, 0.07, '#d5a765', {bottom: true})
  } else if (v === 1) {
    // Łopata, kask i termos: przerwa trwa od wtorku
    stick(s, [-0.1, 0, 0.02], [-0.13, 0.36, 0.06], 0.01, '#b98a55')
    s.box(-0.097, 0, 0.015, 0.09, 0.1, 0.015, '#8d97a5', {bottom: true, taper: 0.75})
    s.box(0.05, 0, 0.02, 0.2, 0.09, 0.09, '#8a6238', {top: '#a57a4a'})
    s.lathe(
      0.02,
      0.09,
      0.02,
      [
        [0.055, 0],
        [0.05, 0.03],
        [0, 0.055]
      ],
      '#f0c52a',
      7
    )
    s.cylinder(0.1, 0.09, 0.02, 0.018, 0.075, '#3f86c4', {sides: 6, top: '#d5dbe2'})
    s.cylinder(0.13, 0.09, -0.01, 0.014, 0.022, '#d5dbe2', {sides: 6, top: '#5a3a22'})
  } else if (v === 2) {
    // Krasnal z latarką
    s.cylinder(0, 0, 0, 0.055, 0.11, '#2f6fb0', {r2: 0.035, sides: 7})
    s.ico(0, 0.145, 0, 0.042, '#f0c39a', {seed: 1})
    s.lathe(
      0,
      0.16,
      0,
      [
        [0.052, 0],
        [0.028, 0.07],
        [0.004, 0.15]
      ],
      '#d8322a',
      7
    )
    s.tri([-0.035, 0.14, -0.03], [0.035, 0.14, -0.03], [0, 0.05, -0.052], '#f3f1ea').tri(
      [0.035, 0.14, -0.03],
      [-0.035, 0.14, -0.03],
      [0, 0.05, -0.052],
      '#f3f1ea'
    )
    stick(s, [0.045, 0.08, 0], [0.1, 0.1, -0.03], 0.012, '#2f6fb0')
    s.as({neon: 1}, q => q.box(0.105, 0.07, -0.035, 0.035, 0.045, 0.035, '#ffd98a', {bottom: true}))
  } else if (v === 3) {
    // Drzwi donikąd
    s.box(0, 0, 0.05, 0.26, 0.4, 0.02, '#4e6b62', {bottom: true})
    s.box(0, 0.37, 0.03, 0.3, 0.03, 0.05, '#8d97a5', {bottom: true})
    for (const x of [-0.145, 0.145]) s.box(x, 0, 0.03, 0.03, 0.4, 0.05, '#8d97a5')
    s.cylinder(0.09, 0.19, 0.032, 0.012, 0.018, '#e0b04a', {sides: 6})
    s.box(0, 0.24, 0.037, 0.17, 0.075, 0.006, '#f0c52a', {bottom: true})
    write(s, 2, 0, 0.278, 0.034, 'NIE MA', 0.038, '#26262e', {lift: 0.002, fit: 0.14})
    s.as({neon: 0.8}, q => q.box(0, 0.002, 0.036, 0.22, 0.006, 0.006, '#ffd98a'))
  } else if (v === 4) {
    // Grzybki: w tunelu rosną najlepiej
    for (let i = 0; i < 7; i++) {
      const h = hash(i, 6, 2)
      const [x, z, r] = [((h & 255) / 255 - 0.5) * 0.24, (((h >>> 8) & 255) / 255) * 0.07, 0.02 + ((h >>> 16) & 15) / 700]
      s.cylinder(x, 0, z, r * 0.35, r * 2, '#efe6d2', {sides: 5})
      s.as({neon: 0.35}, q =>
        q.lathe(
          x,
          r * 1.8,
          z,
          [
            [r * 1.2, 0],
            [r * 0.9, r * 0.6],
            [0, r]
          ],
          i % 2 ? '#8fe0c0' : '#e88a6a',
          6
        )
      )
    }
  } else {
    // Sowa, która miała tu święty spokój
    s.box(0, 0, 0.02, 0.09, 0.16, 0.09, '#8a6238', {taper: 0.8})
    s.ico(0, 0.23, 0.02, 0.07, ['#8b6a4c', '#a07c58', '#765a40'], {seed: 3, squash: 1.15})
    for (const k of [-1, 1]) {
      s.as({neon: 0.9}, q => q.barrel(k * 0.026, 0.255, -0.045, 0.02, 0.012, '#ffcf4a', {along: 'z', sides: 7, cap: '#ffcf4a'}))
      s.barrel(k * 0.026, 0.255, -0.052, 0.009, 0.008, '#1c1a20', {along: 'z', sides: 5})
      s.tri([k * 0.02, 0.285, -0.01], [k * 0.06, 0.28, 0], [k * 0.05, 0.33, -0.005], '#765a40').tri(
        [k * 0.06, 0.28, 0],
        [k * 0.02, 0.285, -0.01],
        [k * 0.05, 0.33, -0.005],
        '#765a40'
      )
    }
    s.tri([-0.01, 0.24, -0.05], [0.01, 0.24, -0.05], [0, 0.218, -0.064], '#e8a13a')
  }
  return (jokes[v] = s)
}

/** Wnęka w ścianie, w której torowiec chowa się przed pociągiem. `side` mówi, po której stronie osi. */
function recess(s: Shape, line: readonly Knot[], side: 1 | -1, lining: Lining, seed: number): void {
  const [a, b] = [line[1]!, line[3]!]
  const [near, far, high] = [TUBE.half, 0.495, 0.5]
  const mid = beside(knotAt([a, b], 0.25), 0, 0.3)
  const color = lining === 'beton' ? '#9c998f' : lining === 'cegla' ? '#8d5140' : '#7d746a'
  const quad = (p: Vec, q: Vec, r: Vec, t: Vec, k: number): void => facing(s, [p, q, r, t], mid, shade(color, k))
  const at = (k: Knot, z: number, y: number): Vec => beside(k, z * side, y)
  quad(at(a, far, 0), at(b, far, 0), at(b, far, high), at(a, far, high), 1)
  quad(at(a, near, 0), at(a, far, 0), at(a, far, high), at(a, near, high), 0.85)
  quad(at(b, near, 0), at(b, far, 0), at(b, far, high), at(b, near, high), 0.9)
  quad(at(a, near, high), at(a, far, high), at(b, far, high), at(b, near, high), 0.75)
  quad(at(a, near, 0), at(a, far, 0), at(b, far, 0), at(b, near, 0), 0.95)
  quad(at(a, near, high), at(b, near, high), at(b, near, TUBE.wall), at(a, near, TUBE.wall), 1.1)
  // Jasna obwódka, żeby wnękę było widać z pędzącego pociągu
  for (const [k, x] of [
    [a, 0.02],
    [b, -0.02]
  ] as const)
    facing(
      s,
      [
        beside(k, side * (near - 0.004), 0, x - 0.02),
        beside(k, side * (near - 0.004), 0, x + 0.02),
        beside(k, side * (near - 0.004), high, x + 0.02),
        beside(k, side * (near - 0.004), high, x - 0.02)
      ],
      mid,
      '#efe8d8'
    )
  put(s, niceThing(hash(seed, 5, 5) % JOKES), knotAt([a, b], lengthOf([a, b]) / 2), side * 0.43, 0, side > 0 ? 0 : Math.PI)
}

/** Zwykłe pole rury: jeden tor albo jezdnia, wjazd i wyjazd */
function tube(s: Shape, x: number, y: number, line: readonly Knot[], wire: boolean, road: boolean): void {
  const {i, n, seed, lining} = boreAt(x, y)
  const straight = line.length < 5
  const knots = cut(line, straight ? 4 : 6)
  const shore = Math.min(i, n - 1 - i)
  const side = lampSide(line)
  const lamp = lampAt(x, y) !== null
  const niche = straight && n > 4 && i % 4 === 2 ? (-side as 1 | -1) : 0
  if (road) sweep(s, knots, KERBS, (k, f) => (f === 2 ? '#6d6a68' : shade('#a39c91', 0.96 + (k % 2) * 0.05)))
  else sweep(s, knots, FLOOR, (k, f) => (f === 2 ? shade('#8d857c', 0.95 + (k % 2) * 0.06) : f === 0 || f === 4 ? '#4f666c' : '#8a8178'))
  liner(s, knots, lining, shore === 0 ? 0.75 : shore === 1 ? 0.35 : 0.06, seed & 255, niche)
  if (niche) recess(s, knots, niche as 1 | -1, lining, hash(x, y, 3))
  const mid = knotAt(line, lengthOf(line) / 2)
  if (lining !== 'skala') rib(s, knots[0]!, 0.045, 0.028, lining === 'cegla' ? '#cbbfae' : '#d2cfc7')
  else if (i % 2) {
    // Drewniana obudowa: dwa stemple i stropnica
    const wood = '#8a6238'
    for (const z of [-0.325, 0.325]) {
      const [px, py, pz] = beside(knots[1]!, z, 0)
      s.box(px, py, pz, 0.06, 0.94, 0.06, shade(wood, 0.95))
    }
    stick(s, beside(knots[1]!, -0.36, 0.95), beside(knots[1]!, 0.36, 0.95), 0.045, wood)
    for (const z of [-1, 1]) stick(s, beside(knots[1]!, z * 0.325, 0.74), beside(knots[1]!, z * 0.17, 0.94), 0.022, shade(wood, 1.1))
  }
  // Kable po stronie bez lamp, z lekkim zwisem między hakami
  for (const [c, h] of [
    ['#c4452f', 0.565],
    ['#2b2c33', 0.535],
    ['#2f78b7', 0.505]
  ] as const)
    for (let k = 1; k < knots.length; k++) {
      const drop = (t: number): number => Math.sin((t / (knots.length - 1)) * Math.PI) * 0.03
      if (niche && k > 1 && k < 4) continue
      stick(s, beside(knots[k - 1]!, -side * 0.345, h - drop(k - 1)), beside(knots[k]!, -side * 0.345, h - drop(k)), 0.0085, c)
    }
  if (lamp) {
    put(s, wallLamp(), mid, side * (TUBE.half - 0.045), 0.83, side > 0 ? 0 : Math.PI)
    // Przewód do następnej lampy
    stick(s, beside(knots[0]!, side * 0.34, 0.74), beside(knots.at(-1)!, side * 0.34, 0.74), 0.006, '#2b2c33')
  }
  if (wire) {
    stick(s, beside(mid, 0, WIRE_LEVEL), beside(mid, 0, TUBE.top - 0.01), 0.008, '#8d97a5')
    const [px, py, pz] = beside(mid, 0, WIRE_LEVEL + 0.05)
    s.cylinder(px, py, pz, 0.022, 0.04, '#b0674a', {sides: 6})
  }
  if (lining === 'beton' && i % 4 === 0 && n > 5) {
    // Kierunek ucieczki: zawsze do bliższego wylotu
    const z = side * (TUBE.half - 0.012)
    const plate = new Shape()
    plate.as({neon: 0.55}, q => q.box(0, -0.045, 0, 0.26, 0.09, 0.012, '#3fae7a', {bottom: true}))
    plate.as({neon: 0.9}, q => write(q, 2, 0, 0, -0.006, `${(shore + 1) * 25} M`, 0.055, '#f4fff8', {lift: 0.002}))
    put(s, plate, knots[1]!, z, 0.42, side > 0 ? 0 : Math.PI)
  }
  if (lining === 'skala') {
    // Stalaktyty
    for (let k = 0; k < 3; k++) {
      const h = hash(x * 5 + k, y, 14)
      const p = beside(knots[(h >>> 4) % (knots.length - 1)]!, ((h & 15) / 15 - 0.5) * 0.3, TUBE.top - 0.06)
      const long = 0.07 + ((h >>> 8) & 15) / 160
      s.cylinder(p[0], p[1] - long, p[2], 0.002, long + 0.08, '#b5a78f', {r2: 0.028, sides: 5})
    }
  }
  if (n > 3 && shore === 1 && hash(x, y, 71) % 3 === 0) {
    // Nietoperze śpią głową w dół
    for (const k of [-0.09, 0.02, 0.1]) {
      const [px, py, pz] = beside(mid, k, TUBE.top - 0.13 - Math.abs(k) * 0.4, k)
      s.ico(px, py, pz, 0.026, ['#4a3f4c', '#5b4e5c'], {seed: 5, squash: 1.5})
      s.ico(px, py - 0.045, pz, 0.014, '#5b4e5c', {seed: 6})
    }
  }
}

/** Rozjazd, skrzyżowanie albo ślepy koniec: komora o obrysie dopasowanym do wszystkich rur, które się w niej spotykają */
function chamber(s: Shape, x: number, y: number, mask: number, floor: number): void {
  const level = levelOf(x, y)
  const lines = ways(mask).map(([a, b]) => cut(centreLine(x, y, a, b, levelOf), 12))
  const dirs = dirsOf(mask)
  const [cx, cz] = [x + 0.5, y + 0.5]
  const caps = dirs.map(d => {
    const l = Math.hypot(DX[d], DY[d])
    return {d, ux: DX[d] / l, uz: DY[d] / l, far: l / 2, level: (level + levelOf(x + DX[d], y + DY[d])) / 2}
  })
  const inside = (px: number, pz: number): boolean =>
    lines.some(l =>
      l.some((k, i) => {
        const o = l[i + 1]
        if (!o) return false
        const [ex, ez] = [o.x - k.x, o.z - k.z]
        const t = Math.max(0, Math.min(1, ((px - k.x) * ex + (pz - k.z) * ez) / (ex * ex + ez * ez)))
        return Math.hypot(px - k.x - ex * t, pz - k.z - ez * t) < TUBE.half + 0.004
      })
    )
  const angles = Array.from({length: 28}, (_, i) => (i / 28) * Math.PI * 2 - Math.PI)
  for (const c of caps) {
    const mid = Math.atan2(c.uz, c.ux)
    const spread = Math.atan2(TUBE.half, c.far)
    for (const a of [mid - spread, mid + spread]) angles.push(Math.atan2(Math.sin(a), Math.cos(a)))
  }
  angles.sort((a, b) => a - b)
  const list = angles.filter((a, i) => !i || a - angles[i - 1]! > 0.004)
  const reach = (a: number): {r: number; cap: number} => {
    const [ux, uz] = [Math.cos(a), Math.sin(a)]
    for (const [i, c] of caps.entries()) {
      const along = ux * c.ux + uz * c.uz
      if (along < 0.1) continue
      const r = c.far / along
      if (Math.abs(ux * -c.uz + uz * c.ux) * r <= TUBE.half + 0.002) return {r, cap: i}
    }
    let r = 0.12
    while (r < 0.8 && inside(cx + ux * r, cz + uz * r)) r += 0.015
    return {r, cap: -1}
  }
  const high = 1.24
  const centre: Vec = [cx, level + 0.6, cz]
  const spots = list.map(a => ({a, ...reach(a)}))
  for (const [i, p] of spots.entries()) {
    const q = spots[(i + 1) % spots.length]!
    const at = (o: {a: number; r: number}, h: number): Vec => [cx + Math.cos(o.a) * o.r, level + h, cz + Math.sin(o.a) * o.r]
    const h = hash(x * 31 + i, y, 9)
    facing(s, [at(p, floor), at(q, floor), [cx, level + floor, cz]], centre, shade('#8d857c', 0.94 + (h & 3) * 0.04))
    facing(s, [at(p, high), at(q, high), [cx, level + high + 0.12, cz]], centre, shade(ROCKS[h % 5]!, 0.9))
    if (p.cap >= 0 && p.cap === q.cap) continue
    for (const [from, to] of [
      [0, 0.3],
      [0.3, 0.8],
      [0.8, high]
    ] as const)
      facing(s, [at(p, from), at(q, from), at(q, to), at(p, to)], centre, ROCKS[(h + Math.round(from * 10)) % 5]!)
  }
  // Nad każdym wylotem zostaje półkole między sklepieniem rury a stropem komory
  for (const c of caps) {
    const at = (z: number, up: number): Vec => [cx + c.ux * c.far - c.uz * z, c.level + up, cz + c.uz * c.far + c.ux * z]
    const top = (z: number): Vec => {
      const p = at(z, 0)
      return [p[0], level + high + 0.002, p[2]]
    }
    // Próg, bo podłoga komory leży wyżej niż rynienki w rurze
    const outside = at(0, 0.5).map((v, i) => v + [c.ux, 0, c.uz][i]!) as [number, number, number]
    facing(s, [at(-TUBE.half, -0.05), at(TUBE.half, -0.05), at(TUBE.half, 0.05), at(-TUBE.half, 0.05)], outside, '#8a8178')
    for (let i = 1; i < VAULT.length; i++) {
      const [[az, ay], [bz, by]] = [VAULT[i - 1]!, VAULT[i]!]
      facing(s, [at(az, ay), at(bz, by), top(bz), top(az)], centre, i % 2 ? '#b8ab98' : '#a89c8b')
    }
  }
  // Lampa zwisa ze środka
  stick(s, [cx, level + high + 0.1, cz], [cx, level + 1.1, cz], 0.006, '#2b2c33')
  s.cylinder(cx, level + 1.08, cz, 0.075, 0.035, '#3f8f6a', {r2: 0.02, sides: 7})
  s.as({neon: 1}, q => q.cylinder(cx, level + 1.05, cz, 0.026, 0.035, '#ffe3a6', {sides: 6}))
  if (dirs.length === 1) {
    const d = dirs[0]!
    const l = Math.hypot(DX[d], DY[d])
    const plate = new Shape()
    plate.box(0, 0, 0, 0.01, 0.13, 0.3, C.yellow, {bottom: true})
    write(plate, 1, 0.005, 0.065, 0, 'DALEJ SKAŁA', 0.055, C.black, {lift: 0.003, fit: 0.26})
    s.add(plate, cx - (DX[d] / l) * 0.33, level + 0.62, cz - (DY[d] / l) * 0.33, Math.atan2(-DY[d], DX[d]))
  }
}

// --- Składanie ---

const LEVEL_FLOOR = [0, 0, 0, 0, 0, 0, 0, 0] as const

/** Rzeczy, które się ruszają: z kominów idzie para, ze sklepienia kapie */
export interface Site {
  vents: {x: number; y: number; z: number}[]
  drips: {x: number; y: number; z: number; floor: number}[]
}
export const sites = new Map<number, Site>()

/** Dach galerii nad szerokim tunelem otwiera się razem z górą, gdy ktoś jest pod spodem */
const DACHY = worldMaterial()
teach(DACHY, 'galeria', '', 'if (uShaft(vSpot) < 0.0) discard;')

/** Wnętrza tuneli kawałka i kominy nad nimi; `portale` mówi, czy coś z tego poszło też do `pen` */
export function tunnelsOf(c: ClientChunk, pen: Pen, lamps: Lamp[]): {siatki: Object3D[]; portale: boolean} {
  bores.clear()
  markHoles(c)
  for (const key of sites.keys()) if (!world.chunks.has(key)) sites.delete(key)
  sites.delete(c.key)
  const all = new Shape()
  const dachy = new Shape()
  let portale = false
  const light: Float32Array[] = []
  const site: Site = {vents: [], drips: []}
  const x0 = c.cx * CHUNK
  const y0 = c.cy * CHUNK
  for (let i = 0; i < CHUNK * CHUNK; i++) {
    const road = c.road[i]!
    const mask = c.rail[i]! || c.tram[i]! || road
    if (!mask) continue
    const x = x0 + (i % CHUNK)
    const y = y0 + (i >> 5)
    const szeroki = road ? szerokaRura(world, x, y) : null
    if (szeroki) {
      // Cały plaster rysuje jego pierwsze pole od lewej
      if (szeroki.x !== x || szeroki.y !== y) continue
      const s = new Shape()
      light.push(bake(s, rysujSzeroki(s, dachy, pen, lamps, szeroki)))
      all.add(s)
      portale = true
      continue
    }
    if (!isRock(c.kind[i] as Terrain)) continue
    const s = new Shape()
    const dirs = dirsOf(mask)
    const wire = (c.wire[i]! & DRUT_KOLEI) !== 0 || c.tram[i] !== 0
    const inner: Pen = {s, put: (shape, px, py, pz, turn, scale) => s.add(shape, px, py, pz, turn, scale)}
    const lines = road ? ways(mask).map(([a, b]) => centreLine(x, y, a, b, levelOf)) : drawTrack(inner, x, y, mask, wire, false)
    const level = levelOf(x, y)
    if (dirs.length === 2 && lines.length === 1) tube(s, x, y, lines[0]!, wire, road !== 0)
    else chamber(s, x, y, mask, road ? 0.012 : 0.045)
    if (road) {
      pave({s, x, y, mask, level, rise: LEVEL_FLOOR}, roadType(c.surface[i]!), {high: false, deck: true})
      s.look()
    }
    if (wire)
      for (const line of lines) {
        const knots = line.length > 4 ? cut(line, 6) : [line[0]!, line.at(-1)!]
        for (let k = 1; k < knots.length; k++)
          stick(s, beside(knots[k - 1]!, 0, WIRE_LEVEL), beside(knots[k]!, 0, WIRE_LEVEL), 0.0065, '#2e3138')
      }
    light.push(bake(s, lightsNear(x, y)))
    all.add(s)
    const bulbHere = lampAt(x, y)
    if (bulbHere) lamps.push({x: bulbHere[0], z: bulbHere[2], r: 1.9, color: '#ffb765', power: 0.8})
    const {i: at, n, seed, lining} = boreAt(x, y)
    if (lining !== 'beton' && hash(x, y, 33) % 3 === 0) {
      const k = knotAt(lines[0]!, 0.3)
      const [px, , pz] = beside(k, ((hash(x, y, 34) & 7) / 7 - 0.5) * 0.5, 0)
      site.drips.push({x: px, y: level + 1, z: pz, floor: level + 0.05})
    }
    if (n >= 6 && dirs.length === 2 && at > 1 && at < n - 2 && (at + (seed & 3)) % 7 === 3) {
      const [px, pz] = [x + 0.5, y + 0.5]
      // Na stromiźnie komin wbijamy głębiej, żeby nie wisiał jednym bokiem
      const ground = Math.min(
        world.gen.height(px - 0.25, pz),
        world.gen.height(px + 0.25, pz),
        world.gen.height(px, pz + 0.25),
        world.gen.height(px, pz)
      )
      if (ground > level + TUBE.top + 0.3) {
        pen.put(vent(), px, ground, pz, (hash(x, y, 2) % 8) * 0.785)
        site.vents.push({x: px, y: ground + 1.35, z: pz})
      }
    }
  }
  if (!all.vertices) return {siatki: [], portale}
  if (site.vents.length || site.drips.length) sites.set(c.key, site)
  const geometry = all.build()
  const lit = new Uint8Array(all.vertices * 2)
  let k = 0
  for (const part of light) for (const v of part) lit[k++] = Math.round(v * 255)
  geometry.setAttribute('lit', new BufferAttribute(lit, 2, true))
  const mesh = new Mesh(geometry, INSIDE)
  mesh.castShadow = true
  mesh.matrixAutoUpdate = false
  const siatki: Object3D[] = [mesh]
  if (dachy.vertices) {
    const dach = new Mesh(dachy.build(), DACHY)
    dach.castShadow = dach.receiveShadow = true
    dach.matrixAutoUpdate = false
    siatki.push(dach)
  }
  return {siatki, portale}
}

/** Portale na krawędziach pola leżącego przed górą; zwraca, czy jakiś stoi */
export function portalsAt(pen: Pen, lamps: Lamp[], x: number, y: number, mask: number): boolean {
  let any = false
  if (szerokaRura(world, x, y)) return false
  for (const d of dirsOf(mask)) {
    const [rx, ry] = [x + DX[d], y + DY[d]]
    // Szeroki tunel ma swój portal, jeden na całą drogę
    if (szerokaRura(world, rx, ry)) continue
    if (!inRock(rx, ry) || !hasDir(maskAt(rx, ry), opposite(d))) continue
    any = true
    const bore = boreAt(rx, ry)
    const [px, pz] = [x + 0.5 + DX[d] / 2, y + 0.5 + DY[d] / 2]
    const level = (levelOf(x, y) + levelOf(rx, ry)) / 2
    const turn = Math.atan2(-DY[d], DX[d])
    const l = Math.hypot(DX[d], DY[d])
    // Prawa strona wjeżdżającego to +Z modelu
    const rocky = (k: number): boolean => {
      if (isDiagonal(d)) return maskAt(x - DY[d] * k, y) !== 0 || maskAt(x, y + DX[d] * k) !== 0
      return maskAt(x - DY[d] * k, y + DX[d] * k) !== 0 && isRock(world.kind(rx - DY[d] * k, ry + DX[d] * k))
    }
    const [right, left] = [rocky(1), rocky(-1)]
    const v = hash(px * 2, pz * 2, 5)
    pen.put(portal(bore.style, bore.seed >>> 5, left || right), px, level, pz, turn)
    pen.put(mound(v, left, right), px, level, pz, turn)
    const drop = level - levelOf(x, y)
    if (!right) pen.put(flank(v >>> 3, 1, drop), px, level, pz, turn)
    if (!left) pen.put(flank(v >>> 6, -1, drop), px, level, pz, turn)
    lamps.push({x: px - (DX[d] / l) * 0.3, z: pz - (DY[d] / l) * 0.3, r: 2.6, color: '#ffc27a', power: 1.2})
  }
  return any
}
