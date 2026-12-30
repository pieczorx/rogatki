import {
  type Camera,
  Color,
  DepthTexture,
  FloatType,
  HalfFloatType,
  LinearFilter,
  Matrix4,
  Mesh,
  NearestFilter,
  OrthographicCamera,
  type PerspectiveCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  type Texture,
  Vector2,
  type WebGLRenderer,
  WebGLRenderTarget
} from 'three'

const QUAD = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`

/** Zacienienie zakamarków: patrzy na sąsiednie punkty głębi i sprawdza, ile nieba zasłaniają */
const AO = /* glsl */ `
varying vec2 vUv;
uniform sampler2D depth;
uniform mat4 unproject;
uniform vec2 pixel;
uniform float scale;
uniform float radius;
vec3 at(vec2 uv) {
  vec4 p = unproject * vec4(vec3(uv, texture2D(depth, uv).x) * 2.0 - 1.0, 1.0);
  return p.xyz / p.w;
}
void main() {
  float d = texture2D(depth, vUv).x;
  if (d >= 1.0) { gl_FragColor = vec4(1.0); return; }
  vec3 p = at(vUv);
  vec3 l = at(vUv - vec2(pixel.x, 0.0)), r = at(vUv + vec2(pixel.x, 0.0));
  vec3 b = at(vUv - vec2(0.0, pixel.y)), t = at(vUv + vec2(0.0, pixel.y));
  vec3 dx = abs(l.z - p.z) < abs(r.z - p.z) ? p - l : r - p;
  vec3 dy = abs(b.z - p.z) < abs(t.z - p.z) ? p - b : t - p;
  vec3 n = normalize(cross(dx, dy));
  float noise = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  float reach = scale * radius / max(0.2, -p.z);
  float sum = 0.0;
  const float N = 14.0;
  for (float i = 0.0; i < N; i++) {
    float k = (i + 0.5 + noise * 0.5) / N;
    float a = (i + noise) * 2.39996;
    vec2 uv = vUv + vec2(cos(a), sin(a)) * k * k * reach * vec2(pixel.x / pixel.y, 1.0);
    vec3 v = at(uv) - p;
    float vv = dot(v, v);
    float reachHere = mix(0.18, radius, k);
    sum += max(0.0, dot(v, n) - 0.012 * -p.z * 0.1 - 0.01) / (vv + 0.02) * smoothstep(reachHere * reachHere * 2.2, 0.0, vv) * mix(0.35, 1.0, k);
  }
  gl_FragColor = vec4(vec3(clamp(1.0 - sum * 0.36 / N * 4.0, 0.0, 1.0)), 1.0);
}
`

const AO_BLUR = /* glsl */ `
varying vec2 vUv;
uniform sampler2D map, depth;
uniform vec2 step_;
uniform vec2 clip;
float far(vec2 uv) { return clip.x * clip.y / (clip.y - texture2D(depth, uv).x * (clip.y - clip.x)); }
void main() {
  float d = far(vUv);
  float sum = 0.0, all = 0.0;
  for (float i = -4.0; i <= 4.0; i++) {
    vec2 uv = vUv + step_ * i;
    float w = exp(-i * i * 0.09) * max(0.0, 1.0 - abs(far(uv) - d) / (0.02 * d + 0.05));
    sum += texture2D(map, uv).x * w;
    all += w;
  }
  gl_FragColor = vec4(vec3(sum / max(0.0001, all)), 1.0);
}
`

/** Zmniejszenie z rozmyciem; `limit` zostawia tylko to, co naprawdę świeci */
const DOWN = /* glsl */ `
varying vec2 vUv;
uniform sampler2D map;
uniform vec2 pixel;
uniform float limit;
vec3 get(vec2 o) {
  vec3 c = min(texture2D(map, vUv + o * pixel).rgb, vec3(24.0));
  if (limit <= 0.0) return c;
  float l = max(c.r, max(c.g, c.b));
  float knee = clamp(l - limit + 0.35, 0.0, 0.7);
  return c * max(l - limit, knee * knee / 1.4) / max(l, 0.0001);
}
void main() {
  vec3 c = get(vec2(0.0)) * 4.0 + get(vec2(-1.0)) + get(vec2(1.0)) + get(vec2(1.0, -1.0)) + get(vec2(-1.0, 1.0));
  c += (get(vec2(-2.0, 0.0)) + get(vec2(2.0, 0.0)) + get(vec2(0.0, 2.0)) + get(vec2(0.0, -2.0))) * 0.5;
  gl_FragColor = vec4(c / 10.0, 1.0);
}
`

const UP = /* glsl */ `
varying vec2 vUv;
uniform sampler2D map, more;
uniform vec2 pixel;
uniform float share;
void main() {
  vec3 c = vec3(0.0);
  c += texture2D(map, vUv + vec2(-1.0, -1.0) * pixel).rgb + texture2D(map, vUv + vec2(1.0, -1.0) * pixel).rgb;
  c += texture2D(map, vUv + vec2(-1.0, 1.0) * pixel).rgb + texture2D(map, vUv + vec2(1.0, 1.0) * pixel).rgb;
  c += 2.0 * (texture2D(map, vUv + vec2(1.4, 0.0) * pixel).rgb + texture2D(map, vUv - vec2(1.4, 0.0) * pixel).rgb);
  c += 2.0 * (texture2D(map, vUv + vec2(0.0, 1.4) * pixel).rgb + texture2D(map, vUv - vec2(0.0, 1.4) * pixel).rgb);
  gl_FragColor = vec4(mix(texture2D(more, vUv).rgb, c / 12.0, share), 1.0);
}
`

const FINAL = /* glsl */ `
varying vec2 vUv;
uniform sampler2D map, ao, bloom, soft, depth;
uniform vec2 clip;
uniform float useAo, bloomPower, exposure, saturation, contrast, vignette, focus, blurNear, blurFar, blurMax, flash;
uniform vec3 shadowTint, lightTint;
// Krzywa „Neutral” Khronosa: zostawia nasycone kolory zabawek, a prześwietla tylko to, co naprawdę jasne
vec3 neutral(vec3 c) {
  float x = min(c.r, min(c.g, c.b));
  float offset = x < 0.08 ? x - 6.25 * x * x : 0.04;
  c -= offset;
  float peak = max(c.r, max(c.g, c.b));
  const float start = 0.76;
  if (peak < start) return c;
  const float d = 1.0 - start;
  float top = 1.0 - d * d / (peak + d - start);
  c *= top / peak;
  float g = 1.0 - 1.0 / (0.15 * (peak - top) + 1.0);
  return mix(c, vec3(top), g);
}
void main() {
  float z = texture2D(depth, vUv).x;
  float far = clip.x * clip.y / (clip.y - z * (clip.y - clip.x));
  vec3 c = texture2D(map, vUv).rgb;
  float blur = blurMax * max(smoothstep(focus + blurFar * 0.35, focus + blurFar, far), 1.0 - smoothstep(focus - blurNear, focus - blurNear * 0.4, far));
  if (blur > 0.0) c = mix(c, texture2D(soft, vUv).rgb, blur);
  if (useAo > 0.5) c *= mix(vec3(1.0), mix(vec3(0.1, 0.11, 0.2), vec3(1.0), texture2D(ao, vUv).x), 1.0 - blur * 0.5);
  c += texture2D(bloom, vUv).rgb * bloomPower;
  c *= exposure * (1.0 + flash);
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c *= mix(shadowTint, lightTint, smoothstep(0.0, 0.55, l));
  c = neutral(max(vec3(0.0), mix(vec3(l), c, saturation)));
  c = mix(c, c * c * (3.0 - 2.0 * c), contrast);
  vec2 q = vUv - 0.5;
  c *= 1.0 - vignette * smoothstep(0.25, 0.95, dot(q, q) * 2.2);
  c = mix(c * 12.92, 1.055 * pow(max(c, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
  float grain = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
  gl_FragColor = vec4(c + grain / 255.0, 1.0);
}
`

const LEVELS = 6

const target = (w: number, h: number): WebGLRenderTarget => {
  const t = new WebGLRenderTarget(Math.max(1, w), Math.max(1, h), {type: HalfFloatType, depthBuffer: false})
  t.texture.generateMipmaps = false
  return t
}

/** Pokrętła obrazu; `Stage` kręci nimi zależnie od pory dnia i pogody */
export const grade = {
  exposure: 1,
  saturation: 1.1,
  contrast: 0.12,
  vignette: 0.22,
  bloom: 0.5,
  shadowTint: new Color(1, 1, 1),
  lightTint: new Color(1, 1, 1),
  flash: 0,
  /** Rozmycie makiety: odległość ostrości i zasięg przed nią i za nią; `blur` 0 wyłącza */
  focus: 25,
  near: 14,
  far: 26,
  blur: 0
}

/** Obróbka gotowego obrazu: zakamarki, poświata, głębia ostrości i kolory */
export class Post {
  readonly #renderer: WebGLRenderer
  readonly #scene = new Scene()
  readonly #camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1)
  readonly #quad = new Mesh(new PlaneGeometry(2, 2))
  readonly #size = new Vector2()
  #main!: WebGLRenderTarget
  #ao!: WebGLRenderTarget
  #ao2!: WebGLRenderTarget
  #down: WebGLRenderTarget[] = []
  #up: WebGLRenderTarget[] = []
  #soft: WebGLRenderTarget[] = []
  readonly #aoPass: ShaderMaterial
  readonly #aoBlur: ShaderMaterial
  readonly #downPass: ShaderMaterial
  readonly #upPass: ShaderMaterial
  readonly #finalPass: ShaderMaterial

  constructor(renderer: WebGLRenderer) {
    this.#renderer = renderer
    this.#quad.frustumCulled = false
    this.#scene.add(this.#quad)
    const pass = (fragmentShader: string, uniforms: Record<string, unknown>): ShaderMaterial =>
      new ShaderMaterial({
        vertexShader: QUAD,
        fragmentShader,
        uniforms: Object.fromEntries(Object.entries(uniforms).map(([k, value]) => [k, {value}])),
        depthTest: false,
        depthWrite: false,
        toneMapped: false
      })
    this.#aoPass = pass(AO, {depth: null, unproject: new Matrix4(), pixel: new Vector2(), scale: 1, radius: 1.5})
    this.#aoBlur = pass(AO_BLUR, {map: null, depth: null, step_: new Vector2(), clip: new Vector2()})
    this.#downPass = pass(DOWN, {map: null, pixel: new Vector2(), limit: 0})
    this.#upPass = pass(UP, {map: null, more: null, pixel: new Vector2(), share: 0.6})
    this.#finalPass = pass(FINAL, {
      map: null,
      ao: null,
      bloom: null,
      soft: null,
      depth: null,
      clip: new Vector2(),
      useAo: 1,
      bloomPower: 0.5,
      exposure: 1,
      saturation: 1,
      contrast: 0,
      vignette: 0,
      focus: 25,
      blurNear: 10,
      blurFar: 20,
      blurMax: 0,
      flash: 0,
      shadowTint: new Color(),
      lightTint: new Color()
    })
    this.resize()
  }

  resize(): void {
    this.dispose()
    this.#renderer.getDrawingBufferSize(this.#size)
    const {x: w, y: h} = this.#size
    this.#main = new WebGLRenderTarget(w, h, {type: HalfFloatType, samples: 4})
    this.#main.depthTexture = new DepthTexture(w, h, FloatType)
    this.#main.depthTexture.minFilter = this.#main.depthTexture.magFilter = NearestFilter
    this.#ao = target(w >> 1, h >> 1)
    this.#ao2 = target(w >> 1, h >> 1)
    for (let i = 1; i <= LEVELS; i++) this.#down.push(target(w >> i, h >> i))
    for (let i = 1; i < LEVELS; i++) this.#up.push(target(w >> i, h >> i))
    this.#soft = [target(w >> 1, h >> 1), target(w >> 2, h >> 2), target(w >> 1, h >> 1)]
    for (const t of [this.#ao, this.#ao2, ...this.#down, ...this.#up, ...this.#soft])
      t.texture.minFilter = t.texture.magFilter = LinearFilter
  }

  dispose(): void {
    if (!this.#main) return
    this.#main.depthTexture?.dispose()
    for (const t of [this.#main, this.#ao, this.#ao2, ...this.#down, ...this.#up, ...this.#soft]) t.dispose()
    this.#down = []
    this.#up = []
    this.#soft = []
  }

  #draw(material: ShaderMaterial, to: WebGLRenderTarget | null, values: Record<string, unknown> = {}): void {
    for (const [k, v] of Object.entries(values)) material.uniforms[k]!.value = v
    this.#quad.material = material
    this.#renderer.setRenderTarget(to)
    this.#renderer.render(this.#scene, this.#camera as Camera)
  }

  #shrink(from: Texture, w: number, h: number, to: WebGLRenderTarget, limit: number): void {
    ;(this.#downPass.uniforms.pixel!.value as Vector2).set(1 / w, 1 / h)
    this.#draw(this.#downPass, to, {map: from, limit})
  }

  #grow(from: WebGLRenderTarget, more: Texture, to: WebGLRenderTarget, share: number): void {
    ;(this.#upPass.uniforms.pixel!.value as Vector2).set(1 / from.width, 1 / from.height)
    this.#draw(this.#upPass, to, {map: from.texture, more, share})
  }

  /** Zamawia shadery wszystkich przejść */
  rozgrzej(): void {
    for (const material of [this.#aoPass, this.#aoBlur, this.#downPass, this.#upPass, this.#finalPass]) {
      this.#quad.material = material
      this.#renderer.setRenderTarget(material === this.#finalPass ? null : this.#ao)
      this.#renderer.compile(this.#scene, this.#camera as Camera)
    }
  }

  /** Na co rysuje się świat */
  get main(): WebGLRenderTarget {
    return this.#main
  }

  render(scene: Scene, camera: PerspectiveCamera): void {
    const r = this.#renderer
    const {x: w, y: h} = this.#size
    const main = this.#main
    const depth = main.depthTexture!
    r.setRenderTarget(main)
    r.render(scene, camera)
    // Każdy obraz pośredni zamalowujemy w całości, więc czyszczenie byłoby pracą na darmo
    const autoClear = r.autoClear
    const shadows = r.shadowMap.autoUpdate
    r.autoClear = false
    r.shadowMap.autoUpdate = false

    const clip = new Vector2(camera.near, camera.far)
    const ao = this.#aoPass.uniforms
    ;(ao.unproject!.value as Matrix4).copy(camera.projectionMatrixInverse)
    ;(ao.pixel!.value as Vector2).set(1 / w, 1 / h)
    this.#draw(this.#aoPass, this.#ao, {depth, scale: camera.projectionMatrix.elements[5]! * 0.5})
    ;(this.#aoBlur.uniforms.step_!.value as Vector2).set(1.4 / w, 0)
    this.#draw(this.#aoBlur, this.#ao2, {map: this.#ao.texture, depth, clip})
    ;(this.#aoBlur.uniforms.step_!.value as Vector2).set(0, 1.4 / h)
    this.#draw(this.#aoBlur, this.#ao, {map: this.#ao2.texture, depth, clip})

    this.#shrink(main.texture, w, h, this.#down[0]!, 1.05)
    for (let i = 1; i < LEVELS; i++) {
      const from = this.#down[i - 1]!
      this.#shrink(from.texture, from.width, from.height, this.#down[i]!, 0)
    }
    let last = this.#down[LEVELS - 1]!
    for (let i = LEVELS - 2; i >= 0; i--) {
      this.#grow(last, this.#down[i]!.texture, this.#up[i]!, 0.62)
      last = this.#up[i]!
    }

    const [half, quarter, soft] = this.#soft as [WebGLRenderTarget, WebGLRenderTarget, WebGLRenderTarget]
    if (grade.blur > 0) {
      this.#shrink(main.texture, w, h, half, 0)
      this.#shrink(half.texture, half.width, half.height, quarter, 0)
      this.#grow(quarter, half.texture, soft, 0.85)
    }

    this.#draw(this.#finalPass, null, {
      map: main.texture,
      ao: this.#ao.texture,
      bloom: last.texture,
      soft: soft.texture,
      depth,
      clip,
      bloomPower: grade.bloom,
      exposure: grade.exposure,
      saturation: grade.saturation,
      contrast: grade.contrast,
      vignette: grade.vignette,
      flash: grade.flash,
      shadowTint: grade.shadowTint,
      lightTint: grade.lightTint,
      focus: grade.focus,
      blurNear: grade.near,
      blurFar: grade.far,
      blurMax: grade.blur
    })
    r.autoClear = autoClear
    r.shadowMap.autoUpdate = shadows
  }
}
