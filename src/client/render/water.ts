import {BufferAttribute, BufferGeometry, Mesh, type MeshStandardMaterial, ShaderMaterial, UniformsLib, UniformsUtils} from 'three'
import {BIOME, BIOME_IDS} from '../../shared/biomy.ts'
import type {Year} from '../../shared/climate.ts'
import {CHUNK, chunkAt, smooth, tileIndex, toChunk} from '../../shared/geo.ts'
import {isWater, Terrain} from '../../shared/worldgen.ts'
import {type ClientChunk, world} from '../world.ts'
import {env} from './env.ts'
import {blendAt} from './paleta.ts'
import {zapowiedz} from './shadery.ts'

export const WATER_LEVEL = -0.22

// --- Nurt ---

/** Kierunek nurtu w punkcie i jego siła 0-1 */
export interface Flow {
  x: number
  y: number
  force: number
}

/**
 * Oś rzeki to zero szumu, więc nurt biegnie prostopadle do jego nachylenia.
 * Po jednej stronie rzeki szum jest zawsze dodatni, dlatego kierunek nie odwraca się po drodze.
 */
function current(x: number, y: number): Flow {
  const {gen} = world
  const gx = gen.current(x + 0.7, y) - gen.current(x - 0.7, y)
  const gy = gen.current(x, y + 0.7) - gen.current(x, y - 0.7)
  const l = Math.hypot(gx, gy) || 1
  return {x: -gy / l, y: gx / l, force: 1 - smooth(5, 7, (Math.abs(gen.current(x, y)) * 1.4) / l)}
}

let currentSeed = 1
const flows = new Map<number, Float32Array>()

function sync(): void {
  if (world.gen.seed === currentSeed) return
  currentSeed = world.gen.seed
  flows.clear()
}

/** Nurt na polu, z pamięci: pytają o niego co klatkę liście, kaczki i smugi piany */
export function flowAt(x: number, y: number): Flow {
  sync()
  const tx = Math.floor(x)
  const ty = Math.floor(y)
  const key = chunkAt(tx, ty)
  let grid = flows.get(key)
  if (!grid) {
    if (flows.size > 60) flows.clear()
    flows.set(key, (grid = new Float32Array(CHUNK * CHUNK * 3).fill(NaN)))
  }
  const at = tileIndex(tx, ty) * 3
  if (Number.isNaN(grid[at]!)) {
    const f = current(tx + 0.5, ty + 0.5)
    grid[at] = f.x
    grid[at + 1] = f.y
    grid[at + 2] = f.force
  }
  return {x: grid[at]!, y: grid[at + 1]!, force: grid[at + 2]!}
}

// --- Światło pod wodą ---

/** Na dnie tańczą jasne siatki słońca, a z głębokością ubywa czerwieni */
export function sunkenLight(material: MeshStandardMaterial): MeshStandardMaterial {
  const dressed = material.onBeforeCompile
  material.onBeforeCompile = (shader, renderer) => {
    dressed.call(material, shader, renderer)
    shader.uniforms.uWaves = env.time
    shader.uniforms.uFrost = env.ice
    shader.uniforms.uSunColor = env.sunColor
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        /* glsl */ `#include <common>
        uniform float uWaves, uFrost;
        uniform vec3 uSunColor;
        float caustic(vec2 uv, float t) {
          vec2 p = mod(uv, 6.2831853) - 250.0;
          vec2 q = p;
          float c = 1.0;
          for (int n = 0; n < 3; n++) {
            float s = t * (1.0 - 3.5 / float(n + 1));
            q = p + vec2(cos(s - q.x) + sin(s + q.y), sin(s - q.y) + cos(s + q.x));
            c += 1.0 / length(vec2(p.x / (sin(q.x + s) / 0.005), p.y / (cos(q.y + s) / 0.005)));
          }
          return pow(abs(1.17 - pow(c / 3.0, 1.4)), 8.0);
        }`
      )
      .replace(
        '#include <emissivemap_fragment>',
        /* glsl */ `#include <emissivemap_fragment>
        float sunk = ${(-WATER_LEVEL).toFixed(2)} * -1.0 - vSpot.y;
        if (sunk > 0.0) {
          float web = caustic(vSpot.xz * 2.1, uWaves * 0.42) * smoothstep(0.02, 0.22, sunk) * smoothstep(1.7, 0.5, sunk);
          totalEmissiveRadiance += diffuseColor.rgb * uSunColor * min(web, 1.8) * 1.25 * (1.0 - uNight) * (1.0 - uFrost);
          diffuseColor.rgb *= mix(vec3(1.0), vec3(0.2, 0.74, 0.78), smoothstep(0.0, 0.75, sunk));
        }`
      )
  }
  material.customProgramCacheKey = () => 'grunt3d'
  return material
}

// --- Tafla ---

/** Deszcz robi kręgi na wodzie; ustawia go pogoda co klatkę */
export const rain = {value: 0}

/** Lód i śnieg według kalendarza: `env` ma je już zmienione przez krainę, w której stoi kamera, a tafla sięga do sąsiednich */
const season = {ice: {value: 0}, snow: {value: 0}}
export function freeze({ice, snow}: Year): void {
  season.ice.value = ice
  season.snow.value = snow
}
/** 1 = zawsze skute lodem, -1 = nigdy, 0 = zależy od pory roku */
const CHILL = BIOME_IDS.map(id => ({mroz: 1, gorac: -1, wiosna: -1, jesien: -1, chlod: 0, zwykly: 0})[BIOME[id].climate])

const VERTEX = /* glsl */ `
#include <fog_pars_vertex>
attribute float depth;
attribute vec3 flow;
attribute float chill;
uniform float uTime, uIce, uSnow;
varying vec2 vFrost;
uniform vec3 uWind;
varying vec3 vSpot;
varying float vDepth;
varying vec3 vFlow;
void main() {
  vec4 spot = modelMatrix * vec4(position, 1.0);
  vDepth = depth;
  vFlow = flow;
  vFrost = mix(vec2(uIce, uSnow), vec2(step(0.0, chill)), abs(chill));
  vec2 p = spot.xz;
  // Na rzece fala idzie z nurtem, na jeziorze z wiatrem
  vec2 way = normalize(mix(uWind.xz, flow.xy + vec2(0.0001), flow.z));
  float a = dot(p, way);
  float b = dot(p, vec2(-way.y, way.x));
  float t = uTime;
  float wave = sin(a * 2.6 - t * 1.9 + sin(b * 1.7 + t * 0.6) * 1.3) * 0.5
    + sin(a * 1.3 + b * 2.9 - t * 1.25) * 0.32
    + sin(b * 4.1 - a * 3.3 + t * 2.1) * 0.18;
  float height = mix(0.014, 0.036, smoothstep(0.2, 1.8, depth)) * (0.6 + uWind.y * 1.3);
  spot.y += wave * height * smoothstep(-0.02, 0.2, depth) * (1.0 - vFrost.x);
  vSpot = spot.xyz;
  vec4 mvPosition = viewMatrix * spot;
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}
`

const FRAGMENT = /* glsl */ `
#include <common>
#include <fog_pars_fragment>
uniform float uTime, uNight, uRain;
varying vec2 vFrost;
uniform vec3 uSkyTop, uSkyLow, uSun, uSunColor;
uniform sampler2D uGlowMap;
uniform vec4 uGlowRect;
varying vec3 vSpot;
varying float vDepth;
varying vec3 vFlow;

float roll(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float soft(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(roll(i), roll(i + vec2(1, 0)), f.x), mix(roll(i + vec2(0, 1)), roll(i + vec2(1, 1)), f.x), f.y);
}
/** Odległość od krawędzi komórki (x) i jej numer (y): spękany lód i kra */
vec2 plates(vec2 p) {
  vec2 cell = floor(p), f = fract(p), near = vec2(0.0), shift = vec2(0.0);
  float best = 9.0, id = 0.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 g = vec2(x, y);
    vec2 r = g + vec2(roll(cell + g), roll(cell + g + 31.0)) * 0.86 + 0.07 - f;
    float d = dot(r, r);
    if (d < best) { best = d; near = r; shift = g; id = roll(cell + g + 7.0); }
  }
  float edge = 9.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 g = shift + vec2(x, y);
    vec2 r = g + vec2(roll(cell + g), roll(cell + g + 31.0)) * 0.86 + 0.07 - f;
    if (dot(near - r, near - r) > 0.0001) edge = min(edge, dot(0.5 * (near + r), normalize(r - near)));
  }
  return vec2(edge, id);
}
/** Krąg po kropli: ośmiokąt, bo okrągły nie pasuje do kanciastego świata */
float drops(vec2 p, float t) {
  vec2 cell = floor(p);
  float seed = roll(cell);
  float age = fract(t + seed * 7.0);
  vec2 q = abs(fract(p) - 0.5 - (vec2(roll(cell + floor(t + seed * 7.0)), roll(cell + 5.0)) - 0.5) * 0.4);
  float d = max(max(q.x, q.y), (q.x + q.y) * 0.7071);
  float r = age * 0.3;
  return smoothstep(0.035, 0.012, abs(d - r)) * (1.0 - age) * step(0.25, seed);
}
void main() {
  if (vDepth < -0.02) discard;
  float depth = max(0.0, vDepth);
  vec3 toEye = normalize(cameraPosition - vSpot);
  vec3 facet = normalize(cross(dFdx(vSpot), dFdy(vSpot)));
  if (facet.y < 0.0) facet = -facet;
  vec3 n = normalize(vec3(facet.x * 2.6, facet.y, facet.z * 2.6));
  float ring = 0.0;
  if (uRain > 0.02) ring = (drops(vSpot.xz * 1.9, uTime * 1.3) + drops(vSpot.xz * 2.7 + 13.0, uTime * 1.7)) * uRain;

  // Kolor od głębokości: przy brzegu szkło, dalej butelkowa zieleń, w głębi granat
  float murk = 1.0 - exp(-depth * mix(0.95, 0.85, vFlow.z));
  vec3 shallow = vec3(0.02, 0.5, 0.49);
  vec3 middle = vec3(0.005, 0.31, 0.37);
  vec3 bottom = vec3(0.005, 0.075, 0.145);
  vec3 body = mix(mix(shallow, middle, smoothstep(0.0, 0.62, depth)), bottom, smoothstep(0.55, 2.1, depth));
  float grey = dot(uSkyLow, vec3(0.3, 0.6, 0.1));
  vec3 day = mix(vec3(1.0), vec3(0.16, 0.25, 0.52), uNight) * mix(0.62, 1.0, smoothstep(0.3, 0.75, grey + uNight));
  float lean = dot(n, uSun);
  body *= day * (0.86 + 0.3 * lean);

  float grazing = 1.0 - clamp(dot(n, toEye), 0.0, 1.0);
  float mirror = 0.05 + 0.8 * pow(grazing, 3.2);
  vec3 bounce = reflect(-toEye, n);
  vec3 sky = mix(uSkyLow, uSkyTop, pow(clamp(bounce.y, 0.0, 1.0), 0.55));
  vec3 color = mix(body, sky, mirror);
  float alpha = clamp(max(murk * 0.93 + 0.1, mirror * 1.1), 0.0, 0.97);

  // Słońce i księżyc: szeroki blask na ściankach i ostre iskry
  float aim = max(0.0, dot(bounce, uSun));
  float open = smoothstep(0.35, 0.8, grey + uNight * 0.6);
  color += uSunColor * (pow(aim, 22.0) * 0.2 + pow(aim, 240.0) * mix(2.6, 1.3, uNight)) * open;
  alpha = max(alpha, clamp(pow(aim, 60.0), 0.0, 1.0) * 0.9 * open);

  // Piana: stały rąbek i fala, która co chwilę podchodzi pod brzeg
  float ragged = soft(vSpot.xz * 3.1 + vec2(uTime * 0.13, -uTime * 0.1));
  float rim = smoothstep(0.05, 0.03, depth + (ragged - 0.42) * 0.13 + sin(uTime * 1.2 + ragged * 6.0) * 0.012);
  float swash = smoothstep(0.86, 0.97, sin(depth * 17.0 + uTime * 1.15 + ragged * 3.0)) * smoothstep(0.34, 0.14, depth) * (1.0 - vFlow.z) * step(0.35, ragged);
  float foam = max(rim * 0.8, swash * 0.6);
  foam = max(foam, ring * 0.55);
  color = mix(color, vec3(0.93, 0.98, 1.0) * day, foam);
  alpha = max(alpha, foam * 0.92);

  // Lampy odbijają się pionową smugą w stronę patrzącego
  vec2 pool = (vSpot.xz - uGlowRect.xy) / uGlowRect.z;
  if (uGlowRect.w > 0.001 && pool.x > 0.0 && pool.y > 0.0 && pool.x < 1.0 && pool.y < 1.0) {
    vec2 away = -normalize(toEye.xz + vec2(0.0001)) / uGlowRect.z;
    vec2 wobble = n.xz * 2.2 / uGlowRect.z;
    vec3 lit = textureLod(uGlowMap, pool + wobble, 0.0).rgb * 0.34;
    lit += textureLod(uGlowMap, pool + away * 0.8 + wobble * 1.5, 0.0).rgb * 0.3;
    lit += textureLod(uGlowMap, pool + away * 1.7 + wobble * 2.0, 0.0).rgb * 0.22;
    lit += textureLod(uGlowMap, pool + away * 2.8 + wobble * 2.6, 0.0).rgb * 0.14;
    lit *= uGlowRect.w * (0.35 + 0.9 * mirror);
    color += lit;
    alpha = max(alpha, clamp(dot(lit, vec3(0.5)), 0.0, 0.85));
  }

  // Lód: jezioro zamarza całe, a na rzece zostaje czarny pas wody z krą
  if (vFrost.x > 0.01) {
    float reach = vFrost.x * 1.5 - vFlow.z * smoothstep(0.16, 0.42, depth) * 1.2 - (1.0 - vFlow.z) * smoothstep(0.4, 2.0, depth) * 0.35;
    vec2 cut = plates(vSpot.xz * mix(0.62, 0.95, vFlow.z));
    float solid = smoothstep(0.0, 0.06, reach - cut.y * 0.55 - 0.05);
    if (solid > 0.0) {
      float crack = smoothstep(0.035, 0.012, cut.x) * step(0.3, soft(vSpot.xz * 0.9 + 3.0));
      float gap = vFlow.z * smoothstep(0.075, 0.05, cut.x) * smoothstep(0.1, 0.3, depth);
      vec3 frost = mix(vec3(0.5, 0.71, 0.8), vec3(0.68, 0.84, 0.9), cut.y) * mix(1.0, 0.72, smoothstep(0.2, 1.7, depth));
      frost = mix(frost, vec3(0.93, 0.97, 1.0), crack * 0.8);
      float drift = smoothstep(0.42, 0.5, soft(vSpot.xz * 0.75) * 0.75 + cut.y * 0.25 + (1.0 - smoothstep(0.0, 0.25, depth)) * 0.4) * vFrost.y;
      frost = mix(frost, vec3(0.86, 0.91, 0.98), drift * 0.92);
      frost *= day * (0.92 + 0.12 * uSun.y);
      frost = mix(frost, sky, 0.5 * pow(grazing, 3.0) * (1.0 - drift));
      frost += uSunColor * pow(max(0.0, dot(reflect(-toEye, vec3(0.0, 1.0, 0.0)), uSun)), 60.0) * 0.5 * (1.0 - drift) * open;
      solid *= 1.0 - gap;
      color = mix(color, frost, solid);
      alpha = mix(alpha, 0.93, solid);
    }
  }
  gl_FragColor = vec4(color, alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}
`

export const WATER_MATERIAL = new ShaderMaterial({
  vertexShader: VERTEX,
  fragmentShader: FRAGMENT,
  transparent: true,
  depthWrite: false,
  fog: true,
  uniforms: {
    ...UniformsUtils.clone(UniformsLib.fog),
    uTime: env.time,
    uNight: env.night,
    uIce: season.ice,
    uSnow: season.snow,
    uRain: rain,
    uWind: env.wind,
    uSkyTop: env.skyTop,
    uSkyLow: env.skyLow,
    uSun: env.sun,
    uSunColor: env.sunColor,
    uGlowMap: env.glowMap,
    uGlowRect: env.glowRect
  }
})
zapowiedz('woda', WATER_MATERIAL, 'gola')

/** Trójkąty terenu, które choć jednym rogiem są pod wodą: tafla ma te same krawędzie, więc linia brzegu jest dokładna */
export interface WaterSheet {
  position: number[]
  depth: number[]
  /** Rodzaj terenu na trójkąt */
  kind: Terrain[]
}

export function waterMesh(c: ClientChunk, sheet: WaterSheet): Mesh {
  sync()
  const x0 = c.cx * CHUNK
  const z0 = c.cy * CHUNK
  const n = sheet.depth.length
  const flow = new Float32Array(n * 3)
  const chill = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    const x = x0 + sheet.position[i * 3]!
    const z = z0 + sheet.position[i * 3 + 2]!
    const f = current(x, z)
    const kind = sheet.kind[Math.floor(i / 3)]!
    const river = kind === Terrain.RIVER || !isWater(kind) ? f.force : f.force * 0.35
    flow.set([f.x, f.y, river], i * 3)
    const {a, b, t} = blendAt(Math.floor(x), Math.floor(z))
    chill[i] = CHILL[a]! * (1 - t) + CHILL[b]! * t
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(new Float32Array(sheet.position), 3))
  g.setAttribute('depth', new BufferAttribute(new Float32Array(sheet.depth), 1))
  g.setAttribute('flow', new BufferAttribute(flow, 3))
  g.setAttribute('chill', new BufferAttribute(chill, 1))
  g.computeBoundingSphere()
  const mesh = new Mesh(g, WATER_MATERIAL)
  mesh.position.y = WATER_LEVEL
  mesh.renderOrder = 1
  return mesh
}

/** Głębokość wody w punkcie; ujemna na lądzie */
export const depthAt = (x: number, y: number): number => WATER_LEVEL - world.gen.height(x, y)

/** Czy to otwarta woda: samo pole i wszystkie dookoła */
export function openWater(x: number, y: number): boolean {
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (!isWater(world.kind(x + dx, y + dy))) return false
  return true
}

export const sameChunk = (c: ClientChunk, x: number, y: number): boolean => toChunk(x) === c.cx && toChunk(y) === c.cy
