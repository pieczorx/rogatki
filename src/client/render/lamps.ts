import {
  AdditiveBlending,
  BufferAttribute,
  Color,
  HalfFloatType,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  LinearFilter,
  Mesh,
  OrthographicCamera,
  Scene,
  ShaderMaterial,
  type WebGLRenderer,
  WebGLRenderTarget
} from 'three'
import {world} from '../world.ts'
import {env} from './env.ts'
import {Halos} from './poswiata.ts'

/**
 * Światło latarń bez świateł Three.js. Setki lamp malujemy z góry jako miękkie plamy na jednej małej teksturze,
 * a materiał świata czyta ją według położenia, więc sto latarń kosztuje tyle samo co jedna.
 */
export interface Lamp {
  x: number
  z: number
  /** Zasięg w polach; 0 to sama poświata bez plamy na ziemi */
  r: number
  color: string
  /** Zwykle 0.5-2 */
  power: number
  /** Reflektor: kąt, w który świeci (0 = +X, π/2 = +Z). Bez niego lampa świeci dookoła. */
  angle?: number
  /** Pół kąta stożka w radianach, domyślnie 0.5 */
  cone?: number
  /** Nie wisi na słupie energetycznym: świeca, ognisko, agregat. Świeci, gdy burza zabierze prąd. */
  own?: boolean
  /** Wysokość żarówki nad poziomem zera; bez niej kawałek nad gruntem. Światło gaśnie, im dalej od niej w pionie. */
  y?: number
  /** Średnica poświaty wokół żarówki; bez niej widać tylko plamę na ziemi */
  halo?: number
  /** Wysokość ziemi pod lampą, policzona raz, bo na niej leży odbicie w kałuży */
  floor?: number
  /** Kolor tej chwili, gdy lampka się mieni; ma pierwszeństwo przed `color` */
  live?: Color
}

const SPAN = 104
const PIXELS = 768
/** W najgęstszym mieście w zasięgu stoi 4400 lamp, a te, które się nie zmieszczą, zostawiają ciemne przystanki i ulice */
const MOST = 6000

const colors = new Map<string, Color>()
const paint = (c: string): Color => {
  let made = colors.get(c)
  if (!made) colors.set(c, (made = new Color(c)))
  return made
}

/** Większość lamp wisi pół pola nad ziemią; na wzgórzu ziemia jest gdzie indziej niż zero */
const bulb = (l: Lamp): number => world.ground(l.x, l.z) + 0.5

class Lamps {
  readonly #fixed = new Map<string, readonly Lamp[]>()
  readonly #moving: Lamp[] = []
  readonly #scene = new Scene()
  readonly #camera = new OrthographicCamera(-SPAN / 2, SPAN / 2, SPAN / 2, -SPAN / 2, 0, 2)
  readonly #place = new InstancedBufferAttribute(new Float32Array(MOST * 4), 4)
  readonly #tone = new InstancedBufferAttribute(new Float32Array(MOST * 4), 4)
  /** Wysokość żarówki, do wyliczenia średniej w miejscu, gdzie spotyka się kilka świateł */
  readonly #height = new InstancedBufferAttribute(new Float32Array(MOST), 1)
  readonly #geometry = new InstancedBufferGeometry()
  #target: WebGLRenderTarget | null = null
  /** Poświaty wszystkich lamp naraz; `Stage` dokłada je do sceny */
  readonly halos = new Halos()

  constructor() {
    const g = this.#geometry
    g.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, 1, 1, 0, -1, 1, 0]), 3))
    g.setAttribute('place', this.#place)
    g.setAttribute('tone', this.#tone)
    g.setAttribute('height', this.#height)
    const material = new ShaderMaterial({
      vertexShader: `
        attribute vec4 place, tone;
        attribute float height;
        varying vec2 vAt; varying vec4 vTone; varying float vCone, vHeight;
        void main() {
          vTone = tone; vCone = place.w; vHeight = height;
          float c = cos(tone.w), s = sin(tone.w);
          vAt = vec2(position.x * c + position.y * s, position.y * c - position.x * s);
          gl_Position = projectionMatrix * vec4(place.xy + position.xy * place.z, -1.0, 1.0);
        }`,
      fragmentShader: `
        varying vec2 vAt; varying vec4 vTone; varying float vCone, vHeight;
        void main() {
          float d = length(vAt);
          float k = max(0.0, 1.0 - d * d);
          k = k * k * (0.35 + 0.65 / (1.0 + d * d * 9.0));
          if (vCone > 0.0) {
            float a = abs(atan(vAt.y, vAt.x));
            k *= smoothstep(vCone, vCone * 0.45, a) * smoothstep(0.0, 0.12, d) * 1.6;
          }
          // Nocne niebo dokłada błękit, więc bez tego przesunięcia ciepła lampa wychodziłaby różowa. Kolorowym tylko by szkodziło.
          float warm = smoothstep(0.0, 0.45, (vTone.r - vTone.b) / max(0.001, vTone.r)) * step(vTone.b, vTone.g);
          vec3 c = vTone.rgb * mix(vec3(1.0), vec3(1.0, 1.06, 0.3), warm) * k;
          // Alfa zbiera wysokość ważoną jasnością: podzielona przez sumę jasności daje średnią
          gl_FragColor = vec4(c, dot(c, vec3(0.3334)) * vHeight);
        }`,
      blending: AdditiveBlending,
      transparent: true,
      // Alfa trzyma wysokość światła, więc nie może przygaszać koloru
      premultipliedAlpha: true,
      depthTest: false,
      depthWrite: false,
      toneMapped: false
    })
    const mesh = new Mesh(g, material)
    mesh.frustumCulled = false
    this.#scene.add(mesh)
  }

  /** Lampy, które stoją w miejscu. Klucz to np. kawałek mapy; ponowne `put` zastępuje poprzednie. */
  put(key: string, lamps: readonly Lamp[]): void {
    if (lamps.length) this.#fixed.set(key, lamps)
    else this.#fixed.delete(key)
    for (const l of lamps) l.y ??= bulb(l)
  }

  drop(key: string): void {
    this.#fixed.delete(key)
  }

  /** Lampa na jedną klatkę: reflektor pociągu, auto, latarka. Wołaj co klatkę. */
  flash(lamp: Lamp): void {
    this.#moving.push(lamp)
  }

  render(renderer: WebGLRenderer, x: number, z: number): void {
    const power = env.night.value
    if (power < 0.02) {
      env.glowRect.value.w = 0
      this.#moving.length = 0
      this.halos.visible = false
      return
    }
    if (!this.#target) {
      this.#target = new WebGLRenderTarget(PIXELS, PIXELS, {type: HalfFloatType, depthBuffer: false})
      this.#target.texture.minFilter = this.#target.texture.magFilter = LinearFilter
      env.glowMap.value = this.#target.texture
    }
    const step = SPAN / PIXELS
    const cx = Math.round(x / step) * step
    const cz = Math.round(z / step) * step
    let n = 0
    this.halos.begin()
    const add = (l: Lamp): void => {
      const dx = l.x - cx
      const dz = l.z - cz
      if (n >= MOST || Math.abs(dx) > SPAN / 2 + l.r || Math.abs(dz) > SPAN / 2 + l.r) return
      const c = l.live ?? paint(l.color)
      const y = l.y ?? bulb(l)
      if (l.halo) this.halos.put(l.x, y, l.z, l.halo, c, Math.min(1.4, l.power), (l.floor ??= world.ground(l.x, l.z)))
      if (!l.r) return
      this.#place.setXYZW(n, dx, dz, l.r, l.angle === undefined ? 0 : (l.cone ?? 0.5))
      this.#height.setX(n, y)
      this.#tone.setXYZW(n++, c.r * l.power, c.g * l.power, c.b * l.power, l.angle ?? 0)
    }
    for (const l of this.#moving) add(l)
    for (const list of this.#fixed.values()) for (const l of list) if (l.own || !env.brak.value) add(l)
    this.#moving.length = 0
    this.#geometry.instanceCount = n
    for (const part of [this.#place, this.#tone, this.#height]) {
      part.clearUpdateRanges()
      part.addUpdateRange(0, n * part.itemSize)
      part.needsUpdate = true
    }
    this.halos.end(power)
    const color = renderer.getClearColor(new Color())
    const alpha = renderer.getClearAlpha()
    renderer.setClearColor(0, 0)
    renderer.setRenderTarget(this.#target)
    renderer.clear()
    const shadows = renderer.shadowMap.autoUpdate
    renderer.shadowMap.autoUpdate = false
    renderer.render(this.#scene, this.#camera)
    renderer.shadowMap.autoUpdate = shadows
    renderer.setRenderTarget(null)
    renderer.setClearColor(color, alpha)
    env.glowRect.value.set(cx - SPAN / 2, cz - SPAN / 2, SPAN, power)
  }
}

export const lamps = new Lamps()
