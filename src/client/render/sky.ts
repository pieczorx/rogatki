import {BackSide, Color, Mesh, type PerspectiveCamera, type Scene, ShaderMaterial, SphereGeometry} from 'three'
import {env} from './env.ts'

/** Kopuła nieba: gradient, słońce, księżyc i gwiazdy. Jeździ za kamerą, więc nigdy się nie kończy. */
export class Sky {
  readonly #mesh: Mesh<SphereGeometry, ShaderMaterial>
  /** Zachmurzenie 0-1 gasi słońce i gwiazdy */
  readonly clouds = {value: 0}
  readonly disc = {value: new Color('#fff3d0')}
  /** 1 = pełnia: księżyc jest dwa razy większy i ma kratery */
  readonly full = {value: 0}
  /** Twarz na księżycu: 0 = nie ma, 1 = patrzy, 2 = mruga jednym okiem */
  readonly mina = {value: 0}

  constructor(scene: Scene) {
    const material = new ShaderMaterial({
      side: BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        top: env.skyTop,
        low: env.skyLow,
        sun: env.sun,
        night: env.night,
        clouds: this.clouds,
        disc: this.disc,
        full: this.full,
        time: env.time,
        mina: this.mina
      },
      vertexShader: `
        varying vec3 vDir;
        void main() {
          vDir = position;
          gl_Position = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.0);
          gl_Position.z = gl_Position.w * 0.99999;
        }`,
      fragmentShader: `
        varying vec3 vDir;
        uniform vec3 top, low, sun, disc;
        uniform float night, clouds, time, full, mina;
        float dot3(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
        void main() {
          vec3 d = normalize(vDir);
          float h = max(0.0, d.y);
          vec3 c = mix(low, top, pow(h, 0.55));
          float s = dot(d, sun);
          // Kanciaste słońce i księżyc, żeby pasowały do reszty świata
          vec3 side = normalize(cross(sun, vec3(0.0, 1.0, 0.0)));
          vec3 up = cross(side, sun);
          vec2 q = vec2(dot(d, side), dot(d, up));
          float a = atan(q.y, q.x) + 0.2;
          float corner = 0.7853981634;
          float r = length(q) * cos(mod(a, corner) - corner * 0.5);
          float open = 1.0 - clouds * 0.92;
          float size = mix(0.045, 0.036, night) * (1.0 + full * night * 1.1);
          if (s > 0.0) {
            c += disc * pow(max(0.0, s), mix(60.0, 320.0, night)) * mix(0.35, 0.16, night) * open;
            float crater = full * night * 0.3 * (step(length(q / size - vec2(0.3, 0.25)), 0.24) + step(length(q / size - vec2(-0.35, -0.1)), 0.3) + step(length(q / size - vec2(0.15, -0.45)), 0.18));
            c = mix(c, disc * mix(5.0, 1.9, night) * (1.0 - crater), smoothstep(size, size - 0.002, r) * open);
            if (mina > 0.0) {
              vec2 p = q / size;
              float oczy = 1.0 - smoothstep(0.1, 0.14, length((p - vec2(-0.34, 0.2)) * vec2(1.0, 0.75)));
              float drugie = 1.0 - smoothstep(0.1, 0.14, length((p - vec2(0.34, 0.2)) * vec2(1.0, 0.75)));
              vec2 k = p - vec2(0.34, 0.12);
              float kreska = (1.0 - smoothstep(0.03, 0.06, abs(length(k) - 0.17))) * step(0.0, k.y);
              oczy = max(oczy, mix(drugie, kreska, clamp(mina - 1.0, 0.0, 1.0)));
              float usta = (1.0 - smoothstep(0.03, 0.06, abs(length(p - vec2(0.0, 0.02)) - 0.5))) * step(p.y, -0.2);
              c = mix(c, vec3(0.16, 0.18, 0.3), max(oczy, usta) * min(1.0, mina) * night * 0.85);
            }
          }
          if (night > 0.05 && d.y > 0.0) {
            vec3 cell = floor(d * 90.0);
            float star = step(0.9965, dot3(cell)) * step(length(fract(d * 90.0) - 0.5), 0.3);
            c += vec3(0.8, 0.88, 1.0) * star * (0.5 + 0.5 * sin(time * 2.0 + dot3(cell + 5.0) * 40.0)) * night * open * smoothstep(0.02, 0.25, d.y) * 1.5;
          }
          gl_FragColor = vec4(c, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    })
    this.#mesh = new Mesh(new SphereGeometry(1, 24, 14), material)
    this.#mesh.frustumCulled = false
    this.#mesh.renderOrder = -10
    scene.add(this.#mesh)
  }

  update(camera: PerspectiveCamera): void {
    this.#mesh.position.copy(camera.position)
  }
}
