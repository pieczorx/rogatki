import {
  AdditiveBlending,
  BufferAttribute,
  type Color,
  DoubleSide,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  ShaderMaterial,
  UniformsLib,
  UniformsUtils
} from 'three'
import {env} from './env.ts'

const MOST = 2000
const SQUARE = new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, 1, 1, 0, -1, 1, 0])

/** Wspólna oprawa: dodaje światło do tego, co już jest na obrazie, i znika we mgle */
const shining = (vertexShader: string, glow: string): ShaderMaterial =>
  new ShaderMaterial({
    uniforms: {...UniformsUtils.clone(UniformsLib.fog), uNight: env.night, uWet: env.wet},
    vertexShader: /* glsl */ `
      attribute vec4 spot, tone;
      uniform float uNight, uWet;
      varying vec2 vAt;
      varying vec3 vTone;
      varying vec2 vPlace;
      #include <fog_pars_vertex>
      ${vertexShader}`,
    fragmentShader: /* glsl */ `
      varying vec2 vAt;
      varying vec3 vTone;
      varying vec2 vPlace;
      #include <fog_pars_fragment>
      void main() {
        ${glow}
        #ifdef USE_FOG
          glow *= 1.0 - smoothstep(fogNear, fogFar, vFogDepth);
        #endif
        // Bez zamiany na barwy ekranu: na telefonie aureola dodaje się do gotowego obrazu i wypalałaby w nim dziury
        gl_FragColor = vec4(vTone * glow, 0.0);
        #include <tonemapping_fragment>
      }`,
    blending: AdditiveBlending,
    premultipliedAlpha: true,
    transparent: true,
    depthWrite: false,
    fog: true
  })

/** Aureola wisi przy żarówce i zawsze patrzy w oko */
const HALO = shining(
  /* glsl */ `
  void main() {
    vAt = position.xy;
    vPlace = spot.xz;
    vec4 mvPosition = modelViewMatrix * vec4(spot.xyz, 1.0);
    float far = -mvPosition.z;
    // Z nosem w żarówce aureola zasłoniłaby pół ekranu
    vTone = tone.rgb * uNight * smoothstep(0.35, 1.6, far);
    float size = spot.w * (0.5 + 0.2 * uWet);
    // Bliżej oka o pół własnej wielkości, żeby nie przecięła jej lampa, z której wychodzi
    mvPosition.xyz *= max(0.2, 1.0 - size * 0.55 / max(0.3, far));
    mvPosition.xy += position.xy * size;
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }`,
  /* glsl */ `
  float d = length(vAt);
  if (d > 1.0) discard;
  float k = 1.0 - d;
  float glow = k * k * k * 0.42 + exp(-d * d * 34.0) * 0.5;`
)

/** Smuga na mokrej ziemi: leży tam, gdzie promień z żarówki odbija się w stronę oka, i ciągnie się ku patrzącemu */
const STREAK = shining(
  /* glsl */ `
  void main() {
    float rise = max(0.05, spot.y - tone.w);
    vec2 toEye = cameraPosition.xz - spot.xz;
    float reach = length(toEye);
    vec2 dir = toEye / max(0.001, reach);
    float above = max(0.2, cameraPosition.y - tone.w);
    vec2 mid = spot.xz + toEye * (rise / (rise + above));
    float size = min(1.3, spot.w);
    vec2 at = mid + dir * position.y * size * 0.62 + vec2(-dir.y, dir.x) * position.x * size * 0.2;
    vAt = position.xy;
    vPlace = at;
    vTone = tone.rgb * uNight * smoothstep(0.0, 0.45, uWet);
    vec4 mvPosition = viewMatrix * vec4(at.x, tone.w + 0.065, at.y, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }`,
  /* glsl */ `
  // Asfalt nie jest lustrem: drobne nierówności tną smugę w poprzek
  float grain = 0.62 + 0.38 * sin(vPlace.x * 61.0 + sin(vPlace.y * 23.0) * 2.0) * sin(vPlace.y * 53.0 + vPlace.x * 9.0);
  float glow = exp(-vAt.x * vAt.x * 7.0) * pow(max(0.0, 1.0 - vAt.y * vAt.y), 2.0) * (1.0 - smoothstep(0.8, 1.0, abs(vAt.x))) * 0.62 * grain;`
)

/** Miękkie aureole wokół żarówek i ich odbicia w mokrej ulicy. Wszystkie razem to dwa rysowania. */
export class Halos extends Mesh<InstancedBufferGeometry, ShaderMaterial> {
  readonly #spot = new InstancedBufferAttribute(new Float32Array(MOST * 4), 4)
  readonly #tone = new InstancedBufferAttribute(new Float32Array(MOST * 4), 4)
  readonly #streaks: Mesh<InstancedBufferGeometry, ShaderMaterial>
  #n = 0

  constructor() {
    super(new InstancedBufferGeometry(), HALO)
    const g = this.geometry
    g.setAttribute('position', new BufferAttribute(SQUARE, 3))
    g.setAttribute('spot', this.#spot)
    g.setAttribute('tone', this.#tone)
    this.#streaks = new Mesh(g, STREAK)
    for (const mesh of [this, this.#streaks]) {
      mesh.frustumCulled = false
      mesh.renderOrder = 3
    }
    // Smuga leży płasko, a trójkąty bywają odwrócone, zależnie od strony patrzenia
    STREAK.side = DoubleSide
    this.visible = false
    this.name = 'poświaty'
    this.add(this.#streaks)
  }

  begin(): void {
    this.#n = 0
  }

  /** `floor` to wysokość ziemi pod lampą: na niej kładzie się odbicie */
  put(x: number, y: number, z: number, size: number, color: Color, power: number, floor: number): void {
    if (this.#n >= MOST) return
    this.#spot.setXYZW(this.#n, x, y, z, size)
    this.#tone.setXYZW(this.#n++, color.r * power, color.g * power, color.b * power, floor)
  }

  end(night: number): void {
    this.visible = this.#n > 0 && night > 0.02
    this.#streaks.visible = env.wet.value > 0.04
    this.geometry.instanceCount = this.#n
    for (const part of [this.#spot, this.#tone]) {
      part.clearUpdateRanges()
      part.addUpdateRange(0, this.#n * 4)
      part.needsUpdate = true
    }
  }
}
