import {
  AdditiveBlending,
  BufferAttribute,
  type Color,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  ShaderMaterial,
  UniformsLib,
  UniformsUtils
} from 'three'
import {env} from './env.ts'

const MOST = 2000

/** Miękkie aureole wokół żarówek. Wszystkie razem to jedno rysowanie, bo każda jest kopią tego samego kwadratu. */
export class Halos extends Mesh<InstancedBufferGeometry, ShaderMaterial> {
  readonly #spot = new InstancedBufferAttribute(new Float32Array(MOST * 4), 4)
  readonly #tone = new InstancedBufferAttribute(new Float32Array(MOST * 4), 4)
  #n = 0

  constructor() {
    const material = new ShaderMaterial({
      uniforms: {...UniformsUtils.clone(UniformsLib.fog), uNight: env.night, uWet: env.wet},
      vertexShader: /* glsl */ `
        attribute vec4 spot, tone;
        uniform float uNight, uWet;
        varying vec2 vAt;
        varying vec4 vTone;
        #include <fog_pars_vertex>
        void main() {
          vAt = position.xy;
          vec4 mvPosition = modelViewMatrix * vec4(spot.xyz, 1.0);
          float far = -mvPosition.z;
          // Z nosem w żarówce aureola zasłoniłaby pół ekranu
          vTone = vec4(tone.rgb, tone.w * uNight * smoothstep(0.35, 1.6, far));
          float size = spot.w * (0.5 + 0.35 * uWet);
          // Bliżej oka o pół własnej wielkości, żeby nie przecięła jej lampa, z której wychodzi
          mvPosition.xyz *= max(0.2, 1.0 - size * 0.55 / max(0.3, far));
          mvPosition.xy += position.xy * size;
          gl_Position = projectionMatrix * mvPosition;
          #include <fog_vertex>
        }`,
      fragmentShader: /* glsl */ `
        varying vec2 vAt;
        varying vec4 vTone;
        #include <fog_pars_fragment>
        void main() {
          float d = length(vAt);
          if (d > 1.0) discard;
          float k = 1.0 - d;
          float glow = k * k * k * 0.42 + exp(-d * d * 34.0) * 0.5;
          float seen = 1.0;
          #ifdef USE_FOG
            seen = 1.0 - smoothstep(fogNear, fogFar, vFogDepth);
          #endif
          gl_FragColor = vec4(vTone.rgb * vTone.w * glow * seen, 0.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
      blending: AdditiveBlending,
      premultipliedAlpha: true,
      transparent: true,
      depthWrite: false,
      fog: true
    })
    super(new InstancedBufferGeometry(), material)
    const g = this.geometry
    g.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, 1, 1, 0, -1, 1, 0]), 3))
    g.setAttribute('spot', this.#spot)
    g.setAttribute('tone', this.#tone)
    this.frustumCulled = false
    this.visible = false
    this.renderOrder = 3
    this.name = 'poświaty'
  }

  begin(): void {
    this.#n = 0
  }

  put(x: number, y: number, z: number, size: number, color: Color, power: number): void {
    if (this.#n >= MOST) return
    this.#spot.setXYZW(this.#n, x, y, z, size)
    this.#tone.setXYZW(this.#n++, color.r, color.g, color.b, power)
  }

  end(night: number): void {
    this.visible = this.#n > 0 && night > 0.02
    this.geometry.instanceCount = this.#n
    for (const part of [this.#spot, this.#tone]) {
      part.clearUpdateRanges()
      part.addUpdateRange(0, this.#n * 4)
      part.needsUpdate = true
    }
  }
}
