import {
  AdditiveBlending,
  BufferAttribute,
  Color,
  DoubleSide,
  Group,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  MeshBasicMaterial,
  type Scene,
  ShaderMaterial,
  UniformsLib,
  UniformsUtils,
  Vector3
} from 'three'
import {hourAt} from '../../shared/climate.ts'
import {clamp, smooth} from '../../shared/geo.ts'
import {chance, sequence} from '../../shared/random.ts'
import {silaOf} from '../../shared/skutki.ts'
import {HighClouds} from './clouds.ts'
import type {Frame} from './diorama.ts'
import {env} from './env.ts'
import {Shape, type Vec} from './kit.ts'
import {zapowiedz} from './shadery.ts'
import {rain} from './water.ts'
import {world} from '../world.ts'

/** Co leci z nieba. Każda drobina jest kopią liczoną w całości na karcie: procesor zmienia tylko kilka liczb na klatkę. */
type Kind = 'krople' | 'plusk' | 'platki' | 'liscie' | 'kwiecie' | 'puch' | 'mgla' | 'swietliki' | 'piach' | 'tuman' | 'opar'

const HEAD = /* glsl */ `
#include <common>
#include <fog_pars_vertex>
attribute vec4 seed;
uniform vec3 uBox, uMid, uDrift;
uniform float uShare, uSize, uTime, uLong;
varying vec4 vSeed;
varying vec2 vAt;
varying vec3 vSpot;
varying float vFade;
mat3 spin(vec3 a) {
  vec3 s = sin(a), c = cos(a);
  return mat3(c.y * c.z, c.y * s.z, -s.y, s.x * s.y * c.z - c.x * s.z, s.x * s.y * s.z + c.x * c.z, s.x * c.y, c.x * s.y * c.z + s.x * s.z, c.x * s.y * s.z - s.x * c.z, c.x * c.y);
}
void main() {
  vSeed = seed;
  vAt = position.xy;
  // Chmura drobin zawija się dookoła kamery, więc nigdy się nie kończy i nie trzeba jej przesuwać
  vec3 p = seed.xyz * uBox + uDrift * (0.8 + seed.w * 0.4);
  p = mod(p - uMid + uBox * 0.5, uBox) + uMid - uBox * 0.5;
  vec3 rim = abs(p - uMid) / (uBox * 0.5);
  vFade = 1.0 - smoothstep(0.8, 1.0, max(rim.x, rim.z));
  vec3 toCam = cameraPosition - p;
  float far = length(toCam);
  vec3 side = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
  vec3 up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
  vec3 at;
`
const TAIL = /* glsl */ `
  if (seed.w > uShare) at = vec3(0.0, -99.0, 0.0);
  vSpot = at;
  vec4 mvPosition = viewMatrix * vec4(at, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}
`
const STREAK = /* glsl */ `
    vec3 way = normalize(uDrift + vec3(0.0001));
    vec3 across = normalize(cross(way, toCam));
    at = p - way * position.y * uLong * (0.7 + seed.w * 0.6) + across * position.x * max(0.006, far * 0.0011) * uSize;`
/** Kłąb pyłu albo mgły: miękka plama zwrócona do oka, rozciągnięta z wiatrem */
const CLOUD = /* glsl */ `
    vec2 q = position.xy * max(2.0 + seed.x * 3.0, far * 0.09) * uSize;
    at = p + side * q.x * 1.7 + up * q.y;
    // Z góry kłęby nakładają się na siebie, a gracz ma nadal widzieć, gdzie stoi
    vFade *= smoothstep(1.0, 5.0, far) * (0.6 + 0.4 * sin(uTime * 0.8 + seed.z * 30.0)) * (1.0 - 0.8 * smoothstep(0.4, 0.75, toCam.y / far));`
/** Ziemia przecina kłąb zwrócony do oka równą kreską w poprzek ekranu, więc kłąb znika, zanim jej dotknie */
const OVER_GROUND = 'a *= smoothstep(0.4, 2.6, vSpot.y - uMid.y + uBox.y * 0.5);'
/** Jak z drobiny zrobić bryłę: smuga wzdłuż lotu, płatek zwrócony do oka albo koziołkujący liść */
const SHAPES: Record<Kind, string> = {
  krople: STREAK,
  piach: STREAK,
  tuman: CLOUD,
  opar: CLOUD,
  plusk: /* glsl */ `
    float beat = fract(uTime * 1.9 + seed.y * 9.0);
    p.y = uMid.y;
    float r = 0.02 + beat * 0.07;
    at = p + vec3(position.x * r, position.y * 0.06 * sin(beat * 3.14), position.z * r) * uSize;
    vFade *= 1.0 - beat;`,
  platki: /* glsl */ `
    p.x += sin(uTime * (0.7 + seed.x) + seed.z * 40.0) * 0.22;
    p.z += cos(uTime * (0.6 + seed.y) + seed.x * 40.0) * 0.22;
    float s = max(0.012 + seed.w * 0.016, far * 0.0013) * uSize;
    float a = uTime * (seed.y - 0.5) * 3.0 + seed.x * 6.0;
    vec2 q = vec2(position.x * cos(a) - position.y * sin(a), position.x * sin(a) + position.y * cos(a));
    at = p + (side * q.x + up * q.y) * s;`,
  liscie: /* glsl */ `
    p.x += sin(uTime * (0.9 + seed.x * 0.8) + seed.z * 40.0) * 0.45;
    p.z += cos(uTime * (0.8 + seed.y * 0.8) + seed.x * 40.0) * 0.45;
    at = p + spin(vec3(uTime * (1.1 + seed.y * 2.0), uTime * (0.6 + seed.x), seed.z * 6.0)) * position * max(0.045, far * 0.0032) * uSize;`,
  kwiecie: /* glsl */ `
    p.x += sin(uTime * (0.7 + seed.x) + seed.z * 40.0) * 0.4;
    p.z += cos(uTime * (0.6 + seed.y) + seed.x * 40.0) * 0.4;
    at = p + spin(vec3(uTime * (0.8 + seed.y * 1.4), uTime * (0.5 + seed.x), seed.z * 6.0)) * position * max(0.026, far * 0.0021) * uSize;`,
  puch: /* glsl */ `
    p.y += sin(uTime * 0.5 + seed.x * 30.0) * 0.4;
    p.x += sin(uTime * 0.3 + seed.y * 30.0) * 0.6;
    float s = max(0.01, far * 0.0011) * uSize * (0.6 + seed.w * 0.8);
    at = p + (side * position.x + up * position.y) * s;`,
  swietliki: /* glsl */ `
    p.x += sin(uTime * (0.3 + seed.x * 0.4) + seed.z * 40.0) * 0.7;
    p.z += cos(uTime * (0.25 + seed.y * 0.4) + seed.x * 40.0) * 0.7;
    p.y += sin(uTime * 0.7 + seed.y * 30.0) * 0.2;
    float beat = smoothstep(0.1, 0.9, sin(uTime * (0.9 + seed.y * 0.9) + seed.x * 50.0));
    at = p + (side * position.x + up * position.y) * max(0.05, far * 0.0048) * uSize * (0.5 + beat * 0.5);
    vFade *= beat;`,
  mgla: /* glsl */ `
    vec3 flat_ = normalize(vec3(side.x, 0.0, side.z));
    float wide = (2.6 + seed.x * 3.4) * uSize;
    p.y = uMid.y;
    at = p + flat_ * position.x * wide + vec3(0.0, (position.y * 0.5 + 0.5) * (0.55 + seed.w * 0.9) * uSize, 0.0);
    // Płaty stoją pionowo, więc z góry widać by było paski, a nie mgłę. Tam wystarcza sama barwa powietrza.
    vFade *= smoothstep(0.6, 3.0, far) * (1.0 - smoothstep(0.3, 0.5, toCam.y / far));`
}
const COLORS: Record<Kind, string> = {
  krople: `c = mix(uSkyLow, vec3(1.0), 0.45) * 1.05; a = 0.34 * (1.0 - vAt.y * 0.75);`,
  piach: `c = mix(vec3(0.5, 0.28, 0.1), vec3(1.0, 0.9, 0.68), step(0.45, vSeed.x)); a = 0.75 * (1.0 - vAt.y * 0.75);`,
  tuman: `float soft = max(0.0, 1.0 - dot(vAt, vAt)); c = mix(vec3(0.62, 0.36, 0.13), vec3(0.86, 0.6, 0.3), vSeed.y); a = soft * soft * 0.6;`,
  opar: `float soft = max(0.0, 1.0 - dot(vAt, vAt)); c = mix(uSkyLow, vec3(1.0), 0.35 + vSeed.y * 0.3); a = soft * soft * 0.55;`,
  plusk: `c = mix(uSkyLow, vec3(1.0), 0.6); a = 0.55;`,
  platki: `c = mix(uSkyLow, vec3(1.0), 0.75) * 1.1; a = 0.95;`,
  liscie: `c = seedColor(vSeed.x) * shade; a = 1.0;`,
  kwiecie: `c = mix(vec3(0.98, 0.66, 0.74), vec3(1.0, 0.93, 0.93), step(0.45, vSeed.x)) * shade * 1.05; a = 1.0;`,
  puch: `c = mix(vec3(1.0, 0.97, 0.85), vec3(1.0), vSeed.x); a = 0.75;`,
  swietliki: `float ember = max(0.0, 1.0 - length(vAt)); c = mix(vec3(0.55, 1.0, 0.12), vec3(1.0, 1.0, 0.6), ember) * 2.4; a = ember * ember;`,
  mgla: `c = uSkyLow * 1.02; a = pow(max(0.0, 1.0 - vAt.x * vAt.x), 1.6) * sin(clamp(vAt.y * 0.5 + 0.5, 0.0, 1.0) * 3.14159) * 0.3;`
}

const material = (kind: Kind): ShaderMaterial =>
  new ShaderMaterial({
    transparent: true,
    depthWrite: kind === 'liscie' || kind === 'kwiecie',
    side: DoubleSide,
    fog: true,
    uniforms: {
      ...UniformsUtils.clone(UniformsLib.fog),
      uBox: {value: new Vector3(20, 10, 20)},
      uMid: {value: new Vector3()},
      uDrift: {value: new Vector3()},
      uShare: {value: 0},
      uSize: {value: 1},
      uLong: {value: 0.5},
      uTime: env.time,
      uNight: env.night,
      uSkyLow: env.skyLow,
      uGlowMap: env.glowMap,
      uGlowRect: env.glowRect
    },
    vertexShader: HEAD + SHAPES[kind] + TAIL,
    fragmentShader: /* glsl */ `
      #include <common>
      #include <fog_pars_fragment>
      uniform float uNight;
      uniform vec3 uSkyLow;
      uniform sampler2D uGlowMap;
      uniform vec4 uGlowRect;
      uniform vec3 uBox, uMid;
      varying vec4 vSeed;
      varying vec2 vAt;
      varying vec3 vSpot;
      varying float vFade;
      vec3 seedColor(float s) {
        return s < 0.35 ? vec3(0.86, 0.5, 0.05) : s < 0.6 ? vec3(0.8, 0.26, 0.04) : s < 0.8 ? vec3(0.56, 0.13, 0.04) : vec3(0.6, 0.42, 0.1);
      }
      void main() {
        vec3 c;
        float a;
        float shade = 0.72 + 0.4 * abs(fract(vSeed.y * 5.0 + dot(normalize(cross(dFdx(vSpot), dFdy(vSpot))), vec3(0.3, 0.8, 0.4)) * 0.5) - 0.5) * 2.0;
        ${COLORS[kind]}
        c *= mix(1.0, ${kind === 'liscie' || kind === 'kwiecie' ? '0.16' : '0.75'}, uNight);
        // W stożku latarni widać każdą kroplę
        vec2 pool = (vSpot.xz - uGlowRect.xy) / uGlowRect.z;
        if (uGlowRect.w > 0.001 && pool.x > 0.0 && pool.y > 0.0 && pool.x < 1.0 && pool.y < 1.0) {
          vec3 lit = textureLod(uGlowMap, pool, 0.0).rgb * uGlowRect.w * smoothstep(1.9, 0.6, vSpot.y);
          c += c * lit * 1.6 + lit * 0.12;
        }
        ${kind === 'tuman' || kind === 'opar' ? OVER_GROUND : ''}
        a *= vFade;
        if (a < 0.004) discard;
        gl_FragColor = vec4(c, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`
  })

const fan = (n: number, star = 1): number[] => {
  const out: number[] = []
  const at = (i: number): [number, number, number] => {
    const a = (i / n) * Math.PI * 2
    const r = i % 2 ? star : 1
    return [Math.cos(a) * r, Math.sin(a) * r, 0]
  }
  for (let i = 1; i < n - 1; i++) out.push(...at(0), ...at(i), ...at(i + 1))
  return out
}
const LEAF = [-1, 0, 0, 0, 0.55, 0.16, 1, 0, 0, -1, 0, 0, 1, 0, 0, 0, -0.55, 0.16]
const DROP = [-1, 0, 0, 1, 0, 0, 0, 1, 0]
const SHEET = [-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, 1, 1, 0, -1, 1, 0]
const MESHES: Record<Kind, readonly number[]> = {
  krople: DROP,
  piach: DROP,
  tuman: SHEET,
  opar: SHEET,
  // Korona z trzech ząbków
  plusk: [0, 1, 2.093].flatMap((_, i) => {
    const [a, b] = [i * 2.094, i * 2.094 + 1.5]
    return [Math.cos(a), 0, Math.sin(a), Math.cos(b), 0, Math.sin(b), Math.cos((a + b) / 2) * 1.4, 1, Math.sin((a + b) / 2) * 1.4]
  }),
  platki: fan(6),
  liscie: LEAF,
  kwiecie: LEAF,
  puch: fan(5),
  swietliki: fan(8),
  mgla: SHEET
}
for (const kind of Object.keys(SHAPES) as Kind[]) zapowiedz(`pogoda-${kind}`, material(kind), 'gola')

const MOST: Record<Kind, number> = {
  krople: 2600,
  plusk: 700,
  platki: 4200,
  liscie: 300,
  kwiecie: 260,
  puch: 130,
  mgla: 60,
  swietliki: 150,
  piach: 1500,
  tuman: 110,
  opar: 110
}

export class Swarm {
  readonly mesh: Mesh<InstancedBufferGeometry, ShaderMaterial>
  readonly #most: number
  #strength = 0
  readonly #flight = new Vector3()

  constructor(scene: Scene, kind: Kind, high: boolean) {
    this.#most = Math.round(MOST[kind] * (high ? 1 : 0.3))
    const g = new InstancedBufferGeometry()
    g.setAttribute('position', new BufferAttribute(new Float32Array(MESHES[kind]), 3))
    const random = sequence(kind.length * 91 + 5)
    g.setAttribute('seed', new InstancedBufferAttribute(Float32Array.from({length: this.#most * 4}, random), 4))
    g.instanceCount = this.#most
    this.mesh = new Mesh(g, material(kind))
    this.mesh.frustumCulled = false
    this.mesh.renderOrder = 4
    scene.add(this.mesh)
  }

  /** `strength` 0-1 mówi, jaka część drobin lata; reszta to wielkość chmury i prędkość */
  update(
    dt: number,
    strength: number,
    mid: Vector3,
    box: readonly [number, number, number],
    vx: number,
    vy: number,
    vz: number,
    size = 1,
    long = 0.5
  ): void {
    this.#strength += (strength - this.#strength) * Math.min(1, dt * 1.5)
    if (dt > 1) this.#strength = strength
    const {uniforms: u} = this.mesh.material
    this.mesh.visible = this.#strength > 0.005
    this.#flight.x += vx * dt
    this.#flight.y += vy * dt
    this.#flight.z += vz * dt
    if (!this.mesh.visible) return
    u.uShare!.value = this.#strength
    ;(u.uMid!.value as Vector3).copy(mid)
    ;(u.uBox!.value as Vector3).set(...box)
    ;(u.uDrift!.value as Vector3).copy(this.#flight)
    u.uSize!.value = size
    u.uLong!.value = long
  }
}

/** Kanciasty piorun: łamana z rozgałęzieniami, świeci przez ułamek sekundy */
class Bolt {
  readonly #group = new Group()
  readonly #core = new MeshBasicMaterial({
    color: new Color(3.2, 3.4, 4.4),
    fog: false,
    transparent: true,
    blending: AdditiveBlending,
    depthWrite: false
  })
  #slot = -1

  constructor(scene: Scene) {
    this.#group.visible = false
    scene.add(this.#group)
  }

  #strike(slot: number): void {
    for (const old of this.#group.children) (old as Mesh).geometry.dispose()
    this.#group.clear()
    const random = sequence(slot)
    const s = new Shape()
    const arm = (from: Vec, to: Vec, r: number, depth: number): void => {
      const points: Vec[] = [from]
      const n = 5 + depth * 2
      for (let i = 1; i <= n; i++) {
        const t = i / n
        const wild = i < n ? (1.5 + depth * 0.5) * (1 - t * 0.4) : 0
        points.push([
          from[0] + (to[0] - from[0]) * t + (random() - 0.5) * wild * 2,
          from[1] + (to[1] - from[1]) * t + (random() - 0.5) * 0.8,
          from[2] + (to[2] - from[2]) * t + (random() - 0.5) * wild * 2
        ])
        const p = points[i]!
        if (depth && i > 1 && i < n && random() < 0.5) {
          arm(p, [p[0] + (random() - 0.5) * 9, p[1] * (0.25 + random() * 0.4), p[2] + (random() - 0.5) * 9], r * 0.45, depth - 1)
        }
      }
      s.tube(points, r, '#ffffff', {sides: 3, r2: r * 0.35, caps: false})
    }
    arm([(random() - 0.5) * 8, 27, (random() - 0.5) * 8], [0, 0, 0], 0.15, 2)
    this.#group.add(new Mesh(s.build(), this.#core))
  }

  update(f: Frame): void {
    const {flash, camera} = f.stage
    this.#group.visible = flash > 0.02
    if (!this.#group.visible) return
    const slot = Math.floor(f.time / 700)
    if (slot !== this.#slot) {
      this.#slot = slot
      this.#strike(slot)
      // Kilka możliwych miejsc, zawsze tych samych; pokazujemy to, które jest przed oczami, bo piorun za plecami nic nie daje
      const ahead = camera.getWorldDirection(new Vector3())
      let best = -Infinity
      for (let i = 0; i < 7; i++) {
        const a = chance(slot, i, 3) * 6.283
        const r = 26 + chance(slot, i, 4) * 34
        const score = Math.cos(a) * ahead.x + Math.sin(a) * ahead.z
        if (score < best) continue
        best = score
        this.#group.position.set(f.x + Math.cos(a) * r, 0, f.y + Math.sin(a) * r)
      }
    }
    this.#core.opacity = clamp(flash * 1.4, 0, 1)
  }
}

/** Deszcz, śnieg, mgła, liście, płatki, puch i pioruny wokół kamery */
export class Skyfall {
  readonly #scene: Scene
  readonly #swarms = new Map<Kind, Swarm>()
  readonly #bolt: Bolt
  readonly #clouds: HighClouds
  readonly #mid = new Vector3()
  readonly #high = new Vector3()

  constructor(scene: Scene) {
    this.#scene = scene
    this.#bolt = new Bolt(scene)
    this.#clouds = new HighClouds(scene)
  }

  #run(
    kind: Kind,
    f: Frame,
    strength: number,
    ...rest: [Vector3, readonly [number, number, number], number, number, number, number?, number?]
  ): void {
    let swarm = this.#swarms.get(kind)
    if (!swarm) {
      if (strength < 0.005) return
      this.#swarms.set(kind, (swarm = new Swarm(this.#scene, kind, f.stage.high)))
      swarm.update(9, strength, ...rest)
      return
    }
    swarm.update(f.dt, strength, ...rest)
  }

  update(f: Frame): void {
    const {stage} = f
    const {weather: w, year, camera} = stage
    rain.value = w.rain
    const inside = stage.inside > 0.5
    const [wx, wz] = [env.wind.value.x, env.wind.value.z]
    const blow = w.wind
    // Z oczu drobiny lecą tuż obok, z góry wypełniają cały kadr
    const wide = inside ? 15 : 12 + stage.distance * 1.15
    const tall = inside ? 9 : 4 + stage.distance * 0.42
    const mid = this.#mid
    if (inside) mid.copy(camera.position)
    else mid.set(f.x, tall * 0.5 - 0.3, f.y)
    const box = [wide, tall, wide] as const
    // Kłęby liczą wysokość od ziemi pod graczem, a nie od kamery ani od poziomu morza
    const high = this.#high.set(mid.x, tall * 0.5 - 0.3 + (stage.relief?.(f.x, f.y) ?? 0), mid.z)
    const calm = 1 - Math.max(w.rain, w.snowfall)
    const hour = stage.force.hour ?? hourAt(f.time)
    const day = 1 - env.night.value

    this.#run('krople', f, w.rain * 0.9, mid, box, wx * blow * 7, -13 - w.rain * 3, wz * blow * 7, 1, inside ? 0.42 : 0.75)
    const gale = w.snowfall * blow
    this.#run(
      'platki',
      f,
      w.snowfall ** 1.3,
      mid,
      box,
      wx * (0.5 + gale * 8),
      -0.9 - gale * 1.6,
      wz * (0.5 + gale * 8),
      1 + w.snowfall * 0.25
    )
    // Burza piaskowa leci poziomo i zasłania widok kłębami, także z góry
    const sand = silaOf('piasek', world.biome(Math.floor(f.x), Math.floor(f.y)), f.time)
    this.#run('piach', f, sand * 0.9, mid, box, wx * (5 + blow * 8), -0.4, wz * (5 + blow * 8), 1.5, 1.1)
    this.#run('tuman', f, sand, high, box, wx * (2 + blow * 3), 0, wz * (2 + blow * 3), inside ? 0.8 : 1.2)
    // Pionowe płaty mgły giną widziane z góry, więc tam idą kłęby
    const mist = inside ? 0 : smooth(0.4, 0.95, w.fog) * (1 - sand) * (1 - w.snowfall)
    this.#run('opar', f, mist, high, box, wx * (0.3 + blow), 0, wz * (0.3 + blow), 1.2)

    const fallen = smooth(0.25, 0.9, year.autumn) * (1 - year.snow) * (1 - year.bare * 0.6) * calm
    this.#run('liscie', f, fallen * (0.35 + blow * 0.65), mid, box, wx * (0.5 + blow * 3), -0.75, wz * (0.5 + blow * 3))
    this.#run('kwiecie', f, smooth(0.5, 1, year.bloom) * calm * 0.8, mid, box, wx * (0.4 + blow * 1.6), -0.42, wz * (0.4 + blow * 1.6))
    const warm =
      year.season === 'wiosna' ? smooth(0.5, 1, year.progress) : year.season === 'lato' ? 1 - smooth(0.4, 0.9, year.progress) * 0.7 : 0
    this.#run('puch', f, warm * calm * day * 0.8, mid, box, wx * (0.25 + blow * 0.8), -0.03, wz * (0.25 + blow * 0.8))

    // Mgła leży na ziemi; o świcie wstaje sama z łąk i znad wody
    const dawn = smooth(4.4, 5.4, hour) * (1 - smooth(6.3, 7.8, hour)) * (1 - blow)
    mid.set(f.x, 0.02, f.y)
    this.#run(
      'mgla',
      f,
      clamp(w.fog * 0.95 + dawn * 0.5 + gale * 0.35, 0, 1),
      mid,
      [wide * 1.15, 1, wide * 1.15],
      wx * (0.18 + gale * 4),
      0,
      wz * (0.18 + gale * 4),
      inside ? 0.8 : 1.1
    )

    // Świetliki latem po zmroku, a w mieście tylko pojedyncze
    const glow = year.season === 'lato' ? smooth(0.1, 0.4, year.progress) * smooth(0.5, 0.9, env.night.value) * calm : 0
    mid.y = 0.75
    this.#run(
      'swietliki',
      f,
      glow * (world.townAt(Math.floor(f.x), Math.floor(f.y)) ? 0.2 : 0.9),
      mid,
      [Math.min(wide, 42), 1.1, Math.min(wide, 42)],
      0,
      0,
      0
    )

    const splash = inside ? 14 : Math.min(34, wide * 0.8)
    mid.y = 0.05
    this.#run('plusk', f, inside || stage.distance < 34 ? w.rain * 0.8 : 0, mid, [splash, 1, splash], 0, 0, 0, inside ? 0.6 : 1.5)
    this.#bolt.update(f)
    this.#clouds.update(f)
  }
}
